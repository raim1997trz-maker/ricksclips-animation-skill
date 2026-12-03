"""PROP AND ASSET DESIGNER - the inventory of every object in every set, with its job in the story.

    python3 tools/production/prop_designer.py episodes/<slug>        (voice_to_episode.py runs it after the build)

Reads the saved set layouts (sets/set_*.js) and film.json, and writes production/prop_inventory.md / .json with, per object:
name, description, dimensions (m), materials, colour, location + zone (FG/MG/BG), story purpose, animation needs and
continuity needs. Then it checks: no floating props (everything stands on the floor, a support, a wall or a ceiling),
nothing from after the story's era, and no two floor objects standing inside each other.
Exit 1 if a check fails.
"""
import json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import load_episode   # noqa: E402
from scene_qc import WALL_OR_CEILING, FLOOR_WITH_TOP, SUPPORTS, INVENTED, era_of   # noqa: E402

# kind: (description, [w, d, h] m, materials, colour)
INFO = {
    "throne": ("carved royal throne on a dais", [1.2, 1.0, 2.0], "gilded wood, red velvet", "#b08a3f / #8f2f3f"),
    "carpet_runner": ("red carpet from the door to the throne", [1.4, 6, .01], "wool", "#8f2f3f"),
    "chandelier": ("ring chandelier of six candles on a chain", [1.0, 1.0, .5], "brass, wax", "#d8a93a"),
    "column": ("stone column", [.6, .6, 4.5], "marble", "#d9cdb8"), "banner": ("royal banner on a gilt rod", [1.2, .06, 1.9], "silk, brass", "#2a3f8a"),
    "tall_window": ("tall arched window", [1.4, .1, 3.0], "glass, painted wood", "#fff1d6"),
    "side_table": ("small round side table", [.5, .5, .86], "turned wood", "#7a5a3e"), "table": ("dining table", [1.6, .9, .78], "oak", "#8a6a48"),
    "chair": ("high-backed chair", [.5, .5, 1.0], "wood, leather", "#7a5a3e"), "plant": ("potted orange tree", [.6, .6, 1.3], "terracotta, leaves", "#4e7a3e"),
    "candle": ("tallow candle in a holder", [.06, .06, .25], "wax, brass", "#f2ead2"), "clock": ("wall clock", [.5, .1, .6], "wood, brass", "#7a5a3e"),
    "wall_shelf": ("wall shelf with jars and books", [1.4, .3, .5], "pine", "#7a5a3e"), "book_stack": ("stack of bound books", [.3, .22, .2], "leather, paper", "#5a3a2a"),
    "bread": ("loaves of bread", [.4, .25, .15], "bread", "#c98a4a"), "bottle": ("glass bottle", [.08, .08, .3], "glass", "#2f5a3a"),
    "coffee_set": ("copper coffee pot and two cups of black coffee", [.4, .25, .3], "copper, porcelain", "#b8743a / #f4efe6"),
    "tea_set": ("porcelain teapot and two cups of tea", [.36, .25, .25], "porcelain", "#f4efe6"),
    "straw": ("heap of straw bedding", [1.4, 1.0, .2], "straw", "#c9a84a"), "bucket": ("wooden bucket", [.4, .4, .32], "oak staves, iron band", "#6a4a2a"),
    "bench": ("plank bench", [1.4, .35, .45], "wood", "#6a4a2a"), "chains": ("wall chains with shackles", [.2, .1, 1.2], "iron", "#4a4a52"),
    "bars": ("iron cell bars", [3.0, .1, 2.6], "iron", "#3a3a40"), "cell_window": ("small barred cell window", [.6, .1, .5], "stone, iron", "#9a9aa8"),
    "torch_post": ("burning torch on a pole", [.1, .1, 2.1], "wood, pitch", "#5a3e28"), "crate": ("wooden crate", [.6, .6, .55], "pine", "#8a6a48"),
    "hospital_bed": ("iron hospital cot with linen", [.9, 2.0, .6], "iron, linen", "#e8e8e0"), "screen": ("cloth ward screen", [1.4, .1, 1.7], "linen, wood", "#e8e2cf"),
    "basin": ("wash basin with soap and towel", [.5, .4, .2], "pewter, linen", "#b8b8b8"), "pendant_lamp": ("electric pendant lamp", [.5, .5, .3], "steel", "#2f3a46"),
    "tombstone": ("headstone", [.7, .2, 1.0], "granite", "#8a8a8a"), "iron_fence": ("wrought iron cemetery fence", [20, .1, 1.4], "iron", "#2a2a2e"),
    "bare_tree": ("leafless autumn tree", [2.5, 2.5, 4.0], "bark", "#3a2e26"), "spade": ("grave-digger's spade", [.3, .1, 1.3], "wood, iron", "#6a4a2a"),
    "sack": ("tied sack", [.6, .6, .8], "burlap", "#b89a6a"), "sacks": ("pile of sacks", [1.0, .8, .6], "burlap", "#b89a6a"),
    "broken_cart": ("tipped farm cart", [1.4, 2.4, 1.0], "wood, iron", "#5a4030"), "fence": ("split-rail fence", [3.0, .1, 1.0], "wood", "#6a4a2a"),
    "barrel": ("oak barrel", [.6, .6, .8], "oak, iron", "#7a5432"), "stall": ("market stall with awning", [2.0, 1.0, 2.2], "wood, canvas", "#a8473e"),
    "lantern_post": ("oil street lantern on a post", [.6, .2, 2.6], "wood, iron, glass", "#3a2c22"), "lamp": ("globe street lamp", [.3, .3, 2.9], "steel, glass", "#6d7b8a"),
    "sign": ("painted sign board", [1.7, .06, .6], "painted wood", "per text"), "clutter": ("small clutter (pots, rags, tools)", [.8, .5, .3], "mixed", "mixed"),
    "cottage": ("thatched cottage", [5, 4, 4], "whitewash, thatch", "#ead9c0"), "well": ("stone well", [1.5, 1.5, 1.6], "stone, wood", "#9a8e7e"),
    "haystack": ("haystack", [2, 2, 2], "hay", "#c9a84a"), "trough": ("feeding trough", [1.4, .5, .4], "wood", "#6a4a2a"), "pig": ("pig", [.9, .4, .5], "-", "#e8a8a0"),
    "tree": ("leafy tree", [2.2, 2.2, 3.6], "bark, leaves", "#4e7a3e"), "rug": ("rug", [2, 1.4, .01], "wool", "#a8473e"),
}
ANIM = {"candle": "flame flicker", "chandelier": "six flames flicker", "torch_post": "flame flicker", "lantern_post": "flame flicker",
        "coffee_set": "steam rises", "tea_set": "steam rises", "banner": "cloth sways", "bare_tree": "branches sway, leaves fall", "tree": "leaves sway",
        "bucket": "water ripples", "trough": "water ripples", "screen": "cloth stirs", "cottage": "chimney smoke", "tall_window": "light shaft + dust",
        "cell_window": "moon shaft + dust", "pig": "-", "haystack": "stalks sway"}
