// Workshop drawings: realistic top-down parts on an anti-static mat ("Bench view"),
// and standard circuit symbols ("Schematic view"). Everything is plain SVG strings.
// Scale: 24 units = 2.54 mm (one breadboard hole pitch), so 1 mm ≈ 9.45 units.
import { BAND, bands, fmtR } from './parts.js';

const f = n => Math.round(n * 10) / 10;
const ang = (A, B) => Math.atan2(B.y - A.y, B.x - A.x) * 180 / Math.PI;
const dist = (A, B) => Math.hypot(B.x - A.x, B.y - A.y);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- shared gradients ----------
export function defs() {
  const led = (id, c) => `<radialGradient id="led-${id}" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".25" stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity=".55"/></radialGradient>`;
  return `<defs>
  <radialGradient id="g-light" cx=".3" cy=".18" r=".95"><stop offset="0" stop-color="#3A4A55"/><stop offset=".55" stop-color="#26323A"/><stop offset="1" stop-color="#151C21"/></radialGradient>
  <pattern id="p-mat" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#fff" stroke-opacity=".045" stroke-width="1"/></pattern>
  <linearGradient id="g-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3F1EA"/><stop offset="1" stop-color="#DCD8CC"/></linearGradient>
  <linearGradient id="g-lead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8EAEC"/><stop offset=".5" stop-color="#A9AEB3"/><stop offset="1" stop-color="#6E7378"/></linearGradient>
  <linearGradient id="g-res" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0DDB5"/><stop offset=".45" stop-color="#D9BF8C"/><stop offset="1" stop-color="#9E8458"/></linearGradient>
  <linearGradient id="g-resbrown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A6440"/><stop offset="1" stop-color="#4A3020"/></linearGradient>
  <linearGradient id="g-black" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3D40"/><stop offset=".5" stop-color="#1C1E20"/><stop offset="1" stop-color="#0B0C0D"/></linearGradient>
  <radialGradient id="g-captop" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#F4F6F8"/><stop offset=".7" stop-color="#B9BFC5"/><stop offset="1" stop-color="#7E858C"/></radialGradient>
  <radialGradient id="g-glowhalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="g-heat" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF7A1A" stop-opacity=".75"/><stop offset="1" stop-color="#FF3A00" stop-opacity="0"/></radialGradient>
  <linearGradient id="g-cellblue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D6E8C"/><stop offset=".5" stop-color="#244A61"/><stop offset="1" stop-color="#132C3B"/></linearGradient>
  <linearGradient id="g-cellgreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E8C5C"/><stop offset=".5" stop-color="#2F6B3D"/><stop offset="1" stop-color="#173B21"/></linearGradient>
  <linearGradient id="g-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4E7EA"/><stop offset=".5" stop-color="#9DA3A9"/><stop offset="1" stop-color="#5E6469"/></linearGradient>
  <linearGradient id="g-pv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B3F7A"/><stop offset=".5" stop-color="#1B2A5A"/><stop offset="1" stop-color="#101A3C"/></linearGradient>
  ${led('red', '#D8261C')}${led('yellow', '#E8C21A')}${led('green', '#22A845')}${led('blue', '#2A64D8')}${led('white', '#E4E9F2')}
  <filter id="f-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
</defs>`;
}

// Drop shadow under a shape: a dark blurred copy offset down-right (light comes from the top-left).
const shadow = (inner, dx = 3, dy = 5, op = 0.38) => `<g transform="translate(${dx} ${dy})" opacity="${op}" filter="url(#f-soft)" fill="#000" stroke="#000">${inner}</g>`;

// ---------- mat and breadboard ----------
export function mat(w, h) {
  return `<rect width="${w}" height="${h}" fill="url(#g-light)"/><rect width="${w}" height="${h}" fill="url(#p-mat)"/>
  <g opacity=".35" font-family="ui-monospace,monospace" font-size="7" fill="#9FB0BC">${Array.from({ length: Math.floor(h / 47.2) }, (_, i) => `<line x1="0" x2="${i % 2 ? 5 : 9}" y1="${f(i * 47.2)}" y2="${f(i * 47.2)}" stroke="#9FB0BC"/>`).join('')}</g>
  <circle cx="${w - 14}" cy="${h - 14}" r="7" fill="url(#g-steel)" stroke="#222" stroke-width=".8"/><circle cx="${w - 14}" cy="${h - 14}" r="2.5" fill="#555"/>`;
}

export function breadboard(G) {
  const { x0, x1, y0, y1, holes, cols, railX } = G;
  const out = [];
  out.push(shadow(`<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="6"/>`, 4, 7, .5));
  out.push(`<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="6" fill="url(#g-board)" stroke="#BDB8AA"/>`);
  // center trench and rail grooves
  const mid = (cols.e + cols.f) / 2;
  out.push(`<rect x="${mid - 9}" y="${y0 + 4}" width="18" height="${y1 - y0 - 8}" fill="#CFCABC" stroke="#BCB6A6" stroke-width=".6"/>`);
  for (const [k, x] of Object.entries(railX)) {
    const plus = k.endsWith('+');
    const lx = k.startsWith('L') ? (plus ? x + 13 : x - 13) : (plus ? x - 13 : x + 13);
    out.push(`<line x1="${lx}" x2="${lx}" y1="${y0 + 10}" y2="${y1 - 10}" stroke="${plus ? '#D33A2C' : '#2F5FC4'}" stroke-width="2"/>`);
    out.push(`<text x="${lx}" y="${y0 + 9}" text-anchor="middle" font-size="10" font-weight="700" fill="${plus ? '#D33A2C' : '#2F5FC4'}">${plus ? '+' : '−'}</text>`);
  }
  // letters and row numbers
  for (const [c, x] of Object.entries(cols)) out.push(`<text x="${x}" y="${y0 + 13}" text-anchor="middle" font-size="9" fill="#8A8577" font-family="ui-monospace,monospace">${c}</text>`);
  for (let r = 1; r <= G.rows; r++) if (r === 1 || r % 5 === 0) {
    const y = G.rowY(r) + 3;
    out.push(`<text x="${cols.a - 15}" y="${y}" text-anchor="middle" font-size="8" fill="#8A8577" font-family="ui-monospace,monospace">${r}</text><text x="${cols.j + 15}" y="${y}" text-anchor="middle" font-size="8" fill="#8A8577" font-family="ui-monospace,monospace">${r}</text>`);
  }
  // holes: dark square sockets with a light lip
  out.push(`<g fill="#3B3934">${holes.map(hh => `<rect x="${hh.x - 3.4}" y="${hh.y - 3.4}" width="6.8" height="6.8" rx="1"/>`).join('')}</g>`);
  out.push(`<g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".7">${holes.map(hh => `<path d="M${hh.x - 3.4} ${hh.y + 3.9}h6.8"/>`).join('')}</g>`);
  return out.join('');
}

// ---------- parts, bench view ----------
// A metal lead from P to Q (a bent wire leg going into a hole).
const lead = (P, Q, w = 2.6) => `<line x1="${f(P.x)}" y1="${f(P.y)}" x2="${f(Q.x)}" y2="${f(Q.y)}" stroke="url(#g-lead)" stroke-width="${w}" stroke-linecap="round"/><circle cx="${f(Q.x)}" cy="${f(Q.y)}" r="2" fill="#5A5F63"/>`;
const WIRE = { red: ['#D2281E', '#8E1410'], black: ['#26282A', '#060707'], yellow: ['#E8C21A', '#9A7E06'], blue: ['#2F64CC', '#173A80'], green: ['#2F9A48', '#175A27'], orange: ['#EE7A1E', '#9C4808'], white: ['#ECECE6', '#A6A69E'] };

