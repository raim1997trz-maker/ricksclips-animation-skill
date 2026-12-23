#!/usr/bin/env python3
"""THE HIDDEN FILES: documentary studio.

  python main.py run [--ep EPISODE_001] [--from STAGE]   produce, or resume where the last run stopped
  python main.py status | topics | preview --ep E --at 75

Creative stages (research, script, sources, shot marks) are written by an agent: when a file is missing the run stops
with exit code 3 and prints what has to be written. Everything else is automatic. Nothing is ever uploaded."""
import argparse, fcntl, hashlib, json, pathlib, subprocess, sys, time, traceback
ROOT = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(ROOT))
from agents.common import *


class NeedsAgent(Exception): pass


def need(*files):
    def f(ep):
        m = [x for x in files if not (ep_dir(ep) / x).exists()]
        if m: raise NeedsAgent(f"write projects/{ep}/{', '.join(m)} (see BRIEF.md; EPISODE_001 is the model)")
    return f


def mod(m, fn="run"): return lambda ep: getattr(__import__(f"agents.{m}.agent", fromlist=["x"]), fn)(ep)


def footage(ep):
    used = {s["film"] for c in parse_script(ep_dir(ep) / "script.md")["chapters"] for p in c["paras"] for g in p.get("segs", []) for s in g["shots"] if "film" in s}; lic = load(ROOT / "footage/licenses.json", {})
    bad = [f for f in used if not lic.get(f, {}).get("ok")]
    if bad: raise RuntimeError(f"no cleared licence for {bad}")
    subprocess.run([sys.executable, str(ROOT / "agents/footage/prep.py"), *sorted(used)], check=True)


def finish(ep):
    f = ROOT / "topics_database/produced.json"; L = load(f, []); t = load(ep_dir(ep) / "topic.json")
    if ep not in {x["episode"] for x in L}: L.append({"episode": ep, "topic": t["topic"], "finished": time.strftime("%Y-%m-%d"), "uploaded": False}); save(f, L)
    __import__("agents.topics.agent", fromlist=["x"]).build()


STAGES = [("topic", mod("topics", "pick"), []), ("research", need("sources.json", "licence_notes.json"), []), ("script", need("script.md", "meta.json"), []), ("footage", footage, ["script.md"]), ("voiceover", mod("voiceover"), ["script.md"]),
          ("plan", mod("video_editor", "plan"), ["script.md", "timing.json"]), ("edit", mod("video_editor"), ["shots.json", "timing.json"]), ("thumbnail", mod("packaging", "thumbnail"), ["meta.json"]), ("packaging", mod("packaging"), ["meta.json", "timing.json", "shots.json", "sources.json", "licence_notes.json"]), ("qc", mod("quality_control"), ["shots.json", "timing.json", "review.md"]), ("finish", finish, [])]
NAMES = [s[0] for s in STAGES]


def sig(ep, files, n):
    h = hashlib.sha1(json.dumps({k: CFG[k] for k in {"voiceover": ["voice"], "edit": ["video", "audio"]}.get(n, [])}, sort_keys=True).encode())
    for f in files: p = ep_dir(ep) / f; h.update(p.read_bytes() if p.exists() else b"-")
    return h.hexdigest()[:12]


def current():
    E = sorted(p.name for p in (ROOT / "projects").glob("EPISODE_*"))
    return next((e for e in E if "finish" not in load(ep_dir(e) / "state.json", {})), f"EPISODE_{(int(E[-1][8:]) if E else 0) + 1:03d}")


def run(ep, start=None):
    ep_dir(ep).mkdir(parents=True, exist_ok=True); lock = open(ROOT / "logs/.lock", "w"); fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB); st = load(ep_dir(ep) / "state.json", {})
    for n, fn, inp in STAGES:
        if start and NAMES.index(n) >= NAMES.index(start): st.pop(n, None)
        if st.get(n, {}).get("sig") == sig(ep, inp, n): continue
        t = time.time(); log(ep, "studio", f"stage {n}")
        try: fn(ep)
        except NeedsAgent as e: log(ep, "studio", f"WAITING: {e}"); return 3
        except Exception as e:
            log(ep, "studio", f"stage {n} failed: {e}"); (ROOT / "logs" / f"{ep}_traceback.log").write_text(traceback.format_exc())
            with open(ROOT / "logs/production_errors.md", "a") as f: f.write(f"- {time.strftime('%Y-%m-%d %H:%M')} {ep}, stage {n}: {str(e)[:300]}\n")
            return 1
        st[n] = {"sig": sig(ep, inp, n), "at": time.strftime("%Y-%m-%d %H:%M"), "seconds": round(time.time() - t)}; save(ep_dir(ep) / "state.json", st)
    log(ep, "studio", f"finished: {out_dir(ep)}"); return 0


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument("cmd", choices=["run", "status", "topics", "preview"]); a.add_argument("--ep"); a.add_argument("--from", dest="start", choices=NAMES); a.add_argument("--at", type=float, default=10); x = a.parse_args()
    if x.cmd == "topics": print(len(mod("topics", "build")(None)), "topics ranked")
    elif x.cmd == "status":
        for p in sorted((ROOT / "projects").glob("EPISODE_*")): s = load(p / "state.json", {}); print(p.name, "|", load(p / "topic.json", {}).get("topic", "?"), "|", next((f"next: {n}" for n in NAMES if n not in s), "done"))
    elif x.cmd == "preview":
        from agents.video_editor.agent import stills
        stills(x.ep or current(), [x.at], ROOT / "cache/preview.jpg"); print(ROOT / "cache/preview.jpg")
    else: sys.exit(run(x.ep or current(), x.start))
