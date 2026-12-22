"""GAME LOOK for the bubble-wrap sets: stylised game-art materials (planks, tiles, bricks, striped wallpaper, clean painted
surfaces with baked-looking contact AO), bevelled edges on every mesh, soft warm game lighting with window sun shafts,
and set dressing (shelves with jars, posters, plants, boxes, pipes, rugs, lamps). Nothing here moves characters or prop points."""
import math, random
import bpy
from mathutils import Vector
from blender_look import materials as M, scatter as S, lights as LT

lin = M.lin
R = random.Random(7)


# ------------------------------------------------------------------ materials
def _new(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); return m, nt


def _rgb(nt, c):
    n = nt.nodes.new('ShaderNodeRGB'); n.outputs[0].default_value = (*lin(c), 1); return n.outputs[0]


def _mr(nt, src, a, b, c, d):
    r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = a; r.inputs[2].default_value = b; r.inputs[3].default_value = c; r.inputs[4].default_value = d
    nt.links.new(src, r.inputs[0]); return r.outputs[0]


def _mul(nt, col, fac):
    v = nt.nodes.new('ShaderNodeMix'); v.data_type = 'RGBA'; v.blend_type = 'MULTIPLY'; v.inputs[0].default_value = 1
    nt.links.new(col, v.inputs[6])
    if isinstance(fac, (int, float)):
        v.inputs[7].default_value = (fac, fac, fac, 1)
    else:
        c = nt.nodes.new('ShaderNodeCombineColor'); [nt.links.new(fac, c.inputs[i]) for i in range(3)]; nt.links.new(c.outputs[0], v.inputs[7])
    return v.outputs[2]


def _mix(nt, f, a, b):
    v = nt.nodes.new('ShaderNodeMix'); v.data_type = 'RGBA'; nt.links.new(f, v.inputs[0]); nt.links.new(a, v.inputs[6]); nt.links.new(b, v.inputs[7]); return v.outputs[2]


def _noise(nt, vec, scale, detail=3, rough=.5):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    nt.links.new(vec, n.inputs[0]); return n.outputs[0]


def _vec(nt, plane):
    """2D texture coordinates: 'floor' = (x, y); 'wall' = (x + y, z) so back and side walls both run along their length."""
    tc = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    if plane == 'floor':
        return tc
    sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc, sp.inputs[0])
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; nt.links.new(sp.outputs[0], ad.inputs[0]); nt.links.new(sp.outputs[1], ad.inputs[1])
    cb = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(ad.outputs[0], cb.inputs[0]); nt.links.new(sp.outputs[2], cb.inputs[1]); return cb.outputs[0]


def _finish(m, nt, col, rough=.5, coat=0.0, metal=0.0, bump=None, bump_k=.25, ao_k=.5, emit=None):
    """contact AO darkens creases like a baked game lightmap; then the preset haze."""
    L = nt.links.new
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .45
    col = _mul(nt, col, _mr(nt, ao.outputs['AO'], 0, 1, 1 - ao_k, 1))
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); I = b.inputs
    L(col, I['Base Color']); I['Roughness'].default_value = rough if isinstance(rough, float) else .5; I['Metallic'].default_value = metal
    I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08; I['Specular IOR Level'].default_value = .5
    if not isinstance(rough, float):
        L(rough, I['Roughness'])
    if bump is not None:
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump_k; bp.inputs['Distance'].default_value = .02; L(bump, bp.inputs['Height']); L(bp.outputs[0], I['Normal'])
    sh = b.outputs[0]
    if emit is not None:
        I['Emission Color'].default_value = (*lin(emit[0]), 1); I['Emission Strength'].default_value = emit[1]
    return M._finish(m, nt, sh)


def _ceil(nt, col, c=(206, 194, 176)):
    """horizontal faces of wall materials (the ceiling slab) get a clean ceiling paint instead of the wall pattern."""
    g = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'], sp.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; nt.links.new(sp.outputs[2], ab.inputs[0])
    return _mix(nt, _mr(nt, ab.outputs[0], .45, .55, 0, 1), col, _rgb(nt, c))


def _grime(nt, col, k=.8, h=.55):
    """game-style ambient dirt: walls darken toward the floor."""
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    return _mul(nt, col, _mr(nt, sp.outputs[2], 0, h, k, 1))


def solid(color, rough=.5, coat=0.0, metal=0.0, vary=.05, name='g_solid', wall=False, micro=None):
    """painted game surface: low-frequency tone drift + fine micro relief (plaster orange-peel / paint) through bump."""
    m, nt = _new(name); v = _vec(nt, 'floor'); col = _rgb(nt, color)
    col = _mul(nt, col, _mr(nt, _noise(nt, v, .45, 2), .3, .7, 1 - vary, 1 + vary))
    if wall:
        col = _grime(nt, _ceil(nt, col))
    mk = (.14 if wall else .05) if micro is None else micro
    return _finish(m, nt, col, rough, coat, metal, bump=_noise(nt, v, 90 if wall else 140, 3, .6), bump_k=mk)


def woodgrain(color, rough=.4, coat=.35, name='g_woodgrain', scale=3.0):
    """varnished furniture wood: stretched ring grain + pores, all in the bump too"""
    m, nt = _new(name); L = nt.links.new; tc = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 9); L(tc, mp.inputs[0])
    w = nt.nodes.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = 9; w.inputs['Detail'].default_value = 3; L(mp.outputs[0], w.inputs[0])
    c0 = _rgb(nt, color); c1 = _rgb(nt, tuple(int(x * .72) for x in color))
    col = _mix(nt, _mr(nt, w.outputs['Fac'], .2, .9, 0, 1), c0, c1)
    col = _mul(nt, col, _mr(nt, _noise(nt, tc, 2, 2), .3, .7, .92, 1.08))
    return _finish(m, nt, col, rough, coat=coat, bump=w.outputs['Fac'], bump_k=.12)


