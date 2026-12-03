# Camera / gate note - The king who tried to kill coffee

Gate state: **RESULT: 0 FAIL, 9 WARN of 41 gates. Baked files and plan_report.md in /tmp/claude-0/-home-user/3d0b65dd-cc9a-51ac-93dd-f4081b66289e/scratchpad/work/episodes/coffee/out/plan**. 41 gates, 9 accepted WARN.

## Accepted warnings

| gate | value | target | why accepted |
|---|---|---|---|
| rests per 10 s | 4.57 | 2.2-4.5, aim 3 (Rick 3.1, range 0.9-4.7; the plan reads about 1 higher than the picture). CB 2026-11-10: the scene decides, but the camera must flow like his | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| longest travel, s | 2.0 | 3-7 in a film of 30 s or more: at least one long flowing move (Rick's long travels: median 3.0, upper quarter 4.8-9.5; Railroads and Roller Coasters 4.7) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| speed median px/f | 1.79 | about 4 (Rick 4.1, middle half 2.5-6.1) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| speed p90 px/f | 11.2 | about 23 (Rick 23, range 9.8-33.8) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| frames with a face, % | 79.0 | 45-68 (Rick 55, range 23-66): about a third of the film belongs to the world and the story object | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| head centres inside the caption band, % of all heads on screen | 7.0 | <= 3 (Rick 2.7) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| shot mix W/M/C/P/O, % of time | 30/29/0/27/14 | whole body 45, medium 20, close <= 7, place 15, object insert <= 15 (Rick) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| medium shots, % of time | 29 | about 20 (Rick): the middle size is the dull one | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| named nouns not on screen within 0.5 s of their word | 1 | 0 | within the skill's WARN band; the plan pass is kept and the episode stays editable |

## Audio analysis

- duration: 60.86 s; word times: waveform RMS; 31 speech pockets.
- loud words drive the kicks, glints and light changes; the rest stay level.

## Camera idea

Every set is generated from the story, so the floor plan is known: the cast stands on it in stage slots and each beat gets a 24 mm camera levelled to that subject's own height - whole body to show the world, medium to squeeze two people, place and object frames when the beat belongs to the room or the thing.

Signature move: One long flowing move at the middle of the film, from the establishing framing into the turn.

## Re-bake after any edit

```bash
python tools/film_plan.py check episodes/coffee/film.json
```
Renders read the **baked** plan in `out/plan/`, never `film.json` directly.
