"""Editor: turns the script's shot marks into a gap-free edit, renders it (30 s blocks, cached), mixes the sound."""
import hashlib, multiprocessing as mp, subprocess
import cv2, numpy as np, skia
from agents.common import *
from agents.video_editor import graphics as g
from agents.voiceover.agent import cues

XF = CFG["video"]["crossfade"]; WORK = ROOT / "footage/work"


# ---------------------------------------------------------------- planning
def resolve(sh, dur, S, used, warn, where):
    """film moment -> in point, speed. Stays inside one camera shot; slows down a little if the shot is short."""
    f = S[sh["film"]]; t = sh["t"]; k = next((i for i, (a, b) in enumerate(f["shots"]) if a <= t < b), len(f["shots"]) - 1); a, b = f["shots"][k]
    if b - t < .35 and b - a > .8 and k + 1 < len(f["shots"]) and False: k += 1; a, b = f["shots"][k]
    pad = .1 if b - a > 1 else .04; a, b = a + pad, b - pad; av = b - a
    if av >= dur: st = min(max(a, t - .4), b - dur); sp = 1.
    else: st, sp = a, av / dur
    if sp < .5 and not sh["photo"]: warn.append(f"{where} {sh['film']}@{int(t//60)}:{t%60:04.1f} is {av:.1f}s, needs {dur:.1f}s")
    for x, y, w in used.get(sh["film"], []):
        if st < y - .3 and st + dur * sp > x + .3: warn.append(f"{where} {sh['film']}@{int(t//60)}:{t%60:04.1f} repeats {w}"); break
    used.setdefault(sh["film"], []).append((st, st + dur * sp, where))
    return {"kind": "clip", "film": sh["film"], "in": round(st, 3), "speed": round(sp, 4), "illus": sh["illus"], "photo": sh["photo"], "fit": sh["fit"], "fy": sh["fy"], "avail": round(av, 2)}


def share(shots, dur, S):
    """time for each shot of a group: by weight, but never more than a shot can fill at 0.62 speed"""
    cap = []
    for s in shots:
        if "gfx" in s or s["photo"]: cap.append(1e9); continue          # a still may be held
        a, b = next(((a, b) for a, b in S[s["film"]]["shots"] if a <= s["t"] < b), S[s["film"]]["shots"][-1]); cap.append(max(.6, (b - a - .2) / .62))
    out, free, left = [0] * len(shots), set(range(len(shots))), dur
    while free:
        w = sum(shots[i]["w"] for i in free); over = [i for i in free if left * shots[i]["w"] / w > cap[i]]
        if not over or len(over) == len(free):
            for i in free: out[i] = left * shots[i]["w"] / w
            break
        for i in over: out[i] = cap[i]; free.discard(i)
        left = dur - sum(out[i] for i in range(len(shots)) if i not in free)
    return out


