"""Stage 3: animate every shot (camera, particles, flashes, subtitles) and encode to MP4 parts."""
import os, sys, json, math, random, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw
from multiprocessing import Pool
from lines import LINES, SUBS
from shots import SHOTS
import gfx
import puppets

W, H, FPS = 1080, 1920, 30
CW, CH = gfx.CW, gfx.CH
BYID = {s['id']: s for s in SHOTS}


def timeline():
    tm = json.load(open('voice_timing.json'))
    t = tm['timing']
    total = tm['total'] + 0.05
    starts = {}
    for i, (txt, shots) in enumerate(LINES):
        a = 0.0 if i == 0 else t[i][0] - 0.06
        b = (t[i + 1][0] - 0.06) if i + 1 < len(LINES) else total
        for k, sid in enumerate(shots):
            starts[sid] = a + (b - a) * k / len(shots)
    ids = sorted(starts)
    segs = []
    for j, sid in enumerate(ids):
        s0 = starts[sid]
        s1 = starts[ids[j + 1]] if j + 1 < len(ids) else total
        segs.append((sid, s0, s1))
    return segs, total


def sub_chunks():
    """1-3 words per chunk, timed by character share inside each voice line"""
    tm = json.load(open('voice_timing.json'))['timing']
    out = []
    for (a, b), txt in zip(tm, SUBS):
        words = txt.split()
        chunks, cur = [], []
        for w in words:
            cur.append(w)
            if len(cur) == 3 or (len(cur) >= 2 and len(' '.join(cur)) > 13) or w[-1] in ',.:':
                chunks.append(' '.join(cur)); cur = []
        if cur:
            chunks.append(' '.join(cur))
        tot = sum(len(c) + 2 for c in chunks)
        t = a
        for c in chunks:
            d = (b - a) * (len(c) + 2) / tot
            out.append((t, t + d, c))
            t += d
    # hold each chunk until the next one starts
    fixed = []
    for i, (a, b, c) in enumerate(out):
        nb = out[i + 1][0] if i + 1 < len(out) else b
        fixed.append((a, nb if nb - b < 0.25 else b, c))
    return fixed


SUBFONT = None


