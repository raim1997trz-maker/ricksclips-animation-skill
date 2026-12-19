"""Procedural sets for 'Mike the headless chicken' (Fruita, Colorado, 1945; Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  farm    - farmyard: red barn, white farmhouse with porch, rail fence, the chopping block + axe, hay bales, coop, windmill, cottonwoods,
            red sandstone cliffs (Colorado National Monument) on the horizon   (1, 2, 4, 8)
  kitchen - 1940s farm kitchen: checker lino, enamel stove, icebox, sink under a curtained window, table with oilcloth, a straw crate (Mike's bed),
            radio, calendar   (3, 7)
  lab     - university lab: tiled walls, benches with glassware, chalkboard, microscope, specimen jars, exam table with a towel   (5)
  fair    - small-town main street: brick storefronts with awnings, a striped sideshow tent with a banner + ticket booth, bunting.
            FEST[0] = True turns it into the modern festival (big banner, balloons, booths)   (6, 9)"""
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
FIRE = [0]
FEST = [False]
G.ROOMS['kitchen45'] = (6.6, 5.0, 3.0); G.WIN['kitchen45'] = (1.6, 1.8, 1.2, 1.1)
G.ROOMS['lab45'] = (7.0, 5.4, 3.2); G.WIN['lab45'] = (-1.8, 1.9, 1.3, 1.2)
beams = DW.beams


def mats():
    M_ = DW.mats()
    M_.update(
        dirt=G.solid((150, 120, 86), rough=.95, vary=.14, micro=.6, name='m_dirt'), grassY=G.solid((128, 150, 76), rough=.95, vary=.15, micro=.6, name='m_grass'),
        barnR=G.planks((168, 46, 38), (150, 40, 34), (182, 58, 46), width=.18, length=6, rough=.7, plane='wall', name='m_barn'), trimW=G.solid((236, 232, 220), rough=.6, name='m_trim'),
        clapW=G.planks((236, 232, 218), (224, 220, 206), width=.16, length=8, rough=.7, plane='wall', name='m_clap'), roofG=G.solid((96, 100, 104), rough=.5, metal=.4, vary=.1, name='m_roofG'),
        shingle=G.solid((110, 70, 54), rough=.85, vary=.12, name='m_shingle'), rail=G.woodgrain((150, 120, 90), .7, coat=.05, name='m_rail', scale=2.0), stump=G.woodgrain((130, 92, 60), .7, coat=.1, name='m_stump', scale=1.0),
        hay=G.solid((216, 184, 96), rough=.95, vary=.12, micro=.6, name='m_hay'), steel=G.solid((170, 176, 184), rough=.3, metal=.9, name='m_steel'), cliffR=G.solid((176, 92, 62), rough=.95, vary=.15, micro=.5, name='m_cliff'),
        cliffD=G.solid((142, 72, 52), rough=.95, vary=.15, name='m_cliffD'), crownG=G.leafmat((72, 120, 56), (104, 150, 70), name='m_crown'), barkG=G.woodgrain((96, 80, 66), .9, coat=0, name='m_bark', scale=3.0),
        skyB=M.emissive_lamp(color=(150, 200, 244), strength=1.5), glassW=G.solid((150, 186, 206), rough=.05, coat=1.0, name='m_glass'), darkW=G.solid((40, 44, 50), rough=.4, name='m_darkw'),
        lino=G.tiles((236, 230, 214), (170, 40, 40), size=.3, grout=(120, 110, 100), rough=.4, plane='floor', coat=.3, name='m_lino'), wallK=G.stripes((236, 226, 196), (226, 214, 180), .12, name='m_wallK'),
        enamel=G.solid((240, 238, 230), rough=.2, coat=.8, name='m_enamel'), chrome=G.solid((210, 214, 220), rough=.12, metal=1.0, name='m_chrome'), mint=G.solid((150, 206, 180), rough=.3, coat=.5, name='m_mint'),
        oilcl=G.tiles((240, 236, 228), (210, 70, 70), size=.12, grout=(200, 190, 180), rough=.4, plane='floor', coat=.4, name='m_oil'), curtain=G.fabric((230, 120, 120), 'm_curt', 40), straw=G.solid((226, 196, 110), rough=.95, vary=.2, name='m_straw'),
        crate=G.woodgrain((180, 140, 96), .7, coat=.05, name='m_crate', scale=1.5), tileW=G.tiles((236, 240, 236), (220, 228, 224), size=.15, grout=(170, 176, 172), rough=.25, plane='wall', coat=.6, name='m_tileW'),
        tileF=G.tiles((120, 130, 126), (100, 110, 106), size=.4, grout=(60, 66, 64), rough=.4, plane='floor', coat=.3, name='m_tileF'), bench=G.solid((40, 44, 46), rough=.35, coat=.5, name='m_bench'),
        chalk=G.solid((40, 70, 56), rough=.85, name='m_chalk'), chalkW=G.solid((236, 236, 226), rough=.9, name='m_chalkw'), liquidG=M.emissive_lamp(color=(120, 230, 140), strength=1.2), liquidB=M.emissive_lamp(color=(110, 170, 255), strength=1.2),
        towel=G.fabric((240, 240, 236), 'm_towel', 50), brickS=G.bricks((172, 98, 70), (150, 84, 60), mortar=(210, 196, 172), name='m_brickS'), brickY=G.bricks((196, 160, 110), (176, 142, 98), mortar=(220, 210, 190), name='m_brickY'),
        awnR=G.stripes((200, 50, 50), (242, 236, 224), .2, name='m_awnR'), awnG=G.stripes((50, 130, 80), (242, 236, 224), .2, name='m_awnG'), tentS=G.stripes((206, 40, 40), (246, 240, 228), .4, name='m_tent'),
        asphalt=G.solid((70, 70, 74), rough=.85, vary=.1, micro=.5, name='m_asph'), walk=G.tiles((196, 190, 178), (180, 174, 162), size=.9, grout=(130, 124, 116), rough=.8, plane='floor', name='m_walk'),
        balR=G.solid((230, 50, 50), rough=.2, coat=.8, name='m_balR'), balY=G.solid((246, 200, 40), rough=.2, coat=.8, name='m_balY'), balB=G.solid((50, 130, 230), rough=.2, coat=.8, name='m_balB'),
        flagY=G.solid((246, 200, 40), rough=.7, name='m_flagY'), flagR=G.solid((220, 50, 50), rough=.7, name='m_flagR'), flagB=G.solid((50, 110, 200), rough=.7, name='m_flagB'),
        bannerW=G.solid((246, 240, 220), rough=.8, name='m_banner'), inkR=G.solid((190, 36, 36), rough=.6, name='m_inkR'), inkK=G.solid((30, 28, 28), rough=.6, name='m_inkK'),
        bulb=M.emissive_lamp(color=(255, 226, 160), strength=4.0), featherW=G.solid((244, 240, 232), rough=.8, name='m_feather'), combR=G.solid((210, 40, 40), rough=.5, name='m_comb'),
    )
    return M_


