"""Procedural sets for 'Why did pirates wear eye patches?' (Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  ship   - pirate ship deck (cat_world) + a second mast right by the stage (Earl walks into it), cannon, hatch, lantern
  hold   - below deck: curved hull ribs, low beams, barrels, crates, hammocks, treasure chest, rats, ladder + light shaft
  tavern - harbour tavern: plank walls, round tables, tankards, barrel bar, skull sign, window to the harbour"""
import math, random, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
for p in ('/home/user/everest_build/world', '/home/user/cig_build/world', '/home/user/ocean_build/world', '/home/user/ball_build/world', '/home/user/thoughts_build/world', '/home/user/money_build/world', '/home/user/cat_build/world', HERE):
    sys.path.insert(0, p)
import bpy
from blender_look import materials as M, scatter as S
import gamelook as G
import ball_world as BW
import cat_world as CW
import thoughts_world as TW

kit = BW.kit
G.ROOMS['hold'] = (6.4, 5.2, 2.6); G.WIN['hold'] = (0.0, 0.0, 0.0, 0.0)
G.ROOMS['tavern'] = (6.6, 5.0, 3.0); G.WIN['tavern'] = (1.4, 1.6, 1.3, 1.2)


def mats():
    M_ = CW.mats()
    M_.update(
        hullin=G.woodgrain((92, 62, 40), .85, coat=.1, name='p_hullin', scale=2.0), plank=G.woodgrain((128, 90, 58), .8, coat=.15, name='p_plank', scale=2.5),
        gold=G.solid((236, 186, 60), rough=.25, coat=.6, name='p_gold'), ruby=G.solid((200, 30, 50), rough=.05, coat=1.0, name='p_ruby'),
        lampglow=M.emissive_lamp(color=(255, 180, 90), strength=8.0), shaft=M.emissive_lamp(color=(255, 246, 220), strength=2.5),
        canvas=G.fabric((214, 198, 160), 'p_canvas', 60), rat=G.solid((110, 100, 96), rough=.8, name='p_rat'), pink=G.solid((230, 150, 150), rough=.6, name='p_pink'),
        tank=G.solid((150, 150, 158), rough=.35, coat=.3, name='p_tank'), beer=G.solid((236, 220, 180), rough=.6, name='p_foam'), cloth=G.fabric((150, 40, 40), 'p_cloth', 60),
        bone=G.solid((236, 228, 206), rough=.6, name='p_bone'), seaw=G.solid((60, 120, 150), rough=.2, coat=.5, name='p_seawin'), green=G.solid((60, 120, 60), rough=.5, name='p_bottle'),
    )
    return M_


def barrel(mb, I, x, y, s=1.0, z=0):
    mb.cyl((x, y, z + .42 * s), .3 * s, .84 * s, I['oldwood'], 16, r2=.3 * s)
    mb.cyl((x, y, z + .42 * s), .33 * s, .7 * s, I['oldwood'], 16, r2=.33 * s)
    for h in (.12, .72):
        mb.cyl((x, y, z + h * s), .335 * s, .05 * s, I['iron'], 16)


def crate(mb, I, x, y, s=.6, z=0):
    mb.box((x, y, z + s / 2), (s, s, s), I['plank'])
    for d in (-1, 1):
        mb.box((x, y - s / 2 - .005, z + s / 2), (s * 1.02, .02, .06), I['oldwood'], ry=d * .78)


def lantern(mb, I, x, y, z):
    mb.box((x, y, z), (.16, .16, .22), I['glass']); mb.ico((x, y, z), .06, I['lampglow'], 1)
    mb.box((x, y, z + .13), (.2, .2, .04), I['iron']); mb.box((x, y, z - .13), (.2, .2, .04), I['iron']); mb.cyl((x, y, z + .22), .02, .15, I['iron'], 6)


