"""THE DREADNOUGHT HOAX - 1910: production bible as data. make_docs.py turns it into the pre-production documents."""

STYLE = ("cinematic stylized 3D animation, Rick-Clips-like cartoon characters with big round heads and expressive faces, "
         "fully volumetric period sets, physically based materials, soft global illumination, shallow depth of field where noted, "
         "9:16 vertical frame, 30 fps")

FACTS = [
    ("Date", "7 February 1910", "NPG print dated 7 Feb 1910; Wikipedia; National Archives blog", "confirmed"),
    ("Ship", "HMS Dreadnought (launched 1906), flagship of the Home Fleet, at anchor off Weymouth / Portland", "Wikipedia HMS Dreadnought (1906); National Archives blog", "confirmed"),
    ("Organiser", "Horace de Vere Cole, practical joker; posed as 'Herbert Cholmondeley' of the Foreign Office", "Wikipedia; Historic UK", "confirmed"),
    ("Earlier prank", "1905 'Sultan of Zanzibar' hoax in Cambridge by Cole and Adrian Stephen", "Wikipedia", "confirmed (not used in film)"),
    ("Participants", "Cole, Adrian Stephen ('interpreter'), Virginia Stephen (later Virginia Woolf), Anthony Buxton (the chief 'prince'), Duncan Grant, Guy Ridley", "Wikipedia; Atlas Obscura", "confirmed"),
    ("Telegram", "Sent by Cole's friend Tudor Castle in the name of Sir Charles Hardinge, signed 'Harding, Foreign Office': Prince Makalen of Abyssinia and suite arriving Weymouth 4.20, wishes to see Dreadnought", "National Archives blog; 1910 press reprints", "confirmed (exact wording varies between sources)"),
    ("Hardinge", "Hardinge later confirmed it was neither signed by him nor sent on his instructions", "National Archives blog", "confirmed"),
    ("Disguise", "Theatrical costumier Willy Clarkson made them up: robes, turbans, false beards and dark stage make-up", "Wikipedia; Atlas Obscura; JSTOR Daily", "confirmed - the film shows robes, turbans and beards only, NOT the skin make-up (see Ethics)"),
    ("Train", "At Paddington, Cole as 'Cholmondeley' demanded and got a special / VIP carriage to Weymouth", "Historic UK; National Archives blog", "confirmed"),
    ("Arrival", "Met at Weymouth; the admiral ordered full dress and a guard of honour, and sent a launch to the jetty", "1910 newspaper reprint (Papers Past); National Archives blog", "confirmed (who met them at the station differs between sources)"),
    ("Admiral", "Admiral Sir William May, C-in-C Home Fleet; ship's captain Herbert Richmond", "Wikipedia", "confirmed"),
    ("Cousin", "Commander Willie Fisher, cousin of Adrian and Virginia, was on the admiral's staff and did not recognise them", "Wikipedia", "confirmed"),
    ("Tour", "Shown the ship; the Daily Express reported the wireless, guns and torpedoes", "Wikipedia (Daily Express report)", "confirmed as press report; exact route unknown"),
    ("Language", "Made-up language (Latin and Swahili fragments, gibberish); 'Bunga bunga!' as a cry of admiration", "Wikipedia; secondary accounts", "REPORTED - narration says 'reportedly'"),
    ("Photograph", "Group portrait taken at Lafayette's studio, London, the same day before leaving", "National Portrait Gallery", "confirmed - recreated in our own style, not copied"),
    ("Exposure", "Cole told the press and sent the photograph to the Daily Mirror; huge press coverage; Navy embarrassed", "Wikipedia; Atlas Obscura (sequence differs between sources)", "confirmed in outline"),
    ("Not in the film", "No combat, no access to weapon controls, no stolen secrets, no real African royalty, no invented quotes presented as real", "brief", "rule"),
]

CORRECTIONS = [
    ("Scene 3: Cole sends the telegram himself", "the telegram was sent by his friend Tudor Castle, in Hardinge's name", "show the sender only as hands/back; Cole is not at the key"),
    ("Scene 5: a car drives the group to the port", "not in the sources: they went by a special carriage from Paddington to Weymouth, then the admiral's launch from the jetty", "car replaced by train + launch"),
    ("Scene 7: engine room tour", "the press reported the wireless room, the guns and the torpedoes; no source for the engine room", "engine room replaced by the wireless room and a torpedo flat"),
    ("Scene 8: 'Bunga Bunga' as a documented quote", "known from later retellings; treat as reported", "narration says 'reportedly'"),
    ("Scene 9: a printed headline", "exact 1910 headlines are not reproduced; we show the name the press gave it", "headline reads 'THE DREADNOUGHT HOAX', no invented masthead quote"),
]

ETHICS = ("The real hoax used dark theatrical make-up (blackface) on white Britons to impersonate Abyssinian royalty. The film does not "
          "reproduce it and never caricatures African people: the disguise is shown through robes, turbans, gold chains and false beards, "
          "skin tones stay as each character's own, and the joke is aimed at the deception and at the Navy's credulity. The fact sheet "
          "states the make-up plainly so the history is not whitewashed.")

