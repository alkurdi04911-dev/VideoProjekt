#!/usr/bin/env python3
"""Geräuschkulisse „Vier Merkmale“: nur Geräusche, keine Musikinstrumente.

Die Zeitpunkte kommen aus web/zeiten.js (K, VM_DURATION), die Szenenwechsel aus web/timeline.js.
So fällt jedes Geräusch mit seinem Bild zusammen, auch nachdem die Stimme neu gesetzt wurde.

Aufruf: python3 vier_merkmale/ambient.py <flaeche.wav> <effekte.wav>
  flaeche.wav: Raumklang, Stadt, Wind, Lüfter, Vögel (wird unter der Stimme abgesenkt)
  effekte.wav: Glasrisse, Schritte, Handy, Handschlag, Tür, Lichtschalter (bleibt hörbar)
Beide Dateien teilen sich einen Pegelfaktor; die Mischung setzt die Lautstärke (siehe mische.py).
"""
import json
import os
import re
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000

_z = open(os.path.join(HERE, 'web', 'zeiten.js'), encoding='utf-8').read()
DUR = float(re.search(r'const VM_DURATION = ([\d.]+);', _z).group(1))
K = json.loads(re.search(r'const K = (\{.*?\});', _z, re.S).group(1))
_tl = open(os.path.join(HERE, 'web', 'timeline.js'), encoding='utf-8').read()
_SZ = re.findall(r"\[(sc\w+(?:\(\d\))?), (?:cut\('(\w+)'\)|VM_DURATION)\]", _tl)


def cut(k):
    return (K[k + '_p'] + K[k]) / 2


SCENES = []
_a = 0.0
for _name, _key in _SZ:
    _b = cut(_key) if _key else DUR
    SCENES.append((_name, _a, _b))
    _a = _b
BOUNDS = {n: (a, b) for n, a, b in SCENES}
assert len(SCENES) == 18 and SCENES[-1][0] == 'scOutro', SCENES

N = int(SR * DUR) + 1
t = np.arange(N) / SR
rng = np.random.default_rng(58)
X = .3                                   # halbe Überblendung (TR = .6 in web/main.js)


# --------------------------------------------------------------------------- Werkzeuge
def band(lo, hi, slope=2.0):
    def g(f):
        f = np.maximum(f, 1.0)
        return 1 / (1 + (lo / f) ** (2 * slope)) ** .5 / (1 + (f / hi) ** (2 * slope)) ** .5
    return g


def fast_len(n):
    """kleinste Länge >= n aus den Faktoren 2, 3, 5 (schnelle FFT)."""
    best = 1 << (int(n) - 1).bit_length()
    p5 = 1
    while p5 < best:
        p35 = p5
        while p35 < best:
            m = p35
            while m < n:
                m *= 2
            best = min(best, m)
            p35 *= 3
        p5 *= 5
    return best


def filt(x, fn):
    n = len(x)
    m = fast_len(n)
    return np.fft.irfft(np.fft.rfft(x, m) * fn(np.fft.rfftfreq(m, 1 / SR)), m)[:n].astype(np.float32)


def noise(fn, n, seed):
    """Rauschen mit spektraler Formung, auf Effektivwert 1 gebracht."""
    m = fast_len(n)
    x = np.random.default_rng(seed).standard_normal(m).astype(np.float32)
    y = np.fft.irfft(np.fft.rfft(x) * fn(np.fft.rfftfreq(m, 1 / SR)), m)[:n].astype(np.float32)
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-9)


def stereo(fn, seed):
    return np.stack([noise(fn, N, seed), noise(fn, N, seed + 1)], 1)


def env(points):
    xs, ys = zip(*sorted(points))
    return np.interp(t, xs, ys).astype(np.float32)


def scene_env(weights):
    """Gewicht je Szene, weich überblendet an den Schnitten (wie das Bild)."""
    e = np.zeros(N, np.float32)
    for name, a, b in SCENES:
        w = weights.get(name, 0)
        if w:
            r = np.clip(np.minimum((t - (a - X)) / (2 * X), ((b + X) - t) / (2 * X)), 0, 1)
            if a == 0:
                r = np.clip(((b + X) - t) / (2 * X), 0, 1)
            e = np.maximum(e, w * r.astype(np.float32))
    return e


