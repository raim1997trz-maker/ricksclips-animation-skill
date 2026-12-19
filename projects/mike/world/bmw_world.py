"""Procedural sets for 'How BMW started' (Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  factory - 1917 Munich engine works: brick hall, tall iron windows, an inline-6 aero engine on a stand, propellers on the wall,
            workbench with vise and gears, oil drums, crates, sign MUNICH ENGINE WORKS (1, 2, 6, 7, 9)
  garage  - the same hall with a tiny 1928 car parked on the right (8)
  hangar  - 1919 airfield hangar: corrugated walls, huge open door onto grass field, parked biplane, windsock, sky (3)
  office  - 1919 treaty office (dn office re-signed, posters of plain notes) (4, 5)"""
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
import bmw_models as BMM

kit = RW.kit
LIT = RW.LIT
BROKEN = RW.BROKEN
G.ROOMS['factory'] = (8.0, 5.0, 3.25); G.WIN['factory'] = (-2.2, 2.6, 1.2, 2.8)
G.ROOMS['garage'] = (8.0, 5.0, 3.25); G.WIN['garage'] = (-2.2, 2.6, 1.2, 2.8)
G.ROOMS['hangar'] = (9.0, 6.0, 4.6); G.WIN['hangar'] = (0.0, 3.2, 1.6, 3.2)
beams, ceilfan = DW.beams, DW.ceilfan


def mats():
    M_ = DW.mats()
    M_.update(
        alu=G.solid((176, 182, 186), rough=.35, coat=.5, name='b_alu'), engblk=G.solid((70, 74, 78), rough=.4, coat=.4, name='b_engblk'),
        bavb=G.solid((40, 120, 200), rough=.5, name='b_bavb'), canvasp=G.solid((214, 200, 160), rough=.7, name='b_canvas'),
        tinw=G.solid((150, 158, 160), rough=.5, vary=.08, micro=.4, name='b_tin', wall=True), oilred=G.solid((180, 46, 36), rough=.4, coat=.6, name='b_oil'),
        oilgrn=G.solid((60, 110, 70), rough=.4, coat=.6, name='b_oilg'), stripe=G.solid((230, 190, 40), rough=.6, name='b_stripe'),
        oilstain=G.solid((96, 92, 86), rough=.45, coat=.2, vary=.2, name='b_stain'), clockf=G.solid((246, 240, 226), rough=.5, name='b_clock'),
    )
    return M_


def aero_engine(mb, I, x, y, z, s=1.0, prop=True):
    """an inline-6 aero engine pointing at the camera (-y): crankcase, six finned cylinders, brass caps, exhausts, wooden 2-blade prop"""
    mb.box((x, y, z), (.36 * s, 1.0 * s, .3 * s), I['engblk'])
    mb.box((x, y, z - .2 * s), (.28 * s, .9 * s, .12 * s), I['alu'])                     # sump
    for k in range(6):
        cy = y - .4 * s + k * .16 * s
        mb.cyl((x, cy, z + .32 * s), .075 * s, .36 * s, I['steel'], 14)
        for f in range(4):
            mb.cyl((x, cy, z + .2 * s + f * .07 * s), .095 * s, .015 * s, I['engblk'], 14)   # cooling fins
        mb.cyl((x, cy, z + .52 * s), .06 * s, .05 * s, I['brass'], 12)
        mb.rod((x + .08 * s, cy, z + .42 * s), (x + .3 * s, cy, z + .62 * s), .022 * s, I['iron'])   # exhaust stubs
    mb.rod((x - .12 * s, y - .45 * s, z + .58 * s), (x - .12 * s, y + .45 * s, z + .58 * s), .02 * s, I['brass'])   # fuel rail
    mb.cyl((x, y - .56 * s, z), .09 * s, .14 * s, I['brass'], 16, rot=(math.pi / 2, 0, 0))  # hub
    if prop:
        mb.box((x, y - .64 * s, z), (2.0 * s, .04 * s, .16 * s), I['teak'], ry=.35)
        mb.cyl((x, y - .68 * s, z), .07 * s, .06 * s, I['alu'], 14, rot=(math.pi / 2, 0, 0))


def wall_prop(mb, I, x, y, z, s=1.0, a=.6):
    mb.box((x, y, z), (1.9 * s, .05, .17 * s), I['teak'], ry=a); mb.box((x, y, z), (1.9 * s, .055, .05 * s), I['teak2'], ry=a)
    mb.cyl((x, y - .04, z), .09 * s, .1, I['brass'], 16, rot=(math.pi / 2, 0, 0))


