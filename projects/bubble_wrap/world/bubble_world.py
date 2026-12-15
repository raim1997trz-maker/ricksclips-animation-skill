"""Procedural sets for 'What if you invented Bubble Wrap?' (Blender 5, blender_look materials). Ground / floor z = 0.
Reuses the room / desk / chair helpers and the street + park sets of the cigarettes short. Camera looks from -y toward +y.
Every builder fills `info` with named 3D points for the acting."""
import math, random, sys
sys.path.insert(0, '/home/user/everest_build/world'); sys.path.insert(0, '/home/user/cig_build/world')
import bpy
from blender_look import materials as M, scatter as S
import props
import cig_world as CW
import gamelook as G
from cig_world import room, desk, chair

R = random.Random(11)


def mats():
    M_ = CW.mats(); g = M.get
    M_.update(bub=g('plastic', color=(214, 232, 246), rough=.12), bub2=g('plastic', color=(190, 220, 240), rough=.2),
              duck=g('plastic', color=(250, 214, 70), rough=.5), curtain=g('cloth', color=(240, 150, 170)), curtain2=g('cloth', color=(120, 200, 220)),
              concrete=g('plaster', color=(150, 150, 146), rough=.9), ibm=g('enamel', color=(70, 96, 140)), ibm2=g('enamel', color=(200, 204, 210)),
              sawdust=g('straw', color=(214, 176, 120)), tomato=g('enamel', color=(220, 50, 40)), dead=g('plaster', color=(120, 96, 60), rough=.9),
              cardboard=g('paper', color=(190, 150, 100)), heat=M.emissive_lamp(color=(255, 120, 60), strength=3.0), crt=M.emissive_lamp(color=(120, 220, 170), strength=1.4),
              orange=g('plaster', color=(236, 130, 50), rough=.5), purple=g('plaster', color=(130, 90, 180), rough=.5))
    return G.game_mats(M_)


def bubbles(mb, c, w, h, mt, sheet_mt=None, plane='xz', step=.075, r=.028, jitter=0):
    """a bubble-wrap sheet centred at c: plane 'xz' = upright facing -y, 'xy' = lying flat. Bubbles bulge toward the camera / up."""
    x, y, z = c
    if sheet_mt is not None:
        mb.box((x, y, z), (w, .006, h) if plane == 'xz' else (w, h, .006), sheet_mt)
    nx, nz = int(w / step), int(h / step)
    for i in range(nx):
        for j in range(nz):
            u = -w / 2 + (i + .5) * w / nx + (step / 2 if j % 2 else 0) * .5; v = -h / 2 + (j + .5) * h / nz
            if plane == 'xz':
                mb.ico((x + u, y - .008, z + v), r, mt, 1, sq=(1, .55, 1))
            else:
                mb.ico((x + u, y + v, z + .008 + R.uniform(0, jitter)), r, mt, 1, sq=(1, 1, .55))


def roll(mb, c, r, L, mt, rot=(0, math.pi / 2, 0)):
    mb.cyl(c, r, L, mt, 18, rot=rot); mb.cyl(c, r * .3, L + .04, mt + 1 if False else mt, 10, rot=rot)


def lamp_bulb(mb, c, mt_cord, mt_lamp):
    x, y, z = c; mb.rod((x, y, z + .6), (x, y, z + .08), .008, mt_cord); mb.ico((x, y, z), .07, mt_lamp, 2)


