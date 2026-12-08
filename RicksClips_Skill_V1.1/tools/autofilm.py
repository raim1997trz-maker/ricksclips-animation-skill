#!/usr/bin/env python3
"""autofilm.py - any script in, a complete playable episode out.

    python tools/autofilm.py episodes/<slug> --script story.txt
    python tools/autofilm.py episodes/<slug> --script "one line of text" --title "..."
    python tools/autofilm.py episodes/<slug> --script story.txt --words voice/words.json

Nothing here is hard-coded to one episode. For WHATEVER script it is given, the tool:

  1. splits the script into sentences and times every word (real words.json, or a speech-like track)
  2. reads the topic with Bangla + English lexicons: places, characters, props, actions, emotions
  3. BUILDS the sets it needs and SAVES them as normal editable modules in episodes/<slug>/sets/
     (each one is a small data wrapper around the shared templates/threejs_film/sets/place_kit.js)
  4. places the cast on the floor in stage slots, LEVELS a 24 mm camera to each subject's own height
     (whole body / medium / close / place), and writes the camera travels between the beats
  5. writes film.json (takes, stations, acts, moods, fx, sound, sentences) and SCRIPT.md + SETS.md
  6. runs tools/film_plan.py check and repairs the plan until it has NO FAIL (WARNs are reported in CAMERA_NOTE.md)

The result is an ordinary episode: edit film.json or any saved set and use the normal pipeline
(film_plan.py check -> render.mjs --storyboard / --animatic / --frames).
"""
import argparse, json, math, os, re, shutil, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))     # RicksClips_Skill_V1.1
KIT = os.path.join(ROOT, "templates", "threejs_film")
FPS = 30
QUOTE_ENDS = []     # end times (s) of the characters' quoted words, filled by build_film
HEADS_TALL = 2.8
HEAD_ASPECT = 0.95

# --------------------------------------------------------------------------- lexicons
PLACE_WORDS = [
    (("antarctica",), "antarctica", "warm"),
    (("iceland",), "iceland", "warm"),
    (("dinosaurs", "dinosaur",), "jurassic", "warm"),
    (("beach", "shark", "sharks",), "beach", "warm"),
    (("runway", "take",), "runway", "warm"),
    (("stage", "award",), "stage", "warm"),
    (("clinic", "malaria", "needles", "blood",), "clinic", "warm"),
    (("kebab",), "kebab", "warm"),
    (("bedroom", "blanket", "bed",), "bedroom", "warm"),
    (("larva", "underwater",), "underwater", "warm"),
    (("nectar", "flower", "flowers",), "meadow", "warm"),
    (("puddle", "tire", "tyre", "bucket", "jar",), "yard", "warm"),
    (("solicitor's office", "law office",), "solicitor", "warm"),
    (("natural history museum", "museum building",), "nhm", "warm"),
    (("sussex", "countryside", "piltdown common",), "sussex", "warm"),
    (("fluorine test", "chemistry lab",), "lab1953", "warm"),
    (("museum gallery", "gallery", "exhibit", "display",), "gallery", "warm"),
    (("geological society", "burlington house",), "geosoc", "warm"),
    (("telegraph office", "telegraph", "post office", "wired", "telegram"), "telegraph", "warm"),
    (("railway carriage", "train took", "compartment", "carriage"), "carriage", "warm"),
    (("gravel pit", "gravelpit", "dug it out"), "gravelpit", "earth"),
    (("museum workroom", "workroom"), "workroom", "warm"),
    (("anchored off", "anchorage", "lay at anchor", "the fleet lay"), "anchorage", "cool"),
    (("engine room", "stokehold", "boiler room"), "engine", "earth"),
    (("quarterdeck", "deck", "aboard", "battleship", "guard of honour"), "deck", "cool"),
    (("harbour", "harbor", "jetty", "quay", "launch", "weymouth", "the bay"), "harbour", "cool"),
    (("admiral's cabin", "cabin", "wardroom"), "cabin", "warm"),
    (("costumier", "costume shop", "dressing room", "wardrobe"), "costumier", "royal"),
    (("wireless", "radio room", "torpedo", "below deck"), "wireless", "cool"),
    (("printing press", "press hall", "newspaper", "printing"), "press", "earth"),
    (("battlefield", "battle field", "battery", "front line"), "battlefield", "earth"),
    (("snowfield", "snow field", "winter march", "the snow", "retreat"), "snowfield", "cool"),
    (("army camp", "camp", "bivouac"), "camp", "earth"),
    (("tent", "headquarters tent", "campaign tent"), "tent", "warm"),
    (("sky", "in the air", "mid-air"), "sky", "cool"),
    (("fuselage", "gunner seat", "inside the bomber"), "gunner", "night"),
    (("airfield", "airbase", "runway", "air base", "hangar"), "airfield", "cool"),
    (("war room", "warroom", "headquarters", "map room"), "warroom", "warm"),
    (("palace", "throne", "royal court", "versailles"), "palace", "royal"),
    (("prison", "jail", "dungeon", "cell", "captive"), "prison", "night"),
    (("village", "farmyard", "hamlet", "pigsty"), "village", "earth"),
    (("বন", "জঙ্গল", "মাঠ", "গ্রাম", "বাগান", "খেত", "সমুদ্র", "পাহাড়", "নদী", "ঘাট", "forest", "jungle", "field", "village", "garden", "sea", "mountain", "river", "shore", "battlefield", "farm", "park", "outside"), "field", "earth"),
    (("দোকান", "বাজার", "হাট", "shop", "market", "store", "bazaar"), "market", "warm"),
    (("ঘর", "বাসা", "বাড়ি", "কামরা", "গুহা", "ঘরে", "home", "house", "room", "cave", "den", "hut", "bedroom", "apartment", "flat"), "room", "warm"),
    (("অফিস", "দফতর", "আদালত", "দরবার", "রাজপ্রাসাদ", "প্রাসাদ", "সভা", "office", "court", "palace", "throne", "chamber"), "office", "royal"),
    (("রান্নাঘর", "রান্না", "হেঁশেল", "kitchen", "cook", "hearth"), "kitchen", "warm"),
    (("ল্যাব", "গবেষণাগার", "পরীক্ষাগার", "কারখানা", "lab", "laboratory", "workshop", "factory", "experiment", "radar", "engineer", "inventor"), "lab", "cool"),
    (("ওয়ার্ড", "ward", "wards", "maternity", "sickroom", "infirmary"), "ward", "cool"),
    (("মর্গ", "morgue", "autopsy", "dissection", "corpse", "corpses"), "morgue", "cool"),
    (("lecture", "auditorium", "theatre", "theater", "academy", "university"), "hall", "warm"),
    (("হাসপাতাল", "hospital", "clinic", "asylum"), "hospital", "earth"),
    (("কবর", "কবরস্থান", "grave", "graves", "cemetery", "graveyard", "funeral", "buried", "tomb"), "graveyard", "earth"),
    (("স্কুল", "ক্লাস", "শ্রেণি", "মাদ্রাসা", "বিদ্যালয়", "school", "class", "college", "lesson"), "class", "cool"),
    (("রাস্তা", "পথ", "মোড়", "চত্বর", "গলি", "street", "road", "square", "alley", "lane", "city", "town"), "street", "cool"),
    (("স্টেশন", "রেল", "ট্রেন", "প্লাটফর্ম", "station", "train", "platform", "railway"), "station", "cool"),
]

# Only puppets whose sheets carry no baked-in lettering (no "SELL!!" / "BILL" stickers).
CAST_WORDS = [
    (("চাচা", "কাকা", "মামা", "uncle", "father", "বাবা", "আব্বা"), "form:dad", 1.70),
    (("মা", "আম্মা", "মায়ের", "স্ত্রী", "বউ", "মেয়ে", "রানি", "mother", "mom", "wife", "queen", "woman", "lady", "girl"), "form:lady", 1.60),
    (("ভাগ্নে", "ছেলে", "পোলা", "শিশু", "বাচ্চা", "নাতি", "kid", "boy", "child", "son", "nephew", "grandson"), "form:kid", 1.20),
    (("মালিক", "রাজা", "বাদশা", "সাহেব", "বস", "king", "boss", "owner", "master", "lord"), "cast:king", 1.74),
    (("কর্মী", "চাকর", "সৈনিক", "পাহারাদার", "worker", "servant", "soldier", "guard"), "cast:scout", 1.52),
    (("বন্ধু", "সঙ্গী", "সাথী", "friend", "companion", "mate"), "form:standard", 1.70),
    (("শিক্ষক", "গুরু", "পুরোহিত", "বৃদ্ধ", "দাদা", "teacher", "guru", "priest", "elder", "old man"), "form:elder", 1.68),
    (("জেলে", "মাঝি", "নাবিক", "fisher", "fisherman", "sailor", "boatman", "keeper"), "cast:sailor", 1.68),
    (("ডাক্তার", "doctor", "nurse", "সেবিকা"), "form:standard", 1.66),
    (("বৈজ্ঞানিক", "গবেষক", "scientist", "researcher", "professor"), "cast:scientist", 1.70),
    (("শিক্ষার্থী", "ছাত্র", "student", "pupil"), "cast:scholar", 1.64),
    (("যোদ্ধা", "সেনাপতি", "warrior", "fighter", "knight", "samurai"), "cast:samurai", 1.72),
    (("ব্যবসায়ী", "মহাজন", "merchant", "trader", "businessman"), "cast:prospector", 1.72),
    (("নায়ক", "রাফি", "hero", "protagonist"), "form:standard", 1.70),
    (("রobot", "robot", "রোবট"), "cast:robot", 1.70),
]

# When a script writes `00:04 [রাফি]: ...`, the label is a stronger casting clue than the words.
SPEAKER_RULES = [
    (("queen",), "form:queenbee", 1.35),                  # 2026-12 "So, you're a honeybee": real 3D insects (MODEL3D below), heights sized to the model
    (("drone",), "form:dronebee", 1.3),
    (("honeybee", "bee"), "form:bee", 1.3),
    (("mosquito_boy",), "form:mosquito", 1.45),          # 2026-12 "So, you're a mosquito": the male (nectar) mosquito
    (("mosquito",), "form:mosquito", 1.55),              # the lead is the animal
    (("woodward",), "form:standard", 1.76),
    (("dawson",), "form:dad", 1.72),
    (("oakley",), "form:elder", 1.72),
    (("weiner",), "form:noodle", 1.86),
    (("prankster", "cole"), "form:standard", 1.80),        # 1910 Dreadnought hoax: tall Cole in a frock coat and top hat
    (("interpreter", "adrian"), "form:noodle", 1.92),       # Adrian Stephen, a head taller than everyone
    (("virginia",), "form:lady", 1.64),
    (("admiral",), "form:elder", 1.72),
    (("prince", "buxton"), "form:dad", 1.74),
    (("napoleon",), "form:standard", 1.52),          # Rick plays the emperor short
    (("চাচা", "কাকা", "মামা", "uncle", "boss", "মালিক", "owner", "সাহেব"), "form:dad", 1.70),
    (("মা", "মায়ের", "mother", "mom", "আম্মা"), "form:lady", 1.60),
    (("রাফি", "নায়ক", "hero", "protagonist"), "form:standard", 1.70),
    (("বর্ণনাকারী", "narrator", "voiceover", "voice over", "কথক"), "form:elder", 1.68),
    (("ভাগ্নে", "নephew", "nephew", "ছেলে", "kid", "child"), "form:kid", 1.20),
    (("guard", "soldier", "musketeer", "pilot", "airman", "gunner", "grenadier"), "form:chad", 1.74),
    (("বন্ধু", "friend", "buddy", "elder", "grandpa"), "form:elder", 1.68),     # a second grown man who is not the "owner"
]


def speaker_puppet(label):
    low = (label or "").lower()
    for keys, puppet, height in SPEAKER_RULES:
        if any(k.lower() in low for k in keys):
            return puppet, height
    return None


# cast drawn as a real 3D model instead of the card (templates/threejs_film/sets/insects3d.js; film.js "model3d")
MODEL3D = {"form:bee": {"module": "sets/insects3d.js", "builder": "buildBee", "opts": {"kind": "worker", "scale": 0.8}},
           "form:queenbee": {"module": "sets/insects3d.js", "builder": "buildBee", "opts": {"kind": "queen", "scale": 0.85}},
           "form:dronebee": {"module": "sets/insects3d.js", "builder": "buildBee", "opts": {"kind": "drone", "scale": 0.8}}}

PROP_WORDS = [
    (("খাতা", "বই", "ডায়েরি", "book", "notebook", "ledger", "diary"), "khata", "notebook"),
    (("টাকা", "পয়সা", "মুদ্রা", "money", "cash", "coin", "gold", "sona", "সোনা"), "coin", "coin"),
    (("চিঠি", "letter", "note", "message"), "letter", "letter"),
    (("বাক্স", "প্যাকেট", "মিষ্টি", "box", "packet", "parcel", "sweet", "chest"), "box", "box"),
    (("ফোন", "phone", "mobile"), "phone", "phone"),
    (("কলম", "pen", "pencil"), "pen", "pen"),
    (("তলোয়ার", "sword", "knife", "ছুরি"), "sword", "sword"),
    (("ওষুধ", "medicine", "bottle", "বোতল"), "bottle", "bottle"),
    (("জাল", "net", "rope", "দড়ি"), "net", "net"),
    (("ভাত", "খাবার", "food", "rice", "bowl"), "bowl", "bowl"),
    (("চা", "tea", "cup"), "tea", "cup"),
    (("মাছ", "fish", "মৎস্য"), "fish", "fish"),
    (("চকলেট", "chocolate", "candy"), "chocolate", "chocolate"),
    (("পপকর্ন", "ভুট্টা", "popcorn", "corn", "kernel"), "popcorn", "popcorn"),
    (("রুটি", "পাউরুটি", "bread", "loaf", "bun"), "bread", "bread"),
    (("ফ্লাস্ক", "টেস্টটিউব", "flask", "beaker", "test tube", "potion"), "flask", "flask"),
    (("আপেল", "ফল", "apple", "fruit"), "apple", "apple"),
    (("চাবি", "key"), "key", "key"),
    (("ঘড়ি", "watch"), "watch", "watch"),
]

# STORY OBJECTS: the thing a line is about, built in 3D on a side table beside the stage (place_kit makers),
# shown in the wide shots next to the character and given its own insert shot (framing "O") on its word.
OBJECT_WORDS = [
    (("পেট্রি", "জীবাণু", "ছত্রাক", "petri", "dish", "mould", "mold", "bacteria", "germ", "culture"), "petri_dish"),
    (("অণুবীক্ষণ", "microscope"), "microscope"),
    (("ফ্লাস্ক", "flask", "beaker", "test tube", "chemical", "potion", "liquid", "nitroglycerin"), "flask_set"),
    (("বই", "খাতা", "book", "notebook", "diary", "ledger", "library"), "book_stack"),
    (("টাকা", "পয়সা", "মুদ্রা", "সোনা", "money", "coin", "gold", "cash", "treasure", "rich", "fortune"), "coins"),
    (("রুটি", "পাউরুটি", "bread", "loaf", "bakery"), "bread"),
    (("পুরস্কার", "পদক", "prize", "award", "trophy", "medal"), "trophy"),   # not "nobel": a person's name
    (("ওষুধ", "বোতল", "medicine", "bottle", "pill", "drug", "cure"), "bottle"),
    (("ডিনামাইট", "বিস্ফোরক", "dynamite", "explosive", "sticks"), "dynamite"),
    (("সুইচবোর্ড", "switchboard"), "switchboard"),
    (("toilet", "seat", "tank", "flush", "valve", "bowl"), "toilet"),
    (("bullet hole", "holes on the plane"), "holed_panel"),
    (("champagne bottle", "bottles", "boiled"), "boiling_bottles"),
    (("tin can", "tin cans", "cans$", "tin$"), "tin_cans"),
    (("bayonet", "bayonets"), "can_bayonet"),
    (("coffee", "kettles", "kettle"), "coffee_set"),               # before "pot": "pots of coffee" is coffee, not a chamber pot
    (("tea$", "teapot", "tea twin"), "tea_set"),
    (("chamber pot", "chamberpot", "pot$", "pots$"), "chamber_pot"),     # "$": whole word, so "pot" does not fire inside "potato"
    (("s-bend", "bend", "bends the pipe", "pipe"), "s_trap"),
    (("বেসিন", "basin", "wash", "chlorine"), "basin"),
    (("টেলিফোন", "telephone", "phone call", "phone exchange"), "telephone"),
    (("চকলেট", "chocolate", "candy"), "chocolate"),
    (("পপকর্ন", "popcorn", "kernel", "corn"), "popcorn"),
    (("ঘড়ি", "clock", "hour"), "clock"),
    (("রেডিও", "radio", "signal", "broadcast"), "radio"),
    (("চিঠি", "খবরের কাগজ", "letter", "message", "newspaper", "headline", "obituary"), "letter"),
]


