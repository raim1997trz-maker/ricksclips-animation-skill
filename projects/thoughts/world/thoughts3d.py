"""Stage the thoughts scenes and render plates WITHOUT characters + anchors (+ named prop points) + id/depth pass,
and 3D prop animation (windows / loops).
  python3 cig3d.py --scenes 1,2 --res 50 --samples 16 --out plates
  python3 cig3d.py --scenes 1 --anim --res 45 --samples 8 --out plates_anim"""
import sys, os, math, json, time, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from mathutils import Vector
from blender_look import look, lights as LT, render as R, scatter as S, materials as M
import thoughts_world as W
import gamelook as G

BUILD = os.path.dirname(HERE)
ANIM = '--anim' in sys.argv
CW, CH = 2112, 1188


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)
    M._cache.clear(); M._imgs.clear(); S.TALLY.clear()


# chars: (job, x, y, z, height_m).  pts: named 3D points for hands/props.
def scene_spec(sid):
    F = 11
    EL = ((0, -3.0, 1.55), (0, 1.2, 1.35), 26, 4.3, F)
    EL_chars = lambda n: [('r%02d_rider1' % n, -1.35, 1.9, 0, 1.78), ('r%02d_rider2' % n, -.68, 2.05, 0, 1.66), ('r%02d_rider3' % n, .48, 2.0, 0, 1.74),
                          ('r%02d_rider4' % n, 1.3, 1.85, 0, 1.64), ('r%02d_hank' % n, -.12, 1.05, 0, 1.75), ('r%02d_earl' % n, 1.0, .95, 0, 1.72)]
    S_ = {
        1: dict(set='elevator', preset='day', key=(.2, -.4, .9), cam=((0, -2.0, 1.6), (0, 1.5, 1.4), 21, 3.4, F), chars=EL_chars(1), pts=['display', 'buttons']),
        2: dict(set='elevator', preset='day', key=(.2, -.4, .9), cam=((.25, -1.9, 1.55), (.05, 1.5, 1.4), 22, 3.2, F), chars=EL_chars(2), pts=['display', 'buttons']),
        3: dict(set='elevator', preset='day', key=(.2, -.4, .9), cam=((-.3, -1.8, 1.55), (-.1, 1.5, 1.45), 24, 2.8, F), chars=EL_chars(3), pts=['display', 'buttons']),
        4: dict(set='elevator', preset='day', key=(.2, -.4, .9), cam=((.45, -1.8, 1.55), (.5, 1.5, 1.4), 24, 2.7, F), chars=EL_chars(4), pts=['display', 'buttons']),
        5: dict(set='roof', preset='night', key=(-.5, .6, .5), cam=((-.6, -1.2, 1.6), (-.3, 3.0, 1.5), 26, 3.4, F),
                chars=[('r05_hank', .75, 3.0, 0, 1.75), ('r05_earl', -1.75, 1.6, 0, 1.72)], pts=['antenna', 'mast', 'hatch', 'chimney']),
        6: dict(set='roof', preset='night', key=(-.5, .6, .5), cam=((-.45, -.9, 1.5), (-.1, 3.0, 1.6), 26, 3.2, F),
                chars=[('r06_hank', .75, 3.0, 0, 1.75), ('r06_earl', -1.75, 1.6, 0, 1.72)], pts=['antenna', 'mast', 'hatch', 'sky']),
        7: dict(set='bedroom', preset='morning', key=(.7, -.5, .45), cam=((0, -.6, 1.45), (0, 3.0, 1.05), 26, 2.9, F),
                chars=[('r07_hank', -.1, 2.2, 0, 1.75)], pts=['bed', 'pillow', 'clock', 'window', 'wall']),
        8: dict(set='kitchen', preset='morning', key=(.7, -.5, .45), cam=((.2, -.5, 1.45), (.4, 3.0, 1.0), 26, 2.6, F),
                chars=[('r08_hank', .1, 2.0, 0, 1.75)], pts=['bowl', 'bag', 'counter', 'fridge']),
        9: dict(set='hall', preset='day', key=(.4, -.6, .7), cam=((-.1, -.4, 1.5), (.1, 3.0, 1.25), 26, 2.6, F),
                chars=[('r09_hank', -.5, 2.0, 0, 1.75), ('r09_courier', .45, 4.2, 0, 1.76)], pts=['door', 'porch', 'keys']),
        10: dict(set='living', preset='day', key=(.6, -.5, .6), cam=((-.6, -1.0, 1.5), (-.6, 3.0, 1.1), 26, 3.0, F),
                 chars=[('r10_hank', .3, 2.0, 0, 1.75), ('r10_earl', -2.2, 1.4, 0, 1.72)], pts=['sofa', 'tv', 'table', 'door']),
        11: dict(set='living', preset='day', key=(.6, -.5, .6), cam=((-.1, -.6, 1.5), (-.1, 3.0, 1.2), 26, 2.6, F),
                 chars=[('r11_hank', .45, 2.0, 0, 1.75), ('r11_earl', -.75, 2.0, 0, 1.72)], pts=['sofa', 'tv', 'table']),
        12: dict(set='living', preset='day', key=(.6, -.5, .6), cam=((-.4, -.2, 1.3), (-.5, 3.4, 1.0), 26, 3.7, F),
                 chars=[('r12_hank', .1, 3.55, 0, 1.75), ('r12_earl', -1.2, 3.55, 0, 1.72)], pts=['sofa', 'tv', 'table']),
    }
    return S_[sid]


