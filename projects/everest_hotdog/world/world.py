"""THE EVEREST SUMMIT WORLD (one connected place, RicksClips 'airfield way': real 3D, PBR-stylised materials, haze, dense clusters).
Layout (metres, +Y = north/away from the main camera, -Y = the south-east ridge the climbers come up):
  summit plateau ~10 x 7 m at z 0; cart at (0, 0); price sign at (1.9, -0.9); summit survey tripod + flag pile at (-3.2, 3.0)
  SE ridge (knife edge) runs from (0, -5) down to (6, -60); fixed ropes, the queue of climbers
  far peaks: Lhotse (south, 3 km), Makalu (east 19 km -> scaled), Cho Oyu (west); a sea of clouds below z -600
"""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler, noise
from blender_look import scatter as S, materials as M, lights as LT, look
from blender_look.detail import torus
import props

R = random.Random(11)


def summit_height(x, y):
    r = math.hypot(x * .8, y)
    h = 0.0
    if r > 3.4:
        h = -0.42 * (r - 3.4) ** 1.45      # the summit really drops away: beyond ~8 m you look down onto the clouds
    # SE ridge: a crest falling toward -Y, +X ; NE ridge toward +X
    for (dx, dy, w) in ((.12, -1, 3.0), (1, .25, 4.0), (-.6, .7, 5.0)):
        d = Vector((dx, dy)).normalized(); along = x * d.x + y * d.y; across = abs(-x * d.y + y * d.x)
        if along > 0:   # ridge crest: falls more gently than the faces around it (never above the summit)
            ridge = -0.11 * max(0, along - 4) ** 1.3 - 1.6 * (across / (w + along * .06)) ** 2
            h = max(h, ridge)
    h += 0.35 * noise.noise(Vector((x * .07, y * .07, 1.3))) + 0.08 * noise.noise(Vector((x * .5, y * .5, 7.1)))
    h += 0.045 * noise.ridged_multi_fractal(Vector((x * .35, y * 1.6, 2.2)), 1.0, 2.0, 3, 1.0, 2.0) - .03     # wind-carved sastrugi
    if r < 3.8:   # a small trampled plateau
        k = max(0, 1 - r / 3.8) ** .5; h = h * (1 - k) + (0.03 * noise.noise(Vector((x * 2, y * 2, 3)))) * k
    return h


def terrain(sc, size=260, n=220, func=summit_height, mat_snow=None, mat_rock=None, name='Terrain', wexp=1.8):
    bm = bmesh.new(); half = size / 2
    # denser near the centre: warp the grid coordinates
    warp = lambda u: math.copysign(abs(u) ** wexp, u)
    vs = [[bm.verts.new((warp((i / n) * 2 - 1) * half, warp((j / n) * 2 - 1) * half, 0)) for i in range(n + 1)] for j in range(n + 1)]
    for row in vs:
        for v in row:
            v.co.z = func(v.co.x, v.co.y)
    for j in range(n):
        for i in range(n):
            bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    bm.normal_update()
    for f in bm.faces:
        f.material_index = 1 if f.normal.z < .62 else 0
        f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(mat_snow or M.get('snow')); me.materials.append(mat_rock or M.get('rock'))
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o


def peak(sc, c, base_r, h, seed, snow_line=.35, name='Peak'):
    """a big far mountain: ridged noise cone, snow above the snow line and on gentle faces, dark rock on steep faces"""
    rs = random.Random(seed); bm = bmesh.new(); n = 72; rings = 40
    top = bm.verts.new((0, 0, h)); prev = None; ring_list = []
    for k in range(1, rings + 1):
        t = k / rings; row = []
        for i in range(n):
            a = i * 6.283 / n
            ridge = 1 + .35 * abs(math.sin(a * 2 + seed)) + .25 * abs(math.sin(a * 3 + seed * 1.7))
            rr = base_r * t ** 1.15 * ridge * (1 + .15 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, t * 4 + seed))))
            z = h * (1 - t ** .9) + h * .06 * noise.noise(Vector((math.cos(a) * 6, math.sin(a) * 6, t * 9 + seed)))
            row.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), z)))
        ring_list.append(row)
    for i in range(n):
        bm.faces.new((top, ring_list[0][i], ring_list[0][(i + 1) % n]))
    for k in range(rings - 1):
        for i in range(n):
            bm.faces.new((ring_list[k][i], ring_list[k + 1][i], ring_list[k + 1][(i + 1) % n], ring_list[k][(i + 1) % n]))
    bm.normal_update()
    for f in bm.faces:
        zc = f.calc_center_median().z / h
        f.material_index = 0 if (zc > snow_line and f.normal.z > .35) or f.normal.z > .72 else 1
        f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(M.get('snow')); me.materials.append(M.get('rock'))
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.location = c; o.rotation_euler = (0, 0, rs.uniform(0, 6.28)); return o


