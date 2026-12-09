import sys, os; sys.argv = ['x', 'prev', '0', '1', '1', 'x']; D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
exec(open(os.path.join(D, 'anim2.py')).read().split("if __name__ == '__main__':")[0])
import math
reset_world(); sky(mixsky(DAY, DUSK, .25), lamps=False)
for d in W['tiles']: pass
for h in W['houses']+W['trees']+[W['tower'], W['sign']]: setvis(h, 0)
for L_, ld in W['lamps']: setvis(L_, 0)
X = [-15, -10, -4.5, 1.5, 7, 13, 21]
place(P, X[0], 0, 0); P.setface('det')
place(LAG, X[1], 0, 0); LAG.root.scale = (1.25,)*3
sp = W['spider']; show(sp); sp.location = (X[2], 0, 0); sp.rotation_euler = (0, 0, .35); spider_pose(.3, 1, .6)
worm(1.75, 0, 2.4, (X[3]-3.2, .5), (X[3]+3.2, .5), 6)
place(CP, X[4], 0, 0); CP.setface('evil')
TL_ = W['tall']; show(TL_); TL_.location = (X[5], 1, 0); tall_walk(0, 0)
admin_over(0, (X[6], 2, 8.5), (X[6], -20)); W['admin'].location.z = 8.5
setup('final'); SC.render.resolution_x, SC.render.resolution_y = 1920, 820; SC.cycles.samples = 24
lens(24); look((3, -27, 6.5), (3, 0, 5.4))
SC.render.filepath = os.path.join(D, 'ref_raw.png'); bpy.ops.render.render(write_still=True)
bpy.context.view_layer.update()
pts = []
for name, z, x in [('PixelPlayz', 3.2, X[0]), ('THE LAGGER', 3.9, X[1]), ('GLITCH SPIDER', 3.4, X[2]), ('DIRT WORM', 8.6, X[3]), ('THE COPY', 3.2, X[4]), ('THE TALL ONE', 14.5, X[5]), ('ADMIN.EXE', 11.6, X[6])]:
    v = world_to_camera_view(SC, W['cam'], Vector((x, 0, z))); pts.append((name, v.x, 1-v.y))
import json; json.dump(pts, open(os.path.join(D, 'ref_pts.json'), 'w'))
