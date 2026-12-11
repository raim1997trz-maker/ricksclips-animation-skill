"""Stage the 40 shots in the one Everest world and render a plate per shot (and per character state).
  python3 shots3d.py --shots 1,3,6 --res 50 --samples 16      (res = % of 1188x2112)
Characters are the RicksClips puppets as cards IN the 3D scene (lit by the scene, casting shadows), pre-shaded with the scene's key light."""
import sys, os, math, json, time, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy
from mathutils import Vector, Euler, Matrix
from blender_look import look, lights as LT, render as R, scatter as S, materials as M
import world, props, props2
from PIL import Image

BUILD = os.path.dirname(HERE)
META = json.load(open(os.path.join(BUILD, 'chars/out/meta.json')))
PRESET = {'morning': 'morning', 'day': 'day', 'afternoon': 'day', 'darkening': 'storm', 'storm': 'storm', 'dusk': 'dusk', 'night': 'night', 'dawn': 'morning', 'golden': 'golden'}
# direction TOWARD the sun. Cameras mostly look south (-Y) at the peaks, so the key sits behind camera-left/right (+Y) to light faces;
# golden/dusk stay low and to the side (the payoff backlight is shot 39 only)
KEYDIR = {'day': (-.6, .5, .62), 'afternoon': (-.75, .35, .45), 'morning': (.85, .3, .3), 'dusk': (-.95, .05, .16), 'night': (-.5, .55, .6), 'storm': (.4, .5, .55), 'golden': (-.85, .25, .2), 'dawn': (.8, .35, .25)}
H = world.summit_height
RNG = random.Random(9)


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)
    M._cache.clear(); M._imgs.clear(); world._mm.clear(); S.TALLY.clear()


def g(x, y, dz=0.0):
    return (x, y, H(x, y) + dz)


# ------------------------------------------------------------------ character cards
def shaded_card_png(job, key_dir, cam, preset):
    """bake the scene light into the puppet: crescent on the side away from the key, rim on the lit side (relight.py)"""
    sys.path.insert(0, BUILD)
    import relight
    m = META[job]; im = Image.open(os.path.join(BUILD, m['file'])).convert('RGBA')
    right = cam.matrix_world.to_3x3() @ Vector((1, 0, 0)); fwd = cam.matrix_world.to_3x3() @ Vector((0, 0, -1))
    kd = Vector(key_dir).normalized()
    sx = kd.dot(right); sy = -kd.z; back = kd.dot(fwd) > .35            # key behind the subject = backlit
    p = look.PRESETS[preset]; col = tuple(min(1, c) for c in p['key'][1]); amb = tuple(min(1, c) for c in p['fill'][1])
    hpx = (m['ground'] - m['headY'] + m['headR']) * m['scale']
    cx, cy = m['cx'] * m['scale'], (m['ground'] + m['yoff']) * m['scale'] - hpx * .55
    L = dict(pos=(cx + sx * 5000, cy + sy * 5000), col=col, amb=amb, strength=.85 if preset not in ('night', 'storm') else .6, backlit=back)
    lay, met = relight.relight_char(im, L, (cx, cy), hpx, boost=1.2)
    out = os.path.join(HERE, 'out', 'cards'); os.makedirs(out, exist_ok=True)
    f = os.path.join(out, '%s_%s.png' % (job, preset)); lay.save(f); return f


def card(sc, job, loc, cam, height=1.75, key_dir=(0, -1, 1), preset='day', lit=.35):
    m = META[job]; png = shaded_card_png(job, key_dir, cam, preset)
    W_, H_ = Image.open(png).size
    hpx = (m['ground'] - m['headY'] + m['headR']) * m['scale']; mpx = height / hpx
    sole = (m['ground'] + m['yoff']) * m['scale']
    mat = bpy.data.materials.new('Card_' + job); mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear(); L = nt.links.new
    o = nt.nodes.new('ShaderNodeOutputMaterial'); it = nt.nodes.new('ShaderNodeTexImage'); it.image = bpy.data.images.load(png); it.interpolation = 'Cubic'
    e = nt.nodes.new('ShaderNodeEmission'); L(it.outputs[0], e.inputs[0]); p = nt.nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value = .9; L(it.outputs[0], p.inputs['Base Color'])
    h = nt.nodes.new('ShaderNodeMixShader'); h.inputs[0].default_value = 1 - lit; L(p.outputs[0], h.inputs[1]); L(e.outputs[0], h.inputs[2])
    am = nt.nodes.new('ShaderNodeMapRange'); am.clamp = True; L(it.outputs[1], am.inputs[0]); am.inputs[1].default_value = .45; am.inputs[2].default_value = .9
    t = nt.nodes.new('ShaderNodeBsdfTransparent'); a = nt.nodes.new('ShaderNodeMixShader'); L(am.outputs[0], a.inputs[0]); L(t.outputs[0], a.inputs[1]); L(h.outputs[0], a.inputs[2]); L(a.outputs[0], o.inputs[0])
    mat.surface_render_method = 'DITHERED'
    try:
        mat.use_transparent_shadow = True
    except Exception:
        pass
    ob = LT.plane(sc, 'Card_' + job, mat, W_ * mpx, H_ * mpx, loc, z0=-(H_ - sole) * mpx)
    c = ob.constraints.new('LOCKED_TRACK'); c.target = cam; c.track_axis = 'TRACK_NEGATIVE_Y'; c.lock_axis = 'LOCK_Z'
    ob['job'] = job; ob['height'] = height; ob['head_z'] = height - (m['headR'] * m['scale'] * mpx); ob['head_r'] = m['headR'] * m['scale'] * mpx
    return ob


