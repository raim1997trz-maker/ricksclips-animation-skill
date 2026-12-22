"""Fact checker: every paragraph must rest on recorded facts, every key fact on real sources."""
from agents.common import ep_dir, load, log, out_dir, parse_script


def run(ep):
    F, script = load(ep_dir(ep) / "facts.json"), parse_script(ep_dir(ep) / "script.md")
    by = {f["id"]: f for f in F["facts"]}
    err, warn = [], []
    for f in F["facts"]:
        for s in f["sources"]:
            if s not in F["sources"]:
                err.append(f"{f['id']}: unknown source {s}")
        if not f["sources"]:
            err.append(f"{f['id']}: no source")
        if f["confidence"] == "high" and len(f["sources"]) < 2 and "quote" not in f.get("note", "").lower():
            warn.append(f"{f['id']}: rated high on one source")
        if f["confidence"] != "high" and not f.get("note") and len(f["sources"]) < 2:
            err.append(f"{f['id']}: weak fact without a note")
    used = set()
    for c in script["chapters"]:
        for p in c["paras"]:
            if not p["facts"]:
                err.append(f"{p['id']}: no facts listed")
            for x in p["facts"]:
                if x not in by:
                    err.append(f"{p['id']}: unknown fact {x}")
            used |= set(p["facts"])
            weak = [x for x in p["facts"] if x in by and by[x]["confidence"] == "low"]
            if weak and not any(w in p["text"].lower() for w in ("legend", "story", "rumor", "may have", "reportedly")):
                err.append(f"{p['id']}: states low-confidence {weak} as fact")
    S = F["sources"]
    o = [f"# Sources: {F['topic']}", "", "## What each vehicle was", ""] + [f"- **{k}**: {v}" for k, v in F["vehicle_status"].items()]
    o += ["", "## Facts", "", "| ID | Fact | Event date | Sources | Confidence | Note |", "|---|---|---|---|---|---|"]
    o += [f"| {f['id']} | {f['fact']} | {f['event_date'] or ''} | {', '.join(f['sources'])} | {f['confidence']} | {f.get('note','')} |" for f in F["facts"] if f["id"] in used]
    o += ["", "## Sources", "", "| Key | Title | Published | Type | URL |", "|---|---|---|---|---|"]
    o += [f"| {k} | {v['title']} | {v['published'] or 'not stated'} | {v['kind']} | {v['url']} |" for k, v in S.items()]
    (out_dir(ep) / "sources.md").write_text("\n".join(o) + "\n")
    for w in warn:
        log(ep, "fact_checker", "note: " + w)
    if err:
        raise RuntimeError("fact check failed:\n  " + "\n  ".join(err))
    log(ep, "fact_checker", f"{len(used)} facts used, {len(S)} sources, no unsupported paragraph")