# ------------------------------------------------------------------ characters
CHARS = {
    "COLE": dict(name="Horace de Vere Cole", role="organiser, poses as 'Herbert Cholmondeley' of the Foreign Office", age="28",
                 build="tall, slim, upright posture", face="long face, dark hair, prominent dark moustache, mischievous eyes (from period photographs)",
                 costume="black frock coat, grey waistcoat, wing collar, black top hat, grey gloves, silver-topped cane",
                 colors="black #1c1c22, grey #8a8a92, white collar", acting="poker-faced but always about to laugh; the only one who smirks",
                 walk="long confident strides, cane tapping on every second step"),
    "ADRIAN": dict(name="Adrian Stephen", role="the 'interpreter' (press called him Herr Kauffmann)", age="26",
                   build="very tall and thin (about 1.95 m), towers over everyone", face="narrow face, spectacles, false short beard",
                   costume="dark overcoat, bowler hat, false beard, briefcase with papers", colors="charcoal #2e2e34, bowler black",
                   acting="earnest, busy gestures when 'translating'", walk="stooping, long legs, quick small steps"),
    "VIRGINIA": dict(name="Virginia Stephen (later Virginia Woolf)", role="one of the 'princes', the only woman, disguised as a man", age="28",
                     build="slender, medium height", face="fine features, large thoughtful eyes, false full beard and moustache",
                     costume="long embroidered robe in deep blue and gold, white turban with a jewel, gold chains, false beard",
                     colors="robe #2a3f8a with gold #d8a93a trim, turban #efe6cf", acting="very still and dignified, eyes betray amusement",
                     walk="slow, measured, hands hidden in sleeves"),
    "BUXTON": dict(name="Anthony Buxton", role="the chief 'prince' ('Prince Makalen')", age="28",
                   build="medium height, solid", face="round face, false beard, solemn expression",
                   costume="richest robe: crimson and gold, tall turban with a feather, broad gold chain, rings",
                   colors="robe #8f2f3f, gold #d8a93a, turban #f4efe6", acting="grave, slow nods, the one who says 'Bunga bunga'",
                   walk="ceremonial, chin up"),
    "GRANT": dict(name="Duncan Grant", role="a 'prince'", age="25", build="slim, average height", face="boyish face, false beard",
                  costume="green and gold robe, white turban, sash", colors="robe #3e6a4a, gold trim", acting="curious, keeps fiddling with his turban",
                  walk="light"),
    "RIDLEY": dict(name="Guy Ridley", role="a 'prince'", age="about 25", build="average", face="false beard, expressive eyebrows",
                   costume="orange and gold robe, white turban", colors="robe #c26a2a, gold trim", acting="over-acts the amazement (leans in, hands up)",
                   walk="bouncy"),
    "MAY": dict(name="Admiral Sir William May", role="C-in-C Home Fleet, receives the telegram and the guests", age="60",
                build="stocky, upright", face="grey hair, grey moustache (details not confirmed: keep generic senior admiral)",
                costume="Royal Navy full dress 1910: navy tailcoat, gold epaulettes, gold-laced cuffs, cocked hat, sword, medals",
                colors="navy #1d2440, gold #d8a93a", acting="formal, proud, then baffled", walk="measured"),
    "FISHER": dict(name="Commander Willie Fisher", role="cousin of Adrian and Virginia, on the admiral's staff; does not recognise them", age="about 35",
                   build="tall", face="clean-shaven (generic)", costume="full dress, fore-and-aft cocked hat", colors="navy, gold",
                   acting="looks straight at his cousins and suspects nothing", walk="brisk"),
    "OFFICER": dict(name="Flag lieutenant / guide officer", role="leads the tour", age="30", build="average", face="clean-shaven",
                    costume="full dress with sword", colors="navy, gold", acting="polite smile, no idea", walk="brisk, points ahead"),
    "SAILORS": dict(name="Sailors and Royal Marines", role="guard of honour, crew", age="18-30", build="varied",
                    face="varied, cartoon", costume="sailors: navy jumper, square collar with three white stripes, flat cap with 'H.M.S. DREADNOUGHT' tally; marines: dark blue with white belts, rifles at the present",
                    colors="navy #1d2440, white", acting="stand to attention, eyes follow the guests", walk="drill"),
    "CLERK": dict(name="Post-office telegraph clerk", role="sends the wire", age="40", build="thin", face="spectacles, sleeve garters",
                  costume="waistcoat, shirt sleeves, green eyeshade", colors="brown, green", acting="busy, bored", walk="-"),
    "SENDER": dict(name="Tudor Castle (shown only as hands and back)", role="friend who handed in the telegram", age="-", build="-",
                   face="never shown", costume="gloves, dark coat sleeve", colors="dark", acting="-", walk="-"),
    "STATIONMASTER": dict(name="Paddington stationmaster", role="grants the special carriage", age="50", build="portly",
                          face="mutton-chop whiskers", costume="frock coat, top hat, watch chain", colors="black", acting="impressed, bows", walk="-"),
    "PRINTER": dict(name="Pressman and newsboy", role="the exposure", age="40 / 12", build="-", face="-", costume="apron and cap / flat cap and short jacket",
                    colors="brown", acting="pressman pulls the lever; newsboy runs waving a paper", walk="newsboy sprints"),
}

