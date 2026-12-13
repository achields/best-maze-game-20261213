// The Sunken Lantern — game state, input (keyboard + mouse pathfinding),
// movement/collision, exploration, timer/steps, win flow, screenshot scenes.
import { W, H, LEVELS } from './config.js';
import { generateMaze, bfsPath } from './maze.js';
import { draw, boardOrigin, BUTTONS, LEVEL_CARDS, WIN_BUTTONS } from './render.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
// No ?seed= means a fresh maze each day; ?seed=N pins one (screenshots, duels).
const dailySeed = (() => { const d = new Date(); return d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate(); })();
const seedBase = Number(params.get('seed')) || dailySeed;

function loadBest() {
  try { return JSON.parse(localStorage.getItem('sunken-lantern-best') || '[]'); } catch { return []; }
}
function saveBest() {
  try { localStorage.setItem('sunken-lantern-best', JSON.stringify(state.best)); } catch { /* offline/private */ }
}

const state = {
  phase: 'title', level: 0, seed: seedBase, maze: null,
  px: 1.5, py: 1.5, face: { x: 1, y: 0 }, moving: false,
  time: 0, steps: 0, keysGot: 0, hints: 0,
  explored: new Set(), trail: new Set(), exploredPct: 0, floorTotal: 1,
  path: null, objective: null, hintPath: null, hintUntil: 0,
  particles: [], toast: '', toastUntil: 0, hover: null,
  best: loadBest(), newBest: false, lastCell: '1,1', stepAlt: false, bumpAt: 0,
};
let clock = 0; // render clock (seconds), frozen in shot scenes

function newRun(level, seed) {
  state.level = level;
  state.seed = seed;
  state.maze = generateMaze(LEVELS[level], seed);
  state.px = state.maze.start.x + 0.5;
  state.py = state.maze.start.y + 0.5;
  state.face = { x: 1, y: 0 };
  state.time = 0; state.steps = 0; state.keysGot = 0; state.hints = 0;
  state.explored = new Set(); state.trail = new Set();
  state.path = null; state.hintPath = null; state.particles = [];
  state.newBest = false; state.lastCell = '1,1';
  state.floorTotal = state.maze.grid.flat().filter((v) => !v).length;
  reveal();
  updateObjective();
}
function reveal() {
  const cx = Math.floor(state.px), cy = Math.floor(state.py);
  const R = 3;
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    if (x < 0 || y < 0 || x >= state.maze.cols || y >= state.maze.rows) continue;
    if (Math.hypot(x + 0.5 - state.px, y + 0.5 - state.py) <= R + 0.4)
      state.explored.add(x + ',' + y);
  }
  let floorSeen = 0;
  for (const id of state.explored) {
    const [x, y] = id.split(',').map(Number);
    if (!state.maze.grid[y][x]) floorSeen++;
  }
  state.exploredPct = floorSeen / state.floorTotal;
}
function updateObjective() {
  const missing = state.maze.keys.filter((k) => !k.got);
  if (!missing.length) { state.objective = state.maze.exit; return; }
  const here = { x: Math.floor(state.px), y: Math.floor(state.py) };
  let best = missing[0], bestLen = Infinity;
  for (const k of missing) {
    const p = bfsPath(state.maze.grid, here, k);
    if (p && p.length < bestLen) { bestLen = p.length; best = k; }
  }
  state.objective = best;
}
function toast(msg, secs = 2.6) {
  state.toast = msg;
  state.toastUntil = clock + secs;
  statusEl.textContent = msg;
}
function burst(x, y, colors, n = 26, spread = 1.6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * spread;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7,
      life: 0.7 + Math.random() * 0.7, r: 2 + Math.random() * 3.4,
      color: colors[i % colors.length],
    });
  }
}
function startPlay() {
  ensureAudio();
  newRun(state.level, seedBase + state.level * 17 + (state.phase === 'win' ? Math.floor(Math.random() * 0) : 0));
  state.phase = 'play';
  toast('Find the ember keys — the gate is chained shut.', 3.2);
  sfx.click();
}
function winRun() {
  state.phase = 'win';
  sfx.win();
  burst(state.px, state.py, ['#ffc857', '#ef6f9c', '#2ec4b6', '#ffe3a3'], 90, 2.6);
  const prev = state.best[state.level];
  if (!prev || state.time < prev.time) {
    state.best[state.level] = { time: Math.round(state.time), steps: state.steps };
    state.newBest = true;
    saveBest();
  }
  statusEl.textContent = `You escaped in ${Math.round(state.time)} seconds and ${state.steps} steps.`;
}

