"""CATS short: synthesized tonal SFX (no hiss) on the acting beats + a bouncy swing bed (walking bass, plucked chords, brushes) + voice, ducked -> mix.wav"""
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

# ---- no-oceans extras (all tonal / thumpy: no hiss)
def _bpop(seed=0):
    r = np.random.default_rng(seed); f = r.uniform(700, 1300); d = .07
    return (tone(f, f * .35, d) * env(n_(d), .0005, .025) * .9).astype(np.float32)
SFX['bpop'] = lambda: _bpop(3)
SFX['dropfall'] = lambda: tone(1900, 500, .9) * env(n_(.9), .01, .85, 1) * .18
SFX['slurp'] = lambda: lp(tone(260, 520, 1.6, 'saw') * (1 + .6 * np.sin(np.arange(n_(1.6)) / SR * 2 * np.pi * 11)), 1400) * np.sin(np.linspace(0, np.pi, n_(1.6))) ** .4 * .16
SFX['burp'] = lambda: lp(tone(110, 75, .45, 'saw'), 600) * env(n_(.45), .02, .35, 1) * .5
SFX['chatter'] = lambda: S_((np.pad(SFX['click']() * .5, (n_(o), 0)) for o in np.arange(0, 2.2, .07)), 2.3)
SFX['fry'] = lambda: S_((np.pad(tone(f, f * .6, .03) * env(n_(.03), .001, .01) * .12, (n_(o), 0)) for f, o in zip(rng.uniform(1500, 3000, 40), np.sort(rng.uniform(0, 3.0, 40)))), 3.1)
SFX['pant'] = lambda: np.concatenate([np.pad(lp(tone(240, 200, .16, 'saw'), 800) * np.sin(np.linspace(0, np.pi, n_(.16))) * .08, (0, n_(.19)))] * 14)
SFX['inflate'] = lambda: lp(tone(180, 620, 1.4, 'saw'), 1200) * np.sin(np.linspace(0, np.pi, n_(1.4))) ** .3 * .14
SFX['pumpk'] = lambda: S_([np.pad(fit(lp(tone(90, 60, .12, 'saw'), 500) * env(n_(.12), .003, .08) * .6, n_(.25)) + tone(300, 700, .25) * env(n_(.25), .02, .2) * .08, (n_(o), 0)) for o in np.arange(0, 3.0, .42)], 3.2)
# ---- money extras (tonal only)
def _moo(d=.9, f0=150, f1=118):
    n = n_(d); tt = np.arange(n) / SR; vib = 1 + .03 * np.sin(2 * np.pi * 5.5 * tt)
    ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, n) * vib) / SR; x = (2 * ((ph / (2 * np.pi)) % 1) - 1).astype(np.float32)
    return (lp(x, 750) * np.sin(np.linspace(0, np.pi, n)) ** .5 * .55).astype(np.float32)
SFX['moo'] = lambda: _moo(.9); SFX['moo_sad'] = lambda: _moo(1.1, 130, 92)
SFX['beep'] = lambda: np.concatenate([tone(1800, 1800, .1, 'square') * env(n_(.1), .003, .08) * .12, np.zeros(n_(.05), np.float32), tone(2400, 2400, .14, 'square') * env(n_(.14), .003, .1) * .12])
SFX['chomp'] = lambda: np.concatenate([np.pad(lp(tone(140, 80, .09, 'saw'), 600) * env(n_(.09), .002, .05) * .7, (0, n_(.13)))] * 4)
SFX['stamp'] = lambda: lp(tone(120, 60, .15, 'saw'), 500) * env(n_(.15), .002, .09) * .9
SFX['grunt'] = lambda: lp(tone(170, 120, .3, 'saw'), 700) * env(n_(.3), .02, .2) * .35
# (scene, t, sfx, vol) - t in seconds from the scene start (timeline.json)
# ---- cat extras (tonal only, no hiss)
def _meow(d=.55, f0=520, fpk=780, f1=430, vib=0.0):
    n = n_(d); u = np.linspace(0, 1, n); f = np.where(u < .35, f0 + (fpk - f0) * np.sin(u / .35 * np.pi / 2), fpk + (f1 - fpk) * ((u - .35) / .65) ** .8)
    f = f * (1 + vib * np.sin(2 * np.pi * 7 * u * d)); ph = 2 * np.pi * np.cumsum(f) / SR; x = (2 * ((ph / (2 * np.pi)) % 1) - 1).astype(np.float32)
    m = np.sin(np.pi * u) ** 1.5; y = lp(x, 900) * (1 - m) + lp(x, 2600) * m
    return (y * np.sin(np.pi * u) ** .6 * .5).astype(np.float32)
