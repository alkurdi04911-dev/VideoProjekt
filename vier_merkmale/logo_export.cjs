// Logo „Riya Rast“ als PNG: node vier_merkmale/logo_export.cjs <ausgabe-ordner>
//   Riya_Rast_Logo.png         2400 × 820, durchsichtiger Hintergrund (für dunkle Untergründe)
//   Riya_Rast_Logo_quadrat.png 1080 × 1080, dunkler Hintergrund (z. B. Profilbild)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const out = path.resolve(process.argv[2] || 'build');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  p.on('pageerror', e => console.error('PAGEERROR', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'web/logo.html'));
  for (const [name, w, h, bg] of [['Riya_Rast_Logo.png', 2400, 820, false], ['Riya_Rast_Logo_quadrat.png', 1080, 1080, true]]) {
    const b64 = await p.evaluate(([w, h, bg]) => window.zeichne(w, h, bg), [w, h, bg]);
    fs.writeFileSync(path.join(out, name), Buffer.from(b64, 'base64'));
    console.log(path.join(out, name));
  }
  await b.close();
})();
