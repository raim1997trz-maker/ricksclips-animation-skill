# Ancient Rome "regular guy" short (pipeline v3)
60 s vertical explainer, 11 scenes of 4–7.5 s with action chains. Everything local and free.
Result: `media/rome_regular_guy_small.mp4` (preview 540x960; the original 1080x1920 is rebuilt by the scripts).

Build order (needs the everest pipeline at /home/user/everest_build for blender_look, relight, gfx, rig_local, audio SFX):
```
python3 voice.py && python3 timeline.py
cd world && ./render_all.sh            # plates (res 75, 24 samples) + 3D prop anim (res 45, 8 samples), one scene per process
cd .. && python3 comp.py puppets       # 2D puppet frames from chars/acting_rome.mjs (pts = 3D prop points in rig coords)
python3 comp.py                        # parts/NN.mp4: puppets in plates, camera, transitions, subtitles
python3 audio_rome.py                  # SFX on the acting beats + lyre music + ducked voice
ffmpeg -f concat -safe 0 -i parts/list.txt -i mix.wav -c:v copy -c:a aac -shortest rome_regular_guy.mp4
```
## What is new vs Everest
- `rome_jobs.py`: every named 3D prop point is converted to each figure's rig coords; `'@name'` = other figures (hand-overs).
- Acting supports `shift` (move the whole figure, e.g. climbing stairs), `hide`, `front` (FX in world coords), sitting and lying.
- Camera: a new framing every 1.3 s with 0.6 s eased moves. Measured (cam_track): move 48.6 %, speed p50 1.77, 7.3 moves / 10 s (Rick: 53–95 %, 2.4–14, 5.4–15). The first slow-push version measured move 5 %.
- Check composition with a contact sheet of puppets over low-res plates BEFORE the final render (found overlaps in 1, 6, 8, a column through Marcus in 10).
## Known weak spots
Characters still read a bit large and stiff in places; the 3D steam reads as blue bubbles; the slop blobs are simple discs; latrine legs are hidden by the bench front.
