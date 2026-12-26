"""CIGARETTES short, stage 3: puppets into the 3D plates (relight, shadows, depth occlusion, world ink, grade),
the always-moving virtual camera, transitions (dissolve / whip / hard cut), shakes, subtitles.
usage: python3 comp.py puppets   -> renders the puppet frames (chars/anim)    python3 comp.py [sids]  -> parts/NN.mp4"""
import os, sys, json, glob, math, functools, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from multiprocessing import Pool
EV = '/home/user/everest_build'
sys.path.insert(0, EV); sys.path.insert(0, os.path.join(EV, 'world'))
import relight, gfx
from blender_look import grade as GR
import oc_jobs as RJ

HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
S = RJ.SCALE
CW, CH, G, FPS, W, H = round(1188 * S), round(2112 * S), 1010, 30, 1080, 1920
NC, PANIM, ANIM = os.environ.get('NC', 'world/plates'), 'world/plates_anim', 'chars/anim'
INK = (59, 38, 24)
LIGHT = json.load(open(os.path.join(EV, 'world/presets_light.json')))
TL = json.load(open('timeline.json'))
SEGS = {s: (a, b) for s, a, b in TL['segs']}
ORDER = [s for s, a, b in TL['segs']]
# per scene: camera move, transition INTO the scene, impacts (shake), extra
SC = {   # scene-local beats; Rick: whip pans are rare, most shot changes are cuts
    1: dict(z=(1.04, 1.12), shake=[4.45], snap=[]),
    2: dict(into='cut', z=(1.0, 1.06), shake=[], snap=[]),
    3: dict(into='cut', z=(1.0, 1.05), shake=[1.25], snap=[]),
    4: dict(into='cut', z=(1.0, 1.06), shake=[], snap=[]),
    5: dict(into='cut', z=(1.0, 1.06), shake=[2.5], snap=[]),
    6: dict(into='cut', z=(1.0, 1.05), shake=[], snap=[]),
    7: dict(into='cut', z=(1.0, 1.06), shake=[2.0], snap=[]),
    8: dict(into='cut', z=(1.0, 1.06), shake=[1.0], snap=[]),
    9: dict(into='cut', z=(1.0, 1.07), shake=[6.1], snap=[]),
}


@functools.lru_cache(None)
def logs():
    return RJ.logs(NC)


def read_depth(path):
    d = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if d is None:
        return None
    return d[..., 2], d[..., 1].astype(np.float32) / 65535 * 100, d[..., 3] < 1000


def ink_layer(oid, dep, sky, size=(CW, CH)):
    """RicksClips ink on the 3D world: lines where the object changes or the depth jumps; thinner with distance"""
    h, w = oid.shape
    e = np.zeros((h, w), bool)
    for dy, dx in ((0, 1), (1, 0)):
        a_id, b_id = oid[:h - dy, :w - dx], oid[dy:, dx:]
        a_d, b_d = dep[:h - dy, :w - dx], dep[dy:, dx:]; a_s, b_s = sky[:h - dy, :w - dx], sky[dy:, dx:]
        both = ~a_s & ~b_s
        jump = np.abs(a_d - b_d) > .03 + .05 * np.minimum(a_d, b_d)
        idc = np.abs(a_id.astype(np.int32) - b_id.astype(np.int32)) > 40
        e[:h - dy, :w - dx] |= (both & (idc | jump)) | (a_s ^ b_s)
    n, lab, st, _ = cv2.connectedComponentsWithStats(e.astype(np.uint8), connectivity=8)
    keep = st[:, cv2.CC_STAT_AREA] >= 7; keep[0] = False
    e = keep[lab]
    near = np.where(sky, 0, np.clip(1.3 - dep / 25, .35, 1)).astype(np.float32)
    m = cv2.resize(e.astype(np.float32) * near, size, interpolation=cv2.INTER_LINEAR)
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2, 2)))
    m = cv2.GaussianBlur(m, (0, 0), .7)
    return np.clip(m * 1.8, 0, .9)


