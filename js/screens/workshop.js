// Workshop: hub, build runner, finish screen (stars, Real world card, share card).
import { h, toast, modal, countUp, seeded, hashStr } from '../core/ui.js';
import { S, save, addXP, addCoins, award, markPlayed, log, emit, dayKey, levelDone } from '../core/store.js';
import { sfx, buzz, confetti, coinFly } from '../core/fx.js';
import { say, sparky } from '../core/mascot.js';
import { levelById } from '../data/levels.js';
import { BUILDS, buildByN, UNLOCKS } from '../workshop/builds.js';
import { createBench } from '../workshop/bench.js';
import { money } from '../workshop/parts.js';
import { nextButton, helper } from '../games/assist.js';
import { go } from '../main.js';

const W = () => (S.workshop ||= { builds: {} });
export function buildState(b) {
  if (!levelDone(b.level)) return { open: false, why: `Finish level ${b.level}: ${levelById(b.level)?.title}` };
  if (b.n > 1 && !W().builds[b.n - 1]) return { open: false, why: `Finish build ${b.n - 1} first` };
  return { open: true };
}
const starStr = n => '⭐'.repeat(n) + '☆'.repeat(3 - n);

export function workshopScreen(view, sub, arg) {
  if (sub === 'b') return runBuild(view, +arg);
  if (sub === 'sandbox') return sandbox(view);
  if (sub === 'daily') return dailyFix(view);
  if (sub === 'bench') return import('../bench/freebench.js').then(m => m.freeBench(view));
  hub(view);
}

function hub(view) {
  const done = BUILDS.filter(b => W().builds[b.n]);
  const stars = done.reduce((s, b) => s + (W().builds[b.n].stars || 0), 0);
  const next = BUILDS.find(b => !W().builds[b.n] && buildState(b).open);
  view.append(
    h('div.row', { style: { justifyContent: 'space-between', alignItems: 'flex-end' } }, h('h1', { style: { margin: 0 } }, '🛠️ Workshop'), h('span.pill.y', `${done.length}/16 builds · ${stars}⭐`)),
    h('div', { style: { height: '10px' } }),
    say(next ? `Grab your tools! Next build: <b>${next.e} ${next.title}</b>. Tap a part, tap where it goes, then hit <b>POWER ON</b>.` : done.length ? 'Nice work, builder! New builds unlock as you finish levels in your journey.' : 'Builds unlock as you finish levels. Finish <b>Level 1: The light bulb</b> to open your first build!', 'happy', 56),
    h('div', { style: { height: '14px' } }),
    h('button.li', { 'data-go': 'bench', style: { marginBottom: '12px', borderColor: '#3D7DA3' }, onclick: () => { sfx('tap'); go('#/workshop/bench'); } }, h('span.le', '🔬'), h('div.lx', h('b', 'New: the electronics bench'), h('span', 'A real breadboard, real parts, a real multimeter')), h('span', '▶️')));
  const list = h('div.list');
  BUILDS.forEach(b => {
    const st = buildState(b), rec = W().builds[b.n];
    const row = h('button.li.buildrow' + (st.open ? '' : '.lockedrow'), { 'aria-label': `Build ${b.n}: ${b.title}` },
      h('span.le.buildnum', b.e),
      h('div.lx', h('b', `${b.n}. ${b.title}`), h('span', rec ? `${starStr(rec.stars)}  ·  tap to replay` : st.open ? (b.pitch || '') : `🔒 ${st.why}`)),
      h('span', rec ? '✅' : st.open ? '▶️' : '🔒'));
    row.onclick = () => { sfx('tap'); if (st.open) go('#/workshop/b/' + b.n); else toast(`🔒 ${st.why}`); };
    list.appendChild(row);
  });
  view.appendChild(list);
  view.append(h('div.sectiontitle', h('h3', '🧪 Also in the Workshop')),
    h('div.tiles',
      h('button.tile', { onclick: () => { sfx('tap'); if (done.length >= 3) go('#/workshop/sandbox'); else toast('🔒 Finish 3 builds to unlock the Workshop Sandbox.'); } }, h('div.te', '🧪'), h('div', h('b', 'Sandbox'), h('span', done.length >= 3 ? 'Build anything!' : `After 3 builds (${done.length}/3)`))),
      h('button.tile', { onclick: () => { sfx('tap'); if (W().builds[3]) go('#/workshop/daily'); else toast('🔒 Finish build 3 (Fix a broken lamp) to unlock the Daily Fix.'); } }, h('div.te', '🩺'), h('div', h('b', 'Daily Fix'), h('span', !W().builds[3] ? 'After build 3' : W().daily?.[dayKey()] ? 'Done today ✅' : 'New broken build today!')))));
}

