"""Animated documentary graphics, drawn with Skia. Every function: g(c, p, t, d) where
c = canvas (1920x1080), p = params, t = seconds since the graphic appeared, d = its length."""
import json, math
import skia
from agents.common import FONTS, ROOT

W, H = 1920, 1080
INK, PAPER, AMBER, RED, GREEN, STEEL, DIM = 0xFF0C0D10, 0xFFECE6D8, 0xFFE8A33D, 0xFFD3412E, 0xFF57B083, 0xFF8FB3C9, 0xFF8C8778
_tf = {}


def font(name, size):
    if name not in _tf:
        f = {"head": "Oswald-600.ttf", "headb": "Oswald-700.ttf", "headl": "Oswald-400.ttf", "body": "Inter-Regular.otf",
             "bodym": "Inter-Medium.otf", "bodys": "Inter-SemiBold.otf", "bodyi": "Inter-Italic.otf"}.get(name)
        _tf[name] = skia.Typeface.MakeFromFile(str(FONTS / f)) if f else skia.Typeface("DejaVu Serif", skia.FontStyle.Bold() if name == "serifb" else skia.FontStyle.Normal())
    ft = skia.Font(_tf[name], size)
    ft.setSubpixel(True)
    ft.setEdging(skia.Font.Edging.kAntiAlias)
    return ft


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def ease(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def sm(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def paint(color, alpha=1.0, stroke=0, blur=0, cap=False):
    q = skia.Paint(Color=color, AntiAlias=True)
    q.setAlphaf(((color >> 24) & 255) / 255 * clamp(alpha))
    if stroke:
        q.setStyle(skia.Paint.kStroke_Style)
        q.setStrokeWidth(stroke)
        q.setStrokeJoin(skia.Paint.kRound_Join)
        if cap:
            q.setStrokeCap(skia.Paint.kRound_Cap)
    if blur:
        q.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    return q


def tw(s, name, size, track=0):
    f = font(name, size)
    return f.measureText(s) + track * max(len(s) - 1, 0)


def text(c, s, x, y, name="body", size=36, color=PAPER, align="l", alpha=1.0, track=0, shadow=0):
    if alpha <= 0.003 or not s:
        return
    f = font(name, size)
    w = tw(s, name, size, track)
    x0 = x - (w / 2 if align == "c" else w if align == "r" else 0)
    passes = ([(paint(0xFF000000, alpha * 0.85, blur=shadow), 2)] if shadow else []) + [(paint(color, alpha), 0)]
    for q, off in passes:
        if track:
            cx = x0
            for ch in s:
                c.drawString(ch, cx, y + off, f, q)
                cx += f.measureText(ch) + track
        else:
            c.drawString(s, x0, y + off, f, q)


def wrap(s, name, size, width):
    lines, cur = [], ""
    for w in s.split():
        t = (cur + " " + w).strip()
        if cur and tw(t, name, size) > width:
            lines.append(cur)
            cur = w
        else:
            cur = t
    return lines + [cur]


_bd = {}


def backdrop(c, t, tint=0xFF171B22, grid=True):
    if tint not in _bd:                      # the gradient is slow to rasterize, so draw it once
        s = skia.Surface(W, H); k = s.getCanvas(); k.clear(INK)
        k.drawPaint(skia.Paint(Shader=skia.GradientShader.MakeRadial(center=(W * .5, H * .42), radius=1250, colors=[tint, INK]), Dither=True))
        _bd[tint] = s.makeImageSnapshot()
    c.drawImage(_bd[tint], 0, 0)
    if grid:
        q, q2 = paint(STEEL, .05, 1), paint(STEEL, .10, 1)
        o = (t * 5) % 60
        for i in range(-1, 34):
            c.drawLine(i * 60 + o, 0, i * 60 + o, H, q2 if i % 5 == 0 else q)
        for i in range(-1, 20):
            c.drawLine(0, i * 60 + o * .5, W, i * 60 + o * .5, q)


def heading(c, s, t, sub=None, y=130):
    a = ease(t / .7)
    c.drawRect(skia.Rect.MakeXYWH(140, y - 46, 8, 56 * a), paint(AMBER))
    text(c, s, 172 - 24 * (1 - a), y, "head", 54, PAPER, alpha=a, track=3)
    if sub:
        text(c, sub, 172, y + 46, "body", 26, DIM, alpha=ease((t - .3) / .7))


def note(c, s, t, y=890):
    text(c, s, W / 2, y, "body", 23, DIM, "c", alpha=ease((t - .8) / .8))


# ---- overlays that sit on a darkened photo ---------------------------------
def bigtext(c, p, t, d):
    a = ease(t / .8)
    size = 190
    while tw(p["text"], "headb", size, 10) > 1650:
        size -= 6
    k = 1 + .025 * t / max(d, 1)
    c.save(); c.translate(W / 2, 520); c.scale(k, k); c.translate(-W / 2, -520)
    text(c, p["text"], W / 2, 560, "headb", size, PAPER, "c", a, 10, shadow=16)
    w = 420 * ease((t - .25) / .9)
    c.drawRect(skia.Rect.MakeXYWH(W / 2 - w / 2, 612, w, 5), paint(AMBER))
    text(c, p.get("sub", ""), W / 2, 685, "bodym", 40, PAPER, "c", ease((t - .5) / .8), shadow=8)
    c.restore()


def stamp(c, p, t, d):
    col = {"red": RED, "green": GREEN}.get(p.get("color"), AMBER)
    hit = clamp((t - .25) / .16)
    if hit <= 0:
        return
    k = 1 + 1.5 * (1 - hit) ** 2 + .012 * max(t - .4, 0) / max(d, 1)
    size = 200
    while tw(p["text"], "headb", size, 14) > 1350:
        size -= 6
    w = tw(p["text"], "headb", size, 14)
    c.save(); c.translate(W / 2, 480); c.rotate(-6); c.scale(k, k)
    box = skia.Rect.MakeXYWH(-w / 2 - 70, -size * .78, w + 140, size * 1.5)
    c.drawRoundRect(box, 14, 14, paint(0xFF000000, .35 * hit))
    c.drawRoundRect(box, 14, 14, paint(col, hit, 12))
    c.drawRoundRect(box.makeInset(18, 18), 8, 8, paint(col, hit * .8, 3))
    text(c, p["text"], 0, size * .36, "headb", size, col, "c", hit, 14)
    c.restore()
    text(c, p.get("sub", ""), W / 2, 830, "bodym", 42, PAPER, "c", ease((t - .7) / .6), shadow=10)


def timeline(c, p, t, d):
    lo, hi = 1950, 2024
    a = ease(t / .7)
    target = p["year"]
    yr = target - 14 * (1 - sm(t / 1.7))
    c.drawRect(skia.Rect.MakeXYWH(0, 610, W, 260), paint(0xFF000000, .5 * a))
    px = 150
    X = lambda y: W / 2 + (y - yr) * px
    c.drawLine(0, 740, W, 740, paint(PAPER, .6 * a, 3))
    for y in range(lo, hi + 1):
        x = X(y)
        if -80 < x < W + 80:
            big = y % 5 == 0
            c.drawLine(x, 740 - (26 if big else 13), x, 740, paint(PAPER, (.9 if big else .45) * a, 3 if big else 2))
            if big and abs(y - target) > 1:
                text(c, str(y), x, 795, "headl", 32, PAPER, "c", .55 * a)
    q = ease((t - .9) / .7)
    x = X(target)
    c.drawLine(x, 690, x, 740, paint(AMBER, a, 5))
    c.drawCircle(x, 740, 12 + 3 * math.sin(t * 3), paint(AMBER, a))
    text(c, str(target), W / 2, 570, "headb", 190, PAPER, "c", a, 8, shadow=16)
    text(c, p["label"], W / 2, 846, "bodym", 40, AMBER, "c", q, shadow=6)


def quote(c, p, t, d):
    size = 78
    while True:
        lines = wrap(p["text"], "headl", size, 1350)
        if len(lines) <= 4:
            break
        size -= 6
    y = 470 - (len(lines) - 1) * size * .66
    text(c, "\u201C", 250, y + 70, "headb", 300, AMBER, "c", .9 * ease(t / .6))
    n = 0
    for i, ln in enumerate(lines):
        for wd in ln.split():
            pass
        x = 360
        for wd in ln.split():
            text(c, wd, x, y + i * size * 1.32, "headl", size, PAPER, "l", ease((t - .25 - n * .11) / .45), shadow=12)
            x += tw(wd + " ", "headl", size)
            n += 1
    yy = y + len(lines) * size * 1.32 + 30
    a = ease((t - .6 - n * .09) / .7)
    c.drawRect(skia.Rect.MakeXYWH(360, yy - 30, 90 * a, 4), paint(AMBER))
    text(c, p["by"], 360, yy + 34, "bodys", 38, PAPER, alpha=a, shadow=8)
    text(c, p.get("src", ""), 360, yy + 80, "body", 25, 0xFFB9B2A2, alpha=a, shadow=6)


# ---- full-frame graphics -----------------------------------------------------
def headline(c, p, t, d):
    backdrop(c, t, 0xFF2A2620, False)
    k = 1 + .05 * t / max(d, 1)
    a = ease(t / .9)
    c.save(); c.translate(W / 2, 500 + 60 * (1 - a)); c.rotate(-2.2 + 1.2 * a); c.scale(k, k)
    r = skia.Rect.MakeXYWH(-640, -340, 1280, 700)
    c.drawRect(r.makeOffset(14, 22), paint(0xFF000000, .6, blur=26))
    c.drawRect(r, paint(0xFFE9E1CC))
    k_ = 0xFF1B1916
    text(c, p["paper"], 0, -240, "serifb", 58, k_, "c", a)
    c.drawLine(-590, -212, 590, -212, paint(k_, 1, 3)); c.drawLine(-590, -204, 590, -204, paint(k_, 1, 1))
    text(c, p["date"], 0, -168, "serif", 27, k_, "c", a)
    c.drawLine(-590, -148, 590, -148, paint(k_, 1, 1))
    lines = wrap(p["head"], "serifb", 84, 1120)
    for i, l in enumerate(lines):
        text(c, l, 0, -30 + i * 104, "serifb", 84, k_, "c", ease((t - .35 - .2 * i) / .6))
    y0 = -30 + len(lines) * 104
    if t > .9:
        hl = ease((t - .9) / .9)
        w = tw(lines[-1], "serifb", 84)
        c.drawRect(skia.Rect.MakeXYWH(-w / 2 - 10, y0 - 190, (w + 20) * hl, 108), paint(AMBER, .33))
    for col in range(3):
        for i in range(9):
            y = y0 - 20 + i * 25
            if y < 325:
                c.drawRect(skia.Rect.MakeXYWH(-590 + col * 400, y, 380 if i % 4 != 3 else 250, 8), paint(k_, .16))
    c.restore()
    note(c, p.get("note", ""), t, 965)


def doc(c, p, t, d):
    backdrop(c, t)
    a = ease(t / .8)
    c.drawRect(skia.Rect.MakeXYWH(420, 150, 1080, 700), paint(STEEL, .10 * a))
    c.drawRect(skia.Rect.MakeXYWH(420, 150, 1080, 700), paint(STEEL, .8 * a, 3))
    text(c, p["title"], W / 2, 250, "head", 62, PAPER, "c", a, 6)
    c.drawLine(W / 2 - 440 * a, 285, W / 2 + 440 * a, 285, paint(STEEL, .7, 2))
    for i, l in enumerate(p["lines"]):
        q = ease((t - .6 - i * .6) / .6)
        c.drawCircle(530, 382 + i * 112, 9 * q, paint(AMBER))
        text(c, l, 570 - 20 * (1 - q), 396 + i * 112, "bodym", 44, PAPER, alpha=q)
    note(c, p.get("note", ""), t, 905)


def specs(c, p, t, d):
    backdrop(c, t)
    heading(c, p["title"], t)
    n = len(p["rows"])
    step = min(140, 690 / n)
    for i, (k, v) in enumerate(p["rows"]):
        q = ease((t - .5 - i * .45) / .7)
        y = 270 + i * step
        c.drawLine(172, y + 34, 172 + 1576 * q, y + 34, paint(STEEL, .35, 2))
        text(c, k, 172, y, "body", 40, 0xFFB9B2A2, alpha=q)
        text(c, v, 1748, y + 4, "head", 58, AMBER if i % 2 == 0 else PAPER, "r", q, 1)


def bars(c, p, t, d):
    backdrop(c, t)
    heading(c, p["title"], t)
    mx = max(v for _, v in p["items"])
    for i, (k, v) in enumerate(p["items"]):
        q = sm((t - .5 - i * .55) / 1.2)
        y = 270 + i * 200
        text(c, k, 172, y, "bodym", 38, PAPER, alpha=ease((t - .4 - i * .5) / .5))
        w = 1300 * v / mx * q
        c.drawRect(skia.Rect.MakeXYWH(172, y + 24, 1300, 78), paint(STEEL, .08))
        c.drawRect(skia.Rect.MakeXYWH(172, y + 24, w, 78), paint(AMBER if i != 1 else STEEL))
        if q > 0:
            text(c, f"{int(round(v * q)):,} {p.get('unit','')}".strip(), 172 + w + 24, y + 82, "head", 54, PAPER, track=1)
    note(c, p.get("note", ""), t)


def objections(c, p, t, d):
    backdrop(c, t, 0xFF231A18)
    heading(c, p["title"], t)
    n = len(p["items"])
    step = min(150, 700 / n)
    gap = max(.5, min(1.6, (d - 1.5) / n))
    for i, s in enumerate(p["items"]):
        tt = t - .6 - i * gap
        q = ease(tt / .5)
        y = 275 + i * step
        x = 200
        if q > 0:
            m = 15
            c.drawLine(x - m, y - 14 - m, x - m + 2 * m * clamp(tt / .15), y - 14 - m + 2 * m * clamp(tt / .15), paint(RED, 1, 7, cap=True))
            if tt > .15:
                z = clamp((tt - .15) / .15)
                c.drawLine(x + m, y - 14 - m, x + m - 2 * m * z, y - 14 - m + 2 * m * z, paint(RED, 1, 7, cap=True))
        text(c, s, 260 - 20 * (1 - q), y, "bodym", 50, PAPER, alpha=q)


def headshots(c, p, t, d):
    backdrop(c, t)
    heading(c, p["title"], t)
    n = len(p["items"])
    for i, (nm, role) in enumerate(p["items"]):
        q = ease((t - .4 - i * .4) / .7)
        x = W / 2 + (i - (n - 1) / 2) * 760
        r = skia.Rect.MakeXYWH(x - 340, 330 + 30 * (1 - q), 680, 380)
        c.drawRect(r, paint(STEEL, .10 * q)); c.drawRect(r, paint(STEEL, .6 * q, 2))
        c.drawRect(skia.Rect.MakeXYWH(x - 340, 330 + 30 * (1 - q), 680, 10), paint(AMBER, q))
        text(c, nm, x, 530, "head", 62, PAPER, "c", q)
        text(c, role, x, 600, "body", 36, 0xFFB9B2A2, "c", q)


def deaths(c, p, t, d):
    backdrop(c, t, 0xFF231A18)
    heading(c, "SEVEN DEATHS", t, "Our count of the mid-engine Corvette's cancellations")
    n = len(p["items"])
    gap = max(.6, (d - 2.5) / n)
    for i, (y, s) in enumerate(p["items"]):
        q = ease((t - .7 - i * gap) / .5)
        yy = 262 + i * 92
        text(c, str(i + 1), 210, yy, "headb", 54, RED, "c", q)
        text(c, y, 300, yy, "headl", 48, AMBER, alpha=q)
        text(c, s, 580, yy - 2, "bodym", 44, PAPER, alpha=q)
        c.drawLine(172, yy + 26, 172 + 1500 * q, yy + 26, paint(STEEL, .22, 2))


def oil(c, p, t, d):
    backdrop(c, t, 0xFF231A18)
    heading(c, "PRICE OF A BARREL OF CRUDE", t, "Source: Federal Reserve History")
    x0, x1, y0, y1 = 300, 1500, 800, 260
    c.drawLine(x0, y0, x1 + 120, y0, paint(PAPER, .5, 3))
    for v in (0, 3, 6, 9, 12):
        y = y0 - (y0 - y1) * v / 12
        c.drawLine(x0, y, x1 + 120, y, paint(STEEL, .15, 2))
        text(c, f"${v}", x0 - 24, y + 11, "body", 30, DIM, "r")
    v0, v1 = 2.90, 11.65
    q = sm((t - .8) / max(1.5, d * .55))
    Y = lambda v: y0 - (y0 - y1) * v / 12
    f = lambda u: v0 + (v1 - v0) * (sm((u - .3) / .7))
    path = skia.Path(); path.moveTo(x0, Y(v0))
    N = 100
    for i in range(1, int(N * q) + 1):
        path.lineTo(x0 + (x1 - x0) * i / N, Y(f(i / N)))
    c.drawPath(path, paint(RED, .5, 16, blur=12)); c.drawPath(path, paint(RED, 1, 9, cap=True))
    cx, v = x0 + (x1 - x0) * int(N * q) / N, f(int(N * q) / N)
    c.drawCircle(cx, Y(v), 14, paint(PAPER))
    text(c, f"${v:.2f}", cx + 30, Y(v) - 22, "headb", 84, PAPER, shadow=8)
    text(c, "Before the embargo", x0, y0 + 48, "body", 30, DIM); text(c, "January 1974", x1, y0 + 48, "body", 30, DIM, "c")
    note(c, "Start and end prices are sourced. The curve between them is illustrative.", t, 905)


_land = None


def _landpath():
    global _land
    if _land is None:
        tj = json.loads((ROOT / "assets/data/countries-50m.json").read_text())
        s, o = tj["transform"]["scale"], tj["transform"]["translate"]
        arcs = []
        for a in tj["arcs"]:
            x = y = 0; pts = []
            for dx, dy in a:
                x += dx; y += dy
                pts.append((x * s[0] + o[0], y * s[1] + o[1]))
            arcs.append(pts)
        _land = []
        for g in tj["objects"]["countries"]["geometries"]:
            polys = g.get("arcs", []) if g["type"] == "MultiPolygon" else [g.get("arcs", [])]
            for poly in polys:
                for ring in poly:
                    pts = []
                    for i in ring:
                        pts += arcs[i] if i >= 0 else arcs[~i][::-1]
                    _land.append(pts)
    return _land


def _merc(lon, lat):
    lat = clamp(lat, -80, 84)
    return lon, math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))


