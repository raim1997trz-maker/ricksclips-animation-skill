import sys, os, json, math, time
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import bpy, world
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

TL = json.load(open(os.path.join(D, 'timeline.json')))
W = world.build()
SC = bpy.context.scene
def clamp(x, a=0, b=1): return min(b, max(a, x))
def sstep(a, b, x):
    t = clamp((x-a)/(b-a)) if b != a else (1 if x >= b else 0); return t*t*(3-2*t)
def lerp(a, b, t): return a+(b-a)*t
def L3(a, b, u): return tuple(lerp(a[i], b[i], u) for i in range(3))
SCN = {s['id']: s for s in TL['scenes']}
def A(sid, cid, i): return SCN[sid]['start']+SCN[sid]['clips'][cid][2][i]
def AE(sid, cid): c = SCN[sid]['clips'][cid]; return SCN[sid]['start']+c[0]+c[1]
def T0(sid): return SCN[sid]['start']
def TE(sid): return SCN[sid]['start']+SCN[sid]['dur']

# ---------------- schedule (absolute seconds) ----------------
rnd = __import__('random').Random(3)
CROWD_LEAVE = [A('s0', '02', 2)+.3+i*.38 for i in range(len(W['crowd']))]
JUMPER = 3
CLOUD_T = [A('s2', '04', 1)+.4+i*.22 for i in range(len(W['clouds']))]
SUN_T = A('s2', '04', 2)+.5
SKY = [(A('s2', '04', 2), A('s2', '04', 3)+.4)]
# trees: order by distance from shot focus
TREE_FOCUS = (-10, -9)
tr_sorted = sorted(range(len(W['trees'])), key=lambda i: -math.hypot(W['trees'][i].location.x-TREE_FOCUS[0], W['trees'][i].location.y-TREE_FOCUS[1]))
near = tr_sorted[-1]
TREE_T = {}
for k, i in enumerate(tr_sorted[:-1]): TREE_T[i] = A('s3', '05', 0)+.5+k*(A('s3', '05', 2)-A('s3', '05', 0)-.3)/len(tr_sorted)
TREE_T[near] = A('s3', '05', 2)+.9
NT = W['trees'][near].location
MUSIC_STOP = A('s4', '06', 0)+1.3
HOUSE_T = [A('s6', '08', 0)+.5+i*.32 for i in range(len(W['houses']))]
TOWER_T = A('s6', '08', 1)-.4
ROAD_T0 = A('s6', '08', 1)+.3
RESTORE0 = A('s10', '17', 0)-.2; RESTORE1 = A('s10', '17', 1)+1.2
def R_of(t):
    pts = [(0, 99), (A('s6', '08', 2), 34), (TE('s6'), 9.5), (TE('s7'), 7.0), (TE('s8'), 3.25), (A('s9', '15', 4), 1.5), (TE('s9'), 1.5)]
    if t < pts[1][0]: return 99
    for (a, ra), (b, rb) in zip(pts, pts[1:]):
        if t <= b: return lerp(ra, rb, sstep(a, b, t) if a != 0 else 1)
    return 1.5
def restore_k(t, i, n):  # 1 = present
    if t < RESTORE0: return 0
    return sstep(RESTORE0+i/n*(RESTORE1-RESTORE0-.4), RESTORE0+i/n*(RESTORE1-RESTORE0-.4)+.4, t)
def vanish_k(t, t0):
    if t < t0: return 1.0
    k = sstep(t0, t0+.45, t)
    return (1+.3*math.sin(k*math.pi))*(1-k)
def setvis(o, s):
    o.scale = (s, s, s); hide = s < .01; o.hide_render = hide
    for c in o.children_recursive: c.hide_render = hide

# ---------------- avatar helpers ----------------
def place(a, x, y, rz=0, z=0):
    a.root.location = (x, y, z); a.root.rotation_euler = (0, 0, rz); a.root.hide_render = False
    for c in a.root.children_recursive: c.hide_render = False
def hide(a):
    a.root.hide_render = True
    for c in a.root.children_recursive: c.hide_render = True
def face_to(x, y, tx, ty): return math.atan2(tx-x, -(ty-y))
def walk(a, t, amt=1, sp=9):
    s = math.sin(t*sp)*amt; a.legL.rotation_euler.x = s*.7; a.legR.rotation_euler.x = -s*.7; a.armL.rotation_euler.x = -s*.6; a.armR.rotation_euler.x = s*.6
    a.root.location.z += abs(math.cos(t*sp))*.05*amt
