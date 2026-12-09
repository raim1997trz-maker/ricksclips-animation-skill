import json, subprocess, os, sys
UA = 'blender-asset-fetch/1.0'
def get(url, out):
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    if os.path.exists(out) and os.path.getsize(out) > 0: return
    subprocess.run(['curl', '-s', '-L', '-m', '300', '-A', UA, '-o', out, url], check=True)
def files(aid): return json.loads(subprocess.check_output(['curl', '-s', '-m', '60', '-A', UA, f'https://api.polyhaven.com/files/{aid}']))
MODELS = ['dead_tree_trunk', 'dead_tree_trunk_02', 'old_tyre', 'Barrel_01', 'barrel_03', 'wooden_crate_01', 'concrete_road_barrier', 'covered_car', 'metal_trash_can', 'trashbag',
          'street_lamp_01', 'modular_chainlink_fence', 'WetFloorSign_01', 'rock_moss_set_01', 'shrub_02', 'grass_medium_01', 'plastic_broom', 'large_iron_gate', 'security_camera_01',
          'utility_box_01', 'tree_stump_01', 'nettle_plant', 'fern_02', 'Television_01', 'garden_gnome', 'cardboard_box_01', 'can_rusted', 'pine_tree_01']
TEX = ['road_damaged', 'concrete_moss', 'brick_moss_001', 'rusty_metal_02', 'old_planks_02', 'forest_leaves_02', 'overgrown_concrete_pavers', 'rusty_corrugated_iron', 'chipped_concrete', 'leafy_grass', 'moss_wood', 'painted_brick']
HDR = ['kloofendal_overcast_puresky', 'kloppenheim_02_puresky', 'qwantani_dusk_2_puresky', 'qwantani_sunrise_puresky']
what = sys.argv[1]
if what == 'm':
    for m in MODELS:
        try:
            f = files(m)['gltf']['1k']['gltf']; get(f['url'], f'models/{m}/{m}.gltf')
            for p, inc in f.get('include', {}).items(): get(inc['url'], f'models/{m}/{p}')
            print('ok', m, flush=True)
        except Exception as e: print('FAIL', m, e, flush=True)
if what == 't':
    for t in TEX:
        f = files(t)
        for k in ['Diffuse', 'nor_gl', 'arm']:
            if k in f and '1k' in f[k] and 'jpg' in f[k]['1k']: get(f[k]['1k']['jpg']['url'], f'tex/{t}/{t}_{k}.jpg')
        print('ok', t, [k for k in f][:8], flush=True)
if what == 'h':
    for h in HDR:
        f = files(h); get(f['hdri']['2k']['hdr']['url'], f'hdri/{h}.hdr'); print('ok', h, flush=True)