def add(buf, start, sig, gain=1.0, pan=.5):
    """Signal ab Zeitpunkt start einmischen; Mono-Signale werden mit pan (0 links … 1 rechts) gesetzt."""
    i = int(round(start * SR))
    if i >= len(buf) or i + len(sig) <= 0:
        return
    if i < 0:
        sig, i = sig[-i:], 0
    j = min(len(buf), i + len(sig))
    s = sig[:j - i] * gain
    if s.ndim == 1:
        s = np.stack([s * np.sqrt(1 - pan) * 1.41, s * np.sqrt(pan) * 1.41], 1) / 1.41
    buf[i:j] += s


def tt_(dur):
    return np.arange(int(dur * SR)) / SR


def bell(dur, peak=.5):
    """weiche Glocke (sin²) über dur Sekunden, Gipfel bei peak·dur."""
    u = tt_(dur) / dur
    return np.where(u < peak, np.sin(np.pi / 2 * u / peak), np.cos(np.pi / 2 * (u - peak) / (1 - peak))) ** 2


# --------------------------------------------------------------------------- Einzelgeräusche
def step(seed, soft=1.0):
    tt = tt_(.24)
    thump = np.sin(2 * np.pi * 62 * tt) * np.exp(-tt * 30)
    grit = noise(band(350, 3800), len(tt), seed) * np.exp(-tt * 38) * .22 * soft
    return (thump * .9 + grit).astype(np.float32)


def rustle(dur, seed):
    """Stoff raschelt: Rauschen mit unruhiger Hüllkurve."""
    n = int(dur * SR)
    flutter = np.abs(noise(band(2, 18, 1), n, seed + 7))
    return (noise(band(700, 6500, 1), n, seed) * bell(dur, .4) * (.4 + .6 * np.clip(flutter / 2, 0, 1))).astype(np.float32)


def puff(dur, seed, lo=900, hi=6000):
    return (noise(band(lo, hi, 1), int(dur * SR), seed) * bell(dur, .35)).astype(np.float32)


def swell(dur, seed, lo=150, hi=2500):
    return (noise(band(lo, hi, 1), int(dur * SR), seed) * bell(dur, .55)).astype(np.float32)


def whoosh(seed):
    tt = tt_(1.4)
    return (noise(band(250, 3200, 1), len(tt), seed) * np.exp(-((tt - .75) / .28) ** 2)).astype(np.float32)


def click(seed, lo=1800, hi=9000, dur=.012, decay=8):
    n = int(dur * SR)
    x = np.random.default_rng(seed).standard_normal(n) * np.exp(-np.linspace(0, decay, n))
    return filt(x.astype(np.float32), band(lo, hi))


def glass_crack(seed, size=1.0):
    """Glas springt: harter Knack, ein Schwarm kleiner Knistergeräusche, dumpfer Körper."""
    r = np.random.default_rng(seed)
    n = int(1.0 * SR)
    out = np.zeros(n, np.float32)
    sn = int(.006 * SR)
    out[:sn] += r.standard_normal(sn) * np.exp(-np.linspace(0, 5, sn)) * 1.4
    for _ in range(int(34 * size)):
        p = int((r.random() ** 2.2) * .55 * SR)
        ln = int(r.uniform(.0008, .006) * SR)
        out[p:p + ln] += r.standard_normal(ln) * np.exp(-np.linspace(0, 6, ln)) * r.uniform(.15, .8)
    out = filt(out, band(1700, 15000, 1))
    tt = tt_(1.0)
    body = np.sin(2 * np.pi * 92 * tt) * np.exp(-tt * 15) * .45 * size
    tail = noise(band(3500, 12000, 1), n, seed + 3) * np.exp(-tt * 9) * .05
    return (out + body + tail).astype(np.float32)


