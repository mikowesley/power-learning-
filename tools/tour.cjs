// Visits every screen with a sample save and screenshots it.
const { chromium, devices } = require('playwright');
const OUT = process.env.OUT, DEV = process.env.DEV || 'phone';
const ROUTES = (process.env.ROUTES || 'map,workshop,feed,review,power,power-plant,more,missions,notes,glossary,badges,ranks,snaps,settings,daily,sandbox,sandbox/circuit,placement,lesson/1,workshop/job/checkin,workshop/bench,workshop/daily,library,library-videos,library-plan,math,math-1').split(',');
(async () => {
  const b = await chromium.launch();
  const ctx = DEV === 'laptop' ? await b.newContext({ viewport: { width: 1366, height: 820 } }) : await b.newContext(DEV === 'phone' ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { ...devices[DEV], deviceScaleFactor: 1 });
  const done = Number(process.env.DONE || 4);
  const levels = {}; for (let i = 1; i <= done; i++) levels[i] = { status: 'done', stars: 1 + (i % 3), at: Date.now() - i * 864e5 };
  const t = Math.round(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 864e5);
  const save = { v: 1, onboarded: true, name: 'Mike', xp: 420, coins: 380, levels, lastOpenDay: t,
    streak: { count: 5, best: 5, lastDay: t - 1, shields: 1, days: [t - 5, t - 4, t - 3, t - 2, t - 1] },
    srs: { L1q1: { box: 1, due: t }, L2q2: { box: 2, due: t - 1 }, L3q1: { box: 3, due: t + 3 } },
    mistakes: { L4q2: { count: 1, at: Date.now() - 3600e3 } },
    missions: { 1: { accepted: Date.now() }, 2: { accepted: Date.now(), done: Date.now() } },
    notes: [{ id: 1, ts: Date.now(), text: 'Watts = volts × amps', src: null }],
    log: [{ t: Date.now() - 864e5, k: 'lesson', id: 3, stars: 3 }, { t: Date.now(), k: 'lesson', id: 4, stars: 2 }, { t: Date.now(), k: 'review', score: 4, n: 5 }],
    words: { volt: Date.now(), amp: Date.now() }, badges: { first: 1, loop: 1, stage1: 1, luckybolt: 1 }, owned: { h_led: 1, h_solar: 1, h_fan: 1, ...(process.env.PLANT ? { p_land: 1, p_sub: 1, p_pv1: 1, p_wind: 1, p_bess: 1 } : {}) } };
  if (process.env.PLANT) save.badges.stage2 = 1;
  await ctx.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('powerup-save-v1', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(save));
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.waitForTimeout(1200);
  for (const r of ROUTES) {
    const [name, sub] = r.split('-');
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/' + name + (sub ? '/' + sub : '')); await p.waitForTimeout(900);
    if (sub === 'plant') { await p.locator('.segs button', { hasText: 'My plant' }).click(); await p.waitForTimeout(400); }
    const ow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    if (ow) errs.push('HORIZONTAL OVERFLOW on ' + r);
    await p.screenshot({ path: `${OUT}/t-${DEV.replace(/ /g, '')}-${r.replace(/\//g, '_')}.png` });
  }
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
