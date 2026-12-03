# Writes the per-shot environment table and the ENVIRONMENT BIBLE for the Dreadnought film from what the pipeline really built:
# film.json (takes, places, light), production/shot_list.json (timing, framing, moves), the set layouts, era1910.js (hash = version)
# and the exported .glb files. Nothing here is typed by hand per shot.
#   python3 make_env_docs.py WORK_DIR OUT_DIR [GLB_DIR]
import json, os, re, sys, hashlib, math

WORK, OUT = sys.argv[1], sys.argv[2]
GLB = sys.argv[3] if len(sys.argv) > 3 else None
EP = os.path.join(WORK, 'episodes', 'dreadnought')
F = json.load(open(os.path.join(EP, 'film.json')))
SL = json.load(open(os.path.join(EP, 'production', 'shot_list.json')))
ERA = os.path.join(WORK, 'templates', 'threejs_film', 'sets', 'era1910.js')
VER = hashlib.sha256(open(ERA, 'rb').read()).hexdigest()[:12]
FPS = F.get('fps', 30)

# reference sheet tile -> location (ENVIRONMENT_REFERENCE_ANALYSIS.md)
REF = {'street': ('L1', 'tile 1: London street, evening'), 'costumier': ('L2', 'tile 2: theatrical costumier / dressing room'),
       'telegraph': ('L3', 'tile 3: telegraph office'), 'station': ('L4', 'tile 4: Paddington train shed'),
       'carriage': ('L5', 'tile 5: GWR saloon carriage'), 'harbour': ('L6', 'tile 6: Weymouth / Portland naval harbour'),
       'anchorage': ('L7', 'tile 7: HMS Dreadnought at anchor (exterior)'), 'deck': ('L8', 'tile 8: the warship deck'),
       'engine': ('L9', 'tile 9: engine room (used as the below-decks passage)'), 'press': ('X1', 'not on the sheet: newspaper press hall (earlier set, kept for the last beat)')}

