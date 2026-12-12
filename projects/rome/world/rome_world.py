"""Procedural ancient-Rome sets for the 'regular guy' short (Blender 5, blender_look materials).
Street runs along +Y (x = across, facades at x = +-STW), ground z = 0.
Sets: street (insula door + window, thermopolium, grain table, fullery, urine pots), room (+ landing/stairs), latrine, baths."""
import math, random, sys, os
sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from mathutils import Vector
from blender_look import materials as M, scatter as S, lights as LT
import props

STW = 2.7          # half street width (facade plane)
R = random.Random(11)

TERRA = (182, 92, 58); OCHRE = (214, 160, 88); POMP = (166, 44, 36); CREAM = (232, 214, 182); MARBLE = (236, 230, 218)


def mats():
    return dict(
        plaster=[M.get('plaster', color=c) for c in ((224, 186, 132), (206, 122, 84), (232, 214, 182), (196, 150, 110), (214, 170, 120), (180, 96, 70))],
        band=M.get('plaster', color=(150, 56, 44)), dark=M.get('matte', color=(34, 24, 22), rough=.9), wood=M.get('wood_grain', color=(128, 88, 58)),
        wood2=M.get('wood_grain', color=(96, 64, 44)), roof=M.get('roof_tile', color=(168, 84, 58)), cobble=M.get('cobble', color=(200, 146, 100)),
        stone=M.get('stone', color=(196, 186, 168)), marble=M.get('stone', color=MARBLE, rough=.35), terra=M.get('matte', color=TERRA, rough=.75),
        terra2=M.get('matte', color=(160, 78, 50), rough=.8), red=M.get('plaster', color=POMP), green=M.get('foliage', color=(70, 120, 60)),
        cloth=M.get('cloth', color=(196, 70, 54)), cloth2=M.get('cloth', color=(226, 200, 150)), cloth3=M.get('cloth', color=(70, 110, 170)),
        burlap=M.get('burlap'), brass=M.get('brass', color=(206, 150, 70)), straw=M.get('straw'), water=M.get('water', color=(70, 130, 150)),
        pee=M.get('water', color=(196, 170, 70), rough=.15), wool=M.get('wool'), metal=M.get('metal'), black=M.get('matte', color=(20, 16, 14)),
        yellow=M.get('plaster', color=(222, 176, 70)), white=M.get('paper', color=(246, 242, 232), rough=.8))


# ------------------------------------------------------------------ small props
def amphora(mb, c, h, mat, lean=0.0):
    x, y, z = c; k = h / 1.0
    prof = [(0, .05), (.12, .12), (.35, .19), (.6, .2), (.78, .14), (.86, .07), (.98, .065)]
    for (z0, r0), (z1, r1) in zip(prof, prof[1:]):
        mb.cyl((x + lean * (z0 + z1) / 2 * k, y, z + (z0 + z1) / 2 * k), r0 * k, (z1 - z0) * k, mat, 12, r2=r1 * k)
    for s in (-1, 1):
        mb.rod((x + s * .07 * k, y, z + .94 * k), (x + s * .13 * k, y, z + .72 * k), .018 * k, mat, 5)
    return mb


def jug(mb, c, h, mat):
    x, y, z = c
    mb.cyl((x, y, z + h * .3), h * .28, h * .6, mat, 12, r2=h * .2); mb.cyl((x, y, z + h * .78), h * .12, h * .36, mat, 10, r2=h * .16)
    mb.rod((x + h * .14, y, z + h * .85), (x + h * .25, y, z + h * .45), h * .03, mat, 5)
    return mb


def bucket(mb, c, r, mat_w, mat_b, fill=None):
    x, y, z = c
    mb.cyl((x, y, z + r * .9), r, r * 1.8, mat_w, 14, r2=r * 1.12)
    for dz in (.3, 1.5):
        mb.cyl((x, y, z + r * dz), r * 1.03 + r * .1 * dz / 1.5, r * .12, mat_b, 14)
    if fill is not None:
        mb.cyl((x, y, z + r * 1.6), r * 1.06, .01, fill, 14)
    return mb


