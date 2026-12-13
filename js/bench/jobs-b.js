// Customer jobs 7-12: garage breaker, shed solar kit, ranch wind, lithium charging, off-grid cabin, rooftop quote.
import { h } from '../core/ui.js';
import { benchSound } from '../core/fx.js';
import { usd } from './parts.js';
import { choice, order, calc, readMatches } from './jobkit.js';
import { clampMeter, AWG } from './handtools.js';
import { fmtV, fmtAmps } from './meter.js';
import { psuPanel, sunPanel } from './tools.js';
import { windWatts } from './sim.js';

const off = { enabled: false };
const tasks = (list) => {
  const el = h('ul.tasks', list.map(t => h('li', { 'data-task': t.k }, t.t)));
  const done = new Set();
  return { el, tick(k) { if (done.has(k)) return false; done.add(k); el.querySelector(`[data-task="${k}"]`)?.classList.add('done'); benchSound('beep'); return true; }, has: k => done.has(k), get n() { return done.size; } };
};
const fact = (rows) => h('div.panel', h('div.kv', rows.flatMap(([k, v]) => [h('b', k), h('span', { html: v })])));

// ---------------------------------------------------------------- 7
const garage = {
  id: 'garage', n: 7, level: 8, title: 'Garage breaker keeps tripping', who: 'Carlos, weekend woodworker', where: 'Detached garage',
  note: '"The garage breaker trips every time I run the space heater and the shop vac together. Just put in a bigger breaker, a 20 or a 30, whatever. I\'ll pay."',
  quote: 120, budget: 5, minutes: 40, bring: 'Clamp meter with a line splitter, multimeter',
  parts: [['Line splitter (shop tool)', 0], ['Outlet circuit tester', 0]],
  steps: [
    {
      title: 'Read what\'s installed', text: 'You open nothing yet: you read the labels.', ppe: false,
      run(area, ctx) {
        area.append(fact([['Breaker', '15 A, single pole, 120 V'], ['Wire (printed on the jacket)', '<span class="mono">14-2 W/G TYPE NM-B 600V</span>'], ['On this circuit', '4 outlets and the garage lights'], ['Heater label', '1500 W, 120 V'], ['Shop vac label', '120 V, 9.5 A']]));
        choice(area, ctx, { q: 'What is the largest breaker allowed on 14 AWG copper house wire?', shuffle: false, options: [
          { t: '15 A', ok: true, why: 'The US electrical code (NEC 240.4(D)) limits 14 AWG copper to a 15 A breaker. The breaker protects the <b>wire</b>, not the appliance.' },
          { t: '20 A', why: '20 A needs 12 AWG copper.', min: 2 },
          { t: '30 A', why: '30 A needs 10 AWG copper.', min: 2 },
        ] });
      },
    },
    {
      title: 'Measure the real current', text: 'Plug each tool into a <b>line splitter</b> and clamp it. First try clamping the whole cord to see why you need the splitter.',
      hint: 'Pick an appliance, then use the line splitter 1× side. Do it for the heater and for the shop vac.',
      run(area, ctx) {
        let which = 'heater';
        const amps = { heater: 12.5, vac: 9.2 };
        const T = tasks([{ k: 'cord', t: 'Clamp a whole cord (see what happens)' }, { k: 'heater', t: 'Heater current' }, { k: 'vac', t: 'Shop vac current' }]);
        const sel = h('div.selrow', h('span.small.muted', 'Running:'), ...[['heater', 'Space heater'], ['vac', 'Shop vac']].map(([k, n]) => h('button.bbtn' + (k === which ? '.on' : ''), { 'data-load': k, onclick: e => { which = k; sel.querySelectorAll('.bbtn').forEach(b => b.classList.toggle('on', b.dataset.load === k)); } }, n)));
        const cm = clampMeter({ amps: () => amps[which] * (0.98 + Math.random() * 0.04), onRead: r => {
          ctx.labor(1, 'measuring');
          if (r.where === 'cord') T.tick('cord');
          else if (Math.abs(r.value - amps[which]) < 1) T.tick(which);
          if (T.n === 3 && !ctx.cur.nextShown) ctx.done();
        } });
        area.append(sel, cm.el, T.el);
      },
    },
    {
      title: 'Do the math', text: 'Both running at once on this circuit:', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'Heater 12.5 A + shop vac 9.2 A = how many amps on the 15 A circuit?', unit: 'A', answer: 21.7, tol: 0.02, work: '12.5 + 9.2 = <b>21.7 A</b>. That\'s 145% of the breaker rating, so it trips (a few seconds to a minute at that overload). And the code says continuous loads like a heater should stay under 80% of the breaker: <b>12 A</b> on a 15 A circuit.' });
      },
    },
    {
      title: 'The fix', text: 'Carlos wants a bigger breaker.', ppe: false,
      run(area, ctx) {
        choice(area, ctx, { q: 'What do you do?', options: [
          { t: 'Keep the 15 A breaker. Run the heater on a different circuit (or one tool at a time), and quote a new 20 A circuit in 12 AWG wire, installed by a licensed electrician', ok: true, why: 'The breaker is doing its job. A new dedicated circuit for the heater (12 AWG, 20 A, with a permit) is the real fix.' },
          { t: 'Swap in a 20 A breaker', why: '<b>Fire risk.</b> At 21.7 A, every foot of 14 AWG wire makes about 1.2 W of heat inside the wall (P = I²R), and the 20 A breaker would let it run for hours. The insulation is rated 60–90 °C. That\'s exactly how garage fires start.', min: 3, danger: true },
          { t: 'Run the heater on a long extension cord from the house', why: 'A light 16 AWG cord at 12.5 A runs hot, and a coiled cord gets hotter. Space heater makers say: plug straight into the wall.', min: 2 },
        ], onRight() { ctx.done(); } });
        area.querySelectorAll('.copt').forEach(b => { if (/20 A breaker$/.test(b.textContent)) b.addEventListener('click', () => ctx.violate('oversize', 'Picked a 20 A breaker on 14 AWG wire: a fire hazard and against the electrical code.')); });
      },
    },
    {
      title: 'Prove the circuit is now within limits', text: 'The heater now runs on the laundry circuit. Clamp the garage circuit with the shop vac and the lights running (line splitter, 1× side).',
      run(area, ctx) {
        const cm = clampMeter({ amps: () => 10.0 + Math.random() * 0.15, onRead: r => {
          if (r.where === 'hot' && r.value < 12 && !ctx.cur.nextShown) { ctx.verify(); ctx.done(); }
        } });
        area.append(cm.el, h('p.small.muted', 'Target: under 12 A (80% of 15 A).'));
      },
    },
  ],
  pro: 'A pro measures before touching the panel, then explains that the breaker protects the wire. Upsizing a breaker on the same wire is one of the most common (and dangerous) DIY "fixes". Work inside the panel, new circuits and permits are for a licensed electrician in nearly every US state. New garage circuits also need GFCI protection (and, in many places, AFCI).',
  rw: ['The clamp readings are typical: a 1500 W heater draws 12.5 A at 120 V; a 9.5 A shop vac runs at about 9 A once it\'s spinning (much more for a split second at start-up).', 'Breakers trip on heat over time: about 145% load trips a 15 A breaker in roughly 10 seconds to a few minutes, depending on the brand.'],
};

