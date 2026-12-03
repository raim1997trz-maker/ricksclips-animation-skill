# Making a new video (English or Bangla) in one command

This is the shortest path from an idea to a storyboard and an animatic with sound.
It uses `tools/voice_to_episode.py`, which wraps `autofilm.py` and the three.js renderer.

## 1. Write the script: one sentence per line, with who is on screen

```
[hero scientist]: In 1945, an engineer named Percy Spencer was testing radar equipment.
[hero scientist]: Suddenly, he noticed the chocolate bar in his pocket had melted!
[hero scientist]: Curious, he placed popcorn kernels next to the tube.
[mother]: Today, the microwave sits in almost every kitchen.
```

The label in brackets picks the character:

| label word | body |
|---|---|
| `owner`, `boss`, `uncle` | big adult (dad form) |
| `mother`, `mom` | woman |
| `kid`, `boy`, `child`, `nephew` | child |
| `hero` | standard adult |
| `friend`, `buddy`, `elder` | an older man (a second man who is not the `owner`) |
| `narrator` | voice only, nobody extra on stage |

Up to 5 characters (`--cast-size 5`): the 4th and 5th speakers get their own bodies too. Each place shows only the
characters whose lines are there, so give a minor character its own place.

Add a role word to the label to set the costume: `scientist`, `merchant`, `fisherman`, `doctor`,
`soldier`, `teacher`, `elder`, `robot` (`[hero scientist]`, `[hero merchant]`, `[kid boy]`). See `ROLES` in
`tools/gen_cast.py` for the full list; a word that is not there (for example `baker`) is just a name.

### Steering a line: `@place`, `~emotion`, `!action`

Put them inside the brackets, after the character. Each is optional; without it the words of the line decide.

```
[hero scientist @field ~happy !walk]: In 1928, Alexander Fleming left his lab for a summer holiday.
[hero scientist @lab ~surprise !turn]: When he came back, one dish had grown a strange green mould.
[hero scientist @palace ~proud !celebrate]: In 1945 Fleming won the Nobel Prize.
```

- `@place` - where the line happens. A new place starts a new set with its own light, opened by a wide
  shot of the place and one long camera move to the character. Lines without a place stay where the
  story was. Kinds: `room`, `shop`, `office`, `kitchen`, `class`, `lab`, `street`, `market`, `field`,
  `station`, `ward`, `morgue`, `hall`, `hospital`, `graveyard`, or any place word below (`@palace`, `@village`...).
  Story places (2026-12): `ward` = a long room with two rows of iron beds, screens and tall windows; `morgue` = a tiled
  dissection room with a covered body on a stone slab; `hall` = a lecture theatre with benches rising behind a lectern;
  `hospital` = the front of a big hospital (columns, gate, two storeys of windows, its name from `#SIGN` over the gate);
  `graveyard` = stones, crosses, an iron fence and a chapel. Give every line or two its own place from the real story:
  each change is a cut, so keep it to about 12 places in 70 s (the cuts gate fails above 1.66 per 10 s).
  Period places (2026-12): `palace` = a throne on a dais, red carpet, columns, banners, chandeliers; `prison` = a stone
  cell with bars, a barred window, chains, straw; `village` = cottages, a well, a haystack, a pig pen. In a story about a
  crop (potato, vegetable, harvest), every `field` is planted in rows with sacks and tents (torches at night).
  `airfield` = a WW2 bomber covered in bullet holes (the engines clean), a control tower, a hangar, sandbags; at night
  runway lights and searchlights. `warroom` = the generals' room with the hole chart on the wall (a plane from above,
  red dots; once a line names the engines they are circled) and a map table. Crowds: `&airman`, `&mechanic`, `&officer`.
  Roles: `mathematician`, `general`, `pilot`/`gunner`, `mechanic`. Example: `docs/example_story_armor.txt`.
  Action places: `@sky` (words "sky", "in the air") = the bomber flying above the clouds under fire: flak bursts,
  tracers, holes appearing in the skin, escorts around it. A line that mentions the engine sets it on fire (flames, a
  smoke trail, the plane sinks and banks); "more crews", "home", "formation" = a calm formation flying home. No actors
  are placed in the sky. `@fuselage` ("gunner seat", "inside the bomber") = the gunner inside the plane: ribs, a waist
  gun, ammo, and bullets punching through the skin as beams of light.
  Napoleonic places: `@battlefield` = a battery of cannons that fire in turn behind the actors (flash, recoil,
  rolling powder smoke), shells throwing up earth in the distance, tricolours; `@camp` = rows of army tents, a cooking
  fire with a steaming pot, barrels, stacked muskets; `@snowfield` = the winter march: snow world, bare trees, an
  abandoned cart and gun, snow blowing sideways; `@tent` = the emperor's striped campaign tent with a map table and
  candles. Roles: `napoleon` (short, bicorne worn side to side), `grenadier` (shako), `confectioner`/`cook` (chef).
  Crowd: `&grenadier8` stands in a line. Objects: `boiling_bottles`, `tin_cans`, `can_bayonet`.
  Example: `docs/example_story_napoleon.txt`.
