'use strict';
// ------------------------------------------------------------
//  Szenen „Vier Merkmale“. Jede Szene zeichnet mit der echten Zeit t;
//  Zeitpunkte kommen aus K (zeiten.js, aus den Wort-Zeitstempeln des Sprechers).
//  Leitmotiv: ein Spiegel. Bei jedem Merkmal ein Riss, das Spiegelbild wird trüber;
//  bei der Reue füllen sich die Risse mit Gold, der Spiegel wird wieder blank.
// ------------------------------------------------------------
function zoomAt(c, px, py, s) { c.translate(px, py); c.scale(s, s); c.translate(-px, -py); }
const _cache = {};
function cached(key, w, h, fn) {
  if (_cache[key]) return _cache[key];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d'));
  _cache[key] = c;
  return c;
}
const at = (t, a, d = .6, e = E.out) => e(invlerp(a, a + d, t));       // 0→1 ab Zeitpunkt a

// ---------- Sprechblase (Chat) ----------
function bubble(c, x, y, text, a, o = {}) {
  if (a <= 0) return;
  const s = (o.s || 1) * lerp(.85, 1, E.outBack(clamp(a)));
  c.save();
  c.globalAlpha = clamp(a);
  c.translate(x, y);
  c.scale(s, s);
  c.font = `600 ${o.size || 42}px ${FONT_DE}`;
  const w = c.measureText(text).width + 64, h = (o.size || 42) * 2;
  const right = o.side === 'right';
  c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 22;
  rrect(c, -w / 2, -h / 2, w, h, 30);
  c.fillStyle = o.bg || '#F6EFDD';
  c.fill();
  c.beginPath();
  const tx = right ? w / 2 - 34 : -w / 2 + 34;
  c.moveTo(tx - 14, h / 2 - 6); c.lineTo(tx + (right ? 22 : -22), h / 2 + 22); c.lineTo(tx + 14, h / 2 - 6);
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = o.fg || '#2A2236';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 0, 2);
  if (o.name) {
    c.font = `700 22px ${FONT_UI}`; c.fillStyle = o.nameCol || '#6C5B8E';
    c.textAlign = right ? 'right' : 'left';
    c.fillText(o.name, right ? w / 2 - 20 : -w / 2 + 20, -h / 2 - 18);
  }
  c.restore();
}
function typingDots(c, x, y, t, a, bg = '#D7F5D0') {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  rrect(c, x - 62, y - 34, 124, 68, 30); c.fillStyle = bg; c.fill();
  for (let i = 0; i < 3; i++) circle(c, x - 28 + i * 28, y + Math.sin(t * 8 - i) * 5, 8, '#4E7A55');
  c.restore();
}

// ============================================================
//  Zimmer mit Spiegel (Leitmotiv)
// ============================================================
const MIR = { cx: 700, top: 820, w: 420, h: 860, fr: 28 };
const MAN = { x: 360, y: 1890, s: 1.22 };          // der junge Mann vor dem Spiegel (Rückenansicht)
const REF = { x: 640, y: 1676, s: .8 };            // sein Spiegelbild
const DOOR = { x: 70, y: 1000, w: 230, h: 580 };
const FLOOR_Y = 1580;

function mirrorPath(c, inset = 0) {
  const x0 = MIR.cx - MIR.w / 2 + inset, x1 = MIR.cx + MIR.w / 2 - inset;
  const r = (x1 - x0) / 2, y0 = MIR.top + inset, y1 = MIR.top + MIR.h - inset;
  c.moveTo(x0, y1);
  c.lineTo(x0, y0 + r);
  c.arc(MIR.cx, y0 + r, r, Math.PI, 0);
  c.lineTo(x1, y1);
  c.closePath();
}

// Raum: Wand, Boden, Tür (o.door 0..1 = geöffnet), Wandlampe, Licht (o.morning 0..1)
function room(c, t, o = {}) {
  const m = o.morning || 0, door = o.door || 0;
  fillSky(c, [[0, mixHex('#0C1028', '#3A3550', m)], [.55, mixHex('#161C3A', '#5A4E62', m)], [1, mixHex('#1E2444', '#6E5E66', m)]], 0, FLOOR_Y);
  // dezentes Wandmuster (achtzackige Sterne)
  c.save();
  c.globalAlpha = .05 + .03 * m;
  c.strokeStyle = '#E9D9B6'; c.lineWidth = 1.4;
  for (let y = 960; y < FLOOR_Y - 40; y += 120) for (let x = (y / 120) % 2 ? 420 : 360; x < W; x += 120) {
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const ang = k * Math.PI / 8, r = k % 2 ? 13 : 26;
      c.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
    }
    c.closePath(); c.stroke();
  }
  c.restore();
  // Fußleiste + Boden (Dielen)
  c.fillStyle = mixHex('#0E1124', '#4A3A36', m); c.fillRect(-50, FLOOR_Y - 14, W + 100, 16);
  c.fillStyle = vgrad(c, FLOOR_Y, H, [[0, mixHex('#2A2030', '#6A4E3E', m)], [1, mixHex('#120E18', '#3A2A24', m)]]);
  c.fillRect(-50, FLOOR_Y, W + 100, H - FLOOR_Y + 50);
  c.strokeStyle = rgba('#000000', .25); c.lineWidth = 2;
  c.beginPath();
  for (let i = 1; i < 9; i++) { const y = FLOOR_Y + Math.pow(i / 9, 1.6) * (H - FLOOR_Y + 40); c.moveTo(-50, y); c.lineTo(W + 50, y); }
  for (let i = -6; i <= 6; i++) { c.moveTo(540 + i * 60, FLOOR_Y); c.lineTo(540 + i * 230, H + 40); }
  c.stroke();
  // Tür (links): Rahmen, Türblatt (öffnet sich nach innen), Licht dahinter
  const { x, y, w, h } = DOOR;
  c.fillStyle = mixHex('#08091A', '#2A2230', m); c.fillRect(x - 16, y - 16, w + 32, h + 16);
  if (door > 0) {
    const lg = c.createLinearGradient(x, y, x + w, y + h);
    lg.addColorStop(0, '#FFF1C8'); lg.addColorStop(1, '#FFC978');
    c.fillStyle = lg; c.globalAlpha = clamp(door * 1.4); c.fillRect(x, y, w, h); c.globalAlpha = 1;
  } else { c.fillStyle = '#05060F'; c.fillRect(x, y, w, h); }
  const ow = w * (1 - .82 * door);              // Türblatt dreht sich zur Wand
  const leaf = c.createLinearGradient(x, 0, x + ow, 0);
  leaf.addColorStop(0, mixHex('#3B2A22', '#6B4A34', m)); leaf.addColorStop(1, mixHex('#2A1D17', '#553A2A', m));
  c.fillStyle = leaf;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + ow, y + door * 26); c.lineTo(x + ow, y + h - door * 26); c.lineTo(x, y + h); c.closePath(); c.fill();
  if (ow > 40) {
    c.strokeStyle = rgba('#000000', .3); c.lineWidth = 3;
    rrect(c, x + ow * .14, y + 50, ow * .72, h * .36, 6); c.stroke();
    rrect(c, x + ow * .14, y + h * .5, ow * .72, h * .4, 6); c.stroke();
    circle(c, x + ow * .86, y + h * .52, 9, '#C9A55A');
  }
  if (door > 0) {
    // Lichtkegel auf dem Boden und in den Raum
    c.save();
    c.globalCompositeOperation = 'lighter';
    const a = .55 * door;
    const g = c.createLinearGradient(x + w / 2, y + h, 700, H);
    g.addColorStop(0, rgba('#FFD99A', a)); g.addColorStop(1, rgba('#FFD99A', 0));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(1000, H + 40); c.lineTo(260, H + 40); c.closePath(); c.fill();
    c.restore();
    glow(c, x + w / 2, y + h / 2, 520, '#FFD38A', .4 * door);
  }
  // Wandlampe zwischen Tür und Spiegel
  const lx = 400, ly = 930, la = o.lamp == null ? 1 : o.lamp;
  c.fillStyle = '#2A2230'; c.fillRect(lx - 4, ly - 40, 8, 30);
  c.beginPath(); c.moveTo(lx - 26, ly - 10); c.lineTo(lx + 26, ly - 10); c.lineTo(lx + 18, ly + 26); c.lineTo(lx - 18, ly + 26); c.closePath();
  c.fillStyle = mixHex('#5A4632', '#F7D9A0', la * .8); c.fill();
  glow(c, lx, ly + 10, 260, '#FFC27A', .32 * la);
  glow(c, lx, ly + 10, 60, '#FFE6B0', .5 * la);
}

