// Einzelbilder zum Prüfen: node render/snap.cjs <html> <out.png> <t[,t2,...]> [js-before]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [,, html, out, t, pre] = process.argv;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', m => console.log('console:', m.text()));
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto('file://' + path.resolve(html));
  await page.evaluate(async () => { if (window.loadFonts) await window.loadFonts(); await document.fonts.ready; });
  if (pre) await page.evaluate(pre);
  const ts = t.split(',').map(Number);
  for (const [i, tt] of ts.entries()) {
    await page.evaluate(x => window.render(x), tt);
    const o = ts.length > 1 ? out.replace('.png', `_${String(i).padStart(2, '0')}.png`) : out;
    await page.locator('canvas').screenshot({ path: o });
  }
  await browser.close();
})();
