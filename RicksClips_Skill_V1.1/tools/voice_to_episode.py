"""One command from a finished narration to a storyboard and an animatic.

    python tools/voice_to_episode.py episodes/<slug> \
        --audio narration.mp3 --words eleven_words.json --script story.txt \
        --title "My Film" [--lang en] [--cast-size 2] [--animatic]

Inputs
  --audio   the narration (mp3 or wav). It is converted to voice/voice.wav, which the animatic muxes.
  --words   word timings. Accepted shapes:
              * ElevenLabs text-to-speech words: [{"text": "Hello,", "type": "word", "start": 0.1, "end": 0.4}, ...]
              * a whole ElevenLabs run-status reply (the "words" list is found inside it)
              * this skill's own voice/words.json: [{"w": "Hello", "s": 0.1, "e": 0.4}, ...]
            Without --words the file is analysed by tools/audio_probe.py (speech pockets), which is less exact.
  --script  one line per sentence, each with who is on screen:
              [hero scientist]: In 1945 an engineer named Percy Spencer was testing radar equipment.
              [mother]: Today the microwave sits in almost every kitchen.
            The label picks the character (see SPEAKER_RULES in autofilm.py and ROLES in gen_cast.py:
            owner/boss, mother, hero, kid/boy, narrator, plus a role word such as scientist, merchant,
            fisherman, doctor, soldier, teacher). Timecodes are optional: they are recomputed from the words.

What it does
  1. writes voice/words.json from the timings (punctuation stripped, words split the way autofilm counts them)
  2. writes voice/script_timed.txt with a timecode on every line, taken from that line's first word
  3. runs tools/autofilm.py (sets, cast, camera, film.json, the 41 gates) with the real audio
  4. synthesises sound effects and place ambience and mixes them under the voice (tools/sfx_track.py -> out/mix.wav)
  5. renders out/storyboard.png, and out/animatic.mp4 with sound when --animatic is given
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from autofilm import words_of  # noqa: E402  (same word splitting as the film generator)

LINE_RE = re.compile(r"^\s*(?:\d{1,2}:\d{2}(?::\d{2})?\s*)?(?:\[([^\]]+)\]\s*:?\s*)?(.*\S)\s*$")


def load_words(path):
    data = json.load(open(path, encoding="utf-8"))

    def find(d):                               # the first list of word dicts anywhere inside the reply
        if isinstance(d, list) and d and isinstance(d[0], dict) and ({"text", "start"} <= set(d[0]) or {"w", "s"} <= set(d[0])):
            return d
        items = d.values() if isinstance(d, dict) else d if isinstance(d, list) else []
        for v in items:
            r = find(v)
            if r:
                return r
        return None

    raw = find(data)
    if not raw:
        sys.exit("no word timings found in %s" % path)
    out = []
    for r in raw:
        if "w" in r:
            text, s, e = r["w"], float(r["s"]), float(r["e"])
        else:
            if r.get("type", "word") != "word":
                continue                       # spacing and [audio events] carry no word
            text, s, e = r["text"], float(r["start"]), float(r["end"])
        parts = words_of(text)
        for k, p in enumerate(parts):          # "well-known" stays one word; "1945," -> "1945"; rare splits share the time
            a = s + (e - s) * k / len(parts)
            b = s + (e - s) * (k + 1) / len(parts)
            out.append({"w": p, "s": round(a, 3), "e": round(b, 3)})
    return out


def read_script(path):
    text = open(path, encoding="utf-8").read() if os.path.exists(path) else path
    lines = []
    for raw in text.splitlines():
        m = LINE_RE.match(raw)
        if m and m.group(2):
            lines.append(((m.group(1) or "").strip(), m.group(2).strip()))
    if not lines:
        sys.exit("the script has no lines")
    return lines


def stamp(t):
    t = int(t)
    return "%02d:%02d" % (t // 60, t % 60) if t < 3600 else "%d:%02d:%02d" % (t // 3600, t // 60 % 60, t % 60)


def run(cmd, cwd):
    print("$", " ".join(cmd), flush=True)
    r = subprocess.run(cmd, cwd=cwd)
    if r.returncode:
        sys.exit("step failed (%d): %s" % (r.returncode, " ".join(cmd)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("episode")
    ap.add_argument("--audio", required=True)
    ap.add_argument("--words")
    ap.add_argument("--script", required=True)
    ap.add_argument("--title")
    ap.add_argument("--lang", default="en")
    ap.add_argument("--cast-size", type=int, default=3)
    ap.add_argument("--animatic", action="store_true", help="also render out/animatic.mp4 with the voice")
    ap.add_argument("--no-storyboard", action="store_true")
    ap.add_argument("--no-sfx", action="store_true", help="skip the synthesised sound effects (out/mix.wav)")
    ap.add_argument("--force", action="store_true", help="overwrite an existing film.json")
    ap.add_argument("--classic", action="store_true", help="old pipeline: no environment director / cinematographer / continuity, no production QC")
    ap.add_argument("--qc-stills", action="store_true", help="scene QC also renders one still per shot and measures empty backgrounds")
    ap.add_argument("--render-anyway", action="store_true", help="render the animatic even if scene QC fails")
    a = ap.parse_args()

    ep = os.path.abspath(a.episode)
    vdir = os.path.join(ep, "voice")
    os.makedirs(vdir, exist_ok=True)

    wav = os.path.join(vdir, "voice.wav")
    if not os.path.exists(a.audio):
        sys.exit("audio not found: %s" % a.audio)
    if os.path.abspath(a.audio) != wav:
        if a.audio.lower().endswith(".wav"):
            shutil.copyfile(a.audio, wav)
        else:
            run(["ffmpeg", "-loglevel", "error", "-y", "-i", os.path.abspath(a.audio), "-ac", "1", "-ar", "44100", wav], ROOT)

    lines = read_script(a.script)
    timed_path = os.path.join(vdir, "script_timed.txt")
    cmd = [sys.executable, os.path.join(HERE, "autofilm.py"), ep, "--audio", wav, "--script", timed_path,
           "--lang", a.lang, "--cast-size", str(a.cast_size)]

    if a.words:
        words = load_words(a.words)
        need = sum(len(words_of(t)) for _, t in lines)
        if need != len(words):
            print("WARNING: the script has %d words, the timings %d. Lines are matched in order; "
                  "check that the script is the text that was spoken." % (need, len(words)))
        wpath = os.path.join(vdir, "words.json")
        json.dump(words, open(wpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        cmd += ["--words", wpath]
        i, out = 0, []
        for who, text in lines:
            t0 = words[min(i, len(words) - 1)]["s"] if words else 0
            out.append("%s %s%s" % (stamp(t0), "[%s]: " % who if who else "", text))
            i += len(words_of(text))
    else:                                   # no timings: spread the lines over the file; audio_probe refines them
        import audio_probe
        dur = audio_probe.audio_duration(wav) or 0
        total = sum(len(words_of(t)) for _, t in lines) or 1
        acc, out = 0, []
        for who, text in lines:
            out.append("%s %s%s" % (stamp(dur * acc / total), "[%s]: " % who if who else "", text))
            acc += len(words_of(text))
    open(timed_path, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print("timed script ->", timed_path)

    if a.title:
        cmd += ["--title", a.title]
    if a.force:
        cmd += ["--force"]
    if a.classic:
        cmd += ["--classic"]
    run(cmd, ROOT)
    # ---- the cast works with real things on the word: tools in the fist, the working rhythm, the effect (tools/interact.py, 2026-12)
    run([sys.executable, os.path.join(HERE, "interact.py"), ep], ROOT)

    # ---- environment-first production documents and QC BEFORE any render (tools/production, 2026-12)
    if not a.classic:
        prod = os.path.join(HERE, "production")
        run([sys.executable, os.path.join(prod, "shot_list.py"), ep], ROOT)
        pr = subprocess.run([sys.executable, os.path.join(prod, "prop_designer.py"), ep], cwd=ROOT)
        qc = subprocess.run([sys.executable, os.path.join(prod, "scene_qc.py"), ep, "--script", a.script] + (["--stills"] if a.qc_stills else []), cwd=ROOT)
        if (qc.returncode or pr.returncode) and a.animatic and not a.render_anyway:
            sys.exit("scene QC or prop check FAILED - see %s/production/qc_report.md and prop_inventory.md; fix the scene "
                     "or pass --render-anyway" % ep)

    film = os.path.join(ep, "film.json")
    render = os.path.join(ROOT, "templates", "threejs_film", "render.mjs")
    if not a.no_storyboard:
        run(["node", render, film, "--storyboard"], ROOT)
    if not a.no_sfx:
        run([sys.executable, os.path.join(HERE, "sfx_track.py"), ep], ROOT)
    if a.animatic:
        tmp = tempfile.mkdtemp(prefix="film_frames_")
        try:
            run(["node", render, film, "--animatic", "--tmp", tmp], ROOT)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    print("done:", ep)


if __name__ == "__main__":
    main()
