// The workbench: a 400-point style breadboard on an anti-static mat, a tray for batteries and
// off-board parts, live physics, Bench / Schematic views. Used by the job runner and the free bench.
import { h, toast } from '../core/ui.js';
import { buzz, audio, benchSound } from '../core/fx.js';
import { CATALOG, toSim, bandText, fmtR } from './parts.js';
import { createSim } from './sim.js';
import { defs, mat, breadboard, partArt, trayArt, wirePath, symbol, drawerIcon, smoke, spark } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
export const VBW = 408;
const COLS = { a: 72, b: 96, c: 120, d: 144, e: 168, f: 240, g: 264, h: 288, i: 312, j: 336 };
const RAILS = { 'L-': 18, 'L+': 42, 'R+': 366, 'R-': 390 };
const TRAY = 150;
const SLOTS = [70, 204, 338];

// Board geometry for a board with `rows` rows.
export function geometry(rows = 20, tray = true) {
  const y0 = tray ? TRAY + 8 : 8;
  const rowY = r => y0 + 26 + (r - 1) * 24;
  const holes = [];
  for (let r = 1; r <= rows; r++) {
    for (const [c, x] of Object.entries(COLS)) holes.push({ id: c + r, x, y: rowY(r), net: r + ('abcde'.includes(c) ? 'L' : 'R') });
    if ((r - 1) % 6 !== 0) for (const [k, x] of Object.entries(RAILS)) holes.push({ id: k + ':' + r, x, y: rowY(r), net: k });
  }
  const byId = Object.fromEntries(holes.map(o => [o.id, o]));
  return { rows, y0, y1: rowY(rows) + 22, x0: 4, x1: VBW - 4, cols: COLS, railX: RAILS, rowY, holes, byId, H: rowY(rows) + 22 + 10, tray };
}
export const netOf = (G, id) => G.byId[id]?.net ?? id;
const nice = id => /^[LR][+-]:/.test(id) ? `${id[0] === 'L' ? 'left' : 'right'} ${id[1] === '+' ? '+' : '−'} rail` : `hole ${id}`;

