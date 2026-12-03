# Continuity report

tools/production/continuity.py: one location = one kind of place; revisits share architecture and story-object positions.

## Locations and visits

| location | visits (in story order) | time of day per visit | story objects (x, y, z) |
|---|---|---|---|
| palace | p1 -> p2 -> p10 | day -> evening -> night | coffee_set [0.95, 0.95, 0.98] |
| ward | p4 -> p5 -> p8 | interior -> interior -> golden | coffee_set [0.95, 0.95, 0.98]; tea_set [-0.95, 0.95, 0.96] |

## Changes made to revisits

- p2 (palace) now matches p1: added coffee_set, side_table, throne; removed nothing
- p10 (palace) now matches p1: added nothing; removed nothing
- p10 (palace) now matches p1: added light golden -> night (time moves forward); removed nothing
- p5 (ward) now matches p4: added coffee_set, sign_p4; removed nothing
- p8 (ward) now matches p4: added coffee_set, sign_p4; removed nothing

## Characters

| who | puppet | outfit | gear | palette |
|---|---|---|---|---|
| hero | cast:story_cast/hero | peasant | hat=farmStraw | #8a6a3a |
| partner | cast:story_cast/partner | king | hat=crown | #6a2a6a |
| other | cast:story_cast/other | doctor | acc=['roundGlasses'], pieces=['headLamp'] | #efe6cf |
| x_courtier_1 | cast:crowd_cast/x_courtier_1 | - | - | - |
| x_courtier_2 | cast:crowd_cast/x_courtier_2 | - | - | - |
| x_courtier_3 | cast:crowd_cast/x_courtier_3 | - | - | - |
| x_courtier_4 | cast:crowd_cast/x_courtier_4 | - | - | - |
| x_courtier_5 | cast:crowd_cast/x_courtier_5 | - | - | - |
| x_courtier_6 | cast:crowd_cast/x_courtier_6 | - | - | - |
| x_guard_1 | cast:crowd_cast/x_guard_1 | - | - | - |
| x_guard_2 | cast:crowd_cast/x_guard_2 | - | - | - |
| x_guard_3 | cast:crowd_cast/x_guard_3 | - | - | - |
| x_guard_4 | cast:crowd_cast/x_guard_4 | - | - | - |
| x_guard_5 | cast:crowd_cast/x_guard_5 | - | - | - |

Outfits are fixed per character for the whole film (one rig per cast member): no change between scenes.

## Sequence

p1 (palace, day) -> p2 (palace, evening) -> p3 (prison, night) -> p4 (ward, interior) -> p5 (ward, interior) -> p6 (graveyard, evening) -> p7 (street, night) -> p8 (ward, golden) -> p9 (village, golden) -> p10 (palace, night)

Weather per place: p1 indoors (window light reads bright); p2 indoors (window light reads dim); p3 indoors (window light reads moonlit); p4 indoors (window light reads even); p5 indoors (window light reads even); p6 overcast, ground mist; p7 clear, cold, low mist; p8 indoors (window light reads warm); p9 dry, hazy; p10 indoors (window light reads moonlit)

## Issues

- none
