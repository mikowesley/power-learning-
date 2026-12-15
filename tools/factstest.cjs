// Checks fun facts change per card, don't repeat in a lesson, and replays show unseen facts first.
const { chromium } = require('playwright');
const de = s => String(s).replace(/<[^>]+>/g, '').replace(/\*\*/g, '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ').replace(/\s+/g, ' ').replace(/ ([,.!?:;)])/g, '$1').trim();
(async () => {
  const { LEVELS } = await import('../js/data/levels.js');
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('s')) { localStorage.setItem('powerup-save-v1', JSON.stringify({ v: 1, onboarded: true })); sessionStorage.setItem('s', 1); } });
  const p = await ctx.newPage();
  let fails = 0;
  const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
  async function readFacts(id) {
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/lesson/' + id); await p.waitForTimeout(700);
    await p.locator('button', { hasText: /^Start$/ }).click(); await p.waitForTimeout(400);
    const out = [];
    const n = LEVELS.find(l => l.id === id).cards.length;
    for (let i = 0; i < n; i++) {
      out.push((await p.locator('.card', { hasText: 'Fun fact' }).textContent()).replace(/^.*?Fun fact:\s*/, '').trim());
      if (i < n - 1) { await p.locator('button', { hasText: 'Next card' }).click(); await p.waitForTimeout(450); }
    }
    return out;
  }
  for (const id of [1, 7, 19]) {
    const L = LEVELS.find(l => l.id === id);
    const a = await readFacts(id);
    check(new Set(a).size === a.length, `level ${id}: ${a.length} cards showed ${new Set(a).size} different facts`);
    check(de(a[0]) === de(L.facts[0]), `level ${id}: first play starts with the original fact`);
    const b2 = await readFacts(id);
    const unseen = L.facts.length - a.length;
    const freshCount = b2.filter(t => !a.includes(t)).length;
    check(freshCount === Math.min(unseen, b2.length), `level ${id}: replay shows ${freshCount} unseen facts first (expected ${Math.min(unseen, b2.length)})`);
    check(new Set(b2).size === b2.length, `level ${id}: no repeats on replay either`);
  }
  await p.screenshot({ path: (process.env.OUT || '.') + '/facts.png' });
  console.log(`${fails} failed`);
  await b.close(); process.exit(fails ? 1 : 0);
})();
