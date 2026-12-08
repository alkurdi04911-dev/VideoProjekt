'use strict';
// ------------------------------------------------------------
//  Zeitleiste v4: deutsche Stimme „Bastian – Clear, Deep“ (ElevenLabs eleven_v4, Take 1, 178,2 s)
//  + echte Rezitation von Scheich Yasser ad-Dosari (Fuṣṣilat 41:30 und al-Ḥadīd 57:12, everyayah.com).
//  Skript: audio/sprechertext_v5_bastian.txt – Zeitstempel aus der Transkription (Scribe).
//  Tonspur (render/stimme_v4.sh):  0 – 110,0 Bastian | 110,4 Yasser 41:30 | ab 139,21 Bastian (+28,91 s)
//                                  | 166,81 Yasser 57:12 | ab 199,05 Bastian (+61,25 s) bis 239,5
//  Szenenwechsel liegen in den Sprechpausen: die Überblendung (±0,275 s) ist fertig, bevor der nächste Satz beginnt.
//  Jede Szene: Abschnitt der neuen Zeit + Ankerpunkte [neueZeit, Szenenzeit].
//  Die Szenen in scenes.js sind in ihrer ursprünglichen Zeit (v1) geschrieben;
//  hier wird jede neue Zeit stückweise linear auf diese Szenenzeit abgebildet.
//  Fließende Bewegungen (Partikel, Schritte, Atmen) nutzen window.RT = echte Zeit.
// ------------------------------------------------------------
const TIMELINE = [
  // Titel („Die glühende Kohle …“), dann „Anas ibn Mālik … sagte:“ – die Glut flammt beim „sagte:“ auf
  { f: scIntro,    m: [[0, 0], [3.7, 2.2], [7.65, 3.9], [10.76, 4.9], [11.6, 6.2]] },
  // Hadith: arabischer Text im Bild, Bastian liest die Übersetzung
  { f: scHand,     m: [[11.6, 6.2], [11.874, 6.38], [17.3, 13.35]] },
  { f: scHill,     m: [[17.3, 13.35], [17.44, 13.57], [26.7, 23.15]] },
  { f: scCrowd,    m: [[26.7, 23.15], [28.56, 24.48], [30.25, 26.35]] },
  // Prüfung: „… alle abschreiben“ / „und du trotzdem ehrlich bleibst“ / „weil du weißt“ / „Allah sieht dich“
  { f: scExam,     m: [[30.25, 26.35], [32.907, 28.75], [34.76, 30.55], [35.96, 31.85], [37.6, 33.8]] },
  { f: scFriends,  m: [[37.6, 33.8], [37.84, 34.0], [39.92, 35.92], [42.293, 38.24], [44.85, 40.55]] },
  { f: scMoney,    m: [[44.85, 40.55], [45.12, 40.78], [47.2, 42.8], [49.867, 45.44], [52.4, 48.2]] },
  { f: scPrayer,   m: [[52.4, 48.2], [52.72, 48.3], [55.32, 50.8], [57.1, 53.0]] },
  // Fremder: Licht (ṭūbā) beim Wort „Glückseligkeit“
  { f: scStranger, m: [[57.1, 53.0], [60.36, 55.6], [63.977, 59.0], [69.0, 63.4], [71.72, 66.0], [76.2, 70.5]] },
  // Brennen: geflüsterte Wörter (Echtzeit, siehe BURN_WORDS) – „Doch gerade deshalb“ → Faust, „kostbar“ → Gold
  { f: scBurn,     m: [[76.2, 66.8], [78.64, 68.9], [88.24, 71.3], [90.8, 72.6], [92.14, 75.7]] },
  { f: scClimb,    m: [[92.14, 75.7], [94.72, 76.72], [95.84, 77.82], [97.12, 79.08], [101.36, 82.96], [107.45, 88.8]] },
  // Gipfel: „Allah, der Erhabene, sagt:“ → Yasser ad-Dosari rezitiert 41:30 (Morgenröte steigt) → Übersetzung
  { f: scSummit,   m: [[107.45, 88.8], [110.4, 89.6], [139.62, 92.5], [144.99, 94.96], [147.07, 96.88], [149.63, 99.28], [155.95, 102.7]] },
  // Licht: „… Licht vor dir herlaufen. Allah sagt:“ → Rezitation 57:12 → Übersetzung – er geht dem Licht nach
  { f: scLight,    m: [[155.95, 102.7], [158.83, 105.23], [160.937, 106.96], [165.07, 108.9], [216.7, 111.8]] },
  { f: scDua,      m: [[216.7, 111.8], [222.9, 117.18], [227.5, 121.68], [232.25, 126.3]] },
  // Schluss: „Halte fest. Gib nicht auf, mein Bruder. Teile diese Erinnerung … vielleicht stärkt sie heute ein Herz.“
  { f: scOutro,    m: [[232.25, 126.3], [232.75, 127.0], [233.81, 127.7], [235.81, 128.8], [237.49, 129.2], [242.6, 133.0]] },
].map(s => ({ ...s, a: s.m[0][0], b: s.m[s.m.length - 1][0] }));

const DURATION2 = 242.6;

// neue Zeit → Szenenzeit (stückweise linear, an den Rändern linear fortgesetzt)
function sceneTime(sc, t) {
  const m = sc.m;
  let k = 0;
  while (k < m.length - 2 && t > m[k + 1][0]) k++;
  const [t0, s0] = m[k], [t1, s1] = m[k + 1];
  return s0 + (t - t0) * (s1 - s0) / (t1 - t0);
}
