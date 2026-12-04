// Workshop builds. Each step gets an `area` element and a `ctx`:
//   ctx.done(skipped)       finish this step (the runner shows the Next button)
//   ctx.help({ showMe })    "Show me" + "Skip" after 3 misses (returns { miss, show, finish })
//   ctx.data                shared notes between steps (cost, choices, counters)
//   ctx.say(html)           a Sparky tip above the work area
import { h } from '../core/ui.js';
import { sfx } from '../core/fx.js';
import { createBench, fmtA } from './bench.js';
import { createString } from './string.js';
import { PARTS, money } from './parts.js';

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------- Build 1: Flashlight ----------------
const FLASH_BATTERY = { part: 'aa2', at: 'v:0:0', dir: -1, locked: true };
const flashlight = {
  n: 1, e: '🔦', title: 'Flashlight', level: 1, budget: 3.5,
  pitch: 'Battery, switch, bulb: your first working circuit. Plus: meet your multimeter!',
  steps: [
    {
      title: 'Meet your multimeter',
      text: 'Electricians\' #1 tool. It measures <b>V</b> volts (push), <b>A</b> amps (flow) and <b>Ω</b> ohms (resistance). Tap <b>🔍 Multimeter</b>, pick <b>V</b>, then tap the <b>dot at each end of the battery</b>.',
      run(area, ctx) {
        const help = ctx.help({ showMe: () => { b.openMeter('V'); b.highlight({ nodes: [0, 2] }); b.setStatus('info', '💡 The meter is on V. Tap the two glowing dots: the battery\'s two ends.'); } });
        const b = createBench({
          cols: 2, rows: 2, preset: [FLASH_BATTERY], bin: {},
          onMeter: (m) => {
            if (m.mode !== 'V') { b.setStatus('info', 'For a battery\'s push, use V (volts) on the dial.'); help.miss(); return; }
            if (Math.abs(Math.abs(m.value) - 3) < 0.2) { help.finish(); b.setStatus('ok', `✅ ${Math.abs(m.value).toFixed(2)} volts! Two AA batteries at 1.5 V each, stacked in series = 3 V. You just used a multimeter like a pro.`); ctx.done(); }
            else { b.setStatus('info', '0 volts there. Put one probe on each END of the battery.'); help.miss(); }
          },
          onMiss: () => help.miss(),
        });
        area.appendChild(b.el);
      },
    },
    {
      title: 'Build the flashlight',
      text: 'Add a <b>switch</b>, a <b>bulb</b> and a <b>wire</b> to finish the loop. Then press <b>POWER ON</b> and flip the switch ON. (An LED bulb costs more but sips less power.)',
      run(area, ctx) {
        const sol = [{ part: 'switch', at: 'h:0:0' }, { part: 'led3', alt: 'bulb3', at: 'v:0:1' }, { part: 'wire', at: 'h:1:0' }];
        const help = ctx.help({
          showMe: () => {
            for (const st of sol) {
              const here = b.comps.find(c => c.edge === st.at);
              if (here && (here.part === st.part || here.part === st.alt)) continue;
              if (here && !here.locked) { b.highlight({ edge: st.at }); b.setStatus('info', '💡 Something else is in the glowing spot. Tap it and choose Remove.'); return; }
              const id = b.counts[st.part] > 0 ? st.part : st.alt;
              b.selectTool(id); b.highlight({ edge: st.at }); b.setStatus('info', `💡 Tap the glowing spot to place the ${PARTS[id].short.toLowerCase()}.`); return;
            }
            b.highlight(null); b.setStatus('info', '💡 All set! Press POWER ON, then tap the switch so it says ON.');
          },
        });
        const b = createBench({
          cols: 2, rows: 2, preset: [FLASH_BATTERY], budget: flashlight.budget,
          bin: { switch: 1, bulb3: 1, led3: 1, wire: 2 },
          onPower: (sim, bb) => {
            if (!sim) return;
            const sw = bb.comps.find(c => c.type === 'switch');
            const lamp = bb.comps.find(c => c.type === 'bulb');
            if (sim.short || sim.burnNow) { help.miss(); return; }
            if (sim.maxLight >= 0.45) {
              if (!sw) { bb.setStatus('info', '💡 It lights! But a flashlight needs a switch so you can turn it off. Swap the wire for the switch.'); help.miss(); return; }
              const off = bb.simulate(bb.comps.map(c => c === sw ? { ...c, closed: false } : c));
              if (off.maxLight > 0.05) { bb.setStatus('info', 'It lights, but the switch isn\'t in the loop, so it can\'t turn it off. Put the switch IN the loop.'); help.miss(); return; }
              help.finish();
              ctx.data.flash = bb.comps.map(c => ({ part: c.part, at: c.edge, dir: c.dir, locked: true, closed: true }));
              ctx.data.led = lamp?.part === 'led3';
              ctx.data.cost = bb.cost();
              bb.setStatus('ok', `🔦 Let there be light! The switch closes the loop and current flows: battery → switch → ${ctx.data.led ? 'LED' : 'bulb'} → back.`);
              ctx.done();
            } else if (sw && !sw.closed && lamp) bb.setStatus('info', '😴 Power is on, but the switch is OFF. Tap the switch to flip it ON.');
            else help.miss();
          },
          onMiss: () => help.miss(),
        });
        area.appendChild(b.el);
      },
    },
    {
      title: 'Measure your flashlight',
      text: 'Power is on. Set the meter to <b>A</b> and tap the bulb to see the current. Then <b>POWER OFF</b>, switch to <b>Ω</b> and tap the bulb to see its resistance.',
      run(area, ctx) {
        let amps = null, ohms = null;
        const preset = ctx.data.flash || [FLASH_BATTERY, { part: 'switch', at: 'h:0:0', locked: true, closed: true }, { part: 'bulb3', at: 'v:0:1', locked: true }, { part: 'wire', at: 'h:1:0', locked: true }];
        const help = ctx.help({ showMe: () => { const lamp = b.comps.find(c => c.type === 'bulb'); if (amps == null) { if (!b.power) b.setPower(true, true); b.openMeter('A'); b.highlight({ edge: lamp.edge }); b.setStatus('info', '💡 Meter is on A. Tap the glowing bulb.'); } else { if (b.power) b.setPower(false, true); b.openMeter('Ω'); b.highlight({ edge: lamp.edge }); b.setStatus('info', '💡 Power is off and the meter is on Ω. Tap the glowing bulb.'); } } });
        const b = createBench({
          cols: 2, rows: 2, preset, bin: {},
          onMeter: (m) => {
            if (m.part?.type !== 'bulb' && m.mode !== 'V') { b.setStatus('info', 'Tap the bulb itself.'); help.miss(); return; }
            if (m.mode === 'A' && m.value > 0) { amps = m.value; b.setStatus('ok', `✅ ${fmtA(amps)} through the bulb. Now POWER OFF, switch the dial to Ω, and tap the bulb.`); b.highlight(null); }
            else if (m.mode === 'Ω' && Number.isFinite(m.value) && m.value > 0) { ohms = m.value; }
            else if (m.mode === 'Ω' && m.powered) help.miss();
            if (amps != null && ohms != null) {
              help.finish();
              const w = 3 * amps;
              ctx.data.watts = w;
              b.setStatus('ok', `🧮 ${ohms} Ω and ${fmtA(amps)}. Watts = volts × amps ≈ 3 V × ${amps.toFixed(2)} A ≈ ${w.toFixed(2)} W. That's the power your flashlight uses.`);
              ctx.done();
            }
          },
          onMiss: () => help.miss(),
        });
        area.appendChild(b.el);
        b.setPower(true, true);
        b.setStatus('info', 'Power is ON. Tap 🔍 Multimeter, pick A, and tap the bulb.');
      },
    },
  ],
  stars: d => ({
    eff: !!d.led, effNote: d.led ? 'LED bulb: same light, about a third of the power.' : 'Tip: an LED bulb gives light with about a third of the power.',
    budget: (d.cost ?? 99) <= 3.5, budgetNote: d.cost != null ? `You spent ${money(d.cost)} of ${money(3.5)}.` : '',
  }),
  realWorld: {
    uses: 'Flashlights, headlamps, bike lights and your phone\'s flashlight all use this exact loop: battery, switch, light.',
    jobs: 'Product designers and electrical engineers design them. Outdoor-gear and safety-equipment companies sell millions every year.',
    safety: 'Never open, puncture or heat a lithium battery. A damaged lithium battery can catch fire.',
  },
};

