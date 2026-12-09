import sys, os, json, math, time, random
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import bpy, world2
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

TL = json.load(open(os.path.join(D, 'timeline.json')))
W = world2.build()
SC = bpy.context.scene
def clamp(x, a=0, b=1): return min(b, max(a, x))
def sstep(a, b, x):
    t = clamp((x-a)/(b-a)) if b != a else (1 if x >= b else 0); return t*t*(3-2*t)
def lerp(a, b, t): return a+(b-a)*t
def L3(a, b, u): return tuple(lerp(a[i], b[i], u) for i in range(3))
SCN = {s['id']: s for s in TL['scenes']}
def S_(sid):
    s = SCN[sid]
    return (lambda cid, i: s['clips'][cid][2][i]), (lambda cid: s['clips'][cid][0]+s['clips'][cid][1]), s['dur']
FX = {}

# ---------- generic helpers ----------
def setvis(o, s):
    o.scale = (s, s, s); hide = s < .01; o.hide_render = hide
    for c in o.children_recursive: c.hide_render = hide
def show(o, v=True):
    o.hide_render = not v
    for c in o.children_recursive:
        if c.type != 'LIGHT' or True: c.hide_render = not v
def place(a, x, y, rz=0, z=0):
    a.root.location = (x, y, z); a.root.rotation_euler = (0, 0, rz); show(a.root)
def face_to(x, y, tx, ty): return math.atan2(tx-x, -(ty-y))
def walk(a, t, amt=1, sp=9):
    s = math.sin(t*sp)*amt; a.legL.rotation_euler.x = s*.7; a.legR.rotation_euler.x = -s*.7; a.armL.rotation_euler.x = -s*.6; a.armR.rotation_euler.x = s*.6
    a.root.location.z += abs(math.cos(t*sp))*.06*amt
def run(a, t): walk(a, t, 1.5, 15); a.torso.rotation_euler.x = .18
def breathe(a, t): b = math.sin(t*2.2)*.015; a.torso.location.z += b; a.head.location.z += b
def scared(a, t):
    a.armL.rotation_euler.x = a.armR.rotation_euler.x = -.4; a.armL.rotation_euler.y = .5; a.armR.rotation_euler.y = -.5; a.root.location.x += math.sin(t*40)*.015
def path(pts, u):  # u in [0,1] -> pos, heading
    seg = [(Vector(pts[i]), Vector(pts[i+1])) for i in range(len(pts)-1)]; Ls = [(b-a).length for a, b in seg]; T = sum(Ls); d = clamp(u)*T
    for (a, b), l in zip(seg, Ls):
        if d <= l or l == Ls[-1] and (a, b) == seg[-1]:
            p = a+(b-a)*(d/l if l else 0); dv = b-a; return p, math.atan2(dv.x, -dv.y)
        d -= l
    a, b = seg[-1]; return b, math.atan2((b-a).x, -(b-a).y)
def orient(o, fwd, up):
    f = Vector(fwd).normalized(); z = Vector(up).normalized(); y = -f; x = y.cross(z).normalized(); z = x.cross(y)
    o.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
def jumpz(t, t0, t1, z0, z1, h=1.2):
    u = clamp((t-t0)/(t1-t0)); return lerp(z0, z1, u)+h*4*u*(1-u)

# ---------- camera ----------
def cam(lt, shots):
    s = shots[0]
    for x in shots:
        if lt >= x[0]: s = x
    t0, t1, p0, p1, l0, l1 = s; u = sstep(t0, t1, lt)
    p = Vector(L3(p0, p1, u)); l = Vector(L3(l0, l1, u)); c = W['cam']; c.location = p
    c.rotation_euler = (l-p).to_track_quat('-Z', 'Y').to_euler()
def lens(mm): W['cam'].data.lens = mm*.78 if mm >= 40 else mm
def look(p, l, mm=None):
    if mm: lens(mm)
    c = W['cam']; c.location = Vector(p); c.rotation_euler = (Vector(l)-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
def fshot(lt, t0, t1, a, d=2.8, side=.35, dz=.1, mm=45, push=.12, hz=.25, root=None):
    bpy.context.view_layer.update()
    h = a.head.matrix_world.translation.copy()+Vector((0, 0, hz*a.root.scale.z))
    M = a.root.matrix_world.to_3x3(); f = M @ Vector((0, -1, 0)); f.z = 0; f.normalize(); r = Vector((-f.y, f.x, 0))
    p0 = h+(f+r*side)*d+Vector((0, 0, dz)); p1 = h+(f+r*side)*d*(1-push)+Vector((0, 0, dz))
    lens(mm); cam(lt, [[t0, t1, tuple(p0), tuple(p1), tuple(h), tuple(h)]])
def follow(a, back=5, side=2, up=2, mm=30, ahead=0, lz=1.4):
    bpy.context.view_layer.update(); p = a.root.location.copy(); M = a.root.matrix_world.to_3x3(); f = M @ Vector((0, -1, 0)); f.z = 0; f.normalize(); r = Vector((-f.y, f.x, 0))
    look(p-f*back+r*side+Vector((0, 0, up)), p+f*ahead+Vector((0, 0, lz)), mm)
def lead(a, d=5, side=1.2, up=1.2, mm=30, lz=1.6):
    bpy.context.view_layer.update(); p = a.root.location.copy(); M = a.root.matrix_world.to_3x3(); f = M @ Vector((0, -1, 0)); f.z = 0; f.normalize(); r = Vector((-f.y, f.x, 0))
    look(p+f*d+r*side+Vector((0, 0, up)), p+Vector((0, 0, lz)), mm)
def shake(amt, t):
    if amt <= 0: return
    c = W['cam']; c.rotation_euler.x += math.sin(t*53)*.012*amt+math.sin(t*31)*.008*amt; c.rotation_euler.z += math.sin(t*47+1)*.012*amt
    c.location.z += math.sin(t*61)*.03*amt; FX['shake'] = max(FX.get('shake', 0), amt)

# ---------- pixels ----------
PXI = [0]
def burst(t, t0, c, n=24, spd=6, life=1.6, up=4, size=1.0):
    if t < t0 or t > t0+life: PXI[0] += n; return
    u = t-t0; rr = random.Random(int(t0*100))
    for k in range(n):
        if PXI[0] >= len(W['px']): return
        o = W['px'][PXI[0]]; PXI[0] += 1
        v = Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(.2, 1))).normalized()*spd*rr.uniform(.4, 1)+Vector((0, 0, up))
        p = Vector(c)+Vector((rr.uniform(-.4, .4), rr.uniform(-.4, .4), rr.uniform(0, 1.6)))*size+v*u+Vector((0, 0, -9.8*u*u*.5))
        o.location = p; o.rotation_euler = (u*rr.uniform(3, 9), u*rr.uniform(3, 9), 0); s = (1-u/life)*size; o.scale = (s, s, s); o.hide_render = False

