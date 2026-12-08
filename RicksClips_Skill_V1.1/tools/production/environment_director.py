"""ENVIRONMENT DIRECTOR - every location is designed before anything is animated.

Called by tools/autofilm.py right after dress_places() and before build_film(), so the camera is planned inside a finished world:

    import environment_director as ED
    bible = ED.direct(rows, row_places, all_places, cast, script_text)

For every place it decides, and writes into the place / its layout:
    era          the story's year (from the script's words) -> layout.era; objects invented later are swapped for period ones
    time/weather time of day from the place's light, weather and season from the script and the kind of place
    zones        a foreground, a middle-ground and a background pack of period-correct props per kind of place, placed off the
                 stage and off the lens axis (FG y < 0.6, MG 0.6-2.6, BG > 2.6 m, Blender metres, Y away from the camera)
    lighting     a design per location and time: key (the preset's sun), fill, rim, fog near/far/colour -> places[name].light_over
    ambient      environmental animation: flames flicker, dust in window light, smoke, mist, leaves, birds, clouds, swaying cloth
                 -> layout.ambient (place_kit.js plays it)
and returns the environment bible, which voice_to_episode.py writes to production/environment_bible.md.
Nothing already in a set is removed except objects from after the story's era (they are replaced, and the swap is logged).
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from scene_qc import INVENTED, era_of   # noqa: E402

SUPPORT_KINDS = ("side_table", "table", "crate", "wall_shelf", "bench", "barrel")
OUTDOOR = ("street", "field", "station", "market", "hospital", "graveyard", "village", "airfield", "battlefield", "camp", "snowfield", "deck", "harbour", "anchorage", "gravelpit", "sussex", "nhm", "yard", "meadow", "underwater", "kebab", "runway", "beach", "jurassic", "iceland", "antarctica", "entrance", "flowers", "uvflower", "bloomfield", "breakfast", "fruit", "picnic")

# period swaps: object kind -> (replacement kind, extra spec) when the story is older than the object
PERIOD_SWAP = {"pendant_lamp": ("chandelier", {"z": 3.3}), "lamp": ("lantern_post", {}), "telephone": ("letter", {}),
               "radio": ("book_stack", {}), "switchboard": ("wall_shelf", {"z": 1.5}), "popcorn": ("bread", {}), "chocolate": ("bread", {}),
               "toilet": ("chamber_pot", {}), "machine": ("cupboard", {}), "searchlight": ("torch_post", {})}

# zone packs per kind: (zone, maker, [x, y] in fractions of the half-width / metres in y, spec)
# x is given as a fraction f of W/2 (sign = side), so the same pack fits a 7 m cell and a 14 m throne room.
PACKS = {
    "palace": [("FG", "plant", (-0.78, 0.15), {}), ("FG", "side_table", (0.80, 0.25), {"z": .86}), ("FG", "candle", "on", {"z": .86}),
               ("MG", "chair", (-0.45, 2.9), {}), ("MG", "chair", (0.45, 2.9), {}), ("MG", "table", (-0.62, 1.7), {}),
               ("MG", "bread", "on", {"z": .78, "dx": -.3}), ("MG", "bottle", "on", {"z": .78, "dx": .35}),
               ("BG", "clock", (0.62, None), {"z": 1.9}), ("BG", "wall_shelf", (-0.62, None), {"z": 1.6}), ("BG", "book_stack", "on", {"z": 1.62, "dx": .3})],
    "prison": [("FG", "bucket", (-0.80, 0.25), {}), ("FG", "straw", (0.75, 0.30), {}), ("MG", "crate", (0.80, 1.9), {}),
               ("MG", "candle", "on", {"z": .55, "dx": .15}), ("MG", "bread", "on", {"z": .55, "dx": -.15}), ("MG", "chains", (0.97, 1.4), {}), ("BG", "torch_post", (0.78, None), {}),
               ("BG", "wall_shelf", (0.30, None), {"z": 1.7})],
    "ward": [("FG", "side_table", (-0.78, 0.25), {"z": .86}), ("FG", "basin", "on", {"z": .86}), ("FG", "screen", (0.82, 0.30), {}),
             ("MG", "side_table", (-0.40, 2.2), {"z": .86}), ("MG", "candle", "on", {"z": .86}), ("MG", "bucket", (0.30, 2.0), {}), ("MG", "chair", (-0.15, 2.0), {}),
             ("BG", "wall_shelf", (0.10, None), {"z": 1.6}), ("BG", "bottle", "on", {"z": 1.62, "dx": .3}), ("BG", "clock", (-0.30, None), {"z": 2.2})],
    "graveyard": [("FG", "bare_tree", (-0.62, 0.0), {}), ("FG", "spade", (0.40, 0.30), {}), ("FG", "torch_post", (-0.30, 0.25), {}),
                  ("MG", "bucket", (0.30, 1.8), {}), ("MG", "sack", (-0.40, 1.9), {}), ("MG", "bench", (0.55, 2.0), {}),
                  ("BG", "broken_cart", (-0.55, 8.6), {}), ("BG", "fence", (0.35, 9.8), {}), ("BG", "bare_tree", (0.80, 8.0), {}), ("BG", "crate", (-0.20, 9.5), {})],
    "village": [("FG", "fence", (-0.42, 0.10), {}), ("FG", "sack", (0.30, 0.30), {}), ("FG", "spade", (0.40, 0.10), {}),
                ("MG", "barrel", (-0.30, 2.2), {}), ("MG", "bench", (-0.48, 2.6), {}), ("MG", "bucket", (-0.22, 3.0), {}), ("MG", "crate", (0.46, 2.0), {}),
                ("BG", "broken_cart", (0.55, 8.2), {}), ("BG", "torch_post", (-0.15, 7.0), {}), ("BG", "sacks", (0.25, 7.4), {})],
    "street": [("FG", "barrel", (-0.40, 0.10), {}), ("FG", "crate", (0.42, 0.15), {}), ("MG", "stall", (-0.55, 2.4), {}), ("MG", "sacks", (-0.55, 3.2), {}),
               ("MG", "broken_cart", (0.62, 2.8), {}), ("BG", "barrel", (0.10, 9.3), {}), ("BG", "sign", (-0.36, 9.0), {"text": "TAVERN", "z": 2.6, "w": 2.0, "h": .5}),
               ("BG", "bench", (0.30, 8.6), {})],
}
PACKS.update({   # 1910 Dreadnought sets: ship's gear on deck and jetty, period furniture indoors (no plants on a battleship)
    "deck": [("FG", "bucket", (-0.62, 0.10), {}), ("FG", "crate", (0.55, 0.25), {}), ("MG", "barrel", (0.60, 2.6), {}), ("MG", "bucket", (-0.50, 2.9), {})],
    "harbour": [("FG", "barrel", (-0.22, 0.05), {}), ("FG", "sack", (0.20, 0.25), {}), ("MG", "crate", (-0.55, 1.8), {}), ("MG", "sack", (0.62, 2.2), {}), ("BG", "crate", (-0.20, 4.6), {}), ("BG", "barrel", (0.18, 10.5), {})],
    "cabin": [("FG", "side_table", (-0.80, 0.25), {"z": .86}), ("FG", "book_stack", "on", {"z": .86}), ("MG", "chair", (-0.45, 2.0), {}),
              ("BG", "clock", (0.62, None), {"z": 1.9}), ("BG", "wall_shelf", (-0.62, None), {"z": 1.6}), ("BG", "bottle", "on", {"z": 1.62, "dx": .3})],
    "costumier": [("FG", "chair", (0.70, 0.30), {}), ("FG", "side_table", (-0.78, 0.25), {"z": .86}), ("FG", "candle", "on", {"z": .86}),
                  ("MG", "chair", (-0.55, 2.0), {}), ("BG", "clock", (0.10, None), {"z": 2.3})],
    "wireless": [("FG", "bucket", (0.75, 0.25), {}), ("FG", "crate", (-0.80, 0.20), {}), ("MG", "chair", (-0.30, 2.2), {}), ("BG", "clock", (0.30, None), {"z": 2.2})],
    "telegraph": [("FG", "side_table", (-0.80, 0.25), {"z": .86}), ("FG", "book_stack", "on", {"z": .86}), ("MG", "chair", (-0.55, 2.0), {})],
    "carriage": [("FG", "book_stack", (0.45, 0.30), {})],
    "anchorage": [],
    "picnic": [],
    "fruit": [],
    "breakfast": [],
    "bloomfield": [],
    "uvflower": [],
    "flowers": [],
    "entrance": [],
    "hive": [],
    "antarctica": [],
    "iceland": [],
    "jurassic": [],
    "beach": [],
    "runway": [],
    "stage": [],
    "clinic": [],
    "kebab": [],
    "bedroom": [],
    "underwater": [],
    "meadow": [],
    "yard": [],
    "solicitor": [],
    "nhm": [],
    "sussex": [],
    "lab1953": [],
    "gallery": [],
    "geosoc": [],
    "workroom": [],
    "gravelpit": [],
    "engine": [("FG", "bucket", (0.60, 0.25), {}), ("FG", "crate", (-0.62, 0.20), {}), ("MG", "barrel", (0.62, 2.4), {})],
    "press": [("FG", "crate", (-0.75, 0.20), {}), ("FG", "sacks", (0.78, 0.25), {}), ("MG", "bench", (0.62, 2.0), {}),
              ("BG", "clock", (-0.62, None), {"z": 2.3}), ("BG", "wall_shelf", (0.62, None), {"z": 1.7}), ("BG", "book_stack", "on", {"z": 1.72})],
})
FG_GENERIC = [("FG", "plant", (-0.80, 0.10), {}), ("FG", "crate", (0.80, 0.15), {}), ("MG", "chair", (0.55, 2.0), {}), ("BG", "wall_shelf", (0.40, None), {"z": 1.6})]

# lighting design: (kind, light) -> light_over. Each location owns its temperature, key direction, fill, rim and air.
# dir is a three.js vector (Y up, -Z = away from the camera). fog = [near, far, colour].
TIME_OF = {"morning": "morning", "day": "midday", "golden": "late afternoon", "evening": "dusk", "night": "night", "interior": "daytime, indoors",
           "lab": "night, lamplit", "dawn": "dawn"}
DESIGN = {
    "palace":    dict(src="tall windows on the back wall + candle chandeliers", fill=("#c8d4ff", .35), rim=("#ffd890", .9), fog=(10, 48, None)),
    "prison":    dict(src="cold moonlight through the cell window + one wall torch", fill=("#3a4a7a", .25), rim=("#ff9a3a", .7), fog=(4, 22, "#15192a")),
    "ward":      dict(src="daylight through four tall windows behind the beds", fill=("#ffe6c4", .4), rim=("#fff3dc", 1.0), fog=(8, 40, None)),
    "graveyard": dict(src="low sun behind the chapel", fill=("#8a90c0", .3), rim=("#ff9050", 1.1), fog=(9, 60, "#6e6274")),
    "street":    dict(src="oil lanterns + moon", fill=("#4a5a8a", .3), rim=("#ffb060", .8), fog=(8, 45, "#1c2236")),
    "village":   dict(src="low golden sun across the fields", fill=("#a8b0e0", .3), rim=("#ffc070", 1.0), fog=(18, 95, "#f0c08a")),
    "deck":      dict(src="overcast winter sky over the Channel, a low sun breaking through", fill=("#b8c8dc", .45), rim=("#fff2d8", 1.1), fog=(60, 520, "#a8b6c4")),
    "telegraph": dict(src="tall street windows on the right + green-shaded pendant lamps", fill=("#d8e0e8", .4), rim=("#ffd8a0", .9), fog=(10, 40, None)),
    "carriage":  dict(src="moving daylight through the compartment windows, flickering past trees", fill=("#dfe6ee", .45), rim=("#fff0d0", 1.0), fog=(8, 60, "#b8b0a0")),
    "station":   dict(src="daylight through the glazed train-shed roof, locomotive steam haze", fill=("#c0c8d4", .38), rim=("#fff0d0", .85), fog=(25, 160, "#8a949e")),
    "workroom": dict(src="tall north window and gas pendants over the bench", fill=("#d8dce4", .4), rim=("#ffd8a0", .85), fog=(10, 40, None)),
    "gravelpit": dict(src="soft Sussex daylight under high cloud", fill=("#c8d0dc", .45), rim=("#fff0d0", .8), fog=(30, 220, "#c8ccd0")),
    "geosoc": dict(src="gas chandeliers over tiered benches, a lantern-slide beam", fill=("#c8c0d8", .35), rim=("#ffd8a0", .9), fog=(10, 40, None)),
    "gallery": dict(src="high arched windows, cool daylight on terracotta", fill=("#d8dce4", .45), rim=("#fff0d0", .8), fog=(14, 60, None)),
    "lab1953": dict(src="fluorescent tubes and a north window, a bunsen flame", fill=("#d8e4e8", .45), rim=("#e8f0ff", .7), fog=(10, 36, None)),
    "sussex": dict(src="bright summer sun over patchwork fields", fill=("#c8d8f0", .5), rim=("#fff4d8", .85), fog=(40, 260, "#cddcf0")),
    "nhm": dict(src="sunlit terracotta facade, blue sky", fill=("#c8d8f0", .5), rim=("#fff0d0", .85), fog=(40, 260, "#cddcf0")),
    "solicitor": dict(src="sun through a sash window on green walls and mahogany", fill=("#d8d0c0", .45), rim=("#ffe8c0", .85), fog=(10, 36, None)),
    "yard": dict(src="warm suburban afternoon sun", fill=("#d0e0f0", .5), rim=("#fff0d0", .85), fog=(40, 220, "#d8e8f4")),
    "meadow": dict(src="bright spring sun over flowers", fill=("#d0e4f8", .55), rim=("#fff4d8", .9), fog=(40, 240, "#d8ecf8")),
    "underwater": dict(src="green-blue light through the puddle surface", fill=("#6ac0d8", .7), rim=("#c8f0ff", .6), fog=(4, 30, "#2f8fb0")),
    "bedroom": dict(src="moonlight through the window, a night-light", fill=("#4a5a9a", .55), rim=("#a8c0ff", .7), fog=(8, 40, "#1a2040")),
    "kebab": dict(src="neon and a glowing shop window at midnight", fill=("#5a4a8a", .55), rim=("#ffb050", .9), fog=(25, 160, "#24203a")),
    "clinic": dict(src="cool clinic tubes", fill=("#d8f0f0", .6), rim=("#ffffff", .7), fog=(10, 60, "#cfe8ec")),
    "stage": dict(src="theatre spotlights on a gala stage", fill=("#6a3a8a", .5), rim=("#ffe0a0", .95), fog=(10, 60, "#2a1840")),
    "runway": dict(src="open sky over an airfield", fill=("#cfe0f8", .55), rim=("#fff4e0", .85), fog=(60, 400, "#d8e8f8")),
    "hive": dict(src="warm amber glow off honey cells in the dark", fill=("#ffb060", .5), rim=("#ffd890", .8), fog=(10, 60, "#3a1c04")),
    "entrance": dict(src="bright morning sun on the landing board", fill=("#e0f0ff", .5), rim=("#fff0c0", .9), fog=(40, 300, "#d8ecd0")),
    "flowers": dict(src="soft summer sun through petals", fill=("#f0ffe0", .5), rim=("#fffad0", .85), fog=(40, 260, "#e0f0d8")),
    "uvflower": dict(src="violet ultraviolet glow, the world as a bee sees it", fill=("#a070ff", .6), rim=("#e0b0ff", .9), fog=(20, 120, "#2a1050")),
    "bloomfield": dict(src="high open sky over a meadow in bloom", fill=("#d8e8ff", .55), rim=("#fff4d8", .8), fog=(60, 400, "#d8e8f4")),
    "breakfast": dict(src="kitchen window light on a breakfast table", fill=("#fff0dc", .55), rim=("#ffe0b0", .8), fog=(30, 200, "#f4e6cc")),
    "fruit": dict(src="bright market daylight over fruit", fill=("#f8fff0", .5), rim=("#fff8e0", .85), fog=(40, 260, "#e8f4f8")),
    "picnic": dict(src="dappled park sun on a picnic blanket", fill=("#e8f8e0", .5), rim=("#fffae0", .9), fog=(40, 260, "#d8ecf8")),
    "beach": dict(src="hot beach sun", fill=("#d8ecff", .55), rim=("#fff4d0", .9), fog=(60, 400, "#d0e8f8")),
    "jurassic": dict(src="humid prehistoric sun through haze", fill=("#e8d0a0", .5), rim=("#ffd890", .9), fog=(30, 220, "#e0c890")),
    "iceland": dict(src="cold clear northern light", fill=("#d0e0f8", .6), rim=("#ffffff", .8), fog=(50, 300, "#dce8f4")),
    "antarctica": dict(src="white polar glare", fill=("#e0ecff", .7), rim=("#ffffff", .8), fog=(60, 400, "#e8f0fa")),
    "anchorage": dict(src="low golden sun over Portland, warm haze on the water", fill=("#b8b8d0", .4), rim=("#ffd8a0", 1.1), fog=(120, 1200, "#c8bcc8")),
    "engine":    dict(src="caged bulkhead lamps, hot orange spill, steam haze", fill=("#ffb870", .3), rim=("#ffd090", .9), fog=(6, 26, "#2a2018")),
    "harbour":   dict(src="silver light on the bay, sea haze toward Portland", fill=("#b0c4d8", .45), rim=("#ffe8c0", 1.0), fog=(70, 620, "#b4c0cc")),
    "cabin":     dict(src="cold porthole light + a warm brass desk lamp", fill=("#c8d8ea", .35), rim=("#ffd08a", .8), fog=(8, 30, None)),
    "costumier": dict(src="warm gas brackets, hard shadows, mirror glints", fill=("#ffd0a0", .3), rim=("#ffb870", .9), fog=(8, 28, "#3a2418")),
    "wireless":  dict(src="bare bulbs + the blue glow of the spark gap", fill=("#7fa8ff", .35), rim=("#9fd0ff", 1.0), fog=(5, 22, "#141a24")),
    "press":     dict(src="green-shaded work lamps, hard industrial shadows", fill=("#ffcf8a", .3), rim=("#ffb060", .9), fog=(7, 26, "#20180f")),
}
TIME_TINT = {"day": 1.0, "morning": .95, "interior": .9, "golden": .85, "evening": .75, "night": .55, "lab": .6}
KEY_DIR = {"hive": [3, 5, 4], "entrance": [-5, -6, 8], "flowers": [-4, -6, 9], "uvflower": [2, 4, 6], "bloomfield": [-6, -4, 9], "breakfast": [6, 6, 5], "fruit": [-4, -5, 8], "picnic": [-6, -3, 8], "antarctica": [-4,-6,9], "iceland": [-4,-6,9], "jurassic": [-4,-6,9], "beach": [-4,-6,9], "runway": [-4,-6,9], "meadow": [-4,-6,9], "yard": [-4,-6,9], "solicitor": [6,6,-2], "nhm": [-5,8,6], "sussex": [-6,9,5], "lab1953": [6,6,-3], "gallery": [-6,8,-2], "geosoc": [6,7,-2], "workroom": [6, 7, -2], "gravelpit": [-6, 9, 5], "anchorage": [-6, -9, 5], "telegraph": [6, 7, -2], "carriage": [6, 6, 0], "engine": [1, 8, -2], "deck": [-6, 9, 4], "harbour": [-8, 6, 2], "cabin": [3, 6, -5], "costumier": [-4, 7, -3], "wireless": [1, 8, -2], "press": [-2, 8, -4], "palace": [-6, 7, 3], "prison": [-2, 8, -6], "ward": [3, 7, -6], "graveyard": [8, 3, -8], "street": [-3, 9, -4], "village": [-9, 3.5, 1]}

AMBIENT = {
    "deck": [dict(type="smoke", at=[0, 23, 24], rise=9, r=1.1, n=10, color="#4a4a4e"), dict(type="smoke", at=[0, -11, 24], rise=9, r=1.1, n=10, color="#4a4a4e"),
             dict(type="sway", match="flag|ensign|signal_flag", amount=.12), dict(type="birds", at=[0, 40, 14], n=6, color="#e8e8ea"),
             dict(type="clouds", at=[0, 160, 40], n=6, color="#c8ced6"), dict(type="mist", at=[0, 60], size=[200, 40], n=5, color="#c9d2dc", opacity=.08)],
    "harbour": [dict(type="smoke", at=[-24, 150, 26], rise=14, r=2.2, n=10, color="#55555a"), dict(type="smoke", at=[-12, 150, 26], rise=14, r=2.2, n=10, color="#55555a"),
                dict(type="smoke", at=[5.6, 4.8, 1.4], rise=2.2, r=.18, n=7, color="#6a6a6e"), dict(type="birds", at=[0, 30, 9], n=7, color="#f0f0f2"),
                dict(type="clouds", at=[0, 200, 45], n=7, color="#c8ced6"), dict(type="mist", at=[0, 90], size=[300, 60], n=6, color="#d0d8e0", opacity=.09),
                dict(type="sway", match="flag|ensign", amount=.1)],
    "cabin": [dict(type="flicker", amount=.08), dict(type="shaft", at=[2.5, 3.2, 1.8], to=[1.6, 1.2, 0], r0=.25, r1=.8, color="#cfe0f0", opacity=.06),
              dict(type="shaft", at=[-2.5, 3.2, 1.8], to=[-1.6, 1.2, 0], r0=.25, r1=.8, color="#cfe0f0", opacity=.06), dict(type="dust", at=[0, 2.0, 1.5], size=[4, 2, 2], n=60)],
    "telegraph": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "carriage": [dict(type="dust", at=[0, 1.5, 1.4], size=[2.4, 3, 1.6], n=60, color="#fff0d0")],
    "workroom": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "gravelpit": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "geosoc": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "gallery": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "lab1953": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "sussex": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "nhm": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "solicitor": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "yard": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "meadow": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "underwater": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "bedroom": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "kebab": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "clinic": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "stage": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "runway": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "beach": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "jurassic": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "iceland": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "antarctica": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "hive": [dict(type="dust", at=[0, 2.5, 1.8], size=[6, 3, 2.4], n=90, color="#fff0d0")],
    "entrance": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "flowers": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "uvflower": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "bloomfield": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "breakfast": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "fruit": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "picnic": [dict(type="birds", at=[0, 30, 9], n=5, color="#2a2a2e")],
    "anchorage": [dict(type="birds", at=[0, 30, 9], n=6, color="#f0f0f2"), dict(type="mist", at=[0, 120], size=[300, 60], n=6, color="#d8c8c8", opacity=.08)],
    "engine": [dict(type="flicker", amount=.12), dict(type="dust", at=[0, 2.5, 1.6], size=[4, 3, 2], n=80, color="#ffcf90")],
    "costumier": [dict(type="flicker", amount=.22), dict(type="dust", at=[0, 2.0, 1.6], size=[5, 2.5, 2.2], n=110, color="#ffdca8"),
                  dict(type="sway", match="robe_cloth|curtain", amount=.02)],
    "wireless": [dict(type="flicker", amount=.12), dict(type="steam", at=[3.6, 3.0, 2.9], rise=.6, r=.08, n=5), dict(type="dust", at=[0, 2.0, 1.6], size=[4, 2, 2], n=60, color="#cfe0ff")],
    "press": [dict(type="flicker", amount=.1), dict(type="dust", at=[0, 2.0, 1.8], size=[6, 3, 2.4], n=140, color="#fff0d0"),
              dict(type="shaft", at=[-3.6, 3.3, 2.6], to=[-2.4, 1.0, 0], r0=.5, r1=1.3, color="#e8edf0", opacity=.06), dict(type="sway", match="drive_belt", amount=.01)],
    "palace": [dict(type="flicker"), dict(type="sway", match="banner_cloth|banner_emblem|banner_lily", amount=.025),
               dict(type="shaft", at=["$W*-.33", "$D/2-.3", 3.4], to=["$W*-.25", 1.2, 0], r0=.5, r1=1.4, opacity=.06),
               dict(type="shaft", at=["$W*.33", "$D/2-.3", 3.4], to=["$W*.25", 1.2, 0], r0=.5, r1=1.4, opacity=.06),
               dict(type="dust", at=[0, 1.6, 1.8], size=[6, 2.5, 2.6], n=110)],
    "prison": [dict(type="flicker", amount=.25), dict(type="shaft", at=[-.8, "$D/2-.3", 2.0], to=[.2, .9, 0], r0=.25, r1=.9, color="#bcd0ff", opacity=.08),
               dict(type="dust", at=[-.3, 1.6, 1.0], size=[1.6, 1.4, 1.8], n=60, color="#d8e2ff"), dict(type="water", at=["$W*.80*-1", .25, .3], r=.16)],
    "ward": [dict(type="flicker"), dict(type="shaft", at=[-1.6, "$D/2-.2", 2.8], to=[-.8, 1.0, 0], r0=.45, r1=1.2, opacity=.07),
             dict(type="shaft", at=[1.6, "$D/2-.2", 2.8], to=[.9, 1.0, 0], r0=.45, r1=1.2, opacity=.07),
             dict(type="dust", at=[0, 2.0, 1.4], size=[4, 2.5, 2.2], n=90), dict(type="sway", match="screen_cloth|screen_panel|curtain", amount=.015)],
    "graveyard": [dict(type="mist", at=[0, 4.5], size=[24, 9], n=6), dict(type="leaves", at=[0, 2.5, 4.5], size=[10, 5, 4.5], n=16),
                  dict(type="birds", at=[0, 26, 9], n=5, color="#1e1a22"), dict(type="clouds", at=[0, 70, 26], n=6, color="#6a5a6e"),
                  dict(type="sway", match="bare_tree|tree_leaf", amount=.02), dict(type="flicker")],
    "street": [dict(type="flicker"), dict(type="smoke", at=[-5.5, 11.5, 6.4], rise=4, r=.3), dict(type="mist", at=[0, 3.5], size=[20, 6], n=4, color="#3a4466", opacity=.18),
               dict(type="clouds", at=[0, 70, 26], n=5, color="#2e3450")],
    "village": [dict(type="smoke", at=[-6.2, 6.6, 4.6], rise=4.5, r=.28), dict(type="smoke", at=[6.8, 7.0, 4.6], rise=4, r=.25),
                dict(type="birds", at=[0, 30, 11], n=6), dict(type="sway", match="tree_leaf|haystack", amount=.02),
                dict(type="water", at=[3.2, 4.1, .35], r=.25), dict(type="leaves", at=[0, 3, 4], size=[12, 5, 4], n=10)],
}
AMBIENT_GENERIC_IN = [dict(type="flicker"), dict(type="dust", at=[0, 1.8, 1.6], size=[4, 2, 2.2], n=70)]
AMBIENT_GENERIC_OUT = [dict(type="birds", at=[0, 28, 10], n=4), dict(type="clouds", at=[0, 70, 26], n=5, color="#9aa4b8")]


def _sub(v, W, D):
    if isinstance(v, str) and v.startswith("$"):
        return round(eval(v[1:], {"W": W, "D": D}), 3)
    return v


def _season(text):
    t = text.lower()
    for w, s in (("winter", "winter"), ("snow", "winter"), ("frost", "winter"), ("summer", "summer"), ("harvest", "late summer"), ("spring", "spring")):
        if w in t:
            return s
    return "autumn"


def _weather(kind, light):
    if kind in OUTDOOR:
        return {"night": "clear, cold, low mist", "evening": "overcast, ground mist", "golden": "dry, hazy", "day": "fair, light wind"}.get(light, "fair")
    return "indoors (window light reads " + {"night": "moonlit", "evening": "dim", "golden": "warm", "day": "bright"}.get(light, "even") + ")"


def _lighting(kind, light, n):
    d = DESIGN.get(kind, dict(src="practical lamps", fill=("#b8c4e0", .3), rim=("#fff0d0", .7), fog=(12, 70, None)))
    k = TIME_TINT.get(light, .85)
    fcol, fi = d["fill"]; rcol, ri = d["rim"]; near, far, fogc = d["fog"]
    if os.environ.get("FILM_LOOK") == "vivid":              # crisp air and fuller fill light
        near, far, fi = near * 2.5, far * 3.0, fi * 1.3
    if light in ("night", "lab") and kind not in ("prison", "street"):
        rcol = "#9fb6ff" if kind in OUTDOOR else rcol; near, far = near * .7, far * .7
    over = {"fill": {"color": fcol, "i": round(fi * (0.8 + .2 * k), 3), "dir": [6, 3, 5]},
            "rim": {"color": rcol, "i": round(ri * (0.7 + .3 * k), 3), "dir": [2 - 4 * (n % 2), 6, -9]},
            "fog": [round(near, 1), round(far, 1)] + ([fogc] if fogc else []),
            "dir": KEY_DIR.get(kind, [-3, 8, 4])}
    return over, d["src"]


def _occupied(F, x, y, r=0.55):
    return any("at" in f and math.dist(f["at"][:2], (x, y)) < r and f.get("kind") not in ("rug", "carpet_runner", "tiles", "clutter")
               for f in F)


def direct(rows, row_places, all_places, cast, script_text=""):
    text = script_text or " ".join(r.get("text", "") for r in rows)
    era = era_of({"sentences": [{"text": text}]}, text)
    season = _season(text)
    bible = {"era": era, "season": season, "places": []}
    seen = {}
    for p in all_places:
        lay, kind, light = p["layout"], p["kind"], p.get("light", "day")
        W, D = (lay.get("size") or [12, 10])[:2]
        n = seen.get(kind, 0); seen[kind] = n + 1
        F = lay.setdefault("furniture", [])
        log = {"name": p["name"], "kind": kind, "time": TIME_OF.get(light, light), "light": light, "weather": _weather(kind, light),
               "season": season, "size": [W, D], "swaps": [], "zones": {"FG": [], "MG": [], "BG": []}}
        if era:
            lay["era"] = era
            for f in F:                                     # period swaps
                yr = INVENTED.get(f.get("kind"))
                if yr and yr > era and f.get("kind") in PERIOD_SWAP:
                    new, extra = PERIOD_SWAP[f["kind"]]
                    log["swaps"].append("%s -> %s (%s is from %d, story %d)" % (f["kind"], new, f["kind"], yr, era))
                    for k in ("color", "shade", "power"):
                        f.pop(k, None)
                    f["kind"] = new; f.update(extra)
        # zone packs
        back = D / 2 - 0.35                                  # just in front of the back wall
        support = None
        for zone, mk, where_, spec in PACKS.get(kind, FG_GENERIC):
            if era and INVENTED.get(mk, 0) > era:
                continue
            spec = dict(spec)
            if where_ == "on":                               # stands ON the last support (table, crate, shelf): same spot, its top height
                if not support:
                    continue
                dx = spec.pop("dx", 0.0)
                item = dict(kind=mk, at=[round(support["at"][0] + dx, 2), support["at"][1]], rot=0, **spec)
                item["zone"] = zone; F.append(item); log["zones"][zone].append(mk)
                continue
            fx, y = where_
            side = -1 if (p.get("variant") and kind not in OUTDOOR) else 1    # mirrored variants mirror their dressing too
            x = round(side * fx * (W / 2 - 0.4), 2)
            yy = round(back if y is None else y, 2)
            if mk not in ("candle", "book_stack", "bottle", "bread", "basin") and _occupied(F, x, yy):
                x = round(x + (0.7 if x < 0 else -0.7), 2)
                if _occupied(F, x, yy):
                    continue
            item = dict(kind=mk, at=[x, yy], rot=0, **spec)
            item["zone"] = zone
            F.append(item)
            log["zones"][zone].append(mk)
            support = item if mk in SUPPORT_KINDS else None
        lay["zones"] = {z: sorted(set(v)) for z, v in log["zones"].items()}
        # lighting design
        over, src = _lighting(kind, light, n)
        p["light_over"] = {**over, **(p.get("light_over") or {})}
        log["lighting"] = dict(source=src, key=over["dir"], fill=over["fill"], rim=over["rim"], fog=over["fog"])
        # ambient life
        amb = [dict(a) for a in AMBIENT.get(kind, AMBIENT_GENERIC_OUT if kind in OUTDOOR else AMBIENT_GENERIC_IN)]
        if os.environ.get("FILM_LOOK") == "vivid":          # clean air: no floating dust or light shafts
            amb = [x for x in amb if x.get("type") not in ("dust", "shaft")]
        for a in amb:
            for key in ("at", "to"):
                if key in a:
                    a[key] = [_sub(v, W, D) for v in a[key]]
        for f in F:                                         # steam over every hot drink on the set
            if f.get("kind") in ("coffee_set", "tea_set", "cook_pot"):
                z = f.get("z", .86)
                amb.append(dict(type="steam", at=[f["at"][0] + (.12 if f["kind"] == "coffee_set" else 0), f["at"][1] - .06, z + .1]))
        lay["ambient"] = amb
        log["ambient"] = sorted({a["type"] for a in amb})
        log["objects"] = len(F)
        bible["places"].append(log)
    return bible


def write_bible(ep, bible, film=None):
    od = os.path.join(ep, "production"); os.makedirs(od, exist_ok=True)
    L = ["# Environment bible", "", "Story era: **%s**, season: **%s**. Every location is designed before the camera is planned "
         "(tools/production/environment_director.py)." % (bible.get("era") or "unknown", bible.get("season")), ""]
    for pl in bible["places"]:
        L += ["## %s - %s" % (pl["name"], pl["kind"]), "",
              "- size: %.0f x %.0f m; time: %s; weather: %s; season: %s" % (pl["size"][0], pl["size"][1], pl["time"], pl["weather"], pl["season"]),
              "- foreground: %s" % (", ".join(pl["zones"]["FG"]) or "-"),
              "- middle ground: %s" % (", ".join(pl["zones"]["MG"]) or "-"),
              "- background: %s" % (", ".join(pl["zones"]["BG"]) or "-"),
              "- light: %s; key dir %s; fill %s %.2f; rim %s %.2f; fog %s" % (pl["lighting"]["source"], pl["lighting"]["key"], pl["lighting"]["fill"]["color"],
                                                                              pl["lighting"]["fill"]["i"], pl["lighting"]["rim"]["color"], pl["lighting"]["rim"]["i"], pl["lighting"]["fog"]),
              "- environmental animation: %s" % ", ".join(pl["ambient"]),
              "- period swaps: %s" % ("; ".join(pl["swaps"]) or "none needed"),
              "- dressed objects in the layout: %d" % pl["objects"], ""]
    open(os.path.join(od, "environment_bible.md"), "w").write("\n".join(L) + "\n")
    return os.path.join(od, "environment_bible.md")
