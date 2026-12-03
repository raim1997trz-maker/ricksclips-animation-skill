# ENVIRONMENT BIBLE - The Dreadnought Hoax, 1910

Engine: three.js film kit (templates/threejs_film), stylised cinematic 3D: PBR materials, shadow maps, fog/atmosphere, bloom, depth of field. No Blender in this environment; every location is exported as .glb (opens in Blender). No ray-traced GI / SSAO: ambient light comes from a hemisphere + image-based environment.

Source of truth: `templates/threejs_film/sets/era1910.js` version **530a83a6efe7** (sha256 prefix). Every shot of every location calls the same builder, so geometry, materials and positions cannot drift between shots.

Coordinates: plan metres, x right, y away from the default camera, z up; three.js = (x, z, -y). Scale: 1 unit = 1 m; the cast are 1.6-1.75 m tall.

## HMS Dreadnought - master model (one function, `dreadnought()`)

- Hull 160 m x 25 m (real ship: 160.6 m x 25 m), forecastle deck 10.3 m above the waterline, quarterdeck 7.7 m; red antifouling, black boot-topping, grey riveted plate.
- Layout fore to aft: A turret (58 m), bridge and conning tower (37-44 m), fore funnel (26 m), tripod foremast directly abaft it (18 m, top 42 m), wing turrets P/Q (4 m, 7.9 m off the centreline), after funnel (-8 m), mainmast (-17 m), after superstructure with boats, X (-34 m) and Y (-58 m) turrets.
- 12-inch twin turrets: barbette r 4.6 m, house 9.5 x 8.6 x 3 m, guns 14 m.
- Used in: harbour (at anchor in the bay, 70/230 m, yaw -0.35), anchorage (-8/72 m, yaw -2.3, true size), deck (the camera stands on her, yaw 90 deg). Same function, same parameters, so she never changes shape.
- Corrections to the reference sheet (tile 7 drew three masts and casemate guns): the model follows the 1906 layout above. Mainmast form is not verified from a primary source.

## Locations

### L1 street

- Reference: tile 1: London street, evening
- Places in the film: p2, p12 (light: evening, evening); shots 4, 5, 6, 25
- Size of the play area: [22, 22] m; era 1910
- Geometry / assets: cobbled road with wet puddles, kerbs, 2 terraces of 3-4 storey brick/stucco facades with lit sash windows, 16 gas lamps, newspaper kiosk with posters, hansom cab with horse (moving), open-top horse omnibus, 1910 open tourer, clock tower 300 m down the street
- Materials: wet cobble (relief + gloss), brick and stucco facades (canvas textures), cast iron, horse/cab paint, lamp glass (emissive)
- Lights: dusk sky gradient (no clouds), 16 gas lamps (glass emissive, nearest ones are point lights flickering), lit windows
- Camera anchors: street [0,1.5,0]; kiosk [-5.6,3.6,1.2]; door [-6.6,10,0]; tower [16,300,68]
- Dressing added by the Environment Director: lamp, bench, crate, clutter, sign, barrel, crate, stall, sacks, broken_cart, barrel, sign, bench
- Light design: key dir [-3, 9, -4], fill {'color': '#4a5a8a', 'i': 0.285, 'dir': [6, 3, 5]}, rim {'color': '#ffb060', 'i': 0.74, 'dir': [2, 6, -9]}, fog [8, 45, '#1c2236']
- Export: L1_london_street.glb (5.7 MB)

### L2 costumier

- Reference: tile 2: theatrical costumier / dressing room
- Places in the film: p4 (light: interior); shots 10, 11, 12
- Size of the play area: [10, 7] m; era 1910
- Geometry / assets: damask-papered room with wainscot, ceiling beams, door, curtained window with a sun spot, theatre prints, wall clock, robe rails with turned robes, gilt mirror, fitting table with turbans / beards / pearls, dress form, hat stand, trunks, silk bolts, rug, hat boxes, jewel casket
- Materials: damask wallpaper texture, oak wainscot, gilt (metal gold), silk and velvet cloth, brass, mirror glass
- Lights: warm gas brackets (point lights, flicker), window sun spot, mirror glints
- Camera anchors: mirror and fitting table at [2.6,2.5]; robes [x0+.7,2.0,1.2]; window [x1-.4,2.2,1.6]
- Dressing added by the Environment Director: clutter, chair, side_table, candle, chair, clock
- Light design: key dir [-4, 7, -3], fill {'color': '#ffd0a0', 'i': 0.294, 'dir': [6, 3, 5]}, rim {'color': '#ffb870', 'i': 0.873, 'dir': [2, 6, -9]}, fog [8, 28, '#3a2418']
- Export: L2_costumier.glb (0.8 MB)

### L3 telegraph

