// ---------------------------------------------------------------- THOUGHTS chapters 0-1: per-second acting (timed to timeline.json)
const HT = 10;                                   // head top (rig y) of a standing figure
const stainOver = (t, s = 1) => ({ back: FX4.stain(22, 470, s), backOrder: 'over' });
const temples = [{ lx: -105, ly: 170, over: true, bow: .5 }, { lx: 105, ly: 170, over: true, bow: .5 }];
const EARS = [{ lx: -120, ly: 215, over: true, bow: .5 }, { lx: 120, ly: 215, over: true, bow: .5 }];
const phone = (x, y) => box(x - 22, y - 70, 44, 76, '#2a2a30', 8) + `<rect x="${x - 16}" y="${y - 62}" width="32" height="54" fill="#8ad0f0"/>`;
const wave = t => ({ lx: 190, ly: 120 + 30 * sin(t * 14), over: true, bow: .3 });
const thumb = { lx: 150, ly: 360, over: true, bow: .4 };
const appear = (t, t0, T = .45) => (t - t0) / T;          // > 1 after it has popped in

// ------------------------------------------------ the elevator riders (scenes 1-4)
// glance(t): the moments everybody's eyes slide to Hank
const RIDE = {
  rider1: { side: -1, lift: 0, txt: 'KETCHUP?', t0: .5, idle: (t, ch, g) => ({ hands: tk([[0, 0], [.4, 1], [1.4, 1], [1.8, 0], [3.6, 0]], t % 3.6) > .3 ? [{ lx: -40, ly: 440, over: true, bow: .5 }, { lx: 60, ly: 470, over: true, bow: .5 }] : [REST, REST], face: g ? 'sideeye' : 'cool', head: g ? -6 : 8 }) },
  rider2: { side: -1, lift: 230, txt: "DON'T|STARE", t0: 1.1, idle: (t, ch, g) => ({ hands: [REST, { lx: 40, ly: 400, over: true, bow: .5 }], held: [{ hand: 1, svg: phone }], face: g ? 'sideeye' : 'k:standard', head: g ? -4 : 10 }) },
  rider3: { side: 1, lift: 0, txt: 'OR|MUSTARD?', t0: 1.7, idle: (t, ch, g) => { const y = (t % 4.5) > 3.2 && (t % 4.5) < 4.2; return { hands: y ? [REST, { lx: 40, ly: 300, over: true, bow: .5 }] : [REST, REST], face: g ? 'sideeye' : y ? 'k:open' : 'tired', head: g ? 6 : 3 * sin(t) }; } },
  rider4: { side: 1, lift: 230, txt: 'SLOB.', t0: 2.3, idle: (t, ch, g) => ({ hands: CROSS, face: g ? 'disgust' : 'sus', head: g ? 6 : 2 }) },
};
function rider(who, sid) {
  return (t, c) => { const R_ = RIDE[who], { ch } = c;
    const g = (sid === 2 && t > 5.0) || sid === 3 || (sid === 4 && t < 1.0);
    const o = R_.idle(t, ch, g); let front = '';
    if (sid === 1) front = FX4.think(0, HT, ['…', '?', '!', '…'][Object.keys(RIDE).indexOf(who)], appear(t, .9 + .25 * Object.keys(RIDE).indexOf(who)), { size: 80, t, side: R_.side, s: .8 });
    if (sid === 3) front = FX4.think(0, HT, R_.txt, appear(t, R_.t0), { side: R_.side, lift: R_.lift, t, size: 96 });
    if (sid === 4) front = FX4.think(0, HT, R_.txt, 2, { side: R_.side, lift: R_.lift, t, size: 96, s: .75, fade: clamp((t - .4) / .8) * .6 });
    return { P: stand(ch, 'front', 1, { ...o, blink: blink(t, 2.2 + Object.keys(RIDE).indexOf(who) * .3, .2 * sid) }, breathe(t, 3, 2.6, .2)), front }; };
}

