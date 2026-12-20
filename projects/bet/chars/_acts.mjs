// THE ARGUMENT THAT MADE A RECORD BOOK (Ireland 1951): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: the golden plover - every time someone argues about it, it ZOOMS past Earl at full speed and spins him round (feathers everywhere).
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

// ---- ARGUMENT helpers
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const SS = k => k * k * (3 - 2 * k);
const GY = 1010;
const BOOKC = ['#b83a3a', '#2a6ab0', '#3a8a4a', '#d8a030', '#7a3aa0', '#2a2a34', '#c8643a'];
// the golden plover, side view (dir 1 = flying right), wings flap with t
const PLOVER = (x, y, s = 1, dir = 1, t = 0, fly = true) => { const f = fly ? 40 * sin(t * 40) : 0;
  return `<g transform="translate(${x},${y}) scale(${dir * s},${s})">` +
    `<path d="M-90,0 Q-40,-50 40,-30 Q80,-20 70,10 Q30,40 -40,30 Z" fill="#e8b830" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M-50,22 Q0,40 50,10 L40,25 Q0,50 -50,30 Z" fill="#1e1e24"/>` +
    `<circle cx="70" cy="-30" r="30" fill="#e8b830" stroke="${INK}" stroke-width="7"/><path d="M98,-32 L130,-26 L98,-20 Z" fill="#2a2a2e"/>` +
    `<circle cx="80" cy="-36" r="7" fill="${INK}"/><circle cx="82" cy="-38" r="2.5" fill="#fff"/>` +
    [0, 1, 2, 3, 4].map(i => `<circle cx="${-50 + i * 22}" cy="${-14 - (i % 2) * 8}" r="5" fill="#1e1e24"/>`).join('') +
    `<path d="M-10,-20 Q-30,${-90 - f} -80,${-100 - f} Q-40,-40 20,-15 Z" fill="#d8a020" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M-90,0 L-140,-20 L-130,10 Z" fill="#d8a020" stroke="${INK}" stroke-width="6"/></g>`; };
// ZOOM: the plover streaks across the frame in .35 s with speed lines (y = height in rig coords)
const ZOOM = (t, t0, y = 250, dir = 1, dur = .35) => { const u = (t - t0) / dur; if (u < 0 || u > 1.6) return '';
  const x = dir * (-1700 + 3400 * Math.min(u, 1)); let o = '';
  if (u <= 1) { for (let i = 0; i < 6; i++) o += ln(`M${x - dir * (120 + i * 30)},${y - 50 + i * 20} L${x - dir * (520 + i * 70)},${y - 50 + i * 20}`, 8 - i, '#ffffff');
    o += PLOVER(x, y, 1.1, dir, t); }
  o += W_(t, t0 + .05, 'ZOOM!', 0, y - 180, '#ffe24a', -8, .6, 84);
  return o + FEATHERS(t, t0 + .17, 0, y); };
const FEATHERS = (t, t0, x, y, n = 9) => { const u = t - t0; if (u < 0 || u > 2.2) return '';
  return Array.from({ length: n }, (_, i) => { const fx = x + (i - n / 2) * 60 + 40 * sin(u * 4 + i), fy = y - 60 + 200 * u + (i % 3) * 30;
    return `<g transform="translate(${fx},${fy}) rotate(${40 * sin(u * 5 + i)})" opacity="${clamp(2.2 - u)}"><path d="M0,-34 Q18,0 0,34 Q-18,0 0,-34 Z" fill="#e8b830" stroke="${INK}" stroke-width="4"/>${ln('M0,-30 L0,30', 3, INK)}</g>`; }).join(''); };
// a book: closed (side or front) - col, label, scale
const BOOK2 = (x, y, s = 1, col = '#b83a3a', label = '', a = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-70, -95, 140, 190, col, 10)}${box(-70, -95, 22, 190, 'rgba(0,0,0,.25)', 0)}` +
  (label ? txt(10, 8, label, 26, '#ffd23a') : `<path d="M-30,-40 L50,-40 M-30,-20 L40,-20" stroke="#ffd23a" stroke-width="6"/>`) + '</g>';
const RECBOOK = (x, y, s = 1, a = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-110, -150, 220, 300, '#c8282a', 12)}${box(-110, -150, 30, 300, '#8a1818', 0)}` +
  `${box(-70, -100, 160, 80, '#ffd23a', 8)}${txt(10, -50, 'RECORDS', 32, '#c8282a')}${txt(10, 40, '★', 70, '#ffd23a')}${box(-110, 120, 220, 12, '#ffd23a', 0)}</g>`;
