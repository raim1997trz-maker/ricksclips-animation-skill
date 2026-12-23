"""Voiceover agent: free local neural TTS (Kokoro-82M, Apache-2.0) sentence by sentence, then assembly.
Every sentence is cached by content hash, so a re-run only speaks what changed."""
import hashlib, re, subprocess
import numpy as np, soundfile as sf
from agents.common import CFG, MODELS, ROOT, download, ep_dir, log, out_dir, parse_script, save

V = CFG["voice"]
SAY = [(r"\bArkus-Duntov\b", "Arkus Duntov"), (r"\bMcLellan\b", "McClellan"), (r"\bWankel\b", "Vahnkel"),
       (r"\bXP-882\b", "X P eight eighty-two"), (r"\bXP-895\b", "X P eight ninety-five"), (r"\bXP-819\b", "X P eight nineteen"), (r"\bAMX/3\b", "A M X three"),
       (r"\bCERV\b", "Surv"), (r"\bZERV\b", "Zurv"), (r"\bGT40\b", "G T forty"), (r"\bV8(s?)\b", r"V eight\1"), (r"\bSS\b", "S S"),
       (r"\bDe Tomaso\b", "Deh Tomahzo"), (r"\bHufstader\b", "Huffstadder"), (r"\bZetye\b", "Zettee"), (r"\bJuechter\b", "Yeckter"),
       (r"\bAerovette\b", "Aero-vette"), (r"\bPininfarina\b", "Pinninfahreena"), (r"\bLudvigsen\b", "Ludvigson"), (r"\bMotorTrend\b", "Motor Trend")]


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def year(m):
    """1973 -> nineteen seventy-three, 1980s -> nineteen eighties, 2008 -> two thousand eight, 2020 -> twenty twenty."""
    a, b, s = int(m[1]), int(m[2]), m[3]
    two = lambda n: ONES[n] if n < 20 else TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")
    if a == 20 and b < 10:
        w = "two thousand" + (" " + ONES[b] if b else "")
    else:
        w = two(a) + " " + ("hundred" if b == 0 else ("oh " if b < 10 else "") + two(b))
    return (re.sub("y$", "ies", w) if w.endswith("y") else w + "s") if s else w


def say(text):
    text = re.sub(r"(?<![$,.\d])\b(19|20)(\d\d)(s?)\b(?![,.]\d|%)", year, text)
    for a, b in SAY:
        text = re.sub(a, b, text)
    return text


class Kokoro:
    def __init__(self):
        import onnxruntime as ort
        from kokoro_onnx.tokenizer import Tokenizer
        m = MODELS / CFG["models"]["kokoro_onnx"]["file"]
        if not m.exists():
            download(CFG["models"]["kokoro_onnx"]["urls"][0], m)
        parts = []
        for name in V["voice"].split("+"):          # "am_michael+am_fenrir" blends voices
            v = MODELS / f"{name}.bin"
            if not v.exists():
                download(CFG["models"]["kokoro_voices_repo"] + f"{name}.bin", v)
            parts.append(np.fromfile(v, np.float32).reshape(-1, 1, 256))
        self.style = np.mean(parts, axis=0)
        so = ort.SessionOptions()
        so.intra_op_num_threads = 4
        self.s = ort.InferenceSession(str(m), so, providers=["CPUExecutionProvider"])
        self.tok = Tokenizer()

    def __call__(self, text, speed):
        ph = self.tok.phonemize(text, V["lang"])
        ids = self.tok.tokenize(ph)[:508]
        out = self.s.run(None, {"input_ids": np.array([[0, *ids, 0]], np.int64), "style": self.style[len(ids)], "speed": np.array([speed], np.float32)})[0]
        return np.asarray(out, np.float32).reshape(-1)