def fabric(color, name='g_fabric', scale=260):
    """woven cloth: two crossed fine waves (weave) + soft wrinkle noise"""
    m, nt = _new(name); L = nt.links.new; v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    wv = []
    for d in ('X', 'Y'):
        w = nt.nodes.new('ShaderNodeTexWave'); w.bands_direction = d; w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = .5; L(v, w.inputs[0]); wv.append(w.outputs['Fac'])
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY'; L(wv[0], mx.inputs[0]); L(wv[1], mx.inputs[1])
    col = _mul(nt, _rgb(nt, color), _mr(nt, mx.outputs[0], 0, 1, .86, 1.06))
    wr = _noise(nt, v, 3.5, 3, .55); col = _mul(nt, col, _mr(nt, wr, .3, .7, .88, 1.08))
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; L(mx.outputs[0], ad.inputs[0]); L(wr, ad.inputs[1])
    return _finish(m, nt, col, .85, bump=ad.outputs[0], bump_k=.35)


def brushed(color, name='g_brushed', rough=.28):
    """brushed metal: noise stretched along one axis, anisotropic-looking streaks in colour and roughness"""
    m, nt = _new(name); L = nt.links.new; tc = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (220, 3, 3); L(tc, mp.inputs[0])
    n = _noise(nt, mp.outputs[0], 2.0, 4, .6)
    col = _mul(nt, _rgb(nt, color), _mr(nt, n, .3, .7, .9, 1.08))
    return _finish(m, nt, col, _mr(nt, n, .3, .7, rough - .08, rough + .1), metal=1.0, bump=n, bump_k=.05)


def leafmat(c1=(64, 150, 70), c2=(110, 186, 84), name='g_leafm'):
    """glossy foliage: two-tone green with fine vein noise, waxy coat, slight bump"""
    m, nt = _new(name); v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    col = _mix(nt, _mr(nt, _noise(nt, v, 4, 3), .35, .65, 0, 1), _rgb(nt, c1), _rgb(nt, c2))
    vein = _noise(nt, v, 60, 2, .7)
    col = _mul(nt, col, _mr(nt, vein, .3, .7, .9, 1.06))
    return _finish(m, nt, col, .42, coat=.35, bump=vein, bump_k=.12, ao_k=.65)


def terracotta(color=(200, 96, 60), name='g_pot'):
    m, nt = _new(name); v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    n = _noise(nt, v, 30, 4, .6); col = _mul(nt, _rgb(nt, color), _mr(nt, n, .3, .7, .85, 1.1))
    return _finish(m, nt, col, .75, bump=n, bump_k=.25)


def cardboardm(color=(206, 160, 104), name='g_cardboard'):
    m, nt = _new(name); L = nt.links.new; v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    w = nt.nodes.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 60; L(v, w.inputs[0])
    n = _noise(nt, v, 25, 3); col = _mul(nt, _rgb(nt, color), _mr(nt, n, .3, .7, .88, 1.08))
    return _finish(m, nt, col, .85, bump=w.outputs['Fac'], bump_k=.08)


def planks(c1, c2, c3=None, width=.2, length=1.4, rough=.38, plane='floor', name='g_planks'):
    m, nt = _new(name); v = _vec(nt, plane); L = nt.links.new
    br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = .37; br.offset_frequency = 1; br.squash = 1
    br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = .006; br.inputs['Mortar Smooth'].default_value = .2; br.inputs['Bias'].default_value = 0
    br.inputs['Brick Width'].default_value = length; br.inputs['Row Height'].default_value = width
    br.inputs['Color1'].default_value = (*lin(c1), 1); br.inputs['Color2'].default_value = (*lin(c2), 1); br.inputs['Mortar'].default_value = (*lin(tuple(x * .45 for x in c2)), 1)
    L(v, br.inputs['Vector'])
    col = br.outputs['Color']
    w = nt.nodes.new('ShaderNodeTexWave'); w.bands_direction = 'X'; w.inputs['Scale'].default_value = 7; w.inputs['Distortion'].default_value = 6; w.inputs['Detail'].default_value = 2; L(v, w.inputs[0])
    col = _mul(nt, col, _mr(nt, w.outputs['Fac'], 0, 1, .9, 1.06))
    return _finish(m, nt, col, rough, coat=.25, bump=br.outputs['Fac'], bump_k=-.35)


def tiles(c1, c2, size=.6, grout=(60, 60, 64), rough=.3, plane='floor', coat=.35, name='g_tiles'):
    m, nt = _new(name); v = _vec(nt, plane); L = nt.links.new
    br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = 0; br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = .012; br.inputs['Mortar Smooth'].default_value = .3
    br.inputs['Brick Width'].default_value = size; br.inputs['Row Height'].default_value = size
    br.inputs['Color1'].default_value = (*lin(c1), 1); br.inputs['Color2'].default_value = (*lin(c2), 1); br.inputs['Mortar'].default_value = (*lin(grout), 1); L(v, br.inputs['Vector'])
    col = _mul(nt, br.outputs['Color'], _mr(nt, _noise(nt, v, .5, 2), .3, .7, .94, 1.06))
    return _finish(m, nt, col, rough, coat=coat, bump=br.outputs['Fac'], bump_k=-.3)


def bricks(c1=(176, 84, 62), c2=(150, 70, 54), mortar=(214, 204, 188), plane='wall', name='g_bricks'):
    m, nt = _new(name); v = _vec(nt, plane); L = nt.links.new
    br = nt.nodes.new('ShaderNodeTexBrick'); br.offset = .5; br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = .012; br.inputs['Mortar Smooth'].default_value = .15; br.inputs['Bias'].default_value = -.2
    br.inputs['Brick Width'].default_value = .36; br.inputs['Row Height'].default_value = .12
    br.inputs['Color1'].default_value = (*lin(c1), 1); br.inputs['Color2'].default_value = (*lin(c2), 1); br.inputs['Mortar'].default_value = (*lin(mortar), 1); L(v, br.inputs['Vector'])
    col = _grime(nt, _ceil(nt, _mul(nt, br.outputs['Color'], _mr(nt, _noise(nt, v, .7, 2), .3, .7, .9, 1.08))))
    return _finish(m, nt, col, .78, bump=br.outputs['Fac'], bump_k=-.5)


