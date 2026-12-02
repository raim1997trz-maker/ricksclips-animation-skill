// MATERIAL LIBRARY (browser ES module). Procedural canvas textures, no image files: every material is drawn once,
// cached, and shared. Each environment category owns its own set (FOREST, CAVE, LAB, CITY, NATURE, BUILDING), so a forest
// never borrows the lab's epoxy floor and the city never borrows the cave's wet rock.
//   import { makeMaterials } from './materials.js';  const M = makeMaterials(THREE);  M.get('forest.bark', { tint })
// A material name is "<category>.<surface>". tint multiplies the base colour, so a location's palette can push the
// whole set warmer or colder without new textures. rep = texture repeats per metre (set by the caller from the size).

const cache = new Map();

function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

function canvas(n = 256) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')]; }

// ---- painters: each draws one tileable surface into a 256 px canvas
const PAINT = {
  noise(g, n, base, spots, r, amt = 900, size = [1, 4]) {
    g.fillStyle = base; g.fillRect(0, 0, n, n);
    for (let i = 0; i < amt; i++) { g.fillStyle = spots[(r() * spots.length) | 0]; g.globalAlpha = .25 + r() * .5; const s = size[0] + r() * (size[1] - size[0]); g.fillRect(r() * n, r() * n, s, s); }
    g.globalAlpha = 1;
  },
  bark(g, n, r) { g.fillStyle = '#5a3f2c'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 70; i++) { const x = r() * n; g.strokeStyle = r() < .5 ? '#3d2a1d' : '#6f523b'; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= n; y += 16) g.lineTo(x + Math.sin(y * .05 + i) * 4, y); g.stroke(); } },
  grass(g, n, r) { PAINT.noise(g, n, '#4f7a35', ['#3f6a2a', '#6a9440', '#7fa64a', '#365a24'], r, 2600, [1, 3]);
    for (let i = 0; i < 400; i++) { g.strokeStyle = r() < .5 ? '#86b04f' : '#3a6326'; g.globalAlpha = .6; const x = r() * n, y = r() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - 4 - r() * 5); g.stroke(); } g.globalAlpha = 1; },
  forestFloor(g, n, r) { PAINT.noise(g, n, '#5a4a32', ['#46391f', '#6d5a3a', '#7b6a3f', '#3f5a2a', '#8a5a2a'], r, 2200, [1, 5]);
    for (let i = 0; i < 90; i++) { g.fillStyle = ['#a8642a', '#c9912f', '#7a3f1f', '#5f7a2f'][(r() * 4) | 0]; g.globalAlpha = .8; g.beginPath(); g.ellipse(r() * n, r() * n, 3 + r() * 3, 1.5 + r() * 1.5, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; },
  rock(g, n, r, dark) { PAINT.noise(g, n, dark ? '#3d3a3f' : '#7d7a74', dark ? ['#2a282e', '#4a4650', '#55505a', '#1f1d22'] : ['#5a574f', '#a39f95', '#4a473f', '#b8b2a5', '#6f6b62'], r, 5200, [2, 9]);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(255,240,220,.10)' : 'rgba(0,0,0,.12)'; const y0 = r() * n; g.fillRect(0, y0, n, 6 + r() * 14); }   // strata bands
    for (let i = 0; i < 26; i++) { g.strokeStyle = dark ? '#18161b' : '#4a473f'; g.globalAlpha = .55; g.lineWidth = 1 + r() * 1.5; g.beginPath(); let x = r() * n, y = r() * n; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - .5) * 40; y += (r() - .3) * 30; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; },
  water(g, n, r) { const gr = g.createLinearGradient(0, 0, 0, n); gr.addColorStop(0, '#3f7f9a'); gr.addColorStop(1, '#2a5f7a'); g.fillStyle = gr; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 160; i++) { g.strokeStyle = 'rgba(220,245,255,' + (.2 + r() * .4) + ')'; g.lineWidth = 1 + r(); const x = r() * n, y = r() * n, w = 8 + r() * 22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2, x + w, y); g.stroke(); } },
  leaf(g, n, r) { PAINT.noise(g, n, '#3f7a35', ['#2f6a2a', '#5a9a40', '#77b04a', '#2a5a24', '#4f8a2f'], r, 3000, [2, 7]); },
  epoxy(g, n, r) { g.fillStyle = '#d9dee2'; g.fillRect(0, 0, n, n); PAINT.noise(g, n, 'rgba(0,0,0,0)', ['#c4cad0', '#e9edf0', '#b5bcc3', '#d0d6db'], r, 2600, [1, 3]);
    g.strokeStyle = '#8e98a2'; g.lineWidth = 3; g.strokeRect(1, 1, n - 2, n - 2); g.beginPath(); g.moveTo(n / 2, 0); g.lineTo(n / 2, n); g.moveTo(0, n / 2); g.lineTo(n, n / 2); g.stroke(); },
  panel(g, n, r) { g.fillStyle = '#eef1f3'; g.fillRect(0, 0, n, n); PAINT.noise(g, n, 'rgba(0,0,0,0)', ['#dde3e8', '#f8fafb', '#cfd6dc'], r, 900, [2, 6]);
    for (const [px, py] of [[10, 10], [n / 2 - 10, 10], [10, n - 14], [n / 2 - 10, n - 14], [n / 2 + 10, 10], [n - 12, 10], [n / 2 + 10, n - 14], [n - 12, n - 14]]) { g.fillStyle = '#9aa4ad'; g.beginPath(); g.arc(px, py, 3, 0, 7); g.fill(); }
    g.strokeStyle = '#a9b2ba'; g.lineWidth = 4; for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(k * n / 2, 0); g.lineTo(k * n / 2, n); g.stroke(); } g.beginPath(); g.moveTo(0, n - 2); g.lineTo(n, n - 2); g.stroke(); },
  enamel(g, n, r) {   // painted lab furniture: soft speckle, door seams, a vent grille and a label plate
    PAINT.noise(g, n, '#eceff1', ['#dfe3e6', '#f7f9fa', '#d3d8dc', '#e6eaed'], r, 2200, [1, 3]);
    g.strokeStyle = '#9aa3ab'; g.lineWidth = 3; g.strokeRect(6, 6, n - 12, n - 12); g.beginPath(); g.moveTo(n / 2, 6); g.lineTo(n / 2, n - 6); g.stroke();
    g.fillStyle = '#7d868e'; for (let k = 0; k < 7; k++) g.fillRect(n * .12, n * .74 + k * 7, n * .28, 3);
    g.fillStyle = '#ffffff'; g.fillRect(n * .6, n * .14, n * .26, n * .1); g.strokeStyle = '#1aa3a3'; g.lineWidth = 2; g.strokeRect(n * .6, n * .14, n * .26, n * .1);
    g.fillStyle = '#5c656d'; g.fillRect(n / 2 - 14, n * .42, 6, n * .16); g.fillRect(n / 2 + 8, n * .42, 6, n * .16); },
  brushed(g, n, r) { g.fillStyle = '#b9c1c9'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '40,50,60'},${r() * .12})`; g.fillRect(0, y, n, 1); } },
  asphalt(g, n, r) { PAINT.noise(g, n, '#3c3d40', ['#2c2d30', '#4d4e52', '#5a5b60', '#26272a'], r, 4000, [1, 2]);
    for (let i = 0; i < 6; i++) { g.strokeStyle = '#2a2b2e'; g.globalAlpha = .7; g.lineWidth = 1; g.beginPath(); let x = r() * n, y = r() * n; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 50; y += (r() - .5) * 50; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; },
  paving(g, n, r) { g.fillStyle = '#9a958c'; g.fillRect(0, 0, n, n); const s = n / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#b3ada2', '#a7a196', '#bcb6aa', '#aea89c'][(r() * 4) | 0]; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); } },
  brick(g, n, r, col = '#9a4a32') { g.fillStyle = '#c9bca8'; g.fillRect(0, 0, n, n); const h = n / 8, w = n / 4;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { const x = i * w + (j % 2 ? w / 2 : 0); const c = col; g.fillStyle = c; g.globalAlpha = .75 + r() * .25; g.fillRect(x + 2, j * h + 2, w - 4, h - 4); } g.globalAlpha = 1; },
  plaster(g, n, r, col = '#e3d6bd') { PAINT.noise(g, n, col, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.12)'], r, 1400, [2, 8]); },
  concrete(g, n, r) { PAINT.noise(g, n, '#a3a29d', ['#8f8e89', '#b5b4af', '#7f7e7a'], r, 2600, [1, 3]); g.strokeStyle = 'rgba(60,60,60,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, n, n); },
  wood(g, n, r) { g.fillStyle = '#8a6040'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y += 2) { g.fillStyle = `rgba(${r() < .5 ? '60,35,20' : '170,120,80'},${r() * .25})`; g.fillRect(0, y, n, 2); } g.strokeStyle = 'rgba(40,25,15,.6)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, k * n / 4); g.lineTo(n, k * n / 4); g.stroke(); } },
  sand(g, n, r) { PAINT.noise(g, n, '#e3c48c', ['#d4b57d', '#efd6a2', '#c9a46a'], r, 3500, [1, 2]); },
  mud(g, n, r) { PAINT.noise(g, n, '#4a4a2f', ['#3a3a22', '#5a5a37', '#2f3a24', '#6a6a3f'], r, 3000, [1, 6]); },
  snow(g, n, r) { PAINT.noise(g, n, '#eef3f8', ['#dfe7f0', '#ffffff', '#cfd9e6'], r, 1600, [1, 4]); },
  fabric(g, n, r, col = '#7a3a3a') { g.fillStyle = col; g.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 4) { g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(i, 0, 2, n); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, i, n, 2); } },
};

// ---- the library: name -> painter + PBR response. category prefix = which environment owns it
const LIB = {
  // FOREST
  'forest.bark': { p: 'bark', rough: .95 }, 'forest.leaf': { p: 'leaf', rough: .8 }, 'forest.grass': { p: 'grass', rough: 1 },
  'forest.floor': { p: 'forestFloor', rough: 1 }, 'forest.rock': { p: 'rock', rough: .9 }, 'forest.moss': { p: 'leaf', rough: 1, color: '#7fae5a' },
  'forest.water': { p: 'water', rough: .08, metal: .1, opacity: .88 },
  // CAVE
  'cave.rock': { p: 'rock', arg: true, rough: .85 }, 'cave.wet': { p: 'rock', arg: true, rough: .25, metal: .15 }, 'cave.floor': { p: 'mud', rough: .7 },
  'cave.crystal': { solid: '#7fe0ff', rough: .1, metal: .2, emissive: '#2a9ad0', ei: .9, opacity: .9 },
  // LAB (modern)
  'lab.floor': { p: 'epoxy', rough: .35 }, 'lab.panel': { p: 'panel', rough: .5 }, 'lab.steel': { p: 'brushed', rough: .32, metal: .85 },
  'lab.white': { p: 'enamel', rough: .45 }, 'lab.glass': { solid: '#bfe8ff', rough: .05, metal: .1, opacity: .35 },
  'lab.screen': { solid: '#0d1b2a', rough: .2, emissive: '#2ad4ff', ei: 1.1 }, 'lab.accent': { solid: '#1aa3a3', rough: .4 },
  // CITY
  'city.asphalt': { p: 'asphalt', rough: .9 }, 'city.sidewalk': { p: 'paving', rough: .85 }, 'city.brick': { p: 'brick', rough: .9 },
  'city.plaster': { p: 'plaster', rough: .9 }, 'city.concrete': { p: 'concrete', rough: .9 }, 'city.glass': { solid: '#9fc4dc', rough: .08, metal: .4, opacity: .32 },
  'city.carpaint': { solid: '#c23b2f', rough: .25, metal: .55 }, 'city.metal': { p: 'brushed', rough: .4, metal: .8 }, 'city.awning': { p: 'fabric', rough: .9 },
  // NATURE
  'nature.sand': { p: 'sand', rough: 1 }, 'nature.water': { p: 'water', rough: .05, metal: .15, opacity: .92 }, 'nature.mud': { p: 'mud', rough: .6 },
  'nature.snow': { p: 'snow', rough: .8 }, 'nature.rock': { p: 'rock', rough: .9 }, 'nature.grass': { p: 'grass', rough: 1 },
  // BUILDING (interiors)
  'building.wood': { p: 'wood', rough: .7 }, 'building.plaster': { p: 'plaster', rough: .9 }, 'building.brick': { p: 'brick', rough: .9 },
  'building.tile': { p: 'epoxy', rough: .3 }, 'building.fabric': { p: 'fabric', rough: 1 },
};

export function makeMaterials(THREE) {
  const tex = (key, painter, arg, seed) => {
    const id = key + '|' + seed; if (cache.has(id)) return cache.get(id);
    const [c, g] = canvas(256); PAINT[painter](g, 256, rng(seed), arg);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    cache.set(id, t); return t;
  };
  const made = new Map();
  return {
    names: Object.keys(LIB),
    /** get('forest.bark', { tint: '#ffe0c0', rep: [2, 4], seed: 3 }) -> a MeshStandardMaterial (shared per argument set) */
    get(name, o = {}) {
      const d = LIB[name]; if (!d) throw new Error('unknown material ' + name);
      const id = name + JSON.stringify(o); if (made.has(id)) return made.get(id);
      const m = new THREE.MeshStandardMaterial({ roughness: d.rough ?? .8, metalness: d.metal ?? 0 });
      if (d.p) { const t = tex(name, d.p, d.arg ?? o.arg, o.seed ?? 1).clone(); t.needsUpdate = true; t.repeat.set(...(o.rep || [1, 1])); m.map = t; }
      m.color = new THREE.Color(d.p ? (o.tint || '#ffffff') : (o.tint || d.solid || d.color || '#ffffff'));
      if (d.p && d.color) m.color.multiply(new THREE.Color(d.color));
      if (d.emissive) { m.emissive = new THREE.Color(o.glow || d.emissive); m.emissiveIntensity = d.ei ?? 1; }
      if (d.opacity != null) { m.transparent = true; m.opacity = d.opacity; m.depthWrite = d.opacity > .6; }
      m.userData.lib = name; made.set(id, m); return m;
    },
  };
}

export const MATERIAL_NAMES = Object.keys(LIB);
