// Workshop parts catalog: real part numbers and values, typical US hobby prices (single units,
// late 2026, rounded). Each entry knows how to become a simulator branch (sim.js) and how to be drawn (art.js).
// a = first lead (positive / anode / + side), b = second lead.

const RES = [10, 47, 100, 220, 330, 470, 1000, 2200, 4700, 10000, 100000];
const LEDS = {
  red: { Vth: 1.8, Rd: 10, nm: 'Red', glow: '#FF3B2E' },
  yellow: { Vth: 1.9, Rd: 10, nm: 'Yellow', glow: '#FFD23B' },
  green: { Vth: 1.9, Rd: 11, nm: 'Green', glow: '#3BE06A' },
  blue: { Vth: 2.8, Rd: 12, nm: 'Blue', glow: '#3B8BFF' },
  white: { Vth: 2.8, Rd: 12, nm: 'White', glow: '#F4F7FF' },
};
export const fmtR = R => R >= 1e6 ? +(R / 1e6).toPrecision(3) + ' MΩ' : R >= 1000 ? +(R / 1000).toPrecision(3) + ' kΩ' : +R.toPrecision(3) + ' Ω';

export const CATALOG = {};
for (const R of RES) CATALOG['r' + R] = { kind: 'res', type: 'res', name: `Resistor ${fmtR(R)}, ¼ W`, short: fmtR(R), price: 0.1, R, Pmax: 0.25, span: [1, 8], spec: '¼ W carbon film, ±5%' };
for (const [c, d] of Object.entries(LEDS)) CATALOG['led' + c] = { kind: 'led', type: 'led', color: c, glow: d.glow, name: `${d.nm} LED, 5 mm`, short: `${d.nm} LED`, price: 0.15, Vth: d.Vth, Rd: d.Rd, Imax: 0.03, Inom: 0.02, polar: true, span: [1, 4], spec: `about ${(d.Vth + 0.02 * d.Rd).toFixed(1)} V at 20 mA · 30 mA max` };
Object.assign(CATALOG, {
  c100: { kind: 'cap', type: 'cap', name: 'Electrolytic capacitor 100 µF 25 V', short: '100 µF 25 V', price: 0.2, C: 100e-6, Vmax: 25, polar: true, dia: 6.3, span: [1, 3], spec: 'polarized: stripe = minus' },
  c470: { kind: 'cap', type: 'cap', name: 'Electrolytic capacitor 470 µF 16 V', short: '470 µF 16 V', price: 0.3, C: 470e-6, Vmax: 16, polar: true, dia: 8, span: [1, 3], spec: 'polarized: stripe = minus' },
  c1000: { kind: 'cap', type: 'cap', name: 'Electrolytic capacitor 1000 µF 16 V', short: '1000 µF 16 V', price: 0.45, C: 1000e-6, Vmax: 16, polar: true, dia: 10, span: [1, 3], spec: 'polarized: stripe = minus' },
  c1000l: { kind: 'cap', type: 'cap', name: 'Electrolytic capacitor 1000 µF 6.3 V', short: '1000 µF 6.3 V', price: 0.4, C: 1000e-6, Vmax: 6.3, polar: true, dia: 8, span: [1, 3], spec: 'only rated for 6.3 V' },
  d4001: { kind: 'diode', type: 'diode', name: 'Diode 1N4001', short: '1N4001', price: 0.1, Vth: 0.65, Rd: 0.05, polar: true, span: [3, 8], spec: '1 A, 50 V · band = cathode' },
  slide: { kind: 'slide', type: 'switch', name: 'Slide switch (SPDT, using 2 pins)', short: 'Slide switch', price: 0.5, span: [1, 2], spec: '0.3 A at 30 V DC' },
  button: { kind: 'button', type: 'button', name: 'Tactile push button 6×6 mm', short: 'Push button', price: 0.15, span: [2, 4], spec: 'on only while pressed' },
  buzzer: { kind: 'buzzer', type: 'buzzer', name: 'Active buzzer 5 V', short: 'Buzzer 5 V', price: 0.6, Vth: 1.6, Rd: 100, Vmax: 7, polar: true, span: [1, 3], spec: 'works 3.5–5.5 V, ~30 mA · long leg = +' },
  fuse: { kind: 'fuse', type: 'fuse', name: 'Fuse 500 mA fast (TR5 radial)', short: 'Fuse 500 mA', price: 1.2, rating: 0.5, R: 0.15, span: [1, 3], spec: 'opens fast above 0.5 A' },
  wire: { kind: 'wire', type: 'wire', name: 'Jumper wire, 22 AWG solid', short: 'Jumper wire', price: 0.05, R: 0.02, span: [1, 40], spec: 'solid core, ¼" stripped ends' },
  // off-board parts sit in the tray above the board and reach it with flying leads
  aa2: { kind: 'aa2', type: 'cell', off: true, chem: 'alkaline', n: 2, Ah: 2.5, extraR: 0.06, name: '2×AA holder with switch + 2 alkaline AA', short: '2×AA pack (3 V)', price: 3, spec: '3.0–3.2 V fresh · 2,500 mAh at low drain' },
  v9: { kind: 'v9', type: 'cell', off: true, chem: 'alkaline', n: 6, Ah: 0.55, extraR: 2.2, name: '9 V alkaline battery + snap', short: '9 V battery', price: 3.5, spec: '6 tiny cells inside · 550 mAh · ~3 Ω inside' },
  li18650: { kind: 'li18650', type: 'cell', off: true, chem: 'liion', n: 1, Ah: 3, Cth: 40, theta: 15, name: '18650 Li-ion cell 3000 mAh in holder', short: '18650 cell', price: 8, spec: '3.6 V nominal, 4.2 V full · can push 20 A+' },
  motor: { kind: 'motor', type: 'motor', off: true, R: 2.5, name: 'DC motor, 130 size, 3 V', short: 'DC motor', price: 1.5, spec: '~120 mA no load, ~1.2 A stalled · ~6,000 rpm' },
  psu: { kind: 'psu', type: 'psu', off: true, Vset: 5, Ilim: 0.1, name: 'Bench power supply 0–30 V, 0–3 A', short: 'Bench supply', price: 0, spec: 'constant voltage, with a current limit' },
  panel: { kind: 'panel', type: 'solar', off: true, mark: '1W 6V', Voc: 7.2, Isc: 0.2, cells: 12, name: 'Mini solar panel 6 V 1 W', short: 'Solar 6 V 1 W', price: 3, spec: '7.2 V open circuit · 0.2 A short circuit, full sun' },
  // parts used by customer jobs
  bulb: { kind: 'lamp', type: 'lamp', name: 'Flashlight bulb PR2 (krypton) 2.4 V 0.7 A', short: 'Bulb 2.4 V', price: 2.5, R: 3.4, Prated: 1.7, span: [2, 4], spec: '2.4 V, 0.7 A · the filament is about 0.4 Ω cold' },
  lamp12: { kind: 'lamp', type: 'lamp', name: 'Landscape bulb T5 wedge 12 V 7 W', short: 'Bulb 12 V 7 W', price: 3, R: 20.6, Prated: 7, span: [2, 4], spec: '12 V AC/DC, 0.58 A' },
  lamp3: { kind: 'lamp', type: 'lamp', name: 'Shed LED light bar 12 V 3 W', short: 'LED bar 12 V 3 W', price: 9, R: 48, Prated: 3, span: [2, 6], spec: '12 V DC, 0.25 A, 300 lumens' },
  spring: { kind: 'contact', type: 'contact', name: 'Battery spring contact', short: 'Spring contact', price: 1.5, R: 0.01, span: [1, 4], spec: 'nickel-plated steel spring' },
  joint: { kind: 'contact', type: 'contact', name: 'Soldered splice', short: 'Splice', price: 0, R: 0.002, span: [1, 8], spec: 'your soldered joint' },
  ctrl: { kind: 'ctrl', type: 'diode', name: 'PWM solar charge controller 12 V 10 A', short: 'PWM controller', price: 18, Vth: 0.25, Rd: 0.05, polar: true, span: [3, 8], spec: '12/24 V auto · 10 A · LVD 11.1 V' },
  fuse5: { kind: 'fuse', type: 'fuse', mark: 'ATO 5A', name: 'Blade fuse 5 A (ATO) in inline holder', short: 'Fuse 5 A', price: 3, rating: 5, R: 0.012, span: [1, 4], spec: 'opens above 5 A' },
  xfmr: { kind: 'xfmr', type: 'ac', off: true, Vrms: 18, r: 1.2, name: 'Doorbell transformer 16 V AC 10 VA', short: 'Doorbell transformer', price: 20, spec: '120 V AC in · 16 V AC out (about 18 V with no load) · 10 VA' },
  chime: { kind: 'chime', type: 'load', off: true, R: 10, name: 'Wired doorbell chime (2 notes)', short: 'Door chime', price: 30, spec: '16 V AC solenoid, about 1.5 A while ringing' },
  car12: { kind: 'lead12', type: 'cell', off: true, chem: 'lead', n: 6, Ah: 45, Cth: 15000, theta: 2, extraR: 0.002, name: 'Car battery 12 V 45 Ah (group 35)', short: 'Car battery 12 V', price: 0, spec: '12.6 V full, 450 cold-cranking amps' },
  sla12: { kind: 'lead12', type: 'cell', off: true, chem: 'lead', n: 6, Ah: 7, Cth: 2500, theta: 3, extraR: 0.01, name: 'Sealed lead-acid battery 12 V 7 Ah (AGM)', short: 'SLA 12 V 7 Ah', price: 22, spec: '12.8 V full · charge to 14.4 V' },
  panel20: { kind: 'panel', type: 'solar', off: true, mark: '20W 12V', Voc: 21.6, Isc: 1.22, cells: 36, name: 'Solar panel 20 W 12 V (36 cells)', short: 'Solar 20 W', price: 35, spec: 'Voc 21.6 V · Isc 1.22 A · Vmp 18 V' },
  lfp24: { kind: 'lead12', type: 'cell', off: true, chem: 'lfp', n: 8, Ah: 100, Cth: 30000, theta: 1, extraR: 0.004, label: 'LiFePO4 24V 100Ah', sub: '25.6V nominal · 2,560 Wh · BMS 100A', name: 'LiFePO4 battery 24 V 100 Ah', short: 'LiFePO4 24 V', price: 0, spec: '25.6 V nominal' },
  module400: { kind: 'panel', type: 'solar', off: true, mark: '400W', Voc: 37.1, Isc: 13.9, cells: 54, name: 'Rooftop solar module 400 W (108 half-cut cells)', short: 'Module 400 W', price: 0, spec: 'Voc 37.1 V · Isc 13.9 A · −0.27%/°C' },
  run: { kind: 'wire', type: 'wire', theta: 0.4, tau: 30, R: 0.03, name: 'Cable run', short: 'Cable run', price: 0, span: [1, 40], spec: 'copper cable' },
  dcload: { kind: 'load', type: 'load', R: 2.37, name: 'Cabin DC load center (lights, fridge, pump)', short: 'DC loads', price: 0, span: [2, 8], spec: 'about 10.8 A at 25.6 V' },
  phonebat: { kind: 'phonebat', type: 'cell', off: true, chem: 'lipo', n: 1, Ah: 3.2, Cth: 40, theta: 20, name: 'Phone battery 3.7 V 3,200 mAh (Li-ion polymer)', short: 'Phone battery', price: 25, spec: '3.7 V nominal · 4.2 V full' },
});
// Resistor color code: digit colors for bands 1-2, multiplier for band 3, gold = ±5%.
export const BAND = ['#151515', '#6B3A1F', '#C42A1C', '#E8731A', '#F2CF1D', '#2E8B3A', '#2457C5', '#7A3FA0', '#8E8E8E', '#F0F0F0'];
export const BAND_NAMES = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'gray', 'white'];
export function bands(R) {
  const e = Math.floor(Math.log10(R)) - 1;
  const d = Math.round(R / 10 ** e);
  const d1 = Math.floor(d / 10), d2 = d % 10;
  return [d1, d2, e]; // e can be -1 (gold) for < 10 Ω
}
export const bandText = R => { const [a, b, m] = bands(R); return `${BAND_NAMES[a]}, ${BAND_NAMES[b]}, ${m < 0 ? 'gold' : BAND_NAMES[m]}, gold`; };

export const usd = v => '$' + (Math.round(v * 100) / 100).toFixed(2);

// Turn a placed part into a simulator branch.
export function toSim(part, cat, nodeA, nodeB) {
  const c = typeof cat === 'string' ? CATALOG[cat] : cat;
  const p = { id: part.uid, type: c.type, a: nodeA, b: nodeB, label: c.short };
  for (const k of ['R', 'tau', 'Prated', 'Vrms', 'r', 'Vth', 'Rd', 'Imax', 'Inom', 'C', 'Vmax', 'polar', 'rating', 'chem', 'n', 'Ah', 'extraR', 'Cth', 'theta', 'Voc', 'Isc', 'cells', 'Vset', 'Ilim']) if (c[k] !== undefined) p[k] = c[k];
  if (c.type === 'res') p.theta = 300 * 0.25 / c.Pmax;
  if (c.type === 'switch') p.on = !!part.on;
  if (c.type === 'psu') { p.Vset = part.Vset ?? c.Vset; p.Ilim = part.Ilim ?? c.Ilim; }
  p.s = part.s ||= {};
  return p;
}
