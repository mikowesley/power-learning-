// Sounds are made on the fly with WebAudio (no files to download).
import { S } from './store.js';

let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
document.addEventListener('pointerdown', () => { if (S.settings.sound) ac(); }, { once: true });

function tone(freq, dur = 0.12, type = 'sine', vol = 0.18, when = 0, slide = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur = 0.2, vol = 0.12, when = 0, hp = 800) {
  const a = ac(); if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource(); s.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = a.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + when);
}

const SOUNDS = {
  tap: () => tone(660, 0.05, 'triangle', 0.08),
  place: () => { tone(320, 0.06, 'square', 0.06); tone(520, 0.05, 'triangle', 0.07, 0.04); },
  click: () => tone(900, 0.03, 'square', 0.05),
  right: () => tone(1000, 0.09, 'sine', 0.09),
  wrong: () => tone(220, 0.16, 'sine', 0.09),
  coin: () => tone(1400, 0.04, 'sine', 0.05),
  zap: () => { noise(0.25, 0.12, 0, 2000); tone(120, 0.25, 'sawtooth', 0.08, 0, 600); },
  buzz: () => { for (let i = 0; i < 4; i++) tone(110, 0.08, 'sawtooth', 0.08, i * 0.1); },
  light: () => tone(1000, 0.06, 'sine', 0.06),
  win: () => { tone(880, 0.08, 'sine', 0.08); tone(1320, 0.12, 'sine', 0.08, 0.1); },
  levelup: () => { tone(880, 0.08, 'sine', 0.08); tone(1320, 0.12, 'sine', 0.08, 0.1); },
  whoosh: () => noise(0.3, 0.08, 0, 400),
  pop: () => { tone(200, 0.08, 'sine', 0.2, 0, 600); noise(0.08, 0.1); },
  open: () => tone(1000, 0.06, 'sine', 0.07),
};
export function sfx(name) {
  if (!S.settings.sound) return;
  try { SOUNDS[name] && SOUNDS[name](); } catch (e) { }
}
export function buzz(pattern = 12) {
  if (!S.settings.haptics) return;
  try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; navigator.vibrate && navigator.vibrate(pattern); } catch (e) { }
}

// Celebrations are retired (no confetti, bursts or flying coins). The names stay so older code still runs.
export function confetti() {}
export function bulbBurst() {}
export function coinFly() {}

// Workshop bench sounds: realistic clicks, pops and tones (no cartoon jingles).
// audio() gives the shared AudioContext, or null when sound is off.
export function audio() { return S.settings.sound ? ac() : null; }
export function benchSound(kind) {
  if (!S.settings.sound) return;
  if (kind === 'pop') { noise(0.18, 0.35, 0, 300); tone(140, 0.12, 'square', 0.12, 0, -60); }
  else if (kind === 'crackle') { for (let i = 0; i < 5; i++) noise(0.03, 0.12, i * 0.07 + Math.random() * 0.03, 2500); }
  else if (kind === 'snap') { noise(0.05, 0.25, 0, 1500); }
  else if (kind === 'click') tone(1800, 0.015, 'square', 0.05);
  else if (kind === 'beep') tone(2700, 0.12, 'square', 0.05);
  else if (kind === 'hiss') noise(1.2, 0.12, 0, 3000);
  else if (kind === 'ding') { tone(659, 0.9, 'sine', 0.12); tone(523, 1.1, 'sine', 0.12, 0.55); }
}