def glow(a, solid):
    """Rick lamp glow: warm, bright, non-sky pixels (bulbs, lit windows, lanterns) bloom softly into the plate"""
    f = a / 255; lum = f @ np.array([.2126, .7152, .0722], np.float32); warm = f[..., 0] - f[..., 2]
    m = np.clip((lum - .8) / .15, 0, 1) * np.clip((warm - .1) / .2, 0, 1) * solid
    if m.max() <= 0:
        return a
    src = f * m[..., None]
    b = cv2.GaussianBlur(src, (0, 0), CW / 90) * .9 + cv2.GaussianBlur(src, (0, 0), CW / 25) * .6
    return (1 - (1 - f) * (1 - np.clip(b, 0, 1))) * 255


def _load(path, depth_path):
    plate = Image.open(path).convert('RGB').resize((CW, CH), Image.LANCZOS)
    r = read_depth(depth_path)
    oid, dep, sky = r
    ink = ink_layer(oid, dep, sky)
    g = cv2.cvtColor(np.asarray(plate), cv2.COLOR_RGB2GRAY).astype(np.float32)
    gm = cv2.GaussianBlur(np.abs(cv2.Laplacian(g, cv2.CV_32F, ksize=3)), (0, 0), 3)
    ink = ink * np.clip((gm - 1.5) / 8, 0.15, 1) * (0.0 if REALW else 1.0)   # photoreal world: no cartoon ink on the plate
    a = np.asarray(plate).astype(np.float32); a = a * (1 - ink[..., None]) + np.array(INK, np.float32) * ink[..., None]
    a = glow(a, ~cv2.resize(r[2].astype(np.uint8), (CW, CH), interpolation=cv2.INTER_NEAREST).astype(bool))
    plate = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    dep = dep.copy(); dep[sky] = 1e4
    dep = cv2.resize(dep, (CW, CH), interpolation=cv2.INTER_NEAREST)
    sky = cv2.resize(sky.astype(np.uint8), (CW, CH), interpolation=cv2.INTER_NEAREST) > 0
    return plate, dep, sky


@functools.lru_cache(4)
def still(sid):
    return _load(os.path.join(NC, '%02d.png' % sid), os.path.join(NC, '%02d_depth.png' % sid))


@functools.lru_cache(6)
def anim_frame(sid, i):
    d = os.path.join(PANIM, '%02d' % sid)
    return _load(os.path.join(d, '%04d.png' % i), os.path.join(d, '%04d_depth.png' % i))


def plate_at(sid, t):
    """still plate, or the 3D prop animation: window (t0..t1 at fps, hold after) or loop (n frames per period)"""
    d = os.path.join(PANIM, '%02d' % sid); aj = os.path.join(d, 'anim.json')
    if not os.path.exists(aj):
        return still(sid)
    A = json.load(open(aj)); a = A['anim']; n = len(A['times'])
    if a[0] == 'window':
        if t < a[1]:
            return still(sid)
        return anim_frame(sid, min(n - 1, int(round((t - a[1]) * a[3]))))
    return anim_frame(sid, int((t % a[2]) / a[2] * n) % n)


@functools.lru_cache(12)
def chars_of(sid):
    lg = logs()[sid]; pre = {}.get(sid, lg.get('preset', 'day'))
    col = tuple(min(1, c) for c in LIGHT[pre]['key']); amb = tuple(min(1, c) for c in LIGHT[pre]['fill'])
    out = []
    for job, a in lg['anchors'].items():
        who = job.split('_', 1)[1]; fx, fy = a['feet']; hpx = a['h_px']
        L = dict(pos=(fx + a['key'][0] * 5000, fy - hpx * .55 + a['key'][1] * 5000), col=col, amb=amb, strength=.6 if pre == 'night' else .8, backlit=a['backlit'])
        aid = 'a%02d_%s' % (sid, who)
        meta = json.load(open(os.path.join(ANIM, aid, 'meta.json')))
        out.append(dict(job=job, aid=aid, feet=(fx, fy), hpx=hpx, dist=a['dist'], L=L, meta=meta))
    out.sort(key=lambda c: -c['dist'])
    return out, pre


