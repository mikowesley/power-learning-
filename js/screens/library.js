// Library: French audiobook plan, videos by stage, and a 12-week plan.
// Content lives in js/library/data.js. Saved progress lives in S.library.
import { h, toast } from '../core/ui.js';
import { S, save, addCoins, award, dayNum } from '../core/store.js';
import { sfx, buzz } from '../core/fx.js';
import { say } from '../core/mascot.js';
import { levelById } from '../data/levels.js';
import { BOOKS, BONUS_BOOK, READS, PACE, VIDEO_STAGES, VIDEOS, PINNED_VIDEO, PLAN } from '../library/data.js';
import { go } from '../main.js';

export const BOOK_COINS = 50, VIDEO_COINS = 10;
const TABS = [['books', '🎧 Plan d\'écoute'], ['videos', '🎬 Vidéos'], ['plan', '🗓️ Mon plan']];

export function lib() {
  S.library ||= { books: {}, videos: {}, plan: { start: null, done: {} } };
  S.library.books ||= {}; S.library.videos ||= {}; S.library.plan ||= { start: null, done: {} }; S.library.plan.done ||= {};
  return S.library;
}
export const bookStatus = id => lib().books[id]?.s || null;
export const videoWatched = id => !!lib().videos[id]?.w;
export function planProgress() {
  const done = BOOKS.filter(b => bookStatus(b.id) === 'finished').length;
  return { done, total: BOOKS.length, pct: Math.round(100 * done / BOOKS.length) };
}
// The book to show on the map: the one marked Listening, otherwise the first one not finished.
export function currentBook() {
  return BOOKS.find(b => bookStatus(b.id) === 'listening') || BOOKS.find(b => bookStatus(b.id) !== 'finished') || null;
}
export function setBook(id, s) {
  const L = lib(), b = L.books[id] ||= {};
  b.s = b.s === s ? null : s; b.at = Date.now();
  let paid = 0;
  if (b.s === 'finished' && !b.paid) { b.paid = 1; paid = BOOK_COINS; addCoins(BOOK_COINS); }
  save();
  if (b.s === 'finished') {
    award('listen1');
    if (BOOKS.every(x => bookStatus(x.id) === 'finished')) award('listenall');
  }
  return paid;
}
export function setVideo(id, on) {
  const L = lib(), v = L.videos[id] ||= {};
  v.w = on ? Date.now() : 0;
  let paid = 0;
  if (on && !v.paid) { v.paid = 1; paid = VIDEO_COINS; addCoins(VIDEO_COINS); }
  save();
  if (on && VIDEOS.filter(x => videoWatched(x.id)).length >= 5) award('watch5');
  return paid;
}
// Week number (1-12) based on the saved start date; null before a start date is set.
export function planWeek(start = lib().plan.start) {
  if (!start) return null;
  const [y, m, d] = start.split('-').map(Number);
  const days = dayNum() - dayNum(new Date(y, m - 1, d));
  return Math.max(1, Math.min(PLAN.length, Math.floor(days / 7) + 1));
}

const ext = (url, label, cls = '') => h('a.btn.small' + cls, { href: url, target: '_blank', rel: 'noopener', onclick: () => sfx('tap') }, label);
function levelChips(ids) {
  return h('div.libchips', ids.map(id => {
    const l = levelById(id);
    const lbl = l ? `${l.e} ${id > 19 ? 'Bonus' : 'L' + id}` : (id >= 20 ? '🔋 Battery stage (soon)' : 'L' + id);
    return h('button.chip.libchip', { onclick: () => { if (!l || l.soon) { toast('🔋 The battery bonus stage is coming soon!'); return; } sfx('tap'); go('#/lesson/' + id); } }, lbl);
  }));
}

export function libraryScreen(view, tab = 'books', focus) {
  lib();
  if (!TABS.some(t => t[0] === tab)) tab = 'books';
  const segs = h('div.segs.libtabs', TABS.map(([k, label]) => h('button' + (k === tab ? '.on' : ''), { 'data-tab': k, onclick: () => { if (k !== tab) { sfx('tap'); go('#/library/' + k); } } }, label)));
  const body = h('div.stack');
  view.append(h('h1', '📚 Books & videos'), segs, body);
  ({ books, videos, plan })[tab](body);
  if (focus) setTimeout(() => {
    const el = view.querySelector(`[data-item="${CSS.escape(focus)}"]`);
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('libfocus'); }
  }, 60);
}