- Reference: tile 3: telegraph office
- Places in the film: p3 (light: interior); shots 7, 8, 9
- Size of the play area: [11, 9] m; era 1910
- Geometry / assets: cast-iron columns and roof girders, tall windows on the right, public counter with brass Morse key (animated), sounder, tape inker (paper grows), forms and inkwell, 8 operators' desks, green pendant lamps, regulator clock (pendulum), pigeon-holes, overhead wires, notice boards, stools
- Materials: oak counter, cast iron columns, brass key and sounder (PBR brass), green enamel shades, paper
- Lights: daylight spot through the right-hand windows, green pendant lamps
- Camera anchors: Morse key [0.8,2.2,1.12]; clock [1.6,y1-.3,2.5]; window [x1-.4,3,2]
- Dressing added by the Environment Director: clutter, side_table, book_stack, chair
- Light design: key dir [6, 7, -2], fill {'color': '#d8e0e8', 'i': 0.392, 'dir': [6, 3, 5]}, rim {'color': '#ffd8a0', 'i': 0.873, 'dir': [2, 6, -9]}, fog [10, 40]
- Export: L3_telegraph_office.glb (0.5 MB)

### L4 station

- Reference: tile 4: Paddington train shed
- Places in the film: p5 (light: day); shots 13, 14
- Size of the play area: [16, 20] m; era 1910
- Geometry / assets: stone platform with edge stones, 3 tracks on sleepers, iron columns, arched iron ribs (R 16 m) with glazing, end daylight, GWR 4-4-0 locomotive + tender + 4 lit coaches, chimney and drain steam, luggage barrow with trunks, hanging two-faced clock, gas lamps, hanging globes, benches, enamel signs
- Materials: stone and brick (relief), cast iron (PBR iron), frosted glazing (alpha texture), Brunswick green paint, brass, copper
- Lights: daylight spots under the roof (one shadow-casting), end-of-shed daylight plane, gas lamps, hanging globes, lit coach windows
- Camera anchors: locomotive [5.8,6.8,1.4]; clock [-0.5,12,3.6]; barrow; bench
- Dressing added by the Environment Director: bench, crate, clutter, sign, plant, crate, chair, wall_shelf
- Light design: key dir [-3, 8, 4], fill {'color': '#c0c8d4', 'i': 0.38, 'dir': [6, 3, 5]}, rim {'color': '#fff0d0', 'i': 0.85, 'dir': [2, 6, -9]}, fog [25, 160, '#8a949e']
- Export: L4_paddington_station.glb (4.8 MB)

### L5 carriage

- Reference: tile 5: GWR saloon carriage
- Places in the film: p6 (light: day); shots 15
- Size of the play area: [3.2, 9] m; era 1910
- Geometry / assets: teak-panelled GWR saloon: velvet armchairs in bays, small tables, brass luggage racks with cases, clerestory with lamps, windows with moving landscape (near hedges, far hills), flickering sun patches, end door
- Materials: teak (wood texture), green velvet (texture), brass racks, cream ceiling, glass
- Lights: flickering sun spot moving along the windows, clerestory lamps
- Camera anchors: window [1.2,1.5,1.3]; seat [0.85,1.2,0.6]; door [0,y1-.3,0]
- Dressing added by the Environment Director: clutter, book_stack
- Light design: key dir [6, 6, 0], fill {'color': '#dfe6ee', 'i': 0.45, 'dir': [6, 3, 5]}, rim {'color': '#fff0d0', 'i': 1.0, 'dir': [2, 6, -9]}, fog [8, 60, '#b8b0a0']
- Export: L5_gwr_saloon_carriage.glb (0.3 MB)

### L6 harbour

- Reference: tile 6: Weymouth / Portland naval harbour
- Places in the film: p7 (light: day); shots 16
- Size of the play area: [24, 30] m; era 1910
- Geometry / assets: stone quay with coping, timber piles, steps, bollards with ropes, crates, barrels, capstan, lamps, 2 steam cranes, brick warehouses, animated sea, steam pinnace at the steps (smoking), tug, rowing boats, HMS Dreadnought at anchor in the bay, distant battleships, Portland headland, gulls
- Materials: granite coping, timber piles, cast iron cranes, brick warehouses, animated water (PBR, roughness .3), riveted grey hull plate
- Lights: sun + sky, quay lamps
- Camera anchors: launch [5.6,3.2,0.6]; quay [0,3,0]; ship [70,230,20]; crane
- Dressing added by the Environment Director: barrel, sack, crate, sack, crate, barrel
- Light design: key dir [-8, 6, 2], fill {'color': '#b0c4d8', 'i': 0.45, 'dir': [6, 3, 5]}, rim {'color': '#ffe8c0', 'i': 1.0, 'dir': [2, 6, -9]}, fog [70, 620, '#b4c0cc']
- Export: L6_naval_harbour.glb (3.1 MB)

### L7 anchorage

