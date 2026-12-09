# I Got Stuck in a Game That Was Shut Down Forever — full episode (EN)

**Current version: `I_Got_Stuck_In_A_Game_That_Was_Shut_Down_Forever_EN_v2.mp4`** — 4:29, 1280×720, 30 fps, −14 LUFS.

What changed in v2:
- Voices: all lines are re-voiced with the open neural TTS **Kokoro** (Pixel = `am_puck`, Nova = `af_heart`),
  no robotic voices anymore. WAVs are in `vo_kokoro/`.
- World: a full "Sunny Town" built from plastic studded parts — a plaza with fountain, pizza / coffee / ice-cream /
  pet shops, apartments, two streets of houses with yards, fences, mailboxes and cars, a park with pond and playground,
  gas station, fire station, bus stop, traffic lights, billboards, an obby tower and a tycoon factory in the background.
  The other locations (edge of the map, school ruins with lockers and desks, water tower district, teleporter lab,
  old levels, last door, bedroom) are richer too.
- Characters: blocky game avatars with clothes (Pixel's orange hoodie with a lightning logo, cap and backpack;
  Nova's purple jacket with a star), name tags above heads, frozen NPC shopkeepers.
- Game UI: loading screen, player list, chat, server-deletion timer.
- The hook is now part of the film (loading screen → town flyover → players logging out → server deletion).

All visuals are original (no real game logos, avatars or UI copied). Music and SFX are synthesized in code.

Rebuild (sources in `src_v2/`): `build_vo2.py` (needs `pip install kokoro-onnx` + model files) → `build_timeline2.py`
→ render `film2.html` with `render_film.mjs` (copy `three.module.js` from
`RicksClips_Skill_V1.1/templates/threejs_film/vendor/`) → `build_audio2.py` → `assemble2.sh`.

The first version (v1, robotic voices, simpler world) sources remain in `src/`, `vo/`, `vo_final/`.