function books(body) {
  const pp = planProgress();
  body.append(
    say(`Seven French audiobooks, in order. ${PACE} Mark each one <b>Listening</b> and <b>Finished</b>. Each book you finish is worth <b>+${BOOK_COINS} coins</b>.`, 'happy', 52),
    h('div.card.libprog', h('div.row', { style: { justifyContent: 'space-between' } }, h('b', 'Your listening plan'), h('span.small.muted', `${pp.done} of ${pp.total} finished`)),
      h('div.bar', h('i', { style: { width: pp.pct + '%' } }))));
  BOOKS.forEach(b => body.appendChild(bookCard(b, body)));
  body.append(h('h2', '★ Bonus'), bookCard(BONUS_BOOK, body));
  body.append(h('h2', '📖 Read on screen'), h('p.small.muted', 'No French audiobook exists for these, so read them on a phone or tablet.'));
  READS.forEach(r => body.appendChild(h('div.card.libitem', { 'data-item': r.id },
    h('b', r.title), h('div.small.muted', r.author), h('p.small', r.why), levelChips(r.levels), ext(r.url, 'Open ↗'))));
}

function bookCard(b, body) {
  const st = bookStatus(b.id);
  const card = h('div.card.libitem.libbook' + (st ? '.' + st : ''), { 'data-item': b.id },
    h('div.row', { style: { gap: '10px', alignItems: 'flex-start' } },
      h('div.libnum', String(b.n)),
      h('div', { style: { flex: 1, minWidth: 0 } },
        h('b', b.title),
        h('div.small.muted', `${b.author} · read by ${b.narrator}${b.length ? ' · ' + b.length : ''}`),
        st ? h('span.pill' + (st === 'finished' ? '.g' : '.y'), st === 'finished' ? '✅ Finished' : '🎧 Listening') : null)),
    h('p.small', b.why),
    levelChips(b.levels),
    h('div.librow',
      h('button.chip.libmark' + (st === 'listening' ? '.on' : ''), { 'data-mark': 'listening', onclick: e => mark(e, 'listening') }, '🎧 Listening'),
      h('button.chip.libmark' + (st === 'finished' ? '.on' : ''), { 'data-mark': 'finished', onclick: e => mark(e, 'finished') }, '✅ Finished'),
      ext(b.url, 'Open on Audible ↗', '.cyan')));
  function mark(e, s) {
    const paid = setBook(b.id, s);
    sfx(paid ? 'coin' : 'tap'); if (paid) { buzz(20); toast(`📚 Book finished! +${paid} 🪙`); }
    body.innerHTML = ''; books(body);
    body.querySelector(`[data-item="${b.id}"]`)?.scrollIntoView({ block: 'center' });
  }
  return card;
}

function videos(body) {
  const n = VIDEOS.filter(v => videoWatched(v.id)).length;
  body.append(say(`Videos for each stage. Tick <b>Watched</b> when you've seen one: <b>+${VIDEO_COINS} coins</b> (honor system!). They open in YouTube or your browser.`, 'happy', 52),
    h('div.card.libprog', h('div.row', { style: { justifyContent: 'space-between' } }, h('b', 'Videos watched'), h('span.small.muted', `${n} of ${VIDEOS.length}`)),
      h('div.bar', h('i', { style: { width: Math.round(100 * n / VIDEOS.length) + '%' } }))));
  const pin = VIDEOS.find(v => v.id === PINNED_VIDEO);
  if (pin) body.append(h('div.libpin', h('span.pill.y', '📌 Start here')), videoCard(pin, body));
  VIDEO_STAGES.forEach(s => {
    body.append(h('h2', s.title));
    s.items.filter(v => v.id !== PINNED_VIDEO).forEach(v => body.appendChild(videoCard(v, body)));
  });
}

function videoCard(v) {
  const on = videoWatched(v.id);
  const box = h('input', { type: 'checkbox', checked: on, 'aria-label': 'Watched: ' + v.title });
  box.onchange = () => {
    const paid = setVideo(v.id, box.checked);
    card.classList.toggle('watched', box.checked);
    sfx(paid ? 'coin' : 'tap'); if (paid) toast(`🎬 Watched! +${paid} 🪙`);
  };
  const card = h('div.card.libitem.libvideo' + (on ? '.watched' : ''), { 'data-item': v.id },
    h('div.row', { style: { gap: '8px', alignItems: 'flex-start' } },
      h('span.pill' + (v.lang === 'FR' ? '.c' : '.p'), v.lang),
      h('div', { style: { flex: 1, minWidth: 0 } }, h('b', v.title), h('div.small.muted', v.channel + (v.sub ? ' · ' + v.sub : '')))),
    h('p.small', v.why),
    levelChips(v.levels),
    h('div.librow', h('label.libcheck', box, ' Watched'), ext(v.url, 'Watch ↗', '.cyan')));
  return card;
}

