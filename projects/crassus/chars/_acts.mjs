// THE MAN WHO BOUGHT BURNING HOUSES (Rome, Crassus): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Earl the fireman keeps trying to throw his bucket and the rich man keeps stopping him ("NOT YET!"); he finally throws it after the deal; at the end his bucket holds molten gold ("NOW?").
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


// ---- CRASSUS helpers
const FP = (c, n, def = [0, -600]) => { const p = pt(c, n, def); return [Math.max(-2400, Math.min(2400, p[0])), Math.max(-1320, Math.min(1080, p[1]))]; };
const FIRE = (c, names, t, s = 1, defs = []) => names.map((n, i) => { const [x, y] = FP(c, n, defs[i] || [600 + 300 * i, -800]); return CR.flames(x, y + 40, t + i * .7, s * (i % 2 ? .8 : 1)); }).join('');
const SMK = (c, n, t, s = 1, def = [600, -1000]) => { const [x, y] = FP(c, n, def); return CR.smoke(x, y, t, s); };
const STOP = (dir = 1) => ({ lx: dir * 330, ly: 250, over: true, bow: .15 });          // flat palm out: NOT YET!
const PAILH = (dir = 1) => ({ lx: dir * 150, ly: 470, over: true, bow: .4 });           // bucket held low, ready
// Earl's bucket swing: 0..1 wind-up (back), 1..2 forward throw; returns the bucket hand + the pail angle
const SWING = (u, dir = 1) => { if (u < 1) { const k = ease.out(clamp(u)); return [{ lx: dir * (150 - 330 * k), ly: 470 - 150 * k, over: true, bow: .3 }, -dir * 60 * k]; }
  const k = ease.out(clamp(u - 1)); return [{ lx: dir * (-180 + 520 * k), ly: 320 - 180 * k, over: true, bow: .2 }, dir * (-60 + 160 * k)]; };
const NOTYET = (t, t0, x = -200, y = -330) => W_(t, t0, 'NOT YET!', x, y, '#ff5a3a', -6, .9, 76);
const NOW_ = (t, t0, x = 0, y = -330) => W_(t, t0, 'NOW?', x, y, '#ffffff', 6, .7, 74);
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const PANIC = (t, sp = 15) => MILL(t, sp, 200);
const RUNX = (t, a, b, T) => a + (b - a) * (k => k * k * (3 - 2 * k))(clamp(t / T));