TOPS = [  # (x, y, top relative to Everest's summit (m), radius). Composition: distances halved, every peak stays below Everest
    (200, -1200, -70, 1100),     # Lhotse
    (-750, -1100, -230, 800),    # Nuptse
    (1650, -950, -90, 1100),     # Makalu
    (-2100, 300, -150, 1300),    # Cho Oyu
    (-1300, 1100, -420, 700),    # Pumori
    (250, 1300, -330, 800),      # Changtse
    (3100, -400, -60, 1400),     # Kangchenjunga
    (-300, 2600, -380, 1200), (1300, 2100, -420, 1000), (-2600, -1500, -300, 1200), (2600, 1300, -250, 1100)]


_mm = {}


def mountain_mat(snow=(236, 242, 252), rock=(58, 52, 58), thr=.74, name='mountain'):
    """one material: snow on gentle faces and ledges, dark rock on steep faces, with noisy snow flutes and rock bands; haze like the library"""
    key = (snow, rock, thr, name)
    if key in _mm:
        return _mm[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    b = nt.nodes.new('ShaderNodeBsdfPrincipled'); geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], sep.inputs[0])
    tc = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    n1 = M._noise(nt, tc, .02, 8, .6); n2 = M._noise(nt, tc, .3, 6, .55)
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L(n1, ad.inputs[0]); ad.inputs[1].default_value = .35; L(sep.outputs[2], ad.inputs[2])
    ad2 = nt.nodes.new('ShaderNodeMath'); ad2.operation = 'MULTIPLY_ADD'; L(n2, ad2.inputs[0]); ad2.inputs[1].default_value = .12; L(ad.outputs[0], ad2.inputs[2])
    fac = M._range(nt, ad2.outputs[0], thr + .12, thr + .2, 0, 1)
    cs = nt.nodes.new('ShaderNodeRGB'); cs.outputs[0].default_value = (*M.lin(snow), 1); cr = nt.nodes.new('ShaderNodeRGB'); cr.outputs[0].default_value = (*M.lin(rock), 1)
    rb = M._scale(nt, cr.outputs[0], M._range(nt, M._noise(nt, tc, .08, 4), .3, .7, .7, 1.35))     # rock bands
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L(fac, mx.inputs[0]); L(rb, mx.inputs[6]); L(cs.outputs[0], mx.inputs[7])
    L(mx.outputs[2], b.inputs['Base Color'])
    rr = nt.nodes.new('ShaderNodeMix'); L(fac, rr.inputs[0]); rr.inputs[2].default_value = .85; rr.inputs[3].default_value = .5; L(rr.outputs[0], b.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; L(M._noise(nt, tc, 1.5, 6), bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    _mm[key] = M._finish(m, nt, b.outputs[0]); return _mm[key]


def peak_height_fn(H, Rr, seed, n_ridges=4):
    rs = random.Random(seed); angs = sorted(rs.uniform(0, 6.283) for _ in range(n_ridges)); tilt = rs.uniform(-.25, .25)
    def f(x, y):
        d = math.hypot(x, y); r = d / Rr
        if r >= 1:
            return -60.0
        a = math.atan2(y, x)
        rid = max(math.exp(-((((a - q + math.pi) % 6.283) - math.pi) * (2.2 + 5 * r)) ** 2) for q in angs)
        base = (1 - r) ** (1.25 - .45 * rid)
        det = noise.ridged_multi_fractal(Vector((x / Rr * 3 + seed, y / Rr * 3, seed * .3)), .9, 2.2, 5, 1.0, 2.0, noise_basis='PERLIN_ORIGINAL')
        return H * base * (1 + tilt * x / Rr * .3) + H * .07 * det * (1 - r) - 60 * r
    return f


def far_range(sc, base=-1150):
    """the Himalaya around the summit: sculpted peaks (aretes, concave faces), snow on ledges, rock on steep faces"""
    out = []
    for i, (x, y, top, r) in enumerate(TOPS):
        H = top - base; f = peak_height_fn(H, r, i * 7 + 3)
        mm = mountain_mat()
        o = terrain(sc, size=2 * r, n=170, func=f, mat_snow=mm, mat_rock=mm, name='Peak%d' % i, wexp=1.0)
        o.location = (x, y, base); out.append(o)
    return out


def flag_line(sc, a, b, sag, n, mats, name='Flags', size=(.22, .26)):
    """prayer flags: a string with n cloth flags in the 5 Tibetan colours, sagging, each flag twisted by the wind"""
    mb = S.MB(name, mats + [M.get('rope', color=(120, 110, 96))]); rope = len(mats)
    a, b = Vector(a), Vector(b); pts = []
    for i in range(n + 1):
        t = i / n; p = a.lerp(b, t); p.z -= sag * 4 * t * (1 - t); pts.append(p)
    for i in range(n):
        mb.rod(pts[i], pts[i + 1], .006, rope, 4)
    for i in range(n):
        p = pts[i].lerp(pts[i + 1], .5); d = (pts[i + 1] - pts[i]).normalized(); w, h = size
        t = bmesh.new(); cols = 4; rows = 3; vv = []
        for r_ in range(rows + 1):
            row = []
            for c_ in range(cols + 1):
                u, v = c_ / cols, r_ / rows
                wave = .04 * math.sin(u * 5 + i * .7) * v + R.uniform(-.004, .004)
                row.append(t.verts.new((u * w - w / 2, wave, -v * h)))
            vv.append(row)
        for r_ in range(rows):
            for c_ in range(cols):
                t.faces.new((vv[r_][c_], vv[r_][c_ + 1], vv[r_ + 1][c_ + 1], vv[r_ + 1][c_]))
        rz = math.atan2(d.y, d.x)
        mb.take(t, i % len(mats), Matrix.Translation(p) @ Euler((R.uniform(-.25, .25) + .35, 0, rz)).to_matrix().to_4x4())
    me = mb.mesh()
    for m in me.materials:
        m.use_backface_culling = False
    o = S.place(sc, me, (0, 0, 0), kind='prayer flags'); o['kind'] = 'prayer flags'; o['a'] = tuple(a); o['b'] = tuple(b); return o


def flag_mats():
    return [M.get('cloth', color=c) for c in ((40, 90, 200), (240, 240, 236), (210, 40, 40), (40, 160, 80), (246, 200, 30))]


def oxygen_bottle():
    mb = S.MB('o2', [M.get('enamel', color=(236, 110, 30)), M.get('steel'), M.get('brass'), M.get('matte', color=(30, 30, 34)), M.get('paper', color=(240, 240, 240))])
    mb.cyl((0, 0, .26), .06, .46, 0, 16); mb.sph((0, 0, .49), (.06, .06, .04), 0, 16, 8); mb.sph((0, 0, .03), (.06, .06, .03), 0, 16, 6)
    mb.cyl((0, 0, .55), .018, .06, 1, 10); mb.cyl((0, 0, .59), .028, .03, 2, 12); mb.cyl((.03, 0, .58), .01, .05, 1, 8, rot=(0, math.pi / 2, 0))
    mb.cyl((0, 0, .2), .061, .08, 4, 16)   # label band
    mb.rod((.03, 0, .58), (.18, .05, .4), .006, 3, 5)
    return mb.mesh()


def tent(rng, col=(230, 160, 40)):
    mb = S.MB('tent', [M.get('nylon', color=col), M.get('nylon', color=(70, 80, 90)), M.get('steel'), M.get('rope'), M.get('snow')])
    t = bmesh.new(); n = 16; rows = 6; vv = []
    for r_ in range(rows + 1):
        row = []
        for i in range(n + 1):
            a = math.pi * i / n; v = r_ / rows
            x = (v - .5) * 2.1; sag = .08 * math.sin(i * 1.3 + r_) * (1 if 2 < i < n - 2 else 0)
            row.append(t.verts.new((x, .75 * math.cos(a), (.95 - .12 * abs(v - .5)) * math.sin(a) - sag)))
        vv.append(row)
    for r_ in range(rows):
        for i in range(n):
            t.faces.new((vv[r_][i], vv[r_][i + 1], vv[r_ + 1][i + 1], vv[r_ + 1][i]))
    mb.take(t, 0, Matrix.Identity(4))
    for x in (-.7, 0, .7):
        for i in range(n):
            a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
            mb.rod((x, .76 * math.cos(a0), .96 * math.sin(a0)), (x, .76 * math.cos(a1), .96 * math.sin(a1)), .008, 2, 4)
    mb.box((1.06, 0, .35), (.02, .5, .6), 1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.rod((sx * .8, sy * .7, .5), (sx * 1.4, sy * 1.3, 0), .004, 3, 4)
    mb.ico((0, .2, .8), .4, 4, 2, sq=(1.8, .7, .25))
    return mb.mesh()


def ice_axe():
    mb = S.MB('axe', [M.get('steel'), M.get('plastic', color=(40, 120, 200)), M.get('rubber')])
    mb.rod((0, 0, 0), (0, 0, .7), .014, 1, 8); mb.box((0, 0, .72), (.3, .025, .035), 0); mb.cyl((-.15, 0, .72), .01, .05, 0, 6, r2=.001, rot=(0, math.pi / 2, 0))
    mb.rod((0, 0, .1), (0, 0, .28), .017, 2, 8); return mb.mesh()


def trek_pole():
    mb = S.MB('pole', [M.get('steel'), M.get('rubber'), M.get('plastic', color=(220, 60, 40))])
    mb.rod((0, 0, 0), (0, 0, 1.2), .01, 0, 6); mb.rod((0, 0, 1.0), (0, 0, 1.25), .018, 1, 8); mb.cyl((0, 0, .12), .05, .01, 2, 12); return mb.mesh()


def survey_tripod():
    mb = S.MB('tripod', [M.get('steel', color=(200, 200, 190)), M.get('enamel', color=(220, 40, 40)), M.get('rope')])
    for a in (0, 2.09, 4.19):
        mb.rod((.9 * math.cos(a), .9 * math.sin(a), 0), (0, 0, 1.7), .025, 0, 8)
    mb.rod((0, 0, 1.6), (0, 0, 2.3), .02, 1, 8); mb.sph((0, 0, 2.32), (.05, .05, .05), 1, 10, 6)
    return mb.mesh()


def flag_pile(rng):
    """the summit heap: snow-frozen tangle of old prayer flags, khatas, a few oxygen bottles"""
    mats = flag_mats() + [M.get('snow'), M.get('cloth', color=(244, 238, 220))]
    mb = S.MB('pile', mats)
    mb.ico((0, 0, .1), .9, 5, 2, sq=(1.2, 1, .35))
    for i in range(90):
        a = rng.uniform(0, 6.28); r = rng.uniform(0, 1.0); z = .32 * (1 - r) + rng.uniform(0, .12)
        mb.box((r * math.cos(a), r * math.sin(a), z), (.22, .02, .18), rng.randrange(6), rx=rng.uniform(-1.2, 1.2), ry=rng.uniform(-.6, .6), rz=rng.uniform(0, 6.28))
    return mb.mesh()


def wood_sign(lines, colours=None, w=1.25, h=.7, strike=(), name='Sign'):
    """weathered plank sign on a post with hand-painted lettering; ~text~ = struck through"""
    pl = M.get('wood_grain', color=(156, 120, 84)); dk = M.get('wood_grain', color=(110, 82, 58)); paint = M.get('paper', color=(250, 248, 240), rough=.6)
    red = M.get('plastic', color=(214, 34, 30)); ink = M.get('matte', color=(34, 26, 24), rough=.6); nail = M.get('steel'); snow = M.get('snow')
    mb = S.MB(name, [pl, dk, paint, red, ink, nail, snow])
    mb.box((0, .04, .8), (.09, .07, 1.7), 1)
    for k in range(3):
        mb.box((0, 0, 1.3 + (k - 1) * h / 3), (w, .03, h / 3 - .008), 0, ry=R.uniform(-.008, .008))
    for sx in (-1, 1):
        for k in range(3):
            mb.sph((sx * (w / 2 - .05), -.017, 1.3 + (k - 1) * h / 3), (.012, .006, .012), 5, 6, 4)
    mb.ico((0, 0, 1.3 + h / 2 + .02), .1, 6, 2, sq=(5, .5, .35))
    n = len(lines); size = min(.2, h / (n + .4))
    for i, ln in enumerate(lines):
        txt, col = (ln if isinstance(ln, tuple) else (ln, None))
        struck = txt.startswith('~') and txt.endswith('~'); txt = txt.strip('~')
        z = 1.3 + h / 2 - (i + .5) * h / n - .01 + .03
        text_size = size
        props.text_into(mb, txt, 3 if col == 'red' else 4, (0, -.02, z), text_size, kind='marker', max_w=w * .86)
        if struck:
            mb.box((0, -.03, z + .005), (w * .8, .006, .025), 3, ry=.06)
    return mb.mesh()


def wand():
    """bamboo route-marker wand with a faded orange flag (Everest route markers)"""
    mb = S.MB('wand', [M.get('wood_grain', color=(200, 170, 110)), M.get('cloth', color=(240, 120, 40))])
    mb.rod((0, 0, -.3), (0, 0, 1.3), .008, 0, 5); mb.box((.12, 0, 1.18), (.22, .004, .12), 1, rz=.1); return mb.mesh()


def rope_coil():
    mb = S.MB('coil', [M.get('rope', color=(220, 70, 40))])
    for k in range(6):
        torus(mb, (0, 0, .025 * k), .22 - .006 * k, .016, 0, 26, 6)
    return mb.mesh()


def backpack():
    mb = S.MB('pack', [M.get('nylon', color=(60, 110, 190)), M.get('nylon', color=(40, 40, 46)), M.get('steel'), M.get('snow')])
    mb.sph((0, 0, .3), (.22, .16, .32), 0, 16, 10); mb.sph((0, -.15, .25), (.16, .06, .16), 1, 12, 8); mb.cyl((0, 0, .62), .2, .08, 1, 14)
    for sx in (-.1, .1): mb.rod((sx, .15, .55), (sx, .17, .1), .018, 1, 5)
    mb.rod((-.2, 0, .3), (.2, 0, .3), .012, 2); mb.ico((0, 0, .66), .14, 3, 2, sq=(1.3, 1, .35)); return mb.mesh()


def thermos():
    mb = S.MB('thermos', [M.get('steel', color=(160, 170, 180)), M.get('plastic', color=(200, 40, 40))])
    mb.cyl((0, 0, .15), .045, .3, 0, 16); mb.cyl((0, 0, .32), .048, .05, 1, 16); return mb.mesh()


def khata():
    """white silk offering scarf, draped"""
    mb = S.MB('khata', [M.get('cloth', color=(246, 242, 230))])
    t = bmesh.new(); vv = []
    for j in range(3):
        vv.append([t.verts.new((i * .1 - .35, j * .06, .03 * math.sin(i * 1.4) + .01)) for i in range(8)])
    for j in range(2):
        for i in range(7):
            t.faces.new((vv[j][i], vv[j][i + 1], vv[j + 1][i + 1], vv[j + 1][i]))
    mb.take(t, 0, Matrix.Identity(4)); me = mb.mesh(); me.materials[0].use_backface_culling = False; return me


def glove():
    """a lost down mitten: puffy palm, thumb, cuff with a leash loop"""
    mb = S.MB('glove', [M.get('nylon', color=(220, 70, 40)), M.get('nylon', color=(30, 30, 34)), M.get('snow')])
    mb.sph((0, 0, .03), (.07, .11, .035), 0, 14, 8); mb.sph((.065, -.02, .028), (.025, .045, .022), 0, 10, 6)
    mb.cyl((0, .12, .03), .05, .06, 1, 14, rot=(math.pi / 2, 0, 0)); mb.rod((0, .15, .03), (.04, .22, .02), .006, 1, 5)
    mb.sph((-.02, -.04, .06), (.04, .04, .012), 2, 8, 5); return mb.mesh()


def snow_stake():
    """aluminium snow picket, half buried, with a sling and carabiner"""
    mb = S.MB('stake', [M.get('steel', color=(190, 196, 205)), M.get('rope', color=(240, 200, 30)), M.get('chrome')])
    mb.box((0, 0, .25), (.04, .006, .5), 0); mb.box((.02, .0, .25), (.006, .04, .5), 0)
    for k in range(5):
        mb.cyl((0, -.004, .05 + k * .1), .006, .01, 2, 8, rot=(math.pi / 2, 0, 0))
    mb.rod((0, 0, .46), (.08, -.03, .3), .007, 1, 5); mb.rod((.08, -.03, .3), (.02, -.01, .2), .007, 1, 5)
    mb.cyl((.08, -.03, .29), .018, .004, 2, 10, rot=(0, math.pi / 2, 0)); return mb.mesh()


def goggles():
    """ski goggles: orange mirrored lens, foam frame, strap"""
    mb = S.MB('goggles', [M.get('plastic', color=(30, 30, 36)), M.get('chrome', color=(255, 150, 40)), M.get('nylon', color=(60, 120, 220))])
    mb.sph((0, 0, .03), (.09, .03, .045), 0, 16, 8); mb.sph((0, -.012, .03), (.082, .025, .038), 1, 16, 8)
    for sx in (-1, 1):
        mb.rod((sx * .09, 0, .03), (sx * .14, .09, .01), .012, 2, 4)
    return mb.mesh()


def food_tins(rng):
    """a few frozen food tins and a crushed can, the camp's leftovers"""
    mb = S.MB('tins', [M.get('steel'), M.get('paper', color=(220, 60, 40)), M.get('paper', color=(250, 200, 50))])
    for i in range(3):
        x, y = rng.uniform(-.15, .15), rng.uniform(-.15, .15)
        mb.cyl((x, y, .045), .035, .09, 0, 14); mb.cyl((x, y, .045), .0355, .055, 1 + i % 2, 14, caps=False)
    mb.cyl((.2, .05, .02), .033, .04, 0, 10, rot=(1.57, 0, .3)); return mb.mesh()


def snow_chunks(rng, n=7):
    mb = S.MB('chunks', [M.get('snow'), M.get('ice', color=(200, 225, 245))])
    for i in range(n):
        props.rock_into(mb, (rng.uniform(-.4, .4), rng.uniform(-.4, .4), 0), (rng.uniform(.06, .2), rng.uniform(.06, .16), rng.uniform(.05, .12)), i % 3 == 0, rng, sub=1, jag=.2)
    return mb.mesh()


def cloud_sea(sc, z=-1000, preset='day'):
    p = look.PRESETS[preset]; lit, sh = p['cloud']
    lit = tuple(min(1.0, c * 1.25 + .12) for c in lit)          # the cloud sea below reads brighter than the sky above it
    mat = M.cloud_soft(lit, sh)
    for i in range(150):
        a = R.uniform(0, 6.28); d = 400 + 16000 * R.random() ** 1.6
        LT.cloud(sc, (d * math.cos(a), d * math.sin(a), z + R.uniform(-60, 80)), R.uniform(500, 1400) * (1 + d / 5000), mat, seed=i, n=18)
    floor = tuple(l * .72 + s_ * .28 for l, s_ in zip(lit, sh))   # the floor sits in the puffs' shade: puffs read as relief
    fm = M.cloud_soft(floor, sh)
    g = S.MB('cloudfloor', [fm]); g.box((0, 0, z - 40), (700000, 700000, 10)); S.place(sc, g.mesh(), (0, 0, 0), kind='cloud floor')


def sky_clouds(sc, preset, n=10, dist=3000, zmin=300, zmax=1600):
    p = look.PRESETS[preset]; mat = M.cloud_soft(*p['cloud'])
    for i in range(n):
        a = R.uniform(.7, 2.5); d = R.uniform(dist * .6, dist)
        LT.cloud(sc, (d * math.cos(a), d * math.sin(a), R.uniform(zmin, zmax)), R.uniform(400, 900), mat, seed=100 + i, n=14)


def build_summit(sc, preset='day', cart=True, sign_lines=None, crater=False, umbrella_torn=False):
    """the main set. returns dict with anchor points for cameras and character cards"""
    rng = random.Random(5)
    mt = mountain_mat(snow=(238, 244, 253), rock=(62, 55, 60), thr=.42, name='summit_mt')
    terrain(sc, mat_snow=mt, mat_rock=mt)
    # far range: Lhotse south, Makalu SE, Cho Oyu W, Nuptse, plus a ring of lower peaks
    far_range(sc)
    cloud_sea(sc, preset=preset); sky_clouds(sc, preset)
    out = dict(cart=(0, 0, 0))
    if cart and not crater:
        me, info = props.build_cart(); S.place(sc, me, (0, 0, summit_height(0, 0)), rz=math.pi, kind='hero cart'); out['cart_info'] = info
    # sign beside the cart
    if sign_lines:
        S.place(sc, wood_sign(sign_lines), (-1.95, .7, summit_height(-1.95, .7) - .05), rz=math.pi - .25, kind='price sign')
    # summit tripod, flag pile and the flag lines radiating out (the iconic Everest summit)
    tp = (-3.4, 3.2); z = summit_height(*tp)
    S.place(sc, survey_tripod(), (tp[0], tp[1], z), kind='survey tripod'); S.place(sc, flag_pile(rng), (tp[0], tp[1], z), kind='flag pile')
    fm = flag_mats()
    for (bx, by, sag) in ((3.5, 6, .6), (6, -1, .9), (-8, -4, 1.0), (-9, 6, .8), (1, 9, .7), (4.5, -7, 1.1)):
        bz = summit_height(bx, by)
        S.place(sc, trek_pole(), (bx, by, bz), kind='flag pole')
        flag_line(sc, (tp[0], tp[1], z + 2.25), (bx, by, bz + 1.15), sag, int(Vector((bx - tp[0], by - tp[1])).length / .32), fm)
    # clusters: oxygen bottles, tents, axes, poles, rocks; never lines or grids
    o2 = oxygen_bottle(); ax = ice_axe(); po = trek_pole()
    rock = S.MB('rocks', [M.get('rock'), M.get('rock_band'), M.get('snow')])
    for i in range(7):
        props.rock_into(rock, (rng.uniform(-.6, .6), rng.uniform(-.6, .6), 0), (rng.uniform(.2, .6), rng.uniform(.2, .5), rng.uniform(.15, .35)), i % 2, rng)
    rock.ico((0, 0, .2), .45, 2, 2, sq=(1.2, 1, .25)); rme = rock.mesh()
    for k in range(170):
        a = rng.uniform(0, 6.28); d = rng.uniform(5.0, 40); x, y = d * math.cos(a), d * math.sin(a)
        if -2 < x < 4 and -30 < y < -4:   # keep the ridge path (camera sight line) clear
            continue
        S.place(sc, rme, (x, y, summit_height(x, y) - .1), rz=rng.uniform(0, 6.28), s=rng.uniform(.6, 2.2), kind='rock cluster')
    for c in ((-2.6, -1.8), (2.8, 1.4), (-4.6, .6), (3.6, -3.2), (-1.4, 3.4)):
        for (dx, dy), s in zip(((0, 0), (.25, .12), (.08, -.28)), (1, .95, .9)):
            x, y = c[0] + dx, c[1] + dy; S.place(sc, o2, (x, y, summit_height(x, y) + .02), rx=rng.uniform(1.2, 1.57), rz=rng.uniform(0, 6.28), s=s, kind='oxygen bottle')
    for c, col in (((-6.5, -2.5), (230, 160, 40)), ((6.8, 3.6), (200, 60, 50)), ((-7.5, 4.2), (60, 140, 210))):
        S.place(sc, tent(rng, col), (c[0], c[1], summit_height(*c) - .1), rz=rng.uniform(0, 6.28), kind='tent')
    for (x, y) in ((-1.6, -2.6), (2.4, -2.2), (-3.2, 1.6), (1.2, 2.6)):
        S.place(sc, ax, (x, y, summit_height(x, y) - .15), rx=rng.uniform(-.25, .25), ry=rng.uniform(-.25, .25), rz=rng.uniform(0, 6.28), kind='ice axe')
        S.place(sc, po, (x + .3, y + .2, summit_height(x, y) - .2), rx=rng.uniform(-.3, .3), kind='trekking pole')
    # the fixed rope down the SE ridge with anchors every few metres (the queue holds it)
    pts = [Vector((0.3 + .1 * t * t, -4 - t * 3.2, 0)) for t in range(16)]
    for p in pts:
        p.z = summit_height(p.x, p.y) + .9
    rp = S.MB('fixrope', [M.get('rope', color=(40, 120, 210)), M.get('steel')])
    for i in range(len(pts) - 1):
        rp.rod(pts[i], pts[i + 1] - Vector((0, 0, .2)), .009, 0, 5)
        rp.rod((pts[i].x, pts[i].y, pts[i].z - 1.0), pts[i], .012, 1, 6)
    S.place(sc, rp.mesh(), (0, 0, 0), kind='fixed rope')
    # footprints and crampon marks trampled into the plateau
    fp = S.MB('steps', [M.get('snow', color=(196, 210, 232), rough=.8)])
    for i in range(70):   # boot prints in pairs along trodden paths
        a = rng.uniform(0, 6.28); d = rng.uniform(1.4, 6); x, y = d * math.cos(a), d * math.sin(a); rz = a + rng.uniform(-.3, .3)
        for k in (-1, 1):
            px, py = x + k * .09 * math.cos(rz + 1.57), y + k * .09 * math.sin(rz + 1.57)
            fp.sph((px, py, summit_height(px, py) - .012), (.055, .13, .018), 0, 10, 5) if False else fp.sph((px, py, summit_height(px, py) - .013), (.13, .055, .016), 0, 10, 5)
    S.place(sc, fp.mesh(), (0, 0, 0), kind='footprints')
    # route wands down the ridge and around the plateau edge
    wme = wand()
    for i in range(14):
        t = i / 13; x, y = .8 + rng.uniform(-.6, .6) + t * 2.5, -3.5 - t * 40
        S.place(sc, wme, (x, y, summit_height(x, y)), rx=rng.uniform(-.15, .15), ry=rng.uniform(-.15, .15), rz=rng.uniform(0, 6.28), kind='route wand')
    for a in (.4, .85, 1.3, 1.85, 2.4, 3.0, 3.6, 4.1, 4.6, 5.1, 5.6, 6.1):
        x, y = 4.2 * math.cos(a), 4.2 * math.sin(a); S.place(sc, wme, (x, y, summit_height(x, y)), rx=rng.uniform(-.2, .2), rz=a, kind='route wand')
    # camp clutter in clusters (big + medium + small): rope coils, packs, thermoses, khatas, snow chunks
    rc_, bp, th, kh, ch = rope_coil(), backpack(), thermos(), khata(), snow_chunks(rng)
    gl, sk, gg, tn = glove(), snow_stake(), goggles(), food_tins(rng)
    for c in ((-3.0, -.6), (2.6, 2.2), (-.6, -3.0), (3.4, -1.0), (-2.2, 3.6), (4.6, 2.8), (-4.8, -2.2), (1.8, -4.4), (-3.8, 4.8)):
        x, y = c; z = summit_height(x, y)
        S.place(sc, gl, (x - .5, y - .25, summit_height(x - .5, y - .25) - .01), rz=rng.uniform(0, 6.28), kind='lost mitten')
        S.place(sc, sk, (x + .2, y - .5, summit_height(x + .2, y - .5) - .12), rx=rng.uniform(-.25, .25), rz=rng.uniform(0, 6.28), kind='snow picket')
        S.place(sc, gg, (x + .35, y + .4, summit_height(x + .35, y + .4) - .01), rz=rng.uniform(0, 6.28), kind='goggles')
        S.place(sc, tn, (x - .2, y + .55, summit_height(x - .2, y + .55) - .02), rz=rng.uniform(0, 6.28), kind='food tins')
        S.place(sc, bp, (x, y, z - .03), rz=rng.uniform(0, 6.28), rx=rng.uniform(-.3, .2), kind='backpack')
        S.place(sc, rc_, (x + .45, y + .1, summit_height(x + .45, y + .1) - .01), rz=rng.uniform(0, 6.28), kind='rope coil')
        S.place(sc, th, (x - .3, y + .3, summit_height(x - .3, y + .3) - .01), rx=1.57 * (rng.random() > .5), rz=rng.uniform(0, 6.28), kind='thermos')
    for i in range(40):
        a = rng.uniform(0, 6.28); d = rng.uniform(1.5, 5); x, y = d * math.cos(a), d * math.sin(a)
        S.place(sc, kh, (x, y, summit_height(x, y)), rz=rng.uniform(0, 6.28), kind='khata')
    for i in range(275):
        a = rng.uniform(0, 6.28); d = rng.uniform(1.8, 14); x, y = d * math.cos(a), d * math.sin(a)
        S.place(sc, ch, (x, y, summit_height(x, y) - .03), rz=rng.uniform(0, 6.28), s=rng.uniform(.6, 1.6), kind='snow chunks')
    out['tripod'] = (tp[0], tp[1], z)
    return out
