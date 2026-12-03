"""Quiet staccato underscore for an explainer short, made by code (no samples, nothing to license).

    y = score([(0.0, 12.4, "day"), (12.4, 30.0, "night"), ...], seed=3)    -> stereo (2, n) float array

The reference shorts all have one: pizzicato bass and a light plucked or bell melody at 100-110 BPM, 13-17 dB under
the voice, and it changes key and pattern when the story turns (competitor_analysis/reports/sound_design_guide.md).
Each section gets a mood; the mood picks scale, chord loop, melody instrument and drum feel:
    day     major, bouncy bass on 1 and the off-beats, pluck melody
    night   minor, sparse bass, vibes melody, brushes
    storm   minor, driving eighth-note bass, timpani on 1, glock stabs
    win     major one step up, glock melody, brushes on 2 and 4
    lab     dorian, musicbox arpeggio
Sections are cross-faded over half a beat so the change lands exactly on the cut.
"""
import numpy as np

import dsp as D
import instruments as I

BPM = 104.0
MOODS = {
    #        root  scale (semitones)         chords (degrees)        melody   bass rhythm (eighths with a note)     drums
    "day":   (48, [0, 2, 4, 5, 7, 9, 11], [0, 4, 5, 3], "pluck", [0, 3, 4, 6], "brush24"),
    "night": (45, [0, 2, 3, 5, 7, 8, 10], [0, 5, 3, 4], "vibes", [0, 5], "brush"),
    "storm": (43, [0, 2, 3, 5, 7, 8, 10], [0, 5, 6, 4], "glock", [0, 1, 2, 3, 4, 5, 6, 7], "timp"),
    "win":   (50, [0, 2, 4, 5, 7, 9, 11], [0, 3, 4, 0], "glock", [0, 2, 4, 6], "brush24"),
    "lab":   (47, [0, 2, 3, 5, 7, 9, 10], [0, 3, 0, 4], "musicbox", [0, 4], "brush"),
}
LIGHT_TO_MOOD = {"day": "day", "dawn": "day", "sunset": "win", "golden": "win", "night": "night", "dusk": "night",
                 "storm": "storm", "fire": "storm", "rain": "night", "lab": "lab", "indoor": "lab", "neon": "lab",
                 "morning": "day", "evening": "win", "interior": "lab", "battle": "storm", "war": "storm"}


def mood_of(light):
    return LIGHT_TO_MOOD.get((light or "day").lower(), "day")


def _note(scale, root, deg, octave=0):
    o, d = divmod(deg, len(scale))
    return root + scale[d] + 12 * (o + octave)


def _section(dur, mood, r, bar0):
    root, scale, chords, mel, bass_hits, drums = MOODS[mood]
    L = np.zeros(D.ns(dur + 2.5)); R = np.zeros_like(L)
    e = 60.0 / BPM / 2                                         # one eighth note
    nbars = int(np.ceil(dur / (8 * e))) + 1
    cache = {}

    def inst(kind, m, vel):
        key = (kind, m, round(vel, 2))
        if key not in cache:
            f = I.m2f(m)
            cache[key] = (I.pluck(f, vel, r, 0.5, bright=0.35) if kind == "bass" else
                          I.pluck(f, vel, r, 0.6, bright=0.7) if kind == "pluck" else
                          I.vibes(f, vel, r, 1.2) if kind == "vibes" else
                          I.glock(f, vel, r, 1.0) if kind == "glock" else I.musicbox(f, vel, r, 1.0))
        return cache[key]

    def put(x, t, g, pan):
        x = D.fades(np.asarray(x, float), 0.0005, 0.03) if x.ndim == 1 else x
        i = D.ns(t)
        if i >= len(L):
            return
        n = min(len(x), len(L) - i)
        L[i:i + n] += x[:n] * g * np.sqrt(0.5 * (1 - pan)); R[i:i + n] += x[:n] * g * np.sqrt(0.5 * (1 + pan))

    motifs = [[0, 2, 4, 2], [4, 2, 0, -1], [0, 4, 7, 4], [2, 4, 5, 4]]
    for b in range(nbars):
        deg = chords[(bar0 + b) % len(chords)]
        tb = b * 8 * e
        for k in bass_hits:                                    # staccato pizzicato bass, root and fifth
            m = _note(scale, root - 12, deg + (4 if k in (3, 7) else 0))
            put(inst("bass", m, 0.85 if k == 0 else 0.6), tb + k * e, 1.0, -0.15)
        mot = motifs[(bar0 + b) % len(motifs)]                 # melody: a 4-note motif on the off-beats, skip some
        for j, k in enumerate((1, 3, 5, 7)):
            if r.random() < 0.25:
                continue
            m = _note(scale, root + 12, deg + mot[j])
            put(inst(mel, m, 0.55), tb + k * e, 0.55, 0.35)
        if drums == "brush24":
            for k in (2, 6):
                put(I.brush(0.4, r, 0.25), tb + k * e, 0.35, 0.0)
        elif drums == "brush" and b % 2 == 1:
            put(I.brush(0.3, r, 0.3), tb + 4 * e, 0.3, 0.0)
        elif drums == "timp":
            put(I.timpani(I.m2f(_note(scale, root - 12, deg)), 0.6, r, 1.2), tb, 0.6, 0.0)
    return np.vstack([L, R]), nbars


def score(sections, seed=3):
    """sections: [(t0, t1, mood_or_light)] -> stereo array covering 0..last t1"""
    r = D.rng(seed)
    end = max(t1 for _, t1, _ in sections)
    out = np.zeros((2, D.ns(end + 3)))
    xf = D.ns(60.0 / BPM / 4)
    bar = 0
    for t0, t1, mood in sections:
        mood = mood if mood in MOODS else mood_of(mood)
        y, nb = _section(t1 - t0 + 0.4, mood, r, bar)
        bar += nb
        n = D.ns(t1 - t0) + xf
        y = y[:, :n]
        env = np.ones(y.shape[1])
        if t0 > 0:
            env[:xf] = np.linspace(0, 1, xf)
        env[-xf:] = np.linspace(1, 0, xf)
        i = max(0, D.ns(t0) - xf // 2)
        m = min(y.shape[1], out.shape[1] - i)
        out[:, i:i + m] += y[:, :m] * env[:m]
    return out[:, :D.ns(end)]


if __name__ == "__main__":
    import sys, wave
    y = score([(0, 6, "day"), (6, 12, "night"), (12, 18, "storm"), (18, 24, "win")])
    y = y / np.max(np.abs(y)) * 0.8
    with wave.open(sys.argv[1] if len(sys.argv) > 1 else "underscore_demo.wav", "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(D.SR)
        w.writeframes((y.T * 32767).astype(np.int16).tobytes())
