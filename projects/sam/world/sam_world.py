"""Procedural sets for 'Unsinkable Sam' (Royal Navy 1941, Belfast 1950s, Greenwich today; Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  deck     - destroyer deck at the rail: steel deck, guard rails + life ring, 4.7in gun turret, funnel + bridge, depth charges, open Atlantic;
             SINK[0] puts the burning Bismarck far out, rolling over   (1, 2, 3, 4, 7)
  carrier  - aircraft-carrier flight deck: deck markings, island + funnel, biplanes, lift, open sea   (5, 6)
  home     - sailors' home lounge, Belfast: fireplace, armchairs, ship paintings, ship in a bottle, harbour cranes in the window   (8)
  museum   - maritime museum gallery: red walls, parquet, rope barriers, gilt frames, ship models in glass cases, the cat portrait   (9)"""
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
SINK = [False]
SKY = ['day']
G.ROOMS['home'] = (7.0, 5.2, 3.1); G.WIN['home'] = (1.9, 1.7, 1.3, 1.3)
G.ROOMS['museum'] = (8.0, 5.4, 3.6); G.WIN['museum'] = (0, 3.0, 1.0, 1.0)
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
        sea=G.solid((40, 92, 122), rough=.08, coat=1.0, vary=.12, micro=.4, name='m_sea'), foam=G.solid((236, 244, 246), rough=.5, name='m_foam'),
        hullG=G.solid((132, 140, 148), rough=.55, metal=.3, vary=.08, micro=.3, name='m_hullG'), hullD=G.solid((92, 98, 106), rough=.55, metal=.3, vary=.08, name='m_hullD'),
        deckS=G.tiles((126, 128, 130), (118, 120, 124), size=1.2, grout=(96, 98, 102), rough=.7, plane='floor', name='m_deckS'), deckF=G.solid((96, 100, 104), rough=.7, vary=.08, micro=.5, name='m_deckF'),
        paintW=G.solid((240, 240, 236), rough=.6, name='m_paintW'), paintY=G.solid((236, 196, 60), rough=.6, name='m_paintY'), ringR=G.solid((220, 60, 50), rough=.5, coat=.3, name='m_ringR'),
        bisK=G.solid((52, 54, 60), rough=.6, vary=.1, name='m_bisK'), smoke=G.solid((70, 70, 74), rough=1.0, vary=.2, micro=.6, name='m_smoke'), smokeL=G.solid((150, 150, 154), rough=1.0, vary=.2, name='m_smokeL'),
        fireO=M.emissive_lamp(color=(255, 140, 50), strength=2.2), skyDusk=M.emissive_lamp(color=(214, 168, 160), strength=1.2), skyGrey=M.emissive_lamp(color=(170, 186, 200), strength=1.4), skyGold=M.emissive_lamp(color=(250, 190, 120), strength=1.4),
        olive=G.solid((96, 104, 66), rough=.7, vary=.1, name='m_olive'), boatW=G.planks((236, 234, 226), (226, 224, 214), width=.12, length=4, rough=.5, plane='wall', name='m_boatW'),
        raftO=G.solid((214, 120, 50), rough=.6, name='m_raftO'), lampY=M.emissive_lamp(color=(255, 220, 150), strength=6.0), lampR=M.emissive_lamp(color=(255, 70, 50), strength=4.0),
        book1=G.solid((150, 40, 40), rough=.7, name='m_b1'), book2=G.solid((40, 80, 140), rough=.7, name='m_b2'), book3=G.solid((50, 110, 60), rough=.7, name='m_b3'), book4=G.solid((210, 170, 60), rough=.7, name='m_b4'),
        rugP=G.tiles((160, 50, 50), (220, 170, 80), size=.25, grout=(60, 40, 40), rough=.9, plane='floor', name='m_rugP'), plant=G.leafmat((60, 130, 60), (90, 160, 80), name='m_plant'),
        posterB=G.solid((40, 70, 140), rough=.8, name='m_posterB'), wheelW=G.woodgrain((150, 96, 50), .5, coat=.3, name='m_wheelW', scale=2.0),
        wallR=G.stripes((128, 32, 40), (118, 28, 36), .3, name='m_wallR'), parq=G.planks((150, 96, 56), (132, 82, 48), (166, 110, 64), width=.1, length=.6, rough=.4, plane='floor', name='m_parq'),
        gilt=G.solid((210, 164, 70), rough=.3, metal=.8, name='m_gilt'), canvasB=G.solid((196, 210, 214), rough=.9, name='m_canvasB'), canvasS=G.solid((120, 150, 170), rough=.9, name='m_canvasS'),
        wallH=G.stripes((206, 196, 160), (196, 186, 150), .14, name='m_wallH'), carpetR=G.carpet((140, 40, 40), name='m_carpetR'), stoneF=G.solid((150, 140, 128), rough=.9, vary=.12, name='m_stoneF'),
        armG=G.fabric((70, 110, 80), 'm_armG', 60), armR=G.fabric((150, 60, 50), 'm_armR', 60), velvet=G.solid((150, 30, 40), rough=.9, name='m_velvet'), cran=G.solid((210, 190, 60), rough=.6, metal=.3, name='m_cran'),
        bulb=M.emissive_lamp(color=(255, 226, 160), strength=4.0), featherW=G.solid((244, 240, 232), rough=.8, name='m_feather'), combR=G.solid((210, 40, 40), rough=.5, name='m_comb'),
    )
    return M_


