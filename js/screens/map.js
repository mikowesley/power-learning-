import { h, esc, rich, sheet, closeSheet, toast } from '../core/ui.js';
import { S, dayKey, dueReviews, mistakeList } from '../core/store.js';
import { sfx } from '../core/fx.js';
import { sparkySVG, say, pick, JOKES } from '../core/mascot.js';
import { LEVELS, STAGES, ZOOMS, ZOOM_OF, stageLevels, QBANK } from '../data/levels.js';
import { BADGES } from '../data/badges.js';
import { go } from '../main.js';

export function currentLevel() {
  for (const l of LEVELS) { const st = S.levels[l.id]?.status; if (st !== 'done' && st !== 'skipped') return l; }
  return null;
}
export function isOpen(l) {
  if (S.levels[l.id]) return true;
  if (l.id === 1) return true;
  const p = S.levels[l.id - 1]?.status;
  return p === 'done' || p === 'skipped';
}

export function mapScreen(view) {
  const cur = currentLevel();
  // greeting
  const hr = new Date().getHours();
  const hi = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  // The journey is the main stages; bonus stages (like the Battery stage) are extra and don't change the count.
  const MAIN = LEVELS.filter(l => !STAGES[l.stage - 1]?.bonus);
  const all = MAIN.length;
  const nDone = MAIN.filter(l => S.levels[l.id]?.status === 'done').length;
  const nSkip = MAIN.filter(l => S.levels[l.id]?.status === 'skipped').length;
  let msg;
  if (nDone === all) msg = 'You finished the whole journey! 👑 ' + (cur ? `Ready for a bonus? Try the 🔋 Battery stage: <b>${cur.e} ${cur.title}</b>.` : 'Keep your streak going with reviews and the daily challenge.');
  else if (!cur) msg = `You've played or tested out of every level! Play the ${nSkip} you skipped to earn their stars.`;
  else {
    const next = cur.soon ? 'New levels are on the way! 🚧 Try the Daily Challenge or the Spark Feed.' : `Next up: <b>${cur.e} ${cur.title}</b>. About 2 minutes. Just one?`;
    msg = (nSkip ? `You tested out of ${nSkip} level${nSkip > 1 ? 's' : ''}. ` : '') + next;
  }
  view.appendChild(say(`${hi}${S.name ? ', <b>' + esc(S.name) + '</b>' : ''}! ${msg}`, 'happy', 58));

  // daily + review chips
  const doneToday = S.daily[dayKey()]?.done;
  const due = dueReviews(QBANK).length, mis = mistakeList(QBANK).length;
  const quick = h('div.tiles', { style: { margin: '14px 0 8px' } },
    h('button.tile', { onclick: () => go('#/daily'), style: doneToday ? {} : { borderColor: 'var(--yellow)', boxShadow: '0 4px 0 var(--yellow-d)' } },
      h('div.te', doneToday ? '✅' : '🧩'), h('div', h('b', 'Daily challenge'), h('span', doneToday ? 'Done! New one tomorrow' : 'Today only! ⏳'))),
    h('button.tile', { onclick: () => go('#/review') },
      h('div.te', due + mis ? '🧠' : '😌'), h('div', h('b', 'Smart review'), h('span', due + mis ? `${due} ready · ${mis} to replay` : 'All caught up!'))));
  view.appendChild(quick);
  // Workshop shortcut when a build is waiting
  import('./workshop.js').then(({ buildState }) => import('../workshop/builds.js').then(({ BUILDS }) => {
    const b = BUILDS.find(x => !S.workshop?.builds?.[x.n] && buildState(x).open);
    if (!b || !quick.isConnected) return;
    quick.after(h('button.li', { style: { margin: '0 0 8px', borderColor: 'var(--orange)' }, onclick: () => { sfx('tap'); go('#/workshop/b/' + b.n); } },
      h('span.le', '🛠️'), h('div.lx', h('b', `Workshop: ${b.e} ${b.title}`), h('span', 'A new build is ready on your workbench!')), h('span', '▶️')));
  }));

  // Library hook: the book you're listening to
  import('./library.js').then(({ nowListeningCard }) => { if (quick.isConnected) quick.after(nowListeningCard()); }).catch(() => {});

  // zoom ladder
  const curZoom = cur ? ZOOM_OF[cur.id] : 'business';
  const zi = ZOOMS.findIndex(z => z.k === curZoom);
  const ladder = h('div.zoomladder', { 'aria-label': 'Where you are on the journey' });
  ZOOMS.forEach((z, i) => {
    if (i) ladder.appendChild(h('span.zarrow', '›'));
    ladder.appendChild(h('div.zl' + (i < zi ? '.done' : i === zi ? '.here' : ''), h('i', z.e), z.n));
  });
  view.appendChild(h('div.sectiontitle', h('h3', '🔍 Your zoom-out journey'), h('span.small.muted', nSkip ? `${nDone} done · ${nSkip} skipped` : `${nDone}/${all} levels`)));
  view.appendChild(ladder);

  // stages
  let sparkyPlaced = false;
  STAGES.forEach(st => {
    const ls = stageLevels(st.n);
    const doneN = ls.filter(l => S.levels[l.id]).length;
    const zone = h('section.stagezone', { style: { background: `linear-gradient(170deg, ${st.color[0]}, ${st.color[1]})` } });
    zone.appendChild(h('div.stagehead', h('span.se', st.e), h('div', h('small', st.bonus ? '⭐ Bonus stage' : `Stage ${st.n}`), h('h2', { style: { margin: 0 } }, st.title), h('span.small', { style: { color: 'rgba(255,255,255,.8)' } }, `${st.blurb} · ${doneN}/${ls.length}`))));
    const ROW = 122, n = ls.length + 1;
    const path = h('div.path', { style: { height: (n * ROW + 10) + 'px' } });
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([50 + 27 * Math.sin(i * 1.25 + st.n * 0.9), 58 + i * ROW]);
    const H = n * ROW + 10;
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    path.innerHTML = `<svg class="trail" viewBox="0 0 100 ${H}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
    ls.forEach((l, i) => {
      const [x, y] = pts[i];
      const st0 = S.levels[l.id]?.status;
      const open = isOpen(l);
      let cls = '.node';
      if (l.soon) cls += '.soon';
      if (st0 === 'done') cls += '.done';
      else if (st0 === 'skipped') cls += '.skipped';
      else if (cur && cur.id === l.id && !l.soon) cls += '.current';
      else if (!open) cls += '.locked';
      const stars = S.levels[l.id]?.stars;
      const node = h('button' + cls, { style: { left: x + '%', top: (y - 38) + 'px' }, 'aria-label': `Level ${l.id}: ${l.title}` }, l.e,
        st0 === 'done' ? h('span.stars', '⭐'.repeat(stars || 0) + '☆'.repeat(3 - (stars || 0))) : null);
      node.onclick = () => openLevel(l, open);
      path.appendChild(node);
      path.appendChild(h('div.nodelabel', { style: { left: x + '%', top: (y + 46) + 'px' } }, `${l.id}. ${l.title}`));
      if (cur && cur.id === l.id && !sparkyPlaced) {
        sparkyPlaced = true;
        const sp = h('div.mapsparky', { html: sparkySVG('happy'), style: { left: (x > 50 ? x - 26 : x + 26) + '%', top: (y - 60) + 'px' } });
        path.appendChild(sp);
        setTimeout(() => node.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350);
      }
    });
    // stage-end chest
    const [cx, cy] = pts[n - 1];
    const won = !!S.badges['stage' + st.n];
    const chest = h('button.chest', { style: { left: cx + '%', top: (cy - 30) + 'px', borderStyle: won ? 'solid' : 'dashed' }, 'aria-label': 'Stage reward' }, won ? BADGES['stage' + st.n].e : '🎁');
    chest.onclick = () => { sfx('tap'); toast(won ? `${BADGES['stage' + st.n].e} You earned "${BADGES['stage' + st.n].n}"!` : `🎁 Finish Stage ${st.n} to open this reward and see what's next!`); };
    path.appendChild(chest);
    zone.appendChild(path);
    view.appendChild(zone);
  });
  view.appendChild(h('p.center.small.muted', pick(JOKES)));
}

