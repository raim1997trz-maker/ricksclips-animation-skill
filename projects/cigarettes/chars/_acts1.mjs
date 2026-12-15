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

const ACT1 = {
  // ---------- 1. office in smoke (1.98 s): Hank fans the smoke and coughs; Earl's matches die and a cloud eats his head
  '1:r01_office1': (t, c) => smoker(c.ch, t, 'front', 1, { face: 'tired' }, .3),
  '1:r01_office2': (t, c) => smoker(c.ch, t, '34', -1, { face: 'k:happy', hip: true }, 1.1),
  '1:r01_hank': (t, c) => { const { ch } = c, fan = sin(t * 18), cough = t > 1.25 ? tk([[1.25, 0], [1.4, 1, 'out'], [1.8, .3]], t) : 0;
    return { P: stand(ch, '34', 1, { rot: -6 * cough, hands: [{ lx: 90 + 70 * fan, ly: 250, over: true, bow: .3 }, cough > .2 ? { lx: 60, ly: 300, over: true } : REST], face: cough > .2 ? 'disgust' : 'sideeye', head: -4 + 8 * cough, blink: blink(t, 1.1) }, 10 * cough),
      front: FX2.cloud(160 + 80 * sin(t * 2), 180, .9, .55) + FX2.cough(120, 290, (t - 1.3) / .6, 1) +
        (t > 1.3 ? P_.paper('', .45, 200 * (t - 1.3))(260 + 500 * (t - 1.3), 520 - 300 * (t - 1.3)) : '') }; },
  '1:r01_earl': (t, c) => { const { ch } = c;
    const lit = t < .15 ? 0 : t < .45 ? 1 : t < .75 ? -1 : t < 1.0 ? 1 : -1;   // strike, dies, strike, dies
    const strike = (t > .05 && t < .18) || (t > .66 && t < .8) ? 1 : 0;
    const swallow = tk([[1.15, 0], [1.6, 1, 'out']], t);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330 + 40 * strike, over: true, bow: .5 }, { lx: -10, ly: 330, over: true, bow: .5 }], held: [{ hand: 0, svg: P_.match(lit, -20) }, { hand: 1, svg: P_.cig(-80, false) }],
      face: lit < 0 ? 'confused' : 'k:happy', head: 4, blink: blink(t, 1.3) }, 0),
      front: swallow > 0 ? FX2.cloud(-700 + 680 * swallow, 210, 1.9, .97) : '' }; },

  // ---------- 2. throne room (9.92 s): the leaves arrive, King James reads: nose, brain, lungs. Nobody listened.
  '2:r02_sailor': (t, c) => { const { ch } = c;
    if (t < 2.4) { const up = tk([[.2, 0], [.8, 1, 'out']], t);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 80, ly: 300 - 120 * up, over: true, bow: .5 }, { lx: 150, ly: 320 - 120 * up, bow: .5 }], held: [{ hand: 1, svg: P_.leaf(-10) }], face: 'k:happy', viseme: t > .6 && t < 1.8 ? talk(t) : null }, 0) }; }
    if (t < 8.6) return { P: stand(ch, '34', 1, { hands: [REST, { lx: 120, ly: 420, bow: .6 }], held: [{ hand: 1, svg: P_.leaf(30) }], face: 'k:standard', head: -6, blink: blink(t, 2.1) }, breathe(t, 3)) };
    return smoker(ch, t, '34', 1, { face: 'k:happy' }); },
  '2:r02_king': (t, c) => { const { ch } = c;
    const unroll = tk([[2.1, 0], [3.0, 1, 'out']], t), icons = [['nose', 5.2, -480], ['brain', 6.75, 0], ['lungs', 7.95, 480]];
    const k = seg(t, [0, 5.2, 6.75, 7.95, 8.7]), point = k >= 1 && k <= 3 ? icons[k - 1][2] : null;
    const ring = tk([[8.9, 0], [9.5, 1, 'in']], t), hit = t > 9.5;
    const hands = unroll <= 0 ? [{ lx: -60, ly: 480, over: true, bow: .9 }, { lx: 60, ly: 480, over: true, bow: .9 }]
      : [{ lx: -110, ly: 430, over: true, bow: .6 }, point != null ? { lx: point * .5, ly: -40, bow: .2 } : { lx: 110, ly: 430, over: true, bow: .6 }];
    let fr = unroll > 0 ? P_.longScroll(unroll)(-110, 430) : '';
    for (const [n, t0, x] of icons) fr += FX2.icon(n, x, -330, (t - t0) / .45, 2.1);
    if (t > 8.9) fr += FX2.ring(0, 30 + 60 * ring, 1.4, 1);
    return { P: stand(ch, 'front', 1, { hands, face: hit ? 'deadInside' : unroll > 0 ? (point != null ? 'rage' : 'k:open') : 'sus', viseme: !hit && unroll > 0 && point == null ? talk(t) : null, head: point != null ? -6 : 0, blink: blink(t, 2) }, hit ? 6 : 0), front: fr }; },
  '2:r02_hank_court': (t, c) => { const { ch } = c;
    const nod = [5.3, 6.85, 8.05].reduce((a, t0) => a + Math.max(0, sin(PI * (t - t0) / .35)) * (t > t0 && t < t0 + .35), 0);
    if (t < 8.6) return { P: stand(ch, '34', 1, { hands: [REST, { lx: 110, ly: 440, bow: .6 }], held: [{ hand: 1, svg: P_.pipe(-10, t, false) }], face: 'k:standard', head: -8 + 14 * nod, blink: blink(t, 2.3) }, breathe(t, 3)) };
    const s = tk([[8.6, 0], [8.85, 1, 'out'], [9.2, 0]], t), puff = t > 9.2;
    return { P: stand(ch, '34', 1, { hands: puff ? [REST, toMouth(1, -30)] : shrug(s), held: [{ hand: 1, svg: P_.pipe(-10, t, true) }], face: 'sideeye', head: 4 }, 0),
      front: puff ? FX2.puffs(60, 200, t, 2, .8) : '' }; },
  '2:r02_earl_court': (t, c) => { const { ch } = c;
    const nod = [5.4, 6.95, 8.15].reduce((a, t0) => a + Math.max(0, sin(PI * (t - t0) / .35)) * (t > t0 && t < t0 + .35), 0);
    if (t < 8.8) return { P: stand(ch, '34', -1, { hands: [{ lx: -100, ly: 430, bow: .6 }, REST], held: [{ hand: 0, svg: P_.pipe(10, t, false) }], face: 'k:happy', head: -6 + 14 * nod, blink: blink(t, 1.9, .3) }, breathe(t, 3, 2.4, .3)) };
    if (t < 9.15) return { P: stand(ch, '34', -1, { hands: [toMouth(-1, 30), REST], held: [{ hand: 0, svg: P_.pipe(10, t, true) }], face: 'k:happy', blink: 'closed' }, 0) };
    const u = (t - 9.15) / .75, fly = Math.min(1, u);
    return { who: 'earl_court_x', P: stand(ch, '34', -1, { rot: 10 * sin(t * 30) * (u < .5), hands: [{ lx: -90, ly: 420, bow: .6 }, { lx: -40, ly: 300, over: true }], held: [{ hand: 0, svg: P_.pipe(10, t, true) }], face: 'scream' }, 0),
      front: FX2.cough(-60, 290, u, -1) + FX2.wig(40 + 260 * fly, 120 - 420 * fly + 600 * fly * fly, 200 * fly) }; },

  // ---------- 3. Bonsack's machine (7.05 s): one hand-rolled cigarette vs 120,000 a day; Earl gets buried
  '3:r03_hank_work': (t, c) => { const { ch } = c;
    if (t < 1.6) { const roll = sin(t * 5);
      return { P: stand(ch, '34', 1, { rot: 8, hands: [{ lx: 120 + 10 * roll, ly: 520, over: true, bow: .6 }, { lx: 170 - 10 * roll, ly: 520, over: true, bow: .6 }], held: [{ hand: 1, svg: P_.cig(80 + 20 * roll, false) }], face: 'tired', head: 12, blink: blink(t, 1.6) }, 0) }; }
    if (t < 4.0) { const jump = tk([[1.6, 0], [1.75, 1, 'out'], [2.0, 0]], t);
      return { P: stand(ch, '34', 1, { hands: [{ f: .5, d: -.2 + .3 * jump }, { lx: 170, ly: 500, over: true }], held: [{ hand: 1, svg: P_.cig(80, false) }], face: 'jawdrop', head: -6 }, -50 * jump) }; }
    if (t < 6.2) { const look = sin((t - 4) * 4) > 0;
      return { P: stand(ch, look ? '34' : 'front', 1, { hands: [REST, { lx: 90, ly: 300, over: true, bow: .5 }], held: [{ hand: 1, svg: P_.cig(-90, false) }], face: t > 5.5 ? 'awkward' : 'bruh', head: look ? 6 : -4 }, 0),
        front: FX2.price(260, -80, (t - 5.55) / .35) }; }
    return { P: walk(ch, t - 6.2, { dir: -1, x0: 0, T: .24, S: 60, face: 'deadInside' }), front: FX2.price(260, -80, 2) }; },
  '3:r03_earl_work': (t, c) => { const { ch } = c, belt = pt(c, 'belt', [600, 300]);
    const h = tk([[2.3, 0], [5.4, 1400, 'io']], t), fly = t > 2.0 && t < 5.6;
    if (t < 2.0) { const roll = sin(t * 6);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 100 + 10 * roll, ly: 520, over: true }, { lx: 150 - 10 * roll, ly: 520, over: true }], held: [{ hand: 1, svg: P_.cig(70, false) }], face: 'k:happy', head: 10, blink: blink(t, 1.3) }, 0) }; }
    const panic = sin(t * 22);
    return { P: stand(ch, 'front', 1, { hands: h > 900 ? [{ lx: -60 + 40 * panic, ly: -120, bow: .2 }, REST] : [{ f: .5, d: -.5 + .2 * panic }, { f: .5, d: -.6 - .2 * panic }], face: 'scream', head: 6 * panic }, 0),
      front: (fly ? FX2.flyCig(belt[0], belt[1], 0, 400, t, 8) : '') + FX2.heap(0, G + 10, h, 700) }; },

  // ---------- 4. soldier's ration (3.44 s): biscuit, can, SMOOTH-O; Earl lights up off the lantern and his helmet burns
  '4:r04_hank_sold': (t, c) => { const { ch } = c, R0 = pt(c, 'ration', [500, 500]), E = theirs(c, 'earl_sold', 0, 120);
    const open = tk([[0, 0], [.5, 1, 'out']], t), k = seg(t, [0, .6, 1.0, 1.4, 2.45]);
    const item = [null, P_.biscuit(0), P_.can(0), P_.pack(1)][Math.min(k, 3)];
    let fr = P_.ration(open)(R0[0], R0[1] + 20);
    if (k < 4) { const reach = k === 0 ? at(R0, 0, -60) : { lx: 190, ly: 260, over: true, bow: .4 };
      return { P: stand(ch, '34', 1, { hands: [k === 3 ? { lx: 40, ly: 380, over: true } : REST, reach], held: [...(item ? [{ hand: 1, svg: item }] : []), ...(k === 3 ? [{ hand: 0, svg: P_.biscuit(-10) }] : [])],
        face: k === 3 ? 'confused' : k === 0 ? 'k:standard' : 'sus', head: k === 3 ? 8 * sin(t * 7) : -4, blink: blink(t, 1.4) }, 0), front: fr }; }
    const u = (t - 2.45) / .4;
    return { P: stand(ch, '34', 1, { rot: 10 * Math.min(1, u), hands: [REST, { lx: 260, ly: 220 + 40 * Math.min(1, u), bow: .3 }], held: [{ hand: 1, svg: P_.cup(70 * Math.min(1, u), u < .3) }], face: u > 1 ? 'sideeye' : 'k:smirk' }, 0),
      front: fr + FX2.splash(E[0], E[1], u * .9) }; },
  '4:r04_earl_sold': (t, c) => { const { ch } = c, L = pt(c, 'lantern', [-200, 0]);
    if (t < 1.2) return { P: stand(ch, '34', -1, { rot: -12, hands: [REST, REST], face: 'sus', head: 10, blink: blink(t, 1.1) }, 0) };
    if (t < 1.75) return { P: stand(ch, '34', -1, { rot: -6, hands: [REST, at(L, 30, 120)], held: [{ hand: 1, svg: P_.cig(-30, false) }], face: 'k:happy', head: -12 }, -20) };
    if (t < 2.75) { const hop = abs(sin(t * 14));
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -120, ly: 80, bow: .3 }, { lx: 120, ly: 80, bow: .3 }], face: 'scream' }, -60 * hop), front: FX2.fire(0, 70 - 60 * hop, t, 1.1) }; }
    return { P: stand(ch, 'front', 1, { hands: [REST, REST], face: 'deadInside', blink: blink(t, 1.5) }, 0), front: FX2.drips(0, 120, t) + FX.wisp(30, 20, t) }; },

  // ---------- 5. TV ad (3.71 s): the "doctor" holds up DOCTORS' CHOICE and winks; Hank clicks him off
  '5:r05_doctor': (t, c) => { const { ch } = c;
    if (t > 2.95) return { hide: true, P: stand(ch, 'front', 1, {}) };
    const up = tk([[.9, 0], [1.3, 1, 'back']], t);
    return { P: stand(ch, 'front', 1, { hands: [up > 0 ? { lx: -160, ly: 300 - 200 * up, bow: .3 } : REST, toMouth(1, 40)], held: [{ hand: 1, svg: P_.cig(-20, true, t) }, ...(up > 0 ? [{ hand: 0, svg: P_.sign("DOCTORS'|CHOICE", -6) }] : [])],
      face: up > .5 && sin(t * 5) > .3 ? 'flirty' : 'k:happy', viseme: up <= 0 ? talk(t) : null }, 0) }; },
  '5:r05_hank': (t, c) => { const { ch } = c, S = pt(c, 'screen', [0, -200]);
    const lean = tk([[1.0, 0], [1.4, 1, 'io'], [1.9, 1], [2.1, 0]], t), click = t > 2.75;
    const fr = t > 2.95 && t < 3.6 ? FX2.bang(S[0], S[1] - 40, 'PSHH', (t - 2.95) / .65, 70) + FX.sparkle(S[0], S[1], 1 - (t - 2.95) / .65, 0) : '';
    return { P: seated(ch, c, 'front', 1, .5, { rot: -10 * lean, pivot: [0, SEAT(c)], hands: [REST, click ? { lx: 150, ly: 230, bow: .3 } : { lx: 120, ly: 540, over: true }], held: [{ hand: 1, svg: P_.remote(click ? 70 : 10) }],
      face: t > 1.95 && t < 2.75 ? 'sideeye' : lean > .3 ? 'sus' : 'k:standard', head: t > 1.95 && t < 2.75 ? 6 : -4, blink: blink(t, 1.8) }), front: fr }; },
  '5:r05_earl': (t, c) => { const { ch } = c, wr = sin(t * 16);
    return { P: seated(ch, c, 'front', 1, .5, { hands: [{ lx: -40, ly: 520, over: true, bow: .6 }, { lx: 30 + 20 * wr, ly: 470, over: true, bow: .6 }], held: [{ hand: 0, svg: P_.pad() }, { hand: 1, svg: P_.pencil(30) }],
      face: t > 3.0 ? 'confused' : 'k:happy', head: 12, blink: blink(t, 1.4, .2) }) }; },

  // ---------- 6. smoking on a plane (4.92 s): Hank fans with a magazine, takes the oxygen mask; Earl tries to light up inside his
  '6:r06_stewardess': (t, c) => smoker(c.ch, t, 'front', 1, { face: 'k:happy', hip: true }, .5),
  '6:r06_passenger': (t, c) => { const { ch } = c, drag = tk([[0, 0], [.3, 1], [.9, 1], [1.2, 0], [2.0, 0]], t % 2);
    return { P: seated(ch, c, 'front', 1, .5, { hands: [REST, drag > .3 ? toMouth(1) : { lx: 160, ly: 480, bow: .7 }], held: [{ hand: 1, svg: P_.cig(-20, true, t) }], face: 'tired', blink: blink(t, 2.4) }), front: FX2.puffs(60, 200, t, 3, 1) }; },
  '6:r06_hank': (t, c) => { const { ch } = c, S = pt(c, 'sign', [0, -300]);
    const sign = t > 3.75 ? FX2.label(S[0], S[1] + 130, '1990', 120, (t - 3.75) / .3, '#e84a3a', '#ffffff') : '';
    const haze = FX2.cloud(-200 + 40 * sin(t), 40, 1.6, .45) + FX2.cloud(350 + 40 * sin(t * 1.3), -40, 1.4, .4);
    if (t < .8) return { P: seated(ch, c, 'front', 1, .51, { face: 'sideeye', head: 4, blink: blink(t, 1.5) }), front: haze };
    if (t < 2.2) { const fan = sin(t * 20);
      return { P: seated(ch, c, 'front', 1, .51, { hands: [REST, { lx: 130 + 60 * fan, ly: 240, bow: .3 }], held: [{ hand: 1, svg: P_.magazine(25 * fan) }], face: 'disgust' }), front: haze }; }
    const mask = tk([[2.2, 0], [2.6, 1, 'out']], t), M = lerpP([60, -300], MOUTH(1), mask);
    if (t < 3.6) return { P: seated(ch, c, 'front', 1, .51, { hands: [{ lx: M[0] - 40, ly: M[1] + 20, over: true }, REST], face: 'tired', blink: 'closed' }), front: haze + P_.mask()(M[0] - 10, M[1]) };
    return { P: seated(ch, c, 'front', 1, .51, { hands: [facepalm, REST], face: 'deadInside' }), front: haze + P_.mask()(24, 290) + sign }; },
  '6:r06_earl': (t, c) => { const { ch } = c;
    const lit = t < .2 ? 0 : t < .6 ? 1 : t < 2.3 ? -1 : t < 2.9 ? 0 : t < 3.5 ? 1 : -1, strike = (t > .1 && t < .25) || (t > 2.9 && t < 3.05);
    const drop = tk([[2.2, 0], [2.6, 1, 'out']], t), M = lerpP([-40, -320], MOUTH(1), drop);
    return { P: seated(ch, c, 'front', 1, .51, { hands: [{ lx: 40, ly: 330 + 40 * strike, over: true, bow: .5 }, t > 2.6 ? { lx: 70, ly: 330, over: true } : REST], held: [{ hand: 0, svg: P_.match(lit, -10) }],
      face: t > 3.6 ? 'awkward' : lit < 0 ? 'confused' : 'k:happy', blink: blink(t, 1.3) }), front: t > 2.2 ? P_.mask()(M[0], M[1]) : '' }; },
};