// ---------------- Build 2: Holiday lights ----------------
const holiday = {
  n: 2, e: '🎄', title: 'Holiday lights', level: 4, budget: 8.5,
  pitch: 'String 10 lights in series, then in parallel. Find out why one dead bulb can kill a whole string.',
  steps: [
    {
      title: 'A series string',
      text: 'Fill all <b>10 sockets</b> on this <b>series</b> string (one single loop), then press <b>POWER ON</b>. The 12 V adapter\'s push gets shared by all 10 bulbs: 1.2 V each.',
      run(area, ctx) {
        const help = ctx.help({ showMe: () => { s.selectTool('minileds'); s.fillButton.classList.add('glowhint'); s.setStatus('info', '💡 Pick ONE bulb type (LED minis are the efficient choice), tap "Fill the rest", then POWER ON.'); } });
        const s = createString({
          layout: 'series', bin: { mini: 10, minileds: 10 },
          onPower: (sim, st) => {
            if (!sim) return;
            const empty = st.sockets.filter(x => !x).length;
            if (empty) { st.setStatus('warn', `🌑 Dark! ${empty} empty socket${empty > 1 ? 's' : ''} = a gap in the single loop. In series, one gap stops everything.`); help.miss(); return; }
            const types = new Set(st.sockets.map(x => x.part));
            if (sim.maxLight >= 0.45 && st.sockets.every((x, i) => sim.el['s' + i]?.light >= 0.45)) {
              help.finish(); ctx.data.series = st.sockets.map(x => x.part); ctx.data.seriesCost = st.cost();
              st.setStatus('ok', '🎄 All 10 glow! Each bulb gets 1.2 V of the 12 V push, and the same current flows through every one.');
              ctx.done();
            } else if (types.size > 1) { st.setStatus('warn', '🔅 Some glow, some barely do. In series every bulb gets the same current, so mixed bulbs share the push unevenly. Use 10 of the same kind.'); help.miss(); }
            else help.miss();
          },
        });
        area.appendChild(s.el);
      },
    },
    {
      title: 'One bad bulb',
      text: 'Your string is on. Now <b>tap any bulb to unscrew it</b> and watch what happens. Then use the <b>multimeter</b> to measure across the <b>empty socket</b>.',
      run(area, ctx) {
        let unscrewed = false;
        const help = ctx.help({ showMe: () => { if (!unscrewed) s.setStatus('info', '💡 Tap any glowing bulb once to unscrew it.'); else { s.openMeter(); s.setStatus('info', '💡 The meter is on. Tap the EMPTY socket.'); } } });
        const s = createString({
          layout: 'series', bin: { minileds: 0, mini: 0 },
          onEdit: (kind, i, st) => {
            if (kind === 'unscrew' && !unscrewed) { unscrewed = true; st.setStatus('warn', '🌑 ALL 10 went dark! One missing bulb opened the only loop. That\'s the classic series-string problem. Now tap 🔍 Multimeter and tap the empty socket.'); }
            if (kind === 'place' && unscrewed) st.setStatus('info', 'Leave the socket empty for now: we\'re hunting the gap with the meter!');
          },
          onMeter: (r, st) => {
            if (!unscrewed) { st.setStatus('info', 'First unscrew a bulb (tap it with the meter off).'); return; }
            if (r.empty && Math.abs(r.value) > 10) { help.finish(); st.setStatus('ok', `🔎 ${Math.abs(r.value).toFixed(1)} V across the gap! In a broken series loop, the whole push shows up across the break. That's how techs find the bad bulb fast.`); ctx.done(); }
            else { st.setStatus('info', `${Math.abs(r.value).toFixed(2)} V there. Try the empty socket.`); help.miss(); }
          },
        });
        (ctx.data.series || Array(10).fill('minileds')).forEach((p, i) => { s.sockets[i] = { part: p, burnt: false }; });
        area.appendChild(s.el);
        s.setPower(true, true);
        s.setStatus('info', 'Power is ON and all 10 glow. Tap any bulb to unscrew it.');
      },
    },
    {
      title: 'A parallel string',
      text: 'Now a <b>parallel</b> string: every bulb gets its own path and the <b>full 12 V</b>. Fill all 10 and POWER ON. Careful: pick bulbs made for 12 V!',
      run(area, ctx) {
        const help = ctx.help({ showMe: () => { s.selectTool('led12'); s.fillButton.classList.add('glowhint'); s.setStatus('info', '💡 Use the 12 V LED bulbs (or 12 V classic). Tap "Fill the rest", then POWER ON.'); } });
        const s = createString({
          layout: 'parallel', bin: { mini: 3, big12: 10, led12: 10 },
          onPower: (sim, st) => {
            if (!sim) return;
            if (sim.popped) { st.setStatus('warn', `💥 Pop! A 1.2 V mini bulb got the full 12 V in parallel: 10× its rating. Tap the burned bulb to toss it and use 12 V bulbs.`); help.miss(); ctx.data.popped = (ctx.data.popped || 0) + sim.popped; return; }
            const empty = st.sockets.filter(x => !x || x.burnt).length;
            if (empty) { st.setStatus('info', `✨ The bulbs that are in glow already, even with ${empty} empty socket${empty > 1 ? 's' : ''}! In parallel, a gap only affects its own branch. Fill them all.`); return; }
            if (st.sockets.every((x, i) => sim.el['s' + i]?.light >= 0.45)) { help.finish(); ctx.data.parallel = st.sockets.map(x => x.part); ctx.data.parallelCost = st.cost(); st.setStatus('ok', '🎉 All 10 glow at full brightness. Each bulb gets the whole 12 V on its own branch.'); ctx.done(); }
            else help.miss();
          },
        });
        area.appendChild(s.el);
      },
    },
    {
      title: 'The parallel test',
      text: 'Power is on. <b>Unscrew any bulb</b>. Do the others stay on this time?',
      run(area, ctx) {
        const help = ctx.help({ showMe: () => s.setStatus('info', '💡 Tap any glowing bulb once to unscrew it.') });
        const s = createString({
          layout: 'parallel', bin: {},
          onEdit: (kind, i, st) => {
            if (kind !== 'unscrew') return;
            const lit = st.sockets.filter((x, k) => x && st.sim?.el['s' + k]?.light >= 0.45).length;
            if (lit >= 8) { help.finish(); st.setStatus('ok', `💡 ${lit} bulbs still glowing! Parallel = separate paths, so one dead bulb only darkens itself. That's why newer light strings and your house are wired this way.`); ctx.done(); }
          },
        });
        (ctx.data.parallel || Array(10).fill('led12')).forEach((p, i) => { s.sockets[i] = { part: p, burnt: false }; });
        area.appendChild(s.el);
        s.setPower(true, true);
        s.setStatus('info', 'All 10 glow. Tap a bulb to unscrew it.');
      },
    },
  ],
  stars: d => {
    const allLed = (d.series || []).every(p => PARTS[p].isLed) && (d.parallel || []).every(p => PARTS[p].isLed) && d.series && d.parallel;
    const cost = (d.seriesCost || 0) + (d.parallelCost || 0);
    return { eff: !!allLed, effNote: allLed ? 'LED bulbs in both strings: same glow, a fraction of the power.' : 'Tip: LED bulbs use a fraction of the power of classic ones.', budget: !!d.parallel && cost <= 8.5, budgetNote: `Your strings cost ${money(cost)} (budget ${money(8.5)}).` };
  },
  realWorld: {
    uses: 'Holiday and patio string lights, LED strips, stage and event lighting, and the lights on store displays.',
    jobs: 'Holiday-light installers (a real seasonal business!), event lighting techs, sign makers and electricians.',
    safety: 'Unplug a light string before swapping bulbs, use outdoor-rated lights outside, and don\'t connect more strings end to end than the box says.',
  },
};

