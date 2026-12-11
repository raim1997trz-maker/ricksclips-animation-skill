"""grade every plate per its shot's light preset -> plates_graded (system python)"""
import sys, os, glob, shutil
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from blender_look import grade as G
from shots import SHOTS
MAP = {'morning': 'morning', 'dawn': 'morning', 'day': 'day', 'afternoon': 'day', 'darkening': 'day', 'storm': 'day', 'dusk': 'golden', 'golden': 'golden', 'night': 'night'}
src = sys.argv[1] if len(sys.argv) > 1 else 'plates_final'; dst = sys.argv[2] if len(sys.argv) > 2 else 'plates_graded'
os.makedirs(dst, exist_ok=True)
light = {s['id']: s['light'] for s in SHOTS}
for f in sorted(glob.glob(os.path.join(src, '[0-9][0-9]*.png'))):
    sid = int(os.path.basename(f)[:2]); pre = MAP[light[sid]]
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255
    Image.fromarray((G.grade(a, pre, G.P[pre]['vig'] * .6) * 255 + .5).astype(np.uint8)).save(os.path.join(dst, os.path.basename(f)))
for f in glob.glob(os.path.join(src, 'log_*.json')):
    shutil.copy(f, dst)
print('graded', dst)