_mapcache = {}


def map(c, p, t, d):
    backdrop(c, t, 0xFF14202A, False)
    pts = [(n, *_merc(x, y)) for n, x, y in p["points"]]
    xs, ys = [q[1] for q in pts], [q[2] for q in pts]
    span = max((max(xs) - min(xs)) * 1.6, (max(ys) - min(ys)) * 1.6 * W / H, 40)
    k = W / span * (1 + .05 * t / max(d, 1))
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2 - span * .03
    key = str(p["points"])
    if key not in _mapcache:
        path = skia.Path()
        for ring in _landpath():
            m = [_merc(*q) for q in ring]
            if max(q[0] for q in m) - min(q[0] for q in m) > 300:
                continue
            if not any(abs(q[0] - cx) < span * .7 and abs(q[1] - cy) < span * .5 for q in m):
                continue
            path.addPoly([skia.Point(q[0], -q[1]) for q in m], True)
        _mapcache[key] = path
    c.save(); c.translate(W / 2, H / 2); c.scale(k, k); c.translate(-cx, cy)
    c.drawPath(_mapcache[key], paint(0xFF2B3A45)); c.drawPath(_mapcache[key], paint(STEEL, .35, 1.4 / k))
    c.restore()
    S = lambda q: (W / 2 + (q[1] - cx) * k, H / 2 - (q[2] - cy) * k)
    n = len(pts)
    prog = clamp((t - .5) / max(1, d * .75)) * (n - 1)
    for i in range(n - 1):
        u = sm(prog - i)
        if u <= 0:
            continue
        (x0, y0), (x1, y1) = S(pts[i]), S(pts[i + 1])
        L = math.hypot(x1 - x0, y1 - y0)
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2 - L * .22
        path = skia.Path(); path.moveTo(x0, y0)
        for j in range(1, 41):
            v = j / 40 * u
            path.lineTo((1 - v) ** 2 * x0 + 2 * v * (1 - v) * mx + v * v * x1, (1 - v) ** 2 * y0 + 2 * v * (1 - v) * my + v * v * y1)
        c.drawPath(path, paint(AMBER, .9, 5, cap=True))
    placed = []
    for i, q in enumerate(pts):
        a = ease((prog - i + .25) / .25)
        x, y = S(q)
        c.drawCircle(x, y, 11 * a, paint(AMBER)); c.drawCircle(x, y, (18 + 5 * math.sin(t * 2.5 + i)) * a, paint(AMBER, .5, 2))
        right = not any(abs(x - px) < 330 and 0 < px - x and abs(y - py) < 60 for px, py in [S(z) for z in pts])
        text(c, q[0], x + (28 if right else -28), y + (12 if (i % 2 == 0 or n < 4) else 44), "bodys", 34, PAPER, "l" if right else "r", a, shadow=6)
    text(c, p.get("label", ""), W / 2, 130, "head", 50, PAPER, "c", ease(t / .7), 3, shadow=8)