# ------------------------------------------------------------------ 1-2. garage workshop, New Jersey 1957
def build_garage(sc, M_, info):
    room(sc, M_, 7, 6, 3.0, floor='concrete', wall='brick', side='brick', window=(-1.9, 1.8, 1.4, 1.1), name='garage')
    mb = S.MB('garage_stuff', [M_['wood'], M_['metal'], M_['steel'], M_['heat'], M_['bub'], M_['curtain'], M_['curtain2'], M_['lamp'], M_['black'], M_['red'], M_['yellow'], M_['cream'], M_['duck']])
    desk(mb, (-1.7, 2.8, 0), 1.6, .7, top=.9, mt=0, ml=0)                                                       # workbench + tools
    mb.box((-2.1, 2.8, .97), (.3, .2, .14), 2); mb.rod((-1.5, 2.7, .93), (-1.2, 2.75, .93), .015, 1); mb.box((-1.0, 2.9, .95), (.2, .14, .1), 9)
    for k in range(5):                                                                                          # pegboard tools
        mb.rod((-2.3 + k * .3, 3.12, 1.3), (-2.3 + k * .3, 3.12, 1.7), .015, 1 + k % 2)
    mb.box((-1.7, 3.15, 1.5), (1.6, .03, .8), 0)
    px, py = 1.2, 3.2                                                                                           # the heat-sealing press
    mb.box((px, py, .45), (1.6, .9, .9), 1); mb.box((px, py, 1.55), (1.6, .9, .25), 1)
    for s in (-1, 1):
        mb.box((px + s * .75, py, 1.1), (.12, .8, .7), 2)
    for k, z in enumerate((1.05, 1.25)):
        o = mb.cyl((px, py - .1, z), .1, 1.3, 2, 18, rot=(0, math.pi / 2, 0))
    mb.box((px, py - .2, 1.16), (1.3, .05, .03), 3)                                                              # glowing heater bar
    mb.rod((px + .85, py - .2, 1.0), (px + 1.2, py - .5, 1.75), .035, 2); mb.ico((px + 1.2, py - .5, 1.78), .07, 9, 2)   # lever
    mb.cyl((px - .55, py - .46, 1.2), .2, .05, 9, 18, rot=(math.pi / 2, 0, 0))                                   # hand wheel
    mb.box((px, py - .9, .93), (1.2, 1.0, .01), 4); bubbles(mb, (px, py - .9, .93), 1.1, .9, 4, plane='xy')     # sheet coming out
    mb.rod((-1.2, 4.9, 2.2), (.6, 4.9, 2.2), .02, 2)                                                            # two shower curtains on a rail
    mb.box((-.75, 4.9, 1.45), (.85, .02, 1.5), 5); mb.box((.15, 4.9, 1.45), (.85, .02, 1.5), 6)
    for k in range(6):
        mb.ico((-1.05 + (k % 3) * .3, 4.87, 1.1 + (k // 3) * .6), .06, 12, 1, sq=(1, .4, .8))                   # little ducks on one curtain
    lamp_bulb(mb, (0, 2.0, 2.3), 8, 7)
    props.text_into(mb, 'NEW JERSEY 1957', 8, (.9, 5.88, 2.35), .16, kind='block', max_w=1.8)
    mb.box((.9, 5.9, 2.35), (2.0, .03, .36), 11)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='garage')
    info.update(press=(px, py - .5, 1.1), lever=(px + 1.2, py - .5, 1.78), wheel=(px - .55, py - .5, 1.2), sheet=(px, py - 1.2, .95), bench=(-1.7, 2.6, .95),
                curtains=(-.3, 4.9, 1.4))


# ------------------------------------------------------------------ 3. parlour with bubble wallpaper
def build_parlor(sc, M_, info):
    room(sc, M_, 7, 5.0, 2.9, floor='floor', wall='wall', side='wall2', window=(-2.1, 1.6, 1.2, 1.2), name='parlor')
    mb = S.MB('parlor_stuff', [M_['bub'], M_['wood2'], M_['sofa'], M_['metal'], M_['wall2'], M_['paper'], M_['rug'], M_['wood'], M_['red'], M_['white']])
    mb.box((.6, 4.9, 1.35), (2.4, .02, 2.5), 4); bubbles(mb, (.6, 4.89, 1.35), 2.3, 2.4, 0, step=.09, r=.034)      # bubble wallpaper strip
    mb.box((0, 2.4, .01), (3.4, 2.2, .02), 6)
    mb.box((-1.9, 3.6, .25), (1.1, .8, .5), 2); mb.box((-1.9, 3.95, .6), (1.1, .15, .55), 2)                  # armchair
    mb.cyl((-.6, 3.3, .17), .17, .34, 3, 14); mb.cyl((-.6, 3.3, .35), .15, .02, 4, 14)                        # paste bucket
    for k in range(3):                                                                                         # rolls of BUBBLE WALLPAPER
        mb.cyl((2.0 + k * .02, 3.5 + k * .28, .12 + (.0 if k < 2 else .22)), .11, .9, 0, 16, rot=(0, math.pi / 2, 0))
    mb.box((2.0, 3.0, .5), (.9, .02, .3), 5); props.text_into(mb, 'BUBBLE WALLPAPER', 8, (2.0, 2.98, .5), .06, kind='block', max_w=.85)
    for s in (-1, 1):                                                                                          # step ladder
        mb.rod((1.75 + s * .2, 2.7, 0), (1.75 + s * .15, 2.9, 1.6), .025, 7)
    for k in range(4):
        mb.box((1.75, 2.72 + k * .05, .35 + k * .35), (.42, .1, .03), 7)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='parlor')
    info.update(wall=(.6, 4.85, 1.4), bucket=(-.6, 3.3, .36), rolls=(2.0, 3.5, .3))


# ------------------------------------------------------------------ 4. greenhouse
def build_greenhouse(sc, M_, info):
    g = S.MB('gh_ground', [M_['turf'], M_['dirt'], M_['bark'], M_['foliage']])
    g.box((0, 10, -.05), (120, 120, .1), 0)
    for i in range(14):
        x = R.choice([-1, 1]) * R.uniform(5, 16); y = R.uniform(9, 30); h = R.uniform(3, 5)
        g.cyl((x, y, h / 2), .2, h, 2, 8); g.ico((x, y, h + .5), R.uniform(1.3, 2.0), 3, 2)
    S.place(sc, g.mesh(), (0, 0, 0), kind='ground')
    mb = S.MB('greenhouse', [M_['bub'], M_['white'], M_['dirt'], M_['foliage'], M_['tomato'], M_['dead'], M_['wood'], M_['green'], M_['metal']])
    W_, D_, H_ = 3.6, 3.4, 2.0; y0 = 2.6
    for sx in (-1, 1):
        for yy in (y0, y0 + D_):
            mb.rod((sx * W_ / 2, yy, 0), (sx * W_ / 2, yy, H_), .03, 1); mb.rod((sx * W_ / 2, yy, H_), (0, yy, H_ + .7), .03, 1)
    mb.rod((0, y0, H_ + .7), (0, y0 + D_, H_ + .7), .03, 1)
    for sx in (-1, 1):                                                                                           # bubble-covered walls and roof
        mb.box((sx * W_ / 2, y0 + D_ / 2, H_ / 2), (.01, D_, H_), 0)
        a = math.atan2(.7, W_ / 2); mb.box((sx * W_ / 4, y0 + D_ / 2, H_ + .35), (math.hypot(W_ / 2, .7), D_, .01), 0, ry=sx * -a)
    mb.box((0, y0 + D_, H_ / 2), (W_, .01, H_), 0)
    bubbles(mb, (-1.15, y0 - .01, H_ / 2 + .05), 1.2, H_ - .1, 0, step=.1, r=.035); bubbles(mb, (1.15, y0 - .01, H_ / 2 + .05), 1.2, H_ - .1, 0, step=.1, r=.035)
    for k, x in enumerate((-.9, .9)):                                                                           # beds with tomato plants (some dead)
        mb.box((x, y0 + D_ / 2, .15), (.9, 2.6, .3), 6); mb.box((x, y0 + D_ / 2, .3), (.84, 2.54, .04), 2)
        for j in range(4):
            yy = y0 + .7 + j * .65; dead = (j + k) % 2 == 0
            mb.cyl((x, yy, .65), .03, .7, 5 if dead else 7, 6); mb.ico((x, yy, 1.0), .22, 5 if dead else 3, 1, sq=(1, 1, .8 if not dead else .5))
            if not dead:
                for t in range(3):
                    mb.ico((x + .15 * math.cos(t * 2), yy - .15, .8 + .1 * t), .06, 4, 1)
    mb.cyl((2.3, 1.8, .15), .15, .3, 8, 12)                                                                     # watering can
    S.place(sc, mb.mesh(), (0, 0, 0), kind='greenhouse')
    info.update(door=(0, y0, 1.0), bed=(.9, y0 + 1.0, .9), roof=(0, y0, H_ + .4), plant=(.9, y0 + .7, 1.0), can=(2.3, 1.8, .3))


# ------------------------------------------------------------------ 5. first office: SEALED AIR CORP. 1960
def build_startup(sc, M_, info):
    room(sc, M_, 6.5, 5.0, 2.9, floor='floor2', wall='cream', side='wall2', window=(-1.8, 1.7, 1.2, 1.1), name='startup')
    mb = S.MB('startup_stuff', [M_['wood'], M_['black'], M_['paper'], M_['blue'], M_['white'], M_['bub'], M_['metal'], M_['red'], M_['wood2']])
    mb.box((.4, 4.9, 2.1), (2.6, .05, .7), 3)
    props.text_into(mb, 'SEALED AIR CORP.', 4, (.4, 4.86, 2.2), .15, kind='block', max_w=2.4); props.text_into(mb, 'EST. 1960', 4, (.4, 4.86, 1.92), .1, kind='block', max_w=1.0)
    desk(mb, (1.2, 2.6, 0), 1.5, .8, mt=0, ml=8); chair(mb, (1.2, 3.25, 0), 1, mt=8)
    mb.box((1.55, 2.55, .82), (.22, .18, .08), 1); mb.box((1.55, 2.55, .9), (.26, .06, .04), 1)                  # telephone
    mb.box((.9, 2.5, .8), (.4, .3, .04), 2)
    for k in range(3):                                                                                           # rolls of AIR CAP
        mb.cyl((-1.6, 3.6 + k * .35, .3), .28, .9, 5, 16, rot=(0, 0, 0)); mb.cyl((-1.6, 3.6 + k * .35, .3), .08, .92, 6, 10)
    for s in (-1, 1):
        mb.rod((-.8 + s * .2, 4.5, 0), (-.8 + s * .15, 4.7, 1.9), .025, 0)
    for k in range(5):
        mb.box((-.8, 4.52 + k * .04, .35 + k * .35), (.42, .1, .03), 0)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='startup')
    info.update(sign=(.4, 4.85, 2.1), desk=(1.2, 2.4, .8), phone=(1.55, 2.5, .9), ladder=(-.8, 4.5, 1.6), rolls=(-1.6, 3.6, .6))


