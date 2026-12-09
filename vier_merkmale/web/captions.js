'use strict';
// ------------------------------------------------------------
//  Untertitel „Vier Merkmale“
//  Blöcke und Phrasen-Zeiten kommen aus zeiten.js (BLOCKS, aus den Wort-Zeitstempeln der Takes).
//  Hier steht nur die Gestaltung: arabischer Text, Quellen, Karten der vier Merkmale.
//  *Wort* = golden hervorgehoben. Arabischer Hadith-Text steht nie allein, immer mit der
//  gesprochenen deutschen Übersetzung darunter.
// ------------------------------------------------------------
const S_BUK_IMAN = 'ṢAḤĪḤ AL-BUḪĀRĪ · KITĀB AL-ĪMĀN', S_MUS58 = 'ṢAḤĪḤ MUSLIM 58';
const S_LUEGE = 'ṢAḤĪḤ AL-BUḪĀRĪ 6094 · ṢAḤĪḤ MUSLIM 2607', S_FAHNE = 'ṢAḤĪḤ AL-BUḪĀRĪ 6177 · ṢAḤĪḤ MUSLIM 1735';
const S_STARK = 'ṢAḤĪḤ AL-BUḪĀRĪ 6114 · ṢAḤĪḤ MUSLIM 2609', S_SAFF = 'SURE AṢ-ṢAFF 61:2–3', S_TIR = 'JĀMIʿ AT-TIRMIḎĪ 3334';

const AR_M = ['إِذَا حَدَّثَ كَذَبَ', 'وَإِذَا عَاهَدَ غَدَرَ', 'وَإِذَا وَعَدَ أَخْلَفَ', 'وَإِذَا خَاصَمَ فَجَرَ'];
const split = s => s.split(' ');
// Rezitation Wort für Wort: je Vers zwei Zeilen
const AYAT_LINES = [AYAT_T[0].slice(0, 4), AYAT_T[0].slice(4), AYAT_T[1].slice(0, 4), AYAT_T[1].slice(4)];

const CAP_ATTR = {
  intro: { src: S_BUK_IMAN },
  undwir: { big: true },
  titel: { hide: true },
  hadith1: { src: S_MUS58, arSize: 56, ar: { lines: [split('أَرْبَعٌ مَنْ كُنَّ فِيهِ'), split('كَانَ مُنَافِقًا خَالِصًا،')] } },
  hadith2: { src: S_MUS58, arSize: 50, ar: { lines: [split('وَمَنْ كَانَتْ فِيهِ خَلَّةٌ مِنْهُنَّ'), split('كَانَتْ فِيهِ خَلَّةٌ مِنْ نِفَاقٍ'), split('حَتَّى يَدَعَهَا')] } },
  // die vier Merkmale einzeln: arabische Zeile + gesprochene Übersetzung
  hadith3: { src: S_MUS58, seq: true, arSize: 74, arSeq: AR_M },
  sufyan: { src: S_MUS58, arSize: 48, ar: { lines: [split('وَإِنْ كَانَتْ فِيهِ خَصْلَةٌ مِنْهُنَّ'), split('كَانَتْ فِيهِ خَصْلَةٌ مِنَ النِّفَاقِ')] } },
  schon: { big: true },
  gelehrte: { src: 'AN-NAWAWĪ · ŠARḤ ṢAḤĪḤ MUSLIM' },
  m1: { card: { num: '1', ar: AR_M[0] } },
  m2: { card: { num: '2', ar: AR_M[1] } },
  m3: { card: { num: '3', ar: AR_M[2] } },
  m4: { card: { num: '4', ar: AR_M[3] } },
  luege: { src: S_LUEGE }, luege2: { src: S_LUEGE },
  bund: { src: S_FAHNE }, fahne: { src: S_FAHNE }, soundso: { src: S_FAHNE },
  stark: { src: S_STARK },
  vier: { big: true },
  sagt: { src: S_SAFF, deFirst: true, holdToNext: true, arSize: 54,
    ar: { lines: AYAT_LINES.map(l => l.map(w => w[0])), times: AYAT_LINES.map(l => l.map(w => w[1])) } },
  vers: { src: S_SAFF, arSize: 40, ar: { lines: AYAT_LINES.map(l => l.map(w => w[0])) } },
  punkt: { src: S_TIR }, poliert: { src: S_TIR },
  teile: { big: true },
};

