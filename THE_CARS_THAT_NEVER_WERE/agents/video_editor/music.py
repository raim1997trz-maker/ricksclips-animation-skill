"""Original score and sound effects, synthesized from scratch. No samples, so no licence risk."""
import multiprocessing as mp
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
N = {k: i for i, k in enumerate("C Db D Eb E F Gb G Ab A Bb B".split())}
f = lambda n, o: 440 * 2 ** ((N[n] - 9) / 12 + o - 4)
# (root, chord tones) progressions, 8 s per chord
PROG = {
    "dark": ["D:D F A", "Bb:Bb D F", "G:G Bb D", "A:A Db E"],
    "warm": ["D:D Gb A", "B:B D Gb", "G:G B D", "A:A D E"],
    "wonder": ["G:G B D", "D:Gb A D", "E:E G B", "C:C E G"],
    "drive": ["D:D F A", "F:F A C", "C:C E G", "G:G Bb D"],
    "sad": ["D:D F A", "C:C E G", "Bb:Bb D F", "F:F A C"],
    "rise": ["Bb:Bb D F", "F:F A C", "C:C E G", "D:D F A"]}
MOOD = {"hook": ("dark", .9, .5), "intro": ("warm", .2, .8), "background": ("drive", .5, .6), "secret": ("drive", 1, .5), "tech": ("dark", .9, .7), "design": ("wonder", .0, 1),
        "wrong": ("sad", .6, .6), "after": ("sad", .0, .9), "final": ("rise", .5, 1)}
rng = np.random.default_rng(7)


def env(n, a, r):
    e = np.ones(n, np.float32); a = min(int(a * SR), n // 2); r = min(int(r * SR), n // 2)
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[n - r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e


def pad(freq, dur, bright):
    n = int(dur * SR); t = np.arange(n) / SR
    out = np.zeros((n, 2), np.float32)
    lfo = .5 + .5 * np.sin(2 * np.pi * t / 11 + freq)
    for h in range(1, 9):
        if freq * h > 6000:
            break
        amp = h ** -(2.2 - bright * .5) * (1 if h < 3 else lfo)
        for c, dt in ((0, .9985), (1, 1.0015)):
            out[:, c] += amp * np.sin(2 * np.pi * freq * h * dt * t + rng.uniform(0, 6.28)).astype(np.float32)
            out[:, 1 - c] += .35 * amp * np.sin(2 * np.pi * freq * h * (2 - dt) * t + 1).astype(np.float32)
    return out * env(n, 2.6, 3.0)[:, None]


def pluck(freq, dur=3.2, v=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    y = sum(np.sin(2 * np.pi * freq * h * np.sqrt(1 + .0004 * h * h) * t) * np.exp(-t * (1.1 + .75 * h)) / h ** 1.35 for h in range(1, 8))
    y *= 1 - np.exp(-t * 400)
    return (y * v).astype(np.float32)


def add(buf, i, x, l=1.0, r=1.0):
    if i >= len(buf) or i < 0:
        return
    if x.ndim == 1:
        x = np.stack([x * l, x * r], 1)
    x = x[:len(buf) - i]
    buf[i:i + len(x)] += x


def reverb(x, secs=3.2, wet=.32):
    n = int(secs * SR); t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-t * 2.1)[:, None]
    ir = sosfilt(butter(2, [180, 5200], "band", fs=SR, output="sos"), ir, axis=0)
    ir /= np.sqrt((ir ** 2).sum(0))
    return (x * (1 - wet) + wet * np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)).astype(np.float32)


def section(mood, dur):
    prog, pulse, mel = MOOD.get(mood, MOOD["intro"])
    n = int(dur * SR); b = np.zeros((n + SR * 4, 2), np.float32)
    L, k = 8.0, 0
    chords = PROG[prog]
    while k * L < dur:
        root, tones = chords[k % len(chords)].split(":"); tones = tones.split()
        i = int(k * L * SR)
        add(b, i, pad(f(root, 2), L + 2.6, .2) * .30)
        for j, tn in enumerate(tones):
            add(b, i, pad(f(tn, 3 if j < 2 else 4 if (k // 4) % 2 else 3), L + 2.6, .4) * .11)
        cyc = (k // len(chords)) % 3
        if mel and cyc != 1:                          # sparse piano figure, resting every third cycle
            seq = [(0, 0, 5), (1.0, 2, 4), (2.0, 1, 5), (4.0, 0, 5), (5.0, 1, 4), (6.5, 2, 4)]
            for tt, idx, o in seq[: 3 + (k % 4)]:
                v = .13 * mel * rng.uniform(.7, 1)
                pn = rng.uniform(.35, .65)
                add(b, i + int(tt * SR), pluck(f(tones[idx], o), 3.4, v), 1 - pn, pn)
        if pulse:
            for s in range(16):
                acc = 1 if s % 4 == 0 else .55
                x = pluck(f(root, 2), .5, .20 * pulse * acc)
                add(b, i + int(s * L / 16 * SR), x, .8, .8)
                if cyc and s % 2:
                    m = int(.05 * SR); nz = rng.standard_normal(m) * np.exp(-np.arange(m) / 420)
                    add(b, i + int(s * L / 16 * SR), (nz * .012 * pulse).astype(np.float32), .4 + .2 * (s % 4 == 1), .6)
        k += 1
    b = b[:n + SR * 3]
    return b * env(len(b), 1.5, 3.5)[:, None]


# ---- sound effects
def boom():
    n = int(3.5 * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * (38 * t + 26 * (1 - np.exp(-t * 7)) / 7)) * np.exp(-t * 1.5)
    nz = sosfilt(butter(2, 220, fs=SR, output="sos"), rng.standard_normal(n)) * np.exp(-t * 5)
    return (.75 * y + .9 * nz).astype(np.float32) * .55


def whoosh(d=.9):
    n = int(d * SR); t = np.linspace(0, 1, n)
    nz = rng.standard_normal(n)
    a = sosfilt(butter(2, [250, 1200], "band", fs=SR, output="sos"), nz); b = sosfilt(butter(2, [900, 4200], "band", fs=SR, output="sos"), nz)
    return ((a * (1 - t) + b * t) * np.sin(np.pi * t) ** 2 * .16).astype(np.float32)


def thud():
    n = int(.6 * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * (70 * t + 60 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 9)
    k = sosfilt(butter(2, [300, 2600], "band", fs=SR, output="sos"), rng.standard_normal(n)) * np.exp(-t * 45)
    return (y * .6 + k * .5).astype(np.float32) * .6


def tick():
    n = int(.05 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 130) * .06).astype(np.float32)


def _job(j):
    global rng
    rng = np.random.default_rng(100 + j[0])
    return section(j[1], j[2])


def score(total, sections, fx):
    """sections: [(start, end, mood)]; fx: [(time, name)] -> (music, effects) stereo float32"""
    n = int(total * SR)
    m = np.zeros((n, 2), np.float32); e = np.zeros((n, 2), np.float32)
    with mp.get_context("fork").Pool() as pool:
        for (a, b, _), x in zip(sections, pool.imap(_job, [(k, mood, b - a) for k, (a, b, mood) in enumerate(sections)])):
            add(m, int(a * SR), x)
    m = reverb(m)
    m /= np.abs(m).max() / .8
    lib = {"boom": boom(), "whoosh": whoosh(), "thud": thud(), "tick": tick()}
    for t, k in fx:
        add(e, int(t * SR), lib[k])
    return m, reverb(e, 2.0, .2)
