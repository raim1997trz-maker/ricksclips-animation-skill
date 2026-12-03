"""Sound effects and room tone for a film, synthesised in numpy (templates/audio), mixed under the voice.

    python tools/sfx_track.py episodes/<slug>            -> out/sfx.wav (effects + ambience) and out/mix.wav (voice + sfx)

It reads film.json "sound" (written by autofilm.py: whoosh on a place jump, ding on an object insert, pop on a
surprise, hit on a shock, steps on a walk, cheer on a win) and the places of the baked camera, so every place gets
its own bed: breeze and birds outdoors by day, crickets at night, the hum of lamps in a lab, a soft room tone
indoors. The beds duck under the voice. Nothing here is a sample: every sound is made by code, so there is no
licence to clear. render.mjs muxes out/mix.wav into the animatic when it exists.
"""
import json, os, re, subprocess, sys, tempfile, wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "templates", "audio"))
import dsp as D            # noqa: E402
import sfx_gen as G        # noqa: E402

SR = D.SR


def mono(x):
    x = np.asarray(x, float)
    return x.mean(axis=0) if x.ndim == 2 else x


def put(buf, x, t, gain=1.0):
    """add mono x into mono buf at t seconds"""
    x = mono(x); i = D.ns(t)
    a, b = max(0, i), min(len(buf), i + len(x))
    if b > a:
        buf[a:b] += gain * x[a - i:b - i]


def norm(x, peak=1.0):
    m = float(np.max(np.abs(x))) or 1.0
    return x / m * peak


def db(v):
    return 10 ** (v / 20.0)


# ------------------------------------------------------------------ one-shots
def s_whoosh(r):
    return norm(G.whoosh(0.7, r, peak=0.32, f_lo=300, f_hi=2600, tail=0.22))


def s_ding(r):
    y = D.modal(1.4, [(1568, 1.0, 0.55), (2352, 0.45, 0.35), (3136, 0.3, 0.22), (4704, 0.12, 0.12)], r)
    return norm(D.fades(y, 0.002, 0.2))


def s_pop(r):
    t = D.tt(0.12)
    f = 950 * np.exp(-t / 0.03) + 260
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.035)
    y += D.hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.003) * 0.4
    return norm(D.fades(y, 0.001, 0.02))


def s_hit(r):
    t = D.tt(0.6)
    f = 95 * np.exp(-t / 0.12) + 42
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.18)
    y += D.lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.04) * 0.6
    return norm(D.fades(y, 0.001, 0.08))


def s_steps(r, dur, every=0.46):
    out = np.zeros(D.ns(dur + 0.4))
    t = 0.0
    while t < dur:
        put(out, mono(G.stroll_step(r)), t, 0.8 + 0.2 * r.random())
        t += every * (1 + r.normal(0, 0.04))
    return norm(out)


def s_cheer(r, dur):
    y = mono(G.applause(max(1.2, dur), r, people=40))
    env = np.minimum(1, np.linspace(0, 4, len(y))) * np.minimum(1, np.linspace(3, 0, len(y)) * 1.5 + 0.0)
    return norm(y * np.clip(env, 0, 1))


ONESHOT = {"whoosh": (s_whoosh, -16), "ding": (s_ding, -18), "pop": (s_pop, -12), "hit": (s_hit, -18)}   # levels set against the voice (measured)


# ------------------------------------------------------------------ beds
def bed(kind, light, dur, r):
    n = D.ns(dur)
    if kind in ("field", "street", "station", "market", "hospital", "graveyard"):
        y = mono(G.breeze(dur, r, level=0.7)) * 0.7
        if light == "night":
            y = y * 0.5 + mono(G.crickets(dur, r, voices=3)) * 0.35
        else:
            b = mono(G.bird_chirps(dur, r, density=0.35))
            if np.max(np.abs(b)) > 0:
                y = y + norm(b) * 0.25
        return y[:n]
    if kind in ("lab", "morgue"):
        t = np.arange(n) / SR
        hum = 0.5 * np.sin(2 * np.pi * 100 * t) + 0.25 * np.sin(2 * np.pi * 200 * t) + 0.12 * np.sin(2 * np.pi * 300 * t)
        air = D.lp(D.colored(n, r, 1.0), 700)
        return 0.35 * hum + 0.6 * norm(air)
    air = D.lp(D.colored(n, r, 1.2), 500)                  # room tone
    if light == "night":
        air = air + 0.15 * norm(mono(G.crickets(dur, r, voices=2)))
    return norm(air)