# a story object the character can lift: the drawn hand prop (poses.mjs PROPS) that stands for it
FLOOR_OBJ = {"toilet", "holed_panel"}   # story objects that stand on the floor
VOICE_OVER = True      # Rick: a narrator off screen; set False for a film where the cast speaks every line
HOLDABLE = {"flask_set": "flask", "bottle": "bottle", "letter": "letter", "book_stack": "notebook", "coins": "coin",
            "bread": "bread", "chocolate": "chocolate", "popcorn": "popcorn", "coffee_set": "cup", "tea_set": "cup"}
OBJ_SIZE = {"coffee_set": 0.4, "tea_set": 0.36, "boiling_bottles": 0.45, "tin_cans": 0.4, "can_bayonet": 0.45, "holed_panel": 1.1, "toilet": 0.9, "chamber_pot": 0.26, "s_trap": 0.36, "basin": 0.22, "switchboard": 0.9, "telephone": 0.3, "trophy": 0.45, "microscope": 0.5, "flask_set": 0.32, "bottle": 0.26, "popcorn": 0.34, "clock": 0.34,
            "radio": 0.3, "book_stack": 0.3, "coins": 0.22, "bread": 0.3, "petri_dish": 0.2, "chocolate": 0.2, "letter": 0.25}
# the anchor sits at the object's middle; objects are measured from the side-table top (0.86 m)
OBJ_MID = {"coffee_set": 0.12, "tea_set": 0.1, "boiling_bottles": 0.3, "tin_cans": 0.25, "can_bayonet": 0.18, "holed_panel": 0.6, "toilet": 0.0, "chamber_pot": 0.1, "s_trap": 0.2, "switchboard": 0.45, "telephone": 0.14, "trophy": 0.22, "microscope": 0.28, "flask_set": 0.14, "bottle": 0.1, "popcorn": 0.18, "clock": 0.17, "radio": 0.11, "book_stack": 0.12}


def object_of(text):
    """(maker kind, the word index in the line where it is named) or None."""
    low = text.lower(); best = None
    for keys, kind in OBJECT_WORDS:
        for k in keys:
            i = key_at(low, k)
            pri = OBJ_PRIORITY.get(kind, 9)
            if i >= 0 and (best is None or (pri, i) < (best[2], best[0])):
                best = (i, kind, pri)
    if not best:
        return None
    return best[1], len(words_of(text[:best[0]]))


OBJ_PRIORITY = {"boiling_bottles": -2, "tin_cans": -1, "can_bayonet": -2, "holed_panel": 0, "s_trap": 0, "trophy": -1, "dynamite": 0, "petri_dish": 1, "microscope": 1}   # the story's hero object wins over money or paper in the same line


# A line's emotion. Each row: (mood, the face every cast character has (char2d FACES), the motion-library
# feeling, the light look, words). One face per line, held for the whole line: the old version cycled
# eight faces every 2 s and mixed in meme faces from the baby / elder / villain sets, which read as a glitch.
EMOTIONS = [
    ("cry", "crying", "sad", "cool_blue", ("কাঁদ", "কান্না", "কেঁদে", "cry", "cried", "weep", "wept", "tears", "sob")),
    ("anger", "angry", "angry", "flash_red", ("রাগ", "রাগে", "গর্জন", "angry", "anger", "furious", "rage", "roar", "shout")),
    ("fear", "scared", "scared", "flash_red", ("ভয়", "ভীত", "আতঙ্ক", "scared", "afraid", "fear", "terror", "panic", "danger")),
    ("shock", "shocked", "shocked", "flash_red", ("হতবাক", "shock", "horror", "dead", "explod", "disaster")),
    ("surprise", "surprised", "surprised", "spot_hero", ("অবাক", "আশ্চর্য", "হঠাৎ", "surprise", "amazed", "sudden", "strange", "noticed", "unexpected")),
    ("laugh", "laugh", "happy", "warm_glow", ("হাসি", "হেসে", "হাসে", "ঠাট্টা", "laugh", "joke", "funny")),
    ("happy", "happy", "happy", "warm_glow", ("খুশি", "আনন্দ", "happy", "joy", "smile", "glad", "kind", "gave", "gift", "saved", "love")),
    ("proud", "proud", "proud", "gold_wash", ("গর্ব", "গর্বিত", "জিত", "proud", "victory", "won", "win", "prize", "famous", "rich", "success")),
    ("sad", "sad", "sad", "cool_blue", ("দুঃখ", "কষ্ট", "হারিয়ে", "sad", "sorrow", "lonely", "lost", "poor", "hungry", "sick", "died")),
    ("worried", "worried", "worried", "cool_blue", ("চিন্তা", "worried", "worry", "nervous", "problem", "trouble")),
    ("curious", "think", "thinking", "spot_hero", ("ভাব", "curious", "wonder", "idea", "think", "thought", "test", "experiment", "study", "discover")),
    ("confused", "confused", "confused", "spot_hero", ("বুঝ", "কেন", "confused", "puzzle", "strange")),
    ("smug", "smirk", "smug", "gold_wash", ("চালাক", "ধূর্ত", "smug", "clever", "trick")),
]
EMOTION_BY_NAME = {e[0]: e for e in EMOTIONS}
EMOTION_ALIASES = {"joy": "happy", "smile": "happy", "scared": "fear", "afraid": "fear", "angry": "anger",
                   "surprised": "surprise", "shocked": "shock", "think": "curious", "thinking": "curious",
                   "crying": "cry", "neutral": "neutral", "calm": "neutral", "excited": "happy"}
NEUTRAL = ("neutral", "standard", "neutral", "warm_up", ())


def emotion_of(text, explicit=None):
    """The one emotion of a line: an explicit ~mood wins, then the words, then a line that ends in '!'
    reads as a surprise, else neutral."""
    if explicit:
        k = EMOTION_ALIASES.get(explicit.lower(), explicit.lower())
        return NEUTRAL if k == "neutral" else EMOTION_BY_NAME.get(k, NEUTRAL)
    low = text.lower(); best = None
    for e in EMOTIONS:
        for k in e[4]:
            i = key_at(low, k)
            if i >= 0 and (best is None or i < best[0]):
                best = (i, e)
    if best:
        return best[1]
    return EMOTION_BY_NAME["surprise"] if text.rstrip().endswith("!") else NEUTRAL


# What the body does on a line: a move from templates/motion_styles (animated, with anticipation and settle).
# Order matters: the first row whose word appears earliest in the line wins.
ACTIONS = [
    ("cry", "react/sob", ("কাঁদ", "cry", "cried", "weep", "wept", "sob")),
    ("dance", "react/dance", ("নাচ", "dance", "danced", "party")),
    ("celebrate", "jump", ("জিত", "celebrate", "won", "win", "cheer", "hooray")),
    ("idea", "react/idea", ("বুদ্ধি", "idea", "realis", "realiz", "understood", "invent", "named", "called", "decided")),
    ("confused", "react/confused", ("confused", "puzzled", "wonder")),
    ("backaway", "react/backaway", ("পিছিয়ে", "backed away", "afraid", "scared")),
    ("stomp", "react/stomp", ("tantrum", "stomp", "furious")),
    ("sigh", "react/sigh", ("দীর্ঘশ্বাস", "sigh", "tired")),
    ("run", "run", ("দৌড়", "ছুট", "run", "ran", "rush", "chase", "flee", "escape", "hurr", "sprint")),
    ("walk", "walk", ("হাঁট", "এল", "গেল", "ফিরে", "walk", "went", "came", "come", "arriv", "return", "enter", "visit", "travel", "left his", "left her", "left the")),
    ("fall", "fall", ("পড়ে", "fell", "fall", "trip", "slip", "collapse", "faint")),
    ("jump", "jump", ("লাফ", "jump", "leap", "hop")),
    ("sit", "sit", ("বস", "sit", "sat")),
    ("kneel", "kneel", ("হাঁটু", "kneel", "knelt", "beg", "pray")),
    ("wait", "wait", ("অপেক্ষা", "wait", "stood", "stand")),
    ("turn", "turn", ("ঘুর", "noticed", "notice", "spotted", "looked back", "turned", "saw")),
    ("inspect", "inspect", ("দেখ", "খোঁজ", "look", "examin", "inspect", "study", "studied", "test", "check", "found", "discover", "search", "grew")),
    ("build", "hammer", ("বানা", "build", "built", "fix", "repair", "hammer", "made", "make")),
    ("push", "push", ("ঠেল", "push", "pull", "shove")),
    ("press", "button", ("চাপ", "press", "switch", "button", "turned on")),
    ("drink", "drink", ("পান", "drink", "drank", "sip")),
    ("eat", "eat", ("খা", "eat", "ate", "bite", "taste")),
    ("write", "write", ("লিখ", "write", "wrote", "sign", "signed")),
    ("phone", "phone", ("ফোন", "phone", "call him", "call her", "rang")),
]
ACTION_BY_NAME = {a[0]: a for a in ACTIONS}


def action_of(text, explicit=None):
    if explicit:
        k = explicit.lower()
        if k in ACTION_BY_NAME:
            return ACTION_BY_NAME[k]
        for a in ACTIONS:                       # the library's own action names work too (!inspect, !hammer)
            if a[1] == k or a[1].split("/")[0] == k:
                return a
        return None
    low = text.lower(); best = None
    for a in ACTIONS:
        for k in a[2]:
            i = key_at(low, k)
            if i >= 0 and (best is None or i < best[0]):
                best = (i, a)
    return best[1] if best else None


_MOVES = None


def motion_library():
    """The move list of templates/motion_styles/library.mjs (id, action, views, feelings), read once through node."""
    global _MOVES
    if _MOVES is None:
        lib = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "templates", "motion_styles", "library.mjs")
        js = ("import(process.argv[1]).then(m => console.log(JSON.stringify(m.LIB.map(e => "
              "({id: e.id, action: e.action, views: e.views || [], feelings: e.feelings || [], energy: e.energy || 2})))))")
        try:
            out = subprocess.run(["node", "--input-type=module", "-e", js.replace("import(process.argv[1])", "import(%s)" % json.dumps("file://" + lib))],
                                 capture_output=True, text=True, timeout=60)
            _MOVES = json.loads(out.stdout) if out.returncode == 0 else []
        except Exception:
            _MOVES = []
    return _MOVES


def pick_move(action, feeling, view, avoid=()):
    """Same scoring as pick() in library.mjs: the feeling first, then the view the camera needs."""
    if "/" in action and not action.startswith(("walk", "run", "jump")):
        pool = [m for m in motion_library() if m["id"] == action]
    else:
        pool = [m for m in motion_library() if m["action"] == action.split("/")[0]]
    if not pool:
        return None

    def score(m):
        sc = 0
        if feeling in m["feelings"]:
            sc += 10 - 2 * m["feelings"].index(feeling)
        elif "neutral" in m["feelings"]:
            sc += 3
        sc += 2 if view in m["views"] else (0 if "front" in m["views"] else -6)
        if m["id"] in avoid:
            sc -= 5
        return sc
    return max(pool, key=score)["id"]


def parse_label(label, out=None):
    """'hero scientist @lab ~happy !walk #NO_GO' -> ('hero scientist', 'lab', 'happy', 'walk'); out["sign"] = 'NO GO'."""
    place = mood = act = None
    words = []
    m = re.search(r'#(?:sign)?\s*"([^"]+)"', label or "")      # #sign "PRIZE|12 000 FRANCS": words on a sign or screen in this line's place, | = new line
    if m:
        if out is not None:
            out["sign"] = m.group(1); out["_sign_line"] = True
        label = label[:m.start()] + label[m.end():]
    for tok in (label or "").split():
        if tok.startswith("#") and len(tok) > 1 and out is not None:
            out["sign"] = tok[1:].replace("_", " ")
        elif tok.startswith("@") and len(tok) > 1:
            place = tok[1:]
        elif tok.startswith("~") and len(tok) > 1:
            mood = tok[1:]
        elif tok.startswith("!") and len(tok) > 1:
            act = tok[1:]
        elif tok.startswith("*") and len(tok) > 1 and out is not None:     # *tin_cans: this line's story object, by maker name (*none: no object)
            out["_obj"] = tok[1:]
        elif tok.startswith("+") and ">" in tok and out is not None:        # +loaf>lena: this line's speaker hands a loaf to lena (tools/interact.py GIVE)
            o_, to_ = tok[1:].split(">", 1)
            out.setdefault("give", []).append((o_.lower(), to_.lower()))
        elif tok.startswith("^") and len(tok) > 1 and out is not None:     # ^night ^golden ^day ...: the light of this line's place
            out["light"] = tok[1:]
        elif tok.startswith("&") and len(tok) > 1 and out is not None:     # &guard8: a crowd of 8 guards in this line's place
            m = re.match(r"&([a-z_]+?)(\d*)$", tok)
            if m:
                out.setdefault("crowd", []).append((m.group(1), int(m.group(2) or 6)))
        else:
            words.append(tok)
    return " ".join(words), place, mood, act


POSE_RULES = [
    (("লেখ", "লিখ", "write", "note", "sign"), "write"),
    (("ধর", "ধরে", "grab", "hold", "catch"), "hold_out"),
    (("দেখ", "দেখা", "show", "look", "দেখল", "তাক", "stare", "watch"), "point_up"),
    (("বল", "বলে", "say", "tell", "shout", "চিৎকার", "ডাক"), "point_out"),
    (("হাত", "hands", "pray", "প্রার্থনা"), "hands_hips"),
    (("দৌড়", "ছুট", "run", "chase"), "lean_in"),
    (("খোঁজ", "তালাশ", "search", "find"), "bend_down"),
    (("ঘুম", "sleep", "rest"), "crouch"),
    (("মুক্ত", "free", "release", "জিত", "win", "celebrate"), "cheer"),
    (("কাট", "cut", "break", "ভাঙ", "push", "ঠেল"), "push"),
    (("কাঁদ", "cry", "weep"), "hand_mouth"),
    (("হাস", "laugh", "joke"), "clap"),
    (("শুন", "listen", "hear"), "lean_in"),
]

MOODS = ["warm_up", "spot_hero", "cool_blue", "gold_wash", "flash_red", "warm_glow"]
FX_KINDS = ["glow", "glint", "dust_hit", "paper_flutter", "coin_glint", "dust_puff"]


# --------------------------------------------------------------------------- text
def split_sentences(text):
    t = " ".join(str(text).split())
    parts = re.split(r"(?<=[।!?\.])\s+|\n+", t)
    out = []
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if out and len(p.split()) < 3:
            out[-1] = out[-1] + " " + p
        else:
            out.append(p)
    return out


WORD_RE = re.compile(r"[0-9\u0980-\u09FFA-Za-z]+(?:['’\-][0-9\u0980-\u09FFA-Za-z]+)*")


def words_of(sentence):
    return WORD_RE.findall(sentence)


def synth_words(sentences):
    """Even, speech-like timing: ~0.19 s + 0.035 s per letter, a breath at every full stop."""
    out, t = [], 0.15
    for s in sentences:
        for w in words_of(s):
            dur = max(0.24, min(0.66, 0.18 + 0.032 * len(w)))
            out.append({"w": w, "s": round(t, 2), "e": round(t + dur, 2)})
            t += dur
        t += 0.34
    if out:
        out[-1]["e"] = round(out[-1]["e"] + 0.25, 2)
    return out


def fit_to_sentences(words, sentences):
    """Real timings but the script may phrase it differently: split the word list by the sentence lengths."""
    counts = [max(1, len(words_of(s))) for s in sentences]
    total = sum(counts)
    n = len(words)
    if total == n:
        bounds, acc = [], 0
        for c in counts:
            bounds.append((acc, acc + c - 1)); acc += c
        return bounds
    bounds, acc = [], 0
    for i, c in enumerate(counts):
        a = min(n - 1, round(acc / total * n)); acc += c
        b = min(n - 1, round(acc / total * n) - 1) if i < len(counts) - 1 else n - 1
        bounds.append((a, max(a, b)))
    return bounds


def key_at(low, key):
    """Where a lexicon key starts in the lower-cased text, or -1.
    Latin keys must start a word ("pen" must not fire inside "opened", "lab" inside "collaborate");
    endings are free so plurals and verb forms still match. Bangla keys stay substrings, because
    Bangla glues case endings and particles onto the word."""
    k = key.lower()
    if k.endswith("$") and len(k) > 1:       # "pot$": the whole word only
        m = re.search(r"(?<![a-z0-9])" + re.escape(k[:-1]) + r"(?![a-z0-9])", low)
        return m.start() if m else -1
    if k.isascii():
        m = re.search(r"(?<![a-z0-9])" + re.escape(k), low)
        return m.start() if m else -1
    return low.find(k)


def has(text, keys):
    low = text.lower()
    return any(key_at(low, k) >= 0 for k in keys)


def find_first(text, table):
    low = text.lower(); best = None
    for row in table:
        for k in row[0]:
            i = key_at(low, k)
            if i >= 0 and (best is None or i < best[0]):
                best = (i, row)
    return best[1] if best else None


