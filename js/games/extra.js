// More mini-games: outlet anatomy, versus, bill reading, put-in-order, and combo (several games in a row).
import { h, rich, shuffle } from '../core/ui.js';
import { sfx, buzz, confetti, bulbBurst } from '../core/fx.js';
import { GAMES } from './index.js';
import { nextButton, helper } from './assist.js';

export function comboGame(el, cfg, done) {
  let i = 0;
  const run = () => {
    el.innerHTML = '';
    const part = cfg.parts[i];
    if (part.title) el.appendChild(h('div.row', { style: { margin: '0 0 8px' } }, h('span.pill.c', `Part ${i + 1} of ${cfg.parts.length}`), h('b', part.title)));
    const area = h('div'); el.appendChild(area);
    GAMES[part.type](area, part, () => { i++; if (i < cfg.parts.length) { sfx('whoosh'); window.scrollTo(0, 0); run(); } else done({ ok: true }); });
  };
  run();
}

// Tap the hot / neutral / ground on a US outlet
export function outletGame(el, cfg, done) {
  const asks = [
    { k: 'ground', t: 'Tap the <b>ground</b> hole: the safety path to the earth.' },
    { k: 'hot', t: 'Tap the <b>hot</b> slot (the shorter one). It brings the power in.' },
    { k: 'neutral', t: 'Tap the <b>neutral</b> slot (the taller one). It carries current back.' },
  ];
  let i = 0;
  const head = h('div.goalbox', h('span.gn', '1/3'), h('div', { html: asks[0].t }));
  const pic = h('div.card.center', { style: { background: '#F2EEE6' } });
  pic.innerHTML = `<svg viewBox="0 0 200 260" style="max-width:220px;width:70%">
    <rect x="20" y="10" width="160" height="240" rx="18" fill="#FFFDF7" stroke="#CFC6B4" stroke-width="3"/>
    ${[0, 1].map(k => `<g transform="translate(0 ${k * 115})"><rect x="45" y="22" width="110" height="98" rx="40" fill="#F6F2EA" stroke="#D8D0C0" stroke-width="2"/>
      <rect data-k="hot" x="66" y="40" width="22" height="42" rx="4" fill="#3A3530" style="cursor:pointer"/>
      <rect data-k="neutral" x="112" y="36" width="22" height="50" rx="4" fill="#3A3530" style="cursor:pointer"/>
      <path data-k="ground" d="M88 104 a12 12 0 0 1 24 0 v10 h-24 z" fill="#3A3530" style="cursor:pointer"/></g>`).join('')}
    <circle cx="100" cy="128" r="6" fill="#D8D0C0"/>
    ${[0, 1].map(k => `<g transform="translate(0 ${k * 115})"><rect data-k="hot" x="56" y="30" width="42" height="62" fill="transparent"/><rect data-k="neutral" x="102" y="26" width="42" height="70" fill="transparent"/><rect data-k="ground" x="78" y="94" width="44" height="28" fill="transparent"/></g>`).join('')}
  </svg>`;
  const msg = h('div.statusline.info', 'A standard US outlet: 120 volts, usually on a 15 or 20 amp circuit.');
  el.append(head, pic, msg);
  const outletDone = () => nextButton(el, 'Next →', () => done({ ok: true }));
  const help = helper(el, {
    showMe: () => { pic.querySelectorAll(`[data-k="${asks[i].k}"]`).forEach(x => { if (x.getAttribute('fill') !== 'transparent') { x.setAttribute('fill', '#3DE0FF'); x.classList.add('markpulse'); } }); msg.className = 'statusline info'; msg.textContent = '💡 It\'s the glowing one. Tap it!'; },
    skip: () => { i = asks.length; msg.className = 'statusline info'; msg.textContent = '⏭️ Skipped. Short slot = hot, tall slot = neutral, round hole = ground.'; outletDone(); },
  });
  pic.addEventListener('click', e => {
    const k = e.target.closest('[data-k]')?.dataset.k;
    if (!k || i >= asks.length) return;
    if (k === asks[i].k) {
      sfx('right'); buzz(12); bulbBurst();
      msg.className = 'statusline ok';
      msg.textContent = { ground: '✅ Ground! It connects to the green or bare copper wire.', hot: '✅ Hot! Connected to the black wire. Treat it as live.', neutral: '✅ Neutral! Connected to the white wire. The bigger slot makes polarized plugs fit only one way.' }[k];
      i++;
      pic.querySelectorAll('.markpulse').forEach(x => { x.classList.remove('markpulse'); x.setAttribute('fill', '#3A3530'); });
      if (i < asks.length) { head.querySelector('.gn').textContent = `${i + 1}/3`; head.lastChild.innerHTML = asks[i].t; }
      else { help.finish(); outletDone(); }
    } else { sfx('wrong'); buzz(30); help.miss(); msg.className = 'statusline warn'; msg.textContent = `That's the ${k} ${k === 'ground' ? 'hole' : 'slot'}. Try again!`; }
  });
}