def stripes(c1, c2, width=.16, wains=None, wains_h=.95, name='g_stripes'):
    """wallpaper stripes on walls; optional darker wainscot colour below wains_h."""
    m, nt = _new(name); v = _vec(nt, 'wall'); L = nt.links.new
    sp = nt.nodes.new('ShaderNodeSeparateXYZ'); L(v, sp.inputs[0])
    md = nt.nodes.new('ShaderNodeMath'); md.operation = 'PINGPONG'; md.inputs[1].default_value = width; L(sp.outputs[0], md.inputs[0])
    f = _mr(nt, md.outputs[0], width * .48, width * .52, 0, 1); col = _mix(nt, f, _rgb(nt, c1), _rgb(nt, c2))
    if wains:
        col = _mix(nt, _mr(nt, sp.outputs[1], wains_h - .005, wains_h + .005, 1, 0), col, _rgb(nt, wains))
    col = _grime(nt, _ceil(nt, _mul(nt, col, _mr(nt, _noise(nt, v, .6, 2), .3, .7, .95, 1.05))))
    return _finish(m, nt, col, .6)


def carpet(color, name='g_carpet'):
    m, nt = _new(name); v = _vec(nt, 'floor'); col = _rgb(nt, color)
    col = _mul(nt, col, _mr(nt, _noise(nt, v, 60, 2), .3, .7, .88, 1.1)); col = _mul(nt, col, _mr(nt, _noise(nt, v, .5, 2), .3, .7, .93, 1.07))
    return _finish(m, nt, col, .9, bump=_noise(nt, v, 120, 1), bump_k=.15)


def grass(name='g_grass'):
    m, nt = _new(name); v = _vec(nt, 'floor')
    col = _mix(nt, _mr(nt, _noise(nt, v, .35, 3), .35, .65, 0, 1), _rgb(nt, (96, 168, 72)), _rgb(nt, (132, 190, 84)))
    col = _mul(nt, col, _mr(nt, _noise(nt, v, 9, 2), .3, .7, .88, 1.1))
    return _finish(m, nt, col, .7, bump=_noise(nt, v, 40, 2), bump_k=.3)


def game_mats(M_):
    """swap the set materials for game-art versions (same keys, so every builder picks them up)."""
    M_.update(
        floor=planks((196, 136, 84), (176, 116, 70), (210, 152, 96), name='g_floor'),
        floor2=planks((150, 98, 62), (132, 84, 54), (166, 110, 70), name='g_floor2'),
        concrete=tiles((128, 122, 114), (116, 110, 104), size=.9, grout=(80, 76, 72), rough=.55, name='g_concrete'),
        tile=tiles((244, 240, 230), (226, 222, 210), size=.3, grout=(150, 150, 150), name='g_tile'),
        lino=tiles((230, 226, 214), (60, 64, 72), size=.4, grout=(90, 90, 90), name='g_lino'),
        carpet=carpet((84, 110, 150)), rug=carpet((196, 70, 64), name='g_rug'),
        brick=bricks(), wall=stripes((240, 222, 176), (226, 200, 150), wains=(130, 86, 60), name='g_wall'),
        wall2=solid((112, 176, 166), rough=.6, name='g_wall2', wall=True), wall3=solid((244, 236, 218), rough=.6, name='g_wall3', wall=True),
        cream=stripes((246, 232, 196), (236, 220, 180), width=.2, wains=(70, 120, 150), name='g_cream'),
        white=solid((246, 246, 242), rough=.45, name='g_white'), side=solid((200, 194, 184), rough=.7, name='g_side', wall=True),
        wallw=solid((240, 240, 234), rough=.5, name='g_wallw', wall=True), cloudm=solid((255, 255, 255), rough=.9, name='g_cloud'),
        fluo=M.emissive_lamp(color=(235, 245, 255), strength=3.0), shade=solid((60, 120, 90), rough=.35, coat=.5, name='g_shade'), brass=solid((214, 170, 80), rough=.25, metal=1.0, name='g_brass'),
        wood=planks((150, 96, 58), (138, 86, 52), width=.09, length=.9, rough=.42, name='g_wood'),
        wood2=woodgrain((112, 70, 44), name='g_wood2'),
        metal=solid((80, 128, 140), rough=.32, coat=.5, name='g_metal'), steel=brushed((176, 184, 192), name='g_steel'), brushed=brushed((190, 196, 204), name='g_brushed2', rough=.3),
        red=solid((222, 62, 52), rough=.35, coat=.5, name='g_red'), blue=solid((52, 110, 200), rough=.35, coat=.5, name='g_blue'),
        yellow=solid((246, 196, 60), rough=.4, coat=.4, name='g_yellow'), green=solid((70, 160, 90), rough=.45, coat=.3, name='g_green'),
        orange=solid((246, 140, 50), rough=.4, coat=.4, name='g_orange'), purple=solid((140, 96, 200), rough=.4, coat=.4, name='g_purple'),
        black=solid((36, 34, 38), rough=.4, coat=.3, name='g_black'), cardboard=cardboardm(),
        ibm=solid((60, 96, 160), rough=.3, coat=.6, name='g_ibm'), ibm2=solid((214, 218, 224), rough=.3, coat=.5, name='g_ibm2'),
        sofa=fabric((214, 120, 60), name='g_sofa'), seat=fabric((70, 90, 170), name='g_seat'),
        turf=grass(), asphalt=solid((64, 66, 74), rough=.8, vary=.08, name='g_asphalt'),
        dirt=solid((132, 92, 60), rough=.9, vary=.12, name='g_dirt'),
        bub=M.get('plastic', color=(214, 236, 250), rough=.06), bub2=M.get('plastic', color=(190, 224, 246), rough=.1),
        pot=terracotta(), leaf=leafmat(), soil=solid((70, 50, 36), rough=.95, vary=.2, micro=.6, name='g_soil'),
        jar1=solid((236, 90, 80), rough=.25, coat=.6, name='g_jar1'), jar2=solid((90, 180, 220), rough=.25, coat=.6, name='g_jar2'), jar3=solid((250, 210, 80), rough=.25, coat=.6, name='g_jar3'),
        foliage=leafmat((52, 128, 60), (92, 160, 70), name='g_foliage'),
        poster1=solid((250, 120, 80), rough=.5, name='g_p1'), poster2=solid((80, 170, 210), rough=.5, name='g_p2'), poster3=solid((250, 220, 110), rough=.5, name='g_p3'),
    )
    return M_