KEYS = ['dirt', 'grassY', 'barnR', 'trimW', 'clapW', 'roofG', 'shingle', 'rail', 'stump', 'hay', 'steel', 'cliffR', 'cliffD', 'crownG', 'barkG', 'skyB', 'glassW', 'darkW',
        'lino', 'wallK', 'enamel', 'chrome', 'mint', 'oilcl', 'curtain', 'straw', 'crate', 'tileW', 'tileF', 'bench', 'chalk', 'chalkW', 'liquidG', 'liquidB', 'towel', 'brickS', 'brickY',
        'awnR', 'awnG', 'tentS', 'asphalt', 'walk', 'balR', 'balY', 'balB', 'flagY', 'flagR', 'flagB', 'bannerW', 'inkR', 'inkK', 'bulb', 'featherW', 'combR', 'white', 'black', 'rope',
        'sea', 'foam', 'hullG', 'hullD', 'deckS', 'deckF', 'paintW', 'paintY', 'ringR', 'bisK', 'smoke', 'smokeL', 'fireO', 'skyDusk', 'skyGrey', 'wallR', 'parq', 'gilt', 'canvasB', 'canvasS',
        'wallH', 'carpetR', 'stoneF', 'armG', 'armR', 'velvet', 'cran', 'skyGold', 'olive', 'boatW', 'raftO', 'lampY', 'lampR', 'book1', 'book2', 'book3', 'book4', 'rugP', 'plant', 'posterB', 'wheelW']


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
# ------------------------------------------------------------------ shared: rolling sea + sky backdrop
def sea_mesh(sc, M_, z=-3.0, y0=4.0, y1=300.0, xw=260.0, amp=.22, name='Sea', seed=1):
    rr = random.Random(seed); nx, ny = 90, 70; vs, fs = [], []
    ph = [rr.uniform(0, 6.28) for _ in range(4)]
    for j in range(ny):
        u = j / (ny - 1); y = y0 + (y1 - y0) * u ** 2.2
        for i in range(nx):
            x = -xw / 2 + xw * i / (nx - 1)
            h = amp * (math.sin(x * .9 + y * .35 + ph[0]) + .6 * math.sin(x * .37 - y * .8 + ph[1]) + .35 * math.sin(x * 2.1 + y * 1.7 + ph[2]))
            vs.append((x, y, z + h * (1 + y / 40)))
    for j in range(ny - 1):
        for i in range(nx - 1):
            a = j * nx + i; fs.append((a, a + 1, a + nx + 1, a + nx))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    for p in me.polygons:
        p.use_smooth = True
    me.materials.append(M_['sea']); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    fm = S.MB(name + '_foam', [M_['foam']])                                             # white caps scattered on the crests
    for k in range(160):
        y = y0 + 2 + (y1 * .5) * rr.random() ** 2.4; x = rr.uniform(-1, 1) * (12 + y * 1.4)
        fm.ico((x, y, z + amp * 1.6 * (1 + y / 40)), .12 + .02 * y, 0, 1, sq=(2.4, .8, .18))
    S.place(sc, fm.mesh(), (0, 0, 0), kind='foam')
    return ob


def sky_box(mb, I, y=280.0):
    if SKY[0] == 'night':
        return
    m = {'day': 'skyB', 'dusk': 'skyDusk', 'grey': 'skyGrey', 'gold': 'skyGold'}[SKY[0]]
    mb.box((0, y, 100), (1400, .2, 500), I[m])
    rr = random.Random(5)
    for k in range(14):                                                                  # soft cumulus banks above the horizon
        x = rr.uniform(-160, 160); zc = rr.uniform(6, 30)
        for q in range(4):
            mb.ico((x + q * rr.uniform(4, 9), y - 30 - k, zc + rr.uniform(-2, 3)), rr.uniform(5, 10), I['paintW' if SKY[0] in ('day', 'gold') else 'smokeL'], 2, sq=(1.6, .5, .7))


