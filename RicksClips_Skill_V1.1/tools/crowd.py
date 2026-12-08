#!/usr/bin/env python3
"""crowd.py - Rick's frames are full of people: a row of guards, a mob of peasants, a hall of courtiers.

autofilm.py calls `add_crowds(ep, film, rows, places, words)` when a script line carries a crowd tag:

    [hero apothecary @field ^golden &guard8 ~smug]: ...      -> 8 guards stand in that place while it is on screen
    [kid peasant @village &peasant7]: ...                   -> 7 villagers (men, women, kids, old folk)

Roles: guard, peasant, courtier, lady, thief (anything else falls back to peasant).
Extras are drawn ONCE per role (a pool sized by the biggest crowd of that role) and re-placed in every place
that needs them, so a 14-line film with 11 crowds still costs only ~30 puppets. Each extra gets its own
costume, colour, face and hat from a seeded mix, so no two neighbours look alike.

The sheet is written to `cast/sheets/crowd_cast.mjs` (same dress() header as story_cast.mjs);
film.json gets cast entries `x_<role>_<k>` and acts that show/hide/re-place them.
"""
import json, os, random, zlib

FPS = 30
STAGE_Y = {"picnic": 0.65, "fruit": 0.65, "breakfast": 0.65, "bloomfield": 0.65, "uvflower": 0.65, "flowers": 0.65, "entrance": 0.65, "hive": 0.65, "antarctica": 1.20, "iceland": 1.20, "jurassic": 1.20, "beach": 1.20, "runway": 1.20, "stage": 1.40, "clinic": 1.20, "kebab": 1.20, "bedroom": 1.20, "underwater": 1.20, "meadow": 1.20, "yard": 1.20, "solicitor": 1.20, "nhm": 1.20, "sussex": 1.10, "lab1953": 1.20, "gallery": 1.20, "geosoc": 1.20, "workroom": 1.20, "gravelpit": 1.10, "deck": 1.20, "harbour": 1.20, "anchorage": 0.9, "telegraph": 1.20, "carriage": 0.9, "engine": 1.20, "battlefield": 1.10, "camp": 1.10, "snowfield": 1.10, "airfield": 1.10, "village": 1.10, "street": 1.30, "field": 1.10, "market": 1.15, "station": 1.10, "hospital": 1.30, "graveyard": 1.10}
SIZES = {"picnic": [16, 14], "fruit": [16, 14], "breakfast": [16, 14], "bloomfield": [30, 30], "uvflower": [18, 18], "flowers": [18, 18], "entrance": [16, 12], "hive": [16, 12], "antarctica": [16, 16], "iceland": [16, 16], "jurassic": [16, 16], "beach": [16, 16], "runway": [16, 16], "stage": [12, 10], "clinic": [10, 8], "kebab": [14, 12], "bedroom": [8, 7], "underwater": [14, 14], "meadow": [14, 14], "yard": [14, 14], "solicitor": [9, 7], "nhm": [30, 24], "sussex": [30, 30], "lab1953": [9, 7], "gallery": [12, 12], "geosoc": [12, 9], "workroom": [10, 8], "gravelpit": [22, 22], "deck": [22, 30], "harbour": [24, 30], "telegraph": [11, 9], "carriage": [3.2, 9], "anchorage": [24, 30], "engine": [7, 14], "cabin": [9, 7], "costumier": [10, 7], "wireless": [9, 7], "press": [12, 7], "battlefield": [28, 26], "camp": [26, 24], "snowfield": [28, 26], "tent": [9, 7], "airfield": [28, 26], "warroom": [11, 8], "palace": [14, 11], "prison": [7, 6], "village": [24, 22], "street": [20, 26], "field": [26, 24],
         "market": [20, 20], "hall": [12, 10], "ward": [13, 9], "kitchen": [9, 7]}
HEIGHT = {"kid": 1.20, "lady": 1.60, "elder": 1.66, "standard": 1.70, "chad": 1.78, "dad": 1.72, "noodle": 1.74}

