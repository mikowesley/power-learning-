// Digital multimeter: rotary dial, three jacks, red and black probes you drag onto the circuit.
// It reads the live simulator, so it behaves like a real meter:
// - volts are measured across two points (meter in parallel),
// - current only flows through the meter if you break the circuit and put it in series,
// - with the red lead in an amps jack the meter is nearly a short: across a battery it blows the fuse,
// - ohms only make sense with the power off.
import { h, toast } from '../core/ui.js';
import { S, save } from '../core/store.js';
import { benchSound, buzz } from '../core/fx.js';

const NS = 'http://www.w3.org/2000/svg';
// dial positions, clockwise from OFF
export const DIAL = [
  { k: 'off', t: 'OFF', a: -150 }, { k: 'vac', t: 'V~', a: -110 }, { k: 'vdc', t: 'V⎓', a: -70 },
  { k: 'ohm', t: 'Ω', a: -30 }, { k: 'cont', t: '·))) ▷|', a: 10 }, { k: 'ma', t: 'mA⎓', a: 50 }, { k: 'a', t: 'A⎓', a: 90 },
];
const JACKS = [{ k: 'a', t: '10A', x: 64, sub: 'FUSED 10A' }, { k: 'com', t: 'COM', x: 170 }, { k: 'v', t: 'VΩmA', x: 276, sub: 'mA FUSED 400mA' }];
export const FUSE_PRICE = { ma: 6, a: 9 }; // replacement fuses for a mid-range meter (F400mA and F10A, 1000 V types)

export const fmtV = v => { const a = Math.abs(v); return a < 0.6 ? (v * 1000).toFixed(1) + ' mV' : a < 6 ? v.toFixed(3) + ' V' : a < 60 ? v.toFixed(2) + ' V' : v.toFixed(1) + ' V'; };
export const fmtAmps = (i, unit = 'auto') => { const a = Math.abs(i); return unit === 'ma' || (unit === 'auto' && a < 0.6) ? (i * 1000).toFixed(a < 0.06 ? 2 : 1) + ' mA' : i.toFixed(a < 6 ? 3 : 2) + ' A'; };
export const fmtOhm = r => !isFinite(r) || r > 60e6 ? 'OL' : r < 600 ? r.toFixed(1) + ' Ω' : r < 6000 ? (r / 1000).toFixed(3) + ' kΩ' : r < 60000 ? (r / 1000).toFixed(2) + ' kΩ' : r < 600000 ? (r / 1000).toFixed(1) + ' kΩ' : (r / 1e6).toFixed(3) + ' MΩ';

export function meterState() {
  S.workshop ||= {};
  const m = S.workshop.meter ||= {};
  m.fuseMA ??= true; m.fuseA ??= true;
  return m;
}