# ------------------------------------------------------------------ geometry polish
def bevel_all(sc, width=.014):
    """chunky game edges: every box corner catches a highlight. Bubbles / icospheres stay untouched (angle limit)."""
    for o in sc.objects:
        if o.type != 'MESH' or o.name.startswith(('Air', 'Mist', 'Cloud')) or any(md.type == 'BEVEL' for md in o.modifiers):
            continue
        if len(o.data.polygons) > 400000:
            continue
        b = o.modifiers.new('GB', 'BEVEL'); b.width = width; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(60); b.harden_normals = True
        b.use_clamp_overlap = True


# ------------------------------------------------------------------ set dressing helpers
def leaf(mb, base, az, el, L, W, mat, droop=.35, curl=.0):
    """one real 3D leaf: tapered, curved blade with a raised midrib (3 verts across, 6 segments), drooping toward the tip"""
    import bmesh
    from mathutils import Matrix
    t = bmesh.new(); rows = []
    for k in range(7):
        u = k / 6; w = W * math.sin(math.pi * min(1, u * 1.05 + .02)) ** .8 * (1 - .15 * u)
        x = L * u; z = -droop * L * u * u
        rows.append((t.verts.new((x, -w, z - curl * w)), t.verts.new((x, 0, z + .012 * (1 - u))), t.verts.new((x, w, z - curl * w))))
    for k in range(6):
        a, b = rows[k], rows[k + 1]
        t.faces.new((a[0], a[1], b[1], b[0])); t.faces.new((a[1], a[2], b[2], b[1]))
    R_ = Matrix.Rotation(az, 4, 'Z') @ Matrix.Rotation(-el, 4, 'Y')
    return mb.take(t, mat, Matrix.Translation(base) @ R_)


def plant(mb, c, s=1.0, mp=0, ml=1, kind=None, seed=None):
    """potted house plant in full 3D: tapered pot with rim and soil, stems, 14-30 individual leaves.
    kinds: 'broad' (big glossy leaves), 'snake' (tall upright blades), 'fern' (many long drooping fronds)"""
    x, y, z = c; rr = random.Random(seed if seed is not None else int(x * 100 + y * 37))
    kind = kind or rr.choice(['broad', 'snake', 'fern'])
    mb.cyl((x, y, z + .17 * s), .17 * s, .34 * s, mp, 20, r2=.13 * s); mb.cyl((x, y, z + .35 * s), .19 * s, .05 * s, mp, 20)
    mb.cyl((x, y, z + .37 * s), .165 * s, .01 * s, mp, 20)
    top = (x, y, z + .38 * s)
    if kind == 'snake':
        for k in range(14):
            a = rr.uniform(0, math.tau); r0 = rr.uniform(0, .1) * s
            leaf(mb, (x + r0 * math.cos(a), y + r0 * math.sin(a), top[2]), a, math.radians(rr.uniform(72, 86)), rr.uniform(.45, .8) * s, .035 * s, ml, droop=.05, curl=.4)
    elif kind == 'fern':
        for k in range(26):
            a = k * 2.39996; el = math.radians(rr.uniform(25, 60))
            leaf(mb, top, a, el, rr.uniform(.45, .65) * s, .055 * s, ml, droop=.9, curl=.2)
    else:
        for k in range(16):
            a = k * 2.39996 + rr.uniform(-.2, .2); el = math.radians(rr.uniform(35, 75)); h = rr.uniform(.15, .55) * s
            sx, sy, sz = x + .05 * s * math.cos(a), y + .05 * s * math.sin(a), top[2]
            ex, ey, ez = x + h * .45 * math.cos(a) * math.cos(el), y + h * .45 * math.sin(a) * math.cos(el), top[2] + h * math.sin(el)
            mb.rod((sx, sy, sz), (ex, ey, ez), .008 * s, ml, 5)
            leaf(mb, (ex, ey, ez), a, math.radians(rr.uniform(-5, 35)), rr.uniform(.22, .32) * s, .1 * s, ml, droop=.4, curl=.25)


def crown(mb, c, r, ml, n=60, seed=1, mcore=None):
    """leafy tree crown / bush: a dense core plus n real leaves sticking out of its surface"""
    x, y, z = c; rr = random.Random(seed)
    mb.ico(c, r * .82, ml if mcore is None else mcore, 3)
    for k in range(n):
        a = rr.uniform(0, math.tau); e = rr.uniform(-.5, 1.3); d = (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))
        b = (x + d[0] * r * .75, y + d[1] * r * .75, z + d[2] * r * .75)
        leaf(mb, b, a, e * .7, r * rr.uniform(.35, .5), r * .16, ml, droop=.3, curl=.2)


def shelf(mb, c, w, mw, mj, n=6, along='x'):
    """wall shelf with brackets + a row of coloured jars / boxes / books."""
    x, y, z = c
    if along == 'x':
        mb.box((x, y, z), (w, .26, .035), mw)
        for s in (-1, 1):
            mb.box((x + s * (w / 2 - .1), y + .08, z - .08), (.03, .1, .14), mw)
    else:
        mb.box((x, y, z), (.26, w, .035), mw)
    for k in range(n):
        u = -w / 2 + .12 + k * (w - .24) / max(1, n - 1); kind = k % 3; mt = mj[k % len(mj)]; hh = .12 + .06 * ((k * 7) % 3)
        p = (x + u, y, z + .02) if along == 'x' else (x, y + u, z + .02)
        if kind == 0:
            mb.cyl((p[0], p[1], p[2] + hh / 2), .055, hh, mt, 12)
        elif kind == 1:
            mb.box((p[0], p[1], p[2] + hh / 2 + .02), (.1, .16, hh + .04), mt)
        else:
            mb.cyl((p[0], p[1], p[2] + .05), .07, .1, mt, 12); mb.cyl((p[0], p[1], p[2] + .11), .045, .03, mt, 10)


