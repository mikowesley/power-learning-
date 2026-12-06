import { h, rich, richEl, toast, sheet, closeSheet, showTerm, plain } from '../core/ui.js';
import { S, save, award, exportSave, importSave, resetSave, rankInfo, RANKS, streakNow } from '../core/store.js';
import { sfx, confetti } from '../core/fx.js';
import { say } from '../core/mascot.js';
import { LEVELS, levelById } from '../data/levels.js';
import { GLOSSARY } from '../data/glossary.js';
import { BADGES } from '../data/badges.js';
import { completeMission } from '../core/rewards.js';
import { snapCard } from './lesson.js';
import { go, installHelp } from '../main.js';

export function moreScreen(view) {
  const nMis = LEVELS.filter(l => S.missions[l.id]?.accepted && !S.missions[l.id]?.done).length;
  const tile = (e, b, s, href) => h('button.tile', { onclick: () => { sfx('tap'); go(href); } }, h('div.te', e), h('div', h('b', b), h('span', s)));
  view.append(h('h1', '☰ More'),
    h('div.tiles',
      tile('📚', 'Books & videos', 'French audiobooks, videos, 12-week plan', '#/library'),
      tile('🧮', 'Math cards', `${Object.keys(S.math || {}).length} solved · optional`, '#/math'),
      tile('🧪', 'Sandbox', 'Build freely, no quiz', '#/sandbox'),
      tile('🧩', 'Daily challenge', 'New every day', '#/daily'),
      tile('🔎', 'Missions', nMis ? `${nMis} waiting for you` : 'Spot it in real life', '#/missions'),
      tile('📝', 'Notes', 'Plus your weekly recap', '#/notes'),
      tile('📖', 'Glossary', `${Object.keys(S.words).length}/${Object.keys(GLOSSARY).length} words seen`, '#/glossary'),
      tile('🏅', 'Badges', `${Object.keys(S.badges).length}/${Object.keys(BADGES).length} earned`, '#/badges'),
      tile('🛠️', 'Snap builds', 'Real circuits, real kit', '#/snaps'),
      tile('🎯', 'Placement test', 'Skip what you know', '#/placement'),
      tile('📈', 'Ranks', rankInfo().rank.name, '#/ranks'),
      tile('⚙️', 'Settings', 'Sound, backup, install', '#/settings')));
}

export function missionsScreen(view) {
  view.append(h('h1', '🔎 Real-world missions'), say('Spot electricity in the wild! Each mission you finish is worth <b>+15 coins</b>.', 'happy', 52), h('div', { style: { height: '12px' } }));
  const list = h('div.list');
  const avail = LEVELS.filter(l => !l.soon && l.mission && S.levels[l.id]);
  if (!avail.length) list.appendChild(h('div.card.muted', 'Finish your first lesson to unlock your first mission.'));
  avail.forEach(l => {
    const m = S.missions[l.id] || {};
    const row = h('div.card',
      h('div.row', { style: { justifyContent: 'space-between' } }, h('b', `${l.e} ${l.mission.title}`), m.done ? h('span.pill.g', '✓ Done') : m.accepted ? h('span.pill.y', 'In progress') : h('span.pill', 'New')),
      richEl('p', l.mission.text), l.mission.tip ? h('p.small.muted', { html: '💡 ' + rich(l.mission.tip) }) : null,
      m.done ? null : h('button.btn.cyan.small', { style: { width: '100%' }, onclick: () => { completeMission(l.id); sfx('coin'); confetti(40); toast('🔎 Mission complete! +15 🪙'); view.innerHTML = ''; missionsScreen(view); } }, '✅ I did it!'));
    list.appendChild(row);
  });
  view.appendChild(list);
}