// A flexible insulated wire from A to B with stripped tips. sag bends it like a real jumper.
export function wirePath(A, B, color = 'red', { sag = 0.18, strip = 9, w = 6, glow = 0 } = {}) {
  const [c1, c2] = WIRE[color] || WIRE.red;
  const d = dist(A, B), nx = -(B.y - A.y) / (d || 1), ny = (B.x - A.x) / (d || 1);
  const bend = Math.min(60, d * sag);
  const ux = (B.x - A.x) / (d || 1), uy = (B.y - A.y) / (d || 1);
  const A2 = { x: A.x + ux * strip, y: A.y + uy * strip }, B2 = { x: B.x - ux * strip, y: B.y - uy * strip };
  const C = { x: (A.x + B.x) / 2 + nx * bend, y: (A.y + B.y) / 2 + ny * bend };
  const path = `M${f(A2.x)} ${f(A2.y)} Q${f(C.x)} ${f(C.y)} ${f(B2.x)} ${f(B2.y)}`;
  const hot = glow > 0 ? `<path d="${path}" fill="none" stroke="#FF5A1A" stroke-opacity="${Math.min(1, glow)}" stroke-width="${w + 4}" stroke-linecap="round"/>` : '';
  return shadow(`<path d="${path}" fill="none" stroke-width="${w}" stroke-linecap="round"/>`, 3, 5, .3)
    + `<path d="${path}" fill="none" stroke="${c2}" stroke-width="${w}" stroke-linecap="round"/><path d="${path}" fill="none" stroke="${c1}" stroke-width="${w - 2.2}" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.2" transform="translate(-.8 -.8)"/>`
    + hot + lead(A2, A, 2.4) + lead(B2, B, 2.4);
}

