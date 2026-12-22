// 1000 MILES IN 1000 HOURS (Newmarket 1809): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: the man who bet against Barclay (Earl) keeps waiting for him to collapse - and keeps falling asleep himself (ZZZ), while Barclay walks on.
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


// ---- 1000 MILES helpers (suffix B: no clash with acting_rs names)
const SSB = k => k * k * (3 - 2 * k);
const ZZB = (t, x = 60, y = -60) => FX3.zzz(x, y, t);
const DOZE = (ch, dir, t, o = {}, dy = 0) => stand(ch, '34', dir, { hands: [REST, REST], face: 'k:standard', blink: 'closed', rot: dir * (6 + 4 * sin(t * 1.6)), head: 14, ...o }, dy + 10 + 6 * sin(t * 1.6));
const COINSB = (t, t0, x0, y0, x1, y1, n = 6) => { let o = ''; for (let i = 0; i < n; i++) { const u = (t - t0 - i * .12) / .5; if (u < 0 || u > 1) continue;
  o += `<circle cx="${x0 + (x1 - x0) * u}" cy="${y0 + (y1 - y0) * u - 300 * sin(u * PI)}" r="20" fill="#e8c030" stroke="${INK}" stroke-width="5"/>`; } return o; };
const COINRAIN = (t, t0, T = 2, n = 14) => { if (t < t0 || t > t0 + T) return ''; let o = ''; for (let i = 0; i < n; i++) { const ph = ((t - t0) * .9 + i / n) % 1, x = -600 + 1200 * ((i * 37) % n) / n;
  o += `<g transform="translate(${x},${-900 + 1900 * ph}) rotate(${ph * 500 + i * 40})"><ellipse rx="26" ry="18" fill="#e8c030" stroke="${INK}" stroke-width="5"/><text y="9" font-size="24" font-weight="900" text-anchor="middle" fill="#8a6a10">£</text></g>`; } return o; };
const CLOCKB = (x, y, s, a1, a2 = 0) => `<g transform="translate(${x},${y}) scale(${s})"><circle r="120" fill="#fbf6e6" stroke="${INK}" stroke-width="10"/>` +
  Array.from({ length: 12 }, (_, i) => ln(`M${100 * sin(i * PI / 6)},${-100 * cos(i * PI / 6)} L${84 * sin(i * PI / 6)},${-84 * cos(i * PI / 6)}`, 5, '#3a3a40')).join('') +
  ln(`M0,0 L${55 * sin(a2)},${-55 * cos(a2)}`, 10, '#3a3a40') + ln(`M0,0 L${88 * sin(a1)},${-88 * cos(a1)}`, 7, '#c83a2a') + '<circle r="10" fill="#3a3a40"/></g>';
const STICKB = (x, y, a) => `<g transform="translate(${x},${y}) rotate(${a})">${ln('M0,0 L0,-300', 16, '#8a5a2a')}${ln('M0,-300 L10,-320', 14, '#6a4020')}</g>`;
const LANTB = (x, y, t) => `<g transform="translate(${x},${y + 60})">${ln('M0,-70 L0,-40', 5, '#3a3a40')}<circle r="70" fill="#ffd060" opacity=".25"/>${box(-30, -40, 60, 80, '#ffd86a', 8)}${ln('M-30,0 L30,0', 4, '#3a3a40')}</g>`;
const WATCHB = (x, y, t) => `<g transform="translate(${x},${y})"><circle r="46" fill="#e8c030" stroke="${INK}" stroke-width="7"/><circle r="34" fill="#fbf6e6"/>${ln(`M0,0 L${26 * sin(t * 6)},${-26 * cos(t * 6)}`, 4, '#c83a2a')}${ln('M0,-46 L0,-62', 6, '#e8c030')}</g>`;
const RAINB = (t, t0, T) => { if (t < t0 || t > t0 + T) return ''; let o = FX2.cloud ? '' : ''; for (let i = 0; i < 26; i++) { const ph = (t * 2.2 + i * .137) % 1, x = -700 + ((i * 53) % 26) * 54 - 120 * ph, y = -900 + 1900 * ph;
  o += ln(`M${x},${y} L${x - 30},${y + 90}`, 5, '#8ac8ff'); } return o; };