let UID = 1;
// opts: rows, drawer (catalog ids you may place, or null), preset (placed parts), env, timeScale,
// onEvent(ev), onChange(bench), onLiveEdit(), extraBranches() -> sim branches added by tools (meter, psu)
export function openBench(opts = {}) {
  const G = geometry(opts.rows ?? 20, opts.tray !== false);
  const placed = (opts.preset || []).map(p => ({ uid: 'p' + UID++, s: {}, ...p }));
  let view = 'bench', labels = opts.labels !== false, sel = null, placing = null, timeScale = opts.timeScale || 1;
  let sim = null, last = null, running = true, raf = 0, lastT = 0, extra = [];
  const extras = {};
  const env = opts.env || {};

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${VBW} ${G.H}`);
  svg.setAttribute('class', 'benchsvg');
  svg.innerHTML = defs() + '<g class="L-mat"></g><g class="L-board"></g><g class="L-wires"></g><g class="L-parts"></g><g class="L-tray"></g><g class="L-sel"></g><g class="L-fx"></g><g class="L-probe"></g>';
  const layer = n => svg.querySelector('.L-' + n);
  const status = h('div.benchstatus', opts.hint || 'Ready.');
  const actions = h('div.benchactions');
  const viewBtn = h('button.bbtn', { onclick: () => setView(view === 'bench' ? 'schem' : 'bench'), 'data-act': 'view' }, 'Schematic view');
  const labelBtn = h('button.bbtn', { onclick: () => { labels = !labels; labelBtn.classList.toggle('on', labels); render(true); } }, 'Labels');
  labelBtn.classList.toggle('on', labels);
  const powerBtn = h('button.bbtn.power', { 'data-act': 'power', onclick: () => setPower(!switchedOn()) }, 'Power');
  const speedBtns = [1, 10, 60, 600].map(x => h('button.bbtn.speed', { 'data-speed': x, onclick: () => setSpeed(x) }, x === 1 ? '1×' : x + '×'));
  const toolbar = h('div.benchbar', viewBtn, labelBtn, powerBtn, opts.speeds ? h('div.speedgrp', { title: 'Time speed' }, speedBtns) : null);
  const drawer = opts.drawer ? h('div.drawer', opts.drawer.map(id => {
    const c = CATALOG[id];
    return h('button.dpart', { 'data-part': id, onclick: () => startPlace(id) }, h('span.dicon', { html: drawerIcon(c) }), h('span.dname', c.short), h('span.dprice', '$' + c.price.toFixed(2)));
  })) : null;
  const wrap = h('div.benchwrap', toolbar, h('div.benchframe', svg), status, actions, drawer ? h('div.drawerlabel', 'Parts drawer · tap a part, then tap holes') : null, drawer);
  // a hidden 1-pixel svg holds the gradients used by the drawer icons
  if (drawer) { const d = document.createElementNS(NS, 'svg'); d.setAttribute('width', 0); d.setAttribute('height', 0); d.style.position = 'absolute'; d.innerHTML = defs(); wrap.prepend(d); }

  const bench = {
    el: wrap, svg, G, placed, env,
    toSvg, get sim() { return sim; }, get last() { return last; }, get view() { return view; },
    setStatus, setHint: setStatus, rebuild, render, place, removePart, setPower, poweredSources, pointAt, posOf, netAt,
    nodeOf, setExtraFor(key, list) { extras[key] = list || []; extra = Object.values(extras).flat(); rebuild(); }, destroy, tapHook: null, tickers: [], partByCat: id => placed.find(p => p.cat === id),
    setSpeed, get timeScale() { return timeScale; }, layer, flash, setView,
  };

  // ---------- geometry helpers ----------
  function trayPos(p) { const i = p.slot ?? 0; return trayArt(CATALOG[p.cat], SLOTS[i], 14, p.s); }
  function posOf(p, end) {
    const c = CATALOG[p.cat];
    const hid = p[end];
    if (hid && G.byId[hid]) return G.byId[hid];
    if (c.off) return trayPos(p)[end];
    return null;
  }
  function nodeOf(p, end) { const hid = p[end]; return hid ? netOf(G, hid) : `float:${p.uid}:${end}`; }
  // Where can a probe touch? Holes, plus the tray parts' terminals.
  function pointAt(x, y, maxD = 20) {
    let best = null, bd = maxD;
    for (const o of G.holes) { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = { x: o.x, y: o.y, net: o.net, id: o.id, label: nice(o.id) }; } }
    for (const p of placed) if (CATALOG[p.cat].off) for (const end of ['a', 'b']) {
      const P = trayPos(p)[end]; const d = Math.hypot(P.x - x, P.y - y);
      if (d < bd) { bd = d; best = { x: P.x, y: P.y, net: nodeOf(p, end), id: p.uid + end, label: `${CATALOG[p.cat].short} ${end === 'a' ? '+' : '−'} terminal` }; }
    }
    return best;
  }
  function netAt(holeId) { return netOf(G, holeId); }
  function toSvg(evt) {
    const pt = svg.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    const m = svg.getScreenCTM(); return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  }
  const used = () => new Set(placed.flatMap(p => [p.a, p.b]).filter(Boolean));

  // ---------- simulation ----------
  function rebuild() {
    const branches = [];
    for (const p of placed) {
      const c = CATALOG[p.cat];
      if (!c.off && (!p.a || !p.b)) continue;
      const br = toSim(p, c, nodeOf(p, 'a'), nodeOf(p, 'b'));
      if (c.type === 'switch') br.s.on = !!p.on;
      if (p.fault === 'open') br.s.broken = true;
      if (p.fault === 'burnt') br.s.burnt = true;
      if (p.R != null) br.R = p.R;
      if (p.soc != null && br.s.soc == null) br.s.soc = p.soc;
      branches.push(br);
    }
    for (const x of extra) branches.push(x);
    sim = createSim(branches);
    opts.onChange && opts.onChange(bench);
    render(true);
  }
  function poweredSources() {
    return placed.some(p => {
      const t = CATALOG[p.cat].type; if (!p.a || !p.b) return false;
      return t === 'cell' ? p.s.enabled !== false : t === 'psu' ? !!p.s.on : t === 'solar' ? (env.irr ?? 1000) > 5 : false;
    }) || extra.some(x => (x.type === 'psu' && x.s.on) || x.type === 'cell');
  }
  // Sunlight can't be switched off, so the Power button looks only at batteries and supplies.
  function switchedOn() {
    const any = placed.some(p => { const t = CATALOG[p.cat].type; return (t === 'cell' || t === 'psu') && p.a && p.b; }) || extra.some(x => x.type === 'psu');
    if (!any) return poweredSources();
    return placed.some(p => { const t = CATALOG[p.cat].type; return p.a && p.b && (t === 'cell' ? p.s.enabled !== false : t === 'psu' ? !!p.s.on : false); }) || extra.some(x => x.type === 'psu' && x.s.on);
  }
  function setPower(on) {
    for (const p of placed) { const t = CATALOG[p.cat].type; if (t === 'cell') p.s.enabled = on; if (t === 'psu') p.s.on = on; }
    for (const x of extra) if (x.type === 'psu') x.s.on = on;
    benchSound('click');
    setStatus(on ? 'Power on.' : 'Power off. Safe to change the circuit.');
    opts.onPower && opts.onPower(on);
    render(true);
  }
  function setSpeed(x) { timeScale = x; speedBtns.forEach(b => b.classList.toggle('on', +b.dataset.speed === x)); }
  setSpeed(timeScale);

  function liveEdit() {
    // With a battery or supply on the bench, Power switches those off; a panel alone is current-limited
    // to its short-circuit current (about 1 A here), which pros treat as "covered" once the battery is out.
    if (!switchedOn()) return false;
    opts.onLiveEdit ? opts.onLiveEdit() : setStatus('Careful: you changed the circuit with the power on. Pros disconnect power first.', 'warn');
    return true;
  }

  // ---------- placing parts ----------
  function startPlace(id) {
    const c = CATALOG[id];
    sel = null;
    if (c.off) {
      const slot = [0, 1, 2].find(i => !placed.some(p => CATALOG[p.cat].off && p.slot === i));
      if (slot == null) { setStatus('The tray is full. Remove a battery or part from the tray first.', 'warn'); return; }
      const p = { uid: 'p' + UID++, cat: id, slot, a: null, b: null, s: { enabled: false } };
      placed.push(p);
      benchSound('click');
      placing = { p, end: 'a' };
      setStatus(`Tap the hole for the <b>red (+) lead</b> of the ${c.short}.`);
      rebuild();
      return;
    }
    placing = { cat: id, first: null };
    setStatus(c.polar ? `Tap the hole for the <b>+ leg</b> (${c.kind === 'led' ? 'long leg, anode' : c.kind === 'cap' ? 'the leg away from the stripe' : 'marked +'}) of the ${c.short}.` : `Tap the first hole for the ${c.short}.`);
    render(true);
  }
  function place(spec) { const p = { uid: 'p' + UID++, s: {}, ...spec }; placed.push(p); rebuild(); return p; }
  function removePart(p) {
    const i = placed.indexOf(p); if (i < 0) return;
    if (p.locked) { setStatus('That part is soldered in. Use the job\'s tools to change it.', 'warn'); return; }
    liveEdit();
    placed.splice(i, 1); sel = null;
    benchSound('click');
    rebuild(); renderActions();
    opts.onEdit && opts.onEdit('remove', p);
  }
  function tapHole(o) {
    if (placing?.p) { // off-board lead
      const { p, end } = placing;
      if (used().has(o.id)) { setStatus(`${nice(o.id)} already has a lead in it. Pick another hole in the same row.`, 'warn'); return; }
      liveEdit();
      p[end] = o.id; benchSound('click'); buzz(8);
      if (end === 'a') { placing = { p, end: 'b' }; setStatus(`Now tap the hole for the <b>black (−) lead</b>.`); }
      else { placing = null; setStatus(`${CATALOG[p.cat].short} connected. ${CATALOG[p.cat].type === 'cell' ? 'Tap it in the tray to switch it on.' : ''}`); opts.onEdit && opts.onEdit('place', p); }
      rebuild(); return;
    }
    if (!placing) return;
    const c = CATALOG[placing.cat];
    if (used().has(o.id)) { setStatus(`${nice(o.id)} already has a lead in it. Pick another hole.`, 'warn'); return; }
    if (!placing.first) { placing.first = o; benchSound('click'); setStatus(`Now tap the hole for the ${c.polar ? '<b>− leg</b>' : 'other leg'} (${c.span[0]}–${c.span[1]} holes away).`); render(true); return; }
    const A = placing.first, span = Math.round(Math.hypot(o.x - A.x, o.y - A.y) / 24);
    if (o.id === A.id) { placing.first = null; setStatus('Cancelled. Tap the first hole again.'); render(true); return; }
    if (span < c.span[0] || span > c.span[1]) { setStatus(`The ${c.short} legs reach ${c.span[0]}–${c.span[1]} holes. That's ${span}.`, 'warn'); return; }
    liveEdit();
    const p = { uid: 'p' + UID++, cat: placing.cat, a: A.id, b: o.id, s: {}, color: opts.wireColor?.() };
    placed.push(p); placing = null; benchSound('click'); buzz(8);
    const sameNet = netOf(G, p.a) === netOf(G, p.b);
    setStatus(sameNet ? `Placed, but both legs are in the same connected strip, so the ${c.short} is shorted out. Real beginners do this a lot!` : `Placed the ${c.short}: ${nice(p.a)} → ${nice(p.b)}.`, sameNet ? 'warn' : '');
    rebuild();
    opts.onEdit && opts.onEdit('place', p);
  }

  // ---------- pointer ----------
  svg.addEventListener('click', e => {
    const P = toSvg(e);
    if (bench.tapHook && bench.tapHook(P, e)) return;
    const g = e.target.closest?.('[data-uid]');
    if (placing) { const o = pointAt(P.x, P.y, 18); if (o && G.byId[o.id]) tapHole(G.byId[o.id]); return; }
    if (g) { select(placed.find(p => p.uid === g.dataset.uid)); return; }
    select(nearestPart(P));
  });
  // hold-to-press for push buttons
  svg.addEventListener('pointerdown', e => {
    const g = e.target.closest?.('[data-uid]'); if (!g) return;
    const p = placed.find(x => x.uid === g.dataset.uid);
    if (p && CATALOG[p.cat].type === 'button' && !placing) { p.s.down = true; benchSound('click'); const up = () => { p.s.down = false; benchSound('click'); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }; window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); }
  });

  // Fingers are fat: if the tap missed every part, take the closest one within ~16 units.
  function nearestPart(P) {
    let best = null, bd = 16;
    for (const p of placed) {
      const c = CATALOG[p.cat];
      if (c.off) { const t = trayPos(p).hit; if (P.x >= t.x && P.x <= t.x + t.w && P.y >= t.y && P.y <= t.y + t.h) return p; continue; }
      const A = G.byId[p.a], B = G.byId[p.b]; if (!A || !B) continue;
      const dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((P.x - A.x) * dx + (P.y - A.y) * dy) / L2));
      const d = Math.hypot(P.x - (A.x + t * dx), P.y - (A.y + t * dy)) - (c.kind === 'wire' ? 4 : 10);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function select(p) { sel = p || null; renderActions(); render(true); }
  function renderActions() {
    actions.innerHTML = '';
    if (!sel) return;
    const c = CATALOG[sel.cat];
    const info = c.kind === 'res' ? `${c.name}. Bands: ${bandText(c.R)}.` : `${c.name}. ${c.spec || ''}`;
    actions.append(h('div.selinfo', info));
    const row = h('div.selrow');
    if (c.type === 'switch') row.append(h('button.bbtn', { onclick: () => { sel.on = !sel.on; sel.s.on = sel.on; benchSound('snap'); rebuild(); renderActions(); opts.onEdit && opts.onEdit('toggle', sel); } }, sel.on ? 'Slide OFF' : 'Slide ON'));
    if (c.type === 'cell') row.append(h('button.bbtn', { onclick: () => { sel.s.enabled = sel.s.enabled === false; benchSound('snap'); render(true); renderActions(); opts.onPower && opts.onPower(sel.s.enabled); } }, sel.s.enabled === false ? 'Switch ON / connect' : 'Switch OFF / disconnect'));
    if (c.type === 'psu') row.append(h('button.bbtn', { onclick: () => { sel.s.on = !sel.s.on; benchSound('click'); render(true); renderActions(); opts.onPower && opts.onPower(sel.s.on); } }, sel.s.on ? 'Output OFF' : 'Output ON'));
    if (c.type === 'button') row.append(h('span.small.muted', 'Press and hold the button on the board.'));
    if (c.polar && !c.off && !sel.locked) row.append(h('button.bbtn', { onclick: () => { liveEdit(); [sel.a, sel.b] = [sel.b, sel.a]; benchSound('click'); rebuild(); renderActions(); opts.onEdit && opts.onEdit('flip', sel); } }, 'Turn it around'));
    if (!sel.locked) row.append(h('button.bbtn.danger', { onclick: () => removePart(sel) }, c.off ? 'Remove from tray' : 'Pull it out'));
    row.append(h('button.bbtn.ghost', { onclick: () => select(null) }, 'Done'));
    actions.append(row);
  }

  // ---------- drawing ----------
  let lastKeys = '';
  function partState(p) {
    const s = p.s || {}; const br = sim?.get(p.uid);
    return { ...s, on: CATALOG[p.cat].type === 'switch' ? !!p.on : s.on, down: s.down, blown: br?.s.blown };
  }
  function key(p) {
    const s = p.s || {};
    return [p.uid, p.a, p.b, p.on, s.down, Math.round((s.glow || 0) * 8), Math.round((s.T || 22) / 15), s.burnt, s.bulge, s.vented, s.blown, s.swollen, s.enabled, s.sound, s.broken, Math.round((s.rpm || 0) / 300), s.irr && Math.round(s.irr / 100), s.cc, sel === p, labels].join(',');
  }
  function render(force) {
    const keys = view + placed.map(key).join('|') + (placing ? 'P' + (placing.first?.id || '') : '');
    if (!force && keys === lastKeys && !placed.some(p => (p.s?.rpm || 0) > 50)) return;
    lastKeys = keys;
    const W = VBW, H = G.H;
    if (view === 'bench') {
      layer('mat').innerHTML = mat(W, H) + (G.tray ? `<text x="8" y="12" font-size="8" fill="#7F909C" font-family="ui-monospace,monospace" letter-spacing="1">CATALOG TRAY</text><line x1="4" x2="${W - 4}" y1="${TRAY + 2}" y2="${TRAY + 2}" stroke="#fff" stroke-opacity=".06"/>` : '');
      layer('board').innerHTML = breadboard(G);
      const wires = [], parts = [], tray = [];
      for (const p of placed) {
        const c = CATALOG[p.cat], st = partState(p);
        if (c.off) {
          const t = trayPos(p);
          tray.push(`<g data-uid="${p.uid}">${t.svg}</g>`);
          for (const end of ['a', 'b']) {
            const Q = p[end] ? G.byId[p[end]] : { x: t[end].x + (end === 'a' ? -8 : 8), y: t[end].y + 26 };
            wires.push(wirePath(t[end], Q, end === 'a' ? 'red' : 'black', { sag: 0.12, strip: p[end] ? 9 : 6, w: 5 }));
          }
          continue;
        }
        const A = G.byId[p.a], B = G.byId[p.b]; if (!A || !B) continue;
        (c.kind === 'wire' ? wires : parts).push(`<g data-uid="${p.uid}">${partArt(c, A, B, st, { color: p.color })}</g>`);
        if (labels && c.kind !== 'wire') { const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }; parts.push(`<g pointer-events="none"><rect x="${M.x + 20}" y="${M.y - 26}" width="${c.short.length * 5.4 + 8}" height="13" rx="3" fill="#0E1418" opacity=".78"/><text x="${M.x + 24}" y="${M.y - 16}" font-size="9" fill="#DCE6EC" font-family="ui-monospace,monospace">${c.short}</text></g>`); }
      }
      layer('wires').innerHTML = wires.join('');
      layer('parts').innerHTML = parts.join('');
      layer('tray').innerHTML = tray.join('');
    } else {
      layer('mat').innerHTML = `<rect width="${W}" height="${H}" fill="#F4F1EA"/><rect width="${W}" height="${H}" fill="url(#p-mat)" opacity=".0"/>`;
      layer('board').innerHTML = schematicNets();
      const parts = [], tray = [];
      let n = { R: 0, D: 0, C: 0, S: 0, B: 0, F: 0, M: 0, BZ: 0, PV: 0 };
      for (const p of placed) {
        const c = CATALOG[p.cat], st = partState(p);
        const pre = { res: 'R', led: 'D', diode: 'D', cap: 'C', slide: 'S', button: 'S', cell: 'B', fuse: 'F', motor: 'M', buzzer: 'BZ', solar: 'PV' }[c.kind === 'res' ? 'res' : c.kind === 'led' || c.kind === 'diode' ? c.kind : c.kind === 'cap' ? 'cap' : c.type] || 'X';
        const lab = c.kind === 'wire' ? '' : labels ? `${pre}${++n[pre] || 1} ${c.kind === 'res' ? fmtR(c.R) : c.kind === 'led' ? c.color : c.short}` : '';
        if (c.off) {
          const X = SLOTS[p.slot ?? 0];
          const A = { x: X - 44, y: 60 }, B = { x: X + 44, y: 60 };
          tray.push(`<g data-uid="${p.uid}">${symbol(c, A, B, st, lab)}</g>`);
          for (const [end, P] of [['a', A], ['b', B]]) if (p[end]) { const Q = G.byId[p[end]]; tray.push(`<path d="M${P.x} ${P.y} V${(P.y + Q.y) / 2 > 120 ? 120 : (P.y + Q.y) / 2} H${Q.x} V${Q.y}" fill="none" stroke="#141414" stroke-width="2"/><circle cx="${Q.x}" cy="${Q.y}" r="3" fill="#141414"/>`); }
          continue;
        }
        const A = G.byId[p.a], B = G.byId[p.b]; if (!A || !B) continue;
        parts.push(`<g data-uid="${p.uid}">${symbol(c, A, B, st, lab)}</g>`);
      }
      layer('wires').innerHTML = '';
      layer('parts').innerHTML = parts.join('');
      layer('tray').innerHTML = tray.join('');
    }
    // selection and placing cursor
    const s = [];
    if (sel) { const A = posOf(sel, 'a'), B = posOf(sel, 'b'); if (A && B) s.push(`<circle cx="${(A.x + B.x) / 2}" cy="${(A.y + B.y) / 2}" r="${Math.max(30, Math.hypot(A.x - B.x, A.y - B.y) / 2 + 16)}" fill="none" stroke="#7FD3FF" stroke-width="2" stroke-dasharray="6 5"/>`); }
    if (placing?.first) s.push(`<circle cx="${placing.first.x}" cy="${placing.first.y}" r="11" fill="none" stroke="#7FD3FF" stroke-width="3"/>`);
    if (placing) s.push(`<rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="#7FD3FF" stroke-opacity=".5" stroke-width="2" stroke-dasharray="10 8" rx="8"/>`);
    layer('sel').innerHTML = s.join('');
  }
  // Schematic: every connected strip becomes a wire through the holes used in it.
  function schematicNets() {
    const pts = {};
    const add = (id) => { const o = G.byId[id]; if (!o) return; (pts[o.net] ||= new Map()).set(id, o); };
    for (const p of placed) { if (p.a) add(p.a); if (p.b) add(p.b); }
    const out = [];
    for (const [net, m] of Object.entries(pts)) {
      const arr = [...m.values()];
      const count = {};
      for (const p of placed) for (const e of ['a', 'b']) if (p[e] && G.byId[p[e]]?.net === net) count[p[e]] = (count[p[e]] || 0) + 1;
      if (arr.length > 1) {
        const rail = /^[LR][+-]$/.test(net);
        arr.sort((u, v) => rail ? u.y - v.y : u.x - v.x);
        out.push(`<polyline points="${arr.map(o => o.x + ',' + o.y).join(' ')}" fill="none" stroke="#141414" stroke-width="2"/>`);
        if (rail) out.push(`<text x="${arr[0].x}" y="${arr[0].y - 8}" text-anchor="middle" font-size="9" fill="#555" font-family="ui-monospace,monospace">${net.endsWith('+') ? '+V' : '0V'}</text>`);
      }
      const total = arr.length + Object.values(count).reduce((a, b) => a + b, 0);
      if (total >= 3 && arr.length > 1) arr.slice(1, -1).forEach(o => out.push(`<circle cx="${o.x}" cy="${o.y}" r="3.5" fill="#141414"/>`));
    }
    return out.join('');
  }
  function setView(v) {
    view = v; viewBtn.textContent = view === 'bench' ? 'Schematic view' : 'Bench view';
    wrap.classList.toggle('schem', view === 'schem');
    render(true); opts.onView && opts.onView(view);
  }
  function setStatus(html, kind = '') { status.className = 'benchstatus ' + kind; status.innerHTML = html; }
  function flash(P, kind) {
    const el = document.createElementNS(NS, 'g');
    el.innerHTML = kind === 'spark' ? spark(P) : smoke(P);
    layer('fx').appendChild(el);
    setTimeout(() => el.remove(), kind === 'spark' ? 500 : 3200);
  }

  // ---------- loop ----------
  let hum = null;
  function loop(t) {
    if (!running) return;
    if (!wrap.isConnected) { if (lastT) { destroy(); return; } }
    const dtReal = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0.016; lastT = t;
    if (sim) {
      let simDt = dtReal * timeScale;
      const steps = Math.min(40, Math.max(1, Math.ceil(simDt / (timeScale > 1 ? 0.5 : 0.02))));
      const dt = simDt / steps;
      for (let i = 0; i < steps; i++) {
        if (opts.envAt) Object.assign(env, opts.envAt(sim.t));
        last = sim.step(dt, env);
        for (const ev of sim.events) handleEvent(ev);
      }
      for (const p of placed) if (p.s?.rpm) p.s.spin = ((p.s.spin || 0) + p.s.rpm * 6 * dtReal * 0.05) % 360;
      opts.onTick && opts.onTick(bench, dtReal);
      bench.tickers.forEach(fn => fn(dtReal));
      const buzzing = placed.some(p => p.s?.sound);
      if (buzzing && !hum) hum = startHum(); else if (!buzzing && hum) { hum(); hum = null; }
    }
    render(false);
    raf = requestAnimationFrame(loop);
  }
  function handleEvent(ev) {
    const p = placed.find(x => x.uid === ev.id) || null;
    const A = p && posOf(p, 'a'), B = p && posOf(p, 'b');
    const P = A && B ? { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 } : { x: VBW / 2, y: 60 };
    if (ev.kind === 'pop') { benchSound('pop'); flash(P, 'smoke'); }
    else if (ev.kind === 'burn' || ev.kind === 'smoke' || ev.kind === 'vent' || ev.kind === 'swell') { benchSound(ev.kind === 'vent' ? 'hiss' : 'crackle'); flash(P, 'smoke'); }
    else if (ev.kind === 'fuse') { benchSound('snap'); flash(P, 'spark'); }
    buzz(30);
    setStatus(ev.msg + '.', 'bad');
    opts.onEvent && opts.onEvent(ev, p, bench);
  }
  function startHum() {
    const a = audio(); if (!a) return () => {};
    const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = 2300; g.gain.value = 0.02;
    o.connect(g).connect(a.destination); o.start();
    return () => { try { o.stop(); } catch (e) { } };
  }
  function destroy() { running = false; cancelAnimationFrame(raf); if (hum) { hum(); hum = null; } }

  rebuild();
  raf = requestAnimationFrame(loop);
  return bench;
}
