"""Procedural sets for 'Who invented roller skates?' (Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  street (1, 9), georgian workshop (gl_world, 2), ballroom 1760 with the giant mirror (3-6; broken=True after the crash), rink 1860s (7, 8)
  (traffic-light sets kept below for reuse)
  street  - modern crossroads: asphalt, zebra crossing, kerbs, a 3-lamp traffic light (red lit), shops, trees, parked car (1, 8)
  london  - London 1868: cobbles, brick terraces, iron railings, the gas signal pillar with semaphore arms + red/green gas lamp, carriage (2-5)
  railway - steam-age railway: rails + sleepers on gravel, signal post with red/green lamps, platform, small station, locomotive (6)
  detroit - Detroit 1920: brick blocks, the 4-way tower signal with red/yellow/green on every face, boxy black car, poles (7)"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
for p in ('/home/user/everest_build/world', '/home/user/cig_build/world', '/home/user/ocean_build/world', '/home/user/ball_build/world', '/home/user/thoughts_build/world', '/home/user/money_build/world', '/home/user/cat_build/world', '/home/user/glasses_build/world', '/home/user/pirate_build/world', HERE):
    sys.path.insert(0, p)
import bpy
from blender_look import materials as M, scatter as S
import gamelook as G
import ball_world as BW
import thoughts_world as TW
import gl_world as GW
import pirate_world as PW
import props

kit = BW.kit
LIT = ['red']
BROKEN = [False]
G.ROOMS['ballroom'] = (8.0, 5.2, 4.2); G.WIN['ballroom'] = (-2.4, 2.1, 1.1, 2.6)
G.ROOMS['rink'] = (9.0, 6.0, 4.6); G.WIN['rink'] = (0.0, 2.6, 1.4, 2.6)


def mats():
    M_ = GW.mats()
    for k, v in PW.mats().items():
        M_.setdefault(k, v)
    M_.update(
        road=G.solid((70, 72, 78), rough=.85, vary=.08, micro=.5, name='t_road'), zebra=G.solid((236, 236, 230), rough=.6, name='t_zebra'), kerb=G.solid((170, 168, 160), rough=.8, vary=.1, name='t_kerb'),
        pave=G.tiles((176, 170, 160), (160, 154, 146), size=.5, grout=(120, 116, 110), rough=.8, plane='floor', name='t_pave'),
        cobble=G.tiles((120, 112, 104), (100, 94, 88), size=.18, grout=(70, 66, 62), rough=.9, plane='floor', name='t_cobble'),
        brk=G.bricks((150, 80, 60), (130, 70, 52), mortar=(190, 180, 166), name='t_brick'), brk2=G.bricks((120, 96, 80), (104, 84, 70), mortar=(170, 160, 150), name='t_brick2'),
        red_on=M.emissive_lamp(color=(255, 40, 30), strength=14.0), grn_on=M.emissive_lamp(color=(40, 255, 90), strength=10.0), yel_on=M.emissive_lamp(color=(255, 200, 40), strength=10.0),
        lamp_off=G.solid((40, 42, 46), rough=.3, coat=.6, name='t_lampoff'), signal=G.solid((40, 60, 48), rough=.5, coat=.3, name='t_signal'), pole=G.solid((60, 64, 70), rough=.4, coat=.3, name='t_pole'),
        carred=G.solid((200, 40, 40), rough=.2, coat=1.0, name='t_carred'), carblk=G.solid((30, 30, 34), rough=.2, coat=1.0, name='t_carblk'), tyre=G.solid((26, 26, 28), rough=.8, name='t_tyre'),
        gravel=G.solid((128, 120, 110), rough=1.0, vary=.15, micro=.8, name='t_gravel'), sleeper=G.woodgrain((90, 66, 46), .9, coat=0, name='t_sleeper', scale=1.5), rail=G.solid((150, 150, 156), rough=.3, coat=.5, name='t_rail'),
        loco=G.solid((30, 70, 50), rough=.4, coat=.6, name='t_loco'), awning=G.fabric((200, 70, 60), 't_awn', 40), awning2=G.fabric((60, 110, 170), 't_awn2', 40), shopwin=G.solid((150, 196, 220), rough=.05, coat=1.0, name='t_shopwin'),
        horse=G.solid((120, 80, 50), rough=.7, name='t_horse'),
        checker=G.tiles((222, 216, 206), (52, 50, 58), size=.55, grout=(150, 146, 140), rough=.6, plane='floor', coat=.0, name='r_check'),
        ballw=G.solid((176, 214, 206), rough=.6, vary=.04, name='r_ballw', wall=True), ballw2=G.solid((150, 192, 186), rough=.6, name='r_ballw2', wall=True),
        pilaster=G.solid((246, 242, 232), rough=.4, coat=.2, name='r_pil'), mirror=G.solid((128, 150, 178), rough=.35, coat=.15, metal=.0, vary=.0, name='r_mirror'), mirhi=G.solid((206, 222, 240), rough=.35, name='r_mirhi'),
        mirdark=G.solid((70, 84, 100), rough=.05, coat=1.0, metal=.8, name='r_mirdark'), crystal=G.solid((236, 244, 255), rough=.02, coat=1.0, name='r_crystal'),
        rinkfloor=G.woodgrain((196, 150, 100), .55, coat=.12, name='r_rinkfl', scale=2.0), rail2=G.woodgrain((120, 70, 40), .4, coat=.5, name='r_rail2'),
        flagr=G.fabric((214, 50, 50), 'r_flagr', 40), flagb=G.fabric((50, 90, 190), 'r_flagb', 40), flagy=G.fabric((240, 196, 50), 'r_flagy', 40),
        iron2=G.solid((50, 60, 56), rough=.4, coat=.4, name='r_iron2'), keys=G.solid((246, 240, 226), rough=.3, coat=.4, name='r_keys'), gold2=G.solid((214, 170, 70), rough=.3, coat=.5, name='t_gold'),
    )
    return M_


def lamp3(mb, I, x, y, z, lit='red', face=-1, s=1.0, yellow=True):
    """a 3 (or 2) lamp head facing -y (face=-1)"""
    n = 3 if yellow else 2
    mb.box((x, y, z), (.3 * s, .22 * s, (.32 * n + .08) * s), I['pole'])
    cols = ['red', 'yellow', 'green'] if yellow else ['red', 'green']
    for k, cname in enumerate(cols):
        zz = z + (n - 1) * .16 * s - k * .32 * s
        on = (cname == lit)
        mat = {'red': 'red_on', 'yellow': 'yel_on', 'green': 'grn_on'}[cname] if on else 'lamp_off'
        mb.cyl((x, y + face * .115 * s, zz), .11 * s, .03 * s, I[mat], 16, rot=(math.pi / 2, 0, 0))
        mb.box((x, y + face * .16 * s, zz + .1 * s), (.26 * s, .08 * s, .03 * s), I['pole'])


def tree(mb, I, x, y, s=1):
    mb.cyl((x, y, .9 * s), .07 * s, 1.8 * s, I['bark'], 8)
    G.crown(mb, (x, y, 2.0 * s), .7 * s, I['leaf'], n=24, seed=int(abs(x) * 10))


def car(mb, I, x, y, col='carred', rz=0):
    c, s = math.cos(rz), math.sin(rz)
    P = lambda dx, dy, z: (x + dx * c - dy * s, y + dx * s + dy * c, z)
    mb.box(P(0, 0, .45), (1.8, .8, .45), I[col], rz=rz); mb.box(P(-.1, 0, .82), (1.0, .74, .38), I[col], rz=rz)
    mb.box(P(-.1, -.38, .82), (.9, .02, .28), I['shopwin'], rz=rz)
    for dx in (-.6, .6):
        for dy in (-.4, .4):
            mb.cyl(P(dx, dy, .26), .26, .14, I['tyre'], 16, rot=(math.pi / 2, 0, rz))


def build_street(sc, M_, info):
    mb, I = kit('street', M_, ['road', 'zebra', 'kerb', 'pave', 'pole', 'red_on', 'grn_on', 'yel_on', 'lamp_off', 'brk', 'brk2', 'awning', 'awning2', 'shopwin', 'carred', 'carblk', 'tyre', 'bark', 'leaf', 'white', 'black', 'glass', 'oldwood'])
    mb.box((0, 2.5, -.05), (30, 6, .1), I['road'])
    for k in range(9):                                                                   # zebra crossing
        mb.box((-2.0 + k * .5, 1.4, .005), (.28, 1.8, .01), I['zebra'])
    mb.box((0, 5.9, .07), (30, .3, .14), I['kerb']); mb.box((0, 7.5, .06), (30, 3.0, .12), I['pave'])
    for k in range(10):
        mb.box((-8 + k * 1.6, 3.0, .006), (.8, .1, .01), I['zebra'])                       # lane dashes
    for k, x in enumerate((-5.5, -2.6, .3, 3.2, 6.1)):                                   # shop fronts
        hgt = 5.5 + (k % 2) * 1.5
        mb.box((x, 9.6, hgt / 2), (2.8, 1.0, hgt), I['brk' if k % 2 else 'brk2'])
        mb.box((x, 9.08, 1.2), (2.2, .05, 1.6), I['shopwin']); mb.box((x, 8.8, 2.2), (2.5, .6, .08), I['awning' if k % 2 else 'awning2'], rx=-.3)
        for j in range(3):
            mb.box((x - .8 + j * .8, 9.08, 3.6), (.5, .05, .8), I['shopwin'])
    for x in (-4.0, 4.5):
        tree(mb, I, x, 7.0)
    px, py = -1.25, 3.6                                                                  # the traffic light (red lit, facing camera)
    mb.cyl((px, py, 1.6), .07, 3.2, I['pole'], 12); lamp3(mb, I, px, py - .05, 2.7, LIT[0])
    car(mb, I, 3.2, 4.4, 'carblk', 0)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(light=(px, py - .2, 2.7), road=(0, 2.0, 0), zebra=(0, 1.4, 0))


def build_london(sc, M_, info):
    mb, I = kit('london', M_, ['cobble', 'kerb', 'pave', 'brk', 'brk2', 'pole', 'red_on', 'grn_on', 'lamp_off', 'gold2', 'iron', 'black', 'shopwin', 'oldwood', 'horse', 'tyre', 'white', 'flame', 'glass', 'yel_on'])
    mb.box((0, 2.5, -.05), (30, 7, .1), I['cobble']); mb.box((0, 6.3, .07), (30, .3, .14), I['kerb']); mb.box((0, 7.6, .06), (30, 2.6, .12), I['pave'])
    for k, x in enumerate((-6, -3, 0, 3, 6)):                                            # brick terrace with sash windows + chimneys
        mb.box((x, 9.6, 3.6), (3.0, 1.0, 7.2), I['brk' if k % 2 else 'brk2'])
        for j in range(3):
            for r in range(2):
                wx, wz = x - .9 + j * .9, 2.0 + r * 2.4; mb.box((wx, 9.08, wz), (.5, .05, 1.1), I['shopwin']); mb.box((wx, 9.06, wz), (.56, .03, .04), I['white']); mb.box((wx, 9.06, wz - .6), (.62, .08, .06), I['white'])
        mb.box((x + .6, 9.6, 7.6), (.5, .5, .9), I['brk2'])
        mb.box((x - .1, 9.07, .9), (.8, .06, 1.8), I['black'])
    for k in range(30):                                                                  # iron railings
        mb.box((-7 + k * .5, 8.4, .5), (.03, .03, 1.0), I['iron'])
    mb.box((0, 8.4, 1.0), (15, .04, .04), I['iron'])
    px, py = -1.15, 3.6                                                                  # 1868 gas signal: fluted iron pillar, semaphore arms, gas lantern
    mb.cyl((px, py, .3), .32, .6, I['pole'], 16); mb.cyl((px, py, 2.6), .12, 4.2, I['pole'], 12, r2=.09)
    for k in range(4):
        mb.cyl((px, py, .7 + k * 1.0), .14, .06, I['gold2'], 12)
    mb.box((px + .55, py - .12, 4.2), (1.0, .06, .14), I['red_on'], ry=-.4); mb.box((px - .55, py - .12, 4.2), (1.0, .06, .14), I['red_on'], ry=.4)
    mb.box((px, py, 4.75), (.36, .36, .45), I['glass']); mb.ico((px, py - .05, 4.75), .14, I['red_on'], 1); mb.cyl((px, py, 5.05), .22, .14, I['pole'], 12, r2=.05)
    mb.box((px, py - .25, 1.3), (.15, .12, .3), I['gold2'], ry=.0); mb.rod((px, py - .3, 1.3), (px + .25, py - .45, 1.1), .025, I['gold2'])     # hand lever
    for x in (2.6, -4.2):                                                                # gas street lamps
        mb.cyl((x, 6.6, 1.6), .05, 3.2, I['black'], 8); mb.box((x, 6.6, 3.3), (.3, .3, .4), I['glass']); mb.ico((x, 6.6, 3.3), .07, I['flame'], 1)
    cx, cy = 2.4, 4.6                                                                    # hansom carriage + horse
    mb.box((cx, cy, 1.1), (1.2, 1.0, 1.0), I['black']); mb.box((cx, cy - .51, 1.2), (.6, .02, .5), I['shopwin'])
    for s in (-1, 1):
        mb.cyl((cx + s * .1, cy - .55 * s, .6), .55, .06, I['oldwood'], 20, rot=(math.pi / 2, 0, 0))
    mb.rod((cx - .6, cy, .8), (cx - 2.0, cy, .9), .03, I['oldwood'])
    hx = cx - 2.2; mb.ico((hx, cy, 1.25), .32, I['horse'], 1, sq=(1.6, .7, .8)); mb.ico((hx - .55, cy, 1.6), .16, I['horse'], 1, sq=(1.4, .8, 1))
    for dx in (-.3, .3):
        for dy in (-.12, .12):
            mb.cyl((hx + dx, cy + dy, .5), .05, 1.0, I['horse'], 8)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='london')
    info.update(signal=(px, py, 4.5), lever=(px + .2, py - .4, 1.2), carriage=(cx, cy, 1.1), lamp=(px, py, 4.75))


def build_railway(sc, M_, info):
    mb, I = kit('rail', M_, ['gravel', 'sleeper', 'rail', 'pole', 'red_on', 'grn_on', 'lamp_off', 'loco', 'black', 'gold2', 'brk', 'pave', 'oldwood', 'white', 'shopwin', 'bark', 'leaf', 'hill', 'red'])
    mb.box((0, 6, -.06), (40, 20, .1), I['hill'])
    mb.box((0, 4.0, -.02), (40, 2.0, .1), I['gravel'])
    for k in range(40):
        mb.box((-10 + k * .5, 4.0, .05), (.2, 1.8, .08), I['sleeper'])
    for s in (-1, 1):
        mb.box((0, 4.0 + s * .55, .14), (40, .06, .1), I['rail'])
    mb.box((0, 2.2, .1), (40, 1.4, .2), I['pave'])                                       # platform near camera
    sx, sy = -1.3, 3.0                                                                   # signal post: red + green lamps and a semaphore arm
    mb.cyl((sx, sy, 2.0), .08, 4.0, I['black'], 10); mb.box((sx, sy - .06, 3.6), (.3, .12, .7), I['black'])
    mb.cyl((sx, sy - .13, 3.8), .1, .03, I['red_on'], 16, rot=(math.pi / 2, 0, 0)); mb.cyl((sx, sy - .13, 3.45), .1, .03, I['lamp_off'], 16, rot=(math.pi / 2, 0, 0))
    mb.box((sx + .6, sy - .1, 4.1), (1.1, .05, .2), I['red']); mb.box((sx + .9, sy - .12, 4.1), (.08, .04, .18), I['white'])
    for k in range(4):
        mb.box((sx, sy - .1, .5 + k * .4), (.3, .04, .04), I['black'])
    lx, ly = 2.2, 4.0                                                                    # steam locomotive
    mb.cyl((lx, ly, 1.4), .55, 3.0, I['loco'], 20, rot=(0, math.pi / 2, 0)); mb.box((lx + 1.7, ly, 1.5), (1.1, 1.3, 1.6), I['loco'])
    mb.cyl((lx - 1.1, ly, 2.2), .18, .8, I['black'], 12); mb.cyl((lx - 1.1, ly, 2.65), .28, .12, I['black'], 12)
    mb.cyl((lx - 1.55, ly, 1.4), .45, .05, I['gold2'], 20, rot=(0, math.pi / 2, 0))
    for dx in (-1.0, -.1, .8, 1.7):
        mb.cyl((lx + dx, ly - .62, .5), .42, .1, I['red'], 18, rot=(math.pi / 2, 0, 0))
    mb.box((lx - 1.6, ly, .5), (.3, 1.4, .3), I['red'])
    mb.box((-5, 7.5, 1.6), (4, 2, 3.2), I['brk']); mb.box((-5, 6.45, 1.2), (.9, .05, 1.3), I['shopwin']); mb.box((-5, 7.5, 3.4), (4.4, 2.4, .25), I['oldwood'])
    for x in (2.0, 6.5, -8):
        mb.cyl((x, 9, .7), .1, 1.4, I['bark'], 8); G.crown(mb, (x, 9, 2.0), 1.0, I['leaf'], n=26, seed=int(abs(x) * 3))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='rail')
    info.update(signal=(sx, sy, 3.7), loco=(lx, ly, 1.4), track=(0, 4.0, .1))


def build_detroit(sc, M_, info):
    mb, I = kit('detroit', M_, ['road', 'kerb', 'pave', 'brk', 'brk2', 'pole', 'red_on', 'grn_on', 'yel_on', 'lamp_off', 'carblk', 'tyre', 'shopwin', 'black', 'white', 'gold2', 'oldwood', 'awning'])
    mb.box((0, 2.5, -.05), (30, 7, .1), I['road']); mb.box((0, 6.3, .07), (30, .3, .14), I['kerb']); mb.box((0, 7.6, .06), (30, 2.6, .12), I['pave'])
    for k, x in enumerate((-6, -3, 0, 3, 6)):
        hgt = 7 + 2 * (k % 2)
        mb.box((x, 9.6, hgt / 2), (3.0, 1.0, hgt), I['brk' if k % 2 else 'brk2'])
        for r in range(3):
            for j in range(3):
                mb.box((x - .9 + j * .9, 9.08, 2.2 + r * 2.0), (.55, .05, 1.0), I['shopwin'])
        mb.box((x, 8.8, 1.3), (2.4, .5, .08), I['awning'], rx=-.3)
    tx, ty = -1.0, 3.9                                                                   # the 4-way tower signal (red / yellow / green on each face)
    mb.box((tx, ty, .5), (.9, .9, 1.0), I['white']); mb.box((tx, ty, 2.2), (.35, .35, 2.4), I['pole'])
    for face in (-1,):
        lamp3(mb, I, tx, ty - .12, 3.9, 'yellow', face=-1, s=1.3)
    mb.box((tx, ty + .25, 3.9), (.3, .3, 1.3), I['pole']); mb.box((tx, ty, 4.8), (.7, .7, .1), I['gold2']); mb.cyl((tx, ty, 5.0), .3, .3, I['pole'], 12, r2=.05)
    for k in range(6):
        mb.box((-8 + k * 3.2, 6.0, 3.5), (.12, .12, 7.0), I['oldwood'])
    mb.rod((-8, 6.0, 6.5), (8, 6.0, 6.3), .015, I['black'])
    car(mb, I, 2.6, 4.2, 'carblk', 0); mb.box((3.5, 4.2, .9), (.15, .9, .2), I['gold2'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='detroit')
    info.update(tower=(tx, ty, 3.9), car=(2.6, 4.2, .8))


build_georgian = GW.build_georgian

# ------------------------------------------------------------------ roller skates
def chandelier(mb, I, x, y, z, s=1.0):
    mb.rod((x, y, z + 1.2), (x, y, z + .2), .015, I['gold'])
    for r, zz, n in ((.55 * s, z, 10), (.32 * s, z + .28 * s, 7)):
        for k in range(n):
            a = k * math.tau / n; px, py = x + r * math.cos(a), y + r * math.sin(a)
            mb.rod((x, y, zz + .1), (px, py, zz), .012, I['gold'], 6)
            mb.cyl((px, py, zz + .02), .04, .03, I['gold'], 10); mb.cyl((px, py, zz + .1), .018, .14, I['candle'], 8)
            mb.ico((px, py, zz + .2), .02, I['flame'], 1, sq=(1, 1, 1.8)); mb.ico((px, py, zz - .08), .028, I['crystal'], 1, sq=(1, 1, 1.8))
    mb.ico((x, y, z + .05), .14 * s, I['gold'], 2); mb.ico((x, y, z - .2 * s), .07 * s, I['crystal'], 1, sq=(1, 1, 2))


def build_ballroom(sc, M_, info):
    w, d, h = G.ROOMS['ballroom']
    TW.walls(sc, M_, w, d, h, 'checker', 'ballw', 'ballw2', [(-3.0, -1.8, .8, 3.4)], name='ball', sky='sky')
    mb, I = kit('ball', M_, ['pilaster', 'gold', 'mirror', 'mirdark', 'crystal', 'candle', 'flame', 'drape', 'oldwood', 'keys', 'black', 'purple', 'leaf', 'pot', 'white', 'sofa', 'book2', 'mirhi'])
    for x in (-3.6, -1.4, 2.0, 3.7):                                                  # white pilasters with gold capitals
        mb.box((x, d - .1, h / 2), (.3, .12, h), I['pilaster']); mb.box((x, d - .16, h - .3), (.4, .1, .18), I['gold']); mb.box((x, d - .16, .15), (.4, .12, .3), I['pilaster'])
    mb.box((0, d - .12, h - .1), (w, .14, .2), I['pilaster']); mb.box((0, d - .12, .05), (w, .14, .1), I['gold'])
    mb.box((0, d - .14, 1.0), (w, .06, .05), I['gold'])
    for x in range(-3, 4):                                                               # gold wall panels
        if abs(x * 1.1 - 1.3) > 1.2:
            pass
    mx, mw, mh, mz = .6, 2.0, 2.9, 1.75                                                 # THE GIANT MIRROR (back wall)
    mb.box((mx, d - .12, mz), (mw + .3, .06, mh + .3), I['gold'])
    mb.box((mx, d - .14, mz + mh / 2 + .22), (mw * .6, .05, .25), I['gold']); mb.ico((mx, d - .17, mz + mh / 2 + .35), .12, I['gold'], 2)
    if not BROKEN[0]:
        mb.box((mx, d - .16, mz), (mw, .02, mh), I['mirror'])
        for k, (ox, wd) in enumerate(((-.5, .22), (-.15, .1), (.45, .16))):                 # cartoon reflection streaks
            mb.box((mx + ox, d - .175, mz + .2), (wd, .01, mh * .8), I['mirhi'], ry=.5)
    else:
        rr = random.Random(7)
        for i in range(7):
            for j in range(9):
                cx, cz = mx - mw / 2 + (i + .5) * mw / 7, mz - mh / 2 + (j + .5) * mh / 9
                if (cx - mx) ** 2 + (cz - 1.0) ** 2 < .25 and rr.random() < .7:
                    continue                                                             # hole where Earl went through
                mb.box((cx, d - .16 - rr.uniform(0, .03), cz), (mw / 7 * .9, .02, mh / 9 * .9), I['mirror' if rr.random() < .8 else 'mirdark'], rx=rr.uniform(-.15, .15), rz=rr.uniform(-.1, .1), ry=rr.uniform(-.3, .3))
        mb.box((mx, d - .155, mz), (mw, .01, mh), I['mirdark'])
        for k in range(26):                                                              # shards on the floor
            a = rr.uniform(0, math.tau); r = rr.uniform(.1, 1.3)
            mb.box((mx + r * math.cos(a), d - .7 + .5 * math.sin(a), .012), (rr.uniform(.05, .16), rr.uniform(.04, .12), .01), I['mirror'], rz=rr.uniform(0, 3))
    for x in (-3.5, -1.3):                                                               # drapes by the tall window
        mb.box((x, d - .22, 2.2), (.5, .12, 3.6), I['drape'])
    mb.box((-2.4, d - .22, 4.0), (2.4, .14, .3), I['gold'])
    for x in (-1.6, 1.6):
        chandelier(mb, I, x, 2.6, 3.0, 1.0)
    hx, hy = 2.6, 4.3                                                                    # harpsichord + bench
    mb.box((hx, hy, .8), (1.6, .7, .2), I['purple']); mb.box((hx, hy - .2, .92), (1.3, .2, .04), I['keys'])
    for k in range(18):
        mb.box((hx - .6 + k * .072, hy - .22, .945), (.03, .14, .02), I['black'])
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.cyl((hx + sx * .7, hy + sy * .28, .35), .04, .7, I['gold'], 8)
    mb.box((hx + .1, hy + .25, 1.05), (1.2, .04, .5), I['purple'], rx=-.5)
    for x in (-3.3, 3.4):                                                               # gilded chairs + potted palms
        mb.box((x, 3.6, .45), (.5, .5, .08), I['sofa']); mb.box((x, 3.85, .8), (.5, .06, .7), I['gold'])
        for sx in (-1, 1):
            mb.cyl((x + sx * .2, 3.6, .22), .025, .44, I['gold'], 6)
        mb.cyl((x, 4.6, .3), .22, .6, I['pot'], 14); G.crown(mb, (x, 4.6, 1.2), .45, I['leaf'], n=30, seed=int(abs(x) * 10))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='ball')
    info.update(mirror=(mx, d - .2, 1.2), harp=(hx, hy - .3, .95), chand=(1.6, 2.6, 3.0), door=(-3.6, 2.4, 1.0))


def build_rink(sc, M_, info):
    w, d, h = G.ROOMS['rink']
    TW.walls(sc, M_, w, d, h, 'plank', 'brk', 'brk2', [(-3.4, -2.0, 1.4, 3.8), (-.7, .7, 1.4, 3.8), (2.0, 3.4, 1.4, 3.8)], name='rink', sky='sky')
    mb, I = kit('rink', M_, ['rail2', 'iron2', 'gold', 'flagr', 'flagb', 'flagy', 'lamp', 'brass', 'white', 'oldwood', 'black', 'painty', 'paintw', 'leaf', 'glass'])
    for x0, x1 in ((-3.4, -2.0), (-.7, .7), (2.0, 3.4)):                                # arched window heads + white frames
        cx = (x0 + x1) / 2
        for k in range(7):
            a = math.pi * k / 6; mb.box((cx + .7 * math.cos(a), d - .05, 3.8 + .35 * math.sin(a)), (.2, .18, .12), I['white'], ry=-a + math.pi / 2)
        mb.box((cx, d - .03, 2.6), (.05, .06, 2.4), I['white']); mb.box((cx, d - .03, 2.6), (1.4, .06, .05), I['white'])
    for k in range(5):                                                                   # trees outside
        G.crown(mb, (-4 + k * 2, d + 2.2, 2.4), .9, I['leaf'], n=30, seed=k)
    by = d - .9                                                                          # rink barrier
    mb.box((0, by, .55), (w, .08, .06), I['rail2']); mb.box((0, by, .9), (w, .1, .08), I['rail2']); mb.box((0, by, .25), (w, .05, .5), I['rail2'])
    for k in range(13):
        mb.box((-4.2 + k * .7, by, .5), (.08, .1, 1.0), I['rail2'])
    for x in (-4.0, -1.35, 1.35, 4.0):                                                   # cast-iron columns + gas lamps
        mb.cyl((x, d - .5, h / 2), .1, h, I['iron2'], 14); mb.cyl((x, d - .5, .1), .2, .2, I['iron2'], 14); mb.cyl((x, d - .5, h - .1), .18, .2, I['iron2'], 14)
        mb.rod((x, d - .5, 2.6), (x, d - .9, 2.6), .02, I['iron2']); mb.ico((x, d - .95, 2.5), .12, I['lamp'], 2, sq=(1, 1, 1.3)); mb.cyl((x, d - .95, 2.66), .1, .06, I['brass'], 10)
    cols = ['flagr', 'flagb', 'flagy']                                                    # bunting strings
    for row, z in enumerate((3.4, 3.1)):
        for k in range(22):
            x = -4.3 + k * .41; sag = .25 * math.sin(math.pi * ((x + 4.3) / 8.6 * 2 % 1))
            mb.box((x, 2.4 + row * 1.6, z - sag), (.22, .02, .26), I[cols[(k + row) % 3]], ry=.0)
    mb.box((0, d - .08, 4.25), (4.0, .06, .6), I['black'])
    props.text_into(mb, 'ROLLER RINK', I['painty'], (0, d - .14, 4.25), .38, kind='block', max_w=3.7)
    for x in (-3.2, 3.2):                                                               # benches
        mb.box((x, d - 1.4, .42), (1.4, .4, .06), I['oldwood'])
        for sx in (-1, 1):
            mb.box((x + sx * .6, d - 1.4, .2), (.06, .35, .4), I['iron2'])
    mb.box((0, d - .12, 1.1), (w, .05, .05), I['white'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='rink')
    info.update(rail=(0, by, .9), banner=(0, d - .14, 4.25), lamp=(1.35, d - .95, 2.5))
