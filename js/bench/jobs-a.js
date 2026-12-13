// Customer jobs 1-6: bench check-in, flashlight, wire splice, dome-light fade, doorbell, phone charging.
import { h } from '../core/ui.js';
import { benchSound } from '../core/fx.js';
import { CATALOG, usd } from './parts.js';
import { choice, order, readMatches } from './jobkit.js';
import { stripper, splicer } from './handtools.js';
import { fmtV, fmtAmps } from './meter.js';

const off = { enabled: false };
const ledsOn = (b, lo, hi) => b.placed.filter(p => CATALOG[p.cat].kind === 'led' && !p.s.burnt).map(p => b.last?.I[p.uid] || 0).find(I => I >= lo && I <= hi);
const tasks = (list) => {
  const el = h('ul.tasks', list.map(t => h('li', { 'data-task': t.k }, t.t)));
  const done = new Set();
  return { el, tick(k) { if (done.has(k)) return false; done.add(k); el.querySelector(`[data-task="${k}"]`)?.classList.add('done'); benchSound('beep'); return true; }, has: k => done.has(k), get n() { return done.size; } };
};

// ---------------------------------------------------------------- 1
const checkin = {
  id: 'checkin', n: 1, level: 1, title: 'Bench check-in', who: 'Dana, shop owner', where: 'Your bench',
  note: 'Before I hand you customer work, show me the basics: read a battery, read a resistor\'s color bands, light an LED without cooking it, and measure its current the right way.',
  quote: 20, budget: 3, minutes: 20, bring: 'Multimeter, parts drawer',
  parts: [['330 Ω resistor', 0.1], ['1 kΩ resistor', 0.1], ['Red LED 5 mm', 0.15], ['Jumper wire', 0.05]],
  steps: [
    {
      title: 'Read the battery', text: 'Set the meter to <b>V⎓</b> (DC volts). Tap <b>Red probe</b>, then the <b>+</b> rail; tap <b>Black probe</b>, then the <b>−</b> rail.',
      hint: 'Red probe on any hole of the red + rail on the left, black probe on the blue − rail. The dial must point at V⎓.',
      run(area, ctx) {
        const { el } = ctx.bench({ rows: 10, preset: [{ cat: 'v9', slot: 0, a: 'L+:2', b: 'L-:2', s: {} }] });
        area.append(el);
        ctx.on({ onRead(r, b) {
          if (readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-' }, b)) {
            if (r.value < 0) { b.setStatus(`${fmtV(r.value)}: the minus sign means the probes are swapped. Red goes on +.`, 'warn'); return; }
            if (ctx.cur.nextShown) return;
            b.setStatus(`<b>${fmtV(r.value)}.</b> A fresh 9 V alkaline reads about 9.4–9.6 V with nothing connected. Under load it sags a bit because of its internal resistance (about 2–3 Ω).`, 'ok');
            ctx.done();
          }
        } });
      },
    },
    {
      title: 'Read the color bands', text: 'Which of these is a <b>330 Ω</b> resistor? Read the bands from the end that has them bunched up: digit, digit, number of zeros, tolerance.',
      ppe: false,
      run(area, ctx) {
        choice(area, ctx, { q: 'Pick the 330 Ω resistor:', options: [
          { t: 'orange, orange, brown, gold', ok: true, why: 'Orange = 3, orange = 3, brown = ×10 (one zero): 33 × 10 = 330 Ω. Gold = ±5%.' },
          { t: 'orange, orange, black, gold', why: 'Black = ×1, so that\'s 33 Ω.', min: 1 },
          { t: 'orange, orange, red, gold', why: 'Red = ×100, so that\'s 3,300 Ω (3.3 kΩ).', min: 1 },
          { t: 'red, red, brown, gold', why: 'Red red brown = 220 Ω.', min: 1 },
        ] });
      },
    },
    {
      title: 'Light the LED safely', text: 'Build: + rail → resistor → LED (long leg toward +) → − rail. An LED needs a resistor to limit current. Aim for 5–25 mA (red LEDs are rated 20 mA, 30 mA max). Then tap <b>Power</b>.',
      hint: 'Resistor 330 Ω: tap it, then the + rail at row 4, then hole a4. Red LED: tap c4 (long leg), then c6. Jumper wire: a6 to the − rail at row 6. Then tap Power. Current = (9.4 − 2.0) / 330 ≈ 22 mA.',
      skip(ctx) { ctx.data.skipped3 = true; },
      run(area, ctx) {
        const { el, bench } = ctx.bench({ rows: 10, preset: [{ cat: 'v9', slot: 0, a: 'L+:2', b: 'L-:2', s: { ...off } }], drawer: ['r100', 'r330', 'r1000', 'ledred', 'wire'], hint: 'Tap a part in the drawer, then two holes. The battery is off: tap Power when your circuit is ready.' });
        area.append(el);
        let ok = 0;
        ctx.on({ onTick(b, dt) {
          const I = ledsOn(b, 0.005, 0.025);
          if (I && b.poweredSources()) { ok += dt; if (ok > 0.6 && !ctx.cur.nextShown) { b.setStatus(`<b>Lit, about ${fmtAmps(I)}.</b> Ohm's law: the resistor drops the extra volts so the LED gets a safe current. Now measure that current.`, 'ok'); ctx.done(); } }
          else ok = 0;
        }, onEvent(ev) { if (ev.kind === 'burn') bench.setStatus('The LED burned out: too much current. Without enough resistance, an LED pulls far more than 30 mA. Pull it out, use a bigger resistor, and try a new LED.', 'bad'); } });
      },
    },
    {
      title: 'Measure the current (in series)', reuse: true,
      text: 'Current must flow <b>through</b> the meter. Power off, pull out the jumper wire to the − rail, and bridge the gap with the probes: red where the wire was in the LED row, black on the − rail. Dial to <b>mA⎓</b>, red lead in <b>VΩmA</b>. Power on and read.',
      hint: 'Tap Power (off). Tap the jumper wire, Pull it out. Red probe on the hole the wire left (row 6), black probe on the − rail. Dial: mA⎓. Tap Power. Never put the meter on mA straight across the battery: that blows its fuse.',
      skip(ctx) {},
      run(area, ctx) {
        const prev = ctx.reuse();
        if (!prev) { area.append(h('p', 'The bench was reset. Ask the senior tech to finish this step.')); return; }
        area.append(prev.el);
        prev.bench.setStatus('Power off, break the circuit, put the meter in the gap.');
        ctx.on({ onTick: null, onRead(r, b) {
          if (r.ok && r.mode === 'ma' && r.value > 0.004 && r.value < 0.03 && !ctx.cur.nextShown) {
            b.setStatus(`<b>${fmtAmps(r.value)} through the LED.</b> In series, the same current flows through every part, so this is also the resistor's current. Check-in passed.`, 'ok');
            ctx.verify(); ctx.done();
          }
        } });
      },
    },
  ],
  pro: 'A pro reads resistors with the meter as well as by color (bands fade and brown-vs-red is easy to misread), picks the LED resistor with R = (V<sub>supply</sub> − V<sub>LED</sub>) / I and rounds <b>up</b> to the next standard value, and never switches the meter to amps without first moving a lead into series. Many pros keep a second meter for current so the first one never has its leads in the amps jack by accident.',
  rw: ['LED forward voltage here is a fixed 1.8 V plus a small resistance. Real LEDs follow an exponential curve; at 5–25 mA the difference is a few percent.', 'A 9 V battery\'s internal resistance (about 2 Ω new, much more when used up) is why its voltage sags under load.'],
};