LOCS = {
    "HARBOUR": dict(name="Portland / Weymouth Bay with HMS Dreadnought at anchor", period="February 1910, afternoon",
                    fg="choppy grey water, a mooring buoy, gulls", mg="HMS Dreadnought: long grey hull, two funnels with dark smoke, tripod foremast, five twin 12-inch turrets, White Ensign",
                    bg="other grey warships of the Home Fleet, Portland cliffs in mist", moving="waves, smoke from funnels, flags, gulls, the launch's wake",
                    light="overcast winter daylight, low sun breaking through, cold sea haze", palette="steel grey, slate blue, cold white, a touch of brass"),
    "DECK": dict(name="Dreadnought quarterdeck and gangway", period="1910", fg="brass rail, coiled rope, ladder top", mg="sailors and marines in two lines, officers in full dress",
                 bg="12-inch turret, funnels, tripod mast, bay beyond", moving="flags, smoke, sailors' collars in the wind, water glints",
                 light="flat sea light with a cold rim from the sky", palette="navy, gold lace, grey steel, teak deck"),
    "LONDON": dict(name="London street, 1910", period="winter afternoon", fg="wet cobbles, a lamp post, a puddle", mg="Cole on the pavement, horse cabs, a motor bus",
                   bg="brick and stone terraces, shop signs, fog", moving="cabs, pedestrians, drizzle, gas lamp flicker",
                   light="soft grey diffuse light, warm shop windows", palette="wet grey, sepia brick, warm amber windows"),
    "COSTUMIER": dict(name="Theatrical costumier's shop and fitting room", period="1910", fg="a table with false beards, jewels, papers", mg="the six friends, a tall cheval mirror",
                      bg="racks of robes, turbans on stands, posters of stage shows", moving="gas lamp flicker, dust in the lamp light, swaying robes",
                      light="warm gaslight, hard shadows, mirror glints", palette="mahogany, deep red velvet, gold, warm amber"),
    "TELEGRAPH": dict(name="Post-office telegraph counter", period="1910", fg="telegraph key and sounder, forms, pen", mg="the clerk behind a brass grille",
                      bg="pigeon-hole shelves, clock, posters", moving="sounder arm clicking, clock hand, dust", light="cool window light + green lamp",
                      palette="dark wood, brass, green"),
    "CABIN": dict(name="Admiral's day cabin aboard Dreadnought", period="1910", fg="desk with charts and inkwell", mg="the admiral, the messenger",
                  bg="wood panelling, portholes showing sailors hurrying", moving="lamp swing, sea light through portholes",
                  light="warm lamp + cold porthole light", palette="teak, brass, navy"),
    "STATION": dict(name="Paddington station and Weymouth platform", period="1910", fg="luggage trolley, milk churns", mg="the group, stationmaster, porters",
                    bg="steam locomotive under iron-and-glass roof", moving="steam, smoke, pigeons, the train", light="hard light through the glass roof cut by steam",
                    palette="soot black, green loco, cream steam"),
    "CARRIAGE": dict(name="First-class railway carriage", period="1910", fg="window frame, curtain", mg="the disguised group seated", bg="English countryside blurring past",
                     moving="countryside, swaying lamps, curtain", light="moving window light", palette="mahogany, green velvet"),
    "WIRELESS": dict(name="Wireless room and torpedo flat below deck", period="1910", fg="spark-gap transmitter, morse key, headphones", mg="operator, guests, officer",
                     bg="steel bulkheads, rivets, a torpedo on its cradle", moving="sparks, needles, lamp flicker", light="deep shadows, bare bulbs, a blue spark glow",
                     palette="steel grey, brass, electric blue"),
    "PRESS": dict(name="Newspaper press hall and street", period="1910", fg="stacks of papers, ink rollers", mg="the rotary press, pressman", bg="belts, shafts, windows; outside a street with a newsboy",
                  moving="rollers, sheets, belts, the newsboy", light="warm industrial lamps, hard shadows", palette="ink black, newsprint cream, warm orange"),
    "WARDROOM": dict(name="Officers' wardroom", period="1910", fg="breakfast table, teacup", mg="an officer reading the paper", bg="portholes, portraits", moving="steam from tea, paper",
                     light="morning porthole light", palette="white linen, navy, brass"),
}

# ------------------------------------------------------------------ narration (per scene)
SCENES = [
    # id, t0, t1, title, EN, RU
    (1, 0, 6, "Hook", "In 1910, six pranksters talked their way aboard Britain's mightiest battleship, and the Navy saluted them.",
     "В 1910 году шестеро шутников пробрались на самый мощный линкор Британии, и флот отдал им честь."),
    (2, 6, 12, "The organiser", "The mastermind was Horace de Vere Cole, a notorious practical joker with a taste for costumes.",
     "Затеял всё Хорас де Вер Коул, известный любитель розыгрышей и маскарадов."),
    (3, 12, 18, "The fake telegram", "A friend wired the fleet in the Foreign Office's name: an Abyssinian prince wished to see HMS Dreadnought.",
     "Друг отправил флоту телеграмму от имени Министерства иностранных дел: абиссинский принц желает осмотреть «Дредноут»."),
    (4, 18, 25, "Disguise", "A theatrical costumier gave them robes, turbans and false beards. One 'prince' was Virginia Stephen, later Virginia Woolf.",
     "Театральный костюмер выдал им мантии, тюрбаны и накладные бороды. Одним из «принцев» была Вирджиния Стивен, будущая Вирджиния Вулф."),
    (5, 25, 32, "The journey", "Posing as a Foreign Office official, Cole demanded a special carriage at Paddington, and the train took them to Weymouth.",
     "Выдав себя за чиновника министерства, Коул потребовал на Паддингтоне особый вагон, и поезд доставил их в Веймут."),
    (6, 32, 39, "Full honours", "The admiral ordered full dress and a guard of honour. Their own cousin, serving aboard, didn't recognise them.",
     "Адмирал приказал надеть парадную форму и выставить почётный караул. Их собственный кузен, служивший на корабле, их не узнал."),
    (7, 39, 48, "The tour", "The papers said they were shown the guns, the wireless and the torpedoes, while Adrian Stephen 'translated' pure gibberish.",
     "По словам газет, им показали орудия, радиорубку и торпеды, а Эдриан Стивен «переводил» полную тарабарщину."),
    (8, 48, 53, "Bunga bunga", "Impressed, they reportedly cried: Bunga bunga!",
     "Восхищаясь, они, по рассказам, восклицали: «Бунга-бунга!»"),
    (9, 53, 58, "Exposure", "Then Cole tipped off the papers, and all of Britain laughed at the Navy.",
     "Потом Коул сообщил обо всём газетам, и над флотом смеялась вся Британия."),
    (10, 58, 60, "Button", "Fooled by a costume party.", "Обманут маскарадом."),
]

