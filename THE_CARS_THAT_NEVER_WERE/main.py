#!/usr/bin/env python3
"""THE CARS THAT NEVER WERE: automated documentary studio.

  python main.py run            produce the next episode, or resume the unfinished one
  python main.py run --ep EPISODE_002 [--from voiceover] [--to qc]
  python main.py status         where every episode stands
  python main.py doctor         check tools, disk, memory, network
  python main.py schedule       install a weekly cron job on this computer

Exit codes: 0 done, 1 error (state is saved, run again to resume), 3 a creative brief is waiting for an agent."""
import argparse, fcntl, hashlib, json, os, pathlib, shutil, subprocess, sys, time, traceback

ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from agents.common import CFG, UA, ep_dir, load, log, out_dir, save
from agents.llm import NeedsAgent, run_brief


def brief(agent, *files):
    def f(ep):
        if not all((ep_dir(ep) / x).exists() for x in files):
            run_brief(ep, agent, list(files))
    return f


def mod(name, fn="run"):
    def f(ep):
        m = __import__(f"agents.{name}.agent", fromlist=["x"])
        return getattr(m, fn)(ep)
    return f


def final_reports(ep):
    from agents.visual_research import agent as v
    v.report(ep)


def publish(ep):
    from agents.research_agent import agent as r
    r.merge_sources(ep)
    t, db = load(ep_dir(ep) / "topic.json"), load(ROOT / "database/published_topics.json", [])
    if t["slug"] not in {x["slug"] for x in db}:
        db.append({"slug": t["slug"], "title": load(ep_dir(ep) / "meta.json")["title"], "episode": ep, "finished": time.strftime("%Y-%m-%d"), "uploaded": False})
        save(ROOT / "database/published_topics.json", db)
    for p in (ROOT / "projects").glob("EPISODE_*/render"):   # keep only the newest episode's blocks, for quick corrections
        if p.parent.name != ep:
            shutil.rmtree(p, ignore_errors=True)


# stage: (name, function, input files whose change makes the stage run again)
STAGES = [
    ("topic", mod("research_agent", "pick"), []),
    ("research", brief("research_agent", "facts.json"), []),
    ("script", brief("script_writer", "script.md", "meta.json"), []),
    ("fact_check", mod("fact_checker"), ["facts.json", "script.md"]),
    ("script_gate", mod("script_writer"), ["script.md"]),
    ("visual_plan", brief("visual_research", "visuals.json"), []),
    ("visuals", mod("visual_research"), ["visuals.json"]),
    ("voiceover", mod("voiceover"), ["script.md"]),
    ("shots", mod("video_editor", "plan"), ["script.md", "timing.json", "assets.json"]),
    ("edit", mod("video_editor"), ["shots.json", "timing.json", "assets.json"]),
    ("thumbnail", mod("thumbnail"), ["meta.json"]),
    ("seo", mod("seo"), ["meta.json", "timing.json", "shots.json", "assets.json"]),
    ("licences", final_reports, ["shots.json", "thumb_assets.json", "assets.json"]),
    ("qc", mod("quality_control"), ["shots.json", "timing.json", "assets.json"]),
    ("publish", publish, []),
]
NAMES = [s[0] for s in STAGES]


def sig(ep, files, cfg):
    h = hashlib.sha1(cfg.encode())
    for f in files:
        p = ep_dir(ep) / f
        h.update(p.read_bytes() if p.exists() else b"-")
    return h.hexdigest()[:12]


def cfg_for(n):
    keys = {"voiceover": ["voice"], "edit": ["video", "audio"], "shots": ["video"]}.get(n, [])
    return json.dumps({k: CFG[k] for k in keys}, sort_keys=True)


def current():
    eps = sorted(p.name for p in (ROOT / "projects").glob("EPISODE_*"))
    for e in eps:
        if "publish" not in load(ep_dir(e) / "state.json", {}):
            return e
    return f"EPISODE_{(int(eps[-1][8:]) if eps else 0) + 1:03d}"


