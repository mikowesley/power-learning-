import { S, addCoins, addXP, award, save, log } from './store.js';
import { BADGES } from '../data/badges.js';
import { HAT_LIST } from './mascot.js';
import { h } from './ui.js';
import { sfx, buzz, confetti } from './fx.js';

// Mystery box: tap to open, random prize.
export function mysteryBox(onDone) {
  const box = h('div.center.stack');
  const gift = h('div.mbox', '🎁');
  box.append(h('div.rarity', { style: { color: 'var(--pink)' } }, 'Mystery box!'), gift, h('div.muted', 'Tap it to open!'));
  let opened = false;
  gift.onclick = () => {
    if (opened) return; opened = true;
    S.stats.boxes++; save();
    gift.classList.add('open'); sfx('open'); buzz([20, 40, 60]);
    setTimeout(() => {
      const p = roll();
      box.innerHTML = '';
      box.append(h('div.rarity', { style: { color: p.color } }, p.rarity), h('div.prize', p.e), h('h2', p.title), h('p.muted', p.text),
        h('button.btn.green', { onclick: () => onDone && onDone(p) }, 'Sweet! →'));
      if (p.rarity !== 'Common') confetti(90);
    }, 450);
  };
  return box;
}
function roll() {
  const r = Math.random();
  const rares = ['luckybolt', 'tesla', 'rainbow'].filter(b => !S.badges[b]);
  if (r < 0.012 && !S.badges.golden) { award('golden'); return { rarity: 'Legendary', color: '#FFD700', e: BADGES.golden.e, title: 'Golden Electron!', text: 'A super-rare badge. Less than 1 in 50 boxes has one!' }; }
  if (r < 0.06 && rares.length) { const b = rares[Math.floor(Math.random() * rares.length)]; award(b); return { rarity: 'Rare', color: 'var(--purple)', e: BADGES[b].e, title: BADGES[b].n, text: 'A rare badge for your collection!' }; }
  const hats = HAT_LIST.filter(x => !S.owned['hat_' + x.id] && x.id !== 'crown');
  if (r < 0.16 && hats.length) { const x = hats[Math.floor(Math.random() * hats.length)]; S.owned['hat_' + x.id] = true; S.hat = x.id; save(); return { rarity: 'Rare', color: 'var(--purple)', e: x.e, title: x.n + ' for Sparky!', text: 'Sparky is wearing it now. Change hats in My Power → Sparky.' }; }
  if (r < 0.38) { addXP(30); return { rarity: 'Uncommon', color: 'var(--cyan)', e: '⚡', title: '+30 XP boost', text: 'A jolt of experience toward your next rank.' }; }
  const c = 25 + Math.floor(Math.random() * 6) * 10;
  addCoins(c);
  return { rarity: 'Common', color: 'var(--yellow)', e: '🪙', title: `+${c} coins`, text: 'Spend them on upgrades in My Power.' };
}

export function completeMission(levelId) {
  const m = S.missions[levelId] || {};
  if (m.done) return false;
  m.done = Date.now(); m.accepted ||= Date.now();
  S.missions[levelId] = m;
  addCoins(15); addXP(20); log('mission', { id: levelId });
  const n = Object.values(S.missions).filter(x => x.done).length;
  if (n >= 3) award('explorer');
  if (n >= 10) award('explorer10');
  save();
  return true;
}
export function completeSnap(levelId) {
  const L = S.levels[levelId] || (S.levels[levelId] = { status: 'skipped' });
  if (L.snap) return false;
  L.snap = Date.now();
  addCoins(30); addXP(25); log('snap', { id: levelId });
  const n = Object.values(S.levels).filter(x => x.snap).length;
  award('snap1'); if (n >= 5) award('snap5');
  save();
  return true;
}