function hankEl(sid) {
  return (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, HT);
    if (sid === 1) { const look = sin(t * 2.2) > 0 ? 8 : -8;
      return { P: stand(ch, 'front', 1, { hands: [REST, REST], face: t < 1.0 ? 'k:standard' : 'confused', head: t > 1.0 ? look : 0, blink: blink(t, 1.8) }, breathe(t, 3)), ...stainOver(t) }; }
    if (sid === 2) return { P: stand(ch, 'front', 1, { hands: [{ lx: -40, ly: 560, over: true, bow: .7 }, { lx: 40, ly: 560, over: true, bow: .7 }], face: t > 5.0 ? 'awkward' : 'sideeye', head: t > 5.0 ? 6 * sin(t * 6) : 0, blink: blink(t, 2) }, breathe(t, 3)), ...stainOver(t) };
    if (sid === 3) { const down = tk([[3.1, 0], [3.4, 1, 'out']], t), k = seg(t, [0, .45, 1.1, 1.7, 2.3]);
      const heads = [0, -14, -8, 10, 14][k];
      return { P: stand(ch, 'front', 1, { hands: down > .5 ? [{ lx: 30, ly: 460, over: true, bow: .5 }, REST] : [REST, REST], face: down > .5 ? 'jawdrop' : t > .45 ? 'terrified' : 'confused', head: down > 0 ? 16 * down : heads, blink: down > .5 ? null : blink(t, 1.5) }, breathe(t, 3) + 6 * down),
        front: FX4.think(-330, 330, 'OH NO.', appear(t, 3.7), { side: -1, size: 100, t, notail: 1 }) + (t > 3.3 ? FX.sparkle(-10, 470, .35 + .1 * sin(t * 12), t * 200) : ''), ...stainOver(t, 1 + .3 * down) }; }
    const turn = t > 1.1;                                   // 4: slowly turns to Earl, can't believe it, facepalm
    return { P: stand(ch, turn ? '34' : 'front', 1, { hands: t > 3.6 ? [REST, facepalm] : [REST, REST], face: t < 1.1 ? 'jawdrop' : t < 3.6 ? 'bruh' : 'deadInside', head: t > 1.1 && t < 3.6 ? -4 : 0, blink: blink(t, 2.6) }, breathe(t, 3)), ...stainOver(t) };
  };
}
function earlEl(sid) {
  return (t, c) => { const { ch } = c, sway = 7 * sin(t * PI * 2.33);
    if (sid < 4) return { P: stand(ch, 'front', 1, { hands: [REST, REST], face: 'k:happy', head: sway * (sid === 1 ? .3 : .6), blink: sid === 3 ? 'closed' : blink(t, 1.7, .5) }, breathe(t, 3, 2.4, .4) + 4 * abs(sin(t * PI * 2.33))) };
    const big = t > 3.1;
    return { P: stand(ch, big ? '34' : 'front', big ? -1 : 1, { hands: big ? [thumb, REST] : [REST, REST], face: big ? 'k:happy' : 'delight', head: big ? 0 : sway * 1.4, blink: big ? blink(t, 1.6) : 'closed', rot: big ? 0 : sway * .5 }, 5 * abs(sin(t * PI * 2.33))),
      front: FX4.jingle(0, HT, appear(t, .9, .5), t, { side: 1, lift: 40, size: 96 }) };
  };
}

