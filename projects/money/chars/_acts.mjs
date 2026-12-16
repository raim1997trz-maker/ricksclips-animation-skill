// ---------------------------------------------------------------- WHO INVENTED MONEY: per-second acting (timed to timeline.json; t = scene-local)
// running gag: Earl tries to pay with his cow in every era; nobody takes it. Scene 9 the cow eats the paper money; scene 10 Earl pays by card and the cow walks free.
const appear = (t, t0, T = .45) => (t - t0) / T;
const thumb = { lx: 150, ly: 360, over: true, bow: .4 };
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const palm = (dir = 1, y = 420) => ({ lx: dir * 250, ly: y, over: true, bow: .2 });
const GR = G;
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a', T = 2.6) => t > t0 && t < t0 + T ? FX2.label(x, y, s, 110, (t - t0) / .3, col) : '';
const shake = (t, t0, t1, a = 10) => t > t0 && t < t1 ? a * sin((t - t0) * 16) : 0;
const ROPE_HAND = side => at([side * 120, 600]);                         // Earl's rope hand (his own rig coords): side = where the cow is (-1 left)
// cow puppet: draws only the cow (and its rope to Earl's hand)
const cowJob = fn => (t, c) => { const o = fn(t, c); const P = stand(c.ch, '34', 1, {});
  let rope = '';
  if (o.rope) { const side = o.rope, E = theirs(c, 'earl', side * 120, 600), cx = (o.x || 0) + (o.dir || 1) * 320 * .72, cy = GR - 560 * .72; rope = FX7.rope(cx, cy, E[0], E[1]); }
  return { P, only: (o.back || '') + COW(o.x || 0, GR, o.dir || 1, { t, s: .72, ...o }) + rope + (o.front || '') }; };
const MOO = (t, t0, x = 380, y = -60, T = .7) => t > t0 && t < t0 + T ? FX6.word(x, y, 'MOO!', (t - t0) / .2, 96, '#ffffff', -6) : '';
const mooU = (t, t0, T = .7) => t > t0 && t < t0 + T ? sin(PI * (t - t0) / T) : 0;

