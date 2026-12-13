// Old-save safety test: loads saves from older versions, visits every screen, and checks
// that no saved value was lost or changed (new fields may be added; old ones must survive).
const { chromium } = require('playwright');
const KEY = 'powerup-save-v1';
const t = Math.round(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 864e5);
// 1) A save shaped like the very first version (no factsSeen, no workshop, no placementDone).
const early = {
  v: 1, created: 1795000000000, name: 'Mike', onboarded: true, xp: 777, coins: 321,
  streak: { count: 4, best: 9, lastDay: t - 1, shields: 1, days: [t - 4, t - 3, t - 2, t - 1] },
  lastOpenDay: t, levels: { 1: { status: 'done', stars: 3, at: 1795000001000, snap: 1795000002000 }, 2: { status: 'done', stars: 2, at: 1795000003000 }, 3: { status: 'skipped', at: 1795000004000 } },
  srs: { L1q1: { box: 2, due: t + 1, right: 2 } }, mistakes: { L2q2: { count: 1, at: 1795000005000 } },
  missions: { 1: { accepted: 1795000006000, done: 1795000007000 } },
  notes: [{ id: 1, ts: 1795000008000, text: 'Watts = volts × amps', src: null }],
  log: [{ t: 1795000009000, k: 'lesson', id: 1, stars: 3 }], badges: { first: 1795000010000, loop: 1795000011000 },
  owned: { h_led: 1795000012000, hat_party: true }, hat: 'party', daily: { '2026-11-30': { done: true, score: 2, total: 3 } },
  feed: { seen: { f1: 1 }, liked: { f2: true }, answered: { q1: 1 } }, words: { volt: 1795000013000 },
  sandbox: { bulbsLit: 3, shorts: 1 }, stats: { correct: 12, wrong: 3, mistakesFixed: 1, boxes: 2, lessons: 3 }, settings: { sound: false, haptics: true },
};
// 2) A recent save (has factsSeen + workshop progress).
const recent = JSON.parse(JSON.stringify(early));
Object.assign(recent, { factsSeen: { 1: [0, 1, 2] }, placementDone: true, workshop: { builds: { 1: { stars: 3, at: 1796000000000, last: 1796000000000, plays: 1 }, 3: { stars: 2, at: 1796000000000, last: 1796000000000, plays: 2 } }, daily: { '2026-01-02': true } } });

// 3) A save with Library progress from older lists: old book ids (b1, n1-n6) and a removed video.
const withLibrary = JSON.parse(JSON.stringify(recent));
withLibrary.library = { books: { b1: { s: 'finished', paid: 1, at: 1797000000000 }, n1: { s: 'finished', paid: 1, at: 1797000000000 }, n6: { s: 'listening' } }, videos: { 'v-teded-batt': { w: 1797000000000, paid: 1 }, 'v-cps-elec': { w: 1797000000000, paid: 1 } }, plan: { start: '2026-09-01', done: { '1-0': 1, '2-3': 1 } } }; // old book ids (b1, n1-n6) and a removed video id

function lost(before, after, path = '') {
  const out = [];
  for (const k of Object.keys(before)) {
    const p = path + '.' + k;
    if (!(k in (after || {}))) { out.push('missing ' + p); continue; }
    const a = before[k], b = after[k];
    if (a && typeof a === 'object' && !Array.isArray(a)) out.push(...lost(a, b, p));
    else if (Array.isArray(a)) { if (!Array.isArray(b) || b.length < a.length) out.push('shrunk ' + p); else a.forEach((x, i) => { if (JSON.stringify(x) !== JSON.stringify(b[i])) out.push('changed ' + p + '[' + i + ']'); }); }
    else if (k !== 'lastOpenDay' && a !== b) out.push(`changed ${p}: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
  }
  return out;
}
(async () => {
  const b = await chromium.launch();
  let fails = 0;
  for (const [label, save] of [['early save', early], ['recent save', recent], ['library save', withLibrary]]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(([k, s]) => { if (!sessionStorage.s) { localStorage.setItem(k, s); sessionStorage.s = 1; } }, [KEY, JSON.stringify(save)]);
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    const routes = (process.env.ROUTES || 'map,workshop,workshop/job/checkin,workshop/bench,workshop/daily,feed,review,power,more,notes,glossary,badges,daily,settings,library,math').split(',');
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.waitForTimeout(800);
    for (const r of routes) { await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/' + r); await p.waitForTimeout(500); }
    const after = await p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    const diffs = lost(save, after);
    const ok = !diffs.length && !errs.length;
    console.log((ok ? 'PASS ' : 'FAIL ') + `${label}: ${diffs.length} lost/changed values, ${errs.length} page errors`);
    diffs.slice(0, 10).forEach(d => console.log('   ' + d)); errs.slice(0, 5).forEach(e => console.log('   ERR ' + e));
    if (!ok) fails++;
    await ctx.close();
  }
  await b.close(); process.exit(fails ? 1 : 0);
})();
