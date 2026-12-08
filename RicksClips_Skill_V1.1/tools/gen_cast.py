#!/usr/bin/env python3
"""gen_cast.py - draw NEW characters from the script, not from a fixed list of 150 names.

    python tools/gen_cast.py episodes/<slug> < film_analysis.json

autofilm.py calls `write_cast_sheet(ep, cast, rows, title)` after it has read the script.
The result is an ordinary cast sheet at `episodes/<slug>/cast/sheets/story_cast.mjs` plus a
`CAST.md` that a human can edit. `film.json` then points at that sheet through `puppet_pkg`
and references each new puppet as `cast:story_cast/<role>`.

The sheet uses only spec fields castkit.mjs already understands (form / coat / face / outfit /
outfitPal / hair), so no SVG is written by hand and every character still animates with the kit.
"""
import json, os, re
from collections import Counter

# role word -> (form, size, outfit, coat, hair, face)
ROLES = [
    (("চাচা", "কাকা", "মামা", "uncle", "father", "dad", "বাবা", "মালিক", "boss", "king", "owner"),
     "dad", "fat", "farmer", "#6b7340", None, "proud"),
    (("মা", "আম্মা", "mother", "mom", "wife", "woman", "lady", "girl", "রানি", "queen"),
     "lady", "standard", "sundress", "#3f7a4a", "bob", ["female", "sassy"]),
    (("ছেলে", "বাচ্চা", "শিশু", "kid", "boy", "child", "son", "ভাগ্নে", "nephew"),
     "kid", "standard", "schoolGirl", "#d2a02a", None, "delight"),
    (("বৃদ্ধ", "দাদা", "শিক্ষক", "গুরু", "elder", "teacher", "professor", "বর্ণনাকারী", "narrator"),
     "elder", "standard", "threePiece", "#3a3f8a", "gramps", ["elder", "sweetSmile"]),
    (("জেলে", "মাঝি", "fisherman", "sailor", "নাবিক"),
     "standard", "standard", "sailor", "#2f6fd0", None, "cool"),
    (("ডাক্তার", "doctor", "nurse"),
     "standard", "standard", "doctor", "#efe6cf", None, "standard"),
    (("বৈজ্ঞানিক", "scientist", "researcher"),
     "noodle", "thin", "scientist", "#c9ced6", None, "confused"),
    (("যোদ্ধা", "warrior", "soldier", "সৈনিক"),
     "chad", "fat", "ww2Soldier", "#6b7340", None, "strain"),
    (("মহাজন", "ব্যবসায়ী", "merchant", "trader", "businessman"),
     "standard", "fat", "threePiece", "#7a2434", None, "money"),
    (("রোবট", "robot"),
     "standard", "standard", "robot", "#8e96a4", None, "standard"),    # 2026-12 period roles (appended, so the base-form pick by row order is unchanged)
    (("apothecary", "pharmacist", "chemist"), "standard", "thin", "exciseCoat1780", "#2f6a5a", "powderWig", "cool"),
    (("king",), "dad", "fat", "king", "#6a2a6a", None, "proud"),
    (("queen", "princess"), "standard", "standard", "rococo", "#c98aa8", "powderWig", ["female", "sassy"]),
    (("peasant", "villager"), "standard", "standard", "peasant", "#8a6a3a", None, "standard"),
    (("guard", "musketeer"), "chad", "standard", "musketeer", "#2f4a8a", None, "strain"),
    (("mathematician", "statistician"), "standard", "thin", "threePiece", "#5a5f6e", None, "confused"),
    (("general", "colonel", "commander"), "dad", "fat", "armyOfficer", "#5d6a3c", None, "proud"),
    (("pilot", "airman", "gunner"), "chad", "standard", "bomberPilot", "#6e4527", None, "cool"),
    (("mechanic",), "standard", "standard", "mechanic", "#3f5f96", None, "standard"),
    (("napoleon", "emperor"), "standard", "standard", "napoleonic", "#27365e", None, "proud"),
    (("grenadier",), "chad", "standard", "napoleonic", "#27365e", None, "strain"),
    (("cook", "chef", "confectioner", "appert"), "standard", "fat", "chef", "#f4f2ec", None, "delight"),
    (("woodward",), "standard", "standard", "threePiece", "#24305a", None, "proud"),
    (("dawson",), "dad", "fat", "threePiece", "#8a5a2c", None, "cool"),          # Piltdown: the stout country solicitor in brown tweed
    (("oakley",), "elder", "standard", "scientist", "#f2f2ee", None, "confused"),   # 1953: white lab coat
    (("weiner",), "noodle", "thin", "scientist", "#f2f2ee", None, "confused"),
    (("prankster", "cole"), "standard", "thin", "victorianGent", "#1c1c22", None, "cool"),
    (("interpreter", "adrian"), "noodle", "thin", "threePiece", "#2e2e34", None, "confused"),
    (("admiral",), "elder", "standard", "navyOfficer", "#1d2440", None, "proud"),
    (("virginia",), "standard", "standard", "persian", "#2a3f8a", None, "cool"),
    (("prince", "buxton"), "dad", "standard", "ottoman", "#8f2f3f", None, "proud"),
]
# HEADWEAR AND FACE GEAR (2026-12, Rick's cast reads at first sight: sheriff hat, miner helmet, top hat, moustache,
# glasses). A role word in the label or the lines -> hat (head_wear HATS2 / hair_lib HATS), face accessories, moustache, beard.
GEAR = [
    (("virginia",), {"hat": "turban", "hatCol": "#f2ede2", "beard": "full"}),            # disguised as a 'prince': turban and a false beard (no skin make-up)
    (("prince", "buxton"), {"hat": "turban", "hatCol": "#f2ede2", "beard": "full"}),
    (("woodward",), {"stache": "walrus", "acc": ["roundGlasses"]}),
    (("dawson",), {"hat": "bowler", "hatCol": "#2a1e14", "stache": "handlebar"}),
    (("oakley",), {"acc": ["roundGlasses"]}),
    (("weiner",), {"acc": ["roundGlasses"]}),
    (("prankster", "cole"), {"hat": "stovepipe", "hatCol": "#1c1c22", "stache": "walrus"}),
    (("interpreter", "adrian"), {"hat": "bowler", "hatCol": "#1e1e22", "acc": ["roundGlasses"], "beard": "short"}),
    (("admiral",), {"hat": "bicorne", "hatCol": "#1a1a22", "stache": "walrus"}),
    (("napoleon",), {"hat": "bicorne", "hatCol": "#2a2630"}),
    (("grenadier",), {"hat": "shako", "stache": "handlebar"}),
    (("confectioner", "appert"), {"hat": "chef", "stache": "walrus"}),
    (("pilot", "airman", "gunner"), {"pieces": ["goggles"]}),
    (("general", "colonel", "commander"), {"hat": "police", "hatCol": "#4f5a34", "stache": "walrus"}),
    (("mathematician", "statistician"), {"acc": ["roundGlasses"]}),
    (("mechanic",), {"hat": "capBack", "hatCol": "#3f5f96"}),
    (("musketeer", "guard"), {"hat": "tricorn", "hatCol": "#1e1a22", "stache": "handlebar"}),
    (("apothecary", "pharmacist"), {"acc": ["monocle"]}),
    (("peasant", "villager"), {"hat": "farmStraw"}),
    (("সৈনিক", "যোদ্ধা", "soldier", "army", "warrior"), {"hat": "helmet", "hatCol": "#5d6a3c"}),
    (("নার্স", "nurse"), {"hat": "nurse"}),
    (("undertaker", "mortician", "funeral"), {"hat": "stovepipe", "hatCol": "#1e1a22", "stache": "pencil"}),
    (("operator", "telephonist", "switchboard"), {"acc": ["headset"]}),
    (("ডাক্তার", "doctor", "surgeon"), {"acc": ["roundGlasses"], "pieces": ["headLamp"]}),
    (("বৈজ্ঞানিক", "গবেষক", "scientist", "researcher", "inventor", "engineer"), {"acc": ["roundGlasses"]}),
    (("শিক্ষক", "teacher", "professor"), {"acc": ["squareGlasses"], "beard": "short"}),
    (("পুলিশ", "police", "officer", "guard"), {"hat": "police"}),
    (("শেরিফ", "sheriff", "cowboy"), {"hat": "cowboy", "stache": "handlebar"}),
    (("মহাজন", "ব্যবসায়ী", "merchant", "trader", "businessman", "banker", "rich"), {"hat": "bowler", "stache": "walrus"}),
    (("রাজা", "king", "queen", "emperor"), {"hat": "crown"}),
    (("জেলে", "মাঝি", "fisherman", "sailor", "captain"), {"hat": "sailor"}),
    (("কৃষক", "farmer"), {"hat": "farmStraw"}),
    (("রাঁধুনি", "chef", "cook", "baker"), {"hat": "chef"}),
    (("খনি", "miner"), {"hat": "helmet", "hatCol": "#c9a227", "pieces": ["headLamp"]}),
    (("গোয়েন্দা", "detective"), {"hat": "deerstalker", "acc": ["pipe"]}),
    (("ছাত্র", "student", "graduate"), {"hat": "graduation"}),
    (("জলদস্যু", "pirate"), {"hat": "pirateBandana", "acc": ["eyePatchMed"]}),
    (("বৃদ্ধ", "দাদা", "elder", "grandfather", "old man"), {"beard": "short"}),
]


