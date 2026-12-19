// MIKE THE HEADLESS CHICKEN (Colorado 1945): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Earl the hungry cook keeps sneaking up on Mike with a soup pot and Mike keeps dodging; at the festival Earl runs the headless-chicken race with the pot on his head.
const appear = (t, t0, T = .45) => (t - t0) / T;
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
let _MID = null;   // screen top-centre in the current figure's rig coords (set per act call)
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a', T = 2.6) => t > t0 && t < t0 + T ? FX2.label(_MID ? _MID[0] : x, _MID ? Math.max(_MID[1], -1350) : y, s, 110, (t - t0) / .3, col) : '';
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


// ---- MIKE helpers
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const PANIC = (t, sp = 15) => MILL(t, sp, 200);
const RUNX = (t, a, b, T) => a + (b - a) * (k => k * k * (3 - 2 * k))(clamp(t / T));
const POTH = (dir = 1) => [{ lx: dir * 60, ly: 420, over: true, bow: .4 }, { lx: dir * 220, ly: 420, over: true, bow: .4 }];   // pot held in front, two hands
const POTUP = (dir = 1) => [{ lx: dir * 60, ly: 60, over: true, bow: .2 }, { lx: dir * 220, ly: 60, over: true, bow: .2 }];    // pot raised to slam
const POTX = (dir = 1, up = false) => [dir * 140, up ? 40 : 400];
const BP = (c, n, def) => pt(c, n, def);
const DINNER = (t, t0, x = 0, y = -330) => W_(t, t0, 'DINNER?', x, y, '#ffffff', 6, .8, 66);

