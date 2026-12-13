// Tiny WebAudio synth: footsteps, key chime, gate fanfare, ambient pad.
// Created lazily on first user gesture; silent (and safe) before that.
let ctx = null, master = null, padOn = false;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startPad();
  } catch { ctx = null; }
}
function tone(freq, t0, dur, type = 'sine', vol = 0.18, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
export const sfx = {
  step(alt) { if (ctx) tone(alt ? 190 : 165, ctx.currentTime, 0.07, 'triangle', 0.05, -60); },
  bump() { if (ctx) tone(90, ctx.currentTime, 0.09, 'square', 0.04, -30); },
  key() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [880, 1174.7, 1568].forEach((f, i) => tone(f, t + i * 0.09, 0.35, 'sine', 0.16));
  },
  locked() { if (ctx) { const t = ctx.currentTime; tone(220, t, 0.16, 'square', 0.07); tone(185, t + 0.14, 0.22, 'square', 0.07); } },
  win() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, t + i * 0.13, 0.7, 'triangle', 0.18));
    tone(261.6, t, 1.4, 'sine', 0.12);
  },
  click() { if (ctx) tone(660, ctx.currentTime, 0.06, 'sine', 0.08); },
};
function startPad() {
  if (!ctx || padOn) return;
  padOn = true;
  // Slow dusk pad: two detuned triangles through a lowpass, breathing LFO.
  const g = ctx.createGain(); g.gain.value = 0.035;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620;
  [130.81, 196, 261.63].forEach((fr) => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = fr;
    o.connect(f); o.start();
  });
  f.connect(g).connect(master);
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 0.07; lg.gain.value = 0.016;
  lfo.connect(lg).connect(g.gain); lfo.start();
}
