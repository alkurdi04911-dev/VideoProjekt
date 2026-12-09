#!/usr/bin/env python3
"""Geräuschkulisse „Zwei Männer“: nur natürliche Geräusche & Effekte, OHNE Musikinstrumente.

Zeitpunkte kommen aus web/zeiten.js (K, ZM_DURATION), Szenenwechsel aus web/timeline.js.
Aufruf: python3 zwei_maenner/ambient.py <flaeche.wav> <effekte.wav>
  flaeche.wav: Raumklang, Stadt, Wind, Regen, Morgen-Vögel (wird unter der Stimme abgesenkt)
  effekte.wav: Wecker-Piepen, Schritte, Papier/Kündigung, Krankenhaus-EKG-Piepton, Übergänge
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
DUR = float(re.search(r'const ZM_DURATION = ([\d.]+);', _z).group(1))
K = json.loads(re.search(r'const K = (\{.*?\});', _z, re.S).group(1))
_tl = open(os.path.join(HERE, 'web', 'timeline.js'), encoding='utf-8').read()
_SZ = re.findall(r"\[(sc\w+),\s*(?:cut\('(\w+)'\)|ZM_DURATION)\]", _tl)


def cut(k):
    return (K[k + '_p'] + K[k]) / 2


SCENES = []
_a = 0.0
for _name, _key in _SZ:
    _b = cut(_key) if _key else DUR
    SCENES.append((_name, _a, _b))
    _a = _b
BOUNDS = {n: (a, b) for n, a, b in SCENES}
assert len(SCENES) == 14 and SCENES[-1][0] == 'scOutro', SCENES

N = int(SR * DUR) + 1
t = np.arange(N) / SR
rng = np.random.default_rng(2999)
X = .35


def band(lo, hi, slope=2.0):
    def g(f):
        f = np.maximum(f, 1.0)
        return 1 / (1 + (lo / f) ** (2 * slope)) ** .5 / (1 + (f / hi) ** (2 * slope)) ** .5
    return g


def fast_len(n):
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


def noise(fn, n, seed):
    m = fast_len(n)
    x = np.random.default_rng(seed).standard_normal(m).astype(np.float32)
    y = np.fft.irfft(np.fft.rfft(x) * fn(np.fft.rfftfreq(m, 1 / SR)), m)[:n].astype(np.float32)
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-9)


def stereo(fn, n, seed):
    return np.stack([noise(fn, n, seed), noise(fn, n, seed + 1)], 1)


def win(a, b, r=X):
    return (np.clip((t - a) / r, 0, 1) * np.clip((b - t) / r, 0, 1)).astype(np.float32)


def add(buf, start, sig, gain=1.0, pan=.5):
    i = int(round(start * SR))
    if i < 0 or i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    s = sig[:j - i]
    if s.ndim == 1:
        buf[i:j, 0] += s * (gain * (1 - pan) * 1.414)
        buf[i:j, 1] += s * (gain * pan * 1.414)
    else:
        buf[i:j] += s * gain


flaeche = np.zeros((N, 2), np.float32)
effekte = np.zeros((N, 2), np.float32)

# --- 1. Sanfter Wind / Luft (Intro, Hügel, Vergleich, Morgenlicht, Duʿāʾ) ---
wind = stereo(lambda f: band(70, 820, 1.5)(f) / np.maximum(f, 25) ** .5, N, 11)
gust = (.75 + .25 * np.sin(2 * np.pi * .09 * t) * np.sin(2 * np.pi * .043 * t + .7)).astype(np.float32)
w_env = (
    .06 * win(*BOUNDS['scIntro'])
    + .16 * win(*BOUNDS['scHadith1'])
    + .12 * win(*BOUNDS['scJob'])
    + .10 * win(*BOUNDS['scSabrPrayer'])
    + .08 * win(*BOUNDS['scContrast'])
    + .12 * win(*BOUNDS['scShukr'])
    + .08 * win(*BOUNDS['scDua'])
    + .04 * win(*BOUNDS['scOutro'])
)
flaeche += wind * (w_env * gust)[:, None] * .55

# --- 2. Fernes Stadt-Brummen (Intro, Job, Mann 2, Warnung, Enge) ---
city = stereo(band(38, 240, 2.0), N, 21)
c_env = (
    .08 * win(*BOUNDS['scIntro'])
    + .12 * win(*BOUNDS['scJob'])
    + .14 * win(*BOUNDS['scMan2Life'])
    + .12 * win(*BOUNDS['scNoPrayer'])
    + .09 * win(*BOUNDS['scNarrow'])
    + .07 * win(*BOUNDS['scContrast'])
)
flaeche += city * c_env[:, None] * .48

# --- 3. Regen (Kündigung, Sturm vor Bogenfenster, verregnete Enge) ---
rain_sig = stereo(band(1600, 8800, 1.5), N, 31)
r_env = (
    .26 * win(*BOUNDS['scJob'])
    + .15 * win(*BOUNDS['scSabrPrayer'])
    + .18 * win(*BOUNDS['scNarrow'])
)
flaeche += rain_sig * r_env[:, None] * .5

# --- 4. Ruhiger Raumklang (Morgen, Ehe, Krankenhaus) ---
room_sig = stereo(band(90, 420, 1.8), N, 41)
rm_env = (
    .07 * win(*BOUNDS['scFajr'])
    + .09 * win(*BOUNDS['scMarriage'])
    + .11 * win(*BOUNDS['scIllness'])
)
flaeche += room_sig * rm_env[:, None] * .42

# --- 5. Morgenvögel (Sure Ibrāhīm & Duʿāʾ am Morgen, rein synthetische Zwitscher-Chirps) ---
for sc_name, count in [('scShukr', 14), ('scDua', 16)]:
    a, b = BOUNDS[sc_name]
    for k in range(count):
        st = a + .8 + rng.random() * max(.5, b - a - 1.6)
        dur = rng.uniform(.07, .16)
        nn = int(dur * SR)
        tt = np.linspace(0, dur, nn, dtype=np.float32)
        f0 = rng.uniform(2800, 4600)
        f1 = f0 + rng.uniform(-700, 900)
        ph = 2 * np.pi * (f0 * tt + .5 * (f1 - f0) * tt ** 2 / dur)
        chirp = np.sin(ph) * np.maximum(0.0, np.sin(np.pi * tt / dur)) ** 1.6
        add(flaeche, st, chirp.astype(np.float32), .035, float(rng.uniform(.15, .85)))

# --- 6. Effekte: Wecker-Piepton (Fajr, Mann 2 drückt weg) ---
for k in range(4):
    st = K['andere_morgen'] - .3 + k * .42
    nn = int(.09 * SR)
    tt = np.linspace(0, .09, nn, dtype=np.float32)
    beep = (np.sin(2 * np.pi * 1950 * tt) * np.maximum(0.0, np.sin(np.pi * tt / .09))).astype(np.float32)
    add(effekte, st, beep, .10, .75)

# --- 7. Effekte: Krankenhaus-EKG-Pieptöne (72 BPM = alle 0,833 s, sehr dezent) ---
ill_a, ill_b = BOUNDS['scIllness']
ts = ill_a + .6
while ts < ill_b - .6:
    nn = int(.055 * SR)
    tt = np.linspace(0, .055, nn, dtype=np.float32)
    pip = (np.sin(2 * np.pi * 1046 * tt) * np.exp(-tt * 38) * np.minimum(1, tt / .004)).astype(np.float32)
    add(effekte, ts, pip, .045, .72)
    ts += 60.0 / 72.0

# --- 8. Effekte: Sanfte Schritte im Regen (Kündigung) ---
job_a, _ = BOUNDS['scJob']
for k in range(6):
    st = job_a + .4 + k * .58
    nn = int(.08 * SR)
    step = (noise(band(120, 1400, 1.5), nn, 200 + k) * np.exp(-np.linspace(0, 7, nn))).astype(np.float32)
    add(effekte, st, step, .09, .45 + (k % 2) * .1)

# --- 9. Effekte: Papier-Rascheln (Kündigungsschreiben & Brief) ---
for idx, st in enumerate([K['kuendigung'] + .3, K['tassen'] + .2]):
    nn = int(.22 * SR)
    env_p = np.maximum(0.0, np.sin(np.linspace(0, np.pi, nn, dtype=np.float32))) ** 1.4
    rustle = noise(band(1800, 7200, 1.5), nn, 310 + idx) * env_p
    add(effekte, st, rustle, .06, .52)

# --- 10. Effekte: Weiche Luft-Übergänge an den Szenenwechseln ---
for idx, (_, a, _) in enumerate(SCENES[1:]):
    nn = int(.65 * SR)
    env_w = np.sin(np.linspace(0, np.pi, nn, dtype=np.float32)) ** 2
    whoosh = stereo(band(90, 520, 1.8), nn, 400 + idx * 2) * env_w[:, None]
    add(effekte, max(0.0, a - .32), whoosh, .045)

# Gemeinsamer Pegel für Fläche & Effekte
peak = max(float(np.abs(flaeche).max()), float(np.abs(effekte).max()), 1e-6)
scale = .85 / peak
flaeche *= scale
effekte *= scale


def write_wav(path, x):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


if __name__ == '__main__':
    out_fl = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'build', 'zm_flaeche.wav')
    out_fx = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'build', 'zm_effekte.wav')
    write_wav(out_fl, flaeche)
    write_wav(out_fx, effekte)
    print(f'fertig: {out_fl}, {out_fx} ({DUR:.1f} s)')
