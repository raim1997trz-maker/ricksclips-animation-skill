"""Video editor agent: shot planning, frame rendering (Skia, parallel, resumable), sound mix, final mux."""
import hashlib, json, math, multiprocessing as mp, os, pathlib, re, subprocess, sys
import cv2, numpy as np, skia
from agents.common import CFG, ROOT, ep_dir, load, log, out_dir, parse_script, save
from agents.video_editor import graphics as g
from agents.voiceover.agent import cues

W, H, FPS = CFG["video"]["width"], CFG["video"]["height"], CFG["video"]["fps"]
XF = CFG["video"]["crossfade"]
ROMAN = "0 I II III IV V VI VII VIII IX X XI XII".split()
MOVES = ["in", "right", "out", "left", "in_l", "up", "out_r", "in_r", "down", "out_l"]


# ---------------------------------------------------------------- planning
def plan(ep):
    """Turns script + timing + assets into a gap-free shot list."""
    script, tm, A = parse_script(ep_dir(ep) / "script.md"), load(ep_dir(ep) / "timing.json"), load(ep_dir(ep) / "assets.json", {})
    A = {k: v for k, v in A.items() if not v.get("rejected") and (ROOT / "assets/images" / ep / k).exists()}
    sent = {}
    for s in tm["sentences"]:
        sent.setdefault(s["pid"], []).append(s)
    shots, uses, last, mv = [], {}, {}, [0]

    say = {k: re.compile(v["say"], re.I) for k, v in load(ep_dir(ep) / "visuals.json", {}).items() if v.get("say")}

    def spoken(t0, t1):
        """Tags whose subject is named by the sentence heard during the shot."""
        s = max(tm["sentences"], key=lambda x: min(x["end"], t1) - max(x["start"], t0))
        return {k for k, r in say.items() if r.search(s["text"])}

    def pick(tags, t, first=False, now=()):
        best, bs = None, 1e9
        for n, a in A.items():
            if a.get("clip") or a.get("pins"):      # reserved for its own sentence
                continue
            rank = min((tags.index(x) for x in a["tags"] if x in tags), default=0 if set(a["tags"]) & set(now) else None)
            if rank is None:
                continue
            gap = t - last.get(n, -1e6)
            sc = uses.get(n, 0) * 10 + rank * (6 if first else 3.2) + (60 if gap < 45 else 12 if gap < 120 else 0) - a.get("quality", 0) * 2 - (45 if set(a["tags"]) & set(now) else 0) + int(hashlib.md5(n.encode()).hexdigest()[:3], 16) / 4096
            if sc < bs:
                best, bs = n, sc
        return best

    pins = [(re.compile(p), n) for n, a in A.items() for p in a.get("pins", [])]

    def pinned(t0, t1):
        """An asset reserved for one exact sentence: shown once, while that sentence is heard."""
        for s in sorted(tm["sentences"], key=lambda x: max(x["start"], t0) - min(x["end"], t1)):
            if min(s["end"], t1) - max(s["start"], t0) < .8:
                break
            for r, n in pins:
                if n not in uses and r.search(s["text"]):
                    return n

    def photo(t0, t1, tags, first=False):
        n = pinned(t0, t1) or pick(tags, t0, first, spoken(t0, t1)) or pick(sorted({x for a in A.values() for x in a["tags"]}), t0)
        sh = {"kind": "photo", "start": t0, "end": t1, "asset": n, "move": MOVES[mv[0] % len(MOVES)], "use": uses.get(n, 0)}
        mv[0] += 1; uses[n] = uses.get(n, 0) + 1; last[n] = t0
        shots.append(sh)

    def gfx(name, params, t0, t1, tags):
        sh = {"kind": "gfx", "name": name, "params": params, "start": t0, "end": t1}
        if name in g.OVER_PHOTO:
            n = pick(tags, t0) or pick(sorted({x for a in A.values() for x in a["tags"]}), t0)
            sh["asset"] = n; uses[n] = uses.get(n, 0) + .5; last[n] = t0 - 30
        shots.append(sh)

    def run_photos(t0, t1, bounds, tags, first):
        n = max(1, round((t1 - t0) / 5.8))
        cuts = [t0 + (t1 - t0) * i / n for i in range(1, n)]
        for i, c in enumerate(cuts):                       # prefer cutting on a sentence start
            near = min(bounds, key=lambda b: abs(b - c), default=None)
            if near is not None and abs(near - c) < 1.3:
                cuts[i] = near
        own = [s["start"] - .12 for s in tm["sentences"] if s["start"] >= t0 - .2 and s["end"] <= t1 + .5 and any(n not in uses and r.search(s["text"]) for r, n in pins)]
        if len(own) > n:                                   # quick montage: one picture per sentence
            cuts = [x for x in own if x > t0 + .5]
        e = [t0] + sorted(set(cuts)) + [t1]
        for i, (a, b) in enumerate(zip(e, e[1:])):
            if b - a > .05:
                photo(a, b, tags, first and i == 0)

    cards = {("title" if c["kind"] == "title" else c["n"]): c for c in tm["cards"]}
    sub = load(ep_dir(ep) / "meta.json", {}).get("title_card", script["title"])
    cursor = 0.0
    for ci, ch in enumerate(script["chapters"]):
        tags0 = ch["paras"][0]["photos"]
        if ci == 1:
            c = cards["title"]; gfx("title", {"sub": sub}, cursor, c["end"], [load(ep_dir(ep) / "meta.json", {}).get("thumbnail_tag", "")] + tags0); cursor = c["end"]
        if ci >= 1:
            c = cards[ci]; gfx("chapter", {"n": ROMAN[ci], "title": ch["title"]}, cursor, c["end"] - .15, tags0); cursor = c["end"] - .15
        for pi, p in enumerate(ch["paras"]):
            ss = sent[p["id"]]
            later = [s for s in tm["sentences"] if s["start"] > ss[-1]["end"]]
            last_para = pi == len(ch["paras"]) - 1
            if not last_para:
                pend = later[0]["start"] - .3
            else:
                pend = ss[-1]["end"] + CFG["voice"]["gap_paragraph"] + CFG["voice"]["gap_chapter"] - .5
            starts = [cursor] + [s["start"] - .12 for s in ss[1:]] + [pend]
            i, first = 0, True
            while i < len(ss):
                here = next((x for x in p["gfx"] if x["a"] == i + 1), None)
                if here:
                    gfx(here["name"], here["params"], starts[i], starts[here["b"]], p["photos"]); i = here["b"]
                else:
                    j = i
                    while j < len(ss) and not any(x["a"] == j + 1 for x in p["gfx"]):
                        j += 1
                    run_photos(starts[i], starts[j], starts[i + 1:j], p["photos"], first); i = j
                first = False
            cursor = pend
    cr = credits(ep, A, {s.get("asset") for s in shots})
    shots.append({"kind": "gfx", "name": "credits", "params": {"lines": cr}, "start": cursor, "end": tm["total"]})
    save(ep_dir(ep) / "shots.json", {"total": tm["total"], "shots": shots})
    ph = [s for s in shots if s["kind"] == "photo"]
    log(ep, "video_editor", f"{len(shots)} shots, {len(ph)} photo shots from {len({s['asset'] for s in ph})} photographs, {len(shots)-len(ph)} graphics")
    return shots


