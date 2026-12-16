// ---------------------------------------------------------------- WHY DO CATS HAVE WHISKERS: per-second acting (timed to timeline.json; t = scene-local)
// running gag: the cat ignores Earl in every era (and adores Hank). Scene 10: Earl buys a box, the cat loves the box, not Earl.
const appear = (t, t0, T = .45) => (t - t0) / T;
const thumb = { lx: 150, ly: 360, over: true, bow: .4 };
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const palm = (dir = 1, y = 420) => ({ lx: dir * 250, ly: y, over: true, bow: .2 });
const GR = G;
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a', T = 2.6) => t > t0 && t < t0 + T ? FX2.label(x, y, s, 110, (t - t0) / .3, col) : '';
const shake = (t, t0, t1, a = 10) => t > t0 && t < t1 ? a * sin((t - t0) * 16) : 0;
const W_ = (t, t0, s, x, y, col = '#ffffff', a = -6, T = 1.0, sz = 90) => t > t0 && t < t0 + T ? FX6.word(x, y, s, appear(t, t0, .2), sz, col, a) : '';
const CATH = (dx = 30, dy = 190) => [dx, GR - dy];                                     // the cat's head in its own rig coords
// cat puppet: draws only the cat (+ its own back/front layers)
const catJob = fn => (t, c) => { const o = fn(t, c); const P = stand(c.ch, '34', 1, {});
  return { P, only: (o.back || '') + (o.hideCat ? '' : CAT(o.x || 0, GR + (o.y || 0), o.dir || 1, { t, ...o })) + (o.front || '') }; };

