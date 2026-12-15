import { h, seeded, hashStr } from '../core/ui.js';
import { S, save, dayKey, addXP, addCoins, award, markPlayed, log } from '../core/store.js';
import { sfx, confetti } from '../core/fx.js';
import { say, sparky } from '../core/mascot.js';
import { runQuiz } from './quiz.js';
import { sortGame } from '../games/basic.js';
import { currentLevel } from './map.js';
import { pickFermi, fermiGame } from '../fermi/game.js';
import { go } from '../main.js';

const money = x => x < 1 ? `${Math.round(x * 100)}¢` : `$${x.toFixed(2)}`;
function numOpts(rnd, right, fmt, spread = [0.5, 2, 1.5, 0.25, 3, 10], candidates = null) {
  const set = new Set([fmt(right)]);
  const pool = candidates ? candidates.slice() : spread.map(f => right * f);
  const fallbacks = [0.5, 2, 1.5, 0.25, 3, 4, 5, 10, 0.2];
  let k = 0;
  while (set.size < 4 && k < 40) {
    const v = pool.length ? pool[Math.floor(rnd() * pool.length)] : right * fallbacks[Math.floor(rnd() * fallbacks.length)];
    if (Number.isFinite(v) && v >= 0) set.add(fmt(v));
    k++;
  }
  for (const f of fallbacks) { if (set.size >= 4) break; const v = right ? right * f : f * 3; if (Number.isFinite(v) && v >= 0) set.add(fmt(v)); }
  let bump = 1;
  while (set.size < 4) { set.add(fmt(right + bump)); bump++; }
  return { o: [...set], a: 0 };
}

const APPLIANCES = [['microwave', '🍿', 1200], ['hair dryer', '💇', 1800], ['space heater', '🔥', 1500], ['toaster', '🍞', 900], ['coffee maker', '☕', 1000], ['TV', '📺', 120], ['gaming console', '🎮', 180], ['window AC', '❄️', 1000], ['LED bulb', '💡', 9], ['laptop', '💻', 60], ['vacuum', '🧹', 1200], ['electric kettle', '🫖', 1500]];
const CONDUCT = [['🥄', 'Metal spoon', 'l', 'Metals let electrons move easily.'], ['🪙', 'Coin', 'l', 'Coins are metal, so they conduct.'], ['🧽', 'Dry sponge', 'r', 'Dry sponge is an insulator.'], ['🧱', 'Brick', 'r', 'Brick doesn\'t conduct well.'], ['🔩', 'Steel bolt', 'l', 'Steel is a metal conductor.'], ['🎈', 'Rubber balloon', 'r', 'Rubber is a classic insulator.'], ['📎', 'Paper clip', 'l', 'It\'s steel wire, so it conducts.'], ['🥤', 'Plastic cup', 'r', 'Plastic insulates. That\'s why wires are covered in it.'], ['🌊', 'Salty water', 'l', 'Water with salts and minerals dissolved in it conducts. That\'s why water + electricity is dangerous.'], ['🪵', 'Dry wood', 'r', 'Dry wood is a poor conductor (wet wood is riskier).'], ['🥫', 'Aluminum can', 'l', 'Aluminum is a good conductor. Most big power lines are made of it.'], ['🧤', 'Rubber glove', 'r', 'Rubber gloves insulate. Electricians wear special rated ones.'], ['🍋', 'Lemon', 'l', 'Lemon juice is acidic and conducts a little. You can make a lemon battery.'], ['👓', 'Glass', 'r', 'Glass is an insulator. Many power lines still use glass insulators.']];
const RENEW = [['☀️', 'Solar', 'l', 'Sunlight is always being refilled.'], ['🌬️', 'Wind', 'l', 'Wind keeps blowing, powered by the sun heating the Earth.'], ['🌊', 'Hydropower', 'l', 'Rain refills rivers and reservoirs.'], ['🪨', 'Coal', 'r', 'Coal took millions of years to form. Once burned, it\'s gone.'], ['🔥', 'Natural gas', 'r', 'A fossil fuel from underground.'], ['🛢️', 'Oil', 'r', 'A fossil fuel.'], ['🌋', 'Geothermal', 'l', 'Heat from deep inside the Earth keeps coming.'], ['⚛️', 'Nuclear (uranium)', 'r', 'Uranium is mined and limited, so it\'s not renewable, though it\'s carbon-free.']];

