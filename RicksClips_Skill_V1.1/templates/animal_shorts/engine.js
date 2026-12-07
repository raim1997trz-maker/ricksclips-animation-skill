// "So, you're a ..." shorts engine: a real 3D three.js world with flat 2D cast cards, props,
// a measured camera per beat and Rick-style word captions. Deterministic: frame(t) renders time t.
import * as THREE from '../threejs_film/vendor/three.module.js';
import { CAST, ASPECT } from './animals.js';

const W = 720, H = 1280;
let renderer, scene, camera, out, octx, EP, worldCache = {}, curWorld = null, cards = [], propsLive = [], beatIdx = -1;
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(12345);
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const backOut = x => { x = Math.min(1, Math.max(0, x)); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// ---------------- textures ----------------
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = 4; return t;
}
function noiseTex(base, spots, n = 900, rep = [6, 6], size = 256) {
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = spots[i % spots.length]; g.globalAlpha = 0.25 + rnd() * 0.5; const r = 1 + rnd() * 3; g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }, rep);
}
function gradientTex(stops) {
  return canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
const emojiCache = {};
function emojiTex(e) {
  if (emojiCache[e]) return emojiCache[e];
  const t = canvasTex(256, 256, (g) => {
    g.font = '200px "Noto Color Emoji"'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.fillText(e, 128, 140);
  });
  return (emojiCache[e] = t);
}
function labelTex(text, o = {}) {
  const font = `bold ${o.px || 110}px "Liberation Sans", Arial, sans-serif`;
  const c = document.createElement('canvas'); const g = c.getContext('2d'); g.font = font;
  const tw = Math.ceil(g.measureText(text).width) + 80, th = (o.px || 110) + 70;
  c.width = tw; c.height = th; const g2 = c.getContext('2d'); g2.font = font; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  if (o.plate !== false) { g2.fillStyle = o.bg || '#fff6e0'; g2.strokeStyle = '#23170f'; g2.lineWidth = 10; const r = 28; g2.beginPath(); g2.roundRect(6, 6, tw - 12, th - 12, r); g2.fill(); g2.stroke(); }
  g2.fillStyle = o.col || '#d8332f'; if (o.plate === false) { g2.lineWidth = 14; g2.strokeStyle = '#23170f'; g2.strokeText(text, tw / 2, th / 2 + 4); }
  g2.fillText(text, tw / 2, th / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { aspect: tw / th }; return t;
}

// ---------------- world pieces ----------------
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
function sky(g, stops, r = 60) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ map: gradientTex(stops), side: THREE.BackSide, fog: false }));
  m.rotation.y = Math.PI; g.add(m);
}
function floor(g, tex, color = '#ffffff', size = 80) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam(color, { map: tex })); m.rotation.x = -Math.PI / 2; g.add(m); return m; }
function blobShadowTex() { return canvasTex(128, 64, (g) => { const gr = g.createRadialGradient(64, 32, 2, 64, 32, 62); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); }); }
let SHADOW;
function ridge(g, color, z, h, seed = 1, w = 40) {
  const shape = new THREE.Shape(); shape.moveTo(-w, 0);
  for (let i = 0; i <= 16; i++) { const x = -w + i * (2 * w / 16); shape.lineTo(x, h * (0.45 + 0.55 * Math.abs(Math.sin(i * 1.7 + seed)))); }
  shape.lineTo(w, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color })); m.position.set(0, 0, z); g.add(m); return m;
}
function seaweed(g, x, z, h, col = '#3f8f4a') {
  const grp = new THREE.Group(); const mat = lam(col, { side: THREE.DoubleSide });
  for (let k = 0; k < 3; k++) {
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.9 + k) * 0.12, i / 8 * h * (0.7 + k * 0.15), 0));
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.045, 5, false); const m = new THREE.Mesh(geo, mat); m.position.x = (k - 1) * 0.12; grp.add(m);
  }
  grp.position.set(x, 0, z); grp.userData.sway = rnd() * 6; g.add(grp); return grp;
}
function rock(g, x, z, s, col = '#5f6f7a') { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), lam(col, { flatShading: true })); m.position.set(x, s * 0.4, z); m.scale.y = 0.6; m.rotation.y = rnd() * 3; g.add(m); }
function shafts(g, col = '#d8f3ff', n = 6) {
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + rnd() * 1.5, 24), mat); m.position.set(-8 + i * 3.2 + rnd(), 9, -6 - rnd() * 6); m.rotation.z = 0.25; g.add(m); }
}
function bubbles(g, n = 40) {
  const mat = new THREE.MeshBasicMaterial({ color: '#e8fbff', transparent: true, opacity: 0.55, fog: false }); const geo = new THREE.SphereGeometry(0.04, 8, 6);
  const grp = new THREE.Group(); grp.userData.bubbles = true;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.userData = { x: -6 + rnd() * 12, z: -6 + rnd() * 8, sp: 0.3 + rnd() * 0.6, o: rnd() * 10, s: 0.5 + rnd() * 1.5 }; m.scale.setScalar(m.userData.s); grp.add(m); }
  g.add(grp);
}
function tree(g, x, z, h = 9, trunk = '#6b3d22', crown = '#3e2a1c') {
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, h, 8), lam(trunk)); t.position.set(x, h / 2, z); g.add(t);
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1.8 + rnd(), 10, 8), lam(crown, { flatShading: true })); c.position.set(x + (rnd() - .5) * 2, h - 0.5 + rnd(), z + (rnd() - .5)); c.scale.y = 0.6; g.add(c); }
}
function grass(g, n, col, area = [16, 8.5], z0 = -8) {
  const mat = lam(col, { side: THREE.DoubleSide }); const geo = new THREE.ConeGeometry(0.05, 0.4, 3);
  const inst = new THREE.InstancedMesh(geo, mat, n); const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { d.position.set((rnd() - .5) * area[0], 0.15, z0 + rnd() * area[1]); d.rotation.set((rnd() - .5) * .4, rnd() * 3, (rnd() - .5) * .4); d.scale.setScalar(0.6 + rnd() * 1.2); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }
  g.add(inst);
}
function yurt(g, x, z, s = 1) {
  const grp = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1.1, 20), lam('#f4f0e6')); wall.position.y = 0.55; grp.add(wall);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.18, 20), lam('#c0392b')); band.position.y = 0.85; grp.add(band);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.8, 20), lam('#ece6d8')); roof.position.y = 1.5; grp.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.75), lam('#b23a2a')); door.position.set(0, 0.4, 1.41); grp.add(door);
  grp.position.set(x, 0, z); grp.scale.setScalar(s); g.add(grp);
}
function mountains(g, z, col, snow = true, n = 7) {
  for (let i = 0; i < n; i++) {
    const h = 5 + rnd() * 6; const m = new THREE.Mesh(new THREE.ConeGeometry(3 + rnd() * 3, h, 5), lam(col, { flatShading: true })); m.position.set(-24 + i * 8 + rnd() * 3, h / 2, z - rnd() * 4); g.add(m);
    if (snow) { const c = new THREE.Mesh(new THREE.ConeGeometry((3 + 1) * 0.42, h * 0.32, 5), lam('#ffffff', { flatShading: true })); c.position.set(m.position.x, h - h * 0.16, m.position.z + 0.05); c.rotation.y = m.rotation.y; g.add(c); }
  }
}
function cloud(g, x, y, z, s = 1) { const grp = new THREE.Group(); const mat = lam('#ffffff', { emissive: '#bfd8ee', emissiveIntensity: 0.4 }); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8 + rnd() * .5, 12, 8), mat); m.position.set(i * 0.9 - 1.8, rnd() * 0.4, rnd() * .3); grp.add(m); } grp.position.set(x, y, z); grp.scale.setScalar(s); grp.userData.drift = 0.15 + rnd() * 0.2; g.add(grp); }
function sun(g, x, y, z, r, col) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.set(x, y, z); g.add(m); const h = new THREE.Mesh(new THREE.CircleGeometry(r * 1.8, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.25, fog: false })); h.position.set(x, y, z - 0.1); g.add(h); }
function water(g, col, y = 0.02, size = 120, z = -30) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, 60), new THREE.MeshPhongMaterial({ color: col, shininess: 90, specular: '#ffffff' })); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); g.add(m); return m; }
function particles(g, col, n = 60, area = [14, 8, 8], size = 0.05, kind = 'dust') {
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, fog: false }); const geo = new THREE.SphereGeometry(size, 6, 4);
  const grp = new THREE.Group(); grp.userData.particles = kind;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.userData = { x: (rnd() - .5) * area[0], y: rnd() * area[1], z: -rnd() * area[2], o: rnd() * 10 }; grp.add(m); }
  g.add(grp);
}
function backdrop(g, tex, w = 30, h = 54, z = -8, y = 8) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: false })); m.position.set(0, y, z); g.add(m); return m; }

