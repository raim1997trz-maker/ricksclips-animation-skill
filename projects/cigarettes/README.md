# Cigarettes: "What if you lived when everyone smoked?"

RicksClips-style short, 61 s, 1080x1920, built fully locally (Blender bpy EEVEE plates + vector2d puppets + Piper voice + synthesized SFX and a 1950s swing bed).
Educational, not glamorizing: fictional brand SMOOTH-O; it ends with Earl quitting and jogging.
Running gag: Earl never gets to light up (matches die, a smoke cloud eats his head, his wig flies off, his helmet catches fire, he tries to smoke inside an oxygen mask, he tries to light the DOUBT leaflet).

Pipeline (same as projects/egypt):
1. `python3 voice.py 0.88` -> voice.wav, `python3 timeline.py` -> timeline.json
2. `world/render_all.sh` -> plates (res 75 / 24 samples) + gears animation for scene 3
3. `bash chars/build.sh` (assembles chars/acting_cig.mjs from _head + _props + _acts1 + _acts2), `python3 comp.py puppets` (cast = sheet_cig.mjs)
4. `python3 audio_cig.py` -> mix.wav; `finish.sh` -> comp, concat, 540p copy, measurements

## vs Rick (cam_track.py / grade_metrics.py)

| metric | Cigarettes | Rick (3 refs) |
|---|---|---|
| move % | 74.3 | 53-95 |
| hold % | 5.1 | 1-11 |
| speed median | 5.23 | 2.4-14 |
| moves / 10 s | 10.5 | 5.4-15 |
| quiet push-in active % | 62.6 | 61-88 |
| quiet push-in share % | 76.2 | 85-95 |
| saturation mean | .524 | .47-.63 |
| lit chroma C* p50 | 34.9 | 28-45 |
| luma mean | .382 | .23-.37 |
| corner / centre | .589 | .32-.54 |

Open points: slightly too bright and the vignette is weaker than Rick's (corner/centre .59); the push-in share is a bit low.

## Detail pass ("the video looks murky")

The first cut was soft: plates rendered at 75 % (891 px wide) and then the camera zoomed in 1.1-1.6x, so pixels were stretched ~1.7x; puppets were drawn for the small canvas too.
Fix: plates at 150 % (1782x3168) with 48 samples, shallower depth of field (f/11 instead of f/5.6), comp canvas 1.5x (CIG_SCALE in cig_jobs.py, puppets drawn 1.5x bigger),
a light unsharp mask on output and CRF 15. Laplacian sharpness on the same frame: 375 -> 804. Camera and colour metrics are unchanged.