// ---------------------------------------------------------------- 8
const shed = {
  id: 'shed', n: 8, level: 11, title: 'Shed solar light kit', who: 'Pat, hobby farmer', where: 'Backyard shed, Denver CO',
  note: '"I bought a little solar kit for my shed: a 20 W panel, a 12 V battery, a charge controller and an LED light bar. The instructions are useless. Can you hook it up so it actually works in winter?"',
  quote: 140, budget: 6, minutes: 50, bring: 'Multimeter (10 A jack), wire, inline fuse',
  parts: [['Inline ATO fuse holder + 5 A fuse', 3], ['14 AWG wire, red and black, 10 ft', 2.5]],
  steps: [
    {
      title: 'Hook it up in the right order', text: 'Small solar kits have one order that matters.',
      run(area, ctx) {
        order(area, ctx, { q: 'In what order do you connect things?', items: [
          { t: 'Cover the panel (or leave its plug apart)', why: 'A panel in daylight is live the whole time you\'re wiring.', hint: 'Make the panel safe first.' },
          { t: 'Battery to the controller\'s BATT terminals, with a fuse on the + wire close to the battery', why: 'The fuse protects the wire if it ever shorts. Most controllers read the battery to decide if the system is 12 V or 24 V, so the battery goes first.', hint: 'The battery comes before the panel.', danger: { key: 'order', msg: 'Connected the panel before the battery. Many controllers can be confused or damaged by panel voltage with no battery.' } },
          { t: 'Panel to the controller\'s PV terminals, then uncover it', hint: 'Then the panel.', danger: { key: 'order', msg: 'Connected the panel before the battery. Many controllers can be confused or damaged by panel voltage with no battery.' } },
          { t: 'Light bar to the LOAD terminals', why: 'The load output turns the light off before the battery is drained too far (low-voltage disconnect).', hint: 'The light goes last.' },
        ], onDone() { ctx.spend(3, 'inline fuse'); ctx.spend(2.5, 'wire'); ctx.labor(15, 'mounting and wiring'); ctx.done(); } });
      },
    },
    {
      title: 'Measure it charging', text: 'The kit is on the bench. Panel on the left rails, battery (half charged) on the right rails, controller and fuse between them. It\'s a December noon in Denver. Measure: 1) the panel voltage while charging, 2) the battery voltage, 3) the charging current. For current, tap Power (it disconnects the battery; in real life you would also cover the panel), pull the yellow wire, put the meter in the gap, and use the <b>10 A jack</b>: it\'s about 1 A, too much for the 400 mA jack.',
      hint: 'Panel: red on the left + rail, black on the left − rail. Battery: right + and − rails. Current: tap Power (off), tap the yellow wire, Pull it out. Move the red lead to the 10A jack, dial to A⎓. Red probe on hole h3, black on the right + rail. Tap Power.',
      run(area, ctx) {
        const env = {};
        const { el, bench } = ctx.bench({ rows: 10, env, preset: [
          { cat: 'panel20', slot: 0, a: 'L+:2', b: 'L-:2' },
          { cat: 'sla12', slot: 2, a: 'R+:2', b: 'R-:2', soc: 0.45, s: { ...off } },
          { cat: 'wire', a: 'L-:9', b: 'R-:9', color: 'black' },
          { cat: 'ctrl', a: 'L+:3', b: 'e3' },
          { cat: 'fuse5', a: 'd3', b: 'f3' },
          { cat: 'wire', a: 'h3', b: 'R+:5', color: 'yellow' },
        ] });
        area.append(el, h('h3.toolh', 'Sunlight'), sunPanel(env, { city: 1, month: 11, hour: 12, tilt: 40 }));
        const T = tasks([{ k: 'pv', t: 'Panel voltage while charging' }, { k: 'bat', t: 'Battery voltage' }, { k: 'amp', t: 'Charging current (10 A jack)' }]);
        area.append(T.el);
        ctx.on({ onRead(r, b) {
          const on = b.poweredSources();
          if (readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-', test: v => v > 10 && v < 17 }, b) && on && T.tick('pv')) b.setStatus(`<b>${fmtV(r.value)}</b> on the panel, not its 21.6 V label. A PWM controller connects the panel straight to the battery, so the panel sits at battery voltage. (An MPPT controller lets it run near 18 V and converts the extra voltage into extra current.)`, 'ok');
          if (readMatches(r, { mode: 'vdc', a: 'R+', b: 'R-', test: v => v > 11 }, b) && T.tick('bat')) b.setStatus(`Battery: <b>${fmtV(r.value)}</b>. A 12 V lead-acid battery rests at about 12.7 V full and 12.2 V half full; it reads higher while charging.`, 'ok');
          if (r.ok && r.mode === 'a' && Math.abs(r.value) > 0.3 && T.tick('amp')) b.setStatus(`<b>${fmtAmps(Math.abs(r.value))}</b> into the battery. That's ${(Math.abs(r.value) * 13).toFixed(0)} W or so of the panel's 20 W rating: low winter sun, and a PWM controller wastes the panel's extra voltage.`, 'ok');
          if (T.n === 3 && !ctx.cur.nextShown) { ctx.verify(); ctx.done(); }
        }, onMeter(k, info) { if (k === 'fuse' && info.jack !== 'a') bench.setStatus('<b>Pop.</b> About 1 A through the 400 mA jack blew its fuse. Above 400 mA, move the red lead to the 10A jack.', 'bad'); } });
      },
    },
    {
      title: 'Will it last through winter?', text: 'The light bar is 3 W and Pat uses it about 5 hours a day. Denver in December gets about 4.5 "peak sun hours" on a panel tilted 40°.', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'How many watt-hours per day does the 20 W panel make in December? Use 75% for all the real losses (dirt, heat, PWM, battery).', unit: 'Wh/day', answer: 67.5, tol: 0.08, work: '20 W × 4.5 h × 0.75 = <b>67.5 Wh/day</b>, and the light uses 3 W × 5 h = 15 Wh/day. Plenty, even on short days.', onRight() {
          calc(area, ctx, { q: 'The battery is 12 V × 7 Ah = 84 Wh. Lead-acid lasts longest if you only use about half. How many cloudy days can it run the light (15 Wh/day)?', unit: 'days', answer: 2.8, tol: 0.08, work: '84 Wh × 0.5 = 42 Wh usable. 42 ÷ 15 = <b>2.8 days</b> with no sun at all.' });
        } });
      },
    },
  ],
  pro: 'A pro fuses the battery + wire within about 7 inches of the battery, sizes the fuse to the wire (not the load), tilts the panel near the latitude plus 15° for winter (about 55° in Denver), and keeps trees and the shed roof from shading it: one shaded cell can cut a small panel\'s output by half. They also check the controller\'s battery type setting: sealed AGM, flooded and lithium all charge differently.',
  rw: ['The panel model is simplified: it delivers its light current until the voltage nears its knee, then clamps. Real panels have a smooth curve and lose about 0.4% of power per °C of heat.', '"Peak sun hours" for Denver in December is about 4–5 on a tilted panel (NREL data). The 75% derate covers dirt, wiring, heat, PWM and battery losses.'],
};

