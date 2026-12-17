// WHY ARE TRAFFIC LIGHTS RED, YELLOW AND GREEN: per-second acting (t = scene-local)
// running gag: Earl lost his glasses and says hi to the wrong thing in every era (coat rack, statue, robe, pig, clock, inukshuk).
// payoff (9): they were on his head the whole time (they are drawn on his hair in scenes 1 and 9).
const appear = (t, t0, T = .45) => (t - t0) / T;
const thumb = { lx: 150, ly: 360, over: true, bow: .4 };
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const palm = (dir = 1, y = 420) => ({ lx: dir * 250, ly: y, over: true, bow: .2 });
const EYE = (dx = 20) => ({ lx: dx, ly: 165, over: true, bow: .35 });                   // a hand holding something up to the eyes
const GR = G;
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a', T = 2.6) => t > t0 && t < t0 + T ? FX2.label(x, y, s, 110, (t - t0) / .3, col) : '';
const W_ = (t, t0, s, x, y, col = '#ffffff', a = -6, T = 1.0, sz = 90) => t > t0 && t < t0 + T ? FX6.word(x, y, s, appear(t, t0, .2), sz, col, a) : '';
const shake = (t, t0, t1, a = 10) => t > t0 && t < t1 ? a * sin((t - t0) * 16) : 0;
const side = (c, name) => { const p = pt(c, name); return p && p[0] < 0 ? -1 : 1; };
// Earl says hi to the wrong thing: squint before, wave + HI! during
const hi = (c, name, t, t0, T = 1.5) => { const d = side(c, name), on = t > t0 && t < t0 + T;
  return { d, on, hand: on ? { lx: d * 260, ly: -20 + 40 * sin(t * 14), over: true, bow: .2 } : null, word: W_(t, t0 + .1, 'HI!', d * 90, -230, '#ffffff', -6, 1.2, 104) }; };
const pockets = t => [{ lx: -110, ly: 640 + 30 * sin(t * 9), over: true, bow: .5 }, { lx: 110, ly: 640 + 30 * sin(t * 9 + 2), over: true, bow: .5 }];

