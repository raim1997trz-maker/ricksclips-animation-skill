"""Procedural sets for 'The Candy Bomber' (Berlin Airlift 1948 + an airshow decades later; Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  fence   - Tempelhof airfield fence: chain-link + barbed wire, grass verge, apron + runway, C-54 cargo planes (parked, taxiing, landing), flour sacks + truck,
            terminal building, bombed-out apartment blocks + rubble on the horizon   (1, 3, 4, 5, 6, 7, 8);  FEST[0] = airshow variant (9)
  street  - ruined Berlin street: cobbles, bombed facades, rubble, tram rails, a striped roadblock + sentry box; OPEN[0] lifts the barrier   (2)"""
import math
import rick_detail as RD, random, sys, os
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
OPEN = [False]
SKY = ['day']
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
        fireO=M.emissive_lamp(color=(255, 140, 50), strength=2.2), skyDusk=M.emissive_lamp(color=(214, 168, 160), strength=1.2), skyGrey=M.emissive_lamp(color=(170, 186, 200), strength=1.4), skyGold=M.emissive_lamp(color=(250, 190, 120), strength=1.4), skyG2=M.emissive_lamp(color=(236, 168, 150), strength=1.3), skyG3=M.emissive_lamp(color=(160, 150, 200), strength=1.2), skyD2=M.emissive_lamp(color=(170, 130, 170), strength=1.1), skyD3=M.emissive_lamp(color=(80, 80, 150), strength=1.0), skyB2=M.emissive_lamp(color=(110, 170, 236), strength=1.4), skyB3=M.emissive_lamp(color=(80, 140, 226), strength=1.3), skyY2=M.emissive_lamp(color=(150, 166, 184), strength=1.3),
        alu=G.solid((196, 200, 206), rough=.28, metal=.85, vary=.05, name='m_alu'), conc=G.tiles((178, 174, 166), (168, 164, 156), size=3.0, grout=(120, 118, 112), rough=.85, plane='floor', name='m_conc'),
        cobble=G.tiles((120, 112, 104), (104, 98, 92), size=.18, grout=(70, 66, 62), rough=.9, plane='floor', name='m_cobble'), ruin=G.bricks((150, 96, 76), (128, 82, 66), mortar=(190, 176, 160), name='m_ruin'),
        plaster=G.solid((196, 184, 160), rough=.9, vary=.18, micro=.6, name='m_plaster'), rubble=G.solid((150, 136, 120), rough=.95, vary=.25, micro=.7, name='m_rubble'), lime=G.solid((214, 204, 180), rough=.8, vary=.08, name='m_lime'),
        mowed=G.tiles((128, 176, 74), (106, 152, 62), size=1.6, grout=(118, 166, 70), rough=.9, plane='floor', coat=0, name='m_mowed'),
        sack=G.fabric((226, 216, 190), 'm_sack', 70), olive=G.solid((96, 104, 66), rough=.7, vary=.1, name='m_olive'), boatW=G.planks((236, 234, 226), (226, 224, 214), width=.12, length=4, rough=.5, plane='wall', name='m_boatW'),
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
    GR = {'day': ((150, 200, 244), (110, 170, 236), (70, 130, 222)), 'dusk': ((214, 168, 160), (170, 130, 170), (70, 70, 140)), 'grey': ((170, 186, 200), (150, 166, 184), (130, 146, 166)), 'gold': ((250, 190, 120), (236, 160, 150), (130, 140, 206))}
    for v, (c0, c1, c2) in GR.items():
        for i in range(8):
            u = i / 7; a, b, w = (c0, c1, u * 2) if u < .5 else (c1, c2, u * 2 - 1)
            M_['sk_%s%d' % (v, i)] = M.emissive_lamp(color=tuple(int(a[j] + (b[j] - a[j]) * w) for j in range(3)), strength=1.4 - .3 * u)
    return M_


