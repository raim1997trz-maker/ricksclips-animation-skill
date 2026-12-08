// place_kit.js - generic, data-driven set builder.
//
// An episode saves a small wrapper (episodes/<ep>/sets/set_<place>.js) that carries a layout dict and
// calls buildPlace. Nothing here is specific to one story: the generator (tools/autofilm.py) writes the
// layout, a human can edit it, and every set keeps the same units (metres, Z up, Y away from the opening
// camera). Every mesh is named and role-tagged so the Blender look pass can read it.
//
// layout = {
//   kind: 'room' | 'shop' | 'office' | 'kitchen' | 'class' | 'lab' | 'street' | 'market' | 'field' | 'station',
//   palette: 'warm' | 'cool' | 'earth' | 'night' | 'royal',
//   size: [width, depth],                                  // default per kind
//   door: 'back' | 'left' | 'right' | 'none',
//   furniture: ['table','shelf',...] or [{ kind:'table', at:[x,y], rot:0 }],
//   goods: 'jars' | 'fruit' | 'grain' | 'bread' | 'books' | 'none',
//   seed: 1,
//   anchors: { name: [x,y,z] }
// }
//
// Convention: every `at` passed to box/cyl is the BASE centre on the floor plane; heights grow up from it.

import { build1910, use1910 } from './era1910.js';   // 2026-12: nine full 1910 locations from the Dreadnought reference sheet

const PALETTES = {
  warm:  { floor: '#cdbfa4', wall: '#e8dcc4', trim: '#7a5a3e', wood: '#8a6a48', wood2: '#a37c52', accent: '#a8473e', cloth: '#55604a', metal: '#6d7b8a', stone: '#4a3a2c', paper: '#f7ecd2', leaf: '#4e7d43' },
  cool:  { floor: '#b9c4cc', wall: '#dfe6ea', trim: '#5f6f79', wood: '#7d8a93', wood2: '#97a5ad', accent: '#4f78a8', cloth: '#4d6463', metal: '#8d9aa3', stone: '#42505a', paper: '#eef4f7', leaf: '#4e8a6a' },
  earth: { floor: '#b9a27e', wall: '#d9c9a8', trim: '#6a4a35', wood: '#96724a', wood2: '#b08a5a', accent: '#b3562f', cloth: '#66694c', metal: '#7a7062', stone: '#5a4a3a', paper: '#f3e6c8', leaf: '#5f7a3a' },
  night: { floor: '#9a969c', wall: '#b5b3be', trim: '#565060', wood: '#7c6f78', wood2: '#94858e', accent: '#a84755', cloth: '#535a6c', metal: '#818994', stone: '#5a5664', paper: '#e2e5f0', leaf: '#56705d' },
  royal: { floor: '#b08a5a', wall: '#c9a361', trim: '#6a3f2a', wood: '#7a4a2f', wood2: '#9a643f', accent: '#8f2f3f', cloth: '#4e4558', metal: '#b08a3f', stone: '#4a3a2a', paper: '#f7ecd2', leaf: '#4e7d43' },
};

const GOODS_COLOURS = {
  jars:  ['#f2b13c', '#e0453a', '#f7f3e2', '#3fae5a', '#c94a5f'],
  fruit: ['#e0453a', '#f2b13c', '#7aa93c', '#c2553a', '#e8a23a'],
  grain: ['#d9c9a0', '#c9b98a', '#e2d4ae', '#bfae80', '#d4c496'],
  bread: ['#c98a4a', '#b07436', '#d9a05a', '#a86a34', '#c98a4a'],
  books: ['#2f6a3f', '#8f3a4a', '#3e5a8a', '#b08a3f', '#5a4a6a'],
};