def frame(mb, c, w, h, mf, mp, along='x'):
    x, y, z = c
    if along == 'x':
        mb.box((x, y, z), (w + .08, .03, h + .08), mf); mb.box((x, y - .02, z), (w, .02, h), mp)
        mb.box((x - w * .15, y - .035, z + h * .1), (w * .4, .01, h * .5), mf); mb.box((x + w * .22, y - .035, z - h * .2), (w * .3, .01, h * .3), mp)
    else:
        sgn = 1 if x < 0 else -1
        mb.box((x, y, z), (.03, w + .08, h + .08), mf); mb.box((x + sgn * .02, y, z), (.02, w, h), mp)
        mb.box((x + sgn * .035, y - w * .12, z + h * .1), (.01, w * .4, h * .5), mf)


def boxes(mb, c, mt, n=3, rng=R):
    x, y, z = c; zz = z
    for k in range(n):
        s = rng.uniform(.38, .55); mb.box((x + rng.uniform(-.05, .05), y + rng.uniform(-.05, .05), zz + s / 2), (s, s * .9, s), mt, rz=rng.uniform(-.25, .25)); zz += s


def pipe(mb, a, b, r, mt):
    mb.rod(a, b, r, mt)


# per-set dressing: rooms are x -w/2..w/2, back wall y = d, side walls inner face at x = +-(w/2 - .08)
ROOMS = dict(garage=(7, 6, 3.0), parlor=(7, 5.0, 2.9), startup=(6.5, 5.0, 2.9), warehouse=(9, 7, 4.0), warehouse2015=(9, 7, 4.0), office90=(7, 6, 2.9),
             bedroom=(6.4, 4.6, 2.8), kitchen=(6.4, 4.4, 2.8), hall=(5.6, 3.6, 2.8), living=(7.0, 5.0, 2.8))
WIN = dict(garage=(-1.9, 1.8, 1.4, 1.1), parlor=(-2.1, 1.6, 1.2, 1.2), startup=(-1.8, 1.7, 1.2, 1.1), warehouse=(2.4, 2.6, 2.0, 1.2), warehouse2015=(2.4, 2.6, 2.0, 1.2), office90=(1.5, 1.7, 2.0, 1.2),
           bedroom=(-1.6, 1.5, 1.2, 1.2), kitchen=(0, 1.55, 1.2, .9), hall=(-1.75, 1.55, .9, .9), living=(2.1, 1.45, 1.4, 1.1))
DOORY = dict(bedroom=None, living=.9, hall=None)


