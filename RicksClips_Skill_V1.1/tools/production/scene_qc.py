"""SCENE QC: inspect every shot of a planned film BEFORE the render and reject what makes a film character-centred
and repetitive. Reads film.json, out/plan/camera_baked.json, performance_baked.json and the set layouts.

    python tools/production/scene_qc.py episodes/<slug> [--stills] [--json]

Writes episodes/<slug>/production/qc_report.md (+ .json). Exit code 1 when a FAIL is left.

Targets come from the four hand-annotated reference shorts (competitor_analysis/annotations, reports/*.md) where they
were measured, and from the environment-first brief where they were not (marked [brief]):
  visual zones per 60 s ............. 5-7 [brief]; references 5-8 places
  shot length ....................... median 2-4 s [brief]; references 2.2-3.7 boundaries / 10 s
  distinct shot classes ............. >= 6 of establishing, aerial, wide, medium, close, insert, low, high, OTS, POV
  repeated compositions ............. 0: two shots in one set whose camera is within 0.6 m and looks the same way (+-12 deg)
  character-dominant time ........... <= 45 % of the film in medium/close on a character [brief: environment-first]
  dead-centre character ............. <= 60 % of character shots with the face within 8 % of the frame centre
  set density ....................... >= 12 dressed objects per place; FG, MG and BG layers all present
  floating props .................... 0 (an object above the floor needs a support under it or a wall behind it)
  period objects .................... 0 objects from after the story's era
  static characters ................. >= 50 % of lines: the speaker walks, handles a prop or does a physical action
  living world ...................... >= 2 animated environment elements per place
  lighting .......................... no two locations with the same light design
  empty backgrounds (--stills) ...... background edge density >= the 10th percentile of the reference frames
"""
import argparse, glob, json, math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import load_episode, shots, shot_class, movement, project, state_at, cam_angles, sub, dot   # noqa: E402

# objects that hang on a wall or from the ceiling, or stand on the floor by design (never "floating")
WALL_OR_CEILING = {"sign", "poster", "wall_shelf", "pendant_lamp", "chandelier", "banner", "cell_window", "tall_window", "clock",
                   "blackboard", "hole_map", "pipes", "bars", "chains", "torch_post", "lamp", "tricolor"}
FLOOR_WITH_TOP = {"side_table", "table", "counter", "desk", "map_table", "lab_bench", "stall"}   # their z is the height of the top
SUPPORTS = {"side_table", "table", "counter", "desk", "shelf", "lab_bench", "stall", "map_table", "bench", "cupboard", "crate", "barrel", "trough", "wall_shelf"}
# built-in dressing of sets that build their own world (counted as objects; read from place_kit.js)
BUILTIN = {"picnic": 30, "fruit": 30, "breakfast": 30, "bloomfield": 30, "uvflower": 30, "flowers": 30, "entrance": 30, "hive": 30, "antarctica": 30, "iceland": 30, "jurassic": 30, "beach": 30, "runway": 30, "stage": 30, "clinic": 30, "kebab": 30, "bedroom": 30, "underwater": 30, "meadow": 30, "yard": 30, "solicitor": 30, "nhm": 30, "sussex": 30, "lab1953": 30, "gallery": 30, "geosoc": 30, "workroom": 30, "gravelpit": 24, "telegraph": 30, "carriage": 20, "anchorage": 20, "engine": 30, "deck": 40, "harbour": 30, "cabin": 14, "costumier": 30, "wireless": 22, "press": 18, "battlefield": 14, "camp": 12, "snowfield": 8, "tent": 9, "sky": 6, "gunner": 6, "airfield": 10, "warroom": 6,
           "palace": 6, "prison": 5, "ward": 4, "graveyard": 4, "village": 3, "street": 4, "hospital": 4}
