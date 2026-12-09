# Тизер 10 сек — «День 1: трава — это лава»

- `minecraft_style_teaser_10s.mp4` — готовое видео (1280×720, 30 fps, без звука).
- `src/index.html` — сцена на three.js (оригинальный блочный мир и персонаж «Блоки»), `window.renderAt(t)` рисует кадр по времени.
- `src/render.mjs` — рендер 300 кадров через Playwright в `frames/`.

Повторить:
```bash
cp RicksClips_Skill_V1.1/templates/threejs_film/vendor/three.module.js teaser_out/src/
cd teaser_out/src && NODE_PATH=$(npm root -g) node render.mjs
ffmpeg -framerate 30 -i frames/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 ../minecraft_style_teaser_10s.mp4
```

# Тизер 10 сек — «Обби, которое врёт» (стиль Roblox-обби)

- `roblox_style_obby_teaser_10s.mp4` — 1280×720, 30 fps, без звука. Оригинальный аватар и мир, без логотипов и ассетов Roblox.
- `src_obby/` — сцена и рендер, собирается так же, как выше.

# Хук 18,5 сек — «I Got Stuck in a Game That Was Shut Down Forever» (EN)

- `shut_down_game_hook_EN.mp4` — 1280×720, 30 fps, английская озвучка (ElevenLabs, голос PJ) + звуковые эффекты, субтитры по словам.
- `src_shutdown/` — сцена, рендер и исходная озвучка `voiceover_en.mp3` (в видео со сдвигом +1,0 с).
