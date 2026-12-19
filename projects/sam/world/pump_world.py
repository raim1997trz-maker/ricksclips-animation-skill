"""Procedural sets for 'The doctor who stole a pump handle' (London 1854, Blender 5, game look). Ground z = 0, camera looks from -y toward +y.
  street - Broad Street, Soho 1854: cobbles, kerb + flagstone pavement, a terrace of brick houses (sash windows, fanlight doors, area railings,
           chimney pots), a grocer, the LION BREWERY gate with barrels, gas lamps, cholera handbills, handcart + buckets, puddles, and THE PUMP:
           a black cast-iron fluted pillar pump on a stone plinth (its handle is a 2D prop so the actors can take it off) (1, 2, 5, 6, 8, 9)
  board  - Board of Health room: panelling, long green-baize table, ledgers, oil lamps, fireplace + mantel clock, portraits, rooftops outside (3, 4)
  parlour- the same room seen from its fireplace corner with an armchair + side table (a widow's house across town) (7)"""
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

kit = RW.kit
LIT = RW.LIT
BROKEN = RW.BROKEN
G.ROOMS['board'] = (7.0, 5.0, 3.4); G.WIN['board'] = (1.6, 2.2, 1.1, 2.9)
G.ROOMS['parlour'] = (7.0, 5.0, 3.4); G.WIN['parlour'] = (1.6, 2.2, 1.1, 2.9)
beams, ceilfan = DW.beams, DW.ceilfan
PUMP = (.35, 5.55)


def mats():
    M_ = DW.mats()
    M_.update(
        castiron=G.solid((34, 36, 40), rough=.38, coat=.55, vary=.04, name='p_cast'), plinth=G.solid((150, 144, 132), rough=.85, vary=.12, micro=.5, name='p_plinth'),
        flag=G.tiles((150, 146, 138), (136, 132, 124), size=.62, grout=(96, 92, 86), rough=.85, plane='floor', name='p_flag'),
        cob=G.tiles((112, 106, 98), (92, 88, 82), size=.1, grout=(58, 54, 50), rough=.88, plane='floor', name='p_cob'),
        brkL=G.bricks((156, 92, 66), (132, 78, 58), mortar=(196, 186, 170), name='p_brkL'), brkY=G.bricks((176, 150, 108), (156, 132, 96), mortar=(206, 198, 180), name='p_brkY'),
        brkD=G.bricks((118, 74, 60), (100, 64, 52), mortar=(170, 160, 146), name='p_brkD'), stucco=G.solid((226, 218, 198), rough=.8, vary=.06, name='p_stucco', wall=True),
        doorG=G.solid((40, 74, 56), rough=.35, coat=.6, name='p_doorG'), doorR=G.solid((120, 34, 34), rough=.35, coat=.6, name='p_doorR'), doorB=G.solid((30, 34, 44), rough=.35, coat=.6, name='p_doorB'),
        sash=G.solid((240, 236, 226), rough=.4, coat=.3, name='p_sash'), pane=G.solid((60, 74, 86), rough=.05, coat=1.0, name='p_pane'), paneLit=M.emissive_lamp(color=(255, 214, 150), strength=1.4),
        slate=G.solid((72, 78, 86), rough=.6, vary=.08, name='p_slate'), pot=G.terracotta((176, 92, 58), name='p_pot'), puddle=G.solid((70, 80, 92), rough=.02, coat=1.0, name='p_puddle'),
        barrel=G.woodgrain((122, 78, 44), .55, coat=.2, name='p_barrel', scale=2.0), hoop=G.solid((60, 62, 66), rough=.4, coat=.3, name='p_hoop'),
        bill=G.solid((236, 226, 196), rough=.9, name='p_bill'), grime=G.solid((70, 66, 60), rough=.95, vary=.2, name='p_grime'), baize=G.fabric((46, 104, 62), 'p_baize', 60),
        hearth=G.solid((40, 36, 34), rough=.7, name='p_hearth'), fire=M.emissive_lamp(color=(255, 150, 60), strength=8.0), marble=G.solid((232, 228, 220), rough=.25, coat=.6, name='p_marble'),
        rugB=G.solid((110, 70, 52), rough=.95, vary=.06, micro=.5, name='p_rug'), roofs=G.solid((110, 96, 88), rough=.9, vary=.1, name='p_roofs'), skyL=M.emissive_lamp(color=(196, 214, 232), strength=1.5),
    )
    return M_


