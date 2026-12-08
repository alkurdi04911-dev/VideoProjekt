'use strict';
// ------------------------------------------------------------
//  Texte & Timing v4 – Bastian (Deutsch) + Yasser ad-Dosari (Qurʾān), siehe src/timeline.js
//  Phrasen: [start, ende, text]  – *Wort* = gold hervorgehoben
//  Arabische Hadithe werden nicht gesprochen, sondern stehen als Text über der deutschen Übersetzung.
//  Die Verse laufen Wort für Wort mit der Rezitation mit (Zeitstempel aus der Transkription,
//  Yasser ad-Dosari wiederholt jeweils einen Abschnitt – das Wort leuchtet beim ersten Vortrag auf).
// ------------------------------------------------------------
const Y1 = 110.4, Y2 = 166.81;           // Beginn der Rezitationen in der Tonspur
const AR = {
  hadith: {
    lines: [['يَأْتِي', 'عَلَى', 'النَّاسِ', 'زَمَانٌ،'], ['الصَّابِرُ', 'فِيهِمْ', 'عَلَى', 'دِينِهِ،'], ['كَالْقَابِضِ', 'عَلَى', 'الْجَمْرِ']],
  },
  ghuraba: {
    lines: [['بَدَأَ', 'الإِسْلَامُ', 'غَرِيبًا،', 'وَسَيَعُودُ'], ['كَمَا', 'بَدَأَ', 'غَرِيبًا،', 'فَطُوبَى', 'لِلْغُرَبَاءِ']],
  },
  // Fuṣṣilat 41:30 – vollständig
  fussilat: {
    lines: [['إِنَّ', 'الَّذِينَ', 'قَالُوا', 'رَبُّنَا', 'اللَّهُ', 'ثُمَّ', 'اسْتَقَامُوا'], ['تَتَنَزَّلُ', 'عَلَيْهِمُ', 'الْمَلَائِكَةُ'],
      ['أَلَّا', 'تَخَافُوا', 'وَلَا', 'تَحْزَنُوا'], ['وَأَبْشِرُوا', 'بِالْجَنَّةِ', 'الَّتِي', 'كُنتُمْ', 'تُوعَدُونَ']],
    times: [[0.22, 1.34, 2.32, 3.02, 3.68, 4.4, 5.78], [6.94, 8.06, 8.86], [11.86, 12.56, 13.52, 14.04], [14.98, 16.1, 24.1, 24.86, 26.36]]
      .map(l => l.map(x => x + Y1)),
  },
  fussilat1: {
    lines: [['إِنَّ', 'الَّذِينَ', 'قَالُوا', 'رَبُّنَا', 'اللَّهُ', 'ثُمَّ', 'اسْتَقَامُوا'], ['تَتَنَزَّلُ', 'عَلَيْهِمُ', 'الْمَلَائِكَةُ']],
  },
  fussilat2: {
    lines: [['أَلَّا', 'تَخَافُوا', 'وَلَا', 'تَحْزَنُوا'], ['وَأَبْشِرُوا', 'بِالْجَنَّةِ', 'الَّتِي', 'كُنتُمْ', 'تُوعَدُونَ']],
  },
  // al-Ḥadīd 57:12 – vollständig
  hadid: {
    lines: [['يَوْمَ', 'تَرَى', 'الْمُؤْمِنِينَ', 'وَالْمُؤْمِنَاتِ'], ['يَسْعَىٰ', 'نُورُهُم', 'بَيْنَ', 'أَيْدِيهِمْ', 'وَبِأَيْمَانِهِم'],
      ['بُشْرَاكُمُ', 'الْيَوْمَ', 'جَنَّاتٌ', 'تَجْرِي', 'مِن', 'تَحْتِهَا', 'الْأَنْهَارُ'], ['خَالِدِينَ', 'فِيهَا ۚ', 'ذَٰلِكَ', 'هُوَ', 'الْفَوْزُ', 'الْعَظِيمُ']],
    times: [[0.18, 0.76, 1.1, 2.4], [3.82, 4.56, 5.94, 6.48, 7.56], [9.54, 10.56, 11.4, 13.32, 14.02, 15.38, 16.059],
      [25.68, 26.86, 28.12, 28.98, 29.26, 30.1]].map(l => l.map(x => x + Y2)),
  },
  hadid1: {
    lines: [['يَوْمَ', 'تَرَى', 'الْمُؤْمِنِينَ', 'وَالْمُؤْمِنَاتِ'], ['يَسْعَىٰ', 'نُورُهُم', 'بَيْنَ', 'أَيْدِيهِمْ', 'وَبِأَيْمَانِهِم']],
  },
  hadid2: {
    lines: [['بُشْرَاكُمُ', 'الْيَوْمَ', 'جَنَّاتٌ', 'تَجْرِي', 'مِن', 'تَحْتِهَا', 'الْأَنْهَارُ'], ['خَالِدِينَ', 'فِيهَا ۚ', 'ذَٰلِكَ', 'هُوَ', 'الْفَوْزُ', 'الْعَظِيمُ']],
  },
  dua: {
    lines: [['يَا', 'مُقَلِّبَ', 'الْقُلُوبِ،'], ['ثَبِّتْ', 'قَلْبِي', 'عَلَى', 'دِينِكَ']],
  },
};

