// Workshop test: plays all 12 customer jobs at phone size (390×844) the way a player would:
// meter probes on holes, parts from the drawer, hand tools, choices, calculations, invoices.
// Also checks the job board, locks, the Daily Fix, old saves with old builds, and page errors.
const { chromium } = require('playwright');
const B = require('./benchlib.cjs');
const BASE = process.env.BASE || 'http://localhost:8123';
const ONLY = process.env.JOBS ? process.env.JOBS.split(',') : null;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const levels = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { status: 'done', stars: 3, at: 1, last: 1 }]));
const SAVE = { v: 1, name: 'T', onboarded: true, placementDone: true, levels: levels(19), settings: { sound: false, haptics: false }, workshop: { builds: { 1: { stars: 2, at: 1, last: 1, plays: 1 }, 3: { stars: 3, at: 1, last: 1, plays: 1 } } } };

async function next(p, t = 15000) { if (process.env.DEBUG) console.log('   at', await p.locator('.jsteph').last().innerText().catch(() => '-'), '|', (await p.locator('.jsteph').count())); await p.locator('[data-act=next]').waitFor({ timeout: t }); await p.click('[data-act=next]'); await p.waitForTimeout(200); }
async function okChoice(p, i = 0) { await p.locator('.choice').nth(i).locator('.copt[data-ok="1"]').click(); await p.waitForTimeout(120); }
async function orderAll(p) { const n = await p.locator('.orderopts .copt').count(); for (let i = 0; i < n; i++) { await p.locator(`.orderopts .copt[data-i="${i}"]`).click(); await p.waitForTimeout(60); } }
async function answer(p, v, i = 0) { const inp = p.locator('.calcin').nth(i); await inp.fill(String(v)); await p.locator('[data-act=check]').nth(i).click(); await p.waitForTimeout(120); }
async function glasses(p) { const b = p.locator('[data-ppe=glasses]'); if (await b.count() && (await b.getAttribute('aria-pressed')) !== 'true') await b.click(); }
async function esd(p) { const b = p.locator('[data-ppe=esd]'); if (await b.count() && (await b.getAttribute('aria-pressed')) !== 'true') await b.click(); }
async function power(p) { await p.click('[data-act=power]'); await p.waitForTimeout(250); }
async function hold(p, x, y, ms) {
  await B.tapSvg(p, x, y - 400 > 0 ? y : y); // scroll it into view (a tap on a button part is harmless)
  const pt = await p.evaluate(([x, y]) => { const svg = document.querySelector('.benchsvg'); const q = svg.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(svg.getScreenCTM()); return { x: r.x, y: r.y }; }, [x, y]);
  await p.mouse.move(pt.x, pt.y); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(100);
}
async function holdBtn(p, sel, ms) { await p.locator(sel).evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(100); const bb = await p.locator(sel).boundingBox(); await p.mouse.move(bb.x + 20, bb.y + 10); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(120); }
const knob = (p, i, v, sel = '.psu input.knob') => p.locator(sel).nth(i).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v);
const tap = async (p, a, b) => { const A = B.holeXY(a), C = B.holeXY(b); await B.tapSvg(p, (A.x + C.x) / 2, (A.y + C.y) / 2); };
async function waitStatus(p, re, ms = 8000) { for (let t = 0; t < ms; t += 250) { if (re.test(await B.status(p))) return true; await p.waitForTimeout(250); } return false; }