# ------------------------------------------------------------------ pieces
def sash_window(mb, I, x, y, z, w=.9, h=1.5, lit=False):
    """georgian 6-over-6 sash: stone sill + lintel, white frame, glazing bars, dark panes"""
    mb.box((x, y - .02, z), (w, .06, h), I['paneLit' if lit else 'pane'])
    mb.box((x, y - .06, z + h / 2 + .03), (w + .1, .08, .06), I['sash']); mb.box((x, y - .06, z - h / 2 - .03), (w + .1, .08, .06), I['sash'])
    for s in (-1, 1):
        mb.box((x + s * (w / 2 + .03), y - .06, z), (.06, .08, h + .1), I['sash'])
    mb.box((x, y - .07, z), (w, .06, .05), I['sash'])                                       # meeting rail
    for k in (1, 2):
        mb.box((x - w / 2 + k * w / 3, y - .065, z), (.025, .04, h), I['sash'])
    for zz in (z - h / 4, z + h / 4):
        mb.box((x, y - .065, zz), (w, .04, .025), I['sash'])
    mb.box((x, y - .1, z - h / 2 - .1), (w + .24, .2, .07), I['plinth'])                     # sill
    mb.box((x, y - .05, z + h / 2 + .14), (w + .28, .1, .16), I['plinth'])                   # flat-arch lintel


def front_door(mb, I, x, y, col='doorB'):
    mb.box((x, y - .1, 1.25), (.95, .08, 2.3), I[col])
    for k in range(3):
        mb.box((x - .22, y - .15, .55 + k * .62), (.32, .03, .48), I[col]); mb.box((x + .22, y - .15, .55 + k * .62), (.32, .03, .48), I[col])
    mb.cyl((x, y - .03, 2.62), .5, .08, I['pane'], 20, rot=(math.pi / 2, 0, 0))             # fanlight
    for k in range(5):
        a = math.pi * (k + 1) / 6; mb.rod((x, y - .08, 2.42), (x + .46 * math.cos(a), y - .08, 2.42 + .42 * math.sin(a)), .012, I['sash'])
    mb.box((x, y - .06, 2.43), (1.0, .07, .05), I['sash'])
    for s in (-1, 1):
        mb.box((x + s * .62, y - .1, 1.45), (.16, .16, 2.9), I['stucco'])                     # pilasters
    mb.box((x, y - .14, 3.0), (1.5, .26, .14), I['stucco'])
    mb.cyl((x + .3, y - .17, 1.2), .035, .05, I['gold'], 10, rot=(math.pi / 2, 0, 0)); mb.box((x, y - .16, 1.55), (.22, .03, .06), I['gold'])
    for k in range(2):
        mb.box((x, y - .3 - k * .25, .08 + k * .08 - .08), (1.3, .3 + k * .0, .16 - k * .0), I['plinth'])


def house(mb, I, x, y, k, w=3.0, h=8.6, brk='brkL', door='doorB', shop=None):
    mb.box((x, y + .5, h / 2), (w, 1.0, h), I[brk])
    mb.box((x, y - .04, .35), (w, .1, .7), I['stucco'])                                     # rusticated base
    mb.box((x, y - .06, h - .25), (w + .04, .16, .2), I['stucco']); mb.box((x, y - .1, h - .12), (w + .06, .24, .08), I['stucco'])   # cornice
    mb.box((x, y + .3, h + .1), (w, .7, .2), I['slate'])
    for r, z in enumerate((3.9, 5.9, 7.55)):
        for j in (-1, 0, 1):
            sash_window(mb, I, x + j * .95, y, z, .66, 1.25 if r < 2 else .9, lit=(k * 3 + j + r) % 7 == 0)
    if shop:
        mb.box((x, y - .05, 1.5), (w - .3, .1, 2.6), I['doorG' if k % 2 else 'doorR'])           # shopfront: fascia, big panes, door
        mb.box((x, y - .1, 2.95), (w - .1, .14, .4), I['black']); props.text_into(mb, shop, I['gold'], (x, y - .18, 2.95), .26, kind='block', max_w=w - .4)
        for j in (-1, 1):
            mb.box((x + j * .72, y - .1, 1.6), (1.05, .05, 1.7), I['pane'])
            for q in range(3):
                mb.box((x + j * .72 - .35 + q * .35, y - .12, 1.6), (.03, .03, 1.7), I['sash'])
            mb.box((x + j * .72, y - .2, .65), (1.15, .25, .1), I['oldwood'])
        mb.box((x, y - .1, 1.3), (.6, .06, 2.1), I['oldwood'])
    else:
        front_door(mb, I, x - .85, y, door)
        sash_window(mb, I, x + .55, y, 1.75, .9, 1.4)
    for j in (-1, 1):                                                                    # chimney stacks + pots
        cx = x + j * (w / 2 - .25); mb.box((cx, y + .6, h + .7), (.5, .7, 1.4), I[brk])
        mb.box((cx, y + .6, h + 1.42), (.56, .76, .08), I['stucco'])
        for q in range(3):
            mb.cyl((cx - .14 + q * .14, y + .6, h + 1.6), .055, .3, I['pot'], 10, r2=.045)
    mb.rod((x + w / 2 - .05, y - .08, h - .3), (x + w / 2 - .05, y - .08, .1), .035, I['castiron'])   # downpipe


