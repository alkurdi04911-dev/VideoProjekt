'use strict';
// ------------------------------------------------------------
//  Szenen „Zwei Männer“ – Hochformat 1080 × 1920, 30 fps
//  Nutzt engine.js & chars.js aus ../../src (nur Männer, Gesichter ohne Augen/Mund).
//  Alle Zeitpunkte kommen aus K (zeiten.js).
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
const at = (t, a, d = .6, e = E.out) => e(invlerp(a, a + d, t));

const NEON = ['#FF3E9A', '#25D9FF', '#9B5CFF', '#FF9F1C', '#38F2A6'];

// ---------- Gemeinsame Kulissen-Helfer ----------
function skylineCanvas(key, w, h, seed, o = {}) {
  return cached(key, w, h, c => {
    let x = -20, i = 0;
    const baseY = h;
    while (x < w + 20) {
      const bw = lerp(o.wMin || 70, o.wMax || 165, rnd(i, seed));
      const bh = lerp(o.hMin || 140, o.hMax || h * .9, Math.pow(rnd(i, seed + 1), 1.25));
      const col = mixHex(o.col || '#181A38', o.col2 || '#24264C', rnd(i, seed + 5));
      c.fillStyle = col;
      c.fillRect(x, baseY - bh, bw - 3, bh);
      if (rnd(i, seed + 2) > .74) c.fillRect(x + bw * .45, baseY - bh - 30, 4, 30);
      const ww = o.win || 9, wh = ww * 1.5, gx = ww * 2.3, gy = wh * 1.9;
      for (let yy = baseY - bh + 18; yy < baseY - 10; yy += gy) {
        for (let xx = x + 10; xx < x + bw - 14; xx += gx) {
          const r = rnd(Math.floor(xx * 7 + yy * 13), seed + 3);
          if (r > (o.lit || .64)) {
            c.fillStyle = r > .92
              ? 'rgba(140,200,255,.72)'
              : `rgba(255,${190 + Math.floor(r * 50)},120,${.32 + r * .45})`;
            c.fillRect(xx, yy, ww, wh);
          }
        }
      }
      x += bw; i++;
    }
  });
}

function mosque(c, x, y, s, col, win, a = 1) {
  c.save();
  c.globalAlpha = a;
  c.translate(x, y); c.scale(s, s);
  c.fillStyle = col;
  c.fillRect(-120, -120, 240, 120);
  c.beginPath(); c.ellipse(0, -120, 82, 96, 0, Math.PI, TAU); c.fill();
  c.fillRect(-3, -250, 6, 40);
  crescent(c, 0, -262, 10, win, a);
  c.fillStyle = col;
  c.fillRect(150, -330, 34, 330);
  c.fillRect(142, -250, 50, 10);
  c.beginPath(); c.moveTo(150, -330); c.lineTo(167, -380); c.lineTo(184, -330); c.fill();
  c.fillStyle = win;
  for (let i = 0; i < 4; i++) { rrect(c, -95 + i * 52, -88, 22, 46, 11); c.fill(); }
  rrect(c, 160, -300, 14, 30, 7); c.fill();
  c.restore();
  glow(c, x, y - 70 * s, 300 * s, win, .25 * a);
}

function bird(c, x, y, s, ph, col) {
  c.save();
  c.translate(x, y); c.scale(s, s);
  const f = Math.sin(ph) * 10;
  c.strokeStyle = col; c.lineWidth = 3.2; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-18, -f); c.quadraticCurveTo(-8, -6 - f * .3, 0, 0);
  c.quadraticCurveTo(8, -6 - f * .3, 18, -f);
  c.stroke();
  c.restore();
}

function prayerMat(c, cx, cy, w = 360, skew = 26) {
  c.save();
  c.beginPath();
  c.moveTo(cx - w / 2, cy + 12);
  c.lineTo(cx + w / 2, cy + 12);
  c.lineTo(cx + w / 2 + skew, cy - 22);
  c.lineTo(cx - w / 2 + skew, cy - 22);
  c.closePath();
  c.fillStyle = PAL.mat; c.fill();
  c.strokeStyle = PAL.matGold; c.lineWidth = 4; c.stroke();
  c.beginPath();
  c.moveTo(cx + w * .34, cy + 7);
  c.quadraticCurveTo(cx + w * .42, cy - 26, cx + w * .48, cy - 17);
  c.stroke();
  c.restore();
}

function rolledMat(c, x, y, s = 1) {
  c.save();
  c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#244A3D';
  rrect(c, -18, -140, 36, 140, 10); c.fill();
  c.fillStyle = '#335E4E';
  ellipse(c, 0, -140, 18, 7, '#335E4E');
  c.strokeStyle = rgba(PAL.matGold, .55); c.lineWidth = 2;
  c.beginPath(); c.arc(0, -140, 10, 0, TAU * .85); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.35)';
  c.fillRect(-18, -75, 36, 5);
  c.restore();
}

function heartLight(c, x, y, r, t, power = 1) {
  if (power <= 0) return;
  const p = power * (.88 + .12 * Math.sin(t * 2.2));
  glow(c, x, y, r * 1.9, '#FFAE4A', .28 * p);
  glow(c, x, y, r * .85, '#FFE0A0', .42 * p);
  circle(c, x, y, r * .1, rgba('#FFF7E0', .75 * p));
}

// Mann 2 einheitlich (dunkle moderne Kleidung, wiedererkennbar durch alle Szenen)
function drawMan2(c, x, y, s, o = {}) {
  return drawPerson(c, x, y, s, {
    shirt: '#323B54',
    pants: '#1C2030',
    jacket: '#23283A',
    hair: '#1D1816',
    style: 'short',
    ...o,
  });
}

function drawSplitDivider(c, x = 540, a = 1) {
  c.save();
  c.globalAlpha = a;
  const g = c.createLinearGradient(0, 740, 0, 1880);
  g.addColorStop(0, 'rgba(242,196,109,0)');
  g.addColorStop(.15, 'rgba(242,196,109,.55)');
  g.addColorStop(.85, 'rgba(242,196,109,.45)');
  g.addColorStop(1, 'rgba(242,196,109,0)');
  c.fillStyle = g;
  c.fillRect(x - 2, 740, 4, 1140);
  c.restore();
}

function drawNotifDot(c, x, y, s, col, a) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = a;
  c.translate(x, y); c.scale(s, s);
  glow(c, 0, 0, 62, col, .35);
  rrect(c, -26, -26, 52, 52, 14);
  c.fillStyle = col; c.fill();
  circle(c, 22, -22, 11, '#FF2D2D');
  c.restore();
}