// ---- movement -------------------------------------------------------------
const keysDown = new Set();
function isWall(x, y) {
  const gx = Math.floor(x), gy = Math.floor(y);
  if (gx < 0 || gy < 0 || gx >= state.maze.cols || gy >= state.maze.rows) return true;
  return state.maze.grid[gy][gx] === 1;
}
function tryMove(dx, dy) {
  const r = 0.3;
  const nx = state.px + dx, ny = state.py + dy;
  const hits = (x, y) =>
    isWall(x - r, y - r) || isWall(x + r, y - r) || isWall(x - r, y + r) || isWall(x + r, y + r);
  let moved = false;
  if (!hits(nx, state.py)) { state.px = nx; moved = true; }
  if (!hits(state.px, ny)) { state.py = ny; moved = true; }
  return moved;
}
function onEnterCell(cx, cy) {
  state.steps++;
  state.trail.add(cx + ',' + cy);
  state.stepAlt = !state.stepAlt;
  sfx.step(state.stepAlt);
  reveal();
  for (const k of state.maze.keys) {
    if (!k.got && k.x === cx && k.y === cy) {
      k.got = true;
      state.keysGot++;
      sfx.key();
      burst(cx + 0.5, cy + 0.5, ['#ffc857', '#ff8c42', '#ffe3a3'], 34);
      updateObjective();
      toast(state.keysGot >= state.maze.keys.length
        ? '✦ All ember keys found — the golden gate is open!'
        : `✦ Ember key ${state.keysGot} of ${state.maze.keys.length} — keep going!`);
    }
  }
  const { exit } = state.maze;
  if (cx === exit.x && cy === exit.y) {
    if (state.keysGot >= state.maze.keys.length) winRun();
    else if (clock - state.bumpAt > 2) {
      state.bumpAt = clock;
      sfx.locked();
      toast(`⛓ The gate is chained — ${state.maze.keys.length - state.keysGot} ember key(s) still missing.`);
    }
  }
}
function update(dt) {
  clock += dt;
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.4 * dt; p.life -= dt * 0.8;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.phase !== 'play') { state.moving = false; return; }
  state.time += dt;
  let dx = 0, dy = 0;
  if (keysDown.has('left')) dx -= 1;
  if (keysDown.has('right')) dx += 1;
  if (keysDown.has('up')) dy -= 1;
  if (keysDown.has('down')) dy += 1;
  const hurrying = keysDown.has('shift');
  const speed = hurrying ? 6.4 : 4.6; // cells per second
  state.moving = false;
  if (dx || dy) {
    state.path = null; // keyboard overrides click-to-walk
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    state.face = { x: dx, y: dy };
    const before = [state.px, state.py];
    tryMove(dx * speed * dt, dy * speed * dt);
    state.moving = Math.hypot(state.px - before[0], state.py - before[1]) > 0.0001;
    if (!state.moving && clock - state.bumpAt > 0.45) { state.bumpAt = clock; sfx.bump(); }
  } else if (state.path && state.path.length) {
    const target = state.path[0];
    const tx = target.x + 0.5, ty = target.y + 0.5;
    const vx = tx - state.px, vy = ty - state.py;
    const dist = Math.hypot(vx, vy);
    if (dist < 0.06) state.path.shift();
    else {
      state.face = { x: vx / dist, y: vy / dist };
      const step = Math.min(dist, speed * dt);
      tryMove((vx / dist) * step, (vy / dist) * step);
      state.moving = true;
    }
    if (!state.path.length) state.path = null;
  }
  const cx = Math.floor(state.px), cy = Math.floor(state.py);
  const id = cx + ',' + cy;
  if (id !== state.lastCell) { state.lastCell = id; onEnterCell(cx, cy); }
  else reveal();
}
function useHint() {
  if (state.phase !== 'play' || !state.objective) return;
  const here = { x: Math.floor(state.px), y: Math.floor(state.py) };
  const path = bfsPath(state.maze.grid, here, state.objective);
  if (!path) return;
  state.hintPath = path.slice(1, 26);
  state.hintUntil = clock + 3.4;
  state.hints++;
  state.time += 5;
  toast('✦ The lantern shows the way… (+5s)', 2);
  sfx.click();
}