def railings(mb, I, x0, x1, y, h=1.0):
    n = int((x1 - x0) / .14)
    for k in range(n + 1):
        x = x0 + k * (x1 - x0) / n; mb.cyl((x, y, h / 2), .012, h, I['castiron'], 6); mb.ico((x, y, h + .03), .028, I['castiron'], 1, sq=(1, 1, 1.8))
    for z in (.15, h - .08):
        mb.box(((x0 + x1) / 2, y, z), (x1 - x0, .03, .03), I['castiron'])


def gas_lamp(mb, I, x, y):
    mb.cyl((x, y, .25), .12, .5, I['castiron'], 12, r2=.08); mb.cyl((x, y, 1.6), .05, 2.8, I['castiron'], 10, r2=.04)
    for k in range(3):
        mb.cyl((x, y, .6 + k * .9), .07, .05, I['castiron'], 10)
    mb.rod((x - .25, y, 2.9), (x + .25, y, 2.9), .02, I['castiron'])                       # ladder bar
    mb.cyl((x, y, 3.05), .1, .12, I['castiron'], 8); mb.cyl((x, y, 3.3), .2, .42, I['glass'], 4, r2=.13); mb.ico((x, y, 3.3), .06, I['flame'], 1)
    mb.cyl((x, y, 3.56), .22, .1, I['castiron'], 4, r2=.04); mb.ico((x, y, 3.66), .04, I['castiron'], 1)


def barrel(mb, I, x, y, z=0, lie=False, s=1.0):
    if lie:
        mb.cyl((x, y, z + .3 * s), .3 * s, .82 * s, I['barrel'], 18, rot=(0, math.pi / 2, 0))
        for dx in (-.3, -.12, .12, .3):
            mb.cyl((x + dx * s, y, z + .3 * s), .305 * s, .035 * s, I['hoop'], 18, rot=(0, math.pi / 2, 0))
        return
    mb.cyl((x, y, z + .45 * s), .34 * s, .9 * s, I['barrel'], 18); mb.cyl((x, y, z + .9 * s), .3 * s, .02, I['oldwood'], 18)
    for dz in (.1, .3, .6, .8):
        mb.cyl((x, y, z + dz * s), .35 * s, .035 * s, I['hoop'], 18)


def pump(mb, I, x, y):
    """the cast-iron pillar pump: stone plinth, fluted column with bands, urn cap + finial, lion-mouth spout to -y, drain grate. Handle pivot at +x."""
    mb.box((x, y, .12), (.9, .9, .24), I['plinth']); mb.box((x, y, .27), (.7, .7, .08), I['plinth'])
    mb.cyl((x, y, .45), .26, .3, I['castiron'], 16, r2=.21)
    mb.cyl((x, y, 1.15), .19, 1.4, I['castiron'], 16, r2=.16)
    for k in range(12):                                                                  # flutes
        a = k * math.pi / 6; mb.box((x + .19 * math.cos(a), y + .19 * math.sin(a), 1.15), (.03, .03, 1.3), I['castiron'], rz=a)
    for z in (.62, 1.05, 1.62):
        mb.cyl((x, y, z), .23, .06, I['castiron'], 16)
    mb.cyl((x, y, 1.92), .22, .16, I['castiron'], 16, r2=.28); mb.ico((x, y, 2.08), .26, I['castiron'], 2, sq=(1, 1, .6)); mb.ico((x, y, 2.3), .07, I['castiron'], 1, sq=(1, 1, 1.6))
    mb.rod((x, y - .17, 1.0), (x, y - .42, .92), .055, I['castiron']); mb.cyl((x, y - .44, .9), .07, .09, I['castiron'], 12)   # spout
    mb.box((x - .24, y, 1.32), (.12, .16, .2), I['castiron'])                               # handle boss (handle itself is 2D)
    mb.cyl((x - .3, y, 1.32), .05, .2, I['castiron'], 10, rot=(math.pi / 2, 0, 0))
    mb.box((x, y - .62, .02), (.5, .32, .04), I['castiron'])                                # drain grate
    for k in range(6):
        mb.box((x - .2 + k * .08, y - .62, .045), (.025, .3, .02), I['plinth'])
    return dict(handle=(x - .3, y - .12, 1.32), spout=(x, y - .5, .85), pump=(x, y - .2, 1.2), pumpbase=(x, y - .5, 0))