const WORLDS = {
  ocean(g) {
    sky(g, [[0, '#6fd0f0'], [0.45, '#2a8fc8'], [1, '#0d3f73']]);
    floor(g, noiseTex('#e3c78f', ['#c9a86a', '#f3ddb0', '#b8915a']), '#ffffff');
    ridge(g, '#1d5e8e', -22, 5, 1); ridge(g, '#174f7a', -16, 3, 3); ridge(g, '#2b6f9c', -12, 1.6, 5);
    for (let i = 0; i < 12; i++) seaweed(g, -7 + rnd() * 14, -2 - rnd() * 9, 1.2 + rnd() * 2.2, ['#3f8f4a', '#2f7a52', '#5aa04a'][i % 3]);
    for (let i = 0; i < 9; i++) rock(g, -8 + rnd() * 16, -1 - rnd() * 9, 0.3 + rnd() * 0.6, ['#5f6f7a', '#6d7c63', '#7a7066'][i % 3]);
    shafts(g); bubbles(g); particles(g, '#cfefff', 70, [16, 9, 10], 0.025);
    return { fog: ['#2378b0', 9, 34], hemi: ['#bfefff', '#3a5a6a', 1.6], sun: ['#ffffff', 1.4, [3, 10, 6]] };
  },
  reef(g) { const r = WORLDS.ocean(g); for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + rnd() * .4, 0), lam(['#ff7a6b', '#ffb347', '#d96fd1', '#ffe066'][i % 4], { flatShading: true })); c.position.set(-6 + rnd() * 12, 0.2, -2 - rnd() * 6); g.add(c); } return r; },
  deep(g) { sky(g, [[0, '#1f5f8f'], [1, '#04172e']]); floor(g, noiseTex('#4a5a66', ['#3a4650', '#5a6a76']), '#8090a0'); ridge(g, '#0b2a46', -16, 4, 2); bubbles(g, 25); particles(g, '#9fd8ff', 80, [16, 9, 10], 0.02); return { fog: ['#0a2a4a', 6, 26], hemi: ['#7fbfff', '#102030', 1.2], sun: ['#9fd8ff', 1.0, [2, 10, 4]] }; },
  beach(g) {
    sky(g, [[0, '#9fd8ff'], [0.55, '#dff3ff'], [1, '#ffffff']]); sun(g, 6, 9, -40, 2.2, '#fff3b0');
    floor(g, noiseTex('#f2d79a', ['#e3c27f', '#fbe8bd']), '#ffffff'); const w = water(g, '#2fa6d6', 0.03, 120, -34); w.userData.wave = true;
    cloud(g, -6, 9, -30, 1.5); cloud(g, 7, 11, -35, 1.2); grass(g, 0, '#000');
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.5, 12), lam('#e8344d')); umb.position.set(-3.5, 2.2, -3); g.add(umb); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2), lam('#eee')); pole.position.set(-3.5, 1.1, -3); g.add(pole);
    return { fog: ['#dff3ff', 30, 80], hemi: ['#ffffff', '#d8b880', 1.7], sun: ['#fff6dc', 1.5, [4, 10, 6]] };
  },
  ice(g) {
    sky(g, [[0, '#a9dcf7'], [0.6, '#e8f6ff'], [1, '#ffffff']]); water(g, '#2f6f96', 0.0, 140, -20); floor(g, null, '#2f6f96');
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(2 + rnd() * 3, 0.4, 1.5 + rnd() * 2), lam('#f4fbff', { flatShading: true })); f.position.set(-8 + i * 2.8, 0.1, -3 - rnd() * 8); g.add(f); }
    mountains(g, -30, '#e8f3fb', false, 8);
    return { fog: ['#e8f6ff', 20, 70], hemi: ['#ffffff', '#88aacc', 1.6], sun: ['#ffffff', 1.3, [4, 10, 6]] };
  },
  lab(g) {
    backdrop(g, canvasTex(512, 912, (c, w, h) => { c.fillStyle = '#0f2b30'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(80,220,220,.25)'; c.lineWidth = 2; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }));
    floor(g, null, '#0c2226');
    return { fog: ['#0f2b30', 20, 60], hemi: ['#a0ffff', '#103030', 1.6], sun: ['#ffffff', 0.8, [2, 8, 6]] };
  },
  burst(g) {
    backdrop(g, canvasTex(512, 912, (c, w, h) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb627'; for (let i = 0; i < 24; i += 2) { c.beginPath(); c.moveTo(w / 2, h * 0.42); c.arc(w / 2, h * 0.42, 1200, i / 24 * Math.PI * 2, (i + 1) / 24 * Math.PI * 2); c.fill(); } }), 30, 54, -6, 8);
    floor(g, null, '#ffb627');
    return { fog: ['#ffd23f', 40, 90], hemi: ['#ffffff', '#ffcc66', 1.8], sun: ['#ffffff', 0.8, [2, 8, 6]] };
  },
  forest(g) {
    sky(g, [[0, '#f7b35a'], [0.5, '#e8873a'], [1, '#a4552a']]);
    floor(g, noiseTex('#7a5a2e', ['#5e4422', '#8f6a36', '#6a7a2e']), '#ffffff');
    for (let i = 0; i < 26; i++) tree(g, -14 + rnd() * 28, -3 - rnd() * 18, 9 + rnd() * 5, ['#6b3d22', '#7a4628', '#5a321c'][i % 3], ['#4a2e1c', '#5a3a1e', '#3e2a1c'][i % 3]);
    grass(g, 500, '#7d8a2a'); particles(g, '#ffe6a0', 50, [14, 7, 8], 0.03);
    shafts(g, '#ffe2a0', 5);
    return { fog: ['#d9813a', 6, 30], hemi: ['#ffe0b0', '#5a3a1e', 1.5], sun: ['#ffd9a0', 1.5, [-4, 10, 5]] };
  },
  jungle(g) { sky(g, [[0, '#cfe87a'], [1, '#4f8a2a']]); floor(g, noiseTex('#5f7a2e', ['#4a6a24', '#7a9a3a']), '#ffffff'); for (let i = 0; i < 22; i++) tree(g, -14 + rnd() * 28, -3 - rnd() * 16, 8 + rnd() * 4, '#5a6a2a', '#3f7a2a'); grass(g, 700, '#5aa03a'); return { fog: ['#9ccf5a', 6, 30], hemi: ['#f0ffd0', '#2a4a1a', 1.6], sun: ['#ffffe0', 1.3, [3, 10, 6]] }; },
  river(g) { const r = WORLDS.forest(g); const w = water(g, '#3f9fc0', 0.05, 60, -6); w.scale.set(1, 0.35, 1); w.position.z = -1; return r; },
  savanna(g) {
    sky(g, [[0, '#ffcf7a'], [0.6, '#ffae5a'], [1, '#f08a3a']]); sun(g, 4, 8, -40, 3, '#fff1c0');
    floor(g, noiseTex('#d9a35a', ['#c48a40', '#e8b870']), '#ffffff'); grass(g, 600, '#c49a3a');
    for (let i = 0; i < 4; i++) { const x = -10 + i * 6 + rnd() * 2, z = -12 - rnd() * 8; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 4), lam('#5a3a22')); t.position.set(x, 2, z); g.add(t); const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.8, 0.5, 10), lam('#4a5a22', { flatShading: true })); c.position.set(x, 4.1, z); g.add(c); }
    const rk = new THREE.Mesh(new THREE.BoxGeometry(3, 0.6, 1.6), lam('#8a7a6a', { flatShading: true })); rk.position.set(-2.2, 0.3, -1.5); g.add(rk);
    return { fog: ['#ffc070', 12, 50], hemi: ['#fff0d0', '#a06a30', 1.5], sun: ['#ffe0a0', 1.6, [5, 8, 4]] };
  },
  forum(g) {
    backdrop(g, canvasTex(512, 912, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5aa8de'); gr.addColorStop(1, '#2a6aa8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(w / 2, h * 0.3, 60 + i * 50, 0, 7); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.08)'; c.stroke(); } }));
    floor(g, noiseTex('#6a4a2e', ['#5a3e26', '#7a5838'], 300), '#ffffff');
    for (const x of [-1.8, 1.8]) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 0.7), lam('#7a4e2e')); d.position.set(x, 0.575, 0.9); g.add(d); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), lam('#f8f4ea')); p.position.set(x, 0.62, 1.26); g.add(p); const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5), lam('#222')); mic.position.set(x + 0.3, 1.4, 0.8); mic.rotation.x = -0.4; g.add(mic); }
    return { fog: ['#3a7ab8', 30, 80], hemi: ['#ffffff', '#6a4a2e', 1.7], sun: ['#ffffff', 1.0, [2, 8, 8]] };
  },
  space(g) {
    backdrop(g, canvasTex(512, 912, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, h * 0.7); gr.addColorStop(0, '#4a2a7a'); gr.addColorStop(1, '#0a0a24'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { c.globalAlpha = rnd(); c.fillRect(rnd() * w, rnd() * h, 2, 2); } }));
    floor(g, null, '#14102a');
    const helix = new THREE.Group(); helix.userData.spin = true; const m1 = lam('#5ad0ff', { emissive: '#2a6aaa' }), m2 = lam('#ff5a9a', { emissive: '#aa2a5a' });
    for (let i = 0; i < 40; i++) { const a = i * 0.45, y = i * 0.16; for (const [s, mm] of [[1, m1], [-1, m2]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mm); b.position.set(Math.cos(a) * 0.7 * s, y, Math.sin(a) * 0.7 * s); helix.add(b); } const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4), lam('#ffffff')); r.position.set(0, y, 0); r.rotation.z = Math.PI / 2; r.rotation.y = -a; helix.add(r); }
    helix.position.set(0, 0.2, -1.2); g.add(helix);
    return { fog: ['#0a0a24', 30, 80], hemi: ['#d0c0ff', '#201040', 1.6], sun: ['#ffffff', 0.9, [2, 8, 6]] };
  },
  meadow_night(g) {
    sky(g, [[0, '#0c1640'], [0.6, '#1d3a7a'], [1, '#2a4a8a']]); sun(g, 5, 11, -40, 1.6, '#f4f2dc');
    floor(g, noiseTex('#24502e', ['#1a3a22', '#2f6a3a', '#3a6a9a']), '#ffffff'); grass(g, 900, '#2f6a3a');
    particles(g, '#e8ff7a', 60, [14, 3, 8], 0.04, 'fireflies');
    return { fog: ['#1a2f6a', 8, 36], hemi: ['#8fa8ff', '#10202a', 1.2], sun: ['#c8d8ff', 1.0, [4, 10, 2]] };
  },
  sky(g) {
    sky(g, [[0, '#5ab4f0'], [0.6, '#bfe6ff'], [1, '#eaf7ff']]); sun(g, -5, 10, -40, 2, '#fff7c0');
    const land = floor(g, canvasTex(512, 512, (c, w, h) => { for (let i = 0; i < 64; i++) { c.fillStyle = ['#7ac25a', '#a8d46a', '#d9c26a', '#5aa04a'][i % 4]; c.fillRect((i % 8) * 64, Math.floor(i / 8) * 64, 64, 64); } c.strokeStyle = '#3a8ad0'; c.lineWidth = 14; c.beginPath(); c.moveTo(100, 512); c.bezierCurveTo(200, 300, 300, 260, 260, 0); c.stroke(); }), '#ffffff', 120);
    land.position.y = -30;
    for (let i = 0; i < 10; i++) cloud(g, -12 + rnd() * 24, -2 + rnd() * 8, -6 - rnd() * 20, 0.8 + rnd());
    return { fog: ['#d8efff', 14, 70], hemi: ['#ffffff', '#9ac0e0', 1.7], sun: ['#ffffff', 1.3, [4, 10, 6]], noShadow: true };
  },
  room(g) {
    const wall = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#f3e6c4'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 40) { c.fillStyle = 'rgba(190,160,110,.35)'; c.fillRect(x, 0, 12, h); } }, [6, 2]);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), lam('#ffffff', { map: wall })); back.position.set(0, 3, -3); g.add(back);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), lam('#ffffff', { map: wall })); side.position.set(-5, 3, 1); side.rotation.y = Math.PI / 2; g.add(side);
    floor(g, canvasTex(512, 512, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#a8693a' : '#b87a46'; c.fillRect(0, i * 32, w, 32); c.strokeStyle = '#6a3e1e'; c.strokeRect(0, i * 32, w, 32); } }, [4, 4]), '#ffffff');
    const sk = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 0.06), lam('#fffaf0')); sk.position.set(0, 0.09, -2.97); g.add(sk);
    const win = new THREE.Group(); const glass = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.8), new THREE.MeshBasicMaterial({ map: gradientTex([[0, '#8fd0ff'], [1, '#e4f6ff']]) })); win.add(glass);
    const fr = lam('#ffffff'); for (const [w, h, x, y] of [[2.2, 0.1, 0, 0.95], [2.2, 0.1, 0, -0.95], [0.1, 2, -1.05, 0], [0.1, 2, 1.05, 0], [0.06, 1.8, 0, 0], [2, 0.06, 0, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), fr); b.position.set(x, y, 0.03); win.add(b); }
    win.position.set(-1.6, 3.2, -2.95); g.add(win);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.7), new THREE.MeshBasicMaterial({ map: canvasTex(128, 90, (c) => { c.fillStyle = '#9fd8ff'; c.fillRect(0, 0, 128, 90); c.fillStyle = '#5aa04a'; c.beginPath(); c.moveTo(0, 90); c.lineTo(40, 40); c.lineTo(70, 70); c.lineTo(100, 30); c.lineTo(128, 90); c.fill(); c.strokeStyle = '#8a5a2a'; c.lineWidth = 10; c.strokeRect(0, 0, 128, 90); }) })); pic.position.set(1.8, 3.6, -2.94); g.add(pic);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.25, 0.6, 14), lam('#c8643a')); pot.position.set(2.6, 0.3, -2.3); g.add(pot);
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.1, 4), lam('#4a9a3a', { flatShading: true })); l.position.set(2.6 + Math.cos(i) * 0.2, 1.0, -2.3 + Math.sin(i) * 0.2); l.rotation.set(Math.sin(i) * 0.6, 0, Math.cos(i) * 0.6); g.add(l); }
    const light = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3), new THREE.MeshBasicMaterial({ color: '#fff4c0', transparent: true, opacity: 0.18, depthWrite: false })); light.rotation.x = -Math.PI / 2; light.position.set(-0.6, 0.01, -0.6); light.rotation.z = 0.4; g.add(light);
    return { fog: ['#f3e6c4', 20, 60], hemi: ['#fff6e0', '#8a5a3a', 1.6], sun: ['#fff0d0', 1.2, [-4, 8, 6]] };
  },
  romance(g) {
    backdrop(g, canvasTex(512, 912, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h * .45, 10, w / 2, h * .45, h * .7); gr.addColorStop(0, '#b45ac8'); gr.addColorStop(1, '#3a1450'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.globalAlpha = 0.15 + rnd() * .3; c.fillStyle = '#ffc0e8'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 6 + rnd() * 30, 0, 7); c.fill(); } }));
    floor(g, null, '#3a1450'); particles(g, '#ff7ab8', 40, [10, 8, 6], 0.06, 'hearts');
    return { fog: ['#3a1450', 20, 60], hemi: ['#ffd0f0', '#3a1450', 1.6], sun: ['#ffffff', 0.8, [2, 8, 6]] };
  },
  steppe(g) {
    sky(g, [[0, '#5ab4f0'], [0.55, '#a8dcff'], [1, '#e8f7ff']]); sun(g, 7, 10, -45, 1.8, '#fff7c0');
    mountains(g, -38, '#8a9ab8', true, 9);
    floor(g, noiseTex('#8ac25a', ['#7ab04a', '#a2d26a', '#6a9a3a']), '#ffffff'); grass(g, 900, '#7ab04a', [20, 8.5], -8);
    yurt(g, 4.5, -9, 1); yurt(g, 7.5, -12, 0.9); yurt(g, -9, -16, 0.8);
    cloud(g, -5, 9, -30, 1.4); cloud(g, 6, 11, -34, 1.1); cloud(g, 0, 12, -40, 1.6);
    return { fog: ['#cfe8ff', 18, 70], hemi: ['#ffffff', '#5a7a3a', 1.6], sun: ['#fff6dc', 1.5, [4, 10, 6]] };
  },
  steppe_night(g) {
    sky(g, [[0, '#0d1440'], [0.6, '#1f2f6a'], [1, '#33407a']]); sun(g, 4, 11, -45, 1.5, '#f6f2d8');
    mountains(g, -38, '#2a3460', true, 9); floor(g, noiseTex('#1f3a2a', ['#16301f', '#28482e']), '#ffffff'); grass(g, 700, '#1f4a2a', [20, 8.5], -8);
    yurt(g, 4.5, -9, 1);
    return { fog: ['#1a2450', 10, 50], hemi: ['#8fa0ff', '#0a1020', 1.1], sun: ['#c8d0ff', 0.9, [4, 10, 2]] };
  },
  steppe_dusk(g) {
    sky(g, [[0, '#3a2a6a'], [0.5, '#b45a8a'], [1, '#ffb06a']]);
    mountains(g, -38, '#5a3a6a', true, 9); floor(g, noiseTex('#7a5a3a', ['#6a4a2a', '#8a6a4a']), '#ffffff'); grass(g, 700, '#8a6a3a', [20, 8.5], -8);
    const lights = new THREE.Group(); for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: ['#ffd23f', '#ff5a5a', '#5ad0ff', '#7aff7a'][i % 4], fog: false })); b.position.set(-7 + i * 0.56, 5.2 - Math.sin(i / 25 * Math.PI) * 0.8, -4); lights.add(b); } g.add(lights);
    yurt(g, -5, -8, 1); yurt(g, 5, -9, 1);
    return { fog: ['#b45a8a', 14, 50], hemi: ['#ffd0b0', '#3a2a4a', 1.5], sun: ['#ffd0a0', 1.3, [-4, 6, 6]] };
  },
  desert(g) {
    sky(g, [[0, '#f7d08a'], [1, '#e8a85a']]); sun(g, -4, 8, -40, 2.4, '#fff4c8'); mountains(g, -30, '#c08a5a', false, 7);
    floor(g, noiseTex('#d4a46a', ['#c08a50', '#e2b880']), '#ffffff');
    const pit = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), lam('#7a5434')); pit.rotation.x = -Math.PI / 2; pit.position.set(0.8, 0.01, -0.5); pit.scale.y = 0.6; g.add(pit);
    return { fog: ['#f0c080', 14, 50], hemi: ['#fff0d0', '#a06a30', 1.6], sun: ['#ffe8b0', 1.5, [4, 9, 6]] };
  },
  sea_surface(g) {
    sky(g, [[0, '#7ac8f0'], [0.6, '#d8f0ff'], [1, '#ffffff']]); sun(g, -6, 9, -45, 2, '#fff7c0');
    const w = water(g, '#1f7ab0', 0.0, 140, -10); floor(g, null, '#1f7ab0');
    cloud(g, -5, 8, -30, 1.4); cloud(g, 7, 10, -35, 1.2);
    return { fog: ['#d8f0ff', 20, 80], hemi: ['#ffffff', '#2a5a7a', 1.6], sun: ['#ffffff', 1.4, [4, 10, 6]], noShadow: true };
  },
};