SFX['meow'] = lambda: _meow(); SFX['hmph'] = lambda: _meow(.3, 420, 500, 330); SFX['yowl'] = lambda: _meow(1.0, 600, 980, 520, .04) * 1.2
def _purr(d=1.6):
    n = n_(d); tt = np.arange(n) / SR; x = lp(tone(110, 104, d, 'saw'), 360) * (.4 + .6 * (.5 + .5 * np.sin(2 * np.pi * 24 * tt)) ** 2)
    return (x * np.minimum(1, np.minimum(tt / .2, (d - tt) / .3)) * .9).astype(np.float32)
SFX['purr'] = lambda: _purr()
SFX['snap'] = lambda: S_([tone(1400, 260, .07) * env(n_(.07), .001, .03) * .9, tone(180, 90, .12) * env(n_(.12), .002, .06) * .5], .12)
SFX['swoosh'] = lambda: tone(260, 900, .32) * np.sin(np.linspace(0, np.pi, n_(.32))) * .22
SFX['harp'] = lambda: S_((np.pad(tone(f, f, .7) * env(n_(.7), .002, .4) * .12, (n_(o), 0)) for f, o in zip((523, 659, 784, 1047, 1319, 1568), np.arange(6) * .09)), 1.3)
SFX['razor'] = lambda: lp(tone(140, 140, 1.8, 'saw'), 1200) * .1 * (1 + .3 * np.sin(np.arange(n_(1.8)) / SR * 2 * np.pi * 30)) * np.minimum(1, np.arange(n_(1.8)) / n_(.1))
SFX['squeak2'] = lambda: np.concatenate([tone(2800, 3600, .07) * env(n_(.07), .003, .05) * .25, np.zeros(n_(.05), np.float32), tone(3000, 3900, .06) * env(n_(.06), .003, .04) * .25])
SFX['box'] = lambda: lp(tone(160, 90, .18, 'saw'), 500) * env(n_(.18), .002, .1) * .7
# glasses sounds (tonal, no hiss)
SFX['clink'] = lambda: S_([tone(3100, 3050, .5) * env(n_(.5), .001, .18) * .25, np.pad(tone(4300, 4250, .35) * env(n_(.35), .001, .12) * .18, (n_(.07), 0))], .6)
SFX['dong'] = lambda: S_([tone(f, f, 1.6) * env(n_(1.6), .002, .7) * v for f, v in [(196, .5), (392, .25), (588, .12), (523, .08)]], 1.6)
SFX['oink'] = lambda: np.concatenate([lp(tone(330, 240, .16, 'saw'), 1400) * env(n_(.16), .01, .1) * .35, np.zeros(n_(.05), np.float32)] * 2)
SFX['grind'] = lambda: np.concatenate([lp(tone(150, 165, .16, 'saw'), 1100) * np.sin(np.linspace(0, np.pi, n_(.16))) * .12, np.zeros(n_(.04), np.float32)] * 9)
SFX['boom'] = lambda: S_([tone(90, 45, .7) * env(n_(.7), .003, .35) * .9, tone(180, 90, .3) * env(n_(.3), .003, .12) * .3], .7)
SFX['snipsnip'] = lambda: np.concatenate([np.pad(S_([SFX['click']() * 1.2, tone(2600, 2200, .05) * env(n_(.05), .001, .02) * .25], .06), (0, n_(.1)))] * 3)
SFX['bonk'] = lambda: S_([tone(520, 380, .25) * env(n_(.25), .001, .1) * .6, tone(140, 90, .3) * env(n_(.3), .002, .12) * .7], .35)
SFX['clang'] = lambda: S_([tone(f, f * .99, .6) * env(n_(.6), .001, .2) * v for f, v in [(1250, .3), (1870, .22), (2630, .15), (900, .2)]], .6)
SFX['creakw'] = lambda: lp(tone(180, 260, .6, 'saw'), 900) * env(n_(.6), .05, .5, 1) * .12
SFX['thump'] = lambda: S_([tone(110, 60, .3) * env(n_(.3), .002, .12) * .9], .3)
SFX['engine'] = lambda: lp(tone(90, 160, 1.6, 'saw'), 700) * np.sin(np.linspace(0, np.pi, n_(1.6))) * .35
SFX['horn'] = lambda: np.concatenate([lp(tone(420, 420, .18, 'square'), 1800) * env(n_(.18), .01, .15, 1) * .18, np.zeros(n_(.08), np.float32)] * 2)
SFX['brake'] = lambda: tone(2200, 1800, .6) * np.linspace(1, 0, n_(.6)) * .08
SFX['crank'] = lambda: np.concatenate([tone(300, 260, .1, 'saw') * env(n_(.1), .005, .08) * .12, np.zeros(n_(.08), np.float32)] * 4)
# roller skates sounds (tonal, no hiss)
def _roll(d):
    n = n_(d); tt = np.arange(n) / SR
    x = lp(tone(62, 66, d, 'saw'), 260) * (1 + .5 * np.sin(2 * np.pi * 19 * tt)) * .9 + tone(124, 128, d) * .08 * (1 + np.sin(2 * np.pi * 7 * tt))
    clk = S_((np.pad(tone(420, 300, .03) * env(n_(.03), .001, .012) * .25, (n_(o), 0)) for o in np.arange(0, d - .05, .14)), d)
    return ((x + clk) * np.minimum(1, np.minimum(tt / .15, (d - tt) / .25))).astype(np.float32)