def breathe(a, t): b = math.sin(t*2.2)*.015; a.torso.location.z += b; a.head.location.z += b
def sit(a, legs=-1.5):
    a.legL.rotation_euler.x = legs; a.legR.rotation_euler.x = legs
def wave(a, t): a.armR.rotation_euler.y = -2.5+math.sin(t*9)*.35
def look_up(a, k=.5): a.head.rotation_euler.x = -k

# ---------------- camera ----------------
def cam(lt, shots):
    s = shots[0]
    for x in shots:
        if lt >= x[0]: s = x
    t0, t1, p0, p1, l0, l1 = s; u = sstep(t0, t1, lt)
    p = Vector(L3(p0, p1, u)); l = Vector(L3(l0, l1, u)); c = W['cam']; c.location = p
    c.rotation_euler = (l-p).to_track_quat('-Z', 'Y').to_euler()
def lens(mm): W['cam'].data.lens = mm
def fshot(lt, t0, t1, a, d=2.8, side=.35, dz=.1, mm=45, push=.12, hz=.25):
    bpy.context.view_layer.update()
    h = a.head.matrix_world.translation.copy()+Vector((0, 0, hz*a.root.scale.z))
    M = a.root.matrix_world.to_3x3(); f = M @ Vector((0, -1, 0)); f.z = 0; f.normalize(); r = Vector((-f.y, f.x, 0))
    p0 = h+(f+r*side)*d+Vector((0, 0, dz)); p1 = h+(f+r*side)*d*(1-push)+Vector((0, 0, dz))
    lens(mm); cam(lt, [[t0, t1, tuple(p0), tuple(p1), tuple(h), tuple(h)]])

# ---------------- per-frame world state ----------------
SKYB = (.42, .66, 1.0); SKYG = (.55, .56, .58); SKYR = (.62, .74, 1.0)
def world_state(t):
    backup = t >= RESTORE0
    # sky
    if backup: col = SKYR; sun = 3.2
    else:
        k = sstep(*SKY[0], t); col = L3(SKYB, SKYG, k); sun = lerp(3.5, 1.1, k)
    W['bg'].inputs[0].default_value = (*col, 1); W['bg'].inputs[1].default_value = 1.0; W['sun'].energy = sun
    for i, c in enumerate(W['clouds']):
        setvis(c, restore_k(t, i, 10) if backup else vanish_k(t, CLOUD_T[i]))
        c.location.x += 0
    setvis(W['sundisc'], 1 if backup else vanish_k(t, SUN_T))
    for i, tr in enumerate(W['trees']): setvis(tr, restore_k(t, i, len(W['trees'])) if backup else vanish_k(t, TREE_T[i]))
    for i, h in enumerate(W['houses']): setvis(h, restore_k(t, i, len(W['houses'])) if backup else vanish_k(t, HOUSE_T[i]))
    setvis(W['tower'], restore_k(t, 0, 3) if backup else vanish_k(t, TOWER_T))
    R = R_of(t)
    for i, d in enumerate(W['tiles']):
        o = d['o']
        if backup:
            k = restore_k(t, int(d['d']), 34); o.location.z = -.2-(1-k)*3; setvis(o, max(.01, k) if k > 0 else 0); continue
        s = 1.0; z = -.2
        if d['road'] and t >= ROAD_T0:
            s = vanish_k(t, ROAD_T0+(d['d']-7)*.05)
        k = clamp((d['d']-R)/1.6)
        if k > 0: z = -.2-k*k*5; s = min(s, 1-k*.6) if k < 1 else 0
        o.location.z = z; setvis(o, s)
    # clock hands
    mins = clock_minutes(t)
    for hm, hh in W['hands']: hm.rotation_euler.y = -mins/60*2*math.pi*12; hh.rotation_euler.y = -(mins/60)*2*math.pi
    # music notes
    J = W['juke'].location
    for i, n in enumerate(W['notes']):
        ph = (t*.6+i/6) % 1.0
        on = backup or t < MUSIC_STOP
        if not on:
            k = sstep(MUSIC_STOP, MUSIC_STOP+.8, t); ph0 = (MUSIC_STOP*.6+i/6) % 1.0
            n.location = (J.x+math.sin(i*2.1)*.8, J.y-.6, 2.4+ph0*3-k*k*3); setvis(n, (1-k)*.9)
        else:
            n.location = (J.x+math.sin(i*2.1+t)*.8, J.y-.6, 2.4+ph*3); setvis(n, .9*math.sin(ph*math.pi))
    return backup
