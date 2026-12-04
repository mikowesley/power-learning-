// Workshop end-to-end test on a 390x844 phone screen: hub, builds 1-3 (success + fun fails), meter, stars, share card.
const { chromium } = require('playwright');
const OUT = process.env.OUT || '.';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const lv = {}; for (let i = 1; i <= 4; i++) lv[i] = { status: 'done', stars: 3 };
  await ctx.addInitScript(s => { if (!sessionStorage.s) { localStorage.setItem('powerup-save-v1', s); sessionStorage.s = 1; } }, JSON.stringify({ v: 1, onboarded: true, name: 'Mike', levels: lv }));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  let fails = 0;
  const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
  const shot = n => p.screenshot({ path: `${OUT}/ws-${n}.png` });
  const status = () => p.locator('.statusline').first().textContent();
  const tapEdge = async e => { await p.locator(`rect[data-edge="${e}"]`).first().tap({ force: true }); await p.waitForTimeout(150); };
  const tapNode = async n => { await p.locator(`circle[data-node="${n}"]`).tap({ force: true }); await p.waitForTimeout(150); };
  const pick = async id => { if (!(await p.locator(`.binpart.sel[data-part="${id}"]`).count())) await p.locator(`.binpart[data-part="${id}"]`).tap(); await p.waitForTimeout(100); };
  const menu = async label => { await p.locator('.popmenu button', { hasText: label }).tap(); await p.waitForTimeout(200); };
  const dial = async m => { await p.locator(`[aria-label="Meter mode ${m}"]`).tap(); await p.waitForTimeout(100); };
  const meter = async () => { await p.locator('.meterbtn').tap(); await p.waitForTimeout(150); };
  const power = async () => { await p.locator('.powerbtn').tap(); await p.waitForTimeout(350); };
  const nextOnScreen = async label => {
    const nb = p.locator('.nextbtn').last();
    try { await nb.waitFor({ timeout: 2000 }); } catch (e) { check(false, label + ': Next appears'); return; }
    await p.waitForTimeout(700); const r = await nb.boundingBox();
    check(r && r.y >= 0 && r.y + r.height <= 844, `${label}: Next on screen (y=${r && Math.round(r.y)})`);
    await nb.click(); await p.waitForTimeout(400);
  };
  const lcd = () => p.locator('.lcdval').textContent();

  // ---- hub ----
  await p.goto('http://localhost:8123/#/map'); await p.waitForTimeout(900);
  check(await p.locator('.tab', { hasText: 'Workshop' }).count() === 1, 'Workshop tab in the tab bar');
  await p.locator('.tab', { hasText: 'Workshop' }).tap(); await p.waitForTimeout(700);
  await shot('hub');
  check((await p.locator('.buildrow').count()) === 16, '16 builds listed');
  check(/Finish build 1 first/.test(await p.locator('.buildrow').nth(1).textContent()), 'build 2 waits for build 1');
  check(/Coming in a Workshop update/.test(await p.locator('.buildrow').nth(3).textContent()), 'build 4 shows coming soon');
  const ow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); check(!ow, 'hub has no sideways scroll');

  // ---- Build 1: Flashlight ----
  await p.locator('.buildrow').first().tap(); await p.waitForTimeout(500);
  await p.locator('button', { hasText: 'Open the workbench' }).tap(); await p.waitForTimeout(300);
  await meter(); await dial('V');
  await tapNode(0); await tapNode(1);
  check((await lcd()).trim() === '0.00', 'meter reads 0 V across a plain gap');
  await tapNode(0); await tapNode(2);
  check(/3\.00/.test(await lcd()), 'meter reads 3.00 V across the battery (power off): ' + await lcd());
  await shot('b1-meter');
  await nextOnScreen('B1 step 1');
  // fun fail: short circuit
  await pick('wire'); await tapEdge('h:0:0'); await tapEdge('h:1:0');
  await pick('switch'); await tapEdge('v:0:1');
  await tapEdge('v:0:1'); // toggle switch ON (opens menu)
  await p.locator('.popmenu button', { hasText: '✖' }).tap().catch(() => {});
  await power();
  check(/Short circuit/.test(await status()), 'fun fail: short circuit message: ' + await status());
  check(await p.locator('.smoke').count() > 0, 'fun fail: cartoon smoke puff');
  await shot('b1-short');
  // fix it: remove switch + top wire, then build it right
  await tapEdge('v:0:1'); await menu('Remove');
  check(/Power turned off|Power is off/.test(await p.locator('.toast').last().textContent().catch(() => '') + await status()), 'editing turns power off for safety');
  await tapEdge('h:0:0'); await menu('Remove');
  await pick('switch'); await tapEdge('h:0:0');
  await p.locator('.popmenu button', { hasText: '✖' }).tap().catch(() => {});
  await pick('led3'); await tapEdge('v:0:1');
  check(/\$3\.25/.test(await p.locator('.benchtools .pill').textContent()), 'cost tracker shows $3.25: ' + await p.locator('.benchtools .pill').textContent());
  await power();
  check(/switch is OFF/.test(await status()), 'power on with switch off: friendly hint');
  await tapEdge('h:0:0'); // toggles ON → lights
  await p.waitForTimeout(300);
  check(/Let there be light/.test(await status()), 'flashlight works: ' + await status());
  check(await p.locator('.eflow').count() > 0, 'moving dots show current');
  await shot('b1-lit');
  await nextOnScreen('B1 step 2');
  // step 3: amps then ohms
  await meter(); await dial('A'); await tapEdge('v:0:1');
  check(/\d/.test(await lcd()) && /MILLIAMPS/.test(await p.locator('.lcdunit').textContent()), 'amps reading: ' + await lcd());
  await dial('Ω'); await tapEdge('v:0:1');
  check(/Err/.test(await lcd()), 'ohms with power ON warns to turn power off');
  await power(); await tapEdge('v:0:1');
  check((await lcd()).trim() === '30', 'LED bulb reads 30 Ω: ' + await lcd());
  await nextOnScreen('B1 step 3');
  await p.waitForTimeout(1200);
  await shot('b1-finish');
  check(await p.locator('.starrow span:not(.off)').count() === 3, 'build 1: 3 stars (LED + under budget)');
  check(await p.locator('.realworld').count() === 1 && /lithium/.test(await p.locator('.realworld').textContent()), 'Real world card with safety rule');
  while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').last().click(); await p.waitForTimeout(300); }
  await p.locator('button', { hasText: 'Make my share card' }).click(); await p.waitForTimeout(600);
  check(await p.locator('.modal img').count() === 1, 'share card picture appears');
  await shot('b1-share');
  await p.locator('.modal button', { hasText: 'Done' }).click(); await p.waitForTimeout(300);
  while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').last().click(); await p.waitForTimeout(300); }
  await p.locator('button', { hasText: 'Back to the Workshop' }).click(); await p.waitForTimeout(600);
  check(/⭐⭐⭐/.test(await p.locator('.buildrow').first().textContent()), 'hub shows 3 stars on build 1');

  // ---- Build 2: Holiday lights ----
  await p.locator('.buildrow').nth(1).tap(); await p.waitForTimeout(400);
  await p.locator('button', { hasText: 'Open the workbench' }).tap(); await p.waitForTimeout(300);
  await p.locator('.binpart[data-part="minileds"]').tap(); await p.locator('[data-sock="0"]').tap({ force: true });
  await power();
  check(/empty socket/.test(await status()), 'series with gaps: dark + explains the gap');
  await p.locator('button', { hasText: 'Fill the rest' }).tap(); await p.waitForTimeout(300);
  await power(); await power();
  check(/All 10 glow/.test(await status()), 'series string lights: ' + await status());
  await shot('b2-series');
  await nextOnScreen('B2 step 1');
  await p.locator('[data-sock="4"]').tap({ force: true }); await p.waitForTimeout(300);
  check(/ALL 10 went dark/.test(await status()), 'one bulb out kills the series string');
  await meter(); await p.locator('[data-sock="4"]').tap({ force: true }); await p.waitForTimeout(300);
  check(/12\.0/.test(await status()), 'meter finds 12 V across the gap: ' + await status());
  await nextOnScreen('B2 step 2');
  await p.locator('.binpart[data-part="mini"]').tap(); await p.locator('[data-sock="0"]').tap({ force: true });
  await p.locator('.binpart[data-part="led12"]').tap(); await p.locator('button', { hasText: 'Fill the rest' }).tap(); await p.waitForTimeout(200);
  await power();
  check(/Pop!/.test(await status()), 'fun fail: 1.2 V bulb pops in parallel');
  await shot('b2-pop');
  await p.locator('[data-sock="0"]').tap({ force: true }); await p.waitForTimeout(200); // toss burned bulb
  await p.locator('.binpart[data-part="led12"]').tap(); await p.locator('[data-sock="0"]').tap({ force: true }); await p.waitForTimeout(300);
  check(/All 10 glow at full/.test(await status()), 'parallel string lights: ' + await status());
  await shot('b2-parallel');
  await nextOnScreen('B2 step 3');
  await p.locator('[data-sock="7"]').tap({ force: true }); await p.waitForTimeout(300);
  check(/still glowing/.test(await status()), 'parallel: others stay lit');
  await nextOnScreen('B2 step 4');
  await p.waitForTimeout(1000);
  check(await p.locator('.starrow span:not(.off)').count() === 3, 'build 2: 3 stars');
  while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').last().click(); await p.waitForTimeout(300); }
  await p.locator('button', { hasText: 'Back to the Workshop' }).click(); await p.waitForTimeout(500);

  // ---- Build 3: Fix a broken lamp (find each fault with the meter) ----
  await p.locator('.buildrow').nth(2).tap(); await p.waitForTimeout(400);
  await p.locator('button', { hasText: 'Open the workbench' }).tap(); await p.waitForTimeout(300);
  const ends = e => { const [k, r, c] = e.split(':'); const a = +r * 3 + +c; return k === 'h' ? [a, a + 1] : [a, a + 3]; };
  const parts = ['h:0:0', 'h:0:1', 'v:0:2', 'h:1:1', 'h:1:0'];
  for (let k = 0; k < 3; k++) {
    await power();
    await tapEdge('h:0:0'); await p.locator('.popmenu button', { hasText: '✖' }).tap().catch(() => {});
    if (k === 0) { check(/Still dark/.test(await status()), 'broken lamp stays dark with a hint'); await shot('b3-dark'); }
    await meter(); await dial('V');
    let bad = null;
    for (const e of parts) { const [a, c] = ends(e); await tapNode(a); await tapNode(c); if (parseFloat((await lcd()).replace('−', '')) > 11) { bad = e; break; } }
    check(!!bad, `lamp ${k + 1}: multimeter found the part with 12 V across it (${bad})`);
    if (k === 0) await shot('b3-found');
    if (k === 1) { const fine = parts.find(e => e !== bad && e !== 'h:0:0'); await meter(); await tapEdge(fine); await menu('Replace'); check(/was fine/.test(await status()), 'replacing a good part costs money + hint'); await meter(); }
    await meter(); // close meter
    await tapEdge(bad); await menu('Replace');
    await power();
    if (!(await p.locator('.nextbtn').count())) { const sw = p.locator('svg text', { hasText: 'OFF' }); if (await sw.count()) { await tapEdge('h:0:0'); await p.locator('.popmenu button', { hasText: '✖' }).tap().catch(() => {}); } }
    await p.waitForTimeout(300);
    check(/Fixed!/.test(await status()), `lamp ${k + 1} fixed: ` + await status());
    await nextOnScreen(`B3 lamp ${k + 1}`);
  }
  await p.waitForTimeout(1000);
  await shot('b3-finish');
  check(await p.locator('.starrow span:not(.off)').count() === 2, 'build 3: 2 stars (one wrong replacement = over budget)');
  while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').last().click(); await p.waitForTimeout(300); }
  await p.locator('button', { hasText: 'Back to the Workshop' }).click(); await p.waitForTimeout(500);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('powerup-save-v1')).workshop);
  check(saved && saved.builds[1]?.stars === 3 && saved.builds[2]?.stars === 3 && saved.builds[3]?.stars === 2, 'progress saved in the browser: ' + JSON.stringify(saved.builds));
  // Show me + Skip on a build step
  await p.locator('.buildrow').first().tap(); await p.waitForTimeout(400);
  await p.locator('button', { hasText: 'Open the workbench' }).tap(); await p.waitForTimeout(300);
  for (let i = 0; i < 3; i++) { await meter(); await dial('A'); await tapEdge('v:0:0'); await meter(); }
  check(await p.locator('.helprow .skiplink').count() === 1, 'after 3 wrong tries: Show me + Skip appear');
  await p.locator('.helprow button', { hasText: 'Show me' }).tap(); await p.waitForTimeout(200);
  check(await p.locator('circle.markpulse').count() === 2, 'Show me highlights the two battery dots');
  await shot('b1-showme');
  console.log(errs.length ? 'PAGE ERRORS:\n' + errs.join('\n') : 'no page errors', `· ${fails} failed`);
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
