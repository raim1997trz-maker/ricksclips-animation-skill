"""Shared loaders for the production modules: film.json, the baked camera and performance, the set layouts, and the
shot table (one row per camera station as it plays on screen)."""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))


def load_episode(ep):
    film = json.load(open(os.path.join(ep, "film.json"), encoding="utf-8"))
    plan = os.path.join(ep, "out", "plan")
    cam = json.load(open(os.path.join(plan, "camera_baked.json"), encoding="utf-8"))
    perf = json.load(open(os.path.join(plan, "performance_baked.json"), encoding="utf-8")) if os.path.exists(os.path.join(plan, "performance_baked.json")) else {}
    layouts = {}
    for name, pl in film.get("places", {}).items():
        f = os.path.join(ep, "sets", (pl.get("set") or name) + ".js")
        if os.path.exists(f):
            layouts[name] = read_layout(f)
    return film, cam, perf, layouts


def read_layout(path):
    s = open(path, encoding="utf-8").read()
    m = re.search(r"export const layout = (\{.*?\n\});", s, re.S)
    return json.loads(m.group(1)) if m else {}


def sub(a, b): return [a[i] - b[i] for i in range(3)]
def dot(a, b): return sum(a[i] * b[i] for i in range(3))
def norm(a):
    n = math.sqrt(dot(a, a)) or 1e-9
    return [x / n for x in a]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def project(c, p, aspect=540 / 960):
    """camera frame c (pos, aim, fov_v; Z up, metres) -> (x, y) in 0..1 screen space (y down), or None behind the camera"""
    fwd = norm(sub(c["aim"], c["pos"])); right = norm(cross(fwd, [0, 0, 1])); up = cross(right, fwd)
    d = sub(p, c["pos"]); z = dot(d, fwd)
    if z <= 0.05:
        return None
    tv = math.tan(math.radians(c.get("fov_v", 60)) / 2); th = tv * aspect
    return 0.5 + dot(d, right) / (z * th) / 2, 0.5 - dot(d, up) / (z * tv) / 2


def state_at(perf, who, f):
    for seg in perf.get(who, []):
        if seg["f0"] <= f <= seg["f1"]:
            return seg["state"]
    return None


def cam_angles(c):
    d = sub(c["aim"], c["pos"]); h = math.hypot(d[0], d[1])
    return math.degrees(math.atan2(d[2], h)), math.degrees(math.atan2(d[1], d[0])), math.sqrt(dot(d, d))


def shots(cam, fps):
    """one row per (take, station) run of frames: what the viewer sees as one composition"""
    fr = cam["frames"]; out = []; i = 0
    while i < len(fr):
        j = i
        # one composition = one uncut run on one subject and framing: a station that only continues the same move
        # (the vivid orbit/push-in opens on a wider pose of the same frame, then travels in) is not a new picture
        key = lambda f: (f["take"], f["subject"], f["framing"])
        while j + 1 < len(fr) and not fr[j + 1].get("cut") and key(fr[j + 1]) == key(fr[i]):
            j += 1
        rest = [k for k in range(i, j + 1) if fr[k]["state"] == "rest"] or list(range(i, j + 1))
        mid = fr[rest[len(rest) // 2]]
        out.append(dict(i=len(out), f0=i, f1=j, t0=round(i / fps, 2), t1=round((j + 1) / fps, 2), dur=round((j + 1 - i) / fps, 2),
                        take=fr[i]["take"], station=fr[i]["station"], place=fr[i]["place"], subject=mid["subject"],
                        framing=mid["framing"], shows=mid["shows"], cut_in=bool(fr[i]["cut"]) or i == 0,
                        start=fr[i], mid=mid, end=fr[j]))
        i = j + 1
    return out


def movement(s):
    """name the camera move of a shot from its first and last frame"""
    a, b = s["start"], s["end"]
    dp = sub(b["pos"], a["pos"]); moved = math.sqrt(dot(dp, dp))
    pa, ya, da = cam_angles(a); pb, yb, db = cam_angles(b)
    turn = abs(((yb - ya + 180) % 360) - 180) + abs(pb - pa)
    if moved < 0.12:
        return "pan/tilt" if turn > 6 else "static"
    if abs(dp[2]) > 0.6 * moved and abs(dp[2]) > 0.4:
        return "crane down" if dp[2] < 0 else "crane up"
    fwd = norm(sub(a["aim"], a["pos"]))
    along = dot(dp, fwd) / moved
    if turn > 25 and abs(db - da) < 0.35 * max(da, 0.5):
        return "orbit"
    if along > 0.6:
        return "dolly in"
    if along < -0.6:
        return "dolly out"
    return "tracking"


def shot_class(s, cast):
    """size + angle + special type of a shot (Z up)"""
    c = s["mid"]; pitch, _yaw, dist = cam_angles(c); z = c["pos"][2]
    st = c.get("shot") or ""
    if st:
        return st
    if c["framing"] == "P":
        return "aerial" if z > 4.0 else "establishing"
    if c["framing"] == "O":
        return "insert"
    size = {"W": "wide", "M": "medium", "C": "close"}.get(c["framing"], "wide")
    if z > 4.0:
        return "aerial"
    if pitch < -18:
        return "high-angle " + size
    if pitch > 15:
        return "low-angle " + size
    return size