const CAPTIONS = (() => {
  const ids = Object.keys(BLOCKS);
  return ids.map((id, i) => {
    const b = BLOCKS[id], at = CAP_ATTR[id] || {};
    const c = { id, a: b.a, b: b.b, ph: b.ph, ...at };
    if (at.holdToNext && ids[i + 1]) c.b = BLOCKS[ids[i + 1]].a - .04;
    return c;
  }).filter(c => !c.hide);
})();

const FONT_DE = "'EB Garamond', 'Amiri', serif";
const FONT_AR = "'Amiri', serif";
const FONT_UI = "'Inter', 'DejaVu Sans', sans-serif";
const COL_TEXT = '#F6EFDD', COL_GOLD = '#F2C46D', COL_LABEL = '#E9D9B6';

function tokenize(ph) {
  const toks = [];
  ph.forEach((p, i) => {
    for (const w of p[2].split(' ')) {
      if (!w) continue;
      const gold = /^[„“…]*\*.*\*[,.!?:;…“–]*$/.test(w);
      toks.push({ text: w.replace(/\*/g, ''), gold, p: i });
    }
  });
  return toks;
}
function wrapTokens(ctx, toks, maxW) {
  const space = ctx.measureText(' ').width;
  const lines = [];
  let cur = [], w = 0;
  for (const tk of toks) {
    tk.w = ctx.measureText(tk.text).width;
    if (cur.length && w + space + tk.w > maxW) { lines.push({ toks: cur, w }); cur = []; w = 0; }
    w += (cur.length ? space : 0) + tk.w;
    cur.push(tk);
  }
  if (cur.length) lines.push({ toks: cur, w });
  return { lines, space };
}

function arWord(ctx, word, x, y, a, glowA = .45) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.shadowColor = `rgba(255,170,70,${glowA})`;
  ctx.shadowBlur = 24;
  ctx.fillStyle = COL_GOLD;
  ctx.fillText(word, x, y);
  ctx.restore();
}

function drawArabic(ctx, t, cap, y0, alpha) {
  const ar = cap.ar, size = cap.arSize || 60;
  ctx.font = `700 ${size}px ${FONT_AR}`;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  const lh = size * 1.62;
  const space = ctx.measureText(' ').width;
  ar.lines.forEach((line, li) => {
    const widths = line.map(w => ctx.measureText(w).width);
    const total = widths.reduce((a, b) => a + b, 0) + space * (line.length - 1);
    let x = W / 2 + total / 2;
    const y = y0 + size + li * lh;
    line.forEach((word, wi) => {
      let a = 1, rise = 0, hot = 0;
      if (ar.times) {
        const ts = ar.times[li][wi];
        const k = E.out(invlerp(ts - .05, ts + .45, t));
        a = k; rise = (1 - k) * 18;
        hot = Math.max(0, 1 - Math.abs(t - ts - .3) / .9);
      }
      arWord(ctx, word, x, y + rise, alpha * a, .45 + .4 * hot);
      x -= widths[wi] + space;
    });
  });
  ctx.direction = 'ltr';
  return y0 + size * .35 + ar.lines.length * lh;
}