def build_factory(sc, M_, info, car=False):
    w, d, h = G.ROOMS['factory']
    TW.walls(sc, M_, w, d, h, 'concrete', 'brk', 'brk2', [(-2.5, -1.1, 1.1, 3.0), (1.1, 2.5, 1.1, 3.0)], name='factory', sky='sky')
    mb, I = kit('factory', M_, ['leather', 'oilstain', 'clockf', 'iron', 'iron2', 'steel', 'brass', 'alu', 'engblk', 'teak', 'teak2', 'oldwood', 'black', 'white', 'gold', 'lamp', 'leaf', 'brk', 'brk2', 'oilred', 'oilgrn', 'stripe', 'canvasp', 'sheet', 'glass', 'carcream', 'tyre', 'shopwin', 'carblk', 'rope'])
    for x0, x1 in ((-2.5, -1.1), (1.1, 2.5)):                                           # iron window grids
        cx = (x0 + x1) / 2
        for k in range(4):
            mb.box((x0 + (k + .5) * (x1 - x0) / 4 + 0 * cx, d - .02, 2.05), (.04, .06, 1.9), I['iron'])
        for z in (1.55, 2.05, 2.55):
            mb.box((cx, d - .02, z), (x1 - x0, .06, .04), I['iron'])
        mb.box((cx, d - .12, 1.06), (x1 - x0 + .2, .26, .08), I['brk2'])
    out = d + .1                                                                         # outside: yard, sheds, chimneys, trees
    for k, x in enumerate((-4.5, -1.8, 2.2, 5.0)):
        mb.box((x, out + 5 + k % 2, 2.5), (2.4, 2.0, 5 + k % 2 * 1.5), I['brk' if k % 2 else 'brk2'])
    for x in (-2.4, 3.6):
        mb.cyl((x, out + 7, 5.0), .35, 10, I['brk'], 16, r2=.28)
    for k in range(4):
        G.crown(mb, (-4 + k * 2.6, out + 3.2, 2.0), .9, I['leaf'], n=24, seed=k + 11)
    mb.box((0, d - .1, 2.98), (2.2, .06, .36), I['black'])                                  # sign
    props.text_into(mb, 'MUNICH ENGINE WORKS', I['gold'], (0, d - .14, 2.98), .3, kind='block', max_w=2.1)
    wall_prop(mb, I, 0, d - .1, 2.3, 1.0, 0.0)
    ex, ey = -.95, 3.95                                                                   # engine on its test stand
    for sx in (-1, 1):
        for sy in (-1, 1):
            mb.rod((ex + sx * .25, ey + sy * .35, 0), (ex + sx * .18, ey + sy * .3, .78), .035, I['iron'])
    mb.box((ex, ey, .8), (.5, .9, .06), I['iron']); aero_engine(mb, I, ex, ey, 1.16, 1.3)
    mb.box((ex, ey, .006), (1.4, 1.6, .01), I['stripe'])                                  # painted floor bay
    mb.box((ex, ey, .008), (1.3, 1.5, .01), I['iron2'])
    bx, by = 1.75, d - .55                                                                # workbench, vise, tools, gears pegboard
    mb.box((bx, by, .9), (2.0, .7, .07), I['oldwood'])
    for sx in (-.9, .9):
        mb.box((bx + sx, by, .45), (.07, .6, .9), I['oldwood'])
    mb.box((bx, by, .2), (1.9, .6, .04), I['oldwood'])
    mb.box((bx - .7, by - .2, 1.0), (.16, .12, .14), I['iron']); mb.rod((bx - .7, by - .32, 1.0), (bx - .7, by - .45, 1.0), .015, I['steel'])
    mb.box((bx, d - .1, 1.55), (1.8, .04, .9), I['teak2'])
    for k in range(3):
        mb.cyl((bx - .5 + k * .45, d - .13, 1.6 + (k % 2) * .15), .14 - .02 * k, .03, I['steel'], 12, rot=(math.pi / 2, 0, 0))
        mb.cyl((bx - .5 + k * .45, d - .15, 1.6 + (k % 2) * .15), .05, .03, I['brass'], 10, rot=(math.pi / 2, 0, 0))
    for k in range(4):
        mb.rod((bx + .45 + k * .1, d - .14, 1.3), (bx + .45 + k * .1, d - .14, 1.75), .012, I['iron'])
    mb.box((bx + .3, by - .1, .99), (.4, .25, .1), I['engblk']); mb.cyl((bx + .3, by - .1, 1.1), .06, .14, I['brass'], 10)
    for k, (x, y, m) in enumerate(((-2.3, 4.35, 'oilred'), (-1.85, 4.6, 'oilgrn'), (-2.45, 3.75, 'oilred'))):   # oil drums
        mb.cyl((x, y, .43), .27, .86, I[m], 18); mb.cyl((x, y, .3), .28, .03, I['black'], 18); mb.cyl((x, y, .6), .28, .03, I['black'], 18)
    for k, (x, y, z) in enumerate(((2.55, 3.6, .3), (2.5, 3.6, .9), (2.75, 3.0, .3))):     # crates
        mb.box((x, y, z), (.6, .6, .6), I['oldwood'], rz=.08 * k); mb.box((x, y - .31, z), (.6, .02, .08), I['teak2'], rz=.08 * k)
    mb.box((0, 2.2, h - .25), (w, .2, .28), I['iron'])                                    # crane rail + chain hoist
    mb.box((.9, 2.2, h - .45), (.3, .3, .18), I['iron2'])
    for k in range(12):
        mb.ico((.9, 2.2, h - .55 - k * .07), .03, I['steel'], 1, sq=(1, .5, 1.4))
    mb.rod((.9, 2.2, h - 1.4), (.9, 2.2, h - 1.55), .03, I['steel']); mb.rod((.9, 2.2, h - 1.55), (.98, 2.2, h - 1.62), .02, I['steel'])
    beams(mb, I, w, d, h, 'iron', 5)
    for x in (-2.0, 2.0):                                                                # industrial pendant lamps
        mb.rod((x, 2.8, h), (x, 2.8, 2.85), .01, I['black']); mb.cyl((x, 2.8, 2.78), .28, .14, I['oilgrn'], 18, r2=.06); mb.ico((x, 2.8, 2.7), .08, I['lamp'], 1)
    factory_detail(mb, I, w, d, h)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='factory')
    if car:                                                                              # the 1929 BMW 3/15 (real-scale 3D model)
        nobevel(BMM.place(BMM.make_315('BMW315'), (.95, 3.85, 0), -math.pi / 2 - .32))
    info.update(engine=(ex, ey - .8, 1.16), bench=(bx, by, .95), sign=(0, d - .1, 2.98), window=(-1.8, d, 2.0), window2=(1.8, d, 2.0), prop=(0, d - .1, 2.4))
    if car:
        info.update(car=(1.9, 3.5, 1.0))


