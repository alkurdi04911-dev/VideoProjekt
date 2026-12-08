# -*- coding: utf-8 -*-
"""Bausteine für die 3D-Fassung (Blender 4.0, Eevee).

Alles wird prozedural erzeugt: Figuren (eigene Vorwärtskinematik, pro Bild gebacken),
Hand-Nahaufnahme, Glut, Himmel, Stadt, Moschee, Berge, Bäume, Kamera.
Zeitangaben sind globale Sekunden der Zeitleiste (Stimme v2); Bild = t * 30.
"""
import bpy
import bmesh
import math
import random
from mathutils import Vector, Matrix, Quaternion, Euler

FPS = 30
D2R = math.pi / 180


def F(t):
    return t * FPS


# ---------------------------------------------------------------- Mathe / Zeit
def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def lerp(a, b, k):
    return a + (b - a) * k


def smooth(k):
    k = clamp(k)
    return k * k * (3 - 2 * k)


def ease(k):  # weicher als smooth
    k = clamp(k)
    return k * k * k * (k * (6 * k - 15) + 10)


def prog(t, a, b, fn=smooth):
    return fn(clamp((t - a) / (b - a))) if b > a else float(t >= a)


def win(t, a, b, r=.4):
    return smooth((t - a) / r) * smooth((b - t) / r)


def hash1(i, s=0):
    x = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return x - math.floor(x)


def noise1(x, s=0):
    i = math.floor(x)
    f = x - i
    u = f * f * (3 - 2 * f)
    return lerp(hash1(i, s), hash1(i + 1, s), u) * 2 - 1