// ---------------- Build 3: Fix a broken lamp ----------------
const LAMP = [
  { part: 'adapter12', at: 'v:0:0', dir: -1, locked: true },
  { part: 'switch', at: 'h:0:0', locked: true },
  { part: 'wire', at: 'h:0:1', locked: true },
  { part: 'bulb12', at: 'v:0:2', locked: true },
  { part: 'wire', at: 'h:1:1', locked: true },
  { part: 'wire', at: 'h:1:0', locked: true },
];
const lamp = {
  n: 3, e: '🛋️', title: 'Fix a broken lamp', level: 4, budget: 2.25,
  pitch: 'Three lamps, three mystery problems. Use your multimeter to find the bad part before you replace it.',
  steps: [0, 1, 2].map(k => ({
    title: `Lamp ${k + 1} of 3`,
    text: k === 0 ? 'This 12 V desk lamp won\'t light. <b>Find the bad part with the multimeter</b>, then tap it and choose <b>🔧 Replace</b>. Tip: with POWER ON and the switch ON, the broken part gets <b>all 12 volts</b>.'
      : 'Another lamp that won\'t light. Same detective work: <b>measure first</b>, then replace only the bad part.',
    run(area, ctx) {
      if (!ctx.data.faults) {
        const wires = shuffle(['h:0:1', 'h:1:1', 'h:1:0']);
        ctx.data.faults = shuffle(['v:0:2', 'h:0:0', wires[0]]);
        ctx.data.readings = 0; ctx.data.spent = 0; ctx.data.wrong = 0;
      }
      const bad = ctx.data.faults[k];
      const what = bad === 'v:0:2' ? 'the bulb (dead filament)' : bad === 'h:0:0' ? 'the switch (broken inside)' : 'a wire (broken inside its insulation)';
      const help = ctx.help({ showMe: () => { b.highlight({ edge: bad }); b.setStatus('info', `💡 It's the glowing part: ${what}. Tap it and choose 🔧 Replace.`); } });
      let fixedIt = false;
      const b = createBench({
        cols: 3, rows: 2, repair: true, bin: {},
        preset: LAMP.map(p => ({ ...p, fault: p.at === bad ? 'open' : null })),
        onMeter: () => { ctx.data.readings++; },
        onReplace: (c, fixed, bb) => {
          ctx.data.spent += PARTS[c.part].cost;
          if (fixed) { fixedIt = true; bb.setStatus('ok', `🔧 New ${PARTS[c.part].short.toLowerCase()} in! Now POWER ON and switch it ON to test.`); }
          else { ctx.data.wrong++; help.miss(); bb.setStatus('warn', `💸 That ${PARTS[c.part].short.toLowerCase()} was fine. Swapping it cost ${money(PARTS[c.part].cost)}. Measure first!`); }
        },
        onPower: (sim, bb) => {
          if (!sim) return;
          const sw = bb.comps.find(c => c.type === 'switch');
          if (sim.maxLight >= 0.45 && fixedIt) { help.finish(); bb.setStatus('ok', `✅ Fixed! It was ${what}.`); ctx.done(); return; }
          if (!sw.closed) bb.setStatus('info', '😴 Power is on, but the lamp switch is OFF. Tap it to turn it ON.');
          else bb.setStatus('warn', '🌑 Still dark. Measure volts across each part: the one with all 12 V across it has the gap. (Or POWER OFF and use Ω: broken parts read OL.)');
        },
      });
      area.appendChild(b.el);
    },
  })),
  stars: d => ({
    eff: (d.readings ?? 99) <= 18, effNote: `You took ${d.readings ?? 0} meter readings for 3 lamps${(d.readings ?? 99) <= 18 ? '. Sharp detective work!' : '. Try to find each fault in about 6 readings.'}`,
    budget: (d.spent ?? 99) <= 2.25 + 1e-9, budgetNote: d.wrong ? `${d.wrong} good part${d.wrong > 1 ? 's' : ''} replaced by mistake: ${money(d.spent)} spent.` : `Only the broken parts replaced: ${money(d.spent ?? 0)}.`,
  }),
  realWorld: {
    uses: 'Finding the one broken part with a meter is how every appliance, car, phone and machine gets fixed.',
    jobs: 'Appliance repair techs, electronics repair shops, building maintenance techs and electricians troubleshoot like this every day.',
    safety: 'Always unplug a lamp or appliance before opening it. Never work on wall wiring or outlets: that\'s a job for a licensed electrician.',
  },
};

// ---------------- Coming next ----------------
const SOON = [
  [4, '🔌', 'Circuit board', 4], [5, '🍋', 'Build a battery', 2], [6, '📱', 'Phone repair shop', 5], [7, '🧲', 'Electromagnet', 9], [8, '⚙️', 'Motor & generator', 9],
  [9, '🌬️', 'Wind turbine', 12], [10, '🌊', 'Water wheel', 10], [11, '☀️', 'Solar panel', 11], [12, '🔋', 'Charge controller & battery bank', 13], [13, '🏕️', 'Off-grid cabin', 13],
  [14, '🧰', 'House circuit safety', 8], [15, '🏙️', 'Mini power grid tycoon', 15], [16, '🤖', 'AI data center', 16],
].map(([n, e, title, level]) => ({ n, e, title, level, soon: true }));

export const BUILDS = [flashlight, holiday, lamp, ...SOON];
export const buildByN = n => BUILDS.find(b => b.n === +n);
