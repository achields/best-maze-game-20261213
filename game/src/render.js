// Canvas rendering for The Sunken Lantern: dusk hedge-maze, lantern fog,
// golden gate, ember keys, HUD panel with the filling minimap, overlays.
import { W, H, BOARD, LEVELS, PAL, fmtTime } from './config.js';
import { hash2 } from './random.js';

export function cellSize(maze) {
  return Math.min(BOARD.w / maze.cols, BOARD.h / maze.rows);
}
export function boardOrigin(maze) {
  const cs = cellSize(maze);
  return { x: BOARD.x + (BOARD.w - cs * maze.cols) / 2, y: BOARD.y + (BOARD.h - cs * maze.rows) / 2, cs };
}
const rr = (c, x, y, w, h, r) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
};
export const BUTTONS = {
  restart: { x: 952, y: 596, w: 140, h: 44, label: '↻  Restart  (R)' },
  hint: { x: 1104, y: 596, w: 140, h: 44, label: '✦  Hint  (H)' },
  menu: { x: 952, y: 652, w: 292, h: 40, label: '☰  Menu / change level' },
};
export const LEVEL_CARDS = LEVELS.map((_, i) => ({ x: 300 + i * 236, y: 452, w: 216, h: 104 }));
export const WIN_BUTTONS = {
  next: { x: 452, y: 512, w: 176, h: 50, label: 'Next maze  →' },
  replay: { x: 644, y: 512, w: 176, h: 50, label: '↻  Replay' },
};

function sky(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0f2b'); g.addColorStop(0.55, '#14204a'); g.addColorStop(1, '#1d2a52');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 130; i++) {
    const x = hash2(i, 3, 7) * W, y = hash2(i, 9, 7) * 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
    c.fillStyle = `rgba(230,238,255,${0.5 * tw})`;
    c.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  // Moon, top-left, with a soft halo.
  const mg = c.createRadialGradient(86, 52, 6, 86, 52, 90);
  mg.addColorStop(0, 'rgba(255,243,205,0.55)'); mg.addColorStop(1, 'rgba(255,243,205,0)');
  c.fillStyle = mg; c.fillRect(0, 0, 200, 160);
  c.fillStyle = '#f7ecc8'; c.beginPath(); c.arc(86, 52, 21, 0, 7); c.fill();
  c.fillStyle = 'rgba(210,190,140,0.5)';
  c.beginPath(); c.arc(78, 46, 4.5, 0, 7); c.arc(93, 60, 3.4, 0, 7); c.fill();
  // Distant rooftops / pines silhouette.
  c.fillStyle = '#0d1638';
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) {
    const hgt = 26 + hash2(x, 1, 3) * 54;
    c.lineTo(x + 18, H - hgt); c.lineTo(x + 34, H - hgt - 16); c.lineTo(x + 52, H - hgt);
  }
  c.lineTo(W, H); c.closePath(); c.fill();
}