# ---- engineering schematics ----------------------------------------------------
def _topcar(c, cx, cy, L, Wd, a, front="left"):
    """Plan-view sports-car outline, nose to the left."""
    h, w = L / 2, Wd / 2
    P = skia.Path()
    P.moveTo(cx - h, cy)
    P.cubicTo(cx - h, cy - w * .7, cx - h * .92, cy - w * .92, cx - h * .62, cy - w)
    P.cubicTo(cx - h * .3, cy - w * 1.02, cx - h * .1, cy - w * .84, cx + h * .1, cy - w * .86)
    P.cubicTo(cx + h * .35, cy - w * .9, cx + h * .5, cy - w * 1.04, cx + h * .72, cy - w)
    P.cubicTo(cx + h * .95, cy - w * .95, cx + h, cy - w * .6, cx + h, cy)
    Q = skia.Path(); Q.addPath(P, skia.Matrix().setScale(1, -1, 0, cy))
    P.addPath(Q)
    for x in (cx - h * .58, cx + h * .6):
        for s in (-1, 1):
            c.drawRoundRect(skia.Rect.MakeXYWH(x - L * .062, cy + s * w * .82 - Wd * .075, L * .124, Wd * .15), 10, 10, paint(0xFF20262C, a))
            c.drawRoundRect(skia.Rect.MakeXYWH(x - L * .062, cy + s * w * .82 - Wd * .075, L * .124, Wd * .15), 10, 10, paint(STEEL, .8 * a, 2))
    c.drawPath(P, paint(STEEL, .07 * a)); c.drawPath(P, paint(STEEL, .95 * a, 4))
    ws = skia.Path(); ws.moveTo(cx - h * .16, cy - w * .66); ws.quadTo(cx - h * .28, cy, cx - h * .16, cy + w * .66)
    c.drawPath(ws, paint(STEEL, .6 * a, 3))
    for s in (-1, 1):
        c.drawRoundRect(skia.Rect.MakeXYWH(cx + h * .0, cy + s * w * .36 - 42, 110, 84), 22, 22, paint(STEEL, .5 * a, 3))


