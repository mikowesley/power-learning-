// Little animated pictures for lesson cards. Unknown keys fall back to emoji.
const e = (x) => `<div class="bigemoji">${x}</div>`;
export const svg = (body, vb = '0 0 320 180') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const electrons = (path, n = 8, dur = 3, color = '#8CF6FF') => Array.from({ length: n }, (_, i) =>
  `<circle r="5" fill="${color}"><animateMotion dur="${dur}s" repeatCount="indefinite" begin="-${(dur / n) * i}s" path="${path}"/></circle>`).join('');
const loopPath = 'M60 40 H260 V140 H60 Z';
const bulb = (x, y, on = true, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${on ? '<circle r="38" fill="#FFE45C" opacity=".35"><animate attributeName="r" values="32;42;32" dur="1.6s" repeatCount="indefinite"/></circle>' : ''}<circle r="22" fill="${on ? '#FFF6B0' : '#C9CFE0'}" stroke="#fff" stroke-width="3"/><rect x="-10" y="18" width="20" height="14" rx="3" fill="#9AA3B5"/><path d="M-10 2 L-5 -8 L0 6 L5 -8 L10 2" stroke="${on ? '#FF8C00' : '#777'}" stroke-width="3" fill="none"/></g>`;
const batt = (x, y, rot = 0, label = '') => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-34" y="-18" width="68" height="36" rx="8" fill="#1FA35C" stroke="#0B5C30" stroke-width="3"/><rect x="20" y="-18" width="14" height="36" rx="4" fill="#2B2B2B"/><rect x="34" y="-8" width="6" height="16" rx="2" fill="#ccc"/><text x="-20" y="7" font-size="20" font-weight="900" fill="#fff">−</text><text x="22" y="7" font-size="18" font-weight="900" fill="#fff">+</text>${label ? `<text x="0" y="6" font-size="13" font-weight="900" text-anchor="middle" fill="#E5FFF0">${label}</text>` : ''}</g>`;

export const VISUALS = {
  atom: svg(`<circle cx="160" cy="90" r="16" fill="#FF5DA2"/><circle cx="153" cy="85" r="6" fill="#FF9BC6"/>
    ${[0, 60, 120].map(r => `<ellipse cx="160" cy="90" rx="95" ry="30" fill="none" stroke="#5A51B5" stroke-width="3" transform="rotate(${r} 160 90)"/>`).join('')}
    ${[0, 60, 120].map((r, i) => `<g transform="rotate(${r} 160 90)"><circle r="7" fill="#3DE0FF"><animateMotion dur="${2 + i * .5}s" repeatCount="indefinite" path="M65 90 A95 30 0 1 0 255 90 A95 30 0 1 0 65 90"/></circle></g>`).join('')}
    <text x="250" y="170" font-size="14" fill="#BDB6EE" font-weight="800">electron →</text>`),
  flow: svg(`<rect x="10" y="70" width="300" height="40" rx="20" fill="#E8833A"/><rect x="10" y="78" width="300" height="8" rx="4" fill="#FFC08A" opacity=".6"/>
    ${electrons('M20 90 H300', 10, 4)}<text x="160" y="140" text-anchor="middle" font-size="15" fill="#BDB6EE" font-weight="800">electrons flowing = current</text>`),
  loop: svg(`<path d="${loopPath}" fill="none" stroke="#E8833A" stroke-width="10" stroke-linejoin="round"/>${batt(60, 90, -90)}${bulb(260, 90)}${electrons('M60 40 V140 H260 V40 Z', 12, 5)}`),
  bulb: svg(`${bulb(110, 90, true, 1.6)}<g transform="translate(230 90)"><circle r="34" fill="#E9F6FF" stroke="#fff" stroke-width="3"/><text y="10" text-anchor="middle" font-size="30">LED</text></g><text x="110" y="165" text-anchor="middle" fill="#FFB27A" font-size="13" font-weight="800">🔥 hot filament</text><text x="230" y="165" text-anchor="middle" fill="#8CF6FF" font-size="13" font-weight="800">❄️ cool + efficient</text>`),
  battery: svg(`${batt(160, 90, 0, '')}<g transform="translate(160 90)"><rect x="-26" y="-12" width="40" height="24" rx="4" fill="#4BE38A" opacity=".6"><animate attributeName="width" values="40;10;40" dur="3s" repeatCount="indefinite"/></rect></g><text x="160" y="150" text-anchor="middle" fill="#BDB6EE" font-size="15" font-weight="800">chemical energy inside 🧪</text>`),
  battends: svg(`<path d="M90 60 H250 V130 H90" fill="none" stroke="#E8833A" stroke-width="8"/>${batt(90, 95, -90)}${bulb(250, 95, true, .8)}${electrons('M90 130 H250 V60 H90', 8, 4)}<text x="40" y="140" fill="#3DE0FF" font-weight="900" font-size="14">out of −</text><text x="40" y="58" fill="#FF8C42" font-weight="900" font-size="14">into +</text>`),
  tanks: svg(`<g transform="translate(60 0)"><rect x="0" y="110" width="50" height="50" rx="6" fill="#3DE0FF"/><text x="25" y="175" text-anchor="middle" fill="#BDB6EE" font-size="12" font-weight="800">1.5 V</text></g>
    <g transform="translate(140 0)"><rect x="0" y="60" width="50" height="50" rx="6" fill="#3DE0FF"/><rect x="0" y="110" width="50" height="50" rx="6" fill="#3DE0FF"/><text x="25" y="175" text-anchor="middle" fill="#BDB6EE" font-size="12" font-weight="800">3 V</text></g>
    <g transform="translate(220 0)"><rect x="0" y="10" width="50" height="50" rx="6" fill="#3DE0FF"/><rect x="0" y="60" width="50" height="50" rx="6" fill="#3DE0FF"/><rect x="0" y="110" width="50" height="50" rx="6" fill="#3DE0FF"/><text x="25" y="175" text-anchor="middle" fill="#BDB6EE" font-size="12" font-weight="800">4.5 V</text></g>
    <path d="M110 150 q10 -5 20 0" stroke="#fff" fill="none"/>`),
  recharge: e('🔋➡️🪫<br>🔌➡️🔋'),
  hose: svg(`<rect x="20" y="70" width="200" height="40" rx="20" fill="#2BB7E0"/>${electrons('M30 90 H210', 7, 2.5, '#E9FBFF')}<path d="M220 80 L260 70 L260 110 L220 100 Z" fill="#2BB7E0"/>
    <rect x="262" y="110" width="44" height="50" rx="6" fill="none" stroke="#fff" stroke-width="3"/><rect x="265" y="130" width="38" height="27" fill="#3DE0FF"><animate attributeName="height" values="5;27;5" dur="3s" repeatCount="indefinite"/><animate attributeName="y" values="152;130;152" dur="3s" repeatCount="indefinite"/></rect>
    <text x="60" y="50" fill="#FFD23F" font-weight="900" font-size="14">volts = pressure</text><text x="40" y="140" fill="#3DE0FF" font-weight="900" font-size="14">amps = flow</text><text x="230" y="40" fill="#4BE38A" font-weight="900" font-size="14">watts = fill speed</text>`),
  formula: `<div class="bigemoji" style="font-size:2rem;font-weight:900;letter-spacing:0;line-height:1.5"><span style="color:#4BE38A">Watts</span> = <span style="color:#FFD23F">Volts</span> × <span style="color:#3DE0FF">Amps</span><br><span style="font-size:1.4rem">9 V × 2 A = 18 W ⚡</span></div>`,
  charger: e('🔌 120 V ➡️ 🧱 ➡️ 📱 ~4 V'),
  usbc: e('🔌💬📱<br><span style="font-size:1.4rem">"Can I get 9 volts?" "Sure!"</span>'),
  openclosed: svg(`<g><path d="M20 40 H140 V140 H20 Z" fill="none" stroke="#E8833A" stroke-width="7"/>${bulb(140, 90, true, .7)}${electrons('M20 140 V40 H140 V140 Z', 8, 4)}<text x="80" y="170" text-anchor="middle" fill="#4BE38A" font-weight="900" font-size="14">CLOSED ✅</text></g>
    <g transform="translate(160 0)"><path d="M20 40 H60 M90 40 H140 V140 H20 V40" fill="none" stroke="#E8833A" stroke-width="7"/>${bulb(140, 90, false, .7)}<text x="75" y="35" fill="#FF5A6A" font-size="18" font-weight="900">gap!</text><text x="80" y="170" text-anchor="middle" fill="#FF5A6A" font-weight="900" font-size="14">OPEN ❌</text></g>`),
  switch: e('🎚️ ➡️ 💡'),
  serpar: svg(`<g><path d="M15 40 H145 V140 H15 Z" fill="none" stroke="#E8833A" stroke-width="6"/>${bulb(60, 40, true, .5)}${bulb(110, 40, true, .5)}<text x="80" y="170" text-anchor="middle" fill="#FFD23F" font-weight="900" font-size="14">SERIES: 1 path</text></g>
    <g transform="translate(165 0)"><path d="M15 40 H140 V140 H15 Z M80 40 V140" fill="none" stroke="#E8833A" stroke-width="6"/>${bulb(80, 90, true, .55)}${bulb(140, 90, true, .55)}<text x="78" y="170" text-anchor="middle" fill="#3DE0FF" font-weight="900" font-size="14">PARALLEL: many</text></g>`),
  short: svg(`<path d="M60 40 H260 V140 H60 Z M160 40 V140" fill="none" stroke="#E8833A" stroke-width="8"/>${batt(60, 90, -90)}${bulb(260, 90, false)}${electrons('M60 40 V140 H160 V40 Z', 14, 1.2, '#FF8C8C')}
    <text x="160" y="25" text-anchor="middle" fill="#FF5A6A" font-weight="900" font-size="16">🔥 SHORTCUT! 🔥</text>`),
};
export function visual(key, fallback = '⚡') { return VISUALS[key] || e(fallback); }

// ---- Stage 2 ----
const wave = (y, amp, color, w = 300) => { let d = `M10 ${y}`; for (let x = 10; x <= w; x += 5) d += ` L${x} ${y - amp * Math.sin((x - 10) / 22)}`; return `<path d="${d}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`; };
Object.assign(VISUALS, {
  outlet: e('🔌 = 120 V<br><span style="font-size:2.2rem">🧺🔥 = 240 V</span>'),
  acdc: svg(`<text x="12" y="30" fill="#FFD23F" font-weight="900" font-size="15">AC: back and forth</text>${wave(70, 30, '#FFD23F')}
    <circle r="7" fill="#8CF6FF"><animate attributeName="cx" values="120;200;120" dur="1s" repeatCount="indefinite"/><animate attributeName="cy" values="70;70;70" dur="1s" repeatCount="indefinite"/></circle>
    <text x="12" y="135" fill="#3DE0FF" font-weight="900" font-size="15">DC: one way</text><line x1="10" y1="160" x2="300" y2="160" stroke="#3DE0FF" stroke-width="5"/>${electrons('M10 160 H300', 6, 3)}`),
  dc: e('🔋📱💻💡☀️<br><span style="font-size:1.6rem">all DC ➡️➡️➡️</span>'),
  outletface: svg(`<rect x="100" y="10" width="120" height="160" rx="18" fill="#FFFDF7" stroke="#CFC6B4" stroke-width="3"/><rect x="120" y="40" width="80" height="90" rx="30" fill="#F2EEE6"/>
    <rect x="133" y="51" width="14" height="38" rx="3" fill="#333"/><rect x="173" y="55" width="14" height="30" rx="3" fill="#333"/><path d="M152 115 a8 8 0 0 1 16 0 v8 h-16z" fill="#333"/>
    <text x="92" y="68" text-anchor="end" fill="#fff" font-weight="900" font-size="13">NEUTRAL<tspan x="92" dy="15" font-size="11" fill="#BDB6EE">(tall)</tspan></text><text x="228" y="68" fill="#FF8C42" font-weight="900" font-size="13">HOT<tspan x="228" dy="15" font-size="11" fill="#FFB27A">(short)</tspan></text><text x="228" y="120" fill="#4BE38A" font-weight="900" font-size="13">GROUND<tspan x="228" dy="15" font-size="11" fill="#9BFFC4">(round)</tspan></text>`),
  panel: e('⚡🗼 ➡️ 📟 ➡️ 🧰 ➡️ 🍳🛏️🛁'),
  wires3: svg(`${[['#222', 'HOT (black)', 50], ['#F5F5F5', 'NEUTRAL (white)', 95], ['#C77B30', 'GROUND (bare copper)', 140]].map(([c, t, y]) => `<rect x="20" y="${y - 10}" width="170" height="20" rx="10" fill="${c}" stroke="#888" stroke-width="1"/><rect x="190" y="${y - 4}" width="30" height="8" fill="#E8833A"/><text x="230" y="${y + 5}" fill="#fff" font-size="13" font-weight="800">${t}</text>`).join('')}`),
  breaker: svg(`<rect x="90" y="15" width="140" height="150" rx="10" fill="#9CA3AF" stroke="#4B5563" stroke-width="3"/>${[0, 1, 2, 3].map(i => `<rect x="105" y="${28 + i * 34}" width="110" height="26" rx="4" fill="#1F2937"/><rect x="${i === 2 ? 170 : 150}" y="${32 + i * 34}" width="20" height="18" rx="3" fill="${i === 2 ? '#FF5A6A' : '#E5E7EB'}"/><text x="112" y="${46 + i * 34}" fill="#fff" font-size="11" font-weight="800">${['15A', '20A', '15A', '20A'][i]}</text>`).join('')}<text x="240" y="105" fill="#FF5A6A" font-weight="900" font-size="15">TRIPPED!</text>`),
  fuse: e('🧨 ➡️ 💨<br><span style="font-size:1.5rem">too many amps = melted strip</span>'),
  ampmath: `<div class="bigemoji" style="font-size:1.6rem;font-weight:900;letter-spacing:0;line-height:1.6">🔥 1,500 W ÷ 120 V = <span style="color:#FFD23F">12.5 A</span><br>🍿 1,200 W ÷ 120 V = <span style="color:#FFD23F">10 A</span><br><span style="color:#FF5A6A">22.5 A &gt; 15 A 💥</span></div>`,
  speedmiles: e('🚗💨 = watts<br>🛣️📏 = kWh'),
  meter: e('📟 <span style="font-size:2rem">042,110 kWh</span>'),
  costmath: `<div class="bigemoji" style="font-size:1.5rem;font-weight:900;letter-spacing:0;line-height:1.6">watts × hours ÷ 1,000 = <span style="color:#3DE0FF">kWh</span><br>kWh × <span style="color:#FFD23F">17¢</span> = <span style="color:#4BE38A">cost</span></div>`,
  hogs: e('🐷❄️🔥🚿🧺<br><span style="font-size:2rem">vs. 📱💡 (tiny!)</span>'),
  billparts: e('🧾 = 📌 fixed + ⚡ energy + 🚚 delivery + 🏛️ tax'),
  body: e('🧍💧⚡ = 🚫'),
  gfci: e('🛁🔌 TEST · RESET ✅'),
  strips: e('🔌➕🔌➕🔌 = 🔥🚫'),
  downline: e('⚡〰️🚶‍♂️➡️➡️➡️ 📞911'),
  pro: e('🧤🔒🏷️🧪👷'),
});

// ---- Stage 3 ----
const duckPts = [6, 5.6, 5.4, 5.6, 6.4, 7, 6.2, 4.6, 3.4, 2.8, 2.6, 2.8, 3.4, 4.6, 6.8, 8.8, 9.4, 8.6, 7.4];
Object.assign(VISUALS, {
  magnet: e('🧲 N⬅️➡️S ✅<br><span style="font-size:2rem">N⬅️ ⬅️N ❌</span>'),
  faraday: e('🧲↔️🌀 ➡️ ⚡'),
  generator: svg(`<g transform="translate(160 90)"><circle r="70" fill="#2E2680" stroke="#5A51B5" stroke-width="3"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-7" y="-66" width="14" height="18" rx="3" fill="#E8833A" transform="rotate(${i * 45})"/>`).join('')}
    <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.2s" repeatCount="indefinite"/><rect x="-40" y="-12" width="40" height="24" rx="5" fill="#FF5A6A"/><rect x="0" y="-12" width="40" height="24" rx="5" fill="#3D7BFF"/></g></g>
    ${wave(165, 10, '#FFD23F', 310)}`),
  morespin: e('🌀💨 + 🧲💪 + 🔁🔁 = ⚡⚡⚡'),
  spinners: e('♨️ 🌊 🌬️ 🔥 ➡️ 🌀 ➡️ ⚡'),
  dam: e('🏞️🧱🌊 ➡️ 🌀 ➡️ ⚡'),
  penstock: svg(`<rect width="320" height="180" fill="#9FD8FF"/><rect x="0" y="40" width="130" height="140" fill="#2B7BD6"/><polygon points="130,20 160,20 190,180 130,180" fill="#A8A29E"/>
    <path d="M140 120 L210 165" stroke="#1D5FAF" stroke-width="16" stroke-linecap="round"/>${electrons('M140 120 L210 165', 5, 1.5, '#E9FBFF')}
    <circle cx="225" cy="165" r="14" fill="#E5E7EB" stroke="#555" stroke-width="2"><animateTransform attributeName="transform" type="rotate" from="0 225 165" to="360 225 165" dur=".8s" repeatCount="indefinite"/></circle><line x1="211" y1="165" x2="239" y2="165" stroke="#555" stroke-width="3"><animateTransform attributeName="transform" type="rotate" from="0 225 165" to="360 225 165" dur=".8s" repeatCount="indefinite"/></line>
    <text x="10" y="30" font-size="13" font-weight="900" fill="#123">reservoir</text><text x="160" y="110" font-size="12" font-weight="900" fill="#123">penstock ↘</text><text x="245" y="150" font-size="12" font-weight="900" fill="#123">turbine</text>`),
  coulee: e('🏔️🌊 = 6,800 MW 🤯'),
  hydroprocon: e('✅🔁⚡ &nbsp; ⚠️🏜️🐟'),
  pumped: e('🌙⬆️💧 &nbsp; ☀️⬇️💧⚡'),
  panel1: e('☀️ ➡️ 🟦🟦🟦 ➡️ ⚡'),
  photons: svg(`<rect x="40" y="90" width="240" height="60" rx="6" fill="#1E3A8A" stroke="#93C5FD" stroke-width="3"/>${[0, 1, 2, 3, 4].map(i => `<circle r="6" fill="#FFE45C"><animateMotion dur="1.4s" begin="${i * .28}s" repeatCount="indefinite" path="M${60 + i * 50} 0 L${80 + i * 45} 95"/></circle>`).join('')}
    ${electrons('M40 165 H280', 7, 2)}<text x="160" y="25" text-anchor="middle" fill="#FFE45C" font-weight="900" font-size="13">photons</text><text x="160" y="125" text-anchor="middle" fill="#fff" font-weight="900" font-size="13">silicon cell</text>`),
  inverter: e('🟦 DC ➡️ 📦 ➡️ 🏠 AC'),
  southsun: e('⬇️ South + 📐 tilt + 🚫🌳'),
  sunday: e('🌅☀️🌇🌙 = ⚡⚡▫️▫️'),
  wind: svg(`<g transform="translate(160 70)"><line x1="0" y1="0" x2="0" y2="105" stroke="#F9FAFB" stroke-width="7"/><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="3s" repeatCount="indefinite"/>${[0, 120, 240].map(r => `<rect x="-4" y="-62" width="8" height="62" rx="4" fill="#F9FAFB" transform="rotate(${r})"/>`).join('')}</g><circle r="7" fill="#E5E7EB"/></g>`),
  gas: e('🔥✈️🌀 + ♨️🌀'),
  coal: e('🪨🔥♨️🌀⚡'),
  nuclear: e('⚛️💥♨️🌀⚡'),
  procon: e('🔥👍👎 ⚛️👍👎<br>🪨👍👎 ☀️👍👎'),
  duck: svg(`<text x="10" y="18" fill="#BDB6EE" font-size="12" font-weight="800">demand minus solar, over 24 hours</text>
    <path d="M${duckPts.map((v, i) => `${15 + i * 16} ${165 - v * 14}`).join(' L')}" fill="none" stroke="#FFD23F" stroke-width="5" stroke-linejoin="round"/>
    <text x="150" y="150" fill="#3DE0FF" font-size="13" font-weight="900">belly (noon)</text><text x="245" y="30" fill="#FF5DA2" font-size="13" font-weight="900">neck!</text><text x="285" y="45" font-size="26">🦆</text>`),
  bess: e('📦📦📦📦<br>🔋🔋🔋🔋'),
  fast: e('⚡⏱️ 0.1 s'),
  boom: e('📈🔋 26 GW'),
  peaker: e('🏭💤 ➡️ 📦🔋'),
});

// ---- Stage 4 ----
Object.assign(VISUALS, {
  towers: e('🏭➡️🗼🗼🗼➡️🏙️'),
  heatloss: e('➡️➡️ = 🔥<br>➡️➡️➡️➡️ = 🔥🔥🔥🔥'),
  trick: `<div class="bigemoji" style="font-size:1.4rem;font-weight:900;letter-spacing:0;line-height:1.7">100 MW at 13 kV = <span style="color:#FF5A6A">7,700 A 🔥</span><br>100 MW at 345 kV = <span style="color:#4BE38A">290 A 😎</span></div>`,
  transformer: svg(`<rect x="130" y="40" width="60" height="100" rx="6" fill="none" stroke="#9CA3AF" stroke-width="8"/>
    ${Array.from({ length: 4 }, (_, i) => `<ellipse cx="130" cy="${60 + i * 20}" rx="18" ry="6" fill="none" stroke="#E8833A" stroke-width="4"/>`).join('')}
    ${Array.from({ length: 8 }, (_, i) => `<ellipse cx="190" cy="${52 + i * 11}" rx="18" ry="4" fill="none" stroke="#FFD23F" stroke-width="3"/>`).join('')}
    <text x="60" y="95" fill="#E8833A" font-weight="900" font-size="13">few loops</text><text x="215" y="95" fill="#FFD23F" font-weight="900" font-size="13">many loops</text><text x="160" y="170" text-anchor="middle" fill="#BDB6EE" font-weight="800" font-size="12">more loops = higher voltage</text>`),
  chain: e('🏭⬆️🗼⬇️🪵🛢️🏠'),
  usgrids: svg(`<rect x="20" y="30" width="95" height="110" rx="14" fill="#1F9EC9"/><rect x="120" y="30" width="180" height="110" rx="14" fill="#9B7BFF"/><rect x="110" y="105" width="55" height="50" rx="10" fill="#FF8C42"/>
    <text x="67" y="90" text-anchor="middle" fill="#fff" font-weight="900" font-size="14">Western</text><text x="230" y="90" text-anchor="middle" fill="#fff" font-weight="900" font-size="14">Eastern</text><text x="137" y="135" text-anchor="middle" fill="#fff" font-weight="900" font-size="12">Texas</text>`),
  balance: e('🏭⚖️🏙️'),
  freq: e('💓 60.00 Hz'),
  control: e('🖥️🧑‍💼📈🗺️'),
  blackout: e('🌩️🥶🌳 ➡️ 🌑'),
  dc: e('🏬🖥️🖥️🖥️'),
  gpu: e('🤖🔥💾💾💾'),
  growth: e('📈⚡ 4% ➡️ 12%?'),
  cool: e('❄️💨💧🖥️'),
  newgrid: e('🔥☀️🌬️🔋🗼⚛️'),
});

// ---- Stage 5 ----
Object.assign(VISUALS, {
  threejobs: e('🏭 make ➡️ 🗼 move ➡️ 🏘️ deliver'),
  owners: e('📈 investors · 🤝 co-ops · 🏛️ cities'),
  monopoly: e('🪵1️⃣ ➡️ ⚖️ PUC'),
  ratebase: e('🪵🗼🏭 × ~10% = 💵'),
  regulators: e('🇺🇸 FERC · 🏛️ State PUC'),
  bizmodels: e('🏠☀️ 🏢☀️ 🌾☀️ 🔋 🏥'),
  selling: e('🔁 · 📉 · 📜 · 🏛️'),
  steps: e('📍🔌📝🤝🏦🏗️✅'),
  payback: `<div class="bigemoji" style="font-size:1.4rem;font-weight:900;letter-spacing:0;line-height:1.7">payback = <span style="color:#FF8C42">upfront cost</span> ÷ <span style="color:#4BE38A">yearly profit</span><br>$200k ÷ $25k = 8 years</div>`,
  incentives: e('🧾📅⚠️ check today\'s rules'),
  mission: e('💼☀️🔋🏥'),
  year: e('🌩️🔥🤖📉🌑'),
  win: e('📈 $5M 👑'),
});