def dress(sc, M_, st):
    keys = ['wood2', 'pot', 'leaf', 'jar1', 'jar2', 'jar3', 'poster1', 'poster2', 'poster3', 'cardboard', 'metal', 'white', 'lamp', 'rug', 'steel', 'yellow', 'red', 'black', 'glass', 'curtain', 'cream']
    mb = S.MB('dress_' + st, [M_[k] for k in keys]); I = {k: i for i, k in enumerate(keys)}
    J = [I['jar1'], I['jar2'], I['jar3'], I['cardboard'], I['white']]
    if st in ROOMS:
        w, d, h = ROOMS[st]; xl, xr = -w / 2 + .08, w / 2 - .08
        wx, wz, ww, wh = WIN[st]
        # window dressing: sill, frame, curtains
        mb.box((wx, d - .12, wz - wh / 2 - .03), (ww + .3, .22, .06), I['white'])
        for s in (-1, 1):
            mb.box((wx + s * (ww / 2 + .02), d - .05, wz), (.07, .1, wh + .1), I['white'])
        mb.box((wx, d - .05, wz + wh / 2 + .02), (ww + .1, .1, .07), I['white'])
        if st in ('parlor', 'startup', 'office90', 'bedroom', 'living'):
            for s in (-1, 1):
                mb.box((wx + s * (ww / 2 + .22), d - .14, wz + .05), (.3, .06, wh + .5), I['curtain'])
            mb.rod((wx - ww / 2 - .45, d - .14, wz + wh / 2 + .32), (wx + ww / 2 + .45, d - .14, wz + wh / 2 + .32), .02, I['steel'])
        # crown moulding + side skirting
        if h < 3.5:
            mb.box((0, d - .1, h - .06), (w, .12, .1), I['white'])
        for xs in (xl, xr):
            mb.box((xs + (.03 if xs < 0 else -.03), d / 2 - .5, .06), (.04, d + 1, .12), I['wood2'])
        # side walls: shelves, frames, plants in the corners
        for xs, sgn in ((xl, 1), (xr, -1)):
            shelf(mb, (xs + sgn * .13, d - 1.4, 1.75), 1.2, I['wood2'], J, n=5, along='y')
            frame(mb, (xs + sgn * .02, d - 3.0, 1.6), .7, .9, I['wood2'], I['poster%d' % (1 + (sgn > 0))], along='y')
            plant(mb, (xs + sgn * .4, d - .45, 0), 1.2 if st != 'warehouse' else 1.6, I['pot'], I['leaf'])
        # back wall: posters/frames + shelf where free
        free = {'garage': [(2.4, 1.7)], 'parlor': [(-.9, 1.7), (2.4, 1.6)], 'startup': [(2.2, 1.5)], 'warehouse': [(-.8, 2.6)], 'warehouse2015': [(-.8, 2.6), (.9, 2.4)], 'office90': [(-1.4, 1.8), (-2.6, 1.6)], 'bedroom': [(2.5, 1.7)], 'kitchen': [], 'hall': [(-.75, 1.6)], 'living': [(-2.5, 1.6)]}[st]
        for i, (fx, fz) in enumerate(free):
            frame(mb, (fx, d - .09, fz), .8, .6 if i % 2 else 1.0, I['wood2'], I['poster%d' % (1 + i % 3)])
        if st in ('garage', 'startup'):
            shelf(mb, (2.4 if st == 'garage' else -2.4, d - .2, 1.05), 1.3, I['wood2'], J, n=6)
        # floor clutter at the sides
        if st in ('garage', 'warehouse', 'warehouse2015', 'startup'):
            boxes(mb, (xl + .45, 1.0, 0), I['cardboard'], 3); boxes(mb, (xr - .5, .7, 0), I['cardboard'], 2)
        if st in ('garage', 'warehouse'):
            for zz in (2.3, 2.45):
                pipe(mb, (xl + .05, d - .15, zz + (h - 3)), (xr - .05, d - .15, zz + (h - 3)), .035, I['steel'])
            mb.cyl((xr - .45, 2.0, .45), .3, .9, I['red'], 18); mb.cyl((xr - .45, 2.0, .91), .3, .03, I['black'], 18)   # oil drum
        if st == 'garage':
            mb.box((-2.9, 2.0, .22), (.55, .3, .3), I['red']); mb.box((-2.9, 2.0, .4), (.5, .26, .06), I['black'])          # toolbox
            for k in range(3):
                mb.cyl((2.9, 4.6, .12 + k * .22), .32, .2, I['black'], 20)                                                 # tyre stack
        if st == 'parlor':
            mb.cyl((-2.6, 2.1, .7), .03, 1.4, I['steel'], 8); mb.cyl((-2.6, 2.1, 1.5), .22, .3, I['cream'], 16); mb.cyl((-2.6, 2.1, .02), .2, .04, I['black'], 16)  # floor lamp
            mb.box((2.7, 4.6, .45), (1.0, .4, .9), I['wood2'])                                                             # sideboard + vase
            mb.cyl((2.5, 4.6, 1.05), .09, .3, I['jar2'], 14); plant(mb, (2.95, 4.6, .9), .6, I['pot'], I['leaf'])
        if st == 'office90':
            mb.box((3.1, 3.2, .7), (.5, .6, 1.4), I['metal']);
            for k in range(3):
                mb.box((2.84, 3.2, .3 + k * .42), (.02, .4, .06), I['steel'])                                             # filing cabinet
            mb.cyl((-2.2, d - .1, 2.3), .2, .04, I['white'], 20, rot=(math.pi / 2, 0, 0))                                 # wall clock
        if st in ('warehouse', 'warehouse2015'):
            mb.box((-3.4, 1.4, .07), (1.2, 1.0, .14), I['wood2'])                                                          # pallet + forklift-yellow bollards
            for x in (-4.0, 4.0):
                mb.cyl((x, .6, .45), .07, .9, I['yellow'], 12)
            mb.box((0, d - .09, 3.2), (3.0, .04, .5), I['yellow'])
    elif st == 'greenhouse':
        for k in range(9):
            x = R.choice([-1, 1]) * R.uniform(2.2, 4.5); y = R.uniform(1.5, 8)
            mb.ico((x, y, .25), R.uniform(.35, .6), I['leaf'], 2, sq=(1, 1, .7))
        for k in range(14):
            x = R.uniform(-4, 4); y = R.uniform(.5, 2.2)
            if abs(x) > 1.9:
                mb.ico((x, y, .1), .09, I['jar1' if k % 2 else 'jar3'], 1)
        mb.box((-2.6, 1.2, .3), (.6, .4, .6), I['cardboard']); plant(mb, (-2.2, .4, 0), 1.0, I['pot'], I['leaf'])
        for k in range(10):
            mb.box((-4.5 + k, 9.0, .5), (.06, .06, 1.0), I['white']); mb.box((-4.5 + k + .5, 9.0, .8), (1.0, .04, .08), I['white'])   # picket fence
    elif st in ('street', 'party', 'dock'):
        for k in range(8 if st != 'dock' else 0):
            x = R.choice([-1, 1]) * R.uniform(2.4, 5); y = R.uniform(3, 9)
            mb.ico((x, y, .3), R.uniform(.4, .7), I['leaf'], 2, sq=(1, 1, .75))
        for x in ((-2.6, 2.9) if st != 'dock' else (-2.6,)):
            mb.cyl((x, 3.8, 1.6), .05, 3.2, I['black'], 10); mb.ico((x, 3.8, 3.25), .18, I['lamp'], 2)                        # lamp posts
        if st == 'street':
            mb.cyl((-2.0, 1.2, .3), .14, .6, I['red'], 14); mb.ico((-2.0, 1.2, .62), .12, I['red'], 2)                     # hydrant
        if st == 'party':
            for k in range(7):                                                                                             # balloons
                x = R.choice([-1, 1]) * R.uniform(1.6, 2.4); y = R.uniform(3.6, 5.0); z = R.uniform(1.8, 2.6)
                mb.rod((x, y, z - .2), (x, y, .0), .004, I['white']); mb.ico((x, y, z), .16, I[['jar1', 'jar2', 'jar3'][k % 3]], 2, sq=(1, 1, 1.2))
            mb.box((2.6, 2.6, .4), (1.4, .7, .05), I['white']); mb.box((2.6, 2.6, .2), (1.3, .6, .4), I['cream'])         # snack table
            for k in range(4):
                mb.cyl((2.1 + k * .32, 2.6, .5), .08, .14, I[['jar1', 'jar2', 'jar3', 'jar1'][k]], 12)
    if len(mb.bm.verts):
        S.place(sc, mb.mesh(), (0, 0, 0), kind='dress')


