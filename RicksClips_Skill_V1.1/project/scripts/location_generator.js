// LOCATION GENERATOR (node). Reads the scene list of a script and writes the Location Bible: one fully specified,
// unique location per place the story visits. Everything is decided from the scene's own words, with art direction
// rules instead of dice:
//   biome / architecture  <- place words (forest, cave, lab, street, beach, desert, mountain, swamp, room ...)
//   time of day           <- time words (dawn, morning, noon, sunset, evening, night); else the next unused time
//   season                <- season words (autumn leaves, winter snow, spring flowers, summer); else the biome's default
//   weather               <- weather words (rain, storm, snow, fog, mist); else clear
//   palette + light       <- time x season x biome, then pushed away from every earlier location (hue distance)
//   composition           <- a hand-made template per biome (2-3 per biome, never the same one twice in a film):
//                            fg = frame edges near the lens, mid = the acting ground and its story objects,
//                            bg = depth (river, mountains, buildings, screens) so no frame is empty
//   story objects         <- nouns the scene names (map, sample, flashlight ...) put on a surface beside the mark
//   marks                 <- where the character enters, stops (the mark), sits, reaches, leaves: the character
//                            controller only ever walks between these, so nobody teleports or walks through a tree
// Seeds come from the location id, so the same script always gives the same world (continuity between renders).
//
//   import { generateBible } from './location_generator.js';  const bible = generateBible(scenes, config)
//   node location_generator.js scenes.json > location_bible.json

import fs from 'fs';

const BIOME_WORDS = [
  ['cave', ['cave', 'cavern', 'grotto', 'underground', 'mine', 'tunnel']],
  ['lab', ['lab', 'laboratory', 'research', 'scientist', 'microscope', 'experiment']],
  ['city', ['street', 'city', 'town', 'avenue', 'downtown', 'traffic', 'sidewalk', 'shop', 'shops']],
  ['beach', ['beach', 'ocean', 'sea', 'shore', 'coast', 'waves']],
  ['desert', ['desert', 'dune', 'dunes', 'sand']],
  ['mountain', ['mountain', 'mountains', 'peak', 'summit', 'cliff']],
  ['swamp', ['swamp', 'marsh', 'bog']],
  ['room', ['room', 'house', 'home', 'apartment', 'kitchen', 'office', 'bedroom']],
  ['forest', ['forest', 'woods', 'wood', 'trees', 'jungle', 'grove']],
];
const TIME_WORDS = [['dawn', ['dawn', 'sunrise', 'early']], ['morning', ['morning']], ['noon', ['noon', 'midday', 'afternoon', 'sunny']],
  ['sunset', ['sunset', 'golden', 'dusk']], ['evening', ['evening']], ['night', ['night', 'midnight', 'dark', 'neon', 'moon']]];
const SEASON_WORDS = [['autumn', ['autumn', 'fall', 'leaves', 'orange']], ['winter', ['winter', 'snow', 'frozen', 'ice']], ['spring', ['spring', 'blossom', 'flowers']], ['summer', ['summer', 'hot']]];
const WEATHER_WORDS = [['rain', ['rain', 'raining', 'rainy', 'storm', 'wet']], ['snow', ['snow', 'snowing', 'blizzard']], ['fog', ['fog', 'foggy', 'mist', 'misty']]];
const STORY_PROPS = [['map', ['map']], ['sample_jar', ['sample', 'jar', 'crystal shard', 'specimen']], ['flashlight', ['flashlight', 'torch light']],
  ['notebook', ['notebook', 'notes', 'diary']], ['phone', ['phone']], ['coffee_cup', ['coffee', 'cup']], ['backpack', ['backpack', 'bag']]];
// the held drawing a hand shows for a taken story object (templates/threejs_film/poses.mjs PROPS)
export const HELD = { map: 'letter', sample_jar: 'flask', flashlight: 'phone', notebook: 'notebook', phone: 'phone', coffee_cup: 'cup', backpack: 'box' };

