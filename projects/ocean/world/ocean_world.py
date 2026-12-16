"""Procedural sets for 'What if Earth had no oceans?' (Blender 5). Ground z = 0 near the stage, camera looks from -y toward +y.
Three sets: dunes (beach that is not a beach), road (desert highway + car + signs), town (desert main street, sushi bar, cinema).
Game look: sculpted dune heightfields, rippled sand material, ribbed saguaros, layered mesas, every prop modelled."""
import math, random, sys, os
sys.path.insert(0, '/home/user/everest_build/world'); sys.path.insert(0, '/home/user/cig_build/world'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from blender_look import materials as M, scatter as S
import props
import cig_world as CW
import gamelook as G

R = random.Random(7)
HF = [lambda x, y: 0.0]          # current set's ground height, so scattered props sit on the dunes


# ------------------------------------------------------------------ materials
def sand(c1=(232, 196, 140), c2=(206, 160, 104), name='g_sand'):
    """wind ripples (distorted waves across x), grain noise, darker troughs"""
    m, nt = G._new(name); L = nt.links.new; v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    w = nt.nodes.new('ShaderNodeTexWave'); w.bands_direction = 'Y'; w.inputs['Scale'].default_value = 2.2; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 3; L(v, w.inputs[0])
    g = G._noise(nt, v, 260, 2, .7)
    col = G._mix(nt, G._mr(nt, G._noise(nt, v, .35, 3), .3, .7, 0, 1), G._rgb(nt, c1), G._rgb(nt, c2))
    col = G._mul(nt, col, G._mr(nt, w.outputs['Fac'], 0, 1, .9, 1.05)); col = G._mul(nt, col, G._mr(nt, g, .3, .7, .93, 1.05))
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L(g, ad.inputs[0]); ad.inputs[1].default_value = .25; L(w.outputs['Fac'], ad.inputs[2])
    return G._finish(m, nt, col, .92, bump=ad.outputs[0], bump_k=.32, ao_k=.4)


def rockm(color=(176, 112, 76), name='g_rock'):
    """layered sandstone: horizontal strata bands + cracks"""
    m, nt = G._new(name); L = nt.links.new; v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    w = nt.nodes.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 1.6; w.inputs['Distortion'].default_value = 4; w.inputs['Detail'].default_value = 4; L(v, w.inputs[0])
    n = G._noise(nt, v, 9, 5, .6)
    col = G._mix(nt, G._mr(nt, w.outputs['Fac'], .2, .9, 0, 1), G._rgb(nt, color), G._rgb(nt, tuple(min(255, int(c * 1.22)) for c in color)))
    col = G._mul(nt, col, G._mr(nt, n, .3, .7, .82, 1.1))
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; L(w.outputs['Fac'], ad.inputs[0]); L(n, ad.inputs[1])
    return G._finish(m, nt, col, .85, bump=ad.outputs[0], bump_k=.45, ao_k=.6)


def cactusm(name='g_cactus'):
    m, nt = G._new(name); L = nt.links.new; v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    n = G._noise(nt, v, 40, 3, .6)
    col = G._mix(nt, G._mr(nt, G._noise(nt, v, 3, 2), .3, .7, 0, 1), G._rgb(nt, (70, 132, 72)), G._rgb(nt, (104, 160, 86)))
    col = G._mul(nt, col, G._mr(nt, n, .3, .7, .88, 1.08))
    return G._finish(m, nt, col, .55, coat=.15, bump=n, bump_k=.18, ao_k=.65)


def asphaltm(name='g_asphalt'):
    m, nt = G._new(name); v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    n = G._noise(nt, v, 180, 3, .7); cr = G._noise(nt, v, 4, 6, .65)
    col = G._mul(nt, G._rgb(nt, (78, 76, 74)), G._mr(nt, n, .3, .7, .85, 1.12)); col = G._mul(nt, col, G._mr(nt, cr, .5, .56, .8, 1.0))
    return G._finish(m, nt, col, .8, bump=n, bump_k=.3)


def water(name='g_water'):
    m, nt = G._new(name); v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    n = G._noise(nt, v, 14, 3, .5)
    return G._finish(m, nt, G._rgb(nt, (80, 165, 195)), .06, coat=1.0, bump=n, bump_k=.05, ao_k=.2)


def mats():
    M_ = CW.mats(); g = M.get
    M_.update(cardboard=g('paper', color=(190, 150, 100)), orange=g('plaster', color=(236, 130, 50), rough=.5), purple=g('plaster', color=(130, 90, 180), rough=.5))
    M_ = G.game_mats(M_)
    M_.update(sand=sand(), sand2=sand((222, 182, 126), (196, 150, 96), 'g_sand2'), rock=rockm(), rock2=rockm((150, 92, 66), 'g_rock2'), cactus=cactusm(),
              asphalt=asphaltm(), water=water(), wetsand=sand((176, 136, 92), (150, 112, 74), 'g_wetsand'), carpaint=G.solid((40, 150, 200), .25, coat=.9, name='g_carpaint'), carcream=G.solid((240, 232, 210), .3, coat=.6, name='g_carcream'),
              chrome=G.brushed((220, 222, 226), name='g_chrome', rough=.12), tyre=G.solid((34, 34, 36), .85, name='g_tyre'), glassc=M.glass(),
              signwood=G.woodgrain((176, 128, 80), .7, coat=.0, name='g_signwood'), oldwood=G.woodgrain((150, 120, 90), .8, coat=.0, name='g_oldwood', scale=2.0),
              paintw=G.solid((236, 232, 220), .6, name='g_paintw'), paintr=G.solid((206, 70, 60), .55, name='g_paintr'), painty=G.solid((240, 196, 60), .5, name='g_painty'),
              paintb=G.solid((60, 110, 180), .5, name='g_paintb'), towel=G.fabric((240, 90, 110), 'g_towel', 120), towel2=G.fabric((70, 170, 220), 'g_towel2', 120),
              umbr=G.fabric((246, 246, 240), 'g_umbr', 90), umbr2=G.fabric((236, 70, 70), 'g_umbr2', 90), ring=G.solid((250, 120, 60), .3, coat=.8, name='g_ring'),
              ring2=G.solid((255, 255, 255), .3, coat=.8, name='g_ring2'), bone=G.solid((236, 226, 200), .7, name='g_bone'), dry=G.woodgrain((150, 120, 84), .9, coat=0, name='g_dry', scale=6),
              cooler=G.solid((60, 140, 200), .4, coat=.4, name='g_cooler'), coolerw=G.solid((240, 240, 236), .4, name='g_coolerw'), pole=G.woodgrain((110, 84, 60), .9, coat=0, name='g_pole'),
              neon=M.emissive_lamp(color=(255, 120, 150), strength=2.2), bulb=M.emissive_lamp(color=(255, 220, 150), strength=2.4), poster=G.solid((30, 50, 90), .6, name='g_poster'),
              mesa=rockm((196, 120, 84), 'g_mesa'), straw=G.solid((222, 196, 120), .8, name='g_straw'), tin=G.brushed((176, 180, 184), name='g_tin', rough=.35))
    return M_


# ------------------------------------------------------------------ helpers
def dune_mesh(name, mat, xr, yr, n, hfun):
    """heightfield grid over xr x yr with n x n quads; hfun(x, y) -> z"""
    bm = bmesh.new(); (x0, x1), (y0, y1) = xr, yr; vs = []
    for j in range(n + 1):
        row = []
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n; y = y0 + (y1 - y0) * j / n; row.append(bm.verts.new((x, y, hfun(x, y))))
        vs.append(row)
    for j in range(n):
        for i in range(n):
            f = bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i])); f.smooth = True
    HF[0] = hfun
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def dunes_h(flat_r=3.5, seed=0, amp=1.0):
    """flat stage near the origin, rolling crescent dunes rising behind it"""
    ph = seed * 1.7
    def h(x, y):
        d = max(0.0, math.hypot(x * .7, y - 2.0) - flat_r)
        k = min(1.0, d / 6.0)
        z = (1.6 * math.sin(x * .19 + y * .07 + ph) ** 2 + 1.1 * math.sin(x * .41 - y * .13 + ph * 2) + .7 * math.sin(y * .23 + ph)) * k * amp
        z += 2.2 * k * k * amp + .04 * math.sin(x * 2.3) * math.sin(y * 1.7) * k
        return z
    return h


