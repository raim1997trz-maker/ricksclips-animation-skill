"""Stage 2: build each shot = 3D background + in-scene text on detected objects + flat 2D characters,
with automatic placement (feet on ground via sky/depth masks) and character QC (rule R5)."""
import math, pickle, functools, random
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
import gfx, rc, relight
from gfx import FG, CW, CH, INK, character, hotdog, sausage_face, font
from shots import SHOTS

BYID = {s['id']: s for s in SHOTS}
SPECS = {
    'hero': dict(suit=(246, 146, 30), apron=(222, 44, 44), hat='chef'),
    'nerd': dict(suit=(96, 150, 90), hat='headlamp_off', glasses=True, backpack=(150, 90, 60)),
    'officer': dict(suit=(32, 52, 96), hat='cap'),
    'sherpa': dict(suit=(200, 40, 40), hat='beanie', beanie=(240, 190, 40)),
    'climber_blue': dict(suit=(60, 120, 220), hood=(60, 120, 220)),
    'climber_green': dict(suit=(60, 170, 90), hood=(60, 170, 90)),
    'climber_yellow': dict(suit=(240, 200, 40), hood=(240, 200, 40)),
    'climber_purple': dict(suit=(140, 80, 200), hood=(140, 80, 200)),
    'climber_pink': dict(suit=(240, 100, 160), hood=(240, 100, 160)),
}


def src_id(shot):
    return shot.get('reuse', shot['id'])


@functools.lru_cache(None)
def load_bg(sid):
    shot = BYID[sid]
    base = src_id(shot)
    while 'reuse' in BYID[base]:
        base = BYID[base]['reuse']
    img = Image.open(f'bg/{base:02d}.png').convert('RGB')
    an = pickle.load(open(f'bg/{base:02d}.an.pkl', 'rb'))
    if shot.get('grade'):
        img = gfx.grade(img, shot['grade'])
    big = img.resize((CW, CH), Image.LANCZOS)
    # gentle sharpen after upscaling
    big = big.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    return img, an, big


def up(mask):
    return cv2.resize(mask.astype(np.float32), (CW, CH), interpolation=cv2.INTER_LINEAR) > 0.5


import os
SEG = pickle.load(open('bg/seg_cache.pkl', 'rb')) if os.path.exists('bg/seg_cache.pkl') else {}
PLACE = pickle.load(open('bg/place_cache.pkl', 'rb')) if os.path.exists('bg/place_cache.pkl') else {}


def seg_on(sid, text):
    if (sid, text) not in SEG:
        SEG[(sid, text)] = _seg_on(sid, text)
    return SEG[(sid, text)]


def _seg_on(sid, text):
    import qc
    img, an, big = load_bg(sid)
    m = qc.seg(img, [text])[0]
    comp, st = qc.largest_component(m > 0.4)
    if comp is None:
        comp, st = qc.largest_component(m > 0.25)
    return comp, st


# ------------------------------------------------------------------ in-scene text
def draw_sign(fg, box, lines, t, sign):
    x0, y0, x1, y1 = box
    bw, bh = (x1 - x0) * 0.82, (y1 - y0) * 0.78
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    n = len(lines)
    # fit font size
    size = bh / n / 1.15
    for ln in lines:
        txt = ln[0] if isinstance(ln, tuple) else ln
        txt = txt.replace('~', '')
        w = font(100).getlength(txt) / 100
        size = min(size, bw / max(w, 1e-3))
    size = max(20, size)
    for i, ln in enumerate(lines):
        txt, col = (ln if isinstance(ln, tuple) else (ln, None))
        if sign.get('stamp') and t < (i + 1) / (n + 1):
            txt = txt.replace('X', '')
        color = {'red': (205, 30, 30, 235), None: (48, 30, 18, 235)}[col]
        if sign.get('frost'):
            color = (250, 252, 255, 215)
        yy = cy + (i - (n - 1) / 2) * size * 1.15
        # strike-through markup  ~old~ new
        if '~' in txt:
            parts = txt.split('~')
            old, rest = parts[1], ''.join(parts[2:])
            full = old + rest
            fw = font(size).getlength(full)
            left = cx - fw / 2
            fg.text((left, yy), full, size, fill=color, anchor='lm')
            ow = font(size).getlength(old)
            if t > 0.25:
                k = min(1, (t - 0.25) / 0.2)
                fg.line([(left - 6, yy + size * 0.05), (left + (ow + 12) * k, yy - size * 0.05)], fill=(205, 30, 30, 240), width=size * 0.12)
            continue
        if sign.get('write_on'):
            k = min(1, max(0, t * 1.6 - i * 0.25))
            if k <= 0:
                continue
            # reveal by clipping characters
            txt = txt[:max(1, int(len(txt) * k))]
        if col == 'red' and t < 0.4 and any('~' in (l[0] if isinstance(l, tuple) else l) for l in lines):
            continue  # new price appears after the strike
        fg.text((cx, yy), txt, size, fill=color)
        if sign.get('stamp') and 'X' in ln and t >= (i + 1) / (n + 1):
            pass


