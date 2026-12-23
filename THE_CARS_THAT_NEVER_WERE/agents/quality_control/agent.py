"""Quality control on the finished file, not on intentions. Any FAIL stops the release."""
import difflib, json, re, subprocess
import cv2, numpy as np
from agents.common import CFG, ROOT, ep_dir, hear, load, log, out_dir, parse_script, plain_text


def sh(*a):
    r = subprocess.run(a, capture_output=True, text=True)
    return r.stdout + r.stderr


def words(s):
    return re.sub(r"[^a-z0-9 ]", " ", s.lower().replace("'", "")).split()


def run(ep):
    o, d = out_dir(ep), ep_dir(ep)
    v = str(o / "final_video.mp4")
    R = []
    chk = lambda n, ok, info="": R.append((n, "PASS" if ok else "FAIL", str(info)))
    p = json.loads(sh("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", v))
    vs = next(s for s in p["streams"] if s["codec_type"] == "video"); au = next(s for s in p["streams"] if s["codec_type"] == "audio")
    dur = float(p["format"]["duration"])
    chk("Length 20 to 30 min", CFG["duration"]["min_s"] <= dur <= CFG["duration"]["max_s"], f"{dur/60:.2f} min")
    chk("1920x1080, 30 fps, H.264, yuv420p", (vs["width"], vs["height"], vs["r_frame_rate"], vs["codec_name"], vs["pix_fmt"]) == (1920, 1080, "30/1", "h264", "yuv420p"), f"{vs['width']}x{vs['height']} {vs['r_frame_rate']} {vs['codec_name']}")
    chk("AAC audio", au["codec_name"] == "aac", au["codec_name"])
    chk("Audio and video end together", abs(float(vs["duration"]) - float(au["duration"])) < .5, f"{float(vs['duration']):.2f} / {float(au['duration']):.2f} s")
    dec = sh("ffmpeg", "-v", "error", "-xerror", "-i", v, "-f", "null", "-")
    chk("Decodes without errors", not dec.strip(), dec.strip()[:200])
    s = sh("ffmpeg", "-hide_banner", "-i", v, "-vf", "scale=320:-2,blackdetect=d=0.7:pic_th=0.985:pix_th=0.06,freezedetect=n=0.0003:d=4", "-an", "-f", "null", "-")
    bl = [(float(a), float(b)) for a, b in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", s)]
    bl = [x for x in bl if x[0] > 1.5 and x[1] < dur - 2.5]
    chk("No black screens", not bl, bl[:5] or "none")
    fz = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", s)]
    fz = [x for x in fz if x < dur - 26]
    chk("No frozen picture over 4 s", not fz, [round(x) for x in fz[:8]] or "none")
    l = sh("ffmpeg", "-hide_banner", "-i", v, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-").split("Summary:")[-1]
    I, TP = float(re.search(r"I:\s+(-?[\d.]+)", l)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", l)[1])
    chk("Loudness near -14 LUFS", -15.5 <= I <= -13, f"{I} LUFS"); chk("No clipping", TP <= -0.5, f"true peak {TP} dBTP")
    mx = load(d / "mix.json"); chk("Music sits under the voice", mx["music_under_voice_db"] <= -15, f"{mx['music_under_voice_db']} dB below narration")
    tm, S, A = load(d / "timing.json"), load(d / "shots.json")["shots"], load(d / "assets.json")
    se = tm["sentences"]
    gaps = [b["start"] - a["end"] for a, b in zip(se, se[1:]) if a["ch"] == b["ch"]]
    chk("No long pauses in narration", max(gaps) < 1.6, f"longest {max(gaps):.2f} s inside a chapter")
    holes = [(a["end"], b["start"]) for a, b in zip(S, S[1:]) if abs(a["end"] - b["start"]) > .02]
    chk("No empty gaps between shots", not holes, holes[:3] or f"{len(S)} shots")
    ph = [x["end"] - x["start"] for x in S if x["kind"] == "photo"]
    chk("No photo held too long", max(ph) < 10, f"longest {max(ph):.1f} s, average {np.mean(ph):.1f} s")
    use = {}
    for x in S:
        if x["kind"] == "photo":
            use[x["asset"]] = use.get(x["asset"], 0) + 1
    top = max(use, key=use.get); chk("No photo overused", use[top] <= 6, f"most used: {top} x{use[top]}; {len(use)} different photographs")
    bad = [n for n in use if not cv2.VideoCapture(str(ROOT / "assets/images" / ep / n)).read()[0]]
    chk("All photographs readable", not bad, bad or "ok")
    from agents.visual_research.agent import free
    nf = [n for n in {x.get("asset") for x in S} - {None} if not free({**A[n], "nonfree": ""}) or not A[n]["page"]]
    chk("Every photograph has a verified free licence", not nf, nf or "ok")
    odd = [n for n in {x.get("asset") for x in S} - {None} if not A[n]["author"] or re.search(r"[{}<>;]\s*[a-z-]+:|mw-|QS:P|https?:|@|[^\u0000-\u052f\u1e00-\u206f]", A[n]["author"])]   # last part: letters our fonts cannot draw
    chk("Photographer credits are clean text", not odd, odd or "ok")
    # listen to the finished film and compare with the script
    try:
        seg = hear(v, word_timestamps=True)
        heard = [(x.word, x.start, x.end) for g in seg for x in g.words]
        hw = [(t, a, b) for x, a, b in heard for t in words(x)]
        sw = [(t, it) for it in se for t in words(it["text"])]
        m = difflib.SequenceMatcher(None, [x[0] for x in hw], [x[0] for x in sw], autojunk=False)
        blocks = m.get_matching_blocks()
        hit = sum(b.size for b in blocks)
        chk("Narration matches the script (speech recognition)", hit / len(sw) > .88, f"{100*hit/len(sw):.1f}% of script words heard in order")
        off, ok = [], set()
        for b in blocks:
            for k in range(b.size):
                it = sw[b.b + k][1]; ok.add((it["pid"], it["i"]))
                off.append(max(it["start"] - hw[b.a + k][1], hw[b.a + k][2] - it["end"], 0))
        miss = [f"{x['pid']}.{x['i']}" for x in se if (x["pid"], x["i"]) not in ok]
        chk("Every sentence is audible", len(miss) <= len(se) * .02, miss[:12] or "all")
        chk("Subtitles in sync", np.percentile(off, 95) < .6, f"95% of words within {np.percentile(off,95):.2f} s of their caption")
    except Exception as e:
        chk("Speech recognition check", False, f"could not run: {type(e).__name__} {str(e)[:160]}")
    for f, sz in (("thumbnail_01.jpg", (1280, 720)), ("thumbnail_02.jpg", (1280, 720))):
        im = cv2.imread(str(o / f)); chk(f"{f} is 1280x720 and under 2 MB", im is not None and im.shape[1::-1] == sz and (o / f).stat().st_size < 2e6, "" if im is None else f"{(o/f).stat().st_size//1024} KB")
    need = "final_video.mp4 script.md voiceover.wav subtitles.srt description.txt chapters.txt tags.txt sources.md ASSET_LICENSE_REPORT.md".split()
    chk("All release files present", all((o / f).exists() for f in need), [f for f in need if not (o / f).exists()] or "yes")
    fail = [r for r in R if r[1] == "FAIL"]
    t = f"# Quality report: {ep}\n\n**Result: {'FAILED, ' + str(len(fail)) + ' problem(s)' if fail else 'all ' + str(len(R)) + ' checks passed'}**\n\n| Check | Result | Measured |\n|---|---|---|\n" + "\n".join(f"| {a} | {b} | {c.replace('|','/')} |" for a, b, c in R)
    t += "\n\nFact support is checked before recording by the fact checker; see sources.md for confidence levels and conflicts between sources.\n"
    (o / "quality_report.md").write_text(t); (ROOT / "reports" / f"{ep}_quality.md").write_text(t)
    for r in fail:
        log(ep, "quality_control", f"FAIL {r[0]}: {r[2]}")
    if fail:
        raise RuntimeError(f"{len(fail)} quality checks failed")
    log(ep, "quality_control", f"all {len(R)} checks passed, {dur/60:.1f} min")
