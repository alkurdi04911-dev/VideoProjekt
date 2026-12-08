# -*- coding: utf-8 -*-
"""Die 15 Einstellungen der 3D-Fassung. Zeiten = Stimme v2 (Take A).

Jede Funktion baut die Szene für ihr Zeitfenster und gibt (cam, tracks) zurück;
tracks = {name: fn(t) → Weltpunkt}, wird für 2D-Overlays in Remotion projiziert.
"""
import math
import random
from mathutils import Vector, Matrix
from lib import *

B = [0, 8.0, 15.35, 25.1, 27.8, 34.95, 41.55, 48.85, 53.35, 73.95, 82.45, 97.55, 112.5, 121.4, 136.0, 142.7]
NAMES = ['intro', 'hand', 'hill', 'crowd', 'phone', 'friends', 'money', 'prayer', 'stranger', 'burn', 'climb',
         'summit', 'light', 'dua', 'outro']
PAD = .3


def window(name):
    i = NAMES.index(name)
    return max(0.0, B[i] - PAD), min(B[-1], B[i + 1] + PAD)


# ------------------------------------------------------------------ Hilfen
def follow(ob, f0, f1, pos_fn, rot=None):
    frames = list(range(int(f0), int(f1) + 1))
    mats = []
    for f in frames:
        M = T(*pos_fn(f / FPS))
        if rot:
            M = M @ rot(f / FPS)
        mats.append(M)
    bake(ob, frames, mats)


def bro_ember(fig, f0, f1, side='R', r=.045, power=lambda t: 1.0, energy=10.0, sparks_n=60, lift=None, coll=None):
    """Glut folgt der Handfläche der Figur (nach fig.animate)."""
    em, lt, m = ember('ember', r=r, energy=energy, coll=coll)
    tr = {f: d for f, d in fig.track}

    def pos(t):
        f = int(round(t * FPS))
        f = min(max(f, min(tr)), max(tr))
        if f not in tr:
            f = f - 1 if (f - 1) in tr else f + 1
        p = tr[f]['palm' + side] + Vector((0, 0, r * .55))
        if lift:
            p = lift(t, p)
        return p
    follow(em, f0, f1, pos)
    ember_flicker(em, lt, m, f0, f1, power, base_energy=energy)
    if sparks_n:
        sparks('sp', em, int(f0) - 30, int(f1), count=sparks_n, life=28, size=.0035, vel=(0, 0, .25), grav=-.12)
    return em, pos


def night_ground(col='#1B1E33', rough=.85, size=400):
    return plane('ground', size, size, m=mat('ground' + col, col, rough=rough))


# ================================================================== 1 INTRO
def s_intro(a, b):
    sky('#05061A', '#141238', '#3B2552', '#07070F', stars=1.0, hor_h=-.05)
    mt = mat('mt_far', '#0E0D24', rough=1)
    add_fog(mt, '#2A1D46', 30, 160, .85)
    mountains(9, -60, 60, 90, 8, 22, seed=4, m=mt)
    city(-80, 80, 70, 95, seed=11, hmin=3, hmax=14, step=5, fog=('#2A1D46', 30, 120, .8), density=.25, z0=-6)
    moon = sphere('moon', 2.2, emission_mat('moon', '#FFF3D6', 3.0), loc=(-14, 70, 34))
    h = BigHand('H')
    land = 6.35
    rise = lambda t: prog(t, 2.6, 5.9, ease)

    def hand(t):
        z = lerp(-3.2, 0, rise(t))
        flinch = math.exp(-max(0, t - land) * 3.5) * (t > land)
        base = T(0, 0, z - .08 * flinch) @ R(58 - 6 * flinch, 0, 0)
        curl = .12 + .22 * flinch
        return base, curl, 1.0, curl
    h.animate(hand, F(a), F(b))
    em, lt, m = ember('ember', r=.17, energy=16)
    land_p = lambda: hand(land)[0] @ Vector((.02, .05, .2))
    start = Vector((1.6, 9.0, 13.0))

    def epos(t):
        k = prog(t, .6, land, lambda x: x * x * (1.25 - .25 * x))
        if t >= land:
            return hand(t)[0] @ Vector((.02, .05, .2))
        p = start.lerp(hand(t)[0] @ Vector((.02, .05, .2)), k)
        p.x += math.sin(k * math.pi) * .8
        return p
    follow(em, F(a), F(b), epos, rot=lambda t: R(t * 40, t * 25, 0))
    pw = lambda t: (.55 + .45 * prog(t, .6, 2.0)) * (1 + 1.4 * math.exp(-max(0, t - land) * 2.2) * (t > land))
    ember_flicker(em, lt, m, F(a), F(b), pw, base_energy=16)
    sparks('trail', em, int(F(a)), int(F(land)), count=320, life=26, size=.02, vel=(0, 0, .3), grav=0, rnd=.4)
    sparks('burst', em, int(F(land)), int(F(land + .25)), count=90, life=40, size=.012, vel=(0, 0, 2.2), grav=-.4, rnd=1.2)
    point_light((-3, -3, 4), 40, (.5, .6, 1), 2)

    def cam_fn(t):
        k = prog(t, .2, land + .3, ease)
        tgt = Vector((.9, 6.5, 10.5)).lerp(Vector((0, .1, .9)), k)
        tgt = tgt.lerp(epos(t), .35 * (1 - k))
        pos = Vector((0, -3.4, 1.0)).lerp(Vector((0, -3.3, 1.35)), k)
        return pos, tgt
    cam = camera((0, -3.4, 1.0), (0, 0, 0), lens=32, dof=(3.5, 4.0))
    cam_path(cam, F(a), F(b), cam_fn, focus_fn=lambda t: (cam_fn(t)[0] - epos(t)).length)
    return cam, {'ember': epos}


# ================================================================== 2 HAND
def s_hand(a, b):
    sky('#070716', '#120F2C', '#2B1B3E', '#07070F', stars=.5)
    h = BigHand('H')

    def hand(t):
        tr = .012 * noise1(t * 6, 1)
        base = T(tr, 0, .01 * noise1(t * 5, 2)) @ R(58 + 1.5 * noise1(t * 3, 4), 0, 0)
        c = .14 + .05 * prog(t, 9.0, 14.0)
        return base, c, 1.0, c
    h.animate(hand, F(a), F(b))
    em, lt, m = ember('ember', r=.17, energy=16)
    epos = lambda t: hand(t)[0] @ Vector((.02, .05, .2))
    follow(em, F(a), F(b), epos, rot=lambda t: R(0, 0, t * 4))
    ember_flicker(em, lt, m, F(a), F(b), lambda t: 1.05 + .1 * math.sin(t * 2), base_energy=16)
    sparks('sp', em, int(F(a)) - 40, int(F(b)), count=160, life=40, size=.011, vel=(0, 0, 1.1), grav=-.2, rnd=.35)
    # Bokeh der Stadt
    cols = ['#FF9A3D', '#6C8CFF', '#FF5FA2', '#FFD27A', '#5FE0FF']
    for i in range(40):
        sphere(f'bok{i}', .06 + hash1(i, 7) * .05, emission_mat(f'bk{i % 5}', cols[i % 5], 6.0),
               loc=(-6 + hash1(i) * 12, 10 + hash1(i, 2) * 8, -3 + hash1(i, 3) * 6), segs=10, rings=6)
    point_light((-2, -2.5, 3), 35, (.5, .6, 1), 1.5)

    def cam_fn(t):
        k = prog(t, a, b, lambda x: x)
        ang = lerp(-8, 10, ease(k)) * D2R
        dist = lerp(3.3, 2.35, ease(k))
        c = Vector((0, .05, .3))
        pos = c + Vector((math.sin(ang) * dist, -math.cos(ang) * dist, lerp(1.0, .75, k)))
        return pos, c + Vector((0, 0, .42))
    cam = camera((0, -3, 1), (0, 0, 0), lens=40, dof=(3.0, 2.2))
    cam_path(cam, F(a), F(b), cam_fn, focus_fn=lambda t: (cam_fn(t)[0] - epos(t)).length)
    return cam, {'ember': epos}