// light per time of day: the renderer's light record (sky top / horizon, sun, ambient, direction, tint over the cast)
const TIME_LIGHT = {
  dawn: { top: '#5f7fb8', hor: '#ffc9a0', sun: '#ffd2a6', si: 1.9, amb: '#a8b4d6', ai: 1.15, dir: [-9, 4, 3], tint: '#fff0e2' },
  morning: { top: '#6fa8dc', hor: '#fbe3c4', sun: '#fff0d6', si: 2.3, amb: '#b8cbe6', ai: 1.3, dir: [-6, 8, 5], tint: '#fff6ea' },
  noon: { top: '#3f7fc8', hor: '#c4dcf0', sun: '#ffffff', si: 2.7, amb: '#bcd0e6', ai: 1.35, dir: [-2, 10, 3], tint: '#ffffff' },
  sunset: { top: '#6a5a8a', hor: '#ffb070', sun: '#ffa45a', si: 2.4, amb: '#9a86b0', ai: 1.1, dir: [-9, 3, 2], tint: '#ffe2c4' },
  evening: { top: '#1f1a32', hor: '#5a3a4a', sun: '#ffb37a', si: 1.3, amb: '#4a4060', ai: .9, dir: [-6, 5, 2], tint: '#ffe0cc' },
  night: { top: '#070b1c', hor: '#1d2a4a', sun: '#8fa6ff', si: .9, amb: '#2f3a64', ai: .85, dir: [-4, 9, -3], tint: '#cfd8ff' },
};
// interiors light themselves: the time only colours what comes through windows
const INTERIOR_LIGHT = {
  cave: { top: '#0a0810', hor: '#2a2030', sun: '#ffb070', si: 1.2, amb: '#8a6a70', ai: 1.35, dir: [-3, 8, 4], tint: '#ffe6cc' },
  lab: { top: '#9fb4c8', hor: '#b8c8d6', sun: '#f4fbff', si: 1.0, amb: '#8ea4ba', ai: .75, dir: [-2, 9, 5], tint: '#f4f8ff' },
  room: { top: '#2a2420', hor: '#5a4a3c', sun: '#ffd9a0', si: 1.6, amb: '#6a5a4c', ai: 1.1, dir: [-3, 8, 4], tint: '#fff0e0' },
};