def draw_sub(img, text):
    f = gfx.font(100, 'ExtraBold')
    d = ImageDraw.Draw(img)
    y = int(H * 0.65)
    d.text((W // 2, y), text, font=f, fill=(255, 255, 255), anchor='mm', stroke_width=3, stroke_fill=(20, 20, 24))


# ------------------------------------------------------------------ camera / fx
_fisheye_maps = {}


def fisheye(img, k=0.32):
    a = np.asarray(img)
    h, w = a.shape[:2]
    if (w, h, k) not in _fisheye_maps:
        yy, xx = np.indices((h, w), np.float32)
        nx, ny = (xx - w / 2) / (w / 2), (yy - h / 2) / (w / 2)
        r = np.sqrt(nx ** 2 + ny ** 2)
        f = 1 + k * r ** 2
        sx = nx / f * (1 / (1 / (1 + k)))  # keep corners filled
        sy = ny / f * (1 / (1 / (1 + k)))
        s = 1 / (1 + k) ** 0.5
        mx = (nx * f * s) * (w / 2) + w / 2
        my = (ny * f * s) * (w / 2) + h / 2
        _fisheye_maps[(w, h, k)] = (mx.astype(np.float32), my.astype(np.float32))
    mx, my = _fisheye_maps[(w, h, k)]
    return Image.fromarray(cv2.remap(a, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT))


def camera(canvas, shot, t, focus):
    """always-moving virtual camera (Rick: camera moves ~70% of the time, p50 speed ~4 px/frame on 540w).
    push/pull/truck/tilt chosen per shot, eased, plus a slow handheld float; focus kept in frame."""
    cam = shot.get('cam', 'push'); sid = shot['id']
    tt = min(t, 1.0); e = .45 * tt + .55 * tt * tt * (3 - 2 * tt) + .6 * max(0, t - 1)
    sd = 1 if sid % 2 else -1
    ox = oy = 0.0
    if cam == 'drone':
        z = 1.0 + .26 * e; oy = (e - .5) * .10 * CH
    elif cam == 'pan':
        z = 1.2; ox = (e - .5) * 2 * (CW - CW / z) / 2 * .95 * sd
    elif cam in ('whip', 'fisheye'):
        k = min(1, t / 0.18)
        z = (1.18 + (1.55 - 1.18) * (1 - k) ** 2) if cam == 'whip' else 1.12 + .1 * e
    else:
        mv = sid % 4
        if mv == 0:
            z = 1.04 + .2 * e; ox = (e - .5) * .07 * CW * sd
        elif mv == 1:
            z = 1.18; ox = (e - .5) * 2 * (CW - CW / z) / 2 * .9 * sd
        elif mv == 2:
            z = 1.06 + .18 * e; oy = (.5 - e) * .05 * CH
        else:
            z = 1.24 - .17 * e; ox = (e - .5) * .05 * CW * sd
    vw, vh = CW / z, CH / z
    fx, fy = focus
    w_ = min(1, (z - 1) / .2) * .6
    cx = CW / 2 + (fx - CW / 2) * w_ + ox
    cy = CH / 2 + (fy - CH / 2) * w_ + oy
    tm = t * 1.3 + sid
    cx += 7 * math.sin(tm * 2.1) + 4 * math.sin(tm * 3.7); cy += 5 * math.sin(tm * 1.7 + 1)
    imp = shot.get('flash')
    if imp is not None and imp <= t < imp + 0.25:
        amp = 26 * (1 - (t - imp) / 0.25)
        cx += amp * math.sin(t * 190); cy += amp * math.cos(t * 230)
    if cam == 'whip' and t < 0.18:
        cx += 10 * math.sin(t * 300)
    cx = float(np.clip(cx, vw / 2, CW - vw / 2)); cy = float(np.clip(cy, vh / 2, CH - vh / 2))
    box = (cx - vw / 2, cy - vh / 2, cx + vw / 2, cy + vh / 2)
    return canvas.resize((W, H), Image.BICUBIC, box=box)


HARD_IN = {21, 37}          # impacts cut hard (slap, explosion)
DISS = 8                    # dissolve length in frames (Rick: ~95% of shot changes are 8-frame dissolves)


def trans_kind(sid, idx):
    if sid in HARD_IN or idx == 0:
        return None
    return 'whip' if idx % 5 == 3 else 'dissolve'


def whip_mix(a, b, p, dirn=1):
    """whip-pan: old shot slides out, new slides in, with horizontal motion blur"""
    A = np.asarray(a).astype(np.float32); B = np.asarray(b).astype(np.float32)
    q = p * p * (3 - 2 * p); off = int(W * q) * dirn
    out = np.zeros_like(A)
    if dirn > 0:
        out[:, :W - off] = A[:, off:]; out[:, W - off:] = B[:, :off]
    blur = int(10 + 90 * math.sin(math.pi * p))
    out = cv2.blur(out, (blur, 1))
    return Image.fromarray(out.astype(np.uint8))


class Snow:
    def __init__(self, kind, seed):
        rng = np.random.default_rng(seed)
        n = {'light': 90, 'heavy': 260, 'storm': 520}[kind]
        self.kind = kind
        self.p = rng.random((n, 2)) * [W, H]
        self.r = rng.uniform(1.5, 5.5, n)
        self.v = rng.uniform(0.6, 1.4, n)

    def draw(self, img, time):
        d = ImageDraw.Draw(img, 'RGBA')
        if self.kind == 'storm':
            vx, vy = -1500, 400
        elif self.kind == 'heavy':
            vx, vy = -300, 420
        else:
            vx, vy = -40, 120
        for (x, y), r, v in zip(self.p, self.r, self.v):
            px = (x + vx * v * time) % W
            py = (y + vy * v * time) % H
            if self.kind == 'storm':
                d.line((px, py, px + 0.03 * vx * v, py + 0.03 * vy * v), fill=(255, 255, 255, 150), width=max(1, int(r * 0.6)))
            else:
                d.ellipse((px - r, py - r, px + r, py + r), fill=(255, 255, 255, 170))


EXPLOSION_SHOTS = {37}


def focus_of(sid):
    import scene, glob
    shot = BYID[sid]
    if puppets.chars_shot(sid):
        an = sorted(puppets.logs()[sid]['anchors'].values(), key=lambda a: a['dist'])[0]
        return an['feet'][0], an['feet'][1] - an['h_px'] * .85
    if os.path.exists(os.path.join(scene.PLATES, '%02d.png' % sid)):
        for f in glob.glob(os.path.join(scene.PLATES, 'log_*.json')):
            q = json.load(open(f)).get(str(sid), {}).get('qc', {}).get('chars', {})
            if q:
                hx, hy = list(q.values())[0]['head']
                return hx * CW, (1 - hy) * CH
        return CW / 2, CH / 2
    pl, _ = scene.place_cached(sid)
    if pl:
        c, r = pl[0]
        fx, fy = r['foot']
        return fx, fy - r['s'] * 300 if r['mode'] == 'ground' else 0.45 * CH
    return CW / 2, CH / 2


def base_frame(sid, f, n, focus, cache):
    """camera-framed picture of shot sid at frame f (f may run past n for the outgoing side of a transition)"""
    import scene
    shot = BYID[sid]; t = f / max(1, n - 1)
    if puppets.has(sid):
        canvas = puppets.frame(sid, f, n)
    else:
        anim = bool(shot.get('chars')) or any(sg.get('stamp') or sg.get('write_on') or '~' in str(sg['lines']) for sg in shot.get('signs', []))
        key = round(min(1, t) * 24) if anim else 0
        if key not in cache:
            cache[key] = scene.compose(shot, key / 24 if anim else 0.5)[0]
        canvas = cache[key]
    fr = camera(canvas, shot, t, focus)
    if shot.get('fisheye') or shot.get('cam') == 'fisheye':
        fr = fisheye(fr, 0.35)
    return fr


def render_shot(args):
    sid, s0, s1, subs, prev = args
    import scene
    shot = BYID[sid]
    n = max(1, round(s1 * FPS) - round(s0 * FPS))
    out = f'parts/{sid:02d}.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    focus = focus_of(sid)
    outdoor = sid not in (14, 22, 27, 29, 30, 36)
    snow = Snow(shot.get('snow', 'light'), sid) if outdoor else None
    cache, pcache = {}, {}
    kind = trans_kind(sid, prev[2]) if prev else None
    if prev:
        psid, pn = prev[0], prev[1]; pfocus = focus_of(psid)
    for f in range(n):
        t = f / max(1, n - 1)
        frame = base_frame(sid, f, n, focus, cache)
        if kind and f < DISS:
            q = (f + 1) / (DISS + 1)
            old = base_frame(psid, pn + f, pn, pfocus, pcache)
            frame = Image.blend(old, frame, q) if kind == 'dissolve' else whip_mix(old, frame, q)
        if snow:
            snow.draw(frame, (s0 + f / FPS))
        imp = shot.get('flash')
        if imp is not None and abs(t - imp) < 1.5 / n + 0.001 or (sid in EXPLOSION_SHOTS and f < 2):
            a = np.asarray(frame).astype(np.float32)
            a = cv2.GaussianBlur(a, (0, 0), 6) * 0.5 + np.array([255, 120, 190], np.float32) * 0.5
            frame = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        gt = s0 + f / FPS
        for a, b, txt in subs:
            if a <= gt < b:
                draw_sub(frame, txt)
                break
        p.stdin.write(np.asarray(frame.convert('RGB')).tobytes())
    p.stdin.close(); p.wait()
    return sid, n


if __name__ == '__main__':
    os.makedirs('parts', exist_ok=True)
    segs, total = timeline()
    subs = sub_chunks()
    only = set(int(a) for a in sys.argv[1:])
    jobs = []
    for i, (sid, a, b) in enumerate(segs):
        prev = None
        if i:
            ps, pa, pb = segs[i - 1]; prev = (ps, max(1, round(pb * FPS) - round(pa * FPS)), i)
        if not only or sid in only:
            jobs.append((sid, a, b, subs, prev))
    json.dump(dict(segs=segs, total=total, subs=subs), open('timeline.json', 'w'), indent=1)
    with Pool(4) as pool:
        for sid, n in pool.imap_unordered(render_shot, jobs):
            print('rendered shot', sid, n, 'frames', flush=True)
    with open('parts/list.txt', 'w') as fl:
        for sid, a, b in segs:
            fl.write(f"file '{sid:02d}.mp4'\n")
    print('total', total)
