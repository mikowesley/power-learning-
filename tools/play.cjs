// Plays through levels automatically to test them.
const { chromium, devices } = require('playwright');
const de = s => String(s).replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ').replace(/\s+/g, ' ').replace(/ ([,.!?:;)])/g, '$1').trim();
const OUT = process.env.OUT, LEVELS = (process.env.LV || '1,2,3,4').split(',').map(Number);
const DEV = process.env.DEV || 'phone';
(async () => {
  const { QBANK } = await import('../js/data/levels.js');
  const b = await chromium.launch();
  const ctx = DEV === 'laptop' ? await b.newContext({ viewport: { width: 1366, height: 800 } }) : await b.newContext(DEV === 'phone' ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { ...devices[DEV], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  // seed the save before the app loads (an app already running would overwrite it when the page closes)
  await ctx.addInitScript(s => { if (!sessionStorage.seeded) { localStorage.clear(); localStorage.setItem('powerup-save-v1', s); sessionStorage.seeded = 1; } }, JSON.stringify({ v: 1, onboarded: true, name: 'Tester', levels: JSON.parse(process.env.PRE || '{}') }));
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/');
  const shot = async n => p.screenshot({ path: `${OUT}/${n}.png` });
  const edge = async e => { await p.click(`rect[data-edge="${e}"]`, { force: true }); await p.waitForTimeout(120); };
  const tool = async t => { if (!(await p.locator(`.part.sel[data-type="${t}"]`).count())) await p.click(`.part[data-type="${t}"]`); await p.waitForTimeout(100); };
  const place = async (t, e) => { await tool(t); await edge(e); };
  const offscreen = [];
  async function clickNext() {
    await dismiss();
    const nb = p.locator('.nextbtn').last();
    await nb.waitFor({ timeout: 6000 });
    await p.waitForTimeout(650);
    const r = await nb.boundingBox(), vh = p.viewportSize().height;
    if (!r || r.y < 0 || r.y + r.height > vh) offscreen.push(`${(await nb.textContent()).trim()} at y=${r && Math.round(r.y)} (${await p.locator('.goalbox').first().textContent().catch(() => '')})`.slice(0, 160));
    nextCount++;
    await nb.click(); await p.waitForTimeout(350);
  }
  let nextCount = 0;
  async function dismiss() { while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').first().click(); await p.waitForTimeout(400); } }
  async function clickText(t) { for (let k = 0; k < 6; k++) { await dismiss(); try { await p.locator('button', { hasText: t }).last().click({ timeout: 3000 }); await p.waitForTimeout(350); return; } catch (e) { if (k === 5) throw e; } } }
  async function answerQuiz(prefix, wrongFirst) {
    for (let k = 0; k < 3; k++) {
      await p.waitForSelector('.qtext');
      const qt = (await p.textContent('.qtext')).trim();
      const q = Object.values(QBANK).find(x => de(x.q.replace(/\*\*/g, '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1')) === de(qt));
      if (!q) throw new Error('question not found: ' + qt);
      const correct = q.o[q.a];
      const opts = p.locator('.opt');
      const n = await opts.count();
      for (let i = 0; i < n; i++) {
        const t = (await opts.nth(i).textContent()).slice(1).trim();
        if ((de(t) === de(correct)) !== (wrongFirst && k === 0)) { await opts.nth(i).click(); break; }
      }
      await p.waitForTimeout(400);
      if (k === 0) await shot(prefix + '-quiz');
      await p.locator('.feedback .btn').click();
      await p.waitForTimeout(300);
    }
  }
  let sheetTested = false;
  async function finishLesson(id) {
    await p.waitForTimeout(500);
    if (!(await p.locator('.libdeeper').count())) errs.push('NO "Go deeper" card on the finish screen of level ' + id);
    if (!(await p.locator('.mathhook').count())) errs.push('NO Math card button on the finish screen of level ' + id);
    else if (!sheetTested) {
      // the Math card opens in a sheet and the lesson carries on afterwards
      sheetTested = true;
      await p.locator('.mathhook').click(); await p.waitForTimeout(600);
      if (!(await p.locator('.sheet.on .mathformula').count())) errs.push('Math card sheet did not open on level ' + id);
      await shot(id + '-mathsheet');
      await p.locator('.scrim.on').click({ position: { x: 10, y: 10 } }); await p.waitForTimeout(600);
    }
    await shot(id + '-reward');
    await clickText('Continue');
    if (await p.locator('.mbox').count()) { await p.waitForTimeout(400); await dismiss(); await p.locator('.mbox').dispatchEvent('click'); await p.waitForTimeout(700); await shot(id + '-box'); await clickText('Collect'); }
    await shot(id + '-mission');
    await clickText('I\'ll do it later');
    if (await p.locator('text=Build it for real').count()) { await shot(id + '-snap'); await clickText('I built it'); await p.waitForTimeout(1200); }
    await p.waitForTimeout(500); await dismiss();
    if (await p.locator('.cliff').count()) { await shot(id + '-cliff'); await dismiss(); await p.locator('.cliff .btn').click(); }
    await p.waitForTimeout(600);
  }
  async function startLesson(id) {
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/lesson/' + id); await p.waitForTimeout(1500);
    while (await p.locator('.modal.on .btn').count()) { await p.locator('.modal.on .btn').first().click(); await p.waitForTimeout(400); }
    await clickText(/^Start$/);
    for (let i = 0; i < 8 && !(await p.locator('.pill.p', { hasText: 'Hands-on' }).count()); i++) { await p.locator('.btn').last().click(); await p.waitForTimeout(450); }
  }
  const { LEVELS: ALL } = await import('../js/data/levels.js');
  const { APPS } = await import('../js/data/appliances.js');
  async function solve(cfg) {
    const T = cfg.type; await p.waitForTimeout(300); await shot('g-' + T);
    if (T === 'combo') { for (const part of cfg.parts) { await solve(part); await p.waitForTimeout(400); } return; }
    if (T === 'sort') {
      for (const it of cfg.items) { await p.locator('.sortlabels button').nth(it.side === 'l' ? 0 : 1).click(); await p.waitForTimeout(800); }
      await p.waitForTimeout(500); await clickNext(); return;
    }
    if (T === 'outlet') { for (const k of ['ground', 'hot', 'neutral']) { await p.locator(`[data-k="${k}"]`).last().click({ force: true }); await p.waitForTimeout(250); } await clickNext(); return; }
    if (T === 'versus') { for (const R of cfg.rounds) { const w = R.opts[0].c >= R.opts[1].c ? 0 : 1; await p.locator('.stack > div > button.card').nth(w).click(); await p.waitForTimeout(300); await clickNext(); await p.waitForTimeout(300); } return; }
    if (T === 'bill') { for (const A of cfg.asks) { await p.locator(`.card [data-k="${A.k}"]`).click(); await p.waitForTimeout(250); } await clickNext(); return; }
    if (T === 'order') { for (const st of cfg.steps) { await p.locator('button.li', { hasText: st.t }).click(); await p.waitForTimeout(250); } await clickNext(); return; }
    if (T === 'breaker') {
      for (const R of cfg.rounds) {
        // backtracking assignment
        const apps = R.apps.map(id => ({ id, a: APPS[id].w / 120 })).sort((x, y) => y.a - x.a);
        const load = R.circuits.map(() => 0), asg = [];
        const bt = i => { if (i === apps.length) return true; for (let c = 0; c < load.length; c++) { if (load[c] + apps[i].a <= R.circuits[c].max) { load[c] += apps[i].a; asg[i] = c; if (bt(i + 1)) return true; load[c] -= apps[i].a; } } return false; };
        if (!bt(0)) throw new Error('no breaker solution');
        for (let i = 0; i < apps.length; i++) {
          await p.locator('.choices > button.choice', { hasText: APPS[apps[i].id].n }).first().click(); await p.waitForTimeout(100);
          await p.locator('.stack > .stack > button.card').nth(asg[i]).click(); await p.waitForTimeout(150);
        }
        await shot('breaker-' + R.apps.length);
        await clickText('Flip the breakers'); await p.waitForTimeout(300);
        await clickNext(); await p.waitForTimeout(400);
      }
      return;
    }
    if (T === 'crank') {
      for (const R of cfg.rounds) {
        if (R.boosts) { for (const t of ['Stronger magnet', 'More coil loops']) await p.locator('button.choice', { hasText: t }).click(); }
        for (let k = 0; k < 90; k++) { await p.locator('button', { hasText: 'Crank' }).click(); await p.waitForTimeout(40); if (await p.locator('button.btn.green').count()) break; }
        await shot('crank-' + R.need);
        await clickNext(); await p.waitForTimeout(400);
      }
      return;
    }
    if (T === 'dam') {
      await clickText('Start the day');
      await p.evaluate(() => { const iv = setInterval(() => { const g = document.querySelector('input.range'); if (!g) return clearInterval(iv); const dem = parseFloat([...document.querySelectorAll('.gridstat b')][1]?.textContent || '0'); const lv = parseFloat((document.querySelector('svg text')?.textContent || '').replace(/[^0-9.]/g, '')) || 50; g.value = Math.min(100, dem / (8 * (0.6 + lv / 250))); }, 80); });
      await p.waitForTimeout(12000); await shot('dam-mid'); await p.waitForTimeout(13500);
      await clickNext(); await p.waitForTimeout(300); return;
    }
    if (T === 'solar') {
      await p.locator('input.range').evaluate(e => { e.value = 45; e.dispatchEvent(new Event('input')); }); await p.waitForTimeout(300); await shot('solar1');
      await clickNext(); await p.waitForTimeout(300);
      await p.locator('button.choice').nth(0).click(); await p.locator('button.choice').nth(1).click(); await p.waitForTimeout(300); await shot('solar2');
      await clickNext(); await p.waitForTimeout(300);
      await p.locator('button', { hasText: 'South' }).click(); await p.waitForTimeout(300);
      await clickNext(); await p.waitForTimeout(300); return;
    }
    if (T === 'mix') {
      for (const [n, c] of [['Nuclear', 3], ['Natural gas', 3], ['Wind', 2], ['Solar', 1], ['Hydro', 1]]) for (let k = 0; k < c; k++) { await p.locator(`[aria-label="Add ${n}"]`).click(); await p.waitForTimeout(60); }
      await p.waitForTimeout(300); await shot('mix');
      await clickNext(); await p.waitForTimeout(300); return;
    }
    if (T === 'storage') {
      const rows = p.locator('.list button.li');
      for (const [i, n] of [[0, 1], [2, 1], [4, 2], [5, 2]]) for (let k = 0; k < n; k++) { await rows.nth(i).click(); await p.waitForTimeout(80); }
      await shot('storage'); await clickText('Run the day'); await p.waitForTimeout(300);
      await clickNext(); await p.waitForTimeout(300); return;
    }
    if (T === 'lines') { await p.locator('button.choice', { hasText: '13 kV' }).click(); await p.waitForTimeout(200); await shot('lines-melt'); await p.locator('button.choice', { hasText: '345 kV' }).click(); await p.waitForTimeout(300); await clickNext(); await p.waitForTimeout(300); return; }
    if (T === 'grid') {
      await clickText('Start shift');
      await p.evaluate(() => { const iv = setInterval(() => { const g = document.querySelector('input.range'); if (!g || !g.isConnected) return clearInterval(iv); const b = [...document.querySelectorAll('.gridstat b')].map(x => parseFloat(x.textContent)); const sup = b[0], dem = b[1]; g.value = Math.max(0, Math.min(100, +g.value + (dem - sup) / 15)); const hz = parseFloat(document.querySelector('svg text')?.textContent); if (hz < 59.8) { document.querySelectorAll('.row .btn').forEach(x => x.click()); } }, 100); });
      await p.waitForTimeout(20000); await shot('grid-mid'); await p.waitForTimeout(21500);
      await shot('grid-end');
      await clickNext(); await p.waitForTimeout(300); return;
    }
    if (T === 'datacenter') { for (const n of ['Solar farm', 'Wind farm', 'uses less at peak']) await p.locator('button.li', { hasText: n }).click(); await p.waitForTimeout(300); await shot('dc'); await clickNext(); await p.waitForTimeout(300); return; }
    if (T === 'ratecase') { for (const n of ['wooden poles', 'Storm-harden', 'Smart meters', 'data center']) await p.locator('button.li', { hasText: n }).click(); await clickText('Submit'); await p.waitForTimeout(300); await shot('ratecase'); await clickNext(); await p.waitForTimeout(300); return; }
    if (T === 'project') { for (const n of ['Sunny Southwest', 'Net metering', 'Finish by end of 2027']) await p.locator('button.li', { hasText: n }).click(); await p.waitForTimeout(300); await shot('project'); await clickNext(); await p.waitForTimeout(300); return; }
    if (T === 'tycoon') {
      await clickText('Start my company');
      const cash = async () => { const t = await p.locator('.gridstat b').first().textContent(); const v = parseFloat(t.replace(/[^0-9.]/g, '')) * (t.includes('M') ? 1000 : 1); return t.includes('−') ? -v : v; };
      for (let y = 1; y <= 8; y++) {
        await p.locator('.card.glow ~ button.btn.ghost').first().click(); await p.waitForTimeout(200);
        if (y === 1) { for (let k = 0; k < 4; k++) await clickText('Borrow'); await p.locator('button.li', { hasText: 'Community solar' }).click(); await p.locator('button.li', { hasText: 'Battery' }).click(); }
        else { if (await cash() >= 1100) await p.locator('button.li', { hasText: 'Battery' }).click(); while (await cash() >= 300) { await p.locator('button.li', { hasText: 'Rooftop' }).click(); await p.waitForTimeout(80); } }
        if (y === 4) await shot('tycoon-y4');
        await clickText('End year'); await p.waitForTimeout(250);
      }
      await shot('tycoon-end');
      console.log('TYCOON', await p.locator('.bigstat').textContent());
      await clickNext(); await p.waitForTimeout(400); return;
    }
    if (T === 'celllayers') {
      for (const t of ['Copper foil', 'Anode', 'Separator', 'Cathode', 'Aluminum foil']) { await p.locator('button.li', { hasText: t }).click(); await p.waitForTimeout(200); }
      await shot('cell-stack'); await clickNext(); await p.waitForTimeout(900);
      for (let k = 0; k < 2; k++) { await p.locator('button.choice').first().click(); await p.waitForTimeout(300); await clickNext(); await p.waitForTimeout(300); }
      return;
    }
    if (T === 'chempick') {
      // answers in job order (CHEM_JOBS in js/battery/games.js); one wrong tap first to test the hint
      await p.locator('[data-chem="na"]').click(); await p.waitForTimeout(250);
      for (const c of ['nmc', 'lfp', 'nmc', 'lfp', 'na', 'na']) { await p.locator(`[data-chem="${c}"]`).click(); await p.waitForTimeout(250); if (c === 'nmc') await shot('chem'); await clickNext(); await p.waitForTimeout(300); }
      return;
    }
    if (T === 'batterycost') {
      await p.locator('[data-metal="li"]').fill('20'); await p.waitForTimeout(200); await shot('cost1'); await clickNext(); await p.waitForTimeout(300);
      await shot('cost2'); await clickNext(); await p.waitForTimeout(300);
      for (const [k, v] of [['refine', 35], ['cell', 25], ['pack', 25], ['margin', 15]]) await p.locator(`[data-gap="${k}"]`).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, v);
      await clickText('Check my guess'); await p.waitForTimeout(300); await shot('cost3');
      await clickNext(); await p.waitForTimeout(300); return;
    }
    throw new Error('no solver for ' + T);
  }
  for (const id of LEVELS) {
    await startLesson(id);
    if (id === 1) {
      await place('battery', 'v:0:0'); await place('bulb', 'v:0:2');
      await shot('1-partial');
      for (const e of ['h:0:0', 'h:0:1', 'h:1:0', 'h:1:1']) await place('wire', e);
      await p.waitForTimeout(700); await shot('1-lit');
      await clickNext();
      await p.click('rect[data-edge="h:0:1"]', { force: true }); await p.waitForTimeout(200);
      await shot('1-menu');
      await clickText('Remove'); await p.waitForTimeout(800); await shot('1-dark');
      await clickNext();
    }
    if (id === 2) {
      // round 1: 2 cells
      for (let k = 0; k < 2; k++) { await p.locator('.slots').nth(1).locator('.cell').first().click(); await p.waitForTimeout(100); }
      await shot('2-r1'); await clickText('Power on'); await p.waitForTimeout(300); await clickNext();
      // round 2: flip preset, add 2
      await p.locator('.slots').first().locator('.cell').first().click();
      for (let k = 0; k < 2; k++) { await p.locator('.slots').nth(1).locator('.cell').first().click(); await p.waitForTimeout(100); }
      await clickText('Power on'); await p.waitForTimeout(300); await shot('2-r2'); await clickNext();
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
      await clickNext();
    }
    if (id === 3) {
      const pick = async (v, a) => { await p.locator('.choice', { hasText: new RegExp('^' + v + ' V$') }).click(); await p.locator('.choice', { hasText: new RegExp('^' + a + ' A$') }).click(); await p.waitForTimeout(200); };
      await pick(5, 2); await shot('3-r1'); await clickNext();
      await pick(9, 2); await clickNext();
      await pick(20, 3); await clickNext();
      await p.locator('.choice', { hasText: 'Some tie' }).click(); await clickText('Race');
      await p.waitForTimeout(3900); await shot('3-race');
      await clickNext();
    }
    if (id === 4) {
      await place('switch', 'h:0:1'); await p.waitForTimeout(200); await shot('4-switch-off');
      await edge('h:0:1'); await p.waitForTimeout(800); await shot('4-switch-on'); await clickNext();
      await place('bulb', 'h:0:0'); await place('bulb', 'h:0:1');
      for (const e of ['v:0:2', 'h:1:1', 'h:1:0']) await place('wire', e);
      await p.waitForTimeout(800); await shot('4-series'); await clickNext();
      await place('bulb', 'v:0:1'); await place('bulb', 'v:0:2');
      for (const e of ['h:0:0', 'h:0:1', 'h:1:0', 'h:1:1']) await place('wire', e);
      await p.waitForTimeout(800); await shot('4-parallel'); await clickNext();
      await p.waitForTimeout(300); await shot('4-short');
      await edge('v:0:1'); await clickText('Remove'); await p.waitForTimeout(800); await shot('4-fixed');
      await clickNext();
    }
    if (id > 4) { await solve(ALL.find(l => l.id === id).challenge); }
    await p.waitForTimeout(500);
    await answerQuiz(String(id), id === 1);
    await finishLesson(id);
  }
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.waitForTimeout(1200); await shot('map');
  // Library: every tab shows items, and no link is empty.
  for (const [tab, sel, min] of [['books', '.libbook', 6], ['videos', '.libvideo', 15], ['plan', '.libweek', 12]]) {
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/library/' + tab); await p.waitForTimeout(700);
    const n = await p.locator(sel).count();
    const bad = await p.locator('a').evaluateAll(as => as.filter(a => !/^https:\/\/\S+\.\S+/.test(a.getAttribute('href') || '') && !/^#/.test(a.getAttribute('href') || '')).map(a => a.outerHTML.slice(0, 80)));
    console.log(`Library ${tab}: ${n} items, ${bad.length} empty links`);
    if (n < min) errs.push(`Library ${tab} tab shows ${n} items (expected ${min})`);
    if (bad.length) errs.push(`Library ${tab} tab has empty links: ${bad.join(' | ')}`);
  }
  await shot('library-plan');
  console.log(`Next buttons checked: ${nextCount}, off screen: ${offscreen.length}`); offscreen.forEach(x => console.log('OFFSCREEN ' + x)); if (offscreen.length) errs.push('Next button off screen');
  console.log(errs.join('\n') || 'no errors');
  if (errs.length) process.exitCode = 1; // page errors or a broken Library fail the test
  console.log(await p.evaluate(() => localStorage.getItem('powerup-save-v1').slice(0, 600)));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
