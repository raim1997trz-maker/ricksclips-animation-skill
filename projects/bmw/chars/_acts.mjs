// HOW BMW STARTED: per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: everything Earl builds sprouts a little propeller and tries to fly away.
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


// ---- BMW helpers
// hammer swing: wind-up (anticipation) -> slam on each hit time -> small recoil; returns the hammer hand
const HAMR = (t, hits, x = 120) => { for (const h of hits) { const u = (t - (h - .34)) / .4;
    if (u >= 0 && u <= 1) { const ly = u < .6 ? 440 - 300 * ease.out(u / .6) : u < .85 ? 140 + 360 * ease.in((u - .6) / .25) : 500 - 40 * sin(PI * (u - .85) / .15); return { lx: x, ly, over: true, bow: .3 }; } }
  return { lx: x, ly: 440, over: true, bow: .3 }; };
const HAMA = hand => -80 + (hand.ly - 140) / 360 * 110;                     // hammer angle follows the hand (up = cocked back)
const HITS = (t, hits, x, y) => hits.map(h => BM.clang(x, y, t, h, .9) + W_(t, h, 'CLANG!', x + 60, y - 220, '#ffe24a', -8, .35, 60)).join('');
const fly = (t, t0, x0, y0, vx, vy) => { const u = t - t0; return [x0 + vx * u + 30 * sin(u * 14), y0 + vy * u - 260 * u * u]; };   // lifting off: wobble + accelerate up
const BRK = (u, t, a = 0, s = .8) => (x, y) => BM.brake(a, s)(x, y) + BM.prop(x, y - 120 * s, u, t, .8);
const ENG = (kind, u, t, a = 0, s = .8) => (x, y) => BM.eng(a, s, kind)(x, y) + BM.prop(x, y - 140 * s, u, t, .8);
const SIDE = (dir = 1) => ({ lx: dir * 260, ly: 300, over: true, bow: .2 });
const HAT = (P, on = true) => on ? P : P;                                   // (hats are part of the costume sheet; flying hats are drawn as FX)
const RIDE = (ch, c, X, o = {}, dy = 0) => sit(ch, '34', 1, SEAT(c, .62), { x: X, hands: [{ lx: 300, ly: 540, over: true, bow: .25 }, { lx: 320, ly: 530, over: true, bow: .25 }], ...o }, dy);
const MOTO = (X, wh = 0, s = .76) => SPR('moto', X + .3 * RIGPPM * s, 1010, s, -wh, -.69);

