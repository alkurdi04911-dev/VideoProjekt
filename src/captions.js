'use strict';
// ------------------------------------------------------------
//  Texte & Timing (synchron zu Stimme v3, Adam Take 1 – siehe audio/sprechertext_v3.txt)
//  Phrasen: [start, ende, text]  – *Wort* = gold hervorgehoben
// ------------------------------------------------------------
const AR = {
  hadith: {
    lines: [['يَأْتِي', 'عَلَى', 'النَّاسِ', 'زَمَانٌ،'], ['الصَّابِرُ', 'فِيهِمْ', 'عَلَى', 'دِينِهِ،'], ['كَالْقَابِضِ', 'عَلَى', 'الْجَمْرِ']],
    times: [[9.187, 9.84, 10.08, 10.72], [12.08, 12.96, 13.6, 14.0], [15.0, 16.0, 16.267]],
  },
  ghuraba: {
    lines: [['بَدَأَ', 'الإِسْلَامُ', 'غَرِيبًا،', 'وَسَيَعُودُ'], ['كَمَا', 'بَدَأَ', 'غَرِيبًا،', 'فَطُوبَى', 'لِلْغُرَبَاءِ']],
    times: [[64.16, 64.64, 65.52, 66.773], [67.76, 68.24, 68.72, 69.84, 70.64]],
  },
  // Fuṣṣilat 41:30 – vollständig, Wort für Wort mit der Rezitation
  fussilat: {
    lines: [['إِنَّ', 'الَّذِينَ', 'قَالُوا', 'رَبُّنَا', 'اللَّهُ', 'ثُمَّ', 'اسْتَقَامُوا'], ['تَتَنَزَّلُ', 'عَلَيْهِمُ', 'الْمَلَائِكَةُ'],
      ['أَلَّا', 'تَخَافُوا', 'وَلَا', 'تَحْزَنُوا'], ['وَأَبْشِرُوا', 'بِالْجَنَّةِ', 'الَّتِي', 'كُنتُمْ', 'تُوعَدُونَ']],
    times: [[106.28, 106.56, 107.28, 107.84, 108.48, 109.08, 109.44], [110.853, 111.52, 112.08],
      [113.6, 114.08, 114.84, 115.28], [116.32, 117.2, 118.08, 118.68, 119.28]],
  },
  fussilat1: {
    lines: [['إِنَّ', 'الَّذِينَ', 'قَالُوا', 'رَبُّنَا', 'اللَّهُ', 'ثُمَّ', 'اسْتَقَامُوا'], ['تَتَنَزَّلُ', 'عَلَيْهِمُ', 'الْمَلَائِكَةُ']],
  },
  fussilat2: {
    lines: [['أَلَّا', 'تَخَافُوا', 'وَلَا', 'تَحْزَنُوا'], ['وَأَبْشِرُوا', 'بِالْجَنَّةِ', 'الَّتِي', 'كُنتُمْ', 'تُوعَدُونَ']],
  },
  // al-Ḥadīd 57:12 (Versanfang)
  hadid: {
    lines: [['يَوْمَ', 'تَرَى', 'الْمُؤْمِنِينَ', 'وَالْمُؤْمِنَاتِ،'], ['يَسْعَىٰ', 'نُورُهُم', 'بَيْنَ', 'أَيْدِيهِمْ', 'وَبِأَيْمَانِهِم']],
    times: [[146.64, 147.12, 147.467, 148.44], [150.0, 150.64, 151.44, 151.92, 152.853]],
  },
  dua: {
    lines: [['يَا', 'مُقَلِّبَ', 'الْقُلُوبِ،'], ['ثَبِّتْ', 'قَلْبِي', 'عَلَى', 'دِينِكَ']],
    times: [[167.92, 168.16, 168.8], [169.973, 170.48, 171.04, 171.36]],
  },
};

