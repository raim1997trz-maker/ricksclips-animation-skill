"""ROME short: synthesized SFX on the acting beats + a lyre-and-frame-drum music bed (D dorian) + voice, ducked -> mix.wav"""
import os, sys, json, wave, math
import numpy as np, cv2
sys.path.insert(0, '/home/user/everest_build')
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import audio as A                      # the everest SFX library (tone, noise, env, filters, SFX dict)
SR, SFX, tone, noise, env, lp, hp = A.SR, A.SFX, A.tone, A.noise, A.env, A.lp_fast, A.hp_fast
rng = np.random.default_rng(11)

def n_(d): return int(SR * d)
def fit(x, L): return np.pad(x, (0, max(0, L - len(x))))[:L]
def S_(parts, d): return fit(A.sum(fit(p, n_(d)) for p in parts), n_(d))
SFX['splash'] = lambda: lp(noise(.7), 1800) * env(n_(.7), .003, .25, 2) * 1.6 + fit(np.pad(SFX['bubble']()[:n_(.6)], (n_(.1), 0)), n_(.7)) * .7
SFX['step'] = lambda: lp(noise(.08), 700) * env(n_(.08), .002, .03) * .9
SFX['coin'] = lambda: (tone(2400, 2400, .35) + .5 * tone(3700, 3700, .35)) * env(n_(.35), .001, .12) * .3
SFX['jingle'] = lambda: S_((np.pad(SFX['coin']() * .6, (n_(o), 0)) for o in rng.uniform(0, .7, 8)), 1.0)
SFX['buzz'] = lambda: (tone(210, 230, 2.4, 'saw') * .09 * (1 + .5 * np.sin(np.arange(n_(2.4)) / SR * 2 * np.pi * 7))) * np.sin(np.linspace(0, np.pi, n_(2.4))) ** .5
SFX['pop'] = lambda: tone(900, 300, .08) * env(n_(.08), .001, .03) * .8 + hp(noise(.08), 2000) * env(n_(.08), .001, .02) * .5
SFX['gulp'] = lambda: tone(260, 120, .25) * env(n_(.25), .01, .12) * .7
SFX['clap'] = lambda: np.concatenate([hp(noise(.05), 1000) * env(n_(.05), .001, .015) * 1.1, np.zeros(n_(.11), np.float32)] * 6)
SFX['pour'] = lambda: hp(noise(1.0), 1200) * np.sin(np.linspace(0, np.pi, n_(1.0))) * .35 * (1 + .4 * np.sin(np.arange(n_(1.0)) / 300))
SFX['grain'] = lambda: S_((np.pad(hp(noise(.01), 2500) * .4, (n_(o), 0)) for o in rng.uniform(0, .98, 70)), 1.0)
SFX['whistle'] = lambda: np.concatenate([tone(f, f * 1.02, .18) * env(n_(.18), .02, .16, 1) * .14 for f in (1320, 1480, 1320, 1175, 1320)])
SFX['stomp'] = lambda: np.concatenate([np.pad(lp(noise(.12), 500) * env(n_(.12), .002, .05) * .9 + SFX['plop']()[:n_(.12)] * .3, (0, n_(.33)))] * 12)
SFX['sniff'] = lambda: np.concatenate([hp(noise(.12), 2500) * np.sin(np.linspace(0, np.pi, n_(.12))) * .4, np.zeros(n_(.06), np.float32)] * 3)
SFX['scrape'] = lambda: np.concatenate([(hp(noise(.22), 900) * .25 + tone(700, 500, .22, 'saw') * .04) * np.sin(np.linspace(0, np.pi, n_(.22))), np.zeros(n_(.12), np.float32)] * 5)
SFX['rumble'] = lambda: (lp(noise(1.8), 120) * 3.2 + S_((np.pad(lp(noise(.05), 900) * env(n_(.05), .002, .02) * .7, (n_(o), 0)) for o in np.arange(0, 1.75, .19)), 1.8)) * np.sin(np.linspace(0, np.pi, n_(1.8)))
SFX['shout'] = lambda: tone(260, 210, .55, 'saw') * env(n_(.55), .03, .4, 1.5) * .16 * (1 + .3 * np.sin(np.arange(n_(.55)) / SR * 2 * np.pi * 6))
SFX['yawn'] = lambda: lp(tone(330, 180, 1.0, 'saw'), 900) * np.sin(np.linspace(0, np.pi, n_(1.0))) * .13
SFX['sparkle'] = lambda: S_((np.pad(tone(f, f, .5) * env(n_(.5), .001, .2) * .12, (n_(o), 0)) for f, o in [(2093, 0), (2637, .08), (3136, .16), (4186, .24)]), 1.0)
SFX['cricket'] = lambda: S_((np.pad(tone(4200, 4200, .03) * env(n_(.03), .001, .01) * .05, (n_(o), 0)) for o in np.arange(0, 7.4, .5) + rng.uniform(0, .05, 15)), 7.5)
SFX['creak_door'] = lambda: tone(220, 330, .7, 'saw') * env(n_(.7), .05, .6, 1) * .09 * (np.sin(np.arange(n_(.7)) / SR * 2 * np.pi * 26) > 0)