function drawGerman(ctx, t, cap, y0, alpha, phs) {
  const big = !!cap.big;
  const size = big ? 76 : (cap.deSize || 56), lh = size * 1.24;
  ctx.font = `500 ${size}px ${FONT_DE}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const ph = phs || cap.ph;
  const toks = tokenize(ph);
  const { lines, space } = wrapTokens(ctx, toks, big ? 880 : 930);
  lines.forEach((ln, li) => {
    let x = W / 2 - ln.w / 2;
    const y = y0 + size + li * lh;
    for (const tk of ln.toks) {
      const p = ph[tk.p];
      const on = invlerp(p[0] - .12, p[0] + .18, t);
      const past = invlerp(p[1] - .1, p[1] + .3, t);
      let a = lerp(.34, 1, on);
      a = lerp(a, .82, past * (ph.length > 1 ? 1 : 0));
      ctx.save();
      ctx.globalAlpha = alpha * a;
      ctx.shadowColor = 'rgba(0,0,0,.6)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = tk.gold ? COL_GOLD : COL_TEXT;
      if (tk.gold && on > 0) { ctx.shadowColor = `rgba(255,160,60,${.6 * on})`; ctx.shadowBlur = 28; }
      ctx.fillText(tk.text, x, y + (1 - E.out(on)) * 6);
      ctx.restore();
      x += tk.w + space;
    }
  });
  return y0 + size * .3 + lines.length * lh;
}

// Karte eines Merkmals: Ziffer im Medaillon, arabischer Wortlaut, dann die gesprochenen Worte
function drawCard(ctx, t, cap, y0, alpha) {
  const k = E.out(invlerp(cap.a + .1, cap.a + .7, t));
  const cx = W / 2, cy = y0 + 52;
  ctx.save();
  ctx.globalAlpha = alpha;
  glow(ctx, cx, cy, 120, '#FFB45A', .28 * k);
  ctx.beginPath(); ctx.arc(cx, cy, 50, -Math.PI / 2, -Math.PI / 2 + TAU * k);
  ctx.strokeStyle = COL_GOLD; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 42, 0, TAU); ctx.strokeStyle = rgba(COL_GOLD, .35 * k); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = `700 54px ${FONT_UI}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = COL_TEXT;
  ctx.globalAlpha = alpha * k;
  ctx.fillText(cap.card.num, cx, cy + 3);
  ctx.restore();
  ctx.save();
  ctx.font = `700 70px ${FONT_AR}`;
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const ka = E.out(invlerp(cap.a + .3, cap.a + 1.0, t));
  arWord(ctx, cap.card.ar, cx, y0 + 196 + (1 - ka) * 14, alpha * ka, .5);
  ctx.restore();
  return y0 + 236;
}

// die vier Merkmale nacheinander: jeweils arabische Zeile + Übersetzung
function drawSeq(ctx, t, cap, y0, alpha) {
  const n = cap.ph.length;
  for (let i = 0; i < n; i++) {
    const p = cap.ph[i];
    const a0 = p[0] - .25, a1 = i + 1 < n ? cap.ph[i + 1][0] - .25 : cap.b;
    const a = alpha * window01(t, a0, a1, .22);
    if (a <= 0) continue;
    ctx.save();
    ctx.font = `700 ${cap.arSize}px ${FONT_AR}`;
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const k = E.out(invlerp(a0, a0 + .5, t));
    arWord(ctx, cap.arSeq[i], W / 2, y0 + cap.arSize + 10 + (1 - k) * 16, a, .55);
    ctx.restore();
    drawGerman(ctx, t, { ...cap, deSize: 60 }, y0 + cap.arSize + 40, a, [p]);
  }
}