# ------------------------------------------------------------------ facades
def facade(sc, side, y0, y1, M_, floors=4, seed=1, doors=(), shop=None, skip_windows=()):
    """one insula front: wall + window recesses + shutters + ledges + balcony + roof overhang. side = +1 (x = +STW) or -1."""
    rng = random.Random(seed); fh = 3.0; H = floors * fh + .6
    x = side * (STW + .2); n = int((y1 - y0) / 4.2) or 1; seg = (y1 - y0) / n
    for i in range(n):
        a, b = y0 + i * seg, y0 + (i + 1) * seg; pm = rng.choice(M_['plaster'])
        mb = S.MB('facade', [pm, M_['band'], M_['dark'], M_['wood'], M_['roof'], M_['stone'], M_['wood2'], M_['green'], M_['terra']])
        mb.box((x + side * .2, (a + b) / 2, H / 2), (.4, seg + .02, H), 0)
        mb.box((x - side * .02, (a + b) / 2, .45), (.06, seg + .02, .9), 1)           # dark red dado band
        for f in range(1, floors + 1):
            mb.box((x - side * .05, (a + b) / 2, f * fh - .05), (.12, seg + .02, .1), 5)  # floor ledge
        for f in range(floors):
            nw = 2 if seg > 3.4 else 1
            for k in range(nw):
                wy = a + seg * (k + .5) / nw + rng.uniform(-.2, .2); wz = f * fh + (1.7 if f else 1.2)
                if (i, f, k) in skip_windows or (f == 0 and (shop is not None and i == shop)):
                    continue
                if f == 0 and rng.random() < .5:
                    continue
                ww, wh = (.7, 1.0) if f else (.55, .7)
                mb.box((x - side * .01, wy, wz), (.06, ww, wh), 2)
                mb.box((x - side * .06, wy, wz - wh / 2 - .04), (.14, ww + .14, .07), 5)   # sill
                if rng.random() < .75:                          # open shutters
                    for s in (-1, 1):
                        mb.box((x - side * .05, wy + s * (ww / 2 + ww / 4 + .02), wz), (.04, ww / 2, wh + .04), 3)
                if f and rng.random() < .3:                     # flower box
                    mb.box((x - side * .14, wy, wz - wh / 2), (.18, ww, .14), 8)
                    for q in range(4):
                        mb.ico((x - side * .16, wy - ww / 2 + .12 + q * (ww - .24) / 3, wz - wh / 2 + .12), .09, 7, 1)
        if rng.random() < .55:                                  # wooden balcony on floor 2
            bz = fh * 1 + .05; mb.box((x - side * .45, (a + b) / 2, bz), (.9, seg * .6, .08), 6)
            for q in range(9):
                mb.rod((x - side * .86, (a + b) / 2 - seg * .3 + q * seg * .6 / 8, bz), (x - side * .86, (a + b) / 2 - seg * .3 + q * seg * .6 / 8, bz + .8), .022, 6, 5)
            mb.box((x - side * .86, (a + b) / 2, bz + .82), (.06, seg * .6, .06), 6)
            for q in (-1, 1):
                mb.rod((x - side * .05, (a + b) / 2 + q * seg * .28, bz - .8), (x - side * .86, (a + b) / 2 + q * seg * .28, bz), .03, 6, 5)
        mb.box((x - side * .35, (a + b) / 2, H + .05), (1.1, seg + .1, .12), 4, ry=side * .22)   # tile roof overhang
        for q in range(int(seg / .25)):
            mb.rod((x - side * .85, a + .12 + q * .25, H - .06), (x + side * .2, a + .12 + q * .25, H + .18), .045, 4, 6)
        S.place(sc, mb.mesh(), (0, 0, 0), kind='facade')
    for (dy, kind) in doors:
        d = S.MB('door', [M_['wood2'], M_['stone'], M_['dark'], M_['brass']])
        d.box((x - side * .02, dy, 1.15), (.1, 1.3, 2.4), 1)
        d.box((x - side * .06, dy, 1.1), (.06, 1.05, 2.2), 0 if kind == 'door' else 2)
        if kind == 'door':
            for q in range(4):
                d.box((x - side * .1, dy - .4 + q * .27, 1.1), (.03, .05, 2.1), 0)
            d.sph((x - side * .12, dy + .3, 1.1), (.04, .04, .04), 3, 8, 6)
        S.place(sc, d.mesh(), (0, 0, 0), kind='door')
    return H


