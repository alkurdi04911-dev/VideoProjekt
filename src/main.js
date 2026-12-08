'use strict';
// ------------------------------------------------------------
//  Komposition: Szenen + Überblendungen + Texte + Film-Look
// ------------------------------------------------------------
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const BUF = document.createElement('canvas');
BUF.width = W; BUF.height = H;
const bctx = BUF.getContext('2d');
const TR = .55;

function drawScene(c, sc, t) {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  sc.f(c, t);
  c.restore();
}

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const S = TIMELINE;
  window.RT = t;
  let i = S.findIndex(s => t < s.b);
  if (i < 0) i = S.length - 1;
  // Übergang zum Vorgänger?
  if (i > 0 && t < S[i].a + TR / 2) i -= 1;
  drawScene(ctx, S[i], sceneTime(S[i], t));
  const nxt = S[i + 1];
  if (nxt && t > S[i].b - TR / 2) {
    const k = smooth(invlerp(S[i].b - TR / 2, S[i].b + TR / 2, t));
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, W, H);
    drawScene(bctx, nxt, sceneTime(nxt, t));
    ctx.save();
    ctx.globalAlpha = k;
    const z = lerp(1.035, 1, k);
    zoomAt(ctx, W / 2, H / 2, z);
    ctx.drawImage(BUF, 0, 0);
    ctx.restore();
  }
  drawCaptions(ctx, t);
  filmLook(ctx, Math.round(t * FPS));
  drawWatermark(ctx);
  // Ein- und Ausblenden
  const fade = Math.max(1 - invlerp(0, .7, t), invlerp(DURATION2 - 1.2, DURATION2 - .05, t));
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); }
}

async function loadFonts() {
  const specs = [
    ['700 70px Amiri', 'يَأْتِي عَلَى النَّاسِ ﷺ'], ['400 40px Amiri', 'ﷺ abc'],
    ['500 56px "EB Garamond"', 'Glühende Kohle ā ʿ Ḏ'], ['600 42px "EB Garamond"', 'Komm schon'],
    ['italic 400 30px "EB Garamond"', 'Erinnerung'], ['600 22px Inter', 'JĀMIʿ'], ['700 54px Inter', 'PARTY'],
  ];
  for (const [f, txt] of specs) { try { await document.fonts.load(f, txt); } catch (e) { console.log('font', f, e); } }
  await document.fonts.ready;
}
window.render = render;
window.loadFonts = loadFonts;
window.DURATION = DURATION2;
window.FPS = FPS;