# role -> list of looks (form, size, outfit, palette a, hair, face, gear)
LOOKS = {
    "guard": [
        ("chad", "standard", "musketeer", "#2f4a8a", None, "strain", {"hat": "tricorn", "hatCol": "#1e1a22", "stache": "handlebar"}),
        ("standard", "standard", "musketeer", "#2f4a8a", None, "cool", {"hat": "tricorn", "hatCol": "#1e1a22"}),
        ("chad", "standard", "musketeer", "#34508f", None, "standard", {"hat": "tricorn", "hatCol": "#22202a", "stache": "walrus"}),
        ("standard", "thin", "musketeer", "#2a4580", None, "confused", {"hat": "tricorn", "hatCol": "#1e1a22"}),
    ],
    "peasant": [
        ("standard", "standard", "peasant", "#8a6a3a", None, "standard", {"hat": "farmStraw"}),
        ("lady", "standard", "smockFrock", "#9a7a5a", "lowBun", ["female", "sassy"], {"hat": "headscarf", "hatCol": "#a8443a"}),
        ("kid", "standard", "peasant", "#7a6a4a", None, "delight", {}),
        ("elder", "standard", "farmer", "#6b5a3a", "gramps", ["elder", "sweetSmile"], {"beard": "short"}),
        ("standard", "fat", "farmer", "#5a6a3a", None, "confused", {"hat": "beanie", "hatCol": "#6a3a2a"}),
        ("lady", "standard", "peasant", "#a07850", "lowBun", ["female", "sassy"], {"hat": "headscarf", "hatCol": "#d8c8a0"}),
        ("standard", "thin", "smockFrock", "#8a7a5a", None, "standard", {"hat": "beanie", "hatCol": "#4a4a3a", "stache": "pencil"}),
    ],
    "courtier": [
        ("standard", "standard", "aristocrat", "#6a2a6a", "powderWig", "proud", {"acc": ["monocle"]}),
        ("standard", "fat", "aristocrat", "#2a5a6a", "powderWig", "money", {}),
        ("noodle", "thin", "aristocrat", "#8a3a3a", "powderWig", "cool", {}),
        ("elder", "standard", "aristocrat", "#3a3a7a", "powderWig", ["elder", "sweetSmile"], {}),
    ],
    "lady": [
        ("lady", "standard", "rococo", "#c98aa8", "powderWig", ["female", "sassy"], {}),
        ("lady", "standard", "rococo", "#8ab0c9", "powderWig", ["female", "sassy"], {}),
        ("lady", "standard", "rococo", "#c9b48a", "powderWig", ["female", "sassy"], {}),
        ("lady", "standard", "rococo", "#a8c98a", "powderWig", ["female", "sassy"], {}),
    ],
    "thief": [
        ("standard", "thin", "peasant", "#4a4a3a", None, "terrified", {"hat": "beanie", "hatCol": "#2a2a2a"}),
        ("kid", "standard", "peasant", "#5a4a3a", None, "delight", {}),
        ("lady", "standard", "smockFrock", "#5a5a4a", "lowBun", ["female", "sassy"], {"hat": "headscarf", "hatCol": "#3a3a3a"}),
        ("standard", "standard", "farmer", "#4a3a2a", None, "standard", {"hat": "farmStraw"}),
    ],
}
LOOKS.update({
    "airman": [
        ("chad", "standard", "bomberPilot", "#6e4527", None, "cool", {"pieces": ["goggles"]}),
        ("standard", "standard", "bomberPilot", "#5e3a20", None, "standard", {"hat": "flatcap", "hatCol": "#4a3a2a"}),
        ("standard", "thin", "bomberPilot", "#7a4f2e", None, "confused", {"pieces": ["goggles"], "stache": "pencil"}),
        ("chad", "standard", "ww2Soldier", "#5d6a3c", None, "strain", {"hat": "helmet", "hatCol": "#5d6a3c"}),
    ],
    "mechanic": [
        ("standard", "standard", "mechanic", "#3f5f96", None, "standard", {"hat": "capBack", "hatCol": "#3f5f96"}),
        ("standard", "fat", "mechanic", "#4f6f86", None, "delight", {"hat": "flatcap", "hatCol": "#3a3a3a"}),
        ("lady", "standard", "mechanic", "#3f5f96", "lowBun", ["female", "sassy"], {"hat": "headscarf", "hatCol": "#c8302a"}),
    ],
    "officer": [
        ("dad", "fat", "armyOfficer", "#5d6a3c", None, "proud", {"hat": "police", "hatCol": "#4f5a34", "stache": "walrus"}),
        ("standard", "standard", "airForce", "#3a4a6a", None, "cool", {"hat": "police", "hatCol": "#2a3a5a"}),
        ("elder", "standard", "armyOfficer", "#56623a", "gramps", ["elder", "sweetSmile"], {"hat": "police", "hatCol": "#4f5a34", "acc": ["monocle"]}),
        ("standard", "thin", "armyOfficer", "#5d6a3c", None, "confused", {"hat": "police", "hatCol": "#4f5a34", "stache": "pencil"}),
    ],
})
LOOKS.update({   # 2026-12 Napoleonic army: shakos, blue coats, moustaches; a few hungry thin ones
    "grenadier": [
        ("chad", "standard", "napoleonic", "#27365e", None, "strain", {"hat": "shako", "stache": "handlebar"}),
        ("standard", "standard", "napoleonic", "#2a3a66", None, "standard", {"hat": "shako", "stache": "walrus"}),
        ("standard", "thin", "napoleonic", "#27365e", None, "confused", {"hat": "shako"}),
        ("chad", "standard", "napoleonic", "#24325a", None, "cool", {"hat": "shako", "stache": "pencil"}),
        ("standard", "thin", "napoleonic", "#2c3c6a", None, "terrified", {"hat": "bicorne", "hatCol": "#2a2630"}),
    ],
})
LOOKS.update({   # 2026-12 Dreadnought hoax, 1910: Royal Navy sailors and officers in full dress, the extra 'princes' (robes, turbans,
                 # false beards - never darkened skin), and Edwardian Londoners
    "sailor": [
        ("standard", "standard", "sailor", "#1d2440", None, "standard", {"hat": "sailor", "hatCol": "#1d2440"}),
        ("chad", "standard", "sailor", "#1f2748", None, "strain", {"hat": "sailor", "hatCol": "#1d2440", "stache": "walrus"}),
        ("standard", "thin", "sailor", "#1d2440", None, "confused", {"hat": "sailor", "hatCol": "#1d2440"}),
        ("standard", "fat", "sailor", "#222a4a", None, "cool", {"hat": "sailor", "hatCol": "#1d2440", "beard": "short"}),
    ],
    "naval": [
        ("standard", "standard", "navyOfficer", "#1d2440", None, "proud", {"hat": "bicorne", "hatCol": "#1a1a22"}),
        ("dad", "standard", "navyOfficer", "#1d2440", None, "cool", {"hat": "bicorne", "hatCol": "#1a1a22", "stache": "walrus"}),
        ("standard", "thin", "navyOfficer", "#20284a", None, "confused", {"hat": "bicorne", "hatCol": "#1a1a22", "stache": "pencil"}),
    ],
    "prince": [
        ("standard", "thin", "persian", "#3e6a4a", None, "delight", {"hat": "turban", "hatCol": "#f2ede2", "beard": "full"}),      # Duncan Grant
        ("standard", "standard", "ottoman", "#c26a2a", None, "jawdrop", {"hat": "turban", "hatCol": "#f2ede2", "beard": "full"}),   # Guy Ridley
    ],
    "gent": [
        ("standard", "standard", "victorianGent", "#2a2630", None, "standard", {"hat": "bowler", "hatCol": "#1e1e22", "stache": "walrus"}),
        ("lady", "standard", "victorianLady", "#6a4a5a", "lowBun", ["female", "sassy"], {}),
        ("standard", "thin", "newsboy", "#6a5a3a", None, "delight", {"hat": "flatcap", "hatCol": "#4a3a2a"}),
        ("elder", "standard", "victorianGent", "#3a3a3a", "gramps", ["elder", "sweetSmile"], {"hat": "stovepipe", "hatCol": "#1c1c22"}),
        ("standard", "thin", "conductor", "#2a3a5a", None, "cool", {"hat": "police", "hatCol": "#2a3a5a"}),
        ("lady", "standard", "victorianLady", "#3a5a6a", "lowBun", ["female", "sassy"], {}),
    ],
})
ALIAS = {"crew": "airman", "pilots": "airman", "airmen": "airman", "mechanics": "mechanic", "officers": "officer", "generals": "officer",
         "guards": "guard", "grenadiers": "grenadier", "army": "grenadier", "troops": "grenadier", "soldier": "guard", "musketeer": "guard", "villager": "peasant", "farmer": "peasant",
         "courtiers": "courtier", "noble": "courtier", "ladies": "lady", "thieves": "thief", "sailors": "sailor", "princes": "prince", "londoner": "gent", "crowd": "gent"}