def street_ground(sc, M_, y0=-6, y1=46):
    g = S.MB('street', [M_['cobble'], M_['stone'], M_['dark']])
    g.box((0, (y0 + y1) / 2, -.05), (2 * STW, y1 - y0, .1), 0)
    for s in (-1, 1):                                    # raised kerbs / sidewalks
        g.box((s * (STW - .5), (y0 + y1) / 2, .1), (1.0, y1 - y0, .2), 1)
        g.box((s * (STW - 1.0), (y0 + y1) / 2, .1), (.08, y1 - y0, .22), 1)
    for yy in (6.5, 19.5, 31.0):                          # Pompeii stepping stones
        for q in (-.7, 0, .7):
            g.cyl((q, yy, .1), .26, .2, 1, 10, r2=.22)
    for q in range(10):                                  # cart ruts
        pass
    S.place(sc, g.mesh(), (0, 0, 0), kind='street')


def laundry_line(sc, M_, y, z, rng):
    mb = S.MB('line', [M_['wood'], M_['cloth'], M_['cloth2'], M_['cloth3'], M_['white']])
    mb.rod((-STW, y, z), (STW, y + .3, z), .008, 0, 4)
    for q in range(5):
        xx = -STW + .5 + q * (2 * STW - 1) / 4; c = rng.choice((1, 2, 3, 4))
        mb.box((xx, y + .3 * (xx + STW) / (2 * STW), z - .35), (rng.uniform(.4, .7), .02, rng.uniform(.5, .8)), c, rx=rng.uniform(-.06, .06))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='laundry')


def awning(sc, M_, side, y, z, w, mat='cloth'):
    mb = S.MB('awning', [M_[mat], M_['wood']])
    x = side * STW
    mb.box((x - side * .55, y, z), (1.2, w, .03), 0, ry=side * .3)
    for s in (-1, 1):
        mb.rod((x - side * 1.12, y + s * w / 2, z - .3), (x - side * 1.12, y + s * w / 2, 0), .025, 1, 5)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='awning')


def clutter(sc, M_, pts, rng):
    for (x, y) in pts:
        mb = S.MB('clutter', [M_['terra'], M_['terra2'], M_['wood'], M_['burlap'], M_['green'], M_['straw']])
        k = rng.random()
        if k < .3:
            amphora(mb, (0, 0, 0), rng.uniform(.6, .9), 0, lean=rng.uniform(-.1, .1)); amphora(mb, (.3, .15, 0), rng.uniform(.5, .7), 1)
        elif k < .55:
            mb.box((0, 0, .25), (.55, .45, .5), 2, rz=rng.uniform(0, 1)); mb.box((.05, .05, .62), (.45, .4, .24), 2, rz=rng.uniform(0, 1))
        elif k < .75:
            mb.ico((0, 0, .28), .32, 3, 2, sq=(1, 1, .9)); mb.ico((.4, .1, .22), .26, 3, 2, sq=(1, 1, .85))
        else:
            mb.cyl((0, 0, .2), .25, .4, 0, 12, r2=.3)
            for q in range(5):
                mb.ico((rng.uniform(-.12, .12), rng.uniform(-.12, .12), .5 + rng.uniform(0, .2)), .14, 4, 1)
        S.place(sc, mb.mesh(), (x, y, 0), rz=rng.uniform(0, 6.28), kind='clutter')