def build_garage(sc, M_, info):
    build_factory(sc, M_, info, car=True)


def biplane(mb, I, x, y, z0=0, s=1.0, rz=0.0):
    c, sn = math.cos(rz), math.sin(rz)
    P = lambda dx, dy, z: (x + dx * c - dy * sn, y + dx * sn + dy * c, z0 + z)
    mb.box(P(0, .4, .9 * s), (.6 * s, 3.4 * s, .62 * s), I['canvasp'], rz=rz)
    mb.box(P(0, 2.1 * s, 1.05 * s), (.3 * s, .6 * s, .3 * s), I['canvasp'], rz=rz)
    for z in (.75, 1.75):
        mb.box(P(0, -.4 * s, z * s), (5.4 * s, .9 * s, .06 * s), I['canvasp'], rz=rz)
        mb.box(P(0, -.86 * s, z * s), (5.4 * s, .04 * s, .08 * s), I['teak'], rz=rz)
    for sx in (-2.0, -1.0, 1.0, 2.0):
        mb.rod(P(sx * s, -.4 * s, .75 * s), P(sx * s, -.4 * s, 1.75 * s), .025 * s, I['teak2'])
    mb.box(P(0, 2.0 * s, 1.0 * s), (1.8 * s, .5 * s, .05 * s), I['canvasp'], rz=rz); mb.box(P(0, 2.1 * s, 1.4 * s), (.05 * s, .5 * s, .7 * s), I['bavb'], rz=rz)
    mb.cyl(P(0, -1.32 * s, .9 * s), .16 * s, .16 * s, I['alu'], 14, rot=(math.pi / 2, 0, rz))
    mb.box(P(0, -1.42 * s, .9 * s), (2.2 * s, .04 * s, .16 * s), I['teak'], rz=rz, ry=.4)
    for sx in (-.45, .45):
        mb.rod(P(sx * s, -.6 * s, .6 * s), P(sx * .6 * s, -.6 * s, .3 * s), .03 * s, I['iron'])
        mb.cyl(P(sx * s, -.6 * s, .3 * s), .3 * s, .1 * s, I['tyre'], 16, rot=(0, math.pi / 2, rz))
    mb.box(P(0, .4 * s, 1.23 * s), (.4 * s, .5 * s, .05 * s), I['black'], rz=rz)