# ------------------------------------------------------------------ locations
def summit(sc, preset, **kw):
    return world.build_summit(sc, preset, **kw)


def icefall(sc, preset):
    """Khumbu icefall: a crevasse between two blue-white ice walls, an aluminium ladder lashed across, seracs, fixed ropes"""
    ice = M.get('ice', color=(160, 210, 236)); snow = M.get('snow'); deep = M.get('ice', color=(40, 90, 150), rough=.2)
    rng = random.Random(3)
    for side in (-1, 1):
        f = lambda x, y, sd=side: .5 * world.noise.noise(Vector((x * .08, y * .08, sd))) + .15 * world.noise.noise(Vector((x * .4, y * .4, sd + 2))) + max(0, abs(y) - 6) * .18
        o = world.terrain(sc, size=60, n=150, func=f, mat_snow=snow, mat_rock=ice, name='IceSide', wexp=1.0)
        o.scale = (1, .5, 1); o.location = (0, side * 16.1, 0)
    ser = S.MB('seracs', [ice, snow])
    for i in range(26):
        x = rng.uniform(-28, 28); side = rng.choice((-1, 1)); y = side * rng.uniform(4, 26)
        props.rock_into(ser, (x, y, 0), (rng.uniform(1.5, 4), rng.uniform(1.5, 3), rng.uniform(2.5, 7)), 0, rng, jag=.5)
        ser.ico((x, y, rng.uniform(2.5, 6)), rng.uniform(1.0, 2.0), 1, 2, sq=(1.4, 1.2, .35))
    S.place(sc, ser.mesh(), (0, 0, 0), kind='seracs')
    gap = S.MB('gap', [deep]); gap.box((0, 0, -20), (80, 2.4, 1)); S.place(sc, gap.mesh(), (0, 0, 0), kind='crevasse floor')
    for side in (-1, 1):
        gw = S.MB('gapwall', [ice]); gw.box((0, side * 1.05, -18), (80, .2, 36)); S.place(sc, gw.mesh(), (0, 0, 0), kind='crevasse wall')
    al = M.get('steel', color=(200, 204, 210)); rope = M.get('rope', color=(220, 60, 40)); rope2 = M.get('rope', color=(40, 120, 210))
    lad = S.MB('ladder', [al, rope, rope2])
    for sx in (-.22, .22):
        lad.box((sx, 0, 0), (.04, 3.6, .07), 0)
    for k in range(13):
        lad.rod((-.22, -1.75 + k * .29, 0), (.22, -1.75 + k * .29, 0), .012, 0, 6)
    for y in (-.6, .6):
        for sx in (-.22, .22):
            for k in range(5):
                lad.rod((sx - .02, y - .05 + k * .025, -.03), (sx + .02, y - .05 + k * .025, .03), .006, 1, 4)
    for sx in (-.45, .45):
        lad.rod((sx, -4, .9), (sx, 4, .95), .008, 2, 4)
        for y in (-3.5, 3.5):
            lad.rod((sx, y, -.1), (sx, y, .95), .015, 0, 6)
    S.place(sc, lad.mesh(), (0, 0, .03), kind='ladder')
    world.sky_clouds(sc, preset, n=8, dist=1500, zmin=100, zmax=600)
    return {}


# ------------------------------------------------------------------ shot table
# cam: (pos, target, lens, focus, fstop). chars: (job, x, y, height[, dz]). Positions in the summit layout (cart at 0,0 facing +Y).
SIGN = {6: ['HOT DOGS', '$5'], 5: ['RENT:', '1 O2 TANK', '/ HOUR'], 10: ['HOT DOGS', '~$5~', ('$400', 'red')], 34: ['~HOT~ LUKEWARM', 'DOGS', ('$400', 'red')],
        28: ['AIR:', '1/3'], 38: ['TIBET', '->'], 1: ['HOT DOGS', '$5'], 11: ['HOT DOGS', ('$400', 'red')], 20: ['HOT DOGS', ('$400', 'red')], 21: ['HOT DOGS', ('$400', 'red')]}


