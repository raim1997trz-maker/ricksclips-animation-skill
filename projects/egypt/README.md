# Egypt: "What if you were an Egyptian pyramid worker?"

RicksClips-style short, 59 s, 1080x1920, built fully locally (Blender bpy EEVEE plates + vector2d puppets + Piper voice + synthesized SFX/music).

Pipeline (same as projects/rome):
1. `python3 voice.py 0.92` -> voice.wav, `python3 timeline.py` -> timeline.json (subs, scene segments)
2. `world/render_all.sh` -> plates (res 75 / 24 samples) + prop animation for scenes 2, 5, 11 (flood, wet sand, sliding sledge)
3. `python3 comp.py puppets` -> puppet frames (chars/acting_egypt.mjs, cast = sheet_egypt.mjs)
4. `python3 comp.py` -> parts/NN.mp4, `python3 audio_egypt.py` -> mix.wav, then ffmpeg concat (see finish.sh)

Camera vs Rick (cam_track.py, cam_track.json):

| metric | Egypt | Rick (3 refs) |
|---|---|---|
| move % | 73.5 | 53-95 |
| hold % | 5.7 | 1-11 |
| speed median | 5.11 | 2.4-14 |
| moves / 10 s | 9.35 | 5.4-15 |
| quiet push-in active % | 67.5 | 61-88 |
| quiet push-in share % | 75.5 | 85-95 |
| hard cuts | 0 | 0 |

Fixes made after comparing with RicksClips: subtitles auto-shrink to fit the width, flood only to the ankles,
top-down night room so the sleepers read, livelier camera (1.1 s framings, bigger moves, continuous push-in).

## Colour vs Rick (grade_metrics.py, grade.json)

The first cut was pale (raw 3D desert + soft film grade). Added `punch()` in comp.py: vibrance, darker mids, deeper blacks, strong vignette, tuned per light preset.

| metric | before | after | Rick (3 refs) |
|---|---|---|---|
| HSV saturation mean | 0.28 | 0.45 | 0.47-0.63 |
| lit chroma C* p50 | 17.7 | 35.7 | 28-45 |
| luma mean | 0.56 | 0.46 | 0.23-0.37 |
| corner / centre | 0.77 | 0.56 | 0.32-0.54 |
| black point | 28,17,20 | 1,0,1 | 4-22 |