# ------------------------------------------------------------------ items carried by 2D characters
def draw_item(fg, item, pts, s, t):
    hx, hy = pts['hand0']
    R = pts['R']
    if item == 'cash':
        for k in range(3):
            fg.rrect((hx - 10 * s + k * 8 * s, hy - 70 * s - k * 6 * s, hx + 90 * s + k * 8 * s, hy - 20 * s - k * 6 * s), 4 * s,
                     fill=(150, 210, 150, 255), width=3)
        for k in range(5):
            xx = hx + k * 20 * s
            fg.poly([(xx, hy - 20 * s), (xx + 8 * s, hy - 20 * s), (xx + 4 * s, hy + 10 * s)], fill=(210, 240, 255, 255), width=1.5)
    elif item == 'ketchup':
        fg.rrect((hx - 18 * s, hy - 90 * s, hx + 18 * s, hy + 10 * s), 10 * s, fill=(225, 35, 35, 255), width=3)
        fg.rrect((hx - 8 * s, hy - 115 * s, hx + 8 * s, hy - 88 * s), 4 * s, fill=(240, 240, 240, 255), width=3)
    elif item == 'frozen_dog':
        hotdog(fg, hx + 60 * s, hy - 10 * s, 0.7 * s, ang=-0.5 + 0.8 * min(1, t * 2.2), frozen=True, bun=False)
    elif item == 'hotdog_mouth':
        cx, cy = pts['headc']
        hotdog(fg, cx + R * 0.05, cy + R * 0.55, R / 260, ang=0.05)
    elif item == 'floppy':
        # tongs + pale floppy sausage drooping
        fg.line([(hx, hy), (hx + 120 * s, hy - 160 * s)], fill=(170, 170, 180, 255), width=7 * s)
        fg.line([(hx + 10 * s, hy), (hx + 135 * s, hy - 150 * s)], fill=(150, 150, 160, 255), width=7 * s)
        tipx, tipy = hx + 128 * s, hy - 158 * s
        wob = math.sin(t * 18) * 25 * s * (1 - t)
        pts_s = [(tipx - 80 * s - wob, tipy + 120 * s), (tipx - 30 * s, tipy + 20 * s), (tipx, tipy),
                 (tipx + 30 * s, tipy + 20 * s), (tipx + 80 * s + wob, tipy + 120 * s)]
        fg.line(pts_s, fill=INK, width=44 * s)
        fg.line(pts_s, fill=(246, 186, 176, 255), width=38 * s)


def draw_bag(fg, pts, s, tag=None):
    x, top = pts['head'][0], pts['top']
    bx0, by0 = x - 150 * s, top - 280 * s
    fg.rrect((bx0, by0, bx0 + 300 * s, by0 + 300 * s), 60 * s, fill=(214, 186, 140, 255), width=3)
    fg.line([(bx0 + 30 * s, by0 + 40 * s), (bx0 + 270 * s, by0 + 40 * s)], fill=(150, 120, 80, 255), width=6 * s)
    fg.text((bx0 + 150 * s, by0 + 160 * s), 'BUNS', 70 * s, fill=(120, 70, 30, 255))
    if tag:
        fg.rrect((bx0 + 190 * s, by0 + 220 * s, bx0 + 330 * s, by0 + 290 * s), 8 * s, fill=(255, 255, 255, 255), width=2.5)
        fg.text((bx0 + 260 * s, by0 + 255 * s), tag, 34 * s, fill=(30, 30, 30, 255))


