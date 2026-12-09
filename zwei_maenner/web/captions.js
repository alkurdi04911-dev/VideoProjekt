'use strict';
// ------------------------------------------------------------
//  Untertitel & Arabisch „Zwei Männer“
//  Verwendete Quellen (exakt 3 Qurʾān-Verse + 2 Hadithe):
//    - Qurʾān: Sure al-Baqara 2:153, Sure Ṭā-Hā 20:124, Sure Ibrāhīm 14:7 (Rezitation Wort für Wort + Übersetzung)
//    - Hadithe: Ṣaḥīḥ Muslim 2999, Ṣaḥīḥ al-Buḫārī 5641 (Arabisch + gesprochene Übersetzung)
// ------------------------------------------------------------
const S_MUS2999 = 'ṢAḤĪḤ MUSLIM 2999';
const S_BUK5641 = 'ṢAḤĪḤ AL-BUḪĀRĪ 5641';
const S_BAQ153  = 'SURE AL-BAQARA 2:153';
const S_TAHA124 = 'SURE ṬĀ-HĀ 20:124';
const S_IBR147  = 'SURE IBRĀHĪM 14:7';

const split = s => s.split(' ');

// Rezitationszeilen aus AYAT_T
const BAQ_LINES = [
  AYAT_T.baqara.slice(0, 4),
  AYAT_T.baqara.slice(4, 7),
  AYAT_T.baqara.slice(7),
];
const TAHA_LINES = [
  AYAT_T.taha.slice(0, 4),
  AYAT_T.taha.slice(4, 8),
  AYAT_T.taha.slice(8),
];
const IBR_LINES = [
  AYAT_T.ibrahim.slice(0, 3),
  AYAT_T.ibrahim.slice(3, 6),
  AYAT_T.ibrahim.slice(6),
];

