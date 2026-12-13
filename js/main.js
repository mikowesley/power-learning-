import { h, toast, sheet, closeSheet, modal } from './core/ui.js';
import { S, save, on, rankInfo, streakNow, dueReviews, mistakeList, today, addCoins } from './core/store.js';
import { sfx, confetti, buzz } from './core/fx.js';
import { say, sparky } from './core/mascot.js';
import { QBANK } from './data/levels.js';

window.APP_VERSION = '1.0.0';
const view = document.getElementById('view');
const topbar = document.getElementById('topbar');
const tabbar = document.getElementById('tabbar');

export function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

const TABS = [
  ['#/map', '🗺️', 'Journey'], ['#/workshop', '🛠️', 'Workshop'], ['#/feed', '📰', 'Feed'], ['#/review', '🧠', 'Review'], ['#/power', '🏗️', 'Power'], ['#/more', '☰', 'More'],
];

function drawTop() {
  const st = streakNow();
  const r = rankInfo();
  const fs = 1 + Math.min(st.count, 30) / 30 * 0.6;
  topbar.innerHTML = '';
  topbar.append(
    h('button.chip', { 'aria-label': 'Streak', onclick: streakSheet }, h('span.flame' + (st.alive ? '' : '.out'), { style: { '--fs': fs, fontSize: (1.1 * fs) + 'rem' } }, '🔥'), String(st.count)),
    h('button.rankbox', { 'aria-label': 'Rank', onclick: () => go('#/ranks') }, h('div.rankname', `${r.rank.e} ${r.rank.name}`), h('div.bar', h('i', { style: { width: (r.pct * 100) + '%' } }))),
    h('button.chip#coinchip', { 'aria-label': 'Coins', onclick: () => go('#/power') }, '🪙', String(S.coins)));
}
function drawTabs(active) {
  const n = dueReviews(QBANK).length + mistakeList(QBANK).length;
  tabbar.innerHTML = '';
  TABS.forEach(([href, e, label]) => tabbar.appendChild(h('button.tab' + (active === href ? '.on' : ''), { onclick: () => { sfx('tap'); go(href); } },
    h('span.ti', e), label, href === '#/review' && n ? h('span.badge', String(n)) : null)));
}

function streakSheet() {
  const st = streakNow();
  sfx('tap');
  sheet(h('div.stack.center',
    h('div', { style: { fontSize: (3 + Math.min(st.count, 30) / 10) + 'rem' } }, st.alive ? '🔥' : '🕯️'),
    h('h2', st.count ? `${st.count}-day streak!` : 'Light your flame!'),
    h('p.muted', st.playedToday ? 'You\'ve learned something today. Your flame grows every day you play.' : 'Do any lesson, review, daily challenge or a few Feed cards today to grow your flame.'),
    h('div.card', h('b', `🛡️ Streak shields: ${S.streak.shields}`), h('p.small.muted', { style: { margin: '4px 0 0' } }, 'Miss one day? A shield saves your streak automatically. Earn a new shield every 7 days in a row (you can hold 2).')),
    h('p.small.muted', `Best streak: ${S.streak.best} days`),
    h('button.btn', { onclick: () => { closeSheet(); go('#/daily'); } }, 'Open the 14-day calendar')));
}

const routes = {};
// Each route loads its screen module first; the screen only draws if it's still the latest route.
function lazy(path, name) { return async () => (await import(path))[name]; }
Object.assign(routes, {
  map: lazy('./screens/map.js', 'mapScreen'),
  lesson: lazy('./screens/lesson.js', 'lessonScreen'),
  feed: lazy('./screens/feed.js', 'feedScreen'),
  review: lazy('./screens/review.js', 'reviewScreen'),
  power: lazy('./screens/power.js', 'powerScreen'),
  more: lazy('./screens/more.js', 'moreScreen'),
  missions: lazy('./screens/more.js', 'missionsScreen'),
  notes: lazy('./screens/more.js', 'notesScreen'),
  glossary: lazy('./screens/more.js', 'glossaryScreen'),
  badges: lazy('./screens/more.js', 'badgesScreen'),
  ranks: lazy('./screens/more.js', 'ranksScreen'),
  snaps: lazy('./screens/more.js', 'snapsScreen'),
  settings: lazy('./screens/more.js', 'settingsScreen'),
  daily: lazy('./screens/daily.js', 'dailyScreen'),
  sandbox: lazy('./screens/sandbox.js', 'sandboxScreen'),
  welcome: lazy('./screens/onboard.js', 'welcomeScreen'),
  placement: lazy('./screens/onboard.js', 'placementScreen'),
  workshop: lazy('./screens/workshop.js', 'workshopScreen'),
  library: lazy('./screens/library.js', 'libraryScreen'),
  math: lazy('./math/screen.js', 'mathScreen'),
});
const TAB_OF = { workshop: '#/workshop', map: '#/map', feed: '#/feed', review: '#/review', power: '#/power', more: '#/more', missions: '#/more', notes: '#/more', glossary: '#/more', badges: '#/more', ranks: '#/more', snaps: '#/more', settings: '#/more', daily: '#/map', sandbox: '#/more', library: '#/more', math: '#/more' };

