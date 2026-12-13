// Saved progress lives on this device (localStorage). No accounts.
const KEY = 'powerup-save-v1';

export const RANKS = [
  { name: 'Spark', xp: 0, e: '✨' },
  { name: 'Flicker', xp: 120, e: '🕯️' },
  { name: 'Live Wire', xp: 300, e: '🔌' },
  { name: 'Circuit Champ', xp: 550, e: '🔁' },
  { name: 'Volt Voyager', xp: 900, e: '⚡' },
  { name: 'Grid Guardian', xp: 1350, e: '🛡️' },
  { name: 'Energy Mogul', xp: 1900, e: '🏭' },
  { name: 'Power Tycoon', xp: 2600, e: '👑' },
];

const INTERVALS = [1, 2, 4, 8, 16, 35]; // days per Leitner box

function fresh() {
  return {
    v: 1, created: Date.now(), name: '',
    onboarded: false, placementDone: false,
    xp: 0, coins: 30,
    streak: { count: 0, best: 0, lastDay: null, shields: 1, days: [] },
    lastOpenDay: null,
    levels: {}, // id -> {status:'done'|'skipped', stars, at, snap, tries}
    srs: {}, mistakes: {},
    missions: {}, // levelId -> {accepted:ts, done:ts}
    notes: [], log: [], badges: {}, owned: {}, hat: null,
    daily: {}, // dayKey -> {done:true, score}
    feed: { seen: {}, liked: {}, answered: {} },
    words: {}, // glossary term -> first seen ts
    factsSeen: {}, // levelId -> [fact indexes already shown]
    workshop: { builds: {}, jobs: {}, daily: {} }, // builds: old Workshop (kept) · jobs: id -> { stars, at, last, plays, best }
    sandbox: { bulbsLit: 0, shorts: 0 },
    math: {}, // level id -> { done, best, last } for the optional Math cards
    library: { books: {}, videos: {}, plan: { start: null, done: {} } }, // book id -> {s:'listening'|'finished', paid}; video id -> {w, paid}
    stats: { correct: 0, wrong: 0, mistakesFixed: 0, boxes: 0, lessons: 0 },
    settings: { sound: true, haptics: true },
  };
}

export let S = load();
// Older versions of the placement test could skip Stages 4-5. Reopen those levels.
for (let id = 14; id <= 19; id++) if (S.levels[id]?.status === 'skipped') delete S.levels[id];

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(fresh(), JSON.parse(raw));
  } catch (e) { /* private mode or blocked storage */ }
  return fresh();
}
function merge(base, saved) {
  for (const k in saved) {
    if (saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      base[k] = merge(base[k], saved[k]);
    } else base[k] = saved[k];
  }
  return base;
}
let saveTimer = null;
export function save(now = false) {
  clearTimeout(saveTimer);
  const doSave = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  if (now) doSave(); else saveTimer = setTimeout(doSave, 250);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
window.addEventListener('pagehide', () => save(true));

export function exportSave() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
export function importSave(code) {
  const obj = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  if (!obj || obj.v !== 1) throw new Error('bad');
  S = merge(fresh(), obj); save(true);
}
export function resetSave() { S = fresh(); save(true); }

// ---- tiny event bus ----
const subs = {};
export function on(ev, fn) { (subs[ev] ||= []).push(fn); }
export function emit(ev, data) { (subs[ev] || []).forEach(f => { try { f(data); } catch (e) { console.error(e); } }); }

// ---- dates ----
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function dayNum(d = new Date()) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
export const today = () => dayNum();

// ---- XP / coins / ranks ----
export function rankInfo(xp = S.xp) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  const r = RANKS[i], n = RANKS[i + 1];
  const pct = n ? (xp - r.xp) / (n.xp - r.xp) : 1;
  return { i, rank: r, next: n, pct, toNext: n ? n.xp - xp : 0 };
}
export function addXP(n) {
  const before = rankInfo().i;
  S.xp += Math.round(n);
  const after = rankInfo().i;
  save(); emit('stats');
  if (after > before) emit('rankup', RANKS[after]);
  if (after === RANKS.length - 1 && before < after) award('tycoon');
}
// A level counts as finished when it was played to the end or skipped (placement test).
export const levelDone = id => ['done', 'skipped'].includes(S.levels[id]?.status);
export function addCoins(n) { S.coins = Math.max(0, S.coins + Math.round(n)); save(); emit('stats'); }
export function spend(n) { if (S.coins < n) return false; S.coins -= n; save(); emit('stats'); return true; }

