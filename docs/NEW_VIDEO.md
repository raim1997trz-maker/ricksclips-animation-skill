# Making a new video (English or Bangla) in one command

This is the shortest path from an idea to a storyboard and an animatic with sound.
It uses `tools/voice_to_episode.py`, which wraps `autofilm.py` and the three.js renderer.

## 1. Write the script: one sentence per line, with who is on screen

```
[hero scientist]: In 1945, an engineer named Percy Spencer was testing radar equipment.
[hero scientist]: Suddenly, he noticed the chocolate bar in his pocket had melted!
[hero scientist]: Curious, he placed popcorn kernels next to the tube.
[mother]: Today, the microwave sits in almost every kitchen.
```

The label in brackets picks the character:

| label word | body |
|---|---|
| `owner`, `boss`, `uncle` | big adult (dad form) |
| `mother`, `mom` | woman |
| `kid`, `boy`, `child`, `nephew` | child |
| `hero` | standard adult |
| `narrator` | voice only, nobody extra on stage |

Add a role word to the label to set the costume: `scientist`, `merchant`, `fisherman`, `doctor`,
`soldier`, `teacher`, `elder`, `robot` (`[hero scientist]`, `[hero merchant]`, `[kid boy]`). See `ROLES` in
`tools/gen_cast.py` for the full list; a word that is not there (for example `baker`) is just a name.

Words in the sentences choose the **place** and the **prop in the hand**:

- places: market/shop, home/room, office/court/palace, kitchen, school/class, **lab/laboratory/workshop/factory/engineer/radar**, street, field/village/river, station/train
- props: book, money/coin/gold, letter, box, phone, pen, sword, bottle, net, food/bowl, tea/cup, fish,
  **chocolate, popcorn/corn, bread/loaf, flask/beaker, apple/fruit, key, watch**

English words match at the start of a word (`pen` no longer fires inside "opened").
Bangla words match anywhere in the word, because Bangla adds endings.

## 2. Make the voice

Any TTS or a real recording works. With ElevenLabs text-to-speech, save the `words` list from the
result (each item has `text`, `start` and `end`) as `words.json`. With that file the word times are exact.
Without it, the tool estimates them from the speech pauses in the audio.

Speak exactly the script text. If the word counts differ, the tool prints a warning.

## 3. One command

```bash
cd RicksClips_Skill_V1.1
python tools/voice_to_episode.py episodes/microwave \
    --audio narration.mp3 --words words.json --script story.txt \
    --title "The Melted Chocolate" --lang en --cast-size 2 --animatic
```

- `--cast-size 2` keeps only the characters the script needs. The default 3 adds a filler character.
- `--animatic` also renders `out/animatic.mp4` with the voice (about 0.5 s per frame on a CPU, so a
  37 s film takes about 10 minutes). Leave it off to get only the storyboard (about 20 s).

Output in `episodes/<slug>/`: `film.json`, `sets/`, `cast/`, `voice/` (wav, `words.json`,
`script_timed.txt`), `SCRIPT.md`, `CAST.md`, `SETS.md`, `out/plan/plan_report.md`,
`out/storyboard.png`, `out/animatic.mp4`.

## 4. Read the gates, then fix by hand

`out/plan/plan_report.md` lists every gate. FAIL must be 0. WARN lines print their own fix.
The usual ones on a generated film:

- camera rests too often / no long travel: in `film.json`, lengthen a station's `travel` or merge stations
- every frame has a face: add `place` or `object` framings on the beats about the thing, not the person
- a story object is missing on screen: add a prop word to the line, or add it to `props` in `film.json`

Re-run `python tools/film_plan.py check episodes/<slug>/film.json` after every hand edit, then render again:

```bash
node templates/threejs_film/render.mjs episodes/<slug>/film.json --storyboard
node templates/threejs_film/render.mjs episodes/<slug>/film.json --animatic --tmp /tmp/frames
```

## Known limits

- A place and a prop exist only when a word in the lexicon names them. A new kind of place needs a
  furniture maker in `templates/threejs_film/sets/place_kit.js` and a row in `PLACE_WORDS`;
  a new held prop needs a drawing in `PROPS` in `templates/threejs_film/poses.mjs` and a row in `PROP_WORDS`.
- With two or three characters, the others stand in the background of every scene, even before
  the script mentions them.
- Effects for an action (popcorn bursting, a flash) come from the generic effect list; a specific
  effect has to be added to `fx` in `film.json` by hand.