def _v8(c, x, y, ang, a, s=1.0, color=AMBER):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s)
    r = skia.Rect.MakeXYWH(-110, -72, 220, 144)
    c.drawRoundRect(r, 12, 12, paint(color, .25 * a)); c.drawRoundRect(r, 12, 12, paint(color, a, 5))
    for i in range(4):
        for sgn in (-1, 1):
            c.drawCircle(-78 + i * 52, sgn * 38, 18, paint(color, a, 4))
    c.drawLine(-125, 0, 125, 0, paint(color, a, 4))
    c.restore()


def layout(c, p, t, d):
    backdrop(c, t)
    heading(c, p["title"], t, "Schematic, not to scale")
    a = ease((t - .2) / .8)
    cx, cy = W / 2, 500
    _topcar(c, cx, cy, 1250, 480, a)
    u = sm((t - d * .74) / 1.6)
    ex = cx - 330 + u * 600
    _v8(c, ex, cy, 0, a)
    text(c, "ENGINE", ex, cy + 118, "bodys", 26, AMBER, "c", a, 3)
    text(c, "FRONT", cx - 690, cy + 10, "head", 34, DIM, "c", a, 3)
    text(c, "DRIVEN WHEELS", cx + 375, cy + 320, "bodys", 26, PAPER, "c", a, 3)
    fx, rx = cx - 362, cx + 375
    for x, v in ((fx, .95 - .55 * u), (rx, .45 + .6 * u)):
        h = 130 * v * a
        for s in (-1, 1):
            y = cy + s * 197
            col = GREEN if (x == rx and u > .6) else RED if x == fx and u < .4 else STEEL
            c.drawCircle(x, y, 26 + h * .45 + 4 * math.sin(t * 3), paint(col, .28, blur=14)); c.drawCircle(x, y, 20 + h * .4, paint(col, .9, 5))
    text(c, "Weight over the front tires" if u < .5 else "Weight over the tires doing the work", W / 2, 880, "bodym", 42, PAPER, "c", ease((t - 1) / .8) * abs(2 * u - 1))