SFX['roll'] = lambda: _roll(3.8); SFX['roll6'] = lambda: _roll(5.7); SFX['roll2'] = lambda: _roll(1.8); SFX['roll4'] = lambda: _roll(4.0)
def _violin(notes, dn=.12, vol=.12):
    out = []
    for f in notes:
        n = n_(dn); tt = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 6 * tt))) / SR
        x = (2 * ((ph / (2 * np.pi)) % 1) - 1).astype(np.float32); out.append(lp(x, 3200) * env(n, .01, dn * .9, 1) * vol)
    return np.concatenate(out)
SFX['violin'] = lambda: _violin([659, 784, 880, 988, 880, 784, 880, 1047, 988, 880, 784, 659])
SFX['violin_panic'] = lambda: _violin([988, 1175, 1319, 1480, 1319, 1568, 1760, 1976], .09, .14)
SFX['glass'] = lambda: S_([*(np.pad(tone(f, f * .98, .35) * env(n_(.35), .001, .14) * .18, (n_(o), 0)) for f, o in zip(rng.uniform(2400, 5200, 14), np.sort(rng.uniform(0, .6, 14)))), SFX['bonk']() * .7], .95)
SFX['snap'] = lambda: S_([tone(1400, 260, .07) * env(n_(.07), .001, .03) * .9, tone(180, 90, .12) * env(n_(.12), .002, .06) * .5], .12)
SFX['slip'] = lambda: tone(900, 260, .35) * env(n_(.35), .01, .3, 1) * .25
# ---- Disney-origin short (all tonal: no hiss)
def _train(d):
    out = np.zeros(n_(d), np.float32)
    for k, o in enumerate(np.arange(0, d - .2, .55)):
        for dt in (0, .14):
            x = S_([tone(95, 70, .12) * env(n_(.12), .002, .06) * .8, tone(420, 380, .04) * env(n_(.04), .001, .015) * .12], .12); s0 = n_(o + dt); out[s0:s0 + len(x)] += x[:len(out) - s0]
    return out
