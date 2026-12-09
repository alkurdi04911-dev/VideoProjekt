'use strict';
// ------------------------------------------------------------
//  Zeitleiste „Zwei Männer“: alle Szenenwechsel liegen in den Sprechpausen
//  (Mitte zwischen dem letzten Wort davor und dem ersten Wort danach, aus zeiten.js).
// ------------------------------------------------------------
const cut = k => (K[k + '_p'] + K[k]) / 2;

const TIMELINE = (() => {
  const S = [
    [scIntro,     cut('morgen')],
    [scFajr,      cut('hadith')],
    [scHadith1,   cut('kuendigung')],
    [scJob,       cut('ehe')],
    [scMarriage,  cut('krankheit')],
    [scIllness,   cut('sabr')],
    [scSabrPrayer, cut('mann2')],
    [scMan2Life,  cut('warnung')],
    [scNoPrayer,  cut('enge')],
    [scNarrow,    cut('vergleich')],
    [scContrast,  cut('weg')],
    [scShukr,     cut('dua_ein')],
    [scDua,       cut('schluss')],
    [scOutro,     ZM_DURATION],
  ];
  let a = 0;
  return S.map(([f, b]) => { const s = { f, a, b }; a = b; return s; });
})();
