"""Drawing helpers: backgrounds, flat 2D meme characters, props."""
import math, random, functools
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

CW, CH = 1188, 2112          # canvas (10% bigger than output, for push-in)
W, H = 1080, 1920
SS = 2                        # supersampling for foreground layers
INK = (28, 24, 30, 255)
FONT = '/home/user/everest_build/Montserrat.ttf'
BASE = '/home/user/everest_build/'


@functools.lru_cache(maxsize=64)
def font(size, weight='ExtraBold'):
    f = ImageFont.truetype(FONT, int(size))
    f.set_variation_by_name(weight)
    return f


# ---------------------------------------------------------------- noise utils
def fnoise(w, h, seed=0, octaves=5, base=4):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        g = rng.random((max(2, int(n * h / w)) + 1, n + 1)).astype(np.float32)
        out += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        tot += amp
        amp *= 0.5
    out /= tot
    return np.clip((out - out.min()) / (out.max() - out.min() + 1e-6), 0, 1)


# ---------------------------------------------------------------- grading
LIGHTS = {
    # mul (r,g,b), add(r,g,b), saturation, char tint
    'day':       ((1.00, 1.00, 1.00), (0, 0, 0), 1.0),
    'morning':   ((1.04, 1.01, 0.96), (6, 2, 0), 1.05),
    'afternoon': ((1.06, 0.99, 0.88), (8, 2, -4), 1.08),
    'darkening': ((0.62, 0.64, 0.74), (0, 0, 8), 0.7),
    'dusk':      ((0.95, 0.58, 0.62), (20, 0, 26), 1.15),
    'night':     ((0.22, 0.30, 0.52), (2, 6, 18), 0.8),
    'storm':     ((0.30, 0.33, 0.42), (4, 6, 12), 0.5),
    'fire':      ((0.55, 0.32, 0.30), (30, 6, 0), 1.0),
    'dawn':      ((1.00, 0.72, 0.70), (18, 4, 20), 1.05),
    'golden':    ((1.12, 0.84, 0.52), (16, 6, -6), 1.15),
}
CHAR_TINT = {
    'night': (0.62, 0.68, 0.85), 'storm': (0.62, 0.66, 0.75),
    'dusk': (1.0, 0.86, 0.86), 'darkening': (0.86, 0.86, 0.92),
    'golden': (1.05, 0.95, 0.82), 'dawn': (1.0, 0.92, 0.92), 'fire': (1.0, 0.8, 0.7),
}


def grade(img, light):
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    mul, add, sat = LIGHTS[light]
    lum = a.mean(axis=2, keepdims=True)
    a = lum + (a - lum) * sat
    a = a * np.array(mul, np.float32) + np.array(add, np.float32)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def tint_rgba(layer, light):
    if light not in CHAR_TINT:
        return layer
    a = np.asarray(layer).astype(np.float32)
    a[..., :3] *= np.array(CHAR_TINT[light], np.float32)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


# ---------------------------------------------------------------- plates (AI images)
@functools.lru_cache(maxsize=None)
def plate(name):
    return Image.open(BASE + name).convert('RGB')


def cover(img, w, h, cx=0.5, cy=0.5):
    """scale img to cover (w,h) and crop around (cx,cy)"""
    s = max(w / img.width, h / img.height)
    im = img.resize((math.ceil(img.width * s), math.ceil(img.height * s)), Image.LANCZOS)
    x = int((im.width - w) * cx)
    y = int((im.height - h) * cy)
    return im.crop((x, y, x + w, y + h))


@functools.lru_cache(maxsize=None)
def horizon_plate():
    """sea of clouds + peaks (from the AI drone shot, top part, no characters)"""
    p = plate('shot02.png').crop((0, 0, 768, 600))
    return p


@functools.lru_cache(maxsize=None)
def drone_clean():
    """drone plate with the hero + cart painted out (for the 'stand gone' shot)"""
    p = np.asarray(plate('shot02.png')).copy()
    # clone snow from just below/left of the characters
    patch = p[770:900, 280:500].copy()
    patch = cv2.resize(patch, (220, 140))
    region = p[630:770, 280:500]
    mask = np.zeros(region.shape[:2], np.float32)
    cv2.ellipse(mask, (110, 75), (108, 66), 0, 0, 360, 1, -1)
    mask = cv2.GaussianBlur(mask, (31, 31), 0)[..., None]
    src = cv2.GaussianBlur(patch, (9, 9), 0)
    p[630:770, 280:500] = (region * (1 - mask) + src * mask).astype(np.uint8)
    return Image.fromarray(p)


# ---------------------------------------------------------------- procedural backgrounds
def sky_gradient(w, h, top, bottom):
    t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    a = np.array(top, np.float32) * (1 - t) + np.array(bottom, np.float32) * t
    return np.repeat(a, w, axis=1)