def drivetrain(c, p, t, d):
    backdrop(c, t)
    heading(c, "THE SIDEWAYS SOLUTION", t, "XP-882 driveline, seen from above. Simplified schematic based on Karl Ludvigsen's description.")
    # nose of the car at the top of the frame
    cx = 900
    st = [.12, .30, .48, .62, .74, .86]
    A = [ease((t - d * s) / .7) for s in st]
    turn = sm((t - d * .14) / 1.6)
    ey, ty, dy = 520, 330, 740
    for s in (-1, 1):
        r = skia.Rect.MakeXYWH(cx + s * 430 - 62, dy - 120, 124, 240)
        c.drawRoundRect(r, 18, 18, paint(0xFF20262C)); c.drawRoundRect(r, 18, 18, paint(STEEL, .8, 3))
    c.drawLine(cx - 370, dy, cx + 370, dy, paint(STEEL, .8, 12))
    text(c, "REAR WHEELS", cx - 430, dy + 170, "bodys", 24, DIM, "c", 1, 3)
    text(c, "FRONT OF CAR", 1500, 270, "bodys", 24, DIM, "c", 1, 3)
    ar = skia.Path(); ar.moveTo(1500, 285); ar.lineTo(1500, 355); c.drawPath(ar, paint(DIM, 1, 4))
    ar = skia.Path(); ar.moveTo(1482, 305); ar.lineTo(1500, 283); ar.lineTo(1518, 305); c.drawPath(ar, paint(DIM, 1, 4))
    _v8(c, cx, ey, 90 * (1 - turn), 1, 1.55)
    # shaft below the crank, in the sump
    if A[4] > 0:
        q = A[4]
        c.drawLine(cx, ty + 40, cx, ty + 40 + (dy - 45 - ty - 40) * q, paint(INK, 1, 24)); c.drawLine(cx, ty + 40, cx, ty + 40 + (dy - 45 - ty - 40) * q, paint(PAPER, 1, 13))
    c.drawCircle(cx, dy, 50, paint(0xFF20262C)); c.drawCircle(cx, dy, 50, paint(PAPER, 1, 5))
    lx = cx - 270
    if A[1] > 0:
        c.drawRoundRect(skia.Rect.MakeXYWH(lx - 46, ey - 74, 76, 148), 24, 24, paint(STEEL, .35 * A[1])); c.drawRoundRect(skia.Rect.MakeXYWH(lx - 46, ey - 74, 76, 148), 24, 24, paint(STEEL, A[1], 4))
    if A[2] > 0:
        q = A[2]
        for o in (-26, 26):
            c.drawLine(lx - 74 + o, ey, lx - 74 + o, ey - (ey - ty) * q, paint(AMBER, 1, 7))
        for yy in (ey, ty):
            c.drawCircle(lx - 74, yy, 26, paint(AMBER, q, 6))
        c.drawRoundRect(skia.Rect.MakeXYWH(lx - 30, ty - 44, 220 * q, 88), 14, 14, paint(STEEL, .3)); c.drawRoundRect(skia.Rect.MakeXYWH(lx - 30, ty - 44, 220 * q, 88), 14, 14, paint(STEEL, 1, 4))
    if A[3] > 0:
        g = skia.Path(); g.moveTo(cx - 80, ty - 34); g.lineTo(cx - 44, ty - 20); g.lineTo(cx - 44, ty + 20); g.lineTo(cx - 80, ty + 34); g.close()
        g.moveTo(cx - 34, ty + 46); g.lineTo(cx - 20, ty + 10); g.lineTo(cx + 20, ty + 10); g.lineTo(cx + 34, ty + 46); g.close()
        c.drawPath(g, paint(GREEN, .4 * A[3])); c.drawPath(g, paint(GREEN, A[3], 5))
    lab = [(cx + 200, ey + 16, "V8, turned sideways", AMBER, ease((t - d * .2) / .6), "l"), (lx - 130, ey + 12, "Torque converter", STEEL, A[1], "r"),
           (lx - 130, (ey + ty) / 2 - 20, "Chain", AMBER, A[2], "r"), (lx - 130, ty + 10, "Transmission", STEEL, A[2], "r"),
           (cx + 60, ty + 14, "Bevel gears", GREEN, A[3], "l"), (cx + 64, 668, "Shaft through", PAPER, A[4], "l"), (cx + 64, 706, "the oil pan", PAPER, A[4], "l")]
    for x, y, s, col, a, al in lab:
        text(c, s, x, y, "bodys", 32, col, al, a, shadow=5)
    way = [(cx + 150, ey, st[1]), (lx - 74, ey, st[1]), (lx - 74, ty, st[2]), (cx - 40, ty, st[3]), (cx, ty + 40, st[3]), (cx, dy, st[4]), (cx + 370, dy, st[5])]
    seg = [math.hypot(b[0] - a_[0], b[1] - a_[1]) for a_, b in zip(way, way[1:])]
    tot = sum(seg)
    lim = 0
    for i, s in enumerate(seg):
        if t > d * way[i + 1][2] + .5:
            lim += s
        else:
            break
    for k in range(16):
        pos = (k / 16 * tot + t * 260) % tot
        if pos > lim:
            continue
        for i, s in enumerate(seg):
            if pos <= s:
                u = pos / s
                x, y = way[i][0] + (way[i + 1][0] - way[i][0]) * u, way[i][1] + (way[i + 1][1] - way[i][1]) * u
                c.drawCircle(x, y, 15, paint(0xFFFFE2A8, .45, blur=8)); c.drawCircle(x, y, 7, paint(0xFFFFF3D6))
                if i == len(seg) - 1:
                    c.drawCircle(2 * cx - x, y, 7, paint(0xFFFFF3D6))
                break
            pos -= s