# ---------- world state ----------
NIGHT = {'bg': (.02, .032, .085), 'sun': (.55, .66, 1.0), 'se': 1.6, 'ang': (math.radians(55), math.radians(-25), math.radians(200))}
DAY = {'bg': (.42, .66, 1.0), 'sun': (1, .96, .88), 'se': 3.5, 'ang': (math.radians(50), math.radians(10), math.radians(35))}
DUSK = {'bg': (.75, .38, .3), 'sun': (1, .55, .3), 'se': 2.0, 'ang': (math.radians(78), math.radians(10), math.radians(250))}
def mixsky(a, b, k):
    return {kk: (L3(a[kk], b[kk], k) if isinstance(a[kk], tuple) else lerp(a[kk], b[kk], k)) for kk in a}
def sky(S, lamps=None):
    W['bg'].inputs[0].default_value = (*S['bg'], 1); W['sun'].color = S['sun']; W['sun'].energy = S['se']
    so = bpy.data.objects['sun']; so.rotation_euler = S['ang']
    n = clamp(1-(S['se']-1.6)/1.9)  # nightness
    setvis(W['moon'], 1 if n > .5 else 0); setvis(W['stars'], 1 if n > .6 else 0)
    for c in W['clouds']: setvis(c, 1 if n < .4 else 0)
    setvis(W['sundisc'], 0)
    on = n > .55 if lamps is None else lamps
    for L, ld in W['lamps']: ld.energy = 120 if on else 0
    W['lampmat'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 12 if on else .2
def reset_world():
    for d in W['tiles']:
        o = d['o']; o.location.z = -.2; o.rotation_euler = (0, 0, 0); o.scale = (1, 1, 1); o.hide_render = False
        for c in o.children: c.hide_render = False
    for h in W['houses']+W['trees']+[W['tower'], W['sign']]: setvis(h, 1)
    for o in W['walls']: setvis(o, 0)
    for T, ld in W['torches']: setvis(T, 0); ld.energy = 0
    for o in W['px']: o.location = (0, 0, -50); o.hide_render = True
    PXI[0] = 0
    for o in W['laser']: setvis(o, 0)
    for o in W['all_mon']: show(o, False); o.location = (0, 0, -200)
    for a in (W['lag'], W['copy']): a.reset()
    W['P'].reset(); show(W['P'].root, False); W['P'].root.scale = (1, 1, 1); W['P'].root.location = (0, 0, -200)
    for e, s_ in W['worm']: e.location = (0, 0, -60)
    W['admin'].scale = (1, 1, 1); W['admin'].rotation_euler = (0, 0, 0)
    W['spider'].rotation_euler = (0, 0, 0); W['tall'].rotation_euler = (0, 0, 0); W['tall'].scale = (1, 1, 1)
def tiles_near(c, r):
    return [d for d in W['tiles'] if math.hypot(d['x']-c[0], d['y']-c[1]) < r]
def tile_burst(t, t0, c, r=2.6, h=5):
    if t < t0: return
    u = t-t0
    for d in tiles_near(c, r):
        o = d['o']; rr = random.Random(d['x']*31+d['y']); vz = h*rr.uniform(.6, 1.2); vx = (d['x']-c[0])*rr.uniform(1, 2); vy = (d['y']-c[1])*rr.uniform(1, 2)
        z = -.2+vz*u-9.8*u*u*.5
        if z < -8: o.hide_render = True; [setattr(ch, 'hide_render', True) for ch in o.children]; continue
        o.location = (d['x']+vx*u, d['y']+vy*u, z); o.rotation_euler = (u*rr.uniform(2, 5), u*rr.uniform(2, 5), 0)

# ---------- monsters ----------
def spider_pose(t, sp=1.0, walkamt=1.0):
    for h, u, kn, side, i in W['sp_legs']:
        ph = t*sp*10+i*1.6+(0 if side > 0 else math.pi)
        u.rotation_euler = (0, -side*(.7+.25*math.sin(ph)*walkamt), .25*math.cos(ph)*walkamt*side)
    W['sp_body'].location.z = 1.3+.08*math.sin(t*sp*20)*walkamt
def spider_rear(t):
    W['sp_body'].rotation_euler = (-.45, 0, 0)
    for h, u, kn, side, i in W['sp_legs']:
        if i == 0: u.rotation_euler = (0, -side*(-.4+.3*math.sin(t*12)), 0)
def worm_at(u, A, B, H):
    if u < 0 or u > 1: return None
    p = Vector((*A, 0)).lerp(Vector((*B, 0)), u); p.z = H*math.sin(math.pi*u)-1.0
    return p
def worm(t, t0, dur, A, B, H=8):
    show(W['worm_root']); W['worm_root'].location = (0, 0, 0); sp = .055
    for i, (e, s) in enumerate(W['worm']):
        u = (t-t0)/dur-i*sp
        p = worm_at(u, A, B, H)
        if p is None: e.location = (0, 0, -40); continue
        p2 = worm_at(u+.01, A, B, H) or (p+Vector((0, 0, -.1)))
        e.location = p; orient_z(e, p2-p)
def orient_z(o, d):
    o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
def tall_walk(t, amt=1):
    s = math.sin(t*2.2)*amt
    W['tl_legs'][0].rotation_euler.x = s*.35; W['tl_legs'][1].rotation_euler.x = -s*.35
    W['tl_arms'][0].rotation_euler.x = -s*.3; W['tl_arms'][1].rotation_euler.x = s*.3; W['tall'].location.z = abs(math.cos(t*2.2))*.25*amt
def admin_cables(t):
    for k, ch in enumerate(W['cables']):
        for j, e in enumerate(ch): e.rotation_euler = (math.sin(t*2+k+j*.5)*.25, math.sin(t*1.6+k*2+j*.4)*.2, 0)
def laser(k, t, src, dst):
    L = W['laser'][k]; setvis(L, 1); L.location = src; d = Vector(dst)-Vector(src); orient_z(L, d); L.scale = (1+.2*math.sin(t*60), 1+.2*math.sin(t*60), d.length)
def lag_glitch(lt, ts):  # returns glitch amount near teleport times
    return max([clamp(1-abs(lt-x)/.12) for x in ts] + [0])

P = W['P']; LAG = W['lag']; CP = W['copy']
# ---------- scenes ----------
def asrc():
    A = W['admin']; bpy.context.view_layer.update(); M = A.matrix_world.to_3x3(); return A.location+M @ Vector((0, -1.0, 0))
def admin_over(t, pos, face=None):
    A = W['admin']; show(A); A.location = (pos[0], pos[1], pos[2]+math.sin(t*1.3)*.4); admin_cables(t)
    if face: A.rotation_euler = (0, 0, face_to(pos[0], pos[1], face[0], face[1]))
def admin_cam(dist=9, up=-1.5, side=0):
    bpy.context.view_layer.update(); A = W['admin']; M = A.matrix_world.to_3x3(); f = M @ Vector((0, -1, 0)); r = M @ Vector((1, 0, 0))
    return A.location+f*dist+r*side+Vector((0, 0, up)), A.location.copy()
ADM = (-6, 3, 15)
OB = [(19+math.cos(i*.7)*3.2-2, -17+math.sin(i*.7)*3.2-3, 1+i*.9+.2) for i in range(9)]
def gang(t, cx=0, cy=0):
    sp = W['spider']; show(sp); sp.location = (cx-6, cy-2, 0); sp.rotation_euler = (0, 0, face_to(cx-6, cy-2, cx, cy)); spider_pose(t, .6, .4)
    show(W['tall']); W['tall'].location = (cx+2, cy+9, 0); W['tall'].rotation_euler = (0, 0, face_to(cx+2, cy+9, cx, cy)); tall_walk(t, .2)
    place(LAG, cx+5, cy-5, face_to(cx+5, cy-5, cx, cy)); LAG.root.scale = (1.25,)*3
    place(CP, cx+6, cy+3, face_to(cx+6, cy+3, cx, cy))
def T0(sid): return SCN[sid]['start']
def sc_s0(lt, t):
    s, e, T = S_('s0'); sky(NIGHT)
    admin_over(t, ADM, (0, -14)); gang(t, -1, 2)
    if lt < s('01', 1):
        y = lerp(-3, -12, lt/s('01', 1)); place(P, .3, y, 0); run(P, t); P.setface('scared')
        laser(0, t, asrc(), (math.sin(t*3)*2, y+3.5, 0)); burst(t, .6, (.5, -2, 0), 16, 5); tile_burst(t, .7, (.5, -4), 1.6)
        lead(P, 5.5, .8, .9, 28, 1.8); shake(.6, t); FX['g'] = .3 if lt < .25 else 0
    elif lt < s('01', 2):
        u = (lt-s('01', 1))/(s('01', 2)-s('01', 1)); place(P, lerp(.3, 1.5, u), lerp(-12, -14.5, u), -.4); run(P, t); P.setface('scared')
        laser(0, t, asrc(), (1+u*2, -12+u*2, 0)); laser(1, t, asrc(), (-4, -6+u*2, 0)); tile_burst(t, T0('s0')+s('01', 1)+.3, (-4, -5), 2)
        look((16, -26, 9), (-2, -4, 6), 24); shake(.3, t)
    elif lt < 5.7:
        u = lt-s('01', 2); place(P, 1.5+u*.6, -14.5-u*1.8, -.3); run(P, t); P.setface('scared'); lead(P, 2.6, .5, .5, 40, 2.1); shake(.5, t)
    else:
        p, l = admin_cam(7, -6, -3); look(p, l, 22); FX['g'] = .5*clamp(1-(lt-5.7)/.4); shake(.25, t)
def sc_s1(lt, t):
    s, e, T = S_('s1')
    k = sstep(s('02', 3), s('02', 3)+2.2, lt); S = mixsky(DAY, DUSK, sstep(0, .5, k)) if k < .5 else mixsky(DUSK, NIGHT, sstep(.5, 1, k)); sky(S)
    sp = sstep(.3, 1.1, lt); px, py = .8, -7.4
    place(P, px, py, face_to(px, py, 3.6, -8.6) if lt > s('02', 1) else math.radians(200)); breathe(P, lt); P.setface('calm' if k < .5 else 'worry'); P.root.location.z = (1-sp)*6
    burst(t, T0('s1')+1.05, (px, py, 0), 20, 4, 1.2, 2, .6)
    if lt < s('02', 1): look((6, -17, 3), (px, py, 2.0), 30)
    elif lt < s('02', 3): cam(lt, [[s('02', 1), s('02', 3), (2.6, -10.8, 2.6), (2.8, -10.6, 2.6), (3.6, -8.6, 2.5), (3.6, -8.6, 2.6)]]); lens(32)
    else:
        if lt > s('02', 3)+1.2: P.head.rotation_euler.z = math.sin(lt*2)*.5
        cam(lt, [[s('02', 3), T, (-16, -22, 14), (-14, -24, 11), (0, 0, 4), (px, py, 2)]]); lens(30)
def sc_s2(lt, t):
    s, e, T = S_('s2'); sky(NIGHT)
    tele = [s('03', 1)+.2, s('03', 2), s('03', 2)+.6, s('03', 2)+1.1, s('03', 2)+1.5]
    lpos = [(0, -24), (0, -24), (0, -21), (.4, -19), (-.3, -17), (0, -15.5)]
    ph = sum(1 for x in tele if lt >= x)
    run0 = e('03'); end0 = s('04', 1)+2.0
    ppath = [(0, -11.5), (-2.5, -15.6), (-12, -15.6), (-12, -15.0)]
    if lt < run0:
        y = lerp(-8, -11.5, sstep(0, s('03', 2), lt)); place(P, 0, y, 0); P.setface('calm' if lt < s('03', 1)+.3 else 'worry')
        if lt < s('03', 2): walk(P, lt, .6, 6)
        else: scared(P, lt)
        if ph > 0: place(LAG, *lpos[ph], math.pi); LAG.root.scale = (1.25,)*3
    else:
        u = clamp((lt-run0-.3)/3.6); pp, hd = path(ppath, u); place(P, pp.x, pp.y, hd if u < 1 else math.pi); P.setface('scared')
        if u < 1: run(P, lt)
        if lt > s('04', 1)+.8: show(P.root, False); P.root.location.z = -200
        q = math.floor((lt-run0)/.6)*.6; uu = clamp((q-.3)/3.9); lp_, lh = path([(0, -15.5)]+ppath[1:-1]+[(-12, -16.4)], uu)
        rz = lh if uu < .99 else (face_to(lp_.x, lp_.y, -12, -14.6) if lt < end0+.3 else 0)
        place(LAG, lp_.x, lp_.y, rz); LAG.root.scale = (1.25,)*3
        tele += [run0+i*.6 for i in range(1, 12)]+[end0+.3]
    FX['g'] = lag_glitch(lt, tele)*.8
    if lt < s('03', 0): look((18, -34, 9), (0, -10, 5), 28)
    elif lt < s('03', 2): look((1.1, -5.2, 2.4), (0, -24, 1.6), 32)
    elif lt < run0: lp_ = lpos[max(1, ph)]; look((.6, -11.1, 2.1), (lp_[0], lp_[1], 2.1), 70)
    elif lt < run0+1.0: lead(P, 4, 1.0, .8, 28); shake(.3, t)
    elif lt < s('04', 1): bpy.context.view_layer.update(); pl = P.root.location; look((pl.x+5.5, -15.4, 1.9), (pl.x, pl.y, 1.5), 30); shake(.25, t)
    elif lt < end0: look((-12, -23, 2.4), (-12, -15, 1.8), 32)
    else: fshot(lt, end0, T, LAG, d=2.4, side=.0, mm=40, push=.3); FX['g'] = max(FX['g'], .6 if (lt*7) % 1 < .12 else 0)
def obby_climb(lt, start, t0, dt, n):
    pts = [start]+[OB[i] for i in range(n)]
    k = int(clamp((lt-t0)/dt, 0, n))
    if lt < t0: return Vector(start), 0
    if k >= n: return Vector(OB[n-1]), n
    u = (lt-t0-k*dt)/dt; a = pts[k]; b = pts[k+1]
    return Vector((lerp(a[0], b[0], u), lerp(a[1], b[1], u), jumpz(u, 0, 1, a[2], b[2], 1.1))), k+u
RUNP3 = [(4, -2.8), (15, -2.8), (22.6, -12), (22.6, -20)]
def sc_s3(lt, t):
    s, e, T = S_('s3'); sky(NIGHT); sp = W['spider']; show(sp)
    drop = s('05', 2); rs = drop+.2; rd = 3.9; jt = rs+rd; NB = 3
    spath = [(3.2, -.3)]+RUNP3[1:]
    if lt < rs:
        place(P, 4, -2.8, face_to(4, -2.8, 1.5, 0)); P.setface('worry' if lt < s('05', 1)+1 else 'scared'); P.head.rotation_euler.x = -.5 if lt > s('05', 1) else -.2
        if lt > s('05', 1): scared(P, lt)
        z = lerp(10, 3.2, sstep(s('05', 1)-.5, drop, lt))
        sp.location = (1.65, -.3, z); orient(sp, (0, 0, -1), (1, 0, 0)); spider_pose(lt, .8, 1)
        if lt > drop-.2:
            u = clamp((lt-drop+.2)/.45); sp.location = (lerp(1.65, 3.2, u), -.3, jumpz(u, 0, 1, 3.2, 0, 1.5)); orient(sp, (lerp(0, 1, u), 0, lerp(-1, 0, u)), (lerp(1, 0, u), 0, lerp(0, 1, u)))
    else:
        su = clamp((lt-rs-.5)/rd)
        if lt < jt:
            u = (lt-rs)/rd; pp, hd = path(RUNP3, u); place(P, pp.x, pp.y, hd); run(P, lt); P.setface('scared')
        else:
            q, k = obby_climb(lt, (22.6, -20, 0), jt, .55, NB); place(P, q.x, q.y, face_to(q.x, q.y, 17, -20) if k < NB else face_to(q.x, q.y, 22.6, -16), q.z); P.setface('scared' if k < NB else 'det')
            if k < NB: P.armL.rotation_euler.y = 1.2; P.armR.rotation_euler.y = -1.2; P.legL.rotation_euler.x = -.6
            else: P.head.rotation_euler.x = .45
        sq, sh_ = path(spath, min(1, su)*.93); sp.location = (sq.x, sq.y, 0); sp.rotation_euler = (0, 0, sh_)
        if su >= 1: sp.rotation_euler = (0, 0, face_to(sq.x, sq.y, OB[NB-1][0], OB[NB-1][1])); spider_rear(lt); spider_pose(lt, .5, .3)
        else: spider_pose(lt, 2.2, 1)
    if lt < s('05', 1): look((10, -9, 3), (1.5, 0, 6), 30)
    elif lt < drop-.4: look((5.6, -5.2, 1.6), (1.6, -.3, 6.5), 28); P.setface('scared')
    elif lt < rs: look((5.5, -7.5, 1.8), (2.6, -1.0, 2.2), 26); shake(.4, t)
    elif lt < rs+1.6: lead(P, 6, 1.5, 1.0, 26, 1.4); shake(.5, t)
    elif lt < jt: bpy.context.view_layer.update(); pl = P.root.location; look((pl.x+4, pl.y+5, 2.6), (pl.x, pl.y-2, 1.2), 28); shake(.4, t)
    elif lt < jt+1.2: look((27, -26, 5), (21, -19, 2.5), 28)
    else: o = OB[NB-1]; dv = Vector((sp.location.x-o[0], sp.location.y-o[1], 0)).normalized(); look((o[0]-dv.x*1.2, o[1]-dv.y*1.2, o[2]+3.2), (sp.location.x, sp.location.y, 1), 30)
def sc_s4(lt, t):
    s, e, T = S_('s4'); k = sstep(s('06', 3), T, lt); sky(mixsky(DAY, DUSK, k*.8))
    bx, by = W['B']; place(P, bx, by-.2, math.radians(160)); P.setface('happy' if lt < s('06', 3) else 'det'); breathe(P, lt)
    if lt < s('06', 2): P.armR.rotation_euler.x = -1.2+math.sin(lt*10)*.6
    for i, o in enumerate(W['walls']):
        t0 = s('06', 0)+.2+i*.17; u = sstep(t0, t0+.25, lt); setvis(o, u*(1+.25*math.sin(u*math.pi)))
        burst(t, T0('s4')+t0, (o.location.x, o.location.y, 0), 3, 2, .6, 2, .5)
    for i, (Tt, ld) in enumerate(W['torches']):
        t0 = s('06', 1)+.6+i*.35; u = sstep(t0, t0+.25, lt); setvis(Tt, u); ld.energy = 60*u*(.6+.4*k)
    if lt < s('06', 1): cam(lt, [[0, s('06', 1), (bx+7, by-8, 5), (bx+6, by-7, 4), (bx, by, 1), (bx, by, 1)]]); lens(28)
    elif lt < s('06', 3): a = lerp(-.7, .7, (lt-s('06', 1))/2.3); look((bx+math.cos(a)*7, by+math.sin(a)*7, 3.5), (bx, by, 1), 28)
    else: fshot(lt, s('06', 3), T, P, d=3.2, side=.5, dz=.1, mm=40)
def sc_s5(lt, t):
    s, e, T = S_('s5'); sky(NIGHT); bx, by = W['B']
    er = s('07', 2)+.9; A = (bx+.6, by+.8); B = (bx-4, by+8); C0 = (bx+8.5, by-2); C1 = (1.6, -4.2)
    wreck = er
    for i, o in enumerate(W['walls']):
        setvis(o, 1)
        if lt > wreck:
            rr = random.Random(i); u = lt-wreck; d = Vector((o.location.x-A[0], o.location.y-A[1], 0)).normalized()
            if u < 1.4: o.location = (o.location.x+d.x*u*6, o.location.y+d.y*u*6, max(0, 7*u-9.8*u*u*.5*1.4)); o.rotation_euler = (u*rr.uniform(2, 5), u*rr.uniform(1, 3), o.rotation_euler.z)
            else: o.location = (o.location.x+d.x*1.4*6, o.location.y+d.y*1.4*6, 0); o.rotation_euler = (math.pi/2, rr.uniform(-.5, .5), o.rotation_euler.z)
    for i, (Tt, ld) in enumerate(W['torches']):
        on = lt < wreck+.1*i; setvis(Tt, 1 if on else 0); ld.energy = 60 if on else 0
    tile_burst(t, T0('s5')+er, A, 2.2, 6); burst(t, T0('s5')+er, (A[0], A[1], 0), 30, 7, 1.8, 3)
    tile_burst(t, T0('s5')+er+2.4, C0, 1.8, 5)
    if er-.1 < lt < er+3.2: worm(lt, er-.1, 2.4, A, B, 9)
    elif er+2.3 < lt < s('08', 0)+1.5: worm(lt, er+2.3, 2.4, C0, C1, 7)
    endp = (.9, -3.6)
    if lt < er: place(P, bx, by-.2, math.pi); P.setface('calm' if lt < s('07', 1) else 'worry'); breathe(P, lt); (scared(P, lt) if lt > s('07', 2) else None)
    elif lt < s('08', 0)-.4:
        u = clamp((lt-er)/(s('08', 0)-.4-er)); pp, hd = path([(bx, by-.2), (bx+.3, by+3.2), (-1.4, -7), endp], u); place(P, pp.x, pp.y, hd); run(P, lt); P.setface('scared')
    else: place(P, *endp, face_to(*endp, bx, by)); P.setface('sad' if lt < s('08', 1) else 'det'); breathe(P, lt)
    if lt > s('08', 1): P.armR.rotation_euler.x = -.6; P.armR.rotation_euler.y = .9
    if s('07', 2)-.3 < lt < er+3.0: shake(clamp((lt-s('07', 2)+.3)/.6)*(.8 if lt > er else .35), t)
    if lt < s('07', 1): cam(lt, [[0, s('07', 1), (bx+9, by-11, 6), (bx+8, by-10, 5), (bx, by, 1), (bx, by, 1)]]); lens(28)
    elif lt < er: fshot(lt, s('07', 1), er, P, d=3.4, side=.4, mm=40)
    elif lt < er+2.0: look((4.2, -0.8, 3), (bx-1.7, by+4.4, 4), 24)
    elif lt < s('08', 0)-.4: follow(P, 5, 1.8, 2.2, 24)
    elif lt < s('08', 1): look((endp[0]+1.5, endp[1]+3, 3), (bx, by, .3), 30)
    else: fshot(lt, s('08', 1), T, P, d=2.8, side=.4, mm=40)
def sc_s6(lt, t):
    s, e, T = S_('s6'); sky(NIGHT)
    py, cy = -12.5, -8.5
    place(P, 0, py, math.pi); P.setface('calm'); breathe(P, lt)
    if s('09', 1)+.2 < lt < 10.9: place(CP, 0, cy, 0); breathe(CP, lt)
    if lt > s('09', 1)+.2: P.setface('worry')
    if s('09', 2) < lt < s('09', 3)+.5:
        k = math.sin((lt-s('09', 2))*3)
        P.armR.rotation_euler.y = -1.5-k*.6; CP.armL.rotation_euler.y = 1.5+k*.6; P.head.rotation_euler.y = k*.25; CP.head.rotation_euler.y = -k*.25
    if s('09', 4)+.25 < lt < s('09', 4)+.4 or s('09', 4)+.95 < lt < s('09', 4)+1.1: P.setface('blink')
    if 9.9 < lt < 10.9:
        u = sstep(9.9, 10.75, lt); CP.root.location.y = lerp(cy, py+1.3, u); run(CP, lt); P.setface('scared')
    W['lamps'][4][1].energy = (2500 if 10.6 < lt < 11.0 else 120)
    burst(t, T0('s6')+10.9, (0, py+1.6, 0), 30, 5, 1.6, 2)
    if lt > 10.9: P.setface('shock' if lt < 11.8 else 'calm')
    if 10.6 < lt < 11.0: FX['flash'] = .6
    FX['g'] = .5 if 10.8 < lt < 11.0 else 0
    if lt < s('09', 1): look((-5, -20, 4), (0, -10, 2), 30)
    elif lt < s('09', 2): look((3.2, (py+cy)/2, 1.9), (0, (py+cy)/2, 1.8), 28)
    elif lt < s('09', 4): look((2.6, py-2.2, 2.4), (0, cy, 1.9), 30)
    elif lt < s('09', 4)+1.3: fshot(lt, s('09', 4), s('09', 4)+1.3, P, d=2.4, side=0, mm=45)
    elif lt < 9.9: fshot(lt, s('09', 4)+1.3, 9.9, CP, d=2.2, side=0, mm=45, push=.25)
    else: look((3.4, py-1.5, 2.2), (0, py+1, 1.6), 28); shake(.4 if lt < 11.2 else 0, t)
def sc_s7(lt, t):
    s, e, T = S_('s7'); sky(NIGHT)
    tx, ty = W['hide_tree'].location.x, W['hide_tree'].location.y
    px, py = tx+.9, ty-1.4
    TL_ = W['tall']; show(TL_)
    lean = sstep(s('10', 3)-.3, s('10', 3)+1.0, lt); st = (tx-2.6, ty+3.2)
    if lt < s('10', 3): u = sstep(0, s('10', 3), lt); TL_.location = (lerp(2, st[0], u), lerp(8, st[1], u), 0); TL_.rotation_euler = (0, 0, face_to(2, 8, *st)); tall_walk(lt)
    else: TL_.location = (*st, 0); TL_.rotation_euler = (0, 0, face_to(*st, px, py)); W['tl_torso'].rotation_euler.x = lean*.6; W['tl_head'].rotation_euler.x = lean*.5
    if lt > s('10', 3)+1.4: W['tl_arms'][1].rotation_euler.x = -sstep(s('10', 3)+1.4, s('10', 3)+2.2, lt)*1.4
    run0 = s('10', 3)+2.0
    if lt < run0:
        place(P, px, py, face_to(px, py, tx, ty)+.3); P.legL.rotation_euler.x = P.legR.rotation_euler.x = -.9; P.root.location.z = -.25
        P.head.rotation_euler.x = .35 if lt < s('10', 2) else -lerp(0, .7, sstep(s('10', 2), s('10', 3), lt)); P.setface('scared' if lt > s('10', 2) else 'worry')
    else:
        u = clamp((lt-run0)/2.5); place(P, lerp(px, px+8, u), lerp(py, py-4, u), face_to(0, 0, 8, -4)); run(P, lt); P.setface('scared')
    if lt < s('10', 0): look((tx+10, ty-14, 7), (tx-2, ty+3, 6), 26)
    elif lt < s('10', 1): look((px+2.2, py-2.6, 1.2), (px, py, 1.0), 30)
    elif lt < s('10', 2): look((px+.5, py-3, .6), (st[0], st[1], 3), 22)
    elif lt < s('10', 3): look((px+1.7, py+1.1, 1.7), (px, py, 1.5), 40)
    elif lt < run0: bpy.context.view_layer.update(); hp = W['tl_head'].matrix_world.translation; look((px+3.5, py-3.5, 1.3), hp, 24); FX['g'] = .25 if lt > s('10', 3)+.8 else 0
    else: look((px+10, py-8, 4), (px+3, py-2.5, 2), 24); shake(.3, t)
ADM2 = (9, -12, 15)
def sc_s8(lt, t):
    s, e, T = S_('s8'); sky(NIGHT)
    ch0 = e('13'); k = sstep(0, s('11', 1)+.4, lt); m = sstep(ch0, ch0+3, lt)
    admin_over(t, (lerp(ADM[0], ADM2[0], m), lerp(ADM[1], ADM2[1], m), lerp(40, 15, k)), (6, -9) if m < .5 else OB[7][:2])
    if lt > s('13', 0)-.2: gang(t, 4, -6) if lt < ch0+2 else gang(t, 15, -14)
    FX['g'] = .5 if (lt < s('11', 1)+.6 and (lt*5) % 1 < .25) else 0
    run3 = 3.2; cpath = [(6, -9), (16, -8.2), (22.6, -12.5), (22.6, -20)]
    if lt < ch0: place(P, 6, -9, face_to(6, -9, ADM[0], ADM[1])); P.head.rotation_euler.x = -.5; P.setface('shock' if lt < s('13', 0) else 'scared'); breathe(P, lt)
    elif lt < ch0+run3:
        u = clamp((lt-ch0)/run3); pp, hd = path(cpath, u); place(P, pp.x, pp.y, hd); run(P, lt); P.setface('scared')
        for k2 in range(2): laser(k2, t, asrc(), (pp.x+math.sin(t*5+k2*3)*1.5, pp.y+1.5-k2*3, 0))
        for i, c in enumerate([(9, -9.6), (15, -10.6), (21, -14)]):
            burst(t, T0('s8')+ch0+.5+i*.9, (c[0], c[1], 0), 12, 5); tile_burst(t, T0('s8')+ch0+.5+i*.9, c, 1.4)
    else:
        q, kk = obby_climb(lt, (22.6, -20, 0), ch0+run3, .35, 8); place(P, q.x, q.y, face_to(q.x, q.y, ADM2[0], ADM2[1]), q.z); P.setface('scared')
        if kk < 8: P.armL.rotation_euler.y = 1.2; P.armR.rotation_euler.y = -1.2
        laser(0, t, asrc(), (q.x+math.sin(t*6)*1.2, q.y+1.0, q.z-.5))
    if lt < s('11', 1): look((2, -16, 2.5), (ADM[0], ADM[1], lerp(30, 15, k)), 30)
    elif lt < s('12', 0): look((7.2, -10.5, 2.4), (ADM[0], ADM[1], 15), 24); shake(.2, t)
    elif lt < e('12'): p, l = admin_cam(lerp(8, 6, (lt-s('12', 0))/4), -1.0); look(p, l, 28); FX['g'] = .35 if (lt*6) % 1 < .2 else 0; FX['red'] = .5
    elif lt < s('13', 1): look((22, -26, 10), (2, -4, 2), 24)
    elif lt < ch0: fshot(lt, s('13', 1), ch0, P, d=2.6, side=.4, mm=40)
    elif lt < ch0+run3: lead(P, 6, 2, 1.5, 24, 1.6); shake(.6, t); FX['red'] = .4
    else: look((29, -30, 12), (19, -19, 6), 26); shake(.4, t); FX['red'] = .4
def sc_s9(lt, t):
    s, e, T = S_('s9'); top = OB[7]
    sr = s('14', 4)+.5
    k = sstep(sr, sr+2.0, lt); S = mixsky(NIGHT, DUSK, sstep(0, .5, k)) if k < .5 else mixsky(DUSK, DAY, sstep(.5, 1, k)); sky(S)
    gone = lt > sr+.6
    if not gone: admin_over(t, ADM2, top[:2]); gang(t, 15, -14)
    for i, c in enumerate([(ADM2[0], ADM2[1], ADM2[2]-2), (9, -16, 0), (17, -5, 3), (20, -19, 0), (21, -11, 0)]): burst(t, T0('s9')+sr+.3+i*.06, c, 16, 6, 1.6, 3, 1.4 if i == 0 else 1)
    place(P, top[0], top[1], face_to(top[0], top[1], ADM2[0], ADM2[1]), top[2]); P.setface('scared' if lt < sr else 'happy'); breathe(P, lt)
    if gone: P.armL.rotation_euler.y = 2.6+math.sin(lt*10)*.2; P.armR.rotation_euler.y = -2.6-math.sin(lt*10)*.2; P.root.location.z += abs(math.sin(lt*7))*.4
    if not gone: laser(0, t, asrc(), (top[0]+math.sin(t*7), top[1]+1, top[2]-.6+math.sin(t*5)*.4))
    FX['red'] = .4 if not gone else 0
    if lt < s('14', 1): p, l = admin_cam(7, -1.5, 2); look(p, l, 26)
    elif lt < s('14', 2): look((top[0]+2.2, top[1]-1.5, top[2]+2.2), (top[0], top[1], top[2]+1.9), 40)
    elif lt < s('14', 3): look((top[0]+3, top[1]-3, top[2]+1), (15, -14, 0), 24)
    elif lt < sr: fv = Vector((ADM2[0]-top[0], ADM2[1]-top[1], 0)).normalized(); look((top[0]+fv.x*2.4+fv.y*.6, top[1]+fv.y*2.4-fv.x*.6, top[2]+2.2), (top[0], top[1], top[2]+1.95), 45); shake(.3, t)
    else: look((top[0]-5, top[1]+7, top[2]+4.5), (top[0], top[1], top[2]+1.6), 30)
    FX['flash'] = max(0, 1-abs(lt-sr-.4)/.5)*.7
def sc_s10(lt, t):
    s, e, T = S_('s10'); sky(DAY)
    lo = s('15', 2)+1.8
    if lt < lo:
        place(P, 0, -7, math.pi); P.setface('happy'); breathe(P, lt)
        if lt > s('15', 2)+.4: P.armR.rotation_euler.y = -2.5+math.sin(lt*9)*.35
    burst(t, T0('s10')+lo, (0, -7, 0), 26, 4, 1.4, 2, .7)
    ci = s('16', 1)+.2
    if lt > ci: place(CP, 0, -7, 0); CP.setface('evil'); breathe(CP, lt); CP.root.scale = (sstep(ci, ci+.3, lt),)*3
    burst(t, T0('s10')+ci, (0, -7, 0), 22, 3, 1.2, 2, .7)
    if lt > s('18', 0): CP.armR.rotation_euler.y = -2.5+math.sin(lt*7)*.35
    FX['g'] = .5 if s('17', 0)-.1 < lt < s('17', 0)+.2 or ci < lt < ci+.25 else 0
    if lt < s('15', 2): fshot(lt, 0, s('15', 2), P, d=3.4, side=.4, mm=40)
    elif lt < s('16', 1): look((-5, -16, 3), (0, -7, 1.5), 30)
    elif lt < s('17', 0): cam(lt, [[s('16', 1), s('17', 0), (-3, -15, 2.5), (-1.5, -11.5, 2.2), (0, -7, 1.6), (0, -7, 1.9)]]); lens(30)
    elif lt < s('18', 0): fshot(lt, s('17', 0), s('18', 0), CP, d=2.2, side=0, mm=45, push=.2)
    else: cam(lt, [[s('18', 0), T, (1, -11, 2), (3, -20, 6), (0, -7, 1.8), (0, -4, 3)]]); lens(30)
SCF = {f's{i}': globals()[f'sc_s{i}'] for i in range(11)}

def unclip():
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); c = W['cam']
    d = c.matrix_world.to_3x3() @ Vector((0, 0, -1)); o = c.location.copy(); start = o.copy(); moved = False
    for _ in range(8):
        hit, loc, nor, idx, ob, mx = SC.ray_cast(dg, start, d, distance=12)
        if not hit: break
        nm = ob.name
        if nm.startswith(('pl', 'px', 'laser')) or ob.type != 'MESH' or (ob.parent and ob.parent.name.startswith('laser')):
            break
        if nor.dot(d) > 0: c.location = loc+d*.25; start = c.location.copy(); moved = True; continue
        break
    FX['unclip'] = 1 if moved else 0
