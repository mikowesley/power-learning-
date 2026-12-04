// Workshop: hub, build runner, finish screen (stars, Real world card, share card).
import { h, toast, modal, countUp } from '../core/ui.js';
import { S, save, addXP, addCoins, award, markPlayed, log, emit } from '../core/store.js';
import { sfx, buzz, confetti, coinFly } from '../core/fx.js';
import { say, sparky } from '../core/mascot.js';
import { levelById } from '../data/levels.js';
import { BUILDS, buildByN } from '../workshop/builds.js';
import { money } from '../workshop/parts.js';
import { nextButton, helper } from '../games/assist.js';
import { go } from '../main.js';

const W = () => (S.workshop ||= { builds: {} });
const levelDone = id => ['done', 'skipped'].includes(S.levels[id]?.status);
export function buildState(b) {
  if (b.soon) return { open: false, why: 'Coming in a Workshop update' };
  if (!levelDone(b.level)) return { open: false, why: `Finish level ${b.level}: ${levelById(b.level)?.title}` };
  if (b.n > 1 && !W().builds[b.n - 1]) return { open: false, why: `Finish build ${b.n - 1} first` };
  return { open: true };
}
const starStr = n => '⭐'.repeat(n) + '☆'.repeat(3 - n);

export function workshopScreen(view, sub, arg) {
  if (sub === 'b') return runBuild(view, +arg);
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
    h('div', { style: { height: '14px' } }));
  const list = h('div.list');
  BUILDS.forEach(b => {
    const st = buildState(b), rec = W().builds[b.n];
    const row = h('button.li.buildrow' + (st.open ? '' : '.lockedrow'), { 'aria-label': `Build ${b.n}: ${b.title}` },
      h('span.le.buildnum', b.e),
      h('div.lx', h('b', `${b.n}. ${b.title}`), h('span', rec ? `${starStr(rec.stars)}  ·  tap to replay` : st.open ? (b.pitch || '') : `🔒 ${st.why}`)),
      h('span', rec ? '✅' : st.open ? '▶️' : b.soon ? '🚧' : '🔒'));
    row.onclick = () => { sfx('tap'); if (st.open) go('#/workshop/b/' + b.n); else toast(`🔒 ${st.why}`); };
    list.appendChild(row);
  });
  view.appendChild(list);
  view.append(h('div.sectiontitle', h('h3', '🧪 Also in the Workshop')),
    h('div.tiles',
      h('button.tile', { onclick: () => toast(done.length >= 3 ? '🚧 Workshop Sandbox arrives in the next update!' : '🔒 Finish 3 builds to unlock the Workshop Sandbox.') }, h('div.te', '🧪'), h('div', h('b', 'Sandbox'), h('span', done.length >= 3 ? 'Coming next update' : 'After 3 builds'))),
      h('button.tile', { onclick: () => toast('🚧 Daily Fix arrives in the next update: a new broken build to troubleshoot every day!') }, h('div.te', '🩺'), h('div', h('b', 'Daily Fix'), h('span', 'Coming next update')))));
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
