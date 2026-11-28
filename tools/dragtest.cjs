// Real touch drag-and-drop test on a 390x844 phone screen (Chrome touch emulation).
const { chromium } = require('playwright');
const OUT = process.env.OUT || '.';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('s')) { localStorage.setItem('powerup-save-v1', JSON.stringify({ v: 1, onboarded: true, levels: { 1: { status: 'done' }, 2: { status: 'done' }, 3: { status: 'done' } } })); sessionStorage.setItem('s', 1); } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const center = async sel => { const r = await p.locator(sel).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  let fails = 0;
  const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
  async function drag(type, edge, off = [0, 0], steps = 12) {
    await p.locator(`.part[data-type="${type}"]`).scrollIntoViewIfNeeded();
    const [x0, y0] = await center(`.part[data-type="${type}"]`);
    const [x1, y1] = edge ? await center(`rect[data-edge="${edge}"]`) : [200, 120];
    await touch('touchStart', x0, y0);
    for (let i = 1; i <= steps; i++) { await touch('touchMove', x0 + (x1 + off[0] - x0) * i / steps, y0 + (y1 + off[1] - y0) * i / steps); await p.waitForTimeout(16); }
    const midGhost = await p.locator('.dragghost').count();
    await touch('touchEnd', 0, 0); await p.waitForTimeout(250);
    return midGhost;
  }
  const ghosts = () => p.locator('.dragghost').count();
  const status = () => p.locator('.statusline').first().textContent();
  async function toChallenge(id) {
    await p.goto('http://localhost:8123/#/lesson/' + id); await p.waitForTimeout(900);
    await p.locator('button', { hasText: "Let's go" }).click();
    for (let i = 0; i < 8 && !(await p.locator('.pill.p', { hasText: 'Hands-on' }).count()); i++) { await p.locator('.btn').last().click(); await p.waitForTimeout(400); }
  }
  // ---- Level 1 ----
  await p.goto('http://localhost:8123/#/map'); await p.waitForTimeout(800);
  await toChallenge(1);
  check(/Easy way: tap a part/.test(await status()), 'hint text mentions tap-tap as the easy way');
  const g = await drag('battery', 'v:0:0', [18, 25]); // drop a bit off-center
  check(g === 1, 'ghost follows finger while dragging');
  check(await ghosts() === 0, 'ghost removed after drop');
  check(await p.locator('.part[data-type="battery"] .cnt').textContent() === '0', 'battery placed by drag (forgiving drop, 30px off)');
  // highlight check mid-drag
  const [bx, by] = await center('.part[data-type="bulb"]'); const [ex, ey] = await center('rect[data-edge="v:0:2"]');
  await touch('touchStart', bx, by); for (let i = 1; i <= 10; i++) { await touch('touchMove', bx + (ex - bx) * i / 10, by + (ey - by) * i / 10); await p.waitForTimeout(16); }
  check(await p.locator('svg rect[stroke="#FFD23F"]').count() === 1, 'target spot highlighted while dragging');
  await p.screenshot({ path: OUT + '/drag-highlight.png' });
  await touch('touchEnd', 0, 0); await p.waitForTimeout(250);
  check(await p.locator('.part[data-type="bulb"] .cnt').textContent() === '0', 'bulb placed by drag');
  // drag released far away from any spot: no stuck ghost, nothing placed
  await drag('wire', null, [0, 0]); // to the board top-left area
  await touch('touchStart', 200, 820); await touch('touchEnd', 0, 0);
  const [wx, wy] = await center('.part[data-type="wire"]');
  await touch('touchStart', wx, wy); for (let i = 1; i <= 8; i++) { await touch('touchMove', wx, wy - 60 * i); await p.waitForTimeout(16); } await touch('touchEnd', 0, 0); await p.waitForTimeout(250);
  check(await ghosts() === 0, 'no stuck ghost after dropping in an empty area');
  const wiresLeft = +(await p.locator('.part[data-type="wire"] .cnt').textContent());
  for (const e of ['h:0:0', 'h:0:1', 'h:1:0', 'h:1:1']) { if (await p.locator(`.part[data-type="wire"] .cnt`).textContent() === '0') break; await drag('wire', e, [-15, 12]); }
  await p.waitForTimeout(600);
  check(/It works/.test(await status()) || await p.locator('button', { hasText: 'Next task' }).count() > 0, 'loop completed with drag-and-drop (wires left before: ' + wiresLeft + ')');
  await p.screenshot({ path: OUT + '/drag-l1.png' });
  // tap-tap still works on task 2
  await p.locator('button', { hasText: 'Next task' }).click(); await p.waitForTimeout(300);
  await p.locator('rect[data-edge="h:0:1"]').tap({ force: true }); await p.waitForTimeout(200);
  await p.locator('.popmenu button', { hasText: 'Remove' }).tap(); await p.waitForTimeout(800);
  check(await p.locator('button', { hasText: 'Challenge complete' }).count() === 1, 'level 1 task 2 done (tap menu works)');
  // ---- Level 4 ----
  await toChallenge(4);
  await p.screenshot({ path: OUT + '/drag-l4a.png' }); await drag('switch', 'h:0:1', [10, -20]); await p.screenshot({ path: OUT + '/drag-l4b.png' });
  check(await p.locator('svg text', { hasText: 'OFF' }).count() === 1, 'level 4: switch dropped by drag');
  await p.locator('rect[data-edge="h:0:1"]').tap({ force: true }); await p.waitForTimeout(900); await p.screenshot({ path: OUT + '/drag-l4c.png' });
  check(await p.locator('button', { hasText: 'Next task' }).count() === 1, 'level 4 task 1 solved');
  await p.locator('button', { hasText: 'Next task' }).click(); await p.waitForTimeout(300);
  // tap-tap for series
  await p.locator('.part[data-type="bulb"]').tap(); await p.locator('rect[data-edge="h:0:0"]').tap({ force: true }); await p.locator('rect[data-edge="h:0:1"]').tap({ force: true });
  for (const e of ['v:0:2', 'h:1:1', 'h:1:0']) await drag('wire', e, [8, 8]);
  await p.waitForTimeout(900);
  check(await p.locator('button', { hasText: 'Next task' }).count() === 1, 'level 4 task 2 (series) solved with tap + drag mix');
  // ---- Sandbox ----
  await p.goto('http://localhost:8123/#/sandbox/circuit'); await p.waitForTimeout(800);
  const sl0 = await p.locator('.tray').evaluate(t => t.scrollLeft);
  const [tx, ty] = await center('.part[data-type="wire"]');
  await touch('touchStart', tx, ty); for (let i = 1; i <= 8; i++) { await touch('touchMove', tx - 25 * i, ty + 2); await p.waitForTimeout(16); } await touch('touchEnd', 0, 0); await p.waitForTimeout(250);
  const sl1 = await p.locator('.tray').evaluate(t => t.scrollLeft);
  check(sl1 > sl0 && await ghosts() === 0, `sideways swipe inside the tray scrolls it (${sl0} → ${sl1}), no ghost`);
  await p.locator('.tray').evaluate(t => t.scrollLeft = 0);
  await drag('battery', 'v:0:0', [-20, 30]); await drag('bulb', 'v:0:1', [25, -10]); await drag('wire', 'h:0:0'); await drag('wire', 'h:1:0');
  await p.waitForTimeout(500);
  check(/It works/.test(await status()), 'sandbox: circuit built by dragging lights up');
  // drag starting then the screen changes mid-drag
  const [lx, ly] = await center('.part[data-type="led"]');
  await touch('touchStart', lx, ly); for (let i = 1; i <= 6; i++) { await touch('touchMove', lx, ly - 40 * i); await p.waitForTimeout(16); }
  await p.evaluate(() => { location.hash = '#/more'; }); await p.waitForTimeout(500);
  check(await ghosts() === 0, 'ghost removed when the screen changes mid-drag');
  await touch('touchEnd', 0, 0);
  await p.goto('http://localhost:8123/#/sandbox/circuit'); await p.waitForTimeout(600);
  await p.screenshot({ path: OUT + '/drag-sandbox.png' });
  console.log(errs.join('\n') || 'no page errors', `· ${fails} failed`);
  await b.close();
  process.exit(fails ? 1 : 0);
})();
