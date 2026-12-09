# I Survived 24 Hours in the Abandoned Server — preview

- `Abandoned_Server_PREVIEW.mp4` — 2:00 draft (640x360 render, 12 fps, upscaled overlay 1280x720).
- Assets: Poly Haven (CC0) — HDRIs kloofendal_overcast_puresky, kloppenheim_02_puresky, qwantani_dusk_2_puresky, qwantani_sunrise_puresky; textures (leafy_grass, overgrown_concrete_pavers, road_damaged, painted_brick, rusty_corrugated_iron, brick_moss, ...); models (large_iron_gate, Television_01, garden_gnome, barrels, crates, street lamps, plants, rocks, ...).
- Voices: Kokoro TTS. Music/SFX: procedurally synthesized.
- Build: `python3 src/mk3.py` assembles `anim3.py` from head/mid/tail; `anim3.py prev|final a b step outdir`; `overlay3.py in out`; ffmpeg with `full_mix.wav` from `build_audio3.py`.