# ------------------------------------------------------------------ lighting
def light(sc, spec, st):
    """softer game sun + camera-side soft box (fake GI bounce) + rim; window sun shafts through a thin air volume."""
    for o in sc.objects:
        if o.type == 'LIGHT' and o.data.type == 'SUN':
            o.data.angle = .045
    pos, tgt = Vector(spec['cam'][0]), Vector(spec['cam'][1])
    fwd = (tgt - pos).normalized()
    d = bpy.data.lights.new('SoftBox', 'AREA'); d.shape = 'DISK'; d.size = 3.0; d.energy = 110 if st in ROOMS else 70; d.color = (1, .94, .86)
    o = bpy.data.objects.new('SoftBox', d); sc.collection.objects.link(o); o.location = pos + Vector((0, 0, 1.3)) - fwd * .3
    o.rotation_euler = (tgt - o.location).to_track_quat('-Z', 'Y').to_euler()
    r = bpy.data.lights.new('Rim', 'AREA'); r.size = 2.0; r.energy = 160 if st in ROOMS else 90; r.color = (.75, .85, 1.0)
    ro = bpy.data.objects.new('Rim', r); sc.collection.objects.link(ro); ro.location = tgt + Vector((2.2, 1.5, 1.6))
    ro.rotation_euler = (tgt + Vector((0, -1.5, -.6)) - ro.location).to_track_quat('-Z', 'Y').to_euler()
    if st in ROOMS:
        w, dd, h = ROOMS[st]; wx, wz, ww, wh = WIN[st]
        s = bpy.data.lights.new('WinSun', 'SPOT'); s.energy = 2600; s.spot_size = math.radians(42); s.spot_blend = .35; s.color = (1, .9, .72); s.shadow_soft_size = .15
        so = bpy.data.objects.new('WinSun', s); sc.collection.objects.link(so); so.location = (wx, dd + 1.4, wz + 1.6)
        aim = Vector((wx * .4, dd - 3.2, 0)); so.rotation_euler = (aim - Vector(so.location)).to_track_quat('-Z', 'Y').to_euler()
        LT.air(sc, (0, dd / 2, h / 2), (w, dd + 1, h), density=.005, col=(1, .95, .85))


# ------------------------------------------------------------------ second detail pass: ceilings, windows, doors, desk clutter, outdoor dressing
def _lampshade(mb, c, I, drop=.5):
    x, y, z = c; mb.rod((x, y, z + drop), (x, y, z + .1), .01, I['black'])
    mb.cyl((x, y, z + .1), .09, .1, I['shade'], 14); mb.cyl((x, y, z), .26, .12, I['shade'], 20); mb.ico((x, y, z - .05), .08, I['lamp'], 2)