const S_TIR = 'JĀMIʿ AT-TIRMIḎĪ 2260', S_MUS = 'ṢAḤĪḤ MUSLIM 145', S_FUS = 'SURE FUṢṢILAT 41:30', S_HAD = 'SURE AL-ḤADĪD 57:12';
const CAPTIONS = [
  { a: .2, b: 8.95, ph: [[.13, 3.84, 'Anas ibn Mālik (raḍiyallāhu ʿanhu) berichtete,'], [4.08, 8.76, 'dass der Gesandte Allahs ﷺ sagte:']] },
  { a: 9.0, b: 17.75, ar: AR.hadith, arSize: 76, src: S_TIR },
  { a: 17.75, b: 28.1, ar: AR.hadith, arSize: 44, arStatic: true, src: S_TIR,
    ph: [[17.893, 20.12, '„Es wird eine Zeit auf die Menschen zukommen,'], [20.16, 23.48, 'in der derjenige, der an seiner Religion festhält,'], [23.52, 27.4, 'so sein wird wie jemand, der eine *glühende* *Kohle* in der Hand hält.“']] },
  { a: 28.12, b: 30.95, big: true, ph: [[28.16, 29.28, 'Diese Zeit …'], [29.36, 30.92, 'ist *unsere* *Zeit.*']] },
  { a: 31.0, b: 37.9, ph: [[30.96, 33.12, 'Wenn in der Prüfung alle abschreiben …'], [33.2, 34.84, 'und du trotzdem *ehrlich* bleibst,'], [34.88, 37.6, 'weil du weißt: *Allah* *sieht* *dich.*']] },
  { a: 37.95, b: 45.0, ph: [[37.947, 39.86, 'Wenn deine Freunde lachen und sagen:'], [39.88, 42.32, '„Komm schon, nur dieses eine Mal“ …'], [42.4, 44.6, 'und du trotzdem *Nein* sagst.']] },
  { a: 45.04, b: 52.62, ph: [[45.04, 47.12, 'Wenn das verbotene Geld schnell kommt'], [47.2, 49.76, 'und das erlaubte Brot schwer verdient ist …'], [49.84, 52.2, 'und du trotzdem das *Ḥalāl* wählst.']] },
  { a: 52.66, b: 57.34, ph: [[52.64, 55.32, 'Wenn du mitten im Alltag dein Gebet verrichtest,'], [55.36, 57.0, 'während alle dich anstarren.']] },
  { a: 57.38, b: 64.1, ph: [[57.36, 59.88, 'Dann fühlst du dich manchmal wie ein *Fremder.*'], [59.92, 63.6, 'Doch der Prophet ﷺ sagte:']] },
  { a: 64.1, b: 72.35, ar: AR.ghuraba, arSize: 56, src: S_MUS },
  { a: 72.35, b: 80.5, ar: AR.ghuraba, arSize: 42, arStatic: true, src: S_MUS,
    ph: [[72.373, 77.36, '„Der Islam begann fremd und wird wieder fremd werden, so wie er begann.'], [77.44, 80.0, 'Also *Glückseligkeit* für die Fremden.“']] },
  { a: 80.55, b: 84.92, ph: [[80.56, 82.6, 'Ja … es brennt.'], [82.64, 84.5, 'Die Kohle festzuhalten tut weh.']] },
  { a: 84.95, b: 89.06, ph: [[84.933, 88.6, 'Doch gerade deshalb ist dein Festhalten so *kostbar* bei Allah.']] },
  { a: 89.08, b: 93.72, big: true, ph: [[89.12, 91.2, 'Yā akhī … mein Bruder …'], [91.38, 92.43, 'sei *standhaft.*'], [92.453, 93.5, '*Gib* *nicht* *auf!*']] },
  { a: 93.74, b: 97.82, ph: [[93.733, 95.76, 'Und wenn du fällst, dann steh wieder auf'], [95.84, 97.5, 'und kehre zu *Allah* zurück.']] },
  { a: 97.84, b: 104.1, ph: [[97.84, 101.4, 'Jedes Nein zur Sünde, jede Träne in der Nacht …'], [101.42, 103.6, 'nichts davon geht bei Allah verloren.']] },
  { a: 104.12, b: 121.05, deFirst: true, ar: AR.fussilat, arSize: 50, src: S_FUS, ph: [[104.16, 106.04, 'Allah taʿālā sagt:']] },
  { a: 121.05, b: 128.78, ar: AR.fussilat1, arSize: 40, arStatic: true, src: S_FUS,
    ph: [[121.08, 126.6, '„Diejenigen, die sagen: ‚Unser Herr ist Allah‘, und dann *standhaft* bleiben,'], [126.64, 128.76, 'auf sie kommen die Engel herab:']] },
  { a: 128.78, b: 135.07, ar: AR.fussilat2, arSize: 40, arStatic: true, src: S_FUS,
    ph: [[128.8, 131.24, 'Fürchtet euch nicht und seid nicht traurig,'], [131.28, 134.7, 'und freut euch über das *Paradies,* das euch versprochen wurde.“']] },
  { a: 135.1, b: 139.86, ph: [[135.12, 137.64, 'Also halte die Glut fest, mein Bruder.'], [137.68, 139.6, 'Heute brennt sie in deiner Hand …']] },
  { a: 139.88, b: 146.6, ph: [[139.9, 145.08, 'doch in schāʾ Allāh wird am Tag der Auferstehung *Licht* vor dir herlaufen.'], [145.12, 146.4, 'Allah sagt:']] },
  { a: 146.6, b: 154.84, ar: AR.hadid, arSize: 58, src: S_HAD },
  { a: 154.84, b: 162.27, ar: AR.hadid, arSize: 40, arStatic: true, src: S_HAD,
    ph: [[154.853, 158.6, '„An dem Tag, an dem du die gläubigen Männer und Frauen siehst,'], [158.64, 161.8, 'wie ihr *Licht* ihnen vorauseilt und zu ihrer Rechten.“']] },
  { a: 162.3, b: 167.86, ph: [[162.32, 167.4, 'Und bitte Allah, so wie es der Prophet ﷺ oft tat:']] },
  { a: 167.88, b: 177.05, ar: AR.dua, arSize: 72, src: 'JĀMIʿ AT-TIRMIḎĪ 2140',
    ph: [[172.08, 176.72, '„O Umwender der Herzen, festige mein Herz auf Deiner Religion.“']] },
];