# ------------------------------------------------------------------ 6 / 9. warehouse (1961 with the IBM 1401 / 2015 modern)
def build_warehouse(sc, M_, info, modern=False):
    room(sc, M_, 9, 7, 4.0, floor='concrete', wall='brick' if not modern else 'white', side='side', window=(2.4, 2.6, 2.0, 1.2), name='warehouse', ceil=False)
    mb = S.MB('wh_stuff', [M_['cardboard'], M_['metal'], M_['wood'], M_['sawdust'], M_['ibm'], M_['ibm2'], M_['black'], M_['bub'], M_['paper'], M_['white'], M_['yellow'], M_['orange']])
    for x in (-3.4, 3.4):                                                                                        # racks of boxes
        for z in (0, 1.1, 2.2):
            mb.box((x, 4.5, z + .05), (1.2, 3.5, .06), 1)
            for j in range(4):
                mb.box((x + R.uniform(-.2, .2), 3.2 + j * .85, z + .35), (.6, .6, .55), 0)
    if not modern:
        mb.box((-1.5, 2.2, .35), (.9, .7, .7), 2); mb.box((-1.5, 2.2, .72), (.94, .74, .04), 2)                  # open crate with sawdust
        mb.ico((-1.5, 2.2, .72), .38, 3, 2, sq=(1.1, .9, .35)); mb.ico((-2.4, 2.8, .0), .5, 3, 2, sq=(1.4, 1.2, .5))
        for k in range(5):
            mb.box((-2.0 + R.uniform(-.4, .4), 1.8 + R.uniform(-.3, .3), .02), (.4, .3, .01), 8, rz=R.uniform(0, 3))  # old newspaper
        ix, iy = .9, 3.4                                                                                         # the IBM 1401 system
        mb.box((ix, iy, .65), (1.5, .75, 1.3), 4); mb.box((ix, iy - .38, 1.0), (1.2, .02, .35), 5)
        for k in range(8):
            mb.ico((ix - .5 + k * .14, iy - .4, 1.05), .025, 10 if k % 3 else 11, 1)
        for s in (-1.15, 2.95):                                                                                  # two tape drives with reels
            mb.box((ix + s - .9 + .9, iy + .1, .9), (.7, .7, 1.8), 5 if s < 0 else 4)
            for zz in (1.35, .85):
                mb.cyl((ix + s, iy - .26, zz), .2, .03, 6, 18, rot=(math.pi / 2, 0, 0)); mb.cyl((ix + s, iy - .28, zz), .06, .03, 5, 10, rot=(math.pi / 2, 0, 0))
        mb.cyl((2.6, 1.6, .35), .35, 1.2, 7, 18, rot=(0, math.pi / 2, 0)); mb.cyl((2.6, 1.6, .35), .1, 1.22, 2, 10, rot=(0, math.pi / 2, 0))   # big roll of bubble wrap
        info.update(ibm=(ix, iy - .4, 1.1), ibm_top=(ix, iy, 1.35), crate=(-1.5, 2.2, .75), sawdust=(-1.5, 2.2, .8), roll=(2.6, 1.6, .5), tape=(ix + 2.95, iy - .3, 1.35))
    else:
        mb.box((.9, 3.0, .45), (1.0, .6, .9), 1); mb.box((.9, 2.68, .7), (.3, .02, .2), 6)                         # air-pillow machine + iBubble rolls
        for k in range(4):
            mb.cyl((-1.6 + k * .4, 3.4, .45), .18, .9, 9 if k % 2 else 10, 14)
        mb.box((-1.2, 2.0, .4), (1.2, .7, .8), 0); props.text_into(mb, 'iBUBBLE 2015', 6, (-1.2, 1.64, .55), .1, kind='block', max_w=1.0)
        mb.box((-1.2, 1.65, .55), (1.1, .02, .2), 9)
        for j in range(8):                                                                                       # a sheet of connected air columns on the floor
            mb.cyl((.6 + j * .13, 1.6, .05), .05, 1.2, 7, 10, rot=(math.pi / 2, 0, 0))
        info.update(machine=(.9, 2.7, .8), sheet=(1.05, 1.6, .1), box=(-1.2, 2.0, .8), rolls=(-1.0, 3.4, .9))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='warehouse')


