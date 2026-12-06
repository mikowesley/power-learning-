// "Estimate it": a Fermi puzzle for the daily challenge. Slide to a guess on an
// orders-of-magnitude scale (each step on the scale is 10× bigger), then see how close you got.
import { h, rich } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { stepNext } from '../games/assist.js';
import { FERMI, fermiPoints, bigNum } from './data.js';

export function pickFermi(rnd, n = 3) {
  const pool = FERMI.slice();
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}

const LABEL = ['Way off', 'Within 10×', 'Within 3×', 'Bullseye!'];
export function fermiGame(el, items, done) {
  let i = 0, score = 0;
  el.append(h('div.goalbox', h('span.gn', '🎯'), h('div', { html: rich('**Estimate it!** No calculator needed. Slide to your best guess. Each mark on the scale is **10 times bigger** than the last. Closer = more points (up to 3 each).') })));
  const box = h('div');
  el.appendChild(box);
  const ask = () => {
    const F = items[i];
    box.innerHTML = '';
    const mid = (F.lo + F.hi) / 2;
    const r = h('input.range.fermirange', { type: 'range', min: String(F.lo), max: String(F.hi), step: '0.02', value: String(mid), 'aria-label': 'Your estimate' });
    const val = h('div.bigstat.fermival');
    const ticks = h('div.fermiticks');
    for (let k = F.lo; k <= F.hi; k++) ticks.appendChild(h('span', k <= 3 && k >= 0 ? String(10 ** k) : `10${String(k).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻').join('')}`));
    const show = () => { val.textContent = '≈ ' + bigNum(10 ** +r.value) + ' ' + F.u; };
    r.oninput = show; show();
    const lock = h('button.btn.cyan', 'Lock in my guess');
    const m = h('div');
    lock.onclick = () => {
      const g = 10 ** +r.value, pts = fermiPoints(g, F.a);
      score += pts; r.disabled = true; lock.remove();
      sfx(pts >= 2 ? 'right' : pts ? 'tap' : 'wrong'); buzz(pts ? 10 : 30); if (pts === 3) confetti(40);
      const ratio = g > F.a ? g / F.a : F.a / g;
      m.append(h('div.statusline.' + (pts >= 2 ? 'ok' : 'info'), `${'⭐'.repeat(pts) || '🤔'} ${LABEL[pts]} · You said ${bigNum(g)}. Real answer: about ${bigNum(F.a)} ${F.u}.`),
        h('div.card.small', { style: { marginTop: '8px' } }, h('b', '🧮 How to estimate it: '), F.how, ratio > 1.05 ? h('div.muted', `You were ${ratio >= 10 ? Math.round(ratio).toLocaleString('en-US') : Math.round(ratio * 10) / 10}× ${g > F.a ? 'too high' : 'too low'}.`) : null));
      stepNext(box, i === items.length - 1, () => { i++; if (i < items.length) ask(); else done({ score, total: items.length * 3 }); });
    };
    box.append(h('div.card.center.fermiq', h('div', { style: { fontSize: '2.4rem' } }, F.e), h('b', F.q), h('div.small.muted', `Question ${i + 1} of ${items.length}`)), val, r, ticks, lock, m);
  };
  ask();
}
