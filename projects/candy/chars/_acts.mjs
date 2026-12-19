// THE CANDY BOMBER (Berlin Airlift 1948): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Earl, a hungry Berlin kid, dives for every candy parachute and misses - Lady catches them without even looking. Decades later Earl finally catches one.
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

// ---- CANDY helpers
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const SS = k => k * k * (3 - 2 * k);
const LERP = (a, b, u) => a + (b - a) * clamp(u);
const BP = (c, n, def) => pt(c, n, def);
// a chocolate bar in a white wrapper
const CHOC = (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-46, -22, 92, 44, '#6a3a1e', 8)}${box(-30, -22, 60, 44, '#f6f0e0', 0)}${txt(0, 10, 'CHOC', 20, '#c8302a')}</g>`;
const COAL = (s = 1) => (x, y) => `<path d="M${x - 40 * s},${y} L${x - 20 * s},${y - 34 * s} L${x + 26 * s},${y - 30 * s} L${x + 44 * s},${y + 4 * s} L${x + 10 * s},${y + 30 * s} L${x - 30 * s},${y + 24 * s} Z" fill="#26262a" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
// handkerchief parachute with a chocolate bar; (x,y) = the bar. open 0..1 unfurls the canopy
const PARA = (x, y, s = 1, t = 0, open = 1, ph = 0) => { const r = 6 * sin(t * 2.4 + ph), w = 130 * (.3 + .7 * open), h = 250;
  return `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})">` + ln(`M-${w * .9},${-h} L-10,-18 M${w * .9},${-h} L10,-18 M-${w * .3},${-h - 8} L-4,-18 M${w * .3},${-h - 8} L4,-18`, 4, '#5a5a5a') +
    `<path d="M-${w},${-h} Q0,${-h - 120 * open - 20} ${w},${-h} Q${w * .5},${-h + 18} 0,${-h} Q-${w * .5},${-h + 18} -${w},${-h} Z" fill="#ffffff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` +
    `<path d="M-${w * .55},${-h - 50 * open} L-${w * .55},${-h + 4} M0,${-h - 76 * open} L0,${-h} M${w * .55},${-h - 50 * open} L${w * .55},${-h + 4}" stroke="#d8483a" stroke-width="6"/>` + CHOC(.9)(0, 0) + `</g>`; };
// a parachute drifting from (x0,y0) to (x1,y1) between t0 and t1 (with a sideways sway)
const DRIFT = (t, t0, t1, x0, y0, x1, y1, s = 1, ph = 0) => { if (t < t0) return ''; const u = clamp((t - t0) / (t1 - t0)), k = SS(u);
  return PARA(LERP(x0, x1, k) + 60 * sin(t * 2.2 + ph) * (1 - u), LERP(y0, y1, u), s, t, clamp((t - t0) / .35), ph); };
const POOF = (x, y, u, col = '#f4f0e6') => u <= 0 || u > 1 ? '' : Array.from({ length: 9 }, (_, i) => { const a = i * 0.7, r = 40 + 230 * u; return `<circle cx="${x + cos(a) * r}" cy="${y + sin(a) * r * .6 - 80 * u}" r="${60 + 50 * u}" fill="${col}" stroke="${INK}" stroke-width="5" opacity="${1 - u}"/>`; }).join('');
const SOOT = (x, y) => `<ellipse cx="${x - 40}" cy="${y}" rx="38" ry="22" fill="#26262a" opacity=".75"/><ellipse cx="${x + 46}" cy="${y + 18}" rx="30" ry="18" fill="#26262a" opacity=".7"/><ellipse cx="${x}" cy="${y + 60}" rx="24" ry="12" fill="#26262a" opacity=".6"/>`;
const GRUMBLE = (t, t0, x = 0, y = 420) => W_(t, t0, 'GRRRUMBLE', x, y, '#ffb84a', -4, .8, 46);
const GUM = (n = 2) => (x, y) => Array.from({ length: n }, (_, i) => `<g transform="translate(${x + i * 26 - 13 * (n - 1)},${y}) rotate(${-8 + 16 * i})">${box(-12, -50, 24, 100, '#f6a6c0', 5)}${box(-12, -14, 24, 28, '#ffffff', 0)}</g>`).join('');
const WRAP = (x, y) => `<g transform="translate(${x},${y}) rotate(-14)">${box(-16, -46, 32, 92, '#f4f0e6', 5)}${ln('M-10,-30 L10,-30 M-10,0 L8,0', 3, '#c8302a')}</g>`;
const BASKET = (n = 0) => (x, y) => `<g transform="translate(${x},${y})"><path d="M-110,-30 L110,-30 L84,70 L-84,70 Z" fill="#c89a5a" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${ln('M-100,0 L100,0 M-92,34 L92,34', 4, '#8a6236')}` +
  Array.from({ length: n }, (_, i) => CHOC(.55, -20 + i * 13)(-60 + (i % 5) * 30, -40 - Math.floor(i / 5) * 22)).join('') + ln('M-100,-30 Q0,-170 100,-30', 10, '#8a6236') + `</g>`;
