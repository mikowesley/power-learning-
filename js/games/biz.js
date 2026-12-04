// Stage 5 games: rate case, solar project planner, and the final tycoon game.
import { h, rich, toast, countUp } from '../core/ui.js';
import { sfx, buzz, confetti, bulbBurst } from '../core/fx.js';

import { nextButton, helper } from './assist.js';
const nextBtn = (box, last, fn) => nextButton(box, last ? 'Next: the quiz! →' : 'Next →', fn);
const money = k => (k < 0 ? '−$' : '$') + (Math.abs(k) >= 1000 ? (Math.abs(k) / 1000).toFixed(2).replace(/\.?0+$/, '') + 'M' : Math.round(Math.abs(k)) + 'k');

// ---------- Rate case ----------
const RC = [
  { k: 'poles', e: '🪵', n: 'Replace 5,000 old wooden poles', cost: 40, ok: true, rel: 2, why: 'Approved: old poles fail in storms. Clearly needed.' },
  { k: 'storm', e: '🌪️', n: 'Storm-harden lines (bury some, trim trees)', cost: 60, ok: true, rel: 3, why: 'Approved: fewer outages for customers.' },
  { k: 'meters', e: '📟', n: 'Smart meters for every home', cost: 30, ok: true, rel: 1, why: 'Approved: faster outage detection and time-of-use rates.' },
  { k: 'hq', e: '🏰', n: 'Fancy new headquarters with a rooftop pool', cost: 50, ok: false, rel: 0, why: 'REJECTED: not "prudent." Customers shouldn\'t pay for luxuries.' },
  { k: 'ads', e: '📺', n: 'TV ads about how great the utility is', cost: 10, ok: false, rel: 0, why: 'REJECTED: image ads usually can\'t be charged to customers.' },
  { k: 'sub', e: '⚡', n: 'Substation for a new data center (paid by the data center)', cost: 45, ok: true, rel: 1, dc: true, why: 'Approved: and the data center pays, so homes don\'t.' },
];
export function rateCaseGame(el, cfg, done) {
  const box = h('div.stack'); el.appendChild(box);
  const pick = new Set();
  box.append(h('div.goalbox', h('span.gn', '⚖️'), h('div', { html: 'You\'re a utility CEO. Propose investments to the state <b>public utility commission</b>. You earn about a <b>10% return</b> on approved investments. Goal: earn <b>$12M+ a year</b> without raising home bills more than <b>$8 a month</b>.' })));
  const list = h('div.list');
  const res = h('div.gridstat');
  const msg = h('div.statusline.info', 'Tap investments to add them to your proposal ($ millions).');
  const go = h('button.btn', '📨 Submit to the commission');
  box.append(list, res, msg, go);
  let rcDone = false;
  const help = helper(box, {
    showMe: () => { pick.clear(); ['poles', 'storm', 'meters', 'sub'].forEach(k => pick.add(k)); draw(); go.classList.add('glowhint'); msg.className = 'statusline info'; msg.textContent = '💡 Propose only useful, "prudent" investments: poles, storm hardening, smart meters and the data center substation. Now submit!'; },
    skip: () => { rcDone = true; go.remove(); msg.className = 'statusline info'; msg.textContent = '⏭️ Skipped. Regulators approve useful investments (poles, storm hardening, meters) and reject luxuries like a fancy headquarters. The utility earns about 10% a year on what\'s approved.'; nextBtn(box, false, () => done({ ok: true })); },
  });
  const calc = (onlyOk) => { let base = 0, bill = 0, rel = 0; RC.forEach(o => { if (!pick.has(o.k) || (onlyOk && !o.ok)) return; base += o.cost; if (!o.dc) bill += o.cost * 0.06; rel += o.rel; }); return { base, profit: base * 0.1, bill, rel }; };
  function draw() {
    list.innerHTML = '';
    RC.forEach(o => list.appendChild(h('button.li', { style: pick.has(o.k) ? { borderColor: 'var(--yellow)', background: 'var(--card2)' } : {}, onclick: () => { pick.has(o.k) ? pick.delete(o.k) : pick.add(o.k); sfx('click'); draw(); } },
      h('span.le', o.e), h('div.lx', h('b', o.n), h('span', `$${o.cost}M investment`)), h('span.check' + (pick.has(o.k) ? '.on' : ''), pick.has(o.k) ? '✓' : ''))));
    const c = calc(false);
    res.innerHTML = '';
    res.append(h('div', h('b', `$${c.base}M`), h('span', 'proposed')), h('div', h('b', `$${c.profit.toFixed(1)}M`), h('span', 'yearly profit if approved')), h('div', h('b', `+$${c.bill.toFixed(1)}`), h('span', 'per home, per month')));
  }
  go.onclick = () => {
    if (rcDone) return;
    if (!pick.size) { sfx('wrong'); msg.className = 'statusline warn'; msg.textContent = 'Pick at least one investment first.'; help.miss(); return; }
    const c = calc(true);
    const notes = RC.filter(o => pick.has(o.k)).map(o => `${o.ok ? '✅' : '❌'} ${o.n}: ${o.why}`);
    const win = c.profit >= 12 && c.bill <= 8;
    sfx(win ? 'win' : 'wrong'); if (win) confetti(70);
    msg.className = 'statusline ' + (win ? 'ok' : 'warn');
    msg.innerHTML = `<div style="text-align:left">${notes.map(n => `<div style="margin:4px 0">${n}</div>`).join('')}<div style="margin-top:8px"><b>Approved: $${c.base}M → $${c.profit.toFixed(1)}M/yr profit, +$${c.bill.toFixed(1)}/mo per home.</b> ${win ? 'Deal! You earn money by investing in useful things, and the regulator protects customers.' : c.profit < 12 ? 'Not enough approved investment to hit $12M.' : 'Bills would rise too much. Drop something.'}</div></div>`;
    if (win) { rcDone = true; help.finish(); go.remove(); nextBtn(box, false, () => done({ ok: true })); }
    else help.miss();
  };
  draw();
}