- Reference: tile 7: HMS Dreadnought at anchor (exterior)
- Places in the film: p1 (light: golden); shots 1, 2, 3
- Size of the play area: [24, 30] m; era 1910
- Geometry / assets: animated sea, steam pinnace broadside (awning struck, smoking funnel) with its wake, HMS Dreadnought at anchor 70 m off (true 160 m length), distant battleships, Portland headland, gulls
- Materials: animated water, riveted hull plate texture (toon-mapped), teak decks, black boot-topping, red antifouling
- Lights: low golden sun from behind the ship (key dir [-6,-9,5]), warm haze fog 120-1200 m
- Camera anchors: dreadnought [-8,72,20]; boat [0,1.6,0.5]
- Dressing added by the Environment Director: -
- Light design: key dir [-6, -9, 5], fill {'color': '#b8b8d0', 'i': 0.388, 'dir': [6, 3, 5]}, rim {'color': '#ffd8a0', 'i': 1.05, 'dir': [2, 6, -9]}, fog [120, 1200, '#c8bcc8']
- Export: L7_dreadnought_anchorage.glb (2.4 MB)

### L8 deck

- Reference: tile 8: the warship deck
- Places in the film: p8, p10, p13 (light: day, golden, golden); shots 17, 18, 19, 22, 23, 26, 27
- Size of the play area: [22, 30] m; era 1910
- Geometry / assets: HMS Dreadnought herself, true size: teak forecastle deck between the wing turrets P and Q, 12-inch turrets, fore funnel and tripod mast ahead, after funnel astern, rails with wires, ventilators, capstan, bollards, rope coils, life rings, hatch, skylight, Channel Fleet ships, headland, gulls
- Materials: teak plank deck (texture), riveted grey plate (texture), steel guns, brass capstan, white canvas, hemp rope
- Lights: sun + sky, fog 60-520 m blue-grey
- Camera anchors: turret (port wing, P) [-7.9,1.0,1.6]; funnels [0,23,14]; tripod [0,15,30]; bridge [0,34,6]
- Dressing added by the Environment Director: bucket, crate, barrel, bucket
- Light design: key dir [-6, 9, 4], fill {'color': '#b8c8dc', 'i': 0.45, 'dir': [6, 3, 5]}, rim {'color': '#fff2d8', 'i': 1.1, 'dir': [2, 6, -9]}, fog [60, 520, '#a8b6c4']
- Export: L8_dreadnought_deck.glb (2.6 MB)

### L9 engine

- Reference: tile 9: engine room (used as the below-decks passage)
- Places in the film: p9 (light: interior); shots 20, 21
- Size of the play area: [7, 14] m; era 1910
- Geometry / assets: chequer-plate floor, riveted plate walls and frames, grating gangway with handrails, turbine casings with flanges and bolts, pipe runs, risers, lagged steam main, gauge board (6 gauges, needles moving), hand wheels, engine-order telegraph, catwalk, ladder, caged lamps, steam leaks
- Materials: chequer plate (PBR steel), riveted plate walls, bright steel, copper and brass pipes, lagging cloth, glass gauges
- Lights: caged bulkhead lamps (point lights), warm spill, steam haze
- Camera anchors: wheel [-0.8,2.6,1.25]; gauges; gangway [0,6,0.4]; door
- Dressing added by the Environment Director: clutter, bucket, crate, barrel
- Light design: key dir [1, 8, -2], fill {'color': '#ffb870', 'i': 0.294, 'dir': [6, 3, 5]}, rim {'color': '#ffd090', 'i': 0.873, 'dir': [2, 6, -9]}, fog [6, 26, '#2a2018']
- Export: L9_engine_room.glb (1.8 MB)

### X1 press

- Reference: not on the sheet: newspaper press hall (earlier set, kept for the last beat)
- Places in the film: p11 (light: night); shots 24
- Size of the play area: [12, 7] m; era 1910
- Geometry / assets: the earlier press-hall set (place_kit naval pack): flat-bed presses, drive belts, type cases, paper stacks, green work lamps
- Materials: cast iron, timber, paper
- Lights: green work lamps
- Camera anchors: press [0,0.3,1.3]
- Dressing added by the Environment Director: clutter, sign, crate, sacks, bench, clock, wall_shelf, book_stack
- Light design: key dir [-2, 8, -4], fill {'color': '#ffcf8a', 'i': 0.273, 'dir': [6, 3, 5]}, rim {'color': '#ffb060', 'i': 0.778, 'dir': [2, 6, -9]}, fog [4.9, 18.2, '#20180f']

## Versions

- era1910.js 530a83a6efe7
- film.json end frame 1800 (60.00 s)

## Ship consistency check (measured on the exports)

The 16 `dn_*` meshes of HMS Dreadnought were read back from `L6_naval_harbour.glb`, `L7_dreadnought_anchorage.glb` and `L8_dreadnought_deck.glb`
(vertex count + local bounding box of each mesh). The signature is identical in all three files (md5 `e081d43a81`): the ship has the same
geometry in every location; only her placement (position / yaw / waterline) differs.
