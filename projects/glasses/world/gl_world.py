"""Procedural sets for 'Who invented glasses?' (Blender 5, game look). Ground z = 0 near the stage, camera looks from -y toward +y.
  hall        - modern front hall + a big standing coat rack (Earl says hi to it), mirror, shoe bench (1, 9)       [thoughts_world]
  arena       - Nero's box at the arena: marble floor, purple canopy on columns, railing, statue; arena sand, tiers, crowd (2)
  scriptorium - monastery writing room: stone walls, arched window, lectern with a big book, desks, candles, robe on a peg (3)
  village     - medieval Italian village (ball_world) + glassmaker stall: lenses, bottles, glass furnace (4, 5)
  georgian    - 1700s London spectacle shop / study: wood panels, fireplace, grandfather clock, glass counter, desk (6, 7)
  arctic      - Inuit camp: snow drifts, igloo of blocks, inukshuk, kayak on a rack, sled, drying rack, sea ice (8)"""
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
G.ROOMS['scriptorium'] = (6.4, 5.0, 3.4); G.WIN['scriptorium'] = (-1.3, 2.0, 1.0, 1.6)
G.ROOMS['georgian'] = (6.6, 5.0, 3.1); G.WIN['georgian'] = (1.5, 1.75, 1.3, 1.5)


def mats():
    M_ = TW.mats()
    for k, v in MW.mats().items():
        M_.setdefault(k, v)
    M_.update(
        wall2=G.solid((196, 184, 166), rough=.85, vary=.08, name='g_hallwall', wall=True), wall=G.solid((170, 150, 128), rough=.85, vary=.08, name='g_hallside', wall=True),
        glass=G.solid((200, 232, 240), rough=.04, coat=1.0, name='g_lensglass'), emerald=G.solid((30, 190, 110), rough=.05, coat=1.0, name='g_emerald'),
        coat=G.fabric((150, 60, 50), 'g_coat', 90), coat2=G.fabric((60, 80, 120), 'g_coat2', 90), scarf=G.fabric((230, 190, 60), 'g_scarf', 120),
        purple=G.fabric((110, 40, 130), 'g_purple', 70), drape=G.fabric((170, 36, 40), 'g_drape', 70), sandar=G.solid((214, 180, 128), rough=.95, vary=.12, micro=.6, name='g_arena'),
        seat=G.solid((196, 186, 166), rough=.7, vary=.1, micro=.4, name='g_seat'), podium=G.solid((150, 60, 44), rough=.7, name='g_podium'),
        cr1=G.fabric((200, 70, 60), 'g_cr1', 50), cr2=G.fabric((70, 110, 180), 'g_cr2', 50), cr3=G.fabric((230, 200, 120), 'g_cr3', 50), cr4=G.fabric((240, 236, 226), 'g_cr4', 50), cr5=G.fabric((90, 140, 80), 'g_cr5', 50),
        stonewall=G.bricks((128, 120, 108), (110, 104, 94), mortar=(80, 76, 70), name='g_stonewall'), flags=G.tiles((120, 112, 100), (104, 98, 88), size=.45, grout=(70, 66, 60), rough=.85, plane='floor', name='g_flags'),
        parch=G.solid((236, 222, 188), rough=.8, name='g_parch'), candle=G.solid((240, 230, 206), rough=.5, name='g_candle'), flame=M.emissive_lamp(color=(255, 170, 80), strength=7.0),
        robe=G.fabric((96, 64, 44), 'g_robe', 80), book1=G.solid((140, 44, 40), rough=.6, name='g_bk1'), book2=G.solid((50, 80, 120), rough=.6, name='g_bk2'), book3=G.solid((120, 96, 50), rough=.6, name='g_bk3'),
        panel=G.woodgrain((96, 60, 40), .8, coat=.25, name='g_panel18', scale=2.5), panel2=G.woodgrain((120, 80, 52), .8, coat=.25, name='g_panel18b', scale=2.5),
        firelit=M.emissive_lamp(color=(255, 120, 40), strength=5.0), clockface=G.solid((240, 232, 210), rough=.4, name='g_clockface'), rug18=G.fabric((130, 40, 46), 'g_rug18', 60),
        snow=G.solid((236, 242, 250), rough=.6, vary=.05, micro=.5, name='g_snow'), snowblk=G.solid((226, 234, 244), rough=.7, vary=.06, micro=.5, name='g_snowblk'),
        ice=G.solid((170, 210, 236), rough=.1, coat=.9, name='g_ice'), hide=G.fabric((150, 120, 90), 'g_hide', 40), seaice=OW.water(), fish=G.solid((150, 170, 190), rough=.3, coat=.6, name='g_fish'),
    )
    return M_