def plan(ep):
    sc, tm, S = parse_script(ep_dir(ep) / "script.md"), load(ep_dir(ep) / "timing.json"), load(ROOT / "footage/shots.json")
    first = {}
    for s in tm["sentences"]: first.setdefault((s["pid"], s["seg"]), s["start"])
    bt = {b["pid"]: b for b in tm["bites"]}; marks, shots, used, warn = [], [], {}, []
    title = sc["title"].split(":")[0].upper(), sc["title"].split(":")[-1].strip()
    cards = {("title" if c["kind"] == "title" else c["n"]): c for c in tm["cards"]}
    for ci, ch in enumerate(sc["chapters"]):
        if ci == 1: marks.append((cards["title"]["start"] - .25, "title", sc["chapters"][0]["card"]))
        if ci: marks.append((cards[ci]["start"] - (.25 if ci > 1 else 0), "chapter", ci))
        for p in ch["paras"]:
            if "bite" in p: marks.append((bt[p["id"]]["start"], "bite", bt[p["id"]]))
            else: marks += [(max(0, first[(p["id"], i)] - .12), "seg", (p["id"], s)) for i, s in enumerate(p["segs"])]
    marks[0] = (0.0, *marks[0][1:]); marks.append((tm["voice_end"] + .4, "credits", None))
    for m, nx in zip(marks, marks[1:] + [(tm["total"],)]):
        t0, t1 = m[0], nx[0]; kind, x = m[1], m[2]
        clip = lambda sh, a, b, w: {**resolve(sh, b - a + XF, S, used, warn, w), "start": round(a, 3), "end": round(b, 3)}
        if kind == "title": shots.append({**clip(x, t0, t1, "title"), "over": "title", "params": {"a": title[0], "b": title[1]}, "dim": .42, "xf": 1})
        elif kind == "chapter": shots.append({**clip(sc["chapters"][x]["card"], t0, t1, f"card{x}"), "over": "chapter", "params": {"n": x, "title": sc["chapters"][x]["title"]}, "dim": .36, "xf": 1})
        elif kind == "bite": shots.append({"kind": "clip", "film": x["film"], "in": x["a"], "speed": 1, "illus": False, "photo": False, "fit": False, "fy": .3, "avail": 99, "start": t0, "end": t1, "bite": {"name": x["name"], "role": x["role"]}, "xf": 0}); used.setdefault(x["film"], []).append((x["a"], x["b"], "bite"))
        elif kind == "credits": shots.append({"kind": "gfx", "name": "credits", "params": {"lines": credit_lines(shots)}, "start": t0, "end": t1, "xf": 1})
        else:
            pid, s = x; t = t0
            for i, (sh, d) in enumerate(zip(s["shots"], share(s["shots"], t1 - t0, S))):
                e = t1 if i == len(s["shots"]) - 1 else t + d
                q = {"kind": "gfx", "name": sh["gfx"], "params": sh["params"], "start": round(t, 3), "end": round(e, 3)} if "gfx" in sh else clip(sh, t, e, pid)
                q["xf"] = int(i == 0 and (q["kind"] == "gfx" or shots and shots[-1]["kind"] == "gfx")); q["pid"] = pid; shots.append(q); t = e
            if s["status"]: shots[-len(s["shots"])]["status"] = {"kind": s["status"], "d": round(min(7, t1 - t0), 2), "t": round(t0, 3)}
    for a, b in zip(shots, shots[1:]): b["xf"] = b["xf"] or int(a.get("over") is not None or a["kind"] == "gfx")
    shots[0]["xf"] = 0; save(ep_dir(ep) / "shots.json", {"total": tm["total"], "shots": shots, "warnings": warn})
    st = shares(shots); log(ep, "video_editor", f"{len(shots)} shots; video {st['video']}%, stills {st['stills']}%, graphics {st['graphics']}%; {len(warn)} warnings")
    return shots


def shares(shots):
    n = {"video": 0, "stills": 0, "graphics": 0}
    for s in shots: n["graphics" if s["kind"] == "gfx" else "stills" if s["photo"] else "video"] += s["end"] - s["start"]
    T = sum(n.values()); return {k: round(100 * v / T, 1) for k, v in n.items()}


def credit_lines(shots):
    P, D, A = g.PAPER, 0xFFB9B2A2, g.AMBER; L = [("THE HIDDEN FILES", "head", 60, P), ("Written, narrated and edited by an automated production system. The narrator's voice is synthetic.", "body", 27, D), ("", "body", 30, D), ("PRINCIPAL SOURCES", "head", 38, A)]
    for s in ["CIA: CORONA: America's First Satellite Program (declassified history)", "National Reconnaissance Office: The CORONA Story; CORONA Star Catchers", "Declassified National Intelligence Estimates, June and September 1961", "White House staff note on Discoverer 2, April 15, 1959", "The New York Times and The Evening Star, August 1960", "Full list with links in the description"]: L.append((s, "body", 26, D))
    L += [("", "body", 30, D), ("ARCHIVE FILM", "head", 38, A)]
    for f in dict.fromkeys(s["film"] for s in shots if s["kind"] == "clip"): L.append((FILMS[f]["credit"], "body", 25, D))
    return L + [("", "body", 30, D), ("Archive film cropped, color corrected and slowed where needed.", "body", 24, D), ("Graphics and maps are original. No footage in this film was generated by AI.", "body", 26, P), ("Music and sound design synthesized for this film.", "body", 24, D)]


