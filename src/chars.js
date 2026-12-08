'use strict';
// ------------------------------------------------------------
//  Figuren: der Bruder (vorne / hinten / seitlich im Gebet),
//  andere Menschen, die große Hand und die glühende Kohle
// ------------------------------------------------------------
const PAL = {
  skin: '#C89679', skinLt: '#DDB094', skinSh: '#A5765D',
  beard: '#2C201A', hair: '#2A211D', kufi: '#F8F5EE', kufiSh: '#DDD7CB',
  thobe: '#F1ECE2', thobeSh: '#D2C9B8', thobeDk: '#B8AE9C', sandal: '#3B3540',
  mat: '#2F6B55', matLt: '#3F8A6E', matGold: '#D9B45A',
};

// 2-Glieder-IK: Ellbogen zeigt nach außen (outward: -1 links, +1 rechts)
function ik(sx, sy, tx, ty, a, b, outward) {
  let dx = tx - sx, dy = ty - sy;
  let d = Math.hypot(dx, dy);
  const maxd = (a + b) * .998;
  if (d > maxd) { tx = sx + dx / d * maxd; ty = sy + dy / d * maxd; dx = tx - sx; dy = ty - sy; d = maxd; }
  // Hand nahe an der Schulter (vor der Brust): Ellbogen hängt nach unten, Unterarm verkürzt (zeigt zur Kamera)
  if (d < a * 1.02) return [sx + outward * 12, sy + a * .94, tx, ty];
  d = Math.max(d, Math.abs(a - b) + 2);
  const base = Math.atan2(dy, dx);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const e1x = sx + Math.cos(base + al) * a, e1y = sy + Math.sin(base + al) * a;
  const e2x = sx + Math.cos(base - al) * a, e2y = sy + Math.sin(base - al) * a;
  const s1 = e1x * outward + e1y * 2.2, s2 = e2x * outward + e2y * 2.2;
  return s1 > s2 ? [e1x, e1y, tx, ty] : [e2x, e2y, tx, ty];
}

// Arm-Posen relativ zur Schulterlinie (x im Körperraum, y relativ zu shoulderY)
const POSE = {
  down: s => [s * 62, 196],
  ember: s => [-16, 78],
  emberUp: s => [-20, -6],
  emberHigh: s => [-34, -120],
  stop: s => [s * 100, -36],
  phone: s => [26, 70],
  heart: s => [s * -4, 50],
  dua: s => [s * 46, 66],
  duaUp: s => [s * 40, 24],
  fold: s => [s * -14, 52],
  carry: s => [s * 70, -30],
  bread: s => [s * 36, 96],
  reach: s => [s * 150, 64],
  push: s => [s * 150, 22],
  hip: s => [s * 92, 120],
  wave: s => [s * 120, -86],
  point: s => [s * 165, 8],
};
function poseTarget(p, side) {
  if (!p) p = 'down';
  if (typeof p === 'string') return POSE[p](side);
  if (Array.isArray(p)) return p;
  // Mischung zweier Posen {a,b,t}
  const A = poseTarget(p.a, side), B = poseTarget(p.b, side);
  return [lerp(A[0], B[0], p.t), lerp(A[1], B[1], p.t)];
}

function drawArm(ctx, sx, sy, tx, ty, outward, col, colSh, skin, w = 30, hand = 'fist') {
  const [ex, ey, hx, hy] = ik(sx, sy, tx, ty, 100, 94, outward);
  polyline(ctx, [[sx, sy], [ex, ey], [hx, hy]], w + 6, colSh);
  polyline(ctx, [[sx, sy], [ex, ey], [hx, hy]], w, col);
  // Ärmelende
  const ang = Math.atan2(hy - ey, hx - ex);
  if (hand === 'open') {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang + Math.PI / 2);
    ellipse(ctx, 0, 6, 15, 18, skin);
    for (let i = 0; i < 4; i++) capsule(ctx, -9 + i * 6, 0, -10 + i * 6.6, 22 + (i === 1 || i === 2 ? 4 : 0), 6, skin);
    capsule(ctx, 12, 10, 20, -2, 7, skin);
    ctx.restore();
  } else if (hand === 'palm') {
    // Bittgebet: Handflächen zum eigenen Gesicht/Himmel → von vorne sieht man die Handrücken.
    // Finger in Unterarmrichtung, Daumen außen, Fingernägel sichtbar.
    const back = mixHex(skin, '#000000', .07);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang + Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const fx = -10.5 + i * 7, tx = -11 + i * 7.3, ty = -33 - (i === 1 || i === 2 ? 3 : 0) + (i === 3 ? 3 : 0);
      capsule(ctx, fx, -14, tx, ty, 6.8, back);
      ellipse(ctx, tx, ty + 2.5, 2.4, 3.2, rgba('#EBCBB6', .85));           // Fingernagel
      ctx.strokeStyle = rgba(PAL.skinSh, .5); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(fx - 2.4, -19); ctx.lineTo(fx + 2.4, -19); ctx.stroke();   // Knöchelfalte
    }
    ellipse(ctx, 0, -5, 15.5, 16.5, back);
    capsule(ctx, outward * 13, 1, outward * 20, -14, 6.8, back);               // Daumen außen
    ellipse(ctx, outward * 20, -12, 2.2, 3, rgba('#EBCBB6', .8));
    // Knöchel + Sehnen auf dem Handrücken
    ctx.strokeStyle = rgba(PAL.skinSh, .45); ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) { ctx.moveTo(-10.5 + i * 7, -15); ctx.lineTo(-6 + i * 4, 4); }
    ctx.stroke();
    ctx.strokeStyle = rgba(PAL.skinSh, .7); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -5, 16, Math.PI * .15, Math.PI * .85); ctx.stroke();
    ctx.restore();
  } else if (hand === 'cup') {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.beginPath();
    ctx.ellipse(0, -2, 17, 12, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    ellipse(ctx, 0, -2, 15, 4, PAL.skinSh);
    ctx.restore();
  } else {
    circle(ctx, hx, hy, 13.5, skin);
    circle(ctx, hx - 3, hy - 3, 8, rgba(PAL.skinLt, .35));
  }
  return [hx, hy, ex, ey];
}