def build(sid):
    sc = bpy.context.scene; spec = scene_spec(sid); pre = spec['preset']
    look.apply_look(sc, pre, key_dir=spec.get('key'), samples=16)
    M_ = W.mats(); info = {}
    getattr(W, 'build_' + spec['set'])(sc, M_, info)
    st = spec['set']
    if st in ('bedroom', 'kitchen', 'hall', 'living'):
        LT.practical(sc, (0, 2.0, 2.6), rgb=(1, .93, .82), energy=320, radius=1.2); LT.practical(sc, (0, -1.5, 2.2), rgb=(1, .95, .9), energy=160, radius=1.2)
    if st == 'elevator':
        for x in (-1.0, 0, 1.0):
            LT.practical(sc, (x, 1.25, 2.5), rgb=(1, .95, .86), energy=50, radius=.6)
        LT.practical(sc, (0, -1.6, 2.0), rgb=(1, .95, .9), energy=110, radius=1.2)
    if st == 'roof':
        LT.practical(sc, (-.9, 2.2, .6), rgb=(1, .8, .5), energy=60, radius=.4)            # warm light up through the hatch
        LT.practical(sc, (0, -2.0, 2.6), rgb=(.6, .7, 1.0), energy=120, radius=1.5)         # cool moon fill toward the actors
    G.dress(sc, M_, st); G.detail(sc, M_, st); G.bevel_all(sc); G.light(sc, spec, st)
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
    hid = [o for o in sc.objects if o.name.startswith(('Air', 'Mist'))]
    for o in hid:
        o.hide_render = True
    vl.material_override = m; sc.eevee.taa_render_samples = 1; sc.camera.data.dof.use_dof = False; sc.world = None
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
    sc.render.film_transparent = True; sc.render.use_compositing = False
    st = sc.render.image_settings; st.color_mode = 'RGBA'; st.color_depth = '16'
    sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
    vl.material_override = old['ov']; sc.eevee.taa_render_samples = old['smp']; sc.camera.data.dof.use_dof = old['dof']; sc.world = old['world']
    sc.view_settings.view_transform = old['vt']; sc.view_settings.look = old['look']; sc.view_settings.exposure = old['ex']; sc.view_settings.gamma = old['ga']
    sc.render.film_transparent = old['ft']; sc.render.use_compositing = old['comp']; st.color_depth = '8'; st.color_mode = 'RGB'
    for o in hid:
        o.hide_render = False


# ------------------------------------------------------------------ 3D prop animation
def anim_setup(sc, spec, sid):
    return None


def main():
    argv = sys.argv[1:]; arg = lambda k, d: argv[argv.index(k) + 1] if k in argv else d
    want = [int(x) for x in arg('--scenes', '1,2,3,4,5,6,7,8,9,10,11,12').split(',')]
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
        if '--depth-only' in argv:
            depth_pass(sc, os.path.join(outd, '%02d_depth.png' % sid)); print('depth', sid, round(time.time() - t0, 1), flush=True); continue
        f = os.path.join(outd, '%02d.png' % sid); sec = R.still(sc, f)
        an, pts = anchors(sc, cam, spec)
        log[sid] = dict(render=sec, anchors=an, pts=pts, preset=spec['preset'])
        depth_pass(sc, os.path.join(outd, '%02d_depth.png' % sid))
        print('scene', sid, sec, round(time.time() - t0, 1), flush=True)
        json.dump(log, open(os.path.join(outd, 'log_%d.json' % os.getpid()), 'w'), indent=1)


if __name__ == '__main__':
    main()
