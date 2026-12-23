"""Score, effects and atmospheres: all synthesized here, no samples, so no licence risk. Slow, dark, sparse."""
import multiprocessing as mp
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000; N = {k: i for i, k in enumerate("C Db D Eb E F Gb G Ab A Bb B".split())}; f = lambda n, o: 440 * 2 ** ((N[n] - 9) / 12 + o - 4)
PROG = {"dread": ["C:C Eb G", "Ab:Ab C Eb", "C:C Eg Gb".replace("Eg", "Eb"), "F:F Ab C"], "cold": ["C:C G D", "Bb:Bb F C", "Ab:Ab Eb Bb", "G:G D Ab"], "chase": ["C:C Eb G", "C:C Eb Ab", "Db:Db F Ab", "Bb:Bb Db F"],
        "myst": ["F:F Ab C", "Db:Db F Ab", "Eb:Eb Gb Bb", "C:C E G"], "hope": ["Ab:Ab C Eb", "Eb:Eb G Bb", "F:F Ab C", "Db:Db F Ab"]}
# progression, pulse, bells, string swell
MOOD = {"hook": ("dread", .7, .5, .8), "background": ("cold", .25, .5, .7), "secret": ("chase", .9, .3, .7), "design": ("myst", .35, .9, .5), "wrong": ("dread", .55, .5, .8), "tech": ("chase", .6, .6, .8), "after": ("myst", .0, .9, .9), "final": ("hope", .25, .9, 1.)}
rng = np.random.default_rng(11); bp = lambda x, lo, hi, o=2: sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x, axis=0); lp = lambda x, h, o=2: sosfilt(butter(o, h, fs=SR, output="sos"), x, axis=0)


def env(n, a, r):
    e = np.ones(n, np.float32); a, r = min(int(a * SR), n // 2), min(int(r * SR), n // 2); e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[n - r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2; return e


def strings(freq, dur, br):
    n = int(dur * SR); t = np.arange(n) / SR; o = np.zeros((n, 2), np.float32); sw = .55 + .45 * np.sin(np.pi * np.clip(t / dur, 0, 1))
    for v in range(4):
        det = 1 + rng.uniform(-.0028, .0028); vib = .0016 * np.sin(2 * np.pi * rng.uniform(4.2, 5.4) * t + v); ph = 2 * np.pi * freq * det * (t + np.cumsum(vib) / SR); s = np.zeros(n, np.float32)
        for h in range(1, 10):
            if freq * h > 5000: break
            s += (np.sin(ph * h + v) * h ** -(1.9 - .5 * br) * (1 if h < 4 else sw)).astype(np.float32)
        p = v / 3; o[:, 0] += s * (1 - p * .7); o[:, 1] += s * (.3 + p * .7)
    return o * .4 * (env(n, 2.8, 3.2) * sw)[:, None]


def drone(freq, dur):
    n = int(dur * SR); t = np.arange(n) / SR; l = .6 + .4 * np.sin(2 * np.pi * t / 7.3); s = np.sin(2 * np.pi * freq * t) + .5 * np.sin(2 * np.pi * freq * 1.003 * t) + .28 * l * np.sin(2 * np.pi * freq * 2 * t) + .12 * l * np.sin(2 * np.pi * freq * 3.01 * t)
    return (s * env(n, 2.5, 3)).astype(np.float32)


def bell(freq, v):
    n = int(5 * SR); t = np.arange(n) / SR; return (v * (1 - np.exp(-t * 250)) * sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, .9), (2.0, .35, 1.6), (2.76, .22, 2.4), (5.4, .08, 5)))).astype(np.float32)


def pulse_note(freq, v):
    n = int(.42 * SR); t = np.arange(n) / SR; return (v * (1 - np.exp(-t * 300)) * np.exp(-t * 9) * (np.sin(2 * np.pi * freq * t) + .5 * np.sin(4 * np.pi * freq * t) + .22 * np.sin(6 * np.pi * freq * t))).astype(np.float32)


def add(b, i, x, l=1., r=1.):
    if i < 0 or i >= len(b): return
    if x.ndim == 1: x = np.stack([x * l, x * r], 1)
    x = x[:len(b) - i]; b[i:i + len(x)] += x


