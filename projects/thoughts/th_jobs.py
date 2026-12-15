"""Puppet jobs for the bubble wrap short: one per (scene, character) from the 3D plate logs.
pts are converted to each figure's rig coords: rx = (px - fx)/k, ry = (py - fy)/k + G; '@name' -> [x, y, k_other/k_self]."""
import json, glob, os, sys
G = 1010
SCALE = float(os.environ.get('CIG_SCALE', '1.5'))     # comp canvas = 2112x1188 * SCALE (logs are in 2112x1188 units)
RIG_H = dict(hank=975, earl=952, rider1=975, rider2=975, rider3=996, rider4=975, courier=996)
HEIGHT_M = dict(hank=1.75, earl=1.72, rider1=1.78, rider2=1.66, rider3=1.74, rider4=1.64, courier=1.76)


def logs(d):
    out = {}
    for f in sorted(glob.glob(os.path.join(d, 'log_*.json')), key=os.path.getmtime):
        for k, v in json.load(open(f)).items():
            for a in v['anchors'].values():
                a['feet'] = [c * SCALE for c in a['feet']]; a['h_px'] *= SCALE
            v['pts'] = {n: (None if p is None else [p[0] * SCALE, p[1] * SCALE]) for n, p in (v.get('pts') or {}).items()}
            out[int(k)] = v
    return out


def segs():
    return {s: (a, b) for s, a, b in json.load(open('/home/user/thoughts_build/timeline.json'))['segs']}


def jobs(plates, fps=30, pad=0.0, only=None):
    L, S, out = logs(plates), segs(), []
    for sid, lg in sorted(L.items()):
        if only and sid not in only:
            continue
        A = lg['anchors']; ks = {}
        for job, a in A.items():
            who = job.split('_', 1)[1]; ks[who] = a['h_px'] / RIG_H[who]
        for job, a in A.items():
            who = job.split('_', 1)[1]; k = ks[who]; fx, fy = a['feet']; pts = {}
            for n, p in (lg.get('pts') or {}).items():
                if p is None:
                    continue
                q = [round((p[0] - fx) / k, 1), round((p[1] - fy) / k + G, 1)]
                if n.startswith('@'):
                    q.append(round(ks.get(n[1:], k) / k, 4))
                pts[n] = q
            a0, b0 = S[sid]
            out.append(dict(key='%d:%s' % (sid, job), id='a%02d_%s' % (sid, who), who=who, dur=round(b0 - a0 + pad, 3), fps=fps, k=round(k, 4),
                            strokeK=round(max(.12, min(1, 2.4 * SCALE / (6 * k))), 3), pts=pts, rpm=round(RIG_H[who] / HEIGHT_M.get(who, 1.72), 1)))
    return out


if __name__ == '__main__':
    plates, outp, fps = sys.argv[1], sys.argv[2], int(sys.argv[3])
    only = set(map(int, sys.argv[4].split(','))) if len(sys.argv) > 4 else None
    js = jobs(plates, fps, only=only); json.dump(js, open(outp, 'w')); print(len(js), 'jobs')
