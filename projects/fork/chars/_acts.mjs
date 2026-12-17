// WHO INVENTED THE FORK: per-second acting (t = scene-local, timed to words.json)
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

const EAT = (t, sp = 3, dir = 1) => { const u = (t * sp) % 1; return u < .5 ? toMouth(dir, -20) : { lx: dir * 140, ly: 460, over: true, bow: .5 }; };
const ACT = {
  // 1. dining. HOOK "This guy is eating spaghetti (1.1) with his hands (1.92), and for most of history (3.12), that was totally normal (4.36)."
  '1:r01_earl': (t, c) => { const { ch } = c, h = EAT(t, 1.4);
    return { P: stand(ch, 'front', 1, { hands: [REST, h], held: [{ hand: 1, over: true, svg: FK.noodles(t) }], face: 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)), front: W_(t, 1.95, 'SLURP', 170, -170, '#ffd23a', -6, .9, 70) }; },
  '1:r01_hank': (t, c) => { const { ch } = c, look = t > 1.5;
    return { P: stand(ch, '34', -1, { hands: [REST, { lx: 140, ly: 420, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: FK.fork(.9, -20) }], face: look ? 'sideeye' : 'k:standard', blink: blink(t, 2.1) }, breathe(t, 3)),
      front: W_(t, 4.3, 'NORMAL?', -60, -320, '#ffffff', -4, 1.0, 70) }; },

  // 2. feast. "Kings and knights grabbed (1.04) everything with their fingers (2.36), and wiped them (3.08) on their shirts (3.86)."
  '2:r02_hank': (t, c) => { const { ch } = c, grab = t > .9;
    return { P: stand(ch, 'front', -1, { hands: [REST, grab ? EAT(t, 1.2, 1) : REST], held: grab ? [{ hand: 1, over: true, svg: FK.leg(.9, -20) }] : [], face: grab ? 'k:happy' : 'proud', blink: blink(t, 2.2) }, breathe(t, 3)), front: W_(t, 1.1, 'CHOMP', 150, -200, '#ffffff', 6, .8, 70) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, wipe = t > 3.0;
    return { P: stand(ch, 'front', 1, { hands: wipe ? [{ lx: -60 + 50 * sin(t * 14), ly: 520, over: true, bow: .5 }, { lx: 60 - 50 * sin(t * 14), ly: 560, over: true, bow: .5 }] : [REST, EAT(t, 1.6)], held: wipe ? [] : [{ hand: 1, over: true, svg: FK.leg(.7, 10) }], face: wipe ? 'k:smirk' : 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)),
      front: W_(t, 3.1, 'WIPE WIPE', 0, -280, '#ffd23a', -4, 1.2, 66) }; },

  // 3. Venice. "Then about a thousand years ago (1.35), a princess (2.07) came to Venice (2.93) and ate with a tiny golden fork (3.97-4.53),"
  '3:r03_lady': (t, c) => { const { ch } = c, eat = t > 3.3;
    return { P: stand(ch, 'front', 1, { hands: [REST, eat ? EAT(t, 1.1, 1) : { lx: 140, ly: 460, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: FK.fork(.55, -20, '#f2c230') }], face: eat ? 'proud' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3)),
      front: LABEL(t, 2.8, 'VENICE', 0, -720, '#7ad84a', 2.6) + (t > 4.2 ? FX.shine(140, 250, t) : '') + W_(t, 4.25, 'GOLD!', 0, -330, '#f2c230', -6, 1.0, 80) }; },
  '3:r03_hank': (t, c) => { const { ch } = c, wow = t > 4.3;
    return { P: stand(ch, '34', -1, { hands: [REST, REST], face: wow ? 'jawdrop' : 'k:standard', blink: wow ? null : blink(t, 2) }, breathe(t, 3)) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, wow = t > 4.4;
    return { P: stand(ch, '34', 1, { hands: wow ? up2(120) : [REST, REST], face: wow ? 'terrified' : 'k:standard', blink: wow ? null : blink(t, 1.8) }, breathe(t, 3)) }; },

  // 4. [EARL priest, outraged] "Fingers aren't good enough for you?"
  '4:r04_earl': (t, c) => { const { ch } = c, wig = t < 1.5;
    return { P: stand(ch, '34', 1, { hands: [REST, wig ? { lx: 120 + 20 * sin(t * 18), ly: 120, over: true, bow: .2 } : point(1, 120)], face: 'rage', head: 5 * sin(t * 10), blink: null }, breathe(t, 3)), front: W_(t, .1, 'WIGGLE', 150, -260, '#ffffff', 6, 1.1, 60) }; },
  '4:r04_lady': (t, c) => { const { ch } = c;
    return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 140, ly: 420, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: FK.fork(.55, -20, '#f2c230') }], face: 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3)) }; },
  '4:r04_hank': (t, c) => { const { ch } = c;
    return { P: stand(ch, '34', -1, { hands: CROSS, face: 'sus', blink: blink(t, 2) }, breathe(t, 3)) }; },

  // 5. Venice golden. "The church called it a sin (1.27), and people gossiped (2.19) about her fork for years (3.65)."
  '5:r05_earl': (t, c) => { const { ch } = c, wag = t > .5 && t < 1.9, gos = t > 2.0;
    return { P: stand(ch, '34', gos ? -1 : 1, { hands: wag ? [REST, { lx: 100 + 30 * sin(t * 14), ly: 100, over: true, bow: .2 }] : gos ? [REST, { lx: -60, ly: 260, over: true, bow: .4 }] : [REST, REST], face: wag ? 'rage' : gos ? 'k:smirk' : 'sus', blink: blink(t, 1.8) }, breathe(t, 3)),
      front: W_(t, 1.2, 'SIN!', 160, -280, '#ff3a3a', -8, 1.0, 100) + W_(t, 2.3, 'psst...', -150, -200, '#ffffff', 0, 1.4, 60) }; },
  '5:r05_hank': (t, c) => { const { ch } = c, gos = t > 2.0;
    return { P: stand(ch, '34', -1, { hands: gos ? [REST, { lx: 60, ly: 260, over: true, bow: .4 }] : CROSS, face: gos ? 'k:smirk' : 'sus', blink: blink(t, 2) }, breathe(t, 3)), front: W_(t, 2.9, 'psst...', 120, -200, '#ffffff', 0, 1.2, 60) }; },
  '5:r05_lady': (t, c) => { const { ch } = c;
    return { P: stand(ch, 'front', 1, { hands: [REST, EAT(t, 1.0, 1)], held: [{ hand: 1, over: true, svg: FK.fork(.55, -20, '#f2c230') }], face: 'proud', blink: blink(t, 2.4) }, breathe(t, 3)), front: (t > 3.0 ? FX.shine(140, 250, t) : '') }; },

  // 6. England. "Six hundred years later (1.02), an Englishman (1.76) brought a fork (2.58) home, and everybody laughed (3.76) at him."
  '6:r06_hank': (t, c) => { const { ch } = c, show = t > 2.4, sad = t > 4.0;
    return { P: stand(ch, 'front', -1, { hands: [REST, show ? { lx: 150, ly: 160, over: true, bow: .3 } : REST], held: show ? [{ hand: 1, over: true, svg: FK.fork(1.0, -10) }] : [], face: sad ? 'awkward' : show ? 'proud' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .9, 'ENGLAND', 0, -720, '#7ad84a', 2.2) + (show && !sad ? FX.shine(150, 160, t) : '') }; },
  '6:r06_earl': (t, c) => { const { ch } = c, lol = t > 3.6;
    return { P: stand(ch, '34', 1, { hands: lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, point(1, 100)] : [REST, REST], face: lol ? 'hysterical' : 'k:standard', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 1.7) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)), front: W_(t, 3.8, 'HAHAHA', 120, -250, '#ffffff', -6, 1.2, 70) }; },

  // 7. "You see (.38), a fork has pointy spikes (1.48-1.86), just like the devil's pitchfork (2.96-3.3), so using one felt kind of evil (5.34)."
  '7:r07_hank': (t, c) => { const { ch } = c, up = t > 1.2, horns = t > 2.9;
    return { P: stand(ch, 'front', -1, { hands: [REST, up ? { lx: 150, ly: 120, over: true, bow: .3 } : REST], held: up ? [{ hand: 1, over: true, svg: FK.fork(1.1, 0) }] : [], face: horns ? 'evil' : up ? 'k:smirk' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)),
      front: W_(t, 1.5, 'POINTY', 0, -320, '#ffffff', -4, 1.1, 70) + (horns ? HORNS(0, 40) : '') }; },
  '7:r07_earl': (t, c) => { const { ch } = c, fear = t > 3.0;
    return { P: stand(ch, '34', 1, { hands: fear ? up2(140) : [REST, REST], face: fear ? (t > 5.2 ? 'scream' : 'terrified') : 'k:open', blink: fear ? null : blink(t, 1.8) }, breathe(t, 3)),
      shift: [fear ? -tk([[3.0, 0], [3.6, 50]], t) : 0, 0], front: W_(t, 5.3, 'EVIL!', -120, -260, '#ff3a3a', 8, 1.0, 100) }; },

  // 8. dining golden. "Now almost everybody on Earth (1.54) uses a fork (2.22), except this guy (3.5), who just ate his soup (4.82) with his hands (5.4)."
  '8:r08_hank': (t, c) => { const { ch } = c, fp = t > 4.9 && t < 6.6, lol = t >= 6.6;
    return { P: stand(ch, '34', -1, { hands: fp ? [facepalm, REST] : lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : [REST, t < 2.6 ? EAT(t, 1.0, 1) : { lx: 140, ly: 420, over: true, bow: .4 }], held: fp || lol ? [] : [{ hand: 1, over: true, svg: FK.fork(.9, -20) }],
      face: lol ? 'hysterical' : fp ? 'awkward' : t > 3.2 ? 'sideeye' : 'k:standard', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 2) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)),
      front: LABEL(t, 1.4, 'EVERYBODY', 0, -720, '#ffd23a', 1.4) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, scoop = t > 4.2;
    return { P: stand(ch, 'front', 1, { hands: scoop ? [{ lx: -120, ly: 360, over: true, bow: .4 }, EAT(t, 1.8)] : [{ lx: -120, ly: 360, over: true, bow: .4 }, REST], held: [{ hand: 0, over: true, svg: FK.bowl(.8, scoop ? -10 : 0) }], face: scoop ? 'k:happy' : 'k:standard', blink: blink(t, 1.8) }, breathe(t, 3)),
      front: W_(t, 4.9, 'SLURP', 170, -180, '#ffd23a', -6, 1.0, 70) + (scoop ? FX4.drips ? '' : '' : '') }; },
};
export { ACT };
