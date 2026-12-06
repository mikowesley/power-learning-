const { chromium, devices } = require('playwright');
const OUT = process.env.OUT;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] , deviceScaleFactor: 1});
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/');
  await p.waitForTimeout(1200);
  await p.screenshot({ path: OUT + '/01-welcome.png' });
  await p.fill('input.search', 'Mike');
  await p.click('text=Nice to meet you');
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + '/02-step2.png' });
  await p.click('text=I\'m brand new');
  await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '/03-intro.png' });
  await p.click('text=Let\'s go!');
  await p.waitForTimeout(600);
  await p.screenshot({ path: OUT + '/04-learn.png' });
  for (let i = 0; i < 4; i++) { await p.click('.btn >> nth=-1'); await p.waitForTimeout(500); }
  await p.screenshot({ path: OUT + '/05-challenge.png' });
  console.log(errs.join('\n') || 'no errors');
  await b.close();
})();