def shatter(seed):
    """Glas zerspringt und rieselt: viele kleine Splitter, die abklingen."""
    r = np.random.default_rng(seed)
    n = int(1.8 * SR)
    out = np.zeros(n, np.float32)
    for k in range(140):
        p = int((r.random() ** 1.8) * 1.5 * SR)
        ln = int(r.uniform(.002, .02) * SR)
        a = np.exp(-p / SR * 2.2) * r.uniform(.2, 1)
        out[p:p + ln] += r.standard_normal(ln) * np.exp(-np.linspace(0, 7, ln)) * a
    out = filt(out, band(2500, 15000, 1))
    out[:SR] += glass_crack(seed + 1, .6) * .7
    return out


def buzz(seed):
    """Handy vibriert zweimal (gefiltertes Rauschen, kein Ton)."""
    tt = tt_(.62)
    on = ((tt > .01) & (tt < .22)) | ((tt > .36) & (tt < .57))
    w = np.hanning(int(.012 * SR))
    am = np.convolve(on.astype(np.float32), w / w.sum(), 'same')
    rattle = 1 + .5 * np.sin(2 * np.pi * 31 * tt)
    return (noise(band(130, 320, 3), len(tt), seed) * am * rattle).astype(np.float32)


def clap(seed):
    tt = tt_(.3)
    slap = noise(band(500, 5000, 1), len(tt), seed) * np.exp(-tt * 60)
    body = np.sin(2 * np.pi * 120 * tt) * np.exp(-tt * 40) * .5
    return (slap + body).astype(np.float32)


def thud(f=58, dur=.45, decay=10):
    tt = tt_(dur)
    return (np.sin(2 * np.pi * f * tt) * np.exp(-tt * decay)).astype(np.float32)


def chirp(f0, f1, dur):
    tt = tt_(dur)
    ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(tt))) / SR
    return (np.sin(ph) * np.sin(np.pi * tt / dur) ** 2).astype(np.float32)


def birds(buf, a, b, density, gain, seed):
    """Vogelstimmen zwischen a und b (density Rufe pro Sekunde)."""
    r = np.random.default_rng(seed)
    for _ in range(max(0, int((b - a) * density))):
        st = a + r.random() * (b - a)
        base = r.uniform(2500, 4300)
        pan = r.random()
        for j in range(int(r.integers(2, 5))):
            c = chirp(base * r.uniform(.9, 1.1), base * r.uniform(1.12, 1.4), r.uniform(.05, .11))
            add(buf, st + j * r.uniform(.11, .16), c, gain * r.uniform(.5, 1), pan)


def shimmer(dur, seed):
    """Glas wird blank: ein heller Rausch-Schimmer, dessen Band nach oben wandert."""
    n = int(dur * SR)
    x = noise(band(2500, 14000, 1), n, seed)
    tt = tt_(dur)
    out = np.zeros(n, np.float32)
    parts = 12
    for k in range(parts):
        lo = 2500 * 2 ** (k / parts * 1.6)
        seg = filt(x, band(lo, lo * 1.8, 2))
        w = np.exp(-((tt / dur - (k + .5) / parts) / .09) ** 2)
        out += seg * w
    return (out * bell(dur, .3)).astype(np.float32)


# --------------------------------------------------------------------------- Flächen
flaeche = np.zeros((N, 2), np.float32)
fx = np.zeros((N, 2), np.float32)

ROOM = {s: 1 for s in ['scIntro', 'scSufyan', 'scCard(0)', 'scCard(1)', 'scCard(2)', 'scCard(3)', 'scBroken', 'scDua', 'scOutro']}
ROOM.update({'scGame': .6, 'scStrong': .8})
NIGHT = {s: 1 for s in ['scIntro', 'scSufyan', 'scCard(0)', 'scCard(1)', 'scCard(2)', 'scCard(3)', 'scBroken']}
slow = (0.72 + 0.28 * np.sin(2 * np.pi * .05 * t) * np.sin(2 * np.pi * .021 * t + 1)).astype(np.float32)

