"""Procedural game-look sets for 'What if you could hear everyone's thoughts?' (chapters 0-1).
Ground / floor z = 0, camera looks from -y toward +y. Every builder fills `info` with named 3D points for the acting.
Sets: elevator, roof (night storm), bedroom, kitchen, hall (front door), living."""
import math, random, sys
sys.path.insert(0, '/home/user/everest_build/world'); sys.path.insert(0, '/home/user/cig_build/world')
import bpy
from blender_look import materials as M, scatter as S
import props
import cig_world as CW
import gamelook as G
from cig_world import desk, chair

R = random.Random(23)


def mats():
    M_ = CW.mats(); g = M.get
    M_.update(bub=g('plastic', color=(214, 232, 246), rough=.12), concrete=g('plaster', color=(150, 150, 146), rough=.9), cardboard=g('paper', color=(190, 150, 100)),
              orange=g('plaster', color=(236, 130, 50), rough=.5), purple=g('plaster', color=(130, 90, 180), rough=.5), tar=g('matte', color=(58, 56, 60), rough=.95),
              brushed=g('steel'), panel=g('wood_grain', color=(110, 70, 44)), led=M.emissive_lamp(color=(255, 120, 40), strength=4.0),
              ceilp=M.emissive_lamp(color=(255, 238, 210), strength=1.2), winlit=M.emissive_lamp(color=(255, 196, 110), strength=2.4),
              tv=M.emissive_lamp(color=(120, 170, 230), strength=1.2), blanket=g('cloth', color=(70, 120, 190)), pillow=g('cloth', color=(240, 236, 226)),
              fridge=g('enamel', color=(236, 238, 240)), counter=g('stone', color=(200, 196, 188)), cab=g('enamel', color=(120, 170, 160)),
              doorc=g('enamel', color=(170, 50, 46)), curtain=g('cloth', color=(240, 150, 170)), curtain2=g('cloth', color=(120, 200, 220)), mat=g('cloth', color=(150, 110, 70)))
    M_ = G.game_mats(M_)
    M_.update(blanket=G.fabric((70, 120, 190), name='g_blanket'), pillow=G.fabric((240, 236, 226), name='g_pillow', scale=320), mat=G.fabric((150, 110, 70), name='g_mat', scale=120),
              curtain=G.fabric((240, 150, 170), name='g_curt'), cab=G.solid((120, 170, 160), rough=.35, coat=.4, name='g_cab'), counter=G.solid((200, 196, 188), rough=.3, coat=.5, micro=.1, name='g_counter'),
              fridge=G.solid((236, 238, 240), rough=.25, coat=.6, name='g_fridge'), panel=G.woodgrain((120, 76, 48), name='g_panel'), elevw=G.solid((132, 140, 150), rough=.45, coat=.3, micro=.08, name='g_elevw'), tar=G.solid((58, 56, 60), rough=.95, vary=.12, micro=.5, name='g_tar'))
    return M_


def walls(sc, M_, w, d, h, floor, wall, side, holes=(), name='room', ceil=True, sky=None):
    """open-front room like cig_world.room, but the back wall gets real rectangular holes [(x0, x1, z0, z1)] (doors / windows)"""
    mb = S.MB(name, [M_[floor], M_[wall], M_[side], M_['wood2'], M_[sky or 'sky']])
    mb.box((0, d / 2 - .5, -.05), (w + .4, d + 1, .1), 0)
    xs = sorted({-w / 2, w / 2, *[v for hh in holes for v in hh[:2]]})
    for a, b in zip(xs, xs[1:]):
        cut = sorted([(hh[2], hh[3]) for hh in holes if hh[0] <= a and hh[1] >= b])
        z = 0.0
        for z0, z1 in cut + [(h, h)]:
            if z0 > z + 1e-3:
                mb.box(((a + b) / 2, d, (z + z0) / 2), (b - a, .15, z0 - z), 1)
            z = max(z, z1)
    mb.box((-w / 2, d / 2 - .5, h / 2), (.15, d + 1, h), 2); mb.box((w / 2, d / 2 - .5, h / 2), (.15, d + 1, h), 2)
    if ceil:
        mb.box((0, d / 2 - .5, h + .05), (w + .4, d + 1, .1), 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind=name)


