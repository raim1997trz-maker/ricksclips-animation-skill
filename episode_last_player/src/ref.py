import sys, os, math
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import bpy, world
from mathutils import Vector
W = world.build(); SC = bpy.context.scene
keep = set()
lineup = []
P, O = W['P'], W['O']
# turnaround of P (front, 3/4, side, back), then O front/3-4, then crowd x4, ghost
spec = [(P, 0, 'calm'), (P, -.7, 'happy'), (P, -math.pi/2, 'calm'), (P, math.pi, 'calm'), (O, 0, 'old'), (O, -.6, 'old')]
for a in W['crowd'][:4]: spec.append((a, -.25, 'happy'))
spec.append((W['ghosts'][1], -.25, 'happy'))
mode = sys.argv[-1]
avs = {}
for a in W['all_av']:
    a.root.hide_render = True
    for c in a.root.children_recursive: c.hide_render = True
# copies for turnaround: duplicate hierarchy
def dup(a):
    m = {}
    def cp(o, par):
        n = o.copy(); bpy.context.scene.collection.objects.link(n); n.parent = par
        if par is None: n.matrix_world = o.matrix_world.copy()
        for ch in o.children: cp(ch, n)
        if o == a.face: m['face'] = n
        return n
    r = cp(a.root, None); return r, m
for o in bpy.context.scene.collection.objects:
    if o.type != 'CAMERA' and o.name != 'sun' and not o.name.startswith('av_'): pass
# hide world
for o in list(SC.collection.objects):
    if o.type in ('MESH', 'EMPTY') and not any(o == a.root or o in a.root.children_recursive for a in W['all_av']): o.hide_render = True
x = -len(spec)/2*1.55+.75
for i, (a, rz, f) in enumerate(spec):
    a.setface(f)
    r, m = dup(a)
    r.location = (x+i*1.55, 0, 0); r.rotation_euler = (0, 0, rz); r.hide_render = False
    for c in r.children_recursive: c.hide_render = False
    if 'face' in m: m['face'].active_material = a.fm[f]
floor = world.box(40, 12, .2, world.mat('#eef1f6', .6), (0, 2, -.1), bev=.02)
W['bg'].inputs[0].default_value = (.85, .9, 1.0, 1); W['bg'].inputs[1].default_value = 1.0
c = W['cam']; c.data.type = 'ORTHO'; c.data.ortho_scale = len(spec)*1.55+.6; c.location = (0, -30, 1.35); c.rotation_euler = (math.pi/2, 0, 0)
r = SC.render; r.resolution_x, r.resolution_y = 2400, int(2400*2.9/(len(spec)*1.55+.6))
if mode == 'final':
    r.engine = 'CYCLES'; SC.cycles.samples = 48; SC.cycles.use_denoising = True; SC.cycles.device = 'CPU'
    SC.view_settings.view_transform = os.environ.get('VT','AgX'); SC.view_settings.look = os.environ.get('LK','AgX - Punchy'); SC.view_settings.exposure = float(os.environ.get('EX','0'))
else:
    r.engine = 'BLENDER_WORKBENCH'; sh = SC.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_shadows = True
r.filepath = os.path.join(D, f'ref_{mode}{os.environ.get("VT","")}.png'); bpy.ops.render.render(write_still=True)
print('ok', r.resolution_x, r.resolution_y)