# what each era1910.js builder puts in the place (read from the builder code; FG/MG/BG as seen from the default camera at y < 0)
ASSETS = {
 'street': ('cobbled road with wet puddles, kerbs, 2 terraces of 3-4 storey brick/stucco facades with lit sash windows, 16 gas lamps, '
            'newspaper kiosk with posters, hansom cab with horse (moving), open-top horse omnibus, 1910 open tourer, clock tower 300 m down the street'),
 'costumier': ('damask-papered room with wainscot, ceiling beams, door, curtained window with a sun spot, theatre prints, wall clock, '
               'robe rails with turned robes, gilt mirror, fitting table with turbans / beards / pearls, dress form, hat stand, trunks, silk bolts, rug, hat boxes, jewel casket'),
 'telegraph': ('cast-iron columns and roof girders, tall windows on the right, public counter with brass Morse key (animated), sounder, tape inker (paper grows), '
               'forms and inkwell, 8 operators\' desks, green pendant lamps, regulator clock (pendulum), pigeon-holes, overhead wires, notice boards, stools'),
 'station': ('stone platform with edge stones, 3 tracks on sleepers, iron columns, arched iron ribs (R 16 m) with glazing, end daylight, '
             'GWR 4-4-0 locomotive + tender + 4 lit coaches, chimney and drain steam, luggage barrow with trunks, hanging two-faced clock, gas lamps, hanging globes, benches, enamel signs'),
 'carriage': ('teak-panelled GWR saloon: velvet armchairs in bays, small tables, brass luggage racks with cases, clerestory with lamps, '
              'windows with moving landscape (near hedges, far hills), flickering sun patches, end door'),
 'harbour': ('stone quay with coping, timber piles, steps, bollards with ropes, crates, barrels, capstan, lamps, 2 steam cranes, brick warehouses, '
             'animated sea, steam pinnace at the steps (smoking), tug, rowing boats, HMS Dreadnought at anchor in the bay, distant battleships, Portland headland, gulls'),
 'anchorage': ('animated sea, steam pinnace broadside (awning struck, smoking funnel) with its wake, HMS Dreadnought at anchor 70 m off (true 160 m length), '
               'distant battleships, Portland headland, gulls'),
 'deck': ('HMS Dreadnought herself, true size: teak forecastle deck between the wing turrets P and Q, 12-inch turrets, fore funnel and tripod mast ahead, '
          'after funnel astern, rails with wires, ventilators, capstan, bollards, rope coils, life rings, hatch, skylight, Channel Fleet ships, headland, gulls'),
 'engine': ('chequer-plate floor, riveted plate walls and frames, grating gangway with handrails, turbine casings with flanges and bolts, pipe runs, risers, '
            'lagged steam main, gauge board (6 gauges, needles moving), hand wheels, engine-order telegraph, catwalk, ladder, caged lamps, steam leaks'),
 'press': ('the earlier press-hall set (place_kit naval pack): flat-bed presses, drive belts, type cases, paper stacks, green work lamps'),
}
MATS = {
 'street': 'wet cobble (relief + gloss), brick and stucco facades (canvas textures), cast iron, horse/cab paint, lamp glass (emissive)',
 'costumier': 'damask wallpaper texture, oak wainscot, gilt (metal gold), silk and velvet cloth, brass, mirror glass',
 'telegraph': 'oak counter, cast iron columns, brass key and sounder (PBR brass), green enamel shades, paper',
 'station': 'stone and brick (relief), cast iron (PBR iron), frosted glazing (alpha texture), Brunswick green paint, brass, copper',
 'carriage': 'teak (wood texture), green velvet (texture), brass racks, cream ceiling, glass',
 'harbour': 'granite coping, timber piles, cast iron cranes, brick warehouses, animated water (PBR, roughness .3), riveted grey hull plate',
 'anchorage': 'animated water, riveted hull plate texture (toon-mapped), teak decks, black boot-topping, red antifouling',
 'deck': 'teak plank deck (texture), riveted grey plate (texture), steel guns, brass capstan, white canvas, hemp rope',
 'engine': 'chequer plate (PBR steel), riveted plate walls, bright steel, copper and brass pipes, lagging cloth, glass gauges',
 'press': 'cast iron, timber, paper',
}
LIGHTS = {
 'street': 'dusk sky gradient (no clouds), 16 gas lamps (glass emissive, nearest ones are point lights flickering), lit windows',
 'costumier': 'warm gas brackets (point lights, flicker), window sun spot, mirror glints',
 'telegraph': 'daylight spot through the right-hand windows, green pendant lamps',
 'station': 'daylight spots under the roof (one shadow-casting), end-of-shed daylight plane, gas lamps, hanging globes, lit coach windows',
 'carriage': 'flickering sun spot moving along the windows, clerestory lamps',
 'harbour': 'sun + sky, quay lamps',
 'anchorage': 'low golden sun from behind the ship (key dir [-6,-9,5]), warm haze fog 120-1200 m',
 'deck': 'sun + sky, fog 60-520 m blue-grey',
 'engine': 'caged bulkhead lamps (point lights), warm spill, steam haze',
 'press': 'green work lamps',
}
ANCHORS = {   # anchor points the camera aims at (plan metres x, y, z), from the builders
 'street': 'street [0,1.5,0]; kiosk [-5.6,3.6,1.2]; door [-6.6,10,0]; tower [16,300,68]',
 'costumier': 'mirror and fitting table at [2.6,2.5]; robes [x0+.7,2.0,1.2]; window [x1-.4,2.2,1.6]',
 'telegraph': 'Morse key [0.8,2.2,1.12]; clock [1.6,y1-.3,2.5]; window [x1-.4,3,2]',
 'station': 'locomotive [5.8,6.8,1.4]; clock [-0.5,12,3.6]; barrow; bench',
 'carriage': 'window [1.2,1.5,1.3]; seat [0.85,1.2,0.6]; door [0,y1-.3,0]',
 'harbour': 'launch [5.6,3.2,0.6]; quay [0,3,0]; ship [70,230,20]; crane',
 'anchorage': 'dreadnought [-8,72,20]; boat [0,1.6,0.5]',
 'deck': 'turret (port wing, P) [-7.9,1.0,1.6]; funnels [0,23,14]; tripod [0,15,30]; bridge [0,34,6]',
 'engine': 'wheel [-0.8,2.6,1.25]; gauges; gangway [0,6,0.4]; door',
 'press': 'press [0,0.3,1.3]',
}

def layout_of(pid):
    s = open(os.path.join(EP, 'sets', F['places'][pid]['set'] + '.js')).read()
    m = re.search(r'export const layout = (\{.*?\n\});', s, re.S)
    return json.loads(m.group(1)) if m else {}

LAY = {pid: layout_of(pid) for pid in F['places']}
KIND = {pid: LAY[pid].get('kind', '?') for pid in F['places']}