def build_warehouse2015(sc, M_, info):
    build_warehouse(sc, M_, info, modern=True)


# ------------------------------------------------------------------ 7. delivery: the 1401 arrives safe
def build_dock(sc, M_, info):
    g = S.MB('dock', [M_['side'], M_['asphalt'], M_['brick'], M_['wall'], M_['sky'], M_['wood2'], M_['turf']])
    g.box((0, 3, -.05), (60, 12, .1), 0); g.box((0, -4, -.08), (60, 6, .1), 1); g.box((0, 40, -.06), (200, 60, .1), 6)
    g.box((-1.5, 9, 4), (12, 4, 8), 2)
    for fz in (1.5, 4, 6.5):
        for fx in (-5.5, -3.5, -1.5, .5, 2.5):
            g.box((fx, 6.98, fz), (1.0, .05, 1.2), 4)
    g.box((-1.0, 6.95, 1.2), (1.6, .1, 2.4), 5)
    S.place(sc, g.mesh(), (0, 0, 0), kind='dock')
    mb = S.MB('truck', [M_['red'], M_['white'], M_['black'], M_['glass'], M_['metal'], M_['wood'], M_['cardboard'], M_['bub'], M_['ibm'], M_['ibm2'], M_['yellow']])
    tx, ty = 2.6, 5.0                                                                                           # delivery truck, side-on
    mb.box((tx - .6, ty, 1.5), (3.0, 1.8, 2.2), 1); mb.box((tx + 1.6, ty, 1.15), (1.3, 1.8, 1.5), 0)
    mb.box((tx + 1.9, ty - .91, 1.4), (.7, .02, .5), 3)
    for xx in (tx - 1.4, tx + .2, tx + 1.8):
        mb.cyl((xx, ty - .92, .35), .35, .25, 2, 16, rot=(math.pi / 2, 0, 0))
    props.text_into(mb, 'SEALED AIR', 0, (tx - .6, ty - .92, 1.8), .2, kind='block', max_w=2.4)
    ix, iy = .1, 2.6                                                                                            # the unwrapped 1401 + its crate
    mb.box((ix, iy, .65), (1.4, .7, 1.3), 8); mb.box((ix, iy - .36, 1.0), (1.1, .02, .35), 9)
    for k in range(8):
        mb.ico((ix - .45 + k * .13, iy - .38, 1.05), .025, 10 if k % 2 else 0, 1)
    mb.box((ix + .2, iy - .36, .5), (1.2, .02, .9), 7); bubbles(mb, (ix + .2, iy - .37, .5), 1.1, .8, 7, step=.09, r=.03)   # bubble wrap peeled down
    for s in (-1, 1):
        mb.box((ix + s * 1.1, iy + .2, .4), (.08, 1.0, .8), 6, rz=s * .3)                                       # crate sides opened out
    S.place(sc, mb.mesh(), (0, 0, 0), kind='truck')
    info.update(ibm=(ix, iy - .36, 1.1), wrap=(ix + .2, iy - .4, .6), truck=(tx, ty - .9, 1.5))


