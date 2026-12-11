"""Synthesised SFX + light music bed + voice -> mix.wav (48 kHz stereo)."""
import json, wave, numpy as np, cv2
from shots import SHOTS

SR = 48000
rng = np.random.default_rng(7)
BYID = {s['id']: s for s in SHOTS}



import builtins as _b
def sum(it, start=0):
    """length-tolerant sum for layering sound arrays of different lengths"""
    arrs = list(it)
    if arrs and all(isinstance(a, np.ndarray) for a in arrs):
        out = np.zeros(max(len(a) for a in arrs), np.float32)
        for a in arrs:
            out[:len(a)] += a
        return out + start
    return _b.sum(arrs, start)

def env(n, a=0.005, d=0.3, curve=3.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-curve * t / max(d, 1e-4))
    return e


def noise(dur):
    return rng.standard_normal(int(SR * dur)).astype(np.float32)


def lp(x, cutoff):
    # one-pole low-pass
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def lp_fast(x, cutoff):
    k = max(1, int(SR / cutoff / 2))
    return np.convolve(x, np.ones(k) / k, mode='same').astype(np.float32)


def hp_fast(x, cutoff):
    return x - lp_fast(x, cutoff)


def tone(f0, f1, dur, shape='sine'):
    n = int(SR * dur)
    f = np.linspace(f0, f1, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    if shape == 'sine':
        return np.sin(ph).astype(np.float32)
    if shape == 'square':
        return np.sign(np.sin(ph)).astype(np.float32) * 0.5
    return (2 * ((ph / (2 * np.pi)) % 1) - 1).astype(np.float32)


def whoosh(dur=0.35, lo=300, hi=3000, vol=0.5):
    x = noise(dur)
    n = len(x)
    out = np.zeros(n, np.float32)
    seg = 8
    for k in range(seg):
        a, b = k * n // seg, (k + 1) * n // seg
        c = lo + (hi - lo) * math.sin(math.pi * k / seg)
        out[a:b] = lp_fast(x, c)[a:b]
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return out * e * vol * 3


import math

SFX = {}
SFX['whoosh'] = lambda: whoosh(0.35, 200, 2500, 0.6)
SFX['whoosh_long'] = lambda: whoosh(1.2, 150, 1800, 0.6)
SFX['cut'] = lambda: whoosh(0.18, 600, 4000, 0.16)
SFX['sizzle'] = lambda: hp_fast(noise(1.4), 3000) * env(int(SR * 1.4), 0.05, 2.0, 1.0) * 0.25 * (1 + 0.5 * np.sin(np.arange(int(SR * 1.4)) / 900))
SFX['wind'] = lambda: lp_fast(noise(2.0), 400) * np.sin(np.linspace(0, np.pi, int(SR * 2.0))) * 1.6
SFX['howl'] = lambda: (lp_fast(noise(2.0), 600) * 1.4 + 0.15 * tone(500, 900, 2.0) * np.sin(np.linspace(0, 3 * np.pi, int(SR * 2.0))) ** 2) * np.sin(np.linspace(0, np.pi, int(SR * 2.0)))
SFX['crunch'] = lambda: np.concatenate([lp_fast(noise(0.12), 2500) * env(int(SR * 0.12), 0.003, 0.05) * 0.8, np.zeros(int(SR * 0.18), np.float32)] * 3)
SFX['sob'] = lambda: tone(420, 300, 0.5, 'saw') * env(int(SR * 0.5), 0.02, 0.4, 2) * 0.15 * (1 + 0.6 * np.sin(np.arange(int(SR * 0.5)) / SR * 2 * np.pi * 9))
SFX['ice'] = lambda: (tone(3200, 3100, 0.4) + tone(4700, 4600, 0.4) * 0.6) * env(int(SR * 0.4), 0.001, 0.15) * 0.25
SFX['hiss'] = lambda: hp_fast(noise(1.0), 4000) * env(int(SR * 1.0), 0.05, 0.8, 1.5) * 0.35
SFX['hiss_rise'] = lambda: hp_fast(noise(1.4), 3000) * np.linspace(0.05, 0.6, int(SR * 1.4)) * 0.8
SFX['ding'] = lambda: (tone(1320, 1320, 0.8) + 0.4 * tone(2640, 2640, 0.8)) * env(int(SR * 0.8), 0.002, 0.35) * 0.35
SFX['ding_low'] = lambda: (tone(660, 660, 1.0) + 0.3 * tone(990, 990, 1.0)) * env(int(SR * 1.0), 0.002, 0.5) * 0.4
SFX['thud'] = lambda: tone(110, 40, 0.45) * env(int(SR * 0.45), 0.002, 0.15) * 0.9 + lp_fast(noise(0.45), 300) * env(int(SR * 0.45), 0.001, 0.05) * 0.8
SFX['creak'] = lambda: tone(300, 380, 0.6, 'saw') * env(int(SR * 0.6), 0.05, 0.5, 1) * 0.1 * (np.sin(np.arange(int(SR * 0.6)) / SR * 2 * np.pi * 30) > 0)
SFX['plop'] = lambda: tone(500, 120, 0.2) * env(int(SR * 0.2), 0.002, 0.08) * 0.7
SFX['marker'] = lambda: (tone(1800, 2400, 0.25, 'saw') * 0.08 + hp_fast(noise(0.25), 3000) * 0.15) * env(int(SR * 0.25), 0.01, 0.2, 1)
SFX['crack'] = lambda: hp_fast(noise(0.15), 1500) * env(int(SR * 0.15), 0.001, 0.03) * 1.0
SFX['tick'] = lambda: np.concatenate([tone(2000, 2000, 0.02) * 0.4, np.zeros(int(SR * 0.23), np.float32)] * 4)
SFX['bubble'] = lambda: sum(np.pad(tone(f, f * 1.8, 0.07) * env(int(SR * 0.07), 0.002, 0.03), (int(SR * o), int(SR * 1.3)))[:int(SR * 1.3)] for f, o in
                            [(300, 0.0), (420, 0.15), (350, 0.33), (500, 0.5), (380, 0.7), (460, 0.85), (330, 1.0)])[:int(SR * 1.3)] * 0.5
SFX['laugh'] = lambda: np.concatenate([tone(330, 300, 0.11, 'saw') * env(int(SR * 0.11), 0.01, 0.08, 1) * 0.15, np.zeros(int(SR * 0.05), np.float32)] * 5)
SFX['scratch'] = lambda: (hp_fast(noise(0.35), 800) * 0.3 + tone(900, 200, 0.35, 'saw') * 0.1) * env(int(SR * 0.35), 0.005, 0.3, 1)
SFX['thunder'] = lambda: lp_fast(noise(2.2), 150) * env(int(SR * 2.2), 0.05, 1.5, 1.2) * 3.0
SFX['stamp'] = lambda: sum(np.pad(SFX['thud']()[:int(SR * 0.2)] * 0.8, (int(SR * o), 0))[:int(SR * 1.2)] for o in (0.0, 0.33, 0.66)) if False else \
    np.concatenate([np.pad(SFX['thud']()[:int(SR * 0.2)] * 0.8, (0, int(SR * 0.15)))] * 3)
SFX['squeeze'] = lambda: tone(180, 90, 0.4, 'saw') * env(int(SR * 0.4), 0.02, 0.35, 1) * 0.18
SFX['slap'] = lambda: (hp_fast(noise(0.12), 1200) * 1.3 + tone(200, 80, 0.12) * 0.6) * env(int(SR * 0.12), 0.0005, 0.03)
SFX['shatter'] = lambda: sum(np.pad((tone(f, f, 0.3) * env(int(SR * 0.3), 0.001, 0.1)) * 0.15, (int(SR * o), int(SR * 0.6)))[:int(SR * 0.9)] for f, o in
                             [(3100, 0), (4200, 0.05), (2700, 0.1), (5200, 0.16), (3600, 0.25), (4800, 0.33)])[:int(SR * 0.9)] + \
    np.pad(hp_fast(noise(0.3), 2500) * env(int(SR * 0.3), 0.001, 0.1) * 0.8, (0, int(SR * 0.6)))[:int(SR * 0.9)]
SFX['click'] = lambda: tone(2500, 2500, 0.015) * 0.5
SFX['squeak'] = lambda: tone(1400, 2200, 0.5) * env(int(SR * 0.5), 0.05, 0.45, 1) * 0.12
SFX['deflate'] = lambda: (tone(700, 200, 0.9, 'saw') * 0.08 + hp_fast(noise(0.9), 2000) * 0.1) * np.linspace(1, 0, int(SR * 0.9))
SFX['sigh'] = lambda: lp_fast(noise(1.0), 900) * np.sin(np.linspace(0, np.pi, int(SR * 1.0))) * 0.6
SFX['boing'] = lambda: tone(140, 140, 0.6) * (1 + 0.0 * 0) * env(int(SR * 0.6), 0.002, 0.5, 2) * 0.6 * np.sin(np.arange(int(SR * 0.6)) / SR * 2 * np.pi * 12 * np.linspace(1, 0.3, int(SR * 0.6)))
SFX['chime'] = lambda: sum(np.pad(tone(f, f, 1.0) * env(int(SR * 1.0), 0.002, 0.6) * 0.15, (int(SR * o), 0))[:int(SR * 1.4)] for f, o in [(1047, 0), (1319, 0.12), (1568, 0.24)])
SFX['chomp'] = lambda: lp_fast(noise(0.15), 1800) * env(int(SR * 0.15), 0.002, 0.05) * 1.2
SFX['explosion'] = lambda: (lp_fast(noise(2.5), 220) * 4.0 + lp_fast(noise(2.5), 1200) * 1.2) * env(int(SR * 2.5), 0.003, 1.2, 1.4) + \
    tone(70, 30, 2.5) * env(int(SR * 2.5), 0.003, 0.8, 1.5) * 0.9
SFX['crackle'] = lambda: sum(np.pad(hp_fast(noise(0.02), 2000) * 0.5, (int(SR * o), 0))[:int(SR * 1.6)] for o in rng.uniform(0, 1.55, 28))


def music(total):
    """light deadpan pizzicato loop, 112 bpm"""
    bpm = 112
    beat = 60 / bpm
    n = int(SR * total)
    out = np.zeros(n, np.float32)
    bass = [45, 45, 52, 52, 50, 50, 52, 47]   # midi
    mel = [69, None, 72, 69, None, 67, 69, None, 76, None, 74, 72, None, 71, 72, None]
    def pluck(midi, dur, vol):
        f = 440 * 2 ** ((midi - 69) / 12)
        x = tone(f, f, dur, 'saw') * 0.5 + tone(f * 2, f * 2, dur) * 0.3
        x = lp_fast(x, 2500)
        return x * env(len(x), 0.003, dur * 0.35, 3) * vol
    t = 0.0
    i = 0
    while t < total:
        s = int(t * SR)
        b = pluck(bass[(i // 2) % len(bass)], beat * 0.9, 0.35)
        out[s:s + len(b)] += b[:max(0, n - s)]
        m = mel[i % len(mel)]
        if m is not None and (i // 16) % 2 == 0 or (m is not None and i % 3 == 0):
            p = pluck(m, beat * 0.5, 0.16)
            out[s:s + len(p)] += p[:max(0, n - s)]
        if i % 2 == 1:  # soft hat
            h = hp_fast(noise(0.04), 6000) * env(int(SR * 0.04), 0.001, 0.015) * 0.08
            out[s:s + len(h)] += h[:max(0, n - s)]
        t += beat / 2
        i += 1
    return out


def main():
    tl = json.load(open('timeline.json'))
    total = tl['total']
    n = int(SR * (total + 0.1))
    mix = np.zeros(n, np.float32)
    # voice
    with wave.open('voice.wav') as w:
        v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        vsr = w.getframerate()
    v = cv2.resize(v[None, :], (int(len(v) * SR / vsr), 1), interpolation=cv2.INTER_LINEAR)[0]
    mix[:len(v)] += v[:n] * 1.0
    sfx = np.zeros(n, np.float32)

    def add(x, at, vol=1.0):
        s = int(at * SR)
        if s >= n: return
        x = np.asarray(x, np.float32)
        sfx[s:s + len(x)] += (x * vol)[:n - s]
    for sid, a, b in tl['segs']:
        shot = BYID[sid]
        add(SFX['cut'](), max(0, a - 0.05), 0.8)
        for name in shot.get('sfx', []):
            off = 0.0
            if shot.get('flash') is not None and name in ('slap', 'explosion'):
                off = shot['flash'] * (b - a)
            add(SFX[name](), a + off + 0.02, 0.55)
    m = music(total) * 0.11
    # duck music under voice
    venv = np.abs(np.pad(v, (0, max(0, n - len(v))))[:n])
    venv = np.convolve(venv, np.ones(4800) / 4800, mode='same')
    duck = 1 - 0.45 * np.clip(venv / (venv.max() + 1e-6) * 4, 0, 1)
    m = np.pad(m, (0, max(0, n - len(m))))[:n]
    mix += sfx[:n] * 0.6 + m * duck[:n]
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    st = np.stack([mix, mix], 1)
    with wave.open('mix.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
    print('mix ok', round(total, 2))


if __name__ == '__main__':
    main()