def t_of(at):
    return at['s'] if isinstance(at, dict) else at / FPS

def station_at(t):
    best = None
    for tk in F['takes']:
        for s in tk['stations']:
            ts = t_of(s['at'])
            if ts <= t + 1e-6 and (best is None or ts >= best[0]):
                best = (ts, tk, s)
    return best

def actors_at(t, pid):
    last = {}
    for a in sorted(F['acts'], key=lambda a: t_of(a['at'])):     # acts are deltas: merge them in time order
        if t_of(a['at']) <= t + 1e-6:
            last.setdefault(a['who'], {}).update(a)
    out = []
    for w, a in last.items():
        if a.get('visible', True) and 'pos' in a and not w.startswith('x_') and a.get('place', pid) == pid:
            out.append('%s (%.1f, %.1f) %s' % (w, a['pos'][0], a['pos'][1], a.get('pose', '')))
    return out

def fmt(v):
    return '[' + ', '.join('%.2f' % x for x in v) + ']'

seen, rows = {}, []
for sh in SL:
    a, b = [float(x) for x in sh['time'].split('-')]
    pid = sh['location'].split()[0]
    kind = KIND.get(pid, '?')
    lid, ref = REF.get(kind, ('?', '?'))
    st = station_at((a + b) / 2)
    cam = '-'
    if st:
        _, tk, s = st
        cam = 'pos %s -> aim %s, %d mm (%s)' % (fmt(s['pos']), fmt(s['aim']), s.get('lens', 24), tk['id'])
    acts = actors_at((a + b) / 2, pid)
    crowd = len([x for x in F['acts'] if x['who'].startswith('x_') and x.get('place', pid) == pid]) if False else None
    prev = seen.get(kind)
    if prev is None:
        cont = 'first visit to %s; geometry from era1910.js@%s' % (lid, VER)
    elif prev == pid:
        cont = 'same take/place as the shot before (%s)' % pid
    else:
        cont = 'revisit of %s (%s -> %s): identical builder, identical geometry and ship; only light/time and cast change' % (lid, prev, pid)
    seen[kind] = pid
    rows.append(dict(n=sh['n'], time=sh['time'], LOCATION_ID='%s %s (%s, %s light)' % (lid, kind, pid, F['places'][pid]['light']),
                     REFERENCE_MATCH=ref, ENVIRONMENT_ASSETS=ASSETS.get(kind, '-'), CHARACTER_PLACEMENT='; '.join(acts) or '-',
                     CAMERA_POSITION=cam + '; ' + sh['angle'], CAMERA_MOVEMENT=sh['movement'] + ('; ' + sh['transition'] if sh.get('transition') else ''),
                     LIGHTING=sh['lighting'], ANIMATION=sh['animation'], CONTINUITY=cont))

os.makedirs(OUT, exist_ok=True)
json.dump(rows, open(os.path.join(OUT, 'shot_environment_table.json'), 'w'), indent=1)
with open(os.path.join(OUT, 'SHOT_ENVIRONMENT_TABLE.md'), 'w') as f:
    f.write('# Per-shot environment table - The Dreadnought Hoax, 1910\n\n')
    f.write('Generated by env1910/make_env_docs.py from film.json + production/shot_list.json (%d shots, %.2f s, %d frames at %d fps). '
            'Coordinates are plan metres (x right, y away from the default camera, z up). Sets: era1910.js version %s.\n\n' % (len(rows), F['end'] / FPS, F['end'], FPS, VER))
    for r in rows:
        f.write('## Shot %d  (%s s)\n\n' % (r['n'], r['time']))
        for k in ('LOCATION_ID', 'REFERENCE_MATCH', 'ENVIRONMENT_ASSETS', 'CHARACTER_PLACEMENT', 'CAMERA_POSITION', 'CAMERA_MOVEMENT', 'LIGHTING', 'ANIMATION', 'CONTINUITY'):
            f.write('- **%s:** %s\n' % (k, r[k]))
        f.write('\n')

# ---------------- ENVIRONMENT BIBLE
glbs = {}
if GLB and os.path.isdir(GLB):
    for fn in sorted(os.listdir(GLB)):
        if fn.endswith('.glb'):
            glbs[fn] = os.path.getsize(os.path.join(GLB, fn))
uses = {}
for r in rows:
    uses.setdefault(r['LOCATION_ID'].split()[1], []).append(r['n'])
