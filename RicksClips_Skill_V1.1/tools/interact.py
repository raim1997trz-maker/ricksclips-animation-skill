#!/usr/bin/env python3
"""INTERACT - the cast works with real things, on the word (2026-12, competitor study).

In the reference shorts a character never just stands and talks about a tool: the pickaxe bites the wall on "smashes", the axe
chops on "chops", the drill turns on "drilled", the lens goes up to the eye on "flake", and the hit leaves dust, chips or a glint.
This pass reads film.json, finds those verbs and nouns in each sentence, and adds for the sentence's subject:
  - a 3D tool in the fist (film.json held3d, builders in templates/threejs_film/sets/tools3d.js), shown for the beat only;
  - the working poses in rhythm on the word (two-beat swing, back-and-forth filing, raise to the eye / to the light);
  - the effect where the work lands (fx: hit dust, dust, glint, steam, ink, paper).
Usage: python3 tools/interact.py <episode dir>      (idempotent: earlier interact entries are replaced)
"""
import json, subprocess, os, re, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from autofilm import cam_for   # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30
# keywords (lower-case word stems) -> what happens. poses alternate every `beat` s for `n` beats starting on the word.
RULES = [
    dict(keys=("dug", "dig", "digging", "turning up", "excavat", "shovel"), tool="buildSpade", obj="spade", grip="pole",
         poses=("grip_swing", "grip_pole"), angle=(-150, -95), beat=.32, n=4, fx="hit dust", fx_at="tip"),
    dict(keys=("filed", "filing", "file down"), tool="buildRasp", obj="rasp", grip="point",
         poses=("grip_point", "hold_out"), angle=(-20, 10), beat=.16, n=8, fx="dust", fx_at="tip"),
    dict(keys=("closer look", "examin", "magnif", "studied"), tool="buildMagnifier", obj="lens", grip="raise",
         poses=("grip_raise",), angle=(-70, -70), beat=1.4, n=1, fx="glint", fx_at="tip"),
    dict(keys=("tested", "fluorine", "chemical"), tool="buildTestTube", obj="testtube", grip="raise",
         poses=("grip_raise",), angle=(-85, -60), beat=.8, n=2, fx="steam", fx_at="tip"),
    dict(keys=("rebuilt", "reconstruct", "assembled", "skull:"), tool="buildSkull", obj="skull", grip="raise",
         poses=("grip_raise",), angle=(-90, -90), beat=1.6, n=1, fx="glow", fx_at="tip"),
    dict(keys=("canine tooth", "bone tool", "cricket bat"), tool="buildBone", obj="bone", grip="raise",
         poses=("grip_raise",), angle=(-80, -80), beat=1.2, n=1, fx="glint", fx_at="tip"),
    # animal films (the mosquito): the hero holds what the line names
    dict(keys=("grabbing dinner", "grab dinner"), tool="buildKebab", obj="kebab", grip="raise", scale=2.4,
         poses=("grip_raise",), angle=(-80, -80), beat=1.2, n=1, fx="glint", fx_at="tip"),
    dict(keys=("two saw", "sawing"), tool="buildSaw", obj="saw", grip="point", scale=1.7,
         poses=("grip_point", "hold_out"), angle=(-30, 15), beat=.16, n=8, fx="dust", fx_at="tip"),
    dict(keys=("surgical", "syringe", "needle:"), tool="buildSyringe", obj="syringe", grip="raise", scale=2.4,
         poses=("grip_raise",), angle=(-75, -75), beat=1.2, n=1, fx="glint", fx_at="tip"),
    dict(keys=("drink", "sip blood"), tool="buildBloodCup", obj="bloodcup", grip="raise", scale=2.4,
         poses=("grip_raise", "hold_out", "grip_raise"), angle=(-85, -70), beat=.45, n=3, fx="drop", fx_at="tip"),
]
FX_ONLY = [(("stained", "painted", "dyed"), "ink x2"), (("told the world", "newspaper", "headline", "textbooks"), "paper"),
           (("fake", "fooled"), "hit dust"),
           (("breath",), "steam"), (("sweat",), "sweat"), (("pee",), "drop x2"), (("bit the", "bite you"), "hit")]