def saguaro(mb, c, h, mt, seed=0):
    """ribbed saguaro: trunk of 8 thin ribs around a core, 1-2 bent arms, a flower crown"""
    r = random.Random(seed); x, y, z = c; tr = .13 * h / 2.2
    mb.cyl((x, y, z + h / 2), tr, h, mt, 14); mb.ico((x, y, z + h), tr, mt, 2)
    for k in range(10):
        a = k * 2 * math.pi / 10; mb.cyl((x + math.cos(a) * tr, y + math.sin(a) * tr, z + h / 2 - .02), tr * .28, h - .1, mt, 6)
    for s in r.sample((-1, 1), r.choice((1, 2))):
        az = h * r.uniform(.35, .55); L = h * r.uniform(.25, .4); ox = s * tr * 3.2
        mb.cyl((x + s * tr * 1.7, y, z + az), tr * .7, tr * 1.5, mt, 10, rot=(0, math.pi / 2, 0))
        mb.cyl((x + ox, y, z + az + L / 2), tr * .7, L, mt, 12); mb.ico((x + ox, y, z + az + L), tr * .7, mt, 2)
    return (x, y, z + h)


def barrel_cactus(mb, c, r, mt, mf):
    x, y, z = c; mb.ico((x, y, z + r * .8), r, mt, 2, sq=(1, 1, .9))
    for k in range(12):
        a = k * math.pi / 6; mb.ico((x + math.cos(a) * r * .8, y + math.sin(a) * r * .8, z + r * .8), r * .32, mt, 1, sq=(1, 1, 2.2))
    for k in range(5):
        a = k * 2 * math.pi / 5; mb.ico((x + math.cos(a) * r * .22, y + math.sin(a) * r * .22, z + r * 1.62), r * .14, mf, 1)