// ============================================================
// 1  Einstieg: Zwei Männer, dieselbe Stadt, zwei Herzen
// ============================================================
function scIntro(c, t) {
  const splitIn = prog(t, 0.2, 2.2, E.out);
  const pulse = prog(t, K.herzen - .3, K.herzen + 1.5, E.inOut);

  // Linke Hälfte: ruhige Sternennacht mit warmem Horizont
  c.save();
  c.beginPath(); c.rect(0, 0, 540, H); c.clip();
  fillSky(c, [[0, '#070B1E'], [.48, '#171E48'], [.74, '#3B2D52'], [1, '#1B162C']]);
  stars(c, t, 110, 11, 0, 1280, .9, 0, 540);
  crescent(c, 160, 860, 34, '#F6EBCF', .95, .44);
  c.drawImage(skylineCanvas('intro_l', 600, 380, 7, { hMax: 330, win: 6, col: '#1A1C3E', col2: '#27264D', lit: .72 }), -20, 1160);
  glow(c, 270, 1450, 420, '#FFB45A', .14 + .12 * pulse);
  c.fillStyle = vgrad(c, 1520, H, [[0, '#221E3E'], [1, '#0F0D1E']]);
  c.fillRect(0, 1520, 540, 400);
  drawBro(c, 270, 1745, 1.0, {
    t, armL: 'down', armR: 'heart', headTilt: -.06, breath: true,
    coolCol: '#1b2050', coolA: .25,
    light: lc => lightRadial(lc, 0, -240, 260, '#FFB860', .38 + .25 * pulse),
  });
  heartLight(c, 270, 1505, 95, t, .65 + .55 * pulse);
  sparks(c, t, 270, 1505, 10, 21, { rise: 240, spread: 80, size: 3.4, a: .5 + .4 * pulse, col: '#FFD48A' });
  c.restore();

  // Rechte Hälfte: kalte Neon-Stadt, Handylicht
  c.save();
  c.beginPath(); c.rect(540, 0, 540, H); c.clip();
  fillSky(c, [[0, '#050816'], [.5, '#121330'], [.78, '#1F1436'], [1, '#0D0C1C']]);
  stars(c, t, 45, 29, 0, 1150, .4, 540, W);
  glow(c, 810, 1340, 460, '#25D9FF', .11);
  glow(c, 920, 1280, 360, '#FF3E9A', .09);
  c.drawImage(skylineCanvas('intro_r', 600, 410, 19, { hMax: 370, win: 6, col: '#13132B', col2: '#1F1A3B', lit: .65 }), 520, 1130);
  c.fillStyle = vgrad(c, 1520, H, [[0, '#16162E'], [1, '#090916']]);
  c.fillRect(540, 1520, 540, 400);
  drawMan2(c, 810, 1745, 1.0, {
    t, armR: 'phone', armL: 'down', phone: 'R', headDown: 1, screenCol: '#7CC4FF',
    coolCol: '#101840', coolA: .4,
  });
  // schwebende Benachrichtigungen um Mann 2
  const ns = [[655, 1280, '#FF3E6C', 0], [955, 1340, '#7B61FF', 1.4], [690, 1140, '#25D9FF', 2.8]];
  ns.forEach(([nx, ny, col, ph], i) => {
    const a = (.35 + .45 * Math.sin(t * 2 + ph)) * splitIn;
    drawNotifDot(c, nx, ny + Math.sin(t * 1.8 + i) * 12, .72, col, Math.max(0, a) * .65);
  });
  c.restore();

  drawSplitDivider(c, 540, splitIn);
}