def _spec(role, k):
    looks = LOOKS[role]
    form, size, outfit, coat, hair, face, gear = looks[k % len(looks)]
    rnd = random.Random(zlib.crc32(("%s%d" % (role, k)).encode()))
    if k >= len(looks):                     # second time round: same look family, a nudged colour
        r, g, b = (int(coat[i:i + 2], 16) for i in (1, 3, 5))
        d = rnd.randint(-22, 22)
        coat = "#%02x%02x%02x" % tuple(max(0, min(255, c + d)) for c in (r, g, b))
    s = {"form": form, "size": size, "outfit": outfit, "outfitPal": {"a": coat, "b": "#efe6cf", "c": "#b4542a"},
         "coat": coat, "face": face}
    if hair:
        s["hair"] = hair
    if gear:
        s["gear"] = dict(gear)
    return s


def _windows(film, rows, places, words):
    """place name -> (t0, t1, crowd list, kind) over the run of lines in that place."""
    sents = film["sentences"]
    out = {}
    for i, (r, p) in enumerate(zip(rows, places)):
        a, b = sents[i]["words"]
        t0, t1 = words[a]["s"], words[b]["e"]
        w = out.setdefault(p["name"], {"t0": t0, "t1": t1, "crowd": [], "kind": p["kind"], "first": i, "last": i})
        w["t0"] = min(w["t0"], t0); w["t1"] = max(w["t1"], t1); w["last"] = i
        for role, n in r.get("crowd", []):
            role = ALIAS.get(role, role)
            role = role if role in LOOKS else "peasant"
            c = next((c for c in w["crowd"] if c["role"] == role), None)
            if c is None:
                w["crowd"].append({"role": role, "n": n, "i0": i, "i1": i, "s0": t0, "s1": t1})
            else:
                c["n"] = max(c["n"], n); c["i1"] = i; c["s1"] = t1
    return out


