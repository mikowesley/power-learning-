// Small hands-on games: battery stacking, the watt machine, swipe-sort.
import { h, rich } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { say } from '../core/mascot.js';
import { nextButton, helper } from './assist.js';

const fmt = v => (Math.round(v * 10) / 10).toString().replace(/\.0$/, '');

// ---------- Battery Stack ----------
export function batteryGame(el, cfg, done) {
  const rounds = cfg.rounds;
  let r = 0;
  const box = h('div.stack');
  el.appendChild(box);
  function start() {
    const R = rounds[r];
    let slots = Array(R.slots).fill(null);
    (R.preset || []).forEach((c, i) => slots[i] = { ...c, preset: true });
    let tray = R.tray.map((c, i) => ({ ...c, key: i }));
    box.innerHTML = '';
    const head = h('div.goalbox', h('span.gn', `${r + 1}/${rounds.length}`), h('div', { html: rich(R.text) }));
    const dev = h('div.device', R.device);
    const need = h('div.center', h('span.pill.y', `Needs ${fmt(R.need)} volts`), ' ', h('span.pill', R.name));
    const slotRow = h('div.slots');
    const meter = h('div.meter', h('span', '🔋 Total push'), h('span.mv', '0 V'));
    const trayRow = h('div.slots', { style: { borderStyle: 'solid', minHeight: '100px' } });
    const msg = h('div.statusline.info', 'Tap a battery to put it in. Tap one in the holder to flip it around.');
    const goBtn = h('button.btn', '⚡ Power on!');
    const reset = h('button.btn.ghost.small', { style: { width: '100%' } }, '↩ Empty the holder');
    box.append(head, dev, need, slotRow, meter, h('div.small.muted.center', 'Your batteries:'), trayRow, msg, goBtn, reset);
    const total = () => slots.reduce((s, c) => s + (c ? (c.flip ? -c.v : c.v) : 0), 0);
    const help = helper(box, {
      showMe: () => {
        // empty the holder, un-flip, then fill with good batteries until the push is right
        slots.forEach((c, i) => { if (c && !c.preset) { tray.push(c); slots[i] = null; } else if (c) c.flip = false; });
        let t = total();
        for (let i = 0; i < slots.length && t < R.need - 0.05; i++) {
          if (slots[i]) continue;
          const good = tray.find(c => c.v >= 0.5); if (!good) break;
          slots[i] = { ...good }; tray = tray.filter(x => x !== good); t = total();
        }
        draw(); goBtn.classList.add('glowhint');
        msg.className = 'statusline info'; msg.textContent = `💡 Like this: good batteries, all facing the same way, adding up to ${fmt(R.need)} V. Now tap Power on!`;
      },
      skip: () => finish(true),
    });
    function finish(skipped) {
      help.finish();
      if (!skipped) { dev.classList.add('on'); sfx('win'); buzz([20, 30, 20]); confetti(50); }
      msg.className = 'statusline ' + (skipped ? 'info' : 'ok'); msg.innerHTML = (skipped ? '⏭️ Skipped. ' : '✨ ') + R.win;
      goBtn.remove(); reset.remove();
      nextButton(box, r + 1 < rounds.length ? 'Next device →' : 'Next: the quiz! →', () => { r++; if (r < rounds.length) start(); else done({ ok: true }); });
    }
    function draw() {
      slotRow.innerHTML = '';
      slots.forEach((c, i) => {
        const cell = c ? h('button.cell.full' + (c.v < 0.5 ? '.dead' : '') + (c.flip ? '.flipped' : ''), { 'aria-label': 'Battery, tap to flip' }, h('span.cs', '+'), h('span.cv', fmt(c.v) + 'V'), h('span.cs', '−'))
          : h('div.cell.empty');
        if (c) cell.onclick = () => { c.flip = !c.flip; sfx('click'); buzz(8); draw(); };
        slotRow.appendChild(cell);
      });
      trayRow.innerHTML = '';
      if (!tray.length) trayRow.appendChild(h('span.small.muted', 'All used!'));
      tray.forEach(c => {
        const cell = h('button.cell.full' + (c.v < 0.5 ? '.dead' : ''), { 'aria-label': 'Battery ' + c.v + ' volts' }, h('span.cs', '+'), h('span.cv', fmt(c.v) + 'V'), h('span.cs', '−'));
        cell.onclick = () => {
          const i = slots.indexOf(null);
          if (i < 0) { msg.className = 'statusline warn'; msg.textContent = 'The holder is full. Tap "Empty the holder" to start over.'; sfx('wrong'); return; }
          slots[i] = { ...c }; tray = tray.filter(x => x !== c); sfx('place'); buzz(8); draw();
        };
        trayRow.appendChild(cell);
      });
      meter.querySelector('.mv').textContent = fmt(total()) + ' V';
    }
    reset.onclick = () => { slots.forEach((c, i) => { if (c && !c.preset) { c.flip = false; tray.push(c); slots[i] = null; } }); sfx('whoosh'); draw(); };
    goBtn.onclick = () => {
      const t = total();
      const flipped = slots.some(c => c && c.flip);
      const dead = slots.some(c => c && c.v < 0.5);
      if (Math.abs(t - R.need) < 0.05 && slots.every(c => c) && !dead) {
        finish(false);
      } else {
        sfx('wrong'); buzz(30); help.miss();
        msg.className = 'statusline warn';
        if (t > R.need + 0.05) msg.textContent = `Too much push! ${fmt(t)} V could burn it out. It needs ${fmt(R.need)} V.`;
        else if (flipped) msg.textContent = `Only ${fmt(t)} V. One battery is backwards, pushing against the others! Tap it to flip it.`;
        else if (dead) msg.textContent = `Only ${fmt(t)} V. One of those batteries is dead (its chemicals are used up). Swap it out.`;
        else if (slots.some(c => !c)) msg.textContent = `Only ${fmt(t)} V. The holder has an empty spot, so there's a gap in the circuit.`;
        else msg.textContent = `${fmt(t)} V isn't quite right. It needs ${fmt(R.need)} V.`;
      }
    };
    draw();
  }
  start();
}