def clock_minutes(t): return 23*60+50+t/10  # cosmetic

# ---------------- scenes ----------------
P, O = W['P'], W['O']
def S_(sid):
    s = SCN[sid]
    return (lambda cid, i: s['clips'][cid][2][i]), (lambda cid: s['clips'][cid][0]+s['clips'][cid][1]), s['dur']
CROWD_POS = [(-3, -6, .3), (-1.5, -8, 0), (1.5, -8.2, -.2), (3.2, -6.2, -.4), (-4.5, -8.5, .5), (4.6, -8.6, -.6), (-2.4, -10, .2), (2.6, -10.1, -.1), (0, -11, 0)]
def sc_s0(lt, t):
    s, e, T = S_('s0')
    place(P, 0, -5.2, math.pi); P.setface('calm' if lt < s('01', 2) else 'sad'); breathe(P, lt)
    for i, a in enumerate(W['crowd']):
        x, y, r = CROWD_POS[i]; k = vanish_k(t, CROWD_LEAVE[i])
        if k < .01: hide(a); continue
        place(a, x, y, face_to(x, y, 0, -5.2)+r*.3); a.root.scale = (k, k, k); breathe(a, lt+i)
        a.setface('happy' if lt < s('02', 2) else 'sad')
        if lt > s('02', 0) and lt < s('02', 1) and i % 2 == 0: wave(a, lt+i)
        if i in (1, 2) and lt > s('02', 1) and lt < s('02', 2)+.2:  # hug
            a.armL.rotation_euler.x = a.armR.rotation_euler.x = -1.4; a.root.location = ((-.45 if i == 1 else .45), -8.1, 0); a.root.rotation_euler.z = (-math.pi/2 if i == 1 else math.pi/2)
        if i == JUMPER and lt > s('02', 1)-1:
            u = lt-(s('02', 1)+1.6)
            if u < 0: place(a, 0, -1.2, 0, 14.8); a.root.scale = (1, 1, 1)
            else:
                z = 14.8+4*u-9.8*u*u*1.4; a.root.location = (0, -1.8-u*2.5, max(0, z)); a.armL.rotation_euler.y = 2.6; a.armR.rotation_euler.y = -2.6; a.setface('happy')
    for i, d in enumerate(W['crowd']):
        pass
    if lt < s('01', 1): cam(lt, [[0, s('01', 1), (28, -30, 22), (16, -34, 16), (0, 0, 4), (0, -2, 3)]])
    elif lt < s('01', 2): lens(55); cam(lt, [[s('01', 1), s('01', 2), (3, -12, 9), (2.6, -12, 10.5), (0, -1.8, 11.6), (0, -1.8, 11.6)]])
    elif lt < s('02', 0): fshot(lt, s('01', 2), s('02', 0), P)
    elif lt < s('02', 1): cam(lt, [[s('02', 0), s('02', 1), (6, -17, 4), (5, -16, 3.6), (0, -8, 1.4), (0, -8, 1.4)]])
    elif lt < s('02', 2): lens(32); cam(lt, [[s('02', 1), s('02', 2), (-3, -13, 2), (-3.2, -13.5, 1.8), (0, -1.5, 13), (0, -3, 2)]])
    else: cam(lt, [[s('02', 2), T, (9, -18, 6), (10, -20, 8), (0, -7, 1), (0, -6, 1)]])
def sc_s1(lt, t):
    s, e, T = S_('s1')
    place(P, -4, 2.95, 0, .05); sit(P); P.armL.rotation_euler.x = P.armR.rotation_euler.x = -.5; P.setface('sad' if lt < s('03', 1) else 'det'); breathe(P, lt)
    if lt < s('03', 1): cam(lt, [[0, s('03', 1), (-14, -10, 12), (-12, -9, 11), (-4, 3, 1), (-4, 3, 1)]])
    elif lt < s('03', 2): fshot(lt, s('03', 1), s('03', 2), P, d=3.0, dz=.2)
    else: lens(32); cam(lt, [[s('03', 2), T, (-4, 2, 18), (-4, 1.9, 26), (-4, 3, 0), (-4, 3, 0)]])