const FONT_DE = "'EB Garamond', 'Amiri', serif";
const FONT_AR = "'Amiri', serif";
const FONT_UI = "'Inter', 'DejaVu Sans', sans-serif";
const COL_TEXT = '#F6EFDD', COL_GOLD = '#F2C46D', COL_LABEL = '#E9D9B6';

function tokenize(ph) {
  const toks = [];
  ph.forEach((p, i) => {
    for (const w of p[2].split(' ')) {
      if (!w) continue;
      const gold = /^\*.*\*[,.!:;…“]*$/.test(w);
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
      let a = 1, rise = 0;
      if (ar.times && !cap.arStatic) {
        const ts = ar.times[li][wi];
        const k = E.out(invlerp(ts - .05, ts + .45, t));
        a = k; rise = (1 - k) * 18;
      }
      ctx.save();
      ctx.globalAlpha = alpha * a;
      ctx.shadowColor = 'rgba(255,170,70,.45)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = COL_GOLD;
      ctx.fillText(word, x, y + rise);
      ctx.restore();
      x -= widths[wi] + space;
    });
  });
  ctx.direction = 'ltr';
  return y0 + size * .35 + ar.lines.length * lh;
}

function drawGerman(ctx, t, cap, y0, alpha) {
  const big = !!cap.big;
  const size = big ? 76 : 56, lh = size * 1.24;
  ctx.font = `500 ${size}px ${FONT_DE}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const toks = tokenize(cap.ph);
  const { lines, space } = wrapTokens(ctx, toks, big ? 880 : 930);
  lines.forEach((ln, li) => {
    let x = W / 2 - ln.w / 2;
    const y = y0 + size + li * lh;
    for (const tk of ln.toks) {
      const p = cap.ph[tk.p];
      const on = invlerp(p[0] - .12, p[0] + .18, t);      // wird gerade gesprochen
      const past = invlerp(p[1] - .1, p[1] + .3, t);
      let a = lerp(.34, 1, on);
      a = lerp(a, .82, past * (cap.ph.length > 1 ? 1 : 0));
      ctx.save();
      ctx.globalAlpha = alpha * a;
      ctx.shadowColor = 'rgba(0,0,0,.55)';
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
  ctx.shadowColor = 'rgba(0,0,0,.6)';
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
  const txt = 'DIE GLÜHENDE KOHLE';
  ctx.fillText(txt, W / 2 + 14, 116);
  const w = ctx.measureText(txt).width;
  // kleines Glut-Symbol
  const ex = W / 2 - w / 2 - 14, ey = 108;
  glow(ctx, ex, ey, 26, '#FF8A2A', .55 + .15 * Math.sin(t * 3));
  circle(ctx, ex, ey, 6, '#FFC76A');
  ctx.letterSpacing = '0px';
  ctx.font = `italic 400 29px ${FONT_DE}`;
  ctx.globalAlpha = alpha * .62;
  ctx.fillText('Eine Erinnerung für das Herz', W / 2, 156);
  ctx.restore();
}

function drawCaptions(ctx, t) {
  // dunkler Verlauf oben für Lesbarkeit
  const g = ctx.createLinearGradient(0, 0, 0, 820);
  g.addColorStop(0, 'rgba(6,8,22,.62)');
  g.addColorStop(.6, 'rgba(6,8,22,.28)');
  g.addColorStop(1, 'rgba(6,8,22,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 820);

  drawHeader(ctx, t, window01(t, .1, 177.1, .6));
  for (const cap of CAPTIONS) {
    if (t < cap.a - .05 || t > cap.b + .05) continue;
    const alpha = window01(t, cap.a, cap.b, .32);
    if (alpha <= 0) continue;
    let y = 232;
    if (cap.deFirst) {
      if (cap.ph) y = drawGerman(ctx, t, cap, y, alpha) + 10;
      if (cap.ar) drawArabic(ctx, t, cap, y, alpha);
      continue;
    }
    if (cap.ar) y = drawArabic(ctx, t, cap, y, alpha) + 18;
    if (cap.ph) drawGerman(ctx, t, cap, y, alpha);
  }
  for (const r of SRC_RANGES) {
    const a = window01(t, r.a, r.b, .4);
    if (a > 0) drawLabel(ctx, r.text, 1712, a * .9);
  }
}
// Quellenangaben zusammenhängender Texte zusammenfassen (kein Flackern)
const SRC_RANGES = (() => {
  const out = [];
  for (const c of CAPTIONS) {
    if (!c.src) continue;
    const last = out[out.length - 1];
    if (last && last.text === c.src && Math.abs(last.b - c.a) < .1) last.b = c.b;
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
  // kleines Zeichen: ein Weg, der zu einem Licht führt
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
