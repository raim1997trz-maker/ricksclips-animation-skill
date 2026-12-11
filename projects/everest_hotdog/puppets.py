"""Animated RicksClips puppets inside the 3D plates.
plates: world/plates_nc (3D world rendered WITHOUT characters) + NN_depth.png + log_*.json anchors (feet px, figure height px, distance, key light).
frames: chars/anim/<id>/NNNN.png from chars/anim.mjs (acting in chars/acting.mjs).
frame(sid, f, n) -> graded RGB canvas (CW x CH) with the puppets relit, shadowed and occluded by nearer geometry."""
import json, os, glob, subprocess, functools
import numpy as np, cv2
from PIL import Image
import relight, rc
from shots import SHOTS
from world.blender_look import grade as GR

CW, CH, G = 1188, 2112, 1010
NC = os.environ.get('PLATES_NC', 'world/plates_nc')
FINAL = os.environ.get('PLATES_FINAL', 'world/plates_final')
ANIM = 'chars/anim'
PANIM = os.environ.get('PLATES_ANIM', 'world/plates_anim')     # 3D animated prop shots: PANIM/NN/%04d.png (+ _depth) at 15 fps
INK = (59, 38, 24)
FPS = 30
BYID = {s['id']: s for s in SHOTS}
LIGHT = json.load(open('world/presets_light.json'))
GMAP = {'morning': 'morning', 'dawn': 'morning', 'day': 'day', 'afternoon': 'day', 'darkening': 'day', 'storm': 'day', 'dusk': 'golden', 'golden': 'golden', 'night': 'night'}
STATIC = {'s31_0', 's33_0'}           # sausage "characters": the still RicksClips PNG, bobbing in the water


@functools.lru_cache(None)
def logs():
    out = {}
    for f in glob.glob(os.path.join(NC, 'log_*.json')):
        for k, v in json.load(open(f)).items():
            out[int(k)] = v
    return out


def has(sid):
    """every 3D shot now goes through frame(): animated props, world ink lines, puppets"""
    return chars_shot(sid) or anim_shot(sid) or os.path.exists(os.path.join(FINAL, '%02d.png' % sid))


def chars_shot(sid):
    return bool(logs().get(sid, {}).get('anchors')) and os.path.exists(os.path.join(NC, '%02d.png' % sid))


def anim_shot(sid):
    return os.path.exists(os.path.join(PANIM, '%02d' % sid, '0000.png'))


def base_job(job):
    return job.split('~')[0]


@functools.lru_cache(None)
def segs():
    return {s: (a, b) for s, a, b in json.load(open('timeline.json'))['segs']}


def rig_h(job):
    m = rc.meta()[job]
    return m['ground'] - m['headY'] + m['headR']


def jobs():
    byid = {j['id']: j for j in rc.all_jobs()}
    out = []
    for sid, lg in sorted(logs().items()):
        for job, a in (lg.get('anchors') or {}).items():
            if base_job(job) in STATIC or job not in byid:
                continue
            j = byid[job]; k = a['h_px'] / rig_h(job); a0, b0 = segs()[sid]
            out.append(dict(key='%d:%s' % (sid, job), id='a%02d_%s' % (sid, job), who=j['who'], coat=j.get('coat'), dur=round(b0 - a0, 3),
                            fps=FPS, flash=BYID[sid].get('flash', .5), k=round(k, 4), strokeK=round(max(.12, min(1, 2.4 / (6 * k))), 3)))
    return out


def render_all(procs=4):
    js = jobs(); os.makedirs(ANIM, exist_ok=True)
    js.sort(key=lambda j: -j['dur'] * j['k'])
    chunks = [js[i::procs] for i in range(procs)]; ps = []
    for i, ch in enumerate(chunks):
        p = os.path.join(ANIM, 'jobs_%d.json' % i); json.dump(ch, open(p, 'w'))
        ps.append(subprocess.Popen(['node', 'chars/anim.mjs', p, ANIM]))
    for p in ps:
        p.wait()
    return len(js)


# ---------------------------------------------------------------- per shot data
def read_depth(path):
    """id/depth pass from shots3d.depth_pass: R = object id, G = view depth / 100, A = coverage (0 = sky)"""
    d = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if d is None:
        return None
    return d[..., 2], d[..., 1].astype(np.float32) / 65535 * 100, d[..., 3] < 1000