def detail(sc, M_, st):
    keys = ['wood2', 'white', 'black', 'steel', 'lamp', 'fluo', 'shade', 'brass', 'leaf', 'pot', 'jar1', 'jar2', 'jar3', 'red', 'yellow', 'blue', 'cardboard', 'cloudm', 'metal', 'paper', 'wood', 'green', 'orange', 'rug']
    mb = S.MB('detail_' + st, [M_[k] for k in keys]); I = {k: i for i, k in enumerate(keys)}
    if st in ROOMS:
        w, d, h = ROOMS[st]; xl, xr = -w / 2 + .08, w / 2 - .08; wx, wz, ww, wh = WIN[st]
        # view through the window: hedge, trees, a house front
        for k in range(7):
            crown(mb, (wx - 1.2 + k * .4, d + 1.0, wz - wh / 2 + .15), .32, I['leaf'], n=24, seed=k)
        for j, dx in enumerate((-.5, .6)):
            mb.cyl((wx + dx, d + 2.2, wz - .6), .07, 1.2, I['wood'], 8); crown(mb, (wx + dx, d + 2.2, wz + .35), .55, I['green'], n=60, seed=10 + j)
        mb.box((wx + .1, d + 2.7, wz), (1.6, .2, 1.8), I['red']); mb.box((wx + .1, d + 2.6, wz + .3), (.4, .05, .35), I['white'])
        if st not in ('garage', 'warehouse', 'warehouse2015', 'kitchen'):                                                     # radiator under the window
            rz = (wz - wh / 2) / 2; mb.box((wx, d - .14, rz), (ww * .8, .08, wz - wh / 2 - .25), I['white'])
            for k in range(int(ww * 8)):
                mb.box((wx - ww * .38 + k * .1, d - .19, rz), (.04, .04, wz - wh / 2 - .3), I['white'])
        # door with frame, knob, switch, outlet on the left wall
        dy = DOORY.get(st, d - 3.0)
        if dy is not None:
          mb.box((xl + .03, dy, 1.05), (.06, 1.0, 2.1), I['wood2']); mb.box((xl + .05, dy, 1.02), (.04, .86, 2.02), I['wood'])
          for zz in (.55, 1.5):
              mb.box((xl + .075, dy, zz), (.01, .6, .7), I['wood2'])
          mb.ico((xl + .1, dy + .33, 1.0), .04, I['brass'], 2)
          mb.box((xl + .06, dy + .75, 1.2), (.02, .08, .12), I['white']); mb.box((xl + .06, dy + 1.2, .3), (.02, .08, .1), I['white'])
          mb.box((wx + ww / 2 + .5, d - .08, .3), (.08, .02, .1), I['white'])
        # ceilings
        if st == 'office90':
            for yy in [i * .6 - .5 for i in range(int(d / .6) + 2)]:
                mb.box((0, yy, h - .01), (w, .03, .02), I['white'])
            for xx in [i * .6 - w / 2 for i in range(int(w / .6) + 1)]:
                mb.box((xx, d / 2 - .5, h - .01), (.03, d + 1, .02), I['white'])
            for xx in (-1.2, 1.2):
                for yy in (1.0, 3.0, 5.0):
                    mb.box((xx, yy, h - .03), (.55, 1.15, .04), I['fluo'])
        elif st in ('garage', 'parlor', 'startup', 'bedroom', 'kitchen', 'hall', 'living'):
            for yy in [i * 1.1 for i in range(int(d / 1.1) + 1)]:
                mb.box((0, yy, h - .09), (w, .16, .18), I['wood2'])
            for xx in (-1.6, 1.6):
                _lampshade(mb, (xx, 2.6, h - .75), I, .6)
            if st == 'parlor':
                mb.cyl((0, 2.4, h - .02), .35, .03, I['white'], 24); mb.ico((0, 2.4, h - .4), .2, I['lamp'], 2)
                for k in range(5):
                    a = k * 2 * math.pi / 5; mb.rod((0, 2.4, h - .3), (.35 * math.cos(a), 2.4 + .35 * math.sin(a), h - .45), .012, I['brass']); mb.cyl((.35 * math.cos(a), 2.4 + .35 * math.sin(a), h - .42), .06, .1, I['lamp'], 10)
        elif st in ('warehouse', 'warehouse2015'):
            for yy in (1.0, 3.0, 5.0):
                mb.rod((-w / 2, yy, h - .1), (w / 2, yy, h - .1), .05, I['steel'])
                for xx in [-w / 2 + i * .75 for i in range(13)]:
                    mb.rod((xx, yy, h - .1), (xx + .375, yy, h - .55), .025, I['steel']); mb.rod((xx + .375, yy, h - .55), (xx + .75, yy, h - .1), .025, I['steel'])
                mb.rod((-w / 2, yy, h - .55), (w / 2, yy, h - .55), .04, I['steel'])
            for xx in (-2.0, 0, 2.0):
                for yy in (2.0, 4.2):
                    x, y, z = xx, yy, h - 1.1; mb.rod((x, y, h - .55), (x, y, z + .1), .012, I['black']); mb.cyl((x, y, z), .35, .16, I['metal'], 20); mb.ico((x, y, z - .07), .1, I['lamp'], 2)
            for k in range(6):                                                                                       # coloured labels on rack boxes
                mb.box((-3.4 + R.uniform(-.25, .25) + (6.8 if k % 2 else 0), 3.2 + (k // 2) * .85 - .31, .45 + (k % 3) * 1.1), (.22, .01, .14), I[['red', 'yellow', 'blue'][k % 3]])
        # desk clutter
        desks = {'office90': [(-1.2, 1.6), (1.2, 1.6), (-1.2, 3.6), (1.2, 3.6)], 'startup': [(1.2, 2.6)], 'garage': [(-1.7, 2.8)]}.get(st, [])
        top = .9 if st == 'garage' else .78
        for k, (x, y) in enumerate(desks):
            mb.cyl((x + .55, y - .2, top + .05), .045, .1, I[['jar1', 'jar2', 'jar3'][k % 3]], 12)                        # mug
            mb.cyl((x - .6, y + .15, top + .06), .04, .12, I['black'], 10)                                               # pencil cup
            for j in range(3):
                mb.rod((x - .6 + .015 * j, y + .15, top + .1), (x - .62 + .03 * j, y + .17, top + .2), .006, I[['yellow', 'red', 'blue'][j]])
            if st != 'garage':
                mb.box((x + .2, y - .25, top + .012), (.4, .14, .02), I['black'])                                        # keyboard / blotter
            if st == 'startup':
                mb.rod((x - .45, y + .2, top), (x - .4, y + .1, top + .45), .015, I['black']); mb.cyl((x - .32, y + .05, top + .42), .1, .12, I['shade'], 14)   # desk lamp
        if st == 'garage':
            for k, c in enumerate(['red', 'blue', 'yellow']):                                                           # paint cans + broom
                mb.cyl((-2.5 + k * .25, 3.2, .12), .1, .24, I['steel'], 14); mb.cyl((-2.5 + k * .25, 3.2, .245), .1, .01, I[c], 14)
            mb.rod((xr - .1, 3.6, 1.5), (xr - .3, 3.75, 0.2), .02, I['wood']); mb.box((xr - .3, 3.77, .12), (.35, .08, .2), I['yellow'])
            mb.box((-1.7, 2.55, .99), (.16, .1, .12), I['steel'])                                                       # vise
        if st == 'parlor':
            mb.box((-2.6, 3.0, .02), (1.0, .7, .02), I['rug'])                                                          # doormat by the door
    elif st in ('street', 'party', 'dock', 'greenhouse', 'park'):
        # sky: puffy game clouds
        for k, (x, z, wd) in enumerate([(-30, 60, 40), (25, 72, 50), (65, 52, 32), (-75, 66, 42)]):
            LT.cloud(sc, (x, 150, z), wd, M_['cloudm'], seed=k + 3, n=12)
        nod = st == 'dock'
        for k in range(0 if nod else 26):                                                                                             # flowers along the edges
            x = R.choice([-1, 1]) * R.uniform(2.0, 4.0); y = R.uniform(1.0, 6.0)
            mb.rod((x, y, 0), (x, y, .18), .006, I['green']); mb.ico((x, y, .2), .045, I[['jar1', 'jar3', 'white', 'jar2'][k % 4]], 1)
        for k in range(0 if nod else 16):                                                                                             # grass tufts
            x = R.choice([-1, 1]) * R.uniform(1.8, 5); y = R.uniform(.5, 8)
            mb.ico((x, y, .03), .12, I['leaf'], 1, sq=(1, 1, .5))
        if st in ('street', 'party', 'dock'):
            for x in (-2.7, 3.0):                                                                                       # bench + bin
                bx, by = x, 5.2
                mb.box((bx, by, .45), (1.2, .4, .05), I['wood']); mb.box((bx, by + .2, .7), (1.2, .05, .35), I['wood'])
                for s in (-1, 1):
                    mb.box((bx + s * .5, by, .22), (.05, .35, .44), I['black'])
                mb.cyl((bx + (1.0 if x > 0 else -1.0), by, .35), .2, .7, I['green'], 16)
        if st == 'dock':
            for k in range(3):
                mb.cyl((-2.6 + k * .4, 1.0, .25), .02, .5, I['orange'], 8); mb.cyl((-2.6 + k * .4, 1.0, .25), .15 - .0, .02, I['orange'], 12)
            mb.box((-3.3, 3.0, .07), (1.2, 1.0, .14), I['wood']); mb.box((-3.3, 3.0, .45), (1.0, .8, .6), I['cardboard'])
        if st == 'greenhouse':
            for k in range(6):
                mb.box((-3.5 + k * 1.4, 6.0, .02), (.5, .5, .04), I['white'])                                           # stepping stones
    if len(mb.bm.verts):
        S.place(sc, mb.mesh(), (0, 0, 0), kind='detail')
