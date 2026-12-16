// ---------------------------------------------------------------- NO OCEANS: per-second acting (timed to timeline.json; t = scene-local)
const HT = 10;
const appear = (t, t0, T = .45) => (t - t0) / T;
const wave = t => ({ lx: 190, ly: 120 + 30 * sin(t * 14), over: true, bow: .3 });
const thumb = { lx: 150, ly: 360, over: true, bow: .4 };
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const YET = (t, t0, o = {}) => FX4.think(0, HT, 'ARE WE|THERE YET?', appear(t, t0), { side: 1, size: 88, t, col: '#fff6c8', ...o });
const kneesH = [{ lx: -90, ly: 640, over: true, bow: .8 }, { lx: 90, ly: 640, over: true, bow: .8 }];

const ACT = {
  // 1. "What if Earth had no oceans?" Hank in beach gear presents the sea that isn't there; Earl bounces with the ring
  '1:r01_hank': (t, c) => { const { ch } = c, pres = tk([[.3, 0], [.7, 1, 'out'], [2.2, 1], [2.6, .4]], t);
    return { P: stand(ch, '34', -1, { hands: [pres > .2 ? { lx: -330, ly: 300 - 60 * pres, over: true, bow: .2 } : REST, pres > .2 ? { lx: 300, ly: 330, over: true, bow: .2 } : REST], face: t < 2.2 ? 'k:happy' : 'confused', head: t > 2.2 ? 8 * sin(t * 5) : -4, blink: blink(t, 1.9), viseme: t < 2 ? talk(t) : null }, breathe(t, 3)) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, b = abs(sin(t * PI * 2.2));
    return { P: stand(ch, '34', 1, { hands: [{ lx: -60, ly: 470, over: true, bow: .5 }, { lx: 70, ly: 470, over: true, bow: .5 }], held: [{ hand: 1, over: true, svg: FX5.ring(1, 0) }], face: t < 2.4 ? 'delight' : 'confused', head: 5 * sin(t * 7), blink: blink(t, 1.6, .5) }, -18 * b) }; },

  // 2. drove to the beach; the sign: 8000 km. Hank reads, jaw drops. Earl: ARE WE THERE YET?
  '2:r02_hank': (t, c) => { const { ch } = c, S = pt(c, 'sign'), read = t > 1.9;
    return { P: stand(ch, read ? '34' : 'front', 1, { hands: read ? [REST, at(S, -40, 330, { over: true })] : [{ lx: -150, ly: 560, bow: .9 }, { lx: 150, ly: 560, bow: .9 }], face: t < 1.9 ? 'k:smirk' : t < 3.1 ? 'sus' : 'jawdrop', head: read ? -10 : 0, blink: t > 3.1 ? null : blink(t, 2) }, breathe(t, 3)),
      front: t > 3.1 ? FX.sparkle(0, -60, .3, t * 100) : '' }; },
  '2:r02_earl': (t, c) => { const { ch } = c, H = theirs(c, 'hank', 0, 300), poke = tk([[3.6, 0], [3.9, 1, 'out'], [4.6, 1], [4.9, 0]], t);
    return { P: stand(ch, '34', 1, { hands: [REST, poke > .1 ? { lx: 120 + 140 * poke, ly: 360, over: true, bow: .3 } : { lx: 80, ly: 470, bow: .7 }], held: [{ hand: 0, svg: FX5.ring(.7, 10) }], face: 'k:happy', head: 4 * sin(t * 3), blink: blink(t, 1.7), viseme: t > 2.9 && t < 3.8 ? talk(t) : null }, breathe(t, 3, 2.2) + 6 * abs(sin(t * 9)) * (t > 2.9)),
      front: YET(t, 2.9) }; },

  // 3. no rain: Hank looks up, a tiny cloud squeezes out ONE drop; Earl catches it in his mouth
  '3:r03_hank': (t, c) => { const { ch } = c, up = tk([[.6, 0], [1.0, 1, 'out']], t), E = theirs(c, 'earl', 30, 260);
    const cl = FX5.rainCloud(-300, -330, appear(t, 1.1, .5), t, t > 2.0 ? (t - 2.0) / .9 : -1, E[1]);
    return { P: stand(ch, '34', -1, { hands: t > 1.4 && t < 3.0 ? [{ lx: -260, ly: 120, over: true, bow: .2 }, REST] : [REST, REST], face: t < 3.0 ? 'k:open' : 'bruh', head: -18 * up * (t < 3.0) + 6 * (t > 3.0), blink: blink(t, 2.1) }, breathe(t, 3)), front: cl }; },
  '3:r03_earl': (t, c) => { const { ch } = c, open = t > 2.1 && t < 2.95, got = t > 2.95, jig = got ? abs(sin(t * PI * 2.4)) : 0;
    return { P: stand(ch, '34', 1, { hands: got ? [{ lx: -160, ly: 120, over: true, bow: .2 }, { lx: 160, ly: 120, over: true, bow: .2 }] : [REST, REST], face: open ? 'scream' : got ? 'delight' : 'k:standard', head: open ? -14 : 0, blink: open ? null : blink(t, 1.6) }, breathe(t, 3) - 26 * jig),
      front: got && t < 3.8 ? FX5.word(320, -20, 'GULP!', (t - 2.95) / .3, 96) : '' }; },

  // 4. giant desert, 60 degrees: Hank fries an egg on the car hood; Earl is cooking too (red, sweating, fanning)
  '4:r04_hank': (t, c) => { const { ch } = c, Hd = pt(c, 'hood'), crack = t > 1.0, egg = appear(t, 1.3, .4);
    return { P: stand(ch, '34', -1, { hands: [t < 2.4 ? at(Hd, 60, -60, { over: true }) : thumb, REST], held: t < 1.3 ? [{ hand: 0, svg: (x, y) => `<ellipse cx="${x}" cy="${y - 10}" rx="34" ry="44" fill="#fff8ea" stroke="${INK}" stroke-width="6"/>` }] : [], face: t < 2.4 ? 'k:smirk' : 'proud', head: -8, blink: blink(t, 2) }, breathe(t, 3)),
      front: FX5.egg(Hd[0] + 10, Hd[1] - 6, egg, t) + (t > 2.9 ? FX5.word(Hd[0] - 120, -330, '60°C', (t - 2.9) / .3, 120, '#ff7a3a') : '') }; },
  '4:r04_earl': (t, c) => { const { ch } = c, f = sin(t * 18), red = clamp(t / 2.5);
    return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 130, ly: 260 + 40 * f, over: true, bow: .3 }], face: 'strain', head: 3 * f, blink: blink(t, 1.2) }, breathe(t, 5, 1.2)),
      front: FX5.burn(10, 250, red) + FX.sweat(-90, 160, t) + FX.sweat(95, 200, t + .5) + FX5.heat(0, 0, t, 420) }; },

  // 5. night: freezing; both wrapped in towels, shaking. Earl: ARE WE THERE YET? (running gag #2)
  '5:r05_hank': (t, c) => { const { ch } = c, j = 7 * sin(t * 55);
    return { P: stand(ch, 'front', 1, { x: j, hands: CROSS, face: 'terrified', head: j * .4, blink: blink(t, 1.4) }, 0), front: FX5.towelWrap(j, 430, '#3aa0e8', '#ffffff', t) + FX5.shiver(0, 250, t) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, j = 7 * sin(t * 50 + 1);
    return { P: stand(ch, 'front', 1, { x: j, hands: CROSS, face: 'tired', head: j * .4, blink: blink(t, 1.3), viseme: t > .8 && t < 1.7 ? talk(t) : null }, 0), front: FX5.towelWrap(j, 430, '#ff8a3a', '#ffe2a0', t) + YET(t, .8, { size: 80, s: .9 }) }; },

  // 6. half our oxygen: Hank pants hands-on-knees; Earl (prepared) wears a snorkel, takes a smug breath
  '6:r06_hank': (t, c) => { const { ch } = c, pant = abs(sin(t * 9)), bent = tk([[.3, 0], [.9, 1, 'out']], t);
    return { P: stand(ch, '34', 1, { rot: 16 * bent, hands: bent > .5 ? kneesH : [REST, REST], face: t < 4.0 ? 'strain' : 'deadInside', head: 10 * bent, blink: blink(t, 1.5), viseme: pant > .5 ? 'O' : 'E' }, 12 * bent + 6 * pant), front: FX.sweat(-80, 170 + 40 * bent, t) + FX.sweat(90, 180, t + .4) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, inh = tk([[4.0, 0], [4.5, 1, 'out'], [5.2, 1], [5.5, 0]], t);
    return { P: stand(ch, '34', -1, { hands: [t > 1.2 && t < 3.6 ? thumb : REST, { lx: -40, ly: 300, over: true, bow: .5 }], face: inh > .5 ? 'proud' : 'k:smirk', head: -8 * inh, blink: inh > .5 ? 'closed' : blink(t, 1.8) }, breathe(t, 3) - 14 * inh),
      front: FX5.snorkel(-40, 300, -1) + (inh > .3 ? FX5.word(-250, 0, 'AAAH', inh, 80, '#ffffff', 8) : '') }; },

  // 7. no fish, no sushi: Hank mourns the crossed-out SUSHI; Earl points at TITANIC (train) and crunches a sand sandwich
  '7:r07_hank': (t, c) => { const { ch } = c, S = pt(c, 'sushi'), sob = t > 1.0 ? abs(sin(t * 7)) : 0;
    return { P: stand(ch, '34', -1, { hands: t < 1.0 ? [{ lx: -320, ly: 120, over: true, bow: .1 }, REST] : [facepalm, REST], face: t < 1.0 ? 'k:open' : 'wail', head: t < 1.0 ? -14 : 8 * sob, blink: t > 1 ? null : blink(t, 2) }, 5 * sob),
      front: t > 1.0 ? [0, 1].map(i => FX.sweat(-60 + 120 * i, 250, t * 1.6 + i * .5)).join('') : '' }; },
  '7:r07_earl': (t, c) => { const { ch } = c, Pp = pt(c, 'poster'), eat = t > 2.4, bite = eat ? tk([[2.6, 0], [2.9, 1], [3.3, 0], [3.6, 1], [4.0, 0]], t) : 0;
    return { P: stand(ch, '34', eat ? -1 : 1, { hands: eat ? [{ lx: -60, ly: 330 - 40 * bite, over: true, bow: .6 }, REST] : [REST, at(Pp, -60, 120, { over: true })], held: eat ? [{ hand: 0, over: true, svg: FX5.sandwich(t > 2.9 ? 50 : 0) }] : [], face: eat ? (bite > .5 ? 'strain' : 'k:happy') : 'k:happy', head: eat ? 4 * bite : 6, blink: blink(t, 1.7), viseme: eat ? (bite > .5 ? 'MBP' : 'O') : (t > 1.3 && t < 2.3 ? talk(t) : null) }, breathe(t, 3)),
      front: eat && t > 2.9 ? FX.grains(-70, 330, t) + FX5.word(-260, 120, 'CRUNCH', (t - 2.9) / .25, 80, '#e8c26a', -10) : '' }; },

  // 8. walk Moscow -> New York with backpacks; "bad news: it's all sand". ARE WE THERE YET? (gag #3)
  '8:r08_hank': (t, c) => { const { ch } = c, o = { T: .3, S: 18, dir: -1, x0: 60 }, x = walkX(t, o), sad = t > 3.4;
    return { P: walk(ch, t, { ...o, face: sad ? 'deadInside' : 'k:happy', hands: t > 0.6 && t < 2.6 ? [{ lx: -150, ly: 360, over: true, bow: .4 }, REST] : undefined }), back: FX5.pack(x + 30, 300), backOrder: 'under' }; },
  '8:r08_earl': (t, c) => { const { ch } = c, o = { T: .3, S: 18, dir: -1, x0: 60 }, x = walkX(t, o), tired = t > 1.5;
    return { P: walk(ch, t, { ...o, face: tired ? 'strain' : 'k:happy', lean: tired ? 6 : 0 }), back: FX5.pack(x + 30, 300, '#3a9a5a'), backOrder: 'under', front: `<g transform="translate(${x},0)">${YET(t, 3.6, { size: 84, side: -1 })}</g>` }; },

  // 9. Hank finds the last puddle on Earth: freezes, points, kneels in joy; Earl turns
  '9:r09_hank': (t, c) => { const { ch } = c, Pd = pt(c, 'puddle'), see = t > .9, kneel = tk([[1.8, 0], [2.3, 1, 'out']], t);
    return { P: stand(ch, '34', -1, { rot: -12 * kneel, hands: see ? (kneel > .5 ? [{ lx: -160, ly: 120, over: true, bow: .2 }, { lx: 160, ly: 120, over: true, bow: .2 }] : [point(-1, -250), REST]) : [REST, REST], face: see ? (kneel > .5 ? 'starstruck' : 'jawdrop') : 'tired', head: see ? 10 : -4, blink: see ? null : blink(t, 1.4) }, 60 * kneel),
      front: see ? FX.shine(Pd[0], Pd[1] - 200, t) : '' }; },
  '9:r09_earl': (t, c) => { const { ch } = c, turn = t > 1.4;
    return { P: stand(ch, '34', 1, { hands: [REST, REST], face: turn ? 'k:open' : 'k:standard', head: turn ? 8 : -6, blink: blink(t, 1.5) }, breathe(t, 3)) }; },

  // 10. Earl drinks it (through a long straw, SLURRRP, puddle dries to cracked mud); Hank facepalms, then offers YOU water
  '10:r10_earl': (t, c) => { const { ch } = c, Pd = pt(c, 'puddle'), sip = t > .2 && t < 1.9, done = t > 1.9;
    const m = [34, 290];
    return { P: stand(ch, '34', 1, { rot: sip ? 6 : 0, hands: [REST, sip ? { lx: 80, ly: 300, over: true, bow: .5 } : (done ? { lx: 60, ly: 290, over: true, bow: .6 } : REST)], face: sip ? 'k:smirk' : done ? 'proud' : 'k:happy', head: sip ? 6 : 0, blink: sip ? 'closed' : blink(t, 1.6), viseme: sip ? 'U' : null }, breathe(t, 3)),
      front: FX5.dried(Pd[0] - 15, Pd[1] + 68, appear(t, 1.4, .5), 430) + (sip ? FX5.straw(m[0] + 30, m[1] + 10, Pd[0], Pd[1] - 10) + FX5.word(Pd[0] + 80, Pd[1] - 360, 'SLURRRP', (t - .3) / .3, 96) : '') + (done && t < 3.2 ? FX5.word(160, 40, '*burp*', (t - 2.1) / .25, 70, '#ffffff', 6) : '') }; },
  '10:r10_hank': (t, c) => { const { ch } = c, cam = t > 2.5;
    if (!cam) return { P: stand(ch, '34', -1, { hands: t > .9 ? [facepalm, REST] : [{ lx: -260, ly: 300, over: true, bow: .2 }, REST], face: t > .9 ? 'deadInside' : 'scream', head: 4, blink: t > .9 ? 'closed' : null }, breathe(t, 3)) };
    const off = tk([[2.5, 0], [3.0, 1, 'out']], t);
    return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 40 + 120 * off, ly: 420 - 80 * off, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: FX5.bottle(1.1 + .2 * off, -8) }], face: t > 4.4 ? 'sus' : 'k:smirk', head: 0, blink: blink(t, 2.2), viseme: t > 2.6 && t < 4.4 ? talk(t) : null }, breathe(t, 3)) }; },
};
export { ACT };