def run(ep, start=None, stop=None):
    ep_dir(ep).mkdir(parents=True, exist_ok=True)
    lock = open(ROOT / "logs/.lock", "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        sys.exit("another run is in progress")
    state = load(ep_dir(ep) / "state.json", {})
    dirty = False
    for n, fn, inputs in STAGES:
        if start and NAMES.index(n) >= NAMES.index(start):
            state.pop(n, None)
        if state.get(n, {}).get("sig") == sig(ep, inputs, cfg_for(n)):
            continue
        t = time.time()
        log(ep, "studio", f"stage {n}")
        try:
            fn(ep)
        except NeedsAgent as e:
            log(ep, "studio", f"WAITING FOR AGENT: {e}")
            return 3
        except Exception as e:
            log(ep, "studio", f"stage {n} failed: {e}")
            (ROOT / "logs" / f"{ep}_traceback.log").write_text(traceback.format_exc())
            return 1
        state[n] = {"sig": sig(ep, inputs, cfg_for(n)), "at": time.strftime("%Y-%m-%d %H:%M"), "seconds": round(time.time() - t)}
        save(ep_dir(ep) / "state.json", state)
        if n == stop:
            break
    log(ep, "studio", f"finished through '{n}': {out_dir(ep)}")
    return 0


def doctor():
    sh = lambda c: subprocess.run(c, shell=True, capture_output=True, text=True).stdout.strip()
    print("OS       ", sh("uname -srm")); print("Python   ", sys.version.split()[0]); print("CPU/RAM  ", os.cpu_count(), "cores,", sh("free -h | awk '/Mem/{print $2}'"))
    print("GPU      ", sh("nvidia-smi --query-gpu=name --format=csv,noheader") or "none (not needed)"); print("Disk free", f"{shutil.disk_usage(ROOT).free/1e9:.0f} GB")
    for b in ("ffmpeg", "ffprobe", "claude"):
        print(f"{b:9}", shutil.which(b) or "MISSING")
    for m in ("skia", "cv2", "numpy", "scipy", "onnxruntime", "kokoro_onnx", "soundfile", "faster_whisper"):
        try:
            __import__(m); print(f"{m:16} ok")
        except Exception as e:
            print(f"{m:16} MISSING ({e})")
    import urllib.request
    for u in ("https://commons.wikimedia.org/w/api.php?action=query&meta=siteinfo&format=json", "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/raw/main/README.md"):
        try:
            urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=15); print("reachable  ", u.split("/")[2])
        except Exception as e:
            print("BLOCKED    ", u.split("/")[2], e)


def schedule():
    line = f"0 3 * * 6 cd {ROOT} && {sys.executable} main.py run >> logs/cron.log 2>&1  # ctnw-weekly"
    boot = f"@reboot sleep 120; cd {ROOT} && {sys.executable} main.py resume >> logs/cron.log 2>&1  # ctnw-resume"
    old = subprocess.run(["crontab", "-l"], capture_output=True, text=True).stdout
    keep = [l for l in old.splitlines() if "# ctnw-" not in l]
    subprocess.run(["crontab", "-"], input="\n".join(keep + [line, boot]) + "\n", text=True, check=True)
    print("installed: Saturdays 03:00, plus resume after a reboot")


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("cmd", choices=["run", "resume", "status", "doctor", "schedule"])
    a.add_argument("--ep"); a.add_argument("--from", dest="start", choices=NAMES); a.add_argument("--to", dest="stop", choices=NAMES)
    x = a.parse_args()
    if x.cmd == "doctor":
        doctor()
    elif x.cmd == "schedule":
        schedule()
    elif x.cmd == "status":
        for p in sorted((ROOT / "projects").glob("EPISODE_*")):
            s = load(p / "state.json", {}); nxt = next((n for n in NAMES if n not in s), None)
            print(p.name, (load(p / "topic.json") or {}).get("title", "?"), "| done" if not nxt else f"| next: {nxt}")
    else:
        ep = x.ep or current()
        if x.cmd == "resume" and not (ep_dir(ep) / "state.json").exists():
            sys.exit("nothing to resume")
        sys.exit(run(ep, x.start, x.stop))
