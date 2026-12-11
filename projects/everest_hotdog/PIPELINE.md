# Everest hot dog stand: pipeline and lessons for the next videos

A 60-second vertical (9:16) English animated explainer Short, "If you opened a hot dog stand on top of Everest".
Everything is local and free: Blender (pip `bpy` 5.3, EEVEE headless), Node + Playwright (2D RicksClips characters), Python (compositing), Piper TTS (voice), ffmpeg.
Result: `media/everest_hotdog_short.mp4` (compressed copy; the original is 1080x1920, 58.7 s).

## User's rules (they apply to every video)
- Before spending credits (Picsart, ElevenLabs, etc.), state the approximate cost and wait for a "да". By default do everything for free with local tools.
- Style: RicksClips "at the level of his style, not his level of detail". Characters must move and interact with objects, not stand like a slide.
- Subtitles: Montserrat ExtraBold, white with a dark outline, about 35% from the bottom, 1–3 words at a time.

## Layout
| File | What it does |
|---|---|
| `lines.py`, `shots.py` | Voiceover text split by shot; the shot list (light, camera, characters, sfx) |
| `voice.py` | Piper TTS `en_US-ryan-high.onnx` → `voice.wav` + `voice_timing.json` (download the model separately) |
| `world/world.py`, `props.py`, `props2.py` | Procedural 3D world (summit, cloud sea, cart, barometer, explosion…) |
| `world/shots3d.py` | Builds the scene for each shot and renders plates. Flags: `--nochars` (plate without characters + anchors + id/depth pass), `--idonly`, `--anim` (frames of 3D-animated props, `ANIM_FPS=8`), `--anchors-only` |
| `world/grade_all.py`, `blender_look/` | Colour grade per light preset |
| `chars/acting.mjs` | **Acting**: a pose function `ACT['shot:job'](t)` for each character in a shot (hands, held props, face) |
| `chars/anim.mjs`, `rig_local.mjs` | Renders the 2D puppet frames (Playwright) → `chars/anim/<id>/NNNN.png + meta.json` |
| `puppets.py` | Composites puppets into the 3D plate: relight, shadows, occlusion by depth, **world ink lines** from the id/depth pass, grade |
| `render.py` | Virtual camera (always moving), 8-frame dissolves and whips between shots, snow, flashes, subtitles → `parts/NN.mp4` |
| `audio.py` | SFX + music + ducking under the voice → `mix.wav` |

Build order:
```
python3 voice.py
cd world && python3 shots3d.py --shots 1,3,... --res 75 --samples 24 --out plates_nc --nochars     # one shot per process (OOM!)
python3 shots3d.py --shots 2,6,... --res 75 --samples 1 --out plates_nc --nochars --idonly
ANIM_FPS=8 python3 shots3d.py --shots 22 --res 45 --samples 8 --out plates_anim --anim
cd .. && python3 puppets.py render && python3 render.py && python3 audio.py
ffmpeg -f concat -safe 0 -i parts/list.txt -i mix.wav -c:v copy -c:a aac -shortest out.mp4
```
The 3D plates (about 2 GB) are not stored in this repo: they are rebuilt by the scripts.
Hardcoded `/tmp/claude-0/...` paths in `voice.py`, `qc.py`, `stage_bg.py`, `puppets.py` (test output) need to be replaced with your own.

## Blender 5 quirks (cost a lot of time)
- The Z pass is NOT saved to multilayer EXR. Depth is done with `view_layer.material_override` (emission, Raw view, 16-bit RGBA PNG): **R = object id (ObjectInfo.Random), G = depth/100, A = 0 for the sky**. Read it with `cv2.IMREAD_UNCHANGED` (PIL truncates it to 8 bit).
- One Blender process for 25 shots runs out of memory (OOM). Render one shot per process and write the log after every shot.
- 3D animation is expensive: about 80 s per frame at res 60 with other jobs running, about 35 s per frame at res 45 / 8 samples. Use 8 fps for prop shots, which is enough.
- Emission above about 1.5 reads as flat pink/red. In a fireball, put the core toward the camera and the red rim only around and behind it.
- Particles/steam flying toward the camera instantly cover the frame: check the camera direction and limit the scale.

## Comparison with Rick (tools/measure from the skill)
| Metric | v1 | v2 (this version) | Rick |
|---|---|---|---|
| hard cuts per 10 s | 6.6 | 1.0 | 0.4 |
| camera settled, % | 61 | 33 | 32 |
| camera speed p50 | 1.7 | 2.7 | 4.1 |
| ink coverage | 15.7 | 27 | 40.7 |
| cine_look | 1 FAIL / 4 WARN | 0 FAIL / 5 WARN | — |
Still behind: surface detail (0.34 vs ≥0.5), sky brighter than the ground (1.01 vs ≥1.1), glints, no dark scene, characters still too large in frame.

## Main lesson for the next video
**Not 40 shots of 1.5 s, but 10–12 scenes of 4–8 s, each with a chain of actions.**
In 1.5 s a character manages one gesture. Rick has whole chains in one shot: walked in → took it → cooked → handed it over → the other one took it → bit → reacted, while the second character always does something too.
So the script is written straight away as scenes with actions, and the voice goes over the top of them:
- the characters' hands go to the real screen coordinates of the 3D props (from Blender: `anchors()` + props);
- the held prop appears / changes in the hand at the moment of contact (sausage in the tongs → into the bun → into the climber's hand → bitten off);
- walking in and out of frame (`cycle()` in acting.mjs);
- the plot fact is shown through action, not only by the voice.