def _positions(role, n, kind, rnd):
    W, D = SIZES.get(kind, [9, 7])
    sy = STAGE_Y.get(kind, 0.65)
    xmax = min(4.6, W / 2 - 0.8)
    pts = []
    if role in ("sailor", "naval") and kind in ("deck", "harbour"):   # 1910 guard of honour: two files lining the gangway, left and right of the guests
        for k in range(n):
            side = -1 if k % 2 else 1
            j = k // 2
            w0 = 2.5 if kind == "deck" else 3.3          # on deck the files stand between the wing-turret barbettes (x +-3.3)
            pts.append([round(side * (w0 + 0.45 * (j % 2)), 2), round(sy + 1.2 + j * 1.0, 2)])
        return pts
    if role in ("guard", "grenadier", "sailor", "naval"):      # a line of guards behind the actors, a second row if long (1910: the guard of honour)
        per = 7
        for k in range(n):
            row, col = divmod(k, per)
            m = min(per, n - row * per)
            x = (col - (m - 1) / 2) * min(1.15, 2 * xmax / max(1, m))
            if abs(x) < 0.9:
                x = 0.9 if x >= 0 else -0.9
                x += 0.35 * (1 if col % 2 else -1)
            back = 3.4 if role in ("sailor", "naval") and D >= 20 else 0.0      # a guard of honour on a big deck/jetty stands well back from the lens
            pts.append([round(x, 2), round(sy + 1.7 + back + row * 1.1, 2)])
        return pts
    if role == "thief":                     # scattered across the field, they run through
        for k in range(n):
            side = -1 if k % 2 else 1
            pts.append([round(side * rnd.uniform(1.6, xmax), 2), round(sy + rnd.uniform(1.0, 3.2), 2)])
        return pts
    # clusters left and right of the actors, never on the actor slots
    tries = 0
    while len(pts) < n and tries < 400:
        tries += 1
        side = -1 if len(pts) % 2 else 1
        x = side * rnd.uniform(1.35, xmax)
        y = sy + rnd.uniform(0.9, min(3.2, D / 2)) + (2.2 if role == "gent" else 1.2 if role == "prince" else 0.0)   # 1910 extras stand back from the lens
        if all((x - q[0]) ** 2 + (y - q[1]) ** 2 > 0.55 ** 2 for q in pts):
            pts.append([round(x, 2), round(y, 2)])
    return pts