def read_wav(path):
    with wave.open(path, "rb") as w:
        ch, sw, sr, nf = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        a = np.frombuffer(w.readframes(nf), dtype={2: np.int16, 4: np.int32}[sw]).astype(float)
    a = a.reshape(-1, ch).mean(axis=1) / (32768.0 if sw == 2 else 2147483648.0)
    return a, sr


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    st = x if x.ndim == 2 else np.vstack([x, x])
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st.T * 32767).astype(np.int16).tobytes())


def lufs(path, af=None):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", path] + (["-af", af + ",ebur128"] if af else ["-af", "ebur128"]) + ["-f", "null", "-"]
    e = subprocess.run(cmd, capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])


VOICE_CHAIN = ("highpass=f=80,acompressor=threshold=-20dB:ratio=4:attack=5:release=60:makeup=2,"
               "equalizer=f=4500:t=h:w=2000:g=3,equalizer=f=10000:t=h:w=4000:g=2")


def master(stems, dst, has_voice=True, music_under=17.0, sfx_under=12.0, target=-14.0):
    """Mix the stems like the reference shorts and master to -14 LUFS, LRA <= 3, true peak -1.5 dBTP.
    Measured on the references: music bed 13.5-17.4 dB under the voice, effects a little louder than the bed.
    1. brighten and even the voice (high-pass 80 Hz, 4:1 compressor, +3 dB shelf at 4.5 kHz, +2 dB at 10 kHz)
    2. set music and effects by loudness relative to the processed voice; the music is side-chain ducked by the voice
    3. two-pass loudnorm (linear when it can) to the target"""
    v, m, s = (os.path.join(stems, k + ".wav") for k in ("voice", "music", "sfx"))
    lv = lufs(v, VOICE_CHAIN) if has_voice else -20.0
    gm = (lv - music_under) - lufs(m)
    gs = (lv - sfx_under) - lufs(s)
    graph = ("[0:a]%s,asplit=2[v][sc];[1:a]volume=%.2fdB[m];[m][sc]sidechaincompress=threshold=0.03:ratio=3:attack=30:release=300[md];"
             "[2:a]volume=%.2fdB[s];[v][md][s]amix=inputs=3:normalize=0,acompressor=threshold=-22dB:ratio=2.5:attack=15:release=200:makeup=1[pre]" % (VOICE_CHAIN, gm, gs))
    pre = dst.replace(".wav", "_premaster.wav")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", v, "-i", m, "-i", s, "-filter_complex", graph, "-map", "[pre]",
                    "-ar", str(SR), "-c:a", "pcm_s24le", pre], check=True)
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", pre, "-af", "loudnorm=I=%g:LRA=3:TP=-3.0:print_format=json" % target,
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(e[e.rindex("{"):e.rindex("}") + 1])
    ln = ("loudnorm=I=%g:LRA=3:TP=-3.0:measured_I=%s:measured_LRA=%s:measured_TP=%s:measured_thresh=%s:offset=%s"
          % (target, j["input_i"], j["input_lra"], j["input_tp"], j["input_thresh"], j["target_offset"]))
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", pre, "-af", ln, "-ar", str(SR), "-c:a", "pcm_s16le", dst], check=True)
    os.remove(pre)
    print("master: voice %.1f LUFS, music %+.1f dB, sfx %+.1f dB -> %.1f LUFS" % (lv, gm, gs, lufs(dst)))


