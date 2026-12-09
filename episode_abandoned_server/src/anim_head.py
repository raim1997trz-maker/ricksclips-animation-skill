import sys, os, json, math, time, random
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import bpy, world3 as world2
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

