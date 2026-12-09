#!/usr/bin/env python3
"""Mischt Sprecherspur, Geräuschfläche und Effekte für „Zwei Männer“ und legt den Ton unter das Video.

Aufruf:
  python3 zwei_maenner/mische.py <video_ohne_ton.mp4> <stimme.wav> <flaeche.wav> <effekte.wav> <ausgabe.mp4>
"""
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 48000
FLAECHE_LUFS = -27.0
EFFEKTE_PLUS_DB = 9.0
DUCK_DB = -9.0
DUCK_FX_DB = -3.0


def lies(pfad):
    with wave.open(str(pfad)) as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2, (pfad, w.getframerate(), w.getsampwidth())
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
        x = x.reshape(-1, w.getnchannels())
    return x if x.shape[1] == 2 else np.repeat(x, 2, 1)


def schreibe(pfad, x):
    with wave.open(str(pfad), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())


def lufs(pfad):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(pfad), '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])


def huelle(stimme):
    hop = SR // 100
    m = stimme[:, 0]
    n = len(m) // hop
    rms = np.sqrt(np.mean(m[:n * hop].reshape(n, hop) ** 2, 1) + 1e-12)
    db = 20 * np.log10(rms)
    aktiv = np.clip((db + 50) / 14, 0, 1)
    e = np.zeros(n, np.float32)
    an, ab = 1 - np.exp(-1 / 4), 1 - np.exp(-1 / 50)
    v = 0.0
    for i in range(n):
        k = an if aktiv[i] > v else ab
        v += k * (aktiv[i] - v)
        e[i] = v
    return np.interp(np.arange(len(m)) / hop, np.arange(n), e).astype(np.float32)


def main():
    video, stimme_p, flaeche_p, effekte_p, aus = sys.argv[1:6]
    stimme, flaeche, effekte = lies(stimme_p), lies(flaeche_p), lies(effekte_p)
    n = max(len(flaeche), len(stimme))
    pad = lambda x: np.pad(x, ((0, n - len(x)), (0, 0)))
    stimme, flaeche, effekte = pad(stimme), pad(flaeche), pad(effekte)

    g = 10 ** ((FLAECHE_LUFS - lufs(flaeche_p)) / 20)
    e = huelle(stimme)[:, None]
    fx = np.tanh(effekte * g * 10 ** (EFFEKTE_PLUS_DB / 20) / .5) * .5
    mix = stimme + flaeche * g * 10 ** (DUCK_DB * e / 20) + fx * 10 ** (DUCK_FX_DB * e / 20)

    with tempfile.TemporaryDirectory() as tmp:
        roh = Path(tmp) / 'roh.wav'
        schreibe(roh, mix / max(1.0, float(np.abs(mix).max()) / .97))
        mess = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(roh), '-af',
                               'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'],
                              capture_output=True, text=True).stderr
        j = json.loads(mess[mess.rindex('{'):mess.rindex('}') + 1])
        af = (f'loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={j["input_i"]}:measured_TP={j["input_tp"]}:'
              f'measured_LRA={j["input_lra"]}:measured_thresh={j["input_thresh"]}:offset={j["target_offset"]}:linear=true,'
              f'aresample={SR},alimiter=limit=0.79:attack=3:release=60:level=false')
        subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', video, '-i', str(roh), '-filter_complex',
                        f'[1:a]{af}[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
                        '-movflags', '+faststart', '-shortest', aus], check=True)
    print(f'fertig: {aus}  (Fläche {20 * np.log10(g):+.1f} dB, Mischung vorher {j["input_i"]} LUFS)')


if __name__ == '__main__':
    main()