# ------------------------------------------------------------------ 8. office (80s-90s) where everyone pops
def build_office90(sc, M_, info):
    room(sc, M_, 7, 6, 2.9, floor='carpet', wall='wall3', side='wall2', window=(1.5, 1.7, 2.0, 1.2), name='office90')
    mb = S.MB('office90_stuff', [M_['wood'], M_['metal'], M_['white'], M_['crt'], M_['black'], M_['paper'], M_['bub'], M_['cream'], M_['seat'], M_['green']])
    for (x, y) in [(-1.2, 1.6), (1.2, 1.6), (-1.2, 3.6), (1.2, 3.6)]:
        desk(mb, (x, y, 0), 1.4, .75, mt=0, ml=1)
        mb.box((x - .2, y + .1, 1.0), (.42, .4, .38), 7); mb.box((x - .2, y - .1, 1.0), (.34, .02, .28), 3)          # beige CRT
        mb.box((x - .2, y - .2, .79), (.45, .16, .03), 2)
        for k in range(3):
            mb.box((x + .4, y, .8 + k * .04), (.3, .22, .035), 5)
        chair(mb, (x, y - .7, 0), -1, mt=8)
    for k in range(3):                                                                                           # a plant + water cooler
        pass
    mb.cyl((-3.0, 5.2, .5), .2, 1.0, 2, 12); mb.cyl((-3.0, 5.2, 1.2), .17, .4, 6, 12)
    mb.cyl((2.9, 5.3, .25), .2, .5, 1, 12); mb.ico((2.9, 5.3, .9), .45, 9, 2)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office90')
    info.update(desk=(1.2, 1.4, .8), desk2=(-1.2, 1.4, .8))


