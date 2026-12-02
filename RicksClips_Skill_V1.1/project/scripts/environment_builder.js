// ENVIRONMENT BUILDER (browser ES module). Turns one location of the Location Bible into a three.js scene.
// The Location Bible (location_generator.js) already decided everything: biome, time, season, weather, palette, light,
// and the exact place of every object in three depth layers (fg / mid / bg). This file only executes that plan, so a
// location is identical every time it is built (continuity), and adds what lives in time: weather particles, water,
// flames, screens, cars, and objects a character has taken (hidden from their old place from the moment of taking).
//
// A generated set module (scenes/<film>/sets/<loc>.js) is three lines:
//   import { buildEnvironment } from './lib/environment_builder.js';
//   export const spec = { ...one location of the bible... };
//   export function build(THREE, scene, film, ctx) { return buildEnvironment(THREE, scene, film, ctx, spec); }
// At render time lib/ holds environment_builder.js, prop_generator.js and materials.js side by side (render_pipeline.js
// copies them), which is why the imports below are flat.
import { makeKit, build as buildModel } from './prop_generator.js';
import { makeMaterials } from './materials.js';

function rng(seed) { let s = Math.abs(Math.floor(seed * 9301 + 49297)) % 233280 || 7; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

// ---- weather and air: each returns an update(t)
const WEATHER = {
  rain(K, o) { const { THREE } = K, n = o.n ?? 900, r = rng(3), pos = new Float32Array(n * 6), base = [];
    for (let i = 0; i < n; i++) base.push([(r() - .5) * 24, r() * 18 - 4, r() * 8]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#cfe3f2', transparent: true, opacity: .45 })); K.add(lines, 'rain', 'fx'); lines.frustumCulled = false;
    return t => { for (let i = 0; i < n; i++) { const [x, y, z0] = base[i], z = 8 - ((t * 9 + z0) % 8), a = K.at(x, y, z), b = K.at(x - .05, y, z + .35); pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); } geo.attributes.position.needsUpdate = true; }; },
  snow(K, o) { const { THREE } = K, n = o.n ?? 600, r = rng(5), pos = new Float32Array(n * 3), base = [];
    for (let i = 0; i < n; i++) base.push([(r() - .5) * 24, r() * 18 - 4, r() * 7, r() * 6]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: .07 })); K.add(p, 'snow', 'fx'); p.frustumCulled = false;
    return t => { for (let i = 0; i < n; i++) { const [x, y, z0, ph] = base[i], z = 7 - ((t * .9 + z0) % 7), a = K.at(x + Math.sin(t + ph) * .3, y, z); pos.set([a.x, a.y, a.z], i * 3); } geo.attributes.position.needsUpdate = true; }; },
  motes(K, o) {   // dust in a light beam (lab, cave) or fireflies (forest dusk): slow drifting glowing points
    const { THREE } = K, n = o.n ?? 160, r = rng(o.seed ?? 9), pos = new Float32Array(n * 3), base = [];
    for (let i = 0; i < n; i++) base.push([(r() - .5) * (o.w ?? 10), r() * (o.d ?? 8) - 1, .3 + r() * (o.h ?? 3), r() * 6]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: o.color || '#fff2c4', size: o.size ?? .04, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); K.add(p, 'motes', 'fx'); p.frustumCulled = false;
    return t => { for (let i = 0; i < n; i++) { const [x, y, z, ph] = base[i], a = K.at(x + Math.sin(t * .4 + ph) * .4, y + Math.cos(t * .3 + ph) * .3, z + Math.sin(t * .5 + ph * 2) * .25); pos.set([a.x, a.y, a.z], i * 3); } geo.attributes.position.needsUpdate = true; }; },
  drips(K, o) {   // cave water drops falling from the ceiling
    const { THREE } = K, n = o.n ?? 30, r = rng(11), ds = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 4), new THREE.MeshBasicMaterial({ color: '#bfe8ff' })); K.add(m, 'drip', 'fx'); ds.push([m, (r() - .5) * 12, r() * 10, r() * 3, 1.5 + r() * 2]); }
    return t => { for (const [m, x, y, ph, sp] of ds) { const z = 5 - ((t * sp + ph * 3) % 5); m.position.copy(K.at(x, y, z)); } }; },
};

export function buildEnvironment(THREE, scene, film, ctx, spec) {
  const M = makeMaterials(THREE), K = makeKit(THREE, scene, ctx.B2T, M), ups = [];
  // air: fog colour and distance belong to the location (a cave closes in, a street at night has haze, a forest is clear)
  if (spec.fog) scene.fog = new THREE.Fog(spec.fog.color, spec.fog.near, spec.fog.far);
  if (spec.clouds && ctx.sky && ctx.sky.on) ctx.sky.clouds({ kind: 'clear-day', seed: spec.seed || 1, coverage: spec.clouds });
  // objects, layer by layer (back first, so the debug log reads like a painter's order)
  const story = {};
  const order = { bg: 0, mid: 1, fg: 2 };
  for (const it of [...spec.items].sort((a, b) => (order[a.layer] ?? 1) - (order[b.layer] ?? 1))) {
    const before = scene.children.length;
    buildModel(K, it.kind, it.x, it.y, it.o || {});
    if (it.story) story[it.story] = scene.children.slice(before);      // everything this story object added (meshes + its lights)
  }
  for (const w of spec.weather || []) if (WEATHER[w.kind]) ups.push(WEATHER[w.kind](K, w));
  // continuity: an object a character has taken leaves its place at that moment and does not come back
  // and an object a character puts down appears there at that moment and stays
  const taken = (spec.taken || []).filter(t => story[t.name]), placed = (spec.placed || []).filter(t => story[t.name]);
  const update = (f, t) => { for (const a of K.anims) a(t); for (const u of ups) u(t);
    for (const tk of taken) for (const o of story[tk.name]) o.visible = t < tk.t;
    for (const pk of placed) for (const o of story[pk.name]) o.visible = t >= pk.t; };
  update(0, 0);
  for (const [k, v] of Object.entries(spec.anchors || {})) K.anchors[k] = v;
  return { anchors: K.anchors, update };
}
