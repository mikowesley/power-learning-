// A real (tiny) circuit simulator + touch-friendly breadboard.
// Parts sit on the edges between grid dots. Solved with nodal analysis.
import { h } from '../core/ui.js';
import { sfx, buzz } from '../core/fx.js';
import { nextButton, helper } from './assist.js';

import { solve, edgeEnds, allEdges } from '../core/circuit-engine.js';
import { defs as artDefs, mat, partArt, wirePath, smoke } from '../bench/art.js';

// The lesson breadboard's parts (one size each). The Workshop has its own catalog in js/workshop/parts.js.
// Real parts: a 2×AA pack, a #14-style 2.5 V 0.3 A flashlight bulb, a red 5 mm LED, a 100 Ω resistor,
// a small 3 V hobby motor and a 1 A fuse. (Simplification: the bulb's resistance is fixed at its hot value.)
export const BOARD_PARTS = {
  battery: { n: 'Battery', note: '2×AA 3 V' },
  bulb: { n: 'Bulb', note: '2.5 V 0.3 A' },
  wire: { n: 'Wire', note: '22 AWG' },
  switch: { n: 'Switch' },
  led: { n: 'LED', note: 'red 5 mm' },
  resistor: { n: 'Resistor', note: '100 Ω' },
  motor: { n: 'Motor', note: '3 V' },
  fuse: { n: 'Fuse', note: '1 A' },
};
const WIRE_COLORS = ['red', 'black', 'yellow', 'blue', 'green', 'orange'];
const LAMP = { kind: 'lamp', short: '2.5 V 0.3 A' }, LED = { kind: 'led', color: 'red', glow: '#FF4D4D' }, RES = { kind: 'res', R: 100 }, FUSE = { kind: 'fuse', mark: 'F 1A' }, SLIDE = { kind: 'slide' };
// A 2×AA holder drawn along the x axis, + end on the right when plusRight.
function aaPack(plusRight) {
  const sg = plusRight ? 1 : -1;
  const cell = (yy, flip) => { const p = flip ? -sg : sg; return `<rect x="-30" y="${yy}" width="60" height="14" rx="3" fill="#3A4045" stroke="#111"/><rect x="${p > 0 ? 20 : -30}" y="${yy}" width="10" height="14" rx="2" fill="url(#g-steel)"/><rect x="${p > 0 ? 30 : -33}" y="${yy + 4}" width="3" height="6" fill="#C9CFD3"/>`; };
  return `<line x1="${-55 * sg}" y1="0" x2="${-36 * sg}" y2="0" stroke="#26282A" stroke-width="6" stroke-linecap="round"/><line x1="${36 * sg}" y1="0" x2="${55 * sg}" y2="0" stroke="#D2281E" stroke-width="6" stroke-linecap="round"/>`
    + `<rect x="-38" y="-20" width="76" height="40" rx="4" fill="url(#g-black)" stroke="#000"/>${cell(-17, false)}${cell(3, true)}`
    + `<text x="${44 * sg}" y="-10" font-size="15" font-weight="700" text-anchor="middle" fill="#FF7A5C">+</text><text x="${-44 * sg}" y="-10" font-size="15" font-weight="700" text-anchor="middle" fill="#9FB0BC">−</text>`;
}
// Small drawing of each part for the tray and the drag ghost.
function trayPic(t) {
  const A = { x: 8, y: 30 }, B = { x: 112, y: 30 };
  let g = '';
  switch (t) {
    case 'battery': g = `<g transform="translate(60 30) scale(.9)">${aaPack(true)}</g>`; break;
    case 'wire': g = wirePath(A, B, 'red', { sag: 0, w: 8 }); break;
    case 'bulb': g = partArt(LAMP, A, B, { glow: 0 }).replace(/<text[\s\S]*?<\/text>/g, ''); break;
    case 'led': g = partArt(LED, A, B, {}); break;
    case 'resistor': g = partArt(RES, A, B); break;
    case 'fuse': g = `<g transform="translate(60 30) scale(.6) translate(-60 -30)">${partArt(FUSE, A, B).replace(/<text[\s\S]*?<\/text>/g, '')}</g>`; break;
    case 'switch': g = partArt(SLIDE, A, B, { on: false }).replace(/<text[^>]*>(ON|OFF)<\/text>$/, ''); break;
    case 'motor': g = `<g transform="translate(60 36) scale(.8)"><rect x="-22" y="-14" width="44" height="34" rx="6" fill="url(#g-steel)" stroke="#555"/><rect x="-22" y="14" width="44" height="10" rx="3" fill="#ECECE6"/><rect x="-2" y="-26" width="4" height="12" fill="#CCD1D5"/><rect x="-18" y="-31" width="36" height="6" rx="3" fill="#E8B341"/></g>`; break;
  }
  return `<svg viewBox="0 0 120 60" width="64" height="32" aria-hidden="true">${g}</svg>`;
}
const PARTS = BOARD_PARTS;
// Electrical values for the shared engine. A bulb pops above 2.2 W (popAt × ratedP), shines fully at 0.8 W.
const ELEC = {
  battery: { V: 3, r: 0.5, maxI: 2 }, bulb: { R: 10, ratedP: 0.8, popAt: 2.75 }, wire: {}, switch: {},
  led: { Vf: 1.8, Ron: 30, Inom: 0.025, maxI: Infinity }, resistor: { R: 100 }, motor: { R: 8 }, fuse: { rating: 1 },
};