# (scene, t, sfx, vol) — t in seconds from the scene start (timeline.json)
CUES = [
    (1, .15, 'creak_door', .8), (1, .6, 'yawn', .9), (1, 1.9, 'creak', .8), (1, 2.3, 'whoosh', .7), (1, 2.5, 'boing', .6), (1, 3.0, 'splash', 1.0),
    (2, .2, 'jingle', .6), *[(2, .15 + .26 * i, 'step', .7) for i in range(7)], (2, 1.8, 'sigh', .6), *[(2, 2.75 + .2 * i, 'coin', .8) for i in range(5)], (2, 3.35, 'chomp', .7),
    (2, 3.95, 'creak_door', 1.0), (2, 4.8, 'jingle', .5),
    (3, .7, 'crack', .6), (3, .95, 'crack', .6), (3, 1.2, 'crack', .7), (3, 1.3, 'crackle', .9), (3, 1.3, 'sizzle', .5), (3, 2.2, 'thud', 1.0), (3, 2.95, 'splash', 1.0), (3, 3.05, 'hiss', .8),
    *[(4, .05 + .2 * i, 'step', .6) for i in range(6)], (4, 1.3, 'pop', .5), (4, 2.3, 'plop', .7), (4, 2.85, 'coin', 1.0), (4, 3.9, 'chomp', .7), (4, 4.2, 'chomp', .7),
    (5, .95, 'pop', 1.0), (5, 1.1, 'buzz', 1.0), (5, 1.9, 'pour', .6), (5, 3.6, 'gulp', 1.0), (5, 4.3, 'sob', .8), (5, 4.5, 'clap', .9),
    (6, .2, 'grain', .6), (6, 2.0, 'tick', .3), (6, 2.45, 'grain', .9), (6, 3.15, 'whistle', 1.0), (6, 3.3, 'grain', .5),
    (7, 0, 'stomp', .55), (7, 1.25, 'splash', .5), (7, 2.0, 'ding', .5), (7, 2.65, 'deflate', .7), (7, 3.7, 'pour', .4), (7, 4.85, 'sparkle', 1.0),
    *[(8, .05 + .22 * i, 'step', .5) for i in range(5)], (8, 1.1, 'pour', .7), (8, 2.4, 'coin', .9), (8, 2.95, 'sniff', 1.0), (8, 4.15, 'coin', .7), (8, 4.3, 'ding_low', .4),
    *[(9, .05 + .24 * i, 'step', .5) for i in range(4)], (9, 1.32, 'plop', .5), (9, 3.75, 'squeak', .9), (9, 4.6, 'boing', .5), (9, 4.7, 'whoosh', .7),
    *[(10, .05 + .22 * i, 'step', .5) for i in range(5)], (10, 1.25, 'pour', .7), (10, 2.1, 'scrape', .8), (10, 3.0, 'laugh', .7), (10, 4.5, 'sparkle', 1.0),
    (11, 0, 'cricket', 1.0), (11, 1.4, 'rumble', 1.0), (11, 3.6, 'rumble', 1.0), (11, 3.75, 'shout', .9), (11, 5.4, 'rumble', 1.0), (11, 6.7, 'rumble', .9),
]
TRANS = {2: 'whoosh', 10: 'whoosh', 4: 'cut', 9: 'cut'}


