# Changelog

## Unreleased (2026-12)

### New: things change hands, named cast, long films by chapter ("The Merchant's Test")
- **Script tag `+thing>who`** (`autofilm.py` `parse_label`): the line's speaker gives a thing to `who`.
  - `who` comes into the picture on that line, with no extra line needed.
  - `>floor` drops the thing.
  - Giving it to yourself shows the thing and keeps it.
- **`interact.py` GIVE** handles each pass:
  - the giver holds the thing up from its own word or from "picks/takes/wraps";
  - the taker walks in beside the giver at the same depth;
  - both reach out with the hand nearer the other;
  - on the last giving verb ("holds it out", "presses", "puts", "gives", "ties"), the thing changes hands;
  - the camera holds a level front two-shot;
  - the taker keeps the thing into the next line.
- **`film.js`**: a `held3d` entry with `"from": "<giver>"` starts in the giver's fist and travels to the taker's fist over `pass_f` frames (default 12), eased. Entries without `"from"` are unchanged.
- **`tools3d.js`**: `buildLoaf`, `buildApple`, `buildPurse`, `buildBox`, `buildLetter`, `buildKey`, `buildCoin`, `buildScarf`, `buildCoat`.
- **`FILM_CAST_MAP=<json>`** (`autofilm.py`): every speaker is its own named character from a given cast sheet (`{"sheet": ..., "cast": {speaker: {spec, height}}}`), with no role guessing and at most 5 bodies per episode. `cast/sheets/story_cast.mjs` maps the roles onto the sheet.
- **`tools/build_chapters.py`**: builds a long film from one narration.
  - `## ` lines in the story mark chapters.
  - The narration is cut per chapter on its word timings.
  - Each chapter is built (`voice_to_episode.py` + `interact.py`) and rendered.
  - The chapters are joined into one film.
  - `--plan-only` plans every chapter without rendering.
- **Example:** `examples/merchants_test/` (story with 8 chapters, about 9.7 min; cast map). The cast sheet is `sheets/merchants_test_cast.mjs`: Sami as boy, merchant and in disguise (same red scarf), the old baker, Pell the clerk, Victor, Lena at 16 and 26, and the epilogue boy.


