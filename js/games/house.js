// Breaker-box game: put appliances on circuits without tripping breakers.
import { h, rich, toast } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { nextButton, helper } from './assist.js';

import { APPS } from '../data/appliances.js';
export { APPS };
const amps = w => w / 120;
const f1 = x => (Math.round(x * 10) / 10).toFixed(1);

export function breakerGame(el, cfg, done) {
  let r = 0;
  const box = h('div.stack');
  el.appendChild(box);
  function start() {
    const R = cfg.rounds[r];
    const circuits = R.circuits.map(c => ({ ...c, items: [] }));
    let tray = R.apps.map((id, i) => ({ id, key: i, ...APPS[id] }));
    let sel = null, tested = false, won = false;
    box.innerHTML = '';
    const head = h('div.goalbox', h('span.gn', `${r + 1}/${cfg.rounds.length}`), h('div', { html: rich(R.text) }));
    const circEl = h('div.stack', { style: { gap: '10px' } });
    const trayEl = h('div.choices', { style: { justifyContent: 'center' } });
    const msg = h('div.statusline.info', 'Tap an appliance, then tap a circuit to plug it in.');
    const go = h('button.btn', '⚡ Flip the breakers ON');
    box.append(head, circEl, h('b', 'Appliances to plug in:'), trayEl, msg, go);
    // a working layout, found by trying every option (used by "Show me")
    function solution() {
      const all = [...tray, ...circuits.flatMap(c => c.items)].sort((a, b) => b.w - a.w);
      const load = circuits.map(() => 0), asg = [];
      const bt = k => { if (k === all.length) return true; for (let c = 0; c < load.length; c++) { if (load[c] + amps(all[k].w) <= circuits[c].max) { load[c] += amps(all[k].w); asg[k] = c; if (bt(k + 1)) return true; load[c] -= amps(all[k].w); } } return false; };
      return bt(0) ? all.map((it, k) => [it, asg[k]]) : null;
    }
    function finish(skipped) {
      won = true; help.finish(); go.remove();
      if (!skipped) { sfx('win'); confetti(60); buzz([20, 30, 20]); }
      msg.className = 'statusline ' + (skipped ? 'info' : 'ok'); msg.textContent = (skipped ? '⏭️ Skipped. ' : '✨ ') + R.win;
      nextButton(box, r + 1 < cfg.rounds.length ? 'Next room →' : 'Next: the quiz! →', () => { r++; if (r < cfg.rounds.length) start(); else done({ ok: true }); });
    }
    const help = helper(box, {
      showMe: () => {
        const sol = solution(); if (!sol) return;
        circuits.forEach(c => { c.items = []; c.tripped = false; c.ok = false; }); tray = []; sel = null; tested = false;
        sol.forEach(([it, c]) => circuits[c].items.push(it));
        draw(); go.classList.add('glowhint');
        msg.className = 'statusline info'; msg.textContent = '💡 Here\'s a layout that works: the big loads are split up so no circuit goes over its limit. Now flip the breakers ON!';
      },
      skip: () => finish(true),
    });
    function draw() {
      circEl.innerHTML = '';
      circuits.forEach(c => {
        const a = c.items.reduce((s, it) => s + amps(it.w), 0);
        const pct = Math.min(100, a / c.max * 100);
        const over = a > c.max;
        const card = h('button.card', { style: { textAlign: 'left', borderColor: c.tripped ? 'var(--red)' : sel ? 'var(--yellow)' : 'var(--line)', background: c.tripped ? 'rgba(255,90,106,.15)' : c.ok ? 'rgba(75,227,138,.12)' : '' } },
          h('div.row', { style: { justifyContent: 'space-between' } }, h('b', `${c.e} ${c.n}`), h('span.pill' + (c.tripped ? '.p' : c.ok ? '.g' : '.y'), c.tripped ? '💥 TRIPPED' : `${c.max} A breaker`)),
          h('div.bar', { style: { height: '14px', margin: '8px 0 4px' } }, h('i', { style: { width: pct + '%', background: over ? 'linear-gradient(90deg,#FF8C42,#FF5A6A)' : pct > 80 ? 'linear-gradient(90deg,#FFD23F,#FF8C42)' : 'linear-gradient(90deg,#4BE38A,#9BFFC4)' } })),
          h('div.small.muted', `${f1(a)} A of ${c.max} A`),
          h('div.choices', { style: { marginTop: '6px', minHeight: '10px' } }, c.items.map(it => h('span.choice', { style: { minHeight: '40px', fontSize: '.85rem', padding: '6px 10px' }, 'data-k': it.key }, `${it.e} ${it.w} W`))));
        card.onclick = e => {
          if (won) return;
          const chip = e.target.closest('[data-k]');
          if (chip) { const it = c.items.find(x => x.key == chip.dataset.k); c.items = c.items.filter(x => x !== it); tray.push(it); reset(); sfx('whoosh'); draw(); return; }
          if (!sel) { msg.className = 'statusline info'; msg.textContent = '👇 Pick an appliance first (tap one below).'; sfx('tap'); return; }
          c.items.push(sel); tray = tray.filter(x => x !== sel); sel = null; reset(); sfx('place'); buzz(8); draw();
        };
        circEl.appendChild(card);
      });
      trayEl.innerHTML = '';
      if (!tray.length) trayEl.appendChild(h('span.small.muted', 'All plugged in! Now flip the breakers.'));
      tray.forEach(it => trayEl.appendChild(h('button.choice' + (sel === it ? '.on' : ''), { onclick: () => { if (won) return; sel = sel === it ? null : it; sfx('tap'); draw(); } }, `${it.e} ${it.n}`, h('div.small', { style: { fontWeight: 700, opacity: .8 } }, `${it.w} W = ${f1(amps(it.w))} A`))));
    }
    function reset() { if (tested) { circuits.forEach(c => { c.tripped = false; c.ok = false; }); tested = false; } }
    go.onclick = () => {
      if (won) return;
      if (tray.length) { msg.className = 'statusline warn'; msg.textContent = `Plug in everything first! ${tray.length} appliance${tray.length > 1 ? 's' : ''} left. Tap one, then tap a circuit.`; sfx('wrong'); help.miss(); return; }
      tested = true;
      let bad = 0;
      circuits.forEach(c => { const a = c.items.reduce((s, it) => s + amps(it.w), 0); c.tripped = a > c.max; c.ok = !c.tripped; if (c.tripped) bad++; });
      draw();
      if (bad) {
        sfx('zap'); buzz([80, 40, 80]);
        msg.className = 'statusline warn';
        msg.textContent = `CLICK! ${bad} breaker${bad > 1 ? 's' : ''} tripped. Too many amps on one circuit heats the wires. Tap an appliance chip to unplug it and move it.`;
        help.miss();
      } else finish(false);
    };
    draw();
  }
  start();
}