// ------------------------------------------------ roof in the storm (5-6)
function hankRoof(sid) {
  return (t, c) => { const { ch } = c, A = pt(c, 'antenna', [300, 150]), Mt = pt(c, 'mast', [300, 500]);
    if (sid === 5) { const w = sin(t * 7), lab = t > .15 && t < 2.6 ? FX2.label(-700, -200, 'THE NIGHT BEFORE', 130, (t - .15) / .3, '#ffd23a') : '';
      return { P: stand(ch, '34', 1, { rot: 4 * w, hands: [at(A, -40 + 30 * w, 60), at(Mt, 10, -60 + 20 * w)], face: 'strain', head: -10, blink: blink(t, 1.3) }, 0), front: lab, back: FX4.stain(22, 470), backOrder: 'over' }; }
    // 6: thumbs up, grabs the mast, BOLT at 1.9, fried, topples at 3.9
    if (t < 1.9) return { P: stand(ch, '34', 1, { hands: t < 1.2 ? [at(Mt, 0, -40), thumb] : [at(A, -20, 60), at(Mt, 0, -40)], face: t < 1.2 ? 'k:smirk' : 'strain', head: -6, blink: blink(t, 1.6) }, 0), back: FX4.stain(22, 470), backOrder: 'over' };
    if (t < 2.7) { const j = 14 * sin(t * 90);
      return { P: stand(ch, 'front', 1, { hands: [at(A, -20 + j, 60), at(Mt, j, -40)], face: 'scream', head: j, rot: j * .4 }, j), front: FX4.zap(A[0], A[1], t, 1.6) + FX4.zap(0, 400, t + .3, 2.2) + FX4.zap(0, 150, t + .7, 1.8),
        back: FX4.frizz(0, 190, .9, t), backOrder: 'under' }; }
    const fall = tk([[3.9, 0], [4.3, 1, 'in']], t);
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -160, ly: 540, bow: .9 }, { lx: 160, ly: 540, bow: .9 }], face: 'ko', head: 4 * sin(t * 3), rot: -88 * fall + 3 * sin(t * 4) }, 0),
      front: FX2.puffs(0, 120, t, 3, .9) + FX4.zap(0, 300, t, 1.2 * (1 - fall)), back: FX4.frizz(0, 190, .95, 0), backOrder: 'under' };
  };
}
function earlRoof(sid) {
  return (t, c) => { const { ch } = c, H = theirs(c, 'hank', 0, 300), flap = sin(t * 9);
    const torchA = Math.atan2(H[1] - 330, H[0] - 120) * 180 / PI;
    if (sid === 5) { const inside = tk([[4.5, 0], [4.7, 1, 'out']], t);
      return { P: stand(ch, '34', 1, { hands: [{ lx: -60, ly: 380, over: true, bow: .5 }, { lx: 120, ly: 330, over: true, bow: .4 }], held: [{ hand: 0, svg: FX4.umbrella(-8 + 6 * flap, flap, inside) }], face: t > 4.5 ? 'scream' : 'terrified', head: 4 * flap, blink: blink(t, 1.2), viseme: t > 3.2 && t < 4.4 ? talk(t) : null }, 0),
        front: FX4.torch(torchA, 1)(120, 330) }; }
    if (t < 1.8) return { P: stand(ch, '34', 1, { hands: [{ lx: -60, ly: 380, over: true, bow: .5 }, { lx: 60 + 60 * abs(sin(t * 5)), ly: -40, over: true, bow: .2 }], held: [{ hand: 0, svg: FX4.umbrella(-10, flap, 1) }], face: 'rage', viseme: t > .25 && t < 1.7 ? talk(t) : null, head: -8 }, 0) };
    if (t < 3.2) return { P: stand(ch, '34', 1, { hands: [{ lx: -60, ly: 380, over: true, bow: .5 }, { lx: -40, ly: 210, over: true, bow: .5 }], held: [{ hand: 0, svg: FX4.umbrella(-10, flap, 1) }], face: 'terrified', head: 6, blink: null }, jump(t, 1.95, .4, 90)) };
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -60, ly: 380, over: true, bow: .5 }, REST], held: [{ hand: 0, svg: FX4.umbrella(-6, flap * .5, 1) }], face: 'deadInside', head: t > 3.4 && t < 3.9 ? 10 * sin((t - 3.4) * 12) : 0, blink: blink(t, 2) }, 0) };
  };
}

// ------------------------------------------------ bedroom: the world is loud (7)
const WALLS7 = [[.85, -650, 160, 'WHERE ARE|MY KEYS?!'], [1.25, 650, 60, 'LATE! LATE!|LATE!'], [1.65, 150, 140, 'IS IT|FRIDAY?'], [2.05, 920, 430, '♪ ♪ ♪'], [2.4, -980, 480, 'WHO ATE MY|YOGURT?']];
function hankBed(t, c) {
  const { ch } = c, top = SEAT(c, .6), k = seg(t, WALLS7.map(w => w[0])), wake = t < .8;
  const heads = [-14, 14, -6, 16, -16];
  let front = WALLS7.map(([t0, x, y, s], i) => FX4.think(x, y, s, appear(t, t0), { size: 66, t, notail: 1, s: .85 })).join('');
  front += FX4.cat(330, top + 6, .8, { dir: -1, t, eyes: t > 2.4 ? 'big' : 'open', blink: t % 2.3 < .12 }) + FX4.think(330, top - 330, 'FOOD.', appear(t, 2.7), { size: 80, t, side: 1, s: .85 });
  const P = sit(ch, 'front', 1, top, { hands: wake ? [{ lx: -150, ly: -40, over: true, bow: .3 }, { lx: 150, ly: -40, over: true, bow: .3 }] : t > 2.0 ? EARS : [{ lx: -150, ly: 560 }, { lx: 150, ly: 560 }],
      face: wake ? 'k:open' : t < 2.0 ? 'terrified' : 'wail', head: wake ? 0 : heads[k], blink: wake ? 'closed' : blink(t, 1.4) }, breathe(t, 3));
  return { P, front, back: FX4.frizz(0, 190, .55, 0), backOrder: 'under' };
}