### New: real 3D insect cast ("So, you're a honeybee")
- `sets/insects3d.js`: `buildBee(THREE, {kind: worker|queen|drone, scale})` builds a procedural 3D honeybee instead of a 2D card. It has:
  - a furry thorax with an instanced hair halo;
  - hex-textured compound eyes (the drone's are larger and meet on top) and 3 ocelli;
  - elbowed antennae, mandibles and a banded abdomen (longer on the queen);
  - a sting (none on the drone);
  - 6 jointed legs, with pollen baskets on the worker;
  - 4 veined wings with motion-blur ghosts.

  `update(t, st)` beats the wings (11.3 Hz visual), bobs the hover and shows mood through droop or bounce, antennae, legs and abdomen pumping.
- `film.js`: a cast entry can carry `model3d: {module, builder, opts}`. The model is imported per episode, placed at the card position in a three-quarter view and animated every frame; the card mesh stays hidden and is used for measurements only.
- `autofilm.py`:
  - speaker rules `queen` → `form:queenbee`, `drone` → `form:dronebee`, `honeybee`/`bee` → `form:bee`;
  - a `MODEL3D` map attaches the 3D builders;
  - `insects3d.js` is copied into the episode;
  - no step boxes under model3d cast;
  - `PLACE_DIST` field 9 m.
- `gen_cast.py`, `bodies.mjs`: `bee`, `queenbee` and `dronebee` forms; their card is a placeholder only.
- `era1910.js`: 8 bee-scale place kinds.

  | Kind | Contents |
  |---|---|
  | `hive` | honey / capped / larva comb walls, sisters |
  | `entrance` | landing board, door slot, guards |
  | `flowers` | giant flowers, grass, pollen |
  | `uvflower` | ultraviolet "landing strip" petals |
  | `bloomfield` | instanced flower field |
  | `breakfast` | toast, honey jar, teaspoon with a honey drop |
  | `fruit` | apple, strawberry, cherry, almond, watermelon |
  | `picnic` | hand with nails, sandwich |

  They are registered in `place_kit`, `crowd`, `scene_qc`, the environment director (own light designs) and the autofilm feature points.
- Example script: `examples/bee/story.txt`.


### New: animal "So, you're a mosquito" film (second-person animal life, English VO)
- `bodies.mjs`: a `mosquito` form. Striped black body with glassy wings drawn behind it, feathery antennae, and a proboscis from the mouth that points along the facing direction in profile. `gen_cast.py` maps roles `mosquito` / `mosquito_boy` to it (form details kept).
- `era1910.js`: 12 new place kinds, registered through the pipeline with feature points: yard (tyre, bucket, pickle jar), meadow, underwater (larvae hanging from the surface), bedroom at 3:00 with a sleeper, kebab shop, clinic, stage, runway (side-on plane), beach with a shark fin, jurassic (dinosaur with a bite welt), iceland, antarctica (calm sea, icebergs, penguins).
- `autofilm.py`: `PLACE_DIST` for icebergs, dinosaurs, planes and houses, so the place frame stands back far enough not to sit inside the object.
- `cinematographer.py`, vivid mode:
  - inserts and takes of 1.2 s or more also get a move;
  - the orbit angle shrinks with camera distance (`ang *= min(1, 6 m / distance)`), so a far place frame does not sweep the screen; this took the peak from 137 to 67 px/frame.
- Example script: `examples/mosquito/story.txt`.
- Fixes after the first cut:
  - **Colour:** `FILM_SAT` / `FILM_LIFT` override the vivid grade. The mosquito film uses `sat 0.70`, which puts its colourfulness at 50.6 and saturation at 0.40, inside the competitor's 41-61 and 0.29-0.56 (the first cut measured 90).
  - **Pacing:** `production/common.py` `shots()` counts one uncut run on one subject and framing as one composition, so the vivid orbit/push-in is no longer counted as two pictures. In vivid mode the cinematographer keeps one moving shot (not wide then medium) for a line under 3.4 s on one figure. Median composition went from 1.33 s (FAIL) to 2 s or more (PASS).
  - **Transitions:** in vivid mode every other place change is a clean hard cut. The rest are 6-frame push / whip moves, with no pupil disc or dark head-sweep, so far fewer smeared frames.
  - **Interactions:** `interact.py` has animal-film rules, and held tools get a `scale` option. The hero holds a kebab on "grabbing dinner", a syringe on "needles/surgical", a saw (sawing beats) on "two saw" and a glass of red juice on "drink". Effects: steam on "breath", sweat drops, drops on "pee", a hit on "bit the". New builders in `tools3d.js`: `buildKebab`, `buildSaw`, `buildSyringe`, `buildBloodCup`.
  - `interact.py` now reads integer frame station times.
  - `interact.py` never gives three medium shots of one worker in a row; it goes close instead.
- `FILM_PACE` (calm, e.g. `2`), added after viewer feedback ("too fast to watch and hear"):
  - camera moves take `pace` times longer;
  - every place change is a clean cut;
  - a line under 4.4 s is one picture (the place frame is dropped and the tool beat becomes the whole take);
  - a sign insert holds at least 2.2 s when the line allows.
- Calm mosquito cut: the voice runs at natural speed with pauses added (0.5 s between sentences, 0.85 s between scenes), so the film is 76 s. 25 compositions, median 2.9 s, peak camera speed 44 px/f. Script: `examples/mosquito/story_calm.txt`.

### New: competitor-style "vivid" look and characters working with objects (Piltdown Man, vivid cut)
- `FILM_LOOK=vivid`, from a study of four competitor shorts: about one new place every 2-3 s, saturated clean colour, the camera always moving.
  - `autofilm.py`: up to 24 places per film; an establishing frame only on the first visit to a place; post `sat 1.22, lift 1.32`, no dust; `PLACE_DIST` for facades seen from far back.
  - `production/cinematographer.py`: a take left with one parked station opens with an orbit-and-dolly move, pushing in (or one in three pulling out). Indoors the camera stays within the walls.
  - `production/environment_director.py`: no dust or light shafts; fog pushed back; brighter fill.
  - `film_plan.py`: the cuts gate counts only hard cuts; new gate "all picture boundaries per 10 s".
  - In vivid mode, the autofilm repair no longer lengthens short fast moves.
- New `tools/interact.py`, run by `voice_to_episode.py` after autofilm. On the word, a character uses a real 3D tool in hand:
  - spade on "dug";
  - rasp on "filed";
  - lens on "closer look";
  - test tube on "fluorine/tested";
  - skull on "rebuilt";
  - bone on "bone tool".
  - Each beat gets alternating work poses, a hit effect and a medium shot on the worker (opening the take with a push-in when the work starts on the cut).
  - Effects are thinned to the competitor's 1-2 per 10 s.
  - The plan is re-baked afterwards; the tool is idempotent.
- New `sets/tools3d.js`: procedural spade, rasp, magnifier, test tube, skull and bone with grip and tip points.
- New sets in `sets/era1910.js`:
  - `sussex`: lanes, hedgerows, Barkham Manor, oast house, sheep (the stage is kept clear of hedges);
  - `nhm`: Natural History Museum facade;
  - `solicitor`: Dawson's office in Uckfield.
- Example: `examples/piltdown/story_vivid.txt`, 21 lines with 21 places.

### Unique location for every video topic (Piltdown Man, 1912)
- Rule: every film gets places built for its own story, not the generic hall, lab, street or press sets.
- `tools/new_kind.py`: registers a new place kind in every pipeline module (autofilm, crowd, environment director, cinematographer, scene QC, place kit, era1910), idempotently. Then write `L.<kind>` in the set module.
- Five Piltdown sets in `sets/era1910.js`, with a shared `skull()` asset (the 1913 plaster reconstruction with stained fragments and the dark ape jaw):
  - `workroom`: museum workroom with north light, bench, microscope, calipers and specimen cases;
  - `gravelpit`: the Sussex gravel pit, open to the sky, with layered faces, sieve on trestles, spoil heap, barrow, hedges and oaks;
  - `geosoc`: Geological Society meeting room, December 1912. Tiered benches, lectern, lantern-slide screen, chalkboard, gas chandeliers;
  - `gallery`: museum gallery with terracotta Romanesque arcades, display case with the skull and label, rope barrier;
  - `lab1953`: post-war chemistry lab with fume cupboard, glassware, bunsen flames, fluorescent tubes, and the filed jaw under a lens.
- New cast rows: woodward, oakley, weiner.
- `autofilm.py`: `SET_BUILT` kinds dress themselves, so the generic clutter (sacks) is no longer added to them.
- Example story: `examples/piltdown/story.txt`.

### Earlier in 2026-12

### New: GPU ocean, SSAO and a detail pass (`sets/era1910.js`, `film.js`)
- `sea()` is now a GPU ocean:
  - Gerstner swell with a radial grid; 16 anti-aliased capillary ripples; Fresnel reflection of the place's own sky dome; sun glitter;
  - light through the crests; crest foam from the wave Jacobian; gust patches;
  - `userData.hull()` contact foam and wake for boats and quay faces;
  - `o.amp` and `o.calm` set the sea state per place.
- `film.js` look pass: depth-based SSAO (16 samples, range-checked, normal from depth), under the DoF, off on cards; `post.ao` sets the strength.
- HMS Dreadnought:
  - materials: PBR ship paint instead of toon; scrubbed teak deck texture;
  - rigging: guard-rail wires, W/T aerial, stays;
  - fittings: 12-pdrs on the turret roofs, searchlight platforms, waste-steam pipes, cowl vents, bollards, skylights, accommodation ladder;
  - anchor cables, more boats with covers, rust streaks.
- Street:
  - shop fronts: fascias, awnings, stocked shop windows; lit windows with curtains;
  - street furniture: pillar box, cabmen's shelter, horse trough, bollards;
  - soft env-mapped puddles; kiosk posters no longer overlap.

### New: 1910 location library (`sets/era1910.js`) built from a reference sheet
- Nine full 3D locations for stories set 1890-1925, each a walk-round set (floor, four inward walls and a ceiling indoors), FG/MG/BG dressed, animated:
  `street` (London at dusk), `costumier`, `telegraph` (new kind), `station` (GWR train shed with a 4-4-0), `carriage` (new kind: GWR saloon),
  `harbour`, `anchorage` (new kind: the battleship at anchor from a pinnace), `deck` (standing on the ship) and `engine` (new kind: turbine room).
- One `dreadnought()` model (160 m, 1906 layout: A turret, bridge, fore funnel, tripod, wing turrets P/Q, after funnel, mainmast, X/Y) is shared by harbour, anchorage and deck, so the ship never changes shape.
- `use1910(kind, layout)`: `place_kit.js` hands these kinds to `build1910` when the layout's era is 1890-1925 (street and station only with an explicit era).
- Pipeline: the four new kinds are registered in `autofilm`, `crowd`, Environment Director (light design, key light, packs, ambient), Cinematographer and scene QC.
  - Cinematographer `ROOM_BOX`: in the carriage, engine room, telegraph office and on deck the lens stays between the walls / turrets and under the ceiling; a rest pushes along the room instead of sliding sideways.
  - `FILM_LENGTH_S` env var: hold the last shot so the film runs exactly that long (the brief's 60.0 s).
  - p90-speed repair also shortens long establishing travels by a quarter.
- `film.js`: no halo sprite on a merged batch of lamps (a batch of eight globes was getting one 290 m halo that veiled the whole frame).
- `episodes/dreadnought/environment/`: reference analysis, location sheets (reference tile beside four rendered angles), per-shot environment table, environment bible, test-episode generator.

### New: naval sets and the Dreadnought Hoax (1910) episode
- `place_kit.js` NAVAL kinds:
  - `deck`: a teak deck with turret, guns, funnels, tripod mast, boats and fleet ships, on an animated sea.
  - `harbour`: a stone jetty, a bobbing steam launch, HMS Dreadnought at anchor and Portland cliffs.
  - `cabin`, `costumier`, `wireless` (animated spark transmitter, torpedo) and `press` (rotating rollers, flying sheets).
  - A `battleship()` builder (160 m hull, five twin turrets) and a White Ensign flag.
- Roles in `autofilm`, `gen_cast` and `crowd`:
  - cast: prankster, interpreter, admiral (bicorne), and turbaned "prince" disguises;
  - crowd looks: sailor, naval, prince and gent.
  - On deck, the guard of honour stands in two files.
- A hard cut after a quoted line, so no pass-through transition lands on a quote.
- Fixed in `align_transitions`: it now maps transitions and whooshes to the nearest cut by time, not by list order. The old zip misaligned them when cuts were dropped.
- Cinematographer:
  - The high establishing shot steps the camera back 1.8 m and aims deeper into the set, so heads clear the caption band.
  - No low angle over a crowd, and an eye camera stays at 1.05 m or higher over a crowd.
- Environment Director: FG/MG/BG packs, light and ambient animation for the six naval kinds.
- `episodes/dreadnought/`: story, film, sets, production reports and the pre-production package (fact sheet, per-second script, prompts).

### New: environment-first directing
- New production modules run inside `tools/autofilm.py`, so the camera is planned inside a finished world. See `docs/ENVIRONMENT_FIRST.md`.
  - `tools/production/continuity.py` (Continuity Manager): one kind of place is one location. Revisits share architecture, story objects at fixed coordinates and signs. Time of day only moves forward.
  - `tools/production/environment_director.py` (Environment Director):
    - the story's era, with period swaps (electric pendant lamp → candle chandelier, globe lamp → oil lantern);
    - time, weather and season;
    - FG/MG/BG prop packs per kind, with dependent props standing on their support;
    - a light design per location (key, fill, rim, fog);
    - ambient animation.
  - `tools/production/cinematographer.py` (Cinematographer):
    - drops station churn;
    - aerial establishing with a crane down, or a high corner indoors;
    - low, eye and high angle cycle per subject;
    - OTS and POV as hard cuts within a cut budget;
    - faces on thirds, with a frame-safety check;
    - repeated compositions orbited apart round the subject;
    - characters half-cut by the edge panned in;
    - foreground props moved out of the lens path;
    - `keep_alive` reactions, so no character stays frozen.
- These modules run after the build, in `tools/voice_to_episode.py`, before any render:
  - `tools/production/shot_list.py`: shot list with 12 fields per composition;
  - `tools/production/prop_designer.py`: prop inventory, with checks for floating props, era and overlap;
  - `tools/production/scene_qc.py`: 16 diversity, repetition and world checks, plus an empty-background check with `--qc-stills`. A FAIL blocks `--animatic` unless you pass `--render-anyway`.
- `--classic` keeps the old pipeline.
- `place_kit.js`:
  - `layout.ambient` layer: flicker, dust, smoke, steam, sway, mist, leaves, birds, clouds, light shafts, water ripples;
  - `lantern_post` maker;
  - period streets (`layout.era` < 1850) use lanterns.
- `film.js`: `light_over.fill`, `light_over.rim` and `light_over.fog` (near, far, colour).
- Coffee film test, same script and voice:
  - Scene QC went from 6 FAIL / 3 WARN to 0 FAIL / 0 WARN.
  - Shot classes went from 5 to 9.
  - Dead-centre faces went from 97 % to 40 %.
  - Dressed objects went from 91 to 199.
  - `film_plan` stays at 0 FAIL / 9 WARN.

### New
- `tools/voice_tighten.py`: narration to 210 words/min with pauses of at most 0.25 s, and exact word-time remap.
- Synthesised underscore (`templates/audio/underscore.py`) that changes with the light of each act.
- Voice chain and loudness master in `sfx_track.py`: −14 LUFS, LRA ≤ 3, music about 17 dB under the voice. Stems are kept.
- Pass-through transitions:
  - `push` (into an object or window and out of the next);
  - `pupil` (through a character's eye and out of an oval);
  - `headpass` (a foreground head hides the cut).
- `#sign "TEXT"` script tag: a sign or screen in the set with the story's words, plus an insert on it.
- See `docs/SOUND_TRANSITIONS_SIGNS.md`.

### Changed
- The cuts-per-10-s gate now uses the hand-checked references: pass at 2.3 or less, aim 1.5.
- A character's quote no longer pushes the sentence's cut late. An insert just before a quote keeps its 1.25 s.
- An object insert skipped by the 4-s rule is no longer counted as a promised noun.

## V1.1 (2026-11-15)

### New
- The lean pipeline: one gate for the user (whole film rough board plus the hook moving), then Claude works alone to the final.
- Rule slices per helper (`rules/dept/`).
- A fresh helper for every fix round.
- Numbers before pictures.
- A token report for every film.
- The look kit kit3d:
  - PBR metal with the sky as reflection.
  - Real-size relief surfaces.
  - Painted storm skies with flash.
  - Kit trees.
  - Real lightning, `fx_bolt`.
  - Hero props built first.
- Face fixes and long-cloth fixes.
- First film on V1.1: 716M tokens instead of 1.66B. 8.9 hours of real work instead of 22.7 hours.

### Bug fixes
- `castkit` ignored `faceShadow`. Fixed.
- `costume_shade` darkened white drawn pixels. Fixed with `keep_drawn_light`.
- Legs are now drawn over long cloth in moves.
- GPU render is now the default (`render_gpu.mjs`).

### Known issue
- The storm sky goes black at a long lens.
