"""scene cut points (middle of the pause between scenes) + 1-3 word subtitle chunks timed by characters"""
import json, re
from lines import LINES
T = json.load(open('voice_timing.json'))['timing']
END = round(T[-1][1] + 2.1, 2)
sc = {}
for (a, b), (txt, s, *_) in zip(T, LINES):
    sc.setdefault(s, [a, b]); sc[s][1] = b
ids = sorted(sc); segs = []
for i, s in enumerate(ids):
    t0 = 0.0 if i == 0 else round((sc[ids[i - 1]][1] + sc[s][0]) / 2, 3)
    t1 = END if i == len(ids) - 1 else round((sc[s][1] + sc[ids[i + 1]][0]) / 2, 3)
    segs.append([s, t0, t1])
subs = []
for (a, b), (txt, s, *_) in zip(T, LINES):
    words = txt.split(); chunks = []; cur = []
    for w in words:
        cur.append(w)
        if len(cur) == 3 or re.search(r'[,.:?!]$', w) or (len(cur) == 2 and len(' '.join(cur)) > 14):
            chunks.append(' '.join(cur)); cur = []
    if cur: chunks.append(' '.join(cur))
    tot = sum(len(c) + 2 for c in chunks); t = a
    for c in chunks:
        d = (b - a) * (len(c) + 2) / tot; subs.append([round(t, 3), round(t + d, 3), c]); t += d
json.dump(dict(segs=segs, total=END, subs=subs), open('timeline.json', 'w'), indent=1)
print(END, [(s, round(b - a, 2)) for s, a, b in segs])
