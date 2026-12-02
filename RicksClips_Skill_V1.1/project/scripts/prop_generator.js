// PROP GENERATOR (browser ES module): the model library. Every model is procedural three.js geometry dressed with the
// material library (../materials/materials.js), built in PLAN metres (x right, y away from camera, z up, like Blender) and
// converted with K.at(). A model registers an anchor (where the camera aims, where a hand reaches) and may register an
// animation (water, flame, blinking LEDs) through K.anim(fn(t)).
//
// Libraries, one per category (LIBRARY below lists them for the location generator and the QC report):
//   forest   tree_oak tree_pine tree_birch bush rock grass_field fern log stump mushroom river leaves flowers
//   cave     cave_shell stalactite stalagmite crystal torch puddle boulder chest lantern
//   lab      lab_bench fume_hood monitor_wall microscope centrifuge server_rack ceiling_panel glass_wall stool
//            robot_arm sample_fridge whiteboard
//   city     building road sidewalk street_lamp car traffic_light road_sign bus_stop bench hydrant bin planter_tree crosswalk shop_front
//   nature   ocean beach dune palm cactus mountain reeds swamp_water snow_field
//   building room_shell window door stairs table chair sofa bookshelf floor_lamp rug ceiling
//   story    map backpack notebook flashlight sample_jar phone coffee_cup  (small props a hand can pick up)

export const LIBRARY = {
  forest: ['ground', 'tree_oak', 'tree_pine', 'tree_birch', 'bush', 'rock', 'grass_field', 'fern', 'log', 'stump', 'mushroom', 'river', 'leaves', 'flowers'],
  cave: ['moss', 'cave_shell', 'stalactite', 'stalagmite', 'crystal', 'torch', 'puddle', 'boulder', 'chest', 'lantern'],
  lab: ['wall_pipes', 'reagent_shelf', 'poster', 'floor_stripes', 'crate_stack', 'plant_pot', 'lab_bench', 'fume_hood', 'monitor_wall', 'microscope', 'centrifuge', 'server_rack', 'ceiling_panel', 'glass_wall', 'stool', 'robot_arm', 'sample_fridge', 'whiteboard'],
  city: ['building', 'road', 'sidewalk', 'street_lamp', 'car', 'traffic_light', 'road_sign', 'bus_stop', 'bench', 'hydrant', 'bin', 'planter_tree', 'crosswalk', 'shop_front'],
  nature: ['ocean', 'beach', 'dune', 'palm', 'cactus', 'mountain', 'reeds', 'swamp_water', 'snow_field'],
  building: ['room_shell', 'window', 'door', 'stairs', 'table', 'chair', 'sofa', 'bookshelf', 'floor_lamp', 'rug', 'ceiling'],
  story: ['map', 'backpack', 'notebook', 'flashlight', 'sample_jar', 'phone', 'coffee_cup'],
};

function rng(seed) { let s = Math.abs(Math.floor(seed * 9301 + 49297)) % 233280 || 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

/** makeKit(THREE, scene, B2T, M) -> K: the drawing helpers every model uses */
export function makeKit(THREE, scene, B2T, M) {
  const anchors = {}, anims = [], counts = {};
  const K = {
    THREE, scene, M, anchors, anims,
    at: (x, y, z = 0) => B2T([x, y, z]),
    add(obj, name, role = 'set', parent) {
      counts[name] = (counts[name] || 0) + 1; obj.name = counts[name] > 1 ? `${name}_${String(counts[name]).padStart(2, '0')}` : name;
      obj.userData.role = role; obj.traverse(o => { if (o.isMesh) { o.castShadow = role !== 'ground'; o.receiveShadow = true; if (!o.userData.role) o.userData.role = role; } });
      (parent || scene).add(obj); return obj;
    },
    mesh(geo, mat, x, y, z, name, role, parent) { const m = new THREE.Mesh(geo, typeof mat === 'string' ? M.get(mat) : mat); m.position.copy(K.at(x, y, z)); return K.add(m, name, role, parent); },
    box(w, d, h, mat, x, y, z, name, role, parent) { return K.mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z + h / 2, name, role, parent); },
    cyl(r1, r2, h, mat, x, y, z, name, role, seg = 16, parent) { return K.mesh(new THREE.CylinderGeometry(r2, r1, h, seg), mat, x, y, z + h / 2, name, role, parent); },
    ball(r, mat, x, y, z, name, role, parent) { return K.mesh(new THREE.SphereGeometry(r, 16, 12), mat, x, y, z, name, role, parent); },
    plane(w, d, mat, x, y, z, name, role = 'ground') { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), typeof mat === 'string' ? M.get(mat) : mat); m.rotation.x = -Math.PI / 2; m.position.copy(K.at(x, y, z)); m.castShadow = false; return K.add(m, name, role); },
    lamp(col, power, dist, x, y, z, name = 'lamp_globe', r = .09) {   // a glowing lens (the renderer blooms "lens"/"globe") + a real point light
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: col })); m.position.copy(K.at(x, y, z)); K.add(m, name, 'lamp'); m.castShadow = false;
      const L = new THREE.PointLight(col, power, dist, 1.6); L.position.copy(K.at(x, y, z)); scene.add(L); return L;
    },
    basic: col => new THREE.MeshBasicMaterial({ color: col }),
    std: (col, rough = .8, metal = 0) => new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal }),
    anchor(name, p) { anchors[name] = p.map(v => Math.round(v * 1000) / 1000); },
    anim(fn) { anims.push(fn); },
    text(txt, w, h, { bg = '#1b2a3a', fg = '#ffe9b0', font = 'bold 64px Arial', glow = true } = {}) {   // a sign face
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = String(txt).split('|'); lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height * (i + 1) / (lines.length + 1)));
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return glow ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .7 });
    },
  };
  return K;
}