// Which costs more? Two cards, tap one.
export function versusGame(el, cfg, done) {
  const rounds = cfg.rounds;
  let i = 0, score = 0;
  const box = h('div.stack');
  el.appendChild(box);
  function show() {
    const R = rounds[i];
    box.innerHTML = '';
    box.append(h('div.goalbox', h('span.gn', `${i + 1}/${rounds.length}`), h('div', { html: rich(cfg.text || 'Which one costs <b>more</b> per month?') })));
    const row = h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' } });
    const out = h('div');
    R.opts.forEach((o, k) => {
      const b = h('button.card.center', { style: { minHeight: '170px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '6px' } }, h('div', { style: { fontSize: '3rem' } }, o.e), h('b', o.n), h('span.small.muted', o.d));
      b.onclick = () => {
        if (out.childNodes.length) return;
        const win = R.opts[0].c >= R.opts[1].c ? 0 : 1;
        const ok = k === win;
        if (ok) { score++; sfx('right'); bulbBurst(); } else { sfx('wrong'); buzz(30); }
        [...row.children].forEach((c, j) => { c.style.borderColor = j === win ? 'var(--green)' : 'var(--line)'; c.appendChild(h('div.bigstat', { style: { fontSize: '1.4rem', color: j === win ? 'var(--green)' : 'var(--muted)' } }, `~$${R.opts[j].c.toFixed(2)}/mo`)); });
        out.append(h('div.statusline.' + (ok ? 'ok' : 'warn'), { html: (ok ? '✅ ' : '😮 ') + rich(R.why) }));
        nextButton(out, 'Next →', () => { i++; if (i < rounds.length) show(); else { if (score === rounds.length) confetti(60); done({ ok: true, score }); } });
      };
      row.appendChild(b);
    });
    box.append(row, out);
  }
  show();
}

// Tap the right line on a sample bill
export function billGame(el, cfg, done) {
  const lines = cfg.lines; // [{k, label, value}]
  let i = 0;
  const head = h('div.goalbox', h('span.gn', `1/${cfg.asks.length}`), h('div', { html: rich(cfg.asks[0].t) }));
  const bill = h('div.card', { style: { background: '#FFFFFF', color: '#1A1450', fontFamily: 'ui-monospace,Menlo,monospace', fontSize: '.85rem' } },
    h('div.row', { style: { justifyContent: 'space-between' } }, h('b', { style: { fontFamily: 'var(--font)', fontSize: '1.05rem' } }, '⚡ Hometown Electric Co.'), h('span', 'June')),
    h('div', { style: { color: '#666', margin: '2px 0 8px' } }, 'Residential service · 120/240 V'));
  lines.forEach(l => bill.appendChild(h('button', { 'data-k': l.k, style: { display: 'flex', justifyContent: 'space-between', width: '100%', padding: '9px 6px', borderTop: '1px dashed #ccc', textAlign: 'left', fontWeight: l.k === 'total' ? 900 : 600, fontSize: l.k === 'total' ? '1.05rem' : '.85rem', color: '#1A1450', borderRadius: '6px' } }, h('span', l.label), h('span', l.value))));
  const msg = h('div.statusline.info', 'This is a made-up bill, but real US bills look a lot like it.');
  el.append(head, bill, msg);
  const billDone = () => nextButton(el, 'Next →', () => done({ ok: true }));
  let help;
  const mkHelp = () => helper(el, {
    showMe: () => { const L = bill.querySelector(`[data-k="${cfg.asks[i].k}"]`); L.classList.add('glowhint'); msg.className = 'statusline info'; msg.textContent = '💡 It\'s the glowing line. Tap it!'; },
    skip: () => { msg.className = 'statusline info'; msg.innerHTML = '⏭️ Skipped. ' + rich(cfg.asks[i].why); i++; if (i < cfg.asks.length) { head.querySelector('.gn').textContent = `${i + 1}/${cfg.asks.length}`; head.lastChild.innerHTML = rich(cfg.asks[i].t); help = mkHelp(); } else billDone(); },
  });
  help = mkHelp();
  bill.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b || i >= cfg.asks.length) return;
    const A = cfg.asks[i];
    if (b.dataset.k === A.k) {
      sfx('right'); bulbBurst(); b.style.background = '#C9F7DC'; b.classList.remove('glowhint');
      msg.className = 'statusline ok'; msg.innerHTML = '✅ ' + rich(A.why);
      i++; help.finish();
      if (i < cfg.asks.length) { head.querySelector('.gn').textContent = `${i + 1}/${cfg.asks.length}`; head.lastChild.innerHTML = rich(cfg.asks[i].t); help = mkHelp(); }
      else billDone();
    } else { sfx('wrong'); buzz(30); help.miss(); b.style.background = '#FFD6DB'; setTimeout(() => b.style.background = '', 600); msg.className = 'statusline warn'; msg.textContent = 'Not that line. Look again!'; }
  });
}