// ---------------------------------------------------------------- 2
const flashlight = {
  id: 'flashlight', n: 2, level: 2, title: 'Flickering flashlight', who: 'Ray, retired, lives next door', where: 'Walk-in',
  note: '"It flickers and dies unless I smack it. I already put brand new batteries in, so it\'s not that. Can you fix it or do I buy a new one?"',
  quote: 15, budget: 4, minutes: 25, bring: 'Multimeter, contact cleaner, fiberglass pen',
  parts: [['Contact cleaner (DeoxIT D5), per job', 0.5], ['Replacement spring', 1.5], ['2×AA alkaline', 3]],
  steps: [
    {
      title: 'Measure it working', text: 'The flashlight is laid out on the bench: batteries → switch → bulb → spring contact → back to the batteries. Turn it on (tap the battery pack, Switch ON). Measure the batteries <b>under load</b>, then the voltage <b>across the spring contact</b>. A good contact should drop almost nothing.',
      hint: 'V⎓. Red on the + rail, black on the − rail: that\'s the batteries. Then red on hole a6 (the bulb side of the spring), black on the − rail: that\'s across the spring.',
      run(area, ctx) {
        ctx.needOnAction(['glasses'], 'while opening a flashlight that may have leaked battery acid');
        const { el } = ctx.bench({ rows: 8, preset: [
          { cat: 'aa2', slot: 0, a: 'L+:2', b: 'L-:2', s: { ...off } },
          { cat: 'slide', a: 'L+:3', b: 'a3', on: true },
          { cat: 'bulb', a: 'c3', b: 'c6' },
          { cat: 'spring', a: 'a6', b: 'L-:6', s: { R: 2.5 } },
        ] });
        area.append(el);
        const T = tasks([{ k: 'bat', t: 'Battery voltage under load' }, { k: 'spring', t: 'Voltage across the spring contact' }]);
        area.append(T.el);
        let t = 0;
        ctx.on({ onTick(b, dt) { // corroded contact: resistance jumps around, sometimes opens
          t += dt; const sp = b.placed.find(p => p.cat === 'spring'); if (!sp) return;
          if (t > 0.15) { t = 0; const r = Math.random(); sp.s.open = r < 0.12; sp.s.R = 0.8 + Math.random() * 4; }
        }, onRead(r, b) {
          if (!b.poweredSources()) return;
          if (readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-', test: v => v > 2.4 }, b) && T.tick('bat')) b.setStatus(`Batteries: <b>${fmtV(r.value)}</b> under load. Two fresh AAs: about 3.0–3.2 V resting, a bit less under load. They're fine.`, 'ok');
          if (readMatches(r, { mode: 'vdc', a: '6L', b: 'L-', test: v => Math.abs(v) > 0.3 }, b) && T.tick('spring')) b.setStatus(`Across the spring: <b>${fmtV(Math.abs(r.value))}</b>, jumping around. A clean contact drops a few millivolts. This one is eating the voltage the bulb should get.`, 'bad');
          if (T.n === 2 && !ctx.cur.nextShown) ctx.done();
        } });
      },
    },
    {
      title: 'Diagnose', text: 'What\'s wrong?', ppe: false,
      run(area, ctx) {
        choice(area, ctx, { q: 'The batteries read about 2.9 V under load. The spring contact drops 0.5–1.5 V and it changes when you tap it. What\'s wrong?', options: [
          { t: 'The spring contact is corroded: a bad connection', ok: true, why: 'A voltage drop across something that should be a plain conductor means resistance where there shouldn\'t be any. Old alkaline cells leak potassium hydroxide, which corrodes springs into that white-green crust.' },
          { t: 'The batteries are weak', why: 'They read 2.9 V under load: fine. New batteries would waste the customer\'s money.', min: 2, usd: 3, part: 'batteries you didn\'t need' },
          { t: 'The bulb is failing', why: 'A failing filament opens completely. The bulb gets whatever voltage is left after the bad contact.', min: 2 },
          { t: 'The switch is bad', why: 'A bad switch shows voltage across the switch. You measured it across the spring.', min: 2 },
        ] });
      },
    },
    {
      title: 'Clean the contact', text: 'Put the repair steps in order.',
      run(area, ctx) {
        order(area, ctx, { q: 'In what order?', items: [
          { t: 'Switch off and take the batteries out', why: 'Never clean contacts with power in. Check the cells for leaks: white crust = potassium hydroxide, it burns skin.', hint: 'Power comes out first.' },
          { t: 'Scrub the spring and the end cap contact with a fiberglass pen or a cotton swab with isopropyl alcohol', why: 'Takes the corrosion off without stripping the nickel plating.', hint: 'Clean before you treat.' },
          { t: 'A small drop of contact cleaner (DeoxIT D5) on the spring', why: 'Displaces moisture and protects the metal.', hint: 'Protect after cleaning.' },
          { t: 'Batteries back in, + toward the bulb, and test', why: 'Then measure again to prove it.', hint: 'Last: reassemble.' },
        ], onDone() { ctx.spend(0.5, 'contact cleaner'); ctx.labor(5, 'cleaning'); ctx.done(); } });
      },
    },
    {
      title: 'Prove it\'s fixed', text: 'Switch it on and measure across the spring again. A good contact should drop less than about 50 mV.',
      hint: 'V⎓, red on a6, black on the − rail, power on.',
      run(area, ctx) {
        const { el } = ctx.bench({ rows: 8, preset: [
          { cat: 'aa2', slot: 0, a: 'L+:2', b: 'L-:2', s: { ...off } },
          { cat: 'slide', a: 'L+:3', b: 'a3', on: true },
          { cat: 'bulb', a: 'c3', b: 'c6' },
          { cat: 'spring', a: 'a6', b: 'L-:6', s: { R: 0.01 } },
        ] });
        area.append(el);
        ctx.on({ onRead(r, b) {
          if (b.poweredSources() && readMatches(r, { mode: 'vdc', a: '6L', b: 'L-', test: v => Math.abs(v) < 0.05 }, b) && !ctx.cur.nextShown) {
            b.setStatus(`<b>${fmtV(Math.abs(r.value))}</b> across the spring and the bulb is at full brightness. Fixed, and you proved it with a number.`, 'ok'); ctx.verify(); ctx.done();
          }
        } });
      },
    },
  ],
  pro: 'Measure before you buy: the "voltage drop test" (meter across a switch, contact or wire while it carries current) finds bad connections that an ohms test with power off can miss. Then clean, don\'t file: a metal file removes the plating and it rusts faster. If the spring is pitted through, replace it. Tell the customer to take alkaline batteries out of things stored for months; that\'s where the leaks come from.',
  rw: ['The bad contact is modeled as a resistance that jumps between about 0.8 and 5 Ω and sometimes opens. Real corrosion behaves the same way: it changes with pressure and vibration, which is why smacking it "works".', 'A PR2 krypton bulb draws about 0.7 A at 2.4 V. Most flashlights today use an LED and a small driver chip, but the contact problem is exactly the same.'],
};

// ---------------------------------------------------------------- 3
const splice = {
  id: 'splice', n: 3, level: 4, title: 'Garden light cable splice', who: 'Maria, homeowner', where: 'Backyard',
  note: '"The mower cut the cable to our garden path lights. Half of them are dark now. It\'s the thin black cable that comes out of the little box on the garage wall."',
  quote: 85, budget: 3, minutes: 35, bring: 'Strippers, soldering iron, heat shrink, multimeter',
  parts: [['Heat shrink tube, per piece', 0.12], ['Solder, per joint', 0.1], ['16/2 landscape cable, 1 ft', 0.3]],
  steps: [
    {
      title: 'Make it safe', text: 'The low-voltage cable runs from a transformer plugged into a 120 V outlet on the garage wall.', ppe: false,
      run(area, ctx) {
        choice(area, ctx, { q: 'First move?', options: [
          { t: 'Unplug the transformer and set its timer to off', ok: true, why: 'Low voltage is not "no risk": the cut ends can short, arc and melt, and the transformer\'s other side is 120 V. Unplugging takes ten seconds.' },
          { t: 'It\'s only 12 V, splice it live', why: 'Two bare ends touching make a dead short that can pull 20+ amps from a big landscape transformer: sparks, melted insulation, a tripped breaker.', min: 1 },
          { t: 'Wait until daytime so the timer has them off', why: 'Timers and photocells switch back on. Remove the power yourself.', min: 1 },
        ], onRight() { ctx.labor(2, 'unplugging'); ctx.done(); } });
      },
    },
    {
      title: 'Strip the wire', text: 'Cut off the mangled ends first. The cable is <b>16 AWG</b>. For an inline splice you want about <b>½ inch</b> (10–13 mm) of bare copper.',
      hint: 'Use the 16 notch. Slide the length to 11–12 mm. A smaller number notch cuts the copper.',
      run(area, ctx) {
        const t = stripper({ awg: 16, color: 'black', target: [10, 13], labor: (m) => ctx.labor(m), onTry: k => { if (k === 'nicked') ctx.labor(1, 'cutting back nicked wire'); }, onDone: r => { ctx.data.strip = r; ctx.done(); } });
        area.append(t.el);
      },
    },
    {
      title: 'Solder and seal the splice', text: 'Do it in the right order. Two things beginners forget: the heat shrink goes on <b>before</b> soldering, and you heat the <b>joint</b>, not the solder.',
      hint: 'Pick 1/8" tube (fits over the 2.7 mm joint, shrinks to 1.6 mm, smaller than the 2.4 mm insulation). Slide it on, twist, iron at 340 °C, hold heat about 3 seconds, feed solder, then hold the heat gun until 100%.',
      skip(ctx) { ctx.data.joint = { quality: 'good', sleeve: true, fit: 'tight', R: 0.002 }; },
      run(area, ctx) {
        const box = h('div');
        area.append(box);
        const start = () => {
          const t = splicer({ awg: 16, labor: m => ctx.labor(m), ppe: () => ctx.J.ppe,
            onTry: k => { if (k === 'no-glasses') ctx.violate('ppe-glasses', 'Soldered without safety glasses. Flux can spit, and clipped wire ends fly.'); },
            onDone: r => {
              ctx.data.joint = r;
              if (!r.sleeve || r.quality === 'cold') {
                box.append(h('div.selrow', { style: { marginTop: '8px' } },
                  r.quality === 'cold' && r.sleeve ? h('button.bbtn', { 'data-act': 'reflow', onclick: () => { ctx.labor(2, 'reflowing'); r.quality = 'good'; r.R = 0.002; box.querySelector('.selrow').remove(); box.append(h('div.toolmsg.ok', 'Reflowed with a touch of fresh flux: it flowed in and turned shiny. Now shrink the tube.')); } }, 'Reflow it with fresh flux (+2 min)') : null,
                  h('button.bbtn', { 'data-act': 'redo', onclick: () => { ctx.labor(5, 'cutting out and redoing the splice'); ctx.spend(0.3, 'extra cable'); start(); } }, 'Cut it out and start over (+5 min)')));
                return;
              }
              if (r.fit) ctx.done();
            } });
          box.replaceChildren(t.el);
        };
        start();
        ctx.on({});
        // the shrink result comes in a second call
        const stepNow = ctx.cur;
        const iv = setInterval(() => { const j = ctx.data.joint; if (!box.isConnected || ctx.cur !== stepNow) { clearInterval(iv); return; } if (j && j.fit && j.quality !== 'cold' && j.sleeve) { clearInterval(iv); ctx.done(); } }, 300);
      },
    },
    {
      title: 'Test before you bury it', text: 'The splice and one path light are on the bench, with the bench supply standing in for the transformer. 1) Power off: continuity across the splice should beep. 2) Power on: the light should get close to the full 12 V.',
      hint: 'Dial to ·))) (continuity). Red probe on hole e5 and black on e9 (one on each side of the splice) with the supply off. Then tap Power, dial to V⎓, red probe on hole e12 (the + side of the light) and black on the − rail.',
      run(area, ctx) {
        const j = ctx.data.joint || { quality: 'good', R: 0.002, sleeve: true };
        const { el } = ctx.bench({ rows: 14, preset: [
          { cat: 'psu', slot: 0, a: 'L+:3', b: 'L-:3', Vset: 12, Ilim: 1, s: { on: false } },
          { cat: 'wire', a: 'L+:5', b: 'a5', color: 'black' },
          { cat: 'joint', a: 'c5', b: 'c9', s: { R: j.R, quality: j.quality, sleeve: j.sleeve } },
          { cat: 'wire', a: 'a9', b: 'a12', color: 'black' },
          { cat: 'lamp12', a: 'c12', b: 'c15' },
          { cat: 'wire', a: 'a15', b: 'L-:15', color: 'black' },
        ] });
        area.append(el);
        const T = tasks([{ k: 'beep', t: 'Continuity across the splice (power off)' }, { k: 'v', t: 'Voltage at the light (power on)' }]);
        area.append(T.el);
        ctx.on({ onRead(r, b) {
          if (r.mode === 'cont' && !b.poweredSources() && readMatches(r, { mode: 'cont', a: '5L', b: '9L' }, b) && r.beep && T.tick('beep')) b.setStatus(`Beep: <b>${r.text} Ω</b> across the splice. ${j.quality === 'good' ? 'A good joint is a few milliohms (the meter leads add a little).' : 'It beeps, but continuity only proves "less than about 50 Ω".'}`, 'ok');
          if (b.poweredSources() && readMatches(r, { mode: 'vdc', a: '12L', b: 'L-', test: v => v > 11 }, b) && T.tick('v')) b.setStatus(`<b>${fmtV(r.value)}</b> at the light. ${r.value > 11.8 ? 'Almost nothing lost in the splice.' : 'Some voltage is lost in the joint.'}`, 'ok');
          if (T.n === 2 && !ctx.cur.nextShown) { ctx.verify(); ctx.done(); }
        } });
      },
    },
  ],
  pro: 'Outdoors, a pro uses adhesive-lined (dual-wall) heat shrink or gel-filled direct-burial connectors, offsets the two splices so the cable stays thin, and tests before burying. Many landscape pros skip solder entirely and use rated waterproof connectors: faster, and just as reliable when crimped right. Solder joints in wire that flexes can crack where the solder stops, so the heat shrink also acts as strain relief.',
  rw: ['Landscape transformers put out 12–15 V <b>AC</b>. The bench supply here gives 12 V DC; a bulb works the same on both at the same RMS voltage.', 'The joint temperature model is simple: it warms toward the iron temperature with a time constant that grows with wire size. 63/37 solder melts at 183 °C, lead-free SAC305 at 217–220 °C.'],
};

// ---------------------------------------------------------------- 4
const domefade = {
  id: 'domefade', n: 4, level: 4, title: 'Dome light that fades out', who: 'Tyler, 2009 pickup owner', where: 'Driveway',
  note: '"New cars fade the dome light out slowly when you close the door. Mine just snaps off. Can you add a fade to my LED dome light? I want at least two seconds."',
  quote: 45, budget: 4, minutes: 30, bring: 'Parts drawer, multimeter',
  parts: [['Electrolytic capacitors', 0.45], ['Resistors', 0.1], ['White LED', 0.15]],
  steps: [
    {
      title: 'Design the fade', text: 'The car battery (12.6 V) powers the light through the door switch (the push button: pressed = door open). Add a capacitor so the light keeps glowing for at least <b>2 seconds</b> after the door closes. Keep the LED at or under 25 mA.',
      hint: 'Door switch: + rail row 3 to hole b3. Capacitor 1000 µF 16 V: + leg c3, − leg c5, then a wire a5 → − rail. Resistor 1 kΩ: d3 to d8. White LED: c8 (long leg) to c10, wire a10 → − rail. Power on, hold the button 2 s, let go. The fade time is about R × C × ln(I start / I end) ≈ 1 kΩ × 1000 µF × 3 = 3 s.',
      run(area, ctx) {
        ctx.needOnAction(['glasses'], 'around a car battery and electrolytic capacitors');
        const { el } = ctx.bench({ rows: 12, preset: [{ cat: 'car12', slot: 0, a: 'L+:2', b: 'L-:2', s: { ...off } }], drawer: ['button', 'c470', 'c1000', 'c1000l', 'r220', 'r470', 'r1000', 'ledwhite', 'wire'], hint: 'Build it with the power off, then tap Power. Hold the button (door open) for 2 seconds, then let go.' });
        area.append(el);
        let held = 0, fade = null, best = 0, verifiedV = false;
        const T = tasks([{ k: 'cap', t: 'Measure the capacitor voltage with the door open' }, { k: 'fade', t: 'Fade lasts 2 s or more' }]);
        area.append(T.el);
        ctx.on({
          onTick(b, dt) {
            const btn = b.placed.find(p => p.cat === 'button');
            const I = Math.max(0, ...b.placed.filter(p => CATALOG[p.cat].kind === 'led' && !p.s.burnt).map(p => b.last?.I[p.uid] || 0));
            if (btn?.s.down) { held += dt; fade = null; return; }
            if (held > 0.5 && fade == null && I > 0.0005) fade = 0;
            if (fade != null) {
              if (I > 0.0005) fade += dt;
              else { best = Math.max(best, fade); b.setStatus(fade >= 2 ? `<b>Faded out in ${fade.toFixed(1)} s.</b> When the switch opens, the capacitor's stored charge keeps pushing current through the resistor and LED, falling off exponentially.` : `Faded in ${fade.toFixed(1)} s. Too fast: a bigger capacitor or a bigger resistor makes the time constant (R × C) longer.`, fade >= 2 ? 'ok' : 'warn'); if (fade >= 2) T.tick('fade'); fade = null; held = 0; }
            }
            if (T.n === 2 && !ctx.cur.nextShown) { ctx.verify(); ctx.done(); }
          },
          onRead(r, b) {
            const cap = b.placed.find(p => CATALOG[p.cat].kind === 'cap' && !p.s.vented);
            if (!cap || !r.ok || r.mode !== 'vdc') return;
            const na = b.netAt(cap.a), nb = b.netAt(cap.b);
            if (readMatches(r, { mode: 'vdc', a: na, b: nb, test: v => Math.abs(v) > 10 }, b) && T.tick('cap')) b.setStatus(`The capacitor is charged to <b>${fmtV(Math.abs(r.value))}</b>, the full battery voltage. That stored charge (Q = C × V) is what runs the fade.`, 'ok');
          },
          onEvent(ev, p, b) {
            if (ev.kind === 'pop') { b.setStatus(CATALOG[p.cat].Vmax < 12 ? 'Pop. A 6.3 V capacitor on a 12.6 V car battery vents: always use a voltage rating well above the circuit (16 V or 25 V here).' : 'Pop. The capacitor was in backwards: the stripe (−) must go to the − side. Reversed electrolytics heat up and vent.', 'bad'); }
            if (ev.kind === 'burn') b.setStatus('The LED burned out: 220 Ω on 12.6 V lets about 45 mA through. Use 470 Ω or more.', 'bad');
          },
        });
      },
    },
  ],
  pro: 'Real fade modules use a transistor (or a MOSFET) so the capacitor only drives the transistor\'s base and the fade can be long with a small cap; the one-capacitor trick here is the "hello world" version. A pro picks a 25 V capacitor on a 12 V car system, because a running car sits at 13.8–14.4 V and load dumps can spike higher, and adds a diode so the capacitor can\'t back-feed the door circuit. Always discharge big capacitors through a resistor before pulling them.',
  rw: ['The LED is treated as on above about 0.5 mA. Your eye can see a white LED at well under 1 mA in a dark cab, so the real fade looks even longer.', 'Car battery: 12.6 V at rest, 13.8–14.4 V with the engine running.'],
};

