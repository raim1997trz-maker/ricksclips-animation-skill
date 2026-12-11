# PBR Court film — «Жёны Вайнсберга»

A 60 s vertical cartoon short in the **PBR (Court)** look: a real-light 3D world (HDRI image-based light, a shadowing
sun, bevelled masonry, dense grass, ambient occlusion, depth of field, bloom) with flat 2D character cards lit by the
scene. Built with three.js inside Remotion, from the `court` template of the `cartoon-3d-short` skill
([fahniazz/claude-shorts-skills](https://github.com/fahniazz/claude-shorts-skills), MIT — see
`LICENSE-court-template-MIT.txt`).

Story: Weinsberg, 1140. King Conrad III lets the women of the surrendered fortress leave with whatever they can carry
on their shoulders, and they carry out their husbands. Script and fact sources: `stories/weinsberg/`.

## What is here

```
src/videos/court/Weinsberg.tsx   the film: 13 shots timed to the narration, cast, camera, grade
src/videos/court/Court.tsx       the template's original 4 s look test (two shots, two characters)
src/videos/court/*.ts            world (set, HDRI, sun, grass), cards, toon character drawing, lens blur
src/sandboxes/{weinsberg,court}  Remotion entry points
scripts/w-stills.mjs             test stills:  node scripts/w-stills.mjs out/stills 0.4 63,892 '{"noAudio":true}'
scripts/w-render.mjs             full render:  node scripts/w-render.mjs out/weinsberg.mp4 0.75 3
stories/weinsberg/               SCRIPT.md (approved script), sources.md (one row per fact)
vo/text.txt, vo/lines.json       narration text and per-line timings (seconds) used for the shot table
public/weinsberg/voice.wav       narration (free Piper TTS voice ru_RU-ruslan-medium)
public/court/sky8k.jpg           sky dome picture
tools/make_hdr.py                procedural partly-cloudy HDRI (stands in for the Poly Haven one)
tools/stt.py                     word timings / take check with faster-whisper
previews/                        the 4 s Court example and contact sheets from the look rounds
```

## Run it

```bash
cd pbr_court_film
npm install
# the HDRI used for lighting is not committed (8 MB, regenerable):
python3 tools/make_hdr.py public/court/src/kloofendal_48d_partly_cloudy_puresky_2k.hdr 2048
# (or download the real CC0 one from Poly Haven under that same file name)
export CHROME_PATH=/path/to/chrome REMOTION_GL=angle   # REMOTION_GL=swangle on a machine without a GPU
node scripts/w-stills.mjs out/stills 0.5 63,892,1292 '{"noAudio":true}'
node scripts/w-render.mjs out/weinsberg.mp4 1 1       # 1080x1920, one tab; the scale must give whole pixels
```

**Render with concurrency 1.** With several browser tabs (concurrency > 1) the software-GL renderer sometimes captures
a frame before the post-processing chain has finished, and about one frame in five comes out tiled and broken (the
video flickers). One tab gives clean frames at about the same speed. `scripts/w-chunks.sh` renders the film in six
parts this way (each part ~27 min), skipping parts that already exist.

Without a GPU a frame takes several seconds; the whole film is about 3 hours at 810x1440 on 4 CPU cores.

## Notes

- Narration was planned with ElevenLabs; the account ran out of credits, so a free local Piper voice was used. To
  replace it, put a new `public/weinsberg/voice.wav` and update the shot frame ranges in `Weinsberg.tsx` from new
  per-line timings.
- The real Poly Haven HDRI could not be downloaded from the build container (network policy), so the sky and its
  lighting come from `tools/make_hdr.py`.
