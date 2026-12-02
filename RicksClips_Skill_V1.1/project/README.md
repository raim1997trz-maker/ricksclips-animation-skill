# Studio: autonomous 3D location generation

The script picks the locations, then the system builds each one in three.js, places one consistent 2D character in it,
animates the character, directs the camera, renders every frame in headless Chromium, mixes the sound and assembles the
MP4 with FFmpeg. A quality-control pass then checks the finished video. Nothing is drawn by hand. Every object is
procedural geometry dressed with procedural materials, so there are no asset files to license.

```bash
cd RicksClips_Skill_V1.1
node project/scripts/render_pipeline.js project/scenes/test_four_worlds.txt            # full film + QC
node project/scripts/render_pipeline.js project/scenes/test_four_worlds.txt --stills   # 3 stills per location, about 15 s
node project/scripts/render_pipeline.js project/scenes/test_four_worlds.txt --no-render
```

What it needs: Node 18+, Python 3 with numpy and scipy, FFmpeg, and Playwright with Chromium (`require('playwright')`).
It also uses the skill's three.js film kit in `templates/threejs_film` and the character kit in `templates/vector2d_characters`.

## Production line

| step | module | output |
|---|---|---|
| 1 read the script, 2 split it into scenes | `scripts/scene_manager.js` (`parseScript`, `beatsOf`) | `scenes/<film>.scenes.json` |
| 3 decide the locations, 4 write the Location Bible | `scripts/location_generator.js` | `locations/location_bible.json`, `LOCATION_BIBLE.md` |
| 5 choose the objects | `scripts/prop_generator.js` (76 models in 7 libraries), `materials/materials.js` (38 materials) | `props/catalog.json`, `materials/catalog.json` |
| 6 build the 3D environment | `scripts/environment_builder.js` (runs in the browser) | `renders/<film>/episode/sets/<loc>.js` |
| 7 place the character, 8 animate it | `scripts/character_controller.js` | `animations/acts.json` |
| 9 direct the camera | `scripts/camera_director.js` (`planShots`, `shotToTake`, then `lockToSubject` on the baked camera) | `cameras/shot_list.json` |
| 10 set the light | Location Bible `light.over`, applied per location | `film.json` places |
| 11 render, 12 assemble | `scripts/render_pipeline.js` (kit `render.mjs` + FFmpeg), `audio/ambience.py` | `renders/<film>/<film>.mp4` |
| 13 check the result | `scripts/quality_control.js` | `renders/<film>/qc_report.md` |

## Script format

```
TITLE: Four Worlds
CHARACTER: hero = hero                      # characters/hero.json
SCENE forest 7.5: Autumn morning in a forest by a river. The explorer walks along the path and looks around. ...
```

The words of a scene decide everything about it:

- **The biome** comes from place words: forest, cave, laboratory, street.
- **Time, season and weather** come from words like morning, night, autumn and rainy. When the script says nothing,
  each scene gets a time no other scene has used.
- **The story objects** are the things the scene names, such as a map or a sample.
- **The beats** are read from verbs in reading order: walks, runs, looks around, finds, picks up, puts down, sits,
  examines, celebrates and leaves.

## Rules the code enforces

- **Uniqueness.**
  - Each biome has hand-made composition templates with a foreground, middle ground and background.
  - Two scenes never share a template.
  - Each location's key hue is pushed at least 38° away from every earlier one.
  - Objects get seeded positions inside the template, never free dice.
  - The QC pass measures the rendered stills (colour histogram plus a layout grid) and fails any two locations that look alike.
- **Continuity.**
  - Each location is built once from fixed data, so nothing moves between shots unless an act moves it.
  - When the character takes an object, the object leaves the set at that frame and stays in the hand across cuts.
    When the character puts it down, it appears where it was put and stays there.
  - The character only walks (1.1 m/s) or runs (2.6 m/s) between the location's marks, so there are no teleports.
- **Character.**
  - One sheet (`characters/hero.json`) is used for the whole film: the same head, body, colours, hat and glasses.
  - Only the face and the hand prop change.
- **Camera.**
  - Shots are 1.5–3 s long.
  - The shot type follows the action:

    | action | shot type |
    |---|---|
    | walking | tracking |
    | taking an object | high angle |
    | reacting | close-up or dolly in |
    | sitting | orbit |
    | arriving | crane or dolly out |
    | ending | low angle or dolly out |

  - The same type is never used twice in a row. Among the types that fit, the least-used one wins, so a film uses all nine.
  - Every shot is set around the character's mark at the end of the shot. After the planner bakes the camera,
    `lockToSubject` moves each frame sideways with the character, so a character who walks during a shot stays framed.
    QC projects the character through the baked camera and fails any shot where it is outside the frame in more
    than 5 % of the frames.
  - On a cut to a new location the character is set on its entrance mark in one frame, 2 frames before the cut. The
    kit's planner would otherwise turn the change of position into a 0.5 s glide across the new set.

## Libraries

| category | models |
|---|---|
| forest | tree_oak, tree_pine, tree_birch, bush, rock, grass_field (instanced), fern, log, stump, mushroom, river (moving water), leaves (falling), flowers, ground |
| cave | cave_shell (rock dome), stalactite, stalagmite, crystal (glowing, lit), torch (flickering light), puddle, boulder, chest, lantern |
| lab | lab_bench, fume_hood, monitor_wall (live graphs), microscope, centrifuge, server_rack (blinking LEDs), ceiling_panel, glass_wall, stool, robot_arm (moving), sample_fridge, whiteboard |
| city | building (lit windows), shop_front (glowing sign, goods, awning), road, sidewalk, street_lamp, car (drives), traffic_light (cycles), road_sign, bus_stop, bench, hydrant, bin, planter_tree, crosswalk |
| nature | ocean (waves), beach, dune, palm, cactus, mountain, reeds, swamp_water, snow_field |
| building | room_shell (floor, walls, ceiling), window (lets light in), door, stairs, table, chair, sofa, bookshelf, floor_lamp, rug, ceiling |
| story | map, backpack, notebook, flashlight, sample_jar, phone, coffee_cup |

Weather and air (`environment_builder.js`): rain, snow, dust motes or fireflies, cave drips, and fog per location.

## Adding a new kind of place

1. Add the models to `prop_generator.js` and the materials to `materials.js`.
2. Add one or more composition templates (fg/mid/bg items and marks) to `T` in `location_generator.js`.
3. Add its place words to `BIOME_WORDS`.
4. Run `--stills` and look at the three stills per location before you run a full render.

## Last test result (`scenes/test_four_worlds.txt`, 30 s)

QC: 22 PASS, 4 FAIL (`renders/test_four_worlds/qc_report.md`). The 4 fails are the same check: the flat share of the
frame. The limit of 0.66 is the worst frame of the 12-place Semmelweis film. This test measures 0.70 to 0.81. The
worst frames are close-ups, where the flat-shaded character card fills the frame, and the dark cave dome. More set
detail took the forest and lab from 0.90 to 0.71. Getting under 0.66 needs wider framings or more lit detail in the
cave. The limit was left as it is rather than raised to make the test pass.

## Current limits

- The nature biomes (beach, desert, mountain, swamp) and rooms have models but no composition template yet, so the
  generator stops with a clear error if a script asks for them.
- The film has one character.
- There is no narration in the test. The pipeline accepts `voice/words.json` from the main skill tools when a voice is wanted.