const SHOTGUN = (x, y) => `<g transform="translate(${x},${y}) rotate(-38)">${box(-140, -16, 120, 32, '#7a4a2a', 10)}${box(-30, -12, 280, 12, '#3a3a40', 4)}${box(-30, 2, 280, 12, '#3a3a40', 4)}</g>`;
const GUNSMOKE = (x, y, u) => u <= 0 || u > 1.2 ? '' : Array.from({ length: 6 }, (_, i) => `<circle cx="${x + 60 * i * u + 30 * sin(i)}" cy="${y - 80 * u * (i % 3)}" r="${30 + 50 * u}" fill="#f0ece4" stroke="${INK}" stroke-width="4" opacity="${1 - u / 1.2}"/>`).join('');
const WATCH2 = (x, y, t) => `<circle cx="${x}" cy="${y}" r="46" fill="#e8c030" stroke="${INK}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="34" fill="#ffffff" stroke="${INK}" stroke-width="4"/>` + ln(`M${x},${y} L${x + 26 * sin(t * 9)},${y - 26 * cos(t * 9)}`, 5, INK) + box(x - 10, y - 66, 20, 20, '#e8c030', 4);
const CARD2 = (x, y, text, a = 0) => `<g transform="translate(${x},${y}) rotate(${a})">${box(-90, -55, 180, 110, '#fbf6e6', 6)}${ln('M-70,-20 L70,-20', 3, '#d86a6a')}${txt(0, 25, text, 30, '#2a2a6a')}</g>`;
const PINT2 = (x, y) => `${box(x - 34, y - 90, 68, 120, '#1e1a18', 10)}${box(x - 36, y - 104, 72, 26, '#f4ecd8', 12)}`;
const TAPE2 = (x0, y0, x1, y1) => ln(`M${x0},${y0} L${x1},${y1}`, 16, '#e8c030') + Array.from({ length: 10 }, (_, i) => { const u = i / 10, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; return `<circle cx="${x}" cy="${y}" r="3" fill="${INK}"/>`; }).join('') + box(x0 - 40, y0 - 40, 80, 80, '#d83a2a', 16);
const BULB = (x, y, u) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.back(clamp(u * 3))})"><circle r="70" fill="#ffe24a" stroke="${INK}" stroke-width="8"/>${box(-30, 60, 60, 40, '#9a9a9a', 6)}` + [0, 1, 2, 3, 4, 5].map(i => ln(`M${100 * cos(i * 1.05)},${100 * sin(i * 1.05)} L${140 * cos(i * 1.05)},${140 * sin(i * 1.05)}`, 8, '#ffe24a')).join('') + '</g>';
const SPIN2 = (t, t0, d = .6) => t > t0 && t < t0 + d ? 360 * (t - t0) / d : 0;
const ARG = (t, t0, word, x = 0, col = '#ffffff', a = -6) => W_(t, t0, word, x, -350, col, a, .5, 64);
// books flung over the shoulder: arc from hand to behind
const FLING = (t, t0, n, x0, y0, dir = -1, gap = .22) => { let o = ''; for (let i = 0; i < n; i++) { const u = t - t0 - i * gap; if (u < 0 || u > .9) continue;
  o += BOOK2(x0 + dir * 900 * u, y0 - 900 * u + 1400 * u * u, .7, BOOKC[i % BOOKC.length], '', u * 700 * dir); } return o; };

