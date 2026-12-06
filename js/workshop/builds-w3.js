// Workshop builds 7-10: electromagnet, motor & generator, wind turbine, water wheel.
import { h } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { createBench, fmtA } from './bench.js';
import { readout, choiceRow, status, setStatus, createCrank } from './lab.js';
import { money } from './parts.js';
import { walker } from './builds-w2.js';

const AA = { part: 'aa2', at: 'v:0:0', dir: -1, locked: true };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const goBtn = (label, fn) => h('button.btn.powerbtn', { onclick: fn }, label);

// ---------------- Build 7: Electromagnet ----------------
// Strength ~ turns x amps (ampere-turns). Coil resistance grows with the length of wire.
const coilR = n => 0.5 + 0.02 * n;
const TURNS = [{ id: 25, label: '25 turns', sub: '$0.50' }, { id: 50, label: '50 turns', sub: '$1' }, { id: 100, label: '100 turns', sub: '$2' }];
const TURN_COST = { 25: 0.5, 50: 1, 100: 2 };
const CELLS = [{ id: 1, label: '1 AA (1.5 V)', sub: '$0.50' }, { id: 2, label: '2 AA (3 V)', sub: '$1' }];
const CORES = [{ id: 'iron', label: '🔩 Iron nail' }, { id: 'pencil', label: '✏️ Wooden pencil' }];
export function magnetLab({ turns, cells, core }) {
  const V = cells * 1.5, r = cells * 0.2;
  const I = V / (coilR(turns) + r);
  const clips = Math.floor((core === 'iron' ? 1 : 0.03) * turns * I / 6);
  return { I, clips, hot: I > 2 };
}
const SCRAP = [
  ['🥫', 'Steel soup can', true], ['🥤', 'Aluminum soda can', false], ['🔩', 'Iron bolts', true], ['🚗', 'Old car door (steel)', true],
  ['🪙', 'Copper pipe', false], ['🍾', 'Glass bottle', false], ['📎', 'Bucket of paperclips', true], ['🧻', 'Aluminum foil', false],
];
const electromagnet = {
  n: 7, e: '🧲', title: 'Electromagnet', level: 9, budget: 6,
  pitch: 'Wrap wire around a nail, add a battery and you have a magnet you can switch on and off. Then run a scrapyard crane!',
  steps: [
    {
      title: 'A magnet with a switch',
      text: 'Build a loop: <b>battery → switch → coil</b> (a nail wrapped in wire) → back. POWER ON, flip the switch ON and watch the paperclips. Then flip it <b>OFF</b>.',
      run(area, ctx) {
        let held = false;
        const b = createBench({
          cols: 2, rows: 2, preset: [AA], bin: { coil: 1, switch: 1, wire: 2 },
          onPower: (sim, bb) => {
            if (!sim) return;
            const coil = bb.comps.find(c => c.type === 'coil');
            const sw = bb.comps.find(c => c.type === 'switch');
            const field = coil ? sim.el[coil.id]?.field || 0 : 0;
            if (sim.short) { help.miss(); return; }
            if (field > 6) {
              if (!sw) { help.miss(); bb.setStatus('info', '🧲 It\'s a magnet! But there\'s no switch, so you can\'t drop the clips. Swap a wire for the switch.'); return; }
              held = true; ctx.data.cost7 = bb.cost();
              bb.setStatus('ok', `🧲 ${Math.floor(field / 6)} paperclips jump to the nail! Current in the coil makes a magnetic field, and the iron nail makes it many times stronger. Now tap the switch OFF.`);
            } else if (held && sw && !sw.closed) {
              help.finish();
              bb.setStatus('ok', '📎📎 Clatter! Switch off, current stops, the magnet disappears and the clips fall. A magnet you can turn off: that\'s the whole trick.');
              ctx.done();
            } else if (sw && !sw.closed) bb.setStatus('info', '😴 Power is on, but the switch is OFF. Tap the switch to turn it ON.');
            else help.miss();
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: () => { if (held) { b.highlight({ edge: b.comps.find(c => c.type === 'switch').edge }); b.setStatus('info', '💡 Tap the glowing switch to turn it OFF.'); return; } walker(b, [{ part: 'switch', at: 'h:0:0' }, { part: 'coil', at: 'v:0:1' }, { part: 'wire', at: 'h:1:0' }])(); } });
        area.appendChild(b.el);
      },
    },
    {
      title: 'Make it stronger',
      text: 'Lift <b>12 paperclips</b>. Strength ≈ <b>turns × amps</b>. More turns means more wire (more resistance), and too many amps makes the wire hot and kills the battery fast. Each new coil you wind costs money.',
      run(area, ctx) {
        ctx.data.wound = ctx.data.wound || {};
        const lcd = readout('AMPS', 'Pick a core, a coil and a battery, then POWER ON.');
        const pic = h('div.board.labpic');
        const st = status('info', 'Goal: 12 paperclips, and the wire must not overheat.');
        const pick = { turns: 50, cells: 1, core: 'iron' };
        const draw = (res) => {
          const n = res ? Math.min(20, res.clips) : 0;
          pic.innerHTML = `<svg viewBox="0 0 320 130"><rect x="60" y="34" width="190" height="16" rx="4" fill="${pick.core === 'iron' ? '#9CA3AF' : '#E2B05A'}"/>${Array.from({ length: Math.round(pick.turns / 8) }, (_, i) => `<ellipse cx="${70 + i * (170 / Math.round(pick.turns / 8))}" cy="42" rx="4" ry="14" fill="none" stroke="#C8752E" stroke-width="3"/>`).join('')}
            ${res?.hot ? '<text x="155" y="22" font-size="18" text-anchor="middle">🔥</text>' : ''}${Array.from({ length: n }, (_, i) => `<rect x="${70 + (i % 10) * 18}" y="${60 + Math.floor(i / 10) * 26}" width="8" height="20" rx="4" fill="none" stroke="#E5E7EB" stroke-width="2.5"/>`).join('')}
            <text x="160" y="124" font-size="13" font-weight="900" text-anchor="middle" fill="#fff">${res ? `${res.clips} paperclip${res.clips === 1 ? '' : 's'}` : 'power off'}</text></svg>`;
        };
        const reset = () => { draw(null); lcd.set('- - -'); };
        const core = choiceRow('Core', CORES, v => { pick.core = v; reset(); }, 'iron');
        const turns = choiceRow('Coil', TURNS, v => { pick.turns = v; reset(); }, 50);
        const cells = choiceRow('Battery', CELLS, v => { pick.cells = v; reset(); }, 1);
        const power = goBtn('⚡ POWER ON', () => {
          const res = magnetLab(pick);
          ctx.data.wound[pick.turns] = true; ctx.data.cells = Math.max(ctx.data.cells || 0, pick.cells);
          draw(res); lcd.set(res.I.toFixed(2), 'AMPS', `${pick.turns} turns × ${res.I.toFixed(2)} A = ${Math.round(pick.turns * res.I)} "ampere-turns" of magnet strength.`);
          if (pick.core === 'pencil') { sfx('wrong'); help.miss(); return setStatus(st, 'warn', `✏️ Only ${res.clips} clips. Wood doesn't help the field at all. Iron lines up with the field and multiplies it many times over.`); }
          if (res.hot) { sfx('buzz'); buzz([40, 30, 40]); help.miss(); return setStatus(st, 'warn', `🔥 ${res.I.toFixed(1)} A! The short coil barely resists, so the wire gets hot and the batteries drain in minutes. More turns would add resistance AND strength.`); }
          if (res.clips >= 12) {
            help.finish(); ctx.data.labI = res.I; ctx.data.labTurns = pick.turns;
            sfx('win'); confetti(40);
            setStatus(st, 'ok', `🧲 ${res.clips} clips! ${pick.turns === 100 ? 'More turns gave you a stronger magnet with LESS current: ' + res.I.toFixed(1) + ' A. The battery lasts longer too.' : 'It works! Could you get there with less current? (Try more turns.)'}`);
            ctx.done(); return;
          }
          sfx('tap'); help.miss();
          setStatus(st, 'info', `📎 ${res.clips} clips. Not enough. ${pick.cells === 1 ? 'More volts would push more amps.' : 'More turns of wire would multiply the field.'}`);
        });
        const help = ctx.help({ showMe: () => { core.set('iron'); turns.set(100); cells.set(2); pick.core = 'iron'; pick.turns = 100; pick.cells = 2; reset(); power.classList.add('glowhint'); setStatus(st, 'info', '💡 Iron core, 100 turns, 2 AA: strong field and only about 1 A. Press POWER ON.'); } });
        reset();
        area.append(h('div.bench', pic, lcd.el, core.el, turns.el, cells.el, st, power));
      },
    },
    {
      title: 'Scrapyard crane',
      text: 'Scrapyards use giant electromagnets to pull steel out of the junk. For each item: <b>🧲 Magnet ON</b> to grab it, or <b>➡️ Let it pass</b>.',
      run(area, ctx) {
        const items = shuffle(SCRAP).slice(0, 6);
        let i = 0; ctx.data.sortWrong = 0;
        const card = h('div.card.center.scrapcard');
        const st = status('info', 'Only iron and steel stick to a magnet.');
        const yes = h('button.btn.cyan', { 'data-sort': 'grab' }, '🧲 Magnet ON');
        const no = h('button.btn.ghost', { 'data-sort': 'pass' }, '➡️ Let it pass');
        const show = () => { card.innerHTML = ''; card.append(h('div', { style: { fontSize: '3.4rem' } }, items[i][0]), h('b', items[i][1]), h('div.small.muted', `${i + 1} of ${items.length}`)); };
        const answer = (grab) => {
          const [e, name, steel] = items[i];
          yes.classList.remove('glowhint'); no.classList.remove('glowhint');
          if (grab === steel) { sfx('right'); setStatus(st, 'ok', steel ? `🧲 Clunk! ${name}: iron/steel sticks.` : `✅ Right. ${name} isn't iron, so the magnet ignores it.`); }
          else { sfx('wrong'); buzz(30); ctx.data.sortWrong++; help.miss(); setStatus(st, 'warn', steel ? `${e} That was steel. It would have stuck! Steel is mostly iron.` : `${e} ${name} doesn't stick. ${/Aluminum/.test(name) ? 'Aluminum isn\'t magnetic; recyclers sort it with a spinning "eddy current" magnet instead.' : 'Only iron, nickel and cobalt (and steel) stick to magnets.'}`); }
          i++;
          if (i >= items.length) { yes.remove(); no.remove(); card.innerHTML = ''; card.append(h('div', { style: { fontSize: '3rem' } }, '🏗️'), h('b', `Sorted ${items.length - ctx.data.sortWrong} of ${items.length} right`)); help.finish(); ctx.done(); return; }
          show();
        };
        yes.onclick = () => answer(true); no.onclick = () => answer(false);
        const help = ctx.help({ showMe: () => { (items[i][2] ? yes : no).classList.add('glowhint'); setStatus(st, 'info', `💡 ${items[i][1]}: ${items[i][2] ? 'iron or steel, so grab it.' : 'not iron, so let it pass.'}`); } });
        show();
        area.append(h('div.bench', card, h('div.row', { style: { gap: '8px' } }, yes, no), st));
      },
    },
  ],
  stars: d => {
    const coils = Object.keys(d.wound || {}).reduce((s, t) => s + TURN_COST[t], 0);
    const cost = (d.cost7 || 0) + coils + (d.cells || 1) * 0.5;
    return { eff: d.labTurns === 100, effNote: d.labTurns === 100 ? `100 turns: a strong magnet on only ${(d.labI || 1).toFixed(1)} A. Efficient!` : 'Tip: 100 turns makes a strong magnet with less current.', budget: cost <= 6 + 1e-9, budgetNote: `You spent ${money(cost)} on parts and coils (budget ${money(6)}).` };
  },
  realWorld: {
    uses: 'Scrapyard cranes, MRI scanners, doorbells, door locks, speakers, maglev trains, and every electric motor and generator.',
    jobs: 'Electrical engineers, MRI technicians, crane operators and recycling yard workers. Scrap metal recycling is a big US business.',
    safety: 'A homemade electromagnet gets hot fast. Only switch it on for a few seconds, and never connect it to a wall outlet.',
  },
};

// ---------------- Build 8: Motor & generator ----------------
const FAN = [AA, { part: 'switch', at: 'h:0:0', locked: true, closed: true }, { part: 'motor3', at: 'v:0:1', locked: true }, { part: 'wire', at: 'h:1:0', locked: true }];
const motorGen = {
  n: 8, e: '⚙️', title: 'Motor & generator', level: 9, budget: 3.75,
  pitch: 'Build a fan with a motor. Then spin the same kind of machine by hand and make your own electricity.',
  steps: [
    {
      title: 'Build a fan',
      text: 'Battery → <b>switch</b> → <b>motor</b> → back. POWER ON and switch it ON.',
      run(area, ctx) {
        ctx.data.pops = 0;
        const b = createBench({
          cols: 2, rows: 2, preset: [AA], bin: { motor3: 1, switch: 1, wire: 2 },
          onPower: (sim, bb) => {
            if (!sim) return;
            const m = bb.comps.find(c => c.type === 'motor');
            const sw = bb.comps.find(c => c.type === 'switch');
            const spin = m ? Math.abs(sim.el[m.id]?.spin || 0) : 0;
            if (spin > 0.05) {
              if (!sw) { help.miss(); bb.setStatus('info', '🌀 It spins! But a fan needs a switch. Swap a wire for the switch.'); return; }
              help.finish(); ctx.data.cost8 = bb.cost();
              bb.setStatus('ok', `🌀 Whirr! ${fmtA(spin)} through the motor. Inside, current in a coil becomes a magnet that pushes against permanent magnets, so the shaft spins.`);
              ctx.done();
            } else if (sw && !sw.closed && m) bb.setStatus('info', '😴 Power is on, but the switch is OFF. Tap the switch to turn it ON.');
            else help.miss();
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: walker(b, [{ part: 'switch', at: 'h:0:0' }, { part: 'motor3', at: 'v:0:1' }, { part: 'wire', at: 'h:1:0' }]) });
        area.appendChild(b.el);
      },
    },
    {
      title: 'Reverse it',
      text: 'The fan spins <b>↻ clockwise</b>. Make it spin <b>↺ the other way</b> without moving any wires. (Hint: what pushes the current?)',
      run(area, ctx) {
        const b = createBench({
          cols: 2, rows: 2, preset: FAN, bin: {},
          onPower: (sim, bb) => {
            if (!sim) return;
            const m = bb.comps.find(c => c.type === 'motor');
            const s = sim.el[m.id]?.spin || 0;
            if (s < -0.05) { help.finish(); bb.setStatus('ok', '↺ It spins the other way! Flip the battery and the current flows backwards, so the magnet push flips too. That\'s how a drill or a window motor runs in reverse.'); ctx.done(); }
            else if (s > 0.05) { help.miss(); bb.setStatus('info', '↻ Still clockwise. Something has to make the current flow the other way.'); }
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: () => { b.highlight({ edge: 'v:0:0' }); b.setStatus('info', '💡 Tap the glowing battery and choose Flip, then POWER ON.'); } });
        area.appendChild(b.el);
        b.setPower(true, true);
        b.setStatus('ok', '🌀 Power is on: the fan spins clockwise ↻.');
      },
    },
    {
      title: 'Spin it by hand: a generator',
      text: 'A motor run backwards is a <b>generator</b>. Spin magnets past a coil and it <b>makes</b> voltage. Tap <b>CRANK</b> to light the 3 V bulb. Keep it in the green zone for 4 seconds. Not too fast!',
      run(area, ctx) {
        const c = createCrank({ bulbs: 1, tapV: 0.8, decay: 0.45, goalSecs: 4, onDone: () => { help.finish(); ctx.done(); }, onPop: () => { ctx.data.pops++; help.miss(); } });
        const help = ctx.help({ showMe: () => c.demo() });
        area.appendChild(c.el);
      },
    },
    {
      title: 'Add more bulbs',
      text: 'Now the generator lights <b>3 bulbs</b> at once. Same goal: keep 3 V for 3 seconds. Notice how much harder you have to crank.',
      run(area, ctx) {
        const c = createCrank({ bulbs: 3, tapV: 0.5, decay: 0.45, goalSecs: 3, onDone: () => { help.finish(); ctx.done(); }, onPop: () => { ctx.data.pops++; help.miss(); } });
        const help = ctx.help({ showMe: () => c.demo() });
        area.appendChild(c.el);
      },
    },
  ],
  stars: d => {
    const cost = (d.cost8 || 0) + (d.pops || 0) * 1;
    return { eff: !d.pops, effNote: d.pops ? `${d.pops} bulb${d.pops > 1 ? 's' : ''} popped from cranking too fast. Steady wins!` : 'No popped bulbs: smooth, steady cranking.', budget: cost <= 3.75 + 1e-9, budgetNote: `You spent ${money(cost)} including ${money(d.pops || 0)} in replacement bulbs (budget ${money(3.75)}).` };
  },
  realWorld: {
    uses: 'Motors: fans, fridges, EVs, drills, elevators. Generators: almost every power plant (coal, gas, nuclear, hydro and wind) spins a generator. Solar panels are the big exception.',
    jobs: 'Motor winders and repair techs, power plant operators, EV drive engineers and HVAC technicians.',
    safety: 'Keep fingers and hair away from spinning shafts and fan blades. Unplug a motor before you touch it.',
  },
};

// ---------------- Build 9: Wind turbine ----------------
// Power = ½ × air density × swept area × wind speed³ × Cp (how much the rotor captures, max 59%).
const RHO = 1.2;
const BLADES = [{ id: 2, label: '2 blades', sub: 'Cp 40%' }, { id: 3, label: '3 blades', sub: 'Cp 45%' }, { id: 6, label: '6 blades', sub: 'Cp 30%' }];
const CP = { 2: 0.40, 3: 0.45, 6: 0.30 };
const LENGTHS = [{ id: 0.5, label: '0.5 m', sub: '$20 each' }, { id: 1, label: '1 m', sub: '$45 each' }, { id: 1.5, label: '1.5 m', sub: '$90 each' }];
const BLADE_COST = { 0.5: 20, 1: 45, 1.5: 90 };
export function windPower(r, blades, v) {
  if (v < 3 || v > 25) return 0; // cut-in ~3 m/s; above 25 m/s turbines brake to protect themselves
  const vv = Math.min(v, 12); // rated speed: above it the blades turn to spill extra wind
  return 0.5 * RHO * Math.PI * r * r * vv ** 3 * CP[blades];
}
function turbineSVG(blades, r, spin, broke) {
  const L = 22 + r * 34;
  return `<svg viewBox="0 0 320 190"><rect x="0" y="170" width="320" height="20" fill="#2E7D4F"/><path d="M156 170 L160 86 L164 170 Z" fill="#E5E7EB"/>
    <g transform="translate(160 84)">${broke ? '' : `<g class="fanspin${spin > 0 ? ' on' : ''}" style="animation-duration:${spin > 0 ? Math.max(0.15, 1.6 / spin) : 1}s">${Array.from({ length: blades }, (_, i) => `<path d="M-4 0 L0 ${-L} L5 0 Z" fill="#F8FAFC" stroke="#94A3B8" transform="rotate(${i * 360 / blades})"/>`).join('')}</g>`}<circle r="7" fill="#94A3B8"/></g>
    ${broke ? `<path d="M210 150 L250 160 L246 166 Z" fill="#F8FAFC"/><path d="M60 158 L95 140 L98 147 Z" fill="#F8FAFC"/><text x="160" y="60" font-size="26" text-anchor="middle">💥</text>` : ''}</svg>`;
}
const STORM = [6, 8, 9, 11, 14, 18, 22, 27, 29, 26, 19, 14, 10, 8, 7, 6];
const windTurbine = {
  n: 9, e: '🌬️', title: 'Wind turbine', level: 12, budget: 150,
  pitch: 'Design a small wind turbine for a cabin, discover the wind\'s secret "cube rule", then keep it alive through a storm.',
  steps: [
    {
      title: 'Design the rotor',
      text: 'Make at least <b>400 W</b> in the 8 m/s test wind (18 mph). Longer blades sweep more air but cost more. Budget: <b>$150</b> for the blades.',
      run(area, ctx) {
        const pick = { blades: 3, r: 0.5 };
        const pic = h('div.board.labpic');
        const lcd = readout('WATTS', 'Pick blades and a length, then test.');
        const st = status('info', 'Power = ½ × air density × swept area × wind³ × Cp.');
        const draw = (spin) => { pic.innerHTML = turbineSVG(pick.blades, pick.r, spin, false); };
        const reset = () => { draw(0); lcd.set('- - -'); };
        const bl = choiceRow('Number of blades', BLADES, v => { pick.blades = v; reset(); }, 3);
        const ln = choiceRow('Blade length', LENGTHS, v => { pick.r = v; reset(); }, 0.5);
        const test = goBtn('🌬️ Test at 8 m/s', () => {
          const W = windPower(pick.r, pick.blades, 8), cost = pick.blades * BLADE_COST[pick.r];
          draw(8); lcd.set(String(Math.round(W)), 'WATTS', `Swept area ${(Math.PI * pick.r * pick.r).toFixed(2)} m² · blades cost ${money(cost)}.`);
          ctx.data.tests = (ctx.data.tests || 0) + 1;
          if (W < 400) { sfx('tap'); help.miss(); return setStatus(st, 'info', `${Math.round(W)} W: not enough. ${pick.r < 1 ? 'Double the blade length = 4× the swept area = 4× the power!' : 'More blades isn\'t always better: 6 blades turn slowly and catch less.'}`); }
          if (cost > 150) { sfx('wrong'); help.miss(); return setStatus(st, 'warn', `${Math.round(W)} W, plenty! But the blades cost ${money(cost)}, over the $150 budget. Is there a cheaper design that still makes 400 W?`); }
          if (pick.blades === 2) setStatus(st, 'ok', `✅ ${Math.round(W)} W. It works, though 2-blade rotors wobble when the wind changes direction. Most turbines use 3.`);
          else setStatus(st, 'ok', `✅ ${Math.round(W)} W for ${money(cost)}. Three blades: smooth, balanced and efficient. That's why almost every big turbine has three.`);
          help.finish(); ctx.data.blades = pick.blades; ctx.data.r = pick.r; ctx.data.bladeCost = cost; sfx('win'); ctx.done();
        });
        const help = ctx.help({ showMe: () => { bl.set(3); ln.set(1); pick.blades = 3; pick.r = 1; reset(); test.classList.add('glowhint'); setStatus(st, 'info', '💡 3 blades, 1 m long: about 430 W for $135. Test it!'); } });
        reset();
        area.append(h('div.bench', pic, lcd.el, bl.el, ln.el, st, test));
      },
    },
    {
      title: 'The cube rule',
      text: 'Slide the wind speed. Read the power at <b>5 m/s</b>, then at <b>10 m/s</b>. Then answer: when the wind doubles, the power goes up how much?',
      run(area, ctx) {
        const r = ctx.data.r || 1, bl = ctx.data.blades || 3;
        let seen5 = 0, seen10 = 0;
        const pic = h('div.board.labpic');
        const lcd = readout('WATTS', '');
        const label = h('b', '');
        const st = status('info', 'Drag the slider.');
        const q = h('div.opts.hidden');
        const range = h('input.range', { type: 'range', min: 0, max: 30, step: 1, value: 0, 'aria-label': 'Wind speed' });
        const upd = () => {
          const v = +range.value, W = windPower(r, bl, v);
          label.textContent = `Wind: ${v} m/s (${Math.round(v * 2.237)} mph)`;
          pic.innerHTML = turbineSVG(bl, r, W > 0 ? Math.min(v, 12) : 0, false);
          lcd.set(String(Math.round(W)), 'WATTS', v < 3 ? 'Below 3 m/s: not enough wind to turn the rotor.' : v > 25 ? '⚠️ Over 25 m/s (56 mph): the turbine brakes to protect itself.' : v > 12 ? 'Above 12 m/s the blades twist to spill extra wind, so power stays at its max.' : '');
          if (v === 5) seen5 = W; if (v === 10) seen10 = W;
          if (seen5 && seen10 && q.classList.contains('hidden')) { q.classList.remove('hidden'); setStatus(st, 'ok', `5 m/s: ${Math.round(seen5)} W. 10 m/s: ${Math.round(seen10)} W. Now answer below.`); q.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        };
        range.addEventListener('input', upd);
        ['2×', '4×', '8×'].forEach(t => q.appendChild(h('button.opt', { 'data-ans': t, onclick: e => {
          if (t === '8×') { e.currentTarget.classList.add('right'); q.classList.add('locked'); help.finish(); setStatus(st, 'ok', '🌬️ 8×! Power grows with wind speed CUBED: 2 × 2 × 2 = 8. That\'s why turbines go on tall towers and windy ridges: a little more wind is a lot more power.'); ctx.done(); }
          else { e.currentTarget.classList.add('wrong'); help.miss(); setStatus(st, 'warn', `Not ${t}. Compare the two numbers: ${Math.round(seen10)} ÷ ${Math.round(seen5)} = ?`); }
        } }, h('span.ok', ''), `About ${t} more power`)));
        const help = ctx.help({ showMe: () => { if (!(seen5 && seen10)) { range.value = seen5 ? 10 : 5; upd(); setStatus(st, 'info', `💡 The slider jumped to ${range.value} m/s.${seen5 && !seen10 ? '' : ' Tap Show me again for 10 m/s.'}`); } else q.querySelector('[data-ans="8×"]').classList.add('glowhint'); } });
        upd();
        area.append(h('div.bench', pic, lcd.el, label, range, st, q));
      },
    },
    {
      title: 'Storm night',
      text: 'A storm is rolling in. Real turbines <b>brake above 25 m/s</b> (56 mph) or they break. Keep it spinning to make energy, but hit <b>BRAKE</b> before the gusts get too strong. Release it when the storm passes.',
      run(area, ctx) {
        const r = ctx.data.r || 1, bl = ctx.data.blades || 3;
        const max = STORM.reduce((s, v) => s + windPower(r, bl, v) * 0.5, 0);
        const goal = Math.round(max * 0.7 / 10) * 10;
        let t = -1, Wh = 0, braked = false, timer = null, broke = false;
        ctx.data.broke = ctx.data.broke || 0;
        const pic = h('div.board.labpic');
        const stats = h('div.gridstat');
        const st = status('info', `Goal: make ${goal} Wh tonight without breaking the turbine.`);
        const brake = h('button.btn.powerbtn', { 'aria-label': 'Brake' });
        const start = h('button.btn.green', '▶️ Start the night');
        const drawStats = () => {
          const v = STORM[Math.max(0, t)] || 0;
          stats.innerHTML = '';
          stats.append(h('div', h('b', { 'data-wind': String(t < 0 ? 0 : v) }, `${t < 0 ? '-' : v} m/s`), h('span', 'wind')), h('div', h('b', `${Math.round(Wh)}`), h('span', `Wh (goal ${goal})`)), h('div', h('b', `${Math.max(0, t + 1)}/${STORM.length}`), h('span', 'half-hours')));
          brake.textContent = braked ? '🟢 RELEASE BRAKE' : '🛑 BRAKE';
          brake.classList.toggle('on', braked);
        };
        const draw = () => { const v = STORM[Math.max(0, t)] || 0; pic.innerHTML = turbineSVG(bl, r, broke || braked || t < 0 ? 0 : Math.min(v, 12), broke); };
        brake.onclick = () => { braked = !braked; sfx('click'); buzz(10); drawStats(); draw(); };
        function step() {
          t++;
          if (t >= STORM.length) {
            clearInterval(timer); timer = null;
            if (Wh >= goal) { help.finish(); ctx.data.Wh = Wh; sfx('win'); confetti(50); setStatus(st, 'ok', `🌅 Morning! You made ${Math.round(Wh)} Wh and the turbine survived. That's enough to run a fridge for about ${Math.max(1, Math.round(Wh / 1500))} days.`); brake.remove(); ctx.done(); }
            else { help.miss(); setStatus(st, 'warn', `🌅 Morning. Only ${Math.round(Wh)} Wh (goal ${goal}). The brake was on too long. Release it once the wind drops below 25 m/s.`); start.textContent = '🔁 Try the night again'; start.classList.remove('hidden'); }
            return;
          }
          const v = STORM[t];
          if (v > 25 && !braked) {
            clearInterval(timer); timer = null; broke = true; ctx.data.broke++; help.miss();
            sfx('pop'); buzz([60, 40, 60]); draw(); drawStats();
            setStatus(st, 'warn', `💥 Crack! At ${v} m/s (${Math.round(v * 2.237)} mph) the spinning blades tore loose. Real turbines brake and turn their blades sideways above 25 m/s.`);
            start.textContent = '🔧 Fix it and try again'; start.classList.remove('hidden'); return;
          }
          if (!braked) Wh += windPower(r, bl, v) * 0.5;
          if (v > 25) setStatus(st, 'ok', `🛑 ${v} m/s! Braked just in time.`);
          else if (v >= 22) setStatus(st, 'warn', `⚠️ ${v} m/s and rising...`);
          else if (braked) setStatus(st, 'info', `${v} m/s. The brake is on, so you're making nothing.`);
          else setStatus(st, 'info', `${v} m/s: spinning and charging.`);
          draw(); drawStats();
        }
        start.onclick = () => { t = -1; Wh = 0; braked = false; broke = false; start.classList.add('hidden'); sfx('whoosh'); drawStats(); draw(); timer = setInterval(() => { if (!pic.isConnected) return clearInterval(timer); step(); }, 1500); };
        const help = ctx.help({ showMe: () => { const next = STORM[t + 1] ?? 0; const want = next > 25; if (want !== braked) brake.classList.add('glowhint'); setStatus(st, 'info', `💡 Next half-hour the wind will be ${next} m/s. ${want ? 'BRAKE now!' : braked ? 'Release the brake to make energy.' : 'Keep spinning.'}`); setTimeout(() => brake.classList.remove('glowhint'), 1500); } });
        drawStats(); draw();
        area.append(h('div.bench', pic, stats, st, brake, start));
      },
    },
  ],
  stars: d => ({
    eff: d.blades === 3 && !d.broke, effNote: d.broke ? `The turbine broke ${d.broke} time${d.broke > 1 ? 's' : ''} in the storm. Brake above 25 m/s!` : d.blades === 3 ? 'Three blades and no storm damage: a pro design.' : 'Tip: 3 blades run smoother and capture more wind.',
    budget: (d.bladeCost || 999) <= 150, budgetNote: d.bladeCost ? `Blades cost ${money(d.bladeCost)} (budget $150).` : 'Design step skipped.',
  }),
  realWorld: {
    uses: 'Wind makes about 10% of US electricity. Texas makes the most, then Iowa, Oklahoma and Kansas. Iowa gets over half its power from wind.',
    jobs: 'Wind turbine technician is one of the fastest-growing jobs in the US: a 2-year certificate, climbing towers 300 feet up.',
    safety: 'Turbine techs always wear a harness and lock the rotor before climbing in. Never go near a turbine during a storm.',
  },
};

// ---------------- Build 10: Water wheel / mini hydro ----------------
const WHEELS = [
  { id: 'under', label: '🛞 Undershot wheel', sub: 'Water pushes the bottom' },
  { id: 'over', label: '🎡 Overshot wheel', sub: 'Water fills buckets at the top' },
  { id: 'pelton', label: '🥄 Pelton turbine', sub: 'A jet hits spoon-shaped cups' },
];
const SITES = [
  { e: '🏞️', name: 'A wide, slow river', drop: '0.5 m drop', flow: 'lots of water', fit: 'under', why: 'Low drop, lots of water: let the current push paddles at the bottom. Old sawmills used these.', bad: { over: 'The river only drops half a meter. You can\'t get water up to the top of a wheel!', pelton: 'A Pelton needs a big drop to make a fast jet. Here the water just dribbles.' } },
  { e: '🏡', name: 'A mill stream by a small waterfall', drop: '4 m drop', flow: 'a medium stream', fit: 'over', why: 'A few meters of drop: water fills buckets at the top and its weight turns the wheel. Up to about 70% efficient!', bad: { under: 'You\'d waste the 4 m drop: only the bottom paddles get pushed. Try a wheel that uses the water\'s weight.', pelton: 'Close, but 4 m isn\'t enough drop for a strong jet. A big bucket wheel catches more here.' } },
  { e: '🏔️', name: 'A mountain spring', drop: '60 m drop', flow: 'a small trickle', fit: 'pelton', why: 'A big drop with little water: pipe it downhill into a fast jet. Pelton turbines reach about 90% efficiency.', bad: { under: 'A trickle can\'t push paddles. The power is in the 60 m drop, not in the amount of water.', over: 'A wheel 60 m tall? Pipe the water down instead and fire it as a jet.' } },
];
export const hydroW = (Q, H, eff = 0.75) => 9.81 * Q * H * eff; // Q liters/s, H meters -> watts
const waterWheel = {
  n: 10, e: '🌊', title: 'Water wheel', level: 10, budget: 120,
  pitch: 'Match the right water wheel to each site, then design a mini hydro system that powers a cabin day and night.',
  steps: [
    {
      title: 'Pick the right wheel',
      text: 'Three sites, three kinds of wheel. Pick the one that fits each site.',
      run(area, ctx) {
        let i = 0; ctx.data.wheelWrong = 0;
        const card = h('div.card');
        const st = status('info', 'Think: is the power in the DROP (height) or in the amount of water?');
        const list = h('div.opts');
        const show = () => {
          const S = SITES[i];
          card.innerHTML = ''; card.append(h('div.row', h('span', { style: { fontSize: '2.6rem' } }, S.e), h('div', h('b', S.name), h('div.small', `${S.drop} · ${S.flow}`))), h('div.small.muted', `Site ${i + 1} of ${SITES.length}`));
          list.innerHTML = '';
          WHEELS.forEach(w => list.appendChild(h('button.opt', { 'data-wheel': w.id, onclick: e => {
            if (w.id === S.fit) {
              sfx('right'); e.currentTarget.classList.add('right'); list.classList.add('locked'); setStatus(st, 'ok', '✅ ' + S.why);
              setTimeout(() => { i++; if (i < SITES.length) { list.classList.remove('locked'); show(); } else { help.finish(); list.remove(); ctx.done(); } }, 1600);
            } else { sfx('wrong'); e.currentTarget.classList.add('wrong'); ctx.data.wheelWrong++; help.miss(); setStatus(st, 'warn', '💦 ' + S.bad[w.id]); }
          } }, h('span.ok', ''), h('div', h('b', w.label), h('div.small.muted', w.sub)))));
        };
        const help = ctx.help({ showMe: () => { list.querySelector(`[data-wheel="${SITES[i].fit}"]`)?.classList.add('glowhint'); } });
        show();
        area.append(h('div.bench', card, list, st));
      },
    },
    {
      title: 'Power the cabin',
      text: 'The creek flows <b>40 liters a second</b>. Pipe some of it downhill to a Pelton turbine. Make at least <b>1,000 W</b> (1 kW). Pipe costs <b>$15 per meter of drop</b>. Budget: <b>$120</b>.',
      run(area, ctx) {
        ctx.data.overdrawn = 0;
        const pic = h('div.board.labpic');
        const lcd = readout('WATTS', 'Power = 9.8 × liters per second × drop (m) × efficiency (75%)');
        const st = status('info', 'Set the drop and the flow, then open the valve.');
        const head = h('input.range', { type: 'range', min: 2, max: 20, step: 1, value: 4, 'aria-label': 'Drop in meters' });
        const flow = h('input.range', { type: 'range', min: 5, max: 40, step: 5, value: 10, 'aria-label': 'Flow in liters per second' });
        const hl = h('b'), fl = h('b');
        const draw = (on) => {
          const H = +head.value, Q = +flow.value;
          hl.textContent = `Drop: ${H} m of pipe (${money(H * 15)})`; fl.textContent = `Flow: ${Q} L/s of the creek's 40`;
          pic.innerHTML = `<svg viewBox="0 0 320 150"><path d="M0 30 Q60 26 90 34 L90 150 L0 150 Z" fill="#3B82F6" opacity=".5"/><path d="M90 34 L${90 + 10 * H} ${40 + H * 4.5}" stroke="#9CA3AF" stroke-width="${4 + Q / 5}" stroke-linecap="round"/>
            <g transform="translate(${100 + 10 * H} ${44 + H * 4.5})"><circle r="16" fill="#6B7280"/><g class="fanspin${on ? ' on' : ''}" style="animation-duration:.4s">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="-12" rx="4" ry="6" fill="#E5E7EB" transform="rotate(${a})"/>`).join('')}</g></g>
            <path d="M0 140 Q160 ${Q > 20 ? 146 : 132} 320 140" stroke="#60A5FA" stroke-width="${Math.max(1, (40 - Q) / 3)}" fill="none" opacity=".9"/>${Q > 20 && on ? '<text x="250" y="128" font-size="20">🐟</text>' : ''}</svg>`;
          lcd.set('- - -');
        };
        head.addEventListener('input', () => draw(false)); flow.addEventListener('input', () => draw(false));
        const valve = goBtn('💧 Open the valve', () => {
          const H = +head.value, Q = +flow.value, W = hydroW(Q, H), cost = H * 15;
          draw(true); lcd.set(String(Math.round(W)), 'WATTS', `9.8 × ${Q} L/s × ${H} m × 0.75 = ${Math.round(W)} W`);
          if (Q > 20) { ctx.data.overdrawn++; sfx('wrong'); help.miss(); return setStatus(st, 'warn', `🐟 ${Math.round(W)} W, but you took ${Q} of the creek's 40 L/s and the stream below runs nearly dry. Fish get stranded. You usually need a permit to take water from a creek, and you must leave enough for the fish. Take 20 L/s or less.`); }
          if (W < 1000) { sfx('tap'); help.miss(); return setStatus(st, 'info', `${Math.round(W)} W. Not enough for the cabin. More drop or more flow (up to 20 L/s) means more power.`); }
          if (cost > 120) { sfx('tap'); help.miss(); return setStatus(st, 'warn', `${Math.round(W)} W, but ${H} m of pipe costs ${money(cost)} (budget $120). Use the most water you're allowed so you need less drop.`); }
          help.finish(); ctx.data.hydroW = W; ctx.data.pipe = cost; sfx('win'); confetti(40);
          setStatus(st, 'ok', `💡 ${Math.round(W)} W for ${money(cost)} of pipe, and the fish are fine. The cabin has power!`);
          ctx.done();
        });
        const help = ctx.help({ showMe: () => { flow.value = 20; head.value = 7; draw(false); valve.classList.add('glowhint'); setStatus(st, 'info', '💡 20 L/s (half the creek) with a 7 m drop: 9.8 × 20 × 7 × 0.75 ≈ 1,030 W for $105.'); } });
        draw(false);
        area.append(h('div.bench', pic, lcd.el, hl, head, fl, flow, st, valve));
      },
    },
    {
      title: 'Day and night',
      text: 'Water flows all day and all night. How much energy does your turbine make in <b>one day</b>?',
      run(area, ctx) {
        const W = ctx.data.hydroW || 1030, kWh = W * 24 / 1000;
        const st = status('info', 'Energy = power × time. 1,000 W for 1 hour = 1 kWh.');
        const right = Math.round(kWh);
        const opts = shuffle([right, Math.round(W / 1000), right * 10]);
        const q = h('div.opts', opts.map(v => h('button.opt', { 'data-kwh': String(v), onclick: e => {
          if (v === right) { e.currentTarget.classList.add('right'); q.classList.add('locked'); help.finish(); sfx('right'); setStatus(st, 'ok', `✅ ${(W / 1000).toFixed(2)} kW × 24 hours ≈ ${right} kWh a day. The same size solar array makes only about 4 kWh a day in the US, because the sun sets. Water never sleeps!`); ctx.done(); }
          else { e.currentTarget.classList.add('wrong'); sfx('wrong'); help.miss(); setStatus(st, 'warn', `Not quite. ${(W / 1000).toFixed(2)} kW × 24 hours = ?`); }
        } }, h('span.ok', ''), `About ${v} kWh`)));
        const help = ctx.help({ showMe: () => q.querySelector(`[data-kwh="${right}"]`).classList.add('glowhint') });
        area.append(h('div.bench', h('div.card.center', h('div', { style: { fontSize: '2.4rem' } }, '🌊⚙️💡'), h('b', `Your turbine: ${Math.round(W)} W, 24 hours a day`)), q, st));
      },
    },
  ],
  stars: d => ({
    eff: !d.wheelWrong && !d.overdrawn, effNote: d.overdrawn ? 'You took too much of the creek at least once. Leave water for the fish!' : d.wheelWrong ? `${d.wheelWrong} wrong wheel pick${d.wheelWrong > 1 ? 's' : ''}. Is the power in the drop or the flow?` : 'Right wheel every time, and a fish-friendly design.',
    budget: (d.pipe || 999) <= 120, budgetNote: d.pipe ? `Pipe cost ${money(d.pipe)} (budget $120).` : 'Design step skipped.',
  }),
  realWorld: {
    uses: 'Hydropower makes about 6% of US electricity. Washington state gets over half its power from dams like Grand Coulee. Some farms and cabins run "micro hydro" off a creek.',
    jobs: 'Hydro plant operators, civil engineers, fish biologists (they design fish ladders!) and micro hydro installers.',
    safety: 'Never swim near a dam or a water intake. The water below a dam can pull you under, even when it looks calm.',
  },
};

export const BUILDS_W3 = [electromagnet, motorGen, windTurbine, waterWheel];
