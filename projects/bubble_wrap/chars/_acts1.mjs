// ================================================================ THE ACTS
const PALMS = [{ f: .6, d: .1, bow: .5 }, { f: .6, d: .1, bow: .5 }];
const shrug = s => [{ lx: -200, ly: 470 - 90 * s, bow: .9 }, { lx: 200, ly: 470 - 90 * s, bow: .9 }];
const facepalm = { lx: 30, ly: 190, over: true, bow: .6 };
const MOUTH = (dir = 1) => [dir * 34, 290];
const toMouth = (dir = 1, dx = 0) => ({ lx: dir * 70 + dx, ly: 300, over: true, bow: .6 });
const SEAT = (c, m = .5) => G - m * c.rpm;     // seat top m metres above the floor, in rig units
// a smoker standing around: drags every ~2 s, puffs float up
function smoker(ch, t, view, dir, o = {}, ph = 0) {
  const drag = tk([[0, 0], [.3, 1], [.9, 1], [1.2, 0], [2.2, 0]], (t + ph) % 2.2);
  return { P: stand(ch, view, dir, { hands: [o.hip ? HIPS[0] : REST, drag > .3 ? toMouth(dir) : { lx: dir * 150, ly: 520, bow: .7 }], held: [{ hand: 1, svg: P_.cig(-20 * dir, true, t) }], face: o.face || 'k:standard', blink: blink(t, 2, ph), head: o.head || 0, ...(o.P || {}) }, breathe(t, 3)),
    front: FX2.puffs(dir * 60, 200, t + ph, 3, .9) };
}
function seated(ch, c, view, dir, m, o = {}, dy = 0) { return sit(ch, view, dir, SEAT(c, m), { hands: [REST, REST], ...o }, dy); }
const UP2 = (x1, x2, y) => [{ lx: x1, ly: y, over: true, bow: .5 }, { lx: x2, ly: y, over: true, bow: .5 }];
const BEHIND = dir => ({ lx: -dir * 70, ly: 600, bow: .8 });
const jump = (t, t0, T = .45, h = 120) => (t > t0 && t < t0 + T) ? -h * sin(PI * (t - t0) / T) : 0;

