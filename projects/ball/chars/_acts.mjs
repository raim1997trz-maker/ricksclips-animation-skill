// ---------------------------------------------------------------- WHO INVENTED THE BALL: per-second acting (timed to timeline.json; t = scene-local)
// running gag: Hank kicks every ball in history and every one punishes him (straw: dead thud, rubber: face, modern: Earl's head)
const HT = 10;
const appear = (t, t0, T = .45) => (t - t0) / T;
const thumb = { lx: 150, ly: 360, over: true, bow: .4 };
const hold2 = (y = 470, w = 70) => [{ lx: -w, ly: y, over: true, bow: .5 }, { lx: w, ly: y, over: true, bow: .5 }];
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const GR = G;                                                   // ground line in rig coords
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a') => t > t0 && t < t0 + 2.6 ? FX2.label(x, y, s, 110, (t - t0) / .3, col) : '';
// kick pose: k 0..1 = swing of the kicking leg toward dir
function kickP(ch, dir, k, o = {}) {
  const sw = 170 * k, lf = 190 * k * k;
  const feet = dir > 0 ? [{ x: -34 - 20 * k }, { x: 30 + sw, lift: lf }] : [{ x: -30 - sw, lift: lf }, { x: 34 + 20 * k }];
  return stand(ch, '34', dir, { feet, rot: -6 * dir * k, ...o }, 0);
}
const swing = (t, t0) => tk([[t0 - .35, 0], [t0 - .12, -.35, 'io'], [t0, 1, 'out'], [t0 + .35, .6], [t0 + .6, 0, 'io']], t);
// ball flight: from p0 to p1 over T s with an arc of height h
const fly = (t, t0, T, p0, p1, h) => { const u = clamp((t - t0) / T); return [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u - h * 4 * u * (1 - u), u]; };