# layers the set code itself builds across the stage (era1910.js): the anchorage's pinnace runs from under the lens to 7 m out
# (gunwale, thwarts, crew = FG/MG); the carriage's seat bays and tables repeat every 1.6 m down the compartment
BUILTIN_LAYERS = {"picnic": ("FG", "MG"), "fruit": ("FG", "MG"), "breakfast": ("FG", "MG"), "bloomfield": ("FG", "MG"), "uvflower": ("FG", "MG"), "flowers": ("FG", "MG"), "entrance": ("FG", "MG"), "hive": ("FG", "MG"), "antarctica": ("FG", "MG"), "iceland": ("FG", "MG"), "jurassic": ("FG", "MG"), "beach": ("FG", "MG"), "runway": ("FG", "MG"), "stage": ("FG", "MG"), "clinic": ("FG", "MG"), "kebab": ("FG", "MG"), "bedroom": ("FG", "MG"), "underwater": ("FG", "MG"), "meadow": ("FG", "MG"), "yard": ("FG", "MG"), "solicitor": ("FG", "MG"), "nhm": ("FG", "MG"), "sussex": ("FG", "MG"), "lab1953": ("FG", "MG"), "gallery": ("FG", "MG"), "geosoc": ("FG", "MG"), "workroom": ("FG", "MG"), "gravelpit": ("FG", "MG"), "anchorage": ("FG", "MG"), "carriage": ("FG", "MG"), "engine": ("FG", "MG"), "telegraph": ("MG",)}
BUILTIN_ANIM = {"picnic": 3, "fruit": 3, "breakfast": 3, "bloomfield": 3, "uvflower": 3, "flowers": 3, "entrance": 3, "hive": 3, "antarctica": 3, "iceland": 3, "jurassic": 3, "beach": 3, "runway": 3, "stage": 3, "clinic": 3, "kebab": 3, "bedroom": 3, "underwater": 3, "meadow": 3, "yard": 3, "solicitor": 3, "nhm": 3, "sussex": 3, "lab1953": 3, "gallery": 3, "geosoc": 3, "workroom": 3, "gravelpit": 3, "telegraph": 3, "carriage": 3, "anchorage": 3, "engine": 3, "deck": 2, "harbour": 3, "wireless": 1, "press": 3, "battlefield": 4, "camp": 3, "snowfield": 2, "sky": 3, "gunner": 2, "airfield": 1}
# first year each object kind could appear in a story (ERA check); None = timeless
INVENTED = {"telephone": 1876, "switchboard": 1878, "radio": 1920, "bomber": 1915, "control_tower": 1920, "hangar": 1910,
            "runway_lights": 1930, "windsock": 1910, "fuel_drums": 1900, "searchlight": 1880, "tin_cans": 1810, "can_bayonet": 1810,
            "microscope": 1670, "dynamite": 1867, "popcorn": 1890, "toilet": 1850, "s_trap": 1775, "petri_dish": 1887,
            "pendant_lamp": 1880, "chocolate": 1850, "holed_panel": 1940, "machine": 1850, "lab_bench": 1800, "boiling_bottles": 1795}
INTERACT_POSES = ("inspect", "hold", "write", "eat", "build", "push", "point", "bend", "crouch", "walk", "run", "drink", "sit",
                  "lean", "clap", "cheer", "celebrate", "hammer", "carry", "open", "lift", "grab", "m:")