# ------------------------------------------------------------------ placement + QC
def arm_targets(arms, s, x, near_dx=0):
    out = []
    for i, a in enumerate(arms):
        sx = -1 if i == 0 else 1
        if a == 'grill':
            out.append((190, -250))
        elif a == 'give':
            out.append((150, -250))
        elif a == 'take':
            out.append((-150, -250))
        elif a == 'slap':
            out.append((230, -330))
        elif a == 'point':
            out.append((-240, -420))
        elif a == 'tongs':
            out.append((80, -260))
        else:
            out.append(a)
    return tuple(out)


def place(shot):
    """compute placement for each character + R5 checks. returns list of placements, report"""
    img, an, big = load_bg(shot['id'])
    sky = up(an['sky'])
    dep = cv2.resize(an['depth'], (CW, CH))
    an_big = dict(sky=sky, depth=dep)
    import qc
    props = np.zeros((CH, CW), bool)
    for name, m in an.get('props', {}).items():
        props |= up(m)
    out, rep = [], []
    for c in shot.get('chars', []):
        r = dict(who=c['who'], mode=c['mode'])
        s = c['h'] * CH / 400.0
        if c['mode'] in ('closeup', 'behind'):
            s *= 0.72          # RicksClips heads are big: a close-up is waist-up, not a face filling the frame
        x = c['x'] * CW
        if c['mode'] == 'ground':
            near_bottom = None
            if c.get('near'):
                comp, st = seg_on(src_id(shot) if 'reuse' not in shot else shot['reuse'], c['near'])
                if comp is not None:
                    k = CW / img.size[0]
                    px, py, pw, ph = [v * k for v in st[:4]]
                    # lowest point of the object (wheels / legs) from a looser mask
                    import qc as _qc
                    loose = _qc.seg(img, [c['near']])[0] > 0.2
                    cols = loose[:, int(st[0]):int(st[0] + st[2])]
                    rows = np.nonzero(cols.any(axis=1))[0]
                    near_bottom = (rows.max() if len(rows) else st[1] + st[3]) * k
                    # stand beside the prop, feet on the same ground line as its base
                    x = px - 0.12 * CW if c['x'] * CW < px + pw / 2 else px + pw + 0.12 * CW
                    half = 0.24 * 400 * s + 0.02 * CW   # keep the whole body inside the frame
                    x = float(np.clip(x, half, CW - half))
                    c = dict(c, y=(near_bottom - 0.01 * CH) / CH)
            if c.get('occluder'):
                # vendor stands BEHIND the 3D prop: feet hidden by it, standing on the ground line just behind its base
                comp, st = seg_on(src_id(shot) if 'reuse' not in shot else shot['reuse'], c['occluder'])
                if comp is not None:
                    k = CW / img.size[0]
                    px, py, pw, ph = [v * k for v in st[:4]]
                    x = float(np.clip(c['x'] * CW, px + 0.25 * pw, px + 0.75 * pw))
                    fy = int(py + ph * 0.74)   # waist at the counter: legs hidden by the cart, body above it
                    r.update(foot=(int(x), fy), moved_px=0, on_ground=True, shadow=False, occluded_by=c['occluder'])
                    r['s'] = s
                    out.append((c, r)); rep.append(r)
                    continue
            on = None
            if c.get('on'):
                comp, st = seg_on(src_id(shot) if 'reuse' not in shot else shot['reuse'], c['on'])
                on = up(comp) if comp is not None else None
            fp = qc.find_foot_point(an_big, x, c['y'] * CH, prefer_mask=on, exclude=props if not c.get('on') else None,
                                    min_depth=0.25 if c['h'] < 0.3 else 0.35)
            if fp is None:
                fp = qc.find_foot_point(an_big, x, c['y'] * CH, prefer_mask=on, exclude=None, min_depth=0.0, radius=0.6)
            fx, fy = fp
            # depth consistency: keep the requested size at the requested point, scale by relative depth
            d_req = float(dep[min(CH - 1, int(c['y'] * CH)), min(CW - 1, int(x))])
            d_got = float(dep[fy, fx])
            if d_req > 0.05:
                s *= float(np.clip((d_got / d_req) ** 0.6, 0.75, 1.3))
            # keep the head inside the frame
            top = fy - 400 * s - (110 * s if c['who'] == 'hero' else 0)
            if top < 0.03 * CH:
                s *= (fy - 0.03 * CH) / (fy - top)
            under = sky[min(CH - 1, fy + 4):min(CH, fy + int(0.03 * CH)), max(0, fx - 20):fx + 20]
            r.update(foot=(fx, fy), moved_px=round(math.hypot(fx - x, fy - c['y'] * CH)),
                     on_ground=bool(under.size == 0 or under.mean() < 0.2), shadow=True)
            if near_bottom is not None:
                r['same_ground_line_as_prop'] = bool(abs(fy - near_bottom) < 0.05 * CH)
        R_ = 92 * s
        hy_ = 0.42 * CH
        head_sky = sky[int(max(0, hy_ - R_)):int(hy_ + R_), int(max(0, x - R_)):int(x + R_)]
        if c['mode'] == 'behind' and (head_sky.size == 0 or float(head_sky.mean()) < 0.5):
            c = dict(c, mode='closeup', rise=False)
            r.update(mode='closeup', autofix='head would be hidden by terrain -> close-up')
        if c['mode'] == 'closeup' and shot.get('signs'):
            # auto-fix R6c: keep the close-up character clear of the in-scene text
            sid_ = src_id(shot) if 'reuse' not in shot else shot['reuse']
            while 'reuse' in BYID[sid_]:
                sid_ = BYID[sid_]['reuse']
            _, box, _ = board_patch(sid_, shot['signs'][0]['target'])
            if box is not None:
                half = 130 * s
                if x + half > box[0] and x - half < box[2]:
                    left_room, right_room = box[0], CW - box[2]
                    s *= 0.75; half = 130 * s
                    x = (box[0] - half * 0.6) if left_room > right_room else (box[2] + half * 0.6)
                    r.update(autofix='moved clear of the sign text')
        if c['mode'] in ('closeup', 'behind'):
            fx, fy = x, 0.42 * CH + 302 * s + (0.05 * CH if c['mode'] == 'behind' else 0)
            jid = f"s{shot['id']:02d}_{len(out)}"
            if rc.has(jid):   # RicksClips rig: put the head centre at 40% of the frame height
                _, fp_, hp_, _ = rc.load(jid, int(400 * s))
                fy = 0.40 * CH + (fp_[1] - hp_[1]) + (0.05 * CH if c['mode'] == 'behind' else 0)
            fy = max(fy, CH * 1.08)   # close-up: legs always leave the frame (never 'floating' feet)
            r.update(foot=(fx, fy), feet_offscreen=bool(fy > CH * 1.05), shadow=False)
        if c['mode'] == 'airborne':
            fx, fy = x, c['y'] * CH
            r.update(foot=(fx, fy), shadow=False)
        elif c['mode'] == 'inpot':
            comp, st = seg_on(src_id(shot) if 'reuse' not in shot else shot['reuse'], c['target'])
            if comp is not None:
                bx, by, bw, bh = [v * CW / img.size[0] for v in st[:4]]
                fx, fy = bx + bw / 2, by + bh * 0.30
                r.update(rim=by + bh * 0.30, found=True)
            else:
                fx, fy = x, 0.6 * CH
                r.update(found=False)
            r.update(foot=(fx, fy), scale_w=bw if comp is not None else CW * 0.6)
        r['s'] = s
        out.append((c, r))
        rep.append(r)
    return out, rep