# ------------------------------------------------------------------ 60 seconds
# t, loc, shot, view (what we see), action {who: does}, props, background, camera move, light, palette/atmosphere, sfx, transition
S = []
def sec(t, loc, shot, view, action, props, bg, cam, light, mood, sfx, trans, cast=()):
    S.append(dict(t=t, loc=loc, shot=shot, view=view, action=action, props=props, bg=bg, cam=cam, light=light, mood=mood, sfx=sfx, trans=trans, cast=list(cast)))

sec(0, "HARBOUR", "reveal / extreme wide", "Black frame; on the horn blast HMS Dreadnought snaps into view at anchor, broadside, filling the frame",
    {"-": "no characters; smoke rolls from both funnels"}, "the battleship, mooring buoy", "Home Fleet ships in mist, Portland cliffs",
    "camera 0.6 m above the water, 300 m off the beam, 24 mm; a slow push-in starts on the cut", "overcast, low sun behind clouds, cold haze",
    "steel grey, slate blue; awe", "deep steam-siren blast, wind, waves", "hard cut from black (siren on frame 0)")
sec(1, "HARBOUR", "aerial tracking", "Fast flight low over the waves straight at the bow; turrets, funnels and tripod mast grow huge",
    {"-": "gulls lift off the water in front of the lens"}, "battleship, gulls", "spray, other warships",
    "drone-style dolly-in from 300 m to 40 m, height 6 m dropping to 3 m, slight bank", "same; sun glints on wet steel",
    "speed, scale", "whoosh of the camera pass, gull cries, waves", "continuous move (no cut)")
sec(2, "DECK", "side-follow tracking", "Along the quarterdeck: a line of sailors and marines in dress uniform turn their heads together toward the sea",
    {"SAILORS": "turn heads in unison, one adjusts his cap", "OFFICER": "steps forward, hand to sword"}, "rifles at the order, ropes, brass rail",
    "12-inch turret and funnel behind", "camera at chest height 1.4 m, tracks left along the line at walking speed, 28 mm", "flat sea light, cold rim from the sky",
    "anticipation", "boatswain's call (pipe), boots shuffle, flags flap", "whip pan right toward the water", cast=("SAILORS", "OFFICER"))
sec(3, "HARBOUR", "low-angle medium", "The admiral's steam launch pulls alongside: six strangely dressed guests in robes and turbans sit upright",
    {"BUXTON": "sits in front, chin up", "VIRGINIA": "hands in sleeves", "ADRIAN": "towers above the rest, clutching papers", "COLE": "holds his top hat in the wind",
     "GRANT": "steadies his turban", "RIDLEY": "stares up at the ship"}, "steam launch, brass funnel, boathook", "the grey hull wall rising above",
    "camera at water level 0.3 m, 6 m off, 35 mm, slow tilt up from the bow wave to their faces", "grey daylight, water reflections on faces",
    "comic dignity", "launch engine putter, slap of water, boathook knock", "cut on the bump of the launch against the ladder",
    cast=("BUXTON", "VIRGINIA", "ADRIAN", "COLE", "GRANT", "RIDLEY"))
sec(4, "DECK", "over-the-shoulder medium", "At the top of the ladder an officer salutes; the chief 'prince' nods gravely",
    {"OFFICER": "crisp salute", "BUXTON": "slow solemn nod", "SAILORS": "present arms behind"}, "sword, gold epaulette in the foreground",
    "guard of honour, White Ensign", "camera behind the officer's right shoulder 1.6 m, 40 mm, small push-in", "soft daylight, gold lace glints",
    "formal", "'Present... arms!' (non-verbal shout), rifles slap, heel click", "rack focus from the epaulette to Cole behind Buxton",
    cast=("OFFICER", "BUXTON", "SAILORS"))
sec(5, "DECK", "extreme close-up", "Cole's face under the top hat: moustache twitches, he swallows a laugh",
    {"COLE": "lips pressed, eyes sparkle, a tiny snort"}, "top hat brim", "blurred officers", "static 85 mm-look at 0.5 m, rack focus already landed",
    "soft key from the sky, warm skin", "mischief", "stifled snort, music sting", "whip pan left into London (motion blur)", cast=("COLE",))

sec(6, "LONDON", "crane down", "Over wet rooftops and chimneys the camera descends into a foggy London street: cabs, a motor bus, gas lamps",
    {"-": "a cabman flicks his reins; pedestrians with umbrellas"}, "horse cab, motor bus, gas lamps", "terraces, shop signs, fog",
    "crane from 12 m to 2 m, 24 mm, moving forward", "grey diffuse light, warm shop windows", "cool, nostalgic; caption '1910'",
    "hooves on cobbles, distant bus engine, drizzle", "continuous crane into the next beat")
sec(7, "LONDON", "side-follow tracking", "Cole strides along the pavement swinging his cane",
    {"COLE": "walks, taps the cane every second step, tips hat to a lady"}, "cane, top hat", "shop windows sliding past", "camera tracks beside him at 1.5 m, 32 mm",
    "grey light with warm window spill", "confident", "footsteps, cane taps", "he stops; camera stops with him", cast=("COLE",))
