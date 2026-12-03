# Changelog

## Unreleased (2026-12)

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
