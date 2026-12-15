// Math cards screen: #/math lists every card, #/math/<level> opens one.
// Optional extra for each level: the real formula, a worked example and 2 number questions.
import { h, rich, richEl, toast, sheet, closeSheet } from '../core/ui.js';
import { S, save, addCoins, award, levelDone } from '../core/store.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { say } from '../core/mascot.js';
import { LEVELS, levelById } from '../data/levels.js';
import { MATH, MATH_COINS } from './data.js';
import { go } from '../main.js';

export const mathDone = id => !!S.math?.[id]?.done;
// A typed answer is right when it's within tol (2% by default) of the real answer.
export function closeEnough(typed, answer, tol = 0.02) {
  const v = parseFloat(String(typed).replace(/[$,\s]/g, ''));
  if (!Number.isFinite(v)) return false;
  return Math.abs(v - answer) <= Math.max(Math.abs(answer) * tol, 1e-9);
}

export function mathScreen(view, id) {
  S.math ||= {};
  if (id && MATH[id] && levelById(id)) return card(view, +id, false);
  const all = LEVELS.filter(l => MATH[l.id] && !l.soon);
  const n = all.filter(l => mathDone(l.id)).length;
  view.append(h('h1', '🧮 Math cards'),
    say(`Optional. Each level has a Math card: the real formula, a worked example and 2 number questions. Solve one for <b>+${MATH_COINS} coins</b>. Do them all for the <b>Math Whiz</b> badge.`, 'happy', 52),
    h('div.card', h('div.row', { style: { justifyContent: 'space-between' } }, h('b', 'Cards solved'), h('span.small.muted', `${n} of ${all.length}`)), h('div.bar', h('i', { style: { width: Math.round(100 * n / all.length) + '%' } }))),
    h('div.list', { style: { marginTop: '10px' } }, all.map(l => {
      const open = levelDone(l.id);
      return h('button.li' + (open ? '' : '.locked'), { 'data-math': l.id, onclick: () => { if (!open) { sfx('wrong'); toast('🔒 Finish this level first to open its Math card.'); return; } sfx('tap'); go('#/math/' + l.id); } },
        h('span.le', { 'data-state': mathDone(l.id) ? 'done' : open ? 'open' : 'locked', 'aria-label': mathDone(l.id) ? 'Solved' : open ? 'Open' : 'Locked' }, mathDone(l.id) ? '✅' : open ? '🧮' : '🔒'), h('div.lx', h('b', `${l.id}. ${l.title}`), h('span', MATH[l.id].f)));
    })));
}

function card(view, id, inSheet) {
  S.math ||= {};
  const L = levelById(id), M = MATH[id];
  const rec = S.math[id] || {};
  view.append(inSheet ? h('span.pill.y', `🧮 Optional Math card · Level ${id}`) : h('div.row', { style: { gap: '8px' } }, h('button.btn.ghost.small', { onclick: () => go('#/math') }, '← All cards'), h('span.pill.y', `Level ${id}`)),
    h(inSheet ? 'h2' : 'h1', `🧮 ${L.e} ${L.title}`),
    h('div.card.mathformula', h('div.small.muted', 'The formula'), richEl('div', M.f)),
    h('div.card', h('b', '✏️ Worked example'), ...M.ex.map(t => richEl('p', t))));
  const box = h('div.stack');
  view.append(h('h2', 'Your turn'), box);
  let right = 0, answered = 0;
  M.qs.forEach((q, i) => {
    const inp = h('input.numin.mathin', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Your answer', 'aria-label': 'Answer ' + (i + 1), 'data-q': i });
    const fb = h('div.statusline.info', 'Type a number, then Check.');
    let tries = 0, closed = false;
    const btn = h('button.btn.small.cyan', 'Check');
    const reveal = ok => {
      closed = true; answered++; if (ok) right++;
      inp.disabled = true; btn.remove();
      fb.className = 'statusline ' + (ok ? 'ok' : 'info');
      fb.innerHTML = (ok ? '✅ Yes. ' : '💡 Answer: ') + rich(q.how);
      if (answered === M.qs.length) finish();
    };
    btn.onclick = () => {
      if (closed) return;
      if (!inp.value.trim()) { fb.className = 'statusline warn'; fb.textContent = 'Type a number first.'; return; }
      if (closeEnough(inp.value, q.a, q.tol)) { sfx('right'); buzz(10); reveal(true); return; }
      tries++; sfx('wrong'); buzz(30);
      if (tries >= 2) reveal(false);
      else { fb.className = 'statusline warn'; fb.textContent = `Not quite. Check your math and try once more. (Answer in ${q.u})`; }
    };
    inp.onkeydown = e => { if (e.key === 'Enter') btn.click(); };
    box.appendChild(h('div.card.mathq', richEl('p', `**${i + 1}.** ${q.q}`), h('div.row', { style: { gap: '8px' } }, inp, h('span.mathunit', q.u), btn), fb));
  });
  function finish() {
    const first = !rec.done;
    S.math[id] = { done: rec.done || Date.now(), best: Math.max(rec.best || 0, right), last: Date.now() };
    if (first) addCoins(MATH_COINS);
    save();
    award('math1');
    if (LEVELS.filter(l => MATH[l.id] && !l.soon).every(l => mathDone(l.id))) award('mathall');
    if (right === M.qs.length) confetti(50);
    sfx(first ? 'coin' : 'tap');
    box.appendChild(h('div.card.center', h('h2', right === M.qs.length ? '2 out of 2' : `${right} out of 2`), first ? h('span.pill.y', `+${MATH_COINS} coins`) : null,
      inSheet ? h('button.btn.green', { style: { marginTop: '8px' }, onclick: () => closeSheet() }, 'Done ✓') :
        h('div.row', { style: { justifyContent: 'center', gap: '8px', marginTop: '8px' } },
          h('button.btn.small', { onclick: () => go('#/math') }, 'All Math cards'),
          h('button.btn.small.ghost', { onclick: () => go('#/map') }, 'Back to the map'))));
  }
}

// Small hook for the lesson finish screen: opens the card in a sheet, so the lesson isn't interrupted.
export function mathButton(levelId) {
  if (!MATH[levelId]) return null;
  const b = h('button.btn.small.ghost.mathhook', { 'data-go': 'math', onclick: () => {
    sfx('tap');
    const inner = h('div.stack');
    card(inner, levelId, true);
    sheet(inner, { onClose: () => { b.textContent = mathDone(levelId) ? '🧮 Math card ✅' : '🧮 Optional Math card'; } });
  } }, mathDone(levelId) ? '🧮 Math card ✅' : '🧮 Optional Math card');
  return b;
}
