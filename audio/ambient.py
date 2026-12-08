#!/usr/bin/env python3
"""Geräuschkulisse ohne Musikinstrumente: Wind, Glut-Knistern, Regen, Stadt, Übergänge, Vögel.
Synthetisch erzeugt (nur numpy), synchron zur Szenen-Zeitleiste (siehe src/scenes.js).
Aufruf: python3 audio/ambient.py build/ambient.wav
"""
import sys
import wave
import numpy as np

SR = 44100
# Zeitpunkte unten sind in der ursprünglichen Szenenzeit (Take 1) notiert und werden
# über diese Ankerpunkte auf die Zeitleiste der Stimme v3 (Adam, Take 1) abgebildet (wie src/timeline.js).
ANCHORS = [(0, 0), (0.08, 0.13), (2.0, 4.08), (6.2, 9.0), (6.38, 9.187), (12.04, 16.267), (13.35, 17.75),
           (13.57, 17.893), (15.97, 20.16), (18.88, 23.52), (23.04, 27.5), (23.15, 28.1), (24.48, 29.36),
           (26.35, 30.96), (28.75, 33.2), (30.55, 34.88), (31.85, 36.08), (33.8, 37.9), (34.0, 38.0),
           (35.92, 39.88), (38.24, 42.4), (40.55, 45.0), (40.78, 45.2), (42.8, 47.2), (45.44, 49.84),
           (48.2, 52.62), (48.3, 52.72), (50.8, 55.36), (53.0, 57.34), (55.6, 59.92), (59.0, 64.16),
           (64.12, 69.84), (66.8, 80.5), (68.9, 82.64), (71.27, 84.933), (75.7, 89.06), (76.72, 91.38),
           (77.82, 92.453), (79.08, 93.733), (82.96, 97.84), (88.8, 104.12), (89.6, 106.2), (92.5, 121.05),
           (94.96, 126.64), (96.88, 128.8), (99.28, 131.28), (102.7, 135.07), (105.23, 137.68), (106.96, 139.9),
           (108.9, 145.12), (111.8, 162.27), (117.18, 167.92), (121.68, 172.08), (126.3, 177.05), (133.0, 183.75)]
_AO, _AN = map(np.array, zip(*ANCHORS))


def T(x):
    """Szenenzeit (Take 1) → Zeit in der neuen Fassung."""
    return np.interp(x, _AO, _AN)


DUR = float(_AN[-1])
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(2260)


def env(points):
    """Hüllkurve aus (zeit, wert)-Punkten."""
    xs, ys = zip(*points)
    return np.interp(t, T(np.array(xs, float)), ys).astype(np.float32)


def shaped_noise(fn, n=N, seed=None):
    """Rauschen mit spektraler Formung fn(freq)->gain (FFT, ohne scipy)."""
    r = np.random.default_rng(seed) if seed is not None else rng
    x = r.standard_normal(n).astype(np.float32)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X *= fn(f)
    y = np.fft.irfft(X, n).astype(np.float32)
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-9)


def band(lo, hi, slope=2.0):
    def g(f):
        f = np.maximum(f, 1.0)
        return 1 / (1 + (lo / f) ** (2 * slope)) ** .5 / (1 + (f / hi) ** (2 * slope)) ** .5
    return g


def stereo(fn, seed):
    return np.stack([shaped_noise(fn, seed=seed), shaped_noise(fn, seed=seed + 1)], 1)


def add_at(buf, start, sig, gain=1.0):
    i = int(T(start) * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    if sig.ndim == 1:
        buf[i:j] += (sig[:j - i] * gain)[:, None]
    else:
        buf[i:j] += sig[:j - i] * gain


mix = np.zeros((N, 2), np.float32)

# --- Wind (durchgehend, stärker auf Hügel und Berg) ---------------------------
wind = stereo(lambda f: band(60, 900, 1.5)(f) / np.maximum(f, 20) ** .5, 11)
gust = (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t) * np.sin(2 * np.pi * 0.047 * t + 1)).astype(np.float32)
w_env = env([(0, .05), (6, .06), (13.3, .1), (14, .22), (23, .2), (23.4, .06), (53, .05), (66.8, .06), (67, .16),
             (71.5, .12), (75.7, .14), (76, .3), (82, .26), (88.8, .18), (102.7, .1), (111.8, .07), (126.3, .05), (133, 0)])
