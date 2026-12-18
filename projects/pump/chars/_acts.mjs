// THE DOCTOR WHO STOLE A PUMP HANDLE: per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Earl keeps sneaking a drink from the pump and the doctor keeps slapping the cup away; at the brewery he drinks beer.
const appear = (t, t0, T = .45) => (t - t0) / T;
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a', T = 2.6) => t > t0 && t < t0 + T ? FX2.label(x, y, s, 110, (t - t0) / .3, col) : '';
const W_ = (t, t0, s, x, y, col = '#ffffff', a = -6, T = 1.0, sz = 90) => t > t0 && t < t0 + T ? FX6.word(x, y, s, appear(t, t0, .2), sz, col, a) : '';
const LOL = [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }];
const fallRot = (t, t0, dir, T = .4) => { const u = t - t0;
  if (u < 0) return 0; if (u < .14) return dir * 9 * sin(PI * u / .14);
  if (u < .14 + T) return -dir * 82 * ease.in((u - .14) / T);
  const v = u - .14 - T; return -dir * (82 - 8 * Math.exp(-v * 7) * abs(sin(v * 17))); };
const fallBounce = (t, t0, T = .4) => { const v = t - t0 - .14 - T; return v > 0 ? -36 * Math.exp(-v * 8) * abs(sin(v * 16)) : 0; };
const FALLN = (ch, view, dir, t, t0, o = {}) => { const r = fallRot(t, t0, dir), k = clamp(abs(r) / 82), u = t - t0;
  const hands = u < .55 ? MILL(t, 22, 200) : up2(200 - 30 * k), face = u < .55 ? 'scream' : 'ko';
  return stand(ch, view, dir, { hands, face, blink: null, ...o, rot: r }, -40 * k + fallBounce(t, t0)); };
const squash = (t, t0) => { const u = t - t0; return u > 0 && u < .25 ? 40 * sin(PI * u / .25) * Math.exp(-u * 6) : 0; };
const preJump = (t, t0) => t > t0 - .14 && t < t0 ? 34 * sin(PI * (t - t0 + .14) / .14) : 0;
const HK = (t, keys, o = {}) => { const [wx, wy] = tk(keys, t); return { wx, wy, over: true, bow: .35, ...o }; };
// the train rocks: small constant rumble + a hard jolt at given times (everyone on board bounces together)
const RUMBLE = (t, jolts = []) => 5 * abs(sin(t * 11)) + jolts.reduce((s, j) => s + jump(t, j, .32, 70), 0);
const SEATK = c => SEAT(c, .57);
const SITF = (ch, c, o = {}, dy = 0, m = .57) => sit(ch, 'front', 1, SEAT(c, m), { hands: [REST, REST], ...o }, dy);
// scribbling hand (local coords) over a pad held at (px, py)
const SCRIB = (t, px = -40, py = 440, sp = 1) => ({ lx: px + 70 + 46 * sin(t * 31 * sp), ly: py - 20 + 26 * cos(t * 23 * sp), over: true, bow: .4 });
const PADH = (px = -110, py = 470) => ({ lx: px, ly: py, over: true, bow: .4 });


// ---- PUMP helpers
const PA = (t, sp = 8, amp = 20) => amp * sin(t * sp);                                  // pumping angle of the handle
const HND = c => pt(c, 'handle', [260, 420]);
const SPT = c => pt(c, 'spout', [380, 560]);
const GRIP = (c, a, s = .85) => { const [x, y] = PM.tip(...HND(c), a, s); return [{ lx: x - 10, ly: y - 6, over: true, bow: .25 }, { lx: x + 30, ly: y + 4, over: true, bow: .25 }]; };
const SIP = (dir = 1) => ({ lx: dir * 60, ly: 300, over: true, bow: .6 });            // cup at the mouth
const CUPH = (dir = 1) => ({ lx: dir * 170, ly: 470, over: true, bow: .4 });           // cup held out
const SLAP = (t, t0, dir = -1) => { const u = (t - t0) / .22; return u < 0 ? null : u < 1 ? { lx: dir * (60 + 300 * ease.out(u)), ly: 330 - 40 * sin(PI * u), over: true, bow: .2 } : u < 2.5 ? { lx: dir * 340, ly: 320, over: true, bow: .2 } : null; };
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const MARKS = (t, ts) => ts.reduce((n, m) => n + (t > m ? 1 : 0), 0);