@functools.lru_cache(maxsize=None)
def snow_ground(w, h, seed=1, edge=0.0):
    """RGBA snowy foreground with noisy top edge + rocks"""
    rng = random.Random(seed)
    n = fnoise(w, h, seed, 6, 3)
    base = np.zeros((h, w, 4), np.float32)
    # snow colour: white with blue shadows from noise
    sh = n[..., None]
    snow = np.array([238, 244, 252], np.float32) * (0.82 + 0.18 * sh) + np.array([0, 4, 12]) * (1 - sh)
    base[..., :3] = snow
    # edge: noisy horizon line
    xs = np.arange(w)
    edge_y = (edge * h + 40 * np.sin(xs / 210.0 + seed) + 22 * np.sin(xs / 67.0 + 2 * seed)
              + 60 * (fnoise(w, 8, seed + 7, 3, 2)[4] - 0.5)).astype(np.int32)
    yy = np.arange(h)[:, None]
    alpha = np.clip((yy - edge_y[None, :]) / 3.0, 0, 1)
    base[..., 3] = alpha * 255
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGBA')
    d = ImageDraw.Draw(img)
    # rocks poking through
    for i in range(7):
        rx = rng.randint(-60, w + 60)
        ry = rng.randint(int(h * 0.25), h)
        rs = rng.randint(50, 170) * (0.5 + ry / h)
        pts = [(rx + rs * math.cos(a) * rng.uniform(0.6, 1.2), ry + rs * 0.5 * math.sin(a) * rng.uniform(0.5, 1.1))
               for a in np.linspace(math.pi, 2 * math.pi, 7)]
        pts += [(rx + rs, ry + rs * 0.15), (rx - rs, ry + rs * 0.15)]
        d.polygon(pts, fill=(78, 80, 88, 255))
        d.polygon([(p[0], p[1] + rs * 0.12) for p in pts[:4]] + [(rx, ry)], fill=(58, 60, 68, 255))
        # snow cap on rock
        cap = [(rx + rs * 0.9 * math.cos(a), ry - rs * 0.3 + rs * 0.35 * math.sin(a)) for a in np.linspace(math.pi * 1.1, math.pi * 1.9, 6)]
        d.polygon(cap + [(rx, ry - rs * 0.12)], fill=(240, 245, 252, 255))
    return img.filter(ImageFilter.GaussianBlur(1.2))


@functools.lru_cache(maxsize=None)
def bg_summit(light='day', ground=0.62, blur=0, seed=1):
    """horizon plate on top, snowy ground below. CW x CH"""
    top = cover(horizon_plate(), CW, int(CH * 0.80), 0.5, 0.25)
    sky = Image.fromarray(sky_gradient(CW, CH, (108, 150, 210), (205, 222, 240)).astype(np.uint8))
    sky.paste(top, (0, int(CH * 0.08)))
    # soften the paste seam with gradient
    m = np.zeros((CH, CW), np.float32)
    y0 = int(CH * 0.08)
    m[y0:y0 + 220] = np.linspace(0, 1, 220)[:, None]
    m[y0 + 220:] = 1
    skyarr = sky_gradient(CW, CH, (108, 150, 210), (205, 222, 240))
    comp = np.asarray(sky).astype(np.float32)
    comp = skyarr * (1 - m[..., None]) + comp * m[..., None]
    img = Image.fromarray(comp.astype(np.uint8))
    img = img.filter(ImageFilter.GaussianBlur(1.5))  # distance haze
    g = snow_ground(CW, CH, seed, ground)
    img = img.convert('RGBA')
    img.alpha_composite(g)
    img = grade(img, light)
    if light in ('night', 'storm'):
        img = add_stars(img, ground, seed)
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur))
    return img


def add_stars(img, upto, seed):
    rng = random.Random(seed + 99)
    d = ImageDraw.Draw(img)
    for _ in range(140):
        x, y = rng.randint(0, CW), rng.randint(0, int(CH * 0.35))
        r = rng.choice([1, 1, 1.5, 2])
        c = rng.randint(170, 255)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(c, c, 255))
    return img


@functools.lru_cache(maxsize=None)
def bg_sky(light='day', ridge=True, flare=True, clouds='light', seed=3):
    """low-angle sky background with optional snow ridge at the bottom"""
    tops = {'day': ((70, 120, 200), (185, 212, 240)),
            'afternoon': ((80, 125, 200), (235, 215, 190)),
            'darkening': ((40, 44, 58), (100, 102, 118)),
            'night': ((6, 10, 26), (28, 40, 72)),
            'storm': ((18, 20, 28), (60, 64, 76)),
            'dusk': ((60, 40, 100), (250, 140, 110)),
            'golden': ((110, 120, 190), (255, 190, 110))}
    t, b = tops.get(light, tops['day'])
    a = sky_gradient(CW, CH, t, b)
    n = fnoise(CW, CH, seed, 6, 2)
    if clouds:
        cl = np.clip((n - 0.45) * 2.2, 0, 1)[..., None]
        ccol = {'darkening': (70, 72, 84), 'storm': (44, 46, 56), 'night': (30, 36, 58),
                'dusk': (240, 170, 170), 'golden': (255, 225, 190)}.get(light, (245, 248, 252))
        strength = 0.9 if light in ('darkening', 'storm') else 0.55
        a = a * (1 - cl * strength) + np.array(ccol, np.float32) * cl * strength
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
    if light in ('night', 'storm'):
        img = add_stars(img, 0.5, seed)
    if flare and light in ('day', 'afternoon', 'golden'):
        fl = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
        d = ImageDraw.Draw(fl)
        cx, cy = int(CW * 0.72), int(CH * 0.16)
        for r, al in ((420, 40), (260, 70), (150, 120), (70, 230)):
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 250, 225, al))
        fl = fl.filter(ImageFilter.GaussianBlur(40))
        img.alpha_composite(fl)
    if ridge:
        g = snow_ground(CW, CH, seed + 10, 0.80)
        g = tint_rgba(g, light) if light in CHAR_TINT else g
        img.alpha_composite(g)
    return img.convert('RGB')