def sc_s2(lt, t):
    s, e, T = S_('s2')
    place(P, 0, -5.2, math.pi*1.0); look_up(P, .5); P.setface('worry'); breathe(P, lt)
    if lt < s('04', 2): lens(24); cam(lt, [[0, s('04', 2), (1, -9, 1.3), (1, -9, 1.2), (0, 20, 22), (5, 20, 26)]])
    elif lt < s('04', 3): lens(24); cam(lt, [[s('04', 2), s('04', 3), (1, -9, 1.2), (1, -9, 1.2), (-12, 40, 30), (-25, 70, 40)]])
    else: fshot(lt, s('04', 3), T, P, dz=-.3)
def sc_s3(lt, t):
    s, e, T = S_('s3')
    px, py = NT.x+1.9, NT.y-.4
    rz = face_to(px, py, NT.x, NT.y)
    place(P, px, py, rz if lt > s('05', 2) else rz+.8); breathe(P, lt); P.setface('worry' if lt < TREE_T[near]-T0('s3') else 'shock')
    if t > TREE_T[near]: P.root.location.x += .3*sstep(TREE_T[near], TREE_T[near]+.3, t)
    if lt < s('05', 1): lens(30); cam(lt, [[0, s('05', 1), (px+6, py-9, 16), (px+5, py-8, 14), (px-2, py+2, 1), (px-2, py+2, 1)]])
    elif lt < s('05', 2):
        dx, dy = (px-NT.x)/1.94, (py-NT.y)/1.94; lens(35); cam(lt, [[s('05', 1), s('05', 2), (px+dx*3.4+dy*.8, py+dy*3.4-dx*.8, 2.7), (px+dx*3.0+dy*.8, py+dy*3.0-dx*.8, 2.6), (NT.x, NT.y, 2.4), (NT.x, NT.y, 2.4)]])
    else: lens(30); cam(lt, [[s('05', 2), T, (px+3.2, py+.6, 3.6), (px+3.0, py+.5, 3.4), ((px+NT.x)/2, (py+NT.y)/2, 1.6), ((px+NT.x)/2, (py+NT.y)/2, 1.6)]])
def sc_s4(lt, t):
    s, e, T = S_('s4')
    J = W['juke'].location; px, py = J.x-1.6, J.y-2.4
    place(P, px, py, face_to(px, py, J.x, J.y)); breathe(P, lt); P.setface('calm' if t < MUSIC_STOP else 'sad')
    if lt < s('06', 1): lens(35); cam(lt, [[0, s('06', 1), (J.x+2.5, J.y-6.5, 2.2), (J.x+2.2, J.y-6.0, 2.2), (J.x, J.y, 2.2), (J.x, J.y, 2.4)]])
    elif lt < s('06', 2): lens(45); cam(lt, [[s('06', 1), s('06', 2), (px+.9, py+1.6, 1.95), (px+.85, py+1.5, 1.95), (px, py, 1.9), (px, py, 1.9)]])
    else: lens(30); cam(lt, [[s('06', 2), T, (px-5, py-7, 3), (px-5.5, py-8, 3.5), (J.x, J.y, 1.5), (J.x, J.y, 1.5)]])
def sc_s5(lt, t):
    s, e, T = S_('s5')
    if lt < s('07', 2):
        k = sstep(0, s('07', 2), lt); place(P, 0, lerp(-9, -15, k), math.pi*0); walk(P, lt, .6, 6); P.setface('calm')
        cam(lt, [[0, s('07', 2), (6, -24, 4), (5, -24, 3.5), (0, -12, 1.5), (0, -14, 1.5)]])
    elif lt < s('07', 3):
        place(P, 12, -16.4, math.pi); P.setface('happy'); breathe(P, lt); lens(35)
        cam(lt, [[s('07', 2), s('07', 3), (15.5, -21, 2.4), (15, -20.6, 2.4), (12, -14.5, 2.6), (12, -14.5, 2.6)]])
    elif lt < s('07', 4):
        place(P, -12.6, -12.2, 0, 5.4); sit(P, -1.2); P.setface('sad'); breathe(P, lt); lens(35)
        cam(lt, [[s('07', 3), s('07', 4), (-10.4, -18.5, 6.4), (-10.6, -18, 6.6), (-12.2, -12, 6.0), (-12.2, -12, 6.0)]])
    else:
        ox, oy = W['obby'].location.x, W['obby'].location.y; i = 5; a = i*.7
        px, py, pz = ox+math.cos(a)*3.2-2, oy+math.sin(a)*3.2-3, 1+i*.9+.2
        place(P, px, py, face_to(px, py, ox+1.5, oy-1.8), pz); look_up(P, .4); P.setface('sad'); breathe(P, lt); lens(28)
        cam(lt, [[s('07', 4), T, (px+4, py-6, pz+2.5), (px+3.6, py-5.4, pz+2.8), (px, py, pz+1.5), (px+.5, py+1, pz+3)]])
