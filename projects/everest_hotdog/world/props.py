"""Everest hot dog stand: hero object and story props at model detail (RicksClips Hard Rule 2: nothing generic).
All builders return Blender meshes made with blender_look.scatter.MB (material slots, shared meshes = cheap instances)."""
import bpy, bmesh, math, random, os
from mathutils import Matrix, Vector, Euler
from blender_look import scatter as S, materials as M
from blender_look.detail import torus

MB = S.MB
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = {k: os.path.join(HERE, 'fonts', f) for k, f in (('marker', 'PermanentMarker-Regular.ttf'), ('sign', 'LuckiestGuy-Regular.ttf'), ('block', 'Bungee-Regular.ttf'))}
_fonts = {}


def font(k):
    if k not in _fonts:
        _fonts[k] = bpy.data.fonts.load(FONT[k], check_existing=True)
    return _fonts[k]


def text_into(mb, txt, mat, loc, size, rot=(math.pi / 2, 0, 0), kind='sign', extrude=.004, align='CENTER', space=1.0, max_w=None):
    """real 3D lettering (extruded curve -> mesh) added into an MB at loc, facing -Y by default"""
    cu = bpy.data.curves.new('T', 'FONT'); cu.body = txt; cu.font = font(kind); cu.size = size; cu.extrude = extrude
    cu.align_x = align; cu.align_y = 'CENTER'; cu.space_line = space; cu.resolution_u = 4
    ob = bpy.data.objects.new('T', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    t = bmesh.new(); t.from_mesh(me); bpy.data.meshes.remove(me); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    if max_w and t.verts:
        xs = [v.co.x for v in t.verts]; wd = max(xs) - min(xs)
        if wd > max_w:
            bmesh.ops.scale(t, vec=(max_w / wd, max_w / wd, 1), verts=t.verts)
    mb.take(t, mat, Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4())
    return mb


def rock_into(mb, c, s, mat, rng, sub=2, jag=.28):
    t = bmesh.new(); bmesh.ops.create_icosphere(t, subdivisions=sub, radius=1)
    seeds = [Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized() for _ in range(5)]
    for v in t.verts:
        d = v.co.normalized(); k = 1 + jag * sum(max(0, d.dot(q)) ** 3 * rng.uniform(-.6, .4) for q in seeds) + rng.uniform(-.05, .05)
        v.co = d * k
    bmesh.ops.bisect_plane(t, geom=t.verts[:] + t.edges[:] + t.faces[:], plane_co=(0, 0, -.35), plane_no=(0, 0, 1), clear_inner=True)
    return mb.take(t, mat, Matrix.Translation(c) @ Euler((0, 0, rng.uniform(0, 6.28))).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1)))


def sausage_into(mb, c, L, r, mat, rot=(0, 0, 0), mark=None, bend=.08, seg=10):
    """sausage = bent capsule built from rings (not a cylinder); optional dark grill marks"""
    t = bmesh.new(); rings = []; n = 12
    for i in range(seg + 1):
        u = i / seg; x = (u - .5) * L; rr = r * (math.sin(math.pi * u) ** .35 if 0 < u < 1 else .15); zc = -bend * L * (u - .5) ** 2 * 4 + bend * L
        rings.append([t.verts.new((x, rr * math.cos(a * 6.283 / n), zc + rr * math.sin(a * 6.283 / n))) for a in range(n)])
    for i in range(seg):
        for a in range(n):
            t.faces.new((rings[i][a], rings[i][(a + 1) % n], rings[i + 1][(a + 1) % n], rings[i + 1][a]))
    t.faces.new(rings[0][::-1]); t.faces.new(rings[-1])
    mb.take(t, mat, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4())
    if mark is not None:
        for k in range(4):
            x = (k - 1.5) * L * .2
            mb.box((c[0] + x, c[1], c[2] + r * .97 + bend * L * .8), (r * .35, r * 1.7, r * .1), mark, rz=rot[2] + .5)
    return mb


def bun_into(mb, c, L, mat, inside, rz=0):
    for sy in (-1, 1):
        mb.sph((c[0], c[1] + sy * .022, c[2]), (L / 2, .03, .028), mat, 14, 8)
    mb.box((c[0], c[1], c[2] + .006), (L * .9, .03, .01), inside, rz=rz)
    return mb


