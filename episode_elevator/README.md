# I Rode an Elevator That Goes Nowhere — full episode (EN)

`I_Rode_An_Elevator_That_Goes_Nowhere_EN.mp4` — 5:14, 1280×720, 30 fps, −14 LUFS.

- Story: Pixel finds a hotel game with 12 visits and a lift with buttons "1" and "?". Floors: the looping office,
  the giant kitchen (Big Cook), the ballroom of faceless dancers (musical statues), the silent library (The Listener), the mirror hall (Other Pixel), back to the lobby (guest book with every name crossed out but his),
  twist ending with a new button "2".
- Voices: Kokoro TTS — Pixel `am_puck`, Bell `bm_fable`, the Cook `am_onyx` (pitched down), Other Pixel `am_puck` (pitched down).
  WAVs in `vo/`. Script: `SCRIPT_EN.md` (the voiced lines are in `src/build_vo.py`).
- Everything is original: blocky game-style world and characters built in three.js, no real game assets/logos.
  Music and SFX are synthesized in `src/build_audio.py`.

Rebuild: `build_vo.py` → `build_timeline.py` → render `film.html` with `render_film.mjs`
(copy `three.module.js` from `RicksClips_Skill_V1.1/templates/threejs_film/vendor/`) → `build_audio.py` → `assemble.sh`.

v2 look & sound: same upgrade as the Floor 2 episode — EffectComposer (GTAO ambient occlusion, soft bloom,
room-environment reflections), rounded parts, glossier floors; denoised VO, tonal SFX instead of noise bursts,
limiter + 13 kHz low-pass master. Needs three.js r165 addons in `src/jsm/` (from the `three@0.165.0` npm package).
