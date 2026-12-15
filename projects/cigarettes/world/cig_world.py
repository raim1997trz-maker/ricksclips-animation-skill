"""Procedural sets for 'What if you lived when everyone smoked?' (Blender 5, blender_look materials). Ground / floor z = 0.
Interiors are open-topped boxes (sun + practicals light them); the camera looks from -y toward +y.
Every builder fills `info` with named 3D points for the acting."""
import math, random, sys
sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from blender_look import materials as M, scatter as S
import props

R = random.Random(7)


def mats():
    g = M.get
    return dict(
        floor=g('wood_grain', color=(150, 104, 66)), floor2=g('wood_grain', color=(120, 80, 52)), lino=g('plaster', color=(196, 72, 64), rough=.5),
        tile=g('plaster', color=(236, 232, 220), rough=.3), carpet=g('cloth', color=(150, 36, 40)), rug=g('cloth', color=(60, 110, 140)),
        wall=g('plaster', color=(214, 196, 150)), wall2=g('plaster', color=(120, 160, 150)), wall3=g('plaster', color=(236, 228, 210)), wallg=g('plaster', color=(150, 190, 120)),
        stone=g('stone', color=(170, 160, 146)), brick=g('brick'), wood=g('wood_grain', color=(132, 88, 54)), wood2=g('wood_grain', color=(92, 60, 40)),
        metal=g('metal', color=(90, 96, 104)), steel=g('steel'), brass=g('brass'), chrome=g('chrome'), black=g('matte', color=(28, 26, 26), rough=.6),
        white=g('plaster', color=(244, 242, 236), rough=.4), paper=g('paper'), red=g('plaster', color=(196, 52, 44), rough=.4), blue=g('plaster', color=(48, 96, 170), rough=.4),
        green=g('plaster', color=(60, 140, 84), rough=.5), yellow=g('plaster', color=(236, 190, 60), rough=.5), cream=g('plaster', color=(240, 226, 190), rough=.5),
        teal=g('enamel', color=(90, 190, 180)), pink=g('enamel', color=(236, 150, 160)), sofa=g('cloth', color=(196, 120, 60)), seat=g('cloth', color=(60, 80, 150)),
        canvas=g('canvas', color=(150, 140, 100)), dirt=g('dirt', color=(132, 106, 76)), turf=g('turf'), foliage=g('foliage'), bark=g('bark'), cobble=g('cobble'),
        asphalt=g('matte', color=(70, 70, 74), rough=.9), side=g('plaster', color=(180, 176, 168), rough=.9), water=g('water', color=(40, 90, 140)),
        tobacco=g('straw', color=(150, 100, 50)), cig=g('paper', color=(250, 248, 240)), glass=M.glass(), sky=M.emissive_lamp(color=(170, 210, 255), strength=2.2),
        lamp=M.emissive_lamp(color=(255, 210, 140), strength=2.6), screen=M.emissive_lamp(color=(200, 220, 230), strength=1.6), gold=g('brass', color=(230, 180, 60)))


