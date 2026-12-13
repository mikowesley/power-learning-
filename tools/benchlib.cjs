// Helpers for driving the Workshop bench in Playwright tests (taps on breadboard holes, parts, probes).
const COLS = { a: 72, b: 96, c: 120, d: 144, e: 168, f: 240, g: 264, h: 288, i: 312, j: 336 };
const RAILS = { 'L-': 18, 'L+': 42, 'R+': 366, 'R-': 390 };
function holeXY(id, tray = true) {
  let x, r;
  if (id.includes(':')) { const [k, rr] = id.split(':'); x = RAILS[k]; r = +rr; } else { x = COLS[id[0]]; r = +id.slice(1); }
  return { x, y: (tray ? 158 : 8) + 26 + (r - 1) * 24 };
}
// tap a point given in bench SVG units (scrolls it into view first)
async function tapSvg(p, x, y, sel = '.benchsvg') {
  for (let k = 0; k < 3; k++) {
    const pt = await p.evaluate(([x, y, sel]) => { const svg = document.querySelector(sel); const q = svg.createSVGPoint(); q.x = x; q.y = y; const r = q.matrixTransform(svg.getScreenCTM()); return { x: r.x, y: r.y }; }, [x, y, sel]);
    const vh = p.viewportSize().height;
    if (pt.y < 70 || pt.y > vh - 90) { await p.evaluate(dy => window.scrollBy(0, dy), pt.y - vh / 2); await p.waitForTimeout(60); continue; }
    await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(90); return;
  }
  throw new Error('could not tap ' + x + ',' + y);
}
const hole = (p, id) => { const o = holeXY(id); return tapSvg(p, o.x, o.y); };
async function part(p, id) { await p.locator(`[data-part="${id}"]`).first().click(); await p.waitForTimeout(80); }
async function placeTwo(p, id, a, b) { await part(p, id); await hole(p, a); await hole(p, b); }
const SLOT_X = [70, 204, 338];
async function selectTray(p, slot) { await tapSvg(p, SLOT_X[slot], 40); }
async function act(p, text) { await p.locator('.benchactions button', { hasText: text }).first().click(); await p.waitForTimeout(150); }
async function probe(p, color, id) { const chip = p.locator(`[data-probe="${color}"]`); if (!(await chip.getAttribute('class')).includes('armed')) await chip.click(); await hole(p, id); }
async function dial(p, k) { await p.locator(`.dmm [data-dial="${k}"]`).click({ force: true }); await p.waitForTimeout(120); }
async function jack(p, k) { await p.locator(`.dmm [data-jack="${k}"]`).click({ force: true }); await p.waitForTimeout(120); }
async function lcd(p) { await p.waitForTimeout(250); return p.evaluate(() => (document.querySelector('.lcdv')?.textContent || '') + ' ' + (document.querySelector('.lcdu')?.textContent || '')); }
const status = p => p.locator('.benchstatus').first().innerText();
module.exports = { holeXY, tapSvg, hole, part, placeTwo, selectTray, act, probe, dial, jack, lcd, status };
