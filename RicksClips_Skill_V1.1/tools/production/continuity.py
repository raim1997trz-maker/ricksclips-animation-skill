"""CONTINUITY MANAGER - one location looks like itself every time the story returns to it.

Called by tools/autofilm.py after dress_places() and BEFORE the Environment Director (so the director dresses the unified sets):

    import continuity as CM
    report = CM.unify(rows, row_places, all_places, consts)      # consts: STAGE_Y, FLOOR_OBJ, OBJ_MID from autofilm

A location is a kind of place (one story has one palace): p1/p2/p10 "palace" are the same throne room at three times of the day.
For every location visited more than once:
  - architecture: the first visit's layout (size, seed, door, furniture, mirroring) is copied to the later visits
  - story objects: the union of every visit's objects stands at ONE set of coordinates on every visit (the coffee pot that
    was on the side table in the morning is still there at night), in the order the story first shows them
  - signs: the first sign stays on its wall; a later #sign line replaces it from that visit on (the story changed it)
Then it tracks, across the film, for the report:
  - each character's look (puppet, outfit, gear, palette) - fixed for the film, any change is flagged
  - the time of day and weather sequence per location (a return visit going back in time is flagged)
  - object positions per location and visit
`report(film, all_places, unify_log)` -> markdown for production/continuity_report.md
"""
import copy

ORDER = ["morning", "day", "interior", "golden", "evening", "night", "lab"]


def _is_story(f, names):
    return f.get("name") in names


def unify(rows, row_places, all_places, consts):
    STAGE_Y, FLOOR_OBJ, OBJ_MID = consts["STAGE_Y"], consts["FLOOR_OBJ"], consts["OBJ_MID"]
    groups, log = {}, []
    for p in all_places:
        groups.setdefault((p["kind"], None), []).append(p)     # one story, one palace: places of the same kind are the same location
    for (kind, pal), ps in groups.items():
        if len(ps) < 2:
            continue
        canon = ps[0]
        objs = []
        for p in ps:
            for nm in (p.get("objects") or {}):
                if not nm.startswith("sign_") and nm not in objs:
                    objs.append(nm)
        story_names = set(objs)

        def base_of(p):
            F = p["layout"]["furniture"]
            tables = {tuple(f["at"]) for f in F if f.get("name") in story_names}
            return [f for f in F if not _is_story(f, story_names) and not (f.get("kind") == "side_table" and tuple(f.get("at", ())) in tables)]

        base = base_of(canon)
        sy = STAGE_Y.get(kind, 0.65)
        slots = [[0.95, sy + 0.30], [-0.95, sy + 0.30], [1.75, sy + 0.95], [-1.75, sy + 0.95]]
        placed, coords = [], {}
        for k, ob in enumerate(objs[:4]):
            x, y = slots[k]
            if ob in FLOOR_OBJ:
                placed.append(dict(kind=ob, at=[x, y + 0.2], rot=0, name=ob)); coords[ob] = [x, y + 0.2, 0.5]; continue
            placed.append(dict(kind="side_table", at=[x, y], rot=0, z=0.86))
            placed.append(dict(kind=ob, at=[x, y], rot=0, z=0.86, name=ob))
            coords[ob] = [x, y, 0.86 + OBJ_MID.get(ob, 0.05)]
        sign = next((f for f in base if f.get("kind") == "sign"), None)
        for p in ps:
            own_sign = next((f for f in p["layout"]["furniture"] if f.get("kind") == "sign" and f.get("name") == "sign_" + p["name"]), None)
            if own_sign and p is not canon:
                sign = own_sign                         # the story changed the sign: from this visit on it is the new one
            F = [copy.deepcopy(f) for f in base if f.get("kind") != "sign"] + ([copy.deepcopy(sign)] if sign else []) + copy.deepcopy(placed)
            for key in ("size", "seed", "door", "goods", "palette"):
                if key in canon["layout"]:
                    p["layout"][key] = copy.deepcopy(canon["layout"][key])
            before = sorted(f.get("name") or f["kind"] for f in p["layout"]["furniture"])
            p["layout"]["furniture"] = F
            p["variant"] = canon.get("variant")
            obj = {k: v for k, v in (p.get("objects") or {}).items() if k.startswith("sign_")}
            obj.update(coords)
            p["objects"] = obj
            after = sorted(f.get("name") or f["kind"] for f in F)
            if p is not canon:
                added = sorted(set(after) - set(before)); gone = sorted(set(before) - set(after))
                log.append(dict(location=kind, place=p["name"], same_as=canon["name"], added=added, removed=gone))
        # time of day moves forward across visits: a return that would go back in time takes the next later light not used there yet
        prev = None
        for p in ps:
            li = p.get("light")
            if prev in ORDER and li in ORDER and li != "interior" and ORDER.index(li) < ORDER.index(prev):
                used = {q.get("light") for q in ps}
                later = [x for x in ORDER[ORDER.index(prev) + 1:] if x not in used and x not in ("interior", "lab")]
                if later:
                    log.append(dict(location=kind, place=p["name"], same_as=canon["name"], added=["light %s -> %s (time moves forward)" % (li, later[0])], removed=[]))
                    p["light"] = li = later[0]
            prev = li if li != "interior" else prev
        log.append(dict(location=kind, place=canon["name"], canonical=True, visits=[p["name"] for p in ps],
                        objects={k: v for k, v in coords.items()}))
    return log