const PLAY = {
  async checkin(p) {
    await glasses(p);
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'L+:4'); await B.probe(p, 'black', 'L-:4'); await next(p);
    await okChoice(p); await next(p);
    await glasses(p);
    await B.placeTwo(p, 'r330', 'L+:4', 'a4'); await B.placeTwo(p, 'ledred', 'c4', 'c6'); await B.placeTwo(p, 'wire', 'a6', 'L-:6');
    await power(p); await next(p);
    await power(p); await tap(p, 'a6', 'L-:6'); await B.act(p, 'Pull it out');
    await B.dial(p, 'ma'); await B.probe(p, 'red', 'a6'); await B.probe(p, 'black', 'L-:5'); await power(p); await next(p);
  },
  async flashlight(p) {
    await glasses(p);
    await B.selectTray(p, 0); await B.act(p, 'Switch ON');
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'L+:4'); await B.probe(p, 'black', 'L-:4'); await p.waitForTimeout(300);
    await B.probe(p, 'red', 'b6'); await p.waitForTimeout(1200); await next(p);
    await okChoice(p); await next(p);
    await orderAll(p); await next(p);
    await B.selectTray(p, 0); await B.act(p, 'Switch ON');
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'b6'); await B.probe(p, 'black', 'L-:5'); await next(p);
  },
  async splice(p) {
    await okChoice(p); await next(p);
    await glasses(p);
    await p.click('[data-awg="16"]'); await knob(p, 0, 11, '.tool input.knob'); await p.click('[data-tool=strip]'); await next(p);
    await glasses(p);
    await p.click('[data-shrink="1/8"]'); await p.click('[data-tool=slide]'); await p.click('[data-tool=twist]');
    await knob(p, 0, 340, '.tool input.knob');
    await holdBtn(p, '[data-tool=heat]', 3000); await p.click('[data-tool=feed]');
    await holdBtn(p, '[data-tool=gun]', 1300); await next(p);
    await B.dial(p, 'cont'); await B.probe(p, 'red', 'e5'); await B.probe(p, 'black', 'e9'); await p.waitForTimeout(400);
    await power(p); await B.dial(p, 'vdc'); await B.probe(p, 'red', 'e12'); await B.probe(p, 'black', 'L-:14'); await next(p);
  },
  async domefade(p) {
    await glasses(p);
    await B.placeTwo(p, 'button', 'L+:3', 'b3'); await B.placeTwo(p, 'c1000', 'c3', 'c5'); await B.placeTwo(p, 'wire', 'a5', 'L-:5');
    await B.placeTwo(p, 'r1000', 'd3', 'd8'); await B.placeTwo(p, 'ledwhite', 'c8', 'c10'); await B.placeTwo(p, 'wire', 'a10', 'L-:10');
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'e3'); await B.probe(p, 'black', 'e5');
    await power(p);
    const A = B.holeXY('L+:3'), C = B.holeXY('b3');
    await hold(p, (A.x + C.x) / 2, A.y, 2000);
    await next(p, 12000);
  },
  async doorbell(p) {
    const A = B.holeXY('L+:3'), C = B.holeXY('b3');
    await B.dial(p, 'vac'); await B.probe(p, 'red', 'L+:4'); await B.probe(p, 'black', 'L-:4'); await p.waitForTimeout(300);
    await B.probe(p, 'red', 'L+:5'); await B.probe(p, 'black', 'c3');
    await hold(p, (A.x + C.x) / 2, A.y, 900); await next(p);
    await okChoice(p); await next(p);
    await orderAll(p); await next(p);
    await B.dial(p, 'vac'); await B.probe(p, 'red', 'L+:5'); await B.probe(p, 'black', 'c3');
    await hold(p, (A.x + C.x) / 2, A.y, 900); await next(p);
  },
  async phone(p) {
    await esd(p); await glasses(p);
    for (const k of ['cust', 'good', 'look']) await p.click(`[data-test=${k}]`);
    await next(p);
    await okChoice(p); await next(p);
    await esd(p);
    if (await p.locator('.orderopts').count()) await orderAll(p); else await okChoice(p);
    await next(p);
    await p.click('[data-test=final]'); await next(p);
  },
  async garage(p) {
    await okChoice(p); await next(p);
    await p.click('[data-load=heater]'); await p.click('[data-clamp=cord]'); await p.click('[data-clamp=hot]');
    await p.click('[data-load=vac]'); await p.click('[data-clamp=hot]'); await next(p);
    await answer(p, 21.7); await next(p);
    await okChoice(p); await next(p);
    await p.click('[data-clamp=hot]'); await next(p);
  },
  async shed(p) {
    await glasses(p);
    await orderAll(p); await next(p);
    await glasses(p);
    await power(p);
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'L+:4'); await B.probe(p, 'black', 'L-:4'); await p.waitForTimeout(300);
    await B.probe(p, 'red', 'R+:4'); await B.probe(p, 'black', 'R-:4'); await p.waitForTimeout(300);
    await power(p); await tap(p, 'h3', 'R+:5'); await B.act(p, 'Pull it out');
    await B.jack(p, 'a'); await B.dial(p, 'a'); await B.probe(p, 'red', 'h3'); await B.probe(p, 'black', 'R+:6'); await power(p); await next(p);
    await answer(p, 67.5); await answer(p, 2.8, 1); await next(p);
  },
  async wind(p) {
    await answer(p, 5.67); await next(p);
    await answer(p, 1.46); await next(p);
    await answer(p, 664); await next(p);
    await answer(p, 3960); await okChoice(p, 1); await next(p);
  },
  async lithium(p) {
    await glasses(p);
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'L+:4'); await B.probe(p, 'black', 'L-:4'); await next(p);
    await glasses(p);
    await knob(p, 0, 4.2); await knob(p, 1, 1.5); await p.click('.psuout'); await p.click('[data-speed="600"]');
    await next(p, 60000);
    await p.click('.psuout'); await p.waitForTimeout(300);
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'L+:4'); await B.probe(p, 'black', 'L-:4'); await next(p);
  },
  async cabin(p) {
    await answer(p, 1234); await next(p);
    await answer(p, 411); await next(p);
    await answer(p, 3085); await next(p);
    await okChoice(p); await next(p);
    await okChoice(p); await next(p);
    await power(p);
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'L+:5'); await B.probe(p, 'black', 'L-:5'); await p.waitForTimeout(300);
    await B.probe(p, 'red', 'b4'); await B.probe(p, 'black', 'b9'); await next(p);
  },
  async rooftop(p) {
    await answer(p, 7.6); await next(p);
    await B.dial(p, 'vdc'); await B.probe(p, 'red', 'L+:4'); await B.probe(p, 'black', 'L-:4'); await next(p);
    await answer(p, 15); await next(p);
    await answer(p, 22800); await okChoice(p, 1); await answer(p, 11.5, 1); await next(p);
  },
};