def build_ship(sc, M_, info):
    CW.build_ship(sc, M_, info)
    mb, I = kit('ship2', M_, ['oldwood', 'iron', 'rope', 'black', 'brass', 'glass', 'lampglow', 'plank', 'sail', 'flag'])
    fx, fy = -1.05, 3.1                                                                  # mizzen mast right by the stage (Earl walks into it)
    mb.cyl((fx, fy, 3.5), .17, 7.0, I['oldwood'], 16, r2=.12)
    for z in (.4, 1.2, 2.0):
        mb.cyl((fx, fy, z), .19, .05, I['iron'], 16)
    for k in range(6):
        mb.cyl((fx + .19 * math.cos(k), fy + .19 * math.sin(k), 1.0), .025, .5, I['oldwood'], 6)                  # belaying pins
    mb.rod((fx, fy, 4.5), (fx - 1.8, fy + .4, 0.1), .02, I['rope']); mb.rod((fx, fy, 4.5), (fx + 1.6, fy + 1.0, 0.1), .02, I['rope'])
    lantern(mb, I, fx + .22, fy - .1, 1.7)
    cx, cy = 2.1, 3.6                                                                    # cannon on a carriage
    mb.box((cx, cy, .2), (.5, .8, .3), I['oldwood'])
    for s in (-1, 1):
        for yy in (-.25, .3):
            mb.cyl((cx + s * .28, cy + yy, .15), .15, .06, I['oldwood'], 12, rot=(0, math.pi / 2, 0))
    mb.cyl((cx, cy + .1, .5), .13, 1.2, I['black'], 14, r2=.09, rot=(math.pi / 2 - .1, 0, 0))
    for k in range(4):
        mb.ico((cx + .45 + .14 * (k % 2), cy - .5 + .14 * (k // 2), .07), .07, I['black'], 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='ship2')
    info.update(mast2=(fx, fy, 1.6), cannon=(cx, cy, .5))


def build_hold(sc, M_, info):
    w, d, h = 6.4, 5.2, 2.6
    TW.walls(sc, M_, w, d, h, 'plank', 'hullin', 'hullin', [], name='hold', sky='sky')
    mb, I = kit('hold', M_, ['oldwood', 'plank', 'hullin', 'iron', 'rope', 'canvas', 'gold', 'ruby', 'glass', 'lampglow', 'shaft', 'rat', 'pink', 'sack', 'black', 'brass', 'bone'])
    for k in range(7):                                                                    # curved hull ribs on both sides + low deck beams
        y = .4 + k * .75
        for s in (-1, 1):
            for j in range(5):
                a = j / 4; mb.box((s * (w / 2 - .12 - .25 * a * a), y, .2 + a * (h - .4)), (.14, .14, .58), I['oldwood'], ry=s * .35 * a)
        mb.box((0, y, h - .1), (w, .16, .18), I['oldwood'])
    hx, hy = .25, 3.4                                                                     # ladder + bright shaft of daylight from the hatch
    for s in (-1, 1):
        mb.box((hx + s * .25, hy, h / 2), (.06, .06, h), I['oldwood'], rx=.25)
    for k in range(7):
        mb.box((hx, hy - .3 + k * .1, .3 + k * .33), (.5, .05, .04), I['oldwood'])
    mb.box((hx, hy + .2, h + .02), (.9, .9, .05), I['shaft'])
    for k, (x, y) in enumerate(((-2.3, 3.8), (-1.75, 4.3), (-2.4, 2.7), (2.4, 4.2))):    # barrels (stacked)
        barrel(mb, I, x, y)
    barrel(mb, I, -2.05, 4.05, .9, .84)
    for x, y, s in ((2.0, 2.8, .6), (2.55, 3.3, .55), (2.25, 3.0, .45)):
        crate(mb, I, x, y, s, 0 if s > .5 else .6)
    tx, ty = -.95, 4.3                                                                    # treasure chest, open, gold + ruby glints
    mb.box((tx, ty, .2), (.8, .5, .4), I['oldwood']); mb.box((tx, ty + .25, .55), (.8, .06, .5), I['oldwood'], rx=-.4)
    for s in (-1, 0, 1):
        mb.box((tx + s * .3, ty, .2), (.05, .52, .42), I['brass'])
    for k in range(26):
        r = random.Random(k); mb.cyl((tx - .32 + .64 * r.random(), ty - .18 + .36 * r.random(), .41 + .05 * r.random()), .05, .015, I['gold'], 10, rot=(r.random(), r.random(), 0))
    mb.ico((tx + .1, ty - .05, .46), .05, I['ruby'], 1)
    for x, y in ((-.6, 2.6), (1.4, 3.9)):                                                 # rats
        mb.ico((x, y, .07), .07, I['rat'], 1, sq=(1.6, 1, .9)); mb.ico((x + .1, y, .08), .035, I['pink'], 1); mb.rod((x - .1, y, .05), (x - .32, y + .08, .02), .008, I['pink'])
    for x in (-1.2, 1.3):                                                                 # hammocks between ribs
        mb.cyl((x, 4.6, 1.7), .25, 1.6, I['canvas'], 14, r2=.25, rot=(0, math.pi / 2, 0))
        for s in (-1, 1):
            mb.rod((x + s * .8, 4.6, 1.75), (x + s * 1.1, 4.6, 2.3), .01, I['rope'])
    lantern(mb, I, 1.6, 2.4, 2.1); mb.rod((1.6, 2.4, 2.35), (1.6, 2.4, h - .1), .01, I['iron'])
    mb.box((-.3, 1.4, .02), (.9, .6, .04), I['sack']); mb.ico((1.0, 1.6, .05), .05, I['bone'], 1, sq=(3, 1, 1))
    S.place(sc, mb.mesh(), (0, 0, 0), kind='hold')
    info.update(chest=(tx, ty, .5), ladder=(hx, hy, 1.2), hatch=(hx, hy + .2, h), rat=(-.6, 2.6, .08), lamp=(1.6, 2.4, 2.1), barrels=(-2.3, 3.8, .8))


def build_tavern(sc, M_, info):
    w, d, h = 6.6, 5.0, 3.0
    TW.walls(sc, M_, w, d, h, 'plank', 'hullin', 'hullin', [(.9, 2.1, 1.1, 2.2)], name='tav', sky='sky')
    mb, I = kit('tav', M_, ['oldwood', 'plank', 'tank', 'beer', 'cloth', 'iron', 'rope', 'bone', 'black', 'glass', 'green', 'lampglow', 'gold', 'canvas', 'seaw'])
    for k in range(6):
        mb.box((-3.0 + k * 1.2, 2.5, h - .1), (.18, 5.0, .2), I['oldwood'])
    for x, y in ((-.2, 3.2), (2.1, 2.6)):                                                 # round tables, stools, tankards
        mb.cyl((x, y, .75), .55, .06, I['oldwood'], 20); mb.cyl((x, y, .37), .07, .74, I['oldwood'], 10)
        for a in range(3):
            q = a * 2.1 + .4; mb.cyl((x + .8 * math.cos(q), y + .8 * math.sin(q), .25), .18, .5, I['oldwood'], 12)
        for j in range(3):
            tx, ty = x - .25 + j * .22, y - .1 + .08 * (j % 2)
            mb.cyl((tx, ty, .88), .06, .2, I['tank'], 12); mb.cyl((tx, ty, .99), .062, .03, I['beer'], 12)
    for k in range(5):                                                                    # bar made of barrels + counter, bottles behind
        barrel(mb, I, -2.7 + k * .0, 1.6 + k * .55, .95)
    mb.box((-2.7, 2.7, 1.0), (.6, 2.8, .08), I['oldwood'])
    for k in range(4):
        mb.box((-w / 2 + .12, 2.7, 1.5 + k * .4), (.2, 2.4, .04), I['oldwood'])
        for j in range(9):
            mb.cyl((-w / 2 + .14, 1.7 + j * .25, 1.62 + k * .4), .045, .22, I['green' if (j + k) % 2 else 'glass'], 8)
    sx, sy = .6, d - .06                                                                  # skull + crossbones sign, ship's wheel on the wall
    mb.box((sx, sy, 2.1), (1.0, .05, .7), I['black']); mb.ico((sx, sy - .05, 2.15), .16, I['bone'], 1, sq=(1, .4, 1))
    for s in (-1, 1):
        mb.box((sx, sy - .04, 2.1), (.7, .03, .06), I['bone'], ry=s * .6)
    wx = -1.2; mb.cyl((wx, d - .08, 1.8), .5, .05, I['oldwood'], 24, rot=(math.pi / 2, 0, 0)); mb.cyl((wx, d - .1, 1.8), .1, .08, I['iron'], 12, rot=(math.pi / 2, 0, 0))
    for k in range(8):
        a = k * math.pi / 4; mb.box((wx + .35 * math.cos(a), d - .1, 1.8 + .35 * math.sin(a)), (.05, .04, .75 if k < 4 else .05), I['oldwood'], ry=-a)
    for x in (-2.0, .1, 2.2):
        lantern(mb, I, x, 2.6, 2.35); mb.rod((x, 2.6, 2.48), (x, 2.6, h - .12), .01, I['iron'])
    mb.rod((-3.0, 4.6, 2.6), (3.0, 4.6, 2.5), .012, I['rope'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='tav')
    info.update(table=(-.2, 3.2, .9), sign=(sx, sy, 2.1), bar=(-2.7, 2.7, 1.1), wheel=(wx, d, 1.8))
