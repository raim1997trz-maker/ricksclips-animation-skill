"""Ambience and effects for a studio episode, made by code (templates/audio): one bed per location from the Location
Bible, plus the film's one-shots (steps, whoosh on a location change, ding on a take / put).

    python project/audio/ambience.py <episode dir> <location_bible.json>   -> <episode>/out/mix.wav

Beds by biome: forest = breeze + birds + river; cave = low rumble + water drips + far drops; lab = mains hum + air +
soft beeps; city = rain + traffic rumble + passing cars; anything else = room tone.
"""
import json, os, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(SKILL, "tools"))
import sfx_track as T                    # noqa: E402  (its one-shots, steps, wav writer)
D, G = T.D, T.G
mono, norm, put, db = T.mono, T.norm, T.put, T.db


def bed(biome, weather, dur, r):
    n = D.ns(dur); t = np.arange(n) / D.SR
    if biome == "forest":
        y = mono(G.breeze(dur, r, level=.6)) * .6 + norm(mono(G.bird_chirps(dur, r, density=.6))) * .35
        y = y[:n] + norm(D.bp(D.colored(n, r, .4), 300, 2500)) * .25 * (1 + .2 * np.sin(t * 1.7))     # the river
        return norm(y)
    if biome == "cave":
        y = norm(D.lp(D.colored(n, r, 2.0), 90)) * .7
        drops = np.zeros(n); k = .3
        while k < dur:
            put(drops, D.modal(.25, [(1400 + 600 * r.random(), 1.0, .06), (2900, .3, .03)], r), k, .5 + .5 * r.random()); k += .4 + r.random() * .9
        return norm(y + drops * .5)
    if biome == "lab":
        hum = .5 * np.sin(2 * np.pi * 100 * t) + .25 * np.sin(2 * np.pi * 200 * t)
        air = norm(D.lp(D.colored(n, r, 1.0), 900)) * .6
        beeps = np.zeros(n); k = .8
        while k < dur:
            tb = D.tt(.09); put(beeps, np.sin(2 * np.pi * 1760 * tb) * np.exp(-tb / .04), k, .35); k += 1.6 + r.random() * 1.4
        return norm(.3 * hum + air + beeps)
    if biome == "city":
        rain = norm(D.hp(D.colored(n, r, .3), 1500)) * (.8 if weather == "rain" else .15)
        traffic = norm(D.lp(D.colored(n, r, 1.8), 220)) * .6
        cars = np.zeros(n); k = .5
        while k < dur:
            put(cars, mono(G.whoosh(2.2, r, peak=.5, f_lo=120, f_hi=900, tail=.5)), k, .5); k += 2.5 + r.random() * 2
        return norm(rain + traffic + cars * .7)
    return norm(D.lp(D.colored(n, r, 1.2), 500))


def main():
    ep, bible_path = os.path.abspath(sys.argv[1]), sys.argv[2]
    film = json.load(open(os.path.join(ep, "film.json")))
    bible = {l["id"]: l for l in json.load(open(bible_path))["locations"]}
    fps = film["fps"]; cam = json.load(open(os.path.join(ep, "out", "plan", "camera_baked.json")))["frames"]
    dur = len(cam) / fps + .5; buf = np.zeros(D.ns(dur)); beds = np.zeros(D.ns(dur)); r = D.rng(11)
    segs, cur, f0 = [], None, 0
    for i, c in enumerate(cam):
        if c["place"] != cur:
            if cur is not None: segs.append((cur, f0, i))
            cur, f0 = c["place"], i
    segs.append((cur, f0, len(cam)))
    for name, a, b in segs:
        loc = bible.get(name, {}); t0, t1 = a / fps, b / fps
        y = bed(loc.get("biome", "room"), loc.get("weather", "clear"), t1 - t0 + .6, r)
        y = y * np.minimum(1, np.minimum(np.arange(len(y)) / D.ns(.2), (len(y) - np.arange(len(y))) / D.ns(.3)))
        put(beds, y, max(0, t0 - .1), 1.0)
    n_fx = 0
    for e in film.get("sound", []):
        t = e["at"]["s"]; nm = e["name"]
        if nm in T.ONESHOT: fn, lv = T.ONESHOT[nm]; put(buf, fn(r), t, db(lv)); n_fx += 1
        elif nm in ("steps", "steps_run"): put(buf, T.s_steps(r, e.get("dur", 2.0), .28 if nm == "steps_run" else .46), t, db(-16)); n_fx += 1
    mix = buf + norm(beds) * db(-17)
    mix = mix * (db(-1.0) / max(1e-6, float(np.max(np.abs(mix)))))
    os.makedirs(os.path.join(ep, "out"), exist_ok=True)
    T.write_wav(os.path.join(ep, "out", "mix.wav"), mix)
    print("ambience: %d location beds, %d effects -> %s" % (len(segs), n_fx, os.path.join(ep, "out", "mix.wav")))


if __name__ == "__main__":
    main()