// ------------------------------------------------ kitchen: the cat (8)
function hankKit(t, c) {
  const { ch } = c, B = pt(c, 'bowl', [420, 960]), pour = tk([[1.4, 0], [1.75, 1, 'out'], [2.6, 1], [2.85, 0, 'in']], t), eat = t > 2.7;
  const catTxt = t < 1.0 ? 'FOOD.' : t < 1.9 ? 'FOOD. FOOD.|FOOD!!' : t < 2.7 ? 'HUMAN.|FOOD.' : '...MORE.';
  const bx = B[0] - 170, by = B[1] - 330;
  return { P: stand(ch, '34', 1, { rot: 10 * pour, hands: [at([bx, by], -30, -60), at([bx, by], 40, -20)], held: [{ hand: 1, svg: FX4.kibble(.9, pour, t) }], face: t < 1.4 ? 'tired' : 'deadInside', head: 10, blink: blink(t, 1.8) }, 0),
    front: FX4.cat(B[0] + (eat ? 60 : 150), B[1] + 6, .85, { dir: -1, pose: eat ? 1 : 0, t, eyes: t < 2.7 ? 'big' : 'open' }) +
      FX4.think(B[0] + 150, B[1] - 330, catTxt, appear(t, t < 1.0 ? .2 : t < 1.9 ? 1.0 : t < 2.7 ? 1.9 : 2.7, .3), { size: 86, t, side: 1, s: .95 }), back: FX4.frizz(0, 190, .5, 0), backOrder: 'under' };
}

// ------------------------------------------------ front door: the courier (9)
function hankDoor(t, c) {
  const { ch } = c, C = theirs(c, 'courier', -150, 520);
  if (t < 2.0) return { P: stand(ch, '34', 1, { hands: [REST, REST], face: t < .9 ? 'k:standard' : 'terrified', head: -6, blink: blink(t, 1.6) }, breathe(t, 3)), back: FX4.frizz(0, 190, .5, 0), backOrder: 'under' };
  if (t < 2.9) return { P: stand(ch, '34', 1, { hands: [{ lx: -150, ly: 600, bow: .9 }, { lx: 150 + 20 * sin(t * 20), ly: 610, bow: .9 }], face: 'strain', head: 8 }, jump(t, 2.0, .3, 40)), back: FX4.frizz(0, 190, .5, 0), backOrder: 'under' };
  const give = tk([[2.9, 0], [3.3, 1, 'out']], t);
  return { P: stand(ch, '34', 1, { rot: 8 * give, hands: [REST, at(C, -200 * (1 - give), 40 * (1 - give) - 60)], held: [{ hand: 1, svg: FX4.bill(-10) }], face: t < 3.6 ? 'awkward' : 'k:happy', head: -6, blink: blink(t, 2) }, 0), back: FX4.frizz(0, 190, .5, 0), backOrder: 'under' };
}
function courier(t, c) {
  const { ch } = c, happy = t > 3.5;
  return { P: stand(ch, 'front', -1, { hands: happy ? [thumb, { lx: -140, ly: 470, over: true, bow: .5 }] : UP2(-150, 150, 470), held: [{ hand: happy ? 1 : 0, svg: (x, y) => FX4.parcel(.85)(happy ? x - 60 : x + 150, y + 90) }], face: happy ? 'heartEyes' : t < .6 ? 'k:happy' : 'evil', head: 6, blink: blink(t, 2.1) }, breathe(t, 3)),
    front: FX4.think(0, HT, happy ? '♥ ♥ ♥' : 'NO TIP =|I SIT ON|YOUR BOX.', happy ? appear(t, 3.5) : appear(t, .4), { size: happy ? 120 : 92, t, side: -1, col: happy ? '#ffd6e0' : '#ffffff' }) };
}