def build_hangar(sc, M_, info):
    w, d, h = G.ROOMS['hangar']
    TW.walls(sc, M_, w, d, h, 'concrete', 'tinw', 'tinw', [(-3.3, 3.3, 0.0, 3.9)], name='hangar', sky='sky')
    mb, I = kit('hangar', M_, ['canvas', 'leather', 'oilstain', 'iron', 'iron2', 'steel', 'teak', 'teak2', 'oldwood', 'canvasp', 'bavb', 'alu', 'tyre', 'black', 'white', 'turf', 'turf2', 'skyd', 'cloudw', 'hill', 'leaf', 'flagr', 'tinw', 'oilred', 'oilgrn', 'lamp', 'brass', 'gold', 'stripe'])
    out = d + .1
    mb.box((0, out + 30, 10), (120, .2, 50), I['skyd'])
    mb.box((0, out + 25, -.03), (120, 50, .06), I['turf'])
    for k in range(8):
        mb.box((-14 + k * 4, out + 6 + 2 * (k % 3), -.01), (3.6, 1.6, .04), I['turf2'])
    for k in range(7):
        mb.ico((-18 + k * 6, out + 26, -2.6), 6.0, I['hill'], 2, sq=(1.6, .6, .6))
    for k in range(6):
        mb.ico((-12 + k * 5.2, out + 27, 10 + (k % 2) * 2.5), 1.4, I['cloudw'], 2, sq=(2.4, .4, .8))
    for k, x in enumerate((-9, 8.5)):                                                     # distant hangars
        mb.box((x, out + 16, 2.2), (6, 5, 4.4), I['tinw']); mb.cyl((x, out + 16, 4.4), 2.5, 5.0, I['tinw'], 16, rot=(math.pi / 2, 0, 0))
    mb.cyl((3.4, out + 6, 2.0), .05, 4.0, I['white'], 10)                                 # windsock
    mb.cyl((3.85, out + 6, 3.85), .2, .9, I['flagr'], 14, r2=.1, rot=(0, math.pi / 2, 0))
    for k in range(12):                                                                   # fence
        mb.box((-11 + k * 2, out + 11, .5), (.08, .08, 1.0), I['oldwood'])
    mb.box((0, out + 11, .8), (24, .04, .06), I['oldwood'])
    for k in range(5):
        G.crown(mb, (-10 + k * 5, out + 13, 1.6), 1.1, I['leaf'], n=24, seed=k + 21)
    for sx in (-1, 1):                                                                    # sliding door panels + frame
        mb.box((sx * 3.5, d - .25, 1.95), (.5, .12, 3.9), I['tinw']); mb.box((sx * 3.3, d - .05, 1.95), (.12, .2, 3.9), I['iron'])
    mb.box((0, d - .05, 3.95), (6.8, .2, .14), I['iron'])
    for k in range(4):                                                                    # roof trusses
        yy = .2 + k * 1.6
        mb.box((0, yy, h - .12), (w, .12, .12), I['iron'])
        for j in range(7):
            mb.rod((-4 + j * 1.33, yy, h - .12), (-4 + j * 1.33 + .66, yy, h - .7), .02, I['iron'])
        mb.box((0, yy, h - .7), (w, .08, .08), I['iron'])
    for k, (x, y, m) in enumerate(((-3.9, 4.6, 'oilred'), (-3.5, 4.9, 'oilgrn'), (3.9, 4.7, 'oilred'))):
        mb.cyl((x, y, .43), .27, .86, I[m], 18); mb.cyl((x, y, .6), .28, .03, I['black'], 18)
    mb.box((3.6, 3.0, .45), (.8, 1.6, .9), I['oldwood']); mb.box((3.6, 3.0, .92), (.9, 1.7, .05), I['teak'])
    mb.box((0, 2.5, .005), (.12, 5.5, .01), I['stripe'])
    for x in (-2.4, 2.4):
        mb.rod((x, 2.4, h), (x, 2.4, 3.1), .01, I['black']); mb.cyl((x, 2.4, 3.05), .3, .14, I['oilgrn'], 18, r2=.06); mb.ico((x, 2.4, 2.97), .08, I['lamp'], 1)
    hangar_detail(mb, I, w, d, h)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='hangar')
    pl = BMM.place(BMM.make_plane('Bip'), (-2.2, out + 6.5, 0), math.pi + .6)
    for o in pl.children_recursive:
        if 'bomb' in o.name.lower():
            o.hide_render = True
    nobevel(pl)
    info.update(door=(0, d, 2.0), sky=(0, out + 20, 9.0), plane=(-1.6, out + 4.5, 1.2))