// ---------- Risse: vorberechnet, deterministisch ----------
const CRACK_AT = [[575, 1040], [850, 1250], [585, 1500], [705, 1190]];
const CRACKS = CRACK_AT.map(([cx, cy], i) => {
  const rays = [];
  const n = 7 + Math.floor(rnd(i, 401) * 3);
  for (let r = 0; r < n; r++) {
    let ang = (r / n) * TAU + rnd(r, 410 + i) * .55;
    const len = 110 + rnd(r, 420 + i) * 210;
    const pts = [[cx, cy, 0]];
    let x = cx, y = cy, d = 0, k = 0;
    while (d < len) {
      const s = 16 + rnd(k, 430 + i * 17 + r) * 30;
      ang += (rnd(k, 440 + i * 17 + r) - .5) * .75;
      x += Math.cos(ang) * s; y += Math.sin(ang) * s; d += s; k++;
      pts.push([x, y, d]);
    }
    rays.push(pts);
  }
  // Ringe um den Einschlag
  const rings = [30, 58].map(rr => rays.map(p => {
    for (let k = 1; k < p.length; k++) if (p[k][2] >= rr) {
      const u = (rr - p[k - 1][2]) / (p[k][2] - p[k - 1][2]);
      return [lerp(p[k - 1][0], p[k][0], u), lerp(p[k - 1][1], p[k][1], u)];
    }
    return p[p.length - 1];
  }));
  return { cx, cy, rays, rings };
});
function crackPath(c, cr, p) {
  c.beginPath();
  for (const pts of cr.rays) {
    const lim = pts[pts.length - 1][2] * p;
    c.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) {
      if (pts[k][2] <= lim) { c.lineTo(pts[k][0], pts[k][1]); continue; }
      const u = (lim - pts[k - 1][2]) / (pts[k][2] - pts[k - 1][2]);
      c.lineTo(lerp(pts[k - 1][0], pts[k][0], u), lerp(pts[k - 1][1], pts[k][1], u));
      break;
    }
  }
  cr.rings.forEach((ring, ri) => {
    if (p < .35 + ri * .2) return;
    ring.forEach((q, k) => { if (k % 2 === ri % 2) { const q2 = ring[(k + 1) % ring.length]; c.moveTo(q[0], q[1]); c.lineTo(q2[0], q2[1]); } });
  });
}

const _glass = document.createElement('canvas');
_glass.width = W; _glass.height = H;
// o: reflect(c) zeichnet das Spiegelbild (Szenenkoordinaten, wird gespiegelt), blur, haze, dim,
//    cracks[4] (0..1 Fortschritt), flash[4], gold (0..1), heal (0..1), shine (0..1 Position), warm (0..1)
function drawMirror(c, t, o = {}) {
  const bx = MIR.cx - MIR.w / 2 - 4, by = MIR.top - 4, bw = MIR.w + 8, bh = MIR.h + 8;
  // Ständer
  c.fillStyle = '#2B1B12';
  c.save();
  c.lineCap = 'round';
  polyline(c, [[MIR.cx - MIR.w / 2 + 30, MIR.top + MIR.h], [MIR.cx - MIR.w / 2 - 10, MIR.top + MIR.h + 90]], 18, '#2B1B12');
  polyline(c, [[MIR.cx + MIR.w / 2 - 30, MIR.top + MIR.h], [MIR.cx + MIR.w / 2 + 10, MIR.top + MIR.h + 90]], 18, '#2B1B12');
  c.restore();
  ellipse(c, MIR.cx, MIR.top + MIR.h + 96, 270, 16, 'rgba(0,0,0,.35)');
  // Spiegelbild in eigene Ebene (für Unschärfe)
  const g = _glass.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(bx, by, bw, bh);
  g.save();
  g.beginPath(); mirrorPath(g, 0); g.clip();
  const warm = o.warm || 0;
  g.fillStyle = vgrad(g, MIR.top, MIR.top + MIR.h, [[0, mixHex('#141A36', '#6A5A6E', warm)], [.7, mixHex('#1C2140', '#7A6458', warm)], [1, mixHex('#231E30', '#6A4E40', warm)]]);
  g.fillRect(bx, by, bw, bh);
  glow(g, MIR.cx + 140, MIR.top + 150, 200, '#FFC27A', .18 + .2 * warm);         // gespiegelte Lampe
  g.fillStyle = rgba('#000000', .18); g.fillRect(bx, REF.y - 70, bw, 200);              // gespiegelter Boden
  if (o.reflect) { g.save(); o.reflect(g); g.restore(); }
  if (o.dim) { g.fillStyle = rgba('#05060E', .62 * o.dim); g.fillRect(bx, by, bw, bh); }
  g.restore();
  c.save();
  const blur = o.blur || 0;
  if (blur > .2) c.filter = `blur(${blur.toFixed(1)}px)`;
  c.drawImage(_glass, bx, by, bw, bh, bx, by, bw, bh);
  c.restore();
  c.save();
  c.beginPath(); mirrorPath(c, 0); c.clip();
  // Glasschimmer + Trübung
  const sh = c.createLinearGradient(MIR.cx - MIR.w / 2, MIR.top, MIR.cx + MIR.w / 2, MIR.top + MIR.h);
  sh.addColorStop(0, 'rgba(255,255,255,.07)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,.04)');
  c.fillStyle = sh; c.fillRect(bx, by, bw, bh);
  const hz = o.haze || 0;
  if (hz > 0) {
    c.fillStyle = rgba('#8C93B0', .42 * hz); c.fillRect(bx, by, bw, bh);
    for (let i = 0; i < 7; i++) {
      const fx = bx + bw * fbm(t * .05 + i * 3.1, 61 + i), fy = by + bh * (.1 + .8 * rnd(i, 62));
      glow(c, fx, fy, 160 + 60 * rnd(i, 63), '#A9B0C8', .16 * hz, 'source-over');
    }
  }
  // Risse
  const heal = o.heal || 0, gold = o.gold || 0;
  (o.cracks || []).forEach((p, i) => {
    if (p <= 0) return;
    const cr = CRACKS[i], fl = (o.flash || [])[i] || 0;
    const a = 1 - heal;
    if (a <= 0) return;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    crackPath(c, cr, E.out(clamp(p)));
    c.strokeStyle = rgba('#07070F', .8 * a); c.lineWidth = 3; c.stroke();
    c.translate(1.2, -1.2);
    c.strokeStyle = rgba('#E8ECFF', (.42 + .4 * fl) * a); c.lineWidth = 1.2; c.stroke();
    if (gold > 0) {
      c.shadowColor = rgba('#FFC85A', .9); c.shadowBlur = 16;
      c.strokeStyle = rgba('#FFD98A', gold * a); c.lineWidth = 3.4; c.stroke();
    }
    c.restore();
    if (gold > 0) glow(c, cr.cx, cr.cy, 120, '#FFC85A', .35 * gold * a);
    if (fl > 0) glow(c, cr.cx, cr.cy, 140, '#DDE6FF', .35 * fl);
    if (p < 1) glow(c, cr.cx, cr.cy, 90 * (1 - p), '#FFFFFF', .8 * (1 - p));
  });
  // Glanz, der über das Glas fährt („blank poliert“)
  if (o.shine > 0 && o.shine < 1) {
    const sx = lerp(bx - 300, bx + bw + 300, o.shine);
    c.save();
    c.globalCompositeOperation = 'lighter';
    const sg = c.createLinearGradient(sx - 120, 0, sx + 120, 0);
    sg.addColorStop(0, 'rgba(255,246,220,0)'); sg.addColorStop(.5, 'rgba(255,246,220,.5)'); sg.addColorStop(1, 'rgba(255,246,220,0)');
    c.translate(sx, MIR.top + MIR.h / 2); c.rotate(.35); c.translate(-sx, -(MIR.top + MIR.h / 2));
    c.fillStyle = sg; c.fillRect(sx - 120, by - 400, 240, bh + 800);
    c.restore();
  }
  if (o.bright) { c.fillStyle = rgba('#FFF4D6', .16 * o.bright); c.fillRect(bx, by, bw, bh); }
  c.restore();
  // Rahmen (Nussholz mit goldener Innenkante) – als Ring um das Glas
  c.save();
  c.beginPath();
  mirrorPath(c, -MIR.fr);
  mirrorPath(c, 0);
  const fg = c.createLinearGradient(MIR.cx - MIR.w / 2 - MIR.fr, 0, MIR.cx + MIR.w / 2 + MIR.fr, 0);
  fg.addColorStop(0, '#3D2717'); fg.addColorStop(.5, '#5C3B22'); fg.addColorStop(1, '#2E1D11');
  c.fillStyle = fg;
  c.fill('evenodd');
  c.beginPath(); mirrorPath(c, -6);
  c.strokeStyle = rgba('#D9B45A', .85); c.lineWidth = 3; c.stroke();
  c.beginPath(); mirrorPath(c, -MIR.fr + 3);
  c.strokeStyle = rgba('#000000', .4); c.lineWidth = 2; c.stroke();
  // Krone: achtzackiger Stern
  const sx = MIR.cx, sy = MIR.top - MIR.fr - 8;
  c.beginPath();
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, r = k % 2 ? 9 : 19; c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = '#D9B45A'; c.fill();
  c.restore();
}

// Der junge Mann vor dem Spiegel (Rückenansicht) und sein Spiegelbild (vorne)
function manBack(c, t, o = {}) {
  return drawBro(c, o.x || MAN.x, o.y || MAN.y, o.s || MAN.s, {
    t, back: true, breath: true, kneel: o.kneel || 0, armL: o.armL || 'down', armR: o.armR || 'down',
    headTilt: o.headTilt || 0, walk: o.walk, coolCol: o.coolCol || '#1a2050', coolA: o.coolA == null ? .3 : o.coolA,
    light: o.light, handL: o.handL, handR: o.handR,
  });
}
function reflection(o = {}) {
  return g => {
    g.translate(2 * REF.x, 0); g.scale(-1, 1);
    drawBro(g, REF.x + (o.dx || 0), REF.y, REF.s, {
      t: window.RT || 0, back: !!o.back, breath: true, kneel: o.kneel || 0,
      armL: o.armL || 'down', armR: o.armR || 'down', handL: o.handL, handR: o.handR, headTilt: o.headTilt || 0,
      coolCol: '#141a48', coolA: o.coolA == null ? .35 : o.coolA, walk: o.walk,
      light: o.light,
    });
  };
}
// Anzahl der Risse und ihr Fortschritt zur Zeit t
function crackState(t) {
  return [K.crack1, K.crack2, K.crack3, K.crack4].map(k => at(t, k + .05, .55));
}