def room(sc, M_, w, d, h=2.8, floor='floor', wall='wall', side=None, window=None, name='room', ceil=True):
    """open-front, open-top room: x -w/2..w/2, y -1..d. window = (x, z, ww, wh) on the back wall (emissive sky behind)"""
    mb = S.MB(name, [M_[floor], M_[wall], M_[side or wall], M_['wood2'], M_['sky']])
    mb.box((0, d / 2 - .5, -.05), (w + .4, d + 1, .1), 0)
    if window:
        wx, wz, ww, wh = window
        L = (wx - ww / 2) - (-w / 2); Rr = w / 2 - (wx + ww / 2)
        mb.box((-w / 2 + L / 2, d, h / 2), (L, .15, h), 1); mb.box((w / 2 - Rr / 2, d, h / 2), (Rr, .15, h), 1)
        mb.box((wx, d, (wz - wh / 2) / 2), (ww, .15, wz - wh / 2), 1); mb.box((wx, d, (wz + wh / 2 + h) / 2), (ww, .15, h - wz - wh / 2), 1)
        mb.box((wx, d + .02, wz), (.06, .05, wh), 3); mb.box((wx, d + .02, wz), (ww, .05, .06), 3)
        mb.box((wx, d + 3, wz), (ww * 3, .05, wh * 3), 4)                                     # bright sky card behind the window
    else:
        mb.box((0, d, h / 2), (w, .15, h), 1)
    mb.box((-w / 2, d / 2 - .5, h / 2), (.15, d + 1, h), 2); mb.box((w / 2, d / 2 - .5, h / 2), (.15, d + 1, h), 2)
    mb.box((0, d - .08, .06), (w, .04, .12), 3)                                               # skirting
    if ceil:
        mb.box((0, d / 2 - .5, h + .05), (w + .4, d + 1, .1), 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind=name)


def desk(mb, c, mw, md, top=.76, mt=0, ml=1):
    x, y, z = c
    mb.box((x, y, z + top - .02), (mw, md, .05), mt)
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.box((x + sx * (mw / 2 - .05), y + sy * (md / 2 - .05), z + top / 2), (.05, .05, top), ml)


def chair(mb, c, rz_back=1, mt=0):
    x, y, z = c
    mb.box((x, y, z + .45), (.45, .45, .05), mt)
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.box((x + sx * .19, y + sy * .19, z + .22), (.04, .04, .45), mt)
    mb.box((x, y + .21 * rz_back, z + .72), (.45, .04, .5), mt)


def ashtray(mb, c, mt):
    x, y, z = c; mb.cyl((x, y, z + .02), .08, .04, mt, 12)


def cigs(mb, c, n, mt, spread=.15, rng=R):
    x, y, z = c
    for i in range(n):
        a = rng.uniform(0, math.pi); L = .09
        mb.rod((x + rng.uniform(-spread, spread), y + rng.uniform(-spread, spread), z + rng.uniform(0, spread * .6)),
               (x + rng.uniform(-spread, spread) + math.cos(a) * L, y + rng.uniform(-spread, spread) + math.sin(a) * L, z + rng.uniform(0, spread * .6)), .009, mt, 5)


def pack(mb, c, mt_body, mt_band, rz=0):
    x, y, z = c; mb.box((x, y, z + .05), (.06, .025, .09), mt_body); mb.box((x, y - .013, z + .06), (.061, .002, .03), mt_band)


# ------------------------------------------------------------------ 1. office, 1950
def build_office(sc, M_, info):
    room(sc, M_, 7, 6, 3.0, floor='lino', wall='wall2', window=(1.4, 1.7, 2.2, 1.4), name='office')
    mb = S.MB('office_stuff', [M_['wood'], M_['metal'], M_['black'], M_['paper'], M_['glass'], M_['steel'], M_['wall3'], M_['red'], M_['white']])
    for (x, y) in [(-1.1, 1.0), (1.1, 1.0), (-1.1, 3.0), (1.1, 3.0)]:
        desk(mb, (x, y, 0), 1.4, .75, mt=0, ml=1)
        mb.box((x - .1, y - .05, .86), (.36, .3, .16), 2); mb.box((x - .1, y + .05, .98), (.3, .04, .12), 3)      # typewriter + sheet
        ashtray(mb, (x + .45, y - .15, .76), 5); cigs(mb, (x + .45, y - .15, .78), 4, 8, .04)
        mb.box((x + .35, y + .2, .8), (.25, .2, .06), 3)                                                                # papers
        chair(mb, (x, y - .65, 0), -1, mt=1)
    mb.box((-3.2, 4.8, .7), (.5, .6, 1.4), 1)                                                                            # filing cabinet
    for k in range(3):
        mb.box((-3.2, 4.49, .3 + k * .45), (.4, .02, .03), 5)
    mb.cyl((0, 2.5, 2.9), .05, .3, 5, 8); mb.cyl((0, 2.5, 2.72), .12, .08, 5, 12)                                        # ceiling fan
    for k in range(4):
        a = k * math.pi / 2 + .3; mb.box((math.cos(a) * .45, 2.5 + math.sin(a) * .45, 2.7), (.7, .14, .015), 0, rz=a)
    mb.cyl((-1.6, 5.9, 2.2), .22, .04, 6, 20, rot=(math.pi / 2, 0, 0)); mb.cyl((-1.6, 5.89, 2.2), .2, .04, 8, 20, rot=(math.pi / 2, 0, 0))   # clock
    mb.rod((-1.6, 5.86, 2.2), (-1.6, 5.86, 2.33), .012, 2); mb.rod((-1.6, 5.86, 2.2), (-1.52, 5.86, 2.2), .012, 2)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(typer=(-1.2, .95, .95), desk2=(1.1, .9, .8), ash=(1.55, .85, .8), fan=(0, 2.5, 2.7))