def prickly(mb, c, s, mt, mf, seed=0):
    """prickly pear: chain of flattened pads"""
    r = random.Random(seed); x, y, z = c
    pads = [((x, y, z + .25 * s), 0)]
    for i in range(5):
        (px, py, pz), a = r.choice(pads); na = a + r.uniform(-.8, .8)
        q = (px + math.sin(na) * .22 * s, py + r.uniform(-.05, .05), pz + math.cos(na) * .26 * s); pads.append((q, na))
    for (q, a) in pads:
        mb.ico(q, .16 * s, mt, 2, sq=(1, .28, 1.25))
        if r.random() < .5:
            mb.ico((q[0], q[1], q[2] + .2 * s), .04 * s, mf, 1)


def shrub(mb, c, s, mt, seed=0):
    """dry tumble shrub: a tangle of thin bent twigs"""
    r = random.Random(seed); x, y, z = c
    for k in range(26):
        a = r.uniform(0, 2 * math.pi); e = r.uniform(.2, 1.2); L = r.uniform(.25, .5) * s
        b = (x + math.cos(a) * math.cos(e) * L, y + math.sin(a) * math.cos(e) * L, z + math.sin(e) * L)
        mb.rod((x, y, z + .03), b, .008 * s, mt, 4)
        mb.rod(b, (b[0] + r.uniform(-.1, .1) * s, b[1] + r.uniform(-.1, .1) * s, b[2] + r.uniform(0, .12) * s), .005 * s, mt, 4)


def rock(mb, c, s, mt, seed=0):
    r = random.Random(seed); x, y, z = c
    for k in range(r.randint(2, 4)):
        q = r.uniform(.18, .34) * s
        props.rock_into(mb, (x + r.uniform(-.3, .3) * s, y + r.uniform(-.2, .2) * s, z + .05 * s), (q, q * r.uniform(.7, 1), q * r.uniform(.6, .9)), mt, r, 2)


def mesa(mb, c, w, h, mt, seed=0):
    """flat-topped butte built from stacked tapering strata"""
    r = random.Random(seed); x, y, z = c; n = 5
    for i in range(n):
        f = 1 - i * .07; mb.cyl((x + r.uniform(-.4, .4), y, z + h * (i + .5) / n), w * f / 2, h / n + .05, mt, 14, r2=w * (f - .06) / 2)
    mb.cyl((x, y, z - h * .25), w * .9, h * .5, mt, 14, r2=w * .55)


