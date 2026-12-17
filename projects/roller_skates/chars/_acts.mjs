// WHO INVENTED ROLLER SKATES: per-second acting (t = scene-local). MORE ACTION: every shot has something physical going on.
// running gag: Earl can never stop on skates - he crashes into something in every era (pole, clock, mirror, rink floor, pole again).
const appear = (t, t0, T = .45) => (t - t0) / T;
const thumb = { lx: 150, ly: 360, over: true, bow: .4 };
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const palm = (dir = 1, y = 420) => ({ lx: dir * 250, ly: y, over: true, bow: .2 });
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a', T = 2.6) => t > t0 && t < t0 + T ? FX2.label(x, y, s, 110, (t - t0) / .3, col) : '';
const W_ = (t, t0, s, x, y, col = '#ffffff', a = -6, T = 1.0, sz = 90) => t > t0 && t < t0 + T ? FX6.word(x, y, s, appear(t, t0, .2), sz, col, a) : '';
const LOL = [{ lx: -60, ly: 560, over: true, bow: .6 }, { lx: 70, ly: 560, over: true, bow: .6 }];
const fallK = (t, t0, T = .3) => clamp((t - t0) / T);
// fallen flat on the back after a crash: rotate about the feet, k = 0..1
const FALL = (ch, kind, view, dir, k, o = {}) => { const P = kind ? SKF(ch, kind, view, dir, { ...o, rot: -dir * 82 * ease.out(k) }, -40 * k) : stand(ch, view, dir, { ...o, rot: -dir * 82 * ease.out(k) }, -40 * k); return P; };
const SKATE = (P, kind, t, sp = 1) => SKATES(P, kind, t * 900 * sp);
const glide = (t, a = 8) => a * sin(t * 7);
// NATURAL MOTION (user: "естественные движения"): anticipation -> action -> follow-through, no pose pops
// fall: tip the other way + arms fly up (.14s) -> gravity (ease in) -> impact bounce -> settle
const fallRot = (t, t0, dir, T = .4) => { const u = t - t0;
  if (u < 0) return 0; if (u < .14) return dir * 9 * sin(PI * u / .14);
  if (u < .14 + T) return -dir * 82 * ease.in((u - .14) / T);
  const v = u - .14 - T; return -dir * (82 - 8 * Math.exp(-v * 7) * abs(sin(v * 17))); };
const fallBounce = (t, t0, T = .4) => { const v = t - t0 - .14 - T; return v > 0 ? -36 * Math.exp(-v * 8) * abs(sin(v * 16)) : 0; };
const FALLN = (ch, kind, view, dir, t, t0, o = {}) => { const r = fallRot(t, t0, dir), k = clamp(abs(r) / 82), u = t - t0;
  const hands = u < .55 ? MILL(t, 22, 200) : up2(200 - 30 * k), face = u < .55 ? 'scream' : 'ko';
  const oo = { hands, face, blink: null, ...o, rot: r }, dy = -40 * k + fallBounce(t, t0);
  return kind ? SKF(ch, kind, view, dir, oo, dy) : stand(ch, view, dir, oo, dy); };
// impact squash (body squashes down then springs back)
const squash = (t, t0) => { const u = t - t0; return u > 0 && u < .25 ? 40 * sin(PI * u / .25) * Math.exp(-u * 6) : 0; };
// crouch before a jump (anticipation)
const preJump = (t, t0) => t > t0 - .14 && t < t0 ? 34 * sin(PI * (t - t0 + .14) / .14) : 0;
// skating strides: one foot glides, the other pushes back + lifts, alternating
const STRIDE = (t, dir = 1, T = .75, amp = 90) => { const ph = (t / T) % 1, push = u => ({ dx: -dir * amp * sin(PI * u), lift: 34 * Math.max(0, sin(PI * clamp((u - .3) / .7))) });
  const A = push(ph < .5 ? ph * 2 : 0), B = push(ph >= .5 ? (ph - .5) * 2 : 0);
  return [{ x: -22 + A.dx, lift: A.lift }, { x: 22 + B.dx, lift: B.lift }]; };
