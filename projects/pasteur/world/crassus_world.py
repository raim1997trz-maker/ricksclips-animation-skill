"""Procedural sets for 'The man who bought burning houses' (Rome, 1st century BC, Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  street - a Roman street: basalt paving + stepping stones, raised kerbs, a row of 4-5 storey insulae (shops with arched openings and shutters on the
           ground floor, wooden balconies, small shuttered windows, red tile roofs), a lion-head street fountain, ladders, buckets, amphorae,
           a temple on the hill behind. FIRE[0] = 0 (smoking, sooty), 1 (one insula burning), 2 (it spread to the next one)   (1-6)
  villa  - the rich man's atrium: Pompeian-red frescoes, mosaic floor, impluvium pool under a sky opening, columns, busts, a bronze strongbox,
           a table heaped with gold coins, keys and scrolls   (7, 8)
  desert - a battlefield in the east: sand + dunes, legion tents, standards with a golden eagle, dropped shields, low sun   (9)"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dn_world as DW
import rs_world as RW
import bpy
from blender_look import materials as M, scatter as S
import gamelook as G
import thoughts_world as TW
import props

kit = RW.kit
LIT = RW.LIT
BROKEN = RW.BROKEN
FIRE = [1]
G.ROOMS['villa'] = (7.0, 5.4, 3.6); G.WIN['villa'] = (1.9, 2.0, 1.2, 1.4)
beams = DW.beams


def mats():
    M_ = DW.mats()
    M_.update(
        basalt=G.tiles((100, 92, 84), (82, 76, 70), size=.24, grout=(44, 42, 40), rough=.6, plane='floor', coat=.15, name='c_basalt'),
        kerbS=G.solid((176, 166, 146), rough=.85, vary=.12, micro=.5, name='c_kerb'), paveT=G.tiles((166, 150, 128), (146, 132, 112), size=.5, grout=(104, 94, 82), rough=.85, plane='floor', name='c_pave'), travert=G.solid((214, 204, 180), rough=.8, vary=.1, micro=.5, name='c_trav'),
        ochre=G.solid((214, 160, 92), rough=.85, vary=.08, name='c_ochre', wall=True), terra=G.solid((186, 92, 62), rough=.85, vary=.08, name='c_terra', wall=True),
        creamR=G.solid((232, 214, 176), rough=.85, vary=.06, name='c_cream', wall=True), brkR=G.bricks((170, 96, 66), (146, 80, 56), mortar=(206, 192, 168), name='c_brkR'),
        tileR=G.terracotta((176, 78, 50), name='c_tile'), woodR=G.woodgrain((120, 78, 46), .6, coat=.15, name='c_wood', scale=1.6), woodD=G.woodgrain((80, 52, 34), .6, coat=.1, name='c_woodD', scale=1.6),
        shutter=G.woodgrain((92, 110, 74), .55, coat=.2, name='c_shut', scale=1.4), dark=G.solid((26, 22, 20), rough=.9, name='c_dark'),
        soot=G.solid((30, 28, 28), rough=.95, vary=.25, name='c_soot'), smoke=G.solid((88, 86, 86), rough=1.0, vary=.2, name='c_smoke'), smoke2=G.solid((130, 126, 122), rough=1.0, vary=.2, name='c_smoke2'),
        fireO=M.emissive_lamp(color=(240, 70, 10), strength=2.0), fireY=M.emissive_lamp(color=(255, 170, 30), strength=2.6), glowW=M.emissive_lamp(color=(220, 70, 16), strength=1.2),
        amph=G.terracotta((190, 112, 70), name='c_amph'), bronze=G.solid((150, 104, 54), rough=.3, metal=.85, coat=.3, name='c_bronze'), water=G.solid((70, 120, 140), rough=.02, coat=1.0, name='c_water'),
        marbleW=G.solid((236, 232, 224), rough=.22, coat=.6, vary=.03, name='c_marble'), fresR=G.solid((150, 40, 34), rough=.75, vary=.05, name='c_fresR', wall=True),
        fresK=G.solid((28, 24, 24), rough=.7, name='c_fresK', wall=True), fresY=G.solid((214, 170, 70), rough=.7, name='c_fresY', wall=True),
        mosaic=G.tiles((228, 216, 192), (204, 190, 164), size=.08, grout=(150, 140, 124), rough=.5, plane='floor', coat=.3, name='c_mosaic'),
        mosaicK=G.tiles((40, 36, 34), (60, 54, 50), size=.08, grout=(20, 18, 18), rough=.5, plane='floor', coat=.3, name='c_mosK'),
        goldC=G.solid((236, 186, 60), rough=.2, metal=1.0, coat=.4, name='c_gold'), leatherB=G.solid((110, 64, 36), rough=.7, name='c_leather'),
        sand=G.solid((222, 186, 128), rough=.95, vary=.12, micro=.6, name='c_sand'), sand2=G.solid((206, 168, 110), rough=.95, vary=.12, micro=.6, name='c_sand2'),
        canvas=G.fabric((226, 210, 172), 'c_canvas', 30), redC=G.fabric((170, 36, 34), 'c_red', 30), steel=G.solid((170, 176, 184), rough=.3, metal=.9, name='c_steel'),
        skyR=M.emissive_lamp(color=(170, 206, 236), strength=1.5), skyD=M.emissive_lamp(color=(214, 170, 120), strength=.9), sunD=M.emissive_lamp(color=(255, 240, 200), strength=6.0),
        cypress=G.leafmat((40, 80, 46), (60, 104, 56), name='c_cyp'), hillR=G.solid((150, 150, 104), rough=.95, vary=.12, name='c_hill'),
    )
    return M_


KEYS = ['basalt', 'paveT', 'kerbS', 'travert', 'ochre', 'terra', 'creamR', 'brkR', 'tileR', 'woodR', 'woodD', 'shutter', 'dark', 'soot', 'smoke', 'smoke2', 'fireO', 'fireY', 'glowW',
        'amph', 'bronze', 'water', 'marbleW', 'fresR', 'fresK', 'fresY', 'mosaic', 'mosaicK', 'goldC', 'leatherB', 'sand', 'sand2', 'canvas', 'redC', 'steel', 'skyR', 'skyD', 'sunD',
        'cypress', 'hillR', 'rope', 'white', 'black']


# ------------------------------------------------------------------ pieces
def flame(mb, I, x, y, z, s=1.0, rr=None):
    """a stylised flame tongue cluster: tall orange cones with yellow cores, leaning a little"""
    rr = rr or random.Random(int(x * 100 + z * 10))
    for k in range(3):
        dx = (k - 1) * .22 * s; h = s * rr.uniform(.7, 1.15) * (1.2 if k == 1 else .85)
        mb.cyl((x + dx, y, z + h / 2), .2 * s, h, I['fireO'], 10, r2=.01)
        mb.cyl((x + dx, y - .05, z + h * .35), .1 * s, h * .7, I['fireY'], 8, r2=.01)


def smoke(mb, I, x, y, z, s=1.0, n=7, seed=3):
    rr = random.Random(seed)
    for k in range(n):
        u = k / max(1, n - 1)
        mb.ico((x + rr.uniform(-.6, .6) * s + u * 1.4 * s, y + rr.uniform(0, .6), z + u * 4.0 * s), s * (.7 + u * 1.1), I['smoke' if k % 2 else 'smoke2'], 2, sq=(1.2, .8, .8))


def shutter_window(mb, I, x, y, z, w=.55, h=.75, fire=False, open_=True):
    mb.box((x, y - .02, z), (w, .06, h), I['glowW' if fire else 'dark'])
    mb.box((x, y - .07, z - h / 2 - .04), (w + .14, .14, .07), I['travert'])
    if open_:
        for s in (-1, 1):
            mb.box((x + s * (w * .5 + w * .26), y - .1, z), (w * .5, .04, h), I['shutter'], rz=s * .35)
            for q in range(3):
                mb.box((x + s * (w * .5 + w * .26), y - .13, z - h / 3 + q * h / 3), (w * .46, .02, .03), I['woodD'], rz=s * .35)
    if fire:
        mb.box((x, y - .03, z + h / 2 + .45), (w + .2, .03, .8), I['soot'])                     # soot plume above the window


def insula(mb, I, x, y, w, floors, wall, k, fire=False, rr=None, tav=None):
    """a Roman apartment block: brick ground floor with arched shops, stuccoed upper floors, a wooden balcony, tile roof with overhang"""
    rr = rr or random.Random(k)
    fh = 2.0; H = 3.0 + (floors - 1) * fh
    mb.box((x, y + .6, H / 2), (w, 1.2, H), I[wall])
    mb.box((x, y - .02, 1.5), (w, .1, 3.0), I['brkR'])                                      # brick ground floor
    n = max(1, int(w / 2.0))
    for j in range(n):                                                                    # arched shop openings (tabernae)
        cx = x - w / 2 + (j + .5) * w / n
        mb.box((cx, y - .04, 1.15), (1.4, .1, 2.3), I['glowW' if (fire and j % 2 == 0) else 'dark']); mb.cyl((cx, y - .04, 2.3), .7, .1, I['glowW' if (fire and j % 2 == 0) else 'dark'], 20, rot=(math.pi / 2, 0, 0))
        for q in range(9):
            a = math.pi * q / 8; mb.box((cx + .77 * math.cos(a), y - .08, 2.3 + .77 * math.sin(a)), (.16, .1, .26), I['travert'], ry=-(a - math.pi / 2))
        if fire and j % 2 == 0:
            flame(mb, I, cx, y - .3, 1.6, .7, rr)
        for s in (-1, 1):
            mb.box((cx + s * .76, y - .08, 1.15), (.14, .14, 2.3), I['travert'])
        if (j + k) % 3 == 0:                                                              # half-closed plank shutters
            for q in range(4):
                mb.box((cx + .28 + q * .12 - .2, y - .1, .9), (.11, .04, 1.8), I['woodR'])
        else:                                                                             # counter + amphorae inside
            mb.box((cx, y - .3, .5), (1.3, .5, 1.0), I['travert']); mb.box((cx, y - .3, 1.02), (1.36, .56, .05), I['marbleW'])
            for q in range(3):
                amphora(mb, I, cx - .4 + q * .4, y + .3, 0, .85)
        if tav and j == 0:
            mb.box((cx, y - .14, 3.0), (1.6, .05, .32), I['creamR']); props.text_into(mb, tav, I['terra'], (cx, y - .18, 3.0), .2, kind='block', max_w=1.5)
    mb.box((x, y - .1, 3.05), (w + .1, .2, .12), I['travert'])                               # string course
    for f in range(1, floors):
        z = 3.0 + (f - .5) * fh
        m = max(2, int(w / 1.1))
        for j in range(m):
            wx = x - w / 2 + (j + .5) * w / m
            burn = fire
            shutter_window(mb, I, wx, y, z + .15, .5, .7 if f < floors - 1 else .55, fire=burn, open_=(j + f + k) % 4 != 0)
            if burn and (j + f) % 2 == 0 or (burn and f == 1):
                flame(mb, I, wx, y - .25, z - .2, .55 + .15 * (f == floors - 1), rr)
        if f == 1:                                                                        # wooden balcony on brackets
            mb.box((x, y - .55, z - .75), (w * .8, 1.0, .08), I['woodR'])
            for q in range(int(w * .8 / .5) + 1):
                bxq = x - w * .4 + q * .5
                mb.box((bxq, y - 1.0, z - .45), (.05, .05, .6), I['woodD']); mb.rod((bxq, y - .05, z - 1.2), (bxq, y - .9, z - .8), .03, I['woodD'])
            mb.box((x, y - 1.02, z - .15), (w * .8, .07, .07), I['woodD'])
            if rr.random() < .7:
                mb.rod((x - w * .35, y - .9, z + .4), (x + w * .3, y - .2, z + .5), .006, I['rope'])
                for q in range(4):
                    mb.box((x - w * .25 + q * .35, y - .7 + q * .12, z + .2), (.22, .01, .35), I['creamR' if q % 2 else 'redC'])
    mb.box((x, y - .25, H + .05), (w + .5, 1.0, .12), I['woodD'])                              # eaves + tile roof
    for j in range(int((w + .5) / .2)):
        mb.cyl((x - w / 2 - .2 + j * .2, y - .55, H + .14), .07, 1.2, I['tileR'], 8, rot=(math.pi / 2 - .25, 0, 0))
    mb.box((x, y + .5, H + .55), (w + .3, 1.6, .2), I['tileR'], rx=-.35)
    if fire:
        for j in range(3):
            flame(mb, I, x - w * .3 + j * w * .3, y + .1, H + .2, 1.1 + .3 * (j == 1), rr)
        smoke(mb, I, x, y + 1.2, H + 2.4, 1.3, 8, k); smoke(mb, I, x - .6, y - 1.4, 5.0, .7, 5, k + 7)
        mb.box((x, y - .04, H - .6), (w, .03, 1.0), I['soot'])
    return H


def amphora(mb, I, x, y, z=0, s=1.0, lean=0.0):
    mb.ico((x, y, z + .45 * s), .2 * s, I['amph'], 2, sq=(1, 1, 1.7)); mb.cyl((x, y, z + .85 * s), .06 * s, .22 * s, I['amph'], 10)
    mb.cyl((x, y, z + .14 * s), .03 * s, .2 * s, I['amph'], 8, r2=.005)
    for sd in (-1, 1):
        mb.rod((x + sd * .06 * s, y, z + .9 * s), (x + sd * .15 * s, y, z + .7 * s), .015 * s, I['amph'])


def bucket(mb, I, x, y, z=0, s=1.0):
    mb.cyl((x, y, z + .14 * s), .15 * s, .28 * s, I['leatherB'], 14, r2=.12 * s); mb.cyl((x, y, z + .27 * s), .155 * s, .025, I['woodD'], 14)


def ladder(mb, I, x, y, top, lean=.5):
    for s in (-1, 1):
        mb.rod((x + s * .22, y - lean, 0), (x + s * .22, y, top), .03, I['woodR'])
    for q in range(int(top / .32)):
        u = (q + .5) * .32 / top; mb.rod((x - .22, y - lean * (1 - u), u * top), (x + .22, y - lean * (1 - u), u * top), .018, I['woodR'])


def fountain(mb, I, x, y):
    """lacus: a stone basin with a lion-head spout on a pillar (the vigiles fill their buckets here)"""
    mb.box((x, y, .3), (1.4, .8, .6), I['travert']); mb.box((x, y, .56), (1.3, .7, .04), I['water'])
    mb.box((x, y + .45, .9), (.5, .3, 1.8), I['travert']); mb.ico((x, y + .3, 1.2), .17, I['bronze'], 2, sq=(1, .8, 1))
    mb.rod((x, y + .2, 1.12), (x, y + .02, 1.05), .03, I['bronze']); mb.cyl((x, y + .0, .82), .018, .45, I['water'], 6)


def temple(mb, I, x, y, z0, s=1.0):
    mb.box((x, y, z0 + .4 * s), (6 * s, 4 * s, .8 * s), I['travert'])
    for j in range(6):
        mb.cyl((x - 2.5 * s + j * s, y - 1.6 * s, z0 + 2.6 * s), .2 * s, 3.6 * s, I['marbleW'], 12)
    mb.box((x, y, z0 + 4.6 * s), (6.2 * s, 4 * s, .5 * s), I['marbleW'])
    mb.box((x, y - .2 * s, z0 + 5.3 * s), (6.4 * s, 4.4 * s, .3 * s), I['tileR'], ry=0)
    mb.cyl((x, y - 2.0 * s, z0 + 5.0 * s), 3.3 * s, .3 * s, I['marbleW'], 3, rot=(math.pi / 2, 0, math.pi / 2))


def cypress(mb, I, x, y, h):
    mb.ico((x, y, h / 2), .45, I['cypress'], 2, sq=(1, 1, h / .9))


# ------------------------------------------------------------------ the street
def build_street(sc, M_, info):
    mb, I = kit('street', M_, KEYS)
    fire = FIRE[0]
    mb.box((0, 1.0, -.05), (40, 18, .1), I['basalt'])
    mb.box((0, 6.0, .12), (40, 2.4, .24), I['paveT'])                                        # raised pavement (crepido)
    mb.box((0, 4.78, .12), (40, .12, .24), I['travert'])
    for k in range(3):                                                                   # stepping stones across the road
        mb.box((-3.2 + 0 * k, 1.6 + k * 1.05, .1), (.75, .55, .2), I['kerbS'])
    rr = random.Random(11)
    for k in range(10):                                                                  # cart ruts + dirt
        mb.box((rr.uniform(-6, 6), rr.uniform(-1, 4.3), .004), (rr.uniform(.1, .3), .02, .006), I['soot'], rz=rr.uniform(0, 3))
    y = 7.3
    plan = [(-8.6, 3.4, 5, 'ochre', False, None), (-5.1, 3.2, 4, 'creamR', False, 'THERMOPOLIUM'), (-1.6, 3.6, 5, 'terra', False, None),
            (2.2, 3.8, 5, 'ochre', True, None), (6.0, 3.4, 4, 'creamR', False, 'PISTOR'), (9.4, 3.2, 5, 'terra', False, None)]
    burn = {3} if fire == 1 else ({2, 3} if fire == 2 else set())
    hs = {}
    for k, (x, w, fl, wall, _, tav) in enumerate(plan):
        hs[k] = insula(mb, I, x, y, w, fl, wall, k, fire=(k in burn), rr=random.Random(k + 3), tav=tav)
    if fire == 0:                                                                          # after: smoke wisps, scorched front, scaffold of the builders
        mb.box((2.2, y - .05, 7.0), (3.8, .03, 5.0), I['soot']); smoke(mb, I, 2.6, y + 1.5, 12.0, .8, 5, 9)
        for q in range(5):
            mb.rod((2.2 - 1.8 + q * .9, y - .9, 0), (2.2 - 1.8 + q * .9, y - .9, 8.5), .045, I['woodR'])
        for z in (3.2, 5.2, 7.2):
            mb.box((2.2, y - .9, z), (3.8, .5, .06), I['woodR']); mb.rod((.4, y - 1.1, z + .9), (4.0, y - 1.1, z + .9), .03, I['woodR'])
    fountain(mb, I, -.45, 5.7)
    ladder(mb, I, 3.6, y - .15, 6.2, .9)
    for k, (bx_, by_) in enumerate(((-1.3, 5.4), (-1.0, 5.25), (.5, 5.35), (4.6, 5.5), (5.0, 5.3))):
        bucket(mb, I, bx_, by_, .24)
    for k, (ax, lean) in enumerate(((-6.0, 0), (-5.7, 0), (7.2, 0))):
        amphora(mb, I, ax, 6.6, .24, 1.0)
    hx, hy = -3.4, 3.6                                                                    # a hand cart with water jars
    mb.box((hx, hy, .55), (1.3, .8, .08), I['woodR']); mb.box((hx, hy - .38, .7), (1.3, .05, .25), I['woodR']); mb.box((hx, hy + .38, .7), (1.3, .05, .25), I['woodR'])
    for s in (-1, 1):
        mb.cyl((hx, hy + s * .46, .45), .45, .07, I['woodD'], 14, rot=(math.pi / 2, 0, 0))
    mb.rod((hx - .65, hy - .3, .55), (hx - 1.5, hy - .3, .2), .03, I['woodR']); mb.rod((hx - .65, hy + .3, .55), (hx - 1.5, hy + .3, .2), .03, I['woodR'])
    for q in range(3):
        amphora(mb, I, hx - .35 + q * .35, hy, .58, .7)
    for k in range(6):                                                                   # far end: more blocks, the temple on its hill, cypresses, sky
        mb.box((-12 + k * 5, 17, 5), (4.6, 2, 10 + (k % 3) * 2.5), I['ochre' if k % 2 else 'creamR'])
        mb.box((-12 + k * 5, 16.3, 10.3 + (k % 3) * 2.5), (4.8, 1.4, .3), I['tileR'])
    mb.ico((4, 26, -2), 9, I['hillR'], 2, sq=(1.6, .7, .6)); temple(mb, I, 4, 24, 3.0, 1.0)
    for k in range(4):
        cypress(mb, I, -1 + k * 2.2, 22, 4.5)
    mb.box((0, 40, 15), (90, .2, 60), I['skyR'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    bx = 2.2 if fire != 2 else 2.2
    info.update(house=(2.2, y - .3, 6.0), roof=(2.2, y, hs[3] + .8), door=(2.2 - .95, y - .2, 1.2), house2=(-1.6, y - .3, 6.0), fountain=(-.45, 5.3, .9), spout=(-.45, 5.6, 1.05),
                ladder=(3.6, y - .6, 3.0), cart=(hx, hy, .7), temple=(4, 22, 6), sky=(0, 20, 9), win=(1.25, y - .2, 5.3))
    if fire:
        LT_fire(sc, (2.2, y - 1.0, 5.5), 600); LT_fire(sc, (2.2, y - .8, 10.0), 500)
        if fire == 2:
            LT_fire(sc, (-1.6, y - 1.0, 7.0), 500)


def LT_fire(sc, loc, energy):
    d = bpy.data.lights.new('FireGlow', 'POINT'); d.energy = energy; d.color = (1.0, .55, .2); d.shadow_soft_size = 1.5
    o = bpy.data.objects.new('FireGlow', d); sc.collection.objects.link(o); o.location = loc


# ------------------------------------------------------------------ the rich man's atrium
def build_villa(sc, M_, info):
    w, d, h = G.ROOMS['villa']
    TW.walls(sc, M_, w, d, h, 'mosaic', 'fresR', 'fresR', [(1.3, 2.5, .0, 2.6)], name='villa', sky='skyR')
    mb, I = kit('villa', M_, KEYS + ['teak', 'teak2', 'sheet', 'inkd', 'flame', 'glass'])
    mb.box((0, d - .08, .45), (w, .06, .9), I['fresK']); mb.box((0, d - .09, .92), (w, .06, .05), I['fresY'])   # black dado + yellow band
    for k in range(5):                                                                   # fresco panels
        px = -3.0 + k * 1.45
        if 1.2 < px < 2.6:
            continue
        mb.box((px, d - .09, 1.9), (1.05, .03, 1.3), I['fresK']); mb.box((px, d - .1, 1.9), (.95, .02, 1.2), I['fresR'])
        mb.box((px, d - .11, 1.9), (.06, .01, .9), I['fresY']); mb.ico((px, d - .11, 2.1), .12, I['fresY'], 1, sq=(1, .1, 1))
    mb.box((0, d - .1, h - .25), (w, .1, .3), I['fresY']); mb.box((0, d - .12, h - .42), (w, .08, .06), I['fresK'])
    mb.box((1.9, d + 1.5, 1.4), (3, .2, 4), I['creamR'])                                     # doorway to the garden: peristyle columns + cypress
    for q in range(3):
        mb.cyl((1.0 + q * .9, d + 1.0, 1.3), .1, 2.6, I['marbleW'], 12)
    cypress(mb, I, 2.3, d + 1.3, 2.2)
    mb.box((0, 1.4, .003), (2.6, 1.6, .01), I['mosaicK'])                                     # impluvium: black-and-white mosaic border, pool
    mb.box((0, 1.4, .06), (1.9, 1.0, .1), I['marbleW']); mb.box((0, 1.4, .1), (1.7, .8, .02), I['water'])
    for sx in (-1.7, 1.7):
        for sy in (1.9,):
            mb.cyl((sx * 1.15, 2.3 + sy * .8, h / 2), .14, h, I['marbleW'], 16); mb.box((sx * 1.15, 2.3 + sy * .8, h - .1), (.36, .36, .14), I['marbleW'])
            mb.box((sx * 1.15, 2.3 + sy * .8, .06), (.34, .34, .12), I['marbleW'])
    tx, ty = -1.9, 3.9                                                                    # the money table: gold coin heaps, keys, scrolls, a wax tablet
    mb.box((tx, ty, .78), (1.8, .8, .07), I['marbleW'])
    for sx in (-.75, .75):
        mb.box((tx + sx, ty, .38), (.14, .5, .76), I['marbleW'])
    rr = random.Random(5)
    for k in range(5):
        cx, cy = tx - .6 + k * .3, ty + rr.uniform(-.2, .2)
        for q in range(rr.randint(4, 9)):
            mb.cyl((cx + rr.uniform(-.02, .02), cy, .83 + q * .018), .06, .016, I['goldC'], 14)
    mb.ico((tx + .55, ty + .1, .86), .22, I['goldC'], 2, sq=(1.4, 1, .45))
    for k in range(3):
        mb.cyl((tx - .2 + k * .14, ty + .28, .87), .04, .45, I['sheet'], 10, rot=(0, math.pi / 2, .2 * k))
    for k in range(4):
        mb.rod((tx - .7 + k * .12, ty - .25, .83), (tx - .6 + k * .12, ty - .3, .83), .01, I['bronze']); mb.cyl((tx - .7 + k * .12, ty - .25, .83), .03, .01, I['bronze'], 10)
    ax, ay = 2.5, 4.4                                                                     # bronze-bound strongbox (arca)
    mb.box((ax, ay, .4), (1.0, .6, .8), I['woodD'])
    for q in range(3):
        mb.box((ax - .35 + q * .35, ay - .31, .4), (.06, .02, .82), I['bronze'])
    mb.box((ax, ay - .31, .55), (.18, .03, .18), I['bronze']); mb.ico((ax + .2, ay - .1, .85), .12, I['goldC'], 2, sq=(1.3, 1, .5))
    for k, bx_ in enumerate((-3.0, 1.0)):                                                  # busts on pillars
        mb.box((bx_, d - .4, .6), (.34, .34, 1.2), I['marbleW']); mb.box((bx_, d - .4, 1.22), (.4, .4, .05), I['marbleW'])
        mb.ico((bx_, d - .4, 1.42), .16, I['marbleW'], 2, sq=(1.2, .8, .8)); mb.ico((bx_, d - .4, 1.66), .13, I['marbleW'], 2, sq=(.9, 1, 1.15))
    for k, lx in enumerate((-.9, .9)):                                                     # tall bronze lamp stands
        mb.cyl((lx, d - .7, .03), .16, .06, I['bronze'], 10); mb.cyl((lx, d - .7, .8), .02, 1.6, I['bronze'], 8)
        mb.ico((lx, d - .7, 1.62), .09, I['bronze'], 1, sq=(1.6, 1, .5)); mb.ico((lx + .08, d - .7, 1.69), .03, I['flame'], 1, sq=(1, 1, 1.8))
    mb.box((0, 2.3, h + .05), (w, d + 1, .1), I['creamR'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(table=(tx, ty, .9), coins=(tx + .55, ty, .9), box=(ax, ay - .3, .8), pool=(0, 2.3, .1), bust=(-3.0, d - .4, 1.5), door=(1.9, d, 1.3), wall=(-1.5, d - .1, 2.0))


# ------------------------------------------------------------------ the battlefield
def build_desert(sc, M_, info):
    mb, I = kit('desert', M_, KEYS)
    mb.box((0, 10, -.05), (80, 60, .1), I['sand'])
    rr = random.Random(21)
    for k in range(9):                                                                   # dunes
        mb.ico((rr.uniform(-22, 22), rr.uniform(16, 34), -1.2), rr.uniform(4, 8), I['sand2' if k % 2 else 'sand'], 2, sq=(1.8, 1, .45))
    for k in range(30):                                                                  # ripples + stones
        mb.box((rr.uniform(-6, 6), rr.uniform(-1, 9), .005), (rr.uniform(.4, 1.2), .03, .01), I['sand2'], rz=rr.uniform(-.2, .2))
    for k in range(8):
        mb.ico((rr.uniform(-6, 6), rr.uniform(0, 9), .02), rr.uniform(.05, .14), I['kerbS'], 1, sq=(1.2, 1, .6))
    for k, (tx, ty) in enumerate(((-4.5, 8.5), (-1.8, 9.5), (1.2, 8.8), (4.2, 9.6), (6.5, 8.2))):   # legion tents
        L_, W_, H_ = 2.4, 2.0, 1.6
        for s in (-1, 1):
            mb.box((tx + s * W_ * .27, ty, H_ / 2), (W_ * .62, L_, .04), I['canvas'], ry=s * .85)
        mb.box((tx, ty - L_ / 2, H_ * .4), (.05, .02, H_ * .8), I['woodD'])
        mb.cyl((tx, ty - L_ / 2 - .01, H_ * .35), W_ * .48, .02, I['canvas'], 3, rot=(math.pi / 2, 0, math.pi / 2))
    for k, (sx, sy) in enumerate(((2.6, 6.2), (-2.8, 6.6))):                               # standards with golden eagles
        mb.cyl((sx, sy, 1.6), .035, 3.2, I['woodD'], 8); mb.box((sx, sy, 2.7), (.7, .03, .5), I['redC']); mb.box((sx, sy - .02, 2.95), (.74, .03, .06), I['goldC'])
        mb.ico((sx, sy, 3.35), .12, I['goldC'], 2, sq=(1, .8, 1)); mb.box((sx, sy, 3.4), (.6, .04, .14), I['goldC'], ry=.15)
        for q in range(3):
            mb.cyl((sx, sy, 2.0 - q * .3), .1, .03, I['goldC'], 14, rot=(math.pi / 2, 0, 0))
    for k, (gx, gy, a) in enumerate(((-1.6, 4.6, .4), (1.9, 5.0, -.3), (-3.6, 5.6, 1.2))):   # dropped scuta + spears
        mb.box((gx, gy, .05), (.65, 1.0, .08), I['redC'], rz=a); mb.ico((gx, gy, .1), .1, I['goldC'], 1, sq=(1, 1, .4))
        mb.rod((gx - .6, gy - .4, .03), (gx + .8, gy + .5, .03), .015, I['woodD'])
    mb.ico((9, 38, 10), 2.2, I['sunD'], 2)
    mb.box((0, 42, 15), (100, .2, 60), I['skyD'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(standard=(2.6, 6.2, 3.3), standard2=(-2.8, 6.6, 3.3), tent=(-1.8, 8.5, 1.0), sun=(9, 38, 10), shield=(-1.6, 4.6, .1), sky=(0, 30, 9))