// ============================================================
//  Medaillons der vier Merkmale (Hadith-Szene und Schluss)
// ============================================================
function medallion(c, x, y, r, i, a, pos = 0, t = 0) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = clamp(a);
  glow(c, x, y, r * 2.2, pos ? '#FFD27A' : '#FFB45A', (.18 + .25 * pos) * a);
  circle(c, x, y, r, rgba('#0C0E22', .72));
  c.lineWidth = 3; c.strokeStyle = COL_GOLD;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.lineWidth = 1.4; c.strokeStyle = rgba(COL_GOLD, .4);
  c.beginPath(); c.arc(x, y, r - 9, 0, TAU); c.stroke();
  c.translate(x, y);
  c.strokeStyle = pos ? '#FFE3A0' : COL_GOLD; c.fillStyle = c.strokeStyle;
  c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
  const s = r / 80;
  c.scale(s, s);
  if (i === 0) {                         // Sprechblase
    rrect(c, -40, -32, 80, 54, 16); c.stroke();
    c.beginPath(); c.moveTo(-16, 22); c.lineTo(-26, 40); c.lineTo(2, 22); c.stroke();
    if (!pos) { c.beginPath(); c.moveTo(-14, -30); c.lineTo(-2, -12); c.lineTo(-12, 0); c.lineTo(2, 20); c.stroke(); }
  } else if (i === 1) {                  // zwei verbundene Ringe (Bund)
    c.beginPath(); c.arc(-16, 0, 26, 0, TAU); c.stroke();
    c.beginPath();
    if (pos) c.arc(16, 0, 26, 0, TAU);
    else { c.arc(20, 4, 26, .5, TAU - .25); }
    c.stroke();
  } else if (i === 2) {                  // Kalender (Versprechen)
    rrect(c, -34, -28, 68, 60, 8); c.stroke();
    c.beginPath(); c.moveTo(-34, -12); c.lineTo(34, -12); c.moveTo(-18, -36); c.lineTo(-18, -22); c.moveTo(18, -36); c.lineTo(18, -22); c.stroke();
    c.beginPath();
    if (pos) { c.moveTo(-14, 10); c.lineTo(-4, 20); c.lineTo(16, -2); }
    else { c.moveTo(-12, -2); c.lineTo(12, 22); c.moveTo(12, -2); c.lineTo(-12, 22); }
    c.stroke();
  } else {                               // Streit: Blitz / ruhiges Herz
    if (pos) {
      c.beginPath();
      c.moveTo(0, 30); c.bezierCurveTo(-52, -2, -26, -44, 0, -16); c.bezierCurveTo(26, -44, 52, -2, 0, 30); c.stroke();
    } else {
      c.beginPath(); c.moveTo(8, -38); c.lineTo(-14, 4); c.lineTo(4, 4); c.lineTo(-8, 38); c.lineTo(18, -6); c.lineTo(0, -6); c.closePath(); c.stroke();
    }
  }
  c.restore();
}

// ============================================================
//  Kind (kleiner Bruder), sitzend oder stehend
// ============================================================
function ball(c, x, y, r, rot = 0) {
  circle(c, x, y, r, '#F4F1EA');
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = '#2A2A33';
  c.beginPath();
  for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r * .34, Math.sin(a) * r * .34); }
  c.closePath(); c.fill();
  for (let k = 0; k < 5; k++) {
    const a = k * TAU / 5 + Math.PI / 2;
    c.beginPath(); c.arc(Math.cos(a) * r * .86, Math.sin(a) * r * .86, r * .22, 0, TAU); c.fill();
  }
  c.restore();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  circle(c, x + r * .35, y + r * .35, r, 'rgba(0,0,0,.12)');
  c.restore();
}
function drawKidSitting(c, x, y, s, o = {}) {
  const down = o.down || 0, shirt = o.shirt || '#C8463C';
  c.save(); c.translate(x, y); c.scale(s, s);
  ellipse(c, 0, 92, 70, 10, 'rgba(0,0,0,.3)');
  // Beine (Unterschenkel hängen die Stufe hinab)
  polyline(c, [[-22, 6], [-26, 86]], 26, '#2E3A56');
  polyline(c, [[22, 6], [26, 86]], 26, '#2A3550');
  ellipse(c, -28, 90, 18, 8, '#F0F0F0'); ellipse(c, 28, 90, 18, 8, '#E8E8E8');
  ellipse(c, 0, 6, 46, 16, '#33405E');                                     // Schoß
  // Oberkörper
  c.beginPath(); c.moveTo(-40, 4); c.lineTo(-34, -100 + down * 8); c.quadraticCurveTo(0, -116 + down * 8, 34, -100 + down * 8); c.lineTo(40, 4); c.closePath();
  c.fillStyle = shirt; c.fill();
  // Kopf
  const hy = -140 + down * 20, hx = down * 4;
  c.fillStyle = PAL.skin; c.fillRect(-9, -112 + down * 8, 18, 14);
  circle(c, hx, hy, 32, PAL.skin);
  c.beginPath(); c.ellipse(hx, hy - 6 + down * 4, 34, 26 + down * 6, 0, Math.PI, TAU); c.closePath(); c.fillStyle = '#2A1F1A'; c.fill();
  // Arme um den Ball
  ball(c, 0, -22, 30, .4);
  polyline(c, [[-36, -92 + down * 8], [-44, -40], [-22, -12]], 18, shirt);
  polyline(c, [[36, -92 + down * 8], [44, -40], [22, -12]], 18, shirt);
  circle(c, -20, -12, 9, PAL.skin); circle(c, 20, -12, 9, PAL.skin);
  c.restore();
}

// ============================================================
//  1  Einstieg: Nacht, er tritt vor den Spiegel
// ============================================================
function scIntro(c, t) {
  const walkIn = prog(t, .2, 3.6, E.inOut);
  const z = lerp(1, 1.07, prog(t, K.undwir - .6, K.titel_p, E.sine));
  c.save();
  zoomAt(c, 640, 1250, z);
  room(c, t, {});
  const near = walkIn;
  drawMirror(c, t, {
    blur: 2.6, haze: .32,
    reflect: near > .05 ? reflection({ walk: walkIn < 1 ? t * 7 : null, dx: lerp(400, 0, near) }) : null,
  });
  manBack(c, t, { x: lerp(-120, MAN.x, walkIn), walk: walkIn < 1 ? t * 7 : null });
  c.restore();
}

// ============================================================
//  2  Titel: VIER MERKMALE, vier Lichtpunkte
// ============================================================
function scTitle(c, t) {
  fillSky(c, [[0, '#070918'], [.6, '#111632'], [1, '#0A0C1C']]);
  stars(c, t, 70, 7, 0, H, .55);
  glow(c, 540, 930, 620, '#FFB45A', .12);
  const k = at(t, K.titel - .1, 1.0);
  c.save();
  c.globalAlpha = k;
  c.font = `600 104px ${FONT_DE}`;
  c.letterSpacing = '12px';
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.shadowColor = 'rgba(255,170,70,.5)'; c.shadowBlur = 30;
  c.fillStyle = COL_TEXT;
  c.fillText('VIER MERKMALE', 546, 900 + (1 - k) * 20);
  c.restore();
  for (let i = 0; i < 4; i++) {
    const a = at(t, K.titel + .35 + i * .32, .5);
    const x = 540 + (i - 1.5) * 90, y = 990;
    glow(c, x, y, 70, '#FFB45A', .5 * a);
    circle(c, x, y, 9 * a, '#FFE6B0');
  }
  const e = at(t, K.erinnerung - .1, .9);
  c.save();
  c.globalAlpha = e;
  c.font = `italic 400 54px ${FONT_DE}`;
  c.textAlign = 'center';
  c.fillStyle = COL_LABEL;
  c.fillText('eine Erinnerung für das Herz', 540, 1110 + (1 - e) * 12);
  c.restore();
}

