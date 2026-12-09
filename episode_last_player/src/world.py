import bpy, bmesh, math, json, os, random
from mathutils import Vector, Euler, Quaternion
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(D, 'tex'); os.makedirs(TEX, exist_ok=True)
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------- materials ----------------
MATS = {}
def _hex(c):
    c = c.lstrip('#'); c = ''.join(ch*2 for ch in c) if len(c) == 3 else c; return tuple(int(c[i:i+2], 16)/255 for i in (0, 2, 4))
def _lin(v): return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
def mat(col, rough=.5, emit=0.0, metal=0.0, img=None, alpha=False, key=None):
    k = key or f'{col}|{rough}|{emit}|{metal}|{img}|{alpha}'
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new(k)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; P = nt.nodes.get('Principled BSDF')
    if P is None:
        nt.nodes.clear(); P = nt.nodes.new('ShaderNodeBsdfPrincipled'); O = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(P.outputs[0], O.inputs[0])
    r, g, b = (_lin(x) for x in _hex(col))
    P.inputs['Base Color'].default_value = (r, g, b, 1); P.inputs['Roughness'].default_value = rough; P.inputs['Metallic'].default_value = metal
    if emit:
        P.inputs['Emission Color'].default_value = (r, g, b, 1); P.inputs['Emission Strength'].default_value = emit
    if img:
        T = nt.nodes.new('ShaderNodeTexImage'); T.image = bpy.data.images.load(img, check_existing=True); T.interpolation = 'Closest' if img.endswith('_px.png') else 'Linear'
        nt.links.new(T.outputs['Color'], P.inputs['Base Color']); nt.nodes.active = T
        if emit: nt.links.new(T.outputs['Color'], P.inputs['Emission Color'])
        if alpha:
            nt.links.new(T.outputs['Alpha'], P.inputs['Alpha'])
            try: m.blend_method = 'HASHED'
            except Exception: pass
    m.diffuse_color = (*_hex(col), 1)
    MATS[k] = m; return m

# ---------------- geometry ----------------
MESH = {}
def rmesh(sx, sy, sz, bev=.12):
    k = (round(sx, 3), round(sy, 3), round(sz, 3), bev)
    if k in MESH: return MESH[k]
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x*sx, v.co.y*sy, v.co.z*sz))
    w = min(sx, sy, sz)*bev
    if w > .004: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=w, segments=2, affect='EDGES', profile=.5)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    MESH[k] = me; return me
COL = None
def link(o):
    COL.objects.link(o); return o
def box(sx, sy, sz, m, loc=(0, 0, 0), parent=None, bev=.12, name='box', rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, rmesh(sx, sy, sz, bev)); o.data.materials.clear() if False else None
    if len(o.data.materials) == 0: o.data.materials.append(None)
    o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = mat(m) if isinstance(m, str) else m
    o.location = loc; o.rotation_euler = rot; link(o)
    if parent: o.parent = parent
    return o
def empty(name='e', loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); o.location = loc; link(o)
    if parent: o.parent = parent
    return o
def plane(w, h, m, loc=(0, 0, 0), rot=(math.pi/2, 0, 0), parent=None, name='pl'):
    me = bpy.data.meshes.new('p'); bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]]
    f = bm.faces.new(vs); uv = bm.loops.layers.uv.new()
    for l, c in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]): l[uv].uv = c
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); o.active_material = m; o.location = loc; o.rotation_euler = (0, 0, 0); link(o)
    if parent: o.parent = parent
    return o
def cyl(r, h, m, loc, parent=None, verts=24, name='cyl'):
    me = bpy.data.meshes.new('c'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r, depth=h)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); o.active_material = mat(m) if isinstance(m, str) else m; o.location = loc; link(o)
    if parent: o.parent = parent
    return o
def wedge(sx, sy, sz, m, loc, parent=None):  # roof prism along x
    me = bpy.data.meshes.new('w'); bm = bmesh.new()
    p = [(-sx/2, -sy/2, 0), (sx/2, -sy/2, 0), (sx/2, sy/2, 0), (-sx/2, sy/2, 0), (-sx/2, 0, sz), (sx/2, 0, sz)]
    v = [bm.verts.new(x) for x in p]
    for f in [(0, 1, 2, 3), (0, 1, 5, 4), (3, 2, 5, 4)[::-1], (0, 4, 3), (1, 2, 5)]: bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('roof', me); o.active_material = mat(m) if isinstance(m, str) else m; o.location = loc; link(o)
    if parent: o.parent = parent
    return o

