// UNSINKABLE SAM (Royal Navy 1941): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Earl, a superstitious sailor, knocks on his own head 'for luck' - and every time disaster follows (torpedo, wave, seagull, bottle, sprinkler).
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

// ---- SAM helpers
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const PANIC = (t, sp = 15) => MILL(t, sp, 200);
const SS = k => k * k * (3 - 2 * k);
const LERP = (a, b, u) => a + (b - a) * clamp(u);
const BP = (c, n, def) => pt(c, n, def);
const TUX = CATPAL.tux;
const SAM = (x, gy, dir = 1, o = {}) => CAT(x, gy, dir, { pal: TUX, collar: '#c83a2a', ...o });
const SAMCAP = (x, gy, dir, s, t = 0) => SM.cap(x + dir * 70 * s, gy - 440 * s, s * 1.1, dir * 8);
// knocking on his own head for luck
const KNOCKH = (t, t0, T = .7) => t > t0 && t < t0 + T ? { lx: 30, ly: 30 + 34 * abs(sin((t - t0) * 26)), over: true, bow: .3 } : null;
const KNOCKW = (t, t0, x = 0, y = -330) => W_(t, t0 + .05, 'KNOCK KNOCK', x, y, '#ffffff', -6, .7, 52) + W_(t, t0 + .7, 'FOR LUCK!', x, y - 10, '#ffd23a', 6, .8, 58);
// a cat shaking off sea water: jitter + spray
const SHAKE = (t, t0, T = .5) => t > t0 && t < t0 + T ? 9 * sin((t - t0) * 70) : 0;
const SPRAY = (x, y, t, t0, T = .5) => t > t0 && t < t0 + T ? Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5 + t * 9, r = 120 + 260 * ((t - t0) / T); return `<circle cx="${x + cos(a) * r}" cy="${y + sin(a) * r * .6}" r="16" fill="#8fd0f6" stroke="${INK}" stroke-width="4"/>`; }).join('') : '';
const WET = (x, y, t) => FX2.drips(x, y, t);
// leaning / sliding deck after a hit
const LIST = (t, t0, dir = 1) => t > t0 ? dir * 360 * (t - t0) ** 1.6 : 0;

