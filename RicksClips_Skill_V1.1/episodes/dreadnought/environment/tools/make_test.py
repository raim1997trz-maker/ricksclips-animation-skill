# Builds episodes/env1910_test: one place per 1910 location, 4 camera angles each (one take per angle, 1 s each),
# the hero standing in for scale. Used for the location reference sheets (render stills at each take's middle frame).
import json, os, copy, sys
WORK = sys.argv[1]; EP = os.path.join(WORK, 'episodes', 'env1910_test'); os.makedirs(os.path.join(EP, 'sets'), exist_ok=True)
base = json.load(open(os.path.join(WORK, 'episodes', 'dreadnought', 'film.json')))
# (id, kind, size, light, light_over, hero pos, [ (name, pos, aim, lens) x4 ])
FOG_OUT = [60, 520, '#a8b6c4']
LOC = [
 ('l1', 'street', [20, 26], 'evening', {'fog': [25, 260, '#4a5468'], 'dir': [-3, 9, 4], 'top': '#2a3044', 'hor': '#7a7a8e'}, [0, 1.5],
  [('wide', [1.5, -9, 1.7], [0, 20, 3.5], 24), ('crane', [-2.5, -6, 6.5], [1, 25, 2.5], 22), ('kiosk', [-1.2, 1.0, 1.5], [-5.4, 3.6, 1.2], 30), ('reverse', [0.5, 14, 1.8], [0, -10, 1.8], 24)]),
 ('l2', 'costumier', [10, 7], 'interior', {'fog': [8, 28, '#3a2418'], 'dir': [-4, 7, -3]}, [0.4, 1.5],
  [('wide', [0, -3.5, 1.6], [0, 3, 1.2], 22), ('table', [1.4, 0.6, 1.4], [2.6, 2.5, 1.0], 30), ('robes', [1.5, 1.0, 1.5], [-4.3, 2.0, 1.1], 24), ('reverse', [0.5, 4.8, 1.6], [0, -4, 1.3], 22)]),
 ('l3', 'telegraph', [11, 9], 'interior', {'fog': [8, 30, '#2a2018'], 'dir': [3, 6, -5]}, [-0.5, 1.4],
  [('wide', [0, -3.8, 1.7], [0, 6, 1.2], 22), ('key', [0.2, 1.3, 1.35], [0.9, 2.2, 1.08], 35), ('desks', [-4.5, 1.0, 2.6], [1, 7, 0.8], 22), ('reverse', [0, 7.2, 1.7], [0, -4, 1.3], 22)]),
 ('l4', 'station', [16, 22], 'day', {'fog': [25, 160, '#9aa6b2'], 'dir': [-3, 9, 4]}, [-1.5, 1.6],
  [('wide', [-4.5, -7, 1.8], [2, 18, 2.5], 22), ('roof', [-3, -4, 6.5], [6, 30, 9], 20), ('loco', [1.8, 2.5, 1.0], [5.8, 7, 1.5], 24), ('reverse', [-2, 26, 1.8], [2, -6, 2.5], 22)]),
 ('l5', 'carriage', [3.2, 9], 'interior', {'fog': [6, 40, '#c8c0b0'], 'dir': [6, 3, 5]}, [0, 1.2],
  [('aisle', [0, -3.8, 1.55], [0, 6, 1.3], 22), ('window', [-0.4, 0.4, 1.3], [1.4, 2.5, 1.25], 28), ('seats', [0.9, -1.5, 1.8], [-0.8, 3.5, 0.6], 24), ('reverse', [0, 6.8, 1.55], [0, -4, 1.2], 22)]),
 ('l6', 'harbour', [24, 30], 'day', {'fog': [70, 620, '#b4c0cc'], 'dir': [-8, 6, 2]}, [0.5, 2.0],
  [('wide', [-3, -8, 3.0], [6, 30, 3], 22), ('quay', [1.0, -3, 1.6], [5.6, 4, 0.8], 26), ('cranes', [-6, 4, 1.6], [1, 30, 9], 22), ('reverse', [7, 20, 4.5], [-6, -2, 1.0], 22)]),
 ('l7', 'anchorage', [24, 30], 'golden', {'fog': [120, 1200, '#c8bcc8'], 'dir': [-6, -9, 5]}, [0, 2.0],
  [('wide', [2.5, -9, 2.0], [-8, 72, 14], 22), ('low', [1.2, -2, 0.7], [-8, 72, 18], 28), ('aerial', [25, -40, 20], [-8, 72, 8], 22), ('reverse', [-6, 25, 6], [1, -2, 0.5], 24)]),
 ('l8', 'deck', [22, 30], 'golden', {'fog': [60, 520, '#a8b6c4'], 'dir': [-6, 9, 4]}, [0.5, 2.0],
  [('wide', [2.5, -5, 1.7], [-1, 20, 4], 22), ('guns', [-1.8, -3, 1.4], [-7.9, 12, 3.4], 24), ('mast', [3.2, -1, 1.6], [0, 15, 24], 22), ('reverse', [-1, 16, 3.5], [3, -6, 0.5], 22)]),
 ('l9', 'engine', [7, 14], 'night', {'fog': [6, 26, '#1a1410'], 'dir': [1, 8, -2]}, [0, 1.2],
  [('gangway', [0, -3.8, 1.7], [0, 10, 1.6], 22), ('platform', [0.5, 0.6, 1.5], [-0.8, 3.4, 1.4], 26), ('catwalk', [-2.6, 0, 3.9], [1.5, 9, 1.2], 22), ('reverse', [0, 11.5, 2.4], [0, -4, 1.4], 22)]),
]
wrapper = '''// SET: {kind} - env1910 test (era1910.js)
import {{ buildPlace }} from "../../kit/sets/place_kit.js";
export const layout = {layout};
export function build(THREE, scene, film, ctx) {{ return buildPlace(THREE, scene, film, ctx, layout); }}
'''
F = copy.deepcopy(base); F['places'] = {}; F['takes'] = []; F['acts'] = []; F['sound'] = []; F['words'] = 'voice/words.json'; F['sentences'] = []; F['kicks'] = []; F['fx'] = []; F['moods'] = []; F['transitions'] = []
F['props'] = {}; F['cast'] = {'hero': base['cast']['hero']}; F['title'] = '1910 locations test'
fps, T = 30, 0.0; frames = {}
for lid, kind, size, light, lo, hp, cams in LOC:
    lay = {'kind': kind, 'palette': 'warm', 'size': size, 'door': 'none', 'furniture': [], 'seed': 3, 'era': 1910, 'ambient': []}
    open(os.path.join(EP, 'sets', 'set_' + lid + '.js'), 'w').write(wrapper.format(kind=kind, layout=json.dumps(lay)))
    pl = {'set': 'set_' + lid, 'light': light, 'backdrop': 9.0, 'light_over': {'fill': {'color': '#b8c8dc', 'i': .4, 'dir': [6, 3, 5]}, 'rim': {'color': '#fff2d8', 'i': .9, 'dir': [2, 6, -9]}, **lo}}
    F['places'][lid] = pl
    F['acts'].append({'who': 'hero', 'at': {'s': T}, 'pos': [hp[0], hp[1], 0], 'view': 'front', 'dir': 1, 'pose': 'stand', 'face': 'k:standard', 'look': 'cam', 'visible': True})
    for k, (nm, pos, aim, lens) in enumerate(cams):
        F['takes'].append({'id': lid + '_' + nm, 'place': lid, 'stations': [{'at': {'s': T}, 'pos': pos, 'aim': aim, 'lens': lens, 'subject': 'hero', 'framing': 'W', 'shows': ['hero'], 'hold': 1}]})
        frames[lid + '_' + nm] = int(T * fps) + 15; T += 1.0
F['end'] = int(T * fps)
json.dump(F, open(os.path.join(EP, 'film.json'), 'w'), indent=1)
json.dump(frames, open(os.path.join(EP, 'frames.json'), 'w'), indent=1)
print(F['end'], ','.join(str(v) for v in frames.values()))
