// Workshop builds 4-6: circuit board, build a battery, phone repair shop.
import { createBench, fmtA } from './bench.js';
import { createRepairShop } from './repair.js';
import { PARTS, money } from './parts.js';

const V9 = { part: 'v9', at: 'v:0:0', dir: -1, locked: true };
// Shared "Show me" walker: highlights the next solution spot and preselects its part.
export function walker(b, sol) {
  return () => {
    for (const st of sol) {
      const here = b.comps.find(c => c.edge === st.at);
      if (st.remove) { if (!here) continue; b.highlight({ edge: st.at }); b.setStatus('info', '💡 Tap the glowing part and choose Remove.'); return; }
      if (here && (here.part === st.part || (st.alt && here.part === st.alt))) {
        if (st.dir && here.dir !== st.dir) { b.highlight({ edge: st.at }); b.setStatus('info', '💡 This one faces the wrong way. Tap it and choose Flip.'); return; }
        if (here.burnt) { b.highlight({ edge: st.at }); b.setStatus('info', '💡 This one burned out. Tap it to put in a new one.'); return; }
        continue;
      }
      if (here && !here.locked) { b.highlight({ edge: st.at }); b.setStatus('info', '💡 Something else is in the glowing spot. Tap it and choose Remove.'); return; }
      const id = b.counts[st.part] > 0 ? st.part : st.alt;
      if (!(b.counts[id] > 0)) continue;
      b.selectTool(id); b.highlight({ edge: st.at }); b.setStatus('info', `💡 Tap the glowing spot to place the ${PARTS[id].short.toLowerCase()}.`); return;
    }
    b.highlight(null); b.setStatus('info', '💡 Everything is in place. Press POWER ON' + (b.comps.some(c => c.type === 'button' && !c.pressed) ? ', then tap the button to press it.' : '.'));
  };
}