def main(ep):
    fp = os.path.join(ep, "film.json"); F = json.load(open(fp))
    words = json.load(open(os.path.join(ep, F.get("words", "voice/words.json"))))
    os.makedirs(os.path.join(ep, "sets"), exist_ok=True)
    shutil.copy(os.path.join(ROOT, "templates", "threejs_film", "sets", "tools3d.js"), os.path.join(ep, "sets", "tools3d.js"))
    F["held3d"] = [h for h in F.get("held3d", []) if not h.get("_interact")]
    F["acts"] = [a for a in F["acts"] if not a.get("_interact")]
    F["fx"] = [e for e in F.get("fx", []) if not e.get("_interact")]
    for t in F["takes"]:
        t["stations"] = [x for x in t["stations"] if not x.get("_interact")] + t.pop("_pre_interact", [])   # idempotent: put back what an earlier run took out
        t["stations"].sort(key=lambda x: x["at"]["s"] if isinstance(x.get("at"), dict) else 0)
    used, log = set(), []

    def stage_of(who, t):
        pos = None
        for x in F["acts"]:
            ts = x["at"]["s"] if isinstance(x["at"], dict) else x["at"] / FPS
            if x["who"] == who and "pos" in x and ts <= t + .01:
                pos = x["pos"]
        return pos

    def frame_work(who, obj, t0, t1):
        """the competitor shows the work: a medium shot on the worker for the beat (the take keeps its place)"""
        p = stage_of(who, t0)
        if not p:
            return
        starts = [min((x["at"]["s"] if isinstance(x.get("at"), dict) else x.get("at", 0) / FPS) for x in t["stations"]) if t["stations"] else 1e9 for t in F["takes"]]
        k = max((i for i, s0 in enumerate(starts) if s0 <= t0), default=None)
        if k is None:
            return
        T = F["takes"][k]
        # never three medium shots of the worker in a row: if the take before ends on a medium of the same figure, go close instead
        prevT = F["takes"][k - 1]["stations"] if k > 0 else []
        fr_ = "C" if prevT and prevT[-1].get("subject") == who and prevT[-1].get("framing") == "M" else "M"
        if any(x.get("_interact") and x.get("framing") == "C" for x in prevT):
            fr_ = "M"
        pos, aim = cam_for(fr_, p, F["cast"][who].get("height", 1.7))
        tk0 = starts[k]
        early = t0 - tk0 < 1.3          # the work starts right on the cut: open the take on the work (no hop out of a place frame)
        nxt0 = starts[k + 1] if k + 1 < len(starts) else 1e9
        if float(os.environ.get("FILM_PACE", "1")) > 1 and nxt0 - tk0 < 4.4 and F["takes"][k]["stations"] and F["takes"][k]["stations"][0].get("framing") != "O":
            early = True                # calm pace: a short line is one picture - the work shot is the whole take
        gone = [x for x in T["stations"] if not x.get("_interact") and (early or t0 - 1.0 < (x["at"]["s"] if isinstance(x.get("at"), dict) else x.get("at", 0) / FPS) < t1)]
        T.setdefault("_pre_interact", []).extend(gone)
        T["stations"] = [x for x in T["stations"] if not any(x is g for g in gone)]
        hold = round(max(.5, t1 - t0), 2)
        if early:                       # open on the worker a step back and to the side, and push in as the work begins (the vivid move)
            import math
            sgn = 1 if k % 2 else -1; a_ = math.radians(22 * sgn); v = [pos[0] - aim[0], pos[1] - aim[1]]
            far = [round(aim[0] + (v[0] * math.cos(a_) - v[1] * math.sin(a_)) * 1.45, 3), round(aim[1] + (v[0] * math.sin(a_) + v[1] * math.cos(a_)) * 1.45, 3), round(pos[2] + .15, 3)]
            T["stations"].append({"_interact": True, "at": {"s": round(tk0, 2)}, "pos": far, "aim": aim, "lens": 24, "subject": who, "framing": fr_, "shows": [who, obj], "hold": .1})
            T["stations"].append({"_interact": True, "at": {"s": round(tk0 + .45, 2)}, "pos": pos, "aim": aim, "lens": 24, "subject": who,
                                  "framing": fr_, "shows": [who, obj], "travel": .6, "hold": hold})
        else:
            T["stations"].append({"_interact": True, "at": {"s": round(t0 - .2, 2)}, "pos": pos, "aim": aim, "lens": 24, "subject": who,
                                  "framing": fr_, "shows": [who, obj], "travel": .7, "hold": hold})
        T["stations"].sort(key=lambda x: x["at"]["s"] if isinstance(x.get("at"), dict) else x.get("at", 0) / FPS)
    for si, S in enumerate(F["sentences"]):
        a, b = S["words"]; who = S.get("subject") or "hero"
        if who not in F["cast"]:
            continue
        toks = [re.sub(r"[^a-z']", "", w["w"].lower()) for w in words[a:b + 1]]

        def at(k):          # word index where key k starts: every key word must START a sentence word, in order (so "test" never hits "greatest")
            ks = k.lower().replace(":", "").split()
            for i in range(len(toks) - len(ks) + 1):
                if all(toks[i + j].startswith(ks[j]) for j in range(len(ks))) and (len(ks) > 1 or len(ks[0]) >= 5 or toks[i] == ks[0] or toks[i] in (ks[0] + "s", ks[0] + "ed")):
                    return a + i
            return None
        rule = next((r for r in RULES if any(at(k) is not None for k in r["keys"])), None)
        if rule and (rule["obj"], si) not in used:
            wi = next(at(k) for k in rule["keys"] if at(k) is not None); t0 = max(words[a]["s"], words[wi]["s"] - .25)
            t_end = min(words[b]["e"] + .2, t0 + rule["beat"] * rule["n"] + .6)
            F["held3d"].append({"_interact": True, "who": who, "obj": rule["obj"], "module": "sets/tools3d.js", "builder": rule["tool"],
                                "grip": rule["grip"], "hand": "R", "when": "always", "scale": rule.get("scale", 1), "f0": {"s": round(t0, 2)}, "f1": {"s": round(t_end, 2)},
                                "angle": [[{"s": round(t0 + j * rule["beat"], 2)}, rule["angle"][j % 2]] for j in range(rule["n"] + 1)]})
            for j in range(rule["n"]):
                F["acts"].append({"_interact": True, "who": who, "at": {"s": round(t0 + j * rule["beat"], 2)}, "pose": rule["poses"][j % len(rule["poses"])]})
            F["acts"].append({"_interact": True, "who": who, "at": {"s": round(t_end + .05, 2)}, "pose": "stand"})
            hit = words[wi]["s"] + (rule["beat"] if rule["n"] > 1 else .3)
            F["fx"].append({"_interact": True, "at": {"s": round(hit, 2)}, "kind": rule["fx"], "on": who, "s": .7})
            frame_work(who, rule["obj"], t0, t_end)
            used.add((rule["obj"], si)); log.append("%5.2f s  %-8s %-9s on '%s'" % (t0, who, rule["obj"], words[wi]["w"]))
        for keys, kind in FX_ONLY:
            wi = next((at(k) for k in keys if at(k) is not None), None)
            if wi is not None:
                F["fx"].append({"_interact": True, "at": {"s": round(words[wi]["s"] + .1, 2)}, "kind": kind, "on": who, "s": .9})
                log.append("%5.2f s  %-8s fx %-6s on '%s'" % (words[wi]["s"], who, kind, words[wi]["w"]))
    # GIVE (2026-12, "characters interact with objects with each other"): +loaf>lena in the script. The giver holds the thing up,
    # the taker steps in close and faces the giver, both reach out (hold_out), and on the handover beat the thing leaves one
    # fist and is in the other; the taker keeps it into the next line. "floor" = it is dropped; the giver itself = shown and kept.
    GIVE = {"loaf": "buildLoaf", "bread": "buildLoaf", "apple": "buildApple", "purse": "buildPurse", "box": "buildBox", "letter": "buildLetter",
            "key": "buildKey", "coin": "buildCoin", "scarf": "buildScarf", "coat": "buildCoat"}
    for si, S in enumerate(F["sentences"]):
        for obj, to in S.get("give", []):
            if obj not in GIVE:
                log.append("GIVE: no builder for '%s' (known: %s)" % (obj, ", ".join(GIVE))); continue
            a, b = S["words"]; who = S.get("subject") or "hero"; t1 = words[b]["e"]
            toks_ = [re.sub(r"[^a-z']", "", w["w"].lower()) for w in words[a:b + 1]]
            # the thing shows on its own word or on "picks / takes / wraps" (else at the line's start) ...
            k0 = next((i for i, w in enumerate(toks_) if w.startswith(obj) or w in ("picks", "takes", "wraps", "pulls", "lets", "drops")), 0)
            t0 = words[a + k0]["s"] - (.1 if k0 else 0)
            # ... and changes hands on the LAST giving verb ("holds it out to him", "presses", "puts", "gives", "ties", "hands")
            kv = [i for i, w in enumerate(toks_) if w in ("holds", "presses", "puts", "gives", "gave", "give", "ties", "hands", "throws", "slides", "pushes", "lets", "drops", "falls", "lands")]
            tm = round(min(t1 - .5, max(t0 + .9, words[a + kv[-1]]["s"] + .35 if kv else t0 + .6 * (t1 - t0))), 2)
            sc_ = {"loaf": 1.5, "bread": 1.5, "coat": 1.1, "scarf": 1.3, "box": 1.5}.get(obj, 2.0)     # small things larger, so they read on a phone
            item = lambda w, f0, f1, ang=-80, hand="R": {"_interact": True, "who": w, "obj": obj, "module": "sets/tools3d.js", "builder": GIVE[obj], "grip": "raise",
                                               "hand": hand, "when": "always", "scale": sc_, "f0": {"s": round(f0, 2)}, "f1": {"s": round(f1, 2)}, "angle": ang}
            p = stage_of(who, t0)
            if to not in F["cast"] or to == who:          # dropped (or shown and kept): the giver alone
                F["held3d"].append(item(who, t0 + .15, tm if to not in F["cast"] else t1 + .8))
                F["acts"].append({"_interact": True, "who": who, "at": {"s": round(t0 + .1, 2)}, "pose": "hold_out"})
                F["acts"].append({"_interact": True, "who": who, "at": {"s": round(tm + .3, 2)}, "pose": "stand"})
                if to not in F["cast"]:
                    F["fx"].append({"_interact": True, "at": {"s": round(tm + .15, 2)}, "kind": "hit dust", "on": who, "s": .6})
                log.append("%5.2f s  GIVE %s %s -> %s" % (tm, who, obj, to)); continue
            q = stage_of(to, t0)
            if not p or not q:
                continue
            side = 1 if q[0] >= p[0] else -1                 # the taker comes in on the side it already stands
            near = [round(p[0] + side * 1.15, 3), p[1], q[2] if len(q) > 2 else p[2]]    # side by side at the same depth: neither hides the other
            hg, ht = ("L", "R") if side > 0 else ("R", "L")      # cards face the lens: a figure's own L hand is on screen-right - each reaches with the hand nearer the other
            F["acts"].append({"_interact": True, "who": to, "at": {"s": round(max(t0 - .05, tm - 1.6), 2)}, "pos": near, "dir": -side, "view": "34", "walk": True, "move_s": 1.1})
            F["acts"].append({"_interact": True, "who": who, "at": {"s": round(t0 + .05, 2)}, "dir": side, "view": "34", "pose": "hold_out"})
            F["acts"].append({"_interact": True, "who": to, "at": {"s": round(tm - .5, 2)}, "pose": "hold_out", "face": "delight"})
            F["acts"].append({"_interact": True, "who": who, "at": {"s": round(tm + .45, 2)}, "pose": "stand"})
            F["acts"].append({"_interact": True, "who": to, "at": {"s": round(tm + .9, 2)}, "pose": "hold_out"})
            F["held3d"].append(item(who, t0 + .1, tm, hand=hg))
            F["held3d"].append({**item(to, tm, t1 + 1.2, hand=ht), "from": who, "from_hand": hg, "pass_f": 12})
            F["fx"].append({"_interact": True, "at": {"s": round(tm + .4, 2)}, "kind": "glint", "on": to, "s": .5})
            frame_work(who, obj, t0, t1)
            for st_ in (x for T in F["takes"] for x in T["stations"] if x.get("_interact") and x.get("subject") == who and abs((x["at"]["s"] if isinstance(x["at"], dict) else 0) - t0) < 1.5):
                st_["shows"] = list(dict.fromkeys(st_.get("shows", []) + [to]))       # a two-shot: both hands are the picture
                mx = round((p[0] + near[0]) / 2, 3); hh = max(F["cast"][who].get("height", 1.7), F["cast"][to].get("height", 1.7))
                st_["pos"], st_["aim"], st_["framing"] = [mx, round(p[1] - 2.9, 3), round(hh * .72, 3)], [mx, p[1], round(hh * .55, 3)], "M"   # a level two-shot from the front: both figures, both hands
            log.append("%5.2f s  GIVE %s %s -> %s (handover at %.2f s)" % (t0, who, obj, to, tm))

    # the competitor puts 1-2 effects in 10 s, on the action word: keep the tool hits, then the rest only 4.5 s apart
    ts = lambda e: e["at"]["s"] if isinstance(e["at"], dict) else e["at"] / FPS
    rank = lambda e: 0 if (e.get("_interact") and e.get("kind") not in ("paper", "ink x2")) else 1 if e.get("_interact") else 2
    keep = []
    for e in sorted(F["fx"], key=lambda e: (rank(e), ts(e))):
        if all(abs(ts(e) - ts(k)) >= 4.5 for k in keep) or (rank(e) == 0 and all(abs(ts(e) - ts(k)) >= 2.0 for k in keep)):
            keep.append(e)
    F["fx"] = sorted(keep, key=ts)
    F["acts"].sort(key=lambda x: (x["at"]["s"] if isinstance(x["at"], dict) else x["at"] / FPS))
    json.dump(F, open(fp, "w"), indent=1)
    r = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "film_plan.py"), "check", fp], capture_output=True, text=True)
    print("interact: re-baked the plan -> " + next((l.strip() for l in (r.stdout or "").splitlines() if l.strip().startswith("RESULT")), "no RESULT line"))
    print("interact: %d tool beats, %d effects" % (sum(1 for h in F["held3d"] if h.get("_interact")), sum(1 for e in F["fx"] if e.get("_interact"))))
    print("\n".join(log))


if __name__ == "__main__":
    main(sys.argv[1])