def ink_layer(oid, dep, sky, size=(CW, CH)):
    """RicksClips-style ink on the 3D world: outlines where the object changes or the depth jumps.
    No line on the horizon (terrain/cloud sea against the sky); thinner and lighter with distance; speckle removed."""
    h, w = oid.shape
    big = np.bincount(oid[~sky].ravel() >> 4, minlength=4097) if (~sky).any() else np.zeros(4097)
    land = set(np.argsort(big)[-2:].tolist())             # two largest objects = terrain and cloud sea
    e = np.zeros((h, w), bool)
    for dy, dx in ((0, 1), (1, 0)):
        a_id, b_id = oid[:h - dy, :w - dx], oid[dy:, dx:]
        a_d, b_d = dep[:h - dy, :w - dx], dep[dy:, dx:]; a_s, b_s = sky[:h - dy, :w - dx], sky[dy:, dx:]
        both = ~a_s & ~b_s
        jump = np.abs(a_d - b_d) > .05 + .07 * np.minimum(a_d, b_d)
        idc = (np.abs(a_id.astype(np.int32) - b_id.astype(np.int32)) > 40)
        edge = both & (idc | jump)
        one = a_s ^ b_s                                    # silhouette against the sky: props yes, land no
        sol_id = np.where(a_s, b_id, a_id) >> 4
        edge |= one & ~np.isin(sol_id, list(land))
        e[:h - dy, :w - dx] |= edge
    n, lab, st, _ = cv2.connectedComponentsWithStats(e.astype(np.uint8), connectivity=8)
    keep = st[:, cv2.CC_STAT_AREA] >= 7; keep[0] = False
    e = keep[lab]
    near = np.where(sky, 0, np.clip(1.25 - dep / 60, .35, 1)).astype(np.float32)
    m = cv2.resize(e.astype(np.float32) * near, size, interpolation=cv2.INTER_LINEAR)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2, 2)))
    m = cv2.GaussianBlur(m, (0, 0), .7)
    return np.clip(m * 1.8, 0, .92)


def apply_ink(img, ink):
    a = np.asarray(img).astype(np.float32); al = ink[..., None]
    a[..., :3] = a[..., :3] * (1 - al) + np.array(INK, np.float32) * al
    return Image.fromarray(a.astype(np.uint8), img.mode)


def _load(path, depth_path):
    plate = Image.open(path).convert('RGB').resize((CW, CH), Image.LANCZOS)
    r = read_depth(depth_path)
    if r is None:
        return plate, np.full((CH, CW), 1e4, np.float32), np.zeros((CH, CW), bool)
    oid, dep, sky = r
    ink = ink_layer(oid, dep, sky)
    g = cv2.cvtColor(np.asarray(plate), cv2.COLOR_RGB2GRAY).astype(np.float32)
    gm = cv2.GaussianBlur(np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=3)), (0, 0), 3)
    ink = ink * np.clip((gm - 2) / 10, 0.1, 1)          # defocused (DOF) areas keep only a ghost of the line
    plate = apply_ink(plate, ink)
    dep = dep.copy(); dep[sky] = 1e4
    dep = cv2.resize(dep, (CW, CH), interpolation=cv2.INTER_NEAREST); sky = cv2.resize(sky.astype(np.uint8), (CW, CH), interpolation=cv2.INTER_NEAREST) > 0
    return plate, dep, sky


@functools.lru_cache(8)
def shot_data(sid):
    pre_g = GMAP[BYID[sid]['light']]
    if not chars_shot(sid):
        if anim_shot(sid):
            return None, None, None, [], pre_g
        plate, dep, sky = _load(os.path.join(FINAL, '%02d.png' % sid), os.path.join(NC, '%02d_depth.png' % sid))
        return plate, dep, sky, [], pre_g
    lg = logs()[sid]
    plate, dep, sky = _load(os.path.join(NC, '%02d.png' % sid), os.path.join(NC, '%02d_depth.png' % sid))
    pre = lg.get('preset', 'day'); col = tuple(min(1, c) for c in LIGHT[pre]['key']); amb = tuple(min(1, c) for c in LIGHT[pre]['fill'])
    chars = []
    for job, a in lg['anchors'].items():
        fx, fy = a['feet']; hpx = a['h_px']
        L = dict(pos=(fx + a['key'][0] * 5000, fy - hpx * .55 + a['key'][1] * 5000), col=col, amb=amb,
                 strength=.85 if pre not in ('night', 'storm') else .6, backlit=a['backlit'])
        aid = 'a%02d_%s' % (sid, job)
        meta = json.load(open(os.path.join(ANIM, aid, 'meta.json'))) if base_job(job) not in STATIC else None
        chars.append(dict(job=job, aid=aid, feet=(fx, fy), hpx=hpx, dist=a['dist'], L=L, meta=meta))
    chars.sort(key=lambda c: -c['dist'])          # far first
    return plate, dep, sky, chars, pre_g