def shot_spec(sid):
    s = {}
    if sid in (1, 11, 20, 21, 24):
        s = dict(loc='summit', cam=((-1.9, 5.6, 1.5), (-.4, 0, .95), 24, 5.6, 5.6))
        s['chars'] = {1: [('s01_0', -1.25, 1.05, 1.75)], 11: [('s11_0', -1.65, 1.6, 1.7), ('s11_1', -.9, 1.15, 1.75)],
                      20: [('s20_0', -1.2, 1.1, 1.75)], 21: [('s21_0', .1, 1.45, 1.8), ('s21_1', -1.0, 1.2, 1.75)], 24: [('s24_0', -1.2, 1.1, 1.75)]}[sid]
    elif sid in (2, 23):
        s = dict(loc='summit', cam=((-8, -19, 4.5), (0, 0, .6), 28, 21, 11))
    elif sid == 3:
        s = dict(loc='summit', cam=((-.4, -2.6, H(-.4, -2.6) + 1.7), (.55, -9, H(.55, -9) + 1.0), 26, 6, 5.6),
                 chars=[('s03_0', .8, -6.2, 1.72), ('s03_1', .6, -8.0, 1.72), ('s03_2', .15, -9.9, 1.72), ('s03_3', -.3, -11.8, 1.72)])
    elif sid in (4, 12):
        x, y = (.5, -6.5) if sid == 4 else (-1.6, 2.3)
        s = dict(loc='summit', cam=((x + .3, y + (2.2 if sid == 12 else -2.2), H(x, y) + 1.45), (x, y, H(x, y) + 1.25), 45, 2.2, 2.0),
                 chars=[('s%02d_0' % sid, x, y, 1.72)])
    elif sid in (5, 6, 10, 34):
        s = dict(loc='summit', cam=((-1.1, 3.3, 1.55), (-1.95, .7, 1.2), 32, 2.8, 2.8))
        if sid == 5:
            s['chars'] = [('s05_0', -1.15, .85, 1.75)]; s['cam'] = ((-.6, 3.0, 1.5), (-1.6, .7, 1.2), 32, 2.4, 2.8)
    elif sid in (7,):
        s = dict(loc='summit', cam=((1.2, -9.5, H(1.2, -9.5) + .35), (.7, -6.5, H(.7, -6.5) + 1.6), 22, 3.0, 4), chars=[('s07_0', .7, -6.5, 1.72)], key=(.15, 1, .35))
    elif sid == 8:
        s = dict(loc='icefall', cam=((-.4, -4.6, 1.9), (0, .2, .4), 26, 4.5, 5.6), chars=[('s08_0', 0, -.4, 1.72, .03)])
    elif sid == 9:
        s = dict(loc='summit', cam=((-1.1, 1.6, 2.6), (-1.0, 1.2, 0), 30, 2.4, 5.6), sack=True)
    elif sid == 13:
        s = dict(loc='summit', cam=((1.0, -9.0, H(1, -9) + .25), (.6, -5.5, H(.6, -5.5) + 1.2), 24, 3.6, 5.6), chars=[('s13_0', .6, -5.2, 1.72)])
    elif sid == 14:
        s = dict(loc='summit', cam=((.6, 4.6, .5), (.6, 2.75, .33), 45, 1.85, 4), baro=((.6, 2.75, .32), 253))
    elif sid in (15,):
        s = dict(loc='summit', cam=((-2.95, 3.7, 1.5), (-1.95, 1.8, 1.0), 28, 2.2, 2.8), pot=((-2.1, 2.2), 'calm', None), chars=[('s15_0', -1.75, 1.35, 1.7)])
    elif sid in (16, 17, 18, 32, 35, 40, 26):
        x, y = {16: (-1.5, 2.2), 17: (-1.4, 1.6), 18: (-1.4, 1.9), 32: (-1.3, 1.7), 35: (-1.4, 1.9), 40: (-.4, 2.6), 26: (-.95, 2.15)}[sid]
        s = dict(loc='summit', cam=((x + .2, y + 2.3, H(x, y) + 1.4), (x, y, H(x, y) + 1.2), 42, 2.3, 2.2), chars=[('s%02d_0' % sid, x, y, 1.75)])
        if sid == 26:
            s['baro_post'] = ((-.3, 2.0), 253)
            s['cam'] = ((-.75, 4.4, 1.45), (-.65, 2.0, 1.2), 28, 2.4, 4)
        if sid == 40:
            s['crater'] = True
    elif sid == 19:
        s = dict(loc='summit', cam=((-1.8, 3.15, .75), (-1.8, 2.6, .02), 40, .75, 2.8), clip=((-1.8, 2.6), ['PERMIT  X', 'LICENSE  X', 'MUSTARD  X']))
    elif sid == 22:
        s = dict(loc='summit', cam=((-1.4, 3.2, 1.2), (-1.4, 2.4, 1.15), 60, .8, 2.0), shatter=(-1.4, 2.4, 1.15))
    elif sid == 25:
        s = dict(loc='summit', cam=((-2.8, 5.3, 1.55), (-1.2, 1.4, 1.1), 24, 4.0, 5.6), chars=[('s25_0', -1.3, 1.6, 1.72)])
    elif sid == 27:
        s = dict(loc='summit', cam=((-.85, 5.6, 1.15), (-.85, 2.6, .85), 30, 3.0, 4), tubes=(-.5, 2.6), chars=[('s26_0', -1.2, 2.45, 1.75)])
    elif sid == 28:
        s = dict(loc='summit', cam=((-1.3, 2.6, 1.1), (-1.95, .7, .9), 32, 2.0, 2.8), balloon=(-1.55, 1.05))
    elif sid in (29, 30, 31, 33):
        pz = (-2.1, 2.2)
        if sid == 29:
            s = dict(loc='summit', cam=((pz[0], pz[1] + .05, 1.6), (pz[0], pz[1], .5), 35, 1.0, 4), pot=(pz, 'boil', 72))
        elif sid == 30:
            s = dict(loc='summit', cam=((pz[0] + .3, pz[1] + .9, .9), (pz[0] + .1, pz[1] - .02, .62), 45, .95, 4), pot=(pz, 'boil', 72))
        else:
            s = dict(loc='summit', cam=((pz[0], pz[1] + .9, 1.05), (pz[0], pz[1], .62), 40, .9, 2.8), pot=(pz, 'calm', None), saus='s%02d_0' % sid)
    elif sid == 36:
        s = dict(loc='summit', cam=((1.7, 2.45, .85), (1.3, 1.3, .45), 40, 1.25, 4), valve=True)
    elif sid == 37:
        s = dict(loc='summit', cam=((-6, 13, 2.0), (0, 0, 3), 22, 14, 8), boom=True, nocart=True)
    elif sid == 38:
        s = dict(loc='summit', cam=((-5, 9, 2.6), (2.2, -6, 4.0), 28, 18, 8), flying=True, nocart=True)
    elif sid == 39:
        s = dict(loc='summit', cam=((.4, 7.0, 1.4), (0, 0, .8), 24, 4.0, 5.6), crater=True, chars=[('s39_0', .1, 3.1, 1.75)])
    elif sid == 31 or sid == 33:
        pass
    if s.get('chars') and sid not in (37,):
        pos, tgt, lens, focus, fstop = s['cam']; d = Vector(pos) - Vector(tgt)
        F = 1.32 if (lens >= 40 or d.length < 3) else 1.2
        np_ = Vector(tgt) + d * F
        s['cam'] = (tuple(np_), tgt, lens, focus * F, fstop)
    return s


