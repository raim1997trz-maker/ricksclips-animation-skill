"""Procedural sets for 'The Coffee House Bet' (London + Cambridge 1684-87; Blender 5, game look, Rick-density detail).
  coffee  - a 1680s London coffee house: beams, long tables + benches, candles, copper coffee pots, clay pipes, pinned news sheets, fire + kettle   (1, 2, 3, 9)
  study   - Newton's rooms at Trinity, Cambridge: piles of papers, books, prism + rainbow on the wall, telescope, candles, apple on the desk   (4, 5, 6)
  society - the Royal Society meeting room: portraits, mace, long table, a mountain of unsold 'HISTORY OF FISHES' + stuffed fish   (7)
  print   - a print shop: wooden press, type cases, sheets drying on lines, stacked books   (8)"""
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
        orangeF=G.solid((240, 140, 40), rough=.5, coat=.3, name='m_orangeF'), appleR=G.solid((200, 40, 40), rough=.35, coat=.6, name='m_appleR'), banana=G.solid((246, 206, 60), rough=.5, name='m_banana'),
        wicker=G.planks((196, 150, 90), (176, 132, 78), (212, 166, 100), width=.04, length=.3, rough=.8, plane='wall', name='m_wicker'), tileM=G.tiles((168, 156, 138), (104, 126, 138), size=.6, grout=(80, 82, 84), rough=.7, plane='floor', coat=.0, name='m_tileM'),
        fluo=M.emissive_lamp(color=(240, 248, 255), strength=5.0), redP=G.solid((210, 40, 40), rough=.35, coat=.5, name='m_redP'), lampG=G.solid((40, 110, 70), rough=.2, coat=.8, name='m_lampG'),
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
        'wallH', 'carpetR', 'stoneF', 'armG', 'armR', 'velvet', 'cran', 'skyGold', 'olive', 'boatW', 'raftO', 'lampY', 'lampR', 'book1', 'book2', 'book3', 'book4', 'rugP', 'plant', 'posterB', 'wheelW', 'alu', 'conc', 'cobble', 'ruin', 'plaster', 'rubble', 'lime', 'sack', 'mowed', 'orangeF', 'appleR', 'banana', 'wicker', 'tileM', 'fluo', 'redP', 'lampG', 'skyG2', 'skyG3', 'skyD2', 'skyD3', 'skyB2', 'skyB3', 'skyY2'] + ['sk_%s%d' % (v, i) for v in ('day', 'dusk', 'grey', 'gold') for i in range(8)]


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


# ================================================================== THE SHOPPING CART sets
G.ROOMS['store'] = (8.0, 6.6, 3.8); G.WIN['store'] = (2.7, 1.5, 1.3, 2.1)
G.ROOMS['office'] = (6.6, 4.8, 3.0); G.WIN['office'] = (1.6, 1.7, 1.6, 1.3)
G.ROOMS['mega'] = (13.0, 30.0, 5.5); G.WIN['mega'] = (0, 3.0, .5, .5)
PROD = ['balR', 'balY', 'balB', 'flagY', 'flagR', 'flagB', 'awnG', 'book1', 'book2', 'book3', 'book4', 'mint', 'orangeF', 'paintW', 'redP']


def goods(mb, I, x0, x1, y, z, depth=.3, seed=0, h=.24, face=-1):
    """one shelf row packed with cans (two-tone) and boxes (with a white band)"""
    r = random.Random(seed); x = x0
    while x < x1 - .06:
        k = r.random(); c = I[PROD[r.randrange(len(PROD))]]
        if k < .5:
            rr = r.uniform(.04, .06); hh = r.uniform(.1, .16)
            for j in range(2 if depth > .25 else 1):
                yy = y + face * (-.06 - j * .13)
                mb.cyl((x + rr, yy, z + hh / 2), rr, hh, c, 12); mb.cyl((x + rr, yy, z + hh * .55), rr + .003, hh * .35, I['paintW'], 12)
            x += rr * 2 + .012
        else:
            bw = r.uniform(.1, .2); bh = r.uniform(.14, h)
            mb.box((x + bw / 2, y - face * .1, z + bh / 2), (bw, depth * .8, bh), c, rz=r.uniform(-.04, .04)); mb.box((x + bw / 2, y + face * (depth * .4 - .1) + face * .003, z + bh * .6), (bw * .7, .004, bh * .22), I['paintW'])
            x += bw + .015


def shelf_unit(mb, I, x0, x1, y, rows=5, z0=.25, dz=.42, depth=.38, seed=0, face=-1, back=True):
    """wooden shelving against a wall (face=-1: products face -y)"""
    w = x1 - x0; xc = (x0 + x1) / 2; H = z0 + rows * dz + .1
    if back:
        mb.box((xc, y + face * -.2, H / 2), (w, .04, H), I['teak2'])
    for k in (x0, x1):
        mb.box((k, y, H / 2), (.05, depth, H), I['teak'])
    for r_ in range(rows):
        z = z0 + r_ * dz; mb.box((xc, y, z - .02), (w, depth, .03), I['teak']); mb.box((xc, y + face * depth / 2, z - .04), (w, .02, .06), I['paintW'])
        goods(mb, I, x0 + .04, x1 - .04, y, z, depth, seed * 11 + r_, face=face)


def cart37(mb, I, x, y, rz=0.0, s=1.0):
    """Goldman's 1937 folding-chair cart: a steel chair frame on four wheels, two wire baskets"""
    c, si = math.cos(rz), math.sin(rz)
    P = lambda lx, ly, lz: (x + (lx * c - ly * si) * s, y + (lx * si + ly * c) * s, lz * s)
    for lx in (-.22, .22):
        for ly in (-.25, .25):
            mb.rod(P(lx, ly, .1), P(lx, ly, .95 if ly > 0 else .6), .012, I['steel']); mb.cyl(P(lx, ly, .07), .07 * s, .04 * s, I['black'], 12, rot=(0, math.pi / 2, rz))
        mb.rod(P(lx, .25, .95), P(lx, .32, 1.05), .012, I['steel'])
    mb.rod(P(-.22, .32, 1.05), P(.22, .32, 1.05), .015, I['steel'])
    for z, d_ in ((.35, .46), (.72, .4)):
        mb.box(P(0, 0, z), (.42 * s, d_ * s, .02 * s), I['steel'], rz=rz)
        for k in range(5):
            lx = -.2 + k * .1; mb.rod(P(lx, -d_ / 2, z), P(lx, -d_ / 2, z + .18), .005, I['steel']); mb.rod(P(lx, d_ / 2, z), P(lx, d_ / 2, z + .18), .005, I['steel'])
        mb.rod(P(-.21, -d_ / 2, z + .18), P(.21, -d_ / 2, z + .18), .006, I['steel']); mb.rod(P(-.21, d_ / 2, z + .18), P(.21, d_ / 2, z + .18), .006, I['steel'])
        mb.rod(P(-.21, -d_ / 2, z + .18), P(-.21, d_ / 2, z + .18), .006, I['steel']); mb.rod(P(.21, -d_ / 2, z + .18), P(.21, d_ / 2, z + .18), .006, I['steel'])


def cart_now(mb, I, x, y, rz=0.0, s=1.0):
    """a modern wire cart: tapered basket, red handle, child seat flap, four casters"""
    c, si = math.cos(rz), math.sin(rz)
    P = lambda lx, ly, lz: (x + (lx * c - ly * si) * s, y + (lx * si + ly * c) * s, lz * s)
    for lx in (-.24, .24):
        for ly in (-.4, .4):
            mb.cyl(P(lx, ly, .06), .06 * s, .04 * s, I['black'], 12, rot=(0, math.pi / 2, rz))
        mb.rod(P(lx, -.4, .12), P(lx, .4, .12), .015, I['steel']); mb.rod(P(lx, .4, .12), P(lx * 1.1, .5, .95), .015, I['steel'])
    for k in range(9):                                                                     # basket wires
        u = k / 8; ly = -.45 + .9 * u
        mb.rod(P(-.26, ly, .45), P(-.29, ly, .95), .005, I['steel']); mb.rod(P(.26, ly, .45), P(.29, ly, .95), .005, I['steel'])
    for z in (.45, .7, .95):
        w = .26 + .03 * (z - .45) / .5
        for a, b in (((-w, -.45), (w, -.45)), ((w, -.45), (w, .45)), ((w, .45), (-w, .45)), ((-w, .45), (-w, -.45))):
            mb.rod(P(a[0], a[1], z), P(b[0], b[1], z), .006, I['steel'])
    mb.box(P(0, 0, .45), (.52 * s, .9 * s, .015 * s), I['steel'], rz=rz)
    mb.cyl(P(0, .55, 1.0), .03 * s, .62 * s, I['redP'], 12, rot=(0, math.pi / 2, rz))


def pendant(mb, I, sc, x, y, h, drop=.8, energy=60):
    mb.rod((x, y, h), (x, y, h - drop), .008, I['inkK']); mb.cyl((x, y, h - drop - .08), .26, .18, I['lampG'], 16, r2=.05)
    mb.ico((x, y, h - drop - .17), .07, I['bulb'], 2); RD.lamp_light(sc, (x, y, h - drop - .3), energy)


def fan(mb, I, x, y, h, a=0.0):
    mb.rod((x, y, h), (x, y, h - .4), .02, I['brass']); mb.cyl((x, y, h - .45), .1, .12, I['brass'], 14)
    for k in range(4):
        t = a + k * math.pi / 2; mb.box((x + .4 * math.cos(t), y + .4 * math.sin(t), h - .47), (.62, .13, .015), I['teak'], rz=t)


def fruit_bin(mb, I, x, y, kind, rz=0.0, seed=0):
    r = random.Random(seed)
    mb.box((x, y, .4), (.9, .6, .8), I['crate'], rz=rz); mb.box((x, y - .05, .86), (.9, .62, .12), I['crate'], rx=-.35, rz=rz)
    for k in range(26):
        px, py = x + r.uniform(-.38, .38), y + r.uniform(-.24, .2)
        if kind == 'banana':
            mb.ico((px, py, .9 + r.uniform(0, .08)), .05, I['banana'], 1, sq=(2.6, .9, .8))
        else:
            mb.ico((px, py, .9 + r.uniform(0, .1) - (py - y) * .3), .065, I['appleR' if kind == 'apple' else 'orangeF'], 1)
    RD.decal(bpy.context.scene, RD.sign({'apple': 'APPLES 5c', 'orange': 'ORANGES 3c', 'banana': 'BANANAS 2c'}[kind], (250, 240, 210), (180, 40, 40), W=480, H=160), (x, y - .32, .55), .6, .2, '-y', name='Price')