def report(film, all_places, ulog, bible=None):
    L = ["# Continuity report", "", "tools/production/continuity.py: one location = one kind of place; revisits share architecture and story-object positions.", ""]
    L += ["## Locations and visits", "", "| location | visits (in story order) | time of day per visit | story objects (x, y, z) |", "|---|---|---|---|"]
    order = []
    for t in film.get("takes", []):
        if not order or order[-1] != t["place"]:
            order.append(t["place"])
    for e in ulog:
        if not e.get("canonical"):
            continue
        times = [film["places"].get(v, {}).get("light", "?") for v in e["visits"]]
        L.append("| %s | %s | %s | %s |" % (e["location"], " -> ".join(e["visits"]), " -> ".join(times),
                                           "; ".join("%s %s" % (k, [round(x, 2) for x in v]) for k, v in e["objects"].items()) or "-"))
    L += ["", "## Changes made to revisits", ""]
    for e in ulog:
        if e.get("canonical"):
            continue
        L.append("- %s (%s) now matches %s: added %s; removed %s" % (e["place"], e["location"], e["same_as"], ", ".join(e["added"]) or "nothing",
                                                                    ", ".join(e["removed"]) or "nothing"))
    L += ["", "## Characters", "", "| who | puppet | outfit | gear | palette |", "|---|---|---|---|---|"]
    for who, c in film.get("cast", {}).items():
        nc = c.get("new_character") or {}
        L.append("| %s | %s | %s | %s | %s |" % (who, c.get("puppet"), nc.get("outfit", "-"), ", ".join("%s=%s" % kv for kv in (nc.get("gear") or {}).items()) or "-",
                                                 nc.get("coat", "-")))
    L += ["", "Outfits are fixed per character for the whole film (one rig per cast member): no change between scenes.", ""]
    issues = []
    kinds = {p["name"]: (p["kind"], "") for p in all_places}
    seen = {}
    for nm in order:
        loc = kinds.get(nm); li = film["places"].get(nm, {}).get("light")
        if loc in seen and li in ORDER and seen[loc] in ORDER and ORDER.index(li) < ORDER.index(seen[loc]) and li != "interior":
            issues.append("%s returns to the %s at %s after %s (time goes back)" % (nm, loc[0], li, seen[loc]))
        seen[loc] = li
    L += ["## Sequence", "", " -> ".join("%s (%s, %s)" % (nm, kinds.get(nm, ("?",))[0], film["places"].get(nm, {}).get("light")) for nm in order), ""]
    if bible:
        L += ["Weather per place: " + "; ".join("%s %s" % (p["name"], p["weather"]) for p in bible["places"]), ""]
    L += ["## Issues", ""] + (["- " + x for x in issues] or ["- none"])
    return "\n".join(L) + "\n", issues