def lapse(a, sid, t):
    """twenty years in two seconds: day/night strobing, faster and faster"""
    t0, t1 = SC[sid]['lapse']
    if not t0 <= t < t1:
        return a
    u = (t - t0) / (t1 - t0); ph = math.sin((u * u * 9 + u * 3) * math.pi)
    k = .55 + .45 * (ph * .5 + .5); tint = np.array([.75 + .25 * k, .8 + .2 * k, 1.0], np.float32)
    env = math.sin(math.pi * u)
    return a * (1 - env + env * k * tint)


ENV = dict(day=(.96, .3), morning=(.95, .32), golden=(.93, .38), dusk=(.9, .42), night=(.8, .55), interior=(.93, .38))


def env_wrap(lit, plate, fx, fy, hpx, pre):
    """Rick look: the puppet sits IN the scene light - whites drop to ~.85 and take the colour of the set around them
    (night faces go blue, golden faces warm), plus a soft top-to-bottom falloff so the body has form."""
    arr = np.asarray(lit).astype(np.float32) / 255; al = arr[..., 3]
    if al.max() == 0:
        return lit
    x0, x1 = int(max(0, fx - hpx * .9)), int(min(CW, fx + hpx * .9)); y0, y1 = int(max(0, fy - hpx * 1.4)), int(min(CH, fy + hpx * .1))
    pa = np.asarray(plate.convert('RGB'), np.float32)[y0:y1, x0:x1] / 255
    if pa.size == 0:
        return lit
    env = pa.reshape(-1, 3).mean(0); env = env / max(env.max(), 1e-3)
    gain, mix = ENV.get(pre, ENV['day'])
    tint = (1 - mix) + mix * env
    yy = np.arange(CH, dtype=np.float32)[:, None]
    fall = 1 - .12 * np.clip((yy - (fy - hpx)) / max(hpx, 1), 0, 1)                    # head brighter than the feet
    rgb = arr[..., :3] * tint * gain * fall[..., None]
    out = np.concatenate([np.clip(rgb, 0, 1), al[..., None]], -1)
    return Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA')


def frame(sid, f):
    t = f / FPS
    plate, dep, sky = plate_at(sid, t)
    chars, pre = chars_of(sid)
    canvas = plate.convert('RGBA')
    for c in chars:
        fx, fy = c['feet']; hpx = c['hpx']; fr = c['meta']['frames']; i = min(len(fr) - 1, f); k = c['meta']['k']
        im = Image.open(os.path.join(ANIM, c['aid'], '%04d.png' % i)).convert('RGBA')
        if im.width < 4:
            continue
        X, Y = int(round(fx + fr[i][0] * k)), int(round(fy + (fr[i][1] - G) * k))
        if X >= CW or Y >= CH or X + im.width <= 0 or Y + im.height <= 0:
            continue
        lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); lay.alpha_composite(im, (max(0, X), max(0, Y)), (max(0, -X), max(0, -Y)))
        occ = cv2.GaussianBlur((dep < c['dist'] - .3).astype(np.float32), (0, 0), 1.0)
        occ[:max(0, int(fy - hpx * 1.03))] = 0
        arr = np.asarray(lay).copy(); arr[..., 3] = (arr[..., 3] * (1 - occ)).astype(np.uint8); lay = Image.fromarray(arr, 'RGBA')
        lit, _ = relight.relight_char(lay, c['L'], (fx, fy - hpx * .55), hpx, 1.2)
        lit = env_wrap(lit, plate, fx, fy, hpx, pre)
        canvas.alpha_composite(relight.ground_shadows((CW, CH), lit, (fx, fy), hpx, c['L'], sky))
        canvas.alpha_composite(lit)
    a = np.asarray(canvas.convert('RGB')).astype(np.float32) / 255
    if SC[sid].get('lapse'):
        a = lapse(a, sid, t)
    gp = pre if pre in GR.P else 'day'
    out = punch(GR.grade(np.clip(a, 0, 1), gp, 0.0), pre)
    out = rick_tone(out, sid, pre)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8))


