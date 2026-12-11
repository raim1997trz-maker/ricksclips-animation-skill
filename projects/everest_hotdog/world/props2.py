"""Story props for close-ups and fact frames (real 3D objects that SHOW the fact)."""
import bpy, bmesh, math, random
from mathutils import Matrix, Vector, Euler
from blender_look import scatter as S, materials as M
from blender_look.detail import torus
from props import text_into, sausage_into, rock_into, bun_into

MB = S.MB


def barometer(reading=253, lo=200, hi=800):
    """round brass aneroid barometer: bezel, glass, printed dial with ticks and mmHg numbers, needle at `reading`"""
    br = M.get('brass'); face = M.get('paper', color=(240, 232, 210)); ink = M.get('matte', color=(30, 26, 24), rough=.5); red = M.get('plastic', color=(200, 30, 30)); glass = M.glass(); wood = M.get('wood_grain', color=(120, 80, 50))
    b = MB('barometer', [br, face, ink, red, glass, wood]); R_ = .2
    b.cyl((0, -.005, 0), R_ + .028, .05, 0, 48, rot=(math.pi / 2, 0, 0), caps=False)        # brass bezel, standing around the dial
    b.cyl((0, -.006, 0), R_ + .012, .052, 0, 48, rot=(math.pi / 2, 0, 0), caps=False)
    for i in range(24):                                                                          # knurled ring
        a = i * 6.283 / 24; b.sph(((R_ + .028) * math.cos(a), -.03, (R_ + .028) * math.sin(a)), (.008, .008, .008), 0, 6, 4)
    b.rod((0, .0, R_ + .03), (0, .0, R_ + .07), .012, 0, 8)
    b.cyl((0, .02, 0), R_ + .01, .04, 0, 48, rot=(math.pi / 2, 0, 0))
    b.cyl((0, -.003, 0), R_ - .005, .006, 1, 48, rot=(math.pi / 2, 0, 0))
    a0, a1 = math.radians(225), math.radians(-45)
    ang = lambda v: a0 + (a1 - a0) * (v - lo) / (hi - lo)
    for v in range(lo, hi + 1, 10):
        a = ang(v); major = v % 100 == 0; r0 = R_ * (.78 if major else .84)
        b.rod((r0 * math.cos(a), -.008, r0 * math.sin(a)), (R_ * .92 * math.cos(a), -.008, R_ * .92 * math.sin(a)), .0025 if major else .0012, 2, 4)
        if major:
            text_into(b, str(v), 2, (R_ * .66 * math.cos(a), -.009, R_ * .66 * math.sin(a)), .026, kind='block', extrude=.0005)
    text_into(b, 'mmHg', 2, (0, -.009, -.07), .022, kind='block', extrude=.0005)
    text_into(b, 'SEA LEVEL 760', 3, (0, -.009, .07), .016, kind='block', extrude=.0005)
    a = ang(reading)
    b.rod((-.03 * math.cos(a), -.014, -.03 * math.sin(a)), (R_ * .86 * math.cos(a), -.014, R_ * .86 * math.sin(a)), .005, 3, 6)
    b.cyl((0, -.016, 0), .012, .01, 0, 16, rot=(math.pi / 2, 0, 0))
    av = ang(760); b.rod((R_ * .7 * math.cos(av), -.012, R_ * .7 * math.sin(av)), (R_ * .9 * math.cos(av), -.012, R_ * .9 * math.sin(av)), .004, 0, 5)
    text_into(b, '253', 3, (0, -.012, -.125), .05, kind='block', extrude=.001)          # the reading, printed big in red under the hub
    return b.mesh()


