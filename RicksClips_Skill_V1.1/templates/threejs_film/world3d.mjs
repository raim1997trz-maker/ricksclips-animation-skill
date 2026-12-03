// world3d.mjs (2026-12) - the world BEYOND the set, so an outdoor place reads as a real 3D landscape like Rick's:
//   rolling hills to the horizon in a patchwork of fields, a ring of hazy mountains, groves of trees on the hills,
//   real 3D grass blades in the foreground (thousands, instanced), and aerial haze (fog in the horizon colour).
// place_kit.js calls ctx.world({ kind, W, D, night, seed, noGrass: [[x0, y0, x1, y1], ...] }) for outdoor kinds.
// Units are the plan's (metres, Z up, Y away from the opening camera); B2T maps them to three.js.

const hash = (x, y, s = 0) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
const smooth = t => t * t * (3 - 2 * t);
function vnoise(x, y, s) {            // value noise, 0..1
  const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}
const fbm = (x, y, s, o = 4) => { let v = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { v += a * vnoise(x * f, y * f, s + i * 13); a *= .5; f *= 2.03; } return v; };

const FIELDS = {   // patchwork colours per light (fields, meadows, ploughed strips, ripe crops)
  day: ['#6f9a48', '#86a94e', '#a8b45a', '#5f8a3e', '#c9b86a', '#7a9a52', '#94a04c', '#b8a45a'],
  night: ['#1f2c3a', '#24333f', '#2a3644', '#1c2834', '#2e3a46', '#223040'],
};
const MOUNTAIN = { day: '#6f86a6', night: '#1a2236', snow: '#c9d3df' };
FIELDS.snow = ['#eef2f6', '#e6ecf2', '#f4f6f8', '#dde5ee', '#e9eef3'];