// ---- input ----------------------------------------------------------------
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'shift', ShiftRight: 'shift',
};
addEventListener('keydown', (e) => {
  ensureAudio();
  if (KEYMAP[e.code]) { keysDown.add(KEYMAP[e.code]); e.preventDefault(); }
  if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
    state.level = Number(e.code.slice(-1)) - 1;
    newRun(state.level, seedBase + state.level * 17);
    if (state.phase !== 'title') state.phase = 'play';
  }
  if (e.code === 'Enter' || e.code === 'Space') {
    if (state.phase === 'title') startPlay();
    else if (state.phase === 'win') nextLevel();
    e.preventDefault();
  }
  if (e.code === 'KeyR' && state.phase !== 'title') { newRun(state.level, state.seed); state.phase = 'play'; toast('A fresh run — same maze, faster feet.'); }
  if (e.code === 'KeyH') useHint();
  if (e.code === 'Escape') { state.phase = 'title'; newRun(state.level, seedBase + state.level * 17); }
});
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) keysDown.delete(KEYMAP[e.code]); });

function nextLevel() {
  state.level = Math.min(LEVELS.length - 1, state.level + 1);
  newRun(state.level, seedBase + state.level * 17);
  state.phase = 'play';
  toast(`${LEVELS[state.level].name} — good luck, keeper.`, 3);
}
function stagePos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
}
const inRect = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
canvas.addEventListener('pointermove', (e) => {
  const p = stagePos(e);
  state.hover = null;
  for (const [id, b] of Object.entries(BUTTONS)) if (inRect(p, b)) state.hover = id;
  if (state.phase === 'win')
    for (const [id, b] of Object.entries(WIN_BUTTONS)) if (inRect(p, b)) state.hover = id;
});
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = stagePos(e);
  if (state.phase === 'title') {
    const idx = LEVEL_CARDS.findIndex((card) => inRect(p, card));
    if (idx >= 0) { state.level = idx; startPlay(); }
    else startPlay();
    return;
  }
  if (state.phase === 'win') {
    if (inRect(p, WIN_BUTTONS.next)) nextLevel();
    else if (inRect(p, WIN_BUTTONS.replay)) { newRun(state.level, state.seed); state.phase = 'play'; }
    return;
  }
  for (const [id, b] of Object.entries(BUTTONS)) {
    if (!inRect(p, b)) continue;
    if (id === 'restart') { newRun(state.level, state.seed); toast('A fresh run — same maze, faster feet.'); }
    if (id === 'hint') useHint();
    if (id === 'menu') { state.phase = 'title'; newRun(state.level, seedBase + state.level * 17); }
    return;
  }
  // Click a corridor: BFS pathfind there (nearest floor cell if a wall was clicked).
  const { x: ox, y: oy, cs } = boardOrigin(state.maze);
  let gx = Math.floor((p.x - ox) / cs), gy = Math.floor((p.y - oy) / cs);
  if (gx < 0 || gy < 0 || gx >= state.maze.cols || gy >= state.maze.rows) return;
  if (state.maze.grid[gy][gx]) {
    let found = null, bestD = 9;
    for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) {
      if (x < 0 || y < 0 || x >= state.maze.cols || y >= state.maze.rows || state.maze.grid[y][x]) continue;
      const d = Math.hypot(x - gx, y - gy);
      if (d < bestD) { bestD = d; found = { x, y }; }
    }
    if (!found) return;
    gx = found.x; gy = found.y;
  }
  const here = { x: Math.floor(state.px), y: Math.floor(state.py) };
  const path = bfsPath(state.maze.grid, here, { x: gx, y: gy });
  if (path && path.length > 1) {
    state.path = path.slice(1);
    sfx.click();
  }
});

