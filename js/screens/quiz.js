import { h, rich, shuffle } from '../core/ui.js';
import { sfx, buzz, bulbBurst } from '../core/fx.js';
import { sparky, pick, CHEERS, COMFORT } from '../core/mascot.js';

// Shared quiz runner for lessons, review, mistake replay, placement and daily.
export function runQuiz(el, questions, { mode = 'lesson', onAnswer, onFinish, label } = {}) {
  let i = 0, score = 0;
  const results = [];
  const wrap = h('div.fadein');
  el.appendChild(wrap);
  function show() {
    const q = questions[i];
    wrap.innerHTML = '';
    const order = shuffle(q.o.map((t, k) => k));
    const dots = h('div.dots', questions.map((_, k) => h('i' + (k === i ? '.on' : ''))));
    wrap.append(h('div.row', { style: { justifyContent: 'space-between' } }, h('span.pill.y', label || 'Quiz'), h('span.small.muted', `${i + 1} of ${questions.length}`)), dots);
    if (mode === 'mistake' && q.alt) {
      wrap.appendChild(h('div.altbox', h('div.row', sparky('think', 40), h('b', 'Let\'s look at it a different way:')), h('p', { html: rich(q.alt), style: { marginBottom: 0 } })));
    }
    wrap.appendChild(h('div.qtext', { html: rich(q.q) }));
    const opts = h('div.opts');
    const letters = 'ABCD';
    order.forEach((k, n) => {
      const b = h('button.opt', h('span.ok', letters[n]), h('span', { html: rich(q.o[k]) }));
      b.onclick = () => answer(k, b);
      opts.appendChild(b);
    });
    wrap.appendChild(opts);
    function answer(k, btn) {
      opts.classList.add('locked');
      const ok = k === q.a;
      if (ok) { score++; btn.classList.add('right'); btn.querySelector('.ok').textContent = '✓'; sfx('right'); buzz(15); bulbBurst(); }
      else {
        btn.classList.add('wrong'); btn.querySelector('.ok').textContent = '✗'; sfx('wrong'); buzz([30, 30, 30]);
        const idx = order.indexOf(q.a);
        const rb = opts.children[idx]; rb.classList.add('right'); rb.querySelector('.ok').textContent = '✓';
      }
      results.push({ id: q.id, ok });
      onAnswer && onAnswer(q, ok);
      const explain = ok ? q.ex : (mode === 'mistake' ? q.ex : q.ex);
      const fb = h('div.feedback.' + (ok ? 'good' : 'bad'),
        h('div.row', sparky(ok ? 'party' : 'think', 46), h('h3', ok ? pick(CHEERS) : pick(COMFORT))),
        explain ? h('p', { html: rich(explain) }) : null,
        !ok && mode === 'lesson' ? h('p.small.muted', '🔁 This one will come back later in Mistake Replay, explained a new way.') : null,
        h('button.btn' + (ok ? '.green' : ''), { onclick: () => { i++; if (i < questions.length) show(); else onFinish && onFinish(score, results); } }, i + 1 < questions.length ? 'Next →' : 'Finish →'));
      wrap.appendChild(fb);
      setTimeout(() => fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    }
  }
  show();
}