# ================================================================== 3 HILL
def s_hill(a, b):
    sky('#060820', '#1A1B4A', '#5A3A6A', '#0A0A14', stars=1.0, hor_h=-.02)
    sphere('moon', 3.5, emission_mat('moon', '#FFF3D6', 2.5), loc=(-30, 160, 55))
    gm = mat('hill', '#1A1A30', rough=.95)

    def hill_h(x, y):
        return 2.2 * math.exp(-((x - 1.5) ** 2) / 30 - (y ** 2) / 18) - .02 * (x * x + y * y) ** .5 + .15 * noise1(x * .7, 1) * noise1(y * .7, 2)
    terrain('hill', (40, 30), (80, 60), hill_h, m=gm)
    fogc = ('#2B2150', 25, 140, .8)
    city(-90, 90, 40, 120, seed=5, hmin=4, hmax=26, step=6, fog=fogc, density=.3, z0=-9)
    vg = mat('valley', '#0D0D1E', rough=1)
    add_fog(vg, *fogc)
    plane('valley', 400, 300, loc=(0, 120, -9), m=vg)
    for i in range(6):  # Leuchtreklame-Glühen über der Stadt
        point_light((-40 + i * 16, 60, 2), 2500, [(1, .3, .7), (.3, .8, 1), (.7, .4, 1)][i % 3], 6)
    sun_light((60, 0, 200), .35, (.55, .6, 1.0), name='moonlight')
    bro = Figure('bro')
    top = Vector((1.5, 0, hill_h(1.5, 0)))

    def pose(t):
        br = math.sin(t * 1.6) * 1.2
        look = -prog(t, 18.0, 21.0) * 25
        return P(root=(top.x, top.y, top.z - .05), yaw=215 - look * .3, spine=(2 + br * .3, 0, 0), neck=(6, 0, look),
                 armR=ember_hold('R', .04), palmR=(0, 0, 1), armL=('fk', (4, 0, 8), -10))
    bro.animate(pose, F(a), F(b), 1)
    em, epos = bro_ember(bro, F(a), F(b), energy=12)
    point_light(top + Vector((0, -1.5, 2)), 6, (1, .6, .3), .5)

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        pos = top + Vector((lerp(-1.9, -1.2, k), lerp(-4.2, -3.1, k), lerp(.25, .55, k)))
        tgt = top + Vector((lerp(-.1, .1, k), 2.0, lerp(1.9, 1.8, k)))
        return pos, tgt
    cam = camera((0, -6, 2), top, lens=30)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'ember': epos}


# ================================================================== Passanten
STYLES = ['short', 'cap', 'long', 'short', 'cap']
SHIRTS = ['#4A5470', '#6A4E6E', '#3F6070', '#705A4A', '#55506E', '#2F4D5E', '#7A6A55']


def people(n, place, seed=1, phone=True, walk_speed=0.0, coll=None, screen='#7FB8FF'):
    """n Passanten; place(i) → (x, y, yaw, phase). Blicken auf leuchtende Handys."""
    rnd = random.Random(seed)
    out = []
    for i in range(n):
        f = Figure(f'p{seed}_{i}', style='casual', skin=SKIN_TONES[i % 5], shirt=SHIRTS[i % 7],
                   pants=['#24283A', '#2E2A26', '#1F2B33'][i % 3], kufi=False, beard=i % 3 == 0,
                   hairstyle=STYLES[i % 5], phone=phone, screen=screen, coll=coll)
        out.append((f, place(i), rnd.random()))
    return out


def phone_pose(t, i, walking=0.0, speed=5.5, ph0=0.0, extra=None):
    w = walk(t * speed + ph0, walking) if walking else {}
    d = P(neck=(28, 0, 0), spine=(6, 0, 0), armR=('ik', (-.06, -.3, .3), 'down'), palmR=(0, .55, .8),
          armL=('fk', (6, 0, 7), -12), phone='R')
    for k in ('legL', 'legR', 'hip', 'pelvis'):
        if k in w:
            d[k] = w[k]
    if extra:
        d.update(extra)
    return d


# ================================================================== 4 CROWD
def s_crowd(a, b):
    sky('#090B22', '#1A1C44', '#3C2A5A', '#0A0A14', stars=.3)
    night_ground('#1C1E30', .4)
    city(-40, 40, 14, 50, seed=21, hmin=8, hmax=30, step=5, fog=('#251E45', 15, 80, .7), density=.5)
    rnd = random.Random(4)
    ppl = people(15, lambda i: (rnd.uniform(-3.5, 3.5), rnd.uniform(-1, 9), rnd.uniform(-60, 60) + (180 if rnd.random() < .3 else 0)), seed=4)
    for f, (x, y, yaw), ph in ppl:
        if abs(x) < .8 and y < 3:
            x += 1.6 * (1 if x >= 0 else -1)
        f.animate(lambda t, x=x, y=y, yaw=yaw, ph=ph: phone_pose(t, 0, extra=dict(root=(x, y, 0), yaw=yaw, neck=(26 + 4 * math.sin(t + ph * 6), 0, 0))), F(a), F(b), 2)
    bro = Figure('bro')
    bro.animate(lambda t: P(root=(0, 2.2, 0), yaw=0, armR=ember_hold('R'), palmR=(0, 0, 1), neck=(4, 0, 0)), F(a), F(b), 2)
    em, epos = bro_ember(bro, F(a), F(b), energy=14)
    for i in range(5):
        point_light((-6 + i * 3, 6 + i, 4), 150, (.4, .55, 1), 2)

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        return Vector((.25, lerp(-4.2, -2.4, k), 1.55)), Vector((0, 2.2, 1.35))
    cam = camera((0, -4, 1.6), (0, 2, 1.3), lens=32, dof=(4.5, 2.8))
    cam_path(cam, F(a), F(b), cam_fn, focus_fn=lambda t: (cam_fn(t)[0] - Vector((0, 2.2, 1.3))).length)
    return cam, {'ember': epos}


