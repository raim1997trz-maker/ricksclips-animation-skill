"""Picks the next topic: highest score in the backlog that has not been produced."""
import json
from agents.common import ROOT, ep_dir, load, log, save


def pick(ep):
    f = ep_dir(ep) / "topic.json"
    if f.exists():
        return load(f)
    done = {t["slug"] for t in load(ROOT / "database/published_topics.json", [])}
    busy = {load(p)["slug"] for p in (ROOT / "projects").glob("*/topic.json")}
    left = [t for t in load(ROOT / "database/topics.json") if t["slug"] not in done | busy]
    if not left:
        raise RuntimeError("topic backlog is empty: add entries to database/topics.json")
    t = max(left, key=lambda t: t["score"])
    save(f, t)
    log(ep, "research_agent", f"topic: {t['title']}")
    return t


def merge_sources(ep):
    facts, db = load(ep_dir(ep) / "facts.json"), load(ROOT / "database/sources.json", {})
    for s in facts["sources"].values():
        e = db.setdefault(s["url"], {"title": s["title"], "kind": s.get("kind", ""), "episodes": []})
        if ep not in e["episodes"]:
            e["episodes"].append(ep)
    save(ROOT / "database/sources.json", db)