def build_office(sc, M_, info):
    orig_t, orig_s = props.text_into, DW.sketch
    props.text_into = lambda mb, t, *a, **k: orig_t(mb, 'TREATY OFFICE' if t == 'PICTURES INC.' else t, *a, **k)
    DW.sketch = lambda mb, I, x, y, z, kind='rabbit', s=1.0, rz=0.0: orig_s(mb, I, x, y, z, 'notes', s, rz)
    try:
        DW.build_office(sc, M_, info)
    finally:
        props.text_into, DW.sketch = orig_t, orig_s


def nobevel(root):
    """keep gamelook.bevel_all off the fine model geometry (spokes, wires): a near-zero bevel marks it done"""
    for o in [root] + list(root.children_recursive):
        if o.type == 'MESH':
            b = o.modifiers.new('GB', 'BEVEL'); b.width = .0004; b.segments = 1
    return root


def lathe_machine(mb, I, x, y, s=1.0):
    mb.box((x, y, .45), (1.4 * s, .45, .1), I['iron'])                                   # bed
    for sx in (-.6, .6):
        mb.box((x + sx * s, y, .2), (.2, .4, .4), I['oilgrn'])
    mb.box((x - .55 * s, y, .72), (.3, .38, .45), I['oilgrn']); mb.cyl((x - .55 * s, y, .96), .16, .1, I['steel'], 16, rot=(math.pi / 2, 0, 0))
    mb.box((x + .5 * s, y, .62), (.22, .28, .25), I['oilgrn']); mb.rod((x - .4 * s, y - .02, .65), (x + .4 * s, y - .02, .65), .02, I['steel'])
    mb.cyl((x - .55 * s, y + .05, 1.05), .2, .08, I['iron'], 18, rot=(math.pi / 2, 0, 0))   # belt pulley
    return (x - .55 * s, y + .05, 1.05)