const WINDB = (t, t0, T) => { if (t < t0 || t > t0 + T) return ''; let o = ''; for (let i = 0; i < 6; i++) { const ph = ((t - t0) * 1.6 + i / 6) % 1, x = -800 + 1600 * ph, y = -500 + i * 140;
  o += `<path d="M${x},${y} q120,-40 240,0 q60,20 40,-50" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity="${1 - ph}"/>`; } return o; };
const SUNB = (x, y, t, u) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.back(clamp(u))}) rotate(${t * 40})"><circle r="90" fill="#ffd23a" stroke="${INK}" stroke-width="8"/>` +
  Array.from({ length: 10 }, (_, i) => ln(`M${115 * cos(i * .628)},${115 * sin(i * .628)} L${160 * cos(i * .628)},${160 * sin(i * .628)}`, 10, '#ffd23a')).join('') + '</g>';
const SWEATB = (t, x, y) => [0, 1].map(i => { const ph = (t * 1.8 + i * .5) % 1; return `<path d="M${x + i * 60},${y + 120 * ph} q-14,24 0,34 q14,-10 0,-34 z" fill="#8ad0ff" stroke="${INK}" stroke-width="4" opacity="${1 - ph}"/>`; }).join('');
const PILLOWB = (x, y) => `<g transform="translate(${x},${y})"><rect x="-90" y="-50" width="180" height="100" rx="40" fill="#ffffff" stroke="${INK}" stroke-width="7"/>${ln('M-50,-10 Q0,10 50,-10', 4, '#c8c8d0')}</g>`;
const GLOBEB = (x, y, t, u) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.back(clamp(u))})"><circle r="110" fill="#4a8ad8" stroke="${INK}" stroke-width="8"/>` +
  `<path d="M${-60 + 30 * sin(t)},-60 q40,-20 60,10 q-10,40 -50,30 z M${10 + 30 * sin(t)},20 q50,-10 60,30 q-30,40 -60,10 z" fill="#5ac05a" stroke="${INK}" stroke-width="5"/>` +
  [0, 1, 2].map(i => { const a = t * 2 + i * 2.1; return `<g transform="translate(${150 * cos(a)},${60 * sin(a)})">${ln('M0,-20 L0,20 M0,20 L-14,44 M0,20 L14,44 M-16,0 L16,0', 6, '#ffffff')}<circle cy="-34" r="14" fill="#ffffff" stroke="${INK}" stroke-width="4"/></g>`; }).join('') + '</g>';
