// Challenges for the bonus Battery stage (levels 20-22).
import { h, rich, shuffle } from '../core/ui.js';
import { sfx, buzz, confetti } from '../core/fx.js';
import { nextButton, helper, stepNext } from '../games/assist.js';

// ---------- Level 20: build a cell, layer by layer ----------
export const CELL_LAYERS = [
  { k: 'cu', t: 'Copper foil', c: '#D9823B', why: 'Copper foil goes at the bottom: it collects electrons from the anode side.' },
  { k: 'an', t: 'Anode (graphite)', c: '#444A57', why: 'Graphite goes on the copper. It\'s where lithium ions park while charged.' },
  { k: 'sep', t: 'Separator', c: '#F2F2F2', why: 'The separator sits in the middle so the anode and cathode never touch.' },
  { k: 'ca', t: 'Cathode (metal oxide)', c: '#3DA5FF', why: 'The cathode holds the lithium when the battery is empty.' },
  { k: 'al', t: 'Aluminum foil', c: '#C8C8D0', why: 'Aluminum foil on top collects electrons from the cathode side.' },
];
export function cellGame(el, cfg, done) {
  let next = 0;
  const stack = h('div.cellstack', { 'aria-label': 'Your cell, bottom to top' });
  const pool = h('div.list');
  const msg = h('div.statusline.info', 'Tap the bottom layer first.');
  el.append(h('div.goalbox', h('span.gn', '1/2'), h('div', { html: rich('Build a lithium-ion cell **from the bottom up**. Tap the layers in order.') })), stack, pool, msg);
  const place = (b, L) => {
    b.remove(); next++;
    stack.prepend(h('div.celllayer', { style: { background: L.c, color: L.k === 'sep' || L.k === 'al' ? '#222' : '#fff' } }, L.t));
  };
  const finishStack = () => {
    help.finish();
    msg.className = 'statusline ok'; msg.textContent = '✅ The sandwich is built! Now soak it in electrolyte.';
    nextButton(el, '🧪 Pour in the electrolyte', () => { stack.classList.add('wet'); sfx('whoosh'); setTimeout(partTwo, 700); });
  };
  const help = helper(el, {
    showMe: () => { const b = pool.querySelector(`[data-k="${CELL_LAYERS[next].k}"]`); b?.classList.add('glowhint'); msg.className = 'statusline info'; msg.textContent = '💡 The glowing layer comes next.'; },
    skip: () => { while (next < CELL_LAYERS.length) { const L = CELL_LAYERS[next]; place(pool.querySelector(`[data-k="${L.k}"]`), L); } finishStack(); },
  });
  shuffle(CELL_LAYERS.slice()).forEach(L => {
    const b = h('button.li', { 'data-k': L.k }, h('span.le', h('span.layerdot', { style: { background: L.c } })), h('div.lx', h('b', L.t)));
    b.onclick = () => {
      if (CELL_LAYERS[next].k === L.k) {
        sfx('place'); buzz(10); place(b, L);
        msg.className = 'statusline ok'; msg.textContent = '✅ ' + L.why;
        if (next === CELL_LAYERS.length) { confetti(40); finishStack(); }
      } else {
        sfx('wrong'); buzz(30); help.miss();
        b.classList.add('wrongshake'); setTimeout(() => b.classList.remove('wrongshake'), 400);
        msg.className = 'statusline warn';
        msg.textContent = next === 0 ? 'Not the bottom. Electrons from the anode side need a metal foil to travel on.' : `Not yet. What sits right on top of the ${CELL_LAYERS[next - 1].t.toLowerCase()}?`;
      }
    };
    pool.appendChild(b);
  });

  function partTwo() {
    el.querySelectorAll(':scope > .nextbtn, :scope > .goalbox, :scope > .list, :scope > .statusline').forEach(x => x.remove());
    const Q = [
      { q: '🔌 You plug the battery in to **charge** it. Where do the lithium ions go?', o: ['Into the anode (graphite)', 'Into the cathode'], a: 0, ok: 'Right! Charging pushes lithium ions into the graphite, like pumping water uphill.' },
      { q: '🔦 Now you **use** the battery. Where do the lithium ions go?', o: ['Back into the cathode', 'Deeper into the anode'], a: 0, ok: 'Yes! They flow back to the cathode, and the electrons run through your device on the way.' },
    ];
    let qi = 0;
    const box = h('div');
    el.append(h('div.goalbox', h('span.gn', '2/2'), h('div', 'Ions on the move!')), box);
    const ask = () => {
      const q = Q[qi];
      box.innerHTML = '';
      const m = h('div.statusline.info', 'Pick one.');
      const hp = helper(box, { skip: () => { m.className = 'statusline info'; m.textContent = '⏭️ ' + q.ok; after(); } });
      const after = () => { hp.finish(); stepNext(box, qi === Q.length - 1, () => { qi++; if (qi < Q.length) ask(); else done({ ok: true }); }); };
      box.append(h('p', { html: rich(q.q) }), h('div.choices', q.o.map((o, i) => h('button.choice', {
        onclick: e => {
          if (box.querySelector('.nextbtn')) return;
          if (i === q.a) { e.currentTarget.classList.add('on'); sfx('right'); m.className = 'statusline ok'; m.textContent = '✅ ' + q.ok; after(); }
          else { sfx('wrong'); buzz(30); hp.miss(); m.className = 'statusline warn'; m.textContent = 'Not quite. Think about the water tank: charging fills the tank (the anode).'; }
        } }, o))), m);
    };
    ask();
  }
}