// state: { glow 0..1.6, T °C, burnt, bulge, vented, on, down, sound, swollen, smoke }
export function partArt(cat, A, B, st = {}, opt = {}) {
  const k = cat.kind;
  const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  const a = ang(A, B), L = dist(A, B);
  const hot = st.T > 70 ? `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(18 + Math.min(40, (st.T - 70) / 6))}" fill="url(#g-heat)" opacity="${Math.min(.9, (st.T - 70) / 300)}"/>` : '';
  switch (k) {
    case 'wire': return wirePath(A, B, opt.color || 'red', { glow: st.T > 300 ? (st.T - 300) / 500 : 0 }) + (st.broken && st.melted ? `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="6" fill="#111"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="3" fill="#FF6A1A"/>` : '');
    case 'res': {
      const standing = L < 60;
      const [d1, d2, m] = bands(cat.R);
      const col = [BAND[d1], BAND[d2], m < 0 ? '#C9A227' : BAND[m], '#C9A227'];
      const burnt = st.burnt, brown = burnt || st.T > 250;
      if (standing) {
        return lead(A, M) + lead(M, B) + shadow(`<circle cx="${f(M.x)}" cy="${f(M.y)}" r="11"/>`)
          + `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="11" fill="url(#${brown ? 'g-resbrown' : 'g-res'})" stroke="#7D6745"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="7" fill="none" stroke="${col[0]}" stroke-width="2.4"/>${hot}`;
      }
      const bl = 50, bh = 20;
      const body = `<path d="M${-bl / 2} ${-bh / 2 + 2} q0 -2 4 -2 h${bl - 8} q4 0 4 2 v${bh - 4} q0 2 -4 2 h${-(bl - 8)} q-4 0 -4 -2z"/>`;
      const bx = [-14, -7, 0, 15];
      return lead(A, { x: M.x - Math.cos(a * Math.PI / 180) * bl / 2, y: M.y - Math.sin(a * Math.PI / 180) * bl / 2 }) + lead(B, { x: M.x + Math.cos(a * Math.PI / 180) * bl / 2, y: M.y + Math.sin(a * Math.PI / 180) * bl / 2 })
        + `<g transform="translate(${f(M.x)} ${f(M.y)}) rotate(${f(a)})">${shadow(body)}<g fill="url(#${brown ? 'g-resbrown' : 'g-res'})" stroke="${burnt ? '#2A1A10' : '#7D6745'}" stroke-width=".8">${body}</g>`
        + bx.map((x, i) => `<rect x="${x - 2.4}" y="${-bh / 2 + 1}" width="4.8" height="${bh - 2}" fill="${col[i]}" opacity="${burnt ? .35 : 1}"/>`).join('')
        + `<rect x="${-bl / 2 + 3}" y="${-bh / 2 + 2}" width="${bl - 6}" height="3" rx="1.5" fill="#fff" opacity=".28"/>${burnt ? '<path d="M-6 -4 l5 3 l4 -4 l3 6" stroke="#111" stroke-width="1.5" fill="none"/>' : ''}</g>${hot}`;
    }
    case 'led': {
      const g = st.burnt ? 0 : Math.min(1.6, st.glow || 0);
      const r = 23, fx = Math.cos(a * Math.PI / 180), fy = Math.sin(a * Math.PI / 180);
      const halo = g > 0.02 ? `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r + 6 + 16 * Math.min(1.3, g))}" fill="${cat.glow}" opacity="${f(0.1 + 0.22 * Math.min(1, g))}" filter="url(#f-soft)"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r * 0.7)}" fill="url(#g-glowhalo)" opacity="${f(Math.min(1, g))}"/>` : '';
      // the flat on the rim marks the cathode (b side); the anode (a) has the longer leg
      const flat = `M${f(M.x + fx * r * 0.93 - fy * 10)} ${f(M.y + fy * r * 0.93 + fx * 10)} L${f(M.x + fx * r * 0.93 + fy * 10)} ${f(M.y + fy * r * 0.93 - fx * 10)}`;
      return lead(A, { x: M.x - fx * 6, y: M.y - fy * 6 }, 2.2) + lead(B, { x: M.x + fx * 6, y: M.y + fy * 6 }, 2.2)
        + shadow(`<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r + 2}"/>`, 4, 6, .45)
        + `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r + 2}" fill="${cat.glow}" opacity=".35"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r}" fill="url(#led-${cat.color})" stroke="rgba(0,0,0,.35)"/>`
        + `<path d="${flat}" stroke="#222" stroke-opacity=".55" stroke-width="2.5"/><rect x="${f(M.x - 4)}" y="${f(M.y - 7)}" width="8" height="10" rx="1" fill="#5D6266" opacity=".55"/>`
        + (st.burnt ? `<circle cx="${f(M.x)}" cy="${f(M.y - 2)}" r="7" fill="#2A1C14" opacity=".8"/>` : '')
        + `<ellipse cx="${f(M.x - 7)}" cy="${f(M.y - 9)}" rx="7" ry="4" fill="#fff" opacity=".45"/>` + halo;
    }
    case 'cap': {
      const r = cat.dia * 4.72;
      const fx = Math.cos(a * Math.PI / 180), fy = Math.sin(a * Math.PI / 180);
      const sa = Math.atan2(fy, fx);
      const arc = (r2, a0, a1) => `M${f(M.x + r2 * Math.cos(a0))} ${f(M.y + r2 * Math.sin(a0))} A${r2} ${r2} 0 0 1 ${f(M.x + r2 * Math.cos(a1))} ${f(M.y + r2 * Math.sin(a1))}`;
      const top = st.vented ? `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r * 0.78)}" fill="#4A3A2A"/><path d="M${f(M.x - r * .5)} ${f(M.y)}h${f(r)}M${f(M.x)} ${f(M.y - r * .5)}v${f(r)}" stroke="#C7CCD1" stroke-width="3"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r * 0.3)}" fill="#6B4A2A" opacity=".9"/>`
        : `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r * (st.bulge ? 0.82 : 0.78))}" fill="url(#g-captop)"/><path d="M${f(M.x - r * .45)} ${f(M.y)}h${f(r * .9)}M${f(M.x)} ${f(M.y - r * .45)}v${f(r * .9)}" stroke="#7E858C" stroke-width="1.4"/>${st.bulge ? `<circle cx="${f(M.x - 2)}" cy="${f(M.y - 2)}" r="${f(r * .35)}" fill="#fff" opacity=".5"/>` : ''}`;
      return lead(A, { x: M.x - fx * 8, y: M.y - fy * 8 }, 2.2) + lead(B, { x: M.x + fx * 8, y: M.y + fy * 8 }, 2.2)
        + shadow(`<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r)}"/>`, 5, 8, .5)
        + `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r)}" fill="#1E2A44" stroke="#0E1424"/>`
        + `<path d="${arc(r - 2.5, sa - 0.75, sa + 0.75)}" stroke="#B8C0CC" stroke-width="5" fill="none"/>`
        + [-0.45, 0, 0.45].map(o => `<text x="${f(M.x + (r - 2.5) * Math.cos(sa + o))}" y="${f(M.y + (r - 2.5) * Math.sin(sa + o) + 2.5)}" text-anchor="middle" font-size="7" font-weight="900" fill="#1E2A44">−</text>`).join('')
        + top + hot;
    }
    case 'diode': {
      const bl = 46, bh = 24;
      return lead(A, B, 2.2) + `<g transform="translate(${f(M.x)} ${f(M.y)}) rotate(${f(a)})">${shadow(`<rect x="${-bl / 2}" y="${-bh / 2}" width="${bl}" height="${bh}" rx="6"/>`)}<rect x="${-bl / 2}" y="${-bh / 2}" width="${bl}" height="${bh}" rx="6" fill="url(#g-black)"/><rect x="${bl / 2 - 12}" y="${-bh / 2}" width="6" height="${bh}" fill="#C5CAD0"/><rect x="${-bl / 2 + 4}" y="${-bh / 2 + 3}" width="${bl - 8}" height="3" rx="1.5" fill="#fff" opacity=".18"/></g>${hot}`;
    }
    case 'slide': {
      const on = !!st.on;
      return lead(A, M, 2.2) + lead(B, M, 2.2) + `<g transform="translate(${f(M.x)} ${f(M.y)}) rotate(${f(a)})">${shadow('<rect x="-40" y="-17" width="80" height="34" rx="3"/>')}<rect x="-40" y="-17" width="80" height="34" rx="3" fill="url(#g-steel)" stroke="#555"/><rect x="-26" y="-9" width="52" height="18" rx="2" fill="#2B2E31"/><rect x="${on ? 2 : -24}" y="-12" width="22" height="24" rx="3" fill="url(#g-black)" stroke="#000"/><path d="M${on ? 7 : -19} -8v16M${on ? 11 : -15} -8v16M${on ? 15 : -11} -8v16" stroke="#555" stroke-width="1.2"/></g>`
        + `<text x="${f(M.x)}" y="${f(M.y + 30)}" text-anchor="middle" font-size="9" fill="#C9D3DA" font-family="ui-monospace,monospace">${on ? 'ON' : 'OFF'}</text>`;
    }
    case 'button': {
      const d = st.down;
      return lead(A, M, 2.2) + lead(B, M, 2.2) + shadow(`<rect x="${f(M.x - 28)}" y="${f(M.y - 28)}" width="56" height="56" rx="4"/>`)
        + `<rect x="${f(M.x - 28)}" y="${f(M.y - 28)}" width="56" height="56" rx="4" fill="url(#g-black)" stroke="#000"/><rect x="${f(M.x - 24)}" y="${f(M.y - 24)}" width="48" height="48" rx="3" fill="url(#g-steel)" opacity=".9"/>`
        + `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${d ? 14 : 16}" fill="#1A1B1C" stroke="#000"/><circle cx="${f(M.x - 4)}" cy="${f(M.y - 4)}" r="5" fill="#fff" opacity="${d ? .08 : .18}"/>`;
    }
    case 'buzzer': {
      const r = 56, sound = st.sound;
      return lead(A, M, 2.2) + lead(B, M, 2.2) + shadow(`<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r}"/>`, 5, 8, .5)
        + `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r}" fill="url(#g-black)" stroke="#000"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r - 6}" fill="none" stroke="#333"/>`
        + `<rect x="${f(M.x - 34)}" y="${f(M.y - 16)}" width="68" height="32" rx="3" fill="#ECECE6"/><text x="${f(M.x)}" y="${f(M.y - 4)}" text-anchor="middle" font-size="7" fill="#333" font-family="system-ui">REMOVE SEAL</text><text x="${f(M.x)}" y="${f(M.y + 6)}" text-anchor="middle" font-size="7" fill="#333" font-family="system-ui">AFTER WASHING</text>`
        + `<circle cx="${f(M.x)}" cy="${f(M.y + 30)}" r="5" fill="#000"/><text x="${f(A.x + (M.x - A.x) * 0.3)}" y="${f(A.y + (M.y - A.y) * 0.3 - 8)}" text-anchor="middle" font-size="13" font-weight="900" fill="#ddd">+</text>`
        + (sound ? `<g fill="none" stroke="#9FD8FF" stroke-width="2" opacity=".75" class="buzzwave"><path d="M${f(M.x + r + 6)} ${f(M.y - 14)} q8 14 0 28"/><path d="M${f(M.x + r + 14)} ${f(M.y - 22)} q12 22 0 44"/></g>` : '');
    }
    case 'lamp': {
      const g = st.burnt ? 0 : Math.min(1.6, st.glow || 0), r = 20;
      const halo = g > 0.03 ? `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r + 10 + 18 * Math.min(1.2, g))}" fill="#FFD98A" opacity="${f(0.12 + 0.25 * Math.min(1, g))}" filter="url(#f-soft)"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="${f(r * 0.8)}" fill="url(#g-glowhalo)" opacity="${f(Math.min(1, g))}"/>` : '';
      return lead(A, M, 2.2) + lead(B, M, 2.2) + shadow(`<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r + 4}"/>`, 4, 6, .45)
        + `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r + 4}" fill="url(#g-steel)" stroke="#555"/><circle cx="${f(M.x)}" cy="${f(M.y)}" r="${r}" fill="#EDEFF2" fill-opacity=".55" stroke="#9AA2A8"/>`
        + `<path d="M${f(M.x - 8)} ${f(M.y + 4)} q2 -8 4 0 t4 0 t4 0 t4 0" fill="none" stroke="${g > 0.03 ? '#FFF2C0' : st.burnt ? '#333' : '#6A5A40'}" stroke-width="1.6"/>${st.burnt ? `<path d="M${f(M.x - 2)} ${f(M.y - 2)}l4 4" stroke="#111" stroke-width="2"/>` : ''}`
        + `<ellipse cx="${f(M.x - 7)}" cy="${f(M.y - 8)}" rx="6" ry="3.5" fill="#fff" opacity=".55"/>` + halo
        + `<text x="${f(M.x)}" y="${f(M.y + r + 15)}" text-anchor="middle" font-size="8" fill="#C9D3DA" font-family="ui-monospace,monospace">${esc(cat.short.replace('Bulb ', ''))}</text>`;
    }
    case 'contact': {
      // a coil spring (battery contact) or a soldered splice
      const fx = Math.cos(a * Math.PI / 180), fy = Math.sin(a * Math.PI / 180);
      const bad = (st.R ?? cat.R) > 0.3 || st.open;
      if (cat.short === 'Splice') {
        const q = st.quality || 'good';
        const col = q === 'good' ? '#D9DDE0' : q === 'cold' ? '#8C8F88' : '#7A5A3A';
        return lead(A, B, 3) + `<g transform="translate(${f(M.x)} ${f(M.y)}) rotate(${f(a)})">${shadow('<rect x="-22" y="-9" width="44" height="18" rx="9"/>')}<rect x="-22" y="-9" width="44" height="18" rx="9" fill="${st.sleeve ? '#1A1A1A' : col}" stroke="#333"/>${st.sleeve ? '<rect x="-18" y="-6" width="36" height="3" rx="1.5" fill="#fff" opacity=".15"/>' : `<ellipse cx="-4" cy="-3" rx="10" ry="3" fill="#fff" opacity="${q === 'good' ? .7 : .15}"/>`}</g>`;
      }
      const coils = Array.from({ length: 6 }, (_, i) => `<ellipse cx="${-15 + i * 6}" cy="0" rx="4" ry="13" fill="none" stroke="${bad ? '#9AA58C' : '#C9CED3'}" stroke-width="2.4"/>`).join('');
      return lead(A, { x: M.x - fx * 18, y: M.y - fy * 18 }, 2.4) + lead(B, { x: M.x + fx * 18, y: M.y + fy * 18 }, 2.4)
        + `<g transform="translate(${f(M.x)} ${f(M.y)}) rotate(${f(a)})">${shadow('<rect x="-20" y="-14" width="40" height="28" rx="6"/>', 3, 5, .3)}${coils}${bad ? '<g fill="#DDE8C8" opacity=".85"><circle cx="-8" cy="-6" r="4"/><circle cx="4" cy="7" r="5"/><circle cx="10" cy="-8" r="3"/><circle cx="-2" cy="2" r="3"/></g><g fill="#6FA06A" opacity=".7"><circle cx="-6" cy="8" r="2.5"/><circle cx="8" cy="2" r="2"/></g>' : ''}</g>`;
    }
    case 'ctrl': {
      return lead(A, M, 2.4) + lead(B, M, 2.4) + `<g transform="translate(${f(M.x)} ${f(M.y)})">${shadow('<rect x="-46" y="-30" width="92" height="60" rx="5"/>', 4, 7, .5)}<rect x="-46" y="-30" width="92" height="60" rx="5" fill="#E9ECEE" stroke="#777"/><rect x="-40" y="-24" width="80" height="18" rx="2" fill="#1E3A4C"/><text x="0" y="-11" text-anchor="middle" font-size="9" fill="#9FE3FF" font-family="ui-monospace,monospace">${st.on ? 'CHARGING' : 'PWM 10A'}</text>`
        + `<text x="0" y="6" text-anchor="middle" font-size="7" fill="#333" font-family="system-ui">SOLAR CHARGE CONTROLLER</text><g font-size="6.5" fill="#333" font-family="system-ui" text-anchor="middle"><text x="-26" y="22">PV</text><text x="0" y="22">BATT</text><text x="26" y="22">LOAD</text></g><circle cx="38" cy="-1" r="3" fill="${st.on ? '#5AE07A' : '#334'}"/></g>`;
    }
    case 'load': {
      return lead(A, M, 2.4) + lead(B, M, 2.4) + `<g transform="translate(${f(M.x)} ${f(M.y)})">${shadow('<rect x="-44" y="-26" width="88" height="52" rx="4"/>', 4, 7, .5)}<rect x="-44" y="-26" width="88" height="52" rx="4" fill="#3A4045" stroke="#111"/><text x="0" y="-8" text-anchor="middle" font-size="8" font-weight="700" fill="#DDE" font-family="system-ui">${esc(cat.short.toUpperCase())}</text><text x="0" y="6" text-anchor="middle" font-size="7" fill="#9AA" font-family="system-ui">${esc(cat.spec)}</text><circle cx="32" cy="14" r="3" fill="${(st.T || 0) >= 0 ? '#5AE07A' : '#333'}"/></g>`;
    }
    case 'fuse': {
      return lead(A, M, 2.2) + lead(B, M, 2.2) + shadow(`<circle cx="${f(M.x)}" cy="${f(M.y)}" r="40"/>`)
        + `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="40" fill="url(#g-black)" stroke="#000"/><text x="${f(M.x)}" y="${f(M.y - 4)}" text-anchor="middle" font-size="10" font-weight="700" fill="#ddd" font-family="system-ui">${cat.mark || 'T 500mA'}</text><text x="${f(M.x)}" y="${f(M.y + 10)}" text-anchor="middle" font-size="8" fill="#999" font-family="system-ui">250V</text>`
        + (st.blown ? `<circle cx="${f(M.x)}" cy="${f(M.y)}" r="40" fill="#3A1A0A" opacity=".5"/><text x="${f(M.x)}" y="${f(M.y + 26)}" text-anchor="middle" font-size="8" font-weight="900" fill="#FF8A5A" font-family="system-ui">OPEN</text>` : '');
    }
  }
  return '';
}

