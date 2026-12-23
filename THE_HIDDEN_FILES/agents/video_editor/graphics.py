"""Graphics, drawn with Skia over a numpy frame. g(b, p, t, d): b.a = RGBA pixels, b.c = canvas, t seconds since start, d length."""
import json, math
import cv2, numpy as np, skia
from agents.common import FONTS, ROOT, W, H

INK, PAPER, AMBER, RED, GREEN, STEEL, DIM = 0xFF07090C, 0xFFEDE7DA, 0xFFE9A53B, 0xFFE0402F, 0xFF55B889, 0xFF8FB3C9, 0xFF9A958A
STATUS = {"confirmed": (GREEN, "CONFIRMED BY RECORDS"), "cover": (AMBER, "OFFICIAL STATEMENT · COVER STORY"), "witness": (STEEL, "WITNESS ACCOUNT"), "unverified": (RED, "UNVERIFIED"), "unknown": (0xFFB9B2A2, "STILL UNKNOWN")}
_tf = {}


def font(n, size):
    if n not in _tf:
        f = {"head": "Oswald-600.ttf", "headb": "Oswald-700.ttf", "headl": "Oswald-400.ttf", "body": "Inter-Regular.otf", "bodym": "Inter-Medium.otf", "bodys": "Inter-SemiBold.otf", "bodyi": "Inter-Italic.otf"}.get(n)
        _tf[n] = skia.Typeface.MakeFromFile(str(FONTS / f)) if f else skia.Typeface("DejaVu Sans Mono", skia.FontStyle.Bold() if n == "monob" else skia.FontStyle.Normal())
    f = skia.Font(_tf[n], size); f.setSubpixel(True); f.setEdging(skia.Font.Edging.kAntiAlias); return f


clamp = lambda x, a=0., b=1.: a if x < a else b if x > b else x
def ease(x): x = clamp(x); return 1 - (1 - x) ** 3
def sm(x): x = clamp(x); return x * x * (3 - 2 * x)
R = skia.Rect.MakeXYWH


def paint(color, alpha=1., stroke=0, blur=0, cap=False):
    q = skia.Paint(Color=color, AntiAlias=True); q.setAlphaf(((color >> 24) & 255) / 255 * clamp(alpha))
    if stroke:
        q.setStyle(skia.Paint.kStroke_Style); q.setStrokeWidth(stroke); q.setStrokeJoin(skia.Paint.kRound_Join)
        if cap: q.setStrokeCap(skia.Paint.kRound_Cap)
    if blur: q.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    return q


def tw(s, n, size, track=0): return font(n, size).measureText(s) + track * max(len(s) - 1, 0)


def text(c, s, x, y, n="body", size=36, color=PAPER, align="l", alpha=1., track=0, shadow=0):
    if alpha <= .003 or not s: return
    f = font(n, size); w = tw(s, n, size, track); x0 = x - (w / 2 if align == "c" else w if align == "r" else 0)
    for q, off in ([(paint(0xFF000000, alpha * .9, blur=shadow), 2)] if shadow else []) + [(paint(color, alpha), 0)]:
        if track:
            cx = x0
            for ch in s: c.drawString(ch, cx, y + off, f, q); cx += f.measureText(ch) + track
        else: c.drawString(s, x0, y + off, f, q)


def wrap(s, n, size, width):
    L, cur = [], ""
    for w in s.split():
        t = (cur + " " + w).strip()
        if cur and tw(t, n, size) > width: L.append(cur); cur = w
        else: cur = t
    return L + [cur]