function runBuild(view, n) {
  const b = buildByN(n);
  if (!b || !buildState(b).open) { go('#/workshop'); return; }
  document.body.classList.add('fullscreen');
  let step = 0, skippedAny = false;
  const data = {};
  const bar = h('i');
  const top = h('div.lessontop', h('button.iconbtn', { 'aria-label': 'Close build', onclick: () => { sfx('tap'); go('#/workshop'); } }, '✕'), h('div.progress', bar), h('span.pill.y', `${b.e} ${b.n}/16`));
  const body = h('div');
  view.append(top, body);

  function intro() {
    body.innerHTML = '';
    body.append(h('div.stack.fadein', { style: { marginTop: '3vh' } },
      h('div.center', h('span.pill.y', `🛠️ Workshop build ${b.n}`)),
      h('div.center', { style: { fontSize: '5.5rem', lineHeight: 1.1 } }, b.e),
      h('h1.center', b.title),
      say(b.pitch, 'happy', 64),
      h('div.card.small', h('b', '⭐ Earn up to 3 stars'), h('div', '1. It works  ·  2. It works efficiently  ·  3. It stays under budget' + (b.budget ? ` (${money(b.budget)})` : ''))),
      h('button.btn', { onclick: () => { sfx('whoosh'); showStep(); } }, 'Open the workbench 🛠️')));
  }
  function showStep() {
    const st = b.steps[step];
    bar.style.width = (step / b.steps.length) * 100 + '%';
    body.innerHTML = '';
    window.scrollTo(0, 0);
    const area = h('div');
    const after = h('div');
    body.append(h('div.goalbox', h('span.gn', `${step + 1}/${b.steps.length}`), h('div', h('b', st.title), h('div', { html: st.text }))), area, after);
    let finished = false;
    const ctx = {
      data,
      done(skipped) {
        if (finished) return; finished = true;
        if (skipped) skippedAny = true;
        if (!skipped) { sfx('win'); buzz([20, 30, 20]); }
        nextButton(after, step + 1 < b.steps.length ? 'Next →' : 'Finish the build! 🏁', () => { step++; if (step < b.steps.length) showStep(); else finish(); });
      },
      help({ showMe }) { return helper(after, { showMe, skip: () => { toast('⏭️ Step skipped'); ctx.done(true); } }); },
      say(html) { area.prepend(say(html, 'happy', 44)); },
    };
    st.run(area, ctx);
  }

  function finish() {
    bar.style.width = '100%';
    const s = b.stars(data);
    const works = !skippedAny;
    const got = [works, works && s.eff, works && s.budget];
    const stars = got.filter(Boolean).length;
    const prev = W().builds[b.n];
    const first = !prev;
    const gain = Math.max(0, stars - (prev?.stars || 0));
    const xp = first ? 60 + stars * 20 : 10 + gain * 20;
    const coins = first ? 25 + stars * 10 : gain * 10;
    W().builds[b.n] = { stars: Math.max(stars, prev?.stars || 0), at: prev?.at || Date.now(), last: Date.now(), plays: (prev?.plays || 0) + 1 };
    save(); addXP(xp); if (coins) addCoins(coins); markPlayed(); log('build', { n: b.n, stars });
    award('wfirst');
    if (stars === 3) award('w3star');
    if (Object.keys(W().builds).length >= 3) award('wbuilder3');
    emit('stats');
    body.innerHTML = '';
    const xpEl = h('div.bigstat', '0'), coinEl = h('div.bigstat', '0');
    const rows = [
      ['It works', works, works ? 'Every step done.' : 'You skipped a step. Replay to earn this star.'],
      ['Works efficiently', got[1], s.effNote],
      ['Under budget', got[2], s.budgetNote],
    ];
    body.append(h('div.stack.fadein', { style: { marginTop: '2vh' } },
      h('div.center', sparky(stars === 3 ? 'party' : 'happy', 92)),
      h('h1.center', `${b.e} ${b.title}: built!`),
      h('div.starrow.center', [0, 1, 2].map(i => h('span' + (got[i] ? '' : '.off'), { style: { animationDelay: (0.2 + i * 0.25) + 's' } }, '⭐'))),
      h('div.card', rows.map(([t, ok, note]) => h('div.snapstep', h('span', ok ? '⭐' : '☆'), h('div', h('b', t), h('div.small.muted', note || ''))))),
      h('div.row', { style: { justifyContent: 'center', gap: '24px' } },
        h('div.center', h('div.small.muted', 'XP'), h('div.row', { style: { gap: '4px' } }, h('span', '⚡'), xpEl)),
        h('div.center', h('div.small.muted', 'Coins'), h('div.row', { style: { gap: '4px' } }, h('span', '🪙'), coinEl))),
      realWorldCard(b),
      h('button.btn.cyan', { onclick: () => shareCard(b, stars) }, '📸 Make my share card'),
      h('button.btn.green', { onclick: () => go('#/workshop') }, 'Back to the Workshop →'),
      stars < 3 ? h('button.btn.ghost', { onclick: () => { go('#/workshop'); setTimeout(() => go('#/workshop/b/' + b.n), 50); } }, '🔁 Replay for 3 stars') : null));
    setTimeout(() => { countUp(xpEl, xp, 900, '+'); countUp(coinEl, coins, 900, '+'); sfx(stars === 3 ? 'levelup' : 'win'); confetti(stars === 3 ? 150 : 80); if (coins) coinFly(coinEl, 6); }, 300);
  }
  intro();
}

