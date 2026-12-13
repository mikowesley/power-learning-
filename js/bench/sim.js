// Workshop circuit simulator: modified nodal analysis.
// Every part is a 2-terminal branch between node a and node b. For each node we write
// Kirchhoff's current law (currents out = 0) using Ohm's law on every branch, then solve
// the linear system. Non-linear parts (LEDs, diodes, the bench supply's current limit) are
// piecewise-linear: we guess their state, solve, check, and repeat until nothing changes.
// Time-based parts (capacitors, motors, heat, battery charge) step forward with dt.
//
// Branch convention: current I is measured flowing from a, through the part, to b.
// Each branch stamps I = G·(Va − Vb) − Ieq  (a conductance plus a source).

import { ocv, rint } from './chem.js';

const GMIN = 1e-9;    // tiny leak from every node to ground, keeps floating nodes solvable
const OPEN = 1e-10;   // conductance of an open switch, a burnt part, a blown fuse
export const AMBIENT = 22; // °C, a comfortable shop

// ---------- linear algebra ----------
function solveLinear(A, z) {
  const n = z.length;
  for (let c = 0; c < n; c++) {
    let p = c, best = Math.abs(A[c][c]);
    for (let r = c + 1; r < n; r++) { const v = Math.abs(A[r][c]); if (v > best) { best = v; p = r; } }
    if (best < 1e-18) continue;
    if (p !== c) { [A[p], A[c]] = [A[c], A[p]]; [z[p], z[c]] = [z[c], z[p]]; }
    const piv = A[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / piv; if (!f) continue;
      const Ar = A[r], Ac = A[c];
      for (let k = c; k < n; k++) Ar[k] -= f * Ac[k];
      z[r] -= f * z[c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = z[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = Math.abs(A[r][r]) < 1e-18 ? 0 : s / A[r][r];
  }
  return x;
}

// ---------- part models ----------
// Each model: init(p) sets state; stamp(p, ctx) returns [G, Ieq]; after(p, r, dt) updates state.
// p.s holds the live state (soc, temperature, damage, on/off guesses ...).
const lin = (G, Ieq = 0) => [G, Ieq];

export const MODELS = {
  wire: { stamp: p => lin(p.s.broken ? OPEN : 1 / (p.R ?? 0.02)) },
  res: { stamp: p => lin(p.s.burnt || p.s.broken ? OPEN : 1 / p.R) },
  // contact: a joint, spring or plug. R can jump around (bad contact) via p.s.R.
  contact: { stamp: p => lin(p.s.open ? OPEN : 1 / (p.s.R ?? p.R ?? 0.01)) },
  switch: { stamp: p => lin(p.s.on && !p.s.broken ? 1 / (p.R ?? 0.03) : OPEN) },
  button: { stamp: p => lin(p.s.down && !p.s.broken ? 1 / (p.R ?? 0.05) : OPEN) },
  fuse: { stamp: p => lin(p.s.blown ? OPEN : 1 / (p.R ?? 0.1)) },
  lamp: { stamp: p => lin(p.s.burnt ? OPEN : 1 / p.R) },
  // LEDs and diodes: off below Vth, then a small resistance Rd.
  led: { pwl: true, stamp: p => p.s.burnt || p.s.broken || !p.s.on ? lin(OPEN) : lin(1 / p.Rd, p.Vth / p.Rd) },
  diode: { pwl: true, stamp: p => !p.s.on ? lin(OPEN) : lin(1 / p.Rd, p.Vth / p.Rd) },
  // Active buzzer: has a polarity, needs about 2.5 V to sound.
  buzzer: { pwl: true, stamp: p => !p.s.on || p.s.burnt ? lin(OPEN) : lin(1 / p.Rd, p.Vth / p.Rd) },
  // Battery or cell pack: open-circuit voltage from the chemistry curve, internal resistance.
  cell: {
    stamp: p => {
      if (!p.s.enabled || p.s.vented) return lin(OPEN);
      const r = rint(p.chem, p.s.soc) * p.n + (p.extraR || 0), V = ocv(p.chem, p.s.soc) * p.n;
      return lin(1 / r, V / r);
    },
  },
  // Bench power supply: constant voltage until the current limit, then constant current.
  psu: {
    pwl: true,
    stamp: p => {
      if (!p.s.on) return lin(OPEN);
      if (p.s.cc) return lin(1e-6, p.Ilim);
      return lin(100, p.Vset * 100); // 10 mΩ output
    },
  },
  // Solar panel: light current Iph in parallel with a diode clamp near Voc (simplified curve).
  solar: {
    pwl: true,
    stamp: p => {
      const { Iph, Vth, Rd } = solarParams(p);
      if (Iph <= 0) return lin(OPEN);
      return p.s.on ? lin(1 / Rd, Iph + Vth / Rd) : lin(1e-6, Iph);
    },
  },
  // Electrolytic capacitor, backward-Euler companion model (G = C/dt).
  cap: {
    stamp: (p, ctx) => {
      if (p.s.vented) return lin(OPEN);
      const G = p.C / ctx.dt;
      return lin(G + 1e-7, G * p.s.v);
    },
  },
  // DC motor: winding resistance plus back-EMF that grows with speed.
  motor: { stamp: p => lin(p.s.burnt ? OPEN : 1 / p.R, p.s.E / p.R) },
  // Meter used as an ammeter: a small shunt resistor behind a fuse.
  shunt: { stamp: p => lin(p.s.blown ? OPEN : 1 / p.R) },
  // AC source (a doorbell transformer's low-voltage side). In the DC solve it is just its winding resistance.
  ac: { stamp: p => lin(1 / (p.r ?? 0.5)) },
  // Linear load given by power at a rated voltage (appliances in jobs).
  load: { stamp: p => lin(p.s.on === false || p.s.burnt ? OPEN : 1 / p.R) },
};

export function solarParams(p) {
  const G = Math.max(0, p.s.irr ?? 1000);       // W/m² on the panel
  const k = G / 1000;
  const Iph = p.Isc * k;
  const Voc = k > 0.001 ? p.Voc + p.cells * 0.026 * 1.3 * Math.log(k) : 0;
  const Vth = Math.max(0.1, Voc * 0.78), Rd = Math.max(0.05, (Voc - Vth) / Math.max(Iph, 1e-6));
  return { Iph, Voc, Vth, Rd };
}

// Default state for every part type.
export function initState(p) {
  const s = p.s ||= {};
  s.T ??= AMBIENT;
  switch (p.type) {
    case 'cell': s.soc ??= p.soc ?? 1; s.enabled ??= true; s.damage ??= 0; break;
    case 'switch': s.on ??= !!p.on; break;
    case 'cap': s.v ??= p.v0 || 0; s.damage ??= 0; break;
    case 'motor': s.E ??= 0; break;
    case 'led': case 'buzzer': s.damage ??= 0; s.on ??= false; break;
    case 'psu': s.on ??= false; s.cc ??= false; break;
    case 'fuse': case 'shunt': s.heat ??= 0; break;
  }
  return s;
}

// ---------- the circuit ----------
// parts: [{ id, type, a, b, ...params }]. a/b are node names (strings). Returns a solver.
export function createSim(parts = []) {
  const sim = { parts, t: 0, last: null, events: [] };
  parts.forEach(initState);

  sim.add = p => { initState(p); parts.push(p); return p; };
  sim.remove = id => { const i = parts.findIndex(p => p.id === id); if (i >= 0) parts.splice(i, 1); };
  sim.get = id => parts.find(p => p.id === id);

  // Solve the DC operating point for the present state. ac = true solves the AC (RMS) circuit instead.
  sim.solve = (dt = 0.02, { ac = false, ohm = null, dtest = false } = {}) => {
    const SRC = { cell: 1, psu: 1, solar: 1 };
    let active = parts.filter(p => p.a != null && p.b != null && p.a !== p.b && (!ac || !SRC[p.type]));
    if (ohm) active = parts.filter(p => p.a != null && p.b != null && p.a !== p.b && !SRC[p.type] && p.type !== 'ac' && p.type !== 'cap')
      .concat([{ id: '__ohm', type: 'test', a: ohm[0], b: ohm[1], s: {} }]);
    const names = [];
    const idx = {};
    for (const p of active) for (const k of [p.a, p.b]) if (!(k in idx)) { idx[k] = names.length; names.push(k); }
    const n = names.length;
    const res = { V: {}, I: {}, Vab: {}, P: {}, nodes: names, ok: true };
    if (n < 2) { names.forEach(k => res.V[k] = 0); return res; }
    const ctx = { dt };
    // states of the PWL parts: start from last guess
    for (let iter = 0; iter < 40; iter++) {
      const A = Array.from({ length: n - 1 }, () => new Array(n - 1).fill(0));
      const z = new Array(n - 1).fill(0);
      const st = (i, j, G, Ieq) => { // ground is node 0
        i -= 1; j -= 1;
        if (i >= 0) { A[i][i] += G; z[i] += Ieq; }
        if (j >= 0) { A[j][j] += G; z[j] -= Ieq; }
        if (i >= 0 && j >= 0) { A[i][j] -= G; A[j][i] -= G; }
      };
      for (let i = 1; i < n; i++) A[i - 1][i - 1] += GMIN;
      const stamps = [];
      for (const p of active) {
        let G, Ieq;
        if (p.type === 'test') { G = 0; Ieq = 0.001; }
        else if (ohm) {
          if (MODELS[p.type].pwl && !(dtest && p.Vth != null)) { G = OPEN; Ieq = 0; }
          else if (p.type === 'motor') { G = p.s.burnt ? OPEN : 1 / p.R; Ieq = 0; }
          else [G, Ieq] = MODELS[p.type].stamp(p, ctx);
        } else if (ac) {
          if (p.type === 'ac') { const r = p.r ?? 0.5; G = 1 / r; Ieq = (p.s.on === false ? 0 : p.Vrms) / r; }
          else if (p.type === 'cap' || MODELS[p.type]?.pwl) { G = OPEN; Ieq = 0; }
          else if (p.type === 'motor') { G = p.s.burnt ? OPEN : 1 / p.R; Ieq = 0; }
          else [G, Ieq] = MODELS[p.type].stamp(p, ctx);
        }
        else [G, Ieq] = MODELS[p.type].stamp(p, ctx);
        stamps.push([p, G, Ieq]);
        st(idx[p.a], idx[p.b], G, Ieq);
      }
      const x = solveLinear(A, z);
      const V = k => (idx[k] === 0 ? 0 : x[idx[k] - 1]);
      let changed = false;
      for (const [p, G, Ieq] of stamps) {
        const vab = V(p.a) - V(p.b), I = G * vab - Ieq;
        res.Vab[p.id] = vab; res.I[p.id] = I;
        if (ac || (ohm && !dtest)) continue;
        const m = MODELS[p.type];
        if (!m || !m.pwl) continue;
        if (p.type === 'psu') {
          if (!p.s.on) continue;
          // CV → CC when the output current passes the limit; CC → CV when the voltage would pass Vset.
          if (!p.s.cc && -I > p.Ilim * 1.0005) { p.s.cc = true; changed = true; }
          else if (p.s.cc && vab > p.Vset * 1.0005) { p.s.cc = false; changed = true; }
        } else if (p.type === 'solar') {
          const { Vth } = solarParams(p);
          if (!p.s.on && vab > Vth) { p.s.on = true; changed = true; }
          else if (p.s.on && vab < Vth - 1e-6) { p.s.on = false; changed = true; }
        } else {
          if (p.s.burnt) continue;
          if (!p.s.on && vab > p.Vth + 1e-6) { p.s.on = true; changed = true; }
          else if (p.s.on && I < -1e-9) { p.s.on = false; changed = true; }
        }
      }
      if (!changed || iter === 39) {
        names.forEach(k => res.V[k] = V(k));
        if (changed) res.ok = false;
        break;
      }
    }
    for (const p of active) {
      const I = res.I[p.id] || 0, v = res.Vab[p.id] || 0;
      res.P[p.id] = v * I; // power into the part (negative = the part delivers power)
    }
    return res;
  };

  // Step time forward: solve, then update charge, heat, damage, motor speed.
  sim.step = (dt, env = {}) => {
    sim.events = [];
    for (const p of parts) if (p.type === 'solar') p.s.irr = env.irr ?? p.s.irr ?? 1000;
    const r = sim.solve(dt);
    sim.t += dt;
    for (const p of parts) {
      if (p.a == null || p.b == null) continue;
      const I = r.I[p.id] || 0, vab = r.Vab[p.id] || 0, s = p.s;
      const heat = (Pw, theta, tau) => { const target = AMBIENT + theta * Pw; s.T = target + (s.T - target) * Math.exp(-dt / tau); };
      switch (p.type) {
        case 'res': {
          heat(Math.abs(vab * I), p.theta ?? 300, p.tau ?? 6);
          if (!s.burnt && s.T > 420) { s.burnt = true; sim.events.push({ id: p.id, kind: 'burn', msg: `${p.label || 'Resistor'} burned open` }); }
          break;
        }
        case 'led': {
          const ratio = Math.abs(I) / p.Imax;
          if (!s.burnt && ratio > 1) s.damage += (ratio * ratio - 1) * dt / 60;
          s.glow = s.burnt ? 0 : Math.min(1.6, Math.max(0, I) / (p.Inom || 0.02));
          if (!s.burnt && s.damage >= 1) { s.burnt = true; s.on = false; s.glow = 0; sim.events.push({ id: p.id, kind: 'burn', msg: 'LED burned out' }); }
          break;
        }
        case 'buzzer': {
          s.sound = !s.burnt && I > 0.008;
          if (!s.burnt && vab > (p.Vmax || 30)) { s.burnt = true; sim.events.push({ id: p.id, kind: 'burn', msg: 'Buzzer burned out' }); }
          break;
        }
        case 'lamp': {
          const Pw = Math.abs(vab * I);
          s.glow = s.burnt ? 0 : Math.min(1.6, Pw / p.Prated);
          if (!s.burnt && Pw > p.Prated * 1.8) { s.burnt = true; sim.events.push({ id: p.id, kind: 'burn', msg: 'Bulb filament snapped' }); }
          break;
        }
        case 'wire': case 'contact': {
          const R = p.type === 'wire' ? (p.R ?? 0.02) : (s.R ?? p.R ?? 0.01);
          heat(I * I * R, p.theta ?? 60, p.tau ?? 3);
          if (!s.melted && s.T > 160) { s.melted = true; sim.events.push({ id: p.id, kind: 'smoke', msg: 'Wire insulation is melting' }); }
          if (p.type === 'wire' && !s.broken && s.T > 1080) { s.broken = true; sim.events.push({ id: p.id, kind: 'burn', msg: 'The wire melted through (copper melts at 1,085 °C)' }); }
          break;
        }
        case 'fuse': case 'shunt': {
          const rating = p.rating;
          if (!s.blown && rating) {
            const x = Math.abs(I) / rating;
            s.heat = Math.max(0, s.heat + (x * x - 1) * dt);
            if (x > 10 || s.heat > 0.6) { s.blown = true; sim.events.push({ id: p.id, kind: 'fuse', msg: `${p.label || 'Fuse'} blew` }); }
          }
          break;
        }
        case 'cell': {
          // I = current from + through the cell to −. Negative while it powers the circuit.
          const r0 = rint(p.chem, s.soc) * p.n;
          heat(I * I * r0, p.theta ?? 25, (p.theta ?? 25) * (p.Cth ?? 20)); // Cth = heat capacity (J/K): an AA is about 20, an 18650 about 40
          if (s.enabled) s.soc = Math.min(1.04, Math.max(0, s.soc + I * dt / (3600 * p.Ah)));
          const vcell = (vab) / p.n;
          const max = { liion: 4.2, lipo: 4.2, lfp: 3.65, lead: 2.42 }[p.chem];
          if (max && I > 0 && vcell > max + 0.05) {
            s.damage += (vcell - max) * dt / 120;
            if (s.damage > 0.25 && !s.swollen) { s.swollen = true; sim.events.push({ id: p.id, kind: 'swell', msg: 'The cell is swelling: overcharged' }); }
          }
          if (!s.vented && (s.T > 95 || s.damage > 1)) { s.vented = true; sim.events.push({ id: p.id, kind: 'vent', msg: 'The cell vented smoke' }); }
          break;
        }
        case 'cap': {
          s.v = vab;
          const rev = p.polar ? -vab : 0, over = Math.abs(vab) - p.Vmax * 1.1;
          if (!s.vented && (rev > 1.5 || over > 0)) s.damage += (Math.max(0, rev - 1) * 0.2 + Math.max(0, over) * 0.3) * dt;
          if (!s.vented && s.damage > 0.5) s.bulge = true;
          if (!s.vented && s.damage > 1) { s.vented = true; s.v = 0; sim.events.push({ id: p.id, kind: 'pop', msg: 'The capacitor vented with a pop' }); }
          break;
        }
        case 'motor': {
          // k = 1 V per unit speed. dE/dt = (I − b·E)/J, exact exponential step.
          const b = p.b0 ?? 0.044, J = p.J ?? 0.06;
          const target = I / b, tau = J / (b + 1 / p.R);
          s.E = target + (s.E - target) * Math.exp(-dt / tau);
          if (!isFinite(s.E)) s.E = 0;
          s.rpm = Math.max(0, s.E) * (p.rpmPerV ?? 2200);
          heat(I * I * p.R, 20, 20);
          if (!s.burnt && s.T > 150) { s.burnt = true; sim.events.push({ id: p.id, kind: 'burn', msg: 'Motor winding burned' }); }
          break;
        }
        case 'psu': s.Iout = -I; s.Vout = vab; break;
        case 'solar': s.Iout = -I; s.Vout = vab; break;
      }
    }
    sim.last = r;
    return r;
  };

  // Equivalent resistance between two nodes with every source off: what an ohmmeter sees.
  // The meter pushes 1 mA with less than 0.5 V, so LEDs and diodes stay off.
  // Diode test: the meter pushes 1 mA and shows the voltage it takes (an LED shows its forward voltage).
  sim.diodeTest = (na, nb) => {
    if (na === nb) return 0;
    const saved = parts.map(p => p.s.on);
    const r = sim.solve(1, { ohm: [na, nb], dtest: true });
    parts.forEach((p, i) => { p.s.on = saved[i]; });
    const v = (r.V[na] ?? 0) - (r.V[nb] ?? 0);
    return v > 3 ? Infinity : v;
  };
  sim.ohms = (na, nb) => {
    if (na === nb) return 0;
    const r = sim.solve(1, { ohm: [na, nb] });
    const v = (r.V[na] ?? 0) - (r.V[nb] ?? 0);
    return v > 5e4 ? Infinity : v / 0.001;
  };
  return sim;
}

// ---------- environment: sun and wind ----------
// Solar position from latitude, day of year and solar time (hours, 12 = solar noon).
export function sunPosition(lat, day, hour) {
  const rad = Math.PI / 180;
  const decl = 23.44 * Math.sin(rad * (360 / 365) * (284 + day));
  const H = 15 * (hour - 12);
  const sinAlt = Math.sin(lat * rad) * Math.sin(decl * rad) + Math.cos(lat * rad) * Math.cos(decl * rad) * Math.cos(H * rad);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / rad;
  const cosAz = (Math.sin(decl * rad) - Math.sin(alt * rad) * Math.sin(lat * rad)) / (Math.cos(alt * rad) * Math.cos(lat * rad) || 1e-9);
  let az = Math.acos(Math.max(-1, Math.min(1, cosAz))) / rad; // from north
  if (H > 0) az = 360 - az;
  return { alt, az, decl };
}
// Sunlight on a tilted panel (W/m²). Clear-sky beam (Meinel air-mass model) + a little diffuse light.
// clouds: 0 clear .. 1 overcast. tilt from flat, facing (azimuth) 180 = due south.
export function panelIrradiance({ lat, day, hour, tilt = 30, facing = 180, clouds = 0 }) {
  const { alt, az } = sunPosition(lat, day, hour);
  if (alt <= 0) return { G: 0, alt, az, beam: 0 };
  const rad = Math.PI / 180;
  const am = 1 / (Math.sin(alt * rad) + 0.50572 * Math.pow(alt + 6.07995, -1.6364));
  const dni = 1353 * Math.pow(0.7, Math.pow(am, 0.678));
  const cosInc = Math.sin(alt * rad) * Math.cos(tilt * rad) + Math.cos(alt * rad) * Math.sin(tilt * rad) * Math.cos((az - facing) * rad);
  const beam = dni * Math.max(0, cosInc) * (1 - 0.85 * clouds);
  const diffuse = (0.1 * dni + 120 * clouds * Math.sin(alt * rad)) * (1 + Math.cos(tilt * rad)) / 2 * (1 - 0.3 * clouds);
  return { G: Math.max(0, beam + diffuse), alt, az, beam };
}
// Wind turbine output: P = ½·ρ·A·v³·Cp, capped at rated power, zero below cut-in and above cut-out.
export function windWatts({ v, diameter, cp = 0.3, rated = Infinity, cutIn = 3, cutOut = 25, rho = 1.225 }) {
  if (v < cutIn || v >= cutOut) return 0;
  const A = Math.PI * (diameter / 2) ** 2;
  return Math.min(rated, 0.5 * rho * A * v ** 3 * cp);
}