# ---------------------------------------------------------------- picture
class Buf:
    def __init__(self):
        self.a = np.zeros((H, W, 4), np.uint8); self.a[..., 3] = 255
        self.s = skia.Surface.MakeRasterDirect(skia.ImageInfo.Make(W, H, skia.kRGBA_8888_ColorType, skia.kPremul_AlphaType), self.a); self.c = self.s.getCanvas()


_cap, _look, _mask, _crop = {}, {}, {}, {}


class Film:
    def __init__(self, f):
        self.v = cv2.VideoCapture(str(WORK / f"{f}.mp4")); self.fps = load(ROOT / "footage/shots.json")[f]["fps"]; self.n = int(self.v.get(cv2.CAP_PROP_FRAME_COUNT)); self.at, self.mem = -1, {}
        self.w, self.h = self.v.get(3), self.v.get(4)
    def get(self, i):
        i = min(max(i, 0), self.n - 1)
        if i in self.mem: return self.mem[i]
        if not (self.at < i <= self.at + 8): self.v.set(cv2.CAP_PROP_POS_FRAMES, i); self.at = i - 1
        while self.at < i:
            ok, im = self.v.read(); self.at += 1
            if not ok: im = self.mem.get(self.at - 1, np.zeros((int(self.h), int(self.w), 3), np.uint8))
            self.mem[self.at] = im
        for k in [k for k in self.mem if k < i - 3 or k > i + 3]: del self.mem[k]
        return self.mem[i]


def film(f):
    if f not in _cap:
        if len(_cap) > 5: _cap.pop(next(iter(_cap)))
        _cap[f] = Film(f)
    return _cap[f]


def look(sh):
    """per-shot colour repair: faded dyes and grey blacks are stretched back, colour casts reduced"""
    k = (sh["film"], sh["in"])
    if k in _look: return _look[k]
    v, d = film(sh["film"]), (sh["end"] - sh["start"]) * sh["speed"]; x = np.concatenate([v.get(int((sh["in"] + d * u) * v.fps))[40:-40:6, 40:-40:6].reshape(-1, 3) for u in (.1, .35, .6, .9)]).astype(np.float32)
    mono = FILMS[sh["film"]].get("mono") or np.abs(x - x.mean(1, keepdims=True)).mean() < 5; ramp = np.arange(256, dtype=np.float32); L = []
    if mono: x = np.repeat(x.mean(1, keepdims=True), 3, 1)
    gl, gh = np.percentile(x.mean(1), (.8, 99.4)); m = x.mean(0); G = m.mean()
    for c in range(3):
        lo, hi = np.percentile(x[:, c], (.8, 99.4)); lo, hi = .55 * lo + .45 * gl, .6 * hi + .4 * gh; hi = max(hi, lo + 70)
        y = np.clip((ramp - lo) / (hi - lo), 0, 1) * (hi * .35 + 238 * .65 - 9) + 9
        mid = np.interp(m[c], ramp, y); want = np.interp(G, ramp, y); y = y + (want - mid) * .55 * np.sin(np.pi * np.clip(y / 255, 0, 1)); L.append(y)
    L = np.array(L).T / 255; mu = np.interp(G, ramp, L.mean(1)); gam = np.clip(np.log(.36) / np.log(max(mu, .05)), .72, 1.25); L = np.clip(L, 0, 1) ** gam
    L = .75 * L + .25 * L * L * (3 - 2 * L); T = (L * 255).clip(0, 255).astype(np.uint8)[None]
    q = cv2.LUT(x.clip(0, 255).astype(np.uint8)[None], T)[0].astype(np.float32); ch = q.max(1) - q.min(1); sat = float(np.clip(30 / max(ch.mean(), 1), .34, .74)); _look[k] = (T, mono, sat)       # strongly discoloured shots lose more of their colour
    if len(_look) > 60: _look.pop(next(iter(_look)))
    return _look[k]


