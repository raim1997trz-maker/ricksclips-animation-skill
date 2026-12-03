"""Tighten a narration the way the reference shorts are read: no pause longer than ~0.25 s and 200-215 words a minute.

    python tools/voice_tighten.py --audio voice.wav --words words.json --out voice_tight/ [--max-gap 0.25] [--wpm 210]

Measured on four reference shorts (competitor_analysis/reports/sound_design_guide.md): 201-227 words a minute,
longest pause 0.36-0.72 s, the first word at 0.00 s. Our narrations ran 162 wpm with 0.76 s pauses.

1. every silence between two words longer than --max-gap is cut down to --max-gap (the cut is taken from the middle
   of the silence with 15 ms fades, so no breath or word tail is clipped); leading silence goes to 0.02 s
2. the whole track is then sped up with ffmpeg atempo (pitch kept) so the word rate reaches --wpm, never faster than
   --max-speed (1.22 by default: past that the voice starts to sound hurried)
Word times are remapped exactly (no new transcription): voice.wav + words.json in --out, ready for
tools/voice_to_episode.py --audio .../voice.wav --words .../words.json.
"""
import argparse, json, os, subprocess, sys, tempfile, wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from voice_to_episode import load_words   # noqa: E402

SR = 44100


def read(path):
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), tmp], check=True)
    with wave.open(tmp, "rb") as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    os.remove(tmp)
    return a


def write(path, a):
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", required=True); ap.add_argument("--words", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--max-gap", type=float, default=0.25); ap.add_argument("--wpm", type=float, default=210)
    ap.add_argument("--max-speed", type=float, default=1.22)
    a = ap.parse_args()
    x = read(a.audio)
    words = load_words(a.words)                      # [(text, s, e)] or dicts -> normalise
    W = [dict(w=w[0], s=float(w[1]), e=float(w[2])) if not isinstance(w, dict) else dict(w=w.get("w") or w.get("text"), s=float(w.get("s", w.get("start"))), e=float(w.get("e", w.get("end")))) for w in words]
    # --- 1. cut long silences. segments of kept audio: [(src_a, src_b)], plus a time map src -> dst
    keep, cuts = [], []                              # cuts: (src_t where the cut starts, removed seconds)
    lead = max(0.0, W[0]["s"] - 0.02)
    if lead > 0:
        cuts.append((0.0, lead))
    for p, q in zip(W, W[1:]):
        gap = q["s"] - p["e"]
        if gap > a.max_gap:
            mid = (p["e"] + q["s"]) / 2
            rm = gap - a.max_gap
            cuts.append((mid - rm / 2, rm))
    pos, out = 0.0, []
    fade = int(0.015 * SR)
    for c0, rm in cuts:
        seg = x[int(pos * SR):int(c0 * SR)].copy()
        if len(seg) > 2 * fade:
            seg[-fade:] *= np.linspace(1, 0, fade);
            if out: seg[:fade] *= np.linspace(0, 1, fade)
        out.append(seg); pos = c0 + rm
    tail = x[int(pos * SR):].copy()
    if out and len(tail) > fade: tail[:fade] *= np.linspace(0, 1, fade)
    out.append(tail)
    y = np.concatenate(out)

    def remap(t):
        return t - sum(rm if c0 + rm <= t else max(0.0, t - c0) if c0 < t else 0.0 for c0, rm in cuts)

    for w in W:
        w["s"], w["e"] = remap(w["s"]), remap(w["e"])
    # --- 2. speed to the target word rate
    span = W[-1]["e"] - W[0]["s"]
    wpm0 = len(W) / span * 60
    speed = float(np.clip(a.wpm / wpm0, 1.0, a.max_speed))
    os.makedirs(a.out, exist_ok=True)
    tmp = tempfile.mktemp(suffix=".wav"); write(tmp, y)
    dst = os.path.join(a.out, "voice.wav")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "atempo=%.4f" % speed, "-ar", str(SR), "-ac", "1", dst], check=True)
    os.remove(tmp)
    for w in W:
        w["s"], w["e"] = round(w["s"] / speed, 3), round(w["e"] / speed, 3)
    json.dump(W, open(os.path.join(a.out, "words.json"), "w"), ensure_ascii=False, indent=0)
    gaps = [q["s"] - p["e"] for p, q in zip(W, W[1:])]
    print("voice_tighten: %d words, %.1f -> %.1f wpm (x%.3f), %d silences cut, longest pause now %.2f s, %.1f s -> %.1f s"
          % (len(W), wpm0, len(W) / (W[-1]["e"] - W[0]["s"]) * 60, speed, len(cuts), max(gaps), len(x) / SR, len(y) / SR / speed))


if __name__ == "__main__":
    main()
