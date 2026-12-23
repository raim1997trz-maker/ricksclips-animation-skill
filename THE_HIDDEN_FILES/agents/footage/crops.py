"""Picture area of every scan without the black borders: footage/crops.json {film: [x0,y0,x1,y1]}"""
import json, sys, cv2, numpy as np
from pathlib import Path
R = Path(__file__).resolve().parents[2]


def crop(f):
    v = cv2.VideoCapture(str(R / f"footage/work/{f}.mp4")); n = int(v.get(7)); w, h = int(v.get(3)), int(v.get(4)); X, Y = [], []
    for i in np.linspace(n * .04, n * .96, 60).astype(int):
        v.set(1, i); ok, im = v.read()
        if ok and im.mean() > 40: g = im.max(2); X.append(np.percentile(g, 70, 0)); Y.append(np.percentile(g, 70, 1))
    x, y = np.percentile(X, 75, 0), np.percentile(Y, 75, 0); tx, ty = .45 * np.median(x), .45 * np.median(y); a = next(i for i in range(w) if x[i] > tx); b = next(i for i in range(w - 1, 0, -1) if x[i] > tx); c = next(i for i in range(h) if y[i] > ty); d = next(i for i in range(h - 1, 0, -1) if y[i] > ty)
    m = max(4, w // 110); return [min(a + m, w // 10), min(c + m, h // 8), max(b - m, w - w // 10), max(d - m, h - h // 8)]


if __name__ == "__main__":
    F = sys.argv[1:] or [p.stem for p in (R / "footage/work").glob("*.mp4") if "tmp" not in p.name]; P = R / "footage/crops.json"; C = json.loads(P.read_text()) if P.exists() else {}
    C.update({f: crop(f) for f in F}); P.write_text(json.dumps(C)); print(C)
