'use strict';
// ------------------------------------------------------------
//  Szenen. Jede Szene zeichnet mit absoluter Zeit t.
// ------------------------------------------------------------
function zoomAt(ctx, px, py, s) { ctx.translate(px, py); ctx.scale(s, s); ctx.translate(-px, -py); }

const _cache = {};
function cached(key, w, h, fn) {
  if (_cache[key]) return _cache[key];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d'));
  _cache[key] = c;
  return c;
}

// ---------- Kulissen-Helfer ----------
const NEON = ['#FF3E9A', '#25D9FF', '#9B5CFF', '#FF9F1C', '#38F2A6'];
function skylineCanvas(key, w, h, seed, o = {}) {
  return cached(key, w, h, c => {
    let x = -20, i = 0;
    const baseY = h;
    while (x < w + 20) {
      const bw = lerp(o.wMin || 70, o.wMax || 170, rnd(i, seed));
      const bh = lerp(o.hMin || 140, o.hMax || h * .9, Math.pow(rnd(i, seed + 1), 1.25));
      const col = mixHex(o.col || '#1A1838', o.col2 || '#25224A', rnd(i, seed + 5));
      c.fillStyle = col;
      c.fillRect(x, baseY - bh, bw - 3, bh);
      if (rnd(i, seed + 2) > .72) { c.fillRect(x + bw * .45, baseY - bh - 34, 4, 34); }
      if (rnd(i, seed + 6) > .8) { c.fillRect(x + 8, baseY - bh - 14, bw - 19, 14); }
      // Fenster
      const ww = o.win || 9, wh = ww * 1.5, gx = ww * 2.3, gy = wh * 1.9;
      for (let yy = baseY - bh + 18; yy < baseY - 10; yy += gy) {
        for (let xx = x + 10; xx < x + bw - 14; xx += gx) {
          const r = rnd(Math.floor(xx * 7 + yy * 13), seed + 3);
          if (r > (o.lit || .62)) {
            c.fillStyle = r > .93 ? 'rgba(140,200,255,.75)' : `rgba(255,${190 + Math.floor(r * 50)},120,${.35 + r * .45})`;
            c.fillRect(xx, yy, ww, wh);
          }
        }
      }
      x += bw;
      i++;
    }
  });
}
function billboard(ctx, x, y, w, h, col, t, seed, icon) {
  const fl = .75 + .25 * Math.sin(t * (3 + rnd(seed, 1) * 6) + seed) * (rnd(Math.floor(t * 4), seed) > .9 ? .2 : 1);
  glow(ctx, x + w / 2, y + h / 2, Math.max(w, h) * 1.2, col, .22 * fl);
  ctx.save();
  rrect(ctx, x, y, w, h, 10);
  ctx.fillStyle = rgba(col, .85 * fl);
  ctx.fill();
  ctx.fillStyle = rgba('#ffffff', .85 * fl);
  ctx.strokeStyle = rgba('#ffffff', .85 * fl);
  const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * .28;
  if (icon === 'heart') heart(ctx, cx, cy, r);
  else if (icon === 'play') { ctx.beginPath(); ctx.moveTo(cx - r * .6, cy - r * .8); ctx.lineTo(cx + r * .9, cy); ctx.lineTo(cx - r * .6, cy + r * .8); ctx.fill(); }
  else if (icon === 'pct') { ctx.font = `800 ${r * 2}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('%', cx, cy); }
  else if (icon === 'bars') { for (let k = 0; k < 4; k++) ctx.fillRect(cx - r + k * r * .55, cy + r - (k + 1) * r * .45, r * .35, (k + 1) * r * .45); }
  else if (icon === 'star') { star5(ctx, cx, cy, r); }
  ctx.restore();
}
function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * .9);
  ctx.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .7, y - r * 1.4, x, y - r * .45);
  ctx.bezierCurveTo(x + r * .7, y - r * 1.4, x + r * 1.7, y - r * .1, x, y + r * .9);
  ctx.fill();
}
function star5(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}
function notif(ctx, x, y, s, kind, a, badge) {
  if (a <= 0 || s <= 0) return;
  const cols = { heart: '#FF3E6C', play: '#FF5A36', chat: '#7B61FF', fire: '#FF9F1C', bell: '#20C3A8', cam: '#C13584' };
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  glow(ctx, 0, 0, 90, cols[kind], .35);
  rrect(ctx, -36, -36, 72, 72, 20);
  ctx.fillStyle = cols[kind];
  ctx.fill();
  ctx.fillStyle = '#fff';
  if (kind === 'heart') heart(ctx, 0, 2, 17);
  else if (kind === 'play') { ctx.beginPath(); ctx.moveTo(-10, -15); ctx.lineTo(16, 0); ctx.lineTo(-10, 15); ctx.fill(); }
  else if (kind === 'chat') { rrect(ctx, -20, -16, 40, 26, 9); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-14, 20); ctx.lineTo(2, 9); ctx.fill(); }
  else if (kind === 'fire') { ctx.beginPath(); ctx.moveTo(0, -20); ctx.bezierCurveTo(16, -4, 18, 8, 0, 20); ctx.bezierCurveTo(-18, 8, -12, -4, -4, -6); ctx.bezierCurveTo(-2, -12, -2, -14, 0, -20); ctx.fill(); }
  else if (kind === 'bell') { ctx.beginPath(); ctx.moveTo(-16, 10); ctx.quadraticCurveTo(-14, -18, 0, -18); ctx.quadraticCurveTo(14, -18, 16, 10); ctx.closePath(); ctx.fill(); circle(ctx, 0, 15, 5, '#fff'); }
  else if (kind === 'cam') { ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; rrect(ctx, -18, -18, 36, 36, 10); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.stroke(); }
  if (badge) {
    circle(ctx, 32, -32, 17, '#FF2D2D');
    ctx.fillStyle = '#fff';
    ctx.font = `700 17px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 32, -31);
  }
  ctx.restore();
}
function bubble(ctx, x, y, text, a, s = 1, tailDir = 1) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.font = `600 42px ${FONT_DE}`;
  const w = ctx.measureText(text).width + 60, h = 84;
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 20;
  rrect(ctx, -w / 2, -h, w, h, 32);
  ctx.fillStyle = '#F6EFDD';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20 * tailDir, -4); ctx.lineTo(-44 * tailDir, 30); ctx.lineTo(4 * tailDir, -4);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2A2236';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -h / 2 + 2);
  ctx.restore();
}
function coin(ctx, x, y, r, spin, a = 1, col = '#F5C542') {
  const rx = Math.max(1.5, r * Math.abs(Math.cos(spin)));
  ctx.save();
  ctx.globalAlpha = a;
  ellipse(ctx, x, y, rx, r, mixHex(col, '#7a5200', .45));
  ellipse(ctx, x, y, rx * .82, r * .82, col);
  ellipse(ctx, x - rx * .25, y - r * .25, rx * .25, r * .22, 'rgba(255,255,230,.7)');
  ctx.restore();
}
function mosque(ctx, x, y, s, col, win, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.fillRect(-120, -120, 240, 120);
  ctx.beginPath(); ctx.ellipse(0, -120, 82, 96, 0, Math.PI, TAU); ctx.fill();
  ctx.fillRect(-3, -250, 6, 40);
  crescent(ctx, 0, -262, 10, win, a);
  ctx.fillStyle = col;
  ctx.fillRect(150, -330, 34, 330);
  ctx.fillRect(142, -250, 50, 10);
  ctx.beginPath(); ctx.moveTo(150, -330); ctx.lineTo(167, -380); ctx.lineTo(184, -330); ctx.fill();
  ctx.fillStyle = win;
  for (let i = 0; i < 4; i++) { rrect(ctx, -95 + i * 52, -88, 22, 46, 11); ctx.fill(); }
  rrect(ctx, 160, -300, 14, 30, 7); ctx.fill();
  ctx.restore();
  glow(ctx, x, y - 70 * s, 300 * s, win, .25 * a);
}
function bird(ctx, x, y, s, ph, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const f = Math.sin(ph) * 10;
  ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-18, -f); ctx.quadraticCurveTo(-8, -6 - f * .3, 0, 0);
  ctx.quadraticCurveTo(8, -6 - f * .3, 18, -f);
  ctx.stroke();
  ctx.restore();
}

// ============================================================
// 1  Eine Hand hält die glühende Kohle und hebt sie ins Bild    0 – 6.2
//    (sie greift zu; beim „… sagte:“ schließt sie sich fester und die Glut flammt auf)
// ============================================================
function scIntro(ctx, t) {
  const rt = window.RT ?? t;
  fillSky(ctx, [[0, '#060819'], [.45, '#131845'], [.75, '#2A2358'], [1, '#3A2A55']]);
  ctx.save();
  ctx.translate(0, rt * 6);
  stars(ctx, rt, 220, 11, -60, 1500, 1);
  ctx.restore();
  // Milchstraßen-Schleier
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) glow(ctx, 150 + i * 170, 520 + i * 70, 260, '#5b4b9a', .07);
  ctx.restore();
  ridge(ctx, 1640, 160, .0026, 4, '#1A1638');
  ridge(ctx, 1780, 120, .004, 6, '#0F0D24');

  const s = 1.05;
  const rise = prog(t, .05, 3.3, E.out);
  const handY = lerp(2330, 1330, rise);
  const grasp = prog(t, .6, 2.8, E.inOut);           // Finger legen sich um die Glut
  const grip = prog(t, 4.9, 5.7, E.inOut);           // fester Griff beim „sagte:“
  const flare = Math.min(prog(t, 4.95, 5.4, E.out), 1 - prog(t, 5.6, 6.6));
  const ember = lerp(.75, 1.05, prog(t, 0, 3)) + .45 * flare;
  // warmes Licht, das mit der Hand von unten ins Bild steigt
  glow(ctx, 540, handY - 20, 900, '#FF8A3A', .16 + .1 * flare);
  drawHand(ctx, 540, handY, s, {
    t: rt, ember, heat: lerp(.15, .45, prog(t, 1.5, 6)), close: lerp(.02, .2, grasp) + .1 * grip,
    tremble: .12 + .9 * flare + .25 * grip, rot: Math.sin(rt * .7) * .015 - .02 * (1 - rise),
  });
  if (flare > 0) {
    const ey = handY + 4 * s;
    glow(ctx, 540, ey, 700, '#FFB565', .35 * flare);
    glow(ctx, 540, ey, 220, '#FFF3D0', .45 * flare);
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI * (.12 + rnd(i, 3) * .76), v = 260 + rnd(i, 4) * 520;
      const dt = Math.max(0, t - 4.95);
      const px = 540 + Math.cos(a) * v * dt, py = ey + Math.sin(a) * v * dt + 500 * dt * dt;
      const al = clamp(1 - dt / (.6 + rnd(i, 5) * .8)) * (dt > 0 ? 1 : 0);
      if (al > 0) { circle(ctx, px, py, 3.2, rgba('#FFE7A0', al)); glow(ctx, px, py, 16, '#FF9A3A', al * .6); }
    }
  }
}

