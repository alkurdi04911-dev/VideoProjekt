'use strict';
// ------------------------------------------------------------
//  Texte & Timing (synchron zu Take 1 der ElevenLabs-Stimme)
//  Phrasen: [start, ende, text]  – *Wort* = gold hervorgehoben
// ------------------------------------------------------------
const AR = {
  hadith: {
    lines: [['يَأْتِي', 'عَلَى', 'النَّاسِ', 'زَمَانٌ،'], ['الصَّابِرُ', 'فِيهِمْ', 'عَلَى', 'دِينِهِ،'], ['كَالْقَابِضِ', 'عَلَى', 'الْجَمْرِ']],
    times: [[6.38, 6.8, 7.07, 7.52], [8.56, 9.28, 9.76, 10.08], [10.96, 11.84, 12.04]],
  },
  ghuraba: {
    lines: [['بَدَأَ', 'الإِسْلَامُ', 'غَرِيبًا،', 'وَسَيَعُودُ'], ['كَمَا', 'بَدَأَ', 'غَرِيبًا،', 'فَطُوبَى', 'لِلْغُرَبَاءِ']],
    times: [[59.0, 59.4, 60.0, 60.9], [62.3, 62.6, 62.9, 63.7, 64.3]],
  },
  fussilat1: {
    lines: [['إِنَّ', 'الَّذِينَ', 'قَالُوا', 'رَبُّنَا', 'اللَّهُ', 'ثُمَّ', 'اسْتَقَامُوا'], ['تَتَنَزَّلُ', 'عَلَيْهِمُ', 'الْمَلَائِكَةُ']],
  },
  fussilat2: {
    lines: [['أَلَّا', 'تَخَافُوا', 'وَلَا', 'تَحْزَنُوا'], ['وَأَبْشِرُوا', 'بِالْجَنَّةِ', 'الَّتِي', 'كُنتُمْ', 'تُوعَدُونَ']],
  },
  hadid: {
    lines: [['يَسْعَىٰ', 'نُورُهُم', 'بَيْنَ', 'أَيْدِيهِمْ', 'وَبِأَيْمَانِهِم']],
  },
  dua: {
    lines: [['يَا', 'مُقَلِّبَ', 'الْقُلُوبِ،'], ['ثَبِّتْ', 'قَلْبِي', 'عَلَى', 'دِينِكَ']],
    times: [[117.18, 117.36, 117.96], [119.12, 119.6, 120.08, 120.4]],
  },
};