def trim(x, sr=24000, thr=0.006):
    n = sr // 100
    e = np.array([np.abs(x[i:i + n]).max() for i in range(0, len(x), n)])
    k = np.where(e > thr)[0]
    if not len(k):
        raise RuntimeError("TTS returned silence")
    a, b = max(0, (k[0] - 3) * n), min(len(x), (k[-1] + 7) * n)
    y = x[a:b].copy()
    f = min(240, len(y) // 4)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y


def run(ep):
    script = parse_script(ep_dir(ep) / "script.md")
    cache = ROOT / "voiceovers" / ep
    cache.mkdir(parents=True, exist_ok=True)
    tts, sr = None, 24000
    t = V["lead_in"]
    items, cards, audio = [], [], []
    for ci, ch in enumerate(script["chapters"]):
        if ci == 1:
            cards.append({"kind": "title", "start": t + .2, "end": t + .2 + V["title_card"]}); t += .2 + V["title_card"]
        if ci >= 1:
            cards.append({"kind": "chapter", "n": ci, "title": ch["title"], "start": t, "end": t + V["chapter_card"]}); t += V["chapter_card"] + .1
        ch_start = t
        for p in ch["paras"]:
            for si, s in enumerate(p["sentences"]):
                spoken = say(s)
                h = hashlib.sha1(f"{V['voice']}|{V['speed']}|{spoken}".encode()).hexdigest()[:16]
                wav = cache / f"{h}.wav"
                if not wav.exists():
                    tts = tts or Kokoro()
                    sf.write(wav, trim(tts(spoken, V["speed"])), sr)
                    log(ep, "voiceover", f"{p['id']}.{si+1} {spoken[:60]}")
                x, _ = sf.read(wav, dtype="float32")
                d = len(x) / sr
                items.append({"pid": p["id"], "i": si + 1, "ch": ci, "start": round(t, 4), "end": round(t + d, 4), "text": s})
                audio.append((t, x))
                t += d + V["gap_sentence"]
            t += V["gap_paragraph"] - V["gap_sentence"]
        t += V["gap_chapter"]
    end_voice = t
    total = end_voice + V["credits"]
    buf = np.zeros(int(total * sr) + sr, np.float32)
    for s, x in audio:
        i = int(s * sr); buf[i:i + len(x)] += x
    buf = buf[:int(total * sr)]
    raw = cache / "_raw.wav"
    sf.write(raw, buf, sr)
    dst = out_dir(ep) / "voiceover.wav"
    # broadcast-style chain: rumble filter, body, presence, de-ess, gentle compression, loudness
    af = ("highpass=f=70,equalizer=f=160:t=q:w=1:g=2,equalizer=f=350:t=q:w=1.2:g=-1.5,equalizer=f=3400:t=q:w=1.2:g=1.8,"
          "deesser=i=0.25,acompressor=threshold=-20dB:ratio=2.6:attack=12:release=180:makeup=2,"
          f"loudnorm=I={CFG['audio']['voice_lufs']}:TP=-2:LRA=9")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-af", af, "-ar", str(CFG["audio"]["rate"]), "-ac", "1", str(dst)], check=True)
    save(ep_dir(ep) / "timing.json", {"total": round(total, 3), "voice_end": round(end_voice, 3), "sentences": items, "cards": cards})
    log(ep, "voiceover", f"voiceover {end_voice/60:.1f} min, film {total/60:.1f} min")
    write_srt(ep, items)


def ts(x):
    ms = int(round(x * 1000))
    return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"


def cues(items, width=46):
    """Split sentences into two-line cues, timed by character share."""
    out = []
    for it in items:
        words, lines = it["text"].split(), [""]
        for w in words:
            if lines[-1] and len(lines[-1]) + 1 + len(w) > width:
                lines.append(w)
            else:
                lines[-1] = (lines[-1] + " " + w).strip()
        if len(lines) > 1 and len(lines[-1]) < 12:       # rebalance orphans
            a = (lines[-2] + " " + lines[-1]).split(); L = len(" ".join(a)); x = ""
            while a and len(x) + len(a[0]) < L / 2 + 2:
                x = (x + " " + a.pop(0)).strip()
            lines[-2:] = [x, " ".join(a)]
        groups = [lines[i:i + 2] for i in range(0, len(lines), 2)]
        n = sum(len(" ".join(g)) for g in groups)
        t = it["start"]
        for g in groups:
            d = (it["end"] - it["start"]) * len(" ".join(g)) / n
            out.append({"start": t, "end": t + d, "lines": g}); t += d
    for a, b in zip(out, out[1:]):
        a["end"] = min(b["start"] - .02, a["end"] + .25) if b["start"] - a["end"] < .5 else a["end"] + .25
    return out


def write_srt(ep, items):
    cs = cues(items)
    s = "\n".join(f"{i}\n{ts(c['start'])} --> {ts(c['end'])}\n" + "\n".join(c["lines"]) + "\n" for i, c in enumerate(cs, 1))
    (out_dir(ep) / "subtitles.srt").write_text(s)
    (ROOT / "subtitles" / f"{ep}.srt").write_text(s)
