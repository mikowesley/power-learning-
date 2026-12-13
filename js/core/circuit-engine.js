// Small circuit engine for the lesson breadboard (js/games/circuit.js). The Workshop bench uses
// its own fuller solver (js/bench/sim.js). A small, honest DC solver (Ohm's law + Kirchhoff, via nodal analysis).
// Elements connect two nodes (a, b). Everything is linear except LEDs, which are solved by
// trying on/off states until they agree. Not a pro simulator, just enough to be true.
//
// element: { id, type, a, b, ...params }
//   wire        tiny resistance
//   switch      closed: wire, open: nothing
//   button      pressed: wire, released: nothing
//   resistor    R ohms
//   bulb        R ohms, ratedP watts (brightness = P / ratedP; pops above popAt x rated)
//   motor       R ohms (spin = current)
//   coil        R ohms, turns (an electromagnet: strength ~ turns x amps)
//   fuse        rating amps (blows above it)
//   led         Vf volts, Ron ohms, maxI amps, dir (+1: a = anode)
//   battery     V volts, r ohms internal, dir (+1: + terminal at b), maxI amps (above = short)
//   fault: 'open' makes any element conduct nothing (dead bulb, broken wire, bad switch)

const G_WIRE = 1 / 0.01;

// Boards are a grid of dots; parts sit on the edges between them ("h:row:col" or "v:row:col").
export function edgeEnds(id, cols) {
  const [k, r, c] = id.split(':'); const a = +r * cols + +c;
  return k === 'h' ? [a, a + 1] : [a, a + cols];
}
export function allEdges(cols, rows) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - 1; c++) out.push(`h:${r}:${c}`);
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) out.push(`v:${r}:${c}`);
  return out;
}

function solveLinear(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-12;
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d; if (!f) continue;
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      b[r] -= f * b[i];
    }
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / (A[i][i] || 1e-12); }
  return x;
}

export function conducts(e) {
  if (e.fault === 'open' || e.burnt || e.blown) return false;
  if (e.type === 'switch') return !!e.closed;
  if (e.type === 'button') return !!e.pressed;
  return true;
}

// Resistance a multimeter would read across this one part (power off). Infinity = "OL".
export function partResistance(e) {
  if (!conducts(e)) return Infinity;
  switch (e.type) {
    case 'wire': case 'switch': case 'button': return 0.01;
    case 'fuse': return 0.05;
    case 'resistor': case 'bulb': case 'motor': case 'coil': return e.R;
    case 'led': return Infinity; // a meter's tiny test current usually can't light an LED: reads OL one way
    default: return null; // batteries: don't measure in ohms mode
  }
}

export function solve(nNodes, elements) {
  const ledOn = {};
  let V, info;
  for (let iter = 0; iter < 16; iter++) {
    const G = Array.from({ length: nNodes }, () => new Float64Array(nNodes));
    const I = new Float64Array(nNodes);
    for (let i = 0; i < nNodes; i++) G[i][i] += 1e-7;
    const stamp = (a, b, g) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; };
    const src = (p, m, s) => { I[p] += s; I[m] -= s; };
    info = elements.map(e => {
      let g = 0, Is = 0, p = e.a, m = e.b;
      if (conducts(e)) {
        switch (e.type) {
          case 'wire': case 'switch': case 'button': g = G_WIRE; break;
          case 'fuse': g = 1 / 0.05; break;
          case 'resistor': case 'bulb': case 'motor': case 'coil': g = 1 / e.R; break;
          case 'battery': g = 1 / (e.r || 0.3); p = e.dir < 0 ? e.a : e.b; m = e.dir < 0 ? e.b : e.a; Is = e.V * g; break;
          case 'led': p = e.dir < 0 ? e.b : e.a; m = e.dir < 0 ? e.a : e.b;
            if (ledOn[e.id]) { g = 1 / (e.Ron || 25); Is = (e.Vf || 1.9) * g; } else g = 1e-9; break;
        }
      }
      if (g) stamp(e.a, e.b, g);
      if (Is) src(p, m, Is);
      return { e, g, Is, p, m };
    });
    V = solveLinear(G, I);
    let changed = false;
    for (const x of info) {
      if (x.e.type !== 'led' || !conducts(x.e)) continue;
      const vpm = V[x.p] - V[x.m];
      const fwd = x.g * vpm - x.Is;
      if (!ledOn[x.e.id] && vpm > (x.e.Vf || 1.9) + 0.02) { ledOn[x.e.id] = true; changed = true; }
      else if (ledOn[x.e.id] && fwd < -1e-6) { ledOn[x.e.id] = false; changed = true; }
    }
    if (!changed) break;
  }
  const res = { V, el: {}, short: false, burn: [], blow: [], lights: 0, maxLight: 0 };
  for (const { e, g, Is, p, m } of info) {
    const Vd = V[e.a] - V[e.b];
    let I = g * Vd;
    if (e.type === 'battery') I = (p === e.a ? I - Is : I + Is);
    if (e.type === 'led') { const f = g * (V[p] - V[m]) - Is; I = p === e.a ? f : -f; }
    const o = { I, Vd, P: Math.abs(Vd * I), light: 0, spin: 0 };
    if (e.type === 'bulb' && conducts(e)) {
      o.light = Math.min(1.3, o.P / e.ratedP);
      if (o.P > (e.popAt || 2.5) * e.ratedP) res.burn.push(e.id);
    }
    if (e.type === 'led' && conducts(e)) {
      const fwd = Math.max(0, e.dir < 0 ? -I : I);
      o.light = Math.min(1.3, fwd / (e.Inom || 0.02));
      if (fwd > (e.maxI || 0.03)) res.burn.push(e.id);
    }
    if (e.type === 'motor') o.spin = I;
    if (e.type === 'coil') o.field = Math.abs(I) * (e.turns || 0);
    if (e.type === 'fuse' && Math.abs(I) > e.rating) res.blow.push(e.id);
    if (e.type === 'battery') { o.out = e.dir < 0 ? -I : I; if (Math.abs(I) > (e.maxI || 2)) { res.short = true; o.hot = true; } }
    if (o.light > 0.05) res.lights++;
    res.maxLight = Math.max(res.maxLight, o.light);
    res.el[e.id] = o;
  }
  return res;
}