// ---------- Watt Machine ----------
export function wattsGame(el, cfg, done) {
  const rounds = cfg.rounds;
  let r = 0;
  const box = h('div.stack');
  el.appendChild(box);
  function start() {
    const R = rounds[r];
    box.innerHTML = '';
    if (R.race) return race(R);
    let V = null, A = null, hint = null;
    const head = h('div.goalbox', h('span.gn', `${r + 1}/${rounds.length}`), h('div', { html: rich(R.text) }));
    const big = h('div.card.center', { style: { fontSize: '1.5rem', fontWeight: 900 } });
    const vRow = h('div.choices'), aRow = h('div.choices');
    const msg = h('div.statusline.info', 'Pick a voltage and a current.');
    box.append(head, h('div.device', R.device || '📱'), big, h('b', '⚡ Volts (the push)'), vRow, h('b', '🌊 Amps (the flow)'), aRow, msg);
    const draw = () => {
      const W = V != null && A != null ? V * A : null;
      big.innerHTML = `<span style="color:var(--yellow)">${V ?? '?'} V</span> × <span style="color:var(--cyan)">${A ?? '?'} A</span> = <span style="color:var(--green)">${W != null ? fmt(W) : '?'} W</span><div class="small muted" style="font-weight:700">Goal: ${R.target} watts</div>`;
      vRow.innerHTML = ''; aRow.innerHTML = '';
      cfg.volts.forEach(v => vRow.appendChild(h('button.choice' + (V === v ? '.on' : '') + (hint && hint[0] === v ? '.glowhint' : ''), { onclick: () => { V = v; sfx('click'); check(); } }, v + ' V')));
      cfg.amps.forEach(a => aRow.appendChild(h('button.choice' + (A === a ? '.on' : '') + (hint && hint[1] === a ? '.glowhint' : ''), { onclick: () => { A = a; sfx('click'); check(); } }, a + ' A')));
    };
    let won = false;
    const sol = (() => { for (const v of cfg.volts) for (const a of cfg.amps) if (Math.abs(v * a - R.target) < 0.01) return [v, a]; })();
    const help = helper(box, {
      showMe: () => { hint = sol; draw(); msg.className = 'statusline info'; msg.textContent = `💡 Try the glowing pair: ${sol[0]} V × ${sol[1]} A = ${R.target} W.`; },
      skip: () => finish(true),
    });
    function finish(skipped) {
      won = true; help.finish();
      if (!skipped) { sfx('win'); buzz([20, 30, 20]); }
      msg.className = 'statusline ' + (skipped ? 'info' : 'ok'); msg.textContent = (skipped ? `⏭️ Skipped. ${sol[0]} V × ${sol[1]} A = ${R.target} W. ` : '✨ ') + R.win;
      nextButton(box, 'Next →', () => { r++; if (r < rounds.length) start(); else done({ ok: true }); });
    }
    const check = () => {
      draw();
      if (V == null || A == null || won) return;
      const W = V * A;
      if (Math.abs(W - R.target) < 0.01) {
        finish(false);
      } else {
        help.miss();
        msg.className = 'statusline ' + (W > R.target ? 'warn' : 'info');
        msg.textContent = W > R.target ? `${fmt(W)} W is too much. Go lower!` : `${fmt(W)} W is not enough. Go higher!`;
      }
    };
    draw();
  }
  function race(R) {
    const head = h('div.goalbox', h('span.gn', `${r + 1}/${rounds.length}`), h('div', { html: rich(R.text) }));
    box.append(head);
    const lanes = R.chargers.map(c => {
      const fill = h('i', { style: { width: '0%', transition: 'none' } });
      const lane = h('div.card', h('div.row', { style: { justifyContent: 'space-between' } }, h('b', c.e + ' ' + c.n), h('span.pill', c.w + ' W charger')),
        h('div.bar', { style: { height: '18px', marginTop: '8px' } }, fill), h('div.small.muted.lt', ' '));
      box.appendChild(lane);
      return { c, fill, lane };
    });
    let picked = null;
    const pickRow = h('div.choices');
    const msg = h('div.statusline.info', 'Which phone finishes first? Tap your guess, then race!');
    R.chargers.forEach((c, i) => pickRow.appendChild(h('button.choice', { onclick: e => { picked = i; [...pickRow.children].forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); sfx('click'); go.disabled = false; } }, c.e + ' ' + c.short)));
    pickRow.appendChild(h('button.choice', { onclick: e => { picked = 'tie'; [...pickRow.children].forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); sfx('click'); go.disabled = false; } }, '🤝 Some tie'));
    const go = h('button.btn', { disabled: true }, '🏁 Race!');
    box.append(pickRow, msg, go);
    go.onclick = () => {
      go.remove(); sfx('whoosh');
      const rates = lanes.map(l => Math.min(l.c.w, R.phoneMax));
      const t0 = performance.now();
      const dur = 3500;
      const tick = t => {
        if (!box.isConnected) return;
        const k = (t - t0) / dur;
        lanes.forEach((l, i) => { l.fill.style.width = Math.min(100, k * 100 * rates[i] / R.phoneMax) + '%'; });
        if (k < 1) requestAnimationFrame(tick);
        else {
          lanes.forEach((l, i) => { l.lane.querySelector('.lt').textContent = `Charging at ${rates[i]} W` + (l.c.w > R.phoneMax ? ` (phone's max is ${R.phoneMax} W)` : ''); });
          const correct = picked === 'tie';
          sfx(correct ? 'win' : 'right');
          msg.className = 'statusline ok';
          msg.innerHTML = (correct ? '🎯 You called it! ' : '👀 Surprise! ') + R.win;
          nextButton(box, 'Next: the quiz! →', () => { r++; if (r < rounds.length) start(); else done({ ok: true }); });
        }
      };
      requestAnimationFrame(tick);
    };
  }
  start();
}