# ---------------- textures ----------------
def face_img(name, kind, skin=(242, 199, 156)):
    p = os.path.join(TEX, f'face_{name}.png')
    if os.path.exists(p): return p
    S = 256; im = Image.new('RGBA', (S, S), (*skin, 255)); g = ImageDraw.Draw(im)
    E = (25, 25, 30)
    def eye(x, y, w=22, h=30):
        g.ellipse([x-w/2, y-h/2, x+w/2, y+h/2], fill=E); g.ellipse([x-w/2+5, y-h/2+5, x-w/2+12, y-h/2+12], fill=(255, 255, 255))
    if kind in ('calm', 'smile', 'worry', 'sad', 'shock', 'det', 'happy'):
        if kind == 'happy':
            for x in (90, 166): g.arc([x-20, 100, x+20, 140], 200, 340, fill=E, width=8)
        elif kind == 'sad':
            for x in (90, 166): eye(x, 122, 20, 20)
        else:
            eh = 40 if kind == 'shock' else 30
            for x in (90, 166): eye(x, 118, 24 if kind == 'shock' else 22, eh)
        if kind in ('worry', 'sad'):
            g.line([66, 86, 108, 74], fill=E, width=7); g.line([148, 74, 190, 86], fill=E, width=7)
        if kind == 'det':
            g.line([66, 74, 108, 86], fill=E, width=7); g.line([148, 86, 190, 74], fill=E, width=7)
        if kind in ('calm', 'smile', 'happy'): g.arc([98, 150, 158, 196], 20, 160, fill=E, width=8)
        if kind in ('worry', 'sad'): g.arc([102, 172, 154, 206], 200, 340, fill=E, width=8)
        if kind == 'shock': g.ellipse([112, 160, 144, 204], fill=(90, 20, 20))
        if kind == 'det': g.line([106, 182, 150, 182], fill=E, width=8)
    if kind == 'old':  # classic simple face
        for x in (98, 158): g.rectangle([x-9, 102, x+9, 128], fill=E)
        g.arc([92, 140, 164, 196], 20, 160, fill=E, width=9)
    im.save(p); return p
def text_img(name, lines, w=512, h=256, bg=(255, 255, 255), fg=(20, 20, 20), size=110, border=None):
    p = os.path.join(TEX, f'txt_{name}.png')
    im = Image.new('RGBA', (w, h), (*bg, 255)); g = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, size)
    if border: g.rectangle([6, 6, w-7, h-7], outline=border, width=12)
    y = h/2 - (len(lines)-1)*size*.55
    for l in lines: g.text((w/2, y), l, font=f, fill=fg, anchor='mm'); y += size*1.1
    im.save(p); return p
def clock_img():
    p = os.path.join(TEX, 'clock.png'); S = 256; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
    g.ellipse([8, 8, S-8, S-8], fill=(250, 246, 230), outline=(60, 40, 30), width=12)
    for i in range(12):
        a = i/12*2*math.pi; g.line([128+math.sin(a)*96, 128-math.cos(a)*96, 128+math.sin(a)*112, 128-math.cos(a)*112], fill=(60, 40, 30), width=8)
    im.save(p); return p