LAST_METRICS = []


REL_CACHE = {}
LIGHT_EST = {}


def light_for(shot):
    sid = shot['id']
    if sid not in LIGHT_EST:
        img, an, big = load_bg(sid)
        LIGHT_EST[sid] = relight.estimate(big, up(an['sky']), shot['light'])
    return LIGHT_EST[sid]


def _blue_face(lay):
    a = np.asarray(lay).copy()
    white = (a[..., 0] > 225) & (a[..., 1] > 225) & (a[..., 2] > 225) & (a[..., 3] > 200)
    a[white, 0] = 168; a[white, 1] = 204; a[white, 2] = 252
    return Image.fromarray(a, 'RGBA')


def _static_char(shot, i, c, r, jid):
    """placed + relit character layer and its ground shadow layer (cached: depends only on the shot, not on t)"""
    key = (shot['id'], i, jid)
    if key in REL_CACHE:
        return REL_CACHE[key]
    img, an, big = load_bg(shot['id'])
    L = light_for(shot)
    hpx = int(400 * r['s'])
    im, foot, head, hr = rc.load(jid, hpx)
    fx, fy = r['foot']
    ox, oy = int(round(fx - foot[0])), int(round(fy - foot[1]))
    lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    if c.get('face') == 'blue':
        im = _blue_face(im)
    if c.get('lean'):
        im = im.rotate(-c['lean'] * 0.5, center=foot, resample=Image.BICUBIC)
    lay.paste(im, (ox, oy), im)
    body_on = float(np.asarray(lay)[..., 3].sum()) / max(1.0, float(np.asarray(im)[..., 3].sum()))
    np_id = jid + '_np'
    face_cover = 0.0
    if rc.has(np_id):
        im2, *_ = rc.load(np_id, hpx)
        if c.get('face') == 'blue':
            im2 = _blue_face(im2)
        a1, a2 = np.asarray(im)[..., 3], np.asarray(im2)[..., 3]
        hx, hy = head
        y0, y1 = int(max(0, hy - hr * 0.5)), int(min(a1.shape[0], hy + hr * 0.05))   # eyes band
        x0, x1 = int(max(0, hx - hr * 0.6)), int(min(a1.shape[1], hx + hr * 0.6))
        reg = (a1[y0:y1, x0:x1].astype(int) - a2[y0:y1, x0:x1].astype(int)) > 0
        # pixels the prop adds over the face that differ in colour from the no-prop render
        c1 = np.asarray(im)[y0:y1, x0:x1, :3].astype(int); c2 = np.asarray(im2)[y0:y1, x0:x1, :3].astype(int)
        changed = (np.abs(c1 - c2).sum(-1) > 60) | reg
        face_cover = float(changed.mean()) if changed.size else 0.0
    hc = (head[0] + ox, head[1] + oy)
    centre = (fx, fy - hpx * 0.55)
    shadow = None
    extra = {}
    if c['mode'] == 'ground':
        lay = relight.sink_feet(lay, (fx, fy), hpx)
    base = lay
    for boost in (1.0, 1.4, 1.9):          # R7 auto-fix: strengthen the shading until it reads
        lay, lm = relight.relight_char(base, L, centre, hpx, boost)
        if lm.get('shade_ratio', 1) <= 0.88:
            break
    if c['mode'] == 'ground' and not r.get('occluded_by'):
        dep = cv2.resize(an['depth'], (CW, CH))
        dv = float(dep[min(CH - 1, int(fy)), min(CW - 1, max(0, int(fx)))])
        lay, extra = relight.match_focus_haze(lay, big, (fx - hpx * 0.4, fy - hpx * 0.6, fx + hpx * 0.4, fy + 0.04 * CH), dv, shot['light'])
        shadow = relight.ground_shadows((CW, CH), lay, (fx, fy), hpx, L, up(an['sky']))
    mt = rc.meta()[jid]
    u = hpx / (mt['ground'] - mt['headY'] + mt['headR'])
    sk = next((j['strokeK'] for j in _jobs() if j['id'] == jid), 1.0)
    info = dict(face_cover=face_cover, body_on_screen=round(body_on, 3), head=hc, R=hr, metrics=dict(lm, **extra), outline_px=round(6 * sk * u, 2))
    REL_CACHE[key] = (lay, shadow, info)
    return REL_CACHE[key]


