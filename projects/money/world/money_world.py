"""Procedural sets for 'Who invented money?' (Blender 5). Ground z = 0 near the stage, camera looks from -y toward +y.
Game look: every prop modelled, real 3D leaves, no flat cards.
  cafe    - modern street cafe: storefront, striped awning, espresso machine, menu board, sidewalk tables (1, 10)
  stone   - stone-age village: round huts with cone thatch roofs, grain sacks, clay jars, fire pit, fence, hills (2, 3)
  beach   - tropical shell market: sea, palms, salt blocks, baskets of cowrie shells, canoe, reed stall (4)
  yap     - Yap island: giant stone wheels (rai) along a stone path, tall-roofed meeting house, palms, lagoon (5, 6)
  lydia   - Lydian market (600 BC): columns, temple, coin table with gold coins, scales, lion statue, hills (7)
  china   - Song-dynasty street: curved tile roofs, red lanterns, banners, print shop with paper stacks + blocks (8, 9)"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
for p in ('/home/user/everest_build/world', '/home/user/cig_build/world', '/home/user/ocean_build/world', '/home/user/ball_build/world', HERE):
    sys.path.insert(0, p)
import bpy
from mathutils import Vector
from blender_look import materials as M, scatter as S
import props
import gamelook as G
import ocean_world as OW
import ball_world as BW

HF = OW.HF
palm, tree, fern, pot, basket, kit = BW.palm, BW.tree, BW.fern, BW.pot, BW.basket, BW.kit


def mats():
    M_ = BW.mats()
    M_.update(
        gold=G.solid((236, 186, 60), rough=.22, metal=1.0, name='g_gold'), silver=G.solid((206, 210, 216), rough=.2, metal=1.0, name='g_silver'),
        shell=G.solid((250, 240, 222), rough=.25, coat=.7, name='g_shell'), shell2=G.solid((236, 206, 170), rough=.3, coat=.6, name='g_shell2'),
        salt=G.solid((246, 246, 244), rough=.5, vary=.08, micro=.6, name='g_salt'), sack=G.fabric((196, 164, 112), 'g_sack', 120), grain=G.solid((226, 186, 96), rough=.7, vary=.1, micro=.5, name='g_grain'),
        coralstone=BW.stone((150, 144, 126), 'g_rai', 3.0), lacquer=G.solid((176, 40, 36), rough=.3, coat=.6, name='g_lacquer'), lacq2=G.solid((40, 34, 32), rough=.3, coat=.5, name='g_lacq2'),
        tileroof=G.tiles((70, 78, 84), (58, 64, 70), size=.18, grout=(36, 40, 44), rough=.5, plane='floor', name='g_tileroof'),
        lantern=M.emissive_lamp(color=(255, 110, 70), strength=1.6), paper=G.solid((240, 230, 206), rough=.7, name='g_paper2'), ink=G.solid((30, 28, 30), rough=.6, name='g_ink'),
        marble=G.solid((236, 230, 218), rough=.35, coat=.2, vary=.06, micro=.4, name='g_marble'), marble2=G.solid((214, 204, 186), rough=.4, vary=.08, name='g_marble2'),
        awn1=G.fabric((214, 60, 56), 'g_awn1', 90), awn2=G.fabric((246, 240, 226), 'g_awn2', 90), espresso=G.brushed((200, 204, 210), name='g_espresso', rough=.15),
        cup=G.solid((250, 248, 244), rough=.3, coat=.6, name='g_cup'), coffee=G.solid((92, 56, 34), rough=.2, coat=.5, name='g_coffee'), menu=G.solid((34, 40, 38), rough=.8, name='g_menu'),
        chalk=G.solid((240, 240, 230), rough=.8, name='g_chalk'), fur=G.fabric((150, 110, 70), 'g_fur', 60), clay=G.terracotta((176, 98, 62), 'g_clay'), canoe=G.woodgrain((140, 92, 56), .7, coat=.1, name='g_canoe'),
        hill=grassy(), sea=OW.water(), lion=OW.rockm((206, 184, 140), 'g_lionstone'), banner=G.fabric((236, 196, 70), 'g_banner', 80), banner2=G.fabric((60, 120, 90), 'g_banner2', 80),
    )
    return M_


def grassy(name='g_hill'):
    return BW.grassm((92, 150, 70), (126, 172, 86), name)


def coin(mb, c, r, I, mat='gold', tilt=0.0):
    x, y, z = c; mb.cyl((x, y, z), r, r * .18, I[mat], 18, rot=(tilt, 0, 0)); mb.cyl((x, y, z + r * .1), r * .62, r * .04, I[mat], 14, rot=(tilt, 0, 0))


def cowrie(mb, c, s, I, r):
    x, y, z = c; mb.ico((x, y, z + s * .4), s, I['shell' if r.random() < .7 else 'shell2'], 2, sq=(1.0, .62, .5))
    mb.box((x, y - s * .2, z + s * .55), (s * 1.3, s * .05, s * .06), I['shell2'], rz=r.uniform(-.2, .2))


def sack(mb, c, s, I, open_=False):
    x, y, z = c; mb.ico((x, y, z + .32 * s), .3 * s, I['sack'], 2, sq=(1.0, .9, 1.15))
    if open_:
        mb.cyl((x, y, z + .62 * s), .22 * s, .05 * s, I['sack'], 14); mb.ico((x, y, z + .64 * s), .2 * s, I['grain'], 2, sq=(1, 1, .4))
    else:
        mb.cyl((x, y, z + .66 * s), .07 * s, .14 * s, I['sack'], 10); mb.cyl((x, y, z + .62 * s), .08 * s, .03 * s, I['leather2'], 10)


def hut(mb, c, r, h, I, door_az=-math.pi / 2):
    """round stone-age hut: wattle wall, cone thatch roof with a lip, door opening, poles poking out the top"""
    x, y, z = c; mb.cyl((x, y, z + h / 2), r, h, I['plaster2'], 20)
    for k in range(14):
        a = k * math.tau / 14; mb.cyl((x + r * 1.01 * math.cos(a), y + r * 1.01 * math.sin(a), z + h / 2), .04, h, I['oldwood'], 6)
    mb.cyl((x, y, z + h + r * .55), r * 1.35, r * 1.1, I['thatch'], 20, r2=.05)
    mb.cyl((x, y, z + h + .02), r * 1.36, .08, I['thatch'], 20)
    for k in range(5):
        a = k * 1.3; mb.rod((x, y, z + h + r * 1.0), (x + .25 * math.cos(a), y + .25 * math.sin(a), z + h + r * 1.4), .03, I['oldwood'], 5)
    dx, dy = math.cos(door_az), math.sin(door_az)
    mb.box((x + dx * r, y + dy * r, z + .55), (.55, .12, 1.1), I['black'], rz=door_az + math.pi / 2)


def hills(mb, I, y, n, seed, amp=8, spread=100, mat='hill'):
    r = random.Random(seed)
    for k in range(n):
        x = -spread / 2 + k * spread / (n - 1) + r.uniform(-4, 4); s = r.uniform(10, 20)
        mb.ico((x, y + r.uniform(-6, 6), -s * .35), s, I[mat], 3, sq=(1.4, 1.0, amp / s))


# ------------------------------------------------------------------ 1, 10. modern street cafe
def build_cafe(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('cafe', M_, ['asphalt', 'concrete', 'tile', 'brick', 'wall2', 'wall3', 'paintw', 'black', 'glassc', 'awn1', 'awn2', 'wood2', 'espresso', 'cup', 'coffee', 'menu', 'chalk',
                             'steel', 'iron', 'bark', 'jungle', 'jungle2', 'pot', 'glow', 'painty', 'paintr', 'sky_city', 'brass', 'line', 'cardboard'])
    mb.box((0, 40, -.05), (120, 100, .1), I['asphalt'])
    mb.box((0, 3.6, .07), (40, 7.2, .14), I['concrete'])                                    # wide sidewalk the cast stands on
    mb.box((0, -.05, .07), (40, .25, .16), I['paintw'])                                     # kerb
    fy = 5.0                                                                                # the cafe front
    mb.box((0, fy + 1.5, 2.6), (5.2, 3.0, 5.2), I['brick'])
    mb.box((0, fy - .02, 1.4), (4.4, .06, 2.6), I['wood2'])                                 # shopfront frame
    mb.box((-1.15, fy - .06, 1.65), (1.7, .04, 1.9), I['glassc']); mb.box((1.2, fy - .06, 1.0), (1.6, .04, .9), I['black'])  # window + serving hatch
    mb.box((1.2, fy - .3, .95), (1.9, .55, .08), I['wood2'])                                # counter ledge
    mb.box((1.2, fy - .05, .45), (1.9, .1, .9), I['wood2'])
    ex, ey = .85, fy + .25                                                                  # espresso machine behind the hatch
    mb.box((ex, ey, 1.25), (.6, .4, .5), I['espresso']); mb.box((ex, ey - .21, 1.35), (.5, .02, .12), I['black'])
    for s in (-1, 1):
        mb.cyl((ex + s * .15, ey - .25, 1.08), .04, .1, I['black'], 10); mb.cyl((ex + s * .15, ey - .25, 1.0), .05, .06, I['cup'], 12)
    mb.cyl((ex + .35, ey - .1, 1.58), .05, .25, I['steel'], 10, rot=(0, .4, 0))
    for k in range(4):                                                                      # cups stacked on the ledge
        mb.cyl((1.75, fy - .35, 1.03 + k * .07), .045, .07, I['cup'], 12)
    mb.cyl((1.45, fy - .4, 1.04), .05, .09, I['cup'], 12); mb.cyl((1.45, fy - .4, 1.09), .042, .01, I['coffee'], 12)
    mb.box((.6, fy - .45, 1.03), (.14, .2, .05), I['black']); mb.box((.6, fy - .52, 1.07), (.1, .06, .01), I['glow'])  # card terminal
    for k in range(9):                                                                      # striped awning
        mb.box((-2.1 + k * .52, fy - .6, 2.85), (.52, 1.3, .04), I['awn1' if k % 2 else 'awn2'], rx=-.32)
    for k in range(9):
        mb.box((-2.1 + k * .52, fy - 1.22, 2.58), (.52, .03, .22), I['awn1' if k % 2 else 'awn2'])
    mb.box((0, fy - .08, 3.35), (4.0, .1, .55), I['black']); props.text_into(mb, 'COFFEE', I['painty'], (0, fy - .14, 3.28), .38, kind='block', max_w=3.2)
    mb.box((-2.15, fy - .7, .75), (.6, .05, .9), I['menu'], rx=.2)                          # chalk A-board menu
    for k in range(4):
        mb.box((-2.15, fy - .74, .95 - k * .17), (.4, .02, .03), I['chalk'], rx=.2)
    props.text_into(mb, 'MENU', I['chalk'], (-2.15, fy - .76, 1.12), .09, kind='block', max_w=.45)
    for s in (-1, 1):
        mb.rod((-2.15 + s * .28, fy - .5, 0), (-2.15 + s * .3, fy - .78, 1.2), .02, I['wood2'])
    for tx in (-3.2, 3.3):                                                                  # sidewalk tables + chairs
        mb.cyl((tx, 4.0, .72), .38, .04, I['steel'], 18); mb.cyl((tx, 4.0, .36), .03, .72, I['iron'], 8); mb.cyl((tx, 4.0, .02), .2, .03, I['iron'], 12)
        mb.cyl((tx + .1, 3.95, .78), .045, .08, I['cup'], 12)
        for s in (-1, 1):
            cx = tx + s * .55; mb.box((cx, 4.0, .45), (.4, .4, .04), I['wood2'])
            for a in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
                mb.cyl((cx + a[0] * .17, 4.0 + a[1] * .17, .22), .015, .45, I['iron'], 6)
            mb.box((cx + s * .2, 4.0, .7), (.03, .4, .5), I['wood2'])
    for k, (x, w, h, mat) in enumerate(((-5.4, 5.6, 7.0, 'wall2'), (5.4, 5.6, 6.0, 'wall3'), (-10.6, 4.8, 9.0, 'brick'), (10.5, 5.0, 8.0, 'wall2'))):
        mb.box((x, fy + 1.5, h / 2), (w, 3.0, h), I[mat])
        for fl in range(int(h // 2.2)):
            for j in range(3):
                wx = x - w / 3 + j * w / 3; wz = 1.6 + fl * 2.2
                mb.box((wx, fy - .02, wz), (.8, .05, 1.1), I['glassc']); mb.box((wx, fy - .05, wz - .6), (1.0, .14, .08), I['paintw'])
        mb.box((x, fy - .05, h - .1), (w, .2, .2), I['paintw'])
    mb.box((5.4, fy - .04, 1.1), (1.0, .05, 2.2), I['black'])
    for k, x in enumerate((-4.6, 4.6)):                                                     # potted trees
        mb.cyl((x, 3.0, .4), .4, .6, I['pot'], 16); tree(mb, (x, 3.0, .6), 3.4, I, seed=k + 5, leaf='jungle2' if k else 'jungle', n=70)
    for x in (-6.5, 6.5):                                                                   # street lamps
        mb.cyl((x, .4, 2.2), .06, 4.4, I['iron'], 10); mb.rod((x, .4, 4.3), (x + (.5 if x < 0 else -.5), .4, 4.4), .04, I['iron']); mb.ico((x + (.5 if x < 0 else -.5), .4, 4.3), .14, I['glow'], 2)
    for k in range(16):
        r = random.Random(k + 3); w = r.uniform(5, 10); h = r.uniform(14, 38); mb.box((-70 + k * 9.5, 70 + r.uniform(0, 20), h / 2), (w, 6, h), I['sky_city'])
    for k in range(6):                                                                      # parked bikes / bollards along the kerb
        mb.cyl((-5 + k * 2, .3, .4), .06, .8, I['iron'], 10)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='cafe')
    info.update(hatch=(1.2, fy - .3, 1.1), machine=(ex, ey, 1.3), terminal=(.6, fy - .45, 1.08), sign=(0, fy - .1, 3.3), cup=(1.45, fy - .4, 1.1), menu=(-2.15, fy - .7, 1.0))


# ------------------------------------------------------------------ 2-3. stone-age village (barter)
def build_stone(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('stone', M_, ['hill', 'earth', 'plaster2', 'thatch', 'oldwood', 'black', 'sack', 'grain', 'clay', 'rock', 'stone2', 'bark', 'jungle', 'jungle2', 'fur', 'leather2', 'turf2', 'reed'])
    mb.box((0, 50, -.05), (160, 140, .1), I['hill'])
    mb.box((0, 6, .005), (9, 16, .02), I['earth'])
    hills(mb, I, 60, 9, 3, amp=14, spread=180)
    for k, (x, y, r, h) in enumerate(((-3.6, 6.8, 1.5, 1.6), (3.7, 8.2, 1.6, 1.7), (-1.0, 12.5, 1.4, 1.5), (5.5, 14, 1.3, 1.5), (-6.5, 13, 1.5, 1.6))):
        hut(mb, (x, y, 0), r, h, I, door_az=-math.pi / 2 + (.4 if x < 0 else -.4))
    for k in range(26):                                                                     # wooden fence ring (paddock)
        a = math.pi * .15 + k * math.pi * .7 / 25; x = 7 + 4.5 * math.cos(a); y = 4 + 3.2 * math.sin(a)
        mb.cyl((x, y, .55), .05, 1.1, I['oldwood'], 6)
        if k:
            mb.rod((px, py, .8), (x, y, .8), .03, I['oldwood']); mb.rod((px, py, .4), (x, y, .4), .03, I['oldwood'])
        px, py = x, y
    fx, fy = .3, 5.2                                                                        # fire pit with stones + logs
    for k in range(9):
        a = k * math.tau / 9; mb.ico((fx + .45 * math.cos(a), fy + .45 * math.sin(a), .08), .12, I['stone2'], 1)
    for k in range(4):
        a = k * .8; mb.rod((fx + .3 * math.cos(a), fy + .3 * math.sin(a), .05), (fx - .1 * math.cos(a), fy - .1 * math.sin(a), .3), .05, I['oldwood'])
    mb.ico((fx, fy, .1), .15, I['black'], 1)
    for k, (x, y, s, op) in enumerate(((1.6, 3.2, 1.0, True), (2.05, 3.5, .9, False), (1.25, 3.7, .85, False), (2.2, 3.0, .75, False))):   # grain sacks (Hank's goods)
        sack(mb, (x, y, 0), s, I, op)
    for k, (x, y, s) in enumerate(((-2.0, 3.6, .9), (-2.4, 4.0, .7), (-1.7, 4.2, .65))):    # clay jars
        pot(mb, (x, y, 0), s, I, 'clay')
    mb.box((-1.0, 3.0, .01), (1.2, .8, .02), I['fur'])                                      # fur hide on the ground
    for k in range(3):                                                                      # drying rack with hides
        mb.rod((-4.2 + k * 1.0, 3.5, 0), (-4.2 + k * 1.0, 3.5, 1.6), .04, I['oldwood'])
    mb.rod((-4.3, 3.5, 1.55), (-2.1, 3.5, 1.55), .035, I['oldwood']); mb.box((-3.7, 3.52, 1.15), (.7, .03, .8), I['fur']); mb.box((-2.75, 3.52, 1.2), (.6, .03, .7), I['leather2'])
    for k, (x, y, h) in enumerate(((-9, 9, 7), (9.5, 10, 8), (-12, 18, 9), (12, 20, 9), (0, 24, 10), (-6, 22, 8), (7, 26, 9))):
        tree(mb, (x, y, 0), h, I, seed=k + 21, leaf='jungle' if k % 2 else 'jungle2', n=80)
    r = random.Random(5)
    for k in range(18):
        x = r.choice((-1, 1)) * r.uniform(2.6, 7); y = r.uniform(.5, 9); mb.ico((x, y, .05), r.uniform(.12, .3), I['rock'], 1, sq=(1, 1, .6))
    for k in range(360):                                                                    # grass tufts
        x = r.uniform(-5, 5); y = r.uniform(-1.0, 6.0)
        if abs(x) < 3.3 and 1.0 < y < 5.5:
            continue
        G.leaf(mb, (x, y, 0), r.uniform(0, math.tau), math.radians(r.uniform(60, 85)), r.uniform(.08, .16), .014, I['turf2' if k % 2 else 'jungle2'], droop=.3, curl=.1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='stone')
    info.update(sacks=(1.6, 3.2, .6), hut=(-3.6, 5.3, 1.2), fire=(fx, fy, .2), jars=(-2.0, 3.6, .6), paddock=(7, 6, .8))


# ------------------------------------------------------------------ 4. tropical shell + salt market
def build_beach(sc, M_, info):
    OW.dune_mesh('bsand', M_['sand'], (-60, 60), (-6, 14), 80, lambda x, y: .0 if y < 9 else -(y - 9) * .25)
    mb, I = kit('beach', M_, ['sea', 'sand2', 'palm', 'frond', 'shell', 'shell2', 'salt', 'reed', 'thatch', 'oldwood', 'canoe', 'leather2', 'black', 'rock', 'pot', 'jungle', 'jungle2', 'painty', 'paintr'])
    mb.box((0, 75, -.6), (200, 130, .1), I['sea'])
    for k in range(9):                                                                      # rocky headland far left/right
        mb.ico((-30 - k * 4, 40 + k * 5, -2), 6 + k % 3, I['rock'], 2, sq=(1.2, 1.0, .8))
        mb.ico((34 + k * 3, 50 + k * 6, -2), 5 + k % 4, I['jungle'], 2, sq=(1.3, 1.0, .9))
    sx, sy = -.2, 4.6                                                                       # reed market stall with a thatched roof
    for a in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
        mb.rod((sx + a[0] * 1.5, sy + a[1] * .8, 0), (sx + a[0] * 1.5, sy + a[1] * .8, 2.3 + (.3 if a[1] > 0 else 0)), .06, I['oldwood'])
    mb.box((sx, sy, 2.5), (3.5, 2.1, .12), I['thatch'], rx=-.2); mb.box((sx, sy - 1.05, 2.3), (3.5, .05, .25), I['thatch'])
    mb.box((sx, sy - .3, .8), (3.0, .9, .08), I['reed']); mb.box((sx, sy - .72, .4), (3.0, .05, .8), I['reed'])
    r = random.Random(7)
    for k in range(3):                                                                      # baskets heaped with cowries on the stall
        bx = sx - 1.0 + k * 1.0; basket(mb, (bx, sy - .3, .84), .3, .22, I)
        for j in range(22):
            a = r.uniform(0, math.tau); rr = r.uniform(0, .24); cowrie(mb, (bx + rr * math.cos(a), sy - .3 + rr * math.sin(a), 1.02 + .08 * (1 - rr / .25)), .045, I, r)
    for k in range(6):                                                                      # strings of shells hanging from the roof
        x = sx - 1.3 + k * .52
        for j in range(6):
            cowrie(mb, (x, sy - 1.08, 2.15 - j * .13), .035, I, r)
    for k, (x, y) in enumerate(((2.4, 3.1), (2.9, 3.4), (2.6, 3.7), (2.75, 3.25))):        # salt blocks
        mb.box((x, y, .2 + .4 * (k == 3)), (.55, .35, .4), I['salt'], rz=r.uniform(-.3, .3))
    for k in range(40):                                                                     # loose shells on the sand
        cowrie(mb, (r.uniform(-3, 3), r.uniform(1.5, 8), .0), .035, I, r)
    cx, cy = -3.6, 8.2                                                                      # outrigger canoe drawn up on the beach
    mb.ico((cx, cy, .25), .4, I['canoe'], 3, sq=(6.0, 1.0, .65)); mb.ico((cx, cy, .42), .34, I['black'], 2, sq=(5.6, .8, .2))
    mb.cyl((cx, cy + 1.3, .15), .1, 3.6, I['oldwood'], 8, rot=(0, math.pi / 2, 0))
    for s in (-1, 1):
        mb.rod((cx + s * .9, cy, .5), (cx + s * .9, cy + 1.3, .2), .04, I['oldwood'])
    for k in range(4):
        pot(mb, (-2.3 + k * .3, 3.2 + (k % 2) * .3, 0), .5, I)
    for k, (x, y, h) in enumerate(((-5.2, 5.5, 6.5), (4.6, 6.0, 7.2), (-7.5, 3.5, 7.0), (6.9, 3.2, 6.0), (2.8, 10.5, 5.8), (-1.5, 11.5, 6.6), (9, 8, 7.5), (-10, 8, 8))):
        palm(mb, (x, y, 0), h, I, seed=k + 70, lean=.22)
    for k in range(14):
        fern(mb, (r.choice((-1, 1)) * r.uniform(4.5, 9), r.uniform(.5, 7), 0), r.uniform(.5, .9), I, seed=k + 40)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='beach')
    OW.ripples_scatter(sc, M_, ((-5, 5), (.3, 2.8)), 30, 8)
    info.update(stall=(sx, sy - .3, 1.0), shells=(sx, sy - .3, 1.05), salt=(2.6, 3.3, .45), canoe=(cx, cy, .4), sea=(0, 14, 0))


# ------------------------------------------------------------------ 5-6. Yap: giant stone money
def rai(mb, c, R_, I, rz=0.0, tilt=0.0):
    """stone disc standing on edge, facing the camera: thick wheel, rounded rim, dark hole in the middle"""
    x, y, z = c; th = R_ * .22
    mb.cyl((x, y, z + R_), R_, th, I['coralstone'], 32, rot=(math.pi / 2, 0, rz))
    for s_ in (-1, 1):                                                           # chunky rounded rim on both faces
        dx, dy = -math.sin(rz) * s_ * th * .5, math.cos(rz) * s_ * th * .5
        BW.ring_torus(mb, (x + dx, y + dy, z + R_), R_ * .93, R_ * .07, I, 'coralstone', axis='y', seg=28) if abs(rz) < 9 else None
    mb.cyl((x, y, z + R_), R_ * .2, th * 1.06, I['black'], 16, rot=(math.pi / 2, 0, rz))
    mb.cyl((x, y, z + R_), R_ * .26, th * 1.03, I['stone2'], 16, rot=(math.pi / 2, 0, rz))
    mb.cyl((x, y, z + R_), R_ * .2, th * 1.08, I['black'], 16, rot=(math.pi / 2, 0, rz))


def build_yap(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('yap', M_, ['hill', 'sea', 'sand2', 'coralstone', 'stone2', 'palm', 'frond', 'thatch', 'oldwood', 'black', 'jungle', 'jungle2', 'turf2', 'rock', 'reed', 'bark', 'painty'])
    mb.box((-30, 40, -.05), (80, 110, .1), I['hill'])                                       # land on the left, lagoon on the right
    mb.box((40, 40, -.15), (80, 110, .1), I['sea'])
    mb.box((6.8, 40, -.03), (10.4, 110, .06), I['sand2'])
    for k in range(18):                                                                     # stone-paved path
        y = -1 + k * .9
        mb.box((-.1 + .1 * math.sin(k), y, .03), (1.6, .8, .06), I['stone2'], rz=.05 * math.sin(k * 3))
    for k, (x, y, R_, rz) in enumerate(((-2.4, 4.2, 1.25, .15), (2.2, 5.6, .95, -.2), (-2.6, 8.5, 1.6, .1), (2.4, 10.5, 1.1, -.1), (-1.9, 13, .8, .3), (3.2, 2.6, .6, -.3))):
        rai(mb, (x, y, 0), R_, I, rz=0.0)
        mb.box((x, y + .3, .06), (R_ * 1.2, .5, .12), I['stone2'])
    mx, my = -6.5, 14                                                                       # meeting house (faluw-like), tall saddle roof on a stone platform
    mb.box((mx, my, .4), (6, 4.5, .8), I['stone2'])
    for a in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
        mb.rod((mx + a[0] * 2.3, my + a[1] * 1.6, .8), (mx + a[0] * 2.3, my + a[1] * 1.6, 2.6), .1, I['oldwood'])
    for s in (-1, 1):
        mb.box((mx, my + s * 1.3, 4.3), (6.6, 3.2, .14), I['thatch'], rx=s * .95)
    mb.box((mx, my - 2.25, 3.5), (.12, .12, 3.4), I['oldwood'])
    for k, (x, y, h) in enumerate(((-4.6, 3.0, 7.0), (4.0, 7.8, 8.0), (-5.5, 9.0, 7.5), (6.0, 12.0, 6.8), (-3.0, 18, 8.2), (1.2, 16, 7.0), (-9, 6, 7.8), (8.2, 4.2, 6.4), (-11, 16, 9))):
        palm(mb, (x, y, 0), h, I, seed=k + 90, lean=.2)
    r = random.Random(12)
    for k in range(20):
        fern(mb, (r.choice((-1, 1)) * r.uniform(3.6, 8), r.uniform(.5, 12), 0), r.uniform(.5, 1.0), I, seed=k + 60)
    for k in range(9):
        mb.ico((-14 - k * 3, 30 + k * 4, 0), 4 + k % 3, I['jungle'], 2, sq=(1.3, 1.0, .9))
    sx, sy = 13.4, 8.6                                                                       # scene 6: a big rai lying in the shallows, half drowned
    mb.cyl((sx, sy, -.15), 1.5, .3, I['coralstone'], 28, rot=(.5, 0, .3)); mb.cyl((sx, sy, -.02), .33, .34, I['black'], 12, rot=(.5, 0, .3))
    for k in range(6):
        mb.ico((sx - 2 + k * .9, sy - 2.5 + .3 * k, -.1), .25, I['rock'], 1, sq=(1, 1, .4))
    for k in range(320):
        x = r.uniform(-4.5, 4.0); y = r.uniform(-1.0, 6.0)
        if abs(x) < 1.0:
            continue
        G.leaf(mb, (x, y, 0), r.uniform(0, math.tau), math.radians(r.uniform(60, 85)), r.uniform(.08, .15), .014, I['turf2' if k % 2 else 'jungle2'], droop=.3, curl=.1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='yap')
    info.update(rai=(-2.4, 4.2, 1.3), rai2=(2.2, 5.6, 1.0), big=(-2.6, 8.5, 1.8), sunk=(sx, sy, .1), house=(mx, my, 3))


# ------------------------------------------------------------------ 7. Lydian market, 600 BC
def column(mb, c, h, r, I, mat='marble'):
    x, y, z = c; mb.box((x, y, z + .08), (r * 2.6, r * 2.6, .16), I['marble2']); mb.cyl((x, y, z + .2), r * 1.15, .1, I[mat], 18)
    mb.cyl((x, y, z + h / 2), r, h - .3, I[mat], 18, r2=r * .88)
    for k in range(10):                                                                     # flutes
        a = k * math.tau / 10; mb.cyl((x + r * .98 * math.cos(a), y + r * .98 * math.sin(a), z + h / 2), r * .1, h - .4, I['marble2'], 6)
    mb.cyl((x, y, z + h - .12), r * 1.25, .14, I[mat], 18); mb.box((x, y, z + h + .02), (r * 2.8, r * 2.8, .16), I['marble2'])


def build_lydia(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('lydia', M_, ['hill', 'cobble', 'marble', 'marble2', 'roof', 'gold', 'silver', 'wood2', 'oldwood', 'awn1', 'awn2', 'black', 'pot', 'clay', 'lion', 'jungle', 'jungle2', 'bark',
                              'brass', 'leather2', 'sack', 'grain', 'painty', 'paintr', 'iron'])
    mb.box((0, 50, -.05), (160, 140, .1), I['hill']); mb.box((0, 9, .005), (14, 22, .02), I['cobble'])
    hills(mb, I, 70, 9, 8, amp=18, spread=200)
    ty = 14                                                                                  # temple front: steps, 6 columns, pediment
    for k in range(3):
        mb.box((0, ty + .4 - k * .35, .15 + k * .3), (9 - k * .3, 3.4, .3), I['marble2'])
    for k in range(6):
        column(mb, (-3.5 + k * 1.4, ty - .6, .9), 4.2, .28, I)
    mb.box((0, ty - .6, 5.35), (8.6, 1.0, .5), I['marble']); mb.box((0, ty - .6, 5.65), (8.6, 1.0, .12), I['painty'])
    for s in (-1, 1):
        mb.box((s * 2.2, ty - .6, 6.35), (4.8, .9, .14), I['roof'], ry=s * .38)
    mb.box((0, ty + 1.2, 3.2), (8.6, 3.0, 4.6), I['marble2'])
    for k, (x, y) in enumerate(((-4.6, 6.5), (4.8, 7.2))):                                  # market stalls with striped awnings
        mb.box((x, y, .85), (2.6, 1.0, .08), I['wood2']); mb.box((x, y - .48, .42), (2.6, .05, .85), I['oldwood'])
        for a in (-1, 1):
            mb.rod((x + a * 1.3, y - .5, 0), (x + a * 1.3, y - .5, 2.2), .04, I['oldwood']); mb.rod((x + a * 1.3, y + .5, 0), (x + a * 1.3, y + .5, 2.4), .04, I['oldwood'])
        for j in range(6):
            mb.box((x - 1.1 + j * .44, y, 2.35), (.44, 1.3, .03), I['awn1' if (j + k) % 2 else 'awn2'], rx=-.2)
        for j in range(5):
            pot(mb, (x - 1.0 + j * .5, y, .89), .45, I, 'clay' if j % 2 else 'pot')
    cx, cy = .9, 3.6                                                                         # the coin maker's table: piles of gold coins, scales, anvil, hammer
    mb.box((cx, cy, .82), (1.8, .8, .07), I['wood2'])
    for a in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
        mb.box((cx + a[0] * .8, cy + a[1] * .32, .4), (.07, .07, .8), I['oldwood'])
    r = random.Random(3)
    for k, (dx, dy, n) in enumerate(((-.55, -.1, 9), (-.25, .12, 6), (.1, -.15, 12))):
        for j in range(n):
            coin(mb, (cx + dx + r.uniform(-.01, .01), cy + dy + r.uniform(-.01, .01), .87 + j * .018), .05, I, 'gold')
    for j in range(30):
        coin(mb, (cx + r.uniform(-.75, .3), cy + r.uniform(-.3, .3), .865), .045, I, 'gold' if j % 3 else 'silver')
    sx = cx + .55                                                                             # balance scales
    mb.cyl((sx, cy + .15, 1.1), .02, .5, I['brass'], 8); mb.rod((sx - .25, cy + .15, 1.33), (sx + .25, cy + .15, 1.33), .015, I['brass'])
    for s in (-1, 1):
        mb.rod((sx + s * .25, cy + .15, 1.33), (sx + s * .25, cy + .15, 1.15), .006, I['black']); mb.cyl((sx + s * .25, cy + .15, 1.14), .1, .02, I['brass'], 14)
    mb.box((cx - .6, cy + .25, .95), (.25, .18, .18), I['iron']); mb.rod((cx - .35, cy + .25, .9), (cx - .15, cy + .05, .9), .02, I['oldwood']); mb.box((cx - .38, cy + .27, .91), (.1, .06, .06), I['iron'])
    lx, ly = -2.6, 9.0                                                                        # lion statue on a plinth (the coin's emblem)
    mb.box((lx, ly, .6), (1.6, .9, 1.2), I['marble2']); mb.ico((lx, ly, 1.65), .5, I['lion'], 3, sq=(1.5, .8, .7)); mb.ico((lx + .6, ly, 2.0), .38, I['lion'], 3)
    mb.ico((lx + .62, ly, 2.0), .5, I['lion'], 2, sq=(.6, 1.0, 1.0))
    for s in (-1, 1):
        for f_ in (-1, 1):
            mb.cyl((lx + f_ * .5, ly + s * .25, 1.35), .1, .3, I['lion'], 8)
    mb.rod((lx - .7, ly, 1.7), (lx - 1.0, ly, 2.0), .05, I['lion'])
    for k, (x, y, h) in enumerate(((-8, 10, 6), (8.5, 11, 7), (-11, 18, 8), (11, 19, 8), (-6.5, 3, 5.5), (6.8, 2.5, 5.0))):
        tree(mb, (x, y, 0), h, I, seed=k + 101, leaf='jungle2' if k % 2 else 'jungle', n=70)
    for k in range(5):
        sack(mb, (3.2 + .4 * (k % 2), 4.4 + .3 * (k // 2), 0), .8, I, k == 0)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='lydia')
    info.update(table=(cx, cy, .9), coins=(cx - .55, cy - .1, 1.0), scales=(sx, cy + .15, 1.3), lion=(lx, ly, 1.8), temple=(0, ty - .6, 3))


# ------------------------------------------------------------------ 8-9. Song-dynasty street, ~1000 AD
def cn_house(mb, I, x, y, w, h, face='y', seed=0):
    """two-storey wooden shop: red lacquer posts, white plaster panels, upturned grey tile roofs on both floors"""
    r = random.Random(seed)
    def B(u, n, z, su, sn, sz, mat, rx=0.0):
        if face == 'y':
            mb.box((x + u, y - n, z), (su, sn, sz), mat, rx=rx)
        else:
            sgn = 1 if face == 'x+' else -1; mb.box((x + sgn * n, y + u * sgn, z), (sn, su, sz), mat, ry=sgn * rx)
    d = 3.0; B(0, 0, h / 2, w, d, h, I['plaster'])
    f = d / 2 + .03
    for k in range(int(w / .9) + 1):
        B(-w / 2 + k * w / int(w / .9), f, h / 2, .14, .08, h, I['lacquer'])
    for zz in (.08, h * .48, h - .1):
        B(0, f, zz, w + .05, .09, .14, I['lacq2'])
    for s_, zz, k_ in ((1, h * .5, .9), (1, h + .05, 1.0)):                                # roofs: sloped tile plane + upturned eave strip
        B(0, f - .5, zz + .45, w + .8, 1.6 * k_, .1, I['tileroof'], rx=-.5)
        B(0, f + .28, zz + .1, w + 1.0, .12, .1, I['tileroof'], rx=.25)
        for s in (-1, 1):
            B(s * (w / 2 + .45), f + .25, zz + .22, .14, .14, .25, I['tileroof'], rx=.0)
    B(0, -.3, h + .9, w + .4, 2.0, .12, I['tileroof'], rx=.0)
    nw = max(1, int(w / 1.6))
    for k in range(nw):
        uu = -w / 2 + (k + .5) * w / nw
        B(uu, f + .02, h * .73, .8, .04, .7, I['lacq2']); B(uu, f + .03, h * .73, .7, .03, .6, I['paper'])
        for j in range(3):
            B(uu - .2 + j * .2, f + .05, h * .73, .03, .02, .6, I['lacq2'])
    B(-w * .2, f + .02, .95, 1.2, .05, 1.8, I['lacq2'])


def lantern(mb, c, I, s=1.0):
    x, y, z = c; mb.rod((x, y, z + .35 * s), (x, y, z + .6 * s), .01, I['black'], 4)
    mb.ico((x, y, z), .22 * s, I['lantern'], 2, sq=(1, 1, 1.2)); mb.cyl((x, y, z + .25 * s), .1 * s, .05 * s, I['lacq2'], 10); mb.cyl((x, y, z - .25 * s), .1 * s, .05 * s, I['lacq2'], 10)
    mb.cyl((x, y, z - .38 * s), .015, .2 * s, I['painty'], 4)


def build_china(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('china', M_, ['cobble', 'stone2', 'plaster', 'lacquer', 'lacq2', 'tileroof', 'paper', 'ink', 'lantern', 'painty', 'banner', 'banner2', 'black', 'wood2', 'oldwood', 'jungle', 'jungle2', 'bark',
                              'pot', 'reed', 'sack', 'grain', 'hill', 'gold', 'leather2'])
    mb.box((0, 40, -.05), (120, 110, .1), I['stone2']); mb.box((0, 10, .005), (6, 26, .02), I['cobble'])
    hills(mb, I, 80, 9, 4, amp=26, spread=220)
    for k, (x, y, w, h) in enumerate(((-4.4, 5.5, 3.4, 4.2), (-4.6, 9.4, 3.2, 4.6), (-4.4, 13.4, 3.4, 4.2), (4.4, 7.0, 3.4, 4.4), (4.5, 11.0, 3.2, 4.0), (4.4, 15.0, 3.4, 4.8))):
        cn_house(mb, I, x, y, w, h, face='x+' if x < 0 else 'x-', seed=k)
    px, py = .2, 5.6                                                                         # the print shop at the end: open front, printing table, paper stacks
    mb.box((px, py + 1.2, 2.3), (4.6, 2.4, 4.6), I['plaster'])
    for s in (-1, 1):
        mb.box((px + s * 2.25, py - .05, 2.3), (.2, .2, 4.6), I['lacquer'])
    mb.box((px, py - .05, 3.1), (4.6, .2, .2), I['lacq2'])
    mb.box((px, py - .6, 4.0), (5.4, 1.6, .1), I['tileroof'], rx=-.45); mb.box((px, py - 1.3, 3.6), (5.8, .12, .1), I['tileroof'], rx=.3)
    mb.box((px, py - .1, 3.55), (2.6, .08, .55), I['lacq2'])
    for s_ in (-1, 1):                                                                       # lattice windows + posts on the shop front
        wx = px + s_ * 1.35; mb.box((wx, py - .02, 1.9), (1.1, .05, 1.2), I['lacq2']); mb.box((wx, py - .04, 1.9), (1.0, .04, 1.1), I['paper'])
        for j in range(5):
            mb.box((wx - .4 + j * .2, py - .07, 1.9), (.035, .03, 1.1), I['lacq2']); mb.box((wx, py - .07, 1.45 + j * .22), (1.0, .03, .035), I['lacq2'])
        mb.box((px + s_ * .7, py - .05, 1.5), (.16, .12, 3.0), I['lacquer'])
    mb.box((px, py - .03, .5), (4.4, .06, 1.0), I['wood2'])
    for k in range(4):
        mb.box((px - .9 + k * .6, py - .15, 3.55), (.4, .02, .4), I['gold'])
    tx, ty = px - .3, py - .8                                                                # printing table out front
    mb.box((tx, ty, .82), (2.2, .9, .07), I['wood2'])
    for a in ((-1, -1), (-1, 1), (1, -1), (1, 1)):
        mb.box((tx + a[0] * 1.0, ty + a[1] * .38, .4), (.07, .07, .8), I['oldwood'])
    mb.box((tx - .6, ty, .9), (.5, .35, .1), I['wood2']); mb.box((tx - .6, ty, .96), (.46, .31, .02), I['ink'])     # carved block, inked
    mb.box((tx + .1, ty + .1, .88), (.4, .6, .06), I['paper'])
    for k in range(7):                                                                       # stacks of printed notes
        mb.box((tx + .7, ty - .1, .88 + k * .018), (.32, .5, .015), I['paper' if k % 3 else 'banner'], rz=.04 * math.sin(k * 2))
    mb.cyl((tx - .1, ty + .3, .9), .07, .1, I['pot'], 10); mb.cyl((tx - .1, ty + .3, .95), .06, .01, I['ink'], 10)
    for k in range(5):                                                                       # notes drying on a line
        mb.box((px - 1.6 + k * .8, py - .3, 2.6), (.3, .02, .5), I['paper']); mb.box((px - 1.6 + k * .8, py - .31, 2.6), (.2, .01, .3), I['banner2'])
    mb.rod((px - 2.2, py - .3, 2.85), (px + 2.2, py - .3, 2.85), .01, I['black'], 4)
    for k in range(7):                                                                       # lantern strings across the street
        y = 4.0 + k * 1.8
        mb.rod((-2.9, y, 3.6), (2.9, y, 3.6), .01, I['black'], 4)
        for j in range(3):
            lantern(mb, (-1.4 + j * 1.4, y, 3.2 - .15 * (j == 1)), I, .9)
    for k, (x, y, mat) in enumerate(((-2.65, 7.4, 'banner'), (2.65, 9.0, 'banner2'), (-2.65, 11.5, 'banner2'), (2.65, 13.0, 'banner'))):   # vertical shop banners
        mb.rod((x, y, 3.3), (x, y, 1.0), .02, I['oldwood'], 4); mb.box((x, y, 2.1), (.04, .5, 2.0), I[mat])
        for j in range(3):
            mb.box((x + (.03 if x < 0 else -.03), y, 2.6 - j * .5), (.02, .25, .25), I['ink'])
    for k, (x, y) in enumerate(((-2.2, 3.4), (2.4, 4.2), (2.0, 3.6))):
        pot(mb, (x, y, 0), .7, I); sack(mb, (x + .4, y + .2, 0), .6, I, k == 1)
    for k, (x, y, h) in enumerate(((-9, 20, 9), (9, 22, 8), (0, 28, 10), (-6, 26, 8), (6, 30, 9))):
        tree(mb, (x, y, 0), h, I, seed=k + 140, leaf='jungle', n=70)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='china')
    info.update(table=(tx, ty, .9), block=(tx - .6, ty, .96), notes=(tx + .7, ty - .1, 1.0), shop=(px, py, 2.0), lanterns=(0, 4.0, 3.2))