# Raumton (Nacht, Zimmer mit Spiegel)
flaeche += stereo(lambda f: band(40, 480, 1.5)(f) / np.maximum(f, 30) ** .3, 11) * (scene_env(ROOM) * .11)[:, None]
# ferne Stadt in der Nacht
flaeche += stereo(band(45, 320, 2), 21) * (scene_env(NIGHT) * slow * .07)[:, None]
# Weite und Tiefe bei Titel und Hadith
flaeche += stereo(band(500, 7000, 1), 31) * (scene_env({'scTitle': 1, 'scHadith': 1, 'scDua': .45, 'scOutro': .7}) * .035)[:, None]
flaeche += stereo(band(28, 130, 2), 33) * (scene_env({'scTitle': 1, 'scHadith': 1}) * .09)[:, None]
# Morgen im Schlafzimmer: gedämpfte Straße hinter dem Vorhang
flaeche += stereo(band(60, 450, 2), 41) * (scene_env({'scBed': 1, 'scLies': .45}) * .075)[:, None]
la, lb = BOUNDS['scBed']
birds(flaeche, la + .3, lb, .5, .006, 401)
# Ausreden stapeln sich: es wird dunkel und dumpf
d0 = K['aufgeschrieben'] - .2
flaeche += stereo(band(30, 120, 2), 51) * (scene_env({'scLies': 1}) * env([(0, .3), (d0, .3), (d0 + 1.6, 1), (DUR, 1)]) * .13)[:, None]
# Straße (Autokauf), abends ruhiger
ca, cb = BOUNDS['scCar']
eve = env([(0, 1), (K['abend'] - .2, 1), (K['abend'] + 1.6, .5), (DUR, .5)])
flaeche += stereo(band(35, 650, 1.5), 61) * (scene_env({'scCar': 1}) * eve * .10)[:, None]
for k, (st, d) in enumerate([(ca + .8, 3.4), (ca + (cb - ca) * .55, 3.0)]):
    car = noise(band(70, 1400, 1), int(d * SR), 600 + k) * bell(d, .5)
    pans = np.linspace(.1, .9, len(car)) if k % 2 == 0 else np.linspace(.9, .1, len(car))
    add(flaeche, st, np.stack([car * np.sqrt(1 - pans), car * np.sqrt(pans)], 1).astype(np.float32), .09)
# Weite Ebene: Wind, und die Fahne flattert
fa, fb = BOUNDS['scFlag']
gust = (0.7 + 0.3 * np.sin(2 * np.pi * .13 * t) * np.sin(2 * np.pi * .051 * t + 1)).astype(np.float32)
flaeche += stereo(lambda f: band(60, 1200, 1.5)(f) / np.maximum(f, 20) ** .5, 71) * (scene_env({'scFlag': 1, 'scCard(2)': .12}) * gust * .17)[:, None]
fm = np.clip(7 + 1.6 * noise(band(.05, 1.5, 1), N, 75), 3.5, 11)
am = ((.5 + .5 * np.sin(2 * np.pi * np.cumsum(fm) / SR)) ** 3).astype(np.float32)
unf = K['fahne'] + .2
flaeche += stereo(band(220, 3600, 1), 77) * (am * env([(0, 0), (unf, 0), (unf + 1.2, 1), (fb + .2, 1), (fb + .6, 0), (DUR, 0)]) * .085)[:, None]
# Haus des kleinen Bruders: Tag mit Vögeln, dann Dämmerung, die Uhr tickt beim Warten
ba, bb = BOUNDS['scBrother']
flaeche += stereo(band(80, 900, 1.5), 91) * (scene_env({'scBrother': 1}) * .05)[:, None]
birds(flaeche, ba + .2, K['samstag2'] + 1, .9, .008, 402)
for k, st in enumerate(np.arange(K['wartet'], bb + .2, 1.0)):
    add(flaeche, st, click(900 + k, 2400 if k % 2 else 3000, 9000), .32)
# Schreibtisch: Rechnerlüfter, Hitze beim Streit
ga, gb = BOUNDS['scGame']
fan = env([(0, 1), (K['starke1'] - .4, 1), (K['starke1'] + .3, .2), (DUR, .2)])
flaeche += stereo(band(90, 900, 1.5), 81) * (scene_env({'scGame': 1, 'scStrong': 1}) * fan * .065)[:, None]
heat = env([(0, 0), (ga, 0), (K['wort'] - .2, 0), (K['wort'] + .8, .15), (K['beleidigungen'] - .3, .15), (K['beleidigungen'] + .5, 1),
            (K['gesicht'] - .1, 1), (K['gesicht'] + .7, .5), (K['prophet4'], .5), (K['prophet4'] + 1.4, 0), (DUR, 0)])