sec(8, "LONDON", "medium dolly-in", "He halts at a theatrical costumier's window full of robes, turbans and false beards",
    {"COLE": "turns, leans close to the glass"}, "costumier sign 'THEATRICAL COSTUMIER', display robes", "rain streaks on glass",
    "dolly in from 3 m to 1.5 m, 35 mm", "warm window light on his face", "temptation", "shop bell jingles faintly", "rack focus to the glass", cast=("COLE",))
sec(9, "LONDON", "close-up through glass (rack focus)", "His reflection floats over a dummy wearing a turban; he grins",
    {"COLE": "slow grin, raises one eyebrow"}, "turban on a dummy, false beard on a stand", "reflection of the street", "static, focus pulls from beard to reflection",
    "amber window glow + cool street reflection", "the idea is born", "music: light comedy pizzicato starts", "match cut through the window to the shop table", cast=("COLE",))
sec(10, "COSTUMIER", "high-angle insert", "Inside: a table spread with robes, jewels, false beards, a map of Weymouth and a blank telegram form",
    {"COLE": "his gloved hand slides the telegram form to the centre"}, "beards, jewels, map, telegram form, pen", "gaslit shop, racks",
    "overhead 2 m, slow rotate 15 deg", "warm gaslight, hard shadows", "plotting", "paper rustle, jewels clink", "continuous", cast=("COLE",))
sec(11, "COSTUMIER", "extreme close-up", "Pen nib writes 'DREADNOUGHT' on the form",
    {"COLE": "writes quickly (only hand visible)"}, "fountain pen, ink", "-", "macro, slow push", "warm lamp", "precise",
    "pen scratch", "match cut: nib -> telegraph key", cast=("COLE",))

sec(12, "TELEGRAPH", "macro insert", "A brass telegraph key and sounder clatter at a post-office counter",
    {"CLERK": "his finger taps the key"}, "key, sounder, forms", "brass grille", "macro 0.2 m, tiny dolly along the key", "cool window light + green lamp",
    "urgency", "rapid morse clicks", "continuous", cast=("CLERK",))
sec(13, "TELEGRAPH", "over-the-shoulder medium", "A gloved hand (Cole's friend, face never shown) passes the written message through the grille; the clerk taps it out",
    {"SENDER": "slides the form, gloved fingers drum the counter", "CLERK": "reads, taps, licks pencil"}, "form, grille, inkwell", "pigeon-holes, wall clock 2.50",
    "camera behind the sender's shoulder 1.5 m, 35 mm, slight push", "cool light", "secretive", "clicks, clock tick", "the form flies off toward camera",
    cast=("SENDER", "CLERK"))
sec(14, "TELEGRAPH", "insert", "The printed telegram: 'PRINCE MAKALEN OF ABYSSINIA ... ARRIVE WEYMOUTH 4.20 ... HARDING FOREIGN OFFICE'",
    {"-": "paper flutters into frame and settles"}, "telegram slip", "-", "top-down, follows the paper then holds", "even light", "official",
    "paper flutter, stamp thump", "paper flips over -> admiral's cabin (flip transition)")
sec(15, "CABIN", "medium", "Aboard Dreadnought a messenger hands the telegram to Admiral May at his desk",
    {"OFFICER": "knocks, enters, hands telegram", "MAY": "takes it, adjusts spectacles"}, "desk, charts, inkwell, telegram", "portholes, panelling",
    "camera at desk height 1.2 m, 30 mm, slow orbit 10 deg", "warm lamp + cold porthole", "importance", "knock, door, paper", "continuous", cast=("OFFICER", "MAY"))
sec(16, "CABIN", "low-angle close-up", "The admiral reads, eyebrows shoot up, he looks up and barks an order",
    {"MAY": "reads, stands, points to the door"}, "telegram", "porthole light behind", "camera 0.8 m looking up, 40 mm, push-in", "rim light from porthole",
    "pride, haste", "chair scrape, sharp breath", "cut on the point", cast=("MAY",))
sec(17, "CABIN", "dolly-out reveal", "The officer salutes and runs; through the portholes sailors hurry along the deck to fall in",
    {"OFFICER": "salutes, exits at a run", "SAILORS": "rush past outside", "MAY": "straightens his tunic, reaches for his cocked hat"}, "door, portholes", "deck outside", "dolly back from the door 2 m, 24 mm",
    "same", "commotion", "bugle call 'fall in', running boots", "steam-hiss whoosh to the fitting room", cast=("OFFICER", "SAILORS", "MAY"))

sec(18, "COSTUMIER", "wide reveal (mirror)", "Six friends crowd before a tall mirror among racks of robes; we first see them in the reflection, then the camera turns",
    {"COLE": "directs", "ADRIAN": "ducks under a lamp", "VIRGINIA": "holds a beard", "BUXTON": "tries a turban", "GRANT": "unfolds a robe", "RIDLEY": "poses"},
    "cheval mirror, racks, gas lamp", "posters, curtain", "start on the mirror, dolly out and arc 30 deg to reveal the room, 24 mm",
    "warm gaslight, mirror glints", "playful", "light comedy music, laughter", "continuous", cast=("COLE", "ADRIAN", "VIRGINIA", "BUXTON", "GRANT", "RIDLEY"))
sec(19, "COSTUMIER", "macro tracking", "Across the costumes: embroidered silk, gold chains, turban jewels, false beards on stands",
    {"-": "fabric sways as someone brushes past"}, "robes, chains, turbans, beards", "racks", "macro slide 0.4 m, 60 mm", "warm, specular highlights",
    "luxury", "silk rustle, chain clink", "continuous")