# --------------------------------------------------------------------------- analysis
def analyse(sentences):
    rows = []
    for s in sentences:
        pl = find_first(s, PLACE_WORDS)
        prop = find_first(s, PROP_WORDS)
        cast = find_first(s, CAST_WORDS)
        emo = emotion_of(s)
        face = None if emo[0] == "neutral" else (emo[0], emo[1])
        pose = "stand"
        for keys, p in POSE_RULES:
            if has(s, keys):
                pose = p; break
        rows.append(dict(text=s, place=pl[1] if pl else None, palette=pl[2] if pl else None,
                         prop=(prop[1], prop[2]) if prop else None,
                         cast=(cast[1], cast[2]) if cast else None,
                         face=face, pose=pose, emotion=emo, action=action_of(s), object=object_of(s)))
    return rows


def cast_map_cast(rows, M):
    """FILM_CAST_MAP (2026-12, named cast): {"sheet": "<path>.mjs", "cast": {speaker: {"spec": name, "height": m}}}.
    Each speaker (and each receiver of a +prop>to) is its own body, drawn from the given sheet; no role guessing."""
    names = ["hero", "partner", "other", "fourth", "fifth"]
    order = []
    tok = lambda r: ((r.get("speaker") or "").split() or [""])[0].lower()
    for r in rows:
        for t in [tok(r)] + [to for _o, to in r.get("give", [])]:
            if t in M["cast"] and t not in order:
                order.append(t)
    if len(order) > 5:
        sys.exit("FILM_CAST_MAP: %d bodies in one episode (%s) - split the story, 5 at most" % (len(order), ", ".join(order)))
    role = {t: names[i] for i, t in enumerate(order)}
    cast = {}
    for t, nm in role.items():
        h = M["cast"][t]["height"]
        cast[nm] = {"puppet": "cast:story_cast/" + nm, "height": h, "heads_tall": 2.4 if h <= 1.3 else 2.8,
                    "head_aspect": HEAD_ASPECT, "_spec": M["cast"][t]["spec"], "_speaker": t}
    for r in rows:
        r["who"] = role.get(tok(r), names[0])
        r["give"] = [(o, role[to]) if to in role else (o, to) for o, to in r.get("give", [])]
    return cast


def write_mapped_sheet(ep, cast, M):
    d = os.path.join(ep, "cast", "sheets"); os.makedirs(d, exist_ok=True)
    src = os.path.basename(M["sheet"]); shutil.copy(M["sheet"], os.path.join(d, src))
    pairs = ", ".join('["%s", "%s"]' % (nm, c["_spec"]) for nm, c in cast.items())
    open(os.path.join(d, "story_cast.mjs"), "w").write(
        "// GENERATED from FILM_CAST_MAP: each role is a named character of %s\n"
        "import { CAST as SRC } from './%s';\nexport const TITLE = 'story cast';\n"
        "export const CAST = [%s].map(([role, n]) => { const s = SRC.find(x => x.name === n); if (!s) throw new Error('no spec ' + n); return { ...s, name: role }; });\n" % (src, src, pairs))


def build_cast(rows, size=3):
    if os.environ.get("FILM_CAST_MAP"):
        return cast_map_cast(rows, json.load(open(os.environ["FILM_CAST_MAP"])))
    counts = {}
    for r in rows:
        if r["cast"]:
            counts[r["cast"]] = counts.get(r["cast"], 0) + 1
    for r in rows:
        spk = (r.get("speaker") or "").lower()
        if any(k in spk for k in ("বর্ণনাকারী", "narrator", "voiceover", "voice over", "কথক")):
            continue
        sp = speaker_puppet(r.get("speaker"))
        if sp:
            counts[sp] = counts.get(sp, 0) + 3
    chosen = []
    speaking = {speaker_puppet(r.get("speaker")) for r in rows} - {None}
    # 2026-12: a labelled speaker always gets a body; bodies only mentioned in the text come after them
    for (puppet, height), _n in sorted(counts.items(), key=lambda kv: (kv[0] not in speaking, -kv[1])):
        if all(p != puppet for p, _ in chosen):
            chosen.append((puppet, height))
    defaults = [("form:standard", 1.70), ("form:lady", 1.60), ("form:kid", 1.20), ("form:dad", 1.70)]
    for d in defaults:
        if len(chosen) >= size:
            break
        if all(p != d[0] for p, _ in chosen):
            chosen.append(d)
    names = ["hero", "partner", "other", "fourth", "fifth"]   # up to 5 bodies; each place shows only the ones whose lines are there
    cast = {}
    for (puppet, height), nm in zip(chosen[:size], names):
        cast[nm] = {"puppet": puppet, "height": height,
                    "heads_tall": 2.4 if height <= 1.3 else 2.8,
                    "head_aspect": HEAD_ASPECT}
        if puppet in MODEL3D:
            cast[nm]["model3d"] = MODEL3D[puppet]
    for r in rows:
        r["who"] = "hero"
        spk = (r.get("speaker") or "").lower()
        if any(k in spk for k in ("বর্ণনাকারী", "narrator", "voiceover", "voice over", "কথক")):
            continue                      # the narrator is a voice, not a fourth body on stage
        sp = speaker_puppet(r.get("speaker"))
        if sp:
            for nm, c in cast.items():
                if c["puppet"] == sp[0]:
                    r["who"] = nm; break
            continue
        if r["cast"]:
            for nm, c in cast.items():
                if c["puppet"] == r["cast"][0]:
                    r["who"] = nm; break
    return cast


# --------------------------------------------------------------------------- sets (data)
SIZES = {"picnic": [16, 14], "fruit": [16, 14], "breakfast": [16, 14], "bloomfield": [30, 30], "uvflower": [18, 18], "flowers": [18, 18], "entrance": [16, 12], "hive": [16, 12], "antarctica": [16, 16], "iceland": [16, 16], "jurassic": [16, 16], "beach": [16, 16], "runway": [16, 16], "stage": [12, 10], "clinic": [10, 8], "kebab": [14, 12], "bedroom": [8, 7], "underwater": [14, 14], "meadow": [14, 14], "yard": [14, 14], "solicitor": [9, 7], "nhm": [30, 24], "sussex": [30, 30], "lab1953": [9, 7], "gallery": [12, 12], "geosoc": [12, 9], "workroom": [10, 8], "gravelpit": [22, 22], "deck": [22, 30], "harbour": [24, 30], "telegraph": [11, 9], "carriage": [3.2, 9], "anchorage": [24, 30], "engine": [7, 14], "cabin": [9, 7], "costumier": [10, 7], "wireless": [9, 7], "press": [12, 7], "battlefield": [28, 26], "camp": [26, 24], "snowfield": [28, 26], "tent": [9, 7], "sky": [40, 40], "gunner": [4, 12], "airfield": [28, 26], "warroom": [11, 8], "palace": [14, 11], "prison": [7, 6], "village": [24, 22], "street": [22, 22], "field": [24, 22], "station": [16, 20], "market": [14, 10], "hospital": [22, 24], "graveyard": [26, 24],
         "ward": [13, 9], "hall": [12, 10]}
OUTDOOR = ("street", "field", "station", "market", "hospital", "graveyard", "village", "airfield", "battlefield", "camp", "snowfield", "deck", "harbour", "anchorage", "gravelpit", "sussex", "nhm", "yard", "meadow", "underwater", "kebab", "runway", "beach", "jurassic", "iceland", "antarctica", "entrance", "flowers", "uvflower", "bloomfield", "breakfast", "fruit", "picnic")
SET_KINDS = ("room", "shop", "office", "kitchen", "class", "lab", "street", "market", "field", "station",
             "ward", "morgue", "hall", "hospital", "graveyard", "palace", "prison", "village", "airfield", "warroom", "sky", "gunner", "battlefield", "camp", "snowfield", "tent", "deck", "harbour", "cabin", "costumier", "wireless", "press", "telegraph", "carriage", "anchorage", "engine", "workroom", "gravelpit", "geosoc", "gallery", "lab1953", "sussex", "nhm", "solicitor", "yard", "meadow", "underwater", "bedroom", "kebab", "clinic", "stage", "runway", "beach", "jurassic", "iceland", "antarctica", "hive", "entrance", "flowers", "uvflower", "bloomfield", "breakfast", "fruit", "picnic")


def clear_stage(furniture, kind):
    """Keep the acting area clear: no table/stall/crate may stand between the lens and the cast.
    Steps are the exception - they are deliberately under a short character's feet."""
    out = []
    sy = STAGE_Y.get(kind, 0.65)
    for f in furniture:
        if f["kind"] in ("rug", "step"):
            out.append(f); continue
        x, y = f["at"][0], f["at"][1]
        if abs(x) < 2.5 and y < sy + 1.45:                 # in front of / on top of a stage slot
            x = -3.3 if x <= 0 else 3.3
            y = max(y, sy + 2.25)
            f = dict(f, at=[round(x, 2), round(y, 2)])
        out.append(f)
    return out


def layout_for(kind, palette, seed, variant=0):
    """Everything the set needs, as data. Furniture positions are explicit so Python knows the floor plan."""
    W, D = SIZES.get(kind, [9, 7])
    F = []
    door = "right"
    if kind == "room":
        F = [dict(kind="table", at=[0.4, 2.75], rot=0), dict(kind="chair", at=[-0.5, 3.15], rot=0),
             dict(kind="shelf", at=[-3.0, 2.65], rot=0), dict(kind="plant", at=[3.0, 2.05]),
             dict(kind="lamp", at=[2.85, 1.55]), dict(kind="rug", at=[0.0, 1.15])]
    elif kind in ("shop", "market"):
        F = [dict(kind="counter", at=[0.0, 2.45], rot=0), dict(kind="shelf", at=[0.0, 3.15], rot=0),
             dict(kind="sacks", at=[-3.0, 2.4]), dict(kind="crate", at=[3.0, 2.3])] if kind == "shop" else \
            [dict(kind="stall", at=[-2.7, 2.35], rot=0), dict(kind="stall", at=[2.7, 2.35], rot=0),
             dict(kind="crate", at=[-1.2, 1.85]), dict(kind="sacks", at=[1.15, 2.05])]
    elif kind == "office":
        F = [dict(kind="desk", at=[0.3, 2.85], rot=0), dict(kind="chair", at=[0.3, 3.3], rot=0),
             dict(kind="cupboard", at=[-3.0, 2.75], rot=0), dict(kind="plant", at=[3.0, 2.1]),
             dict(kind="lamp", at=[2.9, 1.6])]
    elif kind == "kitchen":
        F = [dict(kind="stove", at=[-2.4, 2.9], rot=0), dict(kind="counter", at=[1.0, 3.0], rot=0),
             dict(kind="table", at=[1.8, 2.15], rot=0), dict(kind="shelf", at=[-3.2, 2.35], rot=0)]
    elif kind == "lab":
        F = [dict(kind="machine", at=[-2.3, 2.95], rot=0), dict(kind="lab_bench", at=[1.6, 2.9], rot=0),
             dict(kind="shelf", at=[3.3, 2.4], rot=0), dict(kind="lamp", at=[-3.6, 1.6])]
    elif kind == "class":
        F = [dict(kind="blackboard", at=[0.0, 3.35]), dict(kind="desk", at=[-1.8, 2.65], rot=0),
             dict(kind="chair", at=[-1.8, 3.15], rot=0), dict(kind="bench", at=[1.7, 2.55], rot=0)]
    elif kind == "street":
        F = [dict(kind="lamp", at=[-5.0, 1.45]), dict(kind="bench", at=[4.2, 2.15], rot=0),
             dict(kind="crate", at=[2.4, 2.75])]
    elif kind == "field":
        F = [dict(kind="crate", at=[2.2, 2.4])]
    elif kind == "station":
        F = [dict(kind="bench", at=[3.0, 3.2], rot=0), dict(kind="crate", at=[-4.0, 2.5])]
    elif kind == "ward":       # two rows of iron beds down a long room, screens, tall windows
        F = [dict(kind="hospital_bed", at=[x, y], rot=0) for x in (-5.2, -3.0, 3.0, 5.2) for y in (1.2, 3.2)]
        F += [dict(kind="screen", at=[-4.1, 2.2], rot=0), dict(kind="screen", at=[4.1, 2.2], rot=0),
              dict(kind="hospital_bed", at=[-0.9, 3.4], rot=0), dict(kind="hospital_bed", at=[0.9, 3.4], rot=0)]
        door = "left"
    elif kind == "morgue":     # a stone slab with a covered body right behind the cast, tiles, a bucket
        F = [dict(kind="autopsy_table", at=[0.4, 2.55], rot=0), dict(kind="shelf", at=[-3.3, 2.6], rot=0)]
    elif kind == "hall":       # a lecture theatre: rows of benches rising behind a lectern
        F = [dict(kind="tiers", at=[0.0, 2.6], rot=0, rows=3, w=10), dict(kind="lectern", at=[2.6, 1.6], rot=0)]
        door = "none"
    elif kind == "hospital":
        F = [dict(kind="bench", at=[4.2, 2.4], rot=0)]
    elif kind == "palace":     # 2026-12: throne on a dais at the end of a red carpet, chandeliers
        F = [dict(kind="throne", at=[0.0, 3.9], rot=0), dict(kind="carpet_runner", at=[0.0, 1.0], rot=0, d=5.6),
             dict(kind="chandelier", at=[-2.2, 1.8], rot=0), dict(kind="chandelier", at=[2.2, 1.8], rot=0)]
        door = "none"
    elif kind == "prison":     # a stone cell: straw, a bucket, a plank bed, bars
        F = [dict(kind="straw", at=[-1.6, 2.4], rot=0), dict(kind="bucket", at=[2.4, 2.6], rot=0), dict(kind="bench", at=[-1.4, 3.3], rot=0)]
        door = "none"
    elif kind == "village":
        F = []
    elif kind == "airfield":   # the bomber, tower and hangar are built by the set itself
        F = []
    elif kind in ("battlefield", "camp", "snowfield", "tent"):   # Napoleonic sets: built (and animated) by the set itself
        F = []
        door = "none"
    elif kind in ("sky", "gunner"):   # action in the air: everything is built (and animated) by the set
        F = []
        door = "none"
    elif kind == "warroom":    # the hole chart on the back wall and a map table are built by the set
        F = []
        door = "none"
    elif kind == "graveyard":
        F = []
    elif kind in ("deck", "harbour", "costumier", "wireless", "press", "telegraph", "carriage", "anchorage", "engine", "workroom", "gravelpit", "geosoc", "gallery", "lab1953", "sussex", "nhm", "solicitor", "yard", "meadow", "underwater", "bedroom", "kebab", "clinic", "stage", "runway", "beach", "jurassic", "iceland", "antarctica", "hive", "entrance", "flowers", "uvflower", "bloomfield", "breakfast", "fruit", "picnic"):   # 1910 naval/Edwardian sets: built by the set itself
        F = []
        door = "none"
    elif kind == "cabin":      # the admiral's desk with a chair behind it; the panelling and portholes are built by the set
        F = [dict(kind="desk", at=[0.6, 2.85], rot=0), dict(kind="chair", at=[0.6, 3.3], rot=0), dict(kind="cupboard", at=[-3.2, 2.75], rot=0)]
        door = "left"
    if variant:                                    # a second view of the same place: fewer, differently placed props
        F = F[1:] if len(F) > 2 else F
        for i, f in enumerate(F):
            f["at"] = [f["at"][0] * 0.8, f["at"][1] + 0.1 * (i % 2)]
    if kind in ("room", "office", "kitchen", "class", "shop", "lab", "hall"):
        F.append(dict(kind="rug", at=[0.0, -0.30]))          # something under the camera's feet in a wide shot
    if kind not in ("ward", "hall", "palace", "warroom", "airfield", "sky", "gunner", "battlefield", "camp", "snowfield", "tent", "deck", "harbour", "costumier", "wireless", "press", "telegraph", "carriage", "anchorage", "engine", "workroom", "gravelpit", "geosoc", "gallery", "lab1953", "sussex", "nhm", "solicitor", "yard", "meadow", "underwater", "bedroom", "kebab", "clinic", "stage", "runway", "beach", "jurassic", "iceland", "antarctica", "hive", "entrance", "flowers", "uvflower", "bloomfield", "breakfast", "fruit", "picnic"):
        F = clear_stage(F, kind)
    layout = {"kind": kind, "palette": palette, "size": [W, D], "door": door,
              "furniture": F, "seed": seed, "goods": "fruit" if kind == "market" else "jars"}
    return layout


