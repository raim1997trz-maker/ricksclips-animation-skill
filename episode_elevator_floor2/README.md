# I Pressed Floor 2 — full episode (EN), sequel to "I Rode an Elevator That Goes Nowhere"

`I_Pressed_Floor_2_EN.mp4` — 4:34, 1280×720, 30 fps, −14 LUFS.

- Story: the comments said "press it", so Pixel returns (14 visits). Bell is gone ("Back in 5 minutes", dated a year ago).
  Floor 2 is an endless hotel hallway where something knocks with Bell's voice; then a staff-only laundry with faceless
  housekeeping, a spare uniform with the tag "BELL #2", the very tall Manager, and his office wall of guest photos —
  Bell was Guest #1 (2019), and Pixel's photo says "TRAINEE — start: tomorrow". Chase back to the lift, Bell's confession,
  and an avatar item that cannot be removed.
- Voices: Kokoro TTS — Pixel `am_puck`, Bell `bm_fable`, the Knocker `bm_fable` (slowed/pitched), the Manager `bm_george` (slowed, pitched down).
- Everything is original (three.js blocky world, synthesized music/SFX). Same pipeline as `episode_elevator/`.

Rebuild: `build_vo.py` → `build_timeline.py` → render `film.html` with `render_film.mjs`
(copy `three.module.js` from `RicksClips_Skill_V1.1/templates/threejs_film/vendor/`) → `build_audio.py` → `assemble.sh`.

v2 look & sound: rendered through an EffectComposer (GTAO ambient occlusion, soft bloom, room-environment reflections),
rounded parts on characters and props, glossier floors. VO is denoised (`noisereduce`), noise-based SFX replaced with
tonal ones, and the master uses a limiter + 13 kHz low-pass instead of soft clipping (no hiss).
Needs three.js r165 addons in `src/jsm/` (copy `examples/jsm` from the `three@0.165.0` npm package).