mix += wind * (w_env * gust)[:, None] * .5

# --- Stadt-Brummen (ferne Stadt / Straße) ------------------------------------
hum = stereo(band(35, 260, 2), 21)
h_env = env([(0, 0), (13.3, 0), (14.5, .09), (23.1, .1), (23.4, .16), (26.3, .14), (26.6, .03), (33.8, .03), (34.1, .12),
             (40.5, .1), (48.2, .06), (53, .08), (66.6, .07), (67, 0), (133, 0)])
mix += hum * h_env[:, None] * .5

# --- Regen (Fremder) ----------------------------------------------------------
rain = stereo(band(1800, 9000, 1.5), 31)
r_env = env([(0, 0), (52.7, 0), (53.4, .28), (63.4, .26), (66.0, .12), (67.2, 0), (133, 0)])
mix += rain * r_env[:, None] * .5
# Tropfen
for k in range(260):
    st = 53.0 + rng.random() * 13.6
    ln = int(.03 * SR)
    drop = (rng.standard_normal(ln) * np.exp(-np.linspace(0, 9, ln))).astype(np.float32)
    pan = rng.random()
    add_at(mix, st, np.stack([drop * (1 - pan), drop * pan], 1), .05 * float(np.interp(st, [53, 64, 66.5], [1, 1, .3])))

# --- Knistern der Glut ----------------------------------------------------------
def crackle(rate, length):
    n = int(length * SR)
    out = np.zeros(n, np.float32)
    count = int(rate * length)
    pos = rng.integers(0, n - 2000, count)
    for p in pos:
        ln = int(rng.uniform(.002, .012) * SR)
        burst = rng.standard_normal(ln).astype(np.float32) * np.exp(-np.linspace(0, 6, ln)).astype(np.float32)
        out[p:p + ln] += burst * rng.uniform(.2, 1.0) ** 2
    return out

cr = crackle(38, DUR)
cr = np.fft.irfft(np.fft.rfft(cr) * band(900, 7000, 1)(np.fft.rfftfreq(N, 1 / SR)), N).astype(np.float32)
cr /= (np.abs(cr).max() + 1e-9)
c_env = env([(0, 0), (.5, .2), (3.0, .35), (4.9, .4), (5.1, .6), (6.2, .5), (13.0, .62), (13.6, .2), (23, .16), (23.2, .1), (53, .1), (66.6, .14),
             (66.9, .7), (71.3, .75), (72.6, .3), (75.7, .14), (88.8, .1), (102.7, .14), (107.5, .05), (111.5, .03), (112.0, 0), (126.3, 0),
             (126.8, .3), (131, .25), (133, 0)])
mix += np.stack([cr, np.roll(cr, 37)], 1) * c_env[:, None] * .55
# Glutrauschen (sanftes Brennen)
burn = stereo(band(200, 2500, 1), 41)
mix += burn * (c_env * .25)[:, None] * .35

# --- Die Hand greift fester zu, die Glut flammt auf (4.95 s) ---------------------------
ln = int(1.8 * SR)
tt = np.arange(ln) / SR
flare = shaped_noise(band(150, 2500, 1), n=ln, seed=5) * np.sin(np.pi * np.clip(tt / 1.8, 0, 1)) ** 2
add_at(mix, 4.85, np.stack([flare, np.roll(flare, 220)], 1), .16)
sizzle = (shaped_noise(band(2500, 10000), n=ln, seed=6) * np.exp(-tt * 2.6)).astype(np.float32)
add_at(mix, 4.95, np.stack([sizzle, sizzle], 1), .08)

# --- Übergänge (Whoosh) -------------------------------------------------------------
cuts = [6.2, 13.35, 23.15, 26.35, 33.8, 40.55, 48.2, 53.0, 66.8, 75.7, 88.8, 102.7, 111.8, 126.3]
ln = int(1.4 * SR)
tt = np.arange(ln) / SR
bell = np.exp(-((tt - .75) / .28) ** 2).astype(np.float32)
for i, c in enumerate(cuts):
    n1 = shaped_noise(band(250, 3000, 1), n=ln, seed=100 + i)
    n2 = shaped_noise(band(250, 3000, 1), n=ln, seed=200 + i)
    add_at(mix, c - .75, np.stack([n1 * bell, n2 * bell], 1), .09)