// Tap the steps in the right order
export function orderGame(el, cfg, done) {
  const steps = cfg.steps;
  let next = 0;
  const head = h('div.goalbox', h('span.gn', '🔢'), h('div', { html: rich(cfg.text) }));
  const placed = h('div.list');
  const pool = h('div.list', { style: { marginTop: '10px' } });
  const msg = h('div.statusline.info', 'Tap the first step.');
  el.append(head, placed, pool, msg);
  const orderDone = () => { help.finish(); nextButton(el, 'Next →', () => done({ ok: true })); };
  const help = helper(el, {
    showMe: () => { pool.querySelectorAll('.glowhint').forEach(x => x.classList.remove('glowhint')); const b = [...pool.children].find(x => +x.dataset.k === next); b?.classList.add('glowhint'); msg.className = 'statusline info'; msg.textContent = '💡 The glowing step comes next. Tap it!'; },
    skip: () => { [...pool.children].sort((a, b) => a.dataset.k - b.dataset.k).forEach(b => { b.onclick = null; b.classList.remove('glowhint'); b.prepend(h('span.check.on', String(+b.dataset.k + 1))); placed.appendChild(b); }); next = steps.length; msg.className = 'statusline info'; msg.textContent = '⏭️ Skipped. Here\'s the right order.'; nextButton(el, 'Next →', () => done({ ok: true })); },
  });
  shuffle(steps.map((s, k) => ({ s, k }))).forEach(({ s, k }) => {
    const b = h('button.li', { 'data-k': k }, h('span.le', s.e || '▫️'), h('div.lx', h('b', { style: { fontWeight: 700 } }, s.t)));
    b.onclick = () => {
      if (k === next) {
        b.classList.remove('glowhint');
        sfx('place'); buzz(10); next++;
        b.remove(); b.onclick = null; b.style.borderColor = 'var(--green)';
        b.prepend(h('span.check.on', String(next)));
        placed.appendChild(b);
        msg.className = 'statusline ok'; msg.innerHTML = s.why ? '✅ ' + rich(s.why) : '✅ Right!';
        if (next === steps.length) { sfx('win'); confetti(50); orderDone(); }
      } else { sfx('wrong'); buzz(30); help.miss(); b.classList.add('wrongshake'); setTimeout(() => b.classList.remove('wrongshake'), 400); msg.className = 'statusline warn'; msg.textContent = 'Not yet! What has to happen before that?'; }
    };
    pool.appendChild(b);
  });
}
