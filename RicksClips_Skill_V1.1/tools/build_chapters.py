#!/usr/bin/env python3
"""LONG VERSION BUILDER (2026-12): one long narration -> one episode per chapter -> one film.

    python3 tools/build_chapters.py <story.txt> <voice.wav> <words.json> <out_dir> --title "..." [--plan-only] [--chapters 1,3]

story.txt marks chapters with lines starting "## " (anything else starting with "#" is a comment). Every "[...]: text" line belongs
to the chapter above it. words.json is the word timing of the WHOLE narration (faster-whisper / ElevenLabs), in script order.
Each chapter is cut out of the narration on its first and last word (with a short tail of silence), built with
voice_to_episode.py + interact.py, rendered, and the chapter films are joined in order with a 0.4 s dip between them.
A chapter may hold at most 5 bodies (FILM_CAST_MAP); the builder stops before rendering if one has more.
Environment (FILM_CAST_MAP, FILM_LOOK, FILM_SAT, FILM_PACE ...) is passed through to every chapter.
"""
import argparse, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)


def chapters(story):
    out, cur = [], None
    for l in open(story, encoding="utf-8").read().splitlines():
        if l.startswith("## "):
            cur = {"title": l[3:].strip(), "lines": []}; out.append(cur)
        elif l.startswith("[") and "]:" in l:
            if cur is None:
                cur = {"title": "Opening", "lines": []}; out.append(cur)
            cur["lines"].append(l)
    return [c for c in out if c["lines"]]


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("story"); ap.add_argument("voice"); ap.add_argument("words"); ap.add_argument("out")
    ap.add_argument("--title", default="Long film"); ap.add_argument("--plan-only", action="store_true")
    ap.add_argument("--chapters", default=""); ap.add_argument("--scale", default=".5")
    a = ap.parse_args()
    W = json.load(open(a.words)); os.makedirs(a.out, exist_ok=True)
    CH = chapters(a.story); want = {int(x) for x in a.chapters.split(",") if x}
    # walk the narration word by word along the script, so each chapter knows its first and last word
    wi = 0; spans = []
    for c in CH:
        n = sum(len([t for t in l.split("]:", 1)[1].split() if norm(t)]) for l in c["lines"])
        s0 = wi; wi = min(len(W), wi + n); spans.append((s0, wi - 1))
    if wi != len(W):
        print("NOTE: script has %d words, narration %d - chapter cuts follow the script count" % (wi, len(W)))
    films = []
    for k, (c, (s0, s1)) in enumerate(zip(CH, spans), 1):
        if want and k not in want:
            continue
        slug = "ch%02d" % k; ep = os.path.join(ROOT, "episodes", os.path.basename(a.out.rstrip("/")) + "_" + slug); d = os.path.join(a.out, slug); os.makedirs(d, exist_ok=True)
        t0 = max(0.0, W[s0]["s"] - .25); t1 = (W[s1 + 1]["s"] - .1) if s1 + 1 < len(W) else W[s1]["e"] + 1.2
        t1 = max(t1, W[s1]["e"] + .6)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", "%.3f" % t0, "-to", "%.3f" % t1, "-i", a.voice, "-ac", "1", "-ar", "44100", os.path.join(d, "voice.wav")], check=True)
        json.dump([{**w, "s": round(w["s"] - t0, 3), "e": round(w["e"] - t0, 3)} for w in W[s0:s1 + 1]], open(os.path.join(d, "words.json"), "w"))
        open(os.path.join(d, "story.txt"), "w").write("\n".join(c["lines"]) + "\n")
        env = dict(os.environ, FILM_LENGTH_S="%.2f" % (t1 - t0))
        cmd = [sys.executable, os.path.join(HERE, "voice_to_episode.py"), ep, "--audio", os.path.join(d, "voice.wav"), "--words", os.path.join(d, "words.json"),
               "--script", os.path.join(d, "story.txt"), "--title", "%s - %s" % (a.title, c["title"]), "--lang", "en", "--cast-size", "5", "--force"]
        r = subprocess.run(cmd, cwd=ROOT, env=env, capture_output=True, text=True)
        open(os.path.join(d, "build.log"), "w").write(r.stdout + r.stderr)
        if not os.path.exists(os.path.join(ep, "film.json")):
            sys.exit("chapter %d (%s) did not build - see %s/build.log" % (k, c["title"], d))
        if r.returncode:          # a plan gate FAIL stops voice_to_episode before its interact step: run it, keep going, report it
            subprocess.run([sys.executable, os.path.join(HERE, "interact.py"), ep], cwd=ROOT, env=env, capture_output=True, text=True)
        res = next((l for l in (r.stdout or "").splitlines()[::-1] if l.startswith("RESULT")), "RESULT ?")
        print("chapter %d %-28s %6.1f s  %s" % (k, c["title"][:28], t1 - t0, res))
        if a.plan_only:
            continue
        rr = subprocess.run(["node", os.path.join(ROOT, "templates", "threejs_film", "render.mjs"), os.path.join(ep, "film.json"), "--animatic", "--scale", a.scale,
                             "--tmp", os.path.join(d, "_tmp")], cwd=ROOT, capture_output=True, text=True)
        open(os.path.join(d, "render.log"), "w").write(rr.stdout + rr.stderr)
        mp4 = os.path.join(ep, "out", "animatic.mp4")
        if rr.returncode or not os.path.exists(mp4):
            sys.exit("chapter %d render failed - see %s/render.log" % (k, d))
        os.replace(mp4, os.path.join(d, slug + ".mp4")); films.append(os.path.join(d, slug + ".mp4"))
    if len(films) > 1:
        lst = os.path.join(a.out, "concat.txt"); open(lst, "w").write("".join("file '%s'\n" % f for f in films))
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c:v", "libx264", "-crf", "20", "-c:a", "aac", "-b:a", "192k",
                        os.path.join(a.out, "film.mp4")], check=True)
        print("film ->", os.path.join(a.out, "film.mp4"))


if __name__ == "__main__":
    main()
