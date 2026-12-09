# 8 Creatures That Aren't In The Game... Yet

Compilation episode (~5:48). Pixel finds an unpublished "Creature Test Place": a gray hub with eight glowing doors and a bestiary. Each door shows one original creature and its survival rule:

1. The Loading Man — comes closer every time you lag. Don't move.
2. Copypaste — copies your friend half a second late. Ask for the secret word.
3. The Hollow Noob — asks for help; whoever says yes turns hollow. Ignore him.
4. Mr. Patch — the update itself; fixes bugs, all bugs. Play fair.
5. The Spectator — an eye behind the clouds; at 10 spectators it takes someone. Don't be boring.
6. Glitchmouth — eats sound. Stay quiet.
7. The Last Admin — runs commands on random players. Find who gave him admin.
8. Shelly from Spawn — cute pet turtle that grows. Never feed her.

Twist: page nine is PixelPlayz — "in testing, release date: tomorrow".

Same pipeline as the v2 elevator episodes: three.js r165 with GTAO + bloom + environment reflections, rounded blocky geometry, Kokoro TTS voices (denoised), synthesized SFX/music with soft limiter.

- `src/build_film.py` assembles `film.html` from `p_*.txt`, `sets.js`, `scenes.js`, `sc.js`.
- `src/render_film.mjs` renders frames with Playwright; `src/assemble.sh` muxes with `full_mix.wav` from `build_audio.py`.