def mercury_tubes():
    """fact frame: two glass barometer tubes of mercury on a wooden board, SEA LEVEL 760 vs SUMMIT 253 (scale 1 mm = 1 mm)"""
    wood = M.get('wood_grain', color=(150, 108, 70)); glass = M.glass(); hg = M.get('enamel', color=(225, 228, 236)); ink = M.get('matte', color=(30, 26, 24)); red = M.get('plastic', color=(214, 34, 30)); br = M.get('brass'); paper = M.get('paper')
    b = MB('tubes', [wood, glass, hg, ink, red, br, paper])
    b.box((0, .03, .47), (.7, .04, 1.14), 0)
    for i in range(0, 801, 50):
        z = .05 + i / 1000 * 1.0 * .95
        b.box((0, .008, z), (.5 if i % 100 == 0 else .3, .002, .003), 3)
    for x, val, lab in ((-.15, 760, 'SEA LEVEL'), (.15, 253, 'SUMMIT')):
        b.cyl((x, -.03, .5), .05, .98, 1, 20, caps=False)
        h = val / 800 * .9; b.cyl((x, -.03, .05 + h / 2), .042, h, 2, 16); b.sph((x, -.03, .05 + h), (.042, .042, .02), 2, 16, 6)
        b.box((x, -.004, .05 + h / 2), (.13, .004, h), 3)                         # dark backing strip: the silver column reads against it
        b.cyl((x, -.02, .03), .08, .06, 5, 24)
        b.box((x, -.006, .05 + h + .075), (.27, .006, .1), 6)
        text_into(b, str(val), 4 if val == 253 else 3, (x, -.012, .05 + h + .072), .085, kind='block', extrude=.002, max_w=.25)
        b.cyl((x, -.012, .05 + h + .015), .02, .03, 4 if val == 253 else 3, 3, rot=(math.pi / 2, 0, math.pi))
        b.box((x, -.006, -.06), (.3, .006, .07), 6)
        text_into(b, lab, 3, (x, -.012, -.062), .045, kind='block', extrude=.002, max_w=.28)
    text_into(b, 'mmHg', 3, (0, -.012, .97), .06, kind='block', extrude=.002)
    return b.mesh()


def stove_pot(water='calm', sausages=5, thermo=None, steam=True):
    """camping stove + big steel pot of water + sausages + optional glass thermometer showing thermo °C"""
    st = M.get('steel'); dk = M.get('matte', color=(36, 36, 40), rough=.4); bl = M.get('enamel', color=(40, 90, 180)); wa = M.get('water', color=(90, 130, 150)); sa = M.get('sausage'); fl = M.emissive_lamp((90, 140, 255), 6); gl = M.glass(); red = M.get('plastic', color=(220, 20, 20)); ink = M.get('matte', color=(30, 26, 24)); paper = M.get('paper'); br = M.get('brass')
    b = MB('pot', [st, dk, bl, wa, sa, fl, gl, red, ink, paper, br])
    # stove: blue gas canister + burner + 3 pot supports
    b.cyl((0, 0, .1), .11, .18, 2, 24); b.sph((0, 0, .19), (.11, .11, .04), 2, 24, 8); b.cyl((0, 0, .24), .03, .06, 0, 12)
    b.cyl((0, 0, .28), .09, .02, 1, 24)
    for i in range(14):
        a = i * 6.283 / 14; b.cyl((.06 * math.cos(a), .06 * math.sin(a), .31), .012, .04, 5, 6, r2=.002)
    for a in (0, 2.09, 4.19):
        b.rod((.08 * math.cos(a), .08 * math.sin(a), .28), (.16 * math.cos(a), .16 * math.sin(a), .34), .006, 0, 4)
    # pot with rolled rim, two handles, dents
    pz = .34; R_ = .24; H = .3
    b.cyl((0, 0, pz + H / 2), R_, H, 0, 40, caps=False); b.cyl((0, 0, pz + .005), R_, .01, 0, 40)
    torus(b, (0, 0, pz + H), R_, .008, 0, 48, 6)
    for sx in (-1, 1):
        b.rod((sx * R_, 0, pz + H - .05), (sx * (R_ + .07), 0, pz + H - .02), .008, 0, 5); b.rod((sx * (R_ + .07), -.04, pz + H - .02), (sx * (R_ + .07), .04, pz + H - .02), .01, 1, 6)
    wz = pz + H - .06
    b.cyl((0, 0, wz), R_ - .006, .01, 3, 40)
    rng = random.Random(4)
    if water == 'boil':
        for i in range(40):
            a = rng.uniform(0, 6.28); r = rng.uniform(0, R_ - .03); b.sph((r * math.cos(a), r * math.sin(a), wz + .006), (.012, .012, .008), 3, 8, 5)
    for k in range(sausages):
        a = k * 6.283 / max(1, sausages) + .3
        sausage_into(b, (.09 * math.cos(a), .09 * math.sin(a), wz - .01), .17, .02, 4, rot=(0, 0, a + 1.2))
    if thermo is not None:
        tx, ty = .12, -.06
        b.rod((tx, ty, wz - .1), (tx, ty, wz + .32), .01, 6, 10); b.sph((tx, ty, wz - .1), (.014, .014, .02), 7, 10, 6)
        h = .02 + .3 * thermo / 110; b.rod((tx, ty, wz - .1), (tx, ty, wz - .1 + h), .004, 7, 6)
        for c in range(0, 111, 10):
            z = wz - .1 + .02 + .3 * c / 110; b.box((tx - .012, ty - .01, z), (.012 if c % 50 == 0 else .007, .001, .002), 8)
        b.box((tx + .035, ty - .02, wz - .1 + h), (.05, .001, .002), 7)
        b.box((tx, ty, wz + .34), (.02, .02, .03), 10)
    return b.mesh(), dict(water_z=wz, rim_z=pz + H, R=R_)