// ---------------------------------------------------------------- 9
const wind = {
  id: 'wind', n: 9, level: 12, title: 'Ranch wind turbine check', who: 'The Bakers, cattle ranch', where: 'Near Laramie, WY',
  note: '"We\'re thinking about a small wind turbine for the ranch. The dealer says a 30-foot tower is fine. Our neighbor says go taller. Who\'s right, and is it worth it?"',
  quote: 250, budget: 0, minutes: 60, bring: 'A year of anemometer data, a calculator',
  parts: [],
  steps: [
    {
      title: 'Wind speed at hub height', text: 'An anemometer on a 10 m (33 ft) mast logged an average of <b>5.0 m/s</b> for a year. Wind is slower near the ground because the ground drags on it. A standard estimate: v<sub>2</sub> = v<sub>1</sub> × (h<sub>2</sub> / h<sub>1</sub>)<sup>1/7</sup>.', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'Average wind speed at 24 m (80 ft)?', unit: 'm/s', answer: 5.67, tol: 0.025, work: '5.0 × (24 / 10)<sup>1/7</sup> = 5.0 × 1.133 = <b>5.67 m/s</b>.' });
      },
    },
    {
      title: 'The cube law', text: 'Power in the wind goes with the <b>cube</b> of the speed: P = ½ × ρ × A × v³ × Cp.', ppe: false,
      run(area, ctx) {
        const v = h('input.knob', { type: 'range', min: 0, max: 16, step: 0.5, value: 5, 'aria-label': 'Wind speed' });
        const out = h('div.readout');
        const upd = () => { const s = +v.value; const P = windWatts({ v: s, diameter: 3, rated: 2500 }); out.innerHTML = `<b>${Math.round(P)} W</b><span>${s} m/s · 3 m rotor · Cp 0.30</span>`; };
        v.oninput = upd; upd();
        area.append(h('div.tool', h('div.toolhead', h('b', 'Turbine power curve'), h('span.tag', '3 m rotor')), h('label.wrow', h('span', 'Wind speed'), v), out, h('p.rw', 'Below 3 m/s it doesn\'t start (cut-in); it holds 2.5 kW above about 12 m/s (rated); it stops above 25 m/s to protect itself.')));
        calc(area, ctx, { q: 'At 5.67 m/s instead of 5.0 m/s, how many times more power?', unit: '×', answer: 1.457, tol: 0.03, work: '(5.67 / 5.0)³ = 1.134³ = <b>1.46×</b>. A 13% faster wind gives 46% more power. Height matters a lot.' });
      },
    },
    {
      title: 'Check against the turbine\'s own data', text: 'A neighbor has the same 3 m turbine on an 80 ft tower. Its controller logged <b>48.1 V</b> and <b>13.8 A</b> DC going into the battery bank at a steady 8 m/s.', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'What power is that?', unit: 'W', answer: 664, tol: 0.02, work: '48.1 V × 13.8 A = <b>664 W</b>. The cube-law formula at 8 m/s gives ½ × 1.225 × 7.07 m² × 8³ × 0.30 = 665 W. The real machine matches the physics.', onRight() { ctx.verify(); ctx.done(); } });
      },
    },
    {
      title: 'Is it worth it?', text: 'At 80 ft, the turbine averages about <b>452 W</b> over a year. (The average of v³ is higher than the cube of the average speed: about 1.9× for typical wind, a "Rayleigh" spread.)', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'How many kWh per year is 452 W, all year round?', unit: 'kWh/yr', answer: 3960, tol: 0.03, work: '452 W × 8,760 h = 3,960,000 Wh = <b>3,960 kWh/yr</b>. Worth about $515 a year at Wyoming\'s ~13¢/kWh.', onRight() {
          choice(area, ctx, { q: 'Installed with an 80 ft tower, it\'s about $28,000. What do you tell the Bakers?', options: [
            { t: 'The neighbor is right about height, but at about $515 a year it takes 50+ years to pay back. Solar panels make that energy for a fraction of the cost; wind only wins far from the grid', ok: true, why: 'Small wind rarely pays back in the US. Solar costs dropped about 90% since 2010; small turbines didn\'t. A pro gives the honest answer.' },
            { t: 'Buy it with the 30 ft tower to save money', why: 'At 30 ft, near barns and trees, the wind is slower and turbulent: less energy and more wear. That\'s the classic small-wind mistake.', min: 3 },
            { t: 'Buy it: free energy forever', why: 'Turbines need maintenance (bearings, blades, tower climbs) and last 15–20 years. It won\'t pay back in its lifetime here.', min: 3 },
          ] });
        } });
      },
    },
  ],
  pro: 'A pro starts with real wind data at hub height (a year of measurements, or a calibrated wind map), puts the rotor at least 30 ft above anything within 500 ft, checks zoning and tower permits, and compares the cost per kWh with solar. For most homes and ranches that are on the grid, solar wins. Wind makes sense off-grid in windy places, often paired with solar because winter is windier and summer is sunnier.',
  rw: ['The 1/7 power law is a rule of thumb for open ground; over trees and buildings the wind slows more near the ground.', 'Rayleigh factor: for typical wind, the average of v³ is about 1.9× the cube of the average speed. Real sites vary.', 'Cp 0.30 is a typical small-turbine efficiency. The physical maximum (Betz limit) is 0.59.'],
};