def credits(ep, A, used):
    P, D, AM = g.PAPER, 0xFFB9B2A2, g.AMBER
    L = [("Research, script, graphics and edit: automated production system", "body", 28, D), ("Narration: synthetic voice (Kokoro)", "body", 28, D), ("Original score: synthesized for this film", "body", 28, D), ("", "body", 24, D),
         ("PRINCIPAL SOURCES", "head", 36, AM)]
    facts = load(ep_dir(ep) / "facts.json")
    cnt = {}
    for f in facts["facts"]:
        for s in f["sources"]:
            cnt[s] = cnt.get(s, 0) + 1
    for s in sorted(cnt, key=cnt.get, reverse=True)[:14]:
        L.append((facts["sources"][s]["title"], "body", 24, D))
    L += [("", "body", 24, D), ("PHOTOGRAPHS AND FILM", "head", 36, AM)]
    by = {}
    for n in sorted(x for x in used if x):
        a = A[n]; by.setdefault((a["author"][:60], a["license"]), 0); by[(a["author"][:60], a["license"])] += 1
    L += [(f"{a}  /  {l}", "body", 22, D) for a, l in sorted(by)]
    L += [("Full links and licences in the description. Photographs cropped, graded and animated.", "body", 22, P)]
    return L


# ---------------------------------------------------------------- frames
_img = {}