// Off-board parts, drawn in the tray above the board (scaled down so they fit on a phone).
// Returns { svg, a: {x,y}, b: {x,y} } where a/b are the ends of their leads' wire roots.
export function trayArt(cat, X, Y, st = {}) {
  const k = cat.kind;
  if (k === 'aa2') {
    const cell = (y, flip) => `<g transform="translate(${X - 62} ${Y + y})"><rect width="124" height="34" rx="6" fill="url(#g-cellgreen)" stroke="#0A1A0E"/><rect x="${flip ? 0 : 108}" width="16" height="34" rx="5" fill="url(#g-steel)"/><text x="${flip ? 70 : 54}" y="15" text-anchor="middle" font-size="10" font-weight="800" fill="#EAF2EC" font-family="system-ui">ALKALINE AA</text><text x="${flip ? 70 : 54}" y="27" text-anchor="middle" font-size="8" fill="#C9DACC" font-family="system-ui">LR6 · 1.5V ${flip ? '−' : '+'}</text></g>`;
    const on = st.enabled !== false;
    return {
      svg: shadow(`<rect x="${X - 72}" y="${Y - 8}" width="144" height="98" rx="8"/>`, 4, 7, .5) + `<rect x="${X - 72}" y="${Y - 8}" width="144" height="98" rx="8" fill="#151617" stroke="#000"/>` + cell(2, false) + cell(42, true)
        + `<rect x="${X + 40}" y="${Y + 80}" width="26" height="12" rx="2" fill="#333"/><rect x="${on ? X + 53 : X + 42}" y="${Y + 81}" width="11" height="10" rx="2" fill="#777"/><text x="${X + 30}" y="${Y + 90}" text-anchor="end" font-size="8" fill="#AAB" font-family="system-ui">${on ? 'ON' : 'OFF'}</text>`,
      a: { x: X - 50, y: Y + 90 }, b: { x: X - 30, y: Y + 90 }, hit: { x: X - 72, y: Y - 8, w: 144, h: 104 },
    };
  }
  if (k === 'v9') {
    return {
      svg: shadow(`<rect x="${X - 40}" y="${Y}" width="80" height="96" rx="6"/>`, 4, 7, .5) + `<rect x="${X - 40}" y="${Y}" width="80" height="96" rx="6" fill="url(#g-cellblue)" stroke="#0A1520"/><rect x="${X - 40}" y="${Y + 60}" width="80" height="36" rx="0" fill="#D7DCE0" opacity=".92"/>`
        + `<text x="${X}" y="${Y + 30}" text-anchor="middle" font-size="22" font-weight="900" fill="#fff" font-family="system-ui">9V</text><text x="${X}" y="${Y + 46}" text-anchor="middle" font-size="8" fill="#CFE0EA" font-family="system-ui">ALKALINE · 6LR61</text><text x="${X}" y="${Y + 82}" text-anchor="middle" font-size="7" fill="#333" font-family="system-ui">Do not short or recharge</text>`
        + `<rect x="${X - 30}" y="${Y - 14}" width="60" height="18" rx="3" fill="#111"/>`,
      a: { x: X - 16, y: Y - 6 }, b: { x: X + 16, y: Y - 6 }, hit: { x: X - 40, y: Y - 14, w: 80, h: 110 },
    };
  }
  if (k === 'li18650') {
    const sw = st.swollen, vent = st.vented;
    return {
      svg: shadow(`<rect x="${X - 74}" y="${Y + 10}" width="148" height="52" rx="8"/>`, 4, 7, .5) + `<rect x="${X - 74}" y="${Y + 10}" width="148" height="52" rx="8" fill="#151617"/>`
        + `<rect x="${X - 62}" y="${Y + 16}" width="124" height="40" rx="${sw ? 18 : 7}" fill="${vent ? '#3A2A20' : '#2F5E9E'}" stroke="#0B1A2E"/><text x="${X}" y="${Y + 33}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="system-ui">INR18650 3000mAh</text><text x="${X}" y="${Y + 46}" text-anchor="middle" font-size="8" fill="#D9E6F7" font-family="system-ui">Li-ion 3.6V · 15A</text><rect x="${X + 52}" y="${Y + 22}" width="10" height="28" rx="3" fill="url(#g-steel)"/>`
        + (st.T > 50 ? `<rect x="${X - 62}" y="${Y + 16}" width="124" height="40" rx="7" fill="#FF5A1A" opacity="${Math.min(.6, (st.T - 50) / 80)}"/>` : ''),
      a: { x: X - 30, y: Y + 62 }, b: { x: X - 10, y: Y + 62 }, hit: { x: X - 74, y: Y + 10, w: 148, h: 56 },
    };
  }
  if (k === 'motor') {
    const ang2 = (st.spin || 0) % 360;
    return {
      svg: shadow(`<rect x="${X - 36}" y="${Y + 10}" width="72" height="60" rx="10"/>`, 4, 7, .5) + `<rect x="${X - 36}" y="${Y + 10}" width="72" height="60" rx="10" fill="url(#g-steel)" stroke="#444"/><rect x="${X - 36}" y="${Y + 54}" width="72" height="16" rx="4" fill="#E6E1D3" stroke="#999"/>`
        + `<circle cx="${X}" cy="${Y + 6}" r="5" fill="#CCC" stroke="#555"/><g transform="translate(${X} ${Y + 6}) rotate(${f(ang2)})"><path d="M0 0 L-30 -6 L-30 6Z M0 0 L30 -6 L30 6Z" fill="#E8E8E8" stroke="#777" opacity=".85"/></g>`
        + `<text x="${X}" y="${Y + 40}" text-anchor="middle" font-size="9" font-weight="700" fill="#333" font-family="system-ui">RF-130</text><text x="${X}" y="${Y + 66}" text-anchor="middle" font-size="7" fill="#555" font-family="system-ui">${st.rpm ? Math.round(st.rpm).toLocaleString('en-US') + ' rpm' : '3V DC'}</text>`,
      a: { x: X - 16, y: Y + 72 }, b: { x: X + 16, y: Y + 72 }, hit: { x: X - 36, y: Y - 20, w: 72, h: 92 },
    };
  }
  if (k === 'panel') {
    const cells = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) cells.push(`<rect x="${X - 70 + i * 23.4}" y="${Y + 4 + j * 30}" width="22" height="28" fill="url(#g-pv)" stroke="#0A1230"/><path d="M${X - 70 + i * 23.4 + 7} ${Y + 4 + j * 30}v28M${X - 70 + i * 23.4 + 15} ${Y + 4 + j * 30}v28" stroke="#C9D0DC" stroke-width=".6" opacity=".7"/>`);
    return {
      svg: shadow(`<rect x="${X - 74}" y="${Y}" width="148" height="68" rx="3"/>`, 4, 7, .5) + `<rect x="${X - 74}" y="${Y}" width="148" height="68" rx="3" fill="#D5D9DE" stroke="#888"/>` + cells.join('')
        + `<rect x="${X - 74}" y="${Y}" width="148" height="68" rx="3" fill="#fff" opacity="${f(0.05 + 0.12 * Math.min(1, (st.irr ?? 1000) / 1000))}"/>`
        + `<rect x="${X + 22}" y="${Y + 56}" width="50" height="11" rx="2" fill="#0E1418" opacity=".8"/><text x="${X + 47}" y="${Y + 64}" text-anchor="middle" font-size="7" fill="#DDE" font-family="ui-monospace,monospace">${cat.mark || ''}</text>`,
      a: { x: X - 20, y: Y + 70 }, b: { x: X, y: Y + 70 }, hit: { x: X - 74, y: Y, w: 148, h: 72 },
    };
  }
  if (k === 'psu') {
    const on = st.on;
    return {
      svg: shadow(`<rect x="${X - 66}" y="${Y + 2}" width="132" height="70" rx="6"/>`, 4, 7, .5) + `<rect x="${X - 66}" y="${Y + 2}" width="132" height="70" rx="6" fill="#2A2F33" stroke="#0E1012"/>`
        + `<text x="${X}" y="${Y + 16}" text-anchor="middle" font-size="8" fill="#9AA6AE" font-family="system-ui" letter-spacing="1">BENCH SUPPLY OUTPUT</text>`
        + `<circle cx="${X - 30}" cy="${Y + 44}" r="13" fill="#B3261C" stroke="#5A0F0A" stroke-width="2"/><circle cx="${X - 30}" cy="${Y + 44}" r="5" fill="#3A0A06"/><circle cx="${X + 30}" cy="${Y + 44}" r="13" fill="#1A1A1A" stroke="#000" stroke-width="2"/><circle cx="${X + 30}" cy="${Y + 44}" r="5" fill="#000"/>`
        + `<circle cx="${X}" cy="${Y + 44}" r="5" fill="${on ? (st.cc ? '#FF5A3A' : '#5AE07A') : '#333'}"/><text x="${X}" y="${Y + 64}" text-anchor="middle" font-size="7" fill="#9AA6AE" font-family="system-ui">${on ? (st.cc ? 'CC' : 'CV') : 'OUT OFF'}</text>`,
      a: { x: X - 30, y: Y + 58 }, b: { x: X + 30, y: Y + 58 }, hit: { x: X - 66, y: Y + 2, w: 132, h: 70 },
    };
  }
  if (k === 'xfmr') {
    return {
      svg: shadow(`<rect x="${X - 56}" y="${Y}" width="112" height="78" rx="6"/>`, 4, 7, .5) + `<rect x="${X - 56}" y="${Y}" width="112" height="78" rx="6" fill="#D9D4C6" stroke="#8C8676"/><rect x="${X - 44}" y="${Y + 8}" width="88" height="28" rx="3" fill="#C7C1B0"/>`
        + `<text x="${X}" y="${Y + 20}" text-anchor="middle" font-size="9" font-weight="800" fill="#333" font-family="system-ui">CLASS 2 TRANSFORMER</text><text x="${X}" y="${Y + 31}" text-anchor="middle" font-size="7.5" fill="#444" font-family="system-ui">PRI 120V 60Hz · SEC 16V 10VA</text>`
        + `<circle cx="${X - 20}" cy="${Y + 56}" r="8" fill="url(#g-steel)" stroke="#555"/><path d="M${X - 25} ${Y + 56}h10" stroke="#444" stroke-width="2"/><circle cx="${X + 20}" cy="${Y + 56}" r="8" fill="url(#g-steel)" stroke="#555"/><path d="M${X + 15} ${Y + 56}h10" stroke="#444" stroke-width="2"/>`
        + `<text x="${X}" y="${Y + 60}" text-anchor="middle" font-size="7" fill="#555" font-family="system-ui">16V~</text>`,
      a: { x: X - 20, y: Y + 64 }, b: { x: X + 20, y: Y + 64 }, hit: { x: X - 56, y: Y, w: 112, h: 80 },
    };
  }
  if (k === 'chime') {
    const ring = st.ring;
    return {
      svg: shadow(`<rect x="${X - 60}" y="${Y}" width="120" height="76" rx="10"/>`, 4, 7, .5) + `<rect x="${X - 60}" y="${Y}" width="120" height="76" rx="10" fill="#F2F0EA" stroke="#A9A496"/>`
        + `<rect x="${X - 46}" y="${Y + 14}" width="92" height="9" rx="3" fill="url(#g-steel)"/><rect x="${X - 40}" y="${Y + 30}" width="80" height="9" rx="3" fill="url(#g-steel)"/><rect x="${X - 8}" y="${Y + 8}" width="16" height="40" rx="4" fill="#3A3D40" transform="${ring ? `rotate(-12 ${X} ${Y + 28})` : ''}"/>`
        + `<text x="${X}" y="${Y + 62}" text-anchor="middle" font-size="8" fill="#555" font-family="system-ui">CHIME · 16V AC</text>`
        + (ring ? `<g fill="none" stroke="#7FD3FF" stroke-width="2" opacity=".8"><path d="M${X + 64} ${Y + 18} q10 18 0 36"/><path d="M${X + 72} ${Y + 10} q14 26 0 52"/></g>` : ''),
      a: { x: X - 20, y: Y + 76 }, b: { x: X + 20, y: Y + 76 }, hit: { x: X - 60, y: Y, w: 120, h: 80 },
    };
  }
  if (k === 'lead12') {
    const big = cat.Ah > 20;
    return {
      svg: shadow(`<rect x="${X - 62}" y="${Y + 4}" width="124" height="74" rx="5"/>`, 4, 7, .5) + `<rect x="${X - 62}" y="${Y + 4}" width="124" height="74" rx="5" fill="${big ? '#1E2124' : '#2A2D30'}" stroke="#000"/><rect x="${X - 62}" y="${Y + 4}" width="124" height="14" rx="5" fill="#34383C"/>`
        + `<rect x="${X - 48}" y="${Y - 4}" width="16" height="12" rx="2" fill="#B3261C"/><rect x="${X + 32}" y="${Y - 4}" width="16" height="12" rx="2" fill="#2A2A2A" stroke="#555"/><text x="${X - 40}" y="${Y + 30}" text-anchor="middle" font-size="12" font-weight="900" fill="#E05A4A">+</text><text x="${X + 40}" y="${Y + 30}" text-anchor="middle" font-size="12" font-weight="900" fill="#AAB">−</text>`
        + `<text x="${X}" y="${Y + 44}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#EEE" font-family="system-ui">${cat.label || (big ? '12V 45Ah · 450 CCA' : 'SLA 12V 7Ah AGM')}</text><text x="${X}" y="${Y + 58}" text-anchor="middle" font-size="7" fill="#AAB" font-family="system-ui">${cat.sub || (big ? 'LEAD-ACID · GROUP 35' : 'Cycle 14.4–15.0V · Standby 13.5–13.8V')}</text>`
        + (st.T > 45 ? `<rect x="${X - 62}" y="${Y + 4}" width="124" height="74" rx="5" fill="#FF5A1A" opacity="${Math.min(.5, (st.T - 45) / 80)}"/>` : ''),
      a: { x: X - 40, y: Y + 6 }, b: { x: X + 40, y: Y + 6 }, hit: { x: X - 62, y: Y - 4, w: 124, h: 84 },
    };
  }
  if (k === 'phonebat') {
    const sw = st.swollen;
    return {
      svg: shadow(`<rect x="${X - 40}" y="${Y + 2}" width="80" height="86" rx="4"/>`, 4, 7, .5) + `<rect x="${X - 40}" y="${Y + 2}" width="80" height="86" rx="${sw ? 16 : 4}" fill="#B9BEC3" stroke="#666"/><rect x="${X - 36}" y="${Y + 6}" width="72" height="54" rx="2" fill="#D5D9DD"/>`
        + `<text x="${X}" y="${Y + 22}" text-anchor="middle" font-size="7.5" font-weight="800" fill="#333" font-family="system-ui">Li-ion Polymer</text><text x="${X}" y="${Y + 33}" text-anchor="middle" font-size="7" fill="#333" font-family="system-ui">3.7V 3200mAh</text><text x="${X}" y="${Y + 43}" text-anchor="middle" font-size="7" fill="#333" font-family="system-ui">12.3Wh</text><text x="${X}" y="${Y + 54}" text-anchor="middle" font-size="6" fill="#A33" font-family="system-ui">Do not puncture</text>`
        + `<rect x="${X - 14}" y="${Y + 62}" width="28" height="22" rx="2" fill="#C9822A"/><rect x="${X - 9}" y="${Y + 78}" width="18" height="8" rx="1" fill="#222"/>`,
      a: { x: X - 30, y: Y + 88 }, b: { x: X + 30, y: Y + 88 }, hit: { x: X - 40, y: Y, w: 80, h: 92 },
    };
  }
  return { svg: '', a: { x: X, y: Y }, b: { x: X, y: Y }, hit: { x: X - 30, y: Y, w: 60, h: 60 } };
}

