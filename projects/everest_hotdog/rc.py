"""RicksClips characters for the Everest short: per-shot render jobs (who / face / view / dir / pose / prop),
rendering through chars/render_chars.mjs, and loading of the PNGs with foot anchors."""
import json, os, subprocess, functools, hashlib
from PIL import Image
from shots import SHOTS

OUT = 'chars/out'
CH = 2112
RIG_H = 960.0          # approx rig units from the head top to the soles (used for stroke scaling only)

WHO = {'hero': 'hero', 'officer': 'sheriff', 'nerd': 'nerd', 'sherpa': 'sherpa'}
COAT = {'climber_blue': '#3f72c4', 'climber_green': '#3c9a5a', 'climber_yellow': '#e0b52c',
        'climber_purple': '#8a55c4', 'climber_pink': '#e06a9e'}
FACE = {'smug': 'sideeye', 'deadpan': 'standard', 'sad': 'tired', 'cry': 'wail', 'bite': 'delight',
        'surprised': 'jawdrop', 'laugh': 'hysterical', 'angry': None}
POSE = {'grill': 'grill', 'give': 'give', 'take': 'take', 'shrug': 'shrug', 'slap': 'slap', 'point': 'point',
        'tongs': 'tongs', 'cross': 'cross', 'up': 'flail'}
PROP = {'cash': 'cash', 'ketchup': 'ketchup', 'frozen_dog': 'frozen_dog', 'hotdog_mouth': 'hotdog_mouth', 'floppy': 'floppy'}

# hand-directed staging per shot (view/dir/face overrides) so nobody stands lined up facing the camera
STAGE = {
    (1, 0): dict(view='34', dir=1),
    (3, 0): dict(view='34', dir=-1, face='sad'), (3, 1): dict(view='front', face='sad'), (3, 2): dict(view='34', dir=1, face='sad'), (3, 3): dict(view='front', face='sad'),
    (4, 0): dict(view='front'),
    (5, 0): dict(view='34', dir=1),
    (7, 0): dict(view='34', dir=-1),
    (8, 0): dict(view='back'),
    (11, 0): dict(view='34', dir=1), (11, 1): dict(view='34', dir=-1),
    (12, 0): dict(view='34', dir=1),
    (13, 0): dict(view='34', dir=-1),
    (15, 0): dict(view='34', dir=-1),
    (16, 0): dict(view='front'),
    (17, 0): dict(view='34', dir=1, alt=dict(face='sus', at=0.5)),
    (18, 0): dict(view='front'),
    (20, 0): dict(view='34', dir=1),
    (21, 0): dict(view='34', dir=1), (21, 1): dict(view='34', dir=-1, alt=dict(face='ko', at='flash')),
    (24, 0): dict(view='34', dir=1, face='terrified'),
    (25, 0): dict(view='side', dir=-1, pose='point'),
    (26, 0): dict(view='34', dir=-1),
    (32, 0): dict(view='34', dir=1, face='bruh'),
    (35, 0): dict(view='front', alt=dict(who='sheriff_calm', at=0.55)),
    (37, 0): dict(view='side', dir=1, face='scream', pose='flail'),
    (39, 0): dict(view='34', dir=-1),
    (40, 0): dict(view='front'),
}


def stroke_k(h):
    """thin dark-brown outline: ~3 canvas px whatever the character size (contour strokes are ~6 rig units)"""
    px_per_unit = h * CH / RIG_H
    return max(0.12, min(1.0, 2.4 / (6.0 * px_per_unit)))


def job_for(shot, i, c):
    who = c['who']
    if who in ('sausages_towels', 'sausage_cucumber'):
        return [dict(id=f"s{shot['id']:02d}_{i}", kind='sausage', variant='towel' if who == 'sausages_towels' else 'cucumber', strokeK=0.45 if who == 'sausages_towels' else 0.28)]
    if who not in WHO and who not in COAT:
        return None
    st = STAGE.get((shot['id'], i), {})
    j = dict(id=f"s{shot['id']:02d}_{i}", who=WHO.get(who, 'climber'), view=st.get('view', '34'),
             dir=st.get('dir', 1 if c.get('x', 0.5) < 0.5 else -1), strokeK=round(stroke_k(c['h']), 3))
    if who in COAT:
        j['coat'] = COAT[who]
    f = st.get('face') or FACE.get(c.get('expr', 'deadpan'))
    if f:
        j['face'] = f
    arms = c.get('arms', ('down', 'down'))
    pose = st.get('pose') or POSE.get(arms[0]) or POSE.get(arms[1])
    if pose:
        j['pose'] = pose
    if c.get('item') in PROP:
        j['prop'] = PROP[c['item']]
    if c.get('bag'):
        j['back'] = 'bag'
        if c.get('tag'):
            j['prop2'] = 'tag_day11'
    jobs = [j]
    if st.get('alt'):
        a = dict(j, id=j['id'] + '_alt', np=False)
        a.update({k: v for k, v in st['alt'].items() if k in ('face', 'who')})
        if 'who' in st['alt']:
            a.pop('face', None)
        jobs.append(a)
    return jobs


def all_jobs():
    jobs = []
    for s in SHOTS:
        for i, c in enumerate(s.get('chars', [])):
            js = job_for(s, i, c)
            if js:
                jobs += js
    return jobs


def ensure_rendered(force=False):
    jobs = all_jobs()
    key = hashlib.md5((json.dumps(jobs, sort_keys=True) + open('chars/render_chars.mjs').read()).encode()).hexdigest()
    stamp = os.path.join(OUT, 'stamp.txt')
    if not force and os.path.exists(stamp) and open(stamp).read() == key:
        return
    os.makedirs(OUT, exist_ok=True)
    json.dump(jobs, open('chars/jobs.json', 'w'), indent=1)
    subprocess.run(['node', 'chars/render_chars.mjs', 'chars/jobs.json', OUT], check=True)
    open(stamp, 'w').write(key)


@functools.lru_cache(None)
def meta():
    return json.load(open(os.path.join(OUT, 'meta.json')))


@functools.lru_cache(None)
def load(job_id, height_px):
    """RGBA image scaled so that the rig's head-top-to-sole height == height_px; returns (img, foot_xy, head_c, head_r)"""
    m = meta()[job_id]
    im = Image.open(m['file']).convert('RGBA')
    rig_h = m['ground'] - (m['headY'] - m['headR'])
    k = height_px / rig_h / m['scale']       # canvas px per screenshot px
    W, H = im.size
    im = im.resize((max(1, int(W * k)), max(1, int(H * k))), Image.LANCZOS)
    u = m['scale'] * k                       # canvas px per rig unit
    foot = (m['cx'] * u, (m['ground'] + m['yoff']) * u)
    head = (m['cx'] * u, (m['headY'] + m['yoff']) * u)
    return im, foot, head, m['headR'] * u


def has(job_id):
    return job_id in meta()