const ACT = {
  // 1. modern cafe. "Who invented money? Earl needs to know. He just tried to pay for coffee with a cow."
  '1:r01_hank': (t, c) => { const { ch } = c, no = t > 2.9;
    return { P: stand(ch, '34', -1, { hands: [REST, { lx: 120, ly: 420, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: MP.cup(.9, t) }], face: no ? 'disgust' : 'k:standard', head: shake(t, 3.0, 3.9, 12), blink: blink(t, 2.2) }, breathe(t, 3)) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, offer = t > 2.4;
    return { P: stand(ch, '34', 1, { hands: [ROPE_HAND(-1), offer ? palm(1) : REST], face: offer ? 'proud' : 'k:happy', head: offer ? 6 : 0, blink: blink(t, 1.8), viseme: t > .8 && t < 1.6 ? talk(t) : null }, breathe(t, 3)) }; },
  '1:r01_cow': cowJob((t, c) => ({ dir: 1, rope: -1, moo: mooU(t, 3.1), front: MOO(t, 3.1) })),

  // 2. stone age, 10,000 BC. "...no money. You just swapped stuff." / "A cow for a sack of grain. Fair deal."
  '2:r02_hank': (t, c) => { const { ch } = c, sack = t > 4.5, deal = t > 5.6;
    return { P: stand(ch, '34', -1, { hands: deal ? [REST, thumb] : sack ? [{ lx: -150, ly: 300, over: true, bow: .3 }, REST] : [REST, REST], held: sack && !deal ? [{ hand: 0, over: true, svg: MP.sack(1) }] : [],
      face: deal ? 'k:happy' : sack ? 'proud' : 'k:standard', head: t < 3.5 ? 4 * sin(t * 1.5) : 0, blink: blink(t, 2.1) }, breathe(t, 3)),
      front: LABEL(t, .3, '10,000 BC', 0, -720) + (deal ? FX6.word(-60, -260, 'DEAL!', appear(t, 5.6, .25), 100, '#7ad84a') : '') }; },
  '2:r02_earl': (t, c) => { const { ch } = c, show = t > 3.8 && t < 5.6, deal = t > 5.6, swap = t > 2.4 && t < 3.6;
    return { P: stand(ch, '34', 1, { hands: [ROPE_HAND(-1), deal ? thumb : show ? palm(1, 380) : swap ? { lx: 160, ly: 470 - 60 * sin((t - 2.4) * 5), over: true, bow: .4 } : REST], face: deal ? 'delight' : show ? 'proud' : 'k:happy', head: show ? -6 : 0, blink: blink(t, 1.8) }, breathe(t, 3)) }; },
  '2:r02_cow': cowJob((t, c) => ({ dir: 1, rope: -1, head: t < 3.6 ? .9 : 0, moo: mooU(t, 4.0, .6), front: MOO(t, 4.0, 380, -60, .6) })),

  // 3. "But what if the grain guy didn't need a cow? No deal."
  '3:r03_hank': (t, c) => { const { ch } = c, no = t > 2.8;
    return { P: stand(ch, '34', -1, { hands: no ? CROSS : [REST, { lx: 60, ly: 250, over: true, bow: .5 }], face: no ? 'disgust' : 'sus', head: no ? shake(t, 2.8, 3.7, 12) : -6, blink: blink(t, 2) }, breathe(t, 3)),
      front: FX4.think(0, -160, 'NEED|SHOES', t > 1.3 ? appear(t, 1.3, .5) : 0, { side: 1, size: 78, t }) + (no ? FX6.word(-40, 300, 'NO DEAL', appear(t, 2.8, .25), 100, '#ff5a3a', 6) : '') }; },
  '3:r03_earl': (t, c) => { const { ch } = c, sad = t > 3.0;
    return { P: stand(ch, '34', 1, { hands: [ROPE_HAND(-1), sad ? { lx: 40, ly: 200, over: true, bow: .5 } : palm(1, 400)], face: sad ? 'wail' : 'k:happy', head: sad ? 10 : 0, blink: sad ? null : blink(t, 1.6) }, breathe(t, 3)) }; },
  '3:r03_cow': cowJob((t, c) => ({ dir: 1, rope: -1, moo: mooU(t, 3.05, .6), eyes: t > 3.0 ? 'closed' : 'open', front: MOO(t, 3.05, 380, -60, .6) })),

  // 4. beach market: "Salt." (2.6) "And seashells." (3.3) / "Cowrie shells were money for thousands of years." 4.12-6.45
  '4:r04_hank': (t, c) => { const { ch } = c, salt = t > 2.3 && t < 4.2, sh = t > 3.1 && t < 4.3, give = t >= 4.3;
    return { P: stand(ch, '34', -1, { hands: [sh ? { lx: -170, ly: 270, over: true, bow: .3 } : give ? palm(-1, 420) : REST, salt ? { lx: 150, ly: 230, over: true, bow: .3 } : REST],
      held: [...(salt ? [{ hand: 1, over: true, svg: MP.salt(1) }] : []), ...(sh ? [{ hand: 0, over: true, svg: MP.shells(1.3) }] : [])], face: give ? 'k:smirk' : 'proud', blink: blink(t, 2) }, breathe(t, 3)),
      front: (salt ? FX6.word(220, -40, 'SALT', appear(t, 2.5, .25), 90, '#ffffff', -6) : '') + (sh ? FX6.word(-200, -60, 'SHELLS', appear(t, 3.25, .25), 90, '#ffd23a', 6) : '') }; },
  '4:r04_earl': (t, c) => { const { ch } = c, has = t > 4.4;
    return { P: stand(ch, has ? 'front' : '34', 1, { hands: [ROPE_HAND(-1), has ? { lx: 230, ly: 300, over: true, bow: .3 } : REST], held: has ? [{ hand: 1, over: true, svg: MP.shells(1.4) }] : [], face: has ? 'starstruck' : 'k:open', head: has ? -8 : 0, blink: has ? null : blink(t, 1.7) }, breathe(t, 3)),
      front: has ? FX.shine(90, 230, t) : '' }; },
  '4:r04_cow': cowJob((t, c) => ({ dir: 1, rope: -1, head: t > .8 && t < 4.0 ? .9 : 0, moo: mooU(t, 5.6, .6), front: MOO(t, 5.6, 380, -60, .6) })),

  // 5. Yap: "On the island of Yap, money was giant stone wheels. Some weighed more than a car." .95-5.34. Hank tries to push one
  '5:r05_hank': (t, c) => { const { ch } = c, ph = .5 + .5 * sin(t * 7);
    return { P: stand(ch, 'back', -1, { feet: [{ x: -70 }, { x: 60 }], hands: [{ lx: -150, ly: 300 + 20 * ph, bow: .3 }, { lx: 150, ly: 300 + 20 * ph, bow: .3 }], rot: 4 * ph, face: 'strain' }, 6 * ph),
      front: FX.sweat(-90, 120, t) + FX.sweat(80, 140, t + .5) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, pt_ = t > 1.2 && t < 3.6, car = t > 3.8;
    return { P: stand(ch, '34', -1, { hands: [pt_ ? point(-1, 160) : car ? up2(160)[0] : REST, car ? up2(160)[1] : REST], face: car ? 'jawdrop' : pt_ ? 'delight' : 'k:open', head: car ? -10 : 0, blink: car ? null : blink(t, 1.8) }, breathe(t, 3)),
      front: LABEL(t, .8, 'YAP ISLAND', -100, -720, '#7ad84a', 3.0) + (car ? `<g opacity="${clamp(appear(t, 3.8, .3))}">${FX7.car(-80, -420, ease.back(clamp(appear(t, 3.8, .3))))}${txt(-80, -560, 'STONE > CAR', 84, '#ffd23a')}</g>` : '') }; },
  '5:r05_cow': cowJob((t, c) => ({ dir: -1, head: t > 2.0 && t < 4.0 ? .8 : 0 })),

  // 6. "One fell into the sea. It still counted." .3-2.62: Hank proudly points at his drowned stone; Earl baffled
  '6:r06_hank': (t, c) => { const { ch } = c, S = pt(c, 'sunk'), d = S[0] > 0 ? 1 : -1, still = t > 1.5;
    return { P: stand(ch, '34', d, { hands: [REST, still ? thumb : point(1, -60)], face: still ? 'proud' : 'k:smirk', blink: blink(t, 2) }, breathe(t, 3)),
      front: FX4.think(0, -160, 'STILL|MINE!', still ? appear(t, 1.5, .5) : 0, { side: 1, size: 80, t }) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, sh = t > 1.6;
    return { P: stand(ch, '34', 1, { hands: sh ? shrug(1) : [REST, REST], face: sh ? 'confused' : 'k:open', head: sh ? 12 : 0, blink: blink(t, 1.6) }, breathe(t, 3)) }; },
  '6:r06_cow': cowJob((t, c) => ({ dir: 1, head: .9 })),

  // 7. Lydia, 600 BC: Hank bites a coin, shows the lion coin; "Earl offered the cow. Change, please." 5.04-6.77
  '7:r07_hank': (t, c) => { const { ch } = c, bite = t > 1.3 && t < 2.5, show = t >= 2.5 && t < 5.0, no = t > 5.4, fp = t > 6.3;
    return { P: stand(ch, 'front', -1, { hands: [fp ? facepalm : REST, bite ? toMouth(-1) : show ? { lx: 160, ly: 190, over: true, bow: .3 } : REST], held: bite || show ? [{ hand: 1, over: true, svg: MP.coin(show ? 1.6 : .8, show) }] : [],
      face: fp ? 'awkward' : no ? 'disgust' : bite ? 'strain' : show ? 'proud' : 'k:standard', blink: blink(t, 2.1) }, breathe(t, 3)),
      front: LABEL(t, .9, '600 BC', -360, -760) + LABEL(t, .9, 'LYDIA', -360, -610, '#7ad84a') + (show ? FX.shine(170, 160, t) : '') }; },
  '7:r07_earl': (t, c) => { const { ch } = c, offer = t > 5.0 && t < 5.9, ask = t >= 5.9;
    return { P: stand(ch, '34', 1, { hands: [ROPE_HAND(-1), offer ? palm(1, 360) : ask ? { lx: 200, ly: 460, over: true, bow: .2 } : REST], face: ask ? 'k:happy' : offer ? 'proud' : t > 2.6 ? 'starstruck' : 'k:open', blink: blink(t, 1.7), viseme: ask && t < 6.7 ? talk(t) : null }, breathe(t, 3)) }; },
  '7:r07_cow': cowJob((t, c) => ({ dir: 1, rope: -1, moo: mooU(t, 5.3, .6), front: MOO(t, 5.3, 380, -60, .6) })),

  // 8. China ~1000 AD: Hank stamps a carved block on paper, lifts the first paper note
  '8:r08_hank': (t, c) => { const { ch } = c, T_ = pt(c, 'table'), st = t > .6 && t < 2.3, up = t >= 2.3, s = st ? abs(sin((t - .6) * PI * 1.8)) : 0;
    return { P: stand(ch, 'front', 1, { hands: [st ? at(T_, -60, -40 - 160 * s, { over: true }) : REST, up ? { lx: 120, ly: 160, over: true, bow: .3 } : st ? at(T_, 60, -40 - 160 * s, { over: true }) : REST],
      held: st ? [{ hand: 0, over: true, svg: MP.block(1) }] : up ? [{ hand: 1, over: true, svg: MP.note(1.1, -6) }] : [], face: up ? 'proud' : 'strain', blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .3, '1000 AD', -340, -760) + LABEL(t, .3, 'CHINA', -340, -610, '#ff7a5a') + (st && s < .15 ? FX6.word(T_[0], T_[1] - 120, 'THUNK', 1, 70, '#ffffff', 0) : '') + (up ? FX.shine(130, 100, t) : '') }; },
  '8:r08_earl': (t, c) => { const { ch } = c, wow = t > 2.4;
    return { P: stand(ch, '34', 1, { hands: [ROPE_HAND(1), wow ? { lx: 60, ly: 300, over: true, bow: .5 } : REST], face: wow ? 'starstruck' : 'k:open', head: wow ? -6 : 0, blink: wow ? null : blink(t, 1.7) }, breathe(t, 3)) }; },
  '8:r08_cow': cowJob((t, c) => ({ dir: -1, rope: 1, head: t > 1.0 ? .35 + .1 * sin(t * 5) : 0 })),

  // 9. "Paper only works because everybody agrees it's worth something." .3-3.46 / "The cow did not agree. The cow ate it." 3.76-5.71
  '9:r09_hank': (t, c) => { const { ch } = c, eaten = t > 4.85;
    return { P: stand(ch, 'front', 1, { hands: [REST, eaten ? { lx: 220, ly: 430, over: true, bow: .2 } : { lx: 230, ly: 400, over: true, bow: .2 }], held: eaten ? [] : [{ hand: 1, over: true, svg: MP.note(1.0, 8) }],
      face: eaten ? 'jawdrop' : t > 1.4 && t < 3.4 ? 'k:happy' : 'k:standard', head: t > 1.4 && t < 3.4 ? 8 * sin(t * 8) : 0, blink: eaten ? null : blink(t, 2) }, breathe(t, 3)) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, nod = t > 1.4 && t < 3.4, lol = t > 5.1;
    return { P: stand(ch, '34', 1, { hands: lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : [ROPE_HAND(1), nod ? thumb : REST], face: lol ? 'hysterical' : nod ? 'k:happy' : 'k:open', head: nod ? 10 * sin(t * 8) : lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 1.7) }, lol ? 6 * abs(sin(t * 18)) : 0) }; },
  '9:r09_cow': cowJob((t, c) => { const no = t > 3.8 && t < 4.5, reach = tk([[4.5, 0], [4.85, 1, 'out'], [5.3, 0, 'io']], t), ate = t > 4.85, k = clamp(1 - (t - 4.85) / 1.4);
    return { dir: -1, rope: t < 4.4 ? 1 : 0, x: -330 * reach, head: no ? .15 * sin(t * 14) : -.25 * reach, chew: ate,
      munch: ate && k > 0 ? `<g transform="translate(610,-500) rotate(70) scale(${.6 * k})">${MP.note(1)(0, 0)}</g>` : '', front: ate && t < 6.2 ? FX6.word(-300, -120, 'CHOMP', appear(t, 4.9, .2), 90, '#ffd23a', 6) : '' }; }),

  // 10. modern cafe: "most money is just numbers in a computer" .8-3.25 / "Earl paid with his card. The cow is finally free." 4.15-6.68
  '10:r10_hank': (t, c) => { const { ch } = c, Tm = pt(c, 'terminal'), show = t > .8 && t < 3.4, ok = t > 4.7;
    return { P: stand(ch, '34', -1, { hands: [show ? at(Tm, 40, -30, { over: true }) : REST, ok ? thumb : REST], face: ok ? 'k:happy' : show ? 'k:smirk' : 'k:standard', blink: blink(t, 2.1) }, breathe(t, 3)),
      front: show || (t > 4.3 && t < 5.4) ? FX7.nums(Tm[0], Tm[1] - 120, t) : '' }; },
  '10:r10_earl': (t, c) => { const { ch } = c, card = t > 3.6 && t < 5.2, tap = t > 4.2 && t < 4.9, bye = t > 5.6;
    const hankT = c.pts['terminal'] || [300, 500];
    return { P: stand(ch, '34', bye ? -1 : 1, { hands: [t < 4.0 ? ROPE_HAND(-1) : REST, bye ? { lx: 120, ly: 120 + 40 * sin(t * 12), over: true, bow: .2 } : tap ? at(hankT, -30, -40, { over: true }) : card ? { lx: 150, ly: 300, over: true, bow: .3 } : REST],
      held: card ? [{ hand: 1, over: true, svg: MP.card(.9, -10) }] : [], face: bye ? 'delight' : card ? 'proud' : t < 3.3 ? 'confused' : 'k:happy', blink: blink(t, 1.8) }, breathe(t, 3)),
      front: FX7.beep(hankT[0] + 40, hankT[1] - 180, appear(t, 4.5, .1)) }; },
  '10:r10_cow': cowJob((t, c) => { const go = t > 5.4, x = go ? -380 * (t - 5.4) : 0;
    return { dir: go ? -1 : 1, rope: t < 4.0 ? -1 : 0, walk: go ? 1 : 0, x, eyes: go ? 'happy' : 'open', chew: !go, moo: mooU(t, 5.0, .5), front: (go ? FX7.hearts(x, GR - 820, t) : '') + MOO(t, 5.0, 380, -60, .5) }; }),
};
export { ACT };