// ------------------------------------------------------------------ models. Signature: (K, x, y, o) ; o.seed, o.s (scale), o.rot
export const MODELS = {
  // ============================== FOREST
  tree_oak(K, x, y, o = {}) { const r = rng(o.seed ?? x * 7 + y), s = o.s ?? (.8 + r() * .6), g = new K.THREE.Group();
    K.cyl(.22 * s, .14 * s, 2.4 * s, K.M.get('forest.bark', { rep: [1, 2] }), x, y, 0, 'tree_trunk', 'wood');
    for (let k = 0; k < 6; k++) { const a = k * 1.1 + r(), d = (.5 + r() * .6) * s; K.ball((.75 + r() * .5) * s, K.M.get('forest.leaf', { tint: o.tint || '#ffffff', rep: [2, 2] }), x + Math.cos(a) * d, y + Math.sin(a) * d * .7, (2.5 + r() * 1.1) * s, 'tree_crown', 'foliage'); }
    K.anchor(o.name || 'tree', [x, y - .4, 1.4 * s]); },
  tree_pine(K, x, y, o = {}) { const r = rng(o.seed ?? x * 5 + y), s = o.s ?? (.9 + r() * .7);
    K.cyl(.16 * s, .1 * s, 1.2 * s, K.M.get('forest.bark'), x, y, 0, 'tree_trunk', 'wood');
    for (let k = 0; k < 4; k++) K.mesh(new K.THREE.ConeGeometry((1.3 - k * .27) * s, 1.5 * s, 10), K.M.get('forest.leaf', { tint: '#9fc79a', rep: [2, 2] }), x, y, (1.6 + k * .85) * s, 'pine_layer', 'foliage');
    K.anchor(o.name || 'tree', [x, y - .4, 1.4 * s]); },
  tree_birch(K, x, y, o = {}) { const r = rng(o.seed ?? x * 3 + y), s = o.s ?? (.8 + r() * .5);
    K.cyl(.11 * s, .08 * s, 3.2 * s, K.std('#ece8de', .7), x, y, 0, 'birch_trunk', 'wood');
    for (let k = 0; k < 5; k++) K.box(.1 * s, .03, .04, K.std('#2a2622'), x, y - .1 * s, (.4 + k * .55) * s, 'birch_mark', 'wood');
    for (let k = 0; k < 4; k++) K.ball((.55 + r() * .3) * s, K.M.get('forest.leaf', { tint: '#e6f0a0' }), x + (r() - .5) * .9 * s, y + (r() - .5) * .5, (3 + r() * .9) * s, 'birch_crown', 'foliage');
    K.anchor(o.name || 'tree', [x, y - .3, 1.4 * s]); },
  bush(K, x, y, o = {}) { const r = rng(o.seed ?? x + y * 3), s = o.s ?? 1;
    for (let k = 0; k < 4; k++) K.ball((.35 + r() * .25) * s, K.M.get('forest.leaf', { tint: o.tint || '#d8ffc0' }), x + (r() - .5) * .8 * s, y + (r() - .5) * .4 * s, (.3 + r() * .2) * s, 'bush', 'foliage'); },
  rock(K, x, y, o = {}) { const s = o.s ?? 1, geo = new K.THREE.DodecahedronGeometry(.5 * s, 1), p = geo.attributes.position, r = rng(o.seed ?? x * 11 + y);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + (r() - .5) * .3), p.getY(i) * (.6 + r() * .2), p.getZ(i) * (1 + (r() - .5) * .3)); geo.computeVertexNormals();
    K.mesh(geo, K.M.get(o.mat || 'forest.rock'), x, y, .18 * s, 'rock', 'stone'); },
  grass_field(K, x, y, o = {}) {   // instanced grass clumps over an area (w x d), never on the acting area
    const { THREE } = K, w = o.w ?? 14, d = o.d ?? 10, n = o.n ?? 900, r = rng(o.seed ?? 5), geo = new THREE.ConeGeometry(.03, .22, 3), m = new THREE.InstancedMesh(geo, K.M.get('forest.grass', { tint: o.tint || '#ffffff' }), n), q = new THREE.Object3D();
    let k = 0; for (let i = 0; i < n * 3 && k < n; i++) { const px = x + (r() - .5) * w, py = y + (r() - .5) * d; if (o.keep && Math.abs(px - o.keep[0]) < o.keep[2] && Math.abs(py - o.keep[1]) < o.keep[3]) continue;
      q.position.copy(K.at(px, py, .15)); q.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .5); const s = .6 + r() * .8; q.scale.set(s, s * (.8 + r() * .6), s); q.updateMatrix(); m.setMatrixAt(k++, q.matrix); }
    m.count = k; K.add(m, 'grass_field', 'foliage'); },
  fern(K, x, y, o = {}) { const r = rng(o.seed ?? x + 9 * y); for (let k = 0; k < 7; k++) { const f = K.mesh(new K.THREE.PlaneGeometry(.12, .7), K.M.get('forest.leaf', { tint: '#c0ff9a' }), x, y, .3, 'fern', 'foliage'); f.material.side = K.THREE.DoubleSide; f.rotation.set(-.9 + r() * .3, k * .9, 0); } },
  log(K, x, y, o = {}) { const l = K.cyl(.22, .22, o.len ?? 2.2, K.M.get('forest.bark', { rep: [2, 1] }), x, y, .22, 'log', 'wood'); l.rotation.z = Math.PI / 2; l.position.y = .22; l.rotation.y = o.rot ?? .3; },
  stump(K, x, y) { K.cyl(.32, .28, .45, K.M.get('forest.bark'), x, y, 0, 'stump', 'wood'); K.cyl(.28, .28, .02, K.std('#c9a272'), x, y, .45, 'stump_top', 'wood'); },
  mushroom(K, x, y, o = {}) { const r = rng(o.seed ?? x + y); for (let k = 0; k < 3; k++) { const dx = (r() - .5) * .3, dy = (r() - .5) * .3; K.cyl(.025, .02, .12, K.std('#efe6d2'), x + dx, y + dy, 0, 'mush_stem', 'foliage'); K.mesh(new K.THREE.SphereGeometry(.07, 10, 6, 0, 6.3, 0, 1.6), K.std('#c23b2f', .6), x + dx, y + dy, .12, 'mush_cap', 'foliage'); } },
  river(K, x, y, o = {}) {   // a winding ribbon of moving water with stone banks, crossing the set from left to right far back
    const { THREE } = K, w = o.w ?? 30, wid = o.width ?? 2.2, seg = 40, pos = [], idx = [];
    for (let i = 0; i <= seg; i++) { const u = i / seg, px = x - w / 2 + u * w, py = y + Math.sin(u * 5 + (o.seed || 0)) * 1.2; pos.push(px, py - wid / 2, px, py + wid / 2); if (i < seg) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const geo = new THREE.BufferGeometry(), v = [], uv = []; for (let i = 0; i < pos.length; i += 2) { const p = K.at(pos[i], pos[i + 1], .03); v.push(p.x, p.y, p.z); uv.push(pos[i] / 3, (i / 2) % 2); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const mat = K.M.get('forest.water', { rep: [1, 1] }).clone(); mat.map = mat.map.clone(); mat.map.needsUpdate = true; const m = new THREE.Mesh(geo, mat); K.add(m, 'river', 'ground'); m.castShadow = false;
    K.anim(t => { mat.map.offset.x = t * .12; });
    for (let i = 0; i < 26; i++) { const u = i / 26, px = x - w / 2 + u * w, py = y + Math.sin(u * 5 + (o.seed || 0)) * 1.2; MODELS.rock(K, px, py + (i % 2 ? wid / 2 + .2 : -wid / 2 - .2), { s: .35 + (i % 3) * .15, seed: i }); }
    K.anchor('river', [x, y, .2]); },
  leaves(K, x, y, o = {}) {   // falling leaves over the set (animated, they loop)
    const { THREE } = K, n = o.n ?? 40, r = rng(o.seed ?? 3), geo = new THREE.PlaneGeometry(.09, .06), mats = ['#c9712f', '#e0a33a', '#a8462a'].map(c => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide })), L = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mats[i % 3]); const p = [x + (r() - .5) * (o.w ?? 10), y + (r() - .5) * (o.d ?? 6), r() * 4]; L.push({ m, p, sp: .3 + r() * .4, ph: r() * 6 }); K.add(m, 'leaf_fall', 'foliage'); m.castShadow = false; }
    K.anim(t => { for (const l of L) { const z = 4.2 - ((t * l.sp + l.p[2]) % 4.2); l.m.position.copy(K.at(l.p[0] + Math.sin(t * 1.3 + l.ph) * .4, l.p[1], z)); l.m.rotation.set(t * 2 + l.ph, t + l.ph, 0); } }); },
  flowers(K, x, y, o = {}) { const r = rng(o.seed ?? 4); for (let k = 0; k < (o.n ?? 14); k++) { const px = x + (r() - .5) * (o.w ?? 3), py = y + (r() - .5) * (o.d ?? 1.5); K.cyl(.01, .01, .25, K.std('#3f7a35'), px, py, 0, 'flower_stem', 'foliage', 5); K.ball(.045, K.std(['#f2d64b', '#e6655a', '#f5f5f5', '#a66be0'][k % 4], .6), px, py, .27, 'flower', 'foliage'); } },

  ground(K, x, y, o = {}) {   // the floor of an open location (forest floor, sand, snow, mud, paving), big enough for wide shots
    K.plane(o.w ?? 60, o.d ?? 60, K.M.get(o.mat || 'forest.floor', { rep: [(o.w ?? 60) / 3, (o.d ?? 60) / 3], tint: o.tint || '#ffffff' }), x, y, 0, 'ground'); },

  // ============================== CAVE
  cave_shell(K, x, y, o = {}) {   // a rough rock dome around the set: the walls and ceiling of the cave
    const { THREE } = K, R = o.r ?? 9, geo = new THREE.SphereGeometry(R, 48, 32, 0, Math.PI * 2, 0, Math.PI * .55), p = geo.attributes.position, r = rng(o.seed ?? 12);
    for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 1.3) * Math.cos(p.getZ(i) * 1.1)) * .08 + (r() - .5) * .07; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .62, p.getZ(i) * k); } geo.computeVertexNormals();
    const mat = K.M.get('cave.rock', { rep: [10, 5], tint: o.tint || '#ffffff' }).clone(); mat.side = THREE.BackSide;
    const m = new THREE.Mesh(geo, mat); m.position.copy(K.at(x, y, -.2)); K.add(m, 'cave_shell', 'stone'); m.castShadow = false;
    K.plane(R * 2.2, R * 2.2, K.M.get('cave.floor', { rep: [6, 6] }), x, y, 0, 'cave_floor'); },
  stalactite(K, x, y, o = {}) { const h = o.h ?? 1.2; const m = K.mesh(new K.THREE.ConeGeometry(o.r ?? .18, h, 8), K.M.get('cave.wet'), x, y, (o.top ?? 5.2) - h / 2, 'stalactite', 'stone'); m.rotation.x = Math.PI; },
  stalagmite(K, x, y, o = {}) { const h = o.h ?? 1.0; K.mesh(new K.THREE.ConeGeometry(o.r ?? .25, h, 8), K.M.get('cave.rock'), x, y, h / 2, 'stalagmite', 'stone'); },
  crystal(K, x, y, o = {}) { const r = rng(o.seed ?? x + y); const g = o.glow || '#7fe0ff';
    for (let k = 0; k < 5; k++) { const h = .3 + r() * .6, m = K.mesh(new K.THREE.OctahedronGeometry(.12 + r() * .08, 0), K.M.get('cave.crystal', { tint: g, glow: g }), x + (r() - .5) * .4, y + (r() - .5) * .3, h * .5, 'crystal', 'lamp'); m.scale.set(1, h * 4, 1); m.rotation.z = (r() - .5) * .6; }
    const L = new K.THREE.PointLight(g, 1.6, 4, 1.8); L.position.copy(K.at(x, y, .6)); K.scene.add(L); K.anchor(o.name || 'crystal', [x, y - .3, .5]); },
  torch(K, x, y, o = {}) {   // a wall torch: bracket, flame that flickers, warm light
    const z = o.z ?? 1.7; K.cyl(.03, .05, .45, K.std('#3a2a1e'), x, y, z - .45, 'torch_stick', 'wood', 8);
    const f = K.mesh(new K.THREE.ConeGeometry(.08, .26, 8), K.basic('#ffb347'), x, y, z + .1, 'torch_flame_globe', 'lamp');
    const L = new K.THREE.PointLight('#ff9a3c', o.power ?? 3.2, 7, 1.5); L.position.copy(K.at(x, y - .15, z + .15)); K.scene.add(L);
    const ph = x * 3 + y; K.anim(t => { const k = .85 + .15 * Math.sin(t * 17 + ph) * Math.sin(t * 7.3 + ph); L.intensity = (o.power ?? 3.2) * k; f.scale.set(1, .9 + .25 * k, 1); }); },
  puddle(K, x, y, o = {}) { const m = K.mesh(new K.THREE.CircleGeometry(o.r ?? .6, 24), K.M.get('forest.water'), x, y, .015, 'puddle', 'ground'); m.rotation.x = -Math.PI / 2; m.scale.set(1, (o.k ?? .6), 1); },
  boulder(K, x, y, o = {}) { MODELS.rock(K, x, y, { s: o.s ?? 1.8, mat: 'cave.rock', seed: o.seed }); },
  chest(K, x, y, o = {}) { K.box(.7, .45, .4, K.M.get('building.wood'), x, y, 0, 'chest_body', 'wood'); K.mesh(new K.THREE.CylinderGeometry(.225, .225, .7, 12, 1, false, 0, Math.PI), K.M.get('building.wood'), x, y, .4, 'chest_lid', 'wood').rotation.set(0, 0, Math.PI / 2);
    for (const dx of [-.3, .3]) K.box(.05, .47, .6, K.std('#b08a3f', .35, .8), x + dx, y, 0, 'chest_band', 'metal'); K.anchor(o.name || 'chest', [x, y - .3, .45]); },
  lantern(K, x, y, o = {}) { const z = o.z ?? 0; K.box(.16, .16, .26, K.M.get('lab.glass'), x, y, z, 'lantern_glass', 'glass'); K.box(.2, .2, .03, K.std('#2a2a2a'), x, y, z + .26, 'lantern_top', 'metal');
    K.lamp('#ffd27a', 2.2, 5, x, y, z + .13, 'lantern_globe', .05); K.anchor(o.name || 'lantern', [x, y, z + .15]); },

  // ============================== LAB (modern)
  lab_bench(K, x, y, o = {}) { const w = o.w ?? 2.4; K.box(w, .8, .9, K.M.get('lab.white'), x, y, 0, 'bench_body', 'set'); K.box(w + .05, .85, .05, K.M.get('lab.accent'), x, y, .9, 'bench_top', 'set');
    for (let k = 0; k < 4; k++) K.cyl(.05, .04, .18 + k * .04, K.M.get('lab.glass'), x - w / 2 + .4 + k * .25, y + .2, .95, 'beaker', 'glass', 12);
    K.anchor(o.name || 'bench', [x, y - .5, 1.0]); },
  fume_hood(K, x, y) { K.box(1.6, .8, 2.2, K.M.get('lab.white'), x, y, 0, 'hood_body', 'set'); K.box(1.4, .05, .9, K.M.get('lab.glass'), x, y - .41, 1.0, 'hood_sash', 'glass'); K.lamp('#e8fbff', 1.5, 3, x, y - .2, 1.9, 'hood_lamp', .05); },
  monitor_wall(K, x, y, o = {}) {   // a wall of screens with live graphs (the canvas redraws every frame from t)
    const { THREE } = K, n = o.n ?? 3;
    for (let i = 0; i < n; i++) { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const m = K.mesh(new THREE.PlaneGeometry(1.1, .68), new THREE.MeshBasicMaterial({ map: tex }), x - (n - 1) * .6 + i * 1.2, y, 1.75, 'monitor_screen', 'lamp');
      K.box(1.2, .06, .78, K.std('#1b1f24', .4, .4), x - (n - 1) * .6 + i * 1.2, y + .04, 1.36, 'monitor_frame', 'metal');
      K.anim(t => { g.fillStyle = '#071521'; g.fillRect(0, 0, 256, 160); g.strokeStyle = ['#2ad4ff', '#7dff9a', '#ffcf5a'][i % 3]; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 64; k++) { const xx = k * 4, yy = 80 + Math.sin(k * .3 + t * 3 + i) * 30 * Math.sin(t + i); k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); g.fillStyle = '#2ad4ff'; g.fillRect(8, 140, 40 + 200 * ((t * .2 + i * .3) % 1), 8); tex.needsUpdate = true; }); }
    K.anchor(o.name || 'monitors', [x, y - .5, 1.7]); },
  microscope(K, x, y, o = {}) { const z = o.z ?? .95; K.box(.24, .3, .04, K.std('#2b2f36', .4, .5), x, y, z, 'mic_base', 'metal'); K.cyl(.025, .025, .34, K.std('#e6e8ea', .3, .6), x, y + .08, z, 'mic_arm', 'metal', 8);
    const t = K.cyl(.035, .03, .22, K.std('#2b2f36', .3, .6), x, y, z + .3, 'mic_tube', 'metal', 10); t.rotation.x = -.35; K.anchor(o.name || 'microscope', [x, y, z + .2]); },
  centrifuge(K, x, y, o = {}) { const z = o.z ?? .95; K.cyl(.2, .2, .2, K.M.get('lab.white'), x, y, z, 'centrifuge', 'set', 20); K.lamp('#7dff9a', .3, 1, x, y - .2, z + .12, 'cent_led_lens', .015); },
  server_rack(K, x, y, o = {}) { K.box(.7, .8, 2.1, K.std('#1d2228', .5, .5), x, y, 0, 'rack', 'metal'); const leds = [];
    for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const m = K.mesh(new K.THREE.PlaneGeometry(.03, .03), K.basic('#2aff7a'), x - .2 + i * .1, y - .41, .3 + j * .2, 'rack_led_lens', 'lamp'); leds.push(m); }
    K.anim(t => leds.forEach((m, k) => { m.visible = Math.sin(t * (3 + k % 5) + k) > -.3; })); },
  ceiling_panel(K, x, y, o = {}) { const z = o.z ?? 3.4; K.box(1.2, .6, .05, K.basic('#f4fbff'), x, y, z, 'ceiling_panel_lit', 'lamp'); const L = new K.THREE.PointLight(o.col || '#eef7ff', o.power ?? 1.5, 8, 1.4); L.position.copy(K.at(x, y, z - .3)); K.scene.add(L); },
  glass_wall(K, x, y, o = {}) { const w = o.w ?? 4; K.box(w, .04, 2.6, K.M.get('lab.glass'), x, y, 0, 'glass_wall', 'glass'); for (let k = 0; k <= w; k += 1.3) K.box(.05, .06, 2.6, K.M.get('lab.steel'), x - w / 2 + k, y, 0, 'glass_mullion', 'metal'); },
  stool(K, x, y) { K.cyl(.03, .03, .65, K.M.get('lab.steel'), x, y, 0, 'stool_post', 'metal', 8); K.cyl(.2, .2, .05, K.std('#22282e', .6), x, y, .65, 'stool_seat', 'set', 18); },
  robot_arm(K, x, y, o = {}) {   // an industrial arm that keeps working in the background
    const { THREE } = K, base = K.cyl(.3, .25, .3, K.M.get('lab.white'), x, y, 0, 'arm_base', 'set'), g = new THREE.Group(); g.position.copy(K.at(x, y, .3)); K.add(g, 'arm_pivot', 'set');
    const a1 = new THREE.Mesh(new THREE.BoxGeometry(.16, .9, .16), K.M.get('lab.accent')); a1.position.y = .45; g.add(a1); const j = new THREE.Group(); j.position.y = .9; g.add(j);
    const a2 = new THREE.Mesh(new THREE.BoxGeometry(.12, .7, .12), K.M.get('lab.white')); a2.position.y = .35; j.add(a2);
    K.anim(t => { g.rotation.y = Math.sin(t * .8) * .9; j.rotation.z = -.6 + Math.sin(t * 1.3) * .4; a1.rotation.z = 0; }); K.anchor(o.name || 'robot_arm', [x, y, 1.0]); },
  sample_fridge(K, x, y) { K.box(.8, .7, 1.9, K.M.get('lab.white'), x, y, 0, 'fridge', 'set'); K.box(.7, .02, 1.6, K.M.get('lab.glass'), x, y - .36, .15, 'fridge_door', 'glass');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) K.cyl(.03, .03, .1, K.std(['#e65a5a', '#5ab0e6', '#e6d25a'][(i + j) % 3], .4), x - .22 + i * .15, y - .1, .35 + j * .38, 'fridge_vial', 'glass', 8);
    K.lamp('#cfefff', .6, 1.5, x, y - .2, 1.75, 'fridge_light', .03); },
  whiteboard(K, x, y, o = {}) { K.box(2.2, .04, 1.2, K.text(o.text || 'E = mc²|  ∑ f(x)', 2.2, 1.2, { bg: '#f8f8f6', fg: '#2a4a8a', font: 'bold 54px Arial', glow: false }), x, y, 1.0, 'whiteboard', 'set'); },

  wall_pipes(K, x, y, o = {}) {   // pipes and a cable tray along a wall: lines that give a plain wall depth
    const w = o.w ?? 8, z = o.z ?? 3.1;
    for (let k = 0; k < 3; k++) { const m = K.cyl(.05 + k * .015, .05 + k * .015, w, K.M.get(k === 1 ? 'lab.accent' : 'lab.steel'), x, y, z - k * .16, 'pipe', 'metal', 10); m.rotation.z = Math.PI / 2; m.position.y = z - k * .16; }
    K.box(w, .3, .06, K.M.get('lab.steel'), x, y - .2, z + .12, 'cable_tray', 'metal');
    for (let k = -w / 2; k <= w / 2; k += 1.2) K.box(.06, .12, .32, K.M.get('lab.steel'), x + k, y - .05, z - .3, 'pipe_clamp', 'metal'); },
  reagent_shelf(K, x, y, o = {}) { const r = rng(o.seed ?? x * 3 + y); K.box(1.6, .35, .04, K.M.get('lab.steel'), x, y, 1.5, 'rshelf', 'metal'); K.box(1.6, .35, .04, K.M.get('lab.steel'), x, y, 1.95, 'rshelf', 'metal');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) K.cyl(.05, .045, .14 + r() * .12, K.std(['#e65a5a', '#5ab0e6', '#e6d25a', '#7dbf5a', '#c07ae6', '#f2f2ee'][(i + j * 3) % 6], .3), x - .66 + i * .22, y, 1.54 + j * .45, 'reagent', 'glass', 10); },
  poster(K, x, y, o = {}) { K.box(o.w ?? .9, .02, o.h ?? 1.2, K.text(o.text || 'SAFETY|FIRST', o.w ?? .9, o.h ?? 1.2, { bg: o.bg || '#f2f2ee', fg: o.fg || '#c23b2f', font: 'bold 70px Arial', glow: false }), x, y, o.z ?? 1.2, 'poster', 'paper'); },
  floor_stripes(K, x, y, o = {}) { const w = o.w ?? 10; for (let k = 0; k < (o.n ?? 2); k++) K.plane(w, .12, K.basic(o.col || '#e6c23a'), x, y + k * (o.gap ?? 2.6), .012, 'floor_stripe'); },
  crate_stack(K, x, y, o = {}) { const r = rng(x + y); for (let k = 0; k < (o.n ?? 3); k++) K.box(.6, .45, .4, K.std(o.col || ['#3a6a9a', '#c9d2da', '#2f8a7a'][k % 3], .6), x + (r() - .5) * .2, y + (k % 2) * .5, Math.floor(k / 2) * .4, 'crate', 'set'); },
  plant_pot(K, x, y) { K.cyl(.22, .18, .45, K.std('#e6e8ea', .5), x, y, 0, 'pot', 'set', 14); MODELS.bush(K, x, y, { s: .55, tint: '#bfffb0' }); },
  moss(K, x, y, o = {}) { const m = K.mesh(new K.THREE.CircleGeometry(o.r ?? .7, 12), K.M.get('forest.moss'), x, y, .02, 'moss', 'ground'); m.rotation.x = -Math.PI / 2; },

  // ============================== CITY
  building(K, x, y, o = {}) {   // floors of lit and dark windows over a ground floor; o.w o.h o.mat o.lit
    const w = o.w ?? 6, h = o.h ?? 12, d = o.d ?? 4, r = rng(o.seed ?? x * 13 + y);
    K.box(w, d, h, K.M.get(o.mat || 'city.brick', { tint: o.tint || '#ffffff', rep: [w / 2, h / 2] }), x, y + d / 2, 0, 'building_body', 'stone');
    K.box(w + .2, d + .2, .3, K.M.get('city.concrete'), x, y + d / 2, h, 'building_roof', 'stone');
    for (let f = 1; f < h / 3; f++) for (let i = 0; i < Math.floor(w / 1.4); i++) { const wx = x - w / 2 + .7 + i * 1.4 + (w % 1.4) / 2, lit = r() < (o.lit ?? .45);
      K.mesh(new K.THREE.PlaneGeometry(.8, 1.2), lit ? K.basic(['#ffe2a6', '#ffd27a', '#cfe8ff'][(r() * 3) | 0]) : K.M.get('city.glass'), wx, y - .01, f * 3 + 1.2, lit ? 'building_window_lit' : 'building_window', lit ? 'lamp' : 'glass').rotation.set(0, 0, 0); } },
  shop_front(K, x, y, o = {}) {   // a ground-floor shop: glass front, awning, glowing sign with its name, goods in the window
    const w = o.w ?? 4; K.box(w, .1, 2.6, K.M.get('city.glass'), x, y - .05, .3, 'shop_glass', 'glass');
    const aw = K.box(w + .4, 1.0, .08, K.M.get('city.awning', { tint: o.col || '#ffffff' }), x, y - .6, 3.0, 'shop_awning', 'cloth'); aw.rotation.x = .25;
    K.box(w * .8, .08, .6, K.text(o.name || 'SHOP', w * .8, .6, { bg: o.signBg || '#2a1a1a', fg: o.signFg || '#ffd27a' }), x, y - .1, 3.3, 'shop_sign_lit', 'lamp');
    for (let k = 0; k < 5; k++) K.box(.35, .3, .35 + (k % 2) * .2, K.std(['#e6655a', '#f2d64b', '#5ab0e6', '#7dbf5a'][k % 4], .6), x - w / 2 + .6 + k * (w - 1.2) / 4, y + .2, .3, 'shop_goods', 'set');
    const L = new K.THREE.PointLight('#ffe2a6', 2.2, 6, 1.6); L.position.copy(K.at(x, y - .8, 2.2)); K.scene.add(L); K.anchor(o.anchor || 'shop', [x, y - .5, 1.5]); },
  road(K, x, y, o = {}) { const w = o.w ?? 40, d = o.d ?? 7; K.plane(w, d, K.M.get('city.asphalt', { rep: [w / 4, d / 4] }), x, y, .01, 'road');
    for (let k = -w / 2 + 1; k < w / 2; k += 3) K.plane(1.6, .14, K.basic('#efe7c9'), x + k, y, .02, 'road_line'); },
  sidewalk(K, x, y, o = {}) { const w = o.w ?? 40, d = o.d ?? 3; K.box(w, d, .15, K.M.get('city.sidewalk', { rep: [w / 1.5, d / 1.5] }), x, y, 0, 'sidewalk', 'stone'); K.box(w, .2, .17, K.M.get('city.concrete'), x, y - d / 2, 0, 'curb', 'stone'); },
  street_lamp(K, x, y, o = {}) { K.cyl(.07, .05, 4.2, K.M.get('city.metal'), x, y, 0, 'lamp_post', 'metal', 10); K.box(.9, .1, .08, K.M.get('city.metal'), x + .4 * (o.dir ?? 1), y, 4.1, 'lamp_arm', 'metal');
    K.lamp('#ffe6b0', o.power ?? 4.5, 10, x + .8 * (o.dir ?? 1), y, 3.95, 'street_lamp_globe', .14); },
  car(K, x, y, o = {}) {   // a small city car; o.col, o.rot (radians around up), o.drive = m/s (moves along x and wraps)
    const { THREE } = K, g = new THREE.Group(), paint = K.M.get('city.carpaint', { tint: o.col || '#c23b2f' }), glass = K.M.get('city.glass');
    const part = (geo, mat, px, py, pz, name, role = 'metal') => { const m = new THREE.Mesh(geo, mat); m.position.set(px, pz, -py); m.name = name; m.userData.role = role; m.castShadow = true; g.add(m); return m; };
    part(new THREE.BoxGeometry(3.6, .7, 1.7), paint, 0, 0, .55, 'car_body'); part(new THREE.BoxGeometry(2.0, .6, 1.5), glass, -.2, 0, 1.15, 'car_cabin', 'glass');
    for (const [wx, wy] of [[-1.15, -.85], [1.15, -.85], [-1.15, .85], [1.15, .85]]) { const w = part(new THREE.CylinderGeometry(.34, .34, .22, 16), K.std('#1a1a1a', .9), wx, wy, .34, 'car_wheel'); w.rotation.x = Math.PI / 2; }
    for (const wy of [-.55, .55]) { part(new THREE.CircleGeometry(.12, 12), K.basic('#fff3c4'), 1.81, wy, .65, 'car_headlight_lens', 'lamp').rotation.y = Math.PI / 2; part(new THREE.CircleGeometry(.1, 12), K.basic('#ff3a2a'), -1.81, wy, .65, 'car_tail_lens', 'lamp').rotation.y = -Math.PI / 2; }
    g.position.copy(K.at(x, y, 0)); g.rotation.y = o.rot ?? 0; K.add(g, o.name || 'car', 'metal');
    if (o.drive) { const span = o.span ?? 40; K.anim(t => { g.position.x = ((x + o.drive * t + span / 2) % span + span) % span - span / 2; }); }
    K.anchor(o.name || 'car', [x, y - 1, .8]); },
  traffic_light(K, x, y) { K.cyl(.06, .06, 3.2, K.M.get('city.metal'), x, y, 0, 'tl_post', 'metal', 8); K.box(.3, .25, .9, K.std('#1d2228', .5), x, y, 3.2, 'tl_box', 'metal');
    const cols = ['#ff3a2a', '#ffc23a', '#3aff7a'], ls = cols.map((c, i) => K.mesh(new K.THREE.CircleGeometry(.09, 12), K.basic(c), x, y - .13, 3.95 - i * .27, 'tl_lens', 'lamp'));
    K.anim(t => { const ph = Math.floor(t / 3) % 3; ls.forEach((m, i) => m.material.color.set(i === [0, 2, 1][ph] ? cols[i] : '#222')); }); },
  road_sign(K, x, y, o = {}) { K.cyl(.035, .035, 2.4, K.M.get('city.metal'), x, y, 0, 'sign_post', 'metal', 8); K.box(.7, .03, .7, K.text(o.text || 'STOP', .7, .7, { bg: o.bg || '#c23b2f', fg: '#ffffff', font: 'bold 120px Arial', glow: false }), x, y - .03, 2.1, 'road_sign', 'set'); },
  bus_stop(K, x, y) { K.box(2.6, .05, 2.3, K.M.get('city.glass'), x, y + .6, 0, 'bus_glass', 'glass'); K.box(2.8, 1.4, .08, K.M.get('city.metal'), x, y, 2.3, 'bus_roof', 'metal'); MODELS.bench(K, x, y + .3); K.box(.9, .05, 1.4, K.text('BUS|42', .9, 1.4, { bg: '#1a4a8a', fg: '#fff' }), x + 1.3, y + .55, .6, 'bus_sign_lit', 'lamp'); },
  bench(K, x, y) { K.box(1.6, .45, .06, K.M.get('building.wood'), x, y, .45, 'bench_seat', 'wood'); K.box(1.6, .06, .4, K.M.get('building.wood'), x, y + .2, .5, 'bench_back', 'wood'); for (const dx of [-.7, .7]) K.box(.06, .45, .45, K.M.get('city.metal'), x + dx, y, 0, 'bench_leg', 'metal'); },
  hydrant(K, x, y) { K.cyl(.14, .12, .6, K.std('#c23b2f', .5, .3), x, y, 0, 'hydrant', 'metal', 12); K.ball(.13, K.std('#c23b2f', .5, .3), x, y, .62, 'hydrant_cap', 'metal'); },
  bin(K, x, y) { K.cyl(.25, .22, .85, K.std('#2f5a3a', .6, .3), x, y, 0, 'bin', 'metal', 14); },
  planter_tree(K, x, y) { K.box(1.0, 1.0, .5, K.M.get('city.concrete'), x, y, 0, 'planter', 'stone'); MODELS.tree_oak(K, x, y, { s: .7 }); },
  crosswalk(K, x, y, o = {}) { for (let k = 0; k < 8; k++) K.plane(.5, o.d ?? 6, K.basic('#efefe8'), x - 3.5 + k, y, .025, 'crosswalk'); },

  // ============================== NATURE
  ocean(K, x, y, o = {}) { const { THREE } = K, geo = new THREE.PlaneGeometry(o.w ?? 80, o.d ?? 40, 60, 30), m = K.plane(o.w ?? 80, o.d ?? 40, K.M.get('nature.water', { rep: [10, 6] }), x, y, .02, 'ocean'); m.geometry = geo; const p = geo.attributes.position, z0 = Float32Array.from(p.array);
    K.anim(t => { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(z0[i * 3] * .4 + t * 1.5) * .12 + Math.cos(z0[i * 3 + 1] * .3 + t) * .08); p.needsUpdate = true; }); },
  beach(K, x, y, o = {}) { K.plane(o.w ?? 40, o.d ?? 14, K.M.get('nature.sand', { rep: [10, 4] }), x, y, .01, 'beach'); },
  dune(K, x, y, o = {}) { const m = K.ball(o.r ?? 4, K.M.get('nature.sand', { rep: [3, 3] }), x, y, -(o.r ?? 4) * .7, 'dune', 'ground'); m.scale.set(1.8, .6, 1); },
  palm(K, x, y, o = {}) { const s = o.s ?? 1; for (let k = 0; k < 6; k++) K.cyl(.13 * s, .12 * s, .7 * s, K.M.get('forest.bark'), x + k * .06 * s, y, k * .68 * s, 'palm_trunk', 'wood', 8);
    for (let k = 0; k < 7; k++) { const f = K.mesh(new K.THREE.PlaneGeometry(.45 * s, 2.2 * s), K.M.get('forest.leaf', { tint: '#d0ff9a' }), x + .36 * s, y, 4.2 * s, 'palm_leaf', 'foliage'); f.material.side = K.THREE.DoubleSide; f.rotation.set(-1.0, k * .9, 0); f.translateY(1 * s); } },
  cactus(K, x, y, o = {}) { const s = o.s ?? 1, c = K.std('#4f8a3a', .7); K.cyl(.22 * s, .22 * s, 2 * s, c, x, y, 0, 'cactus', 'foliage', 12); K.cyl(.13 * s, .13 * s, .7 * s, c, x + .38 * s, y, .9 * s, 'cactus_arm', 'foliage', 10); },
  mountain(K, x, y, o = {}) { const h = o.h ?? 14, geo = new K.THREE.ConeGeometry(o.r ?? 10, h, 9, 4), p = geo.attributes.position, r = rng(o.seed ?? x);
    for (let i = 0; i < p.count; i++) if (p.getY(i) < h / 2 - .1) p.setXYZ(i, p.getX(i) * (1 + (r() - .5) * .25), p.getY(i), p.getZ(i) * (1 + (r() - .5) * .25)); geo.computeVertexNormals();
    K.mesh(geo, K.M.get(o.snow ? 'nature.snow' : 'nature.rock', { rep: [4, 4], tint: o.tint || '#ffffff' }), x, y, h / 2, 'mountain', 'stone'); },
  reeds(K, x, y, o = {}) { const r = rng(o.seed ?? 2); for (let k = 0; k < (o.n ?? 20); k++) K.cyl(.015, .01, .9 + r() * .6, K.std('#7a8a4a'), x + (r() - .5) * (o.w ?? 3), y + (r() - .5), 0, 'reed', 'foliage', 4); },
  swamp_water(K, x, y, o = {}) { K.plane(o.w ?? 10, o.d ?? 6, K.M.get('nature.mud', { rep: [4, 3] }), x, y, .015, 'swamp'); K.plane((o.w ?? 10) * .8, (o.d ?? 6) * .6, K.M.get('nature.water', { tint: '#8fa070' }), x, y, .02, 'swamp_water'); },
  snow_field(K, x, y, o = {}) { K.plane(o.w ?? 40, o.d ?? 30, K.M.get('nature.snow', { rep: [10, 8] }), x, y, .01, 'snow'); },

  // ============================== BUILDING
  room_shell(K, x, y, o = {}) {   // floor, 3 walls, ceiling, a window and a door; o.w o.d o.h o.floor o.wall
    const w = o.w ?? 10, d = o.d ?? 8, h = o.h ?? 3.6, wall = K.M.get(o.wall || 'building.plaster', { tint: o.wallTint || '#ffffff', rep: [w / 2, h / 2] });
    K.box(w, d, .1, K.M.get(o.floor || 'building.wood', { rep: [w / 2, d / 2], tint: o.floorTint || '#ffffff' }), x, y + d / 2 - 2, -.1, 'floor', 'ground');
    K.box(w, .2, h, wall, x, y + d - 2, 0, 'wall_back', 'plaster'); K.box(.2, d, h, wall, x - w / 2, y + d / 2 - 2, 0, 'wall_left', 'plaster'); K.box(.2, d, h, wall, x + w / 2, y + d / 2 - 2, 0, 'wall_right', 'plaster');
    if (o.ceiling !== false) K.box(w, d, .1, K.M.get(o.ceilingMat || 'lab.panel', { rep: [w / 2, d / 2] }), x, y + d / 2 - 2, h, 'ceiling', 'plaster');
    K.anchor('back', [x, y + d - 2.4, 1.4]); return { back: y + d - 2.1, w, h }; },
  window(K, x, y, o = {}) { const w = o.w ?? 1.6, h = o.h ?? 1.6, z = o.z ?? 1.0; K.box(w + .14, .14, h + .14, K.M.get('building.wood'), x, y, z - .07, 'window_frame', 'wood');
    K.box(w, .05, h, K.basic(o.sky || '#dff0ff'), x, y - .06, z, 'window_light', 'lamp'); K.box(.05, .1, h, K.M.get('building.wood'), x, y - .08, z, 'window_bar', 'wood');
    const L = new K.THREE.PointLight(o.sky || '#eaf3ff', o.power ?? 2.0, 7, 1.5); L.position.copy(K.at(x, y - 1.2, z + h / 2)); K.scene.add(L); },
  door(K, x, y, o = {}) { K.box(1.0, .08, 2.15, K.M.get('building.wood', { tint: o.tint || '#b08a6a' }), x, y - .04, 0, 'door', 'wood'); K.ball(.04, K.std('#c9a23f', .3, .8), x + .38, y - .1, 1.0, 'door_knob', 'metal'); K.anchor('door', [x, y - .5, 0]); },
  stairs(K, x, y, o = {}) { const n = o.n ?? 8; for (let k = 0; k < n; k++) K.box(o.w ?? 1.4, .32, .2 * (k + 1), K.M.get(o.mat || 'building.wood'), x, y + k * .32, 0, 'stair', 'wood'); },
  table(K, x, y, o = {}) { K.box(o.w ?? 1.6, o.d ?? .9, .06, K.M.get('building.wood'), x, y, .74, 'table_top', 'wood'); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(.07, .07, .74, K.M.get('building.wood'), x + sx * ((o.w ?? 1.6) / 2 - .1), y + sy * ((o.d ?? .9) / 2 - .1), 0, 'table_leg', 'wood'); K.anchor(o.name || 'table', [x, y - .5, .8]); },
  chair(K, x, y) { K.box(.45, .45, .05, K.M.get('building.wood'), x, y, .45, 'chair_seat', 'wood'); K.box(.45, .05, .5, K.M.get('building.wood'), x, y + .2, .5, 'chair_back', 'wood'); },
  sofa(K, x, y, o = {}) { const f = K.M.get('building.fabric', { tint: o.col || '#7a3a3a' }); K.box(2, .85, .45, f, x, y, 0, 'sofa_seat', 'cloth'); K.box(2, .25, .5, f, x, y + .32, .45, 'sofa_back', 'cloth'); },
  bookshelf(K, x, y) { K.box(1.6, .35, 2.0, K.M.get('building.wood'), x, y, 0, 'shelf', 'wood'); const r = rng(x + y); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) K.box(.12, .25, .3 + r() * .1, K.std(['#8a2f2f', '#2f5a8a', '#c9a23f', '#3f7a4a'][(i + j) % 4], .8), x - .7 + i * .16, y - .03, .2 + j * .45, 'book', 'set'); },
  floor_lamp(K, x, y) { K.cyl(.03, .03, 1.6, K.M.get('city.metal'), x, y, 0, 'flamp_post', 'metal', 8); K.mesh(new K.THREE.CylinderGeometry(.15, .25, .3, 14, 1, true), K.std('#f2e6c8', .8), x, y, 1.65, 'flamp_shade', 'cloth'); K.lamp('#ffd9a0', 2.0, 5, x, y, 1.6, 'flamp_globe', .06); },
  rug(K, x, y, o = {}) { K.plane(o.w ?? 2.6, o.d ?? 1.8, K.M.get('building.fabric', { tint: o.col || '#8a4a3a' }), x, y, .012, 'rug'); },
  ceiling(K, x, y, o = {}) { K.box(o.w ?? 10, o.d ?? 8, .1, K.M.get('lab.panel'), x, y, o.h ?? 3.6, 'ceiling', 'plaster'); },

  // ============================== STORY PROPS (small, on a surface; o.z = surface height). A hand can take them.
  map(K, x, y, o = {}) { const z = o.z ?? .8; const m = K.box(.5, .35, .006, K.text('✕ ~~ ⌂', .5, .35, { bg: '#e8d4a2', fg: '#8a2f2f', font: 'bold 90px Arial', glow: false }), x, y, z, 'map', 'paper'); K.anchor(o.name || 'map', [x, y, z + .02]); return m; },
  backpack(K, x, y, o = {}) { const z = o.z ?? 0; K.box(.38, .25, .5, K.M.get('building.fabric', { tint: '#c9712f' }), x, y, z, 'backpack', 'cloth'); K.anchor(o.name || 'backpack', [x, y, z + .3]); },
  notebook(K, x, y, o = {}) { const z = o.z ?? .8; K.box(.22, .3, .03, K.std('#2f5a8a', .7), x, y, z, 'notebook', 'paper'); K.anchor(o.name || 'notebook', [x, y, z + .02]); },
  flashlight(K, x, y, o = {}) { const z = o.z ?? .8; const m = K.cyl(.035, .035, .24, K.std('#2b2f36', .4, .6), x, y, z, 'flashlight', 'metal', 10); m.rotation.z = Math.PI / 2; m.position.y += .03; K.anchor(o.name || 'flashlight', [x, y, z + .04]); },
  sample_jar(K, x, y, o = {}) { const z = o.z ?? .95; K.cyl(.06, .06, .14, K.M.get('lab.glass'), x, y, z, 'sample_jar', 'glass', 14); K.ball(.05, K.basic('#7dff9a'), x, y, z + .06, 'sample_glow', 'lamp'); K.anchor(o.name || 'sample_jar', [x, y, z + .07]); },
  phone(K, x, y, o = {}) { const z = o.z ?? .8; K.box(.08, .16, .01, K.basic('#2ad4ff'), x, y, z, 'phone_screen', 'lamp'); K.anchor(o.name || 'phone', [x, y, z]); },
  coffee_cup(K, x, y, o = {}) { const z = o.z ?? .8; K.cyl(.045, .04, .1, K.std('#f2f2ee', .4), x, y, z, 'cup', 'set', 14); K.anchor(o.name || 'coffee_cup', [x, y, z + .05]); },
};

/** build(K, kind, x, y, o) - one call for every model; unknown kinds throw so a bad Location Bible fails loudly */
export function build(K, kind, x, y, o = {}) { const fn = MODELS[kind]; if (!fn) throw new Error('prop_generator: no model "' + kind + '"'); return fn(K, x, y, o); }