KEYS = ['dirt', 'grassY', 'barnR', 'trimW', 'clapW', 'roofG', 'shingle', 'rail', 'stump', 'hay', 'steel', 'cliffR', 'cliffD', 'crownG', 'barkG', 'skyB', 'glassW', 'darkW',
        'lino', 'wallK', 'enamel', 'chrome', 'mint', 'oilcl', 'curtain', 'straw', 'crate', 'tileW', 'tileF', 'bench', 'chalk', 'chalkW', 'liquidG', 'liquidB', 'towel', 'brickS', 'brickY',
        'awnR', 'awnG', 'tentS', 'asphalt', 'walk', 'balR', 'balY', 'balB', 'flagY', 'flagR', 'flagB', 'bannerW', 'inkR', 'inkK', 'bulb', 'featherW', 'combR', 'white', 'black', 'rope',
        'sea', 'foam', 'hullG', 'hullD', 'deckS', 'deckF', 'paintW', 'paintY', 'ringR', 'bisK', 'smoke', 'smokeL', 'fireO', 'skyDusk', 'skyGrey', 'wallR', 'parq', 'gilt', 'canvasB', 'canvasS',
        'wallH', 'carpetR', 'stoneF', 'armG', 'armR', 'velvet', 'cran', 'skyGold', 'olive', 'boatW', 'raftO', 'lampY', 'lampR', 'book1', 'book2', 'book3', 'book4', 'rugP', 'plant', 'posterB', 'wheelW', 'alu', 'conc', 'cobble', 'ruin', 'plaster', 'rubble', 'lime', 'sack', 'mowed', 'skyG2', 'skyG3', 'skyD2', 'skyD3', 'skyB2', 'skyB3', 'skyY2'] + ['sk_%s%d' % (v, i) for v in ('day', 'dusk', 'grey', 'gold') for i in range(8)]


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
    m = {'day': ('skyB', 'skyB2', 'skyB3'), 'dusk': ('skyDusk', 'skyD2', 'skyD3'), 'grey': ('skyGrey', 'skyY2', 'skyY2'), 'gold': ('skyGold', 'skyG2', 'skyG3')}[SKY[0]]
    zs = [-10, 30, 55, 80, 110, 145, 190, 250, 400]
    for i in range(8):
        mb.box((0, y + i * .3, (zs[i] + zs[i + 1]) / 2), (1400, .2, zs[i + 1] - zs[i] + (0 if i < 7 else 0)), I['sk_%s%d' % (SKY[0], i)])
    for k in range(9):                                                                   # big near cumulus high in the frame (reads from low cameras)
        x = -120 + k * 30 + (k % 3) * 7; zc = 45 + (k * 37) % 50
        for q in range(5):
            mb.ico((x + q * 7, 190 - k, zc + (q % 2) * 4), 8 + (q * 3) % 6, I['paintW' if SKY[0] in ('day', 'gold') else 'smokeL'], 2, sq=(1.7, .5, .6))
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