flaeche += stereo(band(28, 160, 2), 85) * (heat * .15)[:, None]
# Tastatur und Maus, schneller mit der Hitze, bis das Bild einfriert
freeze = K['gesicht'] + .2
r = np.random.default_rng(501)
st = ga + .2
while st < freeze:
    h = float(np.interp(st, t[::480], heat[::480]))
    add(flaeche, st, click(int(st * 1000), 1500, 7000, .008, 9), .16 * r.uniform(.5, 1), .45 + r.uniform(-.1, .1))
    st += r.exponential(1 / (4.5 + 9 * h))
for k in range(10):   # Beleidigungen poppen auf
    st = K['beleidigungen'] + r.random() * (K['gesicht'] - K['beleidigungen'])
    add(flaeche, st, puff(.18, 520 + k, 500, 2600), .22, r.random())
# Bittgebet und Schluss: offene Tür, Morgenluft, Vögel
birds(flaeche, K['tuer'] + .9, DUR - 1, .7, .007, 403)

# Übergänge: leises Wehen an jedem Schnitt
for k, (_, a, _b) in enumerate(SCENES[1:]):
    add(flaeche, a - .75, whoosh(100 + k), .07, .5)

# --------------------------------------------------------------------------- Ereignisse
# 1  Er tritt vor den Spiegel
for k, st in enumerate(np.arange(.45, 3.5, .52)):
    add(fx, st, step(10 + k), .22 * min(1, .5 + k * .15), .35 + k * .03)
# Titel: Licht geht auf, vier Lichtpunkte
add(flaeche, K['titel'] - .4, swell(1.8, 201), .25)
for i in range(4):
    add(flaeche, K['titel'] + .35 + i * .32, puff(.32, 210 + i), .12, .25 + i * .17)
# Hadith: die vier Medaillons leuchten auf
for i, k in enumerate(['m1', 'm2', 'm3', 'm4']):
    add(flaeche, K[k] - .2, swell(1.3, 220 + i, 200, 3000), .22, .2 + i * .2)
# Sufyān: er wendet sich dem Spiegel zu
tt0 = K['hinschauen'] - .2
add(flaeche, tt0 - .1, rustle(1.1, 230), .35, .4)
add(fx, tt0 + .35, step(231, .6), .12, .4)
# Die vier Risse
for i, k in enumerate(['crack1', 'crack2', 'crack3', 'crack4']):
    add(fx, K[k] + .05, glass_crack(300 + i, 1 + .1 * i), .5, .55 + .05 * (i % 2))
    add(fx, K[k] + .05, noise(band(25, 110, 2), int(.5 * SR), 310 + i) * np.exp(-tt_(.5) * 7), .18)
# Im Bett: Nachricht, Tippen, Senden, Decke über den Kopf
add(fx, K['wo'] - .15, buzz(401), .14, .62)
r = np.random.default_rng(402)
st = K['tippt'] - .05
while st < K['unterwegs'] - .1:
    add(fx, st, click(int(st * 997), 2500, 9000, .004, 7), .05, .45)
    st += r.uniform(.09, .2)
add(fx, K['unterwegs'] - .02, puff(.28, 403, 1200, 7000), .07, .6)
add(flaeche, K['unterwegs_end'] + .3, rustle(1.2, 404), .5, .35)
# Die Ausreden stapeln sich
lies_t = [K['kleine'] - .2] + [K['immer'] - .1 + (K['aufgeschrieben'] - .3 - (K['immer'] - .1)) * (i - 1) / 6 for i in range(1, 8)]
for i, st in enumerate(lies_t):
    add(fx, st, puff(.09, 410 + i, 1500, 5000), .06 * (1 - i * .06), .35 if i % 2 == 0 else .65)
add(flaeche, d0, swell(2.2, 419, 40, 400), .25)
# Autokauf: Handschlag, Nachricht, der Handschlag zerspringt, der Käufer geht
add(fx, K['handschlag'] + .02, clap(501), .3, .5)
add(fx, K['euro'] - .5, buzz(502), .13, .58)
add(fx, K['nichts'] - .35, glass_crack(503, .5), .28, .5)
add(fx, K['nichts'] + .05, shatter(504), .4, .5)
for k, st in enumerate(np.arange(K['abend'] + .1, K['abend'] + 2.6, .55)):
    add(flaeche, st, step(510 + k, .7), .2 * (1 - k * .15), .55 + k * .07)