export function notesScreen(view) {
  view.append(h('h1', '📝 Notes'));
  // weekly recap
  const since = Date.now() - 7 * 864e5;
  const wk = S.log.filter(x => x.t >= since);
  const lessons = [...new Set(wk.filter(x => x.k === 'lesson').map(x => x.id))].map(levelById).filter(Boolean);
  const words = Object.entries(S.words).filter(([, t]) => t >= since).map(([k]) => GLOSSARY[k]?.t).filter(Boolean);
  const reviews = wk.filter(x => x.k === 'review');
  const rc = reviews.reduce((s, r) => s + r.score, 0), rn = reviews.reduce((s, r) => s + r.n, 0);
  const missions = wk.filter(x => x.k === 'mission').length, snaps = wk.filter(x => x.k === 'snap').length, dailies = wk.filter(x => x.k === 'daily').length;
  const recapText = () => [`⚡ What I learned this week (Power Up!)`, ...lessons.map(l => `• ${l.title}: ${plain(l.takeaway)}`), words.length ? `📖 New words: ${words.join(', ')}` : '', rn ? `🧠 Reviews: ${rc}/${rn} right` : '', missions ? `🔎 Missions done: ${missions}` : '', snaps ? `🧩 Real circuits built: ${snaps}` : '', `🔥 Streak: ${streakNow().count} day(s)`].filter(Boolean).join('\n');
  const recap = h('div.card', { style: { borderColor: 'var(--yellow)' } },
    h('div.row', { style: { justifyContent: 'space-between' } }, h('h2', { style: { margin: 0 } }, '🗓️ What I learned this week'), h('span.pill.y', 'Last 7 days')),
    lessons.length ? h('div', lessons.map(l => h('div.snapstep', h('span', { style: { fontSize: '1.4rem' } }, l.e), h('div', h('b', l.title), h('div.small', { html: rich(l.takeaway) }))))) : h('p.muted', 'No lessons yet this week. One 2-minute lesson and this fills up!'),
    h('div.gridstat', { style: { marginTop: '10px' } }, h('div', h('b', String(words.length)), h('span', 'new words')), h('div', h('b', rn ? `${rc}/${rn}` : '–'), h('span', 'review score')), h('div', h('b', String(missions + snaps + dailies)), h('span', 'missions, builds, dailies'))),
    words.length ? h('p.small.muted', '📖 ' + words.join(' · ')) : null,
    h('button.btn.ghost.small', { style: { width: '100%', marginTop: '10px' }, onclick: async () => { const t = recapText(); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('📋 Copied!'); } } catch (e) { } } }, '📤 Share or copy my recap'));
  view.appendChild(recap);

  const countEl = h('span.small.muted');
  view.append(h('div.sectiontitle', h('h3', '✏️ My notes'), countEl));
  const ta = h('textarea.note', { placeholder: 'Write something you want to remember… e.g. "Watts = volts × amps"', maxlength: 600 });
  const add = h('button.btn.small', { style: { width: '100%', marginTop: '8px' } }, '➕ Save note');
  add.onclick = () => {
    const t = ta.value.trim(); if (!t) { ta.focus(); return; }
    S.notes.unshift({ id: Date.now(), ts: Date.now(), text: t }); save(); award('notetaker'); sfx('coin'); ta.value = ''; render();
  };
  const list = h('div.list', { style: { marginTop: '12px' } });
  view.append(ta, add, list);
  function render() {
    countEl.textContent = `${S.notes.length} saved`;
    list.innerHTML = '';
    if (!S.notes.length) list.appendChild(h('p.muted.small', 'Tip: tap the ☆ on any lesson card or 🔖 in the Spark Feed to save it here.'));
    S.notes.forEach(n => list.appendChild(h('div.li', h('span.le', n.src ? (n.src.startsWith('feed') ? '🔖' : '⭐') : '✏️'),
      h('div.lx', h('b', { style: { fontWeight: 700 } }, n.text), h('span', new Date(n.ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + (n.level ? ` · Level ${n.level}` : ''))),
      h('button.iconbtn', { 'aria-label': 'Delete note', onclick: () => { if (!confirm('Delete this note?')) return; S.notes = S.notes.filter(x => x !== n); save(); sfx('whoosh'); render(); } }, '🗑️'))));
  }
  render();
}

