// Notes and feedback text (this file used to hold the cartoon mascot).
import { S } from './store.js';

const HATS = {
  party: '<path d="M38 8 L50 -18 L62 8 Z" fill="#A6B1B6" stroke="#fff" stroke-width="2"/><circle cx="50" cy="-19" r="4" fill="#3DE0FF"/>',
  hardhat: '<path d="M28 12 Q50 -12 72 12 Z" fill="#FFB800" stroke="#B07A00" stroke-width="2"/><rect x="24" y="10" width="52" height="6" rx="3" fill="#FFB800" stroke="#B07A00" stroke-width="2"/>',
  cowboy: '<ellipse cx="50" cy="12" rx="32" ry="6" fill="#8B5A2B"/><path d="M36 12 Q38 -10 50 -6 Q62 -10 64 12 Z" fill="#A0522D"/>',
  crown: '<path d="M32 12 L34 -6 L42 4 L50 -10 L58 4 L66 -6 L68 12 Z" fill="#FFD700" stroke="#B8860B" stroke-width="2"/>',
  shades: '',
  grad: '<rect x="30" y="2" width="40" height="8" fill="#222"/><path d="M22 2 L50 -8 L78 2 L50 12 Z" fill="#333"/><line x1="72" y1="2" x2="76" y2="16" stroke="#FFD23F" stroke-width="2"/>',
};
export const HAT_LIST = [
  { id: 'party', e: '🥳', n: 'Party hat' }, { id: 'hardhat', e: '⛑️', n: 'Hard hat' }, { id: 'cowboy', e: '🤠', n: 'Cowboy hat' },
  { id: 'shades', e: '😎', n: 'Cool shades' }, { id: 'grad', e: '🎓', n: 'Grad cap' }, { id: 'crown', e: '👑', n: 'Crown' },
];

// The old cartoon mascot is retired. These keep the same names so older screens still work:
// sparky() draws nothing, say() makes a plain note box.
export function sparkySVG() { return ''; }
export function sparky() { const d = document.createElement('span'); d.className = 'sparky'; d.hidden = true; return d; }

const TONE = { sad: 'warn', think: 'warn', wow: 'ok', party: 'ok' };
// A short note. text can contain simple HTML (b).
export function say(text, mood = 'happy') {
  const w = document.createElement('div');
  w.className = 'say fadein';
  const b = document.createElement('div');
  b.className = 'bubble' + (TONE[mood] ? ' ' + TONE[mood] : '');
  b.innerHTML = text;
  w.appendChild(b);
  return w;
}

// Short shop tips shown where the old jokes were. Every one is true and practical.
export const JOKES = [
  'Shop tip: measure voltage across a part, current through it. The meter goes in series for amps.',
  'Shop tip: a 9 V battery reads about 9.5 V new. Under 7 V it is done for most things.',
  'Shop tip: one hand in your pocket around live circuits keeps current from crossing your chest.',
  'Shop tip: the long leg of an LED is the + side (anode). The flat edge of the rim marks the − side.',
  'Shop tip: a fuse protects the wire, not the gadget. Size it to the wire.',
  'Shop tip: in the US, the narrow slot of an outlet is the hot side, the wide one is neutral.',
  'Shop tip: kWh on your bill = watts × hours ÷ 1,000. A 1,000 W heater for 1 hour is 1 kWh.',
  'Shop tip: copper wire gets thicker as the AWG number gets smaller. 12 AWG is thicker than 14.',
  'Shop tip: a GFCI outlet trips when about 5 mA goes missing, faster than a person can be hurt.',
  'Shop tip: charge lithium cells to 4.20 V, no higher, and never charge one that is swollen.',
];
export const CHEERS = ['Correct.', 'Right.', 'That\'s it.', 'Correct, nice work.', 'Exactly right.'];
export const COMFORT = ['Not quite. Here\'s why:', 'Not this one. The reason:', 'Close, but no. Here\'s the idea:'];
export const pick = a => a[Math.floor(Math.random() * a.length)];