_bg = {}
def backdrop(b, t, tint=(24, 30, 38)):
    if tint not in _bg:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32); r = np.hypot((x - W * .5) / 1.35, y - H * .44) / 820
        v = np.clip(1 - r, 0, 1)[..., None] ** 1.3; im = np.array([7, 9, 12], np.float32) + v * np.array(tint, np.float32) * 1.25
        im += np.random.default_rng(1).normal(0, 1.1, (H, W, 1)); im = np.dstack([im.clip(0, 255), np.full((H, W), 255, np.float32)]); _bg[tint] = im.astype(np.uint8)
    b.a[:] = _bg[tint]; c = b.c; o = (t * 6) % 80
    for i in range(-1, 26): c.drawLine(i * 80 + o, 0, i * 80 + o, H, paint(STEEL, .045, 1))
    for i in range(-1, 15): c.drawLine(0, i * 80 + o * .5, W, i * 80 + o * .5, paint(STEEL, .045, 1))


def heading(c, s, t, sub=None, y=150):
    a = ease(t / .7); c.drawRect(R(140, y - 48, 8, 58 * a), paint(AMBER)); text(c, s, 174 - 22 * (1 - a), y, "head", 56, PAPER, alpha=a, track=3)
    if sub: text(c, sub, 174, y + 48, "body", 28, DIM, alpha=ease((t - .3) / .7))


def note(c, s, t, y=968): text(c, s, W / 2, y, "body", 24, DIM, "c", alpha=ease((t - .8) / .8))


def typed(s, t, cps=26): return s[:int(max(0, t) * cps)]


# ------------------------------------------------------------------ overlays
def title(b, p, t, d):
    c = b.c; a = ease(t / 1.1); k = 1 + .03 * t / d
    c.save(); c.translate(W / 2, 500); c.scale(k, k); c.translate(-W / 2, -500)
    text(c, "THE HIDDEN FILES", W / 2, 330, "bodys", 30, AMBER, "c", ease(t / .8), 14, 8)
    text(c, p["a"], W / 2, 545, "headb", 196 * min(1, 1500 / tw(p["a"], "headb", 196, 12)), PAPER, "c", a, 12, 20)
    w = 520 * ease((t - .5) / 1); c.drawRect(R(W / 2 - w / 2, 594, w, 4), paint(AMBER))
    text(c, p["b"], W / 2, 668, "headl", 50, PAPER, "c", ease((t - .8) / .9), 5, 10); c.restore()


def chapter(b, p, t, d):
    c = b.c; f = typed(f"FILE {p['n']:02d}", t - .2, 14)
    text(c, f, 150, 470, "mono", 40, AMBER, track=4, shadow=6)
    size = 124
    while tw(p["title"], "headb", size, 4) > 1620: size -= 4
    a = ease((t - .45) / .8); text(c, p["title"], 146 - 26 * (1 - a), 610, "headb", size, PAPER, alpha=a, track=4, shadow=18)
    c.drawRect(R(150, 652, 300 * ease((t - .7) / .9), 5), paint(AMBER))


def status(c, kind, t, d, right=False):
    col, s = STATUS[kind]; a = ease((t - .5) / .5) * (1 - sm((t - d + .4) / .4))
    if a <= 0: return
    w = tw(s, "bodys", 25, 2) + 74; c.save(); c.translate(W - 120 - w if right else 0, 0); c.drawRoundRect(R(60, 56, w, 50), 6, 6, paint(0xFF000000, .62 * a)); c.drawRect(R(60, 56, 5, 50), paint(col, a))
    c.drawCircle(88, 81, 7, paint(col, a * (.65 + .35 * math.sin(t * 5)))); text(c, s, 108, 90, "bodys", 25, PAPER, alpha=a, track=2); c.restore()


def source(c, s, t, d):
    a = ease((t - .15) / .4) * .72; text(c, s, W - 44, H - 34, "bodym", 21, PAPER, "r", a, 0, 5)


def lower(c, name, role, t, d):
    a = ease((t - .4) / .6) * (1 - sm((t - min(d, 7) + .5) / .5))
    if a <= 0: return
    w = max(tw(name, "head", 50, 2), tw(role, "body", 27)) + 70; x = 90 - 30 * (1 - a)
    c.drawRect(R(x, 770, w, 118), paint(0xFF000000, .66 * a)); c.drawRect(R(x, 770, 6, 118), paint(AMBER, a))
    text(c, name, x + 32, 826, "head", 50, PAPER, alpha=a, track=2); text(c, role, x + 32, 867, "body", 27, 0xFFCFC8B8, alpha=a)