def build(sid, light, preset):
    sc = bpy.context.scene
    spec = shot_spec(sid)
    kd = spec.get('key') or KEYDIR.get(light, (-.5, -.4, .6))
    look.apply_look(sc, preset, key_dir=kd, samples=16)
    if spec['loc'] == 'icefall':
        icefall(sc, preset)
    else:
        crater_ = spec.get('crater', False)
        info = summit(sc, preset, cart=not spec.get('nocart') and not crater_, sign_lines=SIGN.get(sid, ['HOT DOGS', '$5']) if not crater_ and not spec.get('nocart') else None, crater=crater_)
        if crater_:
            S.place(sc, props2.crater(random.Random(2)), (0, 0, H(0, 0) - .05), kind='crater')
    pos, tgt, lens, focus, fstop = spec['cam']
    cam = R.camera(sc, pos, tgt, lens=lens, focus=focus, fstop=fstop); cam.data.clip_end = 400000
    if preset == 'night':
        LT.moon(sc, (-.5, -.8, .35))
    if spec.get('sack'):
        S.place(sc, props2.sack(), g(-1.0, 1.2), rz=.4, kind='sack')
    if spec.get('baro'):
        (p, val) = spec['baro']; S.place(sc, props2.barometer(val), (p[0], p[1], H(p[0], p[1]) + p[2]), rz=math.pi, kind='barometer')
    if spec.get('baro_post'):
        (p, val) = spec['baro_post']; post = S.MB('post', [M.get('wood_grain')]); post.box((0, -.07, .7), (.1, .08, 1.45)); S.place(sc, post.mesh(), g(*p), kind='post')
        S.place(sc, props2.barometer(val), g(p[0], p[1] + .02, 1.25), s=1.4, rz=math.pi, kind='barometer')
        LT.practical(sc, g(p[0] + .4, p[1] + .8, 1.6), rgb=(1, .95, .8), energy=60, radius=.05)
    if spec.get('pot'):
        (p, water, th) = spec['pot']; me, pinfo = props2.stove_pot(water, 0 if spec.get('saus') else 5, th); S.place(sc, me, g(*p), kind='pot')
        spec['_pot'] = (g(*p), pinfo, water)
        LT.practical(sc, g(p[0], p[1], .3), rgb=(.5, .6, 1), energy=25, radius=.05)
        if spec.get('saus'):
            for k, dx in enumerate((-.1, 0, .1) if spec['saus'] == 's31_0' else (0,)):
                hs = .26 if spec['saus'] == 's31_0' else .36; loc = g(p[0] + dx, p[1] + .02 * k, pinfo['water_z'] - .1)
                if NOCHARS:
                    spec.setdefault('anchors', []).append((spec['saus'] + ('~%d' % k if k else ''), tuple(loc), hs)); continue
                card(sc, spec['saus'], loc, cam, height=hs, key_dir=kd, preset=preset, lit=.5)
    if spec.get('clip'):
        (p, lines) = spec['clip']; S.place(sc, props2.clipboard(lines), g(p[0], p[1], .01), rz=math.pi + .15, kind='clipboard')
    if spec.get('tubes'):
        p = spec['tubes']; S.place(sc, props2.mercury_tubes(), g(p[0], p[1], 0), rz=math.pi, s=1.5, kind='tubes')
    if spec.get('balloon'):
        p = spec['balloon']; S.place(sc, props2.balloon_sad(), g(p[0], p[1], 0), rz=.6, kind='balloon')
    if spec.get('shatter'):
        x, y, z = spec['shatter']; mb = S.MB('fz', [M.get('sausage', color=(220, 200, 200)), M.get('ice')])
        props.sausage_into(mb, (0, 0, 0), .2, .022, 0, rot=(0, .4, .3)); spec['_dog'] = S.place(sc, mb.mesh(), (x, y, z), kind='frozen dog')
        spec['_shards'] = S.place(sc, props2.ice_shards(random.Random(5)), (x, y, z), kind='ice shards')
    if sid == 34:
        LT.practical(sc, g(-1.3, 2.2, 1.9), rgb=(1, .85, .6), energy=90, radius=.08)
    if spec.get('valve'):
        spec['_valve'] = S.place(sc, props2.propane_valve(), g(1.3, 1.3, .25), rz=math.pi, kind='valve'); LT.practical(sc, g(1.6, 2.0, .9), rgb=(1, .45, .2), energy=15, radius=.05)
    if spec.get('boom'):
        spec['_boom'] = S.place(sc, props2.explosion(random.Random(6), 1.4), (0, 0, 0), kind='explosion'); LT.practical(sc, (0, 5, 4), rgb=(1, .5, .15), energy=25000, radius=2)
        spec['_boomlight'] = [o for o in sc.objects if o.type == 'LIGHT'][-1]
    if spec.get('flying'):
        me, _ = props.build_cart(); spec['_cart'] = S.place(sc, me, (4, -9, 5.5), rx=.6, ry=.9, rz=2.2, kind='flying cart')
        if ANIM:
            rr = random.Random(3); spec['_puffs'] = []
            for i in range(26):
                u = i / 25; pt = FLY(u)
                spec['_puffs'].append((u, S.place(sc, props2.smoke_trail(rr, [(0, 0, 0)]), pt, s=.5 + 1.6 * (1 - u), kind='smoke')))
        else:
            S.place(sc, props2.smoke_trail(random.Random(3), [(4 - i * .38, -9 + i * .85, 5.0 - i * .42) for i in range(11)]), (0, 0, 0), kind='smoke')
        S.place(sc, world.wood_sign(SIGN[38]), g(-3.0, 4.0, -.05), rz=math.pi - .6, kind='sign')
    cp = Vector(pos)
    for o in list(sc.objects):
        if o.get('kind') == 'prayer flags' and o.get('a') is not None:
            a, b = Vector(o['a']), Vector(o['b']); ab = b - a; t = max(0, min(1, (cp - a).dot(ab) / ab.length_squared)); d = (a + ab * t - cp).length
            if d < max(2.5, .9 * (Vector(tgt) - cp).length):
                bpy.data.objects.remove(o, do_unlink=True)
    for c in spec.get('chars', []):
        job, x, y, hh = c[:4]; dz = c[4] if len(c) > 4 else 0
        if job not in META:
            continue
        z = (H(x, y) if spec['loc'] == 'summit' else 0) + dz
        if NOCHARS:
            spec.setdefault('anchors', []).append((job, (x, y, z), hh)); continue
        card(sc, job, (x, y, z), cam, height=hh, key_dir=kd, preset=preset)
    return sc, cam, spec


