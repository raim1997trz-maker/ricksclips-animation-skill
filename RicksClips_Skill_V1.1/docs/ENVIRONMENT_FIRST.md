# Environment-first directing

The camera is planned inside a finished world. Every location is designed before anything is animated. The world tells the story, not a centred character.

## Where it runs

`tools/voice_to_episode.py` calls `tools/autofilm.py`. The new steps run in this order:

1. `parse_label`, `build_cast` and `build_story_places`, then `assign_places` and `dress_places` (unchanged).
2. **Continuity Manager**: `tools/production/continuity.py` (`unify`).
3. **Environment Director**: `tools/production/environment_director.py` (`direct`).
4. `build_film`: camera stations, acting and inserts (unchanged).
5. **Cinematographer**: `tools/production/cinematographer.py` (`direct`, `keep_alive`).
6. `write_sets`, then `repair` (`film_plan.py`, 41 gates, unchanged), then `align_transitions` and crowds.
7. The production documents are written:
   - `production/environment_bible.md`
   - `production/continuity_report.md`
   - `production/camera_log.md`

After that, `voice_to_episode.py` runs these before any render:

8. **Shot list**: `tools/production/shot_list.py` writes `production/shot_list.md/json`.
9. **Prop and Asset Designer**: `tools/production/prop_designer.py` writes `production/prop_inventory.md/json`.
10. **Scene QC**: `tools/production/scene_qc.py` writes `production/qc_report.md/json`. With `--qc-stills` it renders one still per composition. A FAIL stops `--animatic` unless you pass `--render-anyway`.

Use `--classic` to get the old pipeline, with none of these modules.

## Modules

| Module | Decides | Writes into |
|---|---|---|
| Continuity Manager | One kind of place is one location. Revisits copy the first visit's architecture. All visits share the union of story objects at one set of coordinates. A later `#sign` replaces the sign from that visit on. Time of day only moves forward. | the place layouts, `p.objects`, `p.light` |
| Environment Director | The story's era (from the script's words) and swaps of later objects, e.g. electric pendant lamp → candle chandelier, globe street lamp → oil `lantern_post`. Also time of day, weather and season. Adds FG/MG/BG prop packs per kind, with dependent props standing on their support (`"on"`). Designs the light per location: key direction, fill, rim and fog. Adds ambient life. | `layout.era`, `layout.zones`, `layout.ambient`, `places.<p>.light_over` |
| Cinematographer | Drops station churn (a re-frame of the same subject under 1.7 s, and a flash composition at a take's end). Makes aerial establishing shots with a crane down outdoors, or a high corner indoors. Cycles low, eye and high angle per subject, with power characters starting low. Adds OTS and POV as hard cuts, within a budget of ≤ 2.2 cuts per 10 s. Puts faces on thirds, with a frame-safety check. Orbits apart repeated compositions round the subject, and pans to bring in anyone half-cut by the frame edge. Moves foreground props out of the lens path. `keep_alive` gives a visible character a reaction in every still stretch longer than 2.6 s. | `film.takes[].stations`, `film.acts` |
| Prop Designer | Inventory: name, description, dimensions, materials, colour, location and zone, story purpose, animation, continuity. Checks for floating props, objects from after the era, and floor objects standing inside each other. | `production/prop_inventory.*` |
| Shot list | Twelve fields per composition, read back from the baked camera and performance: time, purpose, location, environment, action, props, angle, movement, lighting, animation, SFX and transition. | `production/shot_list.*` |
| Scene QC | Checks below. | `production/qc_report.*` |

## Renderer support

**`place_kit.js`: `layout.ambient` animation layer.** Each element is a pure function of time, so the same frame always gives the same picture. The element types are:

- `flicker`: every warm practical light and its flame
- `dust`: motes in the light
- `smoke`, `steam`: soft sprites
- `sway`: leaves, banners, cloth
- `mist`: soft ground sheets
- `leaves`: falling leaves
- `birds`: a flock
- `clouds`: soft sky sheets
- `shaft`: an additive volumetric beam from a window
- `water`: a ripple

The coffee set's static steam is skipped when ambient steam exists. A new maker, `lantern_post`, gives period streets (`layout.era` < 1850) oil lanterns instead of globes.

**`film.js`: `light_over` keys.** `fill` and `rim` (`{color, i, dir}`, no shadows) and `fog: [near, far, colour?]`. Without these keys the preset behaves as before.

## Scene QC checks

| Check | Pass | Warn |
|---|---|---|
| Distinct visual zones (place kind × light) | 5–9 | ≥ 4 |
| Median composition length | 2–4 s | 1.5–5 s |
| Compositions held longer than 6 s | 0 | ≤ 2 |
| Shot classes (establishing, aerial, wide, medium, close, insert, low/high angle, OTS, POV) | ≥ 6 | ≥ 4 |
| Camera moves (dolly, tracking, orbit, crane, pan/tilt, static) | ≥ 5 | ≥ 3 |
| Repeated compositions (same set and framing, < 0.6 m, < 12°) | 0 | ≤ 2 |
| Same shot class on the same subject in a row | ≤ 2 | ≤ 3 |
| Character-dominant time (M/C on a character) | ≤ 45 % | ≤ 60 % |
| Faces dead centre | ≤ 60 % | ≤ 80 % |
| Places with fewer than 12 objects | 0 | ≤ ⅓ |
| Places missing an FG/MG/BG layer | 0 | ≤ 1 |
| Floating props | 0 | — |
| Objects after the story's era | 0 | — |
| Places with fewer than 2 animated elements | 0 | ≤ ⅓ |
| Light designs shared by different locations | 0 | ≤ 2 |
| Lines where the speaker moves or handles a prop | ≥ 50 % | ≥ 30 % |
| `--stills`: empty backgrounds (edge density under the p10 of reference frames) | ≤ 10 % | ≤ 25 % |

## Test production (coffee film, 61 s)

The same script and voice were built both ways:

- **Baseline:** the old pipeline (`scratchpad/coffee_baseline`).
- **Environment-first:** the new one.

| | Baseline | Environment-first |
|---|---|---|
| Scene QC | 6 FAIL, 3 WARN of 16 | 0 FAIL, 0 WARN of 17 (with stills) |
| Shot classes | 5 | 9: establishing, aerial, wide, medium, insert, low-angle, high-angle, OTS, POV |
| Faces dead centre | 97 % | 40 % |
| Dressed objects (all sets) | 91 | 199 |
| Places with FG/MG/BG | 0 of 10 | 10 of 10 |
| Places with ≥ 2 animated elements | 0 of 10 | 10 of 10 |
| Period errors (1792 story) | 3 (electric pendant lamps) | 0 |
| Shared light designs | 3 | 0 |
| Continuity (palace × 3, ward × 3 visits) | the coffee pot is missing in one palace visit; tea and coffee sit on the same table spot | same layout and object positions on every visit |
| `film_plan` gates | 0 FAIL, 9 WARN | 0 FAIL, 9 WARN |