# ------------------------------------------------------------------ Broad Street
def build_street(sc, M_, info):
    keys = ['cob', 'flag', 'kerb', 'plinth', 'brkL', 'brkY', 'brkD', 'stucco', 'doorG', 'doorR', 'doorB', 'sash', 'pane', 'paneLit', 'slate', 'pot', 'puddle', 'barrel', 'hoop',
            'bill', 'grime', 'castiron', 'glass', 'flame', 'gold', 'black', 'oldwood', 'teak2', 'white', 'leaf', 'rope', 'skyL', 'roofs', 'sheet', 'iron']
    mb, I = kit('street', M_, keys)
    mb.box((0, 0, -.05), (34, 20, .1), I['cob'])
    mb.box((0, 4.72, .05), (34, .26, .1), I['kerb'] if 'kerb' in I else I['plinth']); mb.box((0, 6.0, .03), (34, 2.3, .06), I['flag'])
    mb.box((0, 4.55, .004), (34, .2, .008), I['grime'])                                     # gutter
    rr = random.Random(4)
    for k in range(9):                                                                   # puddles between the cobbles
        x, y, r = rr.uniform(-5, 5), rr.uniform(-1.5, 4.3), rr.uniform(.15, .45)
        if abs(x - PUMP[0]) < 1.0 and y > 3.6:
            continue
        for j in range(3):
            mb.cyl((x + rr.uniform(-r, r) * .6, y + rr.uniform(-r, r) * .3, .004 + j * .0004), r * rr.uniform(.5, 1.0), .004, I['puddle'], 16)
    for k in range(14):                                                                  # straw + muck
        mb.box((rr.uniform(-6, 6), rr.uniform(-1, 4.4), .006), (rr.uniform(.05, .2), .015, .006), I['grime'], rz=rr.uniform(0, 3))
    y = 7.3                                                                              # the terrace
    plan = [(-7.5, 'brkY', 'doorG', None), (-4.5, 'brkL', 'doorB', None), (-1.5, 'brkD', 'doorR', 'GROCER'), (1.5, 'brkY', 'doorB', None), (4.5, 'brkL', 'doorG', None), (7.5, 'brkD', 'doorB', 'DAIRY')]
    for k, (x, b, d, shop) in enumerate(plan):
        if k == 4:
            continue
        house(mb, I, x, y, k, 3.0, 8.6 + (k % 3) * .4, b, d, shop)
        if not shop:
            railings(mb, I, x - .1, x + 1.45, y - .65)
    bx = 4.5                                                                             # the LION BREWERY gate
    mb.box((bx, y + .5, 5.2), (3.0, 1.0, 10.4), I['brkD']); mb.box((bx, y - .06, 9.9), (3.04, .2, .5), I['stucco'])
    mb.box((bx, y - .02, 1.75), (2.0, .1, 3.5), I['black']); mb.cyl((bx, y - .02, 3.5), 1.0, .1, I['black'], 24, rot=(math.pi / 2, 0, 0))
    mb.cyl((bx, y + .02, 3.5), 1.18, .1, I['stucco'], 24, rot=(math.pi / 2, 0, 0)); mb.cyl((bx, y - .06, 3.5), .98, .04, I['pane'], 24, rot=(math.pi / 2, 0, 0))
    for k in range(7):
        a = math.pi * (k + 1) / 8; mb.rod((bx, y - .1, 3.5), (bx + .95 * math.cos(a), y - .1, 3.5 + .95 * math.sin(a)), .025, I['castiron'])
    for s_ in (-1, 1):
        mb.box((bx + s_ * 1.1, y - .08, 1.75), (.2, .2, 3.5), I['stucco'])
        mb.box((bx + s_ * .5, y - .12, 1.75), (.95, .06, 3.5), I['teak2'])
        for q in range(4):
            mb.box((bx + s_ * .5, y - .16, .4 + q * .85), (.8, .03, .06), I['castiron'])
        mb.cyl((bx + s_ * .12, y - .17, 1.5), .05, .03, I['castiron'], 10, rot=(math.pi / 2, 0, 0))
    mb.box((bx, y - .1, 3.5), (2.36, .08, .08), I['stucco'])
    mb.box((bx, y - .14, 5.3), (2.8, .12, .6), I['black']); props.text_into(mb, 'LION BREWERY', I['gold'], (bx, y - .22, 5.3), .42, kind='block', max_w=2.6)
    for j in (-1, 0, 1):
        sash_window(mb, I, bx + j * .95, y, 7.0, .66, 1.6)
    mb.cyl((bx + 1.0, y + 3.5, 8.0), .45, 16, I['brkD'], 16, r2=.35)                       # brewery chimney behind
    for k, (dx, dy, z, lie) in enumerate(((-1.25, -.6, 0, False), (-.55, -.55, 0, False), (-.9, -.6, .9, False), (1.3, -.7, 0, True), (1.25, -.7, .58, True))):
        barrel(mb, I, bx + dx, y + dy, z, lie, .95)
    mb.box((bx + 1.5, y - 1.35, .45), (1.2, .7, .08), I['oldwood'])                          # dray cart bed + wheels
    for s in (-1, 1):
        mb.cyl((bx + 1.5 + s * .5, y - 1.72, .45), .42, .06, I['oldwood'], 18, rot=(math.pi / 2, 0, 0)); mb.cyl((bx + 1.5 + s * .5, y - 1.72, .45), .1, .08, I['castiron'], 10, rot=(math.pi / 2, 0, 0))
    barrel(mb, I, bx + 1.5, y - 1.35, .5, True, .8)
    for k, x in enumerate((-6.2, -3.4, 2.6)):                                             # cholera handbills on the walls
        mb.box((x, y - .07, 1.9), (.5, .02, .7), I['bill'], rz=.0 + .02 * k); mb.box((x, y - .085, 2.1), (.36, .01, .08), I['black'])
        for q in range(4):
            mb.box((x, y - .085, 1.95 - q * .1), (.34 - .06 * (q % 2), .01, .025), I['grime'])
    for x in (-5.8, 2.9):
        gas_lamp(mb, I, x, 5.0)
    pinfo = pump(mb, I, *PUMP)
    hx, hy = -2.6, 5.4                                                                  # handcart + buckets + broom
    mb.box((hx, hy, .5), (1.1, .65, .06), I['oldwood']); mb.box((hx, hy - .32, .62), (1.1, .04, .2), I['oldwood']); mb.box((hx, hy + .32, .62), (1.1, .04, .2), I['oldwood'])
    mb.cyl((hx + .2, hy - .38, .42), .42, .05, I['oldwood'], 18, rot=(math.pi / 2, 0, 0)); mb.cyl((hx + .2, hy + .38, .42), .42, .05, I['oldwood'], 18, rot=(math.pi / 2, 0, 0))
    mb.rod((hx - .55, hy - .25, .5), (hx - 1.3, hy - .25, .25), .025, I['oldwood']); mb.rod((hx - .55, hy + .25, .5), (hx - 1.3, hy + .25, .25), .025, I['oldwood'])
    for k, (dx, dy) in enumerate(((-.2, -.1), (.2, .12), (1.2, -.3), (-1.1, .5))):
        z0 = .53 if k < 2 else 0
        mb.cyl((hx + dx, hy + dy, z0 + .17), .16, .34, I['oldwood'], 14, r2=.13); mb.cyl((hx + dx, hy + dy, z0 + .3), .165, .03, I['hoop'], 14)
    mb.rod((-.9, 6.7, 0), (-.75, 6.75, 1.4), .02, I['oldwood']); mb.box((-.93, 6.68, .08), (.32, .08, .14), I['grime'])
    for k in range(5):                                                                   # far end of the street: cross street, church spire, haze
        x = -12 + k * 6; mb.box((x, 16, 6), (5.2, 2, 12 + (k % 2) * 3), I['roofs'])
    mb.box((-3.5, 18, 10), (1.6, 1.6, 20), I['roofs']); mb.cyl((-3.5, 18, 22.5), 1.1, 5, I['slate'], 8, r2=.02)
    mb.box((0, 40, 15), (90, .2, 60), I['skyL'])
    S.place(sc, mb.mesh(), (0, 0, 0), kind='street')
    info.update(pinfo); info.update(brewery=(bx, y - .5, 2.0), door=(-.85 + 1.5, y - .2, 1.2), door2=(-4.5 - .85, y - .2, 1.2), cart=(hx, hy, .6), lamp=(-5.8, 5.0, 3.3),
                bills=(-3.4, y - .1, 1.9), sky=(0, 20, 9))