// ---------------------------------------------------------------- 10
const lithium = {
  id: 'lithium', n: 10, level: 13, title: 'Charge a lithium cell the right way', who: 'Sam, trail runner', where: 'Bench',
  note: '"The charger for my headlamp\'s 18650 battery died. Can you charge it for me? I need it tomorrow morning."',
  quote: 15, budget: 1, minutes: 30, bring: 'Bench power supply, multimeter, fireproof bag',
  parts: [],
  steps: [
    {
      title: 'Check the cell first', text: 'Before charging any lithium cell, measure it. A cell below about 2.5 V may be damaged inside; pros won\'t fast-charge it. Look for dents or a torn wrap too.',
      hint: 'V⎓, red on the + rail, black on the − rail.',
      run(area, ctx) {
        ctx.needOnAction(['glasses'], 'while handling a lithium cell');
        const { el } = ctx.bench({ rows: 6, preset: [{ cat: 'li18650', slot: 0, a: 'L+:3', b: 'L-:3', soc: 0.12 }] });
        area.append(el);
        ctx.on({ onRead(r, b) {
          if (readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-', test: v => v > 2.5 && v < 4.3 }, b) && !ctx.cur.nextShown) {
            ctx.data.v0 = r.value;
            b.setStatus(`<b>${fmtV(r.value)}.</b> Low, but above 2.5 V and the wrap is intact. Safe to charge.`, 'ok'); ctx.done();
          }
        } });
      },
    },
    {
      title: 'Set the supply: CC/CV', text: 'Lithium-ion charges in two phases: <b>constant current</b> (CC) until the cell reaches 4.20 V, then <b>constant voltage</b> (CV) at 4.20 V while the current tapers. A bench supply does exactly that: set the voltage to <b>4.20 V</b> and the current limit to about <b>0.5C</b> (half the capacity: 1.5 A for a 3,000 mAh cell). Then turn the output on and fast-forward time.',
      hint: 'Voltage knob to 4.20 V. Current knob to 1.50 A (anything 0.3–1.5 A is fine). Output ON. Then tap 600× to speed up. Stop when the current drops below 0.15 A (C/20).',
      run(area, ctx) {
        ctx.needOnAction(['glasses'], 'while charging a lithium cell');
        const { el, bench } = ctx.bench({ rows: 6, speeds: true, preset: [
          { cat: 'psu', slot: 2, a: 'L+:2', b: 'L-:2', Vset: 5, Ilim: 0.1, s: { on: false } },
          { cat: 'li18650', slot: 0, a: 'L+:3', b: 'L-:3', soc: 0.12 },
        ] });
        const psu = bench.partByCat('psu');
        ctx.data.psuEl = h('div', h('h3.toolh', 'Bench power supply'), psuPanel(bench, psu));
        area.append(ctx.data.psuEl, el);
        const T = tasks([{ k: 'set', t: 'Supply set to 4.20 V, 0.3–1.5 A, output on' }, { k: 'cc', t: 'Constant-current phase' }, { k: 'cv', t: 'Constant-voltage phase: current tapers below 0.15 A' }]);
        area.append(T.el);
        let warned = false;
        ctx.on({ onTick(b) {
          const cell = b.partByCat('li18650'); const p = b.sim?.get(psu.uid); if (!p || !cell) return;
          const I = p.s.Iout || 0;
          if (p.s.on && p.Vset > 4.25 && !warned) { warned = true; b.setStatus(`The supply is set to ${p.Vset.toFixed(2)} V. Above 4.20 V a lithium cell overcharges: lithium plates out, it swells, and it can catch fire. Turn the output off now.`, 'bad'); ctx.violate('overcharge', 'Charged a lithium cell above 4.20 V.'); }
          if (p.s.on && Math.abs(p.Vset - 4.2) < 0.026 && p.Ilim >= 0.3 && p.Ilim <= 1.55) T.tick('set');
          if (T.has('set') && p.s.cc && I > 0.25) T.tick('cc');
          if (T.has('cc') && !p.s.cc && I < 0.15 && I > 0) { if (T.tick('cv')) b.setStatus(`<b>Charged.</b> The current tapered to ${fmtAmps(I)}: the cell is full. Turn the output off. A full cell rests at about 4.15–4.20 V.`, 'ok'); }
          if (T.n === 3 && !ctx.cur.nextShown) ctx.done();
        }, onEvent(ev, p, b) { if (ev.kind === 'swell' || ev.kind === 'vent') { b.setStatus('The cell is swelling and venting: overcharged. In real life: get it outside onto concrete or sand, away from anything that burns. Never use water on a big lithium fire; a small cell can be smothered or drowned in a bucket of water.', 'bad'); ctx.violate('overcharge', 'Overcharged a lithium cell.'); ctx.spend(8, 'replacement 18650'); } } });
      },
    },
    {
      title: 'Verify', text: 'Output off. Measure the cell.', reuse: true,
      hint: 'V⎓, red on the + rail, black on the − rail, supply output off.',
      run(area, ctx) {
        const prev = ctx.reuse();
        if (ctx.data.psuEl) area.append(ctx.data.psuEl);
        if (prev) area.append(prev.el);
        ctx.on({ onTick: null, onRead(r, b) {
          const psu = b.partByCat('psu');
          if (psu?.s.on) return;
          if (readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-', test: v => v > 4.1 && v < 4.22 }, b) && !ctx.cur.nextShown) { b.setStatus(`<b>${fmtV(r.value)}</b> at rest: full and not overcharged.`, 'ok'); ctx.verify(); ctx.done(); }
        } });
      },
    },
  ],
  pro: 'A pro uses a dedicated lithium charger with temperature sensing when one is available, charges on a non-flammable surface, never leaves it unattended, never charges below 0 °C (lithium plates onto the anode), and recycles any cell that was below 2.0–2.5 V, got hot, or has a dent. Bench-supply charging is fine for testing if you set 4.20 V and a sensible current limit before connecting the cell.',
  rw: ['The cell model: open-circuit voltage from a typical Li-ion curve, about 35–70 mΩ inside. Above 100% the voltage climbs steeply, which is what overcharge damage looks like on a meter.', 'Chargers usually stop at C/10 to C/20 (0.3 A to 0.15 A here). Stopping a little early (4.1 V) gives a battery many more cycles.'],
};

// ---------------------------------------------------------------- 11
const LOADS = [['LED lights', 40, 5], ['DC fridge (average)', 21, 24], ['Laptop', 60, 4], ['Water pump', 100, 0.5], ['Router and phones', 10, 24]];
const cabin = {
  id: 'cabin', n: 11, level: 13, title: 'Off-grid cabin sizing', who: 'Lee and Morgan', where: 'Mountain cabin, Colorado',
  note: '"We\'re building a cabin 2 miles from the nearest power line. Bringing in the grid would cost $60,000. Can you size a solar system that keeps the lights and the fridge on year-round?"',
  quote: 300, budget: 0, minutes: 60, bring: 'Load list, sun data, wire tables',
  parts: [],
  steps: [
    {
      title: 'Daily energy', text: 'Start from what they use. Watts × hours each day.', ppe: false,
      run(area, ctx) {
        area.append(h('div.panel', h('table.inv', LOADS.map(([n, w, hh]) => h('tr', h('td', n), h('td.mono', `${w} W × ${hh} h`))))));
        calc(area, ctx, { q: 'Total watt-hours per day?', unit: 'Wh/day', answer: 1234, tol: 0.03, work: '200 + 504 + 240 + 50 + 240 = <b>1,234 Wh/day</b>, about 1.2 kWh.' });
      },
    },
    {
      title: 'Panels', text: 'Size for the worst month: December in the Colorado mountains gives about <b>4.0 peak sun hours</b> on steeply tilted panels. Use <b>0.75</b> for real-world losses.', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'How many watts of panels?', unit: 'W', answer: 411, tol: 0.06, work: '1,234 ÷ (4.0 × 0.75) = <b>411 W</b>. Two 220 W panels (440 W) is the real-world pick, and many installers would add a third for snowy weeks.' });
      },
    },
    {
      title: 'Battery bank', text: 'Two cloudy days of storage, LiFePO4 batteries (use 80% of their capacity).', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'How many watt-hours of battery?', unit: 'Wh', answer: 3085, tol: 0.05, work: '1,234 × 2 ÷ 0.8 = <b>3,085 Wh</b>. At 25.6 V (a 24 V LiFePO4 bank) that\'s 121 Ah: a 24 V 150 Ah battery gives some margin.' });
      },
    },
    {
      title: 'Charge controller', text: 'Panels: 440 W. Battery: 24 V. Controller current ≈ panel watts ÷ battery volts × 1.25 (safety margin for cold, bright days).', ppe: false,
      run(area, ctx) {
        choice(area, ctx, { q: 'Which MPPT controller?', shuffle: false, options: [
          { t: '10 A', why: '440 ÷ 24 × 1.25 = 22.9 A. A 10 A controller would clip the power or overheat.', min: 2 },
          { t: '20 A', why: '22.9 A is more than 20 A.', min: 2 },
          { t: '30 A', ok: true, why: '440 ÷ 24 × 1.25 = 22.9 A, so 30 A is the next standard size.' },
          { t: '60 A', why: 'It works, but costs twice as much for no benefit.', min: 1, usd: 0 },
        ] });
      },
    },
    {
      title: 'Wire size', text: 'The battery bank sits in a shed <b>40 ft</b> from the cabin\'s DC load center. Max current <b>10.8 A</b> at <b>25.6 V</b>. Keep the voltage drop under <b>3%</b>. Drop = I × R, and the current goes out and back (80 ft of wire).', ppe: false,
      run(area, ctx) {
        const drop = g => 10.8 * 80 * AWG[g].ohmKft / 1000 / 25.6 * 100;
        area.append(h('div.panel', h('table.inv', [14, 12, 10, 8].map(g => h('tr', h('td', `${g} AWG copper`), h('td.mono', `${AWG[g].ohmKft} Ω per 1,000 ft`))))));
        choice(area, ctx, { q: 'Smallest wire that keeps the drop under 3%?', shuffle: false, options: [14, 12, 10, 8].map(g => ({ t: `${g} AWG`, ok: g === 8, why: `80 ft × ${AWG[g].ohmKft} Ω/1000 ft × 10.8 A = ${(drop(g) * 0.256).toFixed(2)} V = <b>${drop(g).toFixed(1)}%</b>${g === 8 ? '. Under 3%.' : ', over 3%.'}`, min: 2 })), onRight() { ctx.data.awg = 8; ctx.done(); } });
      },
    },
    {
      title: 'Prove it on the bench', text: 'The battery bank feeds 40 ft of 8 AWG cable (out and back) to the loads. Measure the voltage at the battery and at the load center. The drop must be under 3%.',
      hint: 'V⎓. Battery: red on the + rail, black on the − rail. Loads: red on hole c4, black on hole c9. Tap Power first.',
      run(area, ctx) {
        const R = 40 * AWG[8].ohmKft / 1000;
        const { el } = ctx.bench({ rows: 10, preset: [
          { cat: 'lfp24', slot: 0, a: 'L+:2', b: 'L-:2', soc: 0.6, s: { ...off } },
          { cat: 'run', a: 'L+:4', b: 'a4', R, color: 'red' },
          { cat: 'dcload', a: 'e4', b: 'e9' },
          { cat: 'run', a: 'a9', b: 'L-:9', R, color: 'black' },
        ] });
        area.append(el);
        const T = tasks([{ k: 'bat', t: 'Voltage at the battery' }, { k: 'load', t: 'Voltage at the load center' }]);
        area.append(T.el);
        let vb = 0, vl = 0;
        ctx.on({ onRead(r, b) {
          if (!b.poweredSources()) return;
          if (readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-', test: v => v > 24 }, b) && T.tick('bat')) { vb = r.value; b.setStatus(`Battery: <b>${fmtV(vb)}</b>.`, 'ok'); }
          if (readMatches(r, { mode: 'vdc', a: '4L', b: '9L', test: v => v > 22 }, b) && T.tick('load')) { vl = r.value; }
          if (T.n === 2 && !ctx.cur.nextShown) {
            const pct = (vb - vl) / vb * 100;
            b.setStatus(`Loads: <b>${fmtV(vl)}</b>. Drop: ${fmtV(vb - vl)} = <b>${pct.toFixed(1)}%</b>. ${pct < 3 ? 'Under 3%: the wire is big enough.' : 'Over 3%.'}`, pct < 3 ? 'ok' : 'warn');
            if (pct < 3) { ctx.verify(); ctx.done(); }
          }
        } });
      },
    },
  ],
  pro: 'A pro adds a margin for growth, sizes for the darkest month, chooses LiFePO4 for a cabin that may freeze only if the battery has low-temperature charge protection (or keeps it in a heated space), fuses every battery cable at the battery, and uses a generator or extra panels for long snowy spells. Voltage drop over 3% wastes energy and makes inverters and DC fridges cut out early.',
  rw: ['4.0 peak sun hours is a typical December figure for steeply tilted panels in the Colorado mountains (NREL). Snow on panels can drop it to zero for days.', 'Wire resistance is for copper at 20 °C; it rises about 0.4% per °C.'],
};