# ------------------------------------------------------------------ C-54 cargo plane (4 engines, silver)
def c54(mb, I, x, y, z=0.0, rz=0.0, s=1.0, gear=True, roll=0.0):
    c, si = math.cos(rz), math.sin(rz)
    def P(lx, ly, lz):                      # local: +y nose, +x right wing, z up
        lx2, lz2 = lx * math.cos(roll) - lz * math.sin(roll), lx * math.sin(roll) + lz * math.cos(roll)
        return (x + (lx2 * c - ly * si) * s, y + (lx2 * si + ly * c) * s, z + lz2 * s)
    gz = 2.0 if gear else 0.0
    for k in range(15):                                                                   # fuselage slices
        ly = -12 + k * 1.75; r = 1.45 * (1 - (abs(ly - 1.5) / 14.5) ** 2.6) + .15
        mb.cyl(P(0, ly, gz + 1.0), r * s, 1.9 * s, I['alu'], 20, rot=(math.pi / 2, 0, rz))
    for k in range(9):
        mb.box(P(1.3, -6 + k * 1.6, gz + 1.35), (.05 * s, .35 * s, .35 * s), I['darkW'], rz=rz)
        mb.box(P(-1.3, -6 + k * 1.6, gz + 1.35), (.05 * s, .35 * s, .35 * s), I['darkW'], rz=rz)
    mb.box(P(0, 12.3, gz + 1.6), (1.4 * s, .8 * s, .5 * s), I['glassW'], rz=rz)
    mb.box(P(0, 1.0, gz + .7), (35 * s, 3.2 * s, .35 * s), I['alu'], rz=rz)               # wing + engines
    for ex in (-10.5, -5.5, 5.5, 10.5):
        mb.cyl(P(ex, 2.6, gz + .55), .7 * s, 3.4 * s, I['alu'], 16, r2=.55 * s, rot=(math.pi / 2, 0, rz))
        mb.cyl(P(ex, 4.4, gz + .55), .5 * s, .3 * s, I['black'], 16, rot=(math.pi / 2, 0, rz))
        for b in range(3):
            mb.box(P(ex, 4.65, gz + .55), (.16 * s, .06 * s, 2.2 * s), I['black'], rx=0, ry=b * 1.047 + .4, rz=rz)
    mb.box(P(0, -12.5, gz + 1.5), (11 * s, 2.2 * s, .2 * s), I['alu'], rz=rz)              # tailplane + fin
    mb.box(P(0, -12.8, gz + 3.6), (.25 * s, 3.0 * s, 4.2 * s), I['alu'], rz=rz)
    mb.box(P(0, -12.9, gz + 4.4), (.27 * s, 1.6 * s, .9 * s), I['inkK'], rz=rz)
    mb.box(P(-9, 1.0, gz + .9), (3.0 * s, 1.4 * s, .02 * s), I['posterB'], rz=rz); mb.box(P(9, 1.0, gz + .9), (3.0 * s, 1.4 * s, .02 * s), I['posterB'], rz=rz)
    mb.cyl(P(-9, 1.0, gz + .92), .55 * s, .02 * s, I['paintW'], 5, rot=(0, 0, rz)); mb.cyl(P(9, 1.0, gz + .92), .55 * s, .02 * s, I['paintW'], 5, rot=(0, 0, rz))
    if gear:
        for gx, gy_ in ((-5.5, 1.5), (5.5, 1.5), (0, 10.5)):
            mb.rod(P(gx, gy_, gz + .5), P(gx, gy_, .6), .12 * s, I['steel']); mb.cyl(P(gx, gy_, .55), .55 * s, .4 * s, I['black'], 16, rot=(0, math.pi / 2, rz))


def ruin_block(mb, I, x, y, w, h, seed=0, d=6.0):
    """bombed-out apartment block: brick shell, punched windows, broken roofline"""
    rr = random.Random(seed)
    mb.box((x, y + d / 2, h / 2), (w, d, h), I['ruin'])
    nx, nz = max(2, int(w / 1.6)), max(2, int(h / 3.0))
    for i in range(nx):
        for j in range(nz):
            wx_ = x - w / 2 + (i + .5) * w / nx; wz = 1.6 + j * 3.0
            if wz + 1 > h:
                continue
            mb.box((wx_, y - .02, wz), (.8, .1, 1.3), I['darkW' if rr.random() < .7 else 'inkK'])
    for k in range(int(w / 1.5)):                                                          # jagged broken top
        mb.box((x - w / 2 + .75 + k * 1.5, y + d / 2, h + rr.uniform(-2.5, .4)), (1.5, d, 1.0), I['ruin'])
    for k in range(5):
        mb.ico((x + rr.uniform(-w / 2, w / 2), y - 1.2, 0), rr.uniform(.8, 1.8), I['rubble'], 1, sq=(1.6, 1, .5))