// comps: [{id,type,edge,dir,closed,burnt,blown}]
export function simulate(cols, rows, comps) {
  const els = comps.map(c => { const [a, b] = edgeEnds(c.edge, cols); return { ...ELEC[c.type], id: c.id, type: c.type, a, b, dir: c.dir, closed: c.closed, burnt: c.burnt, blown: c.blown }; });
  const sim = solve(cols * rows, els);
  const res = { el: {}, short: sim.short, maxBulb: 0, bulbs: {}, leds: {}, motors: {}, burn: sim.burn, blow: sim.blow, battI: 0 };
  for (const c of comps) {
    const o = sim.el[c.id];
    res.el[c.id] = { id: c.id, type: c.type, I: o.I, Vd: o.Vd };
    if (c.type === 'battery') res.battI = Math.max(res.battI, Math.abs(o.I));
    if (c.type === 'bulb') { const br = Math.min(1, o.light); res.bulbs[c.id] = br; res.maxBulb = Math.max(res.maxBulb, br); }
    if (c.type === 'led') res.leds[c.id] = Math.min(1, o.light);
    if (c.type === 'motor') res.motors[c.id] = o.I;
  }
  res.anyLight = res.maxBulb >= 0.05 || Object.values(res.leds).some(x => x > 0.1);
  return res;
}

// ---------- Board UI ----------
const SP = 110, PAD = 46;

