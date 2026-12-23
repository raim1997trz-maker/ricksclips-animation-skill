"""Editorial pass over the downloaded photographs: every picture was looked at; wrong or weak ones are rejected, labels corrected."""
import json, pathlib, re
D = pathlib.Path(__file__).parent
A = json.loads((D / "assets.json").read_text())
REJECT = """Corvette_1953_serial_number Zora_Arkus_Duntov_Letter 2000_Corvette_02032008049 C5_with_ersatz 2014_Washington_Auto_Show 1_25_Corvair
Car_rally_at_Laugharne 1967_Mazda_Cosmo_25149343339 1970_Chevrolet_Camaro_RS_of_Mark_King Lada_21018 Wankel_AG_aircraft 009_Chevy_Impala_SS
2022_Downtown_West_Allis 350cu_small_block 1970_Camaro_SS_18749321291 73_Chevrolet_Corvette_Les_chauds 2023_Cleveland Amsterdam_Motor Mazda_Cosmo_Sport_mid_year_1967.jpg NSU_KKM_150 Chevrolet_Corvette_SS_XP_64_1957.jpg""".split()
LABEL = [  # regex on the file name, label, extra tags, tags to drop
 (r"^1973_Aerovette|mid_engine_Corvette_concept|^GM_Heritage_Center_053|^Chevrolet_Corvette_Aerovette", "Four-Rotor Corvette (Aerovette), 1973", "xp882 nyc paris aerovette_side", ""),
 (r"^Aerovette", "Aerovette: folding gullwing doors", "aerovette_doors aerovette_interior", ""),
 (r"XP_895|GM_Heritage_Center_052", "XP-895, built on an XP-882 chassis", "xp895 xp882 aluminum", "aerovette"),
 (r"GM_Heritage_Center_073", "GM Heritage Center, Michigan", "museum gm_hq", "aerovette"),
 (r"National_Corvette_Museum_4942", "XP-897 GT Two-Rotor, National Corvette Museum", "xp897 museum vauxhall", "aerovette"),
 (r"Astro_II", "Astro II (XP-880), 1968", "xp819", ""),
 (r"Corvette_SS", "Corvette SS, 1957", "sebring", ""),
 (r"1948_Allard", "Allard K1, 1948", "", ""), (r"1951_Allard", "Allard J2, 1951", "", ""),
 (r"Ardun", "Ford V8 with Duntov's Ardun cylinder heads", "", ""),
 (r"GM_Heritage_Center_133", "Zora Arkus-Duntov display, GM Heritage Center", "museum", ""),
 (r"^1965_Mako", "Mako Shark II show car, 1965", "", ""), (r"Mako_Shark_I_and", "Mako Shark I and II, designed under Bill Mitchell", "gm_tech", ""),
 (r"Manta_Ray|^Dsc009", "Manta Ray show car, 1969", "", ""),
 (r"GM_rotary_engine", "GM rotary engine, Ypsilanti Automotive Heritage Museum", "wankel gm_rotary", ""),
 (r"^John_DeLorean", "John Z. DeLorean", "", ""),
 (r"1953|Cabriolet_C1", "Chevrolet Corvette, 1953", "motorama", ""),
 (r"^(1963|63)_Chevrolet_Corvette", "Corvette Sting Ray, 1963", "", ""),
 (r"^(70|1970)_Chevrolet_Corvette", "Production Corvette, 1970", "", ""), (r"^1973_C(?!hevy)|Stingray_C3_1973", "Production Corvette, 1973", "dealership factory", ""),
 (r"^77_Chevrolet_Corvette", "Production Corvette, 1977", "dealership factory", ""),
 (r"^Chevrolet_Corvette_(C3_80|328)", "Production Corvette, third generation", "factory", ""), (r"QUAM", "Rhode Island beach parking lot, 1970s (EPA Documerica)", "gas_crisis dealership", ""),
 (r"^(84|1984)_Chevrolet_Corvette", "Corvette, fourth generation", "", "factory"),
 (r"^00_Chevrolet", "Corvette, fifth generation", "corvette_c6", ""),
 (r"^2021_Cunningham", "Mid-mounted V8, eighth-generation Corvette", "corvette_c8_engine", ""),
 (r"Adelaide", "Mid-engine Corvette, eighth generation", "corvette_c8", "corvette_c8_engine"),
 (r"C8|202[0-5]_C", "Mid-engine Corvette, eighth generation", "", ""),
 (r"^2021_Cunningham", "Mid-mounted V8, eighth-generation Corvette", "corvette_c8_engine", ""),
 (r"Lamborghini_De_Tomaso", "Lamborghini Miura (left) and De Tomaso Pantera", "pantera miura", ""), (r"Arts_Lamb", "Lamborghini Miura body and chassis", "", ""),
 (r"^1969_Pontiac_Grand_Prix_SJ", "Pontiac 428 V8, 1969", "engine_v8", ""), (r"Toronado|TORNADO", "Oldsmobile Toronado", "transmission", ""),
 (r"_Corvair|Corvairs", "Chevrolet Corvair", "", ""), (r"1971_Chevrolet_Vega|^71_Chev", "Chevrolet Vega, 1971", "gas_crisis", "dealership"), (r"1971_1973_Vegas", "Chevrolet Vegas, 1973 and 1971", "gas_crisis", ""), (r"1973.*Vega", "Chevrolet Vega GT, 1973", "gas_crisis", "dealership"),
 (r"Suzuki", "Rotary engine, Suzuki RE5 motorcycle, 1974", "", ""), (r"CURTISS", "Curtiss-Wright rotary engine, company illustration", "", ""), (r"Chater", "Rotary engine housing with chatter marks, Mazda Museum", "", ""), (r"NSU_1", "NSU single-rotor engine, Mazda Museum", "", ""),
 (r"Technical_Center", "GM Technical Center, Warren, Michigan", "gm_hq factory", ""),
 (r"1963_C_2|1963_327", "Chevrolet 327 V8, 1963", "aerovette_engine", ""), (r"^1957_Chev", "Chevrolet V8 engine bay", "", ""), (r"Classic_Days", "Chevrolet small-block V8, 1958 Corvette", "aerovette_engine", ""),
 (r"Mondial_de_l", "Mercedes-Benz C111-II, Paris, 2010", "", "paris"), (r"Porsche|Clemson", "Porsche 914", "", ""),
]
QUALITY = {r"^1973_Aerovette|mid_engine": 3, r"Aerovette": 2, r"^1972_Chev|Reynolds": 2, r"QUAM": -2, r"^00_|_328": -2, r"MAC_": -2, r"Marker": -1}
FOCUS = {r"^Chevrolet_Corvette_328": [.75, .7], r"Clemson": [.5, .3]}
AUTHOR = {"MISQUAMICUT": "Hope Alexander, EPA Documerica", "General_Motors_Technical_Center_Warren_Michigan_1945_1946_56_Dome": "Balthazar Korab", "1963_Chevrolet_Corvette_Split_Window_Coupe_01": "Oleg Yunakov",
          "Lublin_Porsche": "Paweł 'pbm' Szubert", "CURTISS": "NASA (National Archives)"}
for n, a in A.items():
    a["rejected"] = any(n.startswith(r) for r in REJECT)
    hit = next((x for x in LABEL if re.search(x[0], n)), None)
    if hit:
        a["label"] = hit[1]; drop = hit[3].split()
        a["tags"] = [t for t in dict.fromkeys(a["tags"] + hit[2].split()) if t not in drop]
    a["author"] = next((v for k, v in AUTHOR.items() if n.startswith(k)), a["author"])
    a["author"] = {"בר": "Bar (Hebrew-language Commons user)", "user Vegavairbob/Robert Spinello": "Vegavairbob/Robert Spinello"}.get(a["author"], a["author"])
    a["quality"] = next((v for k, v in QUALITY.items() if re.search(k, n)), 0)
    f = next((v for k, v in FOCUS.items() if re.search(k, n)), None)
    if f: a["focus"] = f
(D / "assets.json").write_text(json.dumps(A, indent=1, ensure_ascii=False))