FEATURES = {
    "picnic": ("hand", "hand"),
    "fruit": ("apple", "apple"),
    "breakfast": ("spoon", "spoon"),
    "bloomfield": ("field", "field"),
    "uvflower": ("uvbloom", "uvbloom"),
    "flowers": ("bloom", "bloom"),
    "entrance": ("door", "door"),
    "hive": ("comb", "comb"),
    "antarctica": ("berg", "berg"),
    "iceland": ("houses", "houses"),
    "jurassic": ("dino", "dino"),
    "beach": ("fin", "fin"),
    "runway": ("plane", "plane"),
    "stage": ("podium", "podium"),
    "clinic": ("bench", "bench"),
    "kebab": ("shop", "shop"),
    "bedroom": ("bed", "bed"),
    "underwater": ("larva", "larva"),
    "meadow": ("flower", "flower"),
    "yard": ("tyre", "tyre"),
    "solicitor": ("desk", "desk"),
    "nhm": ("entrance", "entrance"),
    "sussex": ("manor", "manor"),
    "lab1953": ("specimen", "jaw specimen"),
    "gallery": ("display_case", "display case"),
    "geosoc": ("lectern", "lectern"),
    "workroom": ("skull", "skull"), "gravelpit": ("sieve", "sieve"),
    "telegraph": ("morse_key", "morse key"), "carriage": ("window", "window"), "anchorage": ("dreadnought", "dreadnought"), "engine": ("wheel", "wheel"),
    "deck": ("turret", "turret"), "harbour": ("launch", "launch"), "cabin": ("portholes", "portholes"), "costumier": ("mirror", "mirror"), "wireless": ("transmitter", "transmitter"), "press": ("press", "press"),
    "room": ("window", "back"), "shop": ("counter", "counter"), "market": ("stall", "stall"),
    "office": ("desk", "desk"), "kitchen": ("stove", "stove"), "lab": ("machine", "machine"), "class": ("board", "board"),
    "street": ("street", "street"), "field": ("field", "field"), "station": ("clock", "clock"),
    "ward": ("bed", "bed"), "morgue": ("autopsy_table", "autopsy_table"), "hall": ("tiers", "tiers"),
    "hospital": ("facade", "facade"), "graveyard": ("graves", "graves"),
    "battlefield": ("cannon", "cannon"), "camp": ("fire", "fire"), "snowfield": ("snowfield", "snowfield"), "tent": ("map", "map"), "sky": ("bomber", "bomber"), "gunner": ("gun", "gun"), "airfield": ("bomber", "bomber"), "warroom": ("map", "map"), "palace": ("throne", "throne"), "prison": ("cell", "cell"), "village": ("village", "village"),
}


def feature_point(kind, layout):
    """World point of the set object a place frame is built around."""
    W, D = layout["size"]
    if kind == "room":
        return [-W * 0.28, D / 2 - 1.0, 1.30, "window"]
    if kind in ("shop", "market"):
        f = next((f for f in layout["furniture"] if f["kind"] in ("counter", "stall")), None)
        x, y = (f["at"] if f else (0, 2.4))
        return [x, y, 1.05, "counter" if kind == "shop" else "stall"]
    if kind == "office":
        return [0.3, 2.85, 0.80, "desk"]
    if kind == "kitchen":
        return [-2.4, 2.9, 0.90, "stove"]
    if kind == "lab":
        return [-2.3, 2.95, 1.30, "machine"]
    if kind == "class":
        return [0.0, 3.3, 1.65, "board"]
    if kind == "street":
        return [0.0, 4.0, 1.20, "street"]
    if kind == "field":
        return [0.0, 3.0, 0.80, "field"]
    if kind == "station":
        return [-3.0, 3.4, 1.40, "clock"]
    if kind == "ward":
        return [3.0, 3.2, 0.70, "bed"]
    if kind == "morgue":
        return [0.4, 2.55, 1.00, "autopsy_table"]
    if kind == "hall":
        return [0.0, 3.5, 1.40, "tiers"]
    if kind == "hospital":
        return [0.0, layout["size"][1] / 2 - 4.0, 2.40, "facade"]
    if kind == "graveyard":
        return [-2.8, 3.2, 0.70, "graves"]
    if kind == "battlefield":
        return [-2.7, 5.6, 1.00, "cannon"]
    if kind == "camp":
        return [-2.6, 3.2, 0.80, "fire"]
    if kind == "snowfield":
        return [0.0, 3.0, 1.00, "snowfield"]
    if kind == "tent":
        return [-2.4, 3.2, 0.90, "map"]
    if kind == "sky":
        return [0.0, 3.2, 1.25, "bomber"]
    if kind == "gunner":
        return [-0.7, 2.6, 1.40, "gun"]
    if kind == "airfield":
        return [-1.0, 4.8, 1.80, "bomber"]
    if kind == "warroom":
        return [0.0, 3.6, 2.00, "map"]
    if kind == "palace":
        return [0.0, 3.9, 1.20, "throne"]
    if kind == "prison":
        return [-0.8, 2.6, 1.40, "cell"]
    if kind == "village":
        return [3.2, 3.4, 0.60, "village"]
    if kind == "deck":
        return [-2.0, 6.0, 2.0, "turret"]      # between the wing turrets (era1910 deck): P turret on the left of frame, guns, fore funnel and tripod ahead     # aimed at head height: the guns loom above, the guard of honour stays out of the caption band
    if kind == "harbour":
        return [5.6, 3.2, 0.60, "launch"]
    if kind == "workroom":
        return [0.6, 2.3, 1.15, "skull"]          # the reconstructed skull on its stand on the bench
    if kind == "gravelpit":
        return [1.2, 3.4, 0.5, "sieve"]           # the sieve and spoil heap at the working face
    if kind == "geosoc":
        return [0.6, 2.4, 1.3, "lectern"]
    if kind == "gallery":
        return [0.8, 2.6, 1.3, "display_case"]
    if kind == "lab1953":
        return [0.1, 2.68, 1.0, "specimen"]     # the stained jaw under the lens on the bench
    if kind == "sussex":
        return [4, 14, 2.5, "manor"]
    if kind == "nhm":
        return [0, 11, 3, "entrance"]
    if kind == "solicitor":
        return [0.6, 2.6, 1.0, "desk"]
    if kind == "yard":
        return [1.7, 2.8, 0.35, "tyre"]
    if kind == "meadow":
        return [-1.4, 2.6, 1.0, "flower"]
    if kind == "underwater":
        return [1.6, 3.2, 2.0, "larva"]
    if kind == "bedroom":
        return [1.0, 2.8, 0.6, "bed"]
    if kind == "kebab":
        return [0, 6, 2.6, "shop"]
    if kind == "clinic":
        return [1.7, 2.8, 1.0, "bench"]
    if kind == "stage":
        return [0, 3.2, 1.2, "podium"]
    if kind == "runway":
        return [0, 14, 2.5, "plane"]
    if kind == "beach":
        return [3, 16, 0.6, "fin"]
    if kind == "jurassic":
        return [3.5, 9, 3.2, "dino"]
    if kind == "iceland":
        return [0, 14, 3, "houses"]
    if kind == "antarctica":
        return [0, 22, 4, "berg"]
    if kind == "hive":
        return [2.2, 5.0, 1.2, "comb"]
    if kind == "entrance":
        return [0, 5.4, 0.6, "door"]
    if kind == "flowers":
        return [1.9, 3.2, 1.6, "bloom"]
    if kind == "uvflower":
        return [1.8, 3.0, 1.5, "uvbloom"]
    if kind == "bloomfield":
        return [0, 12, 0.5, "field"]
    if kind == "breakfast":
        return [1.7, 1.9, 0.5, "spoon"]
    if kind == "fruit":
        return [1.9, 3.4, 1.3, "apple"]
    if kind == "picnic":
        return [1.4, 3.6, 1.4, "hand"]
    if kind == "telegraph":
        return [0.8, 2.2, 1.1, "morse_key"]
    if kind == "carriage":
        return [1.2, 1.5, 1.3, "window"]
    if kind == "anchorage":
        return [-1.0, 9.0, 2.6, "dreadnought"]   # a point on the line to the ship (72 m out): the camera stays by the boat, the ship fills the back
    if kind == "engine":
        return [-0.8, 2.6, 1.25, "wheel"]
    if kind == "cabin":
        return [2.5, 3.0, 1.75, "portholes"]
    if kind == "costumier":
        return [2.6, 2.5, 1.30, "mirror"]
    if kind == "wireless":
        return [-0.8, 2.6, 1.25, "transmitter"]
    if kind == "press":
        return [0.0, 0.3, 1.30, "press"]
    return [0.0, 2.6, 1.20, "table"]


def build_places(rows, slug, cast=None):
    """Four places from the topic: the story's own place, a second one, and two more views/lights of them.
    Short characters get a low step built into every floor plan, so their face is not lost under the captions."""
    counts = {}
    for r in rows:
        if r["place"]:
            counts[r["place"]] = counts.get(r["place"], 0) + 1
    primary = max(counts, key=counts.get) if counts else "room"
    secondary = next((k for k in counts if k != primary), None) or ("street" if primary != "street" else "field")
    first = "morning" if primary in OUTDOOR else "interior"
    lights = [first, "golden", "day", "night"]
    palettes = ["warm", "earth", "cool", "royal" if primary in OUTDOOR else "warm"]
    kinds = [primary, secondary, primary, secondary]
    places = []
    for i in range(4):
        kind = kinds[i]
        lay = layout_for(kind, palettes[i], seed=3 + i, variant=1 if i in (1, 3) else 0)
        places.append(dict(name="p%d" % (i + 1), kind=kind, light=lights[i], palette=palettes[i],
                           layout=lay, feature=feature_point(kind, lay), variant=1 if i in (1, 3) else 0))
    if cast:
        sy0 = STAGE_Y.get(primary, 0.65)
        for who, c in cast.items():
            if c["height"] >= 1.5 or c.get("model3d"):   # a 3D insect hovers: no step under it
                continue
            x, y = SLOTS[who][0], (sy0 if who == "hero" else sy0 + 0.70)
            for p in places:
                lay = p["layout"]
                yk = (STAGE_Y.get(p["kind"], 0.65) if who == "hero" else STAGE_Y.get(p["kind"], 0.65) + 0.70)
                lay["furniture"].append(dict(kind="step", at=[round(x, 2), round(yk, 2)], rot=0))
    return places, primary


def story_place_kinds(rows):
    """The place of every line, in story order: the line's own place word (or its @place label), else the
    place of the line before. Lines before the first named place take that first place."""
    seq, cur = [], None
    for r in rows:
        if r.get("place"):
            cur = r["place"]
        seq.append(cur)
    first = next((k for k in seq if k), None)
    return [k or first for k in seq]


def build_story_places(rows, cast=None):
    """One set per place the story visits (in order, up to 6), each in its own light. Returns None for a
    one-place story, which keeps the older 'four views of one place' plan."""
    seq = story_place_kinds(rows)
    kinds = list(dict.fromkeys(k for k in seq if k))
    if len(kinds) < 2:
        return None
    return build_beat_places(rows, seq, cast, cap=24 if os.environ.get("FILM_LOOK") == "vivid" else 16)


PALETTE_CYCLE = ["warm", "cool", "earth", "royal", "night"]
LIGHT_CYCLE = {"picnic": ["day", "golden", "day"], "fruit": ["day", "golden", "day"], "breakfast": ["interior", "interior", "interior"], "bloomfield": ["day", "golden", "day"], "uvflower": ["night", "night", "night"], "flowers": ["day", "golden", "day"], "entrance": ["day", "golden", "day"], "hive": ["interior", "interior", "interior"], "antarctica": ["day", "day", "day"], "iceland": ["day", "golden", "day"], "jurassic": ["golden", "day", "golden"], "beach": ["day", "day", "golden"], "runway": ["day", "golden", "day"], "stage": ["evening", "evening", "evening"], "clinic": ["lab", "interior", "lab"], "kebab": ["night", "night", "night"], "bedroom": ["night", "night", "night"], "underwater": ["day", "day", "day"], "meadow": ["day", "golden", "day"], "yard": ["day", "golden", "day"], "solicitor": ["interior", "golden", "interior"], "nhm": ["day", "golden", "day"], "sussex": ["day", "golden", "day"], "lab1953": ["lab", "interior", "lab"], "gallery": ["interior", "golden", "interior"], "geosoc": ["evening", "interior", "evening"], "workroom": ["interior", "lab", "interior"], "gravelpit": ["day", "golden", "day"], "telegraph": ["interior", "interior", "evening"], "carriage": ["day", "golden", "day"], "anchorage": ["golden", "day", "golden"], "engine": ["interior", "interior", "night"], "deck": ["day", "day", "golden"], "harbour": ["day", "golden", "day"], "cabin": ["interior", "interior", "evening"], "costumier": ["interior", "evening", "interior"], "wireless": ["interior", "interior", "night"], "press": ["night", "interior", "night"], "lab": ["lab", "night", "lab"], "room": ["interior", "evening", "night"], "office": ["evening", "interior", "golden"],
               "class": ["interior", "golden", "evening"], "kitchen": ["interior", "evening", "morning"], "shop": ["interior", "golden", "evening"],
               "street": ["morning", "golden", "night", "day"], "field": ["day", "golden", "night", "morning"],
               "station": ["golden", "day", "night"], "market": ["day", "golden", "morning"],
               "ward": ["morning", "interior", "evening"], "morgue": ["lab", "night", "lab"], "hall": ["golden", "interior", "evening"],
               "hospital": ["morning", "golden", "night", "day"], "graveyard": ["golden", "evening", "night"],
               "battlefield": ["day", "golden", "evening"], "camp": ["evening", "night", "golden"], "snowfield": ["morning", "day", "evening"], "tent": ["interior", "evening", "night"], "sky": ["day", "golden", "day"], "gunner": ["interior", "interior", "night"], "airfield": ["day", "golden", "morning"], "warroom": ["interior", "evening", "interior"], "palace": ["golden", "interior", "evening"], "prison": ["night", "evening", "night"], "village": ["day", "morning", "golden"]}
CROP_WORDS = ("potato", "potatoes", "vegetable", "harvest", "crop")
ARMY_WORDS = ("army", "armies", "soldier", "war", "battle", "front", "সৈন্য", "যুদ্ধ")


def build_beat_places(rows, seq, cast=None, per=2, cap=16):
    """2026-12, Rick shows a new picture every ~3 s: every run of lines in one place is cut into sets of at most
    `per` lines, and each set is its own variant of that place (layout, light, palette, clutter). A new KIND of
    place is marked so only it gets the wide establishing move."""
    places, cur, n_kind, last_kind = [], None, {}, None
    crop = any(has(r["text"], CROP_WORDS) for r in rows)      # a story about a crop: every field is that crop
    for r, k in zip(rows, seq):
        k = k or (last_kind or "room")
        if cur is None or k != last_kind or cur["_n"] >= per or (r.get("light") and r["light"] != cur["light"]):
            if len(places) >= cap:                       # out of sets: stay in the last one of this kind
                same = [p for p in places if p["kind"] == k]
                cur = same[-1] if same else places[-1]
            else:
                first_visit = k not in n_kind
                i = n_kind.get(k, 0); n_kind[k] = i + 1
                pal = (r.get("palette") if i == 0 and r.get("palette") else PALETTE_CYCLE[(len(places) + i) % len(PALETTE_CYCLE)])
                light = LIGHT_CYCLE.get(k, ["interior", "evening", "night"])[i % len(LIGHT_CYCLE.get(k, [1, 2, 3]))]
                lay = layout_for(k, pal, seed=3 + len(places) * 5, variant=i % 2)
                light = r.get("light") or light
                if light == "night":
                    lay["night"] = True
                cur = dict(name="p%d" % (len(places) + 1), kind=k, light=light, palette=pal, layout=lay,
                           feature=feature_point(k, lay), variant=i % 2, new_kind=(first_visit if VIVID else k != last_kind), _n=0)
                places.append(cur)
        cur["_n"] += 1
        r["_place"] = cur
        if k == "field" and has(r["text"], ARMY_WORDS) and not crop:
            cur["layout"]["camp"] = True
        if k == "field" and crop:
            cur["layout"]["crop"] = True
        if k == "sky" and has(r["text"], ("engine", "bullet there", "never made it", "shot down", "on fire")):
            cur["layout"]["engineHit"] = True          # a hit engine burns and the plane goes down
        if k == "sky" and has(r["text"], ("coming home", "came home", "formation", "flew home")):
            cur["layout"]["formation"] = True          # no flak, no holes: the bombers fly home together
        if k == "warroom" and has(r["text"], ("engine", "clean", "no holes", "untouched")):
            cur["layout"]["circles"] = True          # the engines get circled once someone notices them
        last_kind = k
    for p in places:
        p.pop("_n", None)
        if p["kind"] == "station":
            p["layout"]["trainX"] = round(-2.5 + (int(p["name"][1:]) % 3) * 2.0, 1)
    if cast:
        for who, c in cast.items():
            if c["height"] >= 1.5 or c.get("model3d"):   # a 3D insect hovers: no step under it
                continue
            for p in places:
                yk = STAGE_Y.get(p["kind"], 0.65) + (0 if who == "hero" else 0.70)
                p["layout"]["furniture"].append(dict(kind="step", at=[round(SLOTS[who][0], 2), round(yk, 2)], rot=0))
    return places


