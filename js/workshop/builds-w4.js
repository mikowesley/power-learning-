// Workshop builds 11-13: solar panel, charge controller + battery bank, off-grid cabin.
import { h } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { createBench, fmtA } from './bench.js';
import { readout, choiceRow, status, setStatus, createChain } from './lab.js';
import { money } from './parts.js';
import { walker } from './builds-w2.js';

const goBtn = (label, fn) => h('button.btn.powerbtn', { onclick: fn }, label);

// ---------------- Build 11: Solar panel ----------------
const PANEL_WIRES = [{ part: 'wire', at: 'v:0:0', locked: true }, ...[0, 1, 2, 3].map(c => ({ part: 'wire', at: `h:1:${c}`, locked: true }))];
// A 100 W panel = 3 strings of cells (one bypass diode each). Shade one cell:
// no diodes -> the whole series string is choked; with diodes -> only that third is skipped.
export function shadeW(shaded, diodes) {
  const cols = new Set(shaded.map(i => i % 3));
  if (!shaded.length) return 100;
  return diodes ? Math.round(100 * (3 - cols.size) / 3) : 12;
}
const CITIES = [
  { name: 'Phoenix, Arizona', lat: 33 }, { name: 'Denver, Colorado', lat: 40 }, { name: 'Seattle, Washington', lat: 47 },
  { name: 'Miami, Florida', lat: 26 }, { name: 'Chicago, Illinois', lat: 42 }, { name: 'Dallas, Texas', lat: 33 },
];
const DIRS = [{ id: 'N', label: 'North', az: 180 }, { id: 'E', label: 'East', az: 90 }, { id: 'S', label: 'South', az: 0 }, { id: 'W', label: 'West', az: 90 }];
// Share of the best possible output: how squarely the panel faces the midday sun (spring/fall).
export function aimPct(lat, tilt, dir) {
  const d = Math.PI / 180, az = DIRS.find(x => x.id === dir).az * d;
  const c = Math.cos(lat * d) * Math.cos(tilt * d) + Math.sin(lat * d) * Math.sin(tilt * d) * Math.cos(az);
  return Math.max(0, Math.round(c * 100));
}
const solarPanel = {
  n: 11, e: '☀️', title: 'Solar panel', level: 11, budget: 6.5,
  pitch: 'Wire solar cells into a panel, learn why one leaf can kill a whole panel, then aim it like a pro installer.',
  steps: [
    {
      title: 'Cells in series',
      text: 'One silicon solar cell makes only about <b>0.5 V</b>. The fan motor needs about <b>2 V</b>. Fill the <b>top row</b> with cells in series (all + sides the same way) and press <b>POWER ON</b>.',
      run(area, ctx) {
        ctx.data.flips = 0;
        const b = createBench({
          cols: 5, rows: 2, preset: [...PANEL_WIRES, { part: 'motor3', at: 'v:0:4', locked: true }], bin: { solar: 4, wire: 1 },
          onPower: (sim, bb) => {
            if (!sim) return;
            const cells = bb.comps.filter(c => c.part === 'solar');
            if (cells.some(c => c.dir !== 1)) { ctx.data.flips++; help.miss(); bb.setStatus('warn', '🔁 One cell is backwards, pushing against the others. Tap it and choose Flip.'); return; }
            const m = bb.comps.find(c => c.type === 'motor'), I = Math.abs(sim.el[m.id]?.spin || 0);
            if (I >= 0.19) { help.finish(); ctx.data.cost11 = bb.cost(); bb.setStatus('ok', `☀️ Whirr! ${cells.length} cells × 0.5 V = ${(cells.length * 0.5).toFixed(1)} V, and ${fmtA(I)} spins the fan. A real 100 W panel has 36 to 72 cells in series for the same reason.`); ctx.done(); }
            else if (cells.length) { help.miss(); bb.setStatus('info', `🐢 ${cells.length} cell${cells.length > 1 ? 's' : ''} = ${(cells.length * 0.5).toFixed(1)} V. ${I > 0.05 ? 'The fan barely turns.' : 'Not enough push.'} Add more cells in series.`); }
            else help.miss();
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: walker(b, [0, 1, 2, 3].map(c => ({ part: 'solar', at: `h:0:${c}`, dir: 1 }))) });
        area.appendChild(b.el);
      },
    },
    {
      title: 'One leaf, big problem',
      text: 'This is a 100 W panel: 3 strings of cells. <b>Tap a cell</b> to drop a leaf on it and watch the power. Then turn on the <b>bypass diodes</b>, and finally tap the leaf to brush it off.',
      run(area, ctx) {
        let shaded = [], diodes = false, stage = 0;
        const grid = h('div.solargrid');
        const lcd = readout('WATTS', '');
        const st = status('info', 'Full sun: 100 W. Tap any cell.');
        const dBtn = h('button.chip.labchip', { 'data-diodes': '1', onclick: () => { diodes = !diodes; sfx('click'); upd(); } });
        const upd = () => {
          const W = shadeW(shaded, diodes);
          grid.innerHTML = '';
          for (let i = 0; i < 12; i++) grid.appendChild(h('button.scell' + (shaded.includes(i) ? '.leaf' : ''), { 'data-cell': String(i), 'aria-label': 'Cell ' + (i + 1), onclick: () => tapCell(i) }, shaded.includes(i) ? '🍂' : ''));
          dBtn.innerHTML = ''; dBtn.append(h('b', diodes ? '🟢 Bypass diodes: ON' : '⚪ Bypass diodes: OFF'), h('span', 'one per string of cells'));
          dBtn.classList.toggle('on', diodes);
          lcd.set(String(W), 'WATTS', shaded.length ? (diodes ? 'The diode lets current skip the shaded string.' : 'Cells in series share one current: the shaded cell chokes them all.') : 'Full sun on every cell.');
          if (stage === 0 && shaded.length && !diodes) { stage = 1; setStatus(st, 'warn', `🍂 ${W} W! One leaf on 1 of 36 cells and the panel loses almost everything. In series, current can only be as big as the weakest cell allows.`); dBtn.classList.add('glowhint'); }
          else if (stage === 1 && shaded.length && diodes) { stage = 2; dBtn.classList.remove('glowhint'); setStatus(st, 'ok', `🟢 ${W} W. The bypass diode routes current around the shaded string, so you only lose a third. Now tap the leaf to brush it off.`); }
          else if (stage === 2 && !shaded.length) { stage = 3; help.finish(); setStatus(st, 'ok', '🧹 100 W again! Keep panels clean and out of shade. Installers check for tree shadows in winter, when the sun is low.'); ctx.done(); }
        };
        const tapCell = i => { shaded = shaded.includes(i) ? shaded.filter(x => x !== i) : stage < 2 ? [i] : shaded; sfx('tap'); upd(); if (stage === 1 && !diodes) help.miss(); };
        const help = ctx.help({ showMe: () => { if (stage === 0) grid.querySelector('[data-cell="4"]').classList.add('glowhint'); else if (stage === 1) dBtn.classList.add('glowhint'); else grid.querySelector('.leaf')?.classList.add('glowhint'); } });
        upd();
        area.append(h('div.bench', h('div.board.labpic', grid), lcd.el, dBtn, st));
      },
    },
    {
      title: 'Aim the panel',
      text: 'You\'re installing in a new city. Pick the <b>direction</b> and <b>tilt</b> that catch the most sun. Get at least <b>98%</b> of the best possible.',
      run(area, ctx) {
        const city = CITIES[Math.floor(Math.random() * CITIES.length)];
        let dir = 'E';
        const pic = h('div.board.labpic');
        const lcd = readout('% OF BEST', '');
        const st = status('info', `📍 ${city.name}`);
        const tilt = h('input.range', { type: 'range', min: 0, max: 90, step: 5, value: 10, 'aria-label': 'Tilt in degrees' });
        const tl = h('b');
        const draw = () => {
          const t = +tilt.value, d = Math.PI / 180;
          tl.textContent = `Tilt: ${t}° ${t === 0 ? '(flat)' : ''}`;
          const x2 = 160 + 70 * Math.cos(t * d), y2 = 120 - 70 * Math.sin(t * d);
          pic.innerHTML = `<svg viewBox="0 0 320 150"><rect x="0" y="120" width="320" height="30" fill="#2E7D4F"/><circle cx="${dir === 'S' ? 270 : dir === 'N' ? 50 : 160}" cy="34" r="18" fill="#FFD23F"/><line x1="160" y1="120" x2="${x2}" y2="${y2}" stroke="#1E3A8A" stroke-width="10" stroke-linecap="round"/><line x1="160" y1="120" x2="${x2}" y2="${y2}" stroke="#93C5FD" stroke-width="2"/><text x="300" y="140" font-size="13" font-weight="900" fill="#fff" text-anchor="end">facing ${DIRS.find(x => x.id === dir).label}</text></svg>`;
          lcd.set('- - -');
        };
        const dirs = choiceRow('Panel faces', DIRS.map(d => ({ id: d.id, label: d.label })), v => { dir = v; draw(); }, 'E');
        tilt.addEventListener('input', draw);
        ctx.data.aims = 0;
        const test = goBtn('☀️ Measure the sun', () => {
          const pct = aimPct(city.lat, +tilt.value, dir);
          ctx.data.aims++;
          lcd.set(String(pct), '% OF BEST', `${city.name} is about ${city.lat}° north of the equator.`);
          if (pct >= 98) { help.finish(); ctx.data.aim = pct; sfx('win'); confetti(40); setStatus(st, 'ok', `🎯 ${pct}%! In the US, panels catch the most sun facing south, tilted about as steeply as your latitude (${city.lat}°). Roofs that face east or west still make about 80 to 85%.`); ctx.done(); return; }
          sfx('tap'); help.miss();
          setStatus(st, 'info', dir !== 'S' ? `${pct}%. In the US the midday sun is always in the southern sky. Which way should the panel face?` : `${pct}%. Facing the right way! Now try a tilt close to ${city.name.split(',')[0]}'s latitude.`);
        });
        const help = ctx.help({ showMe: () => { dirs.set('S'); dir = 'S'; tilt.value = Math.round(city.lat / 5) * 5; draw(); test.classList.add('glowhint'); setStatus(st, 'info', `💡 Face south and tilt about ${city.lat}°, the same as the latitude.`); } });
        draw();
        area.append(h('div.bench', pic, lcd.el, dirs.el, tl, tilt, st, test));
      },
    },
  ],
  stars: d => ({
    eff: !d.flips && (d.aims || 0) <= 2, effNote: d.flips ? 'A cell went in backwards. Line up every + side!' : (d.aims || 0) > 2 ? `It took ${d.aims} tries to aim. Face south, tilt ≈ latitude!` : 'Cells wired right and the panel aimed like a pro.',
    budget: (d.cost11 || 0) <= 6.5, budgetNote: `Cells and wire cost ${money(d.cost11 || 0)} (budget ${money(6.5)}).`,
  }),
  realWorld: {
    uses: 'Solar makes about 7% of US electricity and is the fastest-growing source. The US passed 5 million solar installations in 2024, mostly on homes. California and Texas lead.',
    jobs: 'Solar installer is one of the fastest-growing US jobs. Also: site surveyors, solar designers, electricians and solar sales.',
    safety: 'A panel makes voltage whenever light hits it, even if it\'s unplugged. Cover it with a blanket before touching its wires.',
  },
};

// ---------------- Build 12: Charge controller + battery bank ----------------
const P12 = {
  wire: { e: '〰️', n: 'Plain wire', short: 'Wire', cost: 1 },
  pwm: { e: '🎛️', n: 'PWM charge controller', short: 'PWM', cost: 20 },
  mppt: { e: '🧠', n: 'MPPT charge controller', short: 'MPPT', cost: 90 },
  fuse: { e: '🧯', n: '30 A fuse', short: 'Fuse', cost: 3 },
};
const BATS = { lead: { label: 'Lead-acid (AGM)', usable: 0.5, cost: 180, life: '2 to 5 years' }, lfp: { label: 'Lithium (LFP)', usable: 0.9, cost: 350, life: '10+ years' } };
export function bankKWh(chem, n) { return 1.2 * BATS[chem].usable * n; } // each battery: 12 V × 100 Ah = 1.2 kWh
const SUN = [{ e: '☀️', pct: 90 }, { e: '⛅', pct: 50 }, { e: '☁️', pct: 20 }, { e: '🌧️', pct: 15 }, { e: '☀️', pct: 80 }];
const LOADS = [{ id: 'fridge', e: '🧊', n: 'Fridge', kWh: 1.2, must: true }, { id: 'lights', e: '💡', n: 'LED lights', kWh: 0.3, must: true }, { id: 'laptop', e: '💻', n: 'Laptop', kWh: 0.2 }, { id: 'tv', e: '📺', n: 'TV', kWh: 0.3 }];
const chargeCtl = {
  n: 12, e: '🔋', title: 'Charge controller & battery bank', level: 13, budget: 800,
  pitch: 'Store sunshine for the night: wire a solar charging system safely, size a battery bank and survive a cloudy week.',
  steps: [
    {
      title: 'Wire the charging system',
      text: 'Fill the two slots between the panel and the battery. POWER ON, then use the <b>multimeter</b> to check the <b>panel</b> volts and the <b>battery</b> volts.',
      run(area, ctx) {
        let ok = false, readP = false, readB = false;
        ctx.data.fails12 = 0;
        const chain = createChain({
          budget: 100,
          chain: [{ id: 'panel', e: '☀️', label: 'Solar panel', sub: '100 W, about 18 V in sun' }, { slot: 'a', hint: 'Something to manage charging' }, { slot: 'b', hint: 'Protection, right by the battery' }, { id: 'bat', e: '🔋', label: '12 V battery', glow: true }, { id: 'lights', e: '💡', label: '12 V LED lights', glow: true }],
          parts: P12, bin: { wire: 2, pwm: 1, mppt: 1, fuse: 1 },
          onPower: (pl, api) => {
            const a = pl.a, b = pl.b;
            const fail = (t) => { ok = false; ctx.data.fails12++; help.miss(); sfx('wrong'); buzz(30); api.setStatus('warn', t); };
            if (!a || !b) return fail('🦗 There\'s a gap. Fill both slots so current can reach the battery.');
            if (a === 'wire' && b === 'wire') return fail('💨 By 2 pm the battery is at 15+ V, bubbling and getting hot! An 18 V panel wired straight to a 12 V battery overcharges it. You need a charge controller.');
            if (a === 'wire' || b === 'wire') {
              const other = a === 'wire' ? b : a;
              if (other === 'fuse') return fail('💨 The fuse protects the wires, but nothing stops the charging. By afternoon the battery is overcharged and bubbling. Add a charge controller.');
              return fail('⚠️ It charges... but there\'s no fuse. If a wire\'s insulation rubs through, the battery can dump hundreds of amps and start a fire. Every battery needs a fuse right next to it.');
            }
            if (a === 'fuse') return fail('🔁 Almost! The fuse belongs right next to the battery, because in a short the big current comes FROM the battery. Swap the two.');
            ok = true; ctx.data.ctl = a;
            api.setStatus('ok', `✅ Charging safely! The ${a === 'mppt' ? 'MPPT' : 'PWM'} controller feeds the battery about 14.4 V, then backs off at 100%. Now 🔍 measure the panel and the battery.`);
          },
          onEdit: () => { ok = false; },
          onMeter: (id, api) => {
            if (!api.power || !ok) return { text: '- - -', unit: 'VOLTS', note: 'Power it up correctly first.' };
            if (id === 'panel') { readP = true; } else if (id === 'bat') readB = true;
            const R = { panel: ['18.0', 'VOLTS', 'The panel pushes about 18 V in full sun.'], a: [ctx.data.ctl === 'mppt' ? '14.4' : '14.4', 'VOLTS', ctx.data.ctl === 'mppt' ? 'MPPT: turns the extra volts into extra amps. About 20% more energy than PWM.' : 'PWM: chops the voltage down to 14.4 V. Simple and cheap, but wastes the extra volts.'], b: ['14.4', 'VOLTS', 'The fuse passes everything through.'], bat: ['13.2', 'VOLTS', 'A charging 12 V battery reads about 13 to 14.4 V.'], lights: ['12.8', 'VOLTS', 'The lights run straight off the battery.'] }[id];
            if (readP && readB && !ctx.data.read12) { ctx.data.read12 = true; help.finish(); api.setStatus('ok', '🔍 Panel 18 V, battery 13.2 V. The controller makes up the difference: it\'s the battery\'s bodyguard.'); ctx.done(); }
            return R && { text: R[0], unit: R[1], note: R[2] };
          },
          onMiss: () => help.miss(),
        });
        const help = ctx.help({ showMe: () => {
          if (!ok) { const want = !chain.placed.a ? ['a', 'mppt'] : !chain.placed.b ? ['b', 'fuse'] : null; if (!want) { chain.setStatus('info', '💡 Tap a wrong part to take it out. Slot 1: a charge controller. Slot 2: the fuse.'); return; } chain.select(want[1]); chain.highlight(want[0]); chain.setStatus('info', `💡 Place the ${P12[want[1]].n.toLowerCase()} in the glowing slot.`); return; }
          chain.openMeter(); chain.setStatus('info', '💡 Meter on: tap the ☀️ panel, then the 🔋 battery.');
        } });
        area.appendChild(chain.el);
      },
    },
    {
      title: 'Size the battery bank',
      text: 'The cabin uses <b>2 kWh</b> every night. Each 12 V 100 Ah battery stores 1.2 kWh, but you can\'t use all of it. Build a bank with at least <b>2 kWh you can actually use</b>.',
      run(area, ctx) {
        const pick = { chem: 'lead', n: 2, wiring: 'par' };
        const lcd = readout('USABLE kWh', '');
        const pic = h('div.board.labpic');
        const st = status('info', 'Lead-acid: only use half (deeper drains ruin it). Lithium LFP: use about 90%.');
        const draw = () => {
          pic.innerHTML = `<svg viewBox="0 0 320 110">${Array.from({ length: pick.n }, (_, i) => `<g transform="translate(${20 + i * 48} 22)"><rect width="40" height="62" rx="6" fill="${pick.chem === 'lfp' ? '#2563EB' : '#374151'}" stroke="#fff" stroke-width="2"/><text x="20" y="38" font-size="12" font-weight="900" fill="#fff" text-anchor="middle">${pick.chem === 'lfp' ? 'LFP' : 'AGM'}</text></g>`).join('')}
            <text x="160" y="104" font-size="12" font-weight="900" fill="#BFF5E4" text-anchor="middle">${pick.n} × 12 V in ${pick.wiring === 'par' ? 'parallel = 12 V' : `series = ${pick.n * 12} V`}</text></svg>`;
          lcd.set('- - -');
        };
        const chem = choiceRow('Battery type', Object.entries(BATS).map(([id, B]) => ({ id, label: B.label, sub: `${money(B.cost)} · lasts ${B.life}` })), v => { pick.chem = v; draw(); }, 'lead');
        const num = choiceRow('How many', [1, 2, 3, 4, 5, 6].map(n => ({ id: n, label: String(n) })), v => { pick.n = v; draw(); }, 2);
        const wir = choiceRow('Wired in', [{ id: 'par', label: 'Parallel', sub: 'same volts, more storage' }, { id: 'ser', label: 'Series', sub: 'volts add up' }], v => { pick.wiring = v; draw(); }, 'par');
        const test = goBtn('🔋 Test the bank', () => {
          const kWh = bankKWh(pick.chem, pick.n), cost = BATS[pick.chem].cost * pick.n;
          lcd.set(kWh.toFixed(2), 'USABLE kWh', `${pick.n} × 1.2 kWh × ${Math.round(BATS[pick.chem].usable * 100)}% = ${kWh.toFixed(2)} kWh · ${money(cost)}`);
          if (pick.wiring === 'ser' && pick.n > 1) { sfx('wrong'); help.miss(); return setStatus(st, 'warn', `⚡ ${pick.n * 12} V! Series adds up the volts, and your 12 V lights and controller would fry. For a 12 V system, wire them in parallel.`); }
          if (kWh < 2 - 1e-9) { sfx('tap'); help.miss(); return setStatus(st, 'info', `${kWh.toFixed(2)} kWh usable: the lights go out before morning. Add batteries${pick.chem === 'lead' ? ' or pick a type you can drain deeper' : ''}.`); }
          help.finish(); ctx.data.chem = pick.chem; ctx.data.bankN = pick.n; ctx.data.bank = kWh; ctx.data.bankCost = cost; sfx('win');
          setStatus(st, 'ok', pick.chem === 'lfp' ? `✅ ${kWh.toFixed(2)} kWh for ${money(cost)}. Lithium iron phosphate (LFP) costs more each, but you need fewer and they last 10+ years. Most new off-grid systems use them.` : `✅ ${kWh.toFixed(2)} kWh for ${money(cost)}. It works! But lead-acid wears out in a few years when it's drained every day. Compare LFP next time.`);
          ctx.done();
        });
        const help = ctx.help({ showMe: () => { chem.set('lfp'); num.set(2); wir.set('par'); Object.assign(pick, { chem: 'lfp', n: 2, wiring: 'par' }); draw(); test.classList.add('glowhint'); setStatus(st, 'info', '💡 2 LFP in parallel: 2 × 1.2 × 90% = 2.16 kWh for $700.'); } });
        draw();
        area.append(h('div.bench', pic, lcd.el, chem.el, num.el, wir.el, st, test));
      },
    },
    {
      title: 'A cloudy week',
      text: 'Check the forecast. Each day, pick what runs, then tap <b>Run the day</b>. The fridge and lights must stay on. Don\'t let the battery hit empty!',
      run(area, ctx) {
        const cap = ctx.data.bank || 2.16, solarKWh = 3.2; // 800 W of panels × 4 sun-hours
        let day = 0, soc = cap, on = { fridge: 1, lights: 1, laptop: 1, tv: 1 };
        ctx.data.blackouts = ctx.data.blackouts || 0;
        const fc = h('div.forecast');
        const bar = h('div.bar.socbar', h('i'));
        const socT = h('b');
        const loadsEl = h('div.choices');
        const st = status('info', `☀️ 800 W of panels make about ${solarKWh} kWh on a sunny day. Your battery holds ${cap.toFixed(2)} kWh.`);
        const run = h('button.btn.green', '▶️ Run the day');
        const use = () => LOADS.reduce((s, L) => s + (on[L.id] ? L.kWh : 0), 0);
        const draw = () => {
          fc.innerHTML = ''; SUN.forEach((s, i) => fc.appendChild(h('div' + (i === day ? '.now' : i < day ? '.past' : ''), h('span', s.e), h('b', `Day ${i + 1}`), h('span.small', `${s.pct}%`))));
          bar.firstChild.style.width = Math.max(0, soc / cap * 100) + '%'; bar.classList.toggle('low', soc / cap < 0.3);
          socT.textContent = `🔋 ${soc.toFixed(2)} of ${cap.toFixed(2)} kWh`;
          loadsEl.innerHTML = '';
          LOADS.forEach(L => loadsEl.appendChild(h('button.chip.labchip' + (on[L.id] ? '.on' : ''), { 'data-load': L.id, onclick: () => { if (L.must) { setStatus(st, 'info', `${L.e} The ${L.n.toLowerCase()} has to stay on.`); return; } on[L.id] = on[L.id] ? 0 : 1; sfx('click'); draw(); } }, h('b', `${L.e} ${L.n}`), h('span', `${L.kWh} kWh/day${L.must ? ' · must' : ''}`))));
          run.textContent = day < SUN.length ? `▶️ Run day ${day + 1} (using ${use().toFixed(1)} kWh)` : '';
        };
        run.onclick = () => {
          const made = solarKWh * SUN[day].pct / 100, used = use();
          soc = Math.min(cap, soc + made - used);
          if (soc < 0) {
            ctx.data.blackouts++; help.miss(); sfx('wrong'); buzz([60, 40, 60]);
            setStatus(st, 'warn', `🌑 Day ${day + 1}: the battery ran empty and the cabin went dark. Clouds can last days. Cut the extras BEFORE the battery runs low. Starting the week over.`);
            day = 0; soc = cap; on = { fridge: 1, lights: 1, laptop: 1, tv: 1 }; draw(); return;
          }
          sfx('tap');
          setStatus(st, made >= used ? 'ok' : 'info', `Day ${day + 1}: panels made ${made.toFixed(2)} kWh, the cabin used ${used.toFixed(1)}. Battery: ${soc.toFixed(2)} kWh.`);
          day++;
          if (day >= SUN.length) { help.finish(); run.remove(); ctx.data.week = true; confetti(50); setStatus(st, 'ok', `🌅 You made it through the week with ${soc.toFixed(2)} kWh left. Off-grid life = watching the forecast and saving energy before you need it.`); draw(); ctx.done(); return; }
          draw();
        };
        const help = ctx.help({ showMe: () => { const ahead = SUN.slice(day).some(s => s.pct <= 20); if (ahead) { on.laptop = 0; on.tv = 0; draw(); setStatus(st, 'info', '💡 Cloudy days are coming. Turn off the laptop and TV now to save up, until the sun comes back.'); } else { on.laptop = 1; on.tv = 1; draw(); setStatus(st, 'info', '💡 Sunny skies ahead: you can run everything.'); } run.classList.add('glowhint'); } });
        draw();
        area.append(h('div.bench', fc, socT, bar, h('div.small.muted', 'What runs today'), loadsEl, st, run));
      },
    },
  ],
  stars: d => {
    const cost = (d.ctl === 'mppt' ? 90 : 20) + 3 + (d.bankCost || 0);
    return { eff: d.ctl === 'mppt' && d.chem === 'lfp' && !d.blackouts, effNote: d.blackouts ? 'The cabin went dark at least once. Watch the forecast!' : d.ctl !== 'mppt' ? 'Tip: an MPPT controller harvests about 20% more than PWM.' : d.chem !== 'lfp' ? 'Tip: LFP batteries last several times longer than lead-acid.' : 'MPPT + lithium + no blackouts: a pro system.', budget: cost <= 800, budgetNote: `Controller, fuse and batteries: ${money(cost)} (budget ${money(800)}).` };
  },
  realWorld: {
    uses: 'RVs, boats, cabins, tiny homes, remote cell towers and road signs, plus home backup batteries like the Tesla Powerwall.',
    jobs: 'Solar + storage installers, RV and marine electricians, and battery storage engineers. Home batteries are a fast-growing US business.',
    safety: 'Always put a fuse right next to the battery. A short across a 12 V battery can melt wrenches and start fires.',
  },
};

// ---------------- Build 13: Off-grid cabin ----------------
const CABIN = [
  { id: 'fridge', e: '🧊', n: 'Fridge', kWh: 1.2, must: true, W: 150 }, { id: 'lights', e: '💡', n: 'LED lights', kWh: 0.3, must: true, W: 60 }, { id: 'pump', e: '🚰', n: 'Well pump', kWh: 0.5, must: true, W: 750 },
  { id: 'laptop', e: '💻', n: 'Laptop', kWh: 0.2, W: 60 }, { id: 'wifi', e: '📶', n: 'Satellite internet', kWh: 1.0, W: 50 }, { id: 'tv', e: '📺', n: 'TV', kWh: 0.3, W: 100 },
  { id: 'microwave', e: '🍿', n: 'Microwave', kWh: 0.2, W: 1100 }, { id: 'heater', e: '🔥', n: 'Electric space heater', kWh: 12, W: 1500 }, { id: 'dryer', e: '🌀', n: 'Electric clothes dryer', kWh: 3, W: 5000 },
];
const PANEL_KWH = 0.4 * 4 * 0.8; // a 400 W panel × 4 sun-hours (US average) × 80% after losses
const P13 = {
  mppt: { e: '🧠', n: 'MPPT charge controller', short: 'MPPT', cost: 150 },
  fuse: { e: '🧯', n: 'Battery fuse', short: 'Fuse', cost: 10 },
  inverter: { e: '〰️', n: 'Inverter (DC to AC)', short: 'Inverter', cost: 400 },
  panelbox: { e: '🗄️', n: 'Breaker panel', short: 'Breakers', cost: 80 },
  cord: { e: '🧵', n: 'Extension cord', short: 'Cord', cost: 15 },
  carcharger: { e: '🚗', n: 'Car battery charger', short: 'Car charger', cost: 40 },
};
const cabin = {
  n: 13, e: '🏕️', title: 'Off-grid cabin', level: 13, budget: 2600,
  pitch: 'The big one: plan the loads, size the panels, batteries and inverter, then wire a whole off-grid cabin.',
  steps: [
    {
      title: 'What will the cabin run?',
      text: 'Pick what you want to run. Fridge, lights and the well pump are a must. Keep the total at <b>3 kWh a day or less</b>.',
      run(area, ctx) {
        const on = { fridge: 1, lights: 1, pump: 1 };
        ctx.data.loadFails = 0;
        const lcd = readout('kWh / DAY', '');
        const list = h('div.choices');
        const st = status('info', 'Energy per day = power × hours used.');
        const tot = () => CABIN.reduce((s, L) => s + (on[L.id] ? L.kWh : 0), 0);
        const draw = () => {
          list.innerHTML = '';
          CABIN.forEach(L => list.appendChild(h('button.chip.labchip' + (on[L.id] ? '.on' : ''), { 'data-load': L.id, onclick: () => { if (L.must) return setStatus(st, 'info', `${L.e} The cabin needs its ${L.n.toLowerCase()}.`); on[L.id] = on[L.id] ? 0 : 1; sfx('click'); draw(); } }, h('b', `${L.e} ${L.n}`), h('span', `${L.kWh} kWh/day`))));
          lcd.set(tot().toFixed(1), 'kWh / DAY', `Budget: 3 kWh a day.`);
        };
        const check = goBtn('📋 Check my list', () => {
          const t = tot();
          if (on.heater || on.dryer) { ctx.data.loadFails++; sfx('wrong'); help.miss(); return setStatus(st, 'warn', on.heater ? '🔥 A space heater uses about 12 kWh a day, 4× your whole budget! Off-grid cabins heat with wood or propane, never electric heat.' : '🌀 An electric dryer uses about 3 kWh per load and pulls 5,000 W. Off-grid, you hang clothes on a line (or use a propane dryer).'); }
          if (t > 3 + 1e-9) { ctx.data.loadFails++; sfx('tap'); help.miss(); return setStatus(st, 'info', `${t.toFixed(1)} kWh a day: over budget. Drop something you can live without.`); }
          help.finish(); ctx.data.loads = Object.keys(on).filter(k => on[k]); ctx.data.kWh = t; sfx('win');
          setStatus(st, 'ok', `✅ ${t.toFixed(1)} kWh a day. An average US home uses about 29 kWh a day, so this cabin is a lean machine!`);
          ctx.done();
        });
        const help = ctx.help({ showMe: () => { Object.keys(on).forEach(k => { if (!CABIN.find(L => L.id === k).must) delete on[k]; }); on.laptop = 1; on.tv = 1; draw(); check.classList.add('glowhint'); setStatus(st, 'info', '💡 The musts plus a laptop and TV: 2.5 kWh a day. Leave the heater and dryer off!'); } });
        draw();
        area.append(h('div.bench', lcd.el, list, st, check));
      },
    },
    {
      title: 'Size the system',
      text: 'Make enough solar for your daily use plus 20% for cloudy days, enough lithium battery for one full day, and an inverter big enough for the <b>well pump\'s start-up surge (about 2,000 W)</b>. Budget: <b>$2,600</b>.',
      run(area, ctx) {
        const need = ctx.data.kWh || 2.5;
        const pick = { panels: 2, bats: 2, inv: 1000 };
        const lcd = readout('TOTAL $', '');
        const st = status('info', `Your cabin uses ${need.toFixed(1)} kWh a day. A 400 W panel makes about ${PANEL_KWH.toFixed(2)} kWh a day in the US. One LFP battery gives 1.08 kWh.`);
        const INV = { 1000: 200, 2000: 400, 3000: 600 };
        const cost = () => pick.panels * 250 + pick.bats * 350 + INV[pick.inv] + 150 + 10 + 80;
        const pan = choiceRow('400 W panels ($250 each)', [1, 2, 3, 4, 5, 6].map(n => ({ id: n, label: String(n), sub: `${(n * PANEL_KWH).toFixed(1)} kWh` })), v => { pick.panels = v; upd(); }, 2);
        const bat = choiceRow('LFP batteries ($350 each)', [1, 2, 3, 4, 5, 6].map(n => ({ id: n, label: String(n), sub: `${(n * 1.08).toFixed(1)} kWh` })), v => { pick.bats = v; upd(); }, 2);
        const inv = choiceRow('Inverter', [1000, 2000, 3000].map(w => ({ id: w, label: `${w.toLocaleString()} W`, sub: money(INV[w]) })), v => { pick.inv = v; upd(); }, 1000);
        const upd = () => lcd.set(money(cost()).replace('$', ''), 'TOTAL $', 'Includes the controller ($150), fuse ($10) and breaker panel ($80).');
        const test = goBtn('🧮 Check the design', () => {
          const sol = pick.panels * PANEL_KWH, stor = pick.bats * 1.08, c = cost();
          ctx.data.designs = (ctx.data.designs || 0) + 1;
          const fail = t => { sfx('tap'); help.miss(); setStatus(st, 'info', t); };
          if (sol < need * 1.2 - 1e-9) return fail(`☁️ ${sol.toFixed(1)} kWh of solar a day vs. ${need.toFixed(1)} used + 20% = ${(need * 1.2).toFixed(1)}. Add panels.`);
          if (stor < need - 1e-9) return fail(`🌙 ${stor.toFixed(1)} kWh of battery can't carry a ${need.toFixed(1)} kWh day. Add batteries.`);
          if (pick.inv < 2000) { sfx('wrong'); help.miss(); return setStatus(st, 'warn', '💥 Click... the inverter shuts off every time the well pump starts! Motors pull 2 to 3 times their running power for a second at start-up. Go bigger.'); }
          if (c > 2600) return fail(`💸 ${money(c)} is over the $2,600 budget. Trim the extras: is anything bigger than it needs to be?`);
          help.finish(); Object.assign(ctx.data, { panels: pick.panels, bats: pick.bats, inv: pick.inv, cost13: c }); sfx('win'); confetti(40);
          setStatus(st, 'ok', `✅ ${pick.panels} panels (${sol.toFixed(1)} kWh/day), ${pick.bats} batteries (${stor.toFixed(1)} kWh), a ${pick.inv.toLocaleString()} W inverter: ${money(c)}. Installers size systems with exactly this math.`);
          ctx.done();
        });
        const help = ctx.help({ showMe: () => { const p = Math.ceil(need * 1.2 / PANEL_KWH - 1e-9), b = Math.ceil(need / 1.08 - 1e-9); pan.set(p); bat.set(b); inv.set(2000); Object.assign(pick, { panels: p, bats: b, inv: 2000 }); upd(); test.classList.add('glowhint'); setStatus(st, 'info', `💡 ${p} panels, ${b} batteries, a 2,000 W inverter.`); } });
        upd();
        area.append(h('div.bench', lcd.el, pan.el, bat.el, inv.el, st, test));
      },
    },
    {
      title: 'Wire the cabin',
      text: 'Fill the slots from the panels to the outlets. POWER ON, then 🔍 measure the <b>cabin outlets</b>.',
      run(area, ctx) {
        let ok = false;
        ctx.data.wireFails = 0;
        const chain = createChain({
          chain: [{ id: 'panels', e: '☀️', label: `${ctx.data.panels || 3} solar panels`, sub: 'DC power, about 100 V' }, { slot: 'ctl' }, { slot: 'fuse' }, { id: 'bank', e: '🔋', label: `${ctx.data.bats || 3} LFP batteries`, sub: '12 V DC', glow: true }, { slot: 'inv' }, { slot: 'box' }, { id: 'cabin', e: '🏕️', label: 'Cabin outlets', sub: 'need 120 V AC, like a regular house', glow: true }],
          parts: P13, bin: { mppt: 1, fuse: 1, inverter: 1, panelbox: 1, cord: 1, carcharger: 1 },
          onPower: (pl, api) => {
            const fail = t => { ok = false; ctx.data.wireFails++; help.miss(); sfx('wrong'); api.setStatus('warn', t); };
            const vals = Object.values(pl);
            if (vals.includes('cord')) return fail('🧵 An extension cord is just a long wire. It can\'t charge batteries or turn DC into AC. (And off-grid, there\'s no outlet to plug it into!)');
            if (vals.includes('carcharger')) return fail('🚗 A car battery charger needs a wall outlet to run. That\'s the whole thing you\'re building! The panels charge the bank through a solar charge controller.');
            if (vals.length < 4) return fail('🦗 There\'s a gap somewhere. Every slot needs a part.');
            if (pl.ctl !== 'mppt') return fail('🔁 Right after the panels comes the part that manages charging. What protects the batteries from overcharging?');
            if (pl.fuse !== 'fuse') return fail('🔁 The fuse goes right next to the battery bank.');
            if (pl.inv !== 'inverter') return fail('🔌 Batteries give 12 V DC, but outlets need 120 V AC. Which part turns DC into AC?');
            ok = true;
            api.setStatus('ok', '🏕️ The lights come on! Panels → controller → fuse → batteries → inverter → breakers → outlets. Now 🔍 measure the cabin outlets.');
          },
          onEdit: () => { ok = false; },
          onMeter: (id, api) => {
            if (!api.power || !ok) return { text: '- - -', unit: 'VOLTS', note: 'Wire it correctly and power on first.' };
            const R = { panels: ['98.4', 'VOLTS DC', 'Panels in series add their volts (about 33 V each).'], ctl: ['14.2', 'VOLTS DC', 'The controller charges the bank at about 14.2 V.'], fuse: ['13.3', 'VOLTS DC', 'Fuses pass everything until something goes wrong.'], bank: ['13.3', 'VOLTS DC', 'A happy, charged 12 V LFP bank reads about 13.3 V.'], inv: ['120', 'VOLTS AC', 'The inverter flips DC back and forth 60 times a second: AC!'], box: ['120', 'VOLTS AC', 'The breakers protect each circuit, just like in a house.'], cabin: ['120', 'VOLTS AC', '120 V AC, 60 Hz: exactly what the grid gives a US home.'] }[id];
            if (id === 'cabin' && !ctx.data.read13) { ctx.data.read13 = true; help.finish(); api.setStatus('ok', '🔍 120 V AC at the outlets, from sunshine. You just built a home power plant!'); confetti(80); ctx.done(); }
            return R && { text: R[0], unit: R[1], note: R[2] };
          },
          onMiss: () => help.miss(),
        });
        const order = [['ctl', 'mppt'], ['fuse', 'fuse'], ['inv', 'inverter'], ['box', 'panelbox']];
        const help = ctx.help({ showMe: () => {
          if (!ok) { const bad = order.find(([s, p]) => chain.placed[s] && chain.placed[s] !== p); if (bad) { chain.highlight(bad[0]); chain.setStatus('info', '💡 The glowing slot has the wrong part. Tap it to take it out.'); return; } const nx = order.find(([s]) => !chain.placed[s]); if (nx) { chain.select(nx[1]); chain.highlight(nx[0]); chain.setStatus('info', `💡 Place the ${P13[nx[1]].n.toLowerCase()} in the glowing slot.`); return; } chain.setStatus('info', '💡 All set: press POWER ON.'); return; }
          chain.openMeter(); chain.setStatus('info', '💡 Meter on: tap the 🏕️ cabin outlets.');
        } });
        area.appendChild(chain.el);
      },
    },
  ],
  stars: d => ({
    eff: !d.loadFails && !d.wireFails && d.inv === 2000, effNote: d.loadFails ? 'An energy hog made it onto the list. Heat with wood or propane!' : d.wireFails ? 'A wiring mistake on the way. Order: controller, fuse, battery, inverter, breakers.' : d.inv !== 2000 ? 'Tip: a 2,000 W inverter covers the pump surge without paying for extra.' : 'Lean loads, right-sized parts, wired right the first time.',
    budget: (d.cost13 || 9e9) <= 2600, budgetNote: d.cost13 ? `System cost ${money(d.cost13)} (budget $2,600).` : 'Sizing step skipped.',
  }),
  realWorld: {
    uses: 'Hunting cabins, ranches, tiny homes, Alaska villages, national park stations and disaster-relief shelters all run on systems like this.',
    jobs: 'Off-grid solar designers and installers, licensed electricians, and solar + battery companies that serve rural America.',
    safety: 'Have a licensed electrician check any system that feeds 120 V outlets, and never connect an off-grid system to a home that\'s also on the grid without a transfer switch.',
  },
};

export const BUILDS_W4 = [solarPanel, chargeCtl, cabin];