def build_store(sc, M_, info):
    w, d, h = G.ROOMS['store']
    TW.walls(sc, M_, w, d, h, 'lino', 'wallK', 'wallK', [(2.05, 3.35, 0, 2.6)], name='store', sky='skyB')
    mb, I = kit('store', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    shelf_unit(mb, I, -w / 2 + .1, 1.9, d - .3, rows=5, seed=1)                            # back wall shelves
    for s_ in (-1, 1):                                                                     # side wall shelves
        for k in range(3):
            y0 = .4 + k * 1.9; xs = s_ * (w / 2 - .3)
            mb.box((xs + s_ * .18, y0 + .9, 1.2), (.04, 1.8, 2.4), I['teak2'])
            for r_ in range(5):
                z = .25 + r_ * .42; mb.box((xs, y0 + .9, z - .02), (.38, 1.8, .03), I['teak'])
                rr = random.Random(k * 7 + r_ + (s_ > 0) * 50); yy = y0 + .05
                while yy < y0 + 1.75:
                    c = I[PROD[rr.randrange(len(PROD))]]; hh = rr.uniform(.12, .22)
                    if rr.random() < .5:
                        mb.cyl((xs, yy + .05, z + hh / 2), .05, hh, c, 12); mb.cyl((xs, yy + .05, z + hh * .55), .053, hh * .35, I['paintW'], 12); yy += .11
                    else:
                        bw = rr.uniform(.1, .18); mb.box((xs, yy + bw / 2, z + hh / 2), (.3, bw, hh), c); yy += bw + .01
    gy = 4.75                                                                              # middle gondola behind the cast
    mb.box((0, gy, .7), (5.2, .5, 1.4), I['teak2']); mb.box((0, gy, 1.42), (5.3, .56, .05), I['teak'])
    for r_ in range(3):
        z = .12 + r_ * .44; mb.box((0, gy - .27, z - .02), (5.2, .16, .03), I['teak']); goods(mb, I, -2.55, 2.55, gy - .3, z, .3, 70 + r_)
    goods(mb, I, -2.5, 2.5, gy, 1.45, .45, 80, h=.3)
    for k, (x, t, c1, c2) in enumerate(((-1.7, 'COFFEE 25c', (120, 60, 30), (255, 230, 170)), (0, 'FRESH BREAD', (200, 140, 50), (255, 246, 220)), (1.7, 'SOAP 5c', (40, 110, 170), (255, 255, 255)))):
        mb.rod((x, gy, 1.45), (x, gy, 2.05), .012, I['brass']); RD.decal(sc, RD.sign(t, c1, c2, W=600, H=200), (x, gy - .02, 2.15), .75, .25, '-y', name='Sign')
    RD.decal(sc, RD.sign('GROCERY & MEATS', (170, 40, 40), (255, 236, 190)), (-1.2, d - .07, 3.15), 3.6, .7, '-y', name='Sign')
    for k, (x, z, P) in enumerate(((-3.55, 2.75, ('FRESH BREAD', '10c A LOAF', (230, 190, 60), (180, 40, 40), 'bread')), (1.3, 3.15, ('BUY MORE!', 'SAVE MORE', (40, 90, 170), (255, 214, 60), 'star')),
                                   (3.2, 3.15, ('PIE SALE', 'SATURDAY', (200, 60, 50), (255, 236, 190), 'heart')))):
        RD.decal(sc, RD.poster(*P, seed=40 + k), (x, d - .08, z), .5, .7, '-y', tilt=.04 * (k - 1), name='Poster')
    RD.decal(sc, RD.poster('MILK', 'FRESH DAILY', (60, 130, 200), (255, 255, 255), 'star', 44), (-w / 2 + .1, 3.0, 2.9), .55, .75, '+x', name='Poster')
    RD.decal(sc, RD.poster('OPEN', '7 AM - 9 PM', (60, 130, 80), (255, 236, 120), 'star', 45), (w / 2 - .1, 2.2, 2.9), .55, .75, '-x', name='Poster')
    mb.box((2.7, d + .6, 1.3), (1.4, .1, 2.6), I['walk']); mb.box((2.7, d + 4, 2.5), (6, .5, 5), I['brickY'])    # street outside the door
    RD.decal(sc, RD.window(5, True), (1.4, d + 3.7, 1.8), .9, 1.3, '-y', emit=1.5, name='WinLit'); RD.decal(sc, RD.window(6, True), (4.0, d + 3.7, 1.8), .9, 1.3, '-y', emit=1.5, name='WinLit')
    for k in range(3):                                                                     # pendant lamps + fans
        pendant(mb, I, sc, -2.4 + k * 2.4, 2.6, h, .8, 70)
    fan(mb, I, -1.2, 3.6, h, .3); fan(mb, I, 1.2, 3.6, h, 1.0)
    cx = -3.0                                                                              # counter + till + candy jars (front left)
    mb.box((cx, 1.6, .5), (.9, 2.0, 1.0), I['teak']); mb.box((cx, 1.6, 1.02), (1.0, 2.1, .05), I['teak2'])
    mb.box((cx, 1.2, 1.25), (.45, .4, .4), I['brass']); mb.box((cx, 1.05, 1.5), (.4, .1, .15), I['inkK'])
    for k in range(3):
        mb.cyl((cx + .1, 1.9 + k * .25, 1.17), .09, .26, I['glass'], 14); mb.ico((cx + .1, 1.9 + k * .25, 1.12), .07, I[('balR', 'balY', 'mint')[k]], 1)
    fruit_bin(mb, I, 2.5, 1.3, 'apple', .25, 1); fruit_bin(mb, I, 3.15, 2.2, 'orange', .4, 2); fruit_bin(mb, I, -2.2, .9, 'banana', -.3, 3)
    for k in range(5):                                                                     # stack of wicker hand baskets by the door
        mb.box((3.1, 4.2, .15 + k * .13), (.5, .35, .2), I['wicker']); mb.rod((2.9, 4.2, .25 + k * .13), (3.3, 4.2, .25 + k * .13), .01, I['teak'])
    cart37(mb, I, 3.1, 3.4, -.6); cart37(mb, I, -3.2, 4.0, .9)
    mb.box((-1.5, d - .3 - .45, .02), (2.4, .4, .02), I['carpetR'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(gondola=(0, gy, 1.5), shelf=(0, d - .3, 1.4), door=(2.7, d, 1.3), counter=(cx, 1.4, 1.1), till=(cx, 1.2, 1.3), apples=(2.5, 1.3, .95), floor=(0, 2.5, 0), lamp=(0, 2.6, h - 1.0), baskets=(3.1, 4.2, .6), cart=(3.1, 3.4, .6))


def build_office(sc, M_, info):
    w, d, h = G.ROOMS['office']
    TW.walls(sc, M_, w, d, h, 'parq', 'wallH', 'wallH', [(.8, 2.4, 1.0, 2.4)], name='office', sky='skyD3')
    mb, I = kit('office', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    mb.box((0, d - .08, .5), (w, .05, 1.0), I['teak2']); mb.box((0, d - .1, 1.02), (w, .06, .05), I['teak'])
    mb.box((1.6, d - .02, 1.0), (1.7, .2, .06), I['teak']); mb.box((1.6, d + .02, 1.7), (.06, .05, 1.4), I['teak']); mb.box((1.6, d + .02, 1.7), (1.6, .05, .06), I['teak'])
    mb.box((1.6, d + 8, 3), (12, .5, 8), I['brickS'])                                       # night street outside with lit windows
    for k in range(4):
        RD.decal(sc, RD.window(20 + k, k != 2), (-.4 + k * 1.3, d + 7.7, 1.6 + (k % 2) * 1.6), .9, 1.3, '-y', emit=2.0, name='WinLit')
    dx = 1.15                                                                              # desk + green banker's lamp + papers + wheels
    mb.box((dx, 3.9, .74), (1.6, .8, .06), I['teak']); mb.box((dx - .7, 3.9, .36), (.1, .7, .72), I['teak2']); mb.box((dx + .7, 3.9, .36), (.1, .7, .72), I['teak2'])
    mb.box((dx, 3.55, .4), (1.4, .05, .6), I['teak2'])
    mb.cyl((dx + .45, 4.0, .78), .1, .04, I['brass'], 14); mb.rod((dx + .45, 4.0, .8), (dx + .45, 4.0, 1.05), .012, I['brass']); mb.cyl((dx + .45, 3.95, 1.08), .1, .14, I['lampG'], 14, rot=(math.pi / 2, 0, 0))
    mb.ico((dx + .45, 3.9, 1.04), .04, I['bulb'], 1); RD.lamp_light(sc, (dx + .45, 3.7, 1.0), 110)
    for k in range(3):
        mb.box((dx - .4 + k * .12, 3.85, .78 + k * .005), (.3, .4, .005), I['paintW'], rz=.2 * k)
    for k in range(3):
        mb.cyl((dx - .1 + k * .18, 3.75, .84), .07, .03, I['black'], 14, rot=(math.pi / 2, 0, 0))
    mb.cyl((dx + .1, 4.05, .82), .05, .12, I['enamel'], 12)
    RD.decal(sc, RD.newspaper(3, head='SALES DROP'), (dx - .25, 3.7, .775), .3, .4, 'up', tilt=.3, name='News')
    for k in range(4):                                                                     # stacked folding chairs against the wall
        x = -2.1 + k * .08
        mb.box((x, d - .25, .45), (.04, .42, .9), I['steel'], ry=.15); mb.box((x + .02, d - .35, .5), (.38, .03, .42), I['teak'], ry=.15)
    mb.box((-1.2, d - .3, .65), (.6, .5, 1.3), I['hullG']); mb.box((-1.4, d - .56, .35), (.5, .02, .3), I['hullD']); mb.box((-1.4, d - .56, .75), (.5, .02, .3), I['hullD']); mb.box((-1.4, d - .56, 1.15), (.5, .02, .3), I['hullD'])
    RD.decal(sc, RD.sign('JUNE 1937', (240, 236, 220), (180, 40, 40), W=500, H=200), (-.3, d - .1, 1.9), .6, .24, '-y', name='Cal')
    mb.box((-.3, d - .08, 1.55), (.6, .02, .5), I['paintW'])
    for k, (x, z, P) in enumerate(((-1.85, 2.15, ('HUMPTY', 'GROCERY', (200, 60, 50), (255, 236, 190), 'star')), (-.95, 2.3, ('SALES', '1937', (40, 90, 170), (255, 214, 60), 'face')))):
        RD.decal(sc, RD.poster(*P, seed=60 + k), (x, d - .08, z), .55, .75, '-y', name='Poster')
    mb.cyl((-3.0, 2.6, .9), .03, 1.8, I['teak'], 8); mb.cyl((-3.0, 2.6, 1.8), .15, .1, I['teak'], 8); mb.cyl((-3.0, 2.6, 1.75), .2, .06, I['inkK'], 14)   # coat rack with hat
    mb.cyl((-.3, d - .1, 2.45), .2, .06, I['teak'], 20, rot=(math.pi / 2, 0, 0)); mb.cyl((-.3, d - .14, 2.45), .16, .02, I['paintW'], 20, rot=(math.pi / 2, 0, 0))   # wall clock
    mb.rod((-.3, d - .16, 2.45), (-.3, d - .16, 2.56), .008, I['inkK']); mb.rod((-.3, d - .16, 2.45), (-.22, d - .16, 2.45), .008, I['inkK'])
    for k in range(3):                                                                     # framed photos
        frame(mb, I, 2.75, d - .1, 1.5 + k * .45, .34, .3) if 'frame' in globals() else mb.box((2.75, d - .09, 1.5 + k * .45), (.34, .03, .3), I['gilt'])
    mb.box((-2.0, 3.0, .35), (.5, .5, .7), I['crate']); mb.cyl((-2.0, 2.95, .72), .2, .05, I['black'], 16, rot=(math.pi / 2, 0, 0)); mb.cyl((-1.9, 3.1, .78), .17, .05, I['black'], 16, rot=(0, math.pi / 2, .4))   # crate of wheels
    RD.decal(sc, RD.rug(), (0, 2.6, .006), 2.4, 2.4, 'up', alpha=True, name='Rug')
    mb.rod((0, 2.4, h), (0, 2.4, 2.5), .008, I['inkK']); mb.ico((0, 2.4, 2.45), .09, I['bulb'], 2); RD.lamp_light(sc, (0, 2.4, 2.3), 140)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(desk=(dx, 3.9, .8), lamp=(dx + .45, 3.95, 1.05), chairs=(-2.5, d - .3, .6), window=(1.6, d, 1.7), floor=(0, 2.6, 0), cal=(-.4, d, 1.8))


def build_mega(sc, M_, info):
    w, d, h = G.ROOMS['mega']
    mb, I = kit('mega', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    mb.box((0, d / 2, -.05), (w + 1, d + 6, .1), I['tileM']); mb.box((0, d / 2, h + .05), (w + 1, d + 6, .1), I['paintW'])
    mb.box((-w / 2, d / 2, h / 2), (.15, d + 6, h), I['paintW']); mb.box((w / 2, d / 2, h / 2), (.15, d + 6, h), I['paintW']); mb.box((0, d + 2, h / 2), (w, .15, h), I['awnG'])
    for ax in (-4.6, -1.6, 1.6, 4.6):                                                      # long aisles toward the vanishing point
        for side in (-1, 1):
            shelf_unit(mb, I, -.0, 0, 0, rows=0) if False else None
        mb.box((ax, 5 + 11, 1.05), (.5, 22, 2.1), I['paintW'])
        for r_ in range(5):
            z = .15 + r_ * .4
            for side in (-1, 1):
                rr = random.Random(int(ax * 10) + r_ * 3 + side); yy = 5.2
                while yy < 26.8:
                    c = I[PROD[rr.randrange(len(PROD))]]; hh = rr.uniform(.14, .3); bw = rr.uniform(.12, .3)
                    mb.box((ax + side * .3, yy + bw / 2, z + hh / 2), (.12, bw, hh), c); yy += bw + .02
                mb.box((ax + side * .3, 16, z - .02), (.16, 22, .03), I['paintW'])
        RD.decal(sc, RD.sign('AISLE %d' % (int((ax + 4.6) / 3) + 1), (30, 110, 200), (255, 255, 255), W=600, H=200), (ax, 6.0, 3.6), 1.4, .45, '-y', name='Sign')
        mb.rod((ax, 6.0, h), (ax, 6.0, 3.85), .01, I['steel'])
        RD.decal(sc, RD.poster(*RD.POSTERS[int(ax + 5) % 6], seed=80 + int(ax)), (ax, 4.94, 1.2), .45, .6, '-y', name='Poster')
    for k in range(8):                                                                     # fluorescent strips
        y = 3 + k * 3.5
        for x in (-3.1, 0, 3.1):
            mb.box((x, y, h - .05), (.25, 2.4, .05), I['fluo'])
    for k in range(4):
        L_ = bpy.data.lights.new('Fluo', 'AREA'); L_.energy = 520; L_.size = 4; L_.color = (1, 1, .98); o = bpy.data.objects.new('Fluo', L_); sc.collection.objects.link(o); o.location = (0, 2 + k * 7, h - .2)
    for k in range(6):                                                                     # rows of nested carts
        cart_now(mb, I, -2.9 + k * .28, 1.6, math.pi / 2, .95)
    for k in range(5):
        cart_now(mb, I, 2.0 + k * .28, 2.0, math.pi / 2, .95)
    RD.decal(sc, RD.sign('SUPERMARKET', (200, 40, 40), (255, 255, 255)), (0, d + 1.9, 4.3), 6.0, 1.4, '-y', emit=.6, name='Sign')
    for k, (x, t) in enumerate(((-6.4, 'SALE 50%'), (6.4, 'FRESH'))):
        RD.decal(sc, RD.sign(t, (240, 200, 40), (200, 30, 30), W=600, H=300), (x + (.06 if x < 0 else -.06), 6, 3.2), 1.6, .8, '+x' if x < 0 else '-x', name='Sign')
    fruit_bin(mb, I, -2.6, 1.0, 'orange', .2, 9); fruit_bin(mb, I, 2.7, 1.2, 'apple', -.25, 10)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(aisle=(0, 15, 1.2), carts=(-2.2, 1.6, .6), carts2=(2.6, 2.0, .6), sign=(0, d, 4.3), floor=(0, 3, 0), far=(0, 26, 1.0))


# ================================================================== THE ARGUMENT sets
G.ROOMS['library'] = (6.6, 4.8, 3.2); G.WIN['library'] = (2.45, 1.75, 1.1, 1.5)
G.ROOMS['pub'] = (7.0, 5.2, 3.2); G.WIN['pub'] = (-2.6, 1.6, 1.2, 1.2)
G.ROOMS['facts'] = (6.6, 4.8, 3.0); G.WIN['facts'] = (2.3, 1.7, 1.4, 1.3)
BOOKC = ['book1', 'book2', 'book3', 'book4', 'redP', 'awnG', 'olive', 'flagB', 'carpetR', 'velvet']


def books(mb, I, x0, x1, y, z, h=.3, seed=0, face=-1, depth=.24):
    """one shelf row of book spines (facing -y), with the odd leaning book and gap"""
    r = random.Random(seed); x = x0
    while x < x1 - .04:
        if r.random() < .06:
            x += r.uniform(.05, .12); continue
        bw = r.uniform(.025, .07); bh = r.uniform(h * .6, h); c = I[BOOKC[r.randrange(len(BOOKC))]]
        lean = .25 if r.random() < .05 else 0
        mb.box((x + bw / 2, y, z + bh / 2), (bw, depth, bh), c, ry=lean)
        if r.random() < .5:
            mb.box((x + bw / 2, y + face * depth / 2 + face * .002, z + bh * .78), (bw * .9, .003, .012), I['gilt'])
        x += bw + .004


def bookcase(mb, I, x0, x1, y, rows=6, z0=.12, dz=.42, seed=0):
    w = x1 - x0; xc = (x0 + x1) / 2; H = z0 + rows * dz + .1
    mb.box((xc, y + .16, H / 2), (w, .04, H), I['teak2'])
    for k in (x0, x1):
        mb.box((k, y, H / 2), (.06, .34, H), I['teak'])
    mb.box((xc, y - .02, H + .04), (w + .12, .4, .1), I['teak'])
    for r_ in range(rows):
        z = z0 + r_ * dz; mb.box((xc, y, z - .02), (w, .34, .03), I['teak'])
        books(mb, I, x0 + .04, x1 - .04, y, z, h=dz * .8, seed=seed * 17 + r_)


def books_x(mb, I, x, y0, y1, z, h=.3, seed=0, face=1):
    r = random.Random(seed); y = y0
    while y < y1 - .04:
        bw = r.uniform(.025, .07); bh = r.uniform(h * .6, h); c = I[BOOKC[r.randrange(len(BOOKC))]]
        mb.box((x, y + bw / 2, z + bh / 2), (.24, bw, bh), c); y += bw + .004


def pint(mb, I, x, y, z, full=1.0):
    mb.cyl((x, y, z + .075 * full), .045, .15 * full, I['inkK'], 14, r2=.05); mb.cyl((x, y, z + .15 * full + .012), .05, .025, I['paintW'], 14)


def plover(mb, I, x, y, z, s=1.0, rz=0.0):
    """a stuffed golden plover: speckled gold back, black belly, little beak"""
    mb.ico((x, y, z), .09 * s, I['balY'], 2, sq=(1.5, .9, .9)); mb.ico((x + .03 * s, y - .02 * s, z - .02 * s), .07 * s, I['inkK'], 2, sq=(1.3, .8, .7))
    mb.ico((x + .13 * s, y, z + .06 * s), .05 * s, I['balY'], 2); mb.rod((x + .17 * s, y, z + .06 * s), (x + .22 * s, y, z + .055 * s), .008 * s, I['inkK'])
    mb.ico((x + .15 * s, y - .04 * s, z + .075 * s), .012 * s, I['inkK'], 1)
    for k in range(5):
        mb.ico((x - .04 * s + k * .03 * s, y - .06 * s, z + .05 * s), .012 * s, I['inkK'], 1)
    mb.rod((x, y, z - .08 * s), (x, y, z - .16 * s), .006, I['inkK'])


def reeds(mb, I, x0, x1, y0, y1, n, seed=0, hmax=1.4):
    r = random.Random(seed)
    for k in range(n):
        x, y = r.uniform(x0, x1), r.uniform(y0, y1); h = r.uniform(.5, hmax); dx = r.uniform(-.12, .12)
        mb.rod((x, y, 0), (x + dx, y + r.uniform(-.05, .05), h), .02, I[('olive', 'hay', 'grassY')[k % 3]])
        if k % 5 == 0:
            mb.cyl((x + dx, y, h - .02), .025, .14, I['shingle'], 8)


def build_marsh(sc, M_, info):
    mb, I = kit('marsh', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    mb.box((0, 15, -.05), (90, 70, .1), I['grassY'])
    rr = random.Random(5)
    for k in range(60):                                                                     # tufts
        x, y = rr.uniform(-9, 9), rr.uniform(-.5, 6)
        if abs(x) < 1.8 and 1.8 < y < 4.2:
            continue
        mb.ico((x, y, 0), rr.uniform(.12, .32), I[('grassY', 'olive', 'mowed')[k % 3]], 1, sq=(1.6, 1.2, .5))
    RD.decal(sc, RD.ground_marks(7, puddle=True), (.4, 2.4, .01), 3.4, 3.4, 'up', alpha=True, tilt=.4, name='Marks')
    mb.box((0, 10.5, -.02), (22, 7.0, .05), I['sea'])                                      # the pond
    for k in range(9):                                                                     # decoy ducks on the water
        x, y = rr.uniform(-7, 7), rr.uniform(8.0, 12.5)
        mb.ico((x, y, .05), .18, I[('hullD', 'teak', 'olive')[k % 3]], 2, sq=(1.6, .9, .7)); mb.ico((x + .2, y, .2), .08, I['awnG' if k % 2 else 'hullD'], 2)
    reeds(mb, I, -11, -1.8, 6.4, 7.6, 320, 1); reeds(mb, I, 1.6, 11, 6.4, 7.6, 320, 2); reeds(mb, I, -14, 14, 13.6, 15.4, 600, 3, 1.9)
    reeds(mb, I, -5.5, -3.0, .2, 2.0, 40, 4, 1.1); reeds(mb, I, 3.4, 5.6, .4, 2.2, 40, 5, 1.1)
    for k in range(9):                                                                     # wooden jetty into the pond
        mb.box((3.2, 7.2 + k * .32, .12), (1.1, .28, .05), I['rail'])
    for k in range(4):
        mb.cyl((2.7 + (k % 2) * 1.0, 7.4 + (k // 2) * 2.0, .0), .06, .5, I['stump'], 8)
    for k in range(14):                                                                    # dry-stone wall on the left
        x = -9.5 + k * .5
        for j in range(3):
            mb.box((x + (j % 2) * .2, 4.6, .18 + j * .26), (.48, .5, .26), I['stoneF'], rz=rr.uniform(-.1, .1))
    for k, (x, y, rz) in enumerate(((5.2, 4.4, .3), (5.9, 4.9, -.2), (5.5, 4.6, .1))):
        hay_bale(mb, I, x, y, 0 if k < 2 else .44, rz)
    mb.box((2.6, 1.6, .012), (1.6, 1.1, .02), I['carpetR'], rz=.25)                         # picnic: tartan blanket, hamper, flask, cups
    mb.box((2.3, 1.55, .17), (.55, .36, .3), I['wicker'], rz=.25); mb.box((2.3, 1.55, .34), (.57, .38, .04), I['wicker'], rz=.25)
    mb.cyl((2.9, 1.4, .14), .05, .26, I['steel'], 12); mb.cyl((3.05, 1.75, .05), .04, .08, I['enamel'], 12); mb.cyl((2.75, 1.9, .05), .04, .08, I['enamel'], 12)
    mb.cyl((-2.6, 2.4, .5), .06, 1.0, I['rail'], 8)                                       # signpost
    RD.decal(sc, RD.sign('NORTH SLOB', (240, 230, 200), (60, 50, 40), W=640, H=160), (-2.6, 2.33, 1.05), .7, .18, '-y', tilt=.05, name='Sign')
    RD.decal(sc, RD.sign('WEXFORD 6', (240, 230, 200), (60, 50, 40), W=640, H=160), (-2.6, 2.33, .82), .6, .15, '-y', tilt=-.06, name='Sign')
    mb.cyl((-3.4, 3.4, 1.1), .05, 2.2, I['iron'], 8); mb.box((-3.4, 3.4, 2.25), (.22, .22, .3), I['glass']); RD.lamp_light(sc, (-3.4, 3.2, 2.2), 60)
    hx, hy = 1.5, 30.0                                                                     # Georgian country house far back, lit windows
    mb.box((hx, hy, 4.0), (16, 6, 8), I['plaster']); mb.box((hx, hy, 8.6), (16.6, 6.4, 1.2), I['shingle'], rx=0)
    for s_ in (-1, 1):
        mb.box((hx + s_ * 6.5, hy, 9.6), (.8, .8, 2.0), I['brickS'])
    for k in range(7):
        for j in range(2):
            RD.decal(sc, RD.window(40 + k + j * 7, (k + j) % 3 != 1), (hx - 6 + k * 2, hy - 3.03, 2.2 + j * 3), 1.0, 1.5, '-y', emit=2.5, name='WinLit')
    mb.box((hx, hy - 3.1, 1.2), (1.4, .1, 2.4), I['teak2'])
    for k, (tx, ty, th) in enumerate(((-12, 24, 8), (-7, 27, 7), (11, 25, 8), (15, 29, 9), (-15, 31, 9), (7, 33, 7))):
        tree(mb, I, tx, ty, th, 2.8, k)
    for k in range(9):                                                                     # flock of birds against the sunset
        bx, bz = -6 + k * 1.4 + rr.uniform(-.4, .4), 13 + rr.uniform(-1.5, 1.5)
        for s_ in (-1, 1):
            mb.box((bx + s_ * .22, 38, bz + .08), (.46, .05, .06), I['inkK'], ry=s_ * .45)
    SKY[0] = 'gold'; sky_box(mb, I)
    for k in range(70):                                                                    # foreground reed clumps + wildflowers framing the shot
        x = rr.choice((-1, 1)) * rr.uniform(1.9, 4.5); y = rr.uniform(.0, 2.0)
        mb.rod((x, y, 0), (x + rr.uniform(-.15, .15), y, rr.uniform(.5, 1.2)), .016, I[('olive', 'hay', 'grassY')[k % 3]])
    for k in range(40):
        x, y = rr.uniform(-5, 5), rr.uniform(.2, 5.5)
        if abs(x) < 1.7 and 2.2 < y < 4.0:
            continue
        mb.rod((x, y, 0), (x, y, .18), .006, I['grassY']); mb.ico((x, y, .2), .035, I[('balY', 'paintW', 'redP', 'flagB')[k % 4]], 1)
    for k in range(5):
        mb.ico((rr.uniform(-4, 4), rr.uniform(4.0, 6.2), .0), rr.uniform(.25, .45), I['stoneF'], 1, sq=(1.3, 1, .6))
    tree(mb, I, -6.5, 8.5, 6.5, 2.4, 11); tree(mb, I, 7.0, 7.5, 6.0, 2.2, 12)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(pond=(0, 9.5, .1), house=(hx, hy - 3, 3), reeds=(-3, 6.8, .8), sky=(0, 40, 12), blanket=(2.6, 1.6, .1), wall=(-6, 4.6, .6), floor=(0, 2.5, 0), sign=(-2.6, 2.4, 1.0), lamp=(-3.4, 3.4, 2.2))


def build_library(sc, M_, info):
    w, d, h = G.ROOMS['library']
    TW.walls(sc, M_, w, d, h, 'parq', 'wallR', 'wallR', [(1.9, 3.0, 1.0, 2.5)], name='library', sky='skyD3')
    mb, I = kit('library', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    mb.box((2.45, d + 8, 3), (14, .5, 8), I['brickS'])
    for k in range(3):
        RD.decal(sc, RD.window(70 + k, k != 1), (1.6 + k * 1.2, d + 7.7, 1.8 + (k % 2) * 1.5), .9, 1.3, '-y', emit=2.0, name='WinLit')
    mb.box((2.45, d - .02, .98), (1.3, .2, .06), I['teak']); mb.box((2.45, d + .02, 1.75), (.05, .05, 1.5), I['teak']); mb.box((2.45, d + .02, 1.75), (1.1, .05, .05), I['teak'])
    mb.box((1.85, d - .1, 1.75), (.25, .06, 1.7), I['velvet']); mb.box((3.05, d - .1, 1.75), (.25, .06, 1.7), I['velvet'])
    bookcase(mb, I, -3.25, -1.05, d - .2, rows=7, dz=.4, seed=1); bookcase(mb, I, .85, 1.8, d - .2, rows=7, dz=.4, seed=2)
    fx = -.1                                                                               # fireplace + fire glow
    mb.box((fx, d - .25, .65), (1.6, .4, 1.3), I['stoneF']); mb.box((fx, d - .45, .5), (.9, .06, .8), I['inkK']); mb.box((fx, d - .5, 1.32), (1.9, .5, .08), I['teak'])
    for k in range(5):
        mb.ico((fx - .25 + k * .12, d - .5, .12 + (k % 2) * .05), .09, I['fireO'], 1, sq=(1, 1, 1.8))
    mb.box((fx, d - .5, .06), (.6, .25, .08), I['stump'])
    RD.lamp_light(sc, (fx, d - .9, .5), 70, rgb=(1.0, .5, .2), name='Fire')
    plover(mb, I, fx - .5, d - .5, 1.52, 1.4, 0)                                            # the stuffed golden plover on the mantel (!)
    for k in range(2):
        mb.cyl((fx + .4 + k * .25, d - .5, 1.45), .03, .2, I['brass'], 10); mb.ico((fx + .4 + k * .25, d - .5, 1.58), .025, I['bulb'], 1)
    mb.box((fx, d - .1, 2.25), (1.0, .05, .8), I['gilt']); RD.decal(sc, RD.poster('THE SQUIRE', 'EST. 1790', (90, 50, 40), (240, 214, 140), 'face', 91), (fx, d - .14, 2.25), .8, .62, '-y', name='Portrait')
    for k in range(5):
        books_x(mb, I, -w / 2 + .2, .8, d - .4, .12 + k * .4, h=.32, seed=40 + k)
    for k in range(6):
        mb.box((-w / 2 + .2, (.8 + d - .4) / 2, .1 + k * .4), (.3, d - 1.2, .03), I['teak'])
    RD.decal(sc, RD.rug(cols=((140, 40, 40), (200, 160, 70), (40, 70, 110), (120, 30, 30), (230, 210, 170))), (0, 2.6, .006), 2.6, 2.6, 'up', alpha=True, name='Rug')
    for x, rz in ((-2.3, .5), (2.3, -.5)):                                                  # armchairs
        mb.box((x, 2.3, .25), (.8, .8, .5), I['armR'], rz=rz); mb.box((x + math.sin(rz) * .35, 2.3 + .35 * math.cos(rz), .75), (.8, .18, .7), I['armR'], rz=rz)
        for s_ in (-1, 1):
            mb.box((x + s_ * .38 * math.cos(rz), 2.3 - s_ * .38 * math.sin(rz), .58), (.16, .78, .25), I['armR'], rz=rz)
    mb.cyl((-1.7, 3.1, .3), .25, .04, I['teak'], 16); mb.cyl((-1.7, 3.1, .15), .03, .3, I['teak'], 8)    # side table, lamp, whiskey glass
    mb.cyl((-1.7, 3.1, .45), .03, .26, I['brass'], 8); mb.cyl((-1.7, 3.1, .63), .14, .16, I['lampY'], 14, r2=.08); RD.lamp_light(sc, (-1.7, 3.0, .6), 70)
    for k in range(6):                                                                     # piles of pulled-out books on the floor
        for j in range(3 + k % 3):
            mb.box((-1.0 + k * .45 + (k % 2) * .1, 1.6 + (k % 3) * .25, .03 + j * .05), (.28, .2, .05), I[BOOKC[(k * 3 + j) % len(BOOKC)]], rz=.4 * ((j + k) % 3 - 1))
    for k in range(3):
        mb.box((.2 + k * .5, 2.2 - k * .2, .012), (.36, .26, .01), I['paintW'], rz=.6 * k)
    mb.rod((1.0, d - .45, 0), (1.2, d - .45, 2.9), .02, I['teak']); mb.rod((1.4, d - .45, 0), (1.6, d - .45, 2.9), .02, I['teak'])   # library ladder
    for k in range(8):
        z = .3 + k * .33; mb.rod((1.0 + z * .069, d - .45, z), (1.4 + z * .069, d - .45, z), .015, I['teak'])
    mb.cyl((2.6, 3.0, .35), .04, .7, I['teak'], 8); mb.ico((2.6, 3.0, .85), .2, I['sea'], 3); mb.ico((2.62, 2.92, .88), .1, I['grassY'], 2, sq=(1.3, .5, 1))   # globe
    mb.box((-3.0, 2.0, 1.0), (.45, .35, 2.0), I['teak2']); mb.cyl((-3.0, 1.82, 1.6), .15, .03, I['paintW'], 16, rot=(math.pi / 2, 0, 0))   # grandfather clock
    mb.rod((0, 2.4, h), (0, 2.4, 2.6), .01, I['brass'])
    for k in range(6):
        a = k * math.pi / 3; mb.rod((0, 2.4, 2.55), (.35 * math.cos(a), 2.4 + .35 * math.sin(a), 2.5), .01, I['brass']); mb.ico((.35 * math.cos(a), 2.4 + .35 * math.sin(a), 2.55), .04, I['bulb'], 1)
    RD.lamp_light(sc, (0, 2.4, 2.3), 150)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(fire=(fx, d - .5, .4), mantel=(fx, d - .5, 1.4), plover=(fx - .5, d - .5, 1.55), shelf=(-2.1, d - .2, 1.5), books=(.2, 1.8, .1), floor=(0, 2.6, 0), window=(2.45, d, 1.7), chair=(-2.3, 2.3, .5), lamp=(-1.7, 3.0, .6))


def build_pub(sc, M_, info):
    w, d, h = G.ROOMS['pub']
    TW.walls(sc, M_, w, d, h, 'parq', 'wallR', 'wallH', [(-3.2, -2.0, 1.0, 2.2)], name='pub', sky='skyD3')
    mb, I = kit('pub', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    mb.box((-2.6, d + 7, 3), (12, .5, 8), I['brickS'])
    for k in range(3):
        RD.decal(sc, RD.window(80 + k, True), (-4.0 + k * 1.3, d + 6.7, 1.8 + (k % 2) * 1.5), .9, 1.3, '-y', emit=2.0, name='WinLit')
    mb.box((-2.6, d - .02, .98), (1.3, .2, .06), I['teak']); mb.box((-2.6, d + .02, 1.6), (.05, .05, 1.2), I['teak']); mb.box((-2.6, d + .02, 1.6), (1.2, .05, .05), I['teak'])
    mb.box((0, d - .05, .55), (w, .05, 1.1), I['teak2']); mb.box((0, d - .08, 1.12), (w, .08, .05), I['teak'])
    by = d - 1.35; bx0, bx1 = -1.6, 2.4                                                     # the bar counter
    mb.box(((bx0 + bx1) / 2, by, .55), (bx1 - bx0, .55, 1.1), I['teak2']); mb.box(((bx0 + bx1) / 2, by - .02, 1.12), (bx1 - bx0 + .1, .65, .06), I['teak'])
    for k in range(int((bx1 - bx0) / .5)):
        mb.box((bx0 + .25 + k * .5, by - .29, .55), (.38, .02, .8), I['teak'])
    mb.rod((bx0, by - .4, .2), (bx1, by - .4, .2), .025, I['brass'])
    for k in range(4):                                                                     # beer taps
        x = -.6 + k * .45; mb.cyl((x, by, 1.25), .03, .24, I['brass'], 10); mb.box((x, by - .02, 1.48), (.05, .05, .18), I['inkK' if k % 2 else 'paintW'])
    for k, x in enumerate((-1.3, -1.1, .9, 1.4, 2.0)):
        pint(mb, I, x, by - .1, 1.15, 1.0 if k % 2 == 0 else .6)
    for r_ in range(3):                                                                    # back bar: shelves of bottles + mirror
        z = 1.35 + r_ * .42; mb.box((.4, d - .2, z - .02), (3.6, .3, .03), I['teak'])
        rr = random.Random(r_ + 7)
        for k in range(26):
            x = -1.35 + k * .135; c = I[('glass', 'liquidG', 'liquidB', 'balR', 'balY', 'awnG')[rr.randrange(6)]]
            hh = rr.uniform(.2, .3); mb.cyl((x, d - .2, z + hh / 2), .04, hh, c, 10); mb.cyl((x, d - .2, z + hh + .03), .012, .06, c, 8)
    mb.box((.4, d - .06, 2.3), (2.2, .03, .4), I['glass']); mb.box((.4, d - .05, 2.3), (2.35, .02, .5), I['gilt'])
    RD.decal(sc, RD.sign('THE GOLDEN PLOVER', (30, 60, 40), (240, 200, 90), W=900, H=180), (.4, d - .12, 2.82), 2.4, .42, '-y', emit=.3, name='Sign')
    for k in range(4):                                                                     # barrels
        x = -3.0 + (k % 2) * .62; z = .3 + (k // 2) * .55
        mb.cyl((x, d - .6, z), .3, .55, I['stump'], 16, rot=(math.pi / 2, 0, 0)); mb.cyl((x, d - .6, z), .31, .04, I['iron'], 16, rot=(math.pi / 2, 0, 0))
    dbx, dbz = 3.0, 1.75                                                                   # dartboard on the right wall
    for k, (r_, m) in enumerate(((.26, 'inkK'), (.23, 'awnG'), (.2, 'paintW'), (.14, 'redP'), (.1, 'paintW'), (.04, 'awnG'), (.015, 'redP'))):
        mb.cyl((dbx, d - .08 - k * .006, dbz), r_, .02, I[m], 24, rot=(math.pi / 2, 0, 0))
    for k in range(3):
        mb.rod((dbx - .05 + k * .05, d - .2, dbz + .05 - k * .04), (dbx - .05 + k * .05, d - .12, dbz + .05 - k * .04), .006, I['redP'])
    RD.decal(sc, RD.sign('QUIZ NIGHT', (30, 34, 30), (250, 250, 240), W=600, H=260), (dbx, d - .1, 1.05), .7, .3, '-y', name='Chalk')
    RD.decal(sc, RD.poster('STOUT', 'GOOD FOR YOU', (30, 30, 30), (240, 210, 120), 'heart', 92), (-1.4, d - .08, 2.4), .5, .7, '-y', name='Poster')
    RD.decal(sc, RD.poster('DARTS', 'FRIDAY', (170, 40, 40), (255, 236, 190), 'star', 93), (2.0, d - .08, 2.4), .45, .62, '-y', name='Poster')
    for k in range(5):                                                                     # stools
        x = bx0 + .3 + k * .8; mb.cyl((x, by - .65, .7), .17, .06, I['velvet'], 16); mb.cyl((x, by - .65, .35), .03, .7, I['brass'], 8)
    for (tx, ty) in ((-2.6, 1.6), (2.7, 1.4)):                                             # round tables with pints
        mb.cyl((tx, ty, .74), .4, .04, I['teak'], 20); mb.cyl((tx, ty, .37), .04, .74, I['iron'], 8); mb.cyl((tx, ty, .02), .2, .04, I['iron'], 12)
        pint(mb, I, tx - .12, ty, .76); pint(mb, I, tx + .14, ty + .1, .76, .5)
    for x in (-1.6, .4, 2.2):
        pendant(mb, I, sc, x, 2.8, h, .7, 70)
    if FEST[0]:                                                                            # Christmas: tree, bulbs, wreath, snowy window
        mb.cone = getattr(mb, 'cone', None)
        for k in range(4):
            mb.cyl((-2.1, 3.0, .5 + k * .42), .55 - k * .12, .5, I['crownG'], 14, r2=.4 - k * .1)
        for k in range(14):
            a = k * 2.4; rz_ = .3 + (k % 5) * .3; mb.ico((-2.1 + (.5 - rz_ * .2) * math.cos(a), 3.0 + (.5 - rz_ * .2) * math.sin(a), .5 + rz_), .05, I[('balR', 'balY', 'balB')[k % 3]], 1)
        mb.ico((-2.1, 3.0, 2.25), .09, I['balY'], 1); RD.lamp_light(sc, (-2.1, 2.6, 1.2), 50, rgb=(1, .8, .4))
        RD.string_bulbs(mb, I, sc, (-3.4, d - .1, 3.05), (3.4, d - .1, 3.05), n=26, sag=.35, lights=4, energy=10)
        mb.cyl((dbx - 1.0, d - .08, 2.5), .25, .06, I['crownG'], 20, rot=(math.pi / 2, 0, 0)); mb.ico((dbx - 1.0, d - .14, 2.3), .05, I['balR'], 1)
        for k in range(30):
            rr = random.Random(k); mb.box((-2.6 + rr.uniform(-.6, .6), d + .5, 1.0 + rr.uniform(0, 1.2)), (.03, .02, .03), I['paintW'])
    else:
        RD.string_bulbs(mb, I, sc, (-3.4, d - .1, 3.08), (3.4, d - .1, 3.08), n=18, sag=.25, lights=2, energy=8)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(bar=(.4, by, 1.15), taps=(0, by, 1.4), sign=(.4, d, 2.95), dart=(dbx, d, dbz), quiz=(dbx, d, 1.05), table=(-2.6, 1.6, .8), table2=(2.7, 1.4, .8), floor=(0, 2.6, 0), tree=(-2.1, 3.0, 1.2), shelf=(.4, d - .2, 1.8))


def build_facts(sc, M_, info):
    w, d, h = G.ROOMS['facts']
    TW.walls(sc, M_, w, d, h, 'parq', 'wallK', 'wallK', [(1.7, 2.9, 1.0, 2.4)], name='facts', sky='skyD3')
    mb, I = kit('facts', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    mb.box((2.3, d + 6, 3), (12, .5, 8), I['brickS'])                                       # London street outside
    for k in range(4):
        RD.decal(sc, RD.window(100 + k, k % 2 == 0), (1.0 + k * 1.1, d + 5.7, 1.6 + (k % 2) * 1.6), .8, 1.2, '-y', emit=1.5, name='WinLit')
    mb.box((2.3, d - .02, .98), (1.4, .2, .06), I['teak']); mb.box((2.3, d + .02, 1.7), (.05, .05, 1.4), I['teak']); mb.box((2.3, d + .02, 1.7), (1.2, .05, .05), I['teak'])
    for k in range(5):                                                                     # wall of filing cabinets
        x = -3.0 + k * .55; mb.box((x, d - .3, .7), (.52, .55, 1.4), I['hullG'])
        for j in range(4):
            mb.box((x, d - .58, .2 + j * .34), (.44, .02, .28), I['hullD']); mb.box((x, d - .6, .28 + j * .34), (.12, .03, .03), I['brass'])
            RD.decal(sc, RD.sign('ABCDEFGHIJKLMNOPQRST'[k * 4 + j], (240, 236, 220), (40, 40, 40), W=160, H=100), (x, d - .6, .36 + j * .34 - .16 + .12), .08, .05, '-y', name='Label')
    for k in range(8):                                                                     # card-index drawers on top
        mb.box((-3.0 + k * .32, d - .3, 1.55), (.3, .5, .3), I['teak']); mb.box((-3.0 + k * .32, d - .56, 1.55), (.1, .03, .04), I['brass'])
    mb.box((-.5, d - .06, 1.8), (1.6, .04, 1.1), I['stump'])                                 # pinboard full of facts
    for k, (x, z, t) in enumerate(((-1.0, 2.1, 'TALLEST?'), (-.2, 2.15, 'FASTEST?'), (-.6, 1.55, 'BIGGEST?'), (.05, 1.6, 'OLDEST?'))):
        RD.decal(sc, RD.sign(t, (250, 246, 230), (40, 40, 160), W=400, H=200), (x, d - .09, z), .42, .22, '-y', tilt=.08 * (k % 3 - 1), name='Note')
    for k in range(3):
        RD.decal(sc, RD.newspaper(10 + k, head=('RECORD!', 'FACTS', 'HOW FAR?')[k]), (-1.15 + k * .5, d - .09, 1.85 + (k % 2) * .05), .22, .3, '-y', tilt=.1 * (k - 1), name='News')
    mb.box((1.2, d - .06, 1.6), (.3, .03, 2.0), I['paintW'])                                 # height chart
    for k in range(11):
        mb.box((1.2 - .1 + (k % 2) * .03, d - .08, .7 + k * .2), (.12 - (k % 2) * .05, .01, .012), I['inkK'])
    mb.box((-2.2, 1.9, .74), (1.4, .8, .05), I['teak']); mb.box((.6, 2.4, .74), (1.4, .8, .05), I['teak'])   # two facing desks
    for dx_, dy_ in ((-2.2, 1.9), (.6, 2.4)):
        for s_ in (-1, 1):
            mb.box((dx_ + s_ * .65, dy_, .36), (.06, .74, .72), I['teak2'])
        mb.box((dx_, dy_ + .05, .86), (.42, .32, .16), I['darkW'], rx=-.15); mb.box((dx_, dy_ + .15, .98), (.4, .08, .1), I['inkK'])   # typewriter
        mb.box((dx_, dy_ - .1, .95), (.24, .005, .2), I['paintW'], rx=.3)
        for j in range(4):
            mb.box((dx_ - .5, dy_ + .1, .79 + j * .03), (.3, .38, .025), I['paintW'], rz=.15 * (j % 2))
        mb.box((dx_ + .5, dy_ + .15, .82), (.2, .12, .08), I['inkK']); mb.box((dx_ + .5, dy_ + .15, .9), (.26, .06, .05), I['inkK'])   # phone
        mb.cyl((dx_ + .5, dy_ - .1, .8), .05, .02, I['lampY'], 14)
        mb.rod((dx_ + .55, dy_ + .25, .77), (dx_ + .55, dy_ + .25, 1.15), .01, I['brass']); mb.cyl((dx_ + .5, dy_ + .2, 1.15), .1, .12, I['lampG'], 14, r2=.04)
        RD.lamp_light(sc, (dx_ + .5, dy_ + .1, 1.0), 40)
    mb.cyl((-3.0, 1.2, .35), .04, .7, I['teak'], 8); mb.ico((-3.0, 1.2, .85), .2, I['sea'], 3); mb.ico((-2.98, 1.12, .88), .1, I['grassY'], 2, sq=(1.3, .5, 1))   # globe
    for k in range(6):                                                                     # stacks of encyclopedias + boxes of index cards
        for j in range(4 + k % 3):
            mb.box((-.8 + k * .4, 1.2 + (k % 2) * .3, .04 + j * .07), (.3, .22, .07), I[BOOKC[(k + j) % len(BOOKC)]], rz=.2 * ((j + k) % 3 - 1))
    mb.cyl((2.8, 3.0, .9), .03, 1.8, I['teak'], 8)                                          # coat rack with TWO identical bowler hats
    for s_ in (-1, 1):
        mb.ico((2.8 + s_ * .18, 3.0, 1.75), .13, I['inkK'], 2, sq=(1, 1, .8)); mb.cyl((2.8 + s_ * .18, 3.0, 1.68), .2, .02, I['inkK'], 16)
    mb.cyl((-.5, d - .1, 2.6), .18, .05, I['teak'], 20, rot=(math.pi / 2, 0, 0)); mb.cyl((-.5, d - .13, 2.6), .15, .02, I['paintW'], 20, rot=(math.pi / 2, 0, 0))
    for x in (-1.6, 1.0):
        pendant(mb, I, sc, x, 2.4, h, .6, 60)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(cabinets=(-2.0, d - .3, 1.0), board=(-.5, d, 1.8), chart=(1.2, d, 1.6), desk=(-2.2, 1.9, .9), desk2=(.6, 2.4, .9), floor=(0, 2.4, 0), window=(2.3, d, 1.7), globe=(-3.0, 1.2, .85), hats=(2.8, 3.0, 1.75))


# ================================================================== THE COFFEE HOUSE BET sets
G.ROOMS['coffee'] = (7.0, 5.2, 3.0); G.WIN['coffee'] = (-2.4, 1.6, 1.0, 1.4)
G.ROOMS['study'] = (6.4, 4.8, 3.0); G.WIN['study'] = (2.2, 1.6, 1.1, 1.4)
G.ROOMS['society'] = (7.4, 5.4, 3.6); G.WIN['society'] = (2.6, 1.8, 1.2, 1.8)
G.ROOMS['printshop'] = (7.0, 5.0, 3.2); G.WIN['printshop'] = (2.4, 1.6, 1.2, 1.4)


def candle(mb, I, sc, x, y, z, light=0):
    mb.cyl((x, y, z + .01), .05, .02, I['brass'], 12); mb.cyl((x, y, z + .09), .02, .16, I['enamel'], 10); mb.ico((x, y, z + .19), .015, I['fireO'], 1, sq=(1, 1, 1.8))
    if light:
        RD.lamp_light(sc, (x, y - .05, z + .25), light)


def beams_ceiling(mb, I, w, d, h, n=5):
    for k in range(n):
        mb.box((0, .6 + k * (d - .6) / (n - 1), h - .12), (w, .22, .24), I['oldwood'] if 'oldwood' in I else I['teak2'])


def coffee_pot(mb, I, x, y, z, s=1.0):
    mb.cyl((x, y, z + .12 * s), .09 * s, .24 * s, I['brassR'] if 'brassR' in I else I['brass'], 14, r2=.06 * s); mb.cyl((x, y, z + .27 * s), .05 * s, .06 * s, I['brass'], 12)
    mb.rod((x + .07 * s, y, z + .1 * s), (x + .18 * s, y, z + .24 * s), .015 * s, I['brass']); mb.rod((x - .09 * s, y, z + .2 * s), (x - .14 * s, y, z + .1 * s), .015 * s, I['inkK'])


def papers(mb, I, x, y, z, n=8, seed=0, spread=.5):
    r = random.Random(seed)
    for k in range(n):
        mb.box((x + r.uniform(-spread, spread), y + r.uniform(-spread * .6, spread * .6), z + k * .004), (.21, .29, .003), I['paintW'], rz=r.uniform(-.8, .8))


def build_coffee(sc, M_, info):
    w, d, h = G.ROOMS['coffee']
    TW.walls(sc, M_, w, d, h, 'parq', 'plaster', 'plaster', [(-3.0, -1.8, 1.0, 2.3), (1.6, 2.5, 0, 2.2)], name='coffee', sky='skyD3')
    mb, I = kit('coffee', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    beams_ceiling(mb, I, w, d, h)
    for x in (-3.4, -1.2, 1.2, 3.4):                                                        # timber posts in the wall
        mb.box((x, d - .04, h / 2), (.2, .1, h), I['teak2'])
    mb.box((0, d - .05, .5), (w, .05, 1.0), I['teak2'])
    mb.box((-2.4, d + 6, 3), (12, .5, 8), I['brickS'])                                     # London street outside
    for k in range(3):
        RD.decal(sc, RD.window(120 + k, True), (-3.6 + k * 1.3, d + 5.7, 1.6 + (k % 2) * 1.4), .8, 1.2, '-y', emit=1.6, name='WinLit')
    for k in range(4):                                                                     # leaded window panes
        mb.box((-2.4, d, 1.0 + k * .43), (1.2, .04, .03), I['inkK'])
    for k in range(4):
        mb.box((-2.95 + k * .37, d, 1.65), (.03, .04, 1.3), I['inkK'])
    mb.box((2.05, d - .02, 1.1), (.85, .06, 2.2), I['teak2'])                                 # door
    fx = .1                                                                                # fireplace, kettle on a hook
    mb.box((fx, d - .3, .75), (1.5, .5, 1.5), I['brickS']); mb.box((fx, d - .5, .5), (.9, .1, .8), I['inkK']); mb.box((fx, d - .55, 1.52), (1.8, .5, .08), I['teak'])
    for k in range(4):
        mb.ico((fx - .2 + k * .13, d - .55, .14 + (k % 2) * .05), .09, I['fireO'], 1, sq=(1, 1, 1.8))
    RD.lamp_light(sc, (fx, d - .9, .5), 40, rgb=(1.0, .5, .2), name='Fire')
    mb.rod((fx, d - .55, .95), (fx, d - .55, .7), .01, I['iron']); coffee_pot(mb, I, fx, d - .55, .4, 1.4)
    for k in range(5):
        coffee_pot(mb, I, fx - .7 + k * .35, d - .55, 1.56, .8)
    RD.decal(sc, RD.sign('THE GRECIAN', (40, 30, 24), (230, 190, 90), W=720, H=180), (fx, d - .08, 2.25), 1.6, .4, '-y', emit=.2, name='Sign')
    for k, (x, z, t) in enumerate(((-1.0, 1.75, 'NEWS'), (-.75, 1.4, 'GAZETTE'), (1.0, 1.7, 'LONDON'), (1.25, 1.35, 'COMET!'))):   # pinned news sheets
        RD.decal(sc, RD.newspaper(20 + k, head=t), (x, d - .06, z), .3, .4, '-y', tilt=.12 * (k % 3 - 1), name='News')
    RD.decal(sc, RD.poster('PLANETS', 'ORBITS?', (30, 40, 90), (240, 210, 120), 'star', 121), (2.9, d - .06, 1.8), .5, .68, '-y', name='Poster')
    for (tx, ty, tw) in ((-1.9, 2.2, 1.6), (1.9, 2.6, 1.6), (0, 1.3, 1.4)):                   # long tables + benches, cups, pipes, candles
        mb.box((tx, ty, .74), (tw, .7, .06), I['teak']); mb.box((tx - tw / 2 + .1, ty, .36), (.08, .6, .72), I['teak2']); mb.box((tx + tw / 2 - .1, ty, .36), (.08, .6, .72), I['teak2'])
        for s_ in (-1, 1):
            mb.box((tx, ty + s_ * .55, .42), (tw, .25, .05), I['teak2']); mb.box((tx - tw / 2 + .15, ty + s_ * .55, .2), (.06, .2, .4), I['teak2']); mb.box((tx + tw / 2 - .15, ty + s_ * .55, .2), (.06, .2, .4), I['teak2'])
        for k in range(4):
            mb.cyl((tx - .5 + k * .33, ty + (.15 if k % 2 else -.15), .8), .04, .07, I['enamel'], 12); mb.cyl((tx - .5 + k * .33, ty + (.15 if k % 2 else -.15), .835), .033, .005, I['inkK'], 12)
        mb.rod((tx + .2, ty - .1, .78), (tx + .45, ty - .2, .79), .008, I['enamel']); mb.cyl((tx + .2, ty - .1, .8), .02, .04, I['enamel'], 8)
        candle(mb, I, sc, tx, ty + .05, .77, 12); coffee_pot(mb, I, tx - .3, ty + .2, .77)
        papers(mb, I, tx + .4, ty + .1, .775, 3, int(tx * 10 + 50), .2)
    mb.rod((0, 2.4, h), (0, 2.4, 2.4), .012, I['iron'])                                     # iron chandelier with candles
    for k in range(6):
        a = k * math.pi / 3; candle(mb, I, sc, .4 * math.cos(a), 2.4 + .4 * math.sin(a), 2.32, 0)
        mb.rod((0, 2.4, 2.35), (.4 * math.cos(a), 2.4 + .4 * math.sin(a), 2.32), .01, I['iron'])
    RD.lamp_light(sc, (0, 2.4, 2.2), 60)
    for k in range(3):                                                                     # sacks of coffee beans + barrel
        mb.ico((-3.0 + k * .4, d - .7, .25), .3, I['sack'], 2, sq=(1, .8, 1.1))
    mb.cyl((3.0, d - .6, .4), .3, .8, I['stump'], 16); mb.cyl((3.0, d - .6, .2), .31, .04, I['iron'], 16); mb.cyl((3.0, d - .6, .62), .31, .04, I['iron'], 16)
    mb.box((3.0, 1.6, .5), (.4, .4, 1.0), I['teak2']); mb.ico((3.0, 1.6, 1.08), .09, I['appleR'], 2)    # the apple bowl on a stand
    for k in range(5):
        mb.ico((2.9 + (k % 3) * .1, 1.55 + (k // 3) * .1, 1.1 + (k // 3) * .06), .05, I['appleR'], 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(fire=(fx, d - .5, .5), sign=(fx, d, 2.25), table=(-1.9, 2.2, .8), table2=(1.9, 2.6, .8), table3=(0, 1.3, .8), floor=(0, 2.4, 0), window=(-2.4, d, 1.6), door=(2.05, d, 1.1), apples=(3.0, 1.6, 1.1), news=(-.9, d, 1.6))


def build_study(sc, M_, info):
    w, d, h = G.ROOMS['study']
    TW.walls(sc, M_, w, d, h, 'parq', 'wallH', 'wallH', [(1.6, 2.8, 1.0, 2.4)], name='study', sky='skyB')
    mb, I = kit('study', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    beams_ceiling(mb, I, w, d, h, 4)
    mb.box((2.2, d + 7, 2), (14, .5, 6), I['stoneF'])                                       # Trinity's stone court outside
    for k in range(4):
        mb.box((-.2 + k * 1.4, d + 6.7, 2.2), (.6, .1, 1.2), I['glass'])
    mb.box((2.2, d - .02, .98), (1.3, .2, .06), I['teak']); mb.box((2.2, d + .02, 1.7), (.05, .05, 1.4), I['teak'])
    bookcase(mb, I, -3.05, -1.4, d - .2, rows=6, dz=.42, seed=5); bookcase(mb, I, .2, 1.4, d - .2, rows=6, dz=.42, seed=6)
    dx, dy = -.3, 2.9                                                                      # Newton's desk buried in papers
    mb.box((dx, dy, .74), (1.8, .8, .06), I['teak']); mb.box((dx - .8, dy, .36), (.1, .7, .72), I['teak2']); mb.box((dx + .8, dy, .36), (.1, .7, .72), I['teak2'])
    papers(mb, I, dx, dy, .775, 22, 3, .7)
    for k in range(3):
        candle(mb, I, sc, dx - .6 + k * .5, dy + .25, .77, 30 if k == 1 else 0)
    mb.cyl((dx + .55, dy - .1, .8), .04, .1, I['inkK'], 10); mb.rod((dx + .55, dy - .1, .82), (dx + .7, dy - .05, 1.0), .006, I['paintW'])   # ink + quill
    mb.ico((dx - .2, dy - .2, .82), .06, I['appleR'], 2)
    mb.box((dx + .2, dy - .05, .8), (.12, .12, .1), I['glass'], rx=.6, rz=.5)                 # the prism ...
    mb.box((-.6, d - .38, 1.85), (1.6, .05, 1.5), I['plaster'])                              # a plastered panel between the bookcases
    for k, m in enumerate(('redP', 'orangeF', 'balY', 'awnG', 'flagB', 'velvet')):       # ... and its rainbow on the wall
        mb.box((-.6, d - .42, 2.35 - k * .06), (1.0, .01, .06), I[m], ry=-.12)
    RD.decal(sc, RD.poster('COMET', '1682', (20, 30, 70), (250, 230, 140), 'star', 160), (-.95, d - .42, 1.55), .5, .7, '-y', name='Poster')
    RD.decal(sc, RD.poster('ORBITS', 'ELLIPSE?', (240, 236, 220), (60, 40, 30), 'face', 161), (-.3, d - .42, 1.55), .5, .7, '-y', name='Poster')
    mb.cyl((-2.2, 2.2, .4), .04, .8, I['teak'], 8); mb.ico((-2.2, 2.2, .95), .22, I['sea'], 3); mb.ico((-2.18, 2.12, .98), .1, I['grassY'], 2, sq=(1.3, .5, 1))
    for k in range(9):
        mb.ico((-1.2 + (k % 3) * .25, 1.2 + (k // 3) * .2, .04), .05, I['appleR'], 1)
    mb.rod((2.5, 3.2, 0), (2.5, 3.2, 1.1), .03, I['teak']); mb.rod((2.3, 3.0, 0), (2.5, 3.2, 1.1), .02, I['teak']); mb.rod((2.7, 3.0, 0), (2.5, 3.2, 1.1), .02, I['teak'])   # telescope on a tripod
    mb.cyl((2.5, 3.2, 1.25), .07, .9, I['brass'], 14, rot=(.9, 0, .6))
    for k in range(7):                                                                     # paper drifts on the floor
        papers(mb, I, -2.4 + k * .75, 1.5 + (k % 3) * .5, .01, 5, 70 + k, .3)
    for k in range(5):
        for j in range(3 + k % 3):
            mb.box((1.2 + (k % 2) * .4, 1.4 + k * .3, .03 + j * .05), (.28, .2, .05), I[BOOKC[(k * 3 + j) % len(BOOKC)]], rz=.4 * ((j + k) % 3 - 1))
    mb.box((-2.7, 1.6, .25), (.6, .6, .5), I['armR']); mb.box((-2.7, 1.9, .75), (.6, .12, .7), I['armR'])    # his chair
    mb.cyl((-1.6, d - .1, 2.3), .2, .05, I['teak'], 20, rot=(math.pi / 2, 0, 0)); mb.cyl((-1.6, d - .13, 2.3), .16, .02, I['paintW'], 20, rot=(math.pi / 2, 0, 0))
    mb.box((-1.6, d - .06, 1.6), (.4, .02, .5), I['paintW'])
    RD.decal(sc, RD.sign('F = ma ?', (250, 246, 230), (40, 40, 40), W=500, H=200), (-1.6, d - .08, 1.6), .38, .16, '-y', name='Note')
    RD.lamp_light(sc, (0, 2.0, 2.4), 50, rgb=(1, .85, .6))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(desk=(dx, dy, .8), apple=(dx - .2, dy - .2, .85), prism=(dx + .2, dy, .85), rainbow=(-1.0, d, 2.1), shelf=(-2.2, d - .2, 1.5), floor=(0, 2.4, 0), window=(2.2, d, 1.7), scope=(2.5, 3.2, 1.3), door=(-3.0, 1.0, 1.0))


def build_society(sc, M_, info):
    w, d, h = G.ROOMS['society']
    TW.walls(sc, M_, w, d, h, 'parq', 'wallR', 'wallR', [(2.1, 3.2, 1.0, 2.8)], name='society', sky='skyB')
    mb, I = kit('society', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    mb.box((0, d - .05, .55), (w, .05, 1.1), I['teak2']); mb.box((0, d - .08, 1.12), (w, .08, .05), I['teak'])
    mb.box((2.6, d + 7, 3), (14, .5, 8), I['brickS'])
    for k, (x, z, t, mo) in enumerate(((-2.6, 2.2, 'PRESIDENT', 'face'), (-1.2, 2.3, 'FOUNDER', 'face'), (.4, 2.3, 'PATRON', 'star'))):   # gilt portraits
        mb.box((x, d - .08, z), (.9, .05, 1.1), I['gilt']); RD.decal(sc, RD.poster(t, '1660', (70, 50, 40), (230, 200, 140), mo, 130 + k), (x, d - .12, z), .75, .95, '-y', name='Portrait')
    RD.decal(sc, RD.sign('ROYAL SOCIETY', (110, 30, 40), (240, 210, 120), W=900, H=180), (-1.0, d - .1, 3.15), 2.6, .5, '-y', emit=.2, name='Sign')
    mb.box((0, 2.9, .76), (3.4, 1.0, .06), I['teak']); mb.box((0, 2.9, .38), (3.2, .9, .7), I['velvet'])    # long table with green cloth
    mb.rod((-.8, 2.8, .82), (.4, 2.9, .82), .03, I['brass']); mb.ico((.45, 2.9, .82), .07, I['brass'], 2)      # the mace
    for k in range(4):
        candle(mb, I, sc, -1.3 + k * .85, 3.2, .79, 30 if k % 2 else 0)
    papers(mb, I, -.4, 2.7, .795, 6, 9, .5)
    for k in range(4):                                                                     # high-backed chairs
        x = -1.3 + k * .85; mb.box((x, 3.6, .45), (.5, .5, .06), I['teak2']); mb.box((x, 3.85, .95), (.5, .06, 1.0), I['armR'])
    rr = random.Random(4)                                                                  # a mountain of unsold fish books
    for k in range(84):                                                                    # ...piled on the table
        col = k % 6; row = k // 6
        mb.box((.0 + col * .28 + rr.uniform(-.03, .03), 2.75 + (row % 2) * .3, .84 + (row // 2) * .09), (.26, .3, .085), I['awnG' if k % 3 else 'flagB'], rz=rr.uniform(-.15, .15))
    for k in range(30):
        mb.box((-2.4 + (k % 5) * .3, 2.0 + (k // 10) * .32, .05 + ((k // 5) % 2) * .09), (.26, .3, .085), I['awnG' if k % 2 else 'flagB'], rz=rr.uniform(-.3, .3))
    RD.decal(sc, RD.sign('HISTORY OF FISHES', (40, 90, 70), (240, 230, 190), W=800, H=180), (.7, 2.58, 1.25), 1.5, .34, '-y', name='Sign')
    for k in range(3):                                                                     # stuffed fish on plaques
        x = 1.4 + k * .75; mb.box((x, d - .08, 1.75), (.6, .04, .3), I['teak'])
        mb.ico((x, d - .14, 1.75), .1, I[('steel', 'balY', 'awnG')[k]], 2, sq=(2.4, .6, 1.0)); mb.box((x - .26, d - .14, 1.75), (.08, .03, .16), I[('steel', 'balY', 'awnG')[k]], ry=.6)
    RD.decal(sc, RD.poster('FISHES', 'NEW!', (40, 110, 150), (250, 240, 200), 'heart', 140), (3.3, d - .08, 1.0), .5, .66, '-y', name='Poster')
    mb.rod((0, 2.6, h), (0, 2.6, 2.8), .012, I['brass'])
    for k in range(8):
        a = k * math.pi / 4; candle(mb, I, sc, .5 * math.cos(a), 2.6 + .5 * math.sin(a), 2.72, 0)
    RD.lamp_light(sc, (0, 2.6, 2.5), 90)
    mb.cyl((-3.1, 1.6, .5), .04, 1.0, I['teak'], 8); mb.ico((-3.1, 1.6, 1.1), .2, I['sea'], 3)    # globe
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(table=(0, 2.9, .8), mace=(0, 2.85, .85), fish=(.7, 2.8, 1.2), fishes=(2.2, d, 1.75), portraits=(-1.2, d, 2.3), sign=(-1.0, d, 3.15), floor=(0, 2.4, 0), window=(2.6, d, 1.9))


def build_printshop(sc, M_, info):
    w, d, h = G.ROOMS['printshop']
    TW.walls(sc, M_, w, d, h, 'parq', 'plaster', 'plaster', [(1.8, 3.0, 1.0, 2.4)], name='printshop', sky='skyB')
    mb, I = kit('printshop', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron'])
    beams_ceiling(mb, I, w, d, h, 4)
    mb.box((2.4, d + 6, 3), (12, .5, 8), I['brickS'])
    px, py = -1.0, 3.4                                                                     # the wooden hand press
    for s_ in (-1, 1):
        mb.box((px + s_ * .55, py, 1.0), (.18, .3, 2.0), I['teak2'])
    mb.box((px, py, 1.95), (1.3, .35, .2), I['teak2']); mb.box((px, py, 1.25), (.8, .4, .12), I['teak']); mb.rod((px, py, 1.85), (px, py, 1.32), .05, I['iron'])
    mb.box((px, py - .3, .75), (.9, 1.0, .1), I['teak']); mb.box((px, py - .3, .38), (.8, .9, .7), I['teak2'])
    mb.rod((px + .1, py, 1.6), (px + .7, py - .5, 1.55), .03, I['iron'])
    for k in range(2):                                                                     # type cases
        x = .8 + k * 1.0; mb.box((x, d - .4, .9), (.9, .5, .06), I['teak'], rx=-.4)
        for j in range(24):
            mb.box((x - .38 + (j % 8) * .11, d - .4 + (j // 8) * .1 - .1, .93 + (j // 8) * .04), (.09, .08, .01), I['inkK'])
        mb.box((x, d - .3, .45), (.8, .4, .9), I['teak2'])
    for row in range(2):                                                                   # printed sheets drying on lines
        y = 2.6 + row * .9; mb.rod((-3.3, y, 2.6), (3.3, y, 2.6), .006, I['inkK'])
        for k in range(10):
            x = -3.0 + k * .65 + (row % 2) * .3; mb.box((x, y, 2.45), (.42, .01, .3), I['paintW'])
            RD.decal(sc, RD.sign('PRINCIPIA' if (k + row) % 3 == 0 else 'LIBER I', (250, 248, 240), (30, 30, 30), W=500, H=160), (x, y - .01, 2.45), .36, .1, '-y', name='Sheet')
    for k in range(6):                                                                     # stacked finished books
        for j in range(5 + k % 3):
            mb.box((1.2 + (k % 3) * .45, 1.2 + (k // 3) * .45, .05 + j * .09), (.34, .26, .085), I['teak' if j % 2 else 'stump'], rz=.1 * ((j + k) % 3 - 1))
    mb.cyl((2.9, d - .6, .4), .3, .8, I['stump'], 16)
    for k in range(3):
        mb.cyl((2.4 + k * .2, d - .6, .1), .08, .2, I['inkK'], 12)
    RD.decal(sc, RD.poster('PRINTER', 'BOOKS', (120, 40, 30), (240, 220, 160), 'star', 150), (-2.8, d - .06, 1.8), .5, .7, '-y', name='Poster')
    RD.lamp_light(sc, (0, 2.0, 2.4), 60, rgb=(1, .85, .6))
    for x in (-1.0, 1.4):
        candle(mb, I, sc, x, d - .45, 1.0, 25)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(press=(px, py, 1.2), cases=(1.3, d - .4, 1.0), sheets=(0, 2.5, 2.4), books=(1.6, 1.4, .4), floor=(0, 2.4, 0), window=(2.4, d, 1.7))


# ================================================================== 1000 MILES IN 1000 HOURS sets
G.ROOMS['club'] = (7.0, 5.2, 3.3); G.WIN['club'] = (2.5, 1.7, 1.1, 1.6)
TALLY = ['MILE 1']
FINISH = [False]


def card_table(mb, I, sc, x, y, seed=0):
    r = random.Random(seed)
    mb.cyl((x, y, .74), .55, .05, I['teak'], 24); mb.cyl((x, y, .765), .5, .01, I['velvet'], 24); mb.cyl((x, y, .37), .06, .72, I['teak2'], 10)
    mb.cyl((x, y, .03), .3, .05, I['teak2'], 16)
    for k in range(5):                                                                     # cards
        mb.box((x + r.uniform(-.3, .3), y + r.uniform(-.25, .25), .775 + k * .002), (.07, .1, .003), I['paintW'], rz=r.uniform(-1, 1))
    for k in range(3):                                                                     # stacks of gold guineas
        cx, cy = x + r.uniform(-.3, .3), y + r.uniform(-.2, .2)
        for j in range(r.randint(3, 7)):
            mb.cyl((cx, cy, .78 + j * .012), .035, .011, I['gold'], 14)
    mb.cyl((x + .25, y + .2, .84), .025, .12, I['glass'], 12); mb.cyl((x + .25, y + .2, .81), .02, .05, I['beer'], 12)
    for a in (0, 2.1, 4.2):                                                                # chairs round it
        cx, cy = x + .8 * math.cos(a), y + .5 * math.sin(a)
        if cy < y - .1:
            continue
        mb.box((cx, cy, .44), (.42, .42, .06), I['teak2']); mb.box((cx, cy + .2, .8), (.42, .05, .7), I['leather'])


def wing_chair(mb, I, x, y, rz=0.0):
    c, s = math.cos(rz), math.sin(rz)
    P = lambda dx, dy: (x + dx * c - dy * s, y + dx * s + dy * c)
    mb.box((*P(0, 0), .25), (.8, .75, .5), I['leather'], rz=rz); mb.box((*P(0, .32), .85), (.8, .16, .9), I['leather'], rz=rz)
    for sx in (-1, 1):
        mb.box((*P(sx * .38, 0), .58), (.14, .72, .2), I['leather'], rz=rz); mb.box((*P(sx * .38, .28), 1.05), (.16, .2, .4), I['leather'], rz=rz)
    mb.box((*P(0, -.02), .52), (.62, .6, .08), I['velvet2'], rz=rz)


def tall_clock(mb, I, x, y):
    mb.box((x, y, 1.0), (.5, .35, 2.0), I['teak']); mb.box((x, y, 2.15), (.6, .4, .3), I['teak2']); mb.cyl((x, y - .18, 1.75), .18, .02, I['clockface'], 24, rot=(math.pi / 2, 0, 0))
    mb.rod((x, y - .2, 1.75), (x + .03, y - .2, 1.88), .008, I['inkK']); mb.rod((x, y - .2, 1.75), (x + .1, y - .2, 1.72), .008, I['inkK'])
    mb.box((x, y - .18, .9), (.3, .02, .8), I['glass']); mb.rod((x, y - .16, 1.25), (x, y - .16, .8), .006, I['brass']); mb.cyl((x, y - .16, .72), .07, .02, I['brass'], 16, rot=(math.pi / 2, 0, 0))


def build_club(sc, M_, info):
    w, d, h = G.ROOMS['club']
    M_['clubwall'] = G.stripes((52, 96, 66), (40, 78, 54), width=.12, name='g_clubwall'); M_['clubrug'] = G.carpet((82, 64, 50), name='g_clubrug'); M_['clubfloor'] = G.planks((120, 70, 40), (100, 58, 34), (134, 80, 46), name='g_clubfloor')
    TW.walls(sc, M_, w, d, h, 'clubfloor', 'clubwall', 'clubwall', [(1.95, 3.05, .9, 2.5)], name='club', sky='skyD3')
    mb, I = kit('club', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron', 'gold', 'leather', 'velvet', 'velvet2', 'clockface', 'marble', 'beer', 'parch', 'clubrug'])
    mb.box((0, d - .05, .5), (w, .06, 1.0), I['teak2']); mb.box((0, d - .09, 1.02), (w, .1, .06), I['teak']); mb.box((0, d - .08, h - .1), (w, .14, .2), I['gilt'])
    for x in (-3.0, -1.4, .6):                                                              # wainscot panels
        mb.box((x, d - .09, .5), (1.2, .03, .7), I['teak'])
    mb.box((2.5, d + 6, 3), (12, .5, 8), I['brickS'])                                       # night London through the window
    for k in range(4):
        RD.decal(sc, RD.window(160 + k, True), (1.6 + k * .7, d + 5.7, 1.4 + (k % 2) * 1.5), .5, .9, '-y', emit=2.0, name='WinLit')
    for k in range(3):
        mb.box((2.5, d, 1.1 + k * .5), (1.1, .04, .03), I['trimW'])
    mb.box((2.5, d, 1.7), (.03, .04, 1.6), I['trimW'])
    for s_ in (-1, 1):
        mb.box((2.5 + s_ * .75, d - .12, 1.6), (.35, .08, 2.4), I['curtain'])
    fx = -1.0                                                                               # marble fireplace + fire + mantel clock
    mb.box((fx, d - .25, .65), (1.7, .4, 1.3), I['marble']); mb.box((fx, d - .45, .45), (.9, .1, .75), I['inkK']); mb.box((fx, d - .45, 1.34), (2.0, .5, .08), I['marble'])
    for k in range(5):
        mb.ico((fx - .25 + k * .12, d - .5, .14 + (k % 2) * .05), .09, I['fireO'], 1, sq=(1, 1, 1.8))
    RD.lamp_light(sc, (fx, d - .9, .5), 20, rgb=(1.0, .5, .2), name='Fire')
    mb.box((fx, d - .45, 1.5), (.3, .14, .24), I['teak']); mb.cyl((fx, d - .53, 1.52), .08, .02, I['clockface'], 20, rot=(math.pi / 2, 0, 0))
    for s_ in (-1, 1):
        candle(mb, I, sc, fx + s_ * .7, d - .45, 1.38, 0)
    mb.box((fx, d - .09, 2.25), (1.3, .05, .9), I['gilt']); mb.box((fx, d - .12, 2.25), (1.15, .03, .75), I['mirror'] if 'mirror' in I else I['glass'])
    for k, (x, t, mo) in enumerate(((-2.4, 'FOUNDER', 'face'), (.55, 'CHAMPION', 'star'))):  # gilt portraits
        mb.box((x, d - .08, 2.15), (.8, .05, 1.0), I['gilt']); RD.decal(sc, RD.poster(t, '1764', (40, 60, 45), (230, 200, 140), mo, 170 + k), (x, d - .12, 2.15), .66, .86, '-y', name='Portrait')
    RD.decal(sc, RD.sign("GENTLEMEN'S CLUB", (30, 60, 40), (240, 210, 120), W=900, H=180), (-1.0, d - .1, 3.0), 2.4, .45, '-y', emit=.2, name='Sign')
    tall_clock(mb, I, 1.35, d - .3)
    mb.box((-2.6, 2.9, .55), (.5, .4, 1.1), I['teak2'])                                     # the betting book on a lectern
    mb.box((-2.6, 2.85, 1.14), (.62, .44, .06), I['teak'], rx=-.3); mb.box((-2.6, 2.83, 1.19), (.56, .38, .03), I['paintW'], rx=-.3); mb.rod((-2.45, 2.7, 1.2), (-2.3, 2.6, 1.42), .006, I['featherW'])
    RD.decal(sc, RD.sign('WAGERS 1809', (90, 30, 30), (250, 230, 180), W=640, H=160), (-2.6, 2.68, .85), .45, .12, '-y', name='Sign')
    card_table(mb, I, sc, -1.15, 3.7, 3); card_table(mb, I, sc, 1.2, 3.9, 4); 
    wing_chair(mb, I, -2.2, 3.4, .3); wing_chair(mb, I, 2.3, 3.3, -.3)
    mb.box((0, 2.6, .006), (3.6, 2.4, .012), I['clubrug'])
    mb.box((0, d / 2, h - .02), (w, d, .04), I['teak2'])
    for k in range(6):
        mb.box((-w / 2 + .6 + k * 1.16, d / 2, h - .12), (.12, d, .2), I['gilt'])
    for k in range(4):
        mb.box((0, .4 + k * 1.5, h - .12), (w, .12, .2), I['gilt'])
    RD.decal(sc, RD.poster('1000 MILES', '1000 HOURS?', (40, 40, 60), (250, 220, 120), 'star', 175), (.55, d - .07, 1.6), .55, .74, '-y', tilt=.05, name='Poster')
    mb.box((-.2, d - .3, .45), (.6, .35, .9), I['teak2']); mb.cyl((-.3, d - .3, 1.0), .06, .2, I['glass'], 12); mb.cyl((-.1, d - .3, .98), .04, .14, I['beer'], 12)   # drinks side table
    mb.rod((0, 2.4, h), (0, 2.4, 2.7), .012, I['brass'])                                     # brass chandelier
    for k in range(8):
        a = k * math.pi / 4; candle(mb, I, sc, .55 * math.cos(a), 2.4 + .55 * math.sin(a), 2.62, 0)
        mb.rod((0, 2.4, 2.65), (.55 * math.cos(a), 2.4 + .55 * math.sin(a), 2.62), .01, I['brass'])
    RD.lamp_light(sc, (0, 2.4, 2.4), 40)
    for x in (-3.3, 3.3):
        mb.cyl((x, d - .3, 1.8), .04, .3, I['brass'], 10); candle(mb, I, sc, x, d - .3, 1.95, 0)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(book=(-2.6, 2.85, 1.2), fire=(fx, d - .45, .5), table=(-1.15, 3.7, .8), table2=(1.2, 3.9, .8), clock=(1.35, d - .4, 1.75), sign=(-1.0, d, 3.0), floor=(0, 2.4, 0), window=(2.5, d, 1.7), poster=(1.5, d, 1.75))


def spectator(mb, I, x, y, seed):
    r = random.Random(seed); hh = r.uniform(1.35, 1.6)
    coat = ('flagB', 'redP', 'olive', 'inkK', 'teak2', 'velvet', 'awnG', 'paintY', 'purple', 'cream')[seed % 10]
    mb.cyl((x, y, hh * .32), .17, hh * .64, I[coat], 10, r2=.13)
    mb.cyl((x, y, hh * .08), .1, hh * .16, I['inkK'], 8)
    mb.ico((x, y, hh * .72), .13, I['cream'], 2)
    if seed % 3 == 0:
        mb.cyl((x, y, hh * .72 + .19), .1, .22, I['inkK'], 12); mb.cyl((x, y, hh * .72 + .09), .15, .015, I['inkK'], 14)
    elif seed % 3 == 1:
        mb.ico((x, y, hh * .72 + .07), .15, I[('straw', 'flagR', 'paintW')[seed % 3]], 1, sq=(1.1, 1.1, .6))
    for s_ in (-1, 1):
        mb.rod((x + s_ * .15, y, hh * .6), (x + s_ * .2, y, hh * .32), .035, I[coat])
    a = r.uniform(-.6, .6)
    if seed % 4 == 0:                                                                       # a waving arm
        mb.rod((x + .15, y, hh * .55), (x + .3, y, hh * .9 + a * .1), .035, I[coat])


def lantern_post(mb, I, sc, x, y, night):
    mb.cyl((x, y, .9), .04, 1.8, I['teak2'], 8); mb.rod((x, y, 1.8), (x + .25, y, 1.8), .025, I['iron'])
    mb.box((x + .25, y, 1.62), (.14, .14, .2), I['lampY'] if night else I['glass']); mb.box((x + .25, y, 1.74), (.18, .18, .04), I['iron'])
    if night:
        RD.lamp_light(sc, (x + .25, y - .1, 1.6), 70)


def build_heath(sc, M_, info):
    night = SKY[0] == 'night'
    mb, I = kit('heath', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron', 'gold', 'turf', 'field', 'thatch', 'horse', 'cream', 'purple', 'velvet', 'leather'])
    mb.box((0, 25, -.05), (120, 80, .1), I['grassY'])
    mb.box((0, 2.6, .005), (40, 1.5, .01), I['dirt'])                                       # the walking track (one mile up and back)
    rr = random.Random(7)
    RD.decal(sc, RD.ground_marks(3, puddle=True), (-.6, 2.6, .012), 3.0, 1.4, 'up', alpha=True, tilt=.1, name='Marks')
    for k in range(60):                                                                     # footprints worn into the track
        mb.box((-8 + k * .27, 2.45 + (k % 2) * .22, .013), (.1, .05, .004), I['mud'] if 'mud' in I else I['inkK'], rz=.1)
    for k in range(32):                                                                     # white rails behind the track
        x = -12 + k * .8; mb.box((x, 3.9, .5), (.08, .08, 1.0), I['paintW'])
    for z in (.55, .9):
        mb.box((0, 3.9, z), (26, .05, .07), I['paintW'])
    for k in range(70):                                                                     # the crowd: three rows behind the rails
        row = k % 3; x = -9 + (k // 3) * .78 + row * .26 + rr.uniform(-.1, .1)
        if not night or k % 3 == 0:
            spectator(mb, I, x, 4.5 + row * .6, k + 11)
    for k, (tx, c1) in enumerate(((-3.6, 'flagR'), (3.3, 'flagB'))):                         # striped tents with bunting
        mb.box((tx, 7.8, 1.2), (3.2, 2.4, 2.4), I['tentS']); mb.box((tx, 7.8, 2.7), (3.4, 2.6, .5), I[c1], rx=0)
        for j in range(6):
            mb.box((tx - 1.35 + j * .54, 6.58, 1.2), (.26, .03, 2.4), I[c1])
        mb.cyl((tx, 7.8, 3.6), .04, 1.4, I['teak2'], 8); mb.box((tx + .3, 7.8, 4.15), (.6, .02, .35), I[('flagY', 'flagR')[k]])
    bunting(mb, I, (-8, 6.5, 2.8), (-1.5, 6.5, 3.2), n=16, sag=.5); bunting(mb, I, (1.5, 6.5, 3.2), (7, 6.5, 2.8), n=16, sag=.5)
    RD.decal(sc, RD.sign('BETS TAKEN', (120, 30, 30), (250, 230, 180), W=640, H=160), (-3.6, 6.55, 2.2), 1.6, .4, '-y', name='Sign')
    RD.decal(sc, RD.sign('ALE & PIES', (30, 60, 120), (250, 230, 180), W=640, H=160), (3.3, 6.55, 2.2), 1.6, .4, '-y', name='Sign')
    bx = .3                                                                                # the big mile tally board
    mb.box((bx, 6.2, 3.5), (2.0, .12, 1.0), I['inkK']); mb.box((bx - .85, 6.22, 2.0), (.1, .1, 4.0), I['teak2']); mb.box((bx + .85, 6.22, 2.0), (.1, .1, 4.0), I['teak2'])
    RD.decal(sc, RD.sign(TALLY[0], (25, 25, 30), (255, 236, 160), W=800, H=360), (bx, 6.13, 3.5), 1.9, .9, '-y', emit=.6 if night else .1, name='Tally')
    RD.decal(sc, RD.sign('1000 MILES IN 1000 HOURS', (240, 230, 200), (130, 30, 30), W=1200, H=160), (bx, 6.13, 4.17), 2.0, .27, '-y', name='Sign')
    hx, hy = -2.3, 7.0                                                                      # the rest cottage by the track
    mb.box((hx, hy, 1.1), (2.4, 1.8, 2.2), I['plaster']); mb.box((hx, hy, 2.55), (2.7, 2.1, .8), I['thatch'], rx=0)
    mb.box((hx + .5, hy - .92, .9), (.6, .05, 1.8), I['teak2']); RD.decal(sc, RD.window(181, True), (hx - .6, hy - .93, 1.3), .6, .6, '-y', emit=2.5 if night else .8, name='WinLit')
    RD.decal(sc, RD.sign('NAP HUT', (90, 60, 40), (250, 230, 180), W=560, H=160), (hx + .5, hy - .96, 2.0), .7, .2, '-y', name='Sign')
    mb.cyl((hx + .9, hy, 2.9), .14, .9, I['brickS'], 8)
    for k in range(4):                                                                      # mile post + drum + hay
        hay_bale(mb, I, 6.0 + k * .9, 4.6 + (k % 2) * .4, 0, .2 * k)
    mb.cyl((-1.9, 3.5, .45), .1, .9, I['stoneF'], 10); RD.decal(sc, RD.sign('1 MILE', (240, 236, 220), (40, 40, 40), W=400, H=160), (-1.9, 3.38, .75), .25, .1, '-y', name='Sign')
    mb.cyl((1.5, 3.5, .2), .16, .26, I['stump'], 16); mb.cyl((1.5, 3.5, .34), .17, .02, I['iron'], 16)
    for x in (-1.7, 1.75):
        lantern_post(mb, I, sc, x, 3.7, night)
    if FINISH[0]:                                                                           # finish ribbon
        for s_ in (-1, 1):
            mb.cyl((.6 + s_ * 1.0, 3.2, .8), .04, 1.6, I['paintW'], 8)
        mb.box((.6, 3.2, 1.0), (2.0, .02, .06), I['flagR'])
        RD.decal(sc, RD.sign('1000!', (200, 40, 40), (255, 240, 180), W=560, H=200), (.6, 3.17, 1.75), .9, .32, '-y', name='Sign')
        bunting(mb, I, (-.5, 3.2, 1.6), (1.7, 3.2, 1.6), n=8, sag=.2)
    mx, my = 4.0, 26.0                                                                      # windmill on the horizon
    mb.cyl((mx, my, 4), 1.4, 8, I['plaster'], 12, r2=1.0); mb.cyl((mx, my, 8.6), 1.1, 1.4, I['thatch'], 12, r2=.2)
    for k in range(4):
        a = k * math.pi / 2 + .4; mb.box((mx + 2.2 * math.cos(a), my - 1.4, 8.0 + 2.2 * math.sin(a)), (4.4, .1, .5), I['teak2'], ry=-a)
    for k, (tx, ty, th) in enumerate(((-14, 20, 8), (-9, 24, 7), (-4, 28, 7), (13, 20, 8), (17, 25, 9), (3, 32, 7))):
        tree(mb, I, tx, ty, th, 2.8, k)
    cx, cy = -9.5, 9.5                                                                       # a carriage with a horse
    mb.box((cx, cy, 1.2), (1.8, 1.2, 1.1), I['inkK']); mb.box((cx, cy, 1.85), (1.9, 1.3, .1), I['teak2'])
    for s_ in (-1, 1):
        mb.cyl((cx + s_ * .7, cy - .62, .45), .45, .06, I['teak2'], 18, rot=(math.pi / 2, 0, 0))
    mb.ico((cx + 2.3, cy, 1.25), .45, I['horse'], 2, sq=(1.9, .7, .9)); mb.ico((cx + 3.1, cy, 1.65), .22, I['horse'], 2, sq=(1.4, .7, 1))
    for s_ in (-1, 1):
        mb.rod((cx + 2.3 + s_ * .5, cy, 1.0), (cx + 2.3 + s_ * .5, cy, 0), .06, I['horse'])
    if night:
        for k in range(30):
            mb.ico((rr.uniform(-15, 15), rr.uniform(40, 60), rr.uniform(10, 30)), .1, I['lampY'], 1)
    else:
        sky_box(mb, I)
    for k in range(60):                                                                     # foreground grass + wildflowers
        x = rr.choice((-1, 1)) * rr.uniform(1.6, 4.5); y = rr.uniform(.0, 1.6)
        mb.rod((x, y, 0), (x + rr.uniform(-.15, .15), y, rr.uniform(.2, .55)), .014, I[('olive', 'hay', 'grassY')[k % 3]])
    for k in range(40):
        x, y = rr.uniform(-5, 5), rr.uniform(.2, 1.7)
        mb.rod((x, y, 0), (x, y, .16), .006, I['grassY']); mb.ico((x, y, .18), .03, I[('balY', 'paintW', 'redP', 'flagB')[k % 4]], 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(track=(0, 2.6, 0), tally=(bx, 6.2, 3.5), crowd=(-2, 4.8, 1.2), hut=(hx, hy, 1.2), tents=(-3.6, 7.8, 1.5), floor=(0, 2.4, 0), lamp=(.45, 3.7, 1.6), sky=(0, 40, 12), ribbon=(.6, 3.2, 1.0))


# ================================================================== PASTEUR'S SWAN-NECK FLASKS sets
G.ROOMS['academy'] = (7.4, 5.4, 3.6); G.WIN['academy'] = (2.6, 1.8, 1.2, 1.8)
G.ROOMS['plab'] = (6.6, 4.8, 3.1); G.WIN['plab'] = (2.3, 1.7, 1.2, 1.3)
G.ROOMS['lab'] = (6.6, 4.8, 3.1); G.WIN['lab'] = (2.3, 1.7, 1.2, 1.3)
G.ROOMS['museum'] = (7.0, 5.2, 3.4); G.WIN['museum'] = (2.6, 1.8, 1.0, 1.4)


def coffers(mb, I, w, d, h, mat='teak2', rib='gilt', nx=6, ny=4):
    mb.box((0, d / 2, h - .02), (w, d + 1, .04), I[mat])
    for k in range(nx):
        mb.box((-w / 2 + w / (nx - 1) * k, d / 2, h - .12), (.12, d + 1, .2), I[rib])
    for k in range(ny):
        mb.box((0, .2 + k * (d - .2) / (ny - 1), h - .12), (w, .12, .2), I[rib])


def flask(mb, I, x, y, z, swan=True, cloudy=False, s=1.0):
    """round-bottom flask on a little cork ring; swan=True gives the long S-bent neck"""
    mb.cyl((x, y, z + .01 * s), .07 * s, .02 * s, I['stump'], 14)
    mb.ico((x, y, z + .09 * s), .085 * s, I['glass'], 2)
    mb.ico((x, y, z + .07 * s), .07 * s, I['beer' if cloudy else 'liquidB'], 2, sq=(1, 1, .7))
    if swan:
        P0 = [(0, .12), (0, .16), (.03, .26), (.0, .34), (-.08, .36), (-.14, .3), (-.2, .22), (-.27, .2), (-.3, .2)]
        pts = []
        for i in range(1, len(P0) - 2):                                                     # Catmull-Rom: a smooth glass neck
            p0, p1, p2, p3 = P0[i - 1], P0[i], P0[i + 1], P0[i + 2]
            for k in range(6):
                u = k / 6; u2 = u * u; u3 = u2 * u
                pts.append(tuple(.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3) for j in (0, 1)))
        pts.append(P0[-2])
        for (a, b), (c, d) in zip(pts, pts[1:]):
            mb.rod((x + a * s, y, z + b * s), (x + c * s, y, z + d * s), .014 * s, I['glass'], 12)
        for (a, b) in pts[1:-1]:
            mb.ico((x + a * s, y, z + b * s), .014 * s, I['glass'], 1)
    else:
        mb.cyl((x, y, z + .21 * s), .022 * s, .1 * s, I['glass'], 10)


def burner(mb, I, sc, x, y, z, lit=True):
    mb.cyl((x, y, z + .01), .05, .02, I['brass'], 14); mb.cyl((x, y, z + .07), .015, .11, I['brass'], 10)
    if lit:
        mb.ico((x, y, z + .15), .02, I['flagB'], 1, sq=(1, 1, 2.2)); RD.lamp_light(sc, (x, y - .05, z + .18), 6, rgb=(.5, .7, 1.0))


def microscope(mb, I, x, y, z):
    mb.box((x, y, z + .015), (.14, .1, .03), I['inkK']); mb.box((x - .04, y, z + .1), (.03, .04, .17), I['brass']); mb.rod((x - .03, y, z + .17), (x + .02, y, z + .27), .02, I['brass'], 10)
    mb.box((x + .01, y, z + .08), (.1, .08, .01), I['inkK'])


def bottles(mb, I, x0, x1, y, z, seed=0):
    r = random.Random(seed); x = x0
    while x < x1:
        h = r.uniform(.12, .26); mb.cyl((x, y, z + h / 2), .04, h, I[('jar1', 'jar2', 'jar3', 'glass')[r.randint(0, 3)]], 10); mb.cyl((x, y, z + h + .01), .025, .03, I['stump'], 8); x += .1


def bust(mb, I, x, y):
    mb.box((x, y, .55), (.36, .36, 1.1), I['marble']); mb.cyl((x, y, 1.2), .14, .2, I['marble'], 12, r2=.08); mb.ico((x, y, 1.42), .12, I['marble'], 2)


def build_academy(sc, M_, info):
    w, d, h = G.ROOMS['academy']
    M_['acadwall'] = G.stripes((70, 82, 116), (58, 68, 100), width=.14, name='g_acadwall')
    TW.walls(sc, M_, w, d, h, 'parq', 'acadwall', 'acadwall', [(1.95, 3.25, 1.0, 2.9)], name='academy', sky='skyB')
    mb, I = kit('academy', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron', 'gold', 'marble', 'velvet', 'leather', 'liquidB', 'beer', 'stump', 'jar1', 'jar2', 'jar3'])
    mb.box((0, d - .05, .55), (w, .06, 1.1), I['teak2']); mb.box((0, d - .09, 1.12), (w, .1, .06), I['gilt']); mb.box((0, d - .08, h - .12), (w, .14, .22), I['gilt'])
    mb.box((2.6, d + 7, 3), (14, .5, 8), I['plaster'])                                      # Paris rooftops through the window
    for k in range(5):
        RD.decal(sc, RD.window(200 + k, False), (1.4 + k * .6, d + 6.7, 1.8 + (k % 2) * 1.3), .45, .8, '-y', emit=.6, name='WinLit')
    mb.box((2.6, d + 5, 5.2), (12, 2, .4), I['roofG'], rx=.3)
    for s_ in (-1, 1):
        mb.box((2.6 + s_ * .78, d - .12, 1.9), (.35, .08, 2.9), I['velvet'])
    RD.decal(sc, RD.sign('ACADEMIE DES SCIENCES', (30, 40, 80), (240, 210, 120), W=1000, H=170), (-.4, d - .1, 3.2), 3.0, .5, '-y', emit=.2, name='Sign')
    for k, (x, t, mo) in enumerate(((-2.6, 'NEWTON', 'face'), (-1.2, 'LAVOISIER', 'face'), (.4, 'PRIZE', 'star'))):
        mb.box((x, d - .08, 2.15), (.85, .05, 1.05), I['gilt']); RD.decal(sc, RD.poster(t, '1859', (40, 50, 80), (230, 200, 140), mo, 210 + k), (x, d - .12, 2.15), .7, .9, '-y', name='Portrait')
    mb.box((0, 3.0, .76), (3.0, 1.0, .06), I['teak']); mb.box((0, 3.0, .38), (2.8, .9, .7), I['velvet'])    # long table, green cloth
    mb.box((0, 2.85, .9), (.5, .34, .22), I['gilt']); mb.box((0, 2.85, 1.03), (.54, .38, .05), I['teak'])    # the prize chest
    for k in range(5):
        mb.cyl((-.12 + k * .06, 2.7, 1.05 + k * .0), .03, .02, I['gold'], 12)
    RD.decal(sc, RD.sign('PRIZE: 2500 FRANCS', (120, 30, 30), (255, 230, 160), W=800, H=180), (0, 2.66, .88), .48, .11, '-y', name='Sign')
    for k in range(4):
        candle(mb, I, sc, -1.2 + k * .8, 3.25, .79, 20 if k % 2 else 0)
    papers(mb, I, -.8, 2.8, .795, 6, 7, .4); flask(mb, I, .8, 2.9, .79, True, False, 1.0); flask(mb, I, 1.05, 3.0, .79, False, True, .9)
    for k in range(4):
        x = -1.2 + k * .8; mb.box((x, 3.65, .45), (.5, .5, .06), I['teak2']); mb.box((x, 3.9, .95), (.5, .06, 1.0), I['leather'])
    bust(mb, I, -1.6, d - .5); bust(mb, I, 1.4, d - .5)
    mb.rod((0, 2.6, h), (0, 2.6, 2.9), .012, I['brass'])
    for k in range(8):
        a = k * math.pi / 4; candle(mb, I, sc, .5 * math.cos(a), 2.6 + .5 * math.sin(a), 2.82, 0)
        mb.rod((0, 2.6, 2.85), (.5 * math.cos(a), 2.6 + .5 * math.sin(a), 2.82), .01, I['brass'])
    RD.lamp_light(sc, (0, 2.6, 2.6), 45)
    mb.box((0, 2.4, .006), (3.8, 2.6, .012), I['carpetR'])
    coffers(mb, I, w, d, h)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(table=(0, 3.0, .8), prize=(0, 2.85, 1.0), sign=(-.4, d, 3.2), portraits=(-1.2, d, 2.15), floor=(0, 2.4, 0), window=(2.6, d, 1.9))


LABV = ['clean']


def build_lab(sc, M_, info):
    messy = LABV[0] == 'messy'; st = 'plab' if messy else 'lab'
    w, d, h = G.ROOMS[st]
    M_['labwall'] = G.stripes((214, 222, 206), (198, 208, 192), width=.1, name='g_labwall')
    TW.walls(sc, M_, w, d, h, 'parq', 'plaster' if messy else 'labwall', 'plaster', [(1.65, 2.95, 1.05, 2.4)], name=st, sky='skyB')
    mb, I = kit(st, M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron', 'gold', 'marble', 'liquidB', 'beer', 'stump', 'jar1', 'jar2', 'jar3', 'rat', 'mud'])
    mb.box((2.3, d + 6, 3), (12, .5, 8), I['plaster'])
    for k in range(4):
        RD.decal(sc, RD.window(230 + k, False), (1.4 + k * .6, d + 5.7, 1.8 + (k % 2) * 1.2), .45, .8, '-y', emit=.6, name='WinLit')
    mb.box((2.3, d, 1.72), (1.3, .04, .03), I['trimW']); mb.box((2.3, d, 1.72), (.03, .04, 1.3), I['trimW'])
    mb.box((0, d - .4, .45), (3.2, .7, .9), I['teak2']); mb.box((0, d - .4, .92), (3.3, .76, .05), I['teak'])    # long workbench
    for row in range(3):                                                                    # wall shelves of bottles
        mb.box((-.6, d - .14, 1.45 + row * .42), (2.4, .22, .03), I['teak'])
        bottles(mb, I, -1.7, .5, d - .14, 1.47 + row * .42, row + (7 if messy else 0))
    if messy:
        for k in range(6):                                                                  # jars of cloudy hay soup with flies
            x = -1.3 + k * .45; mb.cyl((x, d - .45, 1.07), .09, .26, I['glass'], 14); mb.cyl((x, d - .45, 1.03), .085, .18, I['mud'], 14)
            mb.ico((x, d - .45, 1.13), .06, I['hay'], 1, sq=(1.4, 1.4, .5))
            for j in range(3):
                mb.ico((x + .1 * math.cos(j * 2 + k), d - .55, 1.3 + .08 * j), .012, I['inkK'], 1)
        for k in range(3):
            hay_bale(mb, I, -1.5 + k * .35, d - 1.1 + (k % 2) * .3, 0 if k < 2 else .44, .3 * k)
        mb.cyl((1.2, 1.7, .3), .3, .6, I['iron'], 18); mb.cyl((1.2, 1.7, .58), .28, .02, I['beer'], 18); mb.rod((1.2, 1.7, .55), (1.35, 1.6, .95), .02, I['teak'])
        for j in range(5):
            mb.ico((1.2 + .3 * math.cos(j * 1.3), 1.7 + .2 * math.sin(j), .9 + .1 * j), .015, I['inkK'], 1)
        mb.box((-1.3, 1.5, .25), (.7, .45, .5), I['crate']); mb.cyl((-1.3, 1.5, .56), .14, .12, I['enamel'], 14); mb.cyl((-1.3, 1.5, .6), .12, .02, I['beer'], 14)
        for k in range(5):
            mb.rod((-3.2 + k * .1, d - .1, 3.0), (-2.6, d - .1 - .05 * k, 2.4 + .1 * k), .004, I['paintW'])        # a big pot of old soup
        mb.ico((.9, 1.5, .03), .05, I['rat'] if 'rat' in I else I['inkK'], 2, sq=(1.8, .9, .8)); mb.rod((.85, 1.5, .03), (.72, 1.46, .02), .006, I['inkK'])
        RD.decal(sc, RD.poster('LIFE FROM', 'NOTHING!', (120, 90, 40), (255, 240, 200), 'star', 240), (1.1, d - .07, 1.95), .5, .68, '-y', tilt=.06, name='Poster')
        RD.decal(sc, RD.sign('POUCHET LAB  ROUEN', (90, 60, 30), (250, 230, 180), W=800, H=160), (-.6, d - .1, 2.75), 1.8, .36, '-y', name='Sign')
        for k in range(10):
            mb.box((random.Random(k).uniform(-2.5, 2.5), random.Random(k + 9).uniform(.8, 3.6), .004), (.3, .1, .008), I['hay'], rz=k)
    else:
        for k in range(7):                                                                  # a row of swan-neck flasks, all clear
            flask(mb, I, -1.3 + k * .38, d - .45, .945, True, False, 1.1)
        burner(mb, I, sc, 1.3, d - .4, .945, True); microscope(mb, I, -1.55, d - .3, .945)
        mb.box((1.15, d - .1, 1.35), (.8, .04, .55), I['inkK'])
        RD.decal(sc, RD.sign('GERMS ARE IN THE AIR', (30, 40, 30), (240, 240, 230), W=900, H=200), (-.5, d - .09, 2.75), 2.0, .42, '-y', name='Sign')
        RD.decal(sc, RD.poster('AIR', 'DUST = GERMS', (40, 90, 60), (250, 240, 200), 'star', 241), (1.15, d - .14, 1.35), .5, .3, '-y', name='Poster')
        mb.box((0, 1.4, .25), (1.2, .55, .5), I['teak2']); mb.box((0, 1.4, .52), (1.3, .6, .05), I['teak'])   # low front table: clear flask vs tipped cloudy flask
        flask(mb, I, -.3, 1.4, .545, True, False, 1.5); flask(mb, I, .3, 1.4, .545, True, True, 1.5)
        RD.lamp_light(sc, (0, 1.4, 1.6), 18, rgb=(1, .95, .85))
    for x in (-2.8, 2.9):
        mb.cyl((x, d - .3, 1.9), .04, .3, I['brass'], 10); RD.lamp_light(sc, (x, d - .45, 2.0), 20)
    mb.rod((0, 2.2, h), (0, 2.2, 2.5), .01, I['iron']); mb.cyl((0, 2.2, 2.45), .25, .12, I['brass'], 18, r2=.08); RD.lamp_light(sc, (0, 2.2, 2.3), 40)
    coffers(mb, I, w, d, h, 'plaster', 'teak2', 5, 4)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(bench=(0, d - .4, 1.0), flasks=(0, d - .45, 1.1), front=(0, 1.4, .6), sign=(-.5, d, 2.75), floor=(0, 2.4, 0), window=(2.3, d, 1.7), pot=(1.9, 1.9, .6))


def build_glacier(sc, M_, info):
    mb, I = kit('glacier', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron', 'snow', 'ice', 'rock', 'seaice', 'liquidB', 'beer', 'stump', 'stone2'])
    mb.box((0, 25, -.05), (120, 80, .1), I['snow'])
    rr = random.Random(3)
    for k in range(40):                                                                     # ice ridges + seracs
        x, y = rr.uniform(-12, 12), rr.uniform(4.5, 20)
        if abs(x) < 2 and y < 7:
            continue
        mb.ico((x, y, 0), rr.uniform(.4, 1.4), I['ice' if k % 3 else 'seaice'], 1, sq=(1.4, 1, rr.uniform(.4, 1.2)))
    if not REALF[0]:
        mb.box((-.5, 4.6, .005), (8, .25, .01), I['inkK'])                                    # a crevasse
    if REALF[0]:
        terrain(sc, M_)
    else:
        for k, (mx, my, mh, mr) in enumerate(((-14, 60, 26, 16), (4, 70, 34, 20), (22, 62, 24, 14), (-30, 75, 30, 18), (34, 80, 28, 18), (-4, 50, 18, 12), (12, 48, 16, 10))):
            for q in range(3):
                dx = (q - 1) * mr * .45; hh = mh * (1 - .25 * abs(q - 1))
                mb.cyl((mx + dx, my + q, hh / 2), mr * .55, hh, I['stone2' if 'stone2' in I else 'rock'], 7, r2=.04)
                mb.cyl((mx + dx, my + q - .3, hh * .8), mr * .55 * .23, hh * .4, I['snow'], 7, r2=.03)
            mb.box((mx, my - 2, mh * .12), (mr * 2.2, 2, mh * .24), I['snow'])
    hx, hy = -2.6, 8.0                                                                      # mountain hut
    mb.box((hx, hy, 1.1), (2.4, 2.0, 2.2), I['teak2']); mb.box((hx, hy, 2.5), (2.8, 2.4, .5), I['snow'])
    mb.box((hx + .5, hy - 1.02, .9), (.6, .05, 1.8), I['teak']); RD.decal(sc, RD.window(250, True), (hx - .5, hy - 1.03, 1.3), .5, .5, '-y', emit=.6, name='WinLit')
    RD.decal(sc, RD.sign('MER DE GLACE', (40, 60, 90), (250, 240, 220), W=700, H=160), (1.4, 4.0, 1.25), .9, .22, '-y', name='Sign')
    mb.cyl((1.4, 4.05, .6), .04, 1.2, I['teak2'], 8)
    mb.box((.9, 3.3, .2), (.7, .5, .4), I['crate'])                                         # crate of sealed flasks
    for k in range(4):
        flask(mb, I, .68 + k * .15, 3.3, .4, False, False, .9)
    mb.rod((-1.6, 3.2, 0), (-1.5, 3.2, 1.4), .02, I['teak2']); mb.box((-1.5, 3.2, 1.42), (.04, .14, .04), I['iron'])   # alpenstock
    for k in range(12):                                                                     # rope coil
        mb.cyl((-1.1, 3.0, .02 + k * .012), .18, .012, I['rope'], 16)
    mb.cyl((2.0, 6.0, 1.2), .04, 2.4, I['teak2'], 8); mb.box((2.3, 6.0, 2.2), (.6, .02, .4), I['flagR'])
    for k in range(0 if REALF[0] else 30):                                                  # snow sparkle lumps foreground
        mb.ico((rr.uniform(-4, 4), rr.uniform(.2, 2.0), 0), rr.uniform(.05, .16), I['snow' if k % 2 else 'ice'], 1, sq=(1.5, 1.2, .5))
    SKY[0] = 'day'
    if not REALF[0]:
        sky_box(mb, I)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(crate=(.9, 3.3, .5), hut=(hx, hy, 1.2), sign=(1.4, 4.0, 1.25), floor=(0, 2.4, 0), sky=(0, 40, 12), peak=(4, 70, 30))


def build_museum(sc, M_, info):
    w, d, h = G.ROOMS['museum']
    TW.walls(sc, M_, w, d, h, 'tileM', 'plaster', 'plaster', [], name='museum', sky='skyB')
    mb, I = kit('museum', M_, KEYS + ['teak', 'teak2', 'brass', 'glass', 'iron', 'gold', 'marble', 'liquidB', 'beer', 'stump', 'jar1', 'jar2', 'jar3'])
    mb.box((0, d - .05, .4), (w, .06, .8), I['teak2'])
    RD.decal(sc, RD.sign('MUSEE PASTEUR  PARIS', (40, 40, 50), (240, 220, 160), W=900, H=170), (0, d - .1, 2.9), 2.6, .45, '-y', emit=.2, name='Sign')
    mb.box((0, 3.4, .5), (.6, .6, 1.0), I['marble'])                                         # the glass case with the flask
    mb.box((0, 3.4, 1.35), (.56, .56, .7), I['glass']); mb.box((0, 3.4, 1.71), (.6, .6, .03), I['brass'])
    flask(mb, I, 0, 3.4, 1.01, True, False, 1.7)
    RD.decal(sc, RD.sign('1860s  STILL CLEAR', (250, 246, 230), (40, 40, 50), W=700, H=160), (0, 3.09, .8), .5, .12, '-y', name='Sign')
    RD.lamp_light(sc, (0, 3.2, 2.4), 60, rgb=(1, .97, .9))
    for x in (-.9, .9):                                                                     # stanchions + velvet rope
        mb.cyl((x, 2.8, .45), .03, .9, I['brass'], 10); mb.ico((x, 2.8, .92), .05, I['brass'], 1)
    mb.rod((-.9, 2.8, .85), (0, 2.8, .7), .02, I['flagR']); mb.rod((0, 2.8, .7), (.9, 2.8, .85), .02, I['flagR'])
    for k, (x, t, mo) in enumerate(((-2.2, 'PASTEUR', 'face'), (2.2, 'GERMS', 'star'))):
        mb.box((x, d - .08, 1.8), (.8, .05, 1.0), I['gilt']); RD.decal(sc, RD.poster(t, '1862', (60, 60, 80), (240, 220, 170), mo, 260 + k), (x, d - .12, 1.8), .66, .86, '-y', name='Portrait')
    for k, x in enumerate((-1.3, 1.3)):                                                      # side vitrines
        mb.box((x, d - .5, .45), (.8, .5, .9), I['teak2']); mb.box((x, d - .5, 1.1), (.78, .48, .4), I['glass'])
        for j in range(3):
            flask(mb, I, x - .25 + j * .25, d - .5, .91, j != 1, False, .8)
    for x in (-2.6, 0, 2.6):
        mb.cyl((x, 2.4, h - .05), .2, .1, I['brass'], 16); RD.lamp_light(sc, (x, 2.4, h - .3), 25)
    mb.box((0, 1.6, .006), (2.4, 1.6, .012), I['carpetR'])
    coffers(mb, I, w, d, h, 'plaster', 'gilt', 5, 4)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(case=(0, 3.4, 1.3), flask=(0, 3.4, 1.2), sign=(0, d, 2.9), floor=(0, 2.4, 0))


# ------------------------------------------------------------------ photoreal material pass (Cycles plates; the characters stay flat 2D)
REALF = [False]


def _lin(c):
    return tuple(((v / 255) ** 2.2) for v in c)


def pbr(name, col, rough=.5, metal=0.0, trans=0.0, ior=1.45, bump=0.0, bscale=40.0, vary=0.0, coat=0.0, alpha=1.0, sss=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); I = b.inputs
    I['Base Color'].default_value = (*_lin(col), 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
    I['Transmission Weight'].default_value = trans; I['IOR'].default_value = ior; I['Coat Weight'].default_value = coat; I['Alpha'].default_value = alpha
    if sss:
        I['Subsurface Weight'].default_value = sss
    if vary or bump:
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = bscale; nz.inputs['Detail'].default_value = 8; nz.inputs['Roughness'].default_value = .6
        L(tc.outputs['Object'], nz.inputs['Vector'])
        if vary:
            mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = 1 - vary; mr.inputs[4].default_value = 1 + vary; L(nz.outputs['Fac'], mr.inputs[0])
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1
            mx.inputs[6].default_value = (*_lin(col), 1); L(mr.outputs[0], mx.inputs[7]); L(mx.outputs[2], I['Base Color'])
            r2 = nt.nodes.new('ShaderNodeMapRange'); r2.inputs[3].default_value = max(0, rough - .12); r2.inputs[4].default_value = min(1, rough + .12); L(nz.outputs['Fac'], r2.inputs[0]); L(r2.outputs[0], I['Roughness'])
        if bump:
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01; L(nz.outputs['Fac'], bp.inputs['Height']); L(bp.outputs[0], I['Normal'])
    L(b.outputs[0], out.inputs[0]); return m


def real_mats(M_):
    REALF[0] = True
    M_.update(
        glass=pbr('r_glass', (245, 250, 252), rough=.02, trans=1.0, ior=1.47),
        glassW=pbr('r_glassw', (200, 215, 220), rough=.05, trans=.9, ior=1.47),
        liquidB=pbr('r_broth', (236, 206, 140), rough=.05, trans=.95, ior=1.34),
        beer=pbr('r_cloudy', (150, 120, 60), rough=.4, trans=.2, sss=.6, vary=.25, bscale=20),
        mud=pbr('r_mud', (110, 90, 48), rough=.5, trans=.1, sss=.5, vary=.3, bscale=18),
        jar1=pbr('r_jar1', (110, 60, 20), rough=.05, trans=.85, ior=1.5),
        jar2=pbr('r_jar2', (40, 100, 60), rough=.05, trans=.85, ior=1.5),
        jar3=pbr('r_jar3', (40, 60, 130), rough=.05, trans=.85, ior=1.5),
        brass=pbr('r_brass', (200, 160, 90), rough=.28, metal=1.0, vary=.1, bscale=80),
        gold=pbr('r_gold', (230, 180, 80), rough=.2, metal=1.0),
        gilt=pbr('r_gilt', (210, 165, 85), rough=.32, metal=1.0, vary=.12, bump=.15, bscale=120),
        iron=pbr('r_iron', (60, 60, 64), rough=.55, metal=1.0, vary=.2, bump=.1),
        teak=G.planks((112, 70, 42), (96, 58, 34), width=.1, length=1.0, rough=.4, plane='wall', name='r_teak'),
        teak2=G.planks((84, 52, 32), (72, 44, 28), width=.1, length=1.0, rough=.45, plane='wall', name='r_teak2'),
        parq=G.planks((128, 86, 52), (112, 74, 44), width=.11, length=.9, rough=.32, name='r_oak'),
        plaster=pbr('r_plaster', (214, 204, 186), rough=.9, vary=.06, bump=.08, bscale=30),
        marble=pbr('r_marble', (232, 228, 220), rough=.15, vary=.08, bscale=6, coat=.3),
        velvet=pbr('r_velvet', (92, 22, 28), rough=.85, vary=.15, bscale=90, sss=.1),
        carpetR=pbr('r_carpet', (110, 34, 34), rough=.95, vary=.18, bump=.2, bscale=160),
        leather=pbr('r_leather', (78, 40, 24), rough=.45, vary=.2, bump=.15, bscale=60, coat=.2),
        stump=pbr('r_cork', (168, 128, 84), rough=.85, vary=.25, bump=.3, bscale=90),
        hay=pbr('r_hay', (196, 160, 80), rough=.85, vary=.3, bump=.3, bscale=50),
        paintW=pbr('r_paper', (238, 232, 214), rough=.85, vary=.04),
        inkK=pbr('r_slate', (34, 36, 38), rough=.7, vary=.1, bump=.05),
        snow=pbr('r_snow', (240, 244, 250), rough=.6, sss=.3, vary=.04, bump=.25, bscale=6),
        ice=pbr('r_ice', (190, 220, 240), rough=.1, trans=.6, ior=1.31, vary=.1, bump=.2, bscale=3),
        seaice=pbr('r_ice2', (210, 232, 246), rough=.25, sss=.4, vary=.1, bump=.2, bscale=3),
        stone2=pbr('r_rock', (96, 92, 88), rough=.85, vary=.35, bump=.6, bscale=0.6),
        rock=pbr('r_rock2', (110, 102, 94), rough=.85, vary=.35, bump=.6, bscale=0.6),
        crate=G.planks((150, 112, 70), (132, 96, 60), width=.12, length=.8, rough=.7, plane='wall', name='r_crate'),
        enamel=pbr('r_enamel', (236, 234, 226), rough=.2, coat=.4),
        rope=pbr('r_rope', (170, 140, 96), rough=.9, vary=.2, bump=.4, bscale=120),
        tileM=pbr('r_stone_floor', (196, 190, 178), rough=.35, vary=.12, bump=.08, bscale=4, coat=.2),
    )
    return M_


def alp_mat():
    """one shader: snow on flat faces, rock on steep ones, a noisy soft border (no per-face blocks)"""
    m = bpy.data.materials.new('r_alps'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    out = nt.nodes.new('ShaderNodeOutputMaterial'); geo = nt.nodes.new('ShaderNodeNewGeometry'); tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], sep.inputs[0])
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .15; nz.inputs['Detail'].default_value = 10; L(tc.outputs['Object'], nz.inputs['Vector'])
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; L(sep.outputs['Z'], ad.inputs[0]); mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; mm.inputs[1].default_value = .35; L(nz.outputs['Fac'], mm.inputs[0]); L(mm.outputs[0], ad.inputs[1])
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .82; mr.inputs[2].default_value = .9; L(ad.outputs[0], mr.inputs[0])
    sn = nt.nodes.new('ShaderNodeBsdfPrincipled'); sn.inputs['Base Color'].default_value = (.86, .89, .95, 1); sn.inputs['Roughness'].default_value = .55; sn.inputs['Subsurface Weight'].default_value = .2
    rk = nt.nodes.new('ShaderNodeBsdfPrincipled'); rk.inputs['Roughness'].default_value = .85
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 2.5; n2.inputs['Detail'].default_value = 12; L(tc.outputs['Object'], n2.inputs['Vector'])
    cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.06, .055, .05, 1); cr.color_ramp.elements[1].color = (.22, .2, .18, 1); L(n2.outputs['Fac'], cr.inputs[0]); L(cr.outputs[0], rk.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; L(n2.outputs['Fac'], bp.inputs['Height']); L(bp.outputs[0], rk.inputs['Normal'])
    mx = nt.nodes.new('ShaderNodeMixShader'); L(mr.outputs[0], mx.inputs[0]); L(rk.outputs[0], mx.inputs[1]); L(sn.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs[0])
    return m


def terrain(sc, M_, x0=-200, x1=200, y0=45, y1=260, n=(360, 220), seed=4):
    """photoreal Alps: a noise-displaced grid (ridged multifractal), snow on the high/flat faces, rock on steep ones"""
    import bmesh
    from mathutils import noise, Vector
    me = bpy.data.meshes.new('Alps'); bm = bmesh.new(); nx, ny = n; V = {}
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx; y = y0 + (y1 - y0) * j / ny; v = Vector((x / 55, y / 55, seed))
            r = noise.ridged_multi_fractal(v, 1.0, 2.1, 6, 1.0, 2.0)
            rise = min(1, max(0, (y - y0) / 60)) ** 1.3
            z = rise * (12 + 34 * r + 6 * noise.noise(v * 4)) - 2
            V[i, j] = bm.verts.new((x, y, z))
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]))
    bm.normal_update()
    me.materials.append(alp_mat())
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('Alps', me); sc.collection.objects.link(o)
    return o
