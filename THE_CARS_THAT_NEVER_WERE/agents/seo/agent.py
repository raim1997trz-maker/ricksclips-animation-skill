"""YouTube package: title, description with sources and photo credits, chapters, tags, pinned comment."""
from agents.common import ep_dir, load, log, out_dir, parse_script


def mmss(t):
    t = int(t)
    return f"{t//60}:{t%60:02d}"


def run(ep):
    M, tm, script, A, F = (load(ep_dir(ep) / x) if x.endswith("json") else parse_script(ep_dir(ep) / x) for x in ("meta.json", "timing.json", "script.md", "assets.json", "facts.json"))
    shots = load(ep_dir(ep) / "shots.json")["shots"]
    o = out_dir(ep)
    marks = [("0:00", script["chapters"][0]["title"].title())]
    for c in tm["cards"]:
        if c["kind"] == "chapter" and c["n"] >= 1:
            marks.append((mmss(c["start"]), c["title"].title()))
    marks = [(a, b.replace(" A ", " a ").replace(" In ", " in ").replace(" The ", " the ")) for a, b in marks]
    marks[0] = ("0:00", M.get("hook_chapter", script["chapters"][0]["title"].title()))
    ch = "\n".join(f"{a} {b}" for a, b in marks)
    (o / "chapters.txt").write_text(ch + "\n")
    used = sorted({s["asset"] for s in shots if s.get("asset")})
    cred = [f"{A[n]['title'][5:][:70]} by {A[n]['author'][:50]}, {A[n]['license']}" for n in used]
    top = []
    for f in F["facts"]:
        top += f["sources"]
    top = sorted(set(top), key=lambda s: -top.count(s))[:12]
    d = [M["description"], "", "CHAPTERS", ch, "", "MAIN SOURCES"] + [f"{F['sources'][s]['title']}: {F['sources'][s]['url']}" for s in top]
    d += ["", "HOW THIS WAS MADE", "Researched and edited with automated tools. The narration is a synthetic voice. Diagrams and silhouettes are our own illustrations; photographs and film clips are real and labeled on screen.", "", "PHOTO AND FILM CREDITS (Wikimedia Commons, archive.org)"]
    tail = ["", " ".join(M["hashtags"])]
    body, room = d, 4900 - len("\n".join(d + tail))
    for c in cred:
        if len(c) + 1 > room - 60:
            body.append("Full list with links: ASSET_LICENSE_REPORT.md / pinned comment"); break
        body.append(c); room -= len(c) + 1
    (o / "description.txt").write_text("\n".join(body + tail) + "\n")
    (o / "photo_credits.txt").write_text("\n".join(f"{A[n]['title'][5:]} | {A[n]['author']} | {A[n]['license']} | {A[n]['page']}" for n in used) + "\n")
    tags, n = [], 0
    for t in M["tags"]:
        if n + len(t) + 1 < 490:
            tags.append(t); n += len(t) + 1
    (o / "tags.txt").write_text(", ".join(tags) + "\n")
    (o / "seo.md").write_text(f"# YouTube package\n\n**Title:** {M['title']}\n\n**Alternatives:** {' / '.join(M['alt_titles'])}\n\n**File name:** {M['file_name']}\n\n**Hashtags:** {' '.join(M['hashtags'])}\n\n"
                              f"**SEO keywords:** {', '.join(M['keywords'])}\n\n**Pinned comment:**\n\n{M['pinned_comment']}\n\nTick \"altered or synthetic content\" is not needed for obvious illustrations, but disclosing the synthetic voice in the description is good practice and is done.\n")
    log(ep, "seo", f"{len(marks)} chapters, {len(tags)} tags, description {len(chr(10).join(body+tail))} characters")