function drawMaze(c, s, t) {
  const { maze } = s;
  const { x: ox, y: oy, cs } = boardOrigin(maze);
  // Board plinth + frame.
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 26; c.shadowOffsetY = 10;
  rr(c, ox - 14, oy - 14, cs * maze.cols + 28, cs * maze.rows + 28, 18);
  c.fillStyle = '#101a3e'; c.fill();
  c.restore();
  rr(c, ox - 14, oy - 14, cs * maze.cols + 28, cs * maze.rows + 28, 18);
  c.strokeStyle = '#46579c'; c.lineWidth = 2; c.stroke();
  rr(c, ox - 7, oy - 7, cs * maze.cols + 14, cs * maze.rows + 14, 12);
  c.strokeStyle = 'rgba(255,200,87,0.35)'; c.lineWidth = 1.4; c.stroke();

  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const px = ox + x * cs, py = oy + y * cs;
    if (maze.grid[y][x]) continue;
    // Floor: slate-teal checker with worn speckles.
    c.fillStyle = (x + y) % 2 ? '#274b5c' : '#2c5468';
    c.fillRect(px, py, cs + 0.5, cs + 0.5);
    const r = hash2(x, y, s.seed);
    if (r < 0.4) {
      c.fillStyle = 'rgba(255,255,255,0.05)';
      c.beginPath(); c.arc(px + cs * (0.25 + r), py + cs * 0.65, cs * 0.07, 0, 7); c.fill();
    }
  }
  // Trail of walked cells (faint golden thread).
  c.fillStyle = 'rgba(255,200,87,0.16)';
  for (const id of s.trail) {
    const [x, y] = id.split(',').map(Number);
    c.beginPath(); c.arc(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs, cs * 0.13, 0, 7); c.fill();
  }
  // Decor.
  for (const d of maze.decor) {
    const px = ox + (d.x + 0.5) * cs, py = oy + (d.y + 0.5) * cs;
    if (d.kind === 'puddle') {
      c.fillStyle = 'rgba(120,190,235,0.28)';
      c.beginPath(); c.ellipse(px, py, cs * 0.3, cs * 0.17, 0.4, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath(); c.ellipse(px - cs * 0.1, py - cs * 0.05, cs * 0.1, cs * 0.045, 0.4, 0, 7); c.fill();
    } else if (d.kind === 'flower') {
      const cols = ['#ef6f9c', '#ffc857', '#c39bff', '#7fe0d4'];
      c.fillStyle = cols[Math.floor(d.v * 4) % 4];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + d.v * 3;
        c.beginPath(); c.arc(px + Math.cos(a) * cs * 0.11, py + Math.sin(a) * cs * 0.11, cs * 0.085, 0, 7); c.fill();
      }
      c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(px, py, cs * 0.07, 0, 7); c.fill();
    } else {
      c.strokeStyle = 'rgba(127,224,212,0.55)'; c.lineWidth = Math.max(1.2, cs * 0.045);
      c.beginPath(); c.arc(px, py, cs * 0.2, 0.4, 5.2); c.stroke();
      c.fillStyle = 'rgba(127,224,212,0.7)';
      c.beginPath(); c.arc(px, py, cs * 0.05, 0, 7); c.fill();
    }
  }
  // Hint breadcrumbs.
  if (s.hintPath && t < s.hintUntil) {
    s.hintPath.forEach((p, i) => {
      const pulse = 0.55 + 0.45 * Math.sin(t * 6 - i * 0.55);
      c.fillStyle = `rgba(255,200,87,${0.75 * pulse})`;
      c.beginPath(); c.arc(ox + (p.x + 0.5) * cs, oy + (p.y + 0.5) * cs, cs * 0.14, 0, 7); c.fill();
    });
  }
  // Walls: moonlit hedge-stone blocks with leafy speckles + drop shadow.
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    if (!maze.grid[y][x]) continue;
    const px = ox + x * cs, py = oy + y * cs;
    const below = y + 1 < maze.rows && !maze.grid[y + 1][x];
    if (below) { c.fillStyle = 'rgba(4,10,24,0.4)'; c.fillRect(px, py + cs - 2, cs, 7); }
    const g = c.createLinearGradient(px, py, px, py + cs);
    g.addColorStop(0, '#2f6b57'); g.addColorStop(0.45, '#245544'); g.addColorStop(1, '#173d31');
    c.fillStyle = g;
    rr(c, px + 0.7, py + 0.7, cs - 1.4, cs - 1.4, Math.min(7, cs * 0.22)); c.fill();
    c.fillStyle = 'rgba(190,255,215,0.16)';
    rr(c, px + 2.5, py + 2, cs - 5, cs * 0.3, Math.min(6, cs * 0.18)); c.fill();
    for (let i = 0; i < 4; i++) {
      const hx = px + cs * (0.16 + hash2(x * 4 + i, y, s.seed + 9) * 0.68);
      const hy = py + cs * (0.18 + hash2(x, y * 4 + i, s.seed + 10) * 0.64);
      c.fillStyle = i % 2 ? 'rgba(127,224,180,0.35)' : 'rgba(10,40,28,0.45)';
      c.beginPath(); c.arc(hx, hy, Math.max(1.1, cs * 0.055), 0, 7); c.fill();
    }
  }
  drawGate(c, s, t, ox, oy, cs);
  for (const k of maze.keys) if (!k.got) drawKey(c, ox + (k.x + 0.5) * cs, oy + (k.y + 0.5) * cs, cs, t, k.x * 3 + k.y);
  // Start marker: little stone arch glyph.
  c.fillStyle = 'rgba(244,234,213,0.75)';
  c.font = `700 ${Math.max(11, cs * 0.42)}px Georgia, serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (!(Math.floor(s.px) === maze.start.x && Math.floor(s.py) === maze.start.y))
    c.fillText('⌂', ox + (maze.start.x + 0.5) * cs, oy + (maze.start.y + 0.52) * cs);
  drawKeeper(c, s, t, ox, oy, cs);
  // Fireflies drifting over the hedge.
  for (let i = 0; i < 26; i++) {
    const fx = ox + ((hash2(i, 1, 21) + t * 0.008 * (0.5 + hash2(i, 2, 21))) % 1) * cs * maze.cols;
    const fy = oy + (hash2(i, 3, 21) + Math.sin(t * 0.9 + i * 2.1) * 0.012) * cs * maze.rows;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.6 + i * 1.3));
    c.fillStyle = `rgba(255,227,140,${a})`;
    c.beginPath(); c.arc(fx, fy, 1.9, 0, 7); c.fill();
  }
  // Lantern fog: darkness gathers away from the keeper, maze stays readable.
  if (s.phase !== 'title') {
    const gx = ox + s.px * cs, gy = oy + s.py * cs;
    const rad = cs * 6.4;
    const fog = c.createRadialGradient(gx, gy, rad * 0.32, gx, gy, rad * 1.85);
    fog.addColorStop(0, 'rgba(6,10,30,0)');
    fog.addColorStop(0.55, 'rgba(6,10,30,0.18)');
    fog.addColorStop(1, 'rgba(6,10,30,0.52)');
    c.save();
    rr(c, ox - 6, oy - 6, cs * maze.cols + 12, cs * maze.rows + 12, 12);
    c.clip();
    c.fillStyle = fog;
    c.fillRect(ox - 6, oy - 6, cs * maze.cols + 12, cs * maze.rows + 12);
    c.restore();
  }
  // Particles (key sparkle / win confetti).
  for (const p of s.particles) {
    c.globalAlpha = Math.max(0, Math.min(1, p.life));
    c.fillStyle = p.color;
    c.beginPath(); c.arc(ox + p.x * cs, oy + p.y * cs, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

function drawGate(c, s, t, ox, oy, cs) {
  const { exit } = s.maze;
  const px = ox + exit.x * cs, py = oy + exit.y * cs;
  const cx = px + cs / 2, cy = py + cs / 2;
  const unlocked = s.keysGot >= s.maze.keys.length;
  const pulse = 0.6 + 0.4 * Math.sin(t * 3.2);
  const glow = c.createRadialGradient(cx, cy, 2, cx, cy, cs * 1.7);
  glow.addColorStop(0, unlocked ? `rgba(255,200,87,${0.55 * pulse + 0.25})` : 'rgba(255,170,80,0.28)');
  glow.addColorStop(1, 'rgba(255,200,87,0)');
  c.fillStyle = glow; c.fillRect(cx - cs * 1.7, cy - cs * 1.7, cs * 3.4, cs * 3.4);
  // Stone arch + golden door.
  c.fillStyle = '#5a6aa8';
  rr(c, px + cs * 0.06, py + cs * 0.02, cs * 0.88, cs * 0.98, cs * 0.4); c.fill();
  const dg = c.createLinearGradient(px, py, px, py + cs);
  dg.addColorStop(0, unlocked ? '#ffe9ad' : '#c98f3d');
  dg.addColorStop(1, unlocked ? '#ffb84d' : '#8a5f27');
  c.fillStyle = dg;
  rr(c, px + cs * 0.18, py + cs * 0.14, cs * 0.64, cs * 0.86, cs * 0.3); c.fill();
  c.strokeStyle = 'rgba(120,72,10,0.65)'; c.lineWidth = Math.max(1.2, cs * 0.045);
  c.beginPath(); c.moveTo(cx, py + cs * 0.16); c.lineTo(cx, py + cs * 0.98); c.stroke();
  c.fillStyle = '#fff7dd';
  c.beginPath(); c.arc(cx - cs * 0.09, cy + cs * 0.05, cs * 0.05, 0, 7); c.arc(cx + cs * 0.09, cy + cs * 0.05, cs * 0.05, 0, 7); c.fill();
  if (unlocked) {
    // A pillar of light once the chains fall: the way out, unmissable.
    const beam = c.createLinearGradient(cx, py - cs * 2.2, cx, py);
    beam.addColorStop(0, 'rgba(255,220,140,0)');
    beam.addColorStop(1, `rgba(255,220,140,${0.34 * pulse + 0.14})`);
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(cx - cs * 0.34, py); c.lineTo(cx - cs * 0.12, py - cs * 2.2);
    c.lineTo(cx + cs * 0.12, py - cs * 2.2); c.lineTo(cx + cs * 0.34, py);
    c.closePath(); c.fill();
  }
  // Banner flag so the way out reads from across the maze.
  c.strokeStyle = '#e8ddc0'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx, py + cs * 0.04); c.lineTo(cx, py - cs * 0.42); c.stroke();
  const wave = Math.sin(t * 5) * cs * 0.05;
  c.fillStyle = PAL.rose;
  c.beginPath();
  c.moveTo(cx, py - cs * 0.42);
  c.quadraticCurveTo(cx + cs * 0.34, py - cs * 0.44 + wave, cx + cs * 0.52, py - cs * 0.3 + wave);
  c.quadraticCurveTo(cx + cs * 0.3, py - cs * 0.2, cx, py - cs * 0.16);
  c.closePath(); c.fill();
  if (!unlocked) {
    // Chains + padlock while ember keys are missing.
    c.strokeStyle = 'rgba(30,34,58,0.9)'; c.lineWidth = Math.max(2, cs * 0.07);
    c.beginPath();
    c.moveTo(px + cs * 0.16, py + cs * 0.3); c.lineTo(px + cs * 0.84, py + cs * 0.72);
    c.moveTo(px + cs * 0.84, py + cs * 0.3); c.lineTo(px + cs * 0.16, py + cs * 0.72);
    c.stroke();
    c.fillStyle = '#39406e';
    rr(c, cx - cs * 0.14, cy - cs * 0.02, cs * 0.28, cs * 0.26, cs * 0.06); c.fill();
    c.strokeStyle = '#aebaff'; c.lineWidth = Math.max(1.6, cs * 0.05);
    c.beginPath(); c.arc(cx, cy - cs * 0.02, cs * 0.1, Math.PI, 0); c.stroke();
    c.fillStyle = PAL.goldSoft;
    c.beginPath(); c.arc(cx, cy + cs * 0.11, cs * 0.045, 0, 7); c.fill();
  }
}

export function drawKey(c, cx, cy, cs, t, phase = 0) {
  const bob = Math.sin(t * 3 + phase) * cs * 0.07;
  const glow = c.createRadialGradient(cx, cy + bob, 1, cx, cy + bob, cs * 0.75);
  glow.addColorStop(0, 'rgba(255,170,70,0.65)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
  c.fillStyle = glow; c.fillRect(cx - cs * 0.75, cy + bob - cs * 0.75, cs * 1.5, cs * 1.5);
  c.save();
  c.translate(cx, cy + bob);
  c.rotate(Math.sin(t * 2 + phase) * 0.35 - 0.5);
  c.strokeStyle = PAL.gold; c.lineWidth = Math.max(2.4, cs * 0.11); c.lineCap = 'round';
  c.beginPath(); c.arc(-cs * 0.16, 0, cs * 0.16, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(-cs * 0.02, 0); c.lineTo(cs * 0.34, 0); c.stroke();
  c.beginPath(); c.moveTo(cs * 0.24, 0); c.lineTo(cs * 0.24, cs * 0.16); c.stroke();
  c.beginPath(); c.moveTo(cs * 0.35, 0); c.lineTo(cs * 0.35, cs * 0.2); c.stroke();
  c.restore();
}

function drawKeeper(c, s, t, ox, oy, cs) {
  const x = ox + s.px * cs, y = oy + s.py * cs;
  const r = cs * 0.34;
  const moving = s.moving;
  const bob = moving ? Math.abs(Math.sin(t * 11)) * cs * 0.06 : Math.sin(t * 2.2) * cs * 0.02;
  // Lantern light pool.
  const glow = c.createRadialGradient(x, y, 2, x, y, cs * 2.5);
  glow.addColorStop(0, 'rgba(255,214,120,0.5)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  c.fillStyle = glow; c.fillRect(x - cs * 2.5, y - cs * 2.5, cs * 5, cs * 5);
  // Shadow.
  c.fillStyle = 'rgba(3,8,20,0.45)';
  c.beginPath(); c.ellipse(x, y + r * 0.92, r * 0.85, r * 0.3, 0, 0, 7); c.fill();
  // Cloak (teal, flaring with the walk bob).
  const sway = Math.sin(t * (moving ? 11 : 2.2)) * r * 0.08;
  const cg = c.createLinearGradient(x, y - r, x, y + r);
  cg.addColorStop(0, '#35b5a5'); cg.addColorStop(1, '#16697a');
  c.fillStyle = cg;
  c.beginPath();
  c.moveTo(x, y - r * 1.05 - bob);
  c.quadraticCurveTo(x + r * 1.05, y - r * 0.25 - bob, x + r * 0.82 + sway, y + r * 0.92);
  c.quadraticCurveTo(x, y + r * 0.62, x - r * 0.82 + sway, y + r * 0.92);
  c.quadraticCurveTo(x - r * 1.05, y - r * 0.25 - bob, x, y - r * 1.05 - bob);
  c.fill();
  // Hood + face, turned toward travel direction.
  const fx = x + s.face.x * r * 0.16, fy = y - r * 0.52 - bob + s.face.y * r * 0.08;
  c.fillStyle = '#0f5a68';
  c.beginPath(); c.arc(x, y - r * 0.55 - bob, r * 0.62, 0, 7); c.fill();
  c.fillStyle = '#ffd9b3';
  c.beginPath(); c.arc(fx, fy, r * 0.44, 0, 7); c.fill();
  c.fillStyle = '#26304f';
  const ex = s.face.x * r * 0.1, ey = s.face.y * r * 0.06;
  c.beginPath();
  c.arc(fx - r * 0.16 + ex, fy - r * 0.04 + ey, r * 0.065, 0, 7);
  c.arc(fx + r * 0.16 + ex, fy - r * 0.04 + ey, r * 0.065, 0, 7);
  c.fill();
  c.strokeStyle = '#b06a4a'; c.lineWidth = Math.max(1.2, r * 0.05); c.lineCap = 'round';
  c.beginPath(); c.arc(fx + ex, fy + r * 0.1 + ey, r * 0.14, 0.25, Math.PI - 0.25); c.stroke();
  c.fillStyle = 'rgba(239,111,156,0.55)';
  c.beginPath(); c.arc(fx - r * 0.3, fy + r * 0.12, r * 0.1, 0, 7); c.arc(fx + r * 0.3, fy + r * 0.12, r * 0.1, 0, 7); c.fill();
  // Scarf.
  c.fillStyle = PAL.rose;
  rr(c, x - r * 0.5, y - r * 0.18 - bob, r, r * 0.3, r * 0.14); c.fill();
  // Swinging lantern in the leading hand.
  const lx = x + (s.face.x >= 0 ? 1 : -1) * r * 0.95 + Math.sin(t * (moving ? 11 : 2.4)) * r * 0.16;
  const ly = y + r * 0.28 - bob * 0.5;
  c.strokeStyle = '#6b4a1f'; c.lineWidth = Math.max(1.4, r * 0.06);
  c.beginPath(); c.moveTo(x + (s.face.x >= 0 ? 1 : -1) * r * 0.55, y + r * 0.05 - bob); c.lineTo(lx, ly - r * 0.34); c.stroke();
  const lg = c.createRadialGradient(lx, ly, 1, lx, ly, r * 1.5);
  lg.addColorStop(0, 'rgba(255,230,160,0.95)'); lg.addColorStop(1, 'rgba(255,190,80,0)');
  c.fillStyle = lg; c.fillRect(lx - r * 1.5, ly - r * 1.5, r * 3, r * 3);
  c.fillStyle = '#8a5a22';
  rr(c, lx - r * 0.2, ly - r * 0.34, r * 0.4, r * 0.62, r * 0.1); c.fill();
  c.fillStyle = '#ffe9ad';
  rr(c, lx - r * 0.13, ly - r * 0.24, r * 0.26, r * 0.42, r * 0.07); c.fill();
  c.fillStyle = '#fff7dd';
  c.beginPath(); c.arc(lx, ly - r * 0.02, r * 0.09, 0, 7); c.fill();
}

function panel(c, x, y, w, h) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
  rr(c, x, y, w, h, 16); c.fillStyle = PAL.panel; c.fill();
  c.restore();
  rr(c, x, y, w, h, 16); c.strokeStyle = PAL.panelEdge; c.lineWidth = 1.6; c.stroke();
}
function button(c, b, hot, primary = false) {
  rr(c, b.x, b.y, b.w, b.h, 12);
  c.fillStyle = primary ? (hot ? '#ffd27a' : PAL.gold) : (hot ? '#2a3868' : '#1b2650');
  c.fill();
  c.strokeStyle = primary ? '#a86f14' : '#4a5ca8'; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = primary ? '#4a2f05' : PAL.cream;
  c.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
}

function drawHud(c, s, t) {
  const x = 940, w = 304;
  panel(c, x, 84, w, 500);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = PAL.goldSoft;
  c.font = '700 21px Georgia, serif';
  c.fillText('The Sunken Lantern', x + 20, 118);
  c.fillStyle = PAL.dim;
  c.font = '600 14px "Trebuchet MS", Verdana, sans-serif';
  c.fillText(LEVELS[s.level].name, x + 20, 140);
  // Timer + steps, the counted run.
  c.fillStyle = PAL.cream;
  c.font = '700 44px "Trebuchet MS", Verdana, sans-serif';
  c.fillText(fmtTime(s.time), x + 20, 192);
  c.fillStyle = PAL.dim; c.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('TIME', x + 22, 210);
  c.fillStyle = PAL.cream; c.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
  c.textAlign = 'right';
  c.fillText(String(s.steps), x + w - 20, 192);
  c.fillStyle = PAL.dim; c.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('STEPS', x + w - 20, 210);
  c.textAlign = 'left';
  // Ember keys.
  c.fillStyle = PAL.dim; c.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('EMBER KEYS', x + 20, 238);
  s.maze.keys.forEach((k, i) => {
    const kx = x + 44 + i * 50, ky = 268;
    if (k.got) drawKey(c, kx, ky, 34, t, i * 2);
    else {
      c.save(); c.globalAlpha = 0.28;
      drawKey(c, kx, ky, 34, 0, i * 2);
      c.restore();
    }
  });
  c.fillStyle = PAL.cream; c.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  c.fillText(`${s.keysGot} / ${s.maze.keys.length}`, x + 36 + s.maze.keys.length * 50, 276);
  // Objective + compass.
  const obj = s.keysGot >= s.maze.keys.length ? 'The gate is open — run for the flag!' : 'Find the ember keys, then the gate.';
  c.fillStyle = PAL.goldSoft; c.font = '600 14.5px "Trebuchet MS", Verdana, sans-serif';
  c.fillText(obj, x + 20, 312);
  if (s.objective) {
    const ang = Math.atan2(s.objective.y + 0.5 - s.py, s.objective.x + 0.5 - s.px);
    const cxp = x + w - 44, cyp = 268;
    c.strokeStyle = '#4a5ca8'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(cxp, cyp, 24, 0, 7); c.stroke();
    c.fillStyle = PAL.dim; c.font = '700 11px "Trebuchet MS", sans-serif';
    c.textAlign = 'center'; c.fillText('N', cxp, cyp - 29);
    c.save(); c.translate(cxp, cyp); c.rotate(ang);
    c.fillStyle = PAL.gold;
    c.beginPath(); c.moveTo(17, 0); c.lineTo(-9, -7); c.lineTo(-4, 0); c.lineTo(-9, 7); c.closePath(); c.fill();
    c.restore(); c.textAlign = 'left';
  }
  // Minimap: fills as you explore.
  c.fillStyle = PAL.dim; c.font = '600 12px "Trebuchet MS", Verdana, sans-serif';
  c.fillText(`MAP — ${Math.round(s.exploredPct * 100)}% EXPLORED`, x + 20, 342);
  drawMinimap(c, s, x + 20, 352, w - 40, 158, t);
  c.fillStyle = PAL.dim; c.font = '500 13px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('WASD / arrows — walk · click — pathfind', x + 20, 540);
  c.fillText('Shift — hurry · H — hint (+5s) · R — restart', x + 20, 562);
  for (const [id, b] of Object.entries(BUTTONS)) button(c, b, s.hover === id);
  if (s.toast && t < s.toastUntil) {
    c.save();
    c.globalAlpha = Math.min(1, (s.toastUntil - t) * 2);
    panel(c, 330, 30, 620, 46);
    c.fillStyle = PAL.goldSoft;
    c.font = '700 19px "Trebuchet MS", Verdana, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(s.toast, 640, 54);
    c.restore();
  }
}

function drawMinimap(c, s, x, y, w, h, t) {
  const { maze } = s;
  rr(c, x, y, w, h, 10); c.fillStyle = '#0a1130'; c.fill();
  rr(c, x, y, w, h, 10); c.strokeStyle = '#33437e'; c.lineWidth = 1.4; c.stroke();
  const cs = Math.min(w / maze.cols, h / maze.rows);
  const ox = x + (w - cs * maze.cols) / 2, oy = y + (h - cs * maze.rows) / 2;
  for (let gy = 0; gy < maze.rows; gy++) for (let gx = 0; gx < maze.cols; gx++) {
    if (!s.explored.has(gx + ',' + gy)) continue;
    c.fillStyle = maze.grid[gy][gx] ? '#2c5a49' : '#3d6b80';
    c.fillRect(ox + gx * cs, oy + gy * cs, cs - 0.4, cs - 0.4);
  }
  // Seen keys / gate get markers; unseen stay secret.
  for (const k of maze.keys) {
    if (k.got || !s.explored.has(k.x + ',' + k.y)) continue;
    c.fillStyle = PAL.ember;
    c.beginPath(); c.arc(ox + (k.x + 0.5) * cs, oy + (k.y + 0.5) * cs, Math.max(2.4, cs * 0.34), 0, 7); c.fill();
  }
  if (s.explored.has(maze.exit.x + ',' + maze.exit.y)) {
    c.fillStyle = PAL.gold;
    const ex = ox + (maze.exit.x + 0.5) * cs, ey = oy + (maze.exit.y + 0.5) * cs;
    c.beginPath();
    c.moveTo(ex, ey - cs * 0.55); c.lineTo(ex + cs * 0.45, ey); c.lineTo(ex, ey + cs * 0.55); c.lineTo(ex - cs * 0.45, ey);
    c.closePath(); c.fill();
  }
  const px = ox + s.px * cs, py = oy + s.py * cs;
  const pulse = 1 + 0.25 * Math.sin(t * 5);
  c.fillStyle = 'rgba(255,200,87,0.4)';
  c.beginPath(); c.arc(px, py, cs * 0.85 * pulse, 0, 7); c.fill();
  c.fillStyle = '#fff3c4';
  c.beginPath(); c.arc(px, py, Math.max(2.6, cs * 0.4), 0, 7); c.fill();
  c.strokeStyle = '#a86f14'; c.lineWidth = 1.4; c.stroke();
}

function drawTitle(c, s, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(8,12,34,0.42)');
  g.addColorStop(0.6, 'rgba(8,12,34,0.62)');
  g.addColorStop(1, 'rgba(8,12,34,0.88)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  c.fillStyle = PAL.rose;
  c.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('✦  A  M A Z E  A T  D U S K  ✦', W / 2, 128);
  c.save();
  c.shadowColor = 'rgba(255,180,80,0.65)'; c.shadowBlur = 34;
  c.fillStyle = PAL.goldSoft;
  c.font = '700 84px Georgia, "Times New Roman", serif';
  c.fillText('The Sunken Lantern', W / 2, 212);
  c.restore();
  c.fillStyle = PAL.cream;
  c.font = '500 21px Georgia, serif';
  c.fillText('Gather the ember keys, unlock the golden gate, and beat your best time.', W / 2, 254);
  c.fillStyle = PAL.dim;
  c.font = '500 16px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('Walk with WASD / arrow keys — or click any corridor and the keeper will find the way.', W / 2, 286);
  c.fillText('Your map fills in as you explore. The compass points to your next key.', W / 2, 312);
  // Level cards.
  LEVEL_CARDS.forEach((card, i) => {
    const sel = s.level === i;
    c.save();
    if (sel) { c.shadowColor = 'rgba(255,200,87,0.55)'; c.shadowBlur = 22; }
    rr(c, card.x, card.y, card.w, card.h, 16);
    c.fillStyle = sel ? 'rgba(58,48,18,0.94)' : 'rgba(16,22,48,0.92)';
    c.fill();
    c.restore();
    rr(c, card.x, card.y, card.w, card.h, 16);
    c.strokeStyle = sel ? PAL.gold : PAL.panelEdge; c.lineWidth = sel ? 2.6 : 1.6; c.stroke();
    c.fillStyle = sel ? PAL.goldSoft : PAL.cream;
    c.font = '700 19px Georgia, serif';
    c.fillText(LEVELS[i].name, card.x + card.w / 2, card.y + 36);
    c.fillStyle = PAL.dim;
    c.font = '500 14.5px "Trebuchet MS", Verdana, sans-serif';
    c.fillText(`${LEVELS[i].cols}×${LEVELS[i].rows} maze · ${LEVELS[i].keys} ember keys`, card.x + card.w / 2, card.y + 62);
    const best = s.best[i];
    c.fillStyle = best ? PAL.teal : PAL.dim;
    c.fillText(best ? `Best ${fmtTime(best.time)} · ${best.steps} steps` : `Par ${fmtTime(LEVELS[i].par)} — no run yet`, card.x + card.w / 2, card.y + 86);
  });
  const pulse = 0.75 + 0.25 * Math.sin(t * 3.4);
  c.save(); c.globalAlpha = pulse;
  c.fillStyle = PAL.gold;
  c.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('Press ENTER or click a maze to begin', W / 2, 622);
  c.restore();
  c.fillStyle = PAL.dim;
  c.font = '500 14px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('Keys 1–3 choose a maze · Shift hurries · H reveals the path (+5s) · R restarts', W / 2, 654);
}

function drawWin(c, s, t) {
  c.fillStyle = 'rgba(8,12,34,0.55)';
  c.fillRect(0, 0, W, H);
  panel(c, 372, 128, 536, 448);
  c.textAlign = 'center';
  c.fillStyle = PAL.rose;
  c.font = '700 16px "Trebuchet MS", Verdana, sans-serif';
  c.fillText('✦  T H E  G A T E  O P E N S  ✦', W / 2, 182);
  c.save();
  c.shadowColor = 'rgba(255,180,80,0.7)'; c.shadowBlur = 26;
  c.fillStyle = PAL.goldSoft;
  c.font = '700 54px Georgia, serif';
  c.fillText('You found the way out!', W / 2, 240);
  c.restore();
  // Star rating against par.
  const par = LEVELS[s.level].par;
  const stars = s.time <= par ? 3 : s.time <= par * 1.6 ? 2 : 1;
  for (let i = 0; i < 3; i++) {
    const sx = W / 2 + (i - 1) * 74, sy = 302 + (i === 1 ? -12 : 0);
    c.save();
    c.translate(sx, sy);
    c.rotate(Math.sin(t * 2 + i) * 0.08);
    c.fillStyle = i < stars ? PAL.gold : 'rgba(154,167,212,0.3)';
    c.beginPath();
    for (let p = 0; p < 10; p++) {
      const a = -Math.PI / 2 + (p * Math.PI) / 5;
      const rad = p % 2 ? 13 : 30;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (p === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.fill();
    c.restore();
  }
  const rows = [
    ['Time', fmtTime(s.time)], ['Steps', String(s.steps)],
    ['Map explored', `${Math.round(s.exploredPct * 100)}%`],
    ['Hints used', String(s.hints)],
  ];
  rows.forEach(([k, v], i) => {
    const y = 368 + i * 32;
    c.textAlign = 'left'; c.fillStyle = PAL.dim;
    c.font = '600 17px "Trebuchet MS", Verdana, sans-serif';
    c.fillText(k, 472, y);
    c.textAlign = 'right'; c.fillStyle = PAL.cream;
    c.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
    c.fillText(v, 808, y);
  });
  c.textAlign = 'center';
  if (s.newBest) {
    c.fillStyle = PAL.teal;
    c.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
    c.fillText('★ New personal best for this maze! ★', W / 2, 492);
  }
  button(c, WIN_BUTTONS.next, s.hover === 'next', true);
  button(c, WIN_BUTTONS.replay, s.hover === 'replay');
}

export function draw(c, s, t) {
  sky(c, t);
  // Header strip.
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = PAL.cream;
  c.font = '700 25px Georgia, serif';
  c.fillText('🏮 The Sunken Lantern', 128, 52);
  c.fillStyle = PAL.dim;
  c.font = '500 15px "Trebuchet MS", Verdana, sans-serif';
  c.fillText(s.phase === 'title' ? 'three mazes, one lantern' : LEVELS[s.level].name, 130, 76);
  drawMaze(c, s, t);
  if (s.phase !== 'title') drawHud(c, s, t);
  if (s.phase === 'title') drawTitle(c, s, t);
  if (s.phase === 'win') drawWin(c, s, t);
}
