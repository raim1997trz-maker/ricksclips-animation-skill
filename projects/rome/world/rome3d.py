"""Stage the 11 Rome scenes and render plates WITHOUT characters + anchors (+ named prop points) + id/depth pass,
and 3D prop animation (windows / loops).
  python3 rome3d.py --scenes 1,2 --res 50 --samples 16 --out plates
  python3 rome3d.py --scenes 1 --anim --res 45 --samples 8 --out plates_anim"""
import sys, os, math, json, time, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from mathutils import Vector
from blender_look import look, lights as LT, render as R, scatter as S, materials as M
import rome_world as W

BUILD = os.path.dirname(HERE)
ANIM = '--anim' in sys.argv
CW, CH = 1188, 2112


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)
    M._cache.clear(); M._imgs.clear(); S.TALLY.clear()


# chars: (job, x, y, z, height_m).  pts: named 3D points for hands/props.  anim: ('window', t0, t1, fps) | ('loop', n, period)
def scene_spec(sid):
    if sid == 1:
        return dict(set='street', preset='morning', key=(.75, -.55, .35), cam=((-1.3, -1.6, 1.55), (1.7, 4.4, 2.7), 24, 6.0, 5.6),
                    chars=[('r01_marcus', 1.95, 4.15, .2, 1.72), ('r01_neighbor', .35, 3.3, .2, 1.70)], pts=['window1', 'door1'], anim=('window', 1.9, 4.0, 10))
    if sid == 2:
        return dict(set='room', preset='interior', cam=((-.6, -3.6, .75), (-.6, 0, .15), 15, 3.4, 5.6),
                    chars=[('r02_marcus', -.35, -1.0, 0, 1.72), ('r02_landlord', .25, -.55, 0, 1.75)], pts=['doorway', 'firebucket', 'stairs_bottom'], anim=('window', 3.9, 4.7, 10))
    if sid == 3:
        return dict(set='room', preset='interior', cam=((.7, 4.4, 1.8), (-.45, .4, .75), 22, 3.9, 5.6), cut_back=True,
                    chars=[('r03_marcus', .15, 1.05, 0, 1.72), ('r03_landlord', -.45, .2, 0, 1.75)], pts=['stove', 'doorway', 'firebucket'], anim=('window', 1.0, 4.0, 8))
    if sid == 4:
        return dict(set='street', preset='day', cam=((1.7, 5.6, 1.6), (-1.5, 10.2, 1.15), 24, 5.5, 5.6),
                    chars=[('r04_vendor', -2.2, 10.35, .2, 1.75), ('r04_marcus', -.75, 9.8, .0, 1.72)], pts=['jars', 'counter'], anim=('loop', 8, 1.0))
    if sid == 5:
        return dict(set='street', preset='day', cam=((1.2, 6.9, 1.55), (-1.55, 10.2, 1.2), 28, 4.3, 5.6),
                    chars=[('r05_vendor', -2.2, 10.35, .2, 1.75), ('r05_marcus', -.8, 9.75, .0, 1.72)], pts=['jars', 'counter'], anim=('loop', 8, .8))
    if sid == 6:
        return dict(set='street', preset='day', cam=((-.75, 13.3, 1.55), (1.1, 17.4, 1.0), 24, 4.5, 5.6),
                    chars=[('r06_roman1', 2.25, 17.6, .2, 1.72), ('r06_neighbor', 1.0, 17.05, .0, 1.70), ('r06_marcus', .3, 17.45, .0, 1.72), ('r06_roman2', -.4, 17.85, .0, 1.72)],
                    pts=['measure', 'table'])
    if sid == 7:
        return dict(set='street', preset='day', key=(-.6, -.5, .62), cam=((1.7, 20.3, 1.6), (-1.25, 24.6, 1.0), 24, 5.2, 5.6),
                    chars=[('r07_fuller', -1.5, 24.5, .28, 1.72), ('r07_marcus', -.35, 23.55, .0, 1.72)], pts=['vat', 'jugs'])
    if sid == 8:
        return dict(set='street', preset='golden', cam=((-.35, 22.0, 1.7), (1.6, 27.9, 1.0), 24, 6.0, 5.6),
                    chars=[('r08_taxman', 2.5, 28.6, .2, 1.74), ('r08_fuller', 1.2, 27.2, .0, 1.72), ('r08_marcus', .35, 26.3, .0, 1.72)], pts=['pot'])
    if sid == 9:
        return dict(set='latrine', preset='interior', cam=((-.1, -3.3, 1.25), (-.1, 1.0, .72), 19, 4.4, 5.6),
                    chars=[('r09_roman1', -1.65, 1.1, 0, 1.72), ('r09_roman2', -.75, 1.1, 0, 1.72), ('r09_neighbor', .15, 1.1, 0, 1.70), ('r09_marcus', 1.05, 1.1, 0, 1.72)],
                    pts=['seats', 'sponges'])
    if sid == 10:
        return dict(set='baths', preset='interior', cam=((1.3, -2.1, 1.5), (-2.5, 1.3, .9), 24, 5.0, 5.6),
                    chars=[('r10_neighbor', -3.0, .62, 0, 1.70), ('r10_marcus', -2.3, .5, 0, 1.72)], pts=['bench', 'oil'], anim=('loop', 8, 1.6))
    if sid == 11:
        return dict(set='room', preset='night', cam=((-1.2, 1.15, 2.05), (.85, 1.2, .55), 14, 2.4, 5.6), landing=False, cut_front=True,
                    chars=[('r11_marcus', .9, 1.2, .5, 1.72)], pts=['bed', 'window'])