const ACT = {
  // 1. street. "In 1854 (.2), a doctor (2.24) in London (2.82) walked up (2.94) to a street pump (3.98) and took (4.46) its handle (4.76) off (5.04), so nobody (5.94) could drink (6.62)."
  // Earl pumps happily into his bucket -> the doctor strides in, shoulders him aside, grabs the handle, braces, YANKS it clean off (CLANK) and holds it up;
  // Earl pumps thin air, then stares into his empty tin cup
  '1:r01_earl': (t, c) => { const { ch } = c, off = 5.0, grabbed = t > 4.0, S = SPT(c), pumpOn = t < 3.95, a = pumpOn ? PA(t) : grabbed && t < off ? 10 + 30 * clamp((t - 4.5) / .4) : 0;
    const shove = t > 3.85 && t < 4.5, after = t > off;
    const hands = pumpOn ? GRIP(c, a) : after ? (t < 6.1 ? [{ lx: 210, ly: 360 + 60 * sin(t * 16), over: true, bow: .3 }, { lx: 250, ly: 370 + 60 * sin(t * 16), over: true, bow: .3 }] : [CUPH(1), { lx: -60, ly: 520, bow: .7 }]) : shove ? up2(240) : [REST, REST];
    const P = stand(ch, '34', 1, { hands, held: after && t > 6.1 ? [{ hand: 0, over: true, svg: PM.tin(-25, false) }] : [], face: shove ? 'scream' : after ? (t > 6.3 ? 'wail' : 'confused') : 'k:happy', blink: blink(t, 2.1), rot: shove ? -10 : 0 },
      breathe(t, 3) + (pumpOn ? 18 * abs(sin(t * 8)) : 0));
    const handle = t < off ? PM.on(...HND(c), a, .85) : '';
    return { P, shift: [shove ? -90 * ease.out(clamp((t - 3.85) / .25)) : t > 4.5 ? -90 : 0, 0], back: handle + PM.bucket(S[0] - 10, S[1] + 380, 1, .9) + (pumpOn ? PM.water(S[0], S[1] + 20, t, 1, 250) : ''),
      front: LABEL(t, .2, '1854', 0, -640, '#ffd23a', 2.0) + LABEL(t, 2.75, 'LONDON', 0, -640, '#ffffff', 1.2) + W_(t, .5, 'SQUEAK SQUEAK', -40, -320, '#ffffff', -6, 1.4, 54) +
        W_(t, 3.9, 'HEY!', -80, -330, '#ffffff', -8, .5, 76) + (after && t > 6.25 ? FX.sweat(70, 120, t) : '') + W_(t, 5.9, '...?', 160, -260, '#ffffff', 6, .9, 70) }; },
  '1:r01_hank': (t, c) => { const { ch } = c, inT = 2.6, arrive = 3.7, grab = 4.0, crouch = 4.42, off = 5.0;
    if (t < arrive) { if (t < inT) return { hide: true }; const P = walk(ch, t - inT, { T: .22, S: 60, dir: -1, x0: 1000, face: 'k:angry', hands: [{ lx: -150, ly: 420, over: true, bow: .5 }, { lx: 150, ly: 420, over: true, bow: .5 }] });
      return { P }; }
    const H = HND(c), a = t < off ? 10 + 30 * clamp((t - 4.5) / .4) : 0, [tx, ty] = PM.tip(H[0], H[1], a, .85);
    if (t < off) { const pull = t > crouch, k = clamp((t - crouch) / .5);
      const hands = t < grab ? [REST, REST] : [{ lx: tx + 6, ly: ty, over: true, bow: .3 }, { lx: tx + 40, ly: ty + 6, over: true, bow: .3 }];
      const P = stand(ch, '34', -1, { hands, face: pull ? 'strain' : 'k:angry', blink: null, rot: pull ? 12 * k + 3 * sin(t * 40) : 0 }, breathe(t, 3) + (t > grab && t < crouch ? 40 : 0) + (pull ? 30 - 30 * k : 0));
      return { P, shift: [pull ? 30 * k : 0, 0], front: W_(t, crouch + .05, 'NNGH!', 0, -330, '#ffffff', 6, .5, 66) }; }
    const u = t - off, stumble = u < .5, proud = u > .7;
    const hands = stumble ? [{ lx: 260, ly: 220, over: true, bow: .3 }, { lx: -200, ly: 380, over: true, bow: .4 }] : proud ? [{ lx: 120, ly: 40 + 10 * sin(t * 6), over: true, bow: .2 }, { lx: -150, ly: 520, bow: .7 }] : [{ lx: 200, ly: 300, over: true, bow: .3 }, REST];
    const P = stand(ch, '34', -1, { hands, held: [{ hand: 0, over: true, svg: PM.held(proud ? -70 : -20 + 60 * sin(u * 12) * Math.exp(-u * 4), .85) }], face: stumble ? 'scream' : proud ? 'proud' : 'k:smirk', blink: blink(t, 2), rot: stumble ? -14 * Math.exp(-u * 5) * cos(u * 14) : 0 }, breathe(t, 3) + squash(t, off + .45));
    return { P, shift: [stumble ? 220 * ease.out(clamp(u / .4)) : 220, 0], front: W_(t, off, 'CLANK!', -60, -200, '#ffe24a', -8, .5, 90) + BM.clang(-120, 300, t, off, 1.2) + (proud ? FX2.stars(120, -140, t) : '') + W_(t, 5.9, 'NO DRINKING!', 100, -330, '#ff5a3a', 6, 1.0, 64) }; },

  // 2. street. "Because (.22) on that one street (1.16), more than (1.82) five hundred (2.18) people (2.46) died (3.06) in just ten (3.7) days (4.02),"
  // running gag: Earl sneaks a cup under the spout, pumps, lifts it -> the doctor SLAPS the cup out of his hand; the neighbour coughs and keels over; 500 / 10 DAYS
  '2:r02_earl': (t, c) => { const { ch } = c, S = SPT(c), pumping = t > .3 && t < 1.6, lift = t > 1.65, slapT = 2.15, lost = t > slapT;
    const a = pumping ? PA(t, 10, 22) : 0;
    const hands = pumping ? [GRIP(c, a)[0], CUPH(1)] : lost ? (t < 3.0 ? up2(200) : [{ lx: -150, ly: 430, over: true, bow: .5 }, { lx: 150, ly: 430, over: true, bow: .5 }]) : lift ? [REST, SIP(1)] : [REST, CUPH(1)];
    const P = stand(ch, '34', 1, { hands, held: lost ? [] : [{ hand: 1, over: true, svg: PM.tin(lift ? -40 : 0, t > .8) }], face: lost ? (t < 3.0 ? 'scream' : 'k:smirk') : lift ? 'delight' : 'sus', blink: blink(t, 2), head: lift && !lost ? -14 : 0 },
      breathe(t, 3) + (pumping ? 14 * abs(sin(t * 10)) : 0));
    return { P, back: PM.on(...HND(c), a, .85) + (pumping ? PM.water(S[0], S[1] + 20, t, 1, 150) : ''), front: PM.flyTin(80, 260, (t - slapT) / .7, -1) + W_(t, slapT, 'SLAP!', -40, -260, '#ffe24a', -8, .45, 84) +
      W_(t, 3.3, 'JUST ONE SIP...', 0, -320, '#ffffff', -4, 1.0, 50) }; },
  '2:r02_hank': (t, c) => { const { ch } = c, slapT = 2.15, sl = SLAP(t, slapT - .1, -1);
    const hands = sl ? [sl, REST] : t > 3.0 ? [{ lx: -150, ly: 300, over: true, bow: .3 }, { lx: 40 + 30 * sin(t * 20), ly: 160, over: true, bow: .2 }] : t < 1.6 ? [PADH(-110, 470), SCRIB(t, -60, 450)] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, held: t < 1.6 ? [{ hand: 0, over: true, svg: P_.pad() }] : [], face: sl ? 'rage' : t > 3.0 ? 'k:angry' : t > 1.6 ? 'sus' : 'sideeye', blink: blink(t, 2.2), rot: sl ? -10 : 0 }, breathe(t, 3) + preJump(t, slapT - .1));
    return { P, shift: [sl ? -80 : 0, 0], front: W_(t, 3.05, 'NO!', -100, -330, '#ff5a3a', 6, .8, 80) + LABEL(t, 2.2, '500+ DEAD', 0, -640, '#ffffff', 1.5) + LABEL(t, 3.7, 'IN 10 DAYS', 0, -640, '#ffd23a', 1.2) }; },
  '2:r02_lady': (t, c) => { const { ch } = c, die = 3.0;
    if (t > die) return { P: KO_(ch, -1, t, die), front: (t > die + .6 ? FX7 && FX7.zz ? '' : '' : '') + W_(t, die + .55, 'THUD', 80, 200, '#ffffff', 6, .5, 70) };
    const coughs = [.35, 1.25, 2.3], k = coughs.find(q => t > q && t < q + .45);
    const P = stand(ch, '34', -1, { hands: k ? [{ lx: -60, ly: 300, over: true, bow: .5 }, { lx: 40, ly: 560, bow: .6 }] : [{ lx: -80, ly: 540, bow: .6 }, { lx: 80, ly: 540, bow: .6 }], face: k ? 'disgust' : 'sick', blink: blink(t, 2.4), rot: k ? 8 : 3 * sin(t * 3) },
      breathe(t, 2) + (k ? 24 * sin(PI * (t - k) / .45) : 0));
    return { P, front: coughs.map(q => FX2.cough(-60, 240, (t - q) / .7, -1)).join('') }; },

  // 3. Board of Health. "and every expert (.57) in town (1.29) agreed (1.47) it was caused by (2.15) the bad (2.87) smell (3.07) in the air (3.83)."
  // the expert (lady) sniffs the air through her posy, Earl copies her and gags; both nod hard on "agreed"; green stink clouds bloom on "smell"; the doctor facepalms
  '3:r03_lady': (t, c) => { const { ch } = c, nod = t > 1.4 && t < 2.1, smell = t > 2.85;
    const hands = [{ lx: -40, ly: 290, over: true, bow: .5 }, t > .4 && t < 1.3 ? point(1, 120) : smell ? { lx: 160 + 60 * sin(t * 12), ly: 250, over: true, bow: .2 } : { lx: 120, ly: 520, bow: .6 }];
    const P = stand(ch, '34', 1, { hands, held: [{ hand: 0, over: true, svg: PM.posy(-10) }], face: smell ? 'disgust' : nod ? 'k:smirk' : 'sus', blink: blink(t, 2.3), head: nod ? 16 * sin((t - 1.4) * 22) : smell ? -10 : 0 }, breathe(t, 3));
    return { P, front: (smell ? PM.stink(260, 120, t, (t - 2.85) / .4) : '') + W_(t, .6, 'SNIFF SNIFF', 0, -330, '#ffffff', -6, .8, 54) + LABEL(t, 3.05, 'BAD AIR!', 0, -640, '#9ad86a', 1.4) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, nod = t > 1.4 && t < 2.1, smell = t > 2.95, gag = t > 3.2;
    const hands = gag ? [{ lx: 20, ly: 270, over: true, bow: .5 }, { lx: 200 + 70 * sin(t * 18), ly: 220, over: true, bow: .2 }] : t < 1.3 ? [{ lx: -60, ly: 420, over: true, bow: .5 }, { lx: 60, ly: 420, over: true, bow: .5 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: gag ? 'sick' : nod ? 'k:happy' : 'sus', blink: blink(t, 2), head: nod ? 18 * sin((t - 1.4) * 22 + 1) : t < 1.3 ? -12 + 6 * sin(t * 9) : 0, rot: gag ? -8 + 4 * sin(t * 14) : 0 }, breathe(t, 3) + (gag ? 20 : 0));
    return { P, front: (smell ? PM.stink(-120, 80, t + .4, (t - 2.95) / .4) : '') + W_(t, 3.25, 'BLEGH!', -60, -320, '#9ad86a', -6, .7, 74) + W_(t, 1.5, 'AGREED!', 60, -340, '#ffffff', 6, .5, 60) }; },
  '3:r03_hank': (t, c) => { const { ch } = c, fp = t > 3.5;
    const hands = fp ? [facepalm, REST] : [{ lx: -130, ly: 420, over: true, bow: .5 }, { lx: -40, ly: 440, over: true, bow: .5 }];
    const P = stand(ch, '34', -1, { hands, held: fp ? [] : [{ hand: 0, over: true, svg: PM.map(0, .55, -8) }], face: fp ? 'deadInside' : t > 2.2 ? 'sideeye' : 'k:standard', blink: blink(t, 2.4), head: t > 1.4 && t < 2.1 ? -8 : 0 }, breathe(t, 3) + (fp ? 10 : 0));
    return { P, front: W_(t, 3.6, 'SIGH...', -40, -320, '#ffffff', 6, .7, 60) }; },

  // 4. quote. "It's the air (.5), you fool (.64)! Not the water (1.54)!"  The expert jabs her posy at the doctor; her shout blasts his top hat off and bends him backwards
  '4:r04_lady': (t, c) => { const { ch } = c, jab = [.3, .62, 1.3, 1.55];
    const j = jab.find(q => t > q - .08 && t < q + .2);
    const P = stand(ch, '34', 1, { hands: [{ lx: -60, ly: 470, over: true, bow: .5 }, j ? { lx: 320, ly: 250, over: true, bow: .15 } : { lx: 220, ly: 300, over: true, bow: .2 }], held: [{ hand: 1, over: true, svg: PM.posy(70) }], face: 'rage', blink: null, rot: j ? 10 : 4 },
      breathe(t, 2) + (j ? -10 : 0));
    return { P, shift: [j ? 40 : 0, 0], front: DN.wind(320, 0, t, 1) + W_(t, .25, 'AIR!', 200, -330, '#9ad86a', -6, 1.0, 96) }; },
  '4:r04_hank': (t, c) => { const { ch } = c, blow = .55, u = t - blow, back = t > blow;
    const P = stand(ch, '34', -1, { hands: back ? [{ lx: -260, ly: 160 + 30 * sin(t * 30), over: true, bow: .2 }, { lx: 120, ly: 120 + 30 * sin(t * 26), over: true, bow: .2 }] : [REST, REST], face: back ? 'terrified' : 'sideeye', blink: null, rot: back ? 22 + 4 * sin(t * 40) : 0 },
      breathe(t, 3));
    return { P, shift: [back ? 60 + 10 * sin(t * 40) : 0, 0], front: back ? PM.tophat(120 + 700 * u, -120 - 500 * u + 600 * u * u, 600 * u, .9) : '' }; },
  '4:r04_earl': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t > .5 ? [{ lx: -40, ly: 280, over: true, bow: .5 }, { lx: 40, ly: 280, over: true, bow: .5 }] : [REST, REST], face: t > .5 ? 'terrified' : 'k:open', blink: blink(t, 2), rot: t > .5 ? 8 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 1.6, 'OOF', -60, -300, '#ffffff', 6, .6, 60) }; },

  // 5. street, door to door. "So the doctor (.67) went door (1.19) to door (1.57) and put (2.03) a black mark (2.53) on a map (3.15) for every (3.53) single (3.75) death (4.07)."
  // KNOCK KNOCK -> the neighbour opens up sobbing -> the doctor unfolds his map and slams marks on it; Earl sips from a cup behind him -> backhand SLAP, cup flies (gag)
  '5:r05_hank': (t, c) => { const { ch } = c, knocks = [.95, 1.2, 1.45], marks = [2.45, 3.0, 3.5, 3.8, 4.05], slapT = 3.2;
    if (t < 1.75) { const kk = knocks.find(q => t > q - .12 && t < q + .1);
      const P = stand(ch, '34', -1, { hands: [{ lx: -260, ly: kk ? 260 : 300, over: true, bow: .2 }, REST], face: 'k:standard', blink: blink(t, 2), head: kk ? 6 : 0 }, breathe(t, 3));
      return { P, front: knocks.map(q => W_(t, q, 'KNOCK!', -300 + (q - .95) * 200, -300 - (q - .95) * 160, '#ffffff', -8, .4, 60)).join('') }; }
    const n = MARKS(t, marks) * 6 + 4, sl = SLAP(t, slapT, 1), mk = marks.find(q => t > q - .12 && t < q + .06);
    const hands = [{ lx: -90, ly: 380, over: true, bow: .4 }, sl ? sl : { lx: -20 + (mk ? 0 : 30), ly: mk ? 300 : 260, over: true, bow: .3 }];
    const P = stand(ch, '34', -1, { hands, held: [{ hand: 0, over: true, svg: PM.map(n, .62, -6) }, ...(sl ? [] : [{ hand: 1, over: true, svg: DN.pencil(30, .8) }])], face: t > 3.5 ? 'k:angry' : 'sus', blink: blink(t, 2.4), head: 12 }, breathe(t, 3));
    return { P, front: marks.map(q => W_(t, q, 'TAP!', -160, -200, '#ffffff', -6, .25, 50)).join('') + LABEL(t, 2.5, 'DEATH MAP', 0, -640, '#ffffff', 1.4) }; },
  '5:r05_lady': (t, c) => { const { ch } = c, open = t > 1.6;
    if (!open) return { hide: true };
    const P = stand(ch, '34', 1, { hands: [{ lx: -40, ly: 300, over: true, bow: .5 }, { lx: 60, ly: 300, over: true, bow: .5 }], face: 'wail', blink: null, head: 6 * sin(t * 12) }, breathe(t, 1.2));
    return { P, front: (t > 1.8 ? FX3.tears(0, 150, t, 1) : '') + W_(t, 1.75, 'SOB!', 80, -300, '#ffffff', 6, .6, 60) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, lift = t > 2.5, slapT = 3.2, lost = t > slapT + .05;
    const hands = lost ? (t < 4.0 ? up2(200) : [{ lx: -150, ly: 470, over: true, bow: .5 }, REST]) : lift ? [REST, SIP(-1)] : [REST, CUPH(-1)];
    const P = stand(ch, '34', -1, { hands, held: lost ? [] : [{ hand: 1, over: true, svg: PM.tin(lift ? 40 : 0, true) }], face: lost ? (t < 4.0 ? 'scream' : 'tired') : lift ? 'delight' : 'k:happy', blink: blink(t, 2), head: lift && !lost ? -12 : 0 }, breathe(t, 3));
    return { P, front: PM.flyTin(-60, 260, (t - slapT) / .7, 1) + W_(t, slapT + .02, 'SLAP!', -100, -260, '#ffe24a', -8, .45, 84) + W_(t, 4.0, 'AGAIN?!', 0, -320, '#ffffff', 6, .7, 64) }; },

  // 6. street, the brewery. "And the marks (.45) all crowded (.95) around one pump (1.85). Even (2.15) the brewery (2.65) right next to it had no sick workers (4.39), because they only (5.51) drank beer (5.97)."
  // the doctor holds the map up: the marks swarm round the pump and it glows red; he turns to the brewery gate: Earl + the lady raise tankards, CLINK, chug, flex; BEER ONLY
  '6:r06_hank': (t, c) => { const { ch } = c, n = Math.floor(46 * clamp((t - .3) / 1.4)), turn = t > 2.2;
    const hands = !turn ? [{ lx: -140, ly: 300, over: true, bow: .3 }, { lx: 140, ly: 300, over: true, bow: .3 }] : t > 4.2 && t < 5.0 ? up2(200) : [{ lx: -100, ly: 420, over: true, bow: .4 }, REST];
    const P = stand(ch, '34', turn ? 1 : 1, { hands, held: turn ? [{ hand: 0, over: true, svg: PM.map(46, .5, 10) }] : [{ hand: 0, over: true, svg: PM.map(n, 1.05, 0, t > 1.7 ? (t - 1.7) / .2 : 0, t) }], face: t > 4.2 ? 'jawdrop' : turn ? 'confused' : t > 1.75 ? 'proud' : 'sus', blink: blink(t, 2.2), head: turn ? 0 : 10 },
      breathe(t, 3) + preJump(t, 4.3));
    return { P, shift: [0, jump(t, 4.3, .4, 90)], front: (!turn ? `<g transform="translate(0,170)"></g>` : '') + W_(t, 1.85, 'THE PUMP!', 0, -520, '#ff5a3a', -6, .8, 70) + W_(t, 4.35, 'HEALTHY?!', 0, -360, '#ffffff', 6, .8, 64) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, raise = t > 2.55, clink = 3.0, chug = t > 4.45 && t < 5.35, flex = t > 3.6 && t < 4.4, done = t > 5.4;
    const hands = flex ? [{ lx: -240, ly: 180 + 20 * sin(t * 12), over: true, bow: .9 }, { lx: 240, ly: 180 - 20 * sin(t * 12), over: true, bow: .9 }] : chug ? [REST, SIP(1)] : raise ? [REST, { lx: 200, ly: t < clink + .3 ? 120 : 200, over: true, bow: .2 }] : [REST, { lx: 150, ly: 480, over: true, bow: .4 }];
    const P = stand(ch, '34', 1, { hands, held: flex ? [] : [{ hand: 1, over: true, svg: PR.tankard(1.0, chug ? -60 : raise ? -10 : 0) }], face: chug ? 'delight' : flex ? 'proud' : done ? 'k:happy' : 'k:smirk', blink: blink(t, 2), head: chug ? -18 : 0 }, breathe(t, 3) + preJump(t, clink));
    return { P, shift: [0, jump(t, clink, .35, 70)], front: W_(t, clink, 'CLINK!', 140, -200, '#ffe24a', -8, .5, 70) + W_(t, 3.7, 'STRONG!', -60, -380, '#ffffff', -6, .7, 60) + (done ? W_(t, 5.5, 'HIC!', 60, -300, '#ffffff', 6, .5, 60) : '') +
      LABEL(t, 5.6, 'ONLY BEER', 0, -640, '#ffd23a', 1.13) + (flex ? FX2.stars(0, -120, t) : '') }; },
  '6:r06_lady': (t, c) => { const { ch } = c, raise = t > 2.55, clink = 3.0, chug = t > 4.6 && t < 5.5;
    const hands = chug ? [REST, SIP(-1)] : raise ? [REST, { lx: -200, ly: t < clink + .3 ? 120 : 200, over: true, bow: .2 }] : [REST, { lx: -150, ly: 480, over: true, bow: .4 }];
    const P = stand(ch, '34', -1, { hands, held: [{ hand: 1, over: true, svg: PR.tankard(.95, chug ? 60 : raise ? 10 : 0) }], face: chug ? 'delight' : 'k:happy', blink: blink(t, 2.3), head: chug ? -16 : 0 }, breathe(t, 3) + preJump(t, clink));
    return { P, shift: [0, jump(t, clink, .35, 60)], front: W_(t, 3.05, 'CHEERS!', -60, -330, '#ffffff', 6, .6, 62) }; },

  // 7. parlour across town. "A widow (.34) across town (.9) died too (1.56), because she loved (2.64) that pump's water (3.56) so much she had it delivered (4.8)."
  // the widow sips from a big BROAD ST. jug, goes green, keels over into the floor (THUD); hearts float off the jug; the delivery man (Earl) marches in with ANOTHER jug, sees her, and backs out slowly
  '7:r07_lady': (t, c) => { const { ch } = c, die = 1.3;
    if (t > die) return { P: KO_(ch, -1, t, die), front: W_(t, die + .55, 'THUD', 260, 220, '#ffffff', 6, .5, 70) + (t > 2.1 ? FX7 && '' : '') };
    const P = stand(ch, '34', 1, { hands: [{ lx: 60, ly: 330, over: true, bow: .5 }, { lx: 160, ly: 380, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: PM.jug(-50, .55) }], face: t > .95 ? 'sick' : 'heartEyes', blink: null, head: -12 }, breathe(t, 3));
    return { P, front: LABEL(t, .45, 'ACROSS TOWN', 0, -640, '#ffffff', 1.2) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, inT = 2.1, stop = 3.6, back = 4.95;
    if (t < inT) return { hide: true };
    const hearts = t > 2.1 && t < 4.3 ? [0, 1, 2].map(i => { const ph = (t * .8 + i / 3) % 1; return `<path transform="translate(${-200 + 60 * sin(ph * 6 + i)},${-120 - 300 * ph}) scale(${.8 + .4 * ph})" d="M0,10 C-30,-20 -40,-40 -20,-50 C-8,-56 0,-46 0,-40 C0,-46 8,-56 20,-50 C40,-40 30,-20 0,10 Z" fill="#ff5a7a" stroke="${INK}" stroke-width="4" opacity="${1 - ph}"/>`; }).join('') : '';
    if (t < stop) { const P = walk(ch, t - inT, { T: .24, S: 50, dir: -1, x0: 450, face: 'k:happy', hands: [{ lx: -130, ly: 330, over: true, bow: .4 }, { lx: -40, ly: 350, over: true, bow: .4 }], held: [{ hand: 0, over: true, svg: PM.jug(0, .6) }] });
      return { P, front: hearts + W_(t, 2.6, 'LOVES IT!', -60, -360, '#ff5a7a', -6, .9, 58) }; }
    const x0 = walkX(stop - inT, { T: .24, S: 50, dir: -1, x0: 450 }), retreat = t > back;
    if (retreat) { const P = walk(ch, t - back, { T: .3, S: 30, dir: 1, x0, view: '34', face: 'terrified', hands: [{ lx: -130, ly: 330, over: true, bow: .4 }, { lx: -40, ly: 350, over: true, bow: .4 }], held: [{ hand: 0, over: true, svg: PM.jug(0, .6) }] });
      P.dir = -1; return { P, front: FX.sweat(60, 100, t) }; }
    const P = stand(ch, '34', -1, { x: x0, hands: [{ lx: -130, ly: 300, over: true, bow: .4 }, { lx: -40, ly: 320, over: true, bow: .4 }], held: [{ hand: 0, over: true, svg: PM.jug(0, .6) }], face: t > 4.4 ? 'jawdrop' : 'k:happy', blink: blink(t, 2) }, breathe(t, 3));
    return { P, front: W_(t, 3.65, 'DELIVERY!', x0 - 40, -340, '#ffffff', -6, .8, 60) + W_(t, 4.45, '...UH OH', x0, -330, '#ffffff', 6, .5, 56) }; },

  // 8. at the pump. "You see (.4), the sickness (1.0) wasn't in the air (1.84) at all (2.18). It was in the water (2.88)."
  // the doctor shrugs "you see", waves away the air; Earl (gag) fills a cup again -> a giant drop pops up over the cup: wiggling germs wave at him -> PTOO, he flings it
  '8:r08_hank': (t, c) => { const { ch } = c, see = t > .25 && t < 1.0, wave = t > 1.6 && t < 2.3, pt_ = t > 2.4;
    const hands = see ? shrug(1) : wave ? [{ lx: -60 + 80 * sin(t * 20), ly: 180, over: true, bow: .2 }, REST] : pt_ ? [point(-1, 120), REST] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: see ? 'k:smirk' : pt_ ? 'k:angry' : 'sideeye', blink: blink(t, 2.2) }, breathe(t, 3));
    return { P, front: (wave ? DN.wind(-100, -100, t, 1) : '') + W_(t, 1.75, 'NOT THE AIR', 0, -340, '#ffffff', -4, .7, 54) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, S = SPT(c), pumping = t < 1.3, a = pumping ? PA(t, 10, 20) : 0, see = t > 2.4, spit = t > 3.0;
    const hands = pumping ? [GRIP(c, a)[0], CUPH(1)] : spit ? [{ lx: 300, ly: 150, over: true, bow: .2 }, { lx: -60, ly: 420, over: true, bow: .5 }] : [REST, SIP(1)];
    const P = stand(ch, '34', 1, { hands, held: spit ? [] : [{ hand: 1, over: true, svg: PM.tin(pumping ? 0 : -30, t > .6) }], face: spit ? 'disgust' : see ? 'terrified' : pumping ? 'sus' : 'delight', blink: see ? null : blink(t, 2), rot: see && !spit ? -10 : 0 }, breathe(t, 3));
    return { P, back: PM.on(...HND(c), a, .8) + (pumping ? PM.water(S[0], S[1] + 20, t, 1, 120) : ''), front: PM.drop(170, -200, (t - 2.45) / .3, t) + PM.flyTin(200, 200, (t - 3.0) / .7, 1) + W_(t, 3.0, 'PTOO!', 60, -330, '#9ad86a', -8, .6, 80) +
      W_(t, 2.6, 'HI!', 300, -380, '#9ad86a', 8, .5, 50) + LABEL(t, 2.85, 'THE WATER', 0, -640, '#8fd0f6', .85) }; },

  // 9. the reveal. "And it got there (.7) from a baby's (1.14) dirty diaper (1.7), washed (2.42) into a leaky (3.08) cesspit (3.38) just three (3.9) feet (4.18) from the well (4.72), right under (5.38) that pump (5.74)."
  // the ground under the pump opens as a cut-away: well shaft + cesspit; the neighbour tips her wash bucket -> the diaper lands in the pit, brown seep crawls into the well, "3 FEET";
  // the doctor stamps on the spot, grabs the handle and YANKS it off (back to the first shot); Earl turns green, drops his cup and pulls out a beer instead
  '9:r09_lady': (t, c) => { const { ch } = c, tip = 2.4, after = t > tip + .5;
    const hands = t < tip ? [{ lx: -150, ly: 400, over: true, bow: .4 }, { lx: 0, ly: 380, over: true, bow: .4 }] : t < tip + .5 ? [{ lx: -260, ly: 250, over: true, bow: .3 }, { lx: -120, ly: 220, over: true, bow: .3 }] : [{ lx: -60, ly: 520, bow: .6 }, { lx: 60, ly: 520, bow: .6 }];
    const held = after ? [] : [{ hand: 0, over: true, svg: (x, y) => PM.bucket(x + 70, y + 110, 0, .7) + (t > 1.5 && t < tip + .2 ? PM.diaper(-10, .55)(x + 70, y - 10) : '') }];
    const P = stand(ch, '34', -1, { hands, held, face: after ? 'awkward' : t > 1.5 ? 'disgust' : 'k:standard', blink: blink(t, 2.3), rot: t > tip && t < tip + .5 ? -12 : 0 }, breathe(t, 3));
    return { P, front: FX2.splash(-260, 240, (t - tip - .1) / .6) + W_(t, tip + .05, 'SPLOSH', -200, -300, '#ffffff', -6, .6, 64) + (after && t < 4.2 ? W_(t, tip + .7, 'OOPS', 40, -300, '#ffffff', 6, .8, 56) : '') }; },
  '9:r09_hank': (t, c) => { const { ch } = c, B = pt(c, 'pumpbase', [300, 1000]), stamp = 5.3, grab = 6.1, yank = 6.55, off = 6.9, H = HND(c);
    const cut = `<g transform="translate(40,-430) scale(.7)">${PM.cut(0, 0, (t - .3) / .6, t, (t - 3.0) / .5, (t - 2.6) / .3, (t - 3.85) / .3)}</g>` + (t > 1.1 && t < 2.6 ? LABEL(t, 1.15, 'DIRTY DIAPER', 60, -650, '#ffffff', 1.4) : '');
    if (t < grab) { const pointing = t > .5 && t < stamp, st = t > stamp && t < stamp + .3;
      const P = stand(ch, '34', 1, { hands: pointing ? [{ lx: 260, ly: 620, over: true, bow: .2 }, REST] : [REST, REST], face: t > 4.6 ? 'k:angry' : t > 3.2 ? 'jawdrop' : 'sus', blink: blink(t, 2.2), head: pointing ? 12 : 0,
        feet: st ? [{ x: -34 }, { x: 40, lift: 90 * sin(PI * (t - stamp) / .3) }] : undefined }, breathe(t, 3));
      return { P, front: cut + W_(t, stamp + .15, 'STOMP!', 100, -200, '#ffe24a', -6, .5, 70) }; }
    const a = t < off ? 10 + 30 * clamp((t - yank) / .35) : 0, [tx, ty] = PM.tip(H[0], H[1], a, .85);
    if (t < off) { const pull = t > yank, k = clamp((t - yank) / .35);
      const P = stand(ch, '34', -1, { hands: [{ lx: tx + 6, ly: ty, over: true, bow: .3 }, { lx: tx + 40, ly: ty + 6, over: true, bow: .3 }], face: 'strain', blink: null, rot: pull ? 12 * k : 0 }, breathe(t, 3) + (pull ? 0 : 40));
      return { P, back: PM.on(H[0], H[1], a, .85), front: cut }; }
    const u = t - off;
    const P = stand(ch, '34', -1, { hands: [{ lx: 120, ly: 40, over: true, bow: .2 }, { lx: -150, ly: 520, bow: .7 }], held: [{ hand: 0, over: true, svg: PM.held(-70, .85) }], face: 'proud', blink: blink(t, 2), rot: -10 * Math.exp(-u * 5) * cos(u * 14) }, breathe(t, 3) + squash(t, off + .1));
    return { P, shift: [160 * ease.out(clamp(u / .3)), 0], front: cut + W_(t, off, 'CLANK!', -60, -200, '#ffe24a', -8, .5, 90) + BM.clang(-120, 300, t, off, 1.2) + FX2.stars(120, -140, t) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, see = t > 4.3, green = t > 4.9, beer = t > 6.0;
    const hands = beer ? [REST, t > 6.6 ? SIP(1) : { lx: 160, ly: 300, over: true, bow: .3 }] : green ? [{ lx: 40, ly: 290, over: true, bow: .5 }, { lx: -60, ly: 520, bow: .6 }] : [REST, CUPH(1)];
    const held = beer ? [{ hand: 1, over: true, svg: PR.tankard(.9, t > 6.6 ? -55 : 0) }] : green ? [] : [{ hand: 1, over: true, svg: PM.tin(0, true) }];
    const P = stand(ch, '34', 1, { hands, held, face: beer ? (t > 6.6 ? 'delight' : 'k:smirk') : green ? 'sick' : see ? 'jawdrop' : 'k:happy', blink: blink(t, 2), head: t > 6.6 ? -16 : 0, rot: green && !beer ? 6 * sin(t * 9) : 0 }, breathe(t, 3));
    return { P, front: (green && !beer ? PM.flyTin(150, 420, (t - 4.9) / .8, -1) + FX.cloud(0, -80, .5) : '') + W_(t, 6.05, 'NEW PLAN', 80, -330, '#ffd23a', -6, .9, 58) }; },
};
export { ACT };
