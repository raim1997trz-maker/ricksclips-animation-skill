"""Stage the 11 bubble-wrap scenes and render plates WITHOUT characters + anchors (+ named prop points) + id/depth pass,
and 3D prop animation (windows / loops).
  python3 cig3d.py --scenes 1,2 --res 50 --samples 16 --out plates
  python3 cig3d.py --scenes 1 --anim --res 45 --samples 8 --out plates_anim"""
import sys, os, math, json, time, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from mathutils import Vector
from blender_look import look, lights as LT, render as R, scatter as S, materials as M
import pasteur_world as W
import gamelook as G

BUILD = os.path.dirname(HERE)
ANIM = '--anim' in sys.argv
REAL = '--real' in sys.argv


def realistic(sc, samples):
    """photoreal plate: Cycles path tracing (real GI, soft shadows, refractive glass), OIDN denoise, AgX tone map."""
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02
    cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 8; cy.diffuse_bounces = 4; cy.glossy_bounces = 4; cy.transmission_bounces = 8; cy.sample_clamp_indirect = 6.0
    cy.light_sampling_threshold = .01
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'

CW, CH = 1188, 2112


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.lights, bpy.data.cameras, bpy.data.curves):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)
    M._cache.clear(); M._imgs.clear(); S.TALLY.clear()


# chars: (job, x, y, z, height_m).  pts: named 3D points for hands/props.
HI = (.35, -.45, .85)
def scene_spec(sid):
    F = 11
    C = lambda n, h, e, z=0: [('r%02d_hank' % n, *h, z, 1.75), ('r%02d_earl' % n, *e, z, 1.72)]
    ST = ((0, -2.2, 1.45), (0, 6.0, 1.6), 20, 4.4, F)
    LD = ((0, -2.3, 1.5), (0, 6.0, 1.9), 20, 4.6, F)
    C3 = lambda n, h, e, l, z=0: [('r%02d_hank' % n, *h, z, 1.75), ('r%02d_earl' % n, *e, z, 1.72), ('r%02d_lady' % n, *l, z, 1.68)]
    BR = ((0, -2.4, 1.5), (0, 6.0, 1.9), 20, 4.6, F)
    RK = ((0, -2.6, 1.6), (0, 6.0, 1.5), 19, 4.8, F)
    GEO = ((0, -2.0, 1.4), (0, 3.0, 1.25), 20, 3.8, F)
    TR = ((0, -1.4, 1.3), (0, 4.0, 1.15), 22, 4.6, F)
    STU = ((0, -2.2, 1.5), (0, 6.0, 1.75), 20, 4.8, F)
    OFF = ((0, -2.2, 1.5), (0, 6.0, 1.8), 20, 4.8, F)
    FAC = ((0, -2.2, 1.5), (0, 6.0, 1.75), 20, 4.8, F)
    HG = ((0, -2.6, 1.5), (0, 6.0, 2.15), 19, 5.0, F)
    TH = ((0, -2.4, 1.55), (0, 6.0, 2.0), 20, 4.6, F)
    ST = ((-.05, -.9, 1.45), (-.05, 6.0, 1.95), 20, 5.1, F)
    BD = ((0, -2.2, 1.5), (0, 6.0, 1.8), 20, 4.8, F)
    AP = ['table', 'prize', 'sign', 'portraits', 'floor', 'window']
    LP = ['bench', 'flasks', 'front', 'sign', 'floor', 'window', 'pot']
    GP = ['crate', 'hut', 'sign', 'floor', 'sky', 'peak']
    MP = ['case', 'flask', 'sign', 'floor']
    CL = ['book', 'fire', 'table', 'table2', 'clock', 'sign', 'floor', 'window', 'poster']
    HP = ['track', 'tally', 'crowd', 'hut', 'tents', 'floor', 'lamp', 'sky', 'ribbon']
    CP = ['fire', 'sign', 'table', 'table2', 'table3', 'floor', 'window', 'door', 'apples', 'news']
    SP = ['desk', 'apple', 'prism', 'rainbow', 'shelf', 'floor', 'window', 'scope', 'door']
    S_ = {
        1: dict(set='academy', preset='day', key=(-.5, -.6, .7), cam=((0, -2.3, 1.45), (0, 8.0, 1.7), 20, 5.1, F), chars=C3(1, (-.85, 2.4), (.15, 2.2), (1.0, 2.5)), pts=AP),
        2: dict(set='lab', labv='messy', preset='day', key=(-.5, -.6, .7), cam=((.2, -1.9, 1.0), (.2, 8.0, 2.0), 19, 4.6, F), chars=C3(2, (-.75, 2.6), (.3, 2.4), (1.15, 2.8)), pts=LP),
        3: dict(set='lab', labv='messy', preset='day', key=(-.5, -.6, .7), cam=((.4, .3, 1.3), (.4, 8.0, 1.55), 22, 2.9, F), chars=C(3, (1.0, 3.3), (-.1, 2.9)), pts=LP),
        4: dict(set='lab', preset='day', key=(.5, -.6, .7), cam=((0, -2.3, 1.45), (0, 8.0, 1.65), 20, 4.9, F), chars=C3(4, (-.85, 2.6), (.15, 2.4), (1.0, 2.7)), pts=LP),
        5: dict(set='lab', preset='day', key=(.5, -.6, .7), cam=((.3, -1.6, 1.25), (.3, 8.0, 1.5), 20, 4.0, F), chars=C3(5, (-.8, 2.6), (.4, 2.5), (1.25, 2.8)), pts=LP),
        6: dict(set='lab', preset='day', key=(.5, -.6, .7), cam=((0, -2.5, 2.4), (0, 8.0, .9), 20, 5.2, F), chars=C3(6, (-.8, 2.6), (.2, 2.4), (1.0, 2.7)), pts=LP),
        7: dict(set='glacier', preset='day', key=(.4, -.6, .6), cam=((0, -2.6, 1.5), (0, 8.0, 1.8), 20, 5.1, F), chars=C3(7, (-.8, 2.5), (.2, 2.2), (1.0, 2.8)), pts=GP),
        8: dict(set='academy', preset='day', key=(-.5, -.6, .7), cam=((.3, -1.9, 1.0), (.3, 8.0, 2.1), 19, 4.9, F), chars=C3(8, (-.75, 2.4), (.3, 2.2), (1.2, 2.6)), pts=AP),
        9: dict(set='museum', preset='day', key=(-.5, -.6, .7), cam=((0, -2.5, 1.6), (0, 8.0, 1.4), 20, 5.3, F), chars=C3(9, (-.9, 2.5), (.1, 2.3), (1.0, 2.6)), pts=MP),
    }
    return S_[sid]


