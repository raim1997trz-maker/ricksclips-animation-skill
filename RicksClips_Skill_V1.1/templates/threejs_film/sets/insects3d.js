// INSECTS IN 3D (2026-12, "make the insects look like the insects"): real procedural three.js models used as CAST,
// in place of the flat 2D card (film.json cast[who].model3d = { module: "sets/insects3d.js", builder: "buildBee", opts }).
// Anatomy, not a person in a costume: head with two big compound eyes and three ocelli, elbowed antennae, mandibles,
// a furry thorax, a banded abdomen with a sting, six legs in three segments (pollen baskets on a worker's hind legs),
// two pairs of veined glass wings. Built along +X (head forward), Y up, origin on the ground under the body.
// update(t, st) animates: wing beat (with faint motion-blur ghosts), hover bob, antennae, legs, abdomen pumping.

const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(12345);

function canvasTex(THREE, w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// short hairs over a base: reads as fur on a sphere
function furTex(THREE, base, hair, dark, n = 2600) {
  return canvasTex(THREE, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, a = R() * Math.PI * 2, l = 3 + R() * 6;
      g.strokeStyle = R() < .25 ? dark : hair; g.globalAlpha = .35 + R() * .5; g.lineWidth = .8 + R();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 1;
  });
}
// abdomen: bands along v (pole to pole), fur noise on top
function bandTex(THREE, bands) {
  return canvasTex(THREE, 128, 512, (g, w, h) => {
    let y = 0; const tot = bands.reduce((s, b) => s + b[1], 0);
    for (const [col, k] of bands) { const hh = h * k / tot; g.fillStyle = col; g.fillRect(0, y, w, hh + 1); y += hh; }
    for (let i = 0; i < 2600; i++) { const x = R() * w, yy = R() * h; g.strokeStyle = R() < .5 ? 'rgba(255,220,150,.35)' : 'rgba(20,10,0,.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, yy); g.lineTo(x + (R() - .5) * 4, yy + 2 + R() * 4); g.stroke(); }
  });
}
// compound eye: a faint hexagon lattice and a gloss gradient
function eyeTex(THREE, col) {
  return canvasTex(THREE, 256, 256, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,70,.35)'; g.lineWidth = 1;
    const s = 7; for (let yy = 0, r = 0; yy < h + s; yy += s * .87, r++) for (let x = (r % 2) * s / 2; x < w + s; x += s) {
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; g.lineTo(x + Math.cos(a) * s * .55, yy + Math.sin(a) * s * .55); } g.closePath(); g.stroke(); }
  });
}
function wingTex(THREE) {     // veins on clear membrane
  return canvasTex(THREE, 256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(230,240,255,.55)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,45,30,.9)'; g.lineWidth = 2.2;
    const L = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)); g.stroke(); };
    L([[0, .5], [.95, .3]]); L([[0, .55], [.9, .62]]); L([[.25, .38], [.3, .62]]); L([[.45, .34], [.5, .7]]); L([[.62, .31], [.66, .66]]);
    L([[.45, .34], [.62, .31]]); L([[.5, .7], [.66, .66], [.85, .6]]); g.lineWidth = 3; L([[0, .45], [.7, .22], [.95, .28]]);
  });
}

const std = (THREE, o) => new THREE.MeshStandardMaterial(o);
function tube(THREE, a, b, r0, r1, mat) {           // a limb segment from a to b (Vector3)
  const d = b.clone().sub(a), L = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 8), mat);
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; return m;
}