// ---------- Swipe Sort ----------
export function sortGame(el, cfg, done) {
  const items = cfg.items.slice();
  let i = 0, score = 0;
  const box = h('div');
  el.appendChild(box);
  const head = h('div.goalbox', h('span.gn', '👆'), h('div', { html: rich(cfg.text || 'Swipe each card left or right!') }));
  const area = h('div.sortarea');
  const labels = h('div.sortlabels',
    h('button.btn.cyan', { style: { flex: 1 }, onclick: () => decide('l') }, '⬅ ' + cfg.left),
    h('button.btn', { style: { flex: 1, background: 'var(--orange)', boxShadow: '0 5px 0 var(--orange-d)' }, onclick: () => decide('r') }, cfg.right + ' ➡'));
  const msg = h('div.statusline.info', `${items.length} cards. Drag or tap a button.`);
  box.append(head, area, labels, msg);
  let card = null, busy = false;
  function show() {
    area.innerHTML = '';
    if (i >= items.length) return finish();
    const it = items[i];
    card = h('div.sortcard', h('div.stag.l', cfg.left), h('div.stag.r', cfg.right), h('div.se', it.e), h('div.sl', it.t), h('div.small.muted', `${i + 1} of ${items.length}`));
    area.appendChild(card);
    let x0 = null, dx = 0;
    card.addEventListener('pointerdown', e => { if (busy) return; x0 = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; });
    card.addEventListener('pointermove', e => {
      if (x0 == null) return; dx = e.clientX - x0;
      card.style.transform = `translateX(${dx}px) rotate(${dx / 14}deg)`;
      card.querySelector('.stag.l').style.opacity = Math.max(0, -dx / 90);
      card.querySelector('.stag.r').style.opacity = Math.max(0, dx / 90);
    });
    const up = () => {
      if (x0 == null) return; x0 = null; card.style.transition = 'transform .25s';
      if (Math.abs(dx) > 80) decide(dx < 0 ? 'l' : 'r');
      else { card.style.transform = ''; card.querySelectorAll('.stag').forEach(s => s.style.opacity = 0); }
    };
    card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
  }
  function decide(side) {
    if (busy || i >= items.length) return;
    busy = true;
    const it = items[i];
    const ok = it.side === side;
    if (ok) score++;
    card.style.transition = 'transform .3s, opacity .3s';
    card.style.transform = `translateX(${side === 'l' ? -420 : 420}px) rotate(${side === 'l' ? -25 : 25}deg)`;
    card.style.opacity = '0';
    sfx(ok ? 'right' : 'wrong'); buzz(ok ? 10 : 30);
    msg.className = 'statusline ' + (ok ? 'ok' : 'warn');
    msg.innerHTML = (ok ? '✅ ' : `❌ It's "${it.side === 'l' ? cfg.left : cfg.right}". `) + rich(it.why || '');
    setTimeout(() => { i++; busy = false; show(); }, ok ? 650 : 1500);
  }
  function finish() {
    labels.remove();
    area.style.height = 'auto';
    area.appendChild(h('div.card.center', h('div', { style: { fontSize: '3rem' } }, score === items.length ? '🏆' : '👏'), h('h2', `${score} / ${items.length} sorted right!`)));
    if (score === items.length) confetti(60);
    nextButton(box, 'Next →', () => done({ ok: true, score, total: items.length }));
  }
  show();
}