# ------------------------------------------------------------------ 2. throne room, 1604
def build_throne(sc, M_, info):
    room(sc, M_, 8, 7, 4.2, floor='stone', wall='stone', window=(2.2, 2.2, 1.6, 2.0), name='hall', ceil=False)
    mb = S.MB('hall_stuff', [M_['carpet'], M_['wood2'], M_['gold'], M_['red'], M_['blue'], M_['water'], M_['wood'], M_['cream'], M_['tobacco']])
    mb.box((0, 2.5, .01), (1.6, 6, .02), 0)                                                                    # red carpet
    mb.box((0, 5.6, .25), (2.4, 1.4, .5), 1)                                                                   # dais
    mb.box((0, 5.9, 1.2), (1.0, .2, 1.6), 3); mb.box((0, 5.6, .8), (1.0, .8, .2), 3)                           # throne
    for sx in (-1, 1):
        mb.box((sx * .5, 5.6, .95), (.12, .8, .5), 2); mb.ico((sx * .5, 5.95, 2.05), .1, 2, 1)
    for sx in (-3.2, -1.6):                                                                                    # banners
        mb.box((sx, 6.9, 2.6), (.9, .05, 2.0), 3 if sx < -2 else 4); mb.box((sx, 6.88, 3.65), (1.0, .06, .08), 2)
    mb.box((2.2, 10.5, -.1), (40, 12, .1), 5)                                                                  # sea behind the window
    sx, sy = 2.6, 11.0                                                                                         # the ship (seen through the window)
    mb.box((sx, sy, .5), (2.8, .9, .7), 6); mb.rod((sx, sy, .8), (sx, sy, 3.6), .06, 1); mb.box((sx, sy, 2.4), (1.6, .05, 1.6), 7)
    mb.box((-2.0, 1.3, .25), (.7, .5, .5), 6); mb.box((-2.0, 1.3, .55), (.72, .52, .08), 2)                    # chest of tobacco leaves
    for k in range(6):
        mb.ico((-2.0 + R.uniform(-.25, .25), 1.3 + R.uniform(-.15, .15), .62), .12, 8, 1, sq=(1.6, .7, .25))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='hall')
    info.update(throne=(0, 5.6, 1.0), chest=(-2.0, 1.3, .6), window=(2.2, 7, 2.2))