const ENV = (x, y, a = 0) => `<g transform="translate(${x},${y}) rotate(${a})">${box(-50, -32, 100, 64, '#f8f2e2', 5)}${ln('M-50,-32 L0,6 L50,-32', 4, INK)}</g>`;
const WINGS = (t, a = 1) => [{ lx: -360, ly: 220 + 70 * sin(t * 11) * a, over: true, bow: .1 }, { lx: 360, ly: 220 - 70 * sin(t * 11) * a, over: true, bow: .1 }];
const CATCH = { lx: 270, ly: 140, over: true, bow: .15 };
const DIVE = (t, t0, dx, T = .3) => t > t0 ? dx * SS(clamp((t - t0) / T)) : 0;

const ACT = {
  // 1. Tempelhof fence, sunset, 1948. "In 1948 (.20), an American pilot (1.98) started throwing chocolate (3.10) out of his plane (4.06) over Berlin (4.62), on tiny parachutes (5.72) made from handkerchiefs (6.84)."
  // a cargo plane passes over -> little white parachutes pop out of it -> Earl: MINE! -> dives... face-plants -> Lady catches it without looking
  '1:r01_hank': (t, c) => { const { ch } = c, up = t > 1.9 && t < 4.6, hk = t > 6.6;
    const hands = up ? [point(1, 520), { lx: -60, ly: 330, over: true, bow: .4 }] : hk ? [{ lx: -160, ly: 120, over: true, bow: .2 }, { lx: 160, ly: 120, over: true, bow: .2 }] : [{ lx: 60, ly: 140, over: true, bow: .3 }, REST];
    const held = hk ? [{ hand: 0, over: true, svg: (x, y) => `<path d="M${x},${y} L${x + 300},${y - 20} L${x + 290},${y + 160} Q${x + 150},${y + 190} ${x + 10},${y + 150} Z" fill="#ffffff" stroke="${INK}" stroke-width="7"/>` + ln(`M${x + 20},${y + 50} L${x + 290},${y + 40} M${x + 20},${y + 110} L${x + 290},${y + 100}`, 6, '#d8483a') }] : [];
    const P = stand(ch, '34', 1, { hands, held, face: up ? 'delight' : hk ? 'proud' : 'sus', blink: blink(t, 2.3), head: up ? -14 : 0 }, breathe(t, 3) + jump(t, 2.0, .3, 50));
    return { P, front: W_(t, 2.05, 'THERE HE IS!', 0, -340, '#ffffff', -6, 1.0, 50) + LABEL(t, .15, '1948', 0, -640, '#ffd23a', 1.7) + LABEL(t, 4.5, 'BERLIN', 0, -640, '#ffffff', 1.1) + LABEL(t, 5.7, 'TINY PARACHUTES', 0, -640, '#ffd23a', 1.1) + LABEL(t, 6.8, 'HANDKERCHIEFS!', 0, -640, '#ffffff', 1.3) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, [fx, fy] = BP(c, 'fly', [-500, -1400]), [lx] = BP(c, '@lady', [700, 1010]), dive = 5.3;
    const p1 = DRIFT(t, 3.1, 6.0, fx, Math.max(fy, -1700), lx + 120, -40, 1.0, 0), p2 = DRIFT(t, 3.3, 8.2, fx + 200, Math.max(fy, -1700), -500, 300, .8, 2), p3 = DRIFT(t, 3.5, 8.2, fx - 100, Math.max(fy, -1700), 300, 100, .7, 4);
    if (t > dive) return { P: KO_(ch, -1, t, dive), shift: [DIVE(t, dive, 380), 0], front: p2 + p3 + (t > dive + .5 ? W_(t, dive + .5, 'oof.', 380, 500, '#ffffff', 6, .8, 46) : '') };
    const look = t > 3.0, hands = t > 4.6 ? up2(-40 + 30 * sin(t * 12)) : look ? [{ lx: -60, ly: 140, over: true, bow: .3 }, REST] : [REST, REST];
    const P = stand(ch, '34', 1, { hands, face: t > 4.6 ? 'delight' : look ? 'jawdrop' : 'tired', blink: blink(t, 2), head: look ? -16 : 0 }, breathe(t, 3) + (t > 4.6 ? 14 * abs(sin(t * 12)) : 0) + preJump(t, dive));
    return { P, front: p1 + p2 + p3 + W_(t, 3.15, 'CHOCOLATE?!', 0, -340, '#ffd23a', 6, 1.0, 58) + W_(t, 4.7, 'MINE! MINE!', 0, -340, '#ffffff', -6, .6, 56) + GRUMBLE(t, .6) }; },
  '1:r01_lady': (t, c) => { const { ch } = c, got = t > 6.0;
    const P = stand(ch, '34', -1, { hands: got ? [CATCH, { lx: -60, ly: 420, over: true, bow: .5 }] : t > 5.6 ? [{ lx: 120, ly: 60, over: true, bow: .2 }, { lx: -60, ly: 420, over: true, bow: .5 }] : [{ lx: -60, ly: 420, over: true, bow: .5 }, { lx: 60, ly: 430, over: true, bow: .5 }],
      held: got ? [{ hand: 0, over: true, svg: (x, y) => PARA(x, y + 10, 1.0, t, 1 - .6 * clamp((t - 6.0) / .6)) }] : [], face: got ? 'k:smirk' : 'k:standard', blink: blink(t, 2.4), head: 8 }, breathe(t, 3));
    return { P, front: W_(t, 6.1, 'thanks.', 0, -340, '#ffffff', 6, 1.0, 50) }; },

  // 2. ruined Berlin street, grey. "The Soviets (.51) had blocked (1.17) every road (1.63) into West Berlin (2.25), so the city had no food (4.23), no coal (5.03), nothing (5.57)."
  // Earl walks up to the roadblock with an empty sack -> the Soviet sentry: NYET! -> Earl jumps back -> Lady turns the bread basket upside down: one crumb -> Earl shivers -> stomachs growl
  '2:r02_hank': (t, c) => { const { ch } = c, nyet = t > 1.1 && t < 2.2;
    const hands = nyet ? [{ lx: -300, ly: 120, over: true, bow: .15 }, REST] : [{ lx: -80, ly: 300, over: true, bow: .4 }, { lx: 80, ly: 320, over: true, bow: .4 }];
    const P = stand(ch, '34', -1, { hands, face: nyet ? 'rage' : t > 5.5 ? 'awkward' : 'sus', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 1.12, .25, 40) + squash(t, 1.4));
    return { P, front: W_(t, 1.15, 'NYET!', -60, -360, '#ff5a3a', -8, 1.0, 90) + GRUMBLE(t, 5.6, 0, 400) + LABEL(t, .45, 'SOVIET BLOCKADE', 0, -640, '#ff5a3a', 1.6) + LABEL(t, 2.2, 'WEST BERLIN', 0, -640, '#ffffff', 1.8) + LABEL(t, 4.2, 'NO FOOD', 0, -640, '#ffd23a', .8) + LABEL(t, 5.0, 'NO COAL', 0, -640, '#ffd23a', .55) + LABEL(t, 5.55, 'NOTHING', 0, -640, '#ff5a3a', .8) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, back = 1.2, x = t < back ? 260 * SS(clamp(t / 1.0)) : 260 - 360 * SS(clamp((t - back) / .35));
    const shiver = t > 4.9, hands = t < back ? [{ lx: 140, ly: 360, over: true, bow: .4 }, REST] : t < 2.2 ? up2(80) : shiver ? [{ lx: 80, ly: 330 + 10 * sin(t * 50), over: true, bow: .5 }, { lx: -80, ly: 330 + 10 * sin(t * 47), over: true, bow: .5 }] : [REST, REST];
    const held = t < back ? [{ hand: 0, over: true, svg: (x0, y0) => `<path d="M${x0 - 40},${y0} Q${x0 - 60},${y0 + 150} ${x0},${y0 + 170} Q${x0 + 60},${y0 + 150} ${x0 + 40},${y0} Z" fill="#c8a466" stroke="${INK}" stroke-width="6"/>` }] : [];
    const P = t < 1.0 ? walk(ch, t, { T: .4, S: 100, dir: 1, x0: 0, face: 'k:happy', hands }) : stand(ch, '34', 1, { hands, held, face: t < back ? 'k:happy' : t < 2.4 ? 'terrified' : shiver ? 'tired' : 'awkward', blink: blink(t, 2), rot: shiver ? 3 * sin(t * 60) : 0 }, breathe(t, 3) + jump(t, back, .35, 110));
    P.x = x;
    return { P, front: GRUMBLE(t, 5.5, 0, 420) + (shiver ? W_(t, 5.0, 'brrr...', 0, -330, '#bfe6ff', 6, .9, 50) : '') }; },
  '2:r02_lady': (t, c) => { const { ch } = c, flip = t > 4.1, a = flip ? 180 * SS(clamp((t - 4.1) / .3)) : 0;
    const P = stand(ch, '34', 1, { hands: [{ lx: 80, ly: 260, over: true, bow: .3 }, { lx: 220, ly: 260, over: true, bow: .3 }], held: [{ hand: 0, over: true, svg: (x, y) => rot(a, x + 80, y, BASKET(0)(0, 0)) }], face: flip ? 'tired' : 'sus', blink: blink(t, 2.4) }, breathe(t, 3));
    const crumb = t > 4.4 ? `<circle cx="160" cy="${300 + 700 * clamp((t - 4.4) / .5) ** 2}" r="10" fill="#d8a85a" stroke="${INK}" stroke-width="4"/>` : '';
    return { P, front: crumb + W_(t, 4.5, '...one crumb.', 0, -340, '#ffffff', -6, 1.0, 46) + W_(t, 1.4, 'EEP!', 0, -340, '#ffffff', 6, .5, 50) }; },

  // 3. Tempelhof, day. "So the Allies (.64) flew everything in (1.34), with a cargo plane (2.52) landing (3.06) every few minutes (3.34-4.0), day and night (4.48-4.88)."
  // Hank lugs in a flour sack and drops it: POOF, Earl is floured white -> planes roar over, Lady counts them with her head -> something drops from a plane, Earl dives: it's a lump of coal. BONK
  '3:r03_hank': (t, c) => { const { ch } = c, setT = 1.7, x = t < setT ? -600 + 600 * clamp(t / setT) : 0;
    const carry = t < setT, hands = carry ? [{ lx: 100, ly: 180, over: true, bow: .4 }, { lx: 260, ly: 180, over: true, bow: .4 }] : t < 2.4 ? [{ lx: 200, ly: 520, over: true, bow: .4 }, REST] : [{ lx: 40, ly: 140, over: true, bow: .2 }, REST];
    const P = carry ? walk(ch, t, { T: .45, S: 110, dir: 1, x0: 0, face: 'strain', hands }) : stand(ch, '34', 1, { hands, face: t < 2.4 ? 'k:happy' : 'proud', blink: blink(t, 2.3) }, breathe(t, 3));
    P.x = x;
    const sack = `<g transform="translate(${carry ? x + 180 : 280},${carry ? 60 : 930})">${box(-110, -70, 220, 140, '#e6dcc0', 16)}${txt(0, 14, 'FLOUR', 40, '#5a4a30')}</g>`;
    return { P, front: sack + LABEL(t, .55, 'THE ALLIES', 0, -640, '#ffffff', .8) + LABEL(t, 1.3, 'FLOUR • COAL • MILK', 0, -640, '#ffd23a', 1.2) + LABEL(t, 2.5, 'CARGO PLANES', 0, -640, '#ffffff', .8) + LABEL(t, 3.3, 'EVERY FEW MINUTES', 0, -640, '#ffd23a', 1.1) + LABEL(t, 4.45, 'DAY AND NIGHT', 0, -640, '#ffffff', 1.2) + W_(t, 1.75, 'THUD', 280, 700, '#ffffff', 6, .5, 50) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, poof = 1.75, dive = 3.6, bonk = 3.95, [fx, fy] = BP(c, 'fly', [-400, -1400]);
    const fl = t > poof ? `<g opacity=".9">${SOOT(0, 150).replace(/#26262a/g, '#ffffff')}</g>` : '';
    const lump = t > 3.0 && t < bonk ? COAL(1.2)(LERP(fx, 300, (t - 3.0) / (bonk - 3.0)), LERP(Math.max(fy, -1600), 120, ((t - 3.0) / (bonk - 3.0)) ** 2)) : '';
    if (t > bonk) return { P: KO_(ch, 1, t, bonk), shift: [DIVE(t, dive, 300), 0], front: COAL(1.2)(300 + 160, 960) + POOF(300, 300, (t - bonk) / .6, '#3a3a3e') + W_(t, bonk, 'BONK!', 300, -200, '#ffe24a', -8, .6, 80) + W_(t, bonk + .7, 'COAL?!', 300, 300, '#ffffff', 6, .9, 56) + FX6.stars(300, 300, t) };
    const hands = t > dive ? up2(-60) : t > poof && t < 2.5 ? [{ lx: 40, ly: 160, over: true, bow: .3 }, { lx: -40, ly: 170, over: true, bow: .3 }] : t > 3.0 ? [point(-1, 500), REST] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: t > dive ? 'delight' : t > 3.0 ? 'jawdrop' : t > poof ? 'awkward' : 'k:happy', blink: blink(t, 2), head: t > 3.0 ? -14 : 0, rot: t > dive ? 20 * SS(clamp((t - dive) / .3)) : 0 }, breathe(t, 3) + jump(t, dive, .4, 160));
    P.x = DIVE(t, dive, 300);
    return { P, front: lump + POOF(0, 300, (t - poof) / .7) + fl + W_(t, poof + .02, 'POOF!', 0, -340, '#ffffff', 6, .6, 70) + W_(t, 3.05, 'CANDY?!', 0, -340, '#ffd23a', -6, .5, 56) }; },
  '3:r03_lady': (t, c) => { const { ch } = c, cnt = t > 2.9, hd = cnt ? 26 * sin((t - 2.9) * 9) : 0;
    const P = stand(ch, '34', -1, { hands: cnt ? [{ lx: -80, ly: 320, over: true, bow: .4 }, { lx: 60, ly: 330, over: true, bow: .4 }] : [REST, REST], held: cnt ? [{ hand: 0, over: true, svg: (x, y) => box(x - 60, y - 80, 120, 160, '#e8dcc0', 6) + ln(`M${x - 40},${y - 40} L${x + 40},${y - 40} M${x - 40},${y} L${x + 30},${y}`, 4, '#8a7a5a') }] : [], face: cnt ? 'sus' : 'k:standard', blink: blink(t, 2.4), head: hd, rot: hd * .15 }, breathe(t, 3));
    return { P, front: [3.1, 3.5, 3.9, 4.3].map((s, i) => W_(t, s, String(i + 1), 0, -330, '#ffffff', i % 2 ? 6 : -6, .38, 60)).join('') + W_(t, 4.6, 'VROOOM', -300, -500, '#ffffff', -4, .8, 50) }; },

  // 4. close-up at the fence. "Throwing candy out of a cargo plane? That's crazy!" (quote)
  // floured-and-sooty Earl laughs and twirls a finger at his temple: CRAZY! -> a little parachute floats down... straight into Hank's open palm. Earl's jaw drops
  '4:r04_earl': (t, c) => { const { ch } = c, laugh = t < 1.6;
    const hands = laugh ? [{ lx: -60, ly: 520, over: true, bow: .6 }, { lx: 60, ly: 520, over: true, bow: .6 }] : t < 2.4 ? [{ lx: 90 + 30 * cos(t * 20), ly: 60 + 30 * sin(t * 20), over: true, bow: .3 }, REST] : up2(140);
    const P = stand(ch, '34', 1, { hands, face: laugh ? 'delight' : t < 2.4 ? 'k:smirk' : 'jawdrop', blink: blink(t, 2), rot: laugh ? 6 * sin(t * 14) : 0 }, breathe(t, 3) + (laugh ? 10 * abs(sin(t * 14)) : 0));
    return { P, front: SOOT(0, 150).replace(/#26262a/g, '#f4f0e6') + W_(t, .2, 'HA HA HA!', 0, -330, '#ffffff', 6, 1.2, 56) + W_(t, 1.9, 'CRAZY!', 0, -340, '#ffd23a', -6, .6, 70) + W_(t, 2.6, '...huh?', 0, -340, '#ffffff', 6, .5, 50) }; },
  '4:r04_hank': (t, c) => { const { ch } = c, got = t > 2.3;
    const P = stand(ch, '34', -1, { hands: [got ? { lx: -160, ly: 260, over: true, bow: .3 } : t > 1.9 ? { lx: -160, ly: 280, over: true, bow: .3 } : REST, REST], held: got ? [{ hand: 0, over: true, svg: (x, y) => PARA(x, y - 6, .9, t, 1 - .6 * clamp((t - 2.3) / .5)) }] : [], face: got ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: DRIFT(t, .6, 2.3, -400, -1400, -160, 260 - 6, .9, 1).replace(/^$/, '') + (t < 2.3 ? '' : '') }; },

  // 5. fence at dusk. "But the pilot (.61), Gail Halvorsen (1.30), met (2.23) some hungry kids (2.59) at the airport fence (3.73), and all he had was two sticks of gum (5.25-5.95)."
  // Hank strolls up to the fence and waves -> the kids' stomachs growl in chorus -> he pats every pocket... two sticks of gum -> breaks them up: Lady gets a piece, Earl gets the wrapper and sniffs it in bliss
  '5:r05_hank': (t, c) => { const { ch } = c, setT = 1.2, x = t < setT ? -500 + 500 * clamp(t / setT) : 0, pat = t > 4.0 && t < 5.1, gum = t > 5.1;
    const hands = t < setT ? [REST, REST] : t < 2.2 ? [{ lx: 200, ly: 60 + 40 * sin(t * 14), over: true, bow: .2 }, REST] : pat ? [{ lx: -100 + 40 * sin(t * 18), ly: 520, over: true, bow: .5 }, { lx: 110, ly: 400 + 60 * sin(t * 15), over: true, bow: .5 }] : gum ? [{ lx: 220, ly: 220, over: true, bow: .2 }, REST] : [REST, { lx: 120, ly: 470, over: true, bow: .5 }];
    const P = t < setT ? walk(ch, t, { T: .45, S: 110, dir: 1, x0: 0, face: 'k:happy', hands }) : stand(ch, '34', 1, { hands, held: gum ? [{ hand: 0, over: true, svg: GUM(t < 5.6 ? 2 : 1) }] : [], face: pat ? 'confused' : gum ? 'proud' : 'k:happy', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 5.15, .3, 40));
    P.x = x;
    return { P, front: W_(t, 1.3, 'HI, KIDS!', 0, -340, '#ffffff', -6, .9, 56) + W_(t, 4.1, 'pat pat...', 0, -340, '#ffffff', 6, .9, 46) + LABEL(t, .55, 'THE PILOT', 0, -640, '#ffffff', .7) + LABEL(t, 1.25, 'GAIL HALVORSEN', 0, -640, '#ffd23a', 1.4) + LABEL(t, 2.55, 'HUNGRY KIDS', 0, -640, '#ffffff', 1.1) + LABEL(t, 3.7, 'AIRPORT FENCE', 0, -640, '#ffffff', 1.0) + LABEL(t, 5.2, 'TWO STICKS OF GUM', 0, -640, '#ffd23a', 1.4) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, wrap = t > 5.9;
    const hands = wrap ? [{ lx: 70, ly: 230, over: true, bow: .3 }, REST] : t > 2.5 ? [{ lx: -120, ly: 140 + 20 * sin(t * 6), over: true, bow: .2 }, { lx: -40, ly: 160 + 20 * sin(t * 6 + 1), over: true, bow: .2 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, held: wrap ? [{ hand: 0, over: true, svg: WRAP }] : [], face: wrap ? 'heartEyes' : t > 5.2 ? 'delight' : t > 2.5 ? 'tired' : 'k:happy', blink: wrap ? null : blink(t, 2), head: wrap ? -8 : 0 }, breathe(t, 3) + jump(t, 5.25, .3, 60));
    return { P, front: GRUMBLE(t, 2.6, 0, 420) + W_(t, 5.95, 'sniff sniff', 0, -340, '#ffffff', 6, .7, 46) + W_(t, 2.9, 'please?', 0, -330, '#ffffff', 6, .8, 46) }; },
  '5:r05_lady': (t, c) => { const { ch } = c, got = t > 5.6;
    const P = stand(ch, '34', -1, { hands: got ? [{ lx: -40, ly: 130, over: true, bow: .3 }, REST] : [{ lx: -60, ly: 420, over: true, bow: .5 }, { lx: 60, ly: 430, over: true, bow: .5 }], held: got ? [{ hand: 0, over: true, svg: GUM(1) }] : [], face: got ? 'k:happy' : t > 2.5 ? 'tired' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: GRUMBLE(t, 2.75, 0, 420) + W_(t, 6.0, 'chomp', 0, -340, '#ffffff', -6, .5, 46) }; },

  // 6. fence, golden hour. "So he promised (.51) to drop candy (1.05) from his plane (1.97), and said he would wiggle (3.07) his wings (3.51), so they would know (4.45) it was him (4.97)."
  // hand on heart: I PROMISE -> mimes candy raining down -> arms out, wiggles like a plane -> Earl copies him, flaps, jumps... and wobbles over -> Lady claps
  '6:r06_hank': (t, c) => { const { ch } = c, wig = t > 2.9 && t < 4.6;
    const hands = t < 1.0 ? [{ lx: 40, ly: 300, over: true, bow: .3 }, REST] : t < 2.8 ? [{ lx: -140 + 40 * sin(t * 10), ly: -60 + 260 * ((t * 1.6) % 1), over: true, bow: .2 }, { lx: 140 - 40 * sin(t * 10), ly: -60 + 260 * ((t * 1.6 + .5) % 1), over: true, bow: .2 }] : wig ? WINGS(t) : [{ lx: 280, ly: 0, over: true, bow: .2 }, REST];
    const P = stand(ch, '34', 1, { hands, face: wig ? 'delight' : t < 1.0 ? 'proud' : 'k:happy', blink: blink(t, 2.3), rot: wig ? 14 * sin(t * 11) : 0 }, breathe(t, 3) + (wig ? 10 * abs(sin(t * 11)) : 0));
    return { P, front: W_(t, .45, 'I PROMISE!', 0, -340, '#ffffff', -6, .9, 56) + W_(t, 3.0, 'WIGGLE WIGGLE', 0, -360, '#ffd23a', 6, 1.5, 54) + W_(t, 4.7, "THAT'S ME!", 0, -340, '#ffffff', -6, .9, 54) +
      LABEL(t, .5, 'A PROMISE', 0, -640, '#ffffff', .9) + LABEL(t, 1.4, 'CANDY FROM THE SKY', 0, -640, '#ffd23a', 1.5) + LABEL(t, 3.05, 'WIGGLE THE WINGS', 0, -640, '#ffd23a', 1.4) + LABEL(t, 4.45, '= IT WAS HIM', 0, -640, '#ffffff', 1.1) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, cp = t > 3.5, fall = 4.6;
    if (t > fall) return { P: KO_(ch, 1, t, fall), front: FX6.stars(0, 300, t) + W_(t, fall + .3, 'wiggle...', 0, 300, '#ffffff', 6, .8, 44) };
    const P = stand(ch, '34', -1, { hands: cp ? WINGS(t, 1.3) : [REST, REST], face: cp ? 'delight' : t > 2.9 ? 'confused' : 'k:happy', blink: blink(t, 2), rot: cp ? 22 * sin(t * 13) : 0, head: t > 2.9 && !cp ? 10 : 0 }, breathe(t, 3) + jump(t, 3.7, .4, 140) + jump(t, 4.2, .4, 120));
    return { P, front: W_(t, 3.6, 'VRRRM!', 0, -340, '#ffffff', -6, .8, 56) }; },
  '6:r06_lady': (t, c) => { const { ch } = c, clap = t > 4.8;
    const P = stand(ch, '34', -1, { hands: clap ? [{ lx: -30 - 30 * abs(sin(t * 18)), ly: 260, over: true, bow: .3 }, { lx: 30 + 30 * abs(sin(t * 18)), ly: 260, over: true, bow: .3 }] : t > 1.1 && t < 2.8 ? up2(60) : [REST, REST], face: clap ? 'k:happy' : t > 1.1 && t < 2.8 ? 'delight' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + (t > 1.1 && t < 2.8 ? 10 * abs(sin(t * 10)) : 0));
    return { P, front: W_(t, 1.3, 'CANDY!', 0, -340, '#ffd23a', 6, .8, 56) }; },

  // 7. fence from above, day. "Soon thousands of kids (.46-1.10) waited at the fence (1.88), other pilots (2.52) joined in (2.92), and they dropped (4.32) over twenty tons (4.80-5.06) of candy (5.52)."
  // everyone waves white hankies at the sky -> Hank salutes the passing planes -> it RAINS parachutes: Lady's basket fills up without her even looking, Earl runs in circles and catches... one on the head. BONK
  '7:r07_hank': (t, c) => { const { ch } = c, sal = t > 2.4 && t < 3.6;
    const hands = sal ? [{ lx: 40, ly: 140, over: true, bow: .2 }, REST] : t > 4.2 ? up2(20) : [{ lx: 200, ly: 40 + 60 * sin(t * 9), over: true, bow: .2 }, REST];
    const P = stand(ch, '34', 1, { hands, face: sal ? 'proud' : t > 4.2 ? 'delight' : 'k:happy', blink: blink(t, 2.3), head: -12 }, breathe(t, 3) + (t > 4.2 ? 12 * abs(sin(t * 10)) : 0));
    return { P, front: LABEL(t, .4, 'THOUSANDS OF KIDS', 0, -640, '#ffffff', 1.9) + LABEL(t, 2.45, 'OTHER PILOTS JOINED', 0, -640, '#ffffff', 1.7) + LABEL(t, 4.3, 'OVER 20 TONS', 0, -640, '#ffd23a', 1.2) + LABEL(t, 5.5, 'OF CANDY!', 0, -640, '#ffd23a', .8) }; },
  '7:r07_lady': (t, c) => { const { ch } = c, rain = 4.2, n = t > rain ? Math.min(12, Math.floor((t - rain - .6) * 7)) : 0;
    const P = stand(ch, '34', -1, { hands: t > rain ? [{ lx: -80, ly: 330, over: true, bow: .3 }, { lx: 80, ly: 330, over: true, bow: .3 }] : [{ lx: -200, ly: 40 + 60 * sin(t * 9), over: true, bow: .2 }, REST], held: t > rain ? [{ hand: 0, over: true, svg: (x, y) => BASKET(Math.max(0, n))(x + 80, y - 20) }] : [], face: t > rain ? 'k:smirk' : 'k:happy', blink: blink(t, 2.4), head: t > rain ? 10 : -12 }, breathe(t, 3));
    const ps = t > rain ? Array.from({ length: 7 }, (_, i) => DRIFT(t, rain + i * .2, rain + .9 + i * .2, -300 + 140 * i, -1300, 80, 250, .7, i)).filter((s, i) => t < rain + .9 + i * .2).join('') : '';
    return { P, front: ps }; },
  '7:r07_earl': (t, c) => { const { ch } = c, rain = 4.2, bonk = 5.55;
    const rainSky = t > rain ? Array.from({ length: 16 }, (_, i) => DRIFT(t, rain + (i % 8) * .12 + (i > 7 ? .5 : 0), rain + 2.2 + i * .06, -1000 + 130 * i, -1300 - (i % 3) * 150, -900 + 120 * i + 100 * sin(i), 950, .75, i)).join('') : '';
    if (t > bonk) return { P: KO_(ch, -1, t, bonk), front: rainSky + CHOC(1.0, 30)(-200, 990) + W_(t, bonk, 'BONK!', 0, -200, '#ffe24a', -8, .6, 80) + FX6.stars(-100, 300, t) };
    const run = t > 4.4, x = run ? 300 * sin((t - 4.4) * 5) : 0;
    const P = run ? stand(ch, '34', cos((t - 4.4) * 5) > 0 ? 1 : -1, { hands: up2(-40 + 40 * sin(t * 16)), face: 'delight', blink: null, rot: 10 * sin(t * 10) }, 40 * abs(sin(t * 10))) : stand(ch, '34', 1, { hands: [{ lx: 200, ly: 40 + 60 * sin(t * 9 + 1), over: true, bow: .2 }, REST], face: 'k:happy', blink: blink(t, 2), head: -12 }, breathe(t, 3));
    P.x = x;
    const hit = t > 5.1 ? PARA(x, LERP(-900, 100, (t - 5.1) / (bonk - 5.1)), .8, t, 1) : '';
    return { P, front: rainSky + hit + W_(t, .5, 'WE ARE HERE!', 0, -340, '#ffffff', -6, 1.2, 50) + W_(t, 4.5, 'MINE! MINE! MINE!', 0, -340, '#ffffff', 6, 1.0, 50) }; },

  // 8. the street, roadblock UP, bunting. "You see (.38), the blockade failed (1.02-1.22), and the kids of Berlin (2.16-2.52) called him Uncle Wiggly Wings (3.36-4.02)."
  // Hank: YOU SEE... -> barrier's up, Earl and Lady cheer -> fan letters rain down on Hank until he's buried to the chin, still smiling
  '8:r08_hank': (t, c) => { const { ch } = c, H = 720 * SS(clamp((t - 2.2) / 2.0));
    const P = stand(ch, '34', 1, { hands: t < 1.4 ? shrug(clamp(t / .3)) : t < 2.2 ? [point(1, 120), REST] : up2(-60 + .1 * H), face: t < 1.4 ? 'k:smirk' : t > 3.3 ? 'delight' : 'jawdrop', blink: blink(t, 2.3) }, breathe(t, 3));
    let pile = '';
    for (let i = 0; i < 30; i++) { const row = Math.floor(i / 5), yy = 1010 - 40 - row * 120, xx = -200 + (i % 5) * 100 + (row % 2) * 40; if (1010 - yy < H) pile += ENV(xx, yy, ((i * 37) % 40) - 20); }
    const fall = t > 2.0 && t < 4.6 ? Array.from({ length: 8 }, (_, i) => { const ph = ((t - 2.0) * 1.3 + i / 8) % 1; return ENV(-300 + 85 * i, -700 + 1500 * ph, (t * 200 + i * 40) % 360); }).join('') : '';
    return { P, front: pile + fall + W_(t, .3, 'YOU SEE...', 0, -340, '#ffffff', -6, 1.0, 60) + LABEL(t, .95, 'THE BLOCKADE FAILED', 0, -640, '#7ad84a', 1.3) + LABEL(t, 2.1, 'THE KIDS OF BERLIN', 0, -640, '#ffffff', 1.2) + LABEL(t, 3.3, 'UNCLE WIGGLY WINGS', 0, -640, '#ffd23a', 1.6) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, cheer = t > 1.0 && t < 2.6, thr = t > 2.4;
    const P = stand(ch, '34', -1, { hands: cheer ? up2(-20 + 40 * sin(t * 14)) : thr ? [{ lx: -260, ly: 40 + 160 * abs(sin(t * 7)), over: true, bow: .2 }, REST] : [REST, REST], face: cheer ? 'delight' : thr ? 'k:happy' : 'k:standard', blink: blink(t, 2) }, breathe(t, 3) + jump(t, 1.1, .4, 120) + jump(t, 1.7, .4, 100));
    return { P, front: W_(t, 1.1, 'HOORAY!', 0, -340, '#ffffff', 6, 1.0, 62) + W_(t, 3.4, 'DEAR UNCLE...', 0, -340, '#ffffff', -6, 1.0, 46) }; },
  '8:r08_lady': (t, c) => { const { ch } = c, cheer = t > 1.0;
    const P = stand(ch, '34', -1, { hands: cheer ? [{ lx: -200, ly: 60 + 50 * sin(t * 10), over: true, bow: .2 }, { lx: 120, ly: 260, over: true, bow: .3 }] : [REST, REST], held: cheer ? [{ hand: 1, over: true, svg: (x, y) => ENV(x, y, -10) }] : [], face: cheer ? 'k:happy' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + jump(t, 1.2, .4, 90));
    return { P, front: '' }; },

  // 9. an airshow decades later. "And the pilot (.55)? He lived to a hundred and one (1.15-1.49), and kept dropping (2.45-2.63) candy (2.99) for kids (3.69) until he was in his nineties (4.85)."
  // old Hank waves to the crowd and does his wing wiggle -> one more parachute floats down -> grown-up Earl braces, eyes shut... and CATCHES it. FINALLY! (loop back to 1948)
  '9:r09_hank': (t, c) => { const { ch } = c, wig = t > 1.5 && t < 2.6;
    const P = stand(ch, '34', 1, { hands: wig ? WINGS(t, .6) : t < 1.5 ? [{ lx: 200, ly: 60 + 40 * sin(t * 9), over: true, bow: .2 }, REST] : t > 5.4 ? [{ lx: 200, ly: 80, over: true, bow: .2 }, REST] : [point(1, 400), REST], face: wig ? 'delight' : t > 5.4 ? 'proud' : 'k:happy', blink: blink(t, 2.3), rot: wig ? 9 * sin(t * 11) : 0 }, breathe(t, 3));
    return { P, front: W_(t, 5.5, 'THUMBS UP!', 0, -340, '#ffffff', 6, .9, 50) + LABEL(t, .45, 'THE PILOT?', 0, -640, '#ffffff', .8) + LABEL(t, 1.3, 'LIVED TO 101', 0, -640, '#ffd23a', 1.1) + LABEL(t, 2.45, 'STILL DROPPING CANDY', 0, -640, '#ffffff', 2.3) + LABEL(t, 4.8, 'INTO HIS 90s', 0, -640, '#ffd23a', 1.4) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, catchT = 5.3, brace = t > 3.6 && t < catchT, got = t > catchT;
    const p = !got ? DRIFT(t, 2.5, catchT, -700, -1700, 0, -60, 1.0, 1) : '';
    const hands = got ? [CATCH, { lx: -160, ly: 120, over: true, bow: .15 }] : brace ? [{ lx: 140, ly: 20, over: true, bow: .2 }, { lx: -140, ly: 20, over: true, bow: .2 }] : t > 2.6 ? [point(-1, 500), REST] : [REST, REST];
    const P = stand(ch, '34', 1, { hands, held: got ? [{ hand: 0, over: true, svg: (x, y) => PARA(x, y + 10, 1.0, t, 1 - .5 * clamp((t - catchT) / .5)) }] : [], face: got ? 'heartEyes' : brace ? 'strain' : t > 2.6 ? 'jawdrop' : 'k:happy', blink: brace ? null : blink(t, 2), head: t > 2.6 && t < catchT ? -14 : 0 }, breathe(t, 3) + jump(t, catchT + .2, .45, 180) + jump(t, catchT + .8, .4, 120));
    return { P, front: p + W_(t, 3.7, 'not again... not again...', 0, -340, '#ffffff', -6, 1.4, 40) + W_(t, catchT + .15, 'FINALLY!!!', 0, -380, '#ffd23a', 6, 2.1, 80) + (got ? FX7.hearts(0, -100, t) : '') }; },
  '9:r09_lady': (t, c) => { const { ch } = c, catchT = 5.3;
    const P = stand(ch, '34', -1, { hands: t > catchT ? [{ lx: -30 - 30 * abs(sin(t * 18)), ly: 260, over: true, bow: .3 }, { lx: 30 + 30 * abs(sin(t * 18)), ly: 260, over: true, bow: .3 }] : t > 4.4 ? [{ lx: -120, ly: 60, over: true, bow: .2 }, REST] : [{ lx: -200, ly: 60 + 40 * sin(t * 9), over: true, bow: .2 }, REST], face: t > catchT ? 'k:happy' : t > 4.4 ? 'sus' : 'k:happy', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 4.5, 'I got i-', 0, -340, '#ffffff', 6, .6, 46) + W_(t, catchT + .3, 'WELL DONE!', 0, -340, '#7ad84a', -6, 1.2, 50) }; },
};
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