export function buildBee(THREE, o = {}) {
  const kind = o.kind || 'worker', Q = kind === 'queen', D = kind === 'drone';
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const H = .62;                                      // body centre height when hovering (cast height ~1.0)
  const thoraxM = std(THREE, { map: furTex(THREE, D ? '#5a3c1e' : '#7a5224', D ? '#a07a48' : '#e0b060', '#2a1808'), roughness: .95 });
  const headM = std(THREE, { map: furTex(THREE, '#2a1c12', '#6a4a2a', '#100804', 1400), roughness: .9 });
  const eyeM = std(THREE, { map: eyeTex(THREE, '#1c1612'), roughness: .18, metalness: .15 });
  const legM = std(THREE, { map: furTex(THREE, '#3a2614', '#8a6a40', '#140a04', 1200), roughness: .85 });
  const amber = std(THREE, { color: '#c08a3a', roughness: .5 });
  const shadowy = m => { m.castShadow = true; return m; };

  // thorax (+ a halo of fine hairs so the silhouette is fuzzy, not a ball)
  const thorax = shadowy(new THREE.Mesh(new THREE.SphereGeometry(.25, 28, 20), thoraxM)); thorax.scale.set(1.12, 1, 1); thorax.position.set(0, H, 0); body.add(thorax);
  { const n = 420, hair = new THREE.InstancedMesh(new THREE.ConeGeometry(.006, .06, 4), std(THREE, { color: D ? '#9a7448' : '#d8b070', roughness: 1 }), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - u * u), dir = new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a));
      if (dir.y < -.5) dir.y = -dir.y * .3;            // fewer hairs underneath where the legs are
      dir.normalize(); q.setFromUnitVectors(up, dir.clone().add(new THREE.Vector3((R() - .5) * .5, (R() - .5) * .5, (R() - .5) * .5)).normalize());
      M.compose(new THREE.Vector3(dir.x * .27 * 1.12, H + dir.y * .25, dir.z * .25), q, new THREE.Vector3(1, .7 + R() * .6, 1)); hair.setMatrixAt(i, M); }
    body.add(hair); }

  // head, compound eyes, ocelli, mandibles
  const headG = new THREE.Group(); headG.position.set(.36, H + .03, 0); body.add(headG);
  const head = shadowy(new THREE.Mesh(new THREE.SphereGeometry(.18, 26, 20), headM)); head.scale.set(.78, 1.08, 1.0); headG.add(head);
  for (const s of [-1, 1]) {
    const e = shadowy(new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 18), eyeM));
    if (D) { e.scale.set(.9, 1.7, 1.05); e.position.set(.0, .07, s * .1); e.rotation.x = s * .35; }   // a drone's eyes wrap over the top and meet
    else { e.scale.set(.55, 1.3, .7); e.position.set(.04, .02, s * .135); }
    headG.add(e);
    const md = new THREE.Mesh(new THREE.ConeGeometry(.025, .09, 8), amber); md.position.set(.14, -.13, s * .035); md.rotation.set(s * .4, 0, -2.3); headG.add(md);
  }
  if (!D) for (const [x, z] of [[.06, 0], [.0, .04], [.0, -.04]]) { const oc = new THREE.Mesh(new THREE.SphereGeometry(.018, 10, 8), eyeM); oc.position.set(x, .17, z); headG.add(oc); }
  // elbowed antennae: scape up, flagellum out and forward
  const ants = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(.12, .07, s * .05); headG.add(a);
    const e1 = new THREE.Vector3(.1, .14, s * .04), e2 = new THREE.Vector3(.27, .15, s * .14);
    a.add(tube(THREE, new THREE.Vector3(0, 0, 0), e1, .014, .012, legM)); const f = new THREE.Group(); f.position.copy(e1); a.add(f);
    f.add(tube(THREE, new THREE.Vector3(0, 0, 0), e2.clone().sub(e1), .011, .014, legM)); ants.push({ a, f, s });
  }

  // abdomen with bands and the sting (none on a drone)
  const abG = new THREE.Group(); abG.position.set(-.2, H - .03, 0); abG.rotation.z = .32; body.add(abG);
  const bands = D ? [['#3a2410', 2], ['#9a6a30', 1], ['#2a180a', 1], ['#9a6a30', 1], ['#2a180a', 1], ['#9a6a30', 1], ['#2a180a', 2]]
    : Q ? [['#2a1a0c', 1.5], ['#d08a30', 1.4], ['#3a2210', .8], ['#d08a30', 1.4], ['#3a2210', .8], ['#d08a30', 1.4], ['#3a2210', .8], ['#c07a28', 1.2], ['#2a1a0c', 1.5]]
    : [['#2a1a0c', 1.2], ['#e0a838', 1.6], ['#2a1a0c', 1], ['#e0a838', 1.5], ['#2a1a0c', 1], ['#d89a30', 1.3], ['#2a1a0c', 1.2], ['#2a1a0c', 1]];
  const abL = Q ? .5 : D ? .36 : .34, abR = D ? .25 : Q ? .21 : .22;
  const ab = shadowy(new THREE.Mesh(new THREE.SphereGeometry(1, 30, 24), std(THREE, { map: bandTex(THREE, bands), roughness: .7 })));
  ab.scale.set(abR, abL, abR * .95); ab.rotation.z = Math.PI / 2; ab.position.x = -abL; abG.add(ab);
  if (!D) { const st = new THREE.Mesh(new THREE.ConeGeometry(.018, .1, 8), std(THREE, { color: '#1a1008', roughness: .4 })); st.rotation.z = Math.PI / 2; st.position.x = -abL * 2 - .03; abG.add(st); }
  // waist (petiole)
  body.add(tube(THREE, new THREE.Vector3(-.24, H - .03, 0), new THREE.Vector3(-.16, H, 0), .05, .06, headM));

  // legs: three pairs under the thorax; hind tibia flattened with a pollen basket on a worker
  const legs = [];
  const LEG = [[.13, .9, .15, .16, .1], [0, .2, .16, .18, .11], [-.12, -.6, .19, .22, .13]];
  for (const [i, [x, sweep, fL, tL, sL]] of LEG.entries()) for (const s of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(x, H - .17, s * .1); body.add(lg);
    const k = new THREE.Vector3(Math.sin(sweep) * .1, -.02, s * fL), a = new THREE.Vector3(Math.sin(sweep) * .14, -tL * .85, s * (fL + .05)), t = new THREE.Vector3(Math.sin(sweep) * .2, -tL * .85 - sL * .9, s * (fL + .07));
    lg.add(tube(THREE, new THREE.Vector3(0, 0, 0), k, .028, .022, legM), tube(THREE, k, a, i === 2 ? .034 : .02, i === 2 ? .028 : .016, legM), tube(THREE, a, t, .013, .008, legM));
    if (i === 2 && kind === 'worker') { const pb = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), std(THREE, { color: '#f0b020', roughness: .8, emissive: '#3a2400' })); pb.scale.set(1, 1.3, .8); pb.position.copy(k.clone().lerp(a, .55)); lg.add(pb); }
    legs.push({ lg, s, i });
  }

  // wings: fore + hind on each side, with two faint ghosts each for the beat blur
  const wt = wingTex(THREE), wings = [];
  const wingShape = (L, W) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(L * .3, W * .9, L * .9, W * .7, L, W * .1); sh.bezierCurveTo(L * .9, -W * .45, L * .3, -W * .4, 0, 0);
    const geo = new THREE.ShapeGeometry(sh, 16); const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / L, (p.getY(i) + W * .5) / (W * 1.4)); return geo; };
  const wingSz = Q ? [.5, .17, .34, .12] : D ? [.6, .2, .42, .14] : [.58, .19, .4, .13];
  for (const s of [-1, 1]) for (const [j, [L, W]] of [[wingSz[0], wingSz[1]], [wingSz[2], wingSz[3]]].entries()) {
    const pv = new THREE.Group(); pv.position.set(j ? -.06 : .06, H + .2, s * .1); body.add(pv);
    const mk = op => { const m = new THREE.Mesh(wingShape(L, W), new THREE.MeshStandardMaterial({ map: wt, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, roughness: .15, metalness: .1 }));
      m.rotation.set(-Math.PI / 2, 0, Math.PI + (j ? .12 : 0)); m.scale.z = s; m.renderOrder = 2; const h = new THREE.Group(); h.add(m); h.scale.z = s; pv.add(h); return h; };
    wings.push({ pv, s, j, main: mk(.85), ghosts: [mk(.18), mk(.12)] });
  }

  const sc = o.scale ?? 1; g.scale.setScalar(sc);
  const state = { fly: o.fly ?? true };
  function update(t, st = {}) {
    const fly = st.fly ?? state.fly, mood = st.mood || st.face || '';
    const sad = /sad|tired|worried/.test(mood), happy = /happy|proud|delight|smug/.test(mood);
    const bobA = fly ? (happy ? .05 : .035) : 0, bob = Math.sin(t * 2 * Math.PI * (happy ? 1.6 : 1.2)) * bobA;
    body.position.y = (fly ? .06 : -.2) + bob - (sad ? .05 : 0);
    body.rotation.z = (fly ? .08 : 0) + Math.sin(t * 2.1) * .03 - (sad ? .12 : 0);   // nose a little up in hover, down when sad
    body.rotation.x = Math.sin(t * 1.7) * .03;
    const ph = t * 2 * Math.PI * 11.3;                  // a visible beat at 30 fps (a real one is ~230 Hz, far past any frame rate)
    for (const w of wings) {
      const beat = fly ? Math.sin(ph + w.j * .6) : 0, fold = fly ? 0 : 1;
      const set = (h, k) => { h.rotation.set((fly ? .9 * Math.sin(ph + w.j * .6 - k * .9) : .15) * w.s, (fly ? .35 + .5 * Math.cos(ph - k * .9) : -.1), 0); };
      w.pv.rotation.set(0, fold ? .1 : 0, fly ? -.15 : -.05); set(w.main, 0); w.ghosts.forEach((gh, k) => { gh.visible = fly; set(gh, k + 1); }); void beat;
    }
    for (const a of ants) { a.a.rotation.set(Math.sin(t * 2.3 + a.s) * .12, 0, Math.sin(t * 1.9 + a.s * 2) * .15 - (sad ? .25 : 0)); a.f.rotation.z = Math.sin(t * 3.1 + a.s) * .2 - (sad ? .3 : 0); }
    for (const l of legs) l.lg.rotation.set(Math.sin(t * 2 + l.i + l.s) * .06, 0, (fly ? -.25 - l.i * .1 : 0) + Math.sin(t * 1.5 + l.i) * .05);
    abG.rotation.z = .32 + Math.sin(t * 2 * Math.PI * 1.1) * .04 + (sad ? .1 : 0);
    ab.scale.y = abL * (1 + Math.sin(t * 2 * Math.PI * 1.1) * .03);
  }
  update(0);
  return { group: g, update, height: 1.0 };
}

// static extras for the sets (sisters on the comb, a crowd at the hive door): the same model, posed and frozen
export function beeProp(THREE, scene, at, o = {}) {
  const b = buildBee(THREE, o); b.update(o.t ?? R() * 10, { fly: o.fly ?? false }); b.group.position.set(at[0], at[2] ?? 0, -at[1]); b.group.rotation.y = o.yaw ?? 0; scene.add(b.group); return b;
}