# ================================================================== 5 PHONE
def s_phone(a, b):
    sky('#05061A', '#0E1030', '#1C1838', '#05050C', stars=.5)
    wall = mat('room_wall', '#262338', rough=.9)
    floor = mat('room_floor', '#2A2230', rough=.7)
    plane('floor', 12, 12, m=floor)
    # Rückwand mit Fenster (Öffnung durch vier Teile)
    for (x, z, w, h) in ((-3.8, 1.6, 4.4, 3.2), (3.8, 1.6, 4.4, 3.2), (0, .45, 3.2, .9), (0, 2.85, 3.2, .7)):
        plane(f'wall{x}{z}', w, h, loc=(x, 2.5, z), rot=(math.pi / 2, 0, 0), m=wall)
    plane('wallL', 6, 3.2, loc=(-3.2, -.5, 1.6), rot=(math.pi / 2, 0, math.pi / 2), m=wall)
    frame_m = mat('frame', '#14121E', rough=.6)
    box('wf1', (3.3, .12, .08), loc=(0, 2.5, .92), m=frame_m)
    box('wf2', (3.3, .12, .08), loc=(0, 2.5, 2.48), m=frame_m)
    box('wf3', (.08, .12, 1.6), loc=(0, 2.5, 1.7), m=frame_m)
    city(-40, 40, 12, 40, seed=31, hmin=4, hmax=26, step=4, fog=('#1E1A40', 12, 60, .7), density=.4)
    sphere('moon', .8, emission_mat('moon', '#FFF3D6', 3.0), loc=(-3, 30, 11))
    sun_light((70, 0, 160), .5, (.5, .6, 1.0), name='moonlight')
    desk_m = mat('desk', '#3A2E2A', rough=.5)
    box('desk', (.8, 1.4, .06), loc=(1.15, .3, .76), m=desk_m)
    for dy in (-.35, .95):
        box(f'dl{dy}', (.7, .05, .76), loc=(1.15, dy, .38), m=desk_m)
    cyl('lampbase', .06, .02, loc=(1.3, .85, .79), m=desk_m)
    cyl('lamppole', .01, .35, loc=(1.3, .85, .79), m=desk_m)
    # Handy auf dem Tisch
    ph = box('phone', (.075, .15, .012), m=mat('phonebody', '#0F0F14', rough=.3))
    scr = plane('scr', .068, .14, loc=(0, 0, .0065), m=emission_mat('screen', '#8FC2FF', 8.0))
    apply_tf(scr)
    phone = join([ph, scr], 'phoneJ')
    screen_light = point_light((0, 0, 0), 40, (.55, .7, 1.0), .2, 'screenL')
    bro = Figure('bro')
    t_reach, t_flip, t_back = 30.55, 31.15, 31.9
    p_desk = Vector((.92, -.05, .795))

    def phone_m(t):
        k = prog(t, t_flip - .2, t_flip + .35, ease)
        buzz = (1 - k) * (.004 * math.sin(t * 90)) * (0.5 + .5 * math.sin(t * 3) > .3)
        lift = math.sin(k * math.pi) * .12
        return T(p_desk.x + buzz, p_desk.y, p_desk.z + lift) @ R(0, 180 * k, 0)
    frames = list(range(int(F(a)), int(F(b)) + 1))
    bake(phone, frames, [phone_m(f / FPS) for f in frames])
    bake_value(screen_light.data, 'energy', frames, [40 * (1 - prog(f / FPS, t_flip, t_flip + .3)) * (.75 + .25 * math.sin(f / FPS * 9)) for f in frames])
    follow(screen_light, F(a), F(b), lambda t: phone_m(t) @ Vector((0, 0, .25)))
    scr_m = phone.data.materials[1] if len(phone.data.materials) > 1 else None

    root = Vector((.3, -.1, 0))
    yaw = 75
    Rt = T(*root) @ R(0, 0, yaw)
    rest_w = Rt @ Vector((.23, -.07, .92))
    tgt = Vector(p_desk) + Vector((0, 0, .07))

    def pose(t):
        reach = prog(t, t_reach - .55, t_reach, ease) * (1 - prog(t, t_back, t_back + .6, ease))
        look = prog(t, t_flip, t_flip + .8)
        return P(root=tuple(root), yaw=yaw, neck=(lerp(30, 6, look), 0, lerp(-30, 10, look)),
                 spine=(lerp(4, 16, reach), 0, lerp(0, -12, reach)), armR=ember_hold('R', .02), palmR=(0, 0, 1),
                 armL=('ikw', tuple(rest_w.lerp(tgt, reach)), 'down'), palmL=(0, lerp(.3, 0, reach), lerp(-.2, -1, reach)))
    bro.animate(pose, F(a), F(b))
    em, epos = bro_ember(bro, F(a), F(b), energy=10, power=lambda t: .8 + .45 * prog(t, t_flip, t_flip + 1.2))

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        return Vector((lerp(-.9, -.6, k), lerp(-3.3, -2.6, k), 1.5)), Vector((.6, .1, 1.05))
    cam = camera((-1, -3, 1.4), (.5, .4, 1), lens=30)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'ember': epos, 'phone': lambda t: phone_m(t).translation}


# ================================================================== 6 FRIENDS
def s_friends(a, b):
    sky('#070820', '#16163E', '#3A2456', '#08080F', stars=.4)
    night_ground('#1A1A2A', .35)
    wall = mat('club_wall', '#221C30', rough=.8)
    box('club', (8, 3, 6), loc=(-3.5, 4.5, 3), m=wall)
    plane('club_door', 1.6, 2.4, loc=(-2.6, 2.98, 1.2), rot=(math.pi / 2, 0, 0), m=emission_mat('doorlight', '#FF3FA4', 4.0))
    plane('club_sign', 2.6, .7, loc=(-2.6, 2.97, 3.0), rot=(math.pi / 2, 0, 0), m=emission_mat('sign', '#29E0FF', 7.0))
    point_light((-2.6, 1.8, 1.6), 300, (1, .25, .65), 1.5, 'clubL')
    point_light((-2.6, 1.6, 3.2), 120, (.2, .85, 1), 1.0, 'signL')
    city(-40, 40, 14, 45, seed=41, hmin=6, hmax=26, step=5, fog=('#241B44', 15, 70, .7), density=.42)
    mosque(loc=(9, 40, 0), s=1.0, fog=('#241B44', 15, 70, .55))
    t_no, t_turn = 39.52, 40.25
    fr = people(3, lambda i: 0, seed=9, phone=False)
    spots = [(-3.3, 1.9, 80), (-2.4, 1.4, 98), (-1.7, 2.2, 108)]
    for i, (f, _, ph) in enumerate(fr):
        x, y, yaw = spots[i]

        def fp(t, x=x, y=y, yaw=yaw, i=i, ph=ph):
            wave = math.sin(t * 7 + i) * 25
            beck = prog(t, 36.9, 37.3) * (1 - prog(t, t_turn + .5, t_turn + 1.2))
            if i == 0:
                armR = ('fk', (-60 * beck - 10, 0, -35 - wave * beck), -40 * beck - 10)
            elif i == 1:
                armR = ('fk', (-150 * beck - 5, 0, -12 + wave * .5 * beck), -20)
            else:
                armR = ('fk', (-40 * beck - 8, 0, -20), -70 * beck - 12)
            return P(root=(x, y, 0), yaw=yaw, armR=armR, armL=('fk', (5, 0, 10), -15),
                     neck=(0, 0, 10 * math.sin(t * 2 + i)), spine=(0, 0, 5 * math.sin(t * 3 + i * 2)))
        f.animate(fp, F(a), F(b), 2)
    bro = Figure('bro')
    start = Vector((.4, 1.2, 0))

    def bpose(t):
        stop = prog(t, t_no - .35, t_no, ease) * (1 - prog(t, t_turn + .6, t_turn + 1.0))
        turn = prog(t, t_turn, t_turn + .8, ease)
        wk = prog(t, t_turn + .3, t_turn + .9)
        dist = max(0, t - (t_turn + .3)) * .95 * wk
        yaw = lerp(262, 168, turn)
        pos = start + Vector((.21, .98, 0)) * dist
        w = walk(t * 5.4, wk)
        armL = ('ik', tuple(Vector(ARM_REST_L[1]).lerp(Vector((.2, -.46, .62)), stop)), 'down')
        p = P(root=tuple(pos), yaw=yaw, armR=ember_hold('R'), palmR=(0, 0, 1),
              armL=armL, palmL=(0, lerp(.3, -1, stop), lerp(-.3, .15, stop)), neck=(0, 0, 0))
        for k in ('legL', 'legR', 'hip', 'pelvis'):
            p[k] = w[k]
        return p
    bro.animate(bpose, F(a), F(b))
    em, epos = bro_ember(bro, F(a), F(b), energy=12)

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        return Vector((lerp(2.4, 2.9, k), lerp(-5.2, -4.4, k), 1.6)), Vector((lerp(-.9, .4, k), 2.0, 1.2))
    cam = camera((2, -5, 1.6), (0, 2, 1.2), lens=30)
    cam_path(cam, F(a), F(b), cam_fn)
    heads = {f'friend{i}': (lambda t, f=f: f.point(t, 'head')) for i, (f, _, _) in enumerate(fr)}
    heads['ember'] = epos
    return cam, heads


