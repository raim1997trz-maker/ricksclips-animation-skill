// HOW DISNEY STARTED: per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION (anticipation -> action -> follow-through).
// running gag: whatever Earl (the cartoonist) makes gets SNATCHED away - by the wind, the producer, his wife, the wind again.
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

const ACT = {
  // 1. train. "This guy (.18) is doodling (.72) a mouse (1.14) on a train (1.64), because somebody (2.54) just stole (3.22) his rabbit (3.64)."
  // Earl scribbles a mouse -> jolt -> a gust rips the page off -> it SLAPS onto Hank's face -> Earl leaps, rips it back -> sits, fumes
  '1:r01_earl': (t, c) => { const { ch } = c, hk = theirs(c, 'hank', 0, 0), dx = hk[0] - 0, gust = 2.15, leap = t > 2.45 && t < 3.25,
      face = [0, 230], hf = [hk[0] + 10, hk[1] - (G - SEATK(c)) * 0 + 250];
    const R_ = RUMBLE(t, [1.2]), jolt = t > 1.2 && t < 1.5;
    if (leap) { const u = clamp((t - 2.45) / .3), back = clamp((t - 2.95) / .3), reach = HK(t, [[2.45, [120, 300]], [2.8, [dx * .62, 230]], [2.95, [dx * .55, 260]], [3.2, [200, 380]]]);
      const P = stand(ch, '34', 1, { hands: [reach, { lx: -150, ly: 300, over: true, bow: .3 }], held: t > 2.86 ? [{ hand: 0, over: true, svg: DN.sheet('mouse', .9, -10) }] : [], face: t < 2.86 ? 'scream' : 'k:angry', blink: null, rot: 10 * (u - back) },
        -60 * sin(PI * clamp((t - 2.45) / .8)));
      return { P, shift: [dx * .28 * sin(PI * clamp((t - 2.45) / .8)), 0], front: W_(t, 2.5, 'HEY!', 120, -300, '#ffffff', -6, .7, 90) }; }
    const sitting = t > 3.25, fume = t > 3.3;
    const hands = t < gust ? [PADH(), jolt ? { lx: 260, ly: 200, over: true, bow: .3 } : SCRIB(t)] : sitting ? (fume ? [{ lx: -60, ly: 470, over: true, bow: .4 }, { lx: 150 + 30 * sin(t * 26), ly: 180, over: true, bow: .2 }] : [PADH(), REST]) : [PADH(), { lx: 200, ly: 300, over: true, bow: .3 }];
    const held = t < 2.3 ? [{ hand: 0, over: true, svg: DN.pad(t < gust ? 'mouse' : 'blank', .85, -8, clamp(t / 1.6)) }, { hand: 1, over: true, svg: DN.pencil(jolt ? 60 : 20 + 10 * sin(t * 30)) }]
      : sitting ? [{ hand: 0, over: true, svg: DN.sheet('mouse', .9, -6) }] : [{ hand: 0, over: true, svg: DN.pad('blank', .85, -8) }];
    const P = SITF(ch, c, { hands, held, face: jolt ? 'jawdrop' : t < gust ? 'strain' : sitting ? 'k:angry' : 'jawdrop', blink: t < gust && !jolt ? blink(t, 1.7) : null, head: t < gust ? 8 + 4 * sin(t * 6) : 0 }, -R_ + squash(t, 3.25) * .6);
    const u = t - gust, pg = u > 0 && u < .35 ? DN.sheet('mouse', .9, u * 900)(-40 + dx * u / .35, 360 - 260 * sin(PI * u / .35)) : '';
    return { P, front: pg + (t > gust - .1 && t < gust + .5 ? DN.wind(-300, 200, t, 1) : '') + W_(t, 1.22, 'BUMP!', -180, -150, '#ffd23a', -10, .6, 70) + (fume ? FX6.puff(-20, -60, t) + FX6.puff(40, -80, t + .4) + W_(t, 3.6, 'STOLEN!', 0, -330, '#ff5a3a', -4, 1.0, 84) : '') }; },
  // Hank reads the paper -> jolt flaps it -> peeks -> the flying page slaps his face -> flails -> Earl rips it off -> blinks, shrugs, back to the paper
  '1:r01_hank': (t, c) => { const { ch } = c, slap = t > 2.5 && t < 2.88, R_ = RUMBLE(t, [1.2]), jolt = t > 1.2 && t < 1.55, peek = t > 1.6 && t < 2.5, after = t > 2.88;
    const read = !slap && !(after && t < 3.9), ny = peek ? 520 : 330;
    const hands = slap ? MILL(t, 20, 190) : read ? [{ lx: -110, ly: ny, over: true, bow: .3 }, { lx: 110, ly: ny, over: true, bow: .3 }] : t < 3.4 ? [{ lx: 40, ly: 230, over: true, bow: .5 }, REST] : [{ lx: -200, ly: 380, bow: .8 }, { lx: 200, ly: 380, bow: .8 }];
    const P = SITF(ch, c, { hands, held: read ? [{ hand: 0, over: true, svg: DN.news(jolt ? 20 * sin(t * 40) : 0, .95) }] : [], face: slap ? 'scream' : jolt ? 'jawdrop' : peek ? 'sideeye' : after && t < 3.9 ? 'awkward' : 'k:standard',
      blink: after && t < 3.2 ? (Math.floor(t * 8) % 2) : blink(t, 2.2) }, -RUMBLE(t, [1.2]) + 0 * R_);
    return { P, front: slap ? DN.sheet('mouse', .95, -6 + 10 * sin(t * 30))(0, 330) + W_(t, 2.52, 'SLAP!', 120, -120, '#ff5a3a', 8, .6, 90) : '' }; },

  // 2. studio. "In (.44) 1928 (.92), a young cartoonist (2.34) named Walt (3.16) had a hit (3.74) cartoon rabbit (4.18)."
  // Earl inks a rabbit, flips the flip-book -> the doodle rabbit HOPS out across the studio -> the colleague cheers -> "HIT!" -> Earl leaps; Hank strolls in, rubs his hands
  '2:r02_earl': (t, c) => { const { ch } = c, flip = t > 1.3 && t < 3.6, win = t > 3.6, L = theirs(c, 'lady', 0, 0);
    const hands = win ? up2(110 - 20 * sin(t * 12)) : flip ? [{ lx: 140, ly: 420, over: true, bow: .4 }, { lx: 200 + 20 * sin(t * 40), ly: 380, over: true, bow: .4 }] : [PADH(-40, 450), SCRIB(t, 60, 440)];
    const held = win ? [] : [{ hand: 0, over: true, svg: flip ? DN.pad('rabbit', .8, -4 + 6 * sin(t * 40)) : DN.pad('rabbit', .8, -6, clamp(t / 1.2)) }].concat(flip ? [] : [{ hand: 1, over: true, svg: DN.pencil(15 + 10 * sin(t * 31)) }]);
    const P = stand(ch, '34', 1, { hands, held, face: win ? 'starstruck' : flip ? 'k:happy' : 'strain', blink: win ? null : blink(t, 2), head: flip ? -6 : 10 }, breathe(t, 3) + preJump(t, 3.74));
    // the doodle rabbit hops from the book to the colleague's desk in 3 hops, then bounces on the spot
    const hx = tk([[1.6, 200], [3.7, L[0] - 120]], t), hp = clamp((t - 1.6) / 2.1), hop = abs(sin(PI * hp * 3)) * 260;
    const bun = t > 1.6 ? DN.bunny(hx, 380 - (t < 3.7 ? hop : 90 * abs(sin((t - 3.7) * 9))), t, 1) : '';
    return { P, shift: [0, jump(t, 3.74, .45, 170)], front: bun + (t > 1.55 && t < 1.9 ? FX.sparkle(220, 380, ease.back(clamp((t - 1.55) / .2)), t * 300) : '') + LABEL(t, .4, '1928', 0, -620, '#ffd23a', 2.0) + (win ? FX2.stars(0, -150, t, 6) + W_(t, 3.76, 'HIT!', 120, -360, '#ffd23a', -8, 1.4, 120) : '') }; },
  '2:r02_lady': (t, c) => { const { ch } = c, see = t > 2.6, cheer = t > 3.6;
    const P = stand(ch, '34', -1, { hands: cheer ? up2(130 - 30 * sin(t * 14)) : see ? [{ lx: -40, ly: 330 + 30 * sin(t * 22), over: true, bow: .5 }, { lx: 40, ly: 330 - 30 * sin(t * 22), over: true, bow: .5 }] : [{ lx: -150, ly: 430, over: true, bow: .4 }, REST],
      held: see ? [] : [{ hand: 0, over: true, svg: DN.pencil(-20) }], face: cheer ? 'starstruck' : see ? 'k:surprised' : 'k:standard', blink: blink(t, 2.3) }, breathe(t, 3) + preJump(t, 3.7));
    return { P, shift: [0, jump(t, 3.7, .4, 140) + jump(t, 4.3, .4, 110)] }; },
  '2:r02_hank': (t, c) => { const { ch } = c, inT = 2.4, stop = 3.55;
    if (t < inT) return { P: stand(ch, '34', -1, { x: 900, hands: [REST, REST], face: 'k:standard' }), hide: true };
    if (t < stop) return { P: walk(ch, t - inT, { T: .3, S: 36, dir: -1, x0: 900, view: '34', hands: [{ lx: -150, ly: 430, bow: .5 }, REST], face: 'sideeye' }) };
    const X = 900 - 36 / .3 * (stop - inT), rub = t > 3.8 && t < 4.6, grab = t > 4.6;
    return { P: stand(ch, '34', -1, { x: X, hands: rub ? [{ lx: -30, ly: 400 + 20 * sin(t * 30), over: true, bow: .6 }, { lx: 30, ly: 400 - 20 * sin(t * 30), over: true, bow: .6 }] : grab ? [point(-1, 120), REST] : [REST, REST], face: 'evil', blink: blink(t, 2), head: -6 }, breathe(t, 3)),
      front: rub ? W_(t, 3.85, 'MINE...', X - 40, -300, '#c8ff6a', 6, .9, 74) : '' }; },

  // 3. NY office. "but his producer (.44) owned the rights (1.26), so he just took (2.42) the rabbit (2.86) and most (3.5) of Walt's animators (4.18) too (4.6)."
  // Hank waves the CONTRACT, stamps OWNED -> tug-of-war -> YANK, Earl faceplants -> Hank strolls off with the rabbit, the colleague follows with the whole stack
  '3:r03_hank': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, 0), tug = t > 1.95 && t < 2.5, gone = t > 3.0;
    if (gone) { const P = walk(ch, t - 3.0, { T: .3, S: 44, dir: -1, x0: -60, view: '34', hands: [{ lx: -180, ly: 380, over: true, bow: .3 }, { lx: 120, ly: 420, bow: .5 }], held: [{ hand: 0, over: true, svg: DN.sheet('rabbit', .9, 10) }], face: 'k:smirk' });
      return { P, front: t > 3.3 && t < 3.9 ? W_(t, 3.3, 'COME ON!', -200, -320, '#ffffff', -6, .7, 70) : '' }; }
    const wave = t < 1.9, stampK = clamp((t - 1.2) / .2), X = tug ? tk([[1.95, 0], [2.3, 120], [2.5, -60]], t) : t > 2.5 ? -60 : 0;
    const hands = wave ? [{ lx: 120 + 40 * sin(t * 8), ly: 120 + 30 * cos(t * 8), over: true, bow: .2 }, t > 1.05 && t < 1.4 ? { lx: 60, ly: 140 + 140 * sin(PI * clamp((t - 1.05) / .35)), over: true, bow: .3 } : REST]
      : tug ? [HK(t, [[1.95, [150, 400]], [2.3, [E[0] * .5 - 40, 420]], [2.5, [-120, 380]]]), { lx: -150, ly: 420, over: true, bow: .3 }] : [{ lx: -150, ly: 380, over: true, bow: .3 }, REST];
    const held = wave ? [{ hand: 0, over: true, svg: DN.contract(10 * sin(t * 8), .85, t > 1.26 ? stampK : 0) }] : t > 2.42 ? [{ hand: 0, over: true, svg: DN.sheet('rabbit', .9, 10) }] : [];
    const P = stand(ch, '34', 1, { x: X, hands, held, face: tug ? 'strain' : t > 2.5 ? 'k:smirk' : 'evil', blink: blink(t, 2.1), rot: tug && t > 2.38 ? -8 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 1.28, 'BAM!', 100, -330, '#ff5a3a', -10, .6, 90) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, H = theirs(c, 'hank', 0, 0), tugT = 1.95, yank = 2.42;
    if (t > yank) { const lie = t > 3.4, reach = t > 4.1;
      const P = lie ? stand(ch, 'side', -1, { hands: reach ? [{ lx: -320, ly: 420 - 60 * sin(t * 6), over: true, bow: .2 }, REST] : up2(200), face: reach ? 'k:sad' : 'ko', blink: null, rot: -82, head: reach ? 30 : 0 }, -40) : FALLN(ch, 'side', 1, t, yank + .05);
      return { P, shift: [-140 * ease.out(clamp((t - yank) / .4)), 0], front: (t > 3.0 && t < 3.9 ? FX2.stars(-560, 850, t) : '') + W_(t, 4.2, 'WAIT!', -380, 400, '#ffffff', -6, 1.0, 80) }; }
    const tug = t > tugT;
    const hands = tug ? [{ lx: -300, ly: 400 + 20 * sin(t * 30), over: true, bow: .2 }, { lx: -260, ly: 440, over: true, bow: .3 }] : [{ lx: -60, ly: 420, over: true, bow: .6 }, { lx: 60, ly: 430, over: true, bow: .6 }];
    const P = stand(ch, '34', -1, { hands, held: [{ hand: 0, over: true, svg: DN.sheet('rabbit', .9, tug ? -10 : 0) }], face: tug ? 'strain' : t > .4 ? 'terrified' : 'k:standard', blink: tug ? null : blink(t, 2), rot: tug ? 10 + 4 * sin(t * 30) : 0 }, breathe(t, 3));
    return { P, shift: [tug ? 30 * sin(t * 30) : 0, 0] }; },
  '3:r03_lady': (t, c) => { const { ch } = c, go = 3.55;
    if (t > go) return { P: walk(ch, t - go, { T: .3, S: 40, dir: -1, x0: 0, view: '34', hands: [{ lx: -60, ly: 320, over: true, bow: .5 }, t > 4.0 && t < 4.8 ? { lx: 150 + 40 * sin(t * 18), ly: 80, over: true, bow: .2 } : { lx: 60, ly: 320, over: true, bow: .5 }],
      held: [{ hand: 0, over: true, svg: DN.stack(.8) }], face: t > 4.0 ? 'awkward' : 'k:standard' }), front: W_(t, 4.05, 'BYE!', 120, -300, '#ffffff', 6, .8, 70) };
    const shrug = t > 3.0;
    return { P: stand(ch, '34', 1, { hands: shrug ? [{ lx: -60, ly: 320 + 40 * sin(PI * clamp((t - 3) / .5)), over: true, bow: .5 }, { lx: 60, ly: 320, over: true, bow: .5 }] : [{ lx: -60, ly: 330, over: true, bow: .5 }, { lx: 60, ly: 330, over: true, bow: .5 }],
      held: [{ hand: 0, over: true, svg: DN.stack(.8) }], face: t > 2.45 && t < 3.0 ? 'jawdrop' : shrug ? 'awkward' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3)) }; },

  // 4. train. "So on (.41) the long train ride (.89) home (1.49), Walt (2.17) grabbed (2.27) the pencil (2.75) and drew (3.33) a mouse (3.73)."
  // Earl slumps under a rain cloud -> IDEA bulb -> whips the pencil out -> scribbles like mad (jolt) -> holds up the mouse; his wife pats him, then peeks; Hank snoozes, jolts awake
  '4:r04_earl': (t, c) => { const { ch } = c, idea = 2.05, draw = t > 2.3 && t < 3.6, show = t > 3.6, R_ = RUMBLE(t, [3.0]);
    const hands = t < idea ? [{ lx: -80, ly: 520, over: true, bow: .6 }, { lx: 80, ly: 520, over: true, bow: .6 }] : t < 2.3 ? [PADH(), HK(t, [[idea, [60, 560]], [2.18, [70, 300]], [2.3, [60, 420]]])] : draw ? [PADH(), SCRIB(t, -40, 440, 1.4)] : [{ lx: 240, ly: 300, over: true, bow: .2 }, { lx: -150, ly: 120, over: true, bow: .2 }];
    const held = t < 2.2 ? [] : show ? [{ hand: 0, over: true, svg: DN.pad('mouse', 1.0, 0) }] : [{ hand: 0, over: true, svg: DN.pad('mouse', .85, -8, clamp((t - 2.4) / 1.1)) }, { hand: 1, over: true, svg: DN.pencil(20 + 12 * sin(t * 40)) }];
    const P = SITF(ch, c, { hands, held, face: t < idea ? 'tired' : t < 2.3 ? 'k:surprised' : draw ? 'strain' : 'proud', blink: t < idea ? blink(t, 1.5) : null, head: t < idea ? 18 : 0 }, -R_ + (t < idea ? 30 : 0) + jump(t, idea, .3, 60));
    return { P, front: (t < idea ? DN.rainc(0, -260, t) : '') + DN.bulb(20, -300, (t - idea) / .2 * (t < 2.9 ? 1 : 0), t) + (draw ? SPEEDS(1, t, 300, 3) : '') + (show ? FX.shine(0, 300, t) : '') + W_(t, 2.28, 'GRAB!', 220, 60, '#ffd23a', 8, .6, 70) }; },
  '4:r04_lady': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, 0), pat = t < 2.0, peek = t > 2.7, R_ = RUMBLE(t, [3.0]);
    const hands = pat ? [REST, { lx: 150 + 30 * abs(sin(t * 7)), ly: 260 + 30 * abs(sin(t * 7)), over: true, bow: .4 }] : peek ? (t > 3.75 ? [{ lx: -40, ly: 300 + 30 * sin(t * 22), over: true, bow: .5 }, { lx: 40, ly: 300 - 30 * sin(t * 22), over: true, bow: .5 }] : [REST, { lx: 120, ly: 420, over: true, bow: .4 }]) : up2(200);
    return { P: SITF(ch, c, { hands, face: pat ? 'awkward' : t < 2.7 ? 'jawdrop' : t > 3.75 ? 'starstruck' : 'k:open', blink: blink(t, 2.2), rot: peek ? -8 : 0, head: peek ? -12 : 0 }, -R_ + jump(t, 2.05, .3, 50)), shift: [peek ? 60 * ease.io(clamp((t - 2.7) / .4)) : 0, 0] }; },
  '4:r04_hank': (t, c) => { const { ch } = c, wake = 3.0, R_ = RUMBLE(t, [3.0]);
    const asleep = t < wake;
    return { P: SITF(ch, c, { hands: asleep ? [{ lx: -60, ly: 520, bow: .8 }, { lx: 60, ly: 520, bow: .8 }] : t < 3.6 ? up2(180) : [REST, { lx: -200, ly: 380, over: true, bow: .3 }], face: asleep ? 'tired' : t < 3.6 ? 'jawdrop' : 'sideeye', blink: asleep ? 1 : blink(t, 2), head: asleep ? 20 * sin(t * 1.5) : 0, rot: asleep ? 6 : 0 }, -R_ + jump(t, wake, .35, 110)),
      front: (asleep ? FX6.zzz(80, -120, t) : '') + W_(t, 3.02, 'SNRK!', 120, -260, '#ffffff', 8, .6, 70) }; },

  // 5. quote "A mouse? Seriously?!" - Hank squints at the pad, bursts out laughing, rocks back kicking his feet; Earl hugs the pad and fumes; the wife glares at Hank
  '5:r05_hank': (t, c) => { const { ch } = c, lol = t > .5, R_ = RUMBLE(t);
    const kick = lol ? [{ x: -95, thigh: 60, mix: .8, kneeK: .7, lift: 60 * abs(sin(t * 13)) }, { x: 95, thigh: 60, mix: .8, kneeK: .7, lift: 60 * abs(sin(t * 13 + 1.5)) }] : undefined;
    return { P: SITF(ch, c, { hands: lol ? (t > 1.2 ? [{ lx: -150, ly: 560 - 80 * abs(sin(t * 14)), over: true, bow: .4 }, point(-1, 150)] : LOL) : [REST, { lx: -120, ly: 300, over: true, bow: .4 }], face: lol ? 'hysterical' : 'sideeye', blink: lol ? null : blink(t, 2), rot: lol ? -10 + 8 * sin(t * 12) : 0, head: lol ? -10 : 10, feet: kick }, -R_ + (lol ? 8 * sin(t * 24) : 0)),
      front: W_(t, .55, 'HA HA HA!', 60, -320, '#ffd23a', 8, 1.3, 84) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, hug = t > .7, R_ = RUMBLE(t);
    return { P: SITF(ch, c, { hands: hug ? [{ lx: -50, ly: 440, over: true, bow: .6 }, { lx: 60, ly: 450, over: true, bow: .6 }] : [{ lx: 240, ly: 330, over: true, bow: .2 }, REST], held: [{ hand: 0, over: true, svg: DN.pad('mouse', hug ? .8 : .95, hug ? 10 : 0) }], face: hug ? 'k:angry' : 'proud', blink: blink(t, 2), rot: hug ? -6 : 0 }, -R_),
      front: hug ? FX6.puff(-20, -80, t) + FX6.puff(50, -90, t + .4) : '' }; },
  '5:r05_lady': (t, c) => { const { ch } = c, R_ = RUMBLE(t);
    return { P: SITF(ch, c, { hands: t > .9 ? [{ lx: -150, ly: 560, bow: .9 }, { lx: 150, ly: 560, bow: .9 }] : [REST, REST], face: t > .7 ? 'k:angry' : 'k:standard', blink: blink(t, 2) }, -R_) }; },

  // 6. train. "He called (.34) it Mortimer (.72), but his wife (1.7) hated (1.9) that name (2.44), so it became (3.26) Mickey (3.48)."
  // Earl proudly shows MORTIMER -> the wife SNATCHES the pad -> "NOPE!" -> crosses it out, writes -> flips it round: MICKEY -> Earl bounces, thumbs up
  '6:r06_earl': (t, c) => { const { ch } = c, snatch = 1.6, R_ = RUMBLE(t, [2.6]), happy = t > 3.5;
    const hands = t < snatch ? [{ lx: -230, ly: 330, over: true, bow: .2 }, { lx: 60, ly: 420, over: true, bow: .4 }] : t < 2.0 ? [HK(t, [[snatch, [-40, 300]], [2.0, [-260, 420]]]), REST] : happy ? [{ lx: 150, ly: 300, over: true, bow: .3 }, { lx: 180, ly: 140, over: true, bow: .2 }] : [{ lx: -100, ly: 400, over: true, bow: .5 }, { lx: -40, ly: 400, over: true, bow: .5 }];
    const P = SITF(ch, c, { hands, held: t < snatch ? [{ hand: 0, over: true, svg: DN.pad('mort', 1.0, 0) }] : [], face: t < snatch ? 'proud' : t < 2.1 ? 'jawdrop' : happy ? 'starstruck' : 'k:sad', blink: t < snatch ? blink(t, 2) : null, head: t > 2.1 && t < 3.3 ? -14 : 0 }, -R_ + jump(t, 3.5, .35, 110) + jump(t, 3.9, .3, 70));
    return { P, front: W_(t, .7, 'MORTIMER!', 0, -330, '#ffd23a', -6, .9, 80) + (happy ? FX.shine(0, 100, t) : '') + W_(t, snatch + .02, 'HEY!', -60, -200, '#ffffff', -10, .5, 70) }; },
  '6:r06_lady': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, 0), snatch = 1.6, R_ = RUMBLE(t, [2.6]), scrib = t > 2.25 && t < 3.15, showT = 3.26;
    const grab = t > 1.45 && t < 1.85, have = t >= 1.6;
    const hands = grab ? [HK(t, [[1.45, [-60, 420]], [1.6, [E[0] - 40, 300]], [1.85, [-40, 440]]]), REST] : !have ? [REST, REST] : t < 2.25 ? [PADH(-40, 440), { lx: 160 - 120 * abs(sin(t * 12)), ly: 300, over: true, bow: .3 }] : scrib ? [PADH(-40, 440), SCRIB(t, 20, 440, 1.3)] : [{ lx: 240, ly: 330, over: true, bow: .2 }, { lx: 60, ly: 430, over: true, bow: .4 }];
    const kind = t < 2.6 ? 'mort' : t < showT ? 'mortx' : 'mick';
    const held = have ? [{ hand: 0, over: true, svg: DN.pad(kind, t > showT ? 1.0 : .85, t > showT ? 0 : -8) }].concat(scrib ? [{ hand: 1, over: true, svg: DN.pencil(10 + 20 * sin(t * 30)) }] : []) : [];
    const P = SITF(ch, c, { hands, held, face: t < 1.2 ? 'k:standard' : t < 2.25 ? 'awkward' : scrib ? 'strain' : t > showT ? 'proud' : 'k:smirk', blink: blink(t, 2.2), head: t > 1.9 && t < 2.3 ? 18 * sin(t * 30) : 0 }, -R_);
    return { P, front: W_(t, 1.95, 'NOPE!', 120, -300, '#ff5a3a', 8, .7, 86) + (scrib ? SPEEDS(1, t, 300, 2) : '') + (t > showT ? FX.sparkle(-160, 160, .6, t * 200) + FX.sparkle(160, 120, .5, -t * 200) : '') }; },
  '6:r06_hank': (t, c) => { const { ch } = c, R_ = RUMBLE(t, [2.6]), lol = t > .8 && t < 1.6, clap = t > 3.5;
    return { P: SITF(ch, c, { hands: lol ? LOL : clap ? [{ lx: -40, ly: 330 + 30 * sin(t * 24), over: true, bow: .5 }, { lx: 40, ly: 330 - 30 * sin(t * 24), over: true, bow: .5 }] : t > 1.9 && t < 2.6 ? [{ lx: -150, ly: 330, over: true, bow: .3 }, REST] : [REST, REST], face: lol ? 'hysterical' : clap ? 'k:happy' : 'sideeye', blink: blink(t, 2), rot: lol ? 8 * sin(t * 14) : 0 }, -R_) }; },

  // 7. theater. "You see (.33), months later (1.01) they gave (1.59) that mouse a voice (2.47) in one of the first cartoons (3.73) with synced sound (4.61)."
  // Earl dashes in with a film reel, HURLS it up to the projector -> the screen starts making SOUND -> Earl conducts with his pencil; the audience jumps out of their seats, popcorn explodes, then they bop to the beat
  '7:r07_earl': (t, c) => { const { ch } = c, inT = 1.0, throwT = 1.25, scr = pt(c, 'screen', [400, -300]);
    if (t < inT) return { P: walk(ch, t, { T: .2, S: 46, dir: 1, x0: -230, view: '34', hands: [{ lx: 60, ly: 300, over: true, bow: .4 }, { lx: -60, ly: 320, over: true, bow: .4 }], held: [{ hand: 0, over: true, svg: DN.reel(t * 200, .8) }], face: 'k:open' }), front: SPEEDS(1, t, 300, 3) };
    const thrown = t > throwT, cond = t > 1.6, u = t - throwT;
    const hands = !thrown ? [{ lx: 120, ly: 120 - 200 * clamp((t - inT) / .25), over: true, bow: .2 }, REST] : cond ? [{ lx: 200 + 120 * sin(t * 9), ly: 120 + 90 * cos(t * 9), over: true, bow: .2 }, { lx: -200 - 60 * sin(t * 9 + 1), ly: 200 + 60 * cos(t * 9), over: true, bow: .2 }] : up2(60);
    const P = stand(ch, cond ? 'front' : '34', 1, { x: 0, hands, held: !thrown ? [{ hand: 0, over: true, svg: DN.reel(t * 200, .8) }] : cond ? [{ hand: 0, over: true, svg: DN.pencil(-40 + 50 * sin(t * 9)) }] : [], face: cond ? (t > 4.0 ? 'k:open' : 'k:happy') : 'strain', blink: blink(t, 2), rot: cond ? 6 * sin(t * 9) : 0 }, breathe(t, 3) + (cond ? 30 * abs(sin(t * 4.5)) : preJump(t, throwT)));
    const reel = thrown && u < .9 ? DN.reel(t * 900, .8)(120 + 400 * u, 100 - 1500 * u + 300 * u * u) : '';
    return { P, front: reel + (t > 1.59 ? NOTES(scr[0] + 220, scr[1] + 200, t, 3) + NOTES(scr[0] - 260, scr[1] + 260, t + .5, 2) : '') + (t > 4.0 ? NOTES(40, -60, t * 1.2, 2) : '') + LABEL(t, 4.6, 'SOUND!', 0, -560, '#ffd23a', 1.2) }; },
  '7:r07_hank': (t, c) => { const { ch } = c, boom = 2.47, bop = t > 3.2, air = t > boom && t < boom + .5;
    if (air) { const u = (t - boom) / .5;
      return { P: stand(ch, 'front', 1, { hands: up2(80), face: 'scream', blink: null }, -60), shift: [0, -260 * sin(PI * u)], front: DN.kernels(0, 300, t, boom, 14) + W_(t, boom + .02, 'WHOA!', 0, -360, '#ffffff', -8, .6, 90) }; }
    const eat = t < boom && (t % 1.1) < .5;
    return { P: SEAT && sit(ch, 'front', 1, SEAT(c, .44), { hands: bop ? [{ lx: -150 - 40 * sin(t * 9), ly: 300 + 60 * sin(t * 9), over: true, bow: .3 }, { lx: 150 + 40 * sin(t * 9), ly: 300 - 60 * sin(t * 9), over: true, bow: .3 }] : [{ lx: -100, ly: 480, over: true, bow: .5 }, eat ? toMouth(1, -30) : REST],
      held: t < boom ? [{ hand: 0, over: true, svg: DN.popcorn(.7) }] : [], face: bop ? 'k:happy' : t < boom ? 'tired' : 'jawdrop', blink: blink(t, 1.8), head: bop ? 10 * sin(t * 9) : 0, feet: bop ? [{ x: -95, thigh: 60, mix: .8, kneeK: .7, lift: 30 * abs(sin(t * 9)) }, { x: 95, thigh: 60, mix: .8, kneeK: .7 }] : undefined }, squash(t, boom + .5)),
      front: t > boom ? DN.kernels(0, 300, t, boom, 14) : '' }; },
  '7:r07_lady': (t, c) => { const { ch } = c, boom = 2.47, air = t > boom + .05 && t < boom + .5, bop = t > 3.4;
    if (air) return { P: stand(ch, 'front', 1, { hands: up2(80), face: 'k:surprised', blink: null }, -60), shift: [0, -200 * sin(PI * (t - boom - .05) / .45)] };
    return { P: sit(ch, 'front', 1, SEAT(c, .44), { hands: bop ? up2(110 + 60 * sin(t * 9)) : [{ lx: -80, ly: 520, over: true, bow: .6 }, { lx: 80, ly: 520, over: true, bow: .6 }], face: bop ? 'starstruck' : 'k:standard', blink: blink(t, 2.4), rot: bop ? 8 * sin(t * 4.5) : 0 }, squash(t, boom + .5)) }; },

  // 8. theater. "And audiences (.35) went crazy (1.19), and that tiny mouse (2.45) built an empire (3.35)."
  // everybody jumps and cheers, confetti -> Earl bows, then dances -> EMPIRE! coins rain down, one bonks Earl, he grins with stars round his head
  '8:r08_earl': (t, c) => { const { ch } = c, bow = t > .35 && t < 1.1, dance = t > 1.2 && t < 3.3, bonk = 3.75;
    if (dance) return { P: walk(ch, t - 1.2, { T: .22, S: 0, dir: sin(t * 3) > 0 ? 1 : -1, x0: 60 * sin(t * 3), view: '34', hands: up2(120 + 60 * sin(t * 14)), face: 'k:happy' }), front: t > 2.45 ? DN.bunny(0, -200 + 20 * sin(t * 12), t, 0) + `<g transform="translate(160,${-180 + 30 * abs(sin(t * 8))})">${DOODLE('mouse', 1.1)}</g>` : '' };
    const daze = t > bonk;
    const P = stand(ch, 'front', 1, { hands: bow ? [{ lx: -100, ly: 560, bow: .8 }, { lx: 120, ly: 300, over: true, bow: .3 }] : daze ? [{ lx: -150, ly: 380, bow: .8 }, { lx: 150, ly: 380, bow: .8 }] : up2(140), face: bow ? 'proud' : daze ? 'starstruck' : 'k:happy', blink: daze ? null : blink(t, 2),
      rot: bow ? 0 : daze ? 8 * sin((t - bonk) * 8) * Math.exp(-(t - bonk) * 1.5) : 0, head: bow ? 30 : 0 }, breathe(t, 3) + squash(t, bonk) + (bow ? 40 : 0));
    const coin = t > 3.4 && t < bonk ? MP.coin(1.4)(0, -900 + 900 * ((t - 3.4) / (bonk - 3.4)) ** 2) : '';
    return { P, front: coin + (daze ? FX2.stars(0, -120, t) + W_(t, bonk, 'BONK!', 120, -300, '#ff5a3a', -8, .7, 100) : '') + LABEL(t, 3.35, 'EMPIRE!', 0, -620, '#ffd23a', 1.1) }; },
  '8:r08_hank': (t, c) => { const { ch } = c, coins = t > 3.35;
    const P = stand(ch, 'front', 1, { hands: coins ? [{ lx: -140, ly: 200, over: true, bow: .3 }, { lx: 140, ly: 200, over: true, bow: .3 }] : t > 1.19 && t < 1.5 ? [{ lx: 150, ly: 60, over: true, bow: .2 }, REST] : up2(120 + 50 * sin(t * 12)), face: coins ? 'starstruck' : 'hysterical', blink: null }, breathe(t, 3) + preJump(t, .5) + preJump(t, 1.4));
    return { P, shift: [0, coins ? 0 : jump(t, .5, .42, 150) + jump(t, 1.4, .42, 150) + jump(t, 2.3, .42, 120)], front: DN.confetti(0, 0, t, 1.19) + (coins ? DN.rain(-200, -200, t, 3.35, 12, (x, y) => MP.coin(.9)(x, y)) : '') + W_(t, .4, 'BRAVO!', 0, -330, '#ffd23a', 8, .9, 84) }; },
  '8:r08_lady': (t, c) => { const { ch } = c, coins = t > 3.35;
    const P = stand(ch, 'front', 1, { hands: coins ? [{ lx: -60, ly: 220, over: true, bow: .4 }, { lx: 60, ly: 220, over: true, bow: .4 }] : [{ lx: -40, ly: 260 + 40 * sin(t * 24), over: true, bow: .5 }, { lx: 40, ly: 260 - 40 * sin(t * 24), over: true, bow: .5 }], face: coins ? 'jawdrop' : 'starstruck', blink: null }, breathe(t, 3) + preJump(t, .9) + preJump(t, 1.9));
    return { P, shift: [0, coins ? 0 : jump(t, .9, .42, 130) + jump(t, 1.9, .42, 130)], front: coins ? DN.rain(200, -200, t, 3.5, 8, (x, y) => MP.coin(.9)(x, y)) : '' }; },

  // 9. train. "And the rabbit (.55)? Disney finally (.97) got him back (1.77), almost 80 years later (2.61)."
  // Hank leans over and hands Earl the old yellowed rabbit sketch -> Earl hugs it, hearts -> a GUST snatches it out of the window (again) -> Earl lunges, Hank grabs his coat -> both thump back down -> Earl sighs and starts doodling again (loops to shot 1)
  '9:r09_earl': (t, c) => { const { ch } = c, get = 1.55, gust = 3.3, back = 4.55, R_ = RUMBLE(t, [4.6]), win = pt(c, 'window', [-200, 200]);
    if (t > gust + .15 && t < back) { const u = clamp((t - gust - .15) / .4);
      return { P: stand(ch, '34', -1, { hands: [HK(t, [[gust + .15, [-100, 300]], [gust + .55, [win[0] * .7, 120]], [back, [win[0] * .7 + 40 * sin(t * 20), 140]]]), { lx: 120, ly: 300, over: true, bow: .3 }], face: 'scream', blink: null, rot: -14 * u }, -60 * u),
        front: DN.sheet('rabbit', .9, t * 500, 1)(win[0] * .8 - 600 * (t - gust), 120 - 900 * (t - gust)) + W_(t, gust + .2, 'NOOO!', -160, -320, '#ffffff', -8, 1.0, 90) }; }
    const hug = t > get && t < gust, doodle = t > back + .5 || t < get - .3;
    const hands = doodle ? [PADH(), SCRIB(t)] : hug ? [{ lx: -50, ly: 420, over: true, bow: .6 }, { lx: 60, ly: 430, over: true, bow: .6 }] : t < gust + .15 ? [{ lx: 140, ly: 380, over: true, bow: .4 }, REST] : [REST, REST];
    const held = doodle ? [{ hand: 0, over: true, svg: DN.pad('mouse', .85, -8, t < get ? 1 : clamp((t - back - .5) / 1.2)) }, { hand: 1, over: true, svg: DN.pencil(20 + 10 * sin(t * 30)) }] : hug ? [{ hand: 0, over: true, svg: DN.sheet('rabbit', .85, 8, 1) }] : [];
    const P = SITF(ch, c, { hands, held, face: hug ? 'starstruck' : t > back && t < back + .5 ? 'tired' : doodle ? 'strain' : 'k:surprised', blink: hug ? null : blink(t, 1.8), head: doodle ? 8 : 0, rot: hug ? 6 * sin(t * 5) : 0 }, -R_ + squash(t, back) * .6);
    return { P, front: (hug ? FX7.hearts(0, -100, t) : '') + (t > gust - .1 && t < gust + .3 ? DN.wind(-500, 200, t, -1) : '') + LABEL(t, 2.45, '80 YEARS LATER', 0, -640, '#ffd23a', 1.6) }; },
  '9:r09_hank': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, 0), give = t > .4 && t < 1.9, grabT = 3.55, back = 4.55, R_ = RUMBLE(t, [4.6]);
    if (give) { const u = clamp((t - .4) / .5), r = 1 - clamp((t - 1.55) / .35);
      return { P: stand(ch, '34', -1, { hands: [HK(t, [[.4, [-100, 400]], [1.0, [E[0] * .45, 330]], [1.55, [E[0] * .45, 330]], [1.9, [-120, 420]]]), REST], held: t < 1.55 ? [{ hand: 0, over: true, svg: DN.sheet('rabbit', .85, -6, 1) }] : [], face: 'k:happy', blink: blink(t, 2), rot: -10 * u * r }, -50 * u * r),
        shift: [E[0] * .25 * Math.min(u, r), 0] }; }
    if (t > grabT && t < back) return { P: stand(ch, '34', -1, { hands: [{ lx: -320, ly: 420, over: true, bow: .2 }, { lx: -280, ly: 460, over: true, bow: .2 }], face: 'strain', blink: null, rot: 12 }, -40), shift: [E[0] * .3, 0], front: W_(t, grabT + .05, 'GOTCHA!', -100, -300, '#ffffff', 6, .7, 70) };
    const fp = t > 4.9;
    return { P: SITF(ch, c, { hands: fp ? [facepalm, REST] : t < .4 ? [{ lx: -120, ly: 430, over: true, bow: .4 }, REST] : t > 3.2 && t < grabT ? up2(180) : [REST, REST], held: t < .4 ? [{ hand: 0, over: true, svg: DN.sheet('rabbit', .85, -6, 1) }] : [], face: fp ? 'tired' : t > 3.2 ? 'jawdrop' : 'k:happy', blink: blink(t, 2.1) }, -R_ + squash(t, back) * .6) }; },
};
export { ACT };