KEYS = ['dirt', 'grassY', 'barnR', 'trimW', 'clapW', 'roofG', 'shingle', 'rail', 'stump', 'hay', 'steel', 'cliffR', 'cliffD', 'crownG', 'barkG', 'skyB', 'glassW', 'darkW',
        'lino', 'wallK', 'enamel', 'chrome', 'mint', 'oilcl', 'curtain', 'straw', 'crate', 'tileW', 'tileF', 'bench', 'chalk', 'chalkW', 'liquidG', 'liquidB', 'towel', 'brickS', 'brickY',
        'awnR', 'awnG', 'tentS', 'asphalt', 'walk', 'balR', 'balY', 'balB', 'flagY', 'flagR', 'flagB', 'bannerW', 'inkR', 'inkK', 'bulb', 'featherW', 'combR', 'white', 'black', 'rope']


def tree(mb, I, x, y, h=6.0, r=2.2, seed=1):
    rr = random.Random(seed)
    mb.cyl((x, y, h * .3), .22, h * .6, I['barkG'], 10, r2=.16)
    for k in range(5):
        mb.ico((x + rr.uniform(-1, 1) * r * .5, y + rr.uniform(-.5, .5), h * .62 + rr.uniform(-.4, .9)), r * rr.uniform(.55, .8), I['crownG'], 2, sq=(1.2, 1, .85))


def hay_bale(mb, I, x, y, z=0, rz=0):
    mb.box((x, y, z + .22), (.95, .48, .44), I['hay'], rz=rz)
    for s in (-.25, .25):
        mb.box((x + s * math.cos(rz), y + s * math.sin(rz), z + .22), (.03, .5, .46), I['rope'], rz=rz)


