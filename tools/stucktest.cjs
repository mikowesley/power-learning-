// "Never stuck" test on a 390x844 phone: Next appears right away and is on screen,
// and after 3 wrong tries "Show me" + "Skip this step" appear and work.
const { chromium } = require('playwright');
const OUT = process.env.OUT || '.';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { if (!sessionStorage.s) { localStorage.setItem('powerup-save-v1', JSON.stringify({ v: 1, onboarded: true })); sessionStorage.s = 1; } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let fails = 0;
  const check = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) fails++; };
  const T = {};
  T.nextOnScreen = async (label = '') => {
    const nb = p.locator('.nextbtn').last();
    try { await nb.waitFor({ timeout: 1500 }); } catch (e) { check(false, label + ' Next button appears'); return false; }
    await p.waitForTimeout(700); // allow smooth scroll
    const r = await nb.boundingBox();
    const ok = r && r.y >= 0 && r.y + r.height <= 844;
    check(ok, `${label} Next button is on screen (y=${r && Math.round(r.y)})`);
    return ok;
  };
  T.clickNext = async () => { await p.locator('.nextbtn').last().click(); await p.waitForTimeout(450); };
  T.helpShown = async label => { const ok = await p.locator('.helprow button', { hasText: 'Skip this step' }).count() === 1; check(ok, label + ' "Show me" + "Skip this step" appear'); return ok; };
  T.skip = async () => { await p.locator('.helprow .skiplink').click(); await p.waitForTimeout(400); };
  T.showMe = async () => { await p.locator('.helprow button', { hasText: 'Show me' }).click(); await p.waitForTimeout(300); };
  T.toChallenge = async id => {
    await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/map'); await p.goto((process.env.BASE || 'http://localhost:8123') + '/#/lesson/' + id); await p.waitForTimeout(800);
    await p.locator('button', { hasText: "Let's go" }).click();
    for (let i = 0; i < 8 && !(await p.locator('.pill.p', { hasText: 'Hands-on' }).count()); i++) { await p.locator('.btn').last().click(); await p.waitForTimeout(350); }
  };
  T.atQuiz = async label => { await p.waitForTimeout(400); check(await p.locator('.qtext').count() === 1, label + ' last Next goes to the quiz'); };
  const tapEdge = e => p.locator(`rect[data-edge="${e}"]`).tap({ force: true }).then(() => p.waitForTimeout(150));
  const pick = async t => { if (!(await p.locator(`.part.sel[data-type="${t}"]`).count())) await p.locator(`.part[data-type="${t}"]`).tap(); };
  const status = () => p.locator('.statusline').first().textContent();
  const run = name => !ONLY || ONLY.includes(name);

  if (run('circuit')) {
    // ---- Level 1 ----
    await T.toChallenge(1);
    for (const [t, e] of [['battery', 'v:0:0'], ['bulb', 'v:0:2'], ['wire', 'h:0:0'], ['wire', 'h:0:1'], ['wire', 'h:1:0'], ['wire', 'h:1:1']]) { await pick(t); await tapEdge(e); }
    await T.nextOnScreen('L1 step 1:');
    await p.screenshot({ path: OUT + '/st-l1s1.png' });
    await T.clickNext();
    check(await p.locator('svg line[stroke-dasharray="6 8"]').count() === 0, 'L1 step 2: no fake dashed "wires" when there is nothing to place');
    await tapEdge('v:0:1');
    check(/Nothing to add in this step/.test(await status()), 'L1 step 2: tapping the empty middle explains what to do: ' + await status());
    await tapEdge('v:0:1'); await tapEdge('v:0:1');
    await T.helpShown('L1 step 2 after 3 wrong taps:');
    await T.showMe();
    check(await p.locator('rect.markpulse').count() === 1, 'L1 step 2: Show me highlights a wire: ' + await status());
    await p.screenshot({ path: OUT + '/st-l1-showme.png' });
    await tapEdge('h:0:1'); await p.locator('.popmenu button', { hasText: 'Remove' }).tap(); await p.waitForTimeout(300);
    check(/The loop is broken, so electrons stop flowing!/.test(await status()), 'L1 step 2: "The loop is broken, so electrons stop flowing!" shown');
    check(await p.locator('circle[fill="#FFF6B0"]').count() === 0, 'L1 step 2: bulb is off');
    await T.nextOnScreen('L1 step 2:');
    await p.screenshot({ path: OUT + '/st-l1s2.png' });
    await T.clickNext(); await T.atQuiz('L1:');
    // ---- Level 4: Show me walks you through; Skip works ----
    await T.toChallenge(4);
    for (let k = 0; k < 3; k++) await tapEdge('v:0:1');
    await T.helpShown('L4 task 1:');
    await T.showMe(); await tapEdge('h:0:1');
    await T.showMe(); check(/turn it ON/.test(await status()), 'L4 task 1: Show me then points at the switch');
    await tapEdge('h:0:1');
    await T.nextOnScreen('L4 task 1 (solved with Show me):'); await T.clickNext();
    for (let k = 0; k < 3; k++) await tapEdge('v:0:1');
    await T.helpShown('L4 task 2:'); await T.skip();
    await T.nextOnScreen('L4 task 2 (skipped):'); await T.clickNext();
    // task 3: wrong part placement counts as tries; Show me fixes stray part
    await pick('bulb'); await tapEdge('h:0:0'); await tapEdge('h:0:1');
    await pick('wire'); await tapEdge('v:0:1'); await tapEdge('v:0:2'); await tapEdge('h:1:0'); await tapEdge('h:1:1');
    await T.helpShown('L4 task 3 after extra wrong moves:');
    await T.showMe(); check(/wrong spot|isn't needed|Something else/.test(await status()), 'L4 task 3: Show me points out a misplaced part: ' + await status());
    await T.skip(); await T.nextOnScreen('L4 task 3 (skipped):'); await T.clickNext();
    await tapEdge('h:0:0'); // locked wire: no menu
    await tapEdge('v:0:1'); await p.locator('.popmenu button', { hasText: 'Remove' }).tap(); await p.waitForTimeout(300);
    await T.nextOnScreen('L4 task 4:'); await T.clickNext(); await T.atQuiz('L4:');
  }

  const { LEVELS } = await import('../js/data/levels.js');
  const btn = t => p.locator('button', { hasText: t });
  const sortThrough = async items => { for (const it of items) { await p.locator('.sortlabels button').nth(it.side === 'l' ? 0 : 1).click(); await p.waitForTimeout(it ? 1600 : 0); } };
  if (run('battery')) {
    await T.toChallenge(2);
    for (let k = 0; k < 3; k++) { await btn('Power on').click(); await p.waitForTimeout(150); }
    await T.helpShown('L2 battery (3 failed Power on):');
    await T.showMe(); await btn('Power on').click(); await T.nextOnScreen('L2 round 1 solved via Show me:'); await T.clickNext();
    for (let k = 0; k < 3; k++) { await btn('Power on').click(); await p.waitForTimeout(150); }
    await T.skip(); await T.nextOnScreen('L2 round 2 skipped:'); await T.clickNext();
    for (let k = 0; k < 3; k++) { await btn('Power on').click(); await p.waitForTimeout(150); }
    await T.showMe(); await btn('Power on').click(); await T.nextOnScreen('L2 round 3 (dead battery) via Show me:'); await T.clickNext(); await T.atQuiz('L2:');
  }
  if (run('watts')) {
    await T.toChallenge(3);
    const pickVA = async (v, a) => { await p.locator('.choice', { hasText: new RegExp('^' + v + ' V$') }).click(); await p.locator('.choice', { hasText: new RegExp('^' + a + ' A$') }).click(); await p.waitForTimeout(100); };
    await pickVA(5, 1); await pickVA(9, 3); await pickVA(20, 1);
    await T.helpShown('L3 watts (3 wrong combos):');
    await T.showMe(); check(await p.locator('.choice.glowhint').count() === 2, 'L3: Show me makes the right volts and amps glow');
    await pickVA(5, 2); await T.nextOnScreen('L3 round 1:'); await T.clickNext();
    await pickVA(5, 1); await pickVA(20, 3); await pickVA(15, 1); await T.skip(); await T.nextOnScreen('L3 round 2 skipped:'); await T.clickNext();
    await pickVA(20, 3); await T.nextOnScreen('L3 round 3:'); await T.clickNext();
    await p.locator('.choice', { hasText: 'Some tie' }).click(); await btn('Race').click(); await p.waitForTimeout(3900);
    await T.nextOnScreen('L3 race:'); await T.clickNext(); await T.atQuiz('L3:');
  }
  if (run('house')) {
    // L5: outlet wrong taps, then AC/DC sort
    await T.toChallenge(5);
    for (let k = 0; k < 3; k++) { await p.locator('[data-k="hot"]').last().click({ force: true }); await p.waitForTimeout(100); }
    await T.helpShown('L5 outlet (3 wrong taps):');
    await T.showMe(); check(await p.locator('.markpulse[data-k="ground"]').count() >= 1, 'L5: Show me makes the ground hole glow');
    await T.skip(); await T.nextOnScreen('L5 outlet skipped:'); await T.clickNext();
    await sortThrough(LEVELS.find(l => l.id === 5).challenge.parts[1].items);
    await T.nextOnScreen('L5 AC/DC sort end:'); await T.clickNext(); await T.atQuiz('L5:');
    // L6: breaker — everything on one circuit
    await T.toChallenge(6);
    for (const n of ['Microwave', 'Toaster', 'Coffee maker', 'Blender']) { await p.locator('.choices > button.choice', { hasText: n }).first().click(); await p.locator('.stack > .stack > button.card').first().click(); }
    for (let k = 0; k < 3; k++) { await btn('Flip the breakers').click(); await p.waitForTimeout(150); }
    await T.helpShown('L6 breaker (3 trips):');
    await T.showMe(); await btn('Flip the breakers').click(); await T.nextOnScreen('L6 room 1 via Show me:'); await T.clickNext();
    for (let k = 0; k < 3; k++) { await btn('Flip the breakers').click(); await p.waitForTimeout(150); }
    await T.skip(); await T.nextOnScreen('L6 room 2 skipped:'); await T.clickNext(); await T.atQuiz('L6:');
    // L7: versus (always continues) + bill
    await T.toChallenge(7);
    for (let k = 0; k < 4; k++) { await p.locator('.stack > div > button.card').nth(0).click(); await T.nextOnScreen(`L7 versus ${k + 1}:`); await T.clickNext(); }
    for (let k = 0; k < 3; k++) { await p.locator('.card [data-k="tax"]').click(); await p.waitForTimeout(100); }
    await T.helpShown('L7 bill (3 wrong lines):');
    await T.showMe(); await p.locator('.glowhint[data-k]').click(); await p.waitForTimeout(200);
    for (let k = 0; k < 3; k++) { await p.locator('.card [data-k="tax"]').click(); await p.waitForTimeout(100); }
    await T.skip(); await p.locator('.card [data-k="energy"]').click();
    await T.nextOnScreen('L7 bill:'); await T.clickNext(); await T.atQuiz('L7:');
    // L8: sort + order
    await T.toChallenge(8);
    await sortThrough(LEVELS.find(l => l.id === 8).challenge.parts[0].items); await T.clickNext();
    const steps = LEVELS.find(l => l.id === 8).challenge.parts[1].steps;
    for (let k = 0; k < 3; k++) { await p.locator('button.li', { hasText: steps[4].t }).click(); await p.waitForTimeout(100); }
    await T.helpShown('L8 order (3 wrong steps):');
    await T.showMe(); check((await p.locator('button.li.glowhint').textContent()).includes(steps[0].t), 'L8: Show me makes the first step glow');
    await T.skip(); await T.nextOnScreen('L8 order skipped:'); await T.clickNext(); await T.atQuiz('L8:');
  }
  if (run('stage3')) {
    await T.toChallenge(9);
    await p.waitForTimeout(15500); await T.helpShown('L9 crank (after 15 s without success):');
    await T.showMe(); for (let k = 0; k < 70 && !(await p.locator('.nextbtn').count()); k++) { await btn('Crank!').click(); await p.waitForTimeout(40); }
    await T.nextOnScreen('L9 round 1 via Show me:'); await T.clickNext();
    await p.waitForTimeout(15500); await T.skip(); await T.nextOnScreen('L9 round 2 skipped:'); await T.clickNext(); await T.atQuiz('L9:');
    await T.toChallenge(10);
    await btn('Start the day').click(); await p.waitForTimeout(25500);
    await T.helpShown('L10 dam (after a failed day):');
    check(await btn('Try the day again').count() === 1, 'L10: "Try the day again" is there too');
    await T.showMe(); await p.waitForTimeout(25500);
    await T.nextOnScreen('L10 dam via Show me (autopilot):'); await T.clickNext(); await T.atQuiz('L10:');
    await T.toChallenge(11);
    for (const v of [10, 20, 80]) await p.locator('input.range').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, v);
    await T.helpShown('L11 solar tilt (3 wrong tilts):');
    await T.showMe(); await T.nextOnScreen('L11 tilt via Show me:'); await T.clickNext();
    await p.waitForTimeout(40500); await T.helpShown('L11 shade (after 40 s idle):'); await T.skip(); await T.nextOnScreen('L11 shade skipped:'); await T.clickNext();
    for (const d of ['North', 'East', 'West']) await btn(d).click();
    await T.showMe(); await p.locator('.glowhint', { hasText: 'South' }).click(); await T.nextOnScreen('L11 compass:'); await T.clickNext(); await T.atQuiz('L11:');
    await T.toChallenge(12);
    await sortThrough(LEVELS.find(l => l.id === 12).challenge.parts[0].items); await T.clickNext();
    for (let k = 0; k < 10; k++) await p.locator('[aria-label="Add Coal"]').click();
    await p.locator('[aria-label="Remove Coal"]').click(); await p.locator('[aria-label="Add Gas"]').click().catch(() => {});
    await p.locator('[aria-label="Add Natural gas"]').click(); await p.locator('[aria-label="Remove Natural gas"]').click(); await p.locator('[aria-label="Add Wind"]').click();
    await T.helpShown('L12 mix (3 full-but-wrong mixes):');
    await T.showMe(); await T.nextOnScreen('L12 mix via Show me:'); await T.clickNext(); await T.atQuiz('L12:');
    await T.toChallenge(13);
    for (let k = 0; k < 3; k++) { await btn('Run the day').click(); await p.waitForTimeout(100); }
    await T.helpShown('L13 battery trader (3 failed runs):');
    await T.showMe(); await btn('Run the day').click(); await T.nextOnScreen('L13 via Show me:'); await T.clickNext(); await T.atQuiz('L13:');
  }
  if (run('stage45')) {
    await T.toChallenge(14);
    for (const v of ['13 kV', '69 kV', '138 kV']) await p.locator('button.choice', { hasText: v }).click();
    await T.helpShown('L14 lines (3 wrong voltages):'); await T.showMe(); await p.locator('.glowhint').click();
    await T.nextOnScreen('L14 lines:'); await T.clickNext();
    const st = LEVELS.find(l => l.id === 14).challenge.parts[1].steps;
    for (let k = 0; k < 3; k++) await p.locator('button.li', { hasText: st[6].t }).click();
    await T.skip(); await T.nextOnScreen('L14 order skipped:'); await T.clickNext(); await T.atQuiz('L14:');
    await T.toChallenge(15);
    await p.locator('input.range').evaluate(e => { e.value = 0; e.dispatchEvent(new Event('input')); });
    await btn('Start shift').click();
    await p.locator('.helprow').waitFor({ timeout: 20000 });
    await T.helpShown('L15 grid (after a blackout):'); await T.skip(); await T.nextOnScreen('L15 grid skipped:'); await T.clickNext(); await T.atQuiz('L15:');
    await T.toChallenge(16);
    for (const n of ['new gas plant', 'long-distance power line', 'Restart an old nuclear']) await p.locator('button.li', { hasText: n }).click();
    await p.locator('button.li', { hasText: 'Solar farm' }).click(); await p.locator('button.li', { hasText: 'Wind farm' }).click();
    await T.helpShown('L16 data center (3 bad plans):'); await T.showMe(); await T.nextOnScreen('L16 via Show me:'); await T.clickNext(); await T.atQuiz('L16:');
    await T.toChallenge(17);
    await sortThrough(LEVELS.find(l => l.id === 17).challenge.parts[0].items); await T.clickNext();
    await p.locator('button.li', { hasText: 'Fancy new headquarters' }).click();
    for (let k = 0; k < 3; k++) { await btn('Submit').click(); await p.waitForTimeout(100); }
    await T.helpShown('L17 rate case (3 rejected proposals):'); await T.showMe(); await btn('Submit').click();
    await T.nextOnScreen('L17 rate case via Show me:'); await T.clickNext(); await T.atQuiz('L17:');
    await T.toChallenge(18);
    for (const n of ['Pacific Northwest', 'Net billing', 'No federal credit', 'Mid-Atlantic', 'Sunny Southwest']) await p.locator('button.li', { hasText: n }).click();
    await T.helpShown('L18 project (3 slow paybacks):'); await T.showMe(); await T.nextOnScreen('L18 project via Show me:'); await T.clickNext();
    const s18 = LEVELS.find(l => l.id === 18).challenge.parts[1].steps;
    for (let k = 0; k < 3; k++) await p.locator('button.li', { hasText: s18[6].t }).click();
    await T.showMe(); await p.locator('button.li.glowhint').click(); await T.skip(); await T.nextOnScreen('L18 order skipped:'); await T.clickNext(); await T.atQuiz('L18:');
    await T.toChallenge(19);
    await btn('Start my company').click();
    for (let y = 1; y <= 8; y++) { await p.locator('.card.glow ~ button.btn.ghost').first().click(); await btn('End year').click(); await p.waitForTimeout(150); }
    await T.helpShown('L19 tycoon (after losing):');
    check(await btn('Play again').count() === 1, 'L19: "Play again" is there too');
    await T.showMe(); check(await p.locator('.tips').count() === 1, 'L19: Show me gives a winning plan');
    await T.skip(); await T.nextOnScreen('L19 tycoon skipped:'); await T.clickNext(); await T.atQuiz('L19:');
  }
  if (run('battery')) {
    // L20: 3 wrong layers -> Show me glows the right one -> Skip builds the rest
    await T.toChallenge(20);
    for (const t of ['Separator', 'Cathode', 'Aluminum foil']) { await p.locator('button.li', { hasText: t }).click(); await p.waitForTimeout(120); }
    await T.helpShown('L20 cell layers (3 wrong):'); await T.showMe();
    check(await p.locator('button.li.glowhint', { hasText: 'Copper foil' }).count() === 1, 'L20: Show me glows the copper foil');
    await T.skip(); await T.nextOnScreen('L20 layers skipped:'); await T.clickNext(); await p.waitForTimeout(800);
    for (let k = 0; k < 2; k++) {
      for (let w = 0; w < 3; w++) { await p.locator('button.choice').nth(1).click(); await p.waitForTimeout(120); }
      await T.helpShown(`L20 ion question ${k + 1} (3 wrong):`); await T.skip(); await T.nextOnScreen(`L20 ion question ${k + 1} skipped:`); await T.clickNext();
    }
    await T.atQuiz('L20:');
    // L21: wrong picks -> Show me glows the answer; skip the rest
    await T.toChallenge(21);
    for (let w = 0; w < 3; w++) { await p.locator('[data-chem="na"]').click(); await p.waitForTimeout(120); }
    await T.helpShown('L21 chemistry (3 wrong):'); await T.showMe();
    check(await p.locator('[data-chem="nmc"].glowhint').count() === 1, 'L21: Show me glows NMC for the pickup');
    await p.locator('[data-chem="nmc"]').click(); await T.nextOnScreen('L21 job 1:'); await T.clickNext();
    for (let j = 1; j < 6; j++) { for (let w = 0; w < 3; w++) { await p.locator('[data-chem="nmc"]').click(); await p.waitForTimeout(80); } if (await p.locator('.helprow .skiplink').count()) await T.skip(); else await p.locator('[data-chem="lfp"]').click(); await T.nextOnScreen(`L21 job ${j + 1}:`); await T.clickNext(); }
    await T.atQuiz('L21:');
    // L22: Next is there right away on each part, even with a blank price box
    await T.toChallenge(22);
    await p.locator('[data-metal="ni"]').fill(''); await p.waitForTimeout(150);
    check(/\$/.test(await p.locator('.costtotal').innerText()), 'L22: blank price box still shows a total');
    await T.nextOnScreen('L22 part 1:'); await T.clickNext();
    await T.nextOnScreen('L22 part 2:'); await T.clickNext();
    await btn('Check my guess').click(); await T.nextOnScreen('L22 part 3:'); await T.clickNext(); await T.atQuiz('L22:');
  }
  console.log(errs.length ? 'PAGE ERRORS:\n' + errs.join('\n') : 'no page errors', `· ${fails} failed`);
  await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