with open(os.path.join(OUT, 'ENVIRONMENT_BIBLE.md'), 'w') as f:
    f.write('# ENVIRONMENT BIBLE - The Dreadnought Hoax, 1910\n\n')
    f.write('Engine: three.js film kit (templates/threejs_film), stylised cinematic 3D: PBR materials, shadow maps, fog/atmosphere, bloom, depth of field. '
            'No Blender in this environment; every location is exported as .glb (opens in Blender). No ray-traced GI / SSAO: ambient light comes from a hemisphere + image-based environment.\n\n')
    f.write('Source of truth: `templates/threejs_film/sets/era1910.js` version **%s** (sha256 prefix). Every shot of every location calls the same builder, '
            'so geometry, materials and positions cannot drift between shots.\n\n' % VER)
    f.write('Coordinates: plan metres, x right, y away from the default camera, z up; three.js = (x, z, -y). Scale: 1 unit = 1 m; the cast are 1.6-1.75 m tall.\n\n')
    f.write('## HMS Dreadnought - master model (one function, `dreadnought()`)\n\n'
            '- Hull 160 m x 25 m (real ship: 160.6 m x 25 m), forecastle deck 10.3 m above the waterline, quarterdeck 7.7 m; red antifouling, black boot-topping, grey riveted plate.\n'
            '- Layout fore to aft: A turret (58 m), bridge and conning tower (37-44 m), fore funnel (26 m), tripod foremast directly abaft it (18 m, top 42 m), '
            'wing turrets P/Q (4 m, 7.9 m off the centreline), after funnel (-8 m), mainmast (-17 m), after superstructure with boats, X (-34 m) and Y (-58 m) turrets.\n'
            '- 12-inch twin turrets: barbette r 4.6 m, house 9.5 x 8.6 x 3 m, guns 14 m.\n'
            '- Used in: harbour (at anchor in the bay, 70/230 m, yaw -0.35), anchorage (-8/72 m, yaw -2.3, true size), deck (the camera stands on her, yaw 90 deg). '
            'Same function, same parameters, so she never changes shape.\n'
            '- Corrections to the reference sheet (tile 7 drew three masts and casemate guns): the model follows the 1906 layout above. Mainmast form is not verified from a primary source.\n\n')
    f.write('## Locations\n\n')
    order = ['street', 'costumier', 'telegraph', 'station', 'carriage', 'harbour', 'anchorage', 'deck', 'engine', 'press']
    for kind in order:
        pids = [p for p in F['places'] if KIND[p] == kind]
        if not pids and kind != 'press':
            pids = []
        lid, ref = REF[kind]
        L0 = LAY[pids[0]] if pids else {}
        f.write('### %s %s\n\n' % (lid, kind))
        f.write('- Reference: %s\n' % ref)
        f.write('- Places in the film: %s (light: %s); shots %s\n' % (', '.join(pids) or 'none (built and exported, not used in the cut)',
                ', '.join(F['places'][p]['light'] for p in pids) or '-', ', '.join(str(n) for n in uses.get(kind, [])) or '-'))
        f.write('- Size of the play area: %s m; era %s\n' % (L0.get('size', '-'), L0.get('era', 1910)))
        f.write('- Geometry / assets: %s\n' % ASSETS[kind])
        f.write('- Materials: %s\n' % MATS[kind])
        f.write('- Lights: %s\n' % LIGHTS[kind])
        f.write('- Camera anchors: %s\n' % ANCHORS[kind])
        dress = [x.get('kind') for x in L0.get('furniture', [])]
        f.write('- Dressing added by the Environment Director: %s\n' % (', '.join(dress) or '-'))
        if pids:
            lo = F['places'][pids[0]].get('light_over', {})
            f.write('- Light design: key dir %s, fill %s, rim %s, fog %s\n' % (lo.get('dir'), lo.get('fill'), lo.get('rim'), lo.get('fog')))
        g = [fn for fn in glbs if fn.startswith(lid + '_')]
        if g:
            f.write('- Export: %s\n' % ', '.join('%s (%.1f MB)' % (x, glbs[x] / 1e6) for x in g))
        f.write('\n')
    f.write('## Versions\n\n- era1910.js %s\n- film.json end frame %d (%.2f s)\n' % (VER, F['end'], F['end'] / FPS))
print('wrote', len(rows), 'shots; era1910', VER, '; glb', len(glbs))
