# Production errors and what fixed them

- **Dropped frames in newsreels.** Inverse telecine (`decimate`) was applied to every film. The newsreel transfers have no clean 3:2 pattern, so good frames were thrown away and shot times shifted. Newsreels are now only deinterlaced; the true frame rate is measured by counting frames.
- **Mispronounced names.** The local voice misread Spitsbergen, Mys Shmidta, Maracaibo, Penkovsky and Sverdlovsk. Respellings live in `agents/voiceover/agent.py`; recognise every proper noun with Whisper before rendering.
- **Music under newsreel speech.** The Universal soundtrack has library music of unknown rights. Only passages of plain speech are used as original sound.
- **Colour casts.** The faded 1972 print turned magenta and green after contrast correction. Saturation is now reduced per shot, by how strong the cast is.
- **Antarctica missing on the globe.** The outline crosses the date line and must be closed over the pole.
- **Wrong picture under a name.** A clip of cloud cover had been placed as the Mys Shmidta airfield frame. Check every named place against the source film, not against the shot list.
- **Music only in the sub-bass.** The first score had 90% of its energy below 80 Hz, so phones and laptops would play none of it. The drone was lowered and strings, pulse and bells now carry the score. Measure the spectrum, not only the loudness.
- 2026-12-23 10:26 EPISODE_001, stage packaging: description too long: 5126
- 2026-12-23 10:26 EPISODE_001, stage packaging: description too long: 5022
- 2026-12-23 10:32 EPISODE_001, stage qc: 2 checks failed
- **Fade to black inside a source shot.** The opening shot of the capsule ran into a fade in the 1972 film: 1.2 s of black at 0:14. The black-screen check caught it. Leave two seconds before the end of a source shot that closes a sequence.
- **Description over 5,000 characters.** Twenty-two film credits take half of it. Keep the body to two short paragraphs.
- **Delivery limit is 400 MiB per file.** Compress the single-file copy to about 1.95 Mbit/s and split the master into parts under 390 MB.