def era_of(film, script_text=""):
    """the story's year from the words of the script: '1792', 'seventeen ninety two', 'the seventeen hundreds'"""
    import re
    txt = (script_text or " ".join(s.get("text", "") for s in film.get("sentences", []))).lower()
    yrs = [int(y) for y in re.findall(r"\b(1[5-9]\d\d)\b", txt)]
    tens = {"seventeen": 1700, "eighteen": 1800, "sixteen": 1600, "nineteen": 1900}
    for w, base in tens.items():
        for m in re.finditer(w + r"\s+(hundreds|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)?(\s+(one|two|three|four|five|six|seven|eight|nine))?", txt):
            dec = {"hundreds": 0, None: 0, "ten": 10, "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90}[m.group(1)]
            one = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"].index(m.group(3)) if m.group(3) else 0
            yrs.append(base + dec + one)
    return max(yrs) if yrs else None


def gate(rows, group, name, value, ok, warn, target, fix=""):
    st = "PASS" if ok else ("WARN" if warn else "FAIL")
    rows.append(dict(group=group, name=name, value=value, status=st, target=target, fix=fix if st != "PASS" else ""))


def edge_density_bg(png):
    import cv2, numpy as np
    im = cv2.imread(png, cv2.IMREAD_GRAYSCALE)
    if im is None:
        return None
    h = im.shape[0]
    e = cv2.Canny(cv2.GaussianBlur(im, (3, 3), 0), 60, 140)
    return float((e[: int(h * 0.42)] > 0).mean())      # the top 42 %: what is behind the faces (captions sit lower)


def reference_bg_density():
    """10th percentile of the same measure on the reference frames (competitor_analysis/extracted_frames)"""
    import numpy as np
    root = os.environ.get("REF_FRAMES", "/home/user/competitor_analysis/extracted_frames")   # frames of the reference shorts (video_0*/sec_*.jpg)
    vals = []
    for p in sorted(glob.glob(os.path.join(root, "video_0*", "sec_*.jpg")))[::3]:
        v = edge_density_bg(p)
        if v is not None:
            vals.append(v)
    return (float(np.percentile(vals, 10)), float(np.median(vals)), len(vals)) if vals else (None, None, 0)


def run(ep, stills=False, script_text=""):
    film, cam, perf, layouts = load_episode(ep)
    fps = cam.get("fps", film.get("fps", 30)); n = len(cam["frames"]); dur = n / fps
    cast = film.get("cast", {}); heights = {k: (v.get("height", 1.7) if isinstance(v, dict) else 1.7) for k, v in cast.items()}
    S = shots(cam, fps)
    takes = {t["id"]: sorted(t["stations"], key=lambda s: s["at"]["s"] if isinstance(s["at"], dict) else s["at"] / fps) for t in film.get("takes", [])}
    for s in S:
        st = takes.get(s["take"], []); k = s["station"]
        if 0 <= k < len(st) and st[k].get("shot"):
            s["mid"] = dict(s["mid"], shot=st[k]["shot"])
        s["cls"] = shot_class(s, cast); s["move"] = movement(s)
    rows = []

    # ---------------- zones and places
    locs = {}
    for nm, L in layouts.items():
        locs.setdefault((L.get("kind"), film["places"][nm].get("light")), []).append(nm)
    kinds = sorted({L.get("kind") for L in layouts.values()})
    zones = len(locs)
    gate(rows, "world", "distinct visual zones (place kind x light)", zones, 5 <= zones <= 9 or dur < 40, zones >= 4,
         "5-7 per 60 s [brief]; references 5-8 places", "split a long place into zones (other side of the room, outside the door, from above)")
    # ---------------- shot rhythm and variety
    durs = sorted(s["dur"] for s in S); med = durs[len(durs) // 2] if durs else 0
    gate(rows, "camera", "median composition length, s", med, 2.0 <= med <= 4.0, 1.5 <= med <= 5.0, "2-4 s [brief]; refs 2.2-3.7 boundaries/10 s",
         "change the composition inside long lines (another angle, a move, an insert)")
    long_ = [s for s in S if s["dur"] > 6.0]
    gate(rows, "camera", "compositions held longer than 6 s", len(long_), not long_, len(long_) <= 2, "0", "break: " + ", ".join("%.1f-%.1f s" % (s["t0"], s["t1"]) for s in long_[:5]))
    classes = sorted({s["cls"].split()[0] if s["cls"].startswith(("low", "high")) else s["cls"] for s in S})
    gate(rows, "camera", "distinct shot classes", "%d: %s" % (len(classes), ", ".join(classes)), len(classes) >= 6, len(classes) >= 4,
         ">= 6 of establishing, aerial, wide, medium, close, insert, low/high angle, OTS, POV", "the Cinematographer adds aerial, low/high angle, OTS and POV")
    moves = sorted({s["move"] for s in S})
    gate(rows, "camera", "distinct camera moves", "%d: %s" % (len(moves), ", ".join(moves)), len(moves) >= 5, len(moves) >= 3,
         ">= 5 of dolly in/out, tracking, orbit, crane, pan/tilt, static", "")
    rep = []
    for a in range(len(S)):
        for b in range(a + 1, len(S)):
            A, B = S[a]["mid"], S[b]["mid"]
            if film["places"][S[a]["place"]].get("set") != film["places"][S[b]["place"]].get("set") or S[a]["framing"] != S[b]["framing"]:
                continue
            d = math.dist(A["pos"], B["pos"]); pa, ya, _ = cam_angles(A); pb, yb, _ = cam_angles(B)
            if d < 0.6 and abs(((ya - yb + 180) % 360) - 180) < 12 and abs(pa - pb) < 12:
                rep.append((S[a]["t0"], S[b]["t0"]))
    gate(rows, "camera", "repeated compositions (same set, camera within 0.6 m, same direction)", len(rep), not rep, len(rep) <= 2, "0",
         "; ".join("%.1f s = %.1f s" % r for r in rep[:6]))
    run_ = mx = 1
    for x, y in zip(S, S[1:]):
        run_ = run_ + 1 if (x["cls"], x["subject"]) == (y["cls"], y["subject"]) else 1; mx = max(mx, run_)
    gate(rows, "camera", "same shot class on the same subject in a row", mx, mx <= 2, mx <= 3, "<= 2", "")
    # ---------------- character dominance and centring
    charf = [c for c in cam["frames"] if c["subject"] in cast]
    dom = 100.0 * sum(1 for c in cam["frames"] if c["subject"] in cast and c["framing"] in ("M", "C")) / n
    gate(rows, "story", "character-dominant time (medium/close on a character), %", round(dom), dom <= 45, dom <= 60, "<= 45 [brief: the world tells the story]",
         "open lines on the place or the object, keep the character smaller in a dressed frame")
    cen = tot = 0
    for c in charf[::3]:
        stt = state_at(perf, c["subject"], c["f"])
        if not stt:
            continue
        p = list(stt["pos"]); p[2] += heights.get(c["subject"], 1.7) * 0.85
        q = project(c, p)
        if q and 0 <= q[0] <= 1 and 0 <= q[1] <= 1:
            tot += 1; cen += abs(q[0] - 0.5) < 0.08
    cp = 100.0 * cen / max(1, tot)
    gate(rows, "camera", "character shots with the face dead centre, %", round(cp), cp <= 60, cp <= 80, "<= 60: use thirds, let the place share the frame",
         "the Cinematographer offsets the aim so the face sits on a third")
    # ---------------- environment: density, layers, floating, period
    era = era_of(film, script_text)
    dens, layer_miss, floating, anach, anim = {}, [], [], [], {}
    for nm, L in layouts.items():
        F = L.get("furniture", []); kind = L.get("kind")
        cnt = len(F) + BUILTIN.get(kind, 0) + sum(int(f.get("n", 1)) - 1 for f in F if f.get("kind") in ("clutter",))
        dens[nm] = cnt
        ys = [f["at"][1] for f in F if "at" in f]
        lay = {"FG": any(y < 0.6 for y in ys), "MG": any(0.6 <= y <= 2.6 for y in ys), "BG": any(y > 2.6 for y in ys) or kind in BUILTIN}
        miss = [k for k, v in lay.items() if not v and k not in BUILTIN_LAYERS.get(kind, ())]
        if miss:
            layer_miss.append("%s(%s): no %s" % (nm, kind, "/".join(miss)))
        sup = [f for f in F if f.get("kind") in SUPPORTS]
        for f in F:
            z = f.get("z", 0) or 0
            if z > 0.12 and f.get("kind") not in WALL_OR_CEILING and f.get("kind") not in FLOOR_WITH_TOP and not any(math.dist(f["at"], g["at"]) < 0.4 for g in sup if g is not f):
                floating.append("%s: %s at z=%.2f" % (nm, f.get("kind"), z))
            yr = INVENTED.get(f.get("kind"))
            if era and yr and yr > era:
                anach.append("%s: %s (from %d, story %d)" % (nm, f.get("kind"), yr, era))
        anim[nm] = len(L.get("ambient", [])) + BUILTIN_ANIM.get(kind, 0)
    thin = {k: v for k, v in dens.items() if v < 12}
    gate(rows, "world", "places with fewer than 12 dressed objects", "%d of %d %s" % (len(thin), len(dens), dict(sorted(thin.items()))), not thin, len(thin) <= len(dens) // 3,
         ">= 12 per place", "the Environment Director dresses every zone")
    gate(rows, "world", "places missing a foreground, middle or background layer", len(layer_miss), not layer_miss, len(layer_miss) <= 1, "0", "; ".join(layer_miss[:6]))
    gate(rows, "world", "floating props", len(floating), not floating, False, "0", "; ".join(floating[:6]))
    gate(rows, "world", "objects from after the story's era (%s)" % (era or "unknown"), len(anach), not anach, False, "0", "; ".join(anach[:6]))
    dead = [k for k, v in anim.items() if v < 2]
    gate(rows, "world", "places with fewer than 2 animated environment elements", "%d of %d" % (len(dead), len(anim)), not dead, len(dead) <= len(anim) // 3,
         ">= 2 per place (dust, smoke, flames, leaves, cloth, clouds...)", ", ".join(dead))
    lights = {}
    for nm, pl in film.get("places", {}).items():
        key = json.dumps([pl.get("light"), pl.get("light_over", {})], sort_keys=True)
        lights.setdefault(key, set()).add(layouts.get(nm, {}).get("kind"))
    shared = [sorted(v) for v in lights.values() if len(v) > 1]
    gate(rows, "world", "light designs shared by different locations", len(shared), not shared, len(shared) <= 2, "0: every location has its own key, fill, rim and atmosphere",
         "; ".join("/".join(x) for x in shared[:5]))
    # ---------------- characters act in the world
    act_ok = 0; sents = film.get("sentences", [])
    words = film.get("_words") or json.load(open(os.path.join(ep, "voice", "words.json")))
    for s in sents:
        w0, w1 = s["words"]; a = int(words[w0]["s"] * fps); b = int(words[w1]["e"] * fps); who = s.get("subject")
        p0 = state_at(perf, who, a); p1 = state_at(perf, who, b)
        moved = p0 and p1 and math.dist(p0["pos"][:2], p1["pos"][:2]) > 0.3
        busy = False
        for f in range(a, b + 1, 6):
            stt = state_at(perf, who, f)
            if stt and (stt.get("prop") or stt.get("hand") or any(k in str(stt.get("pose", "")) for k in INTERACT_POSES)):
                busy = True; break
        act_ok += bool(moved or busy)
    ap = 100.0 * act_ok / max(1, len(sents))
    gate(rows, "story", "lines where the speaker walks, handles a prop or acts physically, %", round(ap), ap >= 50, ap >= 30, ">= 50",
         "give the line a !action that touches the set (open, carry, drink, sit, inspect)")
    # ---------------- stills: empty backgrounds
    stills_rows = []
    if stills:
        ref10, refmed, nref = reference_bg_density()
        if not ref10:
            print("scene_qc: no reference frames (set REF_FRAMES) - the empty-background check is reported as WARN, not measured")
        out = os.path.join(ep, "production", "stills"); os.makedirs(out, exist_ok=True)
        frames = [str((s["f0"] + s["f1"]) // 2) for s in S]
        repo = os.path.dirname(os.path.dirname(HERE))
        subprocess.run(["node", os.path.join(repo, "templates", "threejs_film", "render.mjs"), os.path.join(ep, "film.json"), "--frames", ",".join(frames),
                        "--stills-dir", out, "--scale", ".35", "--tmp", os.path.join(out, "_tmp")], capture_output=True)
        empty = []
        for s, f in zip(S, frames):
            v = edge_density_bg(os.path.join(out, "f_%05d.png" % int(f)))
            s["bg_density"] = v
            if v is not None and ref10 and v < ref10:
                empty.append("%.1f s %s" % (s["t0"], s["cls"]))
        gate(rows, "world", "shots with an empty background (edge density < reference p10 %.3f, n=%d)" % (ref10 or 0, nref),
             "%d of %d" % (len(empty), len(S)) if ref10 else "not measured", bool(ref10) and len(empty) <= len(S) // 10, len(empty) <= len(S) // 4, "<= 10 % of shots", "; ".join(empty[:8]))
    res = dict(episode=os.path.basename(ep), duration_s=round(dur, 1), shots=len(S), era=era, gates=rows,
               shot_table=[{k: v for k, v in s.items() if k not in ("start", "mid", "end")} for s in S], density=dens, animated=anim)
    od = os.path.join(ep, "production"); os.makedirs(od, exist_ok=True)
    json.dump(res, open(os.path.join(od, "qc_report.json"), "w"), indent=1, ensure_ascii=False)
    md = ["# Scene QC: %s" % os.path.basename(ep), "", "%d compositions in %.1f s; story era: %s" % (len(S), dur, era or "unknown"), "",
          "| status | group | check | value | target | fix |", "|---|---|---|---|---|---|"]
    md += ["| %s | %s | %s | %s | %s | %s |" % (r["status"], r["group"], r["name"], r["value"], r["target"], r["fix"]) for r in rows]
    nf = sum(r["status"] == "FAIL" for r in rows); nw = sum(r["status"] == "WARN" for r in rows)
    md += ["", "RESULT: %d FAIL, %d WARN of %d checks" % (nf, nw, len(rows))]
    open(os.path.join(od, "qc_report.md"), "w").write("\n".join(md) + "\n")
    return res, nf, nw


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("episode"); ap.add_argument("--stills", action="store_true"); ap.add_argument("--script")
    a = ap.parse_args()
    res, nf, nw = run(os.path.abspath(a.episode), a.stills, open(a.script).read() if a.script else "")
    for r in res["gates"]:
        print("  %-4s %-6s %-70s %s" % (r["status"], r["group"], r["name"][:70], r["value"]))
    print("RESULT: %d FAIL, %d WARN of %d checks -> %s" % (nf, nw, len(res["gates"]), os.path.join(a.episode, "production", "qc_report.md")))
    sys.exit(1 if nf else 0)