PUNCH = dict(day=dict(sat=1.08, gamma=1.06, contrast=1.04, black=.02, vig=1.0), morning=dict(sat=1.08, gamma=1.06, contrast=1.04, black=.02, vig=1.0),   # photoreal world: natural colour, no cartoon punch
             golden=dict(sat=1.06, gamma=1.04, contrast=1.04, black=.02, vig=1.0), night=dict(sat=1.0, gamma=1.2, contrast=1.03, black=.02, vig=1.0, tint=(.84, .9, 1.08)))


def punch(a, pre):
    """RicksClips colour: saturated, darker mids, deep warm blacks, strong vignette (grade_metrics vs Rick refs)"""
    P = PUNCH.get(pre, PUNCH['day']); h, w = a.shape[:2]
    y = (a * np.array([.2126, .7152, .0722], np.float32)).sum(-1, keepdims=True)
    mx, mn = a.max(-1, keepdims=True), a.min(-1, keepdims=True); s0 = (mx - mn) / (mx + 1e-4)
    a = y + (a - y) * (1 + (P['sat'] - 1) * (1 - s0) ** 1.5)       # vibrance: lifts dull colours, leaves vivid ones
    a = np.clip(a, 0, 1) ** P['gamma']                             # mids down
    a = .5 + (a - .5) * P['contrast']                              # S-ish contrast
    a = (a - P['black']) / (1 - P['black'])                        # black point down
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h * .46) / (h / 2)) ** 2) / 1.41
    v = 1 - (1 - P['vig']) * np.clip(r, 0, 1) ** 1.8
    a = a * v[..., None] * np.array(P.get('tint', (1.0, .985, .955)), np.float32)  # slightly warm (night: moonlight blue)
    return np.clip(a, 0, 1)


REALW = True   # photoreal 3D world, flat 2D characters
RICK_Y = dict(day=.47, morning=.46, golden=.44, night=.32, interior=.44)   # brighter than Rick (user: no dark picture)    # Rick refs: lum_mean 99/255 = .39 (65-119), sat .39
_EXPO = {}


def rick_tone(a, sid, pre):
    """Rick-style density: one exposure per scene (from its first frame, no flicker) so the mean luma lands on the Rick range;
    highlights roll off instead of clipping, colours a touch calmer, shadows keep their colour"""
    if sid not in _EXPO:
        y = (a * np.array([.2126, .7152, .0722], np.float32)).sum(-1).mean()
        _EXPO[sid] = float(np.clip(math.log(RICK_Y.get(pre, .46)) / math.log(max(y, 1e-3)), .55, 2.2))
        if REALW:
            _EXPO[sid] = float(np.clip(_EXPO[sid], .85, 1.2))
    g = _EXPO[sid]
    y = (a * np.array([.2126, .7152, .0722], np.float32)).sum(-1, keepdims=True)
    y2 = np.clip(y, 1e-4, 1) ** g
    out = a * (y2 / np.maximum(y, 1e-4))                          # luma-only gamma: hue kept
    out = out / (1 + .6 * np.clip(out - .75, 0, None))            # strong shoulder: no flat paper-white areas (Rick p99 ~.85-.95)
    yy = (out * np.array([.2126, .7152, .0722], np.float32)).sum(-1, keepdims=True)
    out = yy + (out - yy) * .95                                   # calmer colour (Rick sat ~.39-.50)
    return np.clip(out, 0, 1)


def focus_of(sid):
    an = logs()[sid]['anchors']
    xs = [a['feet'][0] for a in an.values()]; ys = [a['feet'][1] - a['h_px'] * .6 for a in an.values()]
    return sum(xs) / len(xs), sum(ys) / len(ys)


WARP = {int(k): v for k, v in json.load(open('warp.json')).items()} if os.path.exists('warp.json') else {}


def at_new(sid, t_old):
    """acting beats were keyed to the first voice take: map an old scene-local time onto the current voice"""
    if sid not in WARP:
        return t_old
    pts = WARP[sid]; return float(np.interp(t_old, [p[1] for p in pts], [p[0] for p in pts]))


