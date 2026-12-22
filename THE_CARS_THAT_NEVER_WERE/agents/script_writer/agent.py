"""Script gate: length, structure, banned openings, repeated sentences. Publishes script.md."""
import re, shutil
from agents.common import CFG, ROOT, ep_dir, log, out_dir, parse_script, plain_text

BANNED = [r"welcome back", r"hello everyone", r"smash that", r"hit the like", r"in this video,? we"]


def run(ep):
    src = ep_dir(ep) / "script.md"
    s = parse_script(src)
    t = plain_text(s)
    n = len(t.split())
    err = []
    if not CFG["script"]["min_words"] <= n <= CFG["script"]["max_words"]:
        err.append(f"{n} words")
    if len(s["chapters"]) < 8:
        err.append(f"only {len(s['chapters'])} parts")
    err += [f"banned phrase: {b}" for b in BANNED if re.search(b, t, re.I)]
    if re.search(r"subscrib", t[:3000], re.I):
        err.append("asks for a subscription early")
    sents = [x for c in s["chapters"] for p in c["paras"] for x in p["sentences"] if len(x.split()) > 5]
    dup = {x for x in sents if sents.count(x) > 1}
    err += [f"repeated sentence: {x}" for x in dup]
    if err:
        raise RuntimeError("script gate failed: " + "; ".join(err))
    read = f"# {s['title']}\n\n" + "\n".join(f"## {c['title']}\n\n" + "\n\n".join(p["text"] for p in c["paras"]) + "\n" for c in s["chapters"])
    (out_dir(ep) / "script.md").write_text(read)
    shutil.copy(src, ROOT / "scripts/approved" / f"{ep}.md")
    log(ep, "script_writer", f"script approved: {n} words, {len(s['chapters'])} parts")
