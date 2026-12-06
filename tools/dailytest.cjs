// Generates daily puzzles for many dates (all levels unlocked) and checks they're well-formed.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const lv = {}; for (let i = 1; i <= 19; i++) lv[i] = { status: 'done', stars: 3 };
  await ctx.addInitScript(s => { if (!sessionStorage.s) { localStorage.setItem('powerup-save-v1', s); sessionStorage.s = 1; } }, JSON.stringify({ v: 1, onboarded: true, levels: lv }));
  const p = await ctx.newPage();
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/daily'); await p.waitForTimeout(800);
  const res = await p.evaluate(async () => {
    const { dailyPuzzle } = await import('/js/screens/daily.js');
    const types = {}, bad = [];
    for (let d = 0; d < 400; d++) {
      const dt = new Date(2026, 0, 1 + d); const key = dt.toISOString().slice(0, 10);
      const P = dailyPuzzle(key);
      types[P.type] = (types[P.type] || 0) + 1;
      if (P.kind === 'sort') { if (!P.sort.items.length) bad.push(key + ' empty sort'); continue; }
      if (P.kind === 'fermi') { if (P.fermi.length !== 3 || new Set(P.fermi.map(f => f.id)).size !== 3) bad.push(key + ' fermi needs 3 different questions'); continue; }
      if (P.qs.length !== 3) bad.push(key + ' not 3 questions');
      P.qs.forEach(q => {
        const txt = JSON.stringify(q);
        if (/NaN|undefined|Infinity/.test(txt)) bad.push(`${key} ${P.type}: ${q.q}`);
        const yesNo = q.o.some(o => /^(Yes|No)/.test(o));
        if (new Set(q.o).size !== q.o.length || q.o.length < (yesNo ? 2 : 3)) bad.push(`${key} ${P.type} options: ${q.o.join(' | ')}`);
        if (!(q.a >= 0 && q.a < q.o.length)) bad.push(`${key} bad answer index`);
      });
    }
    return { types, bad: bad.slice(0, 15), nbad: bad.length, sample: ['arbitrage', 'homes', 'loss', 'payback'].map(t => { for (let d = 0; d < 400; d++) { const P = dailyPuzzle(new Date(2026, 0, 1 + d).toISOString().slice(0, 10)); if (P.type === t) return P.qs[0].q + ' → ' + P.qs[0].o.join(' | '); } }) };
  });
  console.log('types seen:', JSON.stringify(res.types));
  res.sample.forEach(x => console.log('SAMPLE', x));
  res.bad.forEach(x => console.log('BAD', x));
  console.log(res.nbad ? `FAIL ${res.nbad} problems` : 'PASS all daily puzzles well-formed');
  // play today's daily through the UI
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.locator('button', { hasText: "Start today's puzzle" }).click(); await p.waitForTimeout(400);
  for (let k = 0; k < 8 && !(await p.locator('text=Daily challenge complete').count()); k++) {
    if (await p.locator('.fermirange').count() && await p.locator('button', { hasText: 'Lock in my guess' }).count()) { await p.locator('button', { hasText: 'Lock in my guess' }).click(); await p.waitForTimeout(300); continue; }
    if (await p.locator('.sortlabels button').count()) { await p.locator('.sortlabels button').first().click(); await p.waitForTimeout(1700); continue; }
    if (await p.locator('.nextbtn').count()) { await p.locator('.nextbtn').last().click(); await p.waitForTimeout(400); continue; }
    if (await p.locator('.opt').count()) { await p.locator('.opt').first().click(); await p.waitForTimeout(300); await p.locator('.feedback .btn').click(); await p.waitForTimeout(300); }
  }
  console.log((await p.locator('text=Daily challenge complete').count()) ? 'PASS today\'s daily plays to the end' : 'FAIL daily did not finish', errs.join(' ') || '');
  await b.close(); process.exit(res.nbad || errs.length ? 1 : 0);
})();