HOSPITAL_WORDS = ("ward", "hospital", "mothers", "patient", "nurse", "clinic", "হাসপাতাল")
SET_BUILT = ("cabin", "costumier", "wireless", "press", "telegraph", "carriage", "engine", "workroom", "geosoc", "gallery", "lab1953", "solicitor", "bedroom", "clinic", "stage", "hive")
INDOOR = ("tent", "room", "shop", "office", "kitchen", "class", "lab", "ward", "morgue", "hall", "palace", "prison", "warroom", "gunner", "cabin", "costumier", "wireless", "press", "telegraph", "carriage", "engine", "workroom", "geosoc", "gallery", "lab1953", "solicitor", "bedroom", "clinic", "stage", "hive")
DRESS = {   # what makes a room read at first sight (Rick's sets are dense): extra makers per kind, beyond layout_for's furniture
    "lab": [("tiles", [0, 1.6], {"a": "#d9e2e6", "b": "#3a4a5a"}), ("pipes", [0, 3.2], {}), ("wall_shelf", [2.6, 3.17], {"z": 1.55}),
            ("pendant_lamp", [0.6, 1.6], {"color": "#d6ecff", "shade": "#2f3a46"}), ("pendant_lamp", [-2.4, 2.4], {"color": "#d6ecff"}), ("poster", [-0.9, 3.29], {"color": "#3e7fd2"})],
    "kitchen": [("tiles", [0, 1.6], {}), ("wall_shelf", [-0.4, 3.17], {"z": 1.6}), ("pendant_lamp", [0.5, 1.5], {})],
    "room": [("wall_shelf", [2.2, 3.17], {"z": 1.5}), ("poster", [0.9, 3.29], {}), ("pendant_lamp", [0.4, 1.6], {})],
    "office": [("wall_shelf", [2.4, 3.17], {"z": 1.6}), ("poster", [-1.0, 3.29], {"color": "#8f2f3f"}), ("pendant_lamp", [0.3, 1.7], {"power": 2.6})],
    "class": [("poster", [2.6, 3.29], {"color": "#2f6a3f"}), ("pendant_lamp", [-0.6, 1.6], {}), ("pendant_lamp", [1.6, 2.2], {})],
    "shop": [("wall_shelf", [-2.0, 3.17], {"z": 1.7}), ("pendant_lamp", [0.0, 1.8], {})],
    "ward": [("tall_window", [-4.4, 4.3], {}), ("tall_window", [-1.6, 4.3], {}), ("tall_window", [1.6, 4.3], {"color": "#fff1d6"}),
             ("tall_window", [4.4, 4.3], {}), ("pendant_lamp", [0.0, 2.0], {"z": 3.2, "color": "#fff1d6"})],
    "morgue": [("tiles", [0, 1.6], {"a": "#cfd6d2", "b": "#4a5550"}), ("pendant_lamp", [0.4, 2.55], {"z": 2.1, "color": "#e8fff4", "power": 4.2}),
               ("pipes", [0, 3.2], {}), ("wall_shelf", [2.6, 3.17], {"z": 1.55})],
    "hall": [("pendant_lamp", [-2.0, 2.0], {"z": 3.4}), ("pendant_lamp", [2.0, 2.0], {"z": 3.4}), ("blackboard", [-2.6, 4.8], {})],
}
DEFAULT_SIGN = {"lab": "LAB 3", "station": "PLATFORM 1", "shop": "OPEN"}
INDOOR_LIGHTS = {"lab": ["lab", "lab", "night"], "class": ["interior", "evening", "golden"], "office": ["evening", "interior", "night"]}


def dress_places(rows, row_places, all_places, cast):
    """Dense sets, practical light, a readable sign, and the story's objects on side tables."""
    seen_kind = {}
    for p in all_places:
        lay, kind = p["layout"], p["kind"]
        n = seen_kind.get(kind, 0); seen_kind[kind] = n + 1
        if kind in INDOOR:
            lay["size"] = SIZES.get(kind, [9, 7])
            for mk, at, opt in DRESS.get(kind, []):
                lay["furniture"].append(dict(kind=mk, at=list(at), rot=0, **opt))
            side = -1 if p.get("variant") else 1
            if kind not in SET_BUILT:                   # story-specific sets dress themselves; generic sacks would clash
              lay["furniture"].append(dict(kind="clutter", at=[side * 2.9, 2.9], rot=0, n=4 + n % 3))
        elif kind in ("street", "station", "market", "hospital"):
            lay["furniture"].append(dict(kind="clutter", at=[-3.6 if n % 2 else 3.6, 3.4], rot=0, n=5))
            if "new_kind" not in p:                     # beat places already chose their own light
                p["light"] = INDOOR_LIGHTS.get(kind, ["interior", "evening", "night"])[n % 3]
        text = next((r.get("sign") for r, rp in zip(rows, row_places) if rp is p and r.get("sign")), None) or DEFAULT_SIGN.get(kind)
        if kind == "hospital":       # the hospital's name over its gate
            lay["furniture"].append(dict(kind="sign", at=[0.0, lay["size"][1] / 2 - 3.6], rot=0, text=text or "GENERAL HOSPITAL",
                                         color="#ffe2a6", z=4.0, w=3.4, h=.7))
            text = None
        srow = next((r for r, rp in zip(rows, row_places) if rp is p and r.get("_sign_line")), None)
        if text and (kind in INDOOR + ("station",) or srow):
            col = {"lab": "#7dffb2", "class": "#ffd36b", "office": "#ff5c4a"}.get(kind, "#ffcf5a" if srow else "#ff4a3d")
            nm = "sign_" + p["name"]
            if kind in INDOOR + ("station",):
                sx, sy, sz, posts = (-1.1 if kind != "lab" else 0.7), 3.27, 2.25, False
            else:                                        # outdoors: a board on two posts beside the stage, facing the camera
                sx, sy, sz, posts = (2.3 if n % 2 == 0 else -2.3), STAGE_Y.get(kind, 0.65) + 1.4, 1.95, True
            lay["furniture"].append(dict(kind="sign", at=[sx, sy], rot=0, text=text, color=col, z=sz, w=1.7, h=.62 if "|" not in text else .9,
                                         name=nm, posts=posts))
            if srow:                                     # a #sign line: the sign is in the story, so it is an object of the place and the line's insert
                p["_sign_obj"] = (nm, [sx, sy, sz]); p["_sign_text"] = text
                if not srow.get("object"):
                    srow["object"] = (nm, 0)
        texts = " ".join(r["text"] for r, rp in zip(rows, row_places) if rp is p)
        if kind in ("lab", "room", "class") and has(texts, HOSPITAL_WORDS):
            for bx in (-3.0, 3.0):
                lay["furniture"].append(dict(kind="hospital_bed", at=[bx, 2.4], rot=0))
        # story objects: side tables beside the stage, first on the hero's right, then left, then further back
        sy = STAGE_Y.get(kind, 0.65)
        slots = [[0.95, sy + 0.30], [-0.95, sy + 0.30], [1.75, sy + 0.95], [-1.75, sy + 0.95]]
        objs = list(dict.fromkeys(r["object"][0] for r, rp in zip(rows, row_places) if rp is p and r.get("object") and not r["object"][0].startswith("sign_")))
        if kind in ("sky", "gunner"):       # action in the air: the set itself is the object (holes, fire, flak)
            objs = []
        p["objects"] = dict([p["_sign_obj"]]) if p.get("_sign_obj") else {}
        for k, ob in enumerate(objs[:4]):
            x, y = slots[k]
            if ob in FLOOR_OBJ:       # big objects stand on the floor, not on a side table
                lay["furniture"].append(dict(kind=ob, at=[x, y + 0.2], rot=0, name=ob)); p["objects"][ob] = [x, y + 0.2, 0.5]; continue
            lay["furniture"].append(dict(kind="side_table", at=[x, y], rot=0, z=0.86))
            lay["furniture"].append(dict(kind=ob, at=[x, y], rot=0, z=0.86, name=ob))
            p["objects"][ob] = [x, y, 0.86 + OBJ_MID.get(ob, 0.05)]