def build_cart(rng=None):
    """the hero object: a red enamel street hot dog cart, frosted, on the summit. Origin = ground centre, front faces -Y."""
    rng = rng or random.Random(3)
    red = M.get('enamel', color=(198, 36, 34)); white = M.get('enamel', color=(240, 236, 226), chips=.7); steel = M.get('steel'); chrome = M.get('chrome')
    rub = M.get('rubber'); dark = M.get('matte', color=(40, 38, 44), rough=.5); saus = M.get('sausage'); bun = M.get('bun'); crumb = M.get('matte', color=(244, 222, 170))
    ket = M.get('plastic', color=(206, 34, 30)); mus = M.get('plastic', color=(236, 190, 30)); snow = M.get('snow'); ice = M.get('ice')
    yel = M.get('enamel', color=(250, 196, 40)); chalk = M.get('matte', color=(40, 52, 46), rough=.9); chalkw = M.get('matte', color=(236, 236, 226)); mark = M.get('matte', color=(70, 30, 22), rough=.6)
    gas = M.get('enamel', color=(232, 232, 228)); brass = M.get('brass'); umbR = M.get('cloth', color=(212, 40, 40)); umbW = M.get('cloth', color=(244, 238, 226)); wood = M.get('wood_grain')
    mats = [red, white, steel, chrome, rub, dark, saus, bun, crumb, ket, mus, snow, ice, yel, chalk, chalkw, mark, gas, brass, umbR, umbW, wood]
    R_, W_, ST, CR, RU, DK, SA, BU, CB, KE, MU, SN, IC, YE, CH, CW, MK, GA, BR, UR, UW, WD = range(len(mats))
    b = MB('cart', mats)
    bx, by, z0, z1 = 1.6, .78, .5, 1.18
    # body: enamel shell with a white belly band, chrome trim and rivets
    b.box((0, 0, (z0 + z1) / 2), (bx, by, z1 - z0), R_)
    b.box((0, -by / 2 - .004, .66), (bx - .02, .008, .12), W_)
    for z in (z0 + .01, z1 - .01, .6, .72):
        b.rod((-bx / 2, -by / 2 - .01, z), (bx / 2, -by / 2 - .01, z), .009, CR, 8)
        b.rod((-bx / 2 - .01, -by / 2, z), (-bx / 2 - .01, by / 2, z), .009, CR, 8)
        b.rod((bx / 2 + .01, -by / 2, z), (bx / 2 + .01, by / 2, z), .009, CR, 8)
    for x in [(-bx / 2 + .04) + i * (bx - .08) / 15 for i in range(16)]:
        for z in (z0 + .03, z1 - .03):
            b.sph((x, -by / 2 - .012, z), (.008, .005, .008), CR, 6, 4)
    # front door with hinges, latch, vent louvres and the painted name panel
    b.box((-.38, -by / 2 - .006, .93), (.62, .012, .34), R_)
    for z in (.82, 1.04):
        b.cyl((-.69, -by / 2 - .01, z), .012, .07, CR, 10)
    b.box((-.1, -by / 2 - .02, .93), (.03, .02, .1), CR)
    for i in range(6):
        b.box((-.38, -by / 2 - .014, .8 + i * .03), (.3, .01, .01), DK, rx=.5) if i < 3 else None
    b.box((.42, -by / 2 - .006, .94), (.56, .01, .3), W_)
    text_into(b, 'EVEREST', YE, (.42, -by / 2 - .016, 1.01), .085, kind='sign')
    text_into(b, 'HOT DOGS', R_, (.42, -by / 2 - .016, .9), .085, kind='sign')
    text_into(b, 'est. 8,849 m', DK, (.42, -by / 2 - .016, .835), .03, kind='marker')
    text_into(b, 'HOT DOGS', W_, (-.38, -by / 2 - .02, .93), .1, kind='sign')
    # stainless counter, drip lip, and frost
    b.box((0, -.02, z1 + .02), (bx + .12, by + .1, .035), ST)
    b.box((0, -by / 2 - .07, z1 - .005), (bx + .12, .012, .05), ST)
    for i in range(34):   # icicles along the counter lip
        x = -bx / 2 - .04 + i * (bx + .08) / 33 + rng.uniform(-.01, .01); h = rng.uniform(.02, .12) * (1.3 if i % 5 == 0 else 1)
        b.cyl((x, -by / 2 - .072, z1 - .03 - h / 2), .007, h, IC, 6, r2=.0008)
    # griddle with grates, six sausages (two frozen pale), drip tray
    gx = .38
    b.box((gx, .0, z1 + .07), (.72, .5, .08), ST)
    b.box((gx, .0, z1 + .112), (.68, .46, .006), DK)
    for i in range(13):
        b.rod((gx - .33, -.22 + i * .037, z1 + .12), (gx + .33, -.22 + i * .037, z1 + .12), .004, CR, 5)
    for k in range(6):
        sausage_into(b, (gx - .2 + (k % 3) * .2, -.13 + (k // 3) * .2, z1 + .14), .2, .021, SA, rot=(0, 0, rng.uniform(-.15, .15)), mark=MK)
    for k in range(4):   # knobs
        b.cyl((gx - .24 + k * .16, -by / 2 - .08, z1 - .06), .022, .03, DK, 12, rot=(math.pi / 2, 0, 0))
    # bun warmer with glass hood and a pile of buns
    wx = -.4
    b.box((wx, 0, z1 + .09), (.6, .44, .14), ST)
    for k in range(7):
        bun_into(b, (wx - .2 + (k % 4) * .13, -.1 + (k // 4) * .17, z1 + .19), .17, BU, CB)
    b.box((wx, .0, z1 + .3), (.6, .44, .006), CR)
    for sx in (-1, 1):
        b.rod((wx + sx * .29, -.21, z1 + .16), (wx + sx * .29, -.21, z1 + .3), .006, CR)
        b.rod((wx + sx * .29, .21, z1 + .16), (wx + sx * .29, .21, z1 + .3), .006, CR)
    # ketchup + mustard squeeze bottles with frozen drips, napkin dispenser, tongs, price card
    for k, (mt, x) in enumerate(((KE, -.76), (MU, -.66), (KE, -.86))):
        b.cyl((x, -.24, z1 + .13), .032, .2, mt, 14); b.cyl((x, -.24, z1 + .26), .028, .06, mt, 12, r2=.006); b.cyl((x, -.24, z1 + .305), .005, .02, mt, 6)
        b.cyl((x + .02, -.26, z1 + .225), .006, .05, mt, 6, r2=.001)
        b.sph((x, -.24, z1 + .232), (.034, .034, .01), SN, 10, 5)
    b.box((-.72, .2, z1 + .1), (.12, .1, .16), CR); b.box((-.72, .2, z1 + .2), (.1, .08, .04), CW)
    b.rod((.05, -.28, z1 + .05), (.25, -.3, z1 + .07), .006, ST); b.rod((.05, -.28, z1 + .05), (.25, -.26, z1 + .07), .006, ST)
    # umbrella: pole, 12 alternating panels, scalloped fringe, ribs, finial, snow cap, string lights
    pole_top = 2.75
    b.rod((0, .3, z1), (0, .3, pole_top + .05), .022, CR, 10)
    n = 12; Rr = 1.15; rim_z = 2.32; apex = (0, .3, pole_top)
    for i in range(n):
        a0, a1 = i * 6.283 / n, (i + 1) * 6.283 / n; t = bmesh.new()
        v0 = t.verts.new(apex); v1 = t.verts.new((Rr * math.cos(a0), .3 + Rr * math.sin(a0), rim_z)); v2 = t.verts.new((Rr * math.cos(a1), .3 + Rr * math.sin(a1), rim_z))
        vm = t.verts.new((Rr * .98 * math.cos((a0 + a1) / 2), .3 + Rr * .98 * math.sin((a0 + a1) / 2), rim_z + .04))
        t.faces.new((v0, v1, vm)); t.faces.new((v0, vm, v2)); b.take(t, UR if i % 2 else UW, Matrix.Identity(4))
        b.rod(apex, (Rr * math.cos(a0), .3 + Rr * math.sin(a0), rim_z - .01), .006, CR, 5)
        for j in range(3):   # fringe scallops
            aa = a0 + (j + .5) * (a1 - a0) / 3
            b.sph((Rr * math.cos(aa), .3 + Rr * math.sin(aa), rim_z - .03), (.05, .012, .045), UW if i % 2 else UR, 8, 5) if False else b.box((Rr * math.cos(aa), .3 + Rr * math.sin(aa), rim_z - .035), (.13, .006, .07), UW if i % 2 else UR, rz=aa + math.pi / 2)
        bulb = (Rr * .97 * math.cos(a0), .3 + Rr * .97 * math.sin(a0), rim_z - .12)
        b.sph(bulb, (.014, .014, .02), YE, 8, 6); b.rod((bulb[0], bulb[1], bulb[2] + .02), (bulb[0], bulb[1], rim_z - .02), .002, DK, 4)
    b.sph((0, .3, pole_top + .08), (.05, .05, .05), BR, 12, 8)
    for i in range(18):   # snow drift on the canopy, more on the windward side
        a = rng.uniform(0, 6.28); rr = rng.uniform(.1, .95); z = pole_top - (pole_top - rim_z) * rr / Rr + .03
        b.ico((rr * math.cos(a), .3 + rr * math.sin(a), z), rng.uniform(.06, .11), SN, 2, sq=(1.5, 1.5, .22))
    # wheels: tyre torus with tread blocks, spoked rim, hub, axle; caster + leg at the other end; push handle
    for side in (-1, 1):
        c = Vector((-.45, side * (by / 2 + .08), .34)); rot = Euler((math.pi / 2, 0, 0)).to_matrix().to_4x4()
        tmp = MB('wheel', [rub])
        torus(tmp, (0, 0, 0), .285, .05, 0, 40, 10)
        b.bm.from_mesh(_mesh_from(tmp, Matrix.Translation(c) @ rot, RU, len(mats)))
        for i in range(36):
            a = i * 6.283 / 36
            b.box((c.x + .33 * math.cos(a), c.y, c.z + .33 * math.sin(a)), (.022, .09, .012), RU, ry=-a)
        b.cyl(tuple(c), .24, .03, R_, 24, rot=(math.pi / 2, 0, 0), caps=False)
        for i in range(12):
            a = i * 6.283 / 12; b.rod(tuple(c), (c.x + .235 * math.cos(a), c.y, c.z + .235 * math.sin(a)), .008, CR, 5)
        b.cyl(tuple(c), .055, .09, CR, 14, rot=(math.pi / 2, 0, 0)); b.sph((c.x, c.y + side * .05, c.z), (.03, .02, .03), BR, 10, 6)
        b.ico((c.x, c.y, .05), .2, SN, 2, sq=(1.5, .7, .3))   # snow banked against the tyre
    b.rod((-.45, -by / 2 - .08, .34), (-.45, by / 2 + .08, .34), .02, ST)
    for side in (-1, 1):
        b.rod((.6, side * .3, z0), (.62, side * .3, .1), .025, ST); b.cyl((.62, side * .3, .07), .07, .03, RU, 14, rot=(0, math.pi / 2, 0))
    b.rod((bx / 2, -.3, 1.0), (bx / 2 + .38, -.3, 1.12), .018, CR); b.rod((bx / 2, .3, 1.0), (bx / 2 + .38, .3, 1.12), .018, CR)
    b.rod((bx / 2 + .38, -.34, 1.12), (bx / 2 + .38, .34, 1.12), .022, RU, 10)
    # propane tank under the body with valve and gauge; chalkboard menu on the side
    b.cyl((.2, .0, .3), .15, .34, GA, 20, rot=(0, math.pi / 2, 0)); b.sph((.37, 0, .3), (.03, .15, .15), GA, 16, 8); b.sph((.03, 0, .3), (.03, .15, .15), GA, 16, 8)
    b.cyl((.2, 0, .47), .02, .05, BR, 10); b.cyl((.2, -.03, .5), .025, .01, CR, 14, rot=(math.pi / 2, 0, 0))
    b.box((-bx / 2 - .02, 0, .9), (.012, .6, .4), CH); b.box((-bx / 2 - .022, 0, .9), (.014, .64, .44), WD)
    text_into(b, 'MENU\nHOT DOG  $400\nO2 REFILL $$$\nWIFI: NO', CW, (-bx / 2 - .03, 0, .9), .048, rot=(math.pi / 2, 0, -math.pi / 2), kind='marker', space=.95)
    # snow piled on the counter corners and on the hood
    for (x, y) in ((-.82, .3), (.8, .32), (.82, -.32), (-.1, .36)):
        b.ico((x, y, z1 + .05), rng.uniform(.07, .11), SN, 2, sq=(1.5, 1.2, .5))
    b.ico((wx, 0, z1 + .31), .2, SN, 2, sq=(1.4, 1.0, .18))
    me = b.mesh()
    return me, dict(lights=[(Rr * .97 * math.cos(i * 6.283 / n), .3 + Rr * .97 * math.sin(i * 6.283 / n), rim_z - .12) for i in range(n)],
                    grill=(gx, 0, z1 + .14), counter_z=z1 + .04, size=(bx, by, pole_top))


def _mesh_from(mb, Mx, mat, nmats):
    """bake a small MB into a mesh transformed by Mx with all faces on slot `mat`"""
    me = bpy.data.meshes.new('_w'); mb.bm.transform(Mx)
    for f in mb.bm.faces:
        f.material_index = mat
    mb.bm.to_mesh(me); mb.bm.free(); return me
