// Small building blocks for Workshop "lab" steps that aren't wired on the breadboard:
// a meter-style readout, choice rows, a hand-crank generator and an animated picture area.
import { h } from '../core/ui.js';
import { sfx, buzz } from '../core/fx.js';
import { money } from './parts.js';

// A multimeter-style LCD: set(text, unit, note).
export function readout(unit = 'WATTS', hint = '') {
  const val = h('div.lcdval', '- - -'), u = h('div.lcdunit', unit), note = h('div.small.meterhint', hint);
  const el = h('div.meterpanel', h('div.meterbody', h('div.lcd', val, u)), note);
  return { el, set(text, unit2, n) { val.textContent = text; if (unit2) u.textContent = unit2; if (n != null) note.textContent = n; } };
}

// A row of choice chips. options: [{ id, label, sub }]. Returns { el, value, set(id) }.
export function choiceRow(title, options, onPick, start) {
  let value = start ?? null;
  const row = h('div.choices.labchoices');
  const draw = () => {
    row.innerHTML = '';
    options.forEach(o => row.appendChild(h('button.chip.labchip' + (o.id === value ? '.on' : ''), { 'data-choice': String(o.id), onclick: () => { value = o.id; sfx('click'); draw(); onPick?.(o.id); } },
      h('b', o.label), o.sub ? h('span', o.sub) : null)));
  };
  draw();
  return { el: h('div.labgroup', h('div.small.muted', title), row), get value() { return value; }, set(id) { value = id; draw(); } };
}

// The big red action button used by lab steps (same look as POWER ON).
export const goBtn = (label, fn) => h('button.btn.powerbtn', { onclick: fn }, label);
export const status = (cls = 'info', text = '') => h('div.statusline.' + cls, text);
export function setStatus(el, cls, text) { el.className = 'statusline ' + cls; el.textContent = text; }

