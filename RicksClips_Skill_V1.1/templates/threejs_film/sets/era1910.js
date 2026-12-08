import { buildBee } from './insects3d.js';   // 2026-12 bee-scale sets put sisters on the comb
// ERA1910 (2026-12, The Dreadnought Hoax): nine full 3D locations built from the user's reference sheet (episodes/dreadnought/env/ref),
// corrected where the sheet disagrees with the record (see ENVIRONMENT_REFERENCE_ANALYSIS.md):
//   street (London, Feb 1910: horse omnibus + hansom + open motor car, gas lamps, wet setts, the Westminster clock tower down the vista)
//   costumier (theatrical costumier's dressing room)   telegraph (GPO instrument room)   station (Paddington train shed, GWR loco + coaches)
//   carriage (GWR saloon interior, landscape running past)   harbour (Weymouth quay: cranes, warehouses, pinnace, the fleet at anchor)
//   anchorage (HMS Dreadnought at anchor seen from the pinnace)   deck (handled by place_kit, which calls dreadnoughtParts for extras)
//   engine (turbine room below decks: casings, pipe runs, hand wheels, gauges, gangway, steam)
// Every set is real geometry on all sides: interiors have four walls and a ceiling whose faces point INTO the room (single-sided),
// so a camera outside the room sees straight through the near wall and a camera inside can turn round and see a finished wall.
// Small repeated parts (windows, rivets, sleepers, spokes, pipe flanges) are merged per material into one mesh (few draw calls).
// One HMS Dreadnought model (dreadnought()) is used in harbour and anchorage at true size (160 m), so the ship never changes shape.
// Plan coordinates: metres, x right, y away from the default camera, z up. B2T converts to three.js.

export const KINDS1910 = ['street', 'costumier', 'telegraph', 'station', 'carriage', 'harbour', 'anchorage', 'deck', 'engine', 'workroom', 'gravelpit', 'geosoc', 'gallery', 'lab1953', 'sussex', 'nhm', 'solicitor', 'yard', 'meadow', 'underwater', 'bedroom', 'kebab', 'clinic', 'stage', 'runway', 'beach', 'jurassic', 'iceland', 'antarctica', 'hive', 'entrance', 'flowers', 'uvflower', 'bloomfield', 'breakfast', 'fruit', 'picnic'];
export const use1910 = (kind, layout = {}) => KINDS1910.includes(kind) && (layout.era == null || (layout.era >= 1890 && layout.era <= 1925))
  && !(kind === 'street' && layout.era == null) && !(kind === 'station' && layout.era == null);