// ============================================================
// 2  Der Morgen (Faǧr): Gebet vs. Wecker & kein Gebet
// ============================================================
function scFajr(c, t) {
  const focusR = prog(t, K.andere_morgen - .4, K.andere_morgen + .8, E.inOut);
  const l = Math.max(0, t - K.morgen);

  // --- LINKS: Mann 1 im Morgengebet ---
  c.save();
  c.beginPath(); c.rect(0, 0, 540, H); c.clip();
  const dawn = prog(t, K.morgen, K.andere_morgen, E.sine);
  fillSky(c, [[0, mixHex('#0A102B', '#182452', dawn)], [.6, mixHex('#1D244A', '#3D3B68', dawn)], [1, '#1A1628']]);
  // Fenster mit Morgendämmerung
  const wx = 70, wy = 840, ww = 380, wh = 460;
  c.save();
  rrect(c, wx, wy, ww, wh, 12); c.clip();
  fillSky(c, [[0, '#1B285E'], [.52, '#7D5A82'], [.82, '#E89B6C'], [1, '#FAD394']], wy, wy + wh);
  mosque(c, wx + 255, wy + wh - 10, .42, '#281E42', '#FFD68A', .9);
  c.restore();
  c.strokeStyle = '#332C4A'; c.lineWidth = 14; rrect(c, wx, wy, ww, wh, 12); c.stroke();
  c.lineWidth = 7;
  c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
  // Boden + Teppich
  c.fillStyle = vgrad(c, 1520, H, [[0, '#2C2234'], [1, '#14101C']]);
  c.fillRect(0, 1520, 540, 400);
  prayerMat(c, 275, 1695, 340, 22);
  rays(c, 260, -160, 7, 2100, .24, Math.PI / 2, '#FFE2A8', .08 + .07 * dawn);
  // Gebetsablauf: Qiyām → Rukūʿ → Iʿtidāl → Suǧūd
  let p = 0;
  if (l < 2.2) p = 0;
  else if (l < 3.4) p = prog(l, 2.2, 3.4);
  else if (l < 4.4) p = 1;
  else if (l < 5.3) p = 1 + prog(l, 4.4, 5.3);
  else p = 2 + prog(l, 5.6, 7.0);
  drawBroSide(c, 190, 1690, .96, p, { warm: .8 + .35 * dawn });
  if (focusR > 0) { c.fillStyle = `rgba(5,7,18,${.35 * focusR})`; c.fillRect(0, 0, 540, H); }
  c.restore();

  // --- RECHTS: Mann 2 drückt Wecker weg, Zeit vergeht ---
  c.save();
  c.beginPath(); c.rect(540, 0, 540, H); c.clip();
  fillSky(c, [[0, '#090A18'], [.65, '#15162A'], [1, '#0C0D1A']]);
  // Boden
  c.fillStyle = vgrad(c, 1520, H, [[0, '#1D1D32'], [1, '#0D0D1A']]);
  c.fillRect(540, 1520, 540, 400);
  // Digitaler Wecker auf dem Nachttisch (Uhrzeit springt durch den Tag)
  c.fillStyle = '#25263C'; rrect(c, 585, 1430, 165, 145, 8); c.fill();
  c.fillStyle = '#121320'; rrect(c, 600, 1348, 135, 76, 10); c.fill();
  const times = ['05:12', '09:40', '14:30', '18:05', '21:15'];
  const idx = t < K.vergeht ? 0 : Math.min(times.length - 1, 1 + Math.floor((t - K.vergeht) * .7));
  const blink = idx === 0 && t > K.andere_morgen && t < K.vergeht ? (.5 + .5 * Math.sin(t * 16)) : 1;
  c.save();
  c.font = `700 40px ${FONT_UI}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = rgba(idx === 0 ? '#FF5252' : '#7FA8D8', .35 + .65 * blink);
  c.shadowColor = idx === 0 ? '#FF3A3A' : '#4A88D8'; c.shadowBlur = 18;
  c.fillText(times[idx], 668, 1387);
  c.restore();
  // Bett (vereinfacht, stilisiert, Seitenansicht)
  c.fillStyle = '#2A2842'; rrect(c, 745, 1450, 320, 165, 14); c.fill();
  c.fillStyle = '#1D1B30'; c.fillRect(745, 1560, 320, 60);
  // Kissen + schlafender Mann 2 unter der Decke
  ellipse(c, 815, 1455, 58, 26, '#3D425E');
  // Kopf auf dem Kissen
  circle(c, 818, 1435, 32, PAL.skinSh);
  c.beginPath(); c.arc(818, 1432, 33, Math.PI * .95, TAU * .98); c.fillStyle = '#1D1816'; c.fill();
  // Decke über dem Körper
  c.beginPath();
  c.moveTo(845, 1432);
  c.quadraticCurveTo(960, 1395, 1070, 1445);
  c.lineTo(1070, 1565); c.lineTo(755, 1565); c.lineTo(755, 1480);
  c.closePath();
  c.fillStyle = '#313B58'; c.fill();
  // Arm drückt den Wecker weg oder hält Handy
  const snooze = window01(t, K.andere_morgen, K.vergeht, .4);
  if (snooze > .05) {
    const hx = lerp(850, 668, snooze), hy = lerp(1465, 1348, snooze);
    polyline(c, [[855, 1465], [lerp(810, 745, snooze), 1410], [hx, hy]], 24, '#323B54');
    circle(c, hx, hy, 12, PAL.skin);
  } else if (t >= K.vergeht) {
    // Handy leuchtet kalt im Gesicht
    polyline(c, [[870, 1475], [840, 1415], [785, 1365]], 24, '#323B54');
    rrect(c, 768, 1332, 26, 42, 5); c.fillStyle = '#11141E'; c.fill();
    rrect(c, 771, 1335, 20, 34, 3); c.fillStyle = '#7CC4FF'; c.fill();
    glow(c, 785, 1355, 130, '#7CC4FF', .32);
  }
  // Große Uhr-Ringe im Hintergrund, die rasend weiterdrehen (Tage verrinnen)
  if (t > K.vergeht) {
    const a = at(t, K.vergeht, .8) * .35;
    c.save(); c.globalAlpha = a;
    const cx = 815, cy = 1040;
    c.strokeStyle = '#8FA4D4'; c.lineWidth = 4;
    c.beginPath(); c.arc(cx, cy, 120, 0, TAU); c.stroke();
    const ang1 = (t - K.vergeht) * 3.4, ang2 = ang1 / 12;
    polyline(c, [[cx, cy], [cx + Math.cos(ang1) * 90, cy + Math.sin(ang1) * 90]], 4, '#A6BEE8');
    polyline(c, [[cx, cy], [cx + Math.cos(ang2) * 58, cy + Math.sin(ang2) * 58]], 6, '#C8D8F5');
    c.restore();
  }
  // Eingerollter, ungenutzter Gebetsteppich im Vordergrund
  rolledMat(c, 610, 1785, 1.05);
  if (focusR < 1) { c.fillStyle = `rgba(5,7,18,${.32 * (1 - focusR)})`; c.fillRect(540, 0, 540, H); }
  c.restore();

  drawSplitDivider(c, 540, 1);
}

// ============================================================
// 3  Haupt-Hadith: Ṣaḥīḥ Muslim 2999 – Der Bruder auf dem Hügel
// ============================================================
function scHadith1(c, t) {
  const dank = prog(t, K.h_dank, K.h_geduld, E.sine);
  const storm = prog(t, K.pruefungen - .4, K.pruefungen + 1.8, E.inOut);
  fillSky(c, [
    [0, mixHex('#080C24', '#0F1530', storm)],
    [.45, mixHex('#1B245A', '#262946', storm)],
    [.68, mixHex('#8A556E', '#4C4058', storm)],
    [.78, mixHex('#E8A66A', '#6A505E', storm)],
    [1, '#141226'],
  ]);
  stars(c, t, 140, 33, 0, 1180, .8 * (1 - storm * .5));
  crescent(c, 870, 900, 38, '#F6EBCF', .9 * (1 - storm * .4), .44);
  // Weite Hügelkette
  ridge(c, 1380, 95, .0028, 12, mixHex('#2A2454', '#1F1E3A', storm));
  ridge(c, 1510, 80, .0036, 15, '#1D193A');
  // Vordergrund-Kuppe
  c.beginPath();
  c.moveTo(-60, H + 40);
  c.bezierCurveTo(220, 1650, 760, 1580, W + 60, 1660);
  c.lineTo(W + 60, H + 40); c.closePath();
  c.fillStyle = vgrad(c, 1580, H, [[0, '#221D40'], [1, '#0F0D20']]);
  c.fill();
  // Sanfter Wind / aufziehende Wolken bei „Und dann kamen die Prüfungen“
  if (storm > 0) {
    c.save();
    for (let i = 0; i < 36; i++) {
      const ph = ((t - K.pruefungen) * .45 + rnd(i, 41)) % 1;
      const x = lerp(1200, -140, ph), y = 920 + rnd(i, 42) * 650;
      c.strokeStyle = `rgba(170,185,225,${.22 * storm * Math.sin(ph * Math.PI)})`;
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 70, y + 8); c.stroke();
    }
    c.restore();
  }
  const z = lerp(1, 1.07, prog(t, K.hadith, K.pruef_end, E.sine));
  c.save();
  zoomAt(c, 540, 1560, z);
  drawBro(c, 540, 1645, 1.08, {
    t, armL: 'down', armR: 'heart', headTilt: -.05, breath: true,
    coolCol: '#1c2458', coolA: .26,
    light: lc => lightRadial(lc, 0, -235, 300, '#FFC06A', .42 + .28 * dank),
  });
  heartLight(c, 540, 1385, 125, t, .75 + .45 * dank);
  sparks(c, t, 540, 1385, 14, 51, { rise: 320, spread: 130, size: 3.8, a: .65 + .35 * dank, col: '#FFD48A' });
  c.restore();
}

// ============================================================
// 4  Prüfung 1: Die Kündigung (im Regen vor dem Bürogebäude)
// ============================================================
function scJob(c, t) {
  const calm = prog(t, K.kein_fluch, K.versorger + 2.0, E.inOut);
  const skyGold = prog(t, K.blick_himmel, K.job_end, E.sine);
  fillSky(c, [
    [0, mixHex('#0B1022', '#141B36', skyGold)],
    [.52, mixHex('#1F263C', '#343652', skyGold)],
    [.8, mixHex('#30364C', '#6B5556', skyGold)],
    [1, '#121422'],
  ]);
  // Bürogebäude & gläserner Eingang im Hintergrund
  c.drawImage(skylineCanvas('job_city', 1200, 620, 61, { hMax: 560, win: 8, col: '#141A2E', col2: '#1E2540', lit: .7 }), -60, 960);
  // Firmen-Fassade links
  c.fillStyle = '#192038'; c.fillRect(-20, 960, 480, 650);
  c.fillStyle = '#253152';
  for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) {
    c.fillRect(35 + col * 135, 1020 + r * 120, 95, 76);
  }
  // Glastür
  rrect(c, 130, 1370, 200, 240, 6); c.fillStyle = '#3A4B72'; c.fill();
  glow(c, 230, 1490, 240, '#9EC4FF', .16);
  // Gehweg
  c.fillStyle = vgrad(c, 1600, H, [[0, '#22263A'], [1, '#0F111D']]);
  c.fillRect(-40, 1600, W + 80, 360);
  // Sanfte Lichtstrahlen durch die Wolken bei „Al-ḥamdu lillāh“
  if (skyGold > 0) {
    rays(c, 600, -260, 9, 2400, .32, Math.PI / 2, '#FFE0A4', .1 * skyGold);
  }
  // Mann 1 mit Karton (Bürosachen) und Kündigungsschreiben
  const bx = lerp(420, 600, prog(t, K.kuendigung, K.kein_fluch, E.out));
  const walk = t < K.kein_fluch ? (t - K.kuendigung) * 4.5 : null;
  drawBro(c, bx, 1745, 1.08, {
    t, walk, breath: true,
    armL: [-76, 98], armR: [84, 90],
    headTilt: lerp(.12, -.1, calm),
    coolCol: '#1b2646', coolA: .32 * (1 - skyGold * .45),
    light: lc => {
      if (skyGold > 0) lightRadial(lc, 0, -250, 320, '#FFD080', .52 * skyGold);
    },
    extra: (cx, J) => {
      // Umzugskarton in der linken Hand
      const kx = J.handL[0] - 42, ky = J.handL[1] - 58;
      cx.save();
      // Becher & Notizbuch schauen oben heraus
      cx.fillStyle = '#D9D2C4'; rrect(cx, kx + 18, ky - 28, 28, 34, 4); cx.fill();
      cx.fillStyle = '#4A6FA5'; rrect(cx, kx + 60, ky - 38, 38, 46, 4); cx.fill();
      // Karton
      cx.fillStyle = '#B88A56'; rrect(cx, kx, ky, 126, 96, 6); cx.fill();
      cx.fillStyle = '#996F40'; cx.fillRect(kx, ky, 126, 18);
      cx.fillStyle = '#7A5630'; rrect(cx, kx + 42, ky + 34, 42, 14, 7); cx.fill();
      cx.restore();
      // Kündigungsbrief in der rechten Hand
      const px = J.handR[0] + 12, py = J.handR[1] - 28;
      cx.save();
      cx.translate(px, py); cx.rotate(.12 - calm * .08);
      cx.fillStyle = '#F2ECE0'; rrect(cx, -38, -50, 76, 94, 4); cx.fill();
      cx.fillStyle = '#B83C3C'; cx.fillRect(-32, -40, 64, 15);
      cx.fillStyle = '#FFF5E6'; cx.font = `700 9px ${FONT_UI}`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('KÜNDIGUNG', 0, -32);
      cx.strokeStyle = 'rgba(60,65,90,.5)'; cx.lineWidth = 2.4;
      cx.beginPath();
      for (let i = 0; i < 4; i++) { cx.moveTo(-26, -12 + i * 12); cx.lineTo(24 - (i % 2) * 10, -12 + i * 12); }
      cx.stroke();
      cx.restore();
    },
  });
  // Warmes Herzlicht beim Vertrauen auf Allah
  if (calm > 0) {
    heartLight(c, bx, 1475, 115, t, .85 * calm);
    sparks(c, t, bx, 1475, 12, 67, { rise: 260, spread: 100, size: 3.6, a: calm * .85, col: '#FFD48A' });
  }
  // Regen wird leichter, als Ruhe einkehrt
  rain(c, t, 190, 17, .32 * (1 - skyGold * .55), -.14, 2100, 48);
  for (let i = 0; i < 18; i++) {
    const ph = (t * 1.6 + rnd(i, 62)) % 1;
    const rx = rnd(i, 63) * W, ry = 1630 + rnd(i, 64) * 240;
    c.strokeStyle = `rgba(180,205,245,${.28 * (1 - ph) * (1 - skyGold * .5)})`; c.lineWidth = 2;
    c.beginPath(); c.ellipse(rx, ry, 4 + ph * 22, 1.5 + ph * 6, 0, 0, TAU); c.stroke();
  }
}

// ============================================================
// 5  Prüfung 2: Zerbrochene Ehe (NUR Mann 1 – leeres Haus, 2 Tassen, Ring, Koffer)
// ============================================================
function scMarriage(c, t) {
  const dua = prog(t, K.ehe_knie - .3, K.ehe_knie + 1.3, E.inOut);
  const lightIn = prog(t, K.ehe_alhamdu, K.ehe_end, E.sine);
  const FL = 1560;
  // Stilles Wohnzimmer
  fillSky(c, [[0, '#0B0E22'], [.55, '#151934'], [1, '#1C203B']], 0, FL);
  c.fillStyle = vgrad(c, FL, H, [[0, '#271F2E'], [1, '#110E18']]);
  c.fillRect(-40, FL, W + 80, H - FL + 40);
  // Abendfenster links
  const wx = 75, wy = 860, ww = 290, wh = 430;
  c.save(); rrect(c, wx, wy, ww, wh, 10); c.clip();
  fillSky(c, [[0, '#101838'], [.65, mixHex('#2A335C', '#705870', lightIn)], [1, mixHex('#3D4468', '#E2A870', lightIn)]], wy, wy + wh);
  stars(c, t, 35, 71, wy, wy + 250, .65, wx, wx + ww);
  c.restore();
  c.strokeStyle = '#2B2B48'; c.lineWidth = 14; rrect(c, wx, wy, ww, wh, 10); c.stroke();
  c.lineWidth = 7;
  c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
  // Geschlossene Tür rechts + gepackter Koffer direkt vor der Tür
  c.fillStyle = '#1E1A2E'; c.fillRect(810, 990, 210, 570);
  c.fillStyle = '#2B2338'; c.fillRect(826, 1006, 178, 554);
  circle(c, 852, 1300, 8, '#A98A54');
  // Koffer an der Tür (sauber getrennt vom leeren Stuhl)
  c.fillStyle = '#4B3A36'; rrect(c, 862, 1412, 118, 150, 12); c.fill();
  c.strokeStyle = '#332624'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(897, 1412); c.lineTo(897, 1388); c.lineTo(945, 1388); c.lineTo(945, 1412); c.stroke();
  c.fillStyle = '#6B524A'; c.fillRect(884, 1412, 10, 150); c.fillRect(948, 1412, 10, 150);

  // Sanfter Lichtstrahl aus dem Fenster beim Duʿāʾ
  if (lightIn > 0) {
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(wx + ww, wy + 80, 760, 1850);
    g.addColorStop(0, rgba('#FFE0A4', .22 * lightIn)); g.addColorStop(1, 'rgba(255,224,164,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(wx + ww, wy + 20); c.lineTo(wx + ww, wy + wh); c.lineTo(900, H); c.lineTo(300, H); c.fill();
    c.restore();
  }

  // Phase 1: Am Tisch mit zwei Tassen, leerem Stuhl, Ehering & Brief → blendet sanft zu Phase 2: Gebet/Duʿāʾ
  if (dua < .98) {
    c.save();
    c.globalAlpha = 1 - dua;
    // Leerer Stuhl rechts vom Tisch (mit Lehne rechts)
    c.fillStyle = '#3D3040';
    c.fillRect(760, 1495, 18, 275); c.fillRect(665, 1615, 16, 155);
    c.fillRect(665, 1615, 113, 16);
    // Mann 1 sitzt links am Tisch (gesenkter Kopf)
    drawBro(c, 225, 1825, 1.0, {
      t, kneel: .64, armL: [-28, 118], armR: [88, 92], headTilt: .18, breath: true,
      coolCol: '#141a42', coolA: .38,
    });
    // Holztisch in der Mitte
    const ty = 1605;
    c.fillStyle = '#5E4436'; rrect(c, 270, ty, 430, 26, 6); c.fill();
    c.fillStyle = '#3D2B23'; c.fillRect(298, ty + 26, 22, 155); c.fillRect(652, ty + 26, 22, 155);
    // Zwei Tassen (links + rechts verlassen)
    c.fillStyle = '#DDD5C7'; rrect(c, 330, ty - 34, 34, 34, 6); c.fill();
    c.fillStyle = '#B8B2AA'; rrect(c, 608, ty - 34, 34, 34, 6); c.fill();
    // Gefalteter Brief + goldener Ehering auf dem Tisch
    c.fillStyle = '#EAE3D5'; c.fillRect(425, ty - 14, 92, 14);
    c.strokeStyle = '#E8BE62'; c.lineWidth = 4.5;
    c.beginPath(); c.ellipse(558, ty - 10, 14, 8, 0, 0, TAU); c.stroke();
    glow(c, 558, ty - 10, 32, '#FFD57A', .35);
    c.restore();
  }

  // Phase 2: Auf dem Gebetsteppich im stillen Bittgebet
  if (dua > .02) {
    c.save();
    c.globalAlpha = dua;
    prayerMat(c, 515, 1735, 390, 26);
    drawBro(c, 515, 1730, 1.12, {
      t, kneel: 1, armL: 'duaUp', armR: 'duaUp', handL: 'palm', handR: 'palm',
      headTilt: .08, breath: true, coolCol: '#1a2048', coolA: .22 * (1 - lightIn * .5),
      light: lc => lightRadial(lc, 0, -210, 280, '#FFD488', .48 * (.4 + .6 * lightIn)),
    });
    heartLight(c, 515, 1500, 105, t, .5 + .55 * lightIn);
    sparks(c, t, 515, 1490, 12, 77, { rise: 260, spread: 120, size: 3.5, a: .7 * lightIn, col: '#FFE0A0' });
    c.restore();
  }
}

// ============================================================
// 6  Prüfung 3: Krankheit & Krankenhaus (Ṣaḥīḥ al-Buḫārī 5641)
// ============================================================
function scIllness(c, t) {
  const mercy = prog(t, K.dorn1 - .5, K.suenden + 2.0, E.sine);
  const FL = 1580;
  // Kühles Krankenhauszimmer, das sich im Licht der Barmherzigkeit erwärmt
  fillSky(c, [
    [0, mixHex('#0E1628', '#172038', mercy)],
    [.6, mixHex('#1B2840', '#2D354C', mercy)],
    [1, mixHex('#23324B', '#3E4054', mercy)],
  ], 0, FL);
  c.fillStyle = vgrad(c, FL, H, [[0, '#222B3E'], [1, '#101420']]);
  c.fillRect(-40, FL, W + 80, H - FL + 40);
  // Fenster links
  const wx = 55, wy = 860, ww = 310, wh = 440;
  c.save(); rrect(c, wx, wy, ww, wh, 10); c.clip();
  fillSky(c, [[0, '#142044'], [.55, mixHex('#2E3E66', '#9A6C74', mercy)], [1, mixHex('#495B82', '#F5C484', mercy)]], wy, wy + wh);
  c.restore();
  c.strokeStyle = '#33405C'; c.lineWidth = 14; rrect(c, wx, wy, ww, wh, 10); c.stroke();
  // Warmes Licht durch das Fenster (sanft von außen oben, ohne harte Kegelspitze)
  if (mercy > 0) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const lg = c.createLinearGradient(wx + 40, wy, 720, 1780);
    lg.addColorStop(0, rgba('#FFE3A8', .22 * mercy));
    lg.addColorStop(.65, rgba('#FFE3A8', .08 * mercy));
    lg.addColorStop(1, 'rgba(255,227,168,0)');
    c.fillStyle = lg;
    c.beginPath();
    c.moveTo(wx + ww, wy + 10); c.lineTo(wx + ww, wy + wh); c.lineTo(840, H); c.lineTo(200, H);
    c.closePath(); c.fill();
    c.restore();
    rays(c, wx - 160, wy - 380, 7, 2200, .24, Math.PI * .36, '#FFE3A8', .08 * mercy);
  }
  // EKG-Monitor rechts an der Wand/Ständer
  const mx = 755, my = 1140, mw = 245, mh = 160;
  c.fillStyle = '#253048'; c.fillRect(mx + mw / 2 - 8, my + mh, 16, 360);
  rrect(c, mx - 12, my - 12, mw + 24, mh + 24, 14); c.fillStyle = '#1E263A'; c.fill();
  rrect(c, mx, my, mw, mh, 8); c.fillStyle = '#09141C'; c.fill();
  // Animierte EKG-Linie
  c.save();
  rrect(c, mx, my, mw, mh, 8); c.clip();
  c.strokeStyle = '#38F2A6'; c.lineWidth = 3.2; c.shadowColor = '#38F2A6'; c.shadowBlur = 10;
  c.beginPath();
  for (let px = 0; px <= mw; px += 3) {
    const ph = ((px / 85 - t * 1.15) % 1 + 1) % 1;
    let dy = 0;
    if (ph > .42 && ph < .47) dy = -12;
    else if (ph >= .47 && ph < .52) dy = -48;
    else if (ph >= .52 && ph < .56) dy = 20;
    else if (ph >= .62 && ph < .72) dy = -10 * Math.sin((ph - .62) * Math.PI * 10);
    const y = my + mh * .58 + dy;
    px === 0 ? c.moveTo(mx + px, y) : c.lineTo(mx + px, y);
  }
  c.stroke();
  c.shadowBlur = 0;
  c.font = `700 22px ${FONT_UI}`; c.fillStyle = '#38F2A6'; c.textAlign = 'right';
  c.fillText('72 BPM', mx + mw - 14, my + 30);
  c.restore();

  // Infusionsständer links vom Bett
  const ivx = 200;
  c.strokeStyle = '#7E8CA8'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(ivx, 1660); c.lineTo(ivx, 1080); c.moveTo(ivx - 36, 1080); c.lineTo(ivx + 36, 1080); c.stroke();
  rrect(c, ivx - 20, 1105, 40, 74, 12); c.fillStyle = 'rgba(185,220,255,.55)'; c.fill();
  c.strokeStyle = 'rgba(200,225,255,.45)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(ivx, 1179); c.bezierCurveTo(ivx, 1340, 290, 1430, 390, 1465); c.stroke();
  // Fallender Tropfen
  const dp = (t * .9) % 1;
  circle(c, ivx, 1188 + dp * 38, 3.2, 'rgba(210,240,255,.85)');

  // Krankenhausbett
  const bx = 260, by = 1480, bw = 540;
  // Gestell
  c.fillStyle = '#5E6D8A';
  c.fillRect(bx, by + 65, bw, 22);
  c.fillRect(bx + 14, by - 45, 16, 230);
  c.fillRect(bx + bw - 30, by + 10, 16, 175);
  // Kopfteil + Kissen
  c.fillStyle = '#D9E2F0';
  c.beginPath(); c.moveTo(bx + 26, by + 65); c.lineTo(bx + 150, by - 25); c.lineTo(bx + 230, by + 65); c.closePath(); c.fill();
  ellipse(c, bx + 115, by - 4, 62, 32, '#EEF2F8', -.35);
  // Mann 1 im Krankenbett (Gesicht ohne Augen/Mund, mit Bart, ruhig)
  c.save();
  c.translate(bx + 142, by - 36);
  circle(c, 0, 0, 35, PAL.skin);
  // Bart im Profil/Halbprofil
  c.beginPath();
  c.moveTo(22, -4); c.bezierCurveTo(36, 18, 22, 42, -4, 38); c.bezierCurveTo(-6, 24, 6, 12, 22, -4);
  c.fillStyle = PAL.beard; c.fill();
  c.beginPath(); c.arc(-4, -8, 34, Math.PI * .75, Math.PI * 1.9); c.fillStyle = PAL.hair; c.fill();
  c.restore();
  // Decke über ihm
  c.beginPath();
  c.moveTo(bx + 165, by + 4);
  c.quadraticCurveTo(bx + 360, by - 30, bx + bw - 24, by + 16);
  c.lineTo(bx + bw - 24, by + 66); c.lineTo(bx + 26, by + 66); c.closePath();
  c.fillStyle = '#C9D8EC'; c.fill();
  c.fillStyle = '#EBF1FA'; c.fillRect(bx + 165, by + 4, 38, 62);
  // Sanft erhobene Hand im Gedenken Allahs
  const lift = .4 + .6 * prog(t, K.atemzug, K.dorn1 + 1.5, E.sine);
  const hx = bx + 275, hy = by - 14 - lift * 44;
  polyline(c, [[bx + 195, by + 16], [bx + 235, by + 6], [hx, hy]], 24, '#DCE4EE');
  circle(c, hx, hy, 12, PAL.skin);
  // Nachttisch mit Kufi & Muṣḥaf
  c.fillStyle = '#4C4354'; rrect(c, 815, 1545, 130, 120, 8); c.fill();
  c.beginPath(); c.ellipse(855, 1545, 22, 16, 0, Math.PI, TAU); c.fillStyle = PAL.kufi; c.fill();
  rrect(c, 888, 1532, 46, 13, 3); c.fillStyle = '#2B624E'; c.fill();
  c.strokeStyle = PAL.matGold; c.lineWidth = 1.6; c.strokeRect(894, 1535, 34, 7);

  // Dezentes warmes Licht & aufsteigende goldene Partikel (getilgte Sünden)
  glow(c, bx + 240, by - 8, 220, '#FFB85A', .16 + .22 * mercy);
  sparks(c, t, bx + 270, by - 20, 22, 83, { rise: 520, spread: 340, size: 4.2, life: 2.6, a: .3 + .7 * mercy, col: '#FFE09E' });
}

// ============================================================
// 7  Geduld & Gebet (Sure al-Baqara 2:153) – Suǧūd im Sturm
// ============================================================
function scSabrPrayer(c, t) {
  const calm = prog(t, K.baqara_rez_a - .4, K.sabr_end, E.sine);
  const FL = 1595;
  fillSky(c, [[0, '#090D22'], [.6, mixHex('#181B38', '#2A2542', calm)], [1, '#1A172C']], 0, FL);
  // Hohes Bogenfenster mit dunklem Sturm draußen
  c.save();
  c.beginPath();
  c.moveTo(270, 1460); c.lineTo(270, 1020); c.arc(540, 1020, 270, Math.PI, 0); c.lineTo(810, 1460); c.closePath();
  c.clip();
  fillSky(c, [[0, '#0C122C'], [.55, mixHex('#1F284A', '#4D4068', calm)], [1, mixHex('#30385A', '#D69A6A', calm)]], 750, 1460);
  rain(c, t, 90, 91, .35 * (1 - calm * .45), -.22, 2400, 44);
  c.restore();
  c.strokeStyle = '#2E2B48'; c.lineWidth = 18;
  c.beginPath(); c.moveTo(270, 1460); c.lineTo(270, 1020); c.arc(540, 1020, 270, Math.PI, 0); c.lineTo(810, 1460); c.closePath(); c.stroke();
  // Boden + Gebetsteppich
  c.fillStyle = vgrad(c, FL, H, [[0, '#2A2236'], [1, '#120E1A']]);
  c.fillRect(-40, FL, W + 80, H - FL + 40);
  prayerMat(c, 540, 1730, 460, 32);
  // Sakīna-Lichtstrahlen weit von oben (sanft ohne Kegelspitze)
  rays(c, 540, -280, 11, 2400, .28, Math.PI / 2, '#FFE2A8', .08 + .09 * calm);
  glow(c, 540, 1650, 480, '#FFB860', .18 + .22 * calm);
  // Mann 1 bewegt sich langsam in den tiefen Suǧūd
  const p = lerp(2.0, 3.0, prog(t, K.sabr, K.bricht_nicht + 1.8, E.inOut));
  drawBroSide(c, 455, 1724, 1.15, p, { warm: .9 + .5 * calm });
  sparks(c, t, 540, 1640, 16, 99, { rise: 420, spread: 260, size: 3.8, a: .5 + .5 * calm, col: '#FFE09E' });
}

// ============================================================
// 8  Der zweite Mann: äußerlich alles, innerlich undankbar & rastlos
// ============================================================
const COMPLAINTS = ['Nie genug …', 'Warum immer ich?', 'Keine Zeit', 'Später …', 'Wieder Stress'];
function scMan2Life(c, t) {
  const FL = 1560;
  fillSky(c, [[0, '#070A18'], [.65, '#121830'], [1, '#0E1226']], 0, FL);
  // Großes Panorama-Fenster über der Neon-Stadt
  const wx = 60, wy = 830, ww = 960, wh = 560;
  c.save(); rrect(c, wx, wy, ww, wh, 8); c.clip();
  fillSky(c, [[0, '#0A0E26'], [.6, '#1B1944'], [1, '#2D1E4E']], wy, wy + wh);
  c.drawImage(skylineCanvas('m2_city', 1020, 340, 105, { hMax: 310, win: 7, col: '#131430', col2: '#1E1B42', lit: .75 }), wx - 20, wy + wh - 320);
  glow(c, 320, wy + wh - 80, 340, '#25D9FF', .16);
  glow(c, 760, wy + wh - 100, 340, '#FF3E9A', .14);
  c.restore();
  c.strokeStyle = '#242A42'; c.lineWidth = 16; rrect(c, wx, wy, ww, wh, 8); c.stroke();
  c.lineWidth = 8;
  c.beginPath(); c.moveTo(wx + ww / 3, wy); c.lineTo(wx + ww / 3, wy + wh); c.moveTo(wx + ww * 2 / 3, wy); c.lineTo(wx + ww * 2 / 3, wy + wh); c.stroke();

  // Moderner dunkler Boden
  c.fillStyle = vgrad(c, FL, H, [[0, '#1C2034'], [1, '#0A0C16']]);
  c.fillRect(-40, FL, W + 80, H - FL + 40);
  // Verstaubter eingerollter Gebetsteppich in der dunklen Ecke rechts
  rolledMat(c, 985, 1585, 1.0);
  // Voller Tisch links (Speisen, Münzen, Laptop/Status)
  const tx = 110, ty = 1545;
  c.fillStyle = '#2B314A'; rrect(c, tx, ty, 330, 22, 6); c.fill();
  c.fillStyle = '#1B1F32'; c.fillRect(tx + 24, ty + 22, 16, 170); c.fillRect(tx + 290, ty + 22, 16, 170);
  // Laptop + Tasse + Teller + Goldmünzen
  c.fillStyle = '#151928'; rrect(c, tx + 24, ty - 66, 95, 62, 6); c.fill();
  c.fillStyle = '#6AB8F7'; rrect(c, tx + 30, ty - 60, 83, 48, 3); c.fill();
  ellipse(c, tx + 185, ty - 6, 46, 11, '#D8DEE8');
  ellipse(c, tx + 185, ty - 14, 34, 14, '#B88450');
  for (let i = 0; i < 4; i++) ellipse(c, tx + 270 + i * 9, ty - 6 - i * 4, 14, 6, '#E2B84A');

  // Mann 2 steht angespannt mit Handy in der Mitte
  const tense = prog(t, K.m2_nicht, K.m2_end, E.sine);
  drawMan2(c, 645, 1765, 1.06, {
    t, armR: 'phone', armL: 'down', phone: 'R', headDown: .85,
    headTilt: Math.sin(t * 2.2) * .04 * tense,
    screenCol: '#88C8FF', coolCol: '#0d1538', coolA: .38,
  });

  // Unruhige Klage-Wörter wehen kalt durch das Fenster
  if (t > K.m2_nicht) {
    c.save();
    rrect(c, wx + 8, wy + 8, ww - 16, wh - 16, 6); c.clip();
    COMPLAINTS.forEach((w, i) => {
      const ph = ((t - K.m2_nicht) * .16 + i * .22) % 1;
      const x = lerp(wx - 80, wx + ww + 80, ph);
      const y = wy + 95 + i * 98 + Math.sin(ph * 6 + i) * 14;
      const a = Math.sin(ph * Math.PI) * .58;
      c.font = `italic 500 44px ${FONT_DE}`; c.textAlign = 'center';
      c.fillStyle = `rgba(175,190,232,${a})`;
      c.shadowColor = 'rgba(40,60,120,.5)'; c.shadowBlur = 14;
      c.fillText(w, x, y);
    });
    c.restore();
  }
}

// ============================================================
// 9  Abkehr vom Gebet – Schattenwände rücken näher
// ============================================================
function scNoPrayer(c, t) {
  const close = prog(t, K.warn_ab, K.warn_end, E.inOut);
  fillSky(c, [[0, '#050712'], [.55, '#101228'], [1, '#090916']]);
  stars(c, t, 70, 115, 0, 1150, .55);
  // In der Ferne links leuchtet warm die Moschee – doch er wendet ihr den Rücken zu
  mosque(c, 260, 1380, .62, '#14122B', '#FFC870', .92 * (1 - close * .35));
  glow(c, 260, 1280, 420, '#FFB45A', .22 * (1 - close * .35));
  // Straße / Boden
  c.fillStyle = vgrad(c, 1520, H, [[0, '#18182E'], [1, '#090914']]);
  c.fillRect(-40, 1520, W + 80, 420);
  // Mann 2 abgewandt nach rechts ins kalte Licht
  drawMan2(c, 690, 1745, 1.06, {
    t, armR: 'phone', armL: 'down', phone: 'R', headDown: .9, screenCol: '#6AA8E8',
    coolCol: '#090e26', coolA: .46,
  });
  // Dunkle Schattenwände rücken von links und rechts langsam näher
  const wall = lerp(0, 220, close);
  if (wall > 1) {
    c.fillStyle = '#04050C';
    c.fillRect(0, 0, wall, H);
    c.fillRect(W - wall, 0, wall, H);
    const gl = c.createLinearGradient(wall, 0, wall + 120, 0);
    gl.addColorStop(0, 'rgba(4,5,12,.9)'); gl.addColorStop(1, 'rgba(4,5,12,0)');
    c.fillStyle = gl; c.fillRect(wall, 0, 120, H);
    const gr = c.createLinearGradient(W - wall, 0, W - wall - 120, 0);
    gr.addColorStop(0, 'rgba(4,5,12,.9)'); gr.addColorStop(1, 'rgba(4,5,12,0)');
    c.fillStyle = gr; c.fillRect(W - wall - 120, 0, 120, H);
  }
}

// ============================================================
// 10  Das beengte Leben – Rezitation Sure Ṭā-Hā 20:124
// ============================================================
function scNarrow(c, t) {
  const squeeze = prog(t, K.enge, K.taha_rez_b, E.sine);
  const wWall = lerp(155, 290, squeeze);
  fillSky(c, [[0, '#04060E'], [.6, '#0E1224'], [1, '#070812']]);
  // Rückwand mit kaltem verregneten Fenster zwischen den engen Mauern
  const wx = 390, wy = 900, ww = 300, wh = 420;
  c.save(); rrect(c, wx, wy, ww, wh, 6); c.clip();
  fillSky(c, [[0, '#0A1024'], [1, '#1A2442']], wy, wy + wh);
  rain(c, t, 75, 131, .34, -.1, 1800, 42);
  c.restore();
  c.strokeStyle = '#1E243C'; c.lineWidth = 10; rrect(c, wx, wy, ww, wh, 6); c.stroke();
  // Boden
  c.fillStyle = vgrad(c, 1560, H, [[0, '#181A2C'], [1, '#090A12']]);
  c.fillRect(0, 1560, W, 380);
  // Niedrige Couch + Mann 2 sitzt allein mit gesenktem Kopf
  c.fillStyle = '#202438'; rrect(c, 360, 1565, 360, 140, 16); c.fill();
  drawMan2(c, 540, 1785, 1.0, {
    t, kneel: .65, armL: [-22, 85], armR: [22, 85], headDown: 1, headTilt: .16,
    coolCol: '#070a1c', coolA: .52,
  });
  // Handy liegt achtlos auf dem Boden und glimmt kalt
  rrect(c, 610, 1768, 42, 16, 4); c.fillStyle = '#121622'; c.fill();
  glow(c, 630, 1776, 80, '#5A9CE6', .25);
  // Enge, drückende Seitenwände (maʿīšatan ḍankā)
  c.fillStyle = '#05060D';
  c.fillRect(0, 0, wWall, H);
  c.fillRect(W - wWall, 0, wWall, H);
  c.strokeStyle = 'rgba(90,110,160,.16)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(wWall, 760); c.lineTo(wWall, H); c.moveTo(W - wWall, 760); c.lineTo(W - wWall, H); c.stroke();
}

// ============================================================
// 11  Der Vergleich: Zwei Herzen (reich im Herzen vs. arm in der Seele)
// ============================================================
function scContrast(c, t) {
  const shine = prog(t, K.reichtum - .4, K.vgl_end, E.inOut);

  // Links: weiter goldener Himmel hinter Mann 1
  c.save();
  c.beginPath(); c.rect(0, 0, 540, H); c.clip();
  fillSky(c, [[0, '#101B46'], [.44, '#364A84'], [.66, '#DC8D68'], [.78, '#F8CC86'], [1, '#2D263E']]);
  glow(c, 270, 1260, 540, '#FFD48A', .35 + .2 * shine);
  ridge(c, 1460, 75, .0035, 141, '#58445C', -20, 560);
  c.fillStyle = vgrad(c, 1560, H, [[0, '#342A44'], [1, '#161224']]);
  c.fillRect(0, 1560, 540, 380);
  drawBro(c, 270, 1755, 1.04, {
    t, armL: 'down', armR: 'heart', headTilt: -.04, breath: true,
    coolCol: '#242a56', coolA: .15,
    light: lc => lightRadial(lc, 0, -240, 320, '#FFE0A0', .55 + .25 * shine),
  });
  heartLight(c, 270, 1495, 125, t, .9 + .35 * shine);
  sparks(c, t, 270, 1495, 14, 147, { rise: 340, spread: 140, size: 3.8, a: .85, col: '#FFE09E' });
  c.restore();

  // Rechts: enge, kalte Wände um Mann 2
  c.save();
  c.beginPath(); c.rect(540, 0, 540, H); c.clip();
  fillSky(c, [[0, '#050712'], [.55, '#111428'], [1, '#090A14']]);
  c.drawImage(skylineCanvas('con_r', 600, 360, 151, { hMax: 320, win: 6, col: '#13152A', col2: '#1C1E38', lit: .65 }), 520, 1200);
  c.fillStyle = vgrad(c, 1560, H, [[0, '#16182A'], [1, '#080912']]);
  c.fillRect(540, 1560, 540, 380);
  drawMan2(c, 810, 1755, 1.04, {
    t, armL: 'down', armR: 'down', headDown: .9, headTilt: .1,
    coolCol: '#080b1c', coolA: .5,
  });
  // Kalte enge Schattenbalken innen
  c.fillStyle = 'rgba(4,5,12,.72)';
  c.fillRect(540, 760, 95, H); c.fillRect(985, 760, 95, H);
  c.restore();

  drawSplitDivider(c, 540, 1);
}

// ============================================================
// 12  Das Versprechen der Dankbarkeit – Rezitation Sure Ibrāhīm 14:7
// ============================================================
function scShukr(c, t) {
  const dawn = prog(t, K.weg, K.ibrahim_end, E.sine);
  const rezGlow = prog(t, K.ibrahim_rez_a, K.ibrahim_rez_b, E.sine);
  const HZ = 1230;
  fillSky(c, [
    [0, mixHex('#0E1842', '#192C60', dawn)],
    [.38, mixHex('#2E3E78', '#4E659E', dawn)],
    [.56, mixHex('#BA6B70', '#E89B6E', dawn)],
    [.66, mixHex('#F0B87A', '#FBE0A4', dawn)],
    [1, '#3D2E42'],
  ]);
  const sunY = lerp(HZ + 50, HZ - 35, dawn);
  glow(c, 540, sunY, 980, '#FFC478', .32 + .3 * dawn);
  circle(c, 540, sunY, 92, '#FFF3CE');
  rays(c, 540, sunY, 13, 1300, 2.2, -Math.PI / 2, '#FFE8B4', .08 + .09 * rezGlow);
  // Hügelketten & goldener Pfad (Echo auf scLight in Die glühende Kohle)
  ridge(c, HZ + 50, 75, .0028, 161, mixHex('#6E4C62', '#A8766A', dawn));
  ridge(c, HZ + 165, 90, .0034, 163, mixHex('#4D3652', '#7E5A5E', dawn));
  ridge(c, HZ + 310, 110, .003, 165, '#3A2C46');
  c.fillStyle = vgrad(c, HZ + 370, H, [[0, '#33263E'], [1, '#171222']]);
  c.fillRect(-40, HZ + 370, W + 80, H);
  // Goldener Weg zum Horizont (weich in den Hügelrand eingeblendet)
  c.save(); c.globalCompositeOperation = 'lighter';
  const pg = c.createLinearGradient(0, HZ + 60, 0, H);
  pg.addColorStop(0, 'rgba(255,230,174,0)');
  pg.addColorStop(.22, rgba('#FFE6AE', .32 * (.4 + .6 * dawn)));
  pg.addColorStop(1, rgba('#FFB45A', .08));
  c.fillStyle = pg;
  c.beginPath();
  c.moveTo(536, HZ + 60); c.bezierCurveTo(505, HZ + 290, 420, HZ + 480, 360, H);
  c.lineTo(720, H); c.bezierCurveTo(660, HZ + 480, 575, HZ + 290, 544, HZ + 60);
  c.closePath(); c.fill();
  c.restore();
  // Vögel im Morgenlicht
  for (let i = 0; i < 5; i++) {
    const ph = ((t - K.weg) * .045 + i * .16) % 1;
    bird(c, lerp(-90, W + 90, ph), 980 + i * 38 + Math.sin(t + i) * 12, .85, t * 7.5 + i, 'rgba(55,40,65,.62)');
  }
  // Mann 1 im Gegenlicht der aufgehenden Sonne
  drawBro(c, 540, 1735, 1.05, {
    t, back: true, breath: true, coolCol: '#242048', coolA: .18 * (1 - dawn * .5),
    light: lc => lightLinear(lc, 0, -450, 0, 0, '#FFE0A4', .45 * (.5 + .5 * dawn), 0),
  });
  sparks(c, t, 540, 1460, 20, 171, { rise: 540, spread: 420, size: 4, life: 2.8, a: .5 + .45 * rezGlow, col: '#FFE4A8' });
}

// ============================================================
// 13  Stilles Bittgebet & Dankbarkeit am Morgen – unter dem Baum
// ============================================================
function scDua(c, t) {
  const lt = Math.max(0, t - K.dua_ein);
  const day = prog(t, K.dua_ein, K.dua_end, E.sine);
  fillSky(c, [[0, '#121E4A'], [.36, mixHex('#385492', '#4C70AD', day)], [.56, mixHex('#E4A47E', '#F2C492', day)], [.66, '#FBE2AE'], [1, '#586A48']]);
  glow(c, 860, 1060, 720, '#FFD9A0', .36);
  circle(c, 860, 1060, 72, '#FFF3D2');
  ridge(c, 1290, 90, .0028, 181, '#8FA06E');
  ridge(c, 1420, 80, .0032, 183, '#6E8A5A');
  c.beginPath(); c.moveTo(-60, H + 40); c.bezierCurveTo(200, 1640, 800, 1600, W + 60, 1700); c.lineTo(W + 60, H + 40); c.closePath();
  c.fillStyle = vgrad(c, 1600, H, [[0, '#56774A'], [1, '#2E4430']]); c.fill();
  // Baum links
  c.fillStyle = '#4A3A30';
  c.beginPath(); c.moveTo(150, 1700); c.quadraticCurveTo(170, 1500, 140, 1320); c.lineTo(170, 1320); c.quadraticCurveTo(200, 1500, 190, 1700); c.fill();
  [[160, 1260, 120], [80, 1320, 90], [240, 1320, 95], [160, 1340, 100]].forEach(([x, y, r], i) => {
    circle(c, x + Math.sin(t * .9 + i) * 4, y, r, i % 2 ? '#3F6A48' : '#4E7E54');
  });
  // Gras
  c.strokeStyle = 'rgba(40,70,45,.8)'; c.lineWidth = 3;
  c.beginPath();
  for (let i = 0; i < 68; i++) {
    const gx = i * 16, gy = 1700 + Math.sin(i) * 10, sw = Math.sin(t * 1.5 + i * .7) * 7;
    c.moveTo(gx, gy + 30); c.quadraticCurveTo(gx + sw * .4, gy, gx + sw, gy - 24 - rnd(i, 185) * 20);
  }
  c.stroke();
  for (let i = 0; i < 4; i++) {
    const ph = (lt * .05 + i * .2) % 1;
    bird(c, lerp(1150, -100, ph), 900 + i * 50 + Math.sin(t * .8 + i) * 14, .8, t * 7 + i, 'rgba(50,40,70,.6)');
  }
  const z = lerp(1, 1.07, prog(t, K.dua_ein, K.dua_end, E.sine));
  c.save();
  zoomAt(c, 540, 1520, z);
  prayerMat(c, 540, 1660, 380, 22);
  drawBro(c, 540, 1645, 1.18, {
    t, kneel: 1, armL: 'duaUp', armR: 'duaUp', handL: 'palm', handR: 'palm',
    headTilt: .05, breath: true, coolCol: '#2a3060', coolA: .12,
    light: lc => lightLinear(lc, 300, 0, -100, 0, '#FFE0A8', .32, 0),
  });
  c.restore();
}

// ============================================================
// 14  Schluss (Textkarten vor dem Riya-Rast-Abspann)
// ============================================================
function scOutro(c, t) {
  fillSky(c, [[0, '#07081A'], [.6, '#131024'], [1, '#1C1414']]);
  stars(c, t, 80, 195, 0, 1900, .4);
  const a1 = at(t, K.schluss - .2, .9);
  heartLight(c, 540, 880, 110, t, a1);
  sparks(c, t, 540, 880, 16, 197, { rise: 360, spread: 160, size: 3.8, a: a1 * .85, col: '#FFD48A' });

  c.save();
  c.textAlign = 'center';
  c.fillStyle = COL_TEXT;
  c.shadowColor = 'rgba(255,160,70,.35)'; c.shadowBlur = 28;
  c.globalAlpha = at(t, K.schluss, .5);
  c.font = `500 96px ${FONT_DE}`;
  c.fillText('Bete. Sei dankbar.', 540, 1165);

  c.globalAlpha = at(t, K.schluss + 1.2, .6);
  c.font = `italic 400 56px ${FONT_DE}`;
  c.fillStyle = COL_GOLD;
  c.fillText('In guten wie in schweren Tagen.', 540, 1265);

  c.shadowBlur = 0;
  c.globalAlpha = at(t, K.teile, .5) * .82;
  c.font = `600 24px ${FONT_UI}`;
  c.letterSpacing = '6px';
  c.fillStyle = COL_LABEL;
  c.fillText('TEILE DIESE ERINNERUNG', 543, 1465);

  c.letterSpacing = '0px';
  c.font = `italic 400 40px ${FONT_DE}`;
  c.globalAlpha = at(t, K.oeffnet, .5) * .78;
  c.fillText('Vielleicht öffnet sie heute ein Herz.', 540, 1525);
  c.restore();
}