function realWorldCard(b) {
  const r = b.realWorld;
  return h('div.card.realworld',
    h('div.row', { style: { justifyContent: 'space-between' } }, h('h2', { style: { margin: 0 } }, '🌎 Real world'), h('span.pill.c', b.title)),
    h('div.snapstep', h('span', '🏠'), h('div', h('b', 'Where it\'s used'), h('div.small', r.uses))),
    h('div.snapstep', h('span', '💼'), h('div', h('b', 'Jobs & businesses'), h('div.small', r.jobs))),
    h('div.snapstep.safetyrow', h('span', '⚠️'), h('div', h('b', 'Safety rule'), h('div.small', r.safety))));
}

// A picture you can screenshot or share: drawn on a canvas, shown as an image.
export function shareCard(b, stars) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 1350); grad.addColorStop(0, '#3A2BB0'); grad.addColorStop(1, '#0E0B2B');
  g.fillStyle = grad; g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = 'rgba(255,210,63,.12)'; g.beginPath(); g.arc(540, 560, 360, 0, Math.PI * 2); g.fill();
  g.textAlign = 'center';
  g.fillStyle = '#FFD23F'; g.font = '900 54px system-ui, sans-serif'; g.fillText('⚡ POWER UP! WORKSHOP', 540, 130);
  g.font = '300px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.fillText(b.e, 540, 640);
  g.fillStyle = '#fff'; g.font = '900 88px system-ui, sans-serif'; g.fillText(b.title, 540, 830);
  g.font = '110px system-ui, "Apple Color Emoji", sans-serif'; g.fillText('⭐'.repeat(stars) + '☆'.repeat(3 - stars), 540, 990);
  g.fillStyle = '#BDB6EE'; g.font = '700 44px system-ui, sans-serif';
  g.fillText(`${S.name ? S.name + ' finished' : 'I finished'} Workshop build #${b.n} of 16`, 540, 1100);
  g.fillText(new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }), 540, 1165);
  g.fillStyle = '#8A82C9'; g.font = '700 34px system-ui, sans-serif'; g.fillText('Learn electricity, one build at a time', 540, 1275);
  const url = c.toDataURL('image/png');
  const close = modal(h('div.stack',
    h('h2', '📸 Your share card'),
    h('img', { src: url, alt: `${b.title} share card`, style: { width: '100%', borderRadius: '16px', border: '1px solid var(--line)' } }),
    h('p.small.muted', 'Take a screenshot, or press and hold the picture to save it.'),
    h('button.btn', { onclick: async () => {
      try {
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], `power-up-${b.title.toLowerCase().replace(/\W+/g, '-')}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: `I built a ${b.title} in the Power Up! Workshop ${'⭐'.repeat(stars)}` });
        else { const a = h('a', { href: url, download: file.name }); document.body.appendChild(a); a.click(); a.remove(); toast('💾 Saved the picture'); }
      } catch (e) { /* share cancelled */ }
    } }, '📤 Share or save'),
    h('button.btn.ghost', { onclick: () => close() }, 'Done')));
}

// ---------- Workshop Sandbox: build anything with the parts you've unlocked ----------
function sandbox(view) {
  if (Object.keys(W().builds).length < 3) { go('#/workshop'); return; }
  const parts = [...new Set(Object.keys(UNLOCKS).filter(n => W().builds[n]).flatMap(n => UNLOCKS[n]))];
  const bin = {}; parts.forEach(p => bin[p] = Infinity);
  const wide = innerWidth > 700;
  const b = createBench({ cols: wide ? 6 : 4, rows: 4, bin });
  view.append(h('div.row', { style: { justifyContent: 'space-between', marginBottom: '8px' } }, h('h2', { style: { margin: 0 } }, '🧪 Workshop Sandbox'), h('button.btn.small.ghost', { style: { flex: 'none' }, onclick: () => { b.clear(); sfx('whoosh'); } }, '🧽 Clear')),
    h('p.small.muted', `No goals, no stars: just build. You have ${parts.length} kinds of parts from your finished builds. Finish more builds to unlock more parts.`), b.el,
    h('div.card.small', { style: { marginTop: '12px' } }, h('b', '🧪 Try this:'), h('ul', { style: { margin: '6px 0 0', paddingLeft: '20px' } },
      h('li', 'Two bulbs in series vs. in parallel. Measure the volts across each.'),
      h('li', 'Red LED + 9 V: try each resistor. Measure the current every time.'),
      h('li', 'How many lemons light a bulb? (Spoiler: lemons are weak!)'))));
}

// ---------- Daily Fix: one broken build per day ----------
const FIX_TEMPLATES = [
  { need: 1, name: 'Flashlight', cols: 2, rows: 2, parts: [{ part: 'aa2', at: 'v:0:0', dir: -1 }, { part: 'switch', at: 'h:0:0' }, { part: 'bulb3', at: 'v:0:1' }, { part: 'wire', at: 'h:1:0' }] },
  { need: 3, name: 'Desk lamp', cols: 3, rows: 2, parts: [{ part: 'adapter12', at: 'v:0:0', dir: -1 }, { part: 'switch', at: 'h:0:0' }, { part: 'wire', at: 'h:0:1' }, { part: 'bulb12', at: 'v:0:2' }, { part: 'wire', at: 'h:1:1' }, { part: 'wire', at: 'h:1:0' }] },
  { need: 4, name: 'LED board', cols: 3, rows: 2, parts: [{ part: 'v9', at: 'v:0:0', dir: -1 }, { part: 'switch', at: 'h:0:0' }, { part: 'r330', at: 'h:0:1' }, { part: 'ledred', at: 'v:0:2' }, { part: 'wire', at: 'h:1:1' }, { part: 'wire', at: 'h:1:0' }], canFlip: 'v:0:2' },
];
export function dailyFixFor(key = dayKey()) {
  const rnd = seeded(hashStr('fix' + key));
  const avail = FIX_TEMPLATES.filter(t => W().builds[t.need]);
  const T = avail[Math.floor(rnd() * avail.length)] || FIX_TEMPLATES[0];
  const cands = T.parts.filter(p => !PARTS_IS_SOURCE(p.part));
  const flip = T.canFlip && rnd() < 0.35;
  const bad = flip ? T.canFlip : cands[Math.floor(rnd() * cands.length)].at;
  return { T, bad, flip };
}
const PARTS_IS_SOURCE = id => ['aa2', 'adapter12', 'v9'].includes(id);
function dailyFix(view) {
  if (!W().builds[3]) { go('#/workshop'); return; }
  const key = dayKey(), done = W().daily?.[key];
  const { T, bad, flip } = dailyFixFor(key);
  view.append(h('h1', '🩺 Daily Fix'));
  if (done) {
    const t = new Date(), mins = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1) - t) / 60000);
    view.append(h('div.card.center.stack', sparky('party', 90), h('h2', `✅ Today's ${T.name} is fixed!`), h('div.bigstat', `${Math.floor(mins / 60)}h ${mins % 60}m`), h('p.muted', 'until tomorrow\'s broken build.'), h('button.btn', { onclick: () => go('#/workshop') }, 'Back to the Workshop')));
    return;
  }
  view.append(say(`Today's patient: a <b>${T.name}</b> that won't work. Power it on, flip its switch, and use your multimeter to find out why. Then fix the bad part.`, 'think', 52), h('div', { style: { height: '10px' } }));
  const area = h('div'), after = h('div');
  view.append(area, after);
  let fixed = false;
  const help = helper(after, { showMe: () => { b.highlight({ edge: bad }); b.setStatus('info', flip ? '💡 The glowing LED is in backwards. Tap it and choose Flip.' : '💡 The glowing part is broken inside. Tap it and choose 🔧 Replace.'); }, skip: () => { b.lock(); b.setStatus('info', '⏭️ Skipped. Come back tomorrow for a new one!'); } });
  const b = createBench({
    cols: T.cols, rows: T.rows, repair: true, bin: {},
    preset: T.parts.map(p => ({ ...p, locked: true, fault: !flip && p.at === bad ? 'open' : null, dir: flip && p.at === bad ? -1 : p.dir })),
    onReplace: (c, ok, bb) => { if (ok) fixed = true; else { help.miss(); bb.setStatus('warn', '💸 That part was fine. Measure first!'); } },
    onEdit: (k, c) => { if (k === 'flip' && c.edge === bad && flip) fixed = true; },
    onPower: (sim, bb) => {
      if (!sim) return;
      const sw = bb.comps.find(c => c.type === 'switch');
      if (sim.maxLight >= 0.45 && fixed) {
        help.finish(); (W().daily ||= {})[key] = true; save();
        addCoins(30); addXP(30); markPlayed(); log('dailyfix', { name: T.name }); award('wdailyfix');
        sfx('win'); confetti(100);
        bb.setStatus('ok', `✅ Fixed! ${flip ? 'The LED was in backwards: LEDs only let current flow one way.' : 'A part was broken inside, so the loop had a gap.'} +30 🪙 +30 XP`);
        nextButton(after, 'Back to the Workshop →', () => go('#/workshop'));
      } else if (sw && !sw.closed) bb.setStatus('info', '😴 The switch is OFF. Tap it to turn it ON.');
      else { bb.setStatus('warn', '🌑 Still not working. Measure volts across each part, or POWER OFF and check ohms.'); }
    },
  });
  area.appendChild(b.el);
}