def build(sid):
    sc = bpy.context.scene; spec = scene_spec(sid); pre = spec['preset']
    look.apply_look(sc, pre, key_dir=spec.get('key'), samples=16)
    M_ = W.mats(); info = {}
    if spec['set'] == 'street':
        W.build_street(sc, M_, info)
    elif spec['set'] == 'room':
        W.build_room(sc, M_, info, night=pre == 'night', cut_back=spec.get('cut_back', False), landing=spec.get('landing', True), cut_front=spec.get('cut_front', False))
        if pre == 'night':
            LT.moon(sc, (.2, 1, .35)); LT.practical(sc, (.35, 2.9, 1.9), rgb=(.55, .65, 1.0), energy=110, radius=.3)
            LT.practical(sc, (.3, 1.2, 2.2), rgb=(.4, .5, .9), energy=12, radius=.3)
        else:
            LT.practical(sc, (.35, 2.6, 1.7), rgb=(1, .92, .78), energy=180, radius=.4)    # daylight through the window
            LT.practical(sc, (0, 1.0, 2.25), rgb=(1, .85, .65), energy=60, radius=.3)
            LT.practical(sc, (.8, -1.2, 2.2), rgb=(1, .8, .55), energy=90, radius=.3); LT.practical(sc, (-2.2, -1.0, 1.4), rgb=(1, .75, .5), energy=70, radius=.3)       # landing + stairwell lamps
    elif spec['set'] == 'latrine':
        W.build_latrine(sc, M_, info)
        LT.practical(sc, (0, -1.0, 2.8), rgb=(1, .88, .72), energy=250, radius=.6); LT.practical(sc, (2.5, .2, 2.4), rgb=(1, .82, .65), energy=90, radius=.4)
    elif spec['set'] == 'baths':
        W.build_baths(sc, M_, info)
        LT.practical(sc, (-1, 1, 4.2), rgb=(1, .82, .62), energy=350, radius=.8); LT.practical(sc, (-3.2, -.5, 2.2), rgb=(1, .78, .55), energy=90, radius=.4)
        LT.practical(sc, (.6, 2.8, .4), rgb=(.5, .8, 1), energy=80, radius=.6)
    pos, tgt, lens, focus, fstop = spec['cam']
    cam = R.camera(sc, pos, tgt, lens=lens, focus=focus, fstop=fstop); cam.data.clip_end = 400
    spec['info'] = info; spec['M'] = M_
    return sc, cam, spec