def grade(im):
    """Gentle film look: S-curve, slight desaturation, warm highlights, cool shadows."""
    x = im.astype(np.float32) / 255
    x = np.clip(x, 0, 1)
    x = x * .55 + (x * x * (3 - 2 * x)) * .45
    y = (x @ np.array([.114, .587, .299], np.float32))[..., None]
    x = y + (x - y) * .90
    x *= 1 + (y - .5) * np.array([-.07, .0, .07], np.float32)
    return (np.clip(x * .97, 0, 1) * 255).astype(np.uint8)


def image(ep, name, kind="full"):
    key = (name, kind)
    if key in _img:
        return _img[key]
    if len(_img) > 14:
        _img.pop(next(iter(_img)))
    im = grade(cv2.VideoCapture(str(ROOT / "assets/images" / ep / name)).read()[1] if name.endswith(".mp4") else cv2.imread(str(ROOT / "assets/images" / ep / name), cv2.IMREAD_COLOR))
    if kind == "blur":
        h, w = im.shape[:2]; k = max(480 / w, 270 / h)
        im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        y, x = (im.shape[0] - 270) // 2, (im.shape[1] - 480) // 2
        im = cv2.GaussianBlur(im[y:y + 270, x:x + 480], (0, 0), 9)
    _img[key] = cv2.cvtColor(im, cv2.COLOR_BGR2RGBA)
    return _img[key]


_clip = {}


def clip_frame(ep, name, t, dur):
    """One graded frame of an archive film clip; short clips are slowed down to fill the shot."""
    c = _clip.get(name)
    if not c:
        if len(_clip) > 2:
            _clip.pop(next(iter(_clip)))
        v = cv2.VideoCapture(str(ROOT / "assets/images" / ep / name))
        c = _clip[name] = {"v": v, "n": int(v.get(cv2.CAP_PROP_FRAME_COUNT)), "at": -1, "im": None}
    i = int(g.clamp(t * min(1, (c["n"] / FPS) / dur) * FPS, 0, c["n"] - 1))
    if i != c["at"]:
        if i != c["at"] + 1:
            c["v"].set(cv2.CAP_PROP_POS_FRAMES, i)
        ok, im = c["v"].read()
        if ok:
            c["im"] = cv2.cvtColor(grade(im), cv2.COLOR_BGR2RGBA)
        c["at"] = i
    return c["im"]


_mask = {}


def mask(kind):
    """Vignette (and caption gradient) as a multiply mask: much faster than painting gradients every frame."""
    if kind not in _mask:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.hypot(x - W / 2, y - H / 2) / 1180
        v = 1 - np.interp(r, [0, .58, 1], [0, .07, .55])
        if kind == "photo":
            v *= 1 - .62 * np.clip((y - 780) / 300, 0, 1)
        else:
            v *= {"card": .24, "stamp": .42, "text": .34}[kind]
        m = np.repeat((v * 255)[..., None], 4, 2) + np.random.default_rng(0).uniform(-.5, .5, (H, W, 1))
        m = m.clip(0, 255).round().astype(np.uint8); m[..., 3] = 255
        _mask[kind] = m
    return _mask[kind]


class Buf:
    """One frame of pixels, writable by OpenCV and by Skia."""
    def __init__(self):
        self.a = np.zeros((H, W, 4), np.uint8)
        self.s = skia.Surface.MakeRasterDirect(skia.ImageInfo.Make(W, H, skia.kRGBA_8888_ColorType, skia.kPremul_AlphaType), self.a)
        self.c = self.s.getCanvas()