# ------------------------------------------------------------------ street features
def thermopolium(sc, M_, y=10.0):
    """L-shaped masonry counter with jar mouths (dolia), painted front, shelves of amphorae; on the -x side of the street"""
    x0 = -STW
    mb = S.MB('thermo', [M_['marble'], M_['red'], M_['yellow'], M_['terra'], M_['dark'], M_['wood'], M_['terra2'], M_['band']])
    L1 = 2.4; cx = x0 + 1.15
    mb.box((cx, y, .5), (.6, L1, 1.0), 1)                         # long counter (front painted red)
    mb.box((cx + .305, y, .55), (.01, L1 - .3, .5), 2)              # yellow panel (fresco)
    mb.box((cx + .31, y, .55), (.012, L1 - .6, .3), 7)              # inner fresco band
    mb.box((cx, y, 1.02), (.66, L1 + .06, .05), 0)                 # marble top
    mb.box(((x0 + cx) / 2, y + L1 / 2, .5), (cx - x0, .6, 1.0), 1)   # return
    mb.box(((x0 + cx) / 2, y + L1 / 2, 1.02), (cx - x0, .66, .05), 0)
    jars = []
    for k in range(3):
        jy = y - L1 / 2 + .45 + k * .75
        mb.cyl((cx, jy, 1.05), .2, .04, 3, 16, r2=.21); mb.cyl((cx, jy, 1.04), .16, .04, 4, 14)     # jar mouth + dark inside
        jars.append((cx, jy, 1.06))
    for z in (1.6, 2.2):                                           # stepped shelves on the back wall
        mb.box((x0 + .25, y, z), (.32, L1 + .6, .05), 5)
        for q in range(6):
            amphora(mb, (x0 + .25, y - L1 / 2 + q * L1 / 5, z + .03), .42, 3 if q % 2 else 6)
    for q in range(5):                                             # hanging garlic / sausages from a beam
        mb.box((cx - .3, y, 2.75), (.08, L1, .08), 5)
        mb.ico((cx - .3, y - 1 + q * .5, 2.5), .07, 6, 1, sq=(1, 1, 1.8))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='thermopolium')
    sign = S.MB('tsign', [M_['wood'], M_['dark'], M_['white']])
    sign.box((x0 + .05, y, 3.0), (.04, 1.4, .45), 0); props.text_into(sign, 'THERMOPOLIVM', 1, (x0 + .08, y, 3.0), .17, rot=(math.pi / 2, 0, -math.pi / 2), kind='marker', max_w=1.3)
    S.place(sc, sign.mesh(), (0, 0, 0), kind='sign')
    return dict(jars=jars, counter=(cx, y, 1.05), cx=cx)


def grain_table(sc, M_, x=1.6, y=17.5):
    mb = S.MB('grain', [M_['wood'], M_['burlap'], M_['straw'], M_['brass'], M_['wood2']])
    mb.box((x, y, .78), (.8, 1.6, .06), 0)
    for sx in (-.33, .33):
        for sy in (-.7, .7):
            mb.box((x + sx, y + sy, .38), (.06, .06, .76), 4)
    mb.cyl((x, y - .4, .95), .14, .3, 3, 14, r2=.16); mb.cyl((x, y - .4, 1.08), .145, .02, 2, 14)    # modius measure + grain
    mb.box((x - .1, y + .3, .82), (.25, .18, .02), 4)                                            # wax tablet
    for q in range(4):                                                                          # sacks + heap
        mb.ico((x + .7 + R.uniform(-.1, .1), y - .6 + q * .45, .32), .32, 1, 2, sq=(1, 1, 1.15))
    mb.ico((x + .1, y + .55, .82), .22, 2, 2, sq=(1.3, 1, .45))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='grain table')
    return dict(measure=(x, y - .4, 1.1), table=(x, y, .82))


def fullery(sc, M_, x=-1.5, y=24.5):
    mb = S.MB('fullery', [M_['stone'], M_['pee'], M_['terra'], M_['wood'], M_['white'], M_['cloth2'], M_['cloth3']])
    mb.cyl((x, y, .35), .62, .7, 0, 22); mb.cyl((x, y, .66), .54, .04, 1, 20)        # stone vat + yellow liquid
    mb.cyl((x, y, .71), .64, .05, 0, 22, r2=.62)
    for q in range(4):
        jug(mb, (x - .9 + q * .25, y + .8, .0), .5, 2)
    mb.box((x - .2, y + 1.3, 1.9), (.05, 3.2, .05), 3)                                 # drying pole with togas
    for q in range(3):
        mb.box((x - .2, y + .1 + q * .9, 1.45), (.03, .7, .9), 4 if q != 1 else 5)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='fullery')
    lab = S.MB('urina', [M_['dark']]); props.text_into(lab, 'VRINA', 0, (x - .5, y + .55, .32), .09, kind='marker'); S.place(sc, lab.mesh(), (0, 0, 0), kind='label')
    return dict(vat=(x, y, .68), jugs=(x - .6, y + .8, .3))