export function dailyPuzzle(key = dayKey()) {
  const rnd = seeded(hashStr('pu' + key));
  const cur = currentLevel();
  const reach = cur ? cur.id : 20;
  const types = ['watts', 'series', 'conduct'];
  if (reach >= 6) types.push('amps', 'cost');
  if (reach >= 8) types.push('fermi'); // "Estimate it" joins once level 7 is done
  if (reach >= 9) types.push('breaker');
  if (reach >= 13) types.push('renew', 'arbitrage');
  if (reach >= 12) types.push('homes');
  if (reach >= 15) types.push('loss');
  if (reach >= 19) types.push('payback');
  const type = types[Math.floor(rnd() * types.length)];
  const qs = [];
  const make = (fn) => { for (let i = 0; i < 3; i++) qs.push(fn(i)); };
  let title, e, kind = 'quiz', sort, fermi;
  if (type === 'watts') {
    title = 'Watt Wizard'; e = '⚡';
    make(i => { const V = [5, 9, 12, 15, 20][Math.floor(rnd() * 5)], A = [1, 1.5, 2, 3, 5][Math.floor(rnd() * 5)]; const W = V * A; const { o, a } = numOpts(rnd, W, x => `${Math.round(x * 10) / 10} W`, [V / W + 1, 0.5, 2, (V + A) / W, 1.5]); return { q: `A charger gives **${V} V** at **${A} A**. How many watts?`, o, a, ex: `Watts = volts × amps = ${V} × ${A} = ${W} W.` }; });
  } else if (type === 'series') {
    title = 'Battery Tower'; e = '🔋';
    make(i => { const flip = i === 2 ? 1 : 0, n = (flip ? 3 : 2) + Math.floor(rnd() * 4); const V = (n - 2 * flip) * 1.5; const { o, a } = numOpts(rnd, V, x => `${Math.round(x * 10) / 10} V`, null, [n * 1.5, (n - 1) * 1.5, (n + 1) * 1.5, 1.5, V + 1.5, Math.max(1.5, V - 1.5), 3, 4.5, 6]); return { q: `You stack **${n}** AA batteries (1.5 V each) in series${flip ? ', but **one is backward**' : ''}. Total volts?`, o, a, ex: flip ? `${n - 1} batteries push forward, 1 pushes back: (${n - 1} − 1) × 1.5 = ${V} V.` : `${n} × 1.5 V = ${V} V. In series, volts add up.` }; });
  } else if (type === 'amps') {
    title = 'Amp Detective'; e = '🔌';
    make(i => { const [n, em, W] = APPLIANCES[Math.floor(rnd() * 8)]; const A = W / 120; const { o, a } = numOpts(rnd, A, x => `${Math.round(x * 10) / 10} A`, [0.5, 2, 120 / A / 10, 3]); return { q: `${em} A **${W} W** ${n} plugs into a 120 V outlet. About how many amps does it pull?`, o, a, ex: `Amps = watts ÷ volts = ${W} ÷ 120 = ${Math.round(A * 10) / 10} A.` }; });
  } else if (type === 'cost') {
    title = 'Bill Detective'; e = '🧾';
    make(i => { const [n, em, W] = APPLIANCES[Math.floor(rnd() * APPLIANCES.length)]; const hrs = (W < 100 ? [10, 20, 30, 50, 100] : [1, 2, 3, 4, 5, 8])[Math.floor(rnd() * (W < 100 ? 5 : 6))]; const kwh = Math.round(W * hrs) / 1000; const cost = kwh * 0.17; const { o, a } = numOpts(rnd, cost, money, [10, 0.1, 2, 0.5, 5, 3]); return { q: `${em} You run a **${W} W** ${n} for **${hrs} hour${hrs > 1 ? 's' : ''}**. At 17¢ per kWh, what does it cost?`, o, a, ex: `${W} W × ${hrs} h = ${kwh} kWh. ${kwh} × $0.17 = ${money(cost)}.` }; });
  } else if (type === 'breaker') {
    title = 'Breaker Brain'; e = '🧰';
    make(i => { const pick2 = [APPLIANCES[Math.floor(rnd() * 5)], APPLIANCES[5 + Math.floor(rnd() * 7)]]; const W = pick2[0][2] + pick2[1][2]; const A = W / 120; const trips = A > 15; return { q: `On one **15 A** circuit you run a ${pick2[0][1]} ${pick2[0][2]} W ${pick2[0][0]} and a ${pick2[1][1]} ${pick2[1][2]} W ${pick2[1][0]} at the same time. Does the breaker trip?`, o: trips ? ['Yes, it trips', 'No, it\'s fine'] : ['No, it\'s fine', 'Yes, it trips'], a: 0, ex: `${W} W ÷ 120 V = ${Math.round(A * 10) / 10} A. ${trips ? 'That\'s over 15 A, so the breaker trips to protect the wires.' : 'That\'s under 15 A, so it\'s OK.'}` }; });
  } else if (type === 'arbitrage') {
    title = 'Battery Trader'; e = '🔋';
    make(i => { const buy = [10, 15, 20, 25][Math.floor(rnd() * 4)], sell = [80, 100, 120, 150][Math.floor(rnd() * 4)], mwh = [2, 4, 8][Math.floor(rnd() * 3)]; const p = mwh * (sell - buy); const { o, a } = numOpts(rnd, p, x => `$${Math.round(x).toLocaleString()}`, [sell / (sell - buy), 0.5, 2, buy / (sell - buy)]); return { q: `A grid battery buys **${mwh} MWh** at noon for **$${buy}/MWh** and sells it at 6 PM for **$${sell}/MWh**. Profit (ignoring losses)?`, o, a, ex: `${mwh} × ($${sell} − $${buy}) = $${p.toLocaleString()}. Buy low at midday, sell high at the evening peak.` }; });
  } else if (type === 'homes') {
    title = 'Homes Powered'; e = '🏘️';
    make(i => { const mw = [1, 2, 5, 10][Math.floor(rnd() * 4)], cf = [[20, 'solar farm'], [35, 'wind farm'], [90, 'nuclear unit']][Math.floor(rnd() * 3)]; const mwh = Math.round(mw * 8760 * cf[0] / 100); const homes = Math.round(mwh / 10.5); const { o, a } = numOpts(rnd, homes, x => `about ${Math.round(x).toLocaleString()}`, [10, 0.1, 3, 0.3]); return { q: `A **${mw} MW** ${cf[1]} runs at about **${cf[0]}%** of full power on average, making ${mwh.toLocaleString()} MWh a year. A US home uses about 10.5 MWh a year. How many homes is that?`, o, a, ex: `${mwh.toLocaleString()} MWh ÷ 10.5 MWh per home ≈ ${homes.toLocaleString()} homes.` }; });
  } else if (type === 'loss') {
    title = 'Line Loss Lab'; e = '🗼';
    make(i => { const L = [4, 8, 12, 16][Math.floor(rnd() * 4)], k = [2, 2, 3][i % 3]; const nl = L / (k * k); const { o, a } = numOpts(rnd, nl, x => `about ${Math.round(x * 10) / 10}%`, [k * k, k, 2]); return { q: `A power line loses **${L}%** of its power as heat. Engineers raise its voltage **${k}×** and send the same power. About how much is lost now?`, o, a, ex: `${k}× the voltage means 1/${k} the current. Heat loss depends on current squared, so it drops to 1/${k * k}: ${L}% ÷ ${k * k} ≈ ${Math.round(nl * 10) / 10}%.` }; });
  } else if (type === 'payback') {
    title = 'Payback Pro'; e = '💵';
    make(i => { const cost = [100, 200, 300, 500, 800][Math.floor(rnd() * 5)] * 1000, yrs = [4, 5, 8, 10][Math.floor(rnd() * 4)]; const profit = cost / yrs; const { o, a } = numOpts(rnd, yrs, x => `${Math.round(x * 10) / 10} years`, [2, 0.5, 1.5, 10]); return { q: `A solar project costs **$${cost.toLocaleString()}** and earns **$${profit.toLocaleString()}** profit a year. What's the payback period?`, o, a, ex: `$${cost.toLocaleString()} ÷ $${profit.toLocaleString()} per year = ${yrs} years.` }; });
  } else if (type === 'fermi') {
    title = 'Estimate it'; e = '🎯'; kind = 'fermi';
    fermi = pickFermi(rnd);
  } else if (type === 'conduct') {
    title = 'Conductor or Insulator?'; e = '🧪'; kind = 'sort';
    const pool = CONDUCT.slice().sort(() => rnd() - 0.5).slice(0, 7);
    sort = { left: 'Conductor', right: 'Insulator', text: 'Does electricity flow through it easily? Swipe **left for conductor**, **right for insulator**.', items: pool.map(([em, t, side, why]) => ({ e: em, t, side, why })) };
  } else {
    title = 'Refills or Runs Out?'; e = '♻️'; kind = 'sort';
    sort = { left: 'Renewable', right: 'Not renewable', text: 'Does the energy source naturally refill? Swipe.', items: RENEW.slice().sort(() => rnd() - 0.5).map(([em, t, side, why]) => ({ e: em, t, side, why })) };
  }
  return { key, type, title, e, kind, qs, sort, fermi };
}