const hit = (txt, words) => words.some(w => new RegExp('\\b' + w + '\\b', 'i').test(txt));
const pick = (table, txt) => (table.find(([, ws]) => hit(txt, ws)) || [null])[0];
function rng(seed) { let s = Math.abs(Math.floor(seed)) % 233280 || 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// ---- colour helpers (palette uniqueness)
const hex2hsl = h => { const r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); const hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [hh * 60, s, l]; };
const hsl2hex = (h, s, l) => { h = ((h % 360) + 360) % 360; const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// ---- composition templates. Coordinates: x right, y away from the lens, metres. Acting corridor = |x| < 2.6, -1.5 < y < 2.6
// (kept free of anything taller than the knee). marks: enter / mark / sit / exit and a surface for story objects.
const T = {
  forest: [
    { name: 'river_path', marks: { enter: [-3.4, 1.6], mark: [.2, .9], sit: [1.55, 1.25], exit: [3.4, 1.2], surface: { kind: 'stump', at: [1.15, 1.0], z: .47 } },
      items: [
        ['bg', 'river', 0, 7.5, { w: 34, width: 2.4 }], ['bg', 'tree_pine', -7, 11, { s: 1.7 }], ['bg', 'tree_pine', 6.5, 12, { s: 1.9 }], ['bg', 'tree_oak', 0.5, 12.5, { s: 1.6 }],
        ['bg', 'tree_birch', -3.5, 10, {}], ['bg', 'tree_birch', 3.2, 10.5, { s: 1.1 }],
        ['mid', 'tree_oak', -4.2, 3.6, { s: 1.15 }], ['mid', 'tree_oak', 4.4, 4.2, { s: 1.25 }], ['mid', 'rock', -2.2, 4.4, { s: 1.4 }], ['mid', 'bush', 2.6, 3.2, {}],
        ['mid', 'log', -1.6, 3.4, { len: 2.4, rot: .4 }], ['mid', 'mushroom', -1.0, 3.0, {}], ['mid', 'fern', 3.0, 1.9, {}], ['mid', 'flowers', -1.2, 2.4, { w: 2, d: .8 }],
        ['mid', 'stump', 1.15, 1.0, {}], ['mid', 'mushroom', 2.2, 2.6, {}], ['mid', 'rock', 3.4, 2.4, { s: .6 }], ['bg', 'bush', -5.5, 6.0, { s: 1.4 }], ['bg', 'flowers', 3.5, 5.2, { w: 3, d: 1 }],
        ['fg', 'tree_pine', -5.6, -.4, { s: 1.3 }], ['fg', 'bush', 4.6, -.6, { s: 1.4 }], ['fg', 'rock', -3.6, -1.2, { s: .7 }], ['fg', 'fern', 3.4, -1.0, {}],
        ['ground', 'ground', 0, 10, { mat: 'forest.floor', w: 70, d: 60 }], ['ground', 'grass_field', 0, 3, { w: 24, d: 16, n: 4200, keep: [0, .8, 2.6, 1.7] }], ['ground', 'grass_field', 0, 12, { w: 40, d: 14, n: 2600, seed: 9 }], ['ground', 'leaves', 0, 1.5, { n: 60, w: 12, d: 6 }],
      ] },
    { name: 'clearing', marks: { enter: [-3.2, 2.2], mark: [0, 1.0], sit: [-1.6, 1.4], exit: [3.4, 1.6], surface: { kind: 'rock', at: [1.2, 1.1], z: .45 } },
      items: [['bg', 'mountain', -6, 40, { h: 18, r: 14 }], ['bg', 'tree_pine', -4, 12, { s: 1.8 }], ['bg', 'tree_pine', 4, 11, { s: 2 }], ['mid', 'tree_birch', -3.5, 3.5, {}], ['mid', 'log', -1.6, 1.6, {}], ['mid', 'rock', 1.2, 1.1, { s: .9 }],
        ['fg', 'bush', -4.5, -.5, { s: 1.3 }], ['ground', 'ground', 0, 10, { mat: 'nature.grass', w: 70, d: 60 }], ['ground', 'grass_field', 0, 3, { w: 24, d: 16, n: 4000, keep: [0, 1, 2.6, 1.7] }]] },
  ],
  cave: [
    { name: 'crystal_hall', marks: { enter: [-3.0, 2.2], mark: [-.2, 1.0], sit: [-1.5, 1.4], exit: [3.0, 2.6], surface: { kind: 'boulder', at: [1.35, 1.25], z: .62, o: { s: 1.0 } } },
      items: [
        ['bg', 'cave_shell', 0, 3, { r: 9.5, tint: '#d8b896' }], ['bg', 'torch', -6.2, 5.2, {}], ['bg', 'torch', 6.0, 4.6, {}], ['bg', 'crystal', 4.6, 7.0, { glow: '#9fd0ff' }], ['bg', 'crystal', -2.4, 7.6, { glow: '#c49fff' }], ['mid', 'moss', -3.2, 1.8, { r: .8 }], ['mid', 'moss', 2.8, 3.8, { r: 1.0 }], ['mid', 'stalagmite', 2.6, 4.8, { h: 1.3 }], ['mid', 'stalagmite', -4.2, 2.0, { h: .6, r: .2 }], ['bg', 'crystal', -5.2, 4.2, { glow: '#ffb47f' }], ['bg', 'crystal', -2.8, 6.2, { glow: '#7fe0ff' }], ['bg', 'crystal', 3.2, 5.8, { glow: '#b48aff' }], ['bg', 'crystal', .6, 7.4, { glow: '#7fffd0' }],
        ['bg', 'stalagmite', -4.6, 5.2, { h: 2.2, r: .45 }], ['bg', 'stalagmite', 4.8, 4.6, { h: 1.8, r: .4 }], ['bg', 'boulder', 5.6, 7.0, { s: 2.6 }], ['bg', 'boulder', -6.0, 6.6, { s: 2.2 }],
        ['mid', 'torch', -3.8, 3.4, { z: 1.8, power: 5 }], ['mid', 'torch', 3.9, 3.2, { z: 1.7, power: 5 }], ['bg', 'torch', -1.0, 7.6, { z: 2.0, power: 4 }], ['bg', 'torch', 4.4, 7.0, { z: 1.9, power: 4 }], ['mid', 'puddle', 1.8, 2.8, { r: .9 }], ['mid', 'stalagmite', -2.6, 3.0, { h: .8 }], ['mid', 'chest', -2.0, 2.4, {}],
        ['mid', 'boulder', 1.35, 1.25, { s: 1.0 }], ['mid', 'lantern', -1.2, 2.9, {}],
        ['top', 'stalactite', -1.5, 3.5, { h: 1.3, top: 5.2 }], ['top', 'stalactite', 1.0, 4.2, { h: 1.7, top: 5.4 }], ['top', 'stalactite', 2.6, 2.6, { h: .9, top: 4.8 }], ['top', 'stalactite', -3.2, 4.8, { h: 1.6, top: 5.2 }],
        ['fg', 'stalagmite', -3.6, -.8, { h: 1.6, r: .4 }], ['fg', 'boulder', 3.8, -1.0, { s: 1.3 }], ['fg', 'stalactite', -2.4, -.6, { h: 1.2, top: 4.2 }],
      ] },
  ],
  lab: [
    { name: 'bright_research', marks: { enter: [-3.2, 1.8], mark: [.1, 1.0], sit: [1.55, 1.45], exit: [3.2, 1.8], surface: { kind: 'lab_bench', at: [1.4, 2.1], z: .95, o: { w: 2.2 } } },
      items: [
        ['bg', 'room_shell', 0, 0, { w: 13, d: 9, h: 3.8, floor: 'lab.floor', wall: 'lab.panel', wallTint: '#c8d6e2', floorTint: '#b8c4cc', ceilingMat: 'lab.panel' }],
        ['bg', 'monitor_wall', -.4, 6.75, { n: 4 }], ['bg', 'server_rack', -5.4, 6.3, {}], ['bg', 'server_rack', -4.6, 6.3, {}], ['bg', 'sample_fridge', 5.2, 6.4, {}], ['bg', 'fume_hood', 3.6, 6.5, {}],
        ['bg', 'whiteboard', -2.6, 6.85, { text: 'SAMPLE 07|growth +38%' }],
        ['mid', 'glass_wall', -4.4, 3.6, { w: 3.6 }], ['mid', 'robot_arm', -4.6, 4.8, {}], ['mid', 'lab_bench', 1.4, 2.1, { w: 2.2 }], ['mid', 'microscope', 1.0, 2.0, { z: .95 }], ['mid', 'centrifuge', 2.1, 2.1, { z: .95 }],
        ['mid', 'stool', 1.55, 1.45, {}], ['mid', 'lab_bench', -2.6, 2.4, { w: 1.8 }],
        ['top', 'ceiling_panel', -2, 2, {}], ['top', 'ceiling_panel', 2, 2, {}], ['top', 'ceiling_panel', 0, 5, {}],
        ['bg', 'wall_pipes', 0, 6.85, { w: 12.6 }], ['bg', 'reagent_shelf', 5.2, 6.8, {}], ['bg', 'poster', 1.6, 6.88, { text: 'BIOHAZARD|LEVEL 2', fg: '#c23b2f' }],
        ['bg', 'poster', -6.38, 3.0, { text: 'LAB 7', fg: '#1aa3a3', w: .8, h: .8, z: 1.6 }], ['bg', 'reagent_shelf', -6.3, 4.6, {}], ['bg', 'crate_stack', 5.6, 4.4, { n: 4 }],
        ['mid', 'floor_stripes', 0, -.6, { w: 12.6, n: 3, gap: 2.8 }], ['mid', 'plant_pot', -5.8, 1.6, {}], ['mid', 'plant_pot', 5.8, 2.2, {}], ['mid', 'crate_stack', -3.4, 4.6, { n: 3 }],
        ['mid', 'coffee_cup', -2.3, 2.3, { z: .95 }], ['mid', 'notebook', -2.9, 2.3, { z: .95 }],
        ['fg', 'lab_bench', -4.6, -.6, { w: 1.8 }], ['fg', 'stool', 4.2, -.4, {}], ['fg', 'plant_pot', 5.4, -1.2, {}],
      ] },
  ],
  city: [
    { name: 'shop_street', marks: { enter: [-3.6, .9], mark: [.0, .8], sit: [3.4, 1.4], exit: [3.8, .9], surface: { kind: 'bench', at: [3.4, 1.5], z: .5 } },
      items: [
        ['bg', 'building', -9, 9.2, { w: 6, h: 15, mat: 'city.brick' }], ['bg', 'building', -3, 9.2, { w: 5.6, h: 11, mat: 'city.plaster', tint: '#ffd8c0' }], ['bg', 'building', 2.8, 9.2, { w: 5.8, h: 18, mat: 'city.concrete', tint: '#c8d0e0' }],
        ['bg', 'building', 8.8, 9.2, { w: 5.6, h: 13, mat: 'city.brick', tint: '#c0d0ff' }], ['bg', 'building', 0, 34, { w: 40, h: 28, mat: 'city.concrete', lit: .6 }],
        ['bg', 'shop_front', -3, 9.15, { w: 4.4, name: 'BAKERY', col: '#e6655a' }], ['bg', 'shop_front', 2.8, 9.15, { w: 4.6, name: 'CAFE 24', col: '#3a8a8a', signBg: '#102a2a', signFg: '#7dffe6' }],
        ['bg', 'shop_front', 8.8, 9.15, { w: 4.4, name: 'BOOKS', col: '#2f5a8a' }], ['bg', 'shop_front', -9, 9.15, { w: 4.4, name: 'PHARMACY', col: '#3a8a4a', signFg: '#9affb0', signBg: '#0f2a14' }],
        ['bg', 'sidewalk', 0, 7.6, { w: 44, d: 3.0 }], ['bg', 'street_lamp', -6, 6.6, {}], ['bg', 'street_lamp', 6, 6.6, { dir: -1 }], ['bg', 'bus_stop', -1, 7.8, {}],
        ['mid', 'road', 0, 3.9, { w: 60, d: 5.2 }], ['mid', 'crosswalk', -6, 3.9, { d: 5.2 }],
        ['mid', 'car', -8, 3.0, { col: '#c23b2f', drive: 4.5, span: 50 }], ['mid', 'car', 10, 4.9, { col: '#2f6ac2', drive: -6, span: 50, rot: Math.PI }], ['mid', 'car', 2, 4.9, { col: '#e6b23a', drive: -5, span: 50, rot: Math.PI }],
        ['mid', 'sidewalk', 0, .2, { w: 44, d: 2.6 }], ['mid', 'street_lamp', -4.4, 1.2, {}], ['mid', 'street_lamp', 5.0, 1.2, { dir: -1 }], ['mid', 'bench', 3.4, 1.5, {}], ['mid', 'bin', -2.9, 1.2, {}],
        ['mid', 'hydrant', 2.2, 1.2, {}], ['mid', 'puddle', -1.6, .2, { r: .7 }], ['mid', 'puddle', 1.4, -.4, { r: .5 }], ['fg', 'puddle', -.4, -2.6, { r: 1.0 }], ['mid', 'planter_tree', -6.4, .8, {}], ['mid', 'road_sign', 6.6, 1.2, { text: 'BUS', bg: '#1a4a8a' }], ['mid', 'traffic_light', -5.4, 1.3, {}],
        ['fg', 'street_lamp', -2.8, -1.6, {}], ['fg', 'bin', 3.6, -1.4, {}], ['fg', 'ground', 0, -6, { mat: 'city.asphalt', w: 50, d: 12 }],
      ] },
  ],
};

const BIOME_DEFAULTS = {
  forest: { season: 'autumn', light: 'sun', vegetation: ['oak', 'pine', 'birch', 'ferns', 'grass', 'mushrooms', 'wild flowers'], ambience: 'birds, breeze, river' },
  cave: { season: '—', light: 'torches + crystals', vegetation: ['none (moss on stone)'], ambience: 'drips, low rumble' },
  lab: { season: '—', light: 'ceiling panels + screens', vegetation: ['none'], ambience: 'machine hum, beeps' },
  city: { season: 'autumn', light: 'street lamps + shop signs + car lights', vegetation: ['street trees in planters'], ambience: 'traffic, rain' },
};
const ARCH = { forest: 'none: open woodland, river, path', cave: 'natural rock hall: dome walls, stalactites, stalagmites', lab: 'modern research lab: white panels, epoxy floor, glass partition, ceiling light panels',
  city: 'street of 4-6 storey buildings, ground-floor shops, sidewalk, two-lane road', beach: 'open shore', desert: 'open dunes', mountain: 'slopes', swamp: 'open marsh', room: 'one room' };

/** scenes: [{ id, text }] -> bible: { locations: [...] } */
export function generateBible(scenes, config = {}) {
  const used = { time: [], hue: [], template: new Set() };
  const order = ['morning', 'night', 'noon', 'sunset', 'evening', 'dawn'];
  const locations = [];
  for (const sc of scenes) {
    const txt = sc.text, biome = sc.biome || pick(BIOME_WORDS, txt) || 'room';
    const tpls = T[biome]; if (!tpls) throw new Error(`location_generator: no templates for biome "${biome}" yet (scene ${sc.id})`);
    const tpl = tpls.find(t => !used.template.has(biome + '/' + t.name)) || tpls[0]; used.template.add(biome + '/' + tpl.name);
    const time = pick(TIME_WORDS, txt) || order.find(t => !used.time.includes(t)) || 'noon'; used.time.push(time);
    const season = pick(SEASON_WORDS, txt) || BIOME_DEFAULTS[biome]?.season || 'summer';
    const weather = pick(WEATHER_WORDS, txt) || 'clear';
    const seed = hash(sc.id + biome), r = rng(seed);
    // light: interiors own their light; outdoors follow the time. Then push the palette's key hue away from earlier ones.
    const base = { ...(INTERIOR_LIGHT[biome] || TIME_LIGHT[time]) };
    let [h, s, l] = hex2hsl(base.hor);
    for (let k = 0; k < 12 && used.hue.some(u => hueDist(u, h) < 38); k++) h += 33;
    used.hue.push(h); base.hor = hsl2hex(h, Math.max(s, .3), l);
    const seasonTint = { autumn: '#ffd9a8', winter: '#e8f2ff', spring: '#f0ffd8', summer: '#fff6d8' }[season] || '#ffffff';
    const items = [];
    for (const [layer, kind, x, y, o] of tpl.items) {
      const oo = { ...o, seed: (seed % 997) + items.length };
      if (biome === 'forest' && /tree_|bush|fern/.test(kind)) oo.tint = season === 'autumn' ? ['#ffb070', '#ffd27a', '#e6a050', '#ffffff'][items.length % 4] : season === 'winter' ? '#d0e0e8' : '#ffffff';
      items.push({ layer: layer === 'ground' || layer === 'top' ? (layer === 'top' ? 'mid' : 'bg') : layer, kind, x, y, o: oo });
    }
    // story objects the scene names: on the template's surface beside the mark (first object), the rest along it
    const props = STORY_PROPS.filter(([, ws]) => hit(txt, ws)).map(([k]) => k);
    const surf = tpl.marks.surface, objects = {};
    props.forEach((p, i) => { const at = [surf.at[0] + (i ? .3 * i : 0), surf.at[1] - .05]; items.push({ layer: 'mid', kind: p, x: at[0], y: at[1], o: { z: surf.z, name: p }, story: p }); objects[p] = [at[0], at[1], surf.z + .05]; });
    const weatherFx = [];
    if (weather === 'rain') weatherFx.push({ kind: 'rain', n: 1100 });
    if (weather === 'snow' || season === 'winter' && biome !== 'cave' && biome !== 'lab') weatherFx.push({ kind: 'snow' });
    if (biome === 'cave') weatherFx.push({ kind: 'drips' }, { kind: 'motes', color: '#ffd9a0', n: 90 });
    if (biome === 'lab') weatherFx.push({ kind: 'motes', color: '#ffffff', n: 70, size: .025 });
    if (biome === 'forest' && /sunset|evening|night|dusk/.test(time)) weatherFx.push({ kind: 'motes', color: '#e8ff7a', n: 60, size: .06 });
    const fog = biome === 'cave' ? { color: '#1a1420', near: 9, far: 30 } : biome === 'lab' ? null : weather === 'rain' ? { color: base.hor, near: 8, far: 60 } : weather === 'fog' ? { color: base.hor, near: 3, far: 25 } : { color: base.hor, near: 18, far: 120 };
    const layers = { fg: items.filter(i => i.layer === 'fg').map(i => i.kind), mid: items.filter(i => i.layer === 'mid').map(i => i.kind), bg: items.filter(i => i.layer === 'bg').map(i => i.kind) };
    const lights = items.filter(i => /torch|lamp|crystal|ceiling_panel|monitor|shop_front|lantern|window/.test(i.kind)).map(i => i.kind);
    locations.push({
      id: 'loc_' + sc.id, scene: sc.id, title: sc.title || biome, biome, template: tpl.name, seed,
      geography: biome === 'city' ? 'city centre, flat' : biome === 'cave' ? 'underground, under a forested hill' : biome === 'lab' ? 'indoors, research building' : 'temperate woodland, river valley',
      architecture: ARCH[biome] || '', time, season, weather,
      light: { preset: INTERIOR_LIGHT[biome] ? biome : time, over: { ...base, tint: mixHex(base.tint, seasonTint, .35) }, sources: [...new Set(lights)].concat(INTERIOR_LIGHT[biome] ? [] : ['sun/moon']) },
      palette: { key: base.hor, sky: base.top, sun: base.sun, ambient: base.amb, hue: Math.round(h) },
      vegetation: BIOME_DEFAULTS[biome]?.vegetation || [], furniture: layers.mid.filter(k => /bench|stool|table|chair|sofa|shelf|stump|log|boulder/.test(k)),
      story_objects: props, background: layers.bg, layers, fog, clouds: !INTERIOR_LIGHT[biome] && weather === 'clear' && !/night|evening/.test(time) ? .7 : 0,
      weather_fx: weatherFx, marks: tpl.marks, objects, items, ambience: BIOME_DEFAULTS[biome]?.ambience || '',
      size: biome === 'lab' ? [13, 9] : biome === 'cave' ? [19, 19] : [30, 30],
    });
  }
  // uniqueness: no two locations may share biome+template, and key hues must differ
  const sig = locations.map(l => l.biome + '/' + l.template); if (new Set(sig).size !== sig.length) throw new Error('location_generator: two scenes produced the same location: ' + sig);
  return { version: 1, generated: 'location_generator.js', locations };
}

function mixHex(a, b, k) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

// ---- markdown view of the bible (for people)
export function bibleMarkdown(bible) {
  const L = ['# Location Bible', '', `${bible.locations.length} locations, generated from the script by location_generator.js. Edit the script, not this file.`, ''];
  for (const l of bible.locations) {
    L.push(`## ${l.id} — ${l.title}`, '', `| field | value |`, `|---|---|`,
      `| biome / template | ${l.biome} / ${l.template} |`, `| geography | ${l.geography} |`, `| architecture | ${l.architecture} |`,
      `| time / season / weather | ${l.time} / ${l.season} / ${l.weather} |`, `| light sources | ${l.light.sources.join(', ')} |`,
      `| palette | sky ${l.palette.sky}, horizon ${l.palette.key} (hue ${l.palette.hue}), sun ${l.palette.sun} |`,
      `| vegetation | ${l.vegetation.join(', ')} |`, `| furniture | ${l.furniture.join(', ') || '—'} |`, `| story objects | ${l.story_objects.join(', ') || '—'} |`,
      `| foreground | ${l.layers.fg.join(', ')} |`, `| middle ground | ${[...new Set(l.layers.mid)].join(', ')} |`, `| background | ${[...new Set(l.layers.bg)].join(', ')} |`,
      `| weather / air | ${l.weather_fx.map(w => w.kind).join(', ') || 'clear'}; fog ${l.fog ? l.fog.near + '-' + l.fog.far + ' m' : 'none'} |`, `| marks | enter ${l.marks.enter}, mark ${l.marks.mark}, sit ${l.marks.sit}, exit ${l.marks.exit} |`,
      `| objects in the set | ${l.items.length} |`, '');
  }
  return L.join('\n');
}

if (process.argv[1] && process.argv[1].endsWith('location_generator.js') && process.argv[2]) {
  const scenes = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  process.stdout.write(JSON.stringify(generateBible(scenes.scenes || scenes), null, 1));
}