@functools.lru_cache(4)
def anim_plate(sid, i):
    d = os.path.join(PANIM, '%02d' % sid); n = len(glob.glob(os.path.join(d, '[0-9][0-9][0-9][0-9].png')))
    i = max(0, min(n - 1, i))
    return _load(os.path.join(d, '%04d.png' % i), os.path.join(d, '%04d_depth.png' % i))


def _static_layer(job, hpx, t):
    ph = int(job.split('~')[1]) * 1.7 if '~' in job else 0; t = t + ph; job = base_job(job)
    m = rc.meta()[job]; k = hpx / rig_h(job)
    im = Image.open(m['file']).convert('RGBA'); s = k / m['scale']
    im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    gx, gy = m['cx'] * m['scale'] * s, (m['ground'] + m['yoff']) * m['scale'] * s
    bob = 0.012 * hpx * np.sin(t * 4.2); rot = 2.5 * np.sin(t * 2.7)
    im = im.rotate(rot, resample=Image.BICUBIC, center=(gx, gy))
    return im, gx, gy - bob


def frame(sid, f, n):
    plate, dep, sky, chars, pre = shot_data(sid)
    if plate is None:                                   # animated 3D props: 15 fps plate sequence
        cnt = len(glob.glob(os.path.join(PANIM, '%02d' % sid, '[0-9][0-9][0-9][0-9].png')))
        plate, dep, sky = anim_plate(sid, int(round(min(1, f / max(1, n - 1)) * (cnt - 1))))
    a0, b0 = segs()[sid]; t = f / FPS
    canvas = plate.convert('RGBA')
    for c in chars:
        fx, fy = c['feet']; hpx = c['hpx']
        if c['meta'] is None:
            im, gx, gy = _static_layer(c['job'], hpx, t); X, Y = fx - gx, fy - gy
        else:
            fr = c['meta']['frames']; i = min(len(fr) - 1, f); k = c['meta']['k']
            im = Image.open(os.path.join(ANIM, c['aid'], '%04d.png' % i)).convert('RGBA')
            X, Y = fx + fr[i][0] * k, fy + (fr[i][1] - G) * k
        X, Y = int(round(X)), int(round(Y))
        lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); lay.alpha_composite(im, (max(0, X), max(0, Y)), (max(0, -X), max(0, -Y)))
        # nearer geometry hides the puppet (depth pass), soft 1 px edge
        occ = (dep < c['dist'] - .35).astype(np.float32)
        if c['meta'] is None:                         # sausage in the pot: everything under the wavy water line is hidden
            xs = np.arange(CW); wl = fy - .27 * hpx + 6 * np.sin(xs / 40 + t * 5)
            occ = np.maximum(occ, (np.arange(CH)[:, None] > wl[None, :]).astype(np.float32))
        occ = cv2.GaussianBlur(occ, (0, 0), 1.0)
        arr = np.asarray(lay).copy(); arr[..., 3] = (arr[..., 3] * (1 - occ)).astype(np.uint8); lay = Image.fromarray(arr, 'RGBA')
        lit, _ = relight.relight_char(lay, c['L'], (fx, fy - hpx * .55), hpx, 1.2)
        if c['meta'] is not None:
            sh = relight.ground_shadows((CW, CH), lit, (fx, fy), hpx, c['L'], sky)
            canvas.alpha_composite(sh)
        canvas.alpha_composite(lit)
    a = np.asarray(canvas.convert('RGB')).astype(np.float32) / 255
    out = GR.grade(a, pre, GR.P[pre]['vig'] * .6)
    return Image.fromarray((out * 255 + .5).astype(np.uint8))


if __name__ == '__main__':
    import sys
    if sys.argv[1:2] == ['render']:
        print('anim jobs', render_all())
    elif sys.argv[1:2] == ['test']:
        sid = int(sys.argv[2]); n = int(round((segs()[sid][1] - segs()[sid][0]) * FPS))
        for f in [int(x) for x in sys.argv[3].split(',')]:
            frame(sid, f, n).save('/tmp/claude-0/s/622972777355/scratchpad/pf_%02d_%d.png' % (sid, f))