def urine_pots(sc, M_, x=2.1, y=27.5):
    mb = S.MB('pots', [M_['terra'], M_['terra2'], M_['pee']])
    for q in range(3):
        yy = y + q * .55; mb.cyl((x, yy, .3), .2, .6, q % 2, 14, r2=.26); mb.cyl((x, yy, .58), .2, .02, 2, 12)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='urine pots')
    return dict(pot=(x, y + .55, .62))


def fountain(sc, M_, x, y):
    mb = S.MB('fountain', [M_['stone'], M_['water'], M_['brass']])
    mb.box((x, y, .3), (1.1, .8, .6), 0); mb.box((x, y, .58), (.95, .65, .02), 1)
    mb.box((x + .5, y, .9), (.12, .5, 1.2), 0); mb.sph((x + .43, y, 1.05), (.08, .12, .12), 2, 10, 8)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='fountain')


def build_street(sc, M_, info):
    street_ground(sc, M_)
    facade(sc, 1, -6, 46, M_, floors=5, seed=3, doors=[(4.0, 'door'), (13.0, 'door'), (22.0, 'open'), (35, 'door')])
    facade(sc, -1, -6, 46, M_, floors=5, seed=7, doors=[(3.0, 'door'), (17.0, 'open'), (29.5, 'door')], shop=3)
    rng = random.Random(4)
    for y in (2.0, 8.5, 15.0, 21.5, 30.0, 38.0):
        laundry_line(sc, M_, y, rng.uniform(6.5, 9.5), rng)
    awning(sc, M_, -1, 10.0, 2.7, 2.8, 'cloth'); awning(sc, M_, 1, 17.5, 2.6, 2.4, 'cloth2'); awning(sc, M_, -1, 24.5, 2.6, 3.0, 'cloth3')
    info.update(thermopolium(sc, M_)); info.update(grain_table(sc, M_)); info.update(fullery(sc, M_)); info.update(urine_pots(sc, M_))
    fountain(sc, M_, 2.0, 33.0)
    clutter(sc, M_, [(2.2, 1.0), (-2.2, 6.0), (2.25, 8.0), (-2.1, 13.5), (2.2, 12.0), (2.2, 20.5), (-2.2, 20.0), (-2.2, 28.5), (2.2, 31.0), (-2.2, 36.0), (2.2, 40.0), (-2.2, 43.0)], rng)
    # window above Marcus's door (scene 1): the bucket and the hand that empties it
    info['window1'] = (STW, 4.0, 4.7); info['door1'] = (STW, 4.0, 1.1)