const ACT = {
  // 1. factory. "This guy (.18) is building (.6) train brakes (1.14), even though (1.9) his company (2.38) makes the best (3.12) airplane engines (3.68) in the world (4.5)."
  // Earl hammers a brake shoe (CLANG x3) -> a little propeller SPROUTS from it -> it lifts off -> Earl leaps, hangs on, slams it down -> points proudly at the big aero engine; the inspector scribbles, gapes, wags a finger
  '1:r01_earl': (t, c) => { const { ch } = c, hits = [.4, .85, 1.3], sprout = 1.75, lift = 2.2, grab = 2.62, slam = 3.3, E = pt(c, 'engine', [-700, 400]);
    if (t > lift && t < slam) { const hang = t > grab, u = clamp((t - lift) / .42), hy = hang ? -230 - 50 * sin(t * 9) : 0;
      const bp = hang ? [150, 60] : fly(t, lift, 220, 470, 120, -500);
      const P = stand(ch, '34', 1, { hands: hang ? [{ lx: 150, ly: 90, over: true, bow: .2 }, { lx: 120, ly: 100, over: true, bow: .2 }] : [{ lx: 140 + 100 * u, ly: 400 - 300 * u, over: true, bow: .2 }, { lx: 60, ly: 360, over: true, bow: .4 }],
        held: hang ? [{ hand: 0, over: true, svg: BRK(1.4, t, 10 * sin(t * 12)) }] : [{ hand: 1, over: true, svg: BM.hammer(-30) }], face: hang ? 'scream' : 'jawdrop', blink: null, rot: hang ? 6 * sin(t * 9) : 0,
        feet: hang ? [{ x: -60, thigh: 40, mix: .8, kneeK: .6, lift: 50 * abs(sin(t * 14)) }, { x: 60, thigh: 40, mix: .8, kneeK: .6, lift: 50 * abs(sin(t * 14 + 1.4)) }] : undefined }, preJump(t, grab));
      return { P, shift: [hang ? 30 * sin(t * 7) : 0, hang ? hy : 0], front: (hang ? '' : BRK(1.4, t, 15 * sin(t * 10))(bp[0], bp[1])) + W_(t, lift + .05, 'WHAT?!', -120, -260, '#ffffff', -8, .5, 70) + W_(t, grab + .1, 'NO NO NO!', 0, -330, '#ff5a3a', 6, .6, 66) }; }
    const after = t >= slam, proud = t > 3.6, hand = t < sprout + .2 ? HAMR(t, hits) : { lx: 120, ly: 420, over: true, bow: .3 };
    const hands = !after ? [{ lx: 220, ly: 520, over: true, bow: .3 }, hand] : proud ? [point(-1, 60), t > 4.4 ? { lx: 160, ly: 200, over: true, bow: .2 } : { lx: 120, ly: 560, bow: .6 }] : [{ lx: 160, ly: 640, over: true, bow: .3 }, { lx: 60, ly: 560, bow: .5 }];
    const held = !after ? [{ hand: 0, over: true, svg: BRK((t - sprout) / .3, t, -4) }, { hand: 1, over: true, svg: BM.hammer(HAMA(hand)) }] : [];
    const P = stand(ch, '34', proud ? -1 : 1, { hands, held, face: proud ? 'proud' : after ? 'k:angry' : t > sprout ? 'jawdrop' : 'strain', blink: t < sprout ? blink(t, 2) : null, head: t < sprout ? 10 : 0 }, breathe(t, 3) + squash(t, slam) + (t < sprout ? 12 * abs(sin(t * 7)) : 0));
    return { P, front: (t < sprout + .3 ? HITS(t, hits, 230, 430) : '') + (after && !proud ? BM.brake(0, .8)(170, 980) + BM.clang(170, 900, t, slam, 1.4) + W_(t, slam + .02, 'CLANG!', 140, 700, '#ffe24a', -8, .5, 90) : after ? BM.brake(0, .8)(170, 980) : '') +
      (proud ? FX.shine(E[0] * .6, E[1] - 200, t) : '') + LABEL(t, 3.42, 'FOREVER', 0, -620, '#ffd23a', 1.3) }; },
  '1:r01_hank': (t, c) => { const { ch } = c, gasp = t > 2.25 && t < 2.9, wag = t > 2.9 && t < 3.9, write = t < 2.2 || t > 4.0;
    const hands = gasp ? up2(190) : wag ? [{ lx: -120, ly: 470, over: true, bow: .3 }, { lx: -200 + 50 * sin(t * 22), ly: 170, over: true, bow: .2 }] : [PADH(-110, 470), SCRIB(t, -60, 450)];
    const held = gasp ? [] : [{ hand: 0, over: true, svg: BM.treaty(-6, .55) }].concat(write ? [{ hand: 1, over: true, svg: DN.pencil(20 + 10 * sin(t * 30), .8) }] : []);
    const P = stand(ch, '34', -1, { hands, held, face: gasp ? 'scream' : wag ? 'k:angry' : 'sideeye', blink: gasp ? null : blink(t, 2.2), rot: gasp ? 8 : 0, head: write ? 10 : 0 }, breathe(t, 3) + (gasp ? -20 : 0));
    return { P, shift: [gasp ? 40 * ease.out(clamp((t - 2.25) / .2)) : 0, 0], front: W_(t, 2.95, 'NO FLYING!', -60, -320, '#ff5a3a', 6, .9, 70) }; },

  // 2. factory. "In (.3) 1917 (.52), a small company (2.0) in Munich (2.98) called BMW (3.58) was building (4.56) engines (4.88) for warplanes (5.56)."
  // Earl grabs the big propeller -> crouch, YANK -> the engine roars, wind blast blows the inspector's bowler off, he chases it; the mechanic jumps and cheers; then both "fly" with arms out like planes
  '2:r02_earl': (t, c) => { const { ch } = c, E = pt(c, 'engine', [-700, 300]), yank = 1.3, run = t > 1.4, plane = t > 5.2;
    const hands = t < .9 ? [{ lx: -60, ly: 430 + 20 * sin(t * 8), over: true, bow: .5 }, { lx: 60, ly: 430 - 20 * sin(t * 8), over: true, bow: .5 }] : t < yank ? [{ lx: -320, ly: 200, over: true, bow: .2 }, { lx: -280, ly: 230, over: true, bow: .2 }]
      : t < 1.6 ? [{ lx: -260, ly: 640, over: true, bow: .3 }, { lx: -220, ly: 660, over: true, bow: .3 }] : plane ? [{ lx: -340, ly: 330 + 40 * sin(t * 6), over: true, bow: .1 }, { lx: 340, ly: 330 - 40 * sin(t * 6), over: true, bow: .1 }]
      : t > 3.5 && t < 4.4 ? up2(120 - 30 * sin(t * 12)) : t > 4.5 ? [point(-1, 80), REST] : [{ lx: -150, ly: 330, over: true, bow: .4 }, { lx: 150, ly: 330, over: true, bow: .4 }];
    const P = stand(ch, '34', t < 1.7 || (t > 4.5 && t < 5.2) ? -1 : 1, { hands, face: t < yank ? (t < .9 ? 'k:happy' : 'strain') : t < 1.7 ? 'jawdrop' : plane ? 'k:happy' : 'starstruck', blink: blink(t, 2), rot: t > yank && t < 1.6 ? -12 : plane ? 14 * sin(t * 3) : 0 },
      breathe(t, 3) + (t > 1.0 && t < yank ? 40 : 0) + preJump(t, 3.6));
    const disc = run ? `<ellipse cx="${E[0]}" cy="${E[1]}" rx="760" ry="${700 + 20 * sin(t * 50)}" fill="#ffffff" opacity=".28" stroke="#ffffff" stroke-width="6"/>` + ln(`M${E[0] - 600},${E[1] - 300} Q${E[0]},${E[1] - 640} ${E[0] + 600},${E[1] - 300}`, 6, '#ffffff') : '';
    return { P, shift: [plane ? 120 * sin((t - 5.2) * 3) : 0, jump(t, 3.6, .45, 170) + (run && t < 3.4 ? 6 * sin(t * 60) : 0)], back: disc,
      front: (run ? FX6.puff(E[0] + 120, E[1] - 280, t) + FX6.puff(E[0] + 160, E[1] - 300, t + .5) + DN.wind(E[0] + 300, 100, t, 1) : '') + W_(t, yank, 'YANK!', -200, -240, '#ffffff', -8, .5, 80) + W_(t, 1.45, 'VRRROOM!', -260, -380, '#ffd23a', -6, 1.2, 80) +
        LABEL(t, .45, '1917', 0, -620, '#ffd23a', 2.2) + LABEL(t, 3.5, 'BMW', 0, -620, '#4ad0ff', 1.8) + (plane ? SPEEDS(1, t, 250, 3) : '') }; },
  '2:r02_hank': (t, c) => { const { ch } = c, blow = 1.7, chase = t > 2.1 && t < 3.6, back = t >= 3.6;
    if (chase) { const P = walk(ch, t - 2.1, { T: .2, S: 40, dir: 1, x0: 0, view: '34', hands: [{ lx: 240, ly: 160 + 60 * sin(t * 20), over: true, bow: .2 }, { lx: -150, ly: 400, over: true, bow: .4 }], face: 'scream' });
      const hx = 280 + 900 * (t - blow) * .5, hy = -60 - 140 * sin((t - blow) * 5);
      return { P, front: BM.bowler(hx - 200 * (t - 2.1), hy, (t - blow) * 700, .9) + W_(t, 2.15, 'MY HAT!', 0, -300, '#ffffff', 6, .8, 70) }; }
    const X = back ? 40 * 1.5 / .2 * 0 + 300 : 0, gust = t > 1.4 && t < 2.1;
    const P = stand(ch, back ? '34' : '34', -1, { x: back ? 300 : 0, hands: gust ? [{ lx: -60, ly: 120, over: true, bow: .2 }, { lx: 60, ly: 140, over: true, bow: .2 }] : back ? [{ lx: -150, ly: 380, bow: .8 }, { lx: 150, ly: 380, bow: .8 }] : [REST, REST],
      face: gust ? 'scream' : back ? 'tired' : 'sideeye', blink: blink(t, 2), rot: gust ? 14 + 4 * sin(t * 40) : 0 }, breathe(t, 3));
    return { P, shift: [gust ? 30 * sin(t * 40) : 0, 0], front: (gust && t > blow ? BM.bowler(280 + 900 * (t - blow) * .5, -60 - 140 * sin((t - blow) * 5), (t - blow) * 700, .9) : '') + (back ? FX6.puff(-40, -40, t) : '') }; },
  '2:r02_lady': (t, c) => { const { ch } = c, cheer = t > 2.0 && t < 5.0, plane = t > 5.2;
    const hands = t < 1.4 ? [{ lx: -150, ly: 430, over: true, bow: .4 }, { lx: 160, ly: 560, over: true, bow: .4 }] : t < 2.0 ? [{ lx: -60, ly: 230, over: true, bow: .4 }, { lx: 60, ly: 230, over: true, bow: .4 }] : plane ? [{ lx: -340, ly: 330 - 40 * sin(t * 6), over: true, bow: .1 }, { lx: 340, ly: 330 + 40 * sin(t * 6), over: true, bow: .1 }] : up2(130 - 40 * sin(t * 13));
    const P = stand(ch, '34', 1, { hands, held: t < 1.4 ? [{ hand: 0, over: true, svg: P_.pencil ? DN.pencil(-30, .9) : DN.pencil(-30) }] : [], face: t < 1.4 ? 'k:standard' : t < 2.0 ? 'jawdrop' : 'starstruck', blink: blink(t, 2.3), rot: plane ? -14 * sin(t * 3) : 0 }, breathe(t, 3) + preJump(t, 2.4) + preJump(t, 3.62));
    return { P, shift: [plane ? -100 * sin((t - 5.2) * 3) : 0, cheer ? jump(t, 2.4, .42, 140) + jump(t, 3.62, .42, 170) + jump(t, 4.3, .42, 120) : 0], front: W_(t, 3.62, 'WOO!', 100, -300, '#ffffff', 6, .7, 74) }; },

  // 3. hangar. "And in 1919 (.47), one of them (1.17) flew a plane (2.35) higher (3.07) than anyone (3.53) ever had (4.23)."
  // a biplane climbs out of the hangar door into the sky and keeps going UP; Earl waves, points, leaps; the mechanic tracks it with binoculars; the inspector tilts back so far his bowler falls off
  '3:r03_earl': (t, c) => { const { ch } = c, D = pt(c, 'door', [300, 200]), u = clamp((t - .2) / 4.4), win = t > 4.23;
    const px = D[0] - 900 + 1500 * u, py = D[1] + 150 - 1700 * ease.in(u) - 200 * u, ps = 1.0 - .6 * u;
    const hands = t < 1.17 ? [{ lx: 160 + 60 * sin(t * 14), ly: 130, over: true, bow: .2 }, REST] : t < 2.3 ? [{ lx: 200, ly: 60, over: true, bow: .15 }, REST] : win ? up2(90 - 30 * sin(t * 14)) : t > 3.0 && t < 3.5 ? [{ lx: 60, ly: 20, over: true, bow: .1 }, { lx: -60, ly: 40, over: true, bow: .1 }] : up2(110 - 40 * sin(t * 12));
    const P = stand(ch, '34', 1, { hands, face: win ? 'starstruck' : t > 2.3 ? 'k:happy' : 'k:open', blink: blink(t, 2), head: -16 - 10 * u }, breathe(t, 3) + preJump(t, 2.4) + preJump(t, 3.53) + preJump(t, 4.3) + (t > 3.0 && t < 3.5 ? -30 : 0));
    return { P, shift: [0, jump(t, 2.4, .42, 150) + jump(t, 3.53, .42, 180) + jump(t, 4.3, .45, 200)], back: SPR('plane', px, py, .3 * ps, -12 - 14 * u) + (t > .3 ? FX6.puff(px - 520 * ps, py - 120 * ps, t) : ''),
      front: LABEL(t, .4, '1919', 0, -620, '#ffd23a', 1.8) + W_(t, 3.0, 'HIGHER!', 150, -420, '#ffffff', -8, .8, 74) + LABEL(t, 3.3, 'RECORD 9,760 m', 0, -620, '#ffd23a', 1.6) + (win ? FX2.stars(0, -150, t, 6) : '') }; },
  '3:r03_lady': (t, c) => { const { ch } = c, u = clamp((t - .2) / 4.4), jumpT = 3.53;
    const hands = [{ lx: -40, ly: 250, over: true, bow: .5 }, { lx: 40, ly: 250, over: true, bow: .5 }];
    const bino = (x, y) => `<g transform="translate(${x},${y}) rotate(${-20 - 20 * u})"><rect x="-70" y="-30" width="60" height="60" rx="14" fill="#2a2a30" stroke="${INK}" stroke-width="6"/><rect x="10" y="-30" width="60" height="60" rx="14" fill="#2a2a30" stroke="${INK}" stroke-width="6"/></g>`;
    const P = stand(ch, '34', 1, { hands: t > 4.2 ? up2(120 - 30 * sin(t * 12)) : hands, held: t > 4.2 ? [] : [{ hand: 0, over: true, svg: bino }], face: t > 4.2 ? 'starstruck' : 'k:open', blink: null, head: -10 - 18 * u, rot: -4 - 6 * u }, breathe(t, 3) + preJump(t, jumpT));
    return { P, shift: [0, jump(t, jumpT, .45, 150)] }; },
  '3:r03_hank': (t, c) => { const { ch } = c, u = clamp((t - .3) / 3.4), fall = 3.55, H = clamp((t - fall) / .5);
    const P = stand(ch, '34', -1, { hands: t > 4.0 ? up2(200) : t < 1.2 ? [{ lx: -60, ly: 520, bow: .8 }, { lx: 60, ly: 520, bow: .8 }] : [{ lx: -150, ly: 560 - 60 * u, bow: .6 }, { lx: 150, ly: 560 - 60 * u, bow: .6 }], face: t > 4.0 ? 'jawdrop' : u > .4 ? 'k:surprised' : 'sideeye', blink: t > 2 ? null : blink(t, 2), head: -26 * u, rot: -14 * u }, breathe(t, 3) + 20 * u);
    return { P, shift: [30 * u, 0], front: (t > fall ? BM.bowler(120 + 120 * H, 40 - 60 * sin(PI * H) + 900 * H * H, 200 * H, .9) : '') + W_(t, 4.2, 'WHOA...', -40, -300, '#ffffff', 6, .7, 70) }; },

  // 4. treaty office. "But then the war (.68) ended (.88), and the peace treaty (1.86) banned (2.14) Germany (2.46) from building (3.14) airplane engines (3.74)."
  // the mechanic throws confetti (PEACE!) -> Earl leaps with his engine blueprint -> the inspector unrolls the TREATY, lunges and STAMPS the blueprint BANNED -> Earl stares, sags, keels over
  '4:r04_hank': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, 0), lunge = t > 1.85 && t < 2.5, sm = t > 2.5;
    if (lunge) { const u = clamp((t - 1.85) / .29), r = 1 - clamp((t - 2.25) / .25);
      return { P: stand(ch, '34', 1, { hands: [HK(t, [[1.85, [120, 120]], [2.1, [E[0] * .6, 360]], [2.25, [E[0] * .6, 380]], [2.5, [140, 300]]]), { lx: -160, ly: 420, over: true, bow: .3 }], held: [{ hand: 0, over: true, svg: P_.stamp(0) }], face: 'evil', blink: null, rot: 12 * u * r }, -40 * u * r),
        shift: [E[0] * .3 * Math.min(u, r), 0], front: W_(t, 2.14, 'BANNED!', E[0] * .5, -320, '#ff5a3a', -8, .9, 96) }; }
    const wave = t > .9 && t < 1.85;
    const hands = wave ? [{ lx: 140 + 30 * sin(t * 8), ly: 200 + 30 * cos(t * 8), over: true, bow: .2 }, { lx: -100, ly: 480, over: true, bow: .4 }] : sm ? (t > 3.6 ? [{ lx: -60, ly: 440, over: true, bow: .6 }, { lx: 60, ly: 450, over: true, bow: .6 }] : [{ lx: -40, ly: 420 + 20 * sin(t * 30), over: true, bow: .6 }, { lx: 40, ly: 420 - 20 * sin(t * 30), over: true, bow: .6 }]) : [REST, { lx: -120, ly: 460, over: true, bow: .4 }];
    const P = stand(ch, '34', 1, { hands, held: wave ? [{ hand: 0, over: true, svg: BM.treaty(10 * sin(t * 8), .8) }] : [], face: sm ? 'k:smirk' : wave ? 'evil' : 'sideeye', blink: blink(t, 2.1) }, breathe(t, 3));
    return { P, front: W_(t, 1.0, 'TREATY!', 120, -330, '#ffffff', -6, .8, 76) + (sm && t < 3.6 ? FX6.puff(-30, 380, t) : '') }; },
  '4:r04_earl': (t, c) => { const { ch } = c, fallT = 3.3, stamp = clamp((t - 2.14) / .2) * (t > 2.14 ? 1 : 0);
    if (t > fallT) { const lie = t > fallT + .9;
      const P = lie ? stand(ch, 'side', 1, { hands: up2(200), face: 'ko', blink: null, rot: 82 }, -40) : FALLN(ch, 'side', -1, t, fallT);
      return { P, shift: [140 * ease.out(clamp((t - fallT) / .5)), 0], front: (t > fallT + .6 ? FX2.stars(560, 850, t) : '') + W_(t, fallT + .55, 'THUD!', 300, 600, '#ffffff', 8, .6, 80) }; }
    const joy = t > .7 && t < 1.7, sag = t > 2.6;
    const hands = joy ? up2(120 - 40 * sin(t * 12)) : [{ lx: -90, ly: 380 + (sag ? 120 * clamp((t - 2.6) / .5) : 0), over: true, bow: .4 }, { lx: 90, ly: 380 + (sag ? 120 * clamp((t - 2.6) / .5) : 0), over: true, bow: .4 }];
    const P = stand(ch, '34', -1, { hands, held: joy ? [{ hand: 0, over: true, svg: BM.blueprint(10 * sin(t * 12), .7) }] : [{ hand: 0, over: true, svg: BM.blueprint(sag ? 12 : 0, .8, stamp) }], face: joy ? 'starstruck' : t > 2.14 ? (sag ? 'k:sad' : 'jawdrop') : 'proud', blink: t > 2.14 ? null : blink(t, 2), head: sag ? 14 : 0, rot: sag ? 6 * clamp((t - 2.6) / .5) : 0 }, breathe(t, 3) + preJump(t, .8));
    return { P, shift: [0, joy ? jump(t, .8, .42, 150) + jump(t, 1.25, .4, 110) : 0] }; },
  '4:r04_lady': (t, c) => { const { ch } = c, peace = t > .6 && t < 1.8, shock = t > 2.14;
    const P = stand(ch, '34', 1, { hands: peace ? up2(110 - 40 * sin(t * 14)) : shock ? [{ lx: -30, ly: 300, over: true, bow: .6 }, { lx: 30, ly: 300, over: true, bow: .6 }] : [{ lx: -60, ly: 420, over: true, bow: .5 }, { lx: 60, ly: 420, over: true, bow: .5 }], face: peace ? 'starstruck' : shock ? 'terrified' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + preJump(t, .7));
    return { P, shift: [0, peace ? jump(t, .7, .42, 140) : 0], front: DN.confetti(0, 0, t, .68, 14) + W_(t, .7, 'PEACE!', 60, -320, '#ffd23a', 6, 1.0, 84) }; },

  // 5. quote "So now what? Brakes?!" - the inspector holds up a brake shoe, bursts out laughing; Earl (back on his feet) fumes; the mechanic glares
  '5:r05_hank': (t, c) => { const { ch } = c, lol = t > 1.2;
    return { P: stand(ch, '34', 1, { hands: lol ? [{ lx: 200, ly: 160 + 30 * sin(t * 20), over: true, bow: .2 }, { lx: -60, ly: 560 - 60 * abs(sin(t * 14)), over: true, bow: .4 }] : [{ lx: 150 + 40 * sin(t * 6), ly: 300, over: true, bow: .3 }, { lx: -100, ly: 470, over: true, bow: .4 }],
      held: [{ hand: 0, over: true, svg: BM.brake(lol ? 10 * sin(t * 20) : 0, .85) }], face: lol ? 'hysterical' : 'sideeye', blink: lol ? null : blink(t, 2), rot: lol ? -10 + 8 * sin(t * 12) : 0, head: lol ? -10 : 6 }, breathe(t, 3) + (lol ? 10 * sin(t * 24) : 0)),
      front: W_(t, 1.35, 'BRAKES?!', 120, -360, '#ffd23a', 8, .8, 90) + (lol ? W_(t, 1.6, 'HA HA!', -120, -200, '#ffffff', -8, .5, 70) : '') }; },
  '5:r05_earl': (t, c) => { const { ch } = c, fume = t > .9;
    return { P: stand(ch, '34', -1, { hands: fume ? [{ lx: -130, ly: 520, over: true, bow: .6 }, { lx: 130, ly: 520, over: true, bow: .6 }] : [{ lx: -60, ly: 230, over: true, bow: .5 }, REST], face: fume ? 'k:angry' : 'tired', blink: blink(t, 2), rot: fume ? -4 : 8, head: fume ? 0 : 14 }, breathe(t, 3) + (fume ? 6 * sin(t * 30) : 0)),
      front: fume ? FX6.puff(-20, -80, t) + FX6.puff(50, -90, t + .4) : '' }; },
  '5:r05_lady': (t, c) => { const { ch } = c;
    return { P: stand(ch, '34', 1, { hands: t > .9 ? [{ lx: -150, ly: 560, bow: .9 }, { lx: 150, ly: 560, bow: .9 }] : [REST, REST], face: t > .7 ? 'k:angry' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3)) }; },

  // 6. factory. "So they built (.56) train brakes (1.08), farm engines (1.9), boat engines (2.98), anything (3.78) with a motor (4.38), just to survive (5.38)."
  // MONTAGE: Earl hammers a brake -> it sprouts a propeller and flies off; the mechanic hands him a farm engine -> it flies off too; the inspector lobs him a boat engine -> it lifts Earl right off the floor -> drops him -> he sits on the floor, wrecked
  '6:r06_earl': (t, c) => { const { ch } = c, L = theirs(c, 'lady', 0, 0), H = theirs(c, 'hank', 0, 0), hits = [.35, .75], b1 = .95, f0 = 1.9, b2 = 2.95, lift = 3.6, drop = 4.65, sitT = 5.2;
    if (t > lift && t < drop) { const u = clamp((t - lift) / .3);
      const P = stand(ch, '34', 1, { hands: [{ lx: 120, ly: 90, over: true, bow: .2 }, { lx: 60, ly: 100, over: true, bow: .2 }], held: [{ hand: 0, over: true, svg: ENG('boat', 1.4, t, 10 * sin(t * 10)) }], face: 'scream', blink: null, rot: 8 * sin(t * 8),
        feet: [{ x: -60, thigh: 40, mix: .8, kneeK: .6, lift: 60 * abs(sin(t * 15)) }, { x: 60, thigh: 40, mix: .8, kneeK: .6, lift: 60 * abs(sin(t * 15 + 1.4)) }] });
      return { P, shift: [80 * sin(t * 5), -340 * u - 40 * sin(t * 9)], front: W_(t, 3.78, 'ANYTHING!', 0, -420, '#ffd23a', -6, .9, 80) + SPEEDS(-1, t, 900, 2) }; }
    if (t >= drop) { const sat = t > sitT;
      const P = sat ? sit(ch, 'front', 1, SEAT(c, .06), { hands: [{ lx: -170, ly: 640, bow: .9 }, { lx: 170, ly: 640, bow: .9 }], face: 'tired', blink: blink(t, 1.4), head: 16 }, 0) : FALLN(ch, '34', -1, t, drop);
      return { P, front: BM.clang(0, 1000, t, drop + .5, 1.3) + W_(t, drop + .5, 'THUD!', 100, 700, '#ffffff', 8, .5, 80) + (sat ? FX.sweat ? FX.sweat(80, 120, t) : '' : '') + W_(t, 5.38, 'SURVIVE...', 0, -330, '#ffffff', -4, .85, 70) }; }
    const phase = t < 1.55 ? 'brake' : t < b2 - .1 ? 'farm' : 'boat';
    let hands, held = [], front = '';
    if (phase === 'brake') { const hand = HAMR(t, hits); const flying = t > b1 + .25;
      hands = [flying ? { lx: 200, ly: 120 + 50 * sin(t * 20), over: true, bow: .2 } : { lx: 220, ly: 520, over: true, bow: .3 }, hand];
      held = (flying ? [] : [{ hand: 0, over: true, svg: BRK((t - b1) / .25, t, -4) }]).concat([{ hand: 1, over: true, svg: BM.hammer(HAMA(hand)) }]);
      front = HITS(t, hits, 230, 430) + (flying ? BRK(1.4, t, 20 * sin(t * 10))(...fly(t, b1 + .25, 220, 470, 250, -900)) + W_(t, 1.1, 'BRAKES!', 200, -300, '#ffd23a', -6, .6, 70) : ''); }
    else if (phase === 'farm') { const got = t > 1.85, gone = t > f0 + .55;
      hands = !got ? [HK(t, [[1.55, [60, 420]], [1.85, [L[0] * .45, 430]]]), REST] : gone ? up2(130) : [{ lx: -90, ly: 420, over: true, bow: .5 }, { lx: 90, ly: 420, over: true, bow: .5 }];
      held = got && !gone ? [{ hand: 0, over: true, svg: ENG('farm', (t - f0 - .15) / .3, t, 6 * sin(t * 20)) }] : [];
      front = (gone ? ENG('farm', 1.4, t, 15 * sin(t * 9))(...fly(t, f0 + .55, 0, 300, -160, -900)) : '') + W_(t, 1.95, 'FARM!', -200, -300, '#ffd23a', 6, .6, 70); }
    else { const got = t > 3.15; hands = got ? [{ lx: -90, ly: 380, over: true, bow: .5 }, { lx: 90, ly: 380, over: true, bow: .5 }] : [{ lx: 200, ly: 300, over: true, bow: .2 }, { lx: 240, ly: 340, over: true, bow: .2 }];
      held = got ? [{ hand: 0, over: true, svg: ENG('boat', (t - 3.3) / .3, t, 8 * sin(t * 16)) }] : [];
      front = (got ? '' : BM.eng(t * 400, .7, 'boat')(H[0] * (1 - clamp((t - b2) / .2)) + 200 * clamp((t - b2) / .2), 300 - 300 * sin(PI * clamp((t - b2) / .2)))) + W_(t, 3.0, 'BOAT!', 200, -300, '#ffd23a', -6, .6, 70); }
    const P = stand(ch, '34', phase === 'farm' && t < 1.9 ? -1 : 1, { hands, held, face: phase === 'brake' ? (t > b1 ? 'jawdrop' : 'strain') : phase === 'farm' ? (t > f0 + .3 ? 'scream' : 'k:happy') : (t > 3.3 ? 'jawdrop' : 'k:surprised'), blink: blink(t, 2) },
      breathe(t, 3) + (phase === 'farm' && t > f0 + .55 ? jump(t, f0 + .6, .4, 120) : 0) + (t > 3.15 && t < 3.4 ? 40 * sin(PI * (t - 3.15) / .25) : 0));
    return { P, shift: [0, phase === 'farm' && t > f0 + .55 ? jump(t, f0 + .6, .4, 140) : 0], front }; },
  '6:r06_lady': (t, c) => { const { ch } = c, give = 1.85;
    if (t > 1.45 && t < 2.3) { const u = clamp((t - 1.45) / .4), r = 1 - clamp((t - 1.95) / .35);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 150, ly: 420, over: true, bow: .4 }, { lx: 210, ly: 430, over: true, bow: .4 }], held: t < give ? [{ hand: 0, over: true, svg: BM.eng(0, .8, 'farm') }] : [], face: 'k:happy', blink: blink(t, 2), rot: 8 * u * r }, -30 * u * r), shift: [380 * Math.min(u, r), 0] }; }
    const hold = t < 1.45, duck = t > 2.45 && t < 3.0, fp = t > 4.7;
    return { P: stand(ch, '34', 1, { hands: hold ? [{ lx: -80, ly: 430, over: true, bow: .4 }, { lx: 80, ly: 430, over: true, bow: .4 }] : duck ? up2(230) : fp ? [facepalm, REST] : t > 3.7 ? [{ lx: 60, ly: 180, over: true, bow: .2 }, { lx: -150, ly: 400, bow: .6 }] : [REST, REST],
      held: hold ? [{ hand: 0, over: true, svg: BM.eng(0, .8, 'farm') }] : [], face: duck ? 'scream' : fp ? 'tired' : t > 3.7 ? 'jawdrop' : 'k:standard', blink: blink(t, 2.3) }, breathe(t, 3) + (duck ? 70 : 0)) }; },
  '6:r06_hank': (t, c) => { const { ch } = c, toss = 2.8, duck = t > 4.2 && t < 4.8;
    const hands = t < toss ? [{ lx: -80, ly: 420, over: true, bow: .4 }, { lx: 80, ly: 420, over: true, bow: .4 }] : t < 3.1 ? [HK(t, [[toss, [100, 420]], [2.95, [-220, 200]], [3.1, [-200, 300]]]), REST] : duck ? up2(240) : t > 5.0 ? [{ lx: -150, ly: 380, bow: .8 }, { lx: 150, ly: 380, bow: .8 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, held: t < 2.95 ? [{ hand: 0, over: true, svg: BM.eng(0, .7, 'boat') }] : [], face: duck ? 'scream' : t > 5.0 ? 'k:smirk' : t < toss ? 'sideeye' : 'k:happy', blink: blink(t, 2), rot: t > toss && t < 3.1 ? -10 : 0 }, breathe(t, 3) + (duck ? 80 : 0) + (t > 2.6 && t < toss ? 30 : 0));
    return { P, front: W_(t, 2.85, 'CATCH!', -100, -300, '#ffffff', 6, .6, 70) }; },

  // 7. factory. "Then in 1923 (.63) they built (2.05) their first motorcycle (2.85), and in 1928 (4.09) they bought (5.87) a tiny (6.17) car (6.43) factory (6.71)."
  // Earl roars in on a motorcycle, brakes, pops a WHEELIE; the mechanic cheers, the inspector's bowler blows off again; 1928: a tiny car rolls in, ta-da -> it sprouts a propeller too
  '7:r07_earl': (t, c) => { const { ch } = c, arrive = 1.7, X = t < arrive ? -1100 * (1 - ease.out(clamp(t / arrive))) : 0, whT = 2.75, wh = t > whT && t < 3.9 ? 26 * sin(PI * clamp((t - whT) / 1.15)) : 0;
    const off = t > 5.9, car = 6.17;
    if (off) { const P = stand(ch, '34', 1, { x: 220, hands: t > 6.9 ? [{ lx: 200, ly: 120 + 40 * sin(t * 16), over: true, bow: .2 }, REST] : up2(140 - 30 * sin(t * 12)), face: t > 6.9 ? 'jawdrop' : 'starstruck', blink: null }, breathe(t, 3) + preJump(t, 6.2));
      return { P, shift: [0, jump(t, 6.2, .42, 150)], back: MOTO(0), front: W_(t, 6.25, 'TINY!', 220, -300, '#ffd23a', -6, .8, 80) }; }
    const P = RIDE(ch, c, X, { face: t < arrive ? 'k:happy' : wh > 2 ? 'scream' : t > 4.0 ? 'proud' : 'starstruck', blink: null, rot: -wh * .8, head: -6 }, -wh * 3 + (t < arrive ? 6 * sin(t * 40) : 0));
    return { P, back: MOTO(X, wh), front: (t < arrive ? SPEEDS(1, t, 500, 4) : '') + W_(t, .3, 'VROOM!', X - 200, -240, '#ffd23a', -8, .9, 80) +
      LABEL(t, .55, '1923', 0, -620, '#ffd23a', 1.9) + W_(t, whT + .1, 'WHEELIE!', 150, -360, '#ffffff', 6, .8, 74) + LABEL(t, 4.05, '1928', 0, -620, '#ffd23a', 1.8) }; },
  '7:r07_lady': (t, c) => { const { ch } = c, cheer = t > 2.8 && t < 4.6;
    const P = stand(ch, '34', 1, { hands: t < 1.2 ? up2(230) : cheer ? up2(120 - 40 * sin(t * 13)) : t > 5.8 ? [{ lx: -40, ly: 300 + 30 * sin(t * 22), over: true, bow: .5 }, { lx: 40, ly: 300 - 30 * sin(t * 22), over: true, bow: .5 }] : [REST, REST], face: t < 1.2 ? 'scream' : cheer ? 'starstruck' : t > 5.8 ? 'k:happy' : 'k:standard', blink: blink(t, 2.3), rot: t < 1.2 ? -10 : 0 },
      breathe(t, 3) + (t < 1.2 ? 30 : 0) + preJump(t, 3.0) + preJump(t, 3.7));
    return { P, shift: [t < 1.2 ? -40 * sin(PI * clamp(t / 1.2)) : 0, cheer ? jump(t, 3.0, .42, 140) + jump(t, 3.7, .42, 140) : 0], front: W_(t, 3.05, 'YEAH!', 80, -300, '#ffffff', 6, .7, 74) }; },
  '7:r07_hank': (t, c) => { const { ch } = c, blow = 1.4, tada = t > 5.7, carIn = 5.2, cx = -620 + 1500 * (1 - ease.out(clamp((t - carIn) / 1.0)));
    const gust = t > 1.2 && t < 2.0;
    const hands = gust ? [{ lx: -60, ly: 120, over: true, bow: .2 }, { lx: 60, ly: 140, over: true, bow: .2 }] : tada ? [{ lx: -300, ly: 400, over: true, bow: .2 }, { lx: -200, ly: 230, over: true, bow: .2 }] : t > 2.0 && t < 4.0 ? [facepalm, REST] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: gust ? 'scream' : tada ? 'k:happy' : t > 2.0 && t < 4.0 ? 'tired' : 'sideeye', blink: blink(t, 2), rot: gust ? -14 : 0 }, breathe(t, 3));
    const hat = t > blow && t < blow + 1.2 ? BM.bowler(-100 + 700 * (t - blow), -40 - 400 * (t - blow) + 300 * (t - blow) ** 2, (t - blow) * 800, .9) : '';
    const CS = .55, CY = 890, top = 1.45 * RIGPPM * CS;
    const car = t > carIn ? (t > 6.95 ? (() => { const [fx, fy] = fly(t, 6.95, cx, CY, 60, -700); return SPR('car', fx, fy, CS, 6 * sin(t * 9)) + BM.prop(fx - 40, fy - top, 1.4, t, .9); })() : SPR('car', cx, CY + 4 * sin(t * 30) * (t < carIn + 1 ? 1 : 0), CS) + BM.prop(cx - 40, CY - top, (t - 6.45) / .3, t, .9)) : '';
    return { P, shift: [gust ? -30 * sin(t * 30) : 0, 0], back: car, front: hat + W_(t, 5.85, 'TA-DA!', -260, -300, '#ffd23a', 6, .8, 80) + W_(t, 7.0, 'NOT AGAIN!', -160, -420, '#ff5a3a', -6, .6, 66) }; },

  // 8. garage. "You see (.27), that's how an airplane (1.53) company (1.65) ended up (2.15) making cars (2.85)."
  // Earl polishes the tiny car, turns to us (you see) -> WINGS sprout from the car and flap -> Earl dives onto the bonnet to hold it down; the inspector backpedals, the mechanic points and laughs
  '8:r08_earl': (t, c) => { const { ch } = c, K = pt(c, 'car', [700, 300]), dive = 2.1, hold = t > 2.45;
    if (t > dive) { const u = clamp((t - dive) / .35);
      const P = stand(ch, 'side', 1, { hands: [{ lx: 300, ly: 300, over: true, bow: .2 }, { lx: 260, ly: 360, over: true, bow: .2 }], face: hold ? 'strain' : 'scream', blink: null, rot: 70 * u, feet: hold ? [{ x: -60, thigh: 30, mix: .8, kneeK: .4, lift: 40 * abs(sin(t * 12)) }, { x: 60, thigh: 30, mix: .8, kneeK: .4, lift: 40 * abs(sin(t * 12 + 1)) }] : undefined }, -200 * u);
      return { P, shift: [K[0] * .45 * u + (hold ? 10 * sin(t * 30) : 0), -120 * sin(PI * clamp((t - dive) / .7)) * (t < dive + .7 ? 1 : 0)], front: W_(t, dive + .4, 'STAY!', 200, -260, '#ffffff', -8, .7, 80) + LABEL(t, 2.8, 'CARS!', 0, -620, '#ffd23a', 1.2) }; }
    const polish = t < .3 || (t > 1.0 && t < 1.5), you = t > .3 && t < 1.0;
    const P = stand(ch, you ? 'front' : '34', 1, { hands: polish ? [{ lx: 300 + 60 * sin(t * 18), ly: 560 + 30 * cos(t * 18), over: true, bow: .3 }, REST] : you ? shrug(1) : t > 1.5 ? up2(200) : [REST, REST],
      held: polish ? [{ hand: 0, over: true, svg: (x, y) => `<rect x="${x - 40}" y="${y - 30}" width="80" height="60" rx="10" fill="#f2e6c8" stroke="${INK}" stroke-width="6"/>` }] : [], face: you ? 'k:smirk' : t > 1.5 ? 'jawdrop' : 'k:happy', blink: blink(t, 2) }, breathe(t, 3) + preJump(t, dive));
    return { P, front: polish ? FX.sparkle(K[0] * .5, K[1] - 100, .5, t * 300) : '' }; },
  '8:r08_hank': (t, c) => { const { ch } = c, E = theirs(c, 'earl', 0, 0), K = pt(c, 'car', [-300, 300]), sp = 1.5, flap = t > sp ? abs(sin((t - sp) * 11)) : 0, fold = clamp((t - 3.3) / .4), ws = ease.back(clamp((t - sp) / .3)) * (1 - .7 * fold);
    const scared = t > 1.55;
    const P = stand(ch, '34', -1, { hands: scared ? (t > 2.9 ? [facepalm, REST] : up2(210)) : [{ lx: -60, ly: 520, bow: .8 }, { lx: 60, ly: 520, bow: .8 }], face: scared ? (t > 2.9 ? 'tired' : 'scream') : 'sideeye', blink: blink(t, 2), rot: scared && t < 2.9 ? 10 : 0 }, breathe(t, 3));
    const lift = t > sp && t < 2.5 ? -40 * abs(sin((t - sp) * 11)) : 0;
    return { P, shift: [scared ? 160 * ease.out(clamp((t - 1.55) / .4)) : 0, 0], back: t > sp ? BM.wings(K[0], K[1] - 260 + lift, .9 * ws, flap * (1 - fold)) : '', front: W_(t, 1.6, 'WINGS?!', -100, -320, '#ffffff', 6, .8, 80) + (t > sp && t < 2.4 ? DN.wind(K[0] - 200, K[1] - 400, t, -1) : '') }; },
  '8:r08_lady': (t, c) => { const { ch } = c, lol = t > 2.3;
    return { P: stand(ch, '34', 1, { hands: lol ? LOL : t > 1.55 ? [point(1, 120), REST] : [{ lx: -60, ly: 420, over: true, bow: .5 }, { lx: 60, ly: 420, over: true, bow: .5 }], face: lol ? 'hysterical' : t > 1.55 ? 'jawdrop' : 'k:standard', blink: blink(t, 2.2), rot: lol ? 8 * sin(t * 14) : 0 }, breathe(t, 3) + (lol ? 8 * sin(t * 24) : 0)),
      front: lol ? W_(t, 2.35, 'HA HA!', 60, -300, '#ffffff', 8, .9, 74) : '' }; },

  // 9. factory. "And that blue (.63) and white (1.29) logo (1.53)? Everyone (2.13) thinks it's a spinning (2.97) propeller (3.19), but (4.05) it's really (4.33) just the colours (4.95) of Bavaria's (5.41) flag (5.93)."
  // the inspector holds up a quartered blue/white sign and SPINS it like a propeller -> the mechanic: NOPE, unrolls the Bavarian lozenge flag -> Earl compares, nods -> the spinning sign lifts off and drags the inspector away -> Earl shrugs and goes back to hammering brakes (loops to shot 1)
  '9:r09_hank': (t, c) => { const { ch } = c, spinT = 2.95, takeoff = 6.25, spin = t < spinT ? 0 : (t - spinT) * 1500 * (1 + (t - spinT)), blur = clamp((t - spinT) / .3);
    if (t > takeoff) { const u = t - takeoff;
      if (u > 1.25) return { P: stand(ch, '34', 1, { hands: [REST, REST] }), hide: true };
      const P = stand(ch, '34', 1, { hands: [{ lx: 40, ly: 60, over: true, bow: .1 }, { lx: -20, ly: 70, over: true, bow: .1 }], held: [{ hand: 0, over: true, svg: BM.disc(10 * sin(t * 10), .7, spin, 1) }], face: 'scream', blink: null, rot: 10 * sin(t * 8),
        feet: [{ x: -60, thigh: 40, mix: .8, kneeK: .6, lift: 60 * abs(sin(t * 15)) }, { x: 60, thigh: 40, mix: .8, kneeK: .6, lift: 60 * abs(sin(t * 15 + 1.3)) }] });
      return { P, shift: [200 * u + 40 * sin(u * 9), -500 * u - 300 * u * u], front: W_(t, takeoff + .1, 'HELP!', 0, -440, '#ff5a3a', 6, .8, 80) }; }
    const hold = t > .4, show = t > .4 && t < spinT;
    const hands = !hold ? [REST, REST] : [{ lx: 140, ly: show ? 280 : 300, over: true, bow: .2 }, t > spinT && t < 4.0 ? { lx: 260, ly: 0 + 60 * sin(t * 30), over: true, bow: .2 } : t > 4.4 ? { lx: -60, ly: 520, bow: .7 } : REST];
    const P = stand(ch, '34', 1, { hands, held: hold ? [{ hand: 0, over: true, svg: BM.disc(0, .7, spin, blur) }] : [], face: t > 5.7 ? 'jawdrop' : t > 4.05 ? 'k:surprised' : t > spinT ? 'k:happy' : 'proud', blink: blink(t, 2.1), rot: t > 5.9 ? -8 * clamp((t - 5.9) / .3) : 0 },
      breathe(t, 3) + (t > 5.9 ? -40 * clamp((t - 5.9) / .3) : 0));
    return { P, front: W_(t, 3.15, 'PROPELLER!', 120, -500, '#ffffff', -6, .9, 76) + (t > spinT ? DN.wind(300, -100, t, 1) : '') }; },
  '9:r09_lady': (t, c) => { const { ch } = c, nope = 4.05, un = clamp((t - 4.4) / .6), up = t > 4.4;
    const hands = !up ? (t > nope ? [{ lx: -60, ly: 380, over: true, bow: .4 }, { lx: 120 + 50 * sin(t * 22), ly: 180, over: true, bow: .2 }] : [{ lx: -60, ly: 420, over: true, bow: .5 }, { lx: 60, ly: 420, over: true, bow: .5 }]) : [{ lx: -240 + 0 * un, ly: 160, over: true, bow: .2 }, { lx: -240 + 440 * un, ly: 160, over: true, bow: .2 }];
    const P = stand(ch, '34', -1, { hands, face: t > 5.41 ? 'proud' : t > nope ? 'k:smirk' : t > 3.0 ? 'sideeye' : 'k:standard', blink: blink(t, 2.3), head: t > nope && !up ? 16 * sin(t * 18) : 0 }, breathe(t, 3) + preJump(t, 5.45));
    return { P, shift: [0, jump(t, 5.45, .42, 120)], front: (up ? BM.flag(.9, un, 3 * sin(t * 6))(0, -60) : '') + W_(t, nope + .05, 'NOPE!', -160, -300, '#ff5a3a', -6, .6, 84) + LABEL(t, 5.4, 'BAVARIA', 0, -620, '#4ad0ff', 1.4) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, H = theirs(c, 'hank', 0, 0), L = theirs(c, 'lady', 0, 0), back = 7.2, hits = [7.75, 8.2];
    if (t > back) { const hand = HAMR(t, hits);
      const P = stand(ch, '34', 1, { hands: [{ lx: 220, ly: 520, over: true, bow: .3 }, hand], held: [{ hand: 0, over: true, svg: BRK(0, t, -4) }, { hand: 1, over: true, svg: BM.hammer(HAMA(hand)) }], face: 'strain', blink: blink(t, 2), head: 10 }, breathe(t, 3));
      return { P, front: HITS(t, hits, 230, 430) }; }
    const look = t < 2.9 ? (t > 1.5 ? -1 : 1) : t < 4.0 ? -1 : t < 5.4 ? 1 : t < 6.3 ? (Math.floor(t * 3) % 2 ? 1 : -1) : -1;
    const hands = t > 6.3 && t < 7.0 ? shrug(1) : t > 5.9 && t < 6.3 ? [{ lx: -40, ly: 300, over: true, bow: .5 }, REST] : t > 2.9 && t < 4.0 ? [{ lx: -60, ly: 230, over: true, bow: .4 }, { lx: 60, ly: 230, over: true, bow: .4 }] : [{ lx: -120, ly: 520, bow: .7 }, { lx: 120, ly: 520, bow: .7 }];
    const P = stand(ch, '34', look, { hands, face: t > 6.3 ? 'awkward' : t > 5.9 ? 'k:happy' : t > 2.9 && t < 4.0 ? 'jawdrop' : 'k:open', blink: blink(t, 2), head: t > 5.9 && t < 6.3 ? 18 * abs(sin(t * 16)) : 0 }, breathe(t, 3));
    return { P, front: W_(t, 6.0, 'AH!', 0, -300, '#ffffff', -6, .5, 70) + (t > 6.9 ? FX.sweat ? '' : '' : '') }; },
};
// the voice was re-synthesised after the acting was keyed: warp scene time so every beat still lands on its word
const WARP = {"2": [[0.0, 0.0], [0.388, 0.316], [0.508, 0.516], [1.348, 1.596], [2.188, 2.016], [2.408, 2.216], [2.868, 2.696], [3.188, 2.976], [3.408, 3.176], [3.808, 3.576], [4.148, 3.896], [4.848, 4.556], [5.128, 4.876], [5.448, 5.196], [5.828, 5.556], [6.903, 6.589]], "3": [[0.0, 0.0], [0.325, 0.307], [0.365, 0.367], [0.485, 0.467], [1.065, 1.167], [2.145, 2.107], [2.285, 2.207], [2.425, 2.347], [2.705, 2.607], [2.865, 2.767], [3.205, 3.067], [3.385, 3.267], [3.645, 3.527], [4.005, 3.827], [4.385, 4.227], [5.093, 4.908]], "4": [[0.0, 0.0], [0.212, 0.159], [0.352, 0.359], [0.512, 0.539], [0.652, 0.679], [0.852, 0.879], [1.152, 1.159], [1.492, 1.579], [1.592, 1.659], [1.752, 1.859], [2.032, 2.139], [2.312, 2.459], [2.592, 2.719], [2.992, 3.139], [3.312, 3.459], [3.552, 3.739], [4.918, 5.092]], "5": [[0.0, 0.0], [0.014, 0.067], [0.614, 0.627], [0.834, 0.827], [1.394, 1.387], [2.057, 2.045]], "6": [[0.0, 0.0], [0.097, 0.122], [0.417, 0.442], [0.537, 0.562], [0.717, 0.782], [1.057, 1.082], [1.857, 1.902], [1.957, 2.022], [2.917, 2.982], [3.857, 3.782], [3.917, 3.982], [4.257, 4.282], [4.357, 4.382], [4.997, 5.082], [5.117, 5.182], [5.317, 5.382], [6.161, 6.23]], "7": [[0.0, 0.0], [0.476, 0.452], [0.676, 0.632], [1.356, 1.292], [2.096, 2.052], [2.296, 2.272], [2.576, 2.572], [2.856, 2.852], [3.356, 3.932], [3.856, 3.972], [3.996, 4.092], [4.836, 5.732], [5.536, 5.872], [5.696, 6.052], [5.836, 6.172], [6.076, 6.432], [6.336, 6.712], [7.31, 7.659]], "8": [[0.0, 0.0], [0.246, 0.273], [0.386, 0.413], [0.906, 0.973], [1.106, 1.233], [1.246, 1.393], [1.346, 1.533], [1.486, 1.653], [2.086, 2.153], [2.326, 2.433], [2.526, 2.613], [2.746, 2.853], [3.8, 3.905]], "9": [[0.0, 0.0], [0.366, 0.368], [0.466, 0.468], [0.606, 0.628], [0.846, 0.848], [1.266, 1.288], [1.486, 1.528], [1.806, 2.128], [2.246, 2.328], [2.586, 2.648], [2.806, 2.908], [2.926, 2.968], [3.106, 3.188], [3.986, 4.048], [4.126, 4.168], [4.286, 4.328], [4.426, 4.468], [4.746, 4.808], [4.906, 4.948], [5.146, 5.208], [5.346, 5.408], [5.946, 5.928], [8.466, 8.448]]};
for (const key of Object.keys(ACT)) { const pts = WARP[key.split(':')[0]]; if (!pts) continue; const f = ACT[key]; ACT[key] = (t, c) => f(tk(pts, t), c); }
export { ACT };
