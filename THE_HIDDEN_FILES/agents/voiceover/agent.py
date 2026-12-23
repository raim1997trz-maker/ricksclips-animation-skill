"""Narration: Kokoro-82M (Apache-2.0) on the local CPU, one cached file per sentence; original sound bites are placed between."""
import hashlib, re, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np, soundfile as sf
from agents.common import *

V = CFG["voice"]; SR = 24000
SAY = [(r"\bWS-117L\b", "W S one seventeen L"), (r"\bU-2(['’]s)?\b", r"U two\1"), (r"\bC-119\b", "C one nineteen"), (r"\bItek\b", "Eye-teck"), (r"\bMys Shmidta\b", "Miss Shmeetah"),
       (r"\bSpitsbergen\b", "Spits-bergen"), (r"\bPenkovsky\b", "Pen-kofsky"), (r"\bKhrushchev\b", "Kroos-chef"), (r"\bSverdlovsk\b", "Sverd-lofsk"), (r"\bMaracaibo\b", "Mara-kybo"),
       (r"\bAgena\b", "Uh-jeena"), (r"\bBissell\b", "Bissle"), (r"\bLundahl\b", "Lun-doll"), (r"\bA Decade of Glory\b", "A Decade of Glory")]
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def year(m):
    a, b, s = int(m[1]), int(m[2]), m[3]
    two = lambda n: ONES[n] if n < 20 else TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")
    w = "two thousand" + (" " + ONES[b] if b else "") if a == 20 and b < 10 else two(a) + " " + ("hundred" if b == 0 else ("oh " if b < 10 else "") + two(b))
    return (re.sub("y$", "ies", w) if w.endswith("y") else w + "s") if s else w


def say(t):
    t = re.sub(r"(?<![$,.\d])\b(19|20)(\d\d)(s?)\b(?![,.]\d|%)", year, t)
    for a, b in SAY: t = re.sub(a, b, t)
    return t


class Kokoro:
    def __init__(self, threads=2):
        import onnxruntime as ort
        from kokoro_onnx.tokenizer import Tokenizer
        m, v = MODELS / "kokoro-v1.0.onnx", MODELS / f"{V['voice']}.bin"
        if not m.exists(): download(CFG["models"]["kokoro"], m)
        if not v.exists(): download(CFG["models"]["voices"] + v.name, v)
        self.style = np.fromfile(v, np.float32).reshape(-1, 1, 256)
        so = ort.SessionOptions(); so.intra_op_num_threads = threads
        self.s = ort.InferenceSession(str(m), so, providers=["CPUExecutionProvider"]); self.tok = Tokenizer()

    def __call__(self, text):
        ids = self.tok.tokenize(self.tok.phonemize(text, V["lang"]))[:508]
        return np.asarray(self.s.run(None, {"input_ids": np.array([[0, *ids, 0]], np.int64), "style": self.style[len(ids)], "speed": np.array([V["speed"]], np.float32)})[0], np.float32).reshape(-1)


