// A real (tiny) circuit simulator + touch-friendly breadboard.
// Parts sit on the edges between grid dots. Solved with nodal analysis.
import { h } from '../core/ui.js';
import { sfx, buzz } from '../core/fx.js';
import { nextButton, helper } from './assist.js';

export const PARTS = {
  battery: { e: '🔋', n: 'Battery', note: '3 V' },
  bulb: { e: '💡', n: 'Bulb' },
  wire: { e: '〰️', n: 'Wire' },
  switch: { e: '🎚️', n: 'Switch' },
  led: { e: '🔴', n: 'LED' },
  resistor: { e: '🧱', n: 'Resistor', note: '100 Ω' },
  motor: { e: '🌀', n: 'Motor' },
  fuse: { e: '🧨', n: 'Fuse', note: '1 A' },
};
const V_BATT = 3, R_INT = 0.5, R_WIRE = 0.01, R_BULB = 10, R_RES = 100, R_MOTOR = 8, LED_VF = 1.8, LED_R = 30;

export function edgeEnds(id, cols) {
  const [k, r, c] = id.split(':'); const R = +r, C = +c;
  const a = R * cols + C;
  return k === 'h' ? [a, a + 1] : [a, a + cols];
}
export function allEdges(cols, rows) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) out.push(`h:${r}:${c}`);
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) out.push(`v:${r}:${c}`);
  return out;
}

function solve(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-12;
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d; if (!f) continue;
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / (A[i][i] || 1e-12); }
  return x;
}