// ---------------- Build 4: Circuit board ----------------
const board1 = [V9, { part: 'button', at: 'h:0:0' }, { part: 'wire', at: 'h:0:1' }, { part: 'ledred', at: 'v:0:2' }, { part: 'wire', at: 'h:1:1' }, { part: 'wire', at: 'h:1:0' }];
const circuitBoard = {
  n: 4, e: '🔌', title: 'Circuit board', level: 4, budget: 1.75,
  pitch: 'An LED, a resistor and a button on a 9 V board. Find out why LEDs burn out without their resistor buddy.',
  steps: [
    {
      title: 'LED, no resistor (on purpose!)',
      text: 'Build a loop: <b>9 V battery → button → LED → back</b>. Press <b>POWER ON</b>, then tap the button to press it. Watch the LED closely...',
      run(area, ctx) {
        const b = createBench({
          cols: 3, rows: 2, preset: [V9], bin: { button: 1, ledred: 1, wire: 4 },
          onPower: (sim, bb) => {
            if (!sim) return;
            const led = bb.comps.find(c => c.type === 'led');
            if (led?.burnt) {
              help.finish(); ctx.data.cost1 = bb.cost();
              bb.setStatus('warn', '💥 Pop! The 9 V battery pushed about 270 mA through an LED made for 30 mA. LEDs don\'t limit their own current, so they need a partner that does: a resistor.');
              ctx.done();
            } else if (sim.maxLight < 0.03 && !bb.comps.some(c => c.type === 'button' && !c.pressed)) help.miss();
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: walker(b, [{ part: 'button', at: 'h:0:0' }, { part: 'wire', at: 'h:0:1' }, { part: 'ledred', at: 'v:0:2', dir: 1 }, { part: 'wire', at: 'h:1:1' }, { part: 'wire', at: 'h:1:0' }]) });
        area.appendChild(b.el);
      },
    },
    {
      title: 'Add a resistor',
      text: 'Swap in a <b>new LED</b> and put a <b>resistor</b> in the loop (replace a wire). Which value is just right? POWER ON and press the button.',
      run(area, ctx) {
        const b = createBench({
          cols: 3, rows: 2, bin: { r33: 1, r330: 1, r10k: 1 },
          preset: board1.map(p => p.part === 'v9' ? p : { ...p, locked: p.part !== 'wire', burnt: p.part === 'ledred', pressed: p.part === 'button' }),
          onPower: (sim, bb) => {
            if (!sim) return;
            const led = bb.comps.find(c => c.type === 'led' && !c.burnt);
            const res = bb.comps.find(c => c.type === 'resistor');
            if (sim.burnNow) { help.miss(); if (res?.part === 'r33') bb.setStatus('warn', '💥 Pop again! 33 Ω is too little resistance: still about 120 mA. Try a bigger resistor.'); return; }
            if (!res) { help.miss(); bb.setStatus('info', 'Put a resistor in the loop: tap a wire, Remove it, then place a resistor there.'); return; }
            const l = sim.el[led?.id]?.light || 0;
            if (l >= 0.45) {
              help.finish(); ctx.data.res = res.part; ctx.data.cost2 = bb.cost();
              ctx.data.board = bb.comps.map(c => ({ part: c.part, at: c.edge, dir: c.dir, locked: true, pressed: c.type === 'button' ? true : undefined }));
              bb.setStatus('ok', `✨ A steady red glow! The ${PARTS[res.part].short} resistor holds the current to about ${fmtA(Math.abs(sim.el[led.id].I))}: bright, and safe for the LED.`);
              ctx.done();
            } else if (l > 0.008 || res.part === 'r10k') { help.miss(); bb.setStatus('info', '🕯️ Barely glowing. 10,000 Ω lets almost no current through. Try a smaller resistor.'); }
            else help.miss();
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: walker(b, [{ part: 'ledred', at: 'v:0:2', dir: 1 }, { remove: true, at: 'h:0:1' }, { part: 'r330', at: 'h:0:1' }]) });
        area.appendChild(b.el);
      },
    },
    {
      title: 'Check it with Ohm\'s law',
      text: 'Power is on. Measure the <b>current through the LED</b> (A), then the <b>volts across the resistor</b> (V: tap the dot on each side of it).',
      run(area, ctx) {
        let I = null, VR = null;
        const preset = ctx.data.board || [V9, { part: 'button', at: 'h:0:0', locked: true, pressed: true }, { part: 'r330', at: 'h:0:1', locked: true }, { part: 'ledred', at: 'v:0:2', locked: true }, { part: 'wire', at: 'h:1:1', locked: true }, { part: 'wire', at: 'h:1:0', locked: true }];
        const b = createBench({
          cols: 3, rows: 2, preset, bin: {},
          onMeter: (m, bb) => {
            if (m.mode === 'A' && m.part?.type === 'led' && m.value > 0) { I = m.value; bb.setStatus('ok', `✅ ${fmtA(I)}. Now switch to V and tap the dots on both sides of the resistor.`); }
            else if (m.mode === 'V' && m.nodes) { const res = bb.comps.find(c => c.type === 'resistor'); const [a, c] = res ? endsOf(res.edge) : []; if (res && new Set([a, c, ...m.nodes]).size === 2) VR = Math.abs(m.value); else { help.miss(); bb.setStatus('info', 'Put the two probes on the dots at each end of the resistor.'); } }
            else help.miss();
            if (I != null && VR != null) {
              const R = PARTS[bb.comps.find(c => c.type === 'resistor').part].R;
              help.finish(); ctx.data.ohm = true;
              bb.setStatus('ok', `🧮 Ohm's law: volts = amps × ohms. ${I.toFixed(3)} A × ${R} Ω = ${(I * R).toFixed(1)} V, and your meter says ${VR.toFixed(1)} V. The math works!`);
              ctx.done();
            }
          },
        });
        const endsOf = e => { const [k, r, c] = e.split(':'); const a = +r * 3 + +c; return k === 'h' ? [a, a + 1] : [a, a + 3]; };
        const help = ctx.help({ showMe: () => { if (I == null) { b.openMeter('A'); b.highlight({ edge: 'v:0:2' }); b.setStatus('info', '💡 Meter on A: tap the glowing LED.'); } else { const res = b.comps.find(c => c.type === 'resistor'); b.openMeter('V'); b.highlight({ nodes: endsOf(res.edge) }); b.setStatus('info', '💡 Meter on V: tap the two glowing dots.'); } } });
        area.appendChild(b.el);
        b.setPower(true, true);
        b.setStatus('info', 'Power is on and the LED glows. Tap 🔍 Multimeter to start measuring.');
      },
    },
  ],
  stars: d => {
    const cost = (d.cost1 || 0) + (d.cost2 || 0);
    return { eff: d.res === 'r330', effNote: d.res === 'r330' ? '330 Ω: about 20 mA, bright and safe. Just right!' : 'Tip: 330 Ω gives a red LED about 20 mA, its sweet spot.', budget: cost <= 1.75 + 1e-9, budgetNote: `You spent ${money(cost)} (budget ${money(1.75)}, including the LED you burned on purpose).` };
  },
  realWorld: {
    uses: 'Every circuit board has LEDs with resistors: phone chargers, TV remotes, car dashboards, routers and smoke alarms.',
    jobs: 'Electronics technicians, circuit board (PCB) designers and hardware startups design and build these boards. Factories assemble millions a day.',
    safety: 'Store 9 V batteries with their cap on. If the two terminals touch keys or coins in a pocket, they can short and get hot.',
  },
};

// ---------------- Build 5: Build a battery ----------------
const LEMON_WIRES = [{ part: 'wire', at: 'v:0:0', locked: true }, ...[0, 1, 2, 3].map(c => ({ part: 'wire', at: `h:1:${c}`, locked: true }))];
const COIN_BOARD = [{ part: 'coin', at: 'v:0:0', dir: -1, locked: true }, { part: 'wire', at: 'h:0:0', locked: true }, { part: 'wire', at: 'h:0:1', locked: true }, { part: 'ledred', at: 'v:0:2', locked: true }, { part: 'wire', at: 'h:1:1', locked: true }, { part: 'wire', at: 'h:1:0', locked: true }];
const buildBattery = {
  n: 5, e: '🍋', title: 'Build a battery', level: 2, budget: 3.5,
  pitch: 'Make electricity from lemons, then use real coin cells. Series for more volts, parallel for longer life.',
  steps: [
    {
      title: 'A lemon battery',
      text: 'A lemon with a zinc nail and a copper strip makes about <b>0.9 V</b>. A red LED needs about <b>2 V</b>. Fill the <b>top row</b> with lemons in series and add the LED on the right. How many lemons does it take?',
      run(area, ctx) {
        ctx.data.flips = 0;
        const b = createBench({
          cols: 5, rows: 2, preset: LEMON_WIRES, bin: { lemon: 4, ledred: 1, wire: 1 },
          onPower: (sim, bb) => {
            if (!sim) return;
            const led = bb.comps.find(c => c.type === 'led');
            const n = bb.comps.filter(c => c.part === 'lemon').length;
            if (bb.comps.some(c => c.part === 'lemon' && c.dir !== 1)) { ctx.data.flips++; help.miss(); bb.setStatus('warn', '🔁 One lemon is backwards, pushing against the others. Tap it and choose Flip so every + side points the same way.'); return; }
            const mA = led ? Math.max(0, (led.dir > 0 ? 1 : -1) * (sim.el[led.id]?.I || 0)) * 1000 : 0;
            if (mA >= 0.3) {
              help.finish(); ctx.data.lemons = n; ctx.data.costL = bb.cost();
              bb.setStatus('ok', `🍋 It glows! ${n} lemons × 0.9 V ≈ ${(n * 0.9).toFixed(1)} V, just over the ~2 V an LED needs. Only ${mA.toFixed(1)} mA though: lemons are weak batteries with big internal resistance.`);
              ctx.done();
            } else if (n && n < 3) { help.miss(); bb.setStatus('info', `🍋 ${n} lemon${n > 1 ? 's' : ''} ≈ ${(n * 0.9).toFixed(1)} V. Not enough push to start an LED (it needs about 2 V). Add more lemons in series!`); }
            else if (n === 3 && mA > 0) { help.miss(); bb.setStatus('info', '🕯️ 3 lemons ≈ 2.7 V gives the faintest glow. One more lemon in series will help.'); }
            else help.miss();
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: walker(b, [0, 1, 2, 3].map(c => ({ part: 'lemon', at: `h:0:${c}`, dir: 1 })).concat([{ part: 'ledred', at: 'v:0:4', dir: 1 }])) });
        area.appendChild(b.el);
      },
    },
    {
      title: 'A real coin cell',
      text: 'One <b>CR2032 coin cell</b> (the kind in watches and car key fobs) makes 3 V on its own. Press <b>POWER ON</b>, then measure the <b>current through the LED</b> (A).',
      run(area, ctx) {
        const b = createBench({
          cols: 3, rows: 2, preset: COIN_BOARD, bin: {},
          onMeter: (m, bb) => {
            if (m.mode === 'A' && m.part?.type === 'led' && m.value > 0.001) {
              help.finish(); ctx.data.coinmA = m.value * 1000;
              const h = 225 / ctx.data.coinmA;
              bb.setStatus('ok', `✅ ${ctx.data.coinmA.toFixed(0)} mA. This coin cell holds 225 mAh (milliamp-hours), so it can run this LED for about 225 ÷ ${ctx.data.coinmA.toFixed(0)} ≈ ${h.toFixed(0)} hours.`);
              ctx.done();
            } else { help.miss(); bb.setStatus('info', m.powered ? 'Use A (amps) and tap the LED.' : 'Press POWER ON first.'); }
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: () => { if (!b.power) b.setPower(true, true); b.openMeter('A'); b.highlight({ edge: 'v:0:2' }); b.setStatus('info', '💡 Power on, meter on A: tap the glowing LED.'); } });
        area.appendChild(b.el);
      },
    },
    {
      title: 'Twice the runtime',
      text: 'Add a <b>second coin cell</b> in the middle spot, <b>in parallel</b> with the first. Make sure its + side faces the same way (up)! Then POWER ON.',
      run(area, ctx) {
        const b = createBench({
          cols: 3, rows: 2, preset: COIN_BOARD, bin: { coin: 1 },
          onPower: (sim, bb) => {
            if (!sim) return;
            const cells = bb.comps.filter(c => c.part === 'coin');
            if (cells.length < 2) { help.miss(); bb.setStatus('info', 'Place the second coin cell in the empty middle spot.'); return; }
            if (cells.some(c => c.dir !== cells[0].dir)) { help.miss(); ctx.data.flips++; bb.setStatus('warn', '🔁 The new cell is upside down, so the two cells fight each other and the LED dims. Tap it and choose Flip.'); return; }
            const led = bb.comps.find(c => c.type === 'led');
            if (sim.el[led.id].light >= 0.45) {
              help.finish(); ctx.data.costC = bb.cost();
              const each = Math.abs(sim.el[cells[1].id].out || 0) * 1000;
              bb.setStatus('ok', `🪙🪙 Same 3 V, but now each cell only supplies about ${each.toFixed(0)} mA. Together they hold 450 mAh: roughly twice the runtime. Series adds volts; parallel adds capacity.`);
              ctx.done();
            } else help.miss();
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: walker(b, [{ part: 'coin', at: 'v:0:1', dir: -1 }]) });
        area.appendChild(b.el);
      },
    },
  ],
  stars: d => {
    const cost = (d.costL || 0) + (d.costC || 0);
    return { eff: (d.flips || 0) === 0, effNote: (d.flips || 0) === 0 ? 'Every cell faced the right way the first time.' : `${d.flips} cell${d.flips > 1 ? 's' : ''} faced the wrong way. Watch the + side!`, budget: cost <= 3.5 + 1e-9, budgetNote: `You spent ${money(cost)} (budget ${money(3.5)}).` };
  },
  realWorld: {
    uses: 'Every battery is cells in series (more volts) and parallel (more capacity). A Tesla Model 3 pack has thousands of small cells wired both ways.',
    jobs: 'Battery engineers, chemists, EV and phone makers, and battery recycling companies, one of the fastest-growing businesses in energy.',
    safety: 'Keep coin cells away from kids. A swallowed button battery can burn through tissue in about 2 hours. Call 911 right away.',
  },
};

// ---------------- Build 6: Phone repair shop ----------------
const phoneShop = {
  n: 6, e: '📱', title: 'Phone repair shop', level: 5, budget: 0,
  pitch: 'Customers bring in broken phones. Diagnose with your multimeter, swap the right part, beat the clock and run a profitable shop.',
  steps: [{
    title: 'Open the shop',
    text: 'Four customers are waiting. For each one: <b>listen</b>, <b>look</b>, <b>measure</b> with the meter, then <b>swap the right part</b>. Fast repairs earn tips!',
    run(area, ctx) {
      const shop = createRepairShop({
        onDone: (stats) => { help.finish(); Object.assign(ctx.data, stats); ctx.done(); },
        onMiss: () => help.miss(),
      });
      const help = ctx.help({ showMe: () => shop.hint() });
      area.appendChild(shop.el);
    },
  }],
  stars: d => ({
    eff: (d.tips || 0) >= 3, effNote: `${d.tips || 0} of 4 customers tipped for a fast repair (under 45 seconds).`,
    budget: (d.wrong || 0) === 0, budgetNote: d.wrong ? `${d.wrong} wrong part${d.wrong > 1 ? 's' : ''} used: ${money(d.waste)} wasted. Profit ${money(d.profit || 0)}.` : `No wasted parts. Profit ${money(d.profit || 0)}!`,
  }),
  realWorld: {
    uses: 'Phone, tablet and laptop repair: diagnosing batteries, charging ports and screens is a big everyday business in every US town.',
    jobs: 'Phone repair shop owners (a great small business), electronics technicians, warranty repair centers and e-waste recyclers.',
    safety: 'Never puncture, squeeze or charge a swollen battery. Keep it away from anything that burns and take it to a battery recycler.',
  },
};

export const BUILDS_W2 = [circuitBoard, buildBattery, phoneShop];
