# Sound, pass-through transitions and in-world signs (2026-12)

Measured on four reference shorts (hand-annotated shots, EBU R128, Whisper word timings). These are the targets the tools now hit by default.

| What | References | Tool |
|---|---|---|
| Speech rate | 201-227 words/min | `tools/voice_tighten.py` |
| Longest pause | 0.24-0.72 s | `tools/voice_tighten.py` |
| Loudness | -14.0 LUFS, LRA 1.9-2.9, TP about -2 dBTP | `tools/sfx_track.py` (master) |
| Music under voice | 13.5-17.4 dB | `templates/audio/underscore.py` + side-chain |
| Hard cuts | 1.2-2.3 per 10 s (all boundaries 2.2-3.7) | gate in `tools/film_plan.py` |
| Pass-through transitions | push into a window, screen or object; iris through an eye; a head sweeping past the lens | `film.js` drawTransition |
| Story text in the world | signs, boards and screens carry the numbers and names | `#sign "TEXT"` script tag |

## 1. Tighten the narration (before building the episode)
```
python tools/voice_tighten.py --audio voice.wav --words words.json --out voice_tight/ [--max-gap 0.25] [--wpm 210] [--max-speed 1.22]
```
- Cuts every silence longer than `--max-gap` down to it. The cut comes from the middle of the silence, with 15 ms fades.
- Speeds the whole track up with ffmpeg `atempo`, which keeps the pitch, until it reaches `--wpm`. It never goes faster than `--max-speed`.
- Word times are remapped exactly, with no new transcription.
- Checked against a fresh Whisper pass: median offset 0.08 s, p90 0.18 s.

## 2. Music and master (runs inside `voice_to_episode.py` through `sfx_track.py`)
- **Underscore.** It is synthesised and has no samples. It has pizzicato bass and a pluck, vibes, glock or music-box melody at 104 BPM.
  - It gets one section per run of places with the same mood. The mood comes from the light: day, night, storm, win (golden/evening) or lab (interior).
  - Sections last at least about 5 s, with a cross-fade on the cut.
- **Voice chain.**
  - Highpass at 80 Hz.
  - 4:1 compressor.
  - High shelf +3 dB at 4.5 kHz and +2 dB at 10 kHz.
- **Levels.** They are set by loudness relative to the processed voice:
  - music at voice −17 LU, side-chain ducked by the voice;
  - effects and beds at voice −12 LU.
- **Bus.** A gentle compressor (2.5:1), then two-pass `loudnorm` to I=−14, LRA=3, TP=−3.0. AAC encoding adds about 1.4 dB of peak, so the MP4 lands at about −1.6 dBTP, like the references.
- **Output.**
  - `out/stems/{voice,music,sfx}.wav` are kept.
  - `out/mix.wav` is what `render.mjs` muxes.

## 3. Transitions (chosen by `autofilm.py`, drawn by `film.js`)
| kind | when | what you see |
|---|---|---|
| `push` | the next take opens on an object or a place | the picture rushes into `from` and washes into light, then rushes out of `to` |
| `pupil` | the old take ends on a medium or close-up of a character | the camera dives into one eye and the pupil blacks the frame, then the new picture opens from an oval |
| `headpass` | otherwise, alternating with `whip` | a soft dark head and shoulder sweeps past the lens and hides the cut |
| `whip` | otherwise | sideways smear (unchanged) |

You can set any of them by hand in film.json `transitions`, for example:
```
{at, kind, frames, from, to, color, zoom, iris}
```

## 4. In-world signs
In the script label:
```
[owner confectioner @kitchen ~curious #sign "APPERT|CONFISEUR"]: A Paris sweets maker...
```
- `|` breaks the line.
- Indoors the sign is a glowing board on the back wall. Outdoors it stands on two posts beside the stage.
- The sign becomes an object of the place and the line's insert, with the camera opening on it. The sign line's insert may follow another insert after 3 s instead of the usual 4 s.
- If the line already has a story object, that object keeps the insert, and the sign stays in the set for the wide shots.
