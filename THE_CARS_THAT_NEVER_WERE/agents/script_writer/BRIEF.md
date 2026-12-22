# Script brief

Write `script.md` and `meta.json` for a 20 to 30 minute documentary in natural American English, from `facts.json` only.

- 3,300 to 3,800 words. Eight parts: hook, introduction, background, the secret project, design and technology, what went wrong, aftermath, conclusion. Extra chapters are fine.
- Open on a scene and a question. No greeting, no request to subscribe.
- Write for the ear: short sentences, one idea each, concrete detail. No filler, no repeated points.
- Numbers as words where a voice could stumble. Say so on air when sources disagree. Mark every guess as a guess.
- Every paragraph lists its fact ids in `~ facts:`. A claim with no fact id must not be in the script.
- Attribute single-source claims by name ("According to ...").

Format (see `projects/EPISODE_001/script.md`; the parser is `parse_script` in `agents/common.py`):

    # Title
    ## CHAPTER NAME | mood            mood: hook intro background secret tech design wrong after final
    ~ photos: tag1, tag2              most relevant first; every tag must exist in visuals.json
    ~ gfx: name | s=2-3 | {json}      graphic shown over sentences 2 to 3 of the paragraph
    ~ facts: F01, F02
    One paragraph on one line.

Graphics and their parameters: bigtext(text, sub) stamp(text, sub, color) timeline(year, label) quote(text, by, src) headline(paper, date, head, note) doc(title, lines, note) specs(title, rows) bars(title, unit, items, note) objections(title, items) headshots(title, items) deaths(items) map(points[[name, lon, lat]], label) layout(title) rotor(rotors). `drivetrain`, `dims` and `oil` are specific to episode 1. New schematics may be added to `agents/video_editor/graphics.py`.

A graphic every 20 to 40 seconds. Never put a graphic over a sentence it does not illustrate.

`meta.json`: title (under 70 characters, curious but true), title_card, alt_titles, slug tags (20), hashtags (3-5), pinned_comment, thumbnail_text (two variants, 2 to 4 words), thumbnail_tag.