const CAPTIONS = [
  { a: .25, b: 6.15, ph: [[.08, 1.8, 'Anas ibn Mālik berichtete,'], [2.0, 5.88, 'dass der Gesandte Allahs ﷺ sagte:']] },
  { a: 6.2, b: 13.35, ar: AR.hadith, arSize: 76, src: 'JĀMIʿ AT-TIRMIḎĪ 2260' },
  { a: 13.35, b: 23.15, ar: AR.hadith, arSize: 44, arStatic: true, src: 'JĀMIʿ AT-TIRMIḎĪ 2260',
    ph: [[13.57, 15.95, '„Es wird eine Zeit auf die Menschen zukommen,'], [15.97, 18.8, 'in der derjenige, der an seiner Religion festhält,'], [18.88, 23.04, 'so sein wird wie jemand, der eine *glühende* *Kohle* in der Hand hält.“']] },
  { a: 23.2, b: 26.35, big: true, ph: [[23.12, 24.44, 'Diese Zeit …'], [24.48, 25.92, 'ist *unsere* *Zeit.*']] },
  { a: 26.4, b: 33.8, ph: [[26.54, 29.56, 'Wenn dein Handy mitten in der Nacht leuchtet und dich ruft …'], [29.6, 30.99, 'und du es trotzdem weglegst,'], [31.01, 33.48, 'weil du weißt: *Allah* *sieht* *dich.*']] },
  { a: 33.85, b: 40.55, ph: [[34.0, 35.88, 'Wenn deine Freunde lachen und sagen:'], [35.92, 38.2, '„Komm schon, nur dieses eine Mal“ …'], [38.24, 40.2, 'und du trotzdem *Nein* sagst.']] },
  { a: 40.6, b: 48.2, ph: [[40.78, 42.72, 'Wenn das verbotene Geld schnell kommt'], [42.8, 45.4, 'und das erlaubte Brot schwer verdient ist …'], [45.44, 48.08, 'und du trotzdem das *Halal* wählst.']] },
  { a: 48.25, b: 53.0, ph: [[48.3, 50.76, 'Wenn du mitten im Alltag dein Gebet verrichtest,'], [50.8, 52.9, 'während alle dich anstarren.']] },
  { a: 53.05, b: 59.0, ph: [[53.04, 55.56, 'Dann fühlst du dich manchmal wie ein *Fremder.*'], [55.6, 58.98, 'Doch der Prophet ﷺ sagte:']] },
  { a: 59.0, b: 66.8, ar: AR.ghuraba, arSize: 50, src: 'ṢAḤĪḤ MUSLIM 145',
    ph: [[59.0, 63.56, '„Der Islam begann fremd und wird wieder fremd werden, so wie er begann.'], [63.6, 66.72, 'Also *Glückseligkeit* für die Fremden.“']] },
  { a: 66.85, b: 71.25, ph: [[66.8, 68.85, 'Ja … es brennt.'], [68.9, 71.21, 'Die Kohle festzuhalten tut weh.']] },
  { a: 71.25, b: 75.7, ph: [[71.27, 75.61, 'Doch gerade deshalb ist dein Festhalten so *kostbar* bei Allah.']] },
  { a: 75.72, b: 79.08, big: true, ph: [[75.68, 76.68, 'Mein Bruder …'], [76.72, 77.79, 'sei *standhaft.*'], [77.82, 79.04, '*Gib* *nicht* *auf!*']] },
  { a: 79.08, b: 82.95, ph: [[79.08, 81.04, 'Und wenn du fällst, dann steh wieder auf'], [81.12, 82.92, 'und kehre zu *Allah* zurück.']] },
  { a: 82.95, b: 88.8, ph: [[82.96, 86.12, 'Jedes Nein zur Sünde, jede Träne in der Nacht …'], [86.16, 88.73, 'nichts davon geht bei Allah verloren.']] },
  { a: 88.8, b: 96.86, ar: AR.fussilat1, arSize: 46, arStatic: true, src: 'SURE FUṢṢILAT 41:30',
    ph: [[88.8, 89.96, 'Allah sagt:'], [90.0, 94.92, '„Diejenigen, die sagen: ‚Unser Herr ist Allah‘, und dann *standhaft* bleiben,'], [94.96, 96.84, 'auf sie kommen die Engel herab:']] },
  { a: 96.86, b: 102.7, ar: AR.fussilat2, arSize: 46, arStatic: true, src: 'SURE FUṢṢILAT 41:30',
    ph: [[96.88, 99.2, 'Fürchtet euch nicht und seid nicht traurig,'], [99.28, 102.65, 'und freut euch über das *Paradies,* das euch versprochen wurde.“']] },
  { a: 102.72, b: 106.94, ph: [[102.72, 105.18, 'Also halte die Glut fest, mein Bruder.'], [105.23, 106.92, 'Heute brennt sie in deiner Hand …']] },
  { a: 106.94, b: 111.8, ar: AR.hadid, arSize: 44, arStatic: true, src: 'VGL. SURE AL-ḤADĪD 57:12',
    ph: [[106.96, 111.77, 'doch in schāʾ Allāh wird am Tag der Auferstehung *Licht* vor dir herlaufen.']] },
  { a: 111.82, b: 117.15, ph: [[111.84, 117.15, 'Und bitte Allah, so wie es der Prophet ﷺ oft tat:']] },
  { a: 117.15, b: 126.3, ar: AR.dua, arSize: 72, src: 'JĀMIʿ AT-TIRMIḎĪ 2140',
    ph: [[121.68, 126.08, '„O Umwender der Herzen, festige mein Herz auf Deiner Religion.“']] },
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

  drawHeader(ctx, t, window01(t, .1, 126.35, .6));
  for (const cap of CAPTIONS) {
    if (t < cap.a - .05 || t > cap.b + .05) continue;
    const alpha = window01(t, cap.a, cap.b, .32);
    if (alpha <= 0) continue;
    let y = 232;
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
