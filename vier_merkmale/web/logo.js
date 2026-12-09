'use strict';
// ------------------------------------------------------------
//  Logo „Riya Rast“ (Kurmancî: der richtige Weg): zwei Wege laufen zu einem Licht zusammen,
//  daneben der Schriftzug. Wasserzeichen oben links (s = 1) und groß im Abspann.
//  Braucht glow, circle, rgba aus src/engine.js.
// ------------------------------------------------------------
const LOGO_FONT = "'Inter', 'DejaVu Sans', sans-serif";

// Breite des Logos in Logo-Einheiten (bei s = 1)
function logoBreite(ctx) {
  ctx.save();
  ctx.font = `600 30px ${LOGO_FONT}`;
  ctx.letterSpacing = '2px';
  const w = 46 + ctx.measureText('Riya Rast').width;
  ctx.restore();
  return w;
}

// (x, y): Bezugspunkt (Grundlinie des Schriftzugs liegt bei y + 8), s: Größe, alpha: Deckkraft.
// o.weg: wie weit die Wege gezeichnet sind, o.licht: Leuchtpunkt, o.text: Schriftzug (je 0 … 1)
function drawLogo(ctx, x, y, s, alpha, o = {}) {
  const weg = o.weg == null ? 1 : o.weg, licht = o.licht == null ? 1 : o.licht, text = o.text == null ? 1 : o.text;
  if (alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.globalAlpha = alpha;
  if (weg > 0) {
    const L = 48;
    ctx.strokeStyle = 'rgba(246,239,221,.9)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    if (weg < 1) ctx.setLineDash([L * weg, L]);
    ctx.beginPath();
    ctx.moveTo(4, 12); ctx.bezierCurveTo(22, 2, 4, -10, 18, -22);
    ctx.moveTo(22, 12); ctx.bezierCurveTo(34, 2, 16, -10, 22, -22);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (licht > 0) {
    glow(ctx, 20, -27, 16, '#FFB45A', .6 * licht);
    circle(ctx, 20, -27, 4.2 * (.5 + .5 * licht), rgba('#FFE3A8', licht));
  }
  if (text > 0) {
    ctx.globalAlpha = alpha * text;
    ctx.font = `600 30px ${LOGO_FONT}`;
    ctx.letterSpacing = '2px';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    if (o.schatten !== false) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8 * (o.schattenS || 1); }
    ctx.fillStyle = '#F6EFDD';
    ctx.fillText('Riya Rast', 46, 8);
  }
  ctx.restore();
}
