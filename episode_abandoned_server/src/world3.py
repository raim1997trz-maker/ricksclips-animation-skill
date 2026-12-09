import sys, os, math, random
D = os.path.dirname(os.path.abspath(__file__)); PH = os.path.join(D, '..', 'ph')
sys.path.insert(0, os.path.join(D, '..', 'lp'))
import bpy
import world as w
from world import mat, box, sph, cone, cyl, empty, plane, Avatar, TEX, FONT, _hex, _lin
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont

# ---------------- Poly Haven materials ----------------
PHM = {}
def phmat(tex, tint='#ffffff', scale=.5, mix=1.0, rough=None, nstr=.6, emit=0.0, key=None):
    k = key or f'ph|{tex}|{tint}|{scale}|{mix}|{emit}'
    if k in PHM: return PHM[k]
    m = bpy.data.materials.new(k); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links
    B = N.get('Principled BSDF')
    g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale); Lk.new(g.outputs['Position'], mp.inputs['Vector'])
    def img(suffix, cs='sRGB'):
        p = os.path.join(PH, 'tex', tex, f'{tex}_{suffix}.jpg')
        if not os.path.exists(p): return None
        T = N.new('ShaderNodeTexImage'); T.image = bpy.data.images.load(p, check_existing=True); T.image.colorspace_settings.name = cs
        T.projection = 'BOX'; T.projection_blend = .25; Lk.new(mp.outputs['Vector'], T.inputs['Vector']); return T
    d = img('Diffuse'); a = img('arm', 'Non-Color'); n = img('nor_gl', 'Non-Color')
    r, gg, b = (_lin(x) for x in _hex(tint))
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = mix
    Lk.new(d.outputs['Color'], mx.inputs[6]); mx.inputs[7].default_value = (r, gg, b, 1); Lk.new(mx.outputs[2], B.inputs['Base Color'])
    if a:
        sp = N.new('ShaderNodeSeparateColor'); Lk.new(a.outputs['Color'], sp.inputs['Color']); Lk.new(sp.outputs['Green'], B.inputs['Roughness']); Lk.new(sp.outputs['Blue'], B.inputs['Metallic'])
    else: B.inputs['Roughness'].default_value = rough or .8
    if n:
        nm = N.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr; Lk.new(n.outputs['Color'], nm.inputs['Color']); Lk.new(nm.outputs['Normal'], B.inputs['Normal'])
    if emit: Lk.new(mx.outputs[2], B.inputs['Emission Color']); B.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = (*_hex(tint), 1); PHM[k] = m; return m

# ---------------- Poly Haven model library ----------------
LIB = {}
def load_model(name):
    if name in LIB: return LIB[name]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PH, 'models', name, f'{name}.gltf'))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        for c in o.users_collection: c.objects.unlink(o)
    LIB[name] = new; return new
def inst(name, loc=(0, 0, 0), rz=0.0, s=1.0, parent=None, rx=0.0, ry=0.0, only=None):
    src = load_model(name); root = empty('ph_'+name, loc, parent); root.rotation_euler = (rx, ry, rz); root.scale = (s, s, s)
    mp = {}
    for o in src:
        if only and o.type == 'MESH' and not any(x in o.name for x in only): continue
        c = o.copy(); mp[o] = c; w.link(c)
    for o, c in mp.items():
        if o.parent in mp: c.parent = mp[o.parent]; c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        else: c.parent = root; c.matrix_parent_inverse = Matrix.Identity(4)
    return root

# ---------------- textures (faces etc) ----------------
def img(name, fn, S=512):
    p = os.path.join(TEX, f'ab_{name}.png')
    if os.path.exists(p): return p
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); fn(ImageDraw.Draw(im), S); im.save(p); return p
def f_jan(col):
    def f(g, S):
        for x in (S/2-80, S/2+80): g.ellipse([x-40, 210, x+40, 270], fill=col)
        g.line([S/2-60, 350, S/2+60, 350], fill=(40, 40, 50), width=12)
    return f
def f_static(g, S):
    r = random.Random(4)
    for y in range(0, S, 4):
        for x in range(0, S, 4): v = r.randint(20, 230); g.rectangle([x, y, x+4, y+4], fill=(v, v, v, 255))
