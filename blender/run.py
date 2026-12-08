# -*- coding: utf-8 -*-
"""Einstellung bauen und rendern.

xvfb-run -a blender -b -P blender/run.py -- <name> [--stills 1.0,2.5] [--pct 100] [--samples 8] [--range a b]
Ausgabe: build/shots/<name>/f_####.jpg  ·  Tracks: remotion/public/tracks/<name>.json
"""
import sys
import os
import json
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import lib
from lib import reset, setup_render, F, project, CAMTRACK
import shots

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
argv = sys.argv[sys.argv.index('--') + 1:]
name = argv[0]
opt = {}
i = 1
while i < len(argv):
    if argv[i] == '--range':
        opt['range'] = (float(argv[i + 1]), float(argv[i + 2]))
        i += 3
    else:
        opt[argv[i][2:]] = argv[i + 1]
        i += 2
pct = int(opt.get('pct', 100))
samples = int(opt.get('samples', 8))
a, b = shots.window(name)
out_dir = opt.get('out', os.path.join(ROOT, 'build', 'shots', name))
os.makedirs(out_dir, exist_ok=True)
reset()
lib._MATS.clear()
sc = setup_render(F(a), F(b), out_dir, samples=samples, pct=pct)
t0 = time.time()
cam, tracks = shots.SHOTS[name](a, b)
print('BUILD', name, round(time.time() - t0, 1), 's')
# 2D-Tracks für Remotion
if tracks and 'stills' not in opt:
    data = {'f0': int(F(a)), 'f1': int(F(b)), 'pts': {}}
    for k, fn in tracks.items():
        arr = []
        for f in range(int(F(a)), int(F(b)) + 1):
            if f in CAMTRACK:
                arr.append(project(cam, f, fn(f / lib.FPS)))
        data['pts'][k] = arr
    td = os.path.join(ROOT, 'remotion', 'public', 'tracks')
    os.makedirs(td, exist_ok=True)
    with open(os.path.join(td, name + '.json'), 'w') as fh:
        json.dump(data, fh)
if 'stills' in opt:
    for t in [float(x) for x in opt['stills'].split(',')]:
        sc.frame_set(int(round(F(t))))
        sc.render.filepath = os.path.join(out_dir, f'still_{name}_{t:07.2f}.jpg')
        t1 = time.time()
        bpy.ops.render.render(write_still=True)
        print('STILL', name, t, round(time.time() - t1, 1), 's')
else:
    if 'range' in opt:
        sc.frame_start, sc.frame_end = int(F(opt['range'][0])), int(F(opt['range'][1]))
    t1 = time.time()
    bpy.ops.render.render(animation=True)
    n = sc.frame_end - sc.frame_start + 1
    print('ANIM', name, n, 'Bilder', round(time.time() - t1, 1), 's', round((time.time() - t1) / n, 2), 's/Bild')