# ================================================================== 7 MONEY
def s_money(a, b):
    sky('#060718', '#13163A', '#2E2350', '#07070F', stars=.3)
    night_ground('#191A28', .3)
    city(-40, 40, 10, 45, seed=51, hmin=6, hmax=34, step=4.5, fog=('#211C40', 12, 70, .7), density=.5,
         lit=('#FFD27A', '#FFE7A8', '#9FD3FF'))
    t_ash = 46.4
    gold = mat('coin_gold', '#E8B23C', rough=.25, metal=1.0, emit='#FFB43A', estr=.4)
    nt = gold.node_tree
    bsdf = nt.nodes['Principled BSDF']
    frames = list(range(int(F(a)), int(F(b)) + 1))
    ash_k = [prog(f / FPS, t_ash, t_ash + 1.2) for f in frames]
    pth = lambda nm: f'nodes["Principled BSDF"].inputs["{nm}"].default_value'
    for i, ch in enumerate((.42, .40, .38)):
        bake_value(nt, pth('Base Color'), frames, [lerp((.82, .52, .12)[i], ch * .18, k) for k in ash_k], idx=i)
    bake_value(nt, pth('Metallic'), frames, [1 - k for k in ash_k])
    bake_value(nt, pth('Roughness'), frames, [lerp(.25, .95, k) for k in ash_k])
    bake_value(nt, pth('Emission Strength'), frames, [.4 * (1 - k) for k in ash_k])
    rnd = random.Random(7)
    proto = cyl('coin', .06, .012, m=gold, segs=20)
    coins = []
    for i in range(110):
        o = proto.copy()
        o.data = proto.data
        link(o)
        x0, y0 = rnd.uniform(-3.5, 2.5), rnd.uniform(.5, 6)
        t0 = rnd.uniform(a - 1.5, t_ash - .6)
        spin = Vector((rnd.uniform(-8, 8), rnd.uniform(-8, 8), rnd.uniform(-3, 3)))
        d_ash = rnd.uniform(0, .9)

        def cm(t, x0=x0, y0=y0, t0=t0, spin=spin, d_ash=d_ash):
            dt = t - t0
            z = 9 - 4.9 * max(0, dt) ** 2 * .55
            rest = z < .012
            if rest:
                z = .012
                tl = 9 / (4.9 * .55)
                rot = R(0, 0, spin.z * 10)
            else:
                rot = R(spin.x * dt * 40, spin.y * dt * 40, spin.z * dt * 40)
            sh = 1 - prog(t, t_ash + .3 + d_ash, t_ash + 1.4 + d_ash)
            sink = (1 - sh) * -.02
            return T(x0, y0, max(.012, z) + sink) @ rot @ Matrix.Scale(max(.001, sh), 4)
        bake(o, frames, [cm(f / FPS) for f in frames])
        coins.append(o)
    proto.hide_render = True
    # Versucher
    tm = Figure('tempter', style='casual', skin='#C69A78', shirt='#2B2F4A', pants='#1E2134', kufi=False, beard=False, hairstyle='short')
    bag = box('briefcase', (.42, .1, .3), m=mat('case', '#4A3424', rough=.5))

    def tp(t):
        offer = prog(t, 41.9, 42.6) * (1 - prog(t, t_ash, t_ash + .8))
        return P(root=(-1.3, 2.4, 0), yaw=40, armR=('fk', (-70 * offer - 5, 0, -30 * offer - 8), -15), palmR=(0, -.3, 1),
                 armL=('fk', (5, 0, 8), -8), neck=(0, 0, 20 * offer), spine=(5 * offer, 0, 0))
    tm.animate(tp, F(a), F(b), 2)
    follow(bag, F(a), F(b), lambda t: tm.point(t, 'handL') + Vector((0, 0, -.16)))
    bro = Figure('bro')
    bread = capsule('bread', .26, .08, .08, mat('bread', '#B9783F', rough=.8), segs=14)

    def bp(t):
        x = lerp(2.4, -.2, prog(t, a, t_ash + .5, lambda k: k))
        w = walk(t * 5.2, 1 - prog(t, t_ash - .2, t_ash + .6))
        stop_look = prog(t, t_ash - .4, t_ash + .4)
        p = P(root=(x, 1.2, 0), yaw=lerp(270, 318, stop_look), armR=ember_hold('R'), palmR=(0, 0, 1),
              armL=('ik', (.16, -.2, .22), 'down'), palmL=(0, 0, 1), neck=(4, 0, lerp(25, 0, stop_look)))
        for k in ('legL', 'legR', 'hip', 'pelvis'):
            p[k] = w[k]
        return p
    bro.animate(bp, F(a), F(b))
    follow(bread, F(a), F(b), lambda t: bro.point(t, 'palmL') + Vector((0, 0, .05)), rot=lambda t: R(90, 0, 80))
    em, epos = bro_ember(bro, F(a), F(b), energy=12, power=lambda t: 1 + .4 * prog(t, t_ash, t_ash + 1))
    point_light((0, -2, 6), 300, (1, .8, .45), 4, 'goldglow')
    # Asche
    ash_e = sphere('ash_emit', 2.5, None, loc=(-.5, 3, .3), scale=(1.5, 1.2, .2))
    ash_e.hide_render = False
    ps = sparks('ash', ash_e, int(F(t_ash + .3)), int(F(t_ash + 2.0)), count=400, life=60, size=.012, vel=(0, 0, .5), grav=-.05, col='#3A3A40', rnd=.6)
    ash_e.show_instancer_for_render = False

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        return Vector((lerp(1.2, .5, k), -4.6, lerp(1.1, 1.4, k))), Vector((lerp(.8, -.3, k), 2.0, lerp(1.6, 1.2, k)))
    cam = camera((1, -4.6, 1.2), (0, 2, 1.4), lens=28)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'ember': epos}


