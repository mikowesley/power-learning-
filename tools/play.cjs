// Plays through levels automatically to test them.
const { chromium, devices } = require('playwright');
const OUT = process.env.OUT, LEVELS = (process.env.LV || '1,2,3,4').split(',').map(Number);
const DEV = process.env.DEV || 'iPhone 13';
(async () => {
  const { QBANK } = await import('../js/data/levels.js');
  const b = await chromium.launch();
  const ctx = DEV === 'laptop' ? await b.newContext({ viewport: { width: 1366, height: 800 } }) : await b.newContext({ ...devices[DEV], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('http://localhost:8123/');
  await p.evaluate(() => { localStorage.clear(); });
  await p.evaluate((s) => localStorage.setItem('powerup-save-v1', JSON.stringify({ v: 1, onboarded: true, name: 'Tester', levels: s })), JSON.parse(process.env.PRE || '{}'));
  const shot = async n => p.screenshot({ path: `${OUT}/${n}.png` });
  const edge = async e => { await p.click(`rect[data-edge="${e}"]`, { force: true }); await p.waitForTimeout(120); };
  const tool = async t => { if (!(await p.locator(`.part.sel[data-type="${t}"]`).count())) await p.click(`.part[data-type="${t}"]`); await p.waitForTimeout(100); };
  const place = async (t, e) => { await tool(t); await edge(e); };
  async function clickText(t) { while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').first().click(); await p.waitForTimeout(400); } await p.locator('button', { hasText: t }).last().click(); await p.waitForTimeout(350); }
  async function answerQuiz(prefix, wrongFirst) {
    for (let k = 0; k < 3; k++) {
      await p.waitForSelector('.qtext');
      const qt = (await p.textContent('.qtext')).trim();
      const q = Object.values(QBANK).find(x => x.q.replace(/\*\*/g, '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1') === qt);
      if (!q) throw new Error('question not found: ' + qt);
      const correct = q.o[q.a];
      const opts = p.locator('.opt');
      const n = await opts.count();
      for (let i = 0; i < n; i++) {
        const t = (await opts.nth(i).textContent()).slice(1).trim();
        if ((t === correct) !== (wrongFirst && k === 0)) { await opts.nth(i).click(); break; }
      }
      await p.waitForTimeout(400);
      if (k === 0) await shot(prefix + '-quiz');
      await p.locator('.feedback .btn').click();
      await p.waitForTimeout(300);
    }
  }
  async function finishLesson(id) {
    await shot(id + '-reward');
    await clickText('Continue');
    if (await p.locator('.mbox').count()) { await p.click('.mbox', { force: true }); await p.waitForTimeout(700); await shot(id + '-box'); await clickText('Sweet'); }
    await shot(id + '-mission');
    await clickText('I\'ll do it later');
    if (await p.locator('text=Build it for real').count()) { await shot(id + '-snap'); await clickText('I built it!'); await p.waitForTimeout(1200); }
    if (await p.locator('.cliff').count()) { await shot(id + '-cliff'); await clickText('Open Stage'); }
    await p.waitForTimeout(600);
  }
  async function startLesson(id) {
    await p.goto('http://localhost:8123/#/lesson/' + id); await p.waitForTimeout(1500);
    while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').first().click(); await p.waitForTimeout(400); }
    await clickText('Let\'s go');
    for (let i = 0; i < 4; i++) { await p.locator('.btn').last().click(); await p.waitForTimeout(450); }
  }
  for (const id of LEVELS) {
    await startLesson(id);
    if (id === 1) {
      await place('battery', 'v:0:0'); await place('bulb', 'v:0:2');
      await shot('1-partial');
      for (const e of ['h:0:0', 'h:0:1', 'h:1:0', 'h:1:1']) await place('wire', e);
      await p.waitForTimeout(700); await shot('1-lit');
      await clickText('Next task');
      await p.click('rect[data-edge="h:0:1"]', { force: true }); await p.waitForTimeout(200);
      await shot('1-menu');
      await clickText('Remove'); await p.waitForTimeout(800); await shot('1-dark');
      await clickText('Challenge complete');
    }
    if (id === 2) {
      // round 1: 2 cells
      for (let k = 0; k < 2; k++) { await p.locator('.slots').nth(1).locator('.cell').first().click(); await p.waitForTimeout(100); }
      await shot('2-r1'); await clickText('Power on'); await p.waitForTimeout(300); await clickText('Next device');
      // round 2: flip preset, add 2
      await p.locator('.slots').first().locator('.cell').first().click();
      for (let k = 0; k < 2; k++) { await p.locator('.slots').nth(1).locator('.cell').first().click(); await p.waitForTimeout(100); }
      await clickText('Power on'); await p.waitForTimeout(300); await shot('2-r2'); await clickText('Next device');
      // round 3: avoid dead (2nd)
      await p.locator('.slots').nth(1).locator('.cell').nth(1).click(); // dead first to test
      await p.locator('.slots').nth(1).locator('.cell').nth(0).click();
      await p.locator('.slots').nth(1).locator('.cell').nth(0).click();
      await p.locator('.slots').nth(1).locator('.cell').nth(0).click();
      await clickText('Power on'); await p.waitForTimeout(300); await shot('2-r3-dead');
      await clickText('Empty the holder');
      const cells = p.locator('.slots').nth(1).locator('.cell:not(.dead)');
      for (let k = 0; k < 4; k++) { await cells.first().click(); await p.waitForTimeout(100); }
      await clickText('Power on'); await p.waitForTimeout(300);
      await clickText('Challenge complete');
    }
    if (id === 3) {
      const pick = async (v, a) => { await p.locator('.choice', { hasText: new RegExp('^' + v + ' V$') }).click(); await p.locator('.choice', { hasText: new RegExp('^' + a + ' A$') }).click(); await p.waitForTimeout(200); };
      await pick(5, 2); await shot('3-r1'); await clickText('Next');
      await pick(9, 2); await clickText('Next');
      await pick(20, 3); await clickText('Next');
      await p.locator('.choice', { hasText: 'Some tie' }).click(); await clickText('Race');
      await p.waitForTimeout(3900); await shot('3-race');
      await clickText('Challenge complete');
    }
    if (id === 4) {
      await place('switch', 'h:0:1'); await p.waitForTimeout(200); await shot('4-switch-off');
      await edge('h:0:1'); await p.waitForTimeout(800); await shot('4-switch-on'); await clickText('Next task');
      await place('bulb', 'h:0:0'); await place('bulb', 'h:0:1');
      for (const e of ['v:0:2', 'h:1:1', 'h:1:0']) await place('wire', e);
      await p.waitForTimeout(800); await shot('4-series'); await clickText('Next task');
      await place('bulb', 'v:0:1'); await place('bulb', 'v:0:2');
      for (const e of ['h:0:0', 'h:0:1', 'h:1:0', 'h:1:1']) await place('wire', e);
      await p.waitForTimeout(800); await shot('4-parallel'); await clickText('Next task');
      await p.waitForTimeout(300); await shot('4-short');
      await edge('v:0:1'); await clickText('Remove'); await p.waitForTimeout(800); await shot('4-fixed');
      await clickText('Challenge complete');
    }
    await p.waitForTimeout(500);
    await answerQuiz(String(id), id === 1);
    await finishLesson(id);
  }
  await p.goto('http://localhost:8123/#/map'); await p.waitForTimeout(1200); await shot('map');
  console.log(errs.join('\n') || 'no errors');
  console.log(await p.evaluate(() => localStorage.getItem('powerup-save-v1').slice(0, 600)));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