def crop(f):
    if f not in _crop: _crop[f] = load(ROOT / "footage/crops.json")[f]
    return _crop[f]


def mask():
    if "v" not in _mask:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32); r = np.hypot((x - W / 2) / 1.1, y - H / 2) / 1000; m = 1 - np.interp(r, [0, .5, 1], [0, .04, .5]); _mask["v"] = (np.repeat(m[..., None], 3, 2) * 255).astype(np.uint8)
        q = np.random.default_rng(3); n = [cv2.GaussianBlur(q.normal(0, 1, (H + 64, W + 64)).astype(np.float32), (0, 0), .9) for _ in range(3)]; _mask["g"] = [np.repeat((z / z.std() * 4.2 + 128).clip(0, 255).astype(np.uint8)[..., None], 3, 2) for z in n]
    return _mask


def draw_clip(b, sh, t, n):
    v = film(sh["film"]); lut, mono, sat = look(sh); p = (sh["in"] + t * sh["speed"]) * v.fps; i = int(p); fr = p - i; im = v.get(i)
    if sh["speed"] < .93 and fr > .08: im = cv2.addWeighted(im, 1 - fr, v.get(i + 1), fr, 0)
    x0, y0, x1, y1 = crop(sh["film"]); par = (4 / 3) / (v.w / v.h)            # storage pixels -> 4:3 picture
    im = cv2.LUT(im, lut)
    if mono: k = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); im = np.dstack([k * .965, k * .99, k * 1.0]).astype(np.uint8)
    else: k = cv2.cvtColor(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR); im = cv2.addWeighted(im, sat, k, 1 - sat, 0)
    d = max(sh["end"] - sh["start"], .1); u = min(t / d, 1.05); z = 1.012 + (.035 if d < 9 else .06) * (u if int(sh["start"] * 7) % 2 else 1 - u)
    cw, ch = (x1 - x0) * par, y1 - y0
    def warp(s, cx, cy, size, X, Y):       # source centre (cx,cy) in square pixels -> output (X,Y)
        M = np.float32([[s * par, 0, X - s * cx], [0, s, Y - s * cy]]); return cv2.warpAffine(im, M, size, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    if sh.get("fit") or sh["photo"] and sh["fy"] is None:
        bg = cv2.GaussianBlur(cv2.resize(im[y0:y1, x0:x1], (96, 54), interpolation=cv2.INTER_AREA), (0, 0), 3); bg = (cv2.resize(bg, (W, H), interpolation=cv2.INTER_CUBIC) * .34).astype(np.uint8)
        s = 960 / ch; w = int(cw * s); fg = warp(s * z, x0 * par + cw / 2, y0 + ch / 2, (W, H), W / 2, 530)[50:1010, (W - w) // 2:(W + w) // 2]; out = bg; X = (W - w) // 2; out[50:1010, X:X + w] = fg; cv2.rectangle(out, (X - 3, 47), (X + w + 2, 1012), (205, 214, 222), 3)
    else:
        s = max(W / cw, H / ch) * z; fy = sh["fy"] if sh["fy"] is not None else .42; half = H / s / 2; cy = y0 + half + (ch - 2 * half) * fy; out = warp(s, x0 * par + cw / 2, cy, (W, H), W / 2, H / 2)
    bl = cv2.GaussianBlur(out, (0, 0), 2.2); out = cv2.addWeighted(out, 1.45, bl, -.45, 0)
    m = mask(); out = cv2.multiply(out, m["v"], scale=1 / 255); gx, gy = (n * 37) % 64, (n * 53) % 64; out = cv2.addWeighted(out, 1, m["g"][n % 3][gy:gy + H, gx:gx + W], 1, -128)
    if sh.get("dim"): out = (cv2.GaussianBlur(out, (0, 0), 3) * sh["dim"]).astype(np.uint8)
    cv2.cvtColor(out, cv2.COLOR_BGR2RGBA, dst=b.a)


def draw(b, sh, t, n):
    d = sh["end"] - sh["start"]
    if sh["kind"] == "gfx": g.G[sh["name"]](b, sh["params"], t, d); return
    draw_clip(b, sh, t, n); c = b.c
    if sh.get("over"): g.G[sh["over"]](b, sh["params"], t, d); return
    if sh.get("bite"): g.lower(c, sh["bite"]["name"], sh["bite"]["role"], t, d)
    g.source(c, FILMS[sh["film"]]["tag"] + ("  ·  illustrative footage" if sh["illus"] else ""), t, d)


def frame(b, b2, shots, stat, subs, total, t, i, n):
    while i + 1 < len(shots) and shots[i + 1]["start"] <= t: i += 1
    sh = shots[i]; dt = t - sh["start"]; draw(b, sh, dt, n)
    if i and sh["xf"] and dt < XF:
        pr = shots[i - 1]; draw(b2, pr, t - pr["start"], n); k = g.sm(dt / XF); cv2.addWeighted(b.a, k, b2.a, 1 - k, 0, dst=b.a)
    for s in stat:
        if s["t"] <= t < s["t"] + s["d"] and sh["kind"] == "clip" and not sh.get("over"): g.status(b.c, s["kind"], t - s["t"], s["d"])
        elif s["t"] <= t < s["t"] + s["d"] and sh["kind"] == "gfx": g.status(b.c, s["kind"], t - s["t"], s["d"], sh["name"] in ("compare", "bars", "quote", "ledger", "flow"))
    for s in subs:
        if s["start"] - .02 <= t < s["end"]: g.caption(b.c, s["lines"])
    f = max(1 - t / .8, 1 - (total - t) / 1.6, 0)
    if f > 0: b.c.drawPaint(g.paint(0xFF000000, g.clamp(f)))
    return i


def setup(ep):
    S = load(ep_dir(ep) / "shots.json"); tm = load(ep_dir(ep) / "timing.json"); return S["shots"], [s["status"] for s in S["shots"] if s.get("status")], cues(tm["bites"], 46), S["total"]


def render_chunk(job):
    ep, f0, f1, dst = job; cv2.setNumThreads(1); shots, stat, subs, total = setup(ep); v = CFG["video"]; tmp = dst + ".part.mp4"
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", v["preset"], "-crf", str(v["crf"]), "-maxrate", "9M", "-bufsize", "18M",
                           "-g", "60", "-threads", "1", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-video_track_timescale", "15360", tmp], stdin=subprocess.PIPE)
    b, b2, i = Buf(), Buf(), 0
    for n in range(f0, f1): i = frame(b, b2, shots, stat, subs, total, n / FPS, i, n); ff.stdin.write(b.a.data)
    ff.stdin.close()
    if ff.wait(): raise RuntimeError("encoder failed")
    os.replace(tmp, dst); return dst


def render(ep):
    shots, stat, subs, total = setup(ep); N = int(round(total * FPS)); d = ROOT / "cache/render" / ep; d.mkdir(parents=True, exist_ok=True); step = 20 * FPS; jobs = []
    code = b"".join((ROOT / "agents/video_editor" / f).read_bytes() for f in ("graphics.py",)) + pathlib.Path(__file__).read_text().split("# ---------------------------------------------------------------- picture")[1].split("def setup")[0].encode() + (ROOT / "footage/films.json").read_bytes()
    for a in range(0, N, step):
        e = min(a + step, N); t0, t1 = a / FPS - 1, e / FPS + 1; here = [s for s in shots if s["end"] >= t0 and s["start"] <= t1], [s for s in stat if s["t"] + s["d"] >= t0 and s["t"] <= t1], [s for s in subs if s["end"] >= t0 and s["start"] <= t1], total if e == N else 0, CFG["video"]
        jobs.append((ep, a, e, str(d / f"c{a:06d}_{hashlib.sha1(json.dumps(here, sort_keys=True).encode() + code).hexdigest()[:12]}.mp4")))
    todo = [j for j in jobs if not pathlib.Path(j[3]).exists()]; log(ep, "video_editor", f"rendering {len(todo)}/{len(jobs)} blocks ({N} frames)")
    if todo:
        with mp.get_context("spawn").Pool(CFG["video"]["workers"], maxtasksperchild=8) as pool:
            for k, r in enumerate(pool.imap_unordered(render_chunk, todo), 1):
                if k % 8 == 0 or k == len(todo): log(ep, "video_editor", f"block {k}/{len(todo)}")
    keep = {j[3] for j in jobs}
    for f in d.glob("c*.mp4"):
        if str(f) not in keep: f.unlink()
    lst = d / "list.txt"; lst.write_text("".join(f"file '{j[3]}'\n" for j in jobs)); return lst


# ---------------------------------------------------------------- sound
def mix(ep):
    import soundfile as sf
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    from agents.video_editor import music
    sc, tm, S = parse_script(ep_dir(ep) / "script.md"), load(ep_dir(ep) / "timing.json"), load(ep_dir(ep) / "shots.json")["shots"]; A, total = CFG["audio"], tm["total"]
    heads = [c["start"] for c in tm["cards"] if c["kind"] == "chapter"]; tt = next(c["start"] for c in tm["cards"] if c["kind"] == "title"); st = [0., tt] + heads[1:] + [total]
    secs = [(a, min(b + 1.5, total), c["mood"]) for a, b, c in zip(st, st[1:], sc["chapters"])]; fx = []
    for s in S:
        n = s.get("over") or s.get("name")
        if n == "title": fx.append((s["start"] + .5, "boom"))
        elif n == "chapter": fx += [(s["start"] + .45, "hit"), (s["start"] - .6, "riser")] + [(s["start"] + .2 + k / 14, "key") for k in range(7)]
        elif n == "memo": fx += [(s["start"], "paper"), (s["start"] + .7 + len(s["params"]["lines"]) * .75, "thud")] + [(s["start"] + .7 + i * .75 + k / 11, "key") for i, l in enumerate(s["params"]["lines"]) for k in range(min(7, len(l)))]
        elif n == "ledger": fx += [(s["start"] + .5 + i * (s["end"] - s["start"] - 1.8) / len(s["params"]["rows"]), "thud_s") for i in range(len(s["params"]["rows"]))]
        elif n in ("globe", "orbit"): fx += [(max(0, s["start"] - .2), "whoosh")] + [(s["start"] + 1.2 + .5 * i, "blip") for i in range(len(s["params"].get("pts", [])))]
        elif n in ("flow", "compare", "bars", "quote"): fx.append((max(0, s["start"] - .2), "whoosh"))
    amb = ambience(S, music); d = ROOT / "cache/render" / ep; d.mkdir(parents=True, exist_ok=True)
    c = d / f"score_{hashlib.sha1(json.dumps([total, secs, fx]).encode() + pathlib.Path(music.__file__).read_bytes()).hexdigest()[:12]}.npz"          # the score is the slow part: keep it
    if not c.exists(): [x.unlink() for x in d.glob("score_*.npz")]; np.savez(c, *music.score(total, secs, fx))
    z = np.load(c); m, e = z["arr_0"], z["arr_1"]
    v, sr = sf.read(out_dir(ep) / "voiceover.wav", dtype="float32"); q, _ = sf.read(ep_dir(ep) / "bites.wav", dtype="float32"); L = len(m); fit = lambda x: np.pad(x[:L], (0, max(0, L - len(x)))); v, q = fit(v), fit(q)
    rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12); on = np.abs(v) > .012; vr = rms(v[on])
    if np.any(np.abs(q) > .01): q = q * vr / rms(q[np.abs(q) > .01]) * .95
    sp = v + q; act = uniform_filter1d(maximum_filter1d((np.abs(sp) > .012).astype(np.float32)[::480], 130), 70); duck = np.interp(np.arange(L) / 480, np.arange(len(act)), act)
    bt = np.zeros(L, np.float32)
    for x in tm["bites"]: bt[int((x["start"] - .6) * sr):int((x["end"] + .2) * sr)] = 1
    bt = uniform_filter1d(bt[::480], 60); bt = np.interp(np.arange(L) / 480, np.arange(len(bt)), bt)
    mr = rms(m); lo, hi = vr / mr * 10 ** (A["music_under_voice_db"] / 20), vr / mr * 10 ** (A["music_open_db"] / 20); m *= (hi * (lo / hi) ** duck * (1 - bt))[:, None].astype(np.float32)
    amb = fit(amb); amb *= (vr * 10 ** (A["ambience_db"] / 20) * (1.9 - .9 * duck) * (1 - bt)).astype(np.float32)
    k = np.abs(sp) > .012; under = 20 * np.log10(rms((m + amb[:, None])[k]) / rms(sp[k]))
    out = m + e * .42 + amb[:, None] + sp[:, None]; f = int(3 * sr); out[-f:] *= np.linspace(1, 0, f)[:, None]
    d = ROOT / "cache/render" / ep; d.mkdir(parents=True, exist_ok=True); sf.write(d / "mix.wav", out, sr, subtype="FLOAT"); dst = d / "master.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(d / "mix.wav"), "-af", f"loudnorm=I={A['master_lufs']}:TP={A['true_peak_db']}:LRA=11", "-ar", str(sr), str(dst)], check=True)
    save(ep_dir(ep) / "mix.json", {"music_under_voice_db": round(float(under), 1)}); log(ep, "video_editor", f"sound mixed, bed {under:.1f} dB under the voice"); return dst


def ambience(S, music):
    """quiet synthetic atmosphere chosen by what is on screen (footage/sounds.json); never presented as original sound"""
    J = load(ROOT / "footage/sounds.json"); T = S[-1]["end"]; out = np.zeros(int(T * 48000) + 48000, np.float32); lib = {}
    for s in S:
        if s["kind"] != "clip" or s.get("over") or s.get("bite"): continue
        m = s["in"] + (s["end"] - s["start"]) * s["speed"] / 2; k = next((x[2] for x in J.get(s["film"], []) if x[0] <= m <= x[1]), None)
        if not k: continue
        if k not in lib: lib[k] = music.ambient(k)
        n = int((s["end"] - s["start"] + .5) * 48000); i = int(max(0, s["start"] - .25) * 48000); o = int(s["start"] * 9973) % (len(lib[k]) - n); x = lib[k][o:o + n].copy(); f = 14400; x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); out[i:i + n] += x[:len(out) - i]
    return out


def run(ep):
    lst = render(ep); wav = mix(ep); dst = out_dir(ep) / "final_video.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-metadata", f"title={load(ep_dir(ep)/'meta.json',{}).get('title','')}", "-shortest", str(dst)], check=True)
    log(ep, "video_editor", f"final_video.mp4 {dst.stat().st_size/1e6:.0f} MB")


def stills(ep, times, dst):
    shots, stat, subs, total = setup(ep); b, b2 = Buf(), Buf(); out = []
    for t in times: frame(b, b2, shots, stat, subs, total, t, 0, int(t * FPS)); out.append(cv2.cvtColor(b.a, cv2.COLOR_RGBA2BGR).copy())
    if dst: cv2.imwrite(str(dst), out[0])
    return out