function drawLabel(ctx, text, y, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 22px ${FONT_UI}`;
  ctx.letterSpacing = '5px';
  ctx.textAlign = 'center';
  ctx.fillStyle = COL_LABEL;
  ctx.shadowColor = 'rgba(0,0,0,.7)';
  ctx.shadowBlur = 10;
  ctx.fillText(text, W / 2 + 2.5, y);
  const w = ctx.measureText(text).width;
  ctx.fillRect(W / 2 - w / 2 - 70, y - 8, 46, 1.5);
  ctx.fillRect(W / 2 + w / 2 + 24, y - 8, 46, 1.5);
  ctx.restore();
}

// Kopfzeile: „VIER MERKMALE“ mit vier kleinen Lichtpunkten
function drawHeader(ctx, t, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 23px ${FONT_UI}`;
  ctx.letterSpacing = '7px';
  ctx.textAlign = 'center';
  ctx.fillStyle = COL_LABEL;
  const txt = 'VIER MERKMALE';
  ctx.fillText(txt, W / 2 + 3.5, 116);
  const w = ctx.measureText(txt).width;
  for (let i = 0; i < 4; i++) {
    const x = W / 2 - w / 2 - 74 + i * 14, y = 108;
    circle(ctx, x, y, 3.2, '#FFD9A0');
    glow(ctx, x, y, 12, '#FFB45A', .4);
  }
  ctx.letterSpacing = '0px';
  ctx.font = `italic 400 29px ${FONT_DE}`;
  ctx.globalAlpha = alpha * .62;
  ctx.fillText('Eine Erinnerung für das Herz', W / 2, 156);
  ctx.restore();
}

function drawCaptions(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, 'rgba(6,8,22,.66)');
  g.addColorStop(.6, 'rgba(6,8,22,.3)');
  g.addColorStop(1, 'rgba(6,8,22,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 900);

  drawHeader(ctx, t, window01(t, K.hadith - .6, K.teile - .3, .6));
  for (const cap of CAPTIONS) {
    if (t < cap.a - .05 || t > cap.b + .05) continue;
    const alpha = window01(t, cap.a, cap.b, .32);
    if (alpha <= 0) continue;
    let y = 232;
    if (cap.seq) { drawSeq(ctx, t, cap, y, alpha); continue; }
    if (cap.card) y = drawCard(ctx, t, cap, y, alpha) + 6;
    if (cap.deFirst) {
      y = drawGerman(ctx, t, cap, y, alpha) + 14;
      if (cap.ar) drawArabic(ctx, t, cap, y, alpha);
      continue;
    }
    if (cap.ar) y = drawArabic(ctx, t, cap, y, alpha) + 18;
    drawGerman(ctx, t, cap, y, alpha);
  }
  let la = 0;
  for (const r of SRC_RANGES) la = Math.max(la, window01(t, r.a, r.b, .4));
  if (la > 0) {
    const gb = ctx.createLinearGradient(0, 1700, 0, 1920);
    gb.addColorStop(0, 'rgba(6,8,22,0)'); gb.addColorStop(1, `rgba(6,8,22,${.55 * la})`);
    ctx.fillStyle = gb; ctx.fillRect(0, 1700, W, 220);
  }
  for (const r of SRC_RANGES) {
    const a = window01(t, r.a, r.b, .4);
    if (a > 0) drawLabel(ctx, r.text, 1858, a * .92);
  }
}
const SRC_RANGES = (() => {
  const out = [];
  for (const c of CAPTIONS) {
    if (!c.src) continue;
    const last = out[out.length - 1];
    if (last && last.text === c.src && c.a - last.b < 1.0) last.b = c.b;
    else out.push({ text: c.src, a: c.a, b: c.b });
  }
  return out;
})();

// Wasserzeichen oben links: „Riya Rast“ (Kurmancî: der richtige Weg)
function drawWatermark(ctx) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = .82;
  const x = 40, y = 70;
  ctx.strokeStyle = 'rgba(246,239,221,.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 12); ctx.bezierCurveTo(x + 22, y + 2, x + 4, y - 10, x + 18, y - 22);
  ctx.moveTo(x + 22, y + 12); ctx.bezierCurveTo(x + 34, y + 2, x + 16, y - 10, x + 22, y - 22);
  ctx.stroke();
  glow(ctx, x + 20, y - 27, 16, '#FFB45A', .6);
  circle(ctx, x + 20, y - 27, 4.2, '#FFE3A8');
  ctx.font = `600 30px ${FONT_UI}`;
  ctx.letterSpacing = '2px';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8;
  ctx.fillStyle = '#F6EFDD';
  ctx.fillText('Riya Rast', x + 46, y + 8);
  ctx.restore();
}
