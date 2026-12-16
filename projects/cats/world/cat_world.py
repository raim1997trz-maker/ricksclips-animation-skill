"""Procedural sets for 'Why do cats have whiskers?' (Blender 5). Ground z = 0 near the stage, camera looks from -y toward +y.
  living - modern living room + cat tree, bowls, cat bed, yarn, bookcase (1, 2, 3 night, 10)
  stone  - stone-age farm village with grain sacks + clay grain jars (4, 5, 6)   [money_world]
  egypt  - Egyptian house court with a Bastet cat statue on a plinth, offering table, obelisk, pyramids (7, 8)
  ship   - 1700s sailing ship deck: planks, mast + sail, rigging, barrels, crates, rope coils, cannon, open sea (9)"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
for p in ('/home/user/everest_build/world', '/home/user/cig_build/world', '/home/user/ocean_build/world', '/home/user/ball_build/world', '/home/user/thoughts_build/world', '/home/user/money_build/world', HERE):
    sys.path.insert(0, p)
import bpy
from blender_look import materials as M, scatter as S
import gamelook as G
import ocean_world as OW
import ball_world as BW
import money_world as MW
import thoughts_world as TW

HF = OW.HF
palm, tree, fern, pot, basket, kit = BW.palm, BW.tree, BW.fern, BW.pot, BW.basket, BW.kit


def mats():
    M_ = TW.mats()
    for k, v in MW.mats().items():
        M_.setdefault(k, v)
    M_.update(
        sisal=G.fabric((206, 178, 126), 'g_sisal', 140), carpet=G.fabric((226, 214, 196), 'g_catcarpet', 160), catbed=G.fabric((120, 90, 160), 'g_catbed', 120),
        yarn=G.fabric((226, 70, 80), 'g_yarn', 200), bowl=G.solid((60, 150, 210), rough=.25, coat=.7, name='g_bowl'), kibble=G.solid((150, 96, 52), rough=.6, vary=.2, micro=.6, name='g_kibble'),
        book1=G.solid((180, 60, 50), rough=.6, name='g_book1'), book2=G.solid((50, 100, 160), rough=.6, name='g_book2'), book3=G.solid((220, 180, 70), rough=.6, name='g_book3'),
        basalt=G.solid((30, 30, 34), rough=.25, coat=.6, vary=.05, micro=.2, name='g_basalt'), deck=G.woodgrain((150, 104, 64), .8, coat=.05, name='g_deck', scale=3.0),
        hull=G.woodgrain((96, 62, 40), .8, coat=.1, name='g_hull', scale=2.0), sail=G.fabric((236, 226, 200), 'g_sail', 60), rope=G.fabric((176, 140, 90), 'g_rope', 300),
        brass=G.brushed((200, 160, 70), name='g_brass', rough=.25), fish=G.solid((150, 170, 190), rough=.3, coat=.6, name='g_fish'), flag=G.fabric((30, 30, 34), 'g_flag', 60),
    )
    return M_


# ------------------------------------------------------------------ living room (TW) + cat furniture
def build_living(sc, M_, info):
    TW.build_living(sc, M_, info)
    mb, I = kit('catstuff', M_, ['sisal', 'carpet', 'catbed', 'yarn', 'bowl', 'kibble', 'wood2', 'book1', 'book2', 'book3', 'white', 'leaf', 'pot', 'black', 'cardboard'])
    cx, cy = -2.55, 3.4                                                                  # cat tree: posts wrapped in sisal, carpeted platforms, a cubby
    mb.box((cx, cy, .04), (.8, .8, .08), I['carpet'])
    for dx, h in ((-.2, 1.1), (.22, 1.7)):
        mb.cyl((cx + dx, cy, h / 2), .07, h, I['sisal'], 14)
        for k in range(int(h / .06)):
            mb.cyl((cx + dx, cy, .03 + k * .06), .075, .02, I['sisal'], 14)
    mb.box((cx - .15, cy, 1.12), (.6, .55, .05), I['carpet']); mb.box((cx + .2, cy, 1.72), (.55, .55, .05), I['carpet'])
    mb.box((cx + .1, cy, .55), (.5, .5, .4), I['carpet']); mb.box((cx + .1, cy - .26, .55), (.24, .02, .24), I['black'])
    mb.rod((cx - .35, cy - .1, 1.1), (cx - .35, cy - .1, .85), .006, I['white']); mb.ico((cx - .35, cy - .1, .82), .035, I['yarn'], 1)
    bx, by = 1.5, 3.3                                                                    # food + water bowls on a mat
    mb.box((bx, by, .006), (.6, .35, .012), I['catbed'])
    for dx, f in ((-.14, 'kibble'), (.14, 'white')):
        mb.cyl((bx + dx, by, .035), .09, .06, I['bowl'], 18, r2=.11); mb.cyl((bx + dx, by, .062), .075, .01, I[f], 16)
    mb.cyl((.9, 4.25, .07), .32, .14, I['catbed'], 22); mb.cyl((.9, 4.25, .1), .24, .08, I['carpet'], 20)   # round cat bed
    for k, (x, y) in enumerate(((.2, 1.2), (-1.6, 1.9))):                               # yarn balls
        mb.ico((x, y, .07), .07, I['yarn'] if k == 0 else I['book2'], 2)
    kx = 3.2                                                                             # bookcase on the right wall
    mb.box((kx, 4.3, 1.0), (.5, .9, 2.0), I['wood2'])
    for s in range(5):
        z = .1 + s * .45; mb.box((kx - .02, 4.3, z), (.46, .86, .03), I['wood2'])
        for j in range(9 if s < 4 else 0):
            mb.box((kx - .1, 3.95 + j * .085, z + .14), (.22, .06, .24 + .04 * (j % 3)), I[('book1', 'book2', 'book3', 'white')[(j + s) % 4]])
    mb.box((-1.2, 1.0, .15), (.08, .4, .3), I['cardboard'], rz=.3)                       # scratched cardboard scratcher
    S.place(sc, mb.mesh(), (0, 0, 0), kind='catstuff')
    info.update(cattree=(cx, cy, 1.2), bowls=(bx, by, .05), catbed=(.9, 4.25, .15), yarn=(.2, 1.2, .07), books=(kx, 4.3, 1.2))


build_stone = MW.build_stone


# ------------------------------------------------------------------ Egypt: court with Bastet statue
def bastet(mb, c, s, I, mat='basalt'):
    """seated cat statue: haunches, chest, head with tall ears, gold collar + earring, tail curled at the base"""
    x, y, z = c
    mb.ico((x, y + .05 * s, z + .28 * s), .3 * s, I[mat], 2, sq=(.8, 1.0, 1.0))
    mb.cyl((x, y - .08 * s, z + .62 * s), .16 * s, .7 * s, I[mat], 16, r2=.12 * s)
    mb.ico((x, y - .12 * s, z + 1.05 * s), .17 * s, I[mat], 2, sq=(1.0, 1.05, 1.0))
    mb.ico((x, y - .27 * s, z + 1.0 * s), .07 * s, I[mat], 1, sq=(.9, 1.2, .7))
    for sx in (-1, 1):
        mb.cyl((x + sx * .09 * s, y - .1 * s, z + 1.25 * s), .06 * s, .18 * s, I[mat], 4, r2=.005)
        mb.cyl((x + sx * .07 * s, y - .24 * s, z + .3 * s), .055 * s, .6 * s, I[mat], 10)
    mb.cyl((x, y - .08 * s, z + .88 * s), .165 * s, .05 * s, I['painty'], 18)
    mb.cyl((x + .12 * s, y - .12 * s, z + 1.02 * s), .025 * s, .01 * s, I['painty'], 10, rot=(0, math.pi / 2, 0))
    mb.rod((x + .2 * s, y + .2 * s, z + .05 * s), (x + .05 * s, y - .32 * s, z + .05 * s), .045 * s, I[mat])


def build_egypt(sc, M_, info):
    OW.dune_mesh('egsand', M_['sand'], (-60, 60), (-6, 120), 150, OW.dunes_h(7.0, 4, .7))
    mb, I = kit('egypt', M_, ['mudbrick', 'limestone', 'plaster2', 'oldwood', 'reed', 'leather2', 'pot', 'palm', 'frond', 'black', 'straw', 'rock', 'sand2', 'water', 'paintb', 'paintr', 'painty', 'basalt', 'fish', 'catbed'])
    for px, py, s in ((-34, 110, 26), (6, 130, 36), (38, 105, 18)):
        mb.cyl((px, py, s * .45), s * .82, s * .9, I['limestone'], 4, r2=.01, rot=(0, 0, math.pi / 4))
        mb.cyl((px, py, s * .86), s * .07, s * .1, I['painty'], 4, r2=.005, rot=(0, 0, math.pi / 4))
    hx, hy = -2.6, 5.2                                                                   # mud-brick house, door, window, beams, awning, frieze
    mb.box((hx, hy + .6, 1.2), (2.6, 2.2, 2.4), I['mudbrick']); mb.box((hx, hy - .52, 1.2), (2.66, .06, 2.46), I['plaster2'])
    mb.box((hx + .45, hy - .56, .85), (.7, .05, 1.7), I['black']); mb.box((hx - .7, hy - .56, 1.5), (.5, .05, .45), I['black'])
    for k in range(7):
        mb.cyl((hx - 1.2 + k * .4, hy - .6, 2.38), .055, .4, I['oldwood'], 8, rot=(math.pi / 2, 0, 0))
    mb.box((hx + .45, hy - .9, 1.95), (1.5, .8, .04), I['reed'], rx=-.18)
    for s_ in (-1, 1):
        mb.rod((hx + .45 + s_ * .7, hy - 1.25, 0), (hx + .45 + s_ * .7, hy - 1.25, 1.88), .04, I['oldwood'])
    for k, (dx, col) in enumerate(((-1.0, 'paintb'), (-.7, 'paintr'), (-.4, 'painty'), (-.1, 'paintb'))):
        mb.box((hx + dx, hy - .56, 2.15), (.22, .03, .12), I[col])
    tx, ty = 1.2, 4.6                                                                    # temple pylon gate with painted bands behind the statue
    for s_ in (-1, 1):
        mb.cyl((tx + s_ * 1.6, ty + 1.2, 1.9), 1.1, 3.8, I['limestone'], 4, r2=.85, rot=(0, 0, math.pi / 4))
        for b, col in enumerate(('paintb', 'painty', 'paintr')):
            mb.box((tx + s_ * 1.6, ty + .4, 2.6 + b * .3), (1.2, .04, .14), I[col])
    mb.box((tx, ty + 1.3, 3.3), (1.6, 1.2, .5), I['limestone']); mb.box((tx, ty + .66, 3.3), (1.4, .05, .2), I['painty'])
    mb.box((tx, ty + 1.32, 1.4), (1.3, .1, 2.8), I['black'])
    px, py = 1.0, 3.9                                                                    # Bastet on a plinth with hieroglyph bands
    mb.box((px, py, .45), (.9, .9, .9), I['limestone']); mb.box((px, py - .46, .5), (.7, .03, .5), I['plaster2'])
    for r_ in range(4):
        for k in range(5):
            mb.box((px - .25 + k * .125, py - .48, .32 + r_ * .12), (.06, .02, .07), I[('paintb', 'paintr', 'black', 'painty')[(k + r_) % 4]])
    bastet(mb, (px, py, .9), 1.05, I)
    ox, oy = 2.4, 3.3                                                                    # offering table: fish, bread, jars, cushion
    mb.box((ox, oy, .42), (.9, .5, .06), I['oldwood'])
    for a in (-1, 1):
        for b in (-1, 1):
            mb.box((ox + a * .38, oy + b * .18, .2), (.06, .06, .4), I['oldwood'])
    for k in range(2):
        mb.ico((ox - .2 + k * .3, oy, .5), .08, I['fish'], 1, sq=(2.2, .7, .5))
    mb.cyl((ox + .3, oy + .1, .55), .07, .2, I['pot'], 12, r2=.04)
    mb.box((-.3, 3.3, .06), (.7, .5, .12), I['catbed'])                                  # cushion for the sacred cat
    for k, (x, y, h) in enumerate(((-4.6, 6.5, 6.0), (4.4, 7.2, 6.8), (5.6, 10.5, 5.5), (-6.2, 11.0, 7.2), (1.4, 14.0, 6.4))):
        palm(mb, (x, y, HF[0](x, y)), h, I, seed=k + 3)
    mb.cyl((4.4, 5.6, 2.3), .3, 4.6, I['limestone'], 4, r2=.18, rot=(0, 0, math.pi / 4))   # obelisk
    mb.cyl((4.4, 5.6, 4.75), .18, .3, I['painty'], 4, r2=.01, rot=(0, 0, math.pi / 4))
    for k, (x, y, s) in enumerate(((-1.2, 4.0, 1.0), (-.8, 4.3, .8), (3.1, 3.9, 1.1), (3.4, 4.4, .75))):
        pot(mb, (x, y, 0), s, I)
    mb.box((.2, 2.9, .01), (2.2, 1.2, .02), I['reed'])
    for k in range(11):
        mb.box((-.8 + k * .2, 2.9, .025), (.03, 1.2, .01), I['leather2'])
    mb.box((7.5, 16, .02), (14, 4, .04), I['water'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='egypt')
    OW.desert_flora(sc, M_, 14, ((-18, 18), (8, 30)), [(0, 9, 5, 3)], 31)
    OW.ripples_scatter(sc, M_, ((-5, 5), (.3, 2.6)), 30, 6)
    info.update(statue=(px, py - .1, 1.9), plinth=(px, py - .45, .9), offer=(ox, oy, .5), cushion=(-.3, 3.3, .12), house=(hx, hy - .5, 1.4), gate=(tx, ty + 1.2, 2.5))


# ------------------------------------------------------------------ 1700s ship deck
def build_ship(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    sea = S.MB('sea', [M_['sea']]); sea.box((0, 60, -1.6), (400, 300, .1), 0); S.place(sc, sea.mesh(), (0, 0, 0), kind='sea')
    mb, I = kit('ship', M_, ['deck', 'hull', 'sail', 'rope', 'oldwood', 'iron', 'brass', 'black', 'sack', 'leather2', 'flag', 'hill', 'rock', 'white', 'red'])
    W_ = 3.0
    def half(y):                                                                         # deck half-width tapering to the bow
        return W_ if y < 8 else W_ * max(.05, 1 - (y - 8) / 6.5) ** .7
    for k in range(int(2 * W_ / .16)):                                                   # planks with caulk lines
        x = -W_ + .08 + k * .16
        ys = [y for y in [v * .5 for v in range(-6, 29)] if abs(x) < half(y)]
        if ys:
            mb.box((x, (ys[0] + ys[-1]) / 2, -.03), (.15, ys[-1] - ys[0] + .5, .06), I['deck'])
    mb.box((0, 5, -.9), (2 * W_ + .3, 18, 1.6), I['hull'])
    for sd in (-1, 1):                                                                   # bulwarks + rail + posts along both sides
        pts = [(sd * half(y), y) for y in [v * .5 for v in range(-6, 29)]]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            mb.rod((x0, y0, .9), (x1, y1, .9), .06, I['oldwood'])
            mb.box(((x0 + x1) / 2, (y0 + y1) / 2, .4), (.1, math.hypot(x1 - x0, y1 - y0) + .02, .8), I['hull'], rz=math.atan2(x1 - x0, y1 - y0) * -1)
        for x, y in pts[::2]:
            mb.cyl((x, y, .45), .05, .9, I['oldwood'], 8)
    mx, my = 0, 6.0                                                                      # main mast, yards, sails, rigging
    mb.cyl((mx, my, 7), .22, 14, I['oldwood'], 16, r2=.14)
    for z, wd in ((4.0, 7.0), (8.0, 5.6), (11.5, 4.0)):
        mb.cyl((mx, my - .25, z), .09, wd, I['oldwood'], 10, rot=(0, math.pi / 2, 0))
    for (z0, z1, w0, w1) in ((4.0, 7.8, 6.6, 5.2), (8.0, 11.3, 5.2, 3.8)):
        n = 36
        for k in range(n):                                                               # billowing sail: thin overlapping bowed strips + seams
            u = k / (n - 1); z = z0 + (z1 - z0) * u; w = w0 + (w1 - w0) * u; b = .55 * math.sin(math.pi * u)
            for j in range(-3, 4):
                bx = .25 * math.cos(j / 3.5 * math.pi / 2)
                mb.box((mx + j * w / 7, my - .35 - b - bx, z), (w / 7 + .02, .04, (z1 - z0) / (n - 1) * 1.3), I['sail'])
        for j in (-2, 0, 2):
            mb.rod((mx + j * (w0 / 7), my - .42, z0), (mx + j * (w1 / 7), my - .42, z1), .012, I['rope'])
    mb.box((mx, my - .5, 6.0), (.9, .04, .9), I['black'])                                 # patch on the sail
    for sd in (-1, 1):
        for k in range(6):
            mb.rod((sd * (W_ - .1), my - 1.2 + k * .5, .9), (sd * .3, my, 11.5 - k * .4), .018, I['rope'])
        for k in range(5):
            z = 2 + k * 1.8; mb.rod((sd * (W_ - .1 - k * .35), my - 1.2, z), (sd * (W_ - .1 - k * .35), my + 1.3, z), .012, I['rope'])
    mb.rod((mx, my, 13), (0, 15.5, .9), .02, I['rope']); mb.rod((mx, my, 13), (0, -3, 3.5), .02, I['rope'])
    mb.box((mx, my, 14.4), (.03, .9, .55), I['flag'])
    mb.cyl((0, 14.6, 1.2), .1, 4.5, I['oldwood'], 10, rot=(-1.1, 0, 0))                   # bowsprit
    r = random.Random(7)
    for k, (x, y) in enumerate(((-2.2, 3.0), (-2.55, 3.6), (-2.0, 3.7), (2.3, 4.4), (2.5, 5.0))):   # barrels with iron hoops
        h = .75; mb.cyl((x, y, h / 2), .28, h, I['oldwood'], 18); mb.cyl((x, y, h / 2), .3, h * .6, I['oldwood'], 18, r2=.3)
        for z in (.1, .37, .64):
            mb.cyl((x, y, z), .305, .03, I['iron'], 18)
    mb.cyl((-2.2, 3.4, .96), .28, .75, I['oldwood'], 18, rot=(math.pi / 2, 0, .5))
    for k, (x, y, s) in enumerate(((2.3, 2.9, .6), (2.0, 3.4, .45), (2.45, 3.4, .5))):    # crates
        mb.box((x, y, s / 2 + (.6 if k == 1 else 0)), (s, s, s), I['oldwood'], rz=r.uniform(-.2, .2))
        mb.box((x, y - s / 2 - .005, s / 2 + (.6 if k == 1 else 0)), (s * .9, .01, .06), I['hull'], rz=.7)
    for x, y in ((-1.3, 2.2), (1.4, 6.8)):                                                # coiled rope
        for k in range(4):
            mb.cyl((x, y, .03 + k * .04), .32 - k * .05, .04, I['rope'], 22)
    for sd in (-1, 1):                                                                   # cannons poking through the bulwark
        for y in (1.5, 4.5, 7.5):
            mb.cyl((sd * (W_ - .55), y, .5), .14, 1.2, I['iron'], 14, r2=.1, rot=(0, math.pi / 2, 0))
            mb.box((sd * (W_ - .75), y, .2), (.6, .5, .3), I['oldwood'])
            for dy in (-.22, .22):
                mb.cyl((sd * (W_ - .75), y + dy, .12), .12, .06, I['oldwood'], 12, rot=(math.pi / 2, 0, 0))
    mb.box((0, 9.4, .6), (2.0, 1.2, 1.2), I['hull']); mb.box((0, 9.4, 1.22), (2.1, 1.3, .06), I['deck'])   # hatch house + grating
    for k in range(6):
        mb.box((-.8 + k * .32, 9.4, 1.27), (.04, 1.1, .04), I['black'])
    mb.box((-.4, 5.0, .3), (1.6, 1.0, .1), I['black']); mb.box((-.4, 5.0, .37), (1.5, .9, .04), I['oldwood'])  # cargo hatch grating
    for k in range(5):
        mb.box((-1.0 + k * .3, 5.0, .4), (.05, .9, .03), I['oldwood'])
    mb.box((-1.9, 1.6, .2), (.5, .4, .4), I['sack']); mb.ico((-1.5, 1.8, .22), .22, I['sack'], 1, sq=(1, 1, .9))
    hs = S.MB('hills_far', [M_['hill'], M_['rock']])
    for k, (x, y, s) in enumerate(((-60, 120, 18), (-30, 140, 26), (40, 130, 22), (70, 110, 14))):    # distant islands
        hs.ico((x, y, -4), s, 0, 2, sq=(1.6, 1, .35))
    S.place(sc, hs.mesh(), (0, 0, 0), kind='islands')
    S.place(sc, mb.mesh(), (0, 0, 0), kind='ship')
    info.update(barrels=(-2.2, 3.0, .8), crates=(2.3, 2.9, .6), mast=(mx, my, 2.0), hatch=(-.4, 5.0, .4), rope=(-1.3, 2.2, .1), bow=(0, 13, 1))
