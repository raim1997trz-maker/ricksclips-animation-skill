"""Procedural sets for 'How Disney started' (Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  train   - 1928 Pullman compartment: wood panelling, green velvet bench, big windows on fields, brass luggage rack (1, 4, 5, 6, 9)
  studio  - 1928 cartoon studio: plank floor, cream walls, slanted animation desks with light discs, pinned sketches, windows (2)
  office  - 1928 New York producer office: dark panelling, big desk, skyline window, safe, framed posters (3)
  theater - 1928 picture palace: red seats, gold proscenium, red curtains, glowing screen with a steamboat cartoon (7, 8)"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import rs_world as RW
import bpy
from blender_look import materials as M, scatter as S
import gamelook as G
import thoughts_world as TW
import props

kit = RW.kit
LIT = RW.LIT
BROKEN = RW.BROKEN
G.ROOMS['train'] = (5.0, 4.4, 3.0); G.WIN['train'] = (0.0, 3.6, 1.0, 2.4)
G.ROOMS['studio'] = (8.0, 5.0, 3.2); G.WIN['studio'] = (-1.0, 2.6, 1.2, 2.6)
G.ROOMS['office'] = (7.0, 5.0, 3.3); G.WIN['office'] = (1.2, 2.2, 1.1, 2.9)
G.ROOMS['theater'] = (9.0, 6.4, 5.0); G.WIN['theater'] = (0.0, 4.0, 1.6, 4.0)


def mats():
    M_ = RW.mats()
    M_.update(
        teak=G.woodgrain((150, 88, 52), .45, coat=.5, name='d_teak', scale=1.2), teak2=G.woodgrain((112, 64, 40), .5, coat=.4, name='d_teak2', scale=1.2),
        velvet=G.fabric((46, 120, 84), 'd_velvet', 40), velvet2=G.fabric((190, 40, 48), 'd_velvr', 40), curtainr=G.fabric((180, 30, 40), 'd_curt', 30),
        field=G.solid((120, 176, 80), rough=.9, vary=.12, micro=.5, name='d_field'), field2=G.solid((200, 176, 90), rough=.9, vary=.1, name='d_field2'),
        skyd=M.emissive_lamp(color=(160, 206, 246), strength=1.6), cloudw=M.emissive_lamp(color=(250, 250, 255), strength=1.9),
        cream2=G.solid((238, 226, 196), rough=.7, vary=.04, name='d_cream', wall=True), cream3=G.solid((214, 200, 170), rough=.7, name='d_cream3', wall=True),
        panel3=G.woodgrain((96, 56, 36), .45, coat=.3, name='d_panel', scale=1.0), green2=G.solid((60, 92, 70), rough=.6, name='d_green2', wall=True),
        lightdisc=M.emissive_lamp(color=(255, 246, 220), strength=3.0), sheet=G.solid((246, 242, 230), rough=.8, name='d_sheet'), inkd=G.solid((30, 30, 34), rough=.6, name='d_ink'),
        screenw=M.emissive_lamp(color=(240, 238, 228), strength=2.2), screenk=M.emissive_lamp(color=(30, 30, 32), strength=1.0),
        city=G.solid((120, 130, 150), rough=.8, vary=.1, name='d_city'), city2=G.solid((90, 100, 124), rough=.8, name='d_city2'), citywin=M.emissive_lamp(color=(255, 226, 150), strength=2.5),
        safe=G.solid((50, 60, 60), rough=.35, coat=.6, name='d_safe'), carpetr=G.solid((140, 36, 44), rough=.9, vary=.05, micro=.4, name='d_carpet'),
        seatr=G.fabric((170, 34, 44), 'd_seat', 40), sconce=M.emissive_lamp(color=(255, 210, 140), strength=6.0),
    )
    return M_


# ------------------------------------------------------------------ train (Pullman, 1928)
def build_train(sc, M_, info):
    w, d, h = G.ROOMS['train']
    TW.walls(sc, M_, w, d, h, 'teak2', 'teak', 'teak', [(-1.95, -.25, 1.0, 2.35), (.25, 1.95, 1.0, 2.35)], name='train', sky='skyd')
    mb, I = kit('train', M_, ['teak', 'teak2', 'velvet', 'brass', 'field', 'field2', 'skyd', 'cloudw', 'oldwood', 'bark', 'leaf', 'white', 'glass', 'lamp', 'carpetr', 'black', 'leather', 'iron', 'hill'])
    mb.box((0, 2.0, .002), (1.8, 3.4, .01), I['carpetr']); mb.box((0, d / 2, h - .03), (w, d + 1, .04), I['white'])
    for k in range(6):
        mb.box((0, -.4 + k * .8, h - .07), (w, .08, .06), I['brass'])                              # carpet runner
    for x0, x1 in ((-1.95, -.25), (.25, 1.95)):                                         # brass window frames + blinds
        cx = (x0 + x1) / 2
        for z in (1.0, 2.35):
            mb.box((cx, d - .1, z), (x1 - x0 + .1, .1, .07), I['brass'])
        for x in (x0, x1):
            mb.box((x, d - .1, 1.67), (.07, .1, 1.42), I['brass'])
        mb.box((cx, d - .12, 2.28), (x1 - x0, .06, .12), I['leather'])
        mb.box((cx, d - .3, .95), (x1 - x0 + .2, .45, .05), I['teak'])                   # window sill table
    out = d + .1                                                                         # outside: fields, hills, telegraph poles, sky, clouds
    mb.box((0, out + 30, 6), (90, .2, 40), I['skyd'])
    mb.box((0, out + 10, -.4), (80, 20, .2), I['field'])
    for k in range(9):
        mb.box((-14 + k * 3.6, out + 4 + (k % 3), -.2), (3.2, 1.2, .12), I['field2' if k % 2 else 'field'])
    for k in range(7):
        mb.ico((-16 + k * 5.6, out + 22, -2.0), 5.5, I['hill'], 2, sq=(1.6, .6, .55))
    for k in range(6):
        mb.ico((-12 + k * 5.0, out + 26, 9.0 + (k % 2) * 2), 1.3, I['cloudw'], 2, sq=(2.4, .4, .8))
    for k in range(4):                                                                   # telegraph poles + wires
        px = -6 + k * 4.2; mb.cyl((px, out + 3.0, 1.2), .06, 4.4, I['oldwood'], 8); mb.box((px, out + 3.0, 3.2), (.8, .06, .06), I['oldwood'])
    for z in (3.25, 3.0):
        mb.box((0, out + 3.0, z), (20, .01, .012), I['black'])
    for k in range(5):
        G.crown(mb, (-9 + k * 4.5, out + 9, 1.2), 1.0, I['leaf'], n=24, seed=k)
    by = d - .62                                                                         # green velvet bench along the back wall
    mb.box((0, by, .24), (w - .4, .7, .48), I['teak']); mb.box((0, by - .02, .5), (w - .4, .72, .14), I['velvet'])
    mb.box((0, d - .2, .85), (w - .4, .16, .7), I['velvet'], rx=-.12)
    for x in (-2.25, 0, 2.25):
        mb.box((x, by, .7), (.1, .7, .3), I['teak'])
    mb.box((0, d - .35, 2.62), (w - .4, .45, .04), I['brass'])                           # luggage rack + suitcases
    for k in range(8):
        mb.box((-2.1 + k * .6, d - .35, 2.67), (.03, .45, .04), I['brass'])
    mb.box((-1.3, d - .35, 2.86), (.8, .35, .34), I['leather']); mb.box((1.1, d - .35, 2.8), (.6, .3, .26), I['oldwood']); mb.box((1.1, d - .35, 2.95), (.2, .04, .05), I['brass'])
    for x in (-2.2, 2.2):                                                                # brass wall lamps
        mb.cyl((x, d - .1, 2.5), .05, .1, I['brass'], 10, rot=(math.pi / 2, 0, 0)); mb.ico((x, d - .22, 2.5), .1, I['lamp'], 2, sq=(1, 1, 1.4))
    for x in (-2.48, 2.48):                                                              # side panel mouldings
        for y in (1.2, 2.6):
            mb.box((x, y, 1.5), (.03, 1.0, 1.6), I['teak2'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='train')
    info.update(window=(-1.1, d - .1, 1.7), window2=(1.1, d - .1, 1.7), seat=(0, by, .55), table=(0, d - .3, .97), rack=(0, d - .35, 2.7))


# ------------------------------------------------------------------ cartoon studio (1928)
def desk(mb, I, x, y, s=1.0):
    mb.box((x, y, .72), (1.1 * s, .7 * s, .05), I['teak'])
    for sx in (-1, 1):
        mb.box((x + sx * .5 * s, y, .36), (.06, .6 * s, .72), I['teak2'])
    mb.box((x, y + .05, .95), (.9 * s, .6 * s, .04), I['teak'], rx=-.55)              # slanted drawing board
    mb.cyl((x, y + .05, .965), .2 * s, .012, I['lightdisc'], 24, rot=(-.55, 0, 0))     # glowing animation disc
    mb.box((x, y + .02, .98), (.24 * s, .32 * s, .006), I['sheet'], rx=-.55)
    mb.cyl((x + .42 * s, y - .2, .8), .04, .14, I['brass'], 10)
    for k in range(3):
        mb.rod((x + .42 * s, y - .2, .8), (x + .42 * s + .03 * (k - 1), y - .2, .95), .006, I['painty'])
    mb.rod((x - .45 * s, y + .3, .74), (x - .45 * s, y + .3, 1.3), .015, I['black']); mb.rod((x - .45 * s, y + .3, 1.3), (x - .2 * s, y + .1, 1.4), .015, I['black'])
    mb.cyl((x - .2 * s, y + .1, 1.36), .1, .1, I['green2'], 14, r2=.04); mb.ico((x - .2 * s, y + .1, 1.3), .04, I['lamp'], 1)


def sketch(mb, I, x, y, z, kind='rabbit', s=1.0, rz=0.0):
    """a pinned paper with a generic ink doodle (no studio characters)"""
    mb.box((x, y, z), (.32 * s, .01, .42 * s), I['sheet'], rz=rz)
    yy = y - .012
    if kind == 'rabbit':
        mb.ico((x, yy, z - .06 * s), .07 * s, I['inkd'], 1, sq=(1, .1, 1.1))
        for sx in (-1, 1):
            mb.box((x + sx * .03 * s, yy, z + .09 * s), (.025 * s, .005, .14 * s), I['inkd'], ry=sx * .15)
    elif kind == 'mouse':
        mb.ico((x, yy, z - .05 * s), .06 * s, I['inkd'], 1, sq=(1.2, .1, .9))
        mb.box((x + .08 * s, yy, z - .06 * s), (.06 * s, .005, .015 * s), I['inkd'], ry=.2)
        mb.box((x - .06 * s, yy, z + .03 * s), (.03 * s, .005, .05 * s), I['inkd'], ry=.6)
    else:
        for k in range(4):
            mb.box((x, yy, z + .12 * s - k * .07 * s), (.22 * s, .005, .012 * s), I['inkd'])


def ceilfan(mb, I, x, y, h):
    mb.rod((x, y, h), (x, y, h - .45), .02, I['brass']); mb.cyl((x, y, h - .5), .12, .14, I['brass'], 14)
    for k in range(4):
        a = k * math.pi / 2 + .3; mb.box((x + .45 * math.cos(a), y + .45 * math.sin(a), h - .52), (.75, .14, .02), I['teak'], rz=a)
    mb.ico((x, y, h - .62), .07, I['lamp'], 1)


def beams(mb, I, w, d, h, mat, n=6):
    for k in range(n):
        mb.box((0, -.6 + k * (d + .6) / (n - 1), h - .1), (w, .14, .2), I[mat])
    mb.box((0, d - .12, h - .12), (w, .14, .24), I[mat])


def build_studio(sc, M_, info):
    w, d, h = G.ROOMS['studio']
    TW.walls(sc, M_, w, d, h, 'plank', 'cream2', 'cream3', [(-2.6, -1.2, 1.2, 2.8), (1.4, 2.8, 1.2, 2.8)], name='studio', sky='sky')
    mb, I = kit('studio', M_, ['teak', 'teak2', 'lightdisc', 'sheet', 'inkd', 'brass', 'painty', 'black', 'green2', 'lamp', 'white', 'leaf', 'oldwood', 'paintr', 'cork' if 'cork' in M_ else 'cardboard', 'glass'])
    for x0, x1 in ((-2.6, -1.2), (1.4, 2.8)):                                           # window frames
        cx = (x0 + x1) / 2
        mb.box((cx, d - .02, 2.0), (.05, .08, 1.6), I['white']); mb.box((cx, d - .02, 2.0), (1.4, .08, .05), I['white'])
        mb.box((cx, d - .1, 1.18), (1.6, .25, .06), I['white'])
    for k in range(4):
        G.crown(mb, (-3.5 + k * 2.3, d + 2.6, 2.2), .9, I['leaf'], n=26, seed=k + 3)
    cb = 'cork' if 'cork' in I else 'cardboard'
    mb.box((.1, d - .09, 2.0), (2.2, .04, 1.3), I[cb])                                    # pin board of sketches
    rr = random.Random(4)
    for i in range(5):
        for j in range(3):
            sketch(mb, I, -.75 + i * .43, d - .12, 2.45 - j * .45, ['rabbit', 'rabbit', 'notes'][(i + j) % 3], .85, rz=rr.uniform(-.05, .05))
    for x, y in ((-1.35, 3.75), (1.45, 3.75), (-3.2, 2.4)):
        desk(mb, I, x, y)
    mb.box((0, d - .14, 2.92), (3.0, .05, .36), I['black'])                                # studio sign
    props.text_into(mb, 'CARTOON STUDIO', I['painty'], (0, d - .18, 2.92), .24, kind='block', max_w=2.8)
    for x in (-2.0, 1.6):                                                                # hanging bulbs
        mb.rod((x, 2.6, h), (x, 2.6, 2.75), .01, I['black']); mb.cyl((x, 2.6, 2.68), .22, .12, I['green2'], 16, r2=.05); mb.ico((x, 2.6, 2.6), .07, I['lamp'], 1)
    for k in range(6):                                                                   # paper stacks + film cans on a shelf
        mb.box((3.5, d - .3, .2 + k * .025), (.4, .3, .02), I['sheet'], rz=rr.uniform(-.1, .1))
    for k in range(3):
        mb.cyl((-3.6, d - .4, .05 + k * .06), .18, .05, I['brass'], 18)
    beams(mb, I, w, d, h, 'teak2'); ceilfan(mb, I, 0, 2.2, h)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='studio')
    info.update(board=(.1, d - .12, 2.0), desk=(-1.35, 3.6, .98), door=(3.6, 2.5, 1.0))


# ------------------------------------------------------------------ NY producer office (1928)
def build_office(sc, M_, info):
    w, d, h = G.ROOMS['office']
    TW.walls(sc, M_, w, d, h, 'plank', 'green2', 'panel3', [(1.0, 2.6, 1.0, 3.0)], name='office', sky='skyd')
    mb, I = kit('office', M_, ['panel3', 'teak', 'teak2', 'brass', 'city', 'city2', 'citywin', 'skyd', 'safe', 'black', 'sheet', 'inkd', 'gold', 'carpetr', 'leather', 'lamp', 'white', 'green2', 'glass'])
    mb.box((0, d - .08, .6), (w, .06, 1.2), I['panel3']); mb.box((0, d - .1, 1.22), (w, .08, .06), I['teak'])   # wainscot
    for x in (1.0, 2.6):
        mb.box((x, d - .05, 2.0), (.08, .1, 2.0), I['teak'])
    mb.box((1.8, d - .05, 1.0), (1.7, .2, .08), I['teak']); mb.box((1.8, d - .05, 3.0), (1.7, .1, .08), I['teak']); mb.box((0, d - .1, h - .08), (w, .1, .14), I['teak']); mb.box((1.8, d - .05, 2.0), (1.6, .06, .05), I['teak'])
    rr = random.Random(2)                                                                # skyline outside
    for k in range(9):
        bx = -.5 + k * .7; bh = rr.uniform(4, 11); by = d + 3 + rr.uniform(0, 4)
        mb.box((bx, by, bh / 2 - 2), (.6, .6, bh), I['city' if k % 2 else 'city2'])
        for r in range(int(bh / .5)):
            if rr.random() < .45:
                mb.box((bx + rr.uniform(-.2, .2), by - .31, -1.6 + r * .5), (.08, .01, .12), I['citywin'])
    mb.box((1.8, d + 20, 8), (40, .2, 30), I['skyd'])
    mb.box((0, 2.2, .003), (4.0, 2.6, .01), I['carpetr'])
    dx, dy = -.9, 3.7                                                                    # big desk + leather chair
    mb.box((dx, dy, .76), (2.0, .9, .06), I['teak']); mb.box((dx - .7, dy, .38), (.55, .85, .76), I['teak2']); mb.box((dx + .7, dy, .38), (.55, .85, .76), I['teak2'])
    mb.box((dx, dy - .1, .82), (.5, .35, .02), I['sheet'], rz=.1); mb.box((dx + .5, dy, .85), (.3, .3, .06), I['brass'])
    mb.cyl((dx - .7, dy + .1, .9), .08, .12, I['black'], 12); mb.rod((dx - .7, dy + .1, .96), (dx - .7, dy + .1, 1.1), .012, I['black'])        # candlestick phone
    mb.cyl((dx - .7, dy + .1, 1.13), .045, .05, I['black'], 10); mb.rod((dx - .62, dy + .1, 1.0), (dx - .62, dy + .1, 1.14), .012, I['black'])
    mb.box((dx, dy + .75, .5), (.8, .7, .12), I['leather']); mb.box((dx, dy + 1.0, 1.05), (.8, .14, 1.0), I['leather'])
    mb.cyl((dx + .85, dy - .1, .98), .1, .3, I['green2'], 12, r2=.13); mb.ico((dx + .85, dy - .1, .96), .05, I['lamp'], 1)
    mb.box((-3.1, d - .45, .55), (.7, .6, 1.1), I['safe']); mb.cyl((-3.1, d - .76, .6), .1, .03, I['brass'], 16, rot=(math.pi / 2, 0, 0))
    for k, x in enumerate((-2.4, -.2)):                                                  # framed posters with generic doodles
        mb.box((x, d - .08, 2.15), (.9, .04, 1.1), I['gold']); mb.box((x, d - .1, 2.15), (.8, .02, 1.0), I['sheet'])
        RW_s = sketch; RW_s(mb, I, x, d - .115, 2.15, 'rabbit', 1.6)
    mb.box((-1.3, d - .12, 3.0), (2.0, .04, .3), I['black'])
    props.text_into(mb, 'PICTURES INC.', I['gold'], (-1.3, d - .15, 3.0), .2, kind='block', max_w=1.9)
    beams(mb, I, w, d, h, 'teak', 5); ceilfan(mb, I, -.4, 2.3, h)
    for x in (-2.6, 2.4):
        mb.rod((x, 2.0, h), (x, 2.0, 2.6), .012, I['brass']); mb.ico((x, 2.0, 2.55), .16, I['lamp'], 2, sq=(1, 1, .8))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(desk=(dx, dy - .3, .8), safe=(-3.1, d - .8, .8), window=(1.8, d, 2.0), door=(-3.4, 2.0, 1.0))


# ------------------------------------------------------------------ picture palace (1928)
def build_theater(sc, M_, info):
    w, d, h = G.ROOMS['theater']
    TW.walls(sc, M_, w, d, h, 'carpetr', 'velvet2', 'velvet2', [], name='theater', sky='sky')
    mb, I = kit('theater', M_, ['gold', 'gold2', 'curtainr', 'screenw', 'screenk', 'seatr', 'teak2', 'sconce', 'black', 'white', 'brass', 'pilaster'])
    sx, sw, shh, sz = 0, 3.6, 2.3, 2.75                                                  # the screen + steamboat cartoon frame (generic)
    mb.box((sx, d - .12, sz), (sw, .04, shh), I['screenw'])
    k_ = I['screenk']; y = d - .145; W_ = I['screenw']
    for i in range(9):                                                                   # hull built from strips (bow lifts at the right)
        hx = sx - 1.0 + i * .25; lift = .12 * max(0, i - 6)
        mb.box((hx, y, sz - .62 + lift / 2), (.26, .01, .26 + lift), k_)
    mb.box((sx - .15, y, sz - .32), (1.3, .01, .36), k_)                                 # cabin
    for k in range(4):
        mb.cyl((sx - .6 + k * .3, y - .002, sz - .32), .07, .01, W_, 14, rot=(math.pi / 2, 0, 0))   # portholes
    for ox in (-.4, .15):
        mb.box((sx + ox, y, sz + .12), (.14, .01, .55), k_); mb.box((sx + ox, y, sz + .41), (.2, .01, .05), k_)   # funnels
    for k in range(5):
        mb.ico((sx + .25 + k * .2, y, sz + .62 + k * .1), .07 + k * .03, k_, 1, sq=(1, .1, 1))
    mb.cyl((sx - .95, y - .002, sz - .5), .3, .01, k_, 20, rot=(math.pi / 2, 0, 0)); mb.cyl((sx - .95, y - .004, sz - .5), .2, .01, W_, 20, rot=(math.pi / 2, 0, 0))
    for k in range(6):
        mb.box((sx - .95, y - .006, sz - .5), (.44, .01, .03), k_, ry=k * math.pi / 3)   # paddle wheel spokes
    for i in range(9):
        mb.box((sx - 1.6 + i * .4, y, sz - .9), (.22, .01, .04), k_, ry=.35 * (-1) ** i)       # waves
    mb.box((sx, d - .2, sz + shh / 2 + .55), (sw + 2.2, .2, .5), I['gold'])                # proscenium
    for s in (-1, 1):
        mb.box((sx + s * (sw / 2 + 1.0), d - .2, (sz + shh / 2 + .3) / 2), (.4, .25, sz + shh / 2 + .3), I['gold'])
        for k in range(6):                                                                 # gathered red curtains
            mb.cyl((sx + s * (sw / 2 + .2 + k * .11), d - .32, 2.4), .08, 4.8, I['curtainr'], 10)
    for k in range(18):
        mb.cyl((sx - sw / 2 - .4 + k * .26, d - .3, 4.3), .09, .7, I['curtainr'], 10)         # valance
    mb.box((sx, d - 1.0, .5), (sw + 2.6, 1.2, 1.0), I['teak2']); mb.box((sx, d - .42, 1.02), (sw + 2.6, .05, .05), I['gold'])   # stage
    for x in (-4.0, 4.0):                                                                # wall sconces + gold pilasters
        mb.box((x, d - .8, 2.4), (.25, .2, 4.8), I['gold2']); mb.ico((x, d - 1.0, 3.1), .14, I['sconce'], 2, sq=(1, 1, 1.4))
    for r, yy in enumerate((d - 2.6, d - 3.6)):                                         # rows of red seats (backs low, chars stand between)
        for k in range(11):
            x = -4.0 + k * .8
            if abs(x) < .5 and r == 1:
                continue
            mb.box((x, yy, .3), (.62, .5, .14), I['seatr']); mb.box((x, yy - .2, .12), (.58, .08, .24), I['teak2']); mb.box((x, yy + .26, .62), (.62, .1, .62), I['seatr'])
            mb.box((x - .34, yy, .38), (.06, .5, .45), I['gold2'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='theater')
    info.update(screen=(sx, d - .15, sz), stage=(sx, d - 1.0, 1.0), seats=(0, d - 3.6, .5))
