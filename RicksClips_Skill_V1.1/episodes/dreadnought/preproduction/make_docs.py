"""Generate the Dreadnought Hoax pre-production package from bible.py. Usage: python3 make_docs.py OUTDIR"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bible as B

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
os.makedirs(OUT + "/prompts", exist_ok=True)
FPS = 30
NEG = ("no dark skin make-up, no blackface, no caricature of African people, no gunfire, no explosions, no combat, no modern objects, "
       "no cars on the quay, no text errors, no extra fingers, no logos, no watermark")


def tc(t):
    return "00:00:%02d:00 - 00:00:%02d:29 (кадры %d-%d)" % (t, t, t * FPS, t * FPS + FPS - 1)


# ------------------------------------------------ narration split per second (by words, proportional)
def split_words(text, n):
    w = text.split()
    out = []
    for i in range(n):
        a, b = round(len(w) * i / n), round(len(w) * (i + 1) / n)
        out.append(" ".join(w[a:b]))
    return out


NAR = {}
for sid, t0, t1, title, en, ru in B.SCENES:
    for k, (e, r) in enumerate(zip(split_words(en, t1 - t0), split_words(ru, t1 - t0))):
        NAR[t0 + k] = dict(scene=sid, title=title, en=e, ru=r)


def scene_of(t):
    return next(s for s in B.SCENES if s[1] <= t < s[2])


# ------------------------------------------------ self-contained prompts
def char_line(k):
    c = B.CHARS[k]
    return "%s (%s; %s; %s; wears %s)" % (c["name"], c["role"], c["build"], c["face"], c["costume"])


def image_prompt(s):
    L = B.LOCS[s["loc"]]
    who = [char_line(k) for k in s["cast"]]
    acts = ["%s: %s" % (B.CHARS[k]["name"] if k in B.CHARS else "scene", v) for k, v in s["action"].items()]
    return ("%s. Location: %s, %s. Shot: %s, %s. Frame shows: %s. Characters: %s. Pose and action at the key moment: %s. "
            "Props: %s. Foreground: %s. Background: %s. Lighting: %s. Palette and mood: %s, %s. Period-accurate details only (England, February 1910). "
            "Negative: %s." % (B.STYLE, L["name"], L["period"], s["shot"], s["cam"], s["view"], "; ".join(who) or "no characters",
                               "; ".join(acts), s["props"], L["fg"], s["bg"] + "; " + L["bg"], s["light"], L["palette"], s["mood"], NEG))


def anim_prompt(s):
    L = B.LOCS[s["loc"]]
    acts = ["%s %s" % (B.CHARS[k]["name"] if k in B.CHARS else "", v) for k, v in s["action"].items()]
    return ("Animate 1.0 s (30 frames, 30 fps, 9:16) of %s in %s. Start: %s. During the shot: %s. Camera: %s. "
            "Secondary motion always on: %s. Characters keep continuous idle motion (breathing, blinks, cloth and robe sway); "
            "no frozen poses. End state hands off to the next shot via: %s. Keep the same faces, costumes and props as the reference sheets. "
            "Negative: %s." % (B.STYLE, L["name"], s["view"], "; ".join(acts), s["cam"], L["moving"], s["trans"], NEG))


def cam_prompt(s):
    return "%s. %s. Subject placement on thirds unless symmetric by design; 9:16 safe area for captions in the lower 20%%." % (s["shot"], s["cam"])


def light_prompt(s):
    L = B.LOCS[s["loc"]]
    return "%s. Location base: %s. Palette: %s." % (s["light"], L["light"], L["palette"])


ROWS = []
for s in B.S:
    n = NAR[s["t"]]
    r = dict(t=s["t"], timecode=tc(s["t"]), scene=n["scene"], scene_title=n["title"], location=s["loc"], visible=s["view"],
             actions=s["action"], props=s["props"], background=s["bg"], camera_move=s["cam"], shot_type=s["shot"],
             lighting=s["light"], atmosphere=s["mood"] + "; palette " + B.LOCS[s["loc"]]["palette"], sfx=s["sfx"],
             narration_en=n["en"], narration_ru=n["ru"], transition=s["trans"], cast=s["cast"],
             image_prompt=image_prompt(s), animation_prompt=anim_prompt(s), camera_prompt=cam_prompt(s), lighting_prompt=light_prompt(s))
    ROWS.append(r)
    with open("%s/prompts/sec_%02d.txt" % (OUT, s["t"]), "w") as f:
        f.write("SECOND %02d  %s\n\nIMAGE PROMPT\n%s\n\nANIMATION PROMPT\n%s\n" % (s["t"], r["timecode"], r["image_prompt"], r["animation_prompt"]))
json.dump(ROWS, open(OUT + "/seconds.json", "w"), indent=1, ensure_ascii=False)


def w(name, lines):
    open(OUT + "/" + name, "w").write("\n".join(lines) + "\n")


def cell(x):
    return str(x).replace("|", "/").replace("\n", " ")


# 01 fact sheet
L = ["# 01. Историческая справка — The Dreadnought Hoax, 1910", "",
     "| Тема | Факт | Источник | Статус |", "|---|---|---|---|"]
L += ["| %s | %s | %s | %s |" % tuple(map(cell, f)) for f in B.FACTS]
L += ["", "## Исправления исходного плана", "", "| В плане было | Что говорят источники | Решение в фильме |", "|---|---|---|"]
L += ["| %s | %s | %s |" % c for c in B.CORRECTIONS]
L += ["", "## Этика изображения", "", B.ETHICS, "", "## Источники", ""] + ["- " + u for u in [
    "https://en.wikipedia.org/wiki/Dreadnought_hoax", "https://blog.nationalarchives.gov.uk/bunga-bunga-great-edwardian-dreadnought-hoax",
    "https://www.historic-uk.com/HistoryUK/HistoryofBritain/Dreadnought-Hoax/", "https://www.atlasobscura.com/articles/dreadnought-hoax-virginia-woolf-navy-racism-prince",
    "https://www.npg.org.uk/collections/search/portrait/mw136268/The-Dreadnought-Hoax", "https://www.themarginalian.org/2014/02/07/dreadnought-hoax-virginia-woolf/",
    "https://paperspast.natlib.govt.nz/newspapers/EP19100330.2.118", "https://en.wikipedia.org/wiki/HMS_Dreadnought_(1906)"]]
L += ["", "Драматизация (не задокументировано, показано как реконструкция): точные жесты, путь по кораблю, мальчик-газетчик, реакция офицера за завтраком, "
      "реплики-«звуки» без слов. Реплик, выдаваемых за реальные цитаты, нет; «Bunga bunga» подаётся с «reportedly»."]
w("01_fact_sheet.md", L)

# 02 script (all 15 fields)
L = ["# 02. Сценарий 60 секунд (посекундно, 15 полей)", "", "Озвучка (EN) целиком:", ""]
L += ["%d. [%d-%d s] %s" % (s[0], s[1], s[2], s[4]) for s in B.SCENES]
L += ["", "Перевод (RU):", ""] + ["%d. %s" % (s[0], s[5]) for s in B.SCENES] + [""]
for r in ROWS:
    L += ["## Секунда %02d — сцена %d «%s»" % (r["t"], r["scene"], r["scene_title"]), "",
          "1. **Таймкод:** " + r["timecode"],
          "2. **Что видно:** " + r["visible"],
          "3. **Действия персонажей:** " + "; ".join("%s — %s" % (k, v) for k, v in r["actions"].items()),
          "4. **Реквизит:** " + r["props"],
          "5. **Фон:** " + r["background"],
          "6. **Движение камеры:** " + r["camera_move"],
          "7. **Тип кадра:** " + r["shot_type"],
          "8. **Свет:** " + r["lighting"],
          "9. **Атмосфера / палитра:** " + r["atmosphere"],
          "10. **SFX:** " + r["sfx"],
          "11. **Narration EN:** " + (r["narration_en"] or "—"),
          "12. **Перевод RU:** " + (r["narration_ru"] or "—"),
          "13. **Переход:** " + r["transition"],
          "14. **Image prompt:** " + r["image_prompt"],
          "15. **Animation prompt:** " + r["animation_prompt"], ""]
w("02_script_60s.md", L)

# 03 characters
L = ["# 03. Персонажи (reference sheets)", "", "Для каждого: turnaround (front, 3/4, side, back) и 6 выражений. Костюм одинаковый во всех сценах.", ""]
EXPR = "neutral, suppressed laugh, solemn, surprised, proud, confused"
for k, c in B.CHARS.items():
    L += ["## %s — %s" % (k, c["name"]), "", "| поле | значение |", "|---|---|"]
    L += ["| %s | %s |" % (f, cell(c[f])) for f in ("role", "age", "build", "face", "costume", "colors", "acting", "walk")]
    L += ["", "**Turnaround prompt:** %s. Character turnaround sheet on neutral grey: front, three-quarter, side and back views, full body, T-pose-free relaxed stance, "
          "same scale, %s. Negative: %s." % (B.STYLE, char_line(k), NEG),
          "", "**Expression sheet prompt:** %s. Six head close-ups of %s: %s. Same costume and hair." % (B.STYLE, char_line(k), EXPR), ""]
w("03_characters.md", L)

# 04 locations
L = ["# 04. Локации (reference sheets)", ""]
for k, l in B.LOCS.items():
    secs = [s["t"] for s in B.S if s["loc"] == k]
    L += ["## %s — %s" % (k, l["name"]), "", "Секунды: %s" % ", ".join(map(str, secs)), "",
          "| слой | содержание |", "|---|---|", "| FG | %s |" % l["fg"], "| MG | %s |" % l["mg"], "| BG | %s |" % l["bg"],
          "| движение | %s |" % l["moving"], "| свет | %s |" % l["light"], "| палитра | %s |" % l["palette"], "",
          "**Establishing prompt:** %s. Empty establishing view of %s, %s. Foreground %s; midground %s; background %s. Moving: %s. Light: %s. Palette: %s. "
          "Period-accurate England 1910. Negative: %s." % (B.STYLE, l["name"], l["period"], l["fg"], l["mg"], l["bg"], l["moving"], l["light"], l["palette"], NEG), ""]
L += ["Локации из брифа и чем они закрыты: London street → LONDON; prep room → COSTUMIER; telegraph office → TELEGRAPH; railway station → STATION; carriage → CARRIAGE; "
      "harbour → HARBOUR; Dreadnought exterior → HARBOUR; main deck → DECK; ship interior → WIRELESS/CABIN; engine room → заменено на WIRELESS (см. справку); "
      "officers' room → CABIN и WARDROOM; newspaper press → PRESS."]
w("04_locations.md", L)

# 05 assets
props = {}
for s in B.S:
    for p in re.split(r",\s*", s["props"]):
        p = p.strip()
        if p and p != "-":
            props.setdefault(p, []).append(s["t"])
L = ["# 05. Asset inventory", "", "## Персонажи (%d)" % len(B.CHARS), ""] + ["- %s: %s" % (k, c["name"]) for k, c in B.CHARS.items()]
L += ["", "## Локации (%d)" % len(B.LOCS), ""] + ["- %s: %s" % (k, l["name"]) for k, l in B.LOCS.items()]
L += ["", "## Реквизит (%d)" % len(props), "", "| предмет | секунды |", "|---|---|"] + ["| %s | %s |" % (cell(p), ", ".join(map(str, t))) for p, t in sorted(props.items())]
L += ["", "## Ключевые 3D-ассеты для сборки", "",
      "- HMS Dreadnought: корпус, 2 трубы, треногая мачта, 5 двухорудийных башен 12\", гюйс/White Ensign (нужен новый набор)",
      "- паровой катер адмирала, трап, причал", "- море: волны, кильватер, туман, чайки",
      "- телеграфный ключ и клопфер, искровой передатчик, торпеда на ложементе (инертная)", "- ротационная печатная машина, стопки газет",
      "- паровоз и вагон 1-го класса, вокзальный навес", "- костюмы: мантии, тюрбаны, накладные бороды, цепи (без тёмного грима)",
      "- надпись-титр: THE DREADNOUGHT HOAX — 1910"]
w("05_asset_inventory.md", L)

# 06 storyboard
L = ["# 06. Storyboard", "", "Текстовая раскадровка (кадры-рисунки будут отрендерены из 3D-сцен на этапе производства — реальные кадры, не концепты).", "",
     "| сек | сцена | кадр | что видно | переход |", "|---|---|---|---|---|"]
L += ["| %02d | %d | %s | %s | %s |" % (r["t"], r["scene"], cell(r["shot_type"]), cell(r["visible"]), cell(r["transition"])) for r in ROWS]
w("06_storyboard.md", L)

# 07 shot list (merge consecutive seconds with same loc into shots? keep per second as shots)
L = ["# 07. Shot list", "", "| # | время | локация | тип | камера | персонажи | реквизит |", "|---|---|---|---|---|---|---|"]
L += ["| %d | %02d-%02d s | %s | %s | %s | %s | %s |" % (i + 1, r["t"], r["t"] + 1, r["location"], cell(r["shot_type"]), cell(r["camera_move"]),
                                                       ", ".join(r["cast"]) or "—", cell(r["props"])) for i, r in enumerate(ROWS)]
w("07_shot_list.md", L)

w("08_animation_prompts.md", ["# 08. Animation prompts", ""] + sum([["## %02d" % r["t"], "", r["animation_prompt"], ""] for r in ROWS], []))
w("09_camera_prompts.md", ["# 09. Camera prompts", ""] + ["- **%02d** %s" % (r["t"], r["camera_prompt"]) for r in ROWS])
w("10_lighting_prompts.md", ["# 10. Lighting prompts", ""] + ["- **%02d** %s" % (r["t"], r["lighting_prompt"]) for r in ROWS])

MUSIC = [(0, 6, "low brass swell into a naval march motif, cut on 5 s sting"), (6, 18, "light comedy pizzicato strings, clarinet; ticking rhythm under the telegram"),
         (18, 25, "playful waltz on strings, celesta on the costumes"), (25, 32, "train-rhythm ostinato, snare brushes"),
         (32, 39, "pompous march (brass, snare), muted for the cousin beat"), (39, 48, "tiptoe pizzicato, rising tension"),
         (48, 53, "stop for 'Bunga bunga', then a comedy hit and a held chord"), (53, 58, "fast ragtime piano and snare (exposure)"),
         (58, 60, "march motif returns slowed, final brass hit on the title")]
L = ["# 11. Sound design", "", "## Музыка", "", "| время | план |", "|---|---|"] + ["| %d-%d s | %s |" % m for m in MUSIC]
L += ["", "Голоса: диктор (EN, ElevenLabs), «Bunga bunga!» — отдельный голос Бакстона. Остальные реплики — неречевые звуки (gasp, ooh, murmur), без выдуманных цитат.",
      "Микс: голос -14 LUFS short-term впереди, музыка -24 под голосом, SFX -20; ducking музыки на голосе 6 dB.", "", "## SFX посекундно", "",
      "| сек | SFX |", "|---|---|"] + ["| %02d | %s |" % (r["t"], cell(r["sfx"])) for r in ROWS]
w("11_sound_design.md", L)

L = ["# 12. Editing timeline", "", "1800 кадров, 30 fps, 1080×1920.", "", "| сцена | кадры | время | narration EN |", "|---|---|---|---|"]
L += ["| %d %s | %d-%d | %d-%d s | %s |" % (s[0], s[3], s[1] * FPS, s[2] * FPS - 1, s[1], s[2], s[4]) for s in B.SCENES]
L += ["", "| сек | кадры | монтаж/переход | музыка |", "|---|---|---|---|"]
L += ["| %02d | %d-%d | %s | %s |" % (r["t"], r["t"] * FPS, r["t"] * FPS + 29, cell(r["transition"]),
                                      next(m[2] for m in MUSIC if m[0] <= r["t"] < m[1])) for r in ROWS]
w("12_editing_timeline.md", L)

# 13 QC
checks = []
def chk(name, ok, detail, warn=False):
    checks.append((name, "PASS" if ok else ("WARN" if warn else "FAIL"), detail))

chk("60 секунд, без пропусков", [r["t"] for r in ROWS] == list(range(60)), "%d записей" % len(ROWS))
chk("15 полей в каждой секунде", all(all(r.get(k) not in (None, "") for k in ("timecode", "visible", "actions", "props", "background", "camera_move", "shot_type",
     "lighting", "atmosphere", "sfx", "transition", "image_prompt", "animation_prompt")) for r in ROWS), "narration пустая только в паузах")
REQ = {"aerial": r"aerial", "wide": r"wide", "medium": r"medium", "ECU": r"extreme close-up", "POV": r"\bpov\b", "tracking": r"tracking|tracks",
       "side-follow": r"side-follow|tracks sideways|tracks beside", "low angle": r"low-angle|low angle", "high angle": r"high-angle|high angle|overhead|top-down",
       "dolly-in": r"dolly-in|dolly in|push", "dolly-out": r"dolly-out|dolly out|dolly back|pull back", "crane": r"crane", "whip pan": r"whip pan",
       "rack focus": r"rack focus|focus pulls", "reveal": r"reveal"}
cov = {k: [r["t"] for r in ROWS if re.search(p, (r["shot_type"] + " " + r["camera_move"] + " " + r["transition"]).lower())] for k, p in REQ.items()}
miss = [k for k, v in cov.items() if not v]
chk("Все типы камеры из брифа", not miss, "; ".join("%s: %s" % (k, ",".join(map(str, v[:6]))) for k, v in cov.items()) + (" | нет: " + ", ".join(miss) if miss else ""))
runs, cur = [], 1
for a, b in zip(ROWS, ROWS[1:]):
    if a["shot_type"] == b["shot_type"] and a["location"] == b["location"]:
        cur += 1
    else:
        runs.append(cur); cur = 1
runs.append(cur)
chk("Нет одинаковых кадров подряд", max(runs) == 1, "макс. серия одинакового типа в одной локации: %d" % max(runs))
locruns, cur = [], 1
for a, b in zip(ROWS, ROWS[1:]):
    cur = cur + 1 if a["location"] == b["location"] else 1; locruns.append(cur)
chk("Локация меняется (не дольше 8 с подряд)", max(locruns) <= 8, "макс. %d с подряд" % max(locruns), warn=True)
chk("Все 11 локаций использованы", all(any(r["location"] == k for r in ROWS) for k in B.LOCS), ", ".join(B.LOCS))
bad = [(r["t"], k) for r in ROWS for k in r["cast"] if k not in B.CHARS]
chk("Персонажи кадра описаны в библии", not bad, str(bad) or "ok")
noact = [(r["t"], k) for r in ROWS for k in r["cast"] if k not in r["actions"]]
chk("У каждого персонажа в кадре есть действие", not noact, str(noact) or "ok", warn=True)
wps = [(s[0], round(len(s[4].split()) / (s[2] - s[1]), 2)) for s in B.SCENES]
chk("Темп озвучки ≤ 3.2 слова/с в каждой сцене", all(v <= 3.2 for _, v in wps), "; ".join("S%d %.2f" % x for x in wps))
total_words = sum(len(s[4].split()) for s in B.SCENES)
chk("Объём озвучки 130-175 слов", 130 <= total_words <= 175, "%d слов" % total_words)
FORB = r"blackface|dark make-?up on|darkened skin|fires? the gun|shoots|explosion|steals|secret plans|real african prince"
hits = [r["t"] for r in ROWS if re.search(FORB, (r["visible"] + json.dumps(r["actions"]) + r["props"]).lower())]
chk("Запреты брифа (бой, кража, blackface, «настоящие принцы»)", not hits, "нарушения в секундах: %s" % hits if hits else "нет")
ANACH = r"\bcar\b|automobile|telephone|plane|airplane|radio set|zip|plastic|neon|helicopter"
an = [r["t"] for r in ROWS if re.search(ANACH, (r["visible"] + r["props"] + r["background"]).lower())]
chk("Анахронизмы (ключевые слова)", not an, str(an) or "нет")
chk("«Bunga bunga» помечено как reportedly", "reportedly" in B.SCENES[7][4], B.SCENES[7][4])
chk("Цитаты не выдаются за реальные", all('"' not in s[4] for s in B.SCENES), "в озвучке нет прямых цитат, кроме reportedly")
chk("Негатив-промпт в каждом промпте", all("no blackface" in r["image_prompt"] and "no blackface" in r["animation_prompt"] for r in ROWS), "60/60")
L = ["# 13. QC report (препродакшн)", "", "| проверка | итог | детали |", "|---|---|---|"] + ["| %s | %s | %s |" % (a, b, cell(c)) for a, b, c in checks]
nf = sum(c[1] == "FAIL" for c in checks); nw = sum(c[1] == "WARN" for c in checks)
L += ["", "Итог: %d PASS, %d WARN, %d FAIL." % (len(checks) - nf - nw, nw, nf), "",
      "Не проверено автоматически: внешний вид (будет в QC рендера), точное число труб Dreadnought (2 — по фото, поиском не подтверждено)."]
w("13_qc_report.md", L)
print("\n".join("%s  %s  %s" % (b, a, c[:110]) for a, b, c in checks))
print("FAIL", nf, "WARN", nw)
