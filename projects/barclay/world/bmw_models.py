"""Real-scale 3D vehicles for 'How BMW started' (Blender 5). Forward = +Y, up = +Z, right = +X, wheels on z = 0.
  make_315(name)  - 1929 BMW 3/15 DA-2 tourer (ex-Dixi): flat upright radiator (no kidney grille yet - that came in 1933),
                    long louvred bonnet, separate flowing black mudguards, running boards, lamp bar with two chrome headlamps,
                    wire wheels, open tub with leather seats, folded hood, spare wheel on the tail. ~3.05 m long, 1.28 m wide.
  make_r32(name)  - 1923 BMW R32: flat-twin boxer engine with the cylinders sticking out sideways, double-loop frame,
                    flat black tank between the top tubes, trailing-link leaf-spring fork, sprung saddle, shaft drive. ~2.1 m long.
  make_plane(name) - a 1919 two-seat biplane in plain linen (built from blender_look.aircraft's period biplane, insignia painted out).
No badges or brand marks."""
import math, sys
sys.path.insert(0, '/home/user/everest_build/world')
import bpy, bmesh
from mathutils import Vector, Matrix
from blender_look import aircraft as A

_L = A._lin


def pmat(name, rgb, rough=.4, metal=0.0, coat=0.0, emit=0.0, alpha=1.0):
    m = bpy.data.materials.get('BM_' + name)
    if m:
        return m
    m = bpy.data.materials.new('BM_' + name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    col = (_L(rgb[0]), _L(rgb[1]), _L(rgb[2]), 1.0)
    b.inputs['Base Color'].default_value = col; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in (('Coat Weight', coat), ('Coat Roughness', .06), ('Emission Strength', emit), ('Alpha', alpha)):
        if k in b.inputs:
            b.inputs[k].default_value = v
    if emit and 'Emission Color' in b.inputs:
        b.inputs['Emission Color'].default_value = col
    if alpha < 1:
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    nt.links.new(b.outputs[0], out.inputs[0]); m.diffuse_color = col
    return m


def MATS():
    return dict(paint=pmat('paint', (26, 46, 92), .22, coat=1.0), black=pmat('blackgloss', (18, 18, 22), .2, coat=1.0), chrome=pmat('chrome', (235, 236, 240), .08, metal=1.0),
                alu=pmat('alu', (176, 180, 184), .3, metal=1.0), tyre=pmat('tyre', (30, 30, 32), .8), leather=pmat('leather', (120, 46, 34), .55, coat=.3),
                canvas=pmat('hood', (40, 38, 36), .85), glass=pmat('glass', (190, 215, 225), .03, alpha=.25), lens=pmat('lens', (255, 246, 214), .1, emit=1.5),
                red=pmat('taillamp', (200, 30, 20), .2, emit=.6), dark=pmat('honey', (30, 30, 34), .6), steel=pmat('steel', (90, 92, 98), .35, metal=1.0),
                white=pmat('pin', (240, 240, 236), .4), linen=pmat('linen', (226, 214, 180), .7))


def wire_wheel(P, c, r, w, M, axis=(1, 0, 0), spokes=16):
    """tyre + painted rim + chrome hub + crossed wire spokes"""
    A._wheel(P, c, r, w, M['tyre'], M['black'], axis=axis)
    c = Vector(c); a = Vector(axis).normalized(); _, u, v = A._basis(a)
    s = P.mark(); A._lathe(P.bm, c - a * w * .35, a, [(0, r * .18), (w * .7, r * .18), (w * .9, r * .1), (w * 1.0, 0)], seg=16); P.paint(s, M['chrome'])
    s = P.mark()
    for i in range(spokes):
        t = 2 * math.pi * i / spokes; side = 1 if i % 2 else -1
        p1 = c + a * (side * w * .3) + (u * math.cos(t) + v * math.sin(t)) * r * .16
        p2 = c + (u * math.cos(t + .25) + v * math.sin(t + .25)) * r * .68
        A._rod(P.bm, p1, p2, .004, seg=4)
    P.paint(s, M['chrome'])


def arc_guard(P, M, xc, yc, zc, R, th0, th1, wid=.17, crown=.035, n=14, tail=None, mat=None):
    """a mudguard: a U-section band swept around the wheel (angles in deg from +Y toward +Z), optional straight tail to a point"""
    path = [(yc + R * math.cos(math.radians(th0 + (th1 - th0) * i / n)), zc + R * math.sin(math.radians(th0 + (th1 - th0) * i / n))) for i in range(n + 1)]
    if tail:
        y0, z0 = path[-1]
        for k in range(1, 5):
            path.append((y0 + (tail[0] - y0) * k / 4, z0 + (tail[1] - z0) * k / 4))
    rings = []
    for i, (y, z) in enumerate(path):
        j0, j1 = max(0, i - 1), min(len(path) - 1, i + 1)
        ty, tz = path[j1][0] - path[j0][0], path[j1][1] - path[j0][1]; L = math.hypot(ty, tz) or 1
        ny, nz = -tz / L, ty / L                                                         # outward-ish normal in the YZ plane
        if (y - yc) * ny + (z - zc) * nz < 0:
            ny, nz = -ny, -nz
        ring = []
        for k in range(8):                                                              # top surface across, then back underneath
            u = -1 + 2 * k / 7; o = crown * (1 - u * u) + .006
            ring.append(Vector((xc + u * wid / 2, y + ny * o, z + nz * o)))
        for k in range(7, -1, -1):
            u = -1 + 2 * k / 7; o = crown * (1 - u * u) * .7 - .006
            ring.append(Vector((xc + u * wid / 2 * .96, y + ny * o, z + nz * o)))
        rings.append(ring)
    s = P.mark(); A._loft(P.bm, rings); P.paint(s, mat or M['black'])


def rr_ring(y, cx, hw, zb, zt, rt, rb, k=4):
    return [Vector(p) for p in A._rrect_xz(y, hw, zb, zt, rt, rb, k=k, cx=cx)]


def make_315(name='BMW315', outline=False):
    B = A._Builder(name, outline); M = MATS()
    # ---- wheels: 1.905 m wheelbase, ~1.04 m track, 0.33 m wheels
    W = A._Part()
    for y in (.95, -.955):
        for x in (-.52, .52):
            wire_wheel(W, (x, y, .33), .33, .1, M)
    wire_wheel(W, (0, -1.58, .62), .33, .1, M, axis=(0, 1, 0))                          # spare on the tail
    B.obj('wheels', W, smooth=40)
    # ---- body: radiator, bonnet, scuttle, tub, rounded tail
    Bd = A._Part()
    s = Bd.mark()
    rings = [rr_ring(1.02, 0, .2, .5, .98, .06, .02), rr_ring(.62, 0, .22, .5, 1.0, .08, .02), rr_ring(.3, 0, .27, .48, 1.02, .1, .03),
             rr_ring(.12, 0, .44, .45, 1.04, .1, .04), rr_ring(0, 0, .5, .44, 1.04, .08, .05), rr_ring(-.6, 0, .51, .44, 1.0, .07, .05),
             rr_ring(-1.15, 0, .5, .45, .98, .09, .06), rr_ring(-1.38, 0, .44, .5, .92, .16, .08), rr_ring(-1.5, 0, .32, .56, .82, .18, .1), rr_ring(-1.55, 0, .14, .6, .74, .1, .08)]
    A._loft(Bd.bm, rings); Bd.fix_normals(s)
    Bd.paint(s, M['paint'])
    Bd.paint_where(s, M['leather'], lambda p: p.z > .975 and -1.2 < p.y < .05 and abs(p.x) < .45)   # open cockpit reads as the interior
    s = Bd.mark()                                                                    # bonnet louvres
    for sx in (-1, 1):
        for k in range(7):
            A._box(Bd.bm, (sx * (.215 + .012 * (1 - k / 7)), .88 - k * .075, .76), (.012, .035, .16))
    for sx in (-1, 1):                                                               # bonnet hinge line + door shut lines + belt moulding
        A._box(Bd.bm, (sx * .505, -.55, .62), (.008, .02, .3)); A._box(Bd.bm, (sx * .505, -.05, .62), (.008, .02, .3))
    A._box(Bd.bm, (0, .62, 1.005), (.02, .78, .01))
    Bd.paint(s, M['black'])
    s = Bd.mark()
    for sx in (-1, 1):
        A._box(Bd.bm, (sx * .51, -.6, .86), (.012, 1.25, .025))
    Bd.paint(s, M['chrome'])
    B.obj('body', Bd, smooth=50)
    # ---- radiator shell, honeycomb, cap, lamp bar, headlamps, bumpers
    F = A._Part()
    s = F.mark(); A._loft(F.bm, [rr_ring(1.03, 0, .23, .47, 1.0, .07, .03), rr_ring(1.09, 0, .23, .47, 1.0, .07, .03)]); F.paint(s, M['chrome'])
    s = F.mark(); A._box(F.bm, (0, 1.095, .735), (.38, .012, .46)); F.paint(s, M['dark'])
    s = F.mark()
    for k in range(9):
        A._box(F.bm, (0, 1.1, .53 + k * .05), (.38, .006, .006))
    A._lathe(F.bm, (0, 1.04, 1.0), (0, 0, 1), [(0, .045), (.04, .045), (.05, .03), (.06, 0)], seg=14)
    A._rod(F.bm, (-.46, 1.12, .68), (.46, 1.12, .68), .014, seg=8)                  # lamp bar
    for sx in (-1, 1):
        A._lathe(F.bm, (sx * .3, 1.08, .86), (0, 1, 0), [(-.12, 0), (-.11, .05), (-.07, .09), (0, .105), (.015, .105), (.015, 0)], seg=20)
        A._rod(F.bm, (sx * .3, 1.06, .76), (sx * .3, 1.12, .68), .012)
        A._lathe(F.bm, (sx * .3, 1.0, .62), (0, 1, 0), [(-.05, 0), (-.04, .04), (0, .05), (.01, 0)], seg=12)   # side lamps on the guards
    for yb, sy in ((1.36, 1), (-1.74, -1)):                                           # bumper blades + irons
        for dz in (0, .07):
            A._rod(F.bm, (-.6, yb, .3 + dz), (.6, yb, .3 + dz), .016, seg=8)
        for sx in (-.42, .42):
            A._rod(F.bm, (sx, yb, .3), (sx, yb - sy * .3, .34), .014)
    A._rod(F.bm, (-.2, .1, 1.03), (-.25, -.2, 1.25), .016)                           # windscreen pillars + steering column
    F.paint(s, M['chrome'])
    s = F.mark()
    for sx in (-1, 1):
        A._lathe(F.bm, (sx * .3, 1.195, .86), (0, 1, 0), [(0, .1), (.004, 0)], seg=20)
    F.paint(s, M['lens'])
    s = F.mark(); A._lathe(F.bm, (-.2, -.24, 1.27), (0, .55, .83), [(-.012, .17), (.012, .17), (.012, .15), (-.012, .15)], seg=24); A._rod(F.bm, (-.2, -.24, 1.27), (-.2, -.17, 1.17), .02)
    F.paint(s, M['black'])
    s = F.mark()
    for sx in (-1, 1):
        A._rod(F.bm, (sx * .46, .1, 1.03), (sx * .46, .12, 1.42), .014, seg=8)
    A._rod(F.bm, (-.46, .12, 1.42), (.46, .12, 1.42), .014, seg=8); A._rod(F.bm, (-.46, .11, 1.06), (.46, .11, 1.06), .012, seg=8)
    F.paint(s, M['chrome'])
    s = F.mark(); A._box(F.bm, (0, .115, 1.24), (.9, .006, .34)); F.paint(s, M['glass'])
    s = F.mark(); A._lathe(F.bm, (.42, -1.66, .78), (0, 1, 0), [(-.04, 0), (-.03, .035), (0, .04), (.005, 0)], seg=12); F.paint(s, M['red'])
    B.obj('front', F, smooth=40)
    # ---- mudguards + running boards
    G_ = A._Part()
    for sx in (-1, 1):
        arc_guard(G_, M, sx * .52, .95, .33, .375, 15, 120, tail=(.48, .4))
        arc_guard(G_, M, sx * .52, -.955, .33, .375, 55, 175, wid=.18)
        s = G_.mark(); A._box(G_.bm, (sx * .56, -.2, .39), (.2, 1.38, .025)); G_.paint(s, M['black'])
        s = G_.mark()
        for k in range(5):
            A._box(G_.bm, (sx * .56, -.75 + k * .27, .405), (.18, .02, .008))
        G_.paint(s, M['tyre'])
    B.obj('guards', G_, smooth=40)
    # ---- interior: seats, folded hood, frame rails
    I_ = A._Part()
    s = I_.mark()
    for y, wd in ((-.3, .82), (-.95, .9)):
        A._box(I_.bm, (0, y, .95), (wd, .45, .14)); A._loft(I_.bm, [rr_ring(y - .22, 0, wd / 2, .95, 1.24, .08, .02), rr_ring(y - .3, 0, wd / 2, .95, 1.22, .08, .02)])
    I_.paint(s, M['leather'])
    s = I_.mark(); A._rod(I_.bm, (-.5, -1.32, 1.06), (.5, -1.32, 1.06), .11, seg=14)
    for sx in (-1, 1):
        A._lathe(I_.bm, (sx * .5, -1.32, 1.06), (1, 0, 0), [(0, .11), (sx * .02, 0)], seg=14)
    I_.paint(s, M['canvas'])
    s = I_.mark()
    for sx in (-1, 1):
        A._rod(I_.bm, (sx * .3, 1.0, .3), (sx * .3, -1.5, .3), .03, seg=6)
    I_.paint(s, M['black'])
    B.obj('interior', I_, smooth=40)
    return B.root


def make_r32(name='R32', outline=False):
    B = A._Builder(name, outline); M = MATS()
    W = A._Part()
    for y in (.69, -.69):
        wire_wheel(W, (0, y, .33), .33, .075, M, spokes=20)
    B.obj('wheels', W, smooth=40)
    F = A._Part(); s = F.mark()
    head, seat = Vector((0, .5, .86)), Vector((0, -.28, .74))
    for sx in (-1, 1):                                                                # double-loop frame
        x = sx * .05
        A._rod(F.bm, head + Vector((x, 0, -.02)), (x, -.3, .72), .016, seg=8)
        A._rod(F.bm, head + Vector((x, -.02, -.1)), (sx * .09, .28, .2), .016, seg=8)
        A._rod(F.bm, (sx * .09, .28, .2), (sx * .1, -.45, .22), .016, seg=8)
        A._rod(F.bm, (sx * .1, -.45, .22), (sx * .08, -.69, .33), .016, seg=8)
        A._rod(F.bm, (x, -.3, .72), (sx * .08, -.69, .33), .016, seg=8)
    A._lathe(F.bm, head + Vector((0, .02, -.12)), (0, .35, 1), [(0, .028), (.2, .028)], seg=10)   # steering head
    for sx in (-1, 1):                                                                # trailing-link leaf-spring fork
        A._rod(F.bm, (sx * .07, .55, .98), (sx * .07, .74, .42), .015, seg=8)
        A._rod(F.bm, (sx * .07, .74, .42), (sx * .055, .69, .33), .014, seg=8)
        A._rod(F.bm, (sx * .055, .58, .5), (sx * .055, .69, .33), .012, seg=6)
    A._box(F.bm, (0, .62, .72), (.05, .14, .03), Matrix.Rotation(-.3, 4, 'X'))
    A._rod(F.bm, (-.34, .5, .98), (.34, .5, .98), .012, seg=8); A._rod(F.bm, (-.34, .5, .98), (-.36, .42, .99), .012); A._rod(F.bm, (.34, .5, .98), (.36, .42, .99), .012)
    F.paint(s, M['black'])
    s = F.mark()
    for sx in (-1, 1):
        A._rod(F.bm, (sx * .34, .45, .99), (sx * .43, .4, 1.0), .02, seg=8)
    F.paint(s, M['tyre'])
    s = F.mark()                                                                      # flat tank between the top tubes (black, white pinstripe)
    A._loft(F.bm, [rr_ring(.46, 0, .075, .7, .86, .04, .03), rr_ring(.3, 0, .085, .69, .86, .05, .03), rr_ring(-.08, 0, .085, .68, .82, .05, .03), rr_ring(-.18, 0, .06, .68, .78, .04, .03)])
    F.paint(s, M['black'])
    s = F.mark()
    for sx in (-1, 1):
        A._box(F.bm, (sx * .087, .14, .775), (.004, .5, .006)); A._box(F.bm, (sx * .087, .14, .715), (.004, .5, .006))
    F.paint(s, M['white'])
    s = F.mark()                                                                      # boxer twin: crankcase + two finned cylinders sticking OUT sideways
    A._lathe(F.bm, (0, .26, .35), (0, -1, 0), [(0, 0), (0, .1), (.05, .14), (.3, .14), (.35, .1), (.36, 0)], seg=18)
    for sx in (-1, 1):
        prof = [(0, .055)]
        for k in range(8):
            prof += [(.03 + k * .021, .055), (.03 + k * .021, .075), (.04 + k * .021, .075), (.04 + k * .021, .055)]
        prof += [(.2, .055), (.2, 0)]
        A._lathe(F.bm, (sx * .12, .2, .37), (sx, 0, 0), prof, seg=16)
    F.paint(s, M['alu'])
    s = F.mark()
    for sx in (-1, 1):
        A._lathe(F.bm, (sx * .32, .2, .37), (sx, 0, 0), [(0, .08), (.035, .08), (.05, .05), (.055, 0)], seg=16)   # heads
    A._box(F.bm, (0, -.05, .33), (.16, .16, .16))                                      # gearbox
    A._rod(F.bm, (.1, -.12, .3), (.1, -.69, .33), .03, seg=10)                         # shaft drive tube (right side)
    A._lathe(F.bm, (.1, -.69, .33), (1, 0, 0), [(-.02, .07), (.04, .07), (.04, 0)], seg=14)
    F.paint(s, M['black'])
    s = F.mark()
    for sx in (-1, 1):                                                                # exhausts: forward, down, back to the rear
        A._rod(F.bm, (sx * .3, .27, .38), (sx * .2, .42, .2), .018, seg=8)
        A._rod(F.bm, (sx * .2, .42, .2), (sx * .16, .2, .14), .018, seg=8)
        A._rod(F.bm, (sx * .16, .2, .14), (sx * .2, -.85, .24), .02, seg=8)
        A._lathe(F.bm, (sx * .2, -.55, .22), (0, -1, .07), [(0, .03), (.05, .045), (.3, .045), (.33, .02)], seg=12)
    A._lathe(F.bm, (0, .66, .9), (0, 1, 0), [(-.1, 0), (-.08, .07), (0, .09), (.02, .09), (.02, 0)], seg=18)   # headlamp
    F.paint(s, M['chrome'])
    s = F.mark(); A._lathe(F.bm, (0, .685, .9), (0, 1, 0), [(0, .085), (.004, 0)], seg=18); F.paint(s, M['lens'])
    s = F.mark()                                                                      # sprung saddle
    A._loft(F.bm, [rr_ring(-.12, 0, .04, .78, .82, .02, .02), rr_ring(-.22, 0, .12, .77, .84, .04, .02), rr_ring(-.38, 0, .13, .77, .84, .05, .03), rr_ring(-.42, 0, .1, .78, .83, .04, .02)])
    F.paint(s, M['leather'])
    s = F.mark()
    for sx in (-1, 1):
        A._lathe(F.bm, (sx * .08, -.36, .64), (0, 0, 1), [(0, .02), (.13, .02)], seg=8)
    F.paint(s, M['chrome'])
    s = F.mark()
    arc_guard(F, M, 0, .69, .33, .37, 10, 130, wid=.1, crown=.02)
    arc_guard(F, M, 0, -.69, .33, .37, 50, 180, wid=.11, crown=.02)
    A._box(F.bm, (0, -.55, .62), (.22, .26, .1))                                       # tool box on the rear carrier
    B.obj('frame', F, smooth=40)
    return B.root


def make_plane(name='Bip'):
    root = A.make_po2(name, outline=False)
    lin = (226, 214, 180)
    for m in bpy.data.materials:
        if m.name.startswith('NW_') and any(k in m.name for k in ('po2_olive', 'po2_under', 'po2_tape', 'po2_seam', 'po2_patch', 'star_red', 'mud')):
            nt = m.node_tree
            for n in nt.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    c = lin if 'under' not in m.name else (210, 200, 170)
                    n.inputs['Base Color'].default_value = (_L(c[0]), _L(c[1]), _L(c[2]), 1)
    return root


def place(root, loc, rz=0.0, s=1.0):
    root.location = Vector(loc); root.rotation_euler = (0, 0, rz); root.scale = (s, s, s)
    return root
