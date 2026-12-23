"""Thumbnails: one large real car, dark cinematic background, 2 to 4 words."""
import cv2, numpy as np, skia
from agents.common import CFG, MODELS, ROOT, download, ep_dir, load, log, out_dir, save
from agents.video_editor import graphics as g


def cutout(path):
    """Foreground mask from a free local matting model (ISNet)."""
    import onnxruntime as ort
    m = MODELS / CFG["models"]["matting"]["file"]
    if not m.exists():
        download(CFG["models"]["matting"]["urls"][0], m)
    im = cv2.imread(str(path)); h, w = im.shape[:2]
    x = cv2.resize(im, (1024, 1024))[:, :, ::-1].astype(np.float32) / 255 - .5
    s = ort.InferenceSession(str(m), providers=["CPUExecutionProvider"])
    y = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0].squeeze()
    y = (y - y.min()) / (y.max() - y.min() + 1e-6)
    return im, cv2.resize(y, (w, h), interpolation=cv2.INTER_CUBIC).clip(0, 1).copy()


def make(ep, spec, dst):
    W, H = 1280, 720
    im, a = cutout(ROOT / "assets/images" / ep / spec["asset"])
    for poly in spec.get("erase", []):                      # stray objects: polygons in fractions of the photograph
        cv2.fillPoly(a, [np.int32([[x * a.shape[1], y * a.shape[0]] for x, y in poly])], 0)
    if spec.get("crop"):
        x0, y0, x1, y1 = spec["crop"]; h, w = a.shape
        s = np.s_[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]; im, a = im[s], a[s]
    a = np.where(a < .12, 0, a)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a > .4).astype(np.uint8))   # keep the car, drop stray objects
    if n > 1:
        k = 1 + np.argmax(st[1:, 4]); keep = cv2.dilate((lab == k).astype(np.uint8), np.ones((9, 9))); a = a * keep
    ys, xs = np.where(a > .3); box = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; im, a = im[box], a[box]
    f = im.astype(np.float32) / 255
    f = np.clip((f - .5) * 1.22 + .5 + spec.get("lift", .03), 0, 1)
    gr = (f @ np.array([.114, .587, .299], np.float32))[..., None]; f = gr + (f - gr) * 1.15
    rgba = np.dstack([f[:, :, ::-1] * a[..., None], a]); rgba = (rgba.clip(0, 1) * 255).astype(np.uint8)
    car = skia.Image.fromarray(np.ascontiguousarray(rgba), colorType=skia.kRGBA_8888_ColorType, alphaType=skia.kPremul_AlphaType) if hasattr(skia, "kPremul_AlphaType") else skia.Image.fromarray(np.ascontiguousarray(rgba))
    sf = skia.Surface(W, H); c = sf.getCanvas(); c.clear(0xFF07080A)
    col = spec.get("glow", g.RED)
    cw = spec.get("car_width", 1080); ch = cw * car.height() / car.width()
    x, y = spec.get("x", W / 2) - cw / 2, spec.get("floor", 672) - ch
    c.drawPaint(skia.Paint(Shader=skia.GradientShader.MakeRadial(center=(x + cw / 2, y + ch * .45), radius=720, colors=[col, (col & 0xFFFFFF) | 0x55000000, 0x00000000], positions=[0, .42, 1])))
    c.drawRect(skia.Rect.MakeXYWH(0, y + ch - 26, W, H), skia.Paint(Shader=skia.GradientShader.MakeLinear(points=[(0, y + ch - 26), (0, H)], colors=[0x0015161A, 0xE0101116, 0xFF040405], positions=[0, .45, 1])))
    c.drawOval(skia.Rect.MakeXYWH(x + cw * .04, y + ch - 34, cw * .92, 54), g.paint(0xFF000000, .9, blur=16))
    r = skia.Rect.MakeXYWH(x, y, cw, ch)
    S = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
    halo = skia.Paint(ImageFilter=skia.ImageFilters.DropShadowOnly(0, 0, 14, 14, 0x90FFF1D8)); c.drawImageRect(car, r, S, halo)
    c.drawImageRect(car, r, S)
    c.drawPaint(skia.Paint(Shader=skia.GradientShader.MakeLinear(points=[(0, 0), (0, 330)], colors=[0xC0000000, 0x00000000])))
    size = 210
    while g.tw(spec["text"], "headb", size, 4) > 1190:
        size -= 4
    g.text(c, spec["text"], W / 2, spec.get("ty", 52 + size * .82), "headb", size, 0xFFFFFFFF, "c", 1, 4, shadow=18)
    if spec.get("tag"):
        w = g.tw(spec["tag"], "headb", 62, 2) + 52
        X, Y = spec.get("tag_xy", [W - w - 44, 590]); c.save(); c.translate(X + w / 2, Y + 42); c.rotate(-4)
        c.drawRect(skia.Rect.MakeXYWH(-w / 2, -46, w, 92), g.paint(g.RED)); g.text(c, spec["tag"], 0, 24, "headb", 62, 0xFFFFFFFF, "c", 1, 2); c.restore()
    out = cv2.cvtColor(np.array(sf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)), cv2.COLOR_RGBA2BGR)
    cv2.imwrite(str(dst), out, [cv2.IMWRITE_JPEG_QUALITY, 93])


def run(ep):
    M, A = load(ep_dir(ep) / "meta.json"), load(ep_dir(ep) / "assets.json")
    specs = M.get("thumbnails")
    if not specs:
        cand = sorted((n for n, a in A.items() if M["thumbnail_tag"] in a["tags"] and not a.get("rejected")), key=lambda n: (-A[n].get("quality", 0), -A[n]["w"]))
        specs = [{"asset": cand[i % len(cand)], "text": t, "glow": c} for i, (t, c) in enumerate(zip(M["thumbnail_text"], (g.RED, 0xFFB9772A)))]
    for i, s in enumerate(specs, 1):
        make(ep, s, out_dir(ep) / f"thumbnail_{i:02d}.jpg")
        (ROOT / "thumbnails" / f"{ep}_{i:02d}.jpg").write_bytes((out_dir(ep) / f"thumbnail_{i:02d}.jpg").read_bytes())
    save(ep_dir(ep) / "thumb_assets.json", [s["asset"] for s in specs])
    log(ep, "thumbnail", f"{len(specs)} thumbnails")
