"""Visual research agent: finds, licence-checks and downloads images from Wikimedia Commons.
Input  projects/<EP>/visuals.json : {tag: {"label", "queries": [...], "files": [...], "must": regex, "not": regex, "max": n}}
Output projects/<EP>/assets.json and ASSET_LICENSE_REPORT.md. Anything without a clear free licence is dropped."""
import html, re, time, urllib.parse, urllib.request, json
import cv2
from agents.common import CFG, ROOT, UA, download, ep_dir, load, log, out_dir, save

API = "https://commons.wikimedia.org/w/api.php?"
OK = [x.lower() for x in CFG["allowed_licenses"]]


def api(**kw):
    kw.update(format="json", formatversion="2", maxlag="5")
    for i in range(6):
        try:
            r = urllib.request.Request(API + urllib.parse.urlencode(kw), headers={"User-Agent": UA})
            j = json.load(urllib.request.urlopen(r, timeout=60))
            if j.get("error", {}).get("code") == "maxlag":
                raise RuntimeError("maxlag")
            time.sleep(.25)
            return j
        except Exception as e:
            if i == 5:
                raise
            time.sleep(4 * (i + 1))


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def info(pages):
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [None])[0]
        if not ii:
            continue
        m = {k: clean(str(v.get("value", ""))) for k, v in ii.get("extmetadata", {}).items()}
        out.append({"title": p["title"], "w": ii["width"], "h": ii["height"], "mime": ii["mime"], "url": ii["url"], "thumb": ii.get("thumburl", ii["url"]), "page": ii["descriptionurl"],
                    "license": m.get("LicenseShortName", ""), "license_url": m.get("LicenseUrl", ""), "author": m.get("Artist", "") or m.get("Credit", ""), "date": m.get("DateTimeOriginal", ""),
                    "desc": m.get("ImageDescription", "")[:300], "restrictions": m.get("Restrictions", ""), "nonfree": m.get("NonFree", "")})
    return out


PROPS = dict(prop="imageinfo", iiprop="url|size|mime|extmetadata", iiurlwidth="3840")


def search(q, n=40):
    if q.startswith("Category:"):
        j = api(action="query", generator="categorymembers", gcmtitle=q, gcmtype="file", gcmlimit=str(n), **PROPS)
    else:
        j = api(action="query", generator="search", gsrsearch=q + " filetype:bitmap", gsrnamespace="6", gsrlimit=str(n), **PROPS)
    pg = j.get("query", {}).get("pages", [])
    return info(sorted(pg, key=lambda p: p.get("index", 0)))


def by_name(files):
    return info(api(action="query", titles="|".join("File:" + f for f in files), **PROPS).get("query", {}).get("pages", []))


def free(a):
    l = a["license"].lower().strip()
    if a["nonfree"] or re.search(r"\b(nc|nd|fair use|non-free)\b", l):
        return False
    return any(l == k or l.startswith(k) for k in OK)


def usable(a):
    return a["mime"] in ("image/jpeg", "image/png") and a["w"] >= 1000 and a["h"] >= 600 and a["w"] / a["h"] < 3.2 and free(a)


def fetch(a, folder):
    name = re.sub(r"[^A-Za-z0-9]+", "_", a["title"][5:].rsplit(".", 1)[0])[:70].strip("_") + ".jpg"
    dst = folder / name
    if not dst.exists():
        raw = folder / (name + ".raw")
        download(a["url"] if a["w"] <= 3840 else a["thumb"], raw)
        im = cv2.imread(str(raw), cv2.IMREAD_COLOR)
        raw.unlink()
        if im is None:
            raise RuntimeError("undecodable image")
        k = 2880 / im.shape[1]
        if k < 1:
            im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(dst), im, [cv2.IMWRITE_JPEG_QUALITY, 93])
        time.sleep(1.2)
    return name


