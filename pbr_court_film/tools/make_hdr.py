# Procedural partly-cloudy sky as a Radiance RGBE .hdr (RLE scanlines), equirectangular.
# usage: python make_hdr.py out.hdr WIDTH
import sys, numpy as np

out, W = sys.argv[1], int(sys.argv[2]); H = W // 2
rng = np.random.default_rng(7)

def noise(shape, cells):
    g = rng.random((cells[0] + 1, cells[1] + 1))
    y = np.linspace(0, cells[0], shape[0], endpoint=False); x = np.linspace(0, cells[1], shape[1], endpoint=False)
    yi, xi = y.astype(int), x.astype(int); fy, fx = y - yi, x - xi
    fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
    xi2 = (xi + 1) % cells[1]
    a = g[yi][:, xi]; b = g[yi][:, xi2]; c = g[yi + 1][:, xi]; d = g[yi + 1][:, xi2]
    fy = fy[:, None]; fx = fx[None, :]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

v = (np.arange(H) + 0.5) / H; u = (np.arange(W) + 0.5) / W
theta = v[:, None] * np.pi                     # 0 = zenith
phi = u[None, :] * 2 * np.pi
dy = np.cos(theta); dx = np.sin(theta) * np.cos(phi); dz = np.sin(theta) * np.sin(phi)
dy = np.broadcast_to(dy, (H, W)).copy(); elev = np.clip(dy, 0, 1)

zen = np.array([0.18, 0.36, 0.85]); hor = np.array([0.78, 0.86, 0.98])
t = (1 - elev) ** 3
sky = (zen[None, None] * (1 - t[..., None]) + hor[None, None] * t[..., None]) * 1.6
# sun: elevation 38 deg, azimuth 0.62*2pi
se, sa = np.radians(38), 0.62 * 2 * np.pi
sv = np.array([np.cos(se) * np.cos(sa), np.sin(se), np.cos(se) * np.sin(sa)])
cosg = np.clip(dx * sv[0] + dy * sv[1] + dz * sv[2], -1, 1)
sky += np.array([1.0, 0.9, 0.75])[None, None] * (0.9 * np.exp((cosg - 1) * 12) + 2.5 * np.exp((cosg - 1) * 120))[..., None]

# clouds (fbm), only above the horizon, flattened toward it
n = sum(noise((H, W), (4 * 2 ** k, 8 * 2 ** k)) / 2 ** k for k in range(5)) / 1.94
cov = np.clip((n - 0.52) * 4.0, 0, 1) * np.clip(dy * 4, 0, 1)
cloud = np.array([1.0, 0.99, 0.97]) * (1.3 + 1.8 * np.clip(cosg, 0, 1) ** 4)[..., None] * (0.75 + 0.25 * n[..., None])
sky = sky * (1 - cov[..., None] * 0.9) + cloud * cov[..., None] * 0.9

# below the horizon: hazy ground-bounce
below = dy < 0
gnd = np.array([0.42, 0.40, 0.34]) * 0.9
mix = np.clip(-dy * 6, 0, 1)[..., None]
sky = np.where(below[..., None], hor * 1.2 * (1 - mix) + gnd * mix, sky)

# sun disc, very bright (gives the hard sunlight in IBL)
disc = cosg > np.cos(np.radians(0.9))
sky[disc] = np.array([60000.0, 54000.0, 45000.0]) / 1000.0 * 40

# RGBE encode
m = sky.max(-1); m = np.maximum(m, 1e-32)
e = np.floor(np.log2(m)) + 1
scale = 256.0 / np.exp2(e)
rgbe = np.zeros((H, W, 4), np.uint8)
rgbe[..., :3] = np.clip(sky * scale[..., None], 0, 255).astype(np.uint8)
rgbe[..., 3] = np.clip(e + 128, 0, 255).astype(np.uint8)
rgbe[m < 1e-30] = 0

with open(out, "wb") as f:
    f.write(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n" + f"-Y {H} +X {W}\n".encode())
    for y in range(H):
        f.write(bytes([2, 2, W >> 8, W & 255]))
        for c in range(4):
            row = rgbe[y, :, c].tobytes(); x = 0; chunks = []
            while x < W:
                n_ = min(128, W - x); chunks.append(bytes([n_]) + row[x:x + n_]); x += n_
            f.write(b"".join(chunks))
print("wrote", out, W, H)