// ---------------- Die glühende Kohle ----------------
function drawEmberBody(ctx, x, y, r, t, power = 1, seed = 3) {
  const fl = .82 + .18 * fbm(t * 3.1, seed) + .06 * Math.sin(t * 17 + seed);
  const n = 11;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(seed * .7);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    const rr = r * (.78 + rnd(i, seed) * .32) * (i % 2 ? 1 : .94);
    const px = Math.cos(a) * rr * 1.12, py = Math.sin(a) * rr * .86;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * .15, -r * .2, 0, 0, 0, r * 1.15);
  const p = clamp(power * fl, 0, 1.4);
  g.addColorStop(0, mix('#6b2a12', '#FFF1C2', clamp(p)));
  g.addColorStop(.35, mix('#4a1a0c', '#FFB13B', clamp(p)));
  g.addColorStop(.72, mix('#2e100a', '#E5491A', clamp(p)));
  g.addColorStop(1, mix('#1d0a06', '#7A1C0E', clamp(p)));
  ctx.fillStyle = g;
  ctx.fill();
  // dunkle Kohle-Schollen
  for (let i = 0; i < 4; i++) {
    const a = rnd(i, seed + 9) * TAU, d = r * (.3 + rnd(i, seed + 10) * .45);
    ctx.save();
    ctx.translate(Math.cos(a) * d, Math.sin(a) * d * .8);
    ctx.rotate(rnd(i, seed + 11) * 3);
    ellipse(ctx, 0, 0, r * (.22 + rnd(i, seed + 12) * .18), r * .12, rgba('#2a0d07', .55 * clamp(1.1 - p * .4)));
    ctx.restore();
  }
  // glühende Risse
  ctx.strokeStyle = `rgba(255,236,170,${.55 * clamp(p)})`;
  ctx.lineWidth = Math.max(1, r * .06);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = rnd(i, seed + 20) * TAU;
    ctx.moveTo(Math.cos(a) * r * .1, Math.sin(a) * r * .1);
    ctx.lineTo(Math.cos(a + .4) * r * .55, Math.sin(a + .4) * r * .45);
    ctx.lineTo(Math.cos(a + .1) * r * .8, Math.sin(a + .1) * r * .6);
  }
  ctx.stroke();
  ctx.restore();
}
function drawEmberGlow(ctx, x, y, r, t, power = 1, seed = 3) {
  const fl = .85 + .15 * fbm(t * 2.3, seed + 4);
  const p = power * fl;
  glow(ctx, x, y, r * 16 * (.7 + .3 * p), '#FF5A14', .16 * p);
  glow(ctx, x, y, r * 7 * (.8 + .2 * p), '#FF8A2A', .38 * p);
  glow(ctx, x, y, r * 2.6, '#FFD27A', .5 * p);
}
function drawEmber(ctx, x, y, r, t, power = 1, o = {}) {
  const seed = o.seed || 3;
  if (o.shimmer) heatShimmer(ctx, x, y - r, r, t, power);
  drawEmberGlow(ctx, x, y, r, t, power, seed);
  drawEmberBody(ctx, x, y, r, t, power, seed);
  glow(ctx, x, y, r * 1.6, '#FFC768', .35 * power);
  if (o.sparks !== false && power > .15) {
    sparks(ctx, t, x, y - r * .4, o.nsparks || 10, seed + 50,
      { rise: r * (o.rise || 14), spread: r * 1.4, size: Math.max(1.6, r * .14), life: 1.4, a: clamp(power), wind: o.wind || 0 });
  }
}
function heatShimmer(ctx, x, y, r, t, p) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = Math.max(1.5, r * .08);
  for (let i = 0; i < 4; i++) {
    const ph = (t * .6 + i / 4) % 1;
    ctx.strokeStyle = `rgba(255,190,120,${.06 * p * Math.sin(ph * Math.PI)})`;
    ctx.beginPath();
    const x0 = x + (i - 1.5) * r * .5;
    for (let k = 0; k <= 12; k++) {
      const yy = y - ph * r * 6 - k * r * .35;
      const xx = x0 + Math.sin(k * .9 + t * 5 + i) * r * .25;
      k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------- Der Bruder (vorne / hinten) ----------------
// o: t, armL, armR, ember(power), back, kneel, walk(phase|null), headTilt, headTurn, light(fn), handL/handR('fist'|'open'|'cup')
function drawBro(ctx, x, y, s, o = {}) {
  const t = o.t || 0;
  const k = o.kneel || 0;
  const walking = o.walk != null;
  const ph = walking ? o.walk : 0;
  const bob = walking ? -Math.abs(Math.sin(ph)) * 7 : (o.breath ? Math.sin(t * 1.6) * 1.5 : 0);
  const sway = walking ? Math.sin(ph) * 7 : 0;
  const shoulderY = -318 + 118 * k + bob;
  const neckY = shoulderY - 18;
  const headY = shoulderY - 56;
  const hw = 64 + 34 * k;
  const back = !!o.back;
  const shL = [-48, shoulderY + 14], shR = [48, shoulderY + 14];
  const tL = poseTarget(o.armL || 'down', -1), tR = poseTarget(o.armR || 'down', 1);
  const handL = [tL[0], shoulderY + tL[1]], handR = [tR[0], shoulderY + tR[1]];
  if (back) { handL[0] = handL[0]; }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (o.lean) ctx.rotate(o.lean);
  // Schatten am Boden
  if (o.shadow !== false) ellipse(ctx, 0, -2, 92 + 30 * k, 15, 'rgba(8,6,20,.32)');

  const body = c => {
    // Füße
    if (k < .5) {
      const lift = walking ? Math.max(0, Math.sin(ph)) * 8 : 0, lift2 = walking ? Math.max(0, -Math.sin(ph)) * 8 : 0;
      ellipse(c, -20, -6 - lift, 18, 8, PAL.sandal);
      ellipse(c, 20, -6 - lift2, 18, 8, PAL.sandal);
    }
    // Arme hinter dem Körper (bei Rückenansicht vorne liegende Hände sind verdeckt)
    if (back) {
      drawArm(c, shL[0], shL[1], handL[0], handL[1], -1, PAL.thobe, PAL.thobeSh, PAL.skin, 30, o.handL || 'fist');
      drawArm(c, shR[0], shR[1], handR[0], handR[1], 1, PAL.thobe, PAL.thobeSh, PAL.skin, 30, o.handR || 'fist');
    }
    // Gewand
    c.beginPath();
    c.moveTo(-18, neckY + 2);
    c.quadraticCurveTo(-46, neckY + 3, -55, shoulderY + 18);
    c.lineTo(-hw + sway, -9);
    c.quadraticCurveTo(-hw + sway, -2, -hw + 12 + sway, -2);
    c.lineTo(hw - 12 + sway, -2);
    c.quadraticCurveTo(hw + sway, -2, hw + sway, -9);
    c.lineTo(55, shoulderY + 18);
    c.quadraticCurveTo(46, neckY + 3, 18, neckY + 2);
    c.closePath();
    const g = c.createLinearGradient(-hw, 0, hw, 0);
    g.addColorStop(0, '#F7F3EB'); g.addColorStop(.55, PAL.thobe); g.addColorStop(1, PAL.thobeSh);
    c.fillStyle = g;
    c.fill();
    // Faltenwurf
    c.strokeStyle = rgba(PAL.thobeDk, .35);
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(20 + sway * .3, shoulderY + 140); c.quadraticCurveTo(30 + sway * .6, -80, 34 + sway, -6);
    c.moveTo(-26 + sway * .3, shoulderY + 170); c.quadraticCurveTo(-30 + sway * .6, -90, -34 + sway, -6);
    c.stroke();
    if (!back) {
      // Kragen + Knopfleiste
      c.strokeStyle = rgba(PAL.thobeDk, .6);
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(-17, neckY + 3); c.quadraticCurveTo(0, neckY + 15, 17, neckY + 3);
      c.moveTo(0, neckY + 12); c.lineTo(0, neckY + 96);
      c.stroke();
      for (let i = 0; i < 3; i++) circle(c, 0, neckY + 30 + i * 24, 2.6, rgba(PAL.thobeDk, .8));
    } else {
      c.strokeStyle = rgba(PAL.thobeDk, .25);
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, neckY + 10); c.lineTo(sway * .5, -8); c.stroke();
    }
    // Hals
    c.fillStyle = back ? PAL.skinSh : PAL.skin;
    c.fillRect(-12, neckY - 12, 24, 16);
    // Kopf
    c.save();
    c.translate(0, neckY);
    c.rotate(o.headTilt || 0);
    c.translate(0, -neckY);
    const turn = (o.headTurn || 0) * 7;
    if (back) {
      circle(c, 0, headY, 36, PAL.hair);
      ellipse(c, 0, headY + 28, 20, 10, PAL.skinSh);
    } else {
      const hg = c.createRadialGradient(-12, headY - 10, 4, 0, headY, 40);
      hg.addColorStop(0, PAL.skinLt); hg.addColorStop(1, PAL.skin);
      circle(c, 0, headY, 36, hg);
      // Bart
      c.beginPath();
      c.moveTo(-35 + turn * .4, headY - 2);
      c.bezierCurveTo(-35 + turn * .4, headY + 38, -16 + turn, headY + 52, turn, headY + 52);
      c.bezierCurveTo(16 + turn, headY + 52, 35 + turn * .4, headY + 38, 35 + turn * .4, headY - 2);
      c.bezierCurveTo(27 + turn, headY + 16, 14 + turn, headY + 21, turn, headY + 20);
      c.bezierCurveTo(-14 + turn, headY + 21, -27 + turn, headY + 16, -35 + turn * .4, headY - 2);
      c.closePath();
      c.fillStyle = PAL.beard;
      c.fill();
    }
    // Kufi
    c.beginPath();
    c.ellipse(turn * .3, headY - 9, 38, 31, 0, Math.PI, TAU);
    c.closePath();
    c.fillStyle = PAL.kufi;
    c.fill();
    c.fillStyle = PAL.kufiSh;
    c.fillRect(-38 + turn * .3, headY - 11, 76, 5);
    c.restore();
    // Arme vorne
    if (!back) {
      o._hR = drawArm(c, shR[0], shR[1], handR[0], handR[1], 1, PAL.thobe, PAL.thobeSh, PAL.skin, 30, o.handR || 'fist');
      o._hL = drawArm(c, shL[0], shL[1], handL[0], handL[1], -1, PAL.thobe, PAL.thobeSh, PAL.skin, 30, o.handL || 'fist');
    }
    if (o.extra) o.extra(c, { handL, handR, headY, shoulderY });
  };

  const ember = o.ember || 0;
  const eL = o.emberAt || handL;
  const emberPos = [eL[0], eL[1] - 16];
  litDraw(ctx, body, lc => {
    // kühles Mond-/Umgebungslicht von rechts oben, warm von der Kohle
    if (o.cool !== false) lightLinear(lc, -100, -300, 120, 0, o.coolCol || '#1a2460', 0, o.coolA == null ? .28 : o.coolA);
    if (ember > 0 && !back) lightRadial(lc, emberPos[0], emberPos[1], 230, '#FF8A3A', .55 * clamp(ember, 0, 1.3));
    if (ember > 0 && back) lightRadial(lc, 0, shoulderY + 40, 260, '#FF8A3A', .22 * clamp(ember, 0, 1.3));
    if (o.light) o.light(lc, { handL, handR, headY, shoulderY });
  });
  if (ember > 0 && !back) drawEmber(ctx, emberPos[0], emberPos[1], o.emberR || 13, t, ember, { seed: 5, nsparks: 8, rise: 16, wind: o.wind || 0 });
  if (ember > 0 && back) glow(ctx, 0, shoulderY + 60, 220, '#FF7A2A', .25 * ember);
  if (o.after) o.after(ctx, { handL, handR, headY, shoulderY, emberPos });
  ctx.restore();
  return { emberPos, handL, handR, headY, shoulderY };
}

// ---------------- Der Bruder im Gebet (Seitenansicht) ----------------
const PRAYER = [
  // 0 Qiyam (Hände auf der Brust)
  { ank: [-4, -12], knee: [-2, -112], hip: [-6, -200], sh: [0, -318], head: [8, -366], el: [26, -246], hand: [40, -280] },
  // 1 Ruku'
  { ank: [-4, -12], knee: [2, -112], hip: [-26, -196], sh: [104, -214], head: [150, -222], el: [58, -150], hand: [16, -118] },
  // 2 I'tidal (stehend, Arme seitlich)
  { ank: [-4, -12], knee: [-2, -112], hip: [-6, -200], sh: [0, -318], head: [8, -366], el: [6, -226], hand: [10, -140] },
  // 3 Sujud
  { ank: [-56, -14], knee: [40, -18], hip: [-4, -96], sh: [112, -66], head: [150, -38], el: [100, -30], hand: [134, -10] },
];
function drawBroSide(ctx, x, y, s, p, o = {}) {
  const i0 = Math.floor(clamp(p, 0, 3)), i1 = Math.min(3, i0 + 1), f = smooth(clamp(p, 0, 3) - i0);
  const A = PRAYER[i0], B = PRAYER[i1];
  const J = {};
  for (const key in A) J[key] = [lerp(A[key][0], B[key][0], f), lerp(A[key][1], B[key][1], f)];
  const skirt = 1 - clamp(p - 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 30, -2, 120, 14, 'rgba(8,6,20,.3)');
  litDraw(ctx, c => {
    // Fuß
    ellipse(c, J.ank[0] + 12, -6, 22, 8, PAL.sandal);
    // Bein
    polyline(c, [J.ank, J.knee, J.hip], 54, PAL.thobeSh);
    polyline(c, [J.ank, J.knee, J.hip], 48, PAL.thobe);
    // Rock des Gewandes
    if (skirt > .02) {
      c.save();
      c.globalAlpha = skirt;
      c.beginPath();
      c.moveTo(J.hip[0] - 34, J.hip[1]);
      c.lineTo(J.hip[0] + 34, J.hip[1]);
      c.lineTo(J.ank[0] + 46, -4);
      c.lineTo(J.ank[0] - 40, -4);
      c.closePath();
      c.fillStyle = PAL.thobe;
      c.fill();
      c.restore();
    }
    // Rumpf
    polyline(c, [J.hip, J.sh], 90, PAL.thobeSh);
    polyline(c, [J.hip, J.sh], 82, PAL.thobe);
    // Kopf (ausgerichtet entlang Hals)
    const ang = Math.atan2(J.head[1] - J.sh[1], J.head[0] - J.sh[0]) + Math.PI / 2;
    c.save();
    c.translate(J.head[0], J.head[1]);
    c.rotate(ang);
    circle(c, 0, 0, 34, PAL.skin);
    c.beginPath();
    c.moveTo(34, -2);
    c.bezierCurveTo(34, 30, 10, 48, -6, 40);
    c.bezierCurveTo(-4, 30, 8, 16, 2, 6);
    c.bezierCurveTo(14, 10, 26, 6, 34, -2);
    c.closePath();
    c.fillStyle = PAL.beard;
    c.fill();
    c.beginPath();
    c.ellipse(-2, -8, 36, 29, 0, Math.PI, TAU);
    c.closePath();
    c.fillStyle = PAL.kufi;
    c.fill();
    c.restore();
    // Arm
    polyline(c, [J.sh, J.el, J.hand], 34, PAL.thobeSh);
    polyline(c, [J.sh, J.el, J.hand], 28, PAL.thobe);
    circle(c, J.hand[0], J.hand[1], 13, PAL.skin);
  }, lc => {
    lightLinear(lc, -200, -400, 200, 0, '#1a2460', 0, .2);
    if (o.warm) lightRadial(lc, J.sh[0] + 20, J.sh[1] + 40, 300, '#FFB45A', .35 * o.warm);
  });
  if (o.warm) glow(ctx, J.sh[0] + 10, J.sh[1] + 50, 200, '#FF9A3A', .22 * o.warm);
  ctx.restore();
  return J;
}

// ---------------- Andere Menschen ----------------
// o: shirt, pants, skin, hair, style('short'|'cap'|'beanie'|'long'|'bun'), back, armL, armR, phone, headDown(0..1), walk, t, hood
function drawPerson(ctx, x, y, s, o = {}) {
  const t = o.t || 0;
  const walking = o.walk != null;
  const ph = walking ? o.walk : 0;
  const bob = walking ? -Math.abs(Math.sin(ph)) * 7 : 0;
  const shoulderY = -306 + bob + (o.headDown || 0) * 4;
  const headY = shoulderY - 52 + (o.headDown || 0) * 10;
  const shirt = o.shirt || '#5B6B8C', shirtSh = mixHex(shirt, '#000000', .25);
  const pants = o.pants || '#2E3446', skin = o.skin || PAL.skin, hair = o.hair || '#241c18';
  const back = !!o.back;
  const tL = poseTarget(o.armL || 'down', -1), tR = poseTarget(o.armR || 'down', 1);
  const handL = [tL[0], shoulderY + tL[1]], handR = [tR[0], shoulderY + tR[1]];
  const shL = [-46, shoulderY + 14], shR = [46, shoulderY + 14];
  const phonePos = o.phone ? (o.phone === 'L' ? handL : handR) : null;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (o.shadow !== false) ellipse(ctx, 0, -2, 80, 13, 'rgba(8,6,20,.3)');
  const body = c => {
    // Beine
    const sw = walking ? Math.sin(ph) * 16 : 0;
    const lift = walking ? Math.max(0, Math.sin(ph)) * 10 : 0, lift2 = walking ? Math.max(0, -Math.sin(ph)) * 10 : 0;
    polyline(c, [[-22, -176], [-24 + sw, -6 - lift]], 40, pants);
    polyline(c, [[22, -176], [24 - sw, -6 - lift2]], 40, mixHex(pants, '#000000', .12));
    ellipse(c, -26 + sw, -6 - lift, 22, 9, '#1c1b22');
    ellipse(c, 26 - sw, -6 - lift2, 22, 9, '#1c1b22');
    if (back) {
      drawArm(c, shL[0], shL[1], handL[0], handL[1], -1, shirt, shirtSh, skin, 28);
      drawArm(c, shR[0], shR[1], handR[0], handR[1], 1, shirt, shirtSh, skin, 28);
    }
    // Oberkörper
    c.beginPath();
    c.moveTo(-20, shoulderY - 4);
    c.quadraticCurveTo(-48, shoulderY - 2, -54, shoulderY + 22);
    c.lineTo(-48, -164);
    c.quadraticCurveTo(-48, -152, -36, -152);
    c.lineTo(36, -152);
    c.quadraticCurveTo(48, -152, 48, -164);
    c.lineTo(54, shoulderY + 22);
    c.quadraticCurveTo(48, shoulderY - 2, 20, shoulderY - 4);
    c.closePath();
    const g = c.createLinearGradient(-54, 0, 54, 0);
    g.addColorStop(0, mixHex(shirt, '#ffffff', .12)); g.addColorStop(1, shirtSh);
    c.fillStyle = g;
    c.fill();
    if (o.hood) {
      c.beginPath();
      c.ellipse(0, shoulderY - 2, 34, 14, 0, 0, Math.PI);
      c.fillStyle = shirtSh; c.fill();
    }
    if (o.jacket && !back) {
      c.strokeStyle = rgba('#000000', .25); c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, shoulderY); c.lineTo(0, -154); c.stroke();
      c.fillStyle = o.jacket; c.fillRect(-10, shoulderY + 2, 20, 120);
    }
    // Hals + Kopf
    c.fillStyle = back ? mixHex(skin, '#000000', .2) : skin;
    c.fillRect(-11, shoulderY - 16, 22, 16);
    c.save();
    c.translate(0, shoulderY - 10);
    c.rotate(o.headTilt || 0);
    c.translate(0, -(shoulderY - 10));
    const st = o.style || 'short';
    if (back) {
      circle(c, 0, headY, 34, hair);
      if (st === 'long') { rrect(c, -34, headY - 4, 68, 74, 20); c.fillStyle = hair; c.fill(); }
      if (st === 'bun') circle(c, 0, headY - 36, 14, hair);
    } else {
      circle(c, 0, headY, 34, skin);
      const down = o.headDown || 0;
      c.beginPath();
      c.ellipse(0, headY - 4 + down * 4, 36.5, 30 + down * 9, 0, Math.PI, TAU);
      c.closePath();
      c.fillStyle = hair;
      c.fill();
      // seitliche Haare
      ellipse(c, -30, headY - 2, 7, 14 + down * 4, hair);
      ellipse(c, 30, headY - 2, 7, 14 + down * 4, hair);
      if (st === 'long') {
        rrect(c, -38, headY - 14, 14, 70, 7); c.fill();
        rrect(c, 24, headY - 14, 14, 70, 7); c.fill();
      }
      if (st === 'bun') circle(c, 0, headY - 38, 14, hair);
    }
    if (st === 'cap') {
      c.beginPath(); c.ellipse(0, headY - 12, 37, 28, 0, Math.PI, TAU); c.closePath();
      c.fillStyle = o.capCol || '#B8423A'; c.fill();
      if (!back) { c.beginPath(); c.ellipse(0, headY - 12, 44, 8, 0, 0, Math.PI); c.fill(); }
    }
    if (st === 'beanie') {
      c.beginPath(); c.ellipse(0, headY - 8, 37, 34, 0, Math.PI, TAU); c.closePath();
      c.fillStyle = o.capCol || '#3E5C76'; c.fill();
      c.fillStyle = mixHex(o.capCol || '#3E5C76', '#000000', .2); c.fillRect(-37, headY - 12, 74, 8);
    }
    c.restore();
    if (!back) {
      drawArm(c, shR[0], shR[1], handR[0], handR[1], 1, shirt, shirtSh, skin, 28, o.handR || 'fist');
      drawArm(c, shL[0], shL[1], handL[0], handL[1], -1, shirt, shirtSh, skin, 28, o.handL || 'fist');
    }
    if (phonePos && !back) {
      rrect(c, phonePos[0] - 13, phonePos[1] - 30, 26, 44, 5);
      c.fillStyle = '#111318'; c.fill();
      rrect(c, phonePos[0] - 10, phonePos[1] - 27, 20, 36, 3);
      c.fillStyle = o.screenCol || '#8FD0FF'; c.fill();
    }
    if (o.extra) o.extra(c, { handL, handR, headY, shoulderY });
  };
  if (o.flat) {
    body(ctx);
  } else {
    litDraw(ctx, body, lc => {
      lightLinear(lc, -100, -300, 120, 0, o.coolCol || '#141c4a', 0, o.coolA == null ? .3 : o.coolA);
      if (phonePos && !back) {
        lightRadial(lc, phonePos[0], phonePos[1] - 60, 170, o.screenCol || '#7CC4FF', .55);
      }
      if (o.light) o.light(lc, { handL, handR, headY, shoulderY });
    }, o.alpha == null ? 1 : o.alpha);
  }
  if (phonePos && !back) glow(ctx, phonePos[0], phonePos[1] - 10, 90, o.screenCol || '#7CC4FF', .3);
  ctx.restore();
  return { handL, handR, headY, shoulderY };
}