// ---- screenshot scenes (?shot=start|play|near|end&seed=N) ------------------
// Real game state reached by walking real BFS routes, then frozen.
function walkRoute(cells) {
  for (const cell of cells) {
    state.face = { x: Math.sign(cell.x + 0.5 - state.px) || state.face.x, y: Math.sign(cell.y + 0.5 - state.py) };
    state.px = cell.x + 0.5;
    state.py = cell.y + 0.5;
    const id = cell.x + ',' + cell.y;
    if (id !== state.lastCell) { state.lastCell = id; onEnterCell(cell.x, cell.y); }
  }
  reveal();
}
function routeTo(target) {
  const here = { x: Math.floor(state.px), y: Math.floor(state.py) };
  return (bfsPath(state.maze.grid, here, target) || []).slice(1);
}
function setupShot(kind) {
  clock = 4.2;
  if (kind === 'start') {
    newRun(0, seedBase);
    state.phase = 'title';
    // Pre-explore a welcoming patch so the cover minimap is not empty.
    walkRoute(routeTo(state.maze.keys[0]).slice(0, 9));
    state.px = 1.5; state.py = 1.5; state.steps = 0; state.time = 0;
    state.trail.clear(); state.lastCell = '1,1'; reveal();
    return;
  }
  if (kind === 'play') {
    newRun(1, seedBase + 17);
    state.phase = 'play';
    walkRoute(routeTo(state.maze.keys[0]));
    const onward = routeTo(state.objective);
    walkRoute(onward.slice(0, Math.floor(onward.length * 0.45)));
    state.time = state.steps * 0.41 + 6;
    state.moving = true;
    toast('✦ Ember key 1 of 3 — the map fills as you go.', 99);
    return;
  }
  if (kind === 'near') {
    newRun(0, seedBase);
    state.phase = 'play';
    for (const k of [...state.maze.keys]) walkRoute(routeTo(k));
    const toGate = routeTo(state.maze.exit);
    walkRoute(toGate.slice(0, Math.max(0, toGate.length - 4)));
    state.time = state.steps * 0.38 + 4;
    state.moving = true;
    toast('✦ All ember keys found — the golden gate is open!', 99);
    return;
  }
  // end: full clear of level I, win overlay up.
  newRun(0, seedBase);
  state.phase = 'play';
  for (const k of [...state.maze.keys]) walkRoute(routeTo(k));
  walkRoute(routeTo(state.maze.exit));
  state.time = Math.max(38, state.steps * 0.36);
  if (state.phase !== 'win') winRun();
  state.toastUntil = 0;
  state.particles = state.particles.slice(0, 40);
  state.particles.forEach((p, i) => { p.life = 0.9; p.x += Math.sin(i * 2.4) * 1.4; p.y -= (i % 7) * 0.5; });
}
const shot = params.get('shot');
if (shot) {
  setupShot(shot);
  draw(ctx, state, clock);
  window.__shotReady = true;
} else {
  newRun(0, seedBase);
  state.phase = 'title';
}

// ---- main loop --------------------------------------------------------------
function resize() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - H * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', resize);
resize();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  draw(ctx, state, clock);
  window.__gameState = {
    phase: state.phase, level: state.level,
    px: +state.px.toFixed(2), py: +state.py.toFixed(2),
    time: +state.time.toFixed(1), steps: state.steps,
    keysGot: state.keysGot, keysTotal: state.maze.keys.length,
    exploredPct: +state.exploredPct.toFixed(3),
    exit: state.maze.exit, objective: state.objective,
    cols: state.maze.cols, rows: state.maze.rows,
  };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