def skull(mb, c, mt):
    x, y, z = c; mb.ico((x, y, z + .07), .09, mt, 2, sq=(1, 1.2, .8)); mb.ico((x, y - .1, z + .05), .05, mt, 2, sq=(1, 1, .7))
    for s in (-1, 1):
        mb.rod((x + s * .07, y, z + .1), (x + s * .28, y + .05, z + .24), .018, mt, 6)


def ring(mb, c, R_, r, m1, m2, plane='xy', n=16):
    x, y, z = c
    for k in range(n):
        a = k * 2 * math.pi / n
        p = (x + math.cos(a) * R_, y + math.sin(a) * R_, z) if plane == 'xy' else (x + math.cos(a) * R_, y, z + math.sin(a) * R_)
        mb.ico(p, r, m1 if (k // 2) % 2 else m2, 2)


def umbrella(mb, c, h, mp, m1, m2, tilt=.15):
    """beach umbrella: 12 alternating-colour canopy wedges (real cone, scalloped rim), pole, finial"""
    from mathutils import Matrix
    x, y, z = c; top = (x + tilt * h, y, z + h); rr, dz = 1.0, .38
    mb.rod((x, y, z - .3), top, .02, mp, 8)
    for k in range(12):
        a, b = k * math.pi / 6, (k + 1) * math.pi / 6; t = bmesh.new()
        ap = t.verts.new((top[0], top[1], top[2] + .05))
        ra = t.verts.new((top[0] + math.cos(a) * rr, top[1] + math.sin(a) * rr, top[2] - dz))
        rb = t.verts.new((top[0] + math.cos(b) * rr, top[1] + math.sin(b) * rr, top[2] - dz))
        m_ = (top[0] + math.cos((a + b) / 2) * rr * .93, top[1] + math.sin((a + b) / 2) * rr * .93, top[2] - dz + .07)
        rm = t.verts.new(m_); t.faces.new((ap, ra, rm)); t.faces.new((ap, rm, rb))
        mb.take(t, m1 if k % 2 else m2, Matrix.Identity(4))
        mb.rod((top[0], top[1], top[2] - .02), (top[0] + math.cos(a) * rr * .95, top[1] + math.sin(a) * rr * .95, top[2] - dz + .02), .006, mp, 4)
    mb.ico((top[0], top[1], top[2] + .07), .05, mp, 2)


def signpost(mb, c, lines, mp, mb_, mt, h=2.2):
    """wooden post with arrow boards; lines = [(text, dir)]"""
    x, y, z = c; mb.cyl((x, y, z + h / 2), .06, h, mp, 10)
    for i, (txt, d) in enumerate(lines):
        zz = z + h - .3 - i * .46; w = .3 + .15 * len(txt)
        mb.box((x + d * w / 2, y - .02, zz), (w, .05, .38), mb_)
        mb.box((x + d * (w + .1), y - .02, zz), (.22, .05, .22), mb_, ry=math.pi / 4)
        props.text_into(mb, txt, mt, (x + d * w / 2, y - .055, zz - .09), .22, kind='block', max_w=w - .08)


def car(mb, c, I):
    """retro station wagon, side toward camera (-y), nose to +x"""
    x, y, z = c
    mb.box((x, y, z + .55), (3.9, 1.7, .55), I['carpaint']); mb.box((x - .3, y, z + 1.05), (2.6, 1.55, .5), I['carcream'])
    mb.box((x - .3, y - .78, 1.06 + z), (2.4, .02, .38), I['glassc']); mb.box((x - .3, y + .78, 1.06 + z), (2.4, .02, .38), I['glassc'])
    mb.box((x + 1.04, y, z + 1.05), (.04, 1.45, .42), I['glassc'], ry=-.35)
    for s in (-1, 1):
        mb.box((x + s * 1.97, y, z + .4), (.08, 1.75, .14), I['chrome'])
        for t in (-1, 1):
            mb.cyl((x + s * 1.3, y + t * .86, z + .34), .34, .26, I['tyre'], 18, rot=(math.pi / 2, 0, 0))
            mb.cyl((x + s * 1.3, y + t * .99, z + .34), .17, .02, I['chrome'], 14, rot=(math.pi / 2, 0, 0))
        mb.cyl((x + 1.96, y + s * .6, z + .62), .1, .04, I['bulb'], 12, rot=(0, math.pi / 2, 0))
    mb.box((x, y - .86, z + .7), (3.8, .02, .05), I['chrome'])
    for k in range(6):                                                                                  # roof rack + surfboard + suitcases
        mb.rod((x - 1.4 + k * .45, y - .7, z + 1.33), (x - 1.4 + k * .45, y + .7, z + 1.33), .015, I['chrome'])
    mb.ico((x - .3, y - .3, z + 1.42), .3, I['painty'], 2, sq=(7, 1, .2))
    mb.box((x - .9, y + .35, z + 1.5), (.7, .45, .3), I['paintr']); mb.box((x + .1, y + .35, z + 1.48), (.5, .4, .26), I['paintb'])
    return dict(hood=(x + 1.5, y - .2, z + .84), car=(x, y - .9, z + .9), roof=(x - .3, y, z + 1.6))


def poles(mb, xs, y0, y1, n, I):
    for k in range(n):
        y = y0 + (y1 - y0) * k / (n - 1); h = 6.0
        mb.cyl((xs, y, h / 2), .1, h, I['pole'], 8); mb.box((xs, y, h - .4), (1.4, .1, .1), I['pole'])
        for s in (-1, 0, 1):
            mb.ico((xs + s * .6, y, h - .32), .05, I['coolerw'], 1)
        if k < n - 1:
            for s in (-1, 1):
                y2 = y0 + (y1 - y0) * (k + 1) / (n - 1)
                mb.rod((xs + s * .6, y, h - .3), (xs + s * .6, (y + y2) / 2, h - 1.0), .008, I['black']); mb.rod((xs + s * .6, (y + y2) / 2, h - 1.0), (xs + s * .6, y2, h - .3), .008, I['black'])



def kit(name, M_, names):
    mb = S.MB(name, [M_[n] for n in names]); return mb, {n: i for i, n in enumerate(names)}


FLORA = ['cactus', 'dry', 'rock', 'rock2', 'bone', 'paintr', 'painty', 'pink', 'sand2']


def desert_flora(sc, M_, n, area, exclude, seed):
    mb, I = kit('flora%d' % seed, M_, FLORA); r = random.Random(seed); (x0, x1), (y0, y1) = area; placed = 0; tries = 0
    while placed < n and tries < n * 20:
        tries += 1; x = r.uniform(x0, x1); y = r.uniform(y0, y1)
        if any(abs(x - ex) < ew and abs(y - ey) < eh for ex, ey, ew, eh in exclude):
            continue
        k = r.random(); z = HF[0](x, y) - .03
        if k < .22:
            saguaro(mb, (x, y, z), r.uniform(1.8, 3.4), I['cactus'], r.randint(0, 99))
        elif k < .4:
            barrel_cactus(mb, (x, y, z), r.uniform(.18, .3), I['cactus'], I['pink'])
        elif k < .55:
            prickly(mb, (x, y, z), r.uniform(.8, 1.3), I['cactus'], I['painty'], r.randint(0, 99))
        elif k < .78:
            shrub(mb, (x, y, z), r.uniform(.8, 1.4), I['dry'], r.randint(0, 99))
        else:
            rock(mb, (x, y, z), r.uniform(.6, 1.6), I['rock'] if r.random() < .6 else I['rock2'], r.randint(0, 99))
        placed += 1
    S.place(sc, mb.mesh(), (0, 0, 0), kind='flora')


def ripples_scatter(sc, M_, area, n, seed):
    """small sand mounds + pebbles: breaks the flat stage floor"""
    mb, I = kit('pebbles%d' % seed, M_, ['sand2', 'rock', 'rock2']); r = random.Random(seed); (x0, x1), (y0, y1) = area
    for k in range(n):
        x = r.uniform(x0, x1); y = r.uniform(y0, y1); z0 = HF[0](x, y)
        if r.random() < .3:
            mb.ico((x, y, z0 - .02), r.uniform(.15, .4), I['sand2'], 2, sq=(1.6, 1, .18))
        else:
            mb.ico((x, y, z0 + .01), r.uniform(.015, .05), I['rock' if r.random() < .5 else 'rock2'], 1, sq=(1, 1, .6))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='pebbles')


def horizon_mesas(sc, M_, y, seed, n=7, spread=90):
    mb, I = kit('mesas%d' % seed, M_, ['mesa', 'rock2']); r = random.Random(seed)
    for k in range(n):
        x = -spread / 2 + spread * (k + r.uniform(.2, .8)) / n
        mesa(mb, (x, y + r.uniform(-8, 12), -1), r.uniform(8, 18), r.uniform(4, 11), I['mesa' if k % 2 else 'rock2'], r.randint(0, 99))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='mesas')