def reverb(x, secs=3.6, wet=.34):
    n = int(secs * SR); t = np.arange(n) / SR; ir = bp(rng.standard_normal((n, 2)) * np.exp(-t * 1.9)[:, None], 160, 4600); ir /= np.sqrt((ir ** 2).sum(0)); return (x * (1 - wet) + wet * np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)).astype(np.float32)


def section(mood, dur):
    prog, pu, be, sw = MOOD.get(mood, MOOD["background"]); n = int(dur * SR); b = np.zeros((n + 4 * SR, 2), np.float32); L, k, ch = 9.6, 0, PROG[prog]
    while k * L < dur:
        root, tones = ch[k % 4].split(":"); tones = tones.split(); i = int(k * L * SR); ph = (k // 4) % 3; x = drone(f(root, 1), L + 3) * .11; add(b, i, x, .9, .9)
        for j, tn in enumerate(tones):
            if ph != 2 or j < 2: add(b, i, strings(f(tn, 3 + (j == 2 and ph == 1)), L + 3, .3 + .3 * ph) * .13 * sw)
        for tt, ix, o in ([(1.2, 0, 5), (3.6, 2, 5), (6., 1, 5)] if ph == 0 else [(0, 2, 5), (4.8, 0, 6)] if ph == 1 else [(2.4, 1, 5)]):
            p = rng.uniform(.3, .7); add(b, i + int(tt * SR), bell(f(tones[ix], o), .085 * be * rng.uniform(.7, 1)), 1 - p, p)
        if pu and ph != 2:
            for s in range(16):
                if s % 4 == 3 and ph == 0: continue
                add(b, i + int(s * L / 16 * SR), pulse_note(f(root if s % 8 < 6 else tones[2], 2), .17 * pu * (1 if s % 4 == 0 else .55)), .8, .8)
        k += 1
    b = b[:n + 3 * SR]; return b * env(len(b), 1.6, 3.5)[:, None]


# ---------------------------------------------------------------- effects
def _t(d): n = int(d * SR); return n, np.arange(n) / SR
def boom(): n, t = _t(4.5); return ((.8 * np.sin(2 * np.pi * (34 * t + 30 * (1 - np.exp(-t * 6)) / 6)) * np.exp(-t * 1.1) + .8 * lp(rng.standard_normal(n), 200) * np.exp(-t * 4)) * .62).astype(np.float32)
def hit(): n, t = _t(3); return ((.8 * np.sin(2 * np.pi * (44 * t + 40 * (1 - np.exp(-t * 14)) / 14)) * np.exp(-t * 2.2) + .25 * bp(rng.standard_normal(n), 300, 2400) * np.exp(-t * 18)) * .55).astype(np.float32)
def riser(): n, t = _t(1.1); u = t / t[-1]; x = rng.standard_normal(n); return ((bp(x, 300, 1500) * (1 - u) + bp(x, 1200, 5000) * u) * u ** 2.4 * np.clip((1 - u) * 30, 0, 1) * .16).astype(np.float32)
def whoosh(): n, t = _t(.9); u = t / t[-1]; x = rng.standard_normal(n); return ((bp(x, 200, 900) * (1 - u) + bp(x, 700, 3000) * u) * np.sin(np.pi * u) ** 2 * .15).astype(np.float32)
def thud(s=1.): n, t = _t(.6); return ((np.sin(2 * np.pi * (64 * t + 60 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 9) * .7 + bp(rng.standard_normal(n), 300, 2400) * np.exp(-t * 45) * .5) * .6 * s).astype(np.float32)
def key(): n, t = _t(.07); return ((bp(rng.standard_normal(n), 1400, 5200) * np.exp(-t * 110) + .4 * np.sin(2 * np.pi * 210 * t) * np.exp(-t * 70)) * .13).astype(np.float32)
def paper(): n, t = _t(.5); return (bp(rng.standard_normal(n), 1500, 7000) * np.abs(np.sin(2 * np.pi * 5 * t + .4)) * np.exp(-t * 6) * .1).astype(np.float32)
def blip(): n, t = _t(.35); return (np.sin(2 * np.pi * 880 * t) * np.exp(-t * 14) * .07).astype(np.float32)


def ambient(k, d=26.):
    """long loops of synthetic atmosphere, unit loudness"""
    n, t = _t(d); w = np.random.default_rng(sum(map(ord, k))).standard_normal; mod = lambda hz, dep: 1 - dep + dep * np.interp(t, np.arange(0, d + 1 / hz, 1 / hz), np.random.default_rng(len(k)).uniform(0, 1, len(np.arange(0, d + 1 / hz, 1 / hz))))
    z = w(n)
    if k == "rumble": x = lp(z, 150) * 3 * mod(6, .5) + bp(z, 150, 900) * mod(14, .8) * .5
    elif k == "jet": x = bp(z, 120, 700) + .3 * bp(z, 1500, 3500) + .1 * np.sin(2 * np.pi * 1180 * t)
    elif k == "prop": x = sum(np.sin(2 * np.pi * h * (52 * t + .15 * np.sin(2 * np.pi * .31 * t))) / h ** .8 for h in range(1, 9)) * .5 + sum(np.sin(2 * np.pi * h * 53.2 * t) / h for h in range(1, 6)) * .3 + bp(z, 100, 900) * .6
    elif k == "wind": x = bp(z, 180, 700) * mod(.5, .8)
    elif k == "sea": x = bp(z, 150, 1400) * (.35 + .65 * np.sin(2 * np.pi * t / 6.5) ** 2) * mod(.8, .4)
    elif k == "machine": x = bp(z, 200, 1600) * .35 + np.sin(2 * np.pi * 60 * t) * .25 + bp(z, 700, 2600) * (np.sin(2 * np.pi * 3.1 * t) > .82) * .9
    elif k == "room": x = lp(z, 320) * 1.4 + np.sin(2 * np.pi * 120 * t) * .08
    elif k == "static": x = bp(z, 900, 3400) * mod(9, .7) * .7 + (np.random.default_rng(5).random(n) > .9996) * 9. + np.sin(2 * np.pi * 1000 * t) * (np.sin(2 * np.pi * .17 * t) > .97) * .5
    elif k == "projector": x = bp(z, 900, 4200) * np.exp(-((t * 24) % 1) * 7) * 1.6 + bp(z, 150, 700) * .3
    elif k == "crowd": x = bp(z, 250, 1100) * mod(3.1, .5) * mod(.6, .4)
    elif k == "car": x = sum(np.sin(2 * np.pi * h * (74 * t + .8 * np.sin(2 * np.pi * .11 * t))) / h for h in range(1, 7)) * .5 + bp(z, 250, 1500) * .7
    elif k == "crickets": x = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 22 * t) > 0) * (np.sin(2 * np.pi * .9 * t) > .1) * .35 + bp(z, 200, 600) * .5
    else: x = sum(np.sin(2 * np.pi * fr * t + 3 * np.sin(2 * np.pi * t / q)) for fr, q in ((55, 9), (82.5, 13), (110.4, 11))) * .5 + lp(z, 200) * .4          # space
    x = np.convolve(x, np.ones(3) / 3, "same"); return (x / (np.sqrt(np.mean(x ** 2)) + 1e-9)).astype(np.float32)


def _job(j):
    global rng
    rng = np.random.default_rng(500 + j[0]); return section(j[1], j[2])


def score(total, sections, fx):
    n = int(total * SR); m, e = np.zeros((n, 2), np.float32), np.zeros((n, 2), np.float32)
    with mp.get_context("fork").Pool(4) as pool:
        for (a, b, _), x in zip(sections, pool.imap(_job, [(k, mood, b - a) for k, (a, b, mood) in enumerate(sections)])): add(m, int(a * SR), x)
    m = sosfilt(butter(1, 90, "high", fs=SR, output="sos"), reverb(m), axis=0).astype(np.float32); m /= np.abs(m).max() / .8; lib = {k: globals()[k]() for k in "boom hit riser whoosh thud key paper blip".split()}; lib["thud_s"] = thud(.45)
    for t, k in fx: add(e, int(t * SR), lib[k])
    return m, reverb(e, 2.2, .2)