def caption(c, lines):
    n = len(lines)
    for k, l in enumerate(lines):
        y = 990 - (n - 1 - k) * 56; w = tw(l, "bodys", 40); c.drawRoundRect(R(W / 2 - w / 2 - 18, y - 43, w + 36, 57), 8, 8, paint(0xFF000000, .62)); text(c, l, W / 2, y, "bodys", 40, 0xFFFFFFFF, "c")


# ------------------------------------------------------------------ full-frame graphics
def memo(b, p, t, d):
    backdrop(b, t, (34, 32, 26)); c = b.c; a = ease(t / .9); k = 1 + .035 * t / max(d, 1)
    c.save(); c.translate(W / 2, 540 + 70 * (1 - a)); c.rotate(-1.6 + .6 * a); c.scale(k, k)
    r = R(-560, -430, 1120, 860); c.drawRect(r.makeOffset(16, 24), paint(0xFF000000, .7, blur=30)); c.drawRect(r, paint(0xFFE6DFCC)); ink = 0xFF23211D
    c.drawRect(R(-560, -430, 1120, 860), paint(0xFFB7A98A, .5, 3)); text(c, "SUMMARY OF RECORD", 0, -352, "mono", 26, ink, "c", .7, 5)
    text(c, p["head"], 0, -262, "monob", 56, ink, "c", a, 4); c.drawLine(-480, -222, 480, -222, paint(ink, .8, 3))
    for i, l in enumerate(p["lines"]): text(c, typed(l, t - .7 - i * .75, 44), -470, -128 + i * 92, "mono", 37, ink)
    c.drawLine(-480, 280, 480, 280, paint(ink, .4, 1)); text(c, p["src"], 0, 330, "mono", 23, ink, "c", .75)
    h = clamp((t - .7 - len(p["lines"]) * .75) / .16)
    if h > 0:
        c.translate(290, 236); c.rotate(-9); z = 1 + 1.3 * (1 - h) ** 2; c.scale(z, z); w = tw(p["stamp"], "headb", 92, 8)
        c.drawRoundRect(R(-w / 2 - 26, -92, w + 52, 122), 8, 8, paint(0xFFB02A1E, .85 * h, 7)); text(c, p["stamp"], 0, 0, "headb", 92, 0xFFB02A1E, "c", .85 * h, 8)
    c.restore(); note(c, "Graphic, not a facsimile of a document", t, 1040)


def flow(b, p, t, d):
    backdrop(b, t); c = b.c; heading(c, p["title"], t); n = len(p["steps"]); gx = 1500 / (n - 1)
    xs = [210 + i * gx for i in range(n)]; ys = [760, 400, 330, 430, 720]
    q = sm(t / max(d * .8, 1.5)) * (n - 1); path = skia.Path(); path.moveTo(xs[0], ys[0]); N = 160; pos = (xs[0], ys[0])
    def P(u):
        i = min(int(u), n - 2); f = u - i; g = lambda a: a[max(0, min(n - 1, i - 1))], ; y = [ys[max(0, i - 1)], ys[i], ys[i + 1], ys[min(n - 1, i + 2)]]
        return xs[i] + (xs[i + 1] - xs[i]) * f, .5 * (2 * y[1] + (y[2] - y[0]) * f + (2 * y[0] - 5 * y[1] + 4 * y[2] - y[3]) * f * f + (3 * y[1] - y[0] - 3 * y[2] + y[3]) * f ** 3)
    for i in range(1, N + 1):
        u = (n - 1) * i / N
        if u > q: break
        pos = P(u); path.lineTo(*pos)
    er = skia.Path(); er.addCircle(960, 2660, 1850); c.drawPath(er, paint(STEEL, .10)); c.drawPath(er, paint(STEEL, .6, 3))
    c.drawPath(path, paint(AMBER, .5, 12, blur=8)); c.drawPath(path, paint(AMBER, 1, 5, cap=True)); c.drawCircle(*pos, 12, paint(PAPER))
    for i, s in enumerate(p["steps"]):
        a = ease((q - i + .15) / .25); c.drawCircle(xs[i], ys[i], 17 * a, paint(INK)); c.drawCircle(xs[i], ys[i], 17 * a, paint(AMBER, a, 5)); text(c, f"{i+1}", xs[i], ys[i] - 88, "mono", 28, AMBER, "c", a); text(c, s, xs[i], ys[i] - 42, "head", 46, PAPER, "c", a, 2, 8)
    note(c, "Schematic", t)


