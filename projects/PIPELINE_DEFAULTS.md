# Defaults for every new short (agreed after the cigarettes video)

Quality ("no murky video"), take from projects/cigarettes:
- 3D plates: `--res 150 --samples 48` (canvas 1782x3168); prop animation `--res 100 --samples 16`
- camera depth of field: f/11 (not 5.6), backgrounds must stay readable
- comp canvas 1.5x: `SCALE = 1.5` in <name>_jobs.py (logs scaled on load, strokeK uses 2.4*SCALE); comp.py: `CW, CH = 1188*S, 2112*S`, handheld/shake amplitudes * S
- output: UnsharpMask(radius 1.6, 60 %, threshold 2) in view(); x264 CRF 15; share copy CRF 20 preset slow; send the full 1080x1920, not only the 540p preview
- preview checks stay cheap: res 20 / 4 samples plates, 4 fps puppet contact sheets

Style: RicksClips; Montserrat ExtraBold subtitles, white with dark outline, at 65 % height, 1-3 words; second character always active; running gag; punch() grade; compare with Rick via cam_track.py and grade_metrics.py.
Costs: everything local and free; ask before spending any credits.

## Added later (user feedback)
- Brightness: normal, NOT dark ("Без тёмной картинки") — comp.py RICK_Y targets day .47 / interior .44, exposure clip (.55, 2.2), see projects/pirates/comp.py.
- Scripts in Rick's pattern: open on the strange act, mocker quote (+3 semitones), escalation, "You see," at 60-85 %, biggest reveal as last line looping to frame 1.
- MORE ACTION ("Больше экшен сцен"): at least half the shots are action beats — chases (runners crossing frame, shift over time), falls / slapstick hits with ko face + stars, throws and catches, things breaking/flying, vehicles or animals bursting through. Every shot changes something physical, not just faces and pointing. Camera: whip pans between shots, hit-shake on impacts, speed lines (SPEED), more cuts (shots 2.5-4 s). Talking-head shots (two characters standing, only gestures) max 1-2 per video.
- NATURAL MOTION ("естественные движения при ходьбе, когда сидит, падает, берёт, пользуется"): no pose pops.
  Walking = real walk() cycles (also running, dancing steps); falls = anticipation (tip the other way, arms fly up) -> gravity ease-in -> impact bounce -> settle (FALLN);
  impacts squash; jumps get a crouch first (preJump); getting up goes lying -> sitting -> standing; objects are reached for, grabbed, lifted (hand keyframes HK), caught out of the air,
  and USED (sip from the cup, hammer the skate on the raised foot, saw the violin bow); skating uses alternating push strides (STRIDE). See projects/roller_skates/chars/_acts.mjs.