def main():
    ep = os.path.abspath(sys.argv[1])
    film = json.load(open(os.path.join(ep, "film.json"), encoding="utf-8"))
    fps = film.get("fps", 30)
    cam = json.load(open(os.path.join(ep, "out", "plan", "camera_baked.json"), encoding="utf-8"))["frames"]
    dur = len(cam) / fps + 0.5
    buf = np.zeros(D.ns(dur))
    beds = np.zeros(D.ns(dur))
    r = D.rng(7)

    # ---- place beds, cross-faded at each place change
    kinds = {}
    for name, pl in film.get("places", {}).items():
        f = os.path.join(ep, "sets", (pl.get("set") or name) + ".js")
        m = re.search(r'"kind":\s*"([a-z_]+)"', open(f, encoding="utf-8").read()) if os.path.exists(f) else None
        kinds[name] = (m.group(1) if m else "room", pl.get("light", "day"))
    segs, cur, f0 = [], None, 0
    for i, c in enumerate(cam):
        if c["place"] != cur:
            if cur is not None:
                segs.append((cur, f0, i))
            cur, f0 = c["place"], i
    segs.append((cur, f0, len(cam)))
    for name, a, b in segs:
        kind, light = kinds.get(name, ("room", "day"))
        t0, t1 = a / fps, b / fps
        y = bed(kind, light, t1 - t0 + 0.6, r)
        y = y * np.minimum(1, np.minimum(np.arange(len(y)) / D.ns(0.25), (len(y) - np.arange(len(y))) / D.ns(0.35)))
        put(beds, y, max(0, t0 - 0.15), 1.0)

    # ---- one-shots from film.json sound (plain seconds; word anchors come from the baked sound_events.json)
    baked = os.path.join(ep, "out", "plan", "sound_events.json")
    times = json.load(open(baked)) if os.path.exists(baked) else []
    events = []
    for k, e in enumerate(sorted(film.get("sound", []), key=lambda e: (e["at"]["s"] if isinstance(e["at"], dict) and "s" in e["at"] else 0))):
        t = e["at"]["s"] if isinstance(e["at"], dict) and "s" in e["at"] else (times[k]["t"] if k < len(times) else None)
        if t is not None:
            events.append((t, e))
    n_used = 0
    for t, e in events:
        nm = e.get("name")
        if nm in ONESHOT:
            fn, lv = ONESHOT[nm]; put(buf, fn(r), t, db(lv)); n_used += 1
        elif nm in ("steps", "steps_run"):
            put(buf, s_steps(r, e.get("dur", 2.0), 0.28 if nm == "steps_run" else 0.46), t, db(-20)); n_used += 1
        elif nm == "cheer":
            put(buf, s_cheer(r, e.get("dur", 2.5)), t, db(-17)); n_used += 1

    # ---- voice, and the beds ducked under it
    voice = None
    for v in ("voice/voice.wav", "voice/voice.mp3"):
        p = os.path.join(ep, v)
        if os.path.exists(p):
            tmp = tempfile.mktemp(suffix=".wav")
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", p, "-ac", "1", "-ar", str(SR), tmp], check=True)
            voice, _ = read_wav(tmp); os.remove(tmp)
            break
    n = len(buf)
    if voice is not None:
        voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]
        env = np.sqrt(np.convolve(voice ** 2, np.ones(D.ns(0.25)) / D.ns(0.25), mode="same"))
        duck = 1 - 0.55 * np.clip(env / (np.max(env) * 0.25 + 1e-9), 0, 1)
    else:
        voice = np.zeros(n); duck = np.ones(n)
    sfx = buf + norm(beds) * db(-30) * duck
    out = os.path.join(ep, "out"); os.makedirs(out, exist_ok=True)
    write_wav(os.path.join(out, "sfx.wav"), sfx)

    # ---- underscore: one section per run of places with the same mood, at least ~5 s long
    import underscore as U
    secs = []
    for name, a, b in segs:
        md = U.mood_of(kinds.get(name, ("room", "day"))[1])
        if secs and (secs[-1][2] == md or (b - a) / fps < 2.5 or secs[-1][1] - secs[-1][0] < 5.0):
            secs[-1][1] = b / fps
        else:
            secs.append([a / fps, b / fps, md])
    music = U.score([tuple(x) for x in secs], seed=int(film.get("music_seed", 3)))
    music = np.pad(music, ((0, 0), (0, max(0, n - music.shape[1]))))[:, :n]
    stems = os.path.join(out, "stems"); os.makedirs(stems, exist_ok=True)
    write_wav(os.path.join(stems, "voice.wav"), voice); write_wav(os.path.join(stems, "sfx.wav"), sfx)
    write_wav(os.path.join(stems, "music.wav"), norm(music, 0.8))
    master(stems, os.path.join(out, "mix.wav"), has_voice=bool(np.any(voice)))
    print("music: " + ", ".join("%.1f-%.1f %s" % tuple(x) for x in secs))
    print("sfx: %d effects, %d place beds -> %s" % (n_used, len(segs), os.path.join(out, "mix.wav")))


if __name__ == "__main__":
    main()