const ACT = {
  // 1. the marsh, golden hour 1951. "In 1951 (.18), two men (1.68-1.92) at a hunting party (2.38-2.54) in Ireland (3.26) got into a huge argument (4.36-4.56) about which bird (5.34-5.62) was the fastest (6.22)."
  // Hank and Earl go nose to nose: PLOVER! GROUSE! PLOVER! GROUSE! -> the hostess tries to serve tea between them -> ZOOM: the plover streaks past and spins Earl round
  '1:r01_hank': (t, c) => { const { ch } = c, ang = t > 3.9;
    const P = stand(ch, '34', 1, { hands: ang ? [point(1, 60 + 40 * sin(t * 9)), { lx: 60, ly: 330, over: true, bow: .4 }] : [{ lx: 60, ly: 340, over: true, bow: .4 }, { lx: -60, ly: 350, over: true, bow: .4 }], face: ang ? 'rage' : 'k:smirk', blink: blink(t, 2.3), rot: ang ? 6 : 0 }, breathe(t, 3) + (ang ? 10 * abs(sin(t * 8)) : 0));
    return { P, front: ARG(t, 4.1, 'PLOVER!', 60, '#ffd23a') + ARG(t, 5.0, 'PLOVER!!', 60, '#ffd23a', 6) + LABEL(t, .15, '1951', 0, -640, '#ffd23a', 1.4) + LABEL(t, 2.3, 'A HUNTING PARTY', 0, -640, '#ffffff', .9) + LABEL(t, 3.2, 'IRELAND', 0, -640, '#7ad84a', 1.0) + LABEL(t, 4.4, 'A HUGE ARGUMENT', 0, -640, '#ff5a3a', 1.0) + LABEL(t, 5.4, 'WHICH BIRD IS FASTEST?', 0, -640, '#ffd23a', 1.9) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, ang = t > 3.9, zoom = 6.3;
    const P = stand(ch, '34', -1, { hands: ang ? [point(-1, 80 + 40 * sin(t * 9 + 1)), REST] : [{ lx: -60, ly: 340, over: true, bow: .4 }, REST], face: t > zoom ? 'terrified' : ang ? 'rage' : 'k:happy', blink: blink(t, 2), rot: SPIN2(t, zoom + .15) + (ang && t < zoom ? -6 : 0) }, breathe(t, 3) + (ang ? 10 * abs(sin(t * 8 + 1)) : 0));
    return { P, front: ARG(t, 4.5, 'GROUSE!', 0, '#ffffff', 6) + ARG(t, 5.45, 'GROUSE!!', 0, '#ffffff', -6) + ZOOM(t, zoom, 200, 1) }; },
  '1:r01_lady': (t, c) => { const { ch } = c, duck = t > 6.25 && t < 6.9;
    const P = stand(ch, '34', -1, { hands: [{ lx: -150, ly: 300, over: true, bow: .3 }, { lx: -40, ly: 300, over: true, bow: .3 }], held: [{ hand: 0, over: true, svg: (x, y) => box(x - 30, y - 20, 190, 18, '#c8c8cc', 6) + `<rect x="${x + 10}" y="${y - 70}" width="50" height="50" rx="10" fill="#ffffff" stroke="${INK}" stroke-width="5"/><rect x="${x + 80}" y="${y - 70}" width="50" height="50" rx="10" fill="#ffffff" stroke="${INK}" stroke-width="5"/>` }],
      face: duck ? 'scream' : t > 4.2 ? 'awkward' : 'k:happy', blink: blink(t, 2.4) }, breathe(t, 3) + (duck ? 120 : 0));
    return { P, front: W_(t, .6, 'more tea, gentlemen?', 0, -330, '#ffffff', 6, 1.6, 42) + W_(t, 4.8, 'boys, please...', 0, -330, '#ffffff', -6, 1.0, 42) }; },

  // 2. the marsh. "One was Sir Hugh Beaver (.77-1.19), the boss of the Guinness Brewery (1.81-2.45), and after he missed (3.73) a golden plover (4.05-4.27), he swore (5.03) it was the fastest bird in Europe (5.57-6.65)."
  // Hank, dignified -> raises his shotgun -> BANG at 3.73 -> the plover zooms past untouched, Hank sooty -> hand on heart: FASTEST BIRD IN EUROPE! Earl snorts
  '2:r02_hank': (t, c) => { const { ch } = c, aim = t > 2.9 && t < 4.6, bang = 3.73, swear = t > 4.8;
    const hands = aim ? [{ lx: 200, ly: 180, over: true, bow: .3 }, { lx: 80, ly: 260, over: true, bow: .3 }] : swear ? [{ lx: 30, ly: 250, over: true, bow: .4 }, up2(30)[1]] : [{ lx: 60, ly: 340, over: true, bow: .4 }, REST];
    const P = stand(ch, '34', 1, { hands, held: aim ? [{ hand: 0, over: true, svg: SHOTGUN }] : [], face: t < 1.4 ? 'proud' : aim && t < bang ? 'sus' : t < 4.8 ? 'jawdrop' : 'proud', blink: blink(t, 2.3), rot: t > bang && t < bang + .3 ? -10 : 0 }, breathe(t, 3) + jump(t, 5.0, .3, 50));
    return { P, front: W_(t, bang, 'BANG!', 330, -100, '#ffe24a', -8, .6, 96) + GUNSMOKE(380, -40, (t - bang) / .9) + ZOOM(t, bang + .15, -100, 1) + W_(t, 4.3, 'MISSED!', 0, -360, '#ff5a3a', 6, .6, 70) + W_(t, 5.1, 'FASTEST BIRD IN EUROPE!', 0, -370, '#ffd23a', -6, 1.6, 50) +
      LABEL(t, .75, 'SIR HUGH BEAVER', 0, -640, '#ffd23a', 1.0) + LABEL(t, 1.8, 'BOSS OF THE GUINNESS BREWERY', 0, -640, '#ffffff', 1.8) + LABEL(t, 4.0, 'GOLDEN PLOVER', 0, -640, '#ffd23a', .9) + LABEL(t, 5.5, 'FASTEST IN EUROPE?', 0, -640, '#ffffff', 1.6) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, laugh = t > 4.3;
    const P = stand(ch, '34', -1, { hands: laugh ? [{ lx: -60, ly: 520, over: true, bow: .6 }, { lx: 60, ly: 520, over: true, bow: .6 }] : [{ lx: -50, ly: 330, over: true, bow: .4 }, REST], face: laugh ? 'delight' : t > 3.6 ? 'jawdrop' : 'k:smirk', blink: blink(t, 2), rot: laugh ? 6 * sin(t * 14) : 0 }, breathe(t, 3) + (laugh ? 10 * abs(sin(t * 14)) : 0) + jump(t, 3.75, .25, 40));
    return { P, front: W_(t, 4.5, 'PFFT! HA HA!', 0, -330, '#ffffff', 6, 1.2, 50) }; },
  '2:r02_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t > 3.6 ? [{ lx: -60, ly: 150, over: true, bow: .3 }, { lx: 60, ly: 150, over: true, bow: .3 }] : [{ lx: -60, ly: 360, over: true, bow: .4 }, REST], face: t > 3.6 && t < 4.8 ? 'scream' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + jump(t, 3.75, .3, 60));
    return { P, front: W_(t, 5.6, '*sigh*', 0, -320, '#ffffff', -6, .9, 42) }; },

  // 3. close-up quote. "The plover? The grouse is way faster, everybody knows that!"
  // Earl mocks, points, flaps his arms like a slow bird -> ZOOM past his face at 2.3 -> spun round, feathers stuck in his hair. Hank: deadpan side-eye
  '3:r03_earl': (t, c) => { const { ch } = c, zoom = 2.35, flap = t > .9 && t < 2.2;
    const hands = flap ? [{ lx: -240, ly: 200 + 80 * sin(t * 12), over: true, bow: .8 }, { lx: 240, ly: 200 + 80 * sin(t * 12), over: true, bow: .8 }] : t < .9 ? [point(1, 120), REST] : [REST, REST];
    const P = stand(ch, '34', 1, { hands, face: t > zoom ? 'confused' : flap ? 'delight' : 'k:smirk', blink: blink(t, 2), rot: SPIN2(t, zoom + .15, .7) }, breathe(t, 3) + (flap ? 15 * abs(sin(t * 12)) : 0));
    return { P, front: W_(t, .3, 'THE PLOVER?', 0, -350, '#ffffff', 6, .8, 56) + W_(t, 1.0, 'flap... flap...', 0, -330, '#ffffff', -6, 1.2, 46) + ZOOM(t, zoom, 120, -1) + W_(t, 2.9, '...huh?', 0, -340, '#ffffff', 6, .5, 50) }; },
  '3:r03_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330, over: true, bow: .4 }, { lx: 60, ly: 340, over: true, bow: .4 }], face: t > 2.5 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 2.8, 'told you.', 0, -330, '#ffd23a', -6, .5, 48) }; },

  // 4. the library at night. "So that night (.39-.59), they searched (1.25) every single book (1.49-2.17) in the house (2.67), and not one (3.21-3.39) of them had the answer (4.19)."
  // Hank flings book after book over his shoulder -> they all land on Earl -> Earl buried in a pile, one hand sticking out -> the hostess checks the last book: nope
  '4:r04_hank': (t, c) => { const { ch } = c, fl = t > 1.1 && t < 3.6;
    const P = stand(ch, '34', 1, { hands: fl ? [{ lx: 120 + 120 * sin(t * 13), ly: 200 - 80 * sin(t * 13), over: true, bow: .3 }, { lx: 120, ly: 320, over: true, bow: .4 }] : t > 3.9 ? shrug(clamp((t - 3.9) / .3)) : [{ lx: 140, ly: 300, over: true, bow: .4 }, REST],
      held: fl ? [{ hand: 1, over: true, svg: (x, y) => BOOK2(x, y, .6, BOOKC[Math.floor(t * 4.5) % 7]) }] : [], face: fl ? 'strain' : t > 3.9 ? 'tired' : 'sus', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: FLING(t, 1.2, 11, 120, 100, 1) + LABEL(t, .35, 'THAT NIGHT', 0, -640, '#ffffff', .9) + LABEL(t, 1.45, 'EVERY SINGLE BOOK', 0, -640, '#ffd23a', 1.6) + LABEL(t, 3.2, 'NOT ONE ANSWER', 0, -640, '#ff5a3a', 1.6) + W_(t, 3.95, 'NOTHING?!', 0, -350, '#ffffff', 6, .9, 56) }; },
  '4:r04_earl': (t, c) => { const { ch } = c, n = clamp((t - 1.4) / 2.4) * 16 | 0;
    let pile = ''; for (let i = 0; i < n; i++) pile += BOOK2(-120 + (i * 53) % 240, 980 - Math.floor(i / 4) * 70 - (i % 2) * 20, .7, BOOKC[i % 7], '', 90 + ((i * 37) % 30 - 15));
    if (t > 3.4) return { P: KO_(ch, 1, t, 3.4), front: pile + `<g transform="translate(40,${640 + 20 * sin(t * 6)}) rotate(${10 * sin(t * 4)})">${box(-22, -10, 44, 120, '#f4ece0', 20)}</g>` + W_(t, 4.0, '...help', 0, 600, '#ffffff', 6, .8, 40) };
    const P = stand(ch, '34', -1, { hands: [{ lx: -120, ly: 150, over: true, bow: .3 }, { lx: 0, ly: 150, over: true, bow: .3 }], face: n > 6 ? 'scream' : 'confused', blink: blink(t, 2), rot: n > 4 ? 6 * sin(t * 10) : 0 }, breathe(t, 3) + (n > 3 ? 8 * abs(sin(t * 10)) : 0));
    return { P, front: pile + W_(t, 1.6, 'OW! OW!', 0, -330, '#ffffff', 6, 1.4, 52) }; },
  '4:r04_lady': (t, c) => { const { ch } = c, rd = t > 2.6;
    const P = stand(ch, '34', -1, { hands: [{ lx: -100, ly: 250, over: true, bow: .3 }, { lx: 20, ly: 260, over: true, bow: .3 }], held: [{ hand: 0, over: true, svg: (x, y) => BOOK2(x + 60, y, .7, '#2a6ab0', 'A-Z', 0) }], face: rd && t > 4.0 ? 'tired' : 'sus', blink: blink(t, 2.4), head: rd ? 10 * sin(t * 6) : 0 }, breathe(t, 3));
    return { P, front: W_(t, .6, 'birds... birds...', 0, -330, '#ffffff', -6, 1.6, 42) + W_(t, 4.1, 'nope.', 0, -330, '#ffffff', 6, .8, 50) }; },

  // 5. the pub. "And Beaver (.52) realized (.70) that people (1.52) had arguments (2.0) just like this (2.30-2.94) in pubs (3.32) every single night (3.62-4.18)."
  // Earl and the barmaid argue across the bar (BIGGEST FISH? TALLEST MAN? LONGEST RIVER?) -> Hank, between them with a pint, gets the light-bulb DING
  '5:r05_hank': (t, c) => { const { ch } = c, idea = .7;
    const P = stand(ch, '34', 1, { hands: t > idea + .1 && t < 1.6 ? up2(40) : [{ lx: 120, ly: 280, over: true, bow: .4 }, REST], held: t > 1.6 || t < idea ? [{ hand: 0, over: true, svg: PINT2 }] : [], face: t > idea && t < 2 ? 'delight' : 'k:smirk', blink: blink(t, 2.3), head: t > 2 ? 8 * sin(t * 3) : 0 }, breathe(t, 3) + jump(t, idea, .3, 70));
    return { P, front: BULB(0, -520, t > idea && t < 2.2 ? t - idea : 0) + W_(t, .8, 'DING!', 140, -420, '#ffe24a', 8, .5, 60) + LABEL(t, 1.5, 'PEOPLE ARGUE...', 0, -640, '#ffffff', .9) + LABEL(t, 3.3, 'IN PUBS', 0, -640, '#ffd23a', .4) + LABEL(t, 3.6, 'EVERY SINGLE NIGHT', 0, -640, '#ff5a3a', 1.2) }; },
  '5:r05_earl': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: [point(1, 80 + 40 * sin(t * 8)), REST], face: 'rage', blink: blink(t, 2), rot: 4 * sin(t * 6) }, breathe(t, 3) + 8 * abs(sin(t * 8)));
    return { P, front: ARG(t, 1.8, 'TALLEST MAN?!', 0, '#ffffff', 6) + ARG(t, 3.1, 'BIGGEST FISH?!', 0, '#ffffff', -6) }; },
  '5:r05_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [point(-1, 80 + 40 * sin(t * 8 + 1)), { lx: -60, ly: 340, over: true, bow: .4 }], face: 'rage', blink: blink(t, 2.4), rot: -4 * sin(t * 6) }, breathe(t, 3) + 8 * abs(sin(t * 8 + 1)));
    return { P, front: ARG(t, 2.4, 'NO, YOU!', 0, '#ffd23a', -6) + ARG(t, 3.7, 'LONGEST RIVER?!', 0, '#ffd23a', 6) }; },

  // 6. the twins' office, London. "So he hired (.53) twin brothers (.87-1.09) in London (1.71), Norris (2.47) and Ross McWhirter (2.79-2.97), who collected strange facts (3.79-4.41) for a living (5.25)."
  // Hank presents them -> the twins pop up in perfect sync, same pose, same face -> both slap down index cards: FACT! FACT!
  '6:r06_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t > .5 && t < 2.4 ? [point(1, 60), REST] : t > 2.4 ? [{ lx: 300, ly: 150 + 30 * sin(t * 4), over: true, bow: .3 }, REST] : [{ lx: 60, ly: 340, over: true, bow: .4 }, REST], face: t > 4.3 ? 'jawdrop' : 'proud', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, .55, 'MEET THE TWINS!', 0, -350, '#ffffff', -6, 1.4, 52) + LABEL(t, .85, 'TWIN BROTHERS', 0, -640, '#ffd23a', .9) + LABEL(t, 1.7, 'LONDON', 0, -640, '#ffffff', .7) + LABEL(t, 2.45, 'NORRIS & ROSS McWHIRTER', 0, -640, '#ffd23a', 1.3) + LABEL(t, 3.75, 'STRANGE FACTS', 0, -640, '#7ad84a', 1.4) + LABEL(t, 5.2, 'FOR A LIVING', 0, -640, '#ffffff', .8) }; },
  '6:r06_earl': (t, c) => TWIN6(t, c, 1),
  '6:r06_lady': (t, c) => TWIN6(t, c, -1),

  // 7. the office. "They spent months (.34-.56) checking (.86) the tallest (1.58), fastest (2.20) and biggest (2.84) things on Earth (3.02-3.58), and put them all (4.18-4.54) in one book (4.96-5.12)."
  // twin 1 measures Hank against the height chart (tape) -> twin 2 times the plover with a stopwatch as it ZOOMS through -> both slam one fat red book together: RECORDS
  '7:r07_earl': (t, c) => { const { ch } = c, slam = 4.95;
    const P = stand(ch, '34', -1, { hands: t < 2.6 ? [{ lx: -260, ly: -40, over: true, bow: .3 }, { lx: -40, ly: 330, over: true, bow: .3 }] : t < 4.5 ? [{ lx: -200, ly: 260, over: true, bow: .3 }, { lx: 60, ly: 260, over: true, bow: .3 }] : [{ lx: 120, ly: 200, over: true, bow: .3 }, { lx: 220, ly: 200, over: true, bow: .3 }], face: t > slam ? 'delight' : 'strain', blink: blink(t, 2), rot: t > 2.6 && t < 3.0 ? SPIN2(t, 2.6, .4) : 0 }, breathe(t, 3) + jump(t, slam, .3, 60));
    return { P, front: (t < 2.6 ? TAPE2(-260, -40, -260, 1000) : '') + (t > 2.8 && t < 4.5 ? TAPE2(-200, 260, 400, 260) : '') + (t > slam - .2 ? RECBOOK(170, 220, ease.back(clamp((t - slam + .2) / .4)) * 1.1) : '') + W_(t, .3, '...six foot one!', 0, -330, '#ffffff', 6, 1.2, 44) + W_(t, slam + .05, 'SLAM!', 170, -40, '#ffe24a', -8, .6, 80) +
      LABEL(t, .3, 'MONTHS OF CHECKING', 0, -640, '#ffffff', 1.1) + LABEL(t, 1.5, 'TALLEST', 0, -640, '#ffd23a', .6) + LABEL(t, 2.15, 'FASTEST', 0, -640, '#ffd23a', .6) + LABEL(t, 2.8, 'BIGGEST', 0, -640, '#ffd23a', 1.2) + LABEL(t, 4.1, 'ALL IN ONE BOOK', 0, -640, '#ff5a3a', 1.6) }; },
  '7:r07_lady': (t, c) => { const { ch } = c, zoom = 2.2, slam = 4.95;
    const P = stand(ch, '34', -1, { hands: t < 4.5 ? [{ lx: -100, ly: 200, over: true, bow: .3 }, REST] : [{ lx: -200, ly: 200, over: true, bow: .3 }, { lx: -80, ly: 200, over: true, bow: .3 }], held: t < 4.5 ? [{ hand: 0, over: true, svg: (x, y) => WATCH2(x, y, t) }] : [], face: t > zoom && t < 2.9 ? 'scream' : t > slam ? 'delight' : 'sus', blink: blink(t, 2.4), rot: SPIN2(t, zoom + .2, .6) }, breathe(t, 3) + jump(t, slam, .3, 60));
    return { P, front: ZOOM(t, zoom, 150, -1) + W_(t, 2.75, 'CLICK! ...too fast.', 0, -340, '#ffffff', 6, 1.3, 42) }; },
  '7:r07_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t < 2.6 ? [REST, REST] : [{ lx: 60, ly: 340, over: true, bow: .4 }, REST], face: t < 2.6 ? 'awkward' : t > 5 ? 'jawdrop' : 'k:smirk', blink: blink(t, 2.3), rot: t < 2.6 ? 0 : 0 }, breathe(t, 3) + (t < 2.6 ? -20 : 0));
    return { P, front: W_(t, 3.3, '*inhales*', 0, -320, '#ffffff', 6, 1.0, 40) }; },

  // 8. the pub. "You see (.27-.39), that book (.93-1.05) was the Guinness Book of Records (1.57-2.17), and it was made to settle (3.55) arguments (3.81) in pubs (4.51)."
  // Earl and the barmaid at it again -> Hank SLAMS the red book on the bar between them -> they read, gasp, shake hands. Settled.
  '8:r08_hank': (t, c) => { const { ch } = c, slam = 3.5;
    const P = stand(ch, '34', 1, { hands: t < 1.0 ? shrug(clamp(t / .3)) : t < slam ? [{ lx: 120, ly: 50, over: true, bow: .3 }, { lx: 0, ly: 60, over: true, bow: .3 }] : [{ lx: 300, ly: 380, over: true, bow: .3 }, REST], held: t > 1.0 && t < slam ? [{ hand: 0, over: true, svg: (x, y) => RECBOOK(x - 60, y - 60, .8) }] : [], face: t < 1 ? 'k:smirk' : 'proud', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, slam - .1, .25, 40));
    return { P, front: (t > slam ? RECBOOK(420, 640, .8, 80) : '') + W_(t, .2, 'YOU SEE...', 0, -350, '#ffffff', -6, 1.0, 60) + W_(t, slam, 'SLAM!', 420, 380, '#ffe24a', -8, .6, 80) + LABEL(t, 1.5, 'THE GUINNESS BOOK OF RECORDS', 0, -640, '#ffd23a', 1.9) + LABEL(t, 3.5, 'TO SETTLE PUB ARGUMENTS', 0, -640, '#7ad84a', 1.9) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, slam = 3.5;
    const P = stand(ch, '34', 1, { hands: t < slam ? [point(1, 80 + 40 * sin(t * 8)), REST] : t < 4.4 ? [REST, REST] : [{ lx: 260, ly: 330, over: true, bow: .3 }, REST], face: t < slam ? 'rage' : t < 4.0 ? 'jawdrop' : 'delight', blink: blink(t, 2) }, breathe(t, 3) + jump(t, slam, .3, 80));
    return { P, front: ARG(t, 1.2, 'TALLEST TREE?!', 0, '#ffffff', 6) + W_(t, 4.0, 'ohhh!', 0, -330, '#ffffff', 6, .8, 52) }; },
  '8:r08_lady': (t, c) => { const { ch } = c, slam = 3.5;
    const P = stand(ch, '34', -1, { hands: t < slam ? [point(-1, 80 + 40 * sin(t * 8 + 1)), REST] : t < 4.4 ? [REST, REST] : [{ lx: -260, ly: 330, over: true, bow: .3 }, REST], face: t < slam ? 'rage' : t < 4.0 ? 'jawdrop' : 'k:happy', blink: blink(t, 2.4) }, breathe(t, 3) + jump(t, slam, .3, 80));
    return { P, front: ARG(t, 2.3, 'NO, THE OAK!', 0, '#ffd23a', -6) + W_(t, 4.5, 'fair enough!', 0, -340, '#ffffff', -6, 1.0, 46) }; },

  // 9. the pub at Christmas. "And it was a bestseller (.75) by Christmas (1.49), and now it is one of the best-selling books of all time (2.75-4.23), all because one man (4.84-5.49) could not win an argument (5.81-6.52) about a bird (7.31)."
  // the barmaid sells stack after stack: SOLD OUT! -> Hank glows with pride -> Earl leans over: "...still the grouse." -> Hank: "PLOVER!" -> they go nose to nose again -> ZOOM: the plover spins them both (loop to scene 1)
  '9:r09_lady': (t, c) => { const { ch } = c, n = Math.min(8, Math.floor(t * 3.2));
    const P = stand(ch, '34', -1, { hands: t < 3.6 ? [{ lx: -200 + 60 * sin(t * 9), ly: 250, over: true, bow: .3 }, REST] : up2(30), face: t < 3.6 ? 'delight' : t > 7.4 ? 'scream' : 'k:happy', blink: blink(t, 2.4) }, breathe(t, 3) + jump(t, 1.5, .3, 60) + jump(t, 3.7, .3, 60));
    let stack = ''; for (let i = 0; i < 8 - n; i++) stack += RECBOOK(-330, 700 - i * 55, .45, 90 + (i % 2) * 4);
    return { P, front: stack + W_(t, .7, 'ONE PLEASE!', 0, -330, '#ffffff', 6, .8, 44) + W_(t, 3.7, 'SOLD OUT!', 0, -350, '#ff5a3a', -6, 1.2, 60) }; },
  '9:r09_hank': (t, c) => { const { ch } = c, ang = t > 5.8;
    const P = stand(ch, '34', 1, { hands: ang ? [point(1, 60 + 40 * sin(t * 9)), REST] : t > 2.7 ? up2(20 + 20 * sin(t * 6)) : [{ lx: 120, ly: 260, over: true, bow: .4 }, REST], held: !ang && t < 2.7 ? [{ hand: 0, over: true, svg: (x, y) => RECBOOK(x, y - 40, .6) }] : [], face: ang ? 'rage' : 'proud', blink: blink(t, 2.3), rot: SPIN2(t, 7.65, .7) }, breathe(t, 3) + (ang ? 10 * abs(sin(t * 8)) : 0));
    return { P, front: ARG(t, 6.0, 'PLOVER!', 60, '#ffd23a') + ARG(t, 6.9, 'PLOVER!!', 60, '#ffd23a', 6) + LABEL(t, .7, 'BESTSELLER BY CHRISTMAS', 0, -640, '#7ad84a', 1.9) + LABEL(t, 2.7, 'ONE OF THE BEST-SELLING BOOKS EVER', 0, -640, '#ffd23a', 2.0) + LABEL(t, 4.8, 'ALL BECAUSE OF ONE BIRD', 0, -640, '#ff5a3a', 4.0) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, lean = t > 4.6, ang = t > 6.2, zoom = 7.45;
    const P = stand(ch, '34', -1, { hands: ang ? [point(-1, 80 + 40 * sin(t * 9 + 1)), REST] : lean ? [{ lx: -40, ly: 180, over: true, bow: .3 }, REST] : [{ lx: -60, ly: 360, over: true, bow: .4 }, REST], face: t > zoom + .1 ? 'terrified' : ang ? 'rage' : lean ? 'k:smirk' : 'k:happy', blink: blink(t, 2), rot: SPIN2(t, zoom + .15, .7) + (lean && !ang ? -8 : 0) }, breathe(t, 3) + (ang ? 10 * abs(sin(t * 8 + 1)) : 0));
    return { P, front: W_(t, 4.8, '...still the grouse.', 0, -340, '#ffffff', 6, 1.3, 44) + ARG(t, 6.45, 'GROUSE!', 0, '#ffffff', -6) + ZOOM(t, zoom, 180, 1) }; },
};
// the twins: perfect mirror sync
function TWIN6(t, c, s) { const { ch } = c, pop = .95, card = 3.8;
  const hands = t < pop ? [REST, REST] : t < card ? [{ lx: s * 200, ly: 120 + 30 * sin(t * 5), over: true, bow: .3 }, REST] : [{ lx: s * 220, ly: 100, over: true, bow: .3 }, REST];
  const P = stand(ch, '34', -s, { hands, held: t > card ? [{ hand: 0, over: true, svg: (x, y) => CARD2(x, y - 40, s > 0 ? 'FACT!' : 'FACT!', s * 6) }] : [], face: t < pop ? 'sus' : 'delight', blink: blink(t, 2.2), rot: t > pop && t < pop + .3 ? s * -8 : 0 }, breathe(t, 3) + jump(t, pop, .35, 110) + jump(t, card, .3, 60));
  return { P, front: W_(t, pop + .05, s > 0 ? 'HELLO!' : 'HELLO!', 0, -340, '#ffffff', s * 6, .9, 52) + W_(t, card + .05, 'FACT!', 0, -350, '#ffd23a', s * 8, 1.0, 60) + W_(t, 5.0, 'jinx!', 0, -330, '#ffffff', -s * 6, .8, 44) }; }
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