export function glossaryScreen(view) {
  view.append(h('h1', '📖 Glossary'), h('p.muted', 'Every new word in plain English. ✓ = you\'ve tapped it in a lesson.'));
  const inp = h('input.search', { type: 'search', placeholder: '🔍 Search words…', 'aria-label': 'Search glossary' });
  const list = h('div.list');
  view.append(inp, list);
  const keys = Object.keys(GLOSSARY).sort((a, b) => GLOSSARY[a].t.localeCompare(GLOSSARY[b].t));
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    list.innerHTML = '';
    keys.filter(k => !q || GLOSSARY[k].t.toLowerCase().includes(q) || (GLOSSARY[k].fr || '').toLowerCase().includes(q) || GLOSSARY[k].d.toLowerCase().includes(q)).forEach(k => {
      const g = GLOSSARY[k];
      list.appendChild(h('button.li', { onclick: () => { showTerm(k); setTimeout(draw, 300); } }, h('span.le', S.words[k] ? '✅' : '📘'), h('div.lx', h('b', g.t), g.fr ? h('span.frterm', { lang: 'fr' }, '🇫🇷 ' + g.fr) : null, h('span', g.d.length > 70 ? g.d.slice(0, 68) + '…' : g.d))));
    });
  };
  inp.oninput = draw; draw();
}

export function badgesScreen(view) {
  const n = Object.keys(S.badges).length;
  view.append(h('h1', '🏅 Badges'), h('p.muted', `${n} of ${Object.keys(BADGES).length} collected. Rare ones (purple) only drop from mystery boxes!`));
  const g = h('div.badgegrid');
  Object.entries(BADGES).forEach(([id, b]) => {
    const has = !!S.badges[id];
    g.appendChild(h('button.bdg' + (has ? '' : '.off') + (b.rare ? '.rare' : ''), { onclick: () => { sfx('tap'); toast(`${b.e} <b>${b.n}</b>: ${has ? b.d : (b.rare ? 'Find it in a mystery box!' : b.d)}`); } }, h('span.be', has || !b.rare ? b.e : '❓'), has || !b.rare ? b.n : '???'));
  });
  view.appendChild(g);
}

export function ranksScreen(view) {
  const r = rankInfo();
  view.append(h('h1', '📈 Ranks'), h('div.card.center', h('div', { style: { fontSize: '3rem' } }, r.rank.e), h('h2', r.rank.name), h('div.bar', { style: { height: '16px' } }, h('i', { style: { width: (r.pct * 100) + '%' } })),
    h('p.muted', r.next ? `${r.toNext} XP to ${r.next.name}` : 'You reached the top! 👑')),
    h('div.list', { style: { marginTop: '12px' } }, RANKS.map((k, i) => h('div.li', { style: i === r.i ? { borderColor: 'var(--yellow)' } : i > r.i ? { opacity: .55 } : {} }, h('span.le', k.e), h('div.lx', h('b', k.name), h('span', `${k.xp} XP`)), i < r.i ? h('span.owned', '✓') : i === r.i ? h('span.pill.y', 'You') : h('span', '🔒')))),
    h('p.small.muted', 'Earn XP from lessons, reviews, missions, daily challenges, Snap builds and the Spark Feed.'));
}

