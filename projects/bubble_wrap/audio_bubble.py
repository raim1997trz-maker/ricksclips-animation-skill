"""BUBBLE WRAP short: synthesized SFX (lots of pops) on the acting beats + a bouncy swing bed (walking bass, plucked chords, brushes) + voice, ducked -> mix.wav"""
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

SFX['strike'] = lambda: hp(noise(.12), 2500) * env(n_(.12), .002, .06) * .7
SFX['flare'] = lambda: lp(noise(.35), 2500) * env(n_(.35), .01, .2, 1) * .6
SFX['fizzle'] = lambda: hp(noise(.4), 3000) * np.linspace(.3, 0, n_(.4)) ** 2
SFX['cough'] = lambda: np.concatenate([lp(noise(.13), 1300) * env(n_(.13), .003, .07) * 1.2 + tone(180, 140, .13, 'saw') * env(n_(.13), .003, .07) * .1, np.zeros(n_(.09), np.float32)] * 3)
SFX['typewriter'] = lambda: S_([*(np.pad(hp(noise(.02), 1800) * env(n_(.02), .001, .008) * .7, (n_(o), 0)) for o in np.cumsum(rng.uniform(.06, .16, 14))), np.pad(SFX['ding']() * .5, (n_(1.75), 0))], 2.3)
SFX['machine'] = lambda: S_([lp(noise(4.2), 160) * 2.0 * np.minimum(1, np.arange(n_(4.2)) / n_(.4)), *(np.pad(lp(noise(.06), 1400) * env(n_(.06), .002, .03) * .8 + tone(300, 220, .06, 'square') * .08 * env(n_(.06), .002, .03), (n_(o), 0)) for o in np.arange(0, 4.1, .125))], 4.2)
SFX['rattle'] = lambda: S_((np.pad(hp(noise(.015), 2000) * .35 * env(n_(.015), .001, .006), (n_(o), 0)) for o in rng.uniform(0, 2.9, 120)), 3.0)
SFX['jingle_tv'] = lambda: S_([np.pad(tone(f, f, .3, 'square') * env(n_(.3), .005, .2) * .07, (n_(o), 0)) for f, o in [(523, 0), (659, .15), (784, .3), (1047, .45), (784, .7), (1047, .85)]], 1.4)
SFX['drone'] = lambda: (lp(noise(5.0), 220) * 1.6 + tone(110, 110, 5.0, 'saw') * .015) * np.minimum(1, np.minimum(np.arange(n_(5.0)) / n_(.4), np.arange(n_(5.0))[::-1] / n_(.4)))
SFX['flap'] = lambda: np.concatenate([lp(noise(.08), 1500) * env(n_(.08), .003, .04) * .6, np.zeros(n_(.09), np.float32)] * 8)
SFX['steps'] = lambda: np.concatenate([np.pad(SFX['step'](), (0, n_(.17)))] * 8)
SFX['jog'] = lambda: np.concatenate([np.pad(SFX['step']() * 1.2, (0, n_(.09)))] * 17)
SFX['ticks'] = lambda: S_((np.pad(SFX['tick']() * .6, (n_(o), 0)) for o in np.arange(0, 2.2, .22)), 2.3)
SFX['unroll'] = lambda: (hp(noise(2.0), 900) * .35 + lp(noise(2.0), 300) * .5) * np.sin(np.linspace(0, np.pi, n_(2.0))) ** .4
SFX['rustle'] = lambda: hp(noise(.5), 1500) * np.sin(np.linspace(0, np.pi, n_(.5))) * .45
SFX['fire'] = lambda: S_([lp(noise(.9), 900) * .8 * np.sin(np.linspace(0, np.pi, n_(.9))), *(np.pad(SFX['crackle']()[:n_(.2)] * .5, (n_(o), 0)) for o in (.1, .4))], .9)
SFX['birds'] = lambda: S_((np.pad(tone(f, f * 1.3, .09) * env(n_(.09), .005, .05) * .08, (n_(o), 0)) for f, o in zip(rng.uniform(2800, 4200, 12), np.sort(rng.uniform(0, 4.0, 12)))), 4.2)
SFX['tick2'] = lambda: S_((np.pad(SFX['tick']() * .5, (n_(o), 0)) for o in np.arange(0, 1.3, .1)), 1.4)
SFX['heart'] = lambda: np.concatenate([np.pad(tone(60, 45, .12) * env(n_(.12), .003, .06) * .9, (0, n_(.08))), np.pad(tone(55, 40, .12) * env(n_(.12), .003, .06) * .7, (0, n_(.4)))] * 3)