// ---- streak (gentle: shields, no punishment) ----
export function streakNow() {
  const t = today(), last = S.streak.lastDay;
  if (last == null) return { count: 0, alive: false, playedToday: false };
  if (last === t) return { count: S.streak.count, alive: true, playedToday: true };
  if (last === t - 1) return { count: S.streak.count, alive: true, playedToday: false };
  if (last === t - 2 && S.streak.shields > 0) return { count: S.streak.count, alive: true, playedToday: false, shieldNeeded: true };
  return { count: 0, alive: false, playedToday: false };
}
export function markPlayed() {
  const t = today(), st = S.streak, last = st.lastDay;
  if (last === t) return null;
  let msg = null;
  if (last === t - 1) st.count++;
  else if (last === t - 2 && st.shields > 0) { st.shields--; st.count++; msg = 'shield'; }
  else st.count = 1;
  st.lastDay = t;
  st.days = [...(st.days || []).filter(d => d > t - 60), t];
  if (st.count > st.best) st.best = st.count;
  if (st.count > 0 && st.count % 7 === 0) st.shields = Math.min(2, st.shields + 1);
  if (st.count >= 3) award('streak3');
  if (st.count >= 7) award('streak7');
  if (st.count >= 30) award('streak30');
  const h = new Date().getHours();
  if (h >= 22 || h < 4) award('nightowl');
  if (h >= 4 && h < 7) award('earlybird');
  save(); emit('stats');
  emit('played', { count: st.count, msg });
  return msg;
}

// ---- activity log (for weekly recap) ----
export function log(k, data = {}) {
  S.log.push({ t: Date.now(), k, ...data });
  if (S.log.length > 800) S.log = S.log.slice(-800);
  save();
}

// ---- badges ----
import { BADGES } from '../data/badges.js';
export function award(id) {
  if (S.badges[id] || !BADGES[id]) return false;
  S.badges[id] = Date.now(); save();
  emit('badge', { id, ...BADGES[id] });
  return true;
}

// ---- spaced review ----
export function recordAnswer(qid, correct) {
  const t = today();
  if (correct) {
    S.stats.correct++;
    const it = S.srs[qid] || { box: 0 };
    it.box = Math.min(INTERVALS.length, (it.box || 0) + 1);
    it.due = t + INTERVALS[it.box - 1];
    it.right = (it.right || 0) + 1;
    S.srs[qid] = it;
  } else {
    S.stats.wrong++;
    S.srs[qid] = { box: 1, due: t + 1, right: S.srs[qid]?.right || 0 };
    const m = S.mistakes[qid] || { count: 0 };
    m.count++; m.at = Date.now();
    S.mistakes[qid] = m;
  }
  save(); emit('review');
}
export function fixMistake(qid) {
  if (S.mistakes[qid]) {
    delete S.mistakes[qid]; S.stats.mistakesFixed++;
    if (S.stats.mistakesFixed >= 5) award('masher');
    save(); emit('review');
  }
}
export function dueReviews(bank) {
  const t = today();
  return Object.entries(S.srs)
    .filter(([id, it]) => it.due <= t && bank[id] && !S.mistakes[id])
    .sort((a, b) => a[1].due - b[1].due || a[1].box - b[1].box)
    .map(([id]) => id);
}
export function mistakeList(bank, readyOnly = true) {
  const cutoff = Date.now() - 10 * 60 * 1000; // come back at least 10 min later
  return Object.entries(S.mistakes)
    .filter(([id, m]) => bank[id] && (!readyOnly || m.at <= cutoff))
    .sort((a, b) => a[1].at - b[1].at).map(([id]) => id);
}