SFX['train5'] = lambda: _train(4.8); SFX['train2'] = lambda: _train(2.0); SFX['train6'] = lambda: _train(5.9)
SFX['scribble'] = lambda: S_((np.pad(tone(f, f * .9, .035) * env(n_(.035), .001, .015) * .14, (n_(o), 0)) for f, o in zip(rng.uniform(1300, 2100, 26), np.arange(0, 1.0, .038))), 1.05)
SFX['zip'] = lambda: tone(380, 1700, .16) * env(n_(.16), .005, .14, 1) * .22
def _tune(notes, dn=.18, vol=.13):
    out = []
    for f in notes:
        out.append(lp(tone(f, f, dn, 'square'), 2600) * env(n_(dn), .004, dn * .8) * vol if f else np.zeros(n_(dn), np.float32))
    return np.concatenate(out)
SFX['tune'] = lambda: _tune([523, 659, 784, 659, 523, 0, 587, 698, 880, 698, 587, 0, 659, 784, 1047, 784, 659, 523, 0, 784, 659, 523])
SFX['cheer'] = lambda: S_([tone(f, f * 1.08, 1.2, 'saw') * env(n_(1.2), .06, 1.0, 1) * .045 * (1 + .4 * np.sin(np.arange(n_(1.2)) / SR * 2 * np.pi * r)) for f, r in [(240, 5), (300, 6.3), (350, 4.4), (410, 7.1), (275, 5.6)]], 1.2)
def _trem(x, hz, k=.6):
    return x * (1 - k + k * (.5 + .5 * np.sin(np.arange(len(x)) / SR * 2 * np.pi * hz)))