def window(mb, I, x, y, z, w=.9, h=1.2, mat='glassW'):
    mb.box((x, y - .02, z), (w, .05, h), I[mat]); mb.box((x, y - .06, z), (w + .14, .06, .07), I['trimW']); mb.box((x, y - .06, z), (.05, .06, h), I['trimW'])
    for s in (-1, 1):
        mb.box((x + s * (w / 2 + .04), y - .06, z), (.08, .08, h + .14), I['trimW']); mb.box((x, y - .06, z + s * (h / 2 + .04)), (w + .16, .08, .08), I['trimW'])


def bunting(mb, I, a, b, n=14, sag=.5):
    for k in range(n + 1):
        u = k / n; p = [a[i] + (b[i] - a[i]) * u for i in range(3)]; p[2] -= sag * 4 * u * (1 - u)
        if k < n:
            mb.cyl((p[0], p[1], p[2] - .14), .12, .02, I[('flagR', 'flagY', 'flagB')[k % 3]], 3, rot=(math.pi / 2, 0, math.pi / 2))
    mb.rod(a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - sag), .01, I['rope']); mb.rod(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - sag), b, .01, I['rope'])


# ------------------------------------------------------------------ the farmyard
def build_farm(sc, M_, info):
    mb, I = kit('farm', M_, KEYS)
    mb.box((0, 10, -.05), (80, 50, .1), I['dirt'])
    rr = random.Random(3)
    for k in range(40):                                                                  # grass tufts + patches
        x, y = rr.uniform(-9, 9), rr.uniform(-1, 14)
        if abs(x) < 1.6 and y < 5.5:
            continue
        mb.ico((x, y, .0), rr.uniform(.15, .5), I['grassY'], 1, sq=(1.6, 1.2, .25))
    for k in range(20):
        mb.box((rr.uniform(-5, 5), rr.uniform(0, 5), .004), (rr.uniform(.05, .18), .02, .006), I['hay'], rz=rr.uniform(0, 3))
    bx, by = 3.4, 12.0                                                                    # red barn: gambrel roof, white trim, big X doors, hay loft
    mb.box((bx, by, 2.4), (6.0, 5.0, 4.8), I['barnR'])
    for s in (-1, 1):
        mb.box((bx + s * 2.2, by, 5.6), (2.4, 5.2, .14), I['roofG'], ry=s * -1.0)
        mb.box((bx + s * .8, by, 7.0), (1.9, 5.2, .14), I['roofG'], ry=s * -.35)
    mb.box((bx, by - 2.52, 6.0), (4.4, .1, 2.6), I['barnR'])
    mb.box((bx, by - 2.56, 1.7), (2.6, .06, 3.4), I['barnR'])
    for s in (-1, 1):
        mb.box((bx + s * .65, by - 2.6, 1.7), (1.25, .04, 3.3), I['barnR'])
        mb.rod((bx + s * .65 - .6, by - 2.64, .1), (bx + s * .65 + .6, by - 2.64, 3.3), .05, I['trimW']); mb.rod((bx + s * .65 + .6, by - 2.64, .1), (bx + s * .65 - .6, by - 2.64, 3.3), .05, I['trimW'])
        mb.box((bx + s * .65, by - 2.64, 1.7), (1.28, .05, 3.34), I['trimW'] if False else I['barnR'])
    for z in (.05, 3.4):
        mb.box((bx, by - 2.64, z), (2.7, .06, .1), I['trimW'])
    for s in (-1, 1):
        mb.box((bx + s * 1.35, by - 2.64, 1.7), (.1, .06, 3.4), I['trimW']); mb.box((bx + s * 3.0, by - 2.52, 2.4), (.12, .1, 4.8), I['trimW'])
    mb.box((bx, by - 2.6, 5.9), (1.1, .06, 1.1), I['darkW']); mb.box((bx, by - 2.64, 5.9), (1.2, .05, .08), I['trimW']); mb.box((bx, by - 2.64, 5.9), (.08, .05, 1.2), I['trimW'])
    hay_bale(mb, I, bx, by - 2.55, 5.4)
    hx, hy = -4.6, 9.8                                                                    # white farmhouse, porch, steps
    mb.box((hx, hy, 2.6), (5.2, 4.2, 5.2), I['clapW'])
    for s in (-1, 1):
        mb.box((hx + s * 1.45, hy, 6.1), (3.2, 4.4, .14), I['shingle'], ry=s * -.62)
    for k, (wx, wz) in enumerate(((-1.5, 1.6), (1.4, 1.6), (-1.5, 4.0), (1.4, 4.0))):
        window(mb, I, hx + wx, hy - 2.1, wz, .8, 1.1)
    mb.box((hx - .1, hy - 2.12, 1.15), (.9, .05, 2.2), I['crate']); mb.box((hx - .1, hy - 2.15, 1.15), (.9, .03, .05), I['trimW'])
    mb.box((hx, hy - 2.9, .3), (5.4, 1.6, .12), I['rail'])
    for k in range(5):
        mb.cyl((hx - 2.5 + k * 1.25, hy - 3.6, 1.45), .07, 2.3, I['trimW'], 10)
    mb.box((hx, hy - 2.9, 2.62), (5.6, 1.8, .1), I['shingle'], rx=.12)
    for k in range(2):
        mb.box((hx - .1, hy - 3.95 - k * .3, .1 + k * .1 - .1), (1.2, .3, .2 - k * .1), I['rail'])
    mb.cyl((hx + 2.0, hy + .6, 6.4), .28, 1.6, I['brickS'] if 'brickS' in I else I['barnR'], 8)
    for k in range(12):                                                                  # split-rail fence across the yard
        x = -9 + k * 1.6
        if -1.0 < x < 1.0:
            continue
        mb.box((x, 6.6, .55), (.12, .12, 1.1), I['rail'])
        for z in (.45, .85):
            mb.box((x + .8, 6.6, z), (1.6, .07, .1), I['rail'], ry=.04 * (k % 3 - 1))
    cx, cy = -.3, 4.9                                                                     # THE chopping block + axe
    mb.cyl((cx, cy, .3), .32, .6, I['stump'], 18); mb.cyl((cx, cy, .605), .3, .01, I['crate'], 18)
    mb.rod((cx + .05, cy, .62), (cx + .45, cy - .1, 1.15), .025, I['rail']); mb.box((cx + .02, cy + .0, .66), (.06, .22, .14), I['steel'], ry=.6)
    for k in range(6):
        mb.box((cx + rr.uniform(-.6, .6), cy + rr.uniform(-.5, .5), .005), (.12, .03, .005), I['featherW'], rz=rr.uniform(0, 3))
    kx, ky = 1.7, 6.0                                                                     # chicken coop with ramp
    mb.box((kx, ky + .3, .7), (1.3, 1.0, .8), I['crate']); mb.box((kx, ky + .3, 1.18), (1.5, 1.2, .1), I['roofG'], rx=.15)
    for s in (-1, 1):
        mb.box((kx + s * .55, ky + .3, .15), (.08, .9, .3), I['rail'])
    mb.box((kx - .2, ky - .2, .5), (.3, .02, .3), I['darkW']); mb.box((kx - .2, ky - .55, .25), (.3, .8, .03), I['crate'], rx=.65)
    mb.box((kx + .6, ky - .3, .1), (1.0, .3, .2), I['crate'])
    for b_, (x, y, rz) in enumerate(((-2.2, 5.5, .2), (-2.5, 6.0, -.1), (-2.35, 5.75, .1))):
        hay_bale(mb, I, x, y, 0 if b_ < 2 else .44, rz)
    mb.cyl((2.6, 4.6, .2), .2, .4, I['steel'], 14, r2=.18)                                    # feed pail
    wx_, wy_ = 7.0, 13.0                                                                  # windmill
    for s in (-1, 1):
        for t in (-1, 1):
            mb.rod((wx_ + s * .8, wy_ + t * .8, 0), (wx_ + s * .1, wy_ + t * .1, 7.5), .04, I['steel'])
    for k in range(10):
        a = k * math.pi / 5; mb.box((wx_ + .9 * math.cos(a), wy_ - .3, 7.8 + .9 * math.sin(a)), (.9, .03, .18), I['steel'], ry=-a)
    mb.box((wx_ + .9, wy_ + .2, 7.8), (1.0, .03, .6), I['steel'])
    for k, (tx, ty) in enumerate(((-8.5, 12.0), (-1.2, 15.0), (9.5, 9.0))):
        tree(mb, I, tx, ty, 7.0, 2.6, k)
    for k in range(7):                                                                   # red sandstone cliffs + mesa on the horizon
        x = -40 + k * 13
        mb.box((x, 52, 6 + (k % 3) * 2), (14, 8, 12 + (k % 3) * 4), I['cliffR' if k % 2 else 'cliffD'])
        mb.box((x + 2, 49, 3), (10, 4, 6), I['cliffD'])
    mb.ico((0, 46, -1), 18, I['grassY'], 2, sq=(3, .6, .15))
    mb.box((0, 60, 20), (140, .2, 70), I['skyB'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(block=(cx, cy, .62), axe=(cx + .3, cy, 1.0), barn=(bx, by - 2.6, 2.0), house=(hx, hy - 2.2, 2.0), porch=(hx, hy - 3.4, .4), coop=(kx, ky, .5), fence=(-3, 6.6, .8), sky=(0, 30, 10), hay=(-2.3, 5.7, .6))


# ------------------------------------------------------------------ 1940s kitchen
def build_kitchen45(sc, M_, info):
    w, d, h = G.ROOMS['kitchen45']
    TW.walls(sc, M_, w, d, h, 'lino', 'wallK', 'wallK', [(1.0, 2.2, 1.1, 2.3)], name='kitchen45', sky='skyB')
    mb, I = kit('kitchen45', M_, KEYS + ['teak', 'teak2', 'sheet', 'brass', 'glass', 'leather'])
    mb.box((0, d - .08, .55), (w, .05, 1.1), I['enamel']); mb.box((0, d - .1, 1.12), (w, .06, .05), I['inkR'])   # wainscot + red trim
    window(mb, I, 1.6, d, 1.7, 1.2, 1.2, 'glassW')
    for s in (-1, 1):
        mb.box((1.6 + s * .7, d - .14, 1.85), (.4, .04, 1.4), I['curtain'])
    mb.box((1.6, d - .14, 2.45), (1.7, .05, .22), I['curtain'])
    mb.box((1.6, d - .35, .45), (1.6, .6, .9), I['mint']); mb.box((1.6, d - .35, .92), (1.7, .66, .05), I['enamel'])   # sink cabinet
    mb.box((1.6, d - .35, .9), (.7, .45, .06), I['chrome']); mb.rod((1.6, d - .08, 1.0), (1.6, d - .35, 1.25), .02, I['chrome'])
    sx = -.6                                                                               # enamel stove with oven + pot
    mb.box((sx, d - .4, .48), (1.0, .7, .96), I['enamel']); mb.box((sx, d - .76, .5), (.7, .03, .5), I['chrome']); mb.box((sx, d - .08, 1.3), (1.0, .1, .7), I['enamel'])
    for k in range(4):
        mb.cyl((sx - .22 + (k % 2) * .44, d - .55 + (k // 2) * .3, .97), .1, .02, I['inkK'], 14)
    mb.cyl((sx - .22, d - .55, 1.1), .18, .24, I['steel'], 18); mb.cyl((sx - .22, d - .55, 1.23), .19, .02, I['steel'], 18)
    ix = -2.5                                                                              # icebox
    mb.box((ix, d - .45, .9), (.9, .8, 1.8), I['teak']); mb.box((ix, d - .86, 1.3), (.75, .03, .7), I['teak2']); mb.box((ix, d - .86, .5), (.75, .03, .6), I['teak2'])
    for z in (1.3, .5):
        mb.box((ix + .3, d - .9, z), (.06, .05, .16), I['brass'])
    mb.box((-1.5, d - .14, 2.1), (1.6, .3, .04), I['teak'])                                   # shelf with jars + radio
    for k in range(5):
        mb.cyl((-2.1 + k * .3, d - .14, 2.24), .07, .22, I['glass'], 12); mb.cyl((-2.1 + k * .3, d - .14, 2.36), .072, .03, I['inkR'], 12)
    mb.box((.3, d - .1, 1.9), (.4, .02, .55), I['sheet']); props.text_into(mb, '1945', I['inkR'], (.3, d - .12, 2.05), .1, kind='block')
    tx, ty = -.3, 2.9                                                                      # table + oilcloth + Mike's straw crate
    mb.box((tx, ty, .76), (1.6, 1.0, .05), I['oilcl'])
    for sx_ in (-.7, .7):
        for sy_ in (-.4, .4):
            mb.cyl((tx + sx_, ty + sy_, .38), .035, .76, I['teak2'], 8)
    mb.box((tx + .3, ty, .9), (.6, .45, .22), I['crate']); mb.box((tx + .3, ty, 1.0), (.55, .4, .04), I['straw'])
    mb.box((tx - .45, ty + .1, .8), (.3, .2, .02), I['sheet']); mb.cyl((tx - .5, ty - .2, .84), .05, .08, I['glass'], 10)
    mb.box((tx + .9, ty + .9, .62), (.18, .22, .2), I['teak']); mb.box((tx + .9, ty + .78, .66), (.12, .02, .1), I['brass'])   # radio on a stool
    for cx_ in (-1.4, 1.3):
        mb.box((cx_, ty + .3, .46), (.45, .45, .05), I['teak']); mb.box((cx_, ty + .52, .78), (.45, .05, .65), I['teak2'])
    mb.box((0, 2.3, h + .03), (w, d + 1, .06), I['enamel'])
    mb.rod((0, 2.3, h), (0, 2.3, 2.5), .01, I['black']); mb.ico((0, 2.3, 2.42), .14, I['bulb'], 2, sq=(1, 1, .7))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(table=(tx, ty, .8), crate=(tx + .3, ty, 1.0), stove=(sx, d - .5, 1.1), pot=(sx - .22, d - .55, 1.2), window=(1.6, d, 1.7), icebox=(ix, d - .8, 1.2), radio=(tx + .9, ty + .78, .7))


# ------------------------------------------------------------------ university lab
def build_lab45(sc, M_, info):
    w, d, h = G.ROOMS['lab45']
    TW.walls(sc, M_, w, d, h, 'tileF', 'tileW', 'tileW', [(-2.4, -1.2, 1.2, 2.5)], name='lab45', sky='skyB')
    mb, I = kit('lab45', M_, KEYS + ['teak', 'teak2', 'sheet', 'brass', 'glass'])
    window(mb, I, -1.8, d, 1.85, 1.2, 1.3, 'glassW')
    mb.box((1.2, d - .07, 1.8), (2.6, .06, 1.3), I['teak']); mb.box((1.2, d - .1, 1.8), (2.4, .04, 1.1), I['chalk'])   # chalkboard: chicken + BRAIN STEM
    mb.ico((.8, d - .125, 1.8), .3, I['chalkW'], 1, sq=(1.2, .05, .8)); mb.rod((1.05, d - .125, 1.95), (1.35, d - .125, 2.1), .015, I['chalkW']); mb.rod((1.35, d - .125, 2.1), (1.8, d - .125, 2.1), .012, I['chalkW'])
    props.text_into(mb, 'BRAIN STEM?', I['chalkW'], (1.85, d - .13, 2.18), .1, kind='block')
    props.text_into(mb, 'UNIVERSITY OF UTAH', I['inkK'], (1.2, d - .07, 2.7), .13, kind='block')
    for (x, y) in ((-2.3, 4.6), (2.4, 3.9)):                                              # benches + glassware
        mb.box((x, y, .45), (2.0, .75, .9), I['bench']); mb.box((x, y, .92), (2.05, .8, .05), I['bench'])
        for k in range(5):
            gx = x - .8 + k * .4; mat = 'liquidG' if k % 2 else 'liquidB'
            mb.cyl((gx, y, 1.05), .06, .22, I['glass'], 12); mb.cyl((gx, y, 1.0), .055, .1, I[mat], 12)
        mb.ico((x + .6, y + .15, 1.08), .12, I['glass'], 2); mb.ico((x + .6, y + .15, 1.04), .1, I['liquidG'], 2, sq=(1, 1, .6))
    mx, my = 2.0, 3.9                                                                     # microscope
    mb.box((mx, my - .1, .96), (.2, .25, .04), I['inkK']); mb.rod((mx, my, .98), (mx, my, 1.25), .03, I['inkK']); mb.rod((mx, my, 1.25), (mx - .05, my - .1, 1.4), .025, I['brass'])
    for k in range(4):                                                                   # specimen jars on a shelf
        mb.cyl((-2.8 + k * .3, d - .2, 1.55), .09, .26, I['glass'], 12); mb.cyl((-2.8 + k * .3, d - .2, 1.5), .085, .14, I['liquidG'], 12)
    mb.box((-2.35, d - .2, 1.41), (1.4, .3, .04), I['teak'])
    ex, ey = .2, 2.9                                                                      # steel exam table + towel (Mike's spot)
    mb.box((ex, ey, .88), (1.4, .8, .05), I['steel'])
    for sx_ in (-.6, .6):
        for sy_ in (-.32, .32):
            mb.cyl((ex + sx_, ey + sy_, .44), .03, .88, I['steel'], 8)
    mb.box((ex, ey, .92), (.6, .45, .02), I['towel'])
    mb.rod((ex - .9, ey + .2, 0), (ex - .9, ey + .2, 1.7), .02, I['steel']); mb.ico((ex - .7, ey + .1, 1.7), .16, I['steel'], 2, sq=(1, 1, .5))   # exam lamp
    mb.ico((ex - .65, ey + .07, 1.64), .1, I['bulb'], 1, sq=(1, 1, .4))
    mb.box((0, 2.3, h + .03), (w, d + 1, .06), I['enamel'])
    for x in (-1.5, 1.5):
        mb.box((x, 2.5, h - .05), (1.2, .3, .06), I['bulb'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(table=(ex, ey, .95), board=(1.2, d - .1, 1.8), scope=(mx, my, 1.3), bench=(-2.3, 4.6, 1.0), window=(-1.8, d, 1.8))


# ------------------------------------------------------------------ main street + sideshow (1946) / festival (today)
def storefront(mb, I, x, y, w, h, brick, awn, sign, k):
    mb.box((x, y + .5, h / 2), (w, 1.0, h), I[brick])
    mb.box((x, y - .04, 1.4), (w - .5, .06, 2.0), I['glassW']); mb.box((x - w * .3, y - .06, 1.2), (.8, .04, 2.3), I['darkW'])
    mb.box((x, y - .08, 2.5), (w - .3, .1, .12), I['trimW'])
    mb.box((x, y - .6, 2.75), (w - .2, 1.2, .05), I[awn], rx=-.3)
    mb.box((x, y - .1, 3.4), (w - .6, .08, .6), I['bannerW']); props.text_into(mb, sign, I['inkR' if k % 2 else 'inkK'], (x, y - .15, 3.4), .28, kind='block', max_w=w - .8)
    for j in (-1, 0, 1):
        window(mb, I, x + j * w * .3, y, h - 1.4, .7, 1.0)
    mb.box((x, y - .05, h - .2), (w + .1, .2, .3), I['trimW'])


def build_fair(sc, M_, info):
    mb, I = kit('fair', M_, KEYS)
    fest = FEST[0]
    mb.box((0, 2.5, -.05), (60, 14, .1), I['asphalt']); mb.box((0, 7.6, .07), (60, 2.4, .14), I['walk'])
    if fest:
        for k in range(8):
            mb.box((-12 + k * 3.4, 1.0, .002), (1.6, .12, .005), I['flagY'])
    y = 8.9
    plan = [(-9.0, 4.0, 6.2, 'brickS', 'awnG', 'HARDWARE'), (-5.0, 4.0, 6.8, 'brickY', 'awnR', 'DRUGS'), (5.0, 4.0, 6.4, 'brickS', 'awnR', 'CAFE'), (9.0, 4.0, 7.0, 'brickY', 'awnG', 'THEATER')]
    for k, (x, w, h, b, a, s) in enumerate(plan):
        storefront(mb, I, x, y, w, h, b, a, s if not fest else ('MIKE MERCH' if k == 1 else s), k)
    tx, ty = 0.4, 9.5                                                                     # the tent
    mb.cyl((tx, ty, 1.4), 2.6, 2.8, I['tentS'], 24); mb.cyl((tx, ty, 3.6), 2.7, 1.6, I['tentS'], 24, r2=.08)
    mb.cyl((tx, ty, 4.6), .05, 1.4, I['rail'], 8); mb.cyl((tx + .25, ty, 5.15), .3, .02, I['flagR'], 3, rot=(math.pi / 2, 0, 0))
    mb.box((tx, ty - 2.55, 1.1), (1.2, .1, 2.2), I['darkW'])
    for s in (-1, 1):
        mb.box((tx + s * .75, ty - 2.65, 1.1), (.4, .06, 2.2), I['tentS'], rz=s * .3)
    by = ty - 2.9                                                                         # banner on two poles
    for s in (-1, 1):
        mb.cyl((tx + s * 2.3, by, 1.8), .05, 3.6, I['rail'], 8)
    mb.box((tx, by - .02, 3.1), (4.4, .05, 1.1), I['bannerW']); mb.box((tx, by - .04, 3.1), (4.5, .03, 1.2), I['inkR'] if fest else I['flagY'])
    mb.box((tx, by - .05, 3.1), (4.3, .03, 1.0), I['bannerW'])
    if fest:
        props.text_into(mb, 'MIKE THE HEADLESS', I['inkR'], (tx, by - .09, 3.35), .42, kind='block', max_w=4.1)
        props.text_into(mb, 'CHICKEN FESTIVAL', I['inkK'], (tx, by - .09, 2.85), .4, kind='block', max_w=4.1)
    else:
        props.text_into(mb, 'MIKE THE HEADLESS', I['inkR'], (tx, by - .09, 3.35), .42, kind='block', max_w=4.1)
        props.text_into(mb, 'WONDER CHICKEN  25c', I['inkK'], (tx, by - .09, 2.85), .38, kind='block', max_w=4.1)
    bx, byy = -2.6, 7.2                                                                   # ticket booth
    mb.box((bx, byy, .6), (1.0, .9, 1.2), I['tentS']); mb.box((bx, byy - .46, 1.25), (1.04, .04, .1), I['trimW'])
    mb.box((bx, byy, 1.75), (1.0, .9, .9), I['glassW']); mb.box((bx, byy, 2.25), (1.2, 1.1, .12), I['flagR'])
    props.text_into(mb, 'TICKETS', I['inkK'], (bx, byy - .48, .85), .14, kind='block')
    for k in range(10):                                                                   # bulb string over the tent
        u = k / 9; mb.ico((tx - 2.6 + 5.2 * u, ty - 2.5, 3.0 - .5 * 4 * u * (1 - u) + 0), .06, I['bulb'], 1)
    bunting(mb, I, (-7, 7.0, 4.6), (-1.6, 7.6, 4.2), 12, .5); bunting(mb, I, (2.4, 7.6, 4.2), (7, 7.0, 4.6), 12, .5)
    for k, x in enumerate((-6.5, 6.5)):                                                   # lamp posts
        mb.cyl((x, 6.6, 2.0), .06, 4.0, I['inkK'], 10); mb.ico((x, 6.6, 4.1), .18, I['bulb'], 2)
    if fest:
        rr = random.Random(9)
        for k in range(14):                                                               # balloons
            x, yb, z = rr.uniform(-5, 5), rr.uniform(6.5, 8.5), rr.uniform(3.2, 5.2)
            mb.ico((x, yb, z), .22, I[('balR', 'balY', 'balB')[k % 3]], 2, sq=(1, 1, 1.2)); mb.rod((x, yb, z - .25), (x + rr.uniform(-.2, .2), yb, z - 1.2), .006, I['white'])
        for k, x in enumerate((-4.2, 3.8, 5.6)):                                          # festival booths
            mb.box((x, 6.0, .5), (1.4, .8, 1.0), I['bannerW']); mb.box((x, 6.0, 1.9), (1.6, 1.0, .06), I['awnR' if k % 2 else 'awnG'])
            for s in (-1, 1):
                mb.cyl((x + s * .7, 5.6, 1.4), .03, 1.0, I['rail'], 6)
    else:
        mb.box((-5.5, 4.0, .55), (2.0, .9, .6), I['inkK']); mb.box((-5.5, 4.0, 1.1), (1.2, .85, .5), I['inkK'])   # a 1940s pickup
        for s in (-1, 1):
            for t in (-1, 1):
                mb.cyl((-5.5 + s * .7, 4.0 + t * .45, .3), .3, .14, I['darkW'], 14, rot=(math.pi / 2, 0, 0))
        mb.box((-4.8, 4.0, 1.0), (.7, .88, .02), I['glassW'])
    for k in range(5):
        mb.box((-14 + k * 7, 26, 4), (6, 2, 8 + (k % 2) * 3), I['brickY' if k % 2 else 'brickS'])
    for k in range(5):
        x = -40 + k * 20; mb.box((x, 60, 7), (20, 8, 14 + (k % 2) * 4), I['cliffR' if k % 2 else 'cliffD'])
    mb.box((0, 70, 20), (160, .2, 70), I['skyB'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(tent=(tx, ty - 2.6, 1.2), banner=(tx, by, 3.1), booth=(bx, byy - .5, 1.2), sky=(0, 30, 10), door=(tx, ty - 2.6, 1.0))