# --- Prüfung (neue Zeit 31 – 37.9): Uhr tickt, Stift kratzt ----------------------------
def add_new(buf, start, sig, gain=1.0):
    i = int(start * SR)
    j = min(len(buf), i + len(sig))
    if sig.ndim == 1:
        buf[i:j] += (sig[:j - i] * gain)[:, None]
    else:
        buf[i:j] += sig[:j - i] * gain

for sec in range(31, 38):
    ln = int(.012 * SR)
    tick = (rng.standard_normal(ln) * np.exp(-np.linspace(0, 8, ln))).astype(np.float32)
    tick = np.fft.irfft(np.fft.rfft(tick) * band(2500, 9000)(np.fft.rfftfreq(ln, 1 / SR)), ln).astype(np.float32)
    add_new(mix, float(sec), tick, .5)
for a0, a1 in ((31.2, 33.2), (34.7, 37.6)):
    ln = int((a1 - a0) * SR)
    tt = np.arange(ln) / SR
    scratch = shaped_noise(band(2000, 7000, 1), n=ln, seed=int(a0 * 10))
    am = (0.5 + 0.5 * np.sin(2 * np.pi * 1.45 * tt * 2)) ** 3 * np.clip(tt / .2, 0, 1) * np.clip((len(tt) / SR - tt) / .2, 0, 1)
    add_new(mix, a0, (scratch * am).astype(np.float32), .05)

# --- Herzschlag beim Brennen (66.8 – 71.3) -----------------------------------------
for k in range(6):
    st = 66.9 + k * .82
    for d, a in ((0, 1), (.2, .7)):
        ln = int(.25 * SR)
        tt = np.arange(ln) / SR
        hb = (np.sin(2 * np.pi * 52 * tt) * np.exp(-tt * 18)).astype(np.float32)
        add_at(mix, st + d, hb, .3 * a)
# Hand schließt sich (71.3) – warmes Aufatmen
ln = int(2.0 * SR)
tt = np.arange(ln) / SR
swell = shaped_noise(band(120, 1200, 1), n=ln, seed=77) * np.sin(np.pi * np.clip(tt / 2.0, 0, 1)) ** 2
add_at(mix, 71.2, np.stack([swell, np.roll(swell, 300)], 1), .12)

# --- Schritte beim Sturz (79.6) -------------------------------------------------------
ln = int(.4 * SR)
tt = np.arange(ln) / SR
fallthud = (np.sin(2 * np.pi * 60 * tt) * np.exp(-tt * 12)).astype(np.float32)
add_at(mix, 79.62, fallthud, .35)
grit = shaped_noise(band(600, 5000), n=ln, seed=9) * np.exp(-tt * 9)
add_at(mix, 79.62, np.stack([grit, grit], 1), .06)

# --- Vögel (Gipfel ab 97 s, Dua-Szene) ----------------------------------------------
def chirp(f0, f1, dur):
    ln = int(dur * SR)
    tt = np.arange(ln) / SR
    f = np.linspace(f0, f1, ln)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.sin(np.pi * tt / dur) ** 2).astype(np.float32)

for k in range(42):
    st = (97 + rng.random() * 5) if k < 8 else (112 + rng.random() * 14)
    base = rng.uniform(2600, 4200)
    pan = rng.random()
    for j in range(rng.integers(2, 5)):
        c = chirp(base * rng.uniform(.9, 1.1), base * rng.uniform(1.15, 1.4), rng.uniform(.05, .11))
        add_at(mix, st + j * .13, np.stack([c * (1 - pan), c * pan], 1), .022)

# Morgenstimmung: sanftes Luftrauschen
air = stereo(band(400, 6000, 1), 51)
a_env = env([(0, 0), (88.8, 0), (90, .05), (102.7, .06), (111.8, .07), (126, .06), (128, .02), (133, 0)])
mix += air * a_env[:, None] * .35

# --- Ein-/Ausblenden, Normalisieren ---------------------------------------------------------
fade = np.clip(t / .8, 0, 1) * np.clip((DUR - t) / 1.5, 0, 1)
mix *= fade[:, None].astype(np.float32)
peak = np.abs(mix).max()
mix = mix / peak * 0.5          # Spitzen bei -6 dBFS; Pegel wird beim Mischen mit der Stimme gesetzt
out = sys.argv[1] if len(sys.argv) > 1 else 'ambient.wav'
pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('geschrieben:', out, f'{DUR:.1f}s')