NOCHARS = '--nochars' in sys.argv
ANIM = '--anim' in sys.argv
IDONLY = '--idonly' in sys.argv
FLY = lambda u: (0.6 + 6.5 * u, -1.0 - 14 * u, 1.2 + 9 * u - 3.5 * u * u)     # the cart's flight path (shot 38)
ONLY_ANCHORS = '--anchors-only' in sys.argv


def anchors(sc, cam, spec, kd):
    """screen data for 2D animated puppets: feet pixel, pixel height of the figure, camera distance, key light in screen space"""
    from bpy_extras.object_utils import world_to_camera_view
    Wc, Hc = 1188, 2112; out = {}
    right = cam.matrix_world.to_3x3() @ Vector((1, 0, 0)); fwd = cam.matrix_world.to_3x3() @ Vector((0, 0, -1))
    k = Vector(kd).normalized()
    for job, loc, hh in spec.get('anchors', []):
        p0 = Vector(loc); p1 = p0 + Vector((0, 0, hh))
        a = world_to_camera_view(sc, cam, p0); b = world_to_camera_view(sc, cam, p1)
        out[job] = dict(feet=(a.x * Wc, (1 - a.y) * Hc), h_px=(b.y - a.y) * Hc,
                        dist=(p0 - cam.location).dot(fwd), key=(k.dot(right), -k.z), backlit=k.dot(fwd) > .35, height_m=hh)
    return out


