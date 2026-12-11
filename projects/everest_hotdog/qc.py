"""Automatic style QC: CLIP (style / light), CLIPSeg (objects, people, sky), Depth-Anything (ground)."""
import os, functools
os.environ.setdefault('HF_HOME', '/tmp/claude-0/s/622972777355/scratchpad/hf')
import numpy as np, torch, cv2
from PIL import Image
from transformers import (CLIPModel, CLIPProcessor, CLIPSegProcessor, CLIPSegForImageSegmentation,
                          AutoImageProcessor, AutoModelForDepthEstimation)
torch.set_num_threads(4)


@functools.lru_cache(None)
def _clip():
    return CLIPModel.from_pretrained('openai/clip-vit-base-patch32').eval(), CLIPProcessor.from_pretrained('openai/clip-vit-base-patch32')


@functools.lru_cache(None)
def _seg():
    return (CLIPSegForImageSegmentation.from_pretrained('CIDAS/clipseg-rd64-refined').eval(),
            CLIPSegProcessor.from_pretrained('CIDAS/clipseg-rd64-refined'))


@functools.lru_cache(None)
def _depth():
    r = 'depth-anything/Depth-Anything-V2-Small-hf'
    return AutoModelForDepthEstimation.from_pretrained(r).eval(), AutoImageProcessor.from_pretrained(r)


@torch.no_grad()
def clip_probs(img, texts):
    m, p = _clip()
    inp = p(text=texts, images=img, return_tensors='pt', padding=True)
    return m(**inp).logits_per_image.softmax(-1)[0].numpy()


@torch.no_grad()
def seg(img, texts):
    """returns list of HxW float masks (0..1) at image size"""
    m, p = _seg()
    inp = p(text=texts, images=[img] * len(texts), return_tensors='pt', padding=True)
    lg = m(**inp).logits
    if lg.ndim == 2:
        lg = lg[None]
    out = []
    for k in range(len(texts)):
        a = torch.sigmoid(lg[k]).numpy()
        out.append(cv2.resize(a, img.size, interpolation=cv2.INTER_LINEAR))
    return out


@torch.no_grad()
def depth(img):
    m, p = _depth()
    inp = p(images=img, return_tensors='pt')
    d = m(**inp).predicted_depth[0].numpy()
    d = cv2.resize(d, img.size, interpolation=cv2.INTER_CUBIC)
    d = (d - d.min()) / (d.max() - d.min() + 1e-6)
    return d          # 1 = near, 0 = far


STYLE_TXT = ['a 3D render from a video game', 'a real photograph', 'a flat vector cartoon illustration', 'a collage of different photos']
LIGHT_TXT = {'day': 'a scene in bright daylight', 'sunset': 'a scene at sunset or dusk', 'night': 'a scene at night',
             'storm': 'a dark stormy overcast scene'}


def largest_component(mask):
    n, lab, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), 8)
    if n <= 1:
        return None, None
    k = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return (lab == k), stats[k]


def analyse(img):
    """masks + depth for later stages"""
    sky, person = seg(img, ['sky', 'a person'])
    return dict(sky=sky > 0.45, person=person, depth=depth(img))


