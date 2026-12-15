"""Stage the 11 bubble-wrap scenes and render plates WITHOUT characters + anchors (+ named prop points) + id/depth pass,
and 3D prop animation (windows / loops).
  python3 cig3d.py --scenes 1,2 --res 50 --samples 16 --out plates
  python3 cig3d.py --scenes 1 --anim --res 45 --samples 8 --out plates_anim"""
import sys, os, math, json, time, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from mathutils import Vector
from blender_look import look, lights as LT, render as R, scatter as S, materials as M
import bubble_world as W
import gamelook as G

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
HI = (.35, -.45, .85)                                         # high sun for the open-topped interiors
def scene_spec(sid):
    F = 11
    S_ = {
        1: dict(set='garage', preset='day', key=HI, cam=((0, -2.4, 1.5), (.1, 3.0, 1.15), 20, 3.6, F),
                chars=[('r01_hank', -.35, 1.4, 0, 1.75), ('r01_earl', .6, 1.5, 0, 1.72)], pts=['press', 'sheet', 'bench']),
        2: dict(set='garage', preset='day', key=HI, cam=((-.3, -2.7, 1.6), (.4, 3.0, 1.2), 18, 4.2, F),
                chars=[('r02_hank', .2, 1.6, 0, 1.75), ('r02_earl', 1.35, 1.75, 0, 1.72)], pts=['press', 'lever', 'wheel', 'sheet', 'curtains']),
        3: dict(set='parlor', preset='day', key=HI, cam=((0, -2.2, 1.5), (.3, 3.5, 1.25), 20, 4.4, F),
                chars=[('r03_lady', -.6, 2.4, 0, 1.68), ('r03_hank', .55, 3.4, 0, 1.75), ('r03_earl', 1.45, 2.3, 0, 1.72)], pts=['wall', 'bucket', 'rolls']),
        4: dict(set='greenhouse', preset='morning', key=(.6, -.5, .5), cam=((0, -3.2, 1.7), (.1, 4.0, 1.55), 18, 5.2, F),
                chars=[('r04_hank', -.65, 1.5, 0, 1.75), ('r04_gardener', 1.35, 1.3, 0, 1.75), ('r04_earl', .7, 3.6, 2.42, 1.72)], pts=['door', 'bed', 'roof', 'plant', 'can']),
        5: dict(set='startup', preset='day', key=HI, cam=((0, -2.3, 1.5), (.2, 3.5, 1.4), 20, 4.0, F),
                chars=[('r05_hank', -.3, 1.9, 0, 1.75), ('r05_earl', .85, 2.0, 0, 1.72)], pts=['sign', 'desk', 'phone', 'ladder', 'rolls']),
        6: dict(set='warehouse', preset='day', key=HI, cam=((0, -2.7, 1.6), (.2, 3.0, 1.2), 18, 4.2, F),
                chars=[('r06_mover', -.9, 1.5, 0, 1.75), ('r06_hank', .05, 1.6, 0, 1.75), ('r06_earl', 1.75, 2.5, 0, 1.72)], pts=['ibm', 'ibm_top', 'crate', 'sawdust', 'roll', 'tape']),
        7: dict(set='dock', preset='golden', key=(.6, -.4, .6), cam=((.4, -2.9, 1.6), (.7, 3.0, 1.4), 18, 4.6, F),
                chars=[('r07_buyer', -.75, 1.6, 0, 1.75), ('r07_hank', 1.0, 1.75, 0, 1.75), ('r07_earl', 1.55, .85, 0, 1.72)], pts=['ibm', 'wrap', 'truck']),
        8: dict(set='office90', preset='day', key=HI, cam=((0, -2.4, 1.55), (0, 3.0, 1.15), 20, 3.4, F),
                chars=[('r08_office1', -1.6, 2.75, 0, 1.75), ('r08_office2', .2, 2.85, 0, 1.68), ('r08_hank', -.45, .6, 0, 1.75), ('r08_earl', .75, .7, 0, 1.72)], pts=['desk', 'desk2']),
        9: dict(set='warehouse2015', preset='day', key=HI, cam=((0, -2.2, 1.4), (.1, 3.0, 1.0), 20, 3.6, F),
                chars=[('r09_hank_mod', -.6, 1.4, 0, 1.75), ('r09_earl_mod', .75, 1.25, 0, 1.72)], pts=['machine', 'sheet', 'box', 'rolls']),
        10: dict(set='street', preset='day', key=(.6, -.5, .6), cam=((-.2, -2.4, 1.5), (.4, 3.5, 1.3), 20, 3.8, F),
                 chars=[('r10_hank_mod', .25, 2.1, 0, 1.75), ('r10_earl_mod', -.65, 2.0, 0, 1.72)], pts=['kiosk', 'packs', 'paper']),
        11: dict(set='party', preset='morning', key=(.7, -.5, .45), cam=((0, -2.3, 1.6), (0, 4.0, 1.2), 20, 4.2, F),
                 chars=[('r11_hank_mod', -.85, 1.9, 0, 1.75), ('r11_earl_mod', .65, 1.6, 0, 1.72)], pts=['banner', 'sheet', 'roll']),
    }
    return S_[sid]


def build(sid):
    sc = bpy.context.scene; spec = scene_spec(sid); pre = spec['preset']
    look.apply_look(sc, pre, key_dir=spec.get('key'), samples=16)
    M_ = W.mats(); info = {}
    getattr(W, 'build_' + spec['set'])(sc, M_, info)
    st = spec['set']
    if st in ('garage', 'parlor', 'startup', 'office90', 'warehouse', 'warehouse2015'):
        LT.practical(sc, (0, 2.0, 2.6), rgb=(1, .93, .82), energy=320, radius=1.2); LT.practical(sc, (0, -1.5, 2.2), rgb=(1, .95, .9), energy=160, radius=1.2)
    if st == 'garage':
        LT.practical(sc, (1.2, 2.9, 1.16), rgb=(1, .5, .25), energy=40, radius=.3)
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
