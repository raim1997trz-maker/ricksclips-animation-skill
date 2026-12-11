# Script rules (user rules 2026-12-11; they bind every script, short or long)

Read this before writing any SCRIPT.md. These rules come before the beat formulas in STORYTELLING.md.
The linter `python -I tools/script_lint.py episodes/<name>/SCRIPT.md` checks what a machine can check.

## 1. Three openings, pick the fastest
Write three different first lines before the script, each in a different form:
- **Number:** a concrete, sourced figure. "In 1882, one tree in New York carried 80 electric bulbs. Each one was wired by hand."
- **Paradox:** two true facts that seem to clash. "The tree you bring indoors every winter was once a fine for bringing indoors."
- **Action:** someone doing the strange thing, right now. "Two crews start digging a tunnel from opposite sides of a mountain, a kilometre apart."
A question works inside any of the three ("Why did engineers dig from both ends at once?" beats "Today we'll talk about building a tunnel").
Pick the one that gets the viewer to the point of the video fastest. Write all three and the pick, with a one-line reason, at the top of SCRIPT.md.
**Banned in the opening:** greetings ("Hi everyone", "Welcome back"), restating the title, "today we'll tell you about",
promising the best part at the end ("stay till the end", "the most interesting bit is coming").

## 2. Audience card (at the top of SCRIPT.md, before writing)
At least four fields, plus geography:
| Field | Fill in |
|---|---|
| Age | e.g. 25-45 |
| Interests | e.g. history, engineering, "how did this come to be" |
| Knowledge level | e.g. school level, no specialist terms |
| Reason for the click | the exact question the title and thumbnail raise |
| Geography | country / region, units (metric, imperial, or both), which comparisons they know |

The same topic is a different text for a 65+ viewer and for an engineering student. Write for the card.
Explain every hard term in plain words in the same sentence: tell, do not lecture. Put 2-3 sample phrasings
for this viewer on the card. Defaults for our English channel (global English, mostly US/UK, 18-45, curious non-specialists, clicked for a surprising question):
- "Pressure" not "load-bearing stress": "the weight of the whole hill was pushing down on the roof of the tunnel."
- Give a picture with the number: "130 metres, longer than a football field" (both units when the audience is US: "430 feet").
- Use the viewer's own objects: "a candle the size of your finger", "as heavy as a car", not period jargon.

## 3. Blocks before writing
Plan the meaning blocks before any sentence. Roughly one block per 3-4 minutes of a long video
(a 20 min video = about 5 blocks of about 4 min; a 9 min video = 6-7 blocks; a 60 s short = 3 beats). Not strict timing.
Each block has: **its own question**, **one concrete sourced fact** that answers it, **a transition** to the next question.
Write the block table in SCRIPT.md (block | question | fact + source row | transition) before the text.
**Do not keep the intrigue up all the time.** If the opening promised an answer, give part of it in block 1;
the rest can grow through the video, but nothing promised is held only for the final line.

## 4. Banned phrases (add to this list after every script, right here)
Replace each with an action, a fact or a concrete detail.
1. "Imagine" / "Imagine this" / "Picture this"
2. "But that's not all" / "But wait, there's more"
3. "Everything changed in a single moment" / "In an instant, everything changed"
4. "No one could have predicted" / "Nobody could have imagined"
5. "This story changed the world forever" / "changed history forever"
6. "Little did they know"
7. "And the rest is history"
8. "You won't believe"
9. "Stay till the end" / "the most interesting part is at the end"
10. "Today we'll talk about" / "In this video" / "Welcome back"
11. "Have you ever wondered" (found in new-year-tree, 2026-12-11: an empty question; ask the concrete one instead)
12. "Think about it." (new-year-tree: filler before a fact)
13. "Here's the thing." (new-year-tree: filler before a fact)
(Russian equivalents for Russian scripts: «Представьте себе», «Но это ещё не всё», «Всё изменилось в один момент»,
«Никто не мог предположить», «Эта история навсегда изменила мир».)
The linter holds the same list in `BANNED` (tools/script_lint.py): add a new cliché in both places.

## 5. Check stage before the voice (never send draft 1 to the voice)
After the draft, a separate pass that first LISTS the problem fragments (quote + line), then fixes them:
1. Where does a thought repeat? (same claim twice, same image twice)
2. Which numbers, dates and names need confirming? Each one must have a row in sources.md that says exactly that.
3. Where was an answer promised but not given? (every question in the text gets its answer, part of it in block 1)
4. Which paragraphs can go with no loss of meaning? Cut them.
Then run the linter (0 hits). Write the list and the fixes to `episodes/<name>/script_check.md`.
**The user reads the first 60 seconds of the text and checks the sources before the voice is made.**
Send them: the three openings + pick, the audience card, the block table, the first 60 s of text, sources.md.