// ---------- Solar project planner ----------
const SITES = [{ k: 'sw', e: '🌵', n: 'Sunny Southwest', y: 1700 }, { k: 'ma', e: '🏙️', n: 'Mid-Atlantic', y: 1250 }, { k: 'nw', e: '🌧️', n: 'Pacific Northwest', y: 1050 }];
const DEALS = [{ k: 'nem', e: '🔁', n: 'Net metering', p: 0.15, d: 'Exports credited at the retail price, about 15¢/kWh (rules vary by state)' }, { k: 'nb', e: '📉', n: 'Net billing', p: 0.10, d: 'Half used on site (15¢), half exported for about 5¢: averages ~10¢' }, { k: 'ppa', e: '📜', n: '20-year PPA', p: 0.12, d: 'Sell every kWh to the building owner at a fixed 12¢' }];
const CREDITS = [{ k: 'itc', e: '🏁', n: 'Finish by end of 2027 and claim the 30% business credit', f: 0.7, d: 'Possible for a small fast project that meets all the rules' }, { k: 'none', e: '🚫', n: 'No federal credit', f: 1, d: 'Slower project, or one that misses the deadline' }];
export function projectGame(el, cfg, done) {
  const box = h('div.stack'); el.appendChild(box);
  const st = { site: null, deal: null, credit: null };
  let changedPick = false;
  box.append(h('div.goalbox', h('span.gn', '🌞'), h('div', { html: 'Plan a <b>100 kW</b> solar system on a warehouse roof. It costs <b>$200,000</b> to build ($2/watt) and <b>$2,000 a year</b> to maintain. Get the <b>payback under 8 years</b>.' })));
  const sec = (title, arr, key) => { const wrap = h('div', h('b', title)); const row = h('div.list', { style: { marginTop: '6px' } }); arr.forEach(o => row.appendChild(h('button.li', { 'data-k': o.k, onclick: () => { if (won) return; st[key] = o; changedPick = true; sfx('click'); draw(); } }, h('span.le', o.e), h('div.lx', h('b', o.n), h('span', o.d || `${o.y.toLocaleString()} kWh per kW each year`)), h('span.check')))); wrap.appendChild(row); return [wrap, row]; };
  const [w1, r1] = sec('📍 Pick a site', SITES, 'site'), [w2, r2] = sec('🤝 How you\'ll sell the power', DEALS, 'deal'), [w3, r3] = sec('🧾 Federal tax credit', CREDITS, 'credit');
  const res = h('div.card');
  const msg = h('div.statusline.info', 'Make a pick in each section.');
  box.append(w1, w2, w3, res, msg);
  let won = false;
  const help = helper(box, {
    showMe: () => { st.site = SITES[0]; st.deal = DEALS[0]; st.credit = CREDITS[0]; sfx('click'); draw(); },
    skip: () => { won = true; msg.className = 'statusline info'; msg.textContent = '⏭️ Skipped. Sunny site + net metering + the 30% credit = about 6 years. More sun, better prices and incentives all shrink payback.'; nextBtn(box, false, () => done({ ok: true })); },
  });
  function draw() {
    [[r1, 'site'], [r2, 'deal'], [r3, 'credit']].forEach(([r, k]) => [...r.children].forEach(b => { const on = st[k]?.k === b.dataset.k; b.style.borderColor = on ? 'var(--yellow)' : ''; const c = b.querySelector('.check'); c.classList.toggle('on', on); c.textContent = on ? '✓' : ''; }));
    if (!st.site || !st.deal || !st.credit) { res.innerHTML = '<span class="muted">Your numbers will show up here.</span>'; return; }
    const kwh = 100 * st.site.y, rev = kwh * st.deal.p, profit = rev - 2000, cost = 200000 * st.credit.f, pb = cost / profit;
    res.innerHTML = '';
    res.append(h('div.gridstat', h('div', h('b', Math.round(kwh / 1000) + 'k kWh'), h('span', 'made per year')), h('div', h('b', '$' + Math.round(profit).toLocaleString()), h('span', 'profit per year')), h('div', h('b', { style: { color: pb <= 8 ? 'var(--green)' : 'var(--red)' } }, pb.toFixed(1) + ' yrs'), h('span', 'payback'))),
      h('p.small.muted', { style: { margin: '8px 0 0' } }, `Payback = upfront cost $${Math.round(cost).toLocaleString()} ÷ profit $${Math.round(profit).toLocaleString()}/yr. Panels usually last 25+ years, so everything after payback is profit.`));
    if (pb <= 8 && !won) { won = true; help.finish(); sfx('win'); confetti(60); msg.className = 'statusline ok'; msg.textContent = '✨ Under 8 years! More sun, better prices and incentives all shrink payback. Real developers run these numbers for every site.'; nextBtn(box, false, () => done({ ok: true })); }
    else if (!won) { msg.className = 'statusline warn'; msg.textContent = `${pb.toFixed(1)} years is too long. Try more sun, a better deal, or the tax credit.`; if (changedPick) help.miss(); }
    changedPick = false;
  }
  draw();
}

