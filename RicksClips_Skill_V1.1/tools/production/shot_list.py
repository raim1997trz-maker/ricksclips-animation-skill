"""SHOT LIST - the scene production document, one row per composition as it plays on screen.

    python3 tools/production/shot_list.py episodes/<slug>

12 fields per shot: timestamp, narrative purpose, location, environment details, character action, props, camera angle
(class + measured pitch / height / lens), camera movement, lighting, animation (environment + characters), sound
effects, transition. Everything is read back from the built episode (baked camera, baked performance, set layouts,
film.json), so the document describes what will actually render. Writes production/shot_list.md and .json.
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import load_episode, shots, shot_class, movement, cam_angles, state_at   # noqa: E402

PURPOSE = {"establishing": "establish where and when we are", "aerial": "show the whole place from above, then descend into it",
           "insert": "make the story object read", "POV": "see the object through the character's eyes", "OTS": "put the listener in the frame, the speaker over the shoulder",
           "wide": "the character inside the world", "medium": "the line and the face, with the room behind", "close": "the reaction",
           "low-angle": "make the character powerful", "high-angle": "make the character small / trapped"}


def _t(at, fps):
    return at["s"] if isinstance(at, dict) else (at or 0) / fps


def run(ep):
    film, cam, perf, layouts = load_episode(ep)
    fps = cam.get("fps", film.get("fps", 30))
    words = json.load(open(os.path.join(ep, "voice", "words.json")))
    cast = film.get("cast", {})
    S = shots(cam, fps)
    takes = {t["id"]: sorted(t["stations"], key=lambda s: s["at"]["s"] if isinstance(s["at"], dict) else -1) for t in film.get("takes", [])}
    sents = []
    for s in film.get("sentences", []):
        w0, w1 = s["words"]; sents.append((words[w0]["s"], words[w1]["e"], s))
    sounds = [(_t(x["at"], fps), x["name"]) for x in film.get("sound", [])]
    trans = [(x["at"] / fps if not isinstance(x["at"], dict) else x["at"]["s"], x) for x in film.get("transitions", [])]
    rows = []
    for s in S:
        st = takes.get(s["take"], []); k = s["station"]
        if 0 <= k < len(st) and st[k].get("shot"):
            s["mid"] = dict(s["mid"], shot=st[k]["shot"])
        cls = shot_class(s, cast); mv = movement(s)
        pitch, _yaw, dist = cam_angles(s["mid"])
        sent = next((x[2] for x in sents if x[0] - 0.3 <= s["t0"] < x[1] + 0.3), None) or next((x[2] for x in sents if x[0] <= (s["t0"] + s["t1"]) / 2 <= x[1] + .5), None)
        L = layouts.get(s["place"], {}); pl = film["places"].get(s["place"], {})
        z = L.get("zones") or {}
        env = "%s, %s light; FG: %s | MG: %s | BG: %s" % (L.get("kind"), pl.get("light"), ", ".join(z.get("FG", [])) or "-", ", ".join(z.get("MG", [])) or "-", ", ".join(z.get("BG", [])) or "-")
        acts = []
        for who in cast:
            stt = state_at(perf, who, (s["f0"] + s["f1"]) // 2)
            if stt and stt.get("visible", True) and who in (s["shows"] or []) + [s["subject"]]:
                bits = [str(stt.get("pose", "stand"))]
                if stt.get("prop"):
                    bits.append("holds " + str(stt["prop"]))
                acts.append("%s: %s" % (who, ", ".join(bits)))
        props = [x for x in (s["shows"] or []) if x not in cast]
        lo = pl.get("light_over") or {}
        light = "%s preset" % pl.get("light")
        if lo.get("rim"):
            light += "; key dir %s, fill %s %.2f, rim %s %.2f, fog %s" % (lo.get("dir"), lo["fill"]["color"], lo["fill"]["i"], lo["rim"]["color"], lo["rim"]["i"], lo.get("fog"))
        amb = sorted({a["type"] for a in L.get("ambient", [])})
        sfx = [n for t, n in sounds if s["t0"] - 0.05 <= t < s["t1"]]
        tr = next((x for t, x in trans if abs(t - s["t0"]) < 0.6), None)
        rows.append(dict(n=len(rows) + 1, time="%05.2f-%05.2f" % (s["t0"], s["t1"]), dur=s["dur"],
                         purpose=PURPOSE.get(cls.split()[0], PURPOSE.get(cls, "")) + (" - \"%s\"" % sent["text"][:70] if sent else ""),
                         location="%s (%s)" % (s["place"], L.get("kind")), environment=env, action="; ".join(acts) or "no character: the place / object carries the beat",
                         props=", ".join(props) or "-", angle="%s; pitch %+.0f deg, camera %.2f m high, %.1f m away, %d mm" % (cls, pitch, s["mid"]["pos"][2], dist, round(s["mid"].get("lens", 24))),
                         movement=mv, lighting=light, animation="env: %s; cast: %s" % (", ".join(amb) or "-", "posed + blinks, lip sync" if acts else "-"),
                         sfx=", ".join(sfx) or "-", transition=("%s in" % tr["kind"]) if tr else ("cut in" if s["cut_in"] and s["i"] else "camera move (no cut)" if s["i"] else "open")))
    od = os.path.join(ep, "production"); os.makedirs(od, exist_ok=True)
    json.dump(rows, open(os.path.join(od, "shot_list.json"), "w"), indent=1, ensure_ascii=False)
    keys = ["n", "time", "purpose", "location", "environment", "action", "props", "angle", "movement", "lighting", "animation", "sfx", "transition"]
    md = ["# Shot list: %s" % film.get("title", os.path.basename(ep)), "", "%d compositions, %.1f s. Read back from the built episode (baked camera and performance)." % (len(rows), len(cam["frames"]) / fps), "",
          "| # | time (s) | purpose | location | environment | action | props | angle | movement | lighting | animation | SFX | transition |",
          "|" + "---|" * len(keys)]
    for r in rows:
        md.append("| " + " | ".join(str(r[k]).replace("|", "/") for k in keys) + " |")
    open(os.path.join(od, "shot_list.md"), "w").write("\n".join(md) + "\n")
    return rows


if __name__ == "__main__":
    r = run(os.path.abspath(sys.argv[1]))
    print("shot_list: %d compositions -> %s" % (len(r), os.path.join(sys.argv[1], "production", "shot_list.md")))
