# Defaults for every new short (agreed after the cigarettes video)

Quality ("no murky video"), take from projects/cigarettes:
- 3D plates: `--res 150 --samples 48` (canvas 1782x3168); prop animation `--res 100 --samples 16`
- camera depth of field: f/11 (not 5.6), backgrounds must stay readable
- comp canvas 1.5x: `SCALE = 1.5` in <name>_jobs.py (logs scaled on load, strokeK uses 2.4*SCALE); comp.py: `CW, CH = 1188*S, 2112*S`, handheld/shake amplitudes * S
- output: UnsharpMask(radius 1.6, 60 %, threshold 2) in view(); x264 CRF 15; share copy CRF 20 preset slow; send the full 1080x1920, not only the 540p preview
- preview checks stay cheap: res 20 / 4 samples plates, 4 fps puppet contact sheets

Style: RicksClips; Montserrat ExtraBold subtitles, white with dark outline, at 65 % height, 1-3 words; second character always active; running gag; punch() grade; compare with Rick via cam_track.py and grade_metrics.py.
Costs: everything local and free; ask before spending any credits.