# ------------------------------------------------------------------ Board of Health room / parlour
def build_board(sc, M_, info, parlour=False):
    st = 'parlour' if parlour else 'board'
    w, d, h = G.ROOMS[st]
    TW.walls(sc, M_, w, d, h, 'plank', 'green2', 'panel3', [(1.0, 2.6, 1.0, 3.0)], name=st, sky='skyd')
    keys = ['panel3', 'teak', 'teak2', 'brass', 'roofs', 'slate', 'pot', 'brkD', 'skyd', 'black', 'sheet', 'inkd', 'gold', 'carpetr', 'leather', 'lamp', 'white', 'green2', 'glass',
            'baize', 'hearth', 'fire', 'marble', 'sash', 'flame', 'velvet', 'stucco', 'rugB']
    mb, I = kit(st, M_, keys)
    mb.box((0, d - .08, .6), (w, .06, 1.2), I['panel3']); mb.box((0, d - .1, 1.22), (w, .08, .06), I['teak'])   # wainscot
    for k in range(8):
        mb.box((-3.2 + k * .9, d - .11, .6), (.7, .02, .9), I['teak2'])
    for x in (1.0, 2.6):
        mb.box((x, d - .05, 2.0), (.08, .1, 2.0), I['sash'])
    mb.box((1.8, d - .05, 1.0), (1.7, .2, .08), I['sash']); mb.box((1.8, d - .05, 3.0), (1.7, .1, .08), I['sash']); mb.box((1.8, d - .05, 2.0), (1.6, .06, .05), I['sash'])
    for k in (1, 2):
        mb.box((1.0 + k * .53, d - .05, 2.0), (.03, .05, 2.0), I['sash'])
    mb.box((0, d - .1, h - .08), (w, .1, .14), I['teak'])
    rr = random.Random(7)                                                                # London rooftops + chimneys outside
    for k in range(7):
        bx = -.2 + k * .65; bh = rr.uniform(1.0, 2.4); by = d + 2.5 + rr.uniform(0, 3)
        mb.box((bx, by, bh / 2 + .3), (.62, .6, bh), I['brkD' if k % 2 else 'roofs']); mb.box((bx, by, bh + .35), (.66, .64, .1), I['slate'])
        mb.box((bx + .15, by, bh + .6), (.16, .16, .5), I['brkD']); mb.cyl((bx + .15, by, bh + .92), .04, .16, I['pot'], 8)
    mb.cyl((2.6, d + 9, 3.2), .5, 1.2, I['roofs'], 16); mb.ico((2.6, d + 9, 3.9), .55, I['roofs'], 2, sq=(1, 1, .8))   # a dome far off
    mb.box((1.8, d + 20, 8), (40, .2, 30), I['skyd'])
    mb.box((0, 2.2, .003), (4.4, 2.8, .01), I['rugB'])
    if not parlour:                                                                      # long table with green baize, ledgers, oil lamps
        tx, ty = -.5, 3.75
        mb.box((tx, ty, .76), (3.0, 1.0, .06), I['teak']); mb.box((tx, ty, .795), (2.9, .9, .01), I['baize'])
        for sx in (-1.35, 1.35):
            for sy in (-.4, .4):
                mb.cyl((tx + sx, ty + sy, .38), .05, .76, I['teak2'], 10, r2=.035)
        for k, (dx, dy, a) in enumerate(((-1.0, -.1, .1), (-.4, .15, -.2), (.5, -.05, .05), (1.1, .2, .3))):
            mb.box((tx + dx, ty + dy, .83), (.42, .3, .05 + .02 * k), I['leather' if k % 2 else 'sheet'], rz=a)
        for dx in (-.8, .8):
            mb.cyl((tx + dx, ty + .3, .9), .07, .14, I['brass'], 12); mb.cyl((tx + dx, ty + .3, 1.05), .09, .16, I['glass'], 12, r2=.05); mb.ico((tx + dx, ty + .3, 1.02), .035, I['flame'], 1)
        mb.cyl((tx + .1, ty - .2, .86), .05, .08, I['inkd'], 10); mb.rod((tx + .1, ty - .2, .9), (tx + .2, ty - .2, 1.08), .006, I['white'])
        for k, dx in enumerate((-1.1, -.2, .7)):                                          # high-backed chairs behind
            mb.box((tx + dx, ty + .85, .45), (.5, .5, .06), I['leather']); mb.box((tx + dx, ty + 1.08, .95), (.5, .06, 1.0), I['teak2'])
        mb.box((-1.3, d - .12, 3.0), (2.0, .04, .3), I['black'])
        props.text_into(mb, 'BOARD OF HEALTH', I['gold'], (-1.3, d - .15, 3.0), .2, kind='block', max_w=1.9)
    fx = -2.6                                                                            # fireplace + mantel clock + mirror
    mb.box((fx, d - .2, .62), (1.5, .35, 1.24), I['marble']); mb.box((fx, d - .38, .5), (.8, .05, .75), I['hearth']); mb.ico((fx, d - .3, .2), .2, I['fire'], 1, sq=(1.6, .6, .8))
    mb.box((fx, d - .26, 1.28), (1.7, .45, .08), I['marble']); mb.box((fx, d - .45, .02), (1.6, .5, .04), I['marble'])
    mb.box((fx, d - .2, 1.48), (.32, .16, .32), I['gold']); mb.cyl((fx, d - .29, 1.5), .1, .02, I['white'], 16, rot=(math.pi / 2, 0, 0))
    mb.box((fx, d - .09, 2.2), (1.1, .04, 1.0), I['gold']); mb.box((fx, d - .11, 2.2), (.95, .02, .85), I['glass'])
    for x in (-.9, .2):                                                                  # portraits
        mb.box((x, d - .08, 2.15), (.7, .04, .9), I['gold']); mb.box((x, d - .1, 2.15), (.58, .02, .78), I['inkd'])
        mb.ico((x, d - .115, 2.25), .13, I['sheet'], 1, sq=(1, .2, 1.2)); mb.box((x, d - .115, 1.95), (.36, .01, .3), I['black'])
    if parlour:                                                                          # armchair, side table with a big water jug, lace
        ax, ay = -.6, 3.6
        mb.box((ax, ay, .42), (.9, .8, .2), I['velvet']); mb.box((ax, ay + .38, .9), (.9, .16, .9), I['velvet'])
        for s in (-1, 1):
            mb.box((ax + s * .45, ay, .62), (.14, .8, .34), I['velvet'])
        mb.cyl((.6, 3.5, .35), .3, .04, I['teak'], 20); mb.cyl((.6, 3.5, .17), .04, .34, I['teak2'], 8); mb.cyl((.6, 3.5, .72), .3, .03, I['teak'], 20)
        mb.cyl((.6, 3.5, .37), .32, .005, I['white'], 20)
    beams(mb, I, w, d, h, 'teak', 5)
    mb.rod((0, 2.3, h), (0, 2.3, 2.7), .012, I['brass']); mb.ico((0, 2.3, 2.62), .18, I['glass'], 2, sq=(1, 1, .7)); mb.ico((0, 2.3, 2.62), .05, I['flame'], 1)   # gasolier
    for k in range(4):
        a = k * math.pi / 2; mb.rod((0, 2.3, 2.75), (.35 * math.cos(a), 2.3 + .35 * math.sin(a), 2.65), .01, I['brass']); mb.ico((.35 * math.cos(a), 2.3 + .35 * math.sin(a), 2.62), .07, I['glass'], 1)
    S.place(sc, mb.mesh(), (0, 0, 0), kind='office')
    info.update(table=(-.5, 3.4, .85), window=(1.8, d, 2.0), fire=(fx, d - .3, .5), sign=(-1.3, d - .1, 3.0), chair=(-.6, 3.6, .5), side=(.6, 3.5, .75))


def build_parlour(sc, M_, info):
    build_board(sc, M_, info, parlour=True)