def win_glass(mb, x, d, z, ww, wh, mt_frame, mt_glass=None):
    mb.box((x, d + .02, z), (.05, .05, wh), mt_frame); mb.box((x, d + .02, z), (ww, .05, .05), mt_frame)


def outside(mb, I, x0, d, k=7):
    """what you see through a back-wall hole: hedge, trees, a house front"""
    for j in range(k):
        mb.ico((x0 - 1.4 + j * .45, d + 1.0, .5), .4, I['leaf'], 2)
    for dx in (-.9, .8):
        mb.cyl((x0 + dx, d + 2.4, .9), .08, 1.8, I['wood'], 8); mb.ico((x0 + dx, d + 2.4, 2.1), .7, I['green'], 2)
    mb.box((x0 + .2, d + 3.4, 1.4), (3.0, .2, 2.8), I['red']); mb.box((x0 + .2, d + 3.3, 1.6), (.5, .05, .5), I['white'])


# ------------------------------------------------------------------ 1-4. office elevator
def build_elevator(sc, M_, info):
    w, d, h = 3.4, 2.5, 2.7
    walls(sc, M_, w, d, h, 'tile', 'elevw', 'elevw', name='elevator')
    mb = S.MB('elev', [M_['panel'], M_['brushed'], M_['chrome'], M_['ceilp'], M_['led'], M_['black'], M_['white'], M_['steel'], M_['rug'], M_['metal'], M_['leaf']])
    for x in (-1.1, 0, 1.1):                                                                                        # wood panels on the back wall
        mb.box((x, d - .09, 1.05), (1.0, .03, 1.5), 0)
    for xs in (-1, 1):
        for y in (.5, 1.6):
            mb.box((xs * (w / 2 - .09), y, 1.05), (.03, .95, 1.5), 0)
    mb.rod((-w / 2 + .2, d - .16, .95), (w / 2 - .2, d - .16, .95), .025, 2)                                         # handrails
    for xs in (-1, 1):
        mb.rod((xs * (w / 2 - .16), .1, .95), (xs * (w / 2 - .16), d - .2, .95), .025, 2)
    for x in (-1.0, 0, 1.0):                                                                                         # ceiling light panels
        mb.box((x, d / 2, h - .02), (.8, 1.6, .03), 3)
    mb.box((1.5, .25, 1.25), (.04, .28, .6), 5)                                                                       # button panel on the right wall
    for k in range(8):
        mb.cyl((1.47, .17 + (k % 2) * .16, 1.05 + (k // 2) * .12), .03, .02, 4 if k == 5 else 6, 12, rot=(0, math.pi / 2, 0))
    mb.box((0, d - .09, 2.35), (.7, .03, .22), 5); props.text_into(mb, '▲ 12', 4, (0, d - .11, 2.35), .14, kind='block', max_w=.6)   # floor display
    for xs in (-1, 1):                                                                                               # door jambs + lobby wall around the open front
        mb.box((xs * (w / 2 + .1), -.35, h / 2), (.3, .2, h), 9); mb.box((xs * (w / 2 + .1 + 3.0), -.45, 2.0), (6.0, .1, 4.0), 0)
        mb.box((xs * (w / 2 + .9), -.52, 1.3), (.12, .04, .3), 5); mb.cyl((xs * (w / 2 + .9), -.55, 1.38), .035, .02, 4, 12, rot=(math.pi / 2, 0, 0))
    mb.box((0, -.4, h + .7), (w + 1.0, .2, 1.4), 0)
    for xs in (-1, 1):
        G.plant(mb, (xs * (w / 2 + 1.6), -.9, 0), 1.3, 9, 10)
    mb.box((0, -.2, .006), (w - .2, .3, .012), 7)                                                                    # door sill track
    mb.box((0, 1.2, .006), (2.0, 1.4, .01), 8)                                                                       # floor mat
    S.place(sc, mb.mesh(), (0, 0, 0), kind='elevator')
    info.update(display=(0, d - .12, 2.35), buttons=(1.45, .3, 1.25), rail=(0, d - .16, .95))


# ------------------------------------------------------------------ 5-6. flat roof at night, TV antenna, the city below
def build_roof(sc, M_, info):
    g = S.MB('roof', [M_['tar'], M_['brick'], M_['side'], M_['steel'], M_['metal'], M_['winlit'], M_['black'], M_['white'], M_['red'], M_['wood2'], M_['concrete']])
    g.box((0, 3.0, -.1), (12, 10, .2), 0)                                                                            # roof deck
    for xs in (-1, 1):                                                                                               # parapet
        g.box((xs * 6, 3.0, .25), (.25, 10, .5), 1)
    g.box((0, 8.0, .25), (12, .25, .5), 1)
    g.box((-2.2, 4.4, .9), (.8, .6, 1.8), 1); g.box((-2.2, 4.4, 1.85), (.95, .75, .1), 2)                             # chimney
    ax, ay = 1.1, 3.4                                                                                                # TV antenna mast, bent
    g.rod((ax, ay, 0), (ax, ay, 2.4), .05, 3); g.box((ax, ay, .1), (.4, .4, .2), 4)
    for k, z in enumerate((1.7, 2.0, 2.3)):
        L = .9 - k * .2; g.rod((ax - L / 2, ay, z), (ax + L / 2, ay, z + (.12 if k == 1 else 0)), .028, 3)
    g.rod((ax, ay, 2.4), (ax + .35, ay - .1, 2.65), .02, 3)
    for k in range(2):                                                                                               # guy wires
        g.rod((ax, ay, 1.6), (ax + (-1.4 if k else 1.4), ay + .9, .02), .005, 6)
    g.box((-.9, 2.2, .12), (.9, .9, .24), 4); g.box((-.9, 2.2, .26), (.8, .8, .04), 6)                                # roof hatch (open)
    g.box((-.9, 2.65, .62), (.8, .05, .8), 4, rx=-.5)
    g.cyl((3.4, 5.0, .9), .55, 1.0, 4, 16); g.cyl((3.4, 5.0, .2), .1, .4, 3, 8)                                     # AC unit / vent
    g.box((3.6, 2.4, .4), (1.0, .7, .8), 2);
    for k in range(4):
        g.box((3.6, 2.04, .2 + k * .16), (.9, .02, .05), 6)
    g.cyl((-4.2, 6.0, .3), .25, .6, 3, 12, rot=(math.pi / 2, 0, 0))                                                  # pipe vent
    for k in range(9):                                                                                               # neighbouring buildings below, lit windows
        x = -16 + k * 4 + R.uniform(-.6, .6); y = R.uniform(14, 26); hh = R.uniform(2, 9); ww = R.uniform(2.5, 3.8)
        g.box((x, y, hh / 2 - 6), (ww, 3, hh + 12), [1, 2, 10][k % 3])
        for j in range(int(ww / .9)):
            for i in range(int((hh + 6) / 1.6)):
                if R.random() < .45:
                    g.box((x - ww / 2 + .5 + j * .9, y - 1.52, hh - .8 - i * 1.6), (.45, .02, .7), 5)
        if k % 3 == 1:
            g.cyl((x, y, hh + 1.2), .9, 1.4, 9, 12); g.cyl((x, y, hh + 2.0), 1.0, .2, 9, 12, r2=.1)                    # water tower
    S.place(sc, g.mesh(), (0, 0, 0), kind='roof')
    info.update(antenna=(ax, ay, 2.2), mast=(ax, ay, 1.3), hatch=(-.9, 2.2, .3), chimney=(-2.2, 4.4, 1.9), sky=(0, 6, 4.5))


# ------------------------------------------------------------------ 7. bedroom, morning
def build_bedroom(sc, M_, info):
    w, d, h = 6.4, 4.6, 2.8; holes = [(-2.2, -1.0, .9, 2.1)]
    walls(sc, M_, w, d, h, 'floor', 'wall', 'wall2', holes, name='bedroom')
    mb = S.MB('bed', [M_['wood2'], M_['blanket'], M_['pillow'], M_['white'], M_['black'], M_['lamp'], M_['rug'], M_['wood'], M_['leaf'], M_['green'], M_['red'], M_['yellow'], M_['shade'], M_['steel']])
    I = dict(leaf=8, green=9, red=10, white=3, wood=7)
    bx, by = .5, 3.3                                                                                                 # bed against the back wall
    mb.box((bx, by, .2), (2.1, 1.9, .3), 0); mb.box((bx, by, .45), (2.0, 1.8, .22), 3)
    mb.box((bx - .1, by - .15, .58), (2.05, 1.55, .06), 1); mb.box((bx, by + .97, .7), (2.1, .08, 1.1), 0)          # blanket + headboard
    for dx in (-.5, .5):
        mb.box((bx + dx, by + .7, .65), (.7, .35, .14), 2)
    for xx in (bx - 1.4, bx + 1.4):                                                                                  # nightstands, lamp, alarm clock
        mb.box((xx, by + .6, .28), (.5, .45, .56), 7)
    mb.cyl((bx - 1.4, by + .6, .75), .06, .35, 4, 10); mb.cyl((bx - 1.4, by + .6, .98), .18, .22, 12, 16)
    mb.box((bx + 1.4, by + .55, .64), (.22, .1, .14), 10); mb.box((bx + 1.4, by + .49, .64), (.16, .01, .08), 5)
    mb.box((0, 1.6, .006), (2.6, 1.6, .01), 6)
    mb.box((-2.6, 2.0, 1.0), (.6, 1.4, 2.0), 7); mb.box((-2.29, 2.0, 1.0), (.01, .02, 1.9), 0)                    # wardrobe
    for zz in (.95, 1.05):
        mb.box((-2.29, 1.9 + (zz - 1) * 2, 1.0), (.02, .04, .2), 13)
    mb.box((2.6, 1.5, .4), (.5, .9, .8), 7)                                                                         # dresser + clothes pile
    mb.ico((2.6, 1.5, .9), .25, 1, 1, sq=(1.3, 1, .5))
    win_glass(mb, -1.6, d, 1.5, 1.2, 1.2, 0)
    for k in range(5):                                                                                               # book stack + slippers + plant
        mb.box((bx + 1.4 + .01 * k, by + .7, .58 + .045 * k), (.24 - .02 * k, .17, .04), [10, 11, 1, 9, 7][k])
    for dx in (-.08, .08):
        mb.box((bx - .9 + dx, 2.1, .03), (.1, .26, .06), 1); mb.ico((bx - .9 + dx, 2.18, .06), .06, 2, 2, sq=(1, 1.2, .6))
    mb.box((-2.6, 2.0, 2.05), (.5, .5, .1), 10)                                                                    # suitcase on the wardrobe
    G.plant(mb, (2.6, 1.15, .8), .5, 10, 8, kind='snake'); mb.box((0, 1.3, .006), (.6, .4, .012), 3)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='bedroom')
    info.update(bed=(bx - .4, 2.4, .62), pillow=(bx, by + .7, .7), clock=(bx + 1.4, by + .5, .66), window=(-1.6, d, 1.5), wall=(1.6, d - .1, 1.6))


# ------------------------------------------------------------------ 8. kitchen
def build_kitchen(sc, M_, info):
    w, d, h = 6.4, 4.4, 2.8; holes = [(-.6, .6, 1.1, 2.0)]
    walls(sc, M_, w, d, h, 'lino', 'tile', 'wall3', holes, name='kitchen')
    mb = S.MB('kit', [M_['cab'], M_['counter'], M_['fridge'], M_['steel'], M_['black'], M_['white'], M_['red'], M_['wood'], M_['leaf'], M_['green'], M_['yellow'], M_['blue'], M_['lamp']])
    I = dict(leaf=8, green=9, red=6, white=5, wood=7)
    for x0, x1 in ((-2.6, 1.6),):                                                                                    # base cabinets + counter along the back
        n = int((x1 - x0) / .6)
        for k in range(n):
            x = x0 + .3 + k * .6; mb.box((x, d - .4, .43), (.58, .6, .86), 0); mb.box((x, d - .71, .75), (.2, .02, .03), 3)
        mb.box(((x0 + x1) / 2, d - .4, .89), (x1 - x0 + .04, .66, .05), 1)
        for k in range(n):
            x = x0 + .3 + k * .6
            if abs(x) > .7:
                mb.box((x, d - .25, 1.85), (.58, .35, .7), 0)                                                        # wall cabinets
    mb.box((-.0, d - .4, .9), (.7, .45, .04), 3); mb.rod((0, d - .2, .9), (0, d - .35, 1.25), .02, 3)                 # sink + tap
    mb.box((-1.5, d - .4, .93), (.6, .55, .03), 4)                                                                    # stove top
    for k in range(4):
        mb.cyl((-1.65 + (k % 2) * .3, d - .5 + (k // 2) * .22, .95), .08, .01, 6 if k == 1 else 4, 14)
    mb.cyl((-1.65, d - .5, 1.02), .13, .14, 3, 16)                                                                    # pot
    mb.box((2.4, d - .45, .95), (.8, .75, 1.9), 2); mb.box((2.02, d - .45, 1.25), (.02, .7, .01), 3)                 # fridge
    mb.box((2.02, d - .2, 1.55), (.03, .03, .35), 3); mb.box((2.02, d - .2, .7), (.03, .03, .35), 3)
    for k, c in enumerate((10, 6, 11)):
        mb.box((2.4 + (k - 1) * .2, d - .83, 1.5 + (k % 2) * .25), (.1, .01, .1), c)                                 # fridge magnets
    desk(mb, (-1.4, 1.6, 0), 1.2, .8, mt=7, ml=7); chair(mb, (-1.4, 2.2, 0), 1, mt=7); chair(mb, (-2.1, 1.6, 0), 1, mt=7)
    mb.cyl((-1.2, 1.6, .82), .05, .1, 6, 12); mb.box((-1.6, 1.5, .78), (.3, .2, .02), 5)                             # mug, newspaper
    mb.cyl((.9, 1.8, .03), .14, .06, 11, 18); mb.cyl((.9, 1.8, .065), .11, .01, 10, 14)                             # cat bowl (with kibble)
    mb.box((.6, 3.2, .3), (.3, .2, .6), 10); props.text_into(mb, 'MEOW CHOW', 4, (.6, 3.09, .4), .05, kind='block', max_w=.28)   # cat food bag
    mb.cyl((.8, d - .4, 1.05), .07, .25, 5, 12)
    win_glass(mb, 0, d, 1.55, 1.2, .9, 5)
    mb.cyl((-2.2, d - .45, 1.0), .2, .1, 7, 18, r2=.25)                                                          # fruit bowl + fruit
    for k, cc in enumerate((6, 10, 9, 6, 10)):
        mb.ico((-2.3 + (k % 3) * .1, d - .45 + (k // 3) * .08, 1.08 + (k // 3) * .05), .05, cc, 2)
    mb.cyl((-.9, d - .45, 1.0), .09, .17, 3, 16, r2=.07); mb.rod((-.82, d - .45, 1.05), (-.75, d - .45, 1.12), .012, 4)   # kettle
    mb.rod((-2.6, d - .09, 1.45), (-1.6, d - .09, 1.45), .012, 3)                                                    # utensil rail
    for k in range(5):
        mb.rod((-2.5 + k * .22, d - .1, 1.45), (-2.5 + k * .22, d - .11, 1.15), .01, 3); mb.box((-2.5 + k * .22, d - .11, 1.12), (.05, .01, .07), 3)
    G.plant(mb, (1.1, d - .35, .92), .35, 6, 8, kind='broad')
    mb.box((-1.25, 1.65, .82), (.25, .02, .05), 11)                                                                  # breakfast tray
    S.place(sc, mb.mesh(), (0, 0, 0), kind='kitchen')
    info.update(bowl=(.9, 1.8, .08), bag=(.6, 3.2, .62), counter=(-.6, d - .5, .92), fridge=(2.0, d - .45, 1.2), table=(-1.4, 1.6, .8))


# ------------------------------------------------------------------ 9. front hall: open front door, courier on the porch
def build_hall(sc, M_, info):
    w, d, h = 5.6, 3.6, 2.8; dx0, dx1 = -.1, 1.0
    walls(sc, M_, w, d, h, 'floor2', 'wall2', 'wall', [(dx0, dx1, 0, 2.15), (-2.2, -1.3, 1.1, 2.0)], name='hall', sky='sky')
    mb = S.MB('hallp', [M_['doorc'], M_['white'], M_['brass'], M_['wood2'], M_['mat'], M_['side'], M_['leaf'], M_['green'], M_['red'], M_['wood'], M_['black'], M_['steel'], M_['cardboard'], M_['brick'], M_['asphalt']])
    I = dict(leaf=6, green=7, red=8, white=1, wood=9)
    for s, x in ((-1, dx0), (1, dx1)):                                                                               # door frame
        mb.box((x - s * .03, d, 1.08), (.08, .22, 2.16), 1)
    mb.box(((dx0 + dx1) / 2, d, 2.17), (dx1 - dx0 + .14, .22, .08), 1)
    mb.box((dx1 - .05, d - .5, 1.05), (.06, .95, 2.08), 0, rz=.0)                                                    # door swung open inward
    mb.ico((dx1 - .1, d - .9, 1.0), .04, 2, 2)
    mb.box(((dx0 + dx1) / 2, d - .4, .01), (1.0, .6, .02), 4)                                                        # doormat
    mb.box(((dx0 + dx1) / 2, d + 1.0, -.05), (3.4, 2.0, .1), 5)                                                       # porch + street outside
    mb.box((0, d + 8, -.08), (40, 12, .1), 14)
    for k in range(5):
        G.crown(mb, (-1.6 + k * .9, d + 2.3, .4), .45, 6, n=30, seed=k)
    mb.box((3.0, d + 6, 1.6), (4, .2, 3.2), 13); mb.box((-3.6, d + 7, 1.8), (4, .2, 3.6), 8)                         # houses across the street
    for xx in (2.2, 3.6, -4.2, -3.0):
        mb.box((xx, d + 5.85 + (xx < 0) * 1.0, 2.0), (.6, .05, .7), 1)
    mb.box((-2.4, 1.2, 1.7), (.06, .8, .06), 3)                                                                       # coat rack on the left wall
    for k in range(3):
        mb.rod((-2.7, .95 + k * .25, 1.7), (-2.6, .95 + k * .25, 1.62), .015, 2)
    mb.box((-2.62, 1.2, 1.25), (.12, .3, .6), 8)
    mb.box((-2.5, 2.4, .25), (.35, .9, .5), 3)                                                                        # shoe bench
    for k in range(3):
        mb.box((-2.5, 2.1 + k * .3, .55), (.12, .25, .08), [0, 10, 11][k])
    mb.cyl((2.4, 2.8, .25), .2, .5, 11, 14); mb.rod((2.4, 2.8, .4), (2.3, 2.75, 1.0), .015, 10)                      # umbrella stand
    mb.box((2.5, 1.4, .9), (.4, .9, .06), 3); mb.box((2.5, 1.4, .45), (.35, .85, .9), 3)                              # console + bowl of keys
    mb.cyl((2.5, 1.3, .96), .12, .05, 1, 14)
    win_glass(mb, -1.75, d, 1.55, .9, .9, 1)
    for k in range(3):                                                                                               # letters on the floor, shoes
        mb.box(((dx0 + dx1) / 2 - .2 + k * .15, d - .7 - .05 * k, .012), (.22, .12, .004), 1, rz=.3 * k)
    for k in range(2):
        mb.box((-2.3 + k * .3, 3.0, .05), (.12, .3, .1), 10); mb.box((-2.3 + k * .3, 2.92, .1), (.1, .14, .06), 10)
    G.plant(mb, (-2.5, .4, 0), 1.0, 8, 6, kind='snake')
    mb.box((1.9, d - .09, 1.6), (.9, .03, .6), 3); mb.box((1.9, d - .1, 1.6), (.8, .01, .5), 11)                    # mirror-ish frame
    S.place(sc, mb.mesh(), (0, 0, 0), kind='hall')
    info.update(door=((dx0 + dx1) / 2, d, 1.1), porch=((dx0 + dx1) / 2, d + .7, 0), keys=(2.5, 1.3, 1.0))


# ------------------------------------------------------------------ 10-12. living room: sofa, old TV, coffee table
def build_living(sc, M_, info):
    w, d, h = 7.0, 5.0, 2.8; holes = [(1.4, 2.8, .9, 2.0)]
    walls(sc, M_, w, d, h, 'floor', 'wall3', 'wall2', holes, name='living')
    mb = S.MB('liv', [M_['sofa'], M_['wood2'], M_['black'], M_['tv'], M_['rug'], M_['wood'], M_['white'], M_['lamp'], M_['leaf'], M_['green'], M_['red'], M_['yellow'], M_['blue'], M_['steel'], M_['shade']])
    I = dict(leaf=8, green=9, red=10, white=6, wood=5)
    sx, sy = -.6, 3.9                                                                                                # sofa against the back wall
    mb.box((sx, sy, .25), (2.4, .9, .4), 0); mb.box((sx, sy + .35, .7), (2.4, .22, .65), 0)
    for s in (-1, 1):
        mb.box((sx + s * 1.25, sy, .45), (.2, .9, .6), 0)
    for k in range(3):
        mb.box((sx - .78 + k * .78, sy - .05, .5), (.74, .78, .14), 0)
    mb.box((sx - .8, sy + .15, .75), (.35, .15, .3), 11, rx=-.3); mb.box((sx + .8, sy + .15, .75), (.35, .15, .3), 12, rx=-.3)   # cushions
    mb.box((0, 1.8, .01), (3.4, 2.4, .02), 4)                                                                         # rug + coffee table
    mb.box((-.5, 2.6, .4), (1.2, .6, .05), 1)
    for a in (-1, 1):
        for b in (-1, 1):
            mb.box((-.5 + a * .5, 2.6 + b * .22, .2), (.05, .05, .4), 1)
    mb.cyl((-.8, 2.6, .47), .05, .1, 10, 12); mb.box((-.3, 2.6, .44), (.3, .2, .03), 6); mb.box((-.2, 2.7, .45), (.15, .05, .02), 2)   # mug, magazine, remote
    tx, ty = 2.6, 2.4                                                                                                # old TV on a stand, rabbit ears
    mb.box((tx, ty, .3), (.9, .55, .6), 1); mb.box((tx, ty, .9), (.8, .6, .6), 2); mb.box((tx - .02, ty - .31, .9), (.62, .02, .46), 3)
    for s in (-1, 1):
        mb.rod((tx, ty, 1.2), (tx + s * .3, ty + .05, 1.75), .01, 13)
    mb.cyl((-3.0, 3.6, .7), .03, 1.4, 13, 8); mb.cyl((-3.0, 3.6, 1.5), .22, .3, 14, 16); mb.cyl((-3.0, 3.6, .02), .2, .04, 2, 16)   # floor lamp
    G.frame(mb, (-.6, d - .09, 1.75), 1.2, .7, 1, 12)
    mb.box((2.1, d - .5, .4), (.5, .4, .8), 1)
    win_glass(mb, 2.1, d, 1.45, 1.4, 1.1, 6)
    for k in range(9):                                                                                               # books leaning on the TV stand side, magazines
        mb.box((2.0 + k * .045, ty + .05, .7 + .12 * (k % 2)), (.04, .2, .24 + .04 * (k % 3)), [10, 11, 12, 6][k % 4])
    mb.box((sx + .7, sy - .1, .62), (.8, .7, .03), 12, rz=.2)                                                         # throw blanket
    G.plant(mb, (-1.95, 4.3, 0), 1.1, 1, 8, kind='fern'); G.plant(mb, (-.5, 2.6, .43), .3, 10, 8, kind='broad')
    mb.cyl((-3.0, 2.3, .3), .25, .6, 1, 18); mb.cyl((-3.0, 2.3, .62), .3, .04, 1, 18)                                # side table
    mb.rod((tx + .2, ty + .3, .02), (tx - .4, ty + .8, .02), .012, 2)                                                 # TV cable
    S.place(sc, mb.mesh(), (0, 0, 0), kind='living')
    info.update(sofa=(sx, sy - .2, .57), tv=(tx, ty - .3, .9), table=(-.5, 2.6, .45), remote=(-.2, 2.7, .46), door=(-3.4, 1.4, 1.0))
