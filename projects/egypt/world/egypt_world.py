"""Procedural ancient-Egypt sets for the 'pyramid worker' short (Blender 5, blender_look materials). Ground z = 0.
Sets: site (unfinished stepped pyramid, ramp, block on a sledge with ropes, crew banners, huts),
nile (flooded field, reeds, palms, hut, papyrus boat), camp (ration awning, bread, beer jars, canal, doctor's tent), room (mudbrick, night).
Every builder fills `info` with named 3D points (hands, props) for the acting."""
import math, random, sys
sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from blender_look import materials as M, scatter as S
import props

R = random.Random(5)
SAND = (226, 192, 136); LIME = (222, 204, 166); MUD = (168, 118, 78)


def mats():
    return dict(
        sand=M.get('plaster', color=SAND, rough=.95), sand2=M.get('plaster', color=(212, 172, 116), rough=.95),
        lime=M.get('stone', color=LIME), lime2=M.get('stone', color=(204, 184, 146)), mud=M.get('plaster', color=MUD), mud2=M.get('plaster', color=(150, 104, 70)),
        wood=M.get('wood_grain', color=(140, 98, 62)), wood2=M.get('wood_grain', color=(104, 72, 48)), rope=M.get('burlap', color=(196, 160, 104)),
        wet=M.get('wet_mud_puddle', color=(150, 112, 74)), turf=M.get('turf', color=(110, 138, 70)), reed=M.get('foliage', color=(110, 150, 70)),
        palm=M.get('foliage', color=(70, 130, 70)), bark=M.get('bark', color=(120, 90, 64)), water=M.get('water', color=(60, 120, 130)),
        flood=M.get('water', color=(120, 110, 80)), cloth=M.get('cloth', color=(236, 226, 200)), cloth2=M.get('cloth', color=(196, 70, 54)),
        cloth3=M.get('cloth', color=(60, 110, 160)), terra=M.get('matte', color=(184, 96, 58), rough=.75), terra2=M.get('matte', color=(150, 78, 50), rough=.8),
        bread=M.get('matte', color=(214, 160, 92), rough=.85), gold=M.get('plaster', color=(236, 184, 66), rough=.35), dark=M.get('matte', color=(36, 26, 22), rough=.9),
        straw=M.get('straw'), paint=M.get('plaster', color=(246, 238, 220)), red=M.get('plaster', color=(176, 60, 44)), blue=M.get('plaster', color=(50, 90, 150)),
        black=M.get('matte', color=(24, 20, 18)), papyrus=M.get('straw', color=(170, 160, 90)))


def jar(mb, c, h, mat, neck=True):
    x, y, z = c
    prof = [(0, .16), (.18, .3), (.5, .34), (.78, .26), (.92, .14), (1.0, .13)]
    for (z0, r0), (z1, r1) in zip(prof, prof[1:]):
        mb.cyl((x, y, z + (z0 + z1) / 2 * h), r0 * h, (z1 - z0) * h, mat, 12, r2=r1 * h)
    return mb


def palm(mb, c, h, mt, mf):
    x, y, z = c; lean = R.uniform(-.25, .25)
    for i in range(8):
        mb.cyl((x + lean * i / 8 * h * .3, y, z + (i + .5) / 8 * h), .13 - i * .007, h / 8 * 1.02, mt, 8)
    tx = x + lean * h * .3
    for k in range(9):
        a = k / 9 * 2 * math.pi
        mb.rod((tx, y, z + h), (tx + math.cos(a) * 1.6, y + math.sin(a) * 1.6, z + h - .6), .07, mf, 4)
        mb.ico((tx + math.cos(a) * .9, y + math.sin(a) * .9, z + h - .1), .45, mf, 1, sq=(1.6, .5, .25))
    return mb


def hut(mb, c, w, d, h, mm, md, door=True):
    x, y, z = c
    mb.box((x, y, z + h / 2), (w, d, h), mm)
    mb.box((x, y, z + h + .06), (w + .2, d + .2, .12), md)
    if door:
        mb.box((x, y - d / 2 - .005, z + .7), (.7, .02, 1.4), md)
    return mb