def proj(sc, cam, p):
    from bpy_extras.object_utils import world_to_camera_view
    a = world_to_camera_view(sc, cam, Vector(p)); return (round(a.x * CW, 1), round((1 - a.y) * CH, 1))


def anchors(sc, cam, spec):
    from bpy_extras.object_utils import world_to_camera_view
    out = {}; fwd = cam.matrix_world.to_3x3() @ Vector((0, 0, -1)); right = cam.matrix_world.to_3x3() @ Vector((1, 0, 0))
    k = Vector(spec.get('key') or look.PRESETS[spec['preset']].get('key_dir', (-.3, .9, .3))).normalized()
    for job, x, y, z, hh in spec['chars']:
        p0 = Vector((x, y, z)); p1 = p0 + Vector((0, 0, hh))
        a = world_to_camera_view(sc, cam, p0); b = world_to_camera_view(sc, cam, p1)
        out[job] = dict(feet=(a.x * CW, (1 - a.y) * CH), h_px=(b.y - a.y) * CH, dist=(p0 - cam.location).dot(fwd),
                        key=(k.dot(right), -k.z), backlit=k.dot(fwd) > .35, height_m=hh)
    pts = {}
    for n in spec.get('pts', []):
        v = spec['info'].get(n)
        if v is None:
            continue
        if isinstance(v, list):
            for i, q in enumerate(v):
                pts['%s%d' % (n, i)] = proj(sc, cam, q)
        else:
            pts[n] = proj(sc, cam, v)
    for job, x, y, z, hh in spec['chars']:                     # every character's feet, for hand-offs between puppets
        pts['@' + job.split('_', 1)[1]] = proj(sc, cam, (x, y, z))
    return out, pts


