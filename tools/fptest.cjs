// First-principles layer test: Math cards (page + lesson sheet), "Estimate it" puzzle,
// French glossary terms, and the bonus Battery stage on the map.
const { chromium } = require('playwright');
const KEY = 'powerup-save-v1';
const BASE = process.env.BASE || 'http://localhost:8123';
const lv = {}; for (let i = 1; i <= 19; i++) lv[i] = { status: 'done', stars: 3, at: 1795000000000 };
const seed = { v: 1, name: 'Tester', onboarded: true, placementDone: true, xp: 2000, coins: 100, levels: lv, badges: { first: 1 } };
let fails = 0;
const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([k, s]) => { if (!sessionStorage.s) { localStorage.setItem(k, s); sessionStorage.s = 1; } }, [KEY, JSON.stringify(seed)]);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const st = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  const fits = async what => { const w = await p.evaluate(() => document.documentElement.scrollWidth); ok(w <= 390, `${what} fits 390px (scrollWidth ${w})`); };

  // map: bonus stage shows, level 20 is next
  await p.goto(BASE + '/#/map'); await p.waitForTimeout(1500);
  ok(await p.locator('.stagehead', { hasText: 'Batteries from first principles' }).count() === 1, 'map shows the bonus Battery stage');
  ok(await p.locator('.node.current[aria-label^="Level 20"]').count() === 1, 'level 20 is the next level after finishing 19');

  // Math cards list + one card
  await p.goto(BASE + '/#/more'); await p.waitForTimeout(600);
  await p.locator('.tile', { hasText: 'Math cards' }).click(); await p.waitForTimeout(700);
  ok(await p.locator('[data-math]').count() === 22, '22 Math cards listed');
  ok(await p.locator('[data-math="20"] .le').getAttribute('data-state') === 'locked', 'card for an unplayed level is locked');
  await fits('Math card list');
  await p.locator('[data-math="7"]').click(); await p.waitForTimeout(600);
  ok(/kWh/.test(await p.locator('.mathformula').innerText()), 'card 7 shows its formula');
  const coins0 = (await st()).coins;
  await p.locator('[data-q="0"]').fill('15'); await p.locator('.mathq').nth(0).locator('button', { hasText: 'Check' }).click(); await p.waitForTimeout(200);
  ok(/Yes/.test(await p.locator('.mathq').nth(0).locator('.statusline').innerText()), 'right answer accepted');
  await p.locator('[data-q="1"]').fill('9'); await p.locator('.mathq').nth(1).locator('button', { hasText: 'Check' }).click(); await p.waitForTimeout(200);
  ok(/Not quite/.test(await p.locator('.mathq').nth(1).locator('.statusline').innerText()), 'wrong answer gets a second try');
  await p.locator('[data-q="1"]').fill('$2.55'); await p.locator('.mathq').nth(1).locator('button', { hasText: 'Check' }).click(); await p.waitForTimeout(400);
  let s = await st();
  ok(s.math?.[7]?.done && s.math[7].best === 2 && s.coins === coins0 + 10, 'card saved as done (2/2), +10 coins');
  ok(!!s.badges.math1, 'Number Cruncher badge');
  await fits('Math card');
  await p.reload(); await p.waitForTimeout(800);
  await p.goto(BASE + '/#/math'); await p.waitForTimeout(600);
  ok(await p.locator('[data-math="7"] .le').getAttribute('data-state') === 'done', 'card 7 still solved after reload');

  // "Estimate it" puzzle, played directly
  await p.goto(BASE + '/#/more'); await p.waitForTimeout(500);
  const res = await p.evaluate(async () => {
    const { fermiGame, pickFermi } = await import('/js/fermi/game.js');
    const { FERMI } = await import('/js/fermi/data.js');
    const view = document.getElementById('view') || document.body; view.innerHTML = '';
    const items = [FERMI[0], FERMI[4], FERMI[9]];
    return await new Promise(resolve => {
      fermiGame(view, items, r => resolve(r));
      const play = () => {
        const r = view.querySelector('.fermirange');
        const lock = [...view.querySelectorAll('button')].find(x => /Lock in/.test(x.textContent));
        if (r && lock) { const it = items[[...view.querySelectorAll('.fermiq')].length && items.findIndex(f => view.querySelector('.fermiq b').textContent === f.q)]; r.value = Math.log10(it.a); r.dispatchEvent(new Event('input')); lock.click(); }
        const nx = view.querySelector('.nextbtn'); if (nx) nx.click();
        setTimeout(play, 120);
      };
      play();
    });
  });
  ok(res.score === 9 && res.total === 9, `perfect estimates score 9/9 (got ${res.score}/${res.total})`);

  // French glossary term
  await p.goto(BASE + '/#/glossary'); await p.waitForTimeout(600);
  ok(/tension/.test(await p.locator('.li:has(b:text-is("Voltage"))').first().innerText()), 'glossary list shows the French term (tension)');
  await p.locator('.li:has(b:text-is("Separator"))').first().click(); await p.waitForTimeout(500);
  ok(/séparateur/.test(await p.locator('.sheet .frterm').innerText()), 'glossary popup shows the French term (séparateur)');
  await fits('glossary');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? `${fails} failed` : 'no page errors · 0 failed');
  process.exit(fails ? 1 : 0);
})();
