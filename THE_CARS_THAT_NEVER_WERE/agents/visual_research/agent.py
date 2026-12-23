"""Visual research agent: finds, licence-checks and downloads images from Wikimedia Commons.
Input  projects/<EP>/visuals.json : {tag: {"label", "categories": [...], "pick": title regex, "not": title regex, "files": [...], "max": n,
"queries": [...], "must": regex}}. Categories are the reliable route; queries use the search API and only run for tags without categories.
Output projects/<EP>/assets.json and ASSET_LICENSE_REPORT.md. Anything without a clear free licence is dropped."""
import hashlib, html, re, subprocess, sys, time, urllib.parse, urllib.error, urllib.request, json
import cv2
from agents.visual_research import archive
from agents.common import CFG, ROOT, UA, download, ep_dir, load, log, out_dir, save

API = "https://commons.wikimedia.org/w/api.php?"
OK = [x.lower() for x in CFG["allowed_licenses"]]


def api(**kw):
    """One request at a time. Shared addresses are rate limited, so wait as long as the server says and ask again."""
    kw.update(format="json", formatversion="2")
    for i in range(80):
        try:
            r = urllib.request.Request(API + urllib.parse.urlencode(kw), headers={"User-Agent": UA})
            j = json.load(urllib.request.urlopen(r, timeout=60))
            code = j.get("error", {}).get("code", "")
            if not code:
                time.sleep(1)
                return j
            if not re.search("busy|lag|ratelimit|timeout|internal", code):
                raise ValueError(f"Commons API: {code}")
            wait = 6
        except ValueError:
            raise
        except Exception as e:
            ra = str(getattr(e, "headers", None) and e.headers.get("Retry-After", "") or "")
            wait = (int(ra) if ra.isdigit() else 5) + 1.5
        time.sleep(min(wait, 90))
    raise RuntimeError("Commons API did not answer after 80 polite attempts")


def clean(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?is)<(style|script)\b.*?</\1>", " ", s or "")))).strip()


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


# ---- the public category and file pages (robots.txt allows /wiki/): fewer limits than the API on shared addresses
def page(title):
    """HTML of a Commons page, kept on disk so nothing is requested twice. None if the page does not exist."""
    f = ROOT / "assets/images/.pages" / (hashlib.sha1(title.encode()).hexdigest()[:20] + ".html")
    if f.exists():
        return f.read_text() or None
    f.parent.mkdir(parents=True, exist_ok=True)
    u = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe=":/(),'!*@&=+$~")
    for i in range(40):
        try:
            h = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=60).read().decode("utf-8", "replace")
            f.write_text(h); time.sleep(1)
            return h
        except urllib.error.HTTPError as e:
            if e.code == 404:
                f.write_text(""); time.sleep(1)
                return None
            ra = e.headers.get("Retry-After", "")
            time.sleep(min(90, (int(ra) if ra.isdigit() else 5) + 1.5))
        except OSError:
            time.sleep(8)
    raise RuntimeError("Commons did not answer: " + title)


def category(name):
    """[{title, w, h}] of the first 200 files, plus subcategory names."""
    h = page("Category:" + name) or ""
    files = [{"title": html.unescape(a), "w": int(w.replace(",", "")), "h": int(k.replace(",", ""))}
             for a, w, k in re.findall(r'galleryfilename[^>]*title="(File:[^"]+)"[^>]*>.*?</a>\s*(?:<br ?/?>)?\s*([\d,]+) × ([\d,]+)', h, re.S)]
    return files, [urllib.parse.unquote(x).replace("_", " ") for x in dict.fromkeys(re.findall(r'CategoryTreeItem.*?href="/wiki/Category:([^"]+)"', h, re.S))]


def file_info(title):
    """Everything the licence report needs, read from the file page. Licence stays empty unless the page states one we can name."""
    h = page(title)
    if not h:
        return None
    m = re.search(r'fullImageLink.*?<a href="(https://upload[^"?]+)', h, re.S)
    d = re.search(r"\(([\d,]+) × ([\d,]+) pixels.*?mime-type\">([^<]+)", h, re.S)
    if not m or not d:
        return None
    cell = lambda k: clean((re.search(rf'id="fileinfotpl(?:_|&#95;){k}".*?</td>\s*<td[^>]*>(.*?)</td>', h, re.S) or [0, ""])[1])
    k = h.find("licensetpl")
    lic, lurl = "", ""
    if k > 0 and not re.search("nominated for deletion|missing permission|non-free|fair use", h, re.I):
        e = h.find('id="filehistory"', k)                 # below this the page footer mentions CC0 for the page's own data
        L = h[k - 200:e if e > 0 else k + 20000]
        cc = re.findall(r"https?://creativecommons\.org/(licenses/(by(?:-sa)?)/([\d.]+)|publicdomain/(zero|mark)/1\.0)", L)
        if cc and not re.search(r"creativecommons\.org/licenses/by-n", L):
            a = sorted(cc, key=lambda x: (x[1] == "by-sa", x[2]))[0]
            lic = f"CC {a[1].upper()} {a[2]}" if a[1] else "CC0" if a[3] == "zero" else "Public domain"
            lurl = "https://creativecommons.org/" + a[0].rstrip("/") + "/"
        elif re.search(r"public domain", clean(L[:6000]), re.I):
            lic = "Public domain"
    return {"title": title, "w": int(d[1].replace(",", "")), "h": int(d[2].replace(",", "")), "mime": d[3], "url": m[1], "thumb": m[1],
            "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"), safe=":(),"), "license": lic, "license_url": lurl,
            "author": re.sub(r"\s*(\(\s*(talk|fl\.|\d{4}).*|QS:P.*)", "", cell("aut"))[:120] or "Unknown author", "date": cell("date")[:60], "desc": cell("desc")[:300], "restrictions": "", "nonfree": ""}