// comps: [{id,type,edge,dir,closed,burnt,blown}]
export function simulate(cols, rows, comps) {
  const N = cols * rows;
  const led = {};
  let V, out;
  for (let iter = 0; iter < 14; iter++) {
    const G = Array.from({ length: N }, () => new Float64Array(N));
    const I = new Float64Array(N);
    for (let i = 0; i < N; i++) G[i][i] += 1e-7;
    const stamp = (a, b, g) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; };
    const src = (p, m, s) => { I[p] += s; I[m] -= s; };
    const info = [];
    for (const c of comps) {
      const [a, b] = edgeEnds(c.edge, cols);
      let g = 0, Is = 0, p = a, m = b;
      switch (c.type) {
        case 'wire': g = 1 / R_WIRE; break;
        case 'switch': g = c.closed ? 1 / R_WIRE : 0; break;
        case 'bulb': g = c.burnt ? 0 : 1 / R_BULB; break;
        case 'resistor': g = 1 / R_RES; break;
        case 'motor': g = 1 / R_MOTOR; break;
        case 'fuse': g = c.blown ? 0 : 1 / 0.05; break;
        case 'battery': g = 1 / R_INT; p = c.dir > 0 ? b : a; m = c.dir > 0 ? a : b; Is = V_BATT * g; break;
        case 'led': p = c.dir > 0 ? a : b; m = c.dir > 0 ? b : a; // p = anode
          if (led[c.id]) { g = 1 / LED_R; Is = LED_VF * g; } else g = 1e-9; break;
      }
      if (g) stamp(a, b, g);
      if (Is) src(p, m, Is);
      info.push({ c, a, b, g, Is, p, m });
    }
    V = solve(G, I);
    let changed = false;
    out = info.map(({ c, a, b, g, Is, p, m }) => {
      let Iab = g * (V[a] - V[b]);
      if (c.type === 'battery') Iab = p === a ? Iab - Is : Iab + Is;
      if (c.type === 'led') {
        const Ipm = g * (V[p] - V[m]) - Is;
        Iab = p === a ? Ipm : -Ipm;
        if (!led[c.id] && V[p] - V[m] > LED_VF + 0.02) { led[c.id] = true; changed = true; }
        else if (led[c.id] && Ipm < -1e-6) { led[c.id] = false; changed = true; }
      }
      return { id: c.id, type: c.type, I: Iab, Vd: V[a] - V[b], fwd: c.type === 'led' ? g * (V[p] - V[m]) - Is : 0 };
    });
    if (!changed) break;
  }
  const res = { el: {}, short: false, maxBulb: 0, bulbs: {}, leds: {}, motors: {}, burn: [], blow: [], battI: 0 };
  for (const o of out) {
    res.el[o.id] = o;
    if (o.type === 'battery') { res.battI = Math.max(res.battI, Math.abs(o.I)); if (Math.abs(o.I) > 2) res.short = true; }
    if (o.type === 'bulb') {
      const P = o.I * o.I * R_BULB;
      const br = Math.min(1, P / 0.8);
      res.bulbs[o.id] = br; res.maxBulb = Math.max(res.maxBulb, br);
      if (P > 2.2) res.burn.push(o.id);
    }
    if (o.type === 'led') res.leds[o.id] = Math.min(1, Math.max(0, o.fwd) / 0.025);
    if (o.type === 'motor') res.motors[o.id] = o.I;
    if (o.type === 'fuse' && Math.abs(o.I) > 1) res.blow.push(o.id);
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
  wrap.append(board, status, trayEl);

  const nodeXY = n => [PAD + (n % cols) * SP, PAD + Math.floor(n / cols) * SP];
  const edgeMid = e => { const [a, b] = edgeEnds(e, cols); const A = nodeXY(a), B = nodeXY(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, e[0] === 'v' ? 90 : 0]; };
  const edges = allEdges(cols, rows);

  function partSVG(c, sim) {
    const o = sim.el[c.id] || { I: 0 };
    const I = Math.abs(o.I);
    let body = '';
    const lead = (x1, x2) => `<line x1="${x1}" y1="0" x2="${x2}" y2="0" stroke="#E8833A" stroke-width="7" stroke-linecap="round"/>`;
    switch (c.type) {
      case 'wire': body = `<line x1="-55" y1="0" x2="55" y2="0" stroke="#E8833A" stroke-width="8" stroke-linecap="round"/><line x1="-50" y1="-2" x2="50" y2="-2" stroke="#FFC08A" stroke-width="2" stroke-linecap="round" opacity=".7"/>`; break;
      case 'battery': {
        const plusRight = c.dir > 0;
        body = lead(-55, -30) + lead(30, 55) +
          `<rect x="-32" y="-17" width="64" height="34" rx="8" fill="#1FA35C" stroke="#0B5C30" stroke-width="3"/>
           <rect x="${plusRight ? 18 : -32}" y="-17" width="14" height="34" rx="4" fill="#2B2B2B"/>
           <rect x="${plusRight ? 32 : -38}" y="-7" width="6" height="14" rx="2" fill="#ccc"/>
           <text x="${plusRight ? 25 : -25}" y="6" font-size="18" font-weight="900" text-anchor="middle" fill="#fff" ${c.edge[0] === 'v' ? `transform="rotate(-90 ${plusRight ? 25 : -25} 0)"` : ''}>+</text>
           <text x="${plusRight ? -20 : 20}" y="6" font-size="18" font-weight="900" text-anchor="middle" fill="#fff" ${c.edge[0] === 'v' ? `transform="rotate(-90 ${plusRight ? -20 : 20} 0)"` : ''}>−</text>
           <text x="${plusRight ? -2 : 2}" y="5" font-size="11" font-weight="900" text-anchor="middle" fill="#D9FFE8" ${c.edge[0] === 'v' ? `transform="rotate(-90 ${plusRight ? -2 : 2} 0)"` : ''}>3V</text>`;
        if (sim.short && I > 2) body += `<g class="smoke"><circle cx="0" cy="-26" r="9" fill="#bbb" opacity=".7"/><circle cx="8" cy="-34" r="7" fill="#ddd" opacity=".6"/></g>`;
        break;
      }
      case 'bulb': {
        const br = c.burnt ? 0 : (sim.bulbs[c.id] || 0);
        body = lead(-55, -18) + lead(18, 55) +
          `<circle r="${30 + br * 22}" fill="url(#glow)" opacity="${br}"/>
           <circle r="20" fill="${c.burnt ? '#555' : br > 0.05 ? '#FFF6B0' : '#DDE3F0'}" stroke="#fff" stroke-width="3" opacity=".95"/>
           <path d="M-12 0 L-7 -7 L-2 7 L3 -7 L8 7 L12 0" stroke="${br > 0.05 ? '#FF8C00' : '#777'}" stroke-width="2.5" fill="none"/>
           ${c.burnt ? '<text y="6" font-size="20" text-anchor="middle">💥</text>' : ''}`;
        break;
      }
      case 'switch': {
        body = lead(-55, -22) + lead(22, 55) +
          `<circle cx="-22" cy="0" r="7" fill="#ddd" stroke="#333" stroke-width="2"/><circle cx="22" cy="0" r="7" fill="#ddd" stroke="#333" stroke-width="2"/>
           <line x1="-22" y1="0" x2="24" y2="0" stroke="${c.closed ? '#4BE38A' : '#FF5A6A'}" stroke-width="7" stroke-linecap="round" transform="rotate(${c.closed ? 0 : -32} -22 0)" style="transition:transform .15s"/>
`;
        break;
      }
      case 'led': {
        const br = sim.leds[c.id] || 0, d = c.dir > 0 ? 1 : -1;
        body = lead(-55, -14) + lead(14, 55) +
          `<circle r="26" fill="url(#redglow)" opacity="${br}"/>
           <path d="M${-12 * d} -14 L${12 * d} 0 L${-12 * d} 14 Z" fill="${br > 0.1 ? '#FF4D4D' : '#8A2B2B'}" stroke="#fff" stroke-width="2"/>
           <line x1="${12 * d}" y1="-14" x2="${12 * d}" y2="14" stroke="#fff" stroke-width="4"/>`;
        break;
      }
      case 'resistor': body = lead(-55, -26) + lead(26, 55) + `<polyline points="-26,0 -20,-12 -10,12 0,-12 10,12 20,-12 26,0" fill="none" stroke="#F5D0A0" stroke-width="5" stroke-linejoin="round"/>`; break;
      case 'motor': {
        const I0 = o.I || 0, sp = Math.abs(I0) > 0.05 ? Math.max(0.15, 0.6 / (Math.abs(I0) / 0.35)) : 0;
        body = lead(-55, -22) + lead(22, 55) +
          `<circle r="22" fill="#5C6BC0" stroke="#fff" stroke-width="3"/>
           <g style="${sp ? `animation:spin ${sp}s linear infinite ${I0 < 0 ? 'reverse' : ''}` : ''};transform-origin:0 0">
           <path d="M0 0 L0 -18 Q8 -14 0 0 M0 0 L16 9 Q8 14 0 0 M0 0 L-16 9 Q-14 2 0 0" fill="#FFD23F" stroke="#B07A00" stroke-width="1.5"/></g>
           <circle r="4" fill="#fff"/>`;
        break;
      }
      case 'fuse': body = lead(-55, -24) + lead(24, 55) +
        `<rect x="-24" y="-11" width="48" height="22" rx="10" fill="rgba(220,240,255,.55)" stroke="#fff" stroke-width="2"/>
         ${c.blown ? '<path d="M-20 0 L-6 0 M6 0 L20 0" stroke="#333" stroke-width="3"/><text y="6" font-size="16" text-anchor="middle">💨</text>' : '<line x1="-20" y1="0" x2="20" y2="0" stroke="#C0C0C0" stroke-width="3"/>'}`; break;
    }
    // electrons (blue dots) flow opposite the conventional current
    let flow = '';
    const conducts = !(c.type === 'switch' && !c.closed) && !c.burnt && !c.blown;
    if (conducts && I > 0.02) {
      const dur = Math.max(0.12, Math.min(3, 0.55 / (I / 0.3)));
      flow = `<line x1="-55" y1="0" x2="55" y2="0" stroke="#8CF6FF" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 15" class="eflow${o.I > 0 ? ' rev' : ''}" style="--dur:${dur}s" opacity=".95"/>`;
    }
    return body + flow;
  }

  function render(sim) {
    let s = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#FFF7A8"/><stop offset=".5" stop-color="#FFD23F" stop-opacity=".6"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient>
      <radialGradient id="redglow"><stop offset="0" stop-color="#FF8080"/><stop offset="1" stop-color="#FF3030" stop-opacity="0"/></radialGradient></defs>`;
    const taken = new Set(comps.map(c => c.edge));
    const canPlace = !!tool || Object.values(counts).some(n => n > 0);
    for (const e of edges) {
      const [x, y, rot] = edgeMid(e);
      const free = !taken.has(e);
      s += `<g transform="translate(${x} ${y}) rotate(${rot})">`;
      if (free && e === hover) s += `<rect x="-48" y="-22" width="96" height="44" rx="16" fill="rgba(255,210,63,.25)" stroke="#FFD23F" stroke-width="3"/><line x1="-40" y1="0" x2="40" y2="0" stroke="#FFD23F" stroke-width="7" stroke-linecap="round"/>`;
      else if (free && canPlace) s += `<line x1="-40" y1="0" x2="40" y2="0" stroke="#BFF5E4" stroke-width="4" stroke-dasharray="6 8" opacity="${tool ? .75 : .28}" stroke-linecap="round"/>`;
      s += `</g>`;
    }
    for (const c of comps) {
      const [x, y, rot] = edgeMid(c.edge);
      s += `<g transform="translate(${x} ${y}) rotate(${rot})">${partSVG(c, sim)}</g>`;
      if (c.type === 'switch') {
        const lx = rot ? x + 34 : x, ly = rot ? y : y + 30;
        s += `<rect x="${lx - 21}" y="${ly - 10}" width="42" height="20" rx="7" fill="${c.closed ? '#4BE38A' : '#FF5A6A'}"/><text x="${lx}" y="${ly + 5}" font-size="13" font-weight="900" text-anchor="middle" fill="#0E0B2B">${c.closed ? 'ON' : 'OFF'}</text>`;
      }
    }
    if (mark) { const [x, y, rot] = edgeMid(mark); s += `<g transform="translate(${x} ${y}) rotate(${rot})"><rect class="markpulse" x="-52" y="-28" width="104" height="56" rx="20" fill="rgba(61,224,255,.18)" stroke="#3DE0FF" stroke-width="5"/></g>`; }
    for (let n = 0; n < cols * rows; n++) { const [x, y] = nodeXY(n); s += `<circle cx="${x}" cy="${y}" r="8" fill="#D8FFF1" stroke="#1E5F4E" stroke-width="3"/>`; }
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
        h('span.pe', PARTS[t].e), PARTS[t].n, PARTS[t].note ? h('span.small.muted', { style: { fontSize: '.62rem' } }, PARTS[t].note) : null,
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
    // status
    status.className = 'statusline';
    if (sim.short) { status.classList.add('warn'); status.textContent = '⚠️ Short circuit! Current is skipping the bulb and rushing back to the battery. It\'s getting HOT!'; if (!last?.short && !quiet) { sfx('buzz'); buzz([60, 40, 60]); } }
    else if (sim.justBurnt) { status.classList.add('warn'); status.textContent = comps.some(c => c.blown) ? '💨 The fuse melted! It cut the power before the wires overheated.' : '💥 Pop! Too much push burned out the bulb. Tap it for a new one.'; }
    else if (sim.anyLight || Object.values(sim.motors).some(i => Math.abs(i) > 0.05)) {
      status.classList.add('ok');
      status.textContent = sim.maxBulb > 0 && sim.maxBulb < 0.45 ? '🔅 It\'s on, but dim. The push is being shared.' : '✨ It works! Electrons are flowing around a full loop.';
      if (!last?.anyLight && sim.anyLight && !quiet) { sfx('light'); buzz(20); }
    } else if (comps.some(c => c.type === 'switch' && !c.closed)) { status.classList.add('info'); status.textContent = 'The switch is OFF, so the loop has a gap. Tap the switch to flip it.'; }
    else { status.classList.add('info'); status.textContent = comps.length ? 'No full loop yet. Electrons need a path out of the battery and back again.' : 'Easy way: tap a part, then tap a dashed spot between two dots. Or drag it onto the board.'; }
    last = sim;
    onChange && onChange(sim, api);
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
      if (c.type === 'switch') act(c.closed ? '⏻ Turn OFF' : '⏻ Turn ON', () => { c.closed = !c.closed; sfx('click'); ev('toggle', c); });
      if (c.type === 'battery' || c.type === 'led') act('🔄 Flip', () => { c.dir *= -1; sfx('click'); ev('flip', c); });
      if (c.burnt) act('💡 New bulb', () => { c.burnt = false; sfx('place'); });
      if (c.blown) act('🧨 New fuse', () => { c.blown = false; sfx('place'); });
    }
    if (!c.locked) act('🗑️ Remove', () => { comps = comps.filter(x => x !== c); if (counts[c.type] !== undefined && counts[c.type] !== Infinity) counts[c.type]++; else if (counts[c.type] === undefined && !sandbox) counts[c.type] = 1; sfx('whoosh'); ev('remove', c); });
    if (!menu.children.length) { menu = null; return; }
    act('✖', () => { });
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
      status.textContent = Object.values(counts).some(n => n > 0) ? '👇 Pick a part from the tray first (tap it), then tap a dashed spot.' : 'Nothing to add in this step. Tap a part that\'s already on the board.';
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
        d.ghost = h('div.dragghost', PARTS[d.type].e); document.body.appendChild(d.ghost);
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
          if (here && !here.locked) { b.highlight(at); b.setStatus('info', `💡 Something else is in the glowing spot. Tap it and choose Remove first.`); return; }
          if (b.counts[st.type] > 0) { b.selectTool(st.type); b.highlight(at); b.setStatus('info', `💡 Put the ${PN(st.type)} in the glowing spot. (It's already picked for you: just tap the spot.)`); return; }
          const stray = comps.find(c => c.type === st.type && !c.locked && !sol.some(x => x.type === st.type && x.at === c.edge));
          if (stray) { b.highlight(stray.edge); b.setStatus('info', `💡 This ${PN(st.type)} is in the wrong spot. Tap it, choose Remove, then tap Show me again.`); return; }
        } else if (st.remove) {
          if (!here) continue;
          b.highlight(at); b.setStatus('info', '💡 Tap the glowing wire and choose Remove.'); return;
        } else if (st.toggle) {
          if (here?.closed) continue;
          b.highlight(at); b.setStatus('info', '💡 Tap the glowing switch to turn it ON.'); return;
        }
      }
      const extra = b.comps.find(c => !c.locked && !sol.some(x => (x.at || x.toggle) === c.edge));
      if (extra) { b.highlight(extra.edge); b.setStatus('info', '💡 This part isn\'t needed. Tap it and choose Remove.'); return; }
      b.setStatus('info', '💡 Almost there! Check that every part is in its glowing spot.');
    }
    function complete(skipped) {
      if (finished) return;
      finished = true;
      help.finish();
      b.highlight(null); b.closeMenu();
      if (skipped) b.lock();
      if (!skipped) { sfx('win'); buzz([20, 30, 20]); }
      b.setStatus(skipped ? 'info' : 'ok', (skipped ? '⏭️ Skipped. ' : '') + (t.win || '🎉 Nailed it!'));
      nextButton(area, i + 1 < tasks.length ? 'Next →' : 'Next: the quiz! →', () => { i++; if (i < tasks.length) start(); else done({ ok: true }); });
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