def _cos(u):
    u = min(1.0, max(0.0, u)); return .5 - .5 * math.cos(math.pi * u)        # symmetric glide (Rick: attack = release, wide speed profile)


def cam_plan(sid, dur):
    """Rick camera grammar (motion.md 2.1): almost never still, ~6 glides / 10 s, push-ins twice as often as pull-outs
    (+15-25 % over ~35 f), slow roll moves (~3.6 deg over ~18-24 f), a slow push-in between moves (~0.2 %/f), snap zooms on reveals."""
    rng = np.random.default_rng(sid * 11 + 5); z0 = SC[sid].get('z', (1.03, 1.12))[0]
    keys = [(0.0, z0, 0.0, 0.0, 0.0)]; t = rng.uniform(.25, .6); k = 0
    while t < dur:
        T, z, x, y, r = keys[-1]; kind = ['push', 'truck', 'push', 'pull', 'push', 'roll'][(k + sid) % 6]
        if kind == 'push':
            z *= 1 + rng.uniform(.14, .24); x *= .5
        elif kind == 'pull':
            z = max(z0, z / (1 + rng.uniform(.1, .16)))
        elif kind == 'truck':
            x = (1 if (k + sid) % 2 else -1) * rng.uniform(.45, .9); z *= 1.05
        else:
            r = (1 if (k + sid) % 2 else -1) * rng.uniform(2.5, 4.2); z *= 1.08
        if z > 1.3:
            z = z0 * 1.05
        y = rng.uniform(-.3, .2); keys.append((t, z, x, y, r)); k += 1
        t += rng.uniform(1.25, 1.85)
    return keys


_PLANS = {}