FLAT = ("rug", "carpet_runner", "tiles", "clutter", "straw", "iron_fence", "fence")


def run(ep):
    film, _cam, _perf, layouts = load_episode(ep)
    era = era_of(film)
    story = {}
    for i, s in enumerate(film.get("sentences", []), 1):
        for n in (s.get("show") or []):
            story.setdefault(n, []).append(i)
    where = {}
    for nm, L in layouts.items():
        for f in L.get("furniture", []):
            where.setdefault(f.get("name") or f["kind"], []).append(nm)
    inv, floating, anach, overlap = [], [], [], []
    for nm, L in layouts.items():
        F = L.get("furniture", []); sup = [f for f in F if f.get("kind") in SUPPORTS]
        amb = {a["type"] for a in L.get("ambient", [])}
        for f in F:
            k = f["kind"]; key = f.get("name") or k
            d, dims, mat, col = INFO.get(k, (k.replace("_", " "), None, "-", f.get("color", "-")))
            y = f["at"][1]
            zone = f.get("zone") or ("FG" if y < 0.6 else "MG" if y <= 2.6 else "BG")
            if key in story or k in story:
                purpose = "story object: shown in line(s) %s" % ",".join(map(str, story.get(key) or story.get(k)))
            elif k == "sign":
                purpose = "in-world text: %s" % f.get("text", "")
            elif f.get("zone"):
                purpose = {"FG": "foreground framing / depth", "MG": "middle-ground life around the cast", "BG": "background depth, tells the place"}[f["zone"]]
            else:
                purpose = "base dressing of the %s" % L.get("kind")
            an = ANIM.get(k, "-")
            if an != "-" and not ({"flicker", "steam", "sway", "water", "smoke", "shaft", "leaves"} & amb):
                an += " (NOT driven: no ambient entry)"
            cont = "same position on every visit: %s" % ", ".join(sorted(set(where.get(key, [])))) if len(set(where.get(key, []))) > 1 and (key in story or f.get("name")) else "-"
            z = f.get("z", 0) or 0
            inv.append(dict(place=nm, location=L.get("kind"), name=key, kind=k, description=d, dims=dims, materials=mat, color=f.get("color") or col,
                            at=[round(v, 2) for v in f["at"]] + [round(z, 2)], zone=zone, purpose=purpose, animation=an, continuity=cont))
            if z > 0.12 and k not in WALL_OR_CEILING and k not in FLOOR_WITH_TOP and not any(math.dist(f["at"], g["at"]) < 0.4 for g in sup if g is not f):
                floating.append("%s: %s at z=%.2f" % (nm, key, z))
            if era and INVENTED.get(k, 0) > era:
                anach.append("%s: %s (from %d)" % (nm, k, INVENTED[k]))
        floor = [f for f in F if not (f.get("z") or 0) and f["kind"] not in FLAT and f["kind"] not in WALL_OR_CEILING]
        for i in range(len(floor)):
            for j in range(i + 1, len(floor)):
                a, b = floor[i], floor[j]
                if math.dist(a["at"], b["at"]) < 0.35:
                    overlap.append("%s: %s and %s at %s" % (nm, a["kind"], b["kind"], [round(v, 2) for v in a["at"]]))
    od = os.path.join(ep, "production"); os.makedirs(od, exist_ok=True)
    res = dict(era=era, items=inv, checks=dict(floating=floating, era=anach, overlap=overlap))
    json.dump(res, open(os.path.join(od, "prop_inventory.json"), "w"), indent=1, ensure_ascii=False)
    md = ["# Prop and asset inventory", "", "%d objects in %d sets; story era %s." % (len(inv), len(layouts), era or "unknown"), "",
          "Checks: floating %d, after the era %d, overlapping on the floor %d." % (len(floating), len(anach), len(overlap)), ""]
    for x in floating + anach + overlap:
        md.append("- FAIL " + x)
    md += ["", "| place | name | description | dims w x d x h (m) | materials | colour | at (x, y, z) | zone | story purpose | animation | continuity |",
           "|---|---|---|---|---|---|---|---|---|---|---|"]
    for r in inv:
        md.append("| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |" % (r["place"], r["name"], r["description"], " x ".join("%g" % v for v in r["dims"]) if r["dims"] else "-",
                                                                     r["materials"], r["color"], r["at"], r["zone"], r["purpose"], r["animation"], r["continuity"]))
    open(os.path.join(od, "prop_inventory.md"), "w").write("\n".join(md) + "\n")
    return res


if __name__ == "__main__":
    r = run(os.path.abspath(sys.argv[1]))
    c = r["checks"]
    print("prop_designer: %d objects; floating %d, era %d, overlap %d" % (len(r["items"]), len(c["floating"]), len(c["era"]), len(c["overlap"])))
    for x in c["floating"] + c["era"] + c["overlap"]:
        print("  FAIL", x)
    sys.exit(1 if any(c.values()) else 0)