export function snapsScreen(view) {
  view.append(h('h1', '🛠️ Snap builds'), say('Got a beginner kit like <b>Snap Circuits Jr. SC-100</b>? Build each game circuit for real! Every build = <b>+30 coins</b>.', 'happy', 52), h('div', { style: { height: '12px' } }));
  const ls = LEVELS.filter(l => l.snap && !l.soon);
  ls.forEach(l => {
    const open = S.levels[l.id];
    if (!open) { view.appendChild(h('div.li', { style: { opacity: .55, marginBottom: '10px' } }, h('span.le', '🔒'), h('div.lx', h('b', `Level ${l.id}: ${l.snap.title}`), h('span', 'Finish the level to unlock this build')))); return; }
    view.appendChild(h('div', { style: { marginBottom: '14px' } }, snapCard(l, l.snap, open.snap, () => { view.innerHTML = ''; snapsScreen(view); })));
  });
}

export function settingsScreen(view) {
  const toggle = (k, label, e) => {
    const b = h('button.li', h('span.le', e), h('div.lx', h('b', label)), h('span.check' + (S.settings[k] ? '.on' : ''), S.settings[k] ? '✓' : ''));
    b.onclick = () => { S.settings[k] = !S.settings[k]; save(); sfx('click'); b.querySelector('.check').classList.toggle('on'); b.querySelector('.check').textContent = S.settings[k] ? '✓' : ''; };
    return b;
  };
  const nameIn = h('input.search', { value: S.name || '', placeholder: 'Your first name (optional)', maxlength: 24, 'aria-label': 'Your name' });
  nameIn.onchange = () => { S.name = nameIn.value.trim(); save(); toast('👋 Saved!'); };
  view.append(h('h1', '⚙️ Settings'),
    h('b', 'What should Sparky call you?'), nameIn,
    h('div.list', toggle('sound', 'Sound effects', '🔊'), toggle('haptics', 'Vibration (Android)', '📳'),
      h('button.li', { onclick: installHelp }, h('span.le', '📲'), h('div.lx', h('b', 'Add to Home Screen'), h('span', 'Play it like an app, even offline')))),
    h('div.sectiontitle', h('h3', '💾 Your progress')),
    h('div.card', h('p', { style: { marginTop: 0 } }, 'Progress is saved on this device only. No account needed. To move it to another device, or keep a backup, copy your backup code.'),
      h('div.row', h('button.btn.small', { onclick: () => { const code = exportSave(); sheet(h('div.stack', h('h2', '💾 Your backup code'), h('p.muted', 'Copy this and keep it somewhere safe (like a note or email to yourself).'), h('div.kbd', code), h('button.btn', { onclick: async () => { try { await navigator.clipboard.writeText(code); toast('📋 Copied!'); } catch (e) { toast('Long-press the code to copy it'); } } }, '📋 Copy code'))); } }, '⬆️ Back up'),
        h('button.btn.small.ghost', { onclick: () => { const ta = h('textarea.note', { placeholder: 'Paste your backup code here' }); sheet(h('div.stack', h('h2', '⬇️ Restore progress'), h('p.muted', 'This replaces the progress on this device.'), ta, h('button.btn', { onclick: () => { try { importSave(ta.value); toast('✅ Restored!'); closeSheet(); setTimeout(() => location.reload(), 600); } catch (e) { toast('😕 That code didn\'t work. Check you copied all of it.'); } } }, 'Restore'))); } }, '⬇️ Restore'))),
    h('div.sectiontitle', h('h3', 'ℹ️ About')),
    h('div.card.small', h('p', { style: { marginTop: 0 } }, 'Power Up! teaches electricity from a light bulb to running your own power business. Facts use US examples and public data (like the US Energy Information Administration and Department of Energy). Prices and rules change. For real projects, always check current local rules and talk to licensed pros.'),
      h('p.muted', 'Snap Circuits® is a trademark of Elenco Electronics. This game isn\'t made by or affiliated with Elenco.')),
    h('button.btn.ghost', { style: { marginTop: '18px' }, onclick: () => { if (confirm('Erase ALL progress on this device? This can\'t be undone (unless you have a backup code).')) { resetSave(); location.hash = '#/map'; location.reload(); } } }, '🗑️ Reset all progress'),
    h('p.center.small.muted', 'Version ' + (window.APP_VERSION || '1')));
}