function buildWorld(name) {
  if (worldCache[name]) return worldCache[name];
  const g = new THREE.Group(); const cfg = WORLDS[name](g);
  const hemi = new THREE.HemisphereLight(cfg.hemi[0], cfg.hemi[1], cfg.hemi[2]); g.add(hemi);
  const sunL = new THREE.DirectionalLight(cfg.sun[0], cfg.sun[1]); sunL.position.set(...cfg.sun[2]); g.add(sunL);
  g.userData.cfg = cfg; g.visible = false; scene.add(g); return (worldCache[name] = g);
}

// ---------------- cast cards ----------------
function makeCard(spec) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const h = spec.h || 2.2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * ASPECT, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide }));
  mesh.geometry.translate(0, h / 2 - h * (20 / 640), 0);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.75, h * 0.22), new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012;
  const grp = new THREE.Group(); grp.add(sh); grp.add(mesh);
  return { spec, c, ctx: c.getContext('2d'), tex, mesh, sh, grp, h };
}
function makeProp(p) {
  let tex, aspect = 1;
  if (p.t) { tex = labelTex(p.t, p); aspect = tex.userData.aspect; } else tex = emojiTex(p.e);
  const s = p.s || 0.8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.02, depthWrite: !p.t, side: THREE.DoubleSide });
  const n = p.n || 1, grp = new THREE.Group(), items = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s * aspect, s), mat); m.userData.seed = i * 1.37 + (p.x || 0); items.push(m); grp.add(m); }
  if (p.t) grp.renderOrder = 10;
  return { p, grp, items, aspect };
}