// ============================================================
//  3  Der Hadith: Medaillons der vier Merkmale
// ============================================================
function archLines(c, t, a) {
  c.save();
  c.globalAlpha = a;
  c.strokeStyle = rgba('#D9B45A', .25); c.lineWidth = 2;
  for (let k = 0; k < 2; k++) {
    const w = 760 - k * 60, x0 = 540 - w / 2, top = 960 + k * 40, bot = 1820;
    c.beginPath();
    c.moveTo(x0, bot); c.lineTo(x0, top + 300);
    c.quadraticCurveTo(x0, top + 40, 540, top);
    c.quadraticCurveTo(x0 + w, top + 40, x0 + w, top + 300);
    c.lineTo(x0 + w, bot);
    c.stroke();
  }
  c.restore();
}
function scHadith(c, t) {
  fillSky(c, [[0, '#080A1C'], [.55, '#141A38'], [1, '#0C0E20']]);
  stars(c, t, 50, 13, 0, 1100, .35);
  archLines(c, t, .9);
  glow(c, 540, 1500, 560, '#FFB45A', .1);
  // schwebende Lichtstäubchen
  for (let i = 0; i < 26; i++) {
    const ph = (t * .03 + rnd(i, 71)) % 1;
    const x = 200 + rnd(i, 72) * 680 + Math.sin(t * .4 + i) * 20, y = 1800 - ph * 900;
    circle(c, x, y, 1.6 + rnd(i, 73) * 2, rgba('#FFE3A8', .5 * Math.sin(ph * Math.PI)));
  }
  const ms = [K.m1, K.m2, K.m3, K.m4];
  for (let i = 0; i < 4; i++) {
    const x = 540 + (i - 1.5) * 230, y = 1430;
    const lit = at(t, ms[i] - .1, .6);
    medallion(c, x, y + (1 - lit) * 10, 86, i, .25 + .75 * lit, 0, t);
    if (t > ms[i] && t < ms[i] + 1.2) glow(c, x, y, 200, '#FFB45A', .35 * (1 - invlerp(ms[i], ms[i] + 1.2, t)));
  }
}

// ============================================================
//  4  Die Überlieferung von Sufyān – er wendet sich dem Spiegel zu
// ============================================================
function turnDraw(c, t, t0, front, back) {
  // dreht sich um: wird in der Mitte schmaler, Vorder- und Rückseite blenden ineinander
  const u = invlerp(t0, t0 + .7, t);
  const k = smooth(u);
  const sx = 1 - .42 * Math.sin(u * Math.PI);
  c.save();
  c.translate(MAN.x, 0); c.scale(sx, 1); c.translate(-MAN.x, 0);
  if (k > 0) litDraw(c, back, null, clamp(k * 2));
  if (k < .75) litDraw(c, front, null, clamp(1.5 - 2 * k));
  c.restore();
  return u;
}
function scSufyan(c, t) {
  const tt = K.hinschauen - .2;
  const z = lerp(1, 1.12, prog(t, K.uns - .4, K.erstens_p, E.sine));
  c.save();
  zoomAt(c, REF.x, 1300, z);
  room(c, t, {});
  const turned = t > tt + .35;
  drawMirror(c, t, { blur: 2.2, haze: .3, reflect: reflection({ back: !turned, headTilt: turned ? 0 : .04 }) });
  turnDraw(c, t, tt,
    g => drawBro(g, MAN.x, MAN.y, MAN.s, { t, breath: true, headTilt: .05, headTurn: -.3, coolCol: '#1a2050', coolA: .3 }),
    g => manBack(g, t, {}));
  c.restore();
}

// ============================================================
//  Karten der Merkmale: Spiegel bekommt einen Riss
// ============================================================
function mirrorScene(c, t, o) {
  const cs = crackState(t);
  const n = cs.reduce((a, b) => a + b, 0);
  c.save();
  if (o.shake) { const sh = o.shake; c.translate(Math.sin(t * 90) * 6 * sh, Math.cos(t * 77) * 4 * sh); }
  zoomAt(c, MIR.cx - 60, 1250, o.z || 1);
  room(c, t, { door: o.door, morning: o.morning });
  drawMirror(c, t, {
    blur: lerp(2, 5.5, n / 4) * (1 - (o.clear || 0)), haze: lerp(.25, .62, n / 4) * (1 - (o.clear || 0)),
    dim: (o.dim || 0) + .12 * n * (1 - (o.clear || 0)),
    cracks: cs, flash: o.flash, gold: o.gold, heal: o.heal, shine: o.shine, warm: o.warm, bright: o.bright,
    reflect: reflection(o.ref || {}),
  });
  if (o.after) o.after(c);
  manBack(c, t, o.man || {});
  c.restore();
}
function scCard(i) {
  const key = ['crack1', 'crack2', 'crack3', 'crack4'][i];
  return (c, t) => {
    const k = K[key];
    const shake = t > k && t < k + .45 ? 1 - invlerp(k, k + .45, t) : 0;
    mirrorScene(c, t, { z: lerp(1.04, 1.1, prog(t, k - 2, k + 3, E.sine)), shake });
  };
}

// ============================================================
//  5  Merkmal 1 – Beispiel: „Bin schon unterwegs.“ (im Bett)
// ============================================================
function lyingHead(c, x, y, r) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 2 + .15);
  const hg = c.createRadialGradient(-10, -10, 4, 0, 0, r + 4);
  hg.addColorStop(0, PAL.skinLt); hg.addColorStop(1, PAL.skin);
  circle(c, 0, 0, r, hg);
  c.beginPath(); c.ellipse(0, -6, r + 2, r * .82, 0, Math.PI, TAU); c.closePath(); c.fillStyle = PAL.hair; c.fill();
  c.beginPath();
  c.moveTo(-r, 2); c.bezierCurveTo(-r, r * 1.05, -r * .44, r * 1.45, 0, r * 1.45);
  c.bezierCurveTo(r * .44, r * 1.45, r, r * 1.05, r, 2);
  c.bezierCurveTo(r * .75, r * .46, r * .4, r * .58, 0, r * .55);
  c.bezierCurveTo(-r * .4, r * .58, -r * .75, r * .46, -r, 2);
  c.closePath(); c.fillStyle = PAL.beard; c.fill();
  c.restore();
}
function scBed(c, t) {
  fillSky(c, [[0, '#121530'], [1, '#1E1C34']]);
  // Fenster mit Vorhang, Tageslicht drückt durch die Ritzen
  c.fillStyle = '#2C2A44'; c.fillRect(760, 760, 280, 500);
  c.fillStyle = '#3A3256'; c.fillRect(760, 760, 135, 500); c.fillStyle = '#342D4E'; c.fillRect(900, 760, 140, 500);
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = 'rgba(255,236,190,.75)'; c.fillRect(895, 770, 5, 480);
  glow(c, 897, 1000, 300, '#FFE2A8', .22);
  c.restore();
  // Nachttisch mit Wecker 09:47
  c.fillStyle = '#3A2A24'; c.fillRect(40, 1400, 170, 220);
  rrect(c, 70, 1330, 110, 66, 12); c.fillStyle = '#16141C'; c.fill();
  c.font = `700 40px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#FF5A4A'; c.shadowColor = '#FF3A2A'; c.shadowBlur = 14;
  c.fillText(Math.floor(t * 2) % 2 ? '09:47' : '09 47', 125, 1365);
  c.shadowBlur = 0;
  // Bett
  c.fillStyle = '#2B2030'; rrect(c, 200, 1180, 46, 470, 18); c.fill();               // Kopfteil
  c.fillStyle = '#3A2C36'; c.fillRect(230, 1470, 820, 90);                          // Bettkasten
  c.fillStyle = '#E9E3D6'; c.fillRect(230, 1430, 820, 44);                          // Matratze/Laken
  ellipse(c, 330, 1410, 105, 40, '#F2EEE6');                                        // Kissen
  ellipse(c, 330, 1396, 90, 24, '#FFFFFF');
  const pull = at(t, K.unterwegs_end + .35, .9, E.inOut);                           // Decke über den Kopf
  lyingHead(c, 318 + pull * 0, 1372, 36);
  // Arm mit Handy über dem Gesicht
  const ph = 1 - pull;
  const hx = 430, hy = lerp(1395, 1262, ph);
  if (ph > .02) {
    polyline(c, [[470, 1420], [452, 1340], [hx, hy + 30]], 28, '#3E5C8A');
    circle(c, hx, hy + 22, 14, PAL.skin);
    c.save(); c.translate(hx, hy); c.rotate(.12);
    rrect(c, -28, -52, 56, 98, 10); c.fillStyle = '#101218'; c.fill();
    rrect(c, -23, -46, 46, 86, 6); c.fillStyle = '#BFE3FF'; c.fill();
    c.restore();
    glow(c, hx, hy, 200, '#8FD0FF', .35 * ph);
  }
  // Decke
  const top = lerp(1350, 1318, pull);
  c.beginPath();
  c.moveTo(lerp(380, 240, pull), 1476);
  c.bezierCurveTo(lerp(380, 236, pull), lerp(1380, 1300, pull), lerp(420, 300, pull), top, 520, top + 4);
  c.bezierCurveTo(700, top + 6, 820, 1370, 900, 1360);
  c.bezierCurveTo(980, 1352, 1040, 1390, 1050, 1476);
  c.closePath();
  const bg = c.createLinearGradient(0, 1300, 0, 1480);
  bg.addColorStop(0, '#5476A8'); bg.addColorStop(1, '#34507E');
  c.fillStyle = bg; c.fill();
  c.strokeStyle = 'rgba(20,30,60,.35)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(560, top + 30); c.quadraticCurveTo(640, 1420, 600, 1470); c.moveTo(760, 1375); c.quadraticCurveTo(800, 1430, 780, 1472); c.stroke();
  if (pull > 0) glow(c, 330, 1380, 130, '#8FD0FF', .25 * pull);                       // Handy leuchtet unter der Decke
  // Nachrichten
  bubble(c, 610, 1000, 'Wo bleibst du?', at(t, K.wo - .1, .35), { name: 'Bilal', side: 'left' });
  typingDots(c, 640, 1160, t, window01(t, K.tippt - .1, K.unterwegs - .05, .15));
  bubble(c, 600, 1160, 'Bin schon unterwegs!', at(t, K.unterwegs - .05, .35), { bg: '#D7F5D0', side: 'right' });
}

// ============================================================
//  6  „Ein Mann lügt immer wieder …“ – die Ausreden stapeln sich
// ============================================================
const LIES = ['Bin schon unterwegs!', 'Hatte Stau.', 'Akku war leer.', 'Hab’s nicht gesehen.', 'Komme gleich!', 'Bin fast da!', 'War krank.', 'Das war nicht ich.'];
function scLies(c, t) {
  const dark = at(t, K.aufgeschrieben - .2, 1.6, E.inOut);
  fillSky(c, [[0, mixHex('#0E1230', '#06070F', dark)], [1, mixHex('#1A1A30', '#0A0A12', dark)]]);
  const n = LIES.length;
  for (let i = 0; i < n; i++) {
    const ti = i === 0 ? K.kleine - .2 : lerp(K.immer - .1, K.aufgeschrieben - .3, (i - 1) / (n - 2));
    const a = at(t, ti, .35);
    if (a <= 0) continue;
    const y = 1720 - i * 108, x = 540 + (i % 2 ? 70 : -60) + (rnd(i, 5) - .5) * 40;
    const grey = clamp(i / (n - 1)) * .85 + dark * .5;
    bubble(c, x, y, LIES[i], a * (1 - dark * .45), {
      bg: mixHex('#D7F5D0', '#6B6F7E', grey), fg: mixHex('#22302A', '#1A1C24', grey), side: i % 2 ? 'right' : 'left', s: .92,
    });
  }
  // kaltes Licht von oben, Vignette zieht sich zu
  glow(c, 540, 200, 900, '#9FB0E0', .12 * dark);
  const v = c.createRadialGradient(540, 1250, 300, 540, 1250, 1100);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${.65 * dark})`);
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

