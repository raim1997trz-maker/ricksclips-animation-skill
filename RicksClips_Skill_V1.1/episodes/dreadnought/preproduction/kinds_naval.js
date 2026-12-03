  // ---------------------------------------------------------------- 1910 NAVAL + EDWARDIAN SETS (Dreadnought hoax, 2026-12)
  // deck (a battleship's quarterdeck: turret, funnels, tripod mast, rails, sea all round), harbour (a stone jetty, the admiral's steam
  // launch, HMS Dreadnought at anchor in the bay), cabin (an admiral's panelled day cabin with portholes), costumier (a theatrical
  // costumier's fitting room), wireless (a riveted steel wireless room with a spark transmitter and a torpedo on its cradle),
  // press (a newspaper press hall: a rotary press with turning rollers and stacks of papers).
  const NAVAL = ['deck', 'harbour', 'cabin', 'costumier', 'wireless', 'press'];
  if (NAVAL.includes(kind)) {
    const GREY = '#7d8690', GREY2 = '#5f6872', DARK = '#2a2e34', BRASS = '#b8913a', TEAK = '#a07850';
    const metal = (col, rough = .5) => (PB ? PB.metal('steel', { color: col, rough }) : toon(col));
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
      mesh(new THREE.BoxGeometry(6.2, .25, 6.6), '#6c747e', 'turret_roof', 'metal', [tx, ty, 3.6]);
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
      const launch = groupFrom(li0, 'launch', B2T([5.6, 3.2, 0])); launch.position.copy(B2T([5.6, 3.2, 0]));
      anims.push((lt) => { launch.position.y = .08 * Math.sin(lt * 1.4); launch.rotation.z = .025 * Math.sin(lt * 1.1); launch.rotation.x = .015 * Math.sin(lt * .9 + 1); });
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