const ACT = {
  // 1. living room. "Why do cats have whiskers? Earl wants to know. His cat has never once looked at him." .12-3.99
  '1:r01_hank': (t, c) => { const { ch } = c, luv = t > 2.9;
    return { P: stand(ch, '34', -1, { hands: [luv ? palm(-1, 470) : REST, { lx: 120, ly: 420, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: MP.cup(.9, t) }], face: luv ? 'k:smirk' : 'k:standard', head: luv ? -6 : 0, blink: blink(t, 2.2) }, breathe(t, 3)) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, C_ = theirs(c, 'cat', 40, GR - 260), wave = t > .2 && t < 3.0, sad = t > 3.0;
    return { P: stand(ch, '34', 1, { hands: [REST, wave ? at(C_, -150, -120 + 30 * sin(t * 9), { over: true }) : sad ? { lx: 40, ly: 220, over: true, bow: .5 } : REST], held: wave ? [{ hand: 1, over: true, svg: CP.wand(t, 40) }] : [],
      face: sad ? 'awkward' : t > 2.3 ? 'k:open' : 'k:happy', head: sad ? 10 : 4 * sin(t * 4), blink: blink(t, 1.8) }, breathe(t, 3)),
      front: W_(t, 3.15, 'IGNORED', 170, -60, '#c8c8d0', -6, 1.2, 84) }; },
  '1:r01_cat': catJob((t, c) => { const luv = t > 2.9;
    return { dir: 1, eyes: luv ? 'heart' : t > 1.2 ? 'closed' : 'half', snub: luv ? 0 : clamp(appear(t, 1.2, .4)), head: luv ? 8 : 0, front: luv ? FX7.hearts(60, GR - 360, t) : '' }; }),

  // 2. "Whiskers are about as wide as the cat's body." .3-2.36 / "So the cat knows if it fits through a gap." 2.66-4.71
  '2:r02_hank': (t, c) => { const { ch } = c, rul = t > .3 && t < 2.5, lol = t > 4.4;
    return { P: stand(ch, '34', -1, { hands: rul ? [{ lx: -230, ly: 560, over: true, bow: .3 }, REST] : lol ? [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }] : t > 2.6 ? [point(-1, -120), REST] : [REST, REST],
      held: rul ? [{ hand: 0, over: true, svg: CP.ruler(.7) }] : [], face: lol ? 'hysterical' : rul ? 'k:smirk' : 'k:open', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 2) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, wait = t > 2.7 && t < 4.3, huh = t >= 4.3;
    return { P: stand(ch, huh ? '34' : 'front', huh ? -1 : 1, { feet: wait ? [{ x: -95 }, { x: 95 }] : undefined, hands: wait ? up2(380) : huh ? shrug(1) : [REST, REST],
      face: huh ? 'confused' : wait ? 'delight' : 'k:open', head: huh ? 12 : 0, blink: blink(t, 1.7) }, breathe(t, 3)) }; },
  '2:r02_cat': catJob((t, c) => { const E = pt(c, '@earl'), go = t > 2.7, x = tk([[2.7, 0], [5.2, E[0] - 900]], t), near = abs(x - E[0]) < 260;
    return { dir: go ? -1 : 1, pose: go ? 'walk' : 'sit', x, eyes: go ? 'open' : 'half', whisk: go && near ? 1 : 0,
      front: FX8.width(0, -70, t > .4 && t < 2.55 ? appear(t, .4, .4) : 0) + (go && near ? FX6.word(x, GR - 470, 'FITS!', 1, 84, '#7ad84a', -6) : '') }; }),

  // 3. night. "They even feel the air move. Cats can hunt in the dark." .9-3.48
  '3:r03_hank': (t, c) => { const { ch } = c, C_ = theirs(c, 'cat', 60, GR - 200), wow = t > 2.5;
    return { P: stand(ch, '34', -1, { hands: [{ lx: -170, ly: 430, over: true, bow: .3 }, wow ? { lx: 40, ly: 220, over: true, bow: .5 } : REST],
      held: [{ hand: 0, over: true, svg: (x, y) => FX8.beam(x - 10, y - 90, C_[0], C_[1], 150) + CP.torch(-70)(x, y) }], face: wow ? 'jawdrop' : 'k:smirk', blink: wow ? null : blink(t, 2) }, breathe(t, 3)) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, boo = t > 2.5;
    return { P: stand(ch, '34', 1, { hands: boo ? up2(100) : [{ lx: -120, ly: 440, over: true, bow: .4 }, { lx: 120, ly: 440, over: true, bow: .4 }], face: boo ? 'wail' : 'k:open', head: boo ? 0 : -4 * sin(t * 6), blink: boo ? null : blink(t, 1.6) }, breathe(t, 3)),
      shift: [0, jump(t, 2.55, .45, 140)], front: boo ? '' : FX.sweat(-90, 120, t) }; },
  '3:r03_cat': catJob((t, c) => { const pz = tk([[2.35, 0], [2.75, 1, 'out'], [3.1, 0, 'io']], t), got = t > 2.75, mx = 300 + 70 * sin(t * 2.2), my = GR - 430 + 50 * sin(t * 3.1);
    const moth = got ? '' : FX8.moth(mx, my, t, .9);
    return { dir: 1, pose: t > 2.3 && t < 3.0 ? 'pounce' : t < 2.3 ? 'crouch' : 'sit', x: 160 * clamp(appear(t, 2.35, .4)), y: -220 * pz, eyes: got ? 'happy' : 'glow', whisk: t > .9 && t < 2.4 ? 1 : 0,
      munch: got ? `<g transform="translate(70,60) scale(.55)">${FX8.moth(0, 0, 0)}</g>` : '',
      front: moth + (t > .9 && t < 2.4 ? FX8.air(mx - 100, my + 40, t) : '') + W_(t, 2.75, 'SNAP!', 260, GR - 520, '#ffd23a', 6, .9) }; }),

  // 4. stone age, 10,000 BC. "But who tamed the cat? Ten thousand years ago, farmers started storing grain." .3-4.03
  '4:r04_earl': (t, c) => { const { ch } = c, nope = t > 1.2, calm = t > 2.6;
    return { P: stand(ch, '34', -1, { hands: !nope ? [REST, { lx: 200, ly: 460 + 20 * sin(t * 6), over: true, bow: .3 }] : calm ? [REST, REST] : up2(140), held: !nope ? [{ hand: 1, over: true, svg: CP.noose(t) }] : [],
      face: calm ? 'k:open' : nope ? 'wail' : 'k:happy', blink: nope && !calm ? null : blink(t, 1.7) }, breathe(t, 3)), shift: [nope && !calm ? 60 * clamp(appear(t, 1.2, .2)) : 0, jump(t, 1.2, .4, 110)] }; },
  '4:r04_cat': catJob((t, c) => { const hiss = t > 1.2 && t < 2.0;
    return { dir: 1, pal: CATPAL.wild, eyes: hiss ? 'wide' : 'half', arch: hiss ? 1 : 0, meow: hiss ? .9 : 0, snub: t > 2.2 ? .6 : 0, front: W_(t, 1.22, 'NOPE!', 240, GR - 480, '#ff5a3a', 8, .9) }; }),
  '4:r04_hank': (t, c) => { const { ch } = c, lift = t > 1.7 && t < 3.0, done = t >= 3.0;
    return { P: stand(ch, 'front', -1, { hands: lift ? up2(120) : done ? [REST, thumb] : [REST, REST], held: lift ? [{ hand: 0, over: true, svg: MP.sack(1.1) }] : [], face: done ? 'proud' : lift ? 'strain' : 'k:standard', blink: blink(t, 2.1) }, breathe(t, 3)),
      front: LABEL(t, 1.4, '10,000 BC', -450, -720) + W_(t, 3.0, 'GRAIN!', -300, -40, '#ffd23a', -6, 1.2) }; },

  // 5. "Grain brought mice. (.3-1.39) And mice brought wild cats. (1.39-2.95)"
  '5:r05_hank': (t, c) => { const { ch } = c, eek = t > .4 && t < 1.6;
    return { P: stand(ch, '34', -1, { hands: eek ? up2(110) : t > 2.0 ? [point(-1, 60), REST] : [REST, REST], face: eek ? 'wail' : t > 2.0 ? 'k:happy' : 'k:open', blink: eek ? null : blink(t, 2) }, breathe(t, 3)),
      shift: [0, jump(t, .45, .45, 150) + jump(t, .95, .4, 110)] }; },
  '5:r05_earl': (t, c) => { const { ch } = c, eek = t > .85 && t < 1.7, yay = t > 2.1;
    return { P: stand(ch, '34', 1, { hands: eek ? up2(120) : yay ? [REST, point(-1, 60)] : [REST, REST], face: eek ? 'jawdrop' : yay ? 'delight' : 'k:open', blink: eek ? null : blink(t, 1.8) }, breathe(t, 3)), shift: [0, jump(t, .9, .45, 140)] }; },
  '5:r05_cat': catJob((t, c) => { const H = pt(c, '@hank'), run = t > 1.45 && t < 3.0, x = tk([[1.45, H[0] + 700], [3.0, -1200]], t);
    const mice = [0, 1, 2].map(i => { const t0 = .35 + i * .14, mx = tk([[t0, H[0] + 80], [t0 + 1.25, -1100]], t - 0); return t > t0 && t < t0 + 1.3 ? MOUSE(mx, GR - 4 + 10 * i, -1, t, .9) : ''; }).join('');
    return { dir: -1, pose: 'run', x, pal: CATPAL.wild, eyes: 'wide', hideCat: !run, front: mice + W_(t, .4, 'SQUEAK!', H[0] - 200, GR - 420, '#ffffff', -6, .9, 70) }; }),

  // 6. "Nobody tamed the cat. The cat moved in on its own." .95-3.46
  '6:r06_earl': (t, c) => { const { ch } = c, C_ = theirs(c, 'cat', 0, GR - 200), give = t > .3 && t < 2.1, sad = t > 2.1;
    return { P: stand(ch, '34', 1, { hands: [REST, give ? at(C_, -200, 0, { over: true }) : sad ? { lx: 40, ly: 220, over: true, bow: .5 } : REST], held: give ? [{ hand: 1, over: true, svg: CP.fish(.8, -10) }] : [],
      face: sad ? 'awkward' : 'k:happy', head: sad ? 10 : 0, blink: blink(t, 1.8) }, breathe(t, 3)),
      front: t > 2.1 && t < 2.8 ? CP.fish(.8, 80 * (t - 2.1))(C_[0] - 200, C_[1] + 500 * (t - 2.1) ** 2 * 2) : '' }; },
  '6:r06_cat': catJob((t, c) => { const H = pt(c, '@hank'), go = t > 1.9 && t < 2.75, there = t >= 2.75, x = tk([[1.9, 0], [2.75, H[0] - 260]], t);
    return { dir: go || there ? 1 : -1, pose: go ? 'walk' : 'sit', x, pal: CATPAL.wild, eyes: there ? 'heart' : t > 1.1 ? 'closed' : 'half', snub: there || go ? 0 : clamp(appear(t, 1.1, .35)),
      front: there ? FX7.hearts(x + 40, GR - 360, t) + FX4.think(x + 40, GR - 640, 'MY|HOUSE', appear(t, 2.85, .4), { side: 1, size: 70, t }) : '' }; }),
  '6:r06_hank': (t, c) => { const { ch } = c, huh = t > 2.8;
    return { P: stand(ch, '34', -1, { hands: huh ? shrug(-1) : [REST, REST], face: huh ? 'confused' : t > 2.0 ? 'k:open' : 'k:standard', head: huh ? 10 : 0, blink: blink(t, 2) }, breathe(t, 3)) }; },

  // 7. Egypt. "In ancient Egypt, cats were sacred. (.3-1.97) Hurting one could get you killed. (2.03-3.68)"
  '7:r07_hank': (t, c) => { const { ch } = c, bow = t < 2.25, mad = t >= 2.25;
    return { P: stand(ch, '34', 1, { rot: bow ? 10 * clamp(appear(t, .3, .4)) : 0, hands: bow ? [palm(1, 520), { lx: 160, ly: 520, over: true, bow: .2 }] : [REST, point(1, 40)], face: mad ? 'disgust' : 'k:happy', head: mad ? shake(t, 2.3, 3.2, 10) : 8, blink: blink(t, 2.1) }, breathe(t, 3)),
      front: LABEL(t, .35, 'ANCIENT EGYPT', 420, -720, '#ffd23a', 3.4) + W_(t, 2.45, '!!', 120, -120, '#ff5a3a', 0, 1.6, 120) }; },
  '7:r07_cat': catJob((t, c) => { const ow = t > 2.15 && t < 2.9;
    return { dir: -1, pal: CATPAL.mau, collar: '#f2c230', eyes: ow ? 'wide' : 'half', meow: ow ? 1 : 0, arch: ow ? .6 : 0, snub: ow ? 0 : .5, tailLong: 330, front: (t < 2.1 ? FX.shine(-20, GR - 220, t) : '') + W_(t, 2.15, 'MEOW!', -60, GR - 520, '#ffffff', -8, .9) }; }),
  '7:r07_earl': (t, c) => { const { ch } = c, step = t > 1.6 && t < 2.15, oops = t >= 2.15;
    return { P: stand(ch, '34', -1, { hands: oops ? up2(140) : [REST, REST], face: oops ? 'awkward' : 'k:happy', blink: oops ? null : blink(t, 1.7) }, breathe(t, 3)),
      shift: [-70 * clamp(appear(t, 1.6, .5)), step ? -30 * sin(PI * (t - 1.6) / .55) : 0], front: oops ? FX.sweat(-90, 120, t) + FX.sweat(80, 130, t + .4) : '' }; },

  // 8. "When the family cat died, everyone shaved off their eyebrows." .95-4.04 (ghost cat still ignores Earl)
  '8:r08_hank': (t, c) => { const { ch } = c, sh = t > 1.6 && t < 3.9;
    return { P: stand(ch, 'front', 1, { hands: [REST, sh ? { lx: 120, ly: 150 + 25 * sin(t * 14), over: true, bow: .3 } : { lx: 150, ly: 560, over: true, bow: .2 }], held: [{ hand: 1, over: true, svg: CP.razor(sh ? -60 : 0) }], face: sh ? 'strain' : 'wail', blink: sh ? null : blink(t, 2) }, breathe(t, 3)),
      front: (sh ? FX8.hair(40, 150, t, 1.7) : '') + W_(t, 3.1, 'NO BROWS!', 160, -150, '#ffd23a', -6, 1.2, 84) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, snub = t > 2.4;
    return { P: stand(ch, '34', -1, { hands: [REST, snub ? { lx: 40, ly: 220, over: true, bow: .5 } : { lx: 150, ly: 130 + 40 * sin(t * 10), over: true, bow: .2 }], face: snub ? 'awkward' : 'wail', blink: null }, breathe(t, 3)),
      front: snub ? '' : FX.sweat(-60, 170, t) + FX.sweat(60, 170, t + .5) }; },
  '8:r08_cat': catJob((t, c) => { const snub = t > 2.3;
    return { dir: snub ? -1 : 1, y: -120 - 70 * t, pal: CATPAL.mau, collar: '#f2c230', halo: clamp(appear(t, .3, .6)), eyes: snub ? 'closed' : 'happy', snub: snub ? 1 : 0, head: 6 * sin(t * 2) }; }),

  // 9. ship. "Later, cats sailed on ships (.3-1.45) to hunt rats, (1.45-2.5) and spread around the world. (2.51-3.99)"
  '9:r09_cat': catJob((t, c) => { const run = t > 1.0 && t < 2.2, x = tk([[1.0, -1400], [2.05, 260, 'out']], t), got = t > 2.05;
    const rx = tk([[.6, -1000], [2.0, 330]], t), rat = !got && t > .6 ? MOUSE(rx, GR - 4, 1, t, 1, '#8a6a58', 1) : '';
    return { dir: 1, pose: run ? (t > 1.8 ? 'pounce' : 'run') : 'sit', x: t < 1.0 ? -1400 : x, y: t > 1.8 && t < 2.2 ? -120 * sin(PI * (t - 1.8) / .4) : 0, pal: CATPAL.tux, eyes: got ? 'happy' : 'wide', hideCat: t < 1.0,
      munch: got ? `<g transform="translate(110,70) scale(.45) rotate(70)">${MOUSE(0, 0, 1, 0, 1, '#8a6a58', 1)}</g>` : '',
      front: rat + W_(t, 2.08, 'GOTCHA!', 300, GR - 520, '#ffd23a', 6, 1.0) + FX8.globe(130, -260, t > 2.5 ? appear(t, 2.5, .4) : 0, Math.floor(clamp((t - 2.75) / 1.1) * 7.99)) }; }),
  '9:r09_earl': (t, c) => { const { ch } = c, eek = t > .9 && t < 1.8, wow = t > 2.6;
    return { P: stand(ch, '34', 1, { hands: eek ? up2(120) : wow ? [REST, { lx: 60, ly: 300, over: true, bow: .5 }] : [REST, REST], face: eek ? 'wail' : wow ? 'starstruck' : 'k:open', head: wow ? -10 : 0, blink: eek || wow ? null : blink(t, 1.7) }, breathe(t, 3)),
      shift: [0, jump(t, 1.0, .5, 160)], front: LABEL(t, .3, 'AT SEA', 260, -720, '#9fe0ff', 2.0) }; },
  '9:r09_hank': (t, c) => { const { ch } = c, yay = t > 2.1 && t < 2.6, up = t >= 2.6;
    return { P: stand(ch, '34', -1, { hands: yay ? [REST, thumb] : up ? [point(-1, 320), REST] : [REST, REST], face: yay ? 'k:happy' : up ? 'proud' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)) }; },

  // 10. "Today, Earl finally got his cat's attention. (.3-2.6) He bought an empty box. (2.66-3.8)" / "The cat loves the box. (4.23-5.1) Not Earl. (5.41-5.9)"
  '10:r10_earl': (t, c) => { const { ch } = c, hold = t < 3.0, low = clamp(appear(t, 2.6, .4)), pet = t > 4.95 && t < 5.45, sad = t >= 5.45;
    const hy = 520 + 160 * low;
    return { P: stand(ch, '34', 1, { hands: hold ? [{ lx: -20, ly: hy, over: true, bow: .3 }, { lx: 280, ly: hy, over: true, bow: .3 }] : pet ? [REST, { lx: 330, ly: 640, over: true, bow: .2 }] : sad ? [{ lx: -40, ly: 220, over: true, bow: .5 }, REST] : [REST, REST],
      face: sad ? 'wail' : t > 1.5 ? 'delight' : 'k:happy', head: sad ? 10 : 0, blink: sad || (t > 1.5 && t < 3) ? null : blink(t, 1.8) }, breathe(t, 3)),
      front: (hold ? CP.box(.62)(130, hy + 120) : '') + W_(t, 1.55, '!!', 260, -60, '#ffd23a', 0, 1.0, 110) }; },
  '10:r10_cat': catJob((t, c) => { const E = pt(c, '@earl'), bx = E[0] + 260, inb = t > 4.35, jmp = t > 4.0 && t <= 4.35, sw = t > 5.3 && t < 5.9;
    const x = inb ? bx : jmp ? 260 + (bx - 260) * (t - 4.0) / .35 : 260, y = inb ? 95 : jmp ? -260 * sin(PI * (t - 4.0) / .35) : 0, boxOn = t >= 3.0;
    return { dir: -1, pose: t > 3.2 && t < 4.0 ? 'crouch' : 'sit', x, y, eyes: inb ? (sw ? 'half' : 'happy') : t > 1.2 ? 'wide' : 'half', snub: sw ? 1 : t < 1.2 ? .6 : 0, meow: sw ? .5 : 0,
      back: boxOn ? CP.boxback(.62)(bx, GR) : '', front: (boxOn ? CP.box(.62, inb ? 1 : 0)(bx, GR) : '') + (inb && !sw ? FX7.hearts(bx, GR - 330, t) : '') + W_(t, 5.3, 'HMPH!', bx + 60, GR - 430, '#ffffff', 6, .9, 80) }; }),
  '10:r10_hank': (t, c) => { const { ch } = c, bed = t > 4.2, lol = t > 5.6;
    return { P: stand(ch, '34', -1, { hands: bed ? [{ lx: -200, ly: 520, over: true, bow: .3 }, lol ? { lx: 60, ly: 560, over: true, bow: .6 } : REST] : [REST, REST], held: bed ? [{ hand: 0, over: true, svg: CP.catbed(.8) }] : [],
      face: lol ? 'hysterical' : bed ? 'awkward' : 'k:standard', head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 2) }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)) }; },
};
export { ACT };