(async () => {
  if (ONLY) SAVE.workshop.jobs = Object.fromEntries(['checkin', 'flashlight', 'splice', 'domefade', 'doorbell', 'phone', 'garage', 'shed', 'wind', 'lithium', 'cabin'].map(k => [k, { stars: 1, at: 1, last: 1, plays: 1 }]));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(s => { if (!sessionStorage.s) { localStorage.setItem('powerup-save-v1', s); sessionStorage.s = 1; } }, JSON.stringify(SAVE));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/#/workshop'); await p.waitForTimeout(900);
  const ids = await p.locator('.jobrow[data-job]').evaluateAll(els => els.map(e => e.dataset.job));
  ok(new Set(ids).size === 12, 'job board lists 12 jobs');
  ok((await p.locator('.wk').innerText()).includes('Earlier builds'), 'old builds are acknowledged (save kept)');
  ok(await p.evaluate(() => document.body.classList.contains('shop')), 'workshop uses the bench look');
  const order = ['checkin', 'flashlight', 'splice', 'domefade', 'doorbell', 'phone', 'garage', 'shed', 'wind', 'lithium', 'cabin', 'rooftop'];
  for (const id of order) {
    if (ONLY && !ONLY.includes(id)) continue;
    const t0 = Date.now();
    try {
      await p.goto(BASE + '/#/workshop/job/' + id); await p.waitForTimeout(500);
      await p.click('[data-act=start]'); await p.waitForTimeout(200);
      await PLAY[id](p);
      await p.locator('.invoice').waitFor({ timeout: 5000 });
      const marks = await p.locator('.mark.ok').count();
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      ok(marks === 3, `job ${id}: invoice with ${marks}/3 marks (${((Date.now() - t0) / 1000).toFixed(0)} s)` + (marks < 3 ? ' · ' + (await p.locator('.marks').innerText()).replace(/\n/g, ' | ') : ''));
      ok(w <= 390, `job ${id}: fits 390 px`);
    } catch (e) {
      ok(false, `job ${id}: ${e.message.split('\n')[0]}`);
      if (process.env.DEBUG) console.log('  step:', await p.locator('.jobstep h2, .jstep h2, h2').first().innerText().catch(() => '?'), '| status:', await B.status(p).catch(() => '?'), '| msgs:', (await p.locator('.toolmsg, .tasks').allInnerTexts().catch(() => [])).join(' || ').replace(/\n/g, ' '));
      await p.screenshot({ path: (process.env.OUT || '/tmp') + `/job-${id}.png` });
    }
  }
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('powerup-save-v1')).workshop);
  if (!ONLY) ok(Object.keys(saved.jobs || {}).length === 12, 'all 12 jobs saved');
  ok(saved.builds && saved.builds[3] && saved.builds[3].stars === 3, 'old build stars still in the save');
  // Daily fix on the new bench
  await p.goto(BASE + '/#/workshop/daily'); await p.waitForTimeout(700);
  ok(await p.locator('.benchsvg').count() === 1, 'Daily Fix opens on the real bench');
  // a save with only level 1 done: job 1 open, job 2 locked
  const p2 = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p2.addInitScript(s => localStorage.setItem('powerup-save-v1', s), JSON.stringify({ ...SAVE, levels: levels(1), workshop: undefined }));
  await p2.goto(BASE + '/#/workshop'); await p2.waitForTimeout(800);
  ok(!(await p2.locator('[data-job=checkin]').last().getAttribute('class')).includes('locked') && (await p2.locator('[data-job=flashlight]').getAttribute('class')).includes('locked'), 'locks: job 1 open with level 1, job 2 locked');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fails ? `${fails} failed` : 'no page errors · 0 failed');
  process.exit(fails ? 1 : 0);
})();