// opts: onEvent(kind, info), onRead(reading)
export function createMeter(bench, opts = {}) {
  const M = meterState();
  let dial = 'vdc', jack = 'v';
  const probes = { red: null, black: null }; // { x, y, net, id, label }
  let armed = null, reading = { mode: 'vdc', value: NaN, text: '', ok: false };
  const shunt = { id: '__meter', type: 'shunt', a: null, b: null, R: 2, rating: 0.4, label: 'Meter fuse', s: {} };
  let beepT = 0;

  // ----- meter face -----
  const face = document.createElementNS(NS, 'svg');
  face.setAttribute('viewBox', '0 0 340 236');
  face.setAttribute('class', 'dmm');
  const lcdVal = () => face.querySelector('.lcdv'), lcdUnit = () => face.querySelector('.lcdu');
  face.innerHTML = `
  <defs><linearGradient id="dmm-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A504B"/><stop offset="1" stop-color="#2C312D"/></linearGradient>
  <linearGradient id="dmm-lcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7C2A4"/><stop offset="1" stop-color="#9EAA8C"/></linearGradient>
  <radialGradient id="dmm-knob" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#5A5F63"/><stop offset="1" stop-color="#1A1C1E"/></radialGradient></defs>
  <rect x="2" y="2" width="336" height="232" rx="22" fill="url(#dmm-body)" stroke="#151816" stroke-width="2"/>
  <rect x="12" y="12" width="316" height="212" rx="14" fill="#1E2220"/>
  <text x="26" y="30" font-size="9" fill="#8C968E" font-family="system-ui" letter-spacing="1.5">DIGITAL MULTIMETER · CAT III 600V</text>
  <rect x="24" y="38" width="176" height="64" rx="6" fill="url(#dmm-lcd)" stroke="#0E100E" stroke-width="3"/>
  <text class="lcdv" x="186" y="84" text-anchor="end" font-size="34" font-family="ui-monospace,Menlo,monospace" font-weight="700" fill="#1C2116"></text>
  <text class="lcdu" x="186" y="97" text-anchor="end" font-size="10" font-family="ui-monospace,monospace" font-weight="700" fill="#2B3324"></text>
  <text class="lcdm" x="30" y="50" font-size="8" font-family="ui-monospace,monospace" font-weight="700" fill="#2B3324"></text>
  <g class="dialg"></g>
  <g class="jacks"></g>
  <text class="fusewarn" x="26" y="122" font-size="9" font-family="system-ui" font-weight="700" fill="#FF9A6A"></text>`;
  const dialG = face.querySelector('.dialg'), jacksG = face.querySelector('.jacks');
  function drawDial() {
    const cx = 262, cy = 82, r = 40;
    const cur = DIAL.find(d => d.k === dial);
    dialG.innerHTML = DIAL.map(d => {
      const t = d.a * Math.PI / 180, lx = cx + (r + 22) * Math.sin(t), ly = cy - (r + 22) * Math.cos(t) + 3;
      return `<g class="dpos" data-dial="${d.k}" style="cursor:pointer"><circle cx="${lx}" cy="${ly - 3}" r="15" fill="transparent"/><text x="${lx}" y="${ly}" text-anchor="middle" font-size="${d.t.length > 4 ? 8 : 10}" font-weight="700" fill="${d.k === dial ? '#FFD36A' : '#C9D1CB'}" font-family="system-ui">${d.t}</text></g>`;
    }).join('') + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#dmm-knob)" stroke="#000" stroke-width="2"/>
      <g transform="rotate(${cur.a} ${cx} ${cy})"><rect x="${cx - 7}" y="${cy - r + 2}" width="14" height="${2 * r - 4}" rx="7" fill="#2A2E30" stroke="#111"/><rect x="${cx - 2}" y="${cy - r + 4}" width="4" height="16" rx="2" fill="#E8EBEC"/></g>`;
  }
  function drawJacks() {
    jacksG.innerHTML = JACKS.map(j => {
      const red = jack === j.k, black = j.k === 'com';
      return `<g class="jack" data-jack="${j.k}" style="cursor:pointer"><circle cx="${j.x}" cy="186" r="22" fill="transparent"/>
        <circle cx="${j.x}" cy="186" r="14" fill="${j.k === 'com' ? '#141414' : '#3A1414'}" stroke="${j.k === 'com' ? '#555' : '#B33'}" stroke-width="3"/><circle cx="${j.x}" cy="186" r="6" fill="#050505"/>
        ${red || black ? `<circle cx="${j.x}" cy="186" r="11" fill="${red ? '#C8261C' : '#1A1A1A'}" stroke="${red ? '#7A120C' : '#000'}" stroke-width="2"/><rect x="${j.x - 5}" y="200" width="10" height="26" rx="3" fill="${red ? '#C8261C' : '#1A1A1A'}"/>` : ''}
        <text x="${j.x}" y="163" text-anchor="middle" font-size="10" font-weight="700" fill="#D9DED9" font-family="system-ui">${j.t}</text>
        ${j.sub ? `<text x="${j.x}" y="226" text-anchor="middle" font-size="6.5" fill="#8C968E" font-family="system-ui">${j.sub}</text>` : ''}</g>`;
    }).join('') + `<text x="170" y="138" text-anchor="middle" font-size="8" fill="#8C968E" font-family="system-ui">Measuring amps? Break the circuit and put the meter in series.</text>`;
  }
  face.addEventListener('click', e => {
    const d = e.target.closest('[data-dial]'), j = e.target.closest('[data-jack]');
    if (d) { setDial(d.dataset.dial); }
    else if (j) {
      if (j.dataset.jack === 'com') { toast('The black lead always goes in COM.'); return; }
      setJack(j.dataset.jack);
    }
  });

  const probeRow = h('div.proberow',
    probeChip('red'), probeChip('black'),
    h('button.bbtn.ghost', { onclick: () => { probes.red = probes.black = null; armed = null; sync(); } }, 'Lift probes'));
  const fuseRow = h('div.fuserow');
  const el = h('div.dmmwrap', face, probeRow, fuseRow);
  function probeChip(c) {
    const b = h('button.probechip.' + c, { 'data-probe': c, onclick: () => { armed = armed === c ? null : c; sync(); if (armed) bench.setStatus(`Tap a point on the bench for the <b>${c}</b> probe (or drag a probe that's already down).`); } });
    return b;
  }
  function setDial(k) {
    if (k === dial) return;
    dial = k; benchSound('click'); buzz(6);
    if ((k === 'ma' && jack === 'a') || (k === 'a' && jack === 'v')) bench.setStatus(`Dial on ${k === 'ma' ? 'mA' : '10 A'} but the red lead is in the ${jack === 'a' ? '10A' : 'VΩmA'} jack. Move the red lead to match.`, 'warn');
    sync(); rewire();
  }
  function setJack(k) { if (k === jack) return; jack = k; benchSound('click'); sync(); rewire(); opts.onEvent && opts.onEvent('jack', { jack: k }); }

  // ----- probes on the bench -----
  bench.tapHook = (P) => {
    if (!armed) return false;
    const pt = bench.pointAt(P.x, P.y, 22);
    if (!pt) return true;
    probes[armed] = pt; benchSound('click'); buzz(6);
    armed = armed === 'red' && !probes.black ? 'black' : null;
    if (armed) bench.setStatus('Now tap a point for the <b>black</b> probe.');
    sync(); rewire();
    return true;
  };
  let drag = null;
  const probeLayer = bench.layer('probe');
  probeLayer.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-pr]'); if (!g) return;
    drag = g.dataset.pr; e.preventDefault(); e.stopPropagation();
    probeLayer.setPointerCapture?.(e.pointerId);
  });
  probeLayer.addEventListener('pointermove', e => {
    if (!drag) return;
    const P = bench.toSvg(e);
    probes[drag] = { ...(probes[drag] || {}), x: P.x - 20, y: P.y - 34, dragging: true };
    drawProbes();
  });
  const endDrag = e => {
    if (!drag) return;
    const P = bench.toSvg(e), pt = bench.pointAt(P.x - 20, P.y - 34, 26);
    probes[drag] = pt || null; drag = null;
    if (pt) { benchSound('click'); buzz(6); }
    sync(); rewire();
  };
  probeLayer.addEventListener('pointerup', endDrag);
  probeLayer.addEventListener('pointercancel', endDrag);

  function drawProbes() {
    const out = [];
    for (const c of ['black', 'red']) {
      const p = probes[c]; if (!p) continue;
      const dx = c === 'red' ? 20 : -20, x = p.x, y = p.y;
      // probe: steel tip, finger guard, colored handle, cable trailing off
      out.push(`<g data-pr="${c}" style="touch-action:none;cursor:grab">
        <path d="M${x + dx * 3} ${y + 78} q${dx * 2} 60 ${dx * 4} 120" stroke="${c === 'red' ? '#9A1A12' : '#111'}" stroke-width="5" fill="none" opacity=".9"/>
        <line x1="${x}" y1="${y}" x2="${x + dx * 0.6}" y2="${y + 16}" stroke="#D9DDE0" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M${x + dx * 0.5} ${y + 14} l${dx * 0.9} ${26} l6 -3 l${-(dx * 0.9 - 6)} -26z" fill="${c === 'red' ? '#C8261C' : '#1F1F1F'}" stroke="#000" stroke-width=".8"/>
        <rect x="${x + dx * 1.2 - 9}" y="${y + 36}" width="18" height="6" rx="2" fill="${c === 'red' ? '#9A1A12' : '#000'}"/>
        <rect x="${x + dx * 1.6 - 7}" y="${y + 40}" width="14" height="40" rx="6" fill="${c === 'red' ? '#C8261C' : '#1F1F1F'}" stroke="#000" stroke-width=".8" transform="rotate(${c === 'red' ? -18 : 18} ${x + dx * 1.6} ${y + 40})"/>
        <circle cx="${x + dx * 1.9}" cy="${y + 62}" r="18" fill="transparent"/>
        <circle cx="${x}" cy="${y}" r="3.2" fill="${c === 'red' ? '#FF6A5A' : '#ddd'}" stroke="#000" stroke-width=".8"/></g>`);
    }
    probeLayer.innerHTML = out.join('');
  }

  // The meter is part of the circuit only when it is an ammeter: red lead in the 10A jack (always a
  // near-short, even switched off), or in the VΩmA jack with the dial on mA.
  function rewire() {
    const amps = jack === 'a' || (jack === 'v' && dial === 'ma');
    shunt.R = jack === 'a' ? 0.01 : 2;
    shunt.rating = jack === 'a' ? 10 : 0.4;
    shunt.s.blown = jack === 'a' ? !M.fuseA : !M.fuseMA;
    shunt.s.heat = 0;
    shunt.label = jack === 'a' ? 'Meter 10 A fuse' : 'Meter 400 mA fuse';
    const connected = probes.red?.net && probes.black?.net && !probes.red.dragging && !probes.black.dragging;
    bench.setExtraFor('meter', connected && amps ? [{ ...shunt, a: probes.red.net, b: probes.black.net, s: shunt.s }] : []);
  }

  // ----- reading -----
  function measure() {
    const sim = bench.sim, last = bench.last;
    const r = probes.red, b = probes.black;
    const mode = dial;
    const res = { mode, value: NaN, text: '', unit: '', ok: false, red: r?.id, black: b?.id, redNet: r?.net, blackNet: b?.net };
    if (mode === 'off') return res;
    if (!r || !b || r.dragging || b.dragging || !sim || !last) {
      res.text = mode === 'ohm' || mode === 'cont' ? 'OL' : mode === 'ma' || mode === 'a' ? '0.00' : '0.000';
      res.unit = { vdc: 'V DC', vac: 'V AC', ohm: 'Ω', cont: 'Ω ·)))', ma: 'mA DC', a: 'A DC' }[mode];
      return res;
    }
    const V = n => last.V[n] ?? 0;
    const known = n => n in last.V;
    const ampsJack = jack === 'a';
    if (mode === 'vdc' || mode === 'vac') {
      if (ampsJack) { res.text = '0.000'; res.unit = mode === 'vdc' ? 'V DC' : 'V AC'; res.value = 0; res.warn = 'Red lead is in the 10A jack: the meter is a short, not a voltmeter.'; return res; }
      let v;
      if (mode === 'vdc') v = known(r.net) || known(b.net) ? V(r.net) - V(b.net) : 0;
      else { const ac = sim.solve(0.02, { ac: true }); v = Math.abs((ac.V[r.net] ?? 0) - (ac.V[b.net] ?? 0)); }
      res.value = v; res.text = fmtV(v).split(' ')[0]; res.unit = (fmtV(v).split(' ')[1]) + (mode === 'vdc' ? ' DC' : ' AC'); res.ok = true; return res;
    }
    if (mode === 'ohm' || mode === 'cont') {
      res.unit = mode === 'ohm' ? 'Ω' : '·))) ▷|';
      const live = Math.abs(V(r.net) - V(b.net)) > 0.05 && bench.poweredSources();
      if (live) {
        const junk = 40 + Math.random() * 900;
        res.text = mode === 'cont' ? (Math.random() < .5 ? 'OL' : junk.toFixed(1)) : junk.toFixed(1); res.live = true; res.value = NaN;
        res.warn = 'The circuit is powered. Ohms readings on a live circuit are wrong (and can damage cheap meters). Power off first.';
        return res;
      }
      const R = sim.ohms(r.net, b.net);
      res.value = R; res.ok = true;
      if (mode === 'cont') {
        const vd = sim.diodeTest(r.net, b.net);
        if (R < 50) { res.text = R.toFixed(1); res.unit = 'Ω ·)))'; res.beep = true; }
        else if (isFinite(vd) && vd > 0.2) { res.text = vd.toFixed(3); res.unit = 'V ▷|'; res.value = vd; res.diode = true; }
        else { res.text = 'OL'; res.unit = isFinite(R) ? 'Ω' : '·))) ▷|'; }
        return res;
      }
      const t = fmtOhm(R); res.text = t.split(' ')[0]; res.unit = t.split(' ')[1] || 'Ω'; return res;
    }
    // current
    const br = sim.get('__meter');
    const I = br && last.I['__meter'] != null ? last.I['__meter'] : 0;
    const wrong = (mode === 'ma' && ampsJack) || (mode === 'a' && !ampsJack);
    const fuseOk = ampsJack ? M.fuseA : M.fuseMA;
    if (!fuseOk) { res.text = '0.00'; res.unit = mode === 'ma' ? 'mA DC' : 'A DC'; res.value = 0; res.warn = `The ${ampsJack ? '10 A' : '400 mA'} fuse inside the meter is blown.`; return res; }
    if (wrong) { res.text = '0.00'; res.unit = mode === 'ma' ? 'mA DC' : 'A DC'; res.value = 0; res.warn = 'The dial and the red jack don\'t match.'; return res; }
    res.value = I; res.ok = true;
    const t = fmtAmps(I, mode === 'ma' ? 'ma' : 'a'); res.text = t.split(' ')[0]; res.unit = t.split(' ')[1] + ' DC'; return res;
  }

  function sync() {
    drawDial(); drawJacks(); drawProbes();
    for (const c of ['red', 'black']) {
      const chip = probeRow.querySelector(`[data-probe="${c}"]`);
      chip.classList.toggle('armed', armed === c);
      chip.innerHTML = `<b>${c === 'red' ? 'Red' : 'Black'} probe</b><span>${armed === c ? 'tap the bench…' : probes[c]?.label || 'not touching'}</span>`;
    }
    fuseRow.innerHTML = '';
    for (const [k, ok, nm] of [['fuseMA', M.fuseMA, '400 mA fuse'], ['fuseA', M.fuseA, '10 A fuse']]) if (!ok) {
      fuseRow.append(h('div.fusebad', h('span', `Meter ${nm} is blown.`), h('button.bbtn', { onclick: () => { M[k] = true; save(); benchSound('click'); opts.onEvent && opts.onEvent('fuse-replace', { k, price: k === 'fuseMA' ? FUSE_PRICE.ma : FUSE_PRICE.a }); sync(); rewire(); } }, `Replace it ($${k === 'fuseMA' ? FUSE_PRICE.ma : FUSE_PRICE.a})`)));
    }
  }
  let liveTold = false;
  function tick() {
    // did the fuse blow inside the simulator?
    if (shunt.s.blown && (jack === 'a' ? M.fuseA : M.fuseMA)) {
      if (jack === 'a') M.fuseA = false; else M.fuseMA = false;
      save(); sync();
      opts.onEvent && opts.onEvent('fuse', { jack });
    }
    reading = measure();
    const lv = lcdVal(); if (!lv) return;
    lv.textContent = dial === 'off' ? '' : reading.text;
    lcdUnit().textContent = dial === 'off' ? '' : reading.unit;
    face.querySelector('.lcdm').textContent = dial === 'off' ? '' : (reading.beep ? 'AUTO  ·)))' : 'AUTO') + (reading.mode === 'vac' ? '  AC' : '');
    face.querySelector('.fusewarn').textContent = reading.warn ? '⚠ ' + reading.warn.split('.')[0] : '';
    if (reading.beep && performance.now() - beepT > 260) { beepT = performance.now(); benchSound('beep'); }
    if (reading.live && !liveTold) { liveTold = true; opts.onEvent && opts.onEvent('ohm-live', {}); }
    if (!reading.live) liveTold = false;
    opts.onRead && opts.onRead(reading);
  }
  const meter = {
    el, get reading() { return reading; }, get dial() { return dial; }, get jack() { return jack; }, probes, tick,
    setDial, setJack, rewire, sync,
    place(c, holeId) { const o = bench.G.byId[holeId]; probes[c] = o ? bench.pointAt(o.x, o.y, 2) : null; sync(); rewire(); },
  };
  bench.tickers.push(tick);
  drawDial(); drawJacks(); sync();
  return meter;
}