def clipboard(lines):
    wood = M.get('wood_grain', color=(170, 130, 90)); paper = M.get('paper'); ink = M.get('matte', color=(30, 26, 24)); red = M.get('plastic', color=(214, 34, 30)); st = M.get('steel'); snow = M.get('snow')
    b = MB('clip', [wood, paper, ink, red, st, snow])
    b.box((0, 0, .006), (.32, .44, .012), 0); b.box((0, -.01, .014), (.28, .38, .002), 1)
    b.box((0, .19, .022), (.12, .04, .016), 4)
    for i, ln in enumerate(lines):
        txt = ln.replace('  X', '').strip(); y = .1 - i * .085
        text_into(b, txt, 2, (-.03, y, .016), .034, rot=(0, 0, 0), kind='marker', extrude=.0005)
        b.box((.1, y, .016), (.035, .035, .001), 2); b.box((.1, y, .017), (.045, .007, .001), 3, rz=.785); b.box((.1, y, .017), (.045, .007, .001), 3, rz=-.785)
    b.ico((.12, .2, .02), .05, 5, 2, sq=(1.6, 1, .3))
    return b.mesh()


def balloon_sad():
    red = M.get('plastic', color=(214, 34, 30)); st = M.get('matte', color=(240, 240, 240))
    b = MB('balloon', [red, st])
    t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=24, v_segments=14, radius=1)
    for v in t.verts:
        if v.co.z > .1:
            v.co.z = .1 + (v.co.z - .1) * .35
        v.co.x *= 1 + .1 * math.sin(v.co.y * 7)
    b.take(t, 0, Matrix.Translation((0, 0, .12)) @ Matrix.Diagonal((.2, .17, .16, 1)))
    b.cyl((.2, 0, .03), .015, .04, 0, 10, rot=(0, math.pi / 2, 0)); b.rod((.22, 0, .03), (.6, .1, .01), .002, 1, 4)
    return b.mesh()