const ACT = {
  // 1. destroyer deck, Atlantic. "In 1941 (.18), after the German battleship Bismarck (2.98) sank (3.52), British sailors (4.14) spotted (4.62) a black and white cat (6.02) floating (6.36) on a wooden plank (7.28)."
  // Earl knocks on his head for luck -> far out the Bismarck goes down (GLUG) -> Hank scans the sea with binoculars -> a plank drifts in... with a cat on it. MEOW.
  '1:r01_hank': (t, c) => { const { ch } = c, [sx, sy] = BP(c, 'seaF', [300, 300]), [bx, by] = BP(c, 'bis', [-600, 0]), look = t > 3.9 && t < 6.0, see = t >= 6.0;
    const hands = look ? [{ lx: 60, ly: 250, over: true, bow: .3 }, { lx: 120, ly: 250, over: true, bow: .3 }] : see ? [point(1, 260), { lx: -60, ly: 300, over: true, bow: .5 }] : [REST, { lx: 120, ly: 470, over: true, bow: .5 }];
    const held = look ? [{ hand: 0, over: true, svg: SM.bino(.8) }] : [];
    const P = stand(ch, '34', 1, { hands, held, face: see ? 'jawdrop' : look ? 'sus' : t > 3.4 ? 'delight' : 'sideeye', blink: look ? null : blink(t, 2.3), head: look ? -8 : 0 }, breathe(t, 3) + jump(t, 6.0, .35, 60));
    const px = sx - 900 + 900 * SS(clamp((t - 4.4) / 2.4)), cat = t > 4.4 ? SM.plank(px, sy, t, .62) + SAM(px - 10, sy - 10 + 8 * sin(t * 3), 1, { pose: 'crouch', s: .36, t, eyes: t > 6.0 && t < 6.5 ? 'wide' : 'half', meow: t > 6.0 && t < 6.5 ? 1 : 0 }) : '';
    return { P, front: cat + W_(t, 3.5, 'GLUG GLUG...', bx + 120, by - 260, '#ffffff', -6, 1.3, 50) + W_(t, 6.05, 'MEOW?', px, sy - 260, '#ffffff', 6, .9, 56) + W_(t, 6.2, 'A CAT?!', 0, -340, '#ffd23a', 6, 1.4, 66) +
      LABEL(t, .15, '1941', 0, -640, '#ffd23a', 1.5) + LABEL(t, 2.7, 'BATTLESHIP BISMARCK', 0, -640, '#ffffff', 1.7) + LABEL(t, 6.6, 'ON A PLANK!', 0, -640, '#ffd23a', 1.6) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, k = KNOCKH(t, .45), cheer = t > 3.5 && t < 4.5, lean = t > 6.3;
    const hands = k ? [k, REST] : cheer ? up2(120 + 30 * sin(t * 14)) : t > 4.6 && t < 6.3 ? [{ lx: -220, ly: 140, over: true, bow: .2 }, REST] : lean ? [{ lx: -200, ly: 320, over: true, bow: .3 }, { lx: -120, ly: 340, over: true, bow: .3 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: k ? 'k:happy' : cheer ? 'delight' : lean ? 'heartEyes' : t > 4.6 ? 'jawdrop' : 'k:happy', blink: blink(t, 2.1), rot: lean ? -12 + 4 * sin(t * 6) : 0, head: t > 4.6 ? -10 : 0 }, breathe(t, 3) + jump(t, 3.55, .35, 70) + jump(t, 3.95, .35, 60));
    return { P, front: KNOCKW(t, .45) + W_(t, 3.6, 'HOORAY!', 0, -340, '#ffffff', 6, .8, 62) + W_(t, 4.7, 'LOOK!', 0, -330, '#ffffff', -6, .8, 60) + W_(t, 6.9, 'HERE, KITTY!', -60, -330, '#ffffff', -6, 1.3, 50) }; },

  // 2. same deck. "They pulled him out (.84) of the water (1.22), named him Oscar (2.06), and made him the mascot (3.26) of their destroyer (3.92), the Cossack (4.66)."
  // Earl scoops the cat out with a long net and swings it aboard -> the cat shakes itself dry all over Earl -> Hank holds up an OSCAR sign -> a tiny sailor cap pops on the cat: MASCOT -> salutes
  '2:r02_earl': (t, c) => { const { ch } = c, [sx, sy] = BP(c, 'seaM', [-300, 300]), hx = -140, hy = 360, scoop = .75, land = 1.5, dx = -560, dy = 1010;
    let nx, ny, inside = '';
    if (t < scoop) { nx = LERP(hx - 200, sx, t / scoop); ny = LERP(hy - 300, sy, t / scoop); }
    else if (t < land) { const u = SS((t - scoop) / (land - scoop)); nx = LERP(sx, dx + 40, u); ny = LERP(sy, dy - 160, u) - 520 * sin(PI * u); inside = SAM(0, 70, 1, { pose: 'crouch', s: .36, t, eyes: 'wide' }); }
    else { nx = dx + 40 + 60 * clamp((t - land) / .4); ny = dy - 160 - 200 * clamp((t - land) / .4); }
    const a = Math.atan2(ny - hy, nx - hx) * 180 / PI, L = Math.max(120, Math.hypot(nx - hx, ny - hy) - 110), netOn = t < land + .5;
    const sprayed = t > 1.9, salute = t > 3.4 && t < 4.3, k = KNOCKH(t, 4.4);
    const hands = netOn ? [{ lx: hx, ly: hy, over: true, bow: .3 }, { lx: hx + 90, ly: hy + 30, over: true, bow: .3 }] : salute ? [{ lx: 40, ly: 140, over: true, bow: .2 }, REST] : k ? [k, REST] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: t < land ? 'strain' : t < 2.4 && sprayed ? 'awkward' : salute ? 'proud' : 'k:happy', blink: blink(t, 2), rot: t < land ? -10 : 0 }, breathe(t, 3));
    const net = netOn ? SM.net(a, inside, L)(hx, hy) : '';
    const cx = dx, onDeck = t > land, cat = onDeck ? SAM(cx, dy, 1, { pose: 'sit', s: .54, t, eyes: t < 2.2 ? 'closed' : 'happy', head: SHAKE(t, 1.6, .6) * 2 }) + (t > 3.2 ? SAMCAP(cx, dy, 1, .54) : '') : '';
    return { P, front: net + (t < scoop ? SM.plank(sx, sy, t, .6) + SAM(sx, sy - 10, 1, { pose: 'crouch', s: .36, t, eyes: 'half' }) : '') + cat + SPRAY(cx + 30, dy - 120, t, 1.6, .6) + (sprayed && t < 3.4 ? WET(0, 160, t) : '') +
      W_(t, .8, 'GOTCHA!', 0, -330, '#ffffff', -6, .7, 58) + W_(t, 1.65, 'SHAKE SHAKE', cx, dy - 330, '#ffffff', 6, .7, 46) + W_(t, 2.0, 'PFFT!', 0, -330, '#ffffff', 6, .6, 58) + KNOCKW(t, 4.4) }; },
  '2:r02_hank': (t, c) => { const { ch } = c, sign = t > 1.8 && t < 3.3, salute = t > 3.3;
    const hands = sign ? [{ lx: -140, ly: 140, over: true, bow: .3 }, { lx: 140, ly: 140, over: true, bow: .3 }] : salute ? [{ lx: 40, ly: 140, over: true, bow: .2 }, REST] : [REST, { lx: 120, ly: 470, over: true, bow: .5 }];
    const held = sign ? [{ hand: 0, over: true, svg: SM.sign('OSCAR', 1.0, 0, 70) }] : [];
    const P = stand(ch, '34', 1, { hands, held, face: salute ? 'proud' : sign ? 'k:happy' : 'sideeye', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 1.85, .3, 50));
    return { P, front: LABEL(t, 1.9, 'OSCAR', 0, -640, '#ffd23a', 1.2) + LABEL(t, 3.2, 'SHIP MASCOT', 0, -640, '#ffffff', 1.2) + LABEL(t, 4.45, 'HMS COSSACK', 0, -640, '#ffd23a', 1.1) }; },

  // 3. same deck, dusk, five months later. "Five months (.53) later (.75), a German torpedo (1.71) hit (1.99) the Cossack (2.65) and the ship went down (3.87)."
  // Earl knocks for luck -> a torpedo wake streaks in -> BOOM, water column -> everyone flies, the cat shoots up with its fur on end -> the deck lists, everyone slides off frame
  '3:r03_hank': (t, c) => { const { ch } = c, [lx, ly] = BP(c, 'seaL', [-700, 260]), [rx, ry] = BP(c, 'rail', [500, 500]), hit = 1.99;
    if (t > hit + .06) return { P: KO_(ch, 1, t, hit + .06), shift: [LIST(t, 2.8), 0], front: SM.boom(rx + 300, ry + 200, (t - hit) / 1.0, 1.3, t) + W_(t, hit + .02, 'BOOM!', rx + 200, ry - 700, '#ffe24a', -8, .9, 110) + LABEL(t, 3.0, 'SUNK!', 0, -640, '#ff5a3a', 1.6) };
    const P = stand(ch, '34', 1, { hands: t > 1.3 ? [point(1, 200), { lx: -60, ly: 300, over: true, bow: .5 }] : [REST, { lx: 120, ly: 470, over: true, bow: .5 }], face: t > 1.3 ? 'scream' : t > .6 ? 'sus' : 'sideeye', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: SM.torpedo(lx, ly, rx + 300, ry + 260, (t - 1.0) / (hit - 1.0), 1.0) + W_(t, 1.35, 'TORPEDO!', 0, -340, '#ff5a3a', 6, .7, 70) + LABEL(t, .2, 'FIVE MONTHS LATER', 0, -640, '#ffffff', 1.3) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, hit = 1.99, k = KNOCKH(t, .35), cx = -420;
    const fly = t > hit, u = clamp((t - hit) / .9), catX = cx - 300 * u, catY = 1010 - 1100 * u + 900 * u * u;
    const cat = !fly ? SAM(cx, 1010, -1, { pose: 'sit', s: .52, t, eyes: t > 1.4 ? 'wide' : 'half', head: t > 1.4 ? 12 : 0 }) + SAMCAP(cx, 1010, -1, .52) : t < hit + 1.2 ? SAM(catX, catY, -1, { pose: 'sit', s: .52, t, eyes: 'wide', arch: 1, meow: 1 }) : '';
    if (fly) { const P = stand(ch, '34', -1, { hands: PANIC(t, 20), face: 'scream', blink: null, rot: 18 * sin(t * 9) }, jump(t, hit, .5, 260));
      return { P, shift: [LIST(t, 2.8), 0], front: cat + W_(t, hit + .2, 'MREOOW!', catX, catY - 340, '#ffffff', 6, .8, 56) + W_(t, 2.9, 'ABANDON SHIP!', 0, -360, '#ffd23a', -6, 1.4, 62) }; }
    const P = stand(ch, '34', -1, { hands: k ? [k, REST] : [REST, REST], face: k ? 'k:happy' : t > 1.4 ? 'terrified' : 'k:happy', blink: blink(t, 2) }, breathe(t, 3));
    return { P, front: cat + KNOCKW(t, .35) }; },

  // 4. a rescue ship's deck. "A cat that survives two shipwrecks? No way!" (quote)
  // Earl, soaked and in a life ring, laughs at the idea -> the cat sits bone dry washing its paw, gives him a look -> a wave slaps over the rail onto Earl: SPLOSH
  '4:r04_earl': (t, c) => { const { ch } = c, [rx, ry] = BP(c, 'rail', [0, 500]), wave = 2.3, cx = 380;
    const hands = t < 1.9 ? [{ lx: -60, ly: 520, over: true, bow: .6 }, { lx: 60, ly: 520, over: true, bow: .6 }] : t < wave ? [{ lx: 70, ly: 200 + 40 * sin(t * 20), over: true, bow: .3 }, REST] : up2(160);
    const P = stand(ch, '34', 1, { hands, face: t < 1.9 ? 'delight' : t < wave ? 'k:smirk' : 'awkward', blink: blink(t, 2), rot: t < 1.9 ? 6 * sin(t * 14) : 0 }, breathe(t, 3) + (t < 1.9 ? 10 * abs(sin(t * 14)) : 0) + squash(t, wave + .1));
    const ring = `<g transform="translate(0,520)"><ellipse rx="210" ry="70" fill="none" stroke="${INK}" stroke-width="64"/>${[0, 1, 2, 3].map(i => `<path d="M${-210 * cos(i * PI / 2)},${-70 * sin(i * PI / 2)} A210,70 0 0,1 ${-210 * cos(i * PI / 2 + PI / 2)},${-70 * sin(i * PI / 2 + PI / 2)}" fill="none" stroke="${i % 2 ? '#e8402a' : '#ffffff'}" stroke-width="48"/>`).join('')}</g>`;
    const cat = SAM(cx, 1010, -1, { pose: 'sit', s: .54, t, eyes: t < 1.8 ? 'closed' : 'half', head: t < 1.8 ? -14 + 6 * sin(t * 8) : 0 }) + SAMCAP(cx, 1010, -1, .54);
    const sp = (t - wave) / .7;
    return { P, front: ring + cat + (t > wave ? FX2.splash(0, 0, sp) + WET(0, 160, t) : '') + W_(t, .2, 'PFFT! HA HA!', 0, -330, '#ffffff', 6, 1.4, 56) + W_(t, 1.9, 'NO WAY!', 0, -340, '#ffd23a', -6, .5, 68) +
      W_(t, wave + .05, 'SPLOSH!', 0, -120, '#bfe6ff', -8, .6, 80) + W_(t, .6, 'lick lick', cx, 600, '#ffffff', 6, 1.0, 40) }; },
  '4:r04_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -90, ly: 330, over: true, bow: .4 }, REST], held: [{ hand: 0, over: true, svg: SM.tea(.7) }], face: t > 2.3 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: (t > 2.4 ? W_(t, 2.4, 'sip...', 0, -330, '#ffffff', -6, .5, 46) : '') }; },

  // 5. HMS Ark Royal flight deck. "Oscar (.2) was rescued again (1.22), and moved (2.0) to a new home (2.7), the huge aircraft carrier (3.5) Ark Royal (4.36)."
  // Hank walks in with a cat box, sets it down, the cat pops out: TA-DA -> the Wren waves her signal flags: WELCOME ABOARD -> Earl knocks for luck -> a seagull: SPLAT on his cap
  '5:r05_hank': (t, c) => { const { ch } = c, setT = 1.9, x = t < setT ? -700 + 700 * clamp(t / setT) : 0, bx = x + 260, pop = 2.2;
    const carry = t < setT, hands = carry ? [{ lx: 160, ly: 400, over: true, bow: .4 }, { lx: 360, ly: 400, over: true, bow: .4 }] : t < 2.6 ? [{ lx: 220, ly: 520, over: true, bow: .4 }, REST] : [point(1, 120), REST];
    const P = carry ? walk(ch, t, { T: .5, S: 120, dir: 1, x0: 0, face: 'k:happy', hands }) : stand(ch, '34', 1, { hands, face: t > pop ? 'proud' : 'k:happy', blink: blink(t, 2.3), rot: t < 2.3 ? 8 : 0 }, breathe(t, 3));
    P.x = x;
    const boxY = carry ? 500 : 1010, box = CP.box(.7, t > pop ? 1 : 0)(carry ? x + 260 : bx, boxY);
    const cu = clamp((t - pop) / .3), walkC = t > 2.8, cx = walkC ? bx + 500 * clamp((t - 2.8) / 1.6) : bx, cy = t < pop ? -1 : walkC ? 1010 : 1010 - 120 - 80 * ease.back(cu);
    const cat = t > pop ? SAM(cx, cy, 1, { pose: walkC && t < 4.4 ? 'walk' : 'sit', s: .54, t, eyes: 'happy', meow: t < pop + .4 ? 1 : 0 }) + SAMCAP(cx, cy, 1, .54) : '';
    return { P, front: (t > pop && !walkC ? box + cat : cat + box) + W_(t, pop + .02, 'TA-DA!', bx, 300, '#ffd23a', 6, .8, 60) + LABEL(t, .2, 'RESCUED AGAIN', 0, -640, '#ffffff', 1.4) + LABEL(t, 3.3, 'AIRCRAFT CARRIER', 0, -640, '#ffffff', 1.0) + LABEL(t, 4.35, 'ARK ROYAL', 0, -640, '#ffd23a', 1.1) }; },
  '5:r05_lady': (t, c) => { const { ch } = c, wave = t > 2.5, a = 40 * sin(t * 9);
    const hands = wave ? [{ lx: -200, ly: 100 + 40 * sin(t * 9), over: true, bow: .2 }, { lx: 200, ly: 100 - 40 * sin(t * 9), over: true, bow: .2 }] : [{ lx: -150, ly: 420, over: true, bow: .5 }, { lx: 150, ly: 420, over: true, bow: .5 }];
    const P = stand(ch, '34', 1, { hands, held: [{ hand: 0, over: true, svg: SM.flagS(wave ? -30 + a : -10) }, { hand: 1, over: true, svg: SM.flagS(wave ? 30 - a : 10) }], face: wave ? 'delight' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + (wave ? 8 * abs(sin(t * 9)) : 0));
    return { P, front: W_(t, 2.6, 'WELCOME ABOARD!', 0, -360, '#ffffff', -6, 1.4, 52) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, k = KNOCKH(t, 2.9), splat = 3.95;
    const gx = 900 - 1700 * clamp((t - 3.3) / 1.4), gy = -420 + 60 * sin(t * 8);
    const gull = t > 3.3 && t < 4.7 ? `<g transform="translate(${gx},${gy}) scale(-1,1)"><path d="M-80,0 Q-40,${-50 * abs(sin(t * 12))} 0,0 Q40,${-50 * abs(sin(t * 12))} 80,0" fill="none" stroke="${INK}" stroke-width="16"/><path d="M-80,0 Q-40,${-50 * abs(sin(t * 12))} 0,0 Q40,${-50 * abs(sin(t * 12))} 80,0" fill="none" stroke="#ffffff" stroke-width="9"/><circle cx="0" cy="4" r="16" fill="#ffffff" stroke="${INK}" stroke-width="5"/></g>` : '';
    const blob = t > splat ? `<path d="M-50,${-10} Q-30,-60 0,-40 Q40,-70 50,-10 Q30,10 0,0 Q-30,14 -50,-10 Z M-30,0 L-34,${40 + 30 * clamp((t - splat) / .5)} M20,0 L24,${30 + 40 * clamp((t - splat) / .5)}" fill="#ffffff" stroke="${INK}" stroke-width="5" transform="translate(0,${-30})"/>` : '';
    const drop = t > 3.75 && t < splat ? `<circle cx="0" cy="${-400 + 380 * clamp((t - 3.75) / .2)}" r="16" fill="#ffffff" stroke="${INK}" stroke-width="4"/>` : '';
    const P = stand(ch, '34', -1, { hands: k ? [k, REST] : t > splat ? [{ lx: 40, ly: 120, over: true, bow: .3 }, REST] : [REST, REST], face: k ? 'k:happy' : t > splat ? 'awkward' : 'k:happy', blink: blink(t, 2), head: t > 3.3 && t < splat ? -14 : 0 }, breathe(t, 3) + squash(t, splat));
    return { P, front: gull + drop + blob + KNOCKW(t, 2.9) + W_(t, splat + .02, 'SPLAT!', 60, -300, '#ffffff', 6, .8, 70) }; },

  // 6. same carrier, evening, three weeks later. "Just three weeks later (.99), a submarine (1.61) torpedoed (2.09) the Ark Royal too (3.63)."
  // Earl's hand trembles next to his head: DON'T! ... knock. -> a periscope pops up -> torpedo -> BOOM -> the deck tilts, everyone slides, the cat runs for it
  '6:r06_hank': (t, c) => { const { ch } = c, hit = 2.1;
    if (t > hit + .05) return { P: KO_(ch, 1, t, hit + .05), shift: [-LIST(t, 2.7), 0], front: SM.boom(-200, 900, (t - hit) / 1.1, 1.5, t) + W_(t, hit + .02, 'KA-BOOM!', -100, -150, '#ffe24a', -8, .9, 110) + W_(t, 3.0, 'NOT AGAIN!', 0, -360, '#ffffff', 6, 1.3, 62) };
    const P = stand(ch, '34', 1, { hands: t < 1.0 ? [{ lx: 260, ly: 260 + 30 * sin(t * 12), over: true, bow: .3 }, REST] : t < 1.5 ? [{ lx: -40, ly: 220, over: true, bow: .4 }, REST] : [point(-1, 220), REST], face: t < 1.0 ? 'rage' : t < 1.5 ? 'tired' : 'scream', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: SM.scope(-700, 520, clamp((t - 1.3) / .3), .8) + SM.torpedo(-700, 540, -150, 980, (t - 1.6) / (hit - 1.6), 1.0) + W_(t, .3, "DON'T!", 0, -340, '#ffffff', 6, .7, 62) + LABEL(t, .1, 'THREE WEEKS LATER', 0, -640, '#ffffff', 1.3) + W_(t, 1.4, 'U-BOAT!', -600, 200, '#ff5a3a', 6, .7, 60) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, hit = 2.1, k = KNOCKH(t, 1.0, .5);
    if (t > hit) { const P = stand(ch, '34', -1, { hands: PANIC(t, 20), face: 'scream', blink: null, rot: 16 * sin(t * 8) }, jump(t, hit, .45, 220));
      const u = clamp((t - 2.2) / 1.2), cx = -500 + 1400 * u;
      return { P, shift: [-LIST(t, 2.7), 0], front: (t < 3.6 ? SAM(cx, 1010, 1, { pose: 'run', s: .54, t, eyes: 'wide', meow: 1 }) + SAMCAP(cx, 1010, 1, .54) : '') + W_(t, 2.4, 'MEOOOW!', cx, 600, '#ffffff', 6, .8, 52) }; }
    const tremble = t < 1.0 ? { lx: 60 + 10 * sin(t * 50), ly: 110 + 8 * sin(t * 43), over: true, bow: .3 } : REST;
    const P = stand(ch, '34', -1, { hands: k ? [k, REST] : [tremble, REST], face: t < 1.0 ? 'strain' : k ? 'awkward' : 'k:happy', blink: blink(t, 2) }, breathe(t, 3));
    return { P, front: SAM(-500, 1010, 1, { pose: 'sit', s: .54, t, eyes: t > 1.3 ? 'wide' : 'half' }) + SAMCAP(-500, 1010, 1, .54) + W_(t, 1.0, '...knock.', 0, -330, '#ffffff', -6, .7, 52) }; },

  // 7. a rescue destroyer, grey morning. "And sailors found Oscar (.99) clinging (1.23) to a plank (2.09) again, angry (2.95), soaked (3.55), but alive (4.23). They called him Unsinkable Sam (5.27)."
  // the plank drifts in with a furious wet cat clinging on -> Earl nets it aboard -> the cat arches: HSSS -> shakes itself dry all over Earl -> sits proud -> Hank's sign: OSCAR crossed out, UNSINKABLE SAM
  '7:r07_earl': (t, c) => { const { ch } = c, [sx, sy] = BP(c, 'seaC', [-300, 300]), hx = -140, hy = 360, scoop = 1.9, land = 2.5, dx = -560, dy = 1010;
    const px = sx + 700 - 700 * SS(clamp(t / 1.8));
    let nx, ny, inside = '';
    if (t < 1.3) { nx = hx - 120; ny = hy - 260; }
    else if (t < scoop) { nx = LERP(hx - 120, px, (t - 1.3) / .6); ny = LERP(hy - 260, sy, (t - 1.3) / .6); }
    else if (t < land) { const u = SS((t - scoop) / (land - scoop)); nx = LERP(px, dx + 40, u); ny = LERP(sy, dy - 160, u) - 520 * sin(PI * u); inside = SAM(0, 70, 1, { pose: 'crouch', s: .36, t, eyes: 'half' }); }
    else { nx = dx + 40; ny = dy - 360; }
    const a = Math.atan2(ny - hy, nx - hx) * 180 / PI, L = Math.max(120, Math.hypot(nx - hx, ny - hy) - 110), netOn = t > 1.2 && t < land + .3;
    const hiss = t > 2.9 && t < 3.5, sprayed = t > 3.55;
    const hands = netOn ? [{ lx: hx, ly: hy, over: true, bow: .3 }, { lx: hx + 90, ly: hy + 30, over: true, bow: .3 }] : hiss ? up2(120) : sprayed && t < 4.4 ? [{ lx: 40, ly: 280, over: true, bow: .4 }, { lx: -40, ly: 290, over: true, bow: .4 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: netOn ? 'strain' : hiss ? 'terrified' : sprayed ? 'awkward' : 'k:happy', blink: blink(t, 2), rot: netOn ? -10 : 0, x: hiss ? 120 * clamp((t - 2.9) / .2) : t > 3.5 ? 120 : 0 }, breathe(t, 3) + jump(t, 2.95, .35, 90));
    const net = netOn ? SM.net(a, inside, L)(hx, hy) : '', onDeck = t > land, cx = dx;
    const cat = onDeck ? SAM(cx, dy, 1, { pose: 'sit', s: .54, t, eyes: hiss ? 'wide' : t > 4.2 ? 'happy' : 'half', arch: hiss ? 1 : 0, meow: hiss ? 1 : 0, head: SHAKE(t, 3.55, .6) * 2 }) : '';
    const plank = t < scoop ? SM.plank(px, sy, t, .6) + SAM(px, sy - 10, 1, { pose: 'crouch', s: .36, t, eyes: 'half', arch: .4 }) + WET(px, sy - 150, t) : '';
    return { P, front: plank + net + cat + SPRAY(cx + 30, dy - 120, t, 3.55, .6) + (sprayed ? WET(120, 160, t) : '') + (t > 4.2 && t < 5.2 ? FX6.stars(cx + 40, dy - 380, t) : '') +
      W_(t, 2.95, 'HSSSS!', cx, dy - 420, '#ff5a3a', 6, .6, 70) + W_(t, 3.6, 'SPLOSH!', 120, -150, '#bfe6ff', -8, .6, 70) + W_(t, 1.0, 'AGAIN?!', 0, -330, '#ffffff', -6, .8, 58) }; },
  '7:r07_hank': (t, c) => { const { ch } = c, sign = t > 4.6;
    const hands = sign ? [{ lx: -150, ly: 130, over: true, bow: .3 }, { lx: 150, ly: 130, over: true, bow: .3 }] : [REST, { lx: 120, ly: 470, over: true, bow: .5 }];
    const held = sign ? [{ hand: 0, over: true, svg: (x, y) => SM.sign('OSCAR', 1.0, 0, 64, 'UNSINKABLE SAM')(x, y) + (t > 5.0 ? ln(`M${x - 120},${y - 96} L${x - 120 + 240 * clamp((t - 5.0) / .25)},${y - 60}`, 10, '#c83a2a') : '') }] : [];
    const P = stand(ch, '34', 1, { hands, held, face: sign ? 'proud' : t > 2.95 ? 'jawdrop' : 'sideeye', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 4.65, .3, 50));
    return { P, front: LABEL(t, 2.95, 'ANGRY', 0, -640, '#ff5a3a', .55) + LABEL(t, 3.55, 'SOAKED', 0, -640, '#bfe6ff', .6) + LABEL(t, 4.2, 'ALIVE!', 0, -640, '#7ad84a', .9) + LABEL(t, 5.25, 'UNSINKABLE SAM', 0, -640, '#ffd23a', 1.4) }; },

  // 8. sailors' home, Belfast. "You see (.38), by then the navy decided (1.66) he was too unlucky (2.76) for ships (3.5), so they sent him (4.26) to live on land (5.22), in a home for sailors in Belfast (7.12)."
  // old Hank shrugs: YOU SEE... -> the matron stamps the papers: TOO UNLUCKY -> the cat snoozes on the armchair by the fire -> Earl kisses the floor: LAND! -> knocks on the wooden mantel for luck -> the ship in a bottle drops on his head: BONK
  '8:r08_hank': (t, c) => { const { ch } = c, [cx, cy] = BP(c, 'chair', [-700, 600]);
    const P = stand(ch, '34', -1, { hands: t < 1.4 ? shrug(clamp(t / .3)) : t < 4.2 ? [point(-1, 160), REST] : [REST, { lx: 120, ly: 470, over: true, bow: .5 }], face: t < 1.4 ? 'k:smirk' : 'k:happy', blink: blink(t, 2.3) }, breathe(t, 3));
    const cat = SAM(cx, cy + 40, 1, { pose: 'sit', s: .36, t, eyes: 'closed', tailLong: 40 }) + FX6.zzz(cx + 80, cy - 200, t);
    return { P, front: cat + W_(t, .3, 'YOU SEE...', 0, -340, '#ffffff', -6, 1.1, 60) + LABEL(t, 5.2, 'LIVE ON LAND', 0, -640, '#7ad84a', 1.6) + LABEL(t, 7.0, 'BELFAST', 0, -640, '#ffd23a', 1.3) + W_(t, 4.0, 'purrr...', cx, cy - 330, '#ffffff', 6, 1.2, 44) }; },
  '8:r08_lady': (t, c) => { const { ch } = c, st = 2.75;
    const stampH = t > st - .3 && t < st + .3 ? { lx: -160, ly: t < st ? 200 : 420, over: true, bow: .3 } : { lx: -160, ly: 300, over: true, bow: .4 };
    const P = stand(ch, '34', -1, { hands: t > 1.4 && t < 4.0 ? [stampH, { lx: -80, ly: 440, over: true, bow: .5 }] : [REST, REST], face: t > st ? 'k:smirk' : 'sus', blink: blink(t, 2.4) }, breathe(t, 3));
    const paper = t > 1.4 && t < 4.0 ? `<g transform="translate(-260,450)">${box(-110, -70, 220, 140, '#f6f0e0', 6)}${ln('M-80,-30 L80,-30 M-80,0 L60,0', 4, '#9a9a9a')}${t > st ? `<g transform="rotate(-12)">${box(-100, -24, 200, 48, 'none', 5)}${txt(0, 12, 'UNLUCKY', 34, '#c83a2a')}</g>` : ''}</g>` : '';
    return { P, front: paper + W_(t, st + .02, 'STAMP!', -260, 220, '#ffffff', 6, .6, 60) + LABEL(t, 2.6, 'TOO UNLUCKY', 0, -640, '#ff5a3a', 1.6) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, [mx, my] = BP(c, 'mantel', [200, 500]), kiss = t > 4.4 && t < 6.0, k = KNOCKH(t, 6.25, .6), bonk = 7.05;
    if (t > bonk + .1) return { P: KO_(ch, 1, t, bonk + .1), front: SM.bottle(.6, 40)(180, 880) + W_(t, bonk + .02, 'BONK!', 0, -260, '#ffe24a', -8, .6, 80) + FX6.stars(0, 80, t) };
    const P = stand(ch, '34', 1, { hands: kiss ? [{ lx: -120, ly: 760, over: true, bow: .5 }, { lx: 120, ly: 760, over: true, bow: .5 }] : k ? [{ lx: mx - 20, ly: my - 40 + 30 * abs(sin(t * 26)), over: true, bow: .3 }, REST] : t > 5.9 ? [REST, REST] : [{ lx: 120, ly: 300, over: true, bow: .5 }, REST],
      face: kiss ? 'heartEyes' : k ? 'k:happy' : t > 6.9 ? 'jawdrop' : 'k:happy', blink: blink(t, 2), rot: kiss ? 60 * SS(clamp((t - 4.4) / .4)) * (t < 5.7 ? 1 : clamp((6.0 - t) / .3)) : 0, head: t > 6.9 ? -16 : 0 }, breathe(t, 3) + (kiss ? 260 * SS(clamp((t - 4.4) / .4)) * (t < 5.7 ? 1 : clamp((6.0 - t) / .3)) : 0));
    const fall = t > 6.8 ? clamp((t - 6.8) / (bonk - 6.8)) : 0, bob = fall ? SM.bottle(.6, 160 * fall)(LERP(mx, 40, fall), LERP(my - 60, 60, fall ** 2)) : '';
    return { P, front: bob + W_(t, 4.6, 'LAND! SWEET LAND!', 0, -330, '#7ad84a', -6, 1.2, 54) + W_(t, 5.4, 'MWAH!', -60, 520, '#ff5a7a', 6, .5, 50) + W_(t, 6.3, 'REAL WOOD!', 0, -340, '#ffd23a', 6, .7, 56) }; },

  // 9. maritime museum, Greenwich, today. "And the twist (.6)? Historians (.74) still argue (1.88) if the story is even true (3.44), but his portrait (4.28) hangs (4.56) in a museum (5.22) in Greenwich (5.78) to this day (6.46)."
  // Hank and the guide argue TRUE! / FAKE! -> she points at the portrait -> Earl leans in close and knocks on the gilt frame for luck -> the sprinkler goes off on him -> the cat in the painting winks (loop: back to the sea)
  '9:r09_hank': (t, c) => { const { ch } = c, says = [1.8, 2.8];
    const talk = says.some(s => t > s && t < s + .5);
    const P = stand(ch, '34', 1, { hands: talk ? [{ lx: 260, ly: 220 + 30 * sin(t * 18), over: true, bow: .3 }, { lx: -160, ly: 300, over: true, bow: .3 }] : t > 4.0 ? [REST, { lx: 120, ly: 470, over: true, bow: .5 }] : [{ lx: -60, ly: 330, over: true, bow: .4 }, { lx: 60, ly: 340, over: true, bow: .4 }], face: talk ? 'rage' : t > 6.3 ? 'k:smirk' : t > 4.0 ? 'jawdrop' : 'sus', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 1.82, .25, 40) + jump(t, 2.82, .25, 40));
    return { P, front: says.map(s => W_(t, s, 'FAKE!', 0, -340, '#ff5a3a', 6, .5, 70)).join('') + LABEL(t, .4, 'THE TWIST?', 0, -640, '#ffd23a', 1.2) + LABEL(t, 1.75, 'HISTORIANS ARGUE', 0, -640, '#ffffff', 1.8) + LABEL(t, 5.7, 'GREENWICH', 0, -640, '#ffd23a', 1.0) + LABEL(t, 6.7, 'TO THIS DAY', 0, -640, '#ffffff', 2.2) }; },
  '9:r09_lady': (t, c) => { const { ch } = c, says = [1.3, 2.3, 3.3], [px, py] = BP(c, 'portrait', [-500, 300]);
    const talk = says.some(s => t > s && t < s + .5), pointing = t > 4.1 && t < 5.6;
    const P = stand(ch, '34', -1, { hands: talk ? [{ lx: -260, ly: 220 + 30 * sin(t * 18), over: true, bow: .3 }, { lx: 160, ly: 300, over: true, bow: .3 }] : pointing ? [{ lx: -330, ly: 140, over: true, bow: .15 }, REST] : [{ lx: -60, ly: 330, over: true, bow: .4 }, { lx: 60, ly: 340, over: true, bow: .4 }], face: talk ? 'rage' : pointing ? 'proud' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + says.reduce((s, x) => s + jump(t, x + .02, .25, 40), 0));
    return { P, front: says.map(s => W_(t, s, 'TRUE!', 0, -340, '#7ad84a', -6, .5, 70)).join('') + W_(t, 4.3, 'HIS PORTRAIT!', 0, -340, '#ffffff', -6, 1.1, 52) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, [px, py] = BP(c, 'portrait', [0, 200]), knock = 5.55, wet = 6.05, wink = 6.9;
    const k = t > knock && t < knock + .5 ? { lx: px - 120, ly: py + 220 + 30 * abs(sin(t * 26)), over: true, bow: .2 } : null;
    const P = stand(ch, '34', 1, { hands: k ? [k, REST] : t > wet ? up2(150) : t > 4.3 ? [{ lx: 60, ly: 300, over: true, bow: .5 }, REST] : [REST, REST], face: t > wet ? 'awkward' : t > 4.3 ? 'heartEyes' : 'k:happy', blink: blink(t, 2), rot: t > 4.3 && t < knock ? 8 : 0, head: t > 4.3 && t < wet ? -10 : 0 }, breathe(t, 3) + squash(t, wet + .05));
    const cat = SAM(px, py + 330, 1, { pose: 'sit', s: .62, t, eyes: t > wink && t < wink + .5 ? 'happy' : 'open', head: 0 }) + SAMCAP(px, py + 330, 1, .62);
    return { P, front: cat + (t > wink && t < wink + .7 ? FX6.stars(px + 120, py - 30, t) : '') + SM.rain(-260, 520, -700, 900, t, clamp((t - wet) / .15)) + (t > wet ? WET(0, 160, t) : '') +
      W_(t, knock, 'KNOCK KNOCK', 0, -340, '#ffffff', -6, .5, 52) + W_(t, wet + .05, 'PSSHH- SPLOSH!', 0, -340, '#bfe6ff', 6, .9, 56) + W_(t, wink, 'wink', px + 160, py - 80, '#ffffff', 6, .6, 44) }; },
};
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