# ------------------------------------------------------------------ room + landing (scenes 2, 3, 11)
def build_room(sc, M_, info, night=False, cut_back=False, landing=True, cut_front=False):
    """tiny top-floor room: y in [0, 2.2], x in [-1.3, 1.3]; the landing in front (y < 0) with the stairwell on the left"""
    wall = M.get('plaster', color=(222, 200, 160)); wall2 = M.get('plaster', color=(200, 168, 128))
    mb = S.MB('room', [wall, M_['band'], M_['wood'], M_['wood2'], M_['dark'], M_['straw'], M_['wool'], M_['terra'], M_['stone'], wall2, M_['cloth']])
    mb.box((0, 2.3, -.05), (2.6, 4.6, .1), 3)                         # floor planks (run on past the cut-away back wall)
    for q in range(9):
        mb.box((-1.3 + q * .32, 2.3, .005), (.01, 4.6, .01), 4)
    bw = S.MB('backwall', [wall, M_['band'], M_['dark']])
    bw.box((-.75, 2.25, 1.2), (1.3, .1, 2.6), 0); bw.box((1.05, 2.25, 1.2), (.7, .1, 2.6), 0); bw.box((.35, 2.25, .58), (.7, .1, 1.16), 0); bw.box((.35, 2.25, 2.28), (.7, .1, .64), 0)
    bw.box((0, 2.19, .35), (2.6, .02, .7), 1)
    for sd in (-1, 1):
        bw.box((.35 + sd * .52, 2.17, 1.55), (.34, .03, .8), 0, rz=sd * .5)
    bwo = S.place(sc, bw.mesh(), (0, 0, 0), kind='back wall')
    if cut_back:
        bwo.visible_camera = False
    mb.box((-1.35, 2.3, 1.2), (.1, 4.8, 2.6), 0); mb.box((1.35, 2.3, 1.2), (.1, 4.8, 2.6), 0)
    mb.box((-1.29, 2.3, .35), (.02, 4.6, .7), 1); mb.box((1.29, 2.3, .35), (.02, 4.6, .7), 1)
    for q in range(4):
        mb.box((-1.0 + q * .66, 2.3, 2.45), (.12, 4.8, .14), 3)        # ceiling beams
    mb.box((0, 2.3, 2.55), (2.8, 4.8, .08), 2)
    fw = S.MB('frontwall', [wall2, M_['wood']])                        # front wall (y = 0) with the door opening at x = -.35
    fw.box((.75, 0, 1.2), (1.3, .14, 2.6), 0); fw.box((-1.15, 0, 1.2), (.5, .14, 2.6), 0); fw.box((-.35, 0, 2.3), (1.1, .14, .6), 0)
    fw.box((-.35, -.08, 2.0), (1.0, .04, .08), 1)
    fwo = S.place(sc, fw.mesh(), (0, 0, 0), kind='front wall')
    if cut_front:
        fwo.visible_camera = False
    # bed (against the right wall), stool, brazier, jug, shelf, fire bucket
    mb.box((.9, 1.2, .25), (.75, 1.85, .1), 2)
    for sx in (.58, 1.22):
        for sy in (.33, 2.07):
            mb.box((sx, sy, .14), (.07, .07, .28), 2)
    mb.box((.9, 1.2, .36), (.68, 1.78, .14), 5); mb.box((.9, 1.4, .45), (.7, 1.0, .05), 10); mb.ico((.9, .5, .47), .14, 6, 2, sq=(1.6, 1, .5))
    mb.cyl((-.8, 1.4, .23), .17, .04, 2, 12); [mb.rod((-.8 + .12 * math.cos(a), 1.4 + .12 * math.sin(a), 0), (-.8 + .1 * math.cos(a), 1.4 + .1 * math.sin(a), .22), .02, 2, 4) for a in (0, 2.1, 4.2)]
    mb.box((-1.2, 1.2, 1.45), (.18, .9, .04), 2); jug(mb, (-1.2, 1.0, 1.47), .3, 7); jug(mb, (-1.2, 1.35, 1.47), .22, 7)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='room')
    st = S.MB('stove', [M_['terra'], M_['dark'], M_['metal']])
    st.cyl((-.55, .75, .12), .2, .24, 0, 14, r2=.23); st.cyl((-.55, .75, .25), .17, .02, 1, 12); st.cyl((-.55, .75, .32), .12, .14, 2, 12)
    S.place(sc, st.mesh(), (0, 0, 0), kind='stove')
    fb = S.MB('firebucket', [M_['wood'], M_['metal'], M_['water']]); bucket(fb, (-1.05, 1.95, 0), .16, 0, 1, fill=2); S.place(sc, fb.mesh(), (0, 0, 0), kind='fire bucket')
    if not landing:
        info.update(bed=(.9, 1.2, .5), stove=(-.55, .75, .3), firebucket=(-1.05, 1.95, .3), window=(.35, 2.2, 1.55), doorway=(-.35, 0, 1.0))
        return
    # landing: a CLOSED box x -3.4 .. 2.0, y -3.8 .. 0, z -1.9 .. 2.6. Landing floor for x > -.5, stairs down to the left (side-on), lower floor x < -3.0
    ld = S.MB('landing', [M_['wood'], M_['wood2'], wall2, M_['stone'], M_['band'], wall])
    ld.box((.75, -1.05, -.05), (2.5, 2.1, .1), 0)
    ld.box((.75, -1.05, -1.0), (2.5, 2.1, 1.8), 2)                       # solid core under the landing
    ld.box((.75, -2.11, -.95), (2.5, .02, 1.7), 4)                        # dark red band on the core front
    for q in range(9):
        x = -.64 - q * .28; z = -.18 * (q + 1)
        ld.box((x, -1.05, z - .03), (.3, 2.1, .06), 0)                  # tread (slight nosing)
        ld.box((x, -1.05, (z - .06 - 1.9) / 2), (.28, 2.08, max(.01, z - .06 + 1.9)), 2)
        ld.box((x - .14, -2.105, (z - 1.9) / 2), (.02, .01, z + 1.9), 1)
    ld.box((-1.0, -1.9, -1.7), (5.0, 3.8, .1), 0)                        # bottom floor
    ld.box((2.05, -1.9, .35), (.1, 3.9, 4.6), 5); ld.box((-3.45, -1.9, .35), (.1, 3.9, 4.6), 5)   # side walls
    ld.box((-.7, -3.85, .35), (5.6, .1, 4.6), 5)                         # front wall (behind the camera)
    ld.box((-2.125, 0, .35), (2.65, .14, 4.6), 2)                        # back wall left of the room (stops at the doorway)
    ld.box((-.7, -1.9, 2.62), (5.6, 3.9, .1), 1)                         # ceiling
    for q in range(5):
        ld.box((-2.9 + q * 1.1, -1.9, 2.5), (.12, 3.9, .14), 1)
    ld.box((-.7, -.05, .35), (5.6, .02, .7), 4)
    for q in range(8):                                                   # railing along the stairs (front edge)
        x = -.55 - q * .32; z = -.18 * q * 1.14
        ld.rod((x, -2.05, z - .02), (x, -2.05, z + .9), .02, 1, 5)
    ld.rod((-.55, -2.05, .9), (-3.0, -2.05, -.9), .03, 1, 6)
    S.place(sc, ld.mesh(), (0, 0, 0), kind='landing')
    # the door (hinged at x = -.85): opened by anim
    dm = S.MB('roomdoor', [M_['wood2'], M_['brass']])
    dm.box((.5, -.02, 1.0), (.98, .05, 2.0), 0)
    for q in range(4):
        dm.box((.5 - .36 + q * .24, -.05, 1.0), (.04, .02, 1.9), 0)
    dm.sph((.9, -.07, 1.0), (.03, .03, .03), 1, 8, 6)
    door = S.place(sc, dm.mesh(), (-.85, 0, 0), kind='room door')
    info.update(door=door, bed=(.9, 1.2, .5), stove=(-.55, .75, .3), firebucket=(-1.05, 1.95, .3), window=(.35, 2.2, 1.55), doorway=(-.35, 0, 1.0), stairs_bottom=(-2.9, -1.0, -1.62))