def by_name(files):
    return info(api(action="query", titles="|".join("File:" + f for f in files), **PROPS).get("query", {}).get("pages", []))


def free(a):
    l = a["license"].lower().strip()
    if a["nonfree"] or re.search(r"\b(nc|nd|fair use|non-free)\b", l):
        return False
    return any(l == k or l.startswith(k) for k in OK)


def usable(a):
    return a["mime"] in ("image/jpeg", "image/png") and a["w"] >= 1000 and a["h"] >= 600 and a["w"] / a["h"] < 3.2 and free(a)


def thumb(a):
    """Wikimedia asks automated clients to use its standard thumbnail sizes instead of originals (https://w.wiki/GHai)."""
    w = next((x for x in (1920, 1280, 960) if x < a["w"]), None)
    m = re.match(r"(https://upload\.wikimedia\.org/wikipedia/commons)/(\w/\w\w)/(.+)$", a["url"])
    if not w or not m:
        return a["url"]
    n = m[3] if len(urllib.parse.unquote(m[3]).encode()) <= 160 else "thumbnail." + m[3].rsplit(".", 1)[-1]
    return f"{m[1]}/thumb/{m[2]}/{m[3]}/{w}px-{n}"


def fetch(a, folder):
    name = re.sub(r"[^A-Za-z0-9]+", "_", a["title"][5:].rsplit(".", 1)[0])[:70].strip("_") + ".jpg"
    dst = folder / name
    if not dst.exists():
        raw = folder / (name + ".raw")
        download(thumb(a), raw, tries=12)
        im = cv2.imread(str(raw), cv2.IMREAD_COLOR)
        raw.unlink()
        if im is None:
            raise RuntimeError("undecodable image")
        k = 2880 / im.shape[1]
        if k < 1:
            im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(dst), im, [cv2.IMWRITE_JPEG_QUALITY, 93])
        time.sleep(2.5)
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
        cand = [x for x in (file_info("File:" + f) for f in w.get("files", [])) if x]
        named = len(cand)
        for c in w.get("categories", []) if have + named < w.get("max", 4) else []:                  # category members, spread evenly so one photo session does not fill the tag
            fs = [f for f in category(c)[0] if f["title"].lower().endswith((".jpg", ".jpeg", ".png")) and f["w"] >= 1000 and f["h"] >= 600
                  and re.search(w.get("pick", ""), f["title"], re.I) and not (w.get("not") and re.search(w["not"], f["title"], re.I))]
            m = min(len(fs), max(3, 2 * w.get("max", 4) // len(w["categories"])))
            cand += [{"title": fs[k * len(fs) // m]["title"], "lazy": 1} for k in range(m)]
        if have + named < w.get("max", 4) and not w.get("categories"):
            fits = lambda a: usable(a) and re.search(w.get("must", ""), a["title"] + " " + a["desc"], re.I)
            for q in w.get("queries", []):
                if len({a["title"] for a in cand if fits(a)}) >= 2 * w.get("max", 4):
                    break
                cand += search(q)
        for i, a in enumerate(cand):
            if have >= max(w.get("max", 4), named):
                break
            if a["title"] in seen and i >= named:
                continue
            if a.get("lazy"):
                a = file_info(a["title"])
                if not a:
                    continue
            blob = a["title"] + " " + a["desc"]
            if i >= named and not w.get("categories") and ((w.get("must") and not re.search(w["must"], blob, re.I)) or (w.get("not") and re.search(w["not"], blob, re.I))):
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
    if rejected or not (d / "assets_rejected.json").exists():
        save(d / "assets_rejected.json", rejected)
    archive.run(ep)
    if (d / "curate.py").exists():                        # the editor's decisions survive every new download
        subprocess.run([sys.executable, str(d / "curate.py")], check=True)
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
    o = [f"# Asset licence report: {ep}", "", f"{len(rows)} photographs and film clips used. Licence data read from Wikimedia Commons or archive.org at download time; the linked page is the record.",
         "", "Changes made to every photograph: resized, colour-graded, cropped and animated. Archive slides: slide mount trimmed, colour fade reduced.", "",
         "| File | Source | Author | Licence | Terms | Attribution required |", "|---|---|---|---|---|---|"]
    for n, a in rows:
        t, y = terms(a["license"])
        lic = f"[{a['license']}]({a['license_url']})" if a["license_url"] else a["license"]
        o.append(f"| {n} | [{'archive.org' if 'archive.org' in a['page'] else 'Commons'}]({a['page']}) | {a['author'].replace('|','/')[:90]} | {lic} | {t} | {y} |")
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