def factory_detail(mb, I, w, d, h):
    """1917 machine shop: overhead line shaft + leather belts to two lathes, steam/air pipes, tool shelf, clock, oil stains, tyres, a spare engine on a dolly"""
    sy = d - 1.0
    mb.rod((-w / 2, sy, h - .45), (w / 2, sy, h - .45), .035, I['steel'])                 # line shaft along the hall
    for x in (-3.4, -1.7, 0, 1.7, 3.4):
        mb.box((x, sy, h - .25), (.08, .08, .4), I['iron'])
    for x, xl in ((3.1, 3.1), (-3.05, -3.05)):
        px, py, pz = lathe_machine(mb, I, xl, d - .65, .9)
        mb.cyl((px, sy, h - .45), .22, .08, I['iron'], 18, rot=(0, math.pi / 2, 0))
        for dx in (-.19, .19):
            mb.rod((px + dx, sy, h - .45), (px + dx * .9, py, pz), .012, I['leather'])
    for z, col in ((.25, 'iron'), (2.75, 'oilred')):                                    # pipes along the back wall
        mb.rod((-w / 2, d - .14, z), (w / 2, d - .14, z), .045, I[col])
        for x in (-3.0, -1.0, 1.0, 3.0):
            mb.cyl((x, d - .14, z), .065, .05, I['iron'], 12, rot=(0, math.pi / 2, 0))
            mb.box((x, d - .1, z), (.04, .08, .12), I['iron'])
    mb.rod((-w / 2 + .1, d - .14, 2.75), (-w / 2 + .1, d - .14, .25), .045, I['oilred'])
    mb.cyl((1.6, d - .12, 1.4), .14, .06, I['steel'], 18, rot=(math.pi / 2, 0, 0)); mb.cyl((1.6, d - .13, 1.4), .1, .05, I['clockf'], 18, rot=(math.pi / 2, 0, 0))   # pressure gauge
    cx, cz = .0, 1.45                                                                    # wall clock
    mb.cyl((cx, d - .1, cz + 1.4), .22, .06, I['oldwood'], 24, rot=(math.pi / 2, 0, 0)); mb.cyl((cx, d - .13, cz + 1.4), .18, .02, I['clockf'], 24, rot=(math.pi / 2, 0, 0))
    mb.box((cx, d - .145, cz + 1.45), (.015, .01, .12), I['black']); mb.box((cx + .04, d - .145, cz + 1.4), (.09, .01, .015), I['black'])
    for k in range(3):                                                                   # tool shelf left
        mb.box((-1.75, d - .25, 1.0 + k * .45), (.7, .3, .03), I['oldwood'])
        for j in range(4):
            mb.box((-2.0 + j * .17, d - .25, 1.08 + k * .45), (.1, .18, .13 - .02 * j), I['oilgrn' if (j + k) % 2 else 'iron'])
    for k in range(3):                                                                   # stacked tyres + spare engine on a dolly
        mb.cyl((-2.75, 2.9, .1 + k * .19), .3, .18, I['tyre'] if 'tyre' in I else I['black'], 22)
    rr = random.Random(9)                                                                # oil stains on the floor
    for k in range(7):
        x, y, r = rr.uniform(-3.2, 3.2), rr.uniform(1.0, 4.4), rr.uniform(.1, .25)
        for j in range(4):
            mb.cyl((x + rr.uniform(-r, r), y + rr.uniform(-r, r) * .6, .003 + .0005 * j), r * rr.uniform(.4, .9), .004, I['oilstain'], 14)
    for k in range(9):                                                                   # plank ceiling between the iron beams + skylights
        mb.box((0, -.4 + k * .65, h - .02), (w, .6, .03), I['teak2' if k % 2 else 'oldwood'])
    for x in (-2.0, 2.0):
        mb.box((x, 2.4, h - .045), (1.2, 2.6, .02), I['lamp'])


def hangar_detail(mb, I, w, d, h):
    rr = random.Random(5)
    for k in range(6):
        x, y, r = rr.uniform(-3.5, 3.5), rr.uniform(1.0, 5.0), rr.uniform(.12, .3)
        for j in range(4):
            mb.cyl((x + rr.uniform(-r, r), y + rr.uniform(-r, r) * .6, .003 + .0005 * j), r * rr.uniform(.4, .9), .004, I['oilstain'], 14)
    for x in (-4.3, 4.3):                                                                # side wall props, ladders, tool racks
        mb.box((x, 3.2, 2.6), (.05, 1.9, .17), I['teak'], rx=.4); mb.cyl((x, 3.2, 2.6), .09, .12, I['brass'], 14, rot=(0, math.pi / 2, 0))
        for k in range(2):
            mb.rod((x - .1 * (1 if x > 0 else -1), 1.6 + k * .45, 0), (x - .1 * (1 if x > 0 else -1), 1.6 + k * .45, 2.4), .025, I['oldwood'])
        for k in range(7):
            mb.rod((x - .1 * (1 if x > 0 else -1), 1.6, .3 + k * .32), (x - .1 * (1 if x > 0 else -1), 2.05, .3 + k * .32), .018, I['oldwood'])
    mb.box((-3.4, 4.8, .5), (1.4, .7, .06), I['teak']); mb.box((-3.4, 4.8, .25), (1.3, .6, .5), I['oldwood'])   # workbench + spare wheels
    for k in range(2):
        mb.cyl((-3.8 + k * .5, 4.8, .82), .25, .08, I['black'], 20, rot=(math.pi / 2, 0, 0))
    for k in range(3):                                                                   # fabric wing panel on trestles (under repair)
        mb.box((2.6, 4.6, .6), (2.4, .9, .05), I['canvas'] if 'canvas' in I else I['canvasp'], ry=.0)
    for sx in (1.6, 3.6):
        mb.rod((sx, 4.3, 0), (sx, 4.6, .58), .03, I['oldwood']); mb.rod((sx, 4.9, 0), (sx, 4.6, .58), .03, I['oldwood'])