def gear_for(label, texts=()):
    """Gear from the label first (it names the role), then from the character's own lines."""
    for src in (label, " ".join(texts)):
        for keys, g in GEAR:
            if _has(src, keys):
                return dict(g)
    return {}


COATS = ["#2f6fd0", "#c98a3c", "#3f7a4a", "#7a2434", "#6b3fa0", "#2f8f8a"]


def _has(text, keys):
    low = (text or "").lower()
    return any(k.lower() in low for k in keys)


def role_spec(label, speaker, texts, index, base_form=None):
    """Turn what the script says about a character into a castkit spec."""
    primary = str(speaker or label or "")
    if base_form in ("bee", "queenbee", "dronebee"):   # 2026-12: the film draws these as 3D insects (model3d); the card is only a hidden stand-in
        return {"form": base_form, "keepFormDetails": True, "coat": "#c08a3a", "face": "cool"}
    if base_form == "mosquito":                     # 2026-12 animal lead: no costume, the form draws its own stripes, wings, antennae and proboscis
        male = _has(primary, ("boy", "male", "husband"))
        return {"form": "mosquito", "keepFormDetails": True, "coat": "#3a4a3a" if male else "#2a2a33",
                "face": "delight" if male else "cool"}
    form, size, outfit, coat, hair, face = "standard", "standard", "threePiece", COATS[index % len(COATS)], None, "standard"
    chosen = None
    if base_form and base_form != "standard":       # the body autofilm picked for this slot is the strongest clue
        chosen = next((r for r in ROLES if r[1] == base_form), None)
    if chosen is None:
        chosen = next((r for r in ROLES if _has(primary, r[0])), None)
    if chosen is None and not base_form:
        chosen = next((r for r in ROLES if _has(" ".join(texts[:1]), r[0])), None)
    if chosen:
        _keys, form, size, outfit, coat, hair, face = chosen
    # a role word in the label ("owner soldier", "hero scientist") picks the costume; the body stays the slot's
    costume = next((r for r in ROLES if r is not chosen and _has(primary, r[0]) and r[1] not in ("kid", "lady")), None)
    if costume:
        outfit, coat, face = costume[3], costume[4], costume[6]
        hair = costume[5] or hair
    joined = " ".join(texts).lower()
    if _has(joined, ("রাগ", "angry", "গর্জন")):
        face = "rage"
    elif _has(joined, ("কাঁদ", "cry", "কান্না")):
        face = ["female", "mascaraCry"] if form == "lady" else "wail"
    elif _has(joined, ("হাস", "laugh", "হেসে")):
        face = "delight"
    elif _has(joined, ("অবাক", "surprise", "আশ্চর্য")):
        face = "jawdrop"
    elif _has(joined, ("ভয়", "scared", "fear")):
        face = "terrified"
    gear = gear_for(primary)
    return {"form": form, "size": size, "outfit": outfit, **({"gear": gear} if gear else {}),
            "outfitPal": {"a": coat, "b": "#efe6cf", "c": "#b4542a"},
            "coat": coat, "face": face, **({"hair": hair} if hair else {})}


