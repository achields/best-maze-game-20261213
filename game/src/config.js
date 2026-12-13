// The Sunken Lantern — shared constants: canvas, levels, palette.
export const W = 1280, H = 720;
// Maze board geometry on the 1280x720 stage (HUD lives right + top).
export const BOARD = { x: 36, y: 96, w: 884, h: 588 };
export const LEVELS = [
  { name: 'I · The Garden Hedge', cols: 21, rows: 13, keys: 2, braid: 0.16, par: 95 },
  { name: 'II · The Sunken Court', cols: 27, rows: 17, keys: 3, braid: 0.12, par: 150 },
  { name: 'III · The Drowned Vault', cols: 33, rows: 21, keys: 3, braid: 0.09, par: 230 },
];
export const PAL = {
  ink: '#0b1026', panel: 'rgba(16,22,48,0.88)', panelEdge: '#3d4a86',
  gold: '#ffc857', goldSoft: '#ffe3a3', ember: '#ff8c42', teal: '#2ec4b6',
  cream: '#f4ead5', dim: '#9aa7d4', rose: '#ef6f9c',
};
export const fmtTime = (s) => {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
