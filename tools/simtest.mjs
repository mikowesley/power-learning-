// Physics checks for the Workshop simulator (js/bench/sim.js): numbers a real bench would give.
import { createSim, panelIrradiance, windWatts } from '../js/bench/sim.js';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const near = (x, y, tol) => Math.abs(x - y) <= tol;
const nine = () => ({ id: 'B', type: 'cell', chem: 'alkaline', n: 6, Ah: 0.55, extraR: 2.2, a: 'p', b: 'g' });
let s = createSim([nine(), { id: 'R', type: 'res', R: 330, a: 'p', b: 'x' }, { id: 'D', type: 'led', Vth: 1.8, Rd: 10, Imax: 0.03, Inom: 0.02, a: 'x', b: 'g' }]);
let r = s.step(0.02);
ok(near(r.I.D, 0.0221, 0.0015), `9 V + 330 Ω + red LED: ${(r.I.D * 1000).toFixed(1)} mA (Ohm's law: (9.4 − 2.0) / 330 ≈ 22 mA)`);
ok(near(r.I.D, -r.I.B, 1e-6) && near(r.I.R, r.I.D, 1e-6), 'Kirchhoff: the same current flows through every part of a series loop');
ok(near(r.Vab.R + r.Vab.D, r.Vab.B, 1e-6), 'Kirchhoff: the voltages around the loop add up');
s = createSim([{ id: 'B', type: 'cell', chem: 'alkaline', n: 2, Ah: 2.5, a: 'p', b: 'g' }, { id: 'R1', type: 'res', R: 100, a: 'p', b: 'g' }, { id: 'R2', type: 'res', R: 100, a: 'p', b: 'g' }]);
r = s.step(0.02);
ok(near(-r.I.B, r.I.R1 + r.I.R2, 1e-6) && near(r.I.R1, r.I.R2, 1e-9), 'parallel resistors split the current evenly, and they add up at the node');
s = createSim([nine(), { id: 'D', type: 'led', Vth: 1.8, Rd: 10, Imax: 0.03, a: 'p', b: 'g' }]);
let burnt = false; for (let i = 0; i < 50 && !burnt; i++) { s.step(0.02); burnt = s.get('D').s.burnt; }
ok(burnt, 'an LED straight across 9 V burns out in a split second');
s = createSim([nine(), { id: 'R', type: 'res', R: 330, a: 'p', b: 'x' }, { id: 'D', type: 'led', Vth: 1.8, Rd: 10, Imax: 0.03, a: 'g', b: 'x' }]);
r = s.step(0.02);
ok(Math.abs(r.I.D) < 1e-6, 'a backwards LED blocks current');
ok(near(s.ohms('p', 'x'), 330, 0.5) && s.ohms('p', 'g') === Infinity, 'ohmmeter: 330 Ω resistor reads 330, an LED reads open');
ok(near(s.diodeTest('x', 'g'), 1.81, 0.05) || near(s.diodeTest('g', 'x'), 1.81, 0.05), 'diode test shows the LED forward voltage');
s = createSim([{ id: 'B', type: 'cell', chem: 'liion', n: 1, Ah: 3, Cth: 40, theta: 15, a: 'p', b: 'g' }, { id: 'W', type: 'wire', R: 0.01, a: 'p', b: 'g' }]);
let melt = false; for (let i = 0; i < 40; i++) { r = s.step(0.05); if (s.events.some(e => /melt|insulation/.test(e.msg))) melt = true; }
ok(r.I.W > 30 || s.get('W').s.broken, 'shorting an 18650 pushes tens of amps'); ok(melt, 'the shorted wire overheats');
s = createSim([{ id: 'P', type: 'psu', Vset: 5, Ilim: 0.02, a: 'p', b: 'g', s: { on: true } }, { id: 'D', type: 'led', Vth: 1.8, Rd: 10, Imax: 0.03, a: 'p', b: 'g' }]);
r = s.step(0.02);
ok(s.get('P').s.cc && near(r.I.D, 0.02, 0.0005), 'bench supply in current-limit mode holds 20 mA through a bare LED');
s = createSim([nine(), { id: 'R', type: 'res', R: 1000, a: 'p', b: 'x' }, { id: 'C', type: 'cap', C: 0.001, Vmax: 16, polar: true, a: 'x', b: 'g' }]);
for (let i = 0; i < 200; i++) r = s.step(0.005);
ok(near(r.Vab.C / r.Vab.B, 1 - Math.exp(-1), 0.04), `RC: after one time constant (R×C = 1 s) the cap is at 63% (${(100 * r.Vab.C / r.Vab.B).toFixed(0)}%)`);
s = createSim([nine(), { id: 'C', type: 'cap', C: 0.001, Vmax: 16, polar: true, a: 'g', b: 'p' }]);
let popped = false; for (let i = 0; i < 400 && !popped; i++) { s.step(0.05); popped = s.get('C').s.vented; }
ok(popped, 'an electrolytic capacitor wired backwards on 9 V vents');
s = createSim([{ id: 'B', type: 'cell', chem: 'alkaline', n: 2, Ah: 2.5, a: 'p', b: 'g' }, { id: 'R', type: 'res', R: 10, a: 'p', b: 'g' }]);
const v0 = s.step(0.02).Vab.B; for (let i = 0; i < 300; i++) s.step(30);
const v1 = s.step(0.02).Vab.B;
ok(v1 < v0 - 0.3, `2×AA under a 10 Ω load runs down: ${v0.toFixed(2)} V → ${v1.toFixed(2)} V after 2.5 hours`);
s = createSim([{ id: 'S', type: 'solar', Voc: 21.6, Isc: 0.62, cells: 36, a: 'p', b: 'g' }, { id: 'L', type: 'res', R: 30, a: 'p', b: 'g' }]);
const p1 = (s.step(0.02, { irr: 1000 }).Vab.S) ** 2 / 30, p2 = (s.step(0.02, { irr: 500 }).Vab.S) ** 2 / 30;
ok(p1 > 8 && p1 < 11 && p2 < p1 * 0.6, `10 W panel: ${p1.toFixed(1)} W in full sun, ${p2.toFixed(1)} W at half sun`);
const noon = panelIrradiance({ lat: 39.74, day: 355, hour: 12, tilt: 40 }).G, eve = panelIrradiance({ lat: 39.74, day: 355, hour: 16, tilt: 40 }).G, night = panelIrradiance({ lat: 39.74, day: 355, hour: 19, tilt: 40 }).G;
ok(noon > 600 && eve < noon / 2 && night === 0, `Denver, Dec 21: noon ${noon.toFixed(0)} W/m², 4 pm ${eve.toFixed(0)}, 7 pm ${night}`);
const w4 = windWatts({ v: 4, diameter: 2 }), w8 = windWatts({ v: 8, diameter: 2 });
ok(near(w8 / w4, 8, 0.01), 'wind: double the wind speed → 8× the power (the cube rule)');
console.log(fails ? `${fails} failed` : '0 failed');
process.exit(fails ? 1 : 0);
