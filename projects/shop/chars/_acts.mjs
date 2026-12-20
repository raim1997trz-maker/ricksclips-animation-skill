// THE SHOPPING CART (Oklahoma City 1937): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Earl insists on carrying everything in his arms - a tower of cans that always collapses (CRASH) - even when he finally has a cart.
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

// ---- CART helpers
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const SS = k => k * k * (3 - 2 * k);
const LERP = (a, b, u) => a + (b - a) * clamp(u);
const BP = (c, n, def) => pt(c, n, def);
const GY = 1010;                                                                          // the floor line in rig coords
const WIRE = '#8a929c';
const POOF = (x, y, u, col = '#f4f0e6') => u <= 0 || u > 1 ? '' : Array.from({ length: 9 }, (_, i) => { const a = i * 0.7, r = 40 + 230 * u; return `<circle cx="${x + cos(a) * r}" cy="${y + sin(a) * r * .6 - 80 * u}" r="${60 + 50 * u}" fill="${col}" stroke="${INK}" stroke-width="5" opacity="${1 - u}"/>`; }).join('');
const GOODS = ['#d8402a', '#f2c02a', '#2a7ad0', '#3aa05a', '#f08a2a', '#9a4ac0', '#ffffff'];
// one grocery item (can or box) centred at x,y
const ITEM = (x, y, i, s = 1, a = 0) => { const c = GOODS[i % GOODS.length];
  return i % 2 ? `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-28, -36, 56, 72, c, 8)}${box(-28, -10, 56, 22, '#ffffff', 0)}</g>`
    : `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-34, -44, 68, 88, c, 6)}${box(-24, -24, 48, 26, '#ffffff', 4)}</g>`; };
const LOADF = (x0, y0, w, n, seed = 0) => Array.from({ length: n }, (_, i) => ITEM(x0 + ((i * 37 + seed * 13) % Math.max(1, w)), y0 - Math.floor(i / 5) * 46, i + seed, .8, ((i * 23) % 30) - 15)).join('');
// Goldman's 1937 folding-chair cart, side view. (x,y) = floor under the middle, dir = the side the shopper pushes toward
const CART37 = (x, y, s = 1, dir = 1, load = 0, t = 0, roll = 0) => { const w = 170, rr = 34, sp = roll * 6;
  const wh = dx => `<g transform="translate(${dx},${-rr}) rotate(${sp * 57})"><circle r="${rr}" fill="#2a2a2e" stroke="${INK}" stroke-width="7"/><path d="M-${rr - 8},0 L${rr - 8},0 M0,-${rr - 8} L0,${rr - 8}" stroke="#8a8a8a" stroke-width="5"/></g>`;
  const bsk = (yy, bw, bh) => `${box(-bw / 2, yy - bh, bw, bh, '#c8964e', 10)}` + Array.from({ length: 5 }, (_, i) => `<path d="M${-bw / 2 + (i + 1) * bw / 6},${yy - bh + 6} L${-bw / 2 + (i + 1) * bw / 6},${yy - 6}" stroke="#8a5a2a" stroke-width="5"/>`).join('') + `<path d="M${-bw / 2 + 8},${yy - bh / 2} L${bw / 2 - 8},${yy - bh / 2}" stroke="#8a5a2a" stroke-width="5"/>`;
  let o = `<g transform="translate(${x},${y}) scale(${dir * s},${s})">`;
  o += ln(`M${-w},${-rr} L${-w + 20},-560 L${-w - 30},-600 M${w},${-rr} L${w - 10},-300 M${-w + 10},-300 L${w - 10},-300 M${-w + 16},-470 L${w - 30},-470`, 10, WIRE);
  o += bsk(-300, 330, 120) + bsk(-470, 280, 100);
  if (load) o += LOADF(-130, -420, 260, Math.min(10, load), 1) + (load > 5 ? LOADF(-110, -560, 220, Math.min(8, load - 5), 2) : '');
  o += ln(`M${-w - 40},-600 L${-w - 60},-620`, 14, '#7a4a2a') + wh(-w) + wh(w) + '</g>'; return o; };
// a modern wire cart, side view
const CARTM = (x, y, s = 1, dir = 1, load = 0, t = 0, roll = 0) => { const rr = 26;
  const wh = dx => `<circle cx="${dx}" cy="${-rr}" r="${rr}" fill="#2a2a2e" stroke="${INK}" stroke-width="6"/>`;
  let o = `<g transform="translate(${x},${y}) scale(${dir * s},${s})">`;
  if (load) o += Array.from({ length: load }, (_, i) => ITEM(-150 + (i * 53) % 300, -560 - Math.floor(i / 6) * 70 - 20 * sin(i), i, 1.1, ((i * 31) % 40) - 20)).join('');
  o += `<path d="M-220,-560 L230,-560 L190,-300 L-170,-300 Z" fill="rgba(200,210,220,.35)" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`;
  o += Array.from({ length: 8 }, (_, i) => `<path d="M${-200 + i * 56},-556 L${-160 + i * 48},-304" stroke="${WIRE}" stroke-width="5"/>`).join('') + `<path d="M-205,-470 L215,-470 M-190,-385 L200,-385" stroke="${WIRE}" stroke-width="5"/>`;
  o += ln('M-170,-300 L-180,-90 L200,-90 L190,-300 M-180,-90 L-200,-30 M200,-90 L210,-30', 9, WIRE) + ln('M-220,-560 L-280,-620', 9, WIRE) + ln('M-290,-630 L-270,-610', 22, '#d83a2a');
  o += wh(-190) + wh(210) + '</g>'; return o; };