def camera(canvas, sid, t, dur):
    if (sid, round(dur, 3)) not in _PLANS:
        _PLANS[(sid, round(dur, 3))] = cam_plan(sid, dur)
    keys = _PLANS[(sid, round(dur, 3))]; GL = 1.0                                # a glide lasts ~30 f
    z, sx, sy, roll = keys[0][1:]
    for i in range(1, len(keys)):
        T = keys[i][0]
        if t < T:
            break
        e = _cos((t - T) / GL); p = keys[i - 1]
        z, sx, sy, roll = [p[j + 1] + (keys[i][j + 1] - p[j + 1]) * e for j in range(4)]
    z *= 1 + .06 * t                                                                # quiet push-in, ~0.2 %/f
    for s0 in SC[sid].get('snap', []):                                              # snap zoom on a reveal: +30 % in ~14 f, eases back out over ~1 s
        s0 = at_new(sid, s0)
        if t >= s0:
            u = t - s0; z *= 1 + .3 * (_cos(u / .47) if u < .47 else 1 - _cos((u - .47 - .5) / 1.0) * (u > .97))
    shx = shy = rr = 0.0
    for imp in SC[sid].get('shake', []):                                            # impact: offset flips sign every frame, gone in ~7 f
        imp = at_new(sid, imp); u = t - imp
        if 0 <= u < .24:
            k = 1 - u / .24; sgn = 1 if int(round(t * FPS)) % 2 else -1
            shx += sgn * 7 * S * k; shy -= sgn * 4 * S * k; rr += sgn * .3 * k
    th = math.radians(roll + rr); need = 1.04 + (CH / CW) * abs(math.sin(th)) + abs(1 - math.cos(th))
    z = max(z, need)
    vw, vh = CW / z, CH / z
    fx, fy = focus_of(sid)
    cx = fx + sx * (CW - vw) / 2 + shx; cy = fy + sy * (CH - vh) / 2 + shy
    ex = (vw * abs(math.cos(th)) + vh * abs(math.sin(th))) / 2; ey = (vw * abs(math.sin(th)) + vh * abs(math.cos(th))) / 2
    cx = float(np.clip(cx, ex, CW - ex)); cy = float(np.clip(cy, ey, CH - ey))
    sc_ = vw / W; c_, s_ = math.cos(th), math.sin(th)
    A = np.array([[sc_ * c_, -sc_ * s_, cx - sc_ * (c_ * W / 2 - s_ * H / 2)], [sc_ * s_, sc_ * c_, cy - sc_ * (s_ * W / 2 + c_ * H / 2)]], np.float32)
    out = cv2.warpAffine(np.asarray(canvas.convert('RGB')), A, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    return Image.fromarray(out)


def whip_mix(a, b, p):
    A = np.asarray(a).astype(np.float32); B = np.asarray(b).astype(np.float32)
    q = p * p * (3 - 2 * p); off = int(W * q); out = np.zeros_like(A)
    out[:, :W - off] = A[:, off:]; out[:, W - off:] = B[:, :off]
    return Image.fromarray(cv2.blur(out, (int(10 + 90 * math.sin(math.pi * p)), 1)).astype(np.uint8))


def draw_sub(img, text):
    d = ImageDraw.Draw(img); size = 100
    while size > 56 and d.textlength(text, font=gfx.font(size, 'ExtraBold')) > W * .86:
        size -= 4
    d.text((W // 2, int(H * .65)), text, font=gfx.font(size, 'ExtraBold'), fill=(255, 255, 255), anchor='mm', stroke_width=5, stroke_fill=(20, 20, 24))


DISS = 8


def view(sid, f):
    a, b = SEGS[sid]; dur = b - a
    return camera(frame(sid, f), sid, f / FPS, dur).filter(ImageFilter.UnsharpMask(radius=1.6, percent=60, threshold=2))


def render_scene(sid):
    a, b = SEGS[sid]; idx = ORDER.index(sid)
    n = round(b * FPS) - round(a * FPS)
    out = 'parts/%02d.mp4' % sid
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    kind = None if idx == 0 else SC[sid].get('into', 'dissolve')
    if kind == 'cut':
        kind = None
    if kind:
        ps = ORDER[idx - 1]; pa, pb = SEGS[ps]; pn = round(pb * FPS) - round(pa * FPS)
    for f in range(n):
        fr = view(sid, f)
        if kind and f < DISS:
            q = (f + 1) / (DISS + 1); old = view(ps, pn + f)
            fr = Image.blend(old, fr, q) if kind == 'dissolve' else whip_mix(old, fr, q)
        gt = a + f / FPS
        for s0, s1, txt in TL['subs']:
            if s0 <= gt < s1:
                draw_sub(fr, txt); break
        p.stdin.write(np.asarray(fr.convert('RGB')).tobytes())
    p.stdin.close(); p.wait()
    return sid, n


def render_puppets(procs=4, only=None):
    js = RJ.jobs(NC, FPS, pad=DISS / FPS + .1, only=only)
    os.makedirs(ANIM, exist_ok=True); js.sort(key=lambda j: -j['dur'] * j['k'])
    chunks = [js[i::procs] for i in range(procs)]; ps = []
    for i, chn in enumerate(chunks):
        pth = os.path.join(ANIM, 'jobs_%d.json' % i); json.dump(chn, open(pth, 'w'))
        ps.append(subprocess.Popen(['node', 'chars/anim_rs.mjs', pth, ANIM]))
    for p in ps:
        p.wait()
    return len(js)


if __name__ == '__main__':
    if sys.argv[1:2] == ['puppets']:
        print('puppet jobs', render_puppets(only=set(map(int, sys.argv[2:])) or None)); sys.exit()
    if sys.argv[1:2] == ['test']:
        sid = int(sys.argv[2])
        for f in [int(x) for x in sys.argv[3].split(',')]:
            view(sid, f).save('/tmp/claude-0/s/622972777355/scratchpad/cf_%02d_%d.jpg' % (sid, f), quality=88)
        sys.exit()
    os.makedirs('parts', exist_ok=True)
    only = [int(x) for x in sys.argv[1:]] or ORDER
    with Pool(4) as pool:
        for sid, n in pool.imap_unordered(render_scene, sorted(only, key=lambda s: -(SEGS[s][1] - SEGS[s][0]))):
            print('scene', sid, n, flush=True)
    with open('parts/list.txt', 'w') as fl:
        for s in ORDER:
            fl.write("file '%02d.mp4'\n" % s)