def sack(label='BUNS'):
    bl = M.get('burlap', color=(196, 168, 120)); ink = M.get('matte', color=(110, 60, 30)); rope = M.get('rope'); bun = M.get('bun'); cr = M.get('matte', color=(244, 222, 170)); snow = M.get('snow')
    b = MB('sack', [bl, ink, rope, bun, cr, snow])
    t = bmesh.new(); bmesh.ops.create_uvsphere(t, u_segments=24, v_segments=14, radius=1)
    for v in t.verts:
        v.co.z *= .45 if v.co.z < 0 else .5; v.co.x *= 1.25; v.co += Vector((0, 0, .02 * math.sin(v.co.x * 9) * math.cos(v.co.y * 7)))
    b.take(t, 0, Matrix.Translation((0, 0, .18)) @ Matrix.Diagonal((.36, .3, .42, 1)))
    b.cyl((.46, 0, .2), .07, .16, 0, 14, r2=.12, rot=(0, math.pi / 2, 0)); torus(b, (.4, 0, .2), .075, .018, 2, 18, 5)
    text_into(b, label, 1, (0, 0, .4), .16, rot=(0, 0, math.pi), kind='sign', extrude=.002)
    for i in range(3):
        bun_into(b, (.62 + i * .14, .1 - i * .12, .04), .15, 3, 4, rz=i)
    b.ico((-.2, .15, .38), .1, 5, 2, sq=(1.5, 1, .3))
    return b.mesh()


def crater(rng):
    """blast crater in the snow: scorched rim of thrown-up snow, black core, burnt debris (wheels, umbrella ribs, buns)"""
    soot = M.get('matte', color=(26, 22, 24), rough=.95); ash = M.get('matte', color=(70, 60, 58)); snow = M.get('snow'); dirty = M.get('snow', color=(170, 160, 156)); ember = M.emissive_lamp((255, 120, 40), 3.0)
    st = M.get('steel', color=(80, 80, 86)); rub = M.get('rubber'); red = M.get('enamel', color=(120, 30, 26))
    b = MB('crater', [soot, ash, snow, dirty, ember, st, rub, red])
    t = bmesh.new(); n = 64; rings = 14; vv = []
    for k in range(rings + 1):
        r = 3.2 * k / rings; row = []
        for i in range(n):
            a = i * 6.283 / n; rr = r * (1 + .08 * math.sin(a * 5 + k))
            z = -1.1 * (1 - (r / 2.2) ** 2) if r < 2.2 else .45 * math.exp(-((r - 2.5) / .45) ** 2)
            row.append(t.verts.new((rr * math.cos(a), rr * math.sin(a), z + rng.uniform(-.04, .04))))
        vv.append(row)
    for k in range(rings):
        for i in range(n):
            f = t.faces.new((vv[k][i], vv[k][(i + 1) % n], vv[k + 1][(i + 1) % n], vv[k + 1][i])); r = 3.2 * k / rings
            f.material_index = 0 if r < 1.6 else (1 if r < 2.3 else 3)
    b.take(t, 0, Matrix.Identity(4))
    for i in range(30):
        a = rng.uniform(0, 6.28); d = rng.uniform(.3, 6); b.box((d * math.cos(a), d * math.sin(a), .05), (rng.uniform(.05, .3), rng.uniform(.03, .15), .03), rng.choice((5, 7, 1, 0)), rz=rng.uniform(0, 6.28), rx=rng.uniform(-.4, .4))
    for i in range(12):
        a = rng.uniform(0, 6.28); d = rng.uniform(0, 1.2); b.ico((d * math.cos(a), d * math.sin(a), -.95 + .1 * d), .05, 4, 1)
    torus(b, (3.6, -1.0, .2), .28, .05, 6, 30, 8)
    b.rod((-3, 2, .05), (-2.2, 2.6, .25), .02, 5)
    return b.mesh()