function openLevel(l, open) {
  sfx('tap');
  if (l.soon) { toast('🚧 This level is being built right now. Check back soon!'); return; }
  if (!open) { toast(`🔒 Finish level ${l.id - 1} first. (Or take the placement test in More.)`); return; }
  const st = S.levels[l.id];
  const m = S.missions[l.id];
  sheet(h('div.stack',
    h('div.row', h('div', { style: { fontSize: '3rem' } }, l.e), h('div', h('span.pill.y', `Stage ${l.stage} · Level ${l.id}`), h('h2', { style: { margin: '6px 0 0' } }, l.title))),
    st?.status === 'done' ? h('div', '⭐'.repeat(st.stars || 0) + '☆'.repeat(3 - (st.stars || 0)), h('span.muted', '  Best quiz score')) : st?.status === 'skipped' ? h('span.pill.c', '🎯 Skipped with the placement test') : null,
    h('div.card', st ? h('div', h('b', '🧠 Takeaway: '), h('span', { html: rich(l.takeaway) })) : h('div', h('b', 'In this level: '), `${l.cards.length} quick cards, a hands-on challenge, and a 3-question quiz.`)),
    h('div.row', { style: { flexWrap: 'wrap', gap: '6px' } },
      h('span.pill' + (m?.done ? '.g' : ''), m?.done ? '🔎 Mission done' : '🔎 Real-world mission'),
      l.snap ? h('span.pill' + (st?.snap ? '.g' : ''), st?.snap ? '🧩 Built for real' : '🧩 Snap Circuits build') : null),
    h('button.btn' + (st ? '.ghost' : ''), { onclick: () => { closeSheet(true); go('#/lesson/' + l.id); } }, st?.status === 'done' ? '🔁 Play again' : '▶️ Start level'),
  ));
}