const S_TIR = 'JĀMIʿ AT-TIRMIḎĪ 2260', S_MUS = 'ṢAḤĪḤ MUSLIM 145', S_FUS = 'SURE FUṢṢILAT 41:30', S_HAD = 'SURE AL-ḤADĪD 57:12';
const CAPTIONS = [
  { a: .05, b: 4.45, big: true, ph: [[.08, 1.36, 'Die *glühende* *Kohle* …'], [1.893, 3.68, 'eine Erinnerung für das Herz.']] },
  { a: 4.5, b: 11.58, ph: [[4.76, 7.6, 'Anas ibn Mālik (raḍiyallāhu ʿanhu) berichtete,'], [7.653, 11.2, 'dass der Gesandte Allahs ﷺ sagte:']] },
  { a: 11.6, b: 26.68, ar: AR.hadith, arSize: 54, arStatic: true, src: S_TIR,
    ph: [[11.874, 14.24, '„Es wird eine Zeit auf die Menschen zukommen,'], [14.28, 17.36, 'in der derjenige, der an seiner Religion festhält,'],
      [17.44, 21.36, 'so sein wird wie jemand, der eine *glühende* *Kohle* in der Hand hält.“']] },
  { a: 26.72, b: 30.23, big: true, ph: [[27.216, 27.84, 'Diese Zeit …'], [28.56, 30.04, 'ist *unsere* *Zeit.*']] },
  { a: 30.27, b: 37.58, ph: [[30.56, 32.4, 'Wenn in der Prüfung alle abschreiben …'], [32.907, 34.72, 'und du trotzdem *ehrlich* bleibst,'], [34.76, 37.4, 'weil du weißt: *Allah* *sieht* *dich.*']] },
  { a: 37.62, b: 44.83, ph: [[37.84, 39.6, 'Wenn deine Freunde lachen und sagen:'], [39.92, 42.0, '„Komm schon, nur dieses eine Mal“ …'], [42.293, 44.64, 'und du trotzdem *Nein* sagst.']] },
  { a: 44.87, b: 52.38, ph: [[45.12, 47.04, 'Wenn das verbotene Geld schnell kommt'], [47.2, 49.36, 'und das erlaubte Brot schwer verdient ist …'], [49.867, 52.28, 'und du trotzdem das *Ḥalāl* wählst.']] },
  { a: 52.42, b: 57.08, ph: [[52.72, 55.28, 'Wenn du mitten im Alltag dein Gebet verrichtest,'], [55.32, 56.76, 'während alle dich anstarren.']] },
  { a: 57.12, b: 63.75, ph: [[57.4, 60.32, 'Dann fühlst du dich manchmal wie ein *Fremder.*'], [60.36, 63.64, 'Doch der Prophet ﷺ sagte:']] },
  { a: 63.8, b: 76.2, ar: AR.ghuraba, arSize: 52, arStatic: true, src: S_MUS,
    ph: [[63.977, 68.8, '„Der Islam begann fremd und wird wieder fremd werden, so wie er begann.'], [69.0, 71.72, 'Also *Glückseligkeit* für die Fremden.“']] },
  { a: 76.3, b: 80.95, ph: [[76.827, 78.16, 'Ja … es brennt.'], [78.64, 80.8, 'Die Kohle festzuhalten tut weh.']] },
  { a: 88.1, b: 92.12, ph: [[88.24, 92.16, 'Doch gerade deshalb ist dein Festhalten so *kostbar* bei Allah.']] },
  { a: 92.16, b: 97.0, big: true, ph: [[92.48, 94.08, 'Yā akhī … mein Bruder …'], [94.72, 95.6, 'sei *standhaft.*'], [95.84, 96.72, '*Gib* *nicht* *auf!*']] },
  { a: 97.05, b: 101.3, ph: [[97.12, 99.28, 'Und wenn du fällst, dann steh wieder auf'], [99.36, 100.8, 'und kehre zu *Allah* zurück.']] },
  { a: 101.32, b: 107.43, ph: [[101.36, 104.4, 'Jedes Nein zur Sünde, jede Träne in der Nacht …'], [104.88, 106.88, 'nichts davon geht bei Allah verloren.']] },
  // Fuṣṣilat 41:30 – Rezitation Yasser ad-Dosari
  { a: 107.47, b: 139.4, deFirst: true, ar: AR.fussilat, arSize: 52, src: S_FUS, ph: [[107.952, 109.68, 'Allah, der Erhabene, sagt:']] },
  { a: 139.4, b: 147.0, ar: AR.fussilat1, arSize: 40, arStatic: true, src: S_FUS,
    ph: [[139.619, 144.91, '„Diejenigen, die sagen: ‚Unser Herr ist Allah‘, und dann *standhaft* bleiben,'], [144.99, 146.99, 'auf sie kommen die Engel herab:']] },
  { a: 147.0, b: 155.93, ar: AR.fussilat2, arSize: 40, arStatic: true, src: S_FUS,
    ph: [[147.07, 149.55, 'Fürchtet euch nicht und seid nicht traurig,'], [149.63, 152.67, 'und freut euch über das *Paradies,* das euch versprochen wurde.“']] },
  { a: 155.97, b: 160.88, ph: [[156.537, 158.63, 'Also halte die Glut fest, mein Bruder.'], [158.83, 160.43, 'Heute brennt sie in deiner Hand …']] },
  { a: 160.9, b: 166.6, ph: [[160.937, 164.79, 'doch in schāʾ Allāh wird am Tag der Auferstehung *Licht* vor dir herlaufen.'], [165.07, 165.95, 'Allah sagt:']] },
  // al-Ḥadīd 57:12 – Rezitation Yasser ad-Dosari
  { a: 166.6, b: 199.1, ar: AR.hadid, arSize: 50, src: S_HAD },
  { a: 199.1, b: 205.9, ar: AR.hadid1, arSize: 40, arStatic: true, src: S_HAD,
    ph: [[199.29, 202.69, '„An dem Tag, an dem du die gläubigen Männer und Frauen siehst,'], [202.73, 205.49, 'wie ihr *Licht* ihnen vorauseilt und zu ihrer Rechten:']] },
  { a: 205.9, b: 216.68, ar: AR.hadid2, arSize: 40, arStatic: true, src: S_HAD,
    ph: [[205.97, 211.49, 'Eure frohe Botschaft heute sind Gärten, durch die Flüsse fließen, ewig darin zu bleiben.'], [211.65, 213.77, 'Das ist der gewaltige *Erfolg.*“']] },
  { a: 216.72, b: 222.85, ph: [[217.223, 222.05, 'Und bitte Allah, so wie es der Prophet ﷺ oft tat:']] },
  { a: 222.9, b: 232.25, ar: AR.dua, arSize: 66, arStatic: true, src: 'JĀMIʿ AT-TIRMIḎĪ 2140',
    ph: [[222.964, 227.513, '„O Umwender der Herzen, festige mein Herz auf Deiner Religion.“']] },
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

  drawHeader(ctx, t, window01(t, 4.2, 232.25, .6));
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