const ACT1 = {
  // ---------- 1. garage hook (4.21 s): Hank holds the first sheet up to the light; Earl can't resist: POP
  '1:r01_hank': (t, c) => { const { ch } = c, pull = tk([[1.75, 0], [2.0, 1, 'out']], t), sx = 170 - 70 * pull, sy = 380 + 40 * pull;
    const k = seg(t, [0, 1.75, 2.55]), twitch = k === 1 ? 5 * sin(t * 55) : 0;
    return { P: stand(ch, '34', 1, { hands: UP2(sx - 125, sx + 125, sy - 60), face: k === 0 ? 'starstruck' : k === 1 ? 'bruh' : 'sideeye', head: k === 0 ? -10 : twitch + (k === 2 ? 6 : 0), blink: k === 2 ? blink(t, 1.5) : null }, breathe(t, 3) + (k === 1 && t < 1.9 ? -20 : 0)),
      front: P2.sheet(240, 180, t > 1.75 ? .05 : 0, -5 * pull)(sx, sy) + (k === 0 ? FX.sparkle(sx + 70, sy - 200, .45 + .2 * sin(t * 9), t * 140) + FX.sparkle(sx - 90, sy - 120, .3, -t * 100) : '') }; },
  '1:r01_earl': (t, c) => { const { ch } = c, S = theirs(c, 'hank', 285, 300);
    const reach = tk([[.9, 0], [1.7, 1, 'io']], t), back = tk([[2.5, 0], [2.8, 1, 'out']], t);
    const rest = { lx: -120, ly: 520, bow: .7 }, H = back > 0 ? BEHIND(-1) : { lx: rest.lx + (S[0] - rest.lx) * reach, ly: rest.ly + (S[1] - rest.ly) * reach, bow: .3 };
    return { P: stand(ch, '34', -1, { hands: [H, REST], face: t < 1.75 ? 'troll' : t < 2.5 ? 'delight' : 'awkward', head: t < 1.75 ? -8 * reach : 4, blink: blink(t, 1.6, .3) }, breathe(t, 3, 2.4, .3) + (t > 2.5 ? -10 * back : 0)),
      front: FX3.pop(S[0], S[1] - 40, (t - 1.72) / .5, 1.3) }; },

  // ---------- 2. two shower curtains (7.33 s): show the curtains, feed the heat press, out comes bubble wrap; Earl pops one
  '2:r02_hank': (t, c) => { const { ch } = c, PR = pt(c, 'press', [380, 340]), W = pt(c, 'wheel', [140, 300]);
    let fr = t > .3 && t < 2.4 ? FX2.label(300, -230, '1957', 100, (t - .3) / .3, '#ffd23a') : '';
    if (t < 3.3) { const toss = tk([[2.85, 0], [3.3, 1, 'in']], t), C = lerpP([-200, 90], [PR[0], PR[1] - 120], toss);
      return { P: stand(ch, '34', 1, { hands: toss > 0 ? [REST, { lx: 140, ly: 250, bow: .3 }] : [REST, { lx: -150, ly: 120 + 10 * sin(t * 3), over: true, bow: .5 }], face: 'k:happy', head: -4, blink: blink(t, 1.8) }, breathe(t, 3)),
        front: fr + P2.curtain('duck', t * 3, 8 * sin(t * 2) + 40 * toss, 1 - .7 * toss)(C[0], C[1]) }; }
    if (t < 5.0) { const a = (t - 3.3) * 6;
      return { P: stand(ch, '34', 1, { rot: 6, hands: [{ lx: 60, ly: 480, bow: .6 }, at(W, 45 * cos(a), 45 * sin(a))], face: 'strain', head: 6, blink: blink(t, 1.4) }, 0),
        front: FX2.puffs(PR[0] + 40, PR[1] - 60, t, 3, .8) }; }
    const lift = tk([[5.0, 0], [5.45, 1, 'back']], t), sx = 250, sy = 470 - 160 * lift, point = t > 6.2;
    return { P: stand(ch, point ? 'front' : '34', 1, { hands: point ? [{ lx: -60, ly: 470, bow: .7 }, { lx: 200, ly: 300, bow: .2 }] : UP2(sx - 165, sx + 165, sy - 70), face: point ? 'k:smirk' : 'proud', head: -6, blink: blink(t, 2) }, 0),
      front: (point ? P2.sheet(320, 210, .02)(330, 560) : P2.sheet(320, 210, 0)(sx, sy)) + (lift > .5 && !point ? FX2.stars(sx, sy - 260, t) : '') + (t < 5.6 ? FX2.puffs(PR[0] + 40, PR[1] - 60, t, 2, .6) : '') }; },
  '2:r02_earl': (t, c) => { const { ch } = c, L = pt(c, 'lever', [325, 43]), PR = pt(c, 'press', [-215, 360]);
    if (t < 3.3) { const toss = tk([[2.9, 0], [3.3, 1, 'in']], t), C = lerpP([210, 110], [PR[0] + 60, PR[1] - 120], toss);
      return { P: stand(ch, '34', -1, { hands: toss > 0 ? [{ lx: -140, ly: 260, bow: .3 }, REST] : [REST, { lx: 150, ly: 140 + 10 * sin(t * 3 + 1), over: true, bow: .5 }], face: t < 1.6 ? 'k:happy' : 'troll', head: 6 * sin(t * 2), blink: blink(t, 1.5, .3) }, breathe(t, 3, 2.4, .3)),
        front: P2.curtain('flower', t * 3 + 2, -8 * sin(t * 2) - 40 * toss, 1 - .7 * toss)(C[0], C[1]) }; }
    if (t < 5.0) { const pull = .5 + .5 * sin((t - 3.3) * 5 - PI / 2);
      return { P: stand(ch, 'front', -1, { hands: [at(L, -20, 40 + 140 * pull), at(L, 20, 40 + 140 * pull)], face: 'strain', blink: 'closed' }, 70 * pull) }; }
    const hug = tk([[5.1, 0], [5.5, 1, 'out']], t), S = theirs(c, 'hank', 410, 360);
    if (t < 6.3) return { P: stand(ch, '34', -1, { hands: [{ lx: S[0] + 40, ly: S[1] - 60, over: true, bow: .6 }, { lx: S[0] + 60, ly: S[1] + 60, over: true, bow: .6 }], face: 'heartEyes', head: -14 * hug, rot: -8 * hug, pivot: [0, G] }, 0), shift: [-120 * hug, 0] };
    const S2 = theirs(c, 'hank', 450, 470), poke = tk([[6.4, 0], [6.65, 1, 'out'], [6.95, 0]], t);
    return { P: stand(ch, '34', -1, { hands: [t > 6.95 ? BEHIND(-1) : { lx: -60 + (S2[0] + 120 + 60) * poke, ly: 480 + (S2[1] - 480) * poke, bow: .3 }, REST], face: t < 6.65 ? 'troll' : 'awkward', head: 4, blink: blink(t, 1.3) }, 0), shift: [-120, 0],
      front: FX3.pop(S2[0] + 120, S2[1] - 30, (t - 6.62) / .5, .9, 'pop') }; },

  // ---------- 3. wallpaper (2.2 s): Hank smooths bubble wallpaper on; the lady is unimpressed; Earl pops the leftover roll
  '3:r03_lady': (t, c) => { const { ch } = c;
    if (t < 1.45) return { P: stand(ch, '34', 1, { hands: CROSS, face: t < .8 ? 'sus' : 'disgust', head: 6, blink: blink(t, 1.2) }, breathe(t, 3)) };
    return { P: walk(ch, t - 1.45, { dir: -1, x0: 0, T: .22, S: 64, face: 'disgust' }) }; },
  '3:r03_hank': (t, c) => { const { ch } = c, Wl = pt(c, 'wall', [-40, 220]);
    if (t < 1.0) { const sw = sin(t * 12);
      return { P: stand(ch, 'back', -1, { hands: [at(Wl, -40 + 60 * sw, 120), { lx: 120, ly: 470, bow: .7 }], held: [{ hand: 0, svg: P2.brush(10 + 30 * sw) }], face: 'k:standard' }, 0) }; }
    const ta = tk([[1.0, 0], [1.25, 1, 'back']], t);
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -150 - 80 * ta, ly: 420 - 160 * ta, bow: .3 }, { lx: 150 + 80 * ta, ly: 420 - 160 * ta, bow: .3 }], held: [{ hand: 0, svg: P2.brush(-30) }], face: t > 1.6 ? 'awkward' : 'k:happy', blink: blink(t, 1.4) }, 0),
      front: FX.sparkle(0, 40, .5 * ta, t * 120) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, sq = sin(t * 18);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -150 + 20 * sq, ly: 420, over: true, bow: .5 }, { lx: -10 - 20 * sq, ly: 430, over: true, bow: .5 }], face: t < .7 ? 'troll' : 'delight', head: 8, blink: blink(t, 1.1) }, 0),
      front: P2.sheet(230, 140, clamp((t - .4) / 1.6) * .9)(-80, 500) + FX3.pops(t, [[.45, -150, 380], [.8, -20, 400], [1.1, -110, 330], [1.4, 0, 340], [1.7, -170, 420], [1.95, -60, 360]], .75) }; },

  // ---------- 4. greenhouse (4.77 s): SOLD: 0; wrap the greenhouse; Earl stomps the roof; tomato dies: FLOP #2
  '4:r04_hank': (t, c) => { const { ch } = c, Pl = pt(c, 'plant', [725, 345]), R = pt(c, 'roof', [360, -255]);
    if (t < 1.5) return { P: stand(ch, '34', 1, { rot: 8, hands: UP2(60, 200, 470), face: 'tired', head: 12, blink: blink(t, 1.2) }, 0),
      front: P2.roll(.75, 0)(130, 470) + FX2.label(130, -60, 'SOLD: 0', 70, (t - .35) / .3, '#ffffff', '#c83a3a') };
    if (t < 3.5) return { P: stand(ch, '34', 1, { hands: [REST, at(R, -80, 200)], face: 'k:smirk', head: -10, blink: blink(t, 1.6) }, breathe(t, 3)),
      front: FX.shine(R[0] - 50, R[1] + 200, t) };
    const wilt = tk([[3.55, 0], [4.0, 1, 'in']], t), sign = t > 4.0;
    return { P: stand(ch, '34', 1, { hands: [sign ? { lx: -170, ly: 250, bow: .3 } : REST, { lx: 140, ly: 460, bow: .6 }], held: sign ? [{ hand: 0, svg: P2.board('FLOP #2', -6) }] : [], face: 'deadInside', head: 4 }, 0),
      front: P2.tomato(wilt)(Pl[0] - 120, Pl[1] + 200) }; },
  '4:r04_gardener': (t, c) => { const { ch } = c;
    if (t < 3.75) { const pour = tk([[.4, 0], [.7, 1], [1.6, 1], [1.9, 0]], t);
      return { P: stand(ch, '34', -1, { hands: [{ lx: -140 - 40 * pour, ly: 470 - 60 * pour, bow: .5 }, REST], held: [{ hand: 0, svg: P_.can(-60 * pour) }], face: t > 1.9 ? 'sus' : 'tired', head: t > 1.9 ? -8 : 4, blink: blink(t, 1.9) }, breathe(t, 3)),
        front: pour > .6 ? FX2.drips(-260, 470, t) : '' }; }
    return { P: walk(ch, t - 3.75, { dir: 1, x0: 0, T: .24, S: 58, face: 'disgust' }) }; },
  '4:r04_earl': (t, c) => { const { ch } = c, w = 1.4, ph = (t % w) / w, dir = ph < .5 ? 1 : -1, x = (ph < .5 ? ph * 2 : 2 - ph * 2) * 360 - 180;
    const step = ((t * 2.8) | 0), hop = -40 * abs(sin(t * 2.8 * PI));
    const pops = Array.from({ length: 13 }, (_, i) => [.2 + i * .357, 0, 0]).map(([t0]) => { const xx = ((t0 % w) / w < .5 ? ((t0 % w) / w) * 2 : 2 - ((t0 % w) / w) * 2) * 360 - 180; return [t0, xx, 880, 'POP!']; });
    return { P: stand(ch, '34', dir, { x, hands: [{ lx: x - 170, ly: 300, bow: .3 }, { lx: x + 170, ly: 300, bow: .3 }], face: 'delight', head: 4 * sin(t * 9) }, hop), front: FX3.pops(t, pops, 1.0) }; },

  // ---------- 5. Sealed Air (4.44 s): sign goes up, handshake (Earl pops with the other hand), phone + AIR CAP flyer
  '5:r05_hank': (t, c) => { const { ch } = c, Sg = pt(c, 'sign', [300, -20]);
    let fr = FX2.label(-150, -300, '1960', 100, (t - .3) / .3, '#ffd23a');
    if (t < 1.0) return { P: stand(ch, '34', 1, { hands: [REST, at(Sg, -60, 160 + 15 * sin(t * 20))], face: 'k:happy', head: -14, blink: blink(t, 1.5) }, -10), front: fr };
    if (t < 3.0) { const shake = 25 * sin(t * 22) * (t > 1.2 && t < 2.6);
      return { P: stand(ch, '34', 1, { hands: [REST, { lx: 300, ly: 480 + shake, bow: .4 }], face: 'proud', head: -4, blink: blink(t, 1.8) }, 0), front: fr + FX3.confetti(300, -80, t, (t - 1.9) / 1.2) }; }
    return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 70, ly: 230, over: true, bow: .5 }], held: [{ hand: 1, svg: P2.handset(-15) }], face: 'k:open', viseme: talk(t), blink: blink(t, 1.6) }, 0), front: FX3.confetti(300, -80, t, (t - 1.9) / 1.2) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, H = theirs(c, 'hank', 300, 480);
    if (t < 1.0) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330 + 30 * abs(sin(t * 10)), over: true }, { lx: 60, ly: 330 + 30 * abs(sin(t * 10 + 1)), over: true }], face: 'delight', blink: blink(t, 1.3) }, jump(t, .2, .4, 60)) };
    if (t < 3.0) { const shake = 25 * sin(t * 22) * (t > 1.2 && t < 2.6), sq = (t * 3) % 1;
      return { P: stand(ch, '34', -1, { hands: [{ lx: H[0] + 20, ly: H[1] + shake, bow: .4 }, { lx: 120, ly: 420, over: true, bow: .5 }], face: t > 1.5 ? 'troll' : 'proud', head: 4, blink: blink(t, 1.5) }, 0),
        front: P2.sheet(150, 110, clamp((t - 1.3) / 1.6) * .8)(160, 470) + FX3.pops(t, [[1.45, 160, 350], [1.85, 120, 340], [2.25, 190, 330], [2.65, 140, 345]], .7) }; }
    const wv = sin(t * 14);
    return { P: stand(ch, 'front', -1, { hands: [{ lx: -150 + 40 * wv, ly: 140, bow: .3 }, REST], held: [{ hand: 0, svg: P2.flyer('AIR CAP!', 12 * wv) }], face: 'delight', blink: blink(t, 1.2) }, jump(t, 3.3, .35, 50)) }; },

  // ---------- 6. sawdust & newspaper -> CRASH; then wrap the IBM 1401; Earl pops it, Hank slaps his hand
  '6:r06_mover': (t, c) => { const { ch } = c, Cr = pt(c, 'crate', [-233, 520]);
    if (t < 1.1) { const put = tk([[.2, 0], [.9, 1, 'io']], t), V = lerpP([120, 380], [Cr[0], Cr[1] - 30], put);
      return { P: stand(ch, '34', -1, { rot: -10 * put, hands: [{ lx: V[0] - 50, ly: V[1] - 60, bow: .4 }, { lx: V[0] + 50, ly: V[1] - 60, bow: .4 }], face: 'k:standard', head: 8, blink: blink(t, 1.6) }, 0),
        front: P2.vase(0)(V[0], V[1]) }; }
    if (t < 2.7) return { P: stand(ch, '34', -1, { rot: -8, hands: [at(Cr, 40, -160), { lx: -60, ly: 300, over: true, bow: .4 }], held: [{ hand: 0, svg: P2.sack(-110) }], face: t > 2.2 ? 'sick' : 'k:standard', head: t > 2.2 ? -10 : 6, blink: blink(t, 1.3) }, 0),
      front: FX.grains(Cr[0] - 20, Cr[1] - 150, t) + FX.grains(Cr[0] + 20, Cr[1] - 150, t + .3) };
    if (t < 3.2) { const ach = tk([[2.7, 0], [2.85, 1, 'out'], [3.1, .5]], t);
      return { P: stand(ch, '34', -1, { rot: 14 * ach, pivot: [0, G], hands: [{ lx: -70, ly: 300, over: true }, REST], face: 'scream', blink: 'closed' }, 0), front: FX2.bang(60, 120, 'ACHOO!', (t - 2.75) / .45, 64) }; }
    const sh = tk([[3.3, 0], [3.55, 1, 'out'], [4.1, 0]], t);
    if (t < 4.2) return { P: stand(ch, 'front', 1, { hands: shrug(sh), face: 'awkward', head: 6 }, 0), front: FX3.shards(Cr[0] + 60, Cr[1] - 40, (t - 2.95) / .5) + FX3.pop(Cr[0] + 200, Cr[1] - 200, (t - 2.95) / .6, 1.4, 'CRASH!', '#ff8a3a') };
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 120, ly: 440, bow: .6 }], face: t > 6.3 ? 'jawdrop' : 'sus', head: -6, blink: blink(t, 2.1) }, breathe(t, 3)) }; },
  '6:r06_hank': (t, c) => { const { ch } = c, I = pt(c, 'ibm', [353, 333]), IT = pt(c, 'ibm_top', [330, 220]);
    if (t < 3.0) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 360, over: true, bow: .5 }, REST], face: t > 2.0 ? 'sus' : 'k:standard', head: 6, blink: blink(t, 1.9) }, breathe(t, 3)) };
    if (t < 4.05) return { P: stand(ch, '34', -1, { hands: [facepalm, REST], face: 'deadInside', head: 10 }, 0) };
    const cover = tk([[4.6, 0], [6.4, 1, 'io']], t), wrapH = 40 + 420 * cover, sw = sin(t * 9);
    let fr = `<rect x="${I[0] - 200}" y="${IT[1] - 30}" width="400" height="${wrapH}" rx="16" fill="${BUBF}" fill-opacity=".8" stroke="${INK}" stroke-width="7"/>` + `<g transform="translate(${I[0]},${IT[1] - 30 + wrapH})">${bubGrid(380, wrapH - 10, t > 7.3 ? .03 : 0)}</g>`;
    if (t > 6.6) fr += P2.bow(.9 * ease.out(clamp((t - 6.6) / .3)))(I[0], IT[1] + 40);
    if (t < 6.6) return { P: stand(ch, '34', 1, { hands: [at(I, -170, -100 + wrapH * .6 + 30 * sw), at(I, 170, -100 + wrapH * .6 - 30 * sw)], face: t < 4.6 ? 'starstruck' : 'strain', head: -6, blink: blink(t, 1.5) }, 0), front: fr };
    const slap = tk([[7.55, 0], [7.75, 1, 'out'], [8.1, .6]], t);
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 260 + 120 * slap, ly: 420 - 140 * slap + 120 * (1 - slap), bow: .3 }], face: t > 7.4 ? 'rage' : 'proud', head: t > 7.4 ? 8 : -6, blink: blink(t, 1.8) }, 0),
      front: fr + (t > 7.7 ? FX2.bang(I[0] + 240, IT[1] + 60, 'SLAP!', (t - 7.7) / .5, 60, '#ffe08a') : '') }; },
  '6:r06_earl': (t, c) => { const { ch } = c, I = pt(c, 'ibm', [-504, 383]), Ro = pt(c, 'roll', [759, 857]);
    if (t < 4.1) { const k = t > 3.0 && t < 3.6;
      return { P: stand(ch, '34', -1, { hands: [k ? { lx: -40, ly: 300, over: true } : { lx: -110, ly: 470, bow: .6 }, REST], face: k ? 'jawdrop' : 'k:standard', head: 4, blink: blink(t, 1.7) }, breathe(t, 3, 2.4, .4)) }; }
    if (t < 6.6) { const pull = (t - 4.1) * 1.6, ex = -150 - 60 * sin(pull * 2);
      return { P: stand(ch, '34', -1, { rot: -6, hands: [{ lx: ex, ly: 470, bow: .5 }, { lx: ex + 70, ly: 500, bow: .5 }], face: 'delight', head: 6, blink: blink(t, 1.3) }, 0),
        front: `<rect x="${I[0] + 200}" y="${430}" width="${ex + 60 - I[0] - 200}" height="120" fill="${BUBF}" fill-opacity=".85" stroke="${INK}" stroke-width="6"/>` + `<g transform="translate(${(I[0] + 260 + ex) / 2},550)">${bubGrid(Math.max(40, ex - I[0] - 210), 110)}</g>` }; }
    const step = tk([[6.6, 0], [7.1, 1, 'io']], t), poke = tk([[7.1, 0], [7.4, 1, 'out']], t), hit = t > 7.75;
    return { P: stand(ch, '34', -1, { hands: [hit ? { lx: -30, ly: 340, over: true } : { lx: -130 - 90 * poke, ly: 420 - 40 * poke, bow: .3 }, REST], face: hit ? 'wail' : 'troll', head: hit ? 10 : -4 }, hit ? jump(t, 7.75, .3, 60) : 0), shift: [-260 * step, 0],
      front: FX3.pop(-220, 360, (t - 7.35) / .45, .8, 'pop') }; },
};