let routing = 0;
async function route() {
  const my = ++routing;
  let [, name, ...args] = (location.hash || '#/map').split('/');
  if (!S.onboarded && name !== 'welcome' && name !== 'placement' && name !== 'lesson') { location.hash = '#/welcome'; return; }
  if (!routes[name]) name = 'map';
  let screen;
  try { screen = await routes[name](); } catch (e) { screen = null; console.error(e); }
  if (my !== routing) return; // a newer navigation started while this one loaded
  closeSheet(true);
  document.querySelectorAll('.dragghost').forEach(g => g.remove());
  document.body.classList.remove('fullscreen', 'shop');
  view.innerHTML = '';
  view.classList.remove('fadein'); void view.offsetWidth; view.classList.add('fadein');
  drawTop(); drawTabs(TAB_OF[name]);
  window.scrollTo(0, 0);
  try { if (!screen) throw new Error('screen failed to load'); await screen(view, ...args); }
  catch (e) {
    console.error(e);
    if (my === routing) { view.innerHTML = ''; view.append(h('div.card.center', h('h2', '😵 Oops, something sparked.'), h('p.muted', 'Try going back to the map. Your progress is safe.'), h('button.btn', { onclick: () => go('#/map') }, 'Back to the map'))); }
  }
  const sp = document.getElementById('boot-splash'); if (sp) { sp.style.transition = 'opacity .3s'; sp.style.opacity = 0; setTimeout(() => sp.remove(), 320); }
}
window.addEventListener('hashchange', route);

// global celebrations
on('stats', () => { if (!document.body.classList.contains('fullscreen')) drawTop(); else drawTop(); });
on('review', () => drawTabs(TAB_OF[(location.hash.split('/')[1]) || 'map']));
// Inside the Workshop (body.shop) there are no mascots or emoji: badges show as a plain note and a
// rank-up waits until the player leaves the bench.
const inShop = () => document.body.classList.contains('shop');
on('badge', b => { setTimeout(() => { toast(inShop() ? `<div><div class="small muted">New badge</div>${b.n}</div>` : `<span style="font-size:1.8rem">${b.e}</span><div><div class="small muted">New badge!</div>${b.n}</div>`, 3500); sfx('coin'); buzz([15, 30, 15]); }, 600); });
let pendingRank = null;
function showRank(r) {
  sfx('levelup'); confetti(180); buzz([40, 60, 40, 60, 100]);
  const close = modal(h('div.stack', h('div.rarity', { style: { color: 'var(--yellow)' } }, 'Rank up!'), h('div', { style: { fontSize: '4.5rem' } }, r.e), h('h1', r.name), say('You\'re getting seriously electric. ⚡', 'party', 50), h('button.btn', { onclick: () => close() }, 'Let\'s keep going!')));
}
on('rankup', r => { setTimeout(() => { if (inShop()) pendingRank = r; else showRank(r); }, 1200); });
window.addEventListener('hashchange', () => setTimeout(() => { if (pendingRank && !inShop()) { const r = pendingRank; pendingRank = null; showRank(r); } }, 600));
on('played', d => { if (d.msg === 'shield') setTimeout(() => toast('🛡️ A streak shield saved your flame! Welcome back.', 3500), 900); });

// welcome back: gentle bonus, never guilt
function welcomeBack() {
  const t = today();
  const last = S.lastOpenDay;
  S.lastOpenDay = t; save();
  if (!S.onboarded || last == null || t - last < 2) return;
  addCoins(20);
  setTimeout(() => {
    sfx('coin');
    const close = modal(h('div.stack', sparky('party', 100), h('h2', `Welcome back${S.name ? ', ' + S.name : ''}! 👋`), h('p', 'I missed you! Here\'s a little welcome-back gift.'), h('div.bigstat', '+20 🪙'),
      h('p.small.muted', 'Pick up right where you left off. Even one 2-minute lesson counts.'), h('button.btn', { onclick: () => close() }, 'Let\'s go!')));
  }, 700);
}

// install / home screen
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
export function installHelp() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) { toast('✅ You\'re already playing the app version!'); return; }
  if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; }); return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  sheet(h('div.stack', h('h2', '📲 Add Power Up! to your home screen'),
    ios ? h('ol', h('li', 'Open this page in ', h('b', 'Safari'), '.'), h('li', 'Tap the ', h('b', 'Share'), ' button (a square with an arrow pointing up).'), h('li', 'Scroll down and tap ', h('b', 'Add to Home Screen'), '.'), h('li', 'Tap ', h('b', 'Add'), '. Done! Open it from the ⚡ icon.'))
      : h('ol', h('li', 'Open this page in ', h('b', 'Chrome'), '.'), h('li', 'Tap the ', h('b', '⋮ menu'), ' (top right).'), h('li', 'Tap ', h('b', 'Add to Home screen'), ' or ', h('b', 'Install app'), '.'), h('li', 'Tap ', h('b', 'Install'), '. Done!')),
    h('p.small.muted', 'It works offline too, and your progress stays saved on this device.'),
    h('button.btn', { onclick: () => closeSheet() }, 'Got it')));
}

// offline + updates
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw && nw.addEventListener('statechange', () => {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) {
          toast(h('div', '✨ New levels arrived! ', h('button.btn.small', { style: { pointerEvents: 'auto', display: 'inline-flex', marginLeft: '6px' }, onclick: () => location.reload() }, 'Refresh')), 8000);
        }
      });
    });
  }).catch(() => { });
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }

welcomeBack();
route();
