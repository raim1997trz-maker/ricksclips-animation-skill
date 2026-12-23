"""Topic database: scores, ranking, and the choice of the next episode. Scores (1-10) are editorial judgements, kept in topics.tsv."""
import csv
from agents.common import *
D = ROOT / "topics_database"; KEYS = ["interest", "footage", "sources", "story", "licensing"]; WGT = {"interest": .25, "footage": .25, "sources": .15, "story": .2, "licensing": .15}


def build():
    rows = []
    for l in (D / "topics.tsv").read_text().strip().split("\n"):
        a = l.split("|"); r = {"topic": a[0], "category": a[1], **{k: int(v) for k, v in zip(KEYS, a[2:7])}, "footage_lead": a[7], "hook": a[8]}
        r["score"] = round(sum(r[k] * w for k, w in WGT.items()) * 10, 1); r["feasible"] = r["footage"] >= 7 and r["licensing"] >= 7 and r["sources"] >= 7; rows.append(r)
    done = {x["topic"]: x["episode"] for x in load(D / "produced.json", [])}
    for r in rows: r["status"] = done.get(r["topic"], "open")
    rows.sort(key=lambda r: (-r["feasible"], -r["score"]))
    for i, r in enumerate(rows, 1): r["rank"] = i
    save(D / "topics.json", rows)
    with open(D / "topics.csv", "w", newline="") as f: w = csv.DictWriter(f, ["rank", "score", "feasible", "status", "topic", "category", *KEYS, "footage_lead", "hook"]); w.writeheader(); w.writerows(rows)
    t = f"# Topic database: {len(rows)} subjects\n\nScores are editorial estimates from 1 to 10, not measured audience data. Weights: " + ", ".join(f"{k} {int(v*100)}%" for k, v in WGT.items()) + ". A topic is feasible only if footage, sources and licensing all score 7 or more. Footage leads must still be checked item by item before production.\n\n| # | Score | Topic | Category | Interest | Footage | Sources | Story | Licence | Feasible | Status |\n|---|---|---|---|---|---|---|---|---|---|---|\n"
    t += "".join(f"| {r['rank']} | {r['score']} | {r['topic']} | {r['category']} | " + " | ".join(str(r[k]) for k in KEYS) + f" | {'yes' if r['feasible'] else 'no'} | {r['status']} |\n" for r in rows)
    (D / "topics.md").write_text(t); return rows


def pick(ep):
    f = ep_dir(ep) / "topic.json"
    if f.exists(): return
    r = next(x for x in build() if x["feasible"] and x["status"] == "open"); save(f, r); log(ep, "topics", f"chosen: {r['topic']} ({r['score']})")