SFX['clang'] = lambda: sum(tone(f, f * .995, .6) * env(n_(.6), .001, .45, 1.5) * a for f, a in ((1250, .16), (1873, .11), (2655, .08), (3410, .05)))
SFX['vroom'] = lambda: np.concatenate([lp(_trem(tone(70, 150, .7, 'saw'), 24, .7), 900) * np.linspace(.2, .6, n_(.7)), lp(_trem(tone(150, 100, .9, 'saw'), 20, .7), 800) * np.linspace(.6, 0, n_(.9))])
SFX['idle'] = lambda: lp(_trem(tone(58, 58, 2.5, 'saw'), 17, .8), 600) * np.minimum(1, np.minimum(np.arange(n_(2.5)) / n_(.1), np.arange(n_(2.5))[::-1] / n_(.4))) * .4
SFX['propw'] = lambda: lp(_trem(tone(95, 120, 1.1, 'square'), 32, .9), 700) * np.sin(np.linspace(0, np.pi, n_(1.1))) ** .4 * .25
SFX['plane'] = lambda: lp(_trem(tone(130, 92, 4.2, 'saw'), 38, .7), 700) * np.sin(np.linspace(0, np.pi, n_(4.2))) ** .6 * .35
SFX['horn'] = lambda: np.concatenate([(tone(392, 392, .22, 'square') + tone(494, 494, .22, 'square')) * env(n_(.22), .01, .18) * .08, np.zeros(n_(.06), np.float32), (tone(392, 392, .3, 'square') + tone(494, 494, .3, 'square')) * env(n_(.3), .01, .25) * .08])
SFX['squeak'] = lambda: S_([np.pad(tone(880, 1240, .16, 'saw') * env(n_(.16), .01, .14, 1) * .05 + fit(tone(620, 520, .1) * env(n_(.1), .002, .06) * .12, n_(.16)), (n_(o), 0)) for o in np.arange(0, 3.4, .39)], 3.5)
SFX['squeak2'] = lambda: S_([np.pad(tone(880, 1240, .16, 'saw') * env(n_(.16), .01, .14, 1) * .05 + fit(tone(620, 520, .1) * env(n_(.1), .002, .06) * .12, n_(.16)), (n_(o), 0)) for o in np.arange(0, 1.3, .31)], 1.4)
SFX['knock'] = lambda: tone(150, 95, .12) * env(n_(.12), .001, .06) * .9 + fit(tone(420, 300, .05) * env(n_(.05), .001, .02) * .3, n_(.12))
SFX['slap'] = lambda: fit(tone(1500, 380, .07) * env(n_(.07), .001, .03) * .6, n_(.1)) + tone(240, 120, .1) * env(n_(.1), .001, .05) * .5
SFX['clink'] = lambda: S_([tone(f, f, .7) * env(n_(.7), .001, .3) * v for f, v in [(2650, .22), (3980, .12), (5300, .06)]], .7)
SFX['sob'] = lambda: np.concatenate([tone(520, 380, .18, 'saw') * env(n_(.18), .02, .14, 1) * .07, np.zeros(n_(.08), np.float32)] * 3)
SFX['tapp'] = lambda: tone(900, 700, .04) * env(n_(.04), .001, .02) * .5
SFX['wobble'] = lambda: tone(300, 300, .7) * (1 + .5 * np.sin(np.arange(n_(.7)) / SR * 2 * np.pi * 9)) * env(n_(.7), .01, .6, 1) * .12
# ---- Crassus short (all tonal: no hiss)
SFX['crackle'] = lambda: S_([lp(_trem(tone(70, 80, 2.0, 'saw'), 9, .6), 300) * .25 * np.sin(np.linspace(0, np.pi, n_(2.0))) ** .3,
    *(np.pad(tone(f, f * .5, .025) * env(n_(.025), .001, .01) * .18, (n_(o), 0)) for f, o in zip(rng.uniform(600, 1600, 30), np.sort(rng.uniform(0, 1.95, 30))))], 2.0)
SFX['splosh'] = lambda: S_([tone(700, 160, .35) * env(n_(.35), .002, .25) * .4, *(np.pad(tone(f, f * .6, .08) * env(n_(.08), .001, .05) * .2, (n_(o), 0)) for f, o in zip(rng.uniform(900, 1800, 8), np.sort(rng.uniform(.05, .5, 8))))], .6)
SFX['swish'] = lambda: tone(300, 900, .22) * env(n_(.22), .02, .2, 1) * .18
SFX['thunk'] = lambda: S_([tone(260, 120, .15) * env(n_(.15), .001, .07) * .7, tone(1400, 900, .05) * env(n_(.05), .001, .02) * .2], .2)
SFX['glug'] = lambda: np.concatenate([np.pad(tone(180, 320, .12) * env(n_(.12), .01, .1) * .4, (0, n_(.06)))] * 5)
SFX['tada'] = lambda: S_([np.pad(tone(f, f, .5, 'square') * env(n_(.5), .005, .4) * .06, (n_(o), 0)) for f, o in [(523, 0), (659, .08), (784, .16), (1047, .24)]], .9)
SFX['step'] = lambda: tone(130, 80, .08) * env(n_(.08), .002, .04) * .6
# ---- Mike the headless chicken (all tonal: no hiss)
def _cluck(d=.13, f0=720, f1=520):
    n = n_(d); tt = np.arange(n) / SR; x = lp(tone(f0, f1, d, 'saw'), 2200) * (1 + .5 * np.sin(2 * np.pi * 40 * tt))
    return (x * env(n, .005, d * .8) * .22).astype(np.float32)