// ============================================================
//  7  Merkmal 2 – Beispiel: Autoverkauf, Handschlag
// ============================================================
function car(c, x, y, s, t, col = '#2F5D8A') {
  c.save(); c.translate(x, y); c.scale(s, s);
  ellipse(c, 0, 62, 330, 16, 'rgba(0,0,0,.35)');
  c.beginPath();
  c.moveTo(-310, 30); c.lineTo(-300, -40); c.quadraticCurveTo(-290, -70, -240, -76); c.lineTo(-150, -82);
  c.lineTo(-90, -160); c.quadraticCurveTo(-70, -176, -30, -176); c.lineTo(120, -176); c.quadraticCurveTo(150, -176, 170, -156);
  c.lineTo(230, -86); c.lineTo(290, -76); c.quadraticCurveTo(320, -66, 320, -20); c.lineTo(316, 30); c.closePath();
  const g = c.createLinearGradient(0, -176, 0, 40);
  g.addColorStop(0, mixHex(col, '#ffffff', .2)); g.addColorStop(1, mixHex(col, '#000000', .35));
  c.fillStyle = g; c.fill();
  // Fenster
  c.fillStyle = 'rgba(180,215,240,.75)';
  c.beginPath(); c.moveTo(-130, -86); c.lineTo(-78, -152); c.lineTo(10, -152); c.lineTo(10, -86); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(28, -86); c.lineTo(28, -152); c.lineTo(118, -152); c.lineTo(178, -86); c.closePath(); c.fill();
  // Schild „ZU VERKAUFEN“
  c.fillStyle = '#FFFFFF'; c.fillRect(42, -142, 110, 50);
  c.fillStyle = '#D23A2E'; c.font = `800 17px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('ZU', 97, -128); c.fillText('VERKAUFEN', 97, -106);
  c.fillStyle = rgba('#000000', .25); c.fillRect(-300, -8, 616, 6);
  ellipse(c, 300, -36, 16, 10, '#FFE9B0'); ellipse(c, -300, -30, 10, 12, '#D23A2E');
  for (const wx of [-190, 190]) { circle(c, wx, 30, 56, '#15161C'); circle(c, wx, 30, 30, '#8E95A3'); circle(c, wx, 30, 10, '#2A2D36'); }
  c.restore();
}
const HANDSHAKE = () => cached('handshake', 440, 300, g => {
  capsule(g, 10, 250, 190, 160, 92, '#4A6FA5');
  capsule(g, 430, 250, 250, 160, 92, '#F1ECE2');
  capsule(g, 430, 250, 250, 160, 70, '#E4DDD0');
  g.save(); g.translate(220, 150); g.rotate(-.35);
  ellipse(g, -26, 0, 74, 46, PAL.skinSh);
  ellipse(g, 22, -6, 72, 44, PAL.skin);
  g.strokeStyle = rgba(PAL.skinSh, .9); g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath();
  for (let k = 0; k < 4; k++) { g.moveTo(-10 + k * 18, -44); g.quadraticCurveTo(0 + k * 18, -20, -6 + k * 18, 6); }
  g.moveTo(-60, -28); g.quadraticCurveTo(-30, -48, 4, -40);
  g.stroke();
  g.restore();
});
const SHARDS = (() => {
  const pts = [], cols = 5, rows = 4;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const edge = i === 0 || j === 0 || i === cols || j === rows;
    pts.push([i * 440 / cols + (edge ? 0 : (rnd(i + j * 9, 51) - .5) * 60), j * 300 / rows + (edge ? 0 : (rnd(i + j * 9, 52) - .5) * 50)]);
  }
  const P = (i, j) => pts[j * (cols + 1) + i];
  const out = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const d = rnd(i + j * 7, 53) > .5;
    out.push(d ? [P(i, j), P(i + 1, j), P(i + 1, j + 1)] : [P(i, j), P(i + 1, j), P(i, j + 1)]);
    out.push(d ? [P(i, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]);
  }
  return out;
})();
function shatter(c, img, x, y, t, t0, a = 1) {
  const u = Math.max(0, t - t0);
  SHARDS.forEach((tri, k) => {
    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    const vx = (cx - 220) * (1.2 + rnd(k, 61)), vy = (cy - 150) * (1.0 + rnd(k, 62)) - 120;
    const dx = vx * u * .9, dy = vy * u * .9 + 900 * u * u, rot = (rnd(k, 63) - .5) * 4 * u;
    c.save();
    c.globalAlpha = a * clamp(1 - u * .55);
    c.translate(x - 220 + cx + dx, y - 150 + cy + dy);
    c.rotate(rot);
    c.translate(-cx, -cy);
    c.beginPath(); c.moveTo(...tri[0]); c.lineTo(...tri[1]); c.lineTo(...tri[2]); c.closePath();
    c.save(); c.clip(); c.drawImage(img, 0, 0); c.restore();
    c.strokeStyle = rgba('#FFFFFF', .3 * clamp(u * 6) * clamp(1 - u * 2)); c.lineWidth = 1.5; c.stroke();
    c.restore();
  });
}
function scCar(c, t) {
  const eve = at(t, K.abend - .2, 1.8, E.inOut);
  fillSky(c, [[0, mixHex('#6FA8DC', '#2A2050', eve)], [.6, mixHex('#A9D2EE', '#C0627A', eve)], [1, mixHex('#D8ECF6', '#F2A25E', eve)]], 0, 1500);
  if (eve > 0) stars(c, t, 30, 31, 0, 700, eve * .6);
  // Häuserzeile
  for (let i = 0; i < 6; i++) {
    const x = -40 + i * 200, h = 330 + rnd(i, 21) * 160, col = mixHex(['#C9B79C', '#B9A48A', '#D4C3A8'][i % 3], '#3A3048', eve * .8);
    c.fillStyle = col; c.fillRect(x, 1500 - h, 190, h);
    c.fillStyle = mixHex('#7A5A4A', '#2A2030', eve); c.beginPath(); c.moveTo(x - 10, 1500 - h); c.lineTo(x + 95, 1500 - h - 70); c.lineTo(x + 200, 1500 - h); c.fill();
    for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) {
      const lit = eve > .3 && rnd(i * 4 + r * 2 + q, 22) > .3;
      c.fillStyle = lit ? rgba('#FFD48A', .9) : mixHex('#8FB6D6', '#232040', eve);
      c.fillRect(x + 30 + q * 80, 1500 - h + 50 + r * 110, 50, 70);
    }
  }
  c.fillStyle = mixHex('#B0AAA0', '#3A3440', eve); c.fillRect(-50, 1500, W + 100, 70);      // Gehweg
  c.fillStyle = mixHex('#4A4C54', '#1C1C24', eve); c.fillRect(-50, 1570, W + 100, 400);     // Straße
  c.fillStyle = rgba('#F2F2F2', .6); for (let i = 0; i < 6; i++) c.fillRect(i * 220 - 40, 1760, 120, 10);
  if (eve > 0) { glow(c, 120, 1150, 300, '#FFC27A', .35 * eve); c.fillStyle = '#20202A'; c.fillRect(116, 1150, 8, 420); circle(c, 120, 1150, 14, rgba('#FFE2A8', eve)); }
  car(c, 540, 1520, 1.0, t);
  // Käufer und Verkäufer, Handschlag
  const hs = at(t, K.handschlag - .45, .5, E.inOut) * (1 - at(t, K.abend - .3, .6));
  const leave = prog(t, K.abend, K.abend + 2.6, E.inOut);
  const bx = lerp(330, -200, leave);
  drawPerson(c, bx, 1765, 1.0, {
    t, shirt: '#4A6FA5', pants: '#2A3042', style: 'short', hair: '#1E1812',
    armR: { a: 'down', b: [200, 62], t: hs }, armL: 'down', walk: leave > 0 && leave < 1 ? t * 7 : null,
    coolCol: eve > 0 ? '#3a2050' : '#1a2a50', coolA: .2 + .2 * eve, alpha: 1 - leave * .3,
  });
  const phoneUp = at(t, K.euro - .5, .5, E.inOut);
  drawBro(c, 760, 1765, 1.0, {
    t, breath: true, armL: { a: 'down', b: [-205, 62], t: hs }, armR: { a: 'down', b: 'phone', t: phoneUp },
    headTilt: lerp(0, .12, phoneUp), headTurn: lerp(-.4, .2, phoneUp), coolCol: eve > 0 ? '#3a2050' : '#203060', coolA: .18 + .25 * eve,
    extra: (g, J) => {
      if (phoneUp > 0) {
        g.save(); g.globalAlpha = phoneUp;
        rrect(g, J.handR[0] - 14, J.handR[1] - 34, 28, 48, 5); g.fillStyle = '#111318'; g.fill();
        rrect(g, J.handR[0] - 11, J.handR[1] - 31, 22, 40, 3); g.fillStyle = '#BFE3FF'; g.fill();
        g.restore();
      }
    },
    light: lc => { if (phoneUp > 0) lightRadial(lc, 20, -380, 180, '#8FD0FF', .4 * phoneUp); },
  });
  if (hs > .9) {
    const sp = window01(t, K.abgemacht - .1, K.abgemacht + 1.1, .25);
    if (sp > 0) { glow(c, 545, 1505, 110, '#FFE7A8', .6 * sp); sparks(c, t, 545, 1500, 8, 81, { rise: 120, spread: 80, size: 3.5, a: sp, col: '#FFD27A' }); }
  }
  bubble(c, 540, 1010, 'Ich zahle 500 € mehr!', window01(t, K.euro - .1, K.nichts + .2, .3), { name: 'Unbekannt', bg: '#E8E6EE', side: 'right' });
  // der Handschlag zerspringt wie Glas
  const ha = window01(t, K.ploetzlich - .1, VM_DURATION, .3);
  if (ha > 0) {
    const img = HANDSHAKE();
    if (t < K.nichts + .05) {
      c.save(); c.globalAlpha = ha;
      glow(c, 540, 1060, 260, '#FFD27A', .25);
      c.drawImage(img, 320, 910);
      const cr = at(t, K.nichts - .35, .35);
      if (cr > 0) {
        c.strokeStyle = rgba('#FFFFFF', .8 * cr); c.lineWidth = 2.5;
        c.beginPath();
        SHARDS.forEach((tri, k) => { if (rnd(k, 64) < cr) { c.moveTo(320 + tri[0][0], 910 + tri[0][1]); c.lineTo(320 + tri[1][0], 910 + tri[1][1]); } });
        c.stroke();
      }
      c.restore();
    } else shatter(c, img, 540, 1060, t, K.nichts + .05, ha);
  }
}

// ============================================================
//  8  „… für jeden Verräter eine Fahne“ – weite, stille Ebene
// ============================================================
function scFlag(c, t) {
  const z = lerp(1, 1.08, prog(t, K.prophet2_p, K.drittens_p, E.sine));
  c.save(); zoomAt(c, 540, 1300, z);
  fillSky(c, [[0, '#9C978E'], [.5, '#C9C3B5'], [.72, '#E3DCCB'], [1, '#B4A892']]);
  glow(c, 760, 760, 300, '#FFF6E0', .25);
  c.fillStyle = vgrad(c, 1380, H, [[0, '#BDB29A'], [1, '#7E735E']]);
  c.fillRect(-60, 1380, W + 120, H);
  c.strokeStyle = rgba('#6E644F', .25); c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 6; i++) { const y = 1420 + i * i * 14; c.moveTo(-60, y); c.bezierCurveTo(300, y - 10, 700, y + 12, W + 60, y - 4); }
  c.stroke();
  // Staub zieht über die Ebene
  for (let i = 0; i < 40; i++) {
    const x = ((rnd(i, 91) * 1400 + t * (30 + rnd(i, 92) * 50)) % 1400) - 160, y = 1000 + rnd(i, 93) * 800;
    circle(c, x, y, 1.5 + rnd(i, 94) * 2.5, rgba('#F2EADA', .35));
  }
  // Fahne wird aufgerichtet
  const up = at(t, K.fahne - .9, 1.3, E.inOut), unf = at(t, K.fahne + .2, 1.2);
  const px = 540, base = 1560, h = 760 * up, top = base - h;
  ellipse(c, px, base + 4, 46, 8, 'rgba(0,0,0,.25)');
  polyline(c, [[px, base], [px, top]], 10, '#3A3530');
  circle(c, px, top - 6, 9, '#4A443C');
  if (unf > 0) {
    const fw = 330 * unf, fh = 210;
    c.beginPath();
    const N = 24;
    for (let i = 0; i <= N; i++) { const u = i / N, x = px + u * fw, y = top + 6 + Math.sin(u * 7 - t * 3.4) * 14 * u; c.lineTo(x, y); }
    // zerfetzter Rand: eine Fahne der Schande, kein Banner und keine Landesflagge (aschgrau, unregelmäßig)
    const M = 9;
    for (let k = 1; k < M; k++) {
      const v = (k + (rnd(k, 33) - .5) * .55) / M, y = top + 6 + v * fh + Math.sin(7 - t * 3.4 + .2) * 15;
      const d = k % 2 ? 12 + 40 * rnd(k, 31) : 2 + 10 * rnd(k, 32);
      c.lineTo(px + fw - d * unf, y);
    }
    for (let i = N; i >= 0; i--) { const u = i / N, x = px + u * fw, y = top + 6 + fh + Math.sin(u * 7 - t * 3.4 + .4) * 16 * u; c.lineTo(x, y); }
    c.closePath();
    const fg = c.createLinearGradient(px, 0, px + fw, 0);
    for (let i = 0; i <= 6; i++) fg.addColorStop(i / 6, i % 2 ? '#5A534C' : '#46403A');
    c.fillStyle = fg; c.fill();
  }
  c.restore();
}

// ============================================================
//  9  Merkmal 3 – Beispiel: der kleine Bruder wartet
// ============================================================
function house(c, t, dusk, night) {
  const wall = mixHex(mixHex('#D9C6A6', '#B07A5E', dusk), '#2C2638', night);
  c.fillStyle = wall; c.fillRect(-40, 1000, W + 80, 620);
  c.fillStyle = mixHex('#7A4E3A', '#241C28', night); c.fillRect(-40, 980, W + 80, 30);
  // Tür
  c.fillStyle = mixHex('#5A3A2A', '#1A1420', night); rrect(c, 430, 1230, 220, 340, 10); c.fill();
  c.strokeStyle = rgba('#000000', .25); c.lineWidth = 3;
  rrect(c, 455, 1260, 170, 120, 6); c.stroke(); rrect(c, 455, 1400, 170, 140, 6); c.stroke();
  circle(c, 618, 1410, 8, '#C9A55A');
  // Fenster (geht abends an)
  const lit = at(t, K.wartet - .5, 1.5) * (dusk > .4 ? 1 : 0);
  c.fillStyle = lit > 0 ? mixHex('#24304A', '#FFD48A', lit) : mixHex('#9FC3DE', '#24304A', night);
  c.fillRect(780, 1150, 170, 150);
  c.strokeStyle = mixHex('#E8E0D0', '#3A3448', night); c.lineWidth = 8; c.strokeRect(780, 1150, 170, 150);
  c.beginPath(); c.moveTo(865, 1150); c.lineTo(865, 1300); c.stroke();
  if (lit > 0) glow(c, 865, 1225, 260, '#FFC27A', .3 * lit);
  // Stufen
  c.fillStyle = mixHex('#B8AE9E', '#3A3644', night); c.fillRect(380, 1570, 320, 34);
  c.fillStyle = mixHex('#A8A090', '#302C3A', night); c.fillRect(350, 1604, 380, 40);
  c.fillStyle = mixHex('#8A8A7A', '#1E1E28', night); c.fillRect(-40, 1644, W + 80, 300);
}
function weekCalendar(c, x, y, a) {
  if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  glow(c, x + 85, y + 70, 200, '#FFE7A8', .25 * a);
  c.fillStyle = '#F4EEDC'; c.fillRect(x, y, 170, 140);
  c.fillStyle = '#C8463C'; c.fillRect(x, y, 170, 26);
  c.font = `700 15px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#FFFFFF'; c.fillText('DIESE WOCHE', x + 85, y + 14);
  ['MO', 'DI', 'MI', 'DO', 'FR', 'SA'].forEach((d, i) => {
    const cx = x + 30 + (i % 3) * 55, cy = y + 60 + Math.floor(i / 3) * 50;
    c.fillStyle = '#3A3448'; c.font = `700 16px ${FONT_UI}`; c.fillText(d, cx, cy);
    c.strokeStyle = i < 5 ? '#C8463C' : '#2F6B55'; c.lineWidth = 3;
    c.beginPath();
    if (i < 5) { c.moveTo(cx - 14, cy - 12); c.lineTo(cx + 14, cy + 12); c.moveTo(cx + 14, cy - 12); c.lineTo(cx - 14, cy + 12); }
    else { c.arc(cx, cy, 19, 0, TAU); }
    c.stroke();
  });
  c.restore();
}
function scBrother(c, t) {
  const B = K.samstag2_p;
  const day = t < B;
  const dusk = prog(t, K.samstag2, K.dunkel + .4, E.inOut), night = prog(t, K.wartet, K.dunkel + 1.4, E.inOut);
  fillSky(c, [[0, mixHex(mixHex('#6FA8DC', '#4A3A6A', dusk), '#0A0C22', night)], [1, mixHex(mixHex('#CFE6F4', '#F2A25E', dusk), '#1C1A34', night)]], 0, 1000);
  if (!day) {
    const u = prog(t, K.samstag2, K.dunkel + .6, E.inOut);
    const sx = lerp(200, 1000, u), sy = 600 + Math.pow(u, 1.6) * 520;
    glow(c, sx, sy, 240, '#FFD27A', .5 * (1 - night));
    circle(c, sx, sy, 46, rgba('#FFF0C8', 1 - night));
    if (night > 0) stars(c, t, 40, 41, 0, 950, night * .8);
  } else glow(c, 260, 640, 260, '#FFF0C8', .5);
  house(c, t, day ? 0 : dusk, day ? 0 : night);
  // Straßenlaterne
  const lamp = at(t, K.dunkel - .2, .8);
  c.fillStyle = '#20202A'; c.fillRect(150, 1060, 10, 590);
  c.fillRect(130, 1050, 50, 16);
  if (!day && lamp > 0) { glow(c, 155, 1080, 320, '#FFC27A', .4 * lamp); circle(c, 155, 1078, 12, rgba('#FFE6B0', lamp)); }
  if (day) {
    // Er verspricht es dem Kleinen
    const joy = at(t, K.samstag1 + .8, .3) * (1 - at(t, K.samstag1 + 1.6, .4));
    drawPerson(c, 450, 1800 - joy * 26, .62, {
      t, shirt: '#C8463C', pants: '#2E3A56', style: 'short', hair: '#2A1F1A', armR: [70, 140], armL: joy > 0 ? 'wave' : 'down',
      extra: (g, J) => ball(g, J.handR[0] + 4, J.handR[1] + 26, 30, .3), coolA: .1,
    });
    drawBro(c, 760, 1830, 1.0, { t, breath: true, kneel: .85, armL: [-120, 20], armR: 'down', headTurn: -.8, headTilt: .08, coolA: .1 });
    bubble(c, 600, 1150, 'Samstag spielen wir zusammen Fußball!', at(t, K.samstag1 - .1, .35), { s: .86, side: 'right' });
  } else {
    // Samstag: der Kleine sitzt mit dem Ball vor der Tür und wartet
    const down = lerp(0, .6, prog(t, K.samstag2 + 1, K.dunkel, E.inOut)) + .4 * prog(t, K.satz - .5, K.woche, E.inOut);
    const z = lerp(1, 1.1, prog(t, K.versprich - .5, K.viertens_p, E.sine));
    c.save(); zoomAt(c, 540, 1500, z);
    drawKidSitting(c, 540, 1585, 1.0, { down });
    weekCalendar(c, 240, 1260, at(t, K.woche - .3, .6));
    c.restore();
    // Kalenderblatt „SAMSTAG“
    const ca = window01(t, K.samstag2 - .2, K.samstag2 + 2.0, .3);
    if (ca > 0) {
      c.save(); c.globalAlpha = ca;
      c.translate(540, 900); c.rotate(-.04);
      rrect(c, -150, -90, 300, 180, 14); c.fillStyle = '#F4EEDC'; c.fill();
      c.fillStyle = '#C8463C'; c.fillRect(-150, -90, 300, 50);
      c.font = `800 52px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#2A2236'; c.fillText('SAMSTAG', 0, 22);
      c.restore();
    }
  }
}

// ============================================================
// 10  Merkmal 4 – Beispiel: Streit im Online-Spiel
// ============================================================
const CHAT = [['spiel', -.2, 'Player_77', 'lol, so schwach', 0], ['spiel', 1.0, 'Du', 'selber schwach', 0],
  ['wort', -.1, 'Player_77', 'halt die klappe', .35], ['wort', .8, 'Du', 'komm doch!', .55],
  ['beleidigungen', -.2, 'Du', '#@%&!!', 1], ['beleidigungen', .6, 'Player_77', '???', .4],
  ['beleidigungen', 1.3, 'Du', '&%#@ $#!!', 1], ['familie', -.1, 'Du', '#@!% deine #@!', 1], ['familie', .8, 'Du', '%$#@&!!!', 1]];
function deskScene(c, t, o) {
  const calm = o.calm || 0;
  const heat = o.heat || 0;
  fillSky(c, [[0, mixHex('#0A0A1C', '#0C1424', calm)], [1, mixHex('#16122A', '#10182A', calm)]]);
  // LED-Streifen
  glow(c, 540, 760, 700, mixHex(mixHex('#7B4DFF', '#FF2A3A', heat), '#2A6A9A', calm), .16);
  // Monitor
  const mx = 140, my = 820, mw = 800, mh = 470;
  c.fillStyle = '#08080C'; rrect(c, mx - 14, my - 14, mw + 28, mh + 28, 14); c.fill();
  c.fillStyle = '#101018'; c.fillRect(530, my + mh + 14, 20, 50); c.fillRect(470, my + mh + 58, 140, 10);
  const on = 1 - (o.off || 0);
  c.save();
  c.beginPath(); c.rect(mx, my, mw, mh); c.clip();
  c.fillStyle = '#050508'; c.fillRect(mx, my, mw, mh);
  if (on > 0) {
    c.globalAlpha = on;
    const sh = o.off ? clamp(1 - o.off * 1.4) : 1;           // Bild fällt beim Ausschalten zu einer Linie zusammen
    c.translate(0, my + mh / 2); c.scale(1, Math.max(.01, sh)); c.translate(0, -(my + mh / 2));
    // Spielfeld
    c.fillStyle = vgrad(c, my, my + mh, [[0, '#1B2A4A'], [1, '#0E1424']]); c.fillRect(mx, my, 500, mh);
    c.strokeStyle = 'rgba(120,180,255,.18)'; c.lineWidth = 1.5;
    c.beginPath(); for (let i = 0; i < 12; i++) { c.moveTo(mx + i * 45, my); c.lineTo(mx + i * 45, my + mh); } for (let j = 0; j < 11; j++) { c.moveTo(mx, my + j * 45); c.lineTo(mx + 500, my + j * 45); } c.stroke();
    for (let i = 0; i < 3; i++) {
      const ex = mx + 120 + i * 150 + Math.sin(t * 1.3 + i * 2) * 40, ey = my + 150 + Math.cos(t * .9 + i) * 80 + i * 70;
      circle(c, ex, ey, 16, i === 1 ? '#FF5A5A' : '#5AC8FF'); glow(c, ex, ey, 50, i === 1 ? '#FF5A5A' : '#5AC8FF', .4);
    }
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2;
    c.beginPath(); c.arc(mx + 250, my + mh / 2, 16, 0, TAU); c.moveTo(mx + 226, my + mh / 2); c.lineTo(mx + 274, my + mh / 2); c.moveTo(mx + 250, my + mh / 2 - 24); c.lineTo(mx + 250, my + mh / 2 + 24); c.stroke();
    // Gesicht des anderen: ein echter Mensch
    const face = o.face || 0;
    if (face > 0) {
      c.save(); c.globalAlpha = on * face * .75;
      c.fillStyle = 'rgba(5,6,14,.6)'; c.fillRect(mx, my, 500, mh);
      drawPerson(c, mx + 250, my + mh + 140, 1.0, { t, shirt: '#3A4A66', style: 'short', hair: '#1E1812', flat: true, shadow: false });
      c.restore();
    }
    // Chat
    c.fillStyle = 'rgba(10,10,20,.92)'; c.fillRect(mx + 500, my, 300, mh);
    c.font = `700 18px ${FONT_UI}`; c.fillStyle = '#8C93B0'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText('CHAT', mx + 520, my + 34);
    const vis = CHAT.filter(m => t > K[m[0]] + m[1]);
    const lines = vis.slice(-8);
    lines.forEach((m, i) => {
      const y = my + 80 + i * 50 + (vis.length > 8 ? 0 : 0);
      const born = at(t, K[m[0]] + m[1], .25);
      c.globalAlpha = on * born;
      c.font = `700 19px ${FONT_UI}`; c.fillStyle = m[2] === 'Du' ? '#7BE0A0' : '#FFB86B';
      c.fillText(m[2] + ':', mx + 516, y);
      c.font = `600 22px ${FONT_UI}`; c.fillStyle = mixHex('#E8E8F0', '#FF3A3A', m[4]);
      c.fillText(m[3], mx + 516 + (m[2] === 'Du' ? 44 : 112), y);
    });
    c.globalAlpha = 1;
  }
  c.restore();
  if (on > 0) glow(c, 540, 1050, 640, mixHex('#4A7AFF', '#FF2A2A', heat), (.18 + .2 * heat) * on);
  // Tisch, Tastatur
  c.fillStyle = '#1A1620'; c.fillRect(-40, 1360, W + 80, 120);
  c.fillStyle = '#100E14'; c.fillRect(-40, 1470, W + 80, 30);
  rrect(c, 330, 1385, 400, 50, 8); c.fillStyle = '#0C0C10'; c.fill();
  for (let i = 0; i < 16; i++) c.fillStyle = `hsla(${(i * 22 + t * 40) % 360},80%,60%,${.35 * (1 - calm)})`, c.fillRect(340 + i * 24, 1395, 18, 12);
  // fliegende Zeichen
  if (o.symbols > 0) {
    c.save();
    c.font = `900 64px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 22; i++) {
      const st = K.beleidigungen + rnd(i, 101) * (K.gesicht - K.beleidigungen);
      let u = (t - st) / 1.8;
      if (o.freeze) u = Math.min(u, (o.freeze - st) / 1.8);
      if (u <= 0 || u > 1) continue;
      const ang = rnd(i, 102) * TAU, d = 120 + u * (420 + rnd(i, 103) * 300);
      const x = 400 + Math.cos(ang) * d, y = 1050 + Math.sin(ang) * d * .7;
      c.save(); c.globalAlpha = o.symbols * Math.sin(u * Math.PI) * (o.fade == null ? 1 : o.fade);
      c.translate(x, y); c.rotate((rnd(i, 104) - .5) * 1.4); c.scale(.6 + u, .6 + u);
      c.fillStyle = '#FF3A3A'; c.shadowColor = '#FF2A2A'; c.shadowBlur = 20;
      c.fillText('#@%&!$'[i % 6], 0, 0);
      c.restore();
    }
    c.restore();
  }
  // er, von hinten, mit Headset
  const hsOff = o.headsetOff || 0;
  drawBro(c, 540, 2045, 1.5, {
    t, back: true, breath: true, coolCol: mixHex(mixHex('#2a3a80', '#801020', heat), '#203a60', calm), coolA: .45,
    light: lc => { if (calm > 0) lightRadial(lc, 0, -380, 300, '#FFD27A', .25 * (o.glow || 0)); },
    after: (g, J) => {
      // Headset: Bügel über dem Kopf, Ohrmuscheln
      const lift = E.inOut(clamp(hsOff));
      g.save();
      g.translate(lerp(0, 190, lift), lerp(0, -40, lift) + Math.sin(lift * Math.PI) * -60);
      g.rotate(lift * .6);
      g.strokeStyle = '#2C2C38'; g.lineWidth = 9;
      g.beginPath(); g.arc(0, J.headY, 40, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      ellipse(g, -38, J.headY + 6, 12, 20, '#2A2A34'); ellipse(g, 38, J.headY + 6, 12, 20, '#2A2A34');
      ellipse(g, -38, J.headY + 6, 4, 12, rgba(mixHex('#7B4DFF', '#FF3A3A', heat), .9 * (1 - calm)));
      ellipse(g, 38, J.headY + 6, 4, 12, rgba(mixHex('#7B4DFF', '#FF3A3A', heat), .9 * (1 - calm)));
      g.restore();
    },
  });
  if (o.glow > 0) glow(c, 540, 1560, 420, '#FFD27A', .18 * o.glow);
}
function scGame(c, t) {
  const heat = Math.max(.15 * at(t, K.wort - .2, 1), at(t, K.beleidigungen - .3, .8));
  const g = at(t, K.gesicht - .1, .8);
  deskScene(c, t, { heat: heat * (1 - .5 * g), symbols: 1, freeze: t > K.gesicht ? K.gesicht + .2 : null, fade: 1 - g * .85, face: g });
}
function scStrong(c, t) {
  const off = at(t, K.prophet4 + .3, 1.2, E.inOut);
  const scr = at(t, K.starke1 - .4, .5, E.in);
  const calm = at(t, K.prophet4, 1.4, E.inOut);
  deskScene(c, t, { heat: .5 * (1 - calm), calm, headsetOff: off, off: scr, glow: at(t, K.starke2 - .2, 1.6) });
}

// ============================================================
// 11  Der Kern: der gesprungene Spiegel, dann die Rezitation
// ============================================================
function scBroken(c, t) {
  const words = [K.luegen, K.verrat, K.gebrochene, K.boese];
  const flash = words.map(k => window01(t, k - .1, k + .9, .25));
  const inner = at(t, K.aeussere + .6, 1.6, E.inOut);
  const down = at(t, K.sagt - .2, 1.2, E.inOut);
  const z = lerp(1.04, 1.14, prog(t, K.luegen_p, K.vergiss_p, E.sine));
  const rez = window01(t, K.rez_a - .4, K.p5_end + 1.0, 1.2);
  mirrorScene(c, t, {
    z, flash, dim: .25 + .5 * inner, ref: { headTilt: .1 * down },
    man: { headTilt: .12 * down, coolA: .38 },
    after: g => {
      if (rez > 0) {
        rays(g, 420, 600, 7, 1300, .5, Math.PI / 2 + .12, '#FFE2A8', .1 * rez, .05);
        for (let i = 0; i < 24; i++) {
          const ph = (t * .05 + rnd(i, 121)) % 1;
          circle(g, 260 + rnd(i, 122) * 320 + Math.sin(t + i) * 14, 800 + ph * 1000, 2 + rnd(i, 123) * 2, rgba('#FFE3A8', .55 * rez * Math.sin(ph * Math.PI)));
        }
      }
    },
  });
  // Raum dunkelt ab, solange der Vers erklingt
  c.fillStyle = `rgba(4,5,12,${.28 * down * (1 - rez * .4)})`; c.fillRect(0, 0, W, H);
}

// ============================================================
// 12  Die offene Tür: Bittgebet, die Risse füllen sich mit Gold
// ============================================================
function scDua(c, t) {
  const door = at(t, K.tuer - .1, 1.6, E.inOut);
  const kneel = at(t, K.prophet6 - .2, 1.2, E.inOut);
  const gold = at(t, K.vergebung - .1, 2.0, E.inOut);
  const heal = at(t, K.poliert + .2, 1.6, E.inOut);
  const shine = prog(t, K.poliert + .1, K.poliert + 1.6, E.inOut);
  const dot = at(t, K.punkt + .4, .8) * (1 - gold);
  const z = lerp(1.06, 1.0, prog(t, K.vergiss_p, K.sei_p, E.sine));
  mirrorScene(c, t, {
    z, door, warm: .4 * door + .6 * heal, gold, heal, shine, clear: heal, bright: heal * .4,
    ref: { kneel, armL: { a: 'down', b: 'duaUp', t: kneel }, armR: { a: 'down', b: 'duaUp', t: kneel }, handL: kneel > .5 ? 'palm' : 'fist', handR: kneel > .5 ? 'palm' : 'fist', coolA: .35 * (1 - door * .6), light: lc => lightLinear(lc, -300, 0, 200, 0, '#FFE0A8', .35 * door, 0) },
    man: { kneel, armL: { a: 'down', b: [-96, -62], t: kneel }, armR: { a: 'down', b: [96, -62], t: kneel }, handL: kneel > .5 ? 'open' : 'fist', handR: kneel > .5 ? 'open' : 'fist', coolA: .3 * (1 - door * .7), light: lc => lightLinear(lc, -300, 0, 100, 0, '#FFE0A8', .5 * door, 0) },
    after: g => {
      if (dot > 0) {
        const y = REF.y + (-318 + 118 * kneel + 66) * REF.s;
        glow(g, REF.x - 8, y, 50, '#000000', .6 * dot, 'source-over');
        circle(g, REF.x - 8, y, 13 * dot, 'rgba(6,6,10,.95)');
      }
    },
  });
}

// ============================================================
// 13  Schluss: der blanke Spiegel im Morgenlicht
// ============================================================
function scOutro(c, t) {
  const up = at(t, K.sei_p - .3, 1.2, E.inOut);
  const end = at(t, K.teile - .2, 1.4, E.inOut);
  mirrorScene(c, t, {
    z: lerp(1.0, 1.05, prog(t, K.sei_p, VM_DURATION, E.sine)), door: 1, morning: .7, warm: 1, heal: 1, clear: 1, bright: .4,
    ref: { kneel: 1 - up, light: lc => lightLinear(lc, -300, 0, 200, 0, '#FFE0A8', .35, 0), coolA: .1 },
    man: { kneel: 1 - up, coolA: .08, light: lc => lightLinear(lc, -300, 0, 100, 0, '#FFE0A8', .5, 0) },
    after: g => {
      const ks = [K.sei, K.bund2, K.versprechen2, K.edel];
      ks.forEach((k, i) => {
        const a = at(t, k - .15, .6) * (1 - end);
        medallion(g, 610 + (i % 2) * 180, 1010 + Math.floor(i / 2) * 190, 64, i, a, 1, t);
      });
    },
  });
  if (end > 0) { glow(c, 540, 960, 1100, '#FFF0C8', .35 * end); c.fillStyle = `rgba(255,244,220,${.12 * end})`; c.fillRect(0, 0, W, H); }
}