# ------------------------------------------------------------------ 10. street (from the cigarettes short)
def build_street(sc, M_, info):
    CW.build_street(sc, M_, info)


# ------------------------------------------------------------------ 11. Bubble Wrap Appreciation Day in the park
def build_party(sc, M_, info):
    CW.build_park(sc, M_, info)
    mb = S.MB('party', [M_['wood'], M_['white'], M_['bub'], M_['red'], M_['yellow'], M_['blue'], M_['green'], M_['pink'], M_['purple']])
    for s in (-1, 1):
        mb.rod((s * 2.0, 4.6, 0), (s * 2.0, 4.6, 2.9), .05, 0)
    mb.box((0, 4.6, 2.55), (4.0, .04, .62), 1)
    props.text_into(mb, 'BUBBLE WRAP', 3, (0, 4.56, 2.66), .2, kind='block', max_w=3.6); props.text_into(mb, 'APPRECIATION DAY', 5, (0, 4.56, 2.42), .14, kind='block', max_w=3.6)
    for k in range(14):                                                                                           # bunting
        x = -2.0 + k * 4.0 / 13; z = 2.95 - .25 * math.sin(math.pi * k / 13)
        mb.box((x, 4.62, z), (.18, .01, .2), 3 + k % 6, ry=math.pi / 4)
    mb.box((0, 2.4, .01), (1.6, 3.8, .01), 2); bubbles(mb, (0, 2.4, .01), 1.6, 3.8, 2, plane='xy', step=.1, r=.04)   # the big roll laid on the path
    mb.cyl((-1.7, 3.4, .3), .3, 1.4, 2, 18, rot=(0, math.pi / 2, 0))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='party')
    info.update(banner=(0, 4.6, 2.6), sheet=(0, 2.4, .05), roll=(-1.7, 3.4, .5))
