"""Public-domain films and photographs from archive.org, listed in projects/<EP>/archive.json.

Each entry: {"name", "item", "file", "member" (photo inside a ZIP), "start"/"end" (film clip, seconds), "label", "author", "date", "tags", "pins"}
`pins` are regexes: the asset is shown while a matching sentence is spoken. Only items whose own metadata says public domain are accepted.
"""
import io, json, re, subprocess, urllib.parse, urllib.request, zipfile
import cv2, numpy as np
from agents.common import ROOT, UA, ep_dir, load, log, save


def _get(url, rng=None):
    h = {"User-Agent": UA, **({"Range": f"bytes={rng[0]}-{rng[1]}"} if rng else {})}
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=120)


def meta(item):
    c = ROOT / "assets/images/.pages" / f"ia_{item}.json"
    if not c.exists():
        c.parent.mkdir(parents=True, exist_ok=True)
        c.write_bytes(_get(f"https://archive.org/metadata/{item}").read())
    return json.loads(c.read_text())


def urls(item, file):
    """The file servers the item itself lists, then the public address (which redirects to one of many servers)."""
    m, q = meta(item), urllib.parse.quote(file)
    hosts = [(s["server"], s["dir"]) for s in (m.get("alternate_locations") or {}).get("workable", [])]
    return [f"https://{h}{d}/{q}" for h, d in hosts] + [f"https://archive.org/download/{item}/{q}"]


def first(item, file, fn):
    err = None
    for u in urls(item, file):
        try:
            return fn(u)
        except OSError as e:
            err = e
    raise err


class Remote(io.RawIOBase):
    """Reads a few files out of a multi-gigabyte ZIP without downloading it."""
    def __init__(self, url, size):
        self.u, self.n, self.p, self.b = url, size, 0, (0, b"")

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.p

    def seek(self, o, w=0):
        self.p = [0, self.p, self.n][w] + o
        return self.p

    def read(self, k=-1):
        k = min(self.n - self.p if k < 0 else k, self.n - self.p)
        if k <= 0:
            return b""
        a, d = self.b
        if not (a <= self.p and self.p + k <= a + len(d)):
            a = self.p
            d = _get(self.u, (a, min(self.n, a + max(k, 1 << 20)) - 1)).read()
            self.b = (a, d)
        o = d[self.p - a:self.p - a + k]
        self.p += k
        return o


def restore(im, neutral=.66):
    """Trims the slide mount and takes out most of the dye fade of old transparencies."""
    h, w = im.shape[:2]
    im = im[int(h * .035):int(h * .965), int(w * .03):int(w * .97)].astype(np.float32)
    lo, hi = np.percentile(im, 1, (0, 1)), np.percentile(im, 99, (0, 1))
    full = (im - lo) / (hi - lo + 1) * 245 + 5
    im = np.clip(im * .2 + full * .8, 1, 255) / 255
    mid = np.median(im, (0, 1))                            # pull the colour of the mid-tones two thirds of the way to neutral
    im = im ** (1 + neutral * (np.log(mid.mean()) / np.log(mid) - 1))
    im = (im * 255).clip(0, 255).astype(np.uint8)
    k = min(1, 2200 / max(im.shape[:2]))
    return cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)


def run(ep):
    d, folder, zips = ep_dir(ep), ROOT / "assets/images" / ep, {}
    A = load(d / "assets.json", {})
    for e in load(d / "archive.json", []):
        m = meta(e["item"])["metadata"]
        lic = m.get("licenseurl", "")
        if "publicdomain" not in lic:
            log(ep, "archive", f"skip {e['name']}: {e['item']} is not marked public domain"); continue
        out = folder / e["name"]
        try:
            if not out.exists():
                if e.get("member"):
                    if e["item"] not in zips:
                        size = next(int(f["size"]) for f in meta(e["item"])["files"] if f["name"] == e["file"])
                        zips[e["item"]] = first(e["item"], e["file"], lambda u: zipfile.ZipFile(Remote(u, size)))
                    im = cv2.imdecode(np.frombuffer(zips[e["item"]].read(e["member"]), np.uint8), cv2.IMREAD_COLOR)
                    cv2.imwrite(str(out), restore(im, e.get("neutral", .66)), [cv2.IMWRITE_JPEG_QUALITY, 93])
                else:
                    src = ROOT / "assets/archive" / f"{e['item']}__{e['file']}"
                    if not src.exists():
                        src.parent.mkdir(parents=True, exist_ok=True)
                        src.write_bytes(first(e["item"], e["file"], lambda u: _get(u).read()))
                    # every frame is a key frame, so the renderer can jump anywhere
                    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(e["start"]), "-t", str(e["end"] - e["start"]), "-i", str(src), "-an",
                                    "-vf", "crop=iw*.96:ih*.95,hqdn3d=2:1.5:3:3,scale=1280:-2:flags=lanczos,unsharp=5:5:.5,fps=30", "-c:v", "libx264", "-g", "1",
                                    "-crf", "14", "-pix_fmt", "yuv420p", str(out)], check=True)
        except Exception as x:
            log(ep, "archive", f"skip {e['name']}: {x}"); continue
        im = cv2.VideoCapture(str(out)).read()[1]
        A[e["name"]] = {"title": f"File:{e.get('title') or m['title']}", "page": f"https://archive.org/details/{e['item']}", "url": f"https://archive.org/download/{e['item']}/{urllib.parse.quote(e['file'])}",
                        "license": "Public domain", "license_url": lic, "author": e.get("author") or m.get("creator", ""), "date": e.get("date") or m.get("date", ""), "desc": e.get("member", m["title"]),
                        "w": im.shape[1], "h": im.shape[0], "tags": e.get("tags", []), "label": e["label"], "pins": e.get("pins", []), "rejected": False, **({"clip": 1} if "start" in e else {}), **({"fit": e["fit"]} if "fit" in e else {})}
    save(d / "assets.json", A)
