"""Stage the 11 Egypt scenes and render plates WITHOUT characters + anchors (+ named prop points) + id/depth pass,
and 3D prop animation (windows / loops).
  python3 egypt3d.py --scenes 1,2 --res 50 --samples 16 --out plates
  python3 egypt3d.py --scenes 1 --anim --res 45 --samples 8 --out plates_anim"""
import sys, os, math, json, time, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from mathutils import Vector
from blender_look import look, lights as LT, render as R, scatter as S, materials as M
import egypt_world as W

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
    S_ = {
        1: dict(set='site', preset='morning', key=(.8, -.4, .3), cam=((-4.7, -1.3, 1.35), (-4.3, 12, 5.5), 18, 5.0, 5.6),
                chars=[('r01_kheti', -5.2, 4.4, .5, 1.72), ('r01_overseer', -4.1, 3.1, 0, 1.75), ('r01_nebi', -3.0, 3.9, 0, 1.72)], pts=['gong', 'sack']),
        2: dict(set='nile', preset='morning', key=(.7, -.5, .4), cam=((.1, -5.4, 1.7), (.4, 4.0, 1.0), 20, 5.4, 5.6),
                chars=[('r02_scribe', 3.4, 5.6, .42, 1.74), ('r02_kheti', -.8, 1.8, 0, 1.70), ('r02_nebi', 1.0, .2, 0, 1.72)], pts=['boat', 'post', 'field'], anim=('window', .9, 3.1, 8)),
        3: dict(set='site', preset='day', cam=((.4, -1.7, 1.5), (.4, 4.0, 1.7), 18, 4.2, 5.6),
                chars=[('r03_worker2', .95, 4.0, 0, 1.72), ('r03_kheti', 1.65, 3.9, 0, 1.70), ('r03_worker1', -1.3, 2.75, 0, 1.72), ('r03_nebi', -.55, 2.65, 0, 1.72), ('r03_overseer', -1.9, 1.3, 0, 1.75)],
                pts=['banner1', 'banner2']),
        4: dict(set='site', preset='day', key=(.6, -.6, .5), cam=((2.4, -1.6, 1.45), (0, 4.6, 1.0), 22, 4.6, 5.6),
                chars=[('r04_worker1', -.9, 3.0, 0, 1.72), ('r04_nebi', -.3, 2.65, 0, 1.72), ('r04_worker2', .3, 3.0, 0, 1.72), ('r04_kheti', .9, 2.65, 0, 1.70), ('r04_overseer', 2.2, 4.6, 0, 1.75)],
                pts=['ropes', 'sledge']),
        5: dict(set='site', preset='day', key=(.6, -.6, .5), cam=((-.3, 2.5, 1.6), (0, 7.0, .9), 18, 4.6, 5.6),
                nobanner=True, chars=[('r05_worker1', -.78, 5.15, 0, 1.72), ('r05_kheti', .05, 6.25, 0, 1.70), ('r05_nebi', .78, 5.15, 0, 1.72)], pts=['sand_front', 'sledge', 'ropes'], anim=('window', 1.2, 4.6, 8)),
        6: dict(set='camp', preset='day', cam=((1.9, -3.4, 1.5), (0, 1.0, 1.0), 24, 4.6, 5.6),
                chars=[('r06_scribe', -.1, 1.65, 0, 1.74), ('r06_kheti', -.8, .4, 0, 1.70), ('r06_nebi', .8, .15, 0, 1.72)], pts=['table', 'bread', 'beer', 'canal']),
        7: dict(set='camp', preset='day', cam=((-1.6, -3.2, 1.5), (1.0, 1.6, 1.1), 20, 4.8, 5.6),
                chars=[('r07_wife', 4.6, 3.5, 0, 1.68), ('r07_kheti', 4.0, 3.0, 0, 1.70), ('r07_scribe', -.1, 1.65, 0, 1.74), ('r07_nebi', .55, .2, 0, 1.72)], pts=['table', 'corner']),
        8: dict(set='camp', preset='golden', cam=((-2.2, -2.9, 1.5), (-4.6, 1.8, .9), 24, 4.6, 5.6),
                chars=[('r08_doctor', -5.0, 2.1, 0, 1.72), ('r08_kheti', -4.2, 1.0, 0, 1.70), ('r08_nebi', -3.4, .6, 0, 1.72)], pts=['rock', 'mat']),
        9: dict(set='room', preset='night', cam=((0, -.8, 2.45), (0, 2.0, .2), 18, 3.4, 5.6),
                chars=[('r09_worker1', -1.0, 2.7, .06, 1.72), ('r09_worker2', 1.0, 2.7, .06, 1.72), ('r09_kheti', -1.0, 1.45, .06, 1.70), ('r09_nebi', 1.0, 1.45, .06, 1.72)], pts=['lamp', 'bread']),
        10: dict(set='top', preset='golden', key=(-.6, -.6, .3), cam=((0, 5.2, 1.6), (0, -1.5, .7), 20, 4.8, 5.6),
                 chars=[('r10_pharaoh', 2.3, -2.4, 0, 1.72), ('r10_kheti', 1.0, .6, 0, 1.70), ('r10_nebi', -.9, .7, 0, 1.72)], pts=['cap']),
        11: dict(set='nile', preset='golden', key=(-.7, -.5, .25), cam=((.6, -5.2, 1.7), (.9, 4.0, 1.0), 22, 5.4, 5.6),
                 chars=[('r11_scribe', 3.4, 5.6, .42, 1.74), ('r11_kheti_old', -2.6, 4.0, 0, 1.70), ('r11_nebi_old', 1.0, .2, 0, 1.72)], pts=['boat', 'field'], anim=('window', 1.4, 3.2, 8)),
    }
    sp = S_[sid]
    if sp['set'] == 'top':                                   # characters stand on the platform: lift them to its height
        sp['zt'] = True
    return sp