def explosion(rng, scale=1.0):
    """stylised toon fireball: yellow core inside, orange, red rim lobes outside; smoke only above and behind (never over the fire); debris"""
    core = M.emissive_lamp((255, 220, 90), 1.5); mid = M.emissive_lamp((255, 120, 15), 1.15); edge = M.emissive_lamp((230, 70, 15), .95)
    smoke = M.get('matte', color=(70, 62, 64), rough=1); deb = M.get('enamel', color=(198, 36, 34))
    b = MB('boom', [core, mid, edge, smoke, deb])
    for i in range(16):        # smoke cap, high and behind (+y is away from the camera side used in shot 37? no: put it above)
        v = Vector((rng.uniform(-1, 1), rng.uniform(-.3, 1), 0)).normalized() * rng.uniform(0, 2.5)
        b.ico(((v.x) * scale, (v.y - 1.0) * scale, (5.2 + rng.uniform(0, 2.2)) * scale), rng.uniform(1.0, 1.7) * scale, 3, 3)
    for lay, (mat, rmin, rmax, cnt) in enumerate(((2, 2.4, 3.0, 20), (1, 1.5, 2.4, 16), (0, .7, 1.5, 10))):
        for i in range(cnt):
            v = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-.2, 1))).normalized()
            cd = Vector((-.42, .91, 0))                      # direction to the shot-37 camera
            if lay == 0 and v.dot(cd) > .15:
                v = (v - cd * (v.dot(cd) + .35)).normalized()   # red rim only around and behind, never in front of the core
            d = rng.uniform(rmin * .6, rmin) * (.55 if lay == 2 else 1); c = v * d + Vector((0, 0, 2.6))
            if lay > 0:
                c += cd * rng.uniform(.4, 1.1) * lay          # inner lobes pushed toward the camera so the yellow core shows
            b.ico(tuple(c * scale), rng.uniform(.55, 1) * rmax * .5 * scale, mat, 3)
    for i in range(26):
        v = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(0, 1.3))).normalized() * rng.uniform(4, 9) * scale
        b.box(tuple(v + Vector((0, 0, 1))), (.3 * scale, .05 * scale, .2 * scale), 4, rx=rng.uniform(0, 3), rz=rng.uniform(0, 3))
    return b.mesh()


def smoke_trail(rng, pts, mat=None):
    mat = mat or M.get('matte', color=(205, 200, 204), rough=1)
    b = MB('smoke', [mat])
    for i, p in enumerate(pts):
        for k in range(3):
            b.ico((p[0] + rng.uniform(-.6, .6), p[1] + rng.uniform(-.6, .6), p[2] + rng.uniform(-.4, .4)), (.25 + .07 * i) * rng.uniform(.7, 1.2), 0, 3)
    return b.mesh()


def ice_shards(rng, n=60):
    ice = M.get('ice'); b = MB('shards', [ice])
    for i in range(n):
        v = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))).normalized() * rng.uniform(.05, .5)
        b.cyl(tuple(v), rng.uniform(.004, .015), rng.uniform(.02, .07), 0, 4, r2=.0005, rot=(rng.uniform(0, 3), rng.uniform(0, 3), 0))
    return b.mesh()


def propane_valve(hot=True):
    tank = M.get('enamel', color=(232, 232, 228)); brass = M.get('brass'); glow = M.emissive_lamp((255, 80, 20), 2.2) if hot else brass; frost = M.get('snow'); st = M.get('steel'); red = M.get('plastic', color=(200, 30, 30))
    b = MB('valve', [tank, brass, glow, frost, st, red])
    b.sph((0, 0, 0), (.3, .3, .2), 0, 40, 16); b.cyl((0, 0, .2), .05, .1, 1, 16); b.cyl((0, 0, .27), .07, .04, 2, 20)
    for i in range(8):
        a = i * .785; b.rod((0, 0, .29), (.08 * math.cos(a), .08 * math.sin(a), .29), .01, 2, 5)
    b.cyl((.09, 0, .22), .02, .1, 2, 10, rot=(0, math.pi / 2, 0)); b.cyl((0, -.08, .26), .035, .015, 4, 16, rot=(math.pi / 2, 0, 0))
    b.cyl((0, -.09, .26), .03, .002, 5, 16, rot=(math.pi / 2, 0, 0))
    for i in range(30):
        a = i * 6.283 / 30; b.ico((.29 * math.cos(a), .29 * math.sin(a), .06), .03, 3, 1, sq=(1, 1, .5))
    torus(b, (0, 0, .12), .26, .03, 0, 48, 8)
    return b.mesh()
