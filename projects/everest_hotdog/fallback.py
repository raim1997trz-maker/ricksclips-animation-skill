"""R6 fallback: shots whose in-scene text has no detected board get a verified board from another shot,
re-graded to their own light. Writes overrides.json."""
import json
from shots import SHOTS
by = {s['id']: s for s in SHOTS}
rep = json.load(open('qc_report.json'))
donor = None
for s in SHOTS:   # first original shot with a clean, verified sign
    r = rep[str(s['id'])]
    if 'reuse' not in s and s.get('signs') and not r['fails'] and not r['bg_fails'] and 'sign' in s['signs'][0]['target']:
        donor = s; break
ov = json.load(open('overrides.json')) if __import__('os').path.exists('overrides.json') else {}
for sid, r in rep.items():
    if any(f.startswith('R6') for f in r['fails']) and donor:
        s = by[int(sid)]
        ov[sid] = dict(reuse=donor['id'], grade=s['light'] if s['light'] != donor['light'] else None,
                       signs=[dict(sg, target=donor['signs'][0]['target']) for sg in s['signs']], must=[])
        print('fallback board for shot', sid, '<- shot', donor['id'])
json.dump(ov, open('overrides.json', 'w'), indent=1)
