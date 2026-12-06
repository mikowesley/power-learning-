// Workshop end-to-end test on a 390x844 phone screen: hub, builds 1-3 (success + fun fails), meter, stars, share card.
const { chromium } = require('playwright');
const OUT = process.env.OUT || '.';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const run = n => !ONLY || ONLY.includes(n);
(async () => {
  const b = await chromium.launch();
  let ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const lv = {}; for (let i = 1; i <= 4; i++) lv[i] = { status: 'done', stars: 3 };
  await ctx.addInitScript(s => { if (!sessionStorage.s) { localStorage.setItem('powerup-save-v1', s); sessionStorage.s = 1; } }, JSON.stringify({ v: 1, onboarded: true, name: 'Mike', levels: lv }));
  let p = await ctx.newPage();
  const errs = [];
  const watch = pg => { pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); };
  watch(p);
  let fails = 0;
  const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
  const shot = n => p.screenshot({ path: `${OUT}/ws-${n}.png` });
  const status = () => p.locator('.statusline').first().textContent();
  const tapEdge = async e => { const r = p.locator(`rect[data-edge="${e}"]`).first(); await r.evaluate(x => x.scrollIntoView({ block: 'center' })); await r.tap({ force: true }); await p.waitForTimeout(150); };
  const tapNode = async n => { const r = p.locator(`circle[data-node="${n}"]`); await r.evaluate(x => x.scrollIntoView({ block: 'center' })); await r.tap({ force: true }); await p.waitForTimeout(150); };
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

  if (run('w1')) {
  // ---- hub ----
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.waitForTimeout(900);
  check(await p.locator('.tab', { hasText: 'Workshop' }).count() === 1, 'Workshop tab in the tab bar');
  await p.locator('.tab', { hasText: 'Workshop' }).tap(); await p.waitForTimeout(700);
  await shot('hub');
  check((await p.locator('.buildrow').count()) === 16, '16 builds listed');
  check(/Finish build 1 first/.test(await p.locator('.buildrow').nth(1).textContent()), 'build 2 waits for build 1');
  check(!(await p.locator('.buildrow', { hasText: 'Coming in a Workshop update' }).count()), 'no build says coming soon');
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
  }

  // ---------- W2: builds 4-6, Sandbox, Daily Fix ----------
  async function seed(levels, builds) {
    const lv2 = {}; for (let i = 1; i <= levels; i++) lv2[i] = { status: 'done', stars: 3 };
    const wb = {}; for (let i = 1; i <= builds; i++) wb[i] = { stars: 2, at: 1, last: 1, plays: 1 };
    await ctx.close();
    ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(s => { if (!sessionStorage.s) { localStorage.setItem('powerup-save-v1', s); sessionStorage.s = 1; } }, JSON.stringify({ v: 1, onboarded: true, name: 'Mike', levels: lv2, workshop: { builds: wb } }));
    p = await ctx.newPage(); watch(p);
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.waitForTimeout(700);
  }
  const openBuild = async n => { await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/workshop'); await p.waitForTimeout(500); await p.locator('.buildrow').nth(n - 1).tap(); await p.waitForTimeout(400); await p.locator('button', { hasText: 'Open the workbench' }).tap(); await p.waitForTimeout(300); };
  const closeModals = async () => { while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').last().click(); await p.waitForTimeout(300); } };
  const finishStars = async (n, want) => { await p.waitForTimeout(1200); await closeModals(); const got = await p.locator('.starrow span:not(.off)').count(); check(got === want, `build ${n}: ${got} stars (expected ${want})`); check(await p.locator('.realworld').count() === 1, `build ${n}: Real world card`); };
  if (run('w2')) {
    await seed(5, 3);
    // Build 4: circuit board
    await openBuild(4);
    await pick('button'); await tapEdge('h:0:0'); await pick('wire'); await tapEdge('h:0:1'); await pick('ledred'); await tapEdge('v:0:2'); await pick('wire'); await tapEdge('h:1:1'); await tapEdge('h:1:0');
    await power(); await tapEdge('h:0:0'); await p.waitForTimeout(300);
    check(/270 mA/.test(await status()), 'B4: LED pops with no resistor: ' + await status());
    await shot('b4-pop');
    await nextOnScreen('B4 step 1');
    await tapEdge('h:0:1'); await menu('Remove');
    await pick('r33'); await tapEdge('h:0:1');
    await tapEdge('v:0:2'); await menu('New LED');
    await power();
    check(/33 Ω is too little/.test(await status()), 'B4: 33 Ω still pops the LED: ' + await status());
    await power(); await tapEdge('h:0:1'); await menu('Remove'); await pick('r330'); await tapEdge('h:0:1');
    await tapEdge('v:0:2'); await menu('New LED');
    await power();
    check(/steady red glow/.test(await status()), 'B4: 330 Ω = steady glow: ' + await status());
    await shot('b4-glow');
    await nextOnScreen('B4 step 2');
    await meter(); await dial('A'); await tapEdge('v:0:2');
    await dial('V'); await tapNode(1); await tapNode(2);
    check(/Ohm's law/.test(await status()), 'B4: Ohm\'s law check works: ' + await status());
    await nextOnScreen('B4 step 3');
    await finishStars(4, 2); // extra LED burned → over budget
    // Build 5: build a battery
    await openBuild(5);
    await pick('lemon'); await tapEdge('h:0:0'); await tapEdge('h:0:1');
    await pick('wire'); await tapEdge('h:0:2'); await tapEdge('h:0:3').catch(() => {});
    await pick('ledred'); await tapEdge('v:0:4');
    await power();
    check(/Not enough push|faintest/.test(await status()), 'B5: 2 lemons too weak: ' + await status());
    await tapEdge('h:0:2'); await menu('Remove');
    await pick('lemon'); await tapEdge('h:0:2'); await tapEdge('h:0:3');
    await power();
    check(/It glows!/.test(await status()), 'B5: 4 lemons glow: ' + await status());
    await shot('b5-lemons');
    await nextOnScreen('B5 step 1');
    await power(); await meter(); await dial('A'); await tapEdge('v:0:2');
    check(/hours/.test(await status()), 'B5: coin cell runtime: ' + await status());
    await nextOnScreen('B5 step 2');
    await pick('coin'); await tapEdge('v:0:1');
    await power();
    check(/upside down/.test(await status()), 'B5: upside-down cell is caught: ' + await status());
    await tapEdge('v:0:1'); await menu('Flip'); await power();
    check(/twice the runtime/.test(await status()), 'B5: parallel cells: ' + await status());
    await shot('b5-parallel');
    await nextOnScreen('B5 step 3');
    await finishStars(5, 2); // one cell powered on upside down
    // Build 6: phone repair shop
    await openBuild(6);
    await shot('b6-shop');
    for (let k = 0; k < 4; k++) {
      const name = await p.locator('.card b').first().textContent();
      await p.locator('.chip', { hasText: 'Look closely' }).tap();
      await p.locator('[aria-label="Meter mode V"]').tap(); await p.locator('.phonepart[data-p="battery"]').tap();
      const v = parseFloat(await p.locator('.lcdval').textContent());
      const look = await p.locator('.statusline').first().textContent();
      await p.locator('[aria-label="Meter mode Ω"]').tap(); await p.locator('.phonepart[data-p="port"]').tap();
      const port = (await p.locator('.lcdval').textContent()).trim();
      const fix = v < 1 || /puffed/.test(look) ? 'battery' : port === 'OL' ? 'port' : 'screen';
      if (k === 0) { const wrong = ['battery', 'port', 'screen'].find(x => x !== fix); await p.locator(`[data-swap="${wrong}"]`).tap(); await p.waitForTimeout(200); check(/Still broken/.test(await p.locator('.statusline').first().textContent()), 'B6: wrong part = still broken + costs money'); }
      await p.locator(`[data-swap="${fix}"]`).tap(); await p.waitForTimeout(300);
      check(/phone boots up/.test(await p.locator('.statusline').first().textContent()), `B6 customer ${k + 1} (${name.trim()}): diagnosed ${fix} with the meter`);
      if (k === 3) await shot('b6-swollen');
      await p.locator('button', { hasText: k < 3 ? 'Next customer' : 'Close the shop' }).tap(); await p.waitForTimeout(400);
    }
    await nextOnScreen('B6 shop');
    await finishStars(6, 2); // one wrong part on purpose
    // Sandbox (3+ builds) and Daily Fix
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/workshop'); await p.waitForTimeout(500);
    await p.locator('.tile', { hasText: 'Sandbox' }).tap(); await p.waitForTimeout(500);
    check((await p.locator('.binpart').count()) >= 10, 'Sandbox bin has the unlocked parts: ' + await p.locator('.binpart').count());
    await pick('v9'); await tapEdge('v:0:0'); await pick('r330'); await tapEdge('h:0:0'); await pick('ledred'); await tapEdge('v:0:1'); await pick('wire'); await tapEdge('h:1:0');
    await power();
    check(/LED is backwards/.test(await status()), 'Sandbox: backwards LED gets a hint');
    await tapEdge('v:0:1'); await menu('Flip'); await power();
    check(/It works/.test(await status()), 'Sandbox: free build lights up: ' + await status());
    await shot('sandbox');
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/workshop/daily'); await p.waitForTimeout(500);
    await power();
    const sw = p.locator('svg text', { hasText: 'OFF' }); if (await sw.count()) { await tapEdge('h:0:0'); await p.locator('.popmenu button', { hasText: '✖' }).tap().catch(() => {}); }
    for (let k = 0; k < 3; k++) { await p.locator('.board').tap({ position: { x: 5, y: 5 } }); }
    await power(); await power();
    // use Show me to find the fault, then fix it
    for (let k = 0; k < 4 && !(await p.locator('.helprow').count()); k++) { await tapEdge('h:0:0'); await p.locator('.popmenu button', { hasText: 'Replace' }).tap().catch(() => {}); await p.waitForTimeout(200); }
    await p.locator('.helprow button', { hasText: 'Show me' }).tap(); await p.waitForTimeout(200);
    const showText = await status();
    const edge = await p.evaluate(() => { const r = document.querySelector('rect.markpulse'); const g = r.closest('g'); const m = g.getAttribute('transform').match(/translate\(([\d.]+) ([\d.]+)\)/); const x = +m[1], y = +m[2]; let best = null, bd = 1e9; document.querySelectorAll('rect[data-edge]').forEach(e => { const t = e.getAttribute('transform').match(/translate\(([\d.]+) ([\d.]+)\)/); const d = Math.hypot(+t[1] - x, +t[2] - y); if (d < bd) { bd = d; best = e.dataset.edge; } }); return best; });
    await tapEdge(edge); await menu(/Flip/.test(showText) ? 'Flip' : 'Replace');
    if (!(await p.locator('.powerbtn.on').count())) await power(); else { await power(); await power(); }
    if (await p.locator('svg text', { hasText: 'OFF' }).count()) { await tapEdge('h:0:0'); await p.locator('.popmenu button', { hasText: '✖' }).tap().catch(() => {}); }
    await p.waitForTimeout(300);
    check(/Fixed!/.test(await status()), 'Daily Fix solved: ' + await status());
    await shot('dailyfix');
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/workshop'); await p.waitForTimeout(300); await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/workshop/daily'); await p.waitForTimeout(500);
    check(/is fixed/.test(await p.locator('#view').textContent()), 'Daily Fix shows "done for today" after solving');
  }

  // ---------- W3: builds 7-10 ----------
  const setRange = async (label, v) => { await p.locator(`input[aria-label="${label}"]`).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, v); await p.waitForTimeout(100); };
  const choose = async id => { await p.locator(`[data-choice="${id}"]`).first().tap(); await p.waitForTimeout(100); };
  const labStatus = () => p.locator('.bench .statusline').first().textContent();
  async function crank(untilRe, maxMs = 20000) {
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) {
      if (untilRe.test(await labStatus())) return true;
      const v = parseFloat(await lcd());
      if (!(v >= 2.9)) await p.locator('.crankbtn').dispatchEvent('pointerdown');
      await p.waitForTimeout(120);
    }
    return false;
  }
  if (run('w3')) {
    await seed(12, 6);
    // Build 7: electromagnet
    await openBuild(7);
    await pick('switch'); await tapEdge('h:0:0'); await pick('coil'); await tapEdge('v:0:1'); await pick('wire'); await tapEdge('h:1:0');
    await power(); await tapEdge('h:0:0'); await p.locator('.popmenu button', { hasText: '✖' }).tap().catch(() => {});
    check(/paperclips jump/.test(await status()), 'B7: coil picks up paperclips: ' + await status());
    await shot('b7-magnet');
    await tapEdge('h:0:0');
    check(/Clatter/.test(await status()), 'B7: switch off drops the clips: ' + await status());
    await nextOnScreen('B7 step 1');
    await choose('pencil'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(200);
    check(/Wood/.test(await labStatus()), 'B7: pencil core is weak: ' + await labStatus());
    await choose('iron'); await choose('25'); await choose('2'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(200);
    check(/gets hot/.test(await labStatus()), 'B7: short coil overheats: ' + await labStatus());
    await choose('100'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(200);
    check(/clips! More turns/.test(await labStatus()), 'B7: 100 turns lifts 12+ clips: ' + await labStatus());
    await shot('b7-lab');
    await nextOnScreen('B7 step 2');
    for (let k = 0; k < 6; k++) {
      const name = await p.locator('.scrapcard b').textContent();
      const steel = /Steel|Iron|steel|paperclips/.test(name);
      await p.locator(`[data-sort="${(k === 0 ? !steel : steel) ? 'grab' : 'pass'}"]`).tap(); await p.waitForTimeout(150);
      if (k === 0) check(/stick|steel/i.test(await labStatus()), 'B7: wrong sort explains why');
    }
    await nextOnScreen('B7 step 3');
    await finishStars(7, 2);
    // Build 8: motor & generator
    await openBuild(8);
    await pick('switch'); await tapEdge('h:0:0'); await pick('motor3'); await tapEdge('v:0:1'); await pick('wire'); await tapEdge('h:1:0');
    await power(); await tapEdge('h:0:0');
    check(/Whirr/.test(await status()), 'B8: fan spins: ' + await status());
    await shot('b8-fan');
    await nextOnScreen('B8 step 1');
    check(/clockwise/.test(await status()), 'B8: starts clockwise');
    await tapEdge('v:0:0'); await menu('Flip'); await power();
    check(/other way/.test(await status()), 'B8: flipped battery reverses the motor: ' + await status());
    await nextOnScreen('B8 step 2');
    for (let k = 0; k < 14; k++) { await p.locator('.crankbtn').dispatchEvent('pointerdown'); await p.waitForTimeout(40); }
    await p.waitForTimeout(300);
    check(/Pop!/.test(await labStatus()), 'B8: cranking too fast pops the bulb: ' + await labStatus());
    await p.waitForTimeout(2500);
    check(await crank(/It glows/), 'B8: steady cranking lights the bulb');
    await shot('b8-crank');
    await nextOnScreen('B8 step 3');
    check(await crank(/All three glow/), 'B8: cranking 3 bulbs works');
    await nextOnScreen('B8 step 4');
    await finishStars(8, 1);
    // Build 9: wind turbine
    await openBuild(9);
    await p.locator('.powerbtn').tap(); await p.waitForTimeout(150);
    check(/not enough/.test(await labStatus()), 'B9: short blades too weak: ' + await labStatus());
    await choose('1.5'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(150);
    check(/over the \$150/.test(await labStatus()), 'B9: long blades over budget: ' + await labStatus());
    await choose('1'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(150);
    check(/Three blades/.test(await labStatus()), 'B9: 3 x 1 m works: ' + await labStatus());
    await shot('b9-design');
    await nextOnScreen('B9 step 1');
    await setRange('Wind speed', 5); await setRange('Wind speed', 10);
    await p.locator('[data-ans="2×"]').tap(); await p.locator('[data-ans="8×"]').tap(); await p.waitForTimeout(150);
    check(/CUBED/.test(await labStatus()), 'B9: cube rule answered');
    await nextOnScreen('B9 step 2');
    await p.locator('button', { hasText: 'Start the night' }).tap();
    for (let k = 0; k < 80 && !/Crack/.test(await labStatus()); k++) await p.waitForTimeout(250);
    check(/Crack/.test(await labStatus()), 'B9: no brake in the storm breaks the blades');
    await shot('b9-broke');
    await p.locator('button', { hasText: 'Fix it and try again' }).tap();
    let braked = false;
    for (let k = 0; k < 200; k++) {
      if (/Morning/.test(await labStatus())) break;
      const w = +(await p.locator('[data-wind]').getAttribute('data-wind'));
      if (!braked && w >= 22) { await p.locator('.powerbtn').tap(); braked = true; }
      if (braked && w > 0 && w < 22) { await p.locator('.powerbtn').tap(); braked = false; }
      await p.waitForTimeout(200);
    }
    check(/survived/.test(await labStatus()), 'B9: braking through the storm works: ' + await labStatus());
    await nextOnScreen('B9 step 3');
    await finishStars(9, 2);
    // Build 10: water wheel
    await openBuild(10);
    const FIT = { 'wide, slow river': 'under', 'mill stream': 'over', 'mountain spring': 'pelton' };
    for (let k = 0; k < 3; k++) {
      const name = (await p.locator('.bench .card b').first().textContent()).toLowerCase();
      const fit = Object.entries(FIT).find(([n]) => name.includes(n))[1];
      if (k === 0) { await p.locator(`[data-wheel="${fit === 'pelton' ? 'under' : 'pelton'}"]`).tap(); await p.waitForTimeout(150); check(/💦/.test(await labStatus()), 'B10: wrong wheel explained'); }
      await p.locator(`[data-wheel="${fit}"]`).tap(); await p.waitForTimeout(1900);
    }
    await nextOnScreen('B10 step 1');
    await setRange('Flow in liters per second', 30); await setRange('Drop in meters', 7); await p.locator('.powerbtn').tap(); await p.waitForTimeout(150);
    check(/fish/.test(await labStatus()), 'B10: taking too much water is caught');
    await setRange('Flow in liters per second', 20); await setRange('Drop in meters', 4); await p.locator('.powerbtn').tap(); await p.waitForTimeout(150);
    check(/Not enough/.test(await labStatus()), 'B10: too little drop');
    await setRange('Drop in meters', 7); await p.locator('.powerbtn').tap(); await p.waitForTimeout(150);
    check(/cabin has power/.test(await labStatus()), 'B10: 20 L/s x 7 m powers the cabin: ' + await labStatus());
    await shot('b10-hydro');
    await nextOnScreen('B10 step 2');
    await p.locator('[data-kwh="25"]').tap(); await p.waitForTimeout(150);
    check(/Water never sleeps/.test(await labStatus()), 'B10: kWh per day');
    await nextOnScreen('B10 step 3');
    await finishStars(10, 2);
    const ow3 = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); check(!ow3, 'W3 finish screen has no sideways scroll');
  }

  // ---------- W4: builds 11-13 ----------
  const slot = async id => { await p.locator(`[data-slot="${id}"]`).tap(); await p.waitForTimeout(120); };
  const binTap = async id => { if (!(await p.locator(`.binpart.sel[data-part="${id}"]`).count())) await p.locator(`.binpart[data-part="${id}"]`).tap(); await p.waitForTimeout(100); };
  const place = async (id, s) => { await binTap(id); await slot(s); };
  const chainPower = async () => { await p.locator('.powerbtn').tap(); await p.waitForTimeout(200); };
  if (run('w4')) {
    await seed(13, 10);
    // Build 11: solar panel
    await openBuild(11);
    await pick('solar'); await tapEdge('h:0:0'); await tapEdge('h:0:1'); await tapEdge('h:0:2'); await pick('wire'); await tapEdge('h:0:3');
    await power();
    check(/barely turns/.test(await status()), 'B11: 3 cells barely turn the fan: ' + await status());
    await tapEdge('h:0:3'); await menu('Remove'); await pick('solar'); await tapEdge('h:0:3');
    await power();
    check(/Whirr/.test(await status()), 'B11: 4 cells spin the fan: ' + await status());
    await shot('b11-cells');
    await nextOnScreen('B11 step 1');
    await p.locator('[data-cell="4"]').tap(); await p.waitForTimeout(100);
    check(/One leaf/.test(await labStatus()), 'B11: one leaf kills the panel: ' + await lcd());
    await p.locator('[data-diodes]').tap(); await p.waitForTimeout(100);
    check(/bypass diode/.test(await labStatus()) && (await lcd()).trim() === '67', 'B11: bypass diodes save 2/3: ' + await lcd());
    await p.locator('[data-cell="4"]').tap(); await p.waitForTimeout(100);
    check(/100 W again/.test(await labStatus()), 'B11: brushing off the leaf');
    await shot('b11-shade');
    await nextOnScreen('B11 step 2');
    const cityTxt = await labStatus();
    const lat = { Phoenix: 33, Denver: 40, Seattle: 47, Miami: 26, Chicago: 42, Dallas: 33 }[Object.keys({ Phoenix: 1, Denver: 1, Seattle: 1, Miami: 1, Chicago: 1, Dallas: 1 }).find(c => cityTxt.includes(c))];
    await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/southern sky/.test(await labStatus()), 'B11: facing east is caught');
    await choose('S'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/latitude/.test(await labStatus()), 'B11: wrong tilt is caught');
    await setRange('Tilt in degrees', Math.round(lat / 5) * 5); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/🎯/.test(await labStatus()), `B11: south + tilt ≈ ${lat}° works: ` + await labStatus());
    await shot('b11-aim');
    await nextOnScreen('B11 step 3');
    await finishStars(11, 2);
    // Build 12: charge controller + battery bank
    await openBuild(12);
    await place('wire', 'a'); await place('wire', 'b'); await chainPower();
    check(/overcharges/.test(await labStatus()), 'B12: no controller overcharges: ' + await labStatus());
    await shot('b12-fail');
    await slot('a'); await place('mppt', 'a'); await chainPower();
    check(/no fuse/.test(await labStatus()), 'B12: missing fuse is caught');
    await slot('b'); await place('fuse', 'b'); await chainPower();
    check(/Charging safely/.test(await labStatus()), 'B12: controller + fuse works');
    await p.locator('.meterbtn').tap(); await p.locator('[data-block="panel"]').tap(); await p.locator('[data-block="bat"]').tap(); await p.waitForTimeout(100);
    check(/bodyguard/.test(await labStatus()), 'B12: meter reads panel and battery');
    await shot('b12-chain');
    await nextOnScreen('B12 step 1');
    await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/go out/.test(await labStatus()), 'B12: 2 lead-acid is too small');
    await choose('ser'); await choose('4'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/fry/.test(await labStatus()), 'B12: series bank fries 12 V gear');
    await choose('par'); await choose('lfp'); await choose('2'); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/LFP/.test(await labStatus()), 'B12: 2 LFP in parallel works: ' + await lcd());
    await nextOnScreen('B12 step 2');
    const runDay = async () => { await p.locator('button', { hasText: 'Run day' }).tap(); await p.waitForTimeout(120); };
    for (let k = 0; k < 4 && !/went dark/.test(await labStatus()); k++) await runDay();
    check(/went dark/.test(await labStatus()), 'B12: running everything through the clouds = blackout');
    await runDay();
    await p.locator('[data-load="laptop"]').tap(); await p.locator('[data-load="tv"]').tap();
    await runDay(); await runDay(); await runDay();
    await p.locator('[data-load="laptop"]').tap(); await p.locator('[data-load="tv"]').tap();
    await runDay();
    check(/made it through/.test(await labStatus()), 'B12: saving energy survives the week: ' + await labStatus());
    await shot('b12-week');
    await nextOnScreen('B12 step 3');
    await finishStars(12, 2);
    // Build 13: off-grid cabin
    await openBuild(13);
    await p.locator('[data-load="heater"]').tap(); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/space heater/.test(await labStatus()), 'B13: space heater is an energy hog');
    await p.locator('[data-load="heater"]').tap(); await p.locator('[data-load="wifi"]').tap(); await p.locator('[data-load="tv"]').tap(); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/over budget/.test(await labStatus()), 'B13: over 3 kWh is caught');
    await p.locator('[data-load="tv"]').tap(); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/lean machine/.test(await labStatus()), 'B13: 3.0 kWh list works');
    await nextOnScreen('B13 step 1');
    const grp = (i, id) => p.locator('.labgroup').nth(i).locator(`[data-choice="${id}"]`).tap();
    await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/Add panels/.test(await labStatus()), 'B13: too few panels');
    await grp(0, 3); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/Add batteries/.test(await labStatus()), 'B13: too few batteries');
    await grp(1, 3); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/well pump/.test(await labStatus()), 'B13: small inverter trips on the pump surge');
    await grp(2, 2000); await p.locator('.powerbtn').tap(); await p.waitForTimeout(100);
    check(/Installers size/.test(await labStatus()), 'B13: sized system works: ' + await labStatus());
    await shot('b13-size');
    await nextOnScreen('B13 step 2');
    await place('cord', 'ctl'); await chainPower();
    check(/extension cord/.test(await labStatus()), 'B13: extension cord explained');
    await slot('ctl');
    await place('mppt', 'ctl'); await place('fuse', 'fuse'); await place('panelbox', 'inv'); await place('inverter', 'box'); await chainPower();
    check(/DC into AC/.test(await labStatus()), 'B13: inverter in the wrong slot');
    await slot('inv'); await slot('box'); await place('inverter', 'inv'); await place('panelbox', 'box'); await chainPower();
    check(/lights come on/.test(await labStatus()), 'B13: cabin wired: ' + await labStatus());
    await p.locator('.meterbtn').tap(); await p.locator('[data-block="cabin"]').tap(); await p.waitForTimeout(100);
    check(/120/.test(await lcd()) && /home power plant/.test(await labStatus()), 'B13: 120 V AC at the outlets');
    await shot('b13-cabin');
    await nextOnScreen('B13 step 3');
    await finishStars(13, 2);
  }

  // ---------- W5: builds 14-16 ----------
  const inGroup = async (i, id) => { await p.locator('.labgroup').nth(i).locator(`[data-choice="${id}"]`).tap(); await p.waitForTimeout(80); };
  const go = async () => { await p.locator('.powerbtn').tap(); await p.waitForTimeout(150); };
  if (run('w5')) {
    await seed(16, 13);
    // Build 14: house circuit safety
    await openBuild(14);
    await inGroup(0, 30); await inGroup(1, 20); await inGroup(2, 30); await go();
    check(/Smoke in the wall/.test(await labStatus()), 'B14: oversized breaker = fire risk');
    await inGroup(0, 15); await inGroup(1, 15); await go();
    check(/keeps tripping/.test(await labStatus()), 'B14: undersized breaker trips');
    await inGroup(1, 20); await go();
    check(/Every breaker matches/.test(await labStatus()), 'B14: breakers matched');
    await nextOnScreen('B14 step 1');
    await go();
    check(/tripped/.test(await labStatus()), 'B14: everything on one circuit trips: ' + await lcd());
    await p.locator('[data-plug="toaster"]').tap(); await go();
    check(/Breakfast is served/.test(await labStatus()), 'B14: split circuits work');
    await shot('b14-kitchen');
    await nextOnScreen('B14 step 2');
    for (const o of ['bath', 'kitch', 'garage']) await p.locator(`[data-outlet="${o}"]`).tap();
    await go();
    check(/needs a GFCI/.test(await labStatus()), 'B14: missing outdoor GFCI flagged');
    await p.locator('[data-outlet="yard"]').tap(); await go();
    check(/Inspection passed/.test(await labStatus()), 'B14: GFCIs placed');
    await p.locator('button', { hasText: 'hair dryer' }).tap(); await p.waitForTimeout(150);
    check(/GFCI tripped/.test(await labStatus()), 'B14: GFCI trips');
    await shot('b14-gfci');
    await nextOnScreen('B14 step 3');
    await finishStars(14, 2);
    // Build 15: grid tycoon
    await openBuild(15);
    await go();
    check(/short of the 110 MW/.test(await labStatus()), 'B15: weak fleet');
    await inGroup(0, 1); await inGroup(1, 3); await go();
    check(/over budget/.test(await labStatus()), 'B15: over budget');
    await inGroup(2, 1); await go();
    check(/ready at 6 pm/.test(await labStatus()), 'B15: fleet built');
    await nextOnScreen('B15 step 1');
    await p.locator('button', { hasText: 'Run midnight' }).tap(); await p.waitForTimeout(100);
    check(/Blackout/.test(await labStatus()), 'B15: too little gas = blackout');
    for (let k = 0; k < 8; k++) {
      const D = +(await p.locator('[data-demand]').getAttribute('data-demand')), B = +(await p.locator('[data-base]').getAttribute('data-base'));
      await setRange('Gas megawatts', Math.max(0, Math.round((D - B) / 10) * 10));
      await p.locator('button', { hasText: 'Run ' }).last().tap(); await p.waitForTimeout(100);
    }
    check(/kept the city lit/.test(await labStatus()), 'B15: ran the grid for 24 hours: ' + await labStatus());
    await shot('b15-grid');
    await nextOnScreen('B15 step 2');
    await p.locator('[data-v="noon"]').tap(); await p.locator('[data-v="6pm"]').tap(); await p.waitForTimeout(100);
    check(/duck curve/.test(await labStatus()), 'B15: duck curve');
    await shot('b15-duck');
    await nextOnScreen('B15 step 3');
    await finishStars(15, 2);
    // Build 16: AI data center
    await openBuild(16);
    await p.locator('[data-v="65"]').tap(); await p.waitForTimeout(80);
    check(/cooling/.test(await labStatus()), 'B16: forgot cooling');
    await p.locator('[data-v="85"]').tap(); await p.waitForTimeout(80);
    check(/70,000 US homes/.test(await labStatus()), 'B16: 85 MW');
    await nextOnScreen('B16 step 1');
    await p.locator('[data-site="va"]').tap(); await p.waitForTimeout(80);
    check(/wait/.test(await labStatus()), 'B16: Virginia grid wait');
    await p.locator('[data-site="tx"]').tap(); await p.waitForTimeout(80);
    check(/West Texas/.test(await labStatus()), 'B16: Texas picked');
    await nextOnScreen('B16 step 2');
    await p.locator('[data-v="48"]').tap(); await p.waitForTimeout(150);
    check(/Your quote/.test(await p.locator('#view').textContent()), 'B16: quote card shows');
    await shot('b16-quote');
    await nextOnScreen('B16 step 3');
    await finishStars(16, 1);
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/workshop'); await p.waitForTimeout(500);
    check((await p.locator('.buildrow').count()) === 16, 'hub lists 16 builds');
    await shot('hub-done');
  }
  console.log(errs.length ? 'PAGE ERRORS:\n' + errs.join('\n') : 'no page errors', `· ${fails} failed`);
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
