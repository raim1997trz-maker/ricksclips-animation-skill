"""Render the 3D vehicles as transparent sprites (orthographic, known px per metre) for the 2D action layer.
  python3 sprites.py [car moto plane] [--res 100]   ->  sprites/<name>.png + sprites/meta.json (px_per_m, ground row, centre)"""
import sys, os, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, '/home/user/everest_build/world')
import bpy
from mathutils import Vector
from blender_look import look, render as R, materials as Mt
import bmw_models as BM

PPM = 300                                                     # px per metre at --res 100
VIEWS = {  # name: (builder, camera direction (from target), up-tilt, width m, height m, target z)
    'car': (BM.make_315, (1.0, .42, .26), 3.6, 1.9, .7),
    'moto': (BM.make_r32, (1.0, .12, .12), 2.6, 1.4, .55),
    'plane': (BM.make_plane, (1.0, .35, -.25), 12.5, 6.0, 1.2),
}


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for x in list(coll):
            if x.users == 0:
                coll.remove(x)
    Mt._cache.clear()


def shoot(name, res, out):
    reset(); sc = bpy.context.scene
    look.apply_look(sc, 'day', key_dir=(-.5, -.6, .7), samples=32)
    b, d, wm, hm, tz = VIEWS[name]; root = b()
    for o in root.children_recursive:
        if 'bomb' in o.name.lower():
            o.hide_render = True
    lo = [min((o.matrix_world @ Vector(c))[1] for c in o.bound_box) for o in root.children_recursive if o.type == 'MESH']
    hi = [max((o.matrix_world @ Vector(c))[1] for c in o.bound_box) for o in root.children_recursive if o.type == 'MESH']
    ty = (min(lo) + max(hi)) / 2 if name == 'plane' else 0
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = int(wm * PPM), int(hm * PPM); sc.render.resolution_percentage = res
    bpy.context.view_layer.update(); d = Vector(d).normalized(); tgt = Vector((0, ty, tz))
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = wm
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = tgt + d * 30; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    f = os.path.join(out, name + '.png'); R.still(sc, f)
    from bpy_extras.object_utils import world_to_camera_view as W2C
    g = W2C(sc, cam, Vector((0, 0, 0)))
    return dict(file=f, w=sc.render.resolution_x * res // 100, h=sc.render.resolution_y * res // 100, ppm=PPM * res / 100, gx=g.x, gy=1 - g.y)


if __name__ == '__main__':
    argv = sys.argv[1:]; res = int(argv[argv.index('--res') + 1]) if '--res' in argv else 100
    names = [a for a in argv if a in VIEWS] or list(VIEWS)
    out = os.path.join(HERE, 'sprites'); mp = os.path.join(out, 'meta.json')
    meta = json.load(open(mp)) if os.path.exists(mp) else {}
    for n in names:
        meta[n] = shoot(n, res, out); print('sprite', n, meta[n], flush=True)
    json.dump(meta, open(mp, 'w'), indent=1)
