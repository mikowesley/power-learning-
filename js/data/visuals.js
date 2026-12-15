// Lesson card pictures: technical drawings in the bench palette.
// Schematic symbols, labeled block diagrams, charts and instrument readouts with real numbers.
// No emoji and no cartoon colors. Values marked "about" or "typical" are rounded on purpose.
import { ICON_PATHS, MAP } from '../core/icons.js';

export const svg = (body, vb = '0 0 320 180') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif">${body}</svg>`;

// ---- palette and drawing helpers ----
const C = {
  bg: '#14191C', panel: '#1B2226', line: '#3A464D', text: '#DDE4E8', muted: '#9AA7AF', dim: '#6B7880',
  wire: '#C98A4A', blue: '#7FD3FF', amber: '#E8B341', green: '#6FD08C', red: '#FF7A5C', orange: '#E08A3C', steel: '#8C979E',
};
const col = c => C[c] || c || C.blue;
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
const fit = (s, max, size, mono) => max ? Math.min(size, +(max / (String(s).replace(/<[^>]+>/g, '').length * (mono ? .61 : .57))).toFixed(1)) : size;
const T = (x, y, s, { c = C.text, size = 11, a = 'middle', w = 600, mono = false, it = false, max = 0 } = {}) => (size = fit(s, max, size, mono),
  `<text x="${x}" y="${y}" text-anchor="${a}" fill="${col(c)}" font-size="${size}" font-weight="${w}"${mono ? ` font-family="${MONO}"` : ''}${it ? ' font-style="italic"' : ''}>${s}</text>`);
const lines = (x, y, s, o = {}, lh = (o.size || 11) + 2) => String(s).split('\n').map((l, i) => T(x, y + i * lh, l, o)).join('');
const ico = (name, x, y, s = 22, c = C.text, sw = 1.7) => {
  const p = ICON_PATHS[name] || ICON_PATHS[MAP[name]] || ICON_PATHS.bolt;
  return `<g transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})" fill="none" stroke="${col(c)}" stroke-width="${sw * 24 / s * (s / 24)}" stroke-linecap="round" stroke-linejoin="round">${p}</g>`;
};
const dot = (path, n = 8, dur = 3, color = C.blue, r = 3.2) => Array.from({ length: n }, (_, i) =>
  `<circle r="${r}" fill="${col(color)}"><animateMotion dur="${dur}s" repeatCount="indefinite" begin="-${((dur / n) * i).toFixed(2)}s" path="${path}"/></circle>`).join('');
const arrow = (x1, y1, x2, y2, c = C.muted, move = true) => {
  const a = Math.atan2(y2 - y1, x2 - x1), h = 6;
  const p1 = `${x2 - h * Math.cos(a - .45)},${y2 - h * Math.sin(a - .45)}`, p2 = `${x2 - h * Math.cos(a + .45)},${y2 - h * Math.sin(a + .45)}`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2 - 2 * Math.cos(a)}" y2="${y2 - 2 * Math.sin(a)}" stroke="${col(c)}" stroke-width="1.6"/><polygon points="${x2},${y2} ${p1} ${p2}" fill="${col(c)}"/>`
    + (move ? `<circle r="2" fill="${C.blue}"><animateMotion dur="1.4s" repeatCount="indefinite" path="M${x1} ${y1} L${x2} ${y2}"/></circle>` : '');
};
const panel = (x, y, w, h, stroke = C.line) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${C.panel}" stroke="${col(stroke)}" stroke-width="1.4"/>`;
const cap = (s, y = 16) => T(160, y, s, { c: C.muted, size: 10.5, w: 500 });
const note = (s, y = 174) => T(160, y, s, { c: C.dim, size: 9.5, w: 500, it: true });

// Block diagram: 'icon|Label|value|color' items joined by arrows. Long chains wrap onto a second row.
function blocks(items, { title = '', foot = '', per = 4, bh = 84 } = {}) {
  const rows = []; for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
  const top = title ? 28 : 12, gapY = 26, H = top + rows.length * bh + (rows.length - 1) * gapY + (foot ? 26 : 12);
  let out = title ? cap(title) : '';
  let prev = null;
  rows.forEach((row, r) => {
    const n = row.length, gap = n > 3 ? 14 : 22, bw = Math.min(90, (304 - gap * (n - 1)) / n);
    const x0 = (320 - (n * bw + gap * (n - 1))) / 2, y = top + r * (bh + gapY);
    const small = bw < 70;
    row.forEach((spec, i) => {
      const [ic, label = '', val = '', c = 'blue'] = spec.split('|');
      const x = x0 + i * (bw + gap), cx = x + bw / 2;
      out += panel(x, y, bw, bh) + ico(ic, cx, y + 20, small ? 18 : 22, c);
      out += lines(cx, y + 44, label, { size: small ? 9.5 : 10.5, w: 650, max: bw - 8 }, small ? 11 : 12);
      if (val) { const vl = val.split('\n'); out += lines(cx, y + bh - 9 - (vl.length - 1) * 11, val, { size: small ? 9 : 9.5, c, mono: true, w: 500, max: bw - 8 }, 11); }
      if (prev) {
        if (prev.y === y) out += arrow(prev.x + prev.w + 2, y + bh / 2, x - 2, y + bh / 2);
        else out += `<path d="M${prev.x + prev.w / 2} ${prev.y + bh} V${prev.y + bh + gapY / 2} H${cx}" fill="none" stroke="${C.muted}" stroke-width="1.6"/>` + arrow(cx, prev.y + bh + gapY / 2, cx, y - 1, C.muted, false);
      }
      prev = { x, y, w: bw };
    });
  });
  if (foot) out += note(foot, H - 9);
  return svg(out, `0 0 320 ${H}`);
}

// Equation / readout lines: each line is [[text, color], ...]; plain strings are muted labels.
function eq(rows, { title = '', foot = '', size = 15 } = {}) {
  let y = title ? 44 : 30, out = title ? cap(title) : '';
  rows.forEach(r => {
    if (typeof r === 'string') { out += T(160, y, r, { c: C.muted, size: 10.5, w: 500, max: 296 }); y += 22; return; }
    const sz = fit(r.map(t => t[0]).join(''), 296, r.size || size, true);
    out += `<text x="160" y="${y}" text-anchor="middle" font-size="${sz}" font-weight="650" font-family="${MONO}">${r.map(([t, c]) => `<tspan fill="${col(c || 'text')}">${t}</tspan>`).join('')}</text>`;
    y += sz + 13;
  });
  if (foot) { out += note(foot, y + 2); y += 12; }
  return svg(`<rect x="8" y="${title ? 24 : 8}" width="304" height="${y - (title ? 24 : 8) - (foot ? 8 : 6)}" rx="8" fill="${C.panel}" stroke="${C.line}"/>` + out, `0 0 320 ${y + 4}`);
}

// Horizontal bars: [label, value, color, shown text]. log: true for values that span many powers of ten.
function bars(items, { title = '', foot = '', max, log = false, lw = 112 } = {}) {
  const top = title ? 30 : 12, rh = 22, H = top + items.length * rh + (foot ? 24 : 8);
  const mx = max || Math.max(...items.map(i => i[1])), mn = log ? Math.min(...items.map(i => i[1])) / 2 : 0;
  const scale = v => log ? Math.log(v / mn) / Math.log(mx / mn) : v / mx;
  let out = title ? cap(title) : '';
  items.forEach(([l, v, c, s], i) => {
    const y = top + i * rh, w = Math.max(2, scale(v) * (300 - lw - 74));
    out += T(lw, y + 12, l, { a: 'end', size: 10, w: 550, max: lw - 6 });
    out += `<rect x="${lw + 6}" y="${y + 3}" width="${w}" height="13" rx="2" fill="${col(c)}" opacity=".85"/>`;
    out += T(lw + 12 + w, y + 13, s ?? String(v), { a: 'start', size: 9.5, c: col(c), mono: true, w: 500, max: 314 - (lw + 12 + w) });
  });
  if (foot) out += note(foot, H - 8);
  return svg(out, `0 0 320 ${H}`);
}

// Two side-by-side panels: { t, i, c, rows: [] }.
function compare(a, b, { foot = '', h = 128, title = '' } = {}) {
  const top = title ? 26 : 8;
  const side = (p, x) => panel(x, top, 148, h, p.c) + ico(p.i, x + 20, top + 20, 20, p.c) + T(x + 36, top + 25, p.t, { a: 'start', size: 11.5, w: 700, c: p.c, max: 106 })
    + p.rows.map((r, i) => T(x + 12, top + 50 + i * 17, r, { a: 'start', size: 10, w: i === 0 ? 600 : 500, c: i === 0 ? C.text : C.muted, mono: /^[\d~$<>≈]/.test(r), max: 130 })).join('');
  const H = top + h + (foot ? 24 : 8);
  return svg((title ? cap(title) : '') + side(a, 8) + side(b, 164) + (foot ? note(foot, H - 8) : ''), `0 0 320 ${H}`);
}

// Small cards in a grid: 'icon|Label|value|color'.
function tiles(items, { cols = 3, title = '', foot = '', th = 58 } = {}) {
  const top = title ? 26 : 8, rows = Math.ceil(items.length / cols), tw = (304 - (cols - 1) * 8) / cols, H = top + rows * (th + 8) + (foot ? 18 : 2);
  let out = title ? cap(title) : '';
  items.forEach((s, i) => {
    const [ic, l, v = '', c = 'blue'] = s.split('|'), x = 8 + (i % cols) * (tw + 8), y = top + Math.floor(i / cols) * (th + 8);
    out += panel(x, y, tw, th) + ico(ic, x + 16, y + 17, 17, c) + lines(x + 30, y + 21, l, { a: 'start', size: 10, w: 650, max: tw - 36 }, 11);
    if (v) out += T(x + 10, y + th - 9, v, { a: 'start', size: 9, c, mono: true, w: 500, max: tw - 16 });
  });
  if (foot) out += note(foot, H - 6);
  return svg(out, `0 0 320 ${H}`);
}