// ---------- Level 21: match the chemistry to the job ----------
export const CHEMS = {
  nmc: { n: 'NMC', e: '🪶', s: 'Most energy per pound · pricier · nickel and cobalt' },
  lfp: { n: 'LFP', e: '🛡️', s: 'Cheaper · very safe · thousands of charges · heavier' },
  na: { n: 'Sodium-ion', e: '🧂', s: 'No lithium · great in the cold · least energy so far' },
};
export const CHEM_JOBS = [
  { e: '🛻', t: 'A long-range electric pickup that must tow a trailer 300 miles', c: 'nmc', why: 'Every pound counts for range, so the most energy per pound wins: NMC.' },
  { e: '🏠', t: 'A home battery that sits in a garage for 15 years', c: 'lfp', why: 'Weight doesn\'t matter in a garage. Safe, cheap and long-lasting does: LFP.' },
  { e: '🚁', t: 'A delivery drone that has to lift itself into the air', c: 'nmc', why: 'Flying means fighting weight. NMC packs the most energy per pound.' },
  { e: '⚡', t: 'A grid battery at a solar farm, charged and emptied every single day', c: 'lfp', why: 'Thousands of cycles at the lowest cost: LFP is the grid favorite.' },
  { e: '❄️', t: 'A small city car for winters that hit −20 °F, where range matters less', c: 'na', why: 'Sodium-ion keeps working well in deep cold, and short city trips don\'t need huge range.' },
  { e: '📡', t: 'Backup power for a cell tower in snowy Alaska, built without any lithium', c: 'na', why: 'No lithium needed, cold-friendly, and weight doesn\'t matter on a tower: sodium-ion.' },
];
export function chemGame(el, cfg, done) {
  const jobs = CHEM_JOBS.slice();
  let i = 0, firstTry = 0, missedThis = false;
  el.append(h('div.goalbox', h('span.gn', '⚗️'), h('div', { html: rich('Pick the **best chemistry** for each job. Look at the cards first!') })),
    h('div.chemcards', Object.entries(CHEMS).map(([k, c]) => h('div.chemcard', h('b', `${c.e} ${c.n}`), h('span', c.s)))));
  const box = h('div');
  el.appendChild(box);
  const ask = () => {
    const J = jobs[i]; missedThis = false;
    box.innerHTML = '';
    const m = h('div.statusline.info', `Job ${i + 1} of ${jobs.length}`);
    const after = () => { hp.finish(); stepNext(box, i === jobs.length - 1, () => { i++; if (i < jobs.length) ask(); else done({ ok: true, score: firstTry, total: jobs.length }); }); };
    const hp = helper(box, {
      showMe: () => { box.querySelector(`[data-chem="${J.c}"]`)?.classList.add('glowhint'); m.className = 'statusline info'; m.textContent = '💡 ' + J.why; },
      skip: () => { m.className = 'statusline info'; m.textContent = '⏭️ ' + J.why; after(); },
    });
    box.append(h('div.card.jobcard', h('div', { style: { fontSize: '2.4rem' } }, J.e), h('b', J.t)),
      h('div.choices.chemchoices', Object.entries(CHEMS).map(([k, c]) => h('button.choice', { 'data-chem': k, onclick: e => {
        if (box.querySelector('.nextbtn')) return;
        if (k === J.c) { if (!missedThis) firstTry++; e.currentTarget.classList.add('on'); sfx('right'); buzz(10); m.className = 'statusline ok'; m.textContent = '✅ ' + J.why; after(); }
        else { missedThis = true; sfx('wrong'); buzz(30); hp.miss(); m.className = 'statusline warn'; m.textContent = `Hmm. ${c.n} would work, but is it the best fit? Check the cards above.`; }
      } }, `${c.e} ${c.n}`))), m);
  };
  ask();
}