// ---------------------------------------------------------------- 5
const doorbell = {
  id: 'doorbell', n: 5, level: 5, title: 'Dead doorbell', who: 'The Nguyens', where: 'Front porch',
  note: '"The doorbell stopped working. Delivery drivers keep missing us. We already checked the breaker."',
  quote: 95, budget: 12, minutes: 40, bring: 'Multimeter, screwdriver, new button',
  parts: [['Doorbell button (lighted)', 8], ['Doorbell transformer 16 V 10 VA', 20], ['Wired chime', 30]],
  steps: [
    {
      title: 'Find the dead part', text: 'The doorbell circuit is on the bench: transformer → button → chime → back. Doorbells run on low-voltage <b>AC</b>. 1) Check the transformer\'s output. 2) Check the button: hold it down while you measure across it.',
      hint: 'Dial to V~ (AC). Red on the + rail, black on the − rail = transformer. Then red on the + rail and black on hole c3 = across the button. Hold the button down while you read. V⎓ on AC reads about zero: a classic trap.',
      run(area, ctx) {
        const { el } = ctx.bench({ rows: 8, preset: [
          { cat: 'xfmr', slot: 0, a: 'L+:2', b: 'L-:2' },
          { cat: 'button', a: 'L+:3', b: 'b3', fault: 'open' },
          { cat: 'chime', slot: 2, a: 'd3', b: 'L-:4' },
        ] });
        area.append(el);
        const T = tasks([{ k: 'xf', t: 'Transformer output (AC)' }, { k: 'btn', t: 'Across the button while pressed' }]);
        area.append(T.el);
        ringer(ctx);
        let dcWarn = false;
        ctx.on({ onRead(r, b) {
          if (r.mode === 'vdc' && readMatches(r, { mode: 'vdc', a: 'L+', b: 'L-' }, b) && !dcWarn) { dcWarn = true; b.setStatus('<b>0.00 V DC.</b> That doesn\'t mean dead: doorbell transformers make AC, and the DC setting averages AC to about zero. Switch to V~.', 'warn'); }
          if (readMatches(r, { mode: 'vac', a: 'L+', b: 'L-', test: v => v > 14 }, b) && T.tick('xf')) b.setStatus(`<b>${fmtV(r.value)} AC.</b> A 16 V transformer reads 17–19 V with no load. It's alive.`, 'ok');
          const btn = b.placed.find(p => p.cat === 'button');
          if (btn?.s.down && readMatches(r, { mode: 'vac', a: 'L+', b: '3L', test: v => v > 10 }, b) && T.tick('btn')) b.setStatus(`<b>${fmtV(r.value)} AC across the button while pressed.</b> A closed switch should read almost 0 V. Full voltage across a "closed" switch means it isn't closing.`, 'bad');
          if (T.n === 2 && !ctx.cur.nextShown) ctx.done();
        } });
      },
    },
    {
      title: 'Diagnose', text: 'What do you replace?', ppe: false,
      run(area, ctx) {
        choice(area, ctx, { q: 'The transformer puts out 18 V AC. Across the button, still 18 V while it\'s pressed. The chime never rings.', options: [
          { t: 'The button', ok: true, why: 'Pressed, it should short its two wires together (0 V across it). It doesn\'t: the contacts inside are corroded or broken. Outdoor buttons fail more than anything else in a doorbell.' },
          { t: 'The transformer', why: 'It reads 18 V AC: it\'s fine.', min: 3, usd: 20, part: 'a transformer you didn\'t need' },
          { t: 'The chime', why: 'The chime never got voltage, because the button never closed. You can\'t judge it yet.', min: 3, usd: 30, part: 'a chime you didn\'t need' },
        ], onRight() { ctx.spend(8, 'doorbell button'); ctx.done(); } });
      },
    },
    {
      title: 'Swap the button', text: 'Put the steps in order.',
      run(area, ctx) {
        order(area, ctx, { q: 'Replacing a doorbell button:', items: [
          { t: 'Unscrew the old button from the wall', hint: 'Get to the wires first.' },
          { t: 'Undo the two wires and tape them to the wall so they can\'t fall back into the hole', why: 'Losing them inside the wall turns a 10-minute job into an afternoon.', hint: 'Secure the wires before anything else.' },
          { t: 'Wrap each wire clockwise under a screw on the new button and tighten', why: 'Clockwise, so tightening the screw pulls the loop in instead of pushing it out. Button wires have no polarity on AC.', hint: 'Connect the new one.' },
          { t: 'Mount the button and test it', hint: 'Last step.' },
        ], onDone() { ctx.labor(10, 'replacing the button'); ctx.done(); } });
      },
    },
    {
      title: 'Test it', text: 'New button installed. Press it and prove it: the chime should ring, and the voltage across the pressed button should drop to almost zero (all the voltage now goes to the chime).',
      hint: 'V~, red on the + rail, black on hole c3. Hold the button while you read.',
      run(area, ctx) {
        const { el } = ctx.bench({ rows: 8, preset: [
          { cat: 'xfmr', slot: 0, a: 'L+:2', b: 'L-:2' },
          { cat: 'button', a: 'L+:3', b: 'b3' },
          { cat: 'chime', slot: 2, a: 'd3', b: 'L-:4' },
        ] });
        area.append(el);
        ringer(ctx);
        ctx.on({ onRead(r, b) {
          const btn = b.placed.find(p => p.cat === 'button');
          if (btn?.s.down && readMatches(r, { mode: 'vac', a: 'L+', b: '3L', test: v => v < 1 }, b) && !ctx.cur.nextShown) { b.setStatus(`<b>${fmtV(r.value)} AC</b> across the pressed button, and the chime rings. Fixed and proven.`, 'ok'); ctx.verify(); ctx.done(); }
        } });
      },
    },
  ],
  pro: 'Check the cheap, likely things in order: transformer output (V~), then a jumper across the button terminals (if the chime rings, the button is bad), then voltage at the chime. Doorbell transformers are Class 2 (limited power), but the 120 V side lives in a junction box or the panel: that part is for a licensed electrician in most US towns. Smart video doorbells usually need a 16–24 V, 30 VA transformer; a weak 10 VA one makes them reboot.',
  rw: ['AC readings here are RMS values from an AC solve of the circuit. A real meter on V⎓ shows a small jittery number on AC, not exactly zero.', 'The chime is modeled as a 10 Ω load (about 1.6 A at 16 V while it rings). Real chime solenoids are 1–2 A.'],
};
function ringer(ctx) {
  let was = false;
  ctx.on({ onTick(b) {
    const ch = b.placed.find(p => p.cat === 'chime'); if (!ch || !b.sim) return;
    const ac = b.sim.solve(0.02, { ac: true });
    const ring = Math.abs(ac.I[ch.uid] || 0) > 0.8;
    if (ring && !was) benchSound('ding');
    if (ring !== !!ch.s.ring) { ch.s.ring = ring; b.render(true); }
    was = ring;
  } });
}