export function dailyScreen(view) {
  const key = dayKey();
  const P = dailyPuzzle(key);
  const rec = S.daily[key];
  view.append(h('h1', '🧩 Daily challenge'));
  if (rec?.done) {
    const t = new Date(); const mid = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1);
    const mins = Math.round((mid - t) / 60000);
    view.append(h('div.card.center.stack', sparky('party', 96), h('h2', `✅ ${P.e} ${P.title}: done.`), h('p', `You scored ${rec.score}/${rec.total}.`),
      h('div.bigstat', `${Math.floor(mins / 60)}h ${mins % 60}m`), h('p.muted', 'until tomorrow\'s brand-new puzzle. Each one only lives for a day.'),
      h('button.btn', { onclick: () => go('#/map') }, 'Back to the journey')));
    streakStrip(view);
    return;
  }
  const intro = h('div.stack',
    h('div.card.center', h('div', { style: { fontSize: '4rem' } }, P.e), h('h2', P.title), h('span.pill.y', '⏳ Only available today'), h('p.muted', 'Solve it for +30 coins and +30 XP.')),
    say('A fresh puzzle every day. Miss a day? No worries, there\'s always a new one tomorrow.', 'happy', 52),
    h('button.btn', { onclick: start }, 'Start today\'s puzzle →'));
  view.append(intro);
  streakStrip(view);
  function start() {
    document.body.classList.add('fullscreen');
    view.innerHTML = '';
    const body = h('div');
    view.append(h('div.lessontop', h('button.iconbtn', { 'aria-label': 'Close', onclick: () => go('#/map') }, '✕'), h('b', `${P.e} ${P.title}`)), body);
    const finish = (score, total) => {
      S.daily[key] = { done: true, score, total }; save();
      addCoins(30); addXP(30); markPlayed(); log('daily', { score, total });
      award('daily1');
      if (Object.values(S.daily).filter(x => x.done).length >= 7) award('daily7');
      confetti(100); sfx('win');
      body.innerHTML = '';
      body.append(h('div.stack.fadein.center', { style: { marginTop: '6vh' } }, sparky('party', 100), h('h1', `${score}/${total}!`), h('p', 'Daily challenge complete'),
        h('div.row', { style: { justifyContent: 'center' } }, h('span.pill.y', '+30 coins'), h('span.pill.y', '+30 XP')), h('p.muted', 'Come back tomorrow for a brand-new one.'),
        h('button.btn.green', { onclick: () => go('#/map') }, 'Done →')));
    };
    if (P.kind === 'sort') sortGame(body, P.sort, r => finish(r.score, r.total));
    else if (P.kind === 'fermi') fermiGame(body, P.fermi, r => finish(r.score, r.total));
    else runQuiz(body, P.qs.map((q, i) => ({ ...q, id: 'daily' + i })), { label: 'Daily', mode: 'review', onFinish: s => finish(s, P.qs.length) });
  }
}

function streakStrip(view) {
  const days = new Set(S.streak.days || []);
  const t = Math.round(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 864e5);
  const cal = h('div.daycal');
  for (let i = 13; i >= 0; i--) { const d = t - i; const dt = new Date(d * 864e5); cal.appendChild(h('div' + (days.has(d) ? '.hit' : '') + (i === 0 ? '.today' : ''), days.has(d) ? '🔥' : String(dt.getUTCDate()))); }
  view.append(h('div.sectiontitle', h('h3', '🔥 Last 2 weeks')), cal);
}
