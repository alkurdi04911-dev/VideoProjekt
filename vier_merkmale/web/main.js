'use strict';
// ------------------------------------------------------------
//  Komposition: Szenen + Überblendungen + Texte + Film-Look
//  Alle Szenen zeichnen mit der echten Zeit t (Sekunden in build/vm_stimme.wav).
// ------------------------------------------------------------
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const BUF = document.createElement('canvas');
BUF.width = W; BUF.height = H;
const bctx = BUF.getContext('2d');
const TR = .6;

function drawScene(c, sc, t) {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.filter = 'none';
  sc.f(c, t, sc);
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
  if (i > 0 && t < S[i].a + TR / 2) i -= 1;
  drawScene(ctx, S[i], t);
  const nxt = S[i + 1];
  if (nxt && t > S[i].b - TR / 2) {
    const k = smooth(invlerp(S[i].b - TR / 2, S[i].b + TR / 2, t));
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, W, H);
    drawScene(bctx, nxt, t);
    ctx.save();
    ctx.globalAlpha = k;
    zoomAt(ctx, W / 2, H / 2, lerp(1.03, 1, k));
    ctx.drawImage(BUF, 0, 0);
    ctx.restore();
  }
  drawCaptions(ctx, t);
  const card = drawEndCard(ctx, t);
  filmLook(ctx, Math.round(t * FPS));
  drawWatermark(ctx, 1 - card);
  const fade = 1 - invlerp(0, .8, t);
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); }
}

// Abspann: das Logo „Riya Rast“ erscheint groß in der Mitte und bleibt bis zum letzten Bild.
// Erst zeichnen sich die beiden Wege, dann leuchtet das Licht auf, dann kommt der Schriftzug.
function drawEndCard(ctx, t) {
  const t0 = K.ende + .8;
  if (t < t0) return 0;
  const dim = at(t, t0, 1.0, E.inOut);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(5,6,13,${.92 * dim})`;
  ctx.fillRect(0, 0, W, H);
  glow(ctx, W / 2, 940, 560, '#FFB45A', .09 * dim);
  const s = 3.4 * lerp(.95, 1, at(t, t0 + .25, 2.4, E.out));
  drawLogo(ctx, W / 2 - logoBreite(ctx) * s / 2, 960 + 8 * s, s, at(t, t0 + .25, .5), {
    weg: prog(t, t0 + .3, t0 + 1.25, E.inOut),
    licht: at(t, t0 + 1.1, .7),
    text: at(t, t0 + 1.3, .9),
    schattenS: s,
  });
  ctx.restore();
  return dim;
}

async function loadFonts() {
  const specs = [
    ['700 70px Amiri', 'أَرْبَعٌ مَنْ كُنَّ فِيهِ ﷺ'], ['400 40px Amiri', 'ﷺ abc'],
    ['500 56px "EB Garamond"', 'Vier Merkmale ā ʿ Ḏ ḥ'], ['600 42px "EB Garamond"', 'Bin schon unterwegs'],
    ['italic 400 30px "EB Garamond"', 'Erinnerung'], ['600 22px Inter', 'ṢAḤĪḤ MUSLIM'], ['700 54px Inter', 'SAMSTAG'],
  ];
  for (const [f, txt] of specs) { try { await document.fonts.load(f, txt); } catch (e) { console.log('font', f, e); } }
  await document.fonts.ready;
}
window.render = render;
window.loadFonts = loadFonts;
window.DURATION = VM_DURATION;
window.FPS = FPS;