def f_owner(g, S):
    g.rectangle([0, 0, S, S], fill=(14, 22, 30, 255))
    for y in range(0, S, 6): g.line([0, y, S, y], fill=(30, 44, 56), width=2)
    g.rounded_rectangle([156, 90, 356, 290], 30, fill=(200, 190, 170)); g.rectangle([150, 70, 362, 120], fill=(60, 40, 30))
    for x in (215, 297): g.ellipse([x-16, 170, x+16, 202], fill=(20, 20, 24))
    g.line([226, 250, 286, 250], fill=(20, 20, 24), width=10); g.rounded_rectangle([130, 300, 382, 470], 30, fill=(70, 90, 130))
    f = ImageFont.truetype(FONT, 30); g.text((S/2, 40), 'REC  2019-06-12', font=f, fill=(255, 80, 80), anchor='mm')
def f_coll(g, S):
    g.rectangle([0, 0, S, S], fill=(10, 4, 4, 255))
    for x in (150, 362): g.ellipse([x-70, 170, x+70, 290], fill=(255, 60, 30))
    g.rectangle([110, 360, 402, 400], fill=(255, 60, 30))
def f_gnome_eye(g, S): g.ellipse([0, 0, S, S], fill=(255, 40, 30))

W = {}
def build():
    w.build(); W.update(w.W)
    for o in [a.root for a in [w.W['O']]+w.W['crowd']+w.W['ghosts']]+[w.W['juke']]+w.W['notes']+w.W['trees']+w.W['clouds']+[w.W['sundisc']]:
        for c in list(o.children_recursive)+[o]: bpy.data.objects.remove(c, do_unlink=True)
    W['trees'] = []; W['clouds'] = []
    # ---- retexture by material key ----
    RM = {
        '#5ccc48': ('leafy_grass', '#8a9a6a', .5), '#54c242': ('forest_leaves_02', '#9a9a7a', .5), '#66d452': ('leafy_grass', '#7a8a5a', .5),
        '#cfc8b8': ('overgrown_concrete_pavers', '#cfcfcf', .35), '#c4bcaa': ('overgrown_concrete_pavers', '#bdbdbd', .35), '#6a6e7a': ('road_damaged', '#bbbbbb', .3),
        '#d9cdb6': ('brick_moss_001', '#d8d0c0', .7), '#f4ede0': ('chipped_concrete', '#d8d4cc', .6), '#c4473a': ('rusty_corrugated_iron', '#c08070', .6), '#a89a86': ('concrete_moss', '#bbbbbb', .5),
        '#b3aa9c': ('concrete_moss', '#bbbbbb', .5), '#ffffff': ('chipped_concrete', '#e0dcd4', .6), '#c98a4a': ('moss_wood', '#c0a080', .8), '#9a6a5a': ('brick_moss_001', '#c09080', .7),
        '#7a4a3a': ('rusty_metal_02', '#a08070', .7), '#ffd28a': ('painted_brick', '#e8c890', .5), '#a8dcff': ('painted_brick', '#a8c4d8', .5), '#ffc2e0': ('painted_brick', '#dcb0c0', .5),
        '#c8f0a8': ('painted_brick', '#b8d0a0', .5), '#fff3dc': ('painted_brick', '#e8dccc', .5), '#d9483b': ('rusty_corrugated_iron', '#c86858', .6), '#2f6fd0': ('rusty_corrugated_iron', '#6878a8', .6),
        '#a8407e': ('rusty_corrugated_iron', '#a86888', .6), '#3a9a4a': ('rusty_corrugated_iron', '#6a9a6a', .6), '#8a5a3a': ('rusty_corrugated_iron', '#a08060', .6),
        '#ffe9a8': ('painted_brick', '#e8d8a8', .5), '#e33b2e': ('rusty_metal_02', '#c05040', .7), '#3a3d48': ('rusty_metal_02', '#707070', .8),
    }
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        for sl in o.material_slots:
            m = sl.material
            if not m: continue
            k = m.name.split('|')[0]
            if k in RM and '|0.0|0.0|None|False' in m.name or (k in RM and m.name.count('|') >= 4 and m.name.split('|')[2] == '0.0'):
                t, tint, sc = RM[k]; sl.material = phmat(t, tint, sc)
            elif k == '#bfe6ff': sl.material = mat('#3a4a50', .15, 0, key='dirtyglass')
            elif k == '#8ec8ff': sl.material = mat('#3a4a50', .15, 0, key='dirtyglass')
    for d in W['tiles']: pass
    # obby faded
    for c in W['obby'].children_recursive:
        if c.type == 'MESH': c.material_slots[0].material = phmat('rusty_metal_02', '#c0b0a0', .7)
    box(400, 400, .2, phmat('leafy_grass', '#7a8a5a', .5), (0, 0, -.16), bev=.0, name='ground')
    # ---- props ----
    rnd = random.Random(5); W['props'] = []
    def P_(n, x, y, rz=0, s=1, z=0, **k): o = inst(n, (x, y, z), rz, s, **k); W['props'].append(o); return o
    P_('covered_car', -4.6, -15, .3); P_('covered_car', 5.5, 9, 1.9); P_('covered_car', 16, -3.5, 1.4)
    for x, y in [(4, -9), (-7.5, 4), (8, 4.5), (-3, 9), (13, -6.5), (-14, -2), (3.6, 16)]:
        n = rnd.choice(['Barrel_01', 'barrel_03']); P_(n, x, y, rnd.uniform(0, 6), 1.3); P_(rnd.choice(['old_tyre', 'trashbag', 'can_rusted', 'cardboard_box_01']), x+.9, y+.4, rnd.uniform(0, 6), 1.3)
    for x, y, rz in [(0, 9.5, 0), (-1.6, 10, .3), (9.5, 0, math.pi/2)]: P_('concrete_road_barrier', x, y, rz, 1.2)
    for x, y in [(-9.5, -9.5), (9.5, -16), (-15, 6), (15, 15), (-20, -14), (20, -20), (-6, 20), (11, 20), (-21, 9), (22, 0), (-10, -20), (6, -21)]:
        P_(rnd.choice(['dead_tree_trunk_02', 'dead_tree_trunk']), x, y, rnd.uniform(0, 6), rnd.uniform(1.4, 2.0), rx=0 if False else 0)
    for x, y in [(-8, -6), (8, -8), (-8, 7), (7.5, 7.5), (-16, -8), (16, 8), (-3, -18), (4, -18), (-13, 16), (13, -17)]:
        P_('shrub_02', x, y, rnd.uniform(0, 6), .7, only=['shrub_02_a'])
    for k in range(26):
        x, y = rnd.uniform(-22, 22), rnd.uniform(-22, 22)
        if abs(x) < 2.5 or abs(y) < 2.5: continue
        P_(rnd.choice(['fern_02', 'nettle_plant', 'grass_medium_01']), x, y, rnd.uniform(0, 6), rnd.uniform(1.2, 1.8))
    P_('rock_moss_set_01', -18, -18, .4, .8); P_('tree_stump_01', 10, 12, .3, 1.4); P_('utility_box_01', 2.6, -6.8, 0, 1.4); P_('utility_box_01', -2.6, 13, 2, 1.4)
    # dead tree trunks lie horizontally by default (bbox long X) -> stand them up
    for o in W['props']:
        if 'dead_tree' in o.name: o.rotation_euler = (0, -math.pi/2, o.rotation_euler.z); o.location.z = 0
    # street lamps (PH) with lights
    W['lamps'] = []
    for x, y, rz in [(2.6, -10, math.pi/2), (-2.6, -4, -math.pi/2), (2.6, 4, math.pi/2), (-2.6, 12, -math.pi/2), (6, 2.6, 0), (-8, -2.6, math.pi), (2.6, -18, math.pi/2)]:
        L = inst('street_lamp_01', (x, y, 0), rz, 1.3); ld = bpy.data.lights.new('lp', 'POINT'); ld.energy = 0; ld.color = (1, .7, .4); ld.shadow_soft_size = .2
        lo = bpy.data.objects.new('lp', ld); lo.location = (0, 0, 4.4); lo.parent = L; w.link(lo); W['lamps'].append((L, ld))
    # gate + fence at south entrance
    G = inst('large_iron_gate', (0, -21.4, 0), 0, 1.6); W['gate'] = G; W['hinges'] = []
    for c in list(G.children):
        if 'left_door' in c.name or 'right_door' in c.name:
            sx = -1 if 'left' in c.name else 1; h = empty('hinge', (sx*1.43, 0, 0), G); c.parent = h; c.location = (-sx*1.43, 0, 0); W['hinges'].append((h, sx))
    wm = phmat('brick_moss_001', '#c8b8a8', .7)
    for sx in (-1, 1):
        for k in range(6): box(3.6, .5, 2.6, wm, (sx*(2.6+1.8+k*3.6), -21.4, 1.3), bev=.03); box(3.8, .7, .25, phmat('chipped_concrete', '#cccccc', .6), (sx*(2.6+1.8+k*3.6), -21.4, 2.7), bev=.2)
        box(.7, .7, 3.4, phmat('chipped_concrete', '#cccccc', .6), (sx*2.55, -21.4, 1.7), bev=.1)
    # security cameras
    W['cams'] = []
    for x, y, z, rz in [(-1.6, -1.6, 6.2, math.radians(225)), (-9.5, -14.6, 3.9, math.radians(200)), (9.3, -9.3, 4.4, math.radians(160))]:
        C = inst('security_camera_01', (x, y, z), rz, 3.0); W['cams'].append(C)
        led = sph(.06, mat('#ff2020', .3, 20, key='camled'), (0, -.3, .02), C); 
    # TV on crate
    W['tvroot'] = empty('tv', (-5.5, -6.0, 0)); W['tvroot'].rotation_euler = (0, 0, math.radians(30))
    inst('wooden_crate_01', (0, 0, 0), 0, 1.4, parent=W['tvroot']); W['tv'] = inst('Television_01', (0, 0, .5), 0, 2.2, parent=W['tvroot'])
    W['tvscr'] = {k: mat('#ffffff', .4, 2.5, img=img(k, fn), key='ab_'+k) for k, fn in [('static', f_static), ('owner', f_owner)]}
    W['tvplane'] = plane(.78, .6, W['tvscr']['static'], (0, -.56, 1.0), parent=W['tvroot'])
    # ---------- characters ----------
    P = W['P']
    J = Avatar('Janitor_NPC', '#4a6a8a', '#2e3a4a', skin='#bfb3a6', hat='#2e3a4a', shoes='#222222', faces=('j',), hair=None)
    J.fm['j'] = mat('#ffffff', .5, 2, img=img('jan', f_jan((235, 240, 255))), alpha=True, key='ab_jan'); J.fm['r'] = mat('#ffffff', .5, 4, img=img('janr', f_jan((255, 40, 30))), alpha=True, key='ab_janr'); J.setface('j')
    W['J'] = J; W['broom'] = inst('plastic_broom', (0, -.35, -1.85), math.pi, 1.6, parent=J.armR, rx=.2); W['broom'].scale = (2.8, 2.8, 1.7)
    W['wetsigns'] = [P_('WetFloorSign_01', x, y, rz, 1.6) for x, y, rz in [(-1.2, -14.5, .3), (1.4, -15.6, -.5), (-.4, -17.5, 1.2)]]
    # moss crawlers
    W['crawl'] = []; mm = phmat('concrete_moss', '#88aa66', 1.2); eye = mat('#ffe040', .3, 15, key='creye')
    for i in range(6):
        c = empty('crawler'); sph(.75, mm, (0, 0, .45), c, (1, 1.1, .7)); sph(.45, mm, (0, -.55, .75), c, (1, 1, .9))
        for x in (-.18, .18): sph(.08, eye, (x, -.95, .85), c, seg=8)
        for x, y in [(-.6, -.3), (.6, -.3), (-.6, .4), (.6, .4)]: box(.2, .2, .4, mm, (x, y, .2), c, bev=.4)
        W['crawl'].append(c)
    # rust hounds
    W['hounds'] = []; rm = phmat('rusty_metal_02', '#d0a080', 1.0); he = mat('#ff7a20', .3, 18, key='houndeye')
    for i in range(3):
        h = empty('hound'); body = empty('hb', (0, 0, .9), h); box(.7, 1.7, .65, rm, (0, 0, 0), body, bev=.25)
        hd = empty('hh', (0, -1.0, .25), body); box(.6, .7, .55, rm, (0, -.2, 0), hd, bev=.25); box(.5, .4, .2, rm, (0, -.6, -.15), hd, bev=.3)
        for x in (-.16, .16): box(.12, .05, .08, he, (x, -.56, .12), hd, bev=.2)
        for x in (-.2, .2): box(.12, .12, .28, rm, (x, -.05, .38), hd, bev=.3)
        for k in range(5): cone(.04, .005, .14, '#f0e8d0', (-.16+k*.08, -.79, -.25), hd, 6, rot=(math.pi, 0, 0))
        legs = []
        for x, y in [(-.25, -.6), (.25, -.6), (-.25, .6), (.25, .6)]:
            L = empty('hl', (x, y, -.2), body); box(.18, .18, .75, rm, (0, 0, -.37), L, bev=.3); legs.append(L)
        t = empty('ht', (0, .85, .2), body); box(.1, .1, .6, rm, (0, 0, .3), t, bev=.3); t.rotation_euler.x = -.7
        W['hounds'].append({'root': h, 'body': body, 'head': hd, 'legs': legs, 'tail': t})
    # gnomes
    W['gnomes'] = []; ge = mat('#ff2a1a', .3, 25, key='gnomeeye')
    for i in range(5):
        g = inst('garden_gnome', (0, 0, -100), 0, 3.0)
        for x in (-.03, .03): sph(.012, ge, (x, -.07, .43), g, seg=8)
        W['gnomes'].append(g)
    # garbage collector: parts with local targets
    C = empty('collector'); W['coll'] = C; parts = []
    def cp(n, tgt, rot=(0, 0, 0), s=1.0, **k):
        o = inst(n, (0, 0, -100), 0, s, **k); o.parent = None; parts.append({'o': o, 'tgt': Vector(tgt), 'rot': rot, 's': s})
    # legs (barrel stacks)
    for x in (-1.2, 1.2):
        for k in range(3): cp('Barrel_01' if k % 2 else 'barrel_03', (x, 0, k*1.55), (0, 0, k), 2.0)
    # torso (crates/trash cans/bags)
    for x, z, n in [(-1.1, 4.8, 'metal_trash_can'), (1.1, 4.8, 'wooden_crate_01'), (0, 5.9, 'cardboard_box_01'), (-.9, 6.7, 'trashbag'), (.9, 6.7, 'trashbag'), (0, 4.6, 'utility_box_01')]:
        cp(n, (x, 0, z), (0, 0, x), 3.0 if n != 'metal_trash_can' else 2.0)
    # arms (tyres)
    for sx in (-1, 1):
        for k in range(4): cp('old_tyre', (sx*(2.3+k*.25), -.1, 6.6-k*1.0), (math.pi/2, 0, 0), 2.6)
    # head TV
    cp('Television_01', (0, -.1, 8.1), (0, 0, 0), 4.5)
    W['collparts'] = parts
    W['collface'] = plane(1.6, 1.2, mat('#ffffff', .4, 4, img=img('coll', f_coll), key='ab_coll'), (0, 0, 0), name='pl_coll')
    # pixel pool reused
    W['px'] = []; cols = ['#8aff60', '#ffd23f', '#ff7a20', '#ffffff', '#c0c0c0', '#6ad0ff']
    for i in range(80):
        o = box(.25, .25, .25, mat(cols[i % 6], .4, 4, key=f'pxa{i%6}'), (0, 0, -50), bev=.05, name='px'); W['px'].append(o)
    W['hdri'] = {}
    return W
def set_hdri(name, strength=1.0, rot=0.0):
    wd = bpy.context.scene.world; nt = wd.node_tree
    E = nt.nodes.get('ENV')
    if E is None:
        E = nt.nodes.new('ShaderNodeTexEnvironment'); E.name = 'ENV'; mp = nt.nodes.new('ShaderNodeMapping'); mp.name = 'ENVMAP'; tc = nt.nodes.new('ShaderNodeTexCoord')
        nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], E.inputs['Vector']); nt.links.new(E.outputs['Color'], W['bg'].inputs['Color'])
    p = os.path.join(PH, 'hdri', name+'.hdr'); E.image = bpy.data.images.load(p, check_existing=True)
    nt.nodes['ENVMAP'].inputs['Rotation'].default_value[2] = rot; W['bg'].inputs['Strength'].default_value = strength