// ============================================================
// 2  Nahaufnahme: die Kohle brennt in der Hand, die sie festhält   6.2 – 13.35
// ============================================================
function scHand(ctx, t) {
  const rt = window.RT ?? t;
  fillSky(ctx, [[0, '#06071A'], [.5, '#150B22'], [1, '#2A0F1C']]);
  // warme / kühle Bokeh-Lichter
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const x = rnd(i, 31) * W, y = (rnd(i, 32) * (H + 300) - rt * (14 + rnd(i, 33) * 20)) % (H + 300);
    const yy = y < -150 ? y + H + 300 : y;
    const r = 18 + rnd(i, 34) * 60;
    ctx.fillStyle = rgba(rnd(i, 35) > .55 ? '#FF9B4A' : '#6C7BFF', .05 + rnd(i, 36) * .08);
    ctx.beginPath(); ctx.arc(x, yy, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
  const z = lerp(1, 1.24, prog(t, 6.2, 13.6, E.sine));
  ctx.save();
  zoomAt(ctx, 540, 1320, z);
  drawHand(ctx, 540, 1330, 1.05, {
    t: rt, ember: 1.05 + .12 * Math.sin(rt * 2.2), heat: lerp(.3, .8, prog(t, 6.2, 13)),
    close: .26 + .03 * Math.sin(rt * 1.3) + .06 * prog(t, 9, 13),
    tremble: lerp(.08, .5, prog(t, 8, 13)), shimmer: true, rot: Math.sin(rt * .7) * .015,
  });
  ctx.restore();
}

// ============================================================
// 3  Der Bruder auf dem Hügel, unten die Stadt der Fitan  13.35 – 23.15
// ============================================================
function scHill(ctx, t) {
  const lt = t - 13.35;
  const k = prog(lt, 0, 3.4, E.inOut);
  const sc = lerp(3.3, 1, k);
  const EX = 744, EY = 1329;
  ctx.save();
  ctx.translate(lerp(540, EX, k), lerp(1326, EY, k));
  ctx.scale(sc, sc);
  ctx.translate(-EX, -EY);

  fillSky(ctx, [[0, '#070A1F'], [.42, '#161A4A'], [.62, '#3A2A63'], [.72, '#6A3A6E'], [1, '#160F2A']]);
  stars(ctx, t, 160, 21, -40, 1150, .9);
  crescent(ctx, 880, 820, 40, '#F6EBCF', 1, .45);
  // Stadt im Tal (links)
  const city = skylineCanvas('hillcity', 820, 360, 5, { hMax: 330, win: 6, col: '#1C1940', col2: '#2A2452' });
  glow(ctx, 330, 1360, 620, '#B03AFF', .16);
  glow(ctx, 260, 1380, 420, '#25D9FF', .12);
  ctx.drawImage(city, -60, 1070);
  for (let i = 0; i < 7; i++) {
    const bx = 20 + rnd(i, 71) * 640, by = 1180 + rnd(i, 72) * 160;
    billboard(ctx, bx, by, 46 + rnd(i, 73) * 50, 26 + rnd(i, 74) * 30, NEON[i % NEON.length], t, i + 3, null);
  }
  // Dunst über der Stadt
  ctx.fillStyle = vgrad(ctx, 1300, 1480, [[0, 'rgba(120,70,160,0)'], [1, 'rgba(60,40,100,.55)']]);
  ctx.fillRect(-100, 1300, 900, 200);
  // Hügel
  ridge(ctx, 1500, 80, .004, 9, '#1E1A3E', -100, W + 100);
  ctx.beginPath();
  ctx.moveTo(-100, 1920);
  ctx.bezierCurveTo(250, 1800, 520, 1600, 760, 1590);
  ctx.bezierCurveTo(900, 1585, 1050, 1570, 1200, 1560);
  ctx.lineTo(1200, 2100); ctx.lineTo(-100, 2100); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 1560, 1920, [[0, '#231D44'], [1, '#110E24']]);
  ctx.fill();
  // Gras-Halme auf der Kuppe
  ctx.strokeStyle = 'rgba(60,52,110,.9)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 50; i++) {
    const gx = 520 + i * 13, gy = 1600 - (gx > 760 ? (gx - 760) * .03 : (760 - gx) * .06);
    const sw = Math.sin(t * 2 + i) * 6 + 5;
    ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + sw * .5, gy - 12, gx + sw, gy - 26 - rnd(i, 9) * 14);
  }
  ctx.stroke();
  // kalter Wind der Fitan (Partikel aus der Stadt)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) {
    const ph = (lt * .35 + rnd(i, 81)) % 1;
    const x = lerp(80, 1100, ph), y = lerp(1300 + rnd(i, 82) * 120, 1100 + rnd(i, 83) * 400, ph) + Math.sin(ph * 9 + i) * 20;
    const c = NEON[i % 3];
    ctx.strokeStyle = rgba(c, .25 * Math.sin(ph * Math.PI));
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 40, y + 6); ctx.stroke();
  }
  ctx.restore();
  const flare = 1 + .7 * window01(t, 20.6, 22.4, .5);
  drawBro(ctx, 760, 1585, 1, { t, armL: 'ember', armR: 'down', ember: flare, headTilt: -.04, breath: true, coolCol: '#2a1f60', coolA: .32 });
  ctx.restore();
}

// ============================================================
// 4  „Diese Zeit … ist unsere Zeit“ – alle auf ihre Bildschirme   23.15 – 26.35
// ============================================================
function scCrowd(ctx, t) {
  const lt = t - 23.15;
  const pan = lerp(170, -150, prog(lt, 0, 3.4, E.sine));
  fillSky(ctx, [[0, '#080B22'], [.5, '#171544'], [1, '#2B1D4E']]);
  stars(ctx, t, 60, 41, 0, 900, .5);
  ctx.save();
  ctx.translate(pan * .4, 0);
  const sk1 = skylineCanvas('crowd_far', 1500, 700, 13, { hMax: 650, win: 7, col: '#1A1A40', col2: '#232150', lit: .7 });
  ctx.drawImage(sk1, -210, 820);
  ctx.restore();
  ctx.save();
  ctx.translate(pan * .7, 0);
  const sk2 = skylineCanvas('crowd_near', 1600, 760, 17, { hMax: 720, wMin: 150, wMax: 260, win: 10, col: '#14132F', col2: '#1D1B3E', lit: .78 });
  ctx.drawImage(sk2, -260, 880);
  billboard(ctx, -120, 980, 230, 150, '#FF3E9A', t, 1, 'heart');
  billboard(ctx, 300, 900, 200, 120, '#25D9FF', t, 2, 'play');
  billboard(ctx, 640, 1010, 170, 230, '#FF9F1C', t, 3, 'pct');
  billboard(ctx, 980, 930, 220, 140, '#9B5CFF', t, 4, 'star');
  ctx.restore();
  // Bürgersteig
  ctx.fillStyle = vgrad(ctx, 1560, 1920, [[0, '#1C1A38'], [1, '#0D0C1C']]);
  ctx.fillRect(-50, 1560, W + 100, 400);
  ctx.fillStyle = 'rgba(255,62,154,.08)';
  ctx.fillRect(-50, 1560, W + 100, 6);
  ctx.save();
  ctx.translate(pan, 0);
  const people = [
    { x: -110, shirt: '#4B5A7A', style: 'cap', capCol: '#2F3A52' },
    { x: 60, shirt: '#6B4E7E', style: 'short', hair: '#3a2a22' },
    { x: 230, shirt: '#3F6B66', style: 'beanie', capCol: '#5A4B66' },
    { x: 400, shirt: '#7E5A48', style: 'short' },
    { x: 800, shirt: '#55607E', style: 'cap', capCol: '#3a3050' },
    { x: 970, shirt: '#5E3F57', style: 'short', hood: true },
    { x: 1140, shirt: '#46566E', style: 'cap', capCol: '#7a2f2f' },
  ];
  people.forEach((p, i) => {
    drawPerson(ctx, p.x, 1730 + (i % 2) * 18, .98, {
      t, ...p, armR: 'phone', phone: 'R', headDown: 1, headTilt: Math.sin(t * .8 + i) * .02,
      screenCol: ['#8FD0FF', '#FF8FC4', '#B6A2FF'][i % 3],
    });
  });
  drawBro(ctx, 600, 1748, 1, { t, armL: 'ember', armR: 'down', ember: 1.1, headTilt: -.05, breath: true });
  ctx.restore();
}