sec(20, "COSTUMIER", "mirror medium", "Duncan Grant winds his turban, checking in the mirror",
    {"GRANT": "wraps turban, tilts head", "RIDLEY": "behind him, adjusts a sash"}, "turban cloth, mirror", "racks",
    "camera over the mirror frame 1.5 m, 35 mm, slight drift", "warm", "fussy fun", "cloth swish", "cut", cast=("GRANT", "RIDLEY"))
sec(21, "COSTUMIER", "close-up", "Virginia Stephen presses on a full false beard and studies herself, very serious",
    {"VIRGINIA": "fixes beard, tilts chin, a tiny smile"}, "false beard, spirit gum bottle", "mirror reflection", "static 50 mm, shallow focus",
    "soft warm key, cool fill", "transformation", "faint music swell", "cut", cast=("VIRGINIA",))
sec(22, "COSTUMIER", "low-angle medium", "Adrian Stephen, a head taller than anyone, checks his 'interpreter' papers and bowler hat",
    {"ADRIAN": "flicks through papers, puts on bowler, bumps the gas lamp"}, "papers, bowler, briefcase", "ceiling, lamp swinging",
    "camera 0.6 m looking up, 24 mm", "swinging lamp light", "comic height", "lamp chain creak, paper", "cut", cast=("ADRIAN",))
sec(23, "COSTUMIER", "POV pan", "Cole's point of view inspecting the line-up: four 'princes' and the 'interpreter' stand to attention",
    {"COLE": "(POV) his gloved hand straightens Grant's sash", "BUXTON": "chin up", "VIRGINIA": "still", "GRANT": "turban wobbles", "RIDLEY": "salutes wrongly", "ADRIAN": "nods"},
    "sash, robes", "racks", "handheld POV pan left-to-right at eye height 1.75 m, 28 mm", "warm", "pride", "music beat on each face", "cut",
    cast=("BUXTON", "VIRGINIA", "GRANT", "RIDLEY", "ADRIAN"))
sec(24, "COSTUMIER", "static high angle", "They file out; the door shuts; the camera stays on the table: a comb, spare beard, empty telegram envelope",
    {"-": "the gas lamp still swings"}, "comb, spare beard, envelope", "door closing", "static 2.2 m high, 28 mm", "warm, swinging shadows",
    "quiet before the storm", "door slam, footsteps fade", "steam blast whoosh to Paddington")

sec(25, "STATION", "low-angle wide", "Paddington: a green steam locomotive rolls in under the iron-and-glass roof in a burst of steam",
    {"-": "porters push trolleys, pigeons scatter"}, "locomotive, trolleys", "glass roof, clock", "camera at rail height 0.4 m, 20 mm, the loco passes the lens",
    "hard shafts through the roof cut by steam", "bustle", "steam whistle, hiss, wheels", "the steam wipes the frame", cast=())
sec(26, "STATION", "medium two-shot", "Cole, as 'Mr Cholmondeley of the Foreign Office', shows his card; the stationmaster bows and waves to a special carriage",
    {"COLE": "presents card with a flourish", "STATIONMASTER": "bows deeply, points"}, "visiting card, watch chain", "the group behind in robes",
    "camera 1.5 m, 35 mm, slow arc 15 deg", "steam-filtered light", "bluff", "crowd murmur, whistle", "cut", cast=("COLE", "STATIONMASTER"))
sec(27, "CARRIAGE", "side medium", "In the plush carriage the 'princes' sit stiffly while English countryside races past the window",
    {"BUXTON": "sits like a statue", "VIRGINIA": "peers out", "ADRIAN": "folds his legs awkwardly", "COLE": "reads a newspaper calmly, glances at the others"},
    "velvet seats, curtain, lamp", "fields and telegraph poles blur", "camera at the window 1.2 m, 28 mm, gentle sway", "moving window light",
    "suspense", "rhythmic wheels", "cut", cast=("BUXTON", "VIRGINIA", "ADRIAN", "COLE"))
sec(28, "STATION", "aerial", "The train crosses the Dorset countryside, a long smoke trail behind it",
    {"-": "smoke trail curls"}, "train", "fields, hedges, coast ahead", "aerial 40 m tracking alongside, 24 mm", "low winter sun", "journey",
    "distant whistle", "crane down onto Weymouth platform")
sec(29, "STATION", "tracking", "Weymouth: the group steps onto the platform; passers-by stare open-mouthed",
    {"BUXTON": "leads", "GRANT": "trips on his robe", "ADRIAN": "carries the briefcase", "VIRGINIA": "walks with hands in sleeves", "RIDLEY": "waves grandly at a porter", "COLE": "walks behind, hat raised"}, "luggage, robes", "small station, posters",
    "camera tracks backwards in front of them 1.4 m, 28 mm", "grey daylight", "spectacle", "murmurs, gasps, footsteps", "cut", cast=("BUXTON", "GRANT", "ADRIAN", "VIRGINIA", "RIDLEY", "COLE"))
sec(30, "STATION", "medium", "A naval officer in full dress meets them and salutes",
    {"OFFICER": "salutes", "COLE": "returns a grand bow"}, "sword, cocked hat", "platform", "camera 1.6 m, 35 mm, slight push", "grey daylight", "formal",
    "salute snap", "cut", cast=("OFFICER", "COLE"))
sec(31, "HARBOUR", "crane-up reveal", "At the jetty the admiral's launch waits; the camera rises to reveal the fleet, Dreadnought towering over the other ships",
    {"SAILORS": "hold the launch against the jetty with boathooks"}, "launch, jetty bollards", "the fleet in the bay", "crane up from 1 m to 15 m, 24 mm", "silver light on the water",
    "awe", "waves, gulls, launch engine", "continuous crane -> cut to deck", cast=("SAILORS",))