def ledger(b, p, t, d):
    backdrop(b, t, (40, 24, 22)); c = b.c; heading(c, p["title"], t); n = len(p["rows"]); gap = (d - 1.8) / n
    for i, (k, s) in enumerate(p["rows"]):
        x, y = 172 + (i % 2) * 810, 300 + (i // 2) * 155; tt = t - .5 - i * gap; a = ease(tt / .5); c.drawRect(R(x, y - 66, 770, 118), paint(STEEL, .07)); c.drawRect(R(x, y - 66, 6, 118), paint(RED, a))
        text(c, k, x + 78, y + 22, "headb", 74, PAPER, "c", .25 + .75 * a); text(c, s, x + 160 - 16 * (1 - a), y + 16, "head", 50, RED, alpha=a, track=1)
    note(c, "Source: CIA, declassified history of CORONA", t)


def compare(b, p, t, d):
    backdrop(b, t); c = b.c; heading(c, p["title"], t); mx = max(r[1] for r in p["rows"])
    for i, (k, v, s) in enumerate(p["rows"]):
        q = sm((t - .6 - i * 1.3) / 1.4); y = 330 + i * 270; col = STEEL if i == 0 else AMBER; text(c, k, 172, y, "bodys", 38, PAPER, alpha=ease((t - .5 - i * 1.2) / .5), track=1)
        c.drawRect(R(172, y + 30, 1150, 104), paint(STEEL, .08)); w = 1150 * v / mx * q; c.drawRect(R(172, y + 30, w, 104), paint(col))
        if q > 0: text(c, f"{v*q:.2f}".rstrip("0") if q >= 1 else f"{v*q:.2f}", 1350, y + 112, "headb", 100, PAPER); text(c, s, 1560, y + 104, "headl", 44, col, alpha=q)
    text(c, p["unit"], 172, 840, "body", 30, DIM, alpha=ease((t - 1) / .6)); note(c, p["note"], t)


def bars(b, p, t, d):
    backdrop(b, t); c = b.c; heading(c, p["title"], t, p["sub"]); X = lambda v: 560 + 1140 * v / 100
    for v in range(0, 101, 25): c.drawLine(X(v), 300, X(v), 780, paint(STEEL, .22, 2)); text(c, str(v), X(v), 830, "body", 30, DIM, "c")
    for i, (k, lo, hi) in enumerate(p["rows"]):
        q = sm((t - .8 - i * max(2.2, d * .38)) / 1.1); y = 380 + i * 210; col = RED if i == 0 else GREEN; text(c, k, 172, y + 66, "head", 46, PAPER, alpha=ease((t - .5) / .5))
        if q > 0: c.drawRoundRect(R(X(lo), y, max(8, (X(hi) - X(lo)) * q), 104), 8, 8, paint(col)); text(c, f"{lo} TO {hi}", X(lo) + 30 if i == 0 else X(hi) + 34, y + 72, "headb", 60, INK if i == 0 else PAPER, alpha=sm((q - .6) / .4))
    note(c, p["note"], t)


def quote(b, p, t, d):
    backdrop(b, t, (32, 28, 24)); c = b.c; size = 96; L = wrap(p["text"], "headl", size, 1400); y = 440 - (len(L) - 1) * size * .6; n = 0
    text(c, "\u201C", 230, y + 80, "headb", 320, AMBER, "c", ease(t / .6))
    for i, ln in enumerate(L):
        x = 350
        for wd in ln.split(): text(c, wd, x, y + i * size * 1.3, "headl", size, PAPER, alpha=ease((t - .3 - n * .12) / .5)); x += tw(wd + " ", "headl", size); n += 1
    yy = y + len(L) * size * 1.3 + 30; a = ease((t - 1.4) / .7); c.drawRect(R(350, yy - 30, 100 * a, 4), paint(AMBER)); text(c, p["by"], 350, yy + 40, "bodys", 40, PAPER, alpha=a, track=1); text(c, p["src"], 350, yy + 92, "body", 28, 0xFFB9B2A2, alpha=a)


# ------------------------------------------------------------------ globe
USSR = {"643", "804", "112", "398", "860", "795", "417", "762", "268", "051", "031", "498", "440", "428", "233"}
_tex = {}


def _polys():
    tj = json.loads((ROOT / "assets/data/countries-50m.json").read_text()); s, o = tj["transform"]["scale"], tj["transform"]["translate"]; arcs = []
    for a in tj["arcs"]: arcs.append(np.cumsum(np.array(a, np.float64), 0) * s + o)
    ring = lambda r: np.concatenate([arcs[i] if i >= 0 else arcs[~i][::-1] for i in r])
    for g in tj["objects"]["countries"]["geometries"]:
        for P in ([g["arcs"]] if g["type"] == "Polygon" else g.get("arcs", [])): yield str(g.get("id")), [ring(r) for r in P]


def texture(shade):
    f = ROOT / f"cache/globe_{shade or 'plain'}.png"
    if shade not in _tex:
        if not f.exists():
            TW, TH = 8192, 4096; im = np.full((TH, TW, 3), (15, 21, 29), np.uint8); q = lambda r, k=0: np.int32(np.c_[(r[:, 0] + 180 + k) / 360 * TW, (90 - r[:, 1]) / 180 * TH] * 16); L = []
            for cid, rs in _polys():                       # countries across the 180th meridian: unwrap, then draw shifted copies
                U = []
                for r in rs:
                    if cid == "010":                              # Antarctica: open the outline at the date line and close it over the pole
                        if r[:, 1].min() < -89: continue
                        j = np.abs(np.diff(r[:, 0], append=r[0, 0])); k = int(j.argmax())
                        if j[k] > 180: r = np.roll(r, -k - 1, 0); U.append(np.r_[r, [[r[-1, 0], -90], [r[0, 0], -90]]]); continue
                        U.append(r); continue
                    r = np.c_[np.degrees(np.unwrap(np.radians(r[:, 0]))), r[:, 1]]
                    U.append(r)
                L += [(cid, U, k) for k in (-360, 0, 360) if U[0][:, 0].min() + k < 180 and U[0][:, 0].max() + k > -180]
            for cid, rs, k in L: cv2.fillPoly(im, [q(r, k) for r in rs], (118, 58, 44) if shade == "ussr" and cid in USSR else (48, 60, 72), cv2.LINE_AA, 4)
            for cid, rs, k in L:
                if not (shade == "ussr" and cid in USSR): cv2.polylines(im, [q(r, k) for r in rs], True, (92, 112, 128), 3, cv2.LINE_AA, 4)
            for k in range(-180, 181, 15): cv2.line(im, (int((k + 180) / 360 * TW), 0), (int((k + 180) / 360 * TW), TH), (38, 50, 62), 2)
            for k in range(-75, 90, 15): cv2.line(im, (0, int((90 - k) / 180 * TH)), (TW, int((90 - k) / 180 * TH)), (38, 50, 62), 2)
            f.parent.mkdir(exist_ok=True); t = f.with_name(f".{__import__('os').getpid()}.png"); cv2.imwrite(str(t), im); t.rename(f)
        _tex[shade] = cv2.imread(str(f))
    return _tex[shade]


class Ortho:
    def __init__(self, lat, lon, zoom, cx=W / 2, cy=560): self.f, self.l, self.r, self.cx, self.cy = math.radians(lat), math.radians(lon), 430 * zoom, cx, cy
    def pt(self, lat, lon, h=1.):
        f, l = math.radians(lat), math.radians(lon) - self.l; x = math.cos(f) * math.sin(l) * h; y = (math.cos(self.f) * math.sin(f) - math.sin(self.f) * math.cos(f) * math.cos(l)) * h
        z = (math.sin(self.f) * math.sin(f) + math.cos(self.f) * math.cos(f) * math.cos(l)) * h; return self.cx + x * self.r, self.cy - y * self.r, z > 0 or x * x + y * y > 1
    def draw(self, b, tex):
        s = 2; y, x = np.mgrid[0:H // s, 0:W // s].astype(np.float32); X = (x * s - self.cx) / self.r; Y = (self.cy - y * s) / self.r; rr = X * X + Y * Y; Z = np.sqrt(np.clip(1 - rr, 0, 1))
        lat = np.arcsin(np.clip(Y * math.cos(self.f) + Z * math.sin(self.f), -1, 1)); lon = np.arctan2(X, Z * math.cos(self.f) - Y * math.sin(self.f)) + self.l
        u = ((lon + math.pi) / (2 * math.pi) % 1) * tex.shape[1]; v = (math.pi / 2 - lat) / math.pi * tex.shape[0]
        im = cv2.remap(tex, u, v, cv2.INTER_LINEAR if self.r > 700 else cv2.INTER_AREA if False else cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP).astype(np.float32)
        lit = np.clip(.45 + .75 * (Z * .75 - X * .28 + Y * .3), .15, 1.25); edge = np.clip((1 - np.sqrt(rr)) * self.r / 3, 0, 1); im = im * (lit * edge)[..., None]
        glow = np.exp(-np.clip(np.sqrt(rr) - 1, 0, None) * 9) * (1 - edge); im += glow[..., None] * np.array([34, 52, 66], np.float32); im = cv2.resize(im.clip(0, 255).astype(np.uint8), (W, H), interpolation=cv2.INTER_CUBIC)
        m = cv2.resize(np.maximum(edge, glow), (W, H))[..., None]; b.a[..., :3] = (b.a[..., :3] * (1 - m) + im * 1.0).clip(0, 255).astype(np.uint8)


def track(o, c, k, q, col, w=3, inc=80., h=1.06):
    """one schematic near-polar orbit, node longitude k; drawn to fraction q"""
    front, back = skia.Path(), skia.Path(); pen = [True, True]; last = None
    for i in range(int(220 * clamp(q)) + 1):
        u = 2 * math.pi * i / 220 - math.pi / 2; la = math.degrees(math.asin(math.sin(math.radians(inc)) * math.sin(u))); lo = k + math.degrees(math.atan2(math.cos(math.radians(inc)) * math.sin(u), math.cos(u))); x, y, v = o.pt(la, lo, h); last = (x, y, v); P, j = (front, 0) if v else (back, 1)
        (P.moveTo if pen[j] else P.lineTo)(x, y); pen[j] = False; pen[1 - j] = True
    c.drawPath(back, paint(col, .12, w)); c.drawPath(front, paint(col, .9, w, cap=True)); return last


def view(p, t, d):
    q = sm(t / min(3.2, max(1.6, d * .5))) if p.get("from") else 1; f = p.get("from", [p["lat"], p["lon"], p["zoom"]]); dl = (p["lon"] - f[1] + 180) % 360 - 180
    return Ortho(f[0] + (p["lat"] - f[0]) * q, f[1] + dl * q + .8 * t * (0 if p["zoom"] > 1.9 else 1), (f[2] + (p["zoom"] - f[2]) * q) * (1 + .012 * t)), q


def globe(b, p, t, d):
    backdrop(b, t, (14, 20, 28)); o, q = view(p, t, d); o.draw(b, texture(p.get("shade"))); c = b.c
    if p.get("orbit"): s = track(o, c, p["lon"] - 90, t / (d * .85), AMBER); c.drawCircle(s[0], s[1], 9, paint(PAPER, 1 if s[2] else .2))
    if p.get("line"):
        L = p["line"]; n = len(L) - 1; e = sm((t - 1.4) / max(1.5, d * .45)) * n; path = skia.Path(); N = 60 * n; k = None
        for i in range(N + 1):
            u = i / 60
            if u > e: break
            j = min(int(u), n - 1); f = u - j; k = o.pt(L[j][0] + (L[j + 1][0] - L[j][0]) * f, L[j][1] + (L[j + 1][1] - L[j][1]) * f); (path.lineTo if i else path.moveTo)(k[0], k[1])
        c.drawPath(path, paint(RED, .5, 12, blur=8)); c.drawPath(path, paint(RED, 1, 5, cap=True))
        if k: c.drawCircle(k[0], k[1], 10, paint(PAPER))
    for i, (la, lo, s) in enumerate(p.get("pts", [])):
        x, y, v = o.pt(la, lo); a = ease((q - .75) / .25) * ease((t - 1.2 - i * .5) / .5) if v else 0
        if a <= 0: continue
        z = (t * .7 + i * .3) % 1; c.drawCircle(x, y, 10 + 46 * z, paint(AMBER, a * (1 - z), 3)); c.drawCircle(x, y, 9, paint(AMBER, a)); left = i % 2 == 1; w = tw(s, "bodys", 31, 1); X = x + (-34 - w if left else 34)
        c.drawRect(R(X - 12, y - 30, w + 24, 48), paint(0xFF000000, .6 * a)); text(c, s, X, y + 6, "bodys", 31, PAPER, alpha=a, track=1)
    cap(c, p, t)


def cap(c, p, t):
    a = ease((t - .5) / .7)
    if p.get("cap"): c.drawRect(R(90, 868, 6, 92 if p.get("sub") else 58), paint(AMBER, a)); text(c, typed(p["cap"], t - .5, 30), 120, 916, "head", 56, PAPER, track=2, shadow=10)
    if p.get("sub"): text(c, p["sub"], 122, 956, "body", 27, 0xFFCFC8B8, alpha=ease((t - 1.2) / .6), shadow=6)


def orbit(b, p, t, d):
    backdrop(b, t, (14, 20, 28)); o = Ortho(48, 62 + 1.2 * t, 1.12); o.draw(b, texture("ussr")); c = b.c; n = p["passes"]; u = sm(t / (d * .9)) * n
    for i in range(n):
        if u > i: s = track(o, c, 165 - i * 23.6 - 90, u - i, AMBER, 3, 80, 1.05)
        if i <= u < i + 1: c.drawCircle(s[0], s[1], 11, paint(PAPER, 1 if s[2] else .2))
    text(c, str(min(n, int(u) + 1)), 1780, 300, "headb", 200, AMBER, "r", ease(t / .6)); text(c, "PASS", 1780, 348, "bodys", 32, PAPER, "r", ease(t / .6), 4); cap(c, p, t)


def credits(b, p, t, d):
    backdrop(b, t, (18, 20, 24)); c = b.c; L = p["lines"]; h = sum(x[2] * 1.62 for x in L); y = 1000 - (h + 420) * t / d
    for s, n, size, col in L:
        if -50 < y < H + 60: text(c, s, W / 2, y, n, size, col, "c", clamp((y - 40) / 120) * clamp((H - 30 - y) / 120))
        y += size * 1.62


G = {k: globals()[k] for k in "title chapter memo flow ledger compare bars quote globe orbit credits".split()}
