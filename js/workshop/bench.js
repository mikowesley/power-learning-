// The Workshop workbench: parts bin + tap-to-place board + POWER ON + multimeter.
// Phone first: tap a part in the bin, then tap a dashed spot between two dots.
import { h, toast } from '../core/ui.js';
import { sfx, buzz } from '../core/fx.js';
import { solve, partResistance, conducts } from './engine.js';
import { PARTS, money } from './parts.js';

const SP = 120, PAD = 48;
const fmtV = v => (Math.abs(v) < 0.005 ? '0.00' : (Math.round(v * 100) / 100).toFixed(2));
export const fmtA = a => Math.abs(a) < 1 ? `${Math.round(Math.abs(a) * 1000)} mA` : `${(Math.round(Math.abs(a) * 100) / 100).toFixed(2)} A`;

export function edgeEnds(id, cols) {
  const [k, r, c] = id.split(':'); const a = +r * cols + +c;
  return k === 'h' ? [a, a + 1] : [a, a + cols];
}
function allEdges(cols, rows) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) out.push(`h:${r}:${c}`);
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) out.push(`v:${r}:${c}`);
  return out;
}

export function createBench(opts) {
  const { cols = 3, rows = 2, bin = {}, preset = [], meter = true, repair = false } = opts;
  let uid = 0;
  const mk = (p) => {
    const P = PARTS[p.part];
    return { id: 'p' + (uid++), part: p.part, type: P.type, edge: p.at, dir: p.dir ?? 1, closed: p.closed ?? false, pressed: p.pressed ?? false, locked: !!p.locked, fault: p.fault || null, burnt: !!p.burnt, blown: false };
  };
  let comps = preset.map(mk);
  const counts = { ...bin };
  let tool = null, power = false, last = null, menu = null, mark = null;
  let meterOn = false, mode = 'V', probes = [], reading = null, measured = null;
  const edges = allEdges(cols, rows);
  const W = (cols - 1) * SP + PAD * 2, H = (rows - 1) * SP + PAD * 2;
  const nodeXY = n => [PAD + (n % cols) * SP, PAD + Math.floor(n / cols) * SP];
  const edgeMid = e => { const [a, b] = edgeEnds(e, cols); const A = nodeXY(a), B = nodeXY(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, e[0] === 'v' ? 90 : 0]; };

  // ---------- DOM ----------
  const wrap = h('div.bench');
  const tools = h('div.benchtools');
  const meterBtn = h('button.chip.meterbtn', { 'aria-label': 'Multimeter' }, '🔍 Multimeter');
  const costEl = h('span.pill', '');
  tools.append(meterBtn, costEl);
  const board = h('div.board.benchboard');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  board.appendChild(svg);
  const meterPanel = h('div.meterpanel.hidden');
  const status = h('div.statusline.info', 'Tap a part in the bin, then tap a dashed spot on the board.');
  const powerBtn = h('button.btn.powerbtn', '⚡ POWER ON');
  const binEl = h('div.tray.bin');
  wrap.append(tools, board, meterPanel, status, powerBtn, binEl);
  if (!meter) meterBtn.classList.add('hidden');

  // ---------- netlist + sim ----------
  function netlist(list = comps) {
    return list.map(c => {
      const P = PARTS[c.part]; const [a, b] = edgeEnds(c.edge, cols);
      return { ...P, id: c.id, a, b, dir: c.dir, closed: c.closed, pressed: c.pressed, fault: c.fault, burnt: c.burnt, blown: c.blown };
    });
  }
  const simulate = (list = comps) => solve(cols * rows, netlist(list));

  // ---------- drawing ----------
  function partSVG(c, o) {
    const P = PARTS[c.part];
    const lead = (x1, x2) => `<line x1="${x1}" y1="0" x2="${x2}" y2="0" stroke="#E8833A" stroke-width="7" stroke-linecap="round"/>`;
    const vert = c.edge[0] === 'v';
    const txt = (x, y, s, size, fill, weight = 900) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="middle" fill="${fill}" ${vert ? `transform="rotate(-90 ${x} ${y - size / 3})"` : ''}>${s}</text>`;
    const light = power && o ? o.light : 0;
    let s = '';
    switch (c.type) {
      case 'wire': s = `<line x1="-60" y1="0" x2="60" y2="0" stroke="#E8833A" stroke-width="8" stroke-linecap="round"/><line x1="-54" y1="-2" x2="54" y2="-2" stroke="#FFC08A" stroke-width="2" opacity=".7"/>`; break;
      case 'battery': {
        const pr = c.dir > 0;
        if (P.cell === 'lemon') s = lead(-60, -30) + lead(30, 60) + `<ellipse rx="34" ry="24" fill="#FFE14D" stroke="#C9A400" stroke-width="3"/><rect x="${pr ? 18 : -24}" y="-18" width="6" height="36" fill="#B87333"/><rect x="${pr ? -24 : 18}" y="-18" width="6" height="36" fill="#9CA3AF"/>` + txt(pr ? 30 : -30, -18, '+', 15, '#fff') + txt(0, 6, '0.9V', 12, '#5A4500');
        else if (P.cell === 'solar') s = lead(-60, -30) + lead(30, 60) + `<rect x="-30" y="-24" width="60" height="48" rx="4" fill="#1E3A8A" stroke="#93C5FD" stroke-width="2"/><path d="M-30 -8 H30 M-30 8 H30 M-10 -24 V24 M10 -24 V24" stroke="#60A5FA" stroke-width="1.5"/>` + txt(pr ? 22 : -22, -28, '+', 15, '#fff') + txt(0, 5, '0.5V', 11, '#DBEAFE');
        else if (P.cell === 'coin') s = lead(-60, -26) + lead(26, 60) + `<circle r="25" fill="#D6DCE4" stroke="#8A94A3" stroke-width="3"/><circle r="18" fill="none" stroke="#AEB6C2" stroke-width="2"/>` + txt(0, 6, '3V', 13, '#3A4250') + txt(pr ? 34 : -34, -14, '+', 15, '#fff');
        else if (P.plug) s = lead(-60, -30) + lead(30, 60) + `<rect x="-32" y="-20" width="64" height="40" rx="8" fill="#26262E" stroke="#555" stroke-width="3"/>` + txt(0, 6, P.V + 'V', 15, '#FFD23F') + txt(pr ? 22 : -22, 6, '+', 14, '#fff') + txt(pr ? -22 : 22, 6, '−', 14, '#fff');
        else s = lead(-60, -32) + lead(32, 60) + `<rect x="-34" y="-18" width="68" height="36" rx="8" fill="#1FA35C" stroke="#0B5C30" stroke-width="3"/><rect x="${pr ? 20 : -34}" y="-18" width="14" height="36" rx="4" fill="#2B2B2B"/><rect x="${pr ? 34 : -40}" y="-7" width="6" height="14" rx="2" fill="#ccc"/>`
          + txt(pr ? 27 : -27, 7, '+', 16, '#fff') + txt(pr ? -22 : 22, 7, '−', 16, '#fff') + txt(pr ? -2 : 2, 6, P.V + 'V', 12, '#E5FFF0');
        if (power && last?.el[c.id] && Math.abs(last.el[c.id].I) > (P.maxI || 2)) s += smoke(0, -28);
        break;
      }
      case 'led': {
        const d = c.dir > 0 ? 1 : -1, glow = c.burnt ? 0 : Math.min(1, light);
        s = lead(-60, -15) + lead(15, 60)
          + (glow > 0.008 ? `<circle r="${22 + glow * 20}" fill="url(#rglow)" opacity="${Math.max(0.25, glow)}"/>` : '')
          + `<path d="M${-13 * d} -15 L${13 * d} 0 L${-13 * d} 15 Z" fill="${c.burnt ? '#3A2222' : glow > 0.008 ? '#FF4D4D' : '#8A2B2B'}" stroke="#fff" stroke-width="2"/><line x1="${13 * d}" y1="-15" x2="${13 * d}" y2="15" stroke="#fff" stroke-width="4"/>`
          + (c.burnt ? `<text y="6" font-size="16" text-anchor="middle">💥</text>` + smoke(0, -24) : '');
        break;
      }
      case 'resistor': s = lead(-60, -28) + lead(28, 60) + `<rect x="-28" y="-11" width="56" height="22" rx="10" fill="#E9D3A8" stroke="#8A6A3A" stroke-width="2"/><rect x="-16" y="-11" width="5" height="22" fill="${P.R === 330 ? '#FF8C00' : P.R === 33 ? '#FF8C00' : '#8B4513'}"/><rect x="-6" y="-11" width="5" height="22" fill="${P.R === 10000 ? '#000' : '#FF8C00'}"/><rect x="4" y="-11" width="5" height="22" fill="${P.R === 33 ? '#000' : P.R === 330 ? '#8B4513' : '#FF8C00'}"/>` + txt(0, -16, P.short, 12, '#fff'); break;
      case 'button': s = lead(-60, -20) + lead(20, 60) + `<rect x="-20" y="-14" width="40" height="28" rx="6" fill="#333" stroke="#111" stroke-width="2"/><circle r="${c.pressed ? 9 : 11}" fill="${c.pressed ? '#4BE38A' : '#E0473A'}" stroke="#fff" stroke-width="2"/>`; break;
      case 'motor': {
        const I = power && o ? o.spin || 0 : 0, on = Math.abs(I) > 0.05;
        const dur = Math.max(0.08, 0.12 / Math.max(0.05, Math.abs(I)));
        s = lead(-60, -24) + lead(24, 60)
          + `<g class="fanspin${on ? ' on' : ''}" style="animation-duration:${dur}s;animation-direction:${I < 0 ? 'reverse' : 'normal'}">${[0, 120, 240].map(a => `<ellipse cx="0" cy="-17" rx="8" ry="17" fill="#7FD8FF" opacity=".85" transform="rotate(${a})"/>`).join('')}</g>`
          + `<circle r="11" fill="#6B7280" stroke="#fff" stroke-width="3"/>` + txt(0, 5, 'M', 12, '#fff')
          + (on ? txt(0, -40, I > 0 ? '↻' : '↺', 22, '#7FD8FF') : '');
        break;
      }
      case 'coil': {
        const clips = power && o ? Math.min(18, Math.floor((o.field || 0) / 6)) : 0;
        s = lead(-60, -40) + lead(40, 60) + `<rect x="-44" y="-6" width="84" height="12" rx="3" fill="#9CA3AF"/><path d="M40 -6 L52 0 L40 6 Z" fill="#9CA3AF"/>`
          + [-32, -22, -12, -2, 8, 18, 28].map(x => `<ellipse cx="${x}" cy="0" rx="5" ry="13" fill="none" stroke="#C8752E" stroke-width="4"/>`).join('')
          + (clips ? `<ellipse rx="56" ry="26" fill="none" stroke="#7FD8FF" stroke-width="2" stroke-dasharray="5 6" opacity=".8"/>` + Array.from({ length: clips }, (_, i) => `<rect x="${-36 + (i % 9) * 9}" y="${16 + Math.floor(i / 9) * 14}" width="6" height="12" rx="3" fill="none" stroke="#E5E7EB" stroke-width="2"/>`).join('') : '');
        break;
      }
      case 'switch': s = lead(-60, -22) + lead(22, 60) + `<circle cx="-22" cy="0" r="7" fill="#ddd" stroke="#333" stroke-width="2"/><circle cx="22" cy="0" r="7" fill="#ddd" stroke="#333" stroke-width="2"/><line x1="-22" y1="0" x2="24" y2="0" stroke="${c.closed ? '#4BE38A' : '#FF5A6A'}" stroke-width="7" stroke-linecap="round" transform="rotate(${c.closed ? 0 : -32} -22 0)"/>`; break;
      case 'bulb': {
        const led = P.isLed;
        const glow = c.burnt ? 0 : Math.min(1, light);
        s = lead(-60, -20) + lead(20, 60)
          + (glow > 0.03 ? `<circle r="${30 + glow * 26}" fill="url(#${led ? 'wglow' : 'glow'})" opacity="${glow}"/>` : '')
          + (led ? `<rect x="-17" y="-17" width="34" height="34" rx="10" fill="${c.burnt ? '#444' : glow > 0.05 ? '#F4FBFF' : '#C9D6E8'}" stroke="#fff" stroke-width="3"/><circle r="7" fill="${glow > 0.05 ? '#FFFDE8' : '#9AA9BF'}"/>`
            : `<circle r="20" fill="${c.burnt ? '#444' : glow > 0.05 ? '#FFF6B0' : '#DDE3F0'}" stroke="#fff" stroke-width="3"/><path d="M-11 0 L-6 -7 L-1 7 L4 -7 L9 7 L12 0" stroke="${glow > 0.05 ? '#FF8C00' : '#777'}" stroke-width="2.5" fill="none"/>`)
          + (c.burnt ? `<text y="7" font-size="20" text-anchor="middle">💥</text>` + smoke(0, -26) : '');
        break;
      }
    }
    // moving dots = current (electrons drift the other way from conventional current)
    if (power && o && conducts({ ...c, ...PARTS[c.part], type: c.type }) && Math.abs(o.I) > 0.003) {
      const dur = Math.max(0.12, Math.min(3, 0.55 / (Math.abs(o.I) / 0.3)));
      s += `<line x1="-60" y1="0" x2="60" y2="0" stroke="#8CF6FF" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 15" class="eflow${o.I > 0 ? ' rev' : ''}" style="--dur:${dur}s"/>`;
    }
    return s;
  }
  const smoke = (x, y) => `<g class="smoke"><circle cx="${x}" cy="${y}" r="10" fill="#cfcfcf" opacity=".75"/><circle cx="${x + 9}" cy="${y - 9}" r="8" fill="#e5e5e5" opacity=".6"/></g>`;

  function render() {
    const sim = power ? last : null;
    let s = `<defs><radialGradient id="glow"><stop offset="0" stop-color="#FFF7A8"/><stop offset=".5" stop-color="#FFD23F" stop-opacity=".6"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient>
      <radialGradient id="rglow"><stop offset="0" stop-color="#FF9090"/><stop offset="1" stop-color="#FF3030" stop-opacity="0"/></radialGradient>
      <radialGradient id="wglow"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#CFF4FF" stop-opacity=".6"/><stop offset="1" stop-color="#CFF4FF" stop-opacity="0"/></radialGradient></defs>`;
    const taken = new Set(comps.map(c => c.edge));
    const canPlace = !!tool || Object.values(counts).some(n => n > 0);
    for (const e of edges) {
      if (taken.has(e) || !canPlace) continue;
      const [x, y, rot] = edgeMid(e);
      s += `<g transform="translate(${x} ${y}) rotate(${rot})"><line x1="-44" y1="0" x2="44" y2="0" stroke="#BFF5E4" stroke-width="4" stroke-dasharray="6 8" opacity="${tool ? .8 : .3}" stroke-linecap="round"/></g>`;
    }
    for (const c of comps) {
      const [x, y, rot] = edgeMid(c.edge);
      s += `<g transform="translate(${x} ${y}) rotate(${rot})">${partSVG(c, sim?.el[c.id])}</g>`;
      if (c.type === 'button') { const lx = rot ? x + 40 : x, ly = rot ? y : y + 32; s += `<rect x="${lx - 30}" y="${ly - 11}" width="60" height="22" rx="8" fill="${c.pressed ? '#4BE38A' : '#FF5A6A'}"/><text x="${lx}" y="${ly + 5}" font-size="12" font-weight="900" text-anchor="middle" fill="#0E0B2B">${c.pressed ? 'PRESSED' : 'UP'}</text>`; }
      if (c.type === 'switch') { const lx = rot ? x + 36 : x, ly = rot ? y : y + 32; s += `<rect x="${lx - 22}" y="${ly - 11}" width="44" height="22" rx="8" fill="${c.closed ? '#4BE38A' : '#FF5A6A'}"/><text x="${lx}" y="${ly + 5}" font-size="13" font-weight="900" text-anchor="middle" fill="#0E0B2B">${c.closed ? 'ON' : 'OFF'}</text>`; }
    }
    if (mark?.edge) { const [x, y, rot] = edgeMid(mark.edge); s += `<g transform="translate(${x} ${y}) rotate(${rot})"><rect class="markpulse" x="-56" y="-30" width="112" height="60" rx="22" fill="rgba(61,224,255,.18)" stroke="#3DE0FF" stroke-width="5"/></g>`; }
    if (meterOn && mode !== 'V' && measured) { const [x, y, rot] = edgeMid(measured); s += `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-56" y="-30" width="112" height="60" rx="22" fill="none" stroke="#FFD23F" stroke-width="4" stroke-dasharray="8 6"/></g>`; }
    for (let n = 0; n < cols * rows; n++) {
      const [x, y] = nodeXY(n);
      const pi = probes.indexOf(n);
      const mk2 = mark?.nodes?.includes(n);
      s += `<circle cx="${x}" cy="${y}" r="${meterOn && mode === 'V' ? 12 : 8}" fill="${pi === 0 ? '#FF4D5E' : pi === 1 ? '#222' : '#D8FFF1'}" stroke="${mk2 ? '#3DE0FF' : '#1E5F4E'}" stroke-width="${mk2 ? 6 : 3}" ${mk2 ? 'class="markpulse"' : ''}/>`;
      if (pi >= 0) s += `<text x="${x}" y="${y - 18}" font-size="13" font-weight="900" text-anchor="middle" fill="${pi === 0 ? '#FF8C95' : '#fff'}">${pi === 0 ? 'red' : 'black'}</text>`;
    }
    for (const e of edges) { const [x, y, rot] = edgeMid(e); s += `<rect data-edge="${e}" x="-48" y="-32" width="96" height="64" fill="transparent" transform="translate(${x} ${y}) rotate(${rot})"/>`; }
    if (meterOn && mode === 'V') for (let n = 0; n < cols * rows; n++) { const [x, y] = nodeXY(n); s += `<circle data-node="${n}" cx="${x}" cy="${y}" r="34" fill="transparent"/>`; }
    svg.innerHTML = s;
    const total = cost();
    costEl.textContent = `🧾 ${money(total)}${opts.budget ? ' / ' + money(opts.budget) : ''}`;
    costEl.classList.toggle('p', !!opts.budget && total > opts.budget);
  }

  function renderBin() {
    binEl.innerHTML = '';
    const ids = Object.keys(counts);
    for (const id of ids) {
      const P = PARTS[id], n = counts[id];
      binEl.appendChild(h('button.part.binpart' + (tool === id ? '.sel' : '') + (n === 0 ? '.empty' : ''), { 'data-part': id, 'aria-label': P.n },
        h('span.pe', P.e), h('span.bn', P.short), h('span.bc', money(P.cost)), n !== Infinity ? h('span.cnt', String(n)) : null));
    }
    if (!ids.length) binEl.appendChild(h('div.small.muted', { style: { padding: '8px' } }, 'No spare parts in this build. Tap parts on the board to work with them.'));
  }

  function renderMeter() {
    meterPanel.classList.toggle('hidden', !meterOn);
    meterBtn.classList.toggle('on', meterOn);
    if (!meterOn) return;
    const tip = { V: 'Volts: tap two dots. Red probe first, then black.', A: 'Amps: tap a part to see the current through it.', Ω: 'Ohms: turn POWER OFF, then tap a part.' }[mode];
    meterPanel.innerHTML = '';
    meterPanel.append(
      h('div.meterbody',
        h('div.lcd', h('div.lcdval', reading ? reading.text : '- - -'), h('div.lcdunit', reading?.unit || (mode === 'Ω' ? 'OHMS' : mode === 'A' ? 'AMPS' : 'VOLTS'))),
        h('div.meterdial', ['V', 'A', 'Ω'].map(m => h('button.dialbtn' + (mode === m ? '.on' : ''), { 'aria-label': 'Meter mode ' + m, onclick: () => { mode = m; probes = []; reading = null; measured = null; sfx('click'); renderMeter(); render(); } }, m)))),
      h('div.small.meterhint', reading?.note || tip));
  }

  function setStatus(cls, text) { status.className = 'statusline ' + cls; status.textContent = text; }
  function cost() { return comps.filter(c => !c.free).reduce((s, c) => s + (c.preset ? 0 : PARTS[c.part].cost), 0) + extraCost; }
  let extraCost = 0;
  comps.forEach(c => c.preset = true);

  function describe(sim) {
    if (sim.short) return ['warn', '💨 Pfft! Short circuit: the current skipped the load and raced straight back. The battery is getting hot!'];
    if (sim.burnNow) return ['warn', comps.some(c => c.burnt && c.type === 'led') ? '💥 Pop! Too much current for the LED. It burned out. LEDs need a resistor to limit the current.' : '💥 Pop! That was too much push for that bulb. It burned out.'];
    const mot = comps.find(c => c.type === 'motor' && Math.abs(sim.el[c.id]?.spin || 0) > 0.05);
    if (mot) return ['ok', `🌀 It spins ${sim.el[mot.id].spin > 0 ? 'clockwise ↻' : 'counterclockwise ↺'}! Current through the motor's coil pushes against its magnets.`];
    const coil = comps.find(c => c.type === 'coil' && (sim.el[c.id]?.field || 0) > 6);
    if (coil) return ['ok', `🧲 The nail is a magnet now! It's holding ${Math.min(18, Math.floor(sim.el[coil.id].field / 6))} paperclips.`];
    if (sim.maxLight >= 0.45) return ['ok', '✨ It works! See the dots? That\'s current flowing around the loop.'];
    if (sim.maxLight > 0.03) return ['info', '🔅 It glows... barely. Something is sharing or blocking the push.'];
    if (sim.maxLight > 0.008) return ['info', '🕯️ A faint glow! You\'d see it in a dark room, but the push is weak.'];
    if (comps.some(c => c.type === 'switch' && !c.closed)) return ['info', '😴 Nothing yet. A switch is OFF, so the loop has a gap.'];
    if (comps.some(c => c.type === 'button' && !c.pressed)) return ['info', '😴 Nothing yet. The button is UP. Tap it to press it down.'];
    const backLed = comps.find(c => c.type === 'led' && !c.burnt && (sim.el[c.id]?.Vd || 0) * (c.dir > 0 ? 1 : -1) < -1);
    if (backLed) return ['info', '🔁 The LED is backwards! LEDs only let current flow one way. Tap it and choose Flip.'];
    return ['info', '🦗 Nothing happens... Electricity needs a full loop from + all the way back to −.'];
  }

  function powerUp(on, quiet) {
    power = on;
    powerBtn.textContent = power ? '⏻ POWER OFF' : '⚡ POWER ON';
    powerBtn.classList.toggle('on', power);
    if (!power) { last = null; render(); if (!quiet) { sfx('click'); setStatus('info', 'Power is off. Change parts, then press POWER ON.'); } opts.onPower?.(null, api); return; }
    let sim = simulate();
    let burnNow = false;
    if (sim.burn.length || sim.blow.length) {
      comps.forEach(c => { if (sim.burn.includes(c.id)) c.burnt = true; if (sim.blow.includes(c.id)) c.blown = true; });
      burnNow = true; sim = simulate();
    }
    sim.burnNow = burnNow;
    last = sim;
    render();
    if (!quiet) {
      if (burnNow) { sfx('pop'); buzz([30, 40, 30]); }
      else if (sim.short) { sfx('buzz'); buzz([60, 40, 60]); }
      else if (sim.maxLight > 0.45) { sfx('light'); buzz(20); }
      else sfx('tap');
    }
    const [cls, text] = describe(sim);
    setStatus(cls, text);
    opts.onPower?.(sim, api);
  }

  function edited(kind, c) {
    mark = null;
    if (power) { powerUp(false, true); toast('⏻ Power turned off while you change parts. Safety first!'); }
    if (meterOn) { reading = null; probes = []; measured = null; renderMeter(); }
    opts.onEdit?.(kind, c, api);
  }

  // ---------- meter ----------
  function measureNodes(n1, n2) {
    const cell = comps.find(c => c.type === 'battery' && !c.fault && (([a, b]) => (a === n1 && b === n2) || (a === n2 && b === n1))(edgeEnds(c.edge, cols)));
    if (!power && cell) {
      // a battery always has its push, even when the circuit is switched off
      const [a] = edgeEnds(cell.edge, cols); const plusAt = cell.dir > 0 ? edgeEnds(cell.edge, cols)[1] : a;
      const v = (n1 === plusAt ? 1 : -1) * PARTS[cell.part].V;
      reading = { text: (v < 0 ? '−' : '') + fmtV(Math.abs(v)), value: v, note: v < 0 ? `${fmtV(-v)} V. The minus sign means your probes are swapped (red goes on +). Totally fine!` : `${fmtV(v)} volts. A battery always has its push, even when nothing is switched on.` };
    } else if (!power) { reading = { text: '0.00', note: 'Power is OFF, so there\'s no push to measure. Press POWER ON first.' }; }
    else {
      const v = last.V[n1] - last.V[n2];
      reading = { text: (v < -0.005 ? '−' : '') + fmtV(Math.abs(v)), note: v < -0.005 ? `${fmtV(-v)} V. The minus sign means your red and black probes are swapped. Totally fine!` : `${fmtV(v)} volts between the red and black probes.`, value: v };
    }
    sfx('click');
    opts.onMeter?.({ mode: 'V', nodes: [n1, n2], value: reading.value ?? 0, powered: power }, api);
  }
  function measurePart(c) {
    measured = c.edge;
    const P = PARTS[c.part];
    let value = null;
    if (mode === 'A') {
      if (!power) reading = { text: '0', note: 'Power is OFF, so no current flows. Press POWER ON first.' };
      else { const I = Math.abs(last.el[c.id]?.I || 0); value = I; reading = { text: I < 1 ? String(Math.round(I * 1000)) : (Math.round(I * 100) / 100).toFixed(2), unit: I < 1 ? 'MILLIAMPS' : 'AMPS', note: `${fmtA(I)} flowing through the ${P.short.toLowerCase()}.` }; }
    } else if (mode === 'Ω') {
      if (power) reading = { text: 'Err', note: '⚠️ Turn POWER OFF first. Measuring ohms on a live circuit gives wrong readings and can damage a real meter.' };
      else {
        const R = partResistance({ ...P, ...c, type: c.type });
        if (R === null) reading = { text: '- - -', note: 'Don\'t measure a battery in ohms mode. Use V mode to check its volts instead.' };
        else if (R === Infinity) { value = Infinity; reading = { text: 'OL', note: `OL means "open loop": no path through the ${P.short.toLowerCase()}. Something inside is broken (or it's switched off).` }; }
        else { value = R; reading = { text: R < 0.1 ? '0.0' : String(Math.round(R * 10) / 10), note: R < 0.1 ? `About 0 ohms: a clear path through the ${P.short.toLowerCase()}.` : `${Math.round(R * 10) / 10} ohms of resistance in the ${P.short.toLowerCase()}.` }; }
      }
    }
    sfx('click');
    renderMeter(); render();
    opts.onMeter?.({ mode, part: c, value, powered: power }, api);
  }

  // ---------- menus ----------
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }
  function openMenu(c, x, y) {
    closeMenu();
    const r = board.getBoundingClientRect();
    menu = h('div.popmenu', { style: { left: (x - r.left) + 'px', top: (y - r.top) + 'px' } });
    const P = PARTS[c.part];
    const act = (label, fn) => menu.appendChild(h('button', { onclick: e => { e.stopPropagation(); closeMenu(); fn(); render(); renderBin(); } }, label));
    if (c.type === 'battery' || c.type === 'led') act('🔄 Flip', () => { c.dir *= -1; sfx('click'); edited('flip', c); });
    if (c.burnt) act(`${c.type === 'led' ? '🔴 New LED' : '💡 New bulb'} (${money(P.cost)})`, () => { c.burnt = false; extraCost += P.cost; sfx('place'); edited('replace', c); });
    if (repair && c.locked && !c.burnt) act(`🔧 Replace (${money(P.cost)})`, () => { const fixed = !!c.fault; c.fault = null; extraCost += P.cost; sfx('place'); edited('replace', c); opts.onReplace?.(c, fixed, api); });
    if (!c.locked) act('🗑️ Remove', () => { comps = comps.filter(x => x !== c); if (counts[c.part] !== undefined && counts[c.part] !== Infinity) counts[c.part]++; sfx('whoosh'); edited('remove', c); });
    if (!menu.children.length) { menu = null; return; }
    act('✖', () => { });
    board.appendChild(menu);
  }

  // ---------- taps ----------
  function tapBoard(e) {
    const nodeEl = e.target.closest?.('[data-node]');
    if (meterOn && mode === 'V') {
      const n = nodeEl ? +nodeEl.dataset.node : nearestNode(e.clientX, e.clientY);
      if (n == null) return;
      if (probes.length >= 2) probes = [];
      if (probes[0] === n) return;
      probes.push(n);
      if (probes.length === 2) measureNodes(probes[0], probes[1]);
      else { reading = null; sfx('tap'); }
      renderMeter(); render();
      return;
    }
    const edge = e.target.closest?.('[data-edge]')?.dataset.edge || nearestEdge(e.clientX, e.clientY);
    if (!edge) { closeMenu(); return; }
    const c = comps.find(x => x.edge === edge);
    if (meterOn && c) { measurePart(c); return; }
    if (meterOn && !c) { setStatus('info', mode === 'Ω' ? 'Tap a part to measure its ohms.' : 'Tap a part to measure its current.'); return; }
    if (c) {
      if (c.type === 'switch' || c.type === 'button') {
        if (c.type === 'button') c.pressed = !c.pressed; else c.closed = !c.closed; sfx('click'); buzz(10); closeMenu();
        if (power) powerUp(true, true); else render();
        opts.onToggle?.(c, api);
        if (!c.locked || repair) { openMenu(c, e.clientX, e.clientY); const mine = menu; setTimeout(() => { if (menu === mine) closeMenu(); }, 2500); }
        return;
      }
      openMenu(c, e.clientX, e.clientY); return;
    }
    closeMenu();
    if (tool) place(tool, edge);
    else { setStatus('info', Object.values(counts).some(n => n > 0) ? '👇 Pick a part from the bin first (tap it), then tap a dashed spot.' : 'Nothing to add here. Tap a part that\'s on the board.'); sfx('tap'); opts.onMiss?.('emptytap', api); }
  }
  function toSvg(x, y) { const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const m = svg.getScreenCTM(); return m ? pt.matrixTransform(m.inverse()) : null; }
  function nearestEdge(x, y) { const p = toSvg(x, y); if (!p) return null; let best = null, bd = SP * 0.45; for (const e of edges) { const [ex, ey] = edgeMid(e); const d = Math.hypot(ex - p.x, ey - p.y); if (d < bd) { bd = d; best = e; } } return best; }
  function nearestNode(x, y) { const p = toSvg(x, y); if (!p) return null; let best = null, bd = SP * 0.4; for (let n = 0; n < cols * rows; n++) { const [nx, ny] = nodeXY(n); const d = Math.hypot(nx - p.x, ny - p.y); if (d < bd) { bd = d; best = n; } } return best; }

  function place(id, edge) {
    if (comps.some(c => c.edge === edge)) return false;
    if (!(counts[id] > 0)) return false;
    const c = mk({ part: id, at: edge }); c.preset = false;
    comps.push(c);
    if (counts[id] !== Infinity) counts[id]--;
    if (counts[id] === 0) tool = null;
    sfx('place'); buzz(8);
    renderBin(); edited('place', c); render();
    return true;
  }

  // board taps fire on release so quick taps always count
  let down = null, lastTap = 0;
  svg.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId }; });
  svg.addEventListener('pointerup', e => { const d = down; down = null; if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return; lastTap = Date.now(); tapBoard(e); });
  svg.addEventListener('click', e => { if (Date.now() - lastTap < 800) return; tapBoard(e); });
  binEl.addEventListener('click', e => {
    const b = e.target.closest('.binpart'); if (!b) return;
    const id = b.dataset.part;
    if (meterOn) { meterOn = false; renderMeter(); }
    tool = tool === id ? null : (counts[id] > 0 ? id : null);
    sfx('tap'); renderBin(); render();
    if (tool) setStatus('info', `Now tap a dashed spot on the board to place the ${PARTS[tool].short.toLowerCase()}.`);
    else if (!(counts[id] > 0)) setStatus('info', `No more ${PARTS[id].short.toLowerCase()} left in the bin.`);
  });
  meterBtn.onclick = () => { meterOn = !meterOn; tool = null; probes = []; reading = null; measured = null; sfx('click'); renderBin(); renderMeter(); render(); if (meterOn) setStatus('info', 'Multimeter ready. Pick V, A or Ω on the dial.'); };
  powerBtn.onclick = () => { closeMenu(); if (tool) { tool = null; renderBin(); } powerUp(!power); };

  const api = {
    el: wrap,
    get comps() { return comps; },
    get power() { return power; },
    get sim() { return last; },
    get counts() { return counts; },
    get meterOn() { return meterOn; },
    simulate, setStatus, closeMenu,
    cost,
    addCost: v => { extraCost += v; render(); },
    setPower: (on, quiet) => powerUp(on, quiet),
    openMeter: (m) => { meterOn = true; if (m) mode = m; probes = []; reading = null; tool = null; renderBin(); renderMeter(); render(); },
    highlight: m => { mark = m; render(); },
    selectTool: id => { if (counts[id] > 0) { tool = id; meterOn = false; renderMeter(); renderBin(); render(); } },
    clear: () => { comps = comps.filter(c => { if (c.locked) return true; if (counts[c.part] !== undefined && counts[c.part] !== Infinity) counts[c.part]++; return false; }); if (power) powerUp(false, true); renderBin(); render(); },
    lock: () => { comps.forEach(c => c.locked = true); tool = null; Object.keys(counts).forEach(k => counts[k] = 0); renderBin(); render(); },
    powerButton: powerBtn,
    meterButton: meterBtn,
  };
  renderBin(); renderMeter(); render();
  return api;
}