// ---------------- camera ----------------
const SHOTS = { // [distance from subject, camera height, aim height, fov]
  wide: [7.0, 1.6, 1.05, 42], med: [4.3, 1.45, 1.06, 40], close: [3.1, 1.6, 1.45, 38], xclose: [2.6, 1.7, 1.6, 36],
  low: [4.6, 0.35, 1.5, 44], high: [6.0, 4.6, 0.8, 40], vwide: [10, 2.4, 1.6, 44], top: [6.5, 5.5, 0.6, 46],
};

export function setup(ep) {
  EP = ep;
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 200);
  SHADOW = blobShadowTex();
  out = document.createElement('canvas'); out.width = W; out.height = H; octx = out.getContext('2d');
  // fill in defaults: every beat inherits world and cast from the beat before
  let prev = { w: ep.world || 'ocean', cast: [{ k: ep.hero }] };
  const shotCycle = ['med', 'close', 'wide', 'med', 'low', 'close'];
  ep.beats.forEach((b, i) => {
    b.w = b.w || prev.w; b.cast = b.cast || prev.cast.map(c => ({ ...c, act: undefined })); b.props = b.props || []; b.shot = b.shot || shotCycle[i % shotCycle.length];
    b.s = ep.lines[i].s; b.e = (ep.lines[i + 1] ? ep.lines[i + 1].s : ep.duration); prev = b;
  });
  for (const w of new Set(ep.beats.map(b => b.w))) buildWorld(w);
  // words: spread each line's words by their letters across the line's spoken time
  ep.words = [];
  ep.lines.forEach((l, li) => {
    const ws = l.text.split(/\s+/).filter(Boolean); const wt = ws.map(w => Math.max(2, w.replace(/[^\w']/g, '').length) + (/[,.!?:;]$/.test(w) ? 2 : 0)); const tot = wt.reduce((a, b) => a + b, 0);
    let t = l.s; ws.forEach((w, i) => { const d = (l.e - l.s) * wt[i] / tot; ep.words.push({ w, s: t, e: t + d, li }); t += d; });
  });
  // caption chunks: 1-2 words, never across lines, break after punctuation
  ep.chunks = []; let cur = null;
  for (const w of ep.words) {
    if (!cur || cur.li !== w.li || cur.ws.length >= 2 || /[,.!?:;]$/.test(cur.ws[cur.ws.length - 1].w) || (cur.ws[0].w + w.w).length > 13) { cur = { li: w.li, ws: [], s: w.s }; ep.chunks.push(cur); }
    cur.ws.push(w); cur.e = w.e;
  }
}

function enterBeat(i) {
  const b = EP.beats[i];
  for (const w of Object.values(worldCache)) w.visible = false;
  curWorld = worldCache[b.w]; curWorld.visible = true;
  const cfg = curWorld.userData.cfg; scene.fog = new THREE.Fog(cfg.fog[0], cfg.fog[1], cfg.fog[2]); scene.background = new THREE.Color(cfg.fog[0]);
  for (const c of cards) scene.remove(c.grp); for (const p of propsLive) scene.remove(p.grp);
  cards = b.cast.map((spec, k) => { const c = makeCard(spec); c.grp.position.set(spec.x ?? (b.cast.length > 1 ? (k - (b.cast.length - 1) / 2) * 1.5 : 0), spec.y || 0, spec.z || 0); scene.add(c.grp); return c; });
  if (cfg.noShadow) cards.forEach(c => c.sh.visible = false);
  propsLive = b.props.map(p => { const o = makeProp(p); scene.add(o.grp); return o; });
}

function actOf(spec, u, bt, dur) { // returns transform for a card: [dx, dy, rotZ, sx, sy, alpha]
  let dx = 0, dy = 0, rz = 0, sx = 1, sy = 1, a = 1;
  const breath = Math.sin(bt * 2.2 + (spec.x || 0)) * 0.018; sy += breath; sx -= breath * 0.5;
  switch (spec.act) {
    case 'hop': { const k = Math.abs(Math.sin(Math.min(u * 2, 1) * Math.PI * 2)); dy = k * 0.35; sy += (1 - k) * 0.04; break; }
    case 'shake': dx = Math.sin(bt * 40) * 0.05 * (1 - u); break;
    case 'shiver': dx = Math.sin(bt * 70) * 0.03; break;
    case 'upside': { const k = ease(u * 2.5); rz = Math.PI * k; dy = k * 2.0; break; }
    case 'lie': { const k = ease(u * 3); rz = -Math.PI / 2 * k; dy = k * 0.5; dx = -k * 0.2; break; }
    case 'enterL': dx = -6 * (1 - ease(u * 2)); break;
    case 'enterR': dx = 6 * (1 - ease(u * 2)); break;
    case 'exitR': dx = 7 * ease((u - 0.45) * 2); break;
    case 'exitL': dx = -7 * ease((u - 0.45) * 2); break;
    case 'swimby': dx = -6 + 12 * u; dy = Math.sin(bt * 3) * 0.1; break;
    case 'swimbyL': dx = 6 - 12 * u; dy = Math.sin(bt * 3) * 0.1; break;
    case 'float': dy = 0.3 + Math.sin(bt * 2) * 0.15; break;
    case 'rise': dy = 4 * ease(u); break;
    case 'fly': dy = 1.2 + Math.sin(bt * 2) * 0.3; dx = Math.sin(bt * 0.8) * 1.2; rz = Math.sin(bt * 1.3) * 0.15; break;
    case 'fall': dy = 3 * (1 - ease(u * 1.6)); break;
    case 'pop': { const k = backOut(u * 4); sx *= k; sy *= k; break; }
    case 'grow': { const k = 1 + ease(u) * 0.6; sx *= k; sy *= k; break; }
    case 'shrink': { const k = 1 - ease(u) * 0.55; sx *= k; sy *= k; break; }
    case 'spin': rz = u * Math.PI * 4; dy = 0.5; break;
    case 'dance': dx = Math.sin(bt * 6) * 0.15; rz = Math.sin(bt * 6) * 0.12; dy = Math.abs(Math.sin(bt * 6)) * 0.15; break;
    case 'squash': { const k = ease(u * 4); sy *= 1 - 0.75 * k; sx *= 1 + 0.6 * k; break; }
    case 'fade': a = 1 - ease(u * 1.5); break;
    case 'ghost': a = 0.45; break;
    case 'wobble': rz = Math.sin(bt * 5) * 0.12; break;
    case 'bigbelly': sx *= 1.35; break;
    case 'sleep': rz = Math.sin(bt * 1.2) * 0.04; sy *= 0.96 + Math.sin(bt * 1.2) * 0.03; break;
    case 'run': dx = Math.sin(bt * 3) * 0.05; dy = Math.abs(Math.sin(bt * 14)) * 0.12; break;
    case 'flyoff': dx = 9 * ease(u * 1.5); dy = 5 * ease(u * 1.5); rz = -u * 8; break;
  }
  return [dx, dy, rz, sx, sy, a];
}

function propPos(o, u, bt, dur) {
  const p = o.p; const base = new THREE.Vector3(p.x || 0, p.y ?? 1.6, p.z ?? 0.4);
  const appear = backOut(((bt - (p.at || 0) * dur) / 0.35));
  o.items.forEach((m, i) => {
    const sd = m.userData.seed; let x = base.x, y = base.y, z = base.z, rz = 0, sc = appear;
    switch (p.a) {
      case 'rain': y = base.y + 3 - ((bt * 1.6 + sd * 2.3) % 4.2); x = base.x + Math.sin(sd * 7.1) * 2.6; z = base.z + Math.cos(sd * 3.3) * 0.8; rz = Math.sin(bt * 2 + sd) * 0.4; sc = 1; break;
      case 'float': y = base.y + Math.sin(bt * 2 + sd) * 0.12; x = base.x + (p.n > 1 ? (i - (p.n - 1) / 2) * (p.gap || 0.9) : 0); break;
      case 'orbit': { const a = bt * 1.6 + i / p.n * Math.PI * 2; x = base.x + Math.cos(a) * 1.3; z = base.z + Math.sin(a) * 0.6; y = base.y + Math.sin(a * 2) * 0.15; break; }
      case 'swim': x = base.x - 5 + ((bt * (p.sp || 1.6) + sd * 3) % 10); y = base.y + Math.sin(bt * 3 + sd) * 0.1 + (i % 3) * 0.35; break;
      case 'swimL': x = base.x + 5 - ((bt * (p.sp || 1.6) + sd * 3) % 10); y = base.y + Math.sin(bt * 3 + sd) * 0.1 + (i % 3) * 0.35; break;
      case 'spin': rz = bt * 3; break;
      case 'shake': x += Math.sin(bt * 40) * 0.04; break;
      case 'fall': y = base.y + 2.5 * (1 - ease(u * 2)); break;
      case 'rise': y = base.y + ease(u) * 2.5; break;
      case 'burst': { const a = i / (p.n || 1) * Math.PI * 2 + sd; const r = ease(u * 2) * 1.6; x = base.x + Math.cos(a) * r; y = base.y + Math.sin(a) * r * 0.8; break; }
      case 'row': x = base.x + (i - (p.n - 1) / 2) * (p.gap || 0.9); break;
      case 'grid': { const cols = p.cols || 5; x = base.x + (i % cols - (cols - 1) / 2) * (p.gap || 0.7); y = base.y - Math.floor(i / cols) * (p.gap || 0.7); break; }
      case 'throw': x = base.x + u * 4; y = base.y + Math.sin(u * Math.PI) * 1.2; rz = u * 6; break;
      default: y = base.y + Math.sin(bt * 2.5 + sd) * 0.05;
    }
    m.position.set(x, y, z);
    // keep the prop inside the 9:16 frame: pull it in from the sides and the top, shrink a label wider than the frame
    if (!/^(rain|swim|swimL|throw|fall|rise)$/.test(p.a || '')) {
      const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      const depth = Math.max(0.5, m.position.clone().sub(camera.position).dot(fwd));
      const tanV = Math.tan(camera.fov / 2 * Math.PI / 180), tanH = tanV * W / H;
      const sz = (p.s || 0.8), aspect = o.aspect || 1;
      let fit = 1; const maxW = 0.86 * 2 * depth * tanH; if (sz * aspect * sc > maxW) fit = maxW / (sz * aspect * sc);
      const hw = sz * aspect * sc * fit / 2 / (depth * tanH), hh = sz * sc * fit / 2 / (depth * tanV);
      const v = m.position.clone().project(camera); let nx = v.x, ny = v.y;
      if (nx + hw > 0.94) nx = 0.94 - hw; if (nx - hw < -0.94) nx = -0.94 + hw;
      if (ny + hh > 0.9) ny = 0.9 - hh;
      if (nx !== v.x || ny !== v.y) { const q = new THREE.Vector3(nx, ny, v.z).unproject(camera); m.position.copy(q); }
      sc *= fit;
    }
    m.rotation.z = rz + (p.r || 0); m.scale.setScalar(Math.max(0.001, sc)); m.quaternion.copy(camera.quaternion); m.rotateZ(rz + (p.r || 0));
  });
}

function drawCaption(t) {
  const ch = EP.chunks.find(c => t >= c.s - 0.02 && t < c.e + 0.08) || null;
  if (!ch) return;
  const text = ch.ws.map(w => w.w).join(' ').replace(/[,.;:]+$/g, '').replace(/^["“]|["”]$/g, '').toUpperCase();
  const px = Math.round(H * 0.039 * 1.25); // cap height ~3.9 % of the frame
  octx.font = `bold ${px}px "Liberation Sans", Arial, sans-serif`; octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
  const y = Math.round(H * 0.715);
  octx.lineJoin = 'round'; octx.lineWidth = Math.round(px * 0.16); octx.strokeStyle = '#000'; octx.strokeText(text, W / 2, y);
  octx.fillStyle = '#ffffff'; octx.fillText(text, W / 2, y);
}

export function frame(t) {
  let i = EP.beats.findIndex(b => t >= b.s && t < b.e); if (i < 0) i = t < EP.beats[0].s ? 0 : EP.beats.length - 1;
  if (i !== beatIdx) { enterBeat(i); beatIdx = i; }
  const b = EP.beats[i], dur = Math.max(0.3, b.e - b.s), bt = Math.max(0, t - b.s), u = Math.min(1, bt / dur);
  // world life
  curWorld.traverse(o => {
    if (o.userData.sway !== undefined) o.rotation.z = Math.sin(t * 1.3 + o.userData.sway) * 0.12;
    if (o.userData.bubbles) o.children.forEach(m => { const d = m.userData; m.position.set(d.x + Math.sin(t + d.o) * 0.2, ((t * d.sp + d.o) % 8), d.z); });
    if (o.userData.particles) o.children.forEach(m => { const d = m.userData; const k = o.userData.particles; m.position.set(d.x + Math.sin(t * 0.5 + d.o) * 0.4, d.y + (k === 'hearts' ? (t * 0.4 % 8) : Math.sin(t * 0.7 + d.o) * 0.3), d.z); if (k === 'fireflies') m.material.opacity = 0.5 + 0.5 * Math.sin(t * 3 + d.o); });
    if (o.userData.drift) o.position.x += 0;
    if (o.userData.spin) o.rotation.y = t * 0.6;
  });
  // camera: subject is the first cast member unless the beat names a point
  const S = SHOTS[b.shot] || SHOTS.med; const fx = cards.length ? cards.reduce((a, c) => a + c.grp.position.x, 0) / cards.length : 0;
  const focus = b.focus || [fx, 0, cards[0] ? cards[0].grp.position.z : 0];
  const push = b.push ?? 0.1, k = ease(u);
  // fit every cast member inside the 9:16 frame (half-width + margin), never closer than the shot asks
  let lo = Infinity, hi = -Infinity; cards.forEach(c => { if (c.spec.act && /^(enter|exit|swimby|flyoff)/.test(c.spec.act)) return; const hw = c.h * (c.spec.s || 1) * ASPECT * 0.42; lo = Math.min(lo, c.grp.position.x - hw); hi = Math.max(hi, c.grp.position.x + hw); });
  const tanH = Math.tan(S[3] / 2 * Math.PI / 180) * W / H; let need = isFinite(lo) ? (Math.max(hi - focus[0], focus[0] - lo) + 0.12) / tanH : 0;
  if (b.nofit) need = 0;
  // scale the shot to the size of the cast, so a small spider gets the same framing as a big shark
  const sc = b.scale || Math.min(1.4, Math.max(0.3, cards.reduce((m, c) => Math.max(m, (c.spec.s || 1) * (c.h / 2.2)), 0) || 1));
  const S0 = S[0] * sc, baseD = Math.max(S0, need); const lift = (baseD - S0) * 0.12;
  const dist = baseD * (1 - push * k), side = (b.pan || 0) * (k - 0.5) + (b.side || 0);
  camera.fov = S[3]; camera.updateProjectionMatrix();
  camera.position.set(focus[0] + side, S[1] * sc + lift + (b.camY || 0), focus[2] + dist);
  camera.lookAt(focus[0] + side * 0.3, S[2] * sc + lift * 0.5 + (b.aimY || 0), focus[2]);
  if (b.dutch) camera.rotateZ(b.dutch);
  if (b.shake) { camera.position.x += Math.sin(t * 50) * 0.03 * (1 - u); }
  // cast
  cards.forEach((c, ci) => {
    const sp = c.spec; const st = { t, ex: sp.ex || (ci === 0 ? b.ex : null) || 'smug', blink: 0, phase: ci * 2.1, look: sp.look || 0 };
    const bl = (t + ci * 1.7) % 3.4; st.blink = bl < 0.12 ? Math.sin(bl / 0.12 * Math.PI) : 0;
    if (sp.ex2 && u > (sp.at2 || 0.5)) st.ex = sp.ex2;
    c.ctx.clearRect(0, 0, 512, 640); (CAST[sp.k] || CAST.fish)(c.ctx, st); c.tex.needsUpdate = true;
    const [dx, dy, rz, sx, sy, a] = actOf(sp, u, bt, dur);
    const s = sp.s || 1;
    c.mesh.position.set(dx * Math.min(1, s), dy * s, 0); c.mesh.rotation.z = rz; c.mesh.scale.set(sx * s * (sp.flip ? -1 : 1), sy * s, 1);
    c.mesh.material.opacity = a; c.sh.scale.setScalar(s * Math.max(0.2, 1 - dy * 0.3)); c.sh.position.x = dx; c.sh.material.opacity = a;
    // face the camera around the vertical axis only
    c.grp.rotation.y = Math.atan2(camera.position.x - c.grp.position.x, camera.position.z - c.grp.position.z) * 0.9;
  });
  camera.updateMatrixWorld(); propsLive.forEach(o => propPos(o, u, bt, dur));
  renderer.render(scene, camera);
  octx.drawImage(renderer.domElement, 0, 0);
  // gentle vignette
  const vg = octx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.45, H * 0.8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)'); octx.fillStyle = vg; octx.fillRect(0, 0, W, H);
  drawCaption(t);
  return out.toDataURL('image/jpeg', 0.9);
}