// Hand-crank generator. Each tap adds speed; friction and the load slow it down.
// volts = speed. Keep it in the green zone long enough to finish. Too fast pops the bulb.
// opts: { bulbs, tapV, decay, goalSecs, onDone, onPop, onMiss }
export function createCrank(opts) {
  const { bulbs = 1, tapV = 0.8, decay = 0.45, goalSecs = 4, lo = 2.4, hi = 3.6, pop = 5.5 } = opts;
  let v = 0, ang = 0, held = 0, done = false, raf = 0, lastT = 0, popped = false, popAt = 0, auto = 0;
  const wrap = h('div.bench');
  const pic = h('div.board.crankboard');
  const gauge = h('div.crankgauge', h('div.zone', { style: { left: (lo / 6 * 100) + '%', width: ((hi - lo) / 6 * 100) + '%' } }), h('div.danger', { style: { left: (pop / 6 * 100) + '%' } }), h('i.needle'));
  const lcd = readout('VOLTS', `Keep the needle in the green zone (${lo}–${hi} V).`);
  const prog = h('div.bar', h('i', { style: { width: '0%' } }));
  const st = status('info', 'Tap CRANK to spin the generator.');
  const btn = h('button.btn.crankbtn', { 'aria-label': 'Crank' }, '🔄 CRANK');
  wrap.append(pic, gauge, lcd.el, h('div.small.muted', 'Time in the green zone'), prog, st, btn);
  const drawPic = () => {
    const glow = popped ? 0 : Math.max(0, Math.min(1.2, (v / 3) ** 2));
    pic.innerHTML = `<svg viewBox="0 0 320 150"><g transform="translate(70 80)"><circle r="44" fill="#4B5563" stroke="#9CA3AF" stroke-width="4"/>
      <g transform="rotate(${ang})"><rect x="-4" y="-40" width="8" height="40" fill="#D1D5DB"/><circle cy="-40" r="9" fill="#F59E0B"/></g><circle r="9" fill="#E5E7EB"/>
      <text y="68" font-size="14" font-weight="900" text-anchor="middle" fill="#fff">generator</text></g>
      <path d="M114 70 H150 M114 92 H150" stroke="#E8833A" stroke-width="6"/>
      ${Array.from({ length: bulbs }, (_, i) => { const x = 175 + i * 50; return `<g transform="translate(${x} 80)">${glow > 0.05 ? `<circle r="${26 + glow * 18}" fill="url(#cglow)" opacity="${Math.min(1, glow)}"/>` : ''}<circle r="18" fill="${popped ? '#444' : glow > 0.05 ? '#FFF6B0' : '#DDE3F0'}" stroke="#fff" stroke-width="3"/>${popped ? '<text y="7" font-size="18" text-anchor="middle">💥</text>' : ''}</g>`; }).join('')}
      <defs><radialGradient id="cglow"><stop offset="0" stop-color="#FFF7A8"/><stop offset=".5" stop-color="#FFD23F" stop-opacity=".6"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient></defs></svg>`;
  };
  function tick(t) {
    if (!wrap.isConnected) return;
    const dt = Math.min(0.1, (t - (lastT || t)) / 1000); lastT = t;
    if (auto && v < 2.9) { auto -= dt; tap(true); } else if (auto) auto -= dt;
    v = Math.max(0, v - v * decay * dt); ang = (ang + v * 120 * dt) % 360;
    if (!popped && !done) {
      if (v >= lo && v <= hi) held += dt;
      if (v > pop) {
        popped = true; popAt = Date.now(); v = 0; sfx('pop'); buzz([30, 40, 30]); opts.onPop?.();
        setStatus(st, 'warn', '💥 Pop! You cranked so fast the voltage shot past the bulb\'s limit. Tap CRANK to screw in a new bulb, then go steady.');
      } else if (held >= goalSecs) {
        done = true; sfx('light'); opts.onDone?.();
        setStatus(st, 'ok', bulbs > 1 ? '💡💡💡 All three glow! Feel how much harder you had to crank? More bulbs = more current = the magnets push back harder.' : '💡 It glows! Your muscles turned the magnet, the magnet pushed electrons, and the electrons lit the bulb.');
      } else if (v > hi) setStatus(st, 'warn', '🔥 Too fast! Ease off or the bulb will pop.');
      else if (v >= lo) setStatus(st, 'ok', '✅ Steady... keep it right there!');
      else if (v > 0.3) setStatus(st, 'info', '🔅 A dim glow. Crank a bit faster.');
    }
    lcd.set(v.toFixed(2));
    gauge.querySelector('.needle').style.left = Math.min(100, v / 6 * 100) + '%';
    prog.firstChild.style.width = Math.min(100, held / goalSecs * 100) + '%';
    drawPic();
    raf = requestAnimationFrame(tick);
  }
  function tap(isAuto) {
    if (done || (popped && Date.now() - popAt < 1500)) return;
    if (popped) { popped = false; held = 0; opts.onReplace?.(); setStatus(st, 'info', '💡 New bulb in. Tap at a steady pace this time.'); }
    v += tapV; if (!isAuto) { sfx('tap'); buzz(6); }
  }
  btn.addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
  btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
  drawPic();
  raf = requestAnimationFrame(tick);
  return {
    el: wrap,
    get volts() { return v; },
    demo() { auto = 4; setStatus(st, 'info', '💡 Watch: a tap whenever the needle drops below 3 V. About ' + Math.round(decay * 3 / tapV * 10) / 10 + ' taps a second keeps it steady.'); btn.classList.add('glowhint'); },
  };
}