// Table: cols [[header, width, align]], rows of cells ('text' or ['text', color]).
function table(cols, rows, { title = '', foot = '', rh = 21 } = {}) {
  const top = title ? 28 : 8, H = top + 20 + rows.length * rh + (foot ? 22 : 8);
  let out = (title ? cap(title) : '') + `<rect x="8" y="${top}" width="304" height="${20 + rows.length * rh}" rx="6" fill="${C.panel}" stroke="${C.line}"/>`;
  let x = 14; const xs = cols.map(([, w]) => { const r = x; x += w; return r; });
  cols.forEach(([hd, w, a], j) => out += T(a === 'start' ? xs[j] : xs[j] + w / 2, top + 14, hd, { a: a || 'middle', size: 9, c: C.dim, w: 700 }));
  rows.forEach((row, i) => {
    const y = top + 20 + i * rh;
    out += `<line x1="8" x2="312" y1="${y}" y2="${y}" stroke="${C.line}"/>`;
    row.forEach((cell, j) => {
      const [t, c] = Array.isArray(cell) ? cell : [cell, j === 0 ? C.text : C.muted];
      const [, w, a] = cols[j];
      out += T(a === 'start' ? xs[j] : xs[j] + w / 2, y + 14, t, { a: a || 'middle', size: 9.8, c, w: j === 0 ? 700 : 550, mono: j > 0 && /^[\d~$<>≈+−-]/.test(t), max: w - 6 });
    });
  });
  if (foot) out += note(foot, H - 7);
  return svg(out, `0 0 320 ${H}`);
}