// ============================================================
// 5  Die Prüfung: alle schreiben ab – er bleibt ehrlich     26.35 – 33.8
//    l (lokal): 0–2.4 abschreiben/Spickzettel · 2.4–4.2 „trotzdem ehrlich“ · ab 4.2 „Allah sieht dich“
// ============================================================
function deskFront(ctx, x, top, w, h, sc) {
  // Tischplatte (leicht perspektivisch) + Front
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 14 * sc, top); ctx.lineTo(x + w / 2 - 14 * sc, top);
  ctx.lineTo(x + w / 2, top + 22 * sc); ctx.lineTo(x - w / 2, top + 22 * sc); ctx.closePath();
  ctx.fillStyle = '#8A6A4E'; ctx.fill();
  ctx.fillStyle = '#5A4334'; ctx.fillRect(x - w / 2, top + 22 * sc, w, 9 * sc);
  ctx.fillStyle = vgrad(ctx, top + 31 * sc, top + h, [[0, '#3E3046'], [1, '#2A2236']]);
  ctx.fillRect(x - w / 2 + 6 * sc, top + 31 * sc, w - 12 * sc, h);
}
function examPaper(ctx, x, y, sc, rot, a = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(sc, sc); ctx.rotate(rot);
  ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.moveTo(-46, -8); ctx.lineTo(46, -8); ctx.lineTo(52, 12); ctx.lineTo(-52, 12); ctx.closePath();
  ctx.fillStyle = '#EDE6D6'; ctx.fill();
  ctx.strokeStyle = 'rgba(70,70,110,.45)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) { ctx.moveTo(-38 + i * 2, -3 + i * 5); ctx.lineTo(30 - i * 9, -3 + i * 5); }
  ctx.stroke();
  ctx.restore();
}
function scExam(ctx, t) {
  const rt = window.RT ?? t;
  const l = t - 26.35;
  const offer = prog(l, .9, 1.7, E.out) * (1 - prog(l, 3.3, 4.1, E.inOut));   // Spickzettel wird hingehalten
  const refuse = window01(l, 2.45, 3.9, .35);                                  // „Nein“-Hand
  const shake = l > 2.5 && l < 3.5 ? Math.sin((l - 2.5) * 11) * .8 * (1 - prog(l, 3.1, 3.5)) : 0;
  const peek = prog(l, .2, 1.0) * (1 - prog(l, 4.3, 5.2));                     // die anderen spähen
  const seen = prog(l, 4.2, 5.6, E.inOut);                                     // „weil du weißt: Allah sieht dich“
  // Rückwand
  fillSky(ctx, [[0, '#14152E'], [.45, '#24254A'], [.7, '#2D2A50'], [1, '#1A1830']]);
  // Fenster links (Abendlicht)
  const wx = 40, wy = 860, ww = 300, wh = 420;
  ctx.save();
  rrect(ctx, wx, wy, ww, wh, 10); ctx.clip();
  fillSky(ctx, [[0, '#2D2F6A'], [.55, '#C9707A'], [.82, '#F2A65E'], [1, '#F6C27A']], wy, wy + wh);
  ctx.drawImage(skylineCanvas('examwin', 320, 150, 29, { hMax: 140, win: 5, col: '#3A2450', col2: '#4A2C5A', lit: .7 }), wx - 10, wy + wh - 140);
  ctx.restore();
  ctx.strokeStyle = '#3A3558'; ctx.lineWidth = 14;
  rrect(ctx, wx, wy, ww, wh, 10); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh * .5); ctx.lineTo(wx + ww, wy + wh * .5); ctx.stroke();
  // Lichtbahn aus dem Fenster
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lg = ctx.createLinearGradient(wx, wy, 900, 1800);
  lg.addColorStop(0, 'rgba(255,190,130,.10)'); lg.addColorStop(1, 'rgba(255,190,130,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.moveTo(wx + ww, wy + 20); ctx.lineTo(wx + ww, wy + wh); ctx.lineTo(1100, 1900); ctx.lineTo(1100, 1450); ctx.fill();
  ctx.restore();
  // Tafel
  const bx = 385, by = 900, bw = 655, bh = 330;
  ctx.fillStyle = '#5A4636'; rrect(ctx, bx - 12, by - 12, bw + 24, bh + 24, 8); ctx.fill();
  ctx.fillStyle = vgrad(ctx, by, by + bh, [[0, '#1F3B34'], [1, '#18302A']]); ctx.fillRect(bx, by, bw, bh);
  ctx.save();
  ctx.fillStyle = 'rgba(235,235,222,.82)';
  ctx.font = `italic 600 62px ${FONT_DE}`; ctx.textAlign = 'center';
  ctx.fillText('Prüfung', bx + bw / 2, by + 92);
  ctx.font = `400 34px ${FONT_DE}`; ctx.fillStyle = 'rgba(235,235,222,.55)';
  ctx.textAlign = 'left';
  ctx.fillText('1)  a² + b² = c²', bx + 50, by + 170);
  ctx.fillText('2)  3x − 7 = 11', bx + 50, by + 225);
  ctx.fillText('3)  …', bx + 50, by + 280);
  ctx.fillStyle = 'rgba(235,235,222,.18)';
  ctx.fillRect(bx + 360, by + 160, 220, 3); ctx.fillRect(bx + 380, by + 230, 180, 3);
  ctx.restore();
  ctx.fillStyle = '#4A3A2E'; ctx.fillRect(bx, by + bh + 10, bw, 10);
  // Uhr (tickt)
  const cx = 970, cy = 815;
  circle(ctx, cx, cy, 44, '#2E2B4A'); circle(ctx, cx, cy, 38, '#E8E2D2');
  ctx.strokeStyle = '#2A2540'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); ctx.lineTo(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35); ctx.stroke(); }
  const hand = (ang, len, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang - Math.PI / 2) * len, cy + Math.sin(ang - Math.PI / 2) * len); ctx.stroke(); };
  hand(TAU * .86, 18, 4, '#2A2540'); hand(TAU * .12, 27, 3, '#2A2540');
  hand(Math.floor(rt) / 60 * TAU, 32, 1.6, '#B8423A');
  // Boden
  ctx.fillStyle = vgrad(ctx, 1290, 1920, [[0, '#2A2644'], [1, '#14122A']]);
  ctx.fillRect(-50, 1290, W + 100, 700);
  ctx.fillStyle = 'rgba(242,166,94,.08)'; ctx.fillRect(-50, 1290, W + 100, 4);

  // --- hintere Reihe (kleiner) -----------------------------------------------
  const back = [
    { x: 300, shirt: '#4E6A8A', style: 'cap', capCol: '#2a3344', lean: .1 * peek, headTilt: .16 * peek },
    { x: 780, shirt: '#7A5A48', style: 'short', lean: -.05 * peek, headTilt: -.12 * peek },
  ];
  back.forEach(p => {
    ctx.save();
    ctx.translate(p.x, 1450); ctx.rotate(p.lean); ctx.translate(-p.x, -1450);
    drawPerson(ctx, p.x, 1555, .72, { t: rt, ...p, armL: [-30, 150], armR: [30, 150], coolCol: '#141444', coolA: .3, shadow: false });
    ctx.restore();
    deskFront(ctx, p.x, 1440, 200, 120, .72);
    examPaper(ctx, p.x, 1452, .72, 0);
  });
  // Zettel wandert zwischen den beiden hinten
  const kp = prog(l, .3, 1.5, E.inOut);
  if (kp > 0 && kp < 1) {
    const x = lerp(760, 330, kp), y = 1420 - Math.sin(kp * Math.PI) * 70;
    ctx.save(); ctx.translate(x, y); ctx.rotate(kp * 6);
    ctx.fillStyle = '#F2EBDC'; ctx.fillRect(-11, -8, 22, 16);
    ctx.restore();
  }

  // --- vordere Reihe ------------------------------------------------------------
  const deskTop = 1738;
  // linker Nachbar späht zum Blatt des Bruders
  ctx.save();
  ctx.translate(175, 1760); ctx.rotate(.13 * peek); ctx.translate(-175, -1760);
  drawPerson(ctx, 175, 1955, 1.0, { t: rt, shirt: '#3F6B66', style: 'beanie', capCol: '#5A4B66', headTilt: .2 * peek,
    armL: [-30, 150], armR: [40, 150], coolCol: '#141444', coolA: .3, shadow: false });
  ctx.restore();
  // rechter Nachbar hält ihm den Spickzettel hin
  const note = [0, 0];
  drawPerson(ctx, 905, 1955, 1.0, {
    t: rt, shirt: '#5E3F57', style: 'short', hood: true, headTilt: -.08 * offer,
    armL: { a: [-30, 150], b: [-175, 40], t: offer }, armR: [30, 150], coolCol: '#141444', coolA: .3, shadow: false,
    extra: (c, J) => {
      note[0] = 905 + J.handL[0]; note[1] = 1955 + J.handL[1];
      if (offer > .02) {
        c.save(); c.translate(J.handL[0] - 14, J.handL[1] - 22); c.rotate(-.25);
        c.fillStyle = '#F7F0E0'; c.fillRect(-26, -18, 52, 36);
        c.strokeStyle = 'rgba(180,60,60,.7)'; c.lineWidth = 2;
        c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-20, -10 + i * 7); c.lineTo(14 - (i % 2) * 8, -10 + i * 7); } c.stroke();
        c.restore();
      }
    },
  });
  // der Bruder in der Mitte
  const ember = lerp(.85, .55, prog(l, .4, 2.3)) * (1 - prog(l, 2.6, 3.8)) + prog(l, 2.6, 3.8) * lerp(1.1, 1.45, seen);
  const writing = l < 2.45 || l > 3.9;
  const wob = writing ? Math.sin(rt * 9) * 5 : 0;
  const bro = drawBro(ctx, 540, 1830, 1.0, {
    t: rt, kneel: 1, armL: 'ember', ember,
    armR: { a: [40 + wob, 108], b: 'stop', t: refuse }, handR: refuse > .5 ? 'open' : 'fist',
    headTilt: lerp(.16, 0, refuse) * (1 - seen * .7), headTurn: shake || (refuse > .1 ? .5 * refuse : 0),
    coolCol: '#141444', coolA: .3,
    light: lc => { if (seen > 0) lightLinear(lc, 0, -500, 0, 0, '#FFE2A8', .4 * seen, 0); },
  });
  // Tische vorne
  deskFront(ctx, 175, deskTop, 330, 200, 1);
  deskFront(ctx, 540, deskTop, 340, 200, 1);
  deskFront(ctx, 905, deskTop, 330, 200, 1);
  examPaper(ctx, 175, deskTop + 10, 1, .04);
  examPaper(ctx, 905, deskTop + 10, 1, -.05);
  // sein eigenes Blatt + Stift (er schreibt selbst)
  examPaper(ctx, 545, deskTop + 10, 1.1, 0);
  if (writing) {
    const hx = 540 + 44 + wob, hy = deskTop + 2;
    ctx.save();
    ctx.strokeStyle = '#2E3A66'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx - 6, hy + 8); ctx.lineTo(hx + 18, hy - 26); ctx.stroke();
    ctx.restore();
    circle(ctx, hx, hy, 13, PAL.skin);
    circle(ctx, hx - 3, hy - 3, 7, rgba(PAL.skinLt, .35));
  }
  // Blicklinien: wer abschreibt, schaut auf fremde Blätter
  const gaze = (x0, y0, x1, y1, a) => {
    if (a <= .01) return;
    ctx.save(); ctx.globalAlpha = a * .55;
    ctx.strokeStyle = '#FF8FA3'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 9]); ctx.lineDashOffset = -rt * 30;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 60, x1, y1); ctx.stroke();
    ctx.restore();
  };
  gaze(215, 1560, 520, deskTop + 8, peek);
  gaze(330, 1240, 760, 1445, peek * .8);
  gaze(760, 1255, 330, 1445, peek * .6);
  // „Allah sieht dich“: sanftes Licht von oben, der Raum tritt zurück
  if (seen > 0) {
    ctx.save();
    const vg = ctx.createRadialGradient(540, 1600, 200, 540, 1600, 900);
    vg.addColorStop(0, 'rgba(8,8,24,0)'); vg.addColorStop(1, `rgba(8,8,24,${.45 * seen})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    rays(ctx, 540, 640, 9, 1500, .8, Math.PI / 2, '#FFE2A8', .09 * seen);
    glow(ctx, bro.emberPos[0] + 540, bro.emberPos[1] + 1830, 260, '#FFC46A', .25 * seen);
  }
}

// ============================================================
// 6  Freunde: „Komm schon, nur dieses eine Mal“       33.8 – 40.55
// ============================================================
function scFriends(ctx, t) {
  const no = prog(t, 38.2, 38.9, E.out);
  const turn = t > 39.35;
  const walk = prog(t, 39.35, 40.6, E.lin);
  fillSky(ctx, [[0, '#090A22'], [.6, '#1B1240'], [1, '#140F2C']]);
  stars(ctx, t, 40, 61, 0, 900, .5);
  // Gebäude mit Club-Eingang
  ctx.fillStyle = '#1D1838';
  ctx.fillRect(-50, 900, 700, 800);
  ctx.fillStyle = '#16122E';
  ctx.fillRect(650, 1000, 500, 700);
  const club = (1 - no * .75);
  // Tür
  rrect(ctx, 150, 1260, 220, 360, 12);
  ctx.fillStyle = mix('#2a1840', '#FF3E9A', .55 * club); ctx.fill();
  glow(ctx, 260, 1440, 420, '#FF3E9A', .35 * club);
  // Lichtkegel
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const ang = -Math.PI / 2 + Math.sin(t * (1.1 + i * .3) + i * 2) * .9;
    const col = NEON[i % 4];
    const g = ctx.createRadialGradient(260, 1260, 0, 260, 1260, 900);
    g.addColorStop(0, rgba(col, .28 * club)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(260, 1260);
    ctx.lineTo(260 + Math.cos(ang - .09) * 900, 1260 + Math.sin(ang - .09) * 900);
    ctx.lineTo(260 + Math.cos(ang + .09) * 900, 1260 + Math.sin(ang + .09) * 900);
    ctx.fill();
  }
  ctx.restore();
  // Neon-Schild
  ctx.save();
  ctx.font = `700 54px ${FONT_UI}`; ctx.textAlign = 'center';
  ctx.shadowColor = '#FF3E9A'; ctx.shadowBlur = 30 * club;
  ctx.fillStyle = rgba('#FFC2E2', .4 + .6 * club);
  ctx.fillText('PARTY', 260, 1200);
  ctx.restore();
  // Moschee in der Ferne (rechts), wird wärmer
  mosque(ctx, 900, 1240, .55, '#120F28', mixHex('#6a5a8a', '#FFC46A', no), .9);
  glow(ctx, 900, 1180, 380, '#FFB45A', .25 * no);
  // Boden mit Spiegelungen
  ctx.fillStyle = vgrad(ctx, 1600, 1920, [[0, '#1E1838'], [1, '#0C0A1A']]);
  ctx.fillRect(-50, 1600, W + 100, 400);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) { ctx.fillStyle = rgba(NEON[i], .07 * club); ctx.fillRect(140 + i * 40, 1640 + i * 22, 260, 6); }
  ctx.fillStyle = rgba('#FFB45A', .08 * no); ctx.fillRect(780, 1660, 260, 7);
  ctx.restore();
  // Freunde
  const wave = Math.sin(t * 7);
  const fr = [
    { x: 120, shirt: '#3E5C8A', style: 'cap', capCol: '#1f2436', armR: { a: 'wave', b: [128, -60], t: .5 + .5 * wave }, armL: 'hip' },
    { x: 300, shirt: '#8A3E5C', style: 'short', hood: true, armR: 'reach', armL: 'down', headTilt: .08 * Math.sin(t * 9) },
    { x: 470, shirt: '#4C7A55', style: 'beanie', capCol: '#2b2b3d', armR: 'phone', phone: 'R', armL: 'hip', screenCol: '#FF8FC4' },
  ];
  fr.forEach((f, i) => drawPerson(ctx, f.x, 1700 + (i === 1 ? 20 : 0), 1.0, {
    t, ...f, coolCol: '#3a1050', coolA: .25,
    light: lc => lightRadial(lc, -260 + (260 - f.x) * 0 , -300, 600, '#FF3E9A', .18 * club),
  }));
  bubble(ctx, 400, 1270, 'Komm schon!', window01(t, 35.85, 39.1, .3), E.outBack(invlerp(35.85, 36.25, t)), 1);
  bubble(ctx, 300, 1140, 'Nur dieses eine Mal!', window01(t, 36.55, 39.1, .3), E.outBack(invlerp(36.55, 36.95, t)), 1);
  // Der Bruder
  const bx = 820 + walk * 90;
  const by = 1730 - walk * 60;
  const bs = 1.04 - walk * .1;
  if (!turn) {
    drawBro(ctx, bx, by, bs, {
      t, armL: 'ember', armR: { a: 'down', b: 'stop', t: no }, handR: no > .5 ? 'open' : 'fist',
      ember: 1 + no * .45, headTurn: no > 0 && t < 39.3 ? Math.sin((t - 38.3) * 11) * .9 : -.6, headTilt: 0,
      coolCol: '#3a1050', coolA: .25,
    });
  } else {
    drawBro(ctx, bx, by, bs, { t, back: true, walk: (t - 39.35) * 7, ember: 1.4 });
  }
}

// ============================================================
// 7  Verbotenes Geld vs. ehrliches Brot              40.55 – 48.2
// ============================================================
function scMoney(ctx, t) {
  const choose = prog(t, 45.5, 46.6, E.inOut);
  fillSky(ctx, [[0, '#070A1E'], [.6, '#14203A'], [1, '#0E1424']]);
  stars(ctx, t, 50, 91, 0, 900, .5);
  ctx.drawImage(skylineCanvas('money', 1200, 620, 31, { hMax: 600, win: 8, col: '#0F1730', col2: '#162241', lit: .7 }), -60, 1000);
  // grünliches Licht links (Geld), warmes Licht rechts
  glow(ctx, 250, 1350, 650, '#38F2A6', .16 * (1 - choose * .7));
  glow(ctx, 820, 1400, 520, '#FFB45A', .1 + .18 * choose);
  ctx.fillStyle = vgrad(ctx, 1600, 1920, [[0, '#182036'], [1, '#0A0E1A']]);
  ctx.fillRect(-50, 1600, W + 100, 400);
  // Geldregen
  const rainA = (1 - choose);
  for (let i = 0; i < 46; i++) {
    const sp = 520 + rnd(i, 3) * 380;
    const st = 40.6 + rnd(i, 4) * 1.2;
    if (t < st) continue;
    const ph = ((t - st) * sp / 1200 + rnd(i, 5)) % 1;
    const x = 60 + rnd(i, 6) * 440, y = 700 + ph * 1000;
    const ash = choose;
    const col = ash > .05 ? mixHex('#F5C542', '#3b3b46', ash) : '#F5C542';
    coin(ctx, x, y, 17 + rnd(i, 7) * 9, t * (4 + rnd(i, 8) * 5) + i, (1 - ph * .3) * (1 - ash * .85) * (ph < .9 ? 1 : (1 - ph) * 10), col);
    if (rainA > .3 && rnd(i, 9) > .7) glow(ctx, x, y, 40, '#FFE07A', .25 * rainA);
  }
  // Rauch, als die Münzen zu Asche werden
  if (choose > 0) {
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const ph = clamp((t - 45.6 - rnd(i, 21) * .6) / 2.2);
      if (ph <= 0) continue;
      const x = 120 + rnd(i, 22) * 380, y = 1200 + rnd(i, 23) * 300 - ph * 300;
      circle(ctx, x, y, 30 + ph * 60, `rgba(120,120,140,${.07 * Math.sin(ph * Math.PI)})`);
    }
    ctx.restore();
  }
  // Der Versucher (dunkle Gestalt mit Koffer)
  const offer = prog(t, 45.0, 45.8, E.out) * (1 - prog(t, 46.3, 47.2));
  const tx = 270 + offer * 90;
  drawPerson(ctx, tx, 1720, 1.04, {
    t, shirt: '#3A3F5C', pants: '#23253A', style: 'short', hair: '#151215', jacket: '#55597A',
    armR: { a: [70, 120], b: [130, 80], t: offer }, armL: 'hip', coolCol: '#0b2a20', coolA: .35,
    extra: (c, J) => {
      // offener Koffer voller Münzen
      const kx = J.handR[0] + 10, ky = J.handR[1] + 6;
      c.save();
      c.fillStyle = '#3B2A1E'; rrect(c, kx - 70, ky, 140, 90, 10); c.fill();
      c.fillStyle = '#2A1C14'; rrect(c, kx - 70, ky - 70, 140, 74, 10); c.fill();
      for (let i = 0; i < 9; i++) coin(c, kx - 54 + (i % 5) * 26 + (i > 4 ? 13 : 0), ky + 10 - (i > 4 ? 14 : 0), 13, 0.3 + i, 1 - choose * .8, mixHex('#F5C542', '#555', choose));
      c.restore();
    },
    light: lc => lightRadial(lc, 0, -200, 360, '#38F2A6', .25 * (1 - choose)),
  });
  glow(ctx, tx + 90, 1600, 200, '#FFE07A', .28 * (1 - choose));
  // Der Bruder mit dem ehrlich verdienten Brot in der Hand
  drawBro(ctx, 790, 1730, 1.04, {
    t, armL: 'ember', armR: [76, 148], ember: lerp(.9, 1.4, choose),
    headTilt: lerp(.07, -.04, choose), headTurn: choose > 0 && t < 47.2 ? -Math.sin((t - 45.5) * 10) * .8 * (1 - prog(t, 46.6, 47.2)) : -.4,
    extra: (c, J) => {
      // Brotlaib
      c.save();
      c.translate(J.handR[0] + 6, J.handR[1] + 6);
      c.rotate(.12);
      const bg = c.createLinearGradient(0, -22, 0, 22);
      bg.addColorStop(0, '#E2A85E'); bg.addColorStop(1, '#9A6232');
      c.fillStyle = bg;
      c.beginPath(); c.ellipse(0, 0, 52, 22, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,230,180,.55)'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath();
      for (let i = -1; i <= 1; i++) { c.moveTo(i * 20 - 8, -12); c.lineTo(i * 20 + 6, 6); }
      c.stroke();
      c.restore();
      circle(c, J.handR[0], J.handR[1], 13.5, PAL.skin);
    },
    after: (c, J) => {
      // Segen auf dem ehrlichen Verdienst
      if (choose > 0) {
        glow(c, J.handR[0], J.handR[1] - 6, 160, '#FFD27A', .5 * choose);
        sparks(c, t, J.handR[0], J.handR[1] - 26, 10, 140, { rise: 200, spread: 90, size: 4, a: choose, col: '#FFD27A' });
      }
    },
  });
}

// ============================================================
// 8  Gebet mitten im Alltag, alle starren          48.2 – 53.0
// ============================================================
function scPrayer(ctx, t) {
  const stare = prog(t, 50.7, 51.4);
  // Büro mit großen Fenstern in der Abenddämmerung
  fillSky(ctx, [[0, '#13122E'], [1, '#22203F']]);
  const panes = [[60, 760, 300, 760], [390, 760, 300, 760], [720, 760, 300, 760]];
  panes.forEach(([x, y, w, h], i) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    fillSky(ctx, [[0, '#2A2B66'], [.55, '#C8607A'], [.85, '#F2A65E'], [1, '#F6C27A']], y, y + h);
    ctx.drawImage(skylineCanvas('office', 1100, 360, 47, { hMax: 340, win: 6, col: '#3A2450', col2: '#4A2C5A', lit: .8 }), -10, y + h - 330);
    ctx.restore();
  });
  ctx.strokeStyle = '#2A2848'; ctx.lineWidth = 22;
  panes.forEach(([x, y, w, h]) => ctx.strokeRect(x, y, w, h));
  // Boden
  ctx.fillStyle = vgrad(ctx, 1540, 1920, [[0, '#2C2A4A'], [1, '#151429']]);
  ctx.fillRect(-50, 1540, W + 100, 400);
  ctx.fillStyle = 'rgba(242,166,94,.12)'; ctx.fillRect(-50, 1540, W + 100, 4);
  // Schreibtisch hinten links
  ctx.fillStyle = '#3A3658'; ctx.fillRect(-20, 1400, 260, 18); ctx.fillRect(10, 1418, 12, 140); ctx.fillRect(210, 1418, 12, 140);
  rrect(ctx, 60, 1300, 120, 90, 8); ctx.fillStyle = '#2A2744'; ctx.fill();
  glow(ctx, 120, 1345, 90, '#8FD0FF', .2);
  // Pflanze
  ctx.fillStyle = '#2E5A4A';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(1010 + Math.sin(i) * 20, 1430 - i * 22, 22, 60, -.6 + i * .25, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#4A3C5C'; rrect(ctx, 975, 1470, 70, 80, 8); ctx.fill();
  // Gebetsteppich
  const mx = 300, my = 1690;
  ctx.beginPath();
  ctx.moveTo(mx - 150, my + 8); ctx.lineTo(mx + 260, my + 8); ctx.lineTo(mx + 290, my - 22); ctx.lineTo(mx - 120, my - 22); ctx.closePath();
  ctx.fillStyle = PAL.mat; ctx.fill();
  ctx.strokeStyle = PAL.matGold; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx + 200, my + 4); ctx.quadraticCurveTo(mx + 235, my - 30, mx + 262, my - 18); ctx.stroke();
  // Licht von oben (Sakīna)
  const calm = prog(t, 51.2, 52.6);
  rays(ctx, 360, 500, 7, 1300, .35, Math.PI / 2, '#FFE2A8', .05 + .07 * calm);
  // Gebetsbewegung: Qiyam → Ruku' → I'tidal → Sujud
  let p = 0;
  if (t < 49.4) p = 0;
  else if (t < 50.1) p = prog(t, 49.4, 50.1);
  else if (t < 50.55) p = 1;
  else if (t < 51.05) p = 1 + prog(t, 50.55, 51.05);
  else p = 2 + prog(t, 51.15, 51.95);
  drawBroSide(ctx, mx + 30, my - 6, 1.02, p, { warm: .6 + calm * .6 });
  // Zuschauer
  const q = [
    { x: 760, shirt: '#5A6A8A', style: 'short', armR: { a: 'down', b: [40, -40], t: stare }, phone: 'R', screenCol: '#8FD0FF', headTilt: -.06 },
    { x: 930, shirt: '#8A5A6A', style: 'beanie', capCol: '#3a3050', armL: 'hip', armR: 'hip', headTilt: -.1 * stare },
    { x: 620, y: 1500, s: .7, shirt: '#4E7A6A', style: 'cap', capCol: '#2a3344', armR: 'heart', headTilt: -.08 * stare },
  ];
  q.forEach(o => drawPerson(ctx, o.x, o.y || 1780, o.s || 1.02, { t, ...o, coolCol: '#1a1440', coolA: .25 }));
  // Fragezeichen über den Köpfen
  ctx.save();
  ctx.font = `600 70px ${FONT_DE}`; ctx.textAlign = 'center';
  [[770, 1300], [950, 1290], [630, 1180]].forEach(([x, y], i) => {
    const a = prog(t, 50.8 + i * .22, 51.2 + i * .22, E.outBack);
    ctx.globalAlpha = clamp(a) * .9;
    ctx.fillStyle = '#E9D9B6';
    ctx.fillText(i === 1 ? '…?' : '?', x, y - a * 20 + Math.sin(t * 3 + i) * 6);
  });
  ctx.restore();
}

// ============================================================
// 9  Wie ein Fremder: gegen den Strom im Regen       53.0 – 66.8
// ============================================================
function scStranger(ctx, t) {
  const lt = t - 53.0;
  const tuba = prog(t, 63.4, 66.0);
  const HZ = 1040;
  const scr = (xw, d) => [540 + xw / d, HZ + 760 / d];
  fillSky(ctx, [[0, '#06091C'], [.45, '#141A3E'], [.55, '#3A2556'], [1, '#0C0E22']]);
  // Neon-Stadt am Horizont
  glow(ctx, 540, HZ - 40, 700, '#FF3E9A', .2);
  glow(ctx, 540, HZ - 80, 500, '#25D9FF', .14);
  ctx.drawImage(skylineCanvas('stranger', 1200, 420, 57, { hMax: 400, win: 5, col: '#1B1640', col2: '#271D50', lit: .66 }), -60, HZ - 410);
  for (let i = 0; i < 9; i++) billboard(ctx, 40 + i * 115, HZ - 120 - rnd(i, 5) * 180, 50, 30 + rnd(i, 6) * 40, NEON[i % 5], t, 20 + i, null);
  // Straße
  ctx.fillStyle = '#121129';
  ctx.beginPath(); ctx.moveTo(-400, H); ctx.lineTo(520, HZ); ctx.lineTo(560, HZ); ctx.lineTo(1480, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0C0B1C';
  ctx.beginPath(); ctx.moveTo(-400, H); ctx.lineTo(520, HZ); ctx.lineTo(-400, HZ); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1480, H); ctx.lineTo(560, HZ); ctx.lineTo(1480, HZ); ctx.closePath(); ctx.fill();
  // nasse Spiegelungen
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const x = 120 + i * 105;
    const g = ctx.createLinearGradient(0, HZ, 0, H);
    g.addColorStop(0, rgba(NEON[i % 5], .16)); g.addColorStop(1, rgba(NEON[i % 5], 0));
    ctx.fillStyle = g;
    ctx.fillRect(x + (x - 540) * .3, HZ + 10, 10, 700);
  }
  ctx.restore();
  // Mittelstreifen (laufen weg, Kamera fährt rückwärts)
  for (let i = 0; i < 14; i++) {
    const d = .7 + ((lt * .22 + i / 14) % 1) * 9;
    const [x1, y1] = scr(0, d), [, y2] = scr(0, d + .22);
    ctx.fillStyle = `rgba(200,190,230,${.3 * clamp((9 - d) / 3)})`;
    ctx.beginPath(); ctx.moveTo(x1 - 6 / d * 3, y1); ctx.lineTo(x1 + 6 / d * 3, y1); ctx.lineTo(x1 + 2, y2); ctx.lineTo(x1 - 2, y2); ctx.fill();
  }
  // Objekte nach Tiefe sortiert: Laternen, Menschenmenge, der Bruder
  const objs = [];
  for (let i = 0; i < 8; i++) {
    const d = .75 + ((lt * .09 + i / 8) % 1) * 8;
    objs.push({ d, kind: 'lamp', side: i % 2 ? 1 : -1, i });
  }
  for (let i = 0; i < 16; i++) {
    const d = .62 + ((lt * .2 + rnd(i, 1)) % 1) * 7.5;
    const side = i % 2 ? 1 : -1;
    objs.push({ d, kind: 'p', side, xw: side * (250 + rnd(i, 2) * 260), i });
  }
  const BRO_D = 1.27;
  objs.push({ d: BRO_D, kind: 'bro' });
  objs.sort((a, b) => b.d - a.d);
  const pc = ['#4A5470', '#55506E', '#4A5F6A', '#5E5470', '#3F4A66'];
  for (const o of objs) {
    if (o.kind === 'lamp') {
      const [x, y] = scr(o.side * 640, o.d);
      const s = 1 / o.d;
      const fade = clamp((8.5 - o.d) / 2) * clamp((o.d - .75) * 4);
      ctx.save(); ctx.globalAlpha = fade;
      ctx.fillStyle = '#0D0C20';
      ctx.fillRect(x - 7 * s, y - 760 * s, 14 * s, 760 * s);
      ctx.fillRect(x - (o.side > 0 ? 120 : -4) * s, y - 760 * s, 124 * s, 12 * s);
      const lx = x - o.side * 110 * s, ly = y - 744 * s;
      ctx.restore();
      glow(ctx, lx, ly, 220 * s, '#FFD9A0', .45 * fade);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * .5;
      const cg = ctx.createLinearGradient(0, ly, 0, y);
      cg.addColorStop(0, 'rgba(255,217,160,.22)'); cg.addColorStop(1, 'rgba(255,217,160,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.moveTo(lx - 10 * s, ly); ctx.lineTo(lx + 10 * s, ly); ctx.lineTo(lx + 160 * s, y); ctx.lineTo(lx - 160 * s, y); ctx.fill();
      ctx.restore();
    } else if (o.kind === 'p') {
      const [x, y] = scr(o.xw, o.d);
      const s = 1.38 / o.d;
      const fade = clamp((o.d - .62) * 3) * clamp((8.1 - o.d) / 1.5);
      drawPerson(ctx, x, y, s, {
        t, back: true, walk: t * 6.5 + o.i, shirt: pc[o.i % 5], pants: '#24283A', style: ['short', 'cap', 'beanie', 'short', 'cap'][o.i % 5], hood: o.i % 5 === 3,
        capCol: '#2c3048', armR: 'phone', alpha: fade * .92, coolCol: '#0a1030', coolA: .45,
        light: lc => lightRadial(lc, 40, -260, 160, '#7CC4FF', .4),
      });
      if (fade > .1) glow(ctx, x + 30 * s, y - 250 * s, 70 * s, '#7CC4FF', .18 * fade);
    } else {
      const [x, y] = scr(0, BRO_D);
      drawBro(ctx, x, y, 1.38 / BRO_D, {
        t, walk: t * 5.2, armL: 'ember', armR: 'down', ember: 1.1 + tuba * .5, coolCol: '#0d1240', coolA: .38,
        after: (c, J) => {
          // Dampf, wo Regen auf die Glut trifft
          for (let i = 0; i < 6; i++) {
            const ph = (t * .8 + i / 6) % 1;
            circle(c, J.emberPos[0] + Math.sin(i * 3 + t) * 14, J.emberPos[1] - 30 - ph * 120, 8 + ph * 22, `rgba(230,230,255,${.12 * Math.sin(ph * Math.PI)})`);
          }
          if (tuba > 0) glow(c, 0, J.shoulderY + 60, 420, '#FFC46A', .22 * tuba);
        },
      });
    }
  }
  rain(ctx, t, 220, 7, .28 * (1 - tuba * .5), -.12, 2300, 50);
  rain(ctx, t + 3, 90, 9, .45 * (1 - tuba * .5), -.12, 3200, 80);
  // Pfützen-Spritzer
  for (let i = 0; i < 26; i++) {
    const ph = (t * 1.7 + rnd(i, 3)) % 1;
    const x = rnd(i, 4) * W, y = 1500 + rnd(i, 5) * 400;
    ctx.strokeStyle = `rgba(190,210,255,${.35 * (1 - ph)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, 4 + ph * 26, 1.5 + ph * 7, 0, 0, TAU); ctx.stroke();
  }
}

// ============================================================
// 10  „Ja … es brennt“ – Wind der Fitan gegen die Hand    66.8 – 75.7
// ============================================================
// Bastian flüstert die Wörter – Einsatzzeiten in Echtzeit (window.RT), siehe src/timeline.js
const BURN_WORDS = [['Zweifel', 81.2], ['Spott', 82.32], ['Begierde', 83.333], ['Einsamkeit', 84.453], ['Gruppenzwang', 85.68], ['Ablenkung', 86.907]];
function scBurn(ctx, t) {
  const rt = window.RT ?? t;
  const ft = rt - 76.2 + 66.8;          // gleichmäßig fließende Zeit für Wind und Glut
  const close = prog(t, 71.3, 72.7, E.inOut);
  const gold = prog(t, 71.6, 73.6);
  fillSky(ctx, [[0, '#08051A'], [.55, mixHex('#2A0B1A', '#2A1A10', gold)], [1, mixHex('#3A0E10', '#3A2410', gold)]]);
  // Wind-Schlieren mit Wörtern
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const ph = ((ft - 66.8) * (.32 + rnd(i, 2) * .25) + rnd(i, 3)) % 1;
    const y = 760 + rnd(i, 4) * 1000;
    const x = lerp(-300, 1400, ph);
    ctx.strokeStyle = `rgba(120,140,200,${.18 * (1 - gold) * Math.sin(ph * Math.PI)})`;
    ctx.lineWidth = 3 + rnd(i, 5) * 5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - 120, y - 20, x - 220, y + 20, x - 360, y); ctx.stroke();
  }
  BURN_WORDS.forEach(([w, wt], i) => {
    const st = wt - .35;
    const ph = clamp((rt - st) / 3.0);
    if (ph <= 0 || ph >= 1) return;
    const dis = prog(t, 71.4, 72.6);
    const y = 820 + (i * 131) % 820;
    const x = lerp(-260, 1300, E.inOut(ph));
    ctx.font = `italic 500 ${54 + (i % 3) * 10}px ${FONT_DE}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(170,185,230,${.55 * Math.sin(ph * Math.PI) * (1 - dis)})`;
    ctx.shadowColor = 'rgba(80,100,200,.6)'; ctx.shadowBlur = 16;
    ctx.fillText(w, x, y);
    if (dis > 0) for (let j = 0; j < 10; j++) circle(ctx, x + (rnd(j, i) - .5) * 160 + dis * 80, y - dis * 140 * rnd(j, i + 9), 3, rgba('#FFD27A', .6 * (1 - dis)));
  });
  ctx.restore();
  const z = lerp(1.1, 1.18, prog(rt, 76.2, 92.3, E.sine));
  ctx.save();
  zoomAt(ctx, 540, 1300, z);
  const tremble = lerp(.6, 1.1, prog(rt, 77, 87)) * (1 - close);
  drawHand(ctx, 540, 1330, 1.05, {
    t: rt, ember: 1.25 + .2 * Math.sin(rt * 4) + gold * .2, heat: lerp(.7, 1.2, prog(rt, 76.2, 86)) * (1 - gold * .6),
    tremble, close: lerp(.32, 1, close), shimmer: true, wind: 120 * (1 - gold),
    light: lc => { if (gold > 0) lightRadial(lc, 0, 0, 600, '#FFD27A', .25 * gold); },
  });
  ctx.restore();
  // Licht dringt durch die Finger
  if (close > .3) {
    const ex = 540, ey = 1300 + (1330 + 4 * 1.05 - 1300) * z;
    rays(ctx, ex, ey, 13, 1100, 2.6, -Math.PI / 2, '#FFD38A', .14 * close);
    glow(ctx, ex, ey, 520, '#FFC46A', .35 * gold);
    sparks(ctx, rt, ex, ey - 60, 24, 333, { rise: 700, spread: 360, size: 5, life: 2.4, a: gold, col: '#FFD27A' });
  }
}

