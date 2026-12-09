def unclip():
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); c = W['cam']
    d = c.matrix_world.to_3x3() @ Vector((0, 0, -1)); o = c.location.copy(); start = o.copy(); moved = False
    for _ in range(8):
        hit, loc, nor, idx, ob, mx = SC.ray_cast(dg, start, d, distance=12)
        if not hit: break
        nm = ob.name
        if nm.startswith(('pl', 'px', 'laser')) or ob.type != 'MESH' or (ob.parent and ob.parent.name.startswith('laser')):
            break
        if nor.dot(d) > 0: c.location = loc+d*.25; start = c.location.copy(); moved = True; continue
        break
    FX['unclip'] = 1 if moved else 0
def apply(t):
    s = TL['scenes'][0]
    for x in TL['scenes']:
        if t >= x['start']: s = x
    lt = t-s['start']; FX.clear(); FX.update({'g': 0, 'shake': 0, 'red': 0, 'flash': 0})
    reset_world(); lens(32)
    SCF[s['id']](lt, t)
    unclip()
    return s['id'], lt

def tags():
    out = []; c = W['cam']
    for a in [W['P'], W['copy'], W['lag']]:
        if a.root.hide_render or a.root.scale.x < .3: continue
        p = a.head.matrix_world.translation+Vector((0, 0, 1.0)); v = world_to_camera_view(SC, c, p); dist = (p-c.location).length
        if v.z > 0 and 0 < v.x < 1 and 0 < v.y < 1 and 4.5 < dist < 40: out.append([a.name.strip(), round(v.x, 4), round(1-v.y, 4), round(dist, 2)])
    return {'t': out, **{k: round(v, 3) for k, v in FX.items()}}

def setup(mode):
    r = SC.render
    if mode == 'draft':
        r.engine = 'BLENDER_WORKBENCH'; sh = SC.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_shadows = True; sh.show_cavity = True
        r.resolution_x, r.resolution_y = 640, 360
    elif mode == 'prev':
        r.engine = 'CYCLES'; cy = SC.cycles; cy.device = 'CPU'; cy.samples = 3; cy.use_denoising = True; cy.use_adaptive_sampling = False
        cy.max_bounces = 2; cy.diffuse_bounces = 1; cy.glossy_bounces = 1; cy.transmission_bounces = 1; cy.transparent_max_bounces = 4; r.use_persistent_data = True
        r.resolution_x, r.resolution_y = 640, 360
        SC.view_settings.view_transform = 'Standard'; SC.view_settings.exposure = -0.25
    else:
        r.engine = 'CYCLES'; cy = SC.cycles; cy.device = 'CPU'; cy.samples = 8; cy.use_denoising = True; cy.use_adaptive_sampling = True
        cy.max_bounces = 3; cy.diffuse_bounces = 2; cy.glossy_bounces = 1; cy.transmission_bounces = 2; cy.transparent_max_bounces = 4; r.use_persistent_data = True
        r.resolution_x, r.resolution_y = 960, 540
        SC.view_settings.view_transform = 'Standard'; SC.view_settings.exposure = -0.25
    r.image_settings.file_format = 'PNG'

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    mode, a, b, step, out = args[:5]; a, b, step = int(a), int(b), int(step); FPS = 24
    setup(mode); os.makedirs(out, exist_ok=True); N = int(TL['total']*FPS)
    idx = [int(x) for x in os.environ['IDX'].split(',')] if os.environ.get('IDX') else range(a, min(b, N), step)
    tg = {}; t0 = time.time(); n = 0
    for i in idx:
        apply(i/FPS); SC.render.filepath = os.path.join(out, f'f{i:05d}.png'); bpy.ops.render.render(write_still=True); tg[i] = tags(); n += 1
        if n % 20 == 0: print('progress', i, round(time.time()-t0), flush=True)
    json.dump(tg, open(os.path.join(out, f'tags_{a}.json'), 'w'))
    print('done', n, round(time.time()-t0), flush=True)
