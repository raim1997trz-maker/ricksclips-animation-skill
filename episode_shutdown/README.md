# I Got Stuck in a Game That Was Shut Down Forever — full episode (EN)

- `I_Got_Stuck_In_A_Game_That_Was_Shut_Down_Forever_EN.mp4` — 4:32, 1280×720, 30 fps, −14 LUFS.
- Voices: hook, “empty city” and the first two meeting lines are ElevenLabs (Pixel = PJ, Nova = Emma);
  the rest is local MBROLA/espeak-ng (credits ran out). Lines that can be re-voiced later are listed in `SCRIPT_EN.md`.
- Music and sound effects are synthesized in `src/build_audio.py` (no third-party samples).

Rebuild: `src/build_vo.py` → `src/build_timeline.py` → render `src/film.html` with `src/render_film.mjs`
(copy `three.module.js` from `RicksClips_Skill_V1.1/templates/threejs_film/vendor/`) → `src/build_audio.py` → `src/assemble.sh`.
To swap in better voices: replace the `vo_final/<id>.wav` file, rerun build_timeline, render, audio, assemble.