// folding chair -> + wheels -> + baskets (stage 0..2, u = pop-in of the newest stage)
const CHAIRC = (x, y, s = 1, stage = 0, u = 1) => { let o = `<g transform="translate(${x},${y}) scale(${s})">`;
  o += ln('M-150,0 L120,-560 M150,0 L-60,-330 M-170,-330 L150,-330 M120,-560 L90,-620', 12, WIRE) + `<path d="M-170,-345 L150,-345 L140,-320 L-160,-320 Z" fill="#a8763e" stroke="${INK}" stroke-width="7"/>` + `<path d="M70,-560 L150,-560 L140,-440 L60,-440 Z" fill="#a8763e" stroke="${INK}" stroke-width="7"/>`;
  if (stage >= 1) { const k = stage > 1 ? 1 : ease.back(clamp(u)); o += [-150, 150].map(dx => `<circle cx="${dx}" cy="-34" r="${38 * k}" fill="#2a2a2e" stroke="${INK}" stroke-width="7"/>`).join(''); }
  if (stage >= 2) { const k = ease.back(clamp(u)); o += `<g transform="translate(0,-330) scale(${k})">${box(-160, -120, 320, 120, '#c8964e', 10)}</g><g transform="translate(40,-470) scale(${k})">${box(-130, -100, 260, 100, '#c8964e', 10)}</g>`; }
  return o + '</g>'; };
// a tower of cans held in front of the body; after crash they burst and roll on the floor
const TOWER = (x, y, n, t, crash = 99, seed = 0) => { let o = '';
  for (let i = 0; i < n; i++) { const bx = x + ((i % 2) * 2 - 1) * 8 * sin(t * 3 + i), by = y - i * 74;
    if (t < crash) { o += ITEM(bx + 6 * sin(t * 5 + i * .7) * i * .3, by, i + seed, 1, 4 * sin(t * 4 + i)); continue; }
    const u = t - crash, vx = ((i * 97 + seed * 31) % 400 - 200) * 1.6, x1 = bx + vx * Math.min(u, .9), yy = Math.min(GY - 40, by - 500 * u + 2400 * u * u);
    o += ITEM(x1, yy, i + seed, 1, u * 600 * (i % 2 ? 1 : -1)); }
  return o; };
const STROLLER = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-160,-300 A160,140 0 0,0 160,-300 Z" fill="#5a7ac8" stroke="${INK}" stroke-width="8"/><path d="M-160,-300 A150,150 0 0,1 0,-450 L0,-300 Z" fill="#3a5aa8" stroke="${INK}" stroke-width="8"/>` +
  ln('M150,-300 L240,-470 L280,-470', 10, WIRE) + `<circle cx="-110" cy="-50" r="50" fill="#2a2a2e" stroke="${INK}" stroke-width="7"/><circle cx="110" cy="-50" r="50" fill="#2a2a2e" stroke="${INK}" stroke-width="7"/>` + ln('M-110,-50 L-60,-170 M110,-50 L60,-170', 8, WIRE) + '</g>';
const MEGA = (x, y) => `<g transform="translate(${x},${y}) rotate(-20)"><path d="M0,-20 L160,-70 L160,70 L0,20 Z" fill="#e8c030" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${box(-50, -14, 52, 28, '#2a2a2e', 6)}</g>`;
const CLIP = (x, y) => box(x - 70, y - 90, 140, 180, '#a8763e', 8) + box(x - 56, y - 70, 112, 150, '#f6f0e0', 4) + ln(`M${x - 40},${y - 30} L${x + 40},${y - 30} M${x - 40},${y} L${x + 30},${y} M${x - 40},${y + 30} L${x + 36},${y + 30}`, 4, '#7a7a7a');
const BULB = (x, y, u) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.back(clamp(u * 3))})"><circle r="70" fill="#ffe24a" stroke="${INK}" stroke-width="8"/>${box(-30, 60, 60, 40, '#9a9a9a', 6)}` + [0, 1, 2, 3, 4, 5].map(i => ln(`M${100 * cos(i * 1.05)},${100 * sin(i * 1.05)} L${140 * cos(i * 1.05)},${140 * sin(i * 1.05)}`, 8, '#ffe24a')).join('') + '</g>';
const BILLS = (t, t0, n = 14) => t < t0 ? '' : Array.from({ length: n }, (_, i) => { const ph = ((t - t0) * .7 + i / n) % 1, x = -700 + (i * 113) % 1400 + 60 * sin(t * 3 + i), y = -1300 + 2400 * ph;
  return `<g transform="translate(${x},${y}) rotate(${(t * 140 + i * 50) % 360})">${box(-60, -28, 120, 56, '#6ab04a', 6)}<circle r="16" fill="none" stroke="${INK}" stroke-width="5"/>${txt(0, 9, '$', 26, '#ffffff')}</g>`; }).join('');