def js(v):
    return json.dumps(v, ensure_ascii=False)


def write_cast_sheet(ep, cast, rows, title="Generated cast"):
    """Save the characters as an editable module and return the puppet strings for film.json."""
    sheet_dir = os.path.join(ep, "cast", "sheets")
    os.makedirs(sheet_dir, exist_ok=True)
    sheet_path = os.path.join(sheet_dir, "story_cast.mjs")
    role_texts = {who: [] for who in cast}
    speakers = {who: Counter() for who in cast}
    for r in rows:
        who = r.get("who")
        if who in role_texts:
            role_texts[who].append(r.get("text", ""))
            if r.get("speaker"):
                speakers[who][r["speaker"]] += 1
    specs, lines = [], []
    for i, who in enumerate(cast):
        named = [(k, v) for k, v in speakers[who].items()
                 if not any(x in k.lower() for x in ("বর্ণনাকারী", "narrator", "voiceover"))]
        label = (max(named, key=lambda kv: kv[1])[0] if named else
                 (speakers[who].most_common(1)[0][0] if speakers[who] else who))
        puppet = str(cast[who].get("puppet", ""))
        bf = puppet.split(":")[1] if puppet.startswith("form:") else None
        spec = role_spec(label, label, role_texts[who], i, bf)
        spec.update({"name": who, "label": label})
        specs.append(spec)
        lines.append("  " + js(spec) + ",")
    body = ("// GENERATED by tools/gen_cast.py from the script - edit freely, then re-check the film.\n"
            "// \"gear\": hat (head_wear HATS2 / hair_lib HATS), hatCol, pieces, acc (face_gear ACCESSORIES), stache, beard.\n"
            "import { wear } from '../head_wear.mjs';\nimport { withFace } from '../face_gear.mjs';\nimport { HAIR_STYLES } from '../hair_lib.mjs';\n"
            "const MEME_HAIR = ['bob', 'granny', 'gramps', 'curl'];   // the only keys the old card hair table knows; hair_lib styles go through wear()\n"
            "const dress = s => { const g = s.gear || {}; let o = { ...s }; delete o.gear;\n"
            "  if (g.hat || g.pieces || (o.hair && !MEME_HAIR.includes(o.hair) && HAIR_STYLES[o.hair])) o = wear(o, o.hair && HAIR_STYLES[o.hair] ? o.hair : (o.form === 'lady' ? 'lowBun' : 'sidePart'), { hat: g.hat, hatCol: g.hatCol, pieces: g.pieces || [] });\n"
            "  if (g.acc || g.stache || g.beard) o = withFace(o, { acc: g.acc, stache: g.stache, beard: g.beard, col: '#4a3426' });\n"
            "  return o; };\n\n"
            "export const TITLE = %s;\n\nexport const CAST = [\n%s\n].map(dress);\n"
            % (js(title), "\n".join(lines)))
    with open(sheet_path, "w", encoding="utf-8") as f:
        f.write(body)
    for i, who in enumerate(cast):
        cast[who]["puppet"] = "cast:story_cast/" + who
        cast[who]["new_character"] = specs[i]
    with open(os.path.join(ep, "CAST.md"), "w", encoding="utf-8") as f:
        f.write("# New characters for %s\n\n" % title)
        f.write("`tools/gen_cast.py` read the script's speakers and role words and wrote "
                "`cast/sheets/story_cast.mjs`. These are ordinary castkit specs — change any "
                "`form`, `outfit`, `coat`, `face` or `hair` and re-run the check.\n\n")
        f.write("| role | speaker in script | form | outfit | face |\n|---|---|---|---|---|\n")
        for s in specs:
            face = s["face"]
            if isinstance(face, list):
                face = "/".join(face)
            f.write("| `%s` | %s | %s | %s | %s |\n" %
                    (s["name"], s["label"], s["form"], s.get("outfit", "-"), face))
    return ["cast:story_cast/" + who for who in cast]


def main():
    import argparse
    ap = argparse.ArgumentParser(description="Create a new cast sheet from a script analysis JSON.")
    ap.add_argument("episode")
    ap.add_argument("analysis", help="JSON with cast, rows and title")
    a = ap.parse_args()
    d = json.load(open(a.analysis, encoding="utf-8"))
    write_cast_sheet(a.episode, d["cast"], d["rows"], d.get("title", "Generated cast"))
    print("saved %s" % os.path.join(a.episode, "cast", "sheets", "story_cast.mjs"))


if __name__ == "__main__":
    main()
