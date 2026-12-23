"""Paths, config, logging, speech recognition and the script format.

Script format:
  # Title
  ## CHAPTER NAME | mood | alias@m:ss          (footage behind the chapter card)
  [shot shot ...] Sentence. Sentence. #status   shots share the time of the text up to the next bracket
      alias@m:ss    film moment      suffixes:  ~ illustrative (not the exact event)   ! photograph or document shown in a film
                                                = show the whole 4:3 frame             *1.5 more time   ^0.3 vertical focus
      gfx:name{json}                 animated graphic
      #confirmed #cover #witness #unverified #unknown     on-screen evidence label
  > alias@m:ss.s-m:ss.s | NAME | role | words   original sound"""
import json, os, pathlib, re, subprocess, time, urllib.request, shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "config/config.json").read_text())
FONTS, MODELS = ROOT / "assets/fonts", ROOT / "assets/models"
FILMS = json.loads((ROOT / "footage/films.json").read_text())
W, H, FPS = CFG["video"]["width"], CFG["video"]["height"], CFG["video"]["fps"]


def ep_dir(ep): return ROOT / "projects" / ep


def out_dir(ep):
    d = ROOT / ep; d.mkdir(exist_ok=True); return d


def log(ep, agent, msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S')} [{agent}] {msg}"; print(line, flush=True)
    (ROOT / "logs").mkdir(exist_ok=True)
    with open(ROOT / "logs" / f"{ep}.log", "a") as f: f.write(line + "\n")


def load(p, default=None):
    p = pathlib.Path(p); return json.loads(p.read_text()) if p.exists() else default


def save(p, obj):
    p = pathlib.Path(p); p.parent.mkdir(parents=True, exist_ok=True)
    t = p.with_suffix(p.suffix + ".tmp"); t.write_text(json.dumps(obj, indent=1, ensure_ascii=False)); os.replace(t, p)


def download(url, dest):
    dest = pathlib.Path(dest); t = dest.with_suffix(".part")
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "HiddenFilesBot/1.0"}), timeout=120) as r, open(t, "wb") as f: shutil.copyfileobj(r, f)
    os.replace(t, dest); return dest


def hear(path, ss=0, d=None, threads=4, **kw):
    import numpy as np
    from faster_whisper import WhisperModel, download_model
    m = MODELS / "whisper"
    if not (m / "model.bin").exists(): download_model(CFG["models"]["whisper"], output_dir=str(m))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(d)] if d else []) + ["-i", str(path), "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return list(WhisperModel(str(m), device="cpu", compute_type="int8", cpu_threads=threads).transcribe(np.frombuffer(raw, np.float32), language="en", beam_size=1, vad_filter=True, **kw)[0])


SENT = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"'])")
ABBR = re.compile(r"\b(Mr|Mrs|Dr|St|No|vs|Inc|Co|Gen)\.$")


def split_sentences(text):
    out = []
    for s in SENT.split(text.strip()):
        if out and ABBR.search(out[-1]): out[-1] += " " + s
        elif s.strip(): out.append(s.strip())
    return out


def sec(s):
    m, x = s.split(":"); return int(m) * 60 + float(x)


SHOT = re.compile(r"(\w+)@(\d+:\d+(?:\.\d+)?)([~!=]*)(?:\^([\d.]+))?(?:\*([\d.]+))?$")


def shot(tok):
    m = SHOT.match(tok)
    if not m or m[1] not in FILMS: raise ValueError(f"bad shot {tok!r}")
    return {"film": m[1], "t": sec(m[2]), "illus": "~" in m[3], "photo": "!" in m[3], "fit": "=" in m[3], "fy": float(m[4]) if m[4] else None, "w": float(m[5] or 1)}


def bracket(line, i):
    """parse '[...]' starting at i, aware of JSON inside"""
    shots, j, tok = [], i + 1, ""
    while True:
        ch = line[j]
        if ch == "{":
            obj, n = json.JSONDecoder().raw_decode(line[j:]); shots.append({"gfx": tok[4:], "params": obj, "w": 1}); tok = ""; j += n; continue
        if ch in " ]":
            if tok: shots.append(shot(tok)); tok = ""
            if ch == "]": return shots, j + 1
        else: tok += ch
        j += 1


def parse_script(path):
    title, ch, n = "", [], 0
    for line in pathlib.Path(path).read_text().split("\n"):
        line = line.strip()
        if not line: continue
        if line.startswith("## "):
            a = [x.strip() for x in line[3:].split("|")] + [""] * 2
            ch.append({"title": a[0], "mood": a[1], "card": shot(a[2]) if a[2] else None, "paras": []}); continue
        if line.startswith("# "): title = line[2:]; continue
        n += 1; pid = f"p{n:03d}"
        if line.startswith(">"):
            a = [x.strip() for x in line[1:].split("|")]; f, r = a[0].split("@"); x, y = r.split("-")
            ch[-1]["paras"].append({"id": pid, "bite": {"film": f, "a": sec(x), "b": sec(y), "name": a[1], "role": a[2], "text": a[3]}}); continue
        segs, i = [], 0
        while i < len(line):
            if line[i] != "[": raise ValueError(f"{pid}: text without shots: {line[i:i+40]!r}")
            sh, i = bracket(line, i); k = line.find("[", i); k = len(line) if k < 0 else k
            t = line[i:k]; st = re.findall(r"#(\w+)", t); t = re.sub(r"#\w+", "", t)
            segs.append({"shots": sh, "sentences": split_sentences(t), "status": st[0] if st else None}); i = k
        ch[-1]["paras"].append({"id": pid, "segs": segs})
    return {"title": title, "chapters": ch}


def plain(script, bites=False):
    o = []
    for c in script["chapters"]:
        for p in c["paras"]:
            if "bite" in p:
                if bites: o.append(p["bite"]["text"])
            else: o.append(" ".join(s for g in p["segs"] for s in g["sentences"]))
    return "\n\n".join(o)