# ------------------------------------------------------------------ 3. cigarette factory, 1881
def build_factory(sc, M_, info):
    room(sc, M_, 9, 7, 4.5, floor='floor2', wall='brick', window=(-2.8, 2.6, 1.6, 1.8), name='factory')
    mb = S.MB('factory_stuff', [M_['metal'], M_['steel'], M_['brass'], M_['black'], M_['wood'], M_['tobacco'], M_['cig'], M_['red'], M_['paper']])
    mx, my = 1.4, 4.2                                                                                          # the machine body
    mb.box((mx, my, .9), (2.6, 1.3, 1.8), 0); mb.box((mx, my, 1.9), (2.2, 1.1, .2), 3)
    mb.box((mx - .6, my - .2, 2.4), (.9, .9, .9), 0); mb.box((mx - .6, my - .2, 2.9), (1.0, 1.0, .1), 2)       # hopper
    mb.box((mx - 1.9, my - .2, .8), (1.4, .5, .06), 3)                                                         # output belt
    for k in range(3):
        mb.box((mx - 1.9 + (k - 1) * .5, my - .2, .4), (.06, .4, .8), 1)
    mb.box((mx + .2, my - .66, 1.5), (.8, .02, .32), 8); props.text_into(mb, '120,000 / DAY', 7, (mx + .2, my - .68, 1.5), .11, kind='block', max_w=.75)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='factory')
    gears = []
    for (gx, gz, r, n) in [(mx + .6, 1.1, .38, 12), (mx + 1.05, 1.5, .24, 8), (mx - .2, 1.25, .3, 10)]:
        g = S.MB('gear', [M_['brass'], M_['black']]); g.cyl((0, 0, 0), r, .08, 0, 24, rot=(math.pi / 2, 0, 0)); g.cyl((0, -.05, 0), r * .25, .06, 1, 12, rot=(math.pi / 2, 0, 0))
        for k in range(n):
            a = k / n * 2 * math.pi; g.box((math.cos(a) * (r + .04), 0, math.sin(a) * (r + .04)), (.07, .08, .07), 0, ry=-a)
        gears.append((S.place(sc, g.mesh(), (gx, my - .7, gz), kind='gear'), 1 if n != 8 else -1.5))
    tb = S.MB('bench', [M_['wood'], M_['tobacco'], M_['cig']])
    desk(tb, (-1.6, 2.2, 0), 1.6, .7, top=.85, mt=0, ml=0)
    tb.ico((-1.9, 2.25, .9), .25, 1, 1, sq=(1.5, 1, .35)); cigs(tb, (-1.2, 2.2, .88), 3, 2, .05)
    heap = S.MB('heap', [M_['cig']])                                                                           # the pile at the belt end
    cigs(heap, (mx - 2.7, my - .4, .1), 160, 0, .45, random.Random(3))
    S.place(sc, tb.mesh(), (0, 0, 0), kind='bench'); S.place(sc, heap.mesh(), (0, 0, 0), kind='heap')
    info.update(bench=(-1.6, 2.2, .9), leaves=(-1.9, 2.25, .95), belt=(mx - 1.9, my - .2, .85), heap=(mx - 2.7, my - .4, .3), counter=(mx + .2, my - .7, 1.5), gears=gears)