@functools.lru_cache(None)
def _jobs():
    return tuple(rc.all_jobs())


def draw_chars(shot, placements, t, light):
    fg = FG()
    out = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    metrics = []
    omax = 0.0
    for i, (c, r) in enumerate(placements):
        who = c['who']
        fx, fy = r['foot']
        if who in ('sausages_towels', 'sausage_cucumber'):
            jid = f"s{shot['id']:02d}_{i}"
            w = r['scale_w']
            rim = r.get('rim', fy)
            # sit IN the water: water surface from segmentation (the pot bbox top is the far rim, too high)
            g_ = cv2.GaussianBlur(np.asarray(load_bg(shot['id'])[2].convert('L')).astype(np.float32), (0, 0), 9)
            wm = g_ > np.quantile(g_[CH // 3:], 0.6); wm[:CH // 3] = False      # bright boiling water in the pot
            n_, lab_, st_, _ = cv2.connectedComponentsWithStats(wm.astype(np.uint8))
            if n_ > 1:
                kk_ = 1 + int(np.argmax(st_[1:, 4]))
                wy = st_[kk_, 1]
                row = np.nonzero(lab_[min(CH - 1, wy + int(0.05 * CH))] == kk_)[0]
                if len(row):
                    rim, fx, w = wy + 0.09 * CH, float(row.mean()), float(st_[kk_, 2]) * 0.7
            L = light_for(shot)
            items = [(-0.25, 0.0), (0.0, 0.0), (0.25, 0.0)] if who == 'sausages_towels' else [(0.0, 0.0)]
            hpx = int(w * (0.55 if who == 'sausages_towels' else 0.85))
            lay = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
            yy = np.arange(CH)[:, None]
            cut = np.clip((rim + 0.02 * hpx - yy) / max(2, 0.03 * hpx), 0, 1)   # soft water line at the rim
            lms = []
            for k, (dx, _) in enumerate(items):
                im, foot, head, hr = rc.load(jid, hpx)
                ang = dx * 40 if who == 'sausages_towels' else 18
                bob = 8 * math.sin(t * 6 + k)
                im = im.rotate(ang, center=foot, resample=Image.BICUBIC)
                cx_, by_ = fx + dx * w, rim + 0.30 * hpx + bob     # bottom third under the water line
                one = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
                one.paste(im, (int(cx_ - foot[0]), int(by_ - foot[1])), im)
                a_ = np.asarray(one).copy()
                a_[..., 3] = (a_[..., 3] * cut).astype(np.uint8)
                b_ = Image.fromarray(a_, 'RGBA')
                for boost in (1.0, 1.4, 1.9):
                    one, lm = relight.relight_char(b_, L, (cx_, rim - hpx * 0.4), hpx, boost)
                    if lm.get('shade_ratio', 1) <= 0.88:
                        break
                lms.append(lm)
                out.alpha_composite(one)
            lm = min(lms, key=lambda m: -m.get('shade_ratio', 1))
            sk_ = next((j['strokeK'] for j in _jobs() if j['id'] == jid), 0.45)
            opx = 6 * sk_ * hpx / 495
            metrics.append(dict(who=who, face_covered=0.0, head_on_screen=1.0, visible_fraction=1.0, relight=lm, outline_px=round(opx, 2)))
            omax = max(omax, opx)
            continue
        jid = f"s{shot['id']:02d}_{i}"
        st = rc.STAGE.get((shot['id'], i), {})
        if st.get('alt') and rc.has(jid + '_alt'):
            at = st['alt']['at']
            at = shot.get('flash', 0.45) if at == 'flash' else at
            if t >= at:
                jid = jid + '_alt'
        lay, shadow, info = _static_char(shot, i, c, r, jid)
        before = float(np.asarray(lay)[..., 3].sum()) + 1
        # per-frame motion (applied after the relight so the light stays put)
        dx = dy = 0.0
        ang = 0.0
        if c.get('rise'):
            dy = (1 - min(1, t / 0.5)) ** 2 * 0.35 * CH
        if c.get('shake'):
            dx, ang = 14 * math.sin(t * 40), 3 * math.sin(t * 53)
        if c.get('hit') and t > shot.get('flash', 0.45):
            ang = -18
        if c['mode'] == 'airborne' and c.get('spin'):
            ang = -360 * t * 0.8
        if ang:
            pivot = (fx, fy - 200 * r['s']) if c['mode'] == 'airborne' else (fx, fy)
            lay = lay.rotate(ang, center=pivot, resample=Image.BICUBIC)
        if dx or dy:
            lay = lay.transform(lay.size, Image.AFFINE, (1, 0, -dx, 0, 1, -dy), resample=Image.BILINEAR)
        if c.get('occluder') and r.get('occluded_by'):
            comp, _ = seg_on(src_id(shot) if 'reuse' not in shot else shot['reuse'], c['occluder'])
            om = cv2.GaussianBlur(cv2.resize(comp.astype(np.float32), (CW, CH)), (0, 0), 1.5)
            a = np.asarray(lay).copy()
            a[..., 3] = (a[..., 3].astype(np.float32) * (1 - np.clip(om, 0, 1))).astype(np.uint8)
            lay = Image.fromarray(a, 'RGBA')
        if c['mode'] == 'behind':
            img, an, big = load_bg(shot['id'])
            skym = cv2.resize(an['sky'].astype(np.uint8) * 255, lay.size, interpolation=cv2.INTER_LINEAR)
            a = np.asarray(lay).copy()
            a[..., 3] = (a[..., 3].astype(np.float32) * (skym / 255.0)).astype(np.uint8)
            lay = Image.fromarray(a, 'RGBA')
        if False and c.get('lamp'):   # the nerd design has no head lamp
            hx, hy = info['head']; R = info['R']
            beam = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
            ImageDraw.Draw(beam).polygon([(hx, hy - R * 0.3), (hx - 500, hy + 900), (hx + 300, hy + 1000)], fill=(255, 240, 170, 60))
            out.alpha_composite(beam.filter(ImageFilter.GaussianBlur(15)))
        if shadow is not None:
            out.alpha_composite(shadow)
        after = float(np.asarray(lay)[..., 3].sum())
        out.alpha_composite(lay)
        hx, hy = info['head'][0] + dx, info['head'][1] + dy
        R = info['R']
        on_screen = float(np.clip((min(CW, hx + R) - max(0, hx - R)) * (min(CH, hy + R) - max(0, hy - R)) / (4 * R * R), 0, 1))
        omax = max(omax, info['outline_px'])
        metrics.append(dict(who=who, face_covered=round(info['face_cover'], 3), head_on_screen=round(on_screen, 3),
                            visible_fraction=round(after / before, 3), body_on_screen=info['body_on_screen'], mode=c['mode'], relight=info['metrics'], outline_px=info['outline_px']))
    sl = fg.done(light if light in gfx.CHAR_TINT else None)
    if sl.size != (CW, CH):
        sl = sl.resize((CW, CH), Image.LANCZOS)
    out.alpha_composite(sl)
    LAST_METRICS[:] = metrics
    return out, max(omax, fg.max_outline)


@functools.lru_cache(None)
def board_patch(sid, target):
    """repaint the detected board: heavy blur inside the (eroded) mask keeps its colour and lighting but removes
    any letters SDXL invented. returns (RGBA patch layer, text box, gibberish_text_fraction_before)"""
    import qc
    img, an, big = load_bg(sid)
    base = sid
    comp, st = seg_on(base, target)
    if comp is None:
        return None, None, 0.0
    m = up(comp).astype(np.uint8)
    x, y, w, h = cv2.boundingRect(m)
    # a tall box = board + post: keep the upper, board-shaped part
    if h > 1.4 * w:
        h = int(w * 0.9)
        m[y + h:] = 0
    txt = qc.seg(img, ['text letters'])[0]
    gib = float(((cv2.resize(txt, (CW, CH)) > 0.4) & (m > 0)).sum() / max(1, m.sum()))
    er = cv2.erode(m, np.ones((15, 15), np.uint8))
    a = np.asarray(big).astype(np.float32)
    blur = cv2.GaussianBlur(a, (0, 0), 18)
    feather = cv2.GaussianBlur(er.astype(np.float32), (0, 0), 4)[..., None]
    rgba = np.concatenate([blur, feather * 255], axis=2)
    patch = Image.fromarray(np.clip(rgba, 0, 255).astype(np.uint8), 'RGBA')
    ex, ey, ew, eh = cv2.boundingRect(er) if er.any() else (x, y, w, h)
    return patch, (ex, ey, ex + ew, ey + eh), gib


def sign_layer(shot, t):
    if not shot.get('signs'):
        return None, []
    fg = FG()
    rep = []
    img, an, big = load_bg(shot['id'])
    patches = []
    for sg in shot['signs']:
        sid = src_id(shot) if 'reuse' not in shot else shot['reuse']
        while 'reuse' in BYID[sid]:
            sid = BYID[sid]['reuse']
        patch, box, gib = board_patch(sid, sg['target'])
        if patch is None:
            rep.append(dict(target=sg['target'], found=False))
            continue
        if not sg.get('frost'):
            patches.append(patch)
        draw_sign(fg, box, sg['lines'], t, sg)
        n = len(sg['lines'])
        cap = min((box[3] - box[1]) * 0.78 / n / 1.15 * 0.72, 999)
        rep.append(dict(target=sg['target'], found=True, box=[int(v) for v in box], gibberish_removed=round(gib, 3),
                        area=round((box[2] - box[0]) * (box[3] - box[1]) / (CW * CH), 4), cap_height_px=round(cap)))
    lay = fg.done()
    if patches:
        base = Image.new('RGBA', lay.size, (0, 0, 0, 0))
        for p in patches:
            base.alpha_composite(p)
        base.alpha_composite(lay)
        lay = base
    # painted-on look: slight blur + multiply-ish (keep alpha)
    lay = lay.filter(ImageFilter.GaussianBlur(0.6))
    return lay, rep


PLATES = os.environ.get('PLATES', 'world/plates_final')


@functools.lru_cache(None)
def _plate(path):
    im = Image.open(path).convert('RGB')
    if im.size != (CW, CH):
        im = im.resize((CW, CH), Image.LANCZOS)
    return im


def compose_plate(shot, t):
    """3D world plate (characters are cards inside the 3D scene; in-world text is real geometry)"""
    sid = shot['id']; base = os.path.join(PLATES, '%02d.png' % sid); alt = os.path.join(PLATES, '%02d_alt.png' % sid)
    path = base
    if os.path.exists(alt):
        st = rc.STAGE.get((sid, 1 if sid == 21 else 0), {}).get('alt', {})
        at = st.get('at', .5); at = shot.get('flash', .45) if at == 'flash' else at
        if t >= at:
            path = alt
    return _plate(path).copy(), dict(signs=[], chars=[], char_metrics=[], outline_max_canvas_px=0, plate=path)


def compose(shot, t):
    if os.path.exists(os.path.join(PLATES, '%02d.png' % shot['id'])):
        return compose_plate(shot, t)
    img, an, big = load_bg(shot['id'])
    canvas = big.convert('RGBA')
    sl, srep = sign_layer(shot, t)
    if sl is not None:
        canvas.alpha_composite(sl)
    placements, crep = place_cached(shot['id'])
    metrics = []
    if placements:
        cl, omax = draw_chars(shot, placements, t, shot['light'])
        canvas.alpha_composite(cl)
        metrics = list(LAST_METRICS)
        ca = np.asarray(cl)[..., 3]
        for sg in srep:
            if sg.get('found'):
                x0, y0, x1, y1 = sg['box']
                reg = ca[max(0, y0):y1, max(0, x0):x1]
                sg['covered_by_character'] = round(float((reg > 128).mean()) if reg.size else 0, 3)
    else:
        omax = 0
    return canvas.convert('RGB'), dict(signs=srep, chars=crep, char_metrics=metrics, outline_max_canvas_px=round(omax, 2))


def place_cached(sid):
    if sid not in PLACE:
        PLACE[sid] = place(BYID[sid])
    return PLACE[sid]