# ================================================================== 8 PRAYER
def s_prayer(a, b):
    sky('#1D1A46', '#6A4C8A', '#FF9E6A', '#2A1E30', hor_h=-.02)
    floor = mat('office_floor', '#3A3448', rough=.35)
    plane('floor', 30, 30, m=floor)
    city(-60, 60, 18, 70, seed=61, hmin=10, hmax=55, step=6, fog=('#8A5A7A', 20, 90, .75), density=.3,
         wall='#2A2440', lit=('#FFD58A', '#FFE7B0'))
    glass = mat('glass', '#8FA0C0', rough=.05, alpha=.12)
    plane('glasswall', 30, 4, loc=(0, 6, 2), rot=(math.pi / 2, 0, 0), m=glass)
    fm = mat('mullion', '#1E1A28', rough=.5)
    for i in range(9):
        box(f'mul{i}', (.08, .08, 4), loc=(-8 + i * 2, 6, 2), m=fm)
    box('ceil', (30, 14, .1), loc=(0, 0, 4.05), m=mat('ceil', '#2A2636', rough=.9))
    sun_light((82, 0, 180), 2.2, (1, .62, .4), name='dusk')
    desk = mat('desk_o', '#C9C2B8', rough=.5)
    mon = emission_mat('monitor', '#9FC8FF', 2.5)
    for j, (x, y) in enumerate(((-2.6, 2.2), (1.9, 2.8), (3.6, .8))):
        box(f'desk{j}', (1.4, .7, .05), loc=(x, y, .75), m=desk)
        box(f'dleg{j}', (1.3, .05, .72), loc=(x, y + .3, .37), m=desk)
        plane(f'mon{j}', .55, .32, loc=(x, y + .22, 1.05), rot=(math.pi / 2, 0, 0), m=mon)
    # Gebetsteppich
    rug = mat('rug', '#2F6B4A', rough=.9, sheen=.6)
    plane('rug', .8, 1.4, loc=(0, .4, .005), m=rug)
    plane('rug_b', .86, 1.46, loc=(0, .4, .003), m=mat('rug_border', '#C9A24A', rough=.8))
    bro = Figure('bro')
    t1, t2, t3, t4 = 49.75, 50.95, 51.7, 52.55   # Rukūʿ, Iʿtidāl, Weg zum Sudschūd, Sudschūd
    rx = 0.0
    QIYAM = P(root=(0, .75, 0), yaw=180, armL=('ikr', (.07, -.2, 1.3), 'down'), armR=('ikr', (-.04, -.22, 1.27), 'down'),
              palmL=(-.3, 1, 0), palmR=(.3, 1, 0), neck=(18, 0, 0))
    RUKU = P(root=(0, .75, 0), yaw=180, spine=(86, 0, 0), neck=(-8, 0, 0),
             armL=('ikr', (.11, -.08, .52), 'out'), armR=('ikr', (-.11, -.08, .52), 'out'), palmL=(0, -1, -.1), palmR=(0, -1, -.1))
    ITIDAL = P(root=(0, .75, 0), yaw=180, neck=(10, 0, 0), armL=('ikr', (.23, -.07, .93), 'down'), armR=('ikr', (-.23, -.07, .93), 'down'))
    SUJUD = P(root=(0, .75, 0), yaw=180, hip=.5, kneel=1.0, legs=.02, spine=(118, 0, 0), neck=(-22, 0, 0),
              legL=((0, 0, 1), 90, -60), legR=((0, 0, -1), 90, -60),
              armL=('ikr', (.22, -.74, .05), 'out'), armR=('ikr', (-.22, -.74, .05), 'out'), palmL=(0, -.88, .47), palmR=(0, -.88, .47))
    KNEE = P(root=(0, .75, 0), yaw=180, hip=.62, kneel=.6, legs=.4, spine=(40, 0, 0), neck=(0, 0, 0),
             legL=((-30, 0, 1), 70, -40), legR=((-30, 0, -1), 70, -40), armL=('ikr', (.2, -.4, .45), 'out'), armR=('ikr', (-.2, -.4, .45), 'out'),
             palmL=(0, -.5, -.5), palmR=(0, -.5, -.5))

    def pose(t):
        if t < t1:
            return QIYAM
        if t < t1 + .7:
            return blend(QIYAM, RUKU, ease((t - t1) / .7))
        if t < t2:
            return RUKU
        if t < t2 + .6:
            return blend(RUKU, ITIDAL, ease((t - t2) / .6))
        if t < t3:
            return ITIDAL
        if t < t3 + .45:
            return blend(ITIDAL, KNEE, ease((t - t3) / .45))
        if t < t4:
            return blend(KNEE, SUJUD, ease((t - t3 - .45) / (t4 - t3 - .45)))
        return SUJUD
    bro.animate(pose, F(a), F(b))
    cw = people(3, lambda i: 0, seed=13, phone=False)
    spots = [(-2.6, 1.6, 200), (1.9, 2.2, 160), (3.4, .2, 120)]
    for i, (f, _, ph) in enumerate(cw):
        x, y, yaw = spots[i]
        look = lambda t, i=i: prog(t, 50.2 + i * .5, 50.9 + i * .5, ease)
        f.animate(lambda t, x=x, y=y, yaw=yaw, i=i, look=look: P(root=(x, y, 0), yaw=yaw + look(t) * [-60, 40, 55][i],
                                                                 neck=(5, 0, look(t) * [-25, 30, 30][i]),
                                                                 armR=('fk', (-35 * (i == 1), 0, -10), -50 * (i == 1) - 10),
                                                                 armL=('fk', (5, 0, 8), -10)), F(a), F(b), 2)

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        return Vector((lerp(-3.6, -3.1, k), lerp(-.4, .1, k), 1.25)), Vector((.2, 1.2, .75))
    cam = camera((-3.5, 0, 1.3), (0, 1, .8), lens=26)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {}


