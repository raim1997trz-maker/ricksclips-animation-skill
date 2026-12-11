"""RELIGHT PASS: make the 2D RicksClips characters belong to the 3D background.
- key light (direction + colour) and ambient estimated from the background itself
- cel shading on the side away from the light, scene tint, rim light on the light side
- contact shadow under the feet + cast shadow along the light direction (only on ground, never on sky)
- feet sunk a little into the snow, haze / depth-of-field matched to the background around the character
Every function returns QC metrics so stage_compose can verify the pass (rule R7)."""
import functools
import numpy as np, cv2
from PIL import Image, ImageFilter

BACKLIT = {'golden', 'dawn'}


def estimate(big, sky, light):
    """big: RGB PIL (canvas size). returns dict(pos=(x,y), col=(r,g,b) 0..1, amb=(r,g,b) 0..1, strength)"""
    a = np.asarray(big.resize((big.width // 4, big.height // 4))).astype(np.float32) / 255.0
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
    h, w = lum.shape
    sm = cv2.resize(sky.astype(np.uint8), (w, h)) > 0
    region = sm if sm.mean() > 0.03 else np.zeros_like(sm)
    if not region.any():
        region[: h // 2] = True
    lb = cv2.GaussianBlur(lum, (0, 0), 6)
    vals = lb[region]
    thr = np.quantile(vals, 0.995)
    ys, xs = np.nonzero(region & (lb >= thr))
    sx, sy = float(xs.mean()) * 4, float(ys.mean()) * 4
    hi = a[region & (lb >= np.quantile(vals, 0.98))].mean(0)
    col = hi / max(1e-3, hi.max())
    amb = a[h // 2:].reshape(-1, 3).mean(0)
    amb = amb / max(1e-3, amb.max())
    contrast = float(np.clip((thr - np.median(lum)) * 2.2, 0.25, 1.0))
    if light in ('night', 'storm'):
        contrast *= 0.7
    return dict(pos=(sx, sy), col=tuple(col), amb=tuple(amb), strength=contrast, backlit=light in BACKLIT)


def _shift(m, dx, dy):
    M = np.float32([[1, 0, dx], [0, 1, dy]])
    return cv2.warpAffine(m, M, (m.shape[1], m.shape[0]), flags=cv2.INTER_LINEAR, borderValue=0)


def relight_char(ch, L, center, height_px, boost=1.0):
    """ch: RGBA PIL layer (canvas size), L: estimate(), center: (x,y) body centre. returns new layer + metrics"""
    arr = np.asarray(ch).astype(np.float32) / 255.0
    rgb, al = arr[..., :3], arr[..., 3]
    lum0 = rgb @ np.array([0.299, 0.587, 0.114], np.float32) + 1e-3
    if al.max() == 0:
        return ch, {}
    lx, ly = L['pos'][0] - center[0], L['pos'][1] - center[1]
    n = max(1e-3, np.hypot(lx, ly))
    lx, ly = lx / n, ly / n
    # cinematic key: keep a lateral component so the crescent reads on the side, not only under the chin
    if abs(lx) < 0.55:
        sgn = np.sign(lx) if abs(lx) > 0.02 else (1.0 if L['pos'][0] > center[0] else -1.0)
        lx, ly = 0.55 * sgn, -0.835
    if L['backlit']:
        ly = min(ly, -0.2)
    st = L['strength']
    col = np.array(L['col'], np.float32)
    amb = np.array(L['amb'], np.float32)
    # 1) scene tint: the whole character is lit by the scene's key colour
    rgb = rgb * (0.78 + 0.22 * col)
    # 2) cel shade (crescent on the side away from the light): silhouette pixels that have no neighbour toward the light
    d = 0.045 * height_px
    toward = _shift(al, -lx * d, -ly * d)          # alpha seen from the light side
    shade = np.clip(al - toward, 0, 1)
    shade = cv2.GaussianBlur(shade, (0, 0), max(0.8, d * 0.06))
    if L['backlit']:
        shade = np.maximum(shade, 0.9 * al)        # backlit: the front of the body is in its own shadow
    sh_col = (0.38 + 0.2 * amb) if L['backlit'] else (0.42 + 0.22 * amb)   # cool ambient fill in the shadows
    k = np.clip(((0.6 * st + 0.3) if not L['backlit'] else 0.7) * boost, 0, 0.95) * shade
    rgb = rgb * (1 - k[..., None]) + rgb * sh_col * k[..., None]
    # 3) rim light on the light-facing edge
    r = max(1.5, 0.008 * height_px)
    rim = np.clip(al - _shift(al, lx * r, ly * r), 0, 1)
    rim = cv2.GaussianBlur(rim, (0, 0), r * 0.5) * al
    rim_k = 1.0 if L['backlit'] else min(1.0, 0.55 * st * boost)
    if L['backlit']:   # backlight wraps around both sides
        rim2 = np.clip(al - _shift(al, -lx * r, ly * r), 0, 1)
        rim = np.maximum(rim, cv2.GaussianBlur(rim2, (0, 0), r * 0.5) * al)
    rgb = rgb + (col * 1.05 - rgb) * (rim * rim_k)[..., None]
    out = np.dstack([np.clip(rgb, 0, 1), al])
    lay = Image.fromarray((out * 255).astype(np.uint8), 'RGBA')
    # metrics: shaded vs lit side luminance inside the silhouette
    lumn = np.clip(rgb, 0, 1) @ np.array([0.299, 0.587, 0.114], np.float32)
    m_sh = (shade > 0.5) & (al > 0.9)
    m_lit = (shade < 0.05) & (al > 0.9)
    if L['backlit']:   # backlit: body (in shadow) vs the glowing rim
        m_sh = (rim < 0.05) & (al > 0.9)
        m_lit = (rim > 0.3) & (al > 0.9)
    metr = dict(light_dir=(round(float(lx), 2), round(float(ly), 2)),
                # albedo-independent: how much the relight darkened the shadow side relative to the lit side
                shade_ratio=round(float((lumn / lum0)[m_sh].mean() / max(1e-3, (lumn / lum0)[m_lit].mean())) if m_sh.any() and m_lit.any() else 1.0, 3),
                shade_px=int(m_sh.sum()), rim_px=int((rim > 0.3).sum()), backlit=L['backlit'], boost=round(boost, 2))
    return lay, metr


def ground_shadows(canvas_size, ch, foot, height_px, L, sky_big):
    """returns RGBA multiply layer (dark) for contact + cast shadow. ch: char alpha layer."""
    W, H = canvas_size
    al = np.asarray(ch)[..., 3].astype(np.float32) / 255.0
    fx, fy = foot
    lx = L['pos'][0] - fx
    shadow = np.zeros((H, W), np.float32)
    # cast shadow: flip the silhouette at the feet and lay it on the ground away from the light
    if L['backlit']:
        squash, shear = 0.75, -0.15 * np.sign(lx)        # long shadow toward the camera
        sgn = 1.0
    else:
        squash = 0.32 if abs(L['pos'][1] - fy) > 0.3 * H else 0.5
        shear = -np.sign(lx) * (0.9 + 0.6 * min(1, abs(lx) / W))
        sgn = 1.0
    # y' = fy + (fy - y)*squash ; x' = x + shear*(fy - y)*squash
    M = np.float32([[1, -shear * squash, shear * squash * fy], [0, -squash * sgn, fy * (1 + squash * sgn)]])
    cast = cv2.warpAffine(al, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)
    dist = np.clip((np.arange(H)[:, None] - fy) / max(1, height_px * squash), 0, 1)
    cast_soft = cv2.GaussianBlur(cast, (0, 0), max(1.5, height_px * 0.012))
    cast = cast_soft * (0.55 - 0.3 * dist) * (0.7 + 0.3 * L['strength'])
    shadow = np.maximum(shadow, cast)
    # contact shadow: tight dark ellipse where the soles touch the snow
    cs = np.zeros((H, W), np.float32)
    rx, ry = int(height_px * 0.17), max(3, int(height_px * 0.018))
    cv2.ellipse(cs, (int(fx), int(fy)), (rx, ry), 0, 0, 360, 1.0, -1)
    cs = cv2.GaussianBlur(cs, (0, 0), max(1.5, ry * 0.7)) * 0.9
    shadow = np.maximum(shadow, cs)
    shadow *= (1 - sky_big.astype(np.float32))           # never on the sky
    shadow *= (1 - al)                                    # not over the character itself
    amb = np.array(L['amb'], np.float32)
    tint = (0.04 + 0.10 * amb * np.array([0.8, 0.9, 1.15]))   # dark, cool, scene-tinted shadow colour
    rgba = np.zeros((H, W, 4), np.float32)
    rgba[..., :3] = np.clip(tint, 0, 1)
    rgba[..., 3] = np.clip(shadow, 0, 0.9)
    return Image.fromarray((rgba * 255).astype(np.uint8), 'RGBA')


def sink_feet(ch, foot, height_px):
    """fade the last ~1.2% of the height so the soles sit IN the snow, not on top of it"""
    a = np.asarray(ch).copy()
    fy = int(foot[1])
    depth = max(2, int(0.012 * height_px))
    y0 = max(0, fy - depth)
    for y in range(y0, min(a.shape[0], fy + 6)):
        k = np.clip((fy - y) / depth, 0, 1)
        a[y, ..., 3] = (a[y, ..., 3] * k).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def match_focus_haze(ch, big, box, depth_val, light):
    """blur + haze the character like the background around it (shallow DOF, atmospheric perspective)"""
    x0, y0, x1, y1 = [int(v) for v in box]
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(big.width, x1), min(big.height, y1)
    g = np.asarray(big.crop((x0, y0, x1, y1)).convert('L')).astype(np.float32)
    sharp = float(cv2.Laplacian(g, cv2.CV_32F).var()) if g.size > 100 else 200.0
    sigma = float(np.clip((60.0 - sharp) / 25.0, 0, 2.4))
    if sigma > 0.3:
        ch = ch.filter(ImageFilter.GaussianBlur(sigma))
    haze = float(np.clip((0.45 - depth_val) * 0.5, 0, 0.22))
    if light in ('storm',):
        haze += 0.05
    if haze > 0.01:
        a = np.asarray(ch).astype(np.float32)
        ref = np.asarray(big.crop((x0, y0, x1, y1))).reshape(-1, 3).astype(np.float32).mean(0)
        a[..., :3] = a[..., :3] * (1 - haze) + ref * haze
        ch = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
    return ch, dict(bg_sharpness=round(sharp, 1), dof_sigma=round(sigma, 2), haze=round(haze, 3))