def run(ep):
    d = ep_dir(ep)
    want = load(d / "visuals.json")
    assets = load(d / "assets.json", {})
    folder = ROOT / "assets/images" / ep
    folder.mkdir(parents=True, exist_ok=True)
    seen = {a["title"] for a in assets.values()}
    rejected = []
    for tag, w in want.items():
        have = sum(tag in a["tags"] and not a.get("rejected") for a in assets.values())
        cand = by_name(w["files"]) if w.get("files") else []
        named = len(cand)
        if have + named < w.get("max", 4):
            for q in w.get("queries", []):
                cand += search(q)
        for i, a in enumerate(cand):
            if have >= max(w.get("max", 4), named):
                break
            blob = a["title"] + " " + a["desc"]
            if i >= named and ((w.get("must") and not re.search(w["must"], blob, re.I)) or (w.get("not") and re.search(w["not"], blob, re.I))):
                continue
            if a["title"] in seen:
                for x in assets.values():
                    if x["title"] == a["title"] and tag not in x["tags"] and i < named:
                        x["tags"].append(tag)
                continue
            if not usable(a):
                if not free(a):
                    rejected.append((a["title"], a["license"] or "unknown licence"))
                continue
            try:
                name = fetch(a, folder)
            except Exception as e:
                log(ep, "visual_research", f"skip {a['title']}: {e}")
                continue
            seen.add(a["title"])
            assets[name] = {**{k: a[k] for k in ("title", "page", "url", "license", "license_url", "author", "date", "desc", "w", "h")}, "tags": [tag], "label": w.get("label", "")}
            have += 1
            save(d / "assets.json", assets)
        log(ep, "visual_research", f"{tag}: {have} images")
    save(d / "assets.json", assets)
    save(d / "assets_rejected.json", rejected)
    report(ep)


def terms(l):
    l = l.lower()
    if "sa" in l.split("-")[-1][:3] or "by-sa" in l:
        return "Credit the author, link the licence, note changes; adaptations under the same licence", "Yes"
    if "by" in l or "attribution" in l:
        return "Credit the author, link the licence, note changes", "Yes"
    return "No restriction known; credit given as courtesy", "No"


def report(ep):
    d = ep_dir(ep)
    A = load(d / "assets.json", {})
    used = {s.get("asset") for s in load(d / "shots.json", {"shots": []})["shots"]} | set(load(d / "thumb_assets.json", []))
    rows = [(n, a) for n, a in sorted(A.items()) if (not used or used == {None} or n in used) and not a.get("rejected")]
    o = [f"# Asset licence report: {ep}", "", f"{len(rows)} photographs used. Licence data read from the Wikimedia Commons API at download time; the Commons page is the record.",
         "", "Changes made to every photograph: resized, colour-graded, cropped and animated.", "",
         "| File | Source | Author | Licence | Terms | Attribution required |", "|---|---|---|---|---|---|"]
    for n, a in rows:
        t, y = terms(a["license"])
        lic = f"[{a['license']}]({a['license_url']})" if a["license_url"] else a["license"]
        o.append(f"| {n} | [Commons]({a['page']}) | {a['author'].replace('|','/')[:90]} | {lic} | {t} | {y} |")
    o += ["", "## Other assets", "", "| Asset | Origin | Licence |", "|---|---|---|",
          "| Music and sound effects | Synthesized by agents/video_editor/music.py | Original work, no third-party samples |",
          "| Infographics, schematics, silhouettes | Drawn by agents/video_editor/graphics.py | Original work |",
          "| Narration | Kokoro-82M text to speech, voice " + CFG["voice"]["voice"] + " | Model: Apache-2.0 |",
          "| Oswald, Inter | Google Fonts / rsms | SIL Open Font License 1.1 |",
          "| Map outlines | world-atlas / Natural Earth | ISC / public domain |", "",
          "## Rejected by the licence filter", ""]
    rej = load(d / "assets_rejected.json", [])
    o += [f"- {t}: {l}" for t, l in rej[:60]] or ["None."]
    (out_dir(ep) / "ASSET_LICENSE_REPORT.md").write_text("\n".join(o) + "\n")
