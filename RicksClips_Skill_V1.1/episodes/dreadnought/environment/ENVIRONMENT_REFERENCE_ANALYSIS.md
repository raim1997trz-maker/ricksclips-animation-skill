# ENVIRONMENT REFERENCE ANALYSIS — THE DREADNOUGHT HOAX, 1910

Source: the user's reference sheet (`ref/reference_sheet.png`, 1536×1024, a 3×3 grid). Each tile has been cut out to `ref/01_…09_….png`.
The sheet sets **mood, palette, materials and object lists**. It is not a blueprint and it never appears in the video.
Where a tile disagrees with the historical record, the record wins. Each such case is listed under **Correct**.

Engine used: our own three.js film kit, which renders procedural 3D geometry (`templates/threejs_film`). Blender is not installed in this container.
The kit gives:
- PBR metal (`ctx.pbr`);
- normal-mapped brick, stone, wood and cobble (`ctx.relief`);
- a lit cloud sky;
- soft PCF shadows and fog;
- additive light shafts and lamp bloom;
- depth of field and vignette in the post pass.

It has **no** path-traced global illumination and **no** screen-space AO. Two cheaper substitutes stand in for them:
- bounce: fill lights;
- contact darkening: shadow-catching floors.

Every location is exported as an editable `.glb` (`render.mjs --export-lock`). It opens in Blender with the same layout.

Coordinates below are plan metres: x to the right, y away from the default camera, z up.

---

## L1 — LONDON STREET (ref 01) → kind `street` (1910 build)