def srgb(h):
    """'#RRGGBB' → lineare RGBA."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*c, 1.0)


# ---------------------------------------------------------------- Szene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for c in (bpy.data.materials, bpy.data.meshes, bpy.data.objects):
        for x in list(c):
            c.remove(x)


def setup_render(f0, f1, out_dir, samples=8, pct=100, exposure=0.0, look='AgX - Medium High Contrast', bloom=(0.9, 0.12, 6.0)):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.resolution_percentage = pct
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = int(f0), int(f1)
    ee = sc.eevee
    ee.taa_render_samples = samples
    ee.use_bloom = True
    ee.bloom_threshold, ee.bloom_intensity, ee.bloom_radius = bloom
    ee.bloom_knee = .6
    ee.use_gtao = True
    ee.gtao_distance = .8
    ee.use_soft_shadows = True
    ee.shadow_cube_size = '1024'
    ee.shadow_cascade_size = '2048'
    ee.use_ssr = False
    ee.volumetric_samples = 32
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = look
    sc.view_settings.exposure = exposure
    sc.render.film_transparent = False
    sc.render.filter_size = 1.3
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 93
    sc.render.filepath = out_dir.rstrip('/') + '/f_'
    sc.render.use_file_extension = True
    sc.render.use_overwrite = True
    return sc


# ---------------------------------------------------------------- Materialien
_MATS = {}


def mat(name, color='#FFFFFF', rough=.6, metal=0.0, spec=.35, emit=None, estr=0.0, sheen=0.0, coat=0.0, alpha=1.0):
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if sheen:
        b.inputs['Sheen Weight'].default_value = sheen
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = srgb(emit)
        b.inputs['Emission Strength'].default_value = estr
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
        m.shadow_method = 'NONE'
    _MATS[name] = m
    return m


def emission_mat(name, color, strength=5.0, alpha=1.0):
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = srgb(color)
    e.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    if alpha < 1:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mx = nt.nodes.new('ShaderNodeMixShader')
        mx.inputs[0].default_value = alpha
        nt.links.new(tr.outputs[0], mx.inputs[1])
        nt.links.new(e.outputs[0], mx.inputs[2])
        nt.links.new(mx.outputs[0], o.inputs[0])
        m.blend_method = 'BLEND'
        m.shadow_method = 'NONE'
    else:
        nt.links.new(e.outputs[0], o.inputs[0])
    _MATS[name] = m
    return m


def add_fog(m, fog_col, near, far, max_k=1.0):
    """Luftperspektive im Material: mischt mit Nebelfarbe je nach Kameradistanz."""
    nt = m.node_tree
    out = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    src = out.inputs[0].links[0].from_socket
    cam = nt.nodes.new('ShaderNodeCameraData')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = near
    mr.inputs['From Max'].default_value = far
    mr.inputs['To Max'].default_value = max_k
    nt.links.new(cam.outputs['View Distance'], mr.inputs['Value'])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = srgb(fog_col)
    em.inputs[1].default_value = 1.0
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(mr.outputs[0], mx.inputs[0])
    nt.links.new(src, mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    return m


def window_mat(name, wall='#1A1838', lit=('#FFD58A', '#9FD3FF', '#FFB36B'), density=.3, scale=(.45, .36), strength=2.2, seed=0.0):
    """Fassade mit zufällig beleuchteten Fenstern (Objektkoordinaten)."""
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(wall)
    b.inputs['Roughness'].default_value = .8
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale[0], scale[0], scale[1])
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    # Zellen: floor → Zufall
    fl = nt.nodes.new('ShaderNodeVectorMath')
    fl.operation = 'FLOOR'
    nt.links.new(mp.outputs[0], fl.inputs[0])
    wn = nt.nodes.new('ShaderNodeTexWhiteNoise')
    wn.noise_dimensions = '4D'
    wn.inputs['W'].default_value = seed
    nt.links.new(fl.outputs[0], wn.inputs['Vector'])
    gt = nt.nodes.new('ShaderNodeMath')
    gt.operation = 'LESS_THAN'
    gt.inputs[1].default_value = density
    nt.links.new(wn.outputs['Value'], gt.inputs[0])
    # Fensterrahmen: fract in Zelle
    fr = nt.nodes.new('ShaderNodeVectorMath')
    fr.operation = 'FRACTION'
    nt.links.new(mp.outputs[0], fr.inputs[0])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(fr.outputs[0], sep.inputs[0])

    def band(sock, lo, hi):
        a = nt.nodes.new('ShaderNodeMath')
        a.operation = 'GREATER_THAN'
        a.inputs[1].default_value = lo
        nt.links.new(sock, a.inputs[0])
        c = nt.nodes.new('ShaderNodeMath')
        c.operation = 'LESS_THAN'
        c.inputs[1].default_value = hi
        nt.links.new(sock, c.inputs[0])
        d = nt.nodes.new('ShaderNodeMath')
        d.operation = 'MULTIPLY'
        nt.links.new(a.outputs[0], d.inputs[0])
        nt.links.new(c.outputs[0], d.inputs[1])
        return d.outputs[0]
    # x und y gemischt (Fassaden in beide Richtungen), z vertikal
    mxy = nt.nodes.new('ShaderNodeMath')
    mxy.operation = 'MAXIMUM'
    nt.links.new(band(sep.outputs[0], .25, .75), mxy.inputs[0])
    nt.links.new(band(sep.outputs[1], .25, .75), mxy.inputs[1])
    win_ = nt.nodes.new('ShaderNodeMath')
    win_.operation = 'MULTIPLY'
    nt.links.new(mxy.outputs[0], win_.inputs[0])
    nt.links.new(band(sep.outputs[2], .3, .72), win_.inputs[1])
    lit_m = nt.nodes.new('ShaderNodeMath')
    lit_m.operation = 'MULTIPLY'
    nt.links.new(win_.outputs[0], lit_m.inputs[0])
    nt.links.new(gt.outputs[0], lit_m.inputs[1])
    # Farbe je Zelle
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.interpolation = 'CONSTANT'
    cr.elements[0].color = srgb(lit[0])
    cr.elements[1].position = .5
    cr.elements[1].color = srgb(lit[1])
    if len(lit) > 2:
        e = cr.elements.new(.8)
        e.color = srgb(lit[2])
    wn2 = nt.nodes.new('ShaderNodeTexWhiteNoise')
    wn2.noise_dimensions = '4D'
    wn2.inputs['W'].default_value = seed + 7.3
    nt.links.new(fl.outputs[0], wn2.inputs['Vector'])
    nt.links.new(wn2.outputs['Value'], ramp.inputs[0])
    st = nt.nodes.new('ShaderNodeMath')
    st.operation = 'MULTIPLY'
    st.inputs[1].default_value = strength
    nt.links.new(lit_m.outputs[0], st.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs['Emission Color'])
    nt.links.new(st.outputs[0], b.inputs['Emission Strength'])
    _MATS[name] = m
    return m


# ---------------------------------------------------------------- Geometrie
def link(ob, coll=None):
    (coll or bpy.context.scene.collection).objects.link(ob)
    return ob


def mesh_obj(name, verts, faces, m=None, smooth_=True, coll=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    if smooth_:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    if m:
        ob.data.materials.append(m)
    return link(ob, coll)


def lathe(name, prof, segs=24, m=None, sx=1.0, sy=1.0, coll=None, smooth_=True):
    """Rotationskörper. prof = [(r, z), ...] von unten nach oben; r=0 schließt."""
    verts, faces = [], []
    rings = []
    for (r, z) in prof:
        if r <= 1e-6:
            rings.append([len(verts)])
            verts.append((0, 0, z))
        else:
            ring = []
            for i in range(segs):
                a = 2 * math.pi * i / segs
                ring.append(len(verts))
                verts.append((r * math.cos(a) * sx, r * math.sin(a) * sy, z))
            rings.append(ring)
    for A, B in zip(rings[:-1], rings[1:]):
        if len(A) == 1 and len(B) == 1:
            continue
        if len(A) == 1:
            for i in range(segs):
                faces.append((A[0], B[i], B[(i + 1) % segs]))
        elif len(B) == 1:
            for i in range(segs):
                faces.append((A[i], B[0], A[(i + 1) % segs]))
        else:
            for i in range(segs):
                faces.append((A[i], A[(i + 1) % segs], B[(i + 1) % segs], B[i]))
    return mesh_obj(name, verts, faces, m, smooth_, coll)


def capsule_prof(length, r0, r1=None, n=6):
    """Profil einer Kapsel entlang -Z (Ursprung oben), Radius r0 oben → r1 unten."""
    r1 = r0 if r1 is None else r1
    prof = []
    for i in range(n + 1):  # untere Halbkugel
        a = -math.pi / 2 + math.pi / 2 * i / n
        prof.append((r1 * math.cos(a), -length + r1 * math.sin(a)))
    for i in range(n + 1):  # obere Halbkugel
        a = math.pi / 2 * i / n
        prof.append((r0 * math.cos(a), r0 * math.sin(a)))
    return prof


def capsule(name, length, r0, r1=None, m=None, segs=16, sx=1.0, sy=1.0, coll=None):
    return lathe(name, capsule_prof(length, r0, r1), segs, m, sx, sy, coll)


def sphere(name, r, m=None, loc=(0, 0, 0), scale=(1, 1, 1), segs=24, rings=14, coll=None):
    prof = [(r * math.sin(math.pi * i / rings), -r * math.cos(math.pi * i / rings)) for i in range(rings + 1)]
    ob = lathe(name, prof, segs, m, coll=coll)
    ob.location = loc
    ob.scale = scale
    return ob


def box(name, size, loc=(0, 0, 0), m=None, coll=None, bevel=0.0):
    x, y, z = [s / 2 for s in size]
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = mesh_obj(name, v, f, m, smooth_=False, coll=coll)
    ob.location = loc
    if bevel > 0:
        md = ob.modifiers.new('bev', 'BEVEL')
        md.width = bevel
        md.segments = 3
    return ob


def plane(name, w, h, loc=(0, 0, 0), rot=(0, 0, 0), m=None, coll=None):
    x, y = w / 2, h / 2
    ob = mesh_obj(name, [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], [(0, 1, 2, 3)], m, False, coll)
    ob.location = loc
    ob.rotation_euler = rot
    return ob


def cyl(name, r, h, loc=(0, 0, 0), m=None, segs=24, coll=None, r2=None):
    r2 = r if r2 is None else r2
    ob = lathe(name, [(0, 0), (r, 0), (r2, h), (0, h)], segs, m, coll=coll, smooth_=False)
    ob.location = loc
    return ob


def terrain(name, size, res, hfn, m=None, loc=(0, 0, 0), coll=None, smooth_=True):
    """Gitter (size=(w,d)) mit Höhenfunktion hfn(x, y) in lokalen Koordinaten."""
    w, d = size
    nx, ny = res
    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = -w / 2 + w * i / nx
            y = -d / 2 + d * j / ny
            verts.append((x, y, hfn(x, y)))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    ob = mesh_obj(name, verts, faces, m, smooth_, coll)
    ob.location = loc
    return ob


def join(objs, name):
    ctx = bpy.context
    for o in ctx.selected_objects:
        o.select_set(False)
    for o in objs:
        o.select_set(True)
    ctx.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


def apply_tf(ob):
    """Transformation in die Geometrie übernehmen (ohne Operator)."""
    me = ob.data
    me.transform(ob.matrix_basis)
    ob.matrix_basis = Matrix()
    return ob


# ---------------------------------------------------------------- Keyframes backen
def bake(ob, frames, mats):
    """Weltmatrizen pro Bild als lineare Keys (Ort + Quaternion + Skalierung)."""
    ob.rotation_mode = 'QUATERNION'
    ob.animation_data_create()
    act = bpy.data.actions.new(ob.name + '_act')
    ob.animation_data.action = act
    locs, quats, scs = [], [], []
    prev = None
    for M in mats:
        l, q, s = M.decompose()
        if prev is not None and prev.dot(q) < 0:
            q = -q
        prev = q
        locs.append(l)
        quats.append(q)
        scs.append(s)
    n = len(frames)

    def put(path, idx, vals):
        fc = act.fcurves.new(path, index=idx)
        fc.keyframe_points.add(n)
        co = []
        for f, v in zip(frames, vals):
            co += [f, v]
        fc.keyframe_points.foreach_set('co', co)
        fc.keyframe_points.foreach_set('interpolation', [1] * n)  # LINEAR
        fc.update()
    for i in range(3):
        put('location', i, [l[i] for l in locs])
    for i in range(4):
        put('rotation_quaternion', i, [q[i] for q in quats])
    if any(abs(s[0] - 1) > 1e-4 or abs(s[1] - 1) > 1e-4 or abs(s[2] - 1) > 1e-4 for s in scs):
        for i in range(3):
            put('scale', i, [s[i] for s in scs])


def bake_value(owner, path, frames, vals, idx=-1):
    """Beliebige Eigenschaft (z. B. Shape-Key-Wert, Lichtstärke) als lineare Keys."""
    ad = owner.animation_data or owner.animation_data_create()
    if ad.action is None:
        ad.action = bpy.data.actions.new(getattr(owner, 'name', 'x') + '_act')
    act = ad.action
    if idx >= 0:
        fc = act.fcurves.new(path, index=idx)
    else:
        fc = act.fcurves.new(path)
    n = len(frames)
    fc.keyframe_points.add(n)
    co = []
    for f, v in zip(frames, vals):
        co += [f, v]
    fc.keyframe_points.foreach_set('co', co)
    fc.keyframe_points.foreach_set('interpolation', [1] * n)
    fc.update()


def key_vis(ob, f, on):
    ob.hide_render = not on
    ob.keyframe_insert('hide_render', frame=f)
    for fc in ob.animation_data.action.fcurves:
        if fc.data_path == 'hide_render':
            for k in fc.keyframe_points:
                k.interpolation = 'CONSTANT'


# ---------------------------------------------------------------- Rahmen-Hilfen
def T(x, y, z):
    return Matrix.Translation((x, y, z))


def R(rx=0, ry=0, rz=0):
    return Euler((rx * D2R, ry * D2R, rz * D2R), 'XYZ').to_matrix().to_4x4()


def frame_from(pos, z_axis, x_hint):
    """Rahmen mit Ursprung pos, lokale +Z = z_axis, X möglichst nah an x_hint."""
    z = Vector(z_axis).normalized()
    x = Vector(x_hint)
    x = (x - z * x.dot(z))
    if x.length < 1e-6:
        x = Vector((1, 0, 0)) if abs(z.x) < .9 else Vector((0, 1, 0))
        x = (x - z * x.dot(z))
    x.normalize()
    y = z.cross(x)
    M = Matrix((x, y, z)).transposed().to_4x4()
    M.translation = pos
    return M


# ---------------------------------------------------------------- Figur
SKIN_TONES = ['#C08A63', '#A87452', '#D2A27B', '#8A5A3C', '#E0B48E']

# Maße (m)
HIP_H = .95
SPINE = .55
NECK = .07
UPPER = .29
FORE = .26
THIGH = .44
SHIN = .44
SH_X = .19
HIP_X = .09


def _blend(a, b, k):
    if isinstance(a, (int, float)):
        return lerp(a, b, k)
    if isinstance(a, (tuple, list)):
        return type(a)(_blend(x, y, k) for x, y in zip(a, b))
    if isinstance(a, dict):
        out = dict(a)
        for kk in b:
            if kk in a:
                out[kk] = _blend(a[kk], b[kk], k)
            else:
                out[kk] = b[kk]
        return out
    return b if k > .5 else a


def blend(a, b, k):
    return _blend(a, b, clamp(k))


# Grundposen. Winkel in Grad. armX: ('fk', (sh_rx, sh_ry, sh_rz), elbow) oder ('ik', (x, y, z) im Rumpfraum, pole)
STAND = dict(hip=HIP_H, root=(0, 0, 0), yaw=0, pelvis=(0, 0, 0), spine=(0, 0, 0), neck=(0, 0, 0),
             armL=('fk', (4, 0, 6), -8), armR=('fk', (4, 0, -6), -8),
             palmL=(1, 0, 0), palmR=(-1, 0, 0),
             legL=((0, 0, 1.5), 2, 0), legR=((0, 0, -1.5), 2, 0), kneel=0.0, sit=0.0)


def P(**kw):
    d = dict(STAND)
    d.update(kw)
    return d


def walk(phase, amt=1.0, stride=17):
    """Gangzyklus: liefert Bein-/Armwinkel und Wippen."""
    s = math.sin(phase)
    c = math.cos(phase)
    a = amt
    kL = max(0, -c) * 28 * a + 3
    kR = max(0, c) * 28 * a + 3
    return dict(
        legL=((-s * stride * a, 0, 1.5), kL, s * 8 * a),
        legR=((s * stride * a, 0, -1.5), kR, -s * 8 * a),
        hip=HIP_H - abs(c) * .025 * a,
        pelvis=(0, 0, s * 4 * a),
        spine=(3 * a, 0, -s * 3 * a),
        swing=s,
    )


ARM_REST_L = ('ik', (.23, -.07, -.02), 'down')
ARM_REST_R = ('ik', (-.23, -.07, -.02), 'down')


def ember_hold(side='R', h=0.0):
    """Hand vor der Brust, Handfläche nach oben."""
    x = -.13 if side == 'R' else .13
    return ('ik', (x, -.30, .22 + h), 'down')


class Figure:
    """Starre Körperteile, Vorwärtskinematik in Python, pro Bild als Weltmatrizen gebacken."""

    def __init__(self, name, style='bro', skin='#B98560', shirt='#F2EEE6', pants='#2A2F45', hair='#1B1410',
                 coll=None, scale=1.0, kufi=True, beard=True, hairstyle='short', phone=False, screen='#7FB8FF'):
        self.name = name
        self.style = style
        self.scale = scale
        self.parts = {}
        self.coll = coll
        wm = mat('robe', '#EFEAE1', rough=.75, sheen=.4)
        sk = mat('skin_' + skin, skin, rough=.55, sheen=.2)
        dark = mat('beard', '#2A1D16', rough=.9)
        shoe = mat('shoe', '#2B2522', rough=.7)
        if style == 'bro':
            top = wm
            legm = wm
        else:
            top = mat('shirt_' + shirt, shirt, rough=.8)
            legm = mat('pants_' + pants, pants, rough=.8)
        c = coll
        # Rumpf (Ursprung Becken, +Z nach oben)
        prof = [(0, -.06), (.15, -.05), (.17, .08), (.185, .3), (.2, .44), (.17, .52), (.09, .56), (0, .565)]
        self.parts['torso'] = lathe(name + '_torso', prof, 20, top, sx=1.12, sy=.72, coll=c)
        # Kopf (Ursprung Halsansatz)
        hd = sphere(name + '_head', .112, sk, loc=(0, 0, .15), scale=(.92, .97, 1.08), coll=c)
        neck = cyl(name + '_neck', .045, .12, loc=(0, 0, -.02), m=sk, segs=12, coll=c)
        bits = [hd, neck]
        if kufi:
            k = lathe(name + '_kufi', [(.105, .17), (.108, .21), (.09, .25), (.05, .272), (0, .278)], 20,
                      mat('kufi', '#F7F4EE', rough=.85), coll=c)
            bits.append(k)
        elif hairstyle != 'none':
            hcol = mat('hair_' + hair, hair, rough=.9)
            if hairstyle == 'cap':
                capm = mat('cap_' + shirt, shirt, rough=.8)
                hh = lathe(name + '_hair', [(.112, .15), (.116, .2), (.1, .25), (.055, .275), (0, .28)], 20, capm, coll=c)
                br = sphere(name + '_brim', .1, capm, loc=(0, -.09, .175), scale=(1, .9, .12), coll=c)
                bits += [hh, br]
            elif hairstyle == 'long':
                hh = lathe(name + '_hair', [(.07, .02), (.12, .08), (.122, .17), (.105, .25), (.06, .28), (0, .285)], 20, hcol, coll=c)
                hh.location.y = .02
                bits.append(hh)
            else:
                hh = lathe(name + '_hair', [(.114, .15), (.118, .2), (.1, .25), (.06, .27), (0, .275)], 20, hcol, coll=c)
                hh.location.y = .008
                bits.append(hh)
        if beard:
            bd = sphere(name + '_beard', .078, dark, loc=(0, -.048, .07), scale=(1.02, .72, .82), coll=c)
            bits.append(bd)
        for b in bits:
            apply_tf(b)
        self.parts['head'] = join(bits, name + '_headJ')
        # Arme
        for s in 'LR':
            self.parts['up' + s] = capsule(name + '_up' + s, UPPER, .058, .052, top, coll=c)
            self.parts['fo' + s] = capsule(name + '_fo' + s, FORE, .05, .046 if style == 'bro' else .04,
                                           top if style == 'bro' else sk, coll=c)
            hand = sphere(name + '_hand' + s, .05, sk, loc=(0, 0, -.06), scale=(.9, .5, 1.25), coll=c)
            th = sphere(name + '_th' + s, .022, sk, loc=(.035 if s == 'L' else -.035, -.02, -.04), scale=(1, 1, 1.6), coll=c)
            apply_tf(hand)
            apply_tf(th)
            self.parts['hand' + s] = join([hand, th], name + '_handJ' + s)
        if phone:
            ph = box(name + '_phone', (.07, .012, .14), m=mat('phone', '#101015', rough=.3), coll=c)
            scr = plane(name + '_scr', .062, .128, loc=(0, -.0065, 0), rot=(math.pi / 2, 0, 0),
                        m=emission_mat('screen_' + screen, screen, 6.0), coll=c)
            apply_tf(scr)
            self.parts['phone'] = join([ph, scr], name + '_phoneJ')
        # Beine
        for s in 'LR':
            self.parts['th' + s] = capsule(name + '_thigh' + s, THIGH, .085, .07, legm, coll=c)
            self.parts['sh' + s] = capsule(name + '_shin' + s, SHIN, .065, .05, legm, coll=c)
            ft = sphere(name + '_foot' + s, .05, shoe, loc=(0, -.06, -.03), scale=(.85, 2.0, .6), coll=c)
            apply_tf(ft)
            self.parts['ft' + s] = ft
        if style == 'bro':
            self._skirt(wm)

    # Gewand-Rock mit Formschlüsseln (stehen / knien / sitzen)
    def _skirt(self, m):
        segs, rings = 24, 18

        def ring_pts(C, X, Y, rx, ry):
            pts = []
            for i in range(segs):
                a = 2 * math.pi * i / segs
                pts.append(C + X * (rx * math.cos(a)) + Y * (ry * math.sin(a)))
            return pts

        def tube(center, radii):
            vs = []
            for j in range(rings + 1):
                s = j / rings
                C = Vector(center(s))
                e = 1e-3
                tng = (Vector(center(min(1, s + e))) - Vector(center(max(0, s - e)))).normalized()
                X = Vector((1, 0, 0))
                Y = tng.cross(X).normalized()
                rx, ry = radii(s)
                vs += ring_pts(C, X, Y, rx, ry)
            return vs

        def bez(pts, s):
            # Catmull-Rom entlang Punktliste
            n = len(pts) - 1
            x = s * n
            i = min(int(x), n - 1)
            u = x - i
            p0 = Vector(pts[max(i - 1, 0)])
            p1 = Vector(pts[i])
            p2 = Vector(pts[i + 1])
            p3 = Vector(pts[min(i + 2, n)])
            return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)

        top = .1
        stand_c = lambda s: (0, 0, top - s * (HIP_H + top - .03))
        stand_r = lambda s: (lerp(.175, .25, s ** .8), lerp(.125, .2, s ** .8))
        # kniend: Oberschenkel senkrecht, Unterschenkel nach hinten am Boden (Becken bei ~.50 m)
        kn_pts = [(0, 0, top), (0, -.01, -.18), (0, -.02, -.38), (0, .08, -.48), (0, .3, -.5), (0, .46, -.5)]
        kneel_c = lambda s: tuple(bez(kn_pts, s))
        kneel_r = lambda s: (lerp(.175, .23, s), lerp(.125, .09, s))
        # sitzend (auf den Fersen, Becken bei ~.30 m)
        st_pts = [(0, 0, top), (0, -.16, .0), (0, -.4, -.02), (0, -.53, -.12), (0, -.55, -.26)]
        sit_c = lambda s: tuple(bez(st_pts, s))
        sit_r = lambda s: (lerp(.19, .27, s), lerp(.14, .1, s))
        V0 = tube(stand_c, stand_r)
        faces = []
        for j in range(rings):
            for i in range(segs):
                a = j * segs + i
                b = j * segs + (i + 1) % segs
                faces.append((a, b, b + segs, a + segs))
        ob = mesh_obj(self.name + '_skirt', V0, faces, m, True, self.coll)
        ob.shape_key_add(name='Basis')
        for nm, cf, rf in (('kneel', kneel_c, kneel_r), ('sit', sit_c, sit_r)):
            sk = ob.shape_key_add(name=nm)
            V = tube(cf, rf)
            for i, v in enumerate(V):
                sk.data[i].co = v
        self.parts['skirt'] = ob

    # ----- Kinematik
    def solve(self, p):
        """Pose → Weltmatrizen aller Teile (+ wichtige Punkte)."""
        sc = self.scale
        x, y, z = p['root']
        Root = T(x, y, z) @ R(0, 0, p['yaw']) @ Matrix.Scale(sc, 4)
        Pel = Root @ T(0, 0, p['hip']) @ R(*p['pelvis'])
        Sp = Pel @ R(*p['spine'])
        Nk = Sp @ T(0, 0, SPINE) @ R(*p['neck'])
        out = {'torso': Sp, 'head': Nk @ T(0, 0, NECK * .2)}
        pts = {}
        for s, sx in (('L', SH_X), ('R', -SH_X)):
            ShB = Sp @ T(sx, 0, SPINE - .05)
            arm = p['arm' + s]
            if arm[0] == 'fk':
                rx, ry, rz = arm[1]
                U = ShB @ R(rx, ry, rz)
                E = U @ T(0, 0, -UPPER) @ R(arm[2], 0, 0)
                Wp = (E @ T(0, 0, -FORE)).translation
                fdir = (E.to_3x3() @ Vector((0, 0, -1))).normalized()
            else:
                # ('ik', p, pole): p im Rumpfraum · ('ikr', p): im Figurenraum (Boden, ohne Rumpfneigung) · ('ikw', p): Welt
                Wt = Vector(arm[1]) if arm[0] == 'ikw' else (Root @ Vector(arm[1]) if arm[0] == 'ikr' else Sp @ Vector(arm[1]))
                S0 = ShB.translation
                d = Wt - S0
                L = d.length
                a, b = UPPER * sc, FORE * sc
                L = clamp(L, abs(a - b) + 1e-3, a + b - 1e-3)
                dn = d.normalized()
                # Ellbogen nach außen/unten/hinten
                side = (Sp.to_3x3() @ Vector((1 if s == 'L' else -1, 0, 0))).normalized()
                pole = {'down': Vector((0, 0, -1)), 'out': side, 'back': (Sp.to_3x3() @ Vector((0, 1, 0)))}[arm[2]] \
                    if isinstance(arm[2], str) else Vector(arm[2])
                pole = (pole * .7 + side * .45)
                pp = (pole - dn * pole.dot(dn))
                if pp.length < 1e-5:
                    pp = side - dn * side.dot(dn)
                pp.normalize()
                ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1)
                ang = math.acos(ca)
                Ep = S0 + dn * (a * math.cos(ang)) + pp * (a * math.sin(ang))
                Wp = S0 + dn * L
                xh = Sp.to_3x3() @ Vector((1, 0, 0))
                U = frame_from(S0, -(Ep - S0), xh) @ Matrix.Scale(sc, 4)
                E = frame_from(Ep, -(Wp - Ep), xh) @ Matrix.Scale(sc, 4)
                fdir = (Wp - Ep).normalized()
            out['up' + s] = U
            out['fo' + s] = E
            # Hand: Handfläche (lokal -Y) zeigt in Richtung palm (Rumpfraum)
            palm = (Sp.to_3x3() @ Vector(p['palm' + s])).normalized()
            Yl = -(palm - fdir * palm.dot(fdir))
            if Yl.length < 1e-5:
                Yl = Vector((0, 1, 0))
            Yl.normalize()
            Zl = -fdir
            Xl = Yl.cross(Zl)
            Hm = Matrix((Xl, Yl, Zl)).transposed().to_4x4()
            Hm.translation = Wp
            out['hand' + s] = Hm @ Matrix.Scale(sc, 4)
            pts['palm' + s] = Wp + fdir * .07 * sc - Yl * .03 * sc
            pts['hand' + s] = Wp + fdir * .06 * sc
        for s, hx in (('L', HIP_X), ('R', -HIP_X)):
            hip, knee, ank = p['leg' + s]
            Hh = Pel @ T(hx, 0, -.03) @ R(*hip)
            K = Hh @ T(0, 0, -THIGH) @ R(knee, 0, 0)
            A = K @ T(0, 0, -SHIN) @ R(ank, 0, 0)
            out['th' + s] = Hh
            out['sh' + s] = K
            out['ft' + s] = A
        out['skirt'] = Pel
        pts['chest'] = (Sp @ Vector((0, -.15, .38)))
        pts['head'] = (Nk @ Vector((0, 0, .15)))
        self.pts = pts
        return out

    def animate(self, pose_fn, f0, f1, step=1):
        frames = list(range(int(f0), int(f1) + 1, step))
        if frames[-1] != int(f1):
            frames.append(int(f1))
        mats = {k: [] for k in self.parts}
        kn, si = [], []
        self.track = []
        for f in frames:
            p = pose_fn(f / FPS)
            o = self.solve(p)
            for k in self.parts:
                if k == 'phone':
                    h = o['hand' + p.get('phone', 'R')]
                    mats[k].append(h @ T(0, -.032, -.085))
                elif k[:2] in ('th', 'sh') and p.get('legs', 1.0) < 1.0:
                    mats[k].append(o[k] @ Matrix.Scale(max(.02, p.get('legs', 1.0)), 4))
                else:
                    mats[k].append(o[k])
            kn.append(p.get('kneel', 0))
            si.append(p.get('sit', 0))
            self.track.append((f, dict(self.pts)))
        for k, ob in self.parts.items():
            bake(ob, frames, mats[k])
        if 'skirt' in self.parts:
            keys = self.parts['skirt'].data.shape_keys
            bake_value(keys, 'key_blocks["kneel"].value', frames, kn)
            bake_value(keys, 'key_blocks["sit"].value', frames, si)

    def point(self, t, name):
        """Punkt (z. B. 'palmR') zur Zeit t aus der letzten Animation (linear interpoliert)."""
        f = F(t)
        tr = self.track
        if f <= tr[0][0]:
            return tr[0][1][name]
        if f >= tr[-1][0]:
            return tr[-1][1][name]
        lo, hi = 0, len(tr) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if tr[mid][0] <= f:
                lo = mid
            else:
                hi = mid
        fa, fb = tr[lo][0], tr[hi][0]
        k = (f - fa) / (fb - fa) if fb > fa else 0
        return tr[lo][1][name].lerp(tr[hi][1][name], k)


# ---------------------------------------------------------------- Glut
def ember(name, r=.05, coll=None, light=True, energy=30.0, seed=1.0):
    """Glühende Kohle: unregelmäßige Form, Krusten + leuchtende Risse, Punktlicht."""
    ob = sphere(name, r, None, segs=40, rings=24, coll=coll)
    ob.scale = (1.15, .95, .78)
    apply_tf(ob)
    md = ob.modifiers.new('disp', 'DISPLACE')
    tx = bpy.data.textures.new(name + '_tx', 'VORONOI')
    tx.noise_scale = .55 * r
    tx.distance_metric = 'DISTANCE'
    md.texture = tx
    md.texture_coords = 'LOCAL'
    md.strength = r * .45
    md.mid_level = .55
    md2 = ob.modifiers.new('disp2', 'DISPLACE')
    tx2 = bpy.data.textures.new(name + '_tx2', 'CLOUDS')
    tx2.noise_scale = .9 * r
    md2.texture = tx2
    md2.texture_coords = 'LOCAL'
    md2.strength = r * .25
    m = bpy.data.materials.new(name + '_mat')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.voronoi_dimensions = '4D'
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = 1.7 / r
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])
    vor.inputs['W'].default_value = seed
    ns = nt.nodes.new('ShaderNodeTexNoise')
    ns.noise_dimensions = '4D'
    ns.inputs['Scale'].default_value = 1.1 / r
    ns.inputs['W'].default_value = seed
    nt.links.new(tc.outputs['Object'], ns.inputs['Vector'])
    # Risse: kleine Distanz zur Kante → hell
    cr = nt.nodes.new('ShaderNodeMapRange')
    cr.inputs['From Min'].default_value = 0.0
    cr.inputs['From Max'].default_value = .07
    cr.inputs['To Min'].default_value = 1.0
    cr.inputs['To Max'].default_value = 0.0
    nt.links.new(vor.outputs['Distance'], cr.inputs['Value'])
    add = nt.nodes.new('ShaderNodeMath')
    add.operation = 'ADD'
    nt.links.new(cr.outputs[0], add.inputs[0])
    nm = nt.nodes.new('ShaderNodeMapRange')
    nm.inputs['From Min'].default_value = .45
    nm.inputs['From Max'].default_value = .75
    nm.inputs['To Max'].default_value = .55
    nt.links.new(ns.outputs['Fac'], nm.inputs['Value'])
    nt.links.new(nm.outputs[0], add.inputs[1])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, srgb('#1A0703')
    el[1].position, el[1].color = 1.0, srgb('#FFF1B0')
    e2 = el.new(.35)
    e2.color = srgb('#8A1A04')
    e3 = el.new(.65)
    e3.color = srgb('#FF6A10')
    nt.links.new(add.outputs[0], ramp.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(ramp.outputs[0], em.inputs[0])
    pw = nt.nodes.new('ShaderNodeMath')
    pw.operation = 'MULTIPLY'
    pw.inputs[1].default_value = 9.0
    nt.links.new(add.outputs[0], pw.inputs[0])
    nt.links.new(pw.outputs[0], em.inputs[1])
    nt.links.new(em.outputs[0], out.inputs[0])
    ob.data.materials.append(m)
    ob['vor'] = vor.name
    ob['ns'] = ns.name
    ob['pw'] = pw.name
    lt = None
    if light:
        ld = bpy.data.lights.new(name + '_light', 'POINT')
        ld.color = (1.0, .42, .12)
        ld.energy = energy
        ld.shadow_soft_size = r * 1.2
        ld.use_shadow = False
        lt = bpy.data.objects.new(name + '_L', ld)
        link(lt, coll)
        lt.parent = ob
    return ob, lt, m


def ember_flicker(ob, lt, m, f0, f1, power_fn=lambda t: 1.0, base_energy=30.0, glow=9.0, speed=.35):
    nt = m.node_tree
    vor = nt.nodes[ob['vor']]
    ns = nt.nodes[ob['ns']]
    pw = nt.nodes[ob['pw']]
    frames = list(range(int(f0), int(f1) + 1))
    ws = [f / FPS * speed for f in frames]
    bake_value(nt, f'nodes["{vor.name}"].inputs[1].default_value', frames, ws)
    bake_value(nt, f'nodes["{ns.name}"].inputs[1].default_value', frames, [w * 1.7 for w in ws])
    pv = []
    ev = []
    for f in frames:
        t = f / FPS
        k = power_fn(t)
        fl = 1 + .18 * noise1(t * 7.3, 3) + .08 * noise1(t * 23, 5)
        pv.append(glow * k * fl)
        ev.append(base_energy * k * fl)
    bake_value(nt, f'nodes["{pw.name}"].inputs[1].default_value', frames, pv)
    if lt:
        bake_value(lt.data, 'energy', frames, ev)


def sparks(name, emitter, f0, f1, count=150, life=36, size=.006, vel=(0, 0, .35), rnd=.25, grav=-.25, col='#FFB24A', coll=None, seed=3):
    """Funken als Partikel (kleine leuchtende Kugeln)."""
    inst = sphere(name + '_inst', size, emission_mat(name + '_em', col, 25.0), segs=8, rings=5, coll=coll)
    inst.hide_render = False
    inst.location = (0, 0, -1000)
    ps_mod = emitter.modifiers.new(name, 'PARTICLE_SYSTEM')
    ps = ps_mod.particle_system
    st = ps.settings
    st.count = count
    st.frame_start = f0
    st.frame_end = f1
    st.lifetime = life
    st.lifetime_random = .6
    st.emit_from = 'FACE'
    st.normal_factor = .1
    st.object_align_factor = vel
    st.factor_random = rnd
    st.effector_weights.gravity = grav
    st.brownian_factor = .15
    st.render_type = 'OBJECT'
    st.instance_object = inst
    st.particle_size = 1.0
    st.size_random = .6
    st.use_rotations = False
    ps.seed = seed
    emitter.show_instancer_for_render = True
    return ps


# ---------------------------------------------------------------- Hand-Nahaufnahme
class BigHand:
    """Große Hand (Handfläche nach oben) mit gegliederten Fingern; Faust per curl-Funktion."""

    def __init__(self, name='H', skin='#C08A63', coll=None, sleeve=True):
        sk = mat('bigskin', skin, rough=.5, sheen=.35, spec=.4)
        self.name = name
        self.objs = {}
        palm = sphere(name + '_palm', .5, sk, segs=32, rings=20, coll=coll)
        palm.scale = (1.0, 1.15, .32)
        apply_tf(palm)
        self.objs['palm'] = palm
        # Finger: (Wurzel x, y, Längen, Radius, Spreizung)
        self.fdef = {
            'index': ((.33, .5), (.27, .2, .17), .095, -6),
            'middle': ((.1, .56), (.3, .22, .18), .1, -1),
            'ring': ((-.13, .52), (.28, .2, .16), .095, 4),
            'pinky': ((-.33, .42), (.21, .16, .13), .08, 10),
            'thumb': ((.46, -.05), (.26, .2), .11, -48),
        }
        for fn, (_, ls, r, _) in self.fdef.items():
            for i, l in enumerate(ls):
                self.objs[f'{fn}{i}'] = capsule(f'{name}_{fn}{i}', l, r * (1 - .08 * i), r * (.92 - .08 * i), sk, segs=16, coll=coll)
        if sleeve:
            wm = mat('robe', '#EFEAE1', rough=.75, sheen=.4)
            arm = capsule(name + '_fore', 1.8, .27, .31, sk, segs=28, coll=coll)
            cuff = lathe(name + '_cuff', [(.35, 0), (.39, .06), (.41, 1.4), (.4, 1.45), (0, 1.45)], 32, wm, coll=coll)
            self.objs['fore'] = arm
            self.objs['cuff'] = cuff

    def solve(self, base, curl, spread=1.0, thumb=None):
        """base: Weltmatrix der Hand (Handfläche +Z, Finger +Y). curl: 0 offen … 1 Faust."""
        out = {'palm': base}
        tc = curl if thumb is None else thumb
        for fn, (root, ls, r, spr) in self.fdef.items():
            if fn == 'thumb':
                M = base @ T(root[0], root[1], .02) @ R(0, 0, spr * spread * (1 - .55 * tc)) @ R(95 + 30 * tc, 0, 0) @ R(0, -40 * tc, 0)
                joint = 45 * tc
            else:
                M = base @ T(root[0], root[1], .05) @ R(0, 0, spr * spread * (1 - .8 * curl)) @ R(98 + 62 * curl, 0, 0)
                joint = 88 * curl
            for i, l in enumerate(ls):
                if i > 0:
                    M = M @ T(0, 0, -ls[i - 1]) @ R(joint, 0, 0)
                out[f'{fn}{i}'] = M
        if 'fore' in self.objs:
            out['fore'] = base @ T(0, -.45, -.05) @ R(-75.5, 0, 0)
            out['cuff'] = base @ T(0, -1.5, -.32) @ R(104.5, 0, 0)
        return out

    def animate(self, fn, f0, f1):
        frames = list(range(int(f0), int(f1) + 1))
        mats = {k: [] for k in self.objs}
        for f in frames:
            base, curl, spread, thumb = fn(f / FPS)
            o = self.solve(base, curl, spread, thumb)
            for k in self.objs:
                mats[k].append(o[k])
        for k, ob in self.objs.items():
            bake(ob, frames, mats[k])


# ---------------------------------------------------------------- Welt / Umgebung
def sky(top='#0B0B26', mid='#2A1E5C', hor='#7A4A7A', bottom='#0A0A18', stars=0.0, star_scale=380.0, strength=1.0, hor_h=0.0, sun=None):
    """Verlaufshimmel (nach Blickrichtung), optional Sterne und Sonnenscheibe."""
    w = bpy.data.worlds.new('sky')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1
    mr.inputs['From Max'].default_value = 1
    nt.links.new(sep.outputs[2], mr.inputs['Value'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    h0 = .5 + hor_h * .5
    el[0].position, el[0].color = 0.0, srgb(bottom)
    el[1].position, el[1].color = 1.0, srgb(top)
    a = el.new(h0 - .005)
    a.color = srgb(bottom)
    b = el.new(h0)
    b.color = srgb(hor)
    c = el.new(h0 + .16)
    c.color = srgb(mid)
    nt.links.new(mr.outputs[0], ramp.inputs[0])
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs[1].default_value = strength
    col = ramp.outputs[0]
    if stars > 0:
        vor = nt.nodes.new('ShaderNodeTexVoronoi')
        vor.inputs['Scale'].default_value = star_scale
        vor.inputs['Randomness'].default_value = 1.0
        nt.links.new(tc.outputs['Generated'], vor.inputs['Vector'])
        st = nt.nodes.new('ShaderNodeMapRange')
        st.inputs['From Min'].default_value = .06
        st.inputs['From Max'].default_value = .0
        nt.links.new(vor.outputs['Distance'], st.inputs['Value'])
        wn = nt.nodes.new('ShaderNodeTexWhiteNoise')
        nt.links.new(vor.outputs['Position'], wn.inputs['Vector'])
        gt = nt.nodes.new('ShaderNodeMath')
        gt.operation = 'GREATER_THAN'
        gt.inputs[1].default_value = .72
        nt.links.new(wn.outputs['Value'], gt.inputs[0])
        m1 = nt.nodes.new('ShaderNodeMath')
        m1.operation = 'MULTIPLY'
        nt.links.new(st.outputs[0], m1.inputs[0])
        nt.links.new(gt.outputs[0], m1.inputs[1])
        hz = nt.nodes.new('ShaderNodeMapRange')  # nur oberhalb des Horizonts
        hz.inputs['From Min'].default_value = h0 + .02
        hz.inputs['From Max'].default_value = h0 + .2
        hz.inputs['To Max'].default_value = stars * 4
        nt.links.new(mr.outputs[0], hz.inputs['Value'])
        m2 = nt.nodes.new('ShaderNodeMath')
        m2.operation = 'MULTIPLY'
        nt.links.new(m1.outputs[0], m2.inputs[0])
        nt.links.new(hz.outputs[0], m2.inputs[1])
        ad = nt.nodes.new('ShaderNodeMixRGB')
        ad.blend_type = 'ADD'
        ad.inputs[0].default_value = 1.0
        nt.links.new(col, ad.inputs[1])
        cm = nt.nodes.new('ShaderNodeCombineXYZ')
        for i in range(3):
            nt.links.new(m2.outputs[0], cm.inputs[i])
        nt.links.new(cm.outputs[0], ad.inputs[2])
        col = ad.outputs[0]
    nt.links.new(col, bg.inputs[0])
    nt.links.new(bg.outputs[0], out.inputs[0])
    return w


def camera(loc, target, lens=35, name='Cam', dof=None):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = 36
    cd.clip_start = .05
    cd.clip_end = 600
    ob = bpy.data.objects.new(name, cd)
    link(ob)
    bpy.context.scene.camera = ob
    ob.location = loc
    look_at(ob, target)
    if dof:
        cd.dof.use_dof = True
        cd.dof.focus_distance = dof[0]
        cd.dof.aperture_fstop = dof[1]
    return ob


def look_at(ob, target, roll=0.0):
    d = Vector(target) - Vector(ob.location)
    q = d.to_track_quat('-Z', 'Y')
    ob.rotation_mode = 'XYZ'
    ob.rotation_euler = (q.to_matrix().to_4x4() @ R(0, 0, roll)).to_euler()


def cam_path(cam, f0, f1, fn, lens_fn=None, focus_fn=None):
    """fn(t) → (pos, target[, roll]); pro Bild gebacken."""
    frames = list(range(int(f0), int(f1) + 1))
    mats, lens, foc = [], [], []
    for f in frames:
        r = fn(f / FPS)
        pos, tgt = Vector(r[0]), Vector(r[1])
        roll = r[2] if len(r) > 2 else 0.0
        q = (tgt - pos).to_track_quat('-Z', 'Y')
        M = q.to_matrix().to_4x4() @ R(0, 0, roll)
        M.translation = pos
        mats.append(M)
        if lens_fn:
            lens.append(lens_fn(f / FPS))
        if focus_fn:
            foc.append(focus_fn(f / FPS))
    bake(cam, frames, mats)
    if lens_fn:
        bake_value(cam.data, 'lens', frames, lens)
    if focus_fn:
        bake_value(cam.data, 'dof.focus_distance', frames, foc)
    cam['_track'] = 1
    CAMTRACK.clear()
    for i, f in enumerate(frames):
        CAMTRACK[f] = (mats[i], lens[i] if lens_fn else cam.data.lens)
    return frames, mats


CAMTRACK = {}


def project(cam, f, p):
    """Weltpunkt → Pixel (1080×1920) im Bild f (nach cam_path)."""
    from bpy_extras.object_utils import world_to_camera_view
    M, lens = CAMTRACK[f]
    cam.matrix_world = M
    cam.data.lens = lens
    co = world_to_camera_view(bpy.context.scene, cam, Vector(p))
    return [round(co.x * 1080, 1), round((1 - co.y) * 1920, 1), round(co.z, 3)]


def sun_light(rot, energy=2.0, color=(1, .95, .9), angle=3.0, name='Sun'):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = energy
    ld.color = color
    ld.angle = angle * D2R
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.rotation_euler = [r * D2R for r in rot]
    return ob


def point_light(loc, energy=100, color=(1, 1, 1), size=.2, name='PL'):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = size
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    return ob


def area_light(loc, rot, size, energy, color=(1, 1, 1), name='AL'):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = color
    ld.size = size
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    ob.rotation_euler = [r * D2R for r in rot]
    return ob


def city(x0, x1, y0, y1, seed=1, hmin=4, hmax=30, step=4.0, fog=None, wall='#17163A', lit=('#FFD58A', '#9FD3FF', '#FFB36B'), density=.3, neon=True, coll=None, gap=.6, z0=0.0):
    rnd = random.Random(seed)
    m = window_mat(f'win{seed}', wall=wall, lit=lit, density=density, strength=2.2, seed=seed)
    if fog:
        add_fog(m, *fog)
    objs = []
    neon_cols = ['#FF3FA4', '#29E0FF', '#B05CFF', '#FFB13D', '#4DFF9A']
    y = y0
    while y < y1:
        x = x0
        dep = rnd.uniform(step * .6, step * 1.2)
        while x < x1:
            w = rnd.uniform(step * .6, step * 1.3)
            far = (y - y0) / max(1e-3, y1 - y0)
            h = rnd.uniform(hmin, hmax) * (.6 + .8 * far) * (1.4 if rnd.random() < .1 else 1)
            b = box(f'bld{seed}_{len(objs)}', (w - gap, dep - gap, h), loc=(x + w / 2, y + dep / 2, z0 + h / 2), m=m, coll=coll)
            objs.append(b)
            if neon and rnd.random() < .18:
                nm = emission_mat('neon' + str(len(objs) % 5), neon_cols[len(objs) % 5], 8.0)
                sw, sh = rnd.uniform(.8, 2.2), rnd.uniform(.3, .7)
                plane(f'neon{seed}_{len(objs)}', sw, sh, loc=(x + w / 2, y + gap / 2 - .02, z0 + rnd.uniform(2, max(2.5, min(h - 1, 8)))),
                      rot=(math.pi / 2, 0, 0), m=nm, coll=coll)
            x += w
        y += dep
    return objs


def mosque(loc=(0, 0, 0), s=1.0, coll=None, glow=3.0, fog=None):
    wall = mat('mosque_wall', '#E9E2D4', rough=.7)
    dome = mat('mosque_dome', '#DCD3C2', rough=.45, spec=.5)
    gold = emission_mat('gold_em', '#FFC766', 6.0)
    win_m = emission_mat('mosque_win', '#FFC97A', glow)
    if fog:
        add_fog(wall, *fog)
        add_fog(dome, *fog)
    x, y, z = loc
    parts = []
    parts.append(box('m_base', (8 * s, 7 * s, 4 * s), loc=(x, y, z + 2 * s), m=wall, coll=coll))
    parts.append(cyl('m_drum', 2.6 * s, 1.2 * s, loc=(x, y, z + 4 * s), m=wall, segs=32, coll=coll))
    d = sphere('m_dome', 2.7 * s, dome, loc=(x, y, z + 5.2 * s), scale=(1, 1, 1.12), segs=32, rings=16, coll=coll)
    parts.append(d)
    parts.append(cyl('m_fin', .06 * s, 1.0 * s, loc=(x, y, z + 8.2 * s), m=gold, segs=8, coll=coll))
    for i in range(5):  # Fensterbögen
        xx = x + (-2.8 + i * 1.4) * s
        plane(f'm_win{i}', .55 * s, 1.4 * s, loc=(xx, y - 3.52 * s, z + 2.2 * s), rot=(math.pi / 2, 0, 0), m=win_m, coll=coll)
        sphere(f'm_winT{i}', .275 * s, win_m, loc=(xx, y - 3.52 * s, z + 2.9 * s), scale=(1, .05, 1), segs=12, rings=6, coll=coll)
    plane('m_door', 1.2 * s, 2.2 * s, loc=(x, y - 3.53 * s, z + 1.1 * s), rot=(math.pi / 2, 0, 0), m=win_m, coll=coll)
    for sx in (-1, 1):  # Minarette
        mx = x + sx * 5.2 * s
        parts.append(cyl(f'm_min{sx}', .45 * s, 11 * s, loc=(mx, y - 2.5 * s, z), m=wall, segs=16, coll=coll))
        parts.append(cyl(f'm_bal{sx}', .7 * s, .3 * s, loc=(mx, y - 2.5 * s, z + 8.5 * s), m=wall, segs=16, coll=coll))
        plane(f'm_minw{sx}', .25 * s, .6 * s, loc=(mx, y - 2.96 * s, z + 6 * s), rot=(math.pi / 2, 0, 0), m=win_m, coll=coll)
        parts.append(cyl(f'm_cone{sx}', .45 * s, 1.8 * s, loc=(mx, y - 2.5 * s, z + 11 * s), m=dome, segs=16, r2=0.0, coll=coll))
        cyl(f'm_tip{sx}', .03 * s, .6 * s, loc=(mx, y - 2.5 * s, z + 12.8 * s), m=gold, segs=6, coll=coll)
    # Halbmond oben auf der Kuppel
    cres = crescent('m_cres', .5 * s, gold, coll)
    cres.location = (x, y, z + 9.4 * s)
    cres.rotation_euler = (math.pi / 2, 0, 0)
    pl = point_light((x, y - 6 * s, z + 2 * s), 400 * s * s, (1, .75, .45), 2 * s, 'm_glow')
    return parts


def crescent(name, r, m, coll=None, cut=.78, off=.32, n=40):
    vs = []
    for i in range(n + 1):  # äußerer Bogen
        a = math.pi * .5 + math.pi * i / n * 1.0
        a = -math.pi * .5 + 2 * math.pi * i / n
        vs.append((r * math.cos(a), r * math.sin(a)))
    pts = []
    for (px, py) in vs:
        dx = px - off * r
        if dx * dx + py * py >= (cut * r) ** 2:
            pts.append((px, py))
    # einfach: Kreis minus versetzter Kreis via Polygonzug
    outer = [(r * math.cos(a), r * math.sin(a)) for a in [math.pi * (.5 + .9 * (i / n - .5) * 2 * .5 + 0) for i in range(n + 1)]]
    th0 = math.acos(clamp((r * r - (cut * r) ** 2 + (off * r) ** 2) / (2 * r * off * r), -1, 1))
    outer = [(r * math.cos(a), r * math.sin(a)) for a in [th0 + (2 * math.pi - 2 * th0) * i / n for i in range(n + 1)]]
    # innerer Bogen (versetzter Kreis), Endpunkte gleich
    ex, ey = outer[-1]
    sx_, sy_ = outer[0]
    a1 = math.atan2(ey, ex - off * r)
    a0 = math.atan2(sy_, sx_ - off * r)
    if a0 < a1:
        a0 += 2 * math.pi
    inner = [(off * r + cut * r * math.cos(a), cut * r * math.sin(a)) for a in [a1 + (a0 - a1) * i / n for i in range(1, n)]]
    poly = outer + inner
    verts = [(x, y, 0) for x, y in poly]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [list(range(len(verts)))])
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(m)
    link(ob, coll)
    sol = ob.modifiers.new('sol', 'SOLIDIFY')
    sol.thickness = r * .15
    return ob


def tree(loc, s=1.0, seed=2, coll=None, leaf='#4E8A3A', leaf2='#6FA84A', trunk='#5A3E2A'):
    rnd = random.Random(seed)
    tm = mat('trunk', trunk, rough=.9)
    lm = mat('leaf' + leaf, leaf, rough=.7, sheen=.5)
    lm2 = mat('leaf' + leaf2, leaf2, rough=.7, sheen=.5)
    x, y, z = loc
    cyl('tr_trunk', .18 * s, 3.2 * s, loc=(x, y, z), m=tm, segs=12, r2=.11 * s, coll=coll)
    for i, (bx, by, bz, br) in enumerate([(.0, 0, 3.6, 1.5), (-.9, .2, 3.1, 1.0), (.9, -.1, 3.2, 1.05), (.3, .4, 4.4, 1.05), (-.5, -.3, 4.2, .95)]):
        o = sphere(f'tr_leaf{i}', br * s, lm if i % 2 == 0 else lm2, loc=(x + bx * s, y + by * s, z + bz * s), segs=20, rings=12, coll=coll)
        md = o.modifiers.new('d', 'DISPLACE')
        tx = bpy.data.textures.new(f'trtx{seed}{i}', 'CLOUDS')
        tx.noise_scale = .5
        md.texture = tx
        md.strength = .35 * s
        md.mid_level = .5


def mountains(n, x0, x1, y, hmin, hmax, seed=3, m=None, coll=None, base=-2.0, sharp=1.0, depth=30.0):
    rnd = random.Random(seed)
    objs = []
    for i in range(n):
        cx = lerp(x0, x1, (i + rnd.random() * .6) / n)
        h = rnd.uniform(hmin, hmax)
        r = h * rnd.uniform(1.1, 1.8) / sharp
        prof = [(0, base)]
        k = 10
        for j in range(k + 1):
            u = j / k
            prof.append((r * (1 - u) ** 1.1 + .01, base + (h - base) * u))
        prof.append((0, h + .01))
        o = lathe(f'mt{seed}_{i}', prof, 9, m, sx=1.0, sy=.6, coll=coll, smooth_=False)
        o.location = (cx, y + rnd.uniform(-depth * .2, depth * .2), 0)
        o.rotation_euler = (0, 0, rnd.uniform(0, math.pi))
        md = o.modifiers.new('d', 'DISPLACE')
        tx = bpy.data.textures.new(f'mtx{seed}{i}', 'CLOUDS')
        tx.noise_scale = h * .4
        md.texture = tx
        md.strength = h * .12
        objs.append(o)
    return objs


def ground(name, size, m, z=0.0, coll=None):
    return plane(name, size, size, loc=(0, 0, z), m=m, coll=coll)


def export_track(path, data):
    import json
    with open(path, 'w') as fh:
        json.dump(data, fh)


def screen_pos(cam, p):
    """3D-Punkt → Bildkoordinate (Pixel, 1080×1920) für aktuelle Kameramatrix."""
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    co = world_to_camera_view(sc, cam, Vector(p))
    return [co.x * 1080, (1 - co.y) * 1920, co.z]