def build(sid):
    sc = bpy.context.scene; spec = scene_spec(sid); pre = spec['preset']
    look.apply_look(sc, pre, key_dir=spec.get('key'), samples=16)
    M_ = W.mats(); info = {}
    st = spec['set']
    if st == 'site':
        W.build_site(sc, M_, info)
        if spec.get('nobanner'):
            for o in [o for o in sc.objects if o.name.lower().startswith('banner')]:
                bpy.data.objects.remove(o, do_unlink=True)
    elif st == 'nile':
        W.build_nile(sc, M_, info)
    elif st == 'camp':
        W.build_camp(sc, M_, info)
        LT.practical(sc, (0, 1.4, 2.2), rgb=(1, .9, .75), energy=60, radius=.6)
    elif st == 'room':
        W.build_room(sc, M_, info)
        LT.practical(sc, info['lamp'], rgb=(1, .62, .3), energy=22, radius=.06)
        LT.practical(sc, (0, -.8, 2.2), rgb=(.45, .55, .95), energy=25, radius=.6)
    elif st == 'top':
        W.build_top(sc, M_, info); zt = info['top_z']
        spec['chars'] = [(j, x, y, z + zt, h) for j, x, y, z, h in spec['chars']]
        (p, t, l, f, fs) = spec['cam']; spec['cam'] = ((p[0], p[1], p[2] + zt), (t[0], t[1], t[2] + zt), l, f, fs)
    pos, tgt, lens, focus, fstop = spec['cam']
    cam = R.camera(sc, pos, tgt, lens=lens, focus=focus, fstop=fstop); cam.data.clip_end = 500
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
    M_ = spec['M']; info = spec['info']; ease = lambda u: u * u * (3 - 2 * u)
    if sid in (2, 11):                                  # the Nile floods the field
        fl = info['flood']; t0, t1 = spec['anim'][1], spec['anim'][2]
        def upd(t):
            fl.location.z = -.15 + .28 * ease(max(0, min(1, (t - t0) / (t1 - t0))))
        return upd
    if sid == 5:                                        # water darkens the sand, then the sledge slides toward the crew
        x, y, z = info['sand_front']
        wb = S.MB('wet', [M_['wet']]); wb.cyl((0, 0, 0), 1, .01, 0, 24); wet = S.place(sc, wb.mesh(), (x, y - .2, .012), s=.001, kind='wet sand')
        drops = []
        for i in range(8):
            b = S.MB('drop', [M_['water']]); b.ico((0, 0, 0), .03, 0, 1, sq=(1, 1, 1.6)); drops.append(S.place(sc, b.mesh(), (x + .6, y, 1.0), kind='drop'))
        movers = [o for o in sc.objects if o.name.startswith(('sledge', 'ropes'))]
        base = {o.name: o.location.copy() for o in movers}
        def upd(t):
            k = ease(max(0, min(1, (t - 1.5) / 1.0))); wet.scale = (.9 * k + .001, 1.3 * k + .001, 1)
            for i, o in enumerate(drops):
                c = ((t - 1.4) * 2.2 + i / 8) % 1 if 1.4 < t < 2.6 else -1
                o.location = (x + .55 - .25 * c, y - .1 + .05 * i % .3, 1.0 - 1.0 * c * c) if c >= 0 else (0, 0, -5)
            m = ease(max(0, min(1, (t - 2.7) / 1.0))) * 1.6
            for o in movers:
                b0 = base[o.name]; o.location = (b0.x, b0.y - m, b0.z)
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