def place(b, im, x, y, s):
    M = np.float32([[s, 0, x + (s - 1) / 2], [0, s, y + (s - 1) / 2]])
    cv2.warpAffine(im, M, (W, H), dst=b.a, flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def draw_photo(b, ep, sh, A, t, dim=None):
    a = A[sh["asset"]]
    dur = sh["end"] - sh["start"] + XF
    im = clip_frame(ep, sh["asset"], t, dur) if a.get("clip") else image(ep, sh["asset"])
    ih, iw = im.shape[:2]
    u = g.clamp(t / dur)
    u = u * .8 + g.sm(u) * .2
    m = sh.get("move", "in")
    fx, fy = a.get("focus", [.5, .52])
    contain = (iw / ih < 1.18 or a.get("fit") == "contain" or a.get("clip")) and not dim
    rate = .013 * dur
    z = {"i": 1.03 + rate * u, "o": 1.03 + rate * (1 - u)}.get(m[0], 1.03 + rate * .6)
    side = {"l": 1, "r": -1}.get(m[-1] if "_" in m else m[0], 0)
    if contain:
        bg = image(ep, sh["asset"], "blur")
        place(b, bg, -60 + 40 * u, -34, (W + 80) / bg.shape[1])
        cv2.multiply(b.a, mask("stamp"), dst=b.a, scale=1 / 255)
        s = min(1500 / iw, 770 / ih) * z * .97
        w, h = iw * s, ih * s
        x, y = W / 2 - w / 2 + side * 40 * (u - .5), 512 - h / 2
        r = skia.Rect.MakeXYWH(x, y, w, h)
        b.c.drawRect(r.makeOffset(0, 14), g.paint(0xFF000000, .65, blur=26))
        x0, y0, x1, y1 = max(0, int(x)), max(0, int(y)), min(W, int(x + w) + 1), min(H, int(y + h) + 1)
        M = np.float32([[s, 0, x - x0 + (s - 1) / 2], [0, s, y - y0 + (s - 1) / 2]])
        b.a[y0:y1, x0:x1] = cv2.warpAffine(im, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        b.c.drawRect(r, g.paint(g.PAPER, .8, 4))
        return
    if sh.get("use", 0) and not dim:         # repeat uses go in closer, so a photograph never repeats the same framing
        k = int(sh["use"]) % 6
        z *= [1, 1.32, 1.14, 1.45, 1.22, 1.38][k]
        fx = g.clamp(fx + [0, -.13, .12, .16, -.10, .06][k], .15, .85)
    s = max(W / iw, H / ih) * z
    w, h = iw * s, ih * s
    pan = .055 * W * (u - .5)
    dy = {"u": 1, "d": -1}.get(m[0], 0) * pan * .7
    x = g.clamp(-(fx * w - W / 2) + side * pan, W - w, 0); y = g.clamp(-(fy * h - H / 2) + dy, H - h, 0)
    place(b, im, x, y, s)
    cv2.multiply(b.a, mask(dim or "photo"), dst=b.a, scale=1 / 255)


def draw_shot(b, ep, sh, A, t):
    c = b.c
    if sh["kind"] == "photo":
        draw_photo(b, ep, sh, A, t)
        a = A[sh["asset"]]
        al = g.ease((t - .4) / .6) * (1 - g.sm((t - (sh["end"] - sh["start"]) + .2) / .5))
        label = sh.get("label", a.get("label"))
        if label:
            c.drawRect(skia.Rect.MakeXYWH(64, 62, 5, 34 * al), g.paint(g.AMBER, al))
            g.text(c, label, 84, 90, "bodys", 30, g.PAPER, alpha=al, shadow=6)
        g.text(c, f"{a['author'][:48]} / {a['license']}", W - 36, H - 22, "body", 19, g.PAPER, "r", .65 * al)
        return
    if sh.get("asset"):
        draw_photo(b, ep, {**sh, "move": "in"}, A, t, dim={"title": "card", "chapter": "card", "stamp": "stamp"}.get(sh["name"], "text"))
    g.G[sh["name"]](c, sh["params"], t, sh["end"] - sh["start"])


def frame(b, b2, ep, shots, A, subs, t, i):
    while i + 1 < len(shots) and shots[i + 1]["start"] <= t:
        i += 1
    sh = shots[i]
    dt = t - sh["start"]
    draw_shot(b, ep, sh, A, dt)
    if i and dt < XF:
        pr = shots[i - 1]
        draw_shot(b2, ep, pr, A, t - pr["start"])
        k = g.sm(dt / XF)
        cv2.addWeighted(b.a, k, b2.a, 1 - k, 0, dst=b.a)
    c = b.c
    if CFG["video"]["burn_subtitles"]:
        for s in subs:
            if s["start"] - .02 <= t < s["end"]:
                n = len(s["lines"])
                for k, l in enumerate(s["lines"]):
                    y = 1008 - (n - 1 - k) * 52
                    w = g.tw(l, "bodys", 38)
                    c.drawRoundRect(skia.Rect.MakeXYWH(W / 2 - w / 2 - 16, y - 40, w + 32, 53), 8, 8, g.paint(0xFF000000, .5))
                    g.text(c, l, W / 2, y, "bodys", 38, 0xFFFFFFFF, "c")
                break
    total = shots[-1]["end"]
    fade = max(1 - t / 1.0, 1 - (total - t) / 1.6, 0)
    if fade > 0:
        c.drawPaint(g.paint(0xFF000000, g.clamp(fade)))
    return i


def _setup(ep):
    A, S, tm = load(ep_dir(ep) / "assets.json", {}), load(ep_dir(ep) / "shots.json"), load(ep_dir(ep) / "timing.json")
    return A, S["shots"], cues(tm["sentences"])


def render_chunk(job):
    ep, f0, f1, dst = job
    cv2.setNumThreads(1)
    A, shots, subs = _setup(ep)
    tmp = dst + ".part.mp4"
    v = CFG["video"]
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
                           "-c:v", "libx264", "-preset", v["preset"], "-crf", str(v["crf"]), "-g", "60", "-threads", "2", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                           "-video_track_timescale", "15360", tmp], stdin=subprocess.PIPE)
    b, b2, i = Buf(), Buf(), 0
    for n in range(f0, f1):
        i = frame(b, b2, ep, shots, A, subs, n / FPS, i)
        ff.stdin.write(b.a.data)
    ff.stdin.close()
    if ff.wait():
        raise RuntimeError("encoder failed")
    os.replace(tmp, dst)
    return dst