const ACT = {
  // 1. street, a block on fire. "In ancient Rome (.44), a rich man (1.24) ran up (1.70) to a burning house (2.40) with five hundred men (3.22), and they just stood there (4.78), watching (5.54) it burn (6.02)."
  // the owner (lady) flaps in panic in front of the burning block -> the rich man sprints in, skids to a stop, waves "500 MEN"; Earl winds up his bucket -> the rich man's palm shoots out: NOT YET!;
  // he folds his arms and watches, smiling; Earl watches with him, bucket dripping; the lady: WHAT?!
  '1:r01_hank': (t, c) => { const { ch } = c, inT = 1.45, arrive = 2.35, block = 4.2, fold = 4.75;
    if (t < inT) return { hide: true };
    if (t < arrive) { const P = walk(ch, t - inT, { T: .16, S: 70, dir: -1, x0: 393 * (arrive - inT) / .9 * .9 + 0, face: 'k:smirk', hands: PANIC(t, 18) });
      P.x = RUNX(t - inT, 400, 0, arrive - inT); return { P }; }
    const skid = t < arrive + .35, mob = t > 3.1 && t < 3.9, bl = t > block && t < fold + .1, arms = t > fold;
    const hands = skid ? [{ lx: -260, ly: 300, over: true, bow: .2 }, { lx: 200, ly: 240, over: true, bow: .2 }] : mob ? [{ lx: 260, ly: 110 + 20 * sin(t * 14), over: true, bow: .2 }, { lx: 120, ly: 440, over: true, bow: .4 }] :
      bl ? [STOP(-1), REST] : arms ? [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: bl ? 'k:angry' : arms ? (t > 5.5 ? 'delight' : 'k:smirk') : mob ? 'proud' : 'k:smirk', blink: blink(t, 2.3), rot: skid ? 10 * Math.exp(-(t - arrive) * 6) * cos((t - arrive) * 20) : 0,
      head: arms ? 6 * sin(t * 3) : 0 }, breathe(t, 3) + squash(t, arrive));
    return { P, front: W_(t, 3.15, '500 MEN!', 160, -360, '#ffd23a', 6, .9, 66) + NOTYET(t, block, -220, -330) + W_(t, 5.6, 'HMM, NICE.', 60, -330, '#ffffff', 6, .9, 54) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, wind = 3.75, block = 4.25, u = (t - wind) / .25;
    const winding = t > wind && t < block, stopped = t > block, droop = t > 5.0;
    const [hb, pa] = winding ? SWING(Math.min(1.4, u), 1) : [stopped ? { lx: 120 + (droop ? 0 : 60), ly: droop ? 500 : 280, over: true, bow: .4 } : PAILH(1), stopped ? (droop ? 10 : 40) : 0];
    const P = stand(ch, '34', 1, { hands: [t < 1.5 ? { lx: -120, ly: 440, over: true, bow: .5 } : REST, hb], held: [{ hand: 1, over: true, svg: CR.pail(pa, 1, .8) }],
      face: stopped ? (droop ? 'tired' : 'confused') : winding ? 'strain' : t > 1.7 ? 'k:happy' : 'scream', blink: blink(t, 2.1), rot: winding ? -8 : 0 }, breathe(t, 3) + preJump(t, wind));
    return { P, front: W_(t, 3.8, 'HUP!', 0, -330, '#ffffff', -6, .45, 60) + W_(t, 4.9, '...OK?', 60, -320, '#ffffff', 6, .9, 56) + (stopped && t < 4.7 ? FX2.drips(140, 300, t) : '') }; },
  '1:r01_lady': (t, c) => { const { ch } = c, wh = t > 5.3;
    const hands = wh ? [{ lx: -200, ly: 230, over: true, bow: .3 }, { lx: 200, ly: 230, over: true, bow: .3 }] : PANIC(t, 16);
    const P = stand(ch, '34', -1, { hands, face: wh ? 'jawdrop' : 'scream', blink: null, head: wh ? 0 : 8 * sin(t * 18), rot: wh ? 0 : 4 * sin(t * 9) }, breathe(t, 2) + (wh ? 0 : 20 * abs(sin(t * 9))));
    return { P, back: '', front: FIRE(c, ['win', 'house'], t, 1.1, [[-300, -900], [200, -1250]]) + SMK(c, 'roof', t, 1.1, [200, -1300]) + LABEL(t, .15, 'ANCIENT ROME', 0, -640, '#ffd23a', 2.0) +
      W_(t, .4, 'HELP!', -120, -340, '#ffffff', -8, 1.0, 76) + W_(t, 5.4, 'WHAT?!', 0, -340, '#ffffff', 6, 1.0, 76) }; },

  // 2. wide street. "Because Rome (.62) had no fire brigade (1.36), and its tall (2.68), cramped (3.32) apartment blocks (3.88) caught fire (4.58) all the time (5.32)."
  // Earl tries again -> NOPE (the rich man doesn't even look, just lifts a finger); the lady runs left and right; NO FIRE BRIGADE / FIRE! EVERY DAY
  '2:r02_hank': (t, c) => { const { ch } = c, nope = 1.45;
    const hands = t > nope && t < 2.4 ? [{ lx: -230, ly: 180, over: true, bow: .2 }, REST] : t > 3.2 ? [{ lx: 40, ly: 300, over: true, bow: .5 }, { lx: 150, ly: 320 + 10 * sin(t * 9), over: true, bow: .3 }] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const P = stand(ch, '34', -1, { hands, face: t > 3.2 ? 'sideeye' : 'k:smirk', blink: blink(t, 2.4), head: t > 3.2 ? -10 : 0 }, breathe(t, 3));
    return { P, front: W_(t, nope + .05, 'NOPE.', -200, -320, '#ff5a3a', -6, .9, 66) + W_(t, 3.5, '*polish*', 160, -260, '#ffffff', 6, 1.0, 46) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, wind = 1.0, stop = 1.45, u = (t - wind) / .22;
    const winding = t > wind && t < stop, sad = t > stop;
    const [hb, pa] = winding ? SWING(Math.min(1.3, u), 1) : [sad ? (t > 3.6 && t < 4.6 ? { lx: 100, ly: 160, over: true, bow: .3 } : PAILH(1)) : PAILH(1), 0];
    const P = stand(ch, '34', 1, { hands: [sad && t > 3.6 && t < 4.6 ? { lx: -60, ly: 280, over: true, bow: .5 } : REST, hb], held: [{ hand: 1, over: true, svg: CR.pail(pa, 1, .8) }], face: sad ? (t > 3.6 ? 'wail' : 'tired') : 'strain', blink: blink(t, 2) }, breathe(t, 3) + preJump(t, wind));
    return { P, front: NOW_(t, .55, 40, -330) + W_(t, 3.7, 'PLEASE!', 0, -330, '#ffffff', 6, .8, 60) }; },
  '2:r02_lady': (t, c) => { const { ch } = c, T = 1.3, ph = (t % (2 * T)) / T, d = ph < 1 ? 1 : -1, x = ph < 1 ? -260 + 520 * ph : 260 - 520 * (ph - 1);
    const P = walk(ch, t, { T: .14, S: 60, dir: d, x0: 0, face: 'scream', hands: PANIC(t, 18) }); P.x = x;
    return { P, front: FIRE(c, ['house', 'roof', 'win'], t, 1.3, [[400, -900], [400, -1300], [100, -800]]) + SMK(c, 'roof', t, 1.6, [400, -1300]) +
      LABEL(t, 1.3, 'NO FIRE BRIGADE', 0, -640, '#ffffff', 2.3) + LABEL(t, 4.25, 'FIRES EVERY DAY', 0, -640, '#ff7a3a', 1.7) }; },

  // 3. the offer. "So while the owner (.92) panicked (1.08), the rich man (1.84) made her an offer (2.88): sell me (3.56) your house (4.08), right now (4.64), for almost nothing (5.48)."
  // the lady panics -> the rich man glides in front of her and UNROLLS a contract (SALE); taps the ground for "right now"; holds up ONE coin; Earl tries again behind -> collar-yank
  '3:r03_hank': (t, c) => { const { ch } = c, unroll = 2.6, collar = 1.4, coin = 5.35;
    const yank = t > collar && t < collar + .6;
    const hands = yank ? [REST, { lx: 300, ly: 240, over: true, bow: .2 }] : t < unroll ? [{ lx: -40, ly: 380, over: true, bow: .6 }, REST] :
      t > coin ? [{ lx: -190, ly: 480, over: true, bow: .4 }, { lx: -200, ly: 150, over: true, bow: .2 }] : t > 4.55 && t < 5.2 ? [{ lx: -190, ly: 480, over: true, bow: .4 }, { lx: -320, ly: 560 + 40 * sin(t * 30), over: true, bow: .2 }] : [{ lx: -190, ly: 480, over: true, bow: .4 }, { lx: -60, ly: 400, over: true, bow: .5 }];
    const held = t > unroll ? [{ hand: 0, over: true, svg: CR.deed(-6, .7, 0, clamp((t - unroll) / .4)) }, ...(t > coin ? [{ hand: 1, over: true, svg: MP.coin(.6) }] : [])] : [];
    const P = stand(ch, '34', -1, { hands, held, face: yank ? 'k:angry' : t > 3.4 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4), head: t > coin ? 8 : 0 }, breathe(t, 3) + preJump(t, unroll) + squash(t, coin));
    return { P, shift: [yank ? 40 : 0, jump(t, unroll, .3, 50)], front: W_(t, collar + .05, 'NOT YET!', 260, -340, '#ff5a3a', 6, .8, 66) + W_(t, 3.6, 'SELL?', -160, -350, '#ffd23a', -6, .8, 70) +
      W_(t, 4.65, 'RIGHT NOW!', -150, -340, '#ffffff', -6, .7, 60) + W_(t, coin + .05, '1 COIN', -230, -330, '#ffd23a', -6, 1.0, 66) + (t > coin ? FX2.stars(-200, 60, t) : '') }; },
  '3:r03_earl': (t, c) => { const { ch } = c, wind = .9, yank = 1.4;
    const winding = t > wind && t < yank, pulled = t > yank && t < yank + .6;
    const [hb, pa] = winding ? SWING(Math.min(1.3, (t - wind) / .25), -1) : [PAILH(-1), 0];
    const P = stand(ch, '34', -1, { hands: [hb, pulled ? { lx: 200, ly: 250, over: true, bow: .3 } : REST], held: [{ hand: 0, over: true, svg: CR.pail(pa, 1, .8) }], face: pulled ? 'scream' : winding ? 'strain' : t > 3 ? 'sus' : 'k:happy', blink: blink(t, 2), rot: pulled ? 14 : 0 }, breathe(t, 3));
    return { P, shift: [pulled ? 120 * sin(PI * (t - yank) / .6) : 0, 0], front: NOW_(t, .5, 0, -330) + W_(t, yank + .05, 'GLK!', 100, -260, '#ffffff', 6, .5, 56) + FIRE(c, ['win', 'house'], t, 1.0, [[-500, -900], [-500, -1250]]) }; },
  '3:r03_lady': (t, c) => { const { ch } = c, read = t > 3.0;
    const hands = read ? [{ lx: 100, ly: 230, over: true, bow: .4 }, { lx: 40, ly: 300, over: true, bow: .5 }] : PANIC(t, 17);
    const P = stand(ch, '34', 1, { hands, face: t > 5.4 ? 'jawdrop' : read ? 'confused' : 'scream', blink: read ? blink(t, 2) : null, head: read ? 0 : 8 * sin(t * 18), rot: read ? 0 : 5 * sin(t * 10) }, breathe(t, 2) + (read ? 0 : 18 * abs(sin(t * 10))));
    return { P, front: W_(t, .6, 'AAAH!', 0, -340, '#ffffff', -8, .9, 70) + W_(t, 5.55, '1 COIN?!', 80, -340, '#ffffff', 6, .9, 64) }; },

  // 4. quote (mocker, +3): "Who (.07) buys (.37) a house (.75) that's on fire (1.33)?!"  the lady laughs in his face, slaps her knee; Earl laughs along -> one glare and he stops
  '4:r04_lady': (t, c) => { const { ch } = c, pt_ = t < .8;
    const hands = pt_ ? [point(1, 120), { lx: -60, ly: 470, over: true, bow: .5 }] : [{ lx: 60, ly: 600 + 40 * sin(t * 22), over: true, bow: .5 }, { lx: -40, ly: 330, over: true, bow: .5 }];
    const P = stand(ch, '34', 1, { hands, face: 'k:happy', blink: null, rot: pt_ ? -6 : 12 + 6 * sin(t * 20), head: 10 * sin(t * 18) }, breathe(t, 2) + 14 * abs(sin(t * 18)));
    return { P, front: W_(t, .1, 'HA HA HA!', -40, -350, '#ffffff', -8, 2.0, 66) + FIRE(c, ['win'], t, 1.0, [[300, -900]]) }; },
  '4:r04_hank': (t, c) => { const { ch } = c, glare = t > 1.2;
    const P = stand(ch, '34', -1, { hands: [{ lx: -170, ly: 480, over: true, bow: .4 }, { lx: -40, ly: 400 - (t > .6 && t < 1.0 ? 40 * abs(sin(t * 30)) : 0), over: true, bow: .5 }], held: [{ hand: 0, over: true, svg: CR.deed(-6, .7, 0, 1) }],
      face: glare ? 'k:angry' : 'sideeye', blink: null, head: glare ? -10 : 0 }, breathe(t, 3));
    return { P, front: W_(t, .65, 'tap tap', -200, -150, '#ffffff', -6, .5, 44) + (glare ? W_(t, 1.25, '...', 120, -330, '#ffffff', 6, .9, 70) : '') }; },
  '4:r04_earl': (t, c) => { const { ch } = c, stopL = t > 1.3;
    const P = stand(ch, '34', -1, { hands: [stopL ? { lx: -40, ly: 300, over: true, bow: .5 } : { lx: -60, ly: 560 + 30 * sin(t * 22), over: true, bow: .5 }, PAILH(1)], held: [{ hand: 1, over: true, svg: CR.pail(0, 1, .75) }],
      face: stopL ? 'awkward' : 'k:happy', blink: blink(t, 2), rot: stopL ? 0 : 8 * sin(t * 20) }, breathe(t, 3) + (stopL ? 0 : 12 * abs(sin(t * 18))));
    return { P, front: (stopL ? W_(t, 1.35, 'ahem', 0, -300, '#ffffff', 6, .8, 50) : W_(t, .2, 'HEH HEH', 0, -320, '#ffffff', 6, 1.0, 50)) }; },

  // 5. it spreads. "But the flames (.61) kept spreading (1.15), and with every house (2.11) that caught (2.85), his price (3.35) went down (3.83)."
  // the fire jumps to the next block; the rich man holds up a price board: M -> D -> C -> X (DING each time); the lady's eyes dart between the board and the flames; Earl: NOW? -> NOT YET!
  '5:r05_hank': (t, c) => { const { ch } = c, steps = [[0, 'M', '1000'], [2.1, 'D', '500'], [2.85, 'C', '100'], [3.4, 'X', '10']], cur = steps.filter(s => t >= s[0]).pop(), last = cur[0];
    const st = t > .9 && t < 1.6;
    const hands = st ? [STOP(1), { lx: -180, ly: 300, over: true, bow: .3 }] : [REST, { lx: -180, ly: 300 - (t - last < .15 ? 40 : 0), over: true, bow: .3 }];
    const P = stand(ch, '34', -1, { hands, held: [{ hand: 1, over: true, svg: CR.board(cur[1], cur[2], .8, (t - last) / .6) }], face: st ? 'k:angry' : t > 3.4 ? 'delight' : 'k:smirk', blink: blink(t, 2.3) }, breathe(t, 3) + squash(t, last));
    return { P, front: steps.slice(1).map(s => W_(t, s[0], 'DING!', -260, -480, '#ffd23a', -6, .4, 60)).join('') + W_(t, .95, 'NOT YET!', 220, -330, '#ff5a3a', 6, .7, 66) + LABEL(t, 3.4, 'PRICE: 10', 0, -640, '#ffd23a', 1.1) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, wind = .5;
    const winding = t > wind && t < .95;
    const [hb, pa] = winding ? SWING(Math.min(1.3, (t - wind) / .22), -1) : [PAILH(-1), 0];
    const P = stand(ch, '34', -1, { hands: [hb, t > 1.6 ? { lx: 40, ly: 290, over: true, bow: .5 } : REST], held: [{ hand: 0, over: true, svg: CR.pail(pa, 1, .8) }], face: t > 1.6 ? 'terrified' : winding ? 'strain' : 'sus', blink: blink(t, 2), rot: t > 1.6 ? 4 * sin(t * 20) : 0 }, breathe(t, 3));
    return { P, front: NOW_(t, .1, -40, -330) + (t > 1.6 ? FX.sweat(70, 100, t) : '') }; },
  '5:r05_lady': (t, c) => { const { ch } = c, look = Math.floor(t * 2.6) % 2;
    const hands = t > 3.4 ? [{ lx: -60, ly: 230, over: true, bow: .5 }, { lx: 60, ly: 230, over: true, bow: .5 }] : [{ lx: -40, ly: 300, over: true, bow: .5 }, { lx: 60, ly: 310, over: true, bow: .5 }];
    const P = stand(ch, '34', look ? 1 : -1, { hands, face: t > 3.4 ? 'wail' : 'terrified', blink: null, head: 6 * sin(t * 14) }, breathe(t, 2));
    return { P, front: FIRE(c, ['house', 'house2', 'win'], t, 1.25, [[600, -900], [-300, -900], [400, -800]]) + SMK(c, 'roof', t, 1.4, [500, -1300]) + W_(t, .7, 'IT SPREADS!', 0, -350, '#ff7a3a', -6, 1.0, 62) }; },

  // 6. the deal. "The second she signed (.82), his men (1.46) put the fire out (2.12), his builders (3.04) fixed it up (3.34), and he rented (4.32) it right back (4.90) to her (5.38)."
  // she signs (scribble + seal) -> he snatches the deed and points: NOW! -> Earl, overjoyed, finally hurls the bucket: SPLASH -> hammer: BANG BANG -> the rich man hands her a RENT tablet and holds out his palm; she drops a coin in it
  '6:r06_hank': (t, c) => { const { ch } = c, snatch = .95, go = 1.35, rent = 4.25, paid = 5.1;
    const hands = t < snatch ? [{ lx: 200, ly: 360, over: true, bow: .4 }, REST] : t < go + .6 ? [{ lx: -130, ly: 330, over: true, bow: .4 }, t > go ? point(-1, 140) : REST] :
      t > rent ? [{ lx: 260, ly: 330, over: true, bow: .3 }, { lx: 230, ly: 450, over: true, bow: .4 }] : [{ lx: -130, ly: 400, over: true, bow: .4 }, { lx: 60, ly: 380, over: true, bow: .8 }];
    const held = t < snatch ? [{ hand: 0, over: true, svg: CR.deed(10, .75, clamp((t - .3) / .5), 1) }] : t > rent ? (t < paid ? [{ hand: 0, over: true, svg: CR.tablet('RENT', .7) }] : [{ hand: 1, over: true, svg: MP.coin(.5) }]) : [{ hand: 0, over: true, svg: CR.deed(-10, .75, 1, 1) }];
    const P = stand(ch, '34', t > rent ? 1 : -1, { hands, held, face: t > paid ? 'delight' : t > go ? 'k:smirk' : 'proud', blink: blink(t, 2.4) }, breathe(t, 3) + preJump(t, snatch) + squash(t, paid));
    return { P, shift: [0, jump(t, snatch, .3, 60)], front: W_(t, go + .02, 'NOW!', -220, -340, '#7ad84a', -6, .8, 80) + W_(t, 4.35, 'RENT!', 220, -340, '#ffd23a', 6, .9, 66) + W_(t, paid, 'CLINK!', 260, -200, '#ffd23a', 6, .5, 56) + (t > paid ? FX2.stars(200, 0, t) : '') }; },
  '6:r06_earl': (t, c) => { const { ch } = c, wind = 1.55, out = 2.15, ham = 2.95;
    const u = (t - wind) / .28, swinging = t > wind && t < out + .3;
    let hb, pa = 0, held;
    if (t < wind) { hb = PAILH(1); held = [{ hand: 1, over: true, svg: CR.pail(0, 1, .8) }]; }
    else if (swinging) { [hb, pa] = SWING(Math.min(2, u), 1); held = [{ hand: 1, over: true, svg: CR.pail(pa, u < 1.7 ? 1 : 0, .8) }]; }
    else if (t < ham) { hb = up2(140)[1]; held = [{ hand: 1, over: true, svg: CR.pail(30, 0, .8) }]; }
    else { const bang = ((t - ham) * 4) % 1; hb = { lx: 220, ly: 140 + 200 * ease.in(clamp(bang * 1.6)), over: true, bow: .3 }; held = [{ hand: 1, over: true, svg: CR.hammer(70 * ease.in(clamp(bang * 1.6)) - 20, .8) }]; }
    const happy = t > wind;
    const P = stand(ch, '34', 1, { hands: [t > out && t < ham ? up2(140)[0] : REST, hb], held, face: happy ? (t > ham ? 'proud' : 'delight') : 'starstruck', blink: blink(t, 2), rot: swinging ? -6 : 0 },
      breathe(t, 3) + (t > out && t < ham ? -30 * abs(sin((t - out) * 9)) : 0));
    const bangs = t > ham && t < 4.1 ? [0, 1, 2, 3].map(i => W_(t, ham + i * .25 + .12, 'BANG!', 360 + 30 * i, -100 - 40 * i, '#ffffff', 6 - 4 * i, .25, 52)).join('') : '';
    return { P, front: W_(t, .9, 'NOW?!', 0, -340, '#ffffff', 6, .5, 70) + CR.throwW(300, 140, (t - out + .3) / .45, 1, 0, 700, 480) + W_(t, out + .2, 'SPLASH!', 520, -320, '#8fd0f6', -8, .8, 80) +
      W_(t, out + .4, 'YESSS!', -60, -380, '#7ad84a', -6, .8, 62) + bangs + SMK(c, 'house', t, .9, [500, -1000]) }; },
  '6:r06_lady': (t, c) => { const { ch } = c, sign = t > .25 && t < .9, pay = t > 4.9 && t < 5.3;
    const hands = sign ? [{ lx: -150, ly: 380 + 20 * sin(t * 30), over: true, bow: .4 }, REST] : pay ? [{ lx: -230, ly: 420, over: true, bow: .3 }, REST] : t > 4.3 ? [{ lx: -100, ly: 300, over: true, bow: .5 }, REST] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, held: sign ? [{ hand: 0, over: true, svg: DN.pencil(-30, .7) }] : pay ? [{ hand: 0, over: true, svg: MP.coin(.5) }] : [], face: t > 5.2 ? 'deadInside' : t > 4.3 ? 'jawdrop' : t > 2.2 ? 'k:happy' : 'awkward', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, .35, 'scribble', -140, -260, '#ffffff', -6, .6, 44) + W_(t, 5.4, 'MY HOUSE...', 0, -330, '#ffffff', 6, .6, 52) + LABEL(t, .9, 'SOLD!', 0, -640, '#7ad84a', 1.2) + LABEL(t, 4.4, 'NOW RENTING', 0, -640, '#ffd23a', 1.5) }; },

  // 7. the villa. "He did this (.49) again (.67) and again (1.25), until he owned (2.35) a huge chunk (2.87) of the city (3.61)."
  // Earl runs in with deeds + keys, dumps them, runs out, runs in again (AGAIN!); the rich man stamps houses on his map of ROMA, the blocks turn gold; he lifts the map: HALF OF ROME
  '7:r07_hank': (t, c) => { const { ch } = c, stamps = [.6, 1.2, 1.8, 2.3, 2.7], n = Math.round(24 * clamp(t / 3.0)), lift = t > 3.0, st = stamps.find(q => t > q - .1 && t < q + .08);
    const hands = lift ? up2(140) : [{ lx: 140, ly: 480, over: true, bow: .4 }, { lx: 240, ly: st ? 480 : 360, over: true, bow: .3 }];
    const held = lift ? [{ hand: 0, over: true, svg: CR.map(24 + Math.round(10 * clamp((t - 3) / .6)), .75, 0, t) }] : [{ hand: 0, over: true, svg: CR.map(n, .55, -8, t) }, { hand: 1, over: true, svg: P_.stamp(0) }];
    const P = stand(ch, '34', 1, { hands, held, face: lift ? 'delight' : 'k:smirk', blink: blink(t, 2.2), head: lift ? -8 : 10 }, breathe(t, 3) + preJump(t, 3.0));
    return { P, shift: [0, jump(t, 3.0, .35, 70)], front: stamps.map(q => W_(t, q, 'STAMP!', 260, -150, '#b8302a', -6, .3, 50)).join('') + LABEL(t, 2.75, 'A HUGE CHUNK OF ROME', 0, -640, '#ffd23a', 1.5) + (lift ? CR.coinRain(0, -500, t, 1, 8, 900) : '') }; },
  '7:r07_earl': (t, c) => { const { ch } = c, T = 1.0, ph = (t % T) / T, run = Math.floor(t / T);
    const into = ph < .5, x = into ? RUNX(ph, 420, 100, .5) : RUNX(ph - .5, 100, 420, .5), dir = into ? -1 : 1;
    if (t > 3.0) { const P = stand(ch, '34', -1, { x: 150, hands: [{ lx: -150, ly: 300, over: true, bow: .4 }, { lx: 40, ly: 470 + 20 * sin(t * 10), over: true, bow: .5 }], face: 'tired', blink: null, rot: 6 }, breathe(t, 1.2) + 10 * abs(sin(t * 8)));
      return { P, front: CR.keys(9, 1.0, 10)(-120, 960) + FX.sweat(220, 100, t) + W_(t, 3.1, 'PHEW', 200, -320, '#ffffff', 6, .9, 56) }; }
    const P = walk(ch, t, { T: .12, S: 50, dir, x0: 0, face: into ? 'k:happy' : 'scream', hands: into ? [{ lx: -150, ly: 400, over: true, bow: .4 }, { lx: -60, ly: 420, over: true, bow: .4 }] : PANIC(t, 20),
      held: into ? [{ hand: 0, over: true, svg: (x_, y_) => CR.deed(10, .5, 1, 1)(x_ + 30, y_) + CR.keys(3, .7, 0)(x_ - 40, y_ + 60) }] : [] }); P.x = x;
    const pile = Math.min(run, 3);
    return { P, front: CR.keys(2 + pile * 2, 1.0, 10)(-120, 960) + W_(t, .62, 'AGAIN!', 300, -330, '#ffffff', 6, .5, 60) + W_(t, 1.22, 'AND AGAIN!', 300, -330, '#ffffff', -6, .6, 60) }; },

  // 8. the name. "You see (.39), his name was (.93) Marcus Crassus (1.37), the richest man (2.53) in all of Roman history (3.79)."
  // "you see" shrug; the name drops in gold; he throws coins up like confetti; Earl, starstruck, holds a giant coin
  '8:r08_hank': (t, c) => { const { ch } = c, see = t < .9, toss = t > 2.4;
    const hands = see ? shrug(1) : toss ? [{ lx: -150, ly: 120 + 60 * abs(sin(t * 7)), over: true, bow: .2 }, { lx: 150, ly: 120 + 60 * abs(cos(t * 7)), over: true, bow: .2 }] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const P = stand(ch, '34', 1, { hands, face: see ? 'k:smirk' : toss ? 'delight' : 'proud', blink: blink(t, 2.2), head: toss ? -10 : 0 }, breathe(t, 3) + (toss ? 16 * abs(sin(t * 7)) : 0));
    return { P, front: LABEL(t, 1.35, 'MARCUS CRASSUS', 0, -640, '#ffd23a', 2.4) + (toss ? CR.coinRain(0, -700, t, 1, 12, 1000) + LABEL(t, 3.75, 'RICHEST ROMAN EVER', 0, -640, '#ffffff', 1.3) : '') + W_(t, .1, 'YOU SEE...', -100, -340, '#ffffff', -6, .8, 54) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, wow = t > 1.4;
    const P = stand(ch, '34', -1, { hands: [{ lx: -110, ly: 330, over: true, bow: .4 }, { lx: 110, ly: 330, over: true, bow: .4 }], held: [{ hand: 0, over: true, svg: (x, y) => MP.coin(1.6)(x + 110, y - 30) }], face: wow ? 'starstruck' : 'k:happy', blink: wow ? null : blink(t, 2), head: wow ? 6 * sin(t * 6) : 0 }, breathe(t, 3) + jump(t, 1.45, .35, 60));
    return { P, front: W_(t, 1.5, 'WOOOW', 0, -340, '#ffd23a', 6, 1.0, 62) + (wow ? FX2.stars(0, -160, t) : '') }; },

  // 9. the end. "And legend says (.46), when he died (1.68) in battle (2.06), his enemies (2.66) poured (2.96) molten gold (3.26) down his throat (4.46), because he never (5.56) had enough (5.96)."
  // the general (armour) poses bravely -> arrows THUNK around him; Earl walks in with a bucket of glowing gold: NOW? (gag callback) -> he tips it over the general's head: GLUG; the general is coated gold, and on "enough"
  // he holds out his cup: MORE! (then a last look to camera)
  '9:r09_hank': (t, c) => { const { ch } = c, arrows = [1.55, 1.75, 1.95], pour = 3.0, golden = t > 3.3, more = t > 5.5;
    const hands = t < 1.5 ? [{ lx: -60, ly: 470, over: true, bow: .5 }, { lx: 240, ly: 140, over: true, bow: .2 }] : t < pour ? [{ lx: -200, ly: 220, over: true, bow: .3 }, { lx: 200, ly: 220, over: true, bow: .3 }] :
      more ? [{ lx: -60, ly: 470, bow: .6 }, { lx: 280, ly: 300, over: true, bow: .2 }] : [{ lx: -80, ly: 520, bow: .6 }, { lx: 80, ly: 520, bow: .6 }];
    const P = stand(ch, '34', 1, { hands, held: more ? [{ hand: 1, over: true, svg: PM.tin(0, false) }] : [], face: more ? 'heartEyes' : golden ? 'deadInside' : t > 1.5 ? 'terrified' : 'proud', blink: golden ? null : blink(t, 2.3),
      rot: t > 1.5 && t < pour ? 4 * sin(t * 30) : 0 }, breathe(t, 3) + squash(t, pour + .2));
    const arr = arrows.map((q, i) => t > q ? CR.arrow([-260, 300, 120][i], [980, 960, 1000][i], [70, 110, 85][i], .9) + W_(t, q, 'THUNK!', [-260, 300, 120][i], 700, '#ffffff', 6, .35, 46) : '').join('');
    return { P, front: arr + (golden ? CR.goldDrip(0, -60, (t - 3.2) / .8, t) : '') + LABEL(t, .4, 'LEGEND SAYS...', 0, -640, '#ffffff', 1.6) + W_(t, 1.0, 'FOR ROME!', 80, -360, '#ffffff', 6, .5, 60) +
      W_(t, 3.45, 'GLUG!', -200, -300, '#ffd23a', -6, .8, 76) + (more ? W_(t, 5.55, 'MORE!', 220, -360, '#ffd23a', 6, 1.6, 84) + FX7.hearts(0, -300, t, 3) : '') }; },
  '9:r09_earl': (t, c) => { const { ch } = c, inT = 2.2, stop = 2.75, pour = 3.0;
    if (t < inT) return { hide: true };
    if (t < stop) { const P = walk(ch, t - inT, { T: .2, S: 50, dir: -1, x0: 0, face: 'k:happy', hands: [{ lx: -150, ly: 400, over: true, bow: .4 }, REST], held: [{ hand: 0, over: true, svg: CR.pail(0, 2, .85, t) }] }); P.x = RUNX(t - inT, 500, 0, stop - inT); return { P }; }
    const tip = t > pour && t < 4.5, after = t > 4.5;
    const hb = tip ? { lx: -230, ly: -60, over: true, bow: .2 } : after ? REST : { lx: -150, ly: 400, over: true, bow: .4 };
    const P = stand(ch, '34', -1, { hands: [hb, tip ? { lx: -120, ly: 0, over: true, bow: .2 } : after ? (t > 5.6 ? shrug(1)[1] : REST) : REST], held: after ? [] : [{ hand: 0, over: true, svg: CR.pail(tip ? -150 : 0, 2, .85, t) }],
      face: tip ? 'k:happy' : after ? (t > 5.6 ? 'awkward' : 'k:smirk') : 'k:happy', blink: blink(t, 2), rot: tip ? -8 : 0 }, breathe(t, 3) + (tip ? -40 : 0));
    return { P, front: NOW_(t, 2.8, 0, -360) + (tip ? CR.pour(-330, -120, t, 300, 1) : '') + (after && t > 5.6 ? W_(t, 5.7, 'NOW? MORE?', 0, -330, '#ffffff', 6, 1.2, 50) : '') }; },
};
export { ACT };
