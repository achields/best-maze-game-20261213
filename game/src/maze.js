// Maze generation (recursive backtracker + braiding), BFS pathfinding,
// key/exit placement far from the start, and exploration bookkeeping.
import { makeRng, hash2 } from './random.js';

// Grid cells are odd-coordinate rooms; walls fill even lines. 1 = wall.
export function generateMaze(level, seed) {
  const { cols, rows, braid } = level;
  const rng = makeRng(seed * 7919 + cols * 131 + rows);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));
  const stack = [[1, 1]];
  grid[1][1] = 0;
  const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const opts = dirs.filter(([dx, dy]) => {
      const nx = cx + dx, ny = cy + dy;
      return nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && grid[ny][nx] === 1;
    });
    if (!opts.length) { stack.pop(); continue; }
    const [dx, dy] = opts[Math.floor(rng() * opts.length)];
    grid[cy + dy / 2][cx + dx / 2] = 0;
    grid[cy + dy][cx + dx] = 0;
    stack.push([cx + dx, cy + dy]);
  }
  // Braid: knock through some dead-end walls so loops reward route choice.
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (grid[y][x] !== 1) continue;
    const horiz = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
    const vert = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
    if ((horiz || vert) && rng() < braid) grid[y][x] = 0;
  }
  const start = { x: 1, y: 1 };
  const dist = bfsDist(grid, start);
  // Exit: the farthest reachable cell from the start (bottom-right biased).
  let exit = start, best = -1;
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (grid[y][x] || dist[y][x] < 0) continue;
    const score = dist[y][x] + (x + y) * 0.35;
    if (score > best) { best = score; exit = { x, y }; }
  }
  // Keys: spread out, far from start, not on the exit, prefer dead ends.
  const cands = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (grid[y][x] || (x === exit.x && y === exit.y) || (x === 1 && y === 1)) continue;
    const open = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy]) => !grid[y+dy][x+dx]).length;
    cands.push({ x, y, d: dist[y][x], dead: open === 1 ? 14 : 0, jitter: hash2(x, y, seed) * 10 });
  }
  cands.sort((a, b) => (b.d + b.dead + b.jitter) - (a.d + a.dead + a.jitter));
  const keys = [];
  for (const c of cands) {
    if (keys.length >= level.keys) break;
    if (keys.every((k) => Math.abs(k.x - c.x) + Math.abs(k.y - c.y) >= 8)) keys.push({ x: c.x, y: c.y, got: false });
  }
  while (keys.length < level.keys && cands.length) {
    const c = cands.shift();
    if (!keys.some((k) => k.x === c.x && k.y === c.y)) keys.push({ x: c.x, y: c.y, got: false });
  }
  // Decor: deterministic flowers / runestones / puddles on floor cells.
  const decor = [];
  for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) {
    if (grid[y][x]) continue;
    const r = hash2(x, y, seed + 55);
    if (r < 0.10) decor.push({ x, y, kind: 'flower', v: hash2(x, y, seed + 56) });
    else if (r < 0.15) decor.push({ x, y, kind: 'puddle', v: r });
    else if (r < 0.18) decor.push({ x, y, kind: 'rune', v: r });
  }
  return { grid, cols, rows, start, exit, keys, decor, solution: bfsPath(grid, start, exit) };
}

export function bfsDist(grid, from) {
  const rows = grid.length, cols = grid[0].length;
  const dist = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const q = [[from.x, from.y]];
  dist[from.y][from.x] = 0;
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (grid[ny][nx] || dist[ny][nx] >= 0) continue;
      dist[ny][nx] = dist[y][x] + 1;
      q.push([nx, ny]);
    }
  }
  return dist;
}

// Shortest cell path (inclusive) or null. Used for click-to-walk and shots.
export function bfsPath(grid, from, to) {
  const rows = grid.length, cols = grid[0].length;
  const prev = new Map();
  const seen = new Set([from.x + ',' + from.y]);
  const q = [[from.x, from.y]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    if (x === to.x && y === to.y) {
      const path = [];
      let cur = [x, y];
      while (cur) { path.push({ x: cur[0], y: cur[1] }); cur = prev.get(cur[0] + ',' + cur[1]); }
      return path.reverse();
    }
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy, id = nx + ',' + ny;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (grid[ny][nx] || seen.has(id)) continue;
      seen.add(id);
      prev.set(id, [x, y]);
      q.push([nx, ny]);
    }
  }
  return null;
}