# (scene, t, sfx, vol) — t in seconds from the scene start (timeline.json)

# ---- bubble wrap extras
def _bpop(seed=0):
    r = np.random.default_rng(seed); f = r.uniform(700, 1300); d = .07
    return (tone(f, f * .35, d) * env(n_(d), .0005, .025) * .9 + hp(noise(d), 1800) * env(n_(d), .0005, .012) * 1.1).astype(np.float32)
_pc = [0]
def bpop():
    _pc[0] += 1; return _bpop(_pc[0])
SFX['bpop'] = bpop
SFX['pops'] = lambda: S_((np.pad(_bpop(int(o * 1000)) * .8, (n_(o), 0)) for o in np.sort(rng.uniform(0, 1.1, 9))), 1.2)
SFX['ring'] = lambda: np.concatenate([(tone(1250, 1250, .05, 'square') * .06 * ((np.arange(n_(.05)) // 220) % 2)) for _ in range(14)] + [np.zeros(n_(.2), np.float32)] + [(tone(1250, 1250, .05, 'square') * .06 * ((np.arange(n_(.05)) // 220) % 2)) for _ in range(10)])
SFX['press'] = lambda: S_([lp(noise(1.7), 200) * 1.6 * np.sin(np.linspace(0, np.pi, n_(1.7))) ** .3, *(np.pad(SFX['click']() * .7, (n_(o), 0)) for o in np.arange(0, 1.6, .21)), np.pad(SFX['hiss']() * .8, (n_(.4), 0))], 1.7)
SFX['sneeze'] = lambda: np.concatenate([tone(500, 700, .35, 'saw') * np.linspace(0, 1, n_(.35)) ** 2 * .06, hp(noise(.25), 1200) * env(n_(.25), .002, .1) * 1.2])
SFX['pump'] = lambda: np.concatenate([np.pad(hp(noise(.22), 1500) * np.sin(np.linspace(0, np.pi, n_(.22))) * .5 + tone(400, 900, .22, 'saw') * .02, (0, n_(.48)))] * 3)
SFX['beeps'] = lambda: S_((np.pad(tone(f, f, .07, 'square') * env(n_(.07), .002, .05) * .05, (n_(o), 0)) for f, o in zip(rng.choice([880, 1175, 1568, 1760], 12), np.arange(0, 2.4, .2))), 2.5)
SFX['crowd'] = lambda: lp(noise(3.6), 700) * .8 * (1 + .3 * np.sin(np.arange(n_(3.6)) / SR * 2 * np.pi * 2.3)) * np.minimum(1, np.minimum(np.arange(n_(3.6)) / n_(.3), np.arange(n_(3.6))[::-1] / n_(.5)))
SFX['cheer'] = lambda: (hp(noise(2.6), 600) * .5 + lp(noise(2.6), 1500) * .6) * np.sin(np.linspace(0, np.pi, n_(2.6))) ** .5
SFX['horn'] = lambda: (tone(520, 540, .5, 'saw') * .07 + tone(780, 800, .5, 'saw') * .04) * env(n_(.5), .02, .45, 1)
CUES = [
    (1, .2, 'sparkle', .6), (1, 1.72, 'bpop', 1.1), (1, 1.75, 'boing', .35), (1, 2.55, 'squeak', .4),
    (2, 0, 'steps', .4), (2, .3, 'ding_low', .5), (2, 2.85, 'whoosh', .45), (2, 3.3, 'press', 1.0), (2, 4.0, 'thud', .7), (2, 5.0, 'sparkle', .8), (2, 5.1, 'rustle', .5), (2, 6.62, 'bpop', .8),
    (3, 0, 'scratch', .4), (3, 1.0, 'sparkle', .5), (3, 1.45, 'steps', .4), (3, 0.45, 'bpop', 0.60), (3, 0.80, 'bpop', 0.60), (3, 1.10, 'bpop', 0.60), (3, 1.40, 'bpop', 0.60), (3, 1.70, 'bpop', 0.60), (3, 1.95, 'bpop', 0.60), 
    (4, .35, 'ding_low', .6), (4, .5, 'rustle', .5), (4, 3.55, 'deflate', .8), (4, 3.75, 'steps', .4), (4, 4.0, 'thud', .6), (4, 0.20, 'bpop', 0.45), (4, 0.56, 'bpop', 0.45), (4, 0.91, 'bpop', 0.45), (4, 1.27, 'bpop', 0.45), (4, 1.63, 'bpop', 0.45), (4, 1.98, 'bpop', 0.45), (4, 2.34, 'bpop', 0.45), (4, 2.70, 'bpop', 0.45), (4, 3.06, 'bpop', 0.45), (4, 3.41, 'bpop', 0.45), (4, 3.77, 'bpop', 0.45), (4, 4.13, 'bpop', 0.45), (4, 4.48, 'bpop', 0.45), 
    (5, .3, 'ding_low', .5), (5, .1, 'stamp', .5), (5, .55, 'stamp', .5), (5, 1.9, 'horn', .7), (5, 1.95, 'sparkle', .6), (5, 3.0, 'ring', .8), (5, 3.3, 'rustle', .5), (5, 1.45, 'bpop', 0.60), (5, 1.85, 'bpop', 0.60), (5, 2.25, 'bpop', 0.60), (5, 2.65, 'bpop', 0.60), 
    (6, .2, 'rustle', .5), (6, 1.2, 'grain', .7), (6, 1.25, 'pour', .5), (6, 2.7, 'sneeze', .9), (6, 2.95, 'shatter', 1.0), (6, 3.3, 'squeak', .4), (6, 4.1, 'sparkle', .5), (6, 4.3, 'unroll', .8), (6, 6.6, 'sparkle', .6), (6, 7.35, 'bpop', .8), (6, 7.72, 'slap', 1.0),
    (7, 0, 'rumble', .5), (7, .1, 'rustle', .7), (7, 1.3, 'steps', .5), (7, 1.35, 'sparkle', .8), (7, 1.4, 'beeps', .8), (7, 3.15, 'bpop', .9),
    (8, 0, 'typewriter', .6), (8, .3, 'rustle', .6), (8, 1.8, 'bpop', 1.0), (8, 1.9, 'sigh', .7), (8, 2.66, 'ding', .7), (8, 2.95, 'sparkle', .5), (8, 4.6, 'yawn', .5), (8, 2.10, 'bpop', 0.40), (8, 2.52, 'bpop', 0.40), (8, 2.94, 'bpop', 0.40), (8, 3.30, 'bpop', 0.40), (8, 3.36, 'bpop', 0.40), (8, 3.60, 'bpop', 0.40), (8, 3.70, 'bpop', 0.40), (8, 3.75, 'bpop', 0.40), (8, 3.78, 'bpop', 0.40), (8, 4.00, 'bpop', 0.40), (8, 4.00, 'bpop', 0.40), (8, 4.20, 'bpop', 0.40), (8, 4.20, 'bpop', 0.40), (8, 4.30, 'bpop', 0.40), (8, 4.40, 'bpop', 0.40), (8, 4.60, 'bpop', 0.40), (8, 4.62, 'bpop', 0.40), (8, 4.70, 'bpop', 0.40), (8, 4.90, 'bpop', 0.40), (8, 5.04, 'bpop', 0.40), (8, 5.20, 'bpop', 0.40), (8, 5.20, 'bpop', 0.40), (8, 5.46, 'bpop', 0.40), (8, 5.50, 'bpop', 0.40), (8, 5.70, 'bpop', 0.40), (8, 5.80, 'bpop', 0.40), (8, 5.88, 'bpop', 0.40), (8, 6.10, 'bpop', 0.40), 
    (9, .3, 'ding_low', .5), (9, .1, 'pump', .7), (9, 1.0, 'squeeze', .6), (9, 1.4, 'squeak', .5), (9, 2.0, 'boing', .8), (9, 2.5, 'boing', .8), (9, 3.0, 'thud', .8), (9, 3.05, 'sob', .7),
    (10, 0, 'crowd', .7), (10, .3, 'shout', .5), (10, 1.19, 'rustle', .7), (10, 1.3, 'ding', .6), (10, 1.6, 'sob', .5), (10, 2.8, 'whoosh', .3), (10, 3.1, 'sparkle', .6),
    (11, 0, 'birds', .6), (11, .2, 'horn', .5), (11, 3.05, 'ding', .7), (11, 3.3, 'jog', .5), (11, 3.5, 'clap', .6), (11, 4.0, 'cheer', .8), (11, 4.2, 'sparkle', .5), (11, 5.7, 'boing', .6), (11, 6.4, 'bpop', 1.0), (11, 4.38, 'bpop', 0.70), (11, 4.48, 'bpop', 0.70), (11, 4.88, 'bpop', 0.70), (11, 4.98, 'bpop', 0.70), (11, 5.38, 'bpop', 0.70), (11, 5.48, 'bpop', 0.70), (11, 5.88, 'bpop', 0.70), (11, 5.98, 'bpop', 0.70), (11, 6.38, 'bpop', 0.70), (11, 6.48, 'bpop', 0.70), (11, 6.88, 'bpop', 0.70), (11, 6.98, 'bpop', 0.70), 
]
TRANS = {2: 'whoosh', 5: 'whoosh', 8: 'whoosh', 4: 'cut', 7: 'cut', 9: 'cut', 10: 'cut'}


def lyre(total):
    """1950s swing: walking bass + plucked chord stabs (Karplus-Strong) + brushed swung hi-hat, C major, 132 bpm"""
    bpm = 140; beat = 60 / bpm; n = n_(total); out = np.zeros(n, np.float32)
    def ks(f, dur):
        N = int(SR / f); buf = rng.uniform(-1, 1, N).astype(np.float32); m = n_(dur); y = np.empty(m, np.float32)
        for i in range(m):
            y[i] = buf[i % N]; buf[i % N] = .5 * (buf[i % N] + buf[(i + 1) % N]) * .995
        return y
    cache = {}
    def pl(midi, dur, vol):
        k = (midi, round(dur, 2))
        if k not in cache:
            cache[k] = ks(440 * 2 ** ((midi - 69) / 12), dur)
        return cache[k] * vol
    prog = [(48, [64, 67, 70]), (45, [64, 67, 72]), (50, [65, 69, 72]), (43, [65, 67, 71])]          # C6 - Am7 - Dm7 - G7
    walk = lambda r: [r, r + 4, r + 7, r + 9]
    def put(x, s):
        out[s:s + len(x)] += x[:max(0, n - s)]
    bar, t = 0, 0.0
    while t < total:
        root, ch = prog[bar % 4]
        for q in range(4):
            s = n_(t + q * beat)
            if s >= n:
                break
            put(pl(walk(root)[q] - 12, beat * .95, .55), s)
            if q in (1, 3):
                for m in ch:
                    put(pl(m, beat * .5, .13), s)
            hh = hp(noise(.07), 5000) * env(n_(.07), .001, .03) * (.14 if q in (1, 3) else .08)
            put(hh, s); put(hh * .6, n_(t + q * beat + beat * .66))
        t += 4 * beat; bar += 1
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
    a11 = segs[11][0]; tt = np.arange(n) / SR; fade = 1.0; m = np.pad(m, (0, n - len(m)))[:n] * fade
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