def lyre(total):
    """plucked lyre (Karplus-Strong) over a frame drum, D dorian, 100 bpm; quieter in the night scene"""
    bpm = 100; beat = 60 / bpm; n = n_(total); out = np.zeros(n, np.float32)
    def ks(f, dur, vol):
        N = int(SR / f); buf = rng.uniform(-1, 1, N).astype(np.float32); m = n_(dur); y = np.empty(m, np.float32)
        for i in range(m):
            y[i] = buf[i % N]; buf[i % N] = .5 * (buf[i % N] + buf[(i + 1) % N]) * .996
        return y * vol
    cache = {}
    def pl(midi, dur, vol):
        k = (midi, round(dur, 2))
        if k not in cache:
            cache[k] = ks(440 * 2 ** ((midi - 69) / 12), dur, 1)
        return cache[k] * vol
    mel = [62, 65, 69, 67, 65, 64, 62, None, 69, 71, 72, 71, 69, 67, 65, None, 62, 64, 65, 67, 69, None, 67, 65, 64, 62, 64, None, 57, 60, 62, None]
    bass = [50, 50, 48, 48, 50, 50, 45, 45]
    t, i = 0.0, 0
    while t < total:
        s = n_(t)
        if i % 4 == 0:
            b = pl(bass[(i // 4) % len(bass)] - 12, beat * 2, .5); out[s:s + len(b)] += b[:max(0, n - s)]
        m = mel[i % len(mel)]
        if m is not None:
            p = pl(m, beat * .9, .32); out[s:s + len(p)] += p[:max(0, n - s)]
        if i % 2 == 0:                                         # frame drum: low dum on 1, tak on the off-beats
            d = (tone(95, 60, .25) * env(n_(.25), .002, .09) * .5) if i % 8 == 0 else (hp(noise(.05), 1500) * env(n_(.05), .001, .02) * .18)
            out[s:s + len(d)] += d[:max(0, n - s)]
        t += beat / 2; i += 1
    return out


def main():
    tl = json.load(open('timeline.json')); total = tl['total']; segs = {s: (a, b) for s, a, b in tl['segs']}
    n = n_(total + .1); mix = np.zeros(n, np.float32)
    with wave.open('voice.wav') as w:
        v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; vsr = w.getframerate()
    v = cv2.resize(v[None, :], (int(len(v) * SR / vsr), 1), interpolation=cv2.INTER_LINEAR)[0]
    v = np.pad(v, (0, max(0, n - len(v))))[:n]
    sfx = np.zeros(n, np.float32)
    def add(x, at, vol):
        s = n_(at)
        if 0 <= s < n:
            x = np.asarray(x, np.float32); sfx[s:s + len(x)] += (x * vol)[:n - s]
    for sid, (a, b) in segs.items():
        if sid in TRANS:
            add(SFX[TRANS[sid]](), max(0, a - .12), .5)
    for sid, t, name, vol in CUES:
        add(SFX[name](), segs[sid][0] + t, vol)
    m = lyre(total) * .16
    a11 = segs[11][0]; fade = np.clip(1 - (np.arange(n) / SR - a11) / .8, .35, 1); m = np.pad(m, (0, n - len(m)))[:n] * fade
    venv = np.convolve(np.abs(v), np.ones(4800) / 4800, mode='same')
    duck = 1 - .5 * np.clip(venv / (venv.max() + 1e-6) * 4, 0, 1)
    mix = v * 1.0 + sfx * .55 + m * duck
    end = n_(total - .6); mix[end:] *= np.linspace(1, 0, n - end)
    mix /= max(1.0, np.abs(mix).max() / .95)
    with wave.open('mix.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.stack([mix, mix], 1) * 32767).astype(np.int16).tobytes())
    print('mix ok', round(total, 2))


if __name__ == '__main__':
    main()
