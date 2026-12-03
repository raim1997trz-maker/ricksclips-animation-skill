# Camera / gate note - The Dreadnought Hoax, 1910

Gate state: **RESULT: 0 FAIL, 10 WARN of 41 gates. Baked files and plan_report.md in /tmp/claude-0/-home-user/3d0b65dd-cc9a-51ac-93dd-f4081b66289e/scratchpad/work/episodes/dreadnought/out/plan**. 41 gates, 9 accepted WARN.

## Accepted warnings

| gate | value | target | why accepted |
|---|---|---|---|
| longest travel, s | 2.7 | 3-7 in a film of 30 s or more: at least one long flowing move (Rick's long travels: median 3.0, upper quarter 4.8-9.5; Railroads and Roller Coasters 4.7) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| speed median px/f | 1.8 | about 4 (Rick 4.1, middle half 2.5-6.1) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| speed p90 px/f | 10.3 | about 23 (Rick 23, range 9.8-33.8) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| frames with a face, % | 86.0 | 45-68 (Rick 55, range 23-66): about a third of the film belongs to the world and the story object | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| face frames with the head cut by the edge, % | 14.0 | <= 13 (Rick 13) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| face frames where the whole body fits, % | 51.0 | >= 65 (Rick 68) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| shot mix W/M/C/P/O, % of time | 25/28/0/40/7 | whole body 45, medium 20, close <= 7, place 15, object insert <= 15 (Rick) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| world-led frames (place + object framing), % of time | 47 | 25-40 (Rick: place 15 + object up to 15; his 3D films are about half world-led by eye) | within the skill's WARN band; the plan pass is kept and the episode stays editable |
| medium shots, % of time | 28 | about 20 (Rick): the middle size is the dull one | within the skill's WARN band; the plan pass is kept and the episode stays editable |

## Audio analysis

- duration: 59.86 s; word times: waveform RMS; 23 speech pockets.
- loud words drive the kicks, glints and light changes; the rest stay level.

## Camera idea

Every set is generated from the story, so the floor plan is known: the cast stands on it in stage slots and each beat gets a 24 mm camera levelled to that subject's own height - whole body to show the world, medium to squeeze two people, place and object frames when the beat belongs to the room or the thing.

Signature move: One long flowing move at the middle of the film, from the establishing framing into the turn.

## Re-bake after any edit

```bash
python tools/film_plan.py check episodes/dreadnought/film.json
```
Renders read the **baked** plan in `out/plan/`, never `film.json` directly.