# ------------------------------------------------------------------ 1, 9. hall (TW) + a big standing coat rack
def build_hall(sc, M_, info):
    TW.build_hall(sc, M_, info)
    mb, I = kit('rack', M_, ['wood2', 'coat', 'coat2', 'scarf', 'black', 'glass', 'brass', 'white', 'pot', 'leaf'])
    rx, ry = -.88, 2.35
    mb.cyl((rx, ry, 1.0), .035, 2.0, I['wood2'], 10)
    for k in range(4):
        a = k * math.pi / 2 + .4; mb.rod((rx, ry, .2), (rx + .32 * math.cos(a), ry + .32 * math.sin(a), 0), .03, I['wood2'])
        mb.rod((rx, ry, 1.85), (rx + .2 * math.cos(a), ry + .2 * math.sin(a), 1.95), .02, I['brass'])
    mb.ico((rx, ry, 2.02), .05, I['brass'], 1)
    mb.cyl((rx + .05, ry - .1, 1.35), .26, 1.0, I['coat'], 14, r2=.14)                     # coat hanging on it (reads like a body)
    mb.ico((rx + .05, ry - .1, 1.86), .13, I['coat'], 1, sq=(1.3, 1, .6))
    mb.cyl((rx, ry, 2.12), .2, .03, I['black'], 18); mb.cyl((rx, ry, 2.22), .12, .2, I['black'], 16)   # hat on top = a head
    mb.rod((rx - .15, ry - .2, 1.8), (rx - .22, ry - .25, 1.1), .05, I['scarf'])
    mb.box((1.9, 3.5, 1.5), (.7, .04, 1.0), I['wood2']); mb.box((1.9, 3.47, 1.5), (.6, .02, .9), I['glass'])   # mirror
    G.plant(mb, (2.2, 2.9, 0), .9, I['pot'], I['leaf'], kind='fern')
    S.place(sc, mb.mesh(), (0, 0, 0), kind='rack')
    info.update(rack=(rx, ry, 1.9), mirror=(1.9, 3.45, 1.5))


