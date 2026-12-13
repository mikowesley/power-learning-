// Workshop bench test: real meter readings, series current, blown meter fuse, LED burnout, ohms with power off,
// schematic view, phone width, no page errors.
const { chromium } = require('playwright');
const B = require('./benchlib.cjs');
const BASE = process.env.BASE || 'http://localhost:8123';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const num = t => parseFloat(String(t).replace(/[^0-9.\-]/g, ''));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(() => { if (!sessionStorage.s) { localStorage.setItem('powerup-save-v1', JSON.stringify({ v: 1, name: 'T', onboarded: true, placementDone: true, levels: { 1: { status: 'done', stars: 3 } }, settings: { sound: false, haptics: false } })); sessionStorage.s = 1; } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(BASE + '/#/workshop/bench'); await p.waitForTimeout(1200);
  ok(await p.locator('.benchsvg').count() === 1 && await p.locator('.dpart').count() > 20, 'free bench shows the board and the parts drawer');
  ok(await p.evaluate(() => document.body.classList.contains('shop')), 'workshop uses the neutral bench look');
  // 9 V + 330 Ω + red LED
  await B.part(p, 'v9'); await B.hole(p, 'L+:2'); await B.hole(p, 'L-:2');
  await B.placeTwo(p, 'r330', 'L+:3', 'c3');
  await B.placeTwo(p, 'ledred', 'e3', 'e4');
  await B.placeTwo(p, 'wire', 'a4', 'L-:4');
  await B.selectTray(p, 0); await B.act(p, 'Switch ON');
  await p.waitForTimeout(500);
  const glow = await p.evaluate(() => !!document.querySelector('.L-parts circle[filter]'));
  ok(glow, 'LED lights up');
  await B.probe(p, 'red', 'b3'); await B.hole(p, 'L-:5');
  const vled = num(await B.lcd(p));
  ok(vled > 1.9 && vled < 2.15, `LED forward voltage reads ${vled} V (about 2.0 V)`);
  await B.probe(p, 'red', 'L+:6');
  const vbat = num(await B.lcd(p));
  ok(vbat > 9.0 && vbat < 9.6, `battery under load reads ${vbat} V (sags a little from 9.6)`);
  // current: amps across the battery blows the 400 mA fuse
  await B.dial(p, 'ma');
  await p.waitForTimeout(500);
  ok(await p.locator('.fusebad').count() === 1, 'mA across the battery blows the meter fuse');
  await B.dial(p, 'vdc');
  await p.locator('.fusebad button').click(); await p.waitForTimeout(200);
  ok(await p.locator('.fusebad').count() === 0, 'fuse replaced');
  // series measurement: pull the jumper, meter goes between row 4 and the − rail
  await B.tapSvg(p, 45, B.holeXY('a4').y - 4); // tap the wire to select it
  await B.act(p, 'Pull it out');
  await B.probe(p, 'red', 'b4'); await B.probe(p, 'black', 'L-:8');
  await B.dial(p, 'ma');
  const ma = num(await B.lcd(p));
  ok(ma > 19 && ma < 25, `series current reads ${ma} mA (about 22 mA)`);
  // ohms with the power off
  await B.selectTray(p, 0); await B.act(p, 'Switch OFF');
  await B.dial(p, 'ohm');
  await B.probe(p, 'red', 'L+:9'); await B.probe(p, 'black', 'a3');
  const ohm = await B.lcd(p);
  ok(/^33\d\.\d/.test(ohm.trim()), `resistor reads ${ohm.trim()} with the power off`);
  await B.dial(p, 'vdc');
  // LED with no resistor burns out
  await B.placeTwo(p, 'ledgreen', 'g10', 'g11');
  await B.placeTwo(p, 'wire', 'f10', 'R+:10');
  await B.part(p, 'aa2'); await B.hole(p, 'R+:12'); await B.hole(p, 'R-:12');
  await B.placeTwo(p, 'wire', 'j11', 'R-:11');
  await B.selectTray(p, 1); await B.act(p, 'Switch ON');
  for (let i = 0; i < 20 && !/burned/.test(await B.status(p)); i++) await p.waitForTimeout(500);
  const st = await B.status(p);
  ok(/LED burned out/.test(st), 'LED on 3 V with no resistor burns out: ' + st.slice(0, 60));
  // schematic
  await p.locator('[data-act="view"]').click(); await p.waitForTimeout(300);
  ok(await p.locator('.benchwrap.schem').count() === 1 && (await p.locator('.L-parts').innerHTML()).includes('stroke="#141414"'), 'schematic view draws symbols');
  await p.locator('[data-act="view"]').click();
  // hand tools practice: wrong notch nicks the wire; right notch, heat shrink first, good joint, shrink
  await p.click('[data-act=practice]');
  await p.click('[data-awg="20"]');
  await p.$eval('.tool input.knob', e => { e.value = 9; e.dispatchEvent(new Event('input')); });
  await p.click('[data-tool=strip]');
  ok((await p.locator('.toolmsg.bad').first().textContent()).includes('Nicked'), 'strippers: a smaller notch nicks the copper');
  await p.click('[data-awg="18"]'); await p.click('[data-tool=strip]');
  ok((await p.locator('.toolmsg.ok').first().textContent()).includes('Clean strip'), 'strippers: matching notch strips clean');
  await p.click('[data-shrink="1/16"]'); await p.click('[data-tool=slide]');
  ok((await p.locator('.tool').nth(1).textContent()).includes("won't fit"), 'heat shrink: too small won\'t go over the joint');
  await p.click('[data-shrink="1/8"]'); await p.click('[data-tool=slide]'); await p.click('[data-tool=twist]');
  const hb = await p.locator('[data-tool=heat]').boundingBox();
  await p.mouse.move(hb.x + 20, hb.y + 10); await p.mouse.down(); await p.waitForTimeout(3000); await p.mouse.up();
  await p.click('[data-tool=feed]');
  ok((await p.locator('.tool').nth(1).textContent()).includes('Good joint'), 'soldering: heat 3 s at 330 °C gives a good joint');
  const gb = await p.locator('[data-tool=gun]').boundingBox();
  await p.mouse.move(gb.x + 20, gb.y + 10); await p.mouse.down(); await p.waitForTimeout(1300); await p.mouse.up(); await p.waitForTimeout(200);
  ok((await p.locator('.tool').nth(1).textContent()).includes('Sealed'), 'heat shrink: 1/8" seals 18 AWG');
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(w <= 390, 'fits 390 px (scrollWidth ' + w + ')');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? `${fails} failed` : 'no page errors · 0 failed');
  process.exit(fails ? 1 : 0);
})();