# ------------------------------------------------------------------ 4. army tent (outdoors)
def build_tent(sc, M_, info):
    g = S.MB('ground', [M_['dirt'], M_['turf']]); g.box((0, 0, -.05), (200, 200, .1), 0)
    for i in range(30):
        a = R.uniform(.15 * math.pi, .85 * math.pi); r = R.uniform(45, 90); g.ico((math.cos(a) * r, math.sin(a) * r + 10, -1.5), R.uniform(6, 14), 1, 2, sq=(2, 1.2, .35))
    S.place(sc, g.mesh(), (0, 0, 0), kind='ground')
    mb = S.MB('tent', [M_['canvas'], M_['wood'], M_['wood2'], M_['metal'], M_['green'], M_['paper'], M_['lamp'], M_['cream']])
    for s in (-1, 1):                                                                                          # a field tent in the back
        mb.box((s * 1.0, 6.5, 1.0), (.06, 3.0, 2.5), 0, ry=s * math.radians(-38))
    mb.box((0, 5.05, .8), (2.2, .06, 1.6), 0); mb.box((0, 5.0, .7), (.7, .07, 1.4), 2)
    for s in (-1, 1):                                                                                          # awning over the table
        mb.rod((s * 1.4, 1.0, 0), (s * 1.4, 1.0, 2.3), .04, 1); mb.rod((s * 1.4, 3.0, 0), (s * 1.4, 3.0, 2.3), .04, 1)
    mb.box((0, 2.0, 2.35), (3.1, 2.3, .04), 0)
    for (x, y, h) in [(-1.0, 2.0, .5), (-1.1, 2.6, .5), (-1.0, 2.3, 1.0), (1.0, 4.0, .6)]:                     # crates
        mb.box((x, y, h - .25), (.6, .5, .5), 2); mb.box((x, y - .255, h - .25), (.5, .01, .08), 7)
    desk(mb, (.35, 1.9, 0), 1.0, .6, top=.7, mt=1, ml=1)                                                       # ration box on a table
    mb.box((.35, 1.85, .78), (.42, .3, .14), 4); mb.box((.35, 1.85, .86), (.44, .32, .02), 4)
    mb.cyl((.9, 4.6, 1.95), .08, .2, 6, 10); mb.rod((.9, 4.6, 2.05), (.9, 4.6, 2.4), .01, 3)                   # lantern
    for k in range(6):
        mb.box((-2.4 + k * .45, .3, .15), (.42, .28, .3), 7)                                                   # sandbags
    S.place(sc, mb.mesh(), (0, 0, 0), kind='tent')
    info.update(ration=(.35, 1.85, .86), lantern=(.9, 4.6, 1.95), table=(.35, 1.9, .72))


# ------------------------------------------------------------------ 5. living room with a console TV
def build_living(sc, M_, info):
    room(sc, M_, 7, 5.5, 2.9, floor='floor', wall='wallg', window=(-2.0, 1.6, 1.4, 1.3), name='living')
    mb = S.MB('living_stuff', [M_['rug'], M_['sofa'], M_['wood2'], M_['wood'], M_['screen'], M_['black'], M_['lamp'], M_['cream'], M_['gold'], M_['white']])
    mb.box((0, 2.0, .01), (3.4, 2.4, .02), 0)
    mb.box((-.2, 1.0, .25), (2.2, .8, .5), 1); mb.box((-.2, 1.38, .62), (2.2, .2, .55), 1)                        # sofa (faces the camera)
    for s in (-1, 1):
        mb.box((-.2 + s * 1.12, 1.0, .5), (.2, .8, .55), 1)
    tx, ty = .8, 4.2                                                                                           # the big console TV: a cabinet with a hole
    W_, H_, D_ = 2.0, 2.3, .7; sw, sh, sz = 1.3, 1.2, 1.45
    mb.box((tx, ty, (sz - sh / 2) / 2), (W_, D_, sz - sh / 2), 3)
    mb.box((tx, ty, (sz + sh / 2 + H_) / 2), (W_, D_, H_ - sz - sh / 2), 3)
    for s in (-1, 1):
        mb.box((tx + s * (sw / 2 + (W_ - sw) / 4), ty, (sz - sh / 2 + sz + sh / 2) / 2), ((W_ - sw) / 2, D_, sh), 3)
    mb.box((tx, ty + D_ / 2 - .02, sz), (sw, .04, sh), 4)                                                      # glowing screen back
    for k in range(2):
        mb.cyl((tx + .6 + k * .25, ty - D_ / 2 - .02, .45), .07, .04, 8, 12, rot=(math.pi / 2, 0, 0))
    mb.rod((tx - .3, ty, H_), (tx - .6, ty, H_ + .5), .012, 5); mb.rod((tx + .3, ty, H_), (tx + .6, ty, H_ + .5), .012, 5)
    mb.cyl((-2.6, 3.6, .7), .04, 1.4, 5, 8); mb.cyl((-2.6, 3.6, 1.45), .28, .35, 6, 14, r2=.18)                  # floor lamp
    mb.box((-1.4, 2.0, .2), (.8, .5, .4), 2); mb.cyl((-1.4, 2.0, .45), .06, .1, 9, 10)                         # coffee table + ashtray
    S.place(sc, mb.mesh(), (0, 0, 0), kind='living')
    info.update(tv=(tx, ty, sz), screen=(tx, ty + .1, sz - sh / 2), sofa=(-.2, 1.0, .5), knob=(tx + .6, ty - .4, .45))


