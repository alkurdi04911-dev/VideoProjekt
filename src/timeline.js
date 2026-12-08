'use strict';
// ------------------------------------------------------------
//  Zeitleiste für Stimme v3 (Adam, Take 1, 176,6 s, ElevenLabs eleven_v4)
//  Skript: audio/sprechertext_v3.txt – Zeitstempel aus der Transkription (Scribe).
//  Jede Szene: Abschnitt der neuen Zeit + Ankerpunkte [neueZeit, Szenenzeit].
//  Die Szenen in scenes.js sind in ihrer ursprünglichen Zeit (Take 1 / v1) geschrieben;
//  hier wird jede neue Zeit stückweise linear auf diese Szenenzeit abgebildet.
//  Fließende Bewegungen (Partikel, Schritte, Atmen) nutzen window.RT = echte Zeit.
// ------------------------------------------------------------
const TIMELINE = [
  { f: scIntro,    m: [[0, 0], [0.13, 0.08], [4.08, 2.0], [9.0, 6.2]] },
  { f: scHand,     m: [[9.0, 6.2], [9.187, 6.38], [16.267, 12.04], [17.75, 13.35]] },
  { f: scHill,     m: [[17.75, 13.35], [17.893, 13.57], [20.16, 15.97], [23.52, 18.88], [27.5, 23.04], [28.1, 23.15]] },
  { f: scCrowd,    m: [[28.1, 23.15], [29.36, 24.48], [30.96, 26.35]] },
  // Prüfung (ersetzt das Handy-Beispiel): „… alle abschreiben“ / „und du trotzdem ehrlich bleibst“ / „weil du weißt“ / „Allah sieht dich“
  { f: scExam,     m: [[30.96, 26.35], [33.2, 28.75], [34.88, 30.55], [36.08, 31.85], [37.9, 33.8]] },
  { f: scFriends,  m: [[37.9, 33.8], [38.0, 34.0], [39.88, 35.92], [42.4, 38.24], [45.0, 40.55]] },
  { f: scMoney,    m: [[45.0, 40.55], [45.2, 40.78], [47.2, 42.8], [49.84, 45.44], [52.62, 48.2]] },
  { f: scPrayer,   m: [[52.62, 48.2], [52.72, 48.3], [55.36, 50.8], [57.34, 53.0]] },
  // Fremder: arabisches Hadith + Übersetzung → Szene läuft danach in Echtzeit weiter (Regen, Menge)
  { f: scStranger, m: [[57.34, 53.0], [59.92, 55.6], [64.16, 59.0], [69.84, 64.12], [80.5, 74.78]] },
  { f: scBurn,     m: [[80.5, 66.8], [82.64, 68.9], [84.933, 71.27], [89.06, 75.7]] },
  { f: scClimb,    m: [[89.06, 75.7], [91.38, 76.72], [92.453, 77.82], [93.733, 79.08], [97.84, 82.96], [104.12, 88.8]] },
  // Gipfel: Fuṣṣilat 41:30 erst arabisch (Morgenröte steigt langsam), dann deutsch
  { f: scSummit,   m: [[104.12, 88.8], [106.2, 89.6], [121.05, 92.5], [126.64, 94.96], [128.8, 96.88], [131.28, 99.28], [135.07, 102.7]] },
  // Licht: „… Licht vor dir herlaufen“ + al-Ḥadīd 57:12 arabisch/deutsch – er geht dem Licht nach
  { f: scLight,    m: [[135.07, 102.7], [137.68, 105.23], [139.9, 106.96], [145.12, 108.9], [162.27, 111.8]] },
  { f: scDua,      m: [[162.27, 111.8], [167.92, 117.18], [172.08, 121.68], [177.05, 126.3]] },
  { f: scOutro,    m: [[177.05, 126.3], [183.75, 133.0]] },
].map(s => ({ ...s, a: s.m[0][0], b: s.m[s.m.length - 1][0] }));

const DURATION2 = 183.75;

// neue Zeit → Szenenzeit (stückweise linear, an den Rändern linear fortgesetzt)
function sceneTime(sc, t) {
  const m = sc.m;
  let k = 0;
  while (k < m.length - 2 && t > m[k + 1][0]) k++;
  const [t0, s0] = m[k], [t1, s1] = m[k + 1];
  return s0 + (t - t0) * (s1 - s0) / (t1 - t0);
}