export function buildWorld(THREE, scene, L, B2T, o = {}) {
  const W = o.W || 24, D = o.D || 22, night = !!o.night, seed = o.seed || 1;
  const snow = !!o.snow, pal = snow ? FIELDS.snow : night ? FIELDS.night : FIELDS.day, horizon = new THREE.Color(L.hor);
  // the set's own ground spans x in [-W/2, W/2], y in [-2, D-2]; the world must sit just under it there
  const x0 = -W / 2, x1 = W / 2, y0 = -2.5, y1 = D - 2;
  const outside = (x, y) => { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1); return Math.hypot(dx, dy); };
  const height = (x, y) => {
    const d = outside(x, y); if (d <= 0) return -.25;
    const r = Math.hypot(x, y - D / 2);
    const rise = Math.min(1, d / 40);                                        // flat next to the set, rolling further out
    let h = (fbm(x / 38, y / 38, seed) - .35) * 14 * rise * rise + (fbm(x / 9, y / 9, seed + 5) - .5) * 1.2 * rise;
    const m = Math.max(0, (r - 150) / 70);                                    // the mountain ring
    h += m * m * 30 * (.6 + .8 * fbm(x / 55, y / 55, seed + 9));
    return Math.max(-.2, h) - .2 * (1 - Math.min(1, d / 3));
  };
  // ---- terrain: one big plane, vertex coloured
  const S = 520, N = 150, geo = new THREE.PlaneGeometry(S, S, N, N);
  const pos = geo.attributes.position, col = [], c = new THREE.Color(), mc = new THREE.Color(snow ? MOUNTAIN.snow : night ? MOUNTAIN.night : MOUNTAIN.day);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i) + D / 2, h = height(x, y);
    pos.setXYZ(i, x, y, h);
    // patchwork: fields are rotated rectangles; each takes one colour, with soft noise inside
    const a = .45 + .3 * Math.sin(seed), fx = x * Math.cos(a) - y * Math.sin(a), fy = x * Math.sin(a) + y * Math.cos(a);
    const cell = Math.floor(fx / 22) * 31 + Math.floor(fy / 14);
    c.set(pal[Math.floor(hash(cell, 3, seed) * pal.length)]);
    const tone = .88 + .24 * fbm(x / 4, y / 4, seed + 2); c.multiplyScalar(tone);
    const edge = Math.min(Math.abs(((fx / 22) % 1 + 1) % 1 - .5), Math.abs(((fy / 14) % 1 + 1) % 1 - .5));   // hedgerows on the field edges
    if (edge > .47 && outside(x, y) > 6) c.multiplyScalar(snow ? .9 : .62);
    const r = Math.hypot(x, y - D / 2), mt = Math.min(1, Math.max(0, (r - 150) / 60));
    c.lerp(mc, mt); if (h > 30) c.lerp(new THREE.Color(night ? '#3a4660' : '#eef2f6'), Math.min(1, (h - 30) / 12));   // snow caps
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // plan coords (x, y, z-up) -> three (x, z, -y): rotate the plane so its local z is world up
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  terrain.receiveShadow = true; terrain.name = 'world_terrain'; terrain.userData.role = 'ground'; scene.add(terrain);

  // ---- groves of trees on the hills (instanced trunks and round canopies)
  const nT = o.trees ?? 420, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.18, .26, 1, 6), new THREE.MeshLambertMaterial({ color: night ? '#1a1612' : '#5a4030' }), nT);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), nT);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(); let t = 0, tries = 0;
  const leaf = snow ? ['#2a3a34', '#33443c', '#e8eef2'] : night ? ['#1c2a26', '#22302a', '#1a2622'] : ['#3f6a32', '#4a7a3a', '#55803c', '#36602e', '#5f8a42'];
  while (t < nT && tries < nT * 30) {
    tries++;
    const gx = (hash(tries, 1, seed) - .5) * 300, gy = hash(tries, 2, seed) * 230 - 30;
    if (outside(gx, gy) < 7 || fbm(gx / 20, gy / 20, seed + 7) < .52) continue;        // only where the grove noise says so: clumps, not a carpet
    const r = Math.hypot(gx, gy - D / 2); if (r > 170) continue;
    const h = height(gx, gy), s = 1.6 + hash(tries, 4, seed) * 2.2;
    M.compose(B2T([gx, gy, h + s * .6]), Q, Sc.set(s * .5, s * 1.2, s * .5)); trunk.setMatrixAt(t, M);
    M.compose(B2T([gx, gy, h + s * 1.55]), Q, Sc.set(s, s * 1.1, s)); crown.setMatrixAt(t, M);
    crown.setColorAt(t, c.set(leaf[Math.floor(hash(tries, 5, seed) * leaf.length)]));
    t++;
  }
  trunk.count = crown.count = t; trunk.castShadow = crown.castShadow = false; crown.receiveShadow = true;
  trunk.name = 'world_tree_trunk'; crown.name = 'world_tree_crown'; scene.add(trunk, crown);

  // ---- grass: real blades in the set's grassy ground (thick in front of the camera, where Rick's lens sits low)
  if (o.grass !== false) {
    const blade = new THREE.BufferGeometry();        // a tapered, slightly bent blade: 7 vertices, 5 triangles
    const bv = [-.5, 0, 0, .5, 0, 0, -.38, .35, .06, .38, .35, .06, -.2, .7, .16, .2, .7, .16, 0, 1, .3];
    blade.setAttribute('position', new THREE.Float32BufferAttribute(bv, 3));
    blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
    const gc = []; for (let i = 0; i < 7; i++) { const k = bv[i * 3 + 1]; gc.push(.35 + .65 * k, .35 + .65 * k, .35 + .65 * k); }   // dark root, light tip
    blade.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); blade.computeVertexNormals();
    const area = (x1 - x0) * (Math.min(y1, o.grassDepth ?? 12) - y0), nG = Math.min(o.maxBlades ?? 60000, Math.round(area * (o.density ?? 260)));
    const gmat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const grass = new THREE.InstancedMesh(blade, gmat, nG);
    const blocked = (x, y) => (o.noGrass || []).some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
    const gcol = night ? ['#2a3a3a', '#24343a', '#30403c'] : ['#6f9a3e', '#7fa84a', '#8aac4e', '#5f8a36', '#9ab45a', '#a8a856'];
    let g = 0;
    for (let i = 0; i < nG * 1.4 && g < nG; i++) {
      // more blades near the camera: y drawn with a bias toward the front
      const x = x0 + hash(i, 11, seed) * (x1 - x0), u = hash(i, 12, seed), y = y0 + u * u * (Math.min(y1, o.grassDepth ?? 12) - y0);
      if (blocked(x, y)) continue;
      if (fbm(x / 1.5, y / 1.5, seed + 3) < .28) continue;                      // bare patches
      const hgt = (.12 + .32 * hash(i, 13, seed)) * (o.grassHeight ?? 1), wid = .025 + .02 * hash(i, 14, seed);
      Q.setFromAxisAngle(V.set(0, 1, 0), hash(i, 15, seed) * Math.PI * 2);
      M.compose(B2T([x, y, -.02]), Q, Sc.set(wid, hgt, hgt * (.6 + .6 * hash(i, 16, seed))));
      grass.setMatrixAt(g, M); grass.setColorAt(g, c.set(gcol[Math.floor(hash(i, 17, seed) * gcol.length)]).multiplyScalar(.85 + .3 * hash(i, 18, seed)));
      g++;
    }
    grass.count = g; grass.receiveShadow = true; grass.castShadow = false; grass.name = 'world_grass'; grass.userData.noExport = true; scene.add(grass);
  }

  // ---- aerial haze: the near world is clear, hills soften, mountains sink into the sky colour
  scene.fog = snow ? new THREE.Fog(new THREE.Color('#d9dee6'), 14, 150) : new THREE.Fog(horizon, night ? 20 : 40, night ? 220 : 420);
  return { height };
}
