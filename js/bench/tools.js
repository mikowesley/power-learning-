// Bench tools with their own front panels: the bench power supply and the sunlight controls.
// (Wire strippers, soldering iron and heat shrink are job steps: js/bench/handtools.js.)
import { h } from '../core/ui.js';
import { benchSound } from '../core/fx.js';
import { panelIrradiance } from './sim.js';

const seg = (txt, color) => `<text class="seg" x="0" y="0" fill="${color}">${txt}</text>`;

// Bench power supply front panel. part = the placed 'psu' part on the bench.
export function psuPanel(bench, part) {
  const vIn = h('input.knob', { type: 'range', min: 0, max: 30, step: 0.05, value: part.Vset ?? 5, 'aria-label': 'Voltage knob' });
  const iIn = h('input.knob', { type: 'range', min: 0.005, max: 3, step: 0.005, value: part.Ilim ?? 0.1, 'aria-label': 'Current limit knob' });
  const vDisp = h('div.psudisp.v'), iDisp = h('div.psudisp.i');
  const cv = h('span.psuled'), cc = h('span.psuled.cc');
  const out = h('button.psuout', { onclick: () => { part.s.on = !part.s.on; benchSound('click'); bench.render(true); upd(); } }, 'OUTPUT');
  const set = () => {
    part.Vset = +vIn.value; part.Ilim = +iIn.value;
    const br = bench.sim?.get(part.uid); if (br) { br.Vset = part.Vset; br.Ilim = part.Ilim; br.s.cc = false; }
    upd();
  };
  vIn.oninput = set; iIn.oninput = set;
  function upd() {
    const on = !!part.s.on, s = part.s;
    vDisp.textContent = on ? (s.Vout ?? 0).toFixed(2) : (+vIn.value).toFixed(2);
    iDisp.textContent = on ? Math.max(0, s.Iout ?? 0).toFixed(3) : (+iIn.value).toFixed(3);
    vDisp.classList.toggle('set', !on); iDisp.classList.toggle('set', !on);
    cv.classList.toggle('lit', on && !s.cc); cc.classList.toggle('lit', on && !!s.cc);
    out.classList.toggle('lit', on);
  }
  bench.tickers.push(upd);
  upd();
  return h('div.psu',
    h('div.psutop', h('span', 'DC POWER SUPPLY'), h('span.muted', '0–30 V · 0–3 A')),
    h('div.psurow', h('div.psucol', vDisp, h('span.psulab', 'V')), h('div.psucol', iDisp, h('span.psulab', 'A'))),
    h('div.psurow', h('label.psuk', h('span', 'VOLTAGE'), vIn), h('label.psuk', h('span', 'CURRENT LIMIT'), iIn)),
    h('div.psurow', h('span.psuind', cv, ' CV'), h('span.psuind', cc, ' CC'), out),
    h('p.psunote', 'Set the voltage, then the current limit. If the circuit tries to pull more than the limit, the supply drops its voltage to hold the current there (CC light). Displays show what you set while the output is off.'));
}

// Sunlight for solar panels: a real US city, the date, the time of day, clouds and panel tilt.
export const CITIES = [
  { n: 'Phoenix, AZ', lat: 33.45 }, { n: 'Denver, CO', lat: 39.74 }, { n: 'Miami, FL', lat: 25.76 },
  { n: 'Seattle, WA', lat: 47.61 }, { n: 'Boston, MA', lat: 42.36 }, { n: 'Anchorage, AK', lat: 61.22 },
];
const MONTH_DAY = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function sunPanel(env, init = {}) {
  const st = { city: init.city ?? 1, month: init.month ?? 5, hour: init.hour ?? 12, clouds: init.clouds ?? 0, tilt: init.tilt ?? 30 };
  const sel = h('select.wsel', CITIES.map((c, i) => h('option', { value: i, selected: i === st.city }, c.n)));
  const mk = (k, min, max, step, lab) => { const i = h('input', { type: 'range', min, max, step, value: st[k], 'aria-label': lab }); i.oninput = () => { st[k] = +i.value; upd(); }; return i; };
  const out = h('div.readout');
  const sky = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sky.setAttribute('viewBox', '0 0 300 90'); sky.setAttribute('class', 'sky');
  sel.onchange = () => { st.city = +sel.value; upd(); };
  function upd() {
    const c = CITIES[st.city], day = MONTH_DAY[st.month];
    const r = panelIrradiance({ lat: c.lat, day, hour: st.hour, tilt: st.tilt, clouds: st.clouds / 100 });
    env.irr = r.G;
    const hh = Math.floor(st.hour), mm = Math.round((st.hour - hh) * 60);
    out.innerHTML = `<b>${Math.round(r.G)} W/m²</b><span>${MONTHS[st.month]}, ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} solar time · sun ${Math.max(0, r.alt).toFixed(0)}° up · clouds ${st.clouds}% · tilt ${st.tilt}°</span>`;
    // sky picture: sun on an arc, darker when low, gray when cloudy
    const x = 20 + (st.hour - 4) / 16 * 260, alt = Math.max(-5, r.alt), y = 80 - alt * 1.0;
    const dayL = Math.max(0, Math.min(1, alt / 30));
    const skyC = `rgb(${Math.round(20 + 60 * dayL - st.clouds * .2)},${Math.round(30 + 90 * dayL - st.clouds * .2)},${Math.round(50 + 120 * dayL - st.clouds * .4)})`;
    sky.innerHTML = `<rect width="300" height="90" fill="${skyC}"/><path d="M0 80 H300" stroke="#444" stroke-width="2"/>${alt > 0 ? `<circle cx="${x}" cy="${y}" r="9" fill="#FFE8A0" opacity="${1 - st.clouds / 140}"/>` : ''}<rect width="300" height="90" fill="#8A9098" opacity="${st.clouds / 180}"/>`;
  }
  upd();
  return h('div.sunpanel',
    sky, out,
    h('label.wrow', h('span', 'City'), sel),
    h('label.wrow', h('span', 'Month'), mk('month', 0, 11, 1, 'Month')),
    h('label.wrow', h('span', 'Time of day'), mk('hour', 4, 20, 0.25, 'Time of day')),
    h('label.wrow', h('span', 'Clouds'), mk('clouds', 0, 100, 5, 'Clouds')),
    h('label.wrow', h('span', 'Panel tilt'), mk('tilt', 0, 90, 5, 'Panel tilt')),
    h('p.psunote', 'Real world: sun position is calculated from the latitude and date (solar time, no daylight saving). Clear-sky sunlight uses a standard air-mass model; clouds just scale it, which is a simplification. A panel faces due south.'));
}
