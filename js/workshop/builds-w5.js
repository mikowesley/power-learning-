// Workshop builds 14-16: house circuit safety, mini power grid tycoon, AI data center quote.
import { h } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { readout, choiceRow, status, setStatus } from './lab.js';
import { money } from './parts.js';

const goBtn = (label, fn) => h('button.btn.powerbtn', { onclick: fn }, label);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// A multiple-choice question block. opts: [{ v, label, right, why }]
function mcq(opts, { onRight, onWrong }) {
  const box = h('div.opts');
  shuffle(opts).forEach(o => box.appendChild(h('button.opt', { 'data-v': String(o.v), onclick: e => {
    if (o.right) { e.currentTarget.classList.add('right'); box.classList.add('locked'); sfx('right'); onRight(o); }
    else { e.currentTarget.classList.add('wrong'); sfx('wrong'); onWrong(o); }
  } }, h('span.ok', ''), o.label)));
  return box;
}

// ---------------- Build 14: House circuit safety (virtual only) ----------------
const WIRES = [
  { id: 'bed', e: '🛏️', room: 'Bedroom lights', gauge: '14-gauge wire', fit: 15 },
  { id: 'kit', e: '🍳', room: 'Kitchen outlets', gauge: '12-gauge wire', fit: 20 },
  { id: 'dry', e: '🌀', room: 'Clothes dryer', gauge: '10-gauge wire', fit: 30 },
];
const BRK = { 15: 8, 20: 9, 30: 12 };
const KITCHEN = [{ id: 'kettle', e: '🫖', n: 'Electric kettle', W: 1500 }, { id: 'toaster', e: '🍞', n: 'Toaster', W: 1200 }, { id: 'coffee', e: '☕', n: 'Coffee maker', W: 800 }];
export const circuitAmps = (plugs, c) => KITCHEN.filter(a => plugs[a.id] === c).reduce((s, a) => s + a.W, 0) / 120;
const OUTLETS = [
  { id: 'bath', e: '🛁', n: 'Bathroom', need: true }, { id: 'kitch', e: '🚰', n: 'Kitchen counter', need: true }, { id: 'garage', e: '🚗', n: 'Garage', need: true },
  { id: 'yard', e: '🌧️', n: 'Outdoor (back porch)', need: true }, { id: 'bedroom', e: '🛏️', n: 'Bedroom', need: false }, { id: 'living', e: '🛋️', n: 'Living room', need: false },
];
const houseSafety = {
  n: 14, e: '🧰', title: 'House circuit safety', level: 8, budget: 110,
  pitch: 'A virtual electrician\'s day: match breakers to wires, keep breakfast from tripping the kitchen circuit, and put GFCI outlets where water is. Virtual only: real house wiring is a job for a licensed electrician.',
  steps: [
    {
      title: 'Match the breaker to the wire',
      text: 'A breaker must trip <b>before</b> its wire gets hot. Thin wire, small breaker. Pick a breaker for each circuit.',
      run(area, ctx) {
        const pick = {}; ctx.data.brkWrong = 0;
        const rows = WIRES.map(w => { const r = choiceRow(`${w.e} ${w.room} · ${w.gauge}`, [15, 20, 30].map(a => ({ id: a, label: `${a} A`, sub: money(BRK[a]) })), v => { pick[w.id] = v; }); r.el.dataset.circuit = w.id; return r; });
        const st = status('info', 'In US homes: 14-gauge wire → 15 A, 12-gauge → 20 A, 10-gauge → 30 A. (A smaller gauge number = a thicker wire.)');
        const test = goBtn('🔌 Flip the main breaker ON', () => {
          if (WIRES.some(w => !pick[w.id])) { sfx('tap'); return setStatus(st, 'info', 'Pick a breaker for every circuit first.'); }
          const big = WIRES.find(w => pick[w.id] > w.fit), small = WIRES.find(w => pick[w.id] < w.fit);
          if (big) { ctx.data.brkWrong++; sfx('wrong'); buzz([60, 40, 60]); help.miss(); return setStatus(st, 'warn', `🔥 Smoke in the wall! ${pick[big.id]} A through ${big.gauge} heats it past safe limits, and the breaker never trips. Oversized breakers are a top cause of house fires.`); }
          if (small) { ctx.data.brkWrong++; sfx('tap'); help.miss(); return setStatus(st, 'info', `⏏️ Click! The ${small.room.toLowerCase()} breaker keeps tripping. It's safe, just annoying: ${small.gauge} can safely carry ${small.fit} A.`); }
          help.finish(); ctx.data.brkCost = WIRES.reduce((s, w) => s + BRK[pick[w.id]], 0); sfx('win');
          setStatus(st, 'ok', '✅ Every breaker matches its wire. Now if something overloads, the breaker trips long before the wire can get hot.');
          ctx.done();
        });
        const help = ctx.help({ showMe: () => { WIRES.forEach((w, i) => { rows[i].set(w.fit); pick[w.id] = w.fit; }); test.classList.add('glowhint'); setStatus(st, 'info', '💡 15 A for 14-gauge, 20 A for 12-gauge, 30 A for 10-gauge.'); } });
        area.append(h('div.bench', ...rows.map(r => r.el), st, test));
      },
    },
    {
      title: 'Breakfast rush',
      text: 'The kitchen has two <b>20 A</b> circuits, A and B. Plug in the kettle, toaster and coffee maker so <b>nothing trips</b>. Tap an appliance to move its plug. Amps = watts ÷ 120 V.',
      run(area, ctx) {
        const plugs = { kettle: 'A', toaster: 'A', coffee: 'A' }; ctx.data.trips = 0;
        const list = h('div.list');
        const lcd = readout('AMPS', 'Clamp meter on each circuit.');
        const st = status('info', 'All three are on circuit A right now...');
        const draw = () => {
          list.innerHTML = '';
          KITCHEN.forEach(a => list.appendChild(h('button.li', { 'data-plug': a.id, onclick: () => { plugs[a.id] = plugs[a.id] === 'A' ? 'B' : 'A'; sfx('click'); draw(); } }, h('span.le', a.e), h('div.lx', h('b', a.n), h('span', `${a.W.toLocaleString()} W = ${(a.W / 120).toFixed(1)} A`)), h('span.pill' + (plugs[a.id] === 'A' ? '.y' : '.c'), `Circuit ${plugs[a.id]}`))));
        };
        const test = goBtn('☕ Make breakfast', () => {
          const A = circuitAmps(plugs, 'A'), B = circuitAmps(plugs, 'B');
          lcd.set(`${A.toFixed(1)} | ${B.toFixed(1)}`, 'AMPS  A | B', 'Each circuit can carry 20 A.');
          const over = A > 20 ? 'A' : B > 20 ? 'B' : null;
          if (over) { ctx.data.trips++; sfx('pop'); buzz([40, 30, 40]); help.miss(); return setStatus(st, 'warn', `⏏️ CLICK! Circuit ${over} tripped at ${(over === 'A' ? A : B).toFixed(1)} A. The breaker did its job: too much current would overheat the wire. Spread the load out.`); }
          help.finish(); sfx('win'); confetti(30);
          setStatus(st, 'ok', `🍳 Breakfast is served! Circuit A: ${A.toFixed(1)} A, circuit B: ${B.toFixed(1)} A, both under 20 A. That's why kitchens get at least two 20 A outlet circuits.`);
          ctx.done();
        });
        const help = ctx.help({ showMe: () => { plugs.kettle = 'A'; plugs.coffee = 'A'; plugs.toaster = 'B'; draw(); test.classList.add('glowhint'); setStatus(st, 'info', '💡 Kettle + coffee on A (19.2 A), toaster alone on B (10 A).'); } });
        draw();
        area.append(h('div.bench', lcd.el, list, st, test));
      },
    },
    {
      title: 'GFCI where there\'s water',
      text: 'A <b>GFCI</b> outlet (the one with TEST and RESET buttons) cuts power in about 1/40 of a second if current leaks through water or a person. Pick the rooms that need one ($20 each).',
      run(area, ctx) {
        const on = {}; ctx.data.gfciWrong = 0;
        let ok = false;
        const list = h('div.choices');
        const st = status('info', 'Think: where might water and electricity meet?');
        const draw = () => { list.innerHTML = ''; OUTLETS.forEach(o => list.appendChild(h('button.chip.labchip' + (on[o.id] ? '.on' : ''), { 'data-outlet': o.id, onclick: () => { if (ok) return; on[o.id] = !on[o.id]; sfx('click'); draw(); } }, h('b', `${o.e} ${o.n}`), h('span', on[o.id] ? 'GFCI ✓' : 'regular outlet')))); };
        const drop = h('button.btn.cyan.hidden', '💧 Oops! A hair dryer falls in the sink');
        const check = goBtn('🔍 Inspect the house', () => {
          const miss = OUTLETS.filter(o => o.need && !on[o.id]);
          if (miss.length) { ctx.data.gfciWrong++; sfx('wrong'); help.miss(); return setStatus(st, 'warn', `⚠️ The inspector flags it: the ${miss[0].n.toLowerCase()} needs a GFCI. Code requires them in bathrooms, kitchens, garages, outdoors, laundry areas and basements.`); }
          ok = true; ctx.data.gfci = OUTLETS.filter(o => on[o.id]).length;
          const extra = OUTLETS.filter(o => !o.need && on[o.id]);
          setStatus(st, 'ok', `✅ Inspection passed!${extra.length ? ` (The ${extra.map(o => o.n.toLowerCase()).join(' and ')} GFCI wasn't required: bedrooms and living rooms use AFCI breakers that stop arcing fires instead.)` : ''} Now test it...`);
          check.classList.add('hidden'); drop.classList.remove('hidden'); drop.scrollIntoView({ behavior: 'smooth', block: 'center' }); sfx('right');
        });
        drop.onclick = () => { help.finish(); sfx('pop'); buzz([20, 20, 20]); drop.remove(); setStatus(st, 'ok', '⏏️ Click! The bathroom GFCI tripped in a fraction of a second, before the leaking current could hurt anyone. Press TEST on your real GFCI outlets once a month to check they work.'); ctx.done(); };
        const help = ctx.help({ showMe: () => { OUTLETS.forEach(o => { on[o.id] = o.need; }); draw(); check.classList.add('glowhint'); setStatus(st, 'info', '💡 Bathroom, kitchen counter, garage and outdoors: anywhere water can reach.'); } });
        draw();
        area.append(h('div.bench', list, st, check, drop));
      },
    },
  ],
  stars: d => {
    const cost = (d.brkCost || 29) + (d.gfci || 4) * 20;
    return { eff: !d.brkWrong && !d.trips && !d.gfciWrong, effNote: d.brkWrong ? 'A breaker didn\'t match its wire. Gauge first, then breaker!' : d.trips ? 'Breakfast tripped a breaker. Add up the amps first!' : d.gfciWrong ? 'A wet room was missing its GFCI.' : 'Passed every inspection the first time. Pro!', budget: cost <= 110, budgetNote: `Breakers and GFCIs: ${money(cost)} (budget ${money(110)}).` };
  },
  realWorld: {
    uses: 'Every US home has a breaker panel. Electricians follow the National Electrical Code (NEC), updated every 3 years, and inspectors check the work.',
    jobs: 'Electricians: about 4 years as a paid apprentice, then a state license. Strong pay and big demand for EV chargers, heat pumps and solar.',
    safety: 'Never open a breaker panel or work on house wiring yourself. Turn the breaker off and call a licensed electrician.',
  },
};

// ---------------- Build 15: Mini power grid tycoon ----------------
const FLEET = [
  { id: 'nuke', e: '⚛️', n: 'Nuclear plant', mw: 50, cost: 300, max: 1, note: 'steady 24/7, can\'t ramp up or down' },
  { id: 'gas', e: '🔥', n: 'Gas peaker', mw: 20, cost: 40, max: 6, note: 'turns on fast, costly fuel' },
  { id: 'solar', e: '☀️', n: 'Solar farm', mw: 20, cost: 30, max: 4, note: 'free fuel, daytime only' },
];
const HOURS = ['midnight', '3 am', '6 am', '9 am', 'noon', '3 pm', '6 pm', '9 pm'];
const DEMAND = [60, 55, 70, 85, 90, 100, 110, 85];
const SUNF = [0, 0, 0.2, 0.7, 1, 0.8, 0.2, 0];
export const solarAt = (farms, t) => Math.round(farms * 20 * SUNF[t]);
const gridTycoon = {
  n: 15, e: '🏙️', title: 'Mini power grid tycoon', level: 15, budget: 450,
  pitch: 'Build a power fleet for a small city, then run the grid for a whole day: match supply to demand every hour or the lights go out.',
  steps: [
    {
      title: 'Build your fleet',
      text: 'The city peaks at <b>110 MW at 6 pm</b>, when the sun is setting. Build enough <b>power you can count on at 6 pm</b>. Budget: <b>$450 million</b>.',
      run(area, ctx) {
        const pick = { nuke: 0, gas: 2, solar: 2 };
        const lcd = readout('MW AT 6 PM', '');
        const st = status('info', 'Solar is great at noon but nearly zero at 6 pm.');
        const firm = () => pick.nuke * 50 + pick.gas * 20 + solarAt(pick.solar, 6);
        const cost = () => FLEET.reduce((s, f) => s + pick[f.id] * f.cost, 0);
        const upd = () => lcd.set(String(firm()), 'MW AT 6 PM', `Fleet cost: $${cost()} million`);
        const rows = FLEET.map(f => choiceRow(`${f.e} ${f.n}: ${f.mw} MW, $${f.cost}M · ${f.note}`, Array.from({ length: f.max + 1 }, (_, i) => ({ id: i, label: String(i) })), v => { pick[f.id] = v; upd(); }, pick[f.id]));
        const test = goBtn('🏗️ Build it', () => {
          const F = firm(), C = cost();
          if (F < 110) { sfx('tap'); help.miss(); return setStatus(st, 'info', `🌆 Only ${F} MW at 6 pm, short of the 110 MW peak. ${pick.solar >= 3 ? 'More solar doesn\'t help after sunset!' : 'Add plants that run after dark.'}`); }
          if (C > 450) { sfx('wrong'); help.miss(); return setStatus(st, 'warn', `💸 $${C} million: over budget. Which plants give the most reliable MW per dollar?`); }
          help.finish(); Object.assign(ctx.data, { fleet: { ...pick }, fleetCost: C }); sfx('win');
          setStatus(st, 'ok', `✅ ${F} MW ready at 6 pm for $${C} million.${pick.nuke ? ' Nuclear covers the base load around the clock.' : ''}${pick.solar ? ' Solar will save fuel all day.' : ''}`);
          ctx.done();
        });
        const help = ctx.help({ showMe: () => { Object.assign(pick, { nuke: 1, gas: 3, solar: 1 }); rows[0].set(1); rows[1].set(3); rows[2].set(1); upd(); test.classList.add('glowhint'); setStatus(st, 'info', '💡 1 nuclear (50) + 3 gas (60) + a little solar (4) = 114 MW at 6 pm for $450M.'); } });
        upd();
        area.append(h('div.bench', lcd.el, ...rows.map(r => r.el), st, test));
      },
    },
    {
      title: 'Run the grid for a day',
      text: 'Each 3 hours, set the <b>gas plants</b> so supply matches demand. Too little = blackouts. Too much = frequency spikes and plants trip offline. Aim for <b>60.0 Hz</b>.',
      run(area, ctx) {
        const fl = ctx.data.fleet || { nuke: 1, gas: 3, solar: 1 };
        let t = 0, fuel = 0, bad = 0; ctx.data.gridFails = 0;
        const stats = h('div.gridstat');
        const lcd = readout('HZ', '');
        const gas = h('input.range', { type: 'range', min: 0, max: fl.gas * 20, step: 10, value: 0, 'aria-label': 'Gas megawatts' });
        const gl = h('b');
        const st = status('info', 'Supply must equal demand every moment. That\'s the grid operator\'s whole job.');
        const go = h('button.btn.green');
        const supply = () => fl.nuke * 50 + solarAt(fl.solar, t) + +gas.value;
        const hz = () => 60 + (supply() - DEMAND[t]) / DEMAND[t] * 2;
        const draw = () => {
          stats.innerHTML = '';
          stats.append(h('div', h('b', { 'data-demand': String(DEMAND[t]) }, `${DEMAND[t]} MW`), h('span', `demand at ${HOURS[t]}`)), h('div', h('b', { 'data-base': String(fl.nuke * 50 + solarAt(fl.solar, t)) }, `${fl.nuke * 50} + ${solarAt(fl.solar, t)}`), h('span', 'nuclear + solar MW')), h('div', h('b', `${t + 1}/8`), h('span', 'time block')));
          gl.textContent = `🔥 Gas: ${gas.value} MW of ${fl.gas * 20}`;
          const f = hz(); lcd.set(f.toFixed(2), 'HZ', `Supply ${supply()} MW vs demand ${DEMAND[t]} MW`);
          go.textContent = `▶️ Run ${HOURS[t]}`;
        };
        gas.addEventListener('input', draw);
        go.onclick = () => {
          const f = hz(), diff = supply() - DEMAND[t];
          if (Math.abs(f - 60) > 0.2) {
            ctx.data.gridFails++; bad++; help.miss(); sfx('wrong'); buzz([60, 40, 60]);
            setStatus(st, 'warn', diff < 0 ? `🌑 Blackout at ${HOURS[t]}! ${-diff} MW short, the frequency sagged to ${f.toFixed(2)} Hz and protective relays cut power to whole neighborhoods. Add gas.` : `⚡ ${diff} MW too much! The frequency shot to ${f.toFixed(2)} Hz and plants tripped offline. Turn the gas down.`);
            return;
          }
          fuel += +gas.value * 3 * 0.06; // MWh × $60 per MWh, in $ thousands
          sfx('tap');
          setStatus(st, 'ok', `✅ ${HOURS[t]}: ${f.toFixed(2)} Hz. Steady!`);
          t++;
          if (t >= 8) { help.finish(); go.remove(); gas.remove(); gl.remove(); ctx.data.fuel = fuel; confetti(60); setStatus(st, 'ok', `🌃 You kept the city lit for 24 hours! Gas fuel cost about $${Math.round(fuel)} thousand. Real grid operators like ERCOT in Texas do this every second, all year.`); ctx.done(); return; }
          gas.value = Math.min(+gas.max, Math.max(0, Math.round((DEMAND[t] - fl.nuke * 50 - solarAt(fl.solar, t)) / 10) * 10 - 20));
          draw();
        };
        const help = ctx.help({ showMe: () => { gas.value = Math.min(+gas.max, Math.max(0, Math.round((DEMAND[t] - fl.nuke * 50 - solarAt(fl.solar, t)) / 10) * 10)); draw(); go.classList.add('glowhint'); setStatus(st, 'info', `💡 Demand ${DEMAND[t]} − nuclear and solar ${fl.nuke * 50 + solarAt(fl.solar, t)} = about ${DEMAND[t] - fl.nuke * 50 - solarAt(fl.solar, t)} MW of gas.`); } });
        draw();
        area.append(h('div.bench', stats, lcd.el, gl, gas, st, go));
      },
    },
    {
      title: 'The duck curve',
      text: 'Imagine the city builds <b>lots</b> of solar. This chart shows demand minus solar: what the other plants must cover. When is the hardest moment for the grid?',
      run(area, ctx) {
        const farms = 4, net = DEMAND.map((d, t) => d - solarAt(farms, t));
        const max = 120, bw = 34;
        const svg = `<svg viewBox="0 0 320 170">${net.map((v, t) => `<rect x="${14 + t * 38}" y="${140 - v / max * 120}" width="${bw}" height="${v / max * 120}" rx="4" fill="${t === 6 ? '#FF8C42' : '#3DE0FF'}" opacity=".85"/><text x="${14 + t * 38 + bw / 2}" y="${134 - v / max * 120}" font-size="11" font-weight="900" fill="#fff" text-anchor="middle">${v}</text><text x="${14 + t * 38 + bw / 2}" y="158" font-size="9" font-weight="800" fill="#BFF5E4" text-anchor="middle">${HOURS[t].replace(' am', 'a').replace(' pm', 'p').replace('midnight', '12a').replace('noon', '12p')}</text>`).join('')}</svg>`;
        const st = status('info', 'Hint: the chart dips at midday and shoots up in the evening. It looks like a duck!');
        const q = mcq([
          { v: 'noon', label: 'Noon, when the sun is strongest' },
          { v: '6pm', label: '6 pm, when the sun sets and everyone gets home', right: true },
          { v: '3am', label: '3 am, when it\'s darkest' },
        ], {
          onRight: () => { help.finish(); setStatus(st, 'ok', `🦆 Right! Other plants must jump from ${net[4]} MW at noon to ${net[6]} MW at 6 pm. California calls this the "duck curve". Batteries that charge at noon and discharge at 6 pm are the fix, which is why grid batteries are booming.`); ctx.done(); },
          onWrong: (o) => { help.miss(); setStatus(st, 'warn', o.v === 'noon' ? 'At noon the solar does most of the work. Look for the tallest bar.' : 'At 3 am demand is low. Look for the tallest bar.'); },
        });
        const help = ctx.help({ showMe: () => q.querySelector('[data-v="6pm"]').classList.add('glowhint') });
        area.append(h('div.bench', h('div.board.labpic', { html: svg }), q, st));
      },
    },
  ],
  stars: d => ({
    eff: !d.gridFails, effNote: d.gridFails ? `${d.gridFails} blackout${d.gridFails > 1 ? 's' : ''} or frequency spike${d.gridFails > 1 ? 's' : ''} during the day.` : 'A perfect day at 60 Hz. Not one blackout!',
    budget: (d.fleetCost || 999) <= 450, budgetNote: d.fleetCost ? `Fleet cost $${d.fleetCost} million (budget $450M).` : 'Fleet step skipped.',
  }),
  realWorld: {
    uses: 'Grid operators like ERCOT (Texas), PJM (13 states in the East) and CAISO (California) balance supply and demand every few seconds.',
    jobs: 'Grid operators and dispatchers, power traders, transmission engineers and energy market analysts. Many control rooms run 24/7.',
    safety: 'Stay at least 10 feet from overhead power lines, and 35 feet from a downed line. Call 911 and the utility.',
  },
};

// ---------------- Build 16: AI data center quote ----------------
const SITES = [
  { id: 'tx', e: '🤠', n: 'West Texas', price: 65, wait: 2, cool: 1.3, power: true, note: 'Lots of wind, solar and gas. Hot summers.' },
  { id: 'va', e: '🏛️', n: 'Northern Virginia', price: 85, wait: 6, cool: 1.3, power: false, note: '"Data Center Alley": the busiest data center market on Earth. The grid is full.' },
  { id: 'wa', e: '🌲', n: 'Central Washington', price: 50, wait: 5, cool: 1.2, power: false, note: 'Cheap hydropower and cool air, but little spare power left.' },
  { id: 'oh', e: '🌽', n: 'Central Ohio', price: 75, wait: 4, cool: 1.3, power: false, note: 'On the big PJM grid, but utilities here have a long line of data center requests.' },
  { id: 'ga', e: '🍑', n: 'Atlanta, Georgia', price: 80, wait: 3, cool: 1.3, power: true, note: 'The utility is building new power plants to keep up with data centers.' },
];
const dataCenter = {
  n: 16, e: '🤖', title: 'AI data center', level: 16, budget: 0,
  pitch: 'You\'re the energy consultant. A tech company wants a 50,000-GPU AI data center. Work out the power, pick the site and write the quote.',
  steps: [
    {
      title: 'How much power?',
      text: 'Each GPU, with its share of the server and network gear, uses about <b>1.3 kW</b>. Cooling and everything else add <b>30% on top</b> (a PUE of 1.3). How much power does the whole site need?',
      run(area, ctx) {
        ctx.data.q1 = 0;
        const st = status('info', '50,000 GPUs × 1.3 kW = ? kW. Then × 1.3 for cooling. 1,000 kW = 1 MW.');
        const q = mcq([
          { v: 65, label: 'About 65 MW' }, { v: 85, label: 'About 85 MW', right: true }, { v: 650, label: 'About 650 MW' },
        ], {
          onRight: () => { help.finish(); ctx.data.MW = 84.5; setStatus(st, 'ok', '⚡ 50,000 × 1.3 kW = 65,000 kW = 65 MW of computers, × 1.3 = about 85 MW for the site. That\'s as much as about 70,000 US homes use on average!'); ctx.done(); },
          onWrong: (o) => { ctx.data.q1++; help.miss(); setStatus(st, 'warn', o.v === 65 ? '65 MW is just the computers. Don\'t forget cooling: × 1.3.' : 'Check the units: 65,000 kW is 65 MW, not 650.'); },
        });
        const help = ctx.help({ showMe: () => q.querySelector('[data-v="85"]').classList.add('glowhint') });
        area.append(h('div.bench', h('div.card.center', h('div', { style: { fontSize: '2.4rem' } }, '🖥️🖥️🖥️ ❄️'), h('b', '50,000 GPUs + cooling')), q, st));
      },
    },
    {
      title: 'Pick the site',
      text: 'The client needs the site <b>running within 3 years</b>. Power is the biggest cost, so look for cheap electricity too. Prices are examples: always check today\'s rates.',
      run(area, ctx) {
        ctx.data.siteWrong = 0;
        const st = status('info', 'Wait = how long until the local grid can connect 85 MW.');
        const list = h('div.list');
        SITES.forEach(S => list.appendChild(h('button.li', { 'data-site': S.id, onclick: () => {
          if (S.wait > 3) { ctx.data.siteWrong++; sfx('wrong'); help.miss(); return setStatus(st, 'warn', `⏳ ${S.n}: a ${S.wait}-year wait for a grid connection. ${S.note} The client can't wait that long.`); }
          ctx.data.site = S.id; help.finish(); sfx('right');
          setStatus(st, 'ok', S.id === 'tx' ? `✅ West Texas: fast hookup and the cheapest power that's available. Texas's ERCOT grid is where many new AI data centers are being built.` : `✅ ${S.n} works: ${S.wait} years and ${S.price} $/MWh. Was there a cheaper site that's also fast?`);
          list.classList.add('locked'); ctx.done();
        } }, h('span.le', S.e), h('div.lx', h('b', S.n), h('span', `$${S.price}/MWh · ${S.wait}-year grid wait`), h('span.small.muted', S.note)))));
        const help = ctx.help({ showMe: () => list.querySelector('[data-site="tx"]').classList.add('glowhint') });
        area.append(h('div.bench', list, h('div.small.muted', 'Source: example prices based on EIA industrial electricity rates. Check today\'s price.'), st));
      },
    },
    {
      title: 'Write the quote',
      text: 'An AI data center runs <b>24 hours a day, 365 days a year</b> (8,760 hours). What will the client\'s yearly electricity bill be?',
      run(area, ctx) {
        const S = SITES.find(x => x.id === (ctx.data.site || 'tx')), MW = 85, MWh = MW * 8760, bill = MWh * S.price / 1e6;
        ctx.data.q3 = 0;
        const st = status('info', `${MW} MW × 8,760 hours = ? MWh. Then × $${S.price} per MWh.`);
        const right = Math.round(bill);
        const q = mcq([
          { v: right, label: `About $${right} million a year`, right: true }, { v: Math.round(bill / 24), label: `About $${Math.round(bill / 24)} million a year` }, { v: right * 10, label: `About $${right * 10} million a year` },
        ], {
          onRight: () => {
            help.finish(); ctx.data.bill = right;
            setStatus(st, 'ok', `🧾 ${MW} MW × 8,760 h = ${MWh.toLocaleString()} MWh × $${S.price} = about $${right} million a year. Power is the biggest running cost of an AI data center, which is why tech companies now sign deals for whole power plants.`);
            card.classList.remove('hidden'); card.innerHTML = '';
            card.append(h('b', '📄 Your quote'), h('div.small', `Client: 50,000-GPU AI data center`), h('div.small', `Site: ${S.e} ${S.n}`), h('div.small', `Power: ${MW} MW, 24/7`), h('div.small', `Yearly energy: ${MWh.toLocaleString()} MWh`), h('div.small', `Yearly bill: about $${right} million`));
            confetti(80); ctx.done();
          },
          onWrong: (o) => { ctx.data.q3++; help.miss(); setStatus(st, 'warn', o.v < right ? 'Too small: did you use 365 hours instead of 8,760?' : 'Too big: check the decimal point. 1 MWh = 1,000 kWh.'); },
        });
        const card = h('div.card.hidden', { style: { borderColor: 'var(--yellow)' } });
        const help = ctx.help({ showMe: () => q.querySelector(`[data-v="${right}"]`).classList.add('glowhint') });
        area.append(h('div.bench', q, st, card));
      },
    },
  ],
  stars: d => ({
    eff: !d.q1 && !d.q3, effNote: d.q1 || d.q3 ? 'A math slip on the way. Check units: kW → MW, hours per year = 8,760.' : 'Every number right the first time.',
    budget: d.site === 'tx' && !d.siteWrong, budgetNote: d.site === 'tx' ? (d.siteWrong ? 'Cheapest fast site, after a wrong pick.' : 'You picked the cheapest site that can open in time.') : 'A cheaper fast site was available.',
  }),
  realWorld: {
    uses: 'AI data centers are the fastest-growing new demand on the US grid. Data centers used about 4% of US electricity in 2023 and could reach 7 to 12% by 2028.',
    jobs: 'Energy consultants, data center electrical engineers, utility key-account managers, power deal (PPA) lawyers and construction electricians.',
    safety: 'Data center electrical rooms run at very high voltages and currents. Only trained, authorized staff go in, with arc-flash protective gear.',
  },
};

export const BUILDS_W5 = [houseSafety, gridTycoon, dataCenter];