def sc_s6(lt, t):
    s, e, T = S_('s6')
    place(P, 0, -5.2, math.pi); breathe(P, lt); P.setface('worry')
    if lt < s('08', 1): lens(28); cam(lt, [[0, s('08', 1), (-30, -30, 24), (-26, -32, 22), (0, 0, 2), (0, 0, 2)]])
    elif lt < s('08', 2): lens(28); cam(lt, [[s('08', 1), s('08', 2), (24, -28, 18), (26, -24, 18), (0, 0, 0), (0, 0, 0)]])
    elif lt < s('08', 3): lens(24); cam(lt, [[s('08', 2), s('08', 3), (0, -.1, 70), (0, -.1, 58), (0, 0, 0), (0, 0, 0)]])
    else: lens(30); cam(lt, [[s('08', 3), T, (3, -13, .8), (3.4, -13.4, .9), (0, -5.2, 1.6), (0, -5.2, 1.8)]])
OP = (.4, 6.6)
def sc_s7(lt, t):
    s, e, T = S_('s7')
    place(O, OP[0], OP[1], face_to(OP[0], OP[1], 0, 30) if lt < s('09', 2)+1 else face_to(OP[0], OP[1], -.8, 4.6)); O.setface('old'); breathe(O, lt)
    k = sstep(s('09', 1)+.5, s('10', 0)-.3, lt); px, py = lerp(0, -.8, k), lerp(-2, 4.6, k)
    place(P, px, py, face_to(px, py, OP[0], OP[1])); P.setface('shock' if lt < s('09', 3) else 'worry' if lt < s('12', 0) else 'sad')
    if 0 < k < 1: walk(P, lt, .5, 6)
    else: breathe(P, lt)
    if lt < s('09', 1): lens(26); cam(lt, [[0, s('09', 1), (0, -.1, 45), (0, -.1, 40), (0, 0, 0), (0, 0, 0)]])
    elif lt < s('09', 2): lens(40); cam(lt, [[s('09', 1), s('09', 2), (px+.9, py-2.6, 2.3), (px+.8, py-2.3, 2.3), (OP[0], OP[1], 1.6), (OP[0], OP[1], 1.6)]])
    elif lt < s('09', 3): lens(60); cam(lt, [[s('09', 2), s('09', 3), (OP[0]+1.5, OP[1]-4, 2), (OP[0]+1.4, OP[1]-3.6, 2), (OP[0], OP[1], 1.7), (OP[0], OP[1], 1.8)]])
    elif lt < s('10', 0): lens(26); cam(lt, [[s('09', 3), s('10', 0), (OP[0]+8, OP[1]-6, 5), (OP[0]+7.5, OP[1]-5, 4), (OP[0], OP[1], 1), (OP[0], OP[1], 1)]])
    elif lt < s('11', 0): lens(45); cam(lt, [[s('10', 0), s('11', 0), (OP[0]-.9, OP[1]-1.55, 1.95), (OP[0]-.85, OP[1]-1.5, 1.95), (OP[0], OP[1], 1.95), (OP[0], OP[1], 1.95)]])
    elif lt < s('12', 0): lens(45); cam(lt, [[s('11', 0), s('12', 0), (px+.6, py+1.6, 1.95), (px+.55, py+1.5, 1.95), (px, py, 1.9), (px, py, 1.9)]])
    elif lt < s('12', 2): lens(45); cam(lt, [[s('12', 0), s('12', 2), (OP[0]-.9, OP[1]-1.55, 1.95), (OP[0]-.8, OP[1]-1.45, 1.95), (OP[0], OP[1], 1.95), (OP[0], OP[1], 1.95)]])
    else: lens(30); cam(lt, [[s('12', 2), T, (5, 2.5, 2.4), (6, 2, 2.8), (0, 5.6, 1.2), (0, 5.6, 1.2)]])