export function buildPlace(THREE, scene, film, ctx, layout = {}) {
  const { B2T, toon } = ctx;
  const P = { ...(PALETTES[layout.palette] || PALETTES.warm) };
  const kind = layout.kind || 'room';
  const E1910 = use1910(kind, layout);               // a 1910 location: era1910.js builds floor, walls and everything in it
  const [W, D] = layout.size || ({ street: [20, 26], field: [26, 24], station: [16, 22], hospital: [22, 24], graveyard: [26, 24], ward: [13, 9], hall: [12, 10], palace: [14, 11], prison: [7, 6], village: [24, 22], airfield: [28, 26], warroom: [11, 8], sky: [40, 40], gunner: [4, 12], battlefield: [28, 26], camp: [26, 24], snowfield: [28, 26], tent: [9, 7] }[kind] || [9, 7]);
  const anchors = {}; const n = {};
  const rnd = (i, lo, hi) => { const x = Math.sin((layout.seed || 1) * 12.9898 + i * 78.233) * 43758.5453; return lo + (hi - lo) * (x - Math.floor(x)); };

  const add = (m, name, role, o = {}) => {
    n[name] = (n[name] || 0) + 1;
    m.name = n[name] > 1 ? `${name}_${String(n[name]).padStart(2, '0')}` : name;
    m.userData.role = role;
    if (o.mat) m.userData.mat = o.mat;
    m.castShadow = o.cast ?? true; m.receiveShadow = true;
    (o.parent || scene).add(m); return m;
  };
  // KIT3D (2026-12): with film.json "kit3d" on, every surface gets a real material picked from its role, name and
  // Blender mat tag (relief: stone, tile, wood, plaster, brick, cobble, grass, mud; pbr: steel, iron, gold, brass),
  // so all generated sets look 3D without touching each maker. Off = the old toon colour.
  const RL = ctx.relief && ctx.relief.on ? ctx.relief : null, PB = ctx.pbr && ctx.pbr.on ? ctx.pbr : null;
  const FLOOR = { lab: 'tile', kitchen: 'tile', class: 'wood', office: 'wood', room: 'wood', shop: 'wood', station: 'stone', ward: 'wood', morgue: 'tile', hall: 'wood', palace: 'tile', prison: 'stone', warroom: 'wood' };
  const surface = (name, role, col, o) => {
    if (o.toon || o.opacity != null) return null;
    const n = name, m = o.mat || '';
    if (PB && (/gold|coin|trophy/.test(n))) return PB.metal('gold', { color: col });
    if (PB && (/brass|pipe/.test(n) && col === '#b87333')) return PB.metal('brass', { color: col });
    if (PB && (role === 'metal' || m === 'metal')) return PB.metal(/lamp_post|pendant|sign_frame/.test(n) ? 'iron' : 'steel', { color: col, rough: .45 });
    if (!RL) return null;
    if (n === 'floor') return RL(FLOOR[kind] || 'wood', col, { normal: .8 });
    if (n === 'apron' || n === 'runway') return RL('stone', col, { normal: .5 });
    if (n === 'ground') return kind === 'snowfield' ? null : RL(kind === 'field' || kind === 'graveyard' || kind === 'village' || kind === 'airfield' || kind === 'battlefield' || kind === 'camp' ? 'grass' : kind === 'street' || kind === 'hospital' ? 'cobble' : 'mud', col);
    if (n === 'road') return RL('stone', col, { normal: .5 });
    if (/building_body/.test(n)) return RL('brick', col);
    if (/^wall/.test(n) && kind === 'prison') return RL('stone', col, { normal: .9 });
    if (/^wall/.test(n) && kind === 'wireless' && PB) return PB.metal('steel', { color: col, rough: .55 });
    if (/^wall|skirting/.test(n) || role === 'plaster') return RL('plaster', col, { normal: .6 });
    if (role === 'wood' || /wood|plywood/.test(m)) return RL('wood', col, { normal: .7 });
    if (role === 'stone' && n !== 'step') return RL('stone', col, { normal: .6 });
    return null;
  };
  const box = (name, role, w, d, h, at, col, o = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), surface(name, role, col, o) || toon(col));
    m.position.copy(B2T([at[0], at[1], (at[2] || 0) + h / 2]));
    if (o.rot) m.rotation.y = o.rot;
    return add(m, name, role, o);
  };
  const cyl = (name, role, r, h, at, col, o = {}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 16), surface(name, role, col, o) || toon(col));
    m.position.copy(B2T([at[0], at[1], (at[2] || 0) + h / 2]));
    return add(m, name, role, o);
  };
  const flat = (name, role, geo, col, at, o = {}) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: THREE.DoubleSide }));
    if (at) m.position.copy(B2T(at));
    if (o.rot) m.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
    return add(m, name, role, { cast: false, ...o });
  };
  const anchor = (name, p) => { anchors[name] = [round3(p[0]), round3(p[1]), round3(p[2])]; };

  // ---------------------------------------------------------------- ground
  if (E1910 || kind === 'sky' || kind === 'gunner' || kind === 'deck' || kind === 'harbour') {        // 2026-12: no ground in the air / at sea; these sets build their own floor
  } else if (OUT.includes(kind) && kind !== 'market') {   // village and field: grass
    box('ground', 'ground', W, D, .2, [0, D / 2 - 2, -.2], kind === 'snowfield' ? '#eef2f6' : kind === 'field' || kind === 'graveyard' || kind === 'village' || kind === 'airfield' || kind === 'battlefield' || kind === 'camp' ? '#7f9a5a' : '#9a948a', { cast: false, mat: 'gravel' });
  } else {
    box('floor', 'stone', W, D, .2, [0, D / 2 - 1.4, -.2], P.floor, { cast: false, mat: 'plaster' });
  }

  // ---------------------------------------------------------------- shells
  const wallH = kind === 'palace' ? 5.2 : kind === 'ward' || kind === 'hall' ? 4.2 : 3.2;
  const indoor = ['room', 'shop', 'office', 'kitchen', 'class', 'lab', 'ward', 'morgue', 'hall', 'palace', 'prison', 'warroom', 'cabin', 'costumier', 'wireless', 'press'].includes(kind) && !E1910;
  const WALLC = { cabin: '#8a5a36', costumier: '#8a4a42', wireless: '#8a929a', press: '#7a6e62' }; if (WALLC[kind]) P.wall = WALLC[kind];
  if (indoor) {
    const backY = D / 2;
    box('wall_back', 'plaster', W, .35, wallH, [0, backY, 0], P.wall, { cast: false });
    box('wall_left', 'plaster', .35, D, wallH, [-W / 2, D / 2 - 1.4, 0], P.wall, { cast: false });
    if (kind !== 'shop') box('wall_right', 'plaster', .35, D, wallH, [W / 2, D / 2 - 1.4, 0], P.wall, { cast: false });
    box('skirting', 'wood', W, .08, .12, [0, backY - .2, 0], P.trim, { cast: false });

    const d = layout.door === 'none' ? null : (layout.door || 'right');
    if (d) {
      const dx = d === 'left' ? -2.2 : d === 'right' ? 2.2 : 0;
      box('door_dark', 'wood', 1.1, .1, 2.3, [dx, backY - .17, 0], '#2a2118', { cast: false });
      box('door_jamb_L', 'wood', .12, .4, 2.4, [dx - .58, backY - .3, 0], P.trim);
      box('door_jamb_R', 'wood', .12, .4, 2.4, [dx + .58, backY - .3, 0], P.trim);
      box('door_lintel', 'wood', 1.3, .45, .14, [dx, backY - .3, 2.38], P.trim);
      anchor('door', [dx, backY - .3, 0]);
    }
    if (!['shop', 'prison', 'palace', 'warroom', 'cabin', 'costumier', 'wireless', 'press'].includes(kind)) {
      const wx = -W * .28;
      box('window_dark', 'wood', 1.6, .1, 1.15, [wx, backY - .17, 1.2], '#241d16', { cast: false });
      box('window_sill', 'wood', 1.85, .5, .1, [wx, backY - .35, 1.1], P.trim);
      box('window_bar_v', 'wood', .07, .2, 1.15, [wx, backY - .2, 1.2], P.trim, { cast: false });
      box('window_bar_h', 'wood', 1.6, .2, .07, [wx, backY - .2, 1.72], P.trim, { cast: false });
      flat('window_light', 'lamp', new THREE.PlaneGeometry(1.5, 1.05), '#fff3d6', [wx, backY - .26, 1.78], { opacity: .55 });
      anchor('window', [wx, backY - 1.0, 1.3]);
    }
    box('beam', 'wood', W, .28, .26, [0, D / 2 - .6, wallH - .26], P.trim, { cast: false });
  }

  // ---------------------------------------------------------------- furniture
  const makers = {
    counter: (x, y, rot) => {
      box('counter_body', 'wood', 4.2, .8, .92, [x, y, 0], P.wood, { mat: 'wood_grain', rot });
      box('counter_top', 'stone', 4.4, .92, .08, [x, y, .92], P.stone, { mat: 'wood_grain', rot });
      box('counter_front', 'wood', 4.2, .06, .8, [x, y - .44, .06], P.wood2, { mat: 'plywood', rot });
      const g = GOODS_COLOURS[layout.goods || 'jars'] || GOODS_COLOURS.jars;
      for (let k = 0; k < 5; k++) {
        const gx = x - 1.5 + k * .75;
        cyl('jar_glass', 'glass', .16, .36, [gx, y + .12, 1.0], '#d7ecf2', { seg: 12 });
        flat('jar_goods', 'lamp', new THREE.SphereGeometry(.12, 10, 8), g[k % g.length], [gx, y + .12, 1.17]);
      }
      anchor('counter', [x, y - .55, 1.02]);
      anchor('counter_top', [x, y, 1.0]);
    },
    table: (x, y, rot) => {
      box('table_top', 'wood', 1.7, .95, .08, [x, y, .74], P.wood, { mat: 'wood_grain', rot });
      for (const [sx, sy] of [[-.72, -.38], [.72, -.38], [-.72, .38], [.72, .38]]) box('table_leg', 'wood', .09, .09, .74, [x + sx, y + sy, 0], P.trim);
      anchor('table', [x, y - .55, .78]);
      anchor('table_top', [x, y, .78]);
    },
    desk: (x, y, rot) => {
      box('desk_top', 'wood', 1.8, .85, .07, [x, y, .76], P.wood2, { mat: 'plywood', rot });
      box('desk_side_L', 'wood', .07, .8, .76, [x - .85, y, 0], P.wood);
      box('desk_side_R', 'wood', .07, .8, .76, [x + .85, y, 0], P.wood);
      anchor('desk', [x, y - .5, .8]);
    },
    shelf: (x, y, rot) => {
      box('shelf_frame', 'wood', 1.9, .38, 1.9, [x, y, 0], P.trim, { rot });
      for (let k = 0; k < 3; k++) {
        box('shelf_board', 'wood', 1.9, .4, .06, [x, y, .45 + k * .55], P.wood, { rot });
        for (let j = 0; j < 4; j++) cyl('shelf_item', 'glass', .1, .26, [x - .66 + j * .44, y + .02, .48 + k * .55], k % 2 ? P.accent : P.cloth, { seg: 10 });
      }
      anchor('shelf', [x, y - .35, 1.1]);
    },
    cupboard: (x, y, rot) => {
      box('cupboard_body', 'wood', 1.2, .55, 1.9, [x, y, 0], P.wood, { mat: 'plywood', rot });
      box('cupboard_door_L', 'wood', .58, .04, 1.7, [x - .3, y - .29, .1], P.wood2, { rot });
      box('cupboard_door_R', 'wood', .58, .04, 1.7, [x + .3, y - .29, .1], P.wood2, { rot });
      anchor('cupboard', [x, y - .4, 1.0]);
    },
    sofa: (x, y, rot) => {
      box('sofa_seat', 'cloth', 1.9, .8, .42, [x, y, 0], P.cloth, { rot });
      box('sofa_back', 'cloth', 1.9, .22, .55, [x, y + .32, .38], P.cloth, { rot });
      box('sofa_arm_L', 'cloth', .18, .8, .58, [x - .95, y, 0], P.cloth, { rot });
      box('sofa_arm_R', 'cloth', .18, .8, .58, [x + .95, y, 0], P.cloth, { rot });
      anchor('sofa', [x, y - .7, .45]);
    },
    bed: (x, y, rot) => {
      box('bed_frame', 'wood', 1.9, 2.3, .38, [x, y, 0], P.wood, { rot });
      box('bed_mattress', 'cloth', 1.8, 2.15, .22, [x, y, .38], '#efe4cc', { rot });
      box('bed_pillow', 'cloth', 1.0, .45, .16, [x, y + .8, .60], '#f7f0de', { rot });
      anchor('bed', [x, y - 1.0, .5]);
    },
    chair: (x, y, rot) => {
      box('chair_seat', 'wood', .46, .46, .06, [x, y, .46], P.wood, { rot });
      box('chair_back', 'wood', .46, .06, .5, [x, y + .21, .46], P.wood, { rot });
      for (const [sx, sy] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) box('chair_leg', 'wood', .06, .06, .46, [x + sx, y + sy, 0], P.trim);
      anchor('chair', [x, y - .3, .5]);
    },
    stove: (x, y, rot) => {
      box('stove_body', 'metal', 1.1, .7, .85, [x, y, 0], P.metal, { mat: 'metal', rot });
      for (const sx of [-.25, .25]) cyl('stove_burner', 'metal', .16, .04, [x + sx, y, .85], '#2a2a2a', { seg: 14 });
      cyl('pot', 'metal', .2, .22, [x - .25, y, .86], '#8a8a8a', { seg: 14 });
      anchor('stove', [x, y - .45, .9]);
    },
    blackboard: (x, y) => {
      box('board_frame', 'wood', 3.0, .08, 1.3, [x, y, 1.1], P.trim, { cast: false });
      flat('board_face', 'lamp', new THREE.PlaneGeometry(2.8, 1.15), '#2f4a3a', [x, y - .06, 1.75]);
      anchor('board', [x, y - .5, 1.5]);
    },
    bench: (x, y, rot) => {
      box('bench_seat', 'wood', 1.8, .45, .08, [x, y, .46], P.wood, { rot });
      for (const sx of [-.7, .7]) box('bench_leg', 'wood', .1, .4, .46, [x + sx, y, 0], P.trim);
      anchor('bench', [x, y - .4, .5]);
    },
    stall: (x, y, rot) => {
      box('stall_counter', 'wood', 2.2, .8, .9, [x, y, 0], P.wood, { mat: 'plywood', rot });
      for (const sx of [-.95, .95]) cyl('stall_post', 'wood', .05, 2.2, [x + sx, y + .3, 0], P.trim, { seg: 8 });
      box('stall_awning', 'cloth', 2.5, 1.5, .06, [x, y + .1, 2.2], P.accent, { rot });
      const g = GOODS_COLOURS[layout.goods || 'fruit'] || GOODS_COLOURS.fruit;
      for (let k = 0; k < 4; k++) flat('stall_goods', 'lamp', new THREE.SphereGeometry(.11, 10, 8), g[k % g.length], [x - .75 + k * .5, y - .25, .98]);
      anchor('stall', [x, y - .6, 1.0]);
    },
    plant: (x, y) => {
      cyl('plant_pot', 'stone', .22, .34, [x, y, 0], '#b06a4a', { seg: 12 });
      for (let k = 0; k < 5; k++) flat('plant_leaf', 'foliage', new THREE.PlaneGeometry(.16, .5), P.leaf, [x + rnd(k, -.14, .14), y + rnd(k + 3, -.1, .1), .6 + k * .07]);
      anchor('plant', [x, y - .3, .5]);
    },
    lamp: (x, y) => {
      cyl('lamp_post', 'metal', .05, 1.9, [x, y, 0], P.metal, { seg: 8 });
      flat('lamp_globe', 'lamp', new THREE.SphereGeometry(.16, 12, 8), '#fff1c2', [x, y, 1.95]);
      anchor('lamp', [x, y - .2, 1.0]);
    },
    crate: (x, y, rot) => {
      for (let k = 0; k < 2; k++) box('crate', 'wood', .58, .58, .5, [x + k * .62, y, 0], P.wood2, { rot, mat: 'plywood' });
      anchor('crate', [x, y - .4, .55]);
    },
    sacks: (x, y) => {
      for (let k = 0; k < 3; k++) {
        const s = 1 - k * .15;
        const g = new THREE.Mesh(new THREE.SphereGeometry(.4 * s, 10, 8), toon('#d9cfa8'));
        g.scale.y = .75; g.position.copy(B2T([x + (k % 2) * .45, y + (k > 1 ? .3 : 0), .3 * s]));
        add(g, 'sack', 'cloth', { mat: 'canvas' });
      }
      anchor('sacks', [x, y - .5, .4]);
    },
    step: (x, y, rot) => {
      box('step', 'stone', 1.05, .72, .24, [x, y, 0], P.stone, { mat: 'plaster', rot });
      anchor('step', [x, y - .5, .24]);
    },
    rug: (x, y) => {
      flat('rug', 'cloth', new THREE.PlaneGeometry(3.2, 2.2), P.cloth, [x, y, .012], { rot: [-Math.PI / 2, 0, 0] });
    },
    tree: (x, y) => {
      if (ctx.trees && ctx.trees.on) { ctx.trees.tree({ at: [x, y, 0], kind: 'oak', height: 4.2, seed: Math.round(x * 7 + y * 13) }); anchor('tree', [x, y - .5, 1.0]); return; }
      cyl('tree_trunk', 'wood', .16, 1.8, [x, y, 0], '#6a4a35', { seg: 8 });
      for (let j = 0; j < 3; j++) flat('tree_leaf', 'foliage', new THREE.CircleGeometry(1.05 - j * .18, 12), P.leaf, [x, y, 2.1 + j * .5]);
      anchor('tree', [x, y - .5, 1.0]);
    },
    lab_bench: (x, y, rot) => {   // lab / workshop bench: top, cabinet, glassware that catches the light
      box('lab_bench_top', 'stone', 2.2, .8, .08, [x, y, .88], '#2e3338', { mat: 'plaster', rot });
      box('lab_bench_body', 'wood', 2.1, .72, .88, [x, y, 0], P.trim, { mat: 'plywood', rot });
      const glass = ['#6fd3c4', '#f2b13c', '#e0453a', '#7aa9e8'];
      for (let k = 0; k < 4; k++) {
        const gx = x - .75 + k * .5;
        cyl('lab_flask', 'glass', .1, .1, [gx, y - .05, .96], '#dfe9ee', { seg: 12, r2: .1 });
        flat('lab_liquid', 'lamp', new THREE.SphereGeometry(.1, 10, 8), glass[k], [gx, y - .05, 1.04]);
        cyl('lab_neck', 'glass', .03, .2, [gx, y - .05, 1.12], '#dfe9ee', { seg: 8 });
      }
      anchor('lab_bench', [x, y - .55, .95]);
    },
    machine: (x, y, rot) => {     // a big hero machine (radar set, generator, early computer): body, glowing screen, dials, lamps
      box('machine_body', 'metal', 1.6, .8, 2.0, [x, y, 0], P.metal, { mat: 'metal', rot });
      box('machine_panel', 'metal', 1.4, .06, 1.1, [x, y - .42, .7], '#3a4048', { rot });
      flat('machine_screen', 'lamp', new THREE.PlaneGeometry(.62, .42), '#7dffb2', [x - .3, y - .46, 1.42]);
      for (let k = 0; k < 3; k++) flat('machine_dial', 'lamp', new THREE.CircleGeometry(.09, 16), ['#ffd36b', '#ff7a5c', '#8fd3ff'][k], [x + .2 + k * .2, y - .46, 1.5], { rot: [0, 0, 0] });
      for (let k = 0; k < 4; k++) flat('machine_lamp', 'lamp', new THREE.SphereGeometry(.045, 8, 6), k % 2 ? '#ff5c4a' : '#7dffb2', [x - .45 + k * .3, y - .46, .95]);
      cyl('machine_tube', 'metal', .16, .5, [x + .5, y, 2.0], '#b87333', { seg: 14 });
      anchor('machine', [x, y - .7, 1.3]);
    },
    // ---------------------------------------------------------------- 2026-12 story objects, dressing, practical light
    // STORY OBJECTS stand on a small side table beside the stage (spec.z = table height) so a wide shot sees them next to the
    // character and an object insert (framing "O") can fill the frame with them. Each leaves an anchor named spec.name || kind.
    side_table: (x, y, rot, spec = {}) => {
      const h = spec.z ?? .86;
      cyl('side_table_top', 'wood', .34, .05, [x, y, h - .05], P.wood2, { seg: 20 });
      cyl('side_table_leg', 'wood', .05, h - .05, [x, y, 0], P.trim, { seg: 8 });
      cyl('side_table_foot', 'wood', .2, .04, [x, y, 0], P.trim, { seg: 14 });
    },
    petri_dish: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'petri_dish';
      cyl('petri_base', 'glass', .2, .04, [x, y, z], '#e6f2f4', { seg: 28 });
      cyl('petri_agar', 'cloth', .18, .015, [x, y, z + .03], '#f2d9a6', { seg: 28 });
      const spots = [[0, 0, .085], [-.08, .05, .045], [.07, -.06, .05], [.09, .07, .035], [-.06, -.08, .03]];
      spots.forEach(([dx, dy, r], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), toon(i ? '#7fb34a' : '#5e9e3a')); m.scale.y = .45; m.position.copy(B2T([x + dx, y + dy, z + .05])); add(m, 'petri_mould', 'cloth'); });
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; flat('petri_dead', 'cloth', new THREE.CircleGeometry(.012, 8), '#b85a4a', [x + Math.cos(a) * .15, y + Math.sin(a) * .15, z + .041], { rot: [-Math.PI / 2, 0, 0] }); }
      anchor(nm, [x, y, z + .05]);
    },
    microscope: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'microscope';
      box('microscope_base', 'metal', .26, .3, .05, [x, y, z], '#2c3440');
      box('microscope_arm', 'metal', .07, .07, .42, [x, y + .1, z + .05], '#3a4452');
      box('microscope_stage', 'metal', .2, .18, .03, [x, y - .02, z + .2], '#2c3440');
      const t = new THREE.Mesh(new THREE.CylinderGeometry(.045, .055, .3, 16), toon('#e9eef2')); t.position.copy(B2T([x, y - .02, z + .44])); t.rotation.x = -.35; add(t, 'microscope_tube', 'metal');
      flat('microscope_lens', 'lamp', new THREE.CircleGeometry(.03, 14), '#9fe0ff', [x, y - .1, z + .3], { rot: [-Math.PI / 2, 0, 0] });
      anchor(nm, [x, y, z + .3]);
    },
    flask_set: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'flask_set', cols = ['#5fd4a8', '#f2b13c', '#e0453a'];
      cols.forEach((c, k) => { const gx = x - .12 + k * .12, r = k === 1 ? .085 : .065;
        cyl('flask_body', 'glass', r, r * 1.3, [gx, y, z], '#e8f4f6', { seg: 16, r2: r * .4 });
        flat('flask_liquid', 'lamp', new THREE.SphereGeometry(r * .8, 12, 8), c, [gx, y, z + r * .45]);
        cyl('flask_neck', 'glass', .025, .16, [gx, y, z + r * 1.3], '#e8f4f6', { seg: 10 }); });
      anchor(nm, [x, y, z + .12]);
    },
    book_stack: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'book_stack', cols = ['#2f6a3f', '#8f3a4a', '#3e5a8a', '#b08a3f'];
      cols.forEach((c, k) => box('book', 'paper', .3 - k * .02, .22, .055, [x + (k % 2 ? .02 : -.02), y, z + k * .055], c, { rot: (k - 1.5) * .12 }));
      box('book_open', 'paper', .34, .24, .015, [x, y, z + .22], '#fbf6e8', { rot: .2 });
      anchor(nm, [x, y, z + .14]);
    },
    coins: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'coins';
      for (let s = 0; s < 3; s++) for (let k = 0; k < 4 + s; k++) cyl('coin', 'metal', .05, .014, [x - .1 + s * .1, y + (s % 2) * .04, z + k * .016], '#e2b13c', { seg: 16 });
      flat('coin_glint', 'lamp', new THREE.SphereGeometry(.02, 8, 6), '#fff4c2', [x, y, z + .1]);
      anchor(nm, [x, y, z + .06]);
    },
    bread: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'bread';
      box('bread_board', 'wood', .44, .26, .03, [x, y, z], '#a37c52');
      const m = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), toon('#c98a4a')); m.scale.set(1.5, .7, .9); m.position.copy(B2T([x, y, z + .1])); add(m, 'bread_loaf', 'cloth');
      anchor(nm, [x, y, z + .1]);
    },
    trophy: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'trophy';
      box('trophy_base', 'wood', .2, .2, .08, [x, y, z], '#3a2a20');
      cyl('trophy_stem', 'metal', .03, .14, [x, y, z + .08], '#e2b13c', { seg: 12 });
      cyl('trophy_cup', 'metal', .13, .2, [x, y, z + .22], '#f2c94c', { seg: 20, r2: .06 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .015, 20), toon('#ffe27a', { emissive: new THREE.Color('#5a4410') })); disc.rotation.x = Math.PI / 2; disc.position.copy(B2T([x, y - .13, z + .32])); add(disc, 'trophy_medal', 'metal');
      anchor(nm, [x, y, z + .3]);
    },
    bottle: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'bottle';
      for (let k = 0; k < 3; k++) { const gx = x - .1 + k * .1; cyl('bottle_body', 'glass', .045, .17, [gx, y, z], '#7a4a22', { seg: 14 }); box('bottle_label', 'paper', .07, .01, .07, [gx, y - .045, z + .05], '#f3efe6'); cyl('bottle_cap', 'metal', .03, .04, [gx, y, z + .17], k === 1 ? '#e0453a' : '#f3efe6', { seg: 10 }); }
      anchor(nm, [x, y, z + .1]);
    },
    chocolate: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'chocolate';
      box('choc_bar', 'cloth', .28, .13, .03, [x, y, z], '#6b3a22', { rot: .3 });
      box('choc_wrap', 'paper', .14, .14, .035, [x + .07, y, z], '#c23d33', { rot: .3 });
      const m = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), toon('#4a2616')); m.scale.y = .25; m.position.copy(B2T([x - .1, y - .05, z + .01])); add(m, 'choc_melt', 'cloth');
      anchor(nm, [x, y, z + .03]);
    },
    // COFFEE SET (coffee film, 2026-12): a tall copper pot with a spout and a black knob, two cups of black coffee on saucers, a wisp of steam
    coffee_set: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'coffee_set';
      cyl('coffee_pot', 'metal', .075, .22, [x - .06, y, z], '#b8743a', { seg: 18, r2: .055 });
      cyl('coffee_pot_lid', 'metal', .058, .03, [x - .06, y, z + .22], '#8a5228', { seg: 16, r2: .03 });
      const kn = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), toon('#231218')); kn.position.copy(B2T([x - .06, y, z + .265])); add(kn, 'coffee_pot_knob', 'wood');
      box('coffee_spout', 'metal', .1, .025, .025, [x + .02, y, z + .15], '#b8743a', { rot: .0 });
      box('coffee_handle', 'wood', .02, .03, .13, [x - .15, y, z + .05], '#3a2418');
      for (const [cx, cy] of [[x + .12, y - .06], [x + .1, y + .1]]) {
        cyl('coffee_saucer', 'ceramic', .065, .012, [cx, cy, z], '#f4efe6', { seg: 20 });
        cyl('coffee_cup', 'ceramic', .042, .06, [cx, cy, z + .012], '#f4efe6', { seg: 16, r2: .036 });
        flat('coffee_black', 'cloth', new THREE.CircleGeometry(.038, 16), '#2a160c', [cx, cy, z + .071], { rot: [-Math.PI / 2, 0, 0] });
      }
      if (!(layout.ambient || []).some(a => a.type === 'steam')) for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.03 + k * .012, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .09 - k * .025, depthWrite: false })); m.position.copy(B2T([x + .12, y - .06, z + .11 + k * .05])); scene.add(m); }
      anchor(nm, [x, y, z + .12]);
    },
    // TEA SET: a round white teapot with a blue band and one cup of amber tea
    tea_set: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'tea_set';
      const pot = new THREE.Mesh(new THREE.SphereGeometry(.09, 18, 12), toon('#f6f3ec')); pot.scale.z = .8; pot.position.copy(B2T([x - .05, y, z + .075])); add(pot, 'tea_pot', 'ceramic');
      cyl('tea_band', 'ceramic', .091, .025, [x - .05, y, z + .06], '#2f5d9a', { seg: 18 });
      cyl('tea_lid', 'ceramic', .04, .025, [x - .05, y, z + .14], '#f6f3ec', { seg: 14, r2: .02 });
      box('tea_spout', 'ceramic', .09, .022, .022, [x + .06, y, z + .09], '#f6f3ec');
      cyl('tea_saucer', 'ceramic', .06, .012, [x + .12, y + .04, z], '#f6f3ec', { seg: 20 });
      cyl('tea_cup', 'ceramic', .04, .05, [x + .12, y + .04, z + .012], '#f6f3ec', { seg: 16, r2: .034 });
      flat('tea_amber', 'cloth', new THREE.CircleGeometry(.036, 16), '#b8661f', [x + .12, y + .04, z + .061], { rot: [-Math.PI / 2, 0, 0] });
      anchor(nm, [x, y, z + .1]);
    },
    popcorn: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'popcorn';
      cyl('popcorn_bucket', 'paper', .11, .22, [x, y, z], '#f7f0de', { seg: 16, r2: .14 });
      for (let k = 0; k < 4; k++) box('popcorn_stripe', 'paper', .03, .005, .22, [x - .06 + k * .04, y - .125, z], '#d8473c');
      for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), toon('#fff3c4')); m.position.copy(B2T([x + rnd(k, -.09, .09), y + rnd(k + 9, -.08, .08), z + .23 + rnd(k + 20, 0, .06)])); add(m, 'popcorn_kernel', 'cloth'); }
      anchor(nm, [x, y, z + .2]);
    },
    clock: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'clock';
      box('clock_body', 'wood', .26, .12, .3, [x, y, z], P.trim);
      const f = flat('clock_face', 'lamp', new THREE.CircleGeometry(.1, 24), '#fff8e6', [x, y - .065, z + .17]);
      box('clock_hand', 'metal', .012, .005, .08, [x, y - .07, z + .19], '#231218'); box('clock_hand2', 'metal', .06, .005, .012, [x + .025, y - .07, z + .17], '#231218');
      anchor(nm, [x, y, z + .17]);
    },
    radio: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'radio';
      box('radio_body', 'wood', .36, .18, .22, [x, y, z], '#5a3a26');
      flat('radio_dial_lens', 'lamp', new THREE.PlaneGeometry(.16, .06), '#ffcf6b', [x - .05, y - .095, z + .14]);
      cyl('radio_knob', 'metal', .03, .02, [x + .12, y - .09, z + .06], '#231218', { seg: 10 });
      anchor(nm, [x, y, z + .12]);
    },
    letter: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'letter';
      box('letter_paper', 'paper', .24, .32, .006, [x, y, z], '#fbf6e8', { rot: -.25 });
      box('letter_envelope', 'paper', .26, .17, .01, [x + .08, y + .06, z], '#e8d8b4', { rot: .3 });
      cyl('letter_seal', 'cloth', .025, .012, [x + .08, y + .06, z + .01], '#c23d33', { seg: 12 });
      anchor(nm, [x, y, z + .02]);
    },
    toilet: (x, y, rot, spec = {}) => {         // a flushing toilet: oval china bowl, wooden seat, lid up, tank behind with a flush lever
      const nm = spec.name || 'toilet', white = '#ffffff', wood = '#7a4a26';
      const oval = (name, role, r, r2, h, z, col, sy = 1.35) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, 28), toon(col)); m.scale.set(1, 1, sy); m.position.copy(B2T([x, y - .05, z + h / 2])); return add(m, name, role); };
      oval('wc_foot', 'set', .15, .11, .26, 0, white, 1.25);
      oval('wc_bowl', 'set', .13, .2, .2, .24, white);
      const seat = new THREE.Mesh(new THREE.TorusGeometry(.17, .03, 8, 28), toon(wood)); seat.rotation.x = Math.PI / 2; seat.scale.set(1, 1.35, 1); seat.position.copy(B2T([x, y - .05, .455])); add(seat, 'wc_seat', 'wood');
      const water = new THREE.Mesh(new THREE.CircleGeometry(.13, 24), new THREE.MeshBasicMaterial({ color: '#7cc7e8' })); water.rotation.x = -Math.PI / 2; water.scale.set(1, 1.35, 1); water.position.copy(B2T([x, y - .05, .43])); add(water, 'wc_water', 'glass');
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .03, 28), toon(wood)); lid.scale.set(1, 1, 1.3); lid.rotation.x = -.18; lid.position.copy(B2T([x, y + .22, .68])); add(lid, 'wc_lid', 'wood');   // standing up against the tank
      box('wc_tank', 'set', .48, .2, .42, [x, y + .32, .44], white);
      box('wc_tank_top', 'set', .52, .24, .05, [x, y + .32, .86], '#eeeeea');
      box('wc_lever', 'metal', .1, .03, .025, [x - .2, y + .21, .78], '#c9a24a');
      cyl('wc_pipe', 'metal', .025, .2, [x, y + .32, .25], '#c9a24a', { seg: 10 });
      anchor(nm, [x, y, .5]);
    },
    holed_panel: (x, y, rot, spec = {}) => {    // a torn-off piece of bomber wing on a trestle, riddled with bullet holes
      const nm = spec.name || 'holed_panel', c = '#7a8466';
      for (const sx of [-.55, .55]) box('trestle_leg', 'wood', .06, .3, .72, [x + sx, y + .1, 0], '#5a3e28');
      const pnl = new THREE.Mesh(new THREE.BoxGeometry(1.6, .9, .06), toon(c)); pnl.rotation.x = -.3; pnl.position.copy(B2T([x, y + .05, 1.15])); add(pnl, 'wing_panel', 'metal');
      for (const side of [1, -1]) for (let i = 0; i < 24; i++) {   // holes as children of the panel, on both faces: whatever way it turns, they show
        const u = rnd(i + 600, -.72, .72), v = rnd(i + 650, -.38, .38), rr = .03 + rnd(i + 700, 0, .025);
        const h = new THREE.Mesh(new THREE.CircleGeometry(rr, 10), new THREE.MeshBasicMaterial({ color: '#0c0c0c' })); h.position.set(u, v, side * .034); if (side < 0) h.rotation.y = Math.PI; add(h, 'bullet_hole', 'set', { cast: false, parent: pnl });
        const r = new THREE.Mesh(new THREE.RingGeometry(rr, rr + .025, 10), new THREE.MeshBasicMaterial({ color: '#d8d2bc' })); r.position.set(u, v, side * .033); if (side < 0) r.rotation.y = Math.PI; add(r, 'hole_rim', 'set', { cast: false, parent: pnl }); }
      const st = new THREE.Mesh(new THREE.CircleGeometry(.14, 5), new THREE.MeshBasicMaterial({ color: '#e8e6dc' })); st.position.set(.55, .25, .035); add(st, 'panel_star', 'set', { cast: false, parent: pnl });
      anchor(nm, [x, y, 1.05]);
    },
    chamber_pot: (x, y, rot, spec = {}) => {    // the pot everyone used before: a china pot with a handle and a lid
      const z = spec.z ?? .86, nm = spec.name || 'chamber_pot';
      cyl('pot_body', 'set', .1, .16, [x, y, z], '#f2efe6', { seg: 20, r2: .13 });
      const lip = new THREE.Mesh(new THREE.TorusGeometry(.13, .015, 6, 20), toon('#2f5f9a')); lip.rotation.x = Math.PI / 2; lip.position.copy(B2T([x, y, z + .16])); add(lip, 'pot_rim', 'set');
      const h = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 6, 12, Math.PI), toon('#f2efe6')); h.position.copy(B2T([x + .14, y, z + .09])); h.rotation.z = -Math.PI / 2; add(h, 'pot_handle', 'set');
      anchor(nm, [x, y, z + .1]);
    },
    s_trap: (x, y, rot, spec = {}) => {         // the bent pipe under the bowl: water sits in the bend and blocks the smell
      const z = spec.z ?? .86, nm = spec.name || 's_trap', col = '#b9a06a', r = .07, t = .025;
      const up = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 16, Math.PI), toon(col)); up.position.copy(B2T([x - r, y, z + .2])); add(up, 's_trap_bend', 'metal');
      const dn = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 16, Math.PI), toon(col)); dn.rotation.z = Math.PI; dn.position.copy(B2T([x + r, y, z + .2])); add(dn, 's_trap_bend2', 'metal');
      const wat = new THREE.Mesh(new THREE.TorusGeometry(r, t * .8, 8, 10, Math.PI * .8), toon('#4fb3e6', { emissive: new THREE.Color('#0a3a5a') })); wat.rotation.z = Math.PI * 1.1; wat.position.copy(B2T([x + r, y - .01, z + .2])); add(wat, 's_trap_water', 'glass');
      cyl('s_trap_in', 'metal', t, .2, [x - 2 * r, y, z + .2], col, { seg: 8 });
      cyl('s_trap_out', 'metal', t, .2, [x + 2 * r, y, z], col, { seg: 8 });
      box('s_trap_stand', 'wood', .4, .16, .03, [x, y, z], '#3a2a20');
      anchor(nm, [x, y, z + .2]);
    },
    basin: (x, y, rot, spec = {}) => {          // a wash basin with water, soap and a towel
      const z = spec.z ?? .86, nm = spec.name || 'basin';
      cyl('basin_bowl', 'metal', .2, .1, [x, y, z], '#e8ecef', { seg: 24, r2: .14 });
      flat('basin_water', 'glass', new THREE.CircleGeometry(.17, 24), '#9fd3e6', [x, y, z + .09], { rot: [-Math.PI / 2, 0, 0], opacity: .85 });
      box('basin_soap', 'cloth', .08, .05, .035, [x + .24, y, z], '#f2e6b8');
      box('basin_towel', 'cloth', .05, .22, .3, [x - .26, y, z - .3], '#f7f3ea');
      anchor(nm, [x, y, z + .08]);
    },
    hospital_bed: (x, y, rot, spec = {}) => {   // an iron hospital bed with white sheets
      box('hbed_frame', 'metal', .9, 1.9, .5, [x, y, 0], '#d9dde0', { mat: 'metal' });
      box('hbed_sheet', 'cloth', .86, 1.6, .12, [x, y - .1, .5], '#f7f5ef');
      box('hbed_pillow', 'cloth', .6, .3, .1, [x, y + .75, .56], '#ffffff');
      box('hbed_head', 'metal', .9, .06, .5, [x, y + .95, .5], '#c9ced3', { mat: 'metal' });
    },
    telephone: (x, y, rot, spec = {}) => {      // a candlestick telephone
      const z = spec.z ?? .86, nm = spec.name || 'telephone';
      cyl('phone_base', 'metal', .09, .04, [x, y, z], '#1c1a1e', { seg: 18 });
      cyl('phone_stem', 'metal', .025, .26, [x, y, z + .04], '#1c1a1e', { seg: 10 });
      cyl('phone_mouth', 'metal', .045, .06, [x, y - .03, z + .3], '#2a2830', { seg: 14, r2: .03 });
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(.035, .03, .11, 12), toon('#1c1a1e')); ear.position.copy(B2T([x + .1, y, z + .2])); ear.rotation.z = .4; add(ear, 'phone_ear', 'metal');
      cyl('phone_hook', 'metal', .006, .1, [x + .05, y, z + .22], '#b08a3f', { seg: 6 });
      anchor(nm, [x, y, z + .16]);
    },
    switchboard: (x, y, rot, spec = {}) => {    // an operator's board: rows of jacks, lamps and cords
      const nm = spec.name || 'switchboard';
      box('sb_desk', 'wood', 1.3, .6, .78, [x, y, 0], P.wood, { mat: 'plywood' });
      box('sb_panel', 'wood', 1.3, .14, 1.1, [x, y + .26, .78], '#4a3426', { mat: 'plywood' });
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { flat('sb_jack', 'metal', new THREE.CircleGeometry(.022, 8), '#111014', [x - .52 + c * .13, y + .18, .95 + r * .19], { rot: [0, 0, 0] });
        if ((r * 9 + c) % 7 === 2) flat('sb_lamp_lens', 'lamp', new THREE.CircleGeometry(.016, 8), r % 2 ? '#ffcf6b' : '#ff5c4a', [x - .52 + c * .13, y + .17, 1.03 + r * .19]); }
      for (let k = 0; k < 6; k++) { const pth = new THREE.CatmullRomCurve3([B2T([x - .4 + k * .16, y - .1, .8]), B2T([x - .35 + k * .15, y - .2, .6]), B2T([x - .45 + k * .17, y + .17, .95 + (k % 5) * .19])]);
        const m = new THREE.Mesh(new THREE.TubeGeometry(pth, 16, .012, 6), toon(['#c4261c', '#231218', '#3e5a8a'][k % 3])); add(m, 'sb_cord', 'cloth'); }
      anchor(nm, [x, y + .15, 1.2]);
    },
    dynamite: (x, y, rot, spec = {}) => {
      const z = spec.z ?? .86, nm = spec.name || 'dynamite';
      box('dyn_crate', 'wood', .5, .34, .2, [x, y, z], '#8a6a48', { mat: 'plywood' });
      for (let k = 0; k < 6; k++) { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .34, 10), toon('#c4261c')); s2.rotation.x = Math.PI / 2; s2.position.copy(B2T([x - .17 + k * .068, y, z + .24])); add(s2, 'dyn_stick', 'paper'); }
      box('dyn_band', 'paper', .44, .03, .05, [x, y - .05, z + .24], '#e8d9a8');
      cyl('dyn_fuse', 'cloth', .008, .2, [x + .1, y - .1, z + .27], '#231218', { seg: 6 });
      anchor(nm, [x, y, z + .2]);
    },
    // CLUTTER: crates, sacks, barrels and paper stacks along the back of a room, so no wall is ever bare
    clutter: (x, y, rot, spec = {}) => {
      const n = spec.n ?? 5;
      for (let k = 0; k < n; k++) { const kx = x + (k - (n - 1) / 2) * .62 + rnd(k + 40, -.1, .1), t = Math.floor(rnd(k + 70, 0, 4));
        if (t === 0) box('clutter_crate', 'wood', .55, .5, .45 + rnd(k, 0, .2), [kx, y + rnd(k + 9, -.1, .1), 0], P.wood2, { mat: 'plywood' });
        else if (t === 1) cyl('clutter_barrel', 'wood', .24, .7, [kx, y, 0], P.wood, { seg: 14 });
        else if (t === 2) { const g = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), toon('#cbbf98')); g.scale.y = .8; g.position.copy(B2T([kx, y, .24])); add(g, 'clutter_sack', 'cloth'); }
        else for (let j = 0; j < 4; j++) box('clutter_paper', 'paper', .36, .28, .04, [kx, y, j * .045], j % 2 ? '#efe6cf' : '#e2d6b4', { rot: j * .15 }); }
    },
    // SIGN: a glowing screen or sign with readable words (Rick: "NO GO", "OFF COURSE" own the colour of a room)
    sign: (x, y, rot, spec = {}) => {
      const w = spec.w ?? 1.6, h = spec.h ?? .7, z = spec.z ?? 1.75, txt = String(spec.text || '').toUpperCase(), col = spec.color || '#ff4a3d';
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); const g = cv.getContext('2d');
      g.fillStyle = spec.bg || '#140c12'; g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = col; g.globalAlpha = .35; g.lineWidth = 6; g.strokeRect(14, 14, cv.width - 28, cv.height - 28); g.globalAlpha = 1;
      const lines = txt.split('|'); let fs = cv.height * (lines.length > 1 ? .34 : .5);
      g.font = `900 ${fs}px Arial Black, Arial, sans-serif`; while (Math.max(...lines.map(l => g.measureText(l).width)) > cv.width * .86 && fs > 20) { fs *= .92; g.font = `900 ${fs}px Arial Black, Arial, sans-serif`; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = fs * .35; g.fillStyle = col;
      lines.forEach((l, i) => g.fillText(l, cv.width / 2, cv.height * (lines.length > 1 ? (.33 + i * .36) : .52)));
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      box('sign_frame', 'metal', w + .1, .08, h + .1, [x, y + .05, z - h / 2 - .05], '#2a2f36', { cast: !!spec.posts });
      if (spec.posts) for (const sx of [-1, 1]) box('sign_post', 'wood', .09, .09, z - h / 2, [x + sx * w * .4, y + .1, 0], '#4a3626');   // outdoors it stands on two posts
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.position.copy(B2T([x, y - .002, z])); add(m, 'sign_screen', 'lamp', { cast: false });
      const glow = new THREE.PointLight(col, 1.6, 4.5, 2); glow.position.copy(B2T([x, y - .6, z])); scene.add(glow);
      anchor(spec.name || 'sign', [x, y, z]);
    },
    // PENDANT LAMP: a hanging lamp that really lights the room (a warm or cool pool on the floor and the cast)
    pendant_lamp: (x, y, rot, spec = {}) => {
      const z = spec.z ?? 2.6, col = spec.color || '#ffd9a0';
      cyl('pendant_cord', 'metal', .01, 3.2 - z, [x, y, z + .25], '#231218', { seg: 6 });
      cyl('pendant_shade', 'metal', .26, .22, [x, y, z + .05], spec.shade || '#2f3a46', { seg: 18, r2: .06 });
      flat('pendant_globe', 'lamp', new THREE.SphereGeometry(.09, 12, 8), '#fff4d6', [x, y, z + .04]);
      const L = new THREE.PointLight(col, spec.power ?? 3.2, 6.5, 1.6); L.position.copy(B2T([x, y, z - .05])); scene.add(L);
    },
    poster: (x, y, rot, spec = {}) => {
      const z = spec.z ?? 1.6, c = spec.color || P.accent;
      box('poster_frame', 'wood', .7, .04, .95, [x, y, z - .47], P.trim, { cast: false });
      box('poster_paper', 'paper', .6, .02, .85, [x, y - .03, z - .42], '#f3e6c8', { cast: false });
      box('poster_band', 'paper', .6, .025, .22, [x, y - .04, z + .1], c, { cast: false });
      box('poster_line', 'paper', .44, .025, .04, [x, y - .04, z - .2], '#5a4a3a', { cast: false });
    },
    wall_shelf: (x, y, rot, spec = {}) => {
      const z = spec.z ?? 1.5;
      box('wall_shelf', 'wood', 1.3, .26, .05, [x, y, z], P.wood, { cast: false });
      for (let k = 0; k < 5; k++) { const c = [P.accent, P.cloth, '#e2b13c', P.metal, '#f3efe6'][k]; if (k % 2) box('shelf_box', 'paper', .16, .16, .18, [x - .5 + k * .25, y, z + .05], c); else cyl('shelf_jar', 'glass', .06, .2, [x - .5 + k * .25, y, z + .05], c, { seg: 10 }); }
    },
    pipes: (x, y, rot, spec = {}) => {
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, spec.len ?? 6, 10), toon(k === 1 ? '#b87333' : '#6d7b8a')); m.rotation.z = Math.PI / 2; m.position.copy(B2T([x, y, (spec.z ?? 2.7) - k * .14])); add(m, 'pipe', 'metal', { cast: false }); }
    },
    tiles: (x, y, rot, spec = {}) => {     // a checker floor (Rick's bathrooms, kitchens and labs)
      const n = spec.n ?? 10, s = spec.s ?? .6, a = spec.a || '#e9e6df', b = spec.b || '#2b2b30';
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) flat('tile', 'stone', new THREE.PlaneGeometry(s, s), b, [x + (i - n / 2 + .5) * s, y + (j - n / 2 + .5) * s, .013], { rot: [-Math.PI / 2, 0, 0] });
      flat('tile_base', 'stone', new THREE.PlaneGeometry(n * s, n * s), a, [x, y, .011], { rot: [-Math.PI / 2, 0, 0] });
    },

    // 2026-12 places from real stories (a 19th-century hospital): the ward, the dissection room, the lecture theatre,
    // the hospital's front and the graveyard. Each is one big readable thing behind the cast.
    autopsy_table: (x, y, rot, spec = {}) => {     // a stone slab with a body under a sheet, a tray of instruments
      const nm = spec.name || 'autopsy_table';
      box('slab_leg', 'stone', .5, .5, .8, [x, y, 0], '#8c8f90', { mat: 'plaster' });
      box('slab_top', 'stone', 2.1, .9, .12, [x, y, .8], '#b9bcbc', { mat: 'plaster' });
      box('body_sheet', 'cloth', 1.75, .62, .2, [x, y, .92], '#eeeae0');
      const head = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), toon('#eeeae0')); head.position.copy(B2T([x - .82, y, 1.08])); add(head, 'body_head', 'cloth');
      box('tray', 'metal', .5, .32, .03, [x + 1.35, y - .2, .95], '#c9ced3', { mat: 'metal' });
      cyl('tray_leg', 'metal', .03, .95, [x + 1.35, y - .2, 0], '#8a8f94', { seg: 8 });
      for (let k = 0; k < 4; k++) box('instrument', 'metal', .03, .22, .012, [x + 1.2 + k * .1, y - .2, .985], '#e2e6ea', { mat: 'metal' });
      box('bucket', 'metal', .3, .3, .36, [x - 1.3, y - .3, 0], '#6d7b8a', { mat: 'metal' });
      anchor(nm, [x, y - .5, 1.0]);
    },
    tiers: (x, y, rot, spec = {}) => {            // a lecture theatre: benches rising in rows behind the cast
      const rows = spec.rows ?? 4, w = spec.w ?? 9;
      for (let k = 0; k < rows; k++) {
        box('tier_step', 'wood', w, .9, .45 * (k + 1), [x, y + k * .9, 0], k % 2 ? P.wood : P.wood2, { mat: 'plywood', cast: false });
        box('tier_rail', 'wood', w, .08, .5, [x, y + k * .9 - .4, .45 * (k + 1)], P.trim, { cast: false });
      }
      anchor('tiers', [x, y, 1.2]);
    },
    lectern: (x, y, rot) => {
      box('lectern_post', 'wood', .2, .2, 1.0, [x, y, 0], P.trim);
      box('lectern_top', 'wood', .7, .5, .08, [x, y, 1.0], P.wood, { rot: rot || 0 });
      box('lectern_book', 'paper', .5, .35, .04, [x, y, 1.08], '#7a2b26');
      anchor('lectern', [x, y - .4, 1.1]);
    },
    screen: (x, y, rot) => {                      // a ward's cloth screen between beds
      for (let k = 0; k < 3; k++) {
        box('screen_frame', 'metal', .04, .04, 1.7, [x - .6 + k * .6, y, 0], '#b8bec4', { mat: 'metal' });
        if (k < 2) box('screen_cloth', 'cloth', .56, .02, 1.3, [x - .3 + k * .6, y, .3], '#e9efe8', { cast: false });
      }
    },
    tall_window: (x, y, rot, spec = {}) => {       // a tall arched hospital window that throws daylight in
      box('twin_frame', 'wood', 1.3, .1, 2.6, [x, y, 1.0], '#3a2c22', { cast: false });
      flat('twin_light', 'lamp', new THREE.PlaneGeometry(1.1, 2.4), spec.color || '#eaf3ff', [x, y - .07, 2.3], { opacity: .8 });
      box('twin_bar', 'wood', .06, .12, 2.6, [x, y - .08, 1.0], '#3a2c22', { cast: false });
      const L = new THREE.PointLight(spec.color || '#eaf3ff', 2.2, 7, 1.6); L.position.copy(B2T([x, y - 1.2, 2.4])); scene.add(L);
    },
    facade: (x, y, rot, spec = {}) => {            // a long hospital front: two storeys of windows, columns, a big gate
      const w = spec.w ?? 18, h = 7.5, c = spec.color || '#e3d6bd';
      box('building_body_front', 'plaster', w, 3, h, [x, y + 1.5, 0], c, { cast: false });
      box('facade_cornice', 'stone', w + .4, .5, .35, [x, y - .1, h - .4], '#cdbfa4', { cast: false });
      box('facade_base', 'stone', w, .2, .9, [x, y - .05, 0], '#a99d88', { cast: false });
      for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
        const wx = x - w / 2 + 1.3 + i * (w - 2.6) / 7;
        if (Math.abs(wx - x) < 1.6 && j === 0) continue;
        box('facade_window_frame', 'wood', 1.0, .08, 1.6, [wx, y - .05, 1.6 + j * 2.7], '#5a4a3a', { cast: false });
        flat('facade_window', 'lamp', new THREE.PlaneGeometry(.85, 1.45), (i + j) % 3 ? '#cfe0ee' : '#ffe2a6', [wx, y - .11, 2.4 + j * 2.7]);
      }
      for (const sx of [-1.5, 1.5]) cyl('facade_column', 'stone', .26, 4.2, [x + sx, y - .5, 0], '#efe6d2', { seg: 16 });
      box('facade_pediment', 'stone', 3.8, .7, .5, [x, y - .5, 4.2], '#efe6d2');
      box('gate_dark', 'wood', 2.0, .1, 3.0, [x, y - .07, 0], '#2a2118', { cast: false });
      for (const sx of [-2.2, -.8, .8, 2.2]) box('stairs', 'stone', 5.2 - Math.abs(sx), .5, .14, [x, y - .7 - Math.abs(sx) * .25, 0], '#b8ad98', { cast: false });
      anchor('facade', [x, y - 1, 2.0]);
      anchor('door', [x, y - .6, 0]);
    },
    tombstone: (x, y, rot, spec = {}) => {
      const t = spec.type ?? 0;
      if (t === 1) { box('cross_post', 'stone', .14, .14, 1.3, [x, y, 0], '#8c8c88'); box('cross_bar', 'stone', .6, .14, .14, [x, y, .95], '#8c8c88'); }
      else { box('tomb_slab', 'stone', .7, .18, .95, [x, y, 0], '#9a9a94'); const top = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .18, 16, 1, false, 0, Math.PI), surface('tomb', 'stone', '#9a9a94', {}) || toon('#9a9a94')); top.rotation.set(Math.PI / 2, 0, Math.PI / 2); top.position.copy(B2T([x, y, .95])); add(top, 'tomb_top', 'stone'); }
      box('tomb_mound', 'ground', .8, 1.6, .12, [x, y - .9, 0], '#5d4a36', { cast: false });
    },
    iron_fence: (x, y, rot, spec = {}) => {
      const w = spec.w ?? 10;
      for (let k = 0; k <= w * 4; k++) cyl('fence_bar', 'metal', .02, 1.5, [x - w / 2 + k * .25, y, 0], '#1e2228', { seg: 6, cast: false });
      for (const z of [.3, 1.3]) box('fence_rail_iron', 'metal', w, .04, .05, [x, y, z], '#1e2228', { cast: false });
    },
    fence: (x, y) => {
      for (let k = 0; k < 6; k++) box('fence_post', 'wood', .1, .1, .9, [x - 2.5 + k, y, 0], P.trim, { cast: false });
      box('fence_rail', 'wood', 5.2, .08, .12, [x, y, .55], P.trim, { cast: false });
      anchor('fence', [x, y - .5, .5]);
    },


    // ---- airfield and war room (2026-12): a WW2 bomber full of bullet holes, a tower, a hangar; the hole map
    // ---- Napoleonic war (2026-12): cannons, a camp, a winter march, the emperor's tent; preserved food
    cannon: (x, y, rot = 0, spec = {}) => {     // a field gun on a wooden carriage, barrel toward the enemy (+y); returns its barrel for recoil
      const g = new THREE.Group(); g.position.copy(B2T([x, y, 0])); g.rotation.y = rot;
      const wood = toon(spec.wood || '#6a4a2e'), iron = toon('#2a2a2c'), bronze = toon('#8a6a3a');
      const trail = new THREE.Mesh(new THREE.BoxGeometry(.32, .22, 2.2), wood); trail.position.set(0, .4, 1.0); trail.rotation.x = -.28; g.add(trail);
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(.5, .45, .9), wood); cheek.position.set(0, .78, -.1); g.add(cheek);
      for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.6, .06, 8, 24), wood); w.rotation.y = Math.PI / 2; w.position.set(sx * .42, .62, -.05); g.add(w);
        const tyre = new THREE.Mesh(new THREE.TorusGeometry(.62, .03, 6, 24), iron); tyre.rotation.y = Math.PI / 2; tyre.position.copy(w.position); g.add(tyre);
        for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.16, .05), wood); sp.position.copy(w.position); sp.rotation.x = k * Math.PI / 6; g.add(sp); }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .14, 10), iron); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); g.add(hub); }
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .9, 8), iron); axle.rotation.z = Math.PI / 2; axle.position.set(0, .62, -.05); g.add(axle);
      const barrel = new THREE.Group(); barrel.position.set(0, 1.04, -.1); g.add(barrel);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(.13, .2, 1.9, 16), bronze); tube.rotation.x = Math.PI / 2; tube.position.z = -.75; barrel.add(tube);
      for (const zz of [-1.65, -.3, .15]) { const r = new THREE.Mesh(new THREE.TorusGeometry(zz < -1 ? .15 : .21, .035, 6, 16), bronze); r.position.z = zz; barrel.add(r); }
      const knob = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), bronze); knob.position.z = .28; barrel.add(knob);
      barrel.rotation.x = .08; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      add(g, 'cannon', 'wood');
      for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), iron); const r = k < 3 ? 0 : k < 5 ? 1 : 2, i = k < 3 ? k : k < 5 ? k - 3 : 0; b.position.copy(B2T([x + 1.0 + (i - (2 - r) / 2) * .2, y + .6, .1 + r * .17])); add(b, 'cannonball', 'metal'); }
      return { g, barrel, muzzle: () => { const v = new THREE.Vector3(0, 0, -1.75); return barrel.localToWorld(v); } };
    },
    musket_stack: (x, y) => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.7, 6), toon('#4a3222')); m.position.copy(B2T([x + Math.cos(a) * .22, y + Math.sin(a) * .22, .8])); m.rotation.set(Math.sin(a) * .22, 0, -Math.cos(a) * .22); add(m, 'musket', 'wood');
        const bay = new THREE.Mesh(new THREE.ConeGeometry(.015, .35, 4), toon('#c9ccd0')); bay.position.copy(B2T([x + Math.cos(a) * .04, y + Math.sin(a) * .04, 1.78])); add(bay, 'bayonet', 'metal'); } },
    army_tent: (x, y, rot = 0, spec = {}) => { const c = spec.color || '#e9e2cc', w = spec.w ?? 2.6, l = spec.l ?? 3.0, h = spec.h ?? 2.0;
      const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }), toon(c)); m.position.copy(B2T([x, y + l / 2, 0])); m.rotation.y = rot; add(m, 'army_tent', 'cloth');
      const door = new THREE.Mesh(new THREE.ShapeGeometry((() => { const d = new THREE.Shape(); d.moveTo(-w * .22, 0); d.lineTo(0, h * .78); d.lineTo(w * .22, 0); return d; })()), new THREE.MeshBasicMaterial({ color: '#2a241c' })); door.position.copy(B2T([x, y - l / 2 - .01, 0])); door.rotation.y = rot; add(door, 'tent_door', 'set', { cast: false });
      for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.4, 4), toon('#8a7a5a')); st.position.copy(B2T([x + sx * (w / 2 + .45), y - l / 2 + .2, .5])); st.rotation.z = sx * .9; add(st, 'tent_rope', 'cloth'); } },
    barrel: (x, y, rot, spec = {}) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .8, 14), toon(spec.color || '#7a5432')); m.scale.set(1, 1, 1); m.position.copy(B2T([x, y, .4])); add(m, 'barrel', 'wood');
      for (const zz of [.15, .65]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.305, .025, 6, 18), toon('#2e2e2e')); r.rotation.x = Math.PI / 2; r.position.copy(B2T([x, y, zz])); add(r, 'barrel_hoop', 'metal'); } },
    cook_pot: (x, y) => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.5, 5), toon('#4a3222')); m.position.copy(B2T([x + Math.cos(a) * .32, y + Math.sin(a) * .32, .68])); m.rotation.set(Math.sin(a) * .3, 0, -Math.cos(a) * .3); add(m, 'tripod_leg', 'wood'); }
      const pot = new THREE.Mesh(new THREE.SphereGeometry(.28, 14, 10, 0, Math.PI * 2, Math.PI * .35, Math.PI * .65), toon('#2a2a2a')); pot.position.copy(B2T([x, y, .72])); add(pot, 'cook_pot', 'metal');
      makers.campfire(x, y); anchor('fire', [x, y, .5]); },
    bare_tree: (x, y, rot, spec = {}) => { const c = toon(spec.color || '#3a2e26'), h = spec.h ?? 4.2; const t = new THREE.Mesh(new THREE.CylinderGeometry(.08, .2, h, 7), c); t.position.copy(B2T([x, y, h / 2])); add(t, 'bare_tree', 'wood');
      for (let k = 0; k < 7; k++) { const a = rnd(k + x * 7, 0, Math.PI * 2), z = h * (.45 + k * .07), b = new THREE.Mesh(new THREE.CylinderGeometry(.02, .06, 1.4 - k * .12, 5), c); b.position.copy(B2T([x + Math.cos(a) * .45, y + Math.sin(a) * .45, z + .35])); b.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); add(b, 'bare_branch', 'wood'); } },
    broken_cart: (x, y) => { const wood = '#5a4030'; const bed = new THREE.Mesh(new THREE.BoxGeometry(1.4, .12, 2.4), toon(wood)); bed.position.copy(B2T([x, y, .45])); bed.rotation.set(0, .3, .25); add(bed, 'cart_bed', 'wood');
      for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(.08, .45, 2.4), toon(wood)); side.position.copy(B2T([x + sx * .7, y, .7])); side.rotation.set(0, .3, .25); add(side, 'cart_side', 'wood'); }
      const w = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 8, 20), toon(wood)); w.position.copy(B2T([x + 1.1, y - .6, .08])); w.rotation.x = Math.PI / 2; add(w, 'cart_wheel_fallen', 'wood');
      const w2 = new THREE.Mesh(new THREE.TorusGeometry(.5, .06, 8, 20), toon(wood)); w2.position.copy(B2T([x - .8, y + .4, .5])); w2.rotation.y = Math.PI / 2 + .3; add(w2, 'cart_wheel', 'wood'); },
    tricolor: (x, y, rot, spec = {}) => { const h = spec.h ?? 3.2; cyl('flag_pole', 'wood', .035, h, [x, y, 0], '#5a4030', { seg: 6 }); const g = new THREE.Group();
      ['#2a4a9a', '#f2f0ea', '#c8322c'].forEach((c, i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(.4, .8, 4, 1), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); p.position.set(.2 + i * .4, 0, 0); g.add(p); });
      const eagle = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), toon('#d9b24a')); eagle.position.set(0, .48, 0); g.add(eagle);
      g.position.copy(B2T([x, y, h - .45])); g.rotation.y = rot || 0; add(g, 'tricolor_flag', 'cloth', { cast: false }); return g; },
    candle: (x, y, rot, spec = {}) => { const z = spec.z ?? .86; cyl('candle', 'set', .03, .22, [x, y, z], '#f2ead2', { seg: 8 }); flat('candle_flame', 'lamp', new THREE.SphereGeometry(.03, 8, 6).scale(1, 1.8, 1), '#ffd27a', [x, y, z + .27]);
      const L = new THREE.PointLight('#ffb560', spec.power ?? 1.6, 5, 1.8); L.position.copy(B2T([x, y, z + .4])); scene.add(L); return L; },
    camp_bed: (x, y) => { box('camp_bed', 'wood', .9, 2.0, .42, [x, y, 0], '#5a4030'); box('camp_blanket', 'cloth', .86, 1.6, .08, [x, y + .15, .42], '#2a3a6a', { cast: false }); box('camp_pillow', 'cloth', .6, .3, .1, [x, y - .8, .42], '#efe6cf', { cast: false }); },
    boiling_bottles: (x, y, rot, spec = {}) => {   // Appert's method: champagne bottles, corked and wired, boiling in a big copper pot
      const z = spec.z ?? .86, nm = spec.name || 'boiling_bottles';
      cyl('copper_pot', 'metal', .32, .36, [x, y, z], '#b8733a', { seg: 22, r2: .34 });
      flat('pot_water', 'set', new THREE.CircleGeometry(.31, 22), '#9fc6cf', [x, y, z + .33], { rot: [-Math.PI / 2, 0, 0], opacity: .85 });
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + .3, bx = x + Math.cos(a) * .17, by = y + Math.sin(a) * .17;
        cyl('champagne_bottle', 'set', .05, .3, [bx, by, z + .12], '#2f4a2a', { seg: 10 }); cyl('bottle_neck', 'set', .022, .14, [bx, by, z + .42], '#2f4a2a', { seg: 8, r2: .02 });
        cyl('bottle_cork', 'set', .024, .05, [bx, by, z + .56], '#c9a070', { seg: 8 }); flat('cork_wax', 'set', new THREE.SphereGeometry(.03, 8, 6), '#a8262a', [bx, by, z + .6]); }
      for (let k = 0; k < 3; k++) { cyl('champagne_bottle', 'set', .05, .3, [x + .5 + k * .13, y - .1, z], '#2f4a2a', { seg: 10 }); cyl('bottle_neck', 'set', .022, .14, [x + .5 + k * .13, y - .1, z + .3], '#2f4a2a', { seg: 8 }); cyl('bottle_cork', 'set', .024, .05, [x + .5 + k * .13, y - .1, z + .44], '#c9a070', { seg: 8 }); }
      anchor(nm, [x, y, z + .3]);
    },
    tin_cans: (x, y, rot, spec = {}) => {   // a pyramid of hand-made tin cans, soldered lids, paper labels
      const z = spec.z ?? .86, nm = spec.name || 'tin_cans'; let k = 0;
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { const cx = x + (i - (2 - r) / 2) * .17, cz = z + r * .19;
        cyl('tin_can', 'metal', .08, .18, [cx, y, cz], '#b9bcc0', { seg: 16 }); cyl('can_label', 'set', .082, .1, [cx, y, cz + .04], ['#c8322c', '#2a4a9a', '#d9b24a'][k++ % 3], { seg: 16, toon: true }); }
      anchor(nm, [x, y, z + .25]);
    },
    can_bayonet: (x, y, rot, spec = {}) => {   // no can opener yet: a can stabbed open with a bayonet
      const z = spec.z ?? .86, nm = spec.name || 'can_bayonet';
      cyl('tin_can', 'metal', .1, .22, [x, y, z], '#b9bcc0', { seg: 16 }); cyl('can_label', 'set', .102, .12, [x, y, z + .05], '#c8322c', { seg: 16, toon: true });
      const b = new THREE.Mesh(new THREE.ConeGeometry(.02, .5, 4), toon('#d9dce0')); b.position.copy(B2T([x + .05, y, z + .42])); b.rotation.z = -.5; add(b, 'bayonet_blade', 'metal');
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .14, 8), toon('#5a5a5a')); sock.position.copy(B2T([x + .2, y, z + .66])); sock.rotation.z = -.5; add(sock, 'bayonet_socket', 'metal');
      for (let k = 0; k < 5; k++) flat('can_splash', 'set', new THREE.SphereGeometry(.025, 6, 5), '#8a3a2a', [x + rnd(k + 77, -.2, .2), y + rnd(k + 78, -.15, .15), z + .01]);
      anchor(nm, [x, y, z + .18]);
    },
    bomber: (x, y, rot, spec = {}) => {   // a B-17-like heavy bomber: fuselage along Y (nose toward the camera), wings along X; holes everywhere but the engines
      const L = spec.len ?? 9.6, z0 = spec.z ?? 1.9, H = spec.holes !== false, gear = spec.gear !== false, span = spec.span ?? 17, wy = 3.3;
      const OD = new THREE.Color(spec.color || '#6c7456'), GR = new THREE.Color('#9a9d94'), GLASS = '#b9d3df', FRAME = '#2b2e2a', hole = '#121212';
      const P2T = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);   // geometry built in plan coords (x, y fwd->tail, z up) -> three
      const mat = (col, o = {}) => { const m = toon(col); if (o.vc) { m.color.set('#ffffff'); m.vertexColors = true; } if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; } return m; };
      const mk = (geo, name, col, at = [0, 0, 0], o = {}) => { geo.applyMatrix4(P2T); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mat(col, o)); m.position.copy(B2T([x + at[0], y + at[1], z0 + at[2]])); return add(m, name, o.role || 'metal', { cast: o.cast ?? true }); };
      const twoTone = (geo, zc = 0) => { const p = geo.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const col = p.getZ(i) < zc ? GR : OD; c.push(col.r, col.g, col.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return geo; };
      const raise = yy => Math.max(0, yy - 5.6) * .09;          // the rear fuselage sweeps up to the tail
      const PROF = [[0, 0], [.03, .3], [.15, .5], [.45, .65], [.95, .74], [1.6, .8], [3, .82], [4.8, .8], [6, .72], [7.3, .55], [8.5, .36], [9.3, .2], [L, 0]];
      const rf = yy => { for (let i = 1; i < PROF.length; i++) if (yy <= PROF[i][0]) { const [a, ra] = PROF[i - 1], [b, rb] = PROF[i]; return ra + (rb - ra) * (yy - a) / (b - a); } return 0; };
      const lathe = (pts, seg = 28) => { const g = new THREE.LatheGeometry(pts.map(([yy, r]) => new THREE.Vector2(Math.max(r, .001), yy)), seg); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i); p.setXYZ(i, p.getX(i), yy, p.getZ(i) + raise(yy)); } return g; };
      // ---- fuselage: a smooth body, glazed nose, panel rings
      mk(twoTone(lathe(PROF.filter(p => p[0] >= .95)), -.3), 'bomber_fuselage', '#ffffff', [0, 0, 0], { vc: true });
      mk(lathe(PROF.filter(p => p[0] <= .95), 20), 'bomber_nose_glass', GLASS);
      for (const yy of [.42, .75]) mk(new THREE.TorusGeometry(rf(yy) + .01, .022, 6, 24).rotateX(Math.PI / 2), 'bomber_nose_frame', FRAME, [0, yy, 0], { cast: false });
      for (const yy of [1.7, 3.6, 5.0, 6.6, 7.9]) mk(new THREE.TorusGeometry(rf(yy) + .006, .012, 5, 30).rotateX(Math.PI / 2), 'bomber_panel_line', '#4a5040', [0, yy, raise(yy)], { cast: false });
      mk(new THREE.CylinderGeometry(.035, .035, .7, 6).rotateX(Math.PI / 2), 'bomber_nose_gun', FRAME, [.18, -.1, -.12]);
      // ---- cockpit: a stepped canopy with framing
      mk(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(.5, .85, .36), 'bomber_cockpit_glass', GLASS, [0, 2.05, .66]);
      for (const xx of [-.26, 0, .26]) mk(new THREE.BoxGeometry(.03, 1.5, .03), 'bomber_cockpit_frame', FRAME, [xx, 2.05, .66 + .33 * Math.sqrt(1 - (xx / .5) ** 2)], { cast: false });
      mk(new THREE.TorusGeometry(.5, .022, 6, 24, Math.PI).scale(1, 1, .72), 'bomber_cockpit_frame', FRAME, [0, 1.75, .66], { cast: false });
      // ---- turrets and guns: top turret, ball turret, waist windows, tail gunner
      mk(new THREE.SphereGeometry(.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'bomber_top_turret', GLASS, [0, 2.95, .74]);
      for (const sx of [-.09, .09]) mk(new THREE.CylinderGeometry(.03, .03, .9, 6).rotateX(Math.PI / 2), 'bomber_turret_gun', FRAME, [sx, 3.35, .98]);
      mk(new THREE.SphereGeometry(.42, 16, 12), 'bomber_ball_turret', '#4c5048', [0, 5.3, -.72]);
      mk(new THREE.CircleGeometry(.2, 14).rotateX(Math.PI / 2), 'bomber_ball_glass', GLASS, [0, 4.87, -.72], { cast: false });
      for (const sx of [-.1, .1]) mk(new THREE.CylinderGeometry(.03, .03, .9, 6).rotateX(Math.PI / 2), 'bomber_ball_gun', FRAME, [sx, 4.6, -.85]);
      for (const sx of [-1, 1]) { const r = rf(6.2) + .01; mk(new THREE.BoxGeometry(.04, .65, .36), 'bomber_waist_window', '#1c2024', [sx * r * .97, 6.2, .1 + raise(6.2)], { cast: false });
        mk(new THREE.CylinderGeometry(.028, .028, .8, 6).rotateZ(Math.PI / 2), 'bomber_waist_gun', FRAME, [sx * (r + .35), 6.2, .15 + raise(6.2)]); }
      mk(new THREE.BoxGeometry(.36, .5, .36), 'bomber_tail_gunner', GLASS, [0, L - .25, raise(L - .25) - .05]);
      for (const sx of [-.08, .08]) mk(new THREE.CylinderGeometry(.028, .028, .7, 6).rotateX(Math.PI / 2), 'bomber_tail_gun', FRAME, [sx, L + .2, raise(L) - .08]);
      // ---- wings: tapered, rounded tips, slight dihedral; olive top, grey underside
      const ws = span / 2, wz = -.32, dih = .05;
      const wing = new THREE.Shape(); wing.moveTo(-ws, wy - .5); wing.lineTo(-.8, wy - 1.45); wing.lineTo(.8, wy - 1.45); wing.lineTo(ws, wy - .5); wing.quadraticCurveTo(ws + .35, wy - .05, ws, wy + .4); wing.lineTo(.8, wy + 1.6); wing.lineTo(-.8, wy + 1.6); wing.lineTo(-ws, wy + .4); wing.quadraticCurveTo(-ws - .35, wy - .05, -ws, wy - .5);
      const wg = new THREE.ExtrudeGeometry(wing, { depth: .2, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 2, curveSegments: 8 });
      { const p = wg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.abs(p.getX(i)) * dih); }
      mk(twoTone(wg, Math.abs(0) + .08), 'bomber_wing', '#ffffff', [0, 0, wz], { vc: true });
      const wingTop = xx => wz + .25 + Math.abs(xx) * dih, le = xx => { const a = Math.min(1, Math.abs(xx) / ws); return [wy - 1.45 + .95 * a, wy + 1.6 - 1.2 * a]; };
      for (const sx of [-1, 1]) { mk(new THREE.BoxGeometry(ws * .45, .9, .02), 'bomber_aileron_line', '#4a5040', [sx * ws * .7, wy + .05 + .0, wingTop(ws * .7) + .002], { cast: false }); }
      // ---- engines: long nacelles ahead of the wing, dark cowling ring, spinner, three paddle blades
      const engines = [-span * .3, -span * .14, span * .14, span * .3];
      for (const ex of engines) {
        const ez = wz + .1 + Math.abs(ex) * dih;
        mk(twoTone(lathe([[-2.25, .3], [-2.15, .4], [-1.6, .42], [-.4, .38], [.6, .3], [1.4, .1], [1.6, 0]], 18).translate(0, wy, 0), -.05), 'bomber_engine', '#ffffff', [ex, 0, ez], { vc: true });
        mk(new THREE.TorusGeometry(.38, .07, 8, 22).rotateX(Math.PI / 2), 'bomber_engine_cowl', '#2f332c', [ex, wy - 2.2, ez]);
        mk(new THREE.CircleGeometry(.33, 18).rotateX(Math.PI / 2), 'bomber_engine_intake', '#1a1c1a', [ex, wy - 2.24, ez], { cast: false });
        mk(new THREE.CylinderGeometry(.06, .06, .5, 6).rotateX(Math.PI / 2), 'bomber_exhaust', '#3a3026', [ex + .3, wy - 1.2, ez - .3]);
        mk(new THREE.ConeGeometry(.15, .38, 12).rotateX(Math.PI / 2), 'bomber_spinner', '#3a3c38', [ex, wy - 2.45, ez]);
        const prop = new THREE.Group(); prop.position.copy(B2T([x + ex, y + wy - 2.4, z0 + ez]));
        for (let k = 0; k < 3; k++) { const b = new THREE.Shape(); b.moveTo(-.07, .12); b.lineTo(.07, .12); b.lineTo(.09, .85); b.quadraticCurveTo(0, 1.02, -.09, .85); b.closePath();
          const bmat = toon('#1e2022'); if (spec.blur) { bmat.transparent = true; bmat.opacity = .5; bmat.depthWrite = false; } const bm = new THREE.Mesh(new THREE.ExtrudeGeometry(b, { depth: .025, bevelEnabled: false }), bmat); bm.rotation.z = k * 2.094; bm.castShadow = true; prop.add(bm);
          const tip = new THREE.Mesh(new THREE.PlaneGeometry(.18, .1), new THREE.MeshBasicMaterial({ color: '#d9b928', side: THREE.DoubleSide })); tip.position.set(0, .93, .03); const tg = new THREE.Group(); tg.add(tip); tg.rotation.z = k * 2.094; prop.add(tg); }
        if (spec.blur) prop.add(new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), new THREE.MeshBasicMaterial({ color: '#cfd4d0', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })));
        add(prop, 'bomber_propeller', 'metal', { cast: true });
      }
      // ---- tail: the tall curved fin with its long dorsal fillet, tapered stabilisers
      const fin = new THREE.Shape(); fin.moveTo(L - 4.8, .62); fin.lineTo(L - 2.1, 1.0); fin.quadraticCurveTo(L - 1.3, 1.7, L - 1.0, 2.6); fin.quadraticCurveTo(L - .7, 3.05, L - .25, 2.95); fin.quadraticCurveTo(L + .1, 2.6, L - .02, 1.6); fin.lineTo(L - .15, .5); fin.lineTo(L - 4.8, .4);
      const fg = new THREE.ExtrudeGeometry(fin, { depth: .12, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1, curveSegments: 10 });
      { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i); p.setXYZ(i, c - .06, a, b); } }
      mk(fg, 'bomber_tail_fin', OD.getStyle());
      mk(new THREE.BoxGeometry(.15, .025, 2.0), 'bomber_rudder_line', '#4a5040', [0, L - .55, 1.9], { cast: false });
      const stab = new THREE.Shape(); stab.moveTo(-2.8, L - 1.1); stab.lineTo(-.3, L - 2.1); stab.lineTo(.3, L - 2.1); stab.lineTo(2.8, L - 1.1); stab.quadraticCurveTo(3.0, L - .75, 2.75, L - .45); stab.lineTo(.3, L - .3); stab.lineTo(-.3, L - .3); stab.lineTo(-2.75, L - .45); stab.quadraticCurveTo(-3.0, L - .75, -2.8, L - 1.1);
      mk(twoTone(new THREE.ExtrudeGeometry(stab, { depth: .1, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1 }), .05), 'bomber_tail_wing', '#ffffff', [0, 0, raise(L - 1) + .05], { vc: true });
      // ---- markings: stars on the wing and both sides, a white tail letter
      const star = r => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .4 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return new THREE.ShapeGeometry(s); };
      const insignia = (at, rot, sc = 1) => { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CircleGeometry(.42 * sc, 24), new THREE.MeshBasicMaterial({ color: '#2a3f78', side: THREE.DoubleSide }));
        for (const sx of [-1, 1]) { const bar = new THREE.Mesh(new THREE.PlaneGeometry(.42 * sc, .2 * sc), new THREE.MeshBasicMaterial({ color: '#e9e6da', side: THREE.DoubleSide })); bar.position.set(sx * .58 * sc, 0, -.002); g.add(bar); }
        const st = new THREE.Mesh(star(.4 * sc), new THREE.MeshBasicMaterial({ color: '#e9e6da', side: THREE.DoubleSide })); st.position.z = .002; g.add(d, st); g.position.copy(B2T([x + at[0], y + at[1], z0 + at[2]])); g.rotation.set(...rot); add(g, 'bomber_star_roundel', 'set', { cast: false }); };
      insignia([-ws * .62, wy + .05, wingTop(ws * .62) + .01], [-Math.PI / 2, 0, 0]);
      for (const sx of [-1, 1]) insignia([sx * (rf(7.0) + .02), 7.0, raise(7.0) + .02], [0, sx * Math.PI / 2, 0], .75);
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g2 = cv.getContext('2d'); g2.fillStyle = '#e9e6da'; g2.beginPath(); g2.moveTo(128, 18); g2.lineTo(238, 228); g2.lineTo(18, 228); g2.closePath(); g2.fill(); g2.fillStyle = '#20242a'; g2.font = 'bold 120px Arial'; g2.textAlign = 'center'; g2.fillText('K', 128, 205);
      const tex = new THREE.CanvasTexture(cv); for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.FrontSide })); m.position.copy(B2T([x + sx * .1, y + L - .95, z0 + 2.05])); m.rotation.y = sx * Math.PI / 2; add(m, 'bomber_tail_letter', 'set', { cast: false }); }
      // ---- landing gear (on the ground only): main wheels under the inner nacelles, a tail wheel
      if (gear) { for (const ex of [engines[1], engines[2]]) { const ez = wz + .1 + Math.abs(ex) * dih;
          cyl('bomber_gear_leg', 'metal', .07, z0 + ez - .6, [x + ex, y + wy - .9, .55], '#3a3a3a', { seg: 8 });
          const w = new THREE.Mesh(new THREE.TorusGeometry(.38, .17, 10, 22), toon('#1c1c1c')); w.rotation.y = Math.PI / 2; w.position.copy(B2T([x + ex, y + wy - .9, .55])); add(w, 'bomber_wheel', 'rubber');
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .2, 14), toon('#8a8c86')); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); add(hub, 'bomber_wheel_hub', 'metal'); }
        cyl('bomber_gear_leg', 'metal', .05, z0 + raise(L - 1.6) - .5, [x, y + L - 1.6, .22], '#3a3a3a', { seg: 8 });
        const tw = new THREE.Mesh(new THREE.TorusGeometry(.15, .07, 8, 16), toon('#1c1c1c')); tw.rotation.y = Math.PI / 2; tw.position.copy(B2T([x, y + L - 1.6, .22])); add(tw, 'bomber_wheel', 'rubber'); }
      // ---- bullet holes: on the wings, the body and the tail, never on an engine (that is the story)
      if (H) { let k = 0; const dot = (px, py, pz, s = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry((.07 + rnd(k++ + 900, 0, .05)) * s, 8, 6), new THREE.MeshBasicMaterial({ color: hole })); m.position.copy(B2T([x + px, y + py, z0 + pz])); add(m, 'bullet_hole', 'set', { cast: false }); };
        for (let i = 0; i < 70; i++) { let px = rnd(i, -ws + .4, ws - .4); if (engines.some(ex => Math.abs(px - ex) < .6)) px += .8 * Math.sign(px || 1); if (Math.abs(px) > ws - .3) continue; const [a, b] = le(px); const py = rnd(i + 50, a + .25, b - .2); dot(px, py, wingTop(px)); }
        for (let i = 0; i < 42; i++) { const py = rnd(i + 200, 1.3, 8.6), a = rnd(i + 300, -1.7, 1.7), r = rf(py); if (Math.abs(py - 2.05) < .9 && Math.abs(a) < .7) continue; dot(Math.sin(a) * r, py, Math.cos(a) * r + raise(py)); }
        for (let i = 0; i < 14; i++) { const py = rnd(i + 410, L - 2.0, L - .5), pz = rnd(i + 420, 1.1, 2.4); for (const sx of [-.09, .09]) if (i % 2 || sx > 0) dot(sx, py, pz, .8); }
        for (let i = 0; i < 10; i++) { const px = rnd(i + 450, -2.4, 2.4); if (Math.abs(px) < .4) continue; dot(px, rnd(i + 460, L - 1.6, L - .6), raise(L - 1) + .2, .8); }
      }
      anchor('bomber', [x + engines[2], y + wy - 1.4, z0]);
      anchor('engine', [x + engines[2], y + wy - 1.4, z0]);
    },
    control_tower: (x, y) => { box('tower_body', 'plaster', 3.2, 3.2, 4.4, [x, y, 0], '#d9d2bf', { cast: false });
      box('tower_cab', 'metal', 3.6, 3.6, .2, [x, y, 4.4], '#4a4a4a'); flat('tower_glass', 'lamp', new THREE.PlaneGeometry(3.0, 1.0), '#ffe9a8', [x, y - 1.62, 5.1], { opacity: .85 });
      box('tower_roof', 'metal', 3.8, 3.8, .2, [x, y, 5.7], '#4a4a4a'); cyl('tower_mast', 'metal', .04, 1.6, [x + 1.2, y, 5.9], '#3a3a3a', { seg: 6 }); },
    hangar: (x, y, rot, spec = {}) => { const r = spec.r ?? 4.2, len = spec.len ?? 9; const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 24, 1, false, 0, Math.PI), toon('#8a8f86')); m.rotation.set(0, 0, Math.PI / 2); m.rotation.y = 0;
      m.position.copy(B2T([x, y, 0])); m.rotation.set(Math.PI / 2, Math.PI / 2, 0); add(m, 'hangar_roof', 'metal'); box('hangar_dark_door', 'wood', len * .0 + r * 1.6, .1, r * .8, [x, y - len / 2 + .05, 0], '#1e1f22', { cast: false }); },
    sandbags: (x, y, rot, spec = {}) => { const n = spec.n ?? 6; for (let r = 0; r < 3; r++) for (let k = 0; k < n - r; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), toon(k % 2 ? '#b8a57a' : '#a8956a')); m.scale.set(1.5, .9, .55); m.position.copy(B2T([x + (k - (n - r - 1) / 2) * .78, y, .15 + r * .3])); add(m, 'sandbag', 'cloth'); } },
    fuel_drums: (x, y) => { for (const [dx, dy, c] of [[0, 0, '#8a3a2a'], [.65, .1, '#4a5a3a'], [.3, .6, '#8a3a2a'], [-.6, .3, '#4a5a3a']]) cyl('fuel_drum', 'metal', .28, .9, [x + dx, y + dy, 0], c, { seg: 14 }); },
    windsock: (x, y) => { cyl('windsock_pole', 'metal', .04, 3.2, [x, y, 0], '#d9d9d9', { seg: 6 }); const m = new THREE.Mesh(new THREE.CylinderGeometry(.22, .1, 1.1, 10, 1, true), toon('#e8742a')); m.rotation.z = Math.PI / 2 - .25; m.position.copy(B2T([x + .6, y, 3.0])); add(m, 'windsock', 'cloth'); },
    runway_lights: (x, y, rot, spec = {}) => { const n = spec.n ?? 12, len = spec.len ?? 26; for (let k = 0; k < n; k++) { const px = x - len / 2 + k * len / (n - 1); flat('runway_light_globe', 'lamp', new THREE.SphereGeometry(.09, 8, 6), '#ffd27a', [px, y, .1]); }
      if (spec.lit) for (const px of [x - len / 3, x + len / 3]) { const L = new THREE.PointLight('#ffc070', 4, 9, 1.6); L.position.copy(B2T([px, y, .6])); scene.add(L); } },
    searchlight: (x, y, rot, spec = {}) => { box('searchlight_base', 'metal', .7, .7, .5, [x, y, 0], '#3a3f36'); const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }));
      beam.position.copy(B2T([x + (spec.lean ?? .3) * 6, y + 3, 7.4])); beam.rotation.set(-.35, 0, -(spec.lean ?? .3)); add(beam, 'searchlight_beam', 'lamp', { cast: false }); },
    hole_map: (x, y, rot, spec = {}) => {   // the hole chart: a plane seen from above, red dots on wings, body and tail; the engines clean
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; const g = cv.getContext('2d');
      g.fillStyle = '#efe6cc'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = '#c9bc98'; g.lineWidth = 2; for (let i = 0; i < 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 640); g.stroke(); } for (let i = 0; i < 640; i += 64) { g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
      g.fillStyle = '#6a7462'; g.strokeStyle = '#2a2a2a'; g.lineWidth = 6;
      const shape = () => { g.beginPath(); g.ellipse(512, 330, 46, 270, 0, 0, Math.PI * 2); g.moveTo(120, 280); g.lineTo(904, 280); g.lineTo(904, 350); g.lineTo(120, 350); g.closePath();
        g.moveTo(390, 540); g.lineTo(634, 540); g.lineTo(634, 580); g.lineTo(390, 580); g.closePath(); };
      shape(); g.fill(); shape(); g.stroke();
      const eng = [230, 370, 654, 794]; g.fillStyle = '#4a5246'; for (const ex of eng) { g.beginPath(); g.ellipse(ex, 270, 26, 56, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
      g.fillStyle = '#d42a2a'; let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let i = 0; i < 90; i++) { let px = 130 + r() * 764, py = 286 + r() * 58; if (eng.some(ex => Math.abs(px - ex) < 34)) continue; g.beginPath(); g.arc(px, py, 7, 0, Math.PI * 2); g.fill(); }
      for (let i = 0; i < 50; i++) { const py = 130 + r() * 380, px = 512 + (r() - .5) * 60; g.beginPath(); g.arc(px, py, 7, 0, Math.PI * 2); g.fill(); }
      for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(400 + r() * 224, 548 + r() * 26, 7, 0, Math.PI * 2); g.fill(); }
      if (spec.circles) { g.strokeStyle = '#1a5ad4'; g.lineWidth = 9; for (const ex of eng) { g.beginPath(); g.arc(ex, 270, 66, 0, Math.PI * 2); g.stroke(); } }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const w = spec.w ?? 3.6, h = w * 640 / 1024, z = spec.z ?? 1.0;
      box('map_board_frame', 'wood', w + .2, .08, h + .2, [x, y, z - .1], '#4a3626', { cast: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.position.copy(B2T([x, y - .06, z + h / 2 - .1])); add(m, 'hole_map_face', 'lamp', { cast: false });
      anchor('map', [x, y - .5, z + h / 2]);
    },
    map_table: (x, y) => { box('map_table', 'wood', 2.6, 1.5, .8, [x, y, 0], '#5a3e28'); box('map_table_felt', 'cloth', 2.4, 1.3, .03, [x, y, .8], '#3f5a3a', { cast: false });
      for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.07, .3, 3), toon(k % 2 ? '#2f4a8a' : '#8a2a2a')); m.rotation.x = Math.PI / 2; m.position.copy(B2T([x + rnd(k + 70, -1, 1), y + rnd(k + 80, -.5, .5), .88])); add(m, 'plane_token', 'set'); } },
    // ---- palace (2026-12): a throne room
    column: (x, y, rot, spec = {}) => {
      const h = spec.h ?? 4.8;
      box('column_base', 'stone', .8, .8, .3, [x, y, 0], '#d9cfb8');
      cyl('column_shaft', 'stone', .26, h - .6, [x, y, .3], spec.color || '#efe6d2', { seg: 18 });
      box('column_cap', 'stone', .8, .8, .3, [x, y, h - .3], '#d9cfb8');
      cyl('column_gold_ring', 'metal', .3, .08, [x, y, h - .45], '#d8a93a', { seg: 18, mat: 'metal' });
    },
    throne: (x, y, rot, spec = {}) => {
      box('dais', 'stone', 3.2, 1.8, .3, [x, y, 0], '#8a2a2a');
      box('dais_step', 'stone', 3.4, .5, .15, [x, y - 1.1, 0], '#9a3a32');
      box('throne_seat', 'wood', .9, .8, .5, [x, y + .2, .3], '#8a1f2a');
      box('throne_back', 'wood', 1.0, .18, 1.9, [x, y + .55, .3], '#8a1f2a');
      box('throne_gold_frame', 'metal', 1.12, .14, .16, [x, y + .58, 2.2], '#d8a93a', { mat: 'metal' });
      for (const sx of [-.5, .5]) { box('throne_gold_arm', 'metal', .1, .8, .45, [x + sx, y + .2, .8], '#d8a93a', { mat: 'metal' }); cyl('throne_gold_knob', 'metal', .08, .14, [x + sx, y + .58, 2.2], '#f2c94c', { seg: 10 }); }
      anchor('throne', [x, y, 1.2]);
    },
    carpet_runner: (x, y, rot, spec = {}) => {
      box('carpet_runner', 'cloth', spec.w ?? 1.7, spec.d ?? 6, .02, [x, y, 0], '#9a1f2a', { cast: false });
      for (const sx of [-1, 1]) box('carpet_gold_edge', 'cloth', .08, spec.d ?? 6, .025, [x + sx * ((spec.w ?? 1.7) / 2 - .1), y, 0], '#d8a93a', { cast: false });
    },
    banner: (x, y, rot, spec = {}) => {
      const z = spec.z ?? 2.2, c = spec.color || '#2a3f8a';
      box('banner_rod', 'metal', 1.2, .06, .06, [x, y, z + 1.6], '#d8a93a', { mat: 'metal' });
      flat('banner_cloth', 'cloth', new THREE.PlaneGeometry(1.0, 1.9), c, [x, y - .05, z + .65], { rot: [0, 0, 0] });
      flat('banner_emblem', 'cloth', new THREE.CircleGeometry(.24, 18), '#f2c94c', [x, y - .07, z + .85], { rot: [0, 0, 0] });
      for (const k of [-1, 0, 1]) flat('banner_lily', 'cloth', new THREE.CircleGeometry(.06, 8), '#f2c94c', [x + k * .25, y - .07, z + .1], { rot: [0, 0, 0] });
    },
    chandelier: (x, y, rot, spec = {}) => {
      const z = spec.z ?? 3.8;
      cyl('chand_chain', 'metal', .01, 5.2 - z, [x, y, z + .3], '#3a2a1a', { seg: 6 });
      const r = new THREE.Mesh(new THREE.TorusGeometry(.5, .04, 8, 24), toon('#d8a93a')); r.rotation.x = Math.PI / 2; r.position.copy(B2T([x, y, z])); add(r, 'chand_ring', 'metal');
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cyl('chand_candle', 'set', .03, .18, [x + Math.cos(a) * .5, y + Math.sin(a) * .5, z], '#fff6e0', { seg: 8 });
        flat('chand_flame_globe', 'lamp', new THREE.SphereGeometry(.035, 8, 6), '#ffd27a', [x + Math.cos(a) * .5, y + Math.sin(a) * .5, z + .23]); }
      const L = new THREE.PointLight('#ffd9a0', spec.power ?? 4, 9, 1.4); L.position.copy(B2T([x, y, z - .2])); scene.add(L);
    },
    // ---- prison
    bars: (x, y, rot, spec = {}) => {
      const w = spec.w ?? 3, h = spec.h ?? 2.8;
      for (let k = 0; k <= Math.round(w / .22); k++) cyl('bar', 'metal', .025, h, [x - w / 2 + k * .22, y, 0], '#3a3a40', { seg: 6, mat: 'metal' });
      for (const z of [.1, h * .55, h - .1]) box('bar_rail', 'metal', w + .1, .06, .07, [x, y, z], '#2e2e34', { mat: 'metal' });
    },
    cell_window: (x, y, rot, spec = {}) => {
      const z = spec.z ?? 2.1;
      box('cellwin_dark', 'stone', .8, .1, .6, [x, y, z], '#1a1a24', { cast: false });
      flat('cellwin_moon_light', 'lamp', new THREE.PlaneGeometry(.7, .5), spec.color || '#b9d0ff', [x, y - .07, z + .3], { opacity: .7 });
      for (let k = 0; k < 4; k++) cyl('cellwin_bar', 'metal', .02, .6, [x - .27 + k * .18, y - .1, z], '#2e2e34', { seg: 6 });
      const L = new THREE.SpotLight(spec.color || '#b9d0ff', 6, 8, .5, .6, 1.2); L.position.copy(B2T([x, y - .2, z + .3])); L.target.position.copy(B2T([x + .4, y - 2.6, 0])); scene.add(L); scene.add(L.target);
    },
    straw: (x, y) => { for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.35 + rnd(k, 0, .2), .16, 6), toon(k % 2 ? '#c9a84a' : '#b8933a')); m.position.copy(B2T([x + rnd(k + 9, -.7, .7), y + rnd(k + 3, -.5, .5), .07])); add(m, 'straw', 'cloth'); } },
    bucket: (x, y) => { cyl('bucket', 'wood', .18, .32, [x, y, 0], '#6a4a2a', { seg: 14, r2: .22 }); cyl('bucket_band', 'metal', .2, .04, [x, y, .2], '#3a3a40', { seg: 14 }); },
    chains: (x, y, rot, spec = {}) => { for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 6, 10), toon('#4a4a52')); r.rotation.y = k % 2 ? Math.PI / 2 : 0; r.position.copy(B2T([x, y, (spec.z ?? 1.9) - k * .085])); add(r, 'chain_link', 'metal'); } },
    // ---- village and potato field
    cottage: (x, y, rot, spec = {}) => {
      const w = spec.w ?? 4, d = 3, h = 2.4, c = spec.color || '#e6dcc4';
      box('cottage_wall', 'plaster', w, d, h, [x, y, 0], c, { cast: true });
      for (const sx of [-1, 1]) box('cottage_beam', 'wood', .14, .1, h, [x + sx * (w / 2 - .1), y - d / 2 - .02, 0], '#4a3424', { cast: false });
      box('cottage_beam_h', 'wood', w, .1, .14, [x, y - d / 2 - .02, h * .55], '#4a3424', { cast: false });
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(.01, d * .85, w + .5, 3), toon(spec.roof || '#b8933a')); roof.rotation.z = Math.PI / 2; roof.rotation.y = 0; roof.position.copy(B2T([x, y, h + .62])); add(roof, 'cottage_roof_thatch', 'cloth');
      box('cottage_door', 'wood', .8, .1, 1.7, [x + w * .2, y - d / 2 - .05, 0], '#4a3424', { cast: false });
      flat('cottage_window_light', 'lamp', new THREE.PlaneGeometry(.6, .5), spec.light || '#ffe0a0', [x - w * .22, y - d / 2 - .07, 1.45], { opacity: .85 });
      cyl('cottage_chimney', 'stone', .2, 1.0, [x - w * .3, y + .3, h + .5], '#8a7a6a', { seg: 8 });
    },
    well: (x, y) => { cyl('well_ring', 'stone', .75, .8, [x, y, 0], '#9a8e7e', { seg: 16 }); for (const sx of [-.65, .65]) box('well_post', 'wood', .1, .1, 1.6, [x + sx, y, .8], '#5a3e28');
      box('well_beam', 'wood', 1.5, .1, .1, [x, y, 2.35], '#5a3e28'); const rf = new THREE.Mesh(new THREE.ConeGeometry(1.0, .7, 4), toon('#7a4a2a')); rf.rotation.y = Math.PI / 4; rf.position.copy(B2T([x, y, 2.75])); add(rf, 'well_roof', 'wood'); anchor('well', [x, y, .9]); },
    haystack: (x, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon('#d6b45a')); m.scale.set(1, 1.3, 1); m.position.copy(B2T([x, y, 0])); add(m, 'haystack', 'cloth'); },
    pig: (x, y, rot, spec = {}) => {   // a small pink pig: body, head, snout, ears, legs
      const c = '#f2a8b0', d = spec.dir ?? 1;
      const b = new THREE.Mesh(new THREE.SphereGeometry(.32, 14, 10), toon(c)); b.scale.set(1.5, .95, 1); b.position.copy(B2T([x, y, .38])); add(b, 'pig_body', 'set');
      const h = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), toon(c)); h.position.copy(B2T([x + d * .48, y - .02, .5])); add(h, 'pig_head', 'set');
      cyl('pig_snout', 'set', .08, .08, [x + d * .66, y - .02, .44], '#e88a96', { seg: 10 });
      for (const sy of [-.1, .1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(.07, .14, 4), toon('#e88a96')); e.position.copy(B2T([x + d * .46, y + sy, .72])); add(e, 'pig_ear', 'set'); }
      for (const [lx, ly] of [[-.28, -.14], [-.28, .14], [.24, -.14], [.24, .14]]) cyl('pig_leg', 'set', .045, .22, [x + lx, y + ly, 0], c, { seg: 6 });
    },
    trough: (x, y) => { box('trough', 'wood', 1.4, .5, .35, [x, y, 0], '#6a4a2a'); box('trough_slop', 'cloth', 1.25, .36, .02, [x, y, .3], '#8a7a4a'); },
    potato_rows: (x, y, rot, spec = {}) => {   // rows of potato plants: dark soil ridges, leafy bushes, little purple flowers
      const rows = spec.rows ?? 6, len = spec.len ?? 14, gap = spec.gap ?? 1.1;
      for (let r = 0; r < rows; r++) { const yy = y + r * gap;
        box('soil_ridge', 'ground', len, .55, .18, [x, yy, 0], '#5a4030', { cast: false, mat: 'gravel' });
        for (let k = 0; k < Math.round(len / .9); k++) { const px = x - len / 2 + .45 + k * .9 + rnd(r * 31 + k, -.15, .15);
          const m = new THREE.Mesh(new THREE.SphereGeometry(.32, 8, 6), toon(k % 3 ? '#4f8a3a' : '#5f9a42')); m.scale.set(1, .7, 1); m.position.copy(B2T([px, yy, .32])); add(m, 'potato_bush', 'foliage');
          if ((k + r) % 2 === 0) flat('potato_flower', 'foliage', new THREE.CircleGeometry(.06, 6), '#b07ad8', [px + .1, yy - .2, .52], { rot: [-.6, 0, 0] }); } }
      anchor('field', [x, y + 1.2, .4]);
    },
    potato_pile: (x, y) => { for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.09 + rnd(k, 0, .04), 8, 6), toon(k % 2 ? '#b8894a' : '#a6783e')); m.scale.set(1.3, 1, .9); m.position.copy(B2T([x + rnd(k + 1, -.4, .4), y + rnd(k + 2, -.3, .3), .08 + (k > 9 ? .12 : 0)])); add(m, 'potato', 'set'); } },
    sack: (x, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), toon('#b89a6a')); m.scale.set(1, 1, 1.4); m.position.copy(B2T([x, y, .42])); add(m, 'potato_sack', 'cloth'); cyl('sack_tie', 'cloth', .08, .1, [x, y, .82], '#8a6a3a', { seg: 8 }); },
    spade: (x, y) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.3, 6), toon('#6a4a2a')); h.rotation.z = .25; h.position.copy(B2T([x, y, .75])); add(h, 'spade_handle', 'wood'); box('spade_blade', 'metal', .22, .04, .3, [x + .17, y, 0], '#7a7a80', { mat: 'metal' }); },
    sentry_tent: (x, y, rot, spec = {}) => { const c = spec.color || '#e8e2d0'; const t = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.0, 6), toon(c)); t.position.copy(B2T([x, y, 1.0])); add(t, 'tent', 'cloth');
      flat('tent_flag', 'cloth', new THREE.PlaneGeometry(.4, .25), '#2a3f8a', [x + .2, y, 2.2]); cyl('tent_pole', 'wood', .02, .5, [x, y, 1.95], '#5a3e28', { seg: 5 }); },
    campfire: (x, y) => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; box('fire_log', 'wood', .5, .1, .1, [x + Math.cos(a) * .15, y + Math.sin(a) * .15, .05], '#4a2e1a'); }
      flat('fire_flame_globe', 'lamp', new THREE.ConeGeometry(.22, .55, 8), '#ffb347', [x, y, .35]); const L = new THREE.PointLight('#ff9a3a', 5, 8, 1.5); L.position.copy(B2T([x, y, .8])); scene.add(L); anchor('fire', [x, y, .5]); },
    // LANTERN POST (ENV-DIRECTOR 2026-12): an 18th-century oil street lantern - a wooden post, an iron arm and a glazed box with a flame.
    // Period streets (layout.era < 1850) get these instead of the modern globe lamp posts.
    lantern_post: (x, y, rot, spec = {}) => { const h = spec.h ?? 2.6; cyl('lantern_pole', 'wood', .07, h, [x, y, 0], '#3a2c22', { seg: 8 });
      box('lantern_arm', 'metal', .5, .04, .04, [x + .22, y, h - .1], '#2a2a2e'); box('lantern_cap', 'metal', .26, .26, .06, [x + .45, y, h - .2], '#2a2a2e');
      box('lantern_glass', 'glass', .2, .2, .3, [x + .45, y, h - .5], '#ffe2a0', { opacity: .55 }); flat('lantern_flame_globe', 'lamp', new THREE.SphereGeometry(.05, 8, 6).scale(1, 1.6, 1), '#ffc46a', [x + .45, y, h - .36]);
      const L = new THREE.PointLight('#ffb866', spec.power ?? 3, 7, 1.6); L.position.copy(B2T([x + .45, y - .2, h - .4])); scene.add(L); anchor('lantern', [x, y, h - .4]); },
    torch_post: (x, y) => { cyl('torch_pole', 'wood', .04, 1.9, [x, y, 0], '#5a3e28', { seg: 6 }); flat('torch_flame_globe', 'lamp', new THREE.SphereGeometry(.1, 8, 6), '#ffb347', [x, y, 2.0]);
      const L = new THREE.PointLight('#ff9a3a', 3.5, 6, 1.6); L.position.copy(B2T([x, y, 2.0])); scene.add(L); },
  };

  const slots = [
    [-W * .30, D / 2 - 1.2, -0.35], [W * .30, D / 2 - 1.2, 0.35],
    [-W * .34, 2.0, Math.PI / 2], [W * .34, 2.0, -Math.PI / 2],
    [0, D / 2 - 1.1, 0], [0, 2.2, 0],
  ];
  let slotI = 0;
  for (const item of layout.furniture || defaultFurniture(kind)) {
    const spec = typeof item === 'string' ? { kind: item } : item;
    const s = slots[slotI % slots.length]; slotI++;
    const x = spec.at ? spec.at[0] : s[0];
    const y = spec.at ? spec.at[1] : s[1];
    const rot = spec.rot != null ? spec.rot : (spec.at ? 0 : s[2]);
    const fn = makers[spec.kind];
    if (fn) fn(x, y, rot, spec);
  }

  // ---------------------------------------------------------------- outdoors
  if (kind === 'field') {
    for (let k = 0; k < 6; k++) {
      const x = -W / 2 + 2 + k * 3.6, y = D / 2 - 2 + (k % 3) * 2.2;
      makers.tree(x, y);
    }
    makers.fence(0, D / 2 - .7);
    if (layout.camp) {          // tents, crates and a cannon: the field becomes a front line
      for (const [x, y, c] of [[-4.2, 4.2, '#5d6a3c'], [3.8, 4.6, '#6a6a48'], [-1.2, 6.2, '#55603a']]) {
        const t = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.8, 4), surface('tent', 'cloth', c, {}) || toon(c)); t.rotation.y = Math.PI / 4; t.position.copy(B2T([x, y, .9])); add(t, 'tent', 'cloth'); }
      for (let k = 0; k < 4; k++) box('ammo_crate', 'wood', .7, .5, .45, [2.1 + (k % 2) * .75, 2.9 + Math.floor(k / 2) * .55, (k > 1 ? .45 : 0)], '#6a5a3a', { mat: 'plywood' });
      box('cannon_carriage', 'wood', 1.2, .6, .4, [-2.6, 3.2, .45], '#4a3a2a');
      const b = new THREE.Mesh(new THREE.CylinderGeometry(.16, .22, 2.0, 14), surface('barrel', 'metal', '#2b2f36', {}) || toon('#2b2f36')); b.rotation.z = Math.PI / 2; b.rotation.y = .35; b.position.copy(B2T([-2.4, 3.1, .95])); add(b, 'cannon_barrel', 'metal');
      for (const sx of [-.55, .55]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .1, 16), toon('#5a3a2a')); w.rotation.x = Math.PI / 2; w.position.copy(B2T([-2.6 + sx * .2, 3.2 + sx, .45])); add(w, 'cannon_wheel', 'wood'); }
      anchor('camp', [-2.4, 2.8, .9]);
    }
    anchor('field', [0, 1.5, 0]);
    anchor('door', [W / 2 - 2, D / 2 - 2.5, 0]);
  }
  if (kind === 'street' && !E1910) {
    box('road', 'ground', W, 7, .12, [0, 1.5, 0], '#6f6f72', { cast: false, mat: 'gravel' });
    for (let k = 0; k < 3; k++) box('road_line', 'stone', 1.4, .12, .02, [-3 + k * 3, 1.5, .12], '#e8d9a8', { cast: false });
    for (let k = 0; k < 4; k++) {
      const x = -8 + k * 5.5, h = 4.5 + (k % 2);
      box('building_body', 'plaster', 4.2, 3.2, h, [x, D / 2 - 1, 0], k % 2 ? P.wall : '#d8c7a8', { cast: false });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) flat('building_window', 'lamp', new THREE.PlaneGeometry(.8, 1.0), j % 2 ? '#ffe6a8' : '#cfe4f2', [x - 1 + i * 2, D / 2 - 2.62, 2.2 + j * 1.1], { opacity: i ? .8 : 1 });
      box('building_door', 'wood', .9, .12, 1.9, [x + 1.3, D / 2 - 2.6, 0], '#3a2c22', { cast: false });
    }
    for (const x of [-4.6, 4.6]) {        // 2026-12: was -6, 0, 6 - the middle post stood between the lens and the cast
      if (layout.era && layout.era < 1850) { makers.lantern_post(x, .2, 0, {}); continue; }   // ENV-DIRECTOR: a period street has oil lanterns, not globes
      cyl('lamp_post', 'metal', .06, 2.6, [x, .2, 0], P.metal, { seg: 8 });
      flat('lamp_globe', 'lamp', new THREE.SphereGeometry(.17, 12, 8), '#ffeec0', [x, .2, 2.7]);
    }
    anchor('street', [0, 1.5, 0]);
    anchor('door', [4.2, D / 2 - 2.6, 0]);
  }
  if (kind === 'station' && !E1910) {
    box('platform', 'stone', 12, 5.5, .35, [0, 2, 0], '#b9a98a', { cast: false, mat: 'plaster' });
    for (const yy of [5.4, 6.3]) box('rail', 'metal', 24, .1, .12, [0, yy, .12], '#6a6a6e', { cast: false, mat: 'metal' });
    for (let k = 0; k < 9; k++) box('sleeper', 'wood', .22, 1.6, .12, [-8 + k * 2, 5.85, .06], '#5a4a3a', { cast: false });
    cyl('clock_post', 'metal', .06, 2.4, [-3, 3.4, 0], P.metal, { seg: 8 });
    cyl('clock_face', 'metal', .38, .08, [-3, 3.4, 2.42], '#f5f0e2', { seg: 18, cast: false });
    box('bench_seat', 'wood', 1.9, .45, .08, [3, 3.2, .5], '#8a6a48');
    for (const sx of [-.75, .75]) box('bench_leg', 'wood', .1, .4, .5, [3 + sx, 3.2, 0], '#7a5a3e');
    // a steam train on the far track: one big readable machine (2026-12, Rick's stations and roads have one)
    const tx = layout.trainX ?? -1.5, red = '#7a2b26';
    box('loco_body', 'metal', 5.2, 1.7, 1.9, [tx, 5.85, .55], '#2b2f36', { mat: 'metal' });
    cyl('loco_boiler', 'metal', .85, 3.6, [tx - .6, 5.85, 2.45], '#2b2f36', { seg: 20 });
    cyl('loco_chimney', 'metal', .22, .9, [tx - 2.0, 5.85, 2.45], '#1e2228', { seg: 12 });
    box('loco_cab', 'metal', 1.7, 1.8, 1.6, [tx + 1.8, 5.85, 2.45], red);
    flat('loco_cab_window_lens', 'lamp', new THREE.PlaneGeometry(.7, .6), '#ffe2a6', [tx + 1.8, 4.94, 3.2]);
    for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .2, 20), surface('wheel', 'metal', '#a8302a', {}) || toon('#a8302a')); w.rotation.x = Math.PI / 2; w.position.copy(B2T([tx - 2 + k * 1.3, 4.95, .55])); add(w, 'loco_wheel', 'metal'); }
    flat('loco_lamp_lens', 'lamp', new THREE.CircleGeometry(.2, 16), '#fff1c2', [tx - 2.65, 4.98, 1.9]);
    for (let c = 0; c < 2; c++) { box('wagon', 'wood', 4.2, 1.7, 2.2, [tx + 5.2 + c * 4.5, 5.85, .55], c ? '#4a5a3a' : '#5a3a2a');
      for (let k = 0; k < 3; k++) flat('wagon_window_lens', 'lamp', new THREE.PlaneGeometry(.6, .5), '#ffd98a', [tx + 3.9 + c * 4.5 + k * 1.3, 4.98, 2.0]); }
    anchor('train', [tx, 5.0, 1.6]);
    anchor('clock', [-3, 3.0, 1.4]);
    anchor('bench', [3, 2.8, .55]);
    anchor('door', [0, 4.6, 0]);
  }




  // ---------------------------------------------------------------- action in the air (2026-12): animated by the place's own clock
  const anims = [];                                  // fns (lt, t) called every frame with the time since this place came on screen
  const additive = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const soft = (col, op) => new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: op, depthWrite: false });
  const groupFrom = (i0, name, pivot = null, sc = 1) => { const g = new THREE.Group(); g.name = name; const moved = scene.children.slice(i0); for (const m of moved) { if (pivot) m.position.sub(pivot); g.add(m); } if (pivot) g.position.copy(pivot); g.scale.setScalar(sc); g.userData.home = g.position.clone(); scene.add(g); return g; };
  const ballistic = (seed) => (i, lo, hi) => rnd(seed * 97 + i, lo, hi);
  if (kind === 'sky') {
    const night = (ctx.place && ctx.place.light) === 'night';
    // the cloud floor far below and cloud banks racing past at flight level
    const cloudMat = new THREE.MeshLambertMaterial({ color: night ? '#5a6688' : '#ffffff' });
    const floor = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), cloudMat, 260), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sv = new THREE.Vector3();
    for (let i = 0; i < 260; i++) { const r = rnd(i + 1, 4, 13); M.compose(B2T([rnd(i + 300, -140, 140), rnd(i + 600, -20, 260), -38 + rnd(i + 900, -4, 3)]), Q, Sv.set(r * 1.8, r * .7, r * 1.6)); floor.setMatrixAt(i, M); }
    floor.name = 'cloud_floor'; scene.add(floor);
    const banks = [];
    for (let k = 0; k < 9; k++) { const g = new THREE.Group(); for (let j = 0; j < 7; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), cloudMat); const r = rnd(k * 10 + j, 1.2, 2.6); m.scale.set(r * 1.5, r, r * 1.2); m.position.set(rnd(k * 20 + j, -3, 3), rnd(k * 30 + j, -.8, .8), rnd(k * 40 + j, -2, 2)); g.add(m); }
      g.scale.setScalar(.45); g.userData = { x: (k % 2 ? 1 : -1) * rnd(k + 50, 4.5, 10), z: rnd(k + 60, -3.5, 1.5), y0: rnd(k + 70, 0, 40) }; scene.add(g); banks.push(g); }
    anims.push(lt => { for (const g of banks) { const y = 30 - ((g.userData.y0 + lt * 7) % 40); g.position.copy(B2T([g.userData.x, y, g.userData.z])); } });
    // our bomber, banking and bobbing; its holes appear one by one when the layout says so
    const i0 = scene.children.length;
    makers.bomber(0, 0, 0, { z: 0, holes: true, gear: false, blur: true });
    const SC = .36, plane = groupFrom(i0, 'bomber_flying', B2T([0, 4.75, 0]), SC), holes = [];
    plane.position.copy(B2T([0, 3.2, 1.25])); plane.userData.home = plane.position.clone(); plane.rotation.order = 'YXZ'; const yaw = layout.yaw ?? .5;
    plane.traverse(o => { if (o.name.startsWith('bullet_hole')) holes.push(o); });
    holes.sort((a, b) => a.id - b.id); const hrank = holes.map((h, i) => ({ h, at: rnd(i + 5000, 0, 1) })).sort((a, b) => a.at - b.at);
    const props = []; for (const g of [plane]) g.traverse(o => { if (o.name.startsWith('bomber_propeller')) props.push(o); });
    const pivot = B2T([0, 5, .9]);
    // escorts in formation, far out (no holes, smaller in the haze)
    const escorts = [];
    for (const [ex, ey, ez] of (layout.formation ? [[-4.5, 7.5, 2.2], [4.2, 9, 1.4], [-8, 14, 3.2], [8.5, 16, 2.6], [0, 20, 4]] : [[-6, 11, 2.6], [6.5, 14, 1.6], [-11, 22, 3.8]])) { const j0 = scene.children.length; makers.bomber(0, 0, 0, { z: 0, holes: false, gear: false, blur: true }); const e = groupFrom(j0, 'bomber_escort', B2T([0, 4.75, 0]), SC); e.position.copy(B2T([ex, ey, ez])); e.userData.home = e.position.clone(); e.rotation.y = layout.yaw ?? .5; escorts.push(e); }
    // flak: a flash, then a black puff that grows and fades; tracers: hot streaks that zip past
    const flak = [];
    for (let k = 0; k < 16; k++) { const g = new THREE.Group(); const flash = new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 10), additive('#ffb04a', 1)); const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), soft(night ? '#14141a' : '#2a2a2e', .9));
      g.add(flash, puff); g.visible = false; scene.add(g); g.scale.setScalar(.45); flak.push({ g, flash, puff, t0: .3 + k * .45 + rnd(k + 70, 0, .35), p: [rnd(k + 80, -5, 5), rnd(k + 90, 4, 14), rnd(k + 100, -.5, 4)] }); }
    const tracers = [];
    for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1.4, 6), additive('#ffd27a', 1)); m.visible = false; scene.add(m); tracers.push({ m, t0: .2 + k * .37, a: rnd(k + 120, -1, 1), y: rnd(k + 130, 0, 9) }); }
    // a hit engine: fire at the cowling and a smoke trail streaming back
    const hit = !!layout.engineHit, smoke = [];
    const fire = new THREE.Group(); fire.visible = hit; plane.add(fire); const flames = [];
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.55 - k * .05, 3 + k * .6, 8), new THREE.MeshBasicMaterial({ color: k < 2 ? '#ffd23a' : k < 4 ? '#ff8a1a' : '#e8420e', transparent: true, opacity: .92, depthWrite: false, fog: false })); m.position.z = -.6 - k * .3; m.position.y = .5 + k * .15; m.renderOrder = 10 - k; m.position.x = (k % 2 ? .25 : -.25); fire.add(m); flames.push(m); }
    const fireL = new THREE.PointLight('#ff8a2a', hit ? 14 : 0, 8, 1.6); fire.add(fireL);
    fire.position.copy(B2T([-17 * .14, 3.3 - 2.0 - 4.75 + .8, .15]));
    if (hit) for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), soft('#3a3638', .75)); scene.add(m); smoke.push(m); }
    const showHoles = layout.holesGrow !== false;
    anims.push((lt, t) => {
      const sink = hit ? Math.min(1, lt / 5) : 0;
      plane.rotation.set(Math.sin(t * .9) * .03 - sink * .3, yaw, Math.sin(t * .6) * .06 + sink * .45); plane.position.copy(plane.userData.home); plane.position.y += Math.sin(t * 1.3) * .05 - sink * sink * 1.2;
      for (const b of props) b.rotation.z = t * 37;
      for (const e of escorts) e.traverse(o => { if (o.name.startsWith('bomber_propeller')) o.rotation.z = t * 37 + 1; });
      escorts.forEach((e, i) => { e.position.copy(e.userData.home); e.position.y += Math.sin(t * 1.1 + i) * .08; e.rotation.z = Math.sin(t * .7 + i) * .05; });
      if (showHoles && !layout.formation) hrank.forEach(({ h, at }) => { h.visible = lt > .4 + at * 4.2; });
      if (layout.formation) holes.forEach(h => { h.visible = false; });
      for (const fk of flak) { if (layout.formation) { fk.g.visible = false; continue; } const k = ((lt - fk.t0) % 7.2 + 7.2) % 7.2; fk.g.visible = lt > fk.t0 && k < 2.6; if (!fk.g.visible) continue;
        fk.g.position.copy(B2T(fk.p)); fk.flash.visible = k < .18; fk.flash.scale.setScalar(.6 + k * 6); const s = .5 + Math.min(1.6, k * 1.4); fk.puff.scale.set(s * 1.3, s, s * 1.2); fk.puff.material.opacity = Math.max(0, .9 - k * .32); }
      for (const tr of tracers) { if (layout.formation) { tr.m.visible = false; continue; } const k = ((lt - tr.t0) % 5.1 + 5.1) % 5.1; tr.m.visible = lt > tr.t0 && k < .35; if (!tr.m.visible) continue;
        const u = k / .35, x = -7 + 14 * u, y = 3 + tr.y * .6 + tr.a * 2 * u, z = 1.2 + tr.a - u * tr.a * .5; tr.m.position.copy(B2T([x, y, z])); tr.m.rotation.set(0, 0, Math.PI / 2 + tr.a * .25); }
      if (hit) { flames.forEach((m, i) => { m.rotation.x = -Math.PI / 2 + .75 + .1 * Math.sin(t * 7 + i); m.rotation.z = (i % 2 ? .25 : -.25); m.scale.set(1, .75 + .35 * Math.sin(t * 29 + i * 1.7) + .15 * Math.sin(t * 13 + i), 1); }); fireL.intensity = 3.5 + 1.5 * Math.sin(t * 23); const fw = new THREE.Vector3(), tw = new THREE.Vector3(); fire.getWorldPosition(fw); plane.localToWorld(tw.copy(B2T([-17 * .14, 3.3 - 2.1 - 4.75 + 12, -.1]))); tw.sub(fw).normalize();
        smoke.forEach((m, i) => { const a = ((lt * 2.2 + i * .25) % 10); m.position.copy(fw).addScaledVector(tw, a * .55); m.position.x += Math.sin(i * 2.3) * .05 * a; m.position.y += a * .06; m.scale.setScalar(.08 + a * .07); m.material.opacity = Math.max(0, .85 - a * .085); }); }
    });
    anchor('bomber', [0, 3.2, 1.25]); anchor('sky', [0, 3.2, 1.25]);
  }
  if (kind === 'gunner') {                            // inside the bomber's waist: ribs, a gun at an open window, and bullets punching through with beams of light
    const R0 = 2.6, len = 13, mat = new THREE.MeshLambertMaterial({ color: '#7d8670', side: THREE.BackSide });
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, len, 28, 1, true), mat); shell.rotation.x = Math.PI / 2; shell.position.copy(B2T([0, len / 2 - 2.2, 1.2])); add(shell, 'fuselage_shell', 'metal');
    box('cabin_floor', 'wood', 1.6, len, .1, [0, len / 2 - 2.2, -.1], '#6a5a40');
    for (let k = 0; k < 14; k++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(R0 - .05, .06, 6, 28), toon('#5f6854')); rib.position.copy(B2T([0, -2 + k * .85, 1.2])); add(rib, 'fuselage_rib', 'metal'); }
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) box('stringer', 'metal', .05, len, .05, [sx * (R0 - .1) * Math.cos(.4 + k * .45), len / 2 - 2.2, 1.2 + (R0 - .1) * Math.sin(.4 + k * .45)], '#5a6350');
    // the waist window: a bright square of sky with a heavy gun on its mount
    const wy = 2.6; flat('waist_window_sky', 'lamp', new THREE.PlaneGeometry(1.3, .9), (ctx.place && ctx.place.light) === 'night' ? '#2a3660' : '#bfe0ff', [-R0 + .15, wy, 1.6], { rot: [0, Math.PI / 2, 0] });
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, 1.6, 8), toon('#26282a')); gun.rotation.z = Math.PI / 2; gun.position.copy(B2T([-R0 + .7, wy, 1.45])); add(gun, 'waist_gun', 'metal');
    box('gun_body', 'metal', .5, .2, .25, [-R0 + 1.45, wy, 1.33], '#2e3032'); box('gun_mount', 'metal', .08, .08, .7, [-R0 + 1.5, wy, .7], '#3a3c3e');
    for (let k = 0; k < 3; k++) box('ammo_box', 'metal', .45, .3, .3, [R0 - .7, 1.4 + k * .5, 0], '#4f5a3a');
    for (let k = 0; k < 5; k++) box('oxygen_bottle', 'metal', .16, .16, .5, [R0 - .55, 3.6 + k * .25, .5], '#c9a227');
    const bulb = new THREE.PointLight('#ffcf8a', 2.2, 7, 1.6); bulb.position.copy(B2T([0, 1.5, 2.6])); scene.add(bulb);
    // bullets punch through the skin: a bright hole and a beam of daylight across the dusty cabin
    const shots = [];
    for (let k = 0; k < 18; k++) {
      const side = k % 2 ? 1 : -1, a = rnd(k + 10, .1, 1.1), y = rnd(k + 20, -.5, 6.5), hx = side * (R0 - .04) * Math.cos(a), hz = 1.2 + (R0 - .04) * Math.sin(a);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(.05, 10), new THREE.MeshBasicMaterial({ color: '#fffbe8', fog: false })); dot.position.copy(B2T([hx, y, hz])); dot.lookAt(B2T([0, y, 1.2])); dot.visible = false; scene.add(dot);
      const beamL = 4.2, beam = new THREE.Mesh(new THREE.CylinderGeometry(.015, .07, beamL, 8, 1, true), additive('#fff0c8', .14));
      const to = new THREE.Vector3(-hx * .9, rnd(k + 30, -1.2, 1.2), -1.0).normalize(); const from = B2T([hx, y, hz]); const dir3 = B2T([to.x, to.y, to.z]).sub(B2T([0, 0, 0])).normalize();
      beam.position.copy(from.clone().add(dir3.clone().multiplyScalar(beamL / 2))); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir3); beam.visible = false; scene.add(beam);
      const spark = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), additive('#ffd27a', 1)); spark.position.copy(from); spark.visible = false; scene.add(spark);
      shots.push({ dot, beam, spark, at: .5 + k * .32 + rnd(k + 40, 0, .2) });
    }
    anims.push((lt, t) => { for (const s2 of shots) { const on = lt > s2.at; s2.dot.visible = s2.beam.visible = on; const k = lt - s2.at; s2.spark.visible = on && k < .12; if (on) s2.beam.material.opacity = .1 + .04 * Math.sin(t * 3 + s2.at * 7); }
      bulb.intensity = 2.2 + Math.sin(t * 23) * .3 * (lt > .5 ? 1 : 0); });
    anchor('gun', [-R0 + 1.2, wy, 1.4]); anchor('gunner', [0, 2.6, 1.2]);
  }
  // ---------------------------------------------------------------- Napoleonic places (2026-12)
  const puffMat = (op = .8, col = '#e6e2da') => new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: op, depthWrite: false });
  if (kind === 'battlefield') {                    // cannons in battery firing toward the enemy, smoke, earth thrown up by shells, tricolours
    const guns = [[-2.7, 5.6, -.08], [3.0, 6.0, .08], [-6.6, 7.8, -.05], [6.8, 8.4, .05]].map(([gx, gy, r]) => makers.cannon(gx, gy, r));
    for (const [fx, fy] of [[-3.8, 8.5], [4.2, 9.2]]) { const fl = makers.tricolor(fx, fy, 0, { h: 3.4 }); anims.push((lt, t) => { fl.rotation.y = Math.sin(t * 2.2 + fx) * .25; fl.children.forEach((p, i) => { p.rotation.y = Math.sin(t * 4 + i) * .18; }); }); }
    makers.musket_stack(-3.6, 2.2); makers.barrel(3.4, 2.0); makers.barrel(3.9, 2.4, 0, { color: '#6a4a2e' }); makers.crate(-8.2, 4.8, 0);
    for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), puffMat(.35, '#cfcac0')); m.scale.set(4 + k % 3, 1.6, 2.5); m.position.copy(B2T([-18 + k * 6, 22 + (k % 2) * 4, 1.2])); add(m, 'battle_haze', 'set', { cast: false }); }
    guns.forEach((gun, gi) => {                     // fire in turn: flash, recoil, a cloud of white powder smoke that rolls forward
      const flash = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), additive('#ffe08a', 1)), puffs = [], flashL = new THREE.PointLight('#ffb050', 0, 12, 1.6); scene.add(flashL);
      scene.add(flash); for (let k = 0; k < 9; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), puffMat(.85)); p.visible = false; scene.add(p); puffs.push(p); }
      const period = 3.6, t0 = .4 + gi * .9, dir = new THREE.Vector3();
      anims.push(lt => { const k = ((lt - t0) % period + period) % period, on = lt > t0;
        gun.barrel.position.z = -.1 + (on && k < .3 ? .35 * (1 - k / .3) : 0); gun.g.updateMatrixWorld(true); const mz = gun.muzzle(); gun.g.getWorldDirection(dir);
        flash.visible = on && k < .1; flash.position.copy(mz).addScaledVector(dir, -.3); flash.scale.set(1 + k * 8, 1 + k * 8, 2 + k * 30); flash.lookAt(mz); flashL.position.copy(mz); flashL.intensity = on && k < .15 ? 30 * (1 - k / .15) : 0;
        puffs.forEach((p, i) => { const a = k - i * .03; p.visible = on && a > 0 && a < 3.2; if (!p.visible) return; const s = .25 + Math.min(1.1, a * .9) + i * .04;
          p.position.copy(mz).addScaledVector(dir, -(.3 + a * (1.4 + i * .12))); p.position.x += Math.sin(i * 2.1) * .5 * a; p.position.y += .2 * a + (i % 3) * .15 * a; p.scale.set(s, s * .85, s); p.material.opacity = Math.max(0, .85 - a * .26); }); }); });
    const spouts = [];                              // enemy shells landing far off: a flash and a fountain of earth
    for (let k = 0; k < 6; k++) { const g = new THREE.Group(); const fl = new THREE.Mesh(new THREE.SphereGeometry(.8, 10, 8), additive('#ffb04a', 1)); g.add(fl);
      const dirt = []; for (let i = 0; i < 10; i++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(.25, 0), toon('#5a4632')); g.add(d); dirt.push(d); }
      const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), puffMat(.7, '#5a5048')); g.add(sm);
      g.position.copy(B2T([rnd(k + 300, -14, 14), rnd(k + 310, 14, 24), 0])); g.visible = false; scene.add(g); spouts.push({ g, fl, dirt, sm, t0: 1 + k * 1.15 + rnd(k + 320, 0, .5) }); }
    anims.push(lt => { for (const s of spouts) { const k = ((lt - s.t0) % 6.9 + 6.9) % 6.9; s.g.visible = lt > s.t0 && k < 2.4; if (!s.g.visible) continue;
      s.fl.visible = k < .15; s.fl.scale.setScalar(1 + k * 8); s.dirt.forEach((d, i) => { const a = (i / 10) * Math.PI * 2, v = 3 + (i % 3); d.position.set(Math.cos(a) * k * 1.4, v * k - 4.9 * k * k, Math.sin(a) * k * 1.4); d.visible = d.position.y > -.2; });
      const s2 = .6 + k * 1.3; s.sm.scale.set(s2, s2 * 1.4, s2); s.sm.position.y = 1 + k * 1.2; s.sm.material.opacity = Math.max(0, .7 - k * .28); } });
    anchor('battlefield', [0, 3.0, 1.0]); anchor('cannon', [-2.7, 5.6, 1.0]);
  }
  if (kind === 'camp') {                           // the army's camp: rows of tents, a cooking fire with a pot, barrels, stacked muskets
    for (const [tx, ty, tr] of [[-7.4, 7.0, .1], [-3.2, 9.5, 0], [2.4, 10.2, -.05], [7.2, 7.8, -.1], [-10.5, 11.5, .05], [10.6, 12.0, 0]]) makers.army_tent(tx, ty, tr, {});
    makers.cook_pot(-2.6, 3.2); makers.barrel(3.2, 2.6); makers.barrel(3.8, 3.1); makers.crate(4.6, 2.4, 0); makers.musket_stack(5.8, 4.6); makers.musket_stack(-5.8, 4.4);
    makers.tricolor(0.2, 7.6, 0, { h: 3.6 });
    for (const [sx, sy] of [[-1.6, 2.6], [-3.6, 2.6]]) box('log_seat', 'wood', 1.2, .3, .3, [sx, sy, 0], '#5a4030');
    const steam = []; for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.18, 1), puffMat(.5, '#d8d4cc')); scene.add(p); steam.push(p); }
    anims.push(lt => steam.forEach((p, i) => { const a = (lt * .6 + i / 6) % 1; p.position.copy(B2T([-2.6 + Math.sin(i + lt) * .1 * a, 3.2, 1.0 + a * 1.8])); p.scale.setScalar(.6 + a * 1.6); p.material.opacity = .5 * (1 - a); }));
    anchor('camp', [0, 3.2, 1.0]);
  }
  if (kind === 'snowfield') {                      // the winter march: deep snow, bare trees, an abandoned cart and gun, snow falling sideways
    for (const [tx, ty] of [[-8, 6], [-11, 10], [9, 7.5], [12, 11], [-4.5, 13], [5, 14]]) makers.bare_tree(tx, ty, 0, { h: 4 + (tx % 3) });
    makers.broken_cart(5.6, 4.2); const g = makers.cannon(-6.5, 5.5, .6, {}); g.barrel.rotation.x = -.15;
    for (let k = 0; k < 8; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), toon('#eef2f6')); d.scale.set(1.2 + k % 3, .35, 1); d.position.copy(B2T([rnd(k + 500, -11, 11), rnd(k + 510, 1.5, 12), -.15])); add(d, 'snow_drift', 'set'); }
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, 1.6, 5), toon('#4a3222')); m.rotation.set(0, 0, Math.PI / 2 - .1); m.position.copy(B2T([rnd(k + 530, -4, 4), rnd(k + 540, .5, 3), .05])); add(m, 'dropped_musket', 'wood'); }
    makers.tricolor(-2.4, 9.5, 0, { h: 2.6 });
    const N = 2400, pos = new Float32Array(N * 3), seed = []; for (let i = 0; i < N; i++) seed.push([rnd(i + 700, -14, 14), rnd(i + 701, -3, 22), rnd(i + 702, 0, 8)]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: .07, transparent: true, opacity: .9, depthWrite: false })); snow.name = 'snowfall'; snow.userData.role = 'set'; scene.add(snow);
    anims.push((lt, t) => { for (let i = 0; i < N; i++) { const [sx, sy, sz] = seed[i], z = ((sz - t * 1.1) % 8 + 8) % 8, x = ((sx + t * 1.6 + Math.sin(t + i) * .2 + 14) % 28) - 14, v = B2T([x, sy, z]); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; } geo.attributes.position.needsUpdate = true; });
    anchor('snowfield', [0, 3.0, 1.0]);
  }
  if (kind === 'tent') {                           // the emperor's campaign tent: striped canvas walls and roof, a map table, candles, a camp bed
    const cv = toon('#e8dcc0'), st = toon('#b8443a'), H = 2.6, R = 3.9;
    const wallM = (w, h, at, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ color: '#e8dcc0', side: THREE.DoubleSide })); m.position.copy(B2T(at)); m.rotation.y = ry; add(m, 'tent_wall', 'cloth', { cast: false }); };
    wallM(W, H, [0, D / 2 - .2, H / 2], 0); wallM(D, H, [-W / 2 + .1, D / 2 - 1.4, H / 2], Math.PI / 2); wallM(D, H, [W / 2 - .1, D / 2 - 1.4, H / 2], Math.PI / 2);
    for (let k = 0; k < 9; k++) { const sx = -W / 2 + .5 + k * (W - 1) / 8; box('tent_stripe', 'cloth', .35, .02, H, [sx, D / 2 - .25, 0], '#b8443a', { cast: false }); }
    { const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(0, 1.6); s.lineTo(W / 2, 0); s.lineTo(-W / 2, 0); const rg = new THREE.ExtrudeGeometry(s, { depth: D + .4, bevelEnabled: false });
      const roof = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: '#d8ccae', side: THREE.BackSide })); roof.position.copy(B2T([0, D - 1.2, H])); add(roof, 'tent_roof', 'cloth', { cast: false }); }
    cyl('tent_pole', 'wood', .07, R + .3, [0, D / 2 - 1.8, 0], '#6a4a2e', { seg: 8 });
    box('tent_rug', 'cloth', 4.2, 3.0, .02, [0, 2.4, 0], '#7a2a2a', { cast: false }); box('rug_border', 'cloth', 4.0, 2.8, .021, [0, 2.4, 0], '#b8933a', { cast: false }); box('rug_center', 'cloth', 3.7, 2.5, .022, [0, 2.4, 0], '#7a2a2a', { cast: false });
    makers.map_table(-2.4, 3.2); makers.candle(-2.0, 3.0, 0, { z: .83, power: 2.2 }); makers.candle(-3.2, 3.4, 0, { z: .83, power: 1.6 });
    makers.camp_bed(W / 2 - 1.0, 3.8); makers.tricolor(W / 2 - .6, D / 2 - .7, 0, { h: 2.4 });
    box('travel_chest', 'wood', .9, .55, .55, [2.2, D / 2 - .7, 0], '#5a3a22'); box('chest_band', 'metal', .92, .57, .06, [2.2, D / 2 - .7, .3], '#b8933a');
    const lamp = new THREE.PointLight('#ffc070', 3.2, 9, 1.6); lamp.position.copy(B2T([0, 2.4, 2.4])); scene.add(lamp); flat('lantern_glow', 'lamp', new THREE.SphereGeometry(.12, 10, 8), '#ffd890', [0, 2.4, 2.45]);
    anchor('tent', [0, 3.0, 1.0]); anchor('map', [-2.4, 3.2, .9]);
  }
  if (kind === 'airfield') {                       // a WW2 bomber base: the bomber on the apron, a tower, a hangar, sandbags
    box('apron', 'apron', W, 9, .06, [0, 6.5, 0], '#a7a49a', { cast: false, mat: 'gravel' });
    box('runway', 'apron', W, 3.2, .07, [0, 13.5, 0], '#b3afa4', { cast: false, mat: 'gravel' });
    for (let k = 0; k < 9; k++) box('runway_stripe', 'set', 1.4, .2, .02, [-W / 2 + 2 + k * 3.2, 13.5, .07], '#e8e6dc', { cast: false });
    makers.bomber(layout.bomberX ?? -3.6, 3.4, 0, { holes: layout.holes !== false });
    makers.control_tower(9.5, 12.5); makers.hangar(-10.5, 11, 0, {}); makers.windsock(6.2, 10.5);
    makers.sandbags(5.4, 2.4, 0, { n: 5 }); makers.fuel_drums(7.6, 3.6);
    makers.runway_lights(0, 11.8, 0, { lit: !!layout.night });
    if (layout.night) { makers.searchlight(-6, 12, 0, { lean: .35 }); makers.searchlight(7, 12.5, 0, { lean: -.3 }); }
    anchor('airfield', [0, 3.0, 1.0]);
  }
  if (kind === 'warroom') {                        // generals' map room: the hole chart on the wall, a map table, lamps
    makers.hole_map(0, D / 2 - .2, 0, { w: 4.4, z: .95, circles: !!layout.circles });
    makers.map_table(-2.6, 2.6);
    for (const sx of [-1, 1]) { box('flag_pole', 'metal', .05, .05, 2.4, [sx * 3.6, D / 2 - .4, 0], '#b8a24a'); flat('flag_cloth', 'cloth', new THREE.PlaneGeometry(.9, .6), sx < 0 ? '#2f4a8a' : '#8a2a2a', [sx * 3.6 + .47, D / 2 - .42, 2.05]); }
    for (const sx of [-1.8, 1.8]) { cyl('pendant_cord', 'metal', .01, .8, [sx, 2.2, 2.4], '#2a2a2a', { seg: 4 }); const sh = new THREE.Mesh(new THREE.ConeGeometry(.35, .3, 16, 1, true), toon('#3f5a3a')); sh.position.copy(B2T([sx, 2.2, 2.35])); add(sh, 'pendant_shade', 'metal'); const L = new THREE.PointLight('#ffd9a0', 3, 6, 1.6); L.position.copy(B2T([sx, 2.2, 2.1])); scene.add(L); }
  }
  if (kind === 'palace') {                         // a throne room: dais and throne, columns, banners, a red carpet, chandeliers
    for (const sx of [-1, 1]) { for (const yy of [.6, 2.6, 4.4]) makers.column(sx * (W / 2 - 1.1), yy, 0); }
    makers.banner(-2.8, D / 2 - .2, 0, {}); makers.banner(2.8, D / 2 - .2, 0, { color: '#8a1f2a' });
    for (const sx of [-1, 1]) makers.tall_window(sx * 4.6, D / 2 - .2, 0, { color: '#fff1d6' });
    anchor('palace', [0, 3.6, 1.2]);
  }
  if (kind === 'prison') {
    makers.bars(1.6, 1.0, 0, { w: 3.0 }); makers.cell_window(-.8, D / 2 - .2, 0, {}); makers.chains(-W / 2 + .3, 2.2, 0, {});
    anchor('cell', [0, 2.2, .8]);
  }
  if (kind === 'village') {                        // cottages with thatched roofs, a well, a haystack, a pig pen
    makers.cottage(-6.2, 6.4, 0, {}); makers.cottage(0.4, 8.6, 0, { w: 5, color: '#d8ccb0', roof: '#a8833a' }); makers.cottage(6.8, 6.8, 0, { color: '#ead9c0' });
    makers.well(-3.0, 3.4); makers.haystack(5.6, 3.6);
    for (let k = 0; k < 5; k++) box('pen_post', 'wood', .1, .1, .8, [1.6 + k * .9, 2.6, 0], '#6a4a2a', { cast: false });
    box('pen_rail', 'wood', 3.8, .08, .1, [3.4, 2.6, .55], '#6a4a2a', { cast: false });
    makers.pig(2.4, 3.3, 0, { dir: 1 }); makers.pig(4.0, 3.6, 0, { dir: -1 }); makers.trough(3.2, 4.1);
    for (const x of [-10, 10.5]) makers.tree(x, 8.5);
    anchor('village', [0, 3.4, 1.0]);
  }
  if (kind === 'field' && layout.crop) {           // a potato field: ridges of plants, sacks, a spade, guards' tents
    makers.potato_rows(0, 2.6, 0, { rows: 6, len: 16 });
    makers.potato_pile(-3.3, 1.6); makers.sack(-4.1, 1.9); makers.sack(-4.6, 2.3); makers.spade(3.6, 1.7);
    makers.sentry_tent(-6.2, 9.8, 0, {}); makers.sentry_tent(6.5, 10.2, 0, { color: '#ddd4ba' });
    if (layout.night) { makers.torch_post(-4.8, 2.0); makers.torch_post(4.8, 2.4); }
  }

  if (kind === 'hospital') {                       // the front of a big city hospital, a square of cobbles before it
    makers.facade(0, D / 2 - 3, 0, { color: layout.facadeColor });
    for (const x of [-7.5, 7.5]) makers.tree(x, D / 2 - 5.5);
    for (const x of [-4.6, 4.6]) { cyl('lamp_post', 'metal', .06, 2.6, [x, .2, 0], P.metal, { seg: 8 }); flat('lamp_globe', 'lamp', new THREE.SphereGeometry(.17, 12, 8), '#ffeec0', [x, .2, 2.7]); }
    anchor('street', [0, 1.5, 0]);
  }
  if (kind === 'graveyard') {                      // rows of stones and crosses, an iron fence, bare trees, a chapel
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) {
      const x = -7 + k * 2.8 + (r % 2) * 1.2;
      if (Math.abs(x) < 2.3 && r === 0) continue;
      makers.tombstone(x, 3.2 + r * 2.2, 0, { type: (k + r) % 3 === 1 ? 1 : 0 });
    }
    makers.iron_fence(0, D / 2 - 3.5, 0, { w: 20 });
    for (const x of [-9, 8.5]) makers.tree(x, D / 2 - 4.5);
    box('chapel_body', 'plaster', 3.4, 3, 4.2, [5.5, D / 2 - 1.2, 0], '#cfc3ad', { cast: false });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 4), toon('#5a3a2a')); roof.rotation.y = Math.PI / 4; roof.position.copy(B2T([5.5, D / 2 - 1.2, 5.3])); add(roof, 'chapel_roof', 'wood');
    box('chapel_door', 'wood', .9, .1, 1.9, [5.5, D / 2 - 2.75, 0], '#2a2118', { cast: false });
    anchor('graves', [0, 3.2, .6]);
  }
  // ---------------------------------------------------------------- 1910 NAVAL + EDWARDIAN SETS (Dreadnought hoax, 2026-12)
  // deck (a battleship's quarterdeck: turret, funnels, tripod mast, rails, sea all round), harbour (a stone jetty, the admiral's steam
  // launch, HMS Dreadnought at anchor in the bay), cabin (an admiral's panelled day cabin with portholes), costumier (a theatrical
  // costumier's fitting room), wireless (a riveted steel wireless room with a spark transmitter and a torpedo on its cradle),
  // press (a newspaper press hall: a rotary press with turning rollers and stacks of papers).
  const NAVAL = ['deck', 'harbour', 'cabin', 'costumier', 'wireless', 'press'];
  if (E1910) build1910(THREE, scene, { B2T, toon, add, anchor, anims, W, D, layout, kind, RL, PB });
  if (NAVAL.includes(kind) && !E1910) {
    const GREY = '#7d8690', GREY2 = '#5f6872', DARK = '#2a2e34', BRASS = '#b8913a', TEAK = '#a07850';
    const metal = (col, rough = .5) => toon(col);   // painted warship grey reads as paint, not a mirror (a PBR steel picked up the sky like water)
    const mesh = (geo, col, name, role, at, o = {}) => { const m = new THREE.Mesh(geo, o.mat || (role === 'metal' ? metal(col) : (surface(name, role, col, o) || toon(col)))); if (at) m.position.copy(B2T(at)); return add(m, name, role, o); };
    const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const ensignTex = () => canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8262c'; g.fillRect(0, h * .42, w, h * .16); g.fillRect(w * .44, 0, w * .12, h);
      g.fillStyle = '#1f2d6a'; g.fillRect(0, 0, w * .44, h * .42); g.strokeStyle = '#f4f2ec'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .44, h * .42); g.moveTo(w * .44, 0); g.lineTo(0, h * .42); g.stroke();
      g.strokeStyle = '#c8262c'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#f4f2ec'; g.fillRect(w * .19, 0, w * .06, h * .42); g.fillRect(0, h * .17, w * .44, h * .08); g.fillStyle = '#c8262c'; g.fillRect(w * .205, 0, w * .03, h * .42); g.fillRect(0, h * .19, w * .44, h * .04); });
    const flag = (x, y, z, w, h, name = 'flag_cloth') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 8, 4), new THREE.MeshLambertMaterial({ map: ensignTex(), side: THREE.DoubleSide })); m.position.copy(B2T([x + w / 2, y, z])); return add(m, name, 'cloth', { cast: false }); };
    // the sea: a wide plane whose vertices heave (a pure function of time, so a frame renders the same twice)
    const sea = (z, size = 900, col = '#4d6272') => {
      const geo = new THREE.PlaneGeometry(size, size, 90, 90); geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: .32, metalness: .15, flatShading: true }));
      m.position.copy(B2T([0, size / 2 - 60, z])); m.name = 'sea_water'; m.userData.role = 'water'; m.receiveShadow = true; scene.add(m);
      const p = geo.attributes.position, base = Float32Array.from(p.array);
      anims.push((lt) => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], zz = base[i * 3 + 2]; const d = Math.hypot(x, zz + size / 2 - 60);
        const a = Math.min(1, d / 40) * .35 + .08; p.array[i * 3 + 1] = a * (Math.sin(x * .09 + lt * 1.3) + .6 * Math.sin(zz * .13 - lt * 1.7) + .3 * Math.sin((x + zz) * .31 + lt * 2.4)); }
        p.needsUpdate = true; geo.computeVertexNormals(); });
      return m;
    };
    // a battleship of 1906: hull with a raked bow, red boot-topping, five twin turrets, a bridge, two funnels, a tripod mast, boats, ensign.
    // Built at (x, y) with its length along X (broadside to the camera) unless rot is given; s scales it (1 = 160 m).
    const battleship = (x, y, rot = 0, s = 1, opt = {}) => {
      const i0 = scene.children.length, L = 160, B = 25, H = 9, dz = opt.z ?? -2;
      const sh = new THREE.Shape(); sh.moveTo(-L / 2, -B / 2 * .8); sh.quadraticCurveTo(-L / 2 - 3, 0, -L / 2, B / 2 * .8); sh.lineTo(L / 2 - 30, B / 2); sh.quadraticCurveTo(L / 2 - 8, B / 2 * .7, L / 2, 0); sh.quadraticCurveTo(L / 2 - 8, -B / 2 * .7, L / 2 - 30, -B / 2); sh.closePath();
      const hull = (h, col, z0, name) => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, metal(col, .6)); m.position.copy(B2T([0, 0, z0])); add(m, name, 'metal'); };
      hull(2.2, '#7a2b26', dz - 1.5, 'ship_boot_topping'); hull(H - .7, GREY, dz + .7, 'ship_hull'); hull(.25, TEAK, dz + H, 'ship_deck');
      const T = (tx, ty, dir = 1) => { mesh(new THREE.CylinderGeometry(5.2, 5.6, 2.8, 20), GREY2, 'ship_barbette', 'metal', [tx, ty, dz + H]); const tb = mesh(new THREE.BoxGeometry(11, 3.2, 9), GREY, 'ship_turret', 'metal', [tx, ty, dz + H + 3.6]);
        for (const sy of [-1.8, 1.8]) { const b = mesh(new THREE.CylinderGeometry(.42, .55, 16, 10), DARK, 'ship_gun', 'metal', [tx + dir * 12, ty + sy, dz + H + 3.9]); b.rotation.z = Math.PI / 2; } return tb; };
      T(52, 0, 1); T(-48, 0, -1); T(-66, 0, -1); T(8, 9.5, 1); T(8, -9.5, 1);
      mesh(new THREE.BoxGeometry(22, 6, 12), '#8d96a0', 'ship_superstructure', 'metal', [26, 0, dz + H + 3]); mesh(new THREE.BoxGeometry(10, 3, 9), '#8d96a0', 'ship_bridge', 'metal', [36, 0, dz + H + 9]);
      mesh(new THREE.BoxGeometry(30, 4, 8), '#8d96a0', 'ship_superstructure', 'metal', [-14, 0, dz + H + 2]);
      for (const fx of [18, -6]) { const f = mesh(new THREE.CylinderGeometry(2.6, 2.8, 15, 18), '#8a929c', 'ship_funnel', 'metal', [fx, 0, dz + H + 4 + 7.5]); f.scale.set(1.25, 1, .8); const c = mesh(new THREE.CylinderGeometry(2.7, 2.7, 1.6, 18), '#23262b', 'ship_funnel_cap', 'metal', [fx, 0, dz + H + 4 + 15]); c.scale.set(1.25, 1, .8); }
      const mx = 30, mtop = dz + H + 40;
      for (const [lx, ly] of [[mx + 4, 0], [mx - 3, 3.5], [mx - 3, -3.5]]) { const a = B2T([lx, ly, dz + H + 2]), bpt = B2T([mx, 0, mtop]); const len = a.distanceTo(bpt); const g = new THREE.CylinderGeometry(.45, .6, len, 8); g.translate(0, len / 2, 0); const m = new THREE.Mesh(g, metal('#7d8690')); m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bpt.clone().sub(a).normalize()); add(m, 'ship_tripod_leg', 'metal'); }
      mesh(new THREE.BoxGeometry(6, 3, 6), '#8d96a0', 'ship_spotting_top', 'metal', [mx, 0, mtop - 1]); mesh(new THREE.CylinderGeometry(.25, .3, 14, 6), DARK, 'ship_topmast', 'metal', [mx, 0, mtop + 2]);
      for (const by of [-7, 7]) for (const bx of [-2, 6]) mesh(new THREE.BoxGeometry(8, 1.4, 2.4), '#e8e2d2', 'ship_boat', 'wood', [bx, by, dz + H + 6.2]);
      mesh(new THREE.CylinderGeometry(.12, .12, 7, 6), DARK, 'ship_ensign_staff', 'metal', [-L / 2 + 1, 0, dz + H]); const fl = flag(-L / 2 + 1, 0, dz + H + 5.2, 6, 3, 'ship_ensign_flag'); fl.rotation.y = Math.PI / 2;
      const g = new THREE.Group(); g.name = opt.name || 'battleship'; for (const m of scene.children.slice(i0)) g.add(m); g.scale.setScalar(s); g.rotation.y = rot; g.position.copy(B2T([x, y, 0])); scene.add(g);
      return g;
    };
    const lightP = (col, i, dist, at) => { const l = new THREE.PointLight(col, i, dist, 1.6); l.position.copy(B2T(at)); scene.add(l); return l; };

    if (kind === 'deck') {      // stand on the quarterdeck looking forward: teak planks, rails, a 12-inch turret on the left, bridge, funnels, mast
      const Y0 = -6, Y1 = D + 30;
      const deckM = mesh(new THREE.BoxGeometry(W, .3, Y1 - Y0), TEAK, 'deck_floor', 'wood', [0, (Y0 + Y1) / 2, -.3]);
      for (let k = 0; k < 26; k++) mesh(new THREE.BoxGeometry(.03, .02, Y1 - Y0), '#5a4028', 'deck_seam', 'set', [-W / 2 + .4 + k * (W - .8) / 25, (Y0 + Y1) / 2, .005], { cast: false });
      for (const sx of [-1, 1]) {
        mesh(new THREE.BoxGeometry(.5, 7, Y1 - Y0), GREY, 'hull_side', 'metal', [sx * (W / 2 + .2), (Y0 + Y1) / 2, -7]);
        for (let yy = Y0 + 1; yy < D + 8; yy += 1.6) mesh(new THREE.CylinderGeometry(.03, .03, 1.05, 6), '#c9cdd2', 'rail_stanchion', 'metal', [sx * (W / 2 - .2), yy, 0]);
        for (const zz of [.55, 1.05]) { const r = mesh(new THREE.CylinderGeometry(.025, .025, D + 8 - Y0, 6), '#d8dbe0', 'rail_wire', 'metal', [sx * (W / 2 - .2), (Y0 + D + 8) / 2, zz]); r.rotation.x = Math.PI / 2; }
      }
      // the 12-inch turret: barbette, armoured house, two long guns trained fore-and-aft over the deck (they never move or fire)
      const tx = -5.2, ty = 7.5;
      mesh(new THREE.CylinderGeometry(3.3, 3.5, 1.1, 28), GREY2, 'turret_barbette', 'metal', [tx, ty, 0]);
      mesh(new THREE.BoxGeometry(6.2, 2.5, 6.6), GREY, 'turret_house', 'metal', [tx, ty, 1.1]);
      mesh(new THREE.BoxGeometry(6.0, .2, 6.4), GREY, 'turret_roof', 'metal', [tx, ty, 3.55]);
      mesh(new THREE.BoxGeometry(1.2, .7, 1.4), '#6c747e', 'turret_sighting_hood', 'metal', [tx + 1.8, ty + 1.6, 3.85]);
      for (const sx of [-1.15, 1.15]) { const b = mesh(new THREE.CylinderGeometry(.2, .3, 10, 14), DARK, 'turret_gun', 'metal', [tx + sx, ty - 3.3 - 5, 2.4]); b.rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.42, .42, .7, 14), DARK, 'turret_gun_sleeve', 'metal', [tx + sx, ty - 3.4, 2.4]).rotation.x = Math.PI / 2; }
      for (let k = 0; k < 14; k++) mesh(new THREE.SphereGeometry(.05, 6, 4), '#4a525c', 'turret_rivet', 'metal', [tx - 3.12, ty - 3 + k * .45, 1.4 + (k % 2) * .9], { cast: false });
      // superstructure, bridge, two funnels, tripod mast with the spotting top; ventilators, boats, capstan, ensign staff, life rings
      mesh(new THREE.BoxGeometry(11, 4.5, 8), '#8d96a0', 'superstructure', 'metal', [1.5, 18, 0]);
      for (let k = 0; k < 6; k++) flat('superstructure_port', 'lamp', new THREE.CircleGeometry(.22, 16), k % 3 ? '#2a323c' : '#ffe2a0', [-3 + k * 1.8, 13.98, 2.6]);
      mesh(new THREE.BoxGeometry(8, 3, 4), '#9aa2ac', 'bridge', 'metal', [1.5, 17, 4.5]); mesh(new THREE.BoxGeometry(8.4, .2, 4.4), DARK, 'bridge_roof', 'metal', [1.5, 17, 7.5]);
      for (let k = 0; k < 5; k++) flat('bridge_window', 'lamp', new THREE.PlaneGeometry(.9, .6), '#c9dbe6', [-1.3 + k * 1.4, 14.98, 6.4]);
      for (const [fy, h] of [[25, 15], [37, 15]]) { const f = mesh(new THREE.CylinderGeometry(1.7, 1.9, h, 20), '#8a929c', 'funnel', 'metal', [1.5, fy, 4.5]); f.scale.set(1.3, 1, .9); const c = mesh(new THREE.CylinderGeometry(1.78, 1.78, 1.2, 20), '#23262b', 'funnel_cap', 'metal', [1.5, fy, 4.5 + h - 1.2]); c.scale.set(1.3, 1, .9); anchor('funnel_' + fy, [1.5, fy, 4.5 + h + .5]); }
      const mx = 1.5, my = 31, mtop = 30;
      for (const [lx, ly] of [[mx, my - 3.5], [mx - 3, my + 2], [mx + 3, my + 2]]) { const a = B2T([lx, ly, 4.5]), bpt = B2T([mx, my, mtop]); const len = a.distanceTo(bpt); const g = new THREE.CylinderGeometry(.25, .35, len, 8); g.translate(0, len / 2, 0); const m = new THREE.Mesh(g, metal('#7d8690')); m.position.copy(a); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bpt.clone().sub(a).normalize()); add(m, 'tripod_leg', 'metal'); }
      mesh(new THREE.BoxGeometry(3.4, 2, 3.4), '#8d96a0', 'spotting_top', 'metal', [mx, my, mtop - .6]); mesh(new THREE.CylinderGeometry(.12, .15, 9, 6), DARK, 'topmast', 'metal', [mx, my, mtop + 1.4]);
      for (const [vx, vy] of [[6.5, 11], [7.4, 4.2], [-8.6, 15], [5.8, 16.5]]) { mesh(new THREE.CylinderGeometry(.32, .32, 1.6, 14), '#e6e2d6', 'ventilator', 'metal', [vx, vy, 0]); const cw = mesh(new THREE.SphereGeometry(.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#e6e2d6', 'ventilator_cowl', 'metal', [vx, vy - .1, 1.6]); cw.rotation.x = -1.2; }
      for (const bx of [-7.6, 7.6]) { mesh(new THREE.BoxGeometry(1.8, 1.2, 6.5), '#e8e2d2', 'ship_boat', 'wood', [bx, 21, 1.6]); for (const by of [19, 23]) mesh(new THREE.BoxGeometry(.2, .2, 1.6), DARK, 'boat_davit', 'metal', [bx * .93, by, 0]); }
      mesh(new THREE.CylinderGeometry(.45, .55, .8, 16), BRASS, 'capstan_brass', 'metal', [4.6, 1.2, 0]);
      for (const [rx, ry] of [[-3.4, .2], [6.2, 2.6]]) { const t = mesh(new THREE.TorusGeometry(.35, .09, 8, 18), '#c9b48a', 'rope_coil', 'cloth', [rx, ry, .09]); t.rotation.x = -Math.PI / 2; const t2 = mesh(new THREE.TorusGeometry(.22, .08, 8, 16), '#c9b48a', 'rope_coil', 'cloth', [rx, ry, .25]); t2.rotation.x = -Math.PI / 2; }
      for (const lx of [-W / 2 + .45, W / 2 - .45]) { const lr = mesh(new THREE.TorusGeometry(.32, .08, 8, 18), '#f0f0ea', 'life_ring', 'cloth', [lx, 5.2, .75]); lr.rotation.y = Math.PI / 2; }
      mesh(new THREE.CylinderGeometry(.06, .07, 6.5, 8), '#e8e2d2', 'ensign_staff', 'wood', [7.6, -1.2, 0]); flag(7.6, -1.2, 5.6, 2.6, 1.3, 'ensign_flag');
      for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(.5, .5, .5), k % 2 ? '#c23d33' : '#e6d34a', 'signal_flag', 'cloth', [mx + .2, my - 1, mtop - 3 - k * 1.7], { cast: false });
      sea(-6.5);
      battleship(-120, 210, .5, .55, { name: 'fleet_ship_1' }); battleship(150, 260, -.35, .55, { name: 'fleet_ship_2' }); battleship(40, 420, .1, .5, { name: 'fleet_ship_3' });
      for (let k = 0; k < 4; k++) { const c = mesh(new THREE.ConeGeometry(120 + k * 30, 55 + k * 12, 5), '#6c7a6a', 'portland_cliff', 'stone', [-420 + k * 260, 700, -6], { cast: false }); c.scale.z = .35; }
      anchor('turret', [tx, ty - 3.4, 2.4]); anchor('deck', [0, 3.0, 1.0]); anchor('funnels', [1.5, 25, 12]); anchor('ensign', [7.6, -1.2, 5.6]);
    }

    if (kind === 'harbour') {   // Weymouth jetty: stone pier under the cast, the steam launch alongside, Dreadnought at anchor in the bay
      mesh(new THREE.BoxGeometry(7, 2.4, 24), '#8f8a80', 'jetty', 'stone', [0, 6, -2.4]);
      mesh(new THREE.BoxGeometry(7.2, .25, 24.2), '#7a6a58', 'jetty_planks', 'wood', [0, 6, -.25]);
      for (let k = 0; k < 9; k++) for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(.16, .16, 3.4, 8), '#4a3a2e', 'jetty_pile', 'wood', [sx * 3.65, -5 + k * 2.6, -3.3]);
      for (const [bx, by] of [[3.05, -.6], [3.05, 5.4], [-3.05, 9.5]]) { mesh(new THREE.CylinderGeometry(.18, .22, .5, 12), DARK, 'bollard', 'metal', [bx, by, 0]); mesh(new THREE.CylinderGeometry(.26, .26, .08, 12), DARK, 'bollard_cap', 'metal', [bx, by, .5]); }
      cyl('lamp_post', 'metal', .07, 3.2, [-3.0, .6, 0], '#2a2e34', { seg: 8 }); flat('lamp_globe', 'lamp', new THREE.SphereGeometry(.2, 12, 8), '#ffeec0', [-3.0, .6, 3.3]); lightP('#ffd59a', 2.2, 8, [-3.0, .4, 3.2]);
      for (const [cx, cy] of [[-2.2, 3.2], [-2.4, 3.9], [2.3, 7.6]]) box('crate', 'wood', .7, .6, .55, [cx, cy, 0], '#7a5a3a', { mat: 'plywood' });
      box('rope_bin', 'wood', .9, .6, .4, [2.5, 1.9, 0], '#6a4a30');
      // the admiral's steam launch: white hull, varnished canopy, brass funnel; it rides the swell
      const li0 = scene.children.length;
      { const sh = new THREE.Shape(); sh.moveTo(-1.2, -4.5); sh.lineTo(1.2, -4.5); sh.lineTo(1.25, 2.8); sh.quadraticCurveTo(.9, 4.6, 0, 5.2); sh.quadraticCurveTo(-.9, 4.6, -1.25, 2.8); sh.closePath();
        const g = new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, toon('#efece2')); add(m, 'launch_hull', 'wood'); m.position.copy(B2T([0, 0, -1.6])); }
      box('launch_gunwale', 'wood', 2.5, 9.6, .12, [0, .3, -.3], '#8a5a34');
      box('launch_cabin', 'wood', 1.9, 2.6, 1.2, [0, -1.2, -.3], '#9a6a3e'); box('launch_canopy', 'cloth', 2.2, 3.4, .1, [0, -1.0, 1.1], '#efe6cf');
      cyl('launch_funnel', 'metal', .22, 1.6, [0, 1.6, -.3], BRASS, { seg: 14 }); box('launch_flag', 'cloth', .5, .02, .3, [0, -4.3, 1.2], '#c8262c');
      const launch = groupFrom(li0, 'launch'); launch.position.copy(B2T([5.6, 3.2, 0]));
      anims.push((lt) => { launch.position.y = .08 * Math.sin(lt * 1.4); });
      anims.push((lt) => { launch.rotation.z = .025 * Math.sin(lt * 1.1); launch.rotation.x = .015 * Math.sin(lt * .9 + 1); });
      sea(-1.7);
      battleship(-18, 150, -.12, 1, { name: 'dreadnought' });
      battleship(170, 330, .2, .8, { name: 'fleet_ship_1' }); battleship(-220, 380, -.3, .8, { name: 'fleet_ship_2' });
      for (let k = 0; k < 5; k++) { const c = mesh(new THREE.ConeGeometry(110 + k * 25, 60 + k * 10, 5), '#7a8a74', 'portland_cliff', 'stone', [-500 + k * 230, 760, -2], { cast: false }); c.scale.z = .35; }
      for (const [bx, by] of [[-9, 40], [14, 65]]) { const b = mesh(new THREE.SphereGeometry(.7, 12, 8), '#b02a2a', 'mooring_buoy', 'metal', [bx, by, -1.6]); anims.push((lt) => { b.position.y = -1.3 + .12 * Math.sin(lt * 1.3 + bx); }); }
      anchor('launch', [5.6, 3.2, .6]); anchor('dreadnought', [-18, 150, 14]); anchor('jetty', [0, 2.0, 0]);
    }

    if (kind === 'cabin') {     // the admiral's day cabin: teak panelling, round brass portholes, a chart on the wall, a desk lamp
      for (let k = 0; k < 7; k++) box('panel_rail', 'wood', .06, .05, wallH - .2, [-W / 2 + .9 + k * (W - 1.8) / 6, D / 2 - .2, 0], '#5a3a22', { cast: false });
      box('dado_rail', 'wood', W, .06, .08, [0, D / 2 - .2, 1.0], '#5a3a22', { cast: false });
      for (const px of [-W * .28, W * .28]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.36, .07, 10, 28), metal(BRASS, .35)); r.position.copy(B2T([px, D / 2 - .19, 1.75])); add(r, 'porthole_rim', 'metal');
        flat('porthole_glass', 'lamp', new THREE.CircleGeometry(.33, 28), '#cfe0ea', [px, D / 2 - .2, 1.75]); for (let b = 0; b < 6; b++) { const a = b / 6 * Math.PI * 2; cyl('porthole_bolt', 'metal', .03, .04, [px + Math.cos(a) * .45, D / 2 - .23, 1.73 + Math.sin(a) * .45], BRASS, { seg: 6, cast: false }); } }
      box('chart_frame', 'wood', 1.5, .05, 1.0, [0, D / 2 - .22, 1.35], '#4a2e1a', { cast: false }); box('chart_paper', 'paper', 1.36, .02, .86, [0, D / 2 - .26, 1.42], '#efe4c4', { cast: false });
      for (let k = 0; k < 5; k++) box('chart_line', 'paper', .9 - k * .1, .01, .012, [-.1 + k * .04, D / 2 - .28, 1.55 + k * .12], '#6a7a8a', { cast: false });
      box('desk_lamp_base', 'metal', .18, .18, .05, [1.0, 2.9, .86], BRASS); cyl('desk_lamp_stem', 'metal', .02, .35, [1.0, 2.9, .9], BRASS, { seg: 6 }); flat('desk_lamp_globe', 'lamp', new THREE.SphereGeometry(.11, 12, 8), '#fff0c8', [1.0, 2.9, 1.3]); lightP('#ffd59a', 2.5, 6, [1.0, 2.7, 1.4]);
      box('sword_rack', 'wood', .9, .06, .08, [-2.4, D / 2 - .22, 1.9], '#4a2e1a', { cast: false }); box('sword', 'metal', .85, .02, .03, [-2.4, D / 2 - .26, 1.84], '#d8d8d0', { cast: false });
      anchor('portholes', [W * .28, D / 2 - .5, 1.75]);
    }

    if (kind === 'costumier') { // racks of robes and turbans on stands, a tall cheval mirror, stage posters, a fitting table with false beards
      const ROBES = ['#8f2f3f', '#2a3f8a', '#3e6a4a', '#c26a2a', '#6b3fa0', '#d8a93a', '#7a2434', '#2f6a5a'];
      for (const [rx, ry, n] of [[-W / 2 + 1.0, 2.2, 6], [-W / 2 + 1.0, 4.4, 5], [W / 2 - 1.0, 3.4, 6]]) {
        box('rack_rail', 'metal', .05, 1.9, .05, [rx, ry, 1.85], BRASS); for (const sy of [-.95, .95]) cyl('rack_post', 'metal', .03, 1.9, [rx, ry + sy, 0], BRASS, { seg: 6 });
        for (let k = 0; k < n; k++) { const c = ROBES[(k + Math.round(ry)) % ROBES.length]; const m = mesh(new THREE.CylinderGeometry(.16, .3, 1.4, 10, 1, true), c, 'robe_cloth', 'cloth', [rx, ry - .8 + k * (1.6 / (n - 1)), .42], { mat: new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }) }); m.scale.z = .45; box('robe_trim', 'cloth', .02, .3, .05, [rx + (rx < 0 ? .1 : -.1), ry - .8 + k * (1.6 / (n - 1)), 1.6], '#d8a93a', { cast: false }); }
      }
      for (const [sx, sy, c] of [[-1.9, 4.9, '#f4efe6'], [-1.3, 5.0, '#efe6cf'], [1.6, 5.0, '#e0c060'], [2.2, 4.9, '#f4efe6']]) { cyl('turban_stand', 'wood', .03, 1.5, [sx, sy, 0], '#4a2e1a', { seg: 6 }); mesh(new THREE.SphereGeometry(.13, 12, 10), '#d9c8a8', 'turban_head_form', 'wood', [sx, sy, 1.6]);
        const t = mesh(new THREE.TorusGeometry(.14, .08, 10, 20), c, 'turban', 'cloth', [sx, sy, 1.7]); t.rotation.x = -Math.PI / 2; mesh(new THREE.SphereGeometry(.12, 12, 8), c, 'turban_crown', 'cloth', [sx, sy, 1.72]); mesh(new THREE.SphereGeometry(.03, 8, 6), '#c23d33', 'turban_jewel', 'metal', [sx, sy - .2, 1.74]); }
      // the cheval mirror: a mahogany frame on a stand and a bright silvered glass
      box('mirror_frame', 'wood', 1.0, .08, 2.0, [W * .26, 2.6, .25], '#5a2e1a'); flat('mirror_glass', 'lamp', new THREE.PlaneGeometry(.84, 1.82), '#cfd8de', [W * .26, 2.55, 1.25], { opacity: .85 });
      for (const sx of [-.55, .55]) box('mirror_stand', 'wood', .06, .5, .3, [W * .26 + sx, 2.6, 0], '#5a2e1a');
      box('fitting_table', 'wood', 1.6, .8, .08, [-1.6, 2.7, .78], '#6a3a22'); for (const [lx, ly] of [[-.7, -.3], [.7, -.3], [-.7, .3], [.7, .3]]) box('fitting_table_leg', 'wood', .06, .06, .78, [-1.6 + lx, 2.7 + ly, 0], '#5a2e1a');
      for (let k = 0; k < 4; k++) { const b = mesh(new THREE.ConeGeometry(.07, .18, 8), ['#2a2018', '#3a2a1e', '#1e1a16', '#4a3a28'][k], 'false_beard', 'cloth', [-2.1 + k * .32, 2.6, .86 + .09]); b.rotation.x = Math.PI; }
      for (let k = 0; k < 3; k++) mesh(new THREE.TorusGeometry(.06, .012, 6, 14), '#d8a93a', 'gold_chain', 'metal', [-1.2 + k * .14, 2.85, .875]).rotation.x = -Math.PI / 2;
      box('spirit_gum', 'glass', .05, .05, .1, [-1.0, 2.55, .86], '#a8742a');
      for (const [px, c] of [[-1.6, '#8f2f3f'], [0, '#2a3f8a'], [1.6, '#6a5a2a']]) { box('poster_frame', 'wood', .8, .04, 1.1, [px, D / 2 - .2, 1.3], '#4a2e1a', { cast: false }); box('poster_paper', 'paper', .7, .02, 1.0, [px, D / 2 - .23, 1.35], '#f3e6c8', { cast: false }); box('poster_band', 'paper', .7, .025, .28, [px, D / 2 - .24, 2.0], c, { cast: false }); }
      for (const gx of [-W * .3, W * .3]) { box('gas_bracket', 'metal', .06, .4, .06, [gx, D / 2 - .4, 2.3], BRASS); flat('gas_flame_globe', 'lamp', new THREE.SphereGeometry(.13, 12, 8), '#ffe0a0', [gx, D / 2 - .6, 2.3]); lightP('#ffc27a', 3, 7, [gx, D / 2 - .8, 2.2]); }
      box('curtain', 'cloth', 2.2, .06, wallH - .2, [0, D / 2 - .25, 0], '#7a1e28', { cast: false });
      anchor('mirror', [W * .26, 2.5, 1.3]); anchor('robes', [-W / 2 + 1.0, 2.2, 1.0]);
    }

    if (kind === 'wireless') {  // riveted steel, pipes overhead, the spark transmitter on its bench, a torpedo on its cradle (inert, never moves)
      for (let r = 0; r < 3; r++) for (let k = 0; k < 18; k++) mesh(new THREE.SphereGeometry(.035, 6, 4), '#5a626a', 'bulkhead_rivet', 'metal', [-W / 2 + .4 + k * (W - .8) / 17, D / 2 - .2, .6 + r * .9], { cast: false });
      for (let k = 0; k < 6; k++) box('bulkhead_frame', 'metal', .12, .14, wallH, [-W / 2 + .6 + k * (W - 1.2) / 5, D / 2 - .24, 0], '#6a727a', { cast: false });
      for (const [py, pz, r, c] of [[1.6, wallH - .25, .09, '#7a2b26'], [2.4, wallH - .35, .12, '#8a929c'], [3.1, wallH - .22, .06, BRASS]]) { const p = mesh(new THREE.CylinderGeometry(r, r, W, 10), c, 'pipe', 'metal', [0, py, pz]); p.rotation.z = Math.PI / 2; }
      // spark transmitter
      box('wt_bench', 'wood', 2.0, .8, .08, [-1.6, D / 2 - .8, .78], '#5a3e28'); for (const lx of [-.9, .9]) box('wt_bench_leg', 'metal', .08, .7, .78, [-1.6 + lx, D / 2 - .8, 0], '#4a4e54');
      box('wt_cabinet', 'wood', .9, .5, .7, [-2.2, D / 2 - .7, .86], '#3e2a1c'); for (let k = 0; k < 3; k++) { flat('wt_dial', 'lamp', new THREE.CircleGeometry(.07, 18), '#f4eedc', [-2.45 + k * .25, D / 2 - .96, 1.35]); }
      const coil = mesh(new THREE.TorusGeometry(.16, .025, 8, 24), BRASS, 'wt_coil', 'metal', [-1.2, D / 2 - .7, 1.15]); coil.scale.set(1, 1, 2.4);
      for (const sx of [-.12, .12]) mesh(new THREE.SphereGeometry(.05, 10, 8), '#d8d8d0', 'wt_spark_ball', 'metal', [-.8 + sx, D / 2 - .75, 1.25]);
      const spark = flat('wt_spark_glow', 'lamp', new THREE.SphereGeometry(.07, 10, 8), '#9fd0ff', [-.8, D / 2 - .75, 1.25]); spark.material.blending = THREE.AdditiveBlending;
      const sl = lightP('#8fc4ff', 2.0, 4, [-.8, D / 2 - 1.1, 1.3]);
      anims.push((lt) => { const on = (Math.sin(lt * 19) + Math.sin(lt * 7.3)) > .6 ? 1 : .15; spark.scale.setScalar(.5 + on * (.8 + .4 * Math.sin(lt * 61))); sl.intensity = 2.6 * on; });
      box('morse_key', 'metal', .16, .08, .04, [-1.6, D / 2 - .5, .86], BRASS); const hp = mesh(new THREE.TorusGeometry(.1, .015, 6, 16, Math.PI), DARK, 'headphones', 'metal', [-2.0, D / 2 - .45, .92]); hp.rotation.x = Math.PI / 2;
      // torpedo on its cradle along the right wall
      const ty = 1.8, txx = W / 2 - 1.0;
      for (const yy of [-1.1, 1.1]) box('torpedo_cradle', 'metal', .7, .2, .55, [txx, ty + yy, 0], '#4a4e54');
      const tor = mesh(new THREE.CylinderGeometry(.23, .23, 4.2, 20), '#9aa0a6', 'torpedo_body', 'metal', [txx, ty, .78]); tor.rotation.x = Math.PI / 2;
      const nose = mesh(new THREE.SphereGeometry(.23, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#b8913a', 'torpedo_head', 'metal', [txx, ty - 2.1, .78]); nose.rotation.x = -Math.PI / 2;
      const tail = mesh(new THREE.ConeGeometry(.23, .5, 18), '#9aa0a6', 'torpedo_tail', 'metal', [txx, ty + 2.35, .78]); tail.rotation.x = -Math.PI / 2;
      for (const a of [0, Math.PI / 2]) { const fin = box('torpedo_fin', 'metal', .6, .25, .02, [txx, ty + 2.4, .78], '#6a6e74'); fin.rotation.z = a; }
      box('torpedo_tube_door', 'metal', .9, .1, .9, [txx - .2, D / 2 - .25, .4], '#4a4e54');
      for (const bx of [-1.6, 1.4]) { cyl('bulb_cord', 'metal', .01, .4, [bx, 1.8, wallH - .4], '#2a2a2a', { seg: 4 }); flat('bulb_globe', 'lamp', new THREE.SphereGeometry(.08, 10, 8), '#fff0c8', [bx, 1.8, wallH - .48]); lightP('#ffd9a0', 2.6, 6, [bx, 1.8, wallH - .55]); }
      box('watertight_door', 'metal', 1.0, .12, 1.9, [1.2, D / 2 - .2, .1], '#6a727a'); for (const dz of [.4, 1.7]) box('door_clip', 'metal', .12, .14, .08, [1.75, D / 2 - .28, dz], DARK);
      anchor('transmitter', [-.8, D / 2 - .9, 1.25]); anchor('torpedo', [txx, ty, .8]);
    }

    if (kind === 'press') {     // the newspaper press hall: a rotary press with turning rollers, a paper web, belts to a line shaft, stacks of papers
      const px = 0, py = D / 2 - 2.6;
      for (const sx of [-2.1, 2.1]) box('press_frame', 'metal', .3, 1.8, 2.4, [px + sx, py, 0], '#2f3338');
      const rollers = [];
      for (const [rz, ry, r] of [[.7, -.4, .35], [1.3, .3, .4], [1.9, -.3, .35], [1.3, -.9, .25]]) { const c = mesh(new THREE.CylinderGeometry(r, r, 4.0, 22), rz === 1.3 && ry > 0 ? '#1e1e22' : '#8a8f96', 'press_roller', 'metal', [px, py + ry, rz]); c.rotation.z = Math.PI / 2; rollers.push(c); }
      anims.push((lt) => rollers.forEach((c, i) => { c.rotation.x = lt * (i % 2 ? -4 : 4); }));
      const web = flat('press_paper_web', 'paper', new THREE.PlaneGeometry(3.6, 3.0), '#f2ead6', [px, py - 1.4, .9], { rot: [-1.2, 0, 0] });
      box('press_feed_table', 'metal', 3.4, 1.0, .1, [px, py - 1.8, .75], '#4a4e54');
      for (let k = 0; k < 4; k++) box('paper_stack', 'paper', .6, .42, .3 + (k % 3) * .12, [-3.6 + k * .7, 2.0 + (k % 2) * .5, 0], '#efe6d0');
      const sheets = []; for (let k = 0; k < 4; k++) sheets.push(box('flying_sheet', 'paper', .55, .4, .01, [px, py - 1.9, .9], '#f6efdc'));
      anims.push((lt) => sheets.forEach((s, i) => { const u = (lt * .9 + i / 4) % 1; s.position.copy(B2T([px - .3 + u * 3.4, py - 1.9 - u * .4, .9 + .12 * Math.sin(u * Math.PI)])); s.rotation.y = u * .6; }));
      const shaft = mesh(new THREE.CylinderGeometry(.06, .06, W, 10), '#4a4e54', 'line_shaft', 'metal', [0, py, wallH - .4]); shaft.rotation.z = Math.PI / 2;
      for (const bx of [-1.5, 1.5]) box('drive_belt', 'cloth', .12, .04, wallH - 1.7, [bx, py + .05, 1.3], '#3a2a1e');
      anims.push((lt) => { shaft.rotation.x = lt * 6; });
      for (const wx of [-W * .3, W * .3]) { box('window_dark', 'wood', 1.6, .1, 1.6, [wx, D / 2 - .17, 1.3], '#241d16', { cast: false }); flat('window_light', 'lamp', new THREE.PlaneGeometry(1.45, 1.45), '#e8edf0', [wx, D / 2 - .24, 2.05], { opacity: .5 }); }
      for (const lx of [-2.4, 2.4]) { cyl('lamp_cord', 'metal', .01, .8, [lx, 1.6, wallH - .8], '#2a2a2a', { seg: 4 }); const sh = new THREE.Mesh(new THREE.ConeGeometry(.35, .28, 16, 1, true), toon('#2f4a3a')); sh.position.copy(B2T([lx, 1.6, wallH - .9])); add(sh, 'press_lamp_shade', 'metal'); lightP('#ffcf8a', 3, 7, [lx, 1.6, wallH - 1.1]); }
      box('ink_drum', 'metal', .6, .6, .9, [3.4, 2.4, 0], '#1e1e22'); box('type_case', 'wood', 1.2, .5, 1.1, [3.8, D / 2 - .6, 0], '#6a4a30');
      anchor('press', [px, py - .6, 1.3]);
    }
  }
  // ---------------------------------------------------------------- the world beyond (2026-12, world3d.mjs): hills, fields, mountains, 3D grass
  if (ctx.world && ['field', 'village', 'airfield', 'graveyard', 'battlefield', 'camp', 'snowfield'].includes(kind)) {
    const noGrass = kind === 'airfield' ? [[-W / 2, 1.95, W / 2, 15.3]] : kind === 'field' && layout.crop ? [[-8.2, 2.2, 8.2, 8.4]] : [];
    ctx.world({ kind, W, D, night: (ctx.place && ctx.place.light) === 'night' || !!layout.night, seed: layout.seed || 1, noGrass, snow: kind === 'snowfield', grass: kind !== 'snowfield' });
  }
  // ---------------------------------------------------------------- ambient life (ENV-DIRECTOR 2026-12)
  // layout.ambient = [{ type, ...}] written by tools/production/environment_director.py: no set stands still. Every element is a
  // pure function of the place's local time (same frame = same picture, so the animatic and the Blender pass agree) and is
  // tagged noExport where it is preview-only particles. Types: flicker (every practical flame), dust (motes in a light beam),
  // smoke (a rising column), steam (the cup's wisp), sway (leaves, banners, cloth), mist (ground fog sheets), leaves (falling),
  // birds (a flock crossing the sky), clouds (slow sky sheets), shaft (a volumetric light beam from a window), water (a ripple ring).
  {
    const fx = (m) => { m.userData.noExport = true; m.castShadow = false; m.receiveShadow = false; scene.add(m); return m; };
    const hash = (i) => { const v = Math.sin(i * 91.7 + (layout.seed || 1) * 3.1) * 43758.5453; return v - Math.floor(v); };
    const basic = (col, op, add) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, fog: true, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    // soft puffs: a radial falloff texture, so mist, cloud, smoke and steam have no hard edge (a flat disc reads as a grey plate)
    const softTex = (() => { const N = 64, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = Math.hypot(i - N / 2 + .5, j - N / 2 + .5) / (N / 2), a = Math.max(0, 1 - r); const k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = Math.round(255 * a * a * (3 - 2 * a)); } const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.needsUpdate = true; return t; })();
    const soft = (col, op) => { const m = basic(col, op); m.map = softTex; return m; };
    for (const [ai, a] of (layout.ambient || []).entries()) {
      const at = a.at || [0, 2, 1.5];
      if (a.type === 'flicker') {                       // practical flames breathe: candles, torches, campfires, chandeliers
        const ls = []; scene.traverse(o => { if (o.isPointLight) { const c = o.color; if (c.r > c.b * 1.25) ls.push([o, o.intensity, ls.length]); } });
        const gl = []; scene.traverse(o => { if (o.isMesh && /flame/.test(o.name)) gl.push([o, o.scale.clone(), gl.length]); });
        const amt = a.amount ?? .18;
        anims.push((lt) => {
          for (const [o, i0, k] of ls) o.intensity = i0 * (1 - amt + amt * (Math.sin(lt * 9.1 + k * 2.3) * .5 + Math.sin(lt * 23.7 + k) * .3 + .8));
          for (const [o, s0, k] of gl) { const q = 1 + .12 * Math.sin(lt * 11 + k * 1.7) + .06 * Math.sin(lt * 27 + k); o.scale.set(s0.x * (2 - q) ** .5, s0.y * q, s0.z * (2 - q) ** .5); }
        });
      } else if (a.type === 'dust') {                   // motes hanging in a beam of light, drifting up and sideways
        const N = a.n ?? 90, [w, d, h] = a.size || [2.4, 1.6, 2.2], pos = new Float32Array(N * 3), base = [];
        for (let i = 0; i < N; i++) base.push([at[0] + (hash(i + ai * 999) - .5) * w, at[1] + (hash(i * 3 + 7) - .5) * d, at[2] + (hash(i * 5 + 11) - .5) * h]);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const pts = fx(new THREE.Points(g, new THREE.PointsMaterial({ color: a.color || '#fff1cc', size: a.px ?? .025, transparent: true, opacity: a.opacity ?? .55, depthWrite: false })));
        pts.name = 'ambient_dust';
        anims.push((lt) => { for (let i = 0; i < N; i++) { const b = base[i], u = ((lt * .05 + hash(i)) % 1); const v = B2T([b[0] + Math.sin(lt * .4 + i) * .08, b[1] + Math.cos(lt * .3 + i * .7) * .05, b[2] - h / 2 + ((b[2] - at[2] + h / 2) / h + u) % 1 * h]); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; } g.attributes.position.needsUpdate = true; });
      } else if (a.type === 'smoke' || a.type === 'steam') {   // puffs that rise, swell and fade, then start again
        const N = a.n ?? (a.type === 'steam' ? 5 : 9), col = a.color || (a.type === 'steam' ? '#ffffff' : '#7a7470'), rise = a.rise ?? (a.type === 'steam' ? .35 : 3.2), r0 = a.r ?? (a.type === 'steam' ? .02 : .25), op = a.opacity ?? (a.type === 'steam' ? .10 : .28);
        const ps = []; for (let i = 0; i < N; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: col, transparent: true, opacity: op, depthWrite: false, fog: true })); m.userData.noExport = true; scene.add(m); m.name = 'ambient_' + a.type; ps.push(m); }
        const per = a.period ?? (a.type === 'steam' ? 2.4 : 6);
        anims.push((lt) => ps.forEach((m, i) => { const u = ((lt / per) + i / N) % 1; m.position.copy(B2T([at[0] + Math.sin(u * 5 + i) * r0 * 1.5 + u * (a.wind ?? .3) * rise * .3, at[1], at[2] + u * rise])); m.scale.setScalar(2.4 * r0 * (.6 + u * 2.2)); m.material.opacity = op * Math.sin(Math.PI * u); }));
      } else if (a.type === 'sway') {                   // leaves, banners, cloth: a slow sway about their own pivot
        const re = new RegExp(a.match || 'tree_leaf|banner_cloth|banner_emblem|bare_tree|cloth|curtain|flag'), ms = [];
        scene.traverse(o => { if (o.isMesh && re.test(o.name)) ms.push([o, o.rotation.clone(), o.position.clone(), ms.length]); });
        const amp = a.amount ?? .05;
        anims.push((lt) => { for (const [o, r, p0, k] of ms) { const w = Math.sin(lt * (1.1 + (k % 5) * .13) + k * 1.3) * amp + Math.sin(lt * 3.1 + k) * amp * .25; o.rotation.z = r.z + w; o.position.x = p0.x + w * .15; } });
      } else if (a.type === 'mist') {                   // low sheets of ground fog sliding across the set
        const N = a.n ?? 5, ms = [];
        for (let i = 0; i < N; i++) { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), soft(a.color || '#c9d2dc', a.opacity ?? .10))); m.rotation.x = -Math.PI / 2; m.scale.set(3.5 + hash(i) * 3, 1.2 + hash(i + 3), 1); m.name = 'ambient_mist'; ms.push(m); }
        const [w, d] = a.size || [W, 10];
        anims.push((lt) => ms.forEach((m, i) => { const x = ((hash(i * 7) * w + lt * (a.speed ?? .25)) % w) - w / 2; m.position.copy(B2T([at[0] + x, at[1] + (hash(i * 5) - .5) * d, .08 + i * .04])); }));
      } else if (a.type === 'leaves') {                 // a few leaves falling and turning
        const N = a.n ?? 14, [w, d, h] = a.size || [10, 6, 5], ls = [];
        for (let i = 0; i < N; i++) { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(.09, .06), basic(['#8a5a2a', '#a8763a', '#6a4a22'][i % 3], .95))); m.name = 'ambient_leaf'; ls.push(m); }
        anims.push((lt) => ls.forEach((m, i) => { const u = ((lt * (a.speed ?? .09)) + hash(i)) % 1; m.position.copy(B2T([at[0] + (hash(i * 3) - .5) * w + Math.sin(lt * 1.3 + i) * .4, at[1] + (hash(i * 7) - .5) * d, at[2] + h * (1 - u)])); m.rotation.set(lt * 2 + i, lt * 1.3 + i * 2, 0); }));
      } else if (a.type === 'birds') {                  // a loose flock crossing the far sky, wings beating
        const N = a.n ?? 5, bs = [];
        for (let i = 0; i < N; i++) { const g = new THREE.Group(); for (const s of [-1, 1]) { const wg = new THREE.Mesh(new THREE.PlaneGeometry(.5, .08), basic(a.color || '#2a2630', .9)); wg.position.x = s * .24; wg.userData.s = s; g.add(wg); } g.name = 'ambient_bird'; g.userData.noExport = true; scene.add(g); bs.push(g); }
        const span = a.span ?? 60, per = a.period ?? 14;
        anims.push((lt) => bs.forEach((g, i) => { const u = ((lt / per) + hash(i) * .25) % 1; g.position.copy(B2T([at[0] - span / 2 + u * span + i * 1.3, at[1] + i * .8, at[2] + Math.sin(i * 2.1) * .9 + Math.sin(lt * .8 + i) * .3])); g.children.forEach(wg => { wg.rotation.z = wg.userData.s * Math.sin(lt * 9 + i) * .55; }); }));
      } else if (a.type === 'clouds') {                 // slow cloud sheets high up (dusk, night, overcast), moving with the wind
        const N = a.n ?? 6, cs = [];
        for (let i = 0; i < N; i++) { const m = fx(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), soft(a.color || '#5a5a6e', a.opacity ?? .5))); m.scale.set(9 + hash(i) * 8, 2 + hash(i + 1) * 1.5, 1); m.name = 'ambient_cloud'; cs.push(m); }
        anims.push((lt) => cs.forEach((m, i) => { const x = ((hash(i * 11) * 120 + lt * (a.speed ?? .8)) % 120) - 60; m.position.copy(B2T([x, at[1] + i * 6, at[2] + hash(i * 13) * 8])); }));
      } else if (a.type === 'shaft') {                  // a volumetric light beam from a window or a grate down to the floor, breathing slowly
        const to = a.to || [at[0] + .8, at[1] - 2.5, 0], A = B2T(at), Bv = B2T(to), len = A.distanceTo(Bv);
        const geo = new THREE.CylinderGeometry(a.r0 ?? .35, a.r1 ?? 1.1, len, 18, 1, true); geo.translate(0, -len / 2, 0);
        const m = fx(new THREE.Mesh(geo, basic(a.color || '#ffe7b0', a.opacity ?? .07, true))); m.name = 'ambient_shaft';
        m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), Bv.clone().sub(A).normalize());
        const op = a.opacity ?? .07; anims.push((lt) => { m.material.opacity = op * (.8 + .2 * Math.sin(lt * .7 + ai)); });
      } else if (a.type === 'water') {                  // a ripple ring spreading on a bucket, trough or puddle
        const m = fx(new THREE.Mesh(new THREE.RingGeometry(.8, 1, 24), basic('#dfe9f2', .5))); m.rotation.x = -Math.PI / 2; m.name = 'ambient_ripple';
        anims.push((lt) => { const u = (lt / (a.period ?? 2.2)) % 1; m.position.copy(B2T(at)); m.scale.setScalar((a.r ?? .3) * (.1 + u)); m.material.opacity = .5 * (1 - u); });
      }
    }
  }
  // ---------------------------------------------------------------- anchors
  anchor('center', [0, .6, 0]);
  anchor('back', [0, D / 2 - 1.6, 0]);
  // a real sky with lit clouds over every outdoor place by day (kit3d); night keeps the clean gradient
  const lightName = (ctx.place && ctx.place.light) || 'day';
  if (ctx.sky && ctx.sky.on && OUT.includes(kind) && lightName !== 'night' && kind !== 'snowfield' && !(E1910 && lightName === 'evening') && !(E1910 && kind === 'station'))   // a 1910 dusk keeps the clean gradient (top/hor from light_over); the 1910 train shed is roofed
    ctx.sky.clouds({ kind: 'clear-day', seed: (layout.seed || 1) * 7, coverage: .8 });
  anchor('front', [0, -.6, 0]);
  for (const [k, v] of Object.entries(layout.anchors || {})) anchors[k] = v;
  if (!anims.length) return { anchors, update: () => {} };
  const myName = Object.keys(film.places || {}).find(k => film.places[k] === ctx.place);
  let start = null;
  return { anchors, update: (f, t, R) => {
    if (start === null) { const i = R && R.cam ? R.cam.findIndex(c => c.place === myName) : -1; start = i >= 0 ? i / (R.fps || 30) : 0; }
    const lt = Math.max(0, t - start); for (const a of anims) a(lt, t);
  } };
}

