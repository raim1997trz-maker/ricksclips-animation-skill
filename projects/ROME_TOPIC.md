# Video: "What if you lived in ancient Rome as a regular guy?"

60 s, vertical, English voiceover, RicksClips style, everything free.
Built on the lessons of the Everest video: 11 scenes of 4–7 s, each with a chain of actions, plus a second character who always reacts.

## Characters
- **Marcus** (the hero from the Everest cast in a tunic): an ordinary Roman, optimistic, unlucky.
- **Landlord**: fat, with a key ring (the analogue of the sheriff).
- **Neighbour**: a nerd in a toga who knows everything and comments on it.
- **Fuller**: a launderer with a bucket (the analogue of the sherpa).

## Script (about 150 words, about 60 s)

| # | ~s | Voice | Action chain in the scene | 3D set / props |
|---|---|---|---|---|
| 1 | 0–5 | "What if you lived in ancient Rome… as a totally regular guy?" | Marcus steps out of the door, stretches, the morning sun shines; a bucket of slops flies from a window above, Marcus dodges, it hits the neighbour | Narrow street, insula, window |
| 2 | 5–11 | "You rent a tiny room on the top floor of an apartment block. Up there it's the cheapest… because it burns first." | Marcus climbs the stairs and gets tired, opens the door: a cupboard-sized room; the landlord takes the coins, gives a key, and on the way out points at a fire bucket | Staircase, 5-storey insula, bucket |
| 3 | 11–16 | "No kitchen. Cooking with fire up there is a great way to lose the building." | Marcus lights a little stove, the landlord bursts in and puts it out with a bucket, wags his finger | Stove, smoke |
| 4 | 16–22 | "So you grab street food at a thermopolium — Rome's fast food counter." | Marcus goes down to the counter, the vendor ladles stew from the clay jars in the counter, Marcus pays and eats right in the street | Counter with jars set into it (like in Pompeii) |
| 5 | 22–28 | "Everything comes with garum: sauce made from fish guts fermented in the sun." | The vendor pours sauce from an amphora, flies circle; Marcus sniffs, his eyes water, he eats anyway and gives a thumbs-up | Amphora, flies |
| 6 | 28–34 | "Bread? If you're a citizen, the state hands out grain for free." | Queue at the distribution; the official checks a tablet and pours grain into Marcus's sack; the sack has a hole and the grain trails behind him | Sack, tablet, grain (3D particles) |
| 7 | 34–40 | "Laundry day: the fuller washes your toga… in urine. It whitens fabric." | The fuller stomps the toga in a vat; Marcus approaches, works out what's in it, holds his nose; gets back a sparkling white toga | Vat, toga |
| 8 | 40–45 | "Urine was so useful that Emperor Vespasian taxed it. 'Money doesn't stink.'" | A tax collector walks up to the public pots with a tablet, sniffs a coin and puts it in his purse | Pots, coins |
| 9 | 45–51 | "The public toilet: twenty seats, no walls, and a shared sponge on a stick." | Marcus sits down on the shared bench, the neighbours nod politely; someone passes the sponge on a stick; Marcus sees it and backs away | Latrine with a row of seats, sponge on a stick |
| 10 | 51–56 | "At least the baths are cheap. No soap — you rub on oil and scrape it off with a metal blade." | Marcus in the baths: rubs on oil, the neighbour scrapes him with a strigil; Marcus is shiny like the hot dog cart | Baths, strigil, columns, steam (3D) |
| 11 | 56–60 | "And at night you can't sleep: carts were banned in daytime, so they all rumble past at night." | Marcus lies down on the bed, under the window a cart rumbles past, then another; Marcus puts a pillow over his head; freeze frame | Night street, carts, torch (dark scene) |

## Facts (double-check before release)
- Insulae were multi-storey blocks; the upper floors were cheaper, with no water and a higher fire risk. ✓
- Thermopolia were street food counters with jars set into them (one was found intact in Pompeii in 2020). ✓
- Garum was a fermented fish sauce, extremely popular. ✓
- The grain dole (annona) gave free grain to citizens of Rome. ✓
- Fullers used urine for washing and whitening; Vespasian's tax on urine and the phrase "pecunia non olet". ✓
- Public latrines had shared benches and no partitions. ✓
- The "sponge on a stick" (tersorium) **is disputed by historians** (it may have been for cleaning the toilet, not the person). Say "probably" or "historians think" in the voiceover.
- Strigil plus oil instead of soap in the baths. ✓
- A ban on carts in daytime (Caesar's law), so the city was noisy at night. ✓

## Technical plan
1. The 3D world is a Roman street: insula, counter, latrine, baths, night street. It comes from the procedural props in `world/props*.py`, built the same way as on Everest.
2. Acting is chains in `chars/acting.mjs`: hands go to the screen coordinates of 3D props (bucket, ladle, sack, sponge).
3. Animated props: the flying bucket, grain from the hole, steam in the baths, the cart at night.
4. Scene 11 is a dark night scene: it fixes the "deep shade" metric.