def sitting(t):
    place(P, -.55, 1.7, math.pi, -.55); sit(P, -1.2); place(O, .55, 1.7, math.pi, -.55); sit(O, -1.2)
    for a in (P, O): a.armL.rotation_euler.x = a.armR.rotation_euler.x = .15; breathe(a, t)
    O.setface('old')
def sc_s8(lt, t):
    s, e, T = S_('s8')
    sitting(lt); P.setface('sad' if lt < s('14', 0) else 'calm'); O.head.rotation_euler.z = -.4 if lt > s('14', 0) and lt < s('14', 2) else 0
    if lt < s('13', 1): lens(30); cam(lt, [[0, s('13', 1), (0, -3.5, 2.6), (0, -3.2, 2.6), (0, 6, .5), (0, 6, .5)]])
    elif lt < s('13', 2): lens(40); cam(lt, [[s('13', 1), s('13', 2), (6, 1.4, 1.2), (5.6, 1.5, 1.2), (0, 1.7, .7), (0, 1.7, .7)]])
    elif lt < s('14', 0): lens(30); cam(lt, [[s('13', 2), s('14', 0), (.3, 6.5, .2), (.3, 6, .4), (0, 1.7, .8), (0, 1.7, .9)]])
    elif lt < s('14', 2): lens(45); cam(lt, [[s('14', 0), s('14', 2), (1.4, 3.9, 1.3), (1.35, 3.7, 1.3), (.55, 1.7, 1.25), (.55, 1.7, 1.25)]])
    else: lens(45); cam(lt, [[s('14', 2), T, (-1.6, 3.9, 1.3), (-1.5, 3.7, 1.3), (-.55, 1.7, 1.2), (-.55, 1.7, 1.2)]])
def sc_s9(lt, t):
    s, e, T = S_('s9')
    sitting(lt); P.setface('worry' if lt < s('15', 3) else 'det'); O.head.rotation_euler.z = -.5
    if lt < s('15', 1): lens(28); cam(lt, [[0, s('15', 1), (0, -4, 3), (0, -3.6, 2.6), (0, 4, .4), (0, 4, .4)]])
    elif lt < s('15', 2): lens(50); cam(lt, [[s('15', 1), s('15', 2), (-.9, 3.6, 1.2), (-.85, 3.4, 1.2), (-.55, 1.7, 1.2), (-.55, 1.7, 1.2)]])
    elif lt < s('15', 3): lens(50); cam(lt, [[s('15', 2), s('15', 3), (.9, 3.6, 1.25), (.85, 3.4, 1.25), (.55, 1.7, 1.25), (.55, 1.7, 1.25)]])
    elif lt < s('15', 4): lens(24); cam(lt, [[s('15', 3), s('15', 4), (0, 1, 16), (0, 1, 14), (0, 1, 0), (0, 1, 0)]])
    else: fshot(lt, s('15', 4), T, P, d=2.6, side=.1, mm=55)
GH = [(math.cos(a)*r, -2+math.sin(a)*r) for a, r in [(i*2*math.pi/8+.3, 4.2+(i % 2)*1.4) for i in range(8)]]
def sc_s10(lt, t):
    s, e, T = S_('s10')
    place(P, 0, -2, math.pi if lt < s('17', 2) else 0); P.setface('shock' if lt < s('17', 3) else 'worry'); breathe(P, lt)
    gk = sstep(s('17', 2), s('17', 2)+.8, lt)
    for i, g in enumerate(W['ghosts']):
        if gk <= 0: hide(g); continue
        x, y = GH[i]; place(g, x, y, face_to(x, y, 0, -2)); k = sstep(s('17', 2)+i*.08, s('17', 2)+i*.08+.4, lt); g.root.scale = (k, k, k); g.setface('happy' if lt > s('17', 4) else 'calm'); breathe(g, lt+i)
        if lt > s('17', 3) and i % 2: wave(g, lt+i)
    ox, oy = 0, -6.2
    if lt > s('17', 2): place(O, ox, oy, face_to(ox, oy, 0, -2)); O.setface('old')
    if lt < s('17', 1): lens(30); cam(lt, [[0, s('17', 1), (9, -13, 6), (7, -12, 4.5), (0, -1, 2), (0, -2, 2)]])
    elif lt < s('17', 2): lens(28); cam(lt, [[s('17', 1), s('17', 2), (6, -12, 2), (5, -12, 3), (0, 10, 10), (0, 0, 2)]])
    elif lt < s('17', 4): lens(30); cam(lt, [[s('17', 2), s('17', 4), (0, 6.5, 3.2), (0, 6, 3.0), (0, -2, 1.2), (0, -2, 1.2)]])
    elif lt < s('18', 0): fshot(lt, s('17', 4), s('18', 0), W['ghosts'][1], d=3.2, side=.5)
    else: lens(45); cam(lt, [[s('18', 0), T, (ox+.4, oy+1.75, 1.95), (ox+.35, oy+1.6, 1.95), (ox, oy, 1.95), (ox, oy, 1.95)]])
