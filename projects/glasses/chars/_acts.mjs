// ---------------------------------------------------------------- WHO INVENTED GLASSES: per-second acting (timed to timeline.json; t = scene-local)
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
  // 1. hall. HOOK: "This guy just said hi (.62) to a coat rack, and now he's waiting (2.46) for it to say hi back (3.42). He lost his glasses (4.26) so to him everything (5.98) is a person."
  '1:r01_earl': (t, c) => { const { ch } = c, H1 = hi(c, 'rack', t, .05, 2.0), wait = t >= 2.05 && t < 3.95, pk = t > 4.25 && t < 5.8, H2 = hi(c, 'rack', t, 5.95, 1.6), H = H1.on ? H1 : H2;
    return { P: stand(ch, '34', H.on || wait || t > 5.8 ? H1.d : 1, { hands: H.on ? [H.hand, REST] : wait ? [REST, { lx: H1.d * 90, ly: 60, over: true, bow: .3 }] : pk ? pockets(t) : [REST, REST], face: H.on ? 'k:happy' : wait ? 'k:open' : pk ? 'confused' : 'sus', head: wait ? H1.d * 10 : pk ? 6 * sin(t * 5) : 0, blink: blink(t, 1.7) }, breathe(t, 3)), front: H1.word + H2.word + (wait ? FX6.word(H1.d * 330, -120, '...', appear(t, 2.6, .3), 90, '#ffffff', 0) : '') }; },
  '1:r01_hank': (t, c) => { const { ch } = c, fp = t > 3.4 && t < 4.6, side_ = t > 6.0;
    return { P: stand(ch, '34', -1, { hands: fp ? [facepalm, REST] : side_ ? [palm(-1, 420), REST] : CROSS, face: fp ? 'awkward' : side_ ? 'k:smirk' : 'k:standard', blink: blink(t, 2.1) }, breathe(t, 3)) }; },

  // 2. arena. "For thousands of years nobody had glasses (2.08), so a Roman emperor watched (3.74) the fights through a green gem (5.06), and this guy waved (6.2) at a statue."
  '2:r02_hank': (t, c) => { const { ch } = c, sq = t > .5 && t < 3.6, gem = t >= 3.6 && t < 6.1, meh = t > 6.4;
    return { P: stand(ch, '34', -1, { hands: [REST, gem ? EYE(30) : meh ? { lx: 40, ly: 220, over: true, bow: .5 } : REST], held: gem ? [{ hand: 1, over: true, svg: GL.emerald(1.1) }] : [], face: meh ? 'awkward' : gem ? 'k:smirk' : sq ? 'sus' : 'proud', head: sq ? -10 : 0, blink: gem ? null : blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, 3.1, 'ROME', -330, -700, '#ff7a5a', 2.6) + FX9.lens(-260, -300, t > 4.2 && t < 6.1 ? appear(t, 4.2, .4) : 0, 'glad', t) + (gem ? FX.shine(30, 150, t) : '') }; },
  '2:r02_earl': (t, c) => { const { ch } = c, H = hi(c, 'statue', t, 6.15, 1.7), sq = t > .5 && t < 5.9;
    return { P: stand(ch, '34', H.on || t > 6.1 ? H.d : 1, { hands: H.on ? [H.hand, REST] : sq ? [REST, { lx: 60, ly: 140, over: true, bow: .3 }] : [REST, REST], face: H.on ? 'k:happy' : 'sus', head: sq ? 5 * sin(t * 3) : 0, blink: blink(t, 1.8) }, breathe(t, 3)), front: H.word }; },

  // 3. scriptorium. "Then monks put a glass bump (1.24) on the page, and it made the letters huge (3.38). [EARL, smug:] You're reading with a rock? (4.38-5.2) He said that to a robe. (5.66-6.5)"
  '3:r03_hank': (t, c) => { const { ch } = c, B = pt(c, 'book'), rd = t > 1.2 && t < 4.3, turn = t >= 4.3, fp = t > 5.7;
    return { P: stand(ch, '34', turn ? -1 : 1, { hands: fp ? [facepalm, REST] : [REST, rd ? at(B, -10, -40 + 6 * sin(t * 2), { over: true }) : turn ? { lx: 120, ly: 300, over: true, bow: .4 } : REST], held: rd ? [{ hand: 1, over: true, svg: GL.stone(.8) }] : turn ? [{ hand: 1, over: true, svg: GL.stone(.7) }] : [],
      face: fp ? 'awkward' : turn ? 'sus' : t > 3.3 ? 'starstruck' : 'k:standard', head: turn ? 0 : 8, blink: rd && t > 3.3 ? null : blink(t, 2) }, breathe(t, 3)),
      front: FX9.lens(B[0] - 40, -280, t > 3.3 && t < 4.4 ? appear(t, 3.3, .3) : 0, 'abc', t, '#dff1fa') }; },
  '3:r03_earl': (t, c) => { const { ch } = c, d = side(c, 'robe'), mock = t > 4.3 && t < 5.5, shake_ = t > 5.8;
    return { P: stand(ch, '34', t > 4.2 ? d : 1, { hands: mock ? [REST, point(d, 120)] : shake_ ? [REST, { lx: d * 230, ly: 520 + 30 * sin(t * 16), over: true, bow: .2 }] : [REST, REST], face: mock ? 'k:smirk' : shake_ ? 'k:happy' : 'sus', head: mock ? 6 * abs(sin(t * 12)) : 0, blink: blink(t, 1.8) }, mock ? 4 * abs(sin(t * 12)) : breathe(t, 3)),
      front: W_(t, 4.35, 'HA!', d * 200, -200, '#ffffff', -6, .9, 90) }; },

  // 4. Italy. "So someone in Italy (1.3) stuck two bumps together (1.56-2.7), and boom (3.18), the first real glasses (3.86)."
  '4:r04_hank': (t, c) => { const { ch } = c, S_ = pt(c, 'stall'), grind = t > .4 && t < 3.1, show = t >= 3.15;
    return { P: stand(ch, grind ? '34' : 'front', -1, { hands: grind ? [at(S_, 40 + 40 * sin(t * 10), -20, { over: true }), at(S_, 120 - 40 * sin(t * 10), -20, { over: true })] : show ? [REST, { lx: 150, ly: 180, over: true, bow: .3 }] : [REST, REST],
      held: show ? [{ hand: 1, over: true, svg: GL.rivet(1.1) }] : [], face: show ? 'proud' : 'strain', blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, 1.2, 'ITALY', 330, -700, '#7ad84a', 2.8) + (show ? FX.shine(150, 180, t) : '') + W_(t, 3.15, 'BOOM!', 0, -170, '#ff7a3a', -6, .6, 100) + W_(t, 3.8, 'FIRST GLASSES!', 0, -150, '#ffd23a', -6, 1.4, 66) }; },
  '4:r04_earl': (t, c) => { const { ch } = c, H = hi(c, 'pig2', t, .9, 1.6), wow = t > 3.2;
    return { P: stand(ch, '34', wow ? -1 : H.d, { hands: H.on ? [H.hand, REST] : [REST, REST], face: wow ? 'starstruck' : H.on ? 'k:happy' : 'sus', blink: wow ? null : blink(t, 1.8) }, breathe(t, 3)), front: H.word + W_(t, 2.0, 'OINK', H.d * 420, 120, '#ffb0c0', 8, .9, 70) }; },

  // 5. "Except they had no arms (.9-1.18), so you held them on your nose (2.14-2.86) all day."
  '5:r05_hank': (t, c) => { const { ch } = c, on = t > .15 && t < 1.3, drop = t >= 1.3 && t < 1.9, hold = t >= 1.9;
    return { P: stand(ch, 'front', -1, { hands: [REST, on || hold ? EYE(0) : drop ? { lx: 60, ly: 260, over: true, bow: .4 } : REST], held: on || hold ? [{ hand: 1, over: true, svg: GL.rivet(.95) }] : [], face: drop ? 'jawdrop' : hold ? 'awkward' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)),
      front: (drop ? FX9.fall(0, 170, t, 1.3, (x, y) => GL.rivet(.95, 200 * (t - 1.3))(x, y)) : '') + W_(t, 1.7, 'CLINK', -60, 860, '#ffffff', 6, .8, 70) + W_(t, .85, 'NO ARMS', 0, -160, '#ff5a3a', -6, .9, 84) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, lol = t > 1.7;
    return { P: stand(ch, '34', 1, { hands: lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : [REST, REST], face: lol ? 'hysterical' : 'sus', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 1.7) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)) }; },

  // 6. London (2.72 s). "It took 400 years (.73-1.2) to add arms (1.83)!"
  '6:r06_hank': (t, c) => { const { ch } = c, tap = t > 1.5;
    return { P: stand(ch, 'front', -1, { hands: tap ? [{ lx: -120, ly: 160, over: true, bow: .3 }, { lx: 120, ly: 160, over: true, bow: .3 }] : [REST, thumb], face: 'proud', head: tap ? 4 * sin(t * 6) : 0, blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .6, '400 YEARS LATER', 0, -720, '#ffd23a', 2.1) + W_(t, 1.8, 'ARMS!', 0, -170, '#7ad84a', -6, .9, 96) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, H = hi(c, 'clock', t, .1, 1.3), dong = t > 1.5;
    return { P: stand(ch, '34', H.d, { hands: H.on ? [H.hand, REST] : dong ? up2(120) : [REST, REST], face: dong ? 'wail' : H.on ? 'k:happy' : 'sus', blink: dong ? null : blink(t, 1.8) }, breathe(t, 3)),
      shift: [0, jump(t, 1.5, .45, 130)], front: H.word + W_(t, 1.45, 'DONG!', H.d * 300, -260, '#ffd23a', 8, 1.0, 100) }; },

  // 7. "Then Ben Franklin (.46) got sick of swapping (1.84) two pairs, so he cut (3.56) them both in half (4.3). You see (5.0), the top was for far (6.26), and the bottom was for near (7.44)."
  '7:r07_hank': (t, c) => { const { ch } = c, sw = t > 1.2 && t < 3.0, cut = t >= 3.3 && t < 4.75, bi = t >= 4.75, far = t > 5.6 && t < 6.7, near = t >= 6.8, A = Math.floor(t * 2.2) % 2;
    return { P: stand(ch, 'front', -1, { hands: sw ? [A ? EYE(-10) : REST, A ? REST : EYE(10)] : cut ? [{ lx: -130, ly: 380, over: true, bow: .3 }, { lx: 120, ly: 380, over: true, bow: .3 }] : bi && (far || near) ? [REST, EYE(0)] : [REST, { lx: 150, ly: 200, over: true, bow: .3 }],
      held: sw ? [{ hand: A ? 0 : 1, over: true, svg: GL.specs(.8, 0) }] : cut ? [{ hand: 0, over: true, svg: GL.half(1.2, 10) }, { hand: 1, over: true, svg: GL.scissors(abs(sin(t * 12))) }] : t >= 3.0 ? [{ hand: 1, over: true, svg: GL.specs(1.0, bi ? 1 : 0) }] : [],
      face: bi ? (far || near ? 'k:smirk' : 'proud') : cut ? 'strain' : sw ? 'confused' : 'k:standard', head: sw ? 8 * sin(t * 6) : far ? -12 : near ? 12 : 0, blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .4, 'BEN FRANKLIN', 0, -720, '#ffd23a', 2.4) + W_(t, 4.25, 'SNIP!', -200, 120, '#ffffff', 8, .6, 70) + W_(t, 4.8, 'BIFOCALS!', 0, -170, '#7ad84a', -6, .9, 90) + W_(t, 5.65, 'FAR', 0, -330, '#9fe0ff', 0, 1.0, 90) + W_(t, 6.85, 'NEAR', 0, -60, '#ffd23a', 0, 1.2, 90) + (bi && !far && !near ? FX.shine(150, 200, t) : '') }; },
  '7:r07_earl': (t, c) => { const { ch } = c, yay = t > 4.4 && t < 5.4;
    return { P: stand(ch, '34', 1, { hands: yay ? up2(130) : [REST, REST], face: yay ? 'delight' : t > 3.2 ? 'k:open' : 'sus', head: t > 5.6 ? 5 * sin(t * 4) : 0, blink: blink(t, 1.8) }, breathe(t, 3)), shift: [0, jump(t, 4.4, .4, 90)] }; },

  // 8. arctic. "Way up north (.83), hunters carved snow goggles (1.9-2.4) with tiny slits (2.97-3.25), so the sun (4.19) couldn't blind them (4.75)."
  '8:r08_hank': (t, c) => { const { ch } = c, gog = t > 1.8;
    return { P: stand(ch, 'front', -1, { hands: [REST, gog ? EYE(0) : REST], held: gog ? [{ hand: 1, over: true, svg: GL.goggles(.95) }] : [], face: gog ? 'k:smirk' : 'sus', blink: gog ? null : blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .2, 'ARCTIC', 300, -720, '#9fe0ff', 2.4) + FX9.sun(-380, -640, t, 1) + W_(t, 2.95, 'TINY SLITS', 0, -170, '#ffd23a', -6, 1.0, 70) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, H = hi(c, 'inukshuk', t, 1.0, 1.7), glare = t > 4.1;
    return { P: stand(ch, '34', H.on ? H.d : 1, { hands: H.on ? [H.hand, REST] : glare ? [{ lx: -60, ly: 150, over: true, bow: .4 }, { lx: 60, ly: 150, over: true, bow: .4 }] : [REST, REST], face: H.on ? 'k:happy' : glare ? 'wail' : 'sus', blink: blink(t, 1.6) }, breathe(t, 3)), front: H.word + W_(t, 4.7, 'MY EYES!', 160, -220, '#ffffff', 6, 1.0, 60) }; },

  // 9. hall. "Now billions (.46) of people wear glasses, and this guy (2.28) still can't find his (3.18), because they were on his head (4.8) the whole time (5.26)."
  '9:r09_hank': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, 40), pt_ = t > 4.3 && t < 6.0, lol = t > 6.0;
    return { P: stand(ch, '34', -1, { hands: pt_ ? [point(-1, 300), REST] : lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : [REST, thumb], face: lol ? 'hysterical' : pt_ ? 'k:smirk' : 'proud', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 2) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)),
      front: (t < 2.1 ? FX9.pairs(0, -150, t) : '') + LABEL(t, .4, 'BILLIONS', 0, -720, '#7ad84a', 1.8) + FX9.arrow(E[0] + 10, E[1] - 40, t, t > 4.5 && t < 6.6 ? 1 : 0) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, look = t > 2.2 && t < 4.6, touch = t >= 4.75 && t < 5.7, dumb = t >= 5.7;
    return { P: stand(ch, '34', 1, { hands: look ? pockets(t) : touch ? [REST, { lx: 40, ly: -30, over: true, bow: .3 }] : dumb ? [{ lx: 40, ly: 220, over: true, bow: .5 }, REST] : [REST, REST],
      face: dumb ? 'awkward' : touch ? 'jawdrop' : look ? 'confused' : 'sus', head: look ? 6 * sin(t * 5) : 0, blink: touch ? null : blink(t, 1.7) }, breathe(t, 3)), front: W_(t, 4.85, '!!', 120, -200, '#ffd23a', 0, 1.0, 110) }; },
};
export { ACT };
