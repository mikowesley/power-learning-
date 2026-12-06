// Holiday light string builder: 10 sockets wired in series or in parallel, powered by a 12 V adapter.
import { h, toast } from '../core/ui.js';
import { sfx, buzz } from '../core/fx.js';
import { solve } from '../core/circuit-engine.js';
import { PARTS, money } from './parts.js';

export function createString({ layout = 'series', n = 10, bin = {}, onPower, onMeter, onEdit }) {
  const sockets = Array(n).fill(null); // { part, burnt }
  const counts = { ...bin };
  let tool = Object.keys(counts)[0] || null, power = false, last = null, meterOn = false, reading = null, extra = 0;
  const W = 340, H = 250;
  const pos = i => { const row = Math.floor(i / 5), col = i % 5; return [50 + col * 60, 70 + row * 110]; };
  const wrap = h('div.bench');
  const tools = h('div.benchtools');
  const meterBtn = h('button.chip.meterbtn', '🔍 Multimeter');
  const costEl = h('span.pill', '');
  tools.append(meterBtn, costEl);
  const board = h('div.board.benchboard', { style: { background: 'linear-gradient(160deg,#173D2F,#0F2A21)' } });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  board.appendChild(svg);
  const meterPanel = h('div.meterpanel.hidden');
  const status = h('div.statusline.info', 'Pick a bulb type below, then tap the empty sockets. Or tap "Fill the rest".');
  const fill = h('button.btn.ghost.small', { style: { width: '100%' } }, '✨ Fill the rest with this bulb');
  const powerBtn = h('button.btn.powerbtn', '⚡ POWER ON');
  const binEl = h('div.tray.bin');
  wrap.append(tools, board, meterPanel, status, fill, powerBtn, binEl);

  function netlist() {
    const els = [{ ...PARTS.adapter12, id: 'src', type: 'battery', a: 0, b: 1, dir: 1 }];
    sockets.forEach((s, i) => {
      if (!s || s.burnt) return;
      const P = PARTS[s.part];
      if (layout === 'series') els.push({ ...P, id: 's' + i, a: i === 0 ? 1 : i + 1, b: i === n - 1 ? 0 : i + 2 });
      else els.push({ ...P, id: 's' + i, a: 1, b: 0 });
    });
    return els;
  }
  const nodes = () => layout === 'series' ? n + 1 : 2;
  // volts across socket i (empty sockets too) for the meter
  function socketVolts(i) {
    if (!power || !last) return 0;
    if (layout === 'parallel') return last.V[1] - last.V[0];
    const a = i === 0 ? 1 : i + 1, b = i === n - 1 ? 0 : i + 2;
    return last.V[a] - last.V[b];
  }

  function render() {
    let s = `<defs><radialGradient id="sglow"><stop offset="0" stop-color="#FFF7A8"/><stop offset=".5" stop-color="#FFD23F" stop-opacity=".6"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient></defs>`;
    // cord
    if (layout === 'series') s += `<path d="M20 30 L20 70 ${[0, 1, 2, 3, 4].map(i => `L${pos(i)[0]} 70`).join(' ')} L320 70 L320 180 ${[9, 8, 7, 6, 5].map(i => `L${pos(i)[0]} 180`).join(' ')} L20 180 L20 214" fill="none" stroke="#2F6B3A" stroke-width="5"/>`;
    else s += `<path d="M14 236 L14 40 L320 40 M14 150 L320 150" fill="none" stroke="#E0473A" stroke-width="4"/><path d="M32 236 L32 100 L320 100 M32 210 L320 210" fill="none" stroke="#2F6B3A" stroke-width="4"/>`;
    s += `<rect x="4" y="214" width="44" height="30" rx="6" fill="#26262E" stroke="#555" stroke-width="2"/><text x="26" y="234" font-size="12" font-weight="900" text-anchor="middle" fill="#FFD23F">12V</text>`;
    sockets.forEach((sk, i) => {
      const [x, y] = pos(i);
      const o = power && last && sk ? last.el['s' + i] : null;
      const glow = o && !sk.burnt ? Math.min(1, o.light) : 0;
      if (layout === 'parallel') s += `<line x1="${x}" y1="${y < 120 ? 40 : 150}" x2="${x}" y2="${y < 120 ? 100 : 210}" stroke="#7A8F7F" stroke-width="3"/>`;
      const P = sk ? PARTS[sk.part] : null;
      s += `<g transform="translate(${x} ${y})">`;
      if (!sk) s += `<circle r="18" fill="rgba(255,255,255,.06)" stroke="#BFF5E4" stroke-width="3" stroke-dasharray="5 5"/>`;
      else {
        if (glow > 0.03) s += `<circle r="${24 + glow * 14}" fill="url(#sglow)" opacity="${glow}"/>`;
        s += `<rect x="-7" y="-4" width="14" height="16" rx="3" fill="#2F6B3A"/><ellipse cx="0" cy="-12" rx="11" ry="15" fill="${sk.burnt ? '#444' : glow > 0.05 ? (P.isLed ? '#F4FBFF' : '#FFE27A') : '#9AA9BF'}" stroke="#fff" stroke-width="2"/>`;
        if (sk.burnt) s += `<text y="-6" font-size="14" text-anchor="middle">💥</text><g class="smoke"><circle cx="0" cy="-30" r="7" fill="#ddd" opacity=".7"/></g>`;
      }
      if (meterOn && reading?.i === i) s += `<circle r="26" fill="none" stroke="#FFD23F" stroke-width="3" stroke-dasharray="6 5"/>`;
      s += `<circle data-sock="${i}" r="28" fill="transparent"/></g>`;
    });
    svg.innerHTML = s;
    costEl.textContent = `🧾 ${money(cost())}`;
  }
  function renderBin() {
    binEl.innerHTML = '';
    Object.keys(counts).forEach(id => {
      const P = PARTS[id];
      binEl.appendChild(h('button.part.binpart' + (tool === id ? '.sel' : '') + (counts[id] === 0 ? '.empty' : ''), { 'data-part': id }, h('span.pe', P.e), h('span.bn', P.short), h('span.bc', money(P.cost) + ' each'), h('span.cnt', String(counts[id]))));
    });
    fill.classList.toggle('hidden', !tool || !sockets.some(s => !s));
  }
  function renderMeter() {
    meterPanel.classList.toggle('hidden', !meterOn); meterBtn.classList.toggle('on', meterOn);
    if (!meterOn) return;
    meterPanel.innerHTML = '';
    meterPanel.append(h('div.meterbody', h('div.lcd', h('div.lcdval', reading ? reading.text : '- - -'), h('div.lcdunit', 'VOLTS')), h('div.meterdial', h('button.dialbtn.on', 'V'))),
      h('div.small.meterhint', reading?.note || 'Volts mode: tap a socket to put the probes on both sides of it.'));
  }
  const cost = () => sockets.reduce((s, k) => s + (k ? PARTS[k.part].cost : 0), 0) + extra;
  function setStatus(cls, t) { status.className = 'statusline ' + cls; status.textContent = t; }
  function powerUp(on, quiet) {
    power = on; powerBtn.textContent = on ? '⏻ POWER OFF' : '⚡ POWER ON'; powerBtn.classList.toggle('on', on);
    if (!on) { last = null; render(); if (!quiet) sfx('click'); onPower?.(null, api); return; }
    let sim = solve(nodes(), netlist());
    let popped = 0;
    if (sim.burn.length) { sim.burn.forEach(id => { const i = +id.slice(1); sockets[i].burnt = true; popped++; }); sim = solve(nodes(), netlist()); }
    sim.popped = popped;
    last = sim; render();
    if (!quiet) { if (popped) { sfx('pop'); buzz([30, 40, 30]); } else if (sim.maxLight > 0.45) { sfx('light'); buzz(20); } else sfx('tap'); }
    onPower?.(sim, api);
  }
  function edited(kind, i) { if (meterOn) { reading = null; renderMeter(); } onEdit?.(kind, i, api); }
  function place(i, id) {
    if (sockets[i] || !(counts[id] > 0)) return false;
    sockets[i] = { part: id, burnt: false }; counts[id]--;
    return true;
  }
  svg.addEventListener('click', e => {
    const el = e.target.closest('[data-sock]'); if (!el) return;
    const i = +el.dataset.sock, sk = sockets[i];
    if (meterOn) {
      const v = socketVolts(i);
      reading = { i, text: (Math.round(Math.abs(v) * 100) / 100).toFixed(2), note: !power ? 'Power is OFF. Press POWER ON first.' : sk && !sk.burnt ? `${(Math.round(v * 100) / 100).toFixed(2)} V across this bulb.` : `${(Math.round(v * 100) / 100).toFixed(2)} V across the empty socket!`, value: v, empty: !sk || sk.burnt };
      sfx('click'); renderMeter(); render(); onMeter?.(reading, api); return;
    }
    if (sk) {
      // unscrew the bulb (it goes back in the bin unless it burned out)
      sockets[i] = null;
      if (!sk.burnt) counts[sk.part] = (counts[sk.part] || 0) + 1; else { extra += PARTS[sk.part].cost; toast(`💸 Burned-out bulb tossed (${money(PARTS[sk.part].cost)})`); }
      sfx('whoosh'); buzz(10);
      if (power) powerUp(true, true);
      renderBin(); render(); edited('unscrew', i); return;
    }
    if (!tool) { setStatus('info', 'Pick a bulb type in the bin first.'); return; }
    if (place(i, tool)) { sfx('place'); buzz(8); if (power) powerUp(true, true); renderBin(); render(); edited('place', i); }
    else setStatus('warn', `No more of those bulbs in the bin.`);
  });
  binEl.addEventListener('click', e => { const b = e.target.closest('.binpart'); if (!b) return; tool = b.dataset.part; meterOn = false; renderMeter(); sfx('tap'); renderBin(); });
  fill.onclick = () => { let k = 0; sockets.forEach((s, i) => { if (!s && place(i, tool)) k++; }); if (k) { sfx('place'); if (power) powerUp(true, true); edited('fill'); } renderBin(); render(); };
  meterBtn.onclick = () => { meterOn = !meterOn; reading = null; sfx('click'); renderMeter(); render(); };
  powerBtn.onclick = () => powerUp(!power);
  const api = {
    el: wrap, sockets, get power() { return power; }, get sim() { return last; }, get counts() { return counts; },
    setStatus, setPower: powerUp, cost, powerButton: powerBtn, meterButton: meterBtn,
    openMeter: () => { meterOn = true; reading = null; renderMeter(); render(); },
    selectTool: id => { tool = id; renderBin(); },
    fillButton: fill,
  };
  renderBin(); renderMeter(); render();
  return api;
}