const ACT = {
  // 1. field today. "Who invented the ball? Nobody. And everybody." Hank juggles; shrug on Nobody; Earl spins pointing everywhere
  '1:r01_hank': (t, c) => { const { ch } = c, jug = t < 1.3, by = jug ? 250 - 260 * abs(sin(t * PI * 1.6)) : 470;
    const P = stand(ch, '34', -1, { hands: jug ? [{ lx: -200, ly: 300 - 60 * abs(sin(t * PI * 1.6)), over: true, bow: .3 }, REST] : (t < 1.9 ? shrug(1) : [REST, { lx: 60, ly: 470, over: true, bow: .5 }]),
      held: !jug ? [{ hand: 1, over: true, svg: FX6.ball('foot', 62) }] : [], face: t < 1.35 ? 'k:smirk' : t < 1.9 ? 'confused' : 'k:happy', head: t > 1.35 && t < 1.9 ? 10 : 0, blink: blink(t, 2) }, breathe(t, 3));
    return { P, front: jug ? BALL('foot', -190, by - 60, 62, t * 400) : '' }; },
  '1:r01_earl': (t, c) => { const { ch } = c, ev = t > 1.8, sp = ev ? (t - 1.8) * 9 : 0;
    return { P: stand(ch, ev ? (Math.floor(sp) % 2 ? '34' : 'front') : '34', ev && Math.floor(sp / 2) % 2 ? -1 : 1, { hands: ev ? [REST, point(Math.floor(sp / 2) % 2 ? -1 : 1, 120)] : [REST, REST], face: ev ? 'delight' : 'k:standard', blink: blink(t, 1.7) }, breathe(t, 3)) }; },

  // 2. Egypt, 2000 BC: Earl shows a straw ball; Hank inspects it, pulls out a straw
  '2:r02_hank': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 60, 400), look = t > 1.6, pull = t > 3.2;
    return { P: stand(ch, '34', -1, { hands: pull ? [{ lx: -150, ly: 300, over: true, bow: .3 }, REST] : look ? [{ lx: -60, ly: 260, over: true, bow: .5 }, REST] : [REST, REST], held: pull ? [{ hand: 0, svg: (x, y) => ln(`M${x - 40},${y - 10} L${x + 30},${y + 20}`, 6, '#dcc07a') }] : [],
      face: pull ? 'disgust' : look ? 'sus' : 'k:standard', head: look ? -8 : 0, blink: blink(t, 2.1) }, breathe(t, 3)),
      front: LABEL(t, .3, '2000 BC', 300, -600) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, show = t > 1.4;
    return { P: stand(ch, '34', 1, { hands: show ? [REST, { lx: 230, ly: 330, over: true, bow: .1 }] : [REST, { lx: 70, ly: 470, over: true, bow: .5 }], held: [{ hand: 1, over: true, svg: FX6.ball('straw', 85) }], face: 'proud', head: 4 * sin(t * 2), blink: blink(t, 1.8) }, breathe(t, 3)) }; },

  // 3. "Hank kicked one. It did not bounce." kick at .9, dead THUD at 1.25, Hank hops holding his foot
  '3:r03_hank': (t, c) => { const { ch } = c, k0 = .9, k = swing(t, k0), hurt = t > 1.3;
    const ball = t < k0 ? [160, GR - 58] : (() => { const f = fly(t, k0, .35, [160, GR - 58], [330, GR - 58], 40); return [f[0], f[1]]; })();
    const hop = hurt ? -60 * abs(sin((t - 1.3) * PI * 2.6)) : 0;
    const P = hurt ? stand(ch, 'front', 1, { feet: [{ x: -36 }, { x: 60, lift: 170 }], hands: [REST, { lx: 70, ly: 760, over: true, bow: .6 }], face: 'wail', blink: null, head: 6 * sin(t * 9) }, hop)
      : kickP(ch, 1, Math.max(0, k), { hands: [{ lx: -160, ly: 470, bow: .7 }, { lx: 170, ly: 470, bow: .7 }], face: t < k0 ? 'k:smirk' : 'strain' });
    return { P, front: FX6.shadow(ball[0], GR - 4, 55) + BALL('straw', ball[0], ball[1], 58, t < k0 ? 0 : 25) + FX6.word(ball[0] + 40, GR - 220, 'THUD.', appear(t, 1.25, .25), 90, '#dcc07a', -6) + (hurt ? FX.sweat(-80, 160, t) : '') }; },
  '3:r03_earl': (t, c) => { const { ch } = c, lol = t > 1.4, sh = lol ? abs(sin(t * 18)) : 0;
    return { P: stand(ch, '34', 1, { hands: lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : [REST, REST], face: lol ? 'hysterical' : 'k:open', head: lol ? 8 * sh : 0, rot: lol ? 6 * sh : 0, blink: lol ? null : blink(t, 1.5) }, 6 * sh) }; },

  // 4. Olmecs, 1600 BC: Earl dribbles a RUBBER ball - it really bounces; on "Rubber!" it shoots up high
  '4:r04_earl': (t, c) => { const { ch } = c, T = .5, hi = t > 3.9, ph = (t % T) / T;
    const by = hi ? GR - 60 - 900 * 4 * clamp((t - 3.9) / .9) * (1 - clamp((t - 3.9) / .9)) : GR - 60 - 380 * 4 * ph * (1 - ph);
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 150, ly: hi ? 200 : 520 + 50 * cos(ph * 2 * PI), over: true, bow: .4 }], face: hi ? 'starstruck' : 'k:happy', head: hi ? -14 : 0, blink: blink(t, 1.6) }, breathe(t, 3)),
      front: FX6.shadow(170, GR - 4, 45) + BALL('rubber', 170, by, 52) + (t > 3.9 && t < 4.6 ? FX6.word(380, -60, 'BOING!', (t - 3.9) / .25, 100, '#ff7a3a') : '') }; },
  '4:r04_hank': (t, c) => { const { ch } = c, hi = t > 3.9;
    return { P: stand(ch, '34', -1, { hands: hi ? up2(160) : [REST, REST], face: hi ? 'jawdrop' : 'sus', head: hi ? -12 : -4, blink: hi ? null : blink(t, 1.9) }, breathe(t, 3)), front: LABEL(t, .9, '1600 BC', -260, -620) + LABEL(t, .9, 'MEXICO', -260, -470, '#7ad84a') }; },

  // 5. Spanish stunned (Earl: IT'S ALIVE!). "Hank kicked one too": kick at 3.9 -> the wall -> straight back into his face
  '5:r05_hank': (t, c) => { const { ch } = c, k0 = 3.9, k = swing(t, k0), W = pt(c, 'wall_r'), face = [20, 250];
    let ball = [180, GR - 52], hit = t > 4.55;
    if (t >= k0 && t < 4.25) { const f = fly(t, k0, .35, [180, GR - 52], [W[0], W[1]], 60); ball = [f[0], f[1]]; }
    else if (t >= 4.25 && t < 4.55) { const f = fly(t, 4.25, .3, [W[0], W[1]], face, -40); ball = [f[0], f[1]]; }
    else if (hit) { const f = fly(t, 4.55, .6, face, [-260, GR - 52], 200); ball = [f[0], f[1]]; }
    const fall = tk([[4.55, 0], [4.9, 1, 'out']], t);
    const P = hit ? stand(ch, 'front', 1, { rot: -16 * fall, hands: [{ lx: -230, ly: 300, over: true, bow: .2 }, { lx: 230, ly: 280, over: true, bow: .2 }], face: 'ko', blink: null, head: -10 }, 0)
      : t > 3.4 ? kickP(ch, 1, Math.max(0, k), { hands: [{ lx: -160, ly: 470, bow: .7 }, { lx: 170, ly: 470, bow: .7 }], face: 'k:smirk' })
      : stand(ch, '34', -1, { hands: [REST, REST], face: t > .3 ? 'jawdrop' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3));
    return { P, front: (t > 3.4 ? FX6.shadow(ball[0], GR - 4, 45) + BALL('rubber', ball[0], ball[1], 52, t * 500) : '') + (hit ? FX6.stars(0, 40, t) + FX6.word(-120, -80, 'BONK!', (t - 4.55) / .2, 110, '#ff7a3a') : '') }; },
  '5:r05_earl': (t, c) => { const { ch } = c, wow = t > 1.0 && t < 3.3, lol = t > 4.6;
    return { P: stand(ch, '34', 1, { hands: wow ? up2(150) : lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, facepalm] : [REST, REST], face: wow ? 'starstruck' : lol ? 'hysterical' : 'k:open', head: wow ? -6 : 0, blink: wow ? null : blink(t, 1.5) }, breathe(t, 3)),
      front: FX4.think(0, HT, "IT'S|ALIVE!", appear(t, 1.2), { side: 1, size: 90, t, col: '#ffe8a0', fade: clamp((t - 3.1) / .3) }) }; },

  // 6. Rome & medieval Europe: Hank holds up a pig bladder (the pig watches); "By mouth." Earl volunteers and blows it up
  '6:r06_hank': (t, c) => { const { ch } = c, show = t > 2.4 && t < 6.0, give = t > 5.6;
    return { P: stand(ch, '34', -1, { hands: show ? [REST, { lx: -230, ly: 300, over: true, bow: .1 }] : [REST, REST], held: show ? [{ hand: 1, over: true, svg: FX6.ball('bladder', 70, 0, { lump: .9, sx: .75, sy: .6 }) }] : [],
      face: t > 4.6 && t < 5.9 ? 'sideeye' : show ? 'disgust' : t > 6.3 ? 'bruh' : 'k:standard', head: t > 4.6 && t < 5.9 ? -8 : 0, blink: blink(t, 2) }, breathe(t, 3)),
      front: LABEL(t, .4, 'ROME + EUROPE', 380, -640, '#ff9ad0') }; },
  '6:r06_earl': (t, c) => { const { ch } = c, vol = t > 5.9 && t < 6.6, blow = t > 6.4, g = clamp((t - 6.5) / 1.4), puff = blow ? .5 + .5 * abs(sin(t * 6)) : 0;
    return { P: stand(ch, '34', 1, { hands: vol ? [REST, { lx: 140, ly: 60, over: true, bow: .2 }] : blow ? [{ lx: 60, ly: 330, over: true, bow: .5 }, { lx: 130, ly: 330, over: true, bow: .5 }] : [REST, REST],
      held: blow ? [{ hand: 1, over: true, svg: FX6.ball('bladder', 40 + 70 * g, -10, { lump: .9 - .5 * g }) }] : [], face: blow ? 'strain' : vol ? 'proud' : 'k:standard', head: blow ? -4 : 0, blink: blink(t, 1.6), viseme: blow ? 'MBP' : null }, breathe(t, 3)),
      front: FX6.cheeks(10, 290, puff) + (vol ? FX6.word(220, -60, 'ME!', (t - 5.9) / .2, 100, '#ffd23a') : '') }; },

  // 7. why round: Earl (dizzy, red) holds the bladder, arrows of air push out evenly, it pops into a perfect sphere on "sphere"
  '7:r07_earl': (t, c) => { const { ch } = c, round = clamp((t - 5.6) / .5), dz = t < 2.0;
    const bx = 300, by = 430, r = 110 + 20 * round;
    return { P: stand(ch, '34', 1, { rot: dz ? 4 * sin(t * 6) : 0, hands: [{ lx: 170, ly: 460, over: true, bow: .4 }, { lx: 330, ly: 330, over: true, bow: .4 }], face: dz ? 'ko' : round > .5 ? 'delight' : 'k:open', blink: dz ? null : blink(t, 1.7) }, breathe(t, 3)),
      front: BALL('bladder', bx, by, r, 0, { lump: .5 * (1 - round) }) + FX6.arrows(bx, by, r, appear(t, 2.0, .5) * (1 - round * .6), t) + (dz ? FX6.stars(0, 30, t, 3) : '') + (t > 5.7 ? FX.shine(bx, by, t) : '') + FX6.cheeks(10, 290, dz ? .8 : .3) }; },
  '7:r07_hank': (t, c) => { const { ch } = c, ex = t > 1.4;
    return { P: stand(ch, '34', -1, { hands: ex ? [{ lx: -260, ly: 230 + 60 * sin(t * 4), over: true, bow: .2 }, REST] : [REST, REST], face: ex ? 'k:smirk' : 'k:standard', head: -6, blink: blink(t, 2.2), viseme: ex && t < 6.5 ? talk(t) : null }, breathe(t, 3)) }; },

  // 8. a sphere rolls the same any way you kick it; rugby ball = egg-shaped pig bladder. Hank taps the ball left/right; Earl holds a rugby ball + egg
  '8:r08_hank': (t, c) => { const { ch } = c, seg_ = Math.floor(t / 1.1) % 2, u = (t % 1.1) / 1.1, early = t < 3.2;
    const bx = early ? (seg_ ? 260 - 260 * ease.io(u) : 260 * ease.io(u)) + 40 : 200;
    return { P: early ? kickP(ch, seg_ ? -1 : 1, u < .2 ? u / .2 * .5 : 0, { hands: [{ lx: -160, ly: 480, bow: .7 }, { lx: 170, ly: 480, bow: .7 }], face: 'k:smirk' }) : stand(ch, '34', -1, { hands: [REST, REST], face: t > 5.6 ? 'confused' : 'sus', head: -6, blink: blink(t, 2) }, breathe(t, 3)),
      front: FX6.shadow(bx, GR - 4, 50) + BALL('foot', bx, GR - 56, 56, bx * 1.2) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, rug = t > 3.3, egg = t > 5.3;
    return { P: stand(ch, 'front', 1, { hands: rug ? [{ lx: -150, ly: 330, over: true, bow: .3 }, egg ? { lx: 150, ly: 330, over: true, bow: .3 } : REST] : [REST, REST],
      held: [...(rug ? [{ hand: 0, over: true, svg: FX6.ball('rugby', 55, -15) }] : []), ...(egg ? [{ hand: 1, over: true, svg: FX6.ball('egg', 46) }] : [])], face: egg ? 'proud' : rug ? 'k:happy' : 'k:standard', blink: blink(t, 1.8) }, breathe(t, 3)),
      front: egg ? FX6.word(0, 60, '=', (t - 5.4) / .2, 120, '#ffffff', 0) : '' }; },

  // 9. 1860s: Hank works Lindon's brass pump (a ball fills up at his feet); Earl, lungs retired, naps blissfully
  '9:r09_hank': (t, c) => { const { ch } = c, Pm = pt(c, 'pump'), pump = t > .9, ph = pump ? .5 - .5 * cos((t - .9) * PI * 2.4) : 0, g = clamp((t - .9) / 3.5);
    return { P: stand(ch, '34', 1, { hands: pump ? [at(Pm, -60, 120 * ph, { over: true }), at(Pm, 60, 120 * ph, { over: true })] : [REST, REST], face: pump ? 'strain' : 'k:standard', blink: blink(t, 2) }, 40 * ph * (pump ? 1 : 0)),
      front: (pump ? FX6.hose(Pm[0] + 40, GR - 30, -90, GR - 40 - 40 * g) : '') + BALL('foot', -170, GR - 30 - 60 * g, 30 + 60 * g, 0, { sx: .9 + .1 * g }) + LABEL(t, .3, '1860s', -300, -700) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, nap = t > 3.9;
    return { P: stand(ch, '34', 1, { rot: nap ? 8 : 0, hands: nap ? [{ lx: 60, ly: 420, over: true, bow: .6 }, { lx: -30, ly: 430, over: true, bow: .6 }] : [REST, REST], face: nap ? 'delight' : 'k:open', blink: nap ? 'closed' : blink(t, 1.6), head: nap ? 10 : 0 }, breathe(t, nap ? 10 : 3, nap ? 3.2 : 2.4)),
      front: nap ? FX6.zzz(90, 60, t) : '' }; },

  // 10. "thank a pig" - Hank lines up, winks; "Hank kicked." 4.2 -> straight into Earl's head; Earl did not thank him
  '10:r10_hank': (t, c) => { const { ch } = c, k0 = 4.2, k = swing(t, k0), E = theirs(c, 'earl', -20, 220), after = t > 4.7;
    let ball = [170, GR - 56];
    if (t >= k0 && t < 4.6) { const f = fly(t, k0, .4, ball, E, 120); ball = [f[0], f[1]]; }
    else if (t >= 4.6) { const f = fly(t, 4.6, .7, E, [E[0] + 500, GR - 56], 350); ball = [f[0], f[1]]; }
    const P = after ? stand(ch, 'front', 1, { hands: t > 5.4 ? [REST, facepalm] : [REST, REST], face: t > 5.4 ? 'awkward' : 'jawdrop', blink: blink(t, 2) }, breathe(t, 3))
      : t > 3.6 ? kickP(ch, 1, Math.max(0, k), { hands: [{ lx: -160, ly: 470, bow: .7 }, { lx: 170, ly: 470, bow: .7 }], face: 'k:smirk' })
      : stand(ch, 'front', 1, { hands: t > 1.4 && t < 3.2 ? [REST, thumb] : [REST, REST], face: t > 1.4 && t < 3.2 ? 'k:smirk' : 'k:happy', blink: t > 2.2 && t < 2.6 ? 'closed' : blink(t, 2), viseme: t > .8 && t < 3.1 ? talk(t) : null }, breathe(t, 3));
    return { P, front: FX6.shadow(ball[0], GR - 4, 50) + BALL('foot', ball[0], ball[1], 56, t * 600) }; },
  '10:r10_earl': (t, c) => { const { ch } = c, hit = t > 4.6, stag = tk([[4.6, 0], [4.8, 1, 'out'], [5.4, 0, 'io']], t);
    return { P: stand(ch, hit ? 'front' : '34', hit ? 1 : -1, { rot: 12 * stag, hands: hit ? (t > 5.0 ? CROSS : [{ lx: -40, ly: 120, over: true, bow: .4 }, REST]) : [REST, REST], face: hit ? (t > 5.0 ? 'rage' : 'ko') : 'k:happy', blink: hit ? null : blink(t, 1.7) }, breathe(t, 3)),
      front: hit ? FX6.bump(-10, 40, (t - 4.6) / .2) + (t < 5.6 ? FX6.stars(0, 60, t, 3) : '') + FX6.word(200, -120, 'BONK!', (t - 4.6) / .2, 110, '#ff7a3a') : '' }; },
};
export { ACT };