// ---------------------------------------------------------------- 12
const rooftop = {
  id: 'rooftop', n: 12, level: 18, title: 'Rooftop solar quote', who: 'The Okafor family', where: 'Phoenix, AZ',
  note: '"Our summer electric bills are brutal. We use about 1,100 kWh a month on average. How big a solar system do we need, what does it cost, and is it worth it now?"',
  quote: 400, budget: 0, minutes: 60, bring: 'Utility bills, roof photos, one module for testing',
  parts: [],
  steps: [
    {
      title: 'System size', text: 'In Phoenix, each kW of panels makes about <b>1,750 kWh a year</b> on a south-facing roof (NREL PVWatts, after real losses).', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'They use 1,100 kWh × 12 = 13,200 kWh a year. How many kW of panels?', unit: 'kW', answer: 7.54, tol: 0.04, work: '13,200 ÷ 1,750 = <b>7.5 kW</b>. With 400 W modules, that\'s 19 panels (7.6 kW).' });
      },
    },
    {
      title: 'Test a module', text: 'Before designing the strings, check one module on the bench in full sun (1,000 W/m², 25 °C). Measure its open-circuit voltage.',
      hint: 'V⎓, red on the + rail, black on the − rail. Nothing else is connected, so you read Voc.',
      run(area, ctx) {
        const env = { irr: 1000 };
        const { el } = ctx.bench({ rows: 6, env, preset: [{ cat: 'module400', slot: 0, a: 'L+:3', b: 'L-:3' }] });
        area.append(el);
        ctx.on({ onRead(r, b) {
          if (readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-', test: v => v > 35 }, b) && !ctx.cur.nextShown) { ctx.data.voc = r.value; b.setStatus(`<b>${fmtV(r.value)}</b> open-circuit, matching the 37.1 V on the label.`, 'ok'); ctx.verify(); ctx.done(); }
        } });
      },
    },
    {
      title: 'String design', text: 'Panel voltage <b>rises</b> in the cold: about +0.27% per °C below 25 °C. Phoenix\'s coldest mornings are near −1 °C, so each module can reach 37.1 V × 1.07 = <b>39.7 V</b>. The inverter\'s maximum input is <b>600 V</b>.', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'Most modules allowed in one series string?', unit: 'modules', answer: 15, tol: 0.001, work: '600 ÷ 39.7 = 15.1, round <b>down</b> to 15. So 19 modules go in two strings (10 + 9).' });
      },
    },
    {
      title: 'Price and payback', text: 'Installed solar in the US averages about <b>$3.00 per watt</b> (late 2026, before incentives).', ppe: false,
      run(area, ctx) {
        calc(area, ctx, { q: 'What does 7.6 kW cost installed?', unit: '$', answer: 22800, tol: 0.03, work: '7,600 W × $3.00 = <b>$22,800</b>.', onRight() {
          choice(area, ctx, { q: 'Can the family take the 30% federal tax credit on a system they buy in 2026?', shuffle: false, options: [
            { t: 'No: the homeowner credit (25D) ended for systems installed after December 31, 2025', ok: true, why: 'The 2025 federal budget law ended the residential clean energy credit after 2025. Leases and power-purchase agreements may still pass some business credit through, so it\'s worth asking installers.' },
            { t: 'Yes, 30% off', why: 'That was true through 2025. Check the current rules every year.', min: 3 },
          ], onRight() {
            calc(area, ctx, { q: 'The panels offset about $1,980 of electricity a year (13,200 kWh × 15¢). Simple payback in years?', unit: 'years', answer: 11.5, tol: 0.04, work: '$22,800 ÷ $1,980 = <b>11.5 years</b>. Panels carry 25-year warranties, so it pays off, but more slowly than in 2025. Arizona pays less for power you send back to the grid than you pay to buy it, so a battery or using power at midday helps.' });
          } });
        } });
      },
    },
  ],
  pro: 'A pro pulls 12 months of bills (summer AC peaks), checks roof age and shading, designs strings with the coldest-day Voc and the inverter\'s limits, sizes for the utility\'s current export rules, gets three quotes, and is honest about payback. A roof that needs replacing in 5 years should be replaced first.',
  rw: ['1,750 kWh per kW per year is a typical PVWatts result for Phoenix with standard losses. Very hot panels lose about 0.3–0.4% per °C, which is already inside that number.', 'Prices and incentives change: the federal 25D credit ended after 2025 (2025 budget law). Arizona utilities pay a lower export rate than retail; simple payback here uses the full retail rate.'],
};

export const JOBS_B = [garage, shed, wind, lithium, cabin, rooftop];