# ------------------------------------------------------------------ 2. Nero's box at the arena
def build_arena(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    mb, I = kit('arena', M_, ['marble', 'marble2', 'gold', 'purple', 'drape', 'sandar', 'seat', 'podium', 'cr1', 'cr2', 'cr3', 'cr4', 'cr5', 'stone2', 'black', 'emerald', 'bark', 'jungle2'])
    mb.box((0, 1.6, -.06), (7.4, 6.4, .12), I['marble2'])
    for k in range(8):                                                                    # inlaid floor bands
        mb.box((-3.2 + k * .92, 1.6, .002), (.04, 6.2, .01), I['marble2'])
    mb.box((0, 3.85, .5), (7.2, .4, 1.0), I['marble']); mb.box((0, 3.85, 1.03), (7.4, .5, .06), I['gold'])   # railing wall
    for k in range(9):
        mb.box((-3.2 + k * .8, 3.62, .5), (.3, .03, .5), I['podium'])
    for x in (-3.0, 3.0):                                                                 # columns + purple canopy + red drapes
        MW.column(mb, (x, 3.6, 0), 3.4, .2, I)
        mb.box((x - .25 * (1 if x > 0 else -1), 3.4, 1.9), (.25, .2, 3.0), I['drape'])
    mb.box((0, 3.3, 3.55), (6.6, 1.2, .1), I['purple']); mb.box((0, 3.75, 3.4), (6.8, .08, .35), I['gold'])
    mb.box((.6, 2.8, .25), (1.1, .7, .5), I['marble2']); mb.box((.6, 2.8, .52), (1.15, .75, .06), I['purple'])   # emperor's couch
    sx, sy = -.85, 2.95                                                                  # statue on a pedestal (Earl says hi to it)
    mb.box((sx, sy, .4), (.6, .6, .8), I['marble2']); mb.box((sx, sy, .82), (.68, .68, .06), I['marble'])
    mb.cyl((sx, sy, 1.3), .18, .9, I['marble'], 14, r2=.22); mb.ico((sx, sy, 1.93), .15, I['marble'], 2)
    mb.rod((sx + .18, sy, 1.6), (sx + .45, sy - .1, 2.05), .05, I['marble']); mb.rod((sx - .18, sy, 1.6), (sx - .25, sy, 1.15), .05, I['marble'])
    mb.cyl((sx, sy, 1.0), .24, .3, I['marble'], 14, r2=.18)
    ax, ay, R0 = 0, 17, 11.0                                                              # the arena below
    mb.cyl((ax, ay, -3.0), R0, .1, I['sandar'], 64)
    for k in range(72):
        a = k * math.tau / 72; mb.box((ax + (R0 + .2) * math.cos(a), ay + (R0 + .2) * math.sin(a), -1.5), (1.0, .3, 3.0), I['podium'], rz=a + math.pi / 2)
    r = random.Random(4)
    for t_ in range(10):                                                                  # tiers + crowd
        rr = R0 + 1.0 + t_ * 1.0; z = t_ * .62
        n = int(rr * 4.2)
        for k in range(n):
            a = k * math.tau / n
            y = ay + rr * math.sin(a)
            if y < 4.5:
                continue
            mb.box((ax + rr * math.cos(a), y, z - .3), (math.tau * rr / n + .05, 1.0, .62), I['seat'], rz=a + math.pi / 2)
            if r.random() < .7:
                c = r.choice(['cr1', 'cr2', 'cr3', 'cr4', 'cr5']); px, py = ax + (rr + .1) * math.cos(a) + r.uniform(-.2, .2), y + r.uniform(-.1, .1)
                mb.cyl((px, py, z + .25), .16, .5, I[c], 8, r2=.12); mb.ico((px, py, z + .6), .12, I['seat'], 1)
    for k in range(60):                                                                   # top arcade
        a = k * math.tau / 60; rr = R0 + 11.5; y = ay + rr * math.sin(a)
        if y < 6:
            continue
        mb.cyl((ax + rr * math.cos(a), y, 7.6), .3, 3.2, I['marble2'], 10)
    for k in range(2):                                                                    # two tiny gladiators on the sand
        gx, gy = -1.0 + k * 1.6, 14.0
        mb.cyl((gx, gy, -2.55), .12, .8, I['cr1' if k else 'cr2'], 8); mb.ico((gx, gy, -2.05), .11, I['podium'], 1); mb.box((gx + .2 * (1 - 2 * k), gy, -2.4), (.04, .04, .5), I['stone2'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='arena')
    info.update(statue=(sx, sy, 1.95), rail=(0, 3.7, 1.05), sand=(ax, 14, -3), couch=(.6, 2.8, .55))


# ------------------------------------------------------------------ 3. monastery scriptorium
def build_scriptorium(sc, M_, info):
    w, d, h = 6.4, 5.0, 3.4
    TW.walls(sc, M_, w, d, h, 'flags', 'stonewall', 'stonewall', [(-1.8, -.8, 1.2, 2.8)], name='scrip', sky='sky')
    mb, I = kit('scrip', M_, ['oldwood', 'parch', 'candle', 'flame', 'robe', 'book1', 'book2', 'book3', 'black', 'iron', 'glass', 'stonewall', 'rug18', 'leaf', 'pot'])
    mb.box((-1.3, d - .05, 2.85), (1.1, .3, .12), I['stonewall'], rx=0)                    # arch hint over the window
    for k in range(5):
        a = math.pi * k / 4; mb.box((-1.3 + .5 * math.cos(a), d - .02, 2.8 + .35 * math.sin(a)), (.22, .3, .14), I['stonewall'], ry=-a + math.pi / 2)
    for k in range(6):                                                                    # ceiling beams
        mb.box((-2.9 + k * 1.15, 2.0, h - .12), (.18, 6.0, .22), I['oldwood'])
    lx, ly = .9, 3.3                                                                      # lectern with a huge open book
    mb.cyl((lx, ly, .5), .08, 1.0, I['oldwood'], 10); mb.box((lx, ly, .02), (.5, .5, .04), I['oldwood'])
    mb.box((lx, ly, 1.08), (.75, .5, .05), I['oldwood'], rx=-.35)
    for s in (-1, 1):
        mb.box((lx + s * .19, ly - .02, 1.13), (.36, .46, .03), I['parch'], rx=-.35, ry=-s * .06)
    for k in range(5):
        mb.box((lx + .19, ly - .1 + k * .07, 1.14 + k * .025), (.26, .015, .005), I['black'], rx=-.35)
    for k, x in enumerate((-2.2, 2.3)):                                                   # slanted writing desks + stools
        mb.box((x, 3.6, .45), (1.0, .6, .9), I['oldwood']); mb.box((x, 3.55, .95), (1.1, .7, .05), I['oldwood'], rx=-.25)
        mb.box((x - .2, 3.5, .99), (.45, .32, .02), I['parch'], rx=-.25); mb.cyl((x + .35, 3.5, 1.0), .03, .08, I['black'], 8)
        mb.cyl((x, 2.95, .25), .2, .5, I['oldwood'], 12)
    for x, y in ((-1.9, 3.75), (2.6, 3.75), (lx + .45, ly + .05)):                        # candles
        z = 1.0 if x != lx + .45 else 1.15
        mb.cyl((x, y, z + .1), .035, .2, I['candle'], 10); mb.ico((x, y, z + .24), .025, I['flame'], 1, sq=(1, 1, 1.8))
    for k in range(4):                                                                    # shelves of books on the right wall
        z = .5 + k * .55; mb.box((w / 2 - .25, 2.2, z), (.4, 1.8, .04), I['oldwood'])
        for j in range(16):
            mb.box((w / 2 - .25, 1.4 + j * .1, z + .16), (.3, .07, .28 + .05 * (j % 3)), I[('book1', 'book2', 'book3', 'parch')[(j + k) % 4]])
    px, py = -1.85, 3.1                                                                   # robe on a peg stand (Earl says hi)
    mb.cyl((px + .28, py + .25, 1.0), .03, 2.0, I['oldwood'], 8); mb.box((px + .28, py + .25, .02), (.4, .4, .04), I['oldwood'])
    mb.rod((px + .28, py + .25, 1.95), (px + .28, py, 1.95), .025, I['oldwood'])
    mb.cyl((px + .28, py, 1.25), .28, 1.2, I['robe'], 14, r2=.12); mb.ico((px + .28, py, 1.9), .16, I['robe'], 1, sq=(1, 1, 1.1))
    mb.box((0, 2.2, .005), (2.6, 1.6, .01), I['rug18'])
    G.plant(mb, (-2.8, 4.4, 0), .7, I['pot'], I['leaf'], kind='broad')
    S.place(sc, mb.mesh(), (0, 0, 0), kind='scrip')
    info.update(book=(lx, ly - .05, 1.15), lectern=(lx, ly, 1.1), robe=(px + .28, py, 1.85), window=(-1.3, d, 2.0))


# ------------------------------------------------------------------ 4, 5. Italian village (ball) + glassmaker stall
def build_village(sc, M_, info):
    BW.build_village(sc, M_, info)
    mb, I = kit('glassstall', M_, ['oldwood', 'glass', 'emerald', 'drape', 'stone2', 'firelit', 'black', 'sack', 'iron', 'pig', 'pig2'])
    tx, ty = -.9, 3.6
    mb.box((tx, ty, .42), (1.5, .7, .06), I['oldwood'])
    for a in (-1, 1):
        for b in (-1, 1):
            mb.box((tx + a * .68, ty + b * .3, .2), (.06, .06, .4), I['oldwood'])
        mb.rod((tx + a * .74, ty - .35, 0), (tx + a * .74, ty - .35, 2.0), .04, I['oldwood']); mb.rod((tx + a * .74, ty + .35, 0), (tx + a * .74, ty + .35, 2.0), .04, I['oldwood'])
    mb.box((tx, ty, 2.0), (1.7, .95, .05), I['drape'], rx=.12)
    mb.box((tx, ty, .46), (1.3, .55, .015), I['sack'])
    for k in range(10):                                                                   # lenses + rivet spectacles laid out
        x = tx - .5 + (k % 5) * .25; y = ty - .1 + (k // 5) * .22
        mb.cyl((x, y, .47), .06, .012, I['glass'], 16)
    for k in range(3):
        x = tx - .4 + k * .4; mb.cyl((x, ty + .25, .58), .06, .22, I['glass'], 12, r2=.03)   # bottles
    BW.pig_model(mb, (1.15, 3.5, 0), I, .9, rz=math.radians(200))                       # a pig wandered over (Earl says hi)
    fx, fy = -2.4, 4.9                                                                    # small glass furnace with a glowing mouth
    mb.ico((fx, fy, .7), .85, I['stone2'], 2, sq=(1, 1, 1.0)); mb.box((fx + .2, fy - .7, .55), (.4, .1, .35), I['firelit'])
    mb.cyl((fx, fy, 1.6), .14, .6, I['stone2'], 10)
    mb.rod((fx + .7, fy - .4, .2), (fx + .3, fy - .9, 1.0), .025, I['iron'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='glassstall')
    info.update(stall=(tx, ty, .5), lenses=(tx - .2, ty, .5), furnace=(fx + .2, fy - .7, .6), pig2=(1.15, 3.5, .6))


# ------------------------------------------------------------------ 6, 7. 1700s London spectacle shop / study
def build_georgian(sc, M_, info):
    w, d, h = 6.6, 5.0, 3.1
    TW.walls(sc, M_, w, d, h, 'wood', 'panel', 'panel2', [(.85, 2.15, 1.0, 2.5)], name='geo', sky='sky')
    mb, I = kit('geo', M_, ['panel2', 'oldwood', 'glass', 'brass', 'gold', 'firelit', 'stone2', 'black', 'clockface', 'rug18', 'book1', 'book2', 'book3', 'parch', 'candle', 'flame', 'white'])
    for k in range(3):                                                                    # small window panes
        mb.box((1.5, d - .02, 1.0 + k * .5), (1.3, .05, .04), I['white'])
    for k in range(4):
        mb.box((.85 + k * .43, d - .02, 1.75), (.04, .05, 1.5), I['white'])
    for k in range(int(w / .6)):                                                          # wainscot rail
        pass
    mb.box((0, d - .09, 1.0), (w, .04, .06), I['oldwood']); mb.box((0, d - .09, .05), (w, .05, .1), I['oldwood'])
    fx = -.35                                                                              # fireplace
    mb.box((fx, d - .3, .65), (1.5, .5, 1.3), I['stone2']); mb.box((fx, d - .52, .45), (.8, .1, .7), I['black'])
    mb.box((fx, d - .5, .3), (.6, .1, .3), I['firelit']); mb.box((fx, d - .35, 1.35), (1.8, .65, .08), I['oldwood'])
    for k in range(2):
        mb.cyl((fx - .5 + k, d - .4, 1.5), .04, .22, I['brass'], 10)
    G.frame(mb, (fx, d - .09, 2.15), .9, .7, I['gold'], I['book2'])
    cx, cy = -1.4, 4.1                                                                   # grandfather clock (Earl says hi)
    mb.box((cx, cy, .9), (.55, .4, 1.8), I['oldwood']); mb.box((cx, cy, 2.15), (.65, .45, .7), I['oldwood'])
    mb.cyl((cx, cy - .23, 2.15), .22, .03, I['clockface'], 24, rot=(math.pi / 2, 0, 0)); mb.cyl((cx, cy - .24, 2.15), .24, .02, I['brass'], 24, rot=(math.pi / 2, 0, 0))
    mb.box((cx, cy - .26, 2.2), (.015, .01, .16), I['black']); mb.box((cx + .05, cy - .26, 2.15), (.1, .01, .015), I['black'])
    mb.box((cx, cy - .21, 1.0), (.25, .02, .7), I['glass']); mb.cyl((cx, cy - .2, .8), .08, .02, I['brass'], 16, rot=(math.pi / 2, 0, 0))
    mb.box((cx, cy, 2.55), (.7, .5, .12), I['oldwood'])
    gx, gy = 2.2, 2.9                                                                     # glass counter with spectacles
    mb.box((gx, gy, .45), (1.6, .6, .9), I['oldwood']); mb.box((gx, gy, .93), (1.6, .6, .05), I['glass'])
    for k in range(5):
        x = gx - .6 + k * .3; mb.cyl((x - .05, gy, .97), .04, .01, I['glass'], 12); mb.cyl((x + .05, gy, .97), .04, .01, I['glass'], 12); mb.box((x, gy, .97), (.04, .01, .01), I['brass'])
    dx, dy = 1.0, 3.7                                                                      # desk with candles, books, quill
    mb.box((dx, dy, .75), (1.4, .7, .05), I['oldwood'])
    for a in (-1, 1):
        mb.box((dx + a * .62, dy, .37), (.1, .6, .74), I['oldwood'])
    for k in range(4):
        mb.box((dx - .5 + k * .1, dy + .15, .9), (.08, .22, .26), I[('book1', 'book2', 'book3', 'parch')[k]])
    mb.box((dx + .2, dy - .1, .78), (.4, .3, .01), I['parch'])
    mb.cyl((dx + .5, dy, .88), .03, .22, I['candle'], 10); mb.ico((dx + .5, dy, 1.03), .025, I['flame'], 1, sq=(1, 1, 1.8))
    for k in range(4):                                                                    # bookcase on the right wall
        z = .4 + k * .55; mb.box((w / 2 - .25, 4.0, z), (.4, 1.4, .04), I['oldwood'])
        for j in range(12):
            mb.box((w / 2 - .25, 3.4 + j * .1, z + .16), (.3, .07, .28 + .05 * (j % 3)), I[('book1', 'book2', 'book3')[(j + k) % 3]])
    mb.box((0, 2.2, .005), (3.4, 2.0, .01), I['rug18'])
    mb.cyl((2.6, 4.4, .6), .03, 1.2, I['brass'], 8); mb.ico((2.6, 4.4, 1.35), .25, I['book2'], 2)   # globe on a stand
    S.place(sc, mb.mesh(), (0, 0, 0), kind='geo')
    info.update(clock=(cx, cy - .25, 2.15), counter=(gx, gy, .95), desk=(dx, dy, .8), fire=(fx, d - .5, .4))


# ------------------------------------------------------------------ 8. Inuit camp on the sea ice
def build_arctic(sc, M_, info):
    OW.HF[0] = lambda x, y: 0.0
    OW.dune_mesh('snowfield', M_['snow'], (-60, 60), (-6, 90), 120, OW.dunes_h(.8, 4, .4))
    mb, I = kit('arctic', M_, ['snowblk', 'snow', 'ice', 'hide', 'oldwood', 'stone2', 'rock', 'black', 'seaice', 'leather2', 'fish'])
    ix, iy, R_ = -1.5, 6.6, 1.6                                                           # igloo of blocks + entrance tunnel
    for row in range(7):
        a0 = row / 7 * math.pi / 2; a1 = (row + 1) / 7 * math.pi / 2; rr = R_ * math.cos((a0 + a1) / 2); z = R_ * math.sin((a0 + a1) / 2) - .1
        n = max(4, int(rr * 9))
        for k in range(n):
            a = (k + .5 * (row % 2)) * math.tau / n
            mb.box((ix + rr * math.cos(a), iy + rr * math.sin(a), z), (math.tau * rr / n * .96, .3, R_ * math.pi / 2 / 7 * .94), I['snowblk'], rx=(a0 + a1) / 2 - math.pi / 2, rz=a + math.pi / 2)
    mb.ico((ix, iy, R_ - .1), .2, I['snowblk'], 1)
    for k in range(4):
        mb.box((ix + .6, iy - 1.6 + k * .02, .4), (.9, .3, .8), I['snowblk'])
    mb.box((ix + .6, iy - 1.75, .35), (.5, .05, .6), I['black'])
    kx, ky = -1.15, 3.1                                                                   # inukshuk (Earl says hi to it)
    for p, s in (((0, 0, .25), (.5, .4, .5)), ((0, 0, .65), (.22, .3, .3)), ((-.2, 0, .65), (.2, .3, .3)), ((0, 0, .95), (.9, .35, .2)), ((0, 0, 1.22), (.4, .35, .35)), ((0, 0, 1.5), (.3, .3, .2))):
        mb.box((kx + p[0], ky + p[1], p[2]), s, I['stone2'])
    for s in (-1, 1):                                                                     # kayak on a rack
        mb.rod((2.3 + s * .9, 5.0, 0), (2.3 + s * .9, 5.0, 1.0), .05, I['oldwood'])
    mb.rod((1.3, 5.0, 1.0), (3.3, 5.0, 1.0), .04, I['oldwood'])
    mb.ico((2.3, 5.0, 1.15), .4, I['hide'], 2, sq=(3.2, .5, .35))
    sx, sy = 1.4, 3.3                                                                     # sled with furs
    for s in (-1, 1):
        mb.box((sx + s * .3, sy, .06), (.05, 1.6, .06), I['oldwood'])
    for k in range(6):
        mb.box((sx, sy - .7 + k * .28, .16), (.7, .1, .05), I['oldwood'])
    mb.box((sx, sy, .25), (.6, .9, .14), I['hide'])
    for k in range(3):                                                                    # fish drying rack
        mb.rod((-.2 + k * .8, 7.0, 0), (-.2 + k * .8, 7.0, 1.4), .04, I['oldwood'])
    mb.rod((-.3, 7.0, 1.35), (1.5, 7.0, 1.35), .03, I['oldwood'])
    for k in range(6):
        mb.ico((-.1 + k * .3, 7.0, 1.1), .08, I['fish'], 1, sq=(.6, .4, 2.2))
    mb.box((0, 40, -.3), (200, 40, .2), I['seaice'])                                       # open water + floes far away
    r = random.Random(3)
    for k in range(14):
        mb.box((r.uniform(-40, 40), r.uniform(24, 34), -.1), (r.uniform(2, 6), r.uniform(1, 3), .3), I['ice'], rz=r.uniform(0, 3))
    for k, (x, y, s) in enumerate(((-50, 90, 30), (-10, 110, 40), (40, 95, 28), (75, 80, 20))):   # snowy mountains
        for j in range(4):
            mb.ico((x + (j - 1.5) * s * .5, y + (j % 2) * 8, s * (.25 - .04 * abs(j - 1.5))), s * (.55 - .08 * abs(j - 1.5)), I['snow'], 2, sq=(1, 1, .7))
    for k in range(30):
        mb.ico((r.uniform(-6, 6), r.uniform(.5, 9), .02), r.uniform(.1, .3), I['snowblk'], 1, sq=(1, 1, .3))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='arctic')
    info.update(inukshuk=(kx, ky, 1.5), igloo=(ix, iy, 1.2), kayak=(2.3, 5.0, 1.2), sled=(sx, sy, .3))