@functools.lru_cache(maxsize=None)
def bg_macro(light='day', seed=5):
    """very blurred summit for close-ups"""
    return bg_summit(light, 0.58, 0, seed).filter(ImageFilter.GaussianBlur(22))


@functools.lru_cache(maxsize=None)
def bg_topdown_snow(light='day', seed=8):
    n = fnoise(CW, CH, seed, 7, 3)
    a = np.array([236, 242, 250], np.float32) * (0.8 + 0.2 * n[..., None])
    a[..., 2] += 6 * (1 - n)
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    rng = random.Random(seed)
    for _ in range(26):  # footprints
        x, y = rng.randint(0, CW), rng.randint(0, CH)
        d.ellipse((x, y, x + 34, y + 60), fill=(205, 214, 230))
    return grade(img.filter(ImageFilter.GaussianBlur(1.5)), light)


@functools.lru_cache(maxsize=None)
def bg_frost(light='night', seed=11):
    n = fnoise(CW, CH, seed, 7, 4)
    a = np.array([175, 205, 235], np.float32) * (0.75 + 0.35 * n[..., None])
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    rng = random.Random(seed)
    for _ in range(90):  # frost crystals
        x, y = rng.randint(0, CW), rng.randint(0, CH)
        r = rng.randint(8, 40)
        for k in range(6):
            ang = k * math.pi / 3
            d.line((x, y, x + r * math.cos(ang), y + r * math.sin(ang)), fill=(235, 245, 255), width=2)
    img = img.filter(ImageFilter.GaussianBlur(1))
    return img


# ---------------------------------------------------------------- 2x foreground layer
OUTLINE_MAX = 3.2   # canvas px  (~2.9 px in the 1080x1920 output) -- style rule: thin dark outline