# ------------------------------------------------------------------ 6. airliner cabin (we look down the aisle)
def build_plane(sc, M_, info):
    mb = S.MB('cabin', [M_['cream'], M_['seat'], M_['carpet'], M_['sky'], M_['metal'], M_['white'], M_['black'], M_['red'], M_['lamp']])
    L = 12; mb.box((0, L / 2 - 1, -.05), (3.4, L + 2, .1), 2)
    for s in (-1, 1):
        for k in range(12):                                                                                    # curved wall: three tilted strips
            y = -1 + k
            mb.box((s * 1.7, y + .5, 1.0), (.12, 1.0, 1.4), 0)
            mb.box((s * 1.5, y + .5, 2.0), (.12, 1.0, .8), 0, ry=s * math.radians(35))
            mb.box((s * 1.64, y + .5, 1.25), (.02, .36, .48), 3)                                               # window
        mb.box((s * 1.05, L / 2 - 1, 2.15), (.7, L + 2, .45), 5)                                               # overhead bins
    mb.box((0, L / 2 - 1, 2.45), (1.6, L + 2, .08), 0)
    for k in range(8):                                                                                         # seat rows, 2 + 2
        y = .6 + k * .95
        for x in (-1.25, -.7, .7, 1.25):
            mb.box((x, y, .45), (.5, .5, .12), 1); mb.box((x, y + .24, .85), (.5, .12, .8), 1)
            mb.box((x + (.27 if x > 0 else -.27), y, .62), (.05, .5, .05), 4)
            mb.cyl((x + (.27 if x > 0 else -.27), y - .2, .66), .035, .02, 4, 8)                               # armrest ashtray
    mb.box((0, L - 1.4, 1.2), (3.2, .1, 2.4), 0); mb.box((0, L - 1.45, 2.1), (.9, .02, .3), 6)
    props.text_into(mb, 'NO SMOKING', 8, (0, L - 1.47, 2.1), .11, kind='block', max_w=.8)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='cabin')
    info.update(sign=(0, L - 1.47, 2.1), row1=(-.7, .6, .5), mask=(-.9, 1.2, 1.9))


# ------------------------------------------------------------------ 7. kitchen
def build_kitchen(sc, M_, info):
    room(sc, M_, 6.5, 5, 2.8, floor='lino', wall='wall3', side='pink', window=(.6, 1.6, 1.4, 1.1), name='kitchen')
    mb = S.MB('kitchen_stuff', [M_['teal'], M_['white'], M_['chrome'], M_['red'], M_['wood'], M_['cream'], M_['yellow'], M_['black']])
    for x in (-1.6, -.5, .6, 1.7):
        mb.box((x, 4.55, .45), (1.08, .65, .9), 0); mb.box((x, 4.55, .92), (1.1, .68, .05), 1)
    mb.box((-2.7, 4.45, 1.0), (.85, .8, 2.0), 1); mb.box((-2.32, 4.04, 1.3), (.04, .04, .4), 2)                 # fridge
    desk(mb, (.2, 2.2, 0), 1.3, .9, top=.76, mt=3, ml=2)
    chair(mb, (-.6, 2.2, 0), 1, mt=2); chair(mb, (1.0, 2.2, 0), 1, mt=2)
    mb.cyl((.2, 2.2, .82), .12, .1, 6, 12); mb.cyl((.6, 2.0, .8), .07, .06, 7, 10)                              # cup, ashtray
    mb.cyl((-1.0, 4.9, 2.0), .22, .04, 5, 20, rot=(math.pi / 2, 0, 0))                                          # wall clock
    S.place(sc, mb.mesh(), (0, 0, 0), kind='kitchen')
    info.update(table=(.2, 2.2, .8), cup=(.2, 2.2, .85))