const strideBob = (t, T = .75) => 8 * abs(sin(2 * PI * t / T));
// a hand moving smoothly through keys [[t, [wx, wy]], ...] (world rig coords)
const HK = (t, keys, o = {}) => { const [wx, wy] = tk(keys, t); return { wx, wy, over: true, bow: .35, ...o }; };

const ACT = {
  // 1. street. "This guy (.2) is flying (.7) down the street (1.38) on roller skates (1.96), and he has no idea (3.14) how to stop (3.8)."
  '1:r01_earl': (t, c) => { const { ch } = c, pole = (pt(c, 'light') || [-700, 0])[0] + 70, hit = 3.85,
      x = t < hit ? tk([[0, 650], [1.1, 150], [2.0, -150], [2.8, 120], [hit, pole]], t) : pole, panic = t > 2.6;
    const P = t < hit ? SKF(ch, 'inline', 'side', -1, { hands: MILL(t, panic ? 18 : 12), face: panic ? 'scream' : 'terrified', blink: null, rot: 6 * sin(t * 5), head: 6 * sin(t * 9), feet: t < 1.8 ? STRIDE(t, -1, .6, 70) : undefined }, glide(t, 6) + (t < 1.8 ? strideBob(t, .6) : 0))
      : FALLN(ch, 'inline', 'side', -1, t, hit, { head: -10 });
    return { P, shift: [x + (t > hit ? 60 * ease.out(clamp((t - hit) / .3)) : 0), squash(t, hit)], front: SKATE(P, 'inline', t, t < hit ? 1 : 0) + (t < hit ? SPEEDS(-1, t) : '') + W_(t, .5, 'WHEEE?!', 40, -260, '#ffd23a', -8, .9, 96) +
      W_(t, 2.85, 'HOW DO I STOP?!', 0, -260, '#ffffff', 4, 1.0, 66) + W_(t, hit, 'BONK!', -60, -160, '#ff5a2a', -10, .9, 130) + (t > hit + .6 ? FX2.stars(260, 900, t) : '') }; },
  // Hank walks along sipping coffee -> Earl whooshes past -> spin + cup flies -> watches -> facepalm
  '1:r01_hank': (t, c) => { const { ch } = c, hitT = .95, spin = t > hitT && t < 1.6, fp = t > 4.0;
    if (t < hitT) { const sip = t > .25 && t < .7;
      return { P: walk(ch, t, { T: .32, S: 40, dir: -1, x0: 120, view: '34', hands: [REST, sip ? toMouth(-1, -20) : { lx: -150, ly: 430, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: RS.cup(.8, sip ? -40 : 0) }], face: sip ? 'k:happy' : 'k:standard' }) }; }
    const X = 120 - 40 / .32 * hitT, look = t > 1.6 && t < 4.0;
    const P = stand(ch, spin ? 'back' : look ? '34' : 'front', spin ? 1 : -1, { x: X, hands: fp ? [facepalm, REST] : spin ? up2(140) : look ? [REST, point(-1, 200)] : [REST, REST], face: fp ? 'tired' : spin ? 'jawdrop' : 'sideeye',
      blink: spin ? null : blink(t, 2), rot: spin ? 14 * sin((t - hitT) * 22) * Math.exp(-(t - hitT) * 3) : 0, head: look ? -8 : 0 }, breathe(t, 3) + preJump(t, hitT + .02));
    const u = t - hitT;
    return { P, shift: [0, jump(t, hitT + .02, .4, 150)], front: (u < 1.3 ? RS.cup(.8, u * 700)(X + 200 + 500 * u, 300 - 900 * u + 1600 * u * u) : '') + W_(t, 1.0, 'HEY!', X + 100, -240, '#ffffff', 6, .8, 90) }; },

  // 2. Georgian workshop. "The very first skates (.94) were built (1.48) by an inventor in London (2.62), and the wheels (3.38) were all in one line (4.36)."
  // Earl hammers the skate onto his RAISED foot, puts the foot down, wobbles, rolls away, crashes into the clock; a spare skate flies off the bench -> Hank catches it
  '2:r02_earl': (t, c) => { const { ch } = c, clock = (pt(c, 'clock') || [-800, 0])[0] + 90, ham = t < 1.15, roll = t >= 1.15 && t < 2.95, hit = t >= 2.95,
      x = ham ? 0 : roll ? tk([[1.15, 0], [1.7, 380], [2.3, 150], [2.95, clock]], t) : clock + 40 * ease.out(clamp((t - 2.95) * 4));
    const bang = ham ? abs(sin(t * 9)) : 0, footUp = tk([[0, 170], [.95, 170], [1.15, 0]], t);
    const P = ham ? SKF(ch, 'merlin', 'front', 1, { hands: [{ wx: 70, wy: 760 - footUp - 260 * bang, over: true, bow: .3 }, { wx: 60, wy: 900 - footUp, over: true, bow: .5 }], held: [{ hand: 0, over: true, svg: RS.hammer(-60 + 70 * bang) }], feet: [{ x: -40 }, { x: 38, lift: footUp }], face: 'strain', head: 14, blink: blink(t, 1.8) }, breathe(t, 3))
      : roll ? SKF(ch, 'merlin', 'side', x > 200 && t < 2.0 ? 1 : -1, { hands: MILL(t, 14), face: 'terrified', blink: null, rot: 10 * sin(t * 7) }, glide(t, 6))
        : SKF(ch, 'merlin', 'front', 1, { hands: t < 3.3 ? up2(150) : [REST, REST], face: 'ko', blink: null, rot: 6 * sin(t * 6) * Math.exp(-(t - 2.95) * 1.5) }, squash(t, 2.95));
    return { P, shift: [x, 0], front: SKATE(P, 'merlin', t, roll ? 1 : 0) + FX9.fall(160, 300, t, 1.15, RS.hammer(30 + 600 * Math.max(0, t - 1.15))) + W_(t, .15, 'BANG!', -150, -230, '#ffffff', -6, .4, 70) + W_(t, .7, 'BANG!', 150, -230, '#ffffff', 6, .4, 70) +
      W_(t, 1.3, 'UH OH', 0, -260, '#ffffff', 6, .8, 70) + W_(t, 2.95, 'BONG!', -120, -280, '#ffd23a', -8, 1.0, 120) + (hit ? FX2.stars(0, -60, t) : '') + LABEL(t, 2.4, 'LONDON, 1760s', 0, -720, '#7ad84a', 2.0) }; },
  '2:r02_hank': (t, c) => { const { ch } = c, dodge = t > 1.6 && t < 2.3, catchT = 3.35, fly = t > 3.0 && t < catchT, hold = t >= catchT, show = t > 3.6;
    const u = clamp((t - 3.0) / (catchT - 3.0)), sx = -900 + 750 * u, sy = 300 - 700 * u + 650 * u * u;       // the spare skate's arc into Hank's hand
    const hand0 = fly || (hold && !show) ? HK(t, [[3.0, [-200, 500]], [catchT, [-150, 250]], [3.6, [-170, 300]]]) : show ? HK(t, [[3.6, [-170, 300]], [3.9, [-260, 120]]], { bow: .2 }) : dodge ? up2(120)[0] : REST;
    return { P: stand(ch, dodge ? 'front' : 'front', -1, { hands: [hand0, dodge ? up2(120)[1] : REST], held: hold ? [{ hand: 0, over: true, svg: RS.skate('merlin', 1.6, show ? 0 : 40) }] : [],
      face: dodge ? 'terrified' : hold ? (show ? 'proud' : 'jawdrop') : fly ? 'k:open' : 'k:standard', head: fly ? -10 : 0, blink: dodge || fly ? null : blink(t, 2) }, breathe(t, 3) + preJump(t, 1.62)),
      shift: [0, jump(t, 1.62, .45, 170)], front: (fly ? RS.skate('merlin', 1.6, 720 * u)(sx, sy) : '') + W_(t, catchT, 'CATCH!', 0, -260, '#ffffff', 6, .5, 70) + W_(t, 3.7, 'ONE LINE!', -200, -330, '#ffd23a', -6, 1.4, 86) + (show ? FX9.arrow(-300, -100, t, appear(t, 3.7)) : '') }; },

  // 3. ballroom. "So he showed them off (1.0) at a fancy party (1.7), rolling in (2.46) while playing the violin (3.56)."
  // Hank + lady dance a minuet (real steps, a turn, a bow) -> Earl rolls in fiddling -> both crouch + leap aside
  '3:r03_hank': (t, c) => { const { ch } = c, dance = t < 2.6, spin = t > 2.75 && t < 3.6, ph = t * 1.4;
    const P = dance ? walk(ch, t, { T: .36, S: 22, dir: sin(ph) > 0 ? 1 : -1, x0: 60 * sin(ph), view: '34', hands: [{ lx: 220, ly: 200 + 40 * sin(t * 4), over: true, bow: .3 }, REST], face: t > 2.1 ? 'k:open' : 'proud' })
      : stand(ch, 'front', 1, { x: -80, hands: up2(110), face: 'scream', blink: null, rot: spin ? 25 * sin((t - 2.75) * 18) * Math.exp(-(t - 2.75) * 2) : 0 }, preJump(t, 2.75));
    if (dance) P.x = 60 * sin(ph);
    return { P, shift: [0, jump(t, 2.75, .5, 160)], front: LABEL(t, 1.4, 'FANCY PARTY, 1760s', 0, -720, '#ffd23a', 1.4) + (t > 3.0 && t < 3.8 ? FX2.stars(-80, -40, t) : '') }; },
  '3:r03_lady': (t, c) => { const { ch } = c, dance = t < 3.0, ph = t * 1.4 + PI;
    const P = dance ? walk(ch, t, { T: .36, S: 22, dir: sin(ph) > 0 ? 1 : -1, x0: 0, view: '34', hands: [{ lx: -220, ly: 200 + 40 * sin(t * 4 + 1), over: true, bow: .3 }, REST], face: t > 2.4 ? 'k:open' : 'flirty' })
      : stand(ch, 'front', -1, { x: 120, hands: up2(100), face: 'scream', blink: null }, preJump(t, 3.15));
    if (dance) P.x = 60 * sin(ph);
    return { P, shift: [0, jump(t, 3.15, .5, 200)], front: W_(t, 3.2, 'EEK!', 120, -260, '#ffffff', 8, .9, 96) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, on = t > 2.15, x = tk([[2.15, -1300], [4.4, 1000]], t), saw = sin(t * 16);
    const P = SKF(ch, 'merlin', 'side', 1, { hands: [{ lx: 150, ly: 250, over: true, bow: .4 }, { lx: 40 + 120 * saw, ly: 300, over: true, bow: .3 }], held: [{ hand: 0, over: true, svg: RS.violin(.9, -60) }, { hand: 1, over: true, svg: RS.bow(70 + 10 * saw) }],
      face: 'k:happy', blink: blink(t, 1.6), rot: 8 + 3 * sin(t * 5), head: 5 * sin(t * 8), feet: STRIDE(t, 1, .7, 60) }, glide(t, 5) + strideBob(t, .7));
    return { P, hide: !on, shift: [on ? x : -3000, 0], front: on ? SKATE(P, 'merlin', t) + NOTES(150, 120, t) + SPEEDS(1, t) + W_(t, 2.3, 'TA-DAAA!', 0, -260, '#ffd23a', -6, 1.0, 92) : '' }; },

  // 4. ballroom, the mirror. "But he couldn't steer (.76), and he smashed (1.46) right into a giant mirror (2.74)."
  // tries to steer (leans, arms out) -> impact squash -> staggers back 3 wobbly steps -> topples
  '4:r04_earl': (t, c) => { const { ch } = c, hit = 1.46, back = clamp((t - hit - .1) / .4), saw = sin(t * 26),
      x = t < hit ? tk([[0, -1900], [.7, -1100], [1.1, -500], [hit, 0]], t) : -220 * ease.out(back);
    const P = t < hit ? SKF(ch, 'merlin', 'side', 1, { hands: [{ lx: 150, ly: 250, over: true, bow: .4 }, { lx: 40 + 140 * saw, ly: 300, over: true, bow: .3 }], held: [{ hand: 0, over: true, svg: RS.violin(.9, -60) }, { hand: 1, over: true, svg: RS.bow(70 + 14 * saw) }],
        face: t > .6 ? 'scream' : 'terrified', blink: null, rot: t > .5 ? 18 * sin(t * 9) : 6 }, glide(t, 8))
      : t < hit + .5 ? SKF(ch, 'merlin', 'front', 1, { hands: up2(60 + 80 * back), face: 'ko', blink: null, rot: -10 * sin(back * PI * 3), feet: [{ x: -40, lift: 30 * abs(sin(back * PI * 3)) }, { x: 38, lift: 30 * abs(cos(back * PI * 3)) }] }, squash(t, hit))
        : FALLN(ch, 'merlin', 'side', -1, t, hit + .5, { face: 'ko' });
    return { P, shift: [x, 0], back: CRACK(0, 300, (t - hit) / .5, 1.4), front: SKATE(P, 'merlin', t, t < hit ? 1 : 0) + (t < hit ? SPEEDS(1, t) : '') + W_(t, .6, 'NO STEERING!', -120, -270, '#ffffff', 6, .8, 64) +
      W_(t, hit, 'CRASH!!', 0, -330, '#ff5a2a', -8, 1.6, 170) + SHARDS(0, 200, t, hit, 16, 1.2) + (t > hit + .5 ? FX9.fall(-150, 300, t, hit + .5, RS.violin(.9, 200 * (t - hit))) : '') + (t > hit + 1.1 ? FX2.stars(260, 900, t) : '') }; },
  '4:r04_hank': (t, c) => { const { ch } = c, yell = t > .3 && t < 1.4, cover = t >= 1.4 && t < 2.3, run = t > .3 && t < .6;
    const P = run ? walk(ch, t - .3, { T: .2, S: 60, dir: 1, x0: 0, view: '34', hands: up2(140), face: 'scream', blink: null })
      : stand(ch, 'front', 1, { x: t >= .6 ? 60 / .2 * .3 : 0, hands: yell ? up2(140) : cover ? [{ lx: -30, ly: 180, over: true, bow: .5 }, { lx: 40, ly: 180, over: true, bow: .5 }] : [palm(-1, 420), palm(1, 420)], face: yell ? 'scream' : cover ? 'terrified' : 'jawdrop', blink: null }, breathe(t, 3));
    return { P, shift: [0, jump(t, 1.46, .3, 90)], front: W_(t, .35, 'STOP!!', 0, -280, '#ff3a3a', -6, 1.0, 110) }; },

  // 5. [HANK, smug] "Nice entrance (.62), genius! (.94)" - steps toward Earl, treads on the loose wheel, foot shoots out, falls
  '5:r05_hank': (t, c) => { const { ch } = c, A = Math.floor(t * 3) % 2, stepT = 1.0, slipT = 1.3, X = -2 * 40;
    const P = t < stepT ? stand(ch, '34', -1, { hands: [{ lx: -40 + 40 * A, ly: 420, over: true, bow: .4 }, { lx: 40 - 40 * A, ly: 420, over: true, bow: .4 }], face: 'k:smirk', head: 4 * sin(t * 6), blink: blink(t, 1.8) }, breathe(t, 3))
      : t < slipT ? walk(ch, t - stepT, { T: .3, S: 40, dir: -1, x0: 0, view: '34', hands: [REST, REST], face: 'k:smirk' })
        : FALLN(ch, null, 'front', 1, t, slipT, { feet: [{ x: X - 40 - 120 * clamp((t - slipT) / .15) }, { x: X + 38 }] });
    if (t >= slipT) P.x = X;
    return { P, front: W_(t, .15, 'CLAP... CLAP', -60, -260, '#ffffff', 0, 1.0, 56) + WHEEL(t < slipT ? -140 : -140 - 900 * (t - slipT), G - 20, 20, '#d8dce2', t * 900) +
      W_(t, slipT, 'WHOA!', 0, -240, '#ffd23a', 8, .8, 100) + (t > slipT + .6 ? FX2.stars(-260, 900, t) : '') }; },
  '5:r05_earl': (t, c) => { const { ch } = c, tw = abs(sin(t * 9));
    const P = FALL(ch, 'merlin', 'side', -1, 1, { hands: [{ lx: -200, ly: 200 + 60 * tw, over: true, bow: .3 }, REST], face: 'ko', blink: null });
    return { P, front: SKATE(P, 'merlin', t, .2) + FX2.stars(-300, 900, t) + PLASTER(-260, 860) }; },

  // 6. "The mirror broke (.59), the violin broke (1.59), and so did he (2.79)."
  // lying -> sits up -> reaches down, picks up the violin, looks at it -> tries one note: SNAP -> pushes up to stand -> feet slide out -> falls
  '6:r06_earl': (t, c) => { const { ch } = c, upK = clamp((t - .55) / .3), seated = t >= .85 && t < 2.15, reach = t >= .85 && t < 1.15, snap = t > 1.55, stand_ = t >= 2.15 && t < 2.5, fallT = 2.5;
    const vio = (t >= 1.15 && !snap) ? [{ hand: 1, over: true, svg: RS.violin(.9, tk([[1.15, 60], [1.4, -50]], t)) }] : [];
    const P = t < .85 ? FALL(ch, 'merlin', 'side', -1, 1 - .5 * upK, { hands: [REST, REST], face: 'ko', blink: null })
      : seated ? sit(ch, 'side', -1, G - 20, { hands: reach ? [REST, HK(t, [[.85, [-200, 700]], [1.15, [-300, 960]]])] : snap ? up2(250) : [{ lx: -140, ly: 280, over: true, bow: .4 }, { lx: -60, ly: 320 + 30 * sin(t * 20), over: true, bow: .4 }], held: vio,
          face: snap ? 'wail' : reach ? 'k:open' : 'k:happy', blink: null, head: reach ? 20 : 0, feet: [{ x: -150, thigh: 8, mix: 1, lift: SKLIFT.merlin }, { x: -190, thigh: 2, mix: 1, lift: SKLIFT.merlin }] })
        : stand_ ? SKF(ch, 'merlin', 'front', 1, { hands: MILL(t, 20, 180), face: 'terrified', blink: null, rot: 18 * sin(t * 20), feet: [{ x: -40 - 120 * clamp((t - 2.15) / .35) }, { x: 38 + 120 * clamp((t - 2.15) / .35) }] }, 60 * clamp((t - 2.15) / .35))
          : FALLN(ch, 'merlin', 'side', -1, t, fallT);
    const v0 = [-300, 960];
    return { P, front: SKATE(P, 'merlin', t, t > 2.15 && t < 2.6 ? 3 : 0) + PLASTER(-60, 60) + (t < 1.15 ? RS.violin(.9, 60)(...v0) : '') +
      (snap ? RS.violin(.9, 90 + 300 * Math.min(1, t - 1.55), 1)(-200 + 300 * Math.min(1, t - 1.55), 300 + 600 * Math.min(1, t - 1.55) ** 2) : '') +
      W_(t, .4, 'CRACK', 300, -300, '#ffffff', 8, .8, 80) + W_(t, 1.55, 'SNAP!', -200, -280, '#ffd23a', -8, .9, 110) + W_(t, 2.6, 'OUCH!', 0, -260, '#ff5a2a', 6, .9, 120) + (t > 3.1 ? FX2.stars(260, 900, t) : '') }; },
  '6:r06_hank': (t, c) => { const { ch } = c, wince = t > 1.5 && t < 2.6, lol = t >= 2.6, reach = t > 2.2 && t < 2.6;
    return { P: stand(ch, '34', -1, { hands: lol ? LOL : reach ? [REST, { lx: -280, ly: 300, over: true, bow: .2 }] : wince ? [{ lx: -30, ly: 180, over: true, bow: .5 }, REST] : [REST, REST], face: lol ? 'hysterical' : wince ? 'awkward' : reach ? 'terrified' : 'sideeye',
      head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol ? null : blink(t, 2), rot: lol ? -4 * abs(sin(t * 9)) : 0 }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)),
      front: SHARDS(500, -100, t, .45, 8, .6) }; },

  // 7. rink 1860s. "You see (.38), about 100 years later (1.55), someone put the wheels (2.78) side by side (3.54), on little rubber cushions (4.78)."
  '7:r07_hank': (t, c) => { const { ch } = c, ph = t * 1.3, x = 520 * sin(ph), d = cos(ph) > 0 ? 1 : -1;
    const P = SKF(ch, 'quad', 'side', d, { hands: [{ lx: -80, ly: 560, over: true, bow: .6 }, { lx: 80, ly: 560, over: true, bow: .6 }], face: 'cool', blink: blink(t, 2), rot: -14 * sin(ph) * d, feet: STRIDE(t, d, .8, 80) }, glide(t, 3) + strideBob(t, .8));
    return { P, shift: [x, 0], front: SKATE(P, 'quad', t) + LABEL(t, .9, '100 YEARS LATER', 0, -720, '#7ad84a', 1.8) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, split = clamp((t - 1.0) / 3.5), fallT = 4.6;
    const P = t >= fallT ? FALLN(ch, 'quad', 'front', 1, t, fallT, { feet: [{ x: -200 }, { x: 198 }] })
      : SKF(ch, 'quad', 'front', 1, { hands: MILL(t, 10 + 8 * split), face: split > .5 ? 'scream' : 'terrified', blink: null, feet: [{ x: -40 - 160 * split }, { x: 38 + 160 * split }], rot: 6 * sin(t * 9) }, 60 * split);
    return { P, shift: [-60 * split, 0], front: SKATE(P, 'quad', t, .3) + QUADCALL(-400, -360, appear(t, 2.6, .3) * (t < 5.6 ? 1 : 0), t, t > 4.3 ? 1 : 0) +
      W_(t, 2.9, 'SIDE BY SIDE', -400, -680, '#ffd23a', -4, 1.4, 70) + W_(t, 4.4, 'RUBBER!', -400, -680, '#ff6a5a', 4, 1.2, 80) + W_(t, 5.1, 'OOF', 120, -200, '#ffffff', 8, .8, 80) }; },

  // 8. rink. "So you could turn (.66) just by leaning (1.34), and suddenly (2.06) everybody (2.34) was skating (3.14)." - they pass each other: HIGH FIVE at 2.44
  '8:r08_earl': (t, c) => { const { ch } = c, ph = t * 1.6, x = 560 * sin(ph), d = cos(ph) > 0 ? 1 : -1, hf = t > 2.25 && t < 2.65;
    const P = SKF(ch, 'quad', 'side', d, { hands: hf ? [REST, { lx: d * 220, ly: 40, over: true, bow: .2 }] : [{ lx: -220, ly: 320, over: true, bow: .3 }, { lx: 220, ly: 320, over: true, bow: .3 }], face: t > .7 ? 'starstruck' : 'k:open', blink: null, rot: -18 * sin(ph) * d, feet: STRIDE(t, d, .6, 90) }, glide(t, 3) + strideBob(t, .6));
    return { P, shift: [x, 0], front: SKATE(P, 'quad', t, 1.4) + SPEEDS(d, t, 400, 3) + W_(t, 1.2, 'LEAN!', 0, -260, '#ffd23a', -8, .9, 110) + W_(t, 2.38, 'HIGH FIVE!', 0, -300, '#ffd23a', -4, .8, 70) + W_(t, 3.0, 'WHEEE!', 0, -260, '#ffffff', 6, 1.0, 100) }; },
  '8:r08_hank': (t, c) => { const { ch } = c, ph = t * 1.6 + PI, x = 480 * sin(ph), d = cos(ph) > 0 ? 1 : -1, hf = t > 2.25 && t < 2.65;
    const P = SKF(ch, 'quad', 'side', d, { hands: hf ? [REST, { lx: d * 220, ly: 40, over: true, bow: .2 }] : [{ lx: -80, ly: 560, over: true, bow: .6 }, { lx: 80, ly: 560, over: true, bow: .6 }], face: 'k:happy', blink: blink(t, 2), rot: -14 * sin(ph) * d, feet: STRIDE(t, d, .7, 80) }, glide(t, 3) + strideBob(t, .7));
    return { P, shift: [x, 0], front: SKATE(P, 'quad', t, 1.2) }; },
  '8:r08_lady': (t, c) => { const { ch } = c, on = t > 1.9, x = tk([[1.9, -1800], [4.1, 1200]], t);
    const P = SKF(ch, 'quad', '34', 1, { hands: [{ lx: 200, ly: 200, over: true, bow: .3 }, { lx: -200, ly: 300, over: true, bow: .3 }], face: 'delight', blink: blink(t, 2), rot: 10 }, glide(t, 4) + strideBob(t, .5));
    return { P, hide: !on, shift: [on ? x : -3000, 0], front: on ? SKATE(P, 'quad', t, 1.5) + SPEEDS(1, t, 400, 3) + W_(t, 2.2, 'EVERYBODY!', 0, -280, '#7ad84a', -6, 1.0, 80) : '' }; },

  // 9. street golden. "But stopping (.48)? Brakes came later (1.48), and this guy (2.38) still hasn't found his (3.48)." -> loops to 1
  '9:r09_earl': (t, c) => { const { ch } = c, pole = (pt(c, 'light') || [0, 0])[0] + 70, hit = 3.75, x = t < hit ? tk([[0, 1900], [1.4, 1100], [2.6, 600], [hit, pole]], t) : pole, look = t > 2.0 && t < hit;
    const P = t < hit ? SKF(ch, 'inline', 'side', -1, { hands: look ? [{ lx: -60, ly: 600, over: true, bow: .5 }, { lx: 80, ly: 640, over: true, bow: .5 }] : MILL(t, 12), face: look ? 'confused' : 'terrified', head: look ? 20 : 0, blink: null, rot: look ? 14 : 6 * sin(t * 5),
        feet: look ? [{ x: -22, lift: 50 * abs(sin(t * 6)) }, { x: 22 }] : undefined }, glide(t, 6))
      : FALLN(ch, 'inline', 'side', -1, t, hit);
    return { P, shift: [x + (t > hit ? 60 * ease.out(clamp((t - hit) / .3)) : 0), squash(t, hit)], front: SKATE(P, 'inline', t, t < hit ? 1 : 0) + (t < hit ? SPEEDS(-1, t) : '') + W_(t, 2.1, 'WHERE?!', -40, -260, '#ffffff', 6, 1.0, 80) + (look ? FX9.arrow(60, 760, t, 1) : '') +
      W_(t, hit, 'BONK!', -60, -160, '#ff5a2a', -10, 1.0, 130) + (t > hit + .6 ? FX2.stars(260, 900, t) : '') }; },
  // Hank yells + points, then RUNS after him a few steps, stops short at the bonk, facepalm, laughs
  '9:r09_hank': (t, c) => { const { ch } = c, yell = t > .3 && t < 2.0, run = t >= 2.0 && t < 3.8, fp = t > 3.8 && t < 4.6, lol = t >= 4.6, RX = -120;
    if (run) return { P: walk(ch, t - 2.0, { T: .19, S: 34, dir: -1, x0: 0, view: '34', hands: [point(-1, 300), REST], face: 'scream', blink: null }), front: W_(t, 2.2, 'WAIT!', -100, -260, '#ffffff', -6, .8, 80) };
    const X = t >= 3.8 ? -34 / .19 * 1.8 : 0;
    return { P: stand(ch, yell ? 'front' : '34', -1, { x: X, hands: yell ? [point(-1, 300), { lx: 60, ly: 250, over: true, bow: .4 }] : fp ? [facepalm, REST] : lol ? LOL : [REST, REST], face: lol ? 'hysterical' : fp ? 'tired' : yell ? 'scream' : 'sideeye',
      head: lol ? 6 * abs(sin(t * 18)) : 0, blink: lol || yell ? null : blink(t, 2), rot: lol ? -4 * abs(sin(t * 9)) : 0 }, lol ? 5 * abs(sin(t * 18)) : breathe(t, 3)),
      front: W_(t, .4, 'THE BRAKE!', -100, -280, '#ffd23a', -6, 1.3, 84) + LABEL(t, 1.3, 'BRAKES CAME LATER', 0, -720, '#ffd23a', 1.8) }; },
};
export { ACT };
