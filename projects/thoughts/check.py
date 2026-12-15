"""quick acting check: puppets at a few fractions of each scene over the preview plates (no relight) -> contact sheet"""
import os, sys, json, subprocess
from PIL import Image, ImageDraw
import th_jobs as RJ
G = 1010; NC = 'world/prev'; OUT = '/tmp/claude-0/s/622972777355/scratchpad/chk'
sids = [int(x) for x in sys.argv[1].split(',')]; fr = [float(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '.15,.5,.85').split(',')]
os.environ['CIG_SCALE'] = '1.0'
RJ.SCALE = 1.0
js = RJ.jobs(NC, 30, only=set(sids)); L = RJ.logs(NC); tiles = []
by = {}
for j in js:
    by.setdefault(j['dur'], []).append(j)
procs = []
for dur, jj in by.items():
    ts = ','.join(str(round(f * dur, 3)) for f in fr); pth = OUT + '_jobs_%d.json' % len(procs); json.dump(jj, open(pth, 'w'))
    procs.append(subprocess.Popen(['node', 'chars/anim_thoughts.mjs', pth, OUT], env={**os.environ, 'CHECK': ts}, stdout=subprocess.DEVNULL))
for p in procs:
    p.wait()
for sid in sids:
    plate = Image.open(os.path.join(NC, '%02d.png' % sid)).convert('RGBA'); sc = plate.width / 2112
    for i, f in enumerate(fr):
        im = plate.copy(); lg = L[sid]
        chars = sorted(lg['anchors'].items(), key=lambda kv: -kv[1]['dist'])
        for job, a in chars:
            who = job.split('_', 1)[1]; d = os.path.join(OUT, 'a%02d_%s' % (sid, who)); meta = json.load(open(os.path.join(d, 'meta.json')))
            k = meta['k']; ox, oy = meta['frames'][i]; p = Image.open(os.path.join(d, '%04d.png' % i)).convert('RGBA')
            p = p.resize((max(1, int(p.width * sc)), max(1, int(p.height * sc))))
            fx, fy = a['feet']; X, Y = int((fx + ox * k) * sc), int((fy + (oy - G) * k) * sc)
            if X >= im.width or Y >= im.height or X + p.width <= 0 or Y + p.height <= 0:
                print('OFFSCREEN', sid, who, X, Y); continue
            im.alpha_composite(p, (max(0, X), max(0, Y)), (max(0, -X), max(0, -Y)))
        ImageDraw.Draw(im).text((10, 10), '%d @ %.2f' % (sid, f), fill=(255, 255, 0))
        tiles.append(im.convert('RGB'))
W, H = tiles[0].size; n = len(fr)
c = Image.new('RGB', (W * n, H * len(sids)))
for i, t in enumerate(tiles):
    c.paste(t, ((i % n) * W, (i // n) * H))
c.save(OUT + '_sheet.jpg', quality=85); print(OUT + '_sheet.jpg', c.size)
