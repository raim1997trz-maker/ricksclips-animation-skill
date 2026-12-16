"""Procedural sets for 'Who invented the ball?' (Blender 5). Ground z = 0 near the stage, camera looks from -y toward +y.
Five sets, game look (every prop modelled, sculpted ground, real 3D leaves):
  egypt    - mud-brick village on the Nile edge, palms, pyramids on the horizon, baskets of straw balls (2000 BC)
  court    - Olmec ball court: sloped stone walls with stone rings, colossal stone head, stepped temple, jungle (1600 BC)
  village  - medieval street: timber-frame houses, cobbles, pig pen with a pig, well, hay
  workshop - Victorian ball maker's workshop: bench, leather panels, hanging bladders, brass pump (1860s)
  field    - modern park football pitch: mowing stripes, goal with net, trees, floodlights"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, '/home/user/everest_build/world'); sys.path.insert(0, '/home/user/cig_build/world'); sys.path.insert(0, HERE); sys.path.insert(0, '/home/user/ocean_build/world')
import bpy, bmesh
from mathutils import Matrix, Vector, Euler
from blender_look import materials as M, scatter as S
import props
import cig_world as CW
import gamelook as G
import ocean_world as OW

HF = OW.HF


# ------------------------------------------------------------------ materials
def stone(c=(150, 146, 128), name='g_stone', scale=4.0):
    """carved stone blocks: noise colour, moss in the cracks, chisel bump"""
    m, nt = G._new(name); v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    n = G._noise(nt, v, scale, 5, .6); n2 = G._noise(nt, v, 30, 3, .6)
    col = G._mix(nt, G._mr(nt, G._noise(nt, v, .8, 3), .35, .65, 0, 1), G._rgb(nt, c), G._rgb(nt, tuple(min(255, int(x * 1.18)) for x in c)))
    col = G._mul(nt, col, G._mr(nt, n, .3, .7, .78, 1.1))
    col = G._mix(nt, G._mr(nt, n2, .62, .7, 0, .55), col, G._rgb(nt, (86, 112, 64)))
    return G._finish(m, nt, col, .88, bump=n, bump_k=.55, ao_k=.7)


def grassm(c1=(80, 160, 64), c2=(110, 184, 80), name='g_pitch'):
    """lawn on object coords (the heightfield has no UVs): patchy two-tone green + blade-scale bump"""
    m, nt = G._new(name); v = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    n = G._noise(nt, v, 220, 3, .7)
    col = G._mix(nt, G._mr(nt, G._noise(nt, v, .6, 3), .3, .7, 0, 1), G._rgb(nt, c1), G._rgb(nt, c2))
    col = G._mul(nt, col, G._mr(nt, n, .3, .7, .85, 1.08))
    return G._finish(m, nt, col, .9, bump=n, bump_k=.3, ao_k=.5)


def mats():
    M_ = OW.mats()                                  # cig base + game-art swaps + the no-oceans kit (sand, rock, wood, paint ...)
    M_.update(
        mudbrick=G.bricks((196, 150, 102), (178, 134, 90), mortar=(214, 186, 140), name='g_mudbrick'),
        limestone=OW.rockm((196, 164, 114), 'g_lime'), stone=stone(), stone2=stone((128, 132, 120), 'g_stone2', 6.0), headstone=stone((120, 118, 104), 'g_head', 2.5),
        plaster=G.solid((236, 222, 192), rough=.8, vary=.1, name='g_plaster', wall=True), plaster2=G.solid((222, 200, 160), rough=.8, vary=.1, name='g_plaster2', wall=True),
        timber=G.woodgrain((84, 56, 38), .7, coat=0, name='g_timber', scale=2.0), thatch=G.fabric((196, 160, 92), 'g_thatch', 40),
        roof=G.tiles((150, 70, 52), (126, 60, 46), size=.25, grout=(80, 40, 30), rough=.7, plane='floor', name='g_rooftile'),
        cobble=G.tiles((132, 128, 120), (110, 106, 100), size=.22, grout=(70, 66, 60), rough=.85, name='g_cobble'),
        pig=G.solid((246, 170, 170), rough=.6, coat=.1, name='g_pig'), pig2=G.solid((220, 120, 130), rough=.6, name='g_pig2'), mud=G.solid((96, 70, 46), rough=.25, coat=.4, name='g_mud'),
        hay=G.fabric((220, 190, 100), 'g_hay', 30), leather=G.solid((150, 88, 48), rough=.55, coat=.25, vary=.1, name='g_leather'), leather2=G.solid((112, 64, 36), rough=.55, coat=.2, name='g_leather2'),
        rubber=G.solid((56, 38, 30), rough=.35, coat=.5, name='g_rubber'), bladder=G.solid((236, 176, 160), rough=.3, coat=.6, name='g_bladder'),
        reed=G.fabric((206, 176, 110), 'g_reed', 80), palm=G.woodgrain((126, 96, 62), .85, coat=0, name='g_palmtrunk', scale=8.0),
        frond=G.leafmat((70, 140, 60), (120, 176, 70), name='g_frond'), jungle=G.leafmat((40, 110, 50), (80, 150, 60), name='g_jungle'), jungle2=G.leafmat((60, 130, 40), (110, 170, 60), name='g_jungle2'),
        bark=G.woodgrain((96, 72, 52), .9, coat=0, name='g_bark', scale=5.0), earth=G.solid((160, 112, 70), rough=.95, vary=.15, micro=.5, name='g_earth'),
        turf2=G.solid((62, 140, 56), rough=.85, vary=.08, micro=.5, name='g_turf2'), pitchg=grassm(), line=G.solid((246, 246, 240), rough=.7, name='g_line'),
        net=G.solid((240, 240, 240), rough=.6, name='g_net'), ballw=G.solid((248, 248, 246), rough=.3, coat=.6, name='g_ballw'), ballb=G.solid((30, 30, 34), rough=.3, coat=.6, name='g_ballb'),
        sky_city=G.solid((150, 170, 196), rough=.8, name='g_city'), glow=M.emissive_lamp(color=(255, 230, 170), strength=2.0), iron=G.brushed((70, 72, 76), name='g_iron', rough=.5),
    )
    return M_


def kit(name, M_, names):
    mb = S.MB(name, [M_[n] for n in names]); return mb, {n: i for i, n in enumerate(names)}


def flat(name, mat, xr, yr, z=0.0, n=60, amp=.03, seed=1):
    r = random.Random(seed)
    ph = [r.uniform(0, 6) for _ in range(4)]
    return OW.dune_mesh(name, mat, xr, yr, n, lambda x, y: z + amp * (math.sin(x * 1.3 + ph[0]) * math.sin(y * 1.1 + ph[1]) + .5 * math.sin(x * 3.1 + y * 2.3 + ph[2])))


# ------------------------------------------------------------------ shared props
def palm(mb, c, h, I, seed=0, lean=.18):
    """palm: 14 stacked ring segments along a leaning curve, 11 long drooping fronds, coconuts"""
    r = random.Random(seed); x, y, z = c; a = r.uniform(0, math.tau); pts = []
    for k in range(15):
        u = k / 14; px = x + math.cos(a) * lean * h * u * u; py = y + math.sin(a) * lean * h * u * u; pts.append((px, py, z + h * u))
    for k in range(14):
        mb.rod(pts[k], pts[k + 1], .17 - .05 * k / 14, I['palm'], 10); mb.cyl(pts[k + 1], .19 - .05 * k / 14, .05, I['palm'], 10)
    top = pts[-1]
    for k in range(11):
        az = k * math.tau / 11 + r.uniform(-.2, .2); G.leaf(mb, top, az, math.radians(r.uniform(5, 35)), h * r.uniform(.42, .55), h * .08, I['frond'], droop=.75, curl=.15)
    for k in range(3):
        mb.ico((top[0] + .12 * math.cos(k * 2.1), top[1] + .12 * math.sin(k * 2.1), top[2] - .12), .09, I['palm'], 1)


def tree(mb, c, h, I, seed=0, leaf='jungle', n=70):
    r = random.Random(seed); x, y, z = c
    mb.cyl((x, y, z + h * .3), .14 * h / 4, h * .6, I['bark'], 10, r2=.1 * h / 4)
    for k in range(r.randint(2, 4)):
        q = (x + r.uniform(-.6, .6) * h / 4, y + r.uniform(-.5, .5) * h / 4, z + h * r.uniform(.62, .82))
        mb.rod((x, y, z + h * .5), q, .05 * h / 4, I['bark'], 6); G.crown(mb, q, h * r.uniform(.22, .3), I[leaf], n=n // 2, seed=seed * 7 + k)
    G.crown(mb, (x, y, z + h * .85), h * .3, I[leaf], n=n, seed=seed)


def fern(mb, c, s, I, seed=0, leaf='jungle2'):
    r = random.Random(seed)
    for k in range(9):
        G.leaf(mb, c, r.uniform(0, math.tau), math.radians(r.uniform(20, 60)), s * r.uniform(.6, 1.0), s * .18, I[leaf], droop=.6, curl=.3)


def football(mb, c, rr, I):
    mb.ico(c, rr, I['ballw'], 3)
    for k in range(12):                                     # black patches on an icosahedron's vertices
        phi = math.acos(1 - 2 * (k + .5) / 12); th = k * 2.39996
        d = Vector((math.sin(phi) * math.cos(th), math.sin(phi) * math.sin(th), math.cos(phi)))
        p = Vector(c) + d * rr * .93; mb.ico(tuple(p), rr * .3, I['ballb'], 1, sq=(1, 1, 1))


def straw_ball(mb, c, rr, I):
    mb.ico(c, rr, I['reed'], 2)
    for k in range(5):                                      # binding cords
        a = k * math.pi / 5
        for j in range(12):
            t0, t1 = j * math.tau / 12, (j + 1) * math.tau / 12
            p = lambda t: (c[0] + rr * 1.02 * math.cos(t) * math.cos(a), c[1] + rr * 1.02 * math.cos(t) * math.sin(a), c[2] + rr * 1.02 * math.sin(t))
            mb.rod(p(t0), p(t1), rr * .05, I['leather2'], 4)


def basket(mb, c, r, h, I):
    x, y, z = c; mb.cyl((x, y, z + h / 2), r, h, I['reed'], 18, r2=r * 1.15)
    for k in range(4):
        mb.cyl((x, y, z + h * (k + .5) / 4), r * (1.02 + .15 * (k + .5) / 4), .02, I['leather2'], 18)
    mb.cyl((x, y, z + h), r * 1.18, .04, I['reed'], 18)


def pot(mb, c, s, I, mat='pot'):
    x, y, z = c; mb.ico((x, y, z + .32 * s), .3 * s, I[mat], 2, sq=(1, 1, 1.1)); mb.cyl((x, y, z + .66 * s), .12 * s, .14 * s, I[mat], 14); mb.cyl((x, y, z + .74 * s), .16 * s, .04 * s, I[mat], 14)


def ring_torus(mb, c, R_, r, I, mat, axis='x', seg=20):
    x, y, z = c
    for k in range(seg):
        a0, a1 = k * math.tau / seg, (k + 1) * math.tau / seg
        if axis == 'x':
            p = lambda a: (x, y + R_ * math.cos(a), z + R_ * math.sin(a))
        else:
            p = lambda a: (x + R_ * math.cos(a), y, z + R_ * math.sin(a))
        mb.rod(p(a0), p(a1), r, I[mat], 8); mb.ico(p(a1), r, I[mat], 1)


# ------------------------------------------------------------------ 2-3. Egypt, 2000 BC
def build_egypt(sc, M_, info):
    OW.dune_mesh('egsand', M_['sand'], (-60, 60), (-6, 120), 150, OW.dunes_h(7.0, 4, .7))
    mb, I = kit('egypt', M_, ['mudbrick', 'limestone', 'plaster2', 'oldwood', 'reed', 'leather2', 'pot', 'palm', 'frond', 'black', 'straw', 'rock', 'sand2', 'water', 'paintb', 'paintr', 'painty'])
    for px, py, s in ((-34, 110, 26), (6, 130, 36), (38, 105, 18)):                     # the pyramids, with a step band and a capstone
        mb.cyl((px, py, s * .45), s * .82, s * .9, I['limestone'], 4, r2=.01, rot=(0, 0, math.pi / 4))
        mb.cyl((px, py, s * .86), s * .07, s * .1, I['painty'], 4, r2=.005, rot=(0, 0, math.pi / 4))
    hx, hy = -2.4, 4.8                                                                 # mud-brick house: walls, door, window, roof beams, awning
    mb.box((hx, hy + .6, 1.2), (2.6, 2.2, 2.4), I['mudbrick']); mb.box((hx, hy - .52, 1.2), (2.66, .06, 2.46), I['plaster2'])
    mb.box((hx + .45, hy - .56, .85), (.7, .05, 1.7), I['black']); mb.box((hx - .7, hy - .56, 1.5), (.5, .05, .45), I['black'])
    for k in range(7):
        mb.cyl((hx - 1.2 + k * .4, hy - .6, 2.38), .055, .4, I['oldwood'], 8, rot=(math.pi / 2, 0, 0))
    mb.box((hx + .45, hy - .9, 1.95), (1.5, .8, .04), I['reed'], rx=-.18)
    for s_ in (-1, 1):
        mb.rod((hx + .45 + s_ * .7, hy - 1.25, 0), (hx + .45 + s_ * .7, hy - 1.25, 1.88), .04, I['oldwood'])
    for k, (dx, col) in enumerate(((-.9, 'paintb'), (-.55, 'paintr'), (-.2, 'painty'))):  # painted frieze on the house
        mb.box((hx + dx, hy - .56, 2.15), (.25, .03, .12), I[col])
    for k, (x, y, h) in enumerate(((-4.6, 6.5, 6.0), (3.9, 7.2, 6.8), (5.6, 10.5, 5.5), (-6.2, 11.0, 7.2), (1.4, 14.0, 6.4))):
        palm(mb, (x, y, HF[0](x, y)), h, I, seed=k + 3)
    basket(mb, (1.5, 3.6, 0), .32, .36, I)                                              # baskets full of straw balls
    for k, (dx, dy) in enumerate(((0, 0), (.22, .12), (-.18, .14), (.05, .26))):
        straw_ball(mb, (1.5 + dx * .7, 3.6 + dy * .5, .36 + .1 * (k > 0)), .12, I)
    basket(mb, (2.1, 4.1, 0), .26, .3, I)
    for k in range(3):
        straw_ball(mb, (2.1 + .1 * k - .1, 4.1, .32 + .06 * k), .11, I)
    straw_ball(mb, (.9, 2.9, .12), .12, I)
    for k, (x, y, s) in enumerate(((-1.0, 3.9, 1.0), (-.6, 4.1, .8), (3.0, 3.4, 1.1), (3.3, 3.9, .75))):
        pot(mb, (x, y, 0), s, I)
    mb.box((.2, 3.0, .01), (1.6, 1.0, .02), I['reed'])                                  # reed mat
    for k in range(9):
        mb.box((-.6 + k * .2, 3.0, .025), (.03, 1.0, .01), I['leather2'])
    mb.box((7.5, 16, .02), (14, 4, .04), I['water'])                                    # a sliver of the Nile behind
    S.place(sc, mb.mesh(), (0, 0, 0), kind='egypt')
    OW.desert_flora(sc, M_, 14, ((-18, 18), (8, 30)), [(0, 9, 5, 3)], 31)
    OW.ripples_scatter(sc, M_, ((-5, 5), (.3, 2.8)), 30, 6)
    info.update(basket=(1.5, 3.6, .5), house=(hx, hy - .5, 1.4), pyramid=(8, 100, 20), mat=(.2, 3.0, .05), door=(hx + .45, hy - .5, .9))


# ------------------------------------------------------------------ 4-5. Olmec ball court, 1600 BC
def build_court(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('court', M_, ['pitchg', 'earth', 'stone', 'stone2', 'headstone', 'rubber', 'bark', 'jungle', 'jungle2', 'black', 'painty', 'paintr', 'rock', 'limestone'])
    mb.box((0, 55, -.05), (120, 130, .1), I['pitchg'])
    mb.box((0, 7, .01), (3.4, 18, .03), I['earth'])                                     # the alley of packed earth
    for s in (-1, 1):                                                                 # sloped walls + vertical benches + stone rings
        mb.box((s * 2.6, 7, .35), (1.0, 18, .7), I['stone2'])
        mb.box((s * 2.35, 7, 1.15), (.55, 18, 1.6), I['stone'], ry=s * .5)
        mb.box((s * 2.95, 7, 1.75), (1.2, 18, .3), I['stone2'])
        for k in range(18):
            mb.box((s * 2.2, -1.5 + k, .72), (.08, .04, .04), I['stone2'])
        ring_torus(mb, (s * 2.0, 6.5, 2.3), .32, .09, I, 'stone', 'x')
        mb.box((s * 2.22, 6.5, 2.3), (.18, .2, .9), I['stone'])
        for k in range(5):                                                            # carved glyph panels
            mb.box((s * 2.0, 1.0 + k * 2.6, 1.05), (.05, .6, .5), I['headstone'], ry=s * .5)
            mb.box((s * 1.98, 1.0 + k * 2.6, 1.05), (.03, .3, .22), I['painty' if k % 2 else 'paintr'], ry=s * .5)
    hx, hy, hz = 0, 17.0, 0                                                           # colossal head at the end of the alley
    mb.box((hx, hy, .3), (2.6, 2.2, .6), I['stone2'])
    mb.ico((hx, hy, 2.0), 1.45, I['headstone'], 4, sq=(1.0, .82, 1.05))
    mb.ico((hx, hy - .15, 3.1), 1.38, I['headstone'], 3, sq=(1.0, .82, .45))            # helmet
    mb.box((hx, hy - 1.05, 2.85), (2.6, .3, .3), I['headstone'])
    for s in (-1, 1):
        mb.cyl((hx + s * 1.42, hy - .1, 2.0), .35, .25, I['headstone'], 18, rot=(0, math.pi / 2, 0))   # ear discs
        mb.ico((hx + s * .48, hy - 1.12, 2.35), .2, I['stone2'], 2, sq=(1.3, .5, .65))       # eyes
        mb.ico((hx + s * .48, hy - 1.2, 2.35), .08, I['black'], 1, sq=(1.2, .5, .9))
        mb.cyl((hx + s * 1.1, hy - .6, 3.25), .18, .14, I['headstone'], 12, rot=(math.pi / 2, 0, 0))
    mb.ico((hx, hy - 1.25, 1.95), .3, I['headstone'], 2, sq=(1.1, .7, .9))             # nose
    mb.ico((hx, hy - 1.15, 1.45), .45, I['headstone'], 2, sq=(1.2, .5, .32))           # lips
    mb.box((hx, hy - 1.22, 1.45), (.6, .08, .04), I['black'])
    px, py = 0, 34                                                                      # stepped temple
    for k in range(7):
        w = 16 - k * 2.0; mb.box((px, py, k * 1.3 + .65), (w, w * .8, 1.3), I['stone2' if k % 2 else 'stone'])
    mb.box((px, py - 5.6, 4.6), (2.4, 4.0, 9.2), I['stone'], rx=.9)
    for k in range(14):
        mb.box((px, py - 7.2 + k * .26, .3 + k * .62), (2.6, .3, .1), I['stone2'])
    mb.box((px, py, 9.9), (3.6, 3.0, 2.2), I['limestone']); mb.box((px, py - 1.52, 9.6), (1.0, .05, 1.4), I['black'])
    mb.box((px, py, 11.15), (4.2, 3.6, .3), I['paintr'])
    for k, (x, y, h) in enumerate([(-5.5, 3, 7), (5.8, 4, 8), (-7, 9, 9), (7.4, 10, 8.5), (-5.2, 14, 10), (6, 18, 9), (-10, 20, 12), (11, 24, 11), (-14, 28, 13), (14, 32, 12),
                                   (-4.6, -1, 6.5), (4.8, 0, 6), (-12, 6, 10), (12, 8, 10), (-9, 40, 14), (9, 44, 13), (-18, 15, 12), (18, 18, 12)]):
        tree(mb, (x, y, 0), h, I, seed=k + 11, leaf='jungle' if k % 2 else 'jungle2', n=90)
    r = random.Random(4)
    for k in range(40):
        x = r.choice((-1, 1)) * r.uniform(3.4, 9); y = r.uniform(-1.5, 16); fern(mb, (x, y, 0), r.uniform(.5, 1.0), I, seed=k)
    mb.ico((.7, 3.4, .14), .14, I['rubber'], 3); mb.ico((-1.25, 5.2, .12), .12, I['rubber'], 3)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='court')
    info.update(ring_l=(-2.0, 6.5, 2.3), ring_r=(2.0, 6.5, 2.3), head=(0, 15.8, 2.2), ball=(.7, 3.4, .14), wall_r=(2.1, 3.0, 1.0), wall_l=(-2.1, 3.0, 1.0))


# ------------------------------------------------------------------ 6-7. medieval village street
def house(mb, I, x, y, w, d, h, face='y', col='plaster', seed=0):
    """timber-frame house; w = width along the street face, d = depth; face 'y' looks at -y, 'x+' at +x, 'x-' at -x"""
    r = random.Random(seed)
    def W_(u, n):                                   # local (u along the face, n = outward distance from the centre) -> world xy
        return {'y': (x + u, y - n), 'x+': (x + n, y + u), 'x-': (x - n, y - u)}[face]
    def BOX(u, n, z, su, sn, sz, mat, tilt=0.0):
        cx, cy = W_(u, n)
        if face == 'y':
            mb.box((cx, cy, z), (su, sn, sz), mat, rx=-tilt)
        else:
            mb.box((cx, cy, z), (sn, su, sz), mat, ry=tilt if face == 'x+' else -tilt)
    def ROD(u0, z0, u1, z1, n, rr, mat):
        a0 = W_(u0, n); a1 = W_(u1, n); mb.rod((a0[0], a0[1], z0), (a1[0], a1[1], z1), rr, mat)
    BOX(0, 0, h / 2, w, d, h, I[col])
    f = d / 2 + .02; nk = max(2, int(w / .7))
    for k in range(nk + 1):
        BOX(-w / 2 + k * w / nk, f, h / 2, .12, .06, h, I['timber'])
    for zz in (.05, h * .5, h - .06):
        BOX(0, f, zz, w + .05, .07, .12, I['timber'])
    nw = max(1, int(w / 1.4))
    for k in range(nw):
        uu = -w / 2 + (k + .5) * w / nw
        ROD(uu - .3, h * .52, uu + .3, h * .95, f + .01, .05, I['timber']); ROD(uu + .3, h * .52, uu - .3, h * .95, f + .01, .05, I['timber'])
        BOX(uu, f + .02, h * .27, .45, .04, .5, I['black']); BOX(uu, f + .05, h * .27 - .27, .55, .05, .06, I['timber'])
        BOX(uu, f + .1, h * .27 - .3, .5, .18, .12, I['oldwood'])                       # window box
        for j in range(3):
            mb.ico((*W_(uu - .15 + .15 * j, f + .12), h * .27 - .2), .07, I['jungle'], 1)
    for s_ in (-1, 1):                                                              # steep roof, ridge along the face
        BOX(0, s_ * d * .27, h + d * .27, w + .3, d * .62, .12, I['roof'], tilt=s_ * .82)
    BOX(0, 0, h + d * .55, w + .3, .14, .14, I['timber'])
    if r.random() < .7:
        BOX(w * .3, -d * .2, h + d * .45, .4, .4, 1.2, I['stone'])
    BOX(-w * .25, f + .03, .9, .8, .06, 1.8, I['oldwood'])
    BOX(-w * .25, f + .2, .05, 1.0, .4, .1, I['stone'])


def pig_model(mb, c, I, s=1.0, rz=0):
    x, y, z = c; cr, sr = math.cos(rz), math.sin(rz)
    P = lambda dx, dy, dz: (x + (dx * cr - dy * sr) * s, y + (dx * sr + dy * cr) * s, z + dz * s)
    mb.ico(P(0, 0, .45), .42 * s, I['pig'], 3, sq=(1.35, 1.0, .9))
    mb.ico(P(.55, 0, .55), .27 * s, I['pig'], 3)
    mb.cyl(P(.8, 0, .52), .12 * s, .1 * s, I['pig2'], 14, rot=(0, math.pi / 2, rz))
    for sy in (-1, 1):
        mb.ico(P(.86, sy * .045, .53), .025 * s, I['black'], 1)
        mb.ico(P(.68, sy * .12, .66), .035 * s, I['black'], 1)
        mb.ico(P(.5, sy * .17, .8), .1 * s, I['pig2'], 1, sq=(.6, 1.0, 1.4))
        for sx in (-1, 1):
            mb.cyl(P(sx * .3, sy * .2, .14), .08 * s, .28 * s, I['pig'], 10); mb.cyl(P(sx * .3, sy * .2, .02), .085 * s, .04 * s, I['black'], 10)
    for k in range(6):
        a = k * 1.2; mb.ico(P(-.56 - .05 * k, .06 * math.cos(a), .6 + .06 * math.sin(a)), .03 * s, I['pig2'], 1)


def build_village(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('village', M_, ['cobble', 'plaster', 'plaster2', 'timber', 'roof', 'stone', 'stone2', 'black', 'oldwood', 'pig', 'pig2', 'mud', 'hay', 'turf', 'earth', 'bark', 'jungle', 'tin', 'iron', 'bladder', 'water', 'pot'])
    mb.box((0, 35, -.05), (80, 90, .1), I['cobble'])
    mb.box((0, 9, .01), (3.0, 26, .02), I['earth'])
    for k, (x, y, w, h, col) in enumerate([(-3.9, 5.5, 3.2, 3.4, 'plaster'), (-4.2, 9.2, 3.0, 4.0, 'plaster2'), (-4.0, 13.0, 3.4, 3.6, 'plaster'), (-4.2, 17.0, 3.2, 4.2, 'plaster2'),
                                           (4.2, 7.2, 3.2, 3.8, 'plaster2'), (4.0, 11.0, 3.0, 3.4, 'plaster'), (4.3, 15.0, 3.4, 4.2, 'plaster2'), (0, 24.0, 4.2, 4.6, 'plaster')]):
        house(mb, I, x, y, w, 3.0, h, face='y' if abs(x) < 1 else ('x+' if x < 0 else 'x-'), col=col, seed=k)
    px, py = 2.4, 3.0                                                                   # pig pen: posts, rails, mud, trough, the pig
    for k in range(7):
        for s in (-1, 1):
            mb.cyl((px - 1.2 + k * .4, py + s * .9, .45), .05, .9, I['oldwood'], 8)
        mb.box((px - 1.2 + k * .4 + .2, py - .9, .7), (.42, .05, .08), I['oldwood']); mb.box((px - 1.2 + k * .4 + .2, py - .9, .35), (.42, .05, .08), I['oldwood'])
    for s in (-1, 1):
        mb.box((px + s * 1.2, py, .7), (.05, 1.8, .08), I['oldwood']); mb.box((px + s * 1.2, py, .35), (.05, 1.8, .08), I['oldwood'])
    mb.box((px + .2, py + .2, .015), (2.0, 1.4, .02), I['mud'])
    mb.box((px - .7, py + .55, .12), (.7, .25, .2), I['oldwood']); mb.box((px - .7, py + .55, .2), (.6, .18, .05), I['water'])
    pig_model(mb, (px + .25, py + .1, 0), I, 1.0, rz=math.radians(200))
    for k, (x, y) in enumerate(((-1.6, 3.4), (-1.9, 4.0))):                              # hay bales, barrels, well
        mb.box((x, y, .3 + .6 * (k == 1) * 0), (1.0, .6, .6), I['hay'])
        for j in range(2):
            mb.box((x - .25 + j * .5, y - .31, .3), (.05, .02, .62), I['oldwood'])
    for k, x in enumerate((-2.3, -2.05)):
        mb.cyl((x, 6.6 + k * .4, .42), .3, .84, I['oldwood'], 14); mb.cyl((x, 6.6 + k * .4, .2), .315, .05, I['iron'], 14); mb.cyl((x, 6.6 + k * .4, .64), .315, .05, I['iron'], 14)
    wx, wy = .6, 10.0
    mb.cyl((wx, wy, .4), .8, .8, I['stone'], 18); mb.cyl((wx, wy, .82), .7, .04, I['water'], 18)
    for s in (-1, 1):
        mb.rod((wx + s * .75, wy, .8), (wx + s * .75, wy, 2.1), .06, I['oldwood'])
    mb.rod((wx - .8, wy, 2.0), (wx + .8, wy, 2.0), .05, I['oldwood']); mb.box((wx, wy, 2.35), (1.9, 1.0, .08), I['roof'], rx=.0)
    mb.cyl((wx + .1, wy, 1.4), .14, .22, I['oldwood'], 10)
    for k in range(3):                                                                 # bladders hung to dry under an eave (foreshadowing)
        mb.rod((-2.38 + .25 * k, 5.0, 2.2), (-2.38 + .25 * k, 5.0, 1.9), .01, I['black']); mb.ico((-2.38 + .25 * k, 5.0, 1.75), .14, I['bladder'], 2, sq=(1, 1, 1.35))
    for k, (x, y, h) in enumerate(((-7, 20, 7), (7, 22, 8), (-9, 28, 9), (9, 30, 8))):
        tree(mb, (x, y, 0), h, I, seed=k + 40, leaf='jungle', n=60)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='village')
    info.update(pig=(px + .25, py + .1, .6), pen=(px, py - .9, .7), well=(wx, wy, 1.0), hay=(-1.6, 3.4, .6), bladders=(-2.13, 5.0, 1.75))


# ------------------------------------------------------------------ 9. Victorian ball workshop, 1860s
G.ROOMS['workshop'] = (7.0, 5.5, 3.0); G.WIN['workshop'] = (-1.9, 1.8, 1.4, 1.1)


def build_workshop(sc, M_, info):
    w, dd, h = G.ROOMS['workshop']; wx, wz, ww, wh = G.WIN['workshop']
    mb, I = kit('workshop', M_, ['floor2', 'brick', 'wall', 'timber', 'oldwood', 'wood2', 'leather', 'leather2', 'bladder', 'brass', 'iron', 'black', 'glassc', 'ballw', 'rubber', 'glow', 'paintw', 'painty', 'cardboard', 'steel'])
    mb.box((0, dd / 2 - 1.5, -.05), (w, dd + 4, .1), I['floor2'])
    for (x0, x1) in ((-w / 2, wx - ww / 2), (wx + ww / 2, w / 2)):                       # back wall with a window hole
        mb.box(((x0 + x1) / 2, dd + .1, h / 2), (x1 - x0, .2, h), I['brick'])
    mb.box((wx, dd + .1, (wz - wh / 2) / 2), (ww, .2, wz - wh / 2), I['brick']); mb.box((wx, dd + .1, (wz + wh / 2 + h) / 2), (ww, .2, h - wz - wh / 2), I['brick'])
    for k in range(3):
        mb.box((wx - ww / 2 + k * ww / 2, dd + .05, wz), (.05, .1, wh), I['timber']); mb.box((wx, dd + .05, wz - wh / 2 + k * wh / 2), (ww, .1, .05), I['timber'])
    mb.box((wx, dd + .14, wz), (ww, .02, wh), I['glassc'])
    for s in (-1, 1):
        mb.box((s * w / 2, dd / 2 - 1.5, h / 2), (.2, dd + 4, h), I['brick'])
    mb.box((0, dd / 2 - 1.5, h + .05), (w, dd + 4, .1), I['wall'])
    for k in range(6):
        mb.box((0, -1 + k * 1.2, h - .1), (w, .16, .2), I['timber'])
    bx, by = .2, dd - .7                                                                 # workbench
    mb.box((bx, by, .92), (2.8, .8, .08), I['wood2'])
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.box((bx + sx * 1.3, by + sy * .32, .45), (.08, .08, .9), I['oldwood'])
    mb.box((bx, by, .25), (2.6, .7, .04), I['oldwood'])
    mb.box((bx - 1.2, by - .35, 1.02), (.2, .14, .14), I['iron']); mb.rod((bx - 1.3, by - .45, 1.0), (bx - 1.1, by - .45, 1.0), .015, I['iron'])
    for k in range(4):                                                                   # leather panels, an awl, half-sewn balls
        mb.box((bx - .6 + k * .3, by + .05, .97), (.24, .5, .01), I['leather' if k % 2 else 'leather2'], rz=k * .3)
    for k, (dx, r) in enumerate(((.55, .13), (.85, .12), (1.1, .11))):
        mb.ico((bx + dx, by, .96 + r), r, I['leather'], 3, sq=(1, 1, 1.0 if k else .8))
        for j in range(4):
            a = j * math.pi / 4; mb.rod((bx + dx + r * math.cos(a), by + r * math.sin(a), .96 + r), (bx + dx - r * math.cos(a), by - r * math.sin(a), .96 + r), .006, I['black'], 4)
    mb.rod((bx - .1, by - .2, .97), (bx + .1, by - .25, .97), .008, I['steel'], 4); mb.cyl((bx - .15, by - .19, .97), .02, .1, I['wood2'], 8, rot=(0, math.pi / 2, 0))
    for k in range(2):                                                                  # shelves on the right wall with finished balls
        z = 1.3 + k * .6; mb.box((w / 2 - .25, 2.2, z), (.3, 2.6, .04), I['oldwood'])
        for j in range(6):
            mb.ico((w / 2 - .25, 1.1 + j * .42, z + .14), .12, I['leather' if (j + k) % 2 else 'leather2'], 3)
    for k in range(5):                                                                  # pig bladders drying on hooks (left wall)
        mb.rod((-w / 2 + .12, .6 + k * .5, 2.1), (-w / 2 + .3, .6 + k * .5, 2.1), .012, I['iron'])
        mb.ico((-w / 2 + .3, .6 + k * .5, 1.85), .16, I['bladder'], 2, sq=(1, 1, 1.3))
    pxp, pyp = 1.9, 3.2                                                                 # Lindon's big brass pump
    mb.cyl((pxp, pyp, .05), .3, .1, I['iron'], 18); mb.cyl((pxp, pyp, .65), .1, 1.2, I['brass'], 18)
    mb.cyl((pxp, pyp, 1.27), .12, .04, I['brass'], 18); mb.rod((pxp, pyp, 1.25), (pxp, pyp, 1.55), .02, I['steel'], 8)
    mb.rod((pxp - .25, pyp, 1.55), (pxp + .25, pyp, 1.55), .03, I['wood2'], 10)
    mb.rod((pxp + .1, pyp, .2), (pxp + .55, pyp - .4, .05), .02, I['rubber'], 8)
    mb.cyl((-1.9, 2.0, .3), .35, .6, I['oldwood'], 16)                                  # barrel of rubber + crates
    for k in range(6):
        mb.ico((-1.9 + .14 * math.cos(k), 2.0 + .14 * math.sin(k), .62), .1, I['rubber'], 2)
    mb.box((-2.6, 3.6, .3), (.7, .6, .6), I['cardboard']); mb.box((-2.5, 3.6, .8), (.5, .5, .4), I['cardboard'])
    props.text_into(mb, 'LINDON & CO.', I['painty'], (1.4, dd - .02, 2.3), .2, kind='block', max_w=2.0)
    mb.box((1.4, dd, 2.32), (2.2, .04, .4), I['black'])
    props.text_into(mb, 'FOOT BALLS', I['paintw'], (1.4, dd - .02, 1.95), .14, kind='block', max_w=1.6)
    mb.cyl((-.4, by - .2, 1.05), .06, .2, I['glow'], 10); mb.cyl((-.4, by - .2, 1.17), .08, .05, I['brass'], 10)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='workshop')
    info.update(pump=(pxp, pyp, 1.55), bench=(bx, by - .3, .96), ball=(bx + .55, by, 1.1), shelf=(w / 2 - .25, 2.2, 1.5), bladders=(-w / 2 + .3, 1.6, 1.85), lamp=(-.4, by - .2, 1.1))


# ------------------------------------------------------------------ 1, 8, 10. park football pitch
def build_field(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('field', M_, ['pitchg', 'turf2', 'line', 'net', 'ballw', 'ballb', 'bark', 'jungle', 'jungle2', 'paintw', 'iron', 'oldwood', 'sky_city', 'glow', 'paintr', 'black', 'leather', 'pig'])
    mb.box((0, 60, -.05), (160, 150, .1), I['pitchg'])
    for k in range(14):                                                                  # mowing stripes
        if k % 2:
            mb.box((0, -4 + k * 2.0, .004), (40, 2.0, .006), I['turf2'])
    for x in (-8, 8):
        mb.box((x, 5, .01), (.1, 26, .01), I['line'])
    mb.box((0, -1.2, .01), (16, .1, .01), I['line']); mb.box((0, 12, .01), (16, .1, .01), I['line'])
    for x in (-4, 4):
        mb.box((x, 9.6, .01), (.1, 4.8, .01), I['line'])
    mb.box((0, 7.2, .01), (8, .1, .01), I['line'])
    mb.cyl((0, 5.2, .01), .1, .01, I['line'], 12)
    gy = 12                                                                              # goal with a real net grid
    for s in (-1, 1):
        mb.cyl((s * 2.4, gy, 1.2), .06, 2.4, I['paintw'], 12); mb.rod((s * 2.4, gy, 2.4), (s * 2.4, gy + 1.2, .1), .025, I['iron'])
    mb.cyl((0, gy, 2.4), .06, 4.86, I['paintw'], 12, rot=(0, math.pi / 2, 0))
    for k in range(25):
        x = -2.4 + k * .2; mb.rod((x, gy, 2.4), (x, gy + 1.2, 0), .006, I['net'], 4)
    for k in range(12):
        u = k / 11; mb.rod((-2.4, gy + 1.2 * u, 2.4 * (1 - u)), (2.4, gy + 1.2 * u, 2.4 * (1 - u)), .006, I['net'], 4)
    for s in (-1, 1):
        for k in range(8):
            u = k / 7; mb.rod((s * 2.4, gy, 2.4 * u), (s * 2.4, gy + 1.2 * (1 - u), 2.4 * u * 0), .006, I['net'], 4)
    for k, (x, y, h) in enumerate([(-12, 10, 8), (-14, 18, 9), (12, 9, 7.5), (15, 17, 9), (-6, 26, 9), (6, 28, 10), (0, 34, 11), (-20, 30, 12), (20, 32, 12),
                                   (-11, 2, 7), (11, 1, 7)]):
        tree(mb, (x, y, 0), h, I, seed=k + 60, leaf='jungle2' if k % 2 else 'jungle', n=80)
    for s in (-1, 1):                                                                    # floodlights
        mb.rod((s * 10, 14, 0), (s * 10, 14, 11), .12, I['iron']); mb.box((s * 10, 13.9, 11.3), (1.6, .3, 1.0), I['iron'])
        for k in range(6):
            mb.box((s * 10 - .55 + (k % 3) * .55, 13.74, 11.1 + (k // 3) * .4), (.4, .02, .3), I['glow'])
    for k in range(14):                                                                  # skyline far away
        r = random.Random(k); w = r.uniform(4, 9); h = r.uniform(8, 30); mb.box((-60 + k * 9, 120, h / 2), (w, 6, h), I['sky_city'])
    mb.box((-3.6, 1.2, .45), (1.6, .45, .06), I['oldwood']); mb.box((-3.6, 1.42, .75), (1.6, .06, .4), I['oldwood'])
    for s in (-1, 1):
        mb.box((-3.6 + s * .7, 1.2, .22), (.06, .4, .44), I['iron'])
    football(mb, (.9, 3.0, .11), .11, I)
    r = random.Random(9)
    for k in range(420):                                                                 # real grass tufts near the camera
        x = r.uniform(-3.5, 3.5); y = r.uniform(-1.0, 5.0)
        for j in range(3):
            G.leaf(mb, (x, y, 0), r.uniform(0, math.tau), math.radians(r.uniform(60, 85)), r.uniform(.06, .11), .012, I['turf2' if j % 2 else 'jungle2'], droop=.2, curl=.1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='field')
    info.update(goal=(0, gy, 1.4), ball=(.9, 3.0, .11), bench=(-3.6, 1.2, .5), spot=(0, 9.6, 0))