def ground(sc, M_, mat='sand', size=260):
    g = S.MB('ground', [M_[mat]]); g.box((0, 0, -.05), (size, size, .1), 0); S.place(sc, g.mesh(), (0, 0, 0), kind='ground')
    d = S.MB('dunes', [M_['sand'], M_['sand2']])
    for i in range(26):
        a = R.uniform(0, 2 * math.pi); r = R.uniform(60, 120)
        d.ico((math.cos(a) * r, math.sin(a) * r + 40, -2), R.uniform(8, 18), i % 2, 2, sq=(2.2, 1.2, .35))
    S.place(sc, d.mesh(), (0, 0, 0), kind='dunes')


# ------------------------------------------------------------------ the building site
def pyramid(sc, M_, c=(0, 70, 0), base=74, steps=20, step_h=1.6, top_open=True):
    x, y, z = c; mb = S.MB('pyramid', [M_['lime'], M_['lime2'], M_['wood']])
    for i in range(steps):
        w = base * (1 - i / (steps + 6)); mb.box((x, y, z + (i + .5) * step_h), (w, w, step_h * 1.001), i % 2)
    H = steps * step_h; wt = base * (1 - steps / (steps + 6))
    # construction ramp along the front face
    for k in range(14):
        mb.box((x - wt * .3, y - base / 2 - 10 + k * 2.1, z + (k + .5) * H / 14 * .9), (5, 2.2, H / 14 * .9 * 1.01), 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='pyramid')
    return H, wt


def sledge(sc, M_, c, rz=0.0, block=True):
    x, y, z = c; mb = S.MB('sledge', [M_['wood'], M_['wood2'], M_['lime'], M_['rope']])
    for s in (-1, 1):
        mb.box((x + s * .42, y, z + .07), (.12, 1.9, .14), 0)
        mb.cyl((x + s * .42, y - .98, z + .16), .1, .12, 0, 10, rot=(0, math.pi / 2, 0))     # curled runner tip
    for k in range(5):
        mb.box((x, y - .75 + k * .38, z + .17), (1.04, .1, .06), 1)
    if block:
        mb.box((x, y, z + .2 + .45), (1.0, 1.15, .9), 2)
        for s in (-1, 1):
            mb.rod((x + s * .5, y - .4, z + .55), (x + s * .5, y + .4, z + .55), .03, 3, 6)
    S.place(sc, mb.mesh(), (0, 0, 0), rz=rz, kind='sledge')
    return (x, y, z + 1.1)


def banner(sc, M_, c, txt, mat='paint'):
    x, y, z = c; mb = S.MB('banner', [M_['wood'], M_[mat], M_['black'], M_['red']])
    for s in (-1, 1):
        mb.cyl((x + s * 1.05, y, 1.3), .05, 2.6, 0, 8)
    mb.box((x, y, 2.25), (2.3, .06, .62), 1); mb.box((x, y - .035, 2.25), (2.36, .01, .04), 3)
    props.text_into(mb, txt, 2, (x, y - .04, 2.25), .19, kind='block', max_w=2.1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='banner')


