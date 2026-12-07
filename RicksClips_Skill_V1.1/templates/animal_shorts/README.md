# animal_shorts: "So, you're a …" second-person animal Shorts

A small kit for the 2nd-person animal explainer format: a narrator tells the viewer what life is like as a
shark, an orca, a tiger and so on. It builds the same parts as the main kit: a real three.js 3D world
(light, fog, haze, bubbles), flat 2D cast cards standing in it, a planned camera per line, and Rick-style captions
(bold white, black outline, 1–2 words, 3.9 % of the frame height, baseline 71.5 %).
It was built because the castkit library only has people, and these films need animal heroes.

## Files
| file | what |
|---|---|
| `animals.js` | cast drawn in code, redrawn every frame (blink, expressions): shark (+ baby, old Greenland, great white), orca (+ salmon hat, grandma), tiger (+ crown), lion, spider (+ walking, female), horse (+ bow, bridle, dark), fish, cat, deer, seal, fly, people (man, girl, cowboy, chef, elder, scientist, sailor, two suits) |
| `engine.js` | worlds (ocean, reef, deep, beach, ice, lab, burst, forest, jungle, river, savanna, forum, space/DNA, meadow_night, sky, room, romance, steppe, steppe_night, steppe_dusk, desert, sea_surface), cast acts, props, camera, captions. `frame(t)` is deterministic |
| `render.mjs` | headless Chromium (SwiftShader), frames piped to ffmpeg with the voice, giving an H.264 + AAC 720×1280 30 fps MP4 |

## Episode layout
```
episodes/<slug>/
  beats.mjs          one beat per voice line: { w, shot, cast:[{k,x,s,ex,act,flip}], props:[{e|t,x,y,s,a,n,at}] }
  voice/voice.wav    narration
  voice/lines.json   { duration, lines:[{text,s,e}] }: the line timings; captions are spread over each line by letters
  out/<slug>.mp4     the film
  out/storyboard.jpg one still per line
```
World and cast carry over from the previous beat. `shot` is one of wide, med, close, xclose, low, high, vwide, top.
The camera fits every cast member into the 9:16 frame and scales its framing to the cast size. Props are kept
inside the frame.
Expressions: smug, happy, shock, sad, angry, sleep, dead, love, dizzy, sly, proud, scared.
Acts: hop, shake, shiver, upside, lie, enterL/R, exitL/R, swimby, float, rise, fly, fall, pop, grow, shrink, spin, dance, squash,
fade, ghost, wobble, bigbelly, sleep, run, flyoff.
Prop motions: rain, float, orbit, swim/swimL, spin, shake, fall, rise, burst, row, grid, throw.

## Commands
```bash
cd templates/animal_shorts
ln -sfn /path/to/node_modules node_modules     # any node_modules that has playwright (or: npm i playwright)
node render.mjs ../../episodes/<slug>                      # full film -> out/<slug>.mp4
node render.mjs ../../episodes/<slug> --stills 1,10.5,30   # check stills
node render.mjs ../../episodes/<slug> --from 0 --to 8 --out /tmp/hook.mp4
```
Speed on a 4-core CPU with no GPU: about 0.14 s per frame, so a 2-minute film takes about 9 minutes.

## Voice
The English voice was made offline with Kokoro-82M (`kokoro-onnx`, voice `am_puck`, speed 1.05), one line at a time.
Each line gets a 0.22 s pause after a full stop and 0.1 s after a comma. That gives `lines.json` with exact line times.
For the house voice, re-voice each line with `tools/fish_tts.py` and rebuild `lines.json` from the same lines.

## Known limits (honest)
- Props are emoji sprites (Noto Color Emoji) plus drawn labels. That is fast and readable, but not Hard Rule No. 2
  "ultra detailed". Hero objects are the next thing to model properly.
- The cast cards have no walk cycles or lip sync. They act with whole-card moves and face changes.
- There is no Blender look pass, no grade and no music or SFX bed. The mix is voice only.