// Smoke puffs rising from a point (CSS-animated, removed after a few seconds).
export const smoke = (P, n = 4) => `<g class="smoke" pointer-events="none">${Array.from({ length: n }, (_, i) => `<circle cx="${f(P.x + (i - n / 2) * 6)}" cy="${f(P.y)}" r="${8 + i * 2}" fill="#B9BDC1" style="animation-delay:${i * 0.25}s"/>`).join('')}</g>`;
export const spark = P => `<g class="spark" pointer-events="none"><circle cx="${f(P.x)}" cy="${f(P.y)}" r="16" fill="#FFF4C2"/><path d="M${f(P.x)} ${f(P.y - 22)}v44M${f(P.x - 22)} ${f(P.y)}h44M${f(P.x - 15)} ${f(P.y - 15)}l30 30M${f(P.x + 15)} ${f(P.y - 15)}l-30 30" stroke="#FFE27A" stroke-width="2.5"/></g>`;

// ---------- schematic symbols ----------
// Drawn black on paper, along the A→B line. Body is ~44 units long, leads fill the rest.
export function symbol(cat, A, B, st = {}, label = '') {
  const L = dist(A, B), a = ang(A, B), body = Math.min(44, Math.max(20, L - 8));
  const s = body / 44;
  const k = cat.kind || cat;
  const S = 'stroke="#141414" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  let g = '';
  switch (k) {
    case 'wire': return `<line x1="${f(A.x)}" y1="${f(A.y)}" x2="${f(B.x)}" y2="${f(B.y)}" stroke="#141414" stroke-width="2"/>`;
    case 'res': g = `<path ${S} d="M-22 0 l4 -8 l7 16 l7 -16 l7 16 l7 -16 l7 16 l3 -8"/>`; break;
    case 'led': case 'diode':
      g = `<path ${S} d="M-12 -12 L10 0 L-12 12 Z M10 -12 V12"/>` + (k === 'led' ? `<path ${S} stroke-width="1.6" d="M2 -14 l8 -9 m-4 0 h4 v4 M10 -12 l8 -9 m-4 0 h4 v4"/>` + (st.glow > 0.05 ? `<circle r="10" fill="${cat.glow}" opacity="${Math.min(.5, st.glow / 2)}"/>` : '') : ''); break;
    case 'cap': g = `<path ${S} d="M-4 -14 V14"/><path ${S} d="M7 -14 Q2 0 7 14"/><text x="-14" y="-10" font-size="11" font-weight="700" fill="#141414">+</text>`; break;
    case 'psu': g = `<circle r="15" ${S}/><text x="-5" y="-3" font-size="10" font-weight="700" fill="#141414">+</text><text x="-4" y="10" font-size="10" font-weight="700" fill="#141414">−</text>`; break;
    case 'aa2': case 'v9': case 'li18650': case 'cell': case 'lead12': case 'phonebat':
      g = `<path ${S} d="M-14 -14 V14 M-8 -7 V7 M2 -14 V14 M8 -7 V7"/><text x="-24" y="-10" font-size="11" font-weight="700" fill="#141414">+</text>`; break;
    case 'slide': g = st.on ? `<path ${S} d="M-14 0 H14"/><circle cx="-14" r="2.5" fill="#141414"/><circle cx="14" r="2.5" fill="#141414"/>` : `<path ${S} d="M-14 0 L12 -12"/><circle cx="-14" r="2.5" fill="#141414"/><circle cx="14" r="2.5" fill="#141414"/>`; break;
    case 'button': g = `<circle cx="-14" r="2.5" fill="#141414"/><circle cx="14" r="2.5" fill="#141414"/><path ${S} d="M-16 ${st.down ? -3 : -10} H16 M0 ${st.down ? -3 : -10} V-20 M-6 -20 H6"/>`; break;
    case 'fuse': g = `<rect x="-16" y="-6" width="32" height="12" ${S}/><path ${S} d="M-16 0 H16"/>`; break;
    case 'buzzer': g = `<path ${S} d="M-12 -10 H-4 V10 H-12 Z M-4 -10 L10 -18 V18 L-4 10"/><text x="-24" y="-12" font-size="11" font-weight="700" fill="#141414">+</text>`; break;
    case 'motor': g = `<circle r="15" ${S}/><text y="5" text-anchor="middle" font-size="15" font-weight="700" fill="#141414" font-family="system-ui">M</text>`; break;
    case 'panel': case 'solar': g = `<circle r="16" ${S}/><path ${S} d="M-6 -9 V9 M0 -5 V5"/><path ${S} stroke-width="1.5" d="M-26 -26 l9 9 m0 -5 v5 h-5 M-18 -30 l9 9 m0 -5 v5 h-5"/>`; break;
    case 'lamp': g = `<circle r="14" ${S}/><path ${S} d="M-10 -10 L10 10 M10 -10 L-10 10"/>`; break;
    case 'ac': case 'xfmr': g = `<circle r="15" ${S}/><path ${S} d="M-9 0 q4.5 -10 9 0 t9 0"/>`; break;
    case 'chime': g = `<rect x="-14" y="-12" width="28" height="24" ${S}/><path ${S} d="M-8 6 q8 -18 16 0"/>`; break;
    case 'ctrl': g = `<rect x="-18" y="-12" width="36" height="24" ${S}/><text y="4" text-anchor="middle" font-size="9" font-weight="700" fill="#141414" font-family="system-ui">CC</text>`; break;
    case 'load': g = `<rect x="-16" y="-9" width="32" height="18" ${S}/>`; break;
    case 'contact': g = st.open ? `<path ${S} d="M-8 0 H-2 M2 0 H8"/>` : `<path ${S} d="M-8 0 H8"/>`; break;
    case 'meterA': case 'meterV': g = `<circle r="15" ${S}/><text y="5" text-anchor="middle" font-size="15" font-weight="700" fill="#141414" font-family="system-ui">${k === 'meterA' ? 'A' : 'V'}</text>`; break;
    default: g = `<rect x="-16" y="-9" width="32" height="18" ${S}/>`;
  }
  const P1 = { x: A.x + (B.x - A.x) * (0.5 - body / 2 / (L || 1)), y: A.y + (B.y - A.y) * (0.5 - body / 2 / (L || 1)) };
  const P2 = { x: A.x + (B.x - A.x) * (0.5 + body / 2 / (L || 1)), y: A.y + (B.y - A.y) * (0.5 + body / 2 / (L || 1)) };
  const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  const up = Math.abs(a) > 60 && Math.abs(a) < 120;
  const lab = label ? `<text x="${f(M.x + (up ? 22 : 0))}" y="${f(M.y + (up ? 4 : -24))}" text-anchor="${up ? 'start' : 'middle'}" font-size="10" fill="#1A3E8C" font-family="ui-monospace,monospace">${esc(label)}</text>` : '';
  const dead = st.burnt || st.vented || st.blown ? `<path d="M${f(M.x - 10)} ${f(M.y - 10)}l20 20m0 -20l-20 20" stroke="#C42A1C" stroke-width="2.5"/>` : '';
  return `<line x1="${f(A.x)}" y1="${f(A.y)}" x2="${f(P1.x)}" y2="${f(P1.y)}" stroke="#141414" stroke-width="2"/><line x1="${f(P2.x)}" y1="${f(P2.y)}" x2="${f(B.x)}" y2="${f(B.y)}" stroke="#141414" stroke-width="2"/>`
    + `<g transform="translate(${f(M.x)} ${f(M.y)}) rotate(${f(a)}) scale(${f(s)})">${g}</g>` + lab + dead;
}