class FG:
    def __init__(self):
        self.im = Image.new('RGBA', (CW * SS, CH * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.max_outline = 0.0

    def _ow(self, w):
        w = min(w, OUTLINE_MAX)
        self.max_outline = max(self.max_outline, w)
        return w

    @staticmethod
    def _p(pts):
        return [(x * SS, y * SS) for x, y in pts]

    def ellipse(self, box, fill=None, outline=INK, width=4):
        x0, y0, x1, y1 = box
        if x1 < x0: x0, x1 = x1, x0
        if y1 < y0: y0, y1 = y1, y0
        self.d.ellipse((x0 * SS, y0 * SS, x1 * SS, y1 * SS), fill=fill, outline=outline, width=max(1, int(self._ow(width) * SS)) if outline else 0)

    def circle(self, cx, cy, r, **k):
        self.ellipse((cx - r, cy - r, cx + r, cy + r), **k)

    def poly(self, pts, fill=None, outline=INK, width=4):
        self.d.polygon(self._p(pts), fill=fill)
        if outline is not None and width > 0:
            pp = self._p(pts)
            self.d.line(pp + [pp[0]], fill=outline, width=max(1, int(self._ow(width) * SS)), joint='curve')

    def line(self, pts, fill=INK, width=6):
        self.d.line(self._p(pts), fill=fill, width=max(1, int(width * SS)), joint='curve')
        # round caps
        r = width * SS / 2
        for x, y in self._p([pts[0], pts[-1]]):
            self.d.ellipse((x - r, y - r, x + r, y + r), fill=fill)

    def rrect(self, box, r, fill=None, outline=INK, width=4):
        x0, y0, x1, y1 = box
        self.d.rounded_rectangle((x0 * SS, y0 * SS, x1 * SS, y1 * SS), radius=r * SS, fill=fill,
                                 outline=outline, width=max(1, int(self._ow(width) * SS)) if outline else 0)

    def arc(self, box, start, end, fill=INK, width=5):
        x0, y0, x1, y1 = box
        self.d.arc((x0 * SS, y0 * SS, x1 * SS, y1 * SS), start, end, fill=fill, width=max(1, int(width * SS)))

    def text(self, xy, s, size, fill=INK, anchor='mm', weight='ExtraBold', stroke=0, stroke_fill=None, angle=0):
        f = font(size * SS, weight)
        if angle == 0:
            self.d.text((xy[0] * SS, xy[1] * SS), s, font=f, fill=fill, anchor=anchor,
                        stroke_width=int(stroke * SS), stroke_fill=stroke_fill)
        else:
            bbox = self.d.textbbox((0, 0), s, font=f, anchor='lt', stroke_width=int(stroke * SS))
            tw, th = bbox[2] + 20, bbox[3] + 20
            t = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
            ImageDraw.Draw(t).text((10, 10), s, font=f, fill=fill, anchor='lt',
                                   stroke_width=int(stroke * SS), stroke_fill=stroke_fill)
            t = t.rotate(angle, expand=True, resample=Image.BICUBIC)
            self.im.alpha_composite(t, (int(xy[0] * SS - t.width / 2), int(xy[1] * SS - t.height / 2)))

    def shadow(self, cx, cy, rx, ry, a=70):
        sh = Image.new('RGBA', (int(rx * 2 * SS + 80), int(ry * 2 * SS + 80)), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse((40, 40, 40 + rx * 2 * SS, 40 + ry * 2 * SS), fill=(30, 36, 60, a))
        sh = sh.filter(ImageFilter.GaussianBlur(max(5, ry * SS * 0.22)))
        self.im.alpha_composite(sh, (int((cx - rx) * SS - 40), int((cy - ry) * SS - 40)))

    def done(self, light=None):
        im = self.im.resize((CW, CH), Image.LANCZOS)
        return tint_rgba(im, light) if light else im


# ---------------------------------------------------------------- characters
HERO = dict(suit=(246, 146, 30), apron=(222, 44, 44), hat='chef')
NERD = dict(suit=(96, 150, 90), hat='headlamp_off', glasses=True, backpack=(150, 90, 60))
OFFICER = dict(suit=(32, 52, 96), hat='cap')
SHERPA = dict(suit=(200, 40, 40), hat='beanie', beanie=(240, 190, 40))


def face(fg, cx, cy, R, expr='deadpan', glasses=False, brow=0.0, blink=False, eye_glow=False, facecol=(255, 255, 255, 255),
         look=(0, 0), goggles_up=False, mask=False):
    fg.circle(cx, cy, R, fill=facecol, outline=INK, width=max(3, R * 0.055))
    ex = R * 0.34
    ey = cy - R * 0.05
    lx, ly = look[0] * R * 0.06, look[1] * R * 0.06
    er = R * 0.075
    if glasses:
        for sx in (-1, 1):
            fg.circle(cx + sx * ex, ey, R * 0.24, fill=(235, 245, 255, 200), outline=INK, width=R * 0.05)
        fg.line([(cx - ex + R * 0.24, ey), (cx + ex - R * 0.24, ey)], width=R * 0.04)
    # eyes
    for sx in (-1, 1):
        if blink or expr == 'laugh':
            fg.arc((cx + sx * ex - er * 1.8, ey - er * 1.2, cx + sx * ex + er * 1.8, ey + er * 1.6), 200, 340, width=R * 0.05)
        else:
            if eye_glow:
                fg.circle(cx + sx * ex, ey, er * 2.4, fill=(255, 40, 30, 90), outline=None, width=0)
                fg.circle(cx + sx * ex, ey, er * 1.3, fill=(255, 30, 20, 255), outline=None, width=0)
            else:
                fg.circle(cx + sx * ex + lx, ey + ly, er, fill=INK, outline=None, width=0)
    # brows: brow param -1 (angry V) .. 0 flat .. 1 raised
    bw = R * 0.26
    by = ey - R * 0.30
    th = R * 0.075
    for sx in (-1, 1):
        x0, x1 = cx + sx * (ex - bw), cx + sx * (ex + bw)   # inner -> outer
        if expr == 'smug':
            lift = (R * 0.12 if sx == 1 else -R * 0.02)
            fg.line([(x0, by - lift * 0.3), (x1, by - lift)], width=th)
        elif expr == 'angry' or brow < -0.3:
            k = max(0.6, -brow) if brow < 0 else 1
            fg.line([(x0, by + R * 0.12 * k), (x1, by - R * 0.10 * k)], width=th * 1.25)
        elif expr == 'sad' or expr == 'cry':
            fg.line([(x0, by - R * 0.10), (x1, by + R * 0.06)], width=th)
        else:
            lift = R * 0.16 * brow
            fg.line([(x0, by - lift), (x1, by - lift)], width=th)
    # mouth
    my = cy + R * 0.42
    mw = R * 0.36
    if expr == 'smug':
        fg.line([(cx - mw, my + R * 0.02), (cx + mw * 0.2, my + R * 0.05), (cx + mw, my - R * 0.08)], width=R * 0.06)
    elif expr == 'angry':
        fg.rrect((cx - mw, my - R * 0.08, cx + mw, my + R * 0.1), R * 0.04, fill=(255, 255, 255, 255), outline=INK, width=R * 0.05)
        for k in range(1, 4):
            xx = cx - mw + k * mw * 0.5
            fg.line([(xx, my - R * 0.08), (xx, my + R * 0.1)], width=R * 0.03)
        fg.line([(cx - mw, my + 0.01), (cx + mw, my + 0.01)], width=R * 0.03)
    elif expr == 'laugh':
        fg.poly([(cx - mw, my - R * 0.1), (cx + mw, my - R * 0.1), (cx, my + R * 0.28)], fill=(120, 20, 30, 255), width=R * 0.05)
    elif expr in ('sad', 'cry'):
        fg.arc((cx - mw, my, cx + mw, my + R * 0.35), 200, 340, width=R * 0.06)
    elif expr == 'surprised':
        fg.ellipse((cx - R * 0.1, my - R * 0.12, cx + R * 0.1, my + R * 0.14), fill=INK)
    elif expr == 'content':
        fg.arc((cx - mw, my - R * 0.3, cx + mw, my + R * 0.05), 20, 160, width=R * 0.06)
    elif expr == 'bite':
        pass
    else:  # deadpan
        fg.line([(cx - mw * 0.8, my), (cx + mw * 0.8, my)], width=R * 0.06)
    if expr == 'cry':  # frozen tears: icicles hanging from eyes
        for sx in (-1, 1):
            x = cx + sx * ex
            fg.poly([(x - er * 1.1, ey + er * 1.4), (x + er * 1.1, ey + er * 1.4), (x, ey + R * 0.75)],
                    fill=(170, 220, 255, 240), outline=(80, 140, 200, 255), width=R * 0.025)
    if goggles_up:
        fg.rrect((cx - R * 0.72, cy - R * 0.78, cx + R * 0.72, cy - R * 0.45), R * 0.15, fill=(60, 60, 70, 255), width=R * 0.04)
        for sx in (-1, 1):
            fg.rrect((cx + sx * R * 0.36 - R * 0.28, cy - R * 0.74, cx + sx * R * 0.36 + R * 0.28, cy - R * 0.49), R * 0.1,
                     fill=(255, 170, 40, 255), width=R * 0.03)
    if mask:
        fg.rrect((cx - R * 0.36, cy + R * 0.22, cx + R * 0.36, cy + R * 0.72), R * 0.18, fill=(70, 70, 80, 255), width=R * 0.04)
        fg.line([(cx + R * 0.3, cy + R * 0.6), (cx + R * 0.9, cy + R * 1.3)], fill=(40, 40, 50, 255), width=R * 0.07)


def headgear(fg, cx, cy, R, kind, col=None, lamp_on=False):
    if kind == 'chef':
        fg.rrect((cx - R * 0.55, cy - R * 1.15, cx + R * 0.55, cy - R * 0.78), R * 0.05, fill=(255, 255, 255, 255), width=R * 0.045)
        for dx, dy, r in ((-0.35, -1.25, 0.32), (0.0, -1.38, 0.38), (0.35, -1.25, 0.32)):
            fg.circle(cx + dx * R, cy + dy * R, r * R, fill=(255, 255, 255, 255), width=R * 0.045)
        fg.rrect((cx - R * 0.53, cy - R * 1.2, cx + R * 0.53, cy - R * 0.8), R * 0.05, fill=(255, 255, 255, 255), outline=None)
        fg.line([(cx - R * 0.55, cy - R * 0.8), (cx + R * 0.55, cy - R * 0.8)], width=R * 0.045)
    elif kind == 'cap':
        fg.poly([(cx - R * 0.9, cy - R * 0.55), (cx - R * 0.75, cy - R * 1.12), (cx + R * 0.75, cy - R * 1.12), (cx + R * 0.9, cy - R * 0.55)],
                fill=(30, 46, 86, 255), width=R * 0.05)
        fg.rrect((cx - R * 1.0, cy - R * 0.66, cx + R * 1.0, cy - R * 0.5), R * 0.05, fill=(20, 24, 40, 255), width=R * 0.04)
        fg.circle(cx, cy - R * 0.85, R * 0.13, fill=(250, 200, 40, 255), width=R * 0.03)
    elif kind == 'beanie':
        fg.poly([(cx - R * 0.92, cy - R * 0.4), (cx - R * 0.8, cy - R * 0.95), (cx, cy - R * 1.15), (cx + R * 0.8, cy - R * 0.95), (cx + R * 0.92, cy - R * 0.4)],
                fill=col + (255,), width=R * 0.05)
        fg.circle(cx, cy - R * 1.18, R * 0.17, fill=(255, 255, 255, 255), width=R * 0.04)
    elif kind in ('headlamp_off', 'headlamp'):
        fg.line([(cx - R * 0.97, cy - R * 0.3), (cx + R * 0.97, cy - R * 0.3)], fill=(40, 40, 46, 255), width=R * 0.12)
        fg.rrect((cx - R * 0.2, cy - R * 0.48, cx + R * 0.2, cy - R * 0.12), R * 0.06, fill=(60, 60, 66, 255), width=R * 0.04)
        fg.circle(cx, cy - R * 0.3, R * 0.1, fill=(255, 240, 150, 255) if lamp_on else (200, 200, 190, 255), width=R * 0.02)
    elif kind == 'hood':
        fg.arc((cx - R * 1.12, cy - R * 1.12, cx + R * 1.12, cy + R * 1.12), 150, 390, fill=col + (255,), width=R * 0.22)


def body(fg, x, y, s, suit=(240, 140, 30), apron=None, arms=('down', 'down'), hands=None, backpack=None,
         legs=True, puffy=True, lean=0.0):
    """x,y = feet centre. returns dict of anchor points"""
    lt = 7 * s
    hip = y - 95 * s
    top = hip - 135 * s
    w = 62 * s
    pts = {}
    if backpack:
        fg.rrect((x + w * 0.25, top - 10 * s, x + w * 1.45, hip - 5 * s), 22 * s, fill=backpack + (255,), width=4 * s)
        fg.rrect((x + w * 0.55, top + 20 * s, x + w * 1.35, top + 70 * s), 10 * s, fill=tuple(int(c * 0.8) for c in backpack) + (255,), width=3 * s)
    if legs:
        for sx in (-1, 1):
            fg.line([(x + sx * 20 * s, hip - 5 * s), (x + sx * 24 * s, y - 8 * s)], width=lt)
            fg.ellipse((x + sx * 24 * s - 16 * s, y - 16 * s, x + sx * 24 * s + 18 * s, y + 4 * s), fill=INK)
    # torso: puffy suit
    fg.rrect((x - w, top, x + w, hip + 8 * s), 40 * s, fill=suit + (255,), width=4.5 * s)
    if puffy:
        for k in (1, 2):
            yy = top + k * (hip - top) / 3
            fg.arc((x - w, yy - 18 * s, x + w, yy + 18 * s), 20, 160, fill=tuple(int(c * 0.72) for c in suit) + (255,), width=3 * s)
    if apron:
        fg.poly([(x - w * 0.62, top + 30 * s), (x + w * 0.62, top + 30 * s), (x + w * 0.78, hip + 6 * s), (x - w * 0.78, hip + 6 * s)],
                fill=apron + (255,), width=3.5 * s)
        fg.line([(x - w * 0.62, top + 30 * s), (x - w * 0.3, top - 2 * s)], fill=apron + (255,), width=5 * s)
        fg.line([(x + w * 0.62, top + 30 * s), (x + w * 0.3, top - 2 * s)], fill=apron + (255,), width=5 * s)
    # arms
    sh_y = top + 30 * s
    for i, sx in enumerate((-1, 1)):
        a = arms[i]
        sh = (x + sx * w * 0.92, sh_y)
        if isinstance(a, tuple):
            hand = (x + a[0] * s, y + a[1] * s)
        elif a == 'down':
            hand = (x + sx * w * 1.25, hip - 10 * s)
        elif a == 'up':
            hand = (x + sx * w * 1.5, top - 110 * s)
        elif a == 'out':
            hand = (x + sx * w * 2.4, sh_y + 20 * s)
        elif a == 'shrug':
            hand = (x + sx * w * 2.0, sh_y - 50 * s)
        elif a == 'cross':
            hand = (x - sx * w * 0.55, sh_y + 45 * s)
        else:
            hand = (x + sx * w * 1.3, hip)
        if a == 'cross':
            fg.line([sh, (x + sx * w * 0.9, sh_y + 60 * s), hand], fill=INK, width=24 * s + 2 * OUTLINE_MAX)
            fg.line([sh, (x + sx * w * 0.9, sh_y + 60 * s), hand], fill=tuple(int(c * 0.9) for c in suit) + (255,), width=24 * s)
        else:
            # puffy sleeve: thick coloured line with outline
            fg.line([sh, hand], fill=INK, width=24 * s + 2 * OUTLINE_MAX)
            fg.line([sh, hand], fill=suit + (255,), width=24 * s)
            fg.circle(hand[0], hand[1], 14 * s, fill=(40, 40, 48, 255), width=3 * s)  # glove
        pts['hand%d' % i] = hand
    pts['head'] = (x, top - 60 * s)
    pts['top'] = top
    pts['hip'] = hip
    return pts


def character(fg, x, y, s, spec, expr='deadpan', arms=('down', 'down'), brow=0.0, blink=False, eye_glow=False,
              facecol=(255, 255, 255, 255), look=(0, 0), headtilt=(0, 0), legs=True, goggles_up=False, mask=False, lamp_on=False,
              shadow=True, Rmul=1.0):
    if shadow:
        fg.shadow(x, y + 2 * s, 100 * s, 18 * s, 150)
    pts = body(fg, x, y, s, spec.get('suit', (200, 200, 200)), spec.get('apron'), arms, backpack=spec.get('backpack'), legs=legs)
    R = 92 * s * Rmul
    hx, hy = x + headtilt[0] * s, pts['top'] - R * 0.78 + headtilt[1] * s
    if spec.get('hat') == 'hood' or spec.get('hood'):
        headgear(fg, hx, hy, R, 'hood', spec.get('hood'))
    face(fg, hx, hy, R, expr, spec.get('glasses', False), brow, blink, eye_glow, facecol, look, goggles_up, mask)
    hat = spec.get('hat')
    if hat and hat != 'hood':
        headgear(fg, hx, hy, R, 'headlamp' if hat == 'headlamp_off' else hat, spec.get('beanie'), lamp_on)
    pts['R'] = R
    pts['headc'] = (hx, hy)
    return pts


# ---------------------------------------------------------------- props
def cart(fg, x, y, s, sign='HOT DOGS', umbrella=False, umb_angle=0, sausages='cooked', burning=False):
    w, h = 230 * s, 150 * s
    fg.shadow(x, y, w * 1.05, 22 * s, 70)
    if umbrella:
        ux = x - w * 0.55
        fg.line([(ux, y - h - 40 * s), (ux + math.sin(umb_angle) * 60 * s, y - h - 330 * s)], fill=(180, 180, 190, 255), width=7 * s)
        cx, cy = ux + math.sin(umb_angle) * 60 * s, y - h - 330 * s
        segs = []
        for k in range(7):
            a0 = math.pi + k * math.pi / 6
            segs.append(a0)
        for k in range(6):
            a0, a1 = math.pi + k * math.pi / 6, math.pi + (k + 1) * math.pi / 6
            rr = 230 * s
            pts = [(cx, cy - 30 * s), (cx + rr * math.cos(a0 + umb_angle), cy + rr * 0.45 * math.sin(a0) * -1 * -1 + 30 * s * 0),
                   (cx + rr * math.cos(a1 + umb_angle), cy)]
            pts = [(cx, cy - 40 * s), (cx + rr * math.cos(a0 + umb_angle * 0.6), cy + 60 * s * abs(math.sin(a0)) * 0 + 50 * s),
                   (cx + rr * math.cos(a1 + umb_angle * 0.6), cy + 50 * s)]
            fg.poly(pts, fill=((230, 50, 40, 255) if k % 2 else (250, 200, 40, 255)), width=3.5 * s)
    # wheels
    for sx in (-1, 1):
        fg.circle(x + sx * w * 0.62, y - 34 * s, 34 * s, fill=(40, 40, 46, 255), width=4 * s)
        fg.circle(x + sx * w * 0.62, y - 34 * s, 13 * s, fill=(180, 180, 190, 255), width=3 * s)
    # box
    fg.rrect((x - w, y - h - 40 * s, x + w, y - 50 * s), 14 * s, fill=(214, 46, 40, 255), width=5 * s)
    fg.rrect((x - w * 0.85, y - h - 20 * s, x + w * 0.85, y - 72 * s), 8 * s, fill=(252, 214, 120, 255), width=4 * s)
    fg.text((x, y - h * 0.5 - 46 * s), sign, 62 * s * (8 / max(8, len(sign))), fill=(176, 30, 30, 255))
    # grill top
    gy = y - h - 40 * s
    fg.rrect((x - w * 0.95, gy - 30 * s, x + w * 0.95, gy + 4 * s), 6 * s, fill=(150, 150, 160, 255), width=4 * s)
    scol = {'cooked': (190, 70, 50, 255), 'pale': (245, 180, 170, 255)}[sausages]
    for k in range(5):
        sx = x - w * 0.6 + k * w * 0.3
        fg.rrect((sx - 30 * s, gy - 46 * s, sx + 30 * s, gy - 26 * s), 10 * s, fill=scol, width=3 * s)
    # bottles
    fg.rrect((x + w * 0.72, gy - 110 * s, x + w * 0.88, gy - 30 * s), 8 * s, fill=(230, 40, 40, 255), width=3.5 * s)
    fg.rrect((x + w * 0.5, gy - 100 * s, x + w * 0.66, gy - 30 * s), 8 * s, fill=(245, 200, 30, 255), width=3.5 * s)
    return dict(grill=(x, gy - 40 * s), w=w)


def wood_sign(fg, cx, cy, wdt, hgt, lines, post=True, size=140, colors=None):
    if post:
        fg.rrect((cx - 26, cy + hgt / 2 - 10, cx + 26, CH + 40), 6, fill=(110, 72, 40, 255), width=5)
    fg.rrect((cx - wdt / 2, cy - hgt / 2, cx + wdt / 2, cy + hgt / 2), 22, fill=(176, 120, 66, 255), width=7)
    rng = random.Random(4)
    for k in range(9):  # wood grain
        yy = cy - hgt / 2 + (k + 0.5) * hgt / 9 + rng.uniform(-6, 6)
        fg.line([(cx - wdt / 2 + 20, yy), (cx - wdt / 2 + 20 + rng.uniform(0.3, 0.9) * (wdt - 40), yy + rng.uniform(-4, 4))],
                fill=(140, 92, 50, 255), width=3)
    # nails
    for sx in (-1, 1):
        for sy in (-1, 1):
            fg.circle(cx + sx * (wdt / 2 - 28), cy + sy * (hgt / 2 - 28), 7, fill=(70, 70, 76, 255), width=2)
    n = len(lines)
    for i, ln in enumerate(lines):
        txt, col = (ln if isinstance(ln, tuple) else (ln, (40, 24, 14, 255)))
        yy = cy + (i - (n - 1) / 2) * size * 1.12
        fg.text((cx, yy), txt, size, fill=col)


def hotdog(fg, x, y, s, ang=0.0, frozen=False, pale=False, bun=True):
    ca, sa = math.cos(ang), math.sin(ang)
    def rot(px, py):
        return (x + px * ca - py * sa, y + px * sa + py * ca)
    if bun:
        pts = [rot(px, py) for px, py in [(-95 * s, -10 * s), (95 * s, -10 * s), (85 * s, 30 * s), (-85 * s, 30 * s)]]
        fg.poly(pts, fill=(230, 170, 90, 255), width=4 * s)
    scol = (170, 220, 255, 255) if frozen else ((245, 182, 172, 255) if pale else (196, 72, 50, 255))
    pts = [rot(px, py) for px, py in [(-120 * s, -30 * s), (120 * s, -30 * s), (128 * s, -12 * s), (120 * s, 6 * s), (-120 * s, 6 * s), (-128 * s, -12 * s)]]
    fg.poly(pts, fill=scol, width=4 * s)
    if not frozen and not pale:
        fg.line([rot(-90 * s, -14 * s), rot(-50 * s, -20 * s), rot(-10 * s, -12 * s), rot(30 * s, -20 * s), rot(70 * s, -12 * s)],
                fill=(250, 210, 40, 255), width=7 * s)
    if frozen:
        for k in range(6):
            px = -100 * s + k * 40 * s
            fg.poly([rot(px, 6 * s), rot(px + 14 * s, 6 * s), rot(px + 7 * s, 40 * s)], fill=(200, 235, 255, 255), width=2 * s)


def sausage_face(fg, x, y, s, ang=0.0, expr='content', towel=False, cucumbers=False, pale=True):
    ca, sa = math.cos(ang), math.sin(ang)
    def rot(px, py):
        return (x + px * ca - py * sa, y + px * sa + py * ca)
    col = (245, 182, 172, 255) if pale else (196, 72, 50, 255)
    pts = [rot(70 * s * math.cos(a), 150 * s * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 30)]
    fg.poly(pts, fill=col, width=5 * s)
    ey = -70 * s
    if cucumbers:
        for sx in (-1, 1):
            c = rot(sx * 28 * s, ey)
            fg.circle(c[0], c[1], 26 * s, fill=(150, 210, 90, 255), width=3 * s)
            fg.circle(c[0], c[1], 17 * s, fill=(210, 240, 170, 255), outline=None, width=0)
    else:
        for sx in (-1, 1):
            c = rot(sx * 26 * s, ey)
            fg.arc((c[0] - 14 * s, c[1] - 10 * s, c[0] + 14 * s, c[1] + 12 * s), 200, 340, width=5 * s)
    m = rot(0, ey + 50 * s)
    fg.arc((m[0] - 26 * s, m[1] - 22 * s, m[0] + 26 * s, m[1] + 10 * s), 20, 160, width=5 * s)
    if towel:
        tp = [rot(px, py) for px, py in [(-72 * s, -118 * s), (72 * s, -118 * s), (62 * s, -170 * s), (0, -190 * s), (-62 * s, -170 * s)]]
        fg.poly(tp, fill=(255, 255, 255, 255), width=4 * s)
        fg.line([rot(-60 * s, -132 * s), rot(60 * s, -132 * s)], fill=(120, 190, 240, 255), width=6 * s)


def pot(fg, cx, cy, wdt, hgt, steam=0.0, t=0.0):
    # back rim
    fg.ellipse((cx - wdt / 2, cy - hgt * 0.12, cx + wdt / 2, cy + hgt * 0.12), fill=(90, 96, 106, 255), width=6)
    # water
    fg.ellipse((cx - wdt / 2 + 14, cy - hgt * 0.1 + 6, cx + wdt / 2 - 14, cy + hgt * 0.1), fill=(150, 200, 230, 255), outline=None)
    return (cx, cy)


def pot_front(fg, cx, cy, wdt, hgt):
    pts = [(cx - wdt / 2, cy)] + [(cx - wdt / 2 + 6, cy + hgt)] + [(cx + wdt / 2 - 6, cy + hgt), (cx + wdt / 2, cy)]
    fg.poly(pts, fill=(168, 176, 188, 255), width=7)
    fg.arc((cx - wdt / 2, cy - hgt * 0.12, cx + wdt / 2, cy + hgt * 0.12), 0, 180, width=7)
    for sx in (-1, 1):
        fg.rrect((cx + sx * wdt / 2 - (40 if sx > 0 else -10) - 15, cy + hgt * 0.15, cx + sx * wdt / 2 + (40 if sx > 0 else -40) + 15, cy + hgt * 0.27), 10,
                 fill=(60, 60, 66, 255), width=5)
    fg.line([(cx - wdt * 0.38, cy + hgt * 0.35), (cx - wdt * 0.3, cy + hgt * 0.85)], fill=(220, 226, 236, 180), width=10)


def steam(fg, cx, cy, wdt, t, n=5, alpha=150, height=500):
    for k in range(n):
        x = cx - wdt / 2 + (k + 0.5) * wdt / n
        ph = t * 3 + k * 1.7
        pts = []
        for j in range(12):
            yy = cy - j * height / 12
            pts.append((x + 30 * math.sin(ph + j * 0.6), yy))
        fg.line(pts, fill=(255, 255, 255, int(alpha * (0.6 + 0.4 * math.sin(ph)))), width=18)