sec(32, "DECK", "high-angle wide", "On deck sailors and Royal Marines fall in as a guard of honour; officers in full dress take position",
    {"SAILORS": "fall in, dress the line", "OFFICER": "barks orders"}, "rifles, flags", "turret, funnels", "camera from the bridge wing 8 m up, 24 mm",
    "flat daylight", "ceremony", "drill commands, boots", "cut", cast=("SAILORS", "OFFICER"))
sec(33, "DECK", "tracking", "An officer inspects the line; camera glides past stiff faces",
    {"OFFICER": "inspects", "SAILORS": "eyes front, one blinks rapidly"}, "rifles", "steel superstructure", "dolly along the line at 1.6 m, 35 mm",
    "cold rim light", "discipline", "slow steps on steel", "cut", cast=("OFFICER", "SAILORS"))
sec(34, "DECK", "low-angle insert", "The White Ensign and signal flags crack in the wind against grey cloud",
    {"-": "flags flutter"}, "ensign, halyards", "tripod mast, sky", "camera at deck level looking up, 24 mm, slow tilt", "backlit sky",
    "pride", "flag snap, wind", "cut", cast=())
sec(35, "HARBOUR", "top-down aerial", "The launch with the six guests comes alongside the accommodation ladder",
    {"-": "launch wake, crew fend off"}, "launch, ladder", "hull side", "top-down 20 m, slow descent", "silver water", "arrival",
    "engine idles, splash", "cut", cast=())
sec(36, "DECK", "low-angle medium", "An officer helps the chief 'prince' up the ladder; robes billow in the wind",
    {"OFFICER": "offers a hand", "BUXTON": "climbs with dignity, robe billows"}, "ladder ropes", "hull, sky", "camera on the ladder 1 m below, 28 mm, tilt up",
    "wind, grey light", "comic grandeur", "wind, robe flap, boots on steps", "cut", cast=("OFFICER", "BUXTON"))
sec(37, "DECK", "medium with rack focus", "Admiral May salutes the party; beside him Commander Fisher looks straight at his own cousins and suspects nothing",
    {"MAY": "salutes", "FISHER": "stares at Adrian and Virginia, polite blank smile", "ADRIAN": "keeps a straight face", "VIRGINIA": "eyes down"},
    "epaulettes, sword", "guard of honour", "camera 1.6 m, 50 mm, focus pulls from Fisher to Adrian and Virginia", "soft daylight",
    "dramatic irony", "music: tense comic pizzicato", "cut", cast=("MAY", "FISHER", "ADRIAN", "VIRGINIA"))
sec(38, "DECK", "symmetrical wide", "Cole bows deeply; the line of officers bows back in unison",
    {"COLE": "sweeping bow, hat off", "MAY": "bows", "OFFICER": "bows", "BUXTON": "nods"}, "hats", "turret, funnels", "camera centred 1.5 m, 24 mm, static",
    "even light", "absurd ceremony", "music hit on the bow", "whip pan along the deck", cast=("COLE", "MAY", "OFFICER", "BUXTON"))

sec(39, "DECK", "side-follow", "The officer leads the guests along the deck; camera moves beside them",
    {"OFFICER": "points ahead", "BUXTON": "walks slowly", "RIDLEY": "looks everywhere", "COLE": "hands behind his back"}, "rails, ventilators", "funnels, smoke",
    "camera tracks sideways 1.5 m, 28 mm", "cold daylight", "curiosity", "footsteps on steel, wind", "cut", cast=("OFFICER", "BUXTON", "RIDLEY", "COLE"))
sec(40, "DECK", "extreme low angle", "A twin 12-inch gun turret looms over the tiny guests",
    {"BUXTON": "looks up", "GRANT": "turban almost falls back"}, "turret, two long barrels (trained fore-and-aft, not moving)", "sky",
    "camera at deck level 0.3 m, 18 mm, slow push", "hard rim from the sky", "scale", "metal creak, deep hum", "cut", cast=("BUXTON", "GRANT"))
sec(41, "DECK", "medium", "Guy Ridley leans in with exaggerated awe, hands thrown up",
    {"RIDLEY": "gasps, hands up, leans forward", "OFFICER": "smiles proudly"}, "turret base", "sailors watching", "camera 1.4 m, 35 mm, quick push",
    "same", "comedy", "a bubbling 'ooh' (non-verbal)", "cut", cast=("RIDLEY", "OFFICER"))
sec(42, "WIRELESS", "follow through doorway", "The camera follows the group through a heavy steel door into the ship",
    {"OFFICER": "swings the door open", "VIRGINIA": "ducks inside"}, "watertight door, clips", "dim corridor", "camera passes through the doorway 1.5 m, 24 mm",
    "daylight to dark", "into the belly of the ship", "door clang, echo", "pass-through (door frame wipe)", cast=("OFFICER", "VIRGINIA"))
sec(43, "WIRELESS", "wide interior", "The wireless room: a spark-gap transmitter crackles blue, an operator in headphones",
    {"SAILORS": "the wireless operator taps the key, presses a headphone to his ear"}, "transmitter, headphones, morse key", "bulkheads, rivets", "camera in the corner 2 m, 20 mm, slow pan", "blue spark glow, bare bulbs",
    "wonder", "spark crackle, morse", "continuous", cast=("SAILORS",))
sec(44, "WIRELESS", "extreme close-up", "Blue sparks jump across the spark gap",
    {"-": "sparks"}, "spark gap", "-", "macro, static", "electric blue", "power", "crackle", "cut", cast=())