def life_ring(mb, I, x, y, z, R_=.36, r=.07):
    n = 16
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        mb.rod((x + R_ * math.cos(a0), y, z + R_ * math.sin(a0)), (x + R_ * math.cos(a1), y, z + R_ * math.sin(a1)), r, I['ringR' if (k // 2) % 2 else 'paintW'], 10)


def bismarck(mb, I, x, y, z, tilt=.45, s=1.0):
    """distant battleship rolling over, bow up, burning"""
    rr = random.Random(11)
    def P(px, py, pz):                                                                   # roll around the ship's long (x) axis + bow lift
        c, si = math.cos(tilt), math.sin(tilt); py2, pz2 = py * c - pz * si, py * si + pz * c
        return (x + px * s, y + py2 * s, z + pz2 * s + px * .08 * s)
    for k in range(18):                                                                  # hull as a row of slices
        px = -36 + k * 4; w = 8 * (1 - (abs(px) / 40) ** 3)
        mb.box(P(px, 0, -1), (4.2 * s, w * s, 6 * s), I['bisK'], rx=tilt)
    for px, h in ((-14, 4), (-6, 7), (2, 9), (10, 5), (18, 4)):
        mb.box(P(px, 0, 3 + h / 2), (5 * s, 5 * s, h * s), I['hullD'], rx=tilt)
    for px in (-24, -17, 17, 24):
        mb.box(P(px, 0, 3.2), (4 * s, 4 * s, 2 * s), I['hullD'], rx=tilt); mb.cyl(P(px + (3 if px > 0 else -3), 0, 3.4), .35 * s, 6 * s, I['bisK'], 8, rot=(0, math.pi / 2, 0))
    for k in range(26):                                                                  # smoke column leaning with the wind
        h = k * 2.2; mb.ico((x + 4 + h * .5 + rr.uniform(-2, 2), y + rr.uniform(-3, 3), z + 8 + h), (2.5 + k * .45) * s, I['smoke' if k < 14 else 'smokeL'], 2)
    for k in range(6):
        mb.ico((x + rr.uniform(-12, 14), y - 3, z + rr.uniform(2, 6)), rr.uniform(1.0, 2.0) * s, I['fireO'], 1)


# ------------------------------------------------------------------ destroyer deck
def build_deck(sc, M_, info):
    mb, I = kit('deck', M_, KEYS + ['iron', 'brass', 'glass', 'teak'])
    RY = 4.6
    mb.box((0, 1.0, -.05), (14, 7.4, .1), I['deckS'])
    mb.box((0, RY + .05, -1.6), (16, .12, 3.2), I['hullG']); mb.box((0, RY - .05, .02), (16, .1, .06), I['hullD'])        # ship side + toe rail
    for k in range(-8, 9):                                                               # guard rails: stanchions + 3 wires
        x = k * .9; mb.cyl((x, RY, .5), .025, 1.0, I['hullG'], 8)
    for z in (.36, .68, 1.0):
        mb.rod((-7.5, RY, z), (7.5, RY, z), .012, I['steel'])
    life_ring(mb, I, 1.7, RY - .06, .62)
    tx, ty = -2.3, 3.3                                                                   # 4.7in gun mount with shield
    mb.cyl((tx, ty, .15), .95, .3, I['hullD'], 24)
    mb.box((tx, ty - .1, .9), (1.6, 1.5, 1.2), I['hullG']); mb.box((tx, ty + .75, 1.2), (1.6, .3, .6), I['hullG'], rx=-.6)
    mb.cyl((tx, ty + 2.0, 1.05), .11, 3.0, I['hullD'], 12, r2=.08, rot=(math.pi / 2, 0, 0)); mb.cyl((tx, ty + 3.45, 1.05), .13, .2, I['hullD'], 12, rot=(math.pi / 2, 0, 0))
    bx, by = 3.1, 3.9                                                                    # bridge block + funnel + mast
    mb.box((bx, by, 1.3), (2.4, 2.6, 2.6), I['hullG']); mb.box((bx, by - .2, 3.0), (2.0, 2.0, .9), I['hullG'])
    for k in range(5):
        mb.box((bx - .8 + k * .4, by - 1.21, 3.1), (.28, .04, .3), I['glassW'])
    for k in range(3):
        mb.box((bx - .8 + k * .8, by - 1.31, 1.6), (.3, .02, .3), I['darkW'])                 # portholes
        mb.cyl((bx - .8 + k * .8, by - 1.32, 1.6), .16, .04, I['brass'], 14, rot=(math.pi / 2, 0, 0))
    mb.cyl((bx + .2, by + 1.6, 3.6), .75, 3.4, I['hullG'], 24, r2=.7); mb.cyl((bx + .2, by + 1.6, 5.2), .72, .3, I['black'], 24)
    mb.cyl((bx - .3, by, 6.0), .07, 5.0, I['hullD'], 8); mb.cyl((bx - .3, by, 7.4), .04, 2.2, I['hullD'], 6, rot=(0, math.pi / 2, 0))
    mb.rod((bx - .3, by, 8.4), (-6, RY, .9), .008, I['rope']); mb.rod((bx - .3, by, 8.4), (7, RY, .9), .008, I['rope'])
    mb.box((bx - 1.5, by - .3, 7.4), (.03, .6, .4), I['paintW']); mb.box((bx - 1.5, by - .3, 7.4), (.035, .6, .08), I['ringR']); mb.box((bx - 1.5, by - .3, 7.4), (.035, .08, .4), I['ringR'])
    for k in range(4):                                                                   # depth-charge rack
        mb.cyl((-.6 + k * .3, RY - .4, .22), .14, .36, I['black'], 16, rot=(0, math.pi / 2, 0))
    mb.box((-.15, RY - .4, .06), (1.3, .36, .06), I['hullD'])
    for x in (.9, 1.25):                                                                 # bollards + coiled line
        mb.cyl((x, RY - .45, .2), .1, .4, I['black'], 14); mb.cyl((x, RY - .45, .41), .13, .04, I['black'], 14)
    for k in range(4):
        mb.cyl((2.3, RY - .7, .03 + k * .04), .3 - k * .05, .04, I['rope'], 22)
    mb.cyl((-1.7, 3.6, .5), .16, 1.0, I['hullG'], 14); mb.ico((-1.7, 3.5, 1.05), .28, I['hullG'], 2, sq=(1, 1.3, 1))   # ventilator cowl
    mb.ico((-1.7, 3.3, 1.05), .18, I['black'], 1, sq=(1, .4, 1))
    mb.box((-1.6, .4, .12), (1.2, .9, .24), I['hullD']); mb.box((-1.6, .4, .25), (1.1, .8, .03), I['deckF'])          # hatch
    mb.box((5.6, 3.6, .3), (.6, .4, .6), I['paintY'])                                     # ready-use locker
    # ---- dense dressing: whaler on davits, Carley raft, ammo boxes, shell casings, signal flags, searchlight, ensign, hose reel
    wx_, wy_ = 2.5, 4.25
    for k in range(9):
        u = k / 8; L_ = 3.0; x = wx_ - L_ / 2 + L_ * u; bw = .75 * math.sin(math.pi * min(1, .08 + u * .92)) ** .6 + .05
        mb.box((x, wy_, 1.95), (L_ / 8 + .02, bw, .32), I['boatW']); mb.box((x, wy_, 1.7), (L_ / 8 + .02, bw * .62, .22), I['boatW']); mb.box((x, wy_, 1.56), (L_ / 8 + .02, bw * .25, .12), I['hullD'])
    mb.box((wx_, wy_, 2.12), (3.0, .82, .06), I['teak']); mb.box((wx_, wy_ - .3, 1.75), (3.0, .04, .1), I['ringR'])
    for x in (wx_ - 1.3, wx_ + 1.3):
        mb.rod((x, RY - .05, 0), (x, RY - .05, 2.6), .05, I['hullG']); mb.rod((x, RY - .05, 2.6), (x, wy_, 2.7), .05, I['hullG']); mb.rod((x, wy_, 2.7), (x, wy_, 2.1), .01, I['rope'])
    for k, (x, y, z) in enumerate(((-1.25, 3.8, .2), (-.85, 3.85, .2), (-1.05, 3.8, .55), (.35, 4.1, .2))):  # ammo boxes
        mb.box((x, y, z), (.38, .3, .34), I['olive']); mb.box((x, y - .155, z + .05), (.2, .02, .06), I['paintY'])
    for k in range(7):
        mb.cyl((.0 + .09 * k, 3.75 + .05 * (k % 2), .12), .035, .22, I['brass'], 10, rot=(math.pi / 2, 0, .4 * k))
    bunting(mb, I, (bx - .3, by, 8.3), (-4.5, RY, 1.0), n=18, sag=.7); bunting(mb, I, (bx - .3, by, 8.3), (6.5, RY, 1.0), n=14, sag=.5)
    mb.cyl((bx - .6, by - 1.0, 3.75), .3, .45, I['hullD'], 18, rot=(math.pi / 2, 0, 0)); mb.cyl((bx - .6, by - 1.24, 3.75), .26, .02, I['lampY'], 18, rot=(math.pi / 2, 0, 0))
    mb.cyl((-3.0, RY - .2, 1.3), .03, 2.6, I['hullD'], 8); mb.box((-2.65, RY - .2, 2.35), (.7, .02, .45), I['paintW'])     # white ensign
    mb.box((-2.65, RY - .21, 2.35), (.7, .025, .08), I['ringR']); mb.box((-2.55, RY - .21, 2.35), (.08, .025, .45), I['ringR']); mb.box((-2.87, RY - .215, 2.47), (.25, .03, .2), I['posterB'])
    mb.cyl((1.9, 3.5, .45), .3, .12, I['ringR'], 22, rot=(math.pi / 2, 0, 0)); mb.cyl((1.9, 3.5, .45), .22, .14, I['rope'], 22, rot=(math.pi / 2, 0, 0)); mb.box((1.9, 3.5, .18), (.1, .1, .36), I['ringR'])
    mb.cyl((-2.0, 4.0, .2), .14, .3, I['steel'], 14)                                    # bucket
    if SKY[0] == 'night':
        for x in (-2.0, 1.2, 3.6):
            mb.ico((x, RY - .3, 2.4 if x > 3 else 1.6), .07, I['lampR'], 1)
    sky_box(mb, I)
    if SINK[0]:
        bismarck(mb, I, -16, 150, -1.6, .5, 1.0)
    for x, y in ((60, 200), (-90, 230)):                                                 # distant escorts
        mb.box((x, y, -2), (16, 3, 3), I['hullD']); mb.box((x + 2, y, 1), (4, 2.5, 4), I['hullD'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='deck')
    if SKY[0] == 'night':
        L_ = bpy.data.lights.new('DeckRed', 'POINT'); L_.energy = 180; L_.color = (1, .35, .25); o = bpy.data.objects.new('DeckRed', L_); sc.collection.objects.link(o); o.location = (-1.0, 3.6, 2.2)
        L_ = bpy.data.lights.new('Moon', 'SUN'); L_.energy = 1.2; L_.color = (.55, .65, 1.0); o = bpy.data.objects.new('Moon', L_); sc.collection.objects.link(o); o.rotation_euler = (.9, 0, 2.6)
    sea_mesh(sc, M_, -3.0, RY + .2)
    info.update(rail=(0, RY, 1.0), ring=(1.7, RY - .06, .62), turret=(tx, ty, 1.4), gun=(tx, ty + 3.4, 1.05), bridge=(bx, by - 1.2, 2.5), funnel=(bx + .2, by + 1.6, 4.5),
                seaF=(0, 30, -3.0), seaM=(.3, 20, -3.0), seaC=(0, 16, -3.0), sea=(.8, 13, -3.0), sea2=(-1.6, 9, -3.0), seaL=(-3.5, 16, -3.0), bis=(-16, 150, 4), hatch=(-1.6, .4, .3), dc=(-.15, RY - .4, .35), sky=(0, 60, 12))


# ------------------------------------------------------------------ aircraft carrier flight deck
def build_carrier(sc, M_, info):
    mb, I = kit('carrier', M_, KEYS + ['iron', 'brass', 'glass', 'teak'])
    mb.box((0, 28, -.08), (22, 76, .16), I['deckF'])
    for k in range(16):                                                                  # centreline dashes + deck edge lines
        mb.box((0, -6 + k * 4.2, .005), (.25, 2.2, .01), I['paintW'])
    for s_ in (-1, 1):
        mb.box((s_ * 10.6, 28, .005), (.18, 76, .01), I['paintW'])
        for k in range(30):
            mb.cyl((s_ * 11.1, -8 + k * 2.4, .45), .02, .9, I['hullG'], 6)
        mb.rod((s_ * 11.1, -8, .9), (s_ * 11.1, 64, .9), .01, I['steel']); mb.box((s_ * 11.3, 28, -.9), (.3, 76, 1.8), I['hullG'])
    mb.box((0, 6, .002), (4.2, 4.2, .01), I['deckS'])                                     # lift + arrestor wires
    for y in (-2, -.5, 1.0):
        mb.rod((-8, y, .04), (8, y, .04), .02, I['steel'])
        for s_ in (-1, 1):
            mb.box((s_ * 8.1, y, .06), (.3, .3, .12), I['paintY'])
    ix, iy = 4.6, 17                                                                     # the island
    mb.box((ix, iy, 3.0), (2.6, 12, 6.0), I['hullG']); mb.box((ix, iy - 2, 6.8), (2.2, 6, 1.6), I['hullG'])
    for k in range(8):
        mb.box((ix - 1.31, iy - 4.5 + k * 1.2, 6.9), (.04, .7, .5), I['glassW'])
    mb.box((ix, iy + 3, 8.0), (2.4, 4.6, 4.0), I['hullG']); mb.box((ix, iy + 3, 10.1), (2.42, 4.62, .4), I['black'])
    mb.cyl((ix, iy - 4, 9.5), .1, 6, I['hullD'], 8); mb.cyl((ix, iy - 4, 11.8), .06, 3, I['hullD'], 6, rot=(0, math.pi / 2, 0))
    for k in range(4):
        mb.cyl((ix - 1.35, iy - 5 + k * 2.6, 1.4), .22, .05, I['brass'], 14, rot=(0, math.pi / 2, 0))
    mb.box((-4.5, 2.4, .35), (1.4, .8, .7), I['paintY'])                                  # deck tractor
    for s_ in (-1, 1):
        mb.cyl((-4.5 + s_ * .5, 2.4, .2), .22, .16, I['black'], 14, rot=(math.pi / 2, 0, 0))
    mb.box((-4.5, 2.1, .78), (.5, .1, .3), I['glassW'])
    for k, (x, y) in enumerate(((5.5, 3.5), (5.9, 4.1), (-6.2, 6.0))):                   # wheel chocks + fuel drums
        mb.cyl((x, y, .4), .3, .8, I['ringR' if k == 2 else 'hullD'], 16)
    bunting(mb, I, (ix, iy - 4, 12.2), (-10, 4, .9), n=26, sag=1.4); bunting(mb, I, (ix, iy - 4, 12.2), (11, 30, .9), n=16, sag=1.0)
    for k, (x, y) in enumerate(((-2.0, 3.8), (-1.6, 4.3), (2.4, 5.2), (2.8, 5.6), (-5.6, 8.0))):
        mb.box((x, y, .2), (.45, .35, .4), I['olive' if k % 2 else 'crate']); mb.box((x, y, .45), (.3, .25, .1), I['olive'])
    for k in range(6):
        mb.cyl((-1.1 + .1 * k, 2.6, .12), .04, .26, I['brass'], 10, rot=(math.pi / 2, 0, .6 * k))
    mb.box((-6.5, 12, .55), (1.0, 2.2, 1.0), I['ringR']); mb.cyl((-6.5, 12.6, .9), .45, 1.4, I['ringR'], 18, rot=(math.pi / 2, 0, 0))   # fuel bowser
    for y in (8, 14, 20):
        mb.box((-11.0, y, .7), (.6, .4, 1.2), I['lampY' if y == 14 else 'paintY'])
    sky_box(mb, I)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='carrier')
    sea_mesh(sc, M_, -14.0, -40, 320, 500, .35)
    import bmw_models as BMM
    p1 = BMM.place(BMM.make_plane('BipA'), (-4.0, 11.5, 0), math.pi + .5)
    p2 = BMM.place(BMM.make_plane('BipB'), (2.6, 20.0, 0), math.pi - .3)
    info.update(plane1=(-4.0, 11.5, 1.4), plane2=(2.6, 20.0, 1.6), island=(ix - 1.3, iy - 4, 2.0), lift=(0, 6, 0), tractor=(-4.5, 2.4, .7), edge=(10.6, 6, 0), sea=(-14, 30, -14), sky=(0, 60, 12))


# ------------------------------------------------------------------ sailors' home lounge, Belfast
def frame(mb, I, x, y, z, w, h, canvas='canvasS'):
    mb.box((x, y, z), (w, .04, h), I[canvas])
    for s_ in (-1, 1):
        mb.box((x + s_ * (w / 2 + .05), y - .03, z), (.1, .08, h + .2), I['gilt']); mb.box((x, y - .03, z + s_ * (h / 2 + .05)), (w + .2, .08, .1), I['gilt'])


def armchair(mb, I, x, y, m, rz=0):
    c, s_ = math.cos(rz), math.sin(rz)
    R = lambda dx, dy: (x + dx * c - dy * s_, y + dx * s_ + dy * c)
    mb.box((*R(0, 0), .28), (.9, .85, .4), I[m], rz=rz); mb.box((*R(0, .05), .52), (.7, .7, .12), I[m], rz=rz)
    mb.box((*R(0, .38), .8), (.9, .2, .8), I[m], rz=rz)
    for d in (-1, 1):
        mb.box((*R(d * .42, 0), .6), (.16, .85, .3), I[m], rz=rz)
    for dx in (-.35, .35):
        for dy in (-.3, .3):
            mb.cyl((*R(dx, dy), .05), .04, .1, I['teak2'], 8)


def build_home(sc, M_, info):
    w, d, h = G.ROOMS['home']
    TW.walls(sc, M_, w, d, h, 'carpetR', 'wallH', 'wallH', [(1.25, 2.55, 1.05, 2.35)], name='home', sky='skyGrey')
    mb, I = kit('home', M_, KEYS + ['teak', 'teak2', 'sheet', 'brass', 'glass', 'leather', 'iron'])
    mb.box((0, d - .08, .5), (w, .05, 1.0), I['teak2']); mb.box((0, d - .1, 1.02), (w, .06, .05), I['teak'])
    window(mb, I, 1.9, d, 1.7, 1.3, 1.3, 'glassW')
    fx = -1.5                                                                            # fireplace with a glow + mantel
    mb.box((fx, d - .25, .65), (1.6, .45, 1.3), I['stoneF']); mb.box((fx, d - .47, .42), (.8, .03, .6), I['black'])
    mb.box((fx, d - .44, .32), (.7, .1, .36), I['fireO']); mb.box((fx, d - .3, 1.34), (1.9, .6, .08), I['teak'])
    mb.box((fx, d - .5, .05), (1.4, .5, .08), I['stoneF'])
    mb.cyl((fx - .55, d - .3, 1.5), .08, .24, I['glass'], 12, rot=(0, math.pi / 2, 0)); mb.box((fx - .55, d - .3, 1.5), (.16, .03, .05), I['teak'])   # ship in a bottle
    mb.box((fx + .5, d - .3, 1.52), (.24, .12, .3), I['teak']); mb.cyl((fx + .5, d - .37, 1.56), .08, .02, I['sheet'], 16, rot=(math.pi / 2, 0, 0))   # clock
    frame(mb, I, fx, d - .1, 2.2, 1.1, .7)                                                # ship painting over the mantel
    mb.box((fx, d - .13, 2.1), (.9, .02, .12), I['hullD']); mb.box((fx + .1, d - .13, 2.25), (.08, .02, .3), I['hullD'])
    frame(mb, I, -3.0, d - .1, 1.8, .6, .8)
    props.text_into(mb, 'HOME FOR SAILORS', I['inkK'], (1.9, d - .1, 2.72), .13, kind='block', max_w=2.0)
    armchair(mb, I, -.25, 2.7, 'armR', .15); armchair(mb, I, -2.6, 2.4, 'armG', -.3)
    mb.box((-1.4, 2.2, .3), (.6, .6, .04), I['teak']); mb.cyl((-1.4, 2.2, .15), .04, .3, I['teak2'], 8)        # side table + mug + newspaper
    mb.cyl((-1.3, 2.1, .37), .05, .1, I['enamel'], 12); mb.box((-1.5, 2.3, .33), (.3, .22, .02), I['sheet'])
    mb.box((-1.6, 1.5, .005), (2.6, 1.6, .01), I['oilcl'])
    for k in range(3):                                                                   # coat hooks with caps + oilskins
        mb.cyl((2.9, d - .1, 1.85), .02, .12, I['brass'], 6, rot=(math.pi / 2, 0, 0))
    mb.cyl((2.9, d - .2, 1.75), .17, .08, I['paintW'], 16); mb.box((2.9, d - .2, 1.2), (.4, .1, .9), I['paintY'])
    for k in range(3):                                                                   # harbour outside: gantry cranes in the rain
        x = .8 + k * .9; mb.box((x, d + 6, 3), (.15, .15, 8), I['cran']); mb.box((x + .5, d + 6, 6.5), (1.4, .15, .15), I['cran'])
    mb.box((1.9, d + 9, 0), (12, 1, 3), I['hullD'])
    mb.box((-.9, 2.3, .006), (3.2, 2.0, .012), I['rugP'])
    bx_ = -3.2                                                                           # bookshelf
    mb.box((bx_, d - .3, 1.1), (.9, .4, 2.2), I['teak'])
    for r_ in range(4):
        mb.box((bx_, d - .32, .35 + r_ * .52), (.82, .36, .03), I['teak2'])
        for k in range(9):
            mb.box((bx_ - .36 + k * .09, d - .34, .5 + r_ * .52), (.07, .26, .26 + .04 * (k % 3)), I[('book1', 'book2', 'book3', 'book4')[(k + r_) % 4]])
    mb.box((.4, d - .1, 1.85), (.6, .03, .85), I['posterB']); props.text_into(mb, 'JOIN THE NAVY', I['paintW'], (.4, d - .12, 2.05), .07, kind='block', max_w=.55)
    mb.box((.4, d - .12, 1.6), (.35, .02, .3), I['paintW']); mb.box((.4, d - .13, 1.6), (.2, .02, .08), I['hullD'])
    mb.cyl((1.0, 3.7, .7), .02, 1.4, I['brass'], 8); mb.cyl((1.0, 3.7, 1.45), .22, .3, I['lampY'], 16, r2=.12)   # standard lamp
    mb.cyl((2.9, 3.9, .25), .2, .5, I['terra'] if 'terra' in I else I['shingle'], 14); mb.ico((2.9, 3.9, .75), .4, I['plant'], 2, sq=(1, 1, 1.2))
    mb.cyl((-3.0, d - .1, 1.85), .2, .06, I['brass'], 20, rot=(math.pi / 2, 0, 0)); mb.cyl((-3.0, d - .14, 1.85), .16, .02, I['sheet'], 20, rot=(math.pi / 2, 0, 0))
    mb.box((0, 2.3, h + .03), (w, d + 1, .06), I['trimW'])
    mb.rod((0, 2.3, h), (0, 2.3, 2.6), .01, I['black']); mb.ico((0, 2.3, 2.52), .14, I['bulb'], 2, sq=(1, 1, .7))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    L_ = bpy.data.lights.new('Fire', 'POINT'); L_.energy = 220; L_.color = (1, .55, .25); o = bpy.data.objects.new('Fire', L_); sc.collection.objects.link(o); o.location = (fx, d - .9, .5)
    L_ = bpy.data.lights.new('Lamp', 'POINT'); L_.energy = 120; L_.color = (1, .8, .55); o = bpy.data.objects.new('Lamp', L_); sc.collection.objects.link(o); o.location = (1.0, 3.5, 1.5)
    info.update(chair=(-.25, 2.65, .6), chair2=(-2.6, 2.4, .6), fire=(fx, d - .45, .4), mantel=(fx, d - .3, 1.4), window=(1.9, d, 1.7), painting=(fx, d - .1, 2.2), hooks=(2.9, d - .2, 1.7), table=(-1.4, 2.2, .35))


# ------------------------------------------------------------------ maritime museum gallery
def build_museum(sc, M_, info):
    w, d, h = G.ROOMS['museum']
    TW.walls(sc, M_, w, d, h, 'parq', 'wallR', 'wallR', [], name='museum', sky='skyGrey')
    mb, I = kit('museum', M_, KEYS + ['teak', 'teak2', 'sheet', 'brass', 'glass', 'iron'])
    mb.box((0, d - .08, .2), (w, .05, .4), I['teak2'])
    frame(mb, I, 0, d - .1, 1.95, 1.3, 1.6, 'canvasB')                                     # Sam's portrait (the cat is drawn in 2D)
    mb.box((0, d - .1, .98), (.8, .03, .16), I['brass']); props.text_into(mb, 'OSCAR - UNSINKABLE SAM', I['inkK'], (0, d - .12, .98), .045, kind='block', max_w=.75)
    for x in (-2.6, 2.6):
        frame(mb, I, x, d - .1, 1.9, 1.2, .8); mb.box((x, d - .13, 1.8), (.9, .02, .14), I['hullD']); mb.box((x - .1, d - .13, 1.98), (.1, .02, .26), I['hullD'])
    props.text_into(mb, 'MARITIME MUSEUM  GREENWICH', I['gilt'], (0, d - .1, 3.15), .2, kind='block', max_w=5.0)
    for x in (-1.1, 1.1):                                                                # brass stanchions + velvet rope
        mb.cyl((x, d - 1.0, .45), .03, .9, I['brass'], 10); mb.ico((x, d - 1.0, .92), .05, I['brass'], 1); mb.cyl((x, d - 1.0, .02), .16, .04, I['brass'], 16)
    mb.rod((-1.1, d - 1.0, .86), (0, d - 1.0, .7), .025, I['velvet']); mb.rod((0, d - 1.0, .7), (1.1, d - 1.0, .86), .025, I['velvet'])
    for x in (-3.0, 3.0):                                                                # glass cases with ship models
        mb.box((x, 2.6, .45), (.8, .8, .9), I['teak']); mb.box((x, 2.6, 1.25), (.78, .78, .7), I['glass'])
        mb.box((x, 2.6, 1.0), (.6, .14, .12), I['hullG']); mb.box((x, 2.6, 1.1), (.18, .1, .12), I['hullG']); mb.cyl((x + .05, 2.6, 1.22), .03, .14, I['hullD'], 8)
    for x, col in ((-3.5, 'canvasS'), (3.5, 'skyDusk')):
        frame(mb, I, x, d - .1, 2.4, .7, .9, col if col != 'skyDusk' else 'canvasS')
    wx_ = -1.6                                                                            # ship's wheel on the wall
    mb.cyl((wx_, d - .12, 2.6), .32, .06, I['wheelW'], 24, rot=(math.pi / 2, 0, 0)); mb.cyl((wx_, d - .12, 2.6), .25, .07, I['wallR'], 24, rot=(math.pi / 2, 0, 0)); mb.cyl((wx_, d - .16, 2.6), .07, .1, I['brass'], 12, rot=(math.pi / 2, 0, 0))
    for k in range(8):
        a = k * math.pi / 4; mb.rod((wx_, d - .14, 2.6), (wx_ + .42 * math.cos(a), d - .14, 2.6 + .42 * math.sin(a)), .025, I['wheelW'])
    mb.rod((1.7, d - .2, 2.9), (1.7, d - .2, 2.1), .05, I['iron']); mb.rod((1.3, d - .2, 2.25), (2.1, d - .2, 2.25), .04, I['iron'])   # anchor
    mb.rod((1.3, d - .2, 2.25), (1.4, d - .2, 2.0), .04, I['iron']); mb.rod((2.1, d - .2, 2.25), (2.0, d - .2, 2.0), .04, I['iron']); mb.cyl((1.7, d - .2, 2.95), .1, .04, I['iron'], 14, rot=(math.pi / 2, 0, 0))
    mb.cyl((-2.0, 3.6, .35), .2, 1.1, I['black'], 16, rot=(0, math.pi / 2, .3)); mb.box((-2.1, 3.6, .15), (.9, .5, .25), I['wheelW'])    # display cannon
    mb.box((0, 1.0, .005), (2.4, 4.0, .01), I['carpetR'])
    mb.box((0, 2.6, h + .03), (w, d + 1, .06), I['trimW'])
    for x in (-2.6, 0, 2.6):                                                             # picture lights
        mb.box((x, d - .2, 2.95 if x else 2.85), (.5, .1, .06), I['brass']); mb.box((x, d - .24, 2.92 if x else 2.82), (.44, .04, .03), I['bulb'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(portrait=(0, d - .1, 1.95), plaque=(0, d - .12, .98), frameL=(-2.6, d - .1, 1.9), frameR=(2.6, d - .1, 1.9), rope=(0, d - 1.0, .7), case=(-3.0, 2.6, 1.2), bench=(0, 1.2, .3), sky=(0, 2.6, 3.0))