// ---- schematic parts (drawn over copper wires; a background patch hides the wire under each symbol) ----
const W = (d, c = C.wire, w = 3) => `<path d="${d}" fill="none" stroke="${col(c)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const cell = (x, y, label = '', vertical = true) => vertical
  ? `<rect x="${x - 18}" y="${y - 10}" width="36" height="20" fill="${C.bg}"/><line x1="${x - 15}" x2="${x + 15}" y1="${y - 5}" y2="${y - 5}" stroke="${C.text}" stroke-width="2"/><line x1="${x - 8}" x2="${x + 8}" y1="${y + 5}" y2="${y + 5}" stroke="${C.text}" stroke-width="4"/>`
    + T(x + 22, y - 2, '+', { size: 12, c: C.red, a: 'start' }) + T(x + 22, y + 11, '−', { size: 12, c: C.blue, a: 'start' }) + (label ? T(x - 22, y + 4, label, { a: 'end', size: 10, c: C.muted, mono: true }) : '')
  : `<rect x="${x - 10}" y="${y - 18}" width="20" height="36" fill="${C.bg}"/><line y1="${y - 15}" y2="${y + 15}" x1="${x - 5}" x2="${x - 5}" stroke="${C.text}" stroke-width="2"/><line y1="${y - 8}" y2="${y + 8}" x1="${x + 5}" x2="${x + 5}" stroke="${C.text}" stroke-width="4"/>`;
const lamp = (x, y, on = true, r = 13) => `<g transform="translate(${x} ${y})">${on ? `<circle r="${r + 10}" fill="${C.amber}" opacity=".16"/>` : ''}<circle r="${r}" fill="${C.bg}" stroke="${on ? C.amber : C.steel}" stroke-width="2"/><path d="M${-r * .7} ${-r * .7} L${r * .7} ${r * .7} M${r * .7} ${-r * .7} L${-r * .7} ${r * .7}" stroke="${on ? C.amber : C.steel}" stroke-width="2"/></g>`;
const sw = (x, y, closed) => `<rect x="${x - 16}" y="${y - 14}" width="32" height="20" fill="${C.bg}"/><circle cx="${x - 12}" cy="${y}" r="2.6" fill="${C.text}"/><circle cx="${x + 12}" cy="${y}" r="2.6" fill="${C.text}"/><line x1="${x - 12}" y1="${y}" x2="${closed ? x + 12 : x + 8}" y2="${closed ? y : y - 12}" stroke="${C.text}" stroke-width="2.4" stroke-linecap="round"/>`;
const wave = (y, amp, color, x0 = 10, x1 = 310, per = 44) => { let d = `M${x0} ${y}`; for (let x = x0; x <= x1; x += 4) d += ` L${x} ${(y - amp * Math.sin((x - x0) / per * 2 * Math.PI)).toFixed(1)}`; return `<path d="${d}" fill="none" stroke="${col(color)}" stroke-width="2.4" stroke-linecap="round"/>`; };
const loopPath = 'M60 40 H260 V140 H60 Z';

export const VISUALS = {
  // ---- Stage 1 ----
  atom: svg(`<circle cx="160" cy="88" r="13" fill="#5A6870" stroke="${C.steel}" stroke-width="1.5"/>${T(160, 92, '+29', { size: 9, c: C.text, mono: true })}
    ${[0, 60, 120].map(r => `<ellipse cx="160" cy="88" rx="92" ry="28" fill="none" stroke="${C.line}" stroke-width="1.6" transform="rotate(${r} 160 88)"/>`).join('')}
    ${[0, 60, 120].map((r, i) => `<g transform="rotate(${r} 160 88)"><circle r="4.5" fill="${C.blue}"><animateMotion dur="${2.4 + i * .6}s" repeatCount="indefinite" path="M68 88 A92 28 0 1 0 252 88 A92 28 0 1 0 68 88"/></circle></g>`).join('')}
    ${T(14, 22, 'Copper atom', { a: 'start', size: 11, w: 700 })}${T(14, 36, '29 protons, 29 electrons', { a: 'start', size: 9.5, c: C.muted, mono: true })}
    ${T(306, 160, 'electron (−)', { a: 'end', size: 10, c: C.blue })}${T(14, 160, 'nucleus (+)', { a: 'start', size: 10, c: C.steel })}${note('Simplified picture: real electrons sit in fuzzy clouds, not neat orbits.', 176)}`, '0 0 320 182'),
  flow: svg(`${cap('A copper wire, cut open')}<rect x="10" y="56" width="300" height="46" rx="23" fill="#2A3236" stroke="${C.line}"/><rect x="10" y="66" width="300" height="26" rx="13" fill="${C.wire}"/><rect x="10" y="70" width="300" height="5" rx="2" fill="#E0AE7A" opacity=".5"/>
    ${dot('M22 79 H298', 12, 4, '#DFF4FF', 3)}${T(160, 50, 'plastic insulation', { size: 9.5, c: C.muted })}${T(160, 120, 'drifting electrons = current', { size: 11, c: C.blue, w: 650 })}
    ${T(160, 140, '1 amp ≈ 6,240,000,000,000,000,000 electrons per second', { size: 9.5, c: C.muted, mono: true })}${note('Each electron drifts slowly; the push travels near light speed.', 162)}`, '0 0 320 170'),
  loop: svg(`${W(loopPath)}${cell(60, 90, '3 V')}${lamp(260, 90, true)}${dot('M60 140 H260 V40 H60 V140', 12, 5)}
    ${T(160, 30, 'complete loop: current flows', { size: 10.5, c: C.green })}${T(160, 160, 'electrons leave −, pass the bulb, return to +', { size: 9.5, c: C.muted })}`, '0 0 320 170'),
  bulb: compare({ t: 'Incandescent', i: 'bulb', c: C.orange, rows: ['60 W in', '≈800 lumens of light', '≈90% becomes heat', 'filament ≈ 4,500°F'] },
    { t: 'LED', i: 'bulb', c: C.blue, rows: ['about 9 W in', '≈800 lumens of light', 'runs much cooler', '≈ 85% less energy'] }, { title: 'Same light, very different power', foot: 'Typical US A19 bulbs. Lumens measure light output.' }),

  // ---- Batteries ----
  battery: svg(`${cap('AA alkaline cell')}<rect x="60" y="56" width="180" height="56" rx="8" fill="#2F383D" stroke="${C.steel}" stroke-width="1.5"/><rect x="240" y="72" width="12" height="24" rx="3" fill="${C.steel}"/>
    <rect x="66" y="62" width="168" height="44" rx="5" fill="#252C30"/><rect x="66" y="62" width="120" height="44" rx="5" fill="${C.green}" opacity=".22"><animate attributeName="width" values="160;30;160" dur="6s" repeatCount="indefinite"/></rect>
    ${T(150, 90, 'zinc + manganese dioxide', { size: 10, c: C.text })}${T(256, 66, '+', { size: 14, c: C.red, a: 'start' })}${T(46, 92, '−', { size: 16, c: C.blue })}
    ${T(80, 136, '1.5 V', { size: 13, c: C.amber, mono: true })}${T(80, 150, 'push', { size: 9.5, c: C.muted })}${T(160, 136, '≈2,500 mAh', { size: 13, c: C.blue, mono: true })}${T(160, 150, 'charge stored', { size: 9.5, c: C.muted })}${T(242, 136, '≈3.5 Wh', { size: 13, c: C.green, mono: true })}${T(242, 150, 'energy', { size: 9.5, c: C.muted })}
    ${note('Capacity drops at high current. Values for a typical light load.', 170)}`, '0 0 320 178'),
  battends: svg(`${W('M90 50 H250 V130 H90 Z')}${cell(90, 90, '')}${lamp(250, 90, true, 12)}${dot('M90 130 H250 V50 H90', 9, 4)}
    ${T(14, 140, 'electrons leave −', { a: 'start', size: 10, c: C.blue })}${T(14, 44, 'and return to +', { a: 'start', size: 10, c: C.red })}
    ${note('Engineers draw "conventional current" the other way, + to −.', 162)}`, '0 0 320 170'),
  tanks: svg(`${cap('Cells in series: the volts add up')}${[1, 2, 3].map((n, k) => {
    const x = 40 + k * 100; let g = '';
    for (let i = 0; i < n; i++) { const y = 136 - (i + 1) * 34; g += `<rect x="${x}" y="${y + 4}" width="34" height="30" rx="3" fill="#2F383D" stroke="${C.steel}"/><rect x="${x + 12}" y="${y}" width="10" height="4" fill="${C.steel}"/>${T(x + 17, y + 24, '1.5', { size: 9, c: C.muted, mono: true })}`; }
    return g + `<rect x="${x + 44}" y="70" width="38" height="24" rx="3" fill="#0E1A14" stroke="${C.line}"/>${T(x + 63, 87, (1.5 * n).toFixed(1), { size: 12, c: C.green, mono: true })}${T(x + 63, 154, n + (n > 1 ? ' cells' : ' cell'), { size: 10, c: C.muted })}`;
  }).join('')}${T(160, 172, 'meter reads 1.5 V, 3.0 V, 4.5 V', { size: 9.5, c: C.dim, mono: true })}`, '0 0 320 180'),
  recharge: compare({ t: 'Single-use', i: 'battery', c: C.steel, rows: ['AA alkaline: 1.5 V', 'reaction runs one way', 'when it is used up,', 'recycle it'] },
    { t: 'Rechargeable', i: 'repeat', c: C.green, rows: ['Li-ion: 3.0 to 4.2 V', 'charger runs it backward', 'about 500 to 1,500', 'full cycles in a phone'] }, { title: 'Why some batteries can be refilled', foot: 'Cycle life depends on heat and how full you keep it.' }),

  // ---- Volts, amps, watts ----
  hose: svg(`${cap('Water analogy (only an analogy)')}<rect x="20" y="66" width="190" height="34" rx="6" fill="#23465E" stroke="${C.line}"/>${dot('M28 83 H206', 7, 2.5, '#BFE6FF')}<path d="M210 70 L246 62 L246 104 L210 96 Z" fill="#23465E"/>
    <rect x="256" y="96" width="46" height="60" rx="4" fill="none" stroke="${C.steel}" stroke-width="1.5"/><rect x="258" y="130" width="42" height="24" fill="#2E6E9E"><animate attributeName="height" values="4;24;4" dur="3s" repeatCount="indefinite"/><animate attributeName="y" values="150;130;150" dur="3s" repeatCount="indefinite"/></rect>
    ${T(60, 52, 'volts', { size: 11, c: C.amber, w: 700 })}${T(60, 124, '= pressure (push)', { size: 9.5, c: C.muted })}${T(150, 52, 'amps', { size: 11, c: C.blue, w: 700 })}${T(150, 124, '= flow rate', { size: 9.5, c: C.muted })}${T(279, 52, 'watts', { size: 11, c: C.green, w: 700 })}${T(279, 172, '= fill speed', { size: 9.5, c: C.muted })}`, '0 0 320 180'),
  formula: eq([[['W', 'green'], [' = ', 'muted'], ['V', 'amber'], [' × ', 'muted'], ['A', 'blue']], 'watts = volts × amps',
    [['9 V', 'amber'], [' × ', 'muted'], ['2 A', 'blue'], [' = ', 'muted'], ['18 W', 'green']], [['5 V', 'amber'], [' × ', 'muted'], ['1 A', 'blue'], [' = ', 'muted'], ['5 W', 'green']]], { title: 'Power', foot: 'An old 5 W phone cube vs. an 18 W fast charger.' }),
  charger: blocks(['plug|Wall outlet|120 V AC|amber', 'box|Charger|AC → DC\n5 to 9 V|blue', 'phone|Phone|cell ≈ 4 V|green'], { title: 'What the little box does', foot: 'The phone has its own chip that meters current into the cell.' }),
  usbc: svg(`${cap('USB Power Delivery: they agree before power flows')}${panel(12, 30, 86, 96)}${ico('plug', 55, 56, 24, C.amber)}${T(55, 92, 'Charger', { size: 10.5, w: 650 })}${T(55, 108, '5/9/15/20 V', { size: 9, c: C.amber, mono: true })}
    ${panel(222, 30, 86, 96)}${ico('phone', 265, 56, 24, C.blue)}${T(265, 92, 'Phone', { size: 10.5, w: 650 })}${T(265, 108, 'asks for 9 V', { size: 9, c: C.blue, mono: true })}
    ${arrow(104, 50, 216, 50, C.muted, false)}${T(160, 44, 'I offer 5, 9, 15 V', { size: 9.5, c: C.muted })}${arrow(216, 78, 104, 78, C.muted, false)}${T(160, 72, '9 V please', { size: 9.5, c: C.muted })}${arrow(104, 106, 216, 106, C.green)}${T(160, 100, '9 V, up to 3 A', { size: 9.5, c: C.green, mono: true })}
    ${note('Until they agree, USB-C supplies only 5 V.', 146)}`, '0 0 320 154'),

  // ---- Circuits ----
  openclosed: svg(`<g>${W('M20 40 H140 V140 H20 Z')}${cell(20, 90)}${lamp(140, 90, true, 11)}${dot('M20 140 H140 V40 H20', 8, 4)}${T(80, 166, 'CLOSED: flows', { size: 11, c: C.green, w: 700 })}</g>
    <g transform="translate(160 0)">${W('M55 40 H20 V140 H140 V40 H95')}${cell(20, 90)}${lamp(140, 90, false, 11)}<circle cx="55" cy="40" r="2.6" fill="${C.text}"/><circle cx="95" cy="40" r="2.6" fill="${C.text}"/>${T(75, 30, 'gap', { size: 10, c: C.red })}${T(80, 166, 'OPEN: no flow', { size: 11, c: C.red, w: 700 })}</g>`),
  switch: svg(`${cap('A wall switch breaks the hot (black) wire')}${W('M40 40 H280 V140 H40 Z', C.wire, 2.6)}<rect x="22" y="76" width="36" height="28" fill="${C.bg}"/><circle cx="40" cy="90" r="14" fill="${C.bg}" stroke="${C.text}" stroke-width="1.8"/><path d="M31 90 q4.5 -9 9 0 t9 0" fill="none" stroke="${C.text}" stroke-width="1.8"/>
    ${T(62, 94, '120 V', { size: 10, c: C.amber, mono: true, a: 'start' })}<rect x="140" y="28" width="40" height="22" fill="${C.bg}"/><circle cx="148" cy="40" r="2.6" fill="${C.text}"/><circle cx="172" cy="40" r="2.6" fill="${C.text}"/>
    <line x1="148" y1="40" x2="172" y2="40" stroke="${C.text}" stroke-width="2.4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="0 148 40;0 148 40;-26 148 40;-26 148 40;0 148 40" keyTimes="0;.45;.5;.95;1" dur="4s" repeatCount="indefinite"/></line>
    <g transform="translate(280 90)"><circle r="23" fill="${C.amber}" opacity=".16"><animate attributeName="opacity" values=".16;.16;0;0;.16" keyTimes="0;.45;.5;.95;1" dur="4s" repeatCount="indefinite"/></circle></g>${lamp(280, 90, true)}
    ${T(160, 66, 'switch', { size: 10, c: C.muted })}${T(160, 130, 'white neutral returns', { size: 9.5, c: C.muted })}${T(160, 160, 'switch rated 120 V, 15 A', { size: 9.5, c: C.dim, mono: true })}`, '0 0 320 170'),
  serpar: svg(`<g>${W('M15 40 H145 V140 H15 Z')}${cell(15, 90)}${lamp(60, 40, true, 10)}${lamp(110, 40, true, 10)}${T(80, 166, 'SERIES: one path', { size: 10.5, c: C.amber, w: 700 })}${T(80, 84, 'each bulb', { size: 9, c: C.muted })}${T(80, 96, 'gets part of V', { size: 9, c: C.muted })}</g>
    <g transform="translate(165 0)">${W('M15 40 H140 V140 H15 Z M80 40 V140')}${cell(15, 90)}${lamp(80, 90, true, 10)}${lamp(140, 90, true, 10)}${T(78, 166, 'PARALLEL: own paths', { size: 10.5, c: C.blue, w: 700 })}${T(110, 30, 'each gets full V', { size: 9, c: C.muted })}</g>`),
  short: svg(`${W('M60 40 H260 V140 H60 Z')}${W('M160 40 V140', C.red, 3.4)}${cell(60, 90)}${lamp(260, 90, false)}${dot('M60 140 H160 V40 H60', 14, 1.1, C.red)}
    ${T(160, 24, 'SHORT: a path with almost no resistance', { size: 10.5, c: C.red, w: 700 })}${T(210, 96, 'bulb skipped', { size: 9.5, c: C.muted })}${T(160, 162, 'tiny resistance → huge current → heat', { size: 10, c: C.muted, mono: true })}`, '0 0 320 170'),
};
export function visual(key, fallback = '') {
  if (VISUALS[key]) return VISUALS[key];
  const name = ICON_PATHS[fallback] ? fallback : MAP[fallback] || 'bolt';
  return svg(ico(name, 160, 80, 56, C.steel, 1.4), '0 0 320 160');
}

// ---- Stage 2 ----
Object.assign(VISUALS, {
  outlet: compare({ t: '120 V outlet', i: 'plug', c: C.blue, rows: ['15 or 20 A circuit', 'lamps, TV, chargers', 'microwave, toaster', 'NEMA 5-15 / 5-20'] },
    { t: '240 V outlet', i: 'plug', c: C.amber, rows: ['30 to 50 A circuit', 'clothes dryer (30 A)', 'electric range (40-50 A)', 'EV charger, big AC'] }, { title: 'Two voltages in every US home', foot: '240 V comes from the two 120 V "legs" in your panel.' }),
  acdc: svg(`${T(12, 18, 'AC: back and forth, 60 cycles a second', { a: 'start', size: 10.5, c: C.amber, w: 700 })}<line x1="10" x2="246" y1="62" y2="62" stroke="${C.line}"/>${wave(62, 34, 'amber', 10, 246, 59)}
    ${T(254, 32, '+170 V', { a: 'start', size: 9.5, c: C.muted, mono: true })}${T(254, 66, '0 V', { a: 'start', size: 9.5, c: C.muted, mono: true })}${T(254, 100, '−170 V', { a: 'start', size: 9.5, c: C.muted, mono: true })}
    <circle r="4" cy="62" fill="${C.blue}"><animate attributeName="cx" values="140;180;140" dur="1s" repeatCount="indefinite"/></circle>
    ${T(12, 130, 'DC: one direction, steady', { a: 'start', size: 10.5, c: C.blue, w: 700 })}<line x1="10" y1="150" x2="310" y2="150" stroke="${C.blue}" stroke-width="2.4"/>${dot('M10 150 H310', 6, 3)}
    ${note('"120 V" is an average (RMS); the wave peaks near 170 V.', 174)}`, '0 0 320 180'),
  dc: tiles(['battery|AA cell|1.5 V DC|green', 'phone|Phone cell|≈3.8 V DC|blue', 'computer|Laptop input|≈20 V DC|blue', 'bulb|LED chip|≈3 V DC|amber', 'solar|Solar panel|30-50 V DC|amber', 'car|EV pack|400-800 V DC|green'], { title: 'Things that run on DC', foot: 'Typical values. Every one is fed by a converter or charger.' }),
  outletface: svg(`<rect x="104" y="10" width="112" height="160" rx="10" fill="#D8D3C8" stroke="#9A9488" stroke-width="2"/><rect x="122" y="38" width="76" height="90" rx="26" fill="#CBC5B8"/>
    <rect x="135" y="50" width="11" height="34" rx="2" fill="#2A2A2A"/><rect x="174" y="54" width="9" height="26" rx="2" fill="#2A2A2A"/><path d="M152 114 a8 8 0 0 1 16 0 v8 h-16z" fill="#2A2A2A"/><circle cx="160" cy="146" r="4" fill="#A9A397"/>
    ${T(96, 64, 'NEUTRAL', { a: 'end', size: 10.5, w: 700, c: C.text })}${T(96, 78, 'tall slot, white', { a: 'end', size: 9, c: C.muted })}${T(224, 64, 'HOT', { a: 'start', size: 10.5, w: 700, c: C.orange })}${T(224, 78, 'short slot, black', { a: 'start', size: 9, c: C.muted })}
    ${T(224, 116, 'GROUND', { a: 'start', size: 10.5, w: 700, c: C.green })}${T(224, 130, 'round, bare/green', { a: 'start', size: 9, c: C.muted })}${T(96, 160, 'NEMA 5-15R', { a: 'end', size: 9, c: C.dim, mono: true })}`),
  panel: blocks(['pole|Service drop|120/240 V|amber', 'meter|Meter|counts kWh|blue', 'tools|Breaker\npanel|100-200 A main|blue', 'house|Branch\ncircuits|15-20 A each|green'], { title: 'How power enters a US home', foot: 'Typical sizes. Older homes may have 60 A service.' }),
  wires3: svg(`${cap('Inside a 12/2 cable (20 A circuit)')}${[['#1D1F21', 'HOT', 'black: brings power', 48, C.orange], ['#E6E3DC', 'NEUTRAL', 'white: carries it back', 88, C.text], [C.wire, 'GROUND', 'bare copper: safety path', 128, C.green]].map(([c, t, d, y, tc]) =>
    `<rect x="16" y="${y - 9}" width="150" height="18" rx="9" fill="${c}" stroke="#555" stroke-width="1"/><rect x="166" y="${y - 3}" width="24" height="6" rx="2" fill="${C.wire}"/>${T(200, y - 1, t, { a: 'start', size: 10.5, w: 700, c: tc })}${T(200, y + 12, d, { a: 'start', size: 9, c: C.muted })}`).join('')}
    ${note('14 AWG copper for 15 A circuits, 12 AWG for 20 A (NEC).', 166)}`, '0 0 320 172'),
  breaker: svg(`<rect x="70" y="12" width="120" height="152" rx="6" fill="#4A5358" stroke="#2A3236" stroke-width="2"/>${[0, 1, 2, 3].map(i => {
    const y = 24 + i * 34, trip = i === 2;
    return `<rect x="82" y="${y}" width="96" height="26" rx="3" fill="#262D31"/><rect x="${trip ? 126 : 140}" y="${y + 5}" width="22" height="16" rx="2" fill="#C9CFD3"/>${trip ? `<rect x="${126 + 8}" y="${y + 1}" width="6" height="3" fill="${C.orange}"/>` : ''}${T(90, y + 17, ['15', '20', '15', '20'][i], { a: 'start', size: 10, c: C.text, mono: true })}`;
  }).join('')}
    ${T(200, 32, 'ON', { a: 'start', size: 10.5, c: C.green, w: 700 })}${T(200, 46, 'handle all the way over', { a: 'start', size: 9, c: C.muted })}${T(200, 102, 'TRIPPED', { a: 'start', size: 10.5, c: C.orange, w: 700 })}${T(200, 116, 'handle stops in the', { a: 'start', size: 9, c: C.muted })}${T(200, 128, 'middle. Push OFF,', { a: 'start', size: 9, c: C.muted })}${T(200, 140, 'then ON to reset.', { a: 'start', size: 9, c: C.muted })}
    ${T(62, 90, 'amps', { a: 'end', size: 9, c: C.dim })}`, '0 0 320 176'),
  fuse: svg(`${cap('Glass cartridge fuse')}${[0, 1].map(k => {
    const y = 52 + k * 62, ok = k === 0;
    return `<rect x="70" y="${y}" width="180" height="30" rx="4" fill="#2A3236" opacity=".5" stroke="${C.steel}"/><rect x="52" y="${y - 3}" width="24" height="36" rx="3" fill="${C.steel}"/><rect x="244" y="${y - 3}" width="24" height="36" rx="3" fill="${C.steel}"/>`
      + (ok ? `<line x1="76" x2="244" y1="${y + 15}" y2="${y + 15}" stroke="${C.wire}" stroke-width="2"/>` : `<path d="M76 ${y + 15} H148 M172 ${y + 15} H244" stroke="${C.wire}" stroke-width="2"/><circle cx="150" cy="${y + 15}" r="3" fill="${C.wire}"/><circle cx="170" cy="${y + 15}" r="3" fill="${C.wire}"/><path d="M150 ${y + 8} q10 -6 20 0" stroke="#5A6870" fill="none"/>`)
      + T(12, y + 19, ok ? '≤ 15 A' : '> 15 A', { a: 'start', size: 10.5, c: ok ? C.green : C.red, mono: true }) + T(308, y + 19, ok ? 'intact' : 'blown', { a: 'end', size: 10.5, c: ok ? C.green : C.red, w: 700 });
  }).join('')}${note('Too much current heats the thin strip until it melts.', 170)}`, '0 0 320 176'),
  ampmath: table([['Load', 92, 'start'], ['Watts', 60], ['÷ Volts', 60], ['= Amps', 80]], [
    ['Space heater', '1,500 W', '120 V', ['12.5 A', C.amber]], ['Microwave', '1,200 W', '120 V', ['10 A', C.amber]], [['Same circuit', C.text], '2,700 W', '120 V', ['22.5 A', C.red]], [['Breaker limit', C.muted], '', '', ['15 A', C.green]]],
    { title: 'Amps = watts ÷ volts', foot: '22.5 A is more than 15 A, so the breaker trips.' }),

  // ---- Energy and the bill ----
  speedmiles: compare({ t: 'Watts', i: 'speed', c: C.amber, rows: ['a rate, like mph', 'how fast energy is used', 'right now', '1,000 W = 1 kW'] },
    { t: 'Kilowatt-hours', i: 'meter', c: C.blue, rows: ['an amount, like miles', 'energy used over time', '1 kW for 1 h = 1 kWh', '2 kW for 3 h = 6 kWh'] }, { title: 'Power vs. energy' }),
  meter: svg(`<circle cx="104" cy="88" r="68" fill="#1E2529" stroke="${C.steel}" stroke-width="3"/><circle cx="104" cy="88" r="60" fill="none" stroke="${C.line}"/>
    <rect x="58" y="64" width="92" height="30" rx="3" fill="#0E1A14" stroke="${C.line}"/>${T(104, 85, '42110', { size: 17, c: C.green, mono: true })}${T(104, 112, 'kWh', { size: 10, c: C.muted })}${T(104, 132, 'smart meter', { size: 9, c: C.dim })}
    ${T(190, 54, 'This month', { a: 'start', size: 10, c: C.muted })}${T(190, 72, '42,110 − 41,240', { a: 'start', size: 10, c: C.text, mono: true })}${T(190, 90, '= 870 kWh', { a: 'start', size: 12, c: C.blue, mono: true })}${T(190, 112, '× $0.17 avg.', { a: 'start', size: 10, c: C.text, mono: true })}${T(190, 130, '≈ $148', { a: 'start', size: 12, c: C.green, mono: true })}
    ${note('US average ≈ 17¢/kWh in 2025; it varies a lot by state.', 172)}`, '0 0 320 178'),
  costmath: eq([[['W', 'amber'], [' × ', 'muted'], ['h', 'text'], [' ÷ 1,000 = ', 'muted'], ['kWh', 'blue']], [['kWh', 'blue'], [' × ', 'muted'], ['$/kWh', 'amber'], [' = ', 'muted'], ['cost', 'green']],
    'microwave, 1,000 W for 30 min', [['1,000 × 0.5 ÷ 1,000 = ', 'muted'], ['0.5 kWh', 'blue']], [['0.5 × $0.17 ≈ ', 'muted'], ['9¢', 'green']]], { size: 13, title: 'The cost formula' }),
  hogs: bars([['Central AC', 3500, 'red', '≈3,500 W'], ['Electric dryer', 5000, 'red', '≈5,000 W'], ['Water heater', 4500, 'orange', '≈4,500 W'], ['Space heater', 1500, 'orange', '1,500 W'], ['Fridge (running)', 150, 'amber', '≈150 W'], ['LED bulb', 9, 'green', '9 W'], ['Phone charging', 5, 'green', '≈5 W'], ['TV on standby', 1, 'green', '≈1 W']],
    { title: 'Typical power while running', foot: 'Heating and cooling run for hours, so they dominate the bill.', lw: 110 }),
  billparts: svg(`${cap('A sample monthly bill (900 kWh)')}${(() => {
    const parts = [['Customer charge', 12, C.steel], ['Energy (supply)', 95, C.amber], ['Delivery', 50, C.blue], ['Taxes, fees', 9, C.muted]]; let x = 12, g = '';
    parts.forEach(([l, v, c], i) => { const w = v / 166 * 296; g += `<rect x="${x}" y="34" width="${w - 2}" height="26" rx="2" fill="${c}" opacity=".85"/>` + T(20, 88 + i * 18, l, { a: 'start', size: 10, c: C.text }) + `<rect x="${12}" y="${79 + i * 18}" width="4" height="10" fill="${c}"/>` + T(300, 88 + i * 18, '$' + v, { a: 'end', size: 10, c, mono: true }); x += w; });
    return g;
  })()}<line x1="12" x2="308" y1="158" y2="158" stroke="${C.line}"/>${T(20, 172, 'Total', { a: 'start', size: 10.5, w: 700 })}${T(300, 172, '$166 (≈18¢/kWh)', { a: 'end', size: 10.5, c: C.green, mono: true })}`, '0 0 320 180'),

  // ---- Safety ----
  body: svg(`${cap('Current through the body (60 Hz AC, rough guide)')}<line x1="30" x2="300" y1="60" y2="60" stroke="${C.line}" stroke-width="2"/>
    ${[[1, 'about 1 mA', 'tingle', C.green], [5, '≈5 mA', 'GFCI trips', C.blue], [15, '10-20 mA', 'can\'t let go', C.amber], [100, '≈100 mA', 'heart can stop', C.red]].map(([v, a, d, c], i) => {
      const x = 30 + Math.log10(v) / 2 * 270;
      return `<circle cx="${x}" cy="60" r="5" fill="${c}"/><line x1="${x}" x2="${x}" y1="66" y2="${82 + (i % 2) * 34}" stroke="${c}"/>${T(x, 95 + (i % 2) * 34, a, { size: 10, c, mono: true, a: i === 3 ? 'end' : i === 0 ? 'start' : 'middle' })}${T(x, 108 + (i % 2) * 34, d, { size: 9.5, c: C.muted, a: i === 3 ? 'end' : i === 0 ? 'start' : 'middle' })}`;
    }).join('')}${T(30, 48, '1 mA', { size: 8.5, c: C.dim, mono: true })}${T(165, 48, '10 mA', { size: 8.5, c: C.dim, mono: true })}${T(300, 48, '100 mA', { size: 8.5, c: C.dim, mono: true })}
    ${note('100 mA = 0.1 A. A phone charger can supply 20 times that.', 168)}`, '0 0 320 174'),
  gfci: svg(`<rect x="24" y="12" width="100" height="150" rx="8" fill="#D8D3C8" stroke="#9A9488" stroke-width="2"/>${[0, 1].map(k => `<rect x="${52}" y="${26 + k * 92}" width="9" height="20" rx="2" fill="#2A2A2A"/><rect x="${86}" y="${28 + k * 92}" width="8" height="16" rx="2" fill="#2A2A2A"/><path d="M66 ${52 + k * 92} a7 7 0 0 1 14 0 v5 h-14z" fill="#2A2A2A"/>`).join('')}
    <rect x="44" y="78" width="28" height="16" rx="2" fill="#2A2A2A"/>${T(58, 90, 'TEST', { size: 7.5, c: '#E6E3DC', w: 700 })}<rect x="78" y="78" width="30" height="16" rx="2" fill="#B23A2E"/>${T(93, 90, 'RESET', { size: 7.5, c: '#fff', w: 700 })}
    ${T(140, 34, 'GFCI outlet', { a: 'start', size: 11, w: 700 })}${T(140, 54, 'compares current out on', { a: 'start', size: 9.5, c: C.muted })}${T(140, 67, 'hot with current back', { a: 'start', size: 9.5, c: C.muted })}${T(140, 80, 'on neutral', { a: 'start', size: 9.5, c: C.muted })}
    ${T(140, 104, 'difference ≈ 5 mA', { a: 'start', size: 10.5, c: C.amber, mono: true })}${T(140, 118, '→ cuts power in a', { a: 'start', size: 9.5, c: C.muted })}${T(140, 131, 'fraction of a second', { a: 'start', size: 9.5, c: C.muted })}
    ${T(140, 154, 'Press TEST monthly.', { a: 'start', size: 9.5, c: C.green })}`, '0 0 320 172'),
  strips: compare({ t: 'Unsafe', i: 'x', c: C.red, rows: ['strip into strip', 'heater on a strip', 'cord under a rug', 'frayed or warm cords'] },
    { t: 'Safe', i: 'check', c: C.green, rows: ['one strip per outlet', 'big loads: wall outlet', 'cords in the open', 'replace damaged cords'] }, { title: 'A strip adds outlets, not capacity', foot: 'Everything on one 15 A circuit shares ≈1,800 W total.' }),
  downline: svg(`<line x1="40" y1="30" x2="40" y2="150" stroke="#6B5640" stroke-width="7"/><line x1="22" y1="40" x2="58" y2="40" stroke="#6B5640" stroke-width="4"/>
    <path d="M58 40 C 90 60, 100 120, 112 150" fill="none" stroke="${C.text}" stroke-width="2"/><path d="M112 150 l-8 -6 m8 6 l4 -9 m-4 9 l9 -3" stroke="${C.amber}" stroke-width="2"/>
    <line x1="10" x2="310" y1="150" y2="150" stroke="${C.line}" stroke-width="2"/>${ico('person', 278, 128, 34, C.text)}
    ${arrow(126, 160, 262, 160, C.amber, false)}${arrow(262, 160, 126, 160, C.amber, false)}${T(194, 174, 'at least 35 ft', { size: 10.5, c: C.amber, mono: true })}
    ${T(140, 34, 'Treat every down line as live.', { a: 'start', size: 10.5, w: 700, c: C.red })}${T(140, 50, 'The ground near it can be energized.', { a: 'start', size: 9.5, c: C.muted })}${T(140, 66, 'Call 911 and your utility.', { a: 'start', size: 9.5, c: C.muted })}`, '0 0 320 180'),
  pro: blocks(['lock|Off + lock|breaker off|amber', 'note|Tag|who, when|amber', 'meter|Test|reads 0 V|green', 'wrench|Then work|gloves, PPE|blue'], { title: 'Lockout/tagout: test before touch', foot: 'Check the meter on a known live circuit first.' }),
});

// ---- Stage 3 ----
const magnetBar = (x, y, w, flip) => `<rect x="${x}" y="${y}" width="${w / 2}" height="22" fill="${flip ? '#4A7BA6' : '#B4534A'}"/><rect x="${x + w / 2}" y="${y}" width="${w / 2}" height="22" fill="${flip ? '#B4534A' : '#4A7BA6'}"/>${T(x + w / 4, y + 15, flip ? 'S' : 'N', { size: 11, c: '#fff', w: 700 })}${T(x + w * .75, y + 15, flip ? 'N' : 'S', { size: 11, c: '#fff', w: 700 })}`;
const duckPts = [6, 5.6, 5.4, 5.6, 6.4, 7, 6.2, 4.6, 3.4, 2.8, 2.6, 2.8, 3.4, 4.6, 6.8, 8.8, 9.4, 8.6, 7.4];
Object.assign(VISUALS, {
  magnet: svg(`${T(12, 22, 'Opposite poles attract', { a: 'start', size: 10.5, c: C.green, w: 700 })}${magnetBar(20, 34, 100, false)}${magnetBar(170, 34, 100, false)}${arrow(124, 45, 146, 45, C.green, false)}${arrow(166, 45, 150, 45, C.green, false)}
    ${T(12, 98, 'Like poles repel', { a: 'start', size: 10.5, c: C.red, w: 700 })}${magnetBar(20, 110, 100, false)}${magnetBar(180, 110, 100, true)}${arrow(140, 121, 124, 121, C.red, false)}${arrow(160, 121, 176, 121, C.red, false)}
    ${note('Facing ends: S to N pulls together; S to S (or N to N) pushes apart.', 160)}`, '0 0 320 168'),
  faraday: svg(`${cap('Faraday, 1831: a moving magnet makes current')}${Array.from({ length: 7 }, (_, i) => `<ellipse cx="${150 + i * 12}" cy="84" rx="5" ry="26" fill="none" stroke="${C.wire}" stroke-width="3"/>`).join('')}
    <g><animateTransform attributeName="transform" type="translate" values="0 0;60 0;0 0" dur="2s" repeatCount="indefinite"/>${magnetBar(40, 73, 90, false)}</g>
    ${W('M222 84 H250 V140 H150 V110', C.wire, 2)}<circle cx="200" cy="140" r="18" fill="${C.panel}" stroke="${C.steel}"/>
    <line x1="200" y1="146" x2="200" y2="128" stroke="${C.amber}" stroke-width="2"><animateTransform attributeName="transform" type="rotate" values="-40 200 146;40 200 146;-40 200 146" dur="2s" repeatCount="indefinite"/></line>
    ${T(222, 134, 'meter swings', { size: 9.5, c: C.muted, a: 'start' })}${T(222, 147, 'both ways', { size: 9.5, c: C.muted, a: 'start' })}${T(85, 120, 'in and out', { size: 9.5, c: C.muted })}`, '0 0 320 172'),
  generator: svg(`<g transform="translate(110 88)"><circle r="70" fill="#2A3236" stroke="${C.steel}" stroke-width="2"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-8" y="-66" width="16" height="18" rx="2" fill="${C.wire}" transform="rotate(${i * 45})"/>`).join('')}
    <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.6s" repeatCount="indefinite"/><rect x="-40" y="-12" width="40" height="24" rx="3" fill="#B4534A"/><rect x="0" y="-12" width="40" height="24" rx="3" fill="#4A7BA6"/>${T(-20, 4, 'N', { size: 11, c: '#fff' })}${T(20, 4, 'S', { size: 11, c: '#fff' })}</g></g>
    ${T(196, 34, 'spinning magnet (rotor)', { a: 'start', size: 9.5, c: C.muted })}${T(196, 48, 'copper coils (stator)', { a: 'start', size: 9.5, c: C.wire })}${wave(110, 18, 'amber', 196, 310, 57)}${T(196, 150, 'one turn = one AC cycle', { a: 'start', size: 9.5, c: C.amber })}${T(196, 164, '(for a 2-pole machine)', { a: 'start', size: 9, c: C.dim })}`),
  morespin: eq([[['more voltage from:', 'muted']], [['faster spin', 'amber'], [' × ', 'muted'], ['stronger field', 'blue'], [' × ', 'muted'], ['more turns', 'green']], 'big plant generators at 60 Hz',
    [['2 poles: ', 'muted'], ['3,600 rpm', 'amber']], [['4 poles: ', 'muted'], ['1,800 rpm', 'amber']]], { size: 12.5, title: 'More spin, more power', foot: 'rpm = 120 × 60 Hz ÷ number of poles' }),
  spinners: svg(`${cap('Almost every plant spins a generator')}${[['thermo', 'steam', 'coal, nuclear, gas'], ['water', 'falling water', 'hydro'], ['wind', 'wind', 'wind farms'], ['flame', 'hot gas', 'gas turbines']].map(([i, l, s], k) => {
      const y = 34 + k * 34; return panel(8, y, 118, 28) + ico(i, 24, y + 14, 16, C.amber) + T(38, y + 12, l, { a: 'start', size: 10, w: 650 }) + T(38, y + 23, s, { a: 'start', size: 8.5, c: C.muted }) + `<path d="M126 ${y + 14} C 140 ${y + 14}, 140 94, 152 94" fill="none" stroke="${C.muted}" stroke-width="1.4"/>`;
    }).join('')}${arrow(150, 94, 158, 94, C.muted, false)}${panel(160, 70, 62, 48)}${ico('turbine', 191, 86, 20, C.blue)}${T(191, 110, 'Turbine', { size: 10, w: 650 })}${arrow(224, 94, 240, 94)}${panel(242, 70, 70, 48)}${ico('bolt', 277, 86, 20, C.green)}${T(277, 110, 'Generator', { size: 10, w: 650 })}
    ${note('Solar panels are the big exception: no spinning.', 182)}`, '0 0 320 188'),
  dam: blocks(['water|Reservoir|stored height|blue', 'layers|Dam + gates|controls flow|steel', 'turbine|Turbine|water spins it|blue', 'bolt|Generator|to the grid|green'], { title: 'Hydropower', foot: 'About 6% of US electricity comes from hydro.' }),
  penstock: svg(`<rect x="0" y="54" width="128" height="116" fill="#2E6E9E" opacity=".75"/><polygon points="128,24 156,24 186,170 128,170" fill="#5A6870"/><rect x="0" y="168" width="320" height="12" fill="#2A3236"/>
    <path d="M136 118 L212 160" stroke="#3E4A50" stroke-width="15" stroke-linecap="round"/>${dot('M136 118 L212 160', 5, 1.5, '#BFE6FF')}
    <circle cx="226" cy="160" r="13" fill="none" stroke="${C.steel}" stroke-width="2"/><g><animateTransform attributeName="transform" type="rotate" from="0 226 160" to="360 226 160" dur=".9s" repeatCount="indefinite"/><path d="M213 160 H239 M226 147 V173" stroke="${C.steel}" stroke-width="2"/></g>
    <rect x="246" y="150" width="60" height="18" fill="#2E6E9E" opacity=".6"/>${T(10, 46, 'reservoir', { a: 'start', size: 10.5, c: C.blue, w: 650 })}${T(178, 104, 'penstock (pipe)', { a: 'start', size: 9.5, c: C.text })}${T(248, 140, 'turbine', { a: 'start', size: 9.5, c: C.text })}${T(142, 18, 'dam', { size: 9.5, c: C.muted })}`, '0 0 320 180'),
  coulee: bars([['Grand Coulee (hydro)', 6800, 'blue', '≈6,800 MW'], ['Large nuclear reactor', 1100, 'green', '≈1,100 MW'], ['Big gas plant', 1000, 'orange', '≈500-1,200 MW'], ['Big solar farm', 300, 'amber', '≈100-500 MW'], ['Big wind farm', 250, 'steel', '≈100-500 MW']],
    { title: 'Maximum output (nameplate capacity)', foot: 'Hydro power ≈ 9.8 × flow (m³/s) × drop (m) × ≈0.9 kW', lw: 118 }),
  hydroprocon: compare({ t: 'Strengths', i: 'check', c: C.green, rows: ['renewable', 'ramps in minutes', 'no fuel to buy', 'lasts 50-100 years'] },
    { t: 'Trade-offs', i: 'warning', c: C.orange, rows: ['droughts cut output', 'changes the river', 'blocks fish (salmon)', 'few new sites left'] }, { title: 'Hydropower: the good and the tricky' }),
  pumped: compare({ t: 'Cheap hours', i: 'water', c: C.blue, rows: ['pump water uphill', 'stores energy as height', 'often midday or night', 'uses grid power'] },
    { t: 'Peak hours', i: 'bolt', c: C.green, rows: ['let it flow back down', 'through turbines', 'evening demand peak', 'sells power'] }, { title: 'Pumped storage: a water battery', foot: 'Round trip: about 70-80% of the energy comes back.' }),
  panel1: blocks(['sun|Sunlight|≈1,000 W/m²|amber', 'solar|Silicon PV cells|≈20-23% converted|blue', 'bolt|DC electricity|≈200 W per m²|green'], { title: 'Light straight to electricity', foot: 'Noon, clear sky. A home panel (≈2 m²) is rated ≈400 W.' }),
  photons: svg(`<rect x="40" y="92" width="240" height="22" fill="#1F3550" stroke="#5B7FA6"/><rect x="40" y="114" width="240" height="28" fill="#243E5C" stroke="#5B7FA6"/>${T(290, 106, 'n-type', { a: 'start', size: 9, c: C.muted })}${T(290, 132, 'p-type', { a: 'start', size: 9, c: C.muted })}
    ${[0, 1, 2, 3, 4].map(i => `<circle r="4" fill="${C.amber}"><animateMotion dur="1.4s" begin="-${i * .28}s" repeatCount="indefinite" path="M${60 + i * 50} 20 L${78 + i * 45} 100"/></circle>`).join('')}
    ${W('M40 92 V80 H18 V160 H40 V142', C.wire, 2)}${dot('M40 80 H18 V160 H40', 6, 2)}${T(160, 16, 'photons (light)', { size: 10.5, c: C.amber, w: 650 })}${T(160, 172, 'knocked-loose electrons flow out as DC', { size: 10, c: C.blue })}`, '0 0 320 180'),
  inverter: blocks(['solar|Panels|DC, a few\nhundred volts|amber', 'box|Inverter|DC → AC|blue', 'house|Home + grid|120/240 V AC\n60 Hz|green'], { title: 'The inverter', foot: 'Microinverters do the same job at each panel.' }),
  southsun: svg(`${cap('Best spot in the US')}<line x1="20" x2="300" y1="150" y2="150" stroke="${C.line}" stroke-width="2"/><g transform="translate(130 150) rotate(-32)"><rect x="0" y="-6" width="110" height="8" fill="#1F3550" stroke="#5B7FA6"/></g><line x1="160" y1="150" x2="160" y2="134" stroke="${C.steel}" stroke-width="3"/>
    <path d="M200 150 A 70 70 0 0 0 189 112" fill="none" stroke="${C.amber}" stroke-width="1.5"/>${T(214, 140, 'tilt ≈ latitude', { a: 'start', size: 10, c: C.amber })}${T(214, 154, '(30-40° in most', { a: 'start', size: 9, c: C.muted })}${T(214, 166, 'of the US)', { a: 'start', size: 9, c: C.muted })}
    ${ico('sun', 46, 52, 30, C.amber)}${arrow(64, 64, 124, 104, C.amber, false)}${T(46, 92, 'SOUTH', { size: 10.5, w: 700, c: C.text })}${T(260, 50, 'no shade:', { size: 10, c: C.green })}${T(260, 64, 'shading part of a', { size: 9, c: C.muted })}${T(260, 76, 'panel cuts a lot', { size: 9, c: C.muted })}`, '0 0 320 176'),
  sunday: svg(`${cap('Solar output over one sunny day')}<line x1="20" x2="300" y1="140" y2="140" stroke="${C.line}"/>
    <path d="M90 140 ${Array.from({ length: 41 }, (_, i) => { const x = 90 + i * 3.5; return `L${x} ${(140 - 100 * Math.pow(Math.sin(Math.PI * i / 40), 1.6)).toFixed(1)}`; }).join(' ')} L230 140 Z" fill="${C.amber}" opacity=".25" stroke="${C.amber}" stroke-width="2"/>
    <line x1="20" x2="300" y1="115" y2="115" stroke="${C.blue}" stroke-dasharray="5 4"/>${T(22, 110, 'average ≈ 25% of max', { a: 'start', size: 9.5, c: C.blue, mono: true })}
    ${[['midnight', 20], ['6 am', 90], ['noon', 160], ['6 pm', 230], ['midnight', 300]].map(([t, x]) => T(x, 154, t, { size: 8.5, c: C.dim })).join('')}${note('Cloudy days and winter pull the average down.', 172)}`, '0 0 320 178'),
  wind: svg(`<g transform="translate(110 62)"><polygon points="-3,0 3,0 6,110 -6,110" fill="#C9CFD3"/><rect x="-14" y="-6" width="30" height="12" rx="4" fill="#C9CFD3"/><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="5s" repeatCount="indefinite"/>${[0, 120, 240].map(r => `<path d="M-3 0 L-4 -54 Q0 -58 3 -54 L4 0 Z" fill="#E6EAEC" transform="rotate(${r})"/>`).join('')}</g><circle r="5" fill="${C.steel}"/></g>
    <line x1="20" x2="300" y1="172" y2="172" stroke="${C.line}"/>${T(186, 40, 'New US land turbine', { a: 'start', size: 10, w: 700 })}
    ${[['≈3 MW', 'rated power'], ['≈100 m', 'hub height'], ['≈130 m', 'rotor across'], ['≈35%', 'capacity factor']].map(([v, l], i) => T(186, 62 + i * 26, v, { a: 'start', size: 12, c: C.blue, mono: true }) + T(242, 62 + i * 26, l, { a: 'start', size: 9.5, c: C.muted })).join('')}`, '0 0 320 178'),
  gas: blocks(['flame|Gas turbine|burns gas, spins|orange', 'thermo|Hot exhaust|≈600 °C|amber', 'turbine|Steam turbine|second spin|blue', 'bolt|Up to ≈60%|efficient|green'], { title: 'Combined-cycle gas plant', foot: 'Simple "peaker" gas turbines skip the steam part: ≈35-40%.' }),
  coal: blocks(['layers|Coal|ground to dust|steel', 'flame|Boiler|burns, makes\nsteam|orange', 'turbine|Steam turbine|spins|blue', 'bolt|Generator|≈33-40%\nefficient|green'], { title: 'Coal plant', foot: '≈1 kg of CO₂ per kWh, about twice gas.' }),
  nuclear: blocks(['atom|Fission|uranium splits|green', 'thermo|Heat → steam|in a sealed loop|amber', 'turbine|Turbine|spins|blue', 'bolt|≈1 GW|per reactor|green'], { title: 'Nuclear plant', foot: 'US reactors run ≈90%+ of all hours in a year.' }),
  procon: table([['Source', 66, 'start'], ['CO₂ g/kWh', 66], ['On demand?', 76], ['Note', 96]], [
    ['Gas', ['≈400', C.amber], ['yes', C.green], 'cheap, flexible'], ['Coal', ['≈1,000', C.red], ['slow', C.amber], 'most polluting'], ['Nuclear', ['≈0*', C.green], ['steady', C.amber], 'costly to build'],
    ['Wind', ['≈0*', C.green], ['no', C.red], 'cheap, variable'], ['Solar', ['≈0*', C.green], ['no', C.red], 'daytime only']],
    { title: 'No source is perfect', foot: '*At the plant. Building any plant has some emissions.' }),

  // ---- Storage ----
  duck: svg(`${cap('Demand minus solar, one spring day (California-style)')}<line x1="14" x2="310" y1="150" y2="150" stroke="${C.line}"/><line x1="14" x2="14" y1="28" y2="150" stroke="${C.line}"/>
    <path d="M${duckPts.map((v, i) => `${15 + i * 16} ${(160 - v * 13).toFixed(1)}`).join(' L')}" fill="none" stroke="${C.amber}" stroke-width="2.6" stroke-linejoin="round"/>
    ${T(160, 140, 'belly: midday solar', { size: 9.5, c: C.blue })}${T(240, 30, 'neck: evening ramp', { a: 'end', size: 9.5, c: C.red })}${[['0h', 15], ['6h', 111], ['12h', 207], ['18h', 303]].map(([t, x]) => T(x, 164, t, { size: 8.5, c: C.dim, mono: true })).join('')}
    ${note('Other plants and batteries must ramp up fast after sunset.', 178)}`, '0 0 320 184'),
  bess: svg(`${cap('Grid battery site')}${Array.from({ length: 12 }, (_, i) => { const x = 14 + (i % 6) * 50, y = 34 + Math.floor(i / 6) * 50; return `<rect x="${x}" y="${y}" width="44" height="40" rx="2" fill="#C9CFD3" stroke="#8C979E"/><path d="M${x + 6} ${y + 6} V${y + 34} M${x + 14} ${y + 6} V${y + 34} M${x + 22} ${y + 6} V${y + 34}" stroke="#A9B1B6"/><circle cx="${x + 36}" cy="${y + 8}" r="2" fill="${C.green}"/>`; }).join('')}
    ${T(160, 150, 'each container ≈ 4-5 MWh of lithium-ion cells', { size: 10, c: C.text })}${note('Plus inverters, transformers, cooling and fire systems.', 168)}`, '0 0 320 176'),
  fast: bars([['Battery', 0.2, 'green', '< 1 second'], ['Gas peaker', 600, 'amber', '≈10 minutes'], ['Combined-cycle gas', 3600, 'orange', '≈1 hour (warm)'], ['Coal plant', 28800, 'red', 'hours']],
    { title: 'Time to answer a sudden need (log scale)', foot: 'Batteries respond almost instantly through their inverters.', log: true, lw: 118 }),
  boom: bars([['2020', 1.5, 'steel', '≈1.5 GW'], ['2021', 4.6, 'blue', '≈4.6 GW'], ['2022', 8.8, 'blue', '≈8.8 GW'], ['2023', 16, 'blue', '≈16 GW'], ['2024', 26, 'green', '≈26 GW']],
    { title: 'US utility-scale battery capacity, end of year', foot: 'Rounded, from US EIA data.', lw: 50 }),
  peaker: compare({ t: 'Gas peaker', i: 'factory', c: C.orange, rows: ['runs only at peaks', 'often < 10% of hours', 'costly per kWh', 'burns fuel'] },
    { t: '4-hour battery', i: 'battery', c: C.green, rows: ['charges midday', 'discharges at the peak', 'instant response', 'no fuel'] }, { title: 'Who covers the busiest hours?', foot: 'Pumped hydro still stores the most energy in the US.' }),
});

// ---- Stage 4 ----
Object.assign(VISUALS, {
  towers: blocks(['factory|Power plant|≈13-25 kV|amber', 'tower|Transmission|115-765 kV|red', 'city|Cities|hundreds of\nmiles away|green'], { title: 'The long trip', foot: 'Steel lattice towers carry the highest voltages.' }),
  heatloss: bars([['1× current', 1, 'green', '1× heat'], ['2× current', 4, 'amber', '4× heat'], ['3× current', 9, 'orange', '9× heat'], ['4× current', 16, 'red', '16× heat']],
    { title: 'Heat lost in a wire = current² × resistance', foot: 'Double the amps, four times the loss.', lw: 80 }),
  trick: table([['Send 100 MW at', 120, 'start'], ['Current', 84], ['Heat loss', 92]], [
    ['13,000 V', ['≈7,700 A', C.red], ['≈700×', C.red]], ['345,000 V', ['≈290 A', C.green], ['1× ', C.green]]],
    { title: 'Same power, higher voltage, far less current', foot: 'Simplified one-phase math. Real lines use three phases.' }),
  transformer: svg(`<rect x="110" y="34" width="100" height="104" rx="4" fill="none" stroke="${C.steel}" stroke-width="10"/>
    ${Array.from({ length: 4 }, (_, i) => `<ellipse cx="110" cy="${56 + i * 20}" rx="16" ry="6" fill="none" stroke="${C.wire}" stroke-width="3.5"/>`).join('')}
    ${Array.from({ length: 8 }, (_, i) => `<ellipse cx="210" cy="${48 + i * 11}" rx="16" ry="4" fill="none" stroke="${C.wire}" stroke-width="2.6"/>`).join('')}
    ${T(80, 84, 'primary', { a: 'end', size: 10.5, w: 650 })}${T(80, 98, '4 turns, 120 V', { a: 'end', size: 9.5, c: C.muted, mono: true })}${T(240, 84, 'secondary', { a: 'start', size: 10.5, w: 650 })}${T(240, 98, '8 turns, 240 V', { a: 'start', size: 9.5, c: C.amber, mono: true })}
    ${T(160, 26, 'iron core', { size: 9.5, c: C.muted })}${T(160, 160, 'V out ÷ V in = turns out ÷ turns in', { size: 10, c: C.text, mono: true })}${note('Needs changing current, so it works with AC only.', 176)}`, '0 0 320 182'),
  chain: blocks(['factory|Plant|13-25 kV|amber', 'tools|Step-up\nsubstation|↑|amber', 'tower|Transmission|115-765 kV|red', 'tools|Step-down\nsubstation|↓|blue', 'pole|Distribution|4-35 kV|blue', 'box|Pole or pad\ntransformer|↓|blue', 'house|Home|120/240 V|green'], { title: 'Plant to plug', bh: 76 }),
  usgrids: svg(`${cap('The three US interconnections (lower 48)')}<path d="M14 32 H112 L116 104 L104 150 H14 Z" fill="#2C4A5E" stroke="${C.line}"/><path d="M118 32 H306 V150 H176 L172 120 H124 Z" fill="#34424A" stroke="${C.line}"/><path d="M110 108 H170 L174 156 L140 168 L112 150 Z" fill="#5A4630" stroke="${C.line}"/>
    ${T(62, 88, 'Western', { size: 11, w: 700 })}${T(230, 88, 'Eastern', { size: 11, w: 700 })}${T(142, 140, 'Texas', { size: 10, w: 700 })}${T(142, 152, '(ERCOT)', { size: 8.5, c: C.muted })}
    ${[[116, 60], [117, 104], [172, 118]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 3}" width="6" height="6" fill="${C.amber}"/>`).join('')}${T(306, 172, 'small DC ties link them', { a: 'end', size: 9, c: C.amber })}`, '0 0 320 178'),
  balance: svg(`${cap('Every second: supply = demand')}<polygon points="160,140 148,160 172,160" fill="${C.steel}"/><g><animateTransform attributeName="transform" type="rotate" values="-2 160 140;2 160 140;-2 160 140" dur="3s" repeatCount="indefinite"/><line x1="50" x2="270" y1="140" y2="140" stroke="${C.steel}" stroke-width="3"/>
    ${panel(30, 96, 80, 40)}${ico('factory', 50, 116, 18, C.amber)}${T(84, 112, 'supply', { size: 9.5, c: C.amber })}${T(84, 126, 'MW', { size: 9, c: C.muted, mono: true })}${panel(210, 96, 80, 40)}${ico('city', 230, 116, 18, C.blue)}${T(264, 112, 'demand', { size: 9.5, c: C.blue })}${T(264, 126, 'MW', { size: 9, c: C.muted, mono: true })}</g>
    <rect x="124" y="34" width="72" height="28" rx="3" fill="#0E1A14" stroke="${C.line}"/>${T(160, 54, '60.00 Hz', { size: 13, c: C.green, mono: true })}${T(160, 80, 'frequency shows the balance', { size: 9.5, c: C.muted })}`, '0 0 320 170'),
  freq: svg(`${cap('Grid frequency meter')}<path d="M60 130 A100 100 0 0 1 260 130" fill="none" stroke="${C.line}" stroke-width="10"/><path d="M60 130 A100 100 0 0 1 86 63" fill="none" stroke="${C.red}" stroke-width="10" opacity=".7"/><path d="M234 63 A100 100 0 0 1 260 130" fill="none" stroke="${C.red}" stroke-width="10" opacity=".7"/><path d="M135 33 A100 100 0 0 1 185 33" fill="none" stroke="${C.green}" stroke-width="10" opacity=".8"/>
    <line x1="160" y1="130" x2="160" y2="44" stroke="${C.text}" stroke-width="2.4"><animateTransform attributeName="transform" type="rotate" values="-3 160 130;2 160 130;-1 160 130;3 160 130;-3 160 130" dur="5s" repeatCount="indefinite"/></line><circle cx="160" cy="130" r="5" fill="${C.text}"/>
    ${T(58, 148, '59.3', { size: 9.5, c: C.red, mono: true })}${T(262, 148, '60.7', { size: 9.5, c: C.red, mono: true })}${T(160, 150, '60.00 Hz', { size: 14, c: C.green, mono: true })}
    ${note('Normal swings are tiny. Near 59.3 Hz, Texas starts cutting load.', 172)}`, '0 0 320 178'),
  control: svg(`${cap('A grid control room')}${[0, 1, 2].map(i => `<rect x="${14 + i * 100}" y="30" width="92" height="64" rx="3" fill="#0F1518" stroke="${C.line}"/>`).join('')}
    <path d="M20 80 C 40 76, 50 50, 70 52 S 96 70, 100 64" fill="none" stroke="${C.amber}" stroke-width="2"/><path d="M20 82 C 40 78, 50 54, 70 56 S 96 72, 100 68" fill="none" stroke="${C.blue}" stroke-width="1.5" stroke-dasharray="3 3"/>${T(60, 42, 'forecast vs actual', { size: 8, c: C.muted })}
    ${Array.from({ length: 6 }, (_, i) => `<line x1="${124 + i * 13}" x2="${124 + i * 13}" y1="88" y2="${88 - [30, 42, 24, 36, 46, 20][i]}" stroke="${C.green}" stroke-width="6"/>`).join('')}${T(160, 42, 'plants online', { size: 8, c: C.muted })}
    <rect x="224" y="44" width="72" height="20" rx="2" fill="#0E1A14"/>${T(260, 59, '60.01 Hz', { size: 11, c: C.green, mono: true })}${T(260, 80, 'reserves OK', { size: 9, c: C.green })}
    ${T(160, 146, 'Operators (ISOs, RTOs, utilities) send', { size: 10, c: C.text })}${T(160, 160, 'plants up or down, 24/7. NERC sets the rules.', { size: 10, c: C.text })}`, '0 0 320 170'),
  blackout: svg(`${cap('How rolling blackouts happen')}${[['storm', 'extreme weather'], ['factory', 'plants trip offline'], ['tree', 'lines hit trees']].map(([i, l], k) => { const y = 32 + k * 36; return panel(8, y, 112, 30) + ico(i, 24, y + 15, 16, C.orange) + T(38, y + 19, l, { a: 'start', size: 9.5, w: 600 }) + `<path d="M120 ${y + 15} C 134 ${y + 15}, 134 86, 146 86" fill="none" stroke="${C.muted}" stroke-width="1.4"/>`; }).join('')}
    ${panel(148, 64, 74, 44)}${T(185, 82, 'frequency', { size: 9.5, w: 650 })}${T(185, 97, 'falls', { size: 9.5, c: C.red })}${arrow(224, 86, 236, 86)}${panel(238, 64, 74, 44)}${T(275, 82, 'cut some', { size: 9.5, w: 650 })}${T(275, 97, 'to save all', { size: 9.5, c: C.amber })}
    ${note('Defenses: spare reserves, batteries, demand response.', 152)}`, '0 0 320 160'),
  datacenter: svg(`${cap('Inside a data center')}${Array.from({ length: 2 }, (_, r) => Array.from({ length: 6 }, (_, i) => { const x = 16 + i * 49, y = 30 + r * 64; return `<rect x="${x}" y="${y}" width="42" height="56" rx="2" fill="#1A2023" stroke="${C.line}"/>${Array.from({ length: 6 }, (_, k) => `<rect x="${x + 4}" y="${y + 4 + k * 8.5}" width="34" height="6" fill="#262E32"/><circle cx="${x + 34}" cy="${y + 7 + k * 8.5}" r="1.3" fill="${(i + k + r) % 3 ? C.green : C.blue}"/>`).join('')}`; }).join('')).join('')}
    ${T(160, 172, 'server racks: ≈10 kW each; AI racks up to ≈130 kW', { size: 9.5, c: C.muted, mono: true })}`, '0 0 320 180'),
  gpu: eq(['one AI chip uses ≈700-1,000 W', [['100 MW', 'amber'], [' × 24 h = ', 'muted'], ['2,400 MWh/day', 'blue']], 'a typical US home uses ≈29 kWh/day',
    [['2,400,000 ÷ 29 ≈ ', 'muted'], ['80,000 homes', 'green']]], { size: 13, title: 'Why AI is power-hungry', foot: 'Big AI campuses plan for 1,000 MW or more.' }),
  growth: bars([['2023', 4.4, 'blue', '4.4%'], ['2028 low', 6.7, 'amber', '6.7%'], ['2028 high', 12, 'red', '12%']], { title: 'Data centers: share of US electricity', foot: 'Lawrence Berkeley National Lab, 2024 report.', lw: 70, max: 12 }),
  cool: blocks(['chip|Chips|heat at the chip|red', 'water|Liquid loop|cold plates|blue', 'snow|Chillers or\ncooling towers|move heat out|blue', 'wind|Outside air|heat leaves|steel'], { title: 'Keeping chips cool', foot: 'PUE: total power ÷ IT power. Good sites ≈1.1-1.3.' }),
  newgrid: tiles(['flame|New gas plants||orange', 'solar|Solar farms||amber', 'wind|Wind farms||blue', 'battery|Grid batteries||green', 'tower|New power lines||red', 'atom|Nuclear restart|Three Mile Island 1|green'], { title: 'How utilities are keeping up' }),
});