# ================================================================== 9 STRANGER
def s_stranger(a, b):
    sky('#06071A', '#121433', '#2A2050', '#08080F', stars=0)
    sc = bpy.context.scene
    sc.eevee.use_ssr = True
    sc.eevee.ssr_quality = .5
    wet = mat('wet', '#14141E', rough=.12, spec=.6)
    plane('street', 14, 220, loc=(0, 60, 0), m=wet)
    side = mat('sidewalk', '#24242E', rough=.5)
    for sx in (-1, 1):
        box(f'curb{sx}', (3, 220, .12), loc=(sx * 8.5, 60, .06), m=side)
    fogc = ('#1C1836', 20, 140, .85)
    city(-22, -10.5, -10, 160, seed=71, hmin=8, hmax=30, step=6, fog=fogc, density=.45, gap=.2)
    city(10.5, 22, -10, 160, seed=72, hmin=8, hmax=30, step=6, fog=fogc, density=.45, gap=.2)
    pole_m = mat('pole', '#2A2A33', rough=.4, metal=.6)
    lampm = emission_mat('lamp', '#FFD9A0', 12.0)
    for i in range(10):
        y = -4 + i * 12
        for sx in (-1, 1):
            cyl(f'pole{i}{sx}', .07, 5.2, loc=(sx * 6.8, y, 0), m=pole_m, segs=8)
            sphere(f'lamp{i}{sx}', .22, lampm, loc=(sx * 6.3, y, 5.15), segs=12, rings=8)
            if i < 6:
                point_light((sx * 6.2, y, 4.9), 450, (1, .78, .5), .4, f'll{i}{sx}')
    t_tuba = 63.6
    # Menge geht von der Kamera weg (in +Y), der Bruder kommt entgegen (−Y)
    rnd = random.Random(9)
    ppl = people(22, lambda i: 0, seed=19, phone=False)
    umb_m = mat('umbrella', '#15151C', rough=.4)
    for i, (f, _, ph) in enumerate(ppl):
        lane = rnd.choice([-1, 1]) * rnd.uniform(1.0, 5.5)
        y0 = rnd.uniform(-10, 70)
        sp = rnd.uniform(1.0, 1.35)
        has_umb = rnd.random() < .45

        def wp(t, lane=lane, y0=y0, sp=sp, ph=ph, has_umb=has_umb):
            y = y0 + (t - a) * sp
            w = walk(t * 5.6 + ph * 7, 1.0)
            p = P(root=(lane, y, 0), yaw=180, neck=(12, 0, 0), armL=('fk', (8 - 14 * w['swing'], 0, 8), -12),
                  armR=('fk', (8 + 14 * w['swing'], 0, -8), -12))
            for k in ('legL', 'legR', 'hip', 'pelvis'):
                p[k] = w[k]
            if has_umb:
                p['armR'] = ('ik', (-.12, -.25, .42), 'down')
            return p
        f.animate(lambda t, wp=wp: wp(t), F(a), F(b), 2)
        if has_umb:
            u = lathe(f'umb{i}', [(0, -.02), (.55, -.02), (.5, .08), (.3, .2), (0, .25)], 12, umb_m)
            follow(u, F(a), F(b), lambda t, f=f: f.point(t, 'handR') + Vector((0, 0, .72)))
    bro = Figure('bro')
    start_y = 30.0
    sp_b = 1.05

    def bp(t):
        y = start_y - (t - a) * sp_b
        w = walk(t * 5.0, 1.0)
        p = P(root=(.4, y, 0), yaw=0, armR=ember_hold('R'), palmR=(0, 0, 1), neck=(8, 0, 0),
              armL=('fk', (8 - 12 * w['swing'], 0, 8), -12))
        for k in ('legL', 'legR', 'hip', 'pelvis'):
            p[k] = w[k]
        return p
    bro.animate(bp, F(a), F(b))
    em, epos = bro_ember(bro, F(a), F(b), energy=16, power=lambda t: 1 + .6 * win(t, t_tuba, 73.0, 1.5))
    # warmes Licht von oben bei „ṭūbā“
    glow = area_light((.4, 0, 9), (0, 0, 0), 6, 0, (1, .8, .5), 'tuba')
    frames = list(range(int(F(a)), int(F(b)) + 1))
    bake_value(glow.data, 'energy', frames, [2500 * win(f / FPS, t_tuba, 73.5, 2.0) for f in frames])
    follow(glow, F(a), F(b), lambda t: Vector((.4, start_y - (t - a) * sp_b - .5, 8)))

    def cam_fn(t):
        y = start_y - (t - a) * sp_b
        k = ease(prog(t, a, a + 6))
        h = lerp(6.5, 1.5, k)
        d = lerp(7.5, 4.6, k)
        return Vector((lerp(1.8, .9, k), y - d, h)), Vector((.3, y + 2.5, lerp(.6, 1.25, k)))
    cam = camera((0, 0, 2), (0, 5, 1), lens=30)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'ember': epos}


# ================================================================== 10 BURN
def s_burn(a, b):
    sky('#0B0510', '#1E0A18', '#3A1420', '#08040A', stars=0)
    h = BigHand('H')
    t_close = 78.24

    def hand(t):
        shake = .02 * prog(t, 74.0, 76.0) * (1 - prog(t, t_close + .8, t_close + 1.6))
        base = T(shake * noise1(t * 14, 1), 0, shake * noise1(t * 12, 2)) @ R(58 - 10 * prog(t, t_close, t_close + 1.2, ease), 0, 0)
        c = lerp(.16, .93, prog(t, t_close, t_close + 1.35, ease))
        return base, c, 1.0, lerp(.16, .85, prog(t, t_close + .15, t_close + 1.4, ease))
    h.animate(hand, F(a), F(b))
    em, lt, m = ember('ember', r=.16, energy=18)
    epos = lambda t: hand(t)[0] @ Vector((.02, .05, .19))
    follow(em, F(a), F(b), epos)
    pw = lambda t: (1.05 + .45 * prog(t, 75.0, 77.0)) * lerp(1, .6, prog(t, t_close + .6, t_close + 1.5))
    ember_flicker(em, lt, m, F(a), F(b), pw, base_energy=18)
    sparks('sp', em, int(F(a)) - 30, int(F(t_close + 1.3)), count=260, life=30, size=.012, vel=(-.6, 0, 1.0), grav=-.15, rnd=.5)
    # Asche/Staub im Wind
    em2 = sphere('wind_emit', 3, None, loc=(6, 3, .8), scale=(.2, 3, 2))
    sparks('dust', em2, int(F(a)) - 60, int(F(b)), count=600, life=70, size=.018, vel=(-3.5, 0, .2), grav=0, col='#5A3A36', rnd=.4)
    em2.show_instancer_for_render = False
    point_light((-2, -2.5, 2.5), 25, (.6, .5, .9), 1.5)

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        c = Vector((0, .05, .32))
        ang = lerp(14, -6, k) * D2R
        dist = lerp(2.9, 2.5, k)
        return c + Vector((math.sin(ang) * dist, -math.cos(ang) * dist, lerp(.55, .8, k))), c + Vector((0, 0, .4))
    cam = camera((0, -3, 1), (0, 0, 0), lens=40, dof=(2.9, 3.0))
    cam_path(cam, F(a), F(b), cam_fn, focus_fn=lambda t: (cam_fn(t)[0] - epos(t)).length)
    return cam, {'ember': epos}