const CAP_ATTR = {
  intro: { big: true },
  hadith1: {
    src: S_MUS2999, arSize: 48,
    ar: { lines: [split('عَجَبًا لِأَمْرِ الْمُؤْمِنِ، إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ،'), split('وَلَيْسَ ذَاكَ لِأَحَدٍ إِلَّا لِلْمُؤْمِنِ')] },
  },
  hadith2: {
    src: S_MUS2999, arSize: 46,
    ar: { lines: [split('إِنْ أَصَابَتْهُ سَرَّاءُ شَكَرَ فَكَانَ خَيْرًا لَهُ،'), split('وَإِنْ أَصَابَتْهُ ضَرَّاءُ صَبَرَ فَكَانَ خَيْرًا لَهُ')] },
  },
  pruefungen: { big: true },
  krank_hadith: {
    src: S_BUK5641, arSize: 42,
    ar: {
      lines: [
        split('مَا يُصِيبُ الْمُسْلِمَ مِنْ نَصَبٍ وَلَا وَصَبٍ، وَلَا هَمٍّ وَلَا حُزْنٍ،'),
        split('وَلَا أَذًى وَلَا غَمٍّ، حَتَّى الشَّوْكَةِ يُشَاكُهَا،'),
        split('إِلَّا كَفَّرَ اللَّهُ بِهَا مِنْ خَطَايَاهُ'),
      ],
    },
  },
  baqara_sagt: {
    src: S_BAQ153, deFirst: true, holdToNext: true, arSize: 54,
    ar: { lines: BAQ_LINES.map(l => l.map(w => w[0])), times: BAQ_LINES.map(l => l.map(w => w[1])) },
  },
  baqara_vers: {
    src: S_BAQ153, arSize: 42,
    ar: { lines: BAQ_LINES.map(l => l.map(w => w[0])) },
  },
  taha_sagt: {
    src: S_TAHA124, deFirst: true, holdToNext: true, arSize: 52,
    ar: { lines: TAHA_LINES.map(l => l.map(w => w[0])), times: TAHA_LINES.map(l => l.map(w => w[1])) },
  },
  taha_vers: {
    src: S_TAHA124, arSize: 40,
    ar: { lines: TAHA_LINES.map(l => l.map(w => w[0])) },
  },
  weg1: { big: true },
  ibrahim_sagt: {
    src: S_IBR147, deFirst: true, holdToNext: true, arSize: 54,
    ar: { lines: IBR_LINES.map(l => l.map(w => w[0])), times: IBR_LINES.map(l => l.map(w => w[1])) },
  },
  ibrahim_vers: {
    src: S_IBR147, arSize: 40,
    ar: { lines: IBR_LINES.map(l => l.map(w => w[0])) },
  },
  schluss: { hide: true },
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
      const gold = /^[„“‚‘…]*\*.*\*[,.!?:;…“‘–]*$/.test(w);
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
  const ar = cap.ar, size = cap.arSize || 54;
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

function drawGerman(ctx, t, cap, y0, alpha) {
  const big = !!cap.big;
  const size = big ? 74 : (cap.deSize || 52), lh = size * 1.24;
  ctx.font = `500 ${size}px ${FONT_DE}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const toks = tokenize(cap.ph);
  const { lines, space } = wrapTokens(ctx, toks, big ? 880 : 940);
  lines.forEach((ln, li) => {
    let x = W / 2 - ln.w / 2;
    const y = y0 + size + li * lh;
    for (const tk of ln.toks) {
      const p = cap.ph[tk.p];
      const on = invlerp(p[0] - .12, p[0] + .18, t);
      const past = invlerp(p[1] - .1, p[1] + .3, t);
      let a = lerp(.34, 1, on);
      a = lerp(a, .82, past * (cap.ph.length > 1 ? 1 : 0));
      ctx.save();
      ctx.globalAlpha = alpha * a;
      ctx.shadowColor = 'rgba(0,0,0,.62)';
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

function drawHeader(ctx, t, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 23px ${FONT_UI}`;
  ctx.letterSpacing = '7px';
  ctx.textAlign = 'center';
  ctx.fillStyle = COL_LABEL;
  const txt = 'ZWEI MÄNNER';
  ctx.fillText(txt, W / 2 + 3.5, 116);
  const w = ctx.measureText(txt).width;
  const lx = W / 2 - w / 2 - 30, rx = W / 2 + w / 2 + 30, py = 108;
  glow(ctx, lx, py, 20, '#FFB45A', .55 + .15 * Math.sin(t * 2.6));
  circle(ctx, lx, py, 4.6, '#FFE09E');
  circle(ctx, rx, py, 4.2, 'rgba(130,150,195,.55)');
  ctx.letterSpacing = '0px';
  ctx.font = `italic 400 29px ${FONT_DE}`;
  ctx.globalAlpha = alpha * .62;
  ctx.fillText('Eine Erinnerung für das Herz', W / 2, 156);
  ctx.restore();
}

function drawCaptions(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 880);
  g.addColorStop(0, 'rgba(6,8,22,.68)');
  g.addColorStop(.62, 'rgba(6,8,22,.32)');
  g.addColorStop(1, 'rgba(6,8,22,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 880);

  drawHeader(ctx, t, window01(t, K.stadt - .3, K.schluss - .4, .6));
  for (const cap of CAPTIONS) {
    if (t < cap.a - .05 || t > cap.b + .05) continue;
    const alpha = window01(t, cap.a, cap.b, .32);
    if (alpha <= 0) continue;
    let y = 228;
    if (cap.deFirst) {
      y = drawGerman(ctx, t, cap, y, alpha) + 14;
      if (cap.ar) drawArabic(ctx, t, cap, y, alpha);
      continue;
    }
    if (cap.ar) y = drawArabic(ctx, t, cap, y, alpha) + 16;
    if (cap.ph) drawGerman(ctx, t, cap, y, alpha);
  }
  let la = 0;
  for (const r of SRC_RANGES) la = Math.max(la, window01(t, r.a, r.b, .4));
  if (la > 0) {
    const gb = ctx.createLinearGradient(0, 1710, 0, 1920);
    gb.addColorStop(0, 'rgba(6,8,22,0)'); gb.addColorStop(1, `rgba(6,8,22,${.58 * la})`);
    ctx.fillStyle = gb; ctx.fillRect(0, 1710, W, 210);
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

function drawWatermark(ctx, a = 1) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawLogo(ctx, 40, 70, 1, .82 * a);
  ctx.restore();
}