- `*object` - force this line's story object by maker name (`*tin_cans`, `*trophy`), or `*none` for no object.
- `^light` - the light of this line's place: `^day`, `^golden`, `^evening`, `^night`, `^morning`. A change of light in
  the same kind of place is a new set (day field -> night field).
- `&roleN` - a crowd of N extras in this line's place: `&guard8` (musketeers in tricorns, in a line behind the actors),
  `&peasant7` (men, women, kids, old folk), `&courtier6` (powdered wigs), `&lady5` (court dresses), `&thief6` (they run
  across). One pool per role is drawn (`cast/sheets/crowd_cast.mjs`) and re-placed in every place that needs it. A crowd
  is there only on its own lines: tagged from a later line it walks in, missing from the place's last line it marches off
  (`[... &guard6]: the guards march home.` then `[... &thief6]: the villagers sneak in`).
- `~emotion` - the face for the whole line, the feeling of the move and the light:
  `happy`, `laugh`, `proud`, `surprise`, `shock`, `fear`, `anger`, `sad`, `cry`, `worried`, `curious`,
  `confused`, `smug`, `neutral`. Without it, emotion words in the line decide (and a line ending in `!`
  reads as a surprise).
- `!action` - an animated move from `templates/motion_styles`: `walk`, `run`, `jump`, `celebrate`,
  `dance`, `sit`, `kneel`, `wait`, `turn`, `inspect`, `build`, `push`, `press`, `drink`, `eat`, `write`,
  `phone`, `fall`, `cry`, `idea`, `confused`, `backaway`, `stomp`, `sigh`. Without it, verbs in the line
  decide (came / went -> walk, noticed -> turn, examined / found -> inspect, won -> celebrate...).
  The move's style follows the emotion (a sad walk, a proud walk). After the line the character settles.

- `#SIGN_TEXT` - a glowing sign or screen on the back wall of that place (`_` = space, `|` = new line):
  `[hero scientist @lab #ST_MARY'S|LAB]`, `[hero @office #NOBEL_PRIZE|1945]`. Labs, stations and shops get a
  default sign when none is given.