function defaultFurniture(kind) {
  return {
    room: ['table', 'chair', 'shelf', 'plant', 'rug', 'lamp'],
    shop: ['counter', 'shelf', 'sacks', 'crate'],
    office: ['desk', 'chair', 'cupboard', 'plant', 'lamp'],
    kitchen: ['stove', 'counter', 'table', 'shelf', 'crate'],
    class: ['blackboard', 'desk', 'chair', 'bench'],
    lab: ['machine', 'lab_bench', 'shelf', 'lamp'],
    street: ['lamp', 'bench', 'crate'],
    market: ['stall', 'stall', 'crate', 'sacks'],
    field: ['tree', 'fence'],
    station: ['bench', 'clock'],
  }[kind] || ['table', 'chair', 'shelf'];
}

function round3(v) { return Math.round(v * 1000) / 1000; }

export const KINDS = ['battlefield', 'camp', 'snowfield', 'tent', 'sky', 'gunner', 'room', 'shop', 'office', 'kitchen', 'class', 'lab', 'street', 'market', 'field', 'station', 'ward', 'morgue', 'hall', 'hospital', 'graveyard', 'palace', 'prison', 'village', 'airfield', 'warroom', 'deck', 'harbour', 'cabin', 'costumier', 'wireless', 'press', 'telegraph', 'carriage', 'anchorage', 'engine', 'workroom', 'gravelpit', 'geosoc', 'gallery', 'lab1953', 'sussex', 'nhm', 'solicitor', 'yard', 'meadow', 'underwater', 'bedroom', 'kebab', 'clinic', 'stage', 'runway', 'beach', 'jurassic', 'iceland', 'antarctica', 'hive', 'entrance', 'flowers', 'uvflower', 'bloomfield', 'breakfast', 'fruit', 'picnic'];
const OUT = ['street', 'field', 'station', 'market', 'hospital', 'graveyard', 'village', 'airfield', 'battlefield', 'camp', 'snowfield', 'deck', 'harbour', 'anchorage', 'gravelpit', 'sussex', 'nhm', 'yard', 'meadow', 'underwater', 'kebab', 'runway', 'beach', 'jurassic', 'iceland', 'antarctica', 'entrance', 'flowers', 'uvflower', 'bloomfield', 'breakfast', 'fruit', 'picnic'];