# ------------------------------------------------------------------ 8. study with the chart
def build_study(sc, M_, info):
    room(sc, M_, 7, 5.5, 3.0, floor='floor2', wall='wood', window=(2.0, 1.8, 1.2, 1.3), name='study')
    mb = S.MB('study_stuff', [M_['wood2'], M_['white'], M_['red'], M_['blue'], M_['black'], M_['paper'], M_['green'], M_['yellow'], M_['cream']])
    ex, ey = -.4, 3.6                                                                                          # easel with the bar chart
    for s in (-1, 1):
        mb.rod((ex + s * .5, ey + .15, 0), (ex + s * .35, ey, 2.2), .03, 0)
    mb.rod((ex, ey + .5, 0), (ex, ey + .05, 1.9), .03, 0)
    mb.box((ex, ey - .05, 1.45), (1.3, .04, 1.1), 1); mb.box((ex, ey - .05, .92), (1.4, .1, .05), 0)
    mb.box((ex - .3, ey - .08, 1.12), (.3, .02, .3), 3); mb.box((ex + .3, ey - .08, 1.4), (.3, .02, .86), 2)    # bars: non-smokers / smokers
    props.text_into(mb, 'LUNG CANCER', 4, (ex, ey - .09, 1.9), .09, kind='block', max_w=1.2)
    desk(mb, (2.0, 2.6, 0), 1.6, .8, mt=0, ml=0)
    for k in range(4):
        mb.box((2.0 - .5 + k * .3, 2.6, .8 + k * .02), (.3, .4, .03), 5)
    for k in range(5):                                                                                         # bookshelf
        mb.box((-2.8, 5.2, .3 + k * .5), (1.4, .35, .04), 0)
        for j in range(8):
            mb.box((-3.4 + j * .17, 5.2, .45 + k * .5), (.12, .28, .28), 2 + (j + k) % 5)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='study')
    info.update(chart=(ex, ey - .1, 1.45), bar_s=(ex + .3, ey - .1, 1.8), desk=(2.0, 2.6, .8))


# ------------------------------------------------------------------ 9. street with a newspaper kiosk
def build_street(sc, M_, info):
    g = S.MB('street', [M_['side'], M_['asphalt'], M_['brick'], M_['wall'], M_['sky'], M_['wood2'], M_['red'], M_['cream']])
    g.box((0, 3, -.05), (60, 10, .1), 0); g.box((0, -4, -.08), (60, 6, .1), 1)
    for i, x in enumerate(range(-14, 16, 5)):
        h = 9 + (i * 7) % 6; mat = 2 if i % 2 else 3
        g.box((x, 9, h / 2), (4.9, 4, h), mat)
        for fz in range(1, int(h / 2.4)):
            for fx in (-1.2, 0, 1.2):
                g.box((x + fx, 6.98, fz * 2.4 + .5), (.7, .05, 1.1), 4)
        g.box((x, 6.95, 1.3), (1.2, .1, 2.4), 5)
    S.place(sc, g.mesh(), (0, 0, 0), kind='street')
    mb = S.MB('kiosk', [M_['green'], M_['wood'], M_['paper'], M_['red'], M_['black'], M_['metal'], M_['cream'], M_['yellow']])
    kx, ky = 1.2, 3.4
    mb.box((kx, ky, .55), (2.0, 1.0, 1.1), 0); mb.box((kx, ky + .3, 1.6), (2.0, .4, 1.0), 0); mb.box((kx, ky - .1, 2.2), (2.4, 1.5, .12), 3)
    for k in range(5):
        mb.box((kx - .8 + k * .4, ky - .52, .95), (.34, .03, .44), 2)
        mb.box((kx - .8 + k * .4, ky - .54, 1.1), (.3, .01, .06), 4)
    props.text_into(mb, 'NEWS', 3, (kx, ky - .87, 2.2), .16, kind='block', max_w=1.0)
    mb.box((kx - .4, ky - .4, 1.15), (.5, .3, .05), 1)                                                         # counter shelf with packs
    for k in range(5):
        pack(mb, (kx - .6 + k * .1, ky - .4, 1.17), 6, 3)
    mb.cyl((-2.6, 2.0, 2.0), .06, 4.0, 5, 8); mb.ico((-2.6, 2.0, 4.0), .22, 7, 1)                               # lamppost
    S.place(sc, mb.mesh(), (0, 0, 0), kind='kiosk')
    info.update(kiosk=(kx, ky - .5, 1.1), packs=(kx - .4, ky - .45, 1.2), paper=(kx - .4, ky - .55, 1.0))


