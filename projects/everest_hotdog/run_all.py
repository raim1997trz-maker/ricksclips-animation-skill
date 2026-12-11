"""Full automatic pipeline:
  1. backgrounds (SDXL-Turbo) + QC R1-R4, auto-regenerate on failure
  2. compose (3D bg + text on detected objects + flat 2D characters) + QC R5-R6
     -> shots whose background caused a failure are regenerated with new seeds and fixed prompts (up to 2 rounds)
  3. render + audio + final mux
Usage: python3 run_all.py [--skip-bg]"""
import json, os, subprocess, sys

def run(cmd, env=None):
    print('>>', ' '.join(cmd), flush=True)
    subprocess.run(cmd, check=True, env={**os.environ, **(env or {})})

if '--skip-bg' not in sys.argv:
    run(['python3', 'stage_bg.py'])
for rnd in range(3):
    for f in ('bg/seg_cache.pkl', 'bg/place_cache.pkl'):
        if os.path.exists(f): os.remove(f)
    run(['python3', 'stage_compose.py'])
    rep = json.load(open('qc_report.json'))
    from shots import SHOTS
    by = {s['id']: s for s in SHOTS}
    redo = set()
    for sid, r in rep.items():
        sid = int(sid)
        bgfix = r['bg_fails'] or any(f.startswith('R6') or 'not on ground' in f or 'pot not found' in f or 'ground line' in f
                                     for f in r['fails'])
        if bgfix:
            base = sid
            while 'reuse' in by[base]: base = by[base]['reuse']
            redo.add(base)
    print('round', rnd, 'background redo:', sorted(redo), flush=True)
    if not redo or rnd == 2:
        break
    run(['python3', 'stage_bg.py'] + [str(i) for i in sorted(redo)], env={'SEED_SHIFT': str(5000 * (rnd + 1))})
run(['python3', 'fallback.py'])
for f in ('bg/seg_cache.pkl', 'bg/place_cache.pkl'):
    if os.path.exists(f): os.remove(f)
run(['python3', 'stage_compose.py'])
run(['python3', 'render.py'])
run(['python3', 'audio.py'])
run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'parts/list.txt', '-i', 'mix.wav',
     '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', 'everest_hotdog_short.mp4'])
print('DONE')