sec(45, "WIRELESS", "two-shot", "Adrian 'translates' to the princes with grand gestures; the officer listens, nodding",
    {"ADRIAN": "gesticulates, invents words", "OFFICER": "nods along", "BUXTON": "nods gravely"}, "headphones", "transmitter", "camera 1.5 m, 32 mm, slow arc",
    "blue + warm bulb", "comedy", "gibberish murmur (non-verbal), spark ticks", "cut", cast=("ADRIAN", "OFFICER", "BUXTON"))
sec(46, "WIRELESS", "medium wide", "In the torpedo flat an officer points at a torpedo on its cradle; the guests nod in unison",
    {"OFFICER": "points", "GRANT": "nods", "RIDLEY": "nods", "VIRGINIA": "nods"}, "torpedo on cradle (inert)", "tubes, chains", "camera 1.3 m, 24 mm, dolly along the torpedo",
    "low hard light", "absurd", "hum, drip", "cut", cast=("OFFICER", "GRANT", "RIDLEY", "VIRGINIA"))
sec(47, "WIRELESS", "close-up dolly-in", "Cole bites his lip, eyes darting to the others, close to cracking",
    {"COLE": "lip bite, shoulders shake"}, "top hat", "blurred group", "dolly in 1.2 m -> 0.6 m, 50 mm", "warm bulb", "tension",
    "held breath, music rises", "cut", cast=("COLE",))

sec(48, "DECK", "wide", "Back on deck the officer presents a gleaming brass rangefinder with a flourish",
    {"OFFICER": "presents", "BUXTON": "steps forward"}, "brass rangefinder", "sea, funnels", "camera 1.6 m, 24 mm, slow push", "bright patch of sun",
    "build-up", "music pause", "cut", cast=("OFFICER", "BUXTON"))
sec(49, "DECK", "low-angle close-up", "The chief 'prince' raises a hand and solemnly declares: 'Bunga bunga!'",
    {"BUXTON": "says 'Bunga bunga!' with total seriousness"}, "-", "sky", "camera 1.0 m looking up, 40 mm, static", "sun breaks through behind",
    "deadpan", "the line (character voice), music stop", "cut", cast=("BUXTON",))
sec(50, "DECK", "whip pan", "The other 'princes' nod in perfect unison",
    {"VIRGINIA": "nods", "GRANT": "nods", "RIDLEY": "nods twice", "ADRIAN": "'translates' with a bow"}, "-", "officers", "fast whip pan along the line, 28 mm",
    "same", "comedy", "whip whoosh, four nod ticks", "cut", cast=("VIRGINIA", "GRANT", "RIDLEY", "ADRIAN"))
sec(51, "DECK", "close-up", "The officer smiles politely, completely lost",
    {"OFFICER": "polite smile, head tilt, blinks"}, "-", "turret blurred", "static 50 mm", "soft", "credulity", "one cricket-like silence beat", "cut", cast=("OFFICER",))
sec(52, "DECK", "rack-focus chain", "Faces of the hoaxers trembling with suppressed laughter, focus jumping from one to the next",
    {"COLE": "cheeks puffed", "VIRGINIA": "eyes watering", "GRANT": "shoulders shake"}, "-", "deck", "static 60 mm, three focus pulls", "soft",
    "barely holding", "snort, music explodes", "smash cut to the printing press", cast=("COLE", "VIRGINIA", "GRANT"))

sec(53, "PRESS", "wide", "A rotary newspaper press roars into motion, rollers blurring",
    {"PRINTER": "pulls the start lever"}, "press, rollers, belts", "windows, shafts", "camera 2 m, 20 mm, push along the press", "warm industrial lamps, hard shadows",
    "news!", "press thunder, belts slap", "continuous", cast=("PRINTER",))
sec(54, "PRESS", "insert", "Fresh papers slap onto a stack: headline 'THE DREADNOUGHT HOAX' over a drawing of the 'princes'",
    {"-": "papers land"}, "newspapers", "press", "top-down, papers drop toward lens", "warm", "exposure", "paper slaps", "cut", cast=())
sec(55, "PRESS", "tracking", "A newsboy sprints down the street waving the paper; heads turn",
    {"PRINTER": "newsboy shouts (no exact words), passers-by grab papers"}, "papers", "London street", "camera tracks backwards 1.2 m, 24 mm", "grey street + warm shop",
    "scandal", "newsboy shout (non-verbal), crowd laughter", "cut", cast=("PRINTER",))
sec(56, "WARDROOM", "close-up", "An officer reads the paper at breakfast; his teacup stops halfway, jaw drops",
    {"OFFICER": "reads, freezes, jaw drops"}, "newspaper, teacup", "portholes", "static 40 mm, slight push", "morning porthole light", "humiliation",
    "teacup rattle", "cut", cast=("OFFICER",))
sec(57, "PRESS", "dolly-out", "From a framed group portrait of the six in costume (our stylised recreation of the studio photo) the camera pulls back",
    {"-": "flash powder pop"}, "photo frame", "newspaper page", "dolly out 0.3 -> 1.5 m, 50 mm", "flash then warm", "legend",
    "camera flash pop, crowd laughter", "dissolve to sea mist")
sec(58, "HARBOUR", "aerial dolly-out", "The camera pulls away from Dreadnought as she slips into sea mist",
    {"-": "smoke drifts"}, "battleship", "mist, gulls", "aerial pull back 50 m -> 300 m, rising", "fading cold light", "irony",
    "distant siren, waves", "fog wipes", cast=())
sec(59, "HARBOUR", "title card over fog", "Title: 'THE DREADNOUGHT HOAX - 1910'",
    {"-": "fog drifts through the letters"}, "title", "fog", "static", "soft", "button", "final brass hit", "end", cast=())