def sc_s11(lt, t):
    s, e, T = S_('s11')
    place(P, 0, -2, 0); P.setface('worry' if lt < s('19', 2) else 'det'); breathe(P, lt)
    for i, g in enumerate(W['ghosts']):
        x, y = GH[i]; place(g, x, y, face_to(x, y, 0, -2)); g.setface('calm')
    place(O, 0, -6.2, 0); O.setface('old')
    lens(40); cam(lt, [[0, T, (.2, -4.6, 2.0), (.15, -4.2, 2.0), (0, -2, 1.9), (0, -2, 1.95)]])
SCF = {'s0': sc_s0, 's1': sc_s1, 's2': sc_s2, 's3': sc_s3, 's4': sc_s4, 's5': sc_s5, 's6': sc_s6, 's7': sc_s7, 's8': sc_s8, 's9': sc_s9, 's10': sc_s10, 's11': sc_s11}

def apply(t):
    s = TL['scenes'][0]
    for x in TL['scenes']:
        if t >= x['start']: s = x
    lt = t-s['start']
    for a in W['all_av']: a.reset(); hide(a)
    lens(32); world_state(t)
    SCF[s['id']](lt, t)
    return s['id'], lt

def tags():
    out = []; c = W['cam']; rx, ry = SC.render.resolution_x, SC.render.resolution_y
    for a in W['all_av']:
        if a.root.hide_render or a.root.scale.x < .3: continue
        p = a.head.matrix_world.translation+Vector((0, 0, 1.0))
        v = world_to_camera_view(SC, c, p)
        dist = (p-c.location).length
        if v.z > 0 and 0 < v.x < 1 and 0 < v.y < 1 and dist > 4.5: out.append([a.name, round(v.x, 4), round(1-v.y, 4), round(dist, 2)])
    return out

def setup(mode):
    r = SC.render
    if mode == 'draft':
        r.engine = 'BLENDER_WORKBENCH'; sh = SC.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_shadows = True; sh.show_cavity = True
        r.resolution_x, r.resolution_y = 640, 360
    else:
        r.engine = 'CYCLES'; cy = SC.cycles; cy.device = 'CPU'; cy.samples = 8; cy.use_denoising = True; cy.use_adaptive_sampling = True
        cy.max_bounces = 3; cy.diffuse_bounces = 2; cy.glossy_bounces = 1; cy.transmission_bounces = 2; cy.transparent_max_bounces = 4; r.use_persistent_data = True
        r.resolution_x, r.resolution_y = 960, 540
        try: SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Punchy'
        except Exception: pass
    r.image_settings.file_format = 'PNG'

if __name__ == '__main__':
    mode, a, b, step, out = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:6]
    a, b, step = int(a), int(b), int(step); FPS = 24
    setup(mode); os.makedirs(out, exist_ok=True); N = int(TL['total']*FPS)
    tg = {}; t0 = time.time(); n = 0
    for i in range(a, min(b, N), step):
        apply(i/FPS); SC.render.filepath = os.path.join(out, f'f{i:05d}.png'); bpy.ops.render.render(write_still=True); tg[i] = tags(); n += 1
        if n % 20 == 0: print('progress', i, round(time.time()-t0), flush=True)
    json.dump(tg, open(os.path.join(out, f'tags_{a}.json'), 'w'))
    print('done', n, round(time.time()-t0), flush=True)
