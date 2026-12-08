// HAND TOOLS IN 3D (2026-12, competitor study: the cast WORKS with real things - a pickaxe bites the wall, a drill turns, a lens goes
// up to the eye - on the word). Builders for film.json "held3d" entries with "grip": (THREE, opts) -> { group, grip, tip }.
// Plan metres; the long axis is +Y; "grip" = where the fist closes, "tip" = the working end.
const std = (THREE, c, r = .6, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
const cyl = (THREE, r, h, mt, y, r2) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, h, 14), mt); m.position.y = y; m.castShadow = true; return m; };

export function buildSpade(THREE, o = {}) {        // garden spade / gravel shovel: ash shaft, D-handle, iron blade
  const g = new THREE.Group(), wood = std(THREE, '#b08850', .7), iron = std(THREE, '#5a5c60', .45, .6);
  g.add(cyl(THREE, .018, .95, wood, .475));
  const d = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 8, 16, Math.PI), wood); d.position.y = .97; g.add(d);
  const b = new THREE.Mesh(new THREE.BoxGeometry(.19, .26, .012), iron); b.position.y = -.1; b.castShadow = true; g.add(b);
  const s = new THREE.Mesh(new THREE.ConeGeometry(.026, .1, 10), iron); s.position.y = .05; s.rotation.x = Math.PI; g.add(s);
  return { group: g, grip: new THREE.Vector3(0, .62, 0), tip: new THREE.Vector3(0, -.23, 0) };
}
export function buildRasp(THREE, o = {}) {         // a steel file with a wooden handle (filing teeth flat)
  const g = new THREE.Group(); g.add(cyl(THREE, .016, .11, std(THREE, '#7a5030', .7), .055, .013));
  const bl = new THREE.Mesh(new THREE.BoxGeometry(.022, .2, .006), std(THREE, '#8a8e94', .35, .8)); bl.position.y = .21; bl.castShadow = true; g.add(bl);
  return { group: g, grip: new THREE.Vector3(0, .05, 0), tip: new THREE.Vector3(0, .3, 0) };
}
export function buildMagnifier(THREE, o = {}) {    // reading glass: dark wood handle, brass ring, a lens that catches the light
  const g = new THREE.Group(); g.add(cyl(THREE, .014, .12, std(THREE, '#3a2416', .6), .06));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.06, .007, 8, 28), std(THREE, '#c8a040', .3, .9)); ring.position.y = .185; g.add(ring);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.058, 28), std(THREE, '#d8ecff', .02, 0, { transparent: true, opacity: .35, side: THREE.DoubleSide, envMapIntensity: 2 })); lens.position.y = .185; g.add(lens);
  return { group: g, grip: new THREE.Vector3(0, .05, 0), tip: new THREE.Vector3(0, .185, 0) };
}
export function buildTestTube(THREE, o = {}) {     // test tube with a little liquid (the fluorine test)
  const g = new THREE.Group(); g.add(cyl(THREE, .014, .17, std(THREE, '#e0f0ff', .05, 0, { transparent: true, opacity: .4 }), .085));
  g.add(cyl(THREE, .012, .05, std(THREE, o.liquid || '#7ad0a8', .2, 0, { transparent: true, opacity: .85 }), .03));
  return { group: g, grip: new THREE.Vector3(0, .1, 0), tip: new THREE.Vector3(0, .17, 0) };
}
export function buildSkull(THREE, o = {}) {        // the Piltdown reconstruction, held up: pale plaster cranium, stained fragments, dark ape jaw
  const g = new THREE.Group(), pl = std(THREE, '#ecdfc6', .8), bone = std(THREE, '#6a4426', .55), dark = std(THREE, '#1a120c', .9);
  const c = new THREE.Mesh(new THREE.SphereGeometry(.1, 24, 18), pl); c.scale.set(.92, 1.0, 1.15); c.position.y = .14; c.castShadow = true; g.add(c);
  for (const [a, b] of [[.5, .6], [2.0, .8], [-.8, 1.1], [3.2, .4]]) { const p = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 8), bone); p.position.set(Math.cos(a) * Math.sin(b) * .09, .14 + Math.cos(b) * .09, Math.sin(a) * Math.sin(b) * .1); p.scale.set(1, .4, 1); p.lookAt(p.position.clone().multiplyScalar(3)); g.add(p); }
  for (const sx of [-.035, .035]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), dark); e.position.set(sx, .13, .095); e.scale.set(1, .6, .5); g.add(e); }
  const j = new THREE.Mesh(new THREE.TorusGeometry(.055, .015, 8, 18, Math.PI), bone); j.position.set(0, .05, .03); j.rotation.set(Math.PI / 2 + .3, 0, Math.PI); j.scale.set(1, 1.3, 1); g.add(j);
  return { group: g, grip: new THREE.Vector3(0, .02, 0), tip: new THREE.Vector3(0, .24, 0) };
}
export function buildBone(THREE, o = {}) {         // a stained bone tool / fragment held up for the camera
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .3, 6, 12), std(THREE, '#7a5430', .55)); m.position.y = .17; m.scale.set(1.6, 1, .6); m.castShadow = true; g.add(m);
  return { group: g, grip: new THREE.Vector3(0, .03, 0), tip: new THREE.Vector3(0, .34, 0) };
}
export function buildKebab(THREE, o = {}) {        // a doner wrap on a skewer: flatbread cone, meat strips, lettuce
  const g = new THREE.Group(); g.add(cyl(THREE, .004, .3, std(THREE, '#c0c4c8', .3, .8), .15));
  const w = new THREE.Mesh(new THREE.ConeGeometry(.055, .17, 16, 1, true), std(THREE, '#f0d098', .8, 0, { side: THREE.DoubleSide, emissive: '#5a4020' })); w.position.y = .2; w.rotation.x = Math.PI; w.castShadow = true; g.add(w);
  const m = new THREE.Mesh(new THREE.SphereGeometry(.048, 14, 10), std(THREE, '#b8562a', .7, 0, { emissive: '#3a1408' })); m.position.y = .28; m.scale.set(1, .55, 1); g.add(m);
  const l = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), std(THREE, '#58b030', .7)); l.position.set(.025, .3, .01); l.scale.set(1, .5, 1); g.add(l);
  return { group: g, grip: new THREE.Vector3(0, .05, 0), tip: new THREE.Vector3(0, .3, 0) };
}
export function buildSaw(THREE, o = {}) {          // a small hand saw: red handle, steel blade with teeth
  const g = new THREE.Group(); g.add(cyl(THREE, .018, .1, std(THREE, '#c83228', .5), .05));
  const bl = new THREE.Mesh(new THREE.BoxGeometry(.06, .26, .004), std(THREE, '#b8bcc2', .3, .85)); bl.position.set(.012, .23, 0); bl.castShadow = true; g.add(bl);
  for (let i = 0; i < 9; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.007, .014, 4), bl.material); t.position.set(.045, .12 + i * .026, 0); t.rotation.z = -Math.PI / 2; g.add(t); }
  return { group: g, grip: new THREE.Vector3(0, .05, 0), tip: new THREE.Vector3(.03, .34, 0) };
}
export function buildSyringe(THREE, o = {}) {      // a surgical syringe: clear barrel with red, plunger, long needle
  const g = new THREE.Group(); g.add(cyl(THREE, .022, .03, std(THREE, '#f0f0f0', .4), .015, .03));
  g.add(cyl(THREE, .018, .16, std(THREE, '#e8f4ff', .05, 0, { transparent: true, opacity: .45 }), .11));
  g.add(cyl(THREE, .015, .08, std(THREE, '#c01818', .3, 0, { emissive: '#400000' }), .15));
  g.add(cyl(THREE, .0025, .12, std(THREE, '#d8dce0', .2, .9), .25));
  return { group: g, grip: new THREE.Vector3(0, .05, 0), tip: new THREE.Vector3(0, .31, 0) };
}
export function buildBloodCup(THREE, o = {}) {     // a tall glass of red "juice" with a bendy straw
  const g = new THREE.Group(); g.add(cyl(THREE, .04, .16, std(THREE, '#e8f4ff', .05, 0, { transparent: true, opacity: .35 }), .08, .046));
  g.add(cyl(THREE, .037, .12, std(THREE, '#e02020', .25, 0, { emissive: '#a00808' }), .065, .042));
  const s = cyl(THREE, .005, .2, std(THREE, '#ff7ab0', .4), .2); s.position.x = .015; s.rotation.z = -.25; g.add(s);
  return { group: g, grip: new THREE.Vector3(0, .07, 0), tip: new THREE.Vector3(.04, .3, 0) };
}

