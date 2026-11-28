// Sparky, the friendly spark guide.
import { S } from './store.js';

const HATS = {
  party: '<path d="M38 8 L50 -18 L62 8 Z" fill="#FF5DA2" stroke="#fff" stroke-width="2"/><circle cx="50" cy="-19" r="4" fill="#3DE0FF"/>',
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

export function sparkySVG(mood = 'happy', hat = S.hat) {
  const mouth = {
    happy: '<path d="M40 62 Q50 72 60 62" stroke="#3A1A00" stroke-width="4" fill="none" stroke-linecap="round"/>',
    wow: '<ellipse cx="50" cy="65" rx="6" ry="7" fill="#3A1A00"/>',
    think: '<path d="M42 65 L58 63" stroke="#3A1A00" stroke-width="4" stroke-linecap="round"/>',
    sad: '<path d="M41 67 Q50 60 59 67" stroke="#3A1A00" stroke-width="4" fill="none" stroke-linecap="round"/>',
    party: '<path d="M38 60 Q50 76 62 60 Z" fill="#3A1A00"/><path d="M44 66 Q50 71 56 66" fill="#FF5DA2"/>',
  }[mood] || '';
  const shades = hat === 'shades' ? '<rect x="30" y="42" width="17" height="11" rx="4" fill="#111"/><rect x="53" y="42" width="17" height="11" rx="4" fill="#111"/><line x1="47" y1="46" x2="53" y2="46" stroke="#111" stroke-width="3"/>' : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="sg" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF6B0"/><stop offset=".55" stop-color="#FFD23F"/><stop offset="1" stop-color="#FF9E1B"/></radialGradient></defs>
  <g class="body">
    <path d="M50 4 L60 30 L88 22 L68 46 L92 66 L62 66 L56 96 L44 70 L14 80 L32 56 L8 38 L38 36 Z" fill="url(#sg)" stroke="#FFF1B0" stroke-width="3" stroke-linejoin="round"/>
    <g class="eyes"><ellipse cx="40" cy="47" rx="5.5" ry="7" fill="#3A1A00"/><ellipse cx="60" cy="47" rx="5.5" ry="7" fill="#3A1A00"/>
    <circle cx="42" cy="44" r="2" fill="#fff"/><circle cx="62" cy="44" r="2" fill="#fff"/></g>
    <circle cx="31" cy="58" r="5" fill="#FF7BAA" opacity=".55"/><circle cx="69" cy="58" r="5" fill="#FF7BAA" opacity=".55"/>
    ${mouth}${shades}
    ${hat && HATS[hat] ? `<g transform="translate(0,6)">${HATS[hat]}</g>` : ''}
  </g></svg>`;
}

export function sparky(mood = 'happy', size = 72) {
  const d = document.createElement('div');
  d.className = 'sparky';
  d.style.width = d.style.height = size + 'px';
  d.innerHTML = sparkySVG(mood);
  return d;
}

// Speech: mascot + bubble. text can contain simple HTML (b).
export function say(text, mood = 'happy', size = 64) {
  const w = document.createElement('div');
  w.className = 'say fadein';
  w.appendChild(sparky(mood, size));
  const b = document.createElement('div');
  b.className = 'bubble';
  b.innerHTML = text;
  w.appendChild(b);
  return w;
}

export const JOKES = [
  'Why did the light bulb fail school? It wasn\'t very bright… just kidding, it was LED the class.',
  'I\'m positive about this lesson. Negative people can stay grounded.',
  'What did the battery say to the bulb? "Stop draining me!"',
  'I tried to tell an electricity joke, but it didn\'t conduct well.',
  'Watt\'s up? Oh right, you are. Learning!',
  'Resistance is futile… except in circuits, where it\'s very useful.',
  'Why are electricians so up to date? They keep current.',
  'I\'d tell you a joke about static, but you\'d get a shock.',
  'Ohm my gosh, you\'re doing great.',
  'Did you hear about the power outage? It was shocking. Nobody saw it coming.',
  'I\'m not lazy. I\'m just in low power mode.',
  'Fun fact: I\'m mostly jokes and 1.5 volts.',
];
export const CHEERS = ['Nice one!', 'Boom! ⚡', 'You\'re glowing!', 'Bright idea!', 'Shockingly good!', 'Totally charged!', 'Watt a pro!', 'Electric!'];
export const COMFORT = ['Close! Let\'s look again.', 'No worries, mistakes are how sparks learn.', 'Hmm, not quite. Here\'s the trick:', 'Almost! Check this out:'];
export const pick = a => a[Math.floor(Math.random() * a.length)];
