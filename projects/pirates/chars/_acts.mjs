// WHY DID PIRATES WEAR EYE PATCHES: per-second acting (t = scene-local, timed to words.json)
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

const ACT = {
  // 1. deck. HOOK "This pirate wears an eye patch (1.1), and there is nothing wrong (2.2) with his eye (3.26). His buddy wears two (4.2), and he just walked (5.56) into the mast (6.1)."
  '1:r01_hank': (t, c) => { const { ch } = c, tap = t > .9 && t < 1.9, ok = t > 2.2 && t < 3.8, fp = t > 6.35;
    return { P: stand(ch, 'front', -1, { hands: fp ? [facepalm, REST] : tap ? [REST, { lx: 40, ly: 150, over: true, bow: .3 }] : ok ? [REST, thumb] : CROSS, face: fp ? 'awkward' : ok ? 'k:smirk' : 'sideeye', blink: blink(t, 2.1) }, breathe(t, 3)),
      front: W_(t, 2.3, 'EYE: FINE', 0, -330, '#7ad84a', -5, 1.4, 70) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, walk = t > 4.6 && t < 6.15, hit = t >= 6.15, wx = tk([[4.6, 0], [6.15, -230]], t);
    return { P: stand(ch, walk || hit ? '34' : 'front', walk || hit ? -1 : 1, { hands: walk ? [{ lx: -230, ly: 420 + 20 * sin(t * 9), over: true, bow: .2 }, { lx: -200, ly: 440 - 20 * sin(t * 9), over: true, bow: .2 }] : hit ? up2(170) : [REST, REST], face: hit ? 'ko' : walk ? 'k:happy' : 'k:standard', blink: blink(t, 1.8), head: hit ? 10 * sin(t * 20) * Math.max(0, 1 - (t - 6.15)) : 0 }, walk ? 6 * abs(sin(t * 9)) : breathe(t, 3)),
      shift: [wx + (hit ? 40 * Math.min(1, (t - 6.15) * 6) : 0), 0], front: W_(t, 6.12, 'BONK!', -150, -260, '#ffd23a', 8, 1.0, 100) + (hit ? FX2.stars(0, -60, t) : '') }; },

  // 2. hold. "Below deck (.62) there were no lights (1.39), so it was pitch black (2.4)."
  '2:r02_hank': (t, c) => { const { ch } = c, grope = t > .5;
    return { P: stand(ch, 'front', -1, { hands: grope ? [{ lx: -220, ly: 380 + 40 * sin(t * 4), over: true, bow: .2 }, { lx: 220, ly: 380 + 40 * sin(t * 4 + 2), over: true, bow: .2 }] : [REST, REST], face: grope ? 'confused' : 'k:standard', blink: null, head: grope ? 8 * sin(t * 3) : 0 }, breathe(t, 3)),
      front: W_(t, 2.4, '?!', 0, -280, '#ffffff', 0, 1.0, 100) }; },
  '2:r02_earl': (t, c) => { const { ch } = c;
    return { P: stand(ch, '34', 1, { hands: [{ lx: 200, ly: 360 + 40 * sin(t * 5), over: true, bow: .2 }, { lx: 230, ly: 400 - 40 * sin(t * 5), over: true, bow: .2 }], face: 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)), shift: [30 * sin(t * 2), 0],
      back: MOUSE(tk([[.3, 380], [3.3, -420]], t), GR - 4, -1, t, .9, '#8a7a70', 1) }; },

  // 3. deck, bright. "And up on deck the sun (1.01) was so bright (1.61) it hurt (1.99)."
  '3:r03_hank': (t, c) => { const { ch } = c, ow = t > .9;
    return { P: stand(ch, 'front', -1, { hands: ow ? [{ lx: -30, ly: 120, over: true, bow: .4 }, { lx: 40, ly: 140, over: true, bow: .4 }] : [REST, REST], face: ow ? 'wail' : 'k:standard', blink: null }, breathe(t, 3)),
      front: FX9.sun(-300, -640, t, 1) + W_(t, 1.9, 'OUCH!', 0, -300, '#ff7a3a', -6, .8, 100) }; },
  '3:r03_earl': (t, c) => { const { ch } = c;
    return { P: stand(ch, 'front', 1, { hands: t > 1.0 ? [REST, thumb] : [REST, REST], face: 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)) }; },

  // 4. hold. "So every time a pirate ran downstairs (1.63), his eyes needed minutes (3.19) to see anything (3.95), and in a sword fight (4.95), that is a very long time (6.4)."
  '4:r04_hank': (t, c) => { const { ch } = c, drop = t > 1.2 && t < 1.65, blind = t >= 1.65, fight = t > 4.8, sw = fight ? -60 + 70 * sin(t * 9) : -40;
    return { P: stand(ch, 'front', -1, { hands: fight ? [{ lx: -200, ly: 360, over: true, bow: .3 }, { lx: 160 + 60 * sin(t * 9), ly: 160, over: true, bow: .2 }] : blind ? [{ lx: -220, ly: 380 + 40 * sin(t * 4), over: true, bow: .2 }, { lx: 220, ly: 380 + 40 * sin(t * 4 + 2), over: true, bow: .2 }] : [REST, REST],
      held: fight ? [{ hand: 1, over: true, svg: PR.cutlass(sw) }] : [], face: fight ? 'strain' : blind ? 'confused' : 'k:standard', blink: null, head: blind ? 8 * sin(t * 3) : 0 }, breathe(t, 3)),
      shift: [0, t < 1.65 ? -260 * Math.max(0, 1 - Math.max(0, t - 1.2) / .45) * (t > 1.2 ? 1 : 1) : 0], front: LABEL(t, 3.1, 'MINUTES', 0, -700, '#ffd23a', 1.8) + W_(t, 6.2, '...', 0, -300, '#ffffff', 0, 1.2, 110) }; },
  '4:r04_earl': (t, c) => { const { ch } = c, fight = t > 4.8, B = side(c, 'barrels');
    return { P: stand(ch, '34', fight ? B : 1, { hands: fight ? [REST, { lx: B * (180 + 60 * sin(t * 11)), ly: 220, over: true, bow: .2 }] : [REST, REST], held: fight ? [{ hand: 1, over: true, svg: PR.cutlass(B * (40 + 60 * sin(t * 11))) }] : [], face: fight ? 'rage' : 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)),
      front: W_(t, 5.2, 'CLANG!', B * 300, -120, '#ffffff', 8, .5, 80) + W_(t, 5.9, 'CLANG!', B * 330, -60, '#ffffff', -8, .5, 80) }; },

  // 5. tavern. [EARL, smug] "Lost it in a fight, huh? (.16-1.4)" "He didn't even answer. (1.84-2.9)"
  '5:r05_earl': (t, c) => { const { ch } = c, mock = t < 1.6, awk = t > 1.9;
    return { P: stand(ch, '34', 1, { hands: mock ? [{ lx: -90, ly: 420, over: true, bow: .4 }, point(1, 120)] : [{ lx: -90, ly: 420, over: true, bow: .4 }, REST], held: [{ hand: 0, over: true, svg: PR.tankard(.8) }], face: awk ? 'awkward' : 'k:smirk', head: mock ? 5 * abs(sin(t * 12)) : 0, blink: blink(t, 1.8) }, mock ? 4 * abs(sin(t * 12)) : breathe(t, 3)),
      front: W_(t, .2, 'HAH!', 160, -230, '#ffffff', -6, .8, 80) }; },
  '5:r05_hank': (t, c) => { const { ch } = c, sip = t > 1.8 && t < 3.0;
    return { P: stand(ch, '34', -1, { hands: [REST, sip ? { lx: -30, ly: 260, over: true, bow: .4 } : { lx: 120, ly: 440, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: PR.tankard(.8, sip ? -30 : 0) }], face: 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3)),
      front: W_(t, 2.2, '*SIP*', -140, -260, '#ffd23a', 0, 1.0, 64) }; },

  // 6. deck golden. "You see (.63), each eye gets used to the dark (2.31) on its own (2.83), so he keeps one eye covered (4.47) all day (4.91)."
  '6:r06_hank': (t, c) => { const { ch } = c, tap = t > 1.2 && t < 3.2, thb = t > 4.3;
    return { P: stand(ch, 'front', -1, { hands: tap ? [REST, { lx: 40, ly: 150, over: true, bow: .3 }] : thb ? [REST, thumb] : CROSS, face: tap ? 'k:smirk' : 'proud', blink: blink(t, 2.2) }, breathe(t, 3)),
      front: W_(t, 1.6, 'DARK MODE: ON', 0, -330, '#9fe0ff', -4, 1.6, 64) + LABEL(t, 4.3, 'ALL DAY', 0, -700, '#ffd23a', 1.2) }; },
  '6:r06_earl': (t, c) => { const { ch } = c;
    return { P: stand(ch, '34', 1, { hands: [REST, REST], face: t > 2.4 ? 'k:open' : 'k:happy', head: 6 * sin(t * 4), blink: blink(t, 1.8) }, breathe(t, 3)) }; },

  // 7. hold. "And when he jumps down (.9), he just flips (1.7) the patch (2.12),"
  '7:r07_hank': (t, c) => { const { ch } = c, air = t > .5 && t < .95, flip = t > 1.6;
    return { P: stand(ch, 'front', -1, { hands: flip ? [REST, { lx: 40, ly: 150, over: true, bow: .3 }] : air ? up2(100) : [REST, REST], face: flip ? 'k:smirk' : 'k:standard', blink: null }, breathe(t, 3)),
      shift: [0, t < .95 ? -300 * Math.max(0, 1 - Math.max(0, t - .5) / .45) : 0], front: W_(t, 1.7, 'FLIP!', 120, -260, '#ffd23a', 6, 1.1, 96) }; },
  '7:r07_earl': (t, c) => { const { ch } = c;
    return { P: stand(ch, '34', 1, { hands: [{ lx: 200, ly: 360 + 40 * sin(t * 5), over: true, bow: .2 }, { lx: 230, ly: 400 - 40 * sin(t * 5), over: true, bow: .2 }], face: 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)) }; },

  // 8. hold. "and boom (.37), he can see (1.21) the whole room (1.73)."
  '8:r08_hank': (t, c) => { const { ch } = c, C_ = pt(c, 'chest');
    return { P: stand(ch, 'front', -1, { hands: t > .4 ? up2(140) : [REST, REST], face: 'starstruck', blink: null }, breathe(t, 3)),
      front: W_(t, .35, 'BOOM!', 0, -300, '#ff7a3a', -6, .7, 110) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, bump = t > 1.3;
    return { P: stand(ch, '34', -1, { hands: [{ lx: -200, ly: 360 + 40 * sin(t * 5), over: true, bow: .2 }, { lx: -230, ly: 400 - 40 * sin(t * 5), over: true, bow: .2 }], face: bump ? 'ko' : 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)),
      front: W_(t, 1.3, 'OOF', -200, -200, '#ffffff', 6, 1.0, 80) + (bump ? FX2.stars(0, -60, t) : '') }; },

  // 9. deck golden. "Nobody wrote it down (1.21) back then, but scientists tested it (2.91), and it works (3.93)."
  '9:r09_hank': (t, c) => { const { ch } = c, show = t > 2.3;
    return { P: stand(ch, 'front', -1, { hands: show ? [REST, { lx: 140, ly: 260, over: true, bow: .3 }] : [{ lx: -90, ly: 560, over: true, bow: .5 }, { lx: 90, ly: 560, over: true, bow: .5 }], held: show ? [{ hand: 1, over: true, svg: PR.paper(1.1) }] : [], face: t > 3.8 ? 'proud' : show ? 'k:smirk' : 'sideeye', blink: blink(t, 2) }, breathe(t, 3)),
      front: W_(t, .3, 'NO RECORDS', 0, -320, '#ff7a5a', -5, 1.6, 64) + LABEL(t, 3.85, 'IT WORKS', 0, -700, '#7ad84a', 1.0) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, wow = t > 3.9;
    return { P: stand(ch, '34', 1, { hands: wow ? up2(130) : [REST, REST], face: wow ? 'delight' : 'k:open', blink: blink(t, 1.8) }, breathe(t, 3)), shift: [0, jump(t, 3.95, .4, 90)] }; },

  // 10. deck. "And his buddy? (.52) He flipped both patches (1.32), and walked (2.18) into the mast again (3.02)."
  '10:r10_earl': (t, c) => { const { ch } = c, flip = t > .85 && t < 1.7, walk = t > 1.9 && t < 2.95, hit = t >= 2.95, wx = tk([[1.9, 0], [2.95, -230]], t);
    return { P: stand(ch, walk || hit ? '34' : 'front', walk || hit ? -1 : 1, { hands: flip ? [{ lx: -40, ly: 150, over: true, bow: .3 }, { lx: 40, ly: 150, over: true, bow: .3 }] : walk ? [{ lx: -230, ly: 420 + 20 * sin(t * 9), over: true, bow: .2 }, { lx: -200, ly: 440 - 20 * sin(t * 9), over: true, bow: .2 }] : hit ? up2(170) : [REST, REST],
      face: hit ? 'ko' : 'k:happy', blink: blink(t, 1.8), head: hit ? 10 * sin(t * 20) * Math.max(0, 1 - (t - 2.95)) : 0 }, walk ? 6 * abs(sin(t * 9)) : breathe(t, 3)),
      shift: [wx + (hit ? 40 * Math.min(1, (t - 2.95) * 6) : 0), 0], front: W_(t, 1.0, 'FLIP! FLIP!', 0, -300, '#ffd23a', 0, .8, 70) + W_(t, 2.92, 'BONK!', -150, -260, '#ffd23a', 8, 1.0, 100) + (hit ? FX2.stars(0, -60, t) : '') }; },
  '10:r10_hank': (t, c) => { const { ch } = c, fp = t > 3.2 && t < 4.3, lol = t >= 4.3;
    return { P: stand(ch, 'front', -1, { hands: fp ? [facepalm, REST] : lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : CROSS, face: lol ? 'hysterical' : fp ? 'awkward' : 'sideeye', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 2) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)) }; },
};
export { ACT };