def depth_pass(sc, path):
    """camera-depth PNG16 (1 sample, no DOF, all surfaces emit view-Z/100 m, raw view transform) for occluding the 2D puppets"""
    m = bpy.data.materials.new('ZDepth'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    o = nt.nodes.new('ShaderNodeOutputMaterial'); cd = nt.nodes.new('ShaderNodeCameraData'); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .01
    oi = nt.nodes.new('ShaderNodeObjectInfo'); cb = nt.nodes.new('ShaderNodeCombineXYZ')           # R = per-object id (ink), G = view depth / 100 m
    e = nt.nodes.new('ShaderNodeEmission'); L(cd.outputs['View Z Depth'], mu.inputs[0]); L(oi.outputs['Random'], cb.inputs[0]); L(mu.outputs[0], cb.inputs[1]); L(cb.outputs[0], e.inputs[0]); L(e.outputs[0], o.inputs[0])
    vl = bpy.context.view_layer; old = dict(ov=vl.material_override, smp=sc.eevee.taa_render_samples, dof=sc.camera.data.dof.use_dof, world=sc.world,
        vt=sc.view_settings.view_transform, look=sc.view_settings.look, ex=sc.view_settings.exposure, ga=sc.view_settings.gamma, ft=sc.render.film_transparent, comp=sc.render.use_compositing)
    vl.material_override = m; sc.eevee.taa_render_samples = 1; sc.camera.data.dof.use_dof = False; sc.world = None
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
    sc.render.film_transparent = True; sc.render.use_compositing = False
    st = sc.render.image_settings; st.color_mode = 'RGBA'; st.color_depth = '16'
    sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
    vl.material_override = old['ov']; sc.eevee.taa_render_samples = old['smp']; sc.camera.data.dof.use_dof = old['dof']; sc.world = old['world']
    sc.view_settings.view_transform = old['vt']; sc.view_settings.look = old['look']; sc.view_settings.exposure = old['ex']; sc.view_settings.gamma = old['ga']
    sc.render.film_transparent = old['ft']; sc.render.use_compositing = old['comp']; st.color_depth = '8'; st.color_mode = 'RGB'


def anim_setup(sc, spec, sid):
    """moving 3D props for the shot: returns upd(u, t) (u = 0..1 over the shot, t = seconds) or None"""
    ups = []
    if spec.get('_boom'):
        o, L = spec['_boom'], spec['_boomlight']; e0 = L.data.energy
        def f(u, t):
            k = .12 + 1.05 * (1 - (1 - min(1, u / .55)) ** 3) + .12 * max(0, u - .55)      # fireball blooms out fast, keeps growing slowly
            o.scale = (k * 1.0, k * 1.0, k * (.9 + .25 * u)); o.rotation_euler[2] = .4 * u
            L.data.energy = e0 * (1.6 - 1.0 * u) * (1 + .15 * math.sin(t * 40))
        ups.append(f)
    if spec.get('_cart'):
        o = spec['_cart']; puffs = spec.get('_puffs', [])
        def f(u, t):
            o.location = FLY(.15 + .85 * u); o.rotation_euler = (.6 + 2.4 * u, .9 + 1.1 * u, 2.2 + 3.2 * u)
            for (pu, po) in puffs:
                po.hide_render = pu > .15 + .85 * u - .03
                po.scale = (.3 + .6 * max(0, (.15 + .85 * u) - pu),) * 3
        ups.append(f)
    if spec.get('_dog'):
        d, sh = spec['_dog'], spec['_shards']; d0 = d.location.copy()
        def f(u, t):
            d.location = d0 + Vector((-.04 * u, 0, -.03 * u * u)); d.rotation_euler = (0, 0, -.5 * u)
            k = .55 + .7 * (1 - (1 - u) ** 2); sh.scale = (k, k, k); sh.rotation_euler = (u * 1.5, u * .7, u)
        ups.append(f)
    if spec.get('_valve'):
        v = spec['_valve']; v0 = v.location.copy(); rr = random.Random(4)
        def f(u, t):
            a = .004 + .02 * u * u
            v.location = v0 + Vector((rr.uniform(-a, a), rr.uniform(-a, a), rr.uniform(0, a)))
        ups.append(f)
    if spec.get('_pot'):
        (loc, pinfo, water) = spec['_pot']; wz = pinfo['water_z']; R_ = pinfo['R'] - .03; rr = random.Random(7)
        boil = water == 'boil'
        bm = M.get('water', color=(170, 210, 230)); stm = M.get('matte', color=(235, 240, 248), rough=1)
        bubs = []
        for i in range(26 if boil else 7):
            a = rr.uniform(0, 6.28); r = R_ * math.sqrt(rr.random()); mb = S.MB('bub', [bm]); mb.sph((0, 0, 0), (1, 1, .7), 0, 10, 6)
            o = S.place(sc, mb.mesh(), (loc[0] + r * math.cos(a), loc[1] + r * math.sin(a), wz + .004), s=.001, kind='bubble')
            bubs.append((o, rr.uniform(0, 1), rr.uniform(.012, .03) * (1 if boil else .6), rr.uniform(1.6, 3.2) * (1 if boil else .4)))
        steam = []
        for i in range(12 if boil else 5):
            mb = S.MB('steam', [stm]); mb.ico((0, 0, 0), 1, 0, 2)
            o = S.place(sc, mb.mesh(), (loc[0] + rr.uniform(-.12, .12), loc[1] + rr.uniform(-.12, .12), wz + .1), s=.001, kind='steam')
            steam.append((o, rr.uniform(0, 1), o.location.copy()))
        def f(u, t):
            for o, ph, rad, sp in bubs:
                c = (t * sp + ph) % 1; k = rad * min(1, c / .8) * (0 if c > .92 else 1)
                o.scale = (k, k, k)
            for o, ph, l0 in steam:
                c = (t * .9 + ph) % 1; k = (.015 + .03 * c) * (1 - c) * 2.2 * (1 if boil else .5)
                o.location = l0 + Vector((.05 * math.sin(ph * 9 + t), 0, .18 * c)); o.scale = (k, k, k)
        ups.append(f)
    if not ups:
        return None
    return lambda u, t: [f(u, t) for f in ups]


def frame_qc(sc, cam, spec):
    """automatic frame checks (after templates/frame_checks): head cut by the frame edge, body cut by a side edge,
    geometry between the lens and the face, feet not on the ground. Returns list of fails + numbers."""
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); out = dict(fails=[], chars={})
    close = spec['cam'][2] >= 40 or (Vector(spec['cam'][0]) - Vector(spec['cam'][1])).length < 3
    for o in sc.objects:
        if not o.get('job'):
            continue
        base = o.matrix_world.translation; hz = o['head_z']; hr = o['head_r']
        head = base + Vector((0, 0, hz)); top = base + Vector((0, 0, hz + hr * 1.25)); feet = base
        ph, pt, pf = (world_to_camera_view(sc, cam, p) for p in (head, top, feet))
        head_in = 0 <= ph.x <= 1 and 0 <= ph.y <= 1 and ph.z > 0; top_in = pt.y <= 1.0
        side_l = world_to_camera_view(sc, cam, base + cam.matrix_world.to_3x3() @ Vector((-hr, 0, 0)) + Vector((0, 0, hz)))
        side_r = world_to_camera_view(sc, cam, base + cam.matrix_world.to_3x3() @ Vector((hr, 0, 0)) + Vector((0, 0, hz)))
        # occlusion: rays from the lens to 5 points on the face
        blocked = 0
        for d in ((0, 0), (.4, 0), (-.4, 0), (0, .3), (0, -.3)):
            p = head + cam.matrix_world.to_3x3() @ Vector((d[0] * hr, d[1] * hr, 0)); v = p - cam.location
            hit, loc, nrm, idx, ob, mx = sc.ray_cast(dg, cam.location, v.normalized(), distance=v.length - hr * .6)
            if hit and ob is not None and not ob.get('job') and not ob.name.startswith('Air'):
                blocked += 1
        g_ = H(base.x, base.y) if spec['loc'] == 'summit' else base.z
        rec = dict(head=(round(ph.x, 3), round(ph.y, 3)), head_in=head_in, hat_in=top_in, face_blocked=blocked, feet_y=round(pf.y, 3))
        out['chars'][o['job']] = rec
        if not head_in:
            out['fails'].append('%s head outside frame' % o['job'])
        elif close and not (.12 <= ph.x <= .88):
            out['fails'].append('%s face half out of frame (x=%.2f)' % (o['job'], ph.x))
        elif not top_in and not close:
            out['fails'].append('%s hat cut by the top edge' % o['job'])
        if (side_l.x < -.02 or side_r.x > 1.02) and not close:
            out['fails'].append('%s head cut by a side edge' % o['job'])
        if blocked >= 3:
            out['fails'].append('%s face blocked by geometry (%d/5 rays)' % (o['job'], blocked))
        if spec['loc'] == 'summit' and abs(base.z - g_) > .25 and not (len(spec.get('chars', [[]])[0]) > 4):
            out['fails'].append('%s feet not on the ground (%.2f m)' % (o['job'], base.z - g_))
    return out


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    arg = lambda k, d: argv[argv.index(k) + 1] if k in argv else d
    sys.path.insert(0, BUILD)
    from shots import SHOTS
    want = [int(x) for x in arg('--shots', ','.join(str(s['id']) for s in SHOTS)).split(',')]
    res = int(arg('--res', '50')); smp = int(arg('--samples', '16')); outd = arg('--out', os.path.join(HERE, 'plates'))
    os.makedirs(outd, exist_ok=True); log = {}
    for s in SHOTS:
        if s['id'] not in want:
            continue
        reset(); t = time.time()
        light = s['light']; preset = PRESET[light]
        sc, cam, spec = build(s['id'], light, preset)
        sc.eevee.taa_render_samples = smp
        sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1188, 2112, res
        qc = frame_qc(sc, cam, spec)
        if ANIM:
            upd = anim_setup(sc, spec, s['id'])
            if upd is None:
                continue
            tl = {a: (b, c) for a, b, c in json.load(open(os.path.join(BUILD, 'timeline.json')))['segs']}; a0, b0 = tl[s['id']]
            AF = float(os.environ.get('ANIM_FPS', '15')); nf = int(math.ceil((b0 - a0) * AF)) + 1; d = os.path.join(outd, '%02d' % s['id']); os.makedirs(d, exist_ok=True); sec = 0
            for i in range(nf):
                upd(i / max(1, nf - 1), i / AF); sec += R.still(sc, os.path.join(d, '%04d.png' % i)); depth_pass(sc, os.path.join(d, '%04d_depth.png' % i))
            log[s['id']] = dict(frames=nf, render=round(sec, 1), preset=preset); print('anim', s['id'], log[s['id']], flush=True)
            json.dump(log, open(os.path.join(outd, 'log_%d.json' % os.getpid()), 'w'), indent=1)
            continue
        f = os.path.join(outd, '%02d.png' % s['id']); sec = 0 if (ONLY_ANCHORS or IDONLY) else R.still(sc, f)
        log[s['id']] = dict(build=round(time.time() - t - sec, 1), render=sec, tally=S.TALLY.report()['instances'], qc=qc)
        if NOCHARS:
            log[s['id']]['anchors'] = anchors(sc, cam, spec, spec.get('key') or KEYDIR.get(light, (-.5, -.4, .6)))
            log[s['id']]['preset'] = preset
            if not ONLY_ANCHORS:
                depth_pass(sc, os.path.join(outd, '%02d_depth.png' % s['id']))
        alts = [o for o in sc.objects if o.get('job') and o['job'] + '_alt' in META]
        if alts:   # second state of the same frame (face change / after the hit)
            for o in alts:
                job = o['job'] + '_alt'; mat = o.data.materials[0]; it = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE')
                it.image = bpy.data.images.load(shaded_card_png(job, spec.get('key') or KEYDIR.get(light, (-.5, -.4, .6)), cam, preset))
                if s['id'] == 21:
                    o.rotation_euler[1] = -.35   # knocked sideways by the slap
            R.still(sc, os.path.join(outd, '%02d_alt.png' % s['id']))
        print('shot', s['id'], log[s['id']], flush=True)
        json.dump(log, open(os.path.join(outd, 'log_%d.json' % os.getpid()), 'w'), indent=1)
    json.dump(log, open(os.path.join(outd, 'log_%d.json' % os.getpid()), 'w'), indent=1)


if __name__ == '__main__':
    main()