export function build1910(THREE, scene, K) {
  const { B2T, toon, add, anchor, anims, W, D, layout, kind } = K;
  const RL = K.RL, PB = K.PB, seed = layout.seed || 1;
  const hash = (i) => { const x = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const cache = new Map(), once = (k, f) => cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k));
  // ---------------- materials (kit3d relief / PBR when on, toon otherwise)
  const mat = {
    wood: (c, s) => once('w' + c + s, () => RL ? RL('wood', c, { normal: .8, ...(s ? { scale: s } : {}) }) : toon(c)),
    stone: (c, s) => once('s' + c + s, () => RL ? RL('stone', c, { normal: .7, ...(s ? { scale: s } : {}) }) : toon(c)),
    brick: (c) => once('b' + c, () => RL ? RL('brick', c) : toon(c)),
    cobble: (c) => once('c' + c, () => RL ? RL('cobble', c, { normal: 1 }) : toon(c)),
    plaster: (c) => once('p' + c, () => RL ? RL('plaster', c, { normal: .5 }) : toon(c)),
    brass: (c = '#c9a24a') => once('br' + c, () => PB ? PB.metal('brass', { color: c, rough: .32 }) : toon(c)),
    copper: (c = '#b87333') => once('cu' + c, () => PB ? PB.metal('bronze', { color: c, rough: .35, patina: .15 }) : toon(c)),
    gold: (c = '#c9a24a') => once('au' + c, () => PB ? PB.metal('gold', { color: c }) : toon(c)),
    iron: (c = '#24272c') => once('fe' + c, () => PB ? PB.metal('iron', { color: c, rough: .6, rust: .15 }) : toon(c)),
    steel: (c = '#8a9098', r = .45) => once('st' + c + r, () => PB ? PB.metal('steel', { color: c, rough: r }) : toon(c)),
    wet: (c = '#2a2c30') => once('wet' + c, () => PB ? PB.metal('wet', { color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: .08, metalness: .2 })),
    paint: (c) => once('t' + c, () => toon(c)),
    spaint: (c, r = .6) => once('sp' + c + r, () => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: .1 })),   // ship paint: PBR, so the grey reads as painted steel in the sun, not flat toon
    cloth: (c) => once('cl' + c, () => new THREE.MeshLambertMaterial({ color: c })),
    glass: (c = '#9fb4c4', o = .35) => once('g' + c + o, () => new THREE.MeshStandardMaterial({ color: c, roughness: .05, metalness: .3, transparent: true, opacity: o, depthWrite: false })),
    glow: (c) => once('l' + c, () => new THREE.MeshBasicMaterial({ color: c })),
    tex: (key, w, h, draw, o = {}) => once('x' + key, () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (o.repeat) t.repeat.set(o.repeat[0], o.repeat[1]);
      if (o.toonMap) { const m = toon('#ffffff').clone(); m.map = t; m.color.set('#ffffff'); return m; }
      return o.basic ? new THREE.MeshBasicMaterial({ map: t, transparent: !!o.alpha, side: o.side || THREE.FrontSide }) : o.lambert ? new THREE.MeshLambertMaterial({ map: t, transparent: !!o.alpha, side: o.side || THREE.FrontSide })
        : new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? .8, metalness: o.metal ?? 0, transparent: !!o.alpha, side: o.side || THREE.FrontSide }); }),
  };
  // riveted warship plating (grey paint, plate seams, rivet rows, rust streaks); UVs of ExtrudeGeometry/Box are metres, so repeat = 1/size
  const plate = (col = '#868b91', key = 'hull') => mat.tex('plate' + col + key, 512, 512, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = hash(i) * w, y = hash(i + 7) * h; g.fillStyle = `rgba(${hash(i + 3) > .5 ? '255,255,255' : '0,0,0'},${.025 + hash(i + 5) * .03})`; g.fillRect(x, y, 6 + hash(i + 9) * 30, 3 + hash(i + 11) * 12); }
    g.strokeStyle = 'rgba(30,32,36,.55)'; g.lineWidth = 2; for (let y = 0; y <= h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let r = 0; r < 4; r++) for (let x = (r % 2) * w / 4; x <= w; x += w / 2) { g.beginPath(); g.moveTo(x, r * h / 4); g.lineTo(x, (r + 1) * h / 4); g.stroke(); }
    g.fillStyle = 'rgba(40,42,46,.6)'; for (let y = 6; y <= h; y += h / 4) for (let x = 4; x < w; x += 12) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); g.beginPath(); g.arc(x, y - 12, 1.6, 0, 7); g.fill(); }
    for (let i = 0; i < 14; i++) { const x = hash(i * 3) * w, y0 = hash(i * 5) * h, gr = g.createLinearGradient(0, y0, 0, y0 + 90); gr.addColorStop(0, 'rgba(110,70,40,.35)'); gr.addColorStop(1, 'rgba(110,70,40,0)'); g.fillStyle = gr; g.fillRect(x, y0, 3 + hash(i) * 3, 90); }
  }, { repeat: [1 / 6, 1 / 6], rough: .62, metal: .15 });

  // scrubbed teak decking: 15 cm planks running fore and aft, black pitch seams, staggered butts, every plank its own tone, fine grain (6 m tile)
  const teak = () => mat.tex('teakdeck', 1024, 1024, (g, w, h) => {
    const pw = h / 40; g.fillStyle = '#b3a58c'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 40; r++) { const y = r * pw; let x = -hash(r * 7) * w * .7;
      while (x < w) { const len = w * (.55 + hash(r * 13 + x) * .4), t = hash(r * 31 + Math.floor(x)), c = 160 + t * 34 | 0;
        g.fillStyle = `rgb(${c},${c - 12 | 0},${c - 34 | 0})`; g.fillRect(x, y, len, pw);
        for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(${hash(k + r) > .5 ? '90,70,50' : '235,225,205'},${.05 + hash(k * 3 + r) * .07})`; g.fillRect(x, y + hash(k * 5 + r + x) * pw, len, .8 + hash(k + x) * 1.4); }
        g.fillStyle = 'rgba(20,16,12,.85)'; g.fillRect(x + len - 1, y, 2, pw); x += len; }
      g.fillStyle = 'rgba(18,14,10,.9)'; g.fillRect(0, y, w, 2.2); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${hash(i) > .6 ? '70,60,50' : '255,250,235'},${.03 + hash(i + 2) * .05})`; g.beginPath(); g.ellipse(hash(i + 3) * w, hash(i + 4) * h, 20 + hash(i + 5) * 90, 6 + hash(i + 6) * 30, 0, 0, 7); g.fill(); }
  }, { repeat: [1 / 6, 1 / 6], rough: .78 });
  // a rain puddle: the env-mapped wet coat, clipped to an irregular soft-edged blob so it reads as standing water on the stones, not a disc
  const puddleMat = () => once('puddle2', () => { const m = mat.wet('#2c2e34').clone(); const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 14; i++) { const a = hash(i + 70) * 6.28, r = 30 + hash(i + 71) * 60, gr = g.createRadialGradient(128 + Math.cos(a) * r * .6, 128 + Math.sin(a) * r * .6, 0, 128 + Math.cos(a) * r * .6, 128 + Math.sin(a) * r * .6, r);
      gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.7, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
    const t = new THREE.CanvasTexture(cv); m.alphaMap = t; m.transparent = true; m.opacity = .85; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.userData.maskSolid = false; return m; });
  // ---------------- primitives
  const rot = (m, o) => { if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.order) m.rotation.order = o.order; };
  const M = (geo, mt, name, role, at, o = {}) => { const m = new THREE.Mesh(geo, mt); if (at) m.position.copy(B2T(at)); rot(m, o); if (o.scale) m.scale.set(...o.scale); const r = add(m, name, role, { cast: o.cast ?? true, mat: o.mat, parent: o.parent }); if (o.noRecv || /ceiling|clerestory/.test(name)) r.receiveShadow = false; return r; };
  const BOX = (name, role, mt, w, d, h, at, o = {}) => M(new THREE.BoxGeometry(w, h, d), mt, name, role, [at[0], at[1], (at[2] || 0) + h / 2], o);       // at = centre of the base
  const CYL = (name, role, mt, r, h, at, o = {}) => M(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 18, 1, !!o.open), mt, name, role, [at[0], at[1], (at[2] || 0) + h / 2], o);
  const light = (col, i, dist, at, o = {}) => { const l = new THREE.PointLight(col, i, dist, o.decay ?? 1.6); l.position.copy(B2T(at)); if (o.shadow) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.002; } scene.add(l); l.userData.noExport = true; return l; };
  const spot = (col, i, at, to, o = {}) => { const l = new THREE.SpotLight(col, i, o.dist ?? 30, o.angle ?? .6, o.pen ?? .6, 1.4); l.position.copy(B2T(at)); l.target.position.copy(B2T(to)); scene.add(l); scene.add(l.target); if (o.shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0015; } return l; };
  // merge batches: many small parts of one material become ONE mesh
  const batches = new Map();
  const put = (key, geo, at, o = {}) => { const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ'));
    const s = o.scale ? new THREE.Vector3(...o.scale) : new THREE.Vector3(1, 1, 1); m.compose(B2T(at), q, s); const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); (batches.get(key) || batches.set(key, []).get(key)).push(g); };
  const pbox = (key, w, d, h, at, o) => put(key, new THREE.BoxGeometry(w, h, d), [at[0], at[1], (at[2] || 0) + h / 2], o);
  const pcyl = (key, r, h, at, o = {}) => put(key, new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg ?? 12, 1, !!o.open), [at[0], at[1], (at[2] || 0) + h / 2], o);
  const flush = (key, mt, name, role, o = {}) => { const gs = batches.get(key); if (!gs || !gs.length) return null; batches.delete(key); let n = 0; for (const g of gs) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let k = 0;
    for (const g of gs) { pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); uv.set(g.attributes.uv.array, k * 2); k += g.attributes.position.count; g.dispose(); }
    for (let i = 0; i < n; i++) { const ax = Math.abs(nor[i * 3]), ay = Math.abs(nor[i * 3 + 1]), az = Math.abs(nor[i * 3 + 2]), X = pos[i * 3], Y = pos[i * 3 + 1], Z = pos[i * 3 + 2];
      if (ay >= ax && ay >= az) { uv[i * 2] = X; uv[i * 2 + 1] = Z; } else if (ax >= az) { uv[i * 2] = Z; uv[i * 2 + 1] = Y; } else { uv[i * 2] = X; uv[i * 2 + 1] = Y; } }   // metres: tiled textures keep their real size
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.computeBoundingSphere();
    const m = new THREE.Mesh(G, mt); return add(m, name, role, { cast: o.cast ?? true, mat: o.mat, parent: o.parent }); };
  // a tube along plan points (pipes, rails, cables)
  const tube = (name, role, mt, pts, r, o = {}) => { const c = new THREE.CatmullRomCurve3(pts.map(p => B2T(p)), false, 'catmullrom', o.tension ?? .05); return M(new THREE.TubeGeometry(c, o.seg ?? Math.max(8, pts.length * 6), r, o.rseg ?? 8, false), mt, name, role, null, o); };
  const strut = (key, a, b, r) => { const A = B2T(a), Bv = B2T(b), len = A.distanceTo(Bv), g = new THREE.CylinderGeometry(r, r, len, 6); g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()), m = new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1)); const gg = g.toNonIndexed(); gg.applyMatrix4(m); (batches.get(key) || batches.set(key, []).get(key)).push(gg); };
  // a room: floor + four single-sided walls facing in + ceiling facing down (a camera outside sees through the near wall)
  const room = (x0, x1, y0, y1, h, mats, o = {}) => {
    BOX('floor', 'wood', mats.floor, x1 - x0, y1 - y0, .2, [(x0 + x1) / 2, (y0 + y1) / 2, -.2], { cast: false });
    const wall = (name, w, at, ry, mt) => { const m = M(new THREE.PlaneGeometry(w, h), mt, name, 'plaster', at, { ry, cast: false }); m.material.side = THREE.FrontSide; return m; };
    wall('wall_back', x1 - x0, [(x0 + x1) / 2, y1, h / 2], Math.PI, mats.back || mats.wall);
    wall('wall_front', x1 - x0, [(x0 + x1) / 2, y0, h / 2], 0, mats.wall);
    wall('wall_left', y1 - y0, [x0, (y0 + y1) / 2, h / 2], Math.PI / 2, mats.wall);
    wall('wall_right', y1 - y0, [x1, (y0 + y1) / 2, h / 2], -Math.PI / 2, mats.right || mats.wall);
    if (!o.noCeil) M(new THREE.PlaneGeometry(x1 - x0, y1 - y0), mats.ceil || mat.plaster('#d8cdb8'), 'ceiling', 'plaster', [(x0 + x1) / 2, (y0 + y1) / 2, h], { rx: Math.PI / 2, cast: false });
  };
  const sign = (text, w, h, at, o = {}) => { const mt = mat.tex('sign' + text + (o.bg || ''), 512, Math.round(512 * h / w), (g, cw, ch) => { g.fillStyle = o.bg || '#1f3a5a'; g.fillRect(0, 0, cw, ch); g.strokeStyle = o.fg || '#f2ead2'; g.lineWidth = ch * .06; g.strokeRect(ch * .08, ch * .08, cw - ch * .16, ch - ch * .16);
      g.fillStyle = o.fg || '#f2ead2'; g.font = `bold ${Math.round(ch * (o.size || .48))}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = String(text).split('|'); L.forEach((s, i) => g.fillText(s, cw / 2, ch * (i + .5) / L.length + ch * .02)); }, { rough: .4 });
    return M(new THREE.PlaneGeometry(w, h), mt, o.name || 'sign_board', 'set', at, { ry: o.ry || 0, cast: false }); };

  // ================= reusable period assets =================
  const gasLamp = (x, y, o = {}) => {             // iron column, cross-bar, square glazed lantern with a flame; light on the nearest few
    const h = o.h ?? 3.4;
    pcyl('lamp_iron', .16, .5, [x, y, 0], { r2: .1, seg: 10 }); pcyl('lamp_iron', .07, h - .5, [x, y, .5], { r2: .05, seg: 8 }); pbox('lamp_iron', .9, .06, .06, [x, y, h - .45]);
    pcyl('lamp_iron', .2, .06, [x, y, h - .02], { r2: .16, seg: 4, ry: Math.PI / 4 }); pcyl('lamp_iron', .03, .25, [x, y, h + .6], { r2: .2, seg: 4, ry: Math.PI / 4 });
    put('lamp_glass', new THREE.CylinderGeometry(.21, .15, .58, 4, 1, true), [x, y, h + .32], { ry: Math.PI / 4 }); pcyl('lamp_flame', .05, .14, [x, y, h + .2], { seg: 6 });
    if (o.light) { const l = light('#ffc06a', o.i ?? 2.4, o.dist ?? 9, [x, y - .3, h + .25]); const base = l.intensity; anims.push(lt => { l.intensity = base * (.93 + .07 * Math.sin(lt * 9 + x * 3) * Math.sin(lt * 5.3 + y)); }); }
  };
  const flushLamps = () => { flush('lamp_iron', mat.iron('#1c1e22'), 'gas_lamp_iron', 'metal'); flush('lamp_glass', mat.glow('#ffd58a'), 'gas_lamp_glass_lamp', 'lamp', { cast: false }); flush('lamp_flame', mat.glow('#fff2c8'), 'gas_lamp_flame_lamp', 'lamp', { cast: false }); };
  const wheel = (key, x, y, z, r, o = {}) => {     // spoked carriage wheel in the plan x-z plane (axle along y) unless o.axisX
    const ry = o.axisX ? 0 : Math.PI / 2; put(key, new THREE.TorusGeometry(r, r * .06, 6, 24), [x, y, z], { ry });
    for (let k = 0; k < (o.spokes ?? 12); k++) { const a = k / (o.spokes ?? 12) * Math.PI; put(key, new THREE.BoxGeometry(.035, r * 2, .035), [x, y, z], o.axisX ? { rz: a } : { ry: Math.PI / 2, rz: a, order: 'YXZ' }); }
    put(key, new THREE.CylinderGeometry(r * .14, r * .14, .16, 10), [x, y, z], o.axisX ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 });
  };
  const horse = (x, y, ry = 0, col = '#3a2418', name = 'horse') => {   // a draught horse, facing -y at ry 0 (toward the camera); head bobs
    const g = new THREE.Group(); g.name = name; const hm = mat.cloth(col), dk = mat.cloth('#1e140e');
    const P = (geo, m, at, o = {}) => { const ms = new THREE.Mesh(geo, m); ms.position.copy(B2T(at)); rot(ms, o); if (o.scale) ms.scale.set(...o.scale); ms.castShadow = true; ms.name = name + '_part'; ms.userData.role = 'cloth'; g.add(ms); return ms; };
    P(new THREE.SphereGeometry(.5, 16, 12), hm, [0, 0, 1.35], { scale: [.85, 1, 1.9] }); P(new THREE.SphereGeometry(.42, 14, 10), hm, [0, .55, 1.4], { scale: [.95, 1, 1.3] }); P(new THREE.SphereGeometry(.4, 14, 10), hm, [0, -.55, 1.42], { scale: [.95, 1, 1.25] });
    for (const [lx, ly] of [[-.22, -.62], [.22, -.62], [-.22, .62], [.22, .62]]) { P(new THREE.CylinderGeometry(.08, .1, .95, 8), hm, [lx, ly, .62]); P(new THREE.CylinderGeometry(.06, .05, .45, 8), dk, [lx, ly, .2]); P(new THREE.CylinderGeometry(.08, .09, .1, 8), dk, [lx, ly, .03]); }
    const neck = new THREE.Group(); neck.position.copy(B2T([0, -.75, 1.65])); g.add(neck);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, .9, 10), hm); nk.position.set(0, .35, -.18); nk.rotation.x = -.55; neck.add(nk);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(.24, .7, .26), hm); hd.position.set(0, .62, -.6); hd.rotation.x = -1.15; neck.add(hd);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(.06, .85, .12), dk); mane.position.set(0, .45, 0); mane.rotation.x = -.55; neck.add(mane);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(.05, .14, 6), hm); e.position.set(s * .08, .82, -.42); neck.add(e); }
    const tail = P(new THREE.CylinderGeometry(.03, .1, .8, 6), dk, [0, .98, 1.15], { rx: .35 });
    for (const c of [nk, hd, mane]) { c.castShadow = true; c.name = name + '_part'; c.userData.role = 'cloth'; }
    P(new THREE.TorusGeometry(.32, .07, 6, 14), mat.cloth('#2a1a10'), [0, -.72, 1.6], { rx: Math.PI / 2 - .5 });   // collar
    g.position.copy(B2T([x, y, 0])); g.rotation.y = ry; scene.add(g);
    anims.push(lt => { neck.rotation.x = .12 * Math.sin(lt * 2.2 + x); tail.rotation.z = .15 * Math.sin(lt * 1.3 + y); });
    return g;
  };
  const group = (i0, name) => { const g = new THREE.Group(); g.name = name; for (const m of scene.children.slice(i0)) g.add(m); scene.add(g); return g; };
  const hansom = (x, y, ry = 0) => {                // two-wheeled hansom cab, horse in front (toward -y), driver's perch behind
    const i0 = scene.children.length, body = mat.paint('#151719'), trim = mat.paint('#6a1e1e');
    BOX('hansom_body', 'wood', body, 1.3, 1.2, 1.35, [0, .3, .95]); BOX('hansom_roof', 'wood', body, 1.4, 1.35, .08, [0, .3, 2.3]);
    BOX('hansom_apron', 'wood', trim, 1.2, .05, .55, [0, -.32, .95]); BOX('hansom_perch', 'wood', body, .5, .4, .5, [0, 1.05, 2.15]);
    M(new THREE.PlaneGeometry(.9, .55), mat.glass('#8aa0b0', .45), 'hansom_window_glass', 'glass', [0, -.31, 1.85], { cast: false });
    wheel('hansom_wheel', -.78, .45, .85, .85); wheel('hansom_wheel', .78, .45, .85, .85); flush('hansom_wheel', mat.paint('#1a1a1c'), 'hansom_wheel', 'wood');
    for (const s of [-1, 1]) { const sh = M(new THREE.CylinderGeometry(.03, .04, 3.2, 6), mat.wood('#2a1a10'), 'hansom_shaft', 'wood', [s * .42, -1.45, 1.05], { rx: Math.PI / 2 - .12 }); }
    for (const s of [-1, 1]) { CYL('hansom_lamp_lamp', 'lamp', mat.glow('#ffd58a'), .07, .18, [s * .7, -.35, 1.65]); }
    const g = group(i0, 'hansom_cab'); const hs = horse(0, -3.1, 0, '#4a2c1a', 'hansom_horse'); scene.remove(hs); g.add(hs); hs.position.copy(B2T([0, -3.1, 0]));
    g.position.copy(B2T([x, y, 0])); g.rotation.y = ry; return g;
  };
  const omnibus = (x, y, ry = 0) => {               // a horse omnibus of 1900-1910: open top with garden seats, curved stair at the back, two horses
    const i0 = scene.children.length, red = mat.paint('#7a2420'), cream = mat.paint('#e6dcc0'), dk = mat.paint('#1c1c1e');
    BOX('omnibus_body', 'wood', red, 2.0, 4.6, 1.55, [0, 0, .75]); BOX('omnibus_waist', 'wood', cream, 2.04, 4.64, .4, [0, 0, 2.3]);
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) M(new THREE.PlaneGeometry(.7, .6), mat.glass('#c9b48a', .7), 'omnibus_window', 'glass', [s * 1.01, -1.8 + k * .9, 1.75], { ry: s * Math.PI / 2, cast: false });
    sign('GENERAL', 1.7, .32, [1.03, 0, 2.5], { bg: '#e6dcc0', fg: '#7a2420', ry: Math.PI / 2, name: 'omnibus_sign_board' }); sign('PICCADILLY|VICTORIA', 1.7, .4, [-1.03, 0, 2.5], { bg: '#e6dcc0', fg: '#1c1c1e', ry: -Math.PI / 2, name: 'omnibus_sign_board' });
    BOX('omnibus_roof_deck', 'wood', mat.wood('#6a4a2e'), 2.0, 4.6, .08, [0, 0, 2.7]);
    for (let k = 0; k < 6; k++) { pbox('bus_seat', 1.5, .3, .08, [0, -2 + k * .78, 3.1]); pbox('bus_seat', 1.5, .05, .4, [0, -1.85 + k * .78, 3.1]); }
    for (const s of [-1, 1]) { pbox('bus_rail', .04, 4.6, .04, [s * 1.0, 0, 3.4]); for (let k = 0; k < 9; k++) pbox('bus_rail', .03, .03, .7, [s * 1.0, -2.25 + k * .56, 2.75]); }
    for (let k = 0; k < 8; k++) pbox('bus_rail', .6, .25, .05, [.6 - k * .02, 2.4 + k * .04, .4 + k * .34], { rz: k * .18 });
    flush('bus_seat', mat.wood('#4a3020'), 'omnibus_garden_seat', 'wood'); flush('bus_rail', mat.iron('#1c1e22'), 'omnibus_rail', 'metal');
    for (const [wx, wy, r] of [[-1.05, -1.6, .55], [1.05, -1.6, .55], [-1.05, 1.5, .75], [1.05, 1.5, .75]]) wheel('bus_wheel', wx, wy, r, r);
    flush('bus_wheel', dk, 'omnibus_wheel', 'wood');
    const g = group(i0, 'horse_omnibus');
    for (const s of [-1, 1]) { const hs = horse(s * .55, -4.4, 0, s > 0 ? '#5a3a22' : '#3a2418', 'omnibus_horse'); scene.remove(hs); g.add(hs); hs.position.copy(B2T([s * .55, -4.4, 0])); }
    g.position.copy(B2T([x, y, 0])); g.rotation.y = ry; return g;
  };
  const motorCar = (x, y, ry = 0) => {              // an open 1908-10 tourer: brass radiator and lamps, wooden-spoked wheels, buttoned seats
    const i0 = scene.children.length, bodyM = mat.paint('#1f2a24'), blk = mat.paint('#111214');
    BOX('car_chassis', 'metal', blk, 1.5, 3.6, .2, [0, 0, .5]); BOX('car_body', 'metal', bodyM, 1.45, 2.0, .7, [0, .6, .7]); BOX('car_bonnet', 'metal', bodyM, 1.0, 1.1, .55, [0, -.95, .7]);
    BOX('car_radiator_brass', 'metal', mat.brass(), 1.02, .1, .7, [0, -1.52, .6]); BOX('car_seat', 'cloth', mat.cloth('#3a1e18'), 1.3, .5, .55, [0, .2, 1.35]); BOX('car_seat', 'cloth', mat.cloth('#3a1e18'), 1.3, .5, .55, [0, 1.25, 1.35]);
    M(new THREE.PlaneGeometry(1.1, .5), mat.glass('#c8d6dc', .3), 'car_windscreen_glass', 'glass', [0, -.35, 1.65], { rx: -.15, cast: false });
    for (const s of [-1, 1]) { CYL('car_lamp_brass', 'metal', mat.brass(), .13, .22, [s * .62, -1.5, 1.0], { rx: Math.PI / 2 }); M(new THREE.CircleGeometry(.1, 16), mat.glow('#fff0c0'), 'car_headlamp_lens', 'lamp', [s * .62, -1.62, 1.11], { ry: Math.PI, cast: false });
      for (const [yy, z] of [[-1.2, .45], [1.3, .45]]) { const mg = M(new THREE.CylinderGeometry(.46, .46, .22, 16, 1, true, 0, Math.PI), blk, 'car_mudguard', 'metal', [s * .7, yy, z + .1], { rz: Math.PI / 2 }); mg.material.side = THREE.DoubleSide; }
      BOX('car_running_board', 'wood', mat.wood('#3a2a1a'), .2, 1.3, .04, [s * .78, .05, .32]); }
    for (const [wx, wy] of [[-.7, -1.2], [.7, -1.2], [-.7, 1.3], [.7, 1.3]]) { wheel('car_wheel', wx, wy, .45, .42, { spokes: 12 }); put('car_tyre', new THREE.TorusGeometry(.43, .06, 8, 24), [wx, wy, .45], { ry: Math.PI / 2 }); }
    flush('car_wheel', mat.wood('#8a6a3a'), 'car_wheel', 'wood'); flush('car_tyre', mat.paint('#e8e4da'), 'car_tyre', 'cloth');
    CYL('car_steering', 'metal', blk, .02, .6, [-.35, -.15, 1.2], { rx: .5 }); M(new THREE.TorusGeometry(.2, .02, 6, 18), blk, 'car_steering_wheel', 'metal', [-.35, -.3, 1.68], { rx: Math.PI / 2 - .5 });
    const g = group(i0, 'motor_car'); g.position.copy(B2T([x, y, 0])); g.rotation.y = ry; return g;
  };
  const facade = (side, y0, len, floors, o = {}) => {   // a London front of `floors` storeys along y (side -1 = left of the street, faces +x)
    const x = o.x ?? side * 6.6, fh = o.fh ?? 3.6, H = floors * fh + 1.2, depth = 9, fx = x - side * .0, col = o.col || '#b9ab92';
    BOX('building_body', 'stone', o.brick ? mat.brick(o.brick) : mat.stone(col, 1.6), depth, len, H, [x + side * depth / 2, y0 + len / 2, 0], { cast: true });
    const face = x;                                   // the street face
    const nWin = Math.max(2, Math.floor(len / 2.6));
    for (let f = 0; f < floors; f++) {
      const z = f * fh, top = f === floors - 1;
      pbox('cornice', .5, len, .22, [face - side * .2, y0 + len / 2, z + fh - .1]);
      for (let i = 0; i < nWin; i++) {
        const yy = y0 + (i + .5) * len / nWin, lit = hash(f * 31 + i * 7 + y0) > (f === 0 ? .25 : .62);
        if (f === 0 && o.shop && i % 3 !== 2) { put('shop_lit', new THREE.PlaneGeometry(len / nWin * .8, 2.2), [face - side * .02, yy, 1.5], { ry: -side * Math.PI / 2 }); pbox('surround', .14, len / nWin * .85, .16, [face - side * .07, yy, 2.62]); continue; }
        if (f === 0 && i % 3 === 2) { put('door_dark', new THREE.PlaneGeometry(1.1, 2.4), [face - side * .02, yy, 1.2], { ry: -side * Math.PI / 2 }); pbox('surround', .2, 1.5, .25, [face - side * .1, yy, 2.4]); continue; }
        const ww = 1.05, wh = top ? 1.5 : 1.9, wz = z + .9 + wh / 2;
        put(lit ? 'win_lit' : 'win_dark', new THREE.PlaneGeometry(ww, wh), [face - side * .02, yy, wz], { ry: -side * Math.PI / 2 });
        pbox('surround', .16, ww + .3, .14, [face - side * .08, yy, wz + wh / 2]); pbox('surround', .2, ww + .4, .1, [face - side * .1, yy, wz - wh / 2 - .1]);
        if (!top && f > 0) put('surround', new THREE.CylinderGeometry(ww / 2 + .15, ww / 2 + .15, .16, 12, 1, false, 0, Math.PI), [face - side * .08, yy, wz + wh / 2 + .02], { rz: side * Math.PI / 2, rx: Math.PI / 2, order: 'ZXY' });
        put('win_bar', new THREE.BoxGeometry(.04, wh, .04), [face - side * .04, yy, wz]); put('win_bar', new THREE.BoxGeometry(.04, .04, ww), [face - side * .04, yy, wz + .1]);
      }
    }
    if (o.shop) {   // shop front: a painted fascia with gilt letters over the windows and a striped canvas awning let down over the pavement
      const names = ['TOBACCONIST', 'CHEMIST', 'TAILOR & OUTFITTER', 'TEA ROOMS', 'BOOTMAKER', 'STATIONER', 'HOSIER', 'CONFECTIONER'], nm = names[Math.floor(hash(y0 * 3.1) * names.length)];
      sign(nm, len * .9, .55, [face - side * .12, y0 + len / 2, 2.95], { bg: ['#1e3a2a', '#3a1a1e', '#1a2440', '#2a2a2a'][Math.floor(hash(y0) * 4)], fg: '#d8b45a', ry: -side * Math.PI / 2, size: .3, name: 'shop_fascia' });
      const aw = M(new THREE.PlaneGeometry(len * .86, 1.5), mat.tex('awning' + (Math.floor(hash(y0 + 1) * 3)), 256, 64, (g, w, h) => { const cs = [['#7a2a24', '#e8dcc4'], ['#2a4a32', '#e8dcc4'], ['#2a3a5a', '#e4d8c0']][Math.floor(hash(y0 + 1) * 3)];
        for (let i = 0; i < 16; i++) { g.fillStyle = cs[i % 2]; g.fillRect(i * w / 16, 0, w / 16, h); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h * .82, w, h * .18);
        for (let i = 0; i < 16; i++) { g.fillStyle = cs[i % 2]; g.beginPath(); g.moveTo(i * w / 16, h * .82); g.lineTo((i + 1) * w / 16, h * .82); g.lineTo((i + .5) * w / 16, h); g.fill(); } }, { side: THREE.DoubleSide, rough: .9 }),
        'shop_awning_canvas', 'cloth', [face - side * .68, y0 + len / 2, 2.55], { ry: -side * Math.PI / 2, rx: -.55, order: 'YXZ' });
      for (const e of [-1, 1]) strut('awning_arm', [face - side * .05, y0 + len / 2 + e * len * .42, 2.75], [face - side * 1.3, y0 + len / 2 + e * len * .42, 2.2], .025); }
    pbox('cornice', .9, len, .45, [face - side * .35, y0 + len / 2, H - .45]);
    for (let k = 0; k < Math.max(1, Math.floor(len / 7)); k++) { pbox('chimney', 1.0, .7, 2.2, [x + side * (2 + hash(k + y0) * 4), y0 + 2 + k * 7, H]); for (let p = 0; p < 3; p++) pcyl('chimney', .12, .5, [x + side * (2 + hash(k + y0) * 4), y0 + 1.75 + k * 7 + p * .25, H + 2.2], { seg: 8 }); }
    if (o.dormers) for (let k = 0; k < nWin; k += 2) { const yy = y0 + (k + .5) * len / nWin; put('dormer', new THREE.ConeGeometry(1.0, 1.6, 4), [x + side * 1.2, yy, H + .8], { ry: Math.PI / 4 }); }
    if (o.railings) for (let yy = y0 + .2; yy < y0 + len; yy += .18) pcyl('railing', .015, 1.0, [face - side * 1.1, yy, 0], { seg: 4 });
  };
  const flushFacades = () => {
    flush('cornice', mat.stone('#c8bca4', 1.2), 'building_cornice', 'stone'); flush('surround', mat.stone('#cfc4ae', 1.2), 'window_surround', 'stone');
    flush('win_lit', mat.tex('win_lit', 128, 192, (g, w, h) => {   // a lit sash window: warm room, lace and drapes, a lamp glow, the blind half down
      const gr = g.createRadialGradient(w * .55, h * .6, 4, w * .5, h * .6, h * .7); gr.addColorStop(0, '#ffd890'); gr.addColorStop(.5, '#e8a050'); gr.addColorStop(1, '#7a4420'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,240,215,.28)'; for (let i = 0; i < 9; i++) g.fillRect(w * .18 + i * w * .07, h * .3, 2, h * .7);
      g.fillStyle = '#5a1e1a'; g.fillRect(0, 0, w * .2, h); g.fillRect(w * .8, 0, w * .2, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 6; i++) { g.fillRect(i * w * .033, 0, 1.5, h); g.fillRect(w * .8 + i * w * .033, 0, 1.5, h); }
      g.fillStyle = '#d8c090'; g.fillRect(0, 0, w, h * .26); g.fillStyle = 'rgba(80,50,20,.35)'; g.fillRect(0, h * .24, w, 3);
      g.fillStyle = '#2a1a10'; g.fillRect(w * .4, h * .62, w * .2, h * .2); g.fillStyle = 'rgba(30,20,12,.8)'; g.fillRect(w * .48, h * .45, w * .04, h * .2); }, { basic: true }), 'building_window_lamp', 'lamp', { cast: false });
    flush('shop_lit', mat.tex('shop_lit', 256, 192, (g, w, h) => {   // a lit shop window: shelves of jars, boxes and bottles, a gas mantle glow, gilt lettering on the glass
      g.fillStyle = '#e8b868'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * .5, h * .2, 4, w * .5, h * .3, w * .7); gr.addColorStop(0, 'rgba(255,245,210,.9)'); gr.addColorStop(1, 'rgba(120,60,20,.6)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 3; r++) { const y = h * (.32 + r * .22); g.fillStyle = '#4a2a14'; g.fillRect(0, y, w, 4); for (let i = 0; i < 14; i++) { const x = 6 + i * 18 + hash(i + r * 9) * 6, bh = 10 + hash(i * 3 + r) * 22, c = ['#7a2a1a', '#2a4a5a', '#e8dcc0', '#3a5a2a', '#8a6a2a', '#5a2a4a'][Math.floor(hash(i * 7 + r) * 6)];
        g.fillStyle = c; if (hash(i + r * 3) > .5) { g.fillRect(x, y - bh, 11, bh); } else { g.beginPath(); g.ellipse(x + 6, y - bh / 2, 6, bh / 2, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,240,.35)'; g.fillRect(x + 2, y - bh + 2, 2, bh - 4); } }
      g.fillStyle = 'rgba(70,40,18,.9)'; g.fillRect(0, h * .9, w, h * .1); g.fillStyle = 'rgba(255,235,190,.18)'; g.fillRect(w * .1, 0, w * .08, h); }, { basic: true }), 'shop_window_lamp', 'lamp', { cast: false });
    flush('awning_arm', mat.iron('#1a1c20'), 'awning_iron_arm', 'metal', { cast: false }); flush('win_dark', mat.wet('#20262e'), 'building_window_glass', 'glass', { cast: false });
    flush('win_bar', mat.paint('#e8e0cc'), 'window_bar', 'wood'); flush('door_dark', mat.wood('#2a1c12'), 'building_door', 'wood', { cast: false });
    flush('chimney', mat.brick('#7a4a36'), 'chimney_stack', 'stone'); flush('dormer', mat.paint('#3a3e46'), 'roof_dormer', 'metal'); flush('railing', mat.iron('#16181c'), 'area_railing', 'metal');
  };
  const clockTower = (x, y, s = 1) => {             // a Westminster-style clock tower closing the vista (silhouette scale, far away)
    const st = mat.stone('#b8a888', 4), i0 = scene.children.length;
    BOX('tower_shaft', 'stone', st, 12, 12, 62, [0, 0, 0]); for (let k = 0; k < 6; k++) for (const sx of [-1, 1]) pbox('tower_rib', .8, .8, 62, [sx * 6, -6 + k * 2.4, 0]);
    BOX('tower_clock_stage', 'stone', st, 14, 14, 12, [0, 0, 62]); for (const [dx, dy, r] of [[0, -7.05, 0], [7.05, 0, -Math.PI / 2], [-7.05, 0, Math.PI / 2]]) M(new THREE.CircleGeometry(3.4, 32), mat.glow('#fff2d0'), 'tower_clock_face_lamp', 'lamp', [dx, dy, 68], { ry: r, cast: false });
    BOX('tower_belfry', 'stone', st, 12, 12, 8, [0, 0, 74]); put('tower_rib', new THREE.ConeGeometry(9.5, 18, 4), [0, 0, 91], { ry: Math.PI / 4 });
    for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) put('tower_rib', new THREE.ConeGeometry(.9, 7, 4), [dx, dy, 85.5]);
    pcyl('tower_rib', .3, 12, [0, 0, 98], { seg: 6 });
    flush('tower_rib', mat.paint('#5a5a52'), 'tower_pinnacles', 'stone');
    const g = group(i0, 'clock_tower'); g.position.copy(B2T([x, y, 0])); g.scale.setScalar(s); return g;
  };
  // THE SEA (2026-12 ocean pass): a GPU ocean. Gerstner swell + chop in the vertex shader (true crests and troughs that move along),
  // sixteen anti-aliased capillary ripples in the fragment shader, Fresnel reflection of this place's own sky dome, a sun glitter path,
  // turquoise light through the crests, crest foam from the wave Jacobian broken up by noise, wind patches (cat's paws) and a radial
  // grid that is centimetre-dense at the stage and coarse at the horizon. o.amp scales the sea state; o.calm = [r0, r1, min] stills it near the stage.
  const OCEAN_GLSL = `
    uniform float uT, uAmp; uniform vec3 uCalm; uniform vec2 uC0;
    const int NW = 9;
    const vec4 WV[NW] = vec4[NW](            // dir.x, dir.y, wavelength (m), steepness
      vec4( .80, .60, 64., .16), vec4( .55, .83, 37., .15), vec4( .97,-.24, 23., .14), vec4( .30, .95, 14., .12), vec4( .88, .47, 9.1, .10),
      vec4(-.20, .98, 5.8, .09), vec4( .99, .10, 3.7, .08), vec4( .62,-.78, 2.4, .07), vec4( .40, .92, 1.6, .06));
  `;
  const oceanMat = (col, o) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: .42, metalness: 0 });
    const U = { uT: { value: 0 }, uAmp: { value: o.amp ?? .6 }, uCalm: { value: new THREE.Vector3(...(o.calm || [8, 45, .25])) }, uC0: { value: new THREE.Vector2(0, 0) },
      uTop: { value: new THREE.Color('#5f86b8') }, uHor: { value: new THREE.Color('#c8d4dc') }, uSunD: { value: new THREE.Vector3(.4, .5, .3).normalize() }, uSunC: { value: new THREE.Color('#fff2dc') },
      uDeep: { value: new THREE.Color(o.deep || '#0d2a36') }, uScat: { value: new THREE.Color(o.scatter || '#1f7a7a') }, uFoam: { value: o.foam ?? 1 }, uHA: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uHB: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) } };
    m.userData.oceanU = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        ${OCEAN_GLSL}
        varying vec3 vWP; varying float vJ, vH, vCalm;`)
      .replace('#include <beginnormal_vertex>', `
        vec3 wp0 = (modelMatrix * vec4(position, 1.)).xyz; vec2 p = wp0.xz;
        float rr = length(p - uC0), calm = mix(uCalm.z, 1., smoothstep(uCalm.x, uCalm.y, rr)); vCalm = calm;
        float camD = length(cameraPosition.xz - p), spacing = .26 + .025 * rr;
        vec3 disp = vec3(0.), T = vec3(1., 0., 0.), B = vec3(0., 0., 1.); float jxx = 1., jzz = 1., jxz = 0.;
        for (int i = 0; i < NW; i++) {
          vec2 d = normalize(WV[i].xy); float L = WV[i].z, k = 6.28318 / L, c = sqrt(9.8 / k);
          float fade = smoothstep(4. * spacing, 7. * spacing, L) * (1. - smoothstep(L * 40., L * 120., camD));
          float Q = WV[i].w * uAmp * calm * fade, a = Q / k, f = k * (dot(d, p) - c * uT) + float(i) * 1.7;
          float sf = sin(f), cf = cos(f);
          disp += vec3(d.x * a * cf, a * sf, d.y * a * cf);
          T += vec3(-d.x * d.x * Q * sf, d.x * Q * cf, -d.x * d.y * Q * sf);
          B += vec3(-d.x * d.y * Q * sf, d.y * Q * cf, -d.y * d.y * Q * sf);
          jxx -= d.x * d.x * Q * sf; jzz -= d.y * d.y * Q * sf; jxz -= d.x * d.y * Q * sf;
        }
        vJ = jxx * jzz - jxz * jxz; vH = disp.y;
        vec3 nW = normalize(cross(B, T));
        vec3 objectNormal = normalize((inverse(mat3(modelMatrix)) * nW));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = position + inverse(mat3(modelMatrix)) * disp; vWP = wp0 + disp;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uT, uFoam; uniform vec4 uHA[4], uHB[4]; uniform vec3 uTop, uHor, uSunD, uSunC, uDeep, uScat; varying vec3 vWP; varying float vJ, vH, vCalm;
        float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(hsh(i), hsh(i + vec2(1., 0.)), f.x), mix(hsh(i + vec2(0., 1.)), hsh(i + vec2(1., 1.)), f.x), f.y); }
        float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
        vec3 skyAt(vec3 r){ float e = clamp(r.y, 0., 1.); return mix(uHor, uTop, pow(clamp(e * 2.2, 0., 1.), .7)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // capillary ripples: analytic slopes, each one faded out before it aliases (fwidth of its own phase)
        vec2 pp = vWP.xz; float gust = fbm(pp * .018 + vec2(uT * .02, -uT * .015)); float rip = mix(.35, 1.25, smoothstep(.3, .75, gust)) * mix(.45, 1., vCalm);
        vec2 slope = vec2(0.);
        for (int i = 0; i < 16; i++) {
          float fi = float(i), an = fi * 2.399 + .3, L = .12 * pow(1.32, fi); vec2 d = vec2(cos(an), sin(an)); float k = 6.28318 / L, c = sqrt(9.8 / k + .074 * k);
          float ph = k * dot(d, pp) - c * k * uT + fi * 3.1, w = fwidth(ph), aa = 1. - smoothstep(.6, 1.8, w);
          slope += d * cos(ph) * (.055 * aa * rip);
        }
        vec3 nW0 = normalize(inverseTransformDirection(normal, viewMatrix));
        vec3 nW = normalize(nW0 + vec3(-slope.x, 0., -slope.y));
        normal = normalize((viewMatrix * vec4(nW, 0.)).xyz);
        vec3 Vw = normalize(cameraPosition - vWP);
        float NdV = max(dot(nW, Vw), 0.), Fr = .02 + .98 * pow(1. - NdV, 5.);
        vec3 Rw = reflect(-Vw, nW); Rw.y = abs(Rw.y);
        // crest foam: where the Gerstner surface folds (Jacobian low), torn into streaks by noise; whitecaps strongest in gusts
        float fn = fbm(pp * vec2(.35, .9) + vec2(uT * .25, uT * .1)) * .65 + .35 * vnoise(pp * 2.7 - uT * .3);
        float foam = uFoam * (1. - smoothstep(.22, .62, vJ)) * smoothstep(.35, .7, fn) * (.6 + .6 * gust);
        foam = clamp(foam + uFoam * .25 * smoothstep(.83, .95, fn) * (1. - smoothstep(.45, .75, vJ)), 0., 1.);
        // contact foam where the sea meets a hull or the quay wall, and the wake streaming astern (capsules: centre, angle, half length | radius, strength, wake length)
        for (int i = 0; i < 4; i++) { if (uHB[i].y <= 0.) continue;
          vec2 dq = pp - uHA[i].xy; float ca = cos(uHA[i].z), sa = sin(uHA[i].z); vec2 q = vec2(ca * dq.x + sa * dq.y, -sa * dq.x + ca * dq.y);
          float sd = length(vec2(max(abs(q.x) - uHA[i].w, 0.), q.y)) - uHB[i].x;
          float brk = fbm(pp * 1.6 + vec2(uT * .5, -uT * .35)), lace = fbm(pp * 4.2 - vec2(uT * .8, uT * .2));
          float contact = (1. - smoothstep(0., .5 + .9 * brk, sd)) * smoothstep(-.6, -.05, sd) * smoothstep(.25, .6, lace + .25);
          float ast = -q.x - uHA[i].w, wk = 0.;
          if (uHB[i].z > 0. && ast > 0.) { float spread = uHB[i].x * .8 + ast * .16, edge = abs(abs(q.y) - spread * .85);
            wk = exp(-ast / uHB[i].z) * ((1. - smoothstep(0., spread, abs(q.y))) * .55 + (1. - smoothstep(0., .5 + ast * .03, edge)) * .6) * smoothstep(.3, .65, lace * .6 + brk * .6); }
          foam = max(foam, clamp((contact + wk) * uHB[i].y, 0., 1.)); }
        roughnessFactor = mix(.06, .9, foam);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = uDeep;`)
      .replace('#include <opaque_fragment>', `
        vec3 sky = skyAt(Rw);
        float sd = max(dot(Rw, normalize(uSunD)), 0.), sunUp = smoothstep(-.02, .12, uSunD.y);
        vec3 glint = uSunC * sunUp * (pow(sd, 900.) * 14. + pow(sd, 120.) * 1.1 + pow(sd, 18.) * .12);
        vec3 refl = (sky + glint) * Fr;
        // light through the crests: thin water at the top of a wave facing away from the sun glows green-blue
        float sss = clamp(vH * .9 + .25, 0., 1.6) * pow(max(dot(Vw, -vec3(uSunD.x, 0., uSunD.z)) * .5 + .5, 0.), 2.) * (1. - Fr);
        vec3 body = uDeep * (.35 + .65 * dot(uHor, vec3(.3, .5, .2))) * (1. - Fr) + uScat * sss * .55 * (.4 + .6 * dot(uSunC, vec3(.3, .5, .2))) * sunUp;
        vec3 water = body + refl + outgoingLight * .25;
        vec3 foamC = vec3(.86, .9, .92) * (.55 + .45 * max(nW.y, 0.)) * (.55 + .6 * dot(uHor, vec3(.3, .5, .2)));
        outgoingLight = mix(water, foamC, foam * .9);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'ocean1910';
    return m;
  };
  const skyCols = (U) => {   // read this place's own sky: dome vertex colours (baseLight) or a kit3d dome shader, the fog horizon, the sun light
    let top = null, hor = scene.fog ? scene.fog.color.clone() : null;
    scene.traverse(ob => { if (top || !ob.isMesh || !ob.geometry || !ob.geometry.parameters || ob.geometry.parameters.radius !== 400) return;
      const mu = ob.material && ob.material.uniforms; if (mu && mu.top) { top = mu.top.value.clone(); if (mu.hor) hor = mu.hor.value.clone(); return; }
      const c = ob.geometry.attributes.color, p = ob.geometry.attributes.position; if (!c) return; let bi = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > p.getY(bi)) bi = i; top = new THREE.Color(c.getX(bi), c.getY(bi), c.getZ(bi)); });
    if (top) U.uTop.value.copy(top); if (hor) U.uHor.value.copy(hor);
    const sun = scene.children.find(l => l.isDirectionalLight && l.castShadow) || scene.children.find(l => l.isDirectionalLight);
    if (sun) { U.uSunD.value.copy(sun.position).sub(sun.target.position).normalize(); U.uSunC.value.copy(sun.color).multiplyScalar(Math.min(1.6, .45 + sun.intensity * .35)); }
  };
  const sea = (z, size = 1400, col = '#0d2a36', cy = 0, o = {}) => {
    const N = 320, geo = new THREE.PlaneGeometry(2, 2, N, N); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, h = size / 2, a = .06;          // radial grid: spacing ~0.26 m at the stage, ~12 m at the edge
    for (let i = 0; i < p.count; i++) { const f = (u) => Math.sign(u) * (a * Math.abs(u) + (1 - a) * Math.abs(u) ** 3) * h; p.setX(i, f(p.getX(i))); p.setZ(i, f(p.getZ(i))); }
    geo.computeBoundingSphere(); geo.boundingSphere.radius = size;
    const m = new THREE.Mesh(geo, oceanMat(col, o)); m.frustumCulled = false;
    m.position.copy(B2T([0, cy, z])); add(m, 'sea_water', 'water', { cast: false });
    const U = m.material.userData.oceanU; let read = false;
    anims.push((lt) => { if (!read) { skyCols(U); read = true; } U.uT.value = lt; });
    let nh = 0;   // m.userData.hull([x, y] plan, ry, length, beam, strength, wake length): contact foam + wake for a boat, a ship or a quay face
    m.userData.hull = (at, ry, Lh, Bh, k = 1, wake = 0) => { if (nh > 3) return; const w = B2T([at[0], at[1], 0]); U.uHA.value[nh].set(w.x, w.z, -ry, Math.max(0, Lh / 2 - Bh / 2)); U.uHB.value[nh].set(Bh / 2, k, wake, 0); nh++; };
    return m;
  };
  const flagTex = (k) => mat.tex('flag' + k, 256, 128, (g, w, h) => {
    if (k === 'ensign') { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8262c'; g.fillRect(0, h * .42, w, h * .16); g.fillRect(w * .44, 0, w * .12, h); }
    if (k === 'ensign' || k === 'jack') { const cw = k === 'jack' ? w : w * .44, ch = k === 'jack' ? h : h * .42; g.fillStyle = '#1f2d6a'; g.fillRect(0, 0, cw, ch); g.strokeStyle = '#f4f2ec'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 0); g.lineTo(cw, ch); g.moveTo(cw, 0); g.lineTo(0, ch); g.stroke();
      g.strokeStyle = '#c8262c'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#f4f2ec'; g.fillRect(cw * .42, 0, cw * .16, ch); g.fillRect(0, ch * .38, cw, ch * .24); g.fillStyle = '#c8262c'; g.fillRect(cw * .46, 0, cw * .08, ch); g.fillRect(0, ch * .44, cw, ch * .12); }
    if (k.startsWith('sig')) { const c = ['#c8262c', '#e8c832', '#1f3a8a', '#f4f2ec', '#111'], i = +k.slice(3); g.fillStyle = c[i % 5]; g.fillRect(0, 0, w, h); g.fillStyle = c[(i + 2) % 5]; if (i % 3 === 0) g.fillRect(w / 3, 0, w / 3, h); else if (i % 3 === 1) g.fillRect(0, h / 3, w, h / 3); else { g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.lineTo(0, h); g.fill(); } }
  }, { lambert: true, side: THREE.DoubleSide });
  const flag = (k, x, y, z, w, h, o = {}) => { const m = M(new THREE.PlaneGeometry(w, h, 8, 4), flagTex(k), 'flag_cloth', 'cloth', [x + (o.alongY ? 0 : w / 2), y + (o.alongY ? w / 2 : 0), z], { ry: o.alongY ? Math.PI / 2 : 0, cast: false, parent: o.parent });
    const p = m.geometry.attributes.position, base = Float32Array.from(p.array); anims.push(lt => { for (let i = 0; i < p.count; i++) { const u = (base[i * 3] + w / 2) / w; p.array[i * 3 + 2] = base[i * 3 + 2] + u * .18 * w * Math.sin(lt * 5 + u * 6 + x); } p.needsUpdate = true; }); return m; };

  // ---------------- HMS DREADNOUGHT (1906), one model for every shot. Length along +x (bow at +x), centreline y = 0, waterline z = 0.
  // From the bow: A turret, conning tower + bridge, fore funnel, tripod foremast right behind it, wing turrets P (port) / Q (starboard)
  // amidships, after funnel, mainmast with boat derrick, X and Y turrets on the centreline aft. Boats amidships, net booms along the sides.
  const dreadnought = (x, y, ry = 0, o = {}) => {
    const i0 = scene.children.length, L = 160, Bm = 25, GREY = '#878c92', LIGHT = '#9aa0a6', DARK = '#26292e', hullM = plate('#83888e', 'hull'), supM = plate('#959aa0', 'sup');
    const sh = new THREE.Shape(); sh.moveTo(-L / 2, -Bm * .32); sh.quadraticCurveTo(-L / 2 - 2.5, 0, -L / 2, Bm * .32); sh.quadraticCurveTo(-L / 2 + 14, Bm / 2, -L / 2 + 34, Bm / 2); sh.lineTo(L / 2 - 42, Bm / 2);
    sh.quadraticCurveTo(L / 2 - 8, Bm * .38, L / 2, 0); sh.quadraticCurveTo(L / 2 - 8, -Bm * .38, L / 2 - 42, -Bm / 2); sh.lineTo(-L / 2 + 34, -Bm / 2); sh.quadraticCurveTo(-L / 2 + 14, -Bm / 2, -L / 2, -Bm * .32);
    const ext = (h, z0, m, name, s = 1) => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 18 }); g.rotateX(-Math.PI / 2); g.scale(s, 1, s); return M(g, m, name, 'metal', [0, 0, z0]); };
    ext(3.2, -3.2, mat.spaint('#6a2a22'), 'dn_bottom'); ext(.6, -.3, mat.spaint('#1c1d20'), 'dn_boot_topping', 1.002); ext(7.2, .3, hullM, 'dn_hull');
    const fc = ext(2.6, 7.5, hullM, 'dn_forecastle'); fc.scale.set(.6, 1, .995); fc.position.x += 160 * .2;   // the long forecastle deck from the bow to abaft the after funnel
    ext(.2, 7.5, teak(), 'dn_quarterdeck_planks', .985); const fcd = ext(.2, 10.1, teak(), 'dn_forecastle_planks', .985); fcd.scale.set(.6 * .985, 1, .98); fcd.position.x += 160 * .2;
    // portholes, two rows; net-shelf and booms; hawse pipes and anchors
    for (let k = 0; k < 44; k++) { const px = -70 + k * 3.2; if (px > 70) break; for (const s of [-1, 1]) { put('dn_port', new THREE.CylinderGeometry(.22, .22, .1, 10), [px, s * (Bm / 2 + .01), 4.0], { rx: Math.PI / 2 }); if (px > -40) put('dn_port', new THREE.CylinderGeometry(.22, .22, .1, 10), [px + 1.4, s * (Bm / 2 + .01), 8.6], { rx: Math.PI / 2 }); } }
    for (const s of [-1, 1]) { put('dn_dark', new THREE.CylinderGeometry(.5, .5, 112, 10), [0, s * (Bm / 2 + .45), 7.1], { rz: Math.PI / 2 }); for (let k = 0; k < 14; k++) put('dn_dark', new THREE.CylinderGeometry(.12, .12, 9, 6), [-55 + k * 8, s * (Bm / 2 + .5), 6.6], { rz: Math.PI / 2 - .04 }); }
    for (const s of [-1, 1]) { put('dn_dark', new THREE.CylinderGeometry(.7, .7, .3, 14), [L / 2 - 9, s * (Bm * .36 + .1), 7.0], { rx: Math.PI / 2 }); put('dn_dark', new THREE.BoxGeometry(.5, .35, 3.0), [L / 2 - 9, s * (Bm * .36 + .25), 5.6]); put('dn_dark', new THREE.BoxGeometry(2.2, .35, .4), [L / 2 - 9, s * (Bm * .36 + .25), 4.2]); }
    flush('dn_port', mat.spaint('#15171a'), 'dn_portholes', 'metal', { cast: false });
    // rails along both deck edges (stanchions merged)
    for (let k = 0; k < 105; k++) { const px = -78 + k * 1.5; const z = px > -L * .1 ? 10.3 : 7.7, half = px > L / 2 - 42 ? (Bm / 2) * (1 - (px - (L / 2 - 42)) / 42) * .95 : px < -L / 2 + 30 ? Bm / 2 * .85 : Bm / 2 - .3;
      if (px > L / 2 - 2) break; for (const s of [-1, 1]) put('dn_rail', new THREE.CylinderGeometry(.03, .03, 1.1, 4), [px, s * half, z + .55]); }
    // turrets: barbette, armoured house (sloped front), two 12-inch guns; trained fore-and-aft (ty, dir +1 = forward)
    const turret = (tx, ty, z, dir) => { pcyl('dn_sup', 4.6, 2.2, [tx, ty, z], { seg: 24 }); pbox('dn_sup', 9.5, 8.6, 3.0, [tx - dir * .6, ty, z + 2.2]); put('dn_sup', new THREE.BoxGeometry(2.6, 2.4, 8.6), [tx + dir * 4.6, ty, z + 3.4], { rz: 0 });
      pbox('dn_sup', 1.6, 1.4, .8, [tx - dir * 2.2, ty + 2.5, z + 5.2]); pbox('dn_sup', 1.6, 1.4, .8, [tx - dir * 2.2, ty - 2.5, z + 5.2]);
      for (const sy of [-1.7, 1.7]) { put('dn_gun', new THREE.CylinderGeometry(.33, .52, 14, 14), [tx + dir * 11.5, ty + sy, z + 3.5], { rz: -dir * Math.PI / 2 }); put('dn_gun', new THREE.CylinderGeometry(.6, .6, 1.2, 14), [tx + dir * 5.3, ty + sy, z + 3.5], { rz: Math.PI / 2 }); }
      anchor('turret_' + Math.round(tx), [x + tx, y + ty, z + 3.5]); };
    turret(58, 0, 10.3, 1); turret(4, -Bm / 2 + 4.6, 10.3, 1); turret(4, Bm / 2 - 4.6, 10.3, 1); turret(-34, 0, 7.7, -1); turret(-58, 0, 7.7, -1);
    // forward superstructure: conning tower, bridge decks, chart house, searchlights
    pbox('dn_sup', 12, 13, 3.0, [38, 0, 10.3]); pcyl('dn_sup', 2.6, 4.6, [44, 0, 10.3], { seg: 18 }); pbox('dn_sup', 9, 16, 2.6, [37, 0, 13.3]);
    pbox('dn_dark', 9.2, 16.2, .2, [37, 0, 15.9]); pbox('dn_sup', 5, 7, 2.4, [36, 0, 16.1]); for (let k = 0; k < 7; k++) put('dn_glass', new THREE.PlaneGeometry(1.0, .7), [41.52, -3 + k, 14.8], { ry: Math.PI / 2 });
    for (const s of [-1, 1]) { pcyl('dn_dark', .7, 1.0, [33, s * 6.5, 16.1], { seg: 14 }); pbox('dn_rail2', 6, .05, 1.0, [37, s * 8, 15.9]); }
    // funnels: fore (just abaft the bridge) and after; the tripod sits right behind the fore funnel
    const funnel = (fx, h) => { put('dn_funnel', new THREE.CylinderGeometry(3.0, 3.2, h, 24), [fx, 0, 13 + h / 2], { scale: [1.35, 1, .85] }); put('dn_dark', new THREE.CylinderGeometry(3.05, 3.05, 1.4, 24), [fx, 0, 13 + h - .7], { scale: [1.36, 1, .86] });
      for (let k = 0; k < 4; k++) put('dn_dark', new THREE.TorusGeometry(3.12, .08, 4, 28), [fx, 0, 15 + k * 4], { rx: Math.PI / 2, scale: [1.35, .85, 1] }); anchor('funnel_' + Math.round(fx), [x + fx, y, 13 + h + 1]); };
    funnel(26, 20); funnel(-8, 20);
    const tx0 = 18, ttop = 42;
    for (const [lx, ly] of [[tx0 + 1, 0], [tx0 - 6, 4.5], [tx0 - 6, -4.5]]) strut('dn_tripod', [lx, ly, 10.3], [tx0, 0, ttop], .55);
    pbox('dn_sup', 5.5, 5.5, 2.8, [tx0, 0, ttop - 1]); pbox('dn_dark', 6, 6, .2, [tx0, 0, ttop + 1.8]); pcyl('dn_tripod', .32, 16, [tx0, 0, ttop + 2], { r2: .18, seg: 8 });
    for (const [yz, w] of [[ttop + 9, 14], [ttop + 5, 10]]) put('dn_tripod', new THREE.CylinderGeometry(.12, .12, w, 6), [tx0, 0, yz], { rx: Math.PI / 2 });
    // after superstructure, mainmast with the boat derrick, boats on crutches
    pbox('dn_sup', 22, 10, 2.6, [-19, 0, 10.3]); pbox('dn_sup', 6, 6, 2.4, [-17, 0, 12.9]);
    pcyl('dn_tripod', .5, 34, [-17, 0, 10.3], { r2: .3, seg: 10 }); strut('dn_tripod', [-17, 0, 14], [-4, 0, 26], .22);
    for (const [bx, by] of [[-12, -3.6], [-12, 3.6], [-25, -3.0], [-25, 3.0]]) { put('dn_boat', new THREE.CapsuleGeometry(1.1, 6.5, 4, 10), [bx, by, 14.4], { rz: Math.PI / 2, scale: [1, 1, .7] }); pbox('dn_dark', .4, 2.2, .8, [bx - 2.5, by, 12.9]); pbox('dn_dark', .4, 2.2, .8, [bx + 2.5, by, 12.9]); }
    // jackstaff (Union Jack at anchor), ensign staff (White Ensign), signal halyards with a hoist of flags at the tripod yard
    pcyl('dn_dark', .1, 6, [L / 2 - 1.5, 0, 10.3], { seg: 6 }); pcyl('dn_dark', .12, 8, [-L / 2 + 1, 0, 7.7], { seg: 6 });
    // ---- 2026-12 detail pass: what the eye expects on a 1906-10 battleship at anchor (everything merged into a few batches)
    const halfAt = (px) => px > L / 2 - 42 ? (Bm / 2) * (1 - (px - (L / 2 - 42)) / 42) * .95 : px < -L / 2 + 30 ? Bm / 2 * .85 : Bm / 2 - .3;
    const deckZ = (px) => px > -16 ? 10.3 : 7.7;
    // guard rails: three wires on the stanchions, stepped where the forecastle ends
    for (const s of [-1, 1]) for (const dz of [.35, .7, 1.05]) { let prev = null; for (let px = -78; px <= L / 2 - 3; px += 3) { const p = [px, s * halfAt(px), deckZ(px) + dz]; if (prev && deckZ(prev[0]) === deckZ(px)) strut('dn_wire', prev, p, .018); prev = p; } }
    // anchor cables: hawse pipe to cable holder to the navel pipe, links as a chain of flattened tori
    for (const s of [-1, 1]) { const a = [L / 2 - 9, s * (Bm * .36 - .4), 10.35], b = [L / 2 - 24, s * 2.6, 10.35], n = 60;
      for (let k = 0; k < n; k++) { const u = k / n; put('dn_chain', new THREE.TorusGeometry(.16, .05, 4, 8), [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 10.4], { rx: k % 2 ? 0 : Math.PI / 2, rz: Math.atan2(b[1] - a[1], b[0] - a[0]) }); }
      pcyl('dn_dark', 1.0, .6, [b[0] - 1.6, b[1], 10.3], { seg: 18 }); pcyl('dn_dark', .5, .3, [b[0] - 3.4, b[1] * .8, 10.3], { seg: 12 }); }
    pcyl('dn_brass', .9, .7, [L / 2 - 30, 0, 10.3], { seg: 20 });                                       // capstan
    // cowl ventilators (white inside, grey outside) along both decks
    for (const [vx, vy] of [[48, -5.5], [48, 5.5], [30, -7.5], [30, 7.5], [12, -9], [12, 9], [-3, -6], [-3, 6], [-28, -7], [-28, 7], [-44, -6], [-44, 6], [-66, -4], [-66, 4]]) {
      const z = deckZ(vx), r = .45; pcyl('dn_sup', r, 2.0, [vx, vy, z], { seg: 12 }); put('dn_sup', new THREE.TorusGeometry(r * 1.1, r * .55, 8, 14, Math.PI * 1.2), [vx, vy, z + 2.2], { ry: Math.PI / 2, rz: vy > 0 ? 0 : Math.PI });
      put('dn_cowl', new THREE.CircleGeometry(r * 1.05, 14), [vx, vy - Math.sign(vy) * r * 1.2, z + 2.4], { rx: Math.sign(vy) * Math.PI / 2 }); }
    // 12-pdr anti-torpedo-boat guns on the turret roofs (two per turret) and in the superstructure
    for (const [tx, ty, z, dir] of [[58, 0, 10.3, 1], [4, -Bm / 2 + 4.6, 10.3, 1], [4, Bm / 2 - 4.6, 10.3, 1], [-34, 0, 7.7, -1], [-58, 0, 7.7, -1]]) for (const sy of [-2.2, 2.2]) {
      pcyl('dn_dark', .35, .6, [tx - dir * 2.5, ty + sy, z + 5.2], { seg: 10 }); put('dn_gun', new THREE.CylinderGeometry(.07, .1, 3.2, 8), [tx - dir * 2.5 + 1.5, ty + sy, z + 5.95], { rz: Math.PI / 2 }); pbox('dn_sup', .9, .1, .7, [tx - dir * 2.5 + .3, ty + sy, z + 5.6]); }
    for (const s of [-1, 1]) for (const gx of [-22, -14, 28]) { put('dn_gun', new THREE.CylinderGeometry(.08, .11, 3.4, 8), [gx, s * 5.6, 14.1], { rx: Math.PI / 2, rz: s * .12 }); pbox('dn_dark', .8, .8, .7, [gx, s * 5.0, 12.9]); }
    // searchlight platforms on the funnels and the tripod, with their lamps
    for (const [sx, sz] of [[26, 26], [-8, 26]]) for (const s of [-1, 1]) { pbox('dn_dark', 2.2, 2.2, .15, [sx - 3.4, s * 2.6, sz]); pcyl('dn_sup', .55, .8, [sx - 3.4, s * 2.6, sz + .15], { seg: 14 }); put('dn_lens', new THREE.CircleGeometry(.45, 14), [sx - 3.4, s * 2.6 + s * .56, sz + .55], { rx: -s * Math.PI / 2 }); strut('dn_wire', [sx - 2.4, s * 2.6, sz], [sx - 1.6, s * 1.6, sz - 3], .06); }
    // funnel waste-steam pipes up the after side, and the steam siren on the fore funnel
    for (const fx of [26, -8]) for (const s of [-1, 1]) pcyl('dn_sup', .22, 21.5, [fx - 4.3, s * .9, 13], { seg: 8 });
    // boats amidships: cutters, whalers and a steam pinnace on crutches, canvas covered, plus the boat booms
    for (const [bx, by, l, r] of [[-2, -7.6, 8.5, 1.2], [-2, 7.6, 8.5, 1.2], [-12, -8.2, 6.5, .9], [-12, 8.2, 6.5, .9], [-32, -9.6, 5.5, .8], [-32, 9.6, 5.5, .8]]) {
      put('dn_boat', new THREE.CapsuleGeometry(r, l, 4, 12), [bx, by, 12.0], { rz: Math.PI / 2, scale: [1, 1, .62] }); put('dn_canvas', new THREE.CapsuleGeometry(r * .92, l * .96, 3, 10), [bx, by, 12.25], { rz: Math.PI / 2, scale: [1, .45, .62] });
      for (const dx of [-l / 3, l / 3]) pbox('dn_dark', .3, r * 1.8, 1.0, [bx + dx, by, 10.5]); }
    for (const s of [-1, 1]) { strut('dn_tripod', [-17, s * 1, 14], [-4, s * 9.5, 18], .14); strut('dn_wire', [-4, s * 9.5, 18], [-17, 0, 40], .025); }
    // wireless aerial: four wires between the tripod topmast and the mainmast head, with spreaders; signal halyards
    for (const dy of [-1.5, -.5, .5, 1.5]) strut('dn_wire', [tx0, dy, ttop + 16], [-17, dy, 43], .02);
    put('dn_tripod', new THREE.CylinderGeometry(.06, .06, 3.4, 6), [tx0, 0, ttop + 16], { rx: Math.PI / 2 }); put('dn_tripod', new THREE.CylinderGeometry(.06, .06, 3.4, 6), [-17, 0, 43], { rx: Math.PI / 2 });
    for (const s of [-1, 1]) { strut('dn_wire', [tx0, s * 7, ttop + 9], [tx0 - 20, s * Bm / 2, 10.4], .02); strut('dn_wire', [tx0, s * 5, ttop + 5], [tx0 + 16, s * 8, 10.4], .02); strut('dn_wire', [-17, 0, 43], [-17 - 20, s * Bm / 2, 7.8], .025); }
    strut('dn_wire', [tx0, 0, ttop + 16], [L / 2 - 1.5, 0, 16.3], .02); strut('dn_wire', [-17, 0, 43], [-L / 2 + 1, 0, 15.7], .02);
    // deck furniture: bollards in pairs, fairleads, skylights, hatches, the accommodation ladder down the starboard side with its platform
    for (const bxp of [68, 52, 20, -24, -50, -70]) for (const s of [-1, 1]) for (const d of [0, 1.1]) pcyl('dn_dark', .28, .7, [bxp + d, s * (halfAt(bxp) - 1.0), deckZ(bxp)], { seg: 10 });
    for (const [hx, hy, w, d] of [[52, -3.5, 2.4, 1.8], [52, 3.5, 2.4, 1.8], [-48, 0, 3.2, 2.4], [-68, 0, 2.4, 1.8], [-26, 0, 2.2, 1.6]]) { const z = deckZ(hx); pbox('dn_sup', w, d, .5, [hx, hy, z]); pbox('dn_skylight', w * .85, d * .8, .08, [hx, hy, z + .5]); }
    { const lx = -40, s = 1, top = [lx, s * (Bm / 2 + .2), 7.7], bot = [lx - 9, s * (Bm / 2 + 1.6), .9];
      for (let k = 0; k <= 22; k++) { const u = k / 22; pbox('dn_ladder', .9, 1.2, .06, [top[0] + (bot[0] - top[0]) * u, top[1] + (bot[1] - top[1]) * u, top[2] + (bot[2] - top[2]) * u]); }
      for (const dy of [-.6, .6]) { strut('dn_wire', [top[0], top[1] + dy, top[2] + 1], [bot[0], bot[1] + dy, bot[2] + 1], .025); strut('dn_ladder', [top[0], top[1] + dy, top[2]], [bot[0], bot[1] + dy, bot[2]], .05); }
      pbox('dn_ladder', 2.4, 1.6, .15, [bot[0] - 1.2, bot[1], bot[2] - .2]); }
    // red lead streaks below the hawse pipes and the scuppers: weathering on the hull
    for (const s of [-1, 1]) { for (let k = 0; k < 18; k++) { const px = -60 + k * 7 + (k % 3); put('dn_rust', new THREE.PlaneGeometry(.35 + (k % 4) * .15, 2.2 + (k % 5) * .7), [px, s * (Bm / 2 + .03), 5.6 - (k % 5) * .2], { rx: s * Math.PI / 2 }); }
      put('dn_rust', new THREE.PlaneGeometry(1.4, 5.5), [L / 2 - 9, s * (Bm * .36 + .32), 3.9], { rx: s * Math.PI / 2, rz: s * .25 }); }
    flush('dn_sup', supM, 'dn_superstructure', 'metal'); flush('dn_funnel', supM, 'dn_funnel', 'metal'); flush('dn_tripod', mat.spaint(LIGHT), 'dn_tripod_mast', 'metal');
    flush('dn_gun', mat.spaint('#3a3e44'), 'dn_gun_12in', 'metal'); flush('dn_dark', mat.spaint(DARK), 'dn_fittings', 'metal'); flush('dn_rail', mat.spaint('#c9ccd0'), 'dn_rail', 'metal', { cast: false });
    flush('dn_rail2', mat.spaint('#c9ccd0'), 'dn_bridge_screen', 'metal'); flush('dn_glass', mat.glass('#c8dce6', .6), 'dn_bridge_glass', 'glass', { cast: false }); flush('dn_boat', mat.spaint('#ece6d6'), 'dn_boat', 'wood');
    flush('dn_wire', mat.spaint('#2a2c30', .5), 'dn_rigging_wire', 'metal', { cast: false }); flush('dn_chain', mat.iron('#2a2624'), 'dn_anchor_cable', 'metal', { cast: false });
    flush('dn_brass', mat.brass(), 'dn_capstan_brass', 'metal'); flush('dn_cowl', mat.spaint('#e8e4da'), 'dn_vent_cowl_inside', 'metal', { cast: false });
    flush('dn_lens', mat.spaint('#3e4650', .12), 'dn_searchlight_lens', 'glass', { cast: false }); flush('dn_canvas', mat.cloth('#d8d0bc'), 'dn_boat_cover', 'cloth');
    flush('dn_skylight', mat.glass('#9ab0c0', .8), 'dn_skylight_glass', 'glass', { cast: false }); flush('dn_ladder', mat.wood('#8a6a44', 2), 'dn_accommodation_ladder', 'wood');
    flush('dn_rust', new THREE.MeshStandardMaterial({ color: '#6a3a22', roughness: .9, transparent: true, opacity: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 'dn_rust_streaks', 'metal', { cast: false });
    const g = group(i0, o.name || 'hms_dreadnought');
    flag('jack', L / 2 - 1.5, 0, 15.5, 3.2, 1.6, { parent: g }); flag('ensign', -L / 2 + 1 - 5.4, 0, 14.8, 5.4, 2.7, { parent: g });
    for (let k = 0; k < 6; k++) flag('sig' + k, tx0 + .5, 0, ttop + 8.5 - k * 1.5, 1.6, 1.0, { parent: g });
    g.position.copy(B2T([x, y, o.z ?? 0])); g.rotation.y = ry; if (o.scale) g.scale.setScalar(o.scale); return g;
  };
  // a steam pinnace (naval launch): the cast stands on its deck at z 0, the hull goes down into the sea; funnel, canopy, brass
  const pinnace = (x, y, ry = 0, o = {}) => {
    const i0 = scene.children.length, L = o.L ?? 12, B = 3.1, sh = new THREE.Shape();
    sh.moveTo(-L / 2, -B / 2 * .7); sh.quadraticCurveTo(-L / 2 - .4, 0, -L / 2, B / 2 * .7); sh.lineTo(L / 2 - 3.5, B / 2); sh.quadraticCurveTo(L / 2 - .6, B / 2 * .6, L / 2, 0); sh.quadraticCurveTo(L / 2 - .6, -B / 2 * .6, L / 2 - 3.5, -B / 2); sh.closePath();
    const ex = (h, z0, m, name) => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 12 }); g.rotateX(-Math.PI / 2); return M(g, m, name, 'wood', [0, 0, z0]); };
    ex(1.4, -1.5, mat.paint('#22262c'), 'pinnace_hull'); ex(.06, -.08, mat.wood('#b08a5a', 2), 'pinnace_deck'); ex(.12, -.12, mat.paint('#e8e2d2'), 'pinnace_gunwale');
    pbox('pin_brass', .06, .06, .06, [0, 0, 0]);
    CYL('pinnace_funnel', 'metal', mat.paint('#2a2c30'), .32, 2.2, [L * .12, 0, 0]); CYL('pinnace_funnel_brass', 'metal', mat.brass(), .36, .3, [L * .12, 0, 2.2]);
    BOX('pinnace_engine_house', 'wood', mat.wood('#6a4a2e', 2), 2.2, 2.0, 1.0, [L * .12 + 1.4, 0, 0]);
    if (o.canopy !== false) for (const [cx, cy] of [[-L * .32, -1.2], [-L * .32, 1.2], [-L * .05, -1.2], [-L * .05, 1.2]]) pcyl('pin_brass', .04, 2.05, [cx, cy, 0], { seg: 6 });
    if (o.canopy !== false) BOX('pinnace_canopy', 'cloth', mat.cloth('#efe8d6'), L * .3, 2.8, .06, [-L * .185, 0, 2.05]);
    flush('pin_brass', mat.brass(), 'pinnace_brass_stanchion', 'metal'); flag('ensign', -L / 2 - 1.2, 0, 1.8, 1.2, .6);
    CYL('pinnace_ensign_staff', 'metal', mat.brass(), .03, 2.2, [-L / 2 + .1, 0, 0]);
    const g = group(i0, o.name || 'steam_pinnace'); g.position.copy(B2T([x, y, 0])); g.rotation.y = ry;
    const z0 = g.position.y; anims.push(lt => { g.position.y = z0 + .06 * Math.sin(lt * 1.3 + x); g.rotation.z = .012 * Math.sin(lt * 1.1); g.rotation.x = .008 * Math.sin(lt * .9 + 1); });
    return g;
  };
  const steamPuffs = (name, at, o = {}) => {        // rising, growing, fading puffs (a pure function of time)
    const N = o.n ?? 10, ms = [], col = o.color || '#e8e8ec';
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: .5, depthWrite: false })); m.name = name; m.userData.role = 'fx'; m.userData.noExport = true; scene.add(m); ms.push(m); }
    const per = o.period ?? 3.2, rise = o.rise ?? 5, r0 = o.r ?? .4, drift = o.drift ?? [.6, 0];
    anims.push(lt => ms.forEach((m, i) => { const u = ((lt / per) + i / N) % 1; m.position.copy(B2T([at[0] + drift[0] * u * rise + Math.sin(i * 3.7) * .2, at[1] + drift[1] * u * rise, at[2] + u * rise])); m.scale.setScalar(r0 * (1 + u * (o.grow ?? 3))); m.material.opacity = (o.op ?? .55) * Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 - u * .4); }));
  };
  const gulls = (cx, cy, cz, n = 5) => { const bs = []; for (let i = 0; i < n; i++) { const g = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.55, .1), mat.paint('#f0f0f0')); w.position.x = s * .27; w.userData.s = s; w.material.side = THREE.DoubleSide; g.add(w); } g.name = 'ambient_gull'; g.userData.noExport = true; scene.add(g); bs.push(g); }
    anims.push(lt => bs.forEach((g, i) => { const a = lt * (.25 + i * .03) + i * 1.7, r = 8 + i * 3; g.position.copy(B2T([cx + Math.cos(a) * r, cy + Math.sin(a) * r * .6, cz + i * 1.2 + Math.sin(lt + i) * .6])); g.rotation.y = -a; g.children.forEach(w => { w.rotation.z = w.userData.s * .5 * Math.sin(lt * 7 + i); }); })); };
  const crane = (x, y, ry = 0) => {                 // a quayside steam crane: wheeled base on rails, cab with chimney, lattice jib, hook on a wire
    const i0 = scene.children.length, rust = '#5a3a2a';
    pbox('cr_iron', 4, 4, 1.2, [0, 0, 0]); for (const [wx, wy] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) put('cr_iron', new THREE.CylinderGeometry(.45, .45, .3, 14), [wx, wy, .45], { rz: Math.PI / 2 });
    BOX('crane_cab', 'wood', mat.paint('#4a3e34'), 3.4, 3.2, 3.0, [0, .4, 1.2]); put('cr_iron', new THREE.CylinderGeometry(.25, .3, 2.6, 10), [0, 1.6, 5.5]);
    const p0 = [0, -1.2, 2.2], p1 = [0, -12, 16]; for (const s of [-.6, .6]) for (const t of [0, .5]) strut('cr_iron', [p0[0] + s, p0[1], p0[2] + t], [p1[0] + s * .3, p1[1], p1[2] + t * .5], .08);
    for (let k = 1; k < 10; k++) { const u = k / 10, a = [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u, p0[2] + (p1[2] - p0[2]) * u]; strut('cr_iron', [a[0] - .55, a[1], a[2]], [a[0] + .55, a[1], a[2] + .4], .05); strut('cr_iron', [a[0] - .55, a[1], a[2] + .4], [a[0] + .55, a[1] - .9, a[2] + .6], .04); }
    strut('cr_iron', [0, 1.4, 4.2], [0, -12, 16.6], .03); strut('cr_iron', [0, -12, 16], [0, -12, 6], .025); put('cr_iron', new THREE.TorusGeometry(.3, .07, 6, 12, Math.PI * 1.5), [0, -12, 5.8], { ry: 0 });
    flush('cr_iron', mat.iron(rust), 'crane_iron', 'metal');
    const g = group(i0, 'steam_crane'); g.position.copy(B2T([x, y, 0])); g.rotation.y = ry; anims.push(lt => { g.rotation.y = ry + .02 * Math.sin(lt * .3 + x); }); return g;
  };
  const warehouse = (x, y, len, o = {}) => {        // brick warehouse with a slate roof and loading doors, gable to the water
    const w = o.w ?? 12, h = o.h ?? 9;
    BOX('warehouse_body', 'stone', mat.brick(o.col || '#7a4a38'), w, len, h, [x, y + len / 2, 0]);
    const roof = new THREE.Shape(); roof.moveTo(-w / 2 - .4, 0); roof.lineTo(0, 4.2); roof.lineTo(w / 2 + .4, 0); roof.closePath(); const g = new THREE.ExtrudeGeometry(roof, { depth: len + .6, bevelEnabled: false });
    M(g, mat.paint('#3c4048'), 'warehouse_roof_slate', 'metal', [x, y + len + .3, h]);
    for (let k = 0; k < Math.floor(len / 5); k++) for (let f = 0; f < 2; f++) { const yy = y + 2.5 + k * 5; put(f === 0 && k % 2 ? 'wh_door' : 'wh_win', new THREE.PlaneGeometry(f === 0 && k % 2 ? 2.4 : 1.2, f === 0 && k % 2 ? 3.2 : 1.6), [x + w / 2 + .02, yy, f === 0 && k % 2 ? 1.6 : 2.4 + f * 3.5], { ry: Math.PI / 2 }); }
  };
  const ladderRail = (key, x, y0, y1, z, h = 1.0, step = 1.2) => { for (let yy = y0; yy <= y1; yy += step) pcyl(key, .03, h, [x, yy, z], { seg: 5 }); put(key, new THREE.CylinderGeometry(.03, .03, y1 - y0, 5), [x, (y0 + y1) / 2, z + h], { rx: Math.PI / 2 }); put(key, new THREE.CylinderGeometry(.025, .025, y1 - y0, 5), [x, (y0 + y1) / 2, z + h * .5], { rx: Math.PI / 2 }); };
  const handWheel = (key, x, y, z, r, o = {}) => { put(key, new THREE.TorusGeometry(r, r * .1, 8, 22), [x, y, z], o.axisY ? { rx: 0 } : { ry: Math.PI / 2 }); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI; put(key, new THREE.BoxGeometry(.03, r * 2, .03), [x, y, z], o.axisY ? { rz: a } : { ry: Math.PI / 2, rz: a, order: 'YXZ' }); } };
  const gauge = (x, y, z, ry = 0, o = {}) => {      // a brass-bezel pressure gauge with a trembling needle
    CYL('gauge_bezel_brass', 'metal', mat.brass(), o.r ?? .16, .06, [x, y, z], { rx: Math.PI / 2, ry });
    const face = M(new THREE.CircleGeometry((o.r ?? .16) * .86, 24), mat.tex('gaugeface', 128, 128, (g, w, h) => { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 2; for (let k = 0; k <= 10; k++) { const a = Math.PI * (.75 + k * .15); g.beginPath(); g.moveTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); g.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.stroke(); } g.fillStyle = '#a81e1e'; g.fillRect(96, 90, 14, 4); }, { rough: .5 }), 'gauge_face', 'set', [x + Math.sin(ry) * -.035, y - Math.cos(ry) * .035, z], { ry: ry + Math.PI, cast: false });
    const nd = M(new THREE.BoxGeometry(.012, (o.r ?? .16) * .75, .006), mat.paint('#111'), 'gauge_needle', 'set', [x + Math.sin(ry) * -.045, y - Math.cos(ry) * .045, z], { ry: ry + Math.PI, cast: false }); nd.geometry.translate(0, (o.r ?? .16) * .35, 0);
    const b = o.base ?? .4; anims.push(lt => { nd.rotation.z = -1 + b * 2 + .04 * Math.sin(lt * 7 + x * 5) + .02 * Math.sin(lt * 17 + y); });
  };

  // ======================================================================================== LOCATIONS
  const clockFace = () => mat.tex('clockface', 256, 256, (g, w, h) => { g.fillStyle = '#f4eedc'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'III', 'VI', 'IX'].forEach((s, i) => { const a = i * Math.PI / 2 - Math.PI / 2; g.fillText(s, 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); }); g.lineWidth = 7; g.strokeStyle = '#1a1a1a'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.moveTo(128, 128); g.lineTo(176, 150); g.stroke(); });
  const L = {};

  // L1 LONDON STREET, Feb 1910, dusk after rain: the street runs away from the camera to the clock tower
  L.street = () => {
    BOX('road', 'ground', mat.cobble('#5a5652'), 9, 190, .12, [0, 80, -.12], { cast: false });
    for (const s of [-1, 1]) { BOX('pavement', 'stone', mat.stone('#8a847a', 1.4), 2.2, 190, .16, [s * 5.6, 80, -.12], { cast: false }); BOX('kerb', 'stone', mat.stone('#9a948a', .8), .3, 190, .18, [s * 4.5, 80, -.12], { cast: false }); }
    for (let k = 0; k < 9; k++) { const px = (hash(k) - .5) * 6.5, py = -2 + k * 6 + hash(k + 3) * 4; M(new THREE.PlaneGeometry(2, 2), puddleMat(), 'puddle_wet', 'water', [px, py, .005], { rx: -Math.PI / 2, scale: [.8 + hash(k + 5) * 1.6, .5 + hash(k + 7), 1], cast: false }); }
    // two terraces of stone fronts, with a cross street on the right at y 46
    let yy = -14; for (let k = 0; k < 9; k++) { const len = 12 + hash(k) * 6, fl = 4 + (k % 2); facade(-1, yy, len, fl, { shop: k % 2 === 0, dormers: k % 3 === 1, col: ['#b9ab92', '#a89880', '#c2b49a'][k % 3], brick: k % 4 === 3 ? '#8a5a44' : null, railings: k % 2 === 1 }); yy += len; }
    yy = -14; for (let k = 0; k < 9; k++) { const len = 11 + hash(k + 20) * 6, fl = 4 + ((k + 1) % 2); if (yy > 40 && yy < 52) { yy = 52; } facade(1, yy, len, fl, { shop: k % 2 === 1, dormers: k % 3 === 0, col: ['#c2b49a', '#b0a088', '#bdb096'][k % 3], brick: k % 4 === 2 ? '#7e5040' : null, railings: k % 2 === 0 }); yy += len; }
    flushFacades();
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) gasLamp(s * 4.75, -3 + k * 12 + (s > 0 ? 6 : 0), { light: k < 2 || (k === 2 && s < 0), i: k === 0 ? 2.8 : 2.0 });
    flushLamps();
    // a news kiosk on the left pavement (FG), posters of the day (no real headlines invented)
    BOX('kiosk_body', 'wood', mat.wood('#3a4a3a'), 1.6, 1.2, 2.2, [-5.6, 3.6, 0]); BOX('kiosk_roof', 'wood', mat.paint('#22302a'), 1.9, 1.5, .12, [-5.6, 3.6, 2.2]);
    for (let k = 0; k < 3; k++) sign(['LATEST|EDITION', 'EVENING|NEWS', 'SPECIAL'][k], 1.0, .42, [-4.79, 3.6, 1.95 - k * .5], { bg: '#efe8d4', fg: '#1a1a1a', ry: Math.PI / 2, size: .2, name: 'kiosk_poster_board' });
    BOX('kiosk_papers', 'set', mat.cloth('#e8e2d0'), .5, 1.0, .12, [-4.9, 3.6, 1.0]);
    // traffic of February 1910: a hansom (left lane, coming), a horse omnibus (right lane, going), an open motor car
    const cab = hansom(-2.3, 16, Math.PI * 0); const cabY0 = 16; anims.push(lt => { cab.position.z = -(cabY0 - Math.min(lt * 1.6, 7)); });
    const bus = omnibus(2.4, 26, Math.PI); anims.push(lt => { bus.position.z = -(26 + lt * 1.2); });
    motorCar(3.0, 9.5, Math.PI * .02);
    // street furniture of 1910: a cylindrical pillar box, a cabmen's shelter (green, the cab rank in front), a granite horse trough, cast-iron bollards
    CYL('pillar_box_red', 'metal', mat.spaint('#a4161a', .45), .3, 1.45, [5.0, 14.5, 0], { seg: 20 }); M(new THREE.SphereGeometry(.31, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.spaint('#a4161a', .45), 'pillar_box_cap', 'metal', [5.0, 14.5, 1.45]);
    BOX('pillar_box_slot', 'metal', mat.paint('#1a1a1a'), .04, .22, .04, [4.7, 14.5, 1.2]); CYL('pillar_box_base', 'metal', mat.paint('#1a1a1a'), .33, .12, [5.0, 14.5, 0], { seg: 20 });
    { const cx = 0, cy = 58; BOX('cab_shelter_body', 'wood', mat.wood('#24402c', 1.2), 2.2, 4.2, 2.3, [cx, cy, 0]); M(new THREE.ConeGeometry(2.0, .9, 4), mat.spaint('#1e3426', .7), 'cab_shelter_roof', 'wood', [cx, cy, 2.75], { ry: Math.PI / 4, scale: [1, 1, 1.5] });
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) M(new THREE.PlaneGeometry(.6, .5), mat.glow('#f0b860'), 'cab_shelter_window_lamp', 'lamp', [cx + sx * 1.11, cy - 1.2 + k * 1.2, 1.6], { ry: sx * Math.PI / 2, cast: false });
      CYL('cab_shelter_stovepipe', 'metal', mat.iron('#1a1a1c'), .08, .9, [cx + .5, cy + 1.2, 3.0]); steamPuffs('cab_shelter_smoke', [cx + .5, cy + 1.2, 3.9], { n: 5, period: 5, rise: 3, r: .2, color: '#9a9aa0', drift: [.3, .2], op: .25 }); }
    BOX('horse_trough_granite', 'stone', mat.stone('#7a7670', .8), .9, 2.6, .75, [-4.9, 22, 0]); M(new THREE.PlaneGeometry(2.3, .65), mat.wet('#2a3036'), 'horse_trough_water', 'water', [-4.9, 22, .7], { rx: -Math.PI / 2, ry: Math.PI / 2, cast: false });
    for (const [bx, by] of [[-4.6, 8], [-4.6, 12], [4.6, 20], [4.6, 24]]) { CYL('street_bollard_iron', 'metal', mat.iron('#1c1e22'), .14, .85, [bx, by, 0], { r2: .1, seg: 12 }); }
    for (let k = 0; k < 14; k++) { const px = (k % 2 ? 1 : -1) * (3.6 + hash(k + 40) * .7), py = -4 + k * 5 + hash(k + 41) * 3; M(new THREE.PlaneGeometry(2, 2), puddleMat(), 'puddle_wet', 'water', [px, py, .006], { rx: -Math.PI / 2, scale: [.4 + hash(k + 42) * .5, 1.2 + hash(k + 43) * 1.5, 1], cast: false }); }
    clockTower(16, 300, 1);
    for (let k = 0; k < 4; k++) { const t = scene.children.length; BOX('far_block', 'stone', mat.stone('#7a7466', 4), 30, 24, 16 + k * 4, [(k % 2 ? 1 : -1) * 26, 190 + k * 30, 0]); }
    anchor('street', [0, 1.5, 0]); anchor('door', [-6.6, 10, 0]); anchor('kiosk', [-5.6, 3.6, 1.2]); anchor('tower', [16, 300, 68]);
    light('#ffd9a0', 1.0, 30, [0, 6, 9]);
  };

  // L2 THEATRICAL COSTUMIER, dressing room: mahogany panelling, robe rails, gilt cheval mirror, fitting table, trunks, jewellery, lamps
  L.costumier = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -5, y1 = D - 1.4, H = 3.6, mah = mat.wood('#4a2a1a', 1.4);
    const paper = mat.tex('damask', 256, 256, (g, w, h) => { g.fillStyle = '#5a2228'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,150,80,.22)'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 64 + (j % 2) * 32 + 32, cy = j * 64 + 32; g.beginPath(); g.ellipse(cx, cy, 12, 22, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, cy, 22, 8, 0, 0, 7); g.fill(); } }, { repeat: [3, 2], rough: .9 });
    room(x0, x1, y0, y1, H, { floor: mat.wood('#5a3a22'), wall: paper, ceil: mat.cloth('#3a2418') });
    for (let k = 0; k < 5; k++) pbox('trim', W, .22, .2, [0, y0 + 1 + k * (y1 - y0 - 2) / 4, H - .2]);
    for (const [a, b, yy, xx, ry] of [[x0, x1, y1 - .06, null, 0], [y0, y1, null, x0 + .06, 1], [y0, y1, null, x1 - .06, 1], [x0, x1, y0 + .06, null, 0]]) {   // wainscot + dado rail + cornice on all four walls
      const len = b - a, c = (a + b) / 2; if (ry) { pbox('wains', .1, len, 1.2, [xx, c, 0]); pbox('trim', .16, len, .08, [xx, c, 1.2]); pbox('trim', .25, len, .22, [xx, c, H - .22]); for (let k = 0; k < len / 1.1; k++) pbox('panel', .04, .8, .8, [xx + (xx < 0 ? .06 : -.06), a + .6 + k * 1.1, .2]); }
      else { pbox('wains', len, .1, 1.2, [c, yy, 0]); pbox('trim', len, .16, .08, [c, yy, 1.2]); pbox('trim', len, .25, .22, [c, yy, H - .22]); for (let k = 0; k < len / 1.1; k++) pbox('panel', .8, .04, .8, [a + .6 + k * 1.1, yy + (yy > 0 ? -.06 : .06), .2]); } }
    flush('wains', mah, 'wainscot_mahogany', 'wood'); flush('trim', mat.wood('#3a2012'), 'dado_cornice', 'wood'); flush('panel', mat.wood('#5a3420', 1.2), 'wainscot_panel', 'wood');
    // door at the back right, window with drapes on the right wall (cool light), prints and a clock
    BOX('door_dark', 'wood', mat.wood('#3a2012'), 1.1, .08, 2.3, [W / 2 - 1.6, y1 - .1, 0]); BOX('door_handle_brass', 'metal', mat.brass(), .06, .08, .06, [W / 2 - 1.2, y1 - .16, 1.05]);
    M(new THREE.PlaneGeometry(1.4, 2.0), mat.glow('#cfe0ee'), 'window_light_lamp', 'lamp', [x1 - .03, 2.2, 1.95], { ry: -Math.PI / 2, cast: false });
    for (const s of [-1, 1]) { const c = M(new THREE.PlaneGeometry(.7, 2.8, 6, 1), mat.cloth('#3a1a2a'), 'curtain_cloth', 'cloth', [x1 - .12, 2.2 + s * 1.0, 1.75], { ry: -Math.PI / 2 }); c.material.side = THREE.DoubleSide; }
    spot('#d8e6f2', 9, [x1 + 1.5, 2.2, 3.0], [0, 2.2, 0], { angle: .55, shadow: true, dist: 14 });
    for (let k = 0; k < 3; k++) { BOX('print_frame_gilt', 'metal', mat.gold(), .7, .06, .9, [-2.6 + k * 1.3, y1 - .08, 1.65]); M(new THREE.PlaneGeometry(.56, .76), mat.tex('print' + k, 128, 160, (g, w, h) => { g.fillStyle = ['#e8dcc0', '#d8c8a8', '#efe2c8'][k]; g.fillRect(0, 0, w, h); g.fillStyle = ['#7a2a2a', '#2a3a6a', '#2a5a3a'][k]; g.fillRect(14, 20, w - 28, h - 60); g.fillStyle = '#222'; g.font = 'bold 16px serif'; g.textAlign = 'center'; g.fillText(['OTHELLO', 'ALADDIN', 'KISMET'][k], w / 2, h - 18); }), 'print_poster', 'set', [-2.6 + k * 1.3, y1 - .12, 2.1], { ry: Math.PI, cast: false }); }
    CYL('clock_case', 'wood', mat.wood('#3a2012'), .26, .1, [1.4, y1 - .1, 2.5], { rx: Math.PI / 2 }); M(new THREE.CircleGeometry(.21, 24), mat.paint('#f2ead6'), 'clock_face', 'set', [1.4, y1 - .17, 2.56], { ry: Math.PI, cast: false });
    // robe rails along the left wall: long robes in jewel colours with gold borders (the costumes, never faces)
    const robeCols = ['#5a2a4a', '#2a5a3a', '#8a2a2a', '#e8dcc0', '#2a3a6a', '#6a3a1a', '#4a1a3a', '#1e4a4a'];
    for (const ry of [.4, 3.2]) { pbox('rail_brass', .05, 2.6, .05, [x0 + .7, ry + 1.3, 2.0]); for (const e of [0, 2.6]) pcyl('rail_brass', .03, 2.0, [x0 + .7, ry + e, 0], { seg: 6 });
      for (let k = 0; k < 7; k++) { const c = robeCols[(k + (ry > 1 ? 3 : 0)) % 8], prof = [[0, 0], [.32, .02], [.3, .5], [.22, 1.2], [.16, 1.45], [.05, 1.55]].map(([r, h]) => new THREE.Vector2(r, h)); const rb = M(new THREE.LatheGeometry(prof, 14), mat.cloth(c), 'robe_cloth', 'cloth', [x0 + .7, ry + .2 + k * .36, .38], { scale: [.35, 1, 1] }); rb.material.side = THREE.DoubleSide; pcyl('gold_trim', .315, .07, [x0 + .7, ry + .2 + k * .36, .44], { seg: 14, scale: [.36, 1, 1.02] }); } }
    flush('rail_brass', mat.brass(), 'robe_rail_brass', 'metal'); flush('gold_trim', mat.gold(), 'robe_trim_gold', 'metal');
    // gilt cheval mirror, back left
    const mx = -2.6, my = y1 - .9; BOX('mirror_frame_gilt', 'metal', mat.gold(), .9, .1, 1.9, [mx, my, .25]); M(new THREE.PlaneGeometry(.76, 1.74), mat.steel('#b8c4cc', .06), 'mirror_glass', 'glass', [mx, my - .06, 1.2], { ry: Math.PI + .25, cast: false });
    for (const s of [-1, 1]) BOX('mirror_stand', 'wood', mat.wood('#3a2012'), .06, .5, .3, [mx + s * .48, my, 0]);
    // fitting table (MG, story feature): turbans on stands, beards on a tray, spirit gum, a jewel tray with pearls
    const tx = 2.6, ty = 2.5; BOX('fitting_table', 'wood', mat.wood('#5a3420', 1.2), 2.0, 1.0, .08, [tx, ty, .82]); for (const [lx, ly] of [[-.9, -.4], [.9, -.4], [-.9, .4], [.9, .4]]) BOX('table_leg', 'wood', mat.wood('#3a2012'), .07, .07, .82, [tx + lx, ty + ly, 0]);
    for (let k = 0; k < 3; k++) { const sx = tx - .7 + k * .7; CYL('turban_stand', 'wood', mat.wood('#3a2012'), .05, .3, [sx, ty + .25, .9]); const tb = M(new THREE.TorusGeometry(.13, .07, 8, 18), mat.cloth(['#f2ede2', '#e8c86a', '#f2ede2'][k]), 'turban_cloth', 'cloth', [sx, ty + .25, 1.27], { rx: Math.PI / 2 }); M(new THREE.SphereGeometry(.13, 12, 8, 0, 7, 0, 1.6), mat.cloth(['#f2ede2', '#e8c86a', '#f2ede2'][k]), 'turban_cloth', 'cloth', [sx, ty + .25, 1.27]); M(new THREE.SphereGeometry(.03, 8, 6), mat.glow('#c8262c'), 'turban_jewel_lamp', 'lamp', [sx, ty + .14, 1.32], { cast: false }); }
    BOX('beard_tray', 'metal', mat.brass(), .6, .35, .03, [tx - .4, ty - .25, .9]); for (let k = 0; k < 4; k++) M(new THREE.SphereGeometry(.07, 8, 6), mat.cloth('#2a1a12'), 'false_beard', 'cloth', [tx - .6 + k * .13, ty - .25, .95], { scale: [1, .5, 1.4] });
    CYL('spirit_gum_bottle', 'glass', mat.glass('#8a6a2a', .8), .04, .14, [tx + .3, ty - .3, .9]); BOX('jewel_tray', 'wood', mat.cloth('#3a1a2a'), .5, .32, .04, [tx + .7, ty - .2, .9]);
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; put('pearl', new THREE.SphereGeometry(.014, 6, 4), [tx + .7 + Math.cos(a) * .17, ty - .2 + Math.sin(a) * .1, .955]); } flush('pearl', mat.paint('#f4efe4'), 'pearl_string', 'set');
    // table lamps (warm key), dress form, hat stand with a top hat and bowler, a trunk stack with an open trunk (FG right)
    for (const [lx, ly, lz] of [[tx + .85, ty + .3, .9], [-3.6, .6, .95]]) { CYL('lamp_base_brass', 'metal', mat.brass(), .08, .45, [lx, ly, lz]); M(new THREE.CylinderGeometry(.14, .26, .26, 16, 1, true), mat.glow('#f6d49a'), 'lamp_shade_lamp', 'lamp', [lx, ly, lz + .58], { cast: false }); light('#ffc47a', 2.4, 7, [lx, ly, lz + .5], { shadow: lx > 0 }); }
    BOX('side_table', 'wood', mat.wood('#3a2012'), .6, .6, .95, [-3.6, .6, 0]);
    M(new THREE.LatheGeometry([[0, 0], [.2, .05], [.17, .3], [.21, .55], [.12, .7], [.05, .75]].map(([r, h]) => new THREE.Vector2(r, h)), 14), mat.cloth('#d8c8a8'), 'dress_form', 'cloth', [-1.2, y1 - 1.3, .85]); CYL('dress_form_pole', 'wood', mat.wood('#2a1a10'), .03, .85, [-1.2, y1 - 1.3, 0]);
    CYL('hat_stand', 'wood', mat.wood('#2a1a10'), .03, 1.8, [x0 + .6, -.6, 0]); CYL('top_hat', 'cloth', mat.paint('#121214'), .14, .2, [x0 + .6, -.6, 1.8]); CYL('top_hat_brim', 'cloth', mat.paint('#121214'), .22, .015, [x0 + .6, -.6, 1.8]);
    for (const [bx, by, bz, bw] of [[3.6, .2, 0, 1.0], [3.6, .2, .55, .9], [3.0, -.6, 0, .9]]) { BOX('trunk_leather', 'wood', mat.wood('#6a3a1e', .8), bw, .6, .55, [bx, by, bz]); for (const sx of [-1, 1]) BOX('trunk_corner_brass', 'metal', mat.brass(), .08, .62, .08, [bx + sx * (bw / 2 - .04), by, bz + .47]); }
    const silk = M(new THREE.PlaneGeometry(.5, 1.0, 4, 8), mat.cloth('#5a2a7a'), 'silk_cloth', 'cloth', [3.0, -.95, .35], { rx: -.2 }); silk.material.side = THREE.DoubleSide;
    const rug = mat.tex('rug', 256, 160, (g, w, h) => { g.fillStyle = '#6a1e1e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a25a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.strokeStyle = '#1e2a4a'; g.lineWidth = 5; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = '#1e2a4a'; g.beginPath(); g.ellipse(w / 2, h / 2, 50, 30, 0, 0, 7); g.fill(); g.fillStyle = '#c9a25a'; g.beginPath(); g.ellipse(w / 2, h / 2, 26, 14, 0, 0, 7); g.fill(); }, { rough: 1 });
    M(new THREE.PlaneGeometry(3.6, 2.4), rug, 'rug', 'cloth', [.6, 1.6, .01], { rx: -Math.PI / 2, cast: false });
    BOX('bolt_shelf', 'wood', mat.wood('#3a2012'), 2.2, .45, 2.2, [.3, y1 - .3, 0]); for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) put('bolt' + (k + j) % 4, new THREE.CylinderGeometry(.09, .09, .4, 10), [-.6 + k * .34, y1 - .3, .35 + j * .5], { rx: Math.PI / 2 });
    ['#6a1e2e', '#1e3a5a', '#c9a25a', '#2e5a3a'].forEach((c, i) => flush('bolt' + i, mat.cloth(c), 'fabric_bolt', 'cloth'));
    for (const [hx, hy, hz, r] of [[3.9, 3.6, 0, .3], [3.9, 3.6, .42, .26], [3.3, 4.4, 0, .28]]) { CYL('hat_box', 'cloth', mat.cloth(['#d8c8a8', '#7a2a3a', '#2a3a5a'][Math.round(hz * 2) % 3]), r, .42, [hx, hy, hz]); CYL('hat_box_lid', 'cloth', mat.cloth('#3a2418'), r + .02, .06, [hx, hy, hz + .38]); }
    CYL('standard_lamp_brass', 'metal', mat.brass(), .03, 1.6, [-3.9, 3.8, 0]); M(new THREE.CylinderGeometry(.2, .32, .32, 16, 1, true), mat.glow('#f6d49a'), 'standard_lamp_shade_lamp', 'lamp', [-3.9, 3.8, 1.75], { cast: false });
    BOX('jewel_casket', 'wood', mat.wood('#3a1a10'), .4, .28, .2, [tx - .9, ty + .3, .9]); BOX('jewel_casket_lid_gold', 'metal', mat.gold(), .42, .3, .04, [tx - .9, ty + .3, 1.1]);
    for (let k = 0; k < 24; k++) put('pearl2', new THREE.SphereGeometry(.016, 6, 4), [tx - .9 + Math.cos(k * .5) * .2, ty + .05 + k * .012, .93 + Math.abs(Math.sin(k * .4)) * .02]); flush('pearl2', mat.paint('#f4efe4'), 'pearl_string', 'set');
    for (const [bx, by, bz, bw] of [[-3.0, 4.6, 0, 1.0], [-3.0, 4.6, .55, .8]]) { BOX('trunk_leather', 'wood', mat.wood('#5a2e16', .8), bw, .6, .55, [bx, by, bz]); BOX('trunk_strap_brass', 'metal', mat.brass(), bw + .02, .05, .57, [bx, by - .15, bz]); }
    anchor('table', [tx, ty, .9]); anchor('mirror', [mx, my, 1.2]); anchor('robes', [x0 + .7, 2.0, 1.2]); anchor('door', [W / 2 - 1.6, y1 - .3, 0]); anchor('window', [x1 - .4, 2.2, 1.6]);
  };

  // L3 TELEGRAPH OFFICE (GPO instrument room): counter with a brass Morse key and tape inker (FG), operators' desks, green-shaded lamps
  L.telegraph = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -5, y1 = D - 1.4, H = 4.4;
    room(x0, x1, y0, y1, H, { floor: mat.wood('#4a3424'), wall: mat.plaster('#b8a888'), back: mat.plaster('#a89878'), ceil: mat.cloth('#5a4a3a') });
    for (let k = 0; k < 6; k++) pbox('beam', W, .25, .3, [0, y0 + .8 + k * 2.4, H - .3]); flush('beam', mat.iron('#2e3034'), 'roof_girder', 'metal');
    pbox('wains', W, .1, 1.3, [0, y1 - .06, 0]); pbox('wains', .1, y1 - y0, 1.3, [x0 + .06, (y0 + y1) / 2, 0]); pbox('wains', .1, y1 - y0, 1.3, [x1 - .06, (y0 + y1) / 2, 0]); flush('wains', mat.wood('#5a3a22', 1.2), 'wainscot_oak', 'wood');
    for (const cx of [-2.6, 2.6]) for (const cy of [3.4, 6.6]) { CYL('iron_column', 'metal', mat.iron('#2e3034'), .14, H, [cx, cy, 0], { seg: 12 }); CYL('column_capital', 'metal', mat.iron('#2e3034'), .3, .2, [cx, cy, H - .2], { r2: .14 }); }
    for (let k = 0; k < 3; k++) { const wy = .4 + k * 2.6; M(new THREE.PlaneGeometry(1.5, 2.6), mat.glow('#d6e4ee'), 'window_light_lamp', 'lamp', [x1 - .03, wy, 2.4], { ry: -Math.PI / 2, cast: false });
      for (let i = 1; i < 4; i++) pbox('mullion', .04, .04, 2.6, [x1 - .06, wy - .75 + i * .375, 1.1]); for (let j = 1; j < 5; j++) pbox('mullion', .04, 1.5, .04, [x1 - .06, wy, 1.1 + j * .52]); }
    flush('mullion', mat.paint('#e8e0cc'), 'window_bar', 'wood');
    spot('#dce8f2', 7, [x1 + 2, 3.0, 4.2], [-1, 3.0, 0], { angle: .7, shadow: true, dist: 16 });
    // FG counter across the room with the Morse key, sounder, tape inker, telegram forms, inkwell
    const cy = 2.2; BOX('counter_top', 'wood', mat.wood('#6a4428', 1.2), 7.0, .8, .07, [-.5, cy, 1.0]); BOX('counter_body', 'wood', mat.wood('#4a2e1a', 1.2), 6.9, .7, 1.0, [-.5, cy, 0]);
    for (let k = 0; k < 6; k++) BOX('counter_panel', 'wood', mat.wood('#5a3a22', 1), .9, .04, .6, [-3.4 + k * 1.15, cy - .37, .2]);
    const kx = .8; BOX('morse_key_base', 'wood', mat.wood('#2a1a10'), .5, .3, .05, [kx, cy, 1.07]); BOX('morse_key_frame_brass', 'metal', mat.brass(), .42, .2, .05, [kx, cy, 1.12]); for (const s of [-1, 1]) CYL('morse_key_post_brass', 'metal', mat.brass(), .025, .1, [kx + s * .15, cy, 1.17]); const lever = BOX('morse_key_lever_brass', 'metal', mat.brass(), .46, .05, .04, [kx, cy, 1.22]); CYL('morse_key_knob', 'wood', mat.paint('#151515'), .03, .03, [kx - .14, cy, 1.17]);
    const lz = lever.position.y; anims.push(lt => { const tap = (Math.sin(lt * 11) > .3 ? 1 : 0) * (Math.sin(lt * 1.7) > -.2 ? 1 : 0); lever.rotation.z = -.05 * tap; });
    BOX('sounder_base', 'wood', mat.wood('#2a1a10'), .3, .18, .04, [kx + .55, cy, 1.07]); for (const s of [-1, 1]) CYL('sounder_coil_brass', 'metal', mat.brass(), .04, .12, [kx + .55 + s * .06, cy, 1.11]);
    BOX('tape_inker', 'metal', mat.iron('#202226'), .3, .22, .22, [kx + 1.25, cy, 1.07]); CYL('tape_reel', 'set', mat.paint('#efe8d8'), .1, .04, [kx + 1.25, cy + .08, 1.3], { rx: Math.PI / 2 });
    const tape = M(new THREE.PlaneGeometry(.03, 1), mat.paint('#f2ecdc'), 'paper_tape', 'cloth', [kx + 1.25, cy - .35, 1.075], { rx: -Math.PI / 2, cast: false }); tape.geometry.translate(0, -.5, 0);
    anims.push(lt => { tape.scale.y = .2 + ((lt * .12) % .8); });
    for (let k = 0; k < 5; k++) M(new THREE.PlaneGeometry(.21, .3), mat.tex('form', 128, 180, (g, w, h) => { g.fillStyle = '#f0e6c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a2a1a'; g.font = 'bold 13px serif'; g.textAlign = 'center'; g.fillText('POST OFFICE TELEGRAPHS', w / 2, 18); g.strokeStyle = '#8a6a5a'; for (let y = 40; y < h; y += 14) { g.beginPath(); g.moveTo(8, y); g.lineTo(w - 8, y); g.stroke(); } }), 'telegram_form', 'set', [-1.6 + k * .26 + hash(k) * .1, cy - .05 + hash(k + 3) * .2, 1.075 + k * .002], { rx: -Math.PI / 2, rz: (hash(k) - .5) * .4, cast: false });
    CYL('inkwell_glass', 'glass', mat.glass('#202a3a', .85), .05, .06, [-.6, cy + .2, 1.07]); CYL('pen', 'set', mat.paint('#1a1a1a'), .006, .17, [-.5, cy + .2, 1.11], { rz: 1.2 });
    // operators' desks in two rows, each with a sounder and a lamp
    for (const ry of [4.6, 6.8]) for (let k = 0; k < 4; k++) { const dx = -3.6 + k * 2.1; pbox('desk', 1.5, .8, .06, [dx, ry, .76]); pbox('desk', 1.4, .05, .7, [dx, ry + .38, .06]); for (const s of [-1, 1]) pbox('desk', .06, .75, .76, [dx + s * .7, ry, 0]);
      pbox('desk_brass', .14, .1, .1, [dx + .3, ry - .1, .82]); pbox('chair', .45, .45, .05, [dx, ry - .75, .45]); pbox('chair', .45, .05, .5, [dx, ry - .52, .48]); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) pbox('chair', .04, .04, .45, [dx + a, ry - .75 + b, 0]);
      put('desk_paper', new THREE.PlaneGeometry(.3, .22), [dx - .3, ry, .795], { rx: -Math.PI / 2, rz: hash(k + ry) }); }
    flush('desk', mat.wood('#5a3a22', 1.2), 'operator_desk', 'wood'); flush('desk_brass', mat.brass(), 'desk_sounder_brass', 'metal'); flush('chair', mat.wood('#3a2414'), 'operator_chair', 'wood'); flush('desk_paper', mat.paint('#efe6cc'), 'desk_paper', 'set', { cast: false });
    // green enamel pendant lamps in rows (warm pools of light)
    for (const ly of [2.4, 4.6, 6.8]) for (let k = 0; k < 3; k++) { const lx = -3 + k * 3; pcyl('pend_wire', .008, H - 2.6, [lx, ly, 2.6], { seg: 4 }); put('pend_shade', new THREE.ConeGeometry(.3, .22, 18, 1, true), [lx, ly, 2.5]); put('pend_bulb', new THREE.SphereGeometry(.07, 10, 8), [lx, ly, 2.38]); }
    flush('pend_wire', mat.paint('#111'), 'lamp_wire', 'metal', { cast: false }); const sh = flush('pend_shade', mat.paint('#2f5a3a'), 'lamp_shade_green', 'metal'); sh.material.side = THREE.DoubleSide; flush('pend_bulb', mat.glow('#ffe2a0'), 'lamp_bulb_lamp', 'lamp', { cast: false });
    for (const [lx, ly] of [[0, 2.4], [-3, 4.6], [3, 6.8]]) light('#ffcf86', 2.2, 7, [lx, ly, 2.3], { shadow: lx === 0 });
    // regulator clock on the back wall, pigeon-hole rack on the left wall, a cable run along the wall (wires to the instruments)
    BOX('regulator_case', 'wood', mat.wood('#3a2012'), .9, .25, 2.4, [1.6, y1 - .2, .6]); M(new THREE.CircleGeometry(.36, 32), clockFace(), 'clock_face', 'set', [1.6, y1 - .34, 2.55], { ry: Math.PI, cast: false });
    const pend = BOX('clock_pendulum_brass', 'metal', mat.brass(), .06, .03, .9, [1.6, y1 - .34, .9]); anims.push(lt => { pend.rotation.z = .12 * Math.sin(lt * Math.PI); });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) pbox('pigeon', .4, .02, .3, [x0 + .25, y1 - 3.2 + i * .42, .9 + j * .34], { ry: Math.PI / 2 }); BOX('pigeon_rack', 'wood', mat.wood('#4a2e1a'), .4, 2.6, 1.9, [x0 + .25, y1 - 2.15, .8]); flush('pigeon', mat.paint('#e8dcc0'), 'pigeon_hole_papers', 'set');
    tube('telegraph_wire', 'metal', mat.paint('#2a2a2a'), [[x0 + .1, y0 + 1, 3.6], [x0 + .1, y1 - .2, 3.6], [x1 - .1, y1 - .2, 3.6]], .02, { cast: false });
    for (let k = 0; k < 3; k++) { BOX('notice_board', 'wood', mat.wood('#4a2e1a'), 1.2, .05, .9, [x0 + .1 + 0, y0 + 2 + k * 2.2, 1.6], { ry: Math.PI / 2 }); M(new THREE.PlaneGeometry(1.0, .75), mat.tex('notice' + k, 160, 120, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.font = 'bold 12px serif'; g.textAlign = 'center'; g.fillText(['REGULATIONS', 'TARIFF OF CHARGES', 'CODE OF SIGNALS'][k], w / 2, 18); g.fillStyle = 'rgba(40,40,40,.6)'; for (let y = 30; y < h - 8; y += 8) g.fillRect(12, y, w - 24 - (y % 3) * 6, 2); }), 'notice_paper', 'set', [x0 + .14, y0 + 2 + k * 2.2, 2.05], { ry: Math.PI / 2, cast: false }); }
    for (let k = 0; k < 4; k++) CYL('stool', 'wood', mat.wood('#3a2414'), .18, .6, [-3.2 + k * 1.8, cy - .75, 0]);
    anchor('counter', [kx, cy, 1.1]); anchor('morse_key', [kx, cy, 1.12]); anchor('clock', [1.6, y1 - .3, 2.5]); anchor('door', [-2.6, y1 - .3, 0]); anchor('window', [x1 - .4, 3, 2]);
    BOX('door_dark', 'wood', mat.wood('#3a2012'), 1.1, .08, 2.4, [-2.6, y1 - .1, 0]);
  };

  // L4 PADDINGTON: a wrought-iron arched train shed with a glazed roof, platform, GWR locomotive and chocolate-and-cream coaches, steam
  L.station = () => {
    const px0 = -6.5, px1 = 3.4, Y0 = -12, Y1 = 110, cx = 7, R = 16, zs = 8;   // platform from x -6.5 to 3.4; the arch spans x -9..23 centred at 7
    BOX('platform', 'stone', mat.stone('#6e675e', 1.3), px1 - px0, Y1 - Y0, .2, [(px0 + px1) / 2, (Y0 + Y1) / 2, -.2], { cast: false });
    BOX('platform_edge', 'stone', mat.stone('#c8c0ae', .8), .5, Y1 - Y0, .22, [px1 - .25, (Y0 + Y1) / 2, -.2], { cast: false });
    BOX('platform_face', 'stone', mat.brick('#6a4a3a'), .3, Y1 - Y0, 1.0, [px1, (Y0 + Y1) / 2, -1.2], { cast: false });
    BOX('trackbed', 'ground', mat.stone('#4a4440', 2.5), 22, Y1 - Y0, .1, [px1 + 11, (Y0 + Y1) / 2, -1.25], { cast: false });
    for (const tx of [5.8, 12.5, 19]) { for (const s of [-.72, .72]) pbox('rail', .07, Y1 - Y0, .14, [tx + s, (Y0 + Y1) / 2, -1.15]); for (let yy = Y0; yy < Y1; yy += .75) pbox('sleeper', 2.6, .25, .1, [tx, yy, -1.18]); }
    flush('rail', mat.steel('#7a7c80', .3), 'rail_steel', 'metal'); flush('sleeper', mat.wood('#3a2c20', 2), 'sleeper', 'wood', { cast: false });
    BOX('far_platform', 'stone', mat.stone('#8a8478', 1.3), 4, Y1 - Y0, 1.2, [24, (Y0 + Y1) / 2, -1.2], { cast: false });
    // columns at the platform's back edge and on the far side; arched ribs every 6 m; glazing between
    for (let yy = Y0 + 2; yy < Y1; yy += 6) { for (const xx of [px0 + .2, 23]) { pcyl('col', .18, zs, [xx, yy, xx > 0 ? -1.2 : 0], { seg: 12 }); pcyl('col', .32, .5, [xx, yy, xx > 0 ? -1.2 : 0], { seg: 12 }); pcyl('col', .3, .4, [xx, yy, zs - .4], { r2: .18, seg: 12 }); }
      put('rib', new THREE.TorusGeometry(R, .16, 6, 40, Math.PI), [cx, yy, zs]); put('rib', new THREE.TorusGeometry(R - .7, .08, 4, 40, Math.PI), [cx, yy, zs]);
      for (let k = 1; k < 12; k++) { const a = k / 12 * Math.PI; strut('rib', [cx + Math.cos(a) * R, yy, zs + Math.sin(a) * R], [cx + Math.cos(a + .13) * (R - .7), yy, zs + Math.sin(a + .13) * (R - .7)], .04); } }
    for (const k of [2, 5, 8]) { const a = k / 12 * Math.PI; put('rib', new THREE.CylinderGeometry(.1, .1, Y1 - Y0, 6), [cx + Math.cos(a) * R, (Y0 + Y1) / 2, zs + Math.sin(a) * R], { rx: Math.PI / 2 }); }
    flush('col', mat.iron('#2c3036'), 'iron_column', 'metal'); flush('rib', mat.iron('#2c3036'), 'roof_rib_iron', 'metal', { cast: false });
    const glz = mat.tex('glazing', 256, 256, (g, w, h) => { g.fillStyle = 'rgba(150,160,170,.9)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,96,100,.6)'; for (let i = 0; i < 30; i++) g.fillRect(hash(i + 40) * w, hash(i + 41) * h, 40, 30); g.fillStyle = 'rgba(40,44,50,.9)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(80,80,70,.25)'; for (let i = 0; i < 40; i++) g.fillRect(hash(i) * w, hash(i + 1) * h, 20, 6); }, { alpha: true, basic: true, side: THREE.DoubleSide, repeat: [14, 40] });
    const gl = new THREE.CylinderGeometry(R, R, Y1 - Y0, 40, 1, true, -Math.PI / 2, Math.PI); glz.color.set('#5e666e'); gl.rotateX(-Math.PI / 2);   // axis along the platform (three -Z), the half-circle on top, like the ribs
    const gm = M(gl, glz, 'roof_glazing_glass', 'glass', [cx, (Y0 + Y1) / 2, zs], { cast: false }); gm.material.depthWrite = false;
    M(new THREE.PlaneGeometry(36, 26), mat.glow('#7e8890'), 'shed_end_daylight_lamp', 'lamp', [cx, Y1, zs + 2], { ry: Math.PI, cast: false });
    for (let k = 0; k < 5; k++) { const sx = cx - 13 + k * 6.5; spot('#dfe6ee', k === 2 ? 6 : 0, [sx, 30, 30], [sx, 30, 0], { angle: .9, dist: 1 }); }
    spot('#e4ecf4', 8, [cx - 4, -2, 26], [-1, 8, 0], { angle: .7, shadow: true, dist: 50 });
    // GWR locomotive (4-4-0, Brunswick green, red buffer beam, copper-capped chimney, brass dome), smokebox toward the camera, at the near track
    const lx = 5.8, ly = 7, i0 = scene.children.length, grn = mat.paint('#1f3d2a'), blk = mat.paint('#141518');
    BOX('loco_buffer_beam', 'metal', mat.paint('#a8302a'), 2.7, .35, .55, [lx, ly - .2, -.25]); for (const s of [-1, 1]) CYL('loco_buffer', 'metal', blk, .17, .45, [lx + s * .9, ly - .55, .02], { rx: Math.PI / 2 });
    BOX('loco_frame', 'metal', blk, 2.0, 9.0, .9, [lx, ly + 4.4, -.55]);
    CYL('loco_smokebox', 'metal', blk, .78, 1.4, [lx, ly + .7, 1.35], { rx: Math.PI / 2, seg: 24 }); CYL('loco_boiler', 'metal', grn, .74, 4.6, [lx, ly + 3.7, 1.35], { rx: Math.PI / 2, seg: 24 });
    for (let k = 0; k < 4; k++) put('loco_band', new THREE.TorusGeometry(.75, .025, 4, 28), [lx, ly + 2.0 + k * 1.1, 1.35 + .78 - .78], { rx: 0, ry: 0 });
    M(new THREE.CircleGeometry(.66, 28), blk, 'loco_smokebox_door', 'metal', [lx, ly - .01, 1.35], { ry: Math.PI });
    CYL('loco_chimney', 'metal', blk, .22, .9, [lx, ly + .7, 2.05]); CYL('loco_chimney_cap_copper', 'metal', mat.copper(), .3, .14, [lx, ly + .7, 2.92], { r2: .24 });
    CYL('loco_dome_brass', 'metal', mat.brass(), .34, .5, [lx, ly + 3.4, 1.95], { r2: .22 }); CYL('loco_safety_valve_brass', 'metal', mat.brass(), .2, .4, [lx, ly + 5.2, 1.95], { r2: .12 });
    BOX('loco_cab', 'metal', grn, 2.3, 1.8, 1.9, [lx, ly + 6.9, .55]); BOX('loco_cab_roof', 'metal', blk, 2.5, 2.1, .1, [lx, ly + 6.9, 2.45]); for (const s of [-1, 1]) M(new THREE.CircleGeometry(.2, 16), mat.glass('#e8d8a8', .8), 'loco_cab_spectacle_glass', 'glass', [lx + s * .6, ly + 5.99, 2.0], { ry: Math.PI, cast: false });
    for (const s of [-1, 1]) { BOX('loco_splasher', 'metal', grn, .35, 3.4, .55, [lx + s * .95, ly + 4.6, .5]); for (const wy of [3.2, 5.4]) wheel('loco_wheel', lx + s * .82, ly + wy, 0, .98, { axisX: false, spokes: 18 }); for (const wy of [.6, 1.6]) wheel('loco_wheel', lx + s * .82, ly + wy, -.4, .5, { spokes: 10 }); BOX('loco_running_plate', 'metal', blk, .5, 8.6, .05, [lx + s * 1.1, ly + 4.2, .45]); }
    flush('loco_wheel', grn, 'loco_wheel', 'metal'); flush('loco_band', mat.brass(), 'loco_boiler_band_brass', 'metal');
    for (const s of [-1, 1]) { CYL('loco_lamp', 'metal', mat.paint('#e8e2d2'), .13, .3, [lx + s * .5, ly - .25, .32]); M(new THREE.CircleGeometry(.09, 12), mat.glow('#fff2c8'), 'loco_lamp_lens', 'lamp', [lx + s * .5, ly - .39, .47], { ry: Math.PI, cast: false }); }
    BOX('tender', 'metal', grn, 2.4, 5.6, 1.9, [lx, ly + 10.8, -.2]); BOX('tender_coal', 'set', mat.paint('#111'), 2.1, 4.6, .3, [lx, ly + 10.8, 1.7]);
    sign('GREAT WESTERN', 2.2, .3, [lx - 1.21, ly + 10.8, .9], { bg: '#1f3d2a', fg: '#d8b860', ry: -Math.PI / 2, name: 'tender_lettering' });
    // three coaches (chocolate lower panels, cream upper), windows lit
    for (let c = 0; c < 4; c++) { const yc = ly + 17 + c * 16; BOX('coach_lower', 'wood', mat.paint('#4a2a1e'), 2.6, 15.4, 1.3, [lx, yc, -.6]); BOX('coach_upper', 'wood', mat.paint('#e6d9bc'), 2.6, 15.4, 1.1, [lx, yc, .7]); BOX('coach_roof', 'metal', mat.paint('#3a3a3c'), 2.7, 15.6, .25, [lx, yc, 1.8]);
      for (let k = 0; k < 10; k++) put('coach_win', new THREE.PlaneGeometry(.9, .62), [lx - 1.31, yc - 6.8 + k * 1.5, 1.2], { ry: -Math.PI / 2 }); for (let k = 0; k < 4; k++) wheel('coach_wheel', lx - .8, yc - 6 + k * (k < 2 ? 1.8 : 1.8) + (k > 1 ? 8.4 : 0), -.75, .48, { spokes: 10 }); }
    flush('coach_win', mat.glow('#f0c878'), 'coach_window_lamp', 'lamp', { cast: false }); flush('coach_wheel', mat.paint('#1a1a1c'), 'coach_wheel', 'metal');
    steamPuffs('steam_chimney', [lx, ly + .7, 3.1], { n: 10, period: 3, rise: 6, r: .45, drift: [.15, .4] }); steamPuffs('steam_drain', [lx + 1.2, ly + 1.0, -.4], { n: 6, period: 2.2, rise: 1.6, r: .3, drift: [1.4, 0], grow: 4, op: .35 });
    // platform furniture: luggage barrow with trunks (FG), hanging clock, lamps, bench, enamel signs
    const bx = -3.4, by = .2; BOX('barrow_bed', 'wood', mat.wood('#6a4a2a'), 1.0, 1.6, .08, [bx, by, .45]); for (const s of [-1, 1]) { wheel('barrow_wheel', bx + s * .45, by + .5, .25, .25, { spokes: 8 }); pcyl('barrow_wheel', .03, .5, [bx + s * .45, by - .7, 0]); } pbox('barrow_wheel', .05, .05, 1.1, [bx - .45, by - .95, .4], { rx: .5 }); pbox('barrow_wheel', .05, .05, 1.1, [bx + .45, by - .95, .4], { rx: .5 });
    flush('barrow_wheel', mat.iron('#2a2a2e'), 'barrow_iron', 'metal');
    for (const [dx, dy, dz, w, d, h, c] of [[0, -.3, .53, .8, .55, .5, '#5a2e1a'], [0, .4, .53, .85, .6, .55, '#2a3a2a'], [0, .05, 1.06, .6, .45, .35, '#6a3a1e']]) { BOX('trunk_leather', 'wood', mat.wood(c, .8), w, d, h, [bx + dx, by + dy, dz]); BOX('trunk_strap_brass', 'metal', mat.brass(), w + .02, .05, h + .02, [bx + dx, by + dy, dz - .01]); }
    CYL('clock_rod', 'metal', mat.iron(), .04, 2.2, [-.5, 12, 4.2]); CYL('station_clock', 'metal', mat.iron('#22252a'), .65, .22, [-.5, 12, 3.6], { rx: Math.PI / 2, seg: 28 });
    for (const s of [-1, 1]) M(new THREE.CircleGeometry(.56, 28), clockFace(), 'station_clock_face', 'set', [-.5, 12 + s * .12, 3.6], { ry: s < 0 ? 0 : Math.PI, cast: false });
    for (let k = 0; k < 6; k++) gasLamp(px0 + .35, -6 + k * 12, { light: k < 3, h: 3.2, i: 2.6 }); flushLamps();
    const glob = mat.glow('#ffd68a');
    for (let k = 0; k < 8; k++) { const yy = 2 + k * 9; pcyl('hang', .012, 3.5, [1.2, yy, 5.0], { seg: 4 }); M(new THREE.SphereGeometry(.22, 12, 8), glob, 'hanging_lamp_globe', 'lamp', [1.2, yy, 4.9], { cast: false }); } flush('hang', mat.paint('#111'), 'hanging_lamp_rod', 'metal', { cast: false });   // one mesh per globe: each gets its own small halo
    for (let k = 0; k < 3; k++) { const yy = 18 + k * 16; BOX('bench_seat', 'wood', mat.wood('#6a4a2a'), .5, 1.8, .06, [px0 + 1.0, yy, .45]); BOX('bench_back', 'wood', mat.wood('#6a4a2a'), .06, 1.8, .45, [px0 + .78, yy, .5]); for (const s of [-.8, .8]) BOX('bench_leg_iron', 'metal', mat.iron(), .5, .06, .45, [px0 + 1.0, yy + s, 0]); }
    for (let k = 0; k < 3; k++) sign(['WAY OUT', 'REFRESHMENTS', 'BOOKING OFFICE'][k], 1.6, .3, [px0 + .4, 6 + k * 18, 2.7], { bg: '#1e3058', fg: '#f2ead2', ry: Math.PI / 2, name: 'enamel_sign_board' });
    anchor('train', [lx, ly - .2, 1.4]); anchor('clock', [-.5, 12, 3.6]); anchor('bench', [px0 + 1, 18, .5]); anchor('barrow', [bx, by, .9]); anchor('door', [px0 + .3, 20, 0]);
  };

  // L5 GWR SALOON CARRIAGE: teak panels, green velvet armchairs either side of the aisle, brass racks and lamps, the country running past
  L.carriage = () => {
    const x0 = -1.35, x1 = 1.35, y0 = -5, y1 = D - 1.4, H = 2.4, teak = mat.wood('#8a5a2a', 1.2);
    room(x0, x1, y0, y1, H, { floor: mat.tex('carpet', 128, 128, (g, w, h) => { g.fillStyle = '#4a1e1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a2a24'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 32 + 8, j * 32 + 8, 16, 16); }, { repeat: [2, 12], rough: 1 }), wall: teak, ceil: mat.plaster('#e8dcc0'), noCeil: true });
    const cream = mat.cloth('#e6d8b8'); M(new THREE.PlaneGeometry(.9, y1 - y0), cream, 'ceiling_side', 'plaster', [-.9, (y0 + y1) / 2, H], { rx: Math.PI / 2, cast: false }); M(new THREE.PlaneGeometry(.9, y1 - y0), cream, 'ceiling_side', 'plaster', [.9, (y0 + y1) / 2, H], { rx: Math.PI / 2, cast: false });
    M(new THREE.PlaneGeometry(.9, y1 - y0), cream, 'clerestory_top', 'plaster', [0, (y0 + y1) / 2, H + .45], { rx: Math.PI / 2, cast: false });
    for (const s of [-1, 1]) { M(new THREE.PlaneGeometry(y1 - y0, .45), mat.wood('#7a4a22', 1), 'clerestory_side', 'wood', [s * .45, (y0 + y1) / 2, H + .22], { ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, cast: false }); for (let k = 0; k < (y1 - y0) / 1.1; k++) put('cl_win', new THREE.PlaneGeometry(.6, .26), [s * .44, y0 + .6 + k * 1.1, H + .22], { ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
    flush('cl_win', mat.glow('#f6eed8'), 'clerestory_window_lamp', 'lamp', { cast: false });
    for (let k = 0; k < (y1 - y0) / 1.1; k++) pbox('rib', 2.7, .05, .05, [0, y0 + .6 + k * 1.1, H - .05]); flush('rib', mat.gold(), 'ceiling_rib_gilt', 'metal', { cast: false });
    // windows down both sides with frames; outside: hedges (fast) and downs (slow) scroll past
    const nW = Math.floor((y1 - y0) / 1.6);
    for (let k = 0; k < nW; k++) { const yy = y0 + .8 + k * 1.6; for (const s of [-1, 1]) { pbox('wframe', .08, 1.2, .08, [s * 1.3, yy, 1.7]); pbox('wframe', .08, 1.2, .1, [s * 1.3, yy, .82]); pbox('wframe', .08, .1, .9, [s * 1.3, yy - .6, .82]); put('wglass', new THREE.PlaneGeometry(1.1, .82), [s * 1.31, yy, 1.28], { ry: s * -Math.PI / 2 }); } }
    flush('wframe', mat.wood('#6a3a1a', .8), 'window_frame_teak', 'wood'); flush('wglass', mat.glass('#d8e6ee', .12), 'window_glass', 'glass', { cast: false });
    // the walls are planes; cut "openings" by drawing the landscape OUTSIDE (the walls between windows are drawn as strips)
    const scene0 = (key, far) => mat.tex(key, 512, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, far ? '#b8cde0' : '#a8c4d8'); gr.addColorStop(1, '#dfe8ee'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (far) { g.fillStyle = '#7a9a6a'; g.beginPath(); g.moveTo(0, h * .7); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (.55 + .12 * Math.sin(x * .02) + .05 * Math.sin(x * .07))); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#5a7a4a'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(hash(i) * w, h * .66, 6 + hash(i + 2) * 8, 0, 7); g.fill(); } }
      else { g.fillStyle = '#4a6a3a'; for (let x = 0; x < w; x += 6) { const t = h * (.45 + .18 * Math.abs(Math.sin(x * .05)) + .1 * hash(x)); g.fillRect(x, t, 7, h - t); } g.fillStyle = '#3a5230'; for (let i = 0; i < 6; i++) { const x = hash(i + 9) * w; g.beginPath(); g.arc(x, h * .35, 18, 0, 7); g.fill(); g.fillRect(x - 3, h * .35, 6, h * .5); } }
    }, { basic: true });
    once('landfog', () => 0); const lands = []; for (const s of [-1, 1]) for (const [d, far, sp] of [[3.2, false, .5], [40, true, .04]]) { const mt = scene0('land' + far + s, far).clone(); mt.map = mt.map.clone(); mt.map.needsUpdate = true; mt.map.repeat.set(far ? 1 : 3, 1);
      const p = M(new THREE.PlaneGeometry(far ? 300 : 40, far ? 40 : 2.6), mt, 'landscape_view', 'set', [s * d, (y0 + y1) / 2, far ? 4 : 1.0], { ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, cast: false }); p.userData.noExport = true; lands.push([mt.map, sp * s]); }
    anims.push(lt => lands.forEach(([t, sp]) => { t.offset.x = (lt * sp) % 1; }));
    // the side walls as wall strips between the windows (the wall planes from room() are replaced by these, so the view shows through)
    scene.children.filter(o => o.name === 'wall_left' || o.name === 'wall_right').forEach(o => scene.remove(o));
    for (const s of [-1, 1]) { pbox('wall', .06, y1 - y0, .82, [s * 1.34, (y0 + y1) / 2, 0]); pbox('wall', .06, y1 - y0, .7, [s * 1.34, (y0 + y1) / 2, 1.7]); for (let k = 0; k <= nW; k++) pbox('wall', .06, .4, .9, [s * 1.34, y0 + k * 1.6, .82]); }
    flush('wall', teak, 'wall_panel_teak', 'wood');
    // green velvet armchairs facing each other in bays, small tables, brass luggage racks with cases, lamps
    for (let k = 0; k < nW; k += 2) { const yy = y0 + 1.2 + k * 1.6; for (const s of [-1, 1]) for (const f of [-1, 1]) { const cy = yy + f * .7; pbox('seat', .8, .7, .45, [s * .85, cy, 0]); pbox('seat', .8, .18, .75, [s * .85, cy + f * .32, .45]); pbox('seat', .12, .7, .2, [s * .85 - .42, cy, .45]); pbox('antimac', .5, .03, .25, [s * .85, cy + f * .23, .95], {}); }
      for (const s of [-1, 1]) { pbox('table', .45, .6, .04, [s * .95, yy, .7]); pcyl('rack', .015, .3, [s * .95, yy, .4]); } }
    flush('seat', mat.tex('velvet', 64, 64, (g, w, h) => { g.fillStyle = '#2e4a32'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 16 + 8, j * 16 + 8, 2, 0, 7); g.fill(); } }, { repeat: [4, 4], rough: .95 }), 'seat_velvet', 'cloth');
    flush('antimac', mat.cloth('#f2ede0'), 'antimacassar', 'cloth'); flush('table', mat.wood('#6a3a1a'), 'saloon_table', 'wood');
    for (const s of [-1, 1]) { put('rack', new THREE.CylinderGeometry(.015, .015, y1 - y0 - 1, 6), [s * 1.1, (y0 + y1) / 2, 2.05], { rx: Math.PI / 2 }); put('rack', new THREE.CylinderGeometry(.015, .015, y1 - y0 - 1, 6), [s * .9, (y0 + y1) / 2, 2.1], { rx: Math.PI / 2 }); for (let k = 0; k < 10; k++) pbox('rack', .3, .02, .02, [s * 1.0, y0 + 1 + k * (y1 - y0 - 2) / 9, 2.06]); }
    flush('rack', mat.brass(), 'luggage_rack_brass', 'metal');
    for (let k = 0; k < 3; k++) BOX('case_leather', 'wood', mat.wood(['#5a2e1a', '#3a2a1a', '#6a4a2a'][k], .6), .3, .7, .35, [(k % 2 ? 1 : -1) * 1.0, y0 + 2 + k * 2.6, 2.08]);
    for (let k = 0; k < 4; k++) { const yy = y0 + 1.5 + k * 2.4; for (const s of [-1, 1]) { BOX('lamp_bracket_brass', 'metal', mat.brass(), .2, .04, .04, [s * 1.22, yy, 2.0]); const sh = M(new THREE.SphereGeometry(.1, 12, 8), mat.glow('#ffe2a8'), 'lamp_globe_lamp', 'lamp', [s * 1.12, yy, 1.9], { cast: false }); anims.push(lt => { sh.position.x = B2T([s * 1.12, yy, 1.9]).x + .01 * Math.sin(lt * 2.3 + k); }); } }
    light('#ffd29a', 1.6, 6, [0, 1.0, 2.0]); light('#ffd29a', 1.2, 6, [0, 5.5, 2.0]);
    const sun = spot('#fff0d0', 6, [3.5, 1, 3.2], [-.6, 1.5, .6], { angle: .5, shadow: true, dist: 10 }); anims.push(lt => { sun.intensity = 6 * (.65 + .35 * (Math.sin(lt * 3.1) > -.2 ? 1 : .2)); });
    BOX('end_door', 'wood', teak, 1.0, .06, 2.0, [0, y1 - .06, 0]); M(new THREE.PlaneGeometry(.5, .6), mat.glass('#c8d8e0', .5), 'end_door_glass', 'glass', [0, y1 - .1, 1.5], { ry: Math.PI, cast: false }); BOX('end_door_handle_brass', 'metal', mat.brass(), .1, .05, .04, [.35, y1 - .12, 1.0]);
    anchor('window', [1.2, 1.5, 1.3]); anchor('seat', [.85, 1.2, .6]); anchor('door', [0, y1 - .3, 0]);
  };

  // L6 WEYMOUTH QUAY: stone quay under the cast, the steam pinnace at the steps, cranes and warehouses, the fleet at anchor in the bay
  L.harbour = () => {
    const qx = 3.6;                                    // the quay edge (water for x > qx)
    BOX('quay', 'stone', mat.cobble('#7a7268'), 60, 140, 2.4, [qx - 30, 50, -2.4], { cast: false });
    BOX('quay_coping', 'stone', mat.stone('#a8a090', .8), .8, 140, .25, [qx - .4, 50, -.12], { cast: false });
    BOX('quay_wall', 'stone', mat.stone('#6a6458', 1.6), .4, 140, 3.2, [qx, 50, -3.4], { cast: false });
    for (let yy = -16; yy < 120; yy += 2.2) pcyl('pile', .16, 3.4, [qx + .25, yy, -3.3], { seg: 8 }); flush('pile', mat.wood('#3a2c22', 1.5), 'timber_fender', 'wood');
    for (let k = 0; k < 6; k++) BOX('quay_steps', 'stone', mat.stone('#8a8478', 1), 1.6, 2.2, .3, [qx + .8 + k * .45 * 0, 3.2, -.3 - k * .3]);
    for (const by of [-4, 1, 6.5, 12, 20, 28]) { pcyl('bollard', .2, .55, [qx - .7, by, 0], { r2: .16, seg: 14 }); pcyl('bollard', .26, .1, [qx - .7, by, .55], { seg: 14 }); } flush('bollard', mat.iron('#1a1c20'), 'bollard_iron', 'metal');
    tube('mooring_rope', 'cloth', mat.cloth('#b8a47a'), [[qx - .7, 1, .45], [qx + .5, 1.6, -.2], [5.0, 2.0, .3]], .04, { cast: false }); tube('mooring_rope', 'cloth', mat.cloth('#b8a47a'), [[qx - .7, 6.5, .45], [qx + .6, 5.8, -.25], [5.2, 5.3, .3]], .04, { cast: false });
    for (const [cx, cy] of [[-2.2, 3.2], [-2.6, 4.0], [-2.0, 7.6], [-6.5, 2.0]]) BOX('crate', 'wood', mat.wood('#7a5a3a', .8), .8, .7, .6, [cx, cy, 0]);
    for (const [cx, cy] of [[-1.4, 9.5], [-1.0, 10.2], [-1.8, 10.4]]) CYL('barrel', 'wood', mat.wood('#6a4a2a', .8), .32, .85, [cx, cy, 0], { r2: .34 });
    CYL('capstan_iron', 'metal', mat.iron('#2a2c30'), .4, .7, [qx - 1.6, -1.5, 0], { r2: .3 }); for (let k = 0; k < 2; k++) { const t = M(new THREE.TorusGeometry(.42 - k * .12, .07, 8, 18), mat.cloth('#b8a47a'), 'rope_coil', 'cloth', [-.4, -2.4, .08 + k * .12], { rx: -Math.PI / 2 }); }
    for (let k = 0; k < 4; k++) gasLamp(qx - 1.2, -6 + k * 14, { light: k === 0, h: 3.4, i: 1.4 }); flushLamps();
    crane(qx - 1.4, 18, Math.PI * .5 + .3); crane(qx - 1.4, 40, Math.PI * .5 - .2);
    for (const s of [-1, 1]) for (let k = 0; k < 1; k++) pbox('crane_rail', .1, 140, .05, [qx - 1.4 + s * 1.6, 50, 0]); flush('crane_rail', mat.steel('#6a6c70', .4), 'crane_rail', 'metal', { cast: false });
    warehouse(-12, 6, 30); warehouse(-12, 40, 26, { col: '#6a4232', h: 11 }); warehouse(-26, 12, 40, { col: '#7e5040', h: 13, w: 14 });
    flush('wh_win', mat.wet('#20262e'), 'warehouse_window_glass', 'glass', { cast: false }); flush('wh_door', mat.wood('#3a2a1e', 1), 'warehouse_door', 'wood', { cast: false });
    const hsea = sea(-1.6, 1400, '#0f2c34', 0, { amp: .28, calm: [6, 30, .3], deep: '#0f2c34', scatter: '#2a7068', foam: .5 });
    hsea.userData.hull([5.6, 3.6], Math.PI / 2, 11, 3.1, .9, 0); hsea.userData.hull([qx + .2, 50], Math.PI / 2, 140, .4, .55, 0); hsea.userData.hull([qx + 3.6, 26], Math.PI / 2, 14, 3.8, .7, 0);
    pinnace(5.6, 3.6, Math.PI / 2, { L: 11, name: 'steam_pinnace' }); steamPuffs('pinnace_smoke', [5.6, 3.6 + 11 * .12 * 0, 2.6], { n: 7, period: 4, rise: 4, r: .35, color: '#8a8a90', drift: [.6, .3], op: .4 });
    // a tug and rowing boats moored along the quay
    const tug = scene.children.length; BOX('tug_hull', 'metal', mat.paint('#2a1e1a'), 3.8, 14, 1.6, [qx + 3.6, 26, -1.5]); BOX('tug_house', 'wood', mat.paint('#e8e2d2'), 2.2, 4, 1.6, [qx + 3.6, 25, .1]); CYL('tug_funnel', 'metal', mat.paint('#1a1a1a'), .45, 2.6, [qx + 3.6, 27.5, .1]);
    for (let k = 0; k < 3; k++) { const rb = M(new THREE.CapsuleGeometry(.6, 3, 4, 10), mat.paint(['#e8e2d2', '#3a4a5a', '#8a3a2a'][k]), 'rowing_boat', 'wood', [qx + 1.8, 12 + k * 2.4, -1.2], { rx: Math.PI / 2, scale: [1, 1, .5] }); }
    // the fleet at anchor: HMS Dreadnought (the same model as the anchorage shot) and two more ships, Portland headland beyond
    dreadnought(70, 230, -.35, { z: -1.45 }); battleshipFar(-90, 330, .2); battleshipFar(190, 380, -.1);
    for (let k = 0; k < 4; k++) { const c = M(new THREE.ConeGeometry(140 + k * 40, 60 + k * 10, 6), mat.paint('#6a786a'), 'portland_headland', 'stone', [-500 + k * 300, 760, -8], { cast: false }); c.scale.z = .35; }
    gulls(8, 20, 12, 6);
    anchor('launch', [5.6, 3.2, .6]); anchor('quay', [0, 3, 0]); anchor('ship', [70, 230, 20]); anchor('crane', [qx - 1.4, 18, 8]);
  };
  // a far battleship silhouette (fleet), simpler than the hero model so it never steals the eye
  const battleshipFar = (x, y, ry) => { const i0 = scene.children.length; BOX('fleet_hull', 'metal', mat.paint('#7d8288'), 130, 21, 8, [0, 0, -1]); BOX('fleet_sup', 'metal', mat.paint('#8c9196'), 40, 10, 6, [10, 0, 7]); for (const fx of [16, -2]) CYL('fleet_funnel', 'metal', mat.paint('#7d8288'), 2.6, 14, [fx, 0, 12]); CYL('fleet_mast', 'metal', mat.paint('#6a6e74'), .4, 30, [24, 0, 12]); for (const tx of [48, -40]) BOX('fleet_turret', 'metal', mat.paint('#6e7378'), 8, 8, 3, [tx, 0, 7]); const g = group(i0, 'fleet_ship'); g.position.copy(B2T([x, y, 0])); g.rotation.y = ry; return g; };

  // L7 THE ANCHORAGE: HMS Dreadnought at anchor, huge, seen from the pinnace the cast stands in
  L.anchorage = () => {
    const asea = sea(-1.4, 1400, '#0d2a36', 0, { amp: .55, calm: [7, 40, .3], deep: '#0c2733', scatter: '#1f7a7a' });
    asea.userData.hull([0, 1.6], 0, 12, 3.1, 1, 9);
    // the pinnace lies broadside to the lens, awning struck, so the guests stand in the open with the battleship behind them
    pinnace(0, 1.6, 0, { L: 12, name: 'steam_pinnace', canopy: false }); steamPuffs('pinnace_smoke', [1.44, 1.6, 2.6], { n: 7, period: 4, rise: 4, r: .35, color: '#8a8a90', drift: [-.4, .5], op: .4 });
    // (the wake is foam drawn by the sea shader itself, see asea.userData.hull)
    dreadnought(-8, 72, -2.3, { z: -1.25 });                       // bow toward camera-left, three-quarter view like the reference, true size
    // accommodation ladder down her side, a second pinnace at its foot
    const sx = -12 + Math.cos(-.62) * 10, sy = 95 + Math.sin(-.62) * -10;
    battleshipFar(-260, 420, .1); battleshipFar(220, 470, -.2);
    for (let k = 0; k < 4; k++) { const c = M(new THREE.ConeGeometry(160 + k * 40, 70 + k * 10, 6), mat.paint('#6a786a'), 'portland_headland', 'stone', [-600 + k * 360, 900, -8], { cast: false }); c.scale.z = .35; }
    gulls(-6, 40, 16, 6);
    anchor('dreadnought', [-8, 72, 20]); anchor('boat', [0, 1.6, .5]);
  };


  // L8 THE DECK of the same HMS Dreadnought model at 1:1: the forecastle deck is z 0; the camera stands beside the port wing turret
  // looking forward to the tripod, fore funnel and bridge (as reference 08). Close-range gear is added around the cast.
  L.deck = () => {
    const gx = 0, gy = -3.0, ZD = 10.3;                   // ship centreline at plan x 0 (turret houses x -3.6/+3.6 outward); wing turrets (local x 4) at plan y 1, abreast the stage; after funnel at y -11, clear of the cameras behind the cast
    sea(-ZD, 1400, '#0c2733', 0, { amp: .7, calm: [0, 1, 1], deep: '#0c2531', scatter: '#1f7a7a' });
    const ship = dreadnought(gx, gy, Math.PI / 2, { name: 'hms_dreadnought' }); ship.position.y = -ZD;
    const ex = [gx - 12.2, gx + 12.2];
    for (const x of ex) { for (const z of [.55, 1.05]) tube('rail_wire', 'metal', mat.paint('#d8dbe0'), [[x, -12, z], [x, 14, z], [x, 40, z]], .018, { cast: false }); }
    for (const [vx, vy] of [[3.4, -7.6], [8.2, 10.5], [-3.6, 15.5], [5.0, 16.5]]) { CYL('ventilator', 'metal', mat.paint('#e6e2d6'), .32, 1.7, [vx, vy, 0], { seg: 16 }); M(new THREE.SphereGeometry(.52, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.6), mat.paint('#e6e2d6'), 'ventilator_cowl', 'metal', [vx, vy - .12, 1.75], { rx: -1.25 }); M(new THREE.CircleGeometry(.4, 16), mat.paint('#1a1a1a'), 'ventilator_mouth', 'metal', [vx, vy - .5, 1.85], { ry: Math.PI, cast: false }); }
    CYL('capstan_brass', 'metal', mat.brass(), .45, .75, [5.6, -6.6, 0], { r2: .38 }); CYL('capstan_cap_brass', 'metal', mat.brass(), .5, .08, [5.6, -6.6, .75]);
    for (const [bx, by] of [[10.4, -6.0], [10.4, -7.0], [10.4, 12.0], [10.4, 13.0]]) { pcyl('bollard', .2, .55, [bx, by, 0], { seg: 12 }); pcyl('bollard', .26, .08, [bx, by, .55], { seg: 12 }); } flush('bollard', mat.paint('#2a2c30'), 'deck_bollard', 'metal');
    for (const [rx, ry] of [[-3.0, -2.2], [1.8, 7.8]]) for (let k = 0; k < 3; k++) M(new THREE.TorusGeometry(.38 - k * .1, .07, 8, 18), mat.cloth('#c9b48a'), 'rope_coil', 'cloth', [rx, ry, .07 + k * .11], { rx: -Math.PI / 2 });
    for (const [lx, ly] of [[ex[0] + .1, -6.5], [ex[1] - .1, 9.5]]) M(new THREE.TorusGeometry(.33, .08, 8, 18), mat.cloth('#f0eee8'), 'life_ring', 'cloth', [lx, ly, .8], { ry: Math.PI / 2 });
    BOX('hatch_coaming', 'metal', mat.paint('#8a8f95'), 2.2, 1.6, .45, [6.4, 6.6, 0]); BOX('hatch_cover', 'wood', mat.wood('#6a5032'), 2.0, 1.4, .06, [6.4, 6.6, .45]);
    BOX('skylight', 'metal', mat.brass(), 1.4, 1.0, .5, [1.8, 12.2, 0]); for (let k = 0; k < 4; k++) M(new THREE.PlaneGeometry(.3, .9), mat.glass('#9ab0c0', .7), 'skylight_glass', 'glass', [1.3 + k * .33, 12.2, .52], { rx: -Math.PI / 2, cast: false });
    for (let k = 0; k < 3; k++) battleshipFar(-260 + k * 260, 360 + k * 90, .1 * k - .1);
    for (let k = 0; k < 4; k++) { const c = M(new THREE.ConeGeometry(160 + k * 40, 70 + k * 10, 6), mat.paint('#6a786a'), 'portland_headland', 'stone', [-600 + k * 360, 900, -12], { cast: false }); c.scale.z = .35; }
    gulls(4, 30, 22, 5);
    anchor('turret', [-7.9, 1.0, 1.6]); anchor('deck', [0, 3.0, 1.0]); anchor('funnels', [gx, 23, 14]); anchor('tripod', [gx, 15, 30]); anchor('bridge', [gx, 34, 6]);
  };

  // L9 ENGINE ROOM (turbines): a steel gangway down the middle, turbine casings either side, pipe runs, hand wheels, gauges, telegraph, steam
  L.engine = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -5, y1 = D - 1.4, H = 6.2, steelW = mat.steel('#5a5e64', .55);
    const chq = mat.tex('chequer', 128, 128, (g, w, h) => { g.fillStyle = '#4a4c50'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a6c70'; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 16 + 8, j * 16 + 8); g.rotate((i + j) % 2 ? .6 : -.6); g.fillRect(-5, -1.5, 10, 3); g.restore(); } }, { repeat: [6, 14], rough: .45, metal: .6 });
    room(x0, x1, y0, y1, H, { floor: chq, wall: plate('#4e5258', 'eng'), ceil: plate('#3a3e44', 'engc') });
    for (let k = 0; k < (y1 - y0) / 2.4; k++) { const yy = y0 + 1 + k * 2.4; for (const s of [-1, 1]) pbox('frame', .3, .3, H, [s * (W / 2 - .15), yy, 0]); pbox('frame', W, .3, .4, [0, yy, H - .4]); }
    flush('frame', mat.paint('#3e4248'), 'hull_frame', 'metal');
    // gangway: grating with handrails on both sides
    BOX('gangway_grating', 'metal', mat.tex('grating', 64, 64, (g, w, h) => { g.fillStyle = '#1a1b1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a7c80'; for (let i = 0; i < w; i += 8) g.fillRect(i, 0, 3, h); g.fillRect(0, 0, w, 3); }, { repeat: [3, 20], rough: .5, metal: .7 }), 2.2, y1 - y0, .08, [0, (y0 + y1) / 2, .3], { cast: false });
    for (const s of [-1, 1]) ladderRail('hrail', s * 1.1, y0 + .5, y1 - .5, .38, 1.0, 1.4); flush('hrail', mat.steel('#9a9ea4', .35), 'gangway_handrail', 'metal');
    // turbine casings (long, ribbed, flanged), condensers below, pipe runs along both walls at three heights
    for (const s of [-1, 1]) { const tx = s * 2.6;
      CYL('turbine_casing', 'metal', mat.paint('#5a6a62'), 1.1, 7.5, [tx, 6.6, 1.5], { rx: Math.PI / 2, seg: 28 }); for (let k = 0; k < 9; k++) put('flange', new THREE.TorusGeometry(1.14, .06, 6, 30), [tx, 3.0 + k * .9, 1.5], { rx: 0 });
      for (let k = 0; k < 18; k++) put('bolt', new THREE.SphereGeometry(.04, 6, 4), [tx + Math.cos(k / 18 * 6.28) * 1.15, 2.85, 1.5 + Math.sin(k / 18 * 6.28) * 1.15]);
      BOX('turbine_bearing', 'metal', mat.paint('#3e4248'), 1.2, .8, 1.0, [tx, 2.4, 0]); BOX('condenser', 'metal', mat.paint('#4a5450'), 1.8, 6, .4, [tx, 6.6, 0]);
      for (const [z, r, c] of [[3.4, .14, 'cu'], [4.1, .1, 'br'], [4.7, .18, 'st'], [5.3, .08, 'cu']]) { tube('pipe_' + c, 'metal', c === 'cu' ? mat.copper() : c === 'br' ? mat.brass() : mat.paint('#6a6e74'), [[s * (W / 2 - .45), y0 + .2, z], [s * (W / 2 - .45), y1 - 2, z], [s * (W / 2 - .45), y1 - 1.2, z - .6], [s * (W / 2 - .45), y1 - .3, z - .6]], r, { cast: false });
        for (let yy = y0 + 1; yy < y1 - 2; yy += 1.8) put('flange', new THREE.CylinderGeometry(r * 1.6, r * 1.6, .08, 14), [s * (W / 2 - .45), yy, z], { rx: Math.PI / 2 }); }
      for (let k = 0; k < 2; k++) tube('pipe_riser', 'metal', mat.copper(), [[s * (W / 2 - .9), 1.5 + k * 3, 0], [s * (W / 2 - .9), 1.5 + k * 3, 2.4], [s * (W / 2 - .45), 1.5 + k * 3, 3.4]], .09, { cast: false });
      tube('steam_main', 'metal', mat.paint('#8a8478'), [[tx, 2.6, 2.6], [tx, 2.6, 3.9], [tx * 1.15, 3.4, 5.6], [tx * 1.15, y1 - .4, 5.6]], .18, { cast: false });
    }
    flush('flange', mat.brass(), 'pipe_flange_brass', 'metal'); flush('bolt', mat.steel('#8a8e94', .4), 'casing_bolt', 'metal', { cast: false });
    // manoeuvring platform (story feature): hand wheels, gauge board, engine-order telegraph
    const fx = -.8, fy = 2.6;
    BOX('gauge_board', 'metal', mat.paint('#2a2c30'), 2.2, .12, 1.4, [fx - .1, fy + .9, 1.0]);
    for (let k = 0; k < 6; k++) gauge(fx - .9 + (k % 3) * .7, fy + .82, 1.35 + Math.floor(k / 3) * .6, 0, { r: .17, base: .3 + hash(k) * .4 });
    for (const [wx, r] of [[-1.7, .45], [.3, .35]]) { handWheel('hwheel', wx, fy + .3, 1.15, r, { axisY: true }); pcyl('hwheel_stem', .05, .5, [wx, fy + .5, 1.15], { rx: Math.PI / 2 }); }
    flush('hwheel', mat.paint('#8a2a22'), 'valve_hand_wheel', 'metal'); flush('hwheel_stem', mat.steel(), 'valve_stem', 'metal');
    CYL('telegraph_pedestal_brass', 'metal', mat.brass(), .12, 1.0, [1.3, fy + .2, .38], { r2: .16 }); CYL('telegraph_head_brass', 'metal', mat.brass(), .3, .14, [1.3, fy + .2, 1.6], { rx: Math.PI / 2, seg: 24 });
    M(new THREE.CircleGeometry(.25, 24), mat.tex('eot', 128, 128, (g, w, h) => { g.fillStyle = '#f2ead6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; ['STOP', 'SLOW', 'HALF', 'FULL'].forEach((s, i) => { g.fillText(s, 64, 26 + i * 26); }); g.fillStyle = '#a81e1e'; g.fillRect(20, 60, 88, 3); }), 'telegraph_dial', 'set', [1.3, fy + .12, 1.6], { ry: Math.PI, cast: false });
    // upper catwalk with a ladder, caged bulkhead lamps
    BOX('catwalk', 'metal', mat.paint('#2a2c30'), 1.2, y1 - y0 - 3, .08, [x0 + .9, (y0 + y1) / 2 + 1, 3.2]); ladderRail('hrail2', x0 + 1.45, y0 + 2.5, y1 - .5, 3.28, 1.0, 1.4); flush('hrail2', mat.steel('#9a9ea4', .35), 'catwalk_handrail', 'metal');
    for (let k = 0; k < 12; k++) pbox('ladder', .6, .05, .05, [x0 + 1.8, 9.5 - k * .05, .3 + k * .26]); for (const s of [-.3, .3]) strut('ladder', [x0 + 1.8 + s, 9.6, 0], [x0 + 1.8 + s, 8.9, 3.2], .03); flush('ladder', mat.steel('#8a8e94', .4), 'steel_ladder', 'metal');
    for (let k = 0; k < 5; k++) { const ly = y0 + 2 + k * 3; for (const s of [-1, 1]) { put('cage', new THREE.SphereGeometry(.16, 8, 6, 0, 7, 0, 1.8), [s * 1.6, ly, 5.4]); put('bulb', new THREE.SphereGeometry(.09, 8, 6), [s * 1.6, ly, 5.35]); } }
    flush('cage', new THREE.MeshBasicMaterial({ color: '#2a2a2a', wireframe: true }), 'lamp_cage', 'metal', { cast: false }); flush('bulb', mat.glow('#ffc070'), 'bulkhead_lamp', 'lamp', { cast: false });
    for (const ly of [0.5, 6.0, 11.5]) light('#ffb860', 3.2, 9, [0, ly, 5.0], { shadow: ly === .5 });
    light('#6a8aa8', .8, 14, [0, y1 - 1, 2.5]);
    for (const [sx, sy] of [[-2.4, 3.0], [2.2, 8.0], [-1.0, 11.0]]) steamPuffs('steam_leak', [sx, sy, 2.2], { n: 6, period: 3.5, rise: 2.6, r: .25, color: '#d8d8dc', drift: [.3, .4], op: .3 });
    anchor('wheel', [fx, fy, 1.25]); anchor('gauges', [fx, fy + .8, 1.6]); anchor('gangway', [0, 6, .4]); anchor('door', [0, y1 - .3, .3]);
  };


  // ---- 2026-12 PILTDOWN (1912): the reconstructed skull, a museum workroom and the gravel pit at Piltdown, Sussex
  // The 1913 reconstruction: a pale plaster cranium with the dark, stained bone fragments set into it, and the dark brown ape jaw (as photographed).
  const skull = (x, y, z, s = 1, o = {}) => {
    const i0 = scene.children.length, plaster = mat.spaint('#e8dcc4', .8), bone = mat.spaint('#5a3a22', .55), dark = mat.paint('#1a120c');
    M(new THREE.SphereGeometry(.1, 28, 20), plaster, 'skull_cranium_plaster', 'set', [0, 0, .11], { scale: [.92, 1.18, .86] });
    for (const [a, b, r] of [[.6, .5, .055], [2.2, .7, .05], [-.6, 1.2, .045], [3.4, .3, .05], [-2.4, .9, .04]]) { const v = new THREE.Vector3(Math.cos(a) * Math.sin(b + .4), Math.sin(a) * Math.sin(b + .4), Math.cos(b + .4));
      M(new THREE.SphereGeometry(r, 16, 10), bone, 'skull_fragment_stained', 'set', [v.x * .088, v.y * .112, .11 + v.z * .082], { scale: [1, 1, .35] }).lookAt(B2T([v.x * 2, v.y * 2, .11 + v.z * 2])); }
    M(new THREE.BoxGeometry(.15, .03, .025), plaster, 'skull_brow', 'set', [0, .1, .13]);
    for (const sx of [-.035, .035]) M(new THREE.SphereGeometry(.024, 12, 8), dark, 'skull_orbit', 'set', [sx, .108, .1], { scale: [1, .5, 1] });
    M(new THREE.ConeGeometry(.012, .03, 3), dark, 'skull_nasal', 'set', [0, .12, .075], { rx: Math.PI });
    const jaw = M(new THREE.TorusGeometry(.055, .014, 8, 20, Math.PI), bone, 'jaw_mandible_ape', 'set', [0, .06, .03], { rx: -Math.PI / 2, rz: Math.PI, scale: [1, 1.35, 1] });
    for (let k = 0; k < 8; k++) { const a = Math.PI * (k + .5) / 8; M(new THREE.BoxGeometry(.011, .011, .014), mat.spaint('#8a6a42', .5), 'jaw_tooth', 'set', [Math.cos(a) * .055, .06 + Math.sin(a) * .074, .048]); }
    const g = group(i0, o.name || 'piltdown_skull'); g.position.copy(B2T([x, y, z])); g.scale.setScalar(s); g.rotation.y = o.ry ?? 0; return g;
  };
  const shelfSkulls = (x, y, z, n, dx) => { for (let k = 0; k < n; k++) { const v = hash(k + x * 7); if (v < .5) skull(x + k * dx, y, z, .8 + v * .4, { name: 'cabinet_skull', ry: (v - .5) * 1.5 });
    else if (v < .75) { M(new THREE.CylinderGeometry(.06, .07, .22, 14), mat.glass('#c8d8c0', .55), 'specimen_jar', 'glass', [x + k * dx, y, z + .11], { cast: false }); }
    else BOX('fossil_block', 'stone', mat.stone('#8a7a62', .6), .22, .14, .1, [x + k * dx, y, z]); } };

  // L10 MUSEUM WORKROOM (British Museum, Natural History, 1912-13): north light, a long bench with the reconstruction, glazed cases of skulls
  L.workroom = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -5, y1 = D - 1.4, H = 4.6;
    room(x0, x1, y0, y1, H, { floor: mat.wood('#5a4028', 1.2), wall: mat.plaster('#9aa28e'), back: mat.plaster('#8e9682'), ceil: mat.spaint('#e8e0cc', .9) });
    pbox('wains', W, .1, 1.2, [0, y1 - .06, 0]); pbox('wains', .1, y1 - y0, 1.2, [x0 + .06, (y0 + y1) / 2, 0]); flush('wains', mat.wood('#4a3020', 1.2), 'wainscot_oak', 'wood');
    // tall north windows on the right wall: cool daylight across the bench
    for (let k = 0; k < 2; k++) { const wy = .8 + k * 3.2; M(new THREE.PlaneGeometry(1.6, 3.0), mat.glow('#d4e0ea'), 'north_window_lamp', 'lamp', [x1 - .03, wy, 2.6], { ry: -Math.PI / 2, cast: false });
      for (let i = 1; i < 3; i++) pbox('mullion', .05, .05, 3.0, [x1 - .07, wy - .8 + i * .53, 1.1]); for (let j = 1; j < 6; j++) pbox('mullion', .05, 1.6, .05, [x1 - .07, wy, 1.1 + j * .5]); }
    flush('mullion', mat.paint('#e0d8c4'), 'window_bar', 'wood');
    spot('#dfe8f0', 8, [x1 + 2, 2.4, 4.4], [-.5, 2.4, .9], { angle: .65, shadow: true, dist: 16 });
    // FG the long bench with the reconstruction on its stand, trays of fragments, brass microscope, calipers, lens, notebook, labels
    const by = 2.3; BOX('bench_top', 'wood', mat.wood('#6a4a2c', 1.4), 5.6, 1.0, .08, [-.3, by, .95]); for (const sx of [-2.9, 2.3]) for (const sy of [-.4, .4]) BOX('bench_leg', 'wood', mat.wood('#4a3020', 1), .1, .1, .95, [sx, by + sy, 0]);
    BOX('bench_drawers', 'wood', mat.wood('#5a3a22', 1.2), 1.6, .9, .5, [-2.0, by, .42]); for (let k = 0; k < 3; k++) CYL('drawer_knob_brass', 'metal', mat.brass(), .02, .03, [-2.4 + k * .4, by - .46, .66], { rx: Math.PI / 2 });
    CYL('skull_stand_wood', 'wood', mat.wood('#3a2416', 1), .09, .12, [.6, by, 1.03], { r2: .07 }); skull(.6, by, 1.15, 1.6, { name: 'piltdown_reconstruction', ry: -.5 });
    for (const [tx, ty] of [[-.6, by - .2], [1.7, by + .15]]) { BOX('specimen_tray', 'wood', mat.wood('#8a6a42', 1), .5, .35, .04, [tx, ty, 1.03]); M(new THREE.PlaneGeometry(.46, .31), mat.cloth('#2a2a30'), 'tray_baize', 'cloth', [tx, ty, 1.072], { rx: -Math.PI / 2, cast: false });
      for (let k = 0; k < 5; k++) M(new THREE.DodecahedronGeometry(.025 + hash(k + tx) * .02, 0), mat.spaint('#5a3a22', .6), 'bone_fragment', 'set', [tx - .15 + k * .07, ty + (hash(k * 3 + tx) - .5) * .2, 1.09]); }
    // brass microscope (base, pillar, arm, tube, stage)
    const mx = -1.4, my = by + .1; BOX('microscope_base_brass', 'metal', mat.brass(), .16, .12, .03, [mx, my, 1.03]); CYL('microscope_pillar_brass', 'metal', mat.brass(), .015, .16, [mx, my + .04, 1.06]);
    BOX('microscope_stage_brass', 'metal', mat.brass(), .1, .1, .012, [mx, my - .02, 1.14]); CYL('microscope_tube_brass', 'metal', mat.brass(), .022, .2, [mx, my - .02, 1.18], { rx: .25 }); CYL('microscope_eyepiece', 'metal', mat.paint('#1a1a1a'), .016, .04, [mx, my - .05, 1.38], { rx: .25 });
    CYL('magnifier_lens', 'glass', mat.glass('#d8e8f0', .5), .07, .01, [1.2, by - .3, 1.04], { seg: 24 }); CYL('magnifier_handle', 'wood', mat.wood('#2a1a10'), .012, .16, [1.34, by - .34, 1.04], { rz: Math.PI / 2 - .6 });
    for (const s of [-1, 1]) BOX('caliper_arm_steel', 'metal', mat.steel('#b8bcc0', .3), .015, .2, .006, [.05 + s * .04, by - .32, 1.04], { rz: s * .25 });
    BOX('notebook_open', 'set', mat.tex('notebook', 256, 160, (g, w, h) => { g.fillStyle = '#efe6cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8bca0'; g.fillRect(w / 2 - 1, 0, 2, h); g.strokeStyle = 'rgba(40,40,80,.55)'; g.lineWidth = 1.2;
      for (let r = 0; r < 12; r++) { g.beginPath(); g.moveTo(14, 14 + r * 11); for (let x = 14; x < w / 2 - 10; x += 6) g.lineTo(x, 14 + r * 11 + Math.sin(x * .7 + r) * 1.5); g.stroke(); } g.beginPath(); g.ellipse(w * .75, h * .45, 34, 42, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(w * .75, h * .62, 22, 0, Math.PI); g.stroke(); }), .4, .26, .01, [-.4, by + .3, 1.03]);
    // glazed specimen cases along the back wall, shelves of skulls, jars and fossil blocks; bookcases on the left wall
    for (let c = 0; c < 3; c++) { const cx = -3.2 + c * 3.2; BOX('case_frame', 'wood', mat.wood('#3a2416', 1.2), 2.8, .6, 2.6, [cx, y1 - .4, 0]); for (let s = 0; s < 3; s++) { pbox('case_shelf', 2.6, .5, .03, [cx, y1 - .45, .9 + s * .55]); shelfSkulls(cx - 1.1, y1 - .45, .93 + s * .55, 6, .44); }
      M(new THREE.PlaneGeometry(2.6, 1.8), mat.glass('#c8d4dc', .22), 'case_glass', 'glass', [cx, y1 - .71, 1.6], { rx: Math.PI / 2, cast: false }); }
    flush('case_shelf', mat.wood('#5a3a22'), 'case_shelf', 'wood');
    for (let k = 0; k < 2; k++) { const cy = -1 + k * 3; BOX('bookcase', 'wood', mat.wood('#3a2416', 1.2), .4, 2.2, 2.4, [x0 + .25, cy, 0]); for (let s = 0; s < 4; s++) for (let b = 0; b < 14; b++) pbox('book', .25, .12, .3 + hash(b + s * 9 + k) * .1, [x0 + .3, cy - .95 + b * .145, .15 + s * .56]); }
    flush('book', mat.tex('spines', 64, 64, (g, w, h) => { const cs = ['#5a1e1a', '#1e3a2a', '#2a2a4a', '#6a4a22', '#3a2a1a']; for (let i = 0; i < 8; i++) { g.fillStyle = cs[i % 5]; g.fillRect(i * 8, 0, 8, h); g.fillStyle = '#c8a050'; g.fillRect(i * 8 + 2, 10, 4, 2); g.fillRect(i * 8 + 2, 50, 4, 2); } }), 'book_spines', 'set');
    // gas pendants (warm) and a wall clock
    for (const [lx, ly] of [[-1.5, 2.2], [1.5, 2.2], [0, 5.0]]) { pcyl('pend_rod', .012, H - 2.4, [lx, ly, 2.4], { seg: 4 }); put('pend_shade', new THREE.SphereGeometry(.16, 16, 10, 0, 7, 0, 1.9), [lx, ly, 2.38]); put('pend_globe', new THREE.SphereGeometry(.1, 12, 8), [lx, ly, 2.3]); }
    flush('pend_rod', mat.brass(), 'gas_pendant_rod', 'metal', { cast: false }); const ps = flush('pend_shade', mat.glass('#f0e8d0', .7), 'gas_pendant_shade', 'glass', { cast: false }); flush('pend_globe', mat.glow('#ffe0a0'), 'gas_pendant_globe_lamp', 'lamp', { cast: false });
    const gl = light('#ffcf8a', 1.6, 7, [0, 2.2, 2.2], { shadow: false }); anims.push(lt => { gl.intensity = 1.6 * (.94 + .06 * Math.sin(lt * 7.3) * Math.sin(lt * 3.1)); });
    CYL('wall_clock_case', 'wood', mat.wood('#3a2416'), .24, .08, [2.6, y1 - .08, 3.3], { rx: Math.PI / 2 }); M(new THREE.CircleGeometry(.2, 24), mat.paint('#f2ead6'), 'wall_clock_face', 'set', [2.6, y1 - .13, 3.3], { ry: Math.PI, cast: false });
    const hand = BOX('clock_hand', 'metal', mat.paint('#111'), .012, .01, .16, [2.6, y1 - .14, 3.3]); anims.push(lt => { hand.rotation.z = -lt * .1; });
    anchor('skull', [.6, by, 1.25]); anchor('bench', [-.3, by, 1.0]); anchor('cases', [0, y1 - .5, 1.6]); anchor('window', [x1 - .1, 2.4, 2.6]);
  };

  // L11 THE GRAVEL PIT AT PILTDOWN (Sussex, 1912): a shallow working in a field, layered gravel faces, the sieve, spoil heap, barrow and tools; hedges and oaks
  L.gravelpit = () => {
    const strata = mat.tex('strata', 512, 256, (g, w, h) => { const bands = ['#8a6a3a', '#a8844a', '#7a5a32', '#b8945a', '#94703e', '#6a4c2a']; let y = 0; let i = 0;
      while (y < h) { const bh = 18 + hash(i * 5) * 40; g.fillStyle = bands[i % bands.length]; g.fillRect(0, y, w, bh); y += bh; i++; }
      for (let k = 0; k < 2200; k++) { const c = hash(k) > .5 ? '220,200,160' : '50,35,20'; g.fillStyle = `rgba(${c},${.15 + hash(k + 1) * .35})`; g.beginPath(); g.ellipse(hash(k + 2) * w, hash(k + 3) * h, 1 + hash(k + 4) * 4, 1 + hash(k + 5) * 3, 0, 0, 7); g.fill(); } }, { repeat: [1 / 6, 1 / 3], rough: .95 });
    const gravel = mat.tex('gravel', 512, 512, (g, w, h) => { g.fillStyle = '#9a7c4e'; g.fillRect(0, 0, w, h); for (let k = 0; k < 5000; k++) { const v = hash(k + 7); g.fillStyle = v > .6 ? `rgba(210,190,150,${.3 + v * .4})` : `rgba(60,42,24,${.2 + v * .4})`;
      g.beginPath(); g.ellipse(hash(k + 8) * w, hash(k + 9) * h, 1 + hash(k + 10) * 5, 1 + hash(k + 11) * 4, hash(k) * 3, 0, 7); g.fill(); } }, { repeat: [1 / 4, 1 / 4], rough: .95 });
    const grass = RL ? RL('grass', '#5a7a3a', { normal: .6 }) : mat.paint('#5a7a3a');
    BOX('pit_floor_gravel', 'ground', gravel, 16, 44, .1, [0, -12, -.1], { cast: false });
    BOX('field_grass', 'ground', grass, 300, 150, .1, [0, 86, 1.5], { cast: false }); for (const sg of [-1, 1]) BOX('field_grass', 'ground', grass, 140, 200, .1, [sg * 79.4, -40, 1.5], { cast: false });   // the field round the cutting: the pit itself stays open to the sky   // the field around, at the pit's lip
    // the worked faces: back and both sides, ~1.6 m of layered gravel with a grass lip (the field sits at z 1.6)
    BOX('pit_face_back', 'stone', strata, 16, 1.2, 1.6, [0, 10.4, 0]); for (const s of [-1, 1]) BOX('pit_face_side', 'stone', strata, 1.2, 44, 1.6, [s * 8.6, -11.6, 0]);
    for (const [w, d, at] of [[16, 1.4, [0, 10.6, 1.6]], [1.4, 45, [-8.7, -11.5, 1.6]], [1.4, 45, [8.7, -11.5, 1.6]]]) BOX('pit_lip_turf', 'ground', grass, w, d, .12, at, { cast: false });
    for (let k = 0; k < 26; k++) { const a = hash(k) * 16 - 8; M(new THREE.DodecahedronGeometry(.18 + hash(k + 1) * .35, 0), mat.stone('#8a6a42', .6), 'fallen_gravel_lump', 'stone', [a, 9.4 + hash(k + 2) * .6, .05], { scale: [1, 1, .6] }); }
    // spoil heap, sieve on trestles (the feature), wheelbarrow, spades and a pick, planks, a basket, a bucket
    M(new THREE.ConeGeometry(1.8, 1.1, 18), gravel, 'spoil_heap', 'stone', [-3.6, 6.2, .55], { scale: [1, 1, .9] });
    const sx = 1.2, sy = 3.4; for (const dx of [-.5, .5]) { strut('trestle', [sx + dx, sy - .35, 0], [sx + dx, sy, .75], .03); strut('trestle', [sx + dx, sy + .35, 0], [sx + dx, sy, .75], .03); } flush('trestle', mat.wood('#6a4a2a', 1), 'sieve_trestle', 'wood');
    BOX('sieve_frame', 'wood', mat.wood('#8a6a3a', 1), 1.1, .7, .1, [sx, sy, .75]); M(new THREE.PlaneGeometry(1.0, .6), mat.tex('mesh', 64, 64, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1.5; for (let i = 0; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, { alpha: true, repeat: [3, 2] }), 'sieve_mesh', 'metal', [sx, sy, .82], { rx: -Math.PI / 2, cast: false });
    for (let k = 0; k < 9; k++) M(new THREE.DodecahedronGeometry(.03 + hash(k + 30) * .03, 0), mat.stone('#8a6a42', .5), 'sieved_pebble', 'stone', [sx - .4 + hash(k + 31) * .8, sy - .25 + hash(k + 32) * .5, .86]);
    BOX('barrow_tray', 'wood', mat.wood('#5a3a22', 1), .7, 1.0, .35, [3.2, 5.4, .35], { rx: -.08 }); CYL('barrow_wheel', 'wood', mat.wood('#3a2416', 1), .22, .08, [3.2, 6.0, .22], { rz: Math.PI / 2, seg: 16 });
    for (const s of [-1, 1]) strut('barrow_handle', [3.2 + s * .3, 5.0, .45], [3.2 + s * .35, 4.2, .6], .025); flush('barrow_handle', mat.wood('#6a4a2a'), 'barrow_handle', 'wood');
    for (const [tx, ty, lean] of [[-1.6, 9.6, .35], [-1.1, 9.6, .3], [4.8, 9.6, .4]]) { strut('tool_haft', [tx, ty - .5, 0], [tx, ty - .5 + Math.sin(lean) * 1.1, Math.cos(lean) * 1.1], .022); }
    flush('tool_haft', mat.wood('#8a6a42', .8), 'spade_haft', 'wood'); for (const tx of [-1.6, -1.1]) BOX('spade_blade_iron', 'metal', mat.iron('#3a3a3c'), .2, .03, .28, [tx, 9.1, 0], { rx: .1 }); BOX('pick_head_iron', 'metal', mat.iron('#3a3a3c'), .7, .05, .06, [4.8, 9.85, 1.0], { rz: .2 });
    for (let k = 0; k < 4; k++) BOX('plank', 'wood', mat.wood('#7a5a36', 1), .25, 2.4, .04, [-5.5 + k * .3, 2.5, 0], { rz: (hash(k) - .5) * .1 });
    CYL('basket_wicker', 'wood', mat.wood('#a8844a', 2), .25, .3, [-.6, 4.6, 0], { r2: .3, open: true }); CYL('bucket_iron', 'metal', mat.iron('#4a4a4c'), .16, .3, [2.2, 4.8, 0], { r2: .19 });
    // hedgerows and oaks round the field, a farm gate, rooks
    const oak = (x, y, s) => { CYL('oak_trunk', 'wood', mat.wood('#4a3a2a', 2), .35 * s, 5 * s, [x, y, 1.5], { r2: .25 * s }); for (let k = 0; k < 6; k++) M(new THREE.IcosahedronGeometry((1.8 + hash(k + x) * 1.2) * s, 1), mat.cloth(['#3e5a2a', '#4a6a30', '#36502a'][k % 3]), 'oak_crown', 'foliage', [x + (hash(k + y) - .5) * 3 * s, y + (hash(k * 2 + x) - .5) * 3 * s, 1.5 + (4.6 + hash(k * 3) * 2) * s], { cast: true }); };
    for (const [x, y, s] of [[-14, 18, 1.2], [9, 22, 1.4], [20, 14, 1.1], [-24, 30, 1.5], [2, 40, 1.6], [-8, 46, 1.3], [26, 36, 1.4]]) oak(x, y, s);
    for (let k = 0; k < 40; k++) { const x = -40 + k * 2; M(new THREE.IcosahedronGeometry(1.1 + hash(k) * .5, 1), mat.cloth(['#3a5428', '#46622e'][k % 2]), 'hedgerow', 'foliage', [x, 16 + hash(k + 50) * 1.5, 2.3], { scale: [1.3, 1, .9], cast: false }); }
    for (let k = 0; k < 4; k++) BOX('gate_rail', 'wood', mat.wood('#8a7a62', 1), 3.2, .08, .1, [12, 15.6, 1.9 + k * .3]); for (const gx of [10.4, 13.6]) BOX('gate_post', 'wood', mat.wood('#5a4a3a', 1), .2, .2, 1.6, [gx, 15.6, 1.5]);
    gulls(0, 30, 16, 5);
    const sun = spot('#fff2d8', 3, [-14, -10, 18], [0, 4, 0], { angle: .6, shadow: true, dist: 60 });
    anchor('sieve', [sx, sy, .8]); anchor('face', [0, 10.4, 1.0]); anchor('heap', [-3.6, 6.2, .8]); anchor('pit', [0, 3, 0]);
  };


  // L12 GEOLOGICAL SOCIETY MEETING ROOM (Burlington House, 18 Dec 1912): tiered benches, a lectern, the lantern screen with the skull slide, gas chandeliers
  L.geosoc = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -6, y1 = D - 1, H = 6.2;
    room(x0, x1, y0, y1, H, { floor: mat.wood('#4a3220', 1.4), wall: mat.plaster('#7a3a30'), back: mat.plaster('#6e342c'), ceil: mat.spaint('#efe4c8', .9) });
    // dado and pilasters with gilt capitals
    pbox('dado', W, .1, 1.1, [0, y1 - .06, 0]); for (const s of [-1, 1]) pbox('dado', .1, y1 - y0, 1.1, [s * (W / 2 - .06), (y0 + y1) / 2, 0]); flush('dado', mat.wood('#3a2416', 1.2), 'oak_dado', 'wood');
    for (const px of [-5.2, -2.6, 2.6, 5.2]) { BOX('pilaster', 'stone', mat.plaster('#cfc2a4'), .4, .2, H - .6, [px, y1 - .12, 0]); BOX('pilaster_capital_gilt', 'metal', mat.gold(), .55, .26, .25, [px, y1 - .14, H - .6]); }
    BOX('cornice', 'stone', mat.plaster('#d8ccb0'), W, .4, .3, [0, y1 - .2, H - .35]);
    // lantern screen with the 1912 slide (a sketch of the reconstructed skull), blackboard with chalk notes
    M(new THREE.PlaneGeometry(2.6, 2.0), mat.tex('lantern_slide', 512, 400, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * .6); gr.addColorStop(0, '#f8f0d8'); gr.addColorStop(1, '#a89878'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2a2014'; g.lineWidth = 5; g.beginPath(); g.ellipse(w * .5, h * .42, 140, 110, 0, Math.PI * .95, Math.PI * 2.05); g.stroke(); g.beginPath(); g.moveTo(w * .23, h * .45); g.quadraticCurveTo(w * .25, h * .7, w * .38, h * .72); g.lineTo(w * .62, h * .74); g.quadraticCurveTo(w * .75, h * .7, w * .77, h * .45); g.stroke();
      g.fillStyle = '#3a2a1a'; g.beginPath(); g.ellipse(w * .44, h * .5, 22, 14, 0, 0, 7); g.ellipse(w * .58, h * .5, 22, 14, 0, 0, 7); g.fill(); g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(w * (.4 + k * .04), h * .72); g.lineTo(w * (.4 + k * .04), h * .79); g.stroke(); }
      g.font = 'italic 22px Georgia, serif'; g.fillStyle = '#2a2014'; g.textAlign = 'center'; g.fillText('Fig. 1', w / 2, h * .93); }, { rough: .9 }), 'lantern_screen_slide', 'set', [1.6, y1 - .3, 3.4], { ry: Math.PI, cast: false });
    BOX('screen_frame', 'wood', mat.wood('#2a1a10'), 2.8, .06, .08, [1.6, y1 - .26, 2.36]); BOX('screen_frame', 'wood', mat.wood('#2a1a10'), 2.8, .06, .08, [1.6, y1 - .26, 4.38]);
    BOX('blackboard', 'set', mat.tex('chalk', 512, 256, (g, w, h) => { g.fillStyle = '#1e2420'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(230,230,220,.75)'; g.lineWidth = 2.5; g.font = '26px Georgia, serif'; g.fillStyle = 'rgba(230,230,220,.8)';
      g.fillText('Eoanthropus dawsoni', 30, 50); for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(30, 90 + r * 36); for (let x = 30; x < 300; x += 8) g.lineTo(x, 90 + r * 36 + Math.sin(x * .3 + r) * 3); g.stroke(); }
      g.beginPath(); g.ellipse(400, 120, 60, 48, 0, Math.PI, Math.PI * 2.1); g.stroke(); g.beginPath(); g.moveTo(345, 130); g.quadraticCurveTo(350, 190, 400, 195); g.quadraticCurveTo(450, 190, 458, 130); g.stroke(); }), 2.0, .08, 1.2, [-2.2, y1 - .12, 1.5]);
    BOX('chalk_ledge', 'wood', mat.wood('#3a2416'), 2.0, .14, .04, [-2.2, y1 - .2, 1.46]);
    // the lectern (feature) on a low dais, a table with specimens under a cloth, a water carafe
    BOX('dais', 'wood', mat.wood('#3a2416', 1.2), 7, 2.2, .25, [0, y1 - 1.6, 0]);
    BOX('lectern_body', 'wood', mat.wood('#4a2e1a', 1.2), .7, .5, 1.05, [.6, 2.4, .25]); BOX('lectern_top', 'wood', mat.wood('#5a3a22', 1.2), .8, .6, .05, [.6, 2.35, 1.3], { rx: -.25 });
    BOX('lecture_notes', 'set', mat.paint('#efe6cc'), .32, .24, .01, [.6, 2.32, 1.35], { rx: -.25 }); BOX('lectern_lamp_brass', 'metal', mat.brass(), .04, .04, .3, [.92, 2.5, 1.3]);
    BOX('specimen_table', 'wood', mat.wood('#4a2e1a', 1.2), 2.0, .8, .9, [-1.6, 2.6, .25]); M(new THREE.PlaneGeometry(2.1, .9), mat.cloth('#1e2a22'), 'table_baize', 'cloth', [-1.6, 2.6, 1.16], { rx: -Math.PI / 2, cast: false });
    CYL('skull_stand_wood', 'wood', mat.wood('#3a2416', 1), .08, .1, [-1.9, 2.6, 1.16], { r2: .06 }); skull(-1.9, 2.6, 1.26, 1.4, { name: 'piltdown_reconstruction', ry: .4 });
    for (let k = 0; k < 4; k++) M(new THREE.DodecahedronGeometry(.03 + hash(k + 70) * .02, 0), mat.spaint('#5a3a22', .6), 'bone_fragment', 'set', [-1.2 + k * .12, 2.5 + hash(k) * .2, 1.19]);
    CYL('carafe_glass', 'glass', mat.glass('#d8e8f0', .4), .06, .24, [-.8, 2.8, 1.16], { r2: .03 }); CYL('tumbler_glass', 'glass', mat.glass('#d8e8f0', .4), .035, .09, [-.65, 2.75, 1.16]);
    // tiered benches stepping up both side walls, facing the dais; the members' frock coats suggested by dark cloth cushions
    for (const s of [-1, 1]) for (let t = 0; t < 3; t++) { const tx = s * (W / 2 - .7 - t * 1.1), th = .2 + (2 - t) * .4; pbox('tier', 1.1, 6, th, [tx, -1.5, 0]); pbox('bench_seat', .45, 6, .06, [tx, -1.5, th + .02]); pbox('bench_back', .06, 6, .45, [tx + s * .5, -1.5, th]); }
    flush('tier', mat.wood('#3a2416', 1.2), 'tiered_platform', 'wood'); flush('bench_seat', mat.cloth('#5a1e1a'), 'bench_seat_leather', 'cloth'); flush('bench_back', mat.wood('#4a2e1a', 1.2), 'bench_back', 'wood');
    // gilt-framed portraits (anonymous past presidents) and a large coloured geological map on the left wall
    for (const [px, pz] of [[-4.2, 3.4], [4.2, 3.4], [-4.2, 5.0], [4.2, 5.0]]) { BOX('portrait_frame_gilt', 'metal', mat.gold(), .9, .06, 1.1, [px, y1 - .1, pz - .55]); M(new THREE.PlaneGeometry(.74, .94), mat.tex('portrait' + px + pz, 96, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .4, 5, w / 2, h * .5, h * .7); gr.addColorStop(0, '#5a4a36'); gr.addColorStop(1, '#1a140e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c8a888'; g.beginPath(); g.ellipse(w / 2, h * .38, 16, 20, 0, 0, 7); g.fill(); g.fillStyle = '#d8d0c0'; g.beginPath(); g.ellipse(w / 2, h * .48, 14, 8 + hash(px * pz) * 6, 0, 0, Math.PI); g.fill(); g.fillStyle = '#141010'; g.fillRect(w * .2, h * .6, w * .6, h * .4); }), 'portrait_canvas', 'set', [px, y1 - .14, pz], { ry: Math.PI, cast: false }); }
    M(new THREE.PlaneGeometry(3.4, 2.4), mat.tex('geomap', 512, 360, (g, w, h) => { g.fillStyle = '#e8dcbc'; g.fillRect(0, 0, w, h); const cs = ['#c8a050', '#8ab060', '#d87a4a', '#7a9ac8', '#b87ab0', '#e0c878', '#9a6a4a'];
      for (let k = 0; k < 40; k++) { g.fillStyle = cs[k % cs.length]; g.globalAlpha = .75; g.beginPath(); let x = 60 + hash(k) * 380, y = 40 + hash(k + 3) * 280; g.moveTo(x, y); for (let j = 0; j < 7; j++) g.lineTo(x + (hash(k * 7 + j) - .5) * 160, y + (hash(k * 5 + j) - .3) * 120); g.closePath(); g.fill(); }
      g.globalAlpha = 1; g.strokeStyle = '#3a3a5a'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#2a2a3a'; g.font = 'bold 20px Georgia, serif'; g.fillText('GEOLOGICAL MAP', 20, 30); }), 'geological_map', 'set', [x0 + .05, 4.0, 3.6], { ry: Math.PI / 2, cast: false });
    // gas chandeliers: brass rings of glowing mantles; the lantern projector's beam from behind camera to the screen
    for (const cy of [0, 4.2]) { pcyl('chand', .015, 1.2, [0, cy, H - 1.2], { seg: 4 }); put('chand_ring', new THREE.TorusGeometry(.6, .025, 6, 32), [0, cy, H - 1.25], { rx: Math.PI / 2 }); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; put('mantle', new THREE.SphereGeometry(.07, 10, 8), [Math.cos(a) * .6, cy + Math.sin(a) * .6, H - 1.15]); } }
    flush('chand', mat.brass(), 'chandelier_rod', 'metal', { cast: false }); flush('chand_ring', mat.brass(), 'chandelier_ring_brass', 'metal', { cast: false }); flush('mantle', mat.glow('#ffd890'), 'gas_mantle_lamp', 'lamp', { cast: false });
    const g1 = light('#ffc680', 2.2, 10, [0, 0, H - 1.4], { shadow: true }), g2 = light('#ffc680', 1.6, 9, [0, 4.2, H - 1.4]); anims.push(lt => { const f = .95 + .05 * Math.sin(lt * 6.1) * Math.sin(lt * 2.3); g1.intensity = 2.2 * f; g2.intensity = 1.6 * f; });
    const beam = M(new THREE.ConeGeometry(1.3, 10, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide }), 'projector_beam', 'lamp', [1.6, y1 - 5.3, 3.4], { rx: Math.PI / 2, cast: false });
    spot('#fff0d0', 4, [1.6, -6, 3.6], [1.6, y1, 3.4], { angle: .2, dist: 20 });
    anchor('lectern', [.6, 2.4, 1.3]); anchor('screen', [1.6, y1 - .3, 3.4]); anchor('table', [-1.6, 2.6, 1.2]); anchor('benches', [-(W / 2 - 2), -1, 1]);
  };

  // L13 MUSEUM GALLERY (Natural History Museum, South Kensington): Waterhouse terracotta arcades, a glazed case with the skull, a label, rope barrier
  L.gallery = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -6, y1 = D - 2, H = 8;
    const terra = mat.tex('terracotta', 256, 256, (g, w, h) => { g.fillStyle = '#c8a888'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) { g.fillStyle = r % 2 ? '#a8b4c0' : '#c4a282'; g.fillRect(0, r * 32, w, r % 2 ? 10 : 32); g.fillStyle = 'rgba(60,40,30,.25)'; g.fillRect(0, r * 32, w, 2); }
      for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${hash(k) > .5 ? '255,240,220' : '80,60,40'},.12)`; g.fillRect(hash(k + 1) * w, hash(k + 2) * h, 2, 2); } }, { repeat: [2, 2], rough: .8 });
    const floor = mat.tex('mosaic', 256, 256, (g, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#8a6a4a' : '#d8ccb0'; if ((i % 8 === 0) || (j % 8 === 0)) g.fillStyle = '#4a2e22'; g.fillRect(i * 16, j * 16, 16, 16); } }, { repeat: [6, 6], rough: .4 });
    room(x0, x1, y0, y1, H, { floor, wall: terra, back: terra, ceil: mat.spaint('#ece8dc', .9) });
    // Romanesque arcade on the back wall: piers with banded shafts, round arches, blue-grey bands; high windows above
    for (let k = -2; k <= 2; k++) { const ax = k * 2.4; BOX('pier_terracotta', 'stone', terra, .5, .5, 4.2, [ax - 1.2, y1 - .3, 0]); CYL('shaft_blue_grey', 'stone', mat.stone('#8a96a2', .5), .1, 4.0, [ax - 1.2, y1 - .6, 0]);
      M(new THREE.TorusGeometry(.95, .18, 8, 24, Math.PI), terra, 'round_arch', 'stone', [ax, y1 - .3, 4.2], { rx: Math.PI / 2 });
      M(new THREE.PlaneGeometry(1.0, 1.9), mat.glow('#c8d8e8'), 'high_window_lamp', 'lamp', [ax, y1 - .08, 6.2], { ry: Math.PI, cast: false }); M(new THREE.CircleGeometry(.5, 16, 0, Math.PI), mat.glow('#c8d8e8'), 'window_head_lamp', 'lamp', [ax, y1 - .08, 7.15], { ry: Math.PI, cast: false });
      M(new THREE.PlaneGeometry(1.9, 3.8), mat.paint('#3a3028'), 'arch_recess_shadow', 'set', [ax, y1 - .05, 2.1], { ry: Math.PI, cast: false }); }
    BOX('pier_terracotta', 'stone', terra, .5, .5, 4.2, [6 - 1.2 + 2.4 - .2, y1 - .3, 0]);
    BOX('string_course', 'stone', mat.stone('#8a96a2', .5), W, .4, .25, [0, y1 - .25, 5.1]);
    // a carved fossil frieze tile band (animals in relief: simple silhouettes)
    M(new THREE.PlaneGeometry(W, .6), mat.tex('frieze', 1024, 64, (g, w, h) => { g.fillStyle = '#b89878'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a6a50'; for (let k = 0; k < 12; k++) { const x = 40 + k * 84; g.beginPath(); g.ellipse(x, 36, 26, 12, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 22, 32); g.lineTo(x + 40, 20); g.lineTo(x + 36, 34); g.fill(); g.fillRect(x - 16, 44, 4, 14); g.fillRect(x + 10, 44, 4, 14); } }), 'fossil_frieze', 'set', [0, y1 - .52, 4.75], { ry: Math.PI, cast: false });
    // the display case (feature): mahogany plinth, glass box, the reconstruction and fragments on a cloth, label card
    const cx = .8, cy = 2.6; BOX('case_plinth', 'wood', mat.wood('#4a2216', 1.3), 1.3, .9, .95, [cx, cy, 0]); BOX('case_base_moulding', 'wood', mat.wood('#3a1a10', 1), 1.4, 1.0, .1, [cx, cy, 0]);
    M(new THREE.PlaneGeometry(1.2, .8), mat.cloth('#3a2a4a'), 'case_cloth', 'cloth', [cx, cy, .955], { rx: -Math.PI / 2, cast: false });
    skull(cx - .1, cy, .96, 1.9, { name: 'piltdown_skull_exhibit', ry: -.4 }); for (let k = 0; k < 3; k++) M(new THREE.DodecahedronGeometry(.035, 0), mat.spaint('#5a3a22', .6), 'bone_fragment', 'set', [cx + .3 + k * .1, cy + .2, .98]);
    BOX('case_glass', 'glass', mat.glass('#d0dce4', .16), 1.24, .84, .7, [cx, cy, .96], { cast: false }); for (const [dx, dy] of [[-.62, -.42], [.62, -.42], [-.62, .42], [.62, .42]]) pbox('case_edge', .025, .025, .7, [cx + dx, cy + dy, .96]); pbox('case_edge', 1.26, .86, .03, [cx, cy, 1.66]); flush('case_edge', mat.brass(), 'case_edge_brass', 'metal');
    sign('EOANTHROPUS DAWSONI|Piltdown, Sussex', .42, .16, [cx + .35, cy - .38, 1.0], { bg: '#efe6cc', fg: '#2a2014', size: .26, name: 'exhibit_label' }).rotation.x = -.6;
    // rope barrier on brass posts, other cases with fossil blocks and skulls, a big slab with a fossil skeleton on the left wall, a bench
    for (const px of [-.6, .3, 1.3, 2.2]) { CYL('barrier_post_brass', 'metal', mat.brass(), .035, .9, [px, cy - 1.0, 0]); CYL('barrier_post_foot', 'metal', mat.brass(), .14, .04, [px, cy - 1.0, 0]); }
    tube('barrier_rope', 'cloth', mat.cloth('#7a1a1a'), [[-.6, cy - 1, .86], [-.15, cy - 1, .72], [.3, cy - 1, .86], [.8, cy - 1, .72], [1.3, cy - 1, .86], [1.75, cy - 1, .72], [2.2, cy - 1, .86]], .02);
    for (const [kx, ky] of [[-3.4, 4.6], [4.0, 4.4], [-4.2, 1.0]]) { BOX('side_case_plinth', 'wood', mat.wood('#4a2216', 1.3), 1.6, .8, .85, [kx, ky, 0]); BOX('side_case_glass', 'glass', mat.glass('#d0dce4', .16), 1.5, .7, .9, [kx, ky, .85], { cast: false }); shelfSkulls(kx - .55, ky, .87, 4, .36); }
    BOX('fossil_slab', 'stone', mat.tex('slab', 256, 512, (g, w, h) => { g.fillStyle = '#9a8a72'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3a2a'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 24; k++) { const y = 60 + k * 16; g.moveTo(w / 2 - 50 + k, y); g.lineTo(w / 2 + 50 - k, y); } g.stroke(); g.beginPath(); g.moveTo(w / 2, 40); g.bezierCurveTo(w * .7, 200, w * .3, 340, w / 2, 480); g.stroke(); g.beginPath(); g.ellipse(w / 2, 40, 30, 22, 0, 0, 7); g.stroke(); }), .2, 1.8, 3.2, [x0 + .12, 1.5, .6]);
    BOX('museum_bench', 'wood', mat.wood('#3a2416', 1.2), 1.8, .45, .45, [3.6, .4, 0]);
    // cool daylight from the high windows, warm pendant globes
    spot('#dfe8f4', 7, [0, y1 + 4, 9], [cx, cy, .9], { angle: .55, shadow: true, dist: 22 }); light('#c8d8ea', 1.4, 16, [0, 2, 6.5]);
    for (const [lx, ly] of [[-2.4, 1.5], [2.4, 1.5], [0, 5.2]]) { pcyl('pend', .012, 2.5, [lx, ly, H - 2.5], { seg: 4 }); put('globe', new THREE.SphereGeometry(.2, 14, 10), [lx, ly, H - 2.6]); } flush('pend', mat.brass(), 'pendant_rod', 'metal', { cast: false }); flush('globe', mat.glow('#fff0c8'), 'pendant_globe_lamp', 'lamp', { cast: false });
    light('#ffe0b0', 1.2, 9, [0, 2.5, H - 2.8]);
    anchor('display_case', [cx, cy, 1.3]); anchor('arcade', [0, y1 - .5, 3]); anchor('label', [cx + .35, cy - .38, 1.0]); anchor('slab', [x0 + .2, 1.5, 2.2]);
  };

  // L14 CHEMISTRY LAB (London, 1949-53): fluorine and nitrogen tests on the bones, fume cupboard, glassware, bunsen flames, fluorescent tubes; a file and a lens over the teeth
  L.lab1953 = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -5, y1 = D - 1.2, H = 3.6;
    const tiles = mat.tex('labtile', 256, 256, (g, w, h) => { g.fillStyle = '#d8dcd0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8ac a0'.replace(' ', ''); g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }, { repeat: [3, 1.5], rough: .3 });
    room(x0, x1, y0, y1, H, { floor: mat.tex('lino', 128, 128, (g, w, h) => { g.fillStyle = '#4a4a3e'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a5a4a'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); }, { repeat: [10, 10], rough: .5 }), wall: mat.spaint('#a8c8b8', .8), back: tiles, ceil: mat.spaint('#e6e6de', .9) });   // smooth painted ceiling (post-war), not cracked plaster
    // fume cupboard (feature) at the back: wooden carcass, glass sash, flasks inside, extract duct
    const fx = .8, fy = y1 - .55; BOX('fume_cupboard_body', 'wood', mat.wood('#5a4a32', 1), 1.8, .9, 2.4, [fx, fy, 0]); BOX('fume_cupboard_worktop', 'stone', mat.stone('#1e2020', .3), 1.7, .8, .05, [fx, fy - .02, .9]);
    M(new THREE.PlaneGeometry(1.6, 1.0), mat.glass('#d0e0e0', .2), 'fume_sash_glass', 'glass', [fx, fy - .46, 1.5], { cast: false }); BOX('sash_rail', 'wood', mat.wood('#3a2a1a'), 1.7, .05, .06, [fx, fy - .47, 1.0]);
    M(new THREE.PlaneGeometry(1.6, 1.3), mat.paint('#2a2e2c'), 'fume_cupboard_interior', 'set', [fx, fy + .2, 1.55], { ry: Math.PI, cast: false });
    CYL('extract_duct', 'metal', mat.steel('#8a8e8a', .5), .18, H - 2.4, [fx, fy + .1, 2.4]);
    light('#e8f0f0', .8, 3, [fx, fy - .1, 2.0]);
    // long bench with a black top: glassware, bunsen burners (blue flames), retort stands, test-tube rack, analytical balance, the jaw and teeth under a lens with a file
    const by = 3.0;   // bench set back so the cast stands in front of it BOX('bench_carcass', 'wood', mat.wood('#6a5232', 1), 5.2, .9, .88, [-.4, by, 0]); BOX('bench_top_black', 'stone', mat.stone('#1a1c1c', .25), 5.4, 1.0, .06, [-.4, by, .88]);
    for (let k = 0; k < 6; k++) BOX('drawer_front', 'wood', mat.wood('#7a6040', 1), .78, .02, .3, [-2.7 + k * .88, by - .46, .5]); 
    const T = .94, glass = mat.glass('#e0eef0', .35);
    for (const [gx, gy, r] of [[-2.6, by + .2, .09], [-2.3, by + .25, .07], [1.8, by + .2, .1]]) { M(new THREE.SphereGeometry(r, 16, 12), glass, 'round_flask', 'glass', [gx, gy, T + r], { cast: false }); CYL('flask_neck', 'glass', glass, .02, .14, [gx, gy, T + r * 1.8], { cast: false }); }
    for (const [gx, gy] of [[-1.9, by + .1], [1.4, by + .3]]) { CYL('conical_flask', 'glass', glass, .09, .2, [gx, gy, T], { r2: .025, cast: false }); CYL('flask_liquid', 'glass', mat.glass('#9ac8b8', .6), .075, .06, [gx, gy, T + .005], { r2: .06, cast: false }); }
    for (let k = 0; k < 4; k++) CYL('beaker', 'glass', glass, .05, .12, [-.9 + k * .14, by + .3, T], { open: true, cast: false });
    BOX('test_tube_rack', 'wood', mat.wood('#8a6a42'), .42, .12, .1, [-1.2, by - .15, T]); for (let k = 0; k < 6; k++) CYL('test_tube', 'glass', mat.glass(k % 2 ? '#e0eef0' : '#c8e0c0', .45), .013, .16, [-1.38 + k * .07, by - .15, T + .02], { cast: false });
    for (const [bx, byy] of [[-2.0, by - .2], [1.0, by - .1]]) { CYL('bunsen_base', 'metal', mat.iron('#2a2a2a'), .06, .02, [bx, byy, T]); CYL('bunsen_tube_brass', 'metal', mat.brass(), .012, .14, [bx, byy, T + .02]); const fl = M(new THREE.ConeGeometry(.018, .09, 10), mat.glow('#6a9aff'), 'bunsen_flame', 'lamp', [bx, byy, T + .2], { cast: false });
      const fll = light('#7aa0ff', .4, 1.6, [bx, byy, T + .25]); anims.push(lt => { const f = .9 + .1 * Math.sin(lt * 23 + bx); fl.scale.set(1, f, 1); fll.intensity = .4 * f; });
      tube('rubber_hose', 'cloth', mat.paint('#a84a2a'), [[bx, byy, T + .03], [bx - .1, byy + .15, T + .02], [bx - .2, byy + .42, T + .04]], .008); }
    for (const rx of [-2.3, 1.8]) { CYL('retort_stand_rod', 'metal', mat.steel('#9a9e9a', .4), .008, .7, [rx + .15, by + .35, T]); BOX('retort_base', 'metal', mat.iron('#2a2a2a'), .2, .12, .02, [rx + .15, by + .35, T]); CYL('retort_ring', 'metal', mat.steel('#9a9e9a', .4), .07, .01, [rx, by + .3, T + .4], { open: true }); }
    BOX('balance_case_frame', 'wood', mat.wood('#4a3020', 1), .5, .3, .04, [2.4, by + .25, T]); BOX('balance_case_glass', 'glass', mat.glass('#d0e0e0', .2), .5, .3, .4, [2.4, by + .25, T + .04], { cast: false }); BOX('balance_beam_brass', 'metal', mat.brass(), .3, .01, .01, [2.4, by + .25, T + .3]);
    // the specimen: a dark stained jaw on a white enamel tray, a lens on a stand, a steel file
    BOX('enamel_tray', 'set', mat.spaint('#f0f0ea', .3), .5, .34, .03, [.1, by - .35, T]);
    const jaw = M(new THREE.TorusGeometry(.09, .022, 8, 20, Math.PI), mat.spaint('#5a3a22', .55), 'jaw_mandible_orangutan', 'set', [.1, by - .32, T + .055], { rx: -Math.PI / 2, rz: Math.PI, scale: [1, 1.35, 1] });
    for (let k = 0; k < 6; k++) { const a = Math.PI * (k + .5) / 6; M(new THREE.BoxGeometry(.017, .017, .02), mat.spaint('#9a7a52', .5), 'jaw_tooth_filed', 'set', [.1 + Math.cos(a) * .09, by - .32 + Math.sin(a) * .12, T + .07]); }
    CYL('lens_stand_rod', 'metal', mat.steel('#9a9e9a', .4), .008, .3, [.45, by - .3, T]); CYL('lens_glass', 'glass', mat.glass('#d8e8f0', .45), .07, .008, [.25, by - .32, T + .28], { seg: 24, cast: false }); BOX('lens_arm', 'metal', mat.steel('#9a9e9a', .4), .2, .01, .01, [.35, by - .31, T + .28]);
    BOX('steel_file', 'metal', mat.steel('#7a7e82', .5), .22, .02, .008, [-.25, by - .3, T], { rz: .4 }); BOX('file_handle', 'wood', mat.wood('#6a4a2a'), .08, .025, .025, [-.38, by - .36, T], { rz: .4 });
    BOX('lab_notebook', 'set', mat.tex('labbook', 256, 160, (g, w, h) => { g.fillStyle = '#f2eedc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9ab0c8'; for (let r = 0; r < 14; r++) { g.beginPath(); g.moveTo(0, 10 + r * 11); g.lineTo(w, 10 + r * 11); g.stroke(); } g.fillStyle = '#1a2a4a'; g.font = '10px monospace'; ['F  %', '0.01', '0.03', '0.02', '1.9 ?'].forEach((s, i) => g.fillText(s, 140, 20 + i * 22)); g.strokeStyle = '#1a2a4a'; for (let r = 0; r < 9; r++) { g.beginPath(); g.moveTo(10, 20 + r * 11); g.lineTo(10 + 60 + hash(r) * 50, 20 + r * 11); g.stroke(); } }), .36, .24, .01, [-.6, by + .05, T]);
    // reagent shelves on the back wall (brown and clear bottles), a sink with a swan-neck tap, a wall chart, a north window
    for (let s = 0; s < 3; s++) { pbox('reagent_shelf', 3.0, .25, .03, [-2.4, y1 - .15, 1.3 + s * .45]); for (let k = 0; k < 12; k++) { const v = hash(k + s * 13); CYL('reagent_bottle', 'glass', mat.glass(v > .5 ? '#6a3a1a' : '#d8e4e0', v > .5 ? .8 : .4), .045, .16 + v * .06, [-3.7 + k * .22, y1 - .15, 1.33 + s * .45], { cast: false }); } }
    flush('reagent_shelf', mat.wood('#6a5232'), 'reagent_shelf', 'wood');
    BOX('sink_ceramic', 'stone', mat.spaint('#e8e8e0', .3), .6, .45, .2, [2.9, by, .74]); tube('swan_neck_tap', 'metal', mat.steel('#c0c4c8', .25), [[2.9, by + .2, .94], [2.9, by + .2, 1.25], [2.9, by + .05, 1.3], [2.9, by - .02, 1.18]], .012);
    M(new THREE.PlaneGeometry(1.0, 1.3), mat.tex('chart', 192, 256, (g, w, h) => { g.fillStyle = '#efe8d4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = 'bold 14px sans-serif'; g.fillText('PERIODIC TABLE', 30, 22); for (let i = 0; i < 18; i++) for (let j = 0; j < 7; j++) if (j > 0 || i === 0 || i === 17) { g.fillStyle = ['#c8d8a0', '#e8c8a0', '#a8c8d8'][(i + j) % 3]; g.fillRect(8 + i * 10, 40 + j * 24, 9, 22); } }), 'wall_chart', 'set', [x0 + .05, 1.2, 1.9], { ry: Math.PI / 2, cast: false });
    for (let k = 0; k < 2; k++) { const wy = -.5 + k * 2.6; M(new THREE.PlaneGeometry(1.4, 1.6), mat.glow('#dce8f0'), 'north_window_lamp', 'lamp', [x1 - .03, wy, 1.9], { ry: -Math.PI / 2, cast: false }); for (let j = 1; j < 4; j++) pbox('glazing_bar', .04, 1.4, .04, [x1 - .06, wy, 1.1 + j * .4]); }
    flush('glazing_bar', mat.paint('#e8e8e0'), 'window_glazing_bar', 'metal');
    spot('#e4ecf4', 6, [x1 + 2, 1.5, 3.4], [-.3, by, .9], { angle: .6, shadow: true, dist: 14 });
    // fluorescent tube fittings (the post-war look): white diffusers on chains, cool even light
    for (const [lx, ly] of [[-1.6, 1.0], [1.6, 1.0], [-1.6, 4.0], [1.6, 4.0]]) { BOX('tube_fitting', 'metal', mat.spaint('#e8e8e4', .4), 1.3, .16, .06, [lx, ly, H - .45]); M(new THREE.BoxGeometry(1.2, .03, .08), mat.glow('#f0f6ff'), 'fluorescent_tube_lamp', 'lamp', [lx, ly, H - .47], { cast: false }); for (const s of [-.5, .5]) pcyl('chain', .006, .4, [lx + s, ly, H - .4], { seg: 4 }); }
    flush('chain', mat.steel('#9a9e9a', .4), 'fitting_chain', 'metal', { cast: false });
    for (const ly of [1.0, 4.0]) light('#eef4ff', 1.6, 9, [0, ly, H - .7], { shadow: ly === 1.0 });
    for (const st of [[-.8, y1 - 1.2], [3.4, y1 - 1.6]]) { CYL('lab_stool_seat', 'wood', mat.wood('#6a5232'), .18, .05, [st[0], st[1], .7]); for (let k = 0; k < 3; k++) { const a = k * 2.1; strut('stool_leg', [st[0] + Math.cos(a) * .2, st[1] + Math.sin(a) * .2, 0], [st[0] + Math.cos(a) * .1, st[1] + Math.sin(a) * .1, .7], .015); } }
    flush('stool_leg', mat.steel('#8a8e8a', .4), 'stool_leg_steel', 'metal');
    anchor('fume_cupboard', [fx, fy - .4, 1.4]); anchor('specimen', [.1, by - .32, T + .1]); anchor('bench', [-.4, by, 1.0]); anchor('window', [x1 - .1, 1.0, 1.9]);
  };


  // L15 SUSSEX COUNTRYSIDE (Piltdown, 1912): a sunlit lane through patchwork fields, hedgerows, oaks, Barkham Manor's brick house, sheep
  L.sussex = () => {
    const fieldCols = ['#6aa83a', '#8cbc44', '#c8b850', '#5c9a34', '#a8c850', '#d8c060', '#78b040'];
    const patch = mat.tex('patchwork', 1024, 1024, (g, w, h) => { const n = 8; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = fieldCols[Math.floor(hash(i * 13 + j * 7) * fieldCols.length)];
      g.fillStyle = c; g.fillRect(i * w / n, j * h / n, w / n, h / n); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2; const vert = hash(i + j * 3) > .5;
      for (let k = 0; k < 14; k++) { g.beginPath(); if (vert) { g.moveTo(i * w / n + k * w / n / 14, j * h / n); g.lineTo(i * w / n + k * w / n / 14, (j + 1) * h / n); } else { g.moveTo(i * w / n, j * h / n + k * h / n / 14); g.lineTo((i + 1) * w / n, j * h / n + k * h / n / 14); } g.stroke(); }
      g.strokeStyle = '#2e5a1e'; g.lineWidth = 7; g.strokeRect(i * w / n, j * h / n, w / n, h / n); } }, { repeat: [1, 1], rough: .95 });
    BOX('patchwork_fields', 'ground', patch, 400, 400, .1, [0, 150, -.12], { cast: false });
    const grass = RL('grass', '#6aa83a', { normal: .6 }); BOX('verge_grass', 'ground', grass, 60, 70, .1, [0, 6, -.08], { cast: false });
    // the lane: pale chalky gravel winding away, with wheel ruts
    const lane = mat.tex('lane', 256, 512, (g, w, h) => { g.fillStyle = '#d8c8a0'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${hash(k) > .5 ? '250,240,215' : '120,100,70'},${.2 + hash(k + 1) * .3})`; g.fillRect(hash(k + 2) * w, hash(k + 3) * h, 2, 2); }
      g.fillStyle = 'rgba(110,90,60,.35)'; g.fillRect(w * .28, 0, 14, h); g.fillRect(w * .66, 0, 14, h); g.fillStyle = 'rgba(90,150,50,.6)'; g.fillRect(w * .46, 0, 12, h); }, { repeat: [1, 4], rough: .9 });
    const lanePts = []; for (let k = 0; k <= 12; k++) lanePts.push([Math.sin(k * .45) * 3.5 * (k / 12), -8 + k * 9, 0]);
    for (let k = 0; k < 12; k++) { const a = lanePts[k], b = lanePts[k + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); BOX('lane_gravel', 'ground', lane, 3.2, len + .4, .04, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -.04], { rz: -Math.atan2(b[0] - a[0], b[1] - a[1]), cast: false }); }
    // hedgerows along both sides of the lane, field gates, a fingerpost sign
    for (let k = 0; k < 26; k++) for (const s of [-1, 1]) { const y = -6 + k * 3.6, x = Math.sin(y / 9 * .45) * 3.5 * Math.min(1, (y + 8) / 108) + s * (3.2 + hash(k * 3 + s) * .4);
      if ((s === -1 && k === 4) || k < 3) continue;   // the stage (y < 5) stays open: a hedge there fills a medium shot M(new THREE.IcosahedronGeometry(1.0 + hash(k + s * 9) * .35, 1), mat.cloth(['#3e7a2a', '#4a8a30', '#36702a'][k % 3]), 'hedgerow', 'foliage', [x, y, .7], { scale: [1.3, 1.6, 1.0], cast: k < 8 });
      if (k % 5 === 2) M(new THREE.IcosahedronGeometry(.25, 0), mat.cloth('#f2f0e6'), 'hawthorn_blossom', 'foliage', [x - s * .5, y, 1.5], { cast: false }); }
    for (let k = 0; k < 5; k++) BOX('gate_rail', 'wood', mat.wood('#d8d0c0', 1), .08, 2.6, .1, [-3.4, 9.0, .3 + k * .25]); for (const gy of [7.7, 10.3]) BOX('gate_post', 'wood', mat.wood('#6a5a44', 1), .2, .2, 1.5, [-3.4, gy, 0]);
    CYL('fingerpost', 'wood', mat.paint('#f2efe4'), .06, 2.4, [2.6, 3.2, 0]);
    for (const [txt, rz, dz] of [['PILTDOWN 1', .3, 2.1], ['UCKFIELD 2½', -2.6, 1.8]]) sign(txt, .9, .2, [2.6, 3.17, dz], { bg: '#f2efe4', fg: '#1a1a1a', size: .55, name: 'fingerpost_arm' }).rotation.y = rz;
    // Barkham Manor: red brick, tile roof, tall chimneys, white sash windows; the farm's oast house with its white cowl (a Sussex landmark)
    const brick = RL('brick', '#a8483a', { normal: .7 });
    const mx = 9, my = 22; BOX('manor_walls', 'brick', brick, 12, 6, 6, [mx, my, 0]);
    M(new THREE.CylinderGeometry(.01, 4.6, 3.6, 4, 1), mat.spaint('#8a3a2a', .8), 'manor_roof_tiles', 'set', [mx, my, 7.8], { ry: Math.PI / 4, scale: [1.85, 1, 1.0] });
    for (const cx of [-4.2, 0, 4.2]) BOX('manor_chimney', 'brick', brick, .8, .8, 3.0, [mx + cx, my, 7.2]);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { const wx = mx - 4.4 + c * 2.2, wz = 1.2 + r * 2.6; BOX('sash_frame', 'set', mat.paint('#f2efe4'), 1.1, .1, 1.6, [wx, my - 3.04, wz]); M(new THREE.PlaneGeometry(.9, 1.4), mat.glass('#5a7a9a', .85), 'sash_glass', 'glass', [wx, my - 3.1, wz + .8], { ry: Math.PI, cast: false }); }
    BOX('manor_door', 'wood', mat.paint('#2a4a2e'), 1.2, .12, 2.2, [mx, my - 3.05, 0]);
    const ox = -10, oy = 26; CYL('oast_kiln_brick', 'brick', brick, 3, 6, [ox, oy, 0]); M(new THREE.ConeGeometry(3.2, 4.2, 24), mat.spaint('#7a3428', .8), 'oast_roof', 'set', [ox, oy, 8.1]); M(new THREE.ConeGeometry(.6, 1.6, 12), mat.spaint('#f4f2ea', .5), 'oast_white_cowl', 'set', [ox, oy, 10.6], { rz: .3 });
    BOX('oast_barn', 'wood', mat.wood('#3a2a1e', 1.2), 9, 5, 5, [ox + 6, oy + 1, 0]); BOX('barn_roof', 'set', mat.spaint('#7a3428', .8), 9.6, 5.6, .3, [ox + 6, oy + 1, 5.0]);
    // oaks scattered across the fields, sheep grazing, rooks; the small gravel working by the drive (the find spot) with its spoil
    const oak = (x, y, s) => { CYL('oak_trunk', 'wood', mat.wood('#4a3a2a', 2), .35 * s, 5 * s, [x, y, 0], { r2: .25 * s }); for (let k = 0; k < 6; k++) M(new THREE.IcosahedronGeometry((1.8 + hash(k + x) * 1.2) * s, 1), mat.cloth(['#3e7a2a', '#4e8e30', '#2e6a24'][k % 3]), 'oak_crown', 'foliage', [x + (hash(k + y) - .5) * 3 * s, y + (hash(k * 2 + x) - .5) * 3 * s, (4.6 + hash(k * 3) * 2) * s], { cast: true }); };
    for (const [x, y, s] of [[-9, 12, 1.1], [14, 9, 1.0], [-18, 30, 1.4], [20, 34, 1.3], [-4, 44, 1.5], [26, 18, 1.2], [-26, 16, 1.3], [8, 60, 1.6], [-30, 60, 1.5]]) oak(x, y, s);
    for (let k = 0; k < 14; k++) { const x = 8 + hash(k) * 18, y = 30 + hash(k + 20) * 20; M(new THREE.SphereGeometry(.5, 10, 8), mat.cloth('#f2efe4'), 'sheep_fleece', 'set', [x, y, .55], { scale: [1.4, 1, .9] }); M(new THREE.SphereGeometry(.2, 8, 6), mat.paint('#1e1e1e'), 'sheep_head', 'set', [x + .65, y, .75]); }
    M(new THREE.CylinderGeometry(2.6, 3.0, .8, 18), mat.stone('#b8945a', .7), 'gravel_working', 'stone', [-6, 5.5, -.55]); M(new THREE.ConeGeometry(1.0, .7, 12), mat.stone('#c8a468', .7), 'spoil', 'stone', [-6.5, 8.0, .35]);
    gulls(0, 26, 18, 6);
    spot('#fff4dc', 4, [-18, -14, 24], [0, 8, 0], { angle: .7, shadow: true, dist: 80 });
    anchor('manor', [mx, my - 3, 2.5]); anchor('lane', [0, 12, 0]); anchor('oast', [ox, oy, 6]); anchor('pit', [-6, 5.5, .3]);
  };

  // L16 THE NATURAL HISTORY MUSEUM, SOUTH KENSINGTON (Waterhouse, 1881): the terracotta facade with blue-grey bands, twin towers, the great arched door, steps, railings, lawns
  L.nhm = () => {
    const terra = mat.tex('nhm_terra', 256, 256, (g, w, h) => { for (let r = 0; r < 8; r++) { g.fillStyle = r % 3 === 2 ? '#8a9cb0' : '#d8b48c'; g.fillRect(0, r * 32, w, 32); g.fillStyle = 'rgba(90,60,40,.25)'; g.fillRect(0, r * 32, w, 2); for (let c = 0; c < 8; c++) g.fillRect(c * 32 + (r % 2) * 16, r * 32, 2, 32); }
      for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(${hash(k) > .5 ? '255,240,220' : '120,80,50'},.12)`; g.fillRect(hash(k + 1) * w, hash(k + 2) * h, 3, 3); } }, { repeat: [6, 4], rough: .75 });
    const fy = 14, grass = RL('grass', '#5aa034', { normal: .5 });
    BOX('forecourt_paving', 'ground', mat.tex('paving', 256, 256, (g, w, h) => { g.fillStyle = '#c8c0b0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8a090'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, { repeat: [10, 10], rough: .7 }), 14, 40, .1, [0, -4, -.08], { cast: false });
    for (const s of [-1, 1]) BOX('lawn', 'ground', grass, 40, 40, .1, [s * 27, -4, -.06], { cast: false });
    BOX('road', 'ground', mat.paint('#5a5a5a'), 200, 10, .1, [0, -30, -.1], { cast: false });
    // the main block, twin towers with pyramid spires, the central arched entrance bay
    BOX('facade_main', 'stone', terra, 60, 6, 13, [0, fy + 3, 0]); BOX('facade_parapet', 'stone', mat.stone('#8a9cb0', .5), 60, 6.4, .5, [0, fy + 3, 13]);
    for (let k = 0; k < 14; k++) { const wx = -27 + k * 4.15; if (Math.abs(wx) < 6) continue; for (const wz of [3, 8]) { M(new THREE.PlaneGeometry(1.4, 2.4), mat.glass('#3a4a5a', .9), 'facade_window', 'glass', [wx, fy - .02, wz], { ry: Math.PI, cast: false }); M(new THREE.TorusGeometry(.7, .14, 6, 16, Math.PI), terra, 'window_arch', 'stone', [wx, fy - .05, wz + 1.2], { rx: Math.PI / 2 }); } }
    for (const tx of [-6.5, 6.5]) { BOX('tower', 'stone', terra, 5, 7, 26, [tx, fy + 2, 0]); M(new THREE.ConeGeometry(3.6, 8, 4), mat.spaint('#5a6a7a', .7), 'tower_spire', 'set', [tx, fy + 2, 30], { ry: Math.PI / 4 });
      for (const wz of [15, 20]) { M(new THREE.PlaneGeometry(1.2, 3), mat.glass('#3a4a5a', .9), 'tower_window', 'glass', [tx, fy - 1.52, wz], { ry: Math.PI, cast: false }); } }
    BOX('entrance_bay', 'stone', terra, 8, 2, 16, [0, fy - .6, 0]); BOX('entrance_gable', 'stone', mat.stone('#8a9cb0', .5), 8.4, 2.2, .6, [0, fy - .6, 16]);
    for (let k = 0; k < 4; k++) M(new THREE.TorusGeometry(2.6 - k * .35, .22, 8, 28, Math.PI), k % 2 ? mat.stone('#8a9cb0', .5) : terra, 'entrance_arch_order', 'stone', [0, fy - 1.62 + k * .25, 6.2], { rx: Math.PI / 2 });
    M(new THREE.PlaneGeometry(4.0, 6.2), mat.paint('#2a1e18'), 'entrance_doorway', 'set', [0, fy - 1.0, 3.1], { ry: Math.PI, cast: false }); M(new THREE.CircleGeometry(2.0, 24, 0, Math.PI), mat.glass('#3a4a5a', .9), 'entrance_fanlight', 'glass', [0, fy - 1.0, 6.2], { ry: Math.PI, cast: false });
    sign('NATURAL HISTORY MUSEUM', 6.4, .7, [0, fy - 1.72, 9.4], { bg: '#d8b48c', fg: '#3a2a1e', size: .5, name: 'museum_name_band' });
    for (let k = 0; k < 6; k++) BOX('entrance_steps', 'stone', mat.stone('#c8c0b0', .6), 12 - k * .6, .6, .22, [0, fy - 2.2 - (5 - k) * .6, k * .22]);
    // railings and gate piers, gas lamps, a hansom cab, a few strollers' shadows come from the crowd pass
    for (const s of [-1, 1]) { for (let k = 0; k < 40; k++) pcyl('railing', .02, 1.4, [s * (7.5 + k * .5), -1, 0], { seg: 4 }); pbox('railing', 20, .05, .05, [s * 17.2, -1, 1.3]); BOX('gate_pier', 'stone', mat.stone('#d8b48c', .6), .9, .9, 2.4, [s * 7.2, -1, 0]); M(new THREE.SphereGeometry(.35, 12, 8), mat.stone('#8a9cb0', .5), 'pier_ball', 'stone', [s * 7.2, -1, 2.75]); }
    flush('railing', mat.iron('#1c2a22'), 'iron_railing', 'metal'); gasLamp(-5, 2); gasLamp(5, 2); flushLamps();
    gulls(0, 20, 24, 6);
    spot('#fff4dc', 4, [-20, -20, 30], [0, fy, 6], { angle: .7, shadow: true, dist: 90 });
    anchor('entrance', [0, fy - 1.5, 3]); anchor('towers', [0, fy, 22]); anchor('steps', [0, fy - 4, .6]); anchor('sign', [0, fy - 1.72, 9.4]);
  };

  // L17 DAWSON'S OFFICE (solicitor, Uckfield, c. 1912): green walls, mahogany desk, deed boxes, a case of flints and fossils from his collection, sun through the sash window
  L.solicitor = () => {
    const x0 = -W / 2, x1 = W / 2, y0 = -5, y1 = D - 1.2, H = 3.8;
    const paper = mat.tex('wallpaper_green', 256, 256, (g, w, h) => { g.fillStyle = '#2e5a3e'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(220,200,140,.22)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(i * 64 + 32 + (j % 2) * 32, j * 64 + 32, 10, 18, 0, 0, 7); g.fill(); } }, { repeat: [4, 2], rough: .8 });
    room(x0, x1, y0, y1, H, { floor: mat.wood('#5a3420', 1.3), wall: paper, back: paper, ceil: mat.spaint('#efe6d0', .9) });
    pbox('dado', W, .08, 1.0, [0, y1 - .05, 0]); pbox('dado', .08, y1 - y0, 1.0, [x0 + .05, (y0 + y1) / 2, 0]); flush('dado', mat.wood('#4a2416', 1.2), 'mahogany_dado', 'wood');
    // Turkey rug, the desk (feature) with a green-shaded lamp, letters, an inkstand, a magnifying glass and a flint on the blotter
    M(new THREE.PlaneGeometry(4.2, 3.0), mat.tex('rug', 256, 192, (g, w, h) => { g.fillStyle = '#9a2a22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1e2a5a'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); g.strokeStyle = '#d8b050'; g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52);
      g.fillStyle = '#1e2a5a'; g.beginPath(); g.moveTo(w / 2, 40); g.lineTo(w - 60, h / 2); g.lineTo(w / 2, h - 40); g.lineTo(60, h / 2); g.closePath(); g.fill(); g.fillStyle = '#d8b050'; g.beginPath(); g.arc(w / 2, h / 2, 16, 0, 7); g.fill(); }), 'turkey_rug', 'cloth', [.4, 2.2, .005], { rx: -Math.PI / 2, cast: false });
    const dx = .6, dy = 2.6; BOX('desk_top', 'wood', mat.wood('#5a2a18', 1.3), 2.0, 1.0, .07, [dx, dy, .76]); for (const s of [-1, 1]) BOX('desk_pedestal', 'wood', mat.wood('#4a2216', 1.3), .55, .9, .76, [dx + s * .7, dy, 0]);
    M(new THREE.PlaneGeometry(.9, .55), mat.paint('#2e5a3e'), 'desk_blotter', 'cloth', [dx, dy - .1, .835], { rx: -Math.PI / 2, cast: false });
    CYL('lamp_base_brass', 'metal', mat.brass(), .07, .3, [dx + .7, dy + .25, .83]); M(new THREE.CylinderGeometry(.06, .2, .14, 16, 1, true), mat.glass('#1e7a3a', .9), 'bankers_lamp_shade', 'glass', [dx + .7, dy + .15, 1.2], { rx: .3 }); light('#ffe0a0', .9, 4, [dx + .7, dy + .1, 1.1]);
    for (let k = 0; k < 4; k++) BOX('letter', 'set', mat.paint('#f4efe0'), .22, .3, .004, [dx - .6 + hash(k) * .3, dy + (hash(k + 3) - .5) * .3, .835 + k * .004], { rz: (hash(k + 7) - .5) * .8 });
    BOX('inkstand_brass', 'metal', mat.brass(), .3, .16, .04, [dx + .1, dy + .32, .835]); for (const s of [-1, 1]) CYL('inkwell_glass', 'glass', mat.glass('#1a1a3a', .9), .03, .05, [dx + .1 + s * .08, dy + .32, .875]);
    M(new THREE.DodecahedronGeometry(.05, 0), mat.stone('#4a3a2e', .4), 'flint_on_blotter', 'stone', [dx + .1, dy - .15, .86], { scale: [1.4, 1, .6] }); CYL('magnifier_lens', 'glass', mat.glass('#d8e8f0', .5), .06, .01, [dx - .2, dy - .2, .84], { seg: 24, cast: false }); CYL('magnifier_handle', 'wood', mat.wood('#2a1a10'), .01, .14, [dx - .1, dy - .27, .84], { rz: Math.PI / 2 - .6 });
    BOX('desk_chair_seat', 'wood', mat.cloth('#7a2a1e'), .55, .55, .08, [dx, dy + .85, .45]); BOX('desk_chair_back', 'wood', mat.wood('#4a2216', 1), .55, .08, .6, [dx, dy + 1.1, .5]);
    // black japanned deed boxes with white-painted client names, law books, the collector's case of flints, fossils and a stuffed bird
    for (let k = 0; k < 8; k++) { const bx = -3.6 + (k % 4) * .62, bz = (k < 4 ? 1.1 : 1.55); BOX('deed_box_japanned', 'metal', mat.spaint('#141414', .35), .55, .35, .4, [bx, y1 - .25, bz]);
      sign(['ESTATE OF', 'MANOR', 'BARKHAM', 'TRUST', 'LEWES', 'PARISH', 'WILLS', 'DEEDS'][k], .45, .12, [bx, y1 - .43, bz + .2], { bg: '#141414', fg: '#f2efe4', size: .5, name: 'deed_box_label' }).rotation.y = Math.PI; }
    pbox('shelf', 2.6, .4, .04, [-2.7, y1 - .25, 1.05]); pbox('shelf', 2.6, .4, .04, [-2.7, y1 - .25, 1.5]); pbox('shelf', 2.6, .4, .04, [-2.7, y1 - .25, 1.95]); flush('shelf', mat.wood('#4a2216', 1.2), 'shelf', 'wood');
    for (let b = 0; b < 16; b++) pbox('lawbook', .14, .26, .32 + hash(b) * .06, [-3.9 + b * .155, y1 - .25, 1.99]); flush('lawbook', mat.tex('lawspines', 64, 64, (g, w, h) => { const cs = ['#7a1e1a', '#1e3a6a', '#2a5a2a', '#8a6a2a']; for (let i = 0; i < 8; i++) { g.fillStyle = cs[i % 4]; g.fillRect(i * 8, 0, 8, h); g.fillStyle = '#e0c060'; g.fillRect(i * 8 + 2, 12, 4, 3); } }), 'law_books', 'set');
    BOX('collector_case', 'wood', mat.wood('#4a2216', 1.2), 1.6, .5, 1.0, [2.6, y1 - .3, 0]); BOX('collector_case_glass', 'glass', mat.glass('#d0dce4', .15), 1.5, .45, .5, [2.6, y1 - .3, 1.0], { cast: false });
    shelfSkulls(2.0, y1 - .3, 1.02, 4, .38); M(new THREE.SphereGeometry(.12, 12, 10), mat.spaint('#c88a3a', .6), 'stuffed_bird', 'set', [3.2, y1 - .3, 1.65], { scale: [1.4, 1, 1] }); CYL('bird_perch', 'wood', mat.wood('#3a2416'), .01, .3, [3.2, y1 - .3, 1.5]);
    // sash window with sun pouring in, a fireplace with a clock, a framed map of Sussex, a hat stand with a bowler
    const wx = x1 - .03; M(new THREE.PlaneGeometry(1.5, 2.0), mat.glow('#fff4d8'), 'sash_window_lamp', 'lamp', [wx, 1.2, 2.0], { ry: -Math.PI / 2, cast: false }); for (let j = 1; j < 3; j++) pbox('sashbar', .05, 1.5, .05, [wx - .04, 1.2, 1.0 + j * .66]); pbox('sashbar', .05, .05, 2.0, [wx - .04, 1.2, 1.0]); flush('sashbar', mat.paint('#f2efe4'), 'sash_bar', 'wood');
    spot('#fff0cc', 9, [x1 + 3, 1.0, 3.2], [-.2, 2.4, .4], { angle: .55, shadow: true, dist: 14 });
    BOX('fireplace_surround', 'stone', mat.stone('#2a2a2a', .3), .3, 1.6, 1.2, [x0 + .2, 2.0, 0]); M(new THREE.PlaneGeometry(.8, .6), mat.glow('#ff8a30'), 'fire_glow_lamp', 'lamp', [x0 + .36, 2.0, .3], { ry: Math.PI / 2, cast: false }); const fire = light('#ff9a40', 1.0, 4, [x0 + .6, 2.0, .5]); anims.push(lt => { fire.intensity = 1.0 * (.85 + .15 * Math.sin(lt * 9.1) * Math.sin(lt * 4.3)); });
    M(new THREE.PlaneGeometry(1.2, .9), mat.tex('sussexmap', 256, 192, (g, w, h) => { g.fillStyle = '#efe4c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#8ab070'; g.beginPath(); g.moveTo(10, 60); g.bezierCurveTo(80, 20, 180, 40, 246, 70); g.lineTo(246, 160); g.bezierCurveTo(160, 180, 80, 150, 10, 170); g.fill(); g.fillStyle = '#6a8ac8'; g.fillRect(0, 170, w, 22);
      g.fillStyle = '#2a1e14'; g.font = 'bold 18px Georgia, serif'; g.fillText('SUSSEX', 90, 40); g.fillStyle = '#a8282a'; g.beginPath(); g.arc(150, 100, 5, 0, 7); g.fill(); g.font = '11px Georgia, serif'; g.fillStyle = '#2a1e14'; g.fillText('Piltdown', 158, 104); }), 'framed_map', 'set', [x0 + .05, 2.0, 2.2], { ry: Math.PI / 2, cast: false });
    CYL('hatstand', 'wood', mat.wood('#3a2416'), .03, 1.8, [x1 - .6, y1 - .6, 0]); CYL('bowler_on_stand', 'cloth', mat.cloth('#2a1e14'), .14, .12, [x1 - .6, y1 - .6, 1.8], { r2: .1 });
    anchor('desk', [dx, dy, 1.0]); anchor('case', [2.6, y1 - .3, 1.3]); anchor('window', [wx, 1.2, 2]); anchor('boxes', [-2.6, y1 - .3, 1.4]);
  };


  // ================= MODERN CARTOON WORLD (2026-12, "So, you're a mosquito"): bright, saturated, toy-like sets =================
  const grassG = (key, col = '#6cc040') => mat.tex('mgrass' + key + col, 512, 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(${hash(k) > .5 ? '255,255,200' : '20,80,10'},${.08 + hash(k + 1) * .12})`; g.fillRect(hash(k + 2) * w, hash(k + 3) * h, 2, 5 + hash(k + 4) * 6); } }, { repeat: [8, 8], rough: .95 });
  const flower = (x, y, s = 1, col = '#ff4d8a', ctr = '#ffd23a') => {
    tube('flower_stem', 'foliage', mat.paint('#3e9a2e'), [[x, y, 0], [x + .05 * s, y, .5 * s], [x, y, 1.0 * s]], .035 * s, { seg: 10 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; M(new THREE.SphereGeometry(.16 * s, 12, 8), mat.paint(col), 'petal', 'foliage', [x + Math.cos(a) * .17 * s, y - .02, 1.0 * s + Math.sin(a) * .17 * s], { scale: [1, .35, 1], cast: false }); }
    M(new THREE.SphereGeometry(.11 * s, 12, 8), mat.paint(ctr), 'flower_centre', 'foliage', [x, y - .05, 1.0 * s], { scale: [1, .5, 1], cast: false });
    M(new THREE.SphereGeometry(.14 * s, 8, 6), mat.paint('#4cae34'), 'leaf', 'foliage', [x + .12 * s, y, .45 * s], { scale: [1.4, .3, .6], rz: .5, cast: false }); };
  const bush = (x, y, s = 1, col = '#3f9a30') => { for (let k = 0; k < 4; k++) M(new THREE.IcosahedronGeometry((.7 + hash(k + x) * .3) * s, 1), mat.paint(k % 2 ? col : '#4cae3a'), 'bush', 'foliage', [x + (hash(k + y) - .5) * s, y + (hash(k * 3) - .5) * .6 * s, (.6 + hash(k * 7) * .3) * s], { cast: k < 2 }); };
  const tree = (x, y, s = 1) => { CYL('tree_trunk', 'wood', mat.paint('#7a5232'), .22 * s, 3 * s, [x, y, 0], { r2: .16 * s }); for (let k = 0; k < 5; k++) M(new THREE.IcosahedronGeometry((1.2 + hash(k + x) * .5) * s, 1), mat.paint(['#3e9a2e', '#4cb038', '#358a28'][k % 3]), 'tree_crown', 'foliage', [x + (hash(k + y) - .5) * 1.8 * s, y + (hash(k * 2) - .5) * 1.2 * s, (3.4 + hash(k * 3) * 1.2) * s]); };
  const waterMat = (c = '#3aa8d8', o = .8) => once('water' + c + o, () => new THREE.MeshStandardMaterial({ color: c, roughness: .05, metalness: .25, transparent: true, opacity: o }));
  const humanLump = (x, y, z, o = {}) => {        // a sleeper under a duvet: one long soft lump, the head on the pillow, closed eyes
    const g = new THREE.CapsuleGeometry(.42, 1.3, 8, 16); M(g, mat.paint(o.duvet || '#ff9a3c'), 'duvet_lump', 'cloth', [x, y + .2, z + .32], { rz: Math.PI / 2, scale: [1, 1, .7] });
    M(new THREE.SphereGeometry(.3, 20, 14), mat.paint('#ffffff'), 'sleeper_head', 'set', [x - 1.05, y + .05, z + .45]);
    M(new THREE.SphereGeometry(.31, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2.2), mat.paint('#4a3426'), 'sleeper_hair', 'set', [x - 1.05, y + .08, z + .5], { rx: -.3 });
    for (const dx of [-.09, .09]) tube('sleeper_eye_closed', 'set', mat.paint('#1a1420'), [[x - 1.05 + dx - .05, y - .26, z + .5], [x - 1.05 + dx, y - .29, z + .47], [x - 1.05 + dx + .05, y - .26, z + .5]], .012, { seg: 6 });
    M(new THREE.SphereGeometry(.09, 10, 8), mat.paint('#f2e2d6'), 'sleeper_ear', 'set', [x - 1.05 + .29, y + .02, z + .45], { scale: [.5, 1, 1.3] }); };

  // YARD: suburban back garden. The old tyre full of rainwater (feature), the garden bucket, the pickle jar, flowers, a fence and the house corner
  L.yard = () => {
    BOX('lawn', 'ground', grassG('yard'), 60, 60, .1, [0, 10, -.1], { cast: false });
    BOX('path_slabs', 'stone', mat.paint('#d8d0c0'), 1.4, 9, .06, [-2.6, 2, 0], { cast: false });
    for (let k = -14; k <= 14; k++) { BOX('fence_plank', 'wood', mat.paint(k % 2 ? '#e8a05a' : '#dc9450'), .32, .06, 2.0, [k * .36, 9, 0]); }
    BOX('fence_rail', 'wood', mat.paint('#b87638'), 10.4, .08, .12, [0, 9.05, .5]); BOX('fence_rail', 'wood', mat.paint('#b87638'), 10.4, .08, .12, [0, 9.05, 1.6]);
    BOX('house_wall', 'plaster', mat.paint('#f4e2b8'), 4, 4, 4.5, [-6.5, 6, 0]); BOX('house_window', 'glass', mat.glow('#bfe6ff'), 1.2, .05, 1.2, [-4.48, 5.2, 2.2]); BOX('window_frame', 'wood', mat.paint('#ffffff'), 1.4, .04, 1.4, [-4.46, 5.2, 2.1]);
    M(new THREE.ConeGeometry(3.4, 1.8, 4), mat.paint('#d84a3a'), 'house_roof', 'set', [-6.5, 6, 5.4], { ry: Math.PI / 4 });
    // the tyre: black rubber torus lying flat, tread notches, a disc of greenish rainwater with floating rafts of eggs
    const tx = 1.7, ty = 2.8; M(new THREE.TorusGeometry(.62, .26, 16, 40), mat.paint('#26262c'), 'old_tyre', 'set', [tx, ty, .26], { rx: Math.PI / 2 });
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; BOX('tyre_tread', 'set', mat.paint('#3a3a42'), .06, .14, .06, [tx + Math.cos(a) * .86, ty + Math.sin(a) * .86, .3], { rz: a }); }
    CYL('tyre_water', 'water', waterMat('#5aa880', .85), .62, .02, [tx, ty, .34], { cast: false });
    for (let k = 0; k < 5; k++) M(new THREE.CapsuleGeometry(.025, .12, 4, 6), mat.paint('#3a2a1a'), 'egg_raft', 'set', [tx - .2 + k * .09, ty + .1, .37], { rz: Math.PI / 2, cast: false });
    // garden bucket (galvanised, water inside) and the pickle jar (glass, green pickles, red lid)
    CYL('bucket', 'metal', mat.steel('#b8c4cc', .35), .32, .55, [-.9, 3.4, 0], { r2: .4, open: true }); CYL('bucket_water', 'water', waterMat('#4a9ac0', .9), .37, .02, [-.9, 3.4, .48], { cast: false });
    tube('bucket_handle', 'metal', mat.steel(), [[-1.3, 3.4, .55], [-.9, 3.4, .95], [-.5, 3.4, .55]], .015);
    CYL('pickle_jar', 'glass', mat.glass('#cfeede', .4), .17, .42, [.4, 1.9, 0], { cast: false }); CYL('jar_lid', 'set', mat.paint('#e8423a'), .18, .06, [.4, 1.9, .42]);
    for (let k = 0; k < 4; k++) M(new THREE.CapsuleGeometry(.04, .2, 4, 8), mat.paint('#5a9a2a'), 'pickle', 'set', [.35 + (k % 2) * .09, 1.9, .14 + k * .06], { rz: .3 * k });
    tube('garden_hose', 'set', mat.paint('#34b04a'), [[-3, 4.5, .05], [-2, 3.8, .05], [-2.4, 2.6, .05], [-1.4, 2.2, .05], [-1.8, 1.4, .05]], .05, { seg: 40 });
    for (let k = 0; k < 9; k++) flower(-4 + k * .45 + hash(k) * .2, 7.4 + hash(k + 3) * .8, .8 + hash(k + 5) * .4, ['#ff4d8a', '#ffd23a', '#8a5cff', '#ff7a3c'][k % 4]);
    bush(4.5, 7, 1.1); bush(-3.6, 8, .9); tree(5.5, 11, 1.2);
    anchor('tyre', [tx, ty, .35]); anchor('bucket', [-.9, 3.4, .5]); anchor('jar', [.4, 1.9, .3]);
  };

  // MEADOW: a flower patch at nectar height, giant cartoon blooms around the stage, bees and butterflies
  L.meadow = () => {
    BOX('meadow_grass', 'ground', grassG('meadow', '#78c848'), 80, 80, .1, [0, 20, -.1], { cast: false });
    const cols = ['#ff4d8a', '#ffd23a', '#8a5cff', '#ff7a3c', '#ffffff', '#3cc8ff'];
    for (let k = 0; k < 46; k++) { const a = hash(k) * Math.PI * 2, r = 2.6 + hash(k + 9) * 9, x = Math.cos(a) * r, y = 3 + Math.sin(a) * r * .9; if (y < 1.2 && Math.abs(x) < 3) continue; flower(x, y, 1.0 + hash(k + 4) * 1.4, cols[k % cols.length]); }
    flower(-1.4, 2.6, 1.5, '#ff4d8a'); flower(2.2, 3.4, 1.7, '#ffd23a');
    for (let k = 0; k < 4; k++) { const x = -3 + k * 2, y = 5 + hash(k) * 3, z = 1.6 + hash(k + 2); M(new THREE.SphereGeometry(.12, 10, 8), mat.paint('#ffcf2a'), 'bee', 'set', [x, y, z], { scale: [1.3, 1, 1] }); M(new THREE.PlaneGeometry(.18, .12), mat.glass('#ffffff', .6), 'bee_wing', 'set', [x, y, z + .12], { cast: false }); }
    for (let k = 0; k < 7; k++) tree(-16 + k * 5.5, 22 + hash(k) * 6, 1 + hash(k + 1) * .5);
    anchor('flower', [-1.4, 2.6, 1.5]);
  };

  // UNDERWATER: inside the puddle. Mud floor, pebbles as boulders, weed strands, bubbles, the bright silver surface overhead with larvae hanging from it
  L.underwater = () => {
    BOX('mud_floor', 'ground', mat.tex('mud', 256, 256, (g, w, h) => { g.fillStyle = '#6a8a5a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${hash(k) > .5 ? '200,220,160' : '40,60,30'},.18)`; g.beginPath(); g.arc(hash(k + 1) * w, hash(k + 2) * h, 1 + hash(k + 3) * 4, 0, 7); g.fill(); } }, { repeat: [10, 10] }), 60, 60, .1, [0, 10, -.1], { cast: false });
    M(new THREE.PlaneGeometry(80, 80), mat.tex('surface', 256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d8fbff'); gr.addColorStop(1, '#8ae0f0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let k = 0; k < 30; k++) { g.beginPath(); g.ellipse(hash(k) * w, hash(k + 1) * h, 20 + hash(k + 2) * 30, 8, hash(k + 3) * 3, 0, 7); g.stroke(); } }, { basic: true, repeat: [6, 6], side: THREE.DoubleSide }), 'water_surface', 'water', [0, 10, 5.2], { rx: Math.PI / 2, cast: false });
    M(new THREE.SphereGeometry(60, 24, 16), once('uwdome', () => new THREE.MeshBasicMaterial({ color: '#2f9fc0', side: THREE.BackSide, fog: false })), 'water_dome', 'water', [0, 10, 0], { cast: false });
    for (let k = 0; k < 14; k++) { const x = -7 + hash(k) * 14, y = 4 + hash(k + 1) * 12; if (Math.abs(x) < 2.2 && y < 5) continue; M(new THREE.DodecahedronGeometry(.5 + hash(k + 2) * 1.2, 1), mat.paint(['#8a8a7a', '#a89a7a', '#6a7a6a'][k % 3]), 'pebble_boulder', 'stone', [x, y, .2], { scale: [1, .8, .6] }); }
    for (let k = 0; k < 18; k++) { const x = -8 + hash(k + 20) * 16, y = 5 + hash(k + 21) * 12, hgt = 2 + hash(k + 22) * 2.6; tube('weed_strand', 'foliage', mat.paint(['#3cae5a', '#2e9a4a', '#5ac06a'][k % 3]), [[x, y, 0], [x + .3, y, hgt * .35], [x - .3, y, hgt * .7], [x + .2, y, hgt]], .07, { seg: 16 }); }
    for (let k = 0; k < 30; k++) M(new THREE.SphereGeometry(.05 + hash(k + 40) * .12, 10, 8), mat.glass('#ffffff', .45), 'bubble', 'water', [-5 + hash(k + 41) * 10, 1.5 + hash(k + 42) * 10, .5 + hash(k + 43) * 4.5], { cast: false });
    // wriggling larvae hanging head-down from the surface, breathing through the siphon at the tail
    for (let k = 0; k < 6; k++) { const x = -4 + k * 1.7 + hash(k) * .5, y = 5 + hash(k + 60) * 4; tube('larva_body', 'set', mat.paint('#8a7a5a'), [[x, y, 5.15], [x + .08, y, 4.7], [x - .05, y, 4.3], [x, y, 3.9]], .09, { seg: 12 }); M(new THREE.SphereGeometry(.14, 12, 10), mat.paint('#5a4a3a'), 'larva_head', 'set', [x, y, 3.82]); }
    anchor('larva', [1.6, 3.2, 2.0]);
  };

  // BEDROOM: night, moonlight through the window, the sleeper under an orange duvet (feature), the glowing alarm clock reading 3:00
  L.bedroom = () => {
    const wall = mat.tex('bedwall', 256, 256, (g, w, h) => { g.fillStyle = '#3e5aa8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(hash(k) * w, hash(k + 1) * h, 3, 0, 7); g.fill(); } }, { repeat: [3, 2], rough: .9 });
    room(-4, 4, -3, 5, 3.0, { floor: mat.wood('#a8784a', 2), wall, ceil: mat.spaint('#2a3a70', .9) });
    BOX('rug', 'cloth', mat.paint('#e85a7a'), 3.2, 2.2, .02, [-.6, 1.4, 0], { cast: false });
    const bx = 1.0, by = 2.8; BOX('bed_frame', 'wood', mat.paint('#c88a4a'), 2.4, 1.6, .45, [bx, by, 0]); BOX('mattress', 'cloth', mat.paint('#f4f0e8'), 2.3, 1.5, .2, [bx, by, .45]);
    BOX('headboard', 'wood', mat.paint('#b07636'), .12, 1.7, 1.2, [bx - 1.25, by, 0]); BOX('pillow', 'cloth', mat.paint('#ffffff'), .5, .9, .18, [bx - .95, by, .65]);
    humanLump(bx + .1, by - .1, .62);
    BOX('nightstand', 'wood', mat.paint('#c88a4a'), .6, .5, .6, [bx - 1.7, by - .6, 0]);
    BOX('clock_body', 'set', mat.paint('#222228'), .42, .16, .22, [bx - 1.7, by - .66, .6]);
    M(new THREE.PlaneGeometry(.36, .15), mat.tex('clock3am', 256, 108, (g, w, h) => { g.fillStyle = '#100808'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3a2a'; g.font = 'bold 84px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3:00', w / 2, h / 2 + 4); }, { basic: true }), 'clock_face_3am', 'lamp', [bx - 1.7, by - .75, .71], { cast: false });
    light('#ff5040', .5, 1.6, [bx - 1.7, by - 1.0, .8]);
    // the window: night sky with a big moon and stars, curtains
    M(new THREE.PlaneGeometry(1.8, 1.4), mat.tex('nightwin', 256, 200, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1440'); gr.addColorStop(1, '#2a3a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(w * .7, h * .32, 30, 0, 7); g.fill(); g.fillStyle = '#ffffff'; for (let k = 0; k < 40; k++) g.fillRect(hash(k) * w, hash(k + 1) * h * .8, 2, 2); }, { basic: true }), 'night_window', 'lamp', [-1.6, 4.97, 1.7], { ry: Math.PI, cast: false });
    BOX('window_frame', 'wood', mat.paint('#ffffff'), 2.0, .06, .1, [-1.6, 4.94, 2.42]); BOX('window_frame', 'wood', mat.paint('#ffffff'), 2.0, .06, .1, [-1.6, 4.94, .95]);
    for (const s of [-1, 1]) BOX('curtain', 'cloth', mat.paint('#8a3aa8'), .5, .1, 2.0, [-1.6 + s * 1.15, 4.88, .7]);
    spot('#a8c0ff', 6, [-1.6, 6.5, 2.6], [bx, by, .6], { angle: .5, shadow: true });
    BOX('wardrobe', 'wood', mat.paint('#d89a5a'), 1.4, .7, 2.3, [-3.2, 3.6, 0]); BOX('poster', 'set', mat.paint('#ffd23a'), .9, .02, 1.2, [3.0, 4.97, 1.4]);
    BOX('slippers', 'cloth', mat.paint('#ff7aa8'), .5, .3, .08, [bx - .2, by - 1.0, 0]);
    anchor('bed', [bx, by, .6]); anchor('clock', [bx - 1.7, by - .75, .7]); anchor('ear', [bx - .66, by - .08, 1.07]);
  };

  // KEBAB: a street at midnight. The kebab shop's glowing window and huge sign (feature), the rotating doner in the window, neon, a lamp post, a scooter
  L.kebab = () => {
    BOX('asphalt', 'ground', mat.paint('#3a3a46'), 60, 60, .1, [0, 10, -.1], { cast: false }); BOX('pavement', 'stone', mat.paint('#8a8a96'), 30, 3, .15, [0, 4.2, 0], { cast: false });
    BOX('kebab_shopfront', 'plaster', mat.paint('#c84a3a'), 7, 1.4, 4.2, [0, 6.4, 0]);
    BOX('kebab_window', 'glass', mat.glow('#ffd890'), 4.6, .05, 1.8, [0, 5.68, .7]);
    M(new THREE.PlaneGeometry(5.4, 1.1), mat.tex('kebabsign', 512, 104, (g, w, h) => { g.fillStyle = '#1a0a0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe24a'; g.font = 'bold 74px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KEBAB  24/7', w / 2, h / 2 + 4); g.strokeStyle = '#ff3a6a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); }, { basic: true }), 'kebab_sign', 'lamp', [0, 5.66, 3.3], { cast: false });
    CYL('doner_spit', 'set', mat.paint('#9a5a2a'), .32, 1.1, [-1.2, 6.2, .8], { r2: .5 }); CYL('doner_rod', 'metal', mat.steel(), .03, 1.5, [-1.2, 6.2, .6]);
    BOX('awning', 'cloth', mat.paint('#ffd23a'), 7, 1.0, .1, [0, 5.3, 2.75], { rx: -.3 });
    for (let k = 0; k < 7; k++) BOX('awning_stripe', 'cloth', mat.paint('#e83a3a'), .45, 1.02, .11, [-3 + k, 5.3, 2.76], { rx: -.3 });
    for (const [x, c] of [[-6, '#5a7ac8'], [6.2, '#4aa86a'], [-11, '#a85ac8'], [11.4, '#c8a04a']]) { BOX('neighbour_house', 'plaster', mat.paint(c), 5, 3, 6 + hash(x) * 3, [x, 7.4, 0]); for (let r = 0; r < 2; r++) for (let q = -1; q <= 1; q++) BOX('lit_window', 'glass', mat.glow(hash(x + r + q) > .5 ? '#ffe0a0' : '#2a3050'), .7, .05, .8, [x + q * 1.4, 5.88, 2.2 + r * 1.8]); }
    CYL('lamp_post', 'metal', mat.iron(), .07, 4.2, [3.6, 3.6, 0]); M(new THREE.SphereGeometry(.22, 12, 10), mat.glow('#fff0c0'), 'street_lamp', 'lamp', [3.6, 3.6, 4.3]); light('#ffd8a0', 3, 9, [3.6, 3.4, 4.0], { shadow: true });
    light('#ffc070', 6, 10, [0, 4.4, 2.0]); light('#ff3a8a', 2, 7, [-3, 4.6, 3.2]);
    BOX('scooter_body', 'set', mat.paint('#3ac8e8'), .4, 1.2, .5, [-3.2, 3.3, .3]); for (const dy of [-.5, .5]) M(new THREE.TorusGeometry(.2, .07, 8, 18), mat.paint('#202024'), 'scooter_wheel', 'set', [-3.2, 3.3 + dy, .22], { ry: Math.PI / 2 });
    CYL('bin', 'set', mat.paint('#2a8a4a'), .3, .8, [2.6, 3.4, 0]);
    anchor('shop', [0, 6, 2.6]);
  };

  // CLINIC: a bright modern clinic / lab. Microscope, blood bags on a stand, test tubes, a mosquito model under a glass dome, a wall screen
  L.clinic = () => {
    room(-5, 5, -3, 5, 3.2, { floor: mat.paint('#d8e8ec'), wall: mat.paint('#aee0e0'), back: mat.paint('#8ad0d8'), ceil: mat.spaint('#f4f8f8', .9) });
    for (let k = -1; k <= 1; k++) { BOX('ceiling_light', 'lamp', mat.glow('#ffffff'), 1.6, .3, .05, [k * 3, 2, 3.1]); }
    const bx = 1.7, by = 2.6; BOX('lab_bench', 'set', mat.paint('#ffffff'), 2.6, .9, .95, [bx, by + .4, 0]); BOX('bench_top', 'stone', mat.paint('#2a6a8a'), 2.7, 1.0, .06, [bx, by + .4, .95]);
    CYL('microscope_base', 'metal', mat.paint('#e8e8ee'), .16, .06, [bx - .9, by + .3, 1.0]); BOX('microscope_arm', 'metal', mat.paint('#e8e8ee'), .1, .1, .5, [bx - .9, by + .42, 1.0]); CYL('microscope_tube', 'metal', mat.paint('#2a2a33'), .05, .35, [bx - .9, by + .3, 1.35], { rx: -.4 });
    for (let k = 0; k < 6; k++) { CYL('test_tube', 'glass', mat.glass('#ffffff', .4), .03, .26, [bx + .3 + k * .1, by + .2, 1.0], { cast: false }); CYL('tube_liquid', 'set', mat.paint(k % 2 ? '#e8303a' : '#3ac8ff'), .025, .14, [bx + .3 + k * .1, by + .2, 1.0]); }
    CYL('iv_stand', 'metal', mat.steel(), .025, 2.0, [-3.2, 3.0, 0]); for (const dx of [-.15, .15]) BOX('blood_bag', 'set', mat.paint('#c81a2a'), .26, .08, .4, [-3.2 + dx, 3.0, 1.55]);
    M(new THREE.SphereGeometry(.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat.glass('#e0f4ff', .3), 'glass_dome', 'glass', [bx + 1.2, by + .5, .98], { cast: false });
    M(new THREE.CapsuleGeometry(.04, .2, 4, 8), mat.paint('#2a2a33'), 'specimen_mosquito', 'set', [bx + 1.2, by + .5, 1.12], { rz: Math.PI / 2 });
    BOX('wall_screen', 'set', mat.paint('#1a1a22'), 2.6, .06, 1.4, [1.6, 4.95, 1.4]); BOX('screen_glow', 'lamp', mat.glow('#3ae0ff'), 2.4, .04, 1.2, [1.6, 4.9, 1.5]);
    BOX('cabinet', 'set', mat.paint('#ffffff'), 1.2, .5, 2.0, [3.8, 4.4, 0]); BOX('cabinet_cross', 'set', mat.paint('#e8303a'), .4, .04, .12, [3.8, 4.14, 1.5]); BOX('cabinet_cross', 'set', mat.paint('#e8303a'), .12, .04, .4, [3.8, 4.14, 1.36]);
    anchor('bench', [bx, by, 1.0]); anchor('dome', [bx + 1.2, by + .5, 1.1]);
  };

  // STAGE: a gala awards stage. Curtains, spotlights, a podium (feature) with a golden trophy, a step and footlights
  L.stage = () => {
    room(-6, 6, -4, 6, 6, { floor: mat.wood('#6a3a2a', 2), wall: mat.paint('#3a1a4a'), back: mat.paint('#2a1038'), ceil: mat.spaint('#1a0a24', .9) });
    BOX('stage_floor', 'wood', mat.wood('#a8683a', 2), 10, 5, .4, [0, 3.2, 0], { cast: false });
    for (let k = 0; k < 18; k++) BOX('curtain_fold', 'cloth', mat.paint(k % 2 ? '#c81a3a' : '#a8102a'), .62, .2, 5.6, [-5.4 + k * .64, 5.8, .4]);
    for (const s of [-1, 1]) BOX('side_curtain', 'cloth', mat.paint('#b8142e'), 1.6, .3, 5.6, [s * 5, 4.8, .4]);
    BOX('podium', 'wood', mat.paint('#2a2a3a'), 1.0, .7, 1.1, [0, 3.2, .4]); BOX('podium_gold', 'metal', mat.gold(), 1.02, .72, .08, [0, 3.2, 1.45]);
    CYL('trophy_base', 'metal', mat.gold(), .14, .1, [0, 3.2, 1.55]); CYL('trophy_stem', 'metal', mat.gold(), .03, .2, [0, 3.2, 1.65]); M(new THREE.SphereGeometry(.16, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.gold(), 'trophy_cup', 'metal', [0, 3.2, 2.0], { rx: Math.PI });
    for (let k = -4; k <= 4; k++) M(new THREE.SphereGeometry(.07, 8, 6), mat.glow('#fff0b0'), 'footlight', 'lamp', [k * 1.1, .8, .45]);
    for (const [x, c] of [[-3, '#ffe0a0'], [3, '#ffd0f0'], [0, '#ffffff']]) spot(c, 9, [x, -2, 5.6], [0, 2.4, .8], { angle: .35, shadow: x === 0 });
    BOX('step', 'wood', mat.wood('#8a5030', 2), 3, .5, .2, [0, .6, 0]);
    anchor('podium', [0, 3.2, 1.2]);
  };

  // RUNWAY: an airfield in the sun. Long runway with markings (take-off), a small plane at the far end (feature), windsock, control tower
  L.runway = () => {
    BOX('airfield_grass', 'ground', grassG('runway', '#7ac850'), 200, 200, .1, [0, 60, -.1], { cast: false });
    BOX('runway_tarmac', 'ground', mat.paint('#4a4a52'), 12, 140, .05, [0, 70, 0], { cast: false });
    for (let k = 0; k < 24; k++) BOX('centre_dash', 'set', mat.paint('#ffffff'), .3, 2.4, .02, [0, 6 + k * 5.5, .05], { cast: false });
    for (let k = 0; k < 8; k++) BOX('threshold_bar', 'set', mat.paint('#ffffff'), .4, 4, .02, [-4.2 + k * 1.2, 2.8, .05], { cast: false });
    const px = 0, py = 18; BOX('plane_fuselage', 'set', mat.paint('#ffffff'), 6, 1.2, 1.2, [px, py, 1.0]); BOX('plane_wing', 'set', mat.paint('#e8423a'), 1.4, 9, .12, [px - .4, py, 1.5]); BOX('plane_tail', 'set', mat.paint('#e8423a'), 1.0, .12, 1.4, [px + 2.6, py, 2.2]);
    BOX('plane_stabiliser', 'set', mat.paint('#e8423a'), .8, 3, .1, [px + 2.7, py, 2.2]); M(new THREE.ConeGeometry(.6, 1.0, 16), mat.paint('#3a8ae8'), 'plane_nose', 'set', [px - 3.5, py, 1.6], { rz: Math.PI / 2 });
    for (let k = 0; k < 4; k++) BOX('plane_window', 'glass', mat.glow('#9ad8ff'), .4, .02, .3, [px - 1.8 + k * .9, py - .62, 1.9]); for (const dx of [-1.4, 1.6]) CYL('plane_wheel', 'set', mat.paint('#202024'), .25, .2, [px + dx, py, 0], { rx: Math.PI / 2 });
    CYL('tower', 'stone', mat.paint('#f0e8d8'), .9, 7, [14, 30, 0]); CYL('tower_cab', 'glass', mat.glass('#9ad8ff', .7), 1.4, 1.4, [14, 30, 7]); CYL('tower_roof', 'set', mat.paint('#e8423a'), 1.5, .2, [14, 30, 8.4]);
    CYL('windsock_pole', 'metal', mat.steel(), .05, 4, [-7, 8, 0]); M(new THREE.ConeGeometry(.35, 1.6, 12, 1, true), mat.paint('#ff7a1a'), 'windsock', 'cloth', [-6.2, 8, 3.9], { rz: Math.PI / 2 });
    for (let k = 0; k < 10; k++) M(new THREE.SphereGeometry(.12, 8, 6), mat.glow('#3a8aff'), 'edge_light', 'lamp', [6.3, 4 + k * 6, .1]);
    anchor('plane', [px, py, 1.6]);
  };

  // BEACH: hot sand, the sea, a striped umbrella and towel, a lifeguard tower, and the shark fin cutting the water (feature)
  L.beach = () => {
    BOX('sand', 'ground', mat.tex('sand', 256, 256, (g, w, h) => { g.fillStyle = '#f4d898'; g.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${hash(k) > .5 ? '255,250,230' : '180,140,80'},.2)`; g.fillRect(hash(k + 1) * w, hash(k + 2) * h, 2, 2); } }, { repeat: [12, 12] }), 80, 30, .1, [0, -2, -.1], { cast: false });
    sea(-.05, 1400, '#1a8ab8', 0, { amp: .4 });
    BOX('wet_sand', 'ground', mat.paint('#d8b878'), 80, 3, .08, [0, 11.5, -.08], { cast: false });
    const fx = 3, fy = 16; M(new THREE.ConeGeometry(.55, 1.2, 3), mat.spaint('#5a6a7a', .4), 'shark_fin', 'set', [fx, fy, .45], { scale: [1, 1, .3], rz: -.25 });
    tube('fin_wake', 'water', mat.paint('#ffffff'), [[fx - .4, fy - .2, .02], [fx - 1.6, fy - .5, .02], [fx - 3, fy - .4, .02]], .08, { seg: 12 });
    CYL('umbrella_pole', 'wood', mat.paint('#ffffff'), .04, 2.4, [-2.8, 3.2, 0], { rz: .12 });
    const umb = new THREE.ConeGeometry(1.4, .6, 16, 1, true); const um = M(umb, mat.tex('umbr', 256, 64, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#ffffff' : '#ff3a5a'; g.fillRect(k * w / 8, 0, w / 8, h); } }, { lambert: true, side: THREE.DoubleSide }), 'umbrella', 'cloth', [-2.65, 3.2, 2.5]);
    BOX('towel', 'cloth', mat.paint('#3ac8e8'), 1.0, 1.9, .02, [-1.8, 2.4, 0], { cast: false }); for (let k = 0; k < 4; k++) BOX('towel_stripe', 'cloth', mat.paint('#ffffff'), 1.0, .12, .021, [-1.8, 1.7 + k * .45, 0], { cast: false });
    BOX('lifeguard_seat', 'wood', mat.paint('#e8423a'), 1.2, 1.0, .2, [6, 6, 2.2]); for (const [dx, dy] of [[-.5, -.4], [.5, -.4], [-.5, .4], [.5, .4]]) CYL('lifeguard_leg', 'wood', mat.paint('#ffffff'), .06, 2.2, [6 + dx, 6 + dy, 0]);
    M(new THREE.PlaneGeometry(1.1, .5), mat.tex('sharksign', 256, 116, (g, w, h) => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHARKS!', w / 2, h / 2 + 2); }, { basic: true }), 'shark_warning', 'set', [6, 5.45, 2.0], { cast: false });
    M(new THREE.TorusGeometry(.3, .1, 10, 20), mat.paint('#ff6a2a'), 'swim_ring', 'set', [1.4, 3.0, .1], { rx: Math.PI / 2 });
    CYL('bucket_toy', 'set', mat.paint('#3a8aff'), .16, .25, [.6, 2.0, 0], { r2: .2 });
    anchor('fin', [fx, fy, .6]);
  };

  // JURASSIC: ferns, cycads, a smoking volcano and a big friendly-scary dinosaur (feature) the mosquito once bit
  L.jurassic = () => {
    BOX('jungle_floor', 'ground', grassG('jur', '#6a9a3a'), 120, 120, .1, [0, 30, -.1], { cast: false });
    M(new THREE.ConeGeometry(18, 16, 24, 1, true), mat.paint('#6a4a3a'), 'volcano', 'stone', [-14, 70, 8]); M(new THREE.SphereGeometry(4, 12, 10), mat.glow('#ff7a2a'), 'lava_glow', 'lamp', [-14, 70, 15.5], { scale: [1, 1, .3] });
    for (let k = 0; k < 6; k++) M(new THREE.SphereGeometry(3 + k * .8, 10, 8), mat.paint('#8a8a8a'), 'volcano_smoke', 'set', [-14 + k * 1.2, 70, 18 + k * 2.6], { cast: false });
    const fern = (x, y, s = 1) => { for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; tube('fern_frond', 'foliage', mat.paint(k % 2 ? '#3e9a2e' : '#58b03a'), [[x, y, 0], [x + Math.cos(a) * .6 * s, y + Math.sin(a) * .6 * s, .9 * s], [x + Math.cos(a) * 1.3 * s, y + Math.sin(a) * 1.3 * s, .6 * s]], .06 * s, { seg: 8 }); } };
    for (let k = 0; k < 16; k++) { const x = -9 + hash(k) * 18, y = 3 + hash(k + 1) * 14; if (Math.abs(x) < 2.5 && y < 5) continue; fern(x, y, 1 + hash(k + 2)); }
    const palm = (x, y, h) => { tube('cycad_trunk', 'wood', mat.paint('#8a6a3a'), [[x, y, 0], [x + .3, y, h * .5], [x, y, h]], .25, { seg: 10 }); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; tube('palm_leaf', 'foliage', mat.paint('#3e9a2e'), [[x, y, h], [x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4, h + .5], [x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, h - .6]], .1, { seg: 8 }); } };
    palm(-5, 8, 5); palm(6, 12, 6); palm(-9, 14, 7); palm(10, 20, 6.5);
    // the dinosaur: green body, long tail, neck up, big head with teeth and a cartoon eye; one red welt where the mosquito bit
    const dx = 3.5, dy = 9, G = mat.paint('#5ab848'), D = mat.paint('#3a8a34');
    M(new THREE.SphereGeometry(1.6, 24, 18), G, 'dino_body', 'set', [dx, dy, 2.6], { scale: [1.5, 1, 1] });
    tube('dino_tail', 'set', G, [[dx + 2, dy, 2.6], [dx + 4, dy + .6, 1.8], [dx + 6, dy + 1.4, .8]], .5, { seg: 16 });
    tube('dino_neck', 'set', G, [[dx - 1.6, dy, 3.2], [dx - 2.4, dy - .2, 4.6], [dx - 2.6, dy - .3, 5.6]], .55, { seg: 12 });
    M(new THREE.SphereGeometry(.9, 20, 14), G, 'dino_head', 'set', [dx - 2.9, dy - .5, 6.1], { scale: [1.4, 1, .9] });
    for (const s of [-1, 1]) { M(new THREE.SphereGeometry(.26, 12, 10), mat.paint('#ffffff'), 'dino_eye', 'set', [dx - 3.1, dy - 1.2, 6.5 + s * 0]); }
    M(new THREE.SphereGeometry(.12, 10, 8), mat.paint('#1a1420'), 'dino_pupil', 'set', [dx - 3.2, dy - 1.42, 6.5]);
    for (let k = 0; k < 6; k++) M(new THREE.ConeGeometry(.07, .2, 6), mat.paint('#ffffff'), 'dino_tooth', 'set', [dx - 3.9 + k * .16, dy - 1.05, 5.75], { rx: Math.PI });
    for (const [lx, ly] of [[-.8, -.6], [.8, -.6], [-.8, .6], [.8, .6]]) CYL('dino_leg', 'set', D, .42, 1.6, [dx + lx, dy + ly, 0]);
    for (let k = 0; k < 6; k++) M(new THREE.ConeGeometry(.25, .5, 6), mat.paint('#e8a03a'), 'dino_plate', 'set', [dx - 1 + k * .7, dy, 4.2 - Math.abs(k - 2) * .15]);
    M(new THREE.SphereGeometry(.22, 12, 10), mat.paint('#e83a3a'), 'mosquito_bite_welt', 'set', [dx - .6, dy - 1.5, 3.0]);
    anchor('dino', [dx, dy, 3.2]);
  };

  // ICELAND: snow, black basalt mountains, a row of brightly painted houses with red roofs (feature), a church spire, a steaming geyser
  L.iceland = () => {
    BOX('snow_field', 'ground', mat.paint('#f4f8fc'), 160, 160, .1, [0, 40, -.1], { cast: false });
    for (let k = 0; k < 7; k++) M(new THREE.ConeGeometry(14 + hash(k) * 10, 16 + hash(k + 1) * 10, 6), mat.paint(k % 2 ? '#3a3a44' : '#4a4a56'), 'basalt_mountain', 'stone', [-50 + k * 17, 90 + hash(k + 2) * 20, 8], { cast: false });
    for (let k = 0; k < 7; k++) M(new THREE.ConeGeometry(5 + hash(k) * 3, 4, 6), mat.paint('#ffffff'), 'snow_cap', 'stone', [-50 + k * 17, 90 + hash(k + 2) * 20, 20 + hash(k + 1) * 4], { cast: false });
    const cols = ['#e83a3a', '#ffd23a', '#3a8ae8', '#3ab86a', '#ff7a2a', '#a85ac8'];
    for (let k = 0; k < 6; k++) { const x = -7.5 + k * 3, y = 14; BOX('icelandic_house', 'plaster', mat.paint(cols[k]), 2.4, 2.4, 2.4, [x, y, 0]); M(new THREE.ConeGeometry(2.0, 1.4, 4), mat.paint(k % 2 ? '#c81a1a' : '#2a2a33'), 'house_roof', 'set', [x, y, 3.1], { ry: Math.PI / 4 });
      BOX('house_window', 'glass', mat.glow('#fff0b0'), .6, .05, .6, [x - .5, y - 1.23, 1.4]); BOX('house_door', 'wood', mat.paint('#ffffff'), .6, .05, 1.1, [x + .5, y - 1.23, 0]); }
    BOX('church_tower', 'stone', mat.paint('#e8e8e8'), 2, 2, 9, [10, 22, 0]); M(new THREE.ConeGeometry(1.4, 4, 4), mat.paint('#5a5a66'), 'church_spire', 'set', [10, 22, 11], { ry: Math.PI / 4 });
    for (let k = 0; k < 8; k++) M(new THREE.SphereGeometry(.6 + k * .2, 10, 8), mat.paint('#ffffff'), 'geyser_steam', 'set', [-11, 10, .6 + k * .9], { cast: false });
    for (let k = 0; k < 12; k++) M(new THREE.SphereGeometry(.4 + hash(k) * .5, 10, 8), mat.paint('#ffffff'), 'snow_drift', 'ground', [-8 + hash(k + 5) * 16, 4 + hash(k + 6) * 8, 0], { scale: [1.6, 1, .5] });
    anchor('houses', [0, 14, 3]);
  };

  // ANTARCTICA: an ice shelf under a white sky, blue icebergs (feature), penguins, a flag, NO mosquitoes
  L.antarctica = () => {
    BOX('ice_shelf', 'ground', mat.paint('#eef6fc'), 160, 160, .1, [0, 40, -.1], { cast: false });
    sea(-.6, 1400, '#2a6a9a', 0, { amp: .2, calm: [6, 40, .1] }); BOX('ice_edge', 'ground', mat.paint('#cfe8f8'), 160, 6, .6, [0, 12, -.6], { cast: false });
    for (const [x, y, s] of [[0, 26, 1.4], [-14, 34, 1.8], [16, 40, 2], [-28, 50, 1.5]]) { M(new THREE.DodecahedronGeometry(5 * s, 0), mat.paint('#bfe4f8'), 'iceberg', 'stone', [x, y, 2 * s], { scale: [1.3, .8, .9] }); M(new THREE.DodecahedronGeometry(3 * s, 0), mat.paint('#e8f6ff'), 'iceberg_top', 'stone', [x + 1, y, 5 * s], { scale: [1, .8, .7] }); }
    const peng = (x, y, s = 1) => { M(new THREE.CapsuleGeometry(.22 * s, .4 * s, 6, 12), mat.paint('#1a1a22'), 'penguin_body', 'set', [x, y, .45 * s]); M(new THREE.SphereGeometry(.18 * s, 12, 10), mat.paint('#ffffff'), 'penguin_belly', 'set', [x, y - .1 * s, .42 * s], { scale: [1, .6, 1.6] }); M(new THREE.ConeGeometry(.05 * s, .14 * s, 8), mat.paint('#ff9a1a'), 'penguin_beak', 'set', [x, y - .24 * s, .78 * s], { rx: -Math.PI / 2 }); };
    for (let k = 0; k < 9; k++) peng(-6 + hash(k) * 12, 5 + hash(k + 1) * 5, 1 + hash(k + 2) * .4);
    CYL('flag_pole', 'metal', mat.steel(), .04, 3, [5, 6, 0]); BOX('flag', 'cloth', mat.paint('#e83a3a'), .9, .02, .55, [5.47, 6, 2.6]);
    M(new THREE.PlaneGeometry(1.2, .55), mat.tex('nomosq', 256, 118, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e83a3a'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, 46, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 32, h / 2 - 32); g.lineTo(w / 2 + 32, h / 2 + 32); g.stroke(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.beginPath(); g.ellipse(w / 2, h / 2, 18, 6, -.4, 0, 7); g.moveTo(w / 2 - 14, h / 2 + 6); g.lineTo(w / 2 - 34, h / 2 + 20); g.moveTo(w / 2 - 4, h / 2 - 4); g.lineTo(w / 2 - 14, h / 2 - 22); g.moveTo(w / 2 + 6, h / 2 - 6); g.lineTo(w / 2 + 14, h / 2 - 24); g.stroke(); }, { basic: true }), 'no_mosquito_sign', 'set', [-3.4, 4.5, 1.6], { cast: false });
    CYL('sign_post', 'wood', mat.paint('#8a5a3a'), .04, 1.4, [-3.4, 4.52, 0]);
    anchor('berg', [0, 26, 4]);
  };

  // ================= BEE-SCALE WORLD (2026-12, "So, you're a honeybee"): about 1 cm of the real world = 1 m here, so the 3D bee
  // (insects3d.js, ~1.3 m long) meets flowers, wax cells, a honey jar and a human hand at their true size relative to her =================
  const hexI = (name, role, mt, cells, r, depth, toThree) => {     // many hexagonal prisms in one draw: cells = [[x,y,z], ...] plan coords; toThree orients the prism axis
    const geo = new THREE.CylinderGeometry(r, r, depth, 6); geo.rotateY(Math.PI / 6); if (toThree) toThree(geo);
    const im = new THREE.InstancedMesh(geo, mt, cells.length), m4 = new THREE.Matrix4();
    cells.forEach((c, i) => { m4.makeTranslation(...B2T(c).toArray()); im.setMatrixAt(i, m4); }); im.castShadow = false; im.receiveShadow = true; return add(im, name, role, { cast: false }); };
  const waxM = () => once('wax', () => new THREE.MeshStandardMaterial({ color: '#e8b84a', roughness: .55, emissive: '#3a2200', emissiveIntensity: .25 }));
  const honeyM = () => once('honey', () => new THREE.MeshStandardMaterial({ color: '#f0a020', roughness: .08, metalness: .1, emissive: '#7a3c00', emissiveIntensity: .55, transparent: true, opacity: .92 }));
  const capM = () => once('capwax', () => new THREE.MeshStandardMaterial({ color: '#f6dc8a', roughness: .7 }));
  const larvaM = () => once('larva', () => new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: .35, emissive: '#3a3020', emissiveIntensity: .2 }));
  const darkCell = () => once('darkcell', () => new THREE.MeshStandardMaterial({ color: '#4a2a0a', roughness: .9 }));
  // a wall of comb standing at plan y = y0, facing the camera; each cell gets a random content
  const combWall = (x0, x1, z0, z1, y0, r = .3, key = 'w') => {
    const walls = [], honey = [], caps = [], lar = [], dark = []; const dx = Math.sqrt(3) * r;
    for (let row = 0, z = z0; z < z1; row++, z += 1.5 * r) for (let x = x0 + (row % 2) * dx / 2; x < x1; x += dx) {
      walls.push([x, y0, z]); const h = hash(row * 131 + Math.round(x * 10) + key.length * 7);
      (h < .42 ? honey : h < .66 ? caps : h < .78 ? lar : dark).push([x, y0 - .12, z]); }
    const toY = g => g.rotateX(Math.PI / 2);
    hexI('comb_wall_' + key, 'set', waxM(), walls, r * 1.02, .5, toY);
    hexI('comb_honey_' + key, 'set', honeyM(), honey, r * .82, .32, toY);
    hexI('comb_capped_' + key, 'set', capM(), caps, r * .86, .34, toY);
    hexI('comb_empty_' + key, 'set', darkCell(), dark, r * .84, .3, toY);
    for (const c of lar) M(new THREE.TorusGeometry(r * .42, r * .2, 8, 16, Math.PI * 1.6), larvaM(), 'larva_in_cell', 'set', [c[0], c[1] - .1, c[2]], { cast: false });
  };
  const combFloor = (x0, x1, y0, y1, r = .3) => {
    const cells = [], honey = []; const dx = Math.sqrt(3) * r;
    for (let row = 0, y = y0; y < y1; row++, y += 1.5 * r) for (let x = x0 + (row % 2) * dx / 2; x < x1; x += dx) { cells.push([x, y, -.25]); if (hash(row * 17 + Math.round(x * 10)) < .3) honey.push([x, y, -.1]); }
    hexI('comb_floor', 'ground', waxM(), cells, r * 1.02, .5); hexI('comb_floor_honey', 'set', honeyM(), honey, r * .8, .32);
  };
  const sister = (x, y, z, yaw, kind = 'worker', fly = false) => { const b = buildBee(THREE, { kind }); b.update(hash(x * 13 + y) * 9, { fly }); b.group.position.copy(B2T([x, y, z])); b.group.rotation.y = yaw; add(b.group, 'sister_bee', 'set', { cast: true }); return b; };
  // giant flower: stem, leaves, a ring of petals around a domed pollen disc (with a UV bullseye when uv)
  const bigFlower = (x, y, h, R, col, o = {}) => {
    tube('flower_stem', 'foliage', mat.paint(o.stem || '#3f9a30'), [[x, y, 0], [x + .2, y + .1, h * .5], [x, y, h]], R * .07, { seg: 16 });
    const n = o.petals || 12;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2;
      M(new THREE.SphereGeometry(R * .5, 14, 10), o.uv ? uvPetal(col) : mat.spaint(col, .55), 'petal', 'foliage', [x + Math.cos(a) * R * .62, y - .05, h + Math.sin(a) * R * .62 * (o.flat ? .35 : 1)], { scale: [1, .36, .12], rz: a, cast: true }); }
    M(new THREE.SphereGeometry(R * .34, 20, 14), o.uv ? mat.glow('#fff07a') : mat.tex('pollen' + (o.disc || '#f5b818'), 128, 128, (g, w, hh) => { g.fillStyle = o.disc || '#f5b818'; g.fillRect(0, 0, w, hh); for (let i = 0; i < 700; i++) { g.fillStyle = hash(i) > .5 ? '#ffe070' : '#c07a10'; g.beginPath(); g.arc(hash(i + 1) * w, hash(i + 2) * hh, 1.5 + hash(i + 3) * 2, 0, 7); g.fill(); } }, { rough: .9 }),
      'flower_disc', 'foliage', [x, y - .1, h], { scale: [1, 1, .45] });
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(R * .45, 10, 8), mat.paint('#4cae34'), 'leaf', 'foliage', [x + s * R * .5, y, h * .35], { scale: [1.6, .15, .5], ry: s * .5 });
  };
  const uvPetal = col => once('uvp' + col, () => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#2a0a5a'); gr.addColorStop(.45, '#6a1ac0'); gr.addColorStop(.5, '#e0c0ff'); gr.addColorStop(1, col); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, emissive: '#5a20b0', emissiveIntensity: .6, roughness: .5 }); });
  const grassBlades = (n, x0, x1, y0, y1, hMin, hMax, col = '#4caf38') => {
    const geo = new THREE.ConeGeometry(.12, 1, 4); geo.translate(0, .5, 0); const im = new THREE.InstancedMesh(geo, mat.spaint(col, .8), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let i = 0; for (let k = 0; k < n * 3 && i < n; k++) { const x = x0 + hash(k * 3) * (x1 - x0), y = y0 + hash(k * 3 + 1) * (y1 - y0); if (Math.abs(x) < 2.4 && y < 2.2) continue;
      const h = hMin + hash(k * 3 + 2) * (hMax - hMin); e.set((hash(k + 5) - .5) * .4, hash(k + 7) * 6, (hash(k + 9) - .5) * .4); q.setFromEuler(e); m4.compose(B2T([x, y, 0]), q, new THREE.Vector3(1, h, 1)); im.setMatrixAt(i++, m4); }
    im.count = i; return add(im, 'grass_blades', 'foliage', { cast: false }); };
  const meadowGround = (col = '#5aa83a') => BOX('meadow_soil', 'ground', mat.tex('beesoil' + col, 256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${hash(k) > .5 ? '230,240,170' : '30,70,20'},.15)`; g.fillRect(hash(k + 1) * w, hash(k + 2) * h, 3, 3); } }, { repeat: [10, 10], rough: 1 }), 120, 120, .1, [0, 30, -.1], { cast: false });
  const pollenDust = (n, x0, x1, y0, y1, z0, z1) => { for (let k = 0; k < n; k++) M(new THREE.SphereGeometry(.035 + hash(k) * .03, 6, 4), mat.glow('#ffe27a'), 'pollen_grain', 'fx', [x0 + hash(k + 1) * (x1 - x0), y0 + hash(k + 2) * (y1 - y0), z0 + hash(k + 3) * (z1 - z0)], { cast: false }); };

  // HIVE: inside the colony. A wall of comb behind (honey, capped brood, larvae curled in their cells), comb underfoot, sisters at work, warm amber gloom
  L.hive = () => {
    combFloor(-9, 9, -2, 9);
    combWall(-10, 10, -.2, 9, 5.2, .3, 'back');
    combWall(-10, -3.2, -.2, 9, 3.2, .3, 'left');
    M(new THREE.SphereGeometry(40, 20, 12), once('hivedark', () => new THREE.MeshBasicMaterial({ color: '#2a1404', side: THREE.BackSide, fog: false })), 'hive_dark', 'set', [0, 5, 0], { cast: false });
    light('#ffb040', 4, 14, [0, 2, 4.5]); light('#ff9a20', 3, 12, [-4, 3, 3]); light('#ffd080', 2.5, 10, [3.5, 1, 2.5]);
    sister(-2.8, 2.4, 0, .8); sister(3.0, 2.2, 0, -2.2); sister(-4.6, 3.8, 0, 2.6); sister(4.8, 4.0, 0, -.6); sister(1.2, 4.2, .1, 3.6); sister(-1.4, 4.6, 0, -1.2);
    anchor('comb', [2.2, 5.0, 1.2]);
  };
  // ENTRANCE: the landing board at the hive door. Weathered painted boards, the dark slot of the doorway behind, guards on the step, a bright garden blur beyond
  L.entrance = () => {
    BOX('landing_board', 'wood', mat.tex('board', 256, 256, (g, w, h) => { g.fillStyle = '#c8b89a'; g.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,70,50,${.08 + hash(k) * .12})`; g.fillRect(0, hash(k + 1) * h, w, 1 + hash(k + 2) * 3); } }, { repeat: [3, 3], rough: .9 }), 18, 10, .4, [0, 2, -.4]);
    BOX('hive_front', 'wood', mat.tex('hivewood', 256, 256, (g, w, h) => { g.fillStyle = '#f0d898'; g.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(150,100,40,${.06 + hash(k) * .1})`; g.fillRect(0, hash(k + 1) * h, w, 1 + hash(k + 2) * 2); } }, { repeat: [4, 2], rough: .85 }), 22, .6, 12, [0, 5.8, -.4]);
    BOX('hive_door_slot', 'set', mat.glow('#120a04'), 12, .1, 1.6, [0, 5.48, 0]); for (let k = 0; k < 7; k++) sister(-5.5 + k * 1.8, 5.2, 0, Math.PI / 2 + (hash(k + 40) - .5) * .8);
    BOX('hive_paint_band', 'set', mat.spaint('#6aa8d8', .6), 22, .62, 1.4, [0, 5.8, 4.4]);
    M(new THREE.SphereGeometry(60, 20, 12), once('gardenblur', () => new THREE.MeshBasicMaterial({ color: '#9fd27a', side: THREE.BackSide, fog: false })), 'garden_blur', 'set', [0, 0, 0], { cast: false });
    for (let k = 0; k < 6; k++) { const x = -5 + k * 2 + hash(k) * .6; if (Math.abs(x) < 2) continue; sister(x, 4.6 + hash(k + 1) * .6, 0, Math.PI / 2 + (hash(k + 2) - .5)); }
    sister(-3.5, 1.6, 1.6, 1.2, 'worker', true); sister(4.2, 2.6, 2.4, -1.9, 'worker', true);
    anchor('door', [0, 5.4, .6]);
  };
  // FLOWERS: giant blooms at bee height, grass like a forest, pollen in the air
  L.flowers = () => {
    meadowGround(); grassBlades(260, -14, 14, -1, 22, 1.2, 4.2);
    const cols = ['#ffffff', '#ffd23a', '#ff7aa8', '#9a6aff', '#ff8a3c'];
    bigFlower(1.9, 3.2, 1.6, 1.7, '#ffffff', { disc: '#f5b818' }); bigFlower(-3.4, 4.6, 3.2, 2.0, '#ffd23a'); bigFlower(4.6, 6.5, 3.8, 2.2, '#ff7aa8');
    for (let k = 0; k < 14; k++) { const x = -12 + hash(k) * 24, y = 8 + hash(k + 1) * 14; bigFlower(x, y, 2 + hash(k + 2) * 4, 1.4 + hash(k + 3) * 1.4, cols[k % cols.length]); }
    pollenDust(40, -5, 5, 0, 7, .5, 4);
    sister(-4.5, 4.8, 3.6, 1.0, 'worker', true);
    anchor('bloom', [1.9, 3.2, 1.6]);
  };
  // UVFLOWER: the same flower as a bee sees it - the petals carry a glowing ultraviolet bullseye, a landing strip into the nectar
  L.uvflower = () => {
    BOX('uv_ground', 'ground', mat.spaint('#2a1a4a', .9), 120, 120, .1, [0, 30, -.1], { cast: false });
    M(new THREE.SphereGeometry(60, 20, 12), once('uvsky', () => new THREE.MeshBasicMaterial({ color: '#3a1a6a', side: THREE.BackSide, fog: false })), 'uv_sky', 'set', [0, 0, 0], { cast: false });
    bigFlower(1.8, 3.0, 1.5, 2.0, '#f0e0ff', { uv: true, petals: 10 }); bigFlower(-3.6, 5.5, 3.0, 2.2, '#f8e8ff', { uv: true, petals: 10 }); bigFlower(5.2, 7.5, 3.6, 2.4, '#ffe8f8', { uv: true });
    for (let k = 0; k < 8; k++) bigFlower(-12 + hash(k) * 24, 10 + hash(k + 1) * 10, 2 + hash(k + 2) * 3, 1.6, '#e8d8ff', { uv: true });
    light('#c080ff', 6, 18, [0, 1, 4]); light('#80a0ff', 3, 20, [-5, 4, 6]);
    anchor('uvbloom', [1.8, 3.0, 1.5]);
  };
  // FIELD: a whole meadow in bloom to the horizon (instanced heads), the hero high above it
  L.bloomfield = () => {
    meadowGround('#4f9a32');
    const n = 1800, geo = new THREE.SphereGeometry(.45, 8, 6); geo.scale(1, .35, 1); const cols = ['#ffffff', '#ffd23a', '#ff7aa8', '#9a6aff', '#ff8a3c', '#ffe680'];
    for (const [ci, col] of cols.entries()) { const im = new THREE.InstancedMesh(geo, mat.spaint(col, .6), n / cols.length), m4 = new THREE.Matrix4(); let i = 0;
      for (let k = ci; i < n / cols.length; k += cols.length) { const x = -40 + hash(k * 2) * 80, y = 1 + hash(k * 2 + 1) * 60; m4.makeTranslation(...B2T([x, y, .2 + hash(k) * 1.2]).toArray()); im.setMatrixAt(i++, m4); }
      add(im, 'field_flowers', 'foliage', { cast: false }); }
    grassBlades(300, -20, 20, 0, 30, .6, 1.8, '#5ab040');
    for (let k = 0; k < 5; k++) sister(-6 + k * 3, 6 + hash(k) * 8, 2 + hash(k + 1) * 2, hash(k + 2) * 6, 'worker', true);
    anchor('field', [0, 12, .5]);
  };
  // BREAKFAST: the human table. A honey jar as tall as a house, toast, butter, and the teaspoon with one bee's lifetime of honey on it
  L.breakfast = () => {
    BOX('table_top', 'wood', mat.wood ? mat.wood('#b07a48', 2) : mat.paint('#b07a48'), 60, 40, .4, [0, 12, -.4], { cast: false });
    M(new THREE.SphereGeometry(60, 20, 12), once('kitchenbg', () => new THREE.MeshBasicMaterial({ color: '#f4e6cc', side: THREE.BackSide, fog: false })), 'kitchen_wall', 'set', [0, 0, 0], { cast: false });
    CYL('honey_jar_glass', 'glass', mat.glass('#ffe0a0', .35), 2.4, 6.0, [3.4, 6.5, 0]); CYL('honey_in_jar', 'set', honeyM(), 2.25, 4.6, [3.4, 6.5, .1]);
    CYL('jar_lid', 'metal', mat.gold('#d8a830'), 2.5, .5, [3.4, 6.5, 6.0]); BOX('jar_label', 'set', mat.paint('#f8f0d8'), 2.6, .05, 1.6, [3.4, 4.2, 2.2]);
    BOX('toast', 'set', mat.tex('toast', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 10, 64, 64, 80); gr.addColorStop(0, '#f0c070'); gr.addColorStop(1, '#a8642a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { rough: .95 }), 4.2, 4.2, .5, [-4.4, 5, 0], { ry: .3 });
    // the teaspoon: bowl near the stage, handle running back; one tiny drop of honey in the bowl (1/12 of it)
    M(new THREE.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat.steel('#d8dce0', .2), 'teaspoon_bowl', 'metal', [1.7, 1.9, .7], { scale: [1.3, .6, 1.9] });
    tube('teaspoon_handle', 'metal', mat.steel('#d8dce0', .2), [[1.7, 3.6, .7], [1.8, 6, 1.1], [1.9, 9, 1.5]], .22, { seg: 20 });
    M(new THREE.SphereGeometry(.22, 16, 10), honeyM(), 'honey_drop', 'set', [1.7, 1.9, .42], { scale: [1, .55, 1] });
    light('#fff0d0', 3, 20, [-2, -2, 6]);
    anchor('spoon', [1.7, 1.9, .5]); anchor('jar', [3.4, 6.5, 3]);
  };
  // FRUIT: the food that needs pollinators, at bee scale - apples, strawberries, cherries, almonds, a slice of watermelon
  L.fruit = () => {
    BOX('market_cloth', 'cloth', mat.tex('gingham', 128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,140,80,.55)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 8, h); g.fillRect(0, i * 16, w, 8); } }, { repeat: [12, 12], rough: 1 }), 60, 40, .2, [0, 12, -.2], { cast: false });
    M(new THREE.SphereGeometry(60, 20, 12), once('fruitbg', () => new THREE.MeshBasicMaterial({ color: '#cfe8f8', side: THREE.BackSide, fog: false })), 'sky_bg', 'set', [0, 0, 0], { cast: false });
    const apple = (x, y, r, c) => { M(new THREE.SphereGeometry(r, 24, 18), mat.spaint(c, .35), 'apple', 'set', [x, y, r * .9], { scale: [1, .9, 1] }); tube('apple_stalk', 'wood', mat.paint('#5a3a1a'), [[x, y, r * 1.7], [x + .1, y, r * 2.0]], r * .05); };
    apple(1.9, 3.4, 1.4, '#d83a2a'); apple(4.6, 5.2, 1.6, '#8ac03a'); apple(-4.2, 5.6, 1.5, '#e04a30');
    for (let k = 0; k < 6; k++) { const x = -2.6 + k * 1.1, y = 7 + hash(k) * 1.5; M(new THREE.ConeGeometry(.55, 1.1, 16), mat.spaint('#e8203a', .3), 'strawberry', 'set', [x, y, .55], { rx: Math.PI }); M(new THREE.ConeGeometry(.4, .25, 6), mat.paint('#3a9a2a'), 'strawberry_leaves', 'set', [x, y, 1.1]); }
    for (let k = 0; k < 5; k++) { const x = 6 + hash(k) * 3, y = 3 + k * .9; M(new THREE.SphereGeometry(.45, 16, 12), mat.spaint('#8a0a1a', .2), 'cherry', 'set', [x, y, .45]); tube('cherry_stem', 'foliage', mat.paint('#4a7a2a'), [[x, y, .85], [x + .3, y + .2, 1.8]], .04); }
    for (let k = 0; k < 6; k++) M(new THREE.SphereGeometry(.4, 12, 8), mat.spaint('#b07848', .8), 'almond', 'set', [-6.5 + hash(k) * 2, 2.5 + hash(k + 1) * 2, .2], { scale: [1.6, .6, 1], ry: hash(k + 2) * 3 });
    M(new THREE.CylinderGeometry(3, 3, .8, 24, 1, false, 0, Math.PI), mat.tex('melon', 128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff4a5a'); gr.addColorStop(.85, '#ff6a6a'); gr.addColorStop(.9, '#f0f8d0'); gr.addColorStop(1, '#2a8a3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { rough: .5 }), 'watermelon_slice', 'set', [-7, 9, 1.5], { rx: Math.PI / 2 });
    light('#fff8e8', 2.5, 20, [0, -1, 6]);
    anchor('apple', [1.9, 3.4, 1.3]);
  };
  // PICNIC: a human hand resting on the blanket - the skin the sting is barbed for - and a sandwich
  L.picnic = () => {
    BOX('picnic_blanket', 'cloth', mat.tex('picnic', 128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(220,40,40,.75)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 16, h); g.fillRect(0, i * 32, w, 16); } }, { repeat: [6, 6], rough: 1 }), 60, 40, .2, [0, 12, -.2], { cast: false });
    M(new THREE.SphereGeometry(60, 20, 12), once('parkbg', () => new THREE.MeshBasicMaterial({ color: '#9fd0f0', side: THREE.BackSide, fog: false })), 'sky_bg', 'set', [0, 0, 0], { cast: false });
    const skin = mat.spaint('#f0c4a0', .6);
    M(new THREE.CapsuleGeometry(2.2, 9, 12, 24), skin, 'human_forearm', 'set', [6, 5, 1.9], { rz: Math.PI / 2, ry: .5, scale: [1, 1, .8] });
    M(new THREE.SphereGeometry(2.6, 24, 18), skin, 'human_hand', 'set', [1.4, 3.6, 1.2], { scale: [1.2, .55, 1.4] });
    for (let k = 0; k < 4; k++) { const fx = -2.6 - k * .25, fy = 1.6 + k * 1.35, ay = .35 - k * .2; M(new THREE.CapsuleGeometry(.52, 3.0, 8, 12), skin, 'human_finger', 'set', [fx, fy, .6], { rz: Math.PI / 2, ry: ay, scale: [1, 1, .85] }); M(new THREE.SphereGeometry(.42, 12, 8), mat.spaint('#f8dcd0', .25), 'fingernail', 'set', [fx - 1.75 * Math.cos(ay), fy + 1.75 * Math.sin(ay), 1.0], { scale: [1, .25, .8] }); for (const t of [-.5, .5]) M(new THREE.TorusGeometry(.4, .03, 6, 12, Math.PI), mat.paint('#d8a080'), 'knuckle_crease', 'set', [fx + t * Math.cos(ay), fy - t * Math.sin(ay), 1.05], { rx: -Math.PI / 2, ry: ay }); }
    M(new THREE.CapsuleGeometry(.6, 1.6, 8, 12), skin, 'human_thumb', 'set', [1.2, 1.2, .9], { rz: .9 });
    BOX('sandwich_bread', 'set', mat.paint('#f0d8a0'), 4, 4, .6, [-6, 6, 0]); BOX('sandwich_lettuce', 'set', mat.paint('#6ac04a'), 4.2, 4.2, .2, [-6, 6, .6]); BOX('sandwich_top', 'set', mat.paint('#e8c888'), 4, 4, .6, [-6, 6, .8]);
    light('#fff8e8', 2.5, 20, [0, -1, 6]);
    anchor('hand', [1.4, 3.6, 1.4]);
  };
  if (!L[kind]) return false;
  L[kind]();
  for (const k of [...batches.keys()]) flush(k, mat.paint('#7a7a7a'), 'part_' + k, 'set');   // nothing left unmerged
  return true;
}
