"""Checks on the finished file. Any FAIL stops the release."""
import difflib
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
from agents.common import *
from agents.video_editor.agent import shares


def sh(*a): r = subprocess.run(a, capture_output=True, text=True); return r.stdout + r.stderr
def words(s): return re.sub(r"[^a-z0-9 ]", " ", s.lower().replace("'", "").replace("-", " ")).split()


def listen(v, dur):
    from concurrent.futures import ProcessPoolExecutor
    n = 4; e = [dur * i / n for i in range(n + 1)]
    with ProcessPoolExecutor(n) as p: R = list(p.map(_hear, [(v, a, b - a + 2) for a, b in zip(e, e[1:])]))
    out = []
    for k, r in enumerate(R): out += [w for w in r if w[1] < e[k + 1]]
    return out
def _hear(j): return [(w.word, w.start + j[1], w.end + j[1]) for g in hear(j[0], j[1], j[2], 1, word_timestamps=True) for w in g.words]


def run(ep):
    o, d = out_dir(ep), ep_dir(ep); v = str(o / "final_video.mp4"); R = []; chk = lambda n, ok, i="": R.append((n, "PASS" if ok else "FAIL", str(i)))
    p = json.loads(sh("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", v)); vs = next(s for s in p["streams"] if s["codec_type"] == "video"); au = next(s for s in p["streams"] if s["codec_type"] == "audio"); dur = float(p["format"]["duration"])
    chk("Length 20 to 30 min", CFG["duration"]["min_s"] <= dur <= CFG["duration"]["max_s"], f"{dur/60:.2f} min"); chk("1920x1080, 30 fps, H.264, AAC", (vs["width"], vs["height"], vs["r_frame_rate"], vs["codec_name"], au["codec_name"]) == (1920, 1080, "30/1", "h264", "aac"), vs["pix_fmt"]); chk("Sound and picture end together", abs(float(vs["duration"]) - float(au["duration"])) < .5)
    with ThreadPoolExecutor(2) as pool:
        a = pool.submit(sh, "ffmpeg", "-hide_banner", "-threads", "3", "-xerror", "-i", v, "-vf", "scale=320:-2,blackdetect=d=0.7:pic_th=0.985:pix_th=0.06,freezedetect=n=0.0006:d=3", "-an", "-f", "null", "-"); b = pool.submit(sh, "ffmpeg", "-hide_banner", "-i", v, "-vn", "-af", "ebur128=peak=true,silencedetect=n=-60dB:d=1.2", "-f", "null", "-"); s, l = a.result(), b.result()
    chk("Plays and decodes to the end", re.search(r"time=(\d+):(\d+):", s.split("frame=")[-1]) and "rror" not in s, "ok"); bl = [float(a) for a in re.findall(r"black_start:([\d.]+)", s) if 1.5 < float(a) < dur - 3]; chk("No black screens", not bl, bl[:6] or "none"); fz = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", s) if float(x) < dur - 24]; chk("No frozen picture over 3 s", not fz, [round(x) for x in fz[:9]] or "none")
    si = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", l) if 1 < float(x) < dur - 3]; chk("No dropouts in the sound", not si, si[:6] or "none"); l = l.split("Summary:")[-1]; I, TP = float(re.search(r"I:\s+(-?[\d.]+)", l)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", l)[1]); chk("Loudness near -14 LUFS, no clipping", -15.5 <= I <= -13 and TP <= -.5, f"{I} LUFS, peak {TP} dBTP"); mx = load(d / "mix.json")["music_under_voice_db"]; chk("Voice well above the music", mx <= -14, f"{mx} dB")
    tm, SS = load(d / "timing.json"), load(d / "shots.json"); S = SS["shots"]; hole = [a["end"] for a, b in zip(S, S[1:]) if abs(a["end"] - b["start"]) > .02]; chk("No gaps between shots", not hole, f"{len(S)} shots, average {np.mean([x['end']-x['start'] for x in S]):.1f} s"); st = shares(S); a = CFG["mix_target"]
    R.append(("Archive video share", "FAIL" if not a["video"][0] <= st["video"] <= a["video"][1] + 5 else "PASS" if st["video"] <= a["video"][1] else "NOTE: outside the brief", f"{st['video']}% (brief asks 65 to 80%)")); R.append(("Photographs and documents share", "PASS" if 10 <= st["stills"] <= 20 else "NOTE: outside the brief", f"{st['stills']}% (brief asks 10 to 20%), graphics {st['graphics']}%")); long = [round(x["start"]) for x in S if x["kind"] == "clip" and not x.get("bite") and x["end"] - x["start"] > 11]; chk("No shot held over 11 s", not long, long or "ok"); slow = [round(x["start"]) for x in S if x["kind"] == "clip" and not x["photo"] and x["speed"] < .5]; chk("No shot slowed below half speed", not slow, slow or "ok")
    lic = load(ROOT / "footage/licenses.json"); bad = [f for f in {x["film"] for x in S if x["kind"] == "clip"} if not lic.get(f, {}).get("ok")]; chk("Every film has a recorded free licence", not bad, bad or "ok"); src = load(d / "sources.json"); bad = [c[0] for c in src["claims"] if not c[2] or any(k not in src["sources"] for k in c[2])]; chk("Every listed claim has a source", not bad, bad or f"{len(src['claims'])} claims")
    n = len(plain(parse_script(d / "script.md")).split()); chk("Script length", CFG["script"]["min_words"] <= n <= CFG["script"]["max_words"], f"{n} words")
    H_ = listen(v, dur); hw = [(t, a, b) for x, a, b in H_ for t in words(x)]; it = sorted(tm["sentences"] + [{**b, "bite": 1} for b in tm["bites"]], key=lambda x: x["start"]); sw = [(t, i) for i in it for t in words(i["text"])]
    bk = difflib.SequenceMatcher(None, [x[0] for x in hw], [x[0] for x in sw], autojunk=False).get_matching_blocks(); hit = sum(b.size for b in bk); chk("Narration matches the script (speech recognition)", hit / len(sw) > .88, f"{100*hit/len(sw):.1f}% of words"); off, ok = [], set()
    for b in bk:
        for k in range(b.size): q = sw[b.b + k][1]; ok.add(q["start"]); off.append(max(q["start"] - hw[b.a + k][1], hw[b.a + k][2] - q["end"], 0))
    miss = [q["text"][:40] for q in it if q["start"] not in ok]; chk("Every sentence is audible", len(miss) <= len(it) * .02, miss[:6] or "all"); chk("Subtitles in sync", np.percentile(off, 95) < .6, f"95% of words within {np.percentile(off,95):.2f} s")
    im = cv2.imread(str(o / "thumbnail.jpg")); chk("Thumbnail 1280x720, under 2 MB", im is not None and im.shape[:2] == (720, 1280) and (o / "thumbnail.jpg").stat().st_size < 2e6); need = "script.md research_sources.md footage_sources.md license_report.md voiceover.wav subtitles.srt thumbnail.jpg final_video.mp4 youtube_description.md".split(); chk("All delivery files present", all((o / f).exists() for f in need), [f for f in need if not (o / f).exists()] or "yes")
    fail = [r for r in R if r[1] == "FAIL"]; ex = d / "review.md"
    t = f"# Quality report: {ep}\n\n**{'FAILED: ' + str(len(fail)) + ' problem(s)' if fail else str(sum(r[1] == 'PASS' for r in R)) + ' of ' + str(len(R)) + ' automatic checks passed, ' + str(sum(r[1][:4] == 'NOTE' for r in R)) + ' noted as outside the brief'}**\n\n| Check | Result | Measured |\n|---|---|---|\n" + "\n".join(f"| {a} | {b} | {c.replace('|','/')} |" for a, b, c in R) + "\n\n" + (ex.read_text() if ex.exists() else ""); (o / "quality_report.md").write_text(t); (ROOT / "reports" / f"{ep}_quality.md").write_text(t)
    for r in R: log(ep, "qc", f"{r[1]} {r[0]}: {r[2]}")
    if fail: raise RuntimeError(f"{len(fail)} checks failed")