const BEARD = `<path d="M-90,200 Q-100,330 0,380 Q100,330 90,200 Q40,260 0,250 Q-40,260 -90,200 Z" fill="#f4f4f4" stroke="${INK}" stroke-width="6"/>`;
const PUSH = (dir) => [{ lx: dir * 250, ly: 420, over: true, bow: .3 }, { lx: dir * 230, ly: 440, over: true, bow: .3 }];
const CRASHW = (t, t0, x = 0, y = 200) => W_(t, t0, 'CRASH!', x, y, '#ffe24a', -8, .8, 96);

const ACT = {
  // 1. the store, 1937. "In 1937 (.18), a grocery store owner (1.8-2.48) in Oklahoma (3.10) hired (3.28) fake shoppers (3.84-4.10), just to push empty carts (5.18-5.62) around his store (6.58) all day (6.84-7.10)."
  // a hired actor in a boater pushes an EMPTY cart past the shelves, grinning too hard, and mimes grabbing air off the shelf -> Hank times it with a stopwatch -> the greeter pushes another empty cart
  '1:r01_earl': (t, c) => { const { ch } = c, T = 7.9, half = 4.2, dir = t < half ? 1 : -1, x = t < half ? -380 + 170 * t : -380 + 170 * half - 170 * (t - half), mime = t > 5.4 && t < 6.6;
    const hands = mime ? [{ lx: dir * 160 + 60 * sin(t * 9), ly: 80, over: true, bow: .2 }, PUSH(dir)[1]] : PUSH(dir);
    const P = walk(ch, t, { T: .45, S: 76, dir, x0: 0, face: mime ? 'delight' : 'k:happy', hands }); P.x = x;
    return { P, front: CART37(x + dir * 470, GY, .95, dir, 0, t, x / 100) + W_(t, 5.5, 'Mmm, lovely soup!', x, -340, '#ffffff', -6, 1.2, 46) + W_(t, 3.9, 'la la la~', x, -330, '#ffffff', 6, 1.0, 46) }; },
  '1:r01_hank': (t, c) => { const { ch } = c, watch = t > 3.2;
    const P = stand(ch, '34', 1, { hands: watch ? [{ lx: 120, ly: 230, over: true, bow: .3 }, { lx: -60, ly: 360, over: true, bow: .4 }] : [{ lx: -60, ly: 380, over: true, bow: .4 }, REST], held: watch ? [{ hand: 0, over: true, svg: (x, y) => `<circle cx="${x}" cy="${y}" r="46" fill="#e8c030" stroke="${INK}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="34" fill="#ffffff" stroke="${INK}" stroke-width="4"/>` + ln(`M${x},${y} L${x + 26 * sin(t * 6)},${y - 26 * cos(t * 6)}`, 5, INK) }] : [{ hand: 0, over: true, svg: CLIP }], face: watch ? 'sus' : 'k:smirk', blink: blink(t, 2.3), head: watch ? 8 : 0 }, breathe(t, 3));
    return { P, front: LABEL(t, .15, '1937', 0, -640, '#ffd23a', 1.5) + LABEL(t, 1.75, 'STORE OWNER', 0, -640, '#ffffff', 1.2) + LABEL(t, 3.0, 'OKLAHOMA', 0, -640, '#ffffff', .8) + LABEL(t, 3.8, 'FAKE SHOPPERS', 0, -640, '#ff5a3a', 1.4) + LABEL(t, 5.3, 'EMPTY CARTS', 0, -640, '#ffd23a', 1.4) + LABEL(t, 6.8, 'ALL DAY', 0, -640, '#ffffff', 1.1) + W_(t, 4.0, 'tick tick', 120, -300, '#ffffff', 6, 1.0, 40) }; },
  '1:r01_lady': (t, c) => { const { ch } = c, x = 120 * sin(t * 1.3);
    const P = stand(ch, '34', -1, { hands: PUSH(-1), face: 'delight', blink: blink(t, 2.4), x }, breathe(t, 3) + 8 * abs(sin(t * 6)));
    return { P, front: CART37(x - 460, GY, .9, -1, 0, t, x / 100) + W_(t, 6.3, 'what a day to shop!', 0, -340, '#ffffff', 6, 1.2, 44) }; },

  // 2. the store. "His name was Sylvan Goldman (.98-1.38), and he noticed (2.36) that shoppers (2.84) stopped buying (3.02-3.48) as soon as their baskets (4.84) got too heavy (5.46-5.70)."
  // Goldman studies the shoppers with his clipboard -> Earl stacks cans in his arms, higher and higher, wobbling -> CRASH -> Lady puts her heavy basket down and walks off
  '2:r02_earl': (t, c) => { const { ch } = c, n = Math.min(7, 1 + Math.floor(Math.max(0, t - 1.0) * 1.5)), crash = 5.55;
    if (t > crash + .1) return { P: KO_(ch, -1, t, crash + .1), front: TOWER(120, 380, n, t, crash) + CRASHW(t, crash, 0, 100) + FX6.stars(0, 300, t) };
    const P = stand(ch, '34', 1, { hands: [{ lx: 60, ly: 330, over: true, bow: .3 }, { lx: 180, ly: 330, over: true, bow: .3 }], face: n > 5 ? 'strain' : n > 3 ? 'awkward' : 'k:happy', blink: blink(t, 2), rot: n > 4 ? 6 * sin(t * 7) : 0 }, breathe(t, 3));
    return { P, front: TOWER(120, 380, n, t, crash) + W_(t, 3.4, 'just one more...', 0, -340, '#ffffff', 6, 1.2, 44) + W_(t, 4.9, 'whoa whoa...', 0, -340, '#ffffff', -6, .6, 48) }; },
  '2:r02_hank': (t, c) => { const { ch } = c, write = t > 2.2 && t < 5.0;
    const P = stand(ch, '34', 1, { hands: [write ? { lx: 120 + 40 * sin(t * 30), ly: 270 + 20 * cos(t * 23), over: true, bow: .4 } : { lx: 60, ly: 330, over: true, bow: .4 }, { lx: 140, ly: 300, over: true, bow: .4 }], held: [{ hand: 1, over: true, svg: CLIP }], face: t > 5.6 ? 'jawdrop' : write ? 'sus' : 'k:smirk', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, 2.4, 'hmm...', 0, -340, '#ffffff', -6, .8, 50) + LABEL(t, .9, 'SYLVAN GOLDMAN', 0, -640, '#ffd23a', 1.4) + LABEL(t, 2.8, 'SHOPPERS STOPPED BUYING', 0, -640, '#ffffff', 1.9) + LABEL(t, 4.8, 'BASKETS TOO HEAVY', 0, -640, '#ff5a3a', 1.6) }; },
  '2:r02_lady': (t, c) => { const { ch } = c, drop = 4.9, go = t > 5.5, x = go ? 380 * clamp((t - 5.5) / .9) : 0;
    const hands = t < drop ? [{ lx: -120, ly: 430 + 8 * sin(t * 2), over: true, bow: .5 }, REST] : [REST, REST];
    const bsk = t < drop ? `<g transform="translate(-130,${470})">${box(-110, -20, 220, 120, '#c8964e', 10)}${LOADF(-80, -20, 160, 6, 3)}${ln('M-100,-20 Q0,-150 100,-20', 9, '#8a5a2a')}</g>` : `<g transform="translate(-200,${GY - 120})">${box(-110, -20, 220, 120, '#c8964e', 10)}${LOADF(-80, -20, 160, 6, 3)}</g>`;
    const P = go ? walk(ch, t, { T: .4, S: 70, dir: 1, x0: 0, face: 'k:smirk', hands: [REST, REST] }) : stand(ch, '34', -1, { hands, face: t < drop ? 'tired' : 'sus', blink: blink(t, 2.4), rot: t < drop ? -6 : 0 }, breathe(t, 3) + (t < drop ? 10 * abs(sin(t * 3)) : 0));
    P.x = x;
    return { P, front: bsk + W_(t, 3.0, 'ugh, heavy...', 0, -330, '#ffffff', 6, 1.2, 46) + W_(t, 5.0, 'forget it.', x, -340, '#ffffff', -6, 1.0, 48) }; },

  // 3. the office, late at night. "So one night (.41-.61), he looked at a folding chair (1.59-1.79), put wheels (2.55) on its legs (3.13), and stuck two baskets (4.05-4.29) on top (4.93)."
  // Earl, the night watchman, snores on a folding chair -> Goldman stares at it: DING (light bulb) -> tips Earl off -> POP wheels -> POP baskets -> TA-DA, the first shopping cart
  '3:r03_hank': (t, c) => { const { ch } = c, idea = 1.65, tip = 2.1;
    const hands = t < idea ? [{ lx: 40, ly: 280, over: true, bow: .4 }, REST] : t < tip + .4 ? [{ lx: 330, ly: 380, over: true, bow: .3 }, REST] : t < 4.9 ? [{ lx: 280, ly: 300 + 40 * abs(sin(t * 8)), over: true, bow: .3 }, { lx: 240, ly: 340, over: true, bow: .3 }] : up2(60);
    const P = stand(ch, '34', 1, { hands, face: t < idea ? 'sus' : t < 4.9 ? 'delight' : 'proud', blink: blink(t, 2.3), head: t < idea ? 10 : 0 }, breathe(t, 3) + jump(t, idea, .3, 60) + jump(t, 4.95, .35, 90));
    const stage = t < 2.55 ? 0 : t < 4.05 ? 1 : 2, u = stage === 1 ? (t - 2.55) / .4 : (t - 4.05) / .4;
    return { P, front: (t < tip ? '' : CHAIRC(330, GY, .95, stage, u)) + BULB(0, -480, t > idea && t < 3.0 ? (t - idea) : 0) + POOF(330, GY - 60, (t - 2.55) / .5, '#ffffff') + POOF(330, GY - 400, (t - 4.05) / .5, '#ffffff') +
      W_(t, 2.6, 'POP!', 330, 860, '#ffffff', 6, .5, 60) + W_(t, 4.1, 'POP! POP!', 330, 400, '#ffffff', -6, .6, 60) + W_(t, 4.95, 'TA-DA!', 0, -360, '#ffd23a', 6, .9, 70) +
      LABEL(t, .35, 'ONE NIGHT', 0, -640, '#ffffff', 1.0) + LABEL(t, 1.5, 'A FOLDING CHAIR', 0, -640, '#ffd23a', .9) + LABEL(t, 2.5, '+ WHEELS', 0, -640, '#ffffff', 1.4) + LABEL(t, 4.0, '+ 2 BASKETS', 0, -640, '#ffffff', 1.0) + LABEL(t, 5.0, 'THE FIRST SHOPPING CART', 0, -640, '#ffd23a', .6) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, tip = 2.1;
    if (t < tip) return { P: stand(ch, '34', -1, { hands: [{ lx: -80, ly: 430, over: true, bow: .6 }, { lx: 60, ly: 440, over: true, bow: .6 }], face: 'tired', blink: null, rot: -6 + 2 * sin(t * 2), x: 30 }, 330 + 6 * sin(t * 2)), front: CHAIRC(30, GY, .95, 0) + FX6.zzz(60, -60, t) };
    if (t < 4.3) return { P: KO_(ch, 1, t, tip, { x: -60 }), front: W_(t, tip + .05, 'WHUMP!', 30, 500, '#ffffff', -8, .6, 70) + FX6.stars(-40, 600, t) };
    const P = stand(ch, '34', 1, { hands: [REST, REST], face: t > 4.9 ? 'jawdrop' : 'confused', blink: blink(t, 2), x: 30, rot: 8 * sin(t * 4) * clamp(5.0 - t) }, breathe(t, 3));
    return { P, front: W_(t, 4.4, 'huh? wha...', 30, -330, '#ffffff', 6, .8, 46) }; },

  // 4. close-up. "A chair with wheels for groceries? Nobody will push that!" (quote)
  // Earl laughs at the cart and leans his elbow on it -> it rolls away under him -> SPLAT on the checker floor. Hank just raises an eyebrow
  '4:r04_earl': (t, c) => { const { ch } = c, lean = 2.3, slip = 2.75, cx = t < slip ? 420 : 420 + 900 * (t - slip) ** 1.4;
    if (t > slip) return { P: KO_(ch, 1, t, slip), front: CART37(cx, GY, .9, 1, 0, t, cx / 80) + W_(t, slip + .05, 'WHOA-', 200, -200, '#ffffff', 6, .5, 60) + W_(t, slip + .4, 'SPLAT', 300, 600, '#ffe24a', -8, .6, 70) };
    const hands = t < 1.9 ? [{ lx: -60, ly: 520, over: true, bow: .6 }, { lx: 60, ly: 520, over: true, bow: .6 }] : t < lean ? [point(1, 100), REST] : [{ lx: 300, ly: 400, over: true, bow: .3 }, REST];
    const P = stand(ch, '34', 1, { hands, face: t < 1.9 ? 'delight' : t < lean ? 'k:smirk' : 'k:smirk', blink: blink(t, 2), rot: t < 1.9 ? 6 * sin(t * 14) : t > lean ? 14 : 0 }, breathe(t, 3) + (t < 1.9 ? 10 * abs(sin(t * 14)) : 0));
    return { P, front: CART37(cx, GY, .9, 1, 0, t, 0) + W_(t, .2, 'HA HA HA!', 0, -330, '#ffffff', 6, 1.4, 56) + W_(t, 2.0, 'NOBODY!', 0, -340, '#ffd23a', -6, .7, 64) }; },
  '4:r04_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330, over: true, bow: .4 }, { lx: 60, ly: 340, over: true, bow: .4 }], face: t > 2.9 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 3.0, '...uh huh.', 0, -330, '#ffffff', -6, .5, 46) }; },

  // 5. the store from above. "And at first (.52-.66), nobody did (1.22-1.40). Men (1.88) said it made them look weak (2.88-3.08), and women (3.78) said they had pushed enough baby strollers (5.18-5.46)."
  // Hank offers the cart, nobody takes it -> Earl flexes: I'M NOT WEAK! and lifts a can tower -> CRASH -> Lady mimes pushing a pram: NO MORE STROLLERS!
  '5:r05_hank': (t, c) => { const { ch } = c, offer = t > .5 && t < 3.6;
    const P = stand(ch, '34', 1, { hands: offer ? PUSH(1) : [REST, REST], face: t > 1.2 && t < 1.9 ? 'tired' : t > 5.3 ? 'jawdrop' : offer ? 'k:happy' : 'sus', blink: blink(t, 2.3), head: t > 1.2 && t < 1.9 ? 12 : 0 }, breathe(t, 3));
    return { P, front: CART37(470, GY, .9, 1, 0, t, 0) + W_(t, .6, 'anyone? free cart!', 0, -340, '#ffffff', 6, 1.0, 44) + W_(t, 1.3, '*cricket*', 0, -300, '#ffffff', -6, .6, 40) +
      LABEL(t, .45, 'AT FIRST...', 0, -640, '#ffffff', .8) + LABEL(t, 1.2, 'NOBODY', 0, -640, '#ff5a3a', .7) + LABEL(t, 1.85, 'MEN: "LOOKS WEAK"', 0, -640, '#ffffff', 1.8) + LABEL(t, 3.75, 'WOMEN: "ENOUGH STROLLERS"', 0, -640, '#ffffff', 2.6) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, flex = t > 1.9 && t < 2.9, crash = 3.35, n = t > 2.9 ? Math.min(7, 3 + Math.floor((t - 2.9) * 12)) : 0;
    if (t > crash + .1) return { P: KO_(ch, -1, t, crash + .1), front: TOWER(60, 380, 7, t, crash, 4) + CRASHW(t, crash) + FX6.stars(0, 300, t) };
    const hands = flex ? [{ lx: -220, ly: 120 + 30 * sin(t * 12), over: true, bow: .9 }, { lx: 220, ly: 120 + 30 * sin(t * 12 + 1), over: true, bow: .9 }] : n ? [{ lx: 0, ly: 330, over: true, bow: .3 }, { lx: 120, ly: 330, over: true, bow: .3 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: flex ? 'proud' : n ? 'strain' : 'sus', blink: blink(t, 2), rot: n > 5 ? 8 * sin(t * 9) : 0 }, breathe(t, 3) + jump(t, 1.95, .3, 50));
    return { P, front: (n ? TOWER(60, 380, n, t, crash, 4) : '') + W_(t, 1.95, "I'M NOT WEAK!", 0, -340, '#ffffff', -6, .9, 54) }; },
  '5:r05_lady': (t, c) => { const { ch } = c, pram = t > 3.8;
    const P = stand(ch, '34', -1, { hands: pram ? PUSH(-1) : [{ lx: -60, ly: 380, over: true, bow: .4 }, { lx: 60, ly: 380, over: true, bow: .4 }], face: pram ? 'tired' : t > 3.4 ? 'k:smirk' : 'k:standard', blink: blink(t, 2.4), x: pram ? 60 * sin((t - 3.8) * 5) : 0 }, breathe(t, 3));
    return { P, front: (pram ? STROLLER(-470 + 60 * sin((t - 3.8) * 5), GY, .9) + W_(t, 4.2, 'waah waah', -470, 300, '#ffffff', 6, 1.0, 40) : '') + W_(t, 5.0, 'NO MORE STROLLERS!', 0, -340, '#ff5a3a', -6, 1.4, 48) }; },

  // 6. the store, the actors at work. "So Goldman (.45) hired actors (.73-1.14), young (1.96) and old (2.33), to push his carts (2.95-3.37) up and down the aisles (3.56-4.48), pretending to shop (4.84-5.55)."
  // Hank with a megaphone: ACTION! -> Earl (young) whizzes past with a cart -> slaps on a fake beard and comes back as an old man -> Lady sails by the other way -> CUT! Beautiful.
  '6:r06_hank': (t, c) => { const { ch } = c, mega = t > .6;
    const P = stand(ch, '34', 1, { hands: mega ? [{ lx: 120, ly: 200, over: true, bow: .3 }, { lx: 60, ly: 260, over: true, bow: .3 }] : [REST, REST], held: mega ? [{ hand: 0, over: true, svg: MEGA }] : [], face: t > 5.4 ? 'proud' : 'rage', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, .75, .3, 50));
    return { P, front: W_(t, .75, 'AAAND... ACTION!', 160, -360, '#ffd23a', -6, 1.1, 56) + W_(t, 5.5, 'CUT! BEAUTIFUL!', 160, -360, '#ffffff', 6, .8, 52) + LABEL(t, .7, 'HIRED ACTORS', 0, -640, '#ffd23a', 1.2) + LABEL(t, 1.95, 'YOUNG', 0, -640, '#ffffff', .4) + LABEL(t, 2.3, '...AND OLD', 0, -640, '#ffffff', .6) + LABEL(t, 3.5, 'UP AND DOWN THE AISLES', 0, -640, '#ffffff', 1.3) + LABEL(t, 4.8, 'PRETENDING TO SHOP', 0, -640, '#ff5a3a', 1.4) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, old = t > 2.25, dir = old ? -1 : 1, x = old ? 900 - 260 * (t - 2.25) : -700 + 1000 * clamp((t - .9) / 1.3);
    const P = old ? walk(ch, t, { T: .6, S: 50, dir: -1, x0: 0, face: 'tired', hands: PUSH(-1), rot: 12 }) : walk(ch, t, { T: .25, S: 90, dir: 1, x0: 0, face: 'delight', hands: PUSH(1) }); P.x = x;
    return { P, front: CART37(x + dir * 470, GY, .95, dir, old ? 2 : 0, t, x / 100) + (old ? `<g transform="translate(${x},0)">${BEARD}</g>` : '') + W_(t, 1.0, 'WHEEE!', x, -340, '#ffffff', 6, .6, 54) + W_(t, 2.4, '*cough* my back...', x, -340, '#ffffff', -6, 1.3, 42) }; },
  '6:r06_lady': (t, c) => { const { ch } = c, x = 700 - 1500 * clamp((t - 3.4) / 2.0);
    const P = walk(ch, t, { T: .35, S: 70, dir: -1, x0: 0, face: 'delight', hands: PUSH(-1) }); P.x = x;
    return { P, front: CART37(x - 470, GY, .9, -1, 4, t, x / 100) + W_(t, 4.0, 'oh my, such bargains!', x, -340, '#ffffff', 6, 1.3, 42) }; },

  // 7. the door. "Then a smiling greeter (.53-.83) at the door (1.63) handed every customer (1.85-2.35) a cart (3.07), and real shoppers (3.63-3.81) started copying (4.59) the actors (5.27)."
  // Lady, the greeter, beams and rolls a cart to every customer -> Earl takes it, side-eyes an actor, copies his exact moves -> his cart fills up -> Hank's till: KA-CHING
  '7:r07_lady': (t, c) => { const { ch } = c, give = t > 1.8 && t < 3.1;
    const P = stand(ch, '34', -1, { hands: give ? PUSH(-1) : [{ lx: -220, ly: 90 + 50 * sin(t * 9), over: true, bow: .2 }, REST], face: 'delight', blink: blink(t, 2.4), x: give ? -180 * SS(clamp((t - 1.8) / .6)) : 0 }, breathe(t, 3) + 8 * abs(sin(t * 4)));
    return { P, front: (t < 3.1 ? CART37((give ? -180 * SS(clamp((t - 1.8) / .6)) : 0) - 460, GY, .9, -1, 0, t, 0) : '') + W_(t, .5, 'WELCOME! HAVE A CART!', 0, -350, '#ffffff', -6, 1.4, 46) + LABEL(t, .5, 'A SMILING GREETER', 0, -640, '#ffd23a', 1.3) + LABEL(t, 1.85, 'EVERY CUSTOMER GETS A CART', 0, -640, '#ffffff', 1.7) + LABEL(t, 4.5, 'COPYING THE ACTORS', 0, -640, '#ffd23a', 1.5) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, got = t > 3.1, load = got ? Math.min(12, Math.floor((t - 3.6) * 5)) : 0, x = got ? -180 * clamp((t - 3.1) / .5) : 0;
    const hands = got ? PUSH(-1) : t > 1.0 ? [{ lx: -120, ly: 300, over: true, bow: .4 }, REST] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: !got ? 'sus' : t < 4.5 ? 'sideeye' : 'delight', blink: blink(t, 2), head: got && t < 4.5 ? -14 : 0, x }, breathe(t, 3) + (t > 4.6 ? 10 * abs(sin(t * 9)) : 0));
    return { P, front: (got ? CART37(x - 460, GY, .9, -1, Math.max(0, load), t, 0) : '') + W_(t, 3.7, '...like this?', x, -340, '#ffffff', 6, .9, 46) + W_(t, 4.7, 'OOH! AND THIS! AND THIS!', x, -350, '#ffd23a', -6, 1.4, 44) }; },
  '7:r07_hank': (t, c) => { const { ch } = c, ka = t > 5.0;
    const P = stand(ch, '34', 1, { hands: ka ? up2(40) : [{ lx: 60, ly: 330, over: true, bow: .4 }, REST], face: ka ? 'delight' : 'k:smirk', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 5.05, .35, 90));
    return { P, front: W_(t, 5.05, 'KA-CHING!', 0, -360, '#7ad84a', 6, 1.0, 66) + (ka ? FX6.stars(0, -200, t) : '') }; },

  // 8. a supermarket today. "You see (.39), people (.95) could now buy (1.59) way more (1.89-2.15) than they could carry (2.85), so little grocery stores (3.61-4.05) grew (4.59) into giant supermarkets (5.17-5.47)."
  // old Hank: YOU SEE... -> Earl rolls in with a cart piled to the ceiling -> Lady with TWO full carts -> the aisles run to the horizon
  '8:r08_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t < 1.4 ? shrug(clamp(t / .3)) : t > 4.5 ? up2(40) : [point(1, 200), REST], face: t < 1.4 ? 'k:smirk' : t > 4.5 ? 'delight' : 'k:happy', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 4.6, .35, 70));
    return { P, front: W_(t, .3, 'YOU SEE...', 0, -340, '#ffffff', -6, 1.0, 60) + LABEL(t, 1.85, 'WAY MORE THAN YOU CAN CARRY', 0, -640, '#ffd23a', 1.7) + LABEL(t, 3.6, 'LITTLE STORES...', 0, -640, '#ffffff', 1.0) + LABEL(t, 4.6, 'GIANT SUPERMARKETS', 0, -640, '#ffd23a', 2.0) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, x = -800 + 800 * SS(clamp(t / 1.8)), load = Math.min(40, Math.floor(t * 8));
    const P = t < 1.8 ? walk(ch, t, { T: .3, S: 80, dir: 1, x0: 0, face: 'strain', hands: PUSH(1) }) : stand(ch, '34', 1, { hands: PUSH(1), face: t > 3 ? 'proud' : 'strain', blink: blink(t, 2) }, breathe(t, 3)); P.x = x;
    return { P, front: CARTM(x + 520, GY, .95, 1, load, t, x / 100) + W_(t, 2.2, 'BUY ALL THE THINGS!', 0, -360, '#ffffff', 6, 1.4, 46) }; },
  '8:r08_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: PUSH(-1), face: 'k:happy', blink: blink(t, 2.4), x: 40 * sin(t * 2) }, breathe(t, 3));
    return { P, front: CARTM(-500, GY, .9, -1, 14, t) + CARTM(-1000, GY, .9, -1, 18, t) + W_(t, 3.0, 'just a few things.', 0, -340, '#ffffff', -6, 1.2, 44) }; },

  // 9. the supermarket. "And Goldman (.49)? The man nobody (1.13-1.31) would push a cart for (1.89-2.47) became a multimillionaire (2.69-3.31), and his carts (4.41) are now in almost every store (5.31-5.87) on Earth (6.43)."
  // old Hank grins as money rains down -> Earl finally HAS a cart... and still stacks a can tower in his arms on top of it -> CRASH (loop back to 1937)
  '9:r09_hank': (t, c) => { const { ch } = c, rich = t > 2.7;
    const P = stand(ch, '34', 1, { hands: rich ? up2(20 + 30 * sin(t * 8)) : [{ lx: 60, ly: 330, over: true, bow: .4 }, REST], face: rich ? 'delight' : 'k:smirk', blink: blink(t, 2.3) }, breathe(t, 3) + (rich ? 12 * abs(sin(t * 8)) : 0));
    return { P, front: BILLS(t, 2.75) + LABEL(t, .4, 'AND GOLDMAN?', 0, -640, '#ffffff', .8) + LABEL(t, 2.7, 'MULTIMILLIONAIRE', 0, -640, '#7ad84a', 1.6) + LABEL(t, 4.4, 'HIS CARTS ARE EVERYWHERE', 0, -640, '#ffd23a', 1.9) + LABEL(t, 6.4, 'ON EARTH', 0, -640, '#ffffff', 1.4) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, crash = 7.6, n = t > 4.6 ? Math.min(8, 1 + Math.floor((t - 4.6) * 3)) : 0;
    if (t > crash + .1) return { P: KO_(ch, 1, t, crash + .1), front: CARTM(-480, GY, .9, -1, 10, t) + TOWER(-60, 380, 8, t, crash, 6) + CRASHW(t, crash) };
    const P = stand(ch, '34', -1, { hands: n ? [{ lx: -120, ly: 330, over: true, bow: .3 }, { lx: 0, ly: 330, over: true, bow: .3 }] : PUSH(-1), face: n > 6 ? 'strain' : n ? 'k:happy' : 'proud', blink: blink(t, 2), rot: n > 6 ? 6 * sin(t * 8) : 0 }, breathe(t, 3));
    return { P, front: CARTM(-480, GY, .9, -1, 10, t) + (n ? TOWER(-60, 380, n, t, crash, 6) : '') + W_(t, 1.2, 'look, I have a cart now!', 0, -340, '#ffffff', 6, 1.4, 42) + W_(t, 5.0, '...but I can carry more!', 0, -340, '#ffffff', -6, 1.6, 42) }; },
  '9:r09_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t > 6.9 ? [{ lx: -40, ly: 200, over: true, bow: .3 }, { lx: 40, ly: 200, over: true, bow: .3 }] : [{ lx: -60, ly: 380, over: true, bow: .4 }, REST], face: t > 6.9 ? 'jawdrop' : t > 5 ? 'sus' : 'k:happy', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 5.8, "Earl, don't...", 0, -340, '#ffffff', 6, 1.2, 44) }; },
};
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