| | |
|---|---|
| Architecture | 4–5 storey Victorian Gothic and Italianate stone fronts: ashlar ground floor, arched windows, cornices, dormers and chimney stacks. A Westminster clock tower closes the vista down the street. |
| Geometry | A straight street 12 m wide (8 m road, two 2 m pavements) running away from the camera. Facades on both sides; the vista is closed by the tower about 300 m off. |
| Materials | Wet granite setts with puddle reflections; Portland and sandstone ashlar; iron lamp posts; brass lamp frames; dark lacquered coachwork; horse hair. |
| Palette | Cold blue-grey dusk (#5a6478 sky, #3a3e48 stone in shadow) against warm sodium-amber gas light (#ffc56a) and lit windows. |
| Light | Overcast dusk from the sky dome, plus 6–8 gas lamps (warm point lights with bloom) and warm window glow. Wet setts carry long reflections. |
| Layout | FG: a gas lamp at the left kerb, a puddle, a news kiosk with posters. MG: a hansom cab with its horse, a motor car, pedestrians in coats and bowlers. BG: a motor bus, the facades in perspective, the clock tower, trees on the right. |
| Atmosphere | Damp, drizzle haze, chimney smoke, distance fog. |
| Small details | Railings, area steps, shop signs, sandwich-board men, newspaper posters, kerbstones, horse droppings left out. |
| Camera | A crane down from the lamp tops to head height; a dolly along the facade; a tracking shot with Cole walking. |
| Animated | Lamp flames flicker; the horse's head bobs; the cab and car drive through; the bus moves in the BG; smoke and haze drift; pedestrians walk. |
| **Correct** | The tile's **closed-top red double-decker** is a 1930s type. In February 1910 the LGOC B-type was not yet in service (October 1910). Build a **horse omnibus, open-topped with garden seats**, plus a 1908–10 open motor car with brass lamps. The **1920s saloon car** is replaced by that open tourer. No trams in Whitehall. |

## L2 — DRESSING ROOM / THEATRICAL COSTUMIER (ref 02) → kind `costumier` (1910 build)

| | |
|---|---|
| Architecture | Dark mahogany panelled room, 5 × 7 m, 3.4 m high: a cornice, a tall window with drapes on the right, a door at the back. |
| Geometry | Rails of robes along the left wall, a gilt cheval mirror at the back left, a fitting table in the middle, a trunk stack on the right. |
| Materials | Mahogany, gilt frames, velvet, brocade and silk, Persian rug, brass lamp, leather trunks with brass corners, pearl strings. |
| Palette | Warm brown and gold (#5a3422, #c9a25a), jewel-tone robes (plum #5a2a4a, emerald, crimson, ivory). |
| Light | Warm table lamps (key) plus a cool window (fill). A mirror glint. |
| Layout | FG: the jewellery tray, pearls, a purple silk swatch, an open trunk. MG: the fitting table with turbans, beards and spirit gum; a dress form; a hat stand. BG: the robe rails, the mirror, framed prints, a clock. |
| Atmosphere | Dust in the lamp light; quiet, theatrical. |
| Camera | A dolly in past the trunk; a mirror reveal; an orbit round the fitting table. |
| Animated | Dust motes; the lamp flame; robes swaying on the rail; the curtain breathing at the window. |
| Note | Historical: Willy Clarkson, the theatrical costumier, supplied robes, turbans and beards. Show costume and makeup **items** only. No darkened faces on screen (ethics rule). |

## L3 — TELEGRAPH OFFICE (ref 03) → new kind `telegraph`

| | |
|---|---|
| Architecture | A long GPO instrument room, 8 × 12 m: iron columns, tall many-paned windows on the right, a regulator clock in a wooden case. |
| Geometry | A front counter (FG) running across, then rows of operator desks receding to the back wall. |
| Materials | Oak counters, brass Morse keys and sounders, ebonite, paper tape, cast-iron columns, enamel lampshades. |
| Palette | Amber-brown interior (#4a2e1c), green enamel shades (#2f5a3a), cool daylight windows. |
| Light | Green-shaded pendant lamps in rows (warm pools), cool window light from the right, a warm table lamp on the counter. |
| Layout | FG: a brass Morse key, a tape inker with its paper ribbon, telegram forms, an inkwell. MG: operators at desks with sounders. BG: the windows, the clock, pigeon-hole racks, a door. |
| Camera | A push in on the Morse key (insert); a dolly along the desks; a rack focus from the key to the operator. |
| Animated | The key lever taps; tape feeds out of the inker; lamps sway slightly; dust in the window shafts. |
| **Correct** | The tile shows a **glowing laptop-like screen** at a middle desk. Removed: no screens in 1910. |
| Story | Narration says "a friend wired the fleet". In the sources the telegram was sent by Cole's accomplice (Tudor Castle). It is **not** shown as sent by Cole. The sender is shown unnamed. |

## L4 — RAILWAY STATION, PADDINGTON (ref 04) → kind `station` (1910 build)

| | |
|---|---|
| Architecture | Brunel's train shed: wrought-iron arched ribs on cast-iron columns, a glazed roof, smoky light. |
| Geometry | A platform 6 m wide; tracks on the right; the shed span about 30 m; the arch rises to about 16 m. |
| Materials | Cast iron (painted dark), glass, stone flags (wet), steel rails, wooden sleepers, a GWR loco in Brunswick green with a copper chimney cap and brass dome, chocolate-and-cream carriages. |
| Palette | Cold steel-blue daylight (#7c8a98) under the roof, warm lamps (#ffcf7a), green loco (#1f3d2a), cream carriages (#e8dcc0). |
| Light | Overcast skylight through the glazing (with shafts), hanging lamps, a clock lit from behind. |
| Layout | FG: a luggage barrow with trunks, a lamp column. MG: the locomotive and carriages, a porter, passengers. BG: a receding arcade of columns, the roof ribs, the station clock, enamel signs ("PADDINGTON"). |
| Camera | A crane down from the roof ribs; a track along the platform with the train; a low angle past the buffers. |
| Animated | Steam and smoke from the loco; lamp flicker; passengers walking; pigeons. |
| **Correct** | GWR, not LNWR: green loco with a red buffer beam (the tile's red buffer beam is right); carriages chocolate and cream. "Special carriage" = a saloon coach. |

## L5 — TRAIN INTERIOR, GWR SALOON (ref 05) → new kind `carriage`

| | |
|---|---|
| Architecture | Coach body 2.6 m wide, 2.3 m clerestory roof, polished teak and mahogany panels, a door at the end. |
| Geometry | Open saloon: paired armchair seats either side of a centre aisle, windows down both sides, a luggage rack above each window. |
| Materials | Varnished teak, green buttoned velvet, brass handrails and lamp brackets, cut-glass lamp shades, bevel glass. |
| Palette | Warm honey wood (#8a5a2a), deep green velvet (#2e4a32), brass (#c9a24a); green countryside outside. |
| Light | Daylight from the windows (moving), warm gas or electric lamps on the brackets. |
| Layout | FG: a seat back with an antimacassar, a brass handle. MG: seats, a small table. BG: the end door with a window, lamps in perspective, luggage on the racks. |
| Camera | A dolly down the aisle; a shot over a shoulder past the window. |
| Animated | Landscape scrolling past the windows (parallax: near hedges fast, far hills slow); a gentle body sway; lamp shades rocking; sunlight flicker from passing trees. |

## L6 — NAVAL HARBOUR, WEYMOUTH / PORTLAND (ref 06) → kind `harbour` (1910 build)

| | |
|---|---|
| Architecture | A stone quay with timber piling, warehouses with slate roofs, iron cranes. |
| Geometry | The quay edge runs diagonally; the harbour water fills the left half; the fleet lies at anchor in the bay beyond. |
| Materials | Granite setts, wet timber, rusty iron cranes, hemp rope, tarred bollards, water. |
| Palette | Lavender-grey dawn sky (#8a8aa0), steel-blue water (#4a5a6c), warm windows. |
| Light | Low, soft morning sun through haze; strong water reflections. |
| Layout | FG: a bollard with rope, crates, a capstan. MG: the steam pinnace waiting at the steps, tugs and boats moored. BG: two steam cranes, warehouses, HMS Dreadnought and other ships at anchor, the Portland headland. |
| Camera | A wide crane over the quay; a track with the party along the quay edge. |
| Animated | Waves; boats bobbing; smoke from the pinnace and the ships; gulls; flags; a crane hook swaying. |
| Note | Historical: the party went from Weymouth by launch to the ship at anchor. |

## L7 — HMS DREADNOUGHT EXTERIOR (ref 07) → new kind `anchorage` — the key location

| | |
|---|---|
| Geometry (historical) | About 160 m long, 25 m beam. From bow to stern: A turret on the centreline forward, the conning tower and bridge, the **fore funnel**, the **tripod foremast directly behind it** (smoke fouled its spotting top at speed), the **wing turrets P and Q** port and starboard amidships, the **after funnel**, the mainmast with a boat derrick, then **X and Y turrets on the centreline aft**. Ten 12-inch guns in five twin turrets; only 8 can fire on one broadside. Also: torpedo-net booms along the sides, ship's boats amidships, anchors in hawse pipes, a White Ensign at the stern. Checked in web search: tripod abaft the fore funnel, wing turrets amidships, A/X/Y on the centreline (sources below). **Not verified:** whether the mainmast was a pole or a light tripod. The model uses a pole mast with a derrick, which is low-detail and easy to swap. |
| Materials | Riveted grey-painted steel plates with weathering streaks, rust at the hawse and scuppers, a black boot-top at the waterline, teak decks. |
| Palette | Warship grey (#8c9096), dark grey shadows, white ensign, sky lavender to blue. |
| Light | Low sun (key) from the side, raking the hull plates; sea reflections. |
| Layout | FG: water and the pinnace approaching. MG: the hull with its accommodation ladder. BG: the fleet and the headland. Scale: people are about 1/90 of her length. |
| Camera | An orbit round the ship; a low pass along the hull from the bow; a crane up the side to the deck. |
| Animated | Sea; ensigns; funnel haze; the pinnace with its wake; gulls. |
| **Correct** | The tile shows **three masts, casemate-style guns and a single turret pair forward**. That is not Dreadnought. The kit builds the historical layout above and uses the **same model** in L6, L7 and L8 (the deck set reuses its turret and superstructure). |

## L8 — WARSHIP DECK (ref 08) → kind `deck` (1910 build)

| | |
|---|---|
| Geometry | The quarterdeck and forecastle of the L7 model at full scale: a 25 m wide planked deck, a turret 8 m across with two 12-inch guns, the superstructure, funnels and the tripod. |
| Materials | **Wood planking** (Dreadnought's weather decks were planked; the tile is right). Riveted steel turret armour, coaming, ventilator cowls, brass fittings, stanchions with wire rails. |
| Palette | Warm planks (#a0764a), warship grey (#8c9096), bunting reds and yellows. |
| Light | Late afternoon sun, crisp shadows of the rails, sky reflections on the steel. |
| Layout | FG: a ventilator, a capstan, rope coils, a life ring. MG: the guard of honour in two ranks, officers, the turret. BG: the superstructure, funnels and tripod, **dress-ship bunting** (signal flags in a line from the mast), the fleet. |
| Camera | A track along the guard of honour; a low angle past the gun muzzles; a crane down from the mast. |
| Animated | Bunting and ensign flutter; funnel haze; sea; gulls; sailors sway. |

## L9 — ENGINE ROOM (ref 09) → new kind `engine`

| | |
|---|---|
| Geometry | A long, high space 7 × 14 m, about 6 m high: a central steel-grating gangway with handrails, machinery on both sides, a ladder to an upper platform. |
| Historical | Dreadnought was the first battleship with **Parsons steam turbines**. The machinery is long turbine casings, condensers, steam pipes with flanges, large hand wheels for the valves, gauges, and engine-order telegraphs. **No big flywheel engine.** The tile's hand wheels, gauge boards and pipe runs are right. |
| Materials | Copper and brass pipes, painted steel, polished gauges with brass bezels, chequer-plate floor, oily sheen. |
| Palette | Warm copper (#b87333) and tungsten-amber lamps (#ffb760) in a dark steel space (#2a2a2e). |
| Light | Caged bulkhead lamps in a row, a warm top light, steam lit from behind. |
| Layout | FG: a valve hand wheel, a gauge, pipe flanges. MG: turbine casings, the gauge board, the engine-order telegraph. BG: the gangway receding into haze, ladders and platforms. |
| Camera | A dolly down the gangway; a slow descent down the ladder; a push in through the steam. |
| Animated | Steam wisps; gauge needles trembling; a lamp flicker; shaft rotation glimpsed through a guard. |
| Story use | Sources do **not** say the visitors saw the engines. L9 is used only as the **below-decks passage** on the way to the wireless and torpedoes (they were taken below for those). No action is staged there that the sources don't report. |

---

## Shared continuity rules
- One Dreadnought model (`dreadnought()`), one scale, one paint. L6 and L7 place it at anchor; L8 is its deck.
- One costumier, one station, one carriage: furniture, door and window positions are fixed by the builder, not by chance.
- Period check: gas or early electric lamps only; no screens, no plastic, no post-1910 vehicles.
- The ethics rule from pre-production holds: the costumes are shown as costume pieces, with no darkened faces and no mockery of real cultures. The humour is aimed at the Navy's gullibility.

## Sources checked for the ship layout (web search, 2026-12-03)
- HMS Dreadnought (1906), Wikipedia — https://www.wikipedia.org/wiki/HMS_Dreadnought_(1906)
- Naval Gazing, "Early Dreadnoughts" — https://www.navalgazing.net/Early-Dreadnoughts
- benjidog.co.uk, "HMS Dreadnought" — https://benjidog.co.uk/battleships/HMS%20Dreadnought.php
- NavWeaps, British 12"/45 Mark X — https://www.navweaps.com/Weapons/WNBR_12-45_mk10.php

Direct page fetches were blocked by this container's network policy. The facts above come from the search-result summaries only.