# ------------------------------------------------------------------ latrine (scene 9)
def build_latrine(sc, M_, info):
    wall = M.get('plaster', color=(214, 196, 160))
    mb = S.MB('latrine', [M_['marble'], M_['dark'], wall, M_['band'], M_['water'], M_['stone'], M_['red'], M_['yellow'], M_['cobble']])
    mb.box((0, 0, -.05), (8, 6, .1), 8)                                # mosaic-ish floor
    mb.box((0, 1.6, 1.6), (8, .2, 3.2), 2); mb.box((0, 1.49, .5), (8, .02, 1.0), 3)
    for q in range(5):                                                 # fresco panels
        mb.box((-3.2 + q * 1.6, 1.49, 1.9), (1.2, .02, .9), 6 if q % 2 else 7)
    mb.box((0, 1.15, .30), (7.6, .6, .06), 0)                          # marble seat slab (low: cartoon legs are short)
    mb.box((0, .88, .15), (7.6, .06, .30), 0)                          # front face
    seats = []
    for q in range(12):
        sx = -3.3 + q * .6
        mb.box((sx, 1.12, .335), (.16, .3, .02), 1); mb.box((sx, .88, .2), (.12, .08, .15), 1)   # keyhole + front slot
        seats.append((sx, 1.1, .335))
    mb.box((0, .6, .05), (7.6, .25, .08), 5); mb.box((0, .6, .085), (7.4, .18, .01), 4)    # water gutter
    for x in (-3.9, 3.9):
        mb.box((x, -.5, 1.6), (.2, 4.4, 3.2), 2)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='latrine')
    sp = S.MB('sponges', [M_['wood'], M_['metal'], M_['straw']])
    bucket(sp, (2.9, .35, 0), .14, 0, 1)
    for q in range(3):
        sp.rod((2.9 + .04 * (q - 1), .35, .1), (2.9 + .1 * (q - 1), .35 + .04 * q, .75), .012, 0, 5); sp.ico((2.9 + .1 * (q - 1), .35 + .04 * q, .78), .05, 2, 1, sq=(1, 1, 1.4))
    S.place(sc, sp.mesh(), (0, 0, 0), kind='sponge bucket')
    for x in (-3.6, 3.6):
        c = S.MB('col', [M_['marble']]); c.cyl((x, -.6, 1.6), .18, 3.2, 0, 16); c.box((x, -.6, .06), (.5, .5, .12), 0); c.box((x, -.6, 3.15), (.5, .5, .12), 0)
        S.place(sc, c.mesh(), (0, 0, 0), kind='column')
    info.update(seats=seats, sponges=(2.9, .35, .7), gutter=(0, .6, .1))