// ---- Stage 5 ----
Object.assign(VISUALS, {
  threejobs: blocks(['factory|Generation|make power|amber', 'tower|Transmission|move it far\n115-765 kV|red', 'pole|Distribution|deliver it\n4-35 kV|blue'], { title: 'Three jobs in the power business' }),
  owners: bars([['Investor-owned', 68, 'blue', '≈68%'], ['City / public power', 15, 'amber', '≈15%'], ['Co-ops', 13, 'green', '≈13%'], ['Other', 4, 'steel', '≈4%']],
    { title: 'Share of US electricity customers', foot: 'Approximate; varies by data year.', lw: 110, max: 80 }),
  monopoly: blocks(['building|Utility|asks for rates|blue', 'note|Rate case|costs + evidence|amber', 'bank|State PUC|approves or cuts|green', 'receipt|Your rates|set for years|blue'], { title: 'A regulated monopoly' }),
  ratebase: eq([[['Rate base', 'blue'], [' × ', 'muted'], ['allowed return', 'amber'], [' = ', 'muted'], ['profit', 'green']], 'example: $10 B of poles, wires, plants, half paid by shareholders',
    [['$5 B', 'blue'], [' × ', 'muted'], ['9.7%', 'amber'], [' ≈ ', 'muted'], ['$485 M/yr', 'green']]], { size: 13, title: 'How regulated utilities make money', foot: 'Allowed return on equity is often ≈9.5-10%.' }),
  regulators: table([['Who', 64, 'start'], ['Oversees', 228, 'start']], [
    [['FERC', C.blue], 'wholesale power sales, interstate lines'], [['State PUC', C.amber], 'your home\'s rates, local utilities'], [['NERC', C.green], 'reliability rules for the grid'], [['ISO/RTO', C.text], 'runs markets in about 2/3 of the US']],
    { title: 'Who regulates what' }),
  bizmodels: tiles(['house|Home rooftop|≈7-10 kW|amber', 'building|Business rooftop|≈0.1-1 MW|amber', 'solar|Community solar|≈1-5 MW|amber', 'battery|Battery storage|MW-scale|green', 'building|Microgrid|hospital, campus|blue', 'chart|Data center PPA|long contract|blue'], { title: 'Small power businesses', foot: 'Typical project sizes.' }),
  selling: table([['Deal', 90, 'start'], ['You get paid', 202, 'start']], [
    [['Net metering', C.green], '≈ the retail price per kWh credited'], [['Net billing', C.amber], 'less than retail for exported kWh'], [['PPA', C.blue], 'fixed price for 10-25 years'], [['PURPA', C.text], 'utility must buy from qualifying small plants']],
    { title: 'Ways to sell the power', foot: 'Rules differ by state; California moved to net billing in 2023.' }),
  steps: blocks(['pin|Site|land or roof|blue', 'plug|Grid check|capacity?|blue', 'note|Permits +\ninterconnect|apply|amber', 'handshake|Customers\nor PPA|signed|amber', 'bank|Financing|loans, equity|green', 'crane|Build|install|green', 'check|Inspect +\nPTO|switch on|green'], { title: 'From idea to power', bh: 76 }),
  payback: eq([[['payback', 'text'], [' = ', 'muted'], ['upfront cost', 'orange'], [' ÷ ', 'muted'], ['yearly profit', 'green']], [['$200,000', 'orange'], [' ÷ ', 'muted'], ['$25,000/yr', 'green'], [' = ', 'muted'], ['8 years', 'blue']],
    'home rooftop: ≈$2.50-3 per watt · solar farm: ≈$1-1.50 per watt'], { size: 13, title: 'The money math', foot: 'Ignores interest and panel aging, which stretch payback.' }),
  incentives: svg(`${cap('US solar tax credit changes (2025 law)')}<line x1="20" x2="300" y1="80" y2="80" stroke="${C.line}" stroke-width="2"/>
    ${[[40, 'Dec 31, 2025', 'home solar credit', '(30%) ends', C.red], [140, 'Jul 4, 2026', 'start-construction', 'cutoff (business)', C.amber], [240, 'Dec 31, 2027', 'in service, if', 'started after', C.orange]].map(([x, d, a, b, c]) => `<circle cx="${x}" cy="80" r="6" fill="${c}"/>${T(x, 66, d, { size: 9.5, c, mono: true })}${T(x, 100, a, { size: 9, c: C.text })}${T(x, 112, b, { size: 9, c: C.muted })}`).join('')}
    ${T(160, 138, 'Battery storage credits run longer (into the 2030s).', { size: 9.5, c: C.green })}${note('Rules change often: always check current law.', 158)}`, '0 0 320 166'),
  mission: tiles(['house|Rooftop systems|homes, shops|amber', 'solar|Community solar|a solar farm|amber', 'battery|Grid batteries|store, sell later|green', 'building|Hospital microgrid|keeps power on|blue'], { cols: 2, title: 'Start: $1.5 million from investors' }),
  year: tiles(['storm|Hailstorms|damage panels|orange', 'thermo|Heat waves|peak prices|red', 'note|Rule changes|credits, tariffs|amber', 'warning|Blackouts|backup pays|red', 'chip|AI data center|wants 24/7 clean|blue', 'chart|Prices move|plan ahead|steel'], { title: 'Each year brings a surprise' }),
  win: svg(`${cap('Goal: company value $5 million in 8 years')}<line x1="30" x2="300" y1="150" y2="150" stroke="${C.line}"/><line x1="30" x2="30" y1="26" y2="150" stroke="${C.line}"/>
    <line x1="30" x2="300" y1="44" y2="44" stroke="${C.green}" stroke-dasharray="5 4"/>${T(298, 38, '$5.0M goal', { a: 'end', size: 9.5, c: C.green, mono: true })}
    <path d="M30 118 L64 124 L98 114 L132 100 L166 86 L200 72 L234 60 L268 50 L300 42" fill="none" stroke="${C.blue}" stroke-width="2.4"/>${T(34, 112, '$1.5M', { a: 'start', size: 9.5, c: C.blue, mono: true })}
    ${T(64, 140, 'early dip: you spend cash to build', { a: 'start', size: 9, c: C.muted })}${Array.from({ length: 9 }, (_, i) => T(30 + i * 33.75, 162, String(i), { size: 8.5, c: C.dim, mono: true })).join('')}${T(300, 174, 'year', { a: 'end', size: 8.5, c: C.dim })}`, '0 0 320 178'),
});