# ================================================================== 11 CLIMB
def s_climb(a, b):
    sky('#05061A', '#101236', '#262055', '#06060E', stars=1.2)
    gm = mat('rock', '#1E1D30', rough=.95)
    slope = lambda x, y: .42 * y + .3 * noise1(x * .6, 3) + .25 * noise1(y * .4, 4) - .04 * x * x
    terrain('mountain', (30, 60), (60, 120), slope, m=gm, loc=(0, 20, 0))
    mt = mat('mt_far2', '#121128', rough=1)
    add_fog(mt, '#221C46', 30, 160, .8)
    mountains(8, -80, 80, 110, 20, 45, seed=8, m=mt)
    path_m = mat('path', '#3A3550', rough=.9)
    pts = []
    for i in range(60):
        y = -4 + i * .5
        x = .5 * math.sin(y * .35)
        pts.append((x, y))
        sphere(f'st{i}', .09 + .03 * hash1(i), path_m, loc=(x + .35 * (hash1(i, 2) - .5), y + 20 - 20, slope(x, y - 20) + .02 + 0 * 20), segs=6, rings=4)
    sun_light((70, 0, 200), .25, (.55, .6, 1.0), name='moonlight')
    bro = Figure('bro')
    t_fall, t_down, t_up, t_go = 87.25, 87.75, 89.1, 90.2

    def path_at(s):
        x = .5 * math.sin(s * .35)
        return Vector((x, s, slope(x, s - 20)))
    progress = lambda t: (t - a) * .75 - max(0, min(t, t_go) - t_fall) * .75 + max(0, t - t_go) * 0

    KNEEL = dict(hip=.5, kneel=1.0, legs=.02, spine=(25, 0, 0), neck=(18, 0, 0),
                 legL=((0, 0, 1), 90, -60), legR=((0, 0, -1), 90, -60), armL=('ik', (.2, -.35, -.05), 'down'))

    def bp(t):
        s = -2 + progress(t)
        p0 = path_at(s)
        fall = prog(t, t_fall, t_down, lambda k: k * k)
        rise = prog(t, t_up, t_go, ease)
        down = fall * (1 - rise)
        w = walk(t * 4.6, (1 - down) * (1 - prog(t, t_fall - .2, t_fall)) + prog(t, t_go - .3, t_go + .3) * (t > t_up))
        base = P(root=tuple(p0), yaw=180, spine=(14, 0, 0), neck=(6, 0, 0), armR=ember_hold('R'), palmR=(0, 0, 1),
                 armL=('fk', (8 - 14 * w['swing'], 0, 8), -14))
        for k in ('legL', 'legR', 'hip', 'pelvis'):
            base[k] = w[k]
        if down > 0:
            kn = dict(base)
            kn.update(KNEEL)
            kn['root'] = tuple(p0)
            return blend(base, kn, down)
        return base
    bro.animate(bp, F(a), F(b))
    em, epos = bro_ember(bro, F(a), F(b), energy=12, power=lambda t: 1 - .4 * win(t, t_fall, t_up + .5, .4) + .3 * prog(t, 91.6, 93))
    # aufsteigende Lichter (jede Träne …)
    mot = sphere('mote_emit', 6, None, loc=(0, 26, 2), scale=(1.6, 1.6, .1))
    sparks('motes', mot, int(F(91.6)), int(F(b)), count=260, life=110, size=.035, vel=(0, 0, 2.2), grav=-.05, col='#FFE2A8', rnd=.5)
    mot.show_instancer_for_render = False

    def cam_fn(t):
        s = -2 + progress(t)
        p0 = path_at(s)
        k = ease(prog(t, a, b, lambda x: x))
        return p0 + Vector((lerp(3.4, 2.6, k), lerp(-4.2, -3.2, k), lerp(1.6, 2.4, k))), p0 + Vector((0, 1.5, .9 + 1.2 * prog(t, 91.6, 96)))
    cam = camera((3, -3, 2), (0, 0, 1), lens=28)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'ember': epos}


# ================================================================== 12 SUMMIT
def s_summit(a, b):
    sky('#1A2560', '#5C5A9A', '#FFB27A', '#2A2238', hor_h=-.06)
    sun = sphere('sun', 6, emission_mat('sun', '#FFE6B0', 12.0), loc=(0, 220, -2))
    follow(sun, F(a), F(b), lambda t: Vector((8, 220, lerp(-6, 9, prog(t, a, b, lambda k: k)))))
    sun_light((86, 0, 175), 3.0, (1, .7, .45), name='dawn')
    fogs = [('#6A5A8A', 40, 240, .9), ('#8A6A8A', 40, 240, .9)]
    for j, (y, col, hmin, hmax) in enumerate(((60, '#2C2A50', 8, 18), (110, '#3E3866', 12, 26), (170, '#5A4A78', 16, 34))):
        m_ = mat(f'mtl{j}', col, rough=1)
        add_fog(m_, '#9A7A90', 30, 260, .9)
        mountains(10, -150, 150, y, hmin, hmax, seed=20 + j, m=m_)
    rock = mat('summit_rock', '#2A2638', rough=.9)
    pk = lathe('peak', [(0, -20), (14, -20), (6, -2), (2.2, -.3), (1.2, 0), (0, .05)], 10, rock, smooth_=False)
    md = pk.modifiers.new('d', 'DISPLACE')
    tx = bpy.data.textures.new('pktx', 'CLOUDS')
    tx.noise_scale = 2
    md.texture = tx
    md.strength = .6
    bro = Figure('bro')

    def bp(t):
        br = math.sin(t * 1.5)
        return P(root=(0, 0, .02), yaw=180, armR=ember_hold('R', .02), palmR=(0, 0, 1), armL=('fk', (5, 0, 9), -10),
                 neck=(-8 - 6 * prog(t, 99.5, 104), 0, 0), spine=(-2 + br * .5, 0, 0))
    bro.animate(bp, F(a), F(b), 2)
    em, epos = bro_ember(bro, F(a), F(b), energy=8)
    # herabsinkendes Licht
    de = sphere('desc_emit', 8, None, loc=(0, 4, 14), scale=(1.6, 1.6, .1))
    sparks('descend', de, int(F(104.5)), int(F(b)), count=220, life=140, size=.05, vel=(0, 0, -.6), grav=.0, col='#FFF0C8', rnd=.3)
    de.show_instancer_for_render = False

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        ang = lerp(-160, -118, k) * D2R
        d = lerp(5.5, 4.2, k)
        return Vector((math.sin(ang) * d, math.cos(ang) * d, lerp(1.1, 1.6, k))), Vector((0, 0, 1.35))
    cam = camera((0, -5, 1.4), (0, 0, 1.3), lens=30)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'ember': epos}