// ---------- Final: Solar Tycoon ----------
const PROJ = {
  roof: { e: '🏢', n: 'Rooftop solar for a business', cost: 200, rev: 26, mw: 0.1, build: 1, d: '$200k · earns ~$26k/yr' },
  comm: { e: '🌾', n: 'Community solar farm (2 MW)', cost: 2400, rev: 330, mw: 2, build: 2, d: '$2.4M · earns ~$330k/yr · 2-year build' },
  batt: { e: '🔋', n: 'Battery (1 MW / 4 MWh)', cost: 1000, rev: 170, mw: 1, build: 1, d: '$1M · earns ~$170k/yr selling at the evening peak' },
  micro: { e: '🏥', n: 'Hospital microgrid', cost: 900, rev: 120, mw: 0.5, build: 1, d: '$900k · earns ~$120k/yr · keeps a hospital on in blackouts' },
};
const EVENTS = [
  null,
  { e: '📰', t: 'A local bakery wants solar on its roof. Good first customer!', ch: [{ t: 'Great, noted!', fx: s => s }] },
  { e: '🌩️', t: 'A hailstorm hits! Panels can crack.', ch: [{ t: 'We have insurance ($20k/yr from now on)', fx: s => { s.ins = true; return s; } }, { t: 'Risk it: repair costs if damaged', fx: s => { const n = s.assets.filter(a => a.k === 'roof' || a.k === 'comm').length; s.cash -= n * 60; s.log = n ? `Hail damage: −${money(n * 60)}` : 'Lucky! Nothing was damaged.'; return s; } }] },
  { e: '🤖', t: 'An AI data center is moving to town! It wants a 15-year PPA for clean power, but only if you can deliver at night too.', ch: [{ t: 'Sign it (needs a battery + a solar farm)', fx: s => { const ok = s.assets.some(a => a.k === 'batt') && s.assets.some(a => a.k === 'comm'); if (ok) { s.dc = true; s.log = '🤝 PPA signed! +$300k/yr from the data center.'; } else { s.rep -= 1; s.log = '😬 You couldn\'t deliver night power. Deal lost and reputation dinged.'; } return s; } }, { t: 'Not yet, we\'re too small', fx: s => { s.log = 'They\'ll sign with someone else for now.'; return s; } }] },
  { e: '🔥', t: 'Heat wave! Prices spike in the evening peak.', ch: [{ t: 'Sell everything we can!', fx: s => { const b = s.assets.filter(a => a.k === 'batt').length; s.cash += b * 150; s.log = b ? `Batteries cashed in: +${money(b * 150)}` : 'No batteries to sell from. Missed out!'; return s; } }] },
  { e: '📉', t: 'The state cuts net metering credits for new rooftop projects. Rooftop earnings drop 25%.', ch: [{ t: 'Switch new rooftops to PPAs', fx: s => { s.log = 'Smart move: PPA prices are locked in.'; return s; } }] },
  { e: '🌑', t: 'A big storm knocks out the grid for a day!', ch: [{ t: 'Activate microgrids', fx: s => { const m = s.assets.some(a => a.k === 'micro'); if (m) { s.rep += 2; s.cash += 100; s.log = '🏥 The hospital stayed lit! Bonus contract: +$100k and great reputation.'; } else { s.log = 'No microgrid this time. The town remembers who kept the lights on.'; } return s; } }] },
  { e: '🏦', t: 'Interest rates rise. Your loans get pricier.', ch: [{ t: 'Pay down part of the loan ($300k)', fx: s => { if (s.loan > 0 && s.cash >= 300) { s.cash -= 300; s.loan = Math.max(0, s.loan - 300); s.log = 'Loan reduced and rate locked at 7%.'; } else { s.rate = 0.09; s.log = 'Nothing to pay down. Interest is now 9%.'; } return s; } }, { t: 'Keep the cash', fx: s => { s.rate = 0.09; s.log = 'Interest is now 9%.'; return s; } }] },
  { e: '🏁', t: 'Last year! Investors are watching your company\'s value.', ch: [{ t: 'Let\'s finish strong', fx: s => s }] },
];
export function tycoonGame(el, cfg, done) {
  const GOAL = 5000, YEARS = 8;
  let s = { year: 1, cash: 1500, loan: 0, rate: 0.07, assets: [], rep: 3, dc: false, ins: false, log: '', built: 0 };
  const box = h('div.stack'); el.appendChild(box);
  const value = () => s.cash - s.loan + s.assets.reduce((v, a) => v + PROJ[a.k].cost * (a.ready ? 1 : 0.8), 0);
  const yearly = () => s.assets.filter(a => a.ready).reduce((v, a) => v + PROJ[a.k].rev * (a.k === 'roof' && s.year > 5 && a.y > 5 ? 0.75 : 1), 0) + (s.dc ? 300 : 0) - (s.ins ? 20 : 0) - s.loan * s.rate - 30;
  function render(phase) {
    box.innerHTML = '';
    const mw = s.assets.reduce((v, a) => v + PROJ[a.k].mw, 0);
    box.append(h('div.card', { style: { background: 'linear-gradient(160deg,#1FA35C,#0E5C33)' } },
      h('div.row', { style: { justifyContent: 'space-between' } }, h('h2', { style: { margin: 0 } }, `☀️ Year ${s.year} of ${YEARS}`), h('span.pill', `Goal: ${money(GOAL)} value`)),
      h('div.bar', { style: { height: '14px', margin: '10px 0 4px' } }, h('i', { style: { width: Math.min(100, Math.max(0, value() / GOAL * 100)) + '%' } })),
      h('div.small', `Company value ${money(value())} · reputation ${'⭐'.repeat(Math.max(0, Math.min(5, s.rep)))}`)),
      h('div.gridstat', h('div', h('b', money(s.cash)), h('span', 'cash')), h('div', h('b', money(yearly())), h('span', 'profit / year')), h('div', h('b', mw.toFixed(1) + ' MW'), h('span', `${s.assets.length} projects`))));
    if (s.loan) box.appendChild(h('div.small.muted.center', `🏦 Loan: ${money(s.loan)} at ${Math.round(s.rate * 100)}%`));
    if (s.assets.length) box.appendChild(h('div.choices', { style: { justifyContent: 'center' } }, s.assets.map(a => h('span.pill' + (a.ready ? '.g' : ''), `${PROJ[a.k].e} ${a.ready ? '' : '🚧'}`))));
    if (phase === 'event') {
      const E = EVENTS[s.year];
      box.append(h('div.card.glow', h('div', { style: { fontSize: '2.4rem' } }, E.e), h('p', { style: { fontWeight: 800 } }, E.t)), ...E.ch.map(c => h('button.btn.ghost', { onclick: () => { s.log = ''; s = c.fx(s); sfx('click'); render('build'); } }, c.t)));
    } else if (phase === 'build') {
      if (s.log) box.appendChild(h('div.statusline.info', s.log));
      box.appendChild(h('b', '🏗️ Build this year (as many as you can afford):'));
      Object.entries(PROJ).forEach(([k, p]) => box.appendChild(h('button.li', { onclick: () => {
        if (s.cash < p.cost) { toast(`Not enough cash. Take a loan or wait for profits.`); sfx('wrong'); return; }
        s.cash -= p.cost; s.assets.push({ k, left: p.build, ready: false, y: s.year }); s.built++; sfx('place'); buzz(10); render('build');
      } }, h('span.le', p.e), h('div.lx', h('b', p.n), h('span', p.d)), h('span.pill.y', money(p.cost)))));
      const canBorrow = Math.min(500, 2000 - s.loan);
      box.appendChild(h('div.row', h('button.btn.ghost.small', { onclick: () => { if (canBorrow <= 0) { toast('🏦 The bank says no more loans (max $2M).'); return; } s.loan += canBorrow; s.cash += canBorrow; sfx('coin'); render('build'); } }, `🏦 Borrow ${money(canBorrow || 500)}`), h('button.btn.small', { onclick: endYear }, 'End year ▶')));
    }
  }
  function endYear() {
    s.assets.forEach(a => { if (!a.ready) { a.left--; if (a.left <= 0) a.ready = true; } });
    const p = yearly();
    s.cash += p;
    sfx(p >= 0 ? 'coin' : 'wrong');
    if (s.cash < 0) {
      if (s.loan < 2000) { const need = Math.min(2000 - s.loan, Math.ceil(-s.cash / 100) * 100); s.loan += need; s.cash += need; toast(`🏦 Cash ran short. The bank lent you ${money(need)}.`); }
      if (s.cash < 0) return finish(false, 'Out of cash! Too many projects before they earned money.');
    }
    s.year++;
    if (s.year > YEARS) return finish(value() >= GOAL);
    toast(`📅 Year ${s.year - 1} done: ${p >= 0 ? '+' : ''}${money(p)} profit`);
    render('event');
  }
  function finish(win, why) {
    box.innerHTML = '';
    const v = value();
    if (win) { sfx('levelup'); confetti(200); }
    else sfx('wrong');
    box.append(h('div.card.center.stack', h('div', { style: { fontSize: '4rem' } }, win ? '👑' : '🌱'), h('h2', win ? 'You built a power company!' : 'Not quite a tycoon yet'),
      h('div.bigstat', money(v)), h('p.muted', why || (win ? `Company value after ${YEARS} years, from a $1.5M start. ${s.assets.length} projects, ${s.dc ? 'an AI data center contract, ' : ''}and the lights stayed on.` : `Goal: ${money(GOAL)}. Tip: build early so projects earn for more years, use loans wisely, and pair batteries with solar for the big data center deal.`))));
    if (win) nextBtn(box, true, () => done({ ok: true }));
    else {
      const again = h('button.btn', '🔁 Play again'); again.onclick = () => { el.innerHTML = ''; tycoonGame(el, cfg, done); }; box.appendChild(again);
      const help = helper(box, {
        showMe: () => { box.querySelector('.tips')?.remove(); box.insertBefore(h('div.card.tips', { html: '<b>💡 A winning plan:</b><br>Year 1: borrow $1M, then build the community solar farm and a battery.<br>Year 3: sign the AI data center deal (you\'ll have both!).<br>Every year after: build a battery when you have $1M+, and rooftops with spare cash.<br>Take hail insurance.' }), again); },
        skip: () => { box.querySelector('.tips')?.remove(); again.remove(); box.appendChild(h('p.muted', '⏭️ Skipped. You can replay Solar Tycoon anytime from the Sandbox.')); nextBtn(box, true, () => done({ ok: true })); },
      });
      help.show();
    }
  }
  box.append(h('div.goalbox', h('span.gn', '🏆'), h('div', { html: `Start a solar company with <b>$1.5M</b> from investors. Each year: handle a surprise, then build projects. Grow your company value to <b>${money(GOAL)}</b> in <b>${YEARS} years</b> without running out of cash.` })));
  const start = h('button.btn', '🚀 Start my company'); start.onclick = () => { sfx('whoosh'); render('event'); };
  box.appendChild(start);
}