# ------------------------------------------------------------------ 1,3,5,6,9,10. the "beach": dunes forever
def build_dunes(sc, M_, info):
    dune_mesh('dunes', M_['sand'], (-60, 60), (-5, 110), 160, dunes_h(6.0, 1, 1.1))
    horizon_mesas(sc, M_, 130, 3)
    mb, I = kit('beach', M_, ['paintb', 'umbr', 'umbr2', 'chrome', 'towel', 'towel2', 'ring', 'ring2', 'cooler', 'coolerw', 'signwood', 'black', 'paintr', 'water', 'wetsand', 'rock', 'bone', 'painty', 'straw', 'sand2'])
    umbrella(mb, (1.3, 2.6, 0), 2.1, I['chrome'], I['umbr'], I['umbr2'])
    mb.box((.9, 2.3, .012), (1.0, 1.9, .015), I['towel']); mb.box((-.6, 2.5, .012), (.9, 1.8, .015), I['towel2'])
    for k in range(4):                                                                                    # towel stripes
        mb.box((.9, 1.5 + k * .5, .022), (1.0, .08, .004), I['coolerw'])
    mb.box((2.2, 2.9, .22), (.6, .4, .44), I['cooler']); mb.box((2.2, 2.9, .46), (.64, .44, .06), I['coolerw']); mb.rod((1.95, 2.9, .5), (2.45, 2.9, .5), .015, I['coolerw'])
    mb.box((.1, 4.0, .7), (.06, .06, 1.4), I['signwood']); mb.box((.1, 3.96, 1.3), (1.5, .05, .55), I['signwood'])
    props.text_into(mb, 'BEACH', I['paintr'], (.1, 3.93, 1.18), .36, kind='block', max_w=1.35)
    mb.box((.1, 3.96, .82), (1.1, .05, .3), I['signwood']); props.text_into(mb, '8000 km', I['black'], (.1, 3.93, .74), .2, kind='block', max_w=1.0)
    mb.cyl((2.0, 2.2, .07), .07, .14, I['painty'], 10); mb.cyl((2.15, 2.15, .06), .06, .12, I['paintr'], 10)     # bucket + spade
    mb.rod((1.75, 2.0, .02), (1.55, 2.25, .3), .015, I['signwood'])
    px, py = 3.6, 6.0                                                                                       # the last puddle (scenes 9-10)
    mb.cyl((px, py, .02), .62, .012, I['water'], 40, r2=.64); rock(mb, (px + .75, py + .3, 0), .22, I['rock'], 3)
    rr_ = random.Random(5)
    for k in range(14):
        a = k * 2 * math.pi / 14; q = .62 + rr_.uniform(-.06, .1)
        mb.ico((px + math.cos(a) * q, py + math.sin(a) * q * .9, -.005), rr_.uniform(.2, .3), I['wetsand'], 2, sq=(1.3, 1, .05))
    skull_at = (4.7, 6.9, 0); skull(mb, skull_at, I['bone'])
    ring(mb, (-.2, 1.7, .08), .26, .09, I['ring'], I['ring2'], n=18)
    for s_ in (-1, 1):
        mb.ico((1.0 + s_ * .12, 1.6, .03), .12, I['paintb'] if 'paintb' in I else I['ring'], 1, sq=(.6, 1.6, .2))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='beach')
    ripples_scatter(sc, M_, ((-5, 5), (3.6, 9)), 70, 2)
    desert_flora(sc, M_, 26, ((-14, 14), (6, 30)), [(0, 3, 3, 3), (3.6, 6.0, 1.8, 1.6)], 4)
    desert_flora(sc, M_, 10, ((-7, 7), (.5, 6)), [(0, 3, 2.8, 2.5), (3.6, 4.5, 2.0, 3.0)], 9)
    info.update(umbrella=(1.4, 2.6, 2.0), towel=(.9, 2.2, .05), towel2=(-.6, 2.4, .05), cooler=(2.2, 2.9, .5), sign=(.1, 3.95, 1.3), ring=(-.2, 1.7, .1), puddle=(px, py, .02), skull=skull_at, sky=(.3, 10, 5.0))