// ---------- Level 22: price a battery from its raw materials ----------
// kg of each material per kWh of cells. Rough cell-level estimates, worked out from the cell chemistry.
export const RECIPES = {
  nmc: { n: 'NMC 811', pack: 128, rows: [['li', 0.6], ['ni', 0.7], ['co', 0.09], ['mn', 0.08], ['gr', 0.9], ['cu', 0.45], ['al', 0.25]] },
  lfp: { n: 'LFP', pack: 81, rows: [['li', 0.55], ['fp', 1.9], ['gr', 1.0], ['cu', 0.55], ['al', 0.3]] },
};
// Example prices in US dollars per kg. Clearly marked in the game: check today's price.
export const METALS = {
  li: { n: 'Lithium (as lithium carbonate)', p: 14 }, ni: { n: 'Nickel', p: 15 }, co: { n: 'Cobalt', p: 40 }, mn: { n: 'Manganese', p: 2 },
  fp: { n: 'Iron phosphate', p: 1.5 }, gr: { n: 'Graphite (battery grade)', p: 5 }, cu: { n: 'Copper', p: 11 }, al: { n: 'Aluminum', p: 2.7 },
};
export const COST_SOURCE = 'Source: kg per kWh are rough cell-level estimates worked out from each chemistry (similar to Argonne National Lab\'s BatPaC model). Pack prices: BloombergNEF 2025 battery price survey (average $108/kWh; LFP $81, NMC $128). Every price here is an example: check today\'s price.';
export const GAP_SPLIT = [
  { k: 'refine', n: '⚗️ Refining & making battery materials', ref: 35, d: 'Purifying metals to battery grade, making cathode powder, anode graphite, electrolyte and separator film.' },
  { k: 'cell', n: '🏭 The cell factory', ref: 25, d: 'Machines, clean rooms, electricity, workers and cells that fail inspection.' },
  { k: 'pack', n: '📦 Pack parts & assembly', ref: 25, d: 'Case, cooling, wiring, the battery management system and putting it all together.' },
  { k: 'margin', n: '💵 Shipping & profit', ref: 15, d: 'Getting it to the buyer, plus profit for the cell and pack makers.' },
];
export function rawCost(chem, prices) { return RECIPES[chem].rows.reduce((s, [k, kg]) => s + kg * (prices[k] ?? METALS[k].p), 0); }
export const dollars = x => '$' + (Math.round(x * 100) / 100).toFixed(2);