// ---------------- Große Hand (Ich-Perspektive) ----------------
// Die Kohle liegt in der hohlen Hand. Die Finger kommen von oben und krümmen sich über die Glut
// (Fingernägel zum Betrachter), der Daumen legt sich von links darum, der Handballen trägt sie
// von unten. close: 0 = locker umfasst (Kohle gut sichtbar) … 1 = Faust (Licht dringt durch die Spalten)
const FINGERS = [
  // x: Lage am Knöchel, top: höchster Punkt (gebeugtes Mittelgelenk), w: Breite, tip: Fingerspitze (x-Versatz, y bei close 0/1)
  { x: -84, top: -168, w: 60, dx: 9, tip0: -78, tip1: 66 },
  { x: -25, top: -186, w: 64, dx: 3, tip0: -86, tip1: 74 },
  { x: 35, top: -178, w: 61, dx: -4, tip0: -80, tip1: 70 },
  { x: 90, top: -152, w: 52, dx: -11, tip0: -62, tip1: 58 },
];
function fingerPath(cx, x0, y0, x1, y1, w) {
  // Kapsel von (x0,y0) oben nach (x1,y1) unten mit runden Enden
  const a = Math.atan2(y1 - y0, x1 - x0), r = w / 2;
  cx.beginPath();
  cx.arc(x0, y0, r, a + Math.PI / 2, a - Math.PI / 2);
  cx.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2);
  cx.closePath();
}
function drawHand(ctx, x, y, s, o = {}) {
  const t = o.t || 0, c = clamp(o.close || 0), heat = o.heat || 0;
  const tr = (o.tremble || 0) * 5;
  const emberR = o.emberR || 64;
  const ember = o.ember || 0;
  const emberPos = [4, 4];
  const [EX, EY] = emberPos;
  const cc = c;
  ctx.save();
  ctx.translate(x + Math.sin(t * 43) * tr + Math.sin(t * 27) * tr * .6, y + Math.cos(t * 37) * tr * .5);
  ctx.scale(s, s);
  ctx.rotate(o.rot || 0);
  const OUT = '#7E5240';
  // ---- hinten: Unterarm, Ärmel, Handfläche (die Mulde, in der die Kohle liegt)
  const back = cx => {
    cx.lineJoin = 'round';
    // Unterarm
    cx.beginPath();
    cx.moveTo(-112, 170); cx.lineTo(-150, 1000); cx.lineTo(150, 1000); cx.lineTo(112, 170); cx.closePath();
    cx.fillStyle = PAL.skin; cx.fill();
    // Handfläche (innen, Mulde)
    cx.beginPath();
    cx.moveTo(-118, 190);
    cx.bezierCurveTo(-168, 110, -150, -40, -108, -116);
    cx.bezierCurveTo(-70, -140, 70, -140, 104, -110);
    cx.bezierCurveTo(150, -40, 160, 110, 118, 190);
    cx.closePath();
    const pg = cx.createRadialGradient(EX, EY, 20, EX, EY + 20, 170);
    pg.addColorStop(0, '#8E553E'); pg.addColorStop(.6, '#A8725A'); pg.addColorStop(1, PAL.skin);
    cx.fillStyle = pg; cx.fill();
    cx.strokeStyle = OUT; cx.lineWidth = 5; cx.stroke();
    // Ärmel (Gewand)
    cx.beginPath();
    cx.moveTo(-168, 360); cx.lineTo(-196, 1010); cx.lineTo(196, 1010); cx.lineTo(168, 360);
    cx.quadraticCurveTo(0, 382, -168, 360);
    cx.closePath();
    const sg = cx.createLinearGradient(-190, 0, 190, 0);
    sg.addColorStop(0, '#F4EFE6'); sg.addColorStop(1, '#CFC5B3');
    cx.fillStyle = sg; cx.fill();
    cx.strokeStyle = rgba(PAL.thobeDk, .6); cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(-170, 402); cx.quadraticCurveTo(0, 424, 170, 402); cx.stroke();
  };
  // Fingerspitzen-Positionen (auch für das Licht in den Spalten)
  const F = FINGERS.map((f, i) => {
    const k = clamp(cc * (1.04 - i * .02) + (i === 3 ? .04 : 0));
    const tipY = lerp(f.tip0, f.tip1, k);
    const tipX = f.x + f.dx * (1 + k * .8);
    const topY = f.top + k * 22;                       // beim Zudrücken rollt der Knöchel etwas nach vorn
    return { ...f, tipX, tipY, topY, k };
  });
  // Daumen: liegt links an der Kohle und legt sich beim Zudrücken quer über die Fingerspitzen
  const th = {
    b: [-116, 178],
    j: [lerp(-156, -142, cc), lerp(46, 70, cc)],
    tip: [lerp(-100, 6, cc), lerp(-44, 46, cc)],
  };
  // ---- vorne: Handballen-Rand, Finger, Daumen
  const front = cx => {
    cx.lineJoin = 'round'; cx.lineCap = 'round';
    // Handballen: der vordere Rand der Mulde verdeckt den unteren Teil der Kohle
    cx.beginPath();
    cx.moveTo(-150, -4);
    cx.bezierCurveTo(-110, 66, 70, 82, 142, -30);
    cx.bezierCurveTo(166, 60, 160, 140, 118, 196);
    cx.lineTo(-118, 196);
    cx.bezierCurveTo(-170, 120, -170, 40, -150, -4);
    cx.closePath();
    const hg = cx.createLinearGradient(0, 40, 0, 200);
    hg.addColorStop(0, '#D7A889'); hg.addColorStop(1, PAL.skin);
    cx.fillStyle = hg; cx.fill();
    cx.strokeStyle = OUT; cx.lineWidth = 5;
    cx.beginPath(); cx.moveTo(-150, -4); cx.bezierCurveTo(-110, 66, 70, 82, 142, -30); cx.stroke();
    // Handlinien auf dem Ballen
    cx.strokeStyle = rgba('#93624A', .45); cx.lineWidth = 3.2;
    cx.beginPath();
    cx.moveTo(-96, 112); cx.quadraticCurveTo(-20, 150, 70, 104);
    cx.moveTo(-40, 96); cx.quadraticCurveTo(-60, 140, -30, 182);
    cx.stroke();
    // Finger (von außen nach innen gezeichnet, damit sich die Ränder sauber überlappen)
    [3, 0, 2, 1].forEach(i => {
      const f = F[i];
      // dunkle Kontur
      fingerPath(cx, f.x, f.topY, f.tipX, f.tipY, f.w + 9);
      cx.fillStyle = OUT; cx.fill();
      fingerPath(cx, f.x, f.topY, f.tipX, f.tipY, f.w);
      const g = cx.createLinearGradient(0, f.topY - f.w / 2, 0, f.tipY + f.w / 2);
      g.addColorStop(0, '#B98466'); g.addColorStop(.45, i % 2 ? '#CC9A7C' : PAL.skin); g.addColorStop(1, '#D9AA8B');
      cx.fillStyle = g; cx.fill();
      // seitlicher Glanz
      cx.save();
      fingerPath(cx, f.x, f.topY, f.tipX, f.tipY, f.w); cx.clip();
      cx.globalAlpha = .35;
      capsule(cx, f.x - f.w * .2, f.topY, f.tipX - f.w * .2, f.tipY - f.w * .1, f.w * .22, '#F0CDB2');
      cx.restore();
      // Knöchel (gebeugtes Mittelgelenk oben)
      cx.strokeStyle = rgba('#8F5F48', .55); cx.lineWidth = 2.6;
      cx.beginPath();
      cx.arc(f.x, f.topY + f.w * .42, f.w * .24, Math.PI * 1.22, Math.PI * 1.78);
      const kx = f.x + Math.cos(Math.PI * 1.25) * f.w * .17, ky = f.topY + f.w * .62 + Math.sin(Math.PI * 1.25) * f.w * .17;
      cx.moveTo(kx, ky);
      cx.arc(f.x, f.topY + f.w * .62, f.w * .17, Math.PI * 1.25, Math.PI * 1.75);
      cx.stroke();
      // Falte am Endgelenk
      const my = lerp(f.topY, f.tipY, .56), mx = lerp(f.x, f.tipX, .56);
      cx.beginPath(); cx.moveTo(mx - f.w * .26, my); cx.quadraticCurveTo(mx, my + 5, mx + f.w * .26, my); cx.stroke();
      // Fingernagel (die Fingerspitze zeigt nach unten zur Kohle)
      const ny = f.tipY - f.w * .12;
      cx.beginPath();
      cx.ellipse(f.tipX, ny, f.w * .29, f.w * .36, 0, 0, TAU);
      const ng = cx.createLinearGradient(0, ny - f.w * .36, 0, ny + f.w * .36);
      ng.addColorStop(0, '#E9C3AE'); ng.addColorStop(1, '#F6DCCB');
      cx.fillStyle = ng; cx.fill();
      cx.strokeStyle = rgba('#9C6B52', .55); cx.lineWidth = 2.2; cx.stroke();
      ellipse(cx, f.tipX, ny + f.w * .22, f.w * .2, f.w * .07, rgba('#FFFFFF', .35));
    });
    // Daumenballen (links) und Daumen
    polyline(cx, [[th.b[0] + 14, th.b[1]], th.b, th.j], 84, OUT);
    polyline(cx, [th.j, th.tip], 66, OUT);
    polyline(cx, [[th.b[0] + 14, th.b[1]], th.b, th.j], 75, PAL.skin);
    polyline(cx, [th.j, th.tip], 57, PAL.skin);
    circle(cx, th.j[0], th.j[1], 33, PAL.skin);
    capsule(cx, lerp(th.j[0], th.tip[0], .3) - 8, lerp(th.j[1], th.tip[1], .3) - 10, th.tip[0] - 6, th.tip[1] - 8, 18, rgba('#EDC6AA', .45));
    // Daumennagel
    const ta = Math.atan2(th.tip[1] - th.j[1], th.tip[0] - th.j[0]);
    cx.save();
    cx.translate(th.tip[0] - Math.cos(ta) * 4, th.tip[1] - Math.sin(ta) * 4);
    cx.rotate(ta);
    cx.beginPath(); cx.ellipse(0, -7, 19, 14, 0, 0, TAU);
    cx.fillStyle = '#F1D3C0'; cx.fill();
    cx.strokeStyle = rgba('#9C6B52', .55); cx.lineWidth = 2.2; cx.stroke();
    cx.restore();
    // Falte am Daumengelenk
    cx.strokeStyle = rgba('#8F5F48', .5); cx.lineWidth = 2.6;
    cx.beginPath(); cx.arc(th.j[0], th.j[1], 22, ta - 2.2, ta - 1.2); cx.stroke();
  };
  const ep = clamp(ember, 0, 1.5);
  litDraw(ctx, back, lc => {
    if (ember > 0) {
      lightRadial(lc, EX, EY, 220, '#FF6A22', .7 * ep);
      lightRadial(lc, EX, EY, 120, '#FFB04A', .5 * ep);
      lightRadial(lc, EX, EY, 170, '#FF3A12', .4 * heat);
    }
    lightLinear(lc, 0, -300, 0, 900, '#0b0f2a', 0, .5);
    if (o.light) o.light(lc);
  });
  if (ember > 0) {
    drawEmberGlow(ctx, EX, EY, emberR, t, ember * (1 - cc * .35), 7);
    drawEmberBody(ctx, EX, EY, emberR, t, ember, 7);
    glow(ctx, EX, EY, emberR * 1.5, '#FFC768', .32 * ember);
  }
  litDraw(ctx, front, lc => {
    if (ember > 0) {
      // die Glut leuchtet von innen durch die Haut (rot-orange an den Kanten zur Kohle)
      lightRadial(lc, EX, EY, 260, '#FF6A24', (.55 + .35 * cc) * ep);
      lightRadial(lc, EX, EY + 4, 120, '#FFC070', .55 * ep);
      lightRadial(lc, EX, EY, 150, '#FF2E10', .35 * heat);
    }
    lightLinear(lc, 0, -260, 0, 300, '#0b0f2a', .32, .12);
    if (o.light) o.light(lc);
  });
  if (ember > 0) {
    // Licht in den Fingerspalten, zwischen Daumen und Zeigefinger und am Ballenrand
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fl = .85 + .15 * fbm(t * 3, 17);
    const la = clamp(ember, 0, 1.4) * fl;
    for (let i = 0; i < 3; i++) {
      const a = F[i], b = F[i + 1];
      const gx = (a.tipX + b.tipX) / 2, gy = Math.max(a.tipY, b.tipY);
      const top = gy - lerp(40, 85, cc);
      const ga = la * (.3 + .5 * cc);
      const g = ctx.createLinearGradient(0, gy + 10, 0, top);
      g.addColorStop(0, rgba('#FFE2A0', .8 * ga)); g.addColorStop(.45, rgba('#FF8A30', .4 * ga)); g.addColorStop(1, rgba('#FF5A1A', 0));
      ctx.strokeStyle = g; ctx.lineCap = 'round';
      ctx.lineWidth = 4 + 5 * cc;
      ctx.beginPath(); ctx.moveTo(gx, gy + 8); ctx.lineTo(lerp(gx, (a.x + b.x) / 2, .6), top); ctx.stroke();
      glow(ctx, gx, gy + 4, 30, '#FFB050', .3 * ga);
    }
    // Spitzen-Saum: die Fingerkuppen glühen rot, wo sie die Kohle berühren
    F.forEach(f => glow(ctx, f.tipX, f.tipY + f.w * .3, f.w * .7, '#FF5A1E', .35 * la));
    glow(ctx, th.tip[0] + 10, th.tip[1], 50, '#FF6A24', .3 * la);
    ctx.restore();
  }
  if (ember > 0 && o.sparks !== false) {
    const sy = Math.min(...F.map(f => f.tipY)) + 10;
    sparks(ctx, t, EX + 6, sy, 16, 61,
      { rise: 520, spread: 120, size: 5.5, life: 1.8, a: clamp(ember) * (1 - cc * .6), wind: o.wind || 0 });
    if (o.shimmer) heatShimmer(ctx, EX, EY - emberR * 1.6, emberR, t, ember);
  }
  ctx.restore();
  return emberPos;
}