def signature(ep, shots, A, subs, a, b):
    """Key of one block: changes only when something visible inside it changes."""
    t0, t1 = a / FPS - 1, b / FPS + 1
    here = [s for s in shots if s["end"] >= t0 and s["start"] <= t1]
    used = {n: {k: A[n].get(k) for k in ("author", "license", "label", "focus", "fit", "clip")} | {"file": (ROOT / "assets/images" / ep / n).stat().st_size}
            for n in sorted({s["asset"] for s in here if s.get("asset")})}
    h = hashlib.sha1(json.dumps([here, used, [s for s in subs if s["end"] >= t0 and s["start"] <= t1], shots[-1]["end"], CFG["video"]], sort_keys=True).encode())
    for f in ("graphics.py", "agent.py"):
        h.update((ROOT / "agents/video_editor" / f).read_bytes())
    return h.hexdigest()[:12]


def render(ep):
    A, shots, subs = _setup(ep)
    total = int(round(shots[-1]["end"] * FPS))
    d = ROOT / "projects" / ep / "render"
    d.mkdir(parents=True, exist_ok=True)
    step = 30 * FPS
    jobs = [(ep, a, min(a + step, total), str(d / f"c{a:06d}_{signature(ep, shots, A, subs, a, min(a + step, total))}.mp4")) for a in range(0, total, step)]
    todo = [j for j in jobs if not pathlib.Path(j[3]).exists()]
    log(ep, "video_editor", f"rendering {len(todo)}/{len(jobs)} blocks ({total} frames)")
    if todo:
        with mp.get_context("spawn").Pool(CFG["video"]["workers"] or os.cpu_count(), maxtasksperchild=6) as pool:
            for k, r in enumerate(pool.imap_unordered(render_chunk, todo), 1):
                log(ep, "video_editor", f"block {k}/{len(todo)} {pathlib.Path(r).name}")
    keep = {j[3] for j in jobs}
    for f in d.glob("c*.mp4"):                             # blocks of older versions
        if str(f) not in keep:
            f.unlink()
    lst = d / "list.txt"
    lst.write_text("".join(f"file '{j[3]}'\n" for j in jobs))
    return lst