export function costGame(el, cfg, done) {
  let chem = 'nmc';
  const prices = Object.fromEntries(Object.entries(METALS).map(([k, m]) => [k, m.p]));
  let packPrice = null;
  partOne();

  function partOne() {
    el.innerHTML = '';
    const total = h('div.bigstat.costtotal', '$0');
    const tbl = h('div.costtable');
    const draw = () => {
      tbl.innerHTML = '';
      tbl.append(h('div.costrow.costhead', h('span', 'Material'), h('span', 'kg/kWh'), h('span', '$ per kg'), h('span', '$/kWh')));
      RECIPES[chem].rows.forEach(([k, kg]) => {
        const out = h('span.costval', dollars(kg * prices[k]));
        const inp = h('input.numin', { type: 'number', inputmode: 'decimal', min: '0', step: '0.1', value: String(prices[k]), 'aria-label': METALS[k].n + ' price in dollars per kg', 'data-metal': k });
        inp.oninput = () => { const v = parseFloat(inp.value); prices[k] = Number.isFinite(v) && v >= 0 ? v : 0; out.textContent = dollars(kg * prices[k]); total.textContent = dollars(rawCost(chem, prices)); };
        tbl.append(h('div.costrow', h('span', METALS[k].n), h('span', String(kg)), inp, out));
      });
      total.textContent = dollars(rawCost(chem, prices));
    };
    const chips = h('div.choices', Object.entries(RECIPES).map(([k, r]) => h('button.choice' + (k === chem ? '.on' : ''), { 'data-recipe': k, onclick: e => { chem = k; packPrice = null; chips.querySelectorAll('.choice').forEach(b => b.classList.toggle('on', b === e.currentTarget)); sfx('tap'); draw(); } }, r.n)));
    el.append(h('div.goalbox', h('span.gn', '1/3'), h('div', { html: rich('Pick a chemistry. Type **today\'s metal prices** if you know them (the numbers in the boxes are **examples**). The game adds up the raw materials for **one kWh** of cells.') })),
      chips, tbl, h('p.small.pricenote', '⚠️ Example prices, not live. Check today\'s price and type it in.'),
      h('div.card.center', h('div.small.muted', 'Raw materials for 1 kWh'), total), h('p.small.muted.costsource', COST_SOURCE));
    draw();
    nextButton(el, 'Next: compare to a real pack →', partTwo);
  }

  function partTwo() {
    el.innerHTML = '';
    const raw = rawCost(chem, prices);
    if (packPrice == null) packPrice = RECIPES[chem].pack;
    const inp = h('input.numin.wide', { type: 'number', inputmode: 'decimal', min: '1', step: '1', value: String(packPrice), 'aria-label': 'Real pack price in dollars per kWh', 'data-pack': '1' });
    const bars = h('div.costbars');
    const line = h('p');
    const draw = () => {
      const share = Math.min(100, Math.round(100 * raw / packPrice));
      bars.innerHTML = '';
      bars.append(h('div.costbar', h('i.raw', { style: { width: share + '%' } }), h('span', `Metals ${dollars(raw)}`)),
        h('div.costbar', h('i.pack', { style: { width: '100%' } }), h('span', `Pack ${dollars(packPrice)}`)));
      line.innerHTML = rich(`Raw materials are only **${share}%** of the pack price. The other **${dollars(Math.max(0, packPrice - raw))} per kWh** comes from somewhere else.`);
    };
    inp.oninput = () => { const v = parseFloat(inp.value); if (Number.isFinite(v) && v > 0) { packPrice = v; draw(); } };
    el.append(h('div.goalbox', h('span.gn', '2/3'), h('div', { html: rich(`A real **${RECIPES[chem].n}** pack sold for about **$${RECIPES[chem].pack} per kWh** on average in 2025 (BloombergNEF). Know a newer price? Type it in.`) })),
      h('label.costlabel', 'Real pack price ($ per kWh) ', inp), h('p.small.pricenote', '⚠️ 2025 average. Check today\'s price.'), bars, line);
    draw();
    nextButton(el, 'Next: where does the rest go? →', partThree);
  }

  function partThree() {
    el.innerHTML = '';
    const vals = Object.fromEntries(GAP_SPLIT.map(g => [g.k, 25]));
    const sumEl = h('b');
    const msg = h('div.statusline.info', 'Move the sliders, then tap Check.');
    const sum = () => GAP_SPLIT.reduce((s, g) => s + vals[g.k], 0);
    const rows = GAP_SPLIT.map(g => {
      const out = h('b.slval', vals[g.k] + '%');
      const r = h('input.range', { type: 'range', min: '0', max: '70', step: '5', value: String(vals[g.k]), 'aria-label': g.n.replace(/^\S+\s/, ''), 'data-gap': g.k });
      r.oninput = () => { vals[g.k] = +r.value; out.textContent = r.value + '%'; sumEl.textContent = sum() + '%'; };
      return h('div.gaprow', h('div.row', { style: { justifyContent: 'space-between' } }, h('span', g.n), out), r, h('div.small.muted', g.d));
    });
    sumEl.textContent = sum() + '%';
    const check = h('button.btn.cyan', 'Check my guess');
    el.append(h('div.goalbox', h('span.gn', '3/3'), h('div', { html: rich('Split the **gap** (pack price minus metals) into these four slices. Your total doesn\'t have to be exactly 100%: we\'ll scale it.') })),
      ...rows, h('div.small', 'Your total: ', sumEl), check, msg);
    check.onclick = () => {
      const s = sum() || 1;
      const err = GAP_SPLIT.reduce((e, g) => e + Math.abs(Math.round(100 * vals[g.k] / s) - g.ref), 0);
      check.remove();
      sfx(err <= 40 ? 'right' : 'tap'); if (err <= 30) confetti(50);
      msg.className = 'statusline ' + (err <= 40 ? 'ok' : 'info');
      msg.textContent = err <= 30 ? '🎯 Spot on! You think like a battery analyst.' : err <= 60 ? '👍 Close! Here\'s a rough real split.' : '🤔 Interesting guess! Here\'s a rough real split.';
      el.insertBefore(h('div.card.gapanswer', h('b', 'A rough real split of the gap'),
        ...GAP_SPLIT.map(g => h('div.row', { style: { justifyContent: 'space-between' } }, h('span', g.n), h('b', { style: { whiteSpace: 'nowrap', textAlign: 'right' } }, `${g.ref}%`, h('div.small.muted', `you: ${Math.round(100 * vals[g.k] / s)}%`)))),
        h('p.small.muted', 'Real numbers change by company, factory and year. Refining is the biggest slice, and the one most people miss.')), msg.nextSibling);
      stepNext(el, true, () => done({ ok: true }));
    };
  }
}