function plan(body) {
  const P = lib().plan;
  const wk = planWeek();
  const dateIn = h('input.libdate', { type: 'date', value: P.start || '', 'aria-label': 'Plan start date' });
  dateIn.onchange = () => { P.start = dateIn.value || null; save(); sfx('tap'); body.innerHTML = ''; plan(body); };
  const startToday = h('button.btn.small', { onclick: () => { const d = new Date(); P.start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; save(); sfx('tap'); body.innerHTML = ''; plan(body); } }, 'Start today');
  body.append(say('A 12-week plan: about <b>30 minutes a day</b>. Levels, a book and a video or two each week. Tick things off as you go.', 'happy', 52),
    h('div.card', h('b', '📅 My start date'), h('div.librow', dateIn, P.start ? null : startToday),
      h('div.small.muted', wk ? `You're in week ${wk} of ${PLAN.length}.` : 'Pick a start date to see "This week" at the top.')));
  const order = wk ? [PLAN[wk - 1], ...PLAN.filter(w => w.w !== wk)] : PLAN;
  order.forEach(w => body.appendChild(weekCard(w, w.w === wk, body)));
}

function weekCard(w, now, body) {
  const done = lib().plan.done;
  const n = w.tasks.filter((_, i) => done[`${w.w}-${i}`]).length;
  const card = h('div.card.libweek' + (now ? '.now' : ''), { 'data-item': 'w' + w.w, 'data-week': w.w },
    h('div.row', { style: { justifyContent: 'space-between' } },
      h('b', (now ? '⭐ This week · ' : '') + `Week ${w.w}: ${w.title}`), h('span.small.muted', `${n}/${w.tasks.length}`)),
    ...w.tasks.map((t, i) => {
      const key = `${w.w}-${i}`;
      const box = h('input', { type: 'checkbox', checked: !!done[key], 'aria-label': t.t });
      box.onchange = () => { if (box.checked) done[key] = Date.now(); else delete done[key]; save(); sfx('tap'); body.innerHTML = ''; plan(body); };
      const link = t.level ? ['▶️', () => go('#/lesson/' + t.level), levelById(t.level)?.soon || !levelById(t.level)]
        : t.book ? ['🎧', () => go('#/library/books/' + t.book)]
        : t.video ? ['🎬', () => go('#/library/videos/' + t.video)]
        : t.workshop ? ['🛠️', () => go('#/workshop')] : null;
      return h('div.libtask' + (done[key] ? '.done' : ''), h('label.libcheck', box, ' ' + t.t),
        link ? h('button.chip.libgo', { onclick: () => { if (link[2]) { toast('🔋 The battery bonus stage is coming soon!'); return; } sfx('tap'); link[1](); } }, link[0]) : null);
    }));
  return card;
}

// ---- small cards shown elsewhere (lesson finish screen, map) ----
// "Go deeper" on a lesson's finish screen: the plan step, matching book and videos.
export function goDeeperCard(levelId, leave = go) {
  // The plan week for this level: the week whose level number is the closest one at or below it.
  let week = null, best = 0;
  for (const w of PLAN) for (const t of w.tasks) if (t.level && t.level <= levelId && t.level > best) { best = t.level; week = w; }
  const wt = week?.tasks || [];
  // Books and videos linked to this level; if none, use the ones from this level's plan week.
  const bk = BOOKS.find(b => b.levels.includes(levelId)) || BOOKS.find(b => wt.some(t => t.book === b.id));
  let vids = VIDEOS.filter(v => v.levels.includes(levelId));
  if (!vids.length) vids = VIDEOS.filter(v => wt.some(t => t.video === v.id));
  vids = vids.slice(0, 2);
  if (!bk && !vids.length) return null;
  return h('div.card.libdeeper', { style: { textAlign: 'left' } },
    h('b', '📚 Go deeper'),
    week ? h('div.small.muted', `Plan step: week ${week.w}, ${week.title}`) : null,
    bk ? h('div.small', `🎧 Book ${bk.n}: `, h('i', bk.title)) : null,
    ...vids.map(v => h('div.small', `🎬 ${v.title} `, h('span.pill' + (v.lang === 'FR' ? '.c' : '.p'), v.lang))),
    h('button.btn.small', { 'data-go': 'library', onclick: () => { sfx('tap'); leave(bk ? '#/library/books/' + bk.id : '#/library/videos/' + vids[0].id); } }, 'Open the Library →'));
}

// "Now listening" on the map.
export function nowListeningCard() {
  const b = currentBook(), pp = planProgress();
  if (!b) return h('button.li.libnow', { onclick: () => go('#/library/books') }, h('span.le', '🏆'), h('div.lx', h('b', 'All 7 books finished!'), h('span', 'Try the bonus Hawking book'), h('div.bar', h('i', { style: { width: '100%' } }))), h('span', '▶️'));
  const st = bookStatus(b.id);
  return h('button.li.libnow', { onclick: () => { sfx('tap'); go('#/library/books/' + b.id); } },
    h('span.le', '🎧'),
    h('div.lx', h('b', st === 'listening' ? 'Now listening' : 'Up next to listen'), h('span', `Book ${b.n}: ${b.title}`),
      h('div.bar', h('i', { style: { width: pp.pct + '%' } })), h('span', `${pp.done} of ${pp.total} books finished`)),
    h('span', '▶️'));
}