# ---------------------------------------------------------------- sound
def mix(ep):
    import soundfile as sf
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    from agents.video_editor import music
    script, tm, S = parse_script(ep_dir(ep) / "script.md"), load(ep_dir(ep) / "timing.json"), load(ep_dir(ep) / "shots.json")
    A, total = CFG["audio"], tm["total"]
    ch0 = {}
    for s in tm["sentences"]:
        ch0.setdefault(s["ch"], s["start"])
    heads = {c["n"]: c["start"] for c in tm["cards"] if c["kind"] == "chapter"}
    t_title = next(c["start"] for c in tm["cards"] if c["kind"] == "title")
    st = [0.0, t_title] + [heads[i] for i in range(2, len(script["chapters"]))] + [total]
    sec = [(a, min(b + 1.5, total), c["mood"]) for a, b, c in zip(st, st[1:], script["chapters"])]
    fx = []
    for s in S["shots"]:
        n = s.get("name")
        if n in ("title", "chapter"):
            fx.append((s["start"] + .15, "boom"))
        elif n == "stamp":
            fx.append((s["start"] + .33, "thud"))
        elif n in ("map", "timeline", "specs", "bars", "layout", "drivetrain", "dims", "oil", "headline", "rotor", "doc"):
            fx.append((max(0, s["start"] - .25), "whoosh"))
        if n in ("specs", "doc", "deaths", "objections"):
            k = len(s["params"].get("rows") or s["params"].get("lines") or s["params"].get("items"))
            gap = {"specs": .45, "doc": .6}.get(n) or max(.5, min(1.6, (s["end"] - s["start"] - 1.5) / k))
            fx += [(s["start"] + .6 + i * gap, "tick") for i in range(k)]
    m, e = music.score(total, sec, fx)
    v, sr = sf.read(out_dir(ep) / "voiceover.wav", dtype="float32")
    v = np.pad(v[:len(m)], (0, max(0, len(m) - len(v))))
    act = (np.abs(v) > .012).astype(np.float32)[::480]
    act = uniform_filter1d(maximum_filter1d(act, 130), 70)                      # hold 1.3 s, glide 0.7 s
    duck = np.interp(np.arange(len(m)) / 480, np.arange(len(act)), act)
    rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12)
    vr = rms(v[np.abs(v) > .012])
    mr = rms(m)
    lo, hi = vr / mr * 10 ** (A["music_under_voice_db"] / 20), vr / mr * 10 ** (A["music_open_db"] / 20)
    m *= (hi * (lo / hi) ** duck)[:, None].astype(np.float32)
    talk, under = np.abs(v) > .012, []                 # measured per chapter: the loudest one counts
    for a, b, _ in sec:
        k = slice(int(a * sr), int(b * sr)); w = talk[k]
        if w.sum() > sr:
            under.append(20 * np.log10(rms(m[k][w]) / rms(v[k][w])))
    out = m + e * .5 + v[:, None]
    fade = int(3 * sr); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
    tmp = ep_dir(ep) / "render" / "mix.wav"; tmp.parent.mkdir(exist_ok=True)
    sf.write(tmp, out, sr, subtype="FLOAT")
    dst = ep_dir(ep) / "render" / "master.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-af", f"loudnorm=I={A['master_lufs']}:TP={A['true_peak_db']}:LRA=11", "-ar", str(sr), str(dst)], check=True)
    save(ep_dir(ep) / "mix.json", {"voice_rms_db": float(20 * np.log10(vr)), "music_under_voice_db": round(float(max(under)), 1), "per_chapter_db": [round(float(x), 1) for x in under]})
    log(ep, "video_editor", "sound mix done")
    return dst


def run(ep):
    lst = render(ep)
    wav = mix(ep)
    dst = out_dir(ep) / "final_video.mp4"
    meta = load(ep_dir(ep) / "meta.json", {})
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
                    "-metadata", f"title={meta.get('title','')}", "-shortest", str(dst)], check=True)
    log(ep, "video_editor", f"final_video.mp4 {dst.stat().st_size/1e6:.0f} MB")


def still(ep, t, path):
    A, shots, subs = _setup(ep)
    b = Buf(); frame(b, Buf(), ep, shots, A, subs, t, 0)
    cv2.imwrite(str(path), cv2.cvtColor(b.a, cv2.COLOR_RGBA2BGR))