def depth_pass(sc, path):
    m = bpy.data.materials.new('ZDepth'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    o = nt.nodes.new('ShaderNodeOutputMaterial'); cd = nt.nodes.new('ShaderNodeCameraData'); mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = .01
    oi = nt.nodes.new('ShaderNodeObjectInfo'); cb = nt.nodes.new('ShaderNodeCombineXYZ')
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


# ------------------------------------------------------------------ 3D prop animation
def anim_setup(sc, spec, sid):
    """returns upd(t) for the scene's moving props (t = seconds into the scene)"""
    M_ = spec['M']; info = spec['info']; rr = random.Random(sid)
    ease = lambda u: u * u * (3 - 2 * u)
    if sid == 1:                                        # bucket tips out of the window, slop falls and splats
        slop = M.get('water', color=(120, 100, 60), rough=.2); wd = M.get('wood_grain', color=(110, 76, 50))
        wx, wy, wz = info['window1']
        bm = S.MB('bkt', [wd, M_['metal']]); W.bucket(bm, (0, 0, -.15), .13, 0, 1); bk = S.place(sc, bm.mesh(), (wx - .05, wy, wz - .1), kind='bucket')
        arm = S.MB('arm', [M.get('plaster', color=(240, 230, 220))]); arm.rod((0, 0, 0), (-.35, 0, 0), .05, 0, 6); am = S.place(sc, arm.mesh(), (wx + .05, wy, wz - .05), kind='arm')
        blobs = []
        for i in range(14):
            b = S.MB('blob', [slop]); b.ico((0, 0, 0), 1, 0, 2); o = S.place(sc, b.mesh(), (wx - .3, wy, wz), s=.001, kind='slop')
            blobs.append((o, rr.uniform(0, .25), rr.uniform(-.25, .25), rr.uniform(-.2, .2), rr.uniform(.06, .12)))
        sp = S.MB('splat', [slop]); sp.cyl((0, 0, 0), 1, .02, 0, 20); splat = S.place(sc, sp.mesh(), (2.0, wy, .21), s=.001, kind='splat')
        def upd(t):
            u = max(0, min(1, (t - 2.0) / .4)); bk.rotation_euler = (0, 0, 0); bk.rotation_euler[1] = -1.9 * ease(u); bk.location.x = wx - .05 - .25 * ease(u)
            am.location.x = wx + .05 - .2 * ease(u)
            for o, d, dx, dy, r in blobs:
                tt = t - 2.25 - d
                if tt < 0:
                    o.scale = (.001,) * 3; continue
                z = wz - .05 - 4.9 * tt * tt; x = wx - .5 - .9 * tt + dx * tt
                if z < .25:
                    o.scale = (.001,) * 3; continue
                o.location = (x, wy + dy * tt * 2, z); o.scale = (r, r, r * (1 + 3 * tt))
            k = max(0, min(1, (t - 3.0) / .3)); splat.scale = (.9 * k + .001, .7 * k + .001, 1)
        return upd
    if sid == 2:                                        # the door swings open
        d = info['door']
        return lambda t: setattr(d, 'rotation_euler', (0, 0, 1.75 * ease(max(0, min(1, (t - 3.95) / .6)))))
    if sid == 3:                                        # fire grows in the stove, then the water hits it: steam
        sx, sy, sz = info['stove']; fire = M.emissive_lamp((255, 150, 50), 2.2); stm = M.get('matte', color=(230, 232, 236), rough=1)
        flames = []
        for i in range(7):
            b = S.MB('fl', [fire]); b.ico((0, 0, 0), 1, 0, 2, sq=(1, 1, 1.8)); o = S.place(sc, b.mesh(), (sx + rr.uniform(-.06, .06), sy + rr.uniform(-.06, .06), sz + .02), s=.001, kind='flame')
            flames.append((o, rr.uniform(0, 6), rr.uniform(.04, .07)))
        L = LT.practical(sc, (sx, sy, sz + .3), rgb=(1, .55, .2), energy=0, radius=.1)
        puffs = []
        for i in range(10):
            b = S.MB('st', [stm]); b.ico((0, 0, 0), 1, 0, 2); o = S.place(sc, b.mesh(), (sx, sy, sz), s=.001, kind='steam')
            puffs.append((o, rr.uniform(0, .5), rr.uniform(-.15, .15), rr.uniform(-.15, .15)))
        def upd(t):
            on = max(0, min(1, (t - 1.3) / .5)) * (1 if t < 3.05 else 0)
            for o, ph, r in flames:
                k = r * on * (.8 + .3 * math.sin(t * 17 + ph)); o.scale = (k + .001,) * 3
            L.data.energy = 120 * on * (1 + .2 * math.sin(t * 23))
            for o, d, dx, dy in puffs:
                tt = t - 3.05 - d
                k = 0 if tt < 0 else min(1, tt * 3) * max(0, 1 - tt * .9) * .16
                o.location = (sx + dx * (1 + tt), sy + dy * (1 + tt), sz + .1 + .8 * max(0, tt)); o.scale = (k + .001,) * 3
        return upd
    if sid in (4, 10):                                  # rising steam puffs, looped
        stm = M.get('matte', color=(240, 240, 244), rough=1)
        srcs = [tuple(j) for j in info['jars']] if sid == 4 else [(rr.uniform(-1.4, 2.6), rr.uniform(1.8, 3.8), .05) for _ in range(6)]
        puffs = []
        for (x, y, z) in srcs:
            for i in range(4 if sid == 4 else 5):
                b = S.MB('st', [stm]); b.ico((0, 0, 0), 1, 0, 2); o = S.place(sc, b.mesh(), (x, y, z), s=.001, kind='steam')
                puffs.append((o, (x, y, z), i / (4 if sid == 4 else 5), rr.uniform(0, 6)))
        per = spec['anim'][2]; amp = .08 if sid == 4 else .35; hgt = .55 if sid == 4 else 1.8
        def upd(t):
            for o, (x, y, z), ph, w in puffs:
                c = (t / per + ph) % 1
                o.location = (x + amp * .4 * math.sin(w + c * 4), y, z + .05 + hgt * c); k = amp * (.4 + c) * math.sin(math.pi * c); o.scale = (k + .001,) * 3
        return upd
    if sid == 5:                                        # flies circling the jars
        fm = M.get('matte', color=(20, 20, 24), rough=.4); wm = M.get('matte', color=(200, 210, 230), rough=.2)
        cx, cy, cz = info['counter']; flies = []
        for i in range(6):
            b = S.MB('fly', [fm]); b.ico((0, 0, 0), .018, 0, 1, sq=(1.4, 1, 1)); b.ico((0, .02, .012), .016, 0, 1, sq=(1.6, .3, 1)); b.ico((0, -.02, .012), .016, 0, 1, sq=(1.6, .3, 1))
            flies.append((S.place(sc, b.mesh(), (cx, cy, cz), kind='fly'), rr.uniform(.12, .3), rr.uniform(0, 6.28), rr.uniform(-.4, .4), rr.choice((-1, 1))))
        per = spec['anim'][2]
        def upd(t):
            for o, r, ph, dy, dirn in flies:
                a = ph + dirn * 2 * math.pi * t / per
                o.location = (cx + .15 + r * math.cos(a), cy + dy + r * math.sin(a) * .6, cz + .25 + .1 * math.sin(a * 2)); o.rotation_euler = (0, 0, a + math.pi / 2)
        return upd
    return None


def main():
    argv = sys.argv[1:]; arg = lambda k, d: argv[argv.index(k) + 1] if k in argv else d
    want = [int(x) for x in arg('--scenes', '1,2,3,4,5,6,7,8,9,10,11').split(',')]
    res = int(arg('--res', '50')); smp = int(arg('--samples', '16')); outd = arg('--out', os.path.join(HERE, 'plates'))
    os.makedirs(outd, exist_ok=True); log = {}
    tl = {s: (a, b) for s, a, b in json.load(open(os.path.join(BUILD, 'timeline.json')))['segs']}
    for sid in want:
        reset(); t0 = time.time()
        sc, cam, spec = build(sid)
        sc.eevee.taa_render_samples = smp; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = CW, CH, res
        if ANIM:
            if not spec.get('anim'):
                continue
            upd = anim_setup(sc, spec, sid); a = spec['anim']; d = os.path.join(outd, '%02d' % sid); os.makedirs(d, exist_ok=True)
            if a[0] == 'window':
                ts = [a[1] + i / a[3] for i in range(int(math.ceil((a[2] - a[1]) * a[3])) + 1)]
            else:
                ts = [i * a[2] / a[1] for i in range(a[1])]
            for i, t in enumerate(ts):
                upd(t); R.still(sc, os.path.join(d, '%04d.png' % i)); depth_pass(sc, os.path.join(d, '%04d_depth.png' % i))
            json.dump(dict(anim=a, times=ts), open(os.path.join(d, 'anim.json'), 'w'))
            print('anim', sid, len(ts), round(time.time() - t0, 1), flush=True); continue
        if spec.get('anim') and spec['anim'][0] == 'window':
            upd = anim_setup(sc, spec, sid); upd(0.0)           # the still plate shows the props at their start state
        f = os.path.join(outd, '%02d.png' % sid); sec = R.still(sc, f)
        an, pts = anchors(sc, cam, spec)
        log[sid] = dict(render=sec, anchors=an, pts=pts, preset=spec['preset'])
        depth_pass(sc, os.path.join(outd, '%02d_depth.png' % sid))
        print('scene', sid, sec, round(time.time() - t0, 1), flush=True)
        json.dump(log, open(os.path.join(outd, 'log_%d.json' % os.getpid()), 'w'), indent=1)


if __name__ == '__main__':
    main()