# ================================================================== 13 LIGHT
def s_light(a, b):
    sky('#2A3570', '#7A6AA0', '#FFC28A', '#2A2238', hor_h=-.04)
    sun_light((84, 0, 170), 2.0, (1, .72, .5), name='dawn')
    gm = mat('ridge', '#2E2A44', rough=.9)
    terrain('ridge', (30, 120), (40, 160), lambda x, y: -.03 * x * x + .2 * noise1(y * .3, 1), m=gm, loc=(0, 50, 0))
    for j, (y, col) in enumerate(((90, '#3E3866'), (150, '#5A4A78'))):
        m_ = mat(f'mtl{j}', col, rough=1)
        add_fog(m_, '#B08A98', 30, 260, .9)
        mountains(9, -150, 150, y, 14, 30, seed=30 + j, m=m_)
    bro = Figure('bro')
    t_lift, t_walk = 116.92, 118.3

    def bp(t):
        wk = prog(t, t_walk, t_walk + .8)
        y = max(0, t - t_walk) * .9 * wk
        w = walk(t * 4.8, wk)
        rel = prog(t, t_lift, t_lift + 1.2, ease)
        p = P(root=(0, y, 0), yaw=180, armR=ember_hold('R', .05 * rel) if rel < .99 else ('fk', (8 - 12 * w['swing'], 0, -8), -12),
              palmR=(0, 0, 1), armL=('fk', (8 + 12 * w['swing'], 0, 8), -12), neck=(-10 * rel, 0, 0))
        if 0 < rel < .99:
            p['armR'] = blend(ember_hold('R', .05), ('ik', (-.15, -.45, .5), 'down'), rel)
        for k in ('legL', 'legR', 'hip', 'pelvis'):
            p[k] = w[k]
        return p
    bro.animate(bp, F(a), F(b))
    tr = {f: d for f, d in bro.track}
    em, lt, m = ember('ember', r=.045, energy=10)
    orb = sphere('orb', .25, emission_mat('orb', '#FFE9B8', 6.0, alpha=.9), segs=20, rings=12)
    orb_l = point_light((0, 0, 0), 0, (1, .82, .55), .5, 'orbL')

    def epos(t):
        f = int(round(t * FPS))
        f = min(max(f, min(tr)), max(tr))
        hand = tr[f]['palmR'] + Vector((0, 0, .025))
        if t < t_lift:
            return hand
        k = prog(t, t_lift, t_lift + 2.2, ease)
        bro_y = tr[f]['head'].y
        target = Vector((.25, bro_y + 2.0, 1.9 + .08 * math.sin(t * 2)))
        return hand.lerp(target, k)
    follow(em, F(a), F(b), epos)
    ember_flicker(em, lt, m, F(a), F(b), lambda t: 1 + 1.5 * prog(t, t_lift, t_lift + 2), base_energy=10)
    frames = list(range(int(F(a)), int(F(b)) + 1))
    follow(orb, F(a), F(b), epos, rot=lambda t: Matrix.Scale(max(.01, prog(t, t_lift + .4, t_lift + 2.4, ease)), 4))
    follow(orb_l, F(a), F(b), epos)
    bake_value(orb_l.data, 'energy', frames, [900 * prog(f / FPS, t_lift + .3, t_lift + 2.4) for f in frames])
    # Lichtpfad auf dem Boden
    pm = emission_mat('lightpath', '#FFD89A', 1.5, alpha=.5)
    for i in range(24):
        y = 2.0 + i * .9
        o = plane(f'lp{i}', .5 + .1 * hash1(i), .5, loc=(.15 * math.sin(i), y, .02), m=pm)
        on = t_lift + 1.2 + i * .12
        bake(o, frames, [T(.15 * math.sin(i), y, .02) @ Matrix.Scale(max(.001, prog(f / FPS, on, on + .6)), 4) for f in frames])
    sparks('sp', orb, int(F(t_lift)), int(F(b)), count=180, life=40, size=.012, vel=(0, 0, .6), grav=-.05, col='#FFE2A8')

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        f = int(round(t * FPS))
        f = min(max(f, min(tr)), max(tr))
        by = tr[f]['head'].y
        return Vector((lerp(2.0, 1.3, k), by - lerp(4.4, 5.4, k), lerp(1.45, 1.75, k))), Vector((0, by + 1.6, lerp(1.3, 1.7, k)))
    cam = camera((2, -5, 1.5), (0, 0, 1.3), lens=30)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'ember': epos}


# ================================================================== 14 DUA
def s_dua(a, b):
    sky('#3E5A9A', '#8AA0C8', '#FFD49A', '#3A3A40', hor_h=-.05)
    sun = sphere('sun', 5, emission_mat('sun', '#FFF0C8', 10.0), loc=(40, 200, 12))
    sun_light((78, 0, 200), 3.2, (1, .82, .6), name='gold')
    gm = mat('grass', '#4C7A3A', rough=.85, sheen=.4)

    def hill_h(x, y):
        return 1.4 * math.exp(-(x * x) / 40 - (y * y) / 30) + .1 * noise1(x * .5, 1) * noise1(y * .5, 2)
    terrain('hill', (60, 50), (80, 60), hill_h, m=gm)
    far = mat('far_hill', '#5F7F5A', rough=.9)
    add_fog(far, '#C8B8A8', 20, 160, .85)
    terrain('far', (300, 120), (60, 30), lambda x, y: 3 * math.sin(x * .05) + 2 * math.sin(x * .13 + 1), m=far, loc=(0, 120, -4))
    tree((-2.8, 1.2, hill_h(-2.8, 1.2) - .1), s=1.25, seed=4)
    bro = Figure('bro')
    t_raise = 126.5
    z0 = hill_h(0, 0)
    SIT = P(root=(0, 0, z0 - .02), yaw=48, hip=.3, sit=1.0, legs=.02, legL=((-88, 0, 2), 165, -30), legR=((-88, 0, -2), 165, -30),
            armL=('fk', (-20, 0, 10), -60), armR=('fk', (-20, 0, -10), -60), palmL=(0, 0, 1), palmR=(0, 0, 1), neck=(12, 0, 0))
    DUA = dict(SIT)
    DUA.update(armL=('ik', (.13, -.36, .4), 'down'), armR=('ik', (-.13, -.36, .4), 'down'), palmL=(-.25, .15, 1), palmR=(.25, .15, 1), neck=(16, 0, 0))

    def bp(t):
        return blend(SIT, DUA, prog(t, t_raise, t_raise + 1.1, ease))
    bro.animate(bp, F(a), F(b), 2)
    # fallende Blätter
    le = sphere('leaf_emit', 1.6, None, loc=(-2.8, 1.2, 4.6), scale=(1.2, 1.2, .4))
    leaf = plane('leaf_inst', .08, .05, m=mat('leafp', '#8AB04A', rough=.7))
    leaf.location = (0, 0, -100)
    ps_mod = le.modifiers.new('leaves', 'PARTICLE_SYSTEM')
    st = ps_mod.particle_system.settings
    st.count, st.frame_start, st.frame_end, st.lifetime = 50, int(F(a)) - 100, int(F(b)), 160
    st.normal_factor = 0
    st.effector_weights.gravity = .05
    st.brownian_factor = .4
    st.render_type = 'OBJECT'
    st.instance_object = leaf
    st.use_rotations = True
    st.rotation_mode = 'NOR'
    st.angular_velocity_mode = 'RAND'
    st.angular_velocity_factor = 3
    le.show_instancer_for_render = False

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        return Vector((lerp(2.4, 1.7, k), lerp(-5.2, -3.6, k), z0 + lerp(1.1, 1.0, k))), Vector((-.4, .3, z0 + lerp(1.2, .8, k)))
    cam = camera((2, -5, 2), (0, 0, 1), lens=32)
    cam_path(cam, F(a), F(b), cam_fn)
    return cam, {'handL': lambda t: bro.point(t, 'palmL')}


# ================================================================== 15 OUTRO
def s_outro(a, b):
    sky('#040410', '#0A0A1C', '#150E22', '#040408', stars=.5)
    em, lt, m = ember('ember', r=.17, energy=12)
    epos = lambda t: Vector((0, 0, .1 * math.sin(t * 1.3)))
    follow(em, F(a), F(b), epos, rot=lambda t: R(10, 0, t * 12))
    ember_flicker(em, lt, m, F(a), F(b), lambda t: .9 + .2 * math.sin(t * 1.7), base_energy=12)
    sparks('sp', em, int(F(a)) - 60, int(F(b)), count=220, life=50, size=.012, vel=(0, 0, 1.2), grav=-.2, rnd=.4)

    def cam_fn(t):
        k = ease(prog(t, a, b, lambda x: x))
        return Vector((0, lerp(-2.0, -3.4, k), lerp(-.45, -.7, k))), Vector((0, 0, lerp(-.2, -.55, k)))
    cam = camera((0, -2, 0), (0, 0, 0), lens=40, dof=(2.2, 2.0))
    cam_path(cam, F(a), F(b), cam_fn, focus_fn=lambda t: (cam_fn(t)[0] - epos(t)).length)
    return cam, {'ember': epos}


SHOTS = {n: globals()['s_' + n] for n in NAMES}