const BOOKB = (x, y, s = 1, a = 0, title = 'WAGERS', col = '#7a2434') => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-110, -80, 220, 160, '#fbf6e6', 8)}${ln('M0,-80 L0,80', 5, '#c8b890')}${txt(-55, -30, title, 24, col)}` +
  [0, 1, 2].map(i => ln(`M-90,${10 + i * 22} L-20,${10 + i * 22} M20,${-40 + i * 22} L90,${-40 + i * 22}`, 3, '#8a8a90')).join('') + '</g>';
const RIBBONB = (t, t0, x, y) => { const u = t - t0; if (u < 0) return ln(`M${x - 400},${y} L${x + 400},${y}`, 10, '#e83a3a'); if (u > 1.5) return '';
  return ln(`M${x - 400},${y} Q${x - 200},${y + 200 * u} ${x - 40 - 100 * u},${y + 300 * u}`, 10, '#e83a3a') + ln(`M${x + 400},${y} Q${x + 200},${y + 200 * u} ${x + 40 + 100 * u},${y + 300 * u}`, 10, '#e83a3a'); };
const DRUMB = (x, y, t) => `<g transform="translate(${x},${y})"><ellipse cy="-50" rx="80" ry="26" fill="#f2ecd8" stroke="${INK}" stroke-width="6"/>${box(-80, -50, 160, 110, '#c83a2a', 4)}${ln('M-80,-40 L80,50 M80,-40 L-80,50', 4, '#e8c030')}` +
  ln(`M-40,-60 L${-100 + 20 * sin(t * 20)},${-160 - 30 * abs(sin(t * 20))}`, 6, '#8a5a2a') + '</g>';
const PUMPB = t => [{ lx: -120, ly: 300 + 90 * sin(t * 12), over: true, bow: .3 }, { lx: 120, ly: 300 - 90 * sin(t * 12), over: true, bow: .3 }];
const WALKIN = (ch, t, dir, o = {}) => { const P = walk(ch, t, { T: .3, S: 62, dir, x0: 0, face: 'proud', ...o }); P.x = 0; return P; };
const STRIDE = (ch, t, t0, t1, xa, xb, o = {}) => { const k = clamp((t - t0) / (t1 - t0)), dir = xb > xa ? 1 : -1;
  if (t < t0 || t > t1) return null; const P = walk(ch, t, { T: .26, S: 70, dir, x0: 0, ...o }); P.x = xa + (xb - xa) * k; return P; };

const ACT = {
  // 1. the club, 1809. "In 1809 (.18), a Scottish captain (1.96-2.14) bet (2.6) 1000 guineas (2.98-3.5) that he could walk one mile (4.26-4.72) every hour (5.0-5.28), for 1000 hours (6.0-6.42) in a row (7.06)."
  // Hank + Earl shake on it; Earl slams coins on the table, laughs; the steward writes it into the club's betting book; Hank marches on the spot to show off
  '1:r01_hank': (t, c) => { const { ch } = c, shake = t > 2.55 && t < 3.7, march = t > 4.2 && t < 5.6;
    const P = march ? WALKIN(ch, t, 1, { hands: PUMPB(t) }) : stand(ch, '34', 1, { hands: shake ? [{ lx: 260, ly: 330 + 30 * sin(t * 18), over: true, bow: .3 }, REST] : t > 5.6 ? [point(1, 120), REST] : [{ lx: 60, ly: 340, over: true, bow: .4 }, REST], face: shake ? 'k:smirk' : t > 5.6 ? 'proud' : 'sideeye', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, 2.6, 'DEAL!', 0, -350, '#ffd23a', -6, .7, 60) + W_(t, 4.3, 'left, right, left...', 0, -330, '#ffffff', 6, 1.2, 40) +
      LABEL(t, .15, '1809', 0, -640, '#ffd23a', 1.7) + LABEL(t, 1.9, 'A SCOTTISH CAPTAIN', 0, -640, '#ffffff', .65) + LABEL(t, 2.95, '1000 GUINEAS', 0, -640, '#ffd23a', 1.2) + LABEL(t, 4.2, '1 MILE', 0, -640, '#ffffff', .75) + LABEL(t, 4.95, 'EVERY HOUR', 0, -640, '#ff5a3a', 1.0) + LABEL(t, 5.95, '1000 HOURS IN A ROW', 0, -640, '#ffd23a', 1.9) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, shake = t > 2.55 && t < 3.7, lol = t > 4.3 && t < 6.6;
    const P = stand(ch, '34', -1, { hands: shake ? [{ lx: -260, ly: 330 + 30 * sin(t * 18), over: true, bow: .3 }, REST] : lol ? LOL : t > 3.7 && t < 4.3 ? [{ lx: -200, ly: 420, over: true, bow: .3 }, REST] : [{ lx: -60, ly: 340, over: true, bow: .4 }, REST], face: lol ? 'delight' : shake ? 'k:smirk' : 'k:happy', blink: blink(t, 2), rot: lol ? 6 * sin(t * 14) : 0 }, breathe(t, 3) + (lol ? 8 * abs(sin(t * 14)) : 0));
    return { P, front: COINSB(t, 3.75, -60, 300, -300, 560, 6) + W_(t, 3.8, 'CLINK!', -260, 380, '#ffd23a', 8, .5, 44) + W_(t, 4.6, 'HA HA HA!', 0, -360, '#ffffff', 6, 1.6, 54) + W_(t, 6.6, 'a THOUSAND hours?!', 0, -330, '#ffffff', -6, 1.2, 40) }; },
  '1:r01_lady': (t, c) => { const { ch } = c, write = t > 2.9 && t < 5.4;
    const P = stand(ch, '34', -1, { hands: write ? [{ lx: -60 + 40 * sin(t * 25), ly: 360 + 14 * cos(t * 19), over: true, bow: .3 }, { lx: 40, ly: 380, over: true, bow: .3 }] : t > 5.4 ? [{ lx: -170, ly: 260, over: true, bow: .3 }, REST] : [{ lx: -60, ly: 340, over: true, bow: .4 }, REST],
      held: t > 5.4 ? [{ hand: 0, over: true, svg: (x, y) => BOOKB(x - 30, y - 30, .8, -6) }] : write ? [{ hand: 1, over: true, svg: (x, y) => BOOKB(x - 40, y + 40, .7, 0) }] : [], face: write ? 'strain' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 3.0, '*scribble*', 0, -330, '#ffffff', -6, 1.6, 40) + W_(t, 5.6, 'IT IS WRITTEN.', 0, -340, '#ffd23a', 6, 1.2, 44) }; },

  // 2. the club. "That meant 42 days (.75-1.09) and nights (1.89) of walking (2.29), and he could never sleep (3.29-3.53) for more than about an hour (4.51-4.85)."
  // the steward counts days on a calendar; Hank flexes; Earl gives a huge yawn (foreshadow) and checks his watch
  '2:r02_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t > .7 ? [{ lx: -160, ly: 200 + 20 * sin(t * 6), over: true, bow: .3 }, REST] : [REST, REST], face: t > 3.2 ? 'sus' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: FX3.calendar(-260, -220, (t - .7) / .4, .8) + (t > 1.0 ? txt(-260, -150, String(Math.min(42, Math.floor((t - 1.0) * 30))), 90, '#c83a2a') : '') + LABEL(t, .7, '42 DAYS', 0, -640, '#ffd23a', 1.1) + LABEL(t, 1.85, '...AND NIGHTS', 0, -640, '#ffffff', 1.3) + LABEL(t, 3.25, 'NEVER MORE THAN', 0, -640, '#ffffff', 1.2) + LABEL(t, 4.45, '1 HOUR OF SLEEP', 0, -640, '#ff5a3a', 1.2) }; },
  '2:r02_hank': (t, c) => { const { ch } = c, flex = t > 2.0 && t < 3.2;
    const P = stand(ch, '34', 1, { hands: flex ? up2(160) : t > 3.3 ? [{ lx: 60, ly: 340, over: true, bow: .4 }, REST] : [REST, REST], face: flex ? 'proud' : t > 3.4 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 2.0, .3, 40));
    return { P, front: W_(t, 2.1, 'EASY.', 0, -350, '#ffd23a', -6, 1.0, 56) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, yawn = t > 3.3 && t < 4.6;
    const P = stand(ch, '34', -1, { hands: yawn ? [{ lx: -40, ly: 230, over: true, bow: .5 }, up2(0)[1]] : t > .3 && t < 3.0 ? [{ lx: -150, ly: 360, over: true, bow: .3 }, REST] : [REST, REST],
      held: t > .3 && t < 3.0 ? [{ hand: 0, over: true, svg: (x, y) => WATCHB(x, y - 20, t) }] : [], face: yawn ? 'scream' : 'sus', blink: blink(t, 2), rot: yawn ? -6 : 0 }, breathe(t, 3));
    return { P, front: W_(t, .5, 'tick tock...', 0, -330, '#ffffff', 6, 1.4, 40) + W_(t, 3.4, 'YAAAWN!', 0, -360, '#ffffff', 6, 1.0, 54) }; },

  // 3. close-up quote. "Ha! He will be snoring in a ditch by Tuesday!" - Earl points and laughs... and dozes off himself mid-laugh (ZZZ). Hank: deadpan.
  '3:r03_earl': (t, c) => { const { ch } = c, doze = t > 1.95;
    const P = doze ? DOZE(ch, 1, t) : stand(ch, '34', 1, { hands: t < 1.0 ? LOL : [point(1, 60), REST], face: 'delight', blink: blink(t, 2), rot: 5 * sin(t * 14) }, breathe(t, 3) + 8 * abs(sin(t * 14)));
    return { P, front: W_(t, .05, 'HA!', 0, -380, '#ffd23a', -8, .5, 70) + W_(t, .7, 'BY TUESDAY!', 0, -360, '#ffffff', 6, 1.0, 52) + (doze ? ZZB(t) + W_(t, 2.0, 'snrk...', 140, -200, '#ffffff', -8, .5, 40) : '') }; },
  '3:r03_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330, over: true, bow: .4 }, { lx: 60, ly: 340, over: true, bow: .4 }], face: t > 2.0 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4), head: t > 2.0 ? -8 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 2.15, '...sure.', 0, -330, '#ffffff', -6, .4, 44) }; },

  // 4. the heath, day 1. "So on the 1st of June (.83-1.27), Captain Barclay (1.97-2.25) started walking (2.77-2.95) on Newmarket Heath (3.69-4.11), through rain (5.03), wind (5.73), and blazing sun (6.13-6.31)."
  // Hank strides across and back; rain, then wind (blows Earl's newspaper away), then a scorching sun - Hank keeps walking, sweating. The attendant times him with a watch.
  '4:r04_hank': (t, c) => { const { ch } = c, wet = t > 5.0 && t < 5.7, hot = t > 6.1;
    const P = STRIDE(ch, t, 2.7, 4.6, -900, 500, { face: 'proud' }) || STRIDE(ch, t, 4.6, 7.4, 500, -300, { face: wet ? 'awkward' : hot ? 'strain' : 'proud', hands: wet ? [{ lx: 40, ly: 40, over: true, bow: .4 }, REST] : undefined }) ||
      stand(ch, '34', 1, { hands: [{ lx: 60, ly: 340, over: true, bow: .4 }, REST], face: 'proud', blink: blink(t, 2.3) }, breathe(t, 3));
    if (t < 2.7) P.x = -900;
    return { P, front: (hot ? SWEATB(t, P.x + 60, -40) : '') + LABEL(t, .8, '1 JUNE 1809', 0, -640, '#ffd23a', 1.1) + LABEL(t, 1.95, 'CAPTAIN BARCLAY', 0, -640, '#ffffff', 1.6) + LABEL(t, 3.65, 'NEWMARKET HEATH', 0, -640, '#ffd23a', 1.3) + LABEL(t, 5.0, 'RAIN', 0, -640, '#8ac8ff', .7) + LABEL(t, 5.7, 'WIND', 0, -640, '#ffffff', .4) + LABEL(t, 6.1, 'SUN', 0, -640, '#ffd23a', 1.2) }; },
  '4:r04_earl': (t, c) => { const { ch } = c, wind = t > 5.7 && t < 6.2;
    const P = stand(ch, '34', -1, { hands: wind ? MILL(t, 20, 180) : t < 5.7 ? [{ lx: -100, ly: 430, over: true, bow: .3 }, { lx: 100, ly: 430, over: true, bow: .3 }] : [REST, REST], face: wind ? 'scream' : t > 6.2 ? 'tired' : 'sus', blink: blink(t, 2), rot: wind ? -12 : 0 }, breathe(t, 3));
    const paper = t < 5.7 ? `<g transform="translate(0,${430})">${box(-130, -90, 260, 180, '#efe8d0', 4)}${txt(0, -40, 'GAZETTE', 30, '#3a3a40')}</g>` : t < 7 ? `<g transform="translate(${(t - 5.7) * 1400},${260 - (t - 5.7) * 600}) rotate(${(t - 5.7) * 700})">${box(-130, -90, 260, 180, '#efe8d0', 4)}</g>` : '';
    return { P, front: paper + W_(t, 2.9, 'he won\'t last.', 0, -330, '#ffffff', 6, 1.4, 40) + W_(t, 5.75, 'MY PAPER!', 0, -360, '#ffffff', -6, .5, 50) + (t > 6.3 ? SWEATB(t, 40, -40) : '') }; },
  '4:r04_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -150, ly: 300, over: true, bow: .3 }, t > 2.7 && t < 3.0 ? point(-1, 200) : REST], held: [{ hand: 0, over: true, svg: (x, y) => WATCHB(x, y - 20, t) }], face: 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 2.7, 'GO!', 0, -360, '#ffd23a', -6, .5, 64) + RAINB(t, 4.95, .8) + WINDB(t, 5.65, .55) + SUNB(380, -900, t, (t - 6.05) / .3) }; },

  // 5. night. "His trick (.52) was to walk at the end of one hour (1.06-2.06) and the start of the next (2.64-3.08), so he could grab a longer nap (3.96-4.54)."
  // a big clock: the minute hand sweeps :45 -> :15 while Hank walks two miles back to back, then flops onto a pillow ZZZ. Earl dozes on his feet, wakes ("still walking?!"), dozes again.
  '5:r05_hank': (t, c) => { const { ch } = c, nap = t > 3.9;
    const P = STRIDE(ch, t, .9, 3.8, 700, 0, { face: 'strain' }) || (nap ? DOZE(ch, 1, t, { hands: [{ lx: 140, ly: 120, over: true, bow: .4 }, REST] }) : stand(ch, '34', 1, { hands: [REST, REST], face: 'tired', blink: blink(t, 1.5) }, breathe(t, 3)));
    if (t < .9) P.x = 700; if (nap) P.x = 0;
    const ang = t < 1.0 ? 1.5 * PI : t < 3.6 ? 1.5 * PI + PI * (t - 1.0) / 2.6 : 2.5 * PI;
    return { P, front: CLOCKB(_MID ? _MID[0] + 300 : 300, _MID ? _MID[1] + 520 : -500, .8, ang, PI * .4) + (nap ? PILLOWB(P.x + 110, 120) + ZZB(t, P.x + 80, -80) : '') + LABEL(t, .45, 'HIS TRICK:', 0, -640, '#ffd23a', .6) + LABEL(t, 1.05, 'END OF ONE HOUR', 0, -640, '#ffffff', 1.5) + LABEL(t, 2.6, '+ START OF THE NEXT', 0, -640, '#ffffff', 1.3) + LABEL(t, 3.9, '= A LONGER NAP!', 0, -640, '#ff5a3a', 1.4) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, awake = t > 1.9 && t < 3.0;
    const P = awake ? stand(ch, '34', -1, { hands: [point(-1, 40), REST], face: 'jawdrop', blink: null }, jump(t, 1.9, .25, 50)) : DOZE(ch, -1, t);
    return { P, front: (awake ? W_(t, 1.95, 'huh?! STILL WALKING?!', 0, -360, '#ffffff', 6, 1.0, 44) : ZZB(t)) }; },
  '5:r05_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -150, ly: 150, over: true, bow: .3 }, REST], held: [{ hand: 0, over: true, svg: (x, y) => LANTB(x, y, t) }], face: t > 4.0 ? 'k:smirk' : 'tired', blink: blink(t, 1.6) }, breathe(t, 3));
    return { P, front: W_(t, 4.2, 'shhh...', 0, -330, '#ffffff', -6, .9, 44) }; },

  // 6. night, week 5. "By week 5 (.37-.55) he was so tired (1.35) that his helpers had to wake him up (2.67-2.97) by whacking him with a stick (3.37-4.19)."
  // Hank asleep on his feet, swaying; the attendant winds up - WHACK! - Hank shoots up and walks off; the second swing catches the sleeping Earl - OW!
  '6:r06_hank': (t, c) => { const { ch } = c, hit = t > 3.4;
    const P = hit ? (t < 3.9 ? stand(ch, '34', 1, { hands: up2(80), face: 'scream', blink: null }, jump(t, 3.4, .35, 120)) : (STRIDE(ch, t, 3.9, 5.2, 0, 700, { face: "awkward" }) || stand(ch, "34", 1, { face: "awkward", hands: [REST, REST] }, 0))) : DOZE(ch, 1, t);
    return { P, front: (hit ? (t < 4.2 ? FX6.stars(0, -60, t) : '') + W_(t, 3.45, "I'M UP! I'M UP!", 0, -360, '#ffffff', 6, 1.0, 46) : ZZB(t)) + LABEL(t, .3, 'WEEK 5', 0, -640, '#ffd23a', 1.0) + LABEL(t, 1.3, 'SO. TIRED.', 0, -640, '#ffffff', 1.3) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, hit = t > 4.25;
    const P = hit ? stand(ch, '34', 1, { hands: [{ lx: -20, ly: 60, over: true, bow: .4 }, REST], face: 'rage', blink: null }, jump(t, 4.25, .3, 80)) : DOZE(ch, 1, t);
    return { P, front: hit ? W_(t, 4.3, 'OW!! I WAS ASLEEP!', 0, -360, '#ffffff', -6, .8, 44) + FX6.stars(0, -60, t) : ZZB(t) }; },
  '6:r06_lady': (t, c) => { const { ch } = c, wind = t > 2.6 && t < 3.4, sw1 = t > 3.35 && t < 3.6, sw2 = t > 4.1 && t < 4.35;
    const a = wind ? -60 - 40 * clamp((t - 2.6) / .8) : sw1 || sw2 ? 70 : t > 3.6 && t < 4.1 ? -90 : -20;
    const P = stand(ch, '34', -1, { hands: [{ lx: -120 + (sw1 || sw2 ? -150 : 60), ly: wind ? 140 : 260, over: true, bow: .3 }, REST], held: [{ hand: 0, over: true, svg: (x, y) => STICKB(x, y + 40, -a) }], face: wind ? 'evil' : 'strain', blink: blink(t, 2.4), rot: sw1 || sw2 ? -10 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 2.7, 'sorry, sir...', 0, -330, '#ffffff', 6, .7, 40) + W_(t, 3.38, 'WHACK!', -300, -120, '#ffd23a', -8, .5, 66) + W_(t, 4.12, 'WHACK!', -300, -120, '#ffd23a', 8, .5, 66) }; },

  // 7. the heath, packed. "10,000 people (.22-.88) came to watch (1.2-1.66), and by the end (2.62), 100,000 pounds (3.2-3.94) was riding on him (4.48-5.0)."
  // Hank strides past waving like a hero; the attendant cheers; Earl, sweating, watches money rain down and frantically counts his coins
  '7:r07_hank': (t, c) => { const { ch } = c;
    const P = STRIDE(ch, t, 0, 12, -700, 1360, { face: 'delight', hands: [{ lx: 160 + 40 * sin(t * 8), ly: 20, over: true, bow: .3 }, REST] });
    return { P, front: W_(t, 1.2, 'hello, Newmarket!', P.x, -330, '#ffffff', -6, 1.2, 40) + LABEL(t, .2, '10,000 PEOPLE', 0, -640, '#ffd23a', 2.2) + LABEL(t, 3.15, '£100,000 IN BETS', 0, -640, '#ffd23a', 1.4) + LABEL(t, 4.45, '...ALL ON HIM', 0, -640, '#ff5a3a', 1.2) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, count = t > 3.1;
    const P = stand(ch, '34', -1, { hands: count ? [{ lx: -60 + 30 * sin(t * 22), ly: 330, over: true, bow: .3 }, { lx: 60, ly: 360, over: true, bow: .3 }] : [{ lx: -40, ly: 200, over: true, bow: .4 }, REST], face: count ? 'terrified' : 'awkward', blink: blink(t, 2), rot: count ? 3 * sin(t * 30) : 0 }, breathe(t, 3));
    return { P, front: SWEATB(t, 50, -40) + COINRAIN(t, 3.1, 2.6) + W_(t, 3.5, 'one... two... uh oh', 0, -340, '#ffffff', 6, 1.6, 40) }; },
  '7:r07_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: MILL(t, 9, 160), face: 'delight', blink: blink(t, 2.4) }, breathe(t, 3) + 20 * abs(sin(t * 6)));
    return { P, front: W_(t, .9, 'HUZZAH!', 0, -350, '#ffd23a', -6, 1.2, 54) + W_(t, 4.6, 'GO, CAPTAIN!', 0, -340, '#ffffff', 6, 1.0, 44) + FX3.confetti(0, -500, t, (t - 4.4) / 1.2) }; },

  // 8. golden finish. "You see (.25-.35), on the 42nd day (.95-1.63) he walked his last mile (2.13-2.73), won the bet (3.53-3.88), and started a walking craze (4.49-5.25) around the world (5.73-6.12)."
  // Hank breaks the ribbon - confetti, arms up; Earl had dozed off and wakes to see it ("WHAT?!"), then faints; the attendant starts power-walking on the spot (the craze), a globe of tiny walkers spins up
  '8:r08_hank': (t, c) => { const { ch } = c, won = t > 2.75;
    const P = STRIDE(ch, t, .3, 2.75, -600, 0, { face: 'strain' }) || stand(ch, '34', 1, { hands: won ? up2(60) : [REST, REST], face: won ? 'delight' : 'strain', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 2.8, .4, 110) + jump(t, 3.5, .35, 80));
    if (t < .3) P.x = -600;
    return { P, front: RIBBONB(t, 2.7, 0, 520) + FX3.confetti(0, -500, t, (t - 2.75) / 1.6) + W_(t, 3.5, 'I WON!', 0, -380, '#ffd23a', -6, 1.0, 66) + LABEL(t, .9, 'DAY 42', 0, -640, '#ffd23a', 1.1) + LABEL(t, 2.1, 'MILE 1000', 0, -640, '#ffffff', 1.3) + LABEL(t, 3.5, 'BET WON!', 0, -640, '#ffd23a', .9) + LABEL(t, 4.45, 'A WALKING CRAZE', 0, -640, '#ffffff', 1.2) + LABEL(t, 5.7, 'AROUND THE WORLD', 0, -640, '#ffd23a', 1.2) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, woke = t > 3.0, faint = t > 4.3;
    const P = faint ? KOB(ch, -1, t, 4.3) : woke ? stand(ch, '34', -1, { hands: [{ lx: -60, ly: 120, over: true, bow: .4 }, { lx: 60, ly: 120, over: true, bow: .4 }], face: 'jawdrop', blink: null }, jump(t, 3.0, .25, 60)) : DOZE(ch, -1, t);
    return { P, front: (woke ? W_(t, 3.05, 'WHAT?! HE DID IT?!', 0, -360, '#ffffff', 6, 1.1, 46) : ZZB(t)) }; },
  '8:r08_lady': (t, c) => { const { ch } = c, craze = t > 4.4;
    const P = craze ? WALKIN(ch, t, -1, { face: 'delight', hands: PUMPB(t) }) : stand(ch, '34', -1, { hands: t > 2.75 ? up2(80) : [REST, REST], face: t > 2.75 ? 'delight' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + jump(t, 2.9, .35, 70));
    return { P, front: GLOBEB(0, -380, t, (t - 5.6) / .4) + W_(t, 4.5, 'everybody WALK!', 0, -330, '#ffffff', -6, 1.0, 42) }; },

  // 9. dusk, off to war. "And his reward (.61) for all that walking (1.11-1.55)? Five days later (2.09-2.51), he marched off (3.27-3.45) to war (3.93)."
  // Hank in redcoat flops down, "finally... a nap" - a drum rolls - he jumps up and marches away; Earl still asleep, wakes: "is he STILL walking?!" and nods off again (loop)
  '9:r09_hank': (t, c) => { const { ch } = c, march = t > 3.1;
    const P = march ? STRIDE(ch, t, 3.1, 12, 0, 3240, { face: 'awkward', hands: [{ lx: 80, ly: 120, over: true, bow: .3 }, REST] }) : t < 2.0 ? DOZE(ch, 1, t) : stand(ch, '34', 1, { hands: up2(100), face: 'jawdrop', blink: null }, jump(t, 2.0, .3, 90));
    return { P, front: (t < 2.0 ? ZZB(t) + W_(t, .1, 'finally... a nap', 0, -330, '#ffffff', -6, 1.2, 40) : '') + W_(t, 3.2, 'LEFT! RIGHT! LEFT!', P.x, -340, '#ffffff', 6, 1.6, 42) +
      LABEL(t, .55, 'HIS REWARD?', 0, -640, '#ffd23a', 1.4) + LABEL(t, 2.05, '5 DAYS LATER', 0, -640, '#ffffff', 1.1) + LABEL(t, 3.25, 'OFF TO WAR!', 0, -640, '#ff5a3a', 1.6) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, woke = t > 4.6 && t < 5.7;
    const P = woke ? stand(ch, '34', 1, { hands: [point(1, 40), REST], face: 'jawdrop', blink: null }, jump(t, 4.6, .25, 50)) : DOZE(ch, 1, t);
    return { P, front: woke ? W_(t, 4.65, 'is he STILL walking?!', 0, -360, '#ffffff', 6, 1.0, 44) : ZZB(t) }; },
  '9:r09_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t > 3.2 ? [{ lx: -170, ly: 40 + 50 * sin(t * 10), over: true, bow: .3 }, REST] : [{ lx: -100, ly: 420, over: true, bow: .3 }, REST], face: t > 3.2 ? 'k:smirk' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: DRUMB(-200, 480, t) + W_(t, 2.05, 'BRRRUM!', -200, 260, '#ffd23a', -8, .8, 50) + W_(t, 3.4, 'bye, captain!', 0, -330, '#ffffff', 6, 1.4, 40) }; },
};
// a faint: fall over sideways (local fall helper of the head file)
function KOB(ch, dir, t, t0) { return FALLN(ch, '34', dir, t, t0); }
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