// ============================================================
// 11  Aufstieg: fallen, aufstehen, weitergehen        75.7 – 88.8
// ============================================================
const CLIMB = [[430, 1890], [760, 1720], [380, 1560], [690, 1420], [470, 1300], [610, 1190], [555, 1095]];
const _climbLen = (() => { let L = 0; const a = [0]; for (let i = 1; i < CLIMB.length; i++) { L += Math.hypot(CLIMB[i][0] - CLIMB[i - 1][0], CLIMB[i][1] - CLIMB[i - 1][1]); a.push(L); } return a; })();
function climbAt(u) {
  const L = _climbLen[_climbLen.length - 1] * clamp(u);
  for (let i = 1; i < CLIMB.length; i++) {
    if (L <= _climbLen[i]) {
      const f = (L - _climbLen[i - 1]) / (_climbLen[i] - _climbLen[i - 1]);
      return [lerp(CLIMB[i - 1][0], CLIMB[i][0], f), lerp(CLIMB[i - 1][1], CLIMB[i][1], f), i];
    }
  }
  return [...CLIMB[CLIMB.length - 1], CLIMB.length - 1];
}
function climbU(t) {
  // Bewegung, mit Pause beim Sturz (79.55 – 80.9)
  const mv = (a, b) => clamp((Math.min(t, b) - a) / (b - a)) * (b - a);
  const moving = mv(75.4, 79.55) + mv(80.9, 89.5);
  return .03 + moving * .034;
}
const MOTES = Array.from({ length: 30 }, (_, i) => ({
  ts: 83.0 + i * .19,
  tx: 120 + rnd(i, 401) * 840, ty: 760 + rnd(i, 402) * 300,
}));
function scClimb(ctx, t) {
  const glowTop = prog(t, 81.0, 83.0);
  fillSky(ctx, [[0, '#070B24'], [.38, '#1A2156'], [.58, '#55407E'], [.66, '#B0637A'], [.75, '#3C2E5E'], [1, '#141230']]);
  stars(ctx, t, 140, 111, -40, 1100, .9);
  // ferne Berge
  peaks(ctx, [[-60, 1240], [120, 1110], [260, 1200], [420, 1080], [560, 1170], [760, 1060], [920, 1160], [1140, 1090]], 1500, '#2E2A5E');
  // Hauptberg
  ctx.beginPath();
  ctx.moveTo(-200, 1960);
  ctx.lineTo(180, 1500); ctx.lineTo(330, 1380); ctx.lineTo(420, 1240); ctx.lineTo(555, 1075); ctx.lineTo(660, 1190); ctx.lineTo(760, 1300); ctx.lineTo(900, 1420); ctx.lineTo(1280, 1960);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 1075, 1920, [[0, '#3D3570'], [1, '#191637']]);
  ctx.fill();
  // beleuchtete Flanke
  ctx.beginPath();
  ctx.moveTo(555, 1075); ctx.lineTo(660, 1190); ctx.lineTo(760, 1300); ctx.lineTo(900, 1420); ctx.lineTo(1280, 1960); ctx.lineTo(700, 1960); ctx.lineTo(620, 1500);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10,8,30,.35)';
  ctx.fill();
  // Schnee/Fels-Kanten
  ctx.strokeStyle = 'rgba(200,190,255,.18)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(430, 1230); ctx.lineTo(555, 1075); ctx.lineTo(640, 1170); ctx.stroke();
  // Gipfel-Licht („kehre zu Allah zurück“)
  glow(ctx, 555, 1070, 460, '#FFD48A', .1 + .35 * glowTop);
  rays(ctx, 555, 1060, 11, 900, 2.2, -Math.PI / 2, '#FFE2A8', .1 * glowTop);
  // Pfad
  ctx.save();
  ctx.setLineDash([2, 16]);
  polyline(ctx, CLIMB, 6, 'rgba(240,220,180,.45)');
  ctx.restore();
  // Lichtpunkte, die zu Sternen werden
  ctx.save();
  for (const m of MOTES) {
    if (t < m.ts) continue;
    const u0 = climbU(m.ts);
    const [sx, sy] = climbAt(u0);
    const k = prog(t, m.ts, m.ts + 1.7, E.inOut);
    const x = lerp(sx, m.tx, k) + Math.sin(k * 6) * 30 * (1 - k), y = lerp(sy - 80, m.ty, k);
    const tw = .7 + .3 * Math.sin(t * 3 + m.tx);
    glow(ctx, x, y, 34, '#FFD27A', .5 * tw);
    circle(ctx, x, y, 4.5 * (k > .98 ? tw : 1), rgba('#FFF2C8', .95));
  }
  ctx.restore();
  // Wind
  ctx.save();
  for (let i = 0; i < 60; i++) {
    const ph = ((t - 75.7) * (.8 + rnd(i, 7) * .6) + rnd(i, 8)) % 1;
    const x = lerp(1200, -150, ph), y = 900 + rnd(i, 9) * 1000 + Math.sin(ph * 8 + i) * 30;
    ctx.strokeStyle = `rgba(210,210,255,${.2 * Math.sin(ph * Math.PI) * (1 - glowTop * .5)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 50, y - 4); ctx.stroke();
  }
  ctx.restore();
  // Der Bruder (Rückenansicht)
  const u = climbU(t);
  const [x, y] = climbAt(u);
  const s = lerp(.78, .28, invlerp(1890, 1095, y));
  const fall = prog(t, 79.55, 79.85, E.out) * (1 - prog(t, 80.35, 80.95, E.inOut));
  const walking = !(t > 79.55 && t < 80.9);
  drawBro(ctx, x, y, s, {
    t, back: true, walk: walking ? t * 6 : null, ember: 1.2 + glowTop * .4, kneel: fall, lean: -.05 * (1 - fall),
    armL: fall > .3 ? [-70, 150] : 'down', armR: fall > .3 ? [80, 150] : 'down', coolCol: '#141444', coolA: .35,
  });
  if (fall > .2 && t < 80.6) {
    // Staub beim Aufprall
    for (let i = 0; i < 8; i++) circle(ctx, x + (rnd(i, 3) - .5) * 120 * s, y - rnd(i, 4) * 40 * s, 10 * s + fall * 14 * s, `rgba(190,180,230,${.2 * fall})`);
  }
}

// ============================================================
// 12  Auf dem Gipfel: Morgenlicht, Engel kommen herab (abstrakt)   88.8 – 102.7
// ============================================================
function scSummit(ctx, t) {
  const rt = window.RT ?? t;
  const dawn = prog(t, 88.8, 102.7, E.sine);
  const desc = window01(t, 94.6, 102.7, 1.2);
  const peace = prog(t, 96.8, 101);
  fillSky(ctx, [[0, mixHex('#0A0F2C', '#16234F', dawn)], [.4, mixHex('#24275E', '#43508C', dawn)], [.58, mixHex('#6A4A80', '#E7946A', dawn)], [.68, mixHex('#C07070', '#F8CB82', dawn)], [1, '#2A2342']]);
  stars(ctx, rt, 90, 121, -40, 900, 1 - dawn * .85);
  // Sonne
  const sunY = lerp(1340, 1185, dawn);
  glow(ctx, 760, sunY, 900, '#FFB86A', .25 + .3 * dawn);
  circle(ctx, 760, sunY, 86, mix('#FFC47A', '#FFF1C8', dawn));
  // herabsteigendes Licht
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 120 + i * 140 + Math.sin(rt * .3 + i) * 20;
    const g = ctx.createLinearGradient(0, 600, 0, 1700);
    g.addColorStop(0, `rgba(255,236,190,${(.05 + .09 * desc) * (.6 + .4 * rnd(i, 5))})`);
    g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - 30, 600); ctx.lineTo(x + 30, 600); ctx.lineTo(x + 120, 1700); ctx.lineTo(x - 60, 1700); ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 60; i++) {
    const ph = ((rt - 100) * (.05 + rnd(i, 9) * .05) + rnd(i, 10)) % 1;
    const x = rnd(i, 11) * W + Math.sin(ph * 6 + i) * 30, y = lerp(640, 1750, ph);
    const a = Math.sin(ph * Math.PI) * (.25 + .75 * desc);
    glow(ctx, x, y, 22, '#FFE6B0', .4 * a);
    circle(ctx, x, y, 2.6, rgba('#FFF6DC', a));
  }
  // Bergketten unter ihm
  peaks(ctx, [[-60, 1320], [160, 1250], [330, 1300], [540, 1230], [760, 1310], [930, 1240], [1140, 1300]], 1700, mix('#3A3268', '#7A5878', dawn));
  peaks(ctx, [[-60, 1450], [200, 1370], [420, 1430], [640, 1360], [880, 1440], [1140, 1380]], 1800, mix('#2A2452', '#5A4060', dawn));
  ctx.fillStyle = vgrad(ctx, 1380, 1700, [[0, rgba('#F6C27A', .25 * dawn)], [1, 'rgba(246,194,122,0)']]);
  ctx.fillRect(-50, 1380, W + 100, 320);
  // Gipfelfels
  ctx.beginPath();
  ctx.moveTo(-60, 1960); ctx.lineTo(220, 1690); ctx.lineTo(420, 1640); ctx.lineTo(620, 1630); ctx.lineTo(820, 1680); ctx.lineTo(1140, 1960); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 1630, 1920, [[0, mix('#2A2348', '#4A3650', dawn)], [1, '#120F22']]);
  ctx.fill();
  ctx.strokeStyle = rgba('#FFD9A0', .35 * dawn); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(220, 1690); ctx.lineTo(420, 1640); ctx.lineTo(620, 1630); ctx.lineTo(820, 1680); ctx.stroke();
  // Vögel
  for (let i = 0; i < 5; i++) {
    const ph = ((t - 96) * .06 + i * .13);
    if (ph < 0) continue;
    bird(ctx, lerp(-80, 1160, ph % 1), 1000 + i * 40 + Math.sin(rt + i) * 10, .9, rt * 8 + i, rgba('#2A2140', .7 * peace));
  }
  drawBro(ctx, 520, 1652, 1.04, {
    t: rt, back: true, ember: 1.2 + .3 * desc, breath: true, coolCol: '#18204a', coolA: .3 * (1 - dawn),
    light: lc => lightLinear(lc, 0, -500, 0, 0, '#FFD08A', .35 * dawn, 0),
  });
}

// ============================================================
// 13  Die Glut wird zum Licht, das vor ihm herläuft     102.7 – 111.8
// ============================================================
function scLight(ctx, t) {
  const rt = window.RT ?? t;
  const lift = prog(t, 107.0, 108.6, E.inOut);
  // langsamer, ruhiger Gang über Rezitation und Übersetzung (Echtzeit, damit die Füße nicht rutschen)
  const walkK = prog(rt, 160.5, 216.8, E.lin);
  fillSky(ctx, [[0, '#14204A'], [.38, '#3E4A86'], [.55, '#E08A6A'], [.62, '#F8C884'], [.66, '#FFE3A8'], [1, '#6A5A5A']]);
  const HZ = 1190;
  glow(ctx, 600, HZ - 30, 1000, '#FFC27A', .4);
  circle(ctx, 600, HZ - 10, 105, '#FFF0C6');
  // Hügel
  ridge(ctx, HZ + 40, 70, .003, 31, '#B4786E');
  ridge(ctx, HZ + 150, 90, .0035, 33, '#8E5E64');
  ridge(ctx, HZ + 300, 120, .003, 35, '#5E4258');
  ctx.fillStyle = vgrad(ctx, HZ + 380, H, [[0, '#4A3550'], [1, '#231A2E']]);
  ctx.fillRect(-50, HZ + 380, W + 100, H);
  // goldener Pfad
  const pathGlow = .35 + .65 * lift;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pg = ctx.createLinearGradient(0, HZ, 0, H);
  pg.addColorStop(0, rgba('#FFE3A8', .5 * pathGlow)); pg.addColorStop(1, rgba('#FFB45A', .12 * pathGlow));
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(588, HZ); ctx.bezierCurveTo(560, HZ + 300, 700, HZ + 450, 480, H); ctx.lineTo(760, H); ctx.bezierCurveTo(820, HZ + 450, 640, HZ + 300, 612, HZ); ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Der Bruder geht auf die Sonne zu
  const by = lerp(1760, 1530, walkK), bs = lerp(1.0, .6, walkK);
  const bx = lerp(610, 640, walkK);
  const walking = rt > 160.5;
  drawBro(ctx, bx, by, bs, {
    t: rt, back: true, walk: walking ? rt * 2.4 : null, ember: 1.3 * (1 - lift), breath: true,
    armL: { a: 'down', b: [-40, 40], t: window01(t, 105.0, 108.4, .6) }, coolCol: '#2a2050', coolA: .15,
    light: lc => lightLinear(lc, 0, -500, 0, 0, '#FFD08A', .4, 0),
  });
  // Lichtkugel: steigt auf und läuft voraus (rechts vor ihm)
  const sx = bx - 40 * bs, sy = by - 260 * bs;
  const ox = bx + 130 * bs + Math.sin(rt * 1.7) * 10, oy = by - 330 * bs - Math.sin(rt * 2.1) * 12;
  const x = lerp(sx, ox, lift), y = lerp(sy, oy, lift);
  const r = lerp(14 * bs, 34, lift);
  if (lift <= 0) return;
  glow(ctx, x, y, lerp(200, 520, lift), '#FFD48A', (.35 + .2 * lift) * clamp(lift * 5));
  if (lift < .6) drawEmber(ctx, x, y, 13 * bs * (1 - lift), rt, 1.2 * clamp(lift * 5), { sparks: false });
  circle(ctx, x, y, r * lift, rgba('#FFF8E2', .95 * lift));
  glow(ctx, x, y, r * 3, '#FFFFFF', .5 * lift);
  sparks(ctx, rt, x, y + 10, 16, 777, { rise: 160, spread: 70, size: 4, a: .3 + .7 * lift, col: '#FFE6A8' });
  if (lift > .3) {
    // Lichtspur auf dem Boden vor ihm
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ellipse(ctx, x, by - 8 * bs, 160 * bs, 26 * bs, rgba('#FFE6A8', .25 * lift));
    ctx.restore();
  }
}

// ============================================================
// 14  Dua: „Yā Muqallib al-qulūb …“                   111.8 – 126.3
// ============================================================
function scDua(ctx, t) {
  const lt = t - 111.8;
  const day = prog(t, 111.8, 126.3, E.sine);
  fillSky(ctx, [[0, '#101A44'], [.36, mixHex('#36508E', '#4A6BA6', day)], [.56, mixHex('#E2A07A', '#F0C08E', day)], [.66, '#FBE0AA'], [1, '#5C6A4A']]);
  glow(ctx, 860, 1060, 700, '#FFD9A0', .35);
  circle(ctx, 860, 1060, 70, '#FFF3D2');
  // Hügel
  ridge(ctx, 1290, 90, .0028, 51, '#8FA06E');
  ridge(ctx, 1420, 80, .0032, 53, '#6E8A5A');
  ctx.beginPath(); ctx.moveTo(-60, 1960); ctx.bezierCurveTo(200, 1640, 800, 1600, 1160, 1700); ctx.lineTo(1160, 1960); ctx.closePath();
  ctx.fillStyle = vgrad(ctx, 1600, 1920, [[0, '#56774A'], [1, '#2E4430']]); ctx.fill();
  // Baum
  ctx.fillStyle = '#4A3A30';
  ctx.beginPath(); ctx.moveTo(150, 1700); ctx.quadraticCurveTo(170, 1500, 140, 1320); ctx.lineTo(170, 1320); ctx.quadraticCurveTo(200, 1500, 190, 1700); ctx.fill();
  [[160, 1260, 120], [80, 1320, 90], [240, 1320, 95], [160, 1340, 100]].forEach(([x, y, r], i) => {
    const sw = Math.sin(t * .9 + i) * 4;
    circle(ctx, x + sw, y, r, i % 2 ? '#3F6A48' : '#4E7E54');
  });
  // Gras
  ctx.strokeStyle = 'rgba(40,70,45,.8)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const gx = i * 16, gy = 1700 + Math.sin(i) * 10;
    const sw = Math.sin(t * 1.5 + i * .7) * 7;
    ctx.moveTo(gx, gy + 30); ctx.quadraticCurveTo(gx + sw * .4, gy, gx + sw, gy - 24 - rnd(i, 3) * 20);
  }
  ctx.stroke();
  // Vögel
  for (let i = 0; i < 4; i++) {
    const ph = (lt * .05 + i * .2) % 1;
    bird(ctx, lerp(1150, -100, ph), 900 + i * 50 + Math.sin(t * .8 + i) * 14, .8, t * 7 + i, 'rgba(50,40,70,.6)');
  }
  const z = lerp(1, 1.08, prog(lt, 0, 14.5, E.sine));
  ctx.save();
  zoomAt(ctx, 540, 1500, z);
  // Bittgebet: beide Hände offen erhoben (Handflächen zum Himmel) – keine Glut
  drawBro(ctx, 540, 1640, 1.2, {
    t: window.RT ?? t, kneel: 1, armL: 'duaUp', armR: 'duaUp', handL: 'palm', handR: 'palm',
    headTilt: .06, breath: true, coolCol: '#2a3060', coolA: .12,
    light: lc => lightLinear(lc, 300, 0, -100, 0, '#FFE0A8', .3, 0),
  });
  ctx.restore();
}

// ============================================================
// 15  Abschluss                                    126.3 – 133
// ============================================================
function scOutro(ctx, t) {
  fillSky(ctx, [[0, '#07081A'], [.6, '#140E20'], [1, '#1E1210']]);
  stars(ctx, t, 70, 131, 0, 1900, .35);
  const a1 = prog(t, 126.6, 127.6);
  drawEmber(ctx, 540, 900, 30, t, 1.1 * a1, { seed: 9, nsparks: 16, rise: 12 });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COL_TEXT;
  ctx.shadowColor = 'rgba(255,150,60,.35)'; ctx.shadowBlur = 30;
  ctx.globalAlpha = prog(t, 127.0, 127.35);   // „Halte fest.“ (gesprochen 232,74)
  ctx.font = `500 110px ${FONT_DE}`;
  ctx.fillText('Halte fest.', 540, 1180);
  ctx.globalAlpha = prog(t, 127.7, 127.9);    // „Gib nicht auf …“ (233,81)
  ctx.font = `italic 400 64px ${FONT_DE}`;
  ctx.fillStyle = COL_GOLD;
  ctx.fillText('Gib nicht auf, mein Bruder.', 540, 1280);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = prog(t, 128.8, 128.9) * .8;   // „Teile diese Erinnerung“ (235,81)
  ctx.font = `600 24px ${FONT_UI}`;
  ctx.letterSpacing = '6px';
  ctx.fillStyle = COL_LABEL;
  ctx.fillText('TEILE DIESE ERINNERUNG', 543, 1480);
  ctx.letterSpacing = '0px';
  ctx.font = `italic 400 40px ${FONT_DE}`;
  ctx.globalAlpha = prog(t, 129.2, 129.4) * .75;  // „vielleicht stärkt …“ (237,49)
  ctx.fillText('Vielleicht stärkt sie heute ein Herz.', 540, 1540);
  ctx.restore();
}

const SCENES = [
  { a: 0, b: 6.2, f: scIntro },
  { a: 6.2, b: 13.35, f: scHand },
  { a: 13.35, b: 23.15, f: scHill },
  { a: 23.15, b: 26.35, f: scCrowd },
  { a: 26.35, b: 33.8, f: scExam },
  { a: 33.8, b: 40.55, f: scFriends },
  { a: 40.55, b: 48.2, f: scMoney },
  { a: 48.2, b: 53.0, f: scPrayer },
  { a: 53.0, b: 66.8, f: scStranger },
  { a: 66.8, b: 75.7, f: scBurn },
  { a: 75.7, b: 88.8, f: scClimb },
  { a: 88.8, b: 102.7, f: scSummit },
  { a: 102.7, b: 111.8, f: scLight },
  { a: 111.8, b: 126.3, f: scDua },
  { a: 126.3, b: 133.0, f: scOutro },
];
const DURATION = 133.0;