def assign_places(rows, places):
    """Story into quarters: each quarter gets its own set, so a long film has four places even in one location.
    A very short film uses two of them (fewer cuts, and the world gate is relaxed under 30 s).
    A story that visits several places (build_story_places) keeps each line in its own place."""
    if all(r.get("_place") is not None for r in rows):
        return [r["_place"] for r in rows]
    n = len(rows)
    if n <= 8:
        return [places[0] if i * 2 < n else places[2] for i in range(n)]
    return [places[min(3, i * 4 // max(1, n))] for i in range(n)]


# --------------------------------------------------------------------------- sets (files)
SET_TEMPLATE = """// SET: {kind} ({palette}) - GENERATED by tools/autofilm.py, then yours to edit.
// This is a normal set module: build(THREE, scene, film, ctx). The floor plan is plain data below;
// the geometry comes from the shared kit, so every generated set speaks the same metres / Z-up language.
import {{ buildPlace }} from "../../kit/sets/place_kit.js";

export const layout = {layout};

export function build(THREE, scene, film, ctx) {{
  return buildPlace(THREE, scene, film, ctx, layout);
}}
"""


def write_sets(ep, places):
    sd = os.path.join(ep, "sets")
    os.makedirs(sd, exist_ok=True)
    written = []
    for p in places:
        path = os.path.join(sd, "set_%s.js" % p["name"])
        with open(path, "w", encoding="utf-8") as f:
            f.write(SET_TEMPLATE.format(kind=p["kind"], palette=p["palette"],
                                        layout=json.dumps(p["layout"], ensure_ascii=False, indent=1)))
        written.append(path)
    return written


# --------------------------------------------------------------------------- camera (levelled to the subject)
PLACE_DIST = {"field": 9.0, "entrance": 24.0, "berg": 17.0, "dino": 10.0, "plane": 9.0, "houses": 8.0}


def cam_for(framing, subject, height, feature=None, deep=False, side=None, ang=0):
    """24 mm, portrait. Distances/aims solved against film_plan's own projection so the measured gates agree:
    W = whole body in the world, M = medium, C = close, P = place, O = object insert."""
    sx, sy = subject[0], subject[1]
    if framing == "P" and feature:
        fx, fy, fz, fname = feature
        d = PLACE_DIST.get(fname, 5.2)                      # 2026-12: a building facade or a manor across the fields needs the lens far back
        pos = [round(fx * 0.30 + 0.25, 3), round(fy - d, 3), round(1.45 + max(0.0, d - 5.2) * 0.12, 3)]
        aim = [round(fx, 3), round(fy, 3), round(fz, 3)]
        return pos, aim
    if framing == "O" and feature:
        fx, fy, fz, name = feature
        size = OBJ_SIZE.get(name, 0.2)                  # tall things (a trophy, a microscope) need the lens further back
        d = 0.42 + 1.25 * size
        pos = [round(fx - 0.3 * d, 3), round(fy - d, 3), round(fz + 0.15 + 0.35 * d, 3)]
        aim = [round(fx, 3), round(fy, 3), round(fz, 3)]
        return pos, aim
    if side is None:
        side = 0.10 if abs(sx) < 0.15 else (0.36 if sx > 0 else -0.36)
    # ANGLES (2026-12, Rick changes the composition every 2-4 s): 1 = three-quarter from the left, 2 = from the
    # right, 3 = low and looking up. Never from above (CB_RULES: no high or top-down camera on a character).
    if ang == 1:
        side = side - 0.95
    elif ang == 2:
        side = side + 0.95
    H = max(0.95, height)
    # CLOSE (2026-12, measured on rendered stills against Rick's frames): the plan's projection reads the
    # puppets about 1.6x bigger than they render, so the old distances gave a head of 0.14 frame width on the
    # picture (Rick: 0.25). K brings every framing closer; CAM_K in the environment overrides it for tests.
    K = float(os.environ.get("CAM_K", "0.74"))   # vivid: a touch wider; the world shows in the establishing moves, heads stay ~0.22 of frame width
    if framing == "C":
        d, cz, az = 0.885 * H * K, 0.92 * H, 0.75 * H
    elif framing == "M":
        d, cz, az = 1.32 * H * K, 0.60 * H, 0.70 * H
    else:                                                    # W
        d, cz, az = (1.70 * H if not deep else 1.86 * H) * K, 0.36 * H, 0.66 * H
    if ang == 3:
        cz, az = cz * 0.45, az * 1.04
    if ang in (1, 2):
        d = d * 0.93
    pos = [round(sx + side, 3), round(sy - d, 3), round(cz, 3)]
    aim = [round(sx, 3), round(sy, 3), round(az, 3)]
    return pos, aim


VIVID = os.environ.get("FILM_LOOK", "") == "vivid"
NO_CAST_KINDS = ("sky",)   # 2026-12: places where nobody stands on stage
STAGE_Y = {"picnic": 0.65, "fruit": 0.65, "breakfast": 0.65, "bloomfield": 0.65, "uvflower": 0.65, "flowers": 0.65, "entrance": 0.65, "hive": 0.65, "antarctica": 1.20, "iceland": 1.20, "jurassic": 1.20, "beach": 1.20, "runway": 1.20, "stage": 1.40, "clinic": 1.20, "kebab": 1.20, "bedroom": 1.20, "underwater": 1.20, "meadow": 1.20, "yard": 1.20, "solicitor": 1.20, "nhm": 1.20, "sussex": 1.10, "lab1953": 1.20, "gallery": 1.20, "geosoc": 1.20, "workroom": 1.20, "gravelpit": 1.10, "deck": 1.20, "harbour": 1.20, "anchorage": 0.9, "telegraph": 1.20, "carriage": 0.9, "engine": 1.20, "battlefield": 1.10, "camp": 1.10, "snowfield": 1.10, "sky": 2.4, "gunner": 0.9, "airfield": 1.10, "village": 1.10, "street": 1.30, "field": 1.10, "market": 1.15, "station": 1.10, "hospital": 1.30, "graveyard": 1.10}
SLOTS = {"hero": [0.00, 0.65], "partner": [-1.55, 1.30], "other": [1.55, 1.30], "fourth": [-1.9, 1.0], "fifth": [1.9, 1.0]}


# --------------------------------------------------------------------------- film
def build_film(rows, places, cast, words, title, all_places=None, audio=None):
    words = [dict(w=w["w"], s=float(w["s"]), e=float(w["e"])) for w in words]
    n_words = len(words)
    n = len(rows)
    # sentence -> word span
    wi, spans = 0, []
    for r in rows:
        k = len(words_of(r["text"]))
        a, b = wi, min(n_words - 1, wi + k - 1)
        spans.append((a, b)); wi = b + 1
    end_f = int(math.ceil((words[-1]["e"] + 0.7) * FPS))
    if os.environ.get("FILM_LENGTH_S"):                 # a brief that fixes the running time (e.g. exactly 60 s): hold the last shot to it
        end_f = max(end_f, int(round(float(os.environ["FILM_LENGTH_S"]) * FPS)))
    mouthy = {}

    # ---- takes: one per run of the same place (i keeps the sentence's index)
    takes, cur = [], []
    for i, (r, p) in enumerate(zip(rows, places)):
        if cur and cur[0][2] is not p:
            takes.append(cur); cur = []
        cur.append((i, r, p))
    if cur:
        takes.append(cur)
    if len(takes) == 1 and len(rows) > 6:                       # a one-location story still earns more views of it
        half = len(rows) // 2
        takes = [[(i, rows[i], places[0]) for i in range(half)],
                 [(i, rows[i], places[2]) for i in range(half, len(rows))]]

    presence_rows = {}
    for t in takes:
        pres = set()
        for _i, _r, _p in t:
            pres.add(_r["who"])
            pres.update(to for _o, to in _r.get("give", []) if to in cast)
            if _r.get("cast"):
                pres.update(nm for nm, c in cast.items() if c["puppet"] == _r["cast"][0])
        for _i, _r, _p in t:
            presence_rows[_i] = set() if _p["kind"] in NO_CAST_KINDS else (pres or {"hero"})

    # ---- stage: fixed slots, so nobody walks through anybody; short characters stand on a step
    lift = {who: (0.24 if c["height"] < 1.5 else 0.0) for who, c in cast.items()}
    stage = {}
    for who, (x, y) in SLOTS.items():
        if who in cast:
            stage[who] = [x, y, lift[who]]
    for t in takes:
        kind = t[0][2]["kind"]
        sy = STAGE_Y.get(kind, 0.65)
        for who, p in stage.items():
            p[1] = sy if who == "hero" else sy + 0.70

    # ---- framing plan (quotas by time), one station per sentence
    p_quota = max(1, int(round(n * (0.35 if n <= 6 else 0.48))))
    plan = []; p_left = p_quota
    for i, r in enumerate(rows):
        lead = r["who"] == "hero"
        short = n <= 6
        if ((i % 2 == 1) if short else (i % max(2, round(n / max(1, p_quota))) == 1)) and p_left > 0 and (short or i < n - 1):
            f = "P"; p_left -= 1
        elif r["face"] and i % 12 == 3:
            f = "C"
        elif i % 6 == 4:
            f = "M"
        else:
            f = "W" if lead else "W2"
        plan.append(f)
    if "P" not in plan and n > 1:
        plan[min(n - 1, max(1, n // 2))] = "P"

    # ---- stations (one per sentence, plus a second beat inside longer sentences)
    establish = len({id(t[0][2]) for t in takes}) >= 2          # a story that travels: open every place on the place
    inserted, last_insert = set(), [-99.0]
    takes_out, meta = [], {}
    take_i = 0
    for t in takes:
        stations = []
        for gi, (i, r, p) in enumerate(t):
            a, b = spans[i]
            t0, t1 = words[a]["s"], words[b]["e"]
            who = r["who"]; H = cast[who]["height"] + lift[who]
            f = plan[i]
            deep = who != "hero" or f == "W2"
            if f == "W2":
                f = "W"
            shows = [x for x in cast if x in presence_rows[i]] + [p["feature"][3]] + list(p.get("objects", {}))
            if r["prop"]:
                shows.append(r["prop"][0])
            shows = list(dict.fromkeys(shows))

            def make(at, framing, subject, pos, aim, lens=24):
                st = {"at": at, "pos": pos, "aim": aim, "lens": lens, "subject": subject,
                      "framing": framing, "shows": list(shows), "hold": 0.5, "travel": 0.9}
                stations.append(st); meta[id(st)] = (stage[who], H, p, who)
                return st

            if f == "P":
                pos, aim = cam_for("P", stage[who], H, feature=p["feature"])
                first = make(0 if gi == 0 and take_i == 0 else {"s": round(max(0.0, t0 - 0.13), 2)},
                             "P", p["feature"][3], pos, aim, lens=21)
            else:
                pos, aim = cam_for(f, stage[who], H, deep=deep)
                first = make(0 if gi == 0 and take_i == 0 else {"s": round(max(0.0, t0 - 0.13), 2)},
                             f, who, pos, aim)

            # beats: a long sentence earns two camera moves, a short one earns one - the film breathes
            ob = r.get("object")
            obj_at = None
            if ob and ob[0] in p.get("objects", {}) and (id(p), ob[0]) not in inserted:
                wi = min(b, a + ob[1]); ta = round(max(t0, words[wi]["s"] - 0.12), 2)
                if ta - last_insert[0] >= (3.0 if ob[0].startswith("sign_") else 4.0):   # an insert is an accent: the first time a thing is named, at most one per 4 s (a sign opens its line: 3 s)
                    obj_at = (ta, ob[0]); inserted.add((id(p), ob[0])); last_insert[0] = ta; r["_insert"] = True
            last_beat = n > 2 and take_i == len(takes) - 1 and gi == len(t) - 1
            if not last_beat:
                fracs = ([0.25, 0.5, 0.75] if (t1 - t0) > 4.0 else
                         ([0.38, 0.72] if (t1 - t0) > 2.5 else
                          ([0.55] if ((t1 - t0) > 1.2 or n <= 6) else [])))
                for k, frac in enumerate(fracs):
                    if n <= 2:
                        bf, lens = "M", 30
                        bpos, baim = cam_for("M", stage[who], H, side=1.15)
                    elif k == 1:
                        bf, lens = "W", 24
                        bpos, baim = cam_for("W", stage[who], H, deep=deep)
                    elif f in ("P", "C"):
                        bf, lens = "W", 24
                        bpos, baim = cam_for("W", stage[who], H, deep=deep)
                    else:
                        bf, lens = "M", 30
                        bpos, baim = cam_for("M", stage[who], H)
                    tb = round(t0 + (t1 - t0) * frac, 2)
                    if obj_at and obj_at[0] - 0.5 <= tb <= obj_at[0] + 1.5:
                        continue                         # the insert owns this part of the line
                    make({"s": tb}, bf, who, bpos, baim, lens=lens)
            if obj_at:
                ox, oy, oz = p["objects"][obj_at[1]]
                opos, oaim = cam_for("O", stage[who], H, feature=[ox, oy, oz, obj_at[1]])
                for x in [x for x in stations if obj_at[0] - 1.2 < _station_time(x) <= obj_at[0] + 0.05]:
                    stations.remove(x)                   # no station just before the insert: the camera would have to jump
                if obj_at[1].startswith("sign_"):        # a 1.7 m sign, not a 0.3 m prop: back off along the view so the whole board reads (measured: x2.6)
                    k_ = 4.2 if "|" in str(p.get("_sign_text", "")) else 2.6      # a two-line board is taller: back off more (measured on COFFEE|VS TEA)
                    opos = [round(oaim[j] + (opos[j] - oaim[j]) * k_, 3) for j in range(3)]
                st = make({"s": obj_at[0]}, "O", obj_at[1], opos, oaim, lens=30)
                st["shows"] = [obj_at[1]]
                back = obj_at[0] + 1.35
                if t1 - back > 0.9:
                    rpos, raim = cam_for("M", stage[who], H)
                    make({"s": round(back, 2)}, "M", who, rpos, raim, lens=30)
                stations.sort(key=_station_time)
        # a character's own words (in quotes) are said ON camera: a medium on the speaker just before them,
        # and nothing else moves the camera from a second before to a second after
        for gi, (i, r, p) in enumerate(t):
            qm = re.search(r'"([^"]+)"|\u201c([^\u201d]+)\u201d', r["text"])
            if not qm:
                continue
            a_, b_ = spans[i]
            qa = a_ + len(words_of(r["text"][:qm.start()]))
            tq = round(max(words[a_]["s"], words[min(qa, b_)]["s"] - 0.35), 2)
            who = r["who"]; H = cast[who]["height"] + lift[who]
            qpos, qaim = cam_for("M", stage[who], H)
            qb_ = min(b_, qa + len(words_of(qm.group(1) or qm.group(2))) - 1); q_end = words[qb_]["e"]
            # nothing may arrive, or start travelling, while the character speaks: the next station waits until the words end
            ins = [_station_time(x) for x in stations if x["framing"] == "O" and tq - 1.25 < _station_time(x) <= tq]
            if ins and ins[-1] + 1.25 < q_end - 0.5:
                tq = round(ins[-1] + 1.25, 2)            # an insert just before the quote keeps its 1.25 s; the quote's face follows it
            keep = [x for k_, x in enumerate(stations) if not (tq - 1.0 < _station_time(x) < q_end + 1.4)
                    or (x["framing"] in ("P", "O") or k_ == 0) and _station_time(x) <= tq - 0.6
                    or x["framing"] == "O" and _station_time(x) <= tq - 1.2]   # the line's opening station and its insert stay: the cut lands on the sentence, not on the quote
            stations[:] = keep
            q = {"at": {"s": tq}, "pos": qpos, "aim": qaim, "lens": 30, "subject": who, "framing": "M",
                 "shows": [who], "hold": 0.5, "travel": 0.9, "_quote": True, "_qend": q_end}
            QUOTE_ENDS.append(q_end)            # 2026-12: no pass-through transition may eat a character's punchline
            meta[id(q)] = (stage[who], H, p, who)
            stations.append(q); stations.sort(key=_station_time)

        # every new place opens on the place itself, then ONE long flowing move carries the camera to the
        # character: the viewer learns where we are before the face, and the film gets its long travels
        if establish and stations and stations[0]["framing"] not in ("P", "O") and t[0][2].get("new_kind", True):   # a place that opens on its object needs no second opener
            s0 = stations[0]; st0, H0, p0, who0 = meta[id(s0)]
            pos, aim = cam_for("P", st0, H0, feature=p0["feature"])
            P = dict(s0, pos=pos, aim=aim, lens=21, framing="P", subject=p0["feature"][3])
            meta[id(P)] = meta[id(s0)]
            t_arr = _station_time(s0) + 2.0
            keep = [x for x in stations[1:] if _station_time(x) >= t_arr + 0.8 or (x["framing"] == "O" or x.get("_quote")) and _station_time(x) >= min(t_arr - 0.6, _station_time(s0) + 1.0)
                    or x.get("_quote") and _station_time(x) >= _station_time(s0) + 1.2]
            if keep and (keep[0]["framing"] == "O" or keep[0].get("_quote")) and _station_time(keep[0]) < t_arr + 1.3:
                keep[0]["_establish"] = True              # the place opens, then one move straight to its object
                stations[:] = [P] + keep
            else:
                s0["at"] = {"s": round(t_arr, 2)}
                s0["_establish"] = True
                stations[:] = [P, s0] + keep

        # a new composition every station: rotate the angle over the character framings of this take
        ANG = [0, 1, 3, 2, 0, 2, 1, 3]
        k = 0
        for x in stations:
            if x["framing"] in ("W", "M") and meta.get(id(x)) and not x.get("_establish"):
                sub, H_, p_, who_ = meta[id(x)]
                a_ = ANG[(k + take_i) % len(ANG)]
                x["pos"], x["aim"] = cam_for(x["framing"], sub, H_, deep=who_ != "hero" and x["framing"] == "W", ang=a_)
                k += 1

        # an insert holds at least 1.25 s: the station after it moves later, or goes when there is no room;
        # and it hands back to the character, never to a far place frame (0.6 m to 5 m in one move is a jump)
        j = 1
        while j < len(stations):
            if stations[j - 1]["framing"] == "O" and stations[j]["framing"] == "P" and meta.get(id(stations[j])):
                sub, H_, p_, who_ = meta[id(stations[j])]
                stations[j]["pos"], stations[j]["aim"] = cam_for("M", sub, H_)
                stations[j]["framing"] = "M"; stations[j]["subject"] = who_; stations[j]["lens"] = 30
            if (stations[j]["framing"] not in ("O", "P") and not stations[j].get("_quote")
                    and _station_time(stations[j]) - _station_time(stations[j - 1]) < 0.9):
                del stations[j]; continue                 # two stations closer than 0.9 s: the second is a jump, not a beat
            if stations[j - 1]["framing"] in ("O", "P"):
                t_o = _station_time(stations[j - 1]); want = t_o + (1.25 if stations[j - 1]["framing"] == "O" else 2.0)
                if _station_time(stations[j]) < want:
                    nxt = _station_time(stations[j + 1]) if j + 1 < len(stations) else None
                    if nxt is None or want <= nxt - 0.8:
                        stations[j]["at"] = {"s": round(want, 2)}
                    else:
                        del stations[j]; continue
            j += 1

        # travel/hold from the real gaps (the arriving station owns its travel)
        for j, st in enumerate(stations):
            if j == 0:
                st.pop("travel", None); st["hold"] = 0.7
                continue
            prev_t = _station_time(stations[j - 1])
            cur_t = _station_time(st)
            gap = max(0.5, cur_t - prev_t)
            tv = min(0.48, max(0.28, gap * 0.18))
            tv = min(tv, max(0.25, gap - 0.45))
            # any move: at most ~2 m/s of lens and ~3 m/s of aim, so a new angle never jumps
            dist = math.dist(st["pos"], stations[j - 1]["pos"]) + 0.6 * math.dist(st["aim"], stations[j - 1]["aim"])
            near = "O" in (st["framing"], stations[j - 1]["framing"])     # beside a small thing every cm is many pixels
            tv = max(tv, min(max(0.25, gap - 0.3), dist / (1.0 if near else 2.0)))
            st.pop("_quote", None)
            if st.pop("_establish", False):
                tv = round(min(2.2, max(1.2, gap * 0.8)), 2)
            elif "P" in (st["framing"], stations[j - 1]["framing"]):
                tv = max(tv, round(min(max(0.3, gap - 0.35), max(0.9, gap * 0.6)), 2))    # to or from a place frame: metres to cover, so a flowing move
            elif st.get("subject") != stations[j - 1].get("subject"):
                tv = max(tv, round(min(max(0.3, gap - 0.35), max(0.7, gap * 0.5)), 2))    # to someone else: the lens swings across the stage
            elif st["framing"] == "O" or stations[j - 1]["framing"] == "O":
                tv = max(tv, round(min(max(0.3, gap - 0.35), max(0.75, gap * 0.55)), 2))   # into and out of an insert: a real move, not a jump
            pq = stations[j - 1].get("_qend")
            if pq:                                        # the camera leaves a speaker only after the last word
                tv = min(tv, max(0.35, cur_t - pq - 0.1))
            st["travel"] = round(tv, 2)
            st["hold"] = round(max(0.40, gap - tv - 0.05), 2)
        for st in stations:
            st.pop("_qend", None)
        # film_plan reads "hold" as the rest at THIS station before the NEXT one's travel starts: hold = gap to the next
        # minus the next travel (the old rule took the gap to the previous one, which ate the next travel)
        for j, st in enumerate(stations[:-1]):
            nx = stations[j + 1]
            st["hold"] = round(max(0.3, _station_time(nx) - _station_time(st) - nx.get("travel", 0.5) - 0.05), 2)
        takes_out.append({"id": "t%d" % (take_i + 1), "place": t[0][2]["name"], "stations": stations})
        take_i += 1

    # one signature long move: the middle take's second station
    if takes_out:
        mid = takes_out[len(takes_out) // 2]
        if len(mid["stations"]) > 1:
            st = mid["stations"][1]
            prev_t = _station_time(mid["stations"][0]); cur_t = _station_time(st)
            gap = max(0.6, cur_t - prev_t)
            st["travel"] = round(min(3.2, max(1.0, gap - 0.55)), 2)
            st["hold"] = round(max(0.45, gap - st["travel"] - 0.05), 2)
            st["_signature"] = True

    # ---- acts
    # Who is in each take: the characters who speak or are named in its lines. The others leave the stage
    # (visible False) and come back when the story brings them back (visible True on their next take).
    def present_in(t):
        if t[0][2]["kind"] in NO_CAST_KINDS:         # the plane in the sky is the whole picture
            return set()
        pres = set()
        for _, r, _p in t:
            pres.add(r["who"])
            pres.update(to for _o, to in r.get("give", []) if to in cast)     # who takes the thing is in the picture
            if r.get("cast"):
                pres.update(nm for nm, c in cast.items() if c["puppet"] == r["cast"][0])
        return pres or {"hero"}
    presence = [present_in(t) for t in takes]
    row_take = {}
    for ti, t in enumerate(takes):
        for i, _r, _p in t:
            row_take[i] = ti

    acts = []
    for ti, t in enumerate(takes):
        start = 0 if ti == 0 else max(0.02, words[spans[t[0][0]][0]]["s"] - 0.14)   # before the line's own act
        lead = t[0][1]["who"]
        a0, b0 = spans[t[0][0]]
        walk_in = ti > 0 and (words[b0]["e"] - words[a0]["s"]) > 2.2 and ti % 2 == 1   # every other new set: the speaker walks in
        for who in cast:
            pos = list(stage[who])
            if walk_in and who == lead:
                pos = [round(pos[0] + (2.3 if ti % 4 == 1 else -2.3), 2), pos[1], pos[2]]
            acts.append({"who": who, "at": start if ti == 0 else {"s": start}, "pos": pos,
                         "view": "front" if who == "hero" else "34", "dir": 1,
                         "pose": "stand", "face": "k:standard", "look": "cam",
                         "visible": who in presence[ti]})
            if walk_in and who == lead:                  # ...and arrives on the mark with a steady stepping walk
                acts.append({"who": who, "at": {"s": round(start + 0.05, 2)}, "pos": list(stage[who]), "walk": True,
                             "move_s": 1.1, "dir": -1 if ti % 4 == 1 else 1})
    used_moves = []
    for i, r in enumerate(rows):
        a, b = spans[i]
        who = r["who"]; t0, t1 = words[a]["s"], words[b]["e"]
        emo = r.get("emotion") or NEUTRAL
        face = "k:" + emo[1]                 # "k:" = the kit face every character has; a bare name falls back to the role's own meme face
        view = "front" if who == "hero" else "34"
        act_row = r.get("action")
        explicit_act = r.get("_explicit_action")
        pose, move = r["pose"], None
        if act_row and (explicit_act or not r["prop"]):
            move = pick_move(act_row[1], emo[2], view, avoid=used_moves[-3:])
        if move:
            pose = "m:" + move
            used_moves.append(move)
        elif r["prop"]:
            pose = "grip_box" if r["prop"][1] == "box" else "hold_out"
        act = {"who": who, "at": {"s": round(max(0.02, t0 - 0.06), 2)}, "pose": pose, "face": face, "look": "cam"}
        # VOICE-OVER (Rick): the narrator tells the line and the character acts it with closed lips; only the words
        # in double quotes are the character's own, and only on them does the mouth move (tools/assemble_voice.py)
        qm = re.search(r'"([^"]+)"|\u201c([^\u201d]+)\u201d', r["text"])
        if qm:
            qa = a + len(words_of(r["text"][:qm.start()])); qb = min(b, qa + len(words_of(qm.group(1) or qm.group(2))) - 1)
            acts.append({"who": who, "at": {"s": round(max(0.02, words[qa]["s"] - 0.05), 2)}, "say": [qa, qb], "look": "cam"})
        elif not VOICE_OVER:
            act["say"] = [a, b]
        if r["prop"] and not move:
            act["prop"] = r["prop"][0]; act["hand"] = "R"
        # the line is about a thing on the side table: turn to it and show it, then (after its insert) pick it up
        ob = r.get("object"); obj_pos = ob and places[i].get("objects", {}).get(ob[0])
        if obj_pos:
            act["view"] = "34"; act["dir"] = 1 if obj_pos[0] > stage[who][0] else -1
            if not move and not r["prop"]:
                act["pose"] = "point_out"
            hold = HOLDABLE.get(ob[0])
            if hold and r.get("_insert") and not r["prop"]:
                wi = min(b, a + ob[1])
                acts.append({"who": who, "at": {"s": round(words[wi]["s"] + 1.2, 2)}, "pose": "hold_out", "prop": hold, "hand": "R"})
        acts.append(act)
        # a move settles back to a still stand after the line (DEAD STILL IN HOLDS); the face stays
        nxt = words[spans[i + 1][0]]["s"] if i + 1 < len(rows) else t1 + 0.8
        if (move or obj_pos) and nxt - t1 > 0.25:
            acts.append({"who": who, "at": {"s": round(min(nxt - 0.1, t1 + 0.3), 2)}, "pose": "stand", "view": "front" if who == "hero" else "34", "dir": 1, "prop": None})
        # the listener on stage answers the line's feeling with the same feeling, once, a beat later
        pres = presence[row_take[i]]
        for other in cast:
            if other == who or other not in pres:
                continue
            # a shared feeling is shared (fear, surprise, grief); a laugh, a sneer or anger AT someone is not
            reply = {"laugh": "k:skeptical", "smug": "k:annoyed", "anger": "k:worried"}.get(emo[0], face)
            acts.append({"who": other, "at": {"s": round(min(t1, t0 + 0.45 * (t1 - t0)), 2)},
                         "face": reply, "look": "cam"})
    # listeners breathe with a slow head tilt every few seconds (never a new face): a figure is never frozen,
    # and nothing flickers
    for who in cast:
        for ti, t in enumerate(takes):
            if who not in presence[ti]:
                continue
            ta = words[spans[t[0][0]][0]]["s"]
            tb = words[spans[t[-1][0]][1]]["e"]
            mine = [(words[spans[i][0]]["s"], words[spans[i][1]]["e"]) for i, r, _p in t if r["who"] == who]
            k, tt = 0, ta + 1.6
            while tt < tb - 0.6:
                if not any(s0 - 0.4 <= tt <= s1 + 0.6 for s0, s1 in mine):
                    acts.append({"who": who, "at": {"s": round(tt, 2)}, "pose": ("tiltL", "stand", "tiltR", "stand")[k % 4]})
                    k += 1
                tt += 2.4
    acts.sort(key=lambda a: a["at"]["s"] if isinstance(a["at"], dict) else a["at"])

    # ---- places / sentences / props
    places_out = {}
    for p in (all_places or places):
        places_out[p["name"]] = {"set": "set_" + p["name"], "light": p["light"], "backdrop": 9.0 if p["kind"] != "field" else 24.0}
        if p.get("light_over"):                          # the Environment Director's lighting design for this location
            places_out[p["name"]]["light_over"] = p["light_over"]
    sentences = []
    for i, r in enumerate(rows):
        a, b = spans[i]
        p = places[i]
        row = {"text": r["text"], "words": [a, b], "subject": r["who"],
               "show": list(dict.fromkeys([x for x in cast if x in presence_rows[i]] + [p["feature"][3]] + ([r["prop"][0]] if r["prop"] else [])))}
        nouns = []
        ob = r.get("object")
        if ob and ob[0] in p.get("objects", {}) and r.get("_insert"):   # an object the 4-s insert rule skipped is not promised on its word
            row["show"].append(ob[0])
            wi = min(b, a + ob[1])
            nouns.append({"word": words[wi]["w"], "at": {"s": round(words[wi]["s"], 2)}, "show": ob[0]})
        if r["prop"]:
            t0, t1 = words[a]["s"], words[b]["e"]
            nouns.append({"word": words[a]["w"], "at": {"s": round(t0 + (t1 - t0) * 0.5, 2)}, "show": r["prop"][0]})
        row["nouns"] = nouns
        if r.get("give"):
            row["give"] = [list(g) for g in r["give"]]
        sentences.append(row)

    # ---- moods / fx / sound / kicks (when audio was analysed, loudness picks the accents)
    moods, fx, sound, kicks = [], [], [], []
    peak = float((audio or {}).get("loudness_peak") or 0.0) or 1.0
    fx_every = max(1, int(round(n / max(1.0, (end_f / FPS) * 0.15))))
    for i, r in enumerate(rows):
        a, b = spans[i]; t0, t1 = words[a]["s"], words[b]["e"]
        gains = [float(w.get("gain", 0.0)) for w in words[a:b + 1] if "gain" in w]
        loud = (max(gains) / peak) if (audio and gains) else 0.0
        quiet = (sum(gains) / len(gains) / peak) if (audio and gains) else 0.0
        emo = r.get("emotion") or NEUTRAL
        mood = emo[3] if emo[0] != "neutral" else ("warm_up", "spot_hero")[i % 2]
        if loud > 0.72 and emo[0] in ("fear", "shock", "anger", "surprise"):
            mood = "flash_red"
        moods.append({"at": {"s": round(max(0.05, t0), 2)}, "look": mood})
        if emo[0] != "neutral" and (t1 - t0) > 2.0:
            moods.append({"at": {"s": round(min(t1, t0 + (t1 - t0) * 0.55), 2)}, "look": "warm_up" if mood != "warm_up" else "spot_hero"})
        on = r["prop"][0] if r["prop"] else (places[i]["feature"][3] if i % 3 == 0 else r["who"])
        if r.get("object") and r["object"][0] in places[i].get("objects", {}):
            on = r["object"][0]
        if i % fx_every == 0:
            kind = FX_KINDS[min(len(FX_KINDS) - 1, int(loud * len(FX_KINDS)))] if audio else FX_KINDS[i % len(FX_KINDS)]
            fx.append({"at": {"s": round(t0 + 0.2, 2)}, "kind": kind, "on": on})
        # sound effects that belong to the line (tools/sfx_track.py synthesises and mixes them)
        emo_n = (r.get("emotion") or NEUTRAL)[0]
        if emo_n == "surprise":
            sound.append({"at": {"s": round(t0 + 0.05, 2)}, "name": "pop"})
        elif emo_n in ("shock", "fear", "anger"):
            sound.append({"at": {"s": round(t0 + 0.05, 2)}, "name": "hit"})
        act_n = (r.get("action") or (None,))[0]
        if act_n in ("walk", "run"):
            sound.append({"at": {"s": round(t0 + 0.1, 2)}, "name": "steps_run" if act_n == "run" else "steps", "dur": round(min(4.0, t1 - t0), 2)})
        elif act_n in ("celebrate", "dance"):
            sound.append({"at": {"s": round(t0 + 0.2, 2)}, "name": "cheer", "dur": round(min(4.0, t1 - t0 + 0.8), 2)})
        if r.get("_insert"):
            ob = r["object"]; wi = min(b, a + ob[1])
            sound.append({"at": {"s": round(words[wi]["s"] + 0.05, 2)}, "name": "ding"})
        if loud > 0.6 or (not audio and i % 3 == 1):
            kicks.append({"at": {"s": round(t0, 2)}, "amp": round(1.0 + loud, 2)})

    film = {
        "title": title, "fps": FPS, "size": [1080, 1920], "end": end_f,
        "words": "voice/words.json",
        "camera_idea": {
            "name": "Level the camera to each subject",
            "why": "Every set is generated from the story, so the floor plan is known: the cast stands on it in stage slots and each beat gets a 24 mm camera levelled to that subject's own height - whole body to show the world, medium to squeeze two people, place and object frames when the beat belongs to the room or the thing.",
            "signature": "One long flowing move at the middle of the film, from the establishing framing into the turn.",
        },
        "cast": cast, "places": places_out,
        "props": {r["prop"][0]: {"kind": r["prop"][1]} for r in rows if r["prop"]},
        "takes": takes_out, "acts": acts, "sentences": sentences,
        "fx": fx, "moods": moods, "sound": sound, "kicks": kicks,
        "kit3d": True,          # real materials, sky and trees (templates/threejs_film/PBR_FEATURES.md); false = the old toon look
        # FILM_LOOK=vivid (2026-12, competitor study: clean, bright, saturated frames with distinct hues, no haze or motes, little blur)
        "post": ({"sat": float(os.environ.get("FILM_SAT", "1.22")), "lift": float(os.environ.get("FILM_LIFT", "1.32")), "dust": 0, "dof": 0.35, "vignette": 0.45} if VIVID else
                 {"sat": 0.72, "lift": 1.3}),   # default: grade into Rick's measured range (luminance 101-119, saturation 0.27-0.50; analyze_video.py)
    }
    # a whip pan (drawn smear + whoosh) on every jump to a new place, centred on the cut
    # PASS-THROUGH TRANSITIONS (CB 2026-12, the 4 reference shorts: the camera flies into a window, a screen or the story object,
    # dives into an eye, or a head sweeps past the lens; a plain whip only between them). The kind follows what the two pictures hold:
    #   next take opens on an object (O / P)          -> "push": in through the old picture's subject, out of the new object
    #   old take ends close on a character (M / C)    -> "pupil": into that character's eye, out of an oval
    #   otherwise                                     -> "headpass" or "whip", alternating, never the same pass-through twice in a row
    trans = []; last = None; plain = 0
    for k, t in enumerate(takes_out[1:], 1):
        st0 = t["stations"][0]
        prev = takes_out[k - 1]["stations"][-1]
        tc = _station_time(st0)
        if any(qe is not None and -0.2 <= tc - qe <= 0.8 for qe in QUOTE_ENDS):
            last = "cut"; continue                     # a hard cut right after a quote: the punchline lands, then the picture changes (no smear, no black)
        if float(os.environ.get("FILM_PACE", "1")) > 1:
            last = "cut"; continue                     # calm pace: every place change is a clean cut, nothing smeared
        if VIVID and k % 2 == 0:
            last = "cut"; continue                     # vivid: every other place change is a clean hard cut (no smear frames at all)
        if VIVID:                                      # vivid: short push / whip only - no pupil disc, no dark head sweep over the lens
            kind = "push" if st0["framing"] in ("O", "P") and last != "push" else "whip"
        elif st0["framing"] in ("O", "P") and last != "push":
            kind = "push"
        elif prev["framing"] in ("M", "C") and prev.get("subject") in cast and last != "pupil":
            kind = "pupil"
        else:
            kind = "headpass" if plain % 2 == 0 and last != "headpass" else "whip"; plain += 1
        tr = {"at": {"s": round(tc, 2)}, "kind": kind, "frames": 6 if VIVID else 14 if kind in ("push", "pupil") else 12, "dir": 1 if k % 2 else -1}
        if kind == "push":
            tr.update({"from": prev.get("subject"), "to": st0.get("subject")})
        elif kind == "pupil":
            tr["from"] = prev.get("subject")
        trans.append(tr); last = kind
        sound.append({"at": {"s": round(max(0.0, tc - 0.3), 2)}, "name": "whoosh"})
    if trans:
        film["transitions"] = trans
    sound.sort(key=lambda e: e["at"]["s"])
    return film, meta


def _station_time(st):
    a = st["at"]
    return a if isinstance(a, (int, float)) else a["s"]


# --------------------------------------------------------------------------- gates + repair
def run_check(ep):
    r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "film_plan.py"), "check",
                        os.path.join(ep, "film.json")], cwd=ROOT, capture_output=True, text=True)
    out = (r.stdout or "") + (r.stderr or "")
    result = next((l for l in out.splitlines() if l.strip().startswith("RESULT")), "")
    return out, result


def read_gates(ep):
    p = os.path.join(ep, "out", "plan", "plan_report.json")
    try:
        return {g["name"]: g for g in json.load(open(p, encoding="utf-8"))["gates"]}
    except Exception:
        return {}


def save(ep, film):
    json.dump(film, open(os.path.join(ep, "film.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def speed_repair(ep, film, tries=4):
    """Measure the baked plan and give the fast travels more frames until no single frame whips past ~40 px/f.
    A move out of a close-up into a place frame covers metres; the fix is frames, not a different camera."""
    sys.path.insert(0, os.path.join(ROOT, "tools"))
    import film_plan as fp
    for _ in range(tries):
        save(ep, film)
        F = fp.load(os.path.join(ep, "film.json"))
        cam, tks = fp.bake_camera(F)
        sp = fp.screen_speed(cam)
        touched = False
        for ti, tk in enumerate(tks):
            S = tk["_S"]
            for si, (s0, s1) in enumerate(zip(S, S[1:])):
                a, b = s0["_depart"], s1["_arrive"]
                if b <= a + 1:
                    continue
                peak = max(sp[a:b + 1])
                if peak <= 40:
                    continue
                if ti >= len(film["takes"]) or si + 1 >= len(film["takes"][ti]["stations"]):
                    continue
                st = film["takes"][ti]["stations"][si + 1]
                gap_s = max(0.4, (s1["_at"] - s0["_at"]) / float(FPS))
                cur = float(st.get("travel", 0.9))
                want = max(cur, cur * peak / 34.0)
                new = round(min(max(cur + 0.05, want), max(cur, gap_s - 0.42)), 2)
                if new > cur + 0.01:
                    st["travel"] = new
                    st["hold"] = round(max(0.30, gap_s - new - 0.02), 2)
                    touched = True
        if not touched:
            return


def align_transitions(ep, film):
    """Put each whip pan and its whoosh on the real cut frame of the baked camera (a take starts a little before
    its first station's time), then save. Transitions and sounds do not change any gate."""
    cb = os.path.join(ep, "out", "plan", "camera_baked.json")
    if not film.get("transitions") or not os.path.exists(cb):
        return
    cam = json.load(open(cb, encoding="utf-8"))["frames"]
    cuts = [c["f"] for a_, c in zip(cam, cam[1:]) if c["take"] != a_["take"]]
    fps = float(film.get("fps", FPS))
    # 2026-12: each transition goes to the cut nearest its planned time (a cut may carry no transition, e.g. after a quote)
    near = lambda t_s: min(cuts, key=lambda f: abs(f / fps - t_s)) if cuts else None
    for tr in film["transitions"]:
        t_s = tr["at"]["s"] if isinstance(tr["at"], dict) else tr["at"] / fps
        f = near(t_s)
        if f is not None:
            tr["at"] = int(f)
    whoosh = [e for e in film.get("sound", []) if e.get("name") == "whoosh"]
    for e in whoosh:
        t_s = (e["at"]["s"] if isinstance(e["at"], dict) else e["at"] / fps) + 0.3
        f = near(t_s)
        if f is not None:
            e["at"] = {"s": round(max(0.0, f / fps - 0.3), 2)}
    film["sound"].sort(key=lambda e: e["at"]["s"] if isinstance(e["at"], dict) else e["at"] / fps)
    save(ep, film)


def repair(ep, film, meta, rounds=4):
    """Read the measured gates and fix the cheap knobs until there is no FAIL. Returns the last report."""
    for _ in range(rounds):
        out, result = run_check(ep)
        gates = read_gates(ep)
        fails = [g for g in gates.values() if g["status"] == "FAIL"]
        pk = (gates.get("speed peak px/f") or {}).get("value")
        if isinstance(pk, (int, float)) and pk > 45:
            speed_repair(ep, film, tries=3)
            out, result = run_check(ep)
            gates = read_gates(ep)
            fails = [g for g in gates.values() if g["status"] == "FAIL"]
        if not fails:
            return out, result, gates
        print("repair: FAIL " + "; ".join("%s = %s" % (g["name"], g["value"]) for g in fails))
        by = {g["name"]: g for g in fails}
        stations = [s for t in film["takes"] for s in t["stations"]]

        def each(fn):
            for t in film["takes"]:
                for s in t["stations"]:
                    fn(t, s)

        if any(k in by for k in ("frames with a face, %", "shot mix W/M/C/P/O, % of time", "medium shots, % of time")):
            face = (by.get("frames with a face, %") or {}).get("value", 60)
            wshare = (by.get("shot mix W/M/C/P/O, % of time") or {}).get("value")
            if isinstance(wshare, str):
                try:
                    wshare = float(wshare.split("/")[0])
                except Exception:
                    wshare = 60
            mixv = (by.get("shot mix W/M/C/P/O, % of time") or {}).get("value")
            share = dict(zip("WMCPO", [float(x) for x in mixv.split("/")])) if isinstance(mixv, str) and mixv.count("/") == 4 else {}
            if share and (share.get("O", 0) > 15 or share.get("W", 100) < 35) and face >= 45:
                if share.get("O", 0) > 15:                     # too many inserts: keep every other one
                    os_ = [x for x in stations if x["framing"] == "O" and meta.get(id(x))]
                    for x in os_[1::2]:
                        sub, H, p, who = meta[id(x)]
                        x["pos"], x["aim"] = cam_for("W", sub, H, deep=who != "hero"); x["framing"] = "W"; x["subject"] = who
                if share.get("W", 100) < 35:                   # too few whole-body shots: medium beats become whole-body
                    for x in stations[1::2]:
                        if x["framing"] == "M" and meta.get(id(x)):
                            sub, H, p, who = meta[id(x)]
                            x["pos"], x["aim"] = cam_for("W", sub, H, deep=who != "hero"); x["framing"] = "W"
            elif face < 45 or (isinstance(wshare, float) and wshare < 35):
                for s in stations:
                    if s["framing"] in ("P", "O"):
                        m = meta.get(id(s))
                        if not m:
                            continue
                        sub, H, p, who = m
                        s["pos"], s["aim"] = cam_for("W", sub, H, deep=who != "hero")
                        s["framing"] = "W"; s["subject"] = who
            elif face > 68:
                k = 0
                for s in stations:
                    m = meta.get(id(s))
                    if not m or s["framing"] in ("P", "O"):
                        continue
                    k += 1
                    if k % 4 == 2:
                        sub, H, p, who = m
                        s["pos"], s["aim"] = cam_for("P", sub, H, feature=p["feature"])
                        s["framing"] = "P"; s["subject"] = p["feature"][3]
        head = (by.get("face frames with the head cut by the edge, %") or {}).get("value")
        if head is not None and head > 13:
            for s in stations:
                m = meta.get(id(s))
                if not m or s["framing"] == "P":
                    continue
                sub, H, p, who = m
                f = s["framing"] if s["framing"] in ("W", "M", "C") else "W"
                if f == "C":
                    f = "M"
                s["pos"], s["aim"] = cam_for(f, sub, H, deep=True)
                s["framing"] = f
        if "longest travel, s" in by:
            v = by["longest travel, s"]["value"]
            mid = film["takes"][len(film["takes"]) // 2]
            if len(mid["stations"]) > 1:
                st = mid["stations"][1]
                if v < 3.0:
                    prev_t = _station_time(mid["stations"][0]); cur_t = _station_time(st)
                    st["travel"] = round(min(3.2, max(1.0, cur_t - prev_t - 0.5)), 2)
                    st["hold"] = round(max(0.45, cur_t - prev_t - st["travel"] - 0.05), 2)
                else:
                    st["travel"] = 2.0
                    st["hold"] = round(max(0.5, _station_time(st) - _station_time(mid["stations"][0]) - 2.4), 2)
        if "speed median px/f" in by and by["speed median px/f"]["value"] < 2.0:
            for s in stations:
                s["drift"] = [0.30, 0.0, 0.0]
        still = (by.get("dead still (reads under 0.3 px/f when measured), % of frames") or {}).get("value")
        if still is not None and still > 21:
            for s in stations:
                s["drift"] = [max(0.25, (s.get("drift") or [0.25])[0]), 0.0, 0.0]
        if "at rest (< 2 px/f), % of frames" in by:
            each(lambda t, s: s.__setitem__("hold", round(max(0.9, s.get("hold", 0.7)), 2)))
        p90 = (by.get("speed p90 px/f") or {}).get("value")
        if p90 is not None and p90 < 10 and not VIVID:   # vivid: the moves are already short and fast; lengthening them only slows them
            # few moving frames: spread each existing move over more frames (~0.5 s) so 10 % of the film reads as motion
            for t in film["takes"]:
                S = t["stations"]
                for j, s in enumerate(S):
                    if j == 0:
                        continue
                    tv = float(s.get("travel", 0.9))
                    if tv > 0.7:
                        continue
                    gap = max(0.4, _station_time(s) - _station_time(S[j - 1]))
                    new = round(min(0.55, max(tv, gap * 0.42)), 2)
                    s["travel"] = new
                    s["hold"] = round(max(0.30, gap - new - 0.02), 2)
            for s in stations:                     # and the long crane/dolly moves (establishing -> cast) go a quarter faster
                if s.get("travel", 0) > 1.2:
                    s["hold"] = round(s.get("hold", 0.5) + s["travel"] * 0.25, 2)
                    s["travel"] = round(s["travel"] * 0.75, 2)
        elif p90 is not None and p90 < 15:
            for s in stations:
                if s.get("travel", 0) > 0.6:
                    s["travel"] = round(s["travel"] * 0.8, 2)
        if "word stations not at rest on their word" in by:
            for s in stations:
                s["travel"] = max(0.7, s.get("travel", 0.9))
                s["hold"] = max(0.6, s.get("hold", 0.6))
        if "speed peak px/f" in by:
            speed_repair(ep, film)
        save(ep, film)
    g = read_gates(ep)
    pk = (g.get("speed peak px/f") or {}).get("value")
    if isinstance(pk, (int, float)) and pk > 60:
        speed_repair(ep, film, tries=3)
        out, result = run_check(ep)
        return out, result, read_gates(ep)
    out, result = run_check(ep)
    return out, result, g


# --------------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description="Any script -> a complete film: sets saved, cast staged, camera levelled, gates repaired.")
    ap.add_argument("episode", help="episodes/<slug> (created if missing)")
    ap.add_argument("--script", required=True, help="script file, or the script text itself")
    ap.add_argument("--words", help="real word timings (voice/words.json); synthetic speech timing otherwise")
    ap.add_argument("--audio", help="narration audio (wav direct, other formats need ffmpeg): analyse it for word times + loudness")
    ap.add_argument("--transcribe", action="store_true", help="with --audio, use faster-whisper when installed")
    ap.add_argument("--reuse-cast", action="store_true", help="use the existing character library instead of drawing new cast from the script")
    ap.add_argument("--title", default=None)
    ap.add_argument("--lang", default="bn")
    ap.add_argument("--cast-size", type=int, default=3, help="2 to 5 characters (each place shows only the ones whose lines are there); 2 stops a filler character the script never names")
    ap.add_argument("--force", action="store_true", help="overwrite an existing film.json")
    ap.add_argument("--classic", action="store_true", help="skip the environment-first production modules (continuity, environment director, cinematographer)")
    a = ap.parse_args()

    ep = os.path.abspath(a.episode)
    os.makedirs(ep, exist_ok=True)
    if os.path.exists(os.path.join(ep, "film.json")) and not a.force:
        sys.exit("film.json already exists - pass --force to overwrite")

    text = a.script
    if os.path.exists(text):
        text = open(text, encoding="utf-8").read()
    timed = []
    if a.audio:
        import audio_probe
        sents, timed = audio_probe.parse_timestamped_script(text)
        if not sents:
            sents = split_sentences(text)
    else:
        sents = split_sentences(text)
    if not sents:
        sys.exit("no sentences found in the script")

    os.makedirs(os.path.join(ep, "voice"), exist_ok=True)
    audio_report = None
    if a.audio:
        words, audio_report = audio_probe.analyse(a.audio, sents, a.transcribe, timed=timed)
        if a.words and os.path.exists(a.words):
            # Real word times (TTS timestamps, a forced alignment) beat times guessed from speech pockets.
            # The audio pass still supplies each word's loudness, matched by order.
            real = json.load(open(a.words, encoding="utf-8"))
            if real:
                if len(real) == len(words):
                    for rw, pw in zip(real, words):
                        if "gain" in pw and "gain" not in rw:
                            rw["gain"] = pw["gain"]
                words = real
                audio_report["word_times"] = "supplied (--words)"
        import shutil
        ext = os.path.splitext(a.audio)[1].lower()
        if ext not in (".wav", ".mp3"):
            ext = ".mp3"                       # render.mjs muxes voice.wav or voice.mp3 only
        dest = os.path.join(ep, "voice", "voice" + ext)
        if os.path.abspath(a.audio) != dest:
            shutil.copyfile(a.audio, dest)
        for other in (".wav", ".mp3"):
            if other != ext:
                stale = os.path.join(ep, "voice", "voice" + other)
                if os.path.exists(stale):
                    os.remove(stale)
        os.makedirs(os.path.join(ep, "out"), exist_ok=True)
        json.dump(audio_report, open(os.path.join(ep, "out", "audio.json"), "w", encoding="utf-8"),
                  ensure_ascii=False, indent=1)
    else:
        wpath = a.words or os.path.join(ep, "voice", "words.json")
        if wpath and os.path.exists(wpath):
            words = json.load(open(wpath, encoding="utf-8"))
            if not words:
                words = synth_words(sents)
        else:
            words = synth_words(sents)
    json.dump(words, open(os.path.join(ep, "voice", "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    rows = analyse(sents)
    for i, r in enumerate(rows):
        if i < len(timed):
            spk, place, mood, act = parse_label(timed[i]["speaker"], r)
            r["speaker"] = spk
            r["stamp"] = timed[i]["t"]
            if place:
                kind = place.lower() if place.lower() in SET_KINDS else None
                row = find_first(place, PLACE_WORDS)
                if kind or row:
                    r["place"] = kind or row[1]
                    r["palette"] = (row[2] if row else None) or r.get("palette")
                else:
                    print("WARNING: unknown place @%s (known: %s)" % (place, ", ".join(SET_KINDS)))
            if r.get("_obj"):
                o = r.pop("_obj")
                r["object"] = None if o == "none" else (o, r["object"][1] if r.get("object") else max(0, len(words_of(r["text"])) - 4))
            if mood:
                emo = emotion_of(r["text"], mood)
                r["emotion"] = emo
                r["face"] = None if emo[0] == "neutral" else (emo[0], emo[1])
            if act:
                r["action"] = action_of(r["text"], act)
                r["_explicit_action"] = True
                if r["action"] is None:
                    print("WARNING: unknown action !%s (known: %s)" % (act, ", ".join(a[0] for a in ACTIONS)))
    cast = build_cast(rows, size=max(2, min(5, a.cast_size)))
    title = a.title or (sents[0][:58] + ("..." if len(sents[0]) > 58 else ""))
    if os.environ.get("FILM_CAST_MAP"):
        write_mapped_sheet(ep, cast, json.load(open(os.environ["FILM_CAST_MAP"])))
    elif not a.reuse_cast:
        import gen_cast
        gen_cast.write_cast_sheet(ep, cast, rows, title)
    all_places = build_story_places(rows, cast)
    if all_places is None:
        all_places, primary = build_places(rows, os.path.basename(ep), cast)
    places = assign_places(rows, all_places)          # one place per sentence
    dress_places(rows, places, all_places, cast)
    prod = {}
    if not a.classic:                                  # ENVIRONMENT-FIRST (2026-12): design every location before the camera is planned
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "production"))
        import continuity as CM, environment_director as ED, cinematographer as CG
        prod["continuity"] = CM.unify(rows, places, all_places, dict(STAGE_Y=STAGE_Y, FLOOR_OBJ=FLOOR_OBJ, OBJ_MID=OBJ_MID))
        prod["bible"] = ED.direct(rows, places, all_places, cast, " ".join(sents))
    film, meta = build_film(rows, places, cast, words, title, all_places, audio_report)
    if not a.classic:
        for r_, p_ in zip(rows, places):              # the cinematographer keeps low angles off places with a crowd standing behind the cast
            if r_.get("crowd") and p_ is not None:
                p_["_crowd"] = True
        prod["camera"] = CG.direct(film, all_places, film.get("fps", 30)) + CG.keep_alive(film, film.get("fps", 30))
    if not a.reuse_cast:
        film["puppet_pkg"] = ["cast", "../../templates/vector2d_characters/code"]

    sets = write_sets(ep, all_places)
    save(ep, film)
    out, result, gates = repair(ep, film, meta)
    film = json.load(open(os.path.join(ep, "film.json"), encoding="utf-8"))
    align_transitions(ep, film)
    if any(r.get("crowd") for r in rows):          # 2026-12: crowds (guards, peasants, courtiers...) from &role tags
        import crowd
        n = crowd.add_crowds(ep, film, rows, places, json.load(open(os.path.join(ep, "voice", "words.json"), encoding="utf-8")), sents)
        save(ep, film)
        out, result = run_check(ep)
        print("crowd: %d extras added; %s" % (n, result))

    if prod:                                           # production documents: environment bible, continuity, camera log
        import continuity as CM, environment_director as ED
        ED.write_bible(ep, prod["bible"], film)
        md, _iss = CM.report(film, all_places, prod["continuity"], prod["bible"])
        open(os.path.join(ep, "production", "continuity_report.md"), "w").write(md)
        open(os.path.join(ep, "production", "camera_log.md"), "w").write("# Cinematographer log\n\n" + "\n".join("- " + x for x in prod["camera"]) + "\n")
        print("production: %d locations designed, %d continuity fixes, %d camera decisions" % (
            len(prod["bible"]["places"]), sum(1 for e in prod["continuity"] if not e.get("canonical")), len(prod["camera"])))

    # ---- SCRIPT.md
    final_words = json.load(open(os.path.join(ep, "voice", "words.json"), encoding="utf-8"))
    with open(os.path.join(ep, "SCRIPT.md"), "w", encoding="utf-8") as f:
        f.write("# %s\n\nGenerated by `tools/autofilm.py` from the supplied script - edit this file freely.\n\n" % film["title"])
        f.write("| # | time | line |\n|---|---|---|\n")
        wi = 0
        for i, s in enumerate(sents, 1):
            k = len(words_of(s))
            t0 = final_words[min(wi, len(final_words) - 1)]["s"]; wi += k
            f.write("| %d | %.1f s | %s |\n" % (i, t0, s))
        f.write("\n**Cast:** %s\n\n" % ", ".join("`%s` = %s (%.2f m)" % (k, v["puppet"], v["height"]) for k, v in film["cast"].items()))
        f.write("**Places:** %s\n" % ", ".join("`%s` = %s / %s light" % (k, v["set"], v["light"]) for k, v in film["places"].items()))

    # ---- SETS.md (what was generated, and how to change it)
    with open(os.path.join(ep, "SETS.md"), "w", encoding="utf-8") as f:
        f.write("# Sets for %s\n\n" % film["title"])
        f.write("`tools/autofilm.py` generated these from the script and saved them as ordinary set modules.\n")
        f.write("Edit the `layout` dict in any file - kind, palette, furniture, size - then re-run the pipeline.\n\n")
        f.write("| place | file | kind | light | furniture |\n|---|---|---|---|---|\n")
        for p in all_places:
            f.write("| `%s` | `sets/set_%s.js` | %s | %s | %s |\n" % (
                p["name"], p["name"], p["kind"], p["light"],
                ", ".join(x["kind"] for x in p["layout"]["furniture"])))

    # ---- CAMERA_NOTE.md (measured state, accepted warnings)
    warns = [g for g in gates.values() if g["status"] == "WARN"]
    with open(os.path.join(ep, "CAMERA_NOTE.md"), "w", encoding="utf-8") as f:
        f.write("# Camera / gate note - %s\n\n" % film["title"])
        f.write("Gate state: **%s**. " % (result.replace("RESULT ", "") or "see out/plan/plan_report.md"))
        f.write("%d gates, %d accepted WARN.\n\n" % (len(gates), len(warns)))
        if warns:
            f.write("## Accepted warnings\n\n| gate | value | target | why accepted |\n|---|---|---|---|\n")
            for g in warns:
                f.write("| %s | %s | %s | %s |\n" % (g["name"], g["value"], g["target"],
                        "within the skill's WARN band; the plan pass is kept and the episode stays editable"))
        if audio_report:
            f.write("\n## Audio analysis\n\n")
            f.write("- duration: %.2f s; word times: %s; %d speech pockets.\n" %
                    (audio_report.get("duration", 0),
                     "transcribed" if audio_report.get("transcribed") else
                     ("waveform RMS" if audio_report.get("waveform_decoded") else "script timecodes + file length"),
                     len(audio_report.get("speech_segments", []))))
            f.write("- loud words drive the kicks, glints and light changes; the rest stay level.\n")
        f.write("\n## Camera idea\n\n%s\n\n" % film["camera_idea"]["why"])
        f.write("Signature move: %s\n" % film["camera_idea"]["signature"])
        f.write("\n## Re-bake after any edit\n\n```bash\npython tools/film_plan.py check episodes/%s/film.json\n```\n" % os.path.basename(ep))
        f.write("Renders read the **baked** plan in `out/plan/`, never `film.json` directly.\n")

    print(out[-2200:])
    if any(c.get("model3d") for c in film.get("cast", {}).values()):
        os.makedirs(os.path.join(ep, "sets"), exist_ok=True)
        shutil.copyfile(os.path.join(ROOT, "templates", "threejs_film", "sets", "insects3d.js"), os.path.join(ep, "sets", "insects3d.js"))
    print("saved: film.json, voice/words.json, %d sets, SCRIPT.md, SETS.md, CAMERA_NOTE.md -> %s" % (len(sets), ep))
    print(result)
    if "0 FAIL" not in result:
        print("\nNOTE: still >0 FAIL - the plan and every set are saved; open film.json and adjust, or run with a longer script.")
        sys.exit(1)


if __name__ == "__main__":
    main()
