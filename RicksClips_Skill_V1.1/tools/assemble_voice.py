"""Narrator voice-over + short character lines -> one voice track and one words.json (Rick's way of telling).

Rick's films are told by a narrator off screen; a character only says one or two words of their own
("Completely insane."). In the script, those words are in double quotes and belong to the line's character:

    [hero scientist @room ~surprise]: One morning, a man opened his newspaper and read that he had died. "Dead?"
    [friend merchant @shop ~laugh]: His friend can't stop laughing. "Congratulations!"

    python tools/assemble_voice.py --script story.txt --narrator narrator.mp3 --narrator-words words.json \
        --quote quotes/dead.mp3 --quote quotes/congrats.mp3 ... --out voice_dir/

--narrator is the narration only (every line without its quotes, in order), --narrator-words its word times
(ElevenLabs TTS words, a scribe transcript or words.json). The --quote clips come in the order the quotes appear
in the script. Each quote is placed in the pause after the narration before it (a short breath either side);
everything after it moves later. Writes voice.wav and words.json (narration and quote words, in script order),
ready for tools/voice_to_episode.py --audio voice.wav --words words.json --script story.txt.
"""
import argparse, json, os, re, subprocess, sys, tempfile, wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from autofilm import words_of          # noqa: E402
from voice_to_episode import load_words, read_script   # noqa: E402

SR = 44100
QUOTE_RE = re.compile(r'"([^"]+)"|“([^”]+)”')


def read_audio(path):
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), tmp], check=True)
    with wave.open(tmp, "rb") as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    os.remove(tmp)
    return a


def trim(a, thr=0.02, pad=0.03):
    """cut the silence before and after a short clip"""
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx):
        return a
    i0, i1 = max(0, idx[0] - int(pad * SR)), min(len(a), idx[-1] + int(pad * SR))
    return a[i0:i1]


def segments(text):
    """'narration "quote" narration' -> [("n", text), ("q", text), ...]"""
    out, pos = [], 0
    for m in QUOTE_RE.finditer(text):
        if text[pos:m.start()].strip():
            out.append(("n", text[pos:m.start()]))
        out.append(("q", m.group(1) or m.group(2)))
        pos = m.end()
    if text[pos:].strip():
        out.append(("n", text[pos:]))
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--script", required=True)
    ap.add_argument("--narrator", required=True)
    ap.add_argument("--narrator-words", required=True)
    ap.add_argument("--quote", action="append", default=[], help="one clip per quote, in script order")
    ap.add_argument("--gap", type=float, default=0.18, help="seconds of breath before and after a quote")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    lines = read_script(a.script)
    nwords = load_words(a.narrator_words)
    narr = read_audio(a.narrator)
    quotes = [trim(read_audio(q)) for q in a.quote]
    segs = [s for _, text in lines for s in segments(text)]
    n_q = sum(1 for k, _ in segs if k == "q")
    if n_q != len(quotes):
        sys.exit("the script has %d quotes but %d --quote clips were given" % (n_q, len(quotes)))
    need = sum(len(words_of(t)) for k, t in segs if k == "n")
    if need != len(nwords):
        print("WARNING: narration has %d words in the script, %d in the timings; matched in order" % (need, len(nwords)))

    out, words = [], []
    wi, cur, shift, qi = 0, 0, 0.0, 0        # wi: next narrator word, cur: narrator sample already copied, shift: s added
    for kind, text in segs:
        if kind == "n":
            for w in words_of(text):
                if wi < len(nwords):
                    nw = nwords[wi]; wi += 1
                    words.append({"w": w, "s": round(nw["s"] + shift, 3), "e": round(nw["e"] + shift, 3)})
            continue
        # a quote: cut the narration in the pause after the last word spoken so far
        last_e = nwords[wi - 1]["e"] if wi else 0.0
        next_s = nwords[wi]["s"] if wi < len(nwords) else len(narr) / SR
        cut = int(round(((last_e + next_s) / 2 if next_s > last_e else last_e) * SR))
        out.append(narr[cur:cut]); cur = cut
        clip = quotes[qi]; qi += 1
        g = np.zeros(int(a.gap * SR), dtype=np.float32)
        t0 = cut / SR + shift + a.gap
        qw = words_of(text); d = len(clip) / SR
        for k, w in enumerate(qw):
            words.append({"w": w, "s": round(t0 + d * k / len(qw), 3), "e": round(t0 + d * (k + 1) / len(qw), 3), "quote": True})
        out += [g, clip, g]
        shift += 2 * a.gap + d
    out.append(narr[cur:])
    full = np.concatenate(out)
    os.makedirs(a.out, exist_ok=True)
    with wave.open(os.path.join(a.out, "voice.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(full, -1, 1) * 32767).astype(np.int16).tobytes())
    json.dump(words, open(os.path.join(a.out, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("voice: %.1f s, %d words (%d in quotes) -> %s" % (len(full) / SR, len(words), sum(1 for w in words if w.get("quote")), a.out))


if __name__ == "__main__":
    main()
