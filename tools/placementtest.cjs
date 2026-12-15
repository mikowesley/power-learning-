// Placement test: all right → skips Stages 1-3 only; one miss in Stage 2 → skips Stage 1 only. Checks the map message.
const { chromium } = require('playwright');
const de = s => String(s).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ').replace(/\s+/g, ' ').replace(/ ([,.!?:;)])/g, '$1').trim();
(async () => {
  const { PLACEMENT } = await import('../js/data/placement.js');
  const b = await chromium.launch();
  let fails = 0;
  const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
  async function run(missIndex, seed) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(s => { if (!sessionStorage.getItem('s')) { localStorage.setItem('powerup-save-v1', s); sessionStorage.setItem('s', 1); } }, JSON.stringify(seed || { v: 1, onboarded: true }));
    const p = await ctx.newPage();
    if (seed) { await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.waitForTimeout(900); return p; }
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/placement'); await p.waitForTimeout(800);
    await p.locator('button', { hasText: 'Start' }).click();
    for (let i = 0; i < PLACEMENT.length; i++) {
      const qt = (await p.textContent('.qtext')).trim();
      const q = PLACEMENT.find(x => de(x.q) === de(qt));
      const want = PLACEMENT.indexOf(q) === missIndex ? q.o[1] : q.o[q.a];
      const opts = p.locator('.opt');
      for (let k = 0; k < await opts.count(); k++) if (de((await opts.nth(k).textContent()).slice(1)) === de(want)) { await opts.nth(k).click(); break; }
      await p.waitForTimeout(250); await p.locator('.feedback .btn').click(); await p.waitForTimeout(200);
    }
    await p.waitForTimeout(400);
    const headline = await p.textContent('h1');
    await p.locator('button', { hasText: 'Open the journey' }).click(); await p.waitForTimeout(900);
    while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').first().click(); await p.waitForTimeout(300); }
    p.headline = headline;
    return p;
  }
  const bubble = p => p.locator('.bubble').first().textContent();
  const counter = p => p.locator('.sectiontitle .small').first().textContent();
  check(PLACEMENT.every(q => q.stage <= 3) && [1, 2, 3].every(s => PLACEMENT.filter(q => q.stage === s).length === 3), '9 questions: 3 per stage, Stages 1-3 only');
  let p = await run(-1);
  check(/skipped 3 stages/.test(p.headline), 'perfect score skips 3 stages: ' + p.headline);
  check(/You tested out of 13 levels\. Next up: .*Transformers/.test(await bubble(p)), 'map says tested out of 13, next up level 14: ' + await bubble(p));
  check((await counter(p)) === '0 done · 13 skipped', 'counter shows "0 done · 13 skipped": ' + await counter(p));
  check(!/finished the whole journey/.test(await bubble(p)), 'map does not claim the journey is finished');
  await p.screenshot({ path: (process.env.OUT || '.') + '/placement-map.png' });
  p = await run(4); // miss a Stage 2 question
  check(/skipped 1 stage!/.test(p.headline), 'one Stage 2 miss → only Stage 1 skipped: ' + p.headline);
  check((await counter(p)) === '0 done · 4 skipped', 'counter shows "0 done · 4 skipped"');
  p = await run(0); // miss in Stage 1
  check(/start from the top/.test(p.headline), 'Stage 1 miss → nothing skipped');
  // old save that skipped Stages 4-5 gets them reopened
  const lv = {}; for (let i = 1; i <= 19; i++) lv[i] = { status: 'skipped' }; lv[1] = { status: 'done', stars: 3 };
  p = await run(null, { v: 1, onboarded: true, levels: lv });
  check(/You tested out of 12 levels\. Next up: .*Transformers/.test(await bubble(p)), 'old all-skipped save: Stages 4-5 reopened, message correct');
  check((await counter(p)) === '1 done · 12 skipped', 'counter: ' + await counter(p));
  const all = {}; for (let i = 1; i <= 19; i++) all[i] = { status: 'done', stars: 2 };
  p = await run(null, { v: 1, onboarded: true, levels: all });
  check(/finished the whole journey/.test(await bubble(p)) && (await counter(p)) === '19/19 levels', 'all 19 done → finished message, 19/19');
  console.log(`${fails} failed`);
  await b.close(); process.exit(fails ? 1 : 0);
})();
