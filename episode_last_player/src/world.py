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
    seg = 2 if bev < .2 else 4
    k = (round(sx, 3), round(sy, 3), round(sz, 3), bev)
    if k in MESH: return MESH[k]
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x*sx, v.co.y*sy, v.co.z*sz))
    w = min(sx, sy, sz)*bev
    if w > .004: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=w, segments=seg, affect='EDGES', profile=.5)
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
def _slot(o, m):
    if len(o.data.materials) == 0: o.data.materials.append(None)
    o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = mat(m) if isinstance(m, str) else m
SPH = {}
def sph(r, m, loc=(0, 0, 0), parent=None, sc=(1, 1, 1), name='sph', seg=20):
    if seg not in SPH:
        me = bpy.data.meshes.new('s'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2+2, radius=1.0); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = True
        SPH[seg] = me
    o = bpy.data.objects.new(name, SPH[seg]); _slot(o, m); o.location = loc; o.scale = (r*sc[0], r*sc[1], r*sc[2]); link(o)
    if parent: o.parent = parent
    return o
def cone(r1, r2, h, m, loc, parent=None, verts=24, name='cone', rot=(0, 0, 0)):
    me = bpy.data.meshes.new('c'); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r1, radius2=r2, depth=h); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = verts > 8
    o = bpy.data.objects.new(name, me); _slot(o, m); o.location = loc; o.rotation_euler = rot; link(o)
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
    p = os.path.join(TEX, f'face2_{name}.png')
    if os.path.exists(p): return p
    S = 512; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
    E = (28, 24, 30); cx = 256
    def eye(x, y, w=46, h=62):
        g.ellipse([x-w/2, y-h/2, x+w/2, y+h/2], fill=E); g.ellipse([x-w/2+9, y-h/2+8, x-w/2+25, y-h/2+26], fill=(255, 255, 255)); g.ellipse([x+4, y+10, x+12, y+18], fill=(255, 255, 255))
    if kind != 'old':
        for x in (cx-108, cx+108): g.ellipse([x-30, 300, x+30, 330], fill=(255, 120, 130, 90))
    ex = (cx-74, cx+74)
    if kind == 'happy':
        for x in ex: g.arc([x-30, 200, x+30, 260], 200, 340, fill=E, width=14)
    elif kind == 'sad':
        for x in ex: eye(x, 250, 40, 44)
    elif kind != 'old':
        for x in ex: eye(x, 240, 50 if kind == 'shock' else 44, 76 if kind == 'shock' else 60)
    if kind in ('worry', 'sad'):
        g.line([cx-118, 180, cx-44, 160], fill=E, width=13); g.line([cx+44, 160, cx+118, 180], fill=E, width=13)
    if kind == 'det':
        g.line([cx-118, 160, cx-44, 184], fill=E, width=13); g.line([cx+44, 184, cx+118, 160], fill=E, width=13)
    if kind in ('calm', 'happy'): g.arc([cx-48, 290, cx+48, 360], 20, 160, fill=E, width=13)
    if kind == 'happy': g.chord([cx-46, 300, cx+46, 372], 0, 180, fill=(120, 30, 40))
    if kind in ('worry', 'sad'): g.arc([cx-40, 330, cx+40, 390], 200, 340, fill=E, width=13)
    if kind == 'shock': g.ellipse([cx-26, 310, cx+26, 380], fill=(110, 30, 35))
    if kind == 'det': g.line([cx-36, 350, cx+36, 350], fill=E, width=13)
    if kind == 'old':
        for x in (cx-60, cx+60): g.rounded_rectangle([x-16, 200, x+16, 258], 8, fill=E)
        g.arc([cx-70, 270, cx+70, 370], 20, 160, fill=E, width=15)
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
    def __init__(s, name, shirt, pants, hair=None, skin='#f2c79c', backpack=None, hat=None, shoes='#f4f4f4', bolt=False, faces=('calm', 'worry', 'sad', 'shock', 'det', 'happy'), oldface=False, glow=0.0, hairstyle=0):
        s.name = name; s.root = empty('av_'+name)
        sk = mat(skin, .45, glow*.3); sh = mat(shirt, .5, glow); pa = mat(pants, .55, glow*.6); so = mat(shoes, .45)
        sh2 = mat('#ffffff', .5, glow) if shirt.lower() not in ('#ffffff', '#f4f4f4') else mat('#2a2a33', .5)
        s.legL = empty('legL', (-.21, 0, .82), s.root); s.legR = empty('legR', (.21, 0, .82), s.root)
        for L in (s.legL, s.legR):
            box(.37, .39, .64, pa, (0, 0, -.3), L, bev=.35); box(.42, .54, .22, so, (0, -.06, -.71), L, bev=.45); box(.43, .55, .06, mat('#ffffff', .5) if shoes != '#f4f4f4' else mat('#c8ccd4', .5), (0, -.06, -.8), L, bev=.3)
        s.torso = empty('torso', (0, 0, 1.2), s.root)
        box(.84, .46, .62, sh, (0, 0, .08), s.torso, bev=.32); box(.78, .44, .26, pa, (0, 0, -.3), s.torso, bev=.3)
        box(.36, .1, .07, sh2, (0, -.215, .36), s.torso, bev=.4)
        if bolt: plane(.34, .34, mat('#ffd23f', .5, 0, img=bolt_img(), alpha=True, key='bolt'), (0, -.236, .06), parent=s.torso)
        if backpack:
            box(.58, .26, .62, backpack, (0, .34, .04), s.torso, bev=.4); box(.46, .12, .24, '#ffffff', (0, .48, -.06), s.torso, bev=.4)
            for x in (-.26, .26): box(.08, .05, .5, backpack, (x, -.24, .14), s.torso, bev=.3)
        s.armL = empty('armL', (-.6, 0, 1.55), s.root); s.armR = empty('armR', (.6, 0, 1.55), s.root)
        for A_, sx in ((s.armL, -1), (s.armR, 1)):
            box(.31, .34, .48, sh, (-sx*.03, 0, -.17), A_, bev=.42); box(.27, .3, .38, sk, (-sx*.03, 0, -.55), A_, bev=.48)
        s.head = empty('head', (0, 0, 1.62), s.root)
        cone(.13, .13, .14, sk, (0, 0, .05), s.head); box(.74, .68, .68, sk, (0, 0, .4), s.head, bev=.32)
        s.fm = {}
        for f in (('old',) if oldface else faces):
            s.fm[f] = mat('#ffffff', .5, 0, img=face_img(f, f), alpha=True, key=f'face2_{f}')
        s.face = plane(.52, .52, list(s.fm.values())[0], (0, -.343, .37), parent=s.head)
        if hair:
            hm_ = mat(hair, .6, glow*.3)
            box(.8, .74, .28, hm_, (0, .02, .72), s.head, bev=.5); box(.78, .26, .56, hm_, (0, .25, .46), s.head, bev=.45)
            for x in (-.37, .37): box(.12, .54, .36, hm_, (x, .03, .54), s.head, bev=.45)
            if hairstyle == 1:  # long
                box(.78, .2, .76, hm_, (0, .29, .26), s.head, bev=.45)
                for x in (-.38, .38): box(.13, .32, .64, hm_, (x, .12, .3), s.head, bev=.45)
            for i, (x, rz) in enumerate([(-.2, .2), (0, 0), (.2, -.2)]):
                box(.28, .14, .2, hm_, (x*1.1, -.3, .69-(i % 2)*.03), s.head, bev=.45, rot=(-.3, 0, rz))
        if hat:
            hm_ = mat(hat, .6); cone(.46, .46, .05, hm_, (0, 0, .75), s.head, 32); cone(.32, .3, .32, hm_, (0, 0, .92), s.head, 32); cone(.325, .325, .07, mat('#2a1a10', .5), (0, 0, .8), s.head, 32)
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
    grass = [mat('#5ccc48', .8), mat('#54c242', .8), mat('#66d452', .8)]; stone = [mat('#cfc8b8', .6), mat('#c4bcaa', .6)]; road = mat('#6a6e7a', .7); dirt = mat('#7a4b2a', .9)
    for ix in range(-12, 12):
        for iy in range(-12, 12):
            x, y = ix*2+1, iy*2+1; plaza = abs(x) < 7 and abs(y) < 7; rd = (abs(x) < 2 or abs(y) < 2) and not plaza
            m = stone[(ix+iy) % 2] if plaza else road if rd else grass[rnd.randrange(3)]
            o = box(2, 2, .4, m, (x, y, -.2), bev=.06, name='tile'); d = box(1.9, 1.9, 1.2, dirt, (0, 0, -.8), o, bev=.04)
            W['tiles'].append({'o': o, 'x': x, 'y': y, 'road': rd, 'plaza': plaza, 'd': math.hypot(x, y)})
    # clock tower
    T = empty('tower'); stn = '#d9cdb6'; trim = '#f4ede0'; rf = '#c4473a'
    box(3.8, 3.8, .8, '#a89a86', (0, 0, .4), T, bev=.08); box(3, 3, 9.6, stn, (0, 0, 5.2), T, bev=.06)
    for z in (3.4, 6.8): box(3.2, 3.2, .3, trim, (0, 0, z), T, bev=.2)
    for a in range(4):
        rz = a*math.pi/2; e = empty('tw', (0, 0, 0), T); e.rotation_euler = (0, 0, rz)
        box(.7, .12, 1.4, '#3a4a6a', (0, -1.52, 5.2), e, bev=.3); box(.9, .16, .18, trim, (0, -1.54, 4.45), e, bev=.3)
        box(1.1, .2, 1.9, '#7a4b2a', (0, -1.52, 1.75), e, bev=.15) if a == 0 else None
    box(3.7, 3.7, 3.2, trim, (0, 0, 11.6), T, bev=.06); box(4.0, 4.0, .35, rf, (0, 0, 13.3), T, bev=.2)
    cone(3.1, .05, 3.6, rf, (0, 0, 15.25), T, verts=4, rot=(0, 0, math.pi/4)); sph(.3, '#ffd23f', (0, 0, 17.1), T)
    cm = mat('#ffffff', .4, .6, img=clock_img(), alpha=True, key='clock'); W['hands'] = []
    for a in range(4):
        rz = a*math.pi/2; c = empty('cf', (0, 0, 11.6), T); c.rotation_euler = (0, 0, rz)
        plane(2.6, 2.6, cm, (0, -1.87, 0), parent=c); hm = empty('hm', (0, -1.9, 0), c); box(.12, .04, 1.0, '#2a1a10', (0, 0, .4), hm, bev=.1); hh = empty('hh', (0, -1.92, 0), c); box(.14, .04, .7, '#2a1a10', (0, 0, .28), hh, bev=.1)
        W['hands'].append((hm, hh))
    W['tower'] = T
    # benches
    for x, y, r in [(-4, 3, 0), (4, 3, 0), (-4, -3, math.pi), (4, -3, math.pi)]:
        b = empty('bench', (x, y, 0)); b.rotation_euler = (0, 0, r)
        for k in range(3): box(2, .18, .08, '#c98a4a', (0, -.2+k*.2, .5), b, bev=.3)
        for k in range(2): box(2, .06, .16, '#c98a4a', (0, .32, .72+k*.22), b, bev=.3)
        for xx in (-.85, .85): box(.1, .55, .5, '#3a3d48', (xx, 0, .25), b, bev=.3); box(.1, .06, .55, '#3a3d48', (xx, .3, .75), b, bev=.3)
    # houses
    W['houses'] = []
    hc = [('#ffd28a', '#d9483b'), ('#a8dcff', '#2f6fd0'), ('#ffc2e0', '#a8407e'), ('#c8f0a8', '#3a9a4a'), ('#fff3dc', '#8a5a3a')]
    spots = [(-12, -12, 0), (-12, 12, math.pi), (12, 12, math.pi), (-18, -5, -math.pi/2), (18, 5, math.pi/2), (-5, -19, 0), (5, 19, math.pi), (-19, 18, math.pi)]
    ang = math.atan2(2.3, 2.6); sl = math.hypot(2.6, 2.3)+.55
    for i, (x, y, r) in enumerate(spots):
        h = empty('house', (x, y, 0)); h.rotation_euler = (0, 0, r); w, c = hc[i % 5]
        box(6.3, 5.3, .5, '#b3aa9c', (0, 0, .25), h, bev=.1); box(6, 5, 3.7, w, (0, 0, 2.35), h, bev=.03)
        for cx in (-2.95, 2.95):
            for cy in (-2.45, 2.45): box(.28, .28, 3.7, '#ffffff', (cx, cy, 2.35), h, bev=.2)
        gab = wedge(5.9, 4.9, 2.25, w, (0, 0, 4.2), h)
        for sy in (-1, 1): box(6.9, sl, .24, c, (0, sy*1.3, 4.2+1.15), h, bev=.15, rot=(-sy*ang, 0, 0))
        box(.8, .8, 1.8, '#9a6a5a', (1.7, .9, 5.4), h, bev=.15); box(1.0, 1.0, .2, '#7a4a3a', (1.7, .9, 6.3), h, bev=.2)
        box(1.4, .14, 2.25, '#ffffff', (0, -2.52, 1.62), h, bev=.15); box(1.1, .14, 2.0, c, (0, -2.56, 1.5), h, bev=.1); sph(.07, '#ffd23f', (.35, -2.66, 1.5), h); box(1.6, .5, .16, '#b3aa9c', (0, -2.8, .55), h, bev=.2)
        for wx in (-1.85, 1.85):
            box(1.4, .14, 1.2, '#ffffff', (wx, -2.52, 2.45), h, bev=.15); box(1.15, .14, .95, mat('#bfe6ff', .08, .35), (wx, -2.55, 2.45), h, bev=.1)
            box(.08, .18, .95, '#ffffff', (wx, -2.57, 2.45), h); box(1.15, .18, .08, '#ffffff', (wx, -2.57, 2.45), h)
            for sx in (-.88, .88): box(.32, .1, 1.2, c, (wx+sx, -2.54, 2.45), h, bev=.2)
            box(1.3, .32, .22, '#8a5a3a', (wx, -2.66, 1.72), h, bev=.2)
            for k in range(4): sph(.14, ['#ff4a6a', '#ffd23f', '#ff7ad0', '#ffffff'][k], (wx-.45+k*.3, -2.68, 1.9), h)
        cone(.42, .42, .1, mat('#bfe6ff', .08, .35), (0, -2.48, 4.9), h, 24, rot=(math.pi/2, 0, 0)); cone(.5, .5, .08, '#ffffff', (0, -2.46, 4.9), h, 24, rot=(math.pi/2, 0, 0))
        W['houses'].append(h)
    # shop HATS
    sh = empty('shop', (12, -12, 0)); box(6.3, 5.3, .5, '#b3aa9c', (0, 0, .25), sh, bev=.1); box(6, 5, 4.2, '#ffe9a8', (0, 0, 2.6), sh, bev=.03); box(6.4, 5.4, .45, '#e33b2e', (0, 0, 4.9), sh, bev=.2)
    for i in range(6): box(1.02, 1.3, .14, '#e33b2e' if i % 2 else '#ffffff', (-2.5+i, -3.05, 3.4), sh, bev=.2, rot=(-.25, 0, 0))
    box(4.6, .14, 2.0, '#ffffff', (0, -2.52, 1.6), sh, bev=.1); box(4.3, .14, 1.75, mat('#8ec8ff', .05, .3), (0, -2.55, 1.6), sh, bev=.05)
    plane(3.6, 1.0, mat('#ffffff', .5, .4, img=text_img('hats', ['HATS'], 512, 140, (255, 255, 255), (227, 59, 46), 110, (227, 59, 46)), key='hats'), (0, -2.56, 4.15), parent=sh)
    for i, c in enumerate(['#e33b2e', '#2a6cff', '#3fae4a']): cone(.3, .3, .06, c, (-1.2+i*1.2, -2.2, 1.0), sh); cone(.2, .18, .26, c, (-1.2+i*1.2, -2.2, 1.16), sh)
    W['houses'].append(sh); W['shop'] = sh
    # obby
    W['obby'] = empty('obby', (14, 12, 0)); cols = ['#ff3b3b', '#ffd23f', '#3fd07a', '#2a9dff', '#c06bff']
    for i in range(9):
        a = i*.7; box(1.8, 1.8, .4, mat(cols[i % 5], .35, .15), (math.cos(a)*3.2-2, math.sin(a)*3.2-3, 1+i*.9), W['obby'], bev=.25)
    box(.12, .12, 2.4, '#ddd', (1.5, -1.8, 9.6), W['obby']); box(1.0, .06, .6, mat('#3fd07a', .5, .4), (2.0, -1.8, 10.5), W['obby'])
    W['houses'].append(W['obby'])
    # trees
    W['trees'] = []; leaf = [mat('#4cc24a', .7), mat('#5ad05a', .7), mat('#3fb04f', .7)]; bark = mat('#8a5530', .8)
    k = 0
    while len(W['trees']) < 26:
        x, y = rnd.uniform(-22, 22), rnd.uniform(-22, 22); k += 1
        if abs(x) < 8 and abs(y) < 8: continue
        if abs(x) < 2.5 or abs(y) < 2.5: continue
        if any(math.hypot(x-sx, y-sy) < 5 for sx, sy, _ in spots+[(12, -12, 0), (14, 12, 0)]): continue
        t = empty('tree', (x, y, 0)); s_ = rnd.uniform(.85, 1.25); n = len(W['trees'])
        cone(.32*s_, .2*s_, 2.6*s_, bark, (0, 0, 1.3*s_), t, 12)
        for j, (dx, dy, dz, rr_) in enumerate([(0, 0, 3.4, 1.45), (.9, .3, 2.9, 1.0), (-.8, -.4, 3.0, 1.05), (.2, -.8, 3.1, .95), (-.1, .5, 4.3, 1.0)]):
            sph(rr_*s_, leaf[(n+j) % 3], (dx*s_, dy*s_, dz*s_), t)
        W['trees'].append(t)
    # clouds
    W['clouds'] = []; cm2 = mat('#ffffff', 1.0, .55)
    for i in range(10):
        c = empty('cloud', (rnd.uniform(-40, 40), rnd.uniform(-10, 60), rnd.uniform(24, 34))); L = rnd.uniform(6, 10)
        for j in range(7):
            u = j/6-.5; r_ = (1.0-abs(u)*1.1)*rnd.uniform(2.0, 2.8)+.6
            sph(r_, cm2, (u*L, rnd.uniform(-1, 1), r_*.35+rnd.uniform(-.2, .3)), c, (1, .9, .75))
        W['clouds'].append(c)
    # sun disc
    W['sundisc'] = cyl(3, .2, mat('#fff4c0', .5, 6), (-30, 70, 40)); W['sundisc'].rotation_euler = (math.pi/2, 0, 0)
    # jukebox with notes
    J = empty('juke', (5.2, -5.2, 0)); J.rotation_euler = (0, 0, math.radians(40)); box(1.4, 1, 2.2, '#c0392b', (0, 0, 1.1), J); box(1.1, .1, .9, mat('#ffd23f', .3, 1.5), (0, -.51, 1.4), J); cyl(.4, .12, '#222', (0, -.52, .5), J)
    W['juke'] = J; W['notes'] = []
    for i in range(6):
        n = empty('note', (0, 0, 0)); box(.18, .06, .5, mat('#ffffff', .4, 1.2), (.1, 0, .25), n); box(.3, .1, .22, mat('#ffffff', .4, 1.2), (0, 0, 0), n); W['notes'].append(n)
    # avatars
    W['P'] = Avatar('PixelPlayz', '#ff7426', '#2c4a8a', hair='#6a3a18', backpack='#2a7aff', bolt=True, shoes='#ffffff')
    W['O'] = Avatar('player_1', '#e4ded2', '#6a6e7a', skin='#f6d36a', hat='#5a3a24', shoes='#3a3a3a', oldface=True)
    crowd = [('lily_plays', '#a86bff', '#2e2a5a', '#ff6fb0', 1), ('TurboTom', '#2a8aff', '#25365e', '#f2c24a', 0), ('mia.builds', '#ff7ac8', '#38384a', '#3a2010', 1), ('noobmaster', '#ffd23f', '#2a4aa0', '#1a1a1a', 0),
             ('cookiecrush', '#ff4a3a', '#5a3a2a', '#b0401a', 0), ('NightOwl22', '#3a3f7a', '#22263a', '#7a4a2a', 0), ('obbyking', '#ffa020', '#303040', '#1a1a1a', 0), ('sk8rboi_09', '#1fc0a8', '#25365e', '#f2c24a', 0), ('frostbyte', '#9ad8ff', '#4a5aa0', '#ffffff', 1)]
    W['crowd'] = [Avatar(n, s_, p, hair=h, faces=('happy', 'sad', 'calm'), hairstyle=hs, skin=['#f2c79c', '#d9a477', '#8d5a3b', '#f6d0b0'][i % 4]) for i, (n, s_, p, h, hs) in enumerate(crowd)]
    ghosts = [('Builder2012', '#e8e0ff'), ('mossy', '#d0ffe0'), ('xX_Kai_Xx', '#ffe0d0'), ('june_bug', '#fff4c0'), ('Guest_77', '#d8f0ff'), ('papa_bear', '#ffd8e8'), ('stargazer', '#e0e8ff'), ('lucky7', '#f0ffd8')]
    W['ghosts'] = [Avatar(n, c, '#8a8d9a', hair=None if i % 3 == 0 else '#f0e0ff', faces=('happy', 'calm'), glow=.22, skin='#fff0e4') for i, (n, c) in enumerate(ghosts)]
    # camera
    cd = bpy.data.cameras.new('cam'); cd.lens = 32; cd.clip_end = 400; co = bpy.data.objects.new('cam', cd); link(co); sc.camera = co; W['cam'] = co
    W['all_av'] = [W['P'], W['O']]+W['crowd']+W['ghosts']
    return W