// STORY THINGS PASSED HAND TO HAND (2026-12, "characters interact with objects with each other": +loaf>lena in the script).
// Same contract: (THREE, opts) -> { group, grip, tip }, long axis +Y, the fist closes on "grip". Sized to read on a 1.2-1.8 m card.
const ball = (THREE, r, mt, x, y, z, s = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mt); m.position.set(x, y, z); m.scale.set(...s); m.castShadow = true; return m; };
export function buildLoaf(THREE, o = {}) {          // a crusty loaf half wrapped in paper
  const g = new THREE.Group(), crust = std(THREE, '#c07a32', .75, 0, { emissive: '#3a1c08' }), paper = std(THREE, '#efe2c4', .9, 0, { side: THREE.DoubleSide });
  g.add(ball(THREE, .1, crust, 0, .17, 0, [1, 1.7, .95]));
  for (const y of [.1, .17, .24]) { const c = new THREE.Mesh(new THREE.TorusGeometry(.07, .008, 6, 16, Math.PI), std(THREE, '#e8b870', .8)); c.position.set(0, y, .085); c.rotation.z = -.4; g.add(c); }
  const w = new THREE.Mesh(new THREE.CylinderGeometry(.115, .1, .14, 16, 1, true), paper); w.position.y = .06; g.add(w);
  return { group: g, grip: new THREE.Vector3(0, .05, 0), tip: new THREE.Vector3(0, .32, 0) };
}
export function buildApple(THREE, o = {}) {         // a shiny red apple with a stalk and a leaf
  const g = new THREE.Group(); g.add(ball(THREE, .085, std(THREE, '#d22a22', .25, 0, { emissive: '#3a0404' }), 0, .09, 0, [1, .92, 1]));
  g.add(cyl(THREE, .006, .05, std(THREE, '#5a3a1a', .8), .19));
  const lf = ball(THREE, .03, std(THREE, '#4aa030', .6), .025, .19, 0, [1.4, .3, .7]); lf.rotation.z = -.5; g.add(lf);
  return { group: g, grip: new THREE.Vector3(0, .02, 0), tip: new THREE.Vector3(0, .2, 0) };
}
export function buildPurse(THREE, o = {}) {         // a leather coin purse tied at the neck, a gold coin peeping out
  const g = new THREE.Group(), lea = std(THREE, o.col || '#c8884a', .55, 0, { emissive: '#6a3a10' });
  g.add(ball(THREE, .085, lea, 0, .085, 0, [1, .9, .85]));
  g.add(cyl(THREE, .03, .05, lea, .19, .045)); g.add(cyl(THREE, .034, .015, std(THREE, '#e2b13c', .4, .6), .17));
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .006, 20), std(THREE, '#f0c040', .25, .9, { emissive: '#5a4000' })); c.position.set(.02, .23, 0); c.rotation.x = 1.2; g.add(c);
  return { group: g, grip: new THREE.Vector3(0, .17, 0), tip: new THREE.Vector3(0, .0, 0) };
}
export function buildBox(THREE, o = {}) {           // a small wooden box sealed with red wax
  const g = new THREE.Group(), wood = std(THREE, '#8a5a30', .6);
  const b = new THREE.Mesh(new THREE.BoxGeometry(.22, .15, .16), wood); b.position.y = .075; b.castShadow = true; g.add(b);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(.235, .03, .175), std(THREE, '#6a4020', .6)); lid.position.y = .16; g.add(lid);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .012, 16), std(THREE, '#c01818', .35, 0, { emissive: '#400000' })); s.position.set(0, .1, .085); s.rotation.x = Math.PI / 2; g.add(s);
  return { group: g, grip: new THREE.Vector3(0, .0, 0), tip: new THREE.Vector3(0, .18, 0) };
}
export function buildLetter(THREE, o = {}) {        // a folded letter with a red seal
  const g = new THREE.Group(), p = new THREE.Mesh(new THREE.BoxGeometry(.2, .14, .006), std(THREE, '#f4ecd6', .9)); p.position.y = .08; p.castShadow = true; g.add(p);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .01, 14), std(THREE, '#c01818', .35)); s.position.set(0, .08, .006); s.rotation.x = Math.PI / 2; g.add(s);
  return { group: g, grip: new THREE.Vector3(-.07, .03, 0), tip: new THREE.Vector3(.08, .14, 0) };
}
export function buildKey(THREE, o = {}) {           // a big old iron key, ring bow, two-tooth bit
  const g = new THREE.Group(), iron = std(THREE, '#55585e', .35, .8);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 8, 20), iron); bow.position.y = .05; g.add(bow);
  g.add(cyl(THREE, .01, .22, iron, .2));
  for (const y of [.28, .31]) { const t = new THREE.Mesh(new THREE.BoxGeometry(.045, .018, .012), iron); t.position.set(.025, y, 0); g.add(t); }
  return { group: g, grip: new THREE.Vector3(0, .05, 0), tip: new THREE.Vector3(0, .31, 0) };
}
export function buildCoin(THREE, o = {}) {          // one gold coin held up between finger and thumb
  const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .01, 26), std(THREE, '#f0c040', .2, .95, { emissive: '#6a4a00' })); c.rotation.x = Math.PI / 2; c.position.y = .06; g.add(c);
  return { group: g, grip: new THREE.Vector3(0, .02, 0), tip: new THREE.Vector3(0, .1, 0) };
}
export function buildScarf(THREE, o = {}) {         // a folded red scarf hanging from the hand, fringe at the end
  const g = new THREE.Group(), red = std(THREE, '#c8322c', .85, 0, { side: THREE.DoubleSide });
  for (const [x, l] of [[-.03, .42], [.04, .36]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.09, l, .02), red); s.position.set(x, -l / 2 + .02, 0); s.castShadow = true; g.add(s); }
  return { group: g, grip: new THREE.Vector3(0, .0, 0), tip: new THREE.Vector3(0, -.42, 0) };
}
export function buildCoat(THREE, o = {}) {          // an old torn coat held up by the collar
  const g = new THREE.Group(), cl = std(THREE, o.col || '#6b6152', .9, 0, { side: THREE.DoubleSide });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(.16, .26, .7, 12, 1, true), cl); b.position.y = -.37; b.castShadow = true; g.add(b);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .45, 8), cl); a.position.set(s * .22, -.3, 0); a.rotation.z = s * .25; g.add(a); }
  const p = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .02), std(THREE, '#857a66', .9)); p.position.set(.08, -.5, .2); g.add(p);
  return { group: g, grip: new THREE.Vector3(0, -.02, 0), tip: new THREE.Vector3(0, -.72, 0) };
}