// ------------------------------------------------ living room: Earl comes over (10-12)
function hankLiv(sid) {
  return (t, c) => { const { ch } = c;
    if (sid === 10) { const brace = t > 1.6;
      return { P: stand(ch, '34', -1, { hands: brace ? temples : t > .6 ? [{ lx: -60, ly: 470, over: true, bow: .5 }, { lx: 60, ly: 470, over: true, bow: .5 }] : [REST, REST], face: brace ? 'strain' : 'k:smirk', head: brace ? -6 : 0, blink: brace ? 'closed' : blink(t, 1.8) }, brace ? 8 : breathe(t, 3)),
        front: (brace ? FX4.lines(-30, 200, t) : '') + FX4.think(0, HT, 'DEEPEST|SECRETS...', appear(t, 2.4), { size: 80, t, side: 1, s: .9, col: '#f4f0ff' }), back: FX4.frizz(0, 190, .45, 0), backOrder: 'under' }; }
    if (sid === 11) { const lean = tk([[1.8, 0], [2.3, 1, 'out']], t), wv = t > 3.1 && t < 4.2;
      return { P: stand(ch, '34', -1, { rot: -7 * lean, hands: wv ? [REST, { lx: 210, ly: 150 + 50 * sin(t * 16), over: true, bow: .2 }] : [REST, REST], face: t < 1.8 ? 'jawdrop' : 'deadInside', head: -4, blink: t > 1.8 ? blink(t, 2.4) : null }, 0), back: FX4.frizz(0, 190, .45, 0), backOrder: 'under' }; }
    const top = SEAT(c, .55), hum = t > 6.3;
    const P = sit(ch, 'front', 1, top, { hands: [{ lx: -150, ly: 600, bow: .9 }, { lx: 150, ly: 600, bow: .9 }], face: hum ? 'deadInside' : 'bruh', head: hum ? 5 * sin(t * PI * 2.33) : 0, blink: blink(t, 2.8) }, 0);
    return { P, front: FX4.think(0, HT + P.y, '♪ sleepy bob...', appear(t, 6.3), { size: 70, t, side: 1, s: .9, col: '#cfe8ff' }), back: FX4.frizz(0, 190, .45, 0), backOrder: 'under' };
  };
}
function earlLiv(sid) {
  return (t, c) => { const { ch } = c, sw = sin(t * PI * 2.33);
    if (sid === 10) { if (t < 2.3) return { P: walk(ch, t, { dir: 1, x0: 0, T: .24, S: 60, face: 'k:happy', hands: t > 1.2 ? [REST, wave(t)] : undefined }) };
      const x = walkX(2.3, { T: .24, S: 60, dir: 1 });
      return { P: stand(ch, '34', 1, { x, hands: [REST, wave(t)], face: 'k:happy', blink: blink(t, 1.6), viseme: t > 2.5 && t < 3.4 ? talk(t) : null }, breathe(t, 3)) }; }
    if (sid === 11) return { P: stand(ch, '34', 1, { hands: [REST, REST], face: 'k:happy', head: 8 * sw, blink: t > 3.1 && t < 4.2 ? null : blink(t, 1.2), rot: 3 * sw }, 4 * abs(sw)),
      front: FX4.jingle(0, HT, appear(t, .35, .5), t, { side: 1, lift: 30, size: 104 }) };
    const top = SEAT(c, .55), H = theirs(c, 'hank', 0, 0), arm = tk([[5.8, 0], [6.2, 1, 'out']], t);
    const P = sit(ch, 'front', 1, top, { hands: [{ lx: -150, ly: 600, bow: .9 }, arm > 0 ? { lx: 150 + (H[0] - 220) * arm, ly: 600 - 250 * arm, over: true, bow: .5 } : { lx: 150, ly: 600, bow: .9 }], face: 'k:happy', head: 7 * sw, blink: blink(t, 1.5) }, 3 * abs(sw));
    return { P, front: FX4.jingle(0, HT + P.y, 2, t, { side: -1, lift: 0, size: 84, s: .8 }) };
  };
}

const ACT = {
  '1:r01_rider1': rider('rider1', 1), '1:r01_rider2': rider('rider2', 1), '1:r01_rider3': rider('rider3', 1), '1:r01_rider4': rider('rider4', 1), '1:r01_hank': hankEl(1), '1:r01_earl': earlEl(1),
  '2:r02_rider1': rider('rider1', 2), '2:r02_rider2': rider('rider2', 2), '2:r02_rider3': rider('rider3', 2), '2:r02_rider4': rider('rider4', 2), '2:r02_hank': hankEl(2), '2:r02_earl': earlEl(2),
  '3:r03_rider1': rider('rider1', 3), '3:r03_rider2': rider('rider2', 3), '3:r03_rider3': rider('rider3', 3), '3:r03_rider4': rider('rider4', 3), '3:r03_hank': hankEl(3), '3:r03_earl': earlEl(3),
  '4:r04_rider1': rider('rider1', 4), '4:r04_rider2': rider('rider2', 4), '4:r04_rider3': rider('rider3', 4), '4:r04_rider4': rider('rider4', 4), '4:r04_hank': hankEl(4), '4:r04_earl': earlEl(4),
  '5:r05_hank': hankRoof(5), '5:r05_earl': earlRoof(5), '6:r06_hank': hankRoof(6), '6:r06_earl': earlRoof(6),
  '7:r07_hank': hankBed, '8:r08_hank': hankKit, '9:r09_hank': hankDoor, '9:r09_courier': courier,
  '10:r10_hank': hankLiv(10), '10:r10_earl': earlLiv(10), '11:r11_hank': hankLiv(11), '11:r11_earl': earlLiv(11), '12:r12_hank': hankLiv(12), '12:r12_earl': earlLiv(12),
};
export { ACT };
