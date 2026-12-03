# location reference sheet: reference tile (left) + 4 rendered angles per location; one row per location
import json, sys, os
from PIL import Image, ImageDraw
st, out, rows = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
fr = json.load(open('../work/episodes/env1910_test/frames.json'))
REF = {'l1': '01_london_street', 'l2': '02_dressing_room', 'l3': '03_telegraph_office', 'l4': '04_railway_station', 'l5': '05_train_interior', 'l6': '06_naval_harbour', 'l7': '07_dreadnought_exterior', 'l8': '08_warship_deck', 'l9': '09_engine_room'}
H = 420; S = None; y = 0
tiles = []
for lid in rows:
    ref = Image.open('ref/%s.png' % REF[lid]).convert('RGB'); ref = ref.resize((int(ref.width * H / ref.height), H))
    shots = [k for k in fr if k.startswith(lid + '_')]
    ims = [ref]
    for k in shots:
        im = Image.open(os.path.join(st, 'f_%05d.png' % fr[k])).convert('RGB'); im = im.resize((int(im.width * H / im.height), H)); d = ImageDraw.Draw(im); d.rectangle((0, 0, 120, 18), fill='black'); d.text((4, 3), k, fill='yellow'); ims.append(im)
    tiles.append(ims)
Wt = max(sum(i.width for i in r) + 8 * len(r) for r in tiles)
S = Image.new('RGB', (Wt, len(tiles) * (H + 8)), '#111')
for r, ims in enumerate(tiles):
    x = 0
    for im in ims: S.paste(im, (x, r * (H + 8))); x += im.width + 8
S.save(out, quality=88); print(S.size)