# ------------------------------------------------------------------ 2,4,8. desert highway
def build_road(sc, M_, info):
    dune_mesh('roadside', M_['sand'], (-60, 60), (-12, 140), 140, dunes_h(6.0, 2, .8))
    horizon_mesas(sc, M_, 150, 5, 8, 120)
    mb, I = kit('road', M_, ['asphalt', 'paintw', 'painty', 'sand2', 'pole', 'coolerw', 'black'])
    mb.box((.5, 70, .02), (4.2, 160, .04), I['asphalt']); mb.box((.5, 70, .01), (5.0, 160, .02), I['sand2'])
    for k in range(60):
        mb.box((.5, -8 + k * 2.6, .045), (.1, 1.3, .006), I['painty'])
    for s in (-1, 1):
        mb.box((.5 + s * 1.95, 70, .045), (.08, 160, .006), I['paintw'])
    poles(mb, 4.2, 2, 120, 12, I)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='road')
    mc, J = kit('car', M_, ['carpaint', 'carcream', 'glassc', 'chrome', 'tyre', 'bulb', 'painty', 'paintr', 'paintb'])
    pc = car(mc, (-1.2, 3.4, 0), J); S.place(sc, mc.mesh(), (0, 0, 0), kind='car')
    ms, K = kit('signs', M_, ['pole', 'signwood', 'black', 'paintr', 'paintw', 'paintb', 'painty'])
    signpost(ms, (1.9, 2.6, 0), [('SEA 8000 km', -1), ('BEACH 8000 km', -1), ('NEW YORK 7500 km', -1)], K['pole'], K['signwood'], K['black'], 2.9)
    ms.box((3.6, 6.5, 2.0), (2.4, .1, 1.3), K['paintw']); ms.rod((2.8, 6.5, 0), (2.8, 6.5, 1.4), .05, K['pole']); ms.rod((4.4, 6.5, 0), (4.4, 6.5, 1.4), .05, K['pole'])
    props.text_into(ms, 'NEXT WATER', K['paintb'], (3.6, 6.44, 2.25), .34, kind='block', max_w=2.2); props.text_into(ms, '3000 km', K['paintr'], (3.6, 6.44, 1.75), .44, kind='block', max_w=2.2)
    S.place(sc, ms.mesh(), (0, 0, 0), kind='signs')
    desert_flora(sc, M_, 30, ((-16, 16), (5, 40)), [(.5, 20, 3.2, 40)], 11)
    desert_flora(sc, M_, 8, ((-6, 6), (1, 6)), [(.5, 4, 2.8, 4), (-1.2, 3.4, 2.4, 1.3), (2.0, 2.4, .6, .5)], 12)
    ripples_scatter(sc, M_, ((-6, 6), (5, 10)), 60, 3)
    info.update(sign=(1.9, 2.6, 2.5), next=(3.6, 6.5, 2.0), road=(.5, 8, 0), **pc)