def bolt_img():
    p = os.path.join(TEX, 'bolt.png'); im = Image.new('RGBA', (128, 128), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
    g.polygon([(70, 6), (30, 70), (60, 70), (48, 122), (100, 52), (68, 52), (86, 6)], fill=(255, 214, 40)); im.save(p); return p

# ---------------- avatar ----------------
class Avatar:
    def __init__(s, name, shirt, pants, hair=None, skin='#f2c79c', backpack=None, hat=None, shoes='#f4f4f4', bolt=False, faces=('calm', 'worry', 'sad', 'shock', 'det', 'happy'), oldface=False, glow=0.0):
        s.name = name; s.root = empty('av_'+name)
        sk = mat(skin, .5, glow*.3); sh = mat(shirt, .55, glow); pa = mat(pants, .55, glow*.6); so = mat(shoes, .5)
        s.legL = empty('legL', (-.2, 0, .8), s.root); s.legR = empty('legR', (.2, 0, .8), s.root)
        for L in (s.legL, s.legR): box(.39, .4, .66, pa, (0, 0, -.33), L); box(.41, .46, .16, so, (0, -.03, -.72), L)
        s.torso = empty('torso', (0, 0, 1.2), s.root); box(.8, .42, .8, sh, (0, 0, 0), s.torso)
        if bolt: plane(.32, .32, mat('#ffd23f', .5, 0, img=bolt_img(), alpha=True, key='bolt'), (0, -.215, .02), parent=s.torso)
        if backpack: box(.6, .22, .6, backpack, (0, .31, .02), s.torso); box(.5, .1, .24, '#ffffff', (0, .43, -.1), s.torso)
        s.armL = empty('armL', (-.6, 0, 1.55), s.root); s.armR = empty('armR', (.6, 0, 1.55), s.root)
        for A in (s.armL, s.armR): box(.39, .4, .56, sh, (0, 0, -.23), A); box(.37, .37, .26, sk, (0, 0, -.66), A)
        s.head = empty('head', (0, 0, 1.62), s.root); box(.56, .56, .56, sk, (0, 0, .3), s.head, bev=.2)
        s.fm = {}
        for f in (('old',) if oldface else faces):
            s.fm[f] = mat('#ffffff', .5, 0, img=face_img(f+('' if skin == '#f2c79c' else skin.lstrip('#')), f, _rgb(skin)), alpha=True, key=f'face_{f}_{skin}')
        s.face = plane(.5, .5, list(s.fm.values())[0], (0, -.285, .3), parent=s.head)
        if hair:
            box(.62, .62, .16, hair, (0, 0, .6), s.head, bev=.25); box(.62, .18, .46, hair, (0, .24, .38), s.head); box(.14, .5, .36, hair, (-.29, .02, .44), s.head); box(.14, .5, .36, hair, (.29, .02, .44), s.head)
            box(.5, .14, .12, hair, (-.05, -.26, .55), s.head)
        if hat:
            cyl(.34, .1, hat, (0, 0, .6), s.head); cyl(.24, .26, hat, (0, 0, .76), s.head)
        s.parts = [s.legL, s.legR, s.armL, s.armR, s.head, s.torso]
    def setface(s, f):
        if f in s.fm: s.face.active_material = s.fm[f]
    def reset(s):
        for p in s.parts: p.rotation_euler = (0, 0, 0)
        s.torso.location.z = 1.2; s.head.location = (0, 0, 1.62); s.root.scale = (1, 1, 1); s.root.rotation_euler = (0, 0, 0)
def _rgb(h): return tuple(int(x*255) for x in _hex(h))

# ---------------- world ----------------
W = {}
def build():
    global COL
    clear(); COL = bpy.context.scene.collection
    sc = bpy.context.scene
    wd = bpy.data.worlds.new('W'); sc.world = wd
    try: wd.use_nodes = True
    except Exception: pass
    W['bg'] = wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground')
    if not wd.node_tree.nodes.get('World Output'):
        o = wd.node_tree.nodes.new('ShaderNodeOutputWorld'); wd.node_tree.links.new(W['bg'].outputs[0], o.inputs[0])
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.5; sun.angle = math.radians(6); so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(35)); link(so); W['sun'] = sun
    rnd = random.Random(7)
    # tiles
    W['tiles'] = []
    grass = [mat('#5cbf4a', .8), mat('#55b444', .8), mat('#63c552', .8)]; stone = [mat('#cfc8b8', .6), mat('#c4bcaa', .6)]; road = mat('#4a4d55', .7); dirt = mat('#7a4b2a', .9)
    for ix in range(-12, 12):
        for iy in range(-12, 12):
            x, y = ix*2+1, iy*2+1; plaza = abs(x) < 7 and abs(y) < 7; rd = (abs(x) < 2 or abs(y) < 2) and not plaza
            m = stone[(ix+iy) % 2] if plaza else road if rd else grass[rnd.randrange(3)]
            o = box(2, 2, .4, m, (x, y, -.2), bev=.04, name='tile'); d = box(1.9, 1.9, 1.2, dirt, (0, 0, -.8), o, bev=.04)
            W['tiles'].append({'o': o, 'x': x, 'y': y, 'road': rd, 'plaza': plaza, 'd': math.hypot(x, y)})
    # clock tower
    T = empty('tower'); box(3, 3, 10, '#b8b0a0', (0, 0, 5), T); box(3.6, 3.6, 3.2, '#9a8a7a', (0, 0, 11.6), T); wedge(3.8, 3.8, 2.6, '#7a2a2a', (0, 0, 13.2), T)
    cm = mat('#ffffff', .4, .6, img=clock_img(), alpha=True, key='clock'); W['hands'] = []
    for a in range(4):
        rz = a*math.pi/2; c = empty('cf', (0, 0, 11.6), T); c.rotation_euler = (0, 0, rz)
        plane(2.6, 2.6, cm, (0, -1.82, 0), parent=c); hm = empty('hm', (0, -1.86, 0), c); box(.12, .04, 1.0, '#2a1a10', (0, 0, .4), hm, bev=.1); hh = empty('hh', (0, -1.88, 0), c); box(.14, .04, .7, '#2a1a10', (0, 0, .28), hh, bev=.1)
        W['hands'].append((hm, hh))
    W['tower'] = T
    # benches
    for x, y, r in [(-4, 3, 0), (4, 3, 0), (-4, -3, math.pi), (4, -3, math.pi)]:
        b = empty('bench', (x, y, 0)); b.rotation_euler = (0, 0, r); box(2, .6, .12, '#9a6a3a', (0, 0, .5), b); box(2, .1, .5, '#9a6a3a', (0, .28, .85), b); box(.12, .5, .5, '#333', (-.85, 0, .25), b); box(.12, .5, .5, '#333', (.85, 0, .25), b)
    # houses
    W['houses'] = []
    hc = [('#ffd9a0', '#c0463a'), ('#bfe4ff', '#2a5a9a'), ('#ffd0e8', '#8a3a6a'), ('#d8f0c0', '#3a7a3a'), ('#f4f1e8', '#6a4a3a')]
    spots = [(-12, -12, 0), (-12, 12, math.pi), (12, 12, math.pi), (-18, -5, -math.pi/2), (18, 5, math.pi/2), (-5, -19, 0), (5, 19, math.pi), (-19, 18, math.pi)]
    for i, (x, y, r) in enumerate(spots):
        h = empty('house', (x, y, 0)); h.rotation_euler = (0, 0, r); w, c = hc[i % 5]
        box(6, 5, 4, w, (0, 0, 2), h, bev=.03); wedge(6.6, 5.8, 2.4, c, (0, 0, 4), h)
        box(1.1, .1, 1.9, '#6b4226', (0, -2.52, .95), h, bev=.1)
        for wx in (-1.8, 1.8): box(1.2, .1, 1.0, mat('#9fd0ff', .1, .3), (wx, -2.52, 2.4), h, bev=.1); box(1.4, .14, .14, '#ffffff', (wx, -2.56, 1.85), h)
        box(.7, .7, 1.6, '#8a5a4a', (1.6, .8, 5.0), h); W['houses'].append(h)
    # shop HATS
    sh = empty('shop', (12, -12, 0)); box(6, 5, 4.4, '#ffe8a0', (0, 0, 2.2), sh, bev=.03); box(6.4, 5.4, .4, '#e33b2e', (0, 0, 4.6), sh)
    for i in range(6): box(1, 1.2, .15, '#e33b2e' if i % 2 else '#ffffff', (-2.5+i, -3.0, 3.1), sh, bev=.1)
    box(4.4, .1, 1.8, mat('#8ec8ff', .05, .2), (0, -2.52, 1.4), sh, bev=.05)
    plane(3.6, 1.0, mat('#ffffff', .5, .4, img=text_img('hats', ['HATS'], 512, 140, (255, 255, 255), (227, 59, 46), 110, (227, 59, 46)), key='hats'), (0, -2.56, 3.8), parent=sh)
    for i, c in enumerate(['#e33b2e', '#2a6cff', '#3fae4a']): cyl(.3, .25, c, (-1.2+i*1.2, -2.0, 1.3), sh)
    W['houses'].append(sh); W['shop'] = sh
    # obby
    W['obby'] = empty('obby', (14, 12, 0)); cols = ['#ff3b3b', '#ffd23f', '#3fd07a', '#2a9dff', '#c06bff']
    for i in range(9):
        a = i*.7; box(1.8, 1.8, .4, mat(cols[i % 5], .4, .15), (math.cos(a)*3.2-2, math.sin(a)*3.2-3, 1+i*.9), W['obby'], bev=.15)
    box(.12, .12, 2.4, '#ddd', (1.5, -1.8, 9.6), W['obby']); box(1.0, .06, .6, mat('#3fd07a', .5, .4), (2.0, -1.8, 10.5), W['obby'])
    W['houses'].append(W['obby'])
    # trees
    W['trees'] = []; leaf = [mat('#3fae4a', .7), mat('#48b84f', .7), mat('#3a9f45', .7)]
    k = 0
    while len(W['trees']) < 26:
        x, y = rnd.uniform(-22, 22), rnd.uniform(-22, 22); k += 1
        if abs(x) < 8 and abs(y) < 8: continue
        if abs(x) < 2.5 or abs(y) < 2.5: continue
        if any(math.hypot(x-sx, y-sy) < 5 for sx, sy, _ in spots+[(12, -12, 0), (14, 12, 0)]): continue
        t = empty('tree', (x, y, 0)); s = rnd.uniform(.8, 1.25)
        box(.5*s, .5*s, 2.4*s, '#7a4b2a', (0, 0, 1.2*s), t); box(2.6*s, 2.6*s, 2.2*s, leaf[len(W['trees']) % 3], (0, 0, 3.3*s), t, bev=.2); box(1.6*s, 1.6*s, 1.2*s, leaf[(len(W['trees'])+1) % 3], (0, 0, 4.8*s), t, bev=.2)
        W['trees'].append(t)
    # clouds
    W['clouds'] = []; cm2 = mat('#ffffff', .9, .4)
    for i in range(10):
        c = empty('cloud', (rnd.uniform(-40, 40), rnd.uniform(-10, 60), rnd.uniform(24, 34)))
        for j in range(4): box(rnd.uniform(4, 7), rnd.uniform(3, 5), rnd.uniform(1.6, 2.6), cm2, (j*3-4.5, rnd.uniform(-1, 1), rnd.uniform(-.3, .6)), c, bev=.3)
        W['clouds'].append(c)
    # sun disc
    W['sundisc'] = cyl(3, .2, mat('#fff4c0', .5, 6), (-30, 70, 40)); W['sundisc'].rotation_euler = (math.pi/2, 0, 0)
    # jukebox with notes
    J = empty('juke', (5.2, -5.2, 0)); J.rotation_euler = (0, 0, math.radians(40)); box(1.4, 1, 2.2, '#c0392b', (0, 0, 1.1), J); box(1.1, .1, .9, mat('#ffd23f', .3, 1.5), (0, -.51, 1.4), J); cyl(.4, .12, '#222', (0, -.52, .5), J)
    W['juke'] = J; W['notes'] = []
    for i in range(6):
        n = empty('note', (0, 0, 0)); box(.18, .06, .5, mat('#ffffff', .4, 1.2), (.1, 0, .25), n); box(.3, .1, .22, mat('#ffffff', .4, 1.2), (0, 0, 0), n); W['notes'].append(n)
    # avatars
    W['P'] = Avatar('PixelPlayz', '#ff7a2e', '#2f3a5a', hair='#5a3a1a', backpack='#2a6cff', bolt=True)
    W['O'] = Avatar('player_1', '#d8d4cc', '#5a5d66', skin='#e8d2b0', hat='#4a3a2a', shoes='#3a3a3a', oldface=True)
    crowd = [('lily_plays', '#9a5aff', '#2a2a44', '#ff7ab8'), ('TurboTom', '#2a6cff', '#2f3a5a', '#e0c060'), ('mia.builds', '#ff8fd0', '#3a3a3a', '#2a1a0a'), ('noobmaster', '#ffd23f', '#2f3a5a', '#111111'),
             ('cookiecrush', '#c0392b', '#5a3a2a', '#a03a1a'), ('NightOwl22', '#2a2a44', '#2f3a5a', '#6a4a2a'), ('obbyking', '#e0a020', '#3a3a3a', '#111111'), ('sk8rboi_09', '#2a8a8a', '#2f3a5a', '#e0c060'), ('frostbyte', '#bfe4ff', '#5a3a2a', '#ffffff')]
    W['crowd'] = [Avatar(n, s, p, hair=h, faces=('happy', 'sad', 'calm')) for n, s, p, h in crowd]
    ghosts = [('Builder2012', '#e8e0ff'), ('mossy', '#d0ffe0'), ('xX_Kai_Xx', '#ffe0d0'), ('june_bug', '#fff4c0'), ('Guest_77', '#d8f0ff'), ('papa_bear', '#ffd8e8'), ('stargazer', '#e0e8ff'), ('lucky7', '#f0ffd8')]
    W['ghosts'] = [Avatar(n, c, '#8a8d9a', hair=None if i % 3 == 0 else '#d8c8a8', faces=('happy', 'calm'), glow=.5) for i, (n, c) in enumerate(ghosts)]
    # camera
    cd = bpy.data.cameras.new('cam'); cd.lens = 32; cd.clip_end = 400; co = bpy.data.objects.new('cam', cd); link(co); sc.camera = co; W['cam'] = co
    W['all_av'] = [W['P'], W['O']]+W['crowd']+W['ghosts']
    return W