// ---------- parts drawer icons (side view, so you see legs and markings) ----------
export function drawerIcon(cat) {
  const k = cat.kind;
  const wrap = (inner, vb = '0 0 80 56') => `<svg viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
  switch (k) {
    case 'res': {
      const [d1, d2, m] = bands(cat.R), col = [BAND[d1], BAND[d2], m < 0 ? '#C9A227' : BAND[m], '#C9A227'];
      return wrap(`<line x1="2" y1="28" x2="78" y2="28" stroke="#A9AEB3" stroke-width="2"/><rect x="22" y="19" width="36" height="18" rx="7" fill="url(#g-res)" stroke="#7D6745"/>${[28, 34, 40, 51].map((x, i) => `<rect x="${x - 2}" y="19" width="4" height="18" fill="${col[i]}"/>`).join('')}`);
    }
    case 'led': return wrap(`<line x1="33" y1="34" x2="33" y2="56" stroke="#A9AEB3" stroke-width="2"/><line x1="47" y1="34" x2="47" y2="50" stroke="#A9AEB3" stroke-width="2"/><path d="M28 34 V14 a12 12 0 0 1 24 0 V34 Z" fill="url(#led-${cat.color})" stroke="rgba(0,0,0,.4)"/><rect x="26" y="32" width="28" height="4" rx="1" fill="url(#led-${cat.color})"/><line x1="52" y1="14" x2="52" y2="34" stroke="#222" stroke-opacity=".5" stroke-width="2"/><text x="20" y="52" font-size="9" fill="#C9D3DA" font-family="system-ui">+</text><text x="54" y="50" font-size="9" fill="#C9D3DA" font-family="system-ui">−</text>`);
    case 'cap': return wrap(`<line x1="34" y1="44" x2="34" y2="56" stroke="#A9AEB3" stroke-width="2"/><line x1="46" y1="44" x2="46" y2="52" stroke="#A9AEB3" stroke-width="2"/><rect x="24" y="6" width="32" height="38" rx="4" fill="#1E2A44" stroke="#0E1424"/><rect x="46" y="6" width="9" height="38" fill="#B8C0CC"/><text x="50.5" y="20" text-anchor="middle" font-size="8" font-weight="900" fill="#1E2A44">−</text><text x="50.5" y="34" text-anchor="middle" font-size="8" font-weight="900" fill="#1E2A44">−</text><ellipse cx="40" cy="7" rx="16" ry="3" fill="url(#g-captop)"/>`);
    case 'diode': return wrap(`<line x1="2" y1="28" x2="78" y2="28" stroke="#A9AEB3" stroke-width="2"/><rect x="25" y="20" width="30" height="16" rx="4" fill="url(#g-black)"/><rect x="47" y="20" width="4" height="16" fill="#C5CAD0"/>`);
    case 'slide': return wrap(`<rect x="16" y="20" width="48" height="20" rx="2" fill="url(#g-steel)" stroke="#555"/><rect x="24" y="10" width="14" height="14" rx="2" fill="url(#g-black)"/><line x1="26" y1="40" x2="26" y2="54" stroke="#A9AEB3" stroke-width="2"/><line x1="40" y1="40" x2="40" y2="54" stroke="#A9AEB3" stroke-width="2"/><line x1="54" y1="40" x2="54" y2="54" stroke="#A9AEB3" stroke-width="2"/>`);
    case 'button': return wrap(`<rect x="22" y="16" width="36" height="28" rx="3" fill="url(#g-black)"/><rect x="32" y="6" width="16" height="12" rx="3" fill="#222"/><line x1="26" y1="44" x2="26" y2="54" stroke="#A9AEB3" stroke-width="2"/><line x1="54" y1="44" x2="54" y2="54" stroke="#A9AEB3" stroke-width="2"/>`);
    case 'buzzer': return wrap(`<rect x="20" y="8" width="40" height="34" rx="6" fill="url(#g-black)"/><line x1="34" y1="42" x2="34" y2="56" stroke="#A9AEB3" stroke-width="2"/><line x1="46" y1="42" x2="46" y2="52" stroke="#A9AEB3" stroke-width="2"/><text x="26" y="22" font-size="10" fill="#ddd" font-family="system-ui">+</text>`);
    case 'fuse': return wrap(`<rect x="22" y="8" width="36" height="34" rx="12" fill="url(#g-black)"/><text x="40" y="29" text-anchor="middle" font-size="8" fill="#ddd" font-family="system-ui">${(cat.mark || '500mA').replace('ATO ', '')}</text><line x1="32" y1="42" x2="32" y2="54" stroke="#A9AEB3" stroke-width="2"/><line x1="48" y1="42" x2="48" y2="54" stroke="#A9AEB3" stroke-width="2"/>`);
    case 'lamp': return wrap(`<rect x="30" y="36" width="20" height="14" fill="url(#g-steel)"/><circle cx="40" cy="22" r="15" fill="#EDEFF2" fill-opacity=".6" stroke="#9AA2A8"/><path d="M34 24 q2 -6 3 0 t3 0 t3 0" fill="none" stroke="#6A5A40" stroke-width="1.4"/>`);
    case 'contact': return wrap(cat.short === 'Splice' ? `<line x1="4" y1="28" x2="76" y2="28" stroke="#C88A4A" stroke-width="3"/><rect x="26" y="20" width="28" height="16" rx="8" fill="#D9DDE0"/>` : Array.from({ length: 6 }, (_, i) => `<ellipse cx="${22 + i * 7}" cy="28" rx="4.5" ry="14" fill="none" stroke="#C9CED3" stroke-width="2.4"/>`).join(''));
    case 'ctrl': return wrap(`<rect x="10" y="8" width="60" height="40" rx="4" fill="#E9ECEE" stroke="#777"/><rect x="16" y="13" width="48" height="12" rx="2" fill="#1E3A4C"/><text x="40" y="22" text-anchor="middle" font-size="7" fill="#9FE3FF" font-family="ui-monospace,monospace">PWM 10A</text>`);
    case 'wire': return wrap(`<path d="M10 40 Q40 0 70 40" fill="none" stroke="#8E1410" stroke-width="6" stroke-linecap="round"/><path d="M10 40 Q40 0 70 40" fill="none" stroke="#D2281E" stroke-width="4" stroke-linecap="round"/><line x1="4" y1="46" x2="10" y2="40" stroke="#A9AEB3" stroke-width="2.4"/><line x1="70" y1="40" x2="76" y2="46" stroke="#A9AEB3" stroke-width="2.4"/>`);
    case 'aa2': return wrap(`<rect x="6" y="10" width="68" height="38" rx="4" fill="#151617"/><rect x="10" y="13" width="56" height="15" rx="3" fill="url(#g-cellgreen)"/><rect x="14" y="30" width="56" height="15" rx="3" fill="url(#g-cellgreen)"/><text x="38" y="24" text-anchor="middle" font-size="7" fill="#fff" font-family="system-ui">AA 1.5V</text>`);
    case 'v9': return wrap(`<rect x="24" y="8" width="32" height="44" rx="3" fill="url(#g-cellblue)"/><rect x="24" y="36" width="32" height="16" fill="#D7DCE0"/><text x="40" y="28" text-anchor="middle" font-size="12" font-weight="900" fill="#fff" font-family="system-ui">9V</text><rect x="28" y="2" width="24" height="7" rx="1" fill="#111"/>`);
    case 'li18650': return wrap(`<rect x="8" y="16" width="64" height="24" rx="5" fill="#2F5E9E"/><rect x="66" y="21" width="6" height="14" rx="2" fill="url(#g-steel)"/><text x="38" y="31" text-anchor="middle" font-size="7" fill="#fff" font-family="system-ui">18650</text>`);
    case 'motor': return wrap(`<rect x="22" y="12" width="36" height="32" rx="6" fill="url(#g-steel)" stroke="#444"/><rect x="22" y="36" width="36" height="8" rx="2" fill="#E6E1D3"/><line x1="40" y1="2" x2="40" y2="12" stroke="#BBB" stroke-width="3"/>`);
    case 'panel': return wrap(`<rect x="6" y="12" width="68" height="32" fill="#D5D9DE"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${8 + i * 11}" y="14" width="10" height="28" fill="url(#g-pv)"/>`).join('')}`);
  }
  return wrap('');
}

export { fmtR };