const DRIVE = { lx: -150, ly: 560, over: true, bow: .4 }, DRIVE2 = { lx: 120, ly: 580, over: true, bow: .4 };
const ACT = {
  // 1. street. HOOK "This guy just sped (.66) through a red light (1.22), and honestly (2.0), he's not the first person to mess one up (3.9)."
  '1:r01_earl': (t, c) => { const { ch } = c, x = t < 1.7 ? tk([[0, 1100], [1.7, -1300]], t) : t < 2.6 ? -1300 : tk([[2.6, -1300], [3.5, -60]], t), mov = t < 1.7 || (t > 2.6 && t < 3.5);
    return { P: stand(ch, 'side', -1, { hands: [DRIVE, DRIVE2], face: t > 3.5 ? 'k:happy' : 'cool', blink: blink(t, 1.8) }, mov ? 5 * sin(t * 30) : 0), shift: [x, 0],
      front: CAR2D(-1, '#d8473c', mov ? t : 0) + (t < 1.7 ? SPEED(-1, t) : '') + W_(t, .5, 'VROOM!', 0, -260, '#ffd23a', -8, 1.0, 100) + W_(t, 3.5, 'BEEP BEEP', 100, -240, '#ffffff', 6, 1.0, 66) }; },
  '1:r01_hank': (t, c) => { const { ch } = c, scared = t > .8 && t < 2.2, shrug = t > 3.2;
    return { P: stand(ch, scared ? 'front' : '34', -1, { hands: scared ? up2(120) : shrug ? [palm(-1, 420), palm(1, 420)] : [REST, REST], face: scared ? 'terrified' : shrug ? 'sideeye' : 'k:standard', blink: scared ? null : blink(t, 2) }, breathe(t, 3)), shift: [0, jump(t, .85, .4, 120)] }; },

  // 2. London. "The very first traffic light (1.0) went up in London (2.2), and it ran on gas (3.32)."
  '2:r02_hank': (t, c) => { const { ch } = c, show = t > .9;
    return { P: stand(ch, 'front', -1, { hands: [show ? palm(-1, 300) : REST, REST], face: show ? 'proud' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, 2.1, 'LONDON', 300, -720, '#7ad84a', 2.0) + W_(t, 3.3, 'GAS!', -200, -330, '#ff9a3a', -6, .9, 90) }; },
  '2:r02_earl': (t, c) => { const { ch } = c;
    return { P: stand(ch, '34', -1, { hands: [REST, REST], face: t > 1.0 ? 'k:open' : 'k:standard', head: t > 1.0 ? -8 : 0, blink: blink(t, 1.8) }, breathe(t, 3)) }; },

  // 3. "A policeman stood next to it all day (1.86), and turned it by hand (2.42-3.0)."
  '3:r03_hank': (t, c) => { const { ch } = c, L_ = pt(c, 'lever'), crank = t > 2.3, bored = t > .6 && t < 2.2;
    return { P: stand(ch, '34', 1, { hands: crank ? [REST, at(L_, 40 * cos(t * 9), 40 * sin(t * 9), { over: true })] : bored ? [{ lx: 40, ly: 280, over: true, bow: .5 }, REST] : [REST, REST], face: crank ? 'strain' : bored ? 'tired' : 'k:standard', blink: bored ? null : blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .7, 'ALL DAY', 0, -720, '#ffd23a', 1.5) + W_(t, 2.5, 'CREAK', 200, -100, '#ffffff', 6, .8, 60) }; },
  '3:r03_earl': (t, c) => { const { ch } = c;
    return { P: stand(ch, '34', -1, { hands: CROSS, face: 'tired', blink: blink(t, 1.2) }, breathe(t, 3)) }; },

  // 4. golden. "And a few weeks later (.78), it blew up (1.46) in his face (2.04)."
  '4:r04_hank': (t, c) => { const { ch } = c, boom = t > 1.45;
    return { P: stand(ch, 'front', -1, { hands: boom ? up2(150) : [REST, REST], face: boom ? 'ko' : 'k:standard', blink: boom ? null : blink(t, 2), head: boom ? 8 * sin(t * 25) * Math.max(0, 1 - (t - 1.45)) : 0 }, breathe(t, 3)),
      shift: [boom ? 60 * Math.min(1, (t - 1.45) * 5) : 0, jump(t, 1.45, .35, 140)], front: LABEL(t, .4, 'WEEKS LATER', 0, -720, '#ffd23a', 1.0) + W_(t, 1.42, 'BOOM!', -100, -360, '#ff5a2a', -8, 1.2, 140) + (boom ? FX2.stars(0, -60, t) : '') }; },
  '4:r04_earl': (t, c) => { const { ch } = c, boom = t > 1.5;
    return { P: stand(ch, '34', -1, { hands: boom ? up2(130) : [REST, REST], face: boom ? 'jawdrop' : 'k:standard', blink: boom ? null : blink(t, 1.8) }, breathe(t, 3)) }; },

  // 5. [EARL, smug] "Great invention, officer!"
  '5:r05_earl': (t, c) => { const { ch } = c, A = Math.floor(t * 3) % 2;
    return { P: stand(ch, '34', -1, { hands: [{ lx: -40 + 40 * A, ly: 420, over: true, bow: .4 }, { lx: 40 - 40 * A, ly: 420, over: true, bow: .4 }], face: 'k:smirk', head: 4 * sin(t * 6), blink: blink(t, 1.8) }, breathe(t, 3)), front: W_(t, .2, 'CLAP... CLAP', -60, -260, '#ffffff', 0, 1.6, 56) }; },
  '5:r05_hank': (t, c) => { const { ch } = c;
    return { P: stand(ch, 'front', 1, { hands: [REST, REST], face: 'ko', blink: null }, breathe(t, 3)), front: FX.sweat(80, 20, t) + FX2.stars(0, -60, t) }; },

  // 6. railway. "You see (.38), trains (1.14) already used red for stop (1.82-2.18), because you can spot red (3.3-3.5) from really far away (4.5), and green (5.18) meant the track was clear (6.34)."
  '6:r06_hank': (t, c) => { const { ch } = c, pnt = t > 1.6 && t < 3.0, go = t > 5.1;
    return { P: stand(ch, '34', -1, { hands: pnt ? [point(-1, 380), REST] : go ? [REST, thumb] : [REST, REST], face: go ? 'proud' : pnt ? 'k:smirk' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)),
      front: W_(t, 1.9, 'STOP', -220, -360, '#ff3a3a', -6, 1.2, 100) + W_(t, 5.2, 'GO!', 0, -330, '#3ad86a', -6, 1.2, 110) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, far = t > 3.1 && t < 5.0;
    return { P: stand(ch, '34', -1, { hands: far ? [REST, { lx: -40, ly: 110, over: true, bow: .4 }] : [REST, REST], face: far ? 'k:open' : 'k:happy', head: far ? -10 : 0, blink: blink(t, 1.8) }, breathe(t, 3)),
      front: W_(t, 4.3, 'I SEE IT!', -100, -250, '#ffffff', 6, 1.0, 64) }; },

  // 7. Detroit. "Then a cop in Detroit (.88) added yellow (1.49), so drivers got a warning (2.99) before the red (3.73)."
  '7:r07_hank': (t, c) => { const { ch } = c, show = t > 1.3 && t < 2.8, stop = t >= 2.8;
    return { P: stand(ch, 'front', 1, { hands: show ? [REST, palm(1, 300)] : stop ? [REST, { lx: 200, ly: 160, over: true, bow: .2 }] : [REST, REST], face: show ? 'proud' : stop ? 'sideeye' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .8, 'DETROIT', -300, -720, '#7ad84a', 2.0) + W_(t, 1.5, 'YELLOW!', 0, -330, '#ffd23a', -6, 1.2, 100) + W_(t, 3.0, 'SLOW DOWN', 0, -330, '#ffffff', 0, 1.2, 70) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, x = tk([[0, 900], [3.0, 120]], t), mov = t < 3.0;
    return { P: stand(ch, 'side', -1, { hands: [DRIVE, DRIVE2], face: t > 2.8 ? 'k:open' : 'cool', blink: blink(t, 1.8) }, mov ? 3 * sin(t * 20) : 0), shift: [x, 0],
      front: CAR2D(-1, '#2a2a30', mov ? t * .5 : 0, true) + W_(t, 3.0, 'SCREECH', 220, -150, '#ffffff', 6, .8, 60) }; },

  // 8. street golden, light YELLOW. "And this guy (.64)? He still thinks yellow (1.62) means speed up (2.22-2.54)."
  '8:r08_earl': (t, c) => { const { ch } = c, go = t > 2.0, x = go ? tk([[2.0, 700], [3.0, -1400]], t) : 700;
    return { P: stand(ch, 'side', -1, { hands: [DRIVE, DRIVE2], face: go ? 'k:happy' : 'cool', blink: blink(t, 1.8) }, go ? 5 * sin(t * 30) : 0), shift: [x, 0],
      front: CAR2D(-1, '#d8473c', go ? t : 0) + (go ? SPEED(-1, t) : '') + W_(t, 2.1, 'VROOOM!', 0, -260, '#ffd23a', -8, 1.0, 100) }; },
  '8:r08_hank': (t, c) => { const { ch } = c, fp = t > 3.0 && t < 4.0, lol = t >= 4.0;
    return { P: stand(ch, '34', -1, { hands: fp ? [facepalm, REST] : lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : t > 1.4 ? [point(-1, 300), REST] : [REST, REST],
      face: lol ? 'hysterical' : fp ? 'awkward' : 'sideeye', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 2) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)),
      front: W_(t, 1.6, 'YELLOW', -150, -340, '#ffd23a', -6, .8, 80) }; },
};
export { ACT };
