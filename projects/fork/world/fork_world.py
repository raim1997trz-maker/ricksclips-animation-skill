"""Procedural sets for 'Who invented the fork?' (Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  dining - modern kitchen-diner: tiled floor, table with spaghetti + soup, chairs, fridge, cabinets, window (1, 8)
  feast  - medieval great hall: stone walls, banners, long table piled with roast + bread, fireplace, dog (2)
  venice - Venetian palace room c.1000: marble floor, columns, arched windows over a canal, gold table setting (3, 4, 5)
  tavern - 1600s English inn (pirate tavern set) (6, 7)"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
for p in ('/home/user/everest_build/world', '/home/user/cig_build/world', '/home/user/ocean_build/world', '/home/user/ball_build/world', '/home/user/thoughts_build/world', '/home/user/money_build/world', '/home/user/cat_build/world', '/home/user/glasses_build/world', '/home/user/pirate_build/world', HERE):
    sys.path.insert(0, p)
import bpy
from blender_look import materials as M, scatter as S
import gamelook as G
import ball_world as BW
import thoughts_world as TW
import gl_world as GW
import pirate_world as PW

kit = BW.kit
G.ROOMS['dining'] = (6.0, 4.4, 2.8); G.WIN['dining'] = (1.4, 1.6, 1.3, 1.2)
G.ROOMS['feast'] = (7.0, 5.4, 3.6); G.WIN['feast'] = (0.0, 0.0, 0.0, 0.0)
G.ROOMS['venice'] = (7.0, 5.0, 3.6); G.WIN['venice'] = (0.0, 2.0, 1.6, 2.0)


def mats():
    M_ = GW.mats()
    for k, v in PW.mats().items():
        M_.setdefault(k, v)
    M_.update(
        pasta=G.solid((240, 200, 110), rough=.5, name='f_pasta'), sauce=G.solid((196, 50, 36), rough=.4, coat=.3, name='f_sauce'), soup=G.solid((214, 150, 60), rough=.2, coat=.6, name='f_soup'),
        plate=G.solid((246, 244, 238), rough=.25, coat=.4, name='f_plate'), roast=G.solid((150, 80, 40), rough=.5, coat=.3, name='f_roast'), bread=G.solid((206, 150, 80), rough=.8, name='f_bread'),
        apple=G.solid((200, 40, 40), rough=.4, coat=.3, name='f_apple'), grape=G.solid((110, 50, 130), rough=.3, coat=.4, name='f_grape'), canal=GW.OW.water(),
        tile=G.tiles((236, 232, 222), (214, 208, 196), size=.4, grout=(170, 164, 154), rough=.3, plane='floor', name='f_tile'), cab=G.solid((90, 140, 150), rough=.5, name='f_cab'),
        fridge=G.solid((226, 230, 234), rough=.3, coat=.4, name='f_fridge'), banner1=G.fabric((40, 60, 140), 'f_ban1', 60), banner2=G.fabric((170, 36, 40), 'f_ban2', 60),
        dog=G.solid((150, 110, 70), rough=.8, name='f_dog'), marbw=G.solid((206, 190, 168), rough=.3, coat=.3, vary=.1, name='f_marbw'),
    )
    return M_


def plate_of(mb, I, x, y, z, food, r=.16):
    mb.cyl((x, y, z + .01), r, .02, I['plate'], 20)
    if food == 'pasta':
        mb.ico((x, y, z + .05), r * .7, I['pasta'], 1, sq=(1, 1, .35)); mb.ico((x, y, z + .09), r * .3, I['sauce'], 1, sq=(1, 1, .4))
    elif food == 'soup':
        mb.cyl((x, y, z + .05), r * .7, .08, I['plate'], 18); mb.cyl((x, y, z + .085), r * .62, .01, I['soup'], 18)


def build_dining(sc, M_, info):
    w, d, h = 6.0, 4.4, 2.8
    TW.walls(sc, M_, w, d, h, 'tile', 'wall2', 'wall', [(.9, 2.1, 1.1, 2.2)], name='din', sky='sky')
    mb, I = kit('din', M_, ['oldwood', 'plate', 'pasta', 'sauce', 'soup', 'cab', 'fridge', 'steel', 'black', 'glass', 'leaf', 'pot', 'red', 'white', 'brass', 'rug18', 'flame'])
    tx, ty = 0, 3.0                                                                      # dining table, chairs, food
    mb.box((tx, ty, .74), (1.6, .9, .06), I['oldwood'])
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.box((tx + sx * .72, ty + sy * .38, .36), (.06, .06, .72), I['oldwood'])
    for x in (-.5, .5):
        mb.box((x, ty + .65, .45), (.42, .42, .05), I['oldwood']); mb.box((x, ty + .85, .8), (.42, .05, .7), I['oldwood'])
    plate_of(mb, I, -.35, ty - .15, .77, 'pasta'); plate_of(mb, I, .35, ty - .15, .77, 'soup')
    mb.box((.7, ty - .15, .78), (.02, .18, .01), I['steel']); mb.box((-.65, ty - .15, .78), (.02, .18, .01), I['steel'])
    mb.cyl((0, ty + .15, .85), .04, .2, I['glass'], 10); mb.cyl((0, ty + .15, .98), .06, .06, I['red'], 10)
    for k in range(4):                                                                   # kitchen on the back wall: cabinets, counter, wall cupboards, fridge
        x = -2.0 + k * .62; mb.box((x, d - .35, .45), (.6, .6, .9), I['cab']); mb.box((x, d - .35, .93), (.62, .64, .04), I['white'])
        mb.box((x, d - .2, 1.85), (.6, .35, .7), I['cab']); mb.cyl((x + .2, d - .66, .7), .015, .1, I['steel'], 6, rot=(math.pi / 2, 0, 0))
    mb.box((-2.6, d - .4, 1.0), (.7, .7, 2.0), I['fridge']); mb.box((-2.32, d - .76, 1.2), (.03, .03, .5), I['steel'])
    mb.cyl((-1.4, d - .35, 1.05), .14, .2, I['steel'], 14); mb.cyl((-.8, d - .35, 1.0), .1, .12, I['red'], 14)
    mb.rod((0, ty, h), (0, ty, 1.75), .01, I['black']); mb.cyl((0, ty, 1.7), .25, .14, I['black'], 20, r2=.08); mb.ico((0, ty, 1.62), .07, I['flame'], 1)
    for k, x in enumerate((1.0, 2.0)):
        mb.box((x + .4, d - .03, 1.7), (.6, .03, .45), I['oldwood']); mb.box((x + .4, d - .05, 1.7), (.5, .02, .35), I['cab' if k else 'red'])
    mb.box((0, 2.2, .005), (2.4, 2.0, .01), I['rug18'])
    G.plant(mb, (2.5, 3.9, 0), .8, I['pot'], I['leaf'], kind='broad')
    S.place(sc, mb.mesh(), (0, 0, 0), kind='din')
    info.update(table=(tx, ty, .8), pasta=(-.35, ty - .15, .8), soup=(.35, ty - .15, .85), fridge=(-2.6, d - .4, 1.2))


def build_feast(sc, M_, info):
    w, d, h = 7.0, 5.4, 3.6
    TW.walls(sc, M_, w, d, h, 'flags', 'stonewall', 'stonewall', [], name='feast', sky='sky')
    mb, I = kit('feast', M_, ['oldwood', 'roast', 'bread', 'apple', 'grape', 'plate', 'gold', 'banner1', 'banner2', 'stonewall', 'firelit', 'black', 'candle', 'flame', 'dog', 'iron', 'tank'])
    ty = 3.4                                                                             # long table piled with food
    mb.box((0, ty, .78), (4.6, 1.0, .08), I['oldwood'])
    for x in (-2.0, -.7, .7, 2.0):
        mb.box((x, ty, .38), (.1, .8, .76), I['oldwood'])
    mb.box((0, ty - .9, .23), (4.6, .3, .06), I['oldwood']); mb.box((0, ty + .9, .23), (4.6, .3, .06), I['oldwood'])
    mb.ico((0, ty, .95), .28, I['roast'], 2, sq=(1.5, 1, .8)); mb.cyl((0, ty, .83), .45, .03, I['gold'], 20)
    for k, x in enumerate((-1.8, -1.2, -.6, .6, 1.2, 1.8)):
        mb.ico((x, ty - .2, .88), .12, I['bread'], 1, sq=(1.6, 1, .7)); mb.ico((x + .2, ty + .25, .87), .06, I['apple'], 1)
        mb.cyl((x - .15, ty + .2, .9), .05, .16, I['tank'], 10)
    for k in range(12):
        mb.ico((-1.0 + .05 * (k % 4), ty + .1 + .05 * (k // 4), .86 + .02 * (k % 3)), .035, I['grape'], 1)
    for k, x in enumerate((-2.6, -1.0, 1.0, 2.6)):                                       # banners
        mb.box((x, d - .05, 2.3), (.6, .04, 1.4), I['banner1' if k % 2 else 'banner2']); mb.box((x, d - .06, 2.3), (.12, .03, 1.0), I['gold'])
    fx = 0                                                                               # fireplace on the back wall
    mb.box((fx, d - .3, .9), (1.6, .6, 1.8), I['stonewall']); mb.box((fx, d - .58, .55), (1.0, .1, .9), I['black']); mb.ico((fx, d - .5, .3), .25, I['firelit'], 1, sq=(1.5, .6, 1))
    for x in (-3.2, 3.2):                                                                # wall candles
        mb.cyl((x, 3.0, 1.9), .04, .22, I['candle'], 8); mb.ico((x, 3.0, 2.05), .03, I['flame'], 1, sq=(1, 1, 1.8))
    dx, dy = 1.6, 2.2                                                                    # hound under the table end
    mb.ico((dx, dy, .3), .26, I['dog'], 1, sq=(1.6, .8, .8)); mb.ico((dx + .38, dy, .48), .15, I['dog'], 1, sq=(1.3, 1, 1))
    for s in (-1, 1):
        mb.cyl((dx + s * .25, dy, .12), .05, .24, I['dog'], 8)
    mb.ico((dx + .55, dy, .45), .04, I['black'], 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='feast')
    info.update(table=(0, ty, .9), roast=(0, ty, 1.0), dog=(dx, dy, .4), fire=(fx, d - .5, .5))


def build_venice(sc, M_, info):
    w, d, h = 7.0, 5.0, 3.6
    TW.walls(sc, M_, w, d, h, 'flags', 'marbw', 'marbw', [(-2.2, -1.0, 1.0, 2.8), (-.6, .6, 1.0, 2.8), (1.0, 2.2, 1.0, 2.8)], name='ven', sky='sky')
    mb, I = kit('ven', M_, ['marbw', 'gold', 'purple', 'drape', 'plate', 'grape', 'bread', 'oldwood', 'canal', 'stone2', 'black', 'emerald', 'glass', 'candle', 'flame'])
    for x0, x1 in ((-2.2, -1.0), (-.6, .6), (1.0, 2.2)):                                 # round arches over the 3 windows + columns
        cx = (x0 + x1) / 2
        for k in range(7):
            a = math.pi * k / 6; mb.box((cx + .6 * math.cos(a), d - .02, 2.8 + .3 * math.sin(a)), (.18, .2, .1), I['marbw'], ry=-a + math.pi / 2)
        for s in (x0, x1):
            mb.cyl((s, d - .15, 1.4), .09, 2.8, I['marbw'], 12)
    mb.box((0, d + 4, -.4), (30, 8, .05), I['canal'])                                    # canal + far palazzos
    for k, x in enumerate((-4, -1.5, 1.5, 4)):
        mb.box((x, d + 8, 2.0), (2.2, .4, 4.0 + k % 2), I['stone2' if k % 2 else 'marbw'])
    mb.box((-.3, d + 3, -.2), (.4, 1.8, .2), I['black'], rz=.3)                          # gondola
    tx, ty = 0, 3.1                                                                      # table with purple cloth + gold plates
    mb.box((tx, ty, .76), (1.8, .9, .05), I['oldwood']); mb.box((tx, ty, .65), (1.85, .95, .2), I['purple'])
    for x in (-.5, .5):
        mb.cyl((x, ty - .15, .8), .18, .02, I['gold'], 20)
    mb.ico((0, ty + .1, .86), .1, I['bread'], 1, sq=(1.5, 1, .7))
    for k in range(14):
        mb.ico((.3 + .04 * (k % 5), ty + .15 + .04 * (k // 5), .82 + .02 * (k % 2)), .03, I['grape'], 1)
    for x in (-.85, .85):
        mb.cyl((x, ty, 1.0), .05, .4, I['gold'], 10); mb.cyl((x, ty, 1.22), .025, .1, I['candle'], 8); mb.ico((x, ty, 1.3), .02, I['flame'], 1, sq=(1, 1, 1.8))
    for x in (-3.1, 3.1):                                                                # red drapes
        mb.box((x, d - .2, 1.8), (.5, .1, 3.4), I['drape'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='ven')
    info.update(table=(tx, ty, .85), plate=(.5, ty - .15, .82), window=(0, d, 2.0))


def build_tavern(sc, M_, info):
    PW.build_tavern(sc, M_, info)
