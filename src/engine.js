'use strict';
// ------------------------------------------------------------
//  Grundlagen: Mathe, Zufall (deterministisch), Farben, Licht
// ------------------------------------------------------------
const W = 1080, H = 1920, FPS = 30;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const invlerp = (a, b, x) => clamp((x - a) / (b - a));
const smooth = t => t * t * (3 - 2 * t);
const E = {
  lin: t => t,
  inOut: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  out2: t => 1 - (1 - t) * (1 - t),
  in: t => t * t * t,
  sine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
const prog = (t, a, b, e = smooth) => e(invlerp(a, b, t));
// 0 -> 1 -> 0  (Ein-/Ausblenden zwischen a..b mit Rampenlänge r)
const window01 = (t, a, b, r = .4) => Math.min(invlerp(a, a + r, t), 1 - invlerp(b - r, b, t));

function hash(n) {
  n = (n | 0) ^ 0x9e3779b9;
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}
const rnd = (i, s = 0) => hash(i * 7919 + s * 104729 + 17);
function vnoise(x, s = 0) {
  const i = Math.floor(x), f = x - i;
  return lerp(rnd(i, s), rnd(i + 1, s), smooth(f));
}
function fbm(x, s = 0) {
  return vnoise(x, s) * .55 + vnoise(x * 2.13, s + 11) * .3 + vnoise(x * 4.7, s + 23) * .15;
}

// ---------------- Farben ----------------
const _rgbCache = {};
function hexToRgb(h) {
  if (_rgbCache[h]) return _rgbCache[h];
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map(c => c + c).join('');
  const v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  _rgbCache[h] = v;
  return v;
}
function rgba(h, a = 1) {
  const c = hexToRgb(h);
  return `rgba(${c[0]},${c[1]},${c[2]},${clamp(a)})`;
}
function mix(a, b, t, alpha = 1) {
  const A = hexToRgb(a), B = hexToRgb(b);
  t = clamp(t);
  return `rgba(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))},${alpha})`;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  t = clamp(t);
  const c = [0, 1, 2].map(i => Math.round(lerp(A[i], B[i], t)).toString(16).padStart(2, '0'));
  return '#' + c.join('');
}

// ---------------- Zeichen-Helfer ----------------
function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function fillSky(ctx, stops, y0 = 0, y1 = H) {
  ctx.fillStyle = vgrad(ctx, y0, y1, stops);
  ctx.fillRect(-200, -200, W + 400, H + 400);
}
function glow(ctx, x, y, r, col, a = 1, comp = 'lighter') {
  if (r <= 0 || a <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = comp;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(.25, rgba(col, a * .55));
  g.addColorStop(.6, rgba(col, a * .16));
  g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}
function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function capsule(ctx, x1, y1, x2, y2, w, col) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.strokeStyle = col;
  ctx.stroke();
}
function polyline(ctx, pts, w, col, join = 'round') {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = join;
  ctx.strokeStyle = col;
  ctx.stroke();
}

// Sterne (deterministisch, funkelnd)
function stars(ctx, t, n, seed, y0, y1, alpha = 1, x0 = -40, x1 = W + 40) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, rnd(i, seed));
    const y = lerp(y0, y1, Math.pow(rnd(i, seed + 1), 1.3));
    const big = rnd(i, seed + 2);
    const r = .9 + big * big * 2.6;
    const tw = .5 + .5 * Math.sin(t * (.8 + rnd(i, seed + 3) * 2.4) + i * 1.7);
    const a = alpha * (.35 + .65 * tw) * (.4 + .6 * big);
    circle(ctx, x, y, r, `rgba(255,247,228,${a})`);
    if (big > .93) {
      glow(ctx, x, y, r * 9, '#fff3d6', a * .35);
      ctx.strokeStyle = `rgba(255,247,228,${a * .5})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - r * 6, y); ctx.lineTo(x + r * 6, y);
      ctx.moveTo(x, y - r * 6); ctx.lineTo(x, y + r * 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Sichelmond
const _moonCv = document.createElement('canvas');
function crescent(ctx, x, y, r, col = '#F6EBCF', a = 1, cut = .42) {
  const s = Math.ceil(r * 2 + 8);
  _moonCv.width = s; _moonCv.height = s;
  const m = _moonCv.getContext('2d');
  m.clearRect(0, 0, s, s);
  circle(m, s / 2, s / 2, r, col);
  m.globalCompositeOperation = 'destination-out';
  circle(m, s / 2 + r * cut, s / 2 - r * cut * .55, r * .92, '#000');
  m.globalCompositeOperation = 'source-over';
  glow(ctx, x, y, r * 5, '#f3e3b8', .22 * a);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.drawImage(_moonCv, x - s / 2, y - s / 2);
  ctx.restore();
}

// Hügel-/Bergkette aus Rauschen
function ridge(ctx, baseY, amp, freq, seed, fill, x0 = -60, x1 = W + 60, step = 6) {
  ctx.beginPath();
  ctx.moveTo(x0, H + 400);
  for (let x = x0; x <= x1 + step; x += step) {
    ctx.lineTo(x, baseY - fbm(x * freq + seed * 13.1, seed) * amp);
  }
  ctx.lineTo(x1, H + 400);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
// Zackige Berge (flache Illustration): pts = [[x,y],...] Gipfel
function peaks(ctx, pts, baseY, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], baseY);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(pts[pts.length - 1][0], baseY);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Lichtstrahlen
function rays(ctx, x, y, n, len, spread, rot, col, a, w0 = .04) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const ang = rot + (i / (n - 1) - .5) * spread;
    const ww = w0 * (0.6 + rnd(i, 77) * .8);
    const g = ctx.createRadialGradient(x, y, 0, x, y, len);
    const aa = a * (.5 + .5 * rnd(i, 78));
    g.addColorStop(0, rgba(col, aa));
    g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang - ww) * len, y + Math.sin(ang - ww) * len);
    ctx.lineTo(x + Math.cos(ang + ww) * len, y + Math.sin(ang + ww) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Regen
function rain(ctx, t, n, seed, a = .35, slant = -.18, speed = 2200, len = 46) {
  ctx.save();
  ctx.strokeStyle = `rgba(190,210,255,${a})`;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const sp = speed * (.75 + rnd(i, seed) * .5);
    const x0 = rnd(i, seed + 1) * (W + 400) - 200;
    const ph = (t * sp / (H + 200) + rnd(i, seed + 2)) % 1;
    const y = ph * (H + 200) - 100;
    const x = x0 + slant * y;
    const l = len * (.6 + rnd(i, seed + 3) * .8);
    ctx.moveTo(x, y);
    ctx.lineTo(x + slant * l, y + l);
  }
  ctx.stroke();
  ctx.restore();
}

// Aufsteigende Funken / schwebende Lichtpartikel
function sparks(ctx, t, x, y, n, seed, o = {}) {
  const life = o.life || 1.6, rise = o.rise || 260, spread = o.spread || 60, size = o.size || 3.2;
  const col = o.col || '#FFB347', a = o.a == null ? 1 : o.a, drift = o.drift == null ? 30 : o.drift;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const off = rnd(i, seed);
    const ph = ((t / life) + off) % 1;
    const sx = x + (rnd(i, seed + 1) - .5) * spread;
    const px = sx + Math.sin(ph * 6 + i) * drift * ph + (o.wind || 0) * ph;
    const py = y - ph * rise * (.6 + rnd(i, seed + 2) * .8);
    const al = a * Math.sin(ph * Math.PI) * (.5 + .5 * rnd(i, seed + 3));
    const r = size * (1 - ph * .6) * (.6 + rnd(i, seed + 4) * .8);
    circle(ctx, px, py, r, rgba('#FFE9B0', al));
    glow(ctx, px, py, r * 5, col, al * .6, 'source-over');
  }
  ctx.restore();
}

// ---------------- Ebenen (für Lichtsetzung auf Figuren) ----------------
const _layers = [];
let _layerDepth = 0;
function getLayer() {
  if (!_layers[_layerDepth]) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    _layers[_layerDepth] = c;
  }
  return _layers[_layerDepth];
}
// zeichnet drawFn in eine eigene Ebene, legt dort Licht (source-atop) auf, und kopiert zurück
function litDraw(ctx, drawFn, lightFn, alpha = 1) {
  const L = getLayer();
  _layerDepth++;
  const lc = L.getContext('2d');
  lc.setTransform(1, 0, 0, 1, 0, 0);
  lc.globalCompositeOperation = 'source-over';
  lc.globalAlpha = 1;
  lc.clearRect(0, 0, W, H);
  lc.setTransform(ctx.getTransform());
  drawFn(lc);
  if (lightFn) {
    lc.save();
    lc.globalCompositeOperation = 'source-atop';
    lightFn(lc);
    lc.restore();
  }
  _layerDepth--;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(L, 0, 0);
  ctx.restore();
}
// Lichtquelle innerhalb lightFn
function lightRadial(lc, x, y, r, col, a) {
  const g = lc.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a));
  g.addColorStop(.5, rgba(col, a * .45));
  g.addColorStop(1, rgba(col, 0));
  lc.fillStyle = g;
  lc.fillRect(x - r, y - r, r * 2, r * 2);
}
function lightLinear(lc, x0, y0, x1, y1, col, a0, a1) {
  const g = lc.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, rgba(col, a0));
  g.addColorStop(1, rgba(col, a1));
  lc.fillStyle = g;
  lc.fillRect(-3000, -3000, 6000, 6000);
}

// ---------------- Film-Look ----------------
const _grain = document.createElement('canvas');
_grain.width = 512; _grain.height = 512;
(function () {
  const g = _grain.getContext('2d');
  const im = g.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) {
    const v = Math.floor(rnd(i, 991) * 255);
    im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
})();
function filmLook(ctx, frame, vign = .55) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Vignette
  const g = ctx.createRadialGradient(W / 2, H * .52, H * .28, W / 2, H * .52, H * .78);
  g.addColorStop(0, 'rgba(5,6,18,0)');
  g.addColorStop(1, `rgba(5,6,18,${vign})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Körnung gegen Banding
  ctx.globalAlpha = .045;
  ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor(rnd(frame, 5) * 512), oy = Math.floor(rnd(frame, 6) * 512);
  ctx.translate(-ox, -oy);
  for (let x = 0; x < W + 512; x += 512) for (let y = 0; y < H + 512; y += 512) ctx.drawImage(_grain, x, y);
  ctx.restore();
}
