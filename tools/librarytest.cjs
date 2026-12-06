// Library test: opens the Library, marks a book and a video, sets a plan date, reloads,
// and checks everything was saved. Also checks the More tile, map card and links.
const { chromium } = require('playwright');
const KEY = 'powerup-save-v1';
const BASE = process.env.BASE || 'http://localhost:8123';
const seed = { v: 1, created: 1795000000000, name: 'Tester', onboarded: true, placementDone: true, xp: 100, coins: 100,
  levels: { 1: { status: 'done', stars: 3, at: 1795000001000 } }, badges: { first: 1 },
  // marks from older book and video lists (b1, n1-n6, removed videos): they must load and be kept, just not shown
  library: { books: { b1: { s: 'finished', paid: 1, at: 1797000000000 }, n1: { s: 'finished', paid: 1, at: 1797000000000 }, n4: { s: 'listening' } },
    videos: { 'v-teded-batt': { w: 1797000000000, paid: 1 }, 'v-ve': { w: 1797000000000, paid: 1 } }, plan: { start: null, done: { '1-3': 1 } } } };
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([k, s]) => { if (!sessionStorage.s) { localStorage.setItem(k, s); sessionStorage.s = 1; } }, [KEY, JSON.stringify(seed)]);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const st = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  const dismiss = async () => { for (let i = 0; i < 4; i++) { const x = p.locator('#scrim.on, .scrim.on'); if (!(await x.count())) break; await p.keyboard.press('Escape'); await x.first().click({ position: { x: 5, y: 5 } }).catch(() => {}); await p.waitForTimeout(300); } };

  // map card + More tile
  await p.goto(BASE + '/#/map'); await p.waitForTimeout(1200);
  ok(await p.locator('.libnow').count() === 1, 'map shows the "Now listening" card');
  ok(/Book 1/.test(await p.locator('.libnow').innerText()), 'map card points at book 1');
  await p.goto(BASE + '/#/more'); await p.waitForTimeout(600);
  const tile = p.locator('.tile', { hasText: 'Books & videos' });
  ok(await tile.count() === 1, 'More has a Books & videos tile');
  await tile.click(); await p.waitForTimeout(700);
  ok(/#\/library/.test(p.url()), 'tile opens the Library');

  // books
  ok(await p.locator('.libbook').count() === 6, '6 books listed');
  const s0 = await st();
  ok(/0 of 6/.test(await p.locator('.libprog').innerText()) && s0.library.books.b1?.s === 'finished' && s0.library.books.n1?.s === 'finished' && !!s0.library.videos['v-ve']?.w, 'old save with old book and video ids loads (0 of 6, old marks kept)');
  ok(s0.levels['1']?.status === 'done' && s0.coins === 100, 'old save keeps its level progress and coins');
  ok(/French on Audible/.test(await p.locator('[data-item="p5"]').innerText()) && /French on Audible/.test(await p.locator('[data-item="p6"]').innerText()), 'books 5 and 6 say "Also in French on Audible"');
  ok(await p.locator('[data-item^="r"]').count() === 5, '5 "read on screen" items');
  ok(/Listening plan/.test(await p.locator('.libtabs').innerText()), 'tab is called Listening plan');
  ok(/1 hour a day at 1.25x/.test(await p.locator('body').innerText()), 'pace note at the top');
  const links = await p.locator('a[target="_blank"]').evaluateAll(as => as.map(a => [a.getAttribute('href') || '', a.innerText.trim()]));
  ok(links.length >= 11 && links.every(([h, t]) => /^https:\/\/\S+\.\S+/.test(h) && t), `all ${links.length} links are https, not empty, and open in a new tab`);
  const b1 = () => p.locator('[data-item="p1"]');
  await b1().locator('[data-mark="listening"]').click(); await p.waitForTimeout(300);
  ok((await st()).library?.books?.p1?.s === 'listening', 'book 1 marked Listening');
  const coins0 = (await st()).coins;
  await b1().locator('[data-mark="finished"]').click(); await p.waitForTimeout(400);
  let s = await st();
  ok(s.library.books.p1.s === 'finished' && s.coins === coins0 + 50, 'book 1 Finished gives +50 coins');
  ok(!!s.badges.listen1, 'Bookworm badge awarded');
  await dismiss();
  await b1().locator('[data-mark="finished"]').click(); await p.waitForTimeout(200);
  await b1().locator('[data-mark="finished"]').click(); await p.waitForTimeout(200);
  ok((await st()).coins === coins0 + 50, 'un-finishing and re-finishing does not pay twice');
  ok(/1 of 6/.test(await p.locator('.libprog').innerText()), 'progress bar says 1 of 6');

  // videos
  await p.locator('.libtabs [data-tab="videos"]').click(); await p.waitForTimeout(600);
  const first = await p.locator('.libvideo').first().getAttribute('data-item');
  ok(first === 'v-firstp', 'First Principles video pinned at the top');
  ok(await p.locator('.libvideo').count() === 15 && /0 of 15/.test(await p.locator('.libprog').innerText()), '15 videos listed, old removed videos not counted (0 of 15)');
  const vlinks = await p.locator('.libvideo a[target="_blank"]').evaluateAll(as => as.map(a => a.getAttribute('href') || ''));
  ok(vlinks.length === 15 && vlinks.every(h => /^https:\/\/\S+\.\S+/.test(h)), 'every video has a real https link');
  ok(/English subtitles/.test(await p.locator('[data-item="v-janco"]').innerText()), 'Jancovici course says English subtitles');
  const v = p.locator('[data-item="v-cps-elec"] input[type=checkbox]');
  const c1 = (await st()).coins;
  await v.check(); await p.waitForTimeout(300);
  s = await st();
  ok(!!s.library.videos['v-cps-elec']?.w && s.coins === c1 + 10, 'video marked Watched, +10 coins');

  // plan
  await p.locator('.libtabs [data-tab="plan"]').click(); await p.waitForTimeout(600);
  ok(await p.locator('.libweek').count() === 12, '12 weeks listed');
  ok(await p.evaluate(() => [...document.querySelectorAll('.libweek')].every(w => w.querySelectorAll('input[type=checkbox]').length >= 3)), 'every week shows its tasks');
  const d = new Date(Date.now() - 15 * 864e5);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  await p.locator('.libdate').fill(iso); await p.locator('.libdate').dispatchEvent('change'); await p.waitForTimeout(400);
  ok(await p.locator('.libweek').first().getAttribute('data-week') === '3' && /This week/.test(await p.locator('.libweek').first().innerText()), 'start date 15 days ago puts week 3 on top as "This week"');
  await p.locator('.libweek').first().locator('input[type=checkbox]').first().check(); await p.waitForTimeout(300);

  // reload and check everything survived
  await p.reload(); await p.waitForTimeout(1000);
  s = await st();
  ok(s.library.plan.start === iso && !!s.library.plan.done['3-0'], 'plan date and ticked task saved');
  ok(await p.locator('.libweek').first().locator('input[type=checkbox]').first().isChecked(), 'ticked task still ticked after reload');
  await p.goto(BASE + '/#/library/books/p1'); await p.waitForTimeout(700);
  ok(/Finished/.test(await p.locator('[data-item="p1"] .pill').innerText()), 'book 1 still Finished after reload');
  await p.goto(BASE + '/#/library/videos'); await p.waitForTimeout(700);
  ok(await p.locator('[data-item="v-cps-elec"] input[type=checkbox]').isChecked(), 'video still Watched after reload');
  await p.goto(BASE + '/#/map'); await p.waitForTimeout(1200);
  ok(/Book 2/.test(await p.locator('.libnow').innerText()) && /1 of 6/.test(await p.locator('.libnow').innerText()), 'map card moved on to book 2');

  // phone width: nothing wider than the screen
  for (const tab of ['books', 'videos', 'plan']) {
    await p.goto(BASE + '/#/library/' + tab); await p.waitForTimeout(600);
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(w <= 390, `${tab} tab fits 390px (scrollWidth ${w})`);
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? `${fails} failed` : 'no page errors · 0 failed');
  process.exit(fails ? 1 : 0);
})();