# ------------------------------------------------------------------ baths (scene 10)
def build_baths(sc, M_, info):
    wall = M.get('plaster', color=(222, 196, 160)); tile = M.get('stone', color=(120, 170, 190), rough=.3)
    mb = S.MB('baths', [M_['marble'], wall, tile, M_['water'], M_['stone'], M_['red'], M_['yellow'], M_['terra'], M_['band']])
    mb.box((0, 2, -.05), (10, 10, .1), 0)
    mb.box((0, 5.2, 2.5), (10, .3, 5), 1); mb.box((-4.8, 2, 2.5), (.3, 10, 5), 1); mb.box((4.8, 2, 2.5), (.3, 10, 5), 1)
    for q in range(4):                                                 # niches
        mb.box((-3 + q * 2, 5.04, 1.8), (1.0, .05, 1.8), 8 if q % 2 else 5)
    mb.box((.6, 2.8, .05), (4.6, 2.6, .1), 2)                          # pool rim + water + step
    mb.box((.6, 2.8, -.02), (4.2, 2.2, .1), 3)
    mb.box((.6, 1.47, .14), (4.8, .25, .28), 0); mb.box((.6, 4.13, .14), (4.8, .25, .28), 0)
    mb.box((-1.9, 2.8, .14), (.25, 2.9, .28), 0); mb.box((3.1, 2.8, .14), (.25, 2.9, .28), 0)
    mb.box((-3.3, .6, .25), (1.6, .45, .08), 0); mb.box((-3.3, .6, .12), (1.5, .35, .24), 4)   # bench
    S.place(sc, mb.mesh(), (0, 0, 0), kind='baths')
    for x, y in ((-2.2, 1.2), (3.4, 1.2), (-2.2, 4.5), (3.4, 4.5), (-4.0, 3.0)):
        c = S.MB('col', [M_['marble'], M_['band']]); c.cyl((x, y, 2.3), .22, 4.6, 0, 16); c.box((x, y, .08), (.6, .6, .16), 0); c.box((x, y, 4.6), (.6, .6, .16), 0)
        c.cyl((x, y, 1.0), .225, .04, 1, 16)
        S.place(sc, c.mesh(), (0, 0, 0), kind='column')
    ob = S.MB('oil', [M_['terra'], M_['brass']]); jug(ob, (-3.7, .6, .29), .28, 0); S.place(sc, ob.mesh(), (0, 0, 0), kind='oil jug')
    info.update(bench=(-3.3, .6, .3), pool=(.6, 2.8, .05), oil=(-3.7, .6, .45))
