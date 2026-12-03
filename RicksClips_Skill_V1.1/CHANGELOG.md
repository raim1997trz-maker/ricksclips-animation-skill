# Changelog

## Unreleased (2026-12)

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
