'use strict';
// ------------------------------------------------------------
//  Zeitleiste „Vier Merkmale“: Szenenwechsel liegen in den Sprechpausen
//  (Mitte zwischen dem letzten Wort davor und dem ersten Wort danach, aus zeiten.js).
// ------------------------------------------------------------
const cut = k => (K[k + '_p'] + K[k]) / 2;
const TIMELINE = (() => {
  const S = [
    [scIntro, cut('titel')], [scTitle, cut('hadith')], [scHadith, cut('sufyan')], [scSufyan, cut('erstens')],
    [scCard(0), cut('freund')], [scBed, cut('kleine')], [scLies, cut('zweitens')],
    [scCard(1), cut('auto')], [scCar, cut('prophet2')], [scFlag, cut('drittens')],
    [scCard(2), cut('verspricht')], [scBrother, cut('viertens')],
    [scCard(3), cut('spiel')], [scGame, cut('prophet4')], [scStrong, cut('luegen')],
    [scBroken, cut('vergiss')], [scDua, cut('sei')], [scOutro, VM_DURATION],
  ];
  let a = 0;
  return S.map(([f, b]) => { const s = { f, a, b }; a = b; return s; });
})();