Characters appear only in the places where their lines are; the others leave the stage.
The body comes from the first label word (`hero`, `owner`, `mother`, `kid`), the costume from a role word
(`[owner soldier]` = a big man in uniform, `[mother nurse]` = a woman in a doctor's coat).
Period roles: `apothecary` (1780s coat, powdered wig, monocle), `king` (robe, crown), `queen` (court dress, wig, crown),
`peasant` (smock, straw hat), `guard` (musketeer, tricorn). Every labelled speaker gets a body first (up to 5);
characters only mentioned in the text come after them. Full example: `docs/example_story_potato.txt`.

### What the film gets automatically

- **Story objects in 3D**: when a line names one of these, it stands on a side table beside the character and
  gets its own close insert on that word (first mention, at most one every 4 s): petri dish / mould / bacteria,
  microscope, flask, book, money / coins / gold, bread, prize / trophy / medal / Nobel, medicine / bottle,
  chocolate, popcorn, clock, radio, letter, toilet / seat / tank / flush (stands on the floor, no side table),
  pot (a chamber pot), pipe / bend (an S-bend with water in it). New ones: a maker in `place_kit.js` + a row in `OBJECT_WORDS`.
- **Dressed rooms**: checker floors, pipes, shelves, posters and hanging lamps that really light the room,
  with darker "lab" and "evening" light so lamps and signs glow.
- **A closer camera**: whole body with a big head, like Rick (`CAM_K` in the environment changes the distance).
- **Real materials** (`kit3d`, on by default): brick, plaster, tile, wood, cobbles, grass, steel and gold, a sky
  with clouds by day and real trees. `"kit3d": false` in film.json brings back the flat toon look.
- **A new angle every station**: front, three-quarter left and right, low and looking up (never from above).
- **Characters work with the story's objects**: they turn to the side table, point, and pick up what can be held.
- **Role gear**: glasses for scientists and doctors, a helmet for soldiers, a nurse cap, a bowler and moustache
  for merchants, a chef hat for bakers and cooks, a crown, a police cap, a cowboy hat... (`GEAR` in `gen_cast.py`).
- **Emotions hold while talking**: only the mouth follows the sounds, eyes and brows keep the feeling.
- **Whip pans** between places (the picture smears, the cut hides inside) and **sound effects** made by code:
  whoosh on place jumps, ding on inserts, pop on surprises, hit on shocks, steps, cheers, and a quiet bed per
  place (birds and breeze, crickets at night, lab hum, room tone) ducked under the voice -> `out/mix.wav`.

Words in the sentences choose the **place** and the **prop in the hand**:

- places: market/shop, home/house/room, office/court/palace, kitchen, school/class, lab/laboratory/workshop/factory/hospital, street/city/town, field/village/river/farm/battlefield, station/train
- props: book, money/coin/gold, letter, box, phone, pen, sword, bottle, net, food/bowl, tea/cup, fish,
  **chocolate, popcorn/corn, bread/loaf, flask/beaker, apple/fruit, key, watch**

English words match at the start of a word (`pen` no longer fires inside "opened").
Bangla words match anywhere in the word, because Bangla adds endings.

### Write it like Rick (references/reports/RICK_SCRIPT_PATTERN_2026-11-13.md)

- About 200-220 words, about 15 sentences of about 12 words: 55-67 s of voice.
- Sentence 1 is the strange act with one odd exact detail ("a man opened his newspaper and read that he had died").
- Past tense for that sentence, present tense after it.
- No names or dates in the voice: "a man", "a chemist", "his friend". Describe the hero object, name it only in the payoff.
- One mocker with one joke to the hero's face.
- "You see" either right after the hook (explains the world) or near the end (explains the trick), never in the middle.
- The last line is the answer, then stop. No moral.
- Full worked examples with labels: `docs/example_story_nobel.txt`, `docs/example_story_semmelweis.txt` (12 places).

### Narrator off screen, characters say one or two words (Rick)

The narrator tells every line; the characters act it with closed lips. A character's own words go in double
quotes at the end of their line, one or two words: `[friend merchant @shop ~laugh]: His friend can't stop laughing. "Congratulations!"`.
Only quoted words move a mouth. Make the narration (all lines WITHOUT the quotes) in one voice and each quote in
the character's own voice (ElevenLabs tags such as `[shouting] Fire!` set the delivery), then join them:

```bash
python tools/assemble_voice.py --script story.txt --narrator narrator.mp3 --narrator-words narrator_words.json \
    --quote q1.mp3 --quote q2.mp3 --out voice/
python tools/voice_to_episode.py episodes/<slug> --audio voice/voice.wav --words voice/words.json --script story.txt
```

Each quote lands in the pause after the narration before it. `VOICE_OVER = False` in autofilm.py brings back
films where the cast speaks every line.

## 2. Make the voice

Any TTS or a real recording works. With ElevenLabs text-to-speech, save the `words` list from the
result (each item has `text`, `start` and `end`) as `words.json`. With that file the word times are exact.
Without it, the tool estimates them from the speech pauses in the audio.

Speak exactly the script text. If the word counts differ, the tool prints a warning.

## 3. One command

```bash
cd RicksClips_Skill_V1.1
python tools/voice_to_episode.py episodes/microwave \
    --audio narration.mp3 --words words.json --script story.txt \
    --title "The Melted Chocolate" --lang en --cast-size 2 --animatic
```

- `--cast-size 2` keeps only the characters the script needs. The default 3 adds a filler character.
- `--animatic` also renders `out/animatic.mp4` with the voice (about 0.5 s per frame on a CPU, so a
  37 s film takes about 10 minutes). Leave it off to get only the storyboard (about 20 s).

Output in `episodes/<slug>/`: `film.json`, `sets/`, `cast/`, `voice/` (wav, `words.json`,
`script_timed.txt`), `SCRIPT.md`, `CAST.md`, `SETS.md`, `out/plan/plan_report.md`,
`out/storyboard.png`, `out/animatic.mp4`.

## 4. Read the gates, then fix by hand

`out/plan/plan_report.md` lists every gate. FAIL must be 0. WARN lines print their own fix.
The usual ones on a generated film:

- camera rests too often / no long travel: in `film.json`, lengthen a station's `travel` or merge stations
- every frame has a face: add `place` or `object` framings on the beats about the thing, not the person
- a story object is missing on screen: add a prop word to the line, or add it to `props` in `film.json`

Re-run `python tools/film_plan.py check episodes/<slug>/film.json` after every hand edit, then render again:

```bash
node templates/threejs_film/render.mjs episodes/<slug>/film.json --storyboard
node templates/threejs_film/render.mjs episodes/<slug>/film.json --animatic --tmp /tmp/frames
```

## Known limits

- A place and a prop exist only when a word in the lexicon names them. A new kind of place needs a
  furniture maker in `templates/threejs_film/sets/place_kit.js` and a row in `PLACE_WORDS`;
  a new held prop needs a drawing in `PROPS` in `templates/threejs_film/poses.mjs` and a row in `PROP_WORDS`.
- Effects for an action (popcorn bursting, a flash) come from the generic effect list; a specific
  effect has to be added to `fx` in `film.json` by hand.