# ------------------------------------------------------------------ 10. lab
def build_lab(sc, M_, info):
    room(sc, M_, 7, 5.5, 3.0, floor='tile', wall='white', side='wall3', window=(-1.8, 1.8, 1.4, 1.2), name='lab')
    mb = S.MB('lab_stuff', [M_['black'], M_['white'], M_['glass'], M_['teal'], M_['steel'], M_['wood'], M_['yellow'], M_['red'], M_['green']])
    for (x, y) in [(-1.6, 3.6), (1.6, 3.6)]:
        mb.box((x, y, .45), (2.2, .8, .9), 1); mb.box((x, y, .92), (2.24, .84, .05), 0)
        for k in range(5):
            fx = x - .8 + k * .4; h = .2 + (k % 3) * .08
            mb.cyl((fx, y, .95 + h / 2), .06, h, 2, 12); mb.cyl((fx, y, .95 + h * .3), .058, h * .55, 3 + k % 4 if k % 4 else 6, 12)
    for k in range(3):
        mb.box((2.3, 5.2, 1.4 + k * .45), (2.0, .3, .04), 5)
        for j in range(7):
            mb.box((1.5 + j * .27, 5.2, 1.55 + k * .45), (.1, .2, .26), 6 + j % 3)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='lab')
    info.update(bench=(-1.6, 3.6, 1.0), list_end=(2.6, 1.6, 1.0))


# ------------------------------------------------------------------ 11. park, today
def build_park(sc, M_, info):
    g = S.MB('park', [M_['turf'], M_['side'], M_['bark'], M_['foliage'], M_['wood'], M_['metal'], M_['green']])
    g.box((0, 10, -.05), (120, 120, .1), 0); g.box((0, 4, -.03), (2.2, 40, .06), 1, rz=0)
    for i in range(18):
        x = R.choice([-1, 1]) * R.uniform(2.5, 14); y = R.uniform(3, 30); h = R.uniform(3.5, 6)
        g.cyl((x, y, h / 2), .22, h, 2, 8); g.ico((x, y, h + .6), R.uniform(1.4, 2.2), 3, 2, sq=(1, 1, 1.15))
    g.box((-2.0, 3.0, .45), (1.6, .45, .06), 4); g.box((-2.0, 3.22, .75), (1.6, .06, .45), 4)                    # bench
    for s in (-1, 1):
        g.box((-2.0 + s * .7, 3.0, .22), (.06, .4, .45), 5)
    g.cyl((1.6, 2.2, .45), .25, .9, 6, 14)                                                                    # trash bin
    S.place(sc, g.mesh(), (0, 0, 0), kind='park')
    info.update(bin=(1.6, 2.2, .9), bench=(-2.0, 3.0, .5), path=(0, 6, 0))
