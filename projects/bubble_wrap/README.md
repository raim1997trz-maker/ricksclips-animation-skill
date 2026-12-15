# What if you invented Bubble Wrap? (RicksClips style, 56 s, 9:16)

Running gag: Earl can't stop popping bubbles at the wrong moment; in 2015 the iBubble won't pop (tragedy); finale — Bubble Wrap Appreciation Day, he pops everything.

## New in this project: GAME LOOK 3D world (`world/gamelook.py`)
- Stylised game-art materials: wood planks, glossy floor tiles, bricks with mortar, striped wallpaper with wainscot, carpet, grass; clean colour with baked-style contact AO (no blotchy noise).
- Bevel on every mesh (chunky highlighted edges), soft sun, camera-side soft box + rim light, window sun shafts (thin air volume — hidden in the depth pass!).
- Set dressing: shelves with jars/boxes, posters, plants, curtains, sills, pipes, oil drum, tyres, filing cabinet, clock, balloons, lamp posts, picket fence.
- Final ffmpeg grade on top of comp for bright game plates: `eq=gamma=0.8:contrast=1.08:saturation=1.45,vignette=angle=PI/7,unsharp=3:3:0.3`.

## Pipeline
voice.py 0.97 -> timeline.py -> world/render_all.sh (res 150, 48 samples, f/11) -> comp.py puppets -> audio_bubble.py -> finish.sh (+ final grade) .

## Measurements vs Rick
| metric | ours | Rick |
|---|---|---|
| move % | 78.8 | 53–95 |
| hold % | 2.2 | 1–11 |
| moves / 10 s | 10.4 | 5.4–15 |
| speed median | 5.8 | 2.4–14 |
| push-in active % | 69.3 | 61–88 |
| push-in share % | 80.9 | 85–95 (low) |
| luma | .379 | .23–.37 (slightly high) |
| saturation | .558 | .47–.63 |
| litC p50 | 17.1 | 28–45 (low) |
| corner/centre | .393 | .32–.54 |

Lessons: a volume object must be hidden in the depth pass or every puppet gets occluded; bright game plates need a darker grade than the 3D-painted look.