def apply(t):
    s = TL['scenes'][0]
    for x in TL['scenes']:
        if t >= x['start']: s = x
    lt = t-s['start']; FX.clear(); FX.update({'g': 0, 'shake': 0, 'red': 0, 'flash': 0})
    reset_world(); lens(32)
    SCF[s['id']](lt, t)
    unclip()
    return s['id'], lt

def tags():
    out = []; c = W['cam']
    for a in [W['P'], W['copy'], W['lag']]:
        if a.root.hide_render or a.root.scale.x < .3: continue
        p = a.head.matrix_world.translation+Vector((0, 0, 1.0)); v = world_to_camera_view(SC, c, p); dist = (p-c.location).length
        if v.z > 0 and 0 < v.x < 1 and 0 < v.y < 1 and 4.5 < dist < 40: out.append([a.name.strip(), round(v.x, 4), round(1-v.y, 4), round(dist, 2)])
    return {'t': out, **{k: round(v, 3) for k, v in FX.items()}}

def setup(mode):
    r = SC.render
    if mode == 'draft':
        r.engine = 'BLENDER_WORKBENCH'; sh = SC.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_shadows = True; sh.show_cavity = True
        r.resolution_x, r.resolution_y = 640, 360
    elif mode == 'prev':
        r.engine = 'CYCLES'; cy = SC.cycles; cy.device = 'CPU'; cy.samples = 3; cy.use_denoising = True; cy.use_adaptive_sampling = False
        cy.max_bounces = 2; cy.diffuse_bounces = 1; cy.glossy_bounces = 1; cy.transmission_bounces = 1; cy.transparent_max_bounces = 4; r.use_persistent_data = True
        r.resolution_x, r.resolution_y = 640, 360
        SC.view_settings.view_transform = 'Standard'; SC.view_settings.exposure = -0.25
    else:
        r.engine = 'CYCLES'; cy = SC.cycles; cy.device = 'CPU'; cy.samples = 8; cy.use_denoising = True; cy.use_adaptive_sampling = True
        cy.max_bounces = 3; cy.diffuse_bounces = 2; cy.glossy_bounces = 1; cy.transmission_bounces = 2; cy.transparent_max_bounces = 4; r.use_persistent_data = True
        r.resolution_x, r.resolution_y = 960, 540
        SC.view_settings.view_transform = 'Standard'; SC.view_settings.exposure = -0.25
    r.image_settings.file_format = 'PNG'

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    mode, a, b, step, out = args[:5]; a, b, step = int(a), int(b), int(step); FPS = 24
    setup(mode); os.makedirs(out, exist_ok=True); N = int(TL['total']*FPS)
    idx = [int(x) for x in os.environ['IDX'].split(',')] if os.environ.get('IDX') else range(a, min(b, N), step)
    tg = {}; t0 = time.time(); n = 0
    for i in idx:
        apply(i/FPS); SC.render.filepath = os.path.join(out, f'f{i:05d}.png'); bpy.ops.render.render(write_still=True); tg[i] = tags(); n += 1
        if n % 20 == 0: print('progress', i, round(time.time()-t0), flush=True)
    json.dump(tg, open(os.path.join(out, f'tags_{a}.json'), 'w'))
    print('done', n, round(time.time()-t0), flush=True)