# Die Fahne wird aufgerichtet
add(flaeche, K['fahne'] - .9, swell(1.6, 520, 80, 900), .3)
# Kleiner Bruder: Versprechen, Kalender, Licht geht an
add(fx, K['samstag1'] - .12, puff(.09, 601, 1500, 5000), .06, .6)
add(fx, K['woche'] - .3, rustle(.5, 602), .1, .3)
add(fx, K['dunkel'] - .2, click(603, 900, 6000, .01, 6), .16, .7)
add(fx, K['dunkel'] - .2, thud(140, .08, 60), .05, .7)
# Spiel: das Bild friert ein
add(fx, freeze, thud(52, .7, 6), .22)
# Stärke: Headset ab, ruhiger Atem, Bildschirm aus
add(flaeche, K['prophet4'] + .3, rustle(1.0, 701), .4, .55)
for k, (st, d) in enumerate([(K['prophet4'] + .4, 1.4), (K['prophet4'] + 1.9, 2.0)]):
    add(flaeche, st, swell(d, 710 + k, 300, 2200), .16, .5)
add(fx, K['starke1'] - .4, click(720, 700, 5000, .012, 6), .14, .55)
add(fx, K['starke1'] - .38, thud(90, .2, 30), .05, .55)
# Das Spiegelbild zerbricht innerlich: vier Blitze
for i, k in enumerate(['luegen', 'verrat', 'gebrochene', 'boese']):
    add(fx, K[k] - .05, glass_crack(800 + i, .55), .7, .5 + (.08 if i % 2 else -.08))
add(flaeche, K['rez_a'] - .4, swell(2.4, 820, 200, 3000), .18)
# Bittgebet: Tür öffnet sich, er kniet, das Gold füllt die Risse, der Spiegel wird blank
add(fx, K['tuer'] - .12, click(901, 800, 5000, .015, 5), .16, .2)
add(flaeche, K['tuer'] - .05, swell(1.7, 902, 80, 900), .24, .25)
add(flaeche, K['prophet6'] - .25, rustle(1.3, 903), .4, .45)
add(fx, K['prophet6'] + .75, thud(70, .3, 22), .14, .45)
add(fx, K['punkt'] + .4, thud(50, .5, 9), .12, .55)
add(flaeche, K['vergebung'] - .1, swell(2.4, 905, 200, 3200), .24, .6)
add(fx, K['poliert'] + .1, shimmer(1.7, 906), .25, .6)
# Schluss: die Medaillons leuchten im Spiegel auf
for i, k in enumerate(['sei', 'bund2', 'versprechen2', 'edel']):
    add(flaeche, K[k] - .1, puff(.4, 950 + i, 700, 5000), .14, .3 + i * .13)

# Abspann: das Logo „Riya Rast“ erscheint (weiches Aufatmen, ein heller Hauch, wenn das Licht aufgeht)
L0 = K['ende'] + .8
add(flaeche, L0 + .15, swell(2.4, 990, 120, 2200), .22)
add(fx, L0 + 1.1, puff(.7, 991, 1500, 9000), .05, .5)

# --------------------------------------------------------------------------- Ausgabe
fade = (np.clip(t / .8, 0, 1) * np.clip((DUR - t) / 1.6, 0, 1)).astype(np.float32)
flaeche *= fade[:, None]
fx *= fade[:, None]
peak = max(np.abs(flaeche).max(), np.abs(fx).max())
scale = .89 / peak


def write(path, x):
    pcm = (np.clip(x * scale, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


out1 = sys.argv[1] if len(sys.argv) > 1 else 'vm_flaeche.wav'
out2 = sys.argv[2] if len(sys.argv) > 2 else 'vm_effekte.wav'
write(out1, flaeche)
write(out2, fx)
print(f'geschrieben: {out1}, {out2}  ({DUR:.1f} s, {len(SCENES)} Szenen)')