// ---------------------------------------------------------------- 6
const USB = {
  cable: { cust: [5.08, 0], good: [5.02, 1.62], port: 'Clean. Bright contacts, no lint.' },
  port: { cust: [5.07, 0.02], good: [5.06, 0.03], port: 'Packed with pocket lint. The plug can\'t seat all the way.' },
  battery: { cust: [5.04, 0.08], good: [5.04, 0.09], port: 'Clean.' },
};
const phone = {
  id: 'phone', n: 6, level: 5, title: 'Phone won\'t charge', who: 'Jess, college student', where: 'Repair counter',
  note: '"My phone won\'t charge. It\'s at 3% and I have an exam tomorrow. Please don\'t tell me I need a new phone."',
  quote: 60, budget: 40, minutes: 45, bring: 'USB power meter, ESD mat and strap, heat pad, plastic picks',
  parts: [['USB-C cable, certified 3 A', 12], ['Replacement battery', 25], ['Battery adhesive strips', 3]],
  steps: [
    {
      title: 'Test before you open anything', text: 'Plug the phone into the shop charger through a <b>USB power meter</b> (an inline meter that shows the volts and amps going into the phone). Try the customer\'s cable, then a known-good cable, and look into the port.',
      hint: 'Run all three tests and compare. 5 V with almost 0 A means nothing is accepting charge. Charging pulls 1–3 A.',
      run(area, ctx) {
        ctx.data.variant ||= ['cable', 'port', 'battery'][Math.floor(ctx.rng() * 3)];
        const V = USB[ctx.data.variant];
        const lcd = h('div.usbm', h('div.usbv', '-.-- V'), h('div.usba', '-.--- A'), h('div.usbl', 'USB-C POWER METER'));
        const seen = new Set();
        const show = (k, label) => { if (!seen.size) ctx.need(['esd'], 'while handling a customer\'s phone at the bench'); ctx.labor(2, 'testing'); seen.add(k); benchSound('click');
          if (k === 'look') { lcd.querySelector('.usbl').textContent = 'PORT INSPECTION'; note.innerHTML = `<b>Flashlight in the port:</b> ${V.port}`; }
          else { const [v, a] = V[k]; lcd.querySelector('.usbv').textContent = v.toFixed(2) + ' V'; lcd.querySelector('.usba').textContent = a.toFixed(3) + ' A'; lcd.querySelector('.usbl').textContent = label; note.innerHTML = a > 1 ? `<b>${a.toFixed(2)} A: it's charging.</b>` : `<b>${a.toFixed(2)} A:</b> 5 V is there, but almost no current flows into the phone.`; }
          if (seen.size === 3 && !ctx.cur.nextShown) ctx.done();
        };
        const note = h('div.toolmsg', 'Run the three tests.');
        area.append(h('div.tool', lcd, h('div.selrow', h('button.bbtn', { 'data-test': 'cust', onclick: () => show('cust', 'CUSTOMER CABLE') }, 'Customer\'s cable'), h('button.bbtn', { 'data-test': 'good', onclick: () => show('good', 'SHOP CABLE') }, 'Known-good cable'), h('button.bbtn', { 'data-test': 'look', onclick: () => show('look') }, 'Look in the port')), note));
      },
    },
    {
      title: 'Diagnose', text: 'What\'s wrong with it?', ppe: false,
      run(area, ctx) {
        const v = ctx.data.variant;
        choice(area, ctx, { q: 'From your tests, what\'s the problem?', shuffle: false, options: [
          { t: 'The customer\'s cable', ok: v === 'cable', why: v === 'cable' ? 'Their cable: 0 A. Your cable: 1.6 A. Cables break inside at the plug where they bend.' : 'Your known-good cable didn\'t charge it either, so the cable isn\'t the (only) problem.', min: 3 },
          { t: 'Lint in the charging port', ok: v === 'port', why: v === 'port' ? 'Both cables fail, and the port is packed. Lint gets pressed into a felt pad at the back until the plug can\'t reach the contacts.' : 'The port looked clean.', min: 3 },
          { t: 'The battery', ok: v === 'battery', why: v === 'battery' ? 'Good cable, clean port, and it still only sips 0.08 A and won\'t wake up. Time to open it and test the battery.' : 'Rule out the cheap things first: your tests already point somewhere else.', min: 5 },
        ], onRight() { ctx.done(); } });
      },
    },
    {
      title: 'Fix it', text: 'Do the repair the way a pro would.',
      run(area, ctx) {
        const v = ctx.data.variant;
        if (v === 'cable') {
          choice(area, ctx, { q: 'The fix:', options: [
            { t: 'Sell a certified USB-C cable ($12) and show them the broken spot near the plug', ok: true, why: 'A certified cable (USB-IF logo) has the right chip and wire size for fast charging.' },
            { t: 'Tape up their old cable', why: 'A broken conductor inside a cable can heat up. Replace it.', min: 1 },
            { t: 'Replace the charging port anyway', why: 'Your test proved the port works with a good cable.', min: 5, usd: 15, part: 'a port you didn\'t need' },
          ], onRight() { ctx.spend(12, 'USB-C cable'); ctx.labor(3, 'cable swap'); ctx.done(); } });
          return;
        }
        if (v === 'port') {
          order(area, ctx, { q: 'Cleaning a packed port:', items: [
            { t: 'Power the phone off', hint: 'Power first.' },
            { t: 'Gently scrape the lint out from the back of the port with a plastic or wooden pick', why: 'Plastic or wood can\'t short the pins or scratch the contacts.', hint: 'Then remove the lint, with the right tool.' },
            { t: 'Blow out loose bits with a hand air blower', hint: 'Then the loose bits.' },
            { t: 'Inspect with a light and test with the USB meter', hint: 'Check your work.' },
          ].concat([]), onDone() { ctx.labor(8, 'port cleaning'); ctx.done(); } });
          area.append(h('p.small.muted', 'Note: a metal SIM tool or needle is the classic mistake: it can short the 5 V pin to ground or bend a contact.'));
          return;
        }
        order(area, ctx, { q: 'Battery replacement, the real way:', items: [
          { t: 'Power off and wear an ESD strap', hint: 'Make it safe first.' },
          { t: 'Heat the edges to about 80 °C with a heat pad to soften the adhesive', why: 'Prying cold glue cracks screens.', hint: 'Soften the glue before prying.' },
          { t: 'Suction cup and plastic picks to open the back', hint: 'Now open it, gently.' },
          { t: 'Unplug the battery connector FIRST with a plastic spudger', why: 'Every other disconnect is safer with the battery out of the circuit. A slipped tool on a live board can short it.', hint: 'Before touching anything else inside: the battery connector.', danger: null },
          { t: 'Pull the battery\'s stretch-release tabs slowly, low and flat', why: 'Never pry a lithium cell with metal: a puncture can start a fire.', hint: 'Now free the old battery, without prying.' },
          { t: 'Fit the new battery and connect it', hint: 'In with the new one.' },
          { t: 'Test that it charges before sealing it up', hint: 'Test before you glue.' },
          { t: 'New adhesive, close, clamp for an hour', hint: 'Last: seal.' },
        ], onDone() { ctx.spend(25, 'phone battery'); ctx.spend(3, 'adhesive'); ctx.labor(20, 'battery swap'); ctx.done(); } });
        area.append(h('p.small.muted', 'If the old battery is swollen, don\'t press on it. Put it in a fireproof bin and recycle it at a battery drop-off, never in the trash.'));
      },
    },
    {
      title: 'Prove it charges', text: 'Back on the USB power meter with your shop cable.', ppe: false,
      run(area, ctx) {
        const lcd = h('div.usbm', h('div.usbv', '-.-- V'), h('div.usba', '-.--- A'), h('div.usbl', 'USB-C POWER METER'));
        area.append(h('div.tool', lcd, h('button.wbtn', { 'data-test': 'final', onclick: () => {
          benchSound('beep'); ctx.labor(2, 'testing');
          lcd.querySelector('.usbv').textContent = '5.03 V'; lcd.querySelector('.usba').textContent = '1.840 A'; lcd.querySelector('.usbl').textContent = 'CHARGING · 9.3 W';
          if (!ctx.cur.nextShown) { ctx.verify(); ctx.done(); }
        } }, 'Plug it in')));
      },
    },
  ],
  pro: 'Cheapest test first: known-good cable and charger with a USB power meter takes 30 seconds and solves most "won\'t charge" phones. Lint is the second most common cause. A battery swap is the last step, done with heat, plastic tools, ESD protection and the battery disconnected first. Most shops also check the phone\'s battery health readout and warn the customer about water resistance: after opening, the factory seal is gone.',
  rw: ['USB phones negotiate higher voltages (9 V and more with USB Power Delivery). The meter here shows plain 5 V charging to keep it simple.', 'Battery prices are typical aftermarket prices in late 2026; genuine parts from the maker cost more.'],
};

export const JOBS_A = [checkin, flashlight, splice, domefade, doorbell, phone];