def trim(x, thr=.006):
    n = SR // 100; e = np.array([np.abs(x[i:i + n]).max() for i in range(0, len(x), n)]); k = np.where(e > thr)[0]
    if not len(k): raise RuntimeError("TTS returned silence")
    y = x[max(0, (k[0] - 3) * n):min(len(x), (k[-1] + 7) * n)].copy(); f = min(240, len(y) // 4)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); return y


def wav_of(cache, s): return cache / (hashlib.sha1(f"{V['voice']}|{V['speed']}|{say(s)}".encode()).hexdigest()[:16] + ".wav")


def speak(ep, sents):
    cache = ROOT / "cache/voice"; cache.mkdir(parents=True, exist_ok=True)
    todo = [s for s in dict.fromkeys(sents) if not wav_of(cache, s).exists()]
    if not todo: return cache
    def part(k):
        t = Kokoro()
        for s in todo[k::2]: sf.write(wav_of(cache, s), trim(t(say(s))), SR)
    with ThreadPoolExecutor(2) as p: list(p.map(part, range(2)))
    log(ep, "voiceover", f"spoke {len(todo)} new sentences"); return cache


def bite(b):
    """Original sound: cleaned (rumble, hiss), levelled; never pitched or re-ordered."""
    f = ROOT / "footage/source" / FILMS[b["film"]]["file"]; d = b["b"] - b["a"]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(b["a"]), "-t", str(d), "-i", str(f), "-vn", "-ac", "1", "-ar", "48000", "-af",
                          "highpass=f=110,lowpass=f=7000,afftdn=nr=12:nf=-32,acompressor=threshold=-22dB:ratio=3:attack=8:release=200", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy(); n = 2400
    x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    a = np.abs(x) > .02; return x * (.115 / (np.sqrt(np.mean(x[a] ** 2)) + 1e-9))


def run(ep):
    sc = parse_script(ep_dir(ep) / "script.md")
    cache = speak(ep, [s for c in sc["chapters"] for p in c["paras"] for g in p.get("segs", []) for s in g["sentences"]])
    t, items, cards, bites, audio = V["lead_in"], [], [], [], []
    for ci, ch in enumerate(sc["chapters"]):
        if ci == 1: cards.append({"kind": "title", "start": t + .2, "end": t + .2 + V["title_card"]}); t += .2 + V["title_card"]
        if ci: cards.append({"kind": "chapter", "n": ci, "title": ch["title"], "start": t, "end": t + V["chapter_card"]}); t += V["chapter_card"] + .1
        for p in ch["paras"]:
            if "bite" in p:
                d = p["bite"]["b"] - p["bite"]["a"]; bites.append({**p["bite"], "pid": p["id"], "ch": ci, "start": round(t, 3), "end": round(t + d, 3)}); t += d + .55; continue
            for gi, g in enumerate(p["segs"]):
                for s in g["sentences"]:
                    x, _ = sf.read(wav_of(cache, s), dtype="float32"); d = len(x) / SR
                    items.append({"pid": p["id"], "seg": gi, "ch": ci, "start": round(t, 3), "end": round(t + d, 3), "text": s}); audio.append((t, x)); t += d + V["gap_sentence"]
            t += V["gap_paragraph"] - V["gap_sentence"]
        t += V["gap_chapter"]
    total = t + V["credits"]; buf = np.zeros(int(total * SR) + SR, np.float32)
    for s, x in audio: buf[int(s * SR):int(s * SR) + len(x)] += x
    raw = ROOT / "cache/voice_raw.wav"; sf.write(raw, buf[:int(total * SR)], SR)
    af = ("highpass=f=65,equalizer=f=140:t=q:w=1:g=2.5,equalizer=f=380:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1.2:g=1.8,deesser=i=0.25,acompressor=threshold=-20dB:ratio=2.8:attack=12:release=180:makeup=2,"
          f"loudnorm=I={CFG['audio']['voice_lufs']}:TP=-2:LRA=9")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", af, "-ar", "48000", "-ac", "1", str(out_dir(ep) / "voiceover.wav")], check=True)
    b = np.zeros(int(total * 48000), np.float32)
    for q in bites:
        x = bite(q); i = int(q["start"] * 48000); b[i:i + len(x)] = x[:len(b) - i]
    sf.write(ep_dir(ep) / "bites.wav", b, 48000)
    save(ep_dir(ep) / "timing.json", {"total": round(total, 3), "voice_end": round(t, 3), "sentences": items, "cards": cards, "bites": bites})
    log(ep, "voiceover", f"narration to {t/60:.1f} min, film {total/60:.1f} min, {len(bites)} original sound bites")
    write_srt(ep, items, bites)


def ts(x): ms = int(round(x * 1000)); return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"


def cues(items, width=42):
    out = []
    for it in items:
        lines = [""]
        for w in it["text"].split():
            if lines[-1] and len(lines[-1]) + 1 + len(w) > width: lines.append(w)
            else: lines[-1] = (lines[-1] + " " + w).strip()
        if len(lines) > 1 and len(lines[-1]) < 12:
            a = (lines[-2] + " " + lines[-1]).split(); L = len(" ".join(a)); x = ""
            while a and len(x) + len(a[0]) < L / 2 + 2: x = (x + " " + a.pop(0)).strip()
            lines[-2:] = [x, " ".join(a)] if x else [" ".join(a)]
        gr = [lines[i:i + 2] for i in range(0, len(lines), 2)]; n = sum(len(" ".join(g)) for g in gr); t = it["start"]
        for g in gr: d = (it["end"] - it["start"]) * len(" ".join(g)) / n; out.append({"start": t, "end": t + d, "lines": g}); t += d
    for a, b in zip(out, out[1:]): a["end"] = min(b["start"] - .02, a["end"] + .25)
    return out


def write_srt(ep, items, bites):
    cs = cues(sorted(items + [{**b, "text": f"[{b['name'].title()}] {b['text']}"} for b in bites], key=lambda x: x["start"]))
    s = "\n".join(f"{i}\n{ts(c['start'])} --> {ts(c['end'])}\n" + "\n".join(c["lines"]) + "\n" for i, c in enumerate(cs, 1))
    for f in (out_dir(ep) / "subtitles.srt", ROOT / "subtitles" / f"{ep}.srt"): f.write_text(s)
