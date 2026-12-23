# Working brief for the agent that writes an episode

1. Take the top open, feasible topic from `topics_database/topics.md`. Never repeat a topic marked with an episode number.
2. Research: at least two independent sources for every important claim. Write `projects/EPISODE_nnn/sources.json` (sources, claims with status, conflicts) and `licence_notes.json`.
3. Footage first: search archive.org (National Archives, DoD, NASA, Universal newsreels). Add films to `footage/films.json` and `footage/licenses.json` only when the licence is written on the source page and the producer is known. Unknown licence means it is not used. Never take videos from YouTube uploads. Look through every film as contact sheets and note exact times.
4. Script: 2,800 to 3,800 words, natural American English, short sentences for the ear. Cold open with the strongest true image. Every sentence has shot marks (format in `agents/common.py`). Mark footage that is not the exact event with `~`. Label evidence with #confirmed #cover #witness #unverified #unknown.
5. Aim for 65 to 80% archive video, 10 to 20% photographs and documents, the rest graphics. Mix original sound bites in, but only government or public-domain speech.
6. `python main.py run`. Then watch stills of every shot against its sentence and write `projects/EPISODE_nnn/review.md`. Fix, rerun; only changed blocks are rendered again.
7. Record mistakes in `logs/production_errors.md` and read that file before the next episode.
8. Never upload or publish anything. Never label anything generated as archive film.