def add_crowds(ep, film, rows, places, words=None, *_):
    words = [dict(s=float(w["s"]), e=float(w["e"])) for w in words]
    wins = _windows(film, rows, places, words)
    pool = {}                               # role -> size of the biggest crowd of that role
    for w in wins.values():
        for c in w["crowd"]:
            pool[c["role"]] = max(pool.get(c["role"], 0), c["n"])
    if not pool:
        return 0
    ids, specs = [], []
    for role, n in pool.items():
        for k in range(n):
            pid = "x_%s_%d" % (role, k + 1)
            s = _spec(role, k); s["name"] = pid; s["label"] = role
            ids.append((pid, role, k)); specs.append(s)
    # the sheet
    sheet_dir = os.path.join(ep, "cast", "sheets"); os.makedirs(sheet_dir, exist_ok=True)
    body = ("// GENERATED by tools/crowd.py from the &role tags in the script.\n"
            "import { wear } from '../head_wear.mjs';\nimport { withFace } from '../face_gear.mjs';\nimport { HAIR_STYLES } from '../hair_lib.mjs';\n"
            "const MEME_HAIR = ['bob', 'granny', 'gramps', 'curl'];   // the only keys the old card hair table knows; hair_lib styles go through wear()\n"
            "const dress = s => { const g = s.gear || {}; let o = { ...s }; delete o.gear;\n"
            "  if (g.hat || g.pieces || (o.hair && !MEME_HAIR.includes(o.hair) && HAIR_STYLES[o.hair])) o = wear(o, o.hair && HAIR_STYLES[o.hair] ? o.hair : (o.form === 'lady' ? 'lowBun' : 'sidePart'), { hat: g.hat, hatCol: g.hatCol, pieces: g.pieces || [] });\n"
            "  if (g.acc || g.stache || g.beard) o = withFace(o, { acc: g.acc, stache: g.stache, beard: g.beard, col: '#4a3426' });\n"
            "  return o; };\n\nexport const CAST = [\n%s\n].map(dress);\n"
            % "\n".join("  " + json.dumps(s, ensure_ascii=False) + "," for s in specs))
    with open(os.path.join(sheet_dir, "crowd_cast.mjs"), "w", encoding="utf-8") as f:
        f.write(body)
    for (pid, role, k), s in zip(ids, specs):
        h = HEIGHT.get(s["form"], 1.70)
        film["cast"][pid] = {"puppet": "cast:crowd_cast/" + pid, "height": h,
                             "heads_tall": 2.4 if h <= 1.3 else 2.8, "head_aspect": 0.95, "extra": role}
    # acts
    acts = film["acts"]
    for pid, role, k in ids:
        acts.append({"who": pid, "at": 0, "pos": [9.0 + k, 30.0, 0.0], "view": "front", "dir": 1, "pose": "stand",
                     "face": "k:standard", "look": "cam", "visible": False})
    order = sorted(wins.items(), key=lambda kv: kv[1]["t0"])
    starts = [w["t0"] for _n, w in order]
    end_all = words[-1]["e"] + 0.7
    n_added = 0
    for oi, (name, w) in enumerate(order):
        if not w["crowd"]:
            continue
        rnd = random.Random(zlib.crc32(name.encode()))
        pa = 0.0 if w["first"] == 0 else max(0.03, w["t0"] - 0.14)        # the same moment the take cuts in
        pb = starts[oi + 1] - 0.14 if oi + 1 < len(order) else end_all
        clear = 0.0                           # when the crowds that walk off are gone: newcomers wait for it
        for c in sorted(w["crowd"], key=lambda c: c["i0"]):
            # 2026-12: a crowd lives only on its own tagged lines. Tagged from the place's first line: there at the cut;
            # tagged from a later line: walks in. Not tagged on the place's last line: walks off ("the guards march home").
            role, n = c["role"], c["n"]
            a = pa if c["i0"] == w["first"] else max(0.03, c["s0"] - 0.3, clear)
            leave = c["i1"] != w["last"]
            b = c["s1"] + 0.2 if leave else pb
            if leave:
                clear = max(clear, b + 1.6)       # most of the line is off screen by then
            pts = _positions(role, n, w["kind"], rnd)
            for k, pt in enumerate(pts):
                pid = "x_%s_%d" % (role, k + 1)
                look = LOOKS[role][k % len(LOOKS[role])]
                pos = [pt[0], pt[1], 0.0]
                face0 = "k:" + ({"strain": "standard", "money": "happy"}.get(look[5], "standard") if isinstance(look[5], str) else "standard")
                view = "34" if role != "guard" else "front"
                dirn = -1 if pt[0] > 0 else 1
                if a > 0.1:
                    acts.append({"who": pid, "at": {"s": round(a - 2 / FPS, 3)}, "pos": pos, "move_s": .01, "linear": True})
                acts.append({"who": pid, "at": a if a == 0 else {"s": round(a, 3)}, "visible": True, "view": view,
                             "dir": dirn, "pose": "stand", "face": face0, "look": "cam"})
                if role == "thief":           # run across, then on to the next spot, sacks on their backs
                    t, x = a + 0.3 + 0.25 * k, pt[0]
                    while t + 1.2 < b:
                        x2 = round(-x * rnd.uniform(0.6, 1.0), 2)
                        acts.append({"who": pid, "at": {"s": round(t, 3)}, "pos": [x2, pos[1], 0.0], "walk": True,
                                     "move_s": 1.1, "dir": 1 if x2 > x else -1, "pose": "m:run/A", "face": "k:scared"})
                        x = x2; t += rnd.uniform(1.6, 2.4)
                else:                         # idle life: look around, react
                    t = a + rnd.uniform(0.6, 1.4)
                    faces = (["k:standard", "k:confused", "k:happy"] if role != "guard" else ["k:standard", "k:confused"])
                    while t < b - 0.4:
                        acts.append({"who": pid, "at": {"s": round(t, 3)}, "view": rnd.choice(["34", "front", "34"]),
                                     "dir": rnd.choice([1, -1]), "face": rnd.choice(faces)})
                        t += rnd.uniform(1.2, 2.2)
                if leave:                     # march off to the nearer side, then gone
                    xo = 9.0 if pt[0] >= 0 else -9.0
                    acts.append({"who": pid, "at": {"s": round(b, 3)}, "pos": [xo, pos[1], 0.0], "walk": True, "move_s": 2.2,
                                 "dir": 1 if xo > 0 else -1, "view": "side"})
                gone = b + 2.3 if leave else b       # per extra: never touch the shared b
                acts.append({"who": pid, "at": {"s": round(gone, 3)}, "visible": False})
                n_added += 1
    film["acts"] = sorted(acts, key=lambda x: (x["at"] if isinstance(x["at"], (int, float)) else x["at"]["s"]))
    puppets = film.setdefault("puppet_pkg", ["cast", "../../templates/vector2d_characters/code"])
    return n_added