// Free-play house lab: switch appliances on and off, watch breakers.
export function houseLab(view) {
  const circuits = [
    { e: '🍳', n: 'Kitchen A', max: 20, items: ['microwave', 'coffee', 'toaster'] },
    { e: '🥘', n: 'Kitchen B', max: 20, items: ['kettle', 'blender', 'fridge'] },
    { e: '🛋️', n: 'Living room', max: 15, items: ['tv', 'console', 'lamp', 'heater', 'vacuum'] },
    { e: '🛏️', n: 'Bedroom', max: 15, items: ['laptop', 'phone', 'aircon', 'fan', 'iron'] },
    { e: '🛁', n: 'Bathroom', max: 20, items: ['dryer', 'heater'] },
  ].map(c => ({ ...c, on: {}, tripped: false }));
  view.append(h('h2', '🏠 House Lab'), h('p.muted.small', 'Turn appliances on and off. Each room is a circuit at 120 V with its own breaker. Overload one and it trips. Tap a tripped breaker to reset it.'));
  const total = h('div.gridstat');
  const list = h('div.stack', { style: { gap: '10px', marginTop: '12px' } });
  view.append(total, list);
  function draw() {
    let W = 0;
    list.innerHTML = '';
    circuits.forEach(c => {
      const w = c.tripped ? 0 : c.items.reduce((s, id) => s + (c.on[id] ? APPS[id].w : 0), 0);
      W += w;
      const a = w / 120;
      list.appendChild(h('div.card', { style: { borderColor: c.tripped ? 'var(--red)' : 'var(--line)' } },
        h('div.row', { style: { justifyContent: 'space-between' } }, h('b', `${c.e} ${c.n}`),
          h('button.pill' + (c.tripped ? '.p' : '.g'), { style: { minHeight: '36px', padding: '4px 12px' }, onclick: () => { if (c.tripped) { c.tripped = false; c.on = {}; sfx('click'); toast('🔁 Breaker reset. Unplug something first next time!'); draw(); } } }, c.tripped ? '💥 Tripped – tap to reset' : `${c.max} A · ${f1(a)} A used`)),
        h('div.bar', { style: { height: '12px', margin: '8px 0' } }, h('i', { style: { width: Math.min(100, a / c.max * 100) + '%', background: a / c.max > .8 ? 'linear-gradient(90deg,#FFD23F,#FF5A6A)' : '' } })),
        h('div.choices', c.items.map(id => h('button.choice' + (c.on[id] && !c.tripped ? '.on' : ''), { style: { fontSize: '.85rem' }, onclick: () => {
          if (c.tripped) { toast('This breaker is tripped. Tap it to reset.'); sfx('wrong'); return; }
          c.on[id] = !c.on[id];
          const now = c.items.reduce((s, x) => s + (c.on[x] ? APPS[x].w : 0), 0) / 120;
          if (now > c.max) { c.tripped = true; sfx('zap'); buzz([80, 40, 80]); toast(`💥 CLICK! ${f1(now)} A is over the ${c.max} A limit. Breaker tripped.`); }
          else sfx('click');
          draw();
        } }, `${APPS[id].e} ${APPS[id].n}`)))));
    });
    total.innerHTML = '';
    total.append(h('div', h('b', W.toLocaleString() + ' W'), h('span', 'whole house now')), h('div', h('b', f1(W / 120) + ' A'), h('span', 'total current')), h('div', h('b', '$' + (W / 1000 * 0.17).toFixed(2)), h('span', 'per hour at 17¢/kWh')));
  }
  draw();
}