export function createBoard({ cols, rows, tray = {}, preset = [], sandbox = false, onChange, onEvent, allowed }) {
  let uid = 0;
  let comps = preset.map(p => ({ id: 'c' + (uid++), type: p.type, edge: p.at, dir: p.dir ?? 1, closed: p.closed ?? false, locked: !!p.locked }));
  const counts = { ...tray };
  let tool = null, menu = null, last = null, hover = null, mark = null;
  const ev = (k, x) => { if (k === 'place' || k === 'remove') mark = null; onEvent && onEvent(k, x); };
  const W = (cols - 1) * SP + PAD * 2, H = (rows - 1) * SP + PAD * 2;
  const NS = 'http://www.w3.org/2000/svg';
  const wrap = h('div');
  const board = h('div.board');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  board.appendChild(svg);
  const status = h('div.statusline.info', 'Easy way: tap a part, then tap a dashed spot between two dots. Or drag it onto the board.');
  const trayEl = h('div.tray');
  const readout = h('div.readout', { 'aria-live': 'off' });
  wrap.append(board, readout, status, trayEl);

  const nodeXY = n => [PAD + (n % cols) * SP, PAD + Math.floor(n / cols) * SP];
  const edgeMid = e => { const [a, b] = edgeEnds(e, cols); const A = nodeXY(a), B = nodeXY(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, e[0] === 'v' ? 90 : 0]; };
  const edges = allEdges(cols, rows);

  // Parts drawn like the Workshop bench (js/bench/art.js), between two brass terminal posts.
  function partSVG(c, sim) {
    const o = sim.el[c.id] || { I: 0 };
    const I = Math.abs(o.I);
    const [na, nb] = edgeEnds(c.edge, cols), [ax, ay] = nodeXY(na), [bx, by] = nodeXY(nb);
    const vert = c.edge[0] === 'v';
    const A = { x: ax, y: ay }, B = { x: bx, y: by }, M = { x: (ax + bx) / 2, y: (ay + by) / 2 };
    const [x, y, rot] = edgeMid(c.edge);
    let body = '';
    switch (c.type) {
      case 'wire': body = wirePath(A, B, WIRE_COLORS[(+c.id.slice(1)) % WIRE_COLORS.length], { sag: 0, w: 8 }); break;
      case 'battery': body = `<g transform="translate(${x} ${y}) rotate(${rot})">${aaPack(c.dir > 0)}</g>`
        + `<text x="${vert ? M.x + 30 : M.x}" y="${vert ? M.y + 4 : M.y + 36}" text-anchor="${vert ? 'start' : 'middle'}" font-size="10" fill="#C9D3DA" font-family="ui-monospace,monospace">2×AA 3 V</text>`
        + (sim.short && I > 2 ? smoke({ x: M.x, y: M.y - 26 }) : ''); break;
      case 'bulb': body = partArt(LAMP, A, B, { glow: c.burnt ? 0 : (sim.bulbs[c.id] || 0) * 1.1, burnt: c.burnt }); break;
      case 'led': body = c.dir < 0 ? partArt(LED, B, A, { glow: sim.leds[c.id] || 0 }) : partArt(LED, A, B, { glow: sim.leds[c.id] || 0 }); break;
      case 'resistor': body = partArt(RES, A, B); break;
      case 'fuse': body = partArt(FUSE, A, B, { blown: c.blown }); break;
      case 'switch': body = partArt(SLIDE, A, B, { on: c.closed }).replace(/<text[^>]*>(ON|OFF)<\/text>$/, ''); break;
      case 'motor': {
        const I0 = o.I || 0, sp = Math.abs(I0) > 0.05 ? Math.max(0.15, 0.6 / (Math.abs(I0) / 0.35)) : 0;
        body = `<g transform="translate(${x} ${y}) rotate(${rot})"><line x1="-55" y1="0" x2="-14" y2="0" stroke="url(#g-lead)" stroke-width="2.6"/><line x1="14" y1="0" x2="55" y2="0" stroke="url(#g-lead)" stroke-width="2.6"/>
          <rect x="-22" y="-14" width="44" height="34" rx="6" fill="url(#g-steel)" stroke="#555"/><rect x="-22" y="14" width="44" height="10" rx="3" fill="#ECECE6" stroke="#888"/>
          <rect x="-2" y="-26" width="4" height="12" fill="#CCD1D5"/><g transform="translate(0 -28)"><g style="${sp ? `animation:spin ${sp}s linear infinite ${I0 < 0 ? 'reverse' : ''}` : ''};transform-origin:0 0"><rect x="-18" y="-3" width="36" height="6" rx="3" fill="#E8B341" stroke="#7A5A10"/></g><circle r="3" fill="#555"/></g></g>`
          + `<text x="${vert ? M.x + 30 : M.x}" y="${vert ? M.y + 4 : M.y + 38}" text-anchor="${vert ? 'start' : 'middle'}" font-size="10" fill="#C9D3DA" font-family="ui-monospace,monospace">motor 3 V</text>`;
        break;
      }
    }
    // electrons (blue dots) flow opposite the conventional current
    let flow = '';
    const conducts = !(c.type === 'switch' && !c.closed) && !c.burnt && !c.blown;
    if (conducts && I > 0.02) {
      const dur = Math.max(0.12, Math.min(3, 0.55 / (I / 0.3)));
      flow = `<g transform="translate(${x} ${y}) rotate(${rot})"><line x1="-55" y1="0" x2="55" y2="0" stroke="#8CF6FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 15" class="eflow${o.I > 0 ? ' rev' : ''}" style="--dur:${dur}s" opacity=".9"/></g>`;
    }
    return body + flow;
  }

  function render(sim) {
    let s = artDefs() + mat(W, H);
    const taken = new Set(comps.map(c => c.edge));
    const canPlace = !!tool || Object.values(counts).some(n => n > 0);
    for (const e of edges) {
      const [x, y, rot] = edgeMid(e);
      const free = !taken.has(e);
      s += `<g transform="translate(${x} ${y}) rotate(${rot})">`;
      if (free && e === hover) s += `<rect x="-48" y="-22" width="96" height="44" rx="6" fill="rgba(127,211,255,.18)" stroke="#7FD3FF" stroke-width="2.5"/><line x1="-40" y1="0" x2="40" y2="0" stroke="#7FD3FF" stroke-width="5" stroke-linecap="round"/>`;
      else if (free && canPlace) s += `<line x1="-40" y1="0" x2="40" y2="0" stroke="#9FB0BC" stroke-width="3" stroke-dasharray="6 8" opacity="${tool ? .8 : .35}" stroke-linecap="round"/>`;
      s += `</g>`;
    }
    // terminal posts first, so parts and wires sit on top of them
    for (let n = 0; n < cols * rows; n++) { const [x, y] = nodeXY(n); s += `<circle cx="${x + 2}" cy="${y + 3}" r="11" fill="#000" opacity=".35"/><circle cx="${x}" cy="${y}" r="11" fill="#B89B5E" stroke="#5A4A2A" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="6" fill="#D9C38A" stroke="#7A6538"/><path d="M${x - 4} ${y - 4}l8 8" stroke="#6A5530" stroke-width="2"/>`; }
    for (const c of comps) {
      const [x, y, rot] = edgeMid(c.edge);
      s += partSVG(c, sim);
      if (c.type === 'switch') {
        const lx = rot ? x + 36 : x, ly = rot ? y : y + 34;
        s += `<rect x="${lx - 20}" y="${ly - 10}" width="40" height="20" rx="3" fill="#0E1A14" stroke="${c.closed ? '#6FD08C' : '#FF7A5C'}"/><text x="${lx}" y="${ly + 5}" font-size="12" font-weight="700" text-anchor="middle" fill="${c.closed ? '#6FD08C' : '#FF7A5C'}" font-family="ui-monospace,monospace">${c.closed ? 'ON' : 'OFF'}</text>`;
      }
    }
    if (mark) { const [x, y, rot] = edgeMid(mark); s += `<g transform="translate(${x} ${y}) rotate(${rot})"><rect class="markpulse" x="-52" y="-28" width="104" height="56" rx="8" fill="rgba(127,211,255,.16)" stroke="#7FD3FF" stroke-width="3"/></g>`; }
    // hit areas on top
    for (const e of edges) {
      const [x, y, rot] = edgeMid(e);
      s += `<rect data-edge="${e}" x="-46" y="-30" width="92" height="60" fill="transparent" transform="translate(${x} ${y}) rotate(${rot})"/>`;
    }
    svg.innerHTML = s;
  }

  function renderTray() {
    trayEl.innerHTML = '';
    const types = Object.keys(counts);
    for (const t of types) {
      const n = counts[t];
      const btn = h('button.part' + (tool === t ? '.sel' : '') + (n === 0 ? '.empty' : ''), { 'data-type': t, 'aria-label': PARTS[t].n },
        h('span.pe', { html: trayPic(t) }), PARTS[t].n, PARTS[t].note ? h('span.small.muted', { style: { fontSize: '.62rem' } }, PARTS[t].note) : null,
        n !== Infinity ? h('span.cnt', String(n)) : null);
      trayEl.appendChild(btn);
    }
    if (!types.length) trayEl.appendChild(h('div.small.muted', { style: { padding: '8px' } }, 'Tap a part on the board to change or remove it.'));
  }

  function update(quiet) {
    let sim = simulate(cols, rows, comps);
    // burnouts / blown fuses become permanent
    if (sim.burn.length || sim.blow.length) {
      comps.forEach(c => { if (sim.burn.includes(c.id)) c.burnt = true; if (sim.blow.includes(c.id)) c.blown = true; });
      sfx('pop'); buzz([30, 40, 30]);
      sim = simulate(cols, rows, comps);
      sim.justBurnt = true;
    }
    render(sim);
    showReadout(sim);
    // status
    status.className = 'statusline';
    if (sim.short) { status.classList.add('warn'); status.textContent = 'Short circuit. Current is skipping the bulb and rushing back to the battery. It\'s getting HOT.'; if (!last?.short && !quiet) { sfx('buzz'); buzz([60, 40, 60]); } }
    else if (sim.justBurnt) { status.classList.add('warn'); status.textContent = comps.some(c => c.blown) ? 'The fuse melted. It cut the power before the wires overheated.' : 'Pop. Too much power burned out the bulb. Tap it for a new one.'; }
    else if (sim.anyLight || Object.values(sim.motors).some(i => Math.abs(i) > 0.05)) {
      status.classList.add('ok');
      status.textContent = sim.maxBulb > 0 && sim.maxBulb < 0.45 ? 'It\'s on, but dim. The push is being shared.' : 'It works. Electrons are flowing around a full loop.';
      if (!last?.anyLight && sim.anyLight && !quiet) { sfx('light'); buzz(20); }
    } else if (comps.some(c => c.type === 'switch' && !c.closed)) { status.classList.add('info'); status.textContent = 'The switch is OFF, so the loop has a gap. Tap the switch to flip it.'; }
    else { status.classList.add('info'); status.textContent = comps.length ? 'No full loop yet. Electrons need a path out of the battery and back again.' : 'Easy way: tap a part, then tap a dashed spot between two dots. Or drag it onto the board.'; }
    last = sim;
    onChange && onChange(sim, api);
  }

  // A clip-on meter's view of the battery: real volts and amps from the solver.
  function showReadout(sim) {
    const bats = comps.filter(c => c.type === 'battery');
    if (!bats.length) { readout.textContent = ''; readout.className = 'readout'; return; }
    const I = Math.abs(sim.el[bats[0].id]?.I || 0), V = Math.abs(sim.el[bats[0].id]?.Vd || 0);
    const fmtI = I < 0.001 ? '0 mA' : I < 1 ? (I * 1000).toFixed(0) + ' mA' : I.toFixed(2) + ' A';
    readout.className = 'readout' + (sim.short ? ' bad' : '');
    readout.textContent = `Battery: ${V.toFixed(2)} V  ·  ${fmtI}  ·  ${(V * I).toFixed(2)} W`;
  }

  function place(type, edge) {
    if (comps.some(c => c.edge === edge)) return false;
    if (counts[type] !== Infinity && !(counts[type] > 0)) return false;
    if (allowed && !allowed.includes(edge)) return false;
    comps.push({ id: 'c' + (uid++), type, edge, dir: 1, closed: false });
    if (counts[type] !== Infinity) counts[type]--;
    if (counts[type] === 0) tool = null;
    sfx('place'); buzz(8);
    ev('place', { type, edge });
    renderTray(); update();
    return true;
  }

  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(c, clientX, clientY, { removeOnly = false } = {}) {
    closeMenu();
    const r = board.getBoundingClientRect();
    menu = h('div.popmenu', { style: { left: (clientX - r.left) + 'px', top: (clientY - r.top) + 'px' } });
    const act = (label, fn) => menu.appendChild(h('button', { onclick: e => { e.stopPropagation(); fn(); closeMenu(); renderTray(); update(); } }, label));
    if (!removeOnly) {
      if (c.type === 'switch') act(c.closed ? 'Turn OFF' : 'Turn ON', () => { c.closed = !c.closed; sfx('click'); ev('toggle', c); });
      if (c.type === 'battery' || c.type === 'led') act('Flip', () => { c.dir *= -1; sfx('click'); ev('flip', c); });
      if (c.burnt) act('New bulb', () => { c.burnt = false; sfx('place'); });
      if (c.blown) act('New fuse', () => { c.blown = false; sfx('place'); });
    }
    if (!c.locked) act('Remove', () => { comps = comps.filter(x => x !== c); if (counts[c.type] !== undefined && counts[c.type] !== Infinity) counts[c.type]++; else if (counts[c.type] === undefined && !sandbox) counts[c.type] = 1; sfx('whoosh'); ev('remove', c); });
    if (!menu.children.length) { menu = null; return; }
    act('Close', () => { });
    board.appendChild(menu);
  }

  function edgeAtClient(x, y) {
    const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    let best = null, bd = SP * 0.42;
    for (const e of edges) { const [ex, ey] = edgeMid(e); const d = Math.hypot(ex - p.x, ey - p.y); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  // board taps: handled on pointerup so quick taps right after a drag still count
  function boardTap(e) {
    const edge = e.target.closest?.('[data-edge]')?.dataset.edge || edgeAtClient(e.clientX, e.clientY);
    if (!edge) { closeMenu(); return; }
    const c = comps.find(x => x.edge === edge);
    if (c) {
      if (c.type === 'switch' && !tool) {
        c.closed = !c.closed; sfx('click'); buzz(10); closeMenu(); ev('toggle', c); update();
        if (!c.locked) openMenu(c, e.clientX, e.clientY, { removeOnly: true });
        return;
      }
      openMenu(c, e.clientX, e.clientY); return;
    }
    closeMenu();
    if (tool) place(tool, edge);
    else {
      status.className = 'statusline info'; sfx('tap');
      status.textContent = Object.values(counts).some(n => n > 0) ? 'Pick a part from the tray first (tap it), then tap a dashed spot.' : 'Nothing to add in this step. Tap a part that\'s already on the board.';
      ev('emptytap', edge);
    }
  }
  let tapDown = null, lastTap = 0;
  svg.addEventListener('pointerdown', e => { tapDown = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId }; });
  svg.addEventListener('pointerup', e => {
    const d = tapDown; tapDown = null;
    if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || Date.now() - d.t > 900) return;
    lastTap = Date.now(); boardTap(e);
  });
  svg.addEventListener('pointercancel', () => { tapDown = null; });
  svg.addEventListener('click', e => { if (Date.now() - lastTap < 800) return; boardTap(e); });

  // tray: tap to select (easy way), or drag onto the board
  let drag = null;
  const HINT = 'Easy way: tap a part, then tap a dashed spot between two dots. Or drag it onto the board.';
  function freeEdgeNear(x, y) {
    const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
    const m = svg.getScreenCTM(); if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    const taken = new Set(comps.map(c => c.edge));
    let best = null, bd = SP * 0.6;
    for (const e of edges) {
      if (taken.has(e) || (allowed && !allowed.includes(e))) continue;
      const [ex, ey] = edgeMid(e); const d = Math.hypot(ex - p.x, ey - p.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function markSel() { [...trayEl.querySelectorAll('.part')].forEach(b => b.classList.toggle('sel', b.dataset.type === tool)); }
  function endListeners() {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('hashchange', onCancel);
  }
  function cancelDrag() {
    if (!drag) return;
    const d = drag; drag = null;
    endListeners();
    if (d.ghost) d.ghost.remove();
    if (d.mode === 'drag') { hover = null; render(last || simulate(cols, rows, comps)); markSel(); }
  }
  function onMove(e) {
    const d = drag; if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.mode && Math.hypot(dx, dy) > 10) {
      const r = trayEl.getBoundingClientRect();
      const inTray = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (inTray && Math.abs(dy) < Math.abs(dx) * 0.8) d.mode = 'scroll';
      else if (!(counts[d.type] > 0)) { cancelDrag(); return; }
      else {
        d.mode = 'drag'; tool = d.type; markSel();
        d.ghost = h('div.dragghost', { html: trayPic(d.type) }); document.body.appendChild(d.ghost);
        render(last || simulate(cols, rows, comps));
      }
    }
    if (d.mode === 'scroll') { trayEl.scrollLeft = d.sl0 - dx; return; }
    if (d.mode === 'drag') {
      d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px';
      const cand = freeEdgeNear(e.clientX, e.clientY);
      if (cand !== hover) { hover = cand; render(last || simulate(cols, rows, comps)); }
    }
  }
  function onUp(e) {
    const d = drag; if (!d || e.pointerId !== d.id) return;
    drag = null; endListeners();
    if (d.ghost) d.ghost.remove();
    if (d.mode === 'drag') {
      const edge = freeEdgeNear(e.clientX, e.clientY);
      hover = null;
      if (edge && place(d.type, edge)) return;
      sfx('tap'); render(last || simulate(cols, rows, comps)); markSel();
      status.className = 'statusline info'; status.textContent = 'Drop it on a dashed spot between two dots. Or just tap a spot now.';
      ev('dropfail');
    } else if (!d.mode) {
      tool = tool === d.type ? null : (counts[d.type] > 0 ? d.type : null);
      sfx('tap'); markSel(); render(last || simulate(cols, rows, comps));
      status.className = 'statusline info';
      status.textContent = tool ? `Now tap a dashed spot on the board to place the ${PARTS[tool].n.toLowerCase()}.` : (counts[d.type] > 0 ? HINT : `No more ${PARTS[d.type].n.toLowerCase()}s left.`);
    }
  }
  function onCancel() { cancelDrag(); }
  trayEl.addEventListener('pointerdown', e => {
    const b = e.target.closest('.part'); if (!b || drag) return;
    drag = { type: b.dataset.type, x0: e.clientX, y0: e.clientY, mode: null, ghost: null, id: e.pointerId, sl0: trayEl.scrollLeft };
    const d = drag;
    b.addEventListener('lostpointercapture', () => setTimeout(() => { if (drag === d) cancelDrag(); }, 0), { once: true });
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('hashchange', onCancel);
  });

  const api = {
    el: wrap,
    get comps() { return comps; },
    sim: () => simulate(cols, rows, comps),
    simWith: fn => { const copy = comps.map(c => ({ ...c })); fn(copy); return simulate(cols, rows, copy.filter(c => !c._gone)); },
    clear: () => { comps = comps.filter(c => c.locked); renderTray(); update(true); },
    closeMenu,
    refresh: () => update(true),
    setStatus: (cls, txt) => { status.className = 'statusline ' + cls; status.textContent = txt; },
    highlight: e => { mark = e; render(last || simulate(cols, rows, comps)); },
    selectTool: t => { if (counts[t] > 0) { tool = t; markSel(); render(last || simulate(cols, rows, comps)); } },
    get counts() { return counts; },
    lock: () => { comps.forEach(c => c.locked = true); tool = null; Object.keys(counts).forEach(k => counts[k] = 0); renderTray(); render(last || simulate(cols, rows, comps)); },
  };
  renderTray(); update(true);
  return api;
}

// ---------- goals ----------
export const GOALS = {
  lit: (s) => !s.short && s.maxBulb >= 0.4,
  dark: (s, b) => !s.short && !s.anyLight && b.comps.filter(c => c.type === 'wire').length < 4,
  fixShort: (s) => !s.short && s.maxBulb >= 0.4,
  switch: (s, b) => {
    if (s.short || s.maxBulb < 0.4) return false;
    return b.comps.filter(c => c.type === 'switch').some(sw => {
      const off = b.simWith(cs => { cs.find(x => x.id === sw.id).closed = false; });
      return !off.anyLight;
    });
  },
  series2: (s, b) => {
    if (s.short) return false;
    const lit = b.comps.filter(c => c.type === 'bulb' && (s.bulbs[c.id] || 0) > 0.05);
    if (lit.length < 2) return false;
    return lit.every(bl => { const t = b.simWith(cs => { cs.find(x => x.id === bl.id)._gone = true; }); return t.maxBulb < 0.05; });
  },
  parallel2: (s, b) => {
    if (s.short) return false;
    const lit = b.comps.filter(c => c.type === 'bulb' && (s.bulbs[c.id] || 0) >= 0.4);
    if (lit.length < 2) return false;
    return lit.every(bl => { const t = b.simWith(cs => { cs.find(x => x.id === bl.id)._gone = true; }); return t.maxBulb >= 0.4; });
  },
  motor: (s) => !s.short && Object.values(s.motors).some(i => Math.abs(i) > 0.1),
  led: (s) => !s.short && Object.values(s.leds).some(x => x > 0.3),
  fuseBlown: (s, b) => b.comps.some(c => c.type === 'fuse' && c.blown),
};

// Challenge runner: a list of tasks played one after another.
// Every task ends with a big Next button. After 3 wrong tries (or 40 s) "Show me" and "Skip" appear.
export function circuitChallenge(el, cfg, done) {
  const tasks = cfg.tasks;
  let i = 0;
  const head = h('div.goalbox');
  const holder = h('div');
  el.append(head, holder);
  function start() {
    const t = tasks[i];
    head.innerHTML = '';
    head.append(h('span.gn', `${i + 1}/${tasks.length}`), h('div', { html: t.text }));
    holder.innerHTML = '';
    let finished = false, actions = 0, pending = null, lastShort = null, b = null;
    const area = h('div');
    const sol = t.solution || [];
    const help = helper(area, { showMe: () => showMe(), skip: () => complete(true) });
    const PN = k => (PARTS[k]?.n || k).toLowerCase();
    function showMe() {
      const comps = b.comps;
      for (const st of sol) {
        const at = st.at || st.remove || st.toggle;
        const here = comps.find(c => c.edge === at);
        if (st.type) {
          if (here && here.type === st.type) continue;
          if (here && !here.locked) { b.highlight(at); b.setStatus('info', `Something else is in the glowing spot. Tap it and choose Remove first.`); return; }
          if (b.counts[st.type] > 0) { b.selectTool(st.type); b.highlight(at); b.setStatus('info', `Put the ${PN(st.type)} in the glowing spot. (It's already picked for you: just tap the spot.)`); return; }
          const stray = comps.find(c => c.type === st.type && !c.locked && !sol.some(x => x.type === st.type && x.at === c.edge));
          if (stray) { b.highlight(stray.edge); b.setStatus('info', `This ${PN(st.type)} is in the wrong spot. Tap it, choose Remove, then tap Show me again.`); return; }
        } else if (st.remove) {
          if (!here) continue;
          b.highlight(at); b.setStatus('info', 'Tap the glowing wire and choose Remove.'); return;
        } else if (st.toggle) {
          if (here?.closed) continue;
          b.highlight(at); b.setStatus('info', 'Tap the glowing switch to turn it ON.'); return;
        }
      }
      const extra = b.comps.find(c => !c.locked && !sol.some(x => (x.at || x.toggle) === c.edge));
      if (extra) { b.highlight(extra.edge); b.setStatus('info', 'This part isn\'t needed. Tap it and choose Remove.'); return; }
      b.setStatus('info', 'Almost there. Check that every part is in its glowing spot.');
    }
    function complete(skipped) {
      if (finished) return;
      finished = true;
      help.finish();
      b.highlight(null); b.closeMenu();
      if (skipped) b.lock();
      if (!skipped) { sfx('win'); buzz([20, 30, 20]); }
      b.setStatus(skipped ? 'info' : 'ok', (skipped ? 'Skipped. ' : '') + (t.win || 'Done.'));
      nextButton(area, i + 1 < tasks.length ? 'Next →' : 'Next: the quiz. →', () => { i++; if (i < tasks.length) start(); else done({ ok: true }); });
    }
    b = createBoard({
      cols: t.cols || 3, rows: t.rows || 2, tray: t.tray || {}, preset: t.preset || [],
      onEvent: (k) => {
        if (finished) return;
        if (k === 'emptytap' || k === 'dropfail') help.miss();
        else { actions++; pending = k; }
      },
      onChange: (s, board) => {
        if (finished) return;
        const won = GOALS[t.goal](s, board);
        const k = pending; pending = null;
        if (won) { complete(false); return; }
        if (k) {
          if (k === 'remove' && t.goal === 'dark' && s.anyLight) { board.setStatus('warn', 'That wire wasn\'t part of the bulb\'s loop. Try one of the wires connected to the bulb or battery.'); help.miss(); }
          else if (k === 'remove' && t.goal === 'fixShort' && s.short) { board.setStatus('warn', 'That wasn\'t the shortcut. Look for the wire that lets current skip the bulb.'); help.miss(); }
          else if (s.short && !lastShort && t.goal !== 'fixShort') help.miss();
          else if (s.justBurnt) help.miss();
          else if (sol.length && actions > sol.length + 2) help.miss();
          if ((k === 'place' || k === 'flip' || k === 'toggle') && Object.keys(board.counts).length && !Object.values(board.counts).some(n => n > 0)) {
            board.setStatus('warn', 'All the parts are on the board, but it\'s not right yet. Tap a part to move or remove it, or tap Show me.');
            help.show();
          }
        }
        lastShort = s.short;
      },
    });
    holder.append(b.el, area);
  }
  start();
}
