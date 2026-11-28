const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const svg = fs.readFileSync(__dirname + '/../icons/icon.svg', 'utf8');
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [name, size, pad, round] of [['icon-192.png', 192, 0, 1], ['icon-512.png', 512, 0, 1], ['maskable-512.png', 512, 0.1, 0], ['apple-touch-icon.png', 180, 0, 0]]) {
    let s = svg;
    if (!round) s = s.replace('rx="112"', 'rx="0"');
    const inner = size * (1 - pad * 2);
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;background:#0E0B2B;display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px">${s.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</body></html>`);
    await p.screenshot({ path: __dirname + '/../icons/' + name, omitBackground: !!round });
  }
  await b.close();
})();