def build_site(sc, M_, info):
    ground(sc, M_)
    H, wt = pyramid(sc, M_)
    vb = S.MB('village', [M_['mud'], M_['mud2'], M_['wood'], M_['straw']])
    for i, (hx, hy) in enumerate([(-7, 6), (-10.5, 9), (-6.5, 12), (-12, 14), (8, 14), (11.5, 18)]):
        hut(vb, (hx, hy, 0), R.uniform(3, 4.5), R.uniform(2.6, 3.4), R.uniform(2.2, 2.8), i % 2, 2)
    vb.box((-5.2, 4.4, .25), (.9, .5, .5), 3)                                        # sack Kheti sleeps on
    S.place(sc, vb.mesh(), (0, 0, 0), kind='village')
    # scattered blocks, a half-dressed block, tools
    bb = S.MB('blocks', [M_['lime'], M_['lime2'], M_['wood']])
    for i in range(22):
        bx, by = R.uniform(-16, 16), R.uniform(16, 34)
        if abs(bx) < 4 and by < 26:
            continue
        bb.box((bx, by, .45), (R.uniform(.9, 1.4), R.uniform(.9, 1.3), .9), i % 2, rz=R.uniform(-.3, .3))
    for k in range(3):
        bb.box((3.5 + k * 1.1, 6.5, .45), (1, 1.1, .9), 1)
    S.place(sc, bb.mesh(), (0, 0, 0), kind='blocks')
    # the hero sledge, dragged along +Y toward the ramp; ropes run back toward the crew
    top = sledge(sc, M_, (0, 8.0, 0))
    rb = S.MB('ropes', [M_['rope']]); ends = []
    for k, sx in enumerate((-.9, -.3, .3, .9)):
        a = (sx * .45, 7.0, .45); b = (sx, 3.0 - .35 * (k % 2), 1.0); rb.rod(a, b, .025, 0, 6); ends.append(b)
    S.place(sc, rb.mesh(), (0, 0, 0), kind='ropes')
    banner(sc, M_, (-.95, 2.3, 0), 'FRIENDS OF KHUFU'); banner(sc, M_, (1.3, 3.55, 0), 'DRUNKARDS OF MENKAURE', mat='paint')
    jb = S.MB('jars', [M_['terra'], M_['terra2']])
    for i in range(4):
        jar(jb, (4.6 + (i % 2) * .5, 2.2 + (i // 2) * .5, 0), .7, i % 2)
    jar(jb, (-4.3, 3.6, 0), .55, 0)                                                     # the 'gong' jar
    S.place(sc, jb.mesh(), (0, 0, 0), kind='jars')
    info.update(sledge=(0, 7.1, .9), block=top, ropes=ends, sand_front=(0, 6.6, .02), pyr_top=(0, 70, H), gong=(-4.3, 3.6, .55),
                sack=(-5.2, 4.4, .5), banner1=(-.95, 2.3, 2.25), banner2=(1.3, 3.55, 2.25), pyr_H=H, pyr_wt=wt)


def build_top(sc, M_, info):
    """scene 10: the unfinished top platform, desert far below, the gold capstone ready"""
    ground(sc, M_)
    H, wt = pyramid(sc, M_, c=(0, 0, -32 + 0.0), base=74, steps=20)
    zt = H - 32
    cb = S.MB('cap', [M_['gold'], M_['lime'], M_['wood']])
    cb.cyl((.0, 1.0, zt + .45), .75, .9, 0, 4, r2=.02, rot=(0, 0, math.pi / 4))       # pyramidion
    cb.box((-1.6, .6, zt + .3), (1, 1, .6), 1); cb.box((1.8, 1.4, zt + .3), (1, 1.1, .6), 1)
    S.place(sc, cb.mesh(), (0, 0, 0), kind='capstone')
    vb = S.MB('far', [M_['mud'], M_['mud2']])
    for i in range(40):
        hut(vb, (R.uniform(-60, 60), R.uniform(-90, -40), -32), R.uniform(3, 5), R.uniform(3, 4), 2.4, i % 2, 1, door=False)
    S.place(sc, vb.mesh(), (0, 0, 0), kind='far village')
    info.update(cap=(0, 1.0, zt + .9), top_z=zt, edge=(0, -wt / 2, zt))


# ------------------------------------------------------------------ the Nile field
def build_nile(sc, M_, info):
    ground(sc, M_, size=200)
    fb = S.MB('field', [M_['wet'], M_['turf'], M_['reed']])
    fb.box((0, 2.5, .02), (12, 9, .04), 0)
    for r in range(14):
        for k in range(22):
            x = -5.5 + k * .52; y = -1.5 + r * .6
            if abs(x - 1.2) < .9 and abs(y - .2) < .9:
                continue
            fb.ico((x + R.uniform(-.08, .08), y, .1), .085, 1 + (r + k) % 2, 1, sq=(1, 1, 2.0))
    S.place(sc, fb.mesh(), (0, 0, 0), kind='field')
    rv = S.MB('river', [M_['water']]); rv.box((0, 16, .0), (200, 14, .1), 0); S.place(sc, rv.mesh(), (0, 0, 0), kind='river')
    rd = S.MB('reeds', [M_['reed'], M_['papyrus']])
    for i in range(120):
        x = R.uniform(-30, 30); y = R.uniform(8.3, 9.6)
        rd.rod((x, y, 0), (x + R.uniform(-.2, .2), y, R.uniform(1.0, 2.2)), .02, i % 2, 4)
    S.place(sc, rd.mesh(), (0, 0, 0), kind='reeds')
    pb = S.MB('palms', [M_['bark'], M_['palm']])
    for (x, y) in [(-8, 5), (-10, 9), (7.5, 7), (10, 3), (-14, 2), (15, 10)]:
        palm(pb, (x, y, 0), R.uniform(5, 7), 0, 1)
    S.place(sc, pb.mesh(), (0, 0, 0), kind='palms')
    hb = S.MB('hut', [M_['mud'], M_['wood'], M_['straw']]); hut(hb, (-4.2, 6.8, 0), 3.2, 2.6, 2.3, 0, 1)
    hb.box((-2.4, 5.4, .45), (.06, .06, .9), 1)                                        # goat post
    S.place(sc, hb.mesh(), (0, 0, 0), kind='hut')
    bt = S.MB('boat', [M_['papyrus'], M_['rope'], M_['wood']])                          # papyrus skiff moored at the field edge
    bx, by = 3.4, 5.6
    for k in range(9):
        u = (k - 4) / 4; bt.cyl((bx + u * 1.6, by, .18 + .25 * u * u), .3 * (1 - .6 * u * u), .4, 0, 10, rot=(0, math.pi / 2, 0))
    bt.rod((bx - 1.4, by, .5), (bx - 2.2, by, 1.2), .05, 0, 6); bt.rod((bx + 1.4, by, .5), (bx + 2.2, by, 1.2), .05, 0, 6)
    S.place(sc, bt.mesh(), (0, 0, 0), kind='boat')
    pyr = S.MB('pyrfar', [M_['lime']]); pyr.cyl((-25, 160, 18), 40, 36, 0, 4, r2=.1, rot=(0, 0, math.pi / 4)); S.place(sc, pyr.mesh(), (0, 0, 0), kind='far pyramid')
    fl = S.MB('flood', [M_['flood']]); fl.box((0, 2.5, 0), (40, 16, .02), 0)
    flood = S.place(sc, fl.mesh(), (0, 0, -.15), kind='flood')
    info.update(flood=flood, boat=(bx, by, .42), hut_door=(-4.2, 5.5, 1.0), field=(1.2, .2, .1), post=(-2.4, 5.4, .9))


# ------------------------------------------------------------------ camp: rations, scribe, doctor
def awning(mb, c, w, d, h, mp, mc):
    x, y, z = c
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.cyl((x + sx * w / 2, y + sy * d / 2, z + h / 2), .05, h, mp, 8)
    mb.box((x, y, z + h), (w + .3, d + .3, .04), mc, rx=.06)


def build_camp(sc, M_, info):
    ground(sc, M_)
    pyramid(sc, M_, c=(18, 90, 0))
    mb = S.MB('camp', [M_['wood'], M_['cloth'], M_['cloth2'], M_['bread'], M_['terra'], M_['terra2'], M_['straw'], M_['mud'], M_['wood2'], M_['cloth3'], M_['dark']])
    # ration awning with table, bread cones, beer jars
    awning(mb, (0, 1.4, 0), 3.4, 2.2, 2.4, 0, 1)
    mb.box((0, 1.0, .72), (2.4, .8, .06), 0)
    for s in (-1, 1):
        for t in (-1, 1):
            mb.box((s * 1.1, 1.0 + t * .32, .36), (.06, .06, .72), 8)
    mb.cyl((-.7, 1.0, .82), .28, .16, 6, 14, r2=.32)                                 # basket
    cones = []
    for k in range(6):
        cx, cy = -.85 + (k % 3) * .14, .92 + (k // 3) * .16
        mb.cyl((cx, cy, .98), .06, .26, 3, 10, r2=.004); cones.append((cx, cy, 1.0))
    for k in range(3):
        jar(mb, (.25 + k * .38, 1.05, .75), .5, 4 + k % 2)
    for k in range(4):
        jar(mb, (1.9 + (k % 2) * .5, 1.8 + (k // 2) * .55, 0), .85, 4 + k % 2)
    # canal with muddy water
    mb.box((0, -2.6, -.05), (14, 1.0, .08), 7)
    # doctor's tent to the left
    awning(mb, (-5.2, 2.0, 0), 3.0, 2.4, 2.2, 0, 9)
    mb.box((-5.2, 2.4, .02), (2.2, 1.4, .03), 6)                                       # mat
    mb.box((-6.2, 2.8, .3), (.6, .4, .6), 8); jar(mb, (-4.1, 2.9, 0), .45, 5)
    mb.box((-4.6, 1.2, .2), (.5, .45, .4), 8)                                         # stool
    # the hut with Kheti's wife behind the corner
    hut(mb, (5.6, 4.6, 0), 3.2, 2.6, 2.4, 7, 8)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='camp')
    cn = S.MB('canalw', [M_['flood']]); cn.box((0, -2.6, .0), (14, .9, .02), 0); S.place(sc, cn.mesh(), (0, 0, 0), kind='canal water')
    rk = S.MB('rocks', [M_['lime']]); rk.ico((-3.6, .2, .12), .2, 0, 1, sq=(1.3, 1, .7)); S.place(sc, rk.mesh(), (0, 0, 0), kind='rock')
    info.update(table=(0, 1.0, .76), bread=cones, basket=(-.7, 1.0, .9), beer=(.25, 1.05, 1.0), bigjars=(1.9, 1.8, .8), canal=(0, -2.6, 0),
                mat=(-5.2, 2.4, .05), corner=(4.0, 3.3, 1.0), rock=(-3.6, .2, .2))


# ------------------------------------------------------------------ workers' village room (night)
MATS = [(-1.0, 2.7), (1.0, 2.7), (-1.0, 1.45), (1.0, 1.45)]


def build_room(sc, M_, info):
    mb = S.MB('room', [M_['mud'], M_['mud2'], M_['wood'], M_['straw'], M_['terra'], M_['dark'], M_['cloth'], M_['bread']])
    mb.box((0, .2, -.05), (4.4, 6.2, .1), 1)                                          # floor (runs under the camera)
    for sx in (-1, 1):
        mb.box((sx * 2.25, 1.5, 1.3), (.15, 3.6, 2.6), 0)
    mb.box((0, 3.3, 1.3), (4.6, .15, 2.6), 0)                                          # back wall (with a small niche)
    mb.box((.9, 3.2, 1.7), (.4, .1, .4), 5)
    for k in range(5):
        mb.box((-1.8 + k * .9, 1.5, 2.65), (.14, 3.8, .14), 2)                          # roof beams
    mb.box((0, 1.5, 2.78), (4.6, 3.8, .1), 3)
    for mx, my in MATS:
        mb.box((mx, my, .03), (1.85, .78, .05), 3)                                      # sleeping mats (along x)
    jar(mb, (1.95, 3.0, 0), .6, 4); mb.cyl((-1.9, 3.0, .5), .25, .1, 4, 12)
    mb.cyl((.9, 3.12, 1.62), .07, .05, 4, 10)                                          # oil lamp in the niche
    mb.ico((-.2, 1.0, .1), .1, 7, 1, sq=(1, 1, 1.4))                                   # bread loaf
    S.place(sc, mb.mesh(), (0, 0, 0), kind='room')
    info.update(lamp=(.9, 3.1, 1.72), mats=[(mx, my, .06) for mx, my in MATS], bread=(-.2, 1.0, .2))