def _profile(kind, X, Y, s):
    """Side silhouettes: length, height and wheelbase follow published figures; the curves are ours."""
    P = skia.Path()
    f = lambda x, y: (X + x * s, Y - y * s)
    m = lambda *a: P.moveTo(*f(*a)); C = lambda a, b, e, g, h, i: P.cubicTo(*f(a, b), *f(e, g), *f(h, i)); Ln = lambda *a: P.lineTo(*f(*a))
    if kind == "c3":
        m(0, 17); C(0, 24, 10, 28, 22, 31); C(36, 35, 44, 31, 62, 33); C(74, 34, 80, 35, 86, 36); C(96, 43, 102, 47.8, 114, 47.8); C(126, 47.8, 134, 43, 142, 37)
        C(150, 39, 166, 37, 178, 33); C(182, 31, 182.5, 24, 181, 14); Ln(166, 9); Ln(16, 8); C(4, 9, 0, 12, 0, 17)
        return P, (36, 134)
    m(0, 16); C(6, 21, 20, 27, 34, 29.5); C(46, 31, 52, 30.5, 58, 31.5); C(72, 39, 80, 42.5, 94, 42.5); C(112, 42.5, 138, 37, 160, 33)
    C(168, 31.5, 173, 31, 174.5, 29); Ln(171, 13); Ln(158, 8.5); Ln(14, 7.5); C(4, 9, -1, 12, 0, 16)
    return P, (38, 133.5)