// A wiring chain for bigger systems (solar, cabins, houses): fixed blocks and empty slots in a
// column with arrows. Tap a part in the bin, tap a slot to place it; tap a placed part to take it back.
// opts: { chain: [{ id, e, label } | { slot: id, hint }], parts: { id: { e, n, cost } }, bin: { id: count },
//         onPower(placed, api), onMeter(id, api) -> { text, unit, note } }
export function createChain(opts) {
  const placed = {}; const counts = { ...opts.bin };
  let tool = null, on = false, mark = null, metering = false;
  const wrap = h('div.bench');
  const col = h('div.chain');
  const lcd = readout('', 'Tap any block to measure it.');
  lcd.el.classList.add('hidden');
  const st = status('info', 'Tap a part in the bin, then tap an empty slot.');
  const powerBtn = h('button.btn.powerbtn', '⚡ POWER ON');
  const meterBtn = h('button.chip.meterbtn', '🔍 Multimeter');
  const cost = h('span.pill', '');
  const binEl = h('div.tray.bin');
  wrap.append(h('div.benchtools', opts.onMeter ? meterBtn : h('span'), cost), col, lcd.el, st, powerBtn, binEl);
  const total = () => Object.values(placed).reduce((s, id) => s + (opts.parts[id]?.cost || 0), 0);
  function draw() {
    col.innerHTML = '';
    opts.chain.forEach((b, i) => {
      if (i) col.appendChild(h('div.chainarrow' + (on ? '.on' : ''), '↓'));
      if (!b.slot) { col.appendChild(h('button.chainblock.fixed' + (on && b.glow ? '.lit' : ''), { 'data-block': b.id, onclick: () => meterTap(b.id) }, h('span.ce', b.e), h('div', h('b', b.label), b.sub ? h('div.small.muted', b.sub) : null))); return; }
      const id = placed[b.slot], P = id && opts.parts[id];
      col.appendChild(h('button.chainblock' + (P ? '' : '.empty') + (mark === b.slot ? '.glowhint' : ''), { 'data-slot': b.slot, onclick: () => tapSlot(b.slot) },
        h('span.ce', P ? P.e : '➕'), h('div', h('b', P ? P.n : 'Empty slot'), h('div.small.muted', P ? (tool ? 'Tap to take it out first' : 'Tap to take it out') : b.hint || 'Tap a part, then tap here'))));
    });
    cost.textContent = `🧾 ${money(total())}${opts.budget ? ' / ' + money(opts.budget) : ''}`;
    binEl.innerHTML = '';
    Object.keys(counts).forEach(id => { const P = opts.parts[id], n = counts[id]; binEl.appendChild(h('button.part.binpart' + (tool === id ? '.sel' : '') + (n === 0 ? '.empty' : ''), { 'data-part': id, 'aria-label': P.n, onclick: () => pickTool(id) }, h('span.pe', P.e), h('span.bn', P.short || P.n), h('span.bc', money(P.cost || 0)), h('span.cnt', String(n)))); });
  }
  function pickTool(id) { metering = false; lcd.el.classList.add('hidden'); meterBtn.classList.remove('on'); tool = tool === id ? null : (counts[id] > 0 ? id : null); sfx('tap'); if (tool) setStatus(st, 'info', `Now tap an empty slot for the ${opts.parts[tool].n.toLowerCase()}.`); draw(); }
  function setPower(v, quiet) { on = v; powerBtn.textContent = on ? '⏻ POWER OFF' : '⚡ POWER ON'; powerBtn.classList.toggle('on', on); if (!quiet) sfx(on ? 'light' : 'click'); draw(); }
  function tapSlot(slot) {
    if (metering) return meterTap(slot);
    mark = null;
    if (placed[slot]) { counts[placed[slot]]++; delete placed[slot]; sfx('whoosh'); if (on) setPower(false, true); draw(); opts.onEdit?.(api); return; }
    if (!tool) { setStatus(st, 'info', '👇 Pick a part from the bin first, then tap the slot.'); sfx('tap'); opts.onMiss?.(); return; }
    placed[slot] = tool; counts[tool]--; if (!counts[tool]) tool = null; sfx('place'); buzz(8);
    if (on) setPower(false, true);
    draw(); opts.onEdit?.(api);
  }
  function meterTap(id) {
    if (!metering || !opts.onMeter) return;
    const r = opts.onMeter(id, api);
    if (r) { lcd.set(r.text, r.unit, r.note); sfx('click'); }
  }
  powerBtn.onclick = () => { tool = null; mark = null; setPower(!on); if (on) opts.onPower?.({ ...placed }, api); else setStatus(st, 'info', 'Power is off. Change parts, then press POWER ON.'); };
  meterBtn.onclick = () => { metering = !metering; tool = null; meterBtn.classList.toggle('on', metering); lcd.el.classList.toggle('hidden', !metering); lcd.set('- - -', ' ', 'Tap any block to measure it.'); sfx('click'); draw(); };
  const api = {
    el: wrap, get placed() { return placed; }, get power() { return on; }, total,
    setStatus: (c, t) => setStatus(st, c, t),
    setPower, highlight: (slot) => { mark = slot; draw(); },
    select: (id) => { if (counts[id] > 0) { tool = id; metering = false; draw(); } },
    openMeter: () => { if (!metering) meterBtn.onclick(); },
    redraw: draw,
  };
  draw();
  return api;
}
