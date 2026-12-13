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
  right: () => { tone(660, 0.12, 'triangle', 0.16); tone(990, 0.22, 'triangle', 0.16, 0.09); },
  wrong: () => { tone(300, 0.14, 'sine', 0.12, 0, -80); tone(240, 0.2, 'sine', 0.1, 0.12, -60); },
  coin: () => { tone(1320, 0.07, 'square', 0.06); tone(1760, 0.18, 'square', 0.06, 0.06); },
  zap: () => { noise(0.25, 0.12, 0, 2000); tone(120, 0.25, 'sawtooth', 0.08, 0, 600); },
  buzz: () => { for (let i = 0; i < 4; i++) tone(110, 0.08, 'sawtooth', 0.08, i * 0.1); },
  light: () => { tone(523, 0.1, 'sine', 0.14); tone(784, 0.1, 'sine', 0.14, 0.08); tone(1046, 0.3, 'sine', 0.14, 0.16); },
  win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, 'triangle', 0.14, i * 0.08)); },
  levelup: () => { [392, 523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.2, 'square', 0.07, i * 0.09)); },
  whoosh: () => noise(0.3, 0.08, 0, 400),
  pop: () => { tone(200, 0.08, 'sine', 0.2, 0, 600); noise(0.08, 0.1); },
  open: () => { noise(0.4, 0.1, 0, 1200); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.15, 'triangle', 0.1, 0.25 + i * 0.07)); },
};
export function sfx(name) {
  if (!S.settings.sound) return;
  try { SOUNDS[name] && SOUNDS[name](); } catch (e) { }
}
export function buzz(pattern = 12) {
  if (!S.settings.haptics) return;
  try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; navigator.vibrate && navigator.vibrate(pattern); } catch (e) { }
}

// ---- confetti ----
const cv = () => document.getElementById('confetti');
let parts = [], raf = null;
export function confetti(n = 120, origin) {
  const c = cv(); if (!c) return;
  const W = c.width = innerWidth * devicePixelRatio, H = c.height = innerHeight * devicePixelRatio;
  const colors = ['#FFD23F', '#FF5DA2', '#3DE0FF', '#4BE38A', '#FF8C42', '#9B7BFF'];
  const ox = (origin?.x ?? innerWidth / 2) * devicePixelRatio, oy = (origin?.y ?? innerHeight / 3) * devicePixelRatio;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = (4 + Math.random() * 9) * devicePixelRatio;
    parts.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6 * devicePixelRatio, r: (4 + Math.random() * 5) * devicePixelRatio,
      c: colors[i % colors.length], rot: Math.random() * 6, vr: Math.random() * .3 - .15, life: 120 + Math.random() * 60, shape: Math.random() < .3 ? 'bolt' : 'rect' });
  }
  if (!raf) loop();
  function loop() {
    const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
    parts = parts.filter(p => p.life > 0 && p.y < H + 40);
    for (const p of parts) {
      p.vy += 0.25 * devicePixelRatio; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.globalAlpha = Math.min(1, p.life / 40);
      if (p.shape === 'bolt') { g.font = `${p.r * 3}px sans-serif`; g.fillText('⚡', -p.r, p.r); }
      else g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      g.restore();
    }
    if (parts.length) raf = requestAnimationFrame(loop); else { raf = null; g.clearRect(0, 0, W, H); }
  }
}

export function bulbBurst() {
  const el = document.createElement('div');
  el.className = 'burst';
  el.innerHTML = '<div class="rays"></div><div class="b">💡</div>';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

export function coinFly(fromEl, count = 6, emoji = '🪙') {
  const target = document.querySelector('#coinchip');
  if (!fromEl || !target) return;
  const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
  if ((!b.width && !b.height) || (!a.width && !a.height)) return;
  for (let i = 0; i < count; i++) {
    const c = document.createElement('div');
    c.className = 'coinfly'; c.textContent = emoji;
    c.style.left = (a.left + a.width / 2 + (Math.random() * 60 - 30)) + 'px';
    c.style.top = (a.top + a.height / 2 + (Math.random() * 30 - 15)) + 'px';
    document.body.appendChild(c);
    setTimeout(() => { c.style.left = (b.left + 10) + 'px'; c.style.top = (b.top + 4) + 'px'; c.style.opacity = '.3'; c.style.transform = 'scale(.6)'; }, 30 + i * 60);
    setTimeout(() => c.remove(), 900 + i * 60);
  }
}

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