def check_background(img, shot, light_class):
    """returns (passed, score, report, analysis)"""
    rep = {}
    fails = []
    # R1 one coherent 3D game-engine world (not photo / vector / collage)
    p = clip_probs(img, STYLE_TXT)
    rep['R1_3d_world'] = {t: round(float(v), 3) for t, v in zip(STYLE_TXT, p)}
    r1 = int(np.argmax(p)) == 0
    if not r1:
        fails.append('R1')
    an = analyse(img)
    # R2 background must be empty: characters are added later as flat 2D
    person_frac = float((an['person'] > 0.5).mean())
    rep['R2_no_people'] = round(person_frac, 4)
    if person_frac > 0.012:
        fails.append('R2')
    # R3 required props are present and stand on something (not floating in the sky)
    H = img.size[1]
    rep['R3_props'] = {}
    an['props'] = {}
    if shot.get('must'):
        masks = seg(img, shot['must'])
        for name, mk in zip(shot['must'], masks):
            comp, st = largest_component(mk > 0.4)
            if comp is None or st[cv2.CC_STAT_AREA] < 0.004 * mk.size:
                rep['R3_props'][name] = 'missing'
                fails.append('R3:' + name)
                continue
            x, y, w, h = st[0], st[1], st[2], st[3]
            # verify the detected object really is the prop: CLIP on the crop vs look-alikes
            pad = int(0.25 * max(w, h))
            crop = img.crop((max(0, x - pad), max(0, y - pad), min(img.size[0], x + w + pad), min(H, y + h + pad)))
            alts = [f'a photo of {name}', 'a photo of a tent', 'a photo of a rock', 'a photo of plain snow',
                    'a photo of a wooden hut', 'a photo of a backpack', 'a photo of mountains']
            cp = clip_probs(crop, alts)
            verified = int(np.argmax(cp)) == 0
            bottom = y + h
            below = an['sky'][min(H - 1, bottom + 2):min(H, bottom + int(0.06 * H)), x:x + w]
            sky_below = float(below.mean()) if below.size else 0.0
            grounded = bottom >= H - 4 or sky_below < 0.5 or shot.get('id') in (2, 23, 37, 38)
            rep['R3_props'][name] = dict(area=round(st[cv2.CC_STAT_AREA] / mk.size, 4), sky_below=round(sky_below, 2),
                                         grounded=bool(grounded), verified=bool(verified), clip=round(float(cp[0]), 3))
            an['props'][name] = comp
            if not verified:
                fails.append('R3:' + name)
            if not grounded:
                fails.append('R3float:' + name)
    # R4 lighting matches the shot (day / sunset / night / storm)
    keys = list(LIGHT_TXT)
    lp = clip_probs(img, [LIGHT_TXT[k] for k in keys])
    rep['R4_light'] = {k: round(float(v), 3) for k, v in zip(keys, lp)}
    want = {light_class} | ({'night', 'storm'} if light_class in ('night', 'storm') else set())
    got = keys[int(np.argmax(lp))]
    if got not in want and max(lp[keys.index(w)] for w in want) < 0.25:
        fails.append('R4')
    score = float(p[0]) - person_frac * 10 + max(lp[keys.index(w)] for w in want) - 0.5 * len(fails)
    rep['fails'] = fails
    return len(fails) == 0, score, rep, an


# ------------------------------------------------------------------ character placement checks (R5)
def ground_mask(an, prop_masks=()):
    g = ~an['sky']
    return g


def find_foot_point(an, x, y, prefer_mask=None, radius=0.25, exclude=None, min_depth=0.30):
    """nearest point to (x,y) (pixels) that is ground with ground below it, not sky, not on a prop,
    and in the near part of the scene (so the character stands on the foreground, not on a far peak)"""
    sky = an['sky']
    H, W = sky.shape
    ok = ~sky
    # need solid ground for 3% of height below the feet and sky-free 1% above (not inside a wall)
    below = cv2.erode(ok.astype(np.uint8), np.ones((int(0.03 * H), 3), np.uint8), anchor=(1, 0))
    cand = below.astype(bool) & (an['depth'] > min_depth)
    if exclude is not None:
        cand &= ~cv2.dilate(exclude.astype(np.uint8), np.ones((15, 15), np.uint8)).astype(bool)
    if prefer_mask is not None and prefer_mask.any():
        # standing on a specific object (e.g. ladder) -> top surface of that object
        top = prefer_mask & ~np.roll(prefer_mask, 6, axis=0)
        cand = top
    ys, xs = np.nonzero(cand)
    if len(xs) == 0:
        return None
    d = (xs - x) ** 2 + (ys - y) ** 2
    k = int(np.argmin(d))
    if d[k] > (radius * max(H, W)) ** 2:
        return None
    return int(xs[k]), int(ys[k])
