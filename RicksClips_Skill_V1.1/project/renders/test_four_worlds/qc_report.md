# Quality control

22 PASS, 0 WARN, 4 FAIL

| area | check | value | result | target |
|---|---|---|---|---|
| location | loc_forest: objects in the set | 28 | PASS | >= 25 |
| location | loc_forest: foreground / middle / background filled | 4 / 12 / 12 | PASS | fg >= 1, mid >= 3, bg >= 3 |
| location | loc_forest: empty (flat) share of the frame, worst still | 0.71 | FAIL | <= 0.66 |
| location | loc_cave: objects in the set | 34 | PASS | >= 25 |
| location | loc_cave: foreground / middle / background filled | 3 / 16 / 15 | PASS | fg >= 1, mid >= 3, bg >= 3 |
| location | loc_cave: empty (flat) share of the frame, worst still | 0.81 | FAIL | <= 0.66 |
| location | loc_lab: objects in the set | 33 | PASS | >= 25 |
| location | loc_lab: foreground / middle / background filled | 3 / 17 / 13 | PASS | fg >= 1, mid >= 3, bg >= 3 |
| location | loc_lab: empty (flat) share of the frame, worst still | 0.71 | FAIL | <= 0.66 |
| location | loc_street: objects in the set | 33 | PASS | >= 25 |
| location | loc_street: foreground / middle / background filled | 4 / 16 / 13 | PASS | fg >= 1, mid >= 3, bg >= 3 |
| location | loc_street: empty (flat) share of the frame, worst still | 0.70 | FAIL | <= 0.66 |
| location | no location reuses another (biome/template) | forest/river_path, cave/crystal_hall, lab/bright_research, city/shop_street | PASS | all different |
| location | closest pair of locations in the render (colour + layout), loc_cave vs loc_street | 0.329 | PASS | >= 0.18 |
| location | own palette per location (key hues) | 34, 278, 208, 322 | PASS | all hues >= 20 deg apart |
| character | one character sheet for the whole film | cast:studio_cast/hero | PASS | 1 sheet, same in every location |
| character | the character appears in every location | yes | PASS | yes |
| character | no teleport: fastest move inside a location, m/s | 2.94 | PASS | <= 3 (walk 1.1, run 2.6) |
| character | character inside the frame in every frame of its shots (projected from the baked camera), worst shot crane @0s | 100 % | PASS | >= 95 % of the frames of each shot |
| character | actions performed | walk, run, sit, take, put | PASS | walk, run, sit, take, put |
| continuity | each location built once from fixed data (set module hash) | 4a4423f288 8c70d9d7e8 05ddb52812 dca3596501 | PASS | one module per location, no per-shot geometry |
| continuity | taken objects leave the set, put objects stay where put | map@loc_forest, sample_jar@loc_cave; sample_jar@loc_lab | PASS | every take/put recorded in the location |
| camera | shot lengths, s | 1.54-2.88 (15 shots) | PASS | 1.5-3 |
| camera | shot types used | 9: crane, tracking, close_up, high_angle, dolly_out, dolly_in, wide, low_angle, orbit | PASS | >= 6 |
| camera | same shot type twice in a row | 0 | PASS | 0 |
| render | MP4: video + audio, length | video+audio, 30.00 s | PASS | video+audio, 30 s |