const ACT = {
  // 1. farmyard. "In 1945 (.18), a farmer (1.72) in Colorado (2.22) chopped (2.54) the head (3.26) off (3.46) a chicken (3.84) for dinner (4.30), and the chicken (4.92) just got up (5.44) and walked away (6.04)."
  // the farmer lifts the axe over the chicken on the block -> CHOP, the head pops off (feather puff) -> the body just stands there -> Earl claps with his pot: DINNER! -> the chicken hops down and strolls off past him
  '1:r01_hank': (t, c) => { const { ch } = c, [bx, by] = BP(c, 'block', [480, 560]), lift = 1.9, chop = 2.55, hop = 5.4;
    const raise = t > lift && t < chop, down = t > chop && t < chop + .5;
    const hands = raise ? [{ lx: 140, ly: -40, over: true, bow: .2 }, { lx: 190, ly: -60, over: true, bow: .2 }] : down ? [{ lx: 320, ly: 400, over: true, bow: .2 }, { lx: 370, ly: 380, over: true, bow: .2 }] :
      t > chop + .5 ? (t > 3.6 ? [{ lx: -60, ly: 300, over: true, bow: .5 }, REST] : [{ lx: 300, ly: 470, over: true, bow: .3 }, REST]) : [REST, { lx: 160, ly: 470, over: true, bow: .4 }];
    const axeA = raise ? -70 + 20 * clamp((t - lift) / .5) : down ? 100 : t > chop + .5 && t < 3.6 ? 120 : 20;
    const held = t > 3.6 ? [] : [{ hand: raise || down || t > chop ? 0 : 1, over: true, svg: MK.axe(axeA, .9) }];
    const P = stand(ch, '34', 1, { hands, held, face: raise ? 'strain' : t > 4.9 ? 'jawdrop' : t > 3.6 ? 'confused' : 'k:smirk', blink: blink(t, 2.3), rot: raise ? -6 : down ? 8 : 0 }, breathe(t, 3) + preJump(t, chop) + squash(t, chop + .05));
    const walking = t > hop + .3, mx = walking ? bx + (t - hop - .3) * 380 : bx, mgy = t < hop ? by : t < hop + .3 ? by + (1010 - by) * ease.in(clamp((t - hop) / .3)) - 60 * sin(PI * clamp((t - hop) / .3)) : 1010;
    const mike = CHK(mx, mgy, 1, { head: t < chop + .05, walk: walking ? t * 14 : null, flap: t > hop && t < hop + .4 ? 1 : 0, s: .8, t, peck: t < 1.6 ? .3 * abs(sin(t * 5)) : 0 });
    const head = t > chop && t < chop + 1.4 ? MK.head(bx + 60 + 500 * (t - chop), by - 260 - 900 * (t - chop) + 1200 * (t - chop) ** 2, 720 * (t - chop), .8) : '';
    return { P, front: mike + head + MK.feathers(bx, by - 200, (t - chop) / .8) + W_(t, chop, 'CHOP!', bx - 60, -300, '#ffe24a', -8, .5, 90) + LABEL(t, .15, '1945', 0, -640, '#ffd23a', 1.6) + LABEL(t, 2.1, 'COLORADO', 0, -640, '#ffffff', 1.3) +
      W_(t, 1.0, 'BUK BUK', bx, -160, '#ffffff', 6, .8, 46) + W_(t, 5.0, '...HUH?', -60, -340, '#ffffff', -6, 1.0, 60) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, clap = 4.2, dodge = 5.85;
    const ready = t > 3.9 && t < dodge, slam = t > dodge - .1 && t < dodge + .3, miss = t > dodge + .3;
    const hands = slam ? POTUP(-1).map((h, i) => ({ ...h, ly: 300 })) : ready ? (t < clap + .4 ? [{ lx: -40 + 40 * abs(sin(t * 18)), ly: 300, over: true, bow: .5 }, { lx: 40 - 40 * abs(sin(t * 18)), ly: 300, over: true, bow: .5 }] : POTUP(-1)) : POTH(-1);
    const P = stand(ch, '34', -1, { hands, held: [{ hand: 1, over: true, svg: MK.pot(.75, slam ? 160 : 0, t < 3.9, t) }], face: miss ? 'awkward' : ready ? 'delight' : 'k:happy', blink: blink(t, 2.1), rot: slam ? -14 : 0 }, breathe(t, 3) + (ready ? 10 * abs(sin(t * 9)) : 0));
    return { P, shift: [slam ? -60 : 0, 0], front: W_(t, clap, 'DINNER!', -40, -340, '#ffd23a', -6, 1.0, 70) + W_(t, dodge + .05, 'CLANG!', -260, 700, '#ffffff', 6, .5, 66) + (miss ? W_(t, dodge + .5, 'HEY!', 0, -330, '#ffffff', 6, .8, 64) : '') }; },
  '1:r01_lady': (t, c) => { const { ch } = c, see = t > 3.4, faint = 5.6;
    if (t > faint) return { P: KO_(ch, 1, t, faint) };
    const P = stand(ch, '34', 1, { hands: see ? [{ lx: -40, ly: 280, over: true, bow: .5 }, { lx: 40, ly: 280, over: true, bow: .5 }] : [{ lx: -120, ly: 470, bow: .6 }, { lx: 100, ly: 450, over: true, bow: .5 }], face: see ? 'terrified' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 3.5, 'EEK!', 0, -340, '#ffffff', 6, .8, 60) }; },

  // 2. the yard. "It kept pecking (.68) for food (1.36), tried to clean (2.24) its feathers (2.62), and even (3.36) tried to crow (4.00), without a head (4.80)."
  // the headless chicken pecks at seeds (neck stub jabbing the dirt), preens (misses), then puffs up and crows: COCK-A-...GLRK; Earl sneaks up with the pot and slams it down -> the chicken hops forward on the crow: CLANG, miss
  '2:r02_hank': (t, c) => { const { ch } = c, mx = 520, peckOn = t < 1.8, preen = t > 1.9 && t < 3.1, crow = t > 3.5 ? clamp((t - 3.5) / .4) : 0, hop = t > 3.95 && t < 4.4;
    const P = stand(ch, '34', 1, { hands: t > 3.95 ? [{ lx: -40, ly: 290, over: true, bow: .5 }, { lx: 60, ly: 290, over: true, bow: .5 }] : [{ lx: -150, ly: 470, bow: .6 }, { lx: 60, ly: 380, over: true, bow: .8 }], face: t > 3.95 ? 'jawdrop' : t > 1.9 ? 'confused' : 'sus', blink: blink(t, 2.2), head: 10 }, breathe(t, 3));
    const hx = mx + (t > 3.95 ? 200 * ease.out(clamp((t - 3.95) / .4)) : 0), hy = 1010 - (hop ? 120 * sin(PI * (t - 3.95) / .45) : 0);
    const mike = CHK(hx, hy, 1, { peck: peckOn ? abs(sin(t * 9)) : 0, preen: preen ? 1 : 0, crow, flap: crow > 0 ? .8 : preen ? .4 : 0, t, s: .85 });
    return { P, front: (peckOn ? MK.seeds(mx + 140, 1000, t) : '') + mike + W_(t, .7, 'PECK PECK', mx + 40, 520, '#ffffff', -6, .9, 46) + W_(t, 2.3, 'scrub scrub?', mx, 520, '#ffffff', 6, .8, 40) +
      W_(t, 3.95, 'COCK-A-...GLRK?', mx + 140, 420, '#ffd23a', -6, 1.2, 50) + LABEL(t, 4.6, 'NO HEAD!', 0, -640, '#ff5a3a', .9) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, sneakT = 1.6, slam = 3.9;
    const sneak = t > sneakT && t < slam - .2, up = t > slam - .2 && t < slam, down = t > slam && t < slam + .4, after = t > slam + .4;
    const hands = up ? POTUP(-1) : down ? POTUP(-1).map(h => ({ ...h, ly: 560 })) : POTH(-1);
    const x = sneak ? RUNX(t - sneakT, 0, -380, slam - .2 - sneakT) : t > sneakT ? -380 : 0;
    const P = stand(ch, '34', -1, { x, hands, held: [{ hand: 1, over: true, svg: MK.pot(.75, down ? 180 : 0) }], face: after ? 'tired' : up || down ? 'rage' : sneak ? 'sus' : 'k:happy', blink: blink(t, 2), rot: down ? -18 : sneak ? 6 : 0,
      feet: sneak ? [{ x: -34, lift: 20 * abs(sin(t * 6)) }, { x: 30, lift: 20 * abs(cos(t * 6)) }] : undefined }, breathe(t, 3) + (sneak ? 30 : 0));
    return { P, front: W_(t, 2.0, 'shhh...', x, -320, '#ffffff', -6, 1.0, 50) + W_(t, slam + .02, 'CLANG!', x - 300, 700, '#ffffff', 6, .5, 70) + (after ? W_(t, slam + .5, 'MISSED?!', x, -330, '#ffffff', 6, .9, 56) : '') }; },

  // 3. kitchen, next morning. "The next morning (.47) it was still alive (1.35), so the farmer named him (2.47) Mike (2.95), and fed (3.53) him with an eyedropper (4.31), straight down the neck (5.65)."
  // the farmer peeks into the straw crate -> the chicken pops up: TA-DA -> he holds up a MIKE sign -> drips food down the neck with an eyedropper (Mike flaps, hearts); Earl stirs his soup pot at the stove and edges closer -> swatted away
  '3:r03_hank': (t, c) => { const { ch } = c, [cx, cy] = BP(c, 'crate', [700, 420]), pop = 1.3, sign = 2.85, feed = 3.6, swat = 5.3;
    const hands = t < pop ? [{ lx: 300, ly: 360, over: true, bow: .4 }, REST] : t < sign ? [{ lx: -150, ly: 260, over: true, bow: .4 }, { lx: 150, ly: 260, over: true, bow: .4 }] : t < feed ? [{ lx: 160, ly: 220, over: true, bow: .3 }, REST] :
      t > swat && t < swat + .35 ? [{ lx: 380, ly: 300, over: true, bow: .2 }, { lx: 300, ly: 360, over: true, bow: .3 }] : [{ lx: cx - 140, ly: cy - 280, over: true, bow: .3 }, REST];
    const held = t > sign && t < feed ? [{ hand: 0, over: true, svg: MK.sign('MIKE', .8) }] : t > feed ? [{ hand: 0, over: true, svg: MK.dropper(150, .8, t > 4.2, t) }] : [];
    const P = stand(ch, '34', 1, { hands, held, face: t < pop ? 'sus' : t < sign ? 'scream' : t > feed ? 'k:happy' : 'proud', blink: blink(t, 2.4), head: t < pop ? 14 : 0 }, breathe(t, 3) + jump(t, pop, .35, 70));
    const up = clamp((t - pop) / .25), mgy = cy + 60 - 120 * ease.back(up);
    const mike = CHK(cx, mgy, -1, { flap: t > pop && t < pop + .6 ? 1 : t > 4.3 ? .5 * abs(sin(t * 8)) : 0, t, s: .7 });
    return { P, front: `<g opacity="${t > pop - .3 ? 1 : 0}">${mike}</g>` + W_(t, pop + .05, 'TA-DA!', cx, cy - 330, '#ffd23a', -6, .8, 60) + W_(t, .4, 'STILL...?', 0, -340, '#ffffff', -6, .9, 56) +
      LABEL(t, .4, 'NEXT MORNING', 0, -640, '#ffffff', 1.4) + LABEL(t, 2.9, 'MIKE', 0, -640, '#ffd23a', 1.2) + (t > 4.3 ? FX7.hearts(cx, cy - 300, t, 2) + W_(t, 4.4, 'DRIP DRIP', cx - 60, cy - 420, '#f2c860', 6, 1.2, 48) : '') +
      W_(t, swat, 'NO!', 200, -340, '#ff5a3a', 6, .6, 70) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, creep = 3.6, swat = 5.3;
    const stir = t < creep, sneak = t > creep && t < swat, hit = t > swat;
    const hands = stir ? [{ lx: -60, ly: 420, over: true, bow: .4 }, { lx: -150 + 40 * sin(t * 10), ly: 360 + 20 * cos(t * 10), over: true, bow: .3 }] : POTH(-1);
    const x = sneak ? RUNX(t - creep, 0, -220, swat - creep) : hit ? -220 + 200 * ease.out(clamp((t - swat) / .3)) : 0;
    const P = stand(ch, '34', -1, { x, hands, held: [{ hand: 0, over: true, svg: MK.pot(.7, 0, 1, t) }], face: hit ? 'scream' : sneak ? 'sus' : 'k:happy', blink: blink(t, 2), rot: hit ? 16 : sneak ? 5 : 0 }, breathe(t, 3) + (sneak ? 24 : 0));
    return { P, front: W_(t, .6, 'mmm SOUP', x, -330, '#ffffff', 6, 1.0, 50) + DINNER(t, 4.3, x, -330) + (hit ? W_(t, swat + .05, 'OW!', x + 80, -300, '#ffffff', -6, .6, 60) : '') }; },

  // 4. quote (mocker, +3): "A chicken (.35) with no head (.95)? Get out of here (1.35)!"  the neighbour laughs PFFT, waves it off -> the chicken struts right past her feet -> she faints
  '4:r04_lady': (t, c) => { const { ch } = c, faint = 1.75;
    if (t > faint) return { P: KO_(ch, 1, t, faint), front: W_(t, faint + .5, 'THUD', 200, 300, '#ffffff', 6, .5, 60) };
    const P = stand(ch, '34', 1, { hands: t < 1.2 ? [{ lx: -40, ly: 330, over: true, bow: .5 }, { lx: 200 + 60 * sin(t * 20), ly: 260, over: true, bow: .2 }] : [{ lx: -40, ly: 280, over: true, bow: .5 }, { lx: 40, ly: 280, over: true, bow: .5 }],
      face: t < 1.3 ? 'k:happy' : 'terrified', blink: null, rot: t < 1.2 ? 8 * sin(t * 16) : 0 }, breathe(t, 2) + (t < 1.2 ? 10 * abs(sin(t * 16)) : 0));
    const mx = 900 - 700 * clamp((t - .6) / 1.2);
    return { P, front: CHK(mx, 1010, -1, { walk: t * 14, t, s: .85 }) + W_(t, .1, 'PFFT!', 0, -340, '#ffffff', -6, .9, 66) + W_(t, 1.3, '!!!', 60, -360, '#ffffff', 6, .5, 80) }; },
  '4:r04_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t > .4 && t < 1.4 ? [point(-1, 60), REST] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }], face: t > 1.8 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.2) }, breathe(t, 3));
    return { P, front: W_(t, .5, 'LOOK!', -160, -330, '#ffffff', -6, .7, 60) }; },
  '4:r04_earl': (t, c) => { const { ch } = c, pounce = 1.4;
    const P = stand(ch, '34', -1, { hands: t > pounce ? POTUP(-1) : POTH(-1), held: [{ hand: 1, over: true, svg: MK.pot(.7, 0) }], face: t > pounce ? 'delight' : 'sus', blink: blink(t, 2) }, breathe(t, 3) + preJump(t, pounce));
    return { P, shift: [0, jump(t, pounce, .4, 80)], front: DINNER(t, pounce, 0, -360) }; },

  // 5. the lab. "So he took Mike (.85) to the scientists (1.33) in Salt Lake City (2.05), and they were stunned (3.35)."
  // the farmer sets Mike on the steel table; the scientist inspects him with a magnifier, checks again, drops her clipboard: STUNNED; Earl peeks in the window with his pot
  '5:r05_hank': (t, c) => { const { ch } = c, [tx, ty] = BP(c, 'table', [900, 400]), set = .9;
    const hands = t < set ? [{ lx: 220, ly: 330, over: true, bow: .4 }, { lx: 120, ly: 360, over: true, bow: .4 }] : t > 1.4 && t < 2.6 ? [{ lx: 300, ly: 200, over: true, bow: .3 }, REST] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const P = stand(ch, '34', 1, { hands, face: t > 3.3 ? 'proud' : 'k:smirk', blink: blink(t, 2.2) }, breathe(t, 3));
    const mx = t < set ? 260 : tx, mgy = t < set ? 430 : ty;
    return { P, front: CHK(mx, mgy, 1, { s: .7, t, flap: t > set && t < set + .4 ? 1 : 0, peck: t > 2.6 ? .3 * abs(sin(t * 6)) : 0 }) + LABEL(t, 1.9, 'SALT LAKE CITY', 0, -640, '#ffffff', 1.5) + W_(t, 1.45, 'TA-DA', 240, -340, '#ffd23a', 6, .7, 60) }; },
  '5:r05_lady': (t, c) => { const { ch } = c, [tx, ty] = BP(c, 'table', [-300, 400]), stun = 3.3;
    const look = t > 1.3 && t < stun;
    const hands = t > stun ? [{ lx: -40, ly: 280, over: true, bow: .5 }, { lx: 40, ly: 280, over: true, bow: .5 }] : look ? [{ lx: -260, ly: 330 + 30 * sin(t * 4), over: true, bow: .3 }, { lx: 60, ly: 420, over: true, bow: .5 }] : [{ lx: -60, ly: 420, over: true, bow: .5 }, { lx: 60, ly: 420, over: true, bow: .5 }];
    const held = t > stun ? [] : look ? [{ hand: 0, over: true, svg: MK.lens(.8, -40) }, { hand: 1, over: true, svg: MK.clip(.6) }] : [{ hand: 1, over: true, svg: MK.clip(.6) }];
    const P = stand(ch, '34', -1, { hands, held, face: t > stun ? 'starstruck' : look ? 'sus' : 'k:standard', blink: look ? null : blink(t, 2.4), head: look ? 14 : 0, rot: t > stun ? -8 : 0 }, breathe(t, 3) + jump(t, stun, .4, 90));
    const fall = t > stun ? MK.clip(.6, 200 * (t - stun))(80 + 100 * (t - stun), 400 + 1400 * Math.min(.5, t - stun) ** 2) : '';
    return { P, front: fall + W_(t, 1.5, 'HMMM...', -100, -340, '#ffffff', -6, 1.4, 54) + W_(t, stun + .02, 'IMPOSSIBLE!', 0, -380, '#ffd23a', 6, 1.0, 62) + LABEL(t, stun, 'STUNNED', 0, -640, '#ffd23a', .8) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, inT = 1.0, grab = 2.4, shoo = 2.9;
    if (t < inT) return { hide: true };
    const creep = t < grab, reach = t > grab && t < shoo, run = t > shoo;
    const x = creep ? RUNX(t - inT, 500, 120, grab - inT) : run ? 120 + 900 * (t - shoo) : 120;
    if (run) { const P = walk(ch, t - shoo, { T: .12, S: 50, dir: 1, x0: 0, face: 'scream', hands: PANIC(t, 20), held: [] }); P.x = x; return { P, front: W_(t, shoo, 'SHOO!', -200, -340, '#ff5a3a', -6, .6, 66) }; }
    const P = stand(ch, '34', -1, { x, hands: reach ? POTUP(-1) : POTH(-1), held: [{ hand: 1, over: true, svg: MK.pot(.7, 0) }], face: reach ? 'delight' : 'sus', blink: blink(t, 2) }, breathe(t, 3) + (creep ? 24 : 0));
    return { P, front: DINNER(t, grab, x, -340) }; },

  // 6. the tour. "Then Mike went on tour (.88) across America (1.48), and people (2.46) paid (2.70) a quarter (3.12) each just to see him (4.10)."
  // the farmer, now a showman, presents Mike on a crate: LADIES AND GENTS!; a dotted route hops across a little US map; Earl sells tickets and collects the quarters IN his soup pot; the customer drops her coin (CLINK) and squeals at Mike
  '6:r06_hank': (t, c) => { const { ch } = c, mx = -300;
    const hands = t < 1.4 ? [{ lx: -300, ly: 160, over: true, bow: .2 }, { lx: 200, ly: 160, over: true, bow: .2 }] : [{ lx: -260, ly: 300 + 40 * sin(t * 6), over: true, bow: .3 }, REST];
    const P = stand(ch, '34', -1, { hands, face: 'delight', blink: blink(t, 2.2) }, breathe(t, 3) + 8 * abs(sin(t * 5)));
    const route = t > .9 ? `<g transform="translate(0,-520) scale(.7)">${box(-300, -140, 600, 280, '#f4e6c0', 16)}<path d="M-260,-60 Q-150,-120 -40,-40 Q60,40 150,-20 Q210,-60 260,10" fill="none" stroke="#c8302a" stroke-width="10" stroke-dasharray="${30 * clamp((t - .9) / .8)} 18"/>` +
      [-260, -40, 150, 260].map((x, i) => `<circle cx="${x}" cy="${[-60, -40, -20, 10][i]}" r="14" fill="#c8302a" stroke="${INK}" stroke-width="4" opacity="${t > .9 + i * .25 ? 1 : 0}"/>`).join('') + txt(0, 110, 'USA TOUR', 44, '#c8302a') + `</g>` : '';
    return { P, front: `<rect x="${mx - 130}" y="840" width="260" height="170" rx="8" fill="#c89a5a" stroke="${INK}" stroke-width="7"/>` + CHK(mx, 840, 1, { s: .75, t, flap: .5 * abs(sin(t * 4)), walk: null }) + (t < 2.4 ? route : '') + W_(t, .1, 'LADIES & GENTS!', 0, -330, '#ffd23a', -6, 1.2, 54) + LABEL(t, 3.1, 'ONLY 25¢', 0, -640, '#ffd23a', 1.4) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, clink = 3.1;
    const P = stand(ch, '34', 1, { hands: [{ lx: 80, ly: 420, over: true, bow: .4 }, { lx: 230, ly: 420, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: MK.pot(.7, 0) }], face: t > clink ? 'delight' : 'k:smirk', blink: blink(t, 2) }, breathe(t, 3) + jump(t, clink, .3, 50));
    return { P, front: W_(t, 2.4, 'TICKETS!', 0, -330, '#ffffff', 6, .8, 56) + W_(t, clink + .02, 'CLINK!', 250, 200, '#ffd23a', -6, .5, 56) + (t > 3.6 ? W_(t, 3.7, 'SOUP MONEY!', 0, -340, '#ffd23a', 6, 1.0, 50) : '') }; },
  '6:r06_lady': (t, c) => { const { ch } = c, pay = 2.75, see = 3.6;
    const hands = t < pay ? [{ lx: -60, ly: 470, bow: .6 }, { lx: 120, ly: 380, over: true, bow: .4 }] : t < see ? [{ lx: -60, ly: 470, bow: .6 }, { lx: 300, ly: 380, over: true, bow: .2 }] : [{ lx: -40, ly: 280, over: true, bow: .5 }, { lx: 40, ly: 280, over: true, bow: .5 }];
    const coin = t > pay + .3 && t < pay + .7 ? MK.quarter(.5)(300 + 200 * (t - pay - .3), 380 + 600 * (t - pay - .3) ** 2) : '';
    const P = stand(ch, '34', 1, { hands, held: t < pay + .3 ? [{ hand: 1, over: true, svg: MK.quarter(.5) }] : [], face: t > see ? 'starstruck' : 'k:happy', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, see, .35, 70));
    return { P, front: coin + (t > see ? W_(t, see + .05, 'EEEE!', 0, -340, '#ffffff', 6, .8, 62) + FX2.stars(0, -150, t) : '') }; },

  // 7. kitchen, money. "He made the farmer about (.80) four thousand five hundred dollars (1.16) a month (2.84), and Life (3.38) magazine (3.60) did a story (4.42) on him (5.02)."
  // the farmer fans out stacks of cash (coin rain, $4,500 / MONTH); Mike in his crate wears a bow tie; the wife flips the magazine round: MIKE ON THE COVER; Earl looks into his empty pot and gives up: FINE.
  '7:r07_hank': (t, c) => { const { ch } = c, [cx, cy] = BP(c, 'crate', [700, 420]);
    const fan = t > .9 && t < 3.2;
    const hands = fan ? [{ lx: -150, ly: 200 + 30 * sin(t * 12), over: true, bow: .3 }, { lx: 150, ly: 200 - 30 * sin(t * 12), over: true, bow: .3 }] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const held = fan ? [{ hand: 0, over: true, svg: MK.cash(.8, 3) }, { hand: 1, over: true, svg: MK.cash(.8, 3) }] : [];
    const P = stand(ch, '34', 1, { hands, held, face: fan ? 'delight' : t > 3.4 ? 'starstruck' : 'proud', blink: blink(t, 2.2) }, breathe(t, 3) + (fan ? 14 * abs(sin(t * 8)) : 0));
    return { P, front: CHK(cx, cy + 20, -1, { s: .7, t, bow: true, flap: fan ? .4 : 0 }) + (fan ? CR.coinRain(0, -500, t, 1, 10, 1000) : '') + LABEL(t, 1.1, '$4,500 A MONTH', 0, -640, '#7ad84a', 2.0) + W_(t, 1.2, 'KA-CHING!', 0, -360, '#ffd23a', -6, .8, 62) }; },
  '7:r07_lady': (t, c) => { const { ch } = c, show = 3.35;
    const P = stand(ch, '34', -1, { hands: t < show ? [{ lx: -120, ly: 360, over: true, bow: .4 }, { lx: 60, ly: 380, over: true, bow: .5 }] : [{ lx: -220, ly: 200, over: true, bow: .3 }, REST], held: [{ hand: 0, over: true, svg: MK.mag(t < show ? .6 : .85, t < show ? 0 : -8) }],
      face: t > show ? 'delight' : 'k:standard', blink: blink(t, 2.3), head: t < show ? 12 : 0 }, breathe(t, 3) + jump(t, show, .3, 60));
    return { P, front: W_(t, show + .05, 'LOOK! MIKE!', -100, -360, '#ffffff', -6, 1.2, 56) + LABEL(t, 3.45, 'LIFE MAGAZINE', 0, -640, '#ff5a3a', 1.6) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, quit = 4.2;
    const P = stand(ch, '34', -1, { hands: t < quit ? [{ lx: -60, ly: 380, over: true, bow: .4 }, { lx: -200, ly: 380, over: true, bow: .4 }] : [{ lx: -60, ly: 470, bow: .6 }, { lx: 60, ly: 470, bow: .6 }], held: t < quit ? [{ hand: 0, over: true, svg: MK.pot(.6, -30) }] : [],
      face: t < 2 ? 'sus' : t < quit ? 'tired' : 'deadInside', blink: blink(t, 2), head: t < quit ? 16 : 0 }, breathe(t, 2));
    return { P, front: W_(t, 2.0, '...empty.', 0, -320, '#ffffff', 6, 1.0, 48) + (t > quit ? MK.pot(.6, 200 * (t - quit))(-200 + 600 * (t - quit), 380 - 600 * (t - quit) + 900 * (t - quit) ** 2) + W_(t, quit + .05, 'FINE!', 0, -340, '#ffffff', -6, .9, 66) : '') }; },

  // 8. the explanation. "You see (.38), the axe (1.06) had missed (1.48) his brain stem (2.08), so his body kept working (3.46), and he lived for eighteen months (4.94)."
  // "you see" shrug; an X-ray inset: the axe line passes ABOVE the brain stem: MISSED IT!; Mike runs laps around the yard; Earl's last pounce -> faceplant; calendar pages fly: 18 MONTHS
  '8:r08_hank': (t, c) => { const { ch } = c, see = t < .9;
    const hands = see ? shrug(1) : t > 1.0 && t < 2.6 ? [point(-1, 220), REST] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const P = stand(ch, '34', -1, { hands, face: see ? 'k:smirk' : t > 4.6 ? 'proud' : 'k:standard', blink: blink(t, 2.2) }, breathe(t, 3));
    const lap = t > 2.7, ph = (t - 2.7) * 1.6, mx = lap ? -500 + 600 * sin(ph) : -500, mdir = lap ? (cos(ph) > 0 ? 1 : -1) : 1;
    const pages = [0, 1, 2, 3, 4, 5].map(i => MK.page(-300, -200, (t - 4.5 - i * .12) / .7, String(i * 3 + 3))).join('');
    return { P, front: MK.xray(-60, -520, (t - .9) / .3, t, (t - 1.45) / .3) + CHK(mx, 1010, mdir, { walk: lap ? t * 16 : null, t, s: .8, peck: lap ? 0 : .4 * abs(sin(t * 6)) }) + pages + W_(t, .05, 'YOU SEE...', 160, -330, '#ffffff', 6, .8, 52) +
      LABEL(t, 4.6, '18 MONTHS', 0, -640, '#ffd23a', 1.4) + (lap ? W_(t, 2.9, 'ZOOM!', mx, 650, '#ffffff', -6, .5, 50) : '') }; },
  '8:r08_earl': (t, c) => { const { ch } = c, dive = 3.3;
    if (t > dive) return { P: KO_(ch, 1, t, dive), front: MK.pot(.7, 160)(-200, 940) + W_(t, dive + .5, 'CLONK', 0, 500, '#ffffff', 6, .5, 60) + (t > dive + 1.2 ? W_(t, dive + 1.3, 'I QUIT...', 0, 300, '#ffffff', 6, 1.0, 50) : '') };
    const P = stand(ch, '34', -1, { hands: t > 2.6 ? POTUP(-1) : POTH(-1), held: [{ hand: 1, over: true, svg: MK.pot(.7, 0) }], face: t > 2.6 ? 'rage' : 'sus', blink: blink(t, 2) }, breathe(t, 3) + preJump(t, dive));
    return { P, front: W_(t, 2.7, 'ONE LAST TRY!', 0, -340, '#ffffff', 6, .7, 50) }; },

  // 9. the festival, today. "And today (.46), his little town (1.26) of Fruita (1.76) still throws (2.28) Mike the Headless Chicken (3.10) a festival (3.96) every single year (4.96)."
  // the festival: bunting, balloons; the lady hugs a plush Mike; Earl runs the headless-chicken race with his soup pot over his head, blind -> bonks into Hank; Hank looks at the pot... DINNER? (loop)
  '9:r09_hank': (t, c) => { const { ch } = c, bonk = 4.7;
    const hands = t < 1.5 ? [{ lx: -200, ly: 140 + 30 * sin(t * 10), over: true, bow: .2 }, { lx: 200, ly: 140 - 30 * sin(t * 10), over: true, bow: .2 }] : t > bonk ? [{ lx: -150, ly: 300, over: true, bow: .4 }, { lx: -60, ly: 280, over: true, bow: .4 }] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const P = stand(ch, '34', -1, { hands, face: t > 5.8 ? 'k:smirk' : t > bonk ? 'confused' : 'delight', blink: blink(t, 2.2), rot: t > bonk && t < bonk + .3 ? 10 : 0 }, breathe(t, 3) + (t < 1.5 ? 12 * abs(sin(t * 10)) : 0));
    return { P, shift: [t > bonk && t < bonk + .3 ? 40 : 0, 0], front: LABEL(t, .4, 'TODAY', 0, -640, '#ffffff', 1.0) + LABEL(t, 1.5, 'FRUITA, COLORADO', 0, -640, '#ffd23a', 1.7) + LABEL(t, 3.6, 'EVERY YEAR!', 0, -640, '#ff5a3a', 1.7) +
      W_(t, bonk + .02, 'BONK!', -160, -200, '#ffe24a', -8, .5, 70) + W_(t, 5.9, 'DINNER?', 0, -340, '#ffd23a', 6, 1.4, 66) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, bonk = 4.7, x0 = -900, x1 = 700;
    const x = t < bonk ? RUNX(t, x0, x1, bonk) : x1 - 80 * ease.out(clamp((t - bonk) / .3));
    if (t < bonk) { const P = walk(ch, t, { T: .13, S: 50, dir: 1, x0: 0, face: 'k:happy', hands: PANIC(t, 18) }); P.x = x;
      return { P, front: MK.potHat(x, -130 + 8 * sin(t * 20), 6 * sin(t * 14)) + W_(t, .8, 'BAWK BAWK!', x, -420, '#ffffff', -6, 1.4, 54) + W_(t, 2.3, 'HEADLESS RACE!', x, -440, '#ffd23a', 6, 1.6, 50) }; }
    const P = stand(ch, '34', 1, { x, hands: [{ lx: -60, ly: 180, over: true, bow: .4 }, { lx: 60, ly: 180, over: true, bow: .4 }], face: 'ko', blink: null, rot: -8 * Math.exp(-(t - bonk) * 4) * cos((t - bonk) * 18) }, breathe(t, 3));
    return { P, front: MK.potHat(x, -130, -10) + FX2.stars(x, -300, t) }; },
  '9:r09_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: [{ lx: 60, ly: 330, over: true, bow: .5 }, { lx: 160, ly: 340, over: true, bow: .5 }], held: [{ hand: 1, over: true, svg: (x, y) => CHK(x - 40, y + 150, 1, { s: .55, t }) }], face: t > 4.8 ? 'jawdrop' : 'heartEyes', blink: null, rot: 6 * sin(t * 4) }, breathe(t, 2) + 10 * abs(sin(t * 6)));
    return { P, front: FX7.hearts(100, -250, t, 3) + W_(t, 2.8, 'I LOVE MIKE!', 0, -360, '#ff5a7a', -6, 1.2, 52) }; },
};
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