def flour_sacks(mb, I, x, y, n=9, rz=0.0):
    for k in range(n):
        mb.box((x + (k % 3) * .62, y + (k // 3 % 2) * .5, .18 + (k // 6) * .36), (.6, .45, .34), I['sack'], rz=rz)
    mb.box((x + .62, y + .25, .02), (2.0, 1.2, .04), I['crate'])


# ------------------------------------------------------------------ Tempelhof fence (1948) / airshow (FEST)
def build_fence(sc, M_, info):
    mb, I = kit('fence', M_, KEYS + ['iron', 'brass', 'glass', 'teak'])
    fest = FEST[0]
    mb.box((0, 2.5, -.05), (40, 6, .1), I['mowed' if fest else 'dirt'])
    rr = random.Random(4)
    for k in range(70):                                                                    # grass tufts + stones + litter
        x, y = rr.uniform(-6, 6), rr.uniform(-1, 5)
        if rr.random() < .6:
            for b in range(6):
                a = b * 1.05 + rr.uniform(0, .5); mb.rod((x, y, 0), (x + .09 * math.cos(a), y + .09 * math.sin(a), rr.uniform(.12, .26)), .012, I['grassY'], 4)
        else:
            mb.ico((x, y, 0), rr.uniform(.04, .1), I['rubble'], 1, sq=(1.4, 1.1, .6))

    mb.box((0, 60, -.06), (200, 110, .1), I['grassY'])
    mb.box((0, 9, -.04), (60, 6, .1), I['conc']); mb.box((0, 26, -.04), (200, 14, .1), I['asphalt'])            # apron + runway
    for k in range(30):
        mb.box((-60 + k * 4.2, 26, .005), (2.4, .35, .01), I['paintW']); mb.cyl((-60 + k * 4.2, 18.7, .1), .12, .2, I['lampY' if k % 2 else 'paintY'], 10)
    FY = 5.4
    if not fest:                                                                           # chain-link fence + barbed wire
        for k in range(-10, 11):
            mb.cyl((k * 2.0, FY, 1.1), .045, 2.2, I['steel'], 8); mb.rod((k * 2.0, FY, 2.2), (k * 2.0, FY - .4, 2.6), .02, I['steel'])
        for z in (.05, 2.2):
            mb.rod((-20, FY, z), (20, FY, z), .025, I['steel'])
        for k in range(-80, 81):                                                           # diamond mesh
            x0 = k * .25; mb.rod((x0, FY, .05), (x0 + 2.15, FY, 2.2), .006, I['steel'], 4); mb.rod((x0, FY, .05), (x0 - 2.15, FY, 2.2), .006, I['steel'], 4)
        for zz in (2.35, 2.5):
            mb.rod((-20, FY - .25, zz), (20, FY - .25, zz), .01, I['iron'])
        mb.box((-3.2, FY - .05, 1.4), (1.0, .03, .6), I['paintW']); props.text_into(mb, 'US AIR FORCE', I['inkK'], (-3.2, FY - .07, 1.5), .1, kind='block', max_w=.9)
        props.text_into(mb, 'KEEP OUT', I['inkR'], (-3.2, FY - .07, 1.3), .1, kind='block', max_w=.9)
    else:                                                                                  # airshow: crowd barriers, bunting, tents
        for k in range(-6, 7):
            x = k * 1.3; mb.box((x, FY, .55), (1.2, .05, .04), I['steel']); mb.box((x, FY, .15), (1.2, .05, .04), I['steel'])
            for s_ in (-.55, .55):
                mb.rod((x + s_, FY, 0), (x + s_, FY, 1.0), .02, I['steel'])
        bunting(mb, I, (-9, FY + .5, 3.2), (0, FY + .5, 3.0), n=18, sag=.6); bunting(mb, I, (0, FY + .5, 3.0), (9, FY + .5, 3.2), n=18, sag=.6)
        for k, (x, y) in enumerate(((-7, 12), (7.5, 11), (-11, 16))):
            mb.box((x, y, 1.2), (3, 3, 2.4), I['tentS'] if k % 2 else I['awnR']); mb.cyl((x, y, 2.9), 2.2, 1.0, I['paintW'], 4, r2=.05, rot=(0, 0, .78))
    warm = SKY[0] in ('gold', 'dusk') or fest
    if not fest:                                                                           # Rick detail: posters on the fence, a newsstand, a lamp, litter
        for k, (px, args) in enumerate(((-2.2, ('AIRLIFT', 'BERLIN 1948', (40, 90, 170), (255, 214, 60), 'plane', 1)), (1.7, ('CARE', 'FOOD FOR BERLIN', (200, 60, 50), (255, 236, 190), 'bread', 2)),
                                        (3.4, ('FREEDOM', 'WEST BERLIN', (60, 130, 80), (255, 236, 120), 'star', 3)))):
            RD.decal(sc, RD.poster(*args), (px, FY - .07, 1.25 + .06 * (k % 2)), .62, .86, '-y', tilt=.04 * (k - 1), name='Poster')
        kx, ky = -2.9, 3.6                                                                 # newsstand kiosk
        mb.box((kx, ky, .9), (1.3, 1.0, 1.8), I['crate']); mb.box((kx, ky - .1, 1.95), (1.6, 1.3, .1), I['awnR'], rx=-.15)
        mb.box((kx + .05, ky - .52, .95), (1.1, .06, .7), I['darkW']); mb.box((kx + .05, ky - .6, .62), (1.2, .25, .06), I['crate'])
        RD.decal(sc, RD.sign('ZEITUNGEN', (36, 60, 120), (255, 230, 150)), (kx, ky - .66, 2.1), 1.5, .38, '-y', name='Sign')
        for j in range(4):
            RD.decal(sc, RD.newspaper(j, head=('BLOCKADE!', 'AIRLIFT!', 'NO COAL', 'CANDY?')[j]), (kx - .4 + j * .27, ky - .62, .68), .24, .32, '-y', tilt=.12 * (j % 2 - .5), name='News')
        RD.decal(sc, RD.poster('KINO', 'TONIGHT', (230, 190, 60), (180, 40, 40), 'face', 4), (kx + .66, ky, 1.1), .5, .7, '+x', name='Poster')
        RD.street_lamp(mb, I, sc, 2.5, 4.4, 3.3, .45, -1, 90 if warm else 0, lit=warm)
        RD.column(mb, I, sc, -1.75, 4.75, seed=1)
        for k, px in enumerate((-.55, .55, 1.25)):                                        # more posters right behind the cast, at head height
            P = RD.POSTERS[(k + 2) % 6]; RD.decal(sc, RD.poster(*P, seed=20 + k), (px, FY - .07, 1.35 + .08 * (k % 2)), .55, .76, '-y', tilt=.05 * (k - 1), name='Poster')
        mb.box((0, 4.75, .02), (40, 1.1, .05), I['cobble']); mb.box((0, 4.18, .05), (40, .12, .1), I['walk'])   # cobbled strip along the fence
        RD.decal(sc, RD.ground_marks(1), (.2, 2.2, .008), 4.2, 4.2, 'up', alpha=True, tilt=.15, name='Marks')
        RD.foreground(mb, I, 'crates', -2.0, .9, .3); RD.foreground(mb, I, 'drum', 1.95, 1.0); RD.foreground(mb, I, 'sacks', 1.4, 1.6, -.2)
        mb.box((2.0, 4.1, .25), (.5, .5, .5), I['crate']); mb.box((2.05, 4.1, .62), (.4, .4, .24), I['crate'], rz=.3); mb.cyl((2.6, 3.9, .35), .26, .7, I['olive'], 14)
        RD.litter(mb, I, sc, -2.4, 2.4, .4, 4.8, n=16, seed=5)
    else:
        RD.string_bulbs(mb, I, sc, (-6, FY + .4, 3.0), (6, FY + .4, 3.0), n=26, sag=.5, lights=4, energy=10)
        RD.decal(sc, RD.sign('TEMPELHOF AIRSHOW', (40, 90, 170), (255, 236, 150)), (0, FY + .3, 2.15), 2.6, .62, '-y', name='Sign')
        for k, (px, args) in enumerate(((-3.0, ('CANDY DROP', 'TODAY 3 PM', (200, 60, 50), (255, 236, 190), 'plane', 6)), (3.0, ('THANK YOU', 'UNCLE WIGGLY', (240, 190, 70), (200, 50, 50), 'heart', 7)))):
            RD.decal(sc, RD.poster(*args), (px, FY - .05, .9), .55, .76, '-y', name='Poster')
        RD.litter(mb, I, sc, -2.4, 2.4, .4, 4.8, n=6, seed=8, news_head='AIRSHOW')
        RD.column(mb, I, sc, -2.3, 4.6, seed=3)
        for k, (x, y, c) in enumerate(((-2.0, 1.0, 'tentS'), (2.1, 1.2, 'awnG'))):           # picnic stalls in the foreground
            mb.box((x, y, .45), (.9, .6, .9), I['crate']); mb.box((x, y - .1, 1.25), (1.1, .8, .06), I[c], rx=-.2)
            for j in range(4):
                mb.cyl((x - .3 + j * .2, y - .2, .95), .05, .12, I[('balR', 'balY', 'balB', 'flagR')[j]], 10)
        RD.foreground(mb, I, 'bike', 1.55, 2.0, .2)
    c54(mb, I, -4.5, 17.0, 0, 2.5, .62)                                                       # parked, nose toward camera
    c54(mb, I, -9, 48, 16, -1.35, .62, gear=False); c54(mb, I, 16, 80, 26, -1.5, .62, gear=False)   # airlift planes overhead
    if not fest:
        c54(mb, I, 9.0, 24.0, 0, 1.4, .62)                                                     # taxiing
        c54(mb, I, -30, 80, 9, -1.45, .62, gear=True, roll=.05)                                 # landing over the rubble
        c54(mb, I, 40, 130, 22, -1.5, .62, gear=False)
        flour_sacks(mb, I, -2.6, 9.4); flour_sacks(mb, I, -.4, 10.2, 6, .3)
        mb.box((4.6, 10.0, .9), (2.0, 4.2, 1.4), I['olive']); mb.box((4.6, 12.6, 1.0), (2.0, 1.4, 1.6), I['olive']); mb.box((4.6, 13.3, 1.4), (1.7, .05, .6), I['glassW'])   # truck
        for wx_ in (3.7, 5.5):
            for wy_ in (9.0, 12.4):
                mb.cyl((wx_, wy_, .45), .45, .3, I['black'], 16, rot=(0, math.pi / 2, 0))
        for k in range(12):                                                                    # Tempelhof terminal arc + bombed blocks
            a = -1.0 + k * .18; mb.box((60 * math.sin(a), 130 + 25 * (1 - math.cos(a)), 7), (11, 9, 14), I['lime'], rz=a)
        for k, (x, w, h) in enumerate(((-38, 14, 16), (-22, 10, 12), (26, 16, 18), (44, 12, 10))):
            ruin_block(mb, I, x, 95 + 8 * (k % 2), w, h, k)
    else:
        c54(mb, I, 6.5, 20.0, 0, 1.2, .62)
        for k in range(16):                                                                    # crowd silhouettes far side
            mb.cyl((-14 + k * 1.9, 30, .8), .25, 1.6, I[('book1', 'book2', 'book3', 'book4')[k % 4]], 10); mb.ico((-14 + k * 1.9, 30, 1.8), .22, I['plaster'], 1)
    for k in range(6):
        tree(mb, I, -25 + k * 10 + rr.uniform(-2, 2), 150, rr.uniform(6, 9), 3.0, k)
    sky_box(mb, I)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='fence')
    info.update(fence=(0, FY, 1.2), fly=(-9, 48, 17), plane=(-4.5, 17.0, 2.5), plane2=(9, 24, 2.5), sky=(0, 40, 14), skyL=(-4, 30, 9), skyR=(4, 30, 9), sacks=(-2.6, 9.4, .5), truck=(4.6, 10, 1.2), gate=(-3.2, FY, 1.4), ground=(0, 3.0, 0))


# ------------------------------------------------------------------ ruined street + roadblock
def build_street(sc, M_, info):
    mb, I = kit('street', M_, KEYS + ['iron', 'brass', 'glass', 'teak', 'teak2'])
    mb.box((0, 25, -.05), (12, 60, .1), I['cobble'])
    for s_ in (-1, 1):
        mb.box((s_ * 5.0, 25, .08), (2.0, 60, .16), I['walk'])
        for k in range(6):
            h = 10 + 4 * ((k + (s_ > 0)) % 3); y0 = 4 + k * 9; ruin_block(mb, I, s_ * 9.0, y0, 6.0, h, k * 3 + (s_ > 0), d=8)
            fx = s_ * 5.98
            for wy in range(4):
                for wz in range(int((h - 2) / 3)):
                    yy = y0 + 1.0 + wy * 2.0; zz = 3.6 + wz * 3.0
                    sd = (k * 7 + wy * 3 + wz * 5 + (s_ > 0)) % 5
                    if sd < 2 and y0 < 30:
                        RD.decal(sc, RD.window(sd * 10 + wy + wz, True), (fx - s_ * .04, yy, zz), .9, 1.4, '+x' if s_ < 0 else '-x', emit=2.2, name='WinLit')
                    else:
                        mb.box((fx, yy, zz), (.06, .9, 1.4), I['darkW' if (wy + wz + k) % 3 else 'inkK'])
                    mb.box((fx - s_ * .04, yy, zz - .78), (.14, 1.1, .1), I['lime'])
                    if (wy + wz) % 4 == 1:
                        mb.box((fx - s_ * .05, yy - .5, zz), (.05, .1, 1.5), I['teak2']); mb.box((fx - s_ * .05, yy + .5, zz), (.05, .1, 1.5), I['teak2'])
            mb.box((fx - s_ * .06, y0 + 4, 1.4), (.1, 7.6, 2.8), I['lime']); mb.box((fx - s_ * .09, y0 + 4, 1.2), (.06, 2.6, 1.8), I['teak2'])
    for x in (-.75, .75):
        mb.box((x, 25, .01), (.08, 60, .02), I['steel'])                                    # tram rails
    rr = random.Random(9)
    for k in range(14):
        mb.ico((rr.choice((-1, 1)) * rr.uniform(2.6, 4.2), rr.uniform(3, 30), 0), rr.uniform(.4, 1.1), I['rubble' if k % 3 else 'ruin'], 1, sq=(1.5, 1.2, .6))
    by_ = 6.0                                                                              # roadblock
    a = (1.2 if OPEN[0] else 0.0)
    mb.box((-3.1, by_, .55), (.3, .3, 1.1), I['paintW']); mb.box((-3.1, by_, 1.15), (.4, .4, .1), I['ringR'])
    for k in range(10):
        L_ = 6.0 / 10; u0, u1 = k * L_, (k + 1) * L_
        p0 = (-3.0 + u0 * math.cos(a), by_, 1.0 + u0 * math.sin(a)); p1 = (-3.0 + u1 * math.cos(a), by_, 1.0 + u1 * math.sin(a))
        mb.rod(p0, p1, .07, I['ringR' if k % 2 else 'paintW'], 10)
    mb.box((3.6, by_ + .6, 1.2), (1.2, 1.2, 2.4), I['olive']); mb.box((3.6, by_ + .6, 2.5), (1.5, 1.5, .2), I['olive']); mb.box((3.6, by_ - .01, 1.5), (.7, .05, .5), I['darkW'])   # sentry box
    for k in range(8):
        mb.box((-2.4 + k * .7, by_ + 1.2, .35), (.6, .6, .7), I['sack'])                          # sandbags
    mb.box((-1.5, by_ + .3, 2.4), (2.6, .06, .7), I['paintW']); mb.cyl((-2.6, by_ + .3, 1.2), .04, 2.4, I['iron'], 8); mb.cyl((-.4, by_ + .3, 1.2), .04, 2.4, I['iron'], 8)
    props.text_into(mb, 'SOVIET SECTOR', I['inkR'], (-1.5, by_ + .26, 2.52), .24, kind='block', max_w=2.4); props.text_into(mb, 'NO ENTRY', I['inkK'], (-1.5, by_ + .26, 2.2), .17, kind='block', max_w=2.4)
    for y in (3, 14, 26):
        mb.cyl((-3.8, y, 2.0), .06, 4.0, I['iron'], 8); mb.rod((-3.8, y, 4.0), (-3.2, y, 4.0), .04, I['iron']); mb.ico((-3.2, y, 3.85), .16, I['glassW'], 1)
    mb.box((2.8, 2.6, .3), (1.0, .7, .6), I['crate']); mb.box((2.7, 2.2, .75), (.5, .4, .3), I['crate'])   # handcart with junk
    for s_ in (-1, 1):
        mb.cyl((2.8 + s_ * .55, 2.6, .3), .3, .06, I['teak2'], 14, rot=(0, math.pi / 2, 0))
    mb.box((-3.95, 2.2, 1.6), (.06, 3.0, 2.6), I['lime']); mb.box((-3.9, 2.2, 1.2), (.06, 2.2, 1.6), I['darkW'])           # empty bakery
    for k in range(4):
        mb.box((-3.86, 1.5 + k * .45, .7 + (k % 2) * .5), (.04, .12, 1.8), I['teak2'], ry=.3 * (1 - 2 * (k % 2)))
    mb.box((-3.6, 2.2, 3.1), (.7, 3.2, .1), I['awnR'], ry=-.35); mb.box((-3.9, 2.2, 3.45), (.08, 2.6, .5), I['paintW']); props.text_into(mb, 'BAKERY', I['inkK'], (-3.84, 2.2, 3.47), .26, rot=(math.pi / 2, 0, math.pi / 2), kind='block', max_w=2.4)
    mb.box((-3.2, 1.2, .25), (.5, .5, .5), I['crate']); mb.cyl((-3.2, 1.2, .55), .25, .1, I['straw'], 16)
    if OPEN[0]:
        bunting(mb, I, (-6, 10, 5.0), (6, 10, 5.0), n=22, sag=1.0)
        RD.string_bulbs(mb, I, sc, (-6, 14, 4.6), (6, 14, 4.6), n=20, sag=.8, lights=3, energy=14)
    RD.decal(sc, RD.sign('BÄCKEREI', (170, 40, 40), (255, 236, 190)), (-3.82, 2.2, 3.47), 2.4, .5, '+x', name='Sign')
    RD.decal(sc, RD.sign('MILCH', (40, 110, 160), (255, 246, 210)), (5.86, 3.4, 3.2), 1.8, .45, '-x', name='Sign')
    for k, (px, py, f, args) in enumerate(((-5.86, 5.2, '+x', ('BROT?', 'NEIN', (230, 190, 60), (180, 40, 40), 'bread', 11)), (-5.86, 6.1, '+x', ('BERLIN', 'BLEIBT FREI', (40, 90, 170), (255, 214, 60), 'star', 12)),
                                        (5.86, 4.6, '-x', ('ACHTUNG', 'SECTOR', (200, 60, 50), (255, 236, 190), 'face', 13)))):
        RD.decal(sc, RD.poster(*args), (px, py, 1.5), .6, .84, f, tilt=.05 * (k - 1), name='Poster')
    RD.decal(sc, RD.window(77, True), (-3.86, 2.2, 1.2), 2.1, 1.5, '+x', emit=1.2, name='ShopLit')
    for s_ in (-1, 1):
        RD.street_lamp(mb, I, sc, s_ * 4.3, 3.4 + (s_ > 0) * 3, 3.8, .5, -s_, 90)
    for k in range(9):                                                                     # laundry across the street
        c = ('flagR', 'flagY', 'flagB', 'paintW', 'awnG')[k % 5]; x = -3.4 + k * .8
        mb.box((x, 9.0, 5.1 - .25 * math.sin(math.pi * (k + .5) / 9) - .25), (.42, .03, .5 + .1 * (k % 3)), I[c])
    mb.rod((-5.9, 9.0, 5.3), (0, 9.0, 4.95), .012, I['rope']); mb.rod((0, 9.0, 4.95), (5.9, 9.0, 5.3), .012, I['rope'])
    RD.decal(sc, RD.chalk(), (1.2, 2.2, .012), 1.0, 1.5, 'up', alpha=True, tilt=.2, name='Chalk')
    RD.litter(mb, I, sc, -2.8, 2.8, .4, 5.4, n=16, seed=9)
    RD.decal(sc, RD.ground_marks(4, puddle=True), (-.4, 2.0, .01), 3.0, 3.0, 'up', alpha=True, tilt=-.3, name='Marks')
    RD.column(mb, I, sc, -2.6, 5.2, seed=2)
    for k, px in enumerate((-.9, .6)):                                                     # posters on the roadblock hut + sandbag wall
        RD.decal(sc, RD.poster(*RD.POSTERS[(k + 3) % 6], seed=30 + k), (px, by_ + .88, .55), .45, .6, '-y', tilt=.06 * (k - .5), name='Poster')
    RD.decal(sc, RD.poster('STOP!', 'KONTROLLE', (200, 50, 40), (255, 240, 200), 'star', 33), (3.6, by_ - .02, 1.6), .55, .75, '-y', name='Poster')
    RD.foreground(mb, I, 'bike', -2.2, .9, -.2); RD.foreground(mb, I, 'milk', 1.7, 1.0); RD.foreground(mb, I, 'crates', 2.6, 1.8, .4)
    sky_box(mb, I)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(barrier=(0, by_, 1.0), sign=(-1.5, by_ + .3, 2.4), booth=(3.6, by_, 1.5), cart=(2.8, 2.6, .6), bakery=(-3.6, 1.6, .6), basket=(-3.2, 1.2, .6), rubble=(-3.0, 4.0, .4), sky=(0, 30, 10), street=(0, 14, 0))