# ------------------------------------------------------------------ 7. desert town: sushi bar that sells sand, cinema
def build_town(sc, M_, info):
    dune_mesh('townsand', M_['sand'], (-60, 60), (-12, 120), 120, dunes_h(8.0, 3, .9))
    horizon_mesas(sc, M_, 120, 8)
    mb, I = kit('town', M_, ['oldwood', 'signwood', 'paintw', 'paintr', 'painty', 'paintb', 'black', 'glassc', 'neon', 'bulb', 'poster', 'tin', 'pole', 'straw', 'coolerw', 'sand2'])
    def front(x, w, h, body, trim, sign, sm, sh=.5):
        mb.box((x, 5.2, h / 2), (w, 2.0, h), body); mb.box((x, 4.18, h + .35), (w, .1, .9), body)           # false front
        mb.box((x, 4.12, h + .35), (w * .8, .04, sh), trim)
        props.text_into(mb, sign, sm, (x, 4.08, h + .22), .42, kind='block', max_w=w * .74)
        mb.box((x, 4.18, .1), (w + .2, .5, .2), I['oldwood']); mb.box((x, 3.6, 2.5), (w, 1.2, .06), I['oldwood'], rx=-.12)   # boardwalk + awning
        for s in (-1, 1):
            mb.rod((x + s * (w / 2 - .08), 3.05, 0), (x + s * (w / 2 - .08), 3.05, 2.45), .045, I['pole'])
        mb.box((x - w * .2, 4.16, 1.0), (.9, .04, 1.9), I['oldwood']); mb.box((x + w * .22, 4.16, 1.4), (1.0, .03, .9), I['glassc'])
    front(-1.75, 2.4, 3.0, I['paintb'], I['paintw'], 'SUSHI', I['black'])
    mb.rod((-2.5, 4.03, 3.5), (-1.0, 4.03, 3.05), .03, I['paintr']); mb.rod((-2.5, 4.03, 3.05), (-1.0, 4.03, 3.5), .03, I['paintr'])   # SUSHI crossed out
    mb.box((-1.75, 4.06, 2.0), (2.0, .04, .42), I['painty']); props.text_into(mb, 'SAND-WICHES', I['black'], (-1.75, 4.03, 1.9), .24, kind='block', max_w=1.85)
    front(1.85, 2.7, 3.3, I['paintr'], I['painty'], 'CINEMA', I['black'])
    for k in range(10):
        mb.ico((.7 + k * .26, 4.06, 3.9), .05, I['bulb'], 1)
    mb.box((2.1, 4.1, 1.35), (1.3, .03, 1.9), I['poster'])                                                    # TITANIC poster: a steam train
    props.text_into(mb, 'TITANIC', I['painty'], (2.1, 4.07, 2.0), .3, kind='block', max_w=1.2)
    tx, tz = 2.1, .9
    mb.box((tx - .1, 4.06, tz), (.7, .03, .3), I['black']); mb.cyl((tx + .3, 4.05, tz + .05), .12, .04, I['black'], 12, rot=(math.pi / 2, 0, 0))
    mb.box((tx - .35, 4.06, tz + .28), (.22, .03, .3), I['black']); mb.box((tx + .14, 4.06, tz + .25), (.08, .03, .22), I['black'])
    for k in range(3):
        mb.cyl((tx - .32 + k * .28, 4.05, tz - .17), .08, .04, I['paintr'], 12, rot=(math.pi / 2, 0, 0))
    for k in range(4):
        mb.ico((tx + .16 + k * .08, 4.05, tz + .45 + k * .09), .05 + k * .015, I['coolerw'], 1)
    props.text_into(mb, 'NOW ON A TRAIN', I['paintw'], (2.1, 4.07, .5), .08, kind='block', max_w=1.2)
    for k, x in enumerate((-3.4, .0, 3.6)):                                                                   # barrels + crates + trough
        mb.cyl((x, 3.6, .4), .3, .8, I['oldwood'], 14); mb.cyl((x, 3.6, .2), .31, .05, I['tin'], 14); mb.cyl((x, 3.6, .62), .31, .05, I['tin'], 14)
    mb.box((-.3, 3.2, .25), (1.3, .5, .5), I['oldwood']); mb.box((-.3, 3.2, .49), (1.2, .42, .03), I['sand2'])
    props.text_into(mb, 'WATER', I['black'], (-.3, 2.94, .26), .1, kind='block', max_w=1.0)
    wx = 6.3                                                                                                   # dry water tower
    for s in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
        mb.rod((wx + s[0] * .8, 9 + s[1] * .8, 0), (wx + s[0] * .6, 9 + s[1] * .6, 4.5), .06, I['pole'])
    mb.cyl((wx, 9, 5.3), 1.2, 1.6, I['oldwood'], 18); mb.cyl((wx, 9, 6.3), 1.3, .5, I['tin'], 18, r2=.1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='town')
    desert_flora(sc, M_, 24, ((-18, 18), (9, 35)), [(0, 9, 6, 3)], 21)
    desert_flora(sc, M_, 5, ((-6, 6), (.5, 3)), [(0, 1.8, 2.5, 1.6)], 22)
    ripples_scatter(sc, M_, ((-6, 6), (.3, 2.6)), 40, 5)
    info.update(sushi=(-1.75, 4.1, 3.3), sandwich=(-1.75, 4.06, 2.0), poster=(2.1, 4.1, 1.5), trough=(-.3, 3.2, .5))
