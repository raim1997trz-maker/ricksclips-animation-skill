"""EGYPT short: synthesized SFX on the acting beats + an oud-and-darbuka music bed (D hijaz) + voice, ducked -> mix.wav"""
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

SFX['gong'] = lambda: S_([tone(f, f * .995, 2.0) * env(n_(2.0), .002, 1.4, 1) * a for f, a in [(180, .5), (271, .3), (397, .22), (523, .12)]], 2.0)
SFX['snore'] = lambda: np.concatenate([lp(tone(70, 90, .7, 'saw'), 500) * np.sin(np.linspace(0, np.pi, n_(.7))) * .5 * (1 + .6 * np.sin(np.arange(n_(.7)) / SR * 2 * np.pi * 28)), np.zeros(n_(.25), np.float32), hp(noise(.5), 1500) * np.sin(np.linspace(0, np.pi, n_(.5))) * .12, np.zeros(n_(.3), np.float32)] * 3)
SFX['strain'] = lambda: S_([tone(120, 100, 1.2, 'saw') * .05 * np.sin(np.linspace(0, np.pi, n_(1.2))), lp(noise(1.2), 300) * .4 * np.sin(np.linspace(0, np.pi, n_(1.2)))], 1.2)
SFX['slide'] = lambda: (lp(noise(1.0), 900) * .9 + tone(90, 70, 1.0, 'saw') * .06) * np.sin(np.linspace(0, np.pi, n_(1.0))) ** .5
SFX['hic'] = lambda: tone(700, 1100, .09) * env(n_(.09), .002, .05) * .6
SFX['glug'] = lambda: np.concatenate([tone(220, 150, .14) * env(n_(.14), .005, .07) * .7, np.zeros(n_(.08), np.float32)] * 4)
SFX['brush'] = lambda: np.concatenate([hp(noise(.09), 3000) * np.sin(np.linspace(0, np.pi, n_(.09))) * .3, np.zeros(n_(.05), np.float32)] * 6)
SFX['goat'] = lambda: lp(tone(520, 480, .6, 'saw'), 2500) * env(n_(.6), .02, .45, 1) * .18 * (1 + .8 * np.sin(np.arange(n_(.6)) / SR * 2 * np.pi * 22))
SFX['water_rise'] = lambda: lp(noise(2.2), 700) * np.sin(np.linspace(0, np.pi, n_(2.2))) * .7
SFX['age'] = lambda: S_([tone(900, 120, 1.2, 'saw') * .04 * np.sin(np.linspace(0, np.pi, n_(1.2))), hp(noise(1.2), 2000) * .15 * np.sin(np.linspace(0, np.pi, n_(1.2)))], 1.2)
SFX['tick2'] = lambda: S_((np.pad(SFX['tick']() * .5, (n_(o), 0)) for o in np.arange(0, 1.3, .1)), 1.4)

# (scene, t, sfx, vol) — t in seconds from the scene start (timeline.json)
CUES = [
    (1, 0, 'snore', .7), *[(1, .05 + .22 * i, 'step', .5) for i in range(3)], (1, .7, 'yawn', .9), (1, 1.95, 'gong', 1.0), (1, 2.05, 'boing', .6), (1, 2.45, 'thud', .9),
    (2, .3, 'goat', .6), (2, .9, 'water_rise', .8), (2, 1.35, 'boing', .5), (2, 1.6, 'goat', .8), (2, 2.8, 'splash', .4), (2, 2.9, 'scratch', .3), (2, 4.4, 'goat', .6), (2, 5.4, 'splash', .3),
    *[(3, .05 + .22 * i, 'step', .5) for i in range(5)], (3, 1.5, 'hic', .9), (3, 3.0, 'hic', .9), (3, 4.4, 'hic', .9), (3, 4.65, 'whistle', .9), (3, 4.8, 'slap', .7), *[(3, 4.8 + .14 * i, 'step', .5) for i in range(6)],
    (4, .2, 'creak', .6), (4, .8, 'strain', 1.0), (4, 2.0, 'creak', .8), (4, 2.6, 'scrape', .5), (4, 2.85, 'thud', .8), (4, 3.2, 'deflate', .6),
    (5, 1.3, 'pour', .9), (5, 1.5, 'bubble', .5), (5, 2.7, 'slide', 1.0), (5, 2.75, 'whoosh', .7), (5, 3.1, 'squeak', .6), (5, 3.4, 'thud', .9), (5, 3.65, 'plop', .5), (5, 3.8, 'sparkle', .8),
    (6, 1.1, 'click', .5), (6, 1.55, 'thud', .5), (6, 2.2, 'gulp', .8), (6, 2.5, 'squeeze', .5), (6, 4.55, 'gulp', 1.0), (6, .3, 'glug', .6), (6, 1.4, 'glug', .6), (6, 3.1, 'hic', .8), (6, 3.7, 'hic', .8), (6, 4.2, 'hic', .8), (6, 4.95, 'thud', .9),
    (7, .2, 'brush', .7), (7, 1.25, 'tick', .6), (7, 2.1, 'squeak', .4), (7, 3.45, 'brush', .8), (7, 4.65, 'brush', .8), (7, 4.65, 'boing', .4), (7, 5.3, 'creak_door', .6), (7, 5.65, 'stamp', .7), (7, 5.75, 'shout', .7),
    (8, .5, 'thud', 1.0), (8, .55, 'sob', .8), (8, 2.0, 'click', .6), (8, 2.6, 'scrape', .4), (8, 3.7, 'ding', .6),
    (9, 0, 'cricket', .8), (9, .1, 'snore', 1.0), (9, 1.9, 'crunch', 1.0), (9, 2.2, 'crunch', .9), (9, 2.6, 'grain', .6), (9, 2.9, 'click', .6), (9, 3.6, 'sparkle', 1.0), (9, 4.4, 'snore', 1.2),
    (10, .7, 'thud', .9), (10, 1.8, 'tick2', .8), (10, 2.5, 'deflate', .6), (10, 2.85, 'age', 1.0), (10, 2.95, 'whoosh_long', .7), (10, 4.55, 'chime', .8), (10, 4.6, 'sparkle', 1.0),
    (11, .1, 'scratch', .3), (11, .5, 'scratch', .3), (11, 1.4, 'water_rise', 1.0), (11, 3.3, 'thud', .5), (11, 3.4, 'deflate', .8), (11, 2.6, 'goat', .4),
]
TRANS = {2: 'whoosh', 6: 'whoosh', 10: 'whoosh', 4: 'cut', 8: 'cut'}


def lyre(total):
    """plucked lyre (Karplus-Strong) over a frame drum, D dorian, 100 bpm; quieter in the night scene"""
    bpm = 108; beat = 60 / bpm; n = n_(total); out = np.zeros(n, np.float32)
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
    mel = [62, 63, 66, 67, 69, 67, 66, None, 69, 70, 69, 67, 66, 63, 62, None, 62, 63, 66, 63, 62, None, 69, 72, 70, 69, 67, 66, 63, 62, None, None]
    bass = [50, 50, 51, 50, 50, 50, 45, 45]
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
    a11 = segs[11][0]; tt = np.arange(n) / SR; fade = np.clip(1 - (tt - a11) / .8, .35, 1) * np.where((tt > segs[9][0]) & (tt < segs[9][1]), .45, 1); m = np.pad(m, (0, n - len(m)))[:n] * fade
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
