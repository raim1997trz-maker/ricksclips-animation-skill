"""Shared paths, config, logging and the script format parser."""
import json, re, time, pathlib, urllib.request, shutil, os

ROOT = pathlib.Path(__file__).resolve().parent.parent
CFG = json.loads((ROOT / "config/config.json").read_text())
FONTS = ROOT / "assets/fonts"
MODELS = ROOT / "assets/models"


def ep_dir(ep):
    return ROOT / "projects" / ep


def out_dir(ep):
    d = ROOT / "final_videos" / ep
    d.mkdir(parents=True, exist_ok=True)
    return d


def log(ep, agent, msg):
    line = f"{time.strftime('%Y-%m-%d %H:%M:%S')} [{agent}] {msg}"
    print(line, flush=True)
    (ROOT / "logs").mkdir(exist_ok=True)
    with open(ROOT / "logs" / f"{ep}.log", "a") as f:
        f.write(line + "\n")


def load(path, default=None):
    path = pathlib.Path(path)
    return json.loads(path.read_text()) if path.exists() else default


def save(path, obj):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, indent=1, ensure_ascii=False))
    os.replace(tmp, path)


UA = "CarsThatNeverWereBot/1.1" + (f" ({os.environ['CTNW_CONTACT']})" if os.environ.get("CTNW_CONTACT") else "")   # Wikimedia's bot policy asks for the operator's contact (e-mail or site)


def download(url, dest, tries=4):
    dest = pathlib.Path(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            tmp = dest.with_suffix(dest.suffix + ".part")
            with urllib.request.urlopen(req, timeout=120) as r, open(tmp, "wb") as f:
                shutil.copyfileobj(r, f)
            os.replace(tmp, dest)
            return dest
        except Exception as e:
            err = e
            wait = min(60, 5 * 2 ** i)
            if getattr(e, "code", None) == 429:
                try:
                    wait = min(700, int(e.headers.get("Retry-After", 0)) + 2 + 2 * i)
                except ValueError:
                    pass
            if i < tries - 1:
                time.sleep(wait)
    raise RuntimeError(f"download failed {url}: {err}")


def hear(path, **kw):
    """Speech recognition with a local Whisper model. Audio is decoded by FFmpeg."""
    import subprocess, numpy as np
    from faster_whisper import WhisperModel, download_model
    m = MODELS / "whisper"
    if not (m / "model.bin").exists():
        os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
        download_model(CFG["models"]["whisper"], output_dir=str(m))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    w = WhisperModel(str(m), device="cpu", compute_type="int8", cpu_threads=4)
    return list(w.transcribe(np.frombuffer(raw, np.float32), language="en", beam_size=1, vad_filter=True, **kw)[0])


# ---------------------------------------------------------------- script format
# # Title / ## CHAPTER | mood / "~ key: value" directives / paragraph text.
SENT = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"'])")
ABBR = re.compile(r"\b(Mr|Mrs|Dr|St|No|vs|Inc|Co)\.$")


def split_sentences(text):
    out = []
    for s in SENT.split(text.strip()):
        if out and ABBR.search(out[-1]):
            out[-1] += " " + s
        else:
            out.append(s)
    return out


def parse_script(path):
    title, chapters, pend, n = "", [], {"photos": [], "gfx": [], "facts": []}, 0
    for raw in pathlib.Path(path).read_text().split("\n"):
        line = raw.strip()
        if not line:
            continue
        if line.startswith("## "):
            name, _, mood = line[3:].partition("|")
            chapters.append({"title": name.strip(), "mood": mood.strip() or "intro", "paras": []})
        elif line.startswith("# "):
            title = line[2:].strip()
        elif line.startswith("~"):
            key, _, val = line[1:].strip().partition(":")
            if key == "gfx":
                name, rng, params = [x.strip() for x in val.split("|", 2)]
                m = re.match(r"s=(\d+)(?:-(\d+))?$", rng)
                a = int(m.group(1)); b = int(m.group(2) or a)
                pend["gfx"].append({"name": name, "a": a, "b": b, "params": json.loads(params)})
            elif key in pend:
                pend[key] = [x.strip() for x in val.split(",") if x.strip()]
            else:
                raise ValueError(f"unknown directive {key!r}")
        else:
            n += 1
            sents = split_sentences(line)
            for g in pend["gfx"]:
                if g["b"] > len(sents):
                    raise ValueError(f"p{n:03d}: gfx {g['name']} s={g['a']}-{g['b']} but only {len(sents)} sentences")
            chapters[-1]["paras"].append({"id": f"p{n:03d}", "text": line, "sentences": sents, **pend})
            pend = {"photos": [], "gfx": [], "facts": []}
    return {"title": title, "chapters": chapters}


def plain_text(script):
    return "\n\n".join(p["text"] for c in script["chapters"] for p in c["paras"])