def dims(c, p, t, d):
    backdrop(c, t)
    heading(c, "PRODUCTION CORVETTE vs XP-882", t, "Profiles are schematic. Length, height and wheelbase are drawn to published figures.")
    s = 5.4
    rows = [("c3", "1970 CORVETTE", STEEL, 485, 182.5, 47.8, "98.0", .3), ("xp", "XP-882", AMBER, 815, 174.5, 42.5, "95.5", d * .28)]
    for kind, nm, col, y, L, Hh, wb, t0 in rows:
        X = 520
        P, wh = _profile(kind, X, y, s)
        q = sm((t - t0) / 1.5)
        if q <= 0:
            continue
        pm = skia.PathMeasure(P, False)
        seg = skia.Path(); pm.getSegment(0, pm.getLength() * q, seg, True)
        c.drawPath(P, paint(col, .13 * q)); c.drawPath(seg, paint(col, 1, 4))
        for w in wh:
            c.drawCircle(X + w * s, y - 12.8 * s, 12.8 * s, paint(0xFF14181D, q)); c.drawCircle(X + w * s, y - 12.8 * s, 12.8 * s, paint(col, q, 4)); c.drawCircle(X + w * s, y - 12.8 * s, 7 * s, paint(col, q * .7, 2))
        z = ease((t - t0 - 1) / .7)
        text(c, nm, 172, y - 110, "head", 42, col, alpha=z)
        c.drawLine(X, y + 26, X + L * s * z, y + 26, paint(PAPER, .8, 2)); text(c, f'{L}" long', X + L * s / 2, y + 62, "bodys", 30, PAPER, "c", z)
        xh = X + 183 * s + 40
        c.drawLine(xh, y, xh, y - Hh * s * z, paint(PAPER, .8, 2)); text(c, f'{Hh}" tall', xh + 20, y - Hh * s / 2 + 10, "bodys", 30, PAPER, "l", z)
    note(c, "", t)


def _housing(cx, cy, R, e, rot=0):
    P = skia.Path()
    for i in range(121):
        a = i / 120 * 2 * math.pi
        x, y = R * math.cos(a) + e * math.cos(3 * a), R * math.sin(a) + e * math.sin(3 * a)
        P.lineTo(cx + x, cy - y) if i else P.moveTo(cx + x, cy - y)
    P.close()
    return P


CH = [(0xFF5C93B5, "Intake"), (0xFF8E8FD0, "Compression"), (0xFFF08A35, "Power"), (0xFF77716A, "Exhaust")]


def _rotary(c, cx, cy, R, phi, lw=5, chambers=True):
    e = R / 6.6
    hs = _housing(cx, cy, R * 1.03, e)
    c.drawPath(hs, paint(0xFF10151A)); 
    ox, oy = e * math.cos(phi), e * math.sin(phi)
    ap = [(R * math.cos(phi / 3 + 2 * math.pi * k / 3), R * math.sin(phi / 3 + 2 * math.pi * k / 3)) for k in range(3)]
    ctl = [(6.1 * e * math.cos(phi / 3 + (2 * k + 1) * math.pi / 3), 6.1 * e * math.sin(phi / 3 + (2 * k + 1) * math.pi / 3)) for k in range(3)]
    info = []
    for k in range(3):
        a0, a1 = phi / 3 + 2 * math.pi * k / 3, phi / 3 + 2 * math.pi * (k + 1) / 3
        mid = (a0 + a1) / 2
        u = ((mid + math.pi / 2) % (2 * math.pi)) / (math.pi / 2)
        st = int(u) % 4
        P = skia.Path(); P.moveTo(cx + ox + ap[k][0], cy - oy - ap[k][1])
        for i in range(1, 31):
            a = a0 + (a1 - a0) * i / 30
            P.lineTo(cx + R * math.cos(a) + e * math.cos(3 * a), cy - R * math.sin(a) - e * math.sin(3 * a))
        P.quadTo(cx + ox + ctl[k][0], cy - oy - ctl[k][1], cx + ox + ap[k][0], cy - oy - ap[k][1]); P.close()
        col = CH[st][0]
        c.drawPath(P, paint(col, .85))
        if st == 2 and u - 2 < .45:
            c.drawPath(P, paint(0xFFFFE08A, (1 - (u - 2) / .45) * .9))
        info.append((st, mid))
    rt = skia.Path(); rt.moveTo(cx + ox + ap[0][0], cy - oy - ap[0][1])
    for k in range(3):
        n = (k + 1) % 3
        rt.quadTo(cx + ox + ctl[k][0], cy - oy - ctl[k][1], cx + ox + ap[n][0], cy - oy - ap[n][1])
    rt.close()
    c.drawPath(rt, paint(0xFFB9BEC2)); c.drawPath(rt, paint(0xFF3A4047, 1, lw))
    c.drawPath(hs, paint(PAPER, 1, lw * 1.6))
    c.drawCircle(cx + ox, cy - oy, 2.2 * e, paint(0xFF3A4047)); c.drawCircle(cx + ox, cy - oy, 2.2 * e, paint(PAPER, .5, lw * .6))
    c.drawCircle(cx, cy, 1.05 * e, paint(AMBER))
    return info


