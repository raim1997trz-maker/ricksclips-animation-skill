"""THOUGHTS long video ch. 0-1: tonal SFX only (no hiss / noise beds: user request) + the SLEEPY BOB jingle motif + plucked bed, voice ducked -> mix.wav"""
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
SFX['clank'] = lambda: (tone(520, 500, .25, 'square') * .05 + tone(1310, 1290, .25) * .12) * env(n_(.25), .001, .12)
SFX['horn'] = lambda: (tone(520, 540, .5, 'saw') * .07 + tone(780, 800, .5, 'saw') * .04) * env(n_(.5), .02, .45, 1)

# ---- thoughts extras: everything tonal, no noise hiss
def _bell(f, d, v=.2):
    return (tone(f, f, d) * .7 + tone(f * 2, f * 2, d) * .25 + tone(f * 3.01, f * 3.01, d) * .1) * env(n_(d), .003, d * .5) * v
MEL = [(72, 0, .22), (76, .22, .22), (79, .44, .22), (76, .66, .22), (77, .9, .22), (81, 1.12, .22), (79, 1.34, .5)]   # "Slee-py Bob, Slee-py Bob!"
def jingle_mel(shift=0, v=.25, d=2.0):
    return S_([np.pad(_bell(440 * 2 ** ((m + shift - 69) / 12), L + .2, v), (n_(o), 0)) for m, o, L in MEL] + [np.pad(_bell(440 * 2 ** ((m + shift - 69 - 12) / 12), .3, v * .6), (n_(o), 0)) for m, o, L in MEL[::2]], d)
SFX['sleepybob'] = lambda: jingle_mel(0, .25)
SFX['sleepybob_soft'] = lambda: jingle_mel(-12, .18)
SFX['blip'] = lambda: (tone(620, 1240, .09) * .5 + tone(1240, 1860, .09) * .2) * env(n_(.09), .002, .05)
SFX['meow'] = lambda: np.concatenate([lp(tone(620, 860, .16, 'saw'), 1800) * env(n_(.16), .02, .1), lp(tone(860, 540, .34, 'saw'), 1400) * env(n_(.34), .01, .28)]) * .22
SFX['drips'] = lambda: S_((np.pad(tone(f, f * .7, .05) * env(n_(.05), .001, .02) * .05, (n_(o), 0)) for f, o in zip(rng.uniform(1600, 3400, 160), np.sort(rng.uniform(0, 6.9, 160)))), 7.0)
SFX['zap'] = lambda: tone(120, 140, .9, 'saw') * .12 * (1 + .8 * np.sign(np.sin(np.arange(n_(.9)) / SR * 2 * np.pi * 31))) * env(n_(.9), .002, .6, 1)
SFX['hum'] = lambda: (tone(55, 55, 18.6) * .5 + tone(110, 110, 18.6) * .15) * .25 * np.minimum(1, np.minimum(np.arange(n_(18.6)) / n_(.5), np.arange(n_(18.6))[::-1] / n_(.3)))
SFX['dingdong'] = lambda: np.concatenate([_bell(659, .45, .3), _bell(523, .8, .3)])
SFX['focus'] = lambda: tone(260, 780, 2.4) * .08 * (1 + .5 * np.sin(np.arange(n_(2.4)) / SR * 2 * np.pi * 9)) * np.sin(np.linspace(0, np.pi, n_(2.4))) ** .5
SFX['kibble'] = lambda: S_((np.pad(tone(f, f * .8, .03) * env(n_(.03), .001, .012) * .25, (n_(o), 0)) for f, o in zip(rng.uniform(900, 2200, 40), np.sort(rng.uniform(0, .9, 40)))), 1.0)
SFX['alarm'] = lambda: np.concatenate([np.pad(tone(1760, 1760, .08, 'square') * .05, (0, n_(.06)))] * 6)
SFX['crunchy'] = lambda: S_((np.pad(tone(f, f * .6, .04) * env(n_(.04), .001, .015) * .3, (n_(o), 0)) for f, o in zip(rng.uniform(300, 700, 10), np.arange(0, .6, .06))), .7)
CUES = [
    (1, .0, 'hum', .5), (1, .05, 'ding', .5), (1, .9, 'blip', .5), (1, 1.15, 'blip', .5), (1, 1.4, 'blip', .5), (1, 1.65, 'blip', .5),
    (2, 3.0, 'ding_low', .35), (2, 5.0, 'cricket', 1.4),
    (3, .5, 'blip', .7), (3, 1.1, 'blip', .7), (3, 1.7, 'blip', .7), (3, 2.3, 'blip', .7), (3, 3.15, 'boing', .45), (3, 3.7, 'blip', .7),
    (4, .9, 'blip', .7), (4, 1.0, 'sleepybob', .35), (4, 3.75, 'sleepybob', 1.0), (4, 4.6, 'ding', .6),
    (5, .0, 'drips', 1.0), (5, .3, 'thunder', .45), (5, 4.5, 'boing', .3),
    (6, .0, 'drips', 1.0), (6, 1.88, 'thunder', 1.2), (6, 1.9, 'zap', 1.0), (6, 2.0, 'thunder', .6), (6, 4.25, 'thud', 1.0), (6, 3.35, 'ding_low', .4),
    (7, .0, 'alarm', .8), (7, .85, 'blip', .6), (7, 1.25, 'blip', .6), (7, 1.65, 'blip', .6), (7, 2.05, 'blip', .6), (7, 2.4, 'blip', .6), (7, 2.7, 'meow', .5),
    (8, .2, 'meow', .7), (8, 1.0, 'meow', .9), (8, 1.9, 'meow', 1.0), (8, 1.75, 'kibble', .9), (8, 2.8, 'crunchy', .8),
    (9, .0, 'dingdong', .7), (9, .4, 'blip', .7), (9, 2.0, 'squeak', .4), (9, 3.0, 'chime', .5), (9, 3.5, 'sparkle', .6),
    (10, .1, 'creak_door', .6), (10, .3, 'steps', .8), (10, 1.6, 'focus', .8), (10, 2.4, 'blip', .6),
    (11, .35, 'blip', .7), (11, .45, 'sleepybob', .45), (11, 2.45, 'sleepybob', .45), (11, 3.15, 'sleepybob', 1.0),
    (12, .3, 'sleepybob', .25), (12, 2.3, 'sleepybob', .25), (12, 4.3, 'sleepybob', .25), (12, 6.3, 'sleepybob_soft', .9), (12, 6.35, 'blip', .5),
]
TRANS = {}


def lyre(total):
    """1950s swing: walking bass + plucked chord stabs (Karplus-Strong) + brushed swung hi-hat, C major, 132 bpm"""
    bpm = 118; beat = 60 / bpm; n = n_(total); out = np.zeros(n, np.float32)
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
    prog = [(45, [60, 64, 67]), (41, [60, 65, 69]), (43, [62, 67, 71]), (40, [59, 64, 67])]           # Am - F - G - Em: curious, a little mysterious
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
    m = np.pad(m, (0, n - len(m)))[:n]
    for s0 in (5, 6):                                            # storm: music drops away
        a, b = segs[s0]; m[n_(a):n_(b)] *= .35
    for s0, t0, d0 in ((4, 3.6, 1.6), (11, .3, 4.3)):           # duck the bed under the jingle
        a = segs[s0][0] + t0; m[n_(a):n_(a + d0)] *= .3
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