SFX['cluck'] = lambda: np.concatenate([np.pad(_cluck(), (0, n_(.07))), np.pad(_cluck(.11, 680, 500), (0, n_(.07))), _cluck(.2, 760, 560)])
SFX['bawk'] = lambda: np.concatenate([np.pad(_cluck(.12), (0, n_(.12))), _cluck(.3, 820, 600)] * 3)
SFX['crowg'] = lambda: np.concatenate([_cluck(.2, 600, 760), _cluck(.25, 760, 900), _cluck(.55, 900, 380) * np.linspace(1, .3, n_(.55))])
SFX['chop'] = lambda: S_([tone(200, 70, .25) * env(n_(.25), .001, .12) * 1.0, tone(1600, 700, .06) * env(n_(.06), .001, .025) * .35], .3)
SFX['drip'] = lambda: np.concatenate([np.pad(tone(1300, 2200, .07) * env(n_(.07), .002, .05) * .25, (0, n_(.3)))] * 3)
SFX['boing2'] = lambda: tone(220, 520, .35) * (1 + .4 * np.sin(np.arange(n_(.35)) / SR * 2 * np.pi * 18)) * env(n_(.35), .005, .3, 1) * .25
SFX['knockk'] = lambda: np.concatenate([np.pad(SFX['knock'](), (0, n_(.1)))] * 2)
SFX['waves'] = lambda: S_([lp(_trem(tone(80, 70, 3.0, 'saw'), .7, .8), 260) * .35 * np.sin(np.linspace(0, np.pi, n_(3.0))) ** .5], 3.0)
SFX['gullc'] = lambda: np.concatenate([tone(1500, 1100, .18, 'saw') * env(n_(.18), .01, .15) * .06, np.zeros(n_(.06), np.float32)] * 3)
SFX['snore'] = lambda: S_([lp(tone(95, 120, .9, 'saw'), 500) * np.sin(np.linspace(0, np.pi, n_(.9))) ** 2 * .16, np.pad(tone(700, 1100, .35) * np.sin(np.linspace(0, np.pi, n_(.35))) * .06, (n_(1.0), 0))], 1.4)
SFX['tom'] = lambda: tone(150, 90, .14) * env(n_(.14), .001, .07) * .6
SFX['drumroll'] = lambda: S_((np.pad(SFX['tom']() * (.6 + .4 * (i % 2)), (n_(i * .07), 0)) for i in range(12)), 1.0)
SFX['march'] = lambda: S_((np.pad(SFX['tom']() * (.9 if i % 2 == 0 else .55), (n_(i * .4), 0)) for i in range(9)), 3.8)
SFX['walks'] = lambda: S_((np.pad(SFX['tapp']() * .5, (n_(i * .26), 0)) for i in range(8)), 2.2)
def Z(sid, t, n=1): return [(sid, t + i * 1.45, 'snore', .45) for i in range(n)]
SFX['honk'] = lambda: S_([lp(tone(420, 380, .35, 'saw'), 1400) * env(n_(.35), .01, .2) * .2, np.pad(lp(tone(400, 340, .3, 'saw'), 1400) * env(n_(.3), .01, .2) * .18, (n_(.4), 0))], .8)
SFX['flyb'] = lambda: lp(tone(210, 230, 1.2, 'saw'), 900) * (1 + .5 * np.sin(np.arange(n_(1.2)) / SR * 2 * np.pi * 9)) * np.sin(np.linspace(0, np.pi, n_(1.2))) * .07
SFX['bubb'] = lambda: S_((np.pad(tone(500 + 90 * i, 900 + 90 * i, .06) * env(n_(.06), .002, .04) * .25, (n_(i * .13), 0)) for i in range(9)), 1.3)
SFX['gpop'] = lambda: S_((np.pad(SFX['bpop']() * .5, (n_(o), 0)) for o in (0, .2, .4, .65, .9)), 1.2)
SFX['squeakm'] = lambda: tone(2200, 2800, .12) * env(n_(.12), .005, .08) * .25
CUES = [
    (1, .2, 'ding', .3), (1, .65, 'boing2', .35), (1, .9, 'flyb', .5), (1, 3.1, 'hmph', .3), (1, 3.4, 'hmph', .3), (1, 3.7, 'hmph', .3), (1, 4.0, 'hmph', .3), (1, 4.45, 'bonk', .6), (1, 5.9, 'jingle', .45), (1, 6.0, 'tada', .35),
    (2, .2, 'chime', .3), (2, 1.8, 'clink', .3), (2, 2.3, 'ticks', .35), (2, 4.6, 'gpop', .6), (2, 4.7, 'cheer', .3), (2, 5.4, 'wobble', .3),
    (3, .1, 'boing2', .3), (3, 1.25, 'squeakm', .5), (3, 1.4, 'squeakm', .4), (3, 1.3, 'sparkle', .3), (3, 2.0, 'dong', .3),
    (4, .2, 'chime', .3), (4, 1.3, 'sparkle', .35), (4, 1.5, 'squeakm', .25), (4, 1.7, 'squeakm', .25), (4, 2.6, 'hmph', .3), (4, 3.3, 'harp', .3),
    (5, .8, 'clink', .3), (5, 1.8, 'wobble', .3), (5, 2.5, 'snap', .4), (5, 3.25, 'honk', .6), (5, 3.95, 'bubb', .5), (5, 4.6, 'bubb', .5),
    (6, .3, 'sparkle', .35), (6, 1.4, 'boing2', .3), (6, 2.3, 'bonk', .4), (6, 2.7, 'tapp', .4), (6, 2.85, 'tapp', .4), (6, 3.0, 'tapp', .4), (6, 3.7, 'tada', .4), (6, 3.9, 'wobble', .3),
    (7, .0, 'walks', .45), (7, 1.4, 'walks', .4), (7, 2.0, 'boing2', .4), (7, 2.1, 'squeakm', .4), (7, 3.2, 'sparkle', .45), (7, 3.4, 'chime', .3), (7, 4.35, 'tada', .4),
    (8, .3, 'ding', .3), (8, 1.0, 'tada', .45), (8, 1.1, 'cheer', .45), (8, 1.25, 'jingle', .45), (8, 1.6, 'hmph', .35), (8, 2.1, 'gpop', .5), (8, 4.45, 'harp', .4), (8, 4.6, 'sparkle', .35),
    (9, .4, 'chime', .3), (9, 2.7, 'dong', .3), *Z(9, 3.6, 2), (9, 5.4, 'flyb', .5), (9, 6.1, 'boing2', .4), (9, 6.15, 'sparkle', .35),
]
TRANS = {}


def lyre(total):
    """1950s swing: walking bass + plucked chord stabs (Karplus-Strong) + brushed swung hi-hat, C major, 132 bpm"""
    bpm = 116; beat = 60 / bpm; n = n_(total); out = np.zeros(n, np.float32)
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
    prog = [(45, [64, 69, 72]), (43, [62, 67, 71]), (41, [60, 65, 69]), (40, [59, 64, 68])]          # Am - G - F - E: dusty desert western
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
            hh = tone(1650, 1500, .05) * env(n_(.05), .001, .02) * (.07 if q in (1, 3) else .04)   # woodblock tick instead of a hi-hat (no hiss)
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
    W = {int(k): v for k, v in json.load(open('warp.json')).items()} if os.path.exists('warp.json') else {}
    nt = lambda sid, t: float(np.interp(t, [p[1] for p in W[sid]], [p[0] for p in W[sid]])) if sid in W else t
    for sid, t, name, vol in CUES:
        add(SFX[name](), segs[sid][0] + nt(sid, t), vol)
    m = np.zeros(1, np.float32)  # no music (CB: "убери музыку")
    m = np.pad(m, (0, n - len(m)))[:n]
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