def rotor(c, p, t, d):
    backdrop(c, t, 0xFF1B2026)
    phi = -t * 3.4
    phi = t * 3.4
    if p.get("rotors", 1) == 4:
        heading(c, "THE FOUR-ROTOR", t, "Two two-rotor engines, one on each side of a central shaft. Simplified.")
        xs = [330, 690, 1230, 1590]
        q = [ease((t - .3 - .12 * i) / .7) if i < 2 else ease((t - d * .28 - .12 * (i - 2)) / .9) for i in range(4)]
        off = [0, math.pi, math.pi / 2, 3 * math.pi / 2]
        c.drawLine(180, 500, 180 + 1560 * ease((t - d * .4) / 1.2), 500, paint(AMBER, .35, 18))
        for i in range(4):
            if q[i] <= 0.01:
                continue
            c.save(); c.translate(0, 60 * (1 - q[i])); c.saveLayerAlpha(None, int(255 * q[i]))
            _rotary(c, xs[i], 500, 148, phi + off[i], 3.5)
            c.restore(); c.restore()
        text(c, "Two-rotor engine", 510, 745, "bodym", 34, DIM, "c", q[0]); text(c, "Two-rotor engine", 1410, 745, "bodym", 34, DIM, "c", q[3])
        z = ease((t - d * .55) / .8)
        text(c, "585 CUBIC INCHES", W / 2, 850, "headb", 76, AMBER, "c", z, 5)
        return
    heading(c, "THE WANKEL ROTARY", t, p.get("label", "Animated from the real geometry. Port layout omitted."))
    _rotary(c, 790, 560, 268, phi, 5)
    for i, (col, nm) in enumerate(CH):
        a = ease((t - .8 - i * .35) / .6)
        c.drawRoundRect(skia.Rect.MakeXYWH(1310, 390 + i * 100, 50, 50), 8, 8, paint(col, a))
        text(c, nm, 1385, 428 + i * 100, "bodym", 40, PAPER, alpha=a)


# ---- structural cards --------------------------------------------------------------
def title(c, p, t, d):
    a = ease((t - .3) / 1.2)
    k = 1 + .03 * t / d
    c.save(); c.translate(W / 2, 480); c.scale(k, k); c.translate(-W / 2, -480)
    text(c, "THE CARS THAT", W / 2, 420, "headl", 92, PAPER, "c", a, 26 - 10 * a, shadow=14)
    text(c, "NEVER WERE", W / 2, 585, "headb", 176, PAPER, "c", ease((t - .6) / 1.2), 22 - 8 * a, shadow=16)
    w = 640 * ease((t - 1.1) / 1.1)
    c.drawRect(skia.Rect.MakeXYWH(W / 2 - w / 2, 632, w, 5), paint(AMBER))
    text(c, p["sub"], W / 2, 705, "bodym", 40, PAPER, "c", ease((t - 1.6) / .9), 1, shadow=8)
    c.restore()


def chapter(c, p, t, d):
    a = ease((t - .15) / .9)
    text(c, f"CHAPTER {p['n']}", W / 2, 420, "bodys", 34, AMBER, "c", a, 12, shadow=6)
    size = 128
    while tw(p["title"], "headb", size, 8) > 1660:
        size -= 4
    text(c, p["title"], W / 2, 560, "headb", size, PAPER, "c", ease((t - .35) / .9), 14 - 6 * a, shadow=18)
    w = 300 * ease((t - .7) / 1)
    c.drawRect(skia.Rect.MakeXYWH(W / 2 - w / 2, 612, w, 5), paint(AMBER))


def credits(c, p, t, d):
    c.clear(INK)
    lines = [("THE CARS THAT NEVER WERE", "head", 56, PAPER), ("", "body", 30, PAPER)] + [tuple(x) for x in p["lines"]]
    hs = [s * 1.55 for _, _, s, _ in lines]
    total = sum(hs)
    y = H * .62 - (total - H * .35) * sm(clamp((t - 1.5) / (d - 4)) ) if total > H * .7 else (H - total) / 2 + 60
    a = ease(t / 1.0)
    for (s, f, z, col), h in zip(lines, hs):
        if -80 < y < H + 80:
            text(c, s, W / 2, y, f, z, col, "c", a)
        y += h


OVER_PHOTO = {"bigtext", "stamp", "timeline", "quote", "title", "chapter"}
G = {k: v for k, v in globals().items() if k in {"bigtext", "stamp", "timeline", "quote", "headline", "doc", "specs", "bars", "objections", "headshots", "deaths", "oil",
                                                 "map", "layout", "drivetrain", "dims", "rotor", "title", "chapter", "credits"}}