def build(sid):
    sc = bpy.context.scene; spec = scene_spec(sid); pre = spec['preset']
    look.apply_look(sc, pre, key_dir=spec.get('key'), samples=16)
    M_ = W.mats(); info = {}
    if REAL:
        W.real_mats(M_)
    W.LIT[0] = spec.get('lit', 'red'); W.BROKEN[0] = spec.get('broken', False); W.FIRE[0] = spec.get('fire', 1); W.FEST[0] = spec.get('fest', False); W.SINK[0] = spec.get('sink', False); W.SKY[0] = spec.get('sky', 'day'); W.OPEN[0] = spec.get('open', False); W.TALLY[0] = spec.get('tally', 'MILE 1'); W.FINISH[0] = spec.get('finish', False); W.LABV[0] = spec.get('labv', 'clean')
    getattr(W, 'build_' + spec['set'])(sc, M_, info)
    st = spec['set']
    if st in ('hall', 'scriptorium', 'georgian', 'hold', 'tavern', 'dining', 'feast', 'venice', 'ballroom', 'rink', 'train', 'studio', 'office', 'theater', 'factory', 'garage', 'hangar', 'board', 'parlour', 'villa', 'kitchen45', 'lab45', 'home', 'museum', 'store', 'office', 'mega', 'library', 'pub', 'facts', 'coffee', 'study', 'society', 'printshop', 'club', 'academy', 'lab', 'museum'):
        if pre == 'night':
            LT.practical(sc, (2.6, 1.9, 1.0), rgb=(.55, .7, 1.0), energy=60, radius=.5); LT.practical(sc, (2.1, 4.4, 1.6), rgb=(.6, .7, 1.0), energy=90, radius=.8)
            LT.practical(sc, (0, -1.2, 2.0), rgb=(.5, .6, 1.0), energy=40, radius=1.2)
        else:
            LT.practical(sc, (0, 2.0, 2.6), rgb=(1, .93, .82), energy=320 if st == 'hall' else 140, radius=1.2); LT.practical(sc, (0, -1.5, 2.2), rgb=(1, .95, .9), energy=70 if st in ('ballroom', 'rink', 'theater') else 110, radius=1.2)
        if st == 'hall':
            G.dress(sc, M_, st); G.detail(sc, M_, st)
    G.bevel_all(sc); G.light(sc, spec, st)
    if st == 'hangar':
        for o in sc.objects:
            if o.type == 'LIGHT' and o.name.startswith('WinSun'):
                o.data.energy = 650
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
    eng = sc.render.engine; sc.render.engine = 'BLENDER_EEVEE'
    vl.material_override = m; sc.eevee.taa_render_samples = 1; sc.camera.data.dof.use_dof = False; sc.world = None
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.view_settings.gamma = 1
    sc.render.film_transparent = True; sc.render.use_compositing = False
    st = sc.render.image_settings; st.color_mode = 'RGBA'; st.color_depth = '16'
    sc.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
    vl.material_override = old['ov']; sc.eevee.taa_render_samples = old['smp']; sc.camera.data.dof.use_dof = old['dof']; sc.world = old['world']
    sc.view_settings.view_transform = old['vt']; sc.view_settings.look = old['look']; sc.view_settings.exposure = old['ex']; sc.view_settings.gamma = old['ga']
    sc.render.film_transparent = old['ft']; sc.render.use_compositing = old['comp']; st.color_depth = '8'; st.color_mode = 'RGB'; sc.render.engine = eng
    for o in hid:
        o.hide_render = False


# ------------------------------------------------------------------ 3D prop animation
def anim_setup(sc, spec, sid):
    return None


def main():
    argv = sys.argv[1:]; arg = lambda k, d: argv[argv.index(k) + 1] if k in argv else d
    want = [int(x) for x in arg('--scenes', '1,2,3,4,5,6,7,8,9').split(',')]
    res = int(arg('--res', '50')); smp = int(arg('--samples', '16')); outd = arg('--out', os.path.join(HERE, 'plates'))
    os.makedirs(outd, exist_ok=True); log = {}
    tl = {s: (a, b) for s, a, b in json.load(open(os.path.join(BUILD, 'timeline.json')))['segs']}
    for sid in want:
        reset(); t0 = time.time()
        sc, cam, spec = build(sid)
        sc.eevee.taa_render_samples = smp
        if REAL:
            realistic(sc, smp)
        sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = CW, CH, res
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
