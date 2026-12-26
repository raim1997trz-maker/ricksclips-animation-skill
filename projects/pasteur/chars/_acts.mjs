// PASTEUR'S SWAN-NECK FLASKS (Paris 1859-64): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Pouchet (Earl) keeps shouting "LIFE FROM NOTHING!" - and each time it is obviously something that just fell or crawled in (a fly, a mouse, a marmot).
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

// ---- PASTEUR helpers (suffix P)
const FLASKPP = (x, y, s = 1, cloudy = false, a = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><circle cx="0" cy="0" r="80" fill="rgba(220,240,255,.55)" stroke="${INK}" stroke-width="7"/>` +
  `<path d="M-74,20 A80,80 0 0 0 74,20 Z" fill="${cloudy ? '#b8a060' : '#d8ecff'}" stroke="none"/>` + (cloudy ? [[-30, 40], [20, 50], [0, 30], [40, 30]].map(([gx, gy]) => `<circle cx="${gx}" cy="${gy}" r="8" fill="#6a8a3a"/>`).join('') : '') +
  `<path d="M0,-78 Q8,-150 -20,-190 Q-60,-230 -110,-190 Q-150,-150 -190,-170" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path d="M0,-78 Q8,-150 -20,-190 Q-60,-230 -110,-190 Q-150,-150 -190,-170" fill="none" stroke="#e8f4ff" stroke-width="12" stroke-linecap="round"/></g>`;
const GERMP = (x, y, s = 1, t = 0, col = '#6ac04a', a = 0) => `<g transform="translate(${x},${y + 6 * sin(t * 8 + x)}) rotate(${a}) scale(${s})">` + Array.from({ length: 8 }, (_, i) => ln(`M${40 * cos(i * .785)},${40 * sin(i * .785)} L${58 * cos(i * .785 + .2 * sin(t * 9))},${58 * sin(i * .785 + .2 * sin(t * 9))}`, 6, col)).join('') +
  `<circle r="42" fill="${col}" stroke="${INK}" stroke-width="6"/><circle cx="-14" cy="-6" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="-6" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="-12" cy="-5" r="4" fill="${INK}"/><circle cx="16" cy="-5" r="4" fill="${INK}"/><path d="M-14,14 Q0,24 14,14" stroke="${INK}" stroke-width="4" fill="none"/></g>`;
const FLYP = (x, y, t) => `<g transform="translate(${x},${y})"><ellipse cx="-16" cy="-14" rx="16" ry="${8 + 4 * sin(t * 60)}" fill="rgba(255,255,255,.8)" stroke="${INK}" stroke-width="3"/><ellipse cx="16" cy="-14" rx="16" ry="${8 + 4 * cos(t * 60)}" fill="rgba(255,255,255,.8)" stroke="${INK}" stroke-width="3"/><ellipse rx="16" ry="12" fill="#2a2a30"/><circle cx="12" cy="-4" r="5" fill="#c83a2a"/></g>`;
const FLYPATH = (t, t0, x0, y0, T = 2) => { const u = t - t0; if (u < 0 || u > T) return ''; return FLYP(x0 + 260 * sin(u * 3) + 120 * u, y0 - 200 * u + 60 * sin(u * 7), t) + W_(t, t0, 'bzzz', x0 + 80, y0 - 80, '#ffffff', 6, .8, 34); };
const MOUSEP = (x, y, s = 1, dir = 1) => `<g transform="translate(${x},${y}) scale(${s * dir},${s})"><ellipse rx="60" ry="38" fill="#a8a0a0" stroke="${INK}" stroke-width="6"/><circle cx="52" cy="-12" r="30" fill="#a8a0a0" stroke="${INK}" stroke-width="6"/>` +
  `<circle cx="40" cy="-44" r="18" fill="#f0b0b8" stroke="${INK}" stroke-width="5"/><circle cx="62" cy="-18" r="5" fill="${INK}"/><circle cx="82" cy="-8" r="6" fill="#f08090"/>${ln('M-60,10 Q-110,30 -130,-10', 5, '#f0b0b8')}</g>`;
const MARMOTP = (x, y, u) => u <= 0 ? '' : `<g transform="translate(${x},${y + 120 * (1 - ease.back(clamp(u)))})"><ellipse cy="-60" rx="56" ry="76" fill="#9a6a3a" stroke="${INK}" stroke-width="6"/><circle cy="-140" r="44" fill="#9a6a3a" stroke="${INK}" stroke-width="6"/>` +
  `<circle cx="-16" cy="-148" r="6" fill="${INK}"/><circle cx="16" cy="-148" r="6" fill="${INK}"/><ellipse cy="-126" rx="14" ry="9" fill="#3a2a1a"/>${box(-10, -118, 20, 14, '#ffffff', 2)}<ellipse cy="0" rx="90" ry="20" fill="#ffffff" stroke="${INK}" stroke-width="5"/></g>`;
const SWANP = (x, y, s, u) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${s * ease.back(clamp(u))})"><ellipse rx="110" ry="60" fill="#ffffff" stroke="${INK}" stroke-width="7"/>` +
  `<path d="M70,-20 Q110,-120 60,-170 Q30,-200 10,-170" fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round"/><path d="M70,-20 Q110,-120 60,-170 Q30,-200 10,-170" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round"/><path d="M8,-176 L-30,-164 L8,-158 Z" fill="#f08a2a" stroke="${INK}" stroke-width="5"/><circle cx="24" cy="-176" r="5" fill="${INK}"/></g>`;
const BUBP = (t, x, y, w = 80) => [0, 1, 2, 3].map(i => { const ph = (t * 1.6 + i / 4) % 1; return `<circle cx="${x - w / 2 + ((i * 37) % w)}" cy="${y - 140 * ph}" r="${8 + 8 * ph}" fill="none" stroke="#ffffff" stroke-width="4" opacity="${1 - ph}"/>`; }).join('');
const STINKP = (t, x, y) => [0, 1, 2].map(i => { const ph = (t * .9 + i / 3) % 1; return `<path d="M${x + i * 40 - 40},${y - 160 * ph} q-20,-30 0,-60 q20,-30 0,-60" fill="none" stroke="#8ac040" stroke-width="7" stroke-linecap="round" opacity="${1 - ph}"/>`; }).join('');
const DUSTP = (t, x, y, w = 600, n = 14) => Array.from({ length: n }, (_, i) => { const ph = (t * .35 + i / n) % 1, px = x - w / 2 + ((i * 53) % w) + 30 * sin(t * 2 + i), py = y + 700 * ph;
  return i % 3 === 0 ? GERMP(px, py, .35, t, '#6ac04a') : `<circle cx="${px}" cy="${py}" r="${6 + i % 4}" fill="#c8b898" stroke="${INK}" stroke-width="2"/>`; }).join('');
const MAGP = (x, y) => `<g transform="translate(${x},${y})"><circle r="56" fill="rgba(200,230,255,.4)" stroke="${INK}" stroke-width="9"/>${ln('M40,40 L110,110', 16, '#5a3a1a')}</g>`;
const BOWLP = (x, y, s = 1, col = '#b8a060') => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-90,-10 Q-80,70 0,72 Q80,70 90,-10 Z" fill="#f2ecd8" stroke="${INK}" stroke-width="7"/><ellipse cy="-10" rx="90" ry="18" fill="${col}" stroke="${INK}" stroke-width="6"/></g>`;
const PRIZEP = (x, y, s = 1, open_ = 0) => `<g transform="translate(${x},${y}) scale(${s})">${box(-110, -60, 220, 110, '#c8a040', 10)}${box(-115, -80 - 60 * open_, 230, 34, '#a8802a', 8)}${txt(0, 10, '2500 F', 34, '#7a2434')}` +
  (open_ > 0 ? [0, 1, 2, 3].map(i => `<circle cx="${-60 + i * 40}" cy="${-70 - 20 * open_ * (i % 2)}" r="18" fill="#ffd23a" stroke="${INK}" stroke-width="4"/>`).join('') : '') + '</g>';
const SOAPP = (t, u) => u <= 0 ? '' : Array.from({ length: 10 }, (_, i) => { const ph = (t * .5 + i / 10) % 1; return `<circle cx="${-500 + ((i * 113) % 1000)}" cy="${-200 - 500 * ph}" r="${20 + (i % 3) * 12}" fill="rgba(200,230,255,.35)" stroke="#ffffff" stroke-width="4" opacity="${1 - ph}"/>`; }).join('');
const BENDP = (t, x, y, u) => { const k = clamp(u); return `<g transform="translate(${x},${y})"><path d="M-160,0 Q${-60},${-140 * k} 0,${-80 * k} Q${60},${-20 * k} 160,${-120 * k}" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round"/><path d="M-160,0 Q${-60},${-140 * k} 0,${-80 * k} Q${60},${-20 * k} 160,${-120 * k}" fill="none" stroke="#e8f4ff" stroke-width="11" stroke-linecap="round"/>` +
  `<path d="M-10,90 Q0,40 10,90 Q20,40 30,95" fill="#5a9aff" stroke="${INK}" stroke-width="4" opacity="${.6 + .4 * sin(t * 20)}"/></g>`; };
const NECKDIAG = (t, x, y, u) => { if (u <= 0) return ''; const s = ease.out(clamp(u)); let o = `<g transform="translate(${x},${y}) scale(${1.5 * s})">` + FLASKPP(0, 0, 1, false);
  for (let i = 0; i < 6; i++) { const ph = ((t - 0) * .6 + i / 6) % 1; const px = -190 + 110 * Math.min(1, ph * 2), py = -170 + (ph < .5 ? -20 * sin(ph * PI * 2) : 0); o += GERMP(px, py, .22, t, i % 2 ? '#6ac04a' : '#c8a060'); }
  return o + `<path d="M-60,-232 l20,20 m0,-20 l-20,20" stroke="#e83a3a" stroke-width="8"/></g>`; };

const ACT = {
  // 1. the Academy, 1859. "In 1859 (.18), two French scientists (1.78-2.4) got into a nasty argument (3.3-3.62), and the Academy of Sciences (4.56-5.22) offered a prize (5.54-5.92) to settle it (6.54-6.78)."
  // Hank and Earl argue nose to nose (AIR! / SOUP!); the secretary bangs the table and opens the prize chest. Gag #1: Earl points at the flask on the table - "LIFE!" - a fly buzzes out of it.
  '1:r01_hank': (t, c) => { const { ch } = c, argue = t > 3.0 && t < 4.4;
    const P = stand(ch, '34', 1, { hands: argue ? [point(1, 80 + 40 * sin(t * 12)), REST] : t > 6.4 ? [{ lx: 60, ly: 340, over: true, bow: .4 }, REST] : [REST, REST], face: argue ? 'k:angry' : t > 6.6 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.3), rot: argue ? 8 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 3.1, 'AIR!', 0, -360, '#8ac8ff', -8, .4, 62) + W_(t, 3.7, 'GERMS!', 0, -360, '#8ac8ff', -8, .5, 56) +
      LABEL(t, .15, '1859', 0, -640, '#ffd23a', 1.5) + LABEL(t, 1.75, 'TWO FRENCH SCIENTISTS', 0, -640, '#ffffff', 1.4) + LABEL(t, 3.25, 'A NASTY ARGUMENT', 0, -640, '#ff5a3a', 1.2) + LABEL(t, 4.5, 'THE ACADEMY OF SCIENCES', 0, -640, '#ffffff', 1.0) + LABEL(t, 5.5, 'OFFERED A PRIZE', 0, -640, '#ffd23a', 1.9) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, argue = t > 3.0 && t < 4.4, life = t > .6 && t < 1.7;
    const P = stand(ch, '34', -1, { hands: argue ? [point(-1, 80 + 40 * cos(t * 12)), REST] : life ? [point(1, 60), REST] : [REST, REST], face: argue ? 'rage' : life ? 'starstruck' : 'k:happy', blink: blink(t, 2), rot: argue ? -8 : 0 }, breathe(t, 3) + jump(t, .6, .3, 50));
    return { P, front: W_(t, .65, 'LIFE!', 0, -360, '#6ac04a', 6, .8, 60) + FLYPATH(t, .9, 260, 120, 1.6) + W_(t, 3.4, 'SOUP!', 0, -360, '#c8a060', 8, .4, 62) + W_(t, 4.0, 'NOTHING!', 0, -360, '#c8a060', 8, .4, 56) }; },
  '1:r01_lady': (t, c) => { const { ch } = c, bang = t > 4.4 && t < 4.7, prize = t > 5.4;
    const P = stand(ch, '34', -1, { hands: bang ? [{ lx: -100, ly: 120 + 300 * clamp((t - 4.4) / .15), over: true, bow: .3 }, REST] : prize ? [{ lx: -160, ly: 240, over: true, bow: .3 }, { lx: 40, ly: 260, over: true, bow: .3 }] : [REST, REST], face: bang ? 'k:angry' : prize ? 'proud' : 'awkward', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 4.5, 'ORDER!', 0, -360, '#ffd23a', -6, .6, 60) + (prize ? PRIZEP(-60, 160, .9, clamp((t - 5.9) / .4)) : '') + W_(t, 6.0, 'PROVE IT!', 0, -340, '#ffffff', 6, 1.2, 48) }; },

  // 2. Pouchet's lab. "Felix Pouchet (.25-.71) said that if you leave soup out (1.73-2.13) long enough (2.35-2.57), tiny creatures (3.5) simply pop into life (4.6-5.3) from the soup itself (6.0)."
  // Earl proudly sets down a bowl of old soup, waits (a cobweb grows on him), then cartoon germs POP out of it; he cheers. Hank holds his nose; the assistant gags.
  '2:r02_earl': (t, c) => { const { ch } = c, wait = t > 2.2 && t < 3.4, pop = t > 4.5;
    const P = stand(ch, '34', 1, { hands: t < 2.2 ? [{ lx: 200, ly: 400, over: true, bow: .3 }, REST] : pop ? up2(80) : [REST, REST], face: wait ? 'tired' : pop ? 'starstruck' : 'proud', blink: blink(t, 2), head: wait ? 10 : 0 }, breathe(t, 3) + (pop ? 14 * abs(sin(t * 10)) : 0));
    return { P, front: (t < 2.2 ? BOWLP(220, 400, .9) : '') + LABEL(t, .2, 'FELIX POUCHET', 0, -640, '#ffd23a', 1.4) + LABEL(t, 1.7, 'LEAVE SOUP OUT...', 0, -640, '#ffffff', 1.0) + LABEL(t, 2.7, '...LONG ENOUGH', 0, -640, '#ffffff', .8) + LABEL(t, 3.5, 'TINY CREATURES', 0, -640, '#6ac04a', 1.1) + LABEL(t, 4.6, 'POP INTO LIFE!', 0, -640, '#ffd23a', 1.3) +
      (wait ? W_(t, 2.3, '...any minute...', 0, -330, '#ffffff', 6, 1.0, 40) : '') + (pop ? W_(t, 4.7, 'LIFE!!', 0, -370, '#6ac04a', -6, 1.0, 64) : '') }; },
  '2:r02_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t > 1.9 ? [{ lx: 40, ly: 230, over: true, bow: .5 }, REST] : [REST, REST], face: t > 1.9 ? 'sick' : 'sus', blink: blink(t, 2.3), rot: t > 1.9 ? -5 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 2.0, 'ugh. that smell.', 0, -330, '#ffffff', -6, 1.2, 40) + W_(t, 5.4, 'riiight.', 0, -330, '#ffffff', -6, .9, 40) }; },
  '2:r02_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -120, ly: 380, over: true, bow: .3 }, { lx: 60, ly: 400, over: true, bow: .3 }], face: t > 4.5 ? 'terrified' : 'sick', blink: blink(t, 2.4), rot: t > 4.5 ? -10 : 0 }, breathe(t, 3));
    const pops = [4.6, 4.8, 5.0, 5.25, 5.5].map((t0, i) => t > t0 ? GERMP(-120 + (i - 2) * 70, 300 - 260 * ease.back(clamp((t - t0) / .4)) - 40 * i, .7, t, ['#6ac04a', '#c8a060', '#8ad0ff', '#ff8ab0', '#ffd23a'][i]) + W_(t, t0, 'POP!', -120 + (i - 2) * 70, 120 - 40 * i, '#ffffff', 8, .3, 36) : '').join('');
    return { P, front: BOWLP(-120, 380, 1) + STINKP(t, -120, 330) + pops }; },

  // 3. close-up quote. "Life from nothing! I have seen it with my own eyes!" - Earl points at a jar - a MOUSE pops out of it. Hank: "that's a mouse."
  '3:r03_earl': (t, c) => { const { ch } = c, m = t > 1.2;
    const P = stand(ch, '34', 1, { hands: [point(1, m ? 120 : 40), { lx: -60, ly: 200, over: true, bow: .4 }], face: m ? 'starstruck' : 'proud', blink: blink(t, 2) }, breathe(t, 3) + jump(t, 1.25, .3, 60));
    return { P, front: W_(t, .1, 'LIFE FROM NOTHING!', 0, -380, '#6ac04a', -6, 1.0, 50) + (m ? MOUSEP(360, 380 - 140 * ease.back(clamp((t - 1.2) / .3)), .9, -1) + W_(t, 1.3, 'squeak!', 360, 160, '#ffffff', 8, .6, 40) : '') + W_(t, 1.55, 'MY OWN EYES!', 0, -380, '#ffffff', 6, .9, 48) }; },
  '3:r03_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330, over: true, bow: .4 }, { lx: 60, ly: 340, over: true, bow: .4 }], face: t > 1.9 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 2.0, "...that's a mouse.", 0, -330, '#ffffff', -6, .9, 42) }; },

  // 4. Pasteur's clean lab. "Louis Pasteur (.25-.43) thought the germs (1.39) were floating in the air (1.82-2.45), and just landing in the soup (3.32-3.94)."
  // Hank looks up through a magnifying glass at dust + germs drifting down onto a bowl; Earl sniffs the air, sees nothing; the assistant sweeps dust.
  '4:r04_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t > 1.2 ? [{ lx: 160, ly: 60, over: true, bow: .3 }, REST] : [REST, REST], held: t > 1.2 ? [{ hand: 0, over: true, svg: (x, y) => MAGP(x + 30, y - 40) }] : [], face: t > 3.3 ? 'proud' : 'sus', blink: blink(t, 2.3), head: t > 1.2 && t < 3.3 ? -14 : 0 }, breathe(t, 3));
    return { P, front: (t > 1.3 ? DUSTP(t, 200, -800, 900) : '') + LABEL(t, .2, 'LOUIS PASTEUR', 0, -640, '#ffd23a', 1.0) + LABEL(t, 1.35, 'GERMS IN THE AIR', 0, -640, '#8ac8ff', 1.8) + LABEL(t, 3.3, '...LANDING IN THE SOUP', 0, -640, '#ffffff', 1.3) }; },
  '4:r04_earl': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -40, ly: 260, over: true, bow: .5 }, REST], face: t > 2.4 ? 'confused' : 'k:smirk', blink: blink(t, 2), head: 8 * sin(t * 4) }, breathe(t, 3));
    return { P, front: W_(t, 1.5, '*sniff sniff*', 0, -330, '#ffffff', 6, 1.0, 40) + W_(t, 2.6, 'I see NOTHING.', 0, -340, '#ffffff', -6, 1.2, 42) }; },
  '4:r04_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -80 + 70 * sin(t * 9), ly: 480, over: true, bow: .3 }, { lx: -20 + 70 * sin(t * 9), ly: 400, over: true, bow: .3 }], face: 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: `<g transform="translate(${-50 + 70 * sin(t * 9)},560) rotate(${20 * sin(t * 9)})">${ln('M0,-160 L0,40', 10, '#8a5a2a')}<path d="M-50,40 L50,40 L30,120 L-30,120 Z" fill="#d8b860" stroke="${INK}" stroke-width="6"/></g>` + FX2.puffs(-50, 640, t, 3, .6) }; },

  // 5. making the flasks. "So he made glass flasks (.87-1.13) with long curvy necks (1.91-2.61), like a swan (3.21-3.31), and boiled the broth inside (3.99-4.65)."
  // Hank bends a glass tube over a flame; a swan pops up beside him (HONK); the assistant boils broth (bubbles). Earl tries to copy, snaps his tube.
  '5:r05_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: [{ lx: 180, ly: 300, over: true, bow: .3 }, { lx: 380, ly: 300 - 40 * clamp((t - 1.8) / .9), over: true, bow: .3 }], face: t > 3.2 ? 'delight' : 'strain', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: (t < 3.9 ? BENDP(t, 280, 300, (t - 1.8) / .9) : FLASKPP(300, 260, .8)) + SWANP(-300, -100, .8, (t - 3.15) / .4) + W_(t, 3.25, 'HONK!', -300, -360, '#ffffff', -8, .6, 52) +
      LABEL(t, .8, 'GLASS FLASKS', 0, -640, '#ffffff', 1.0) + LABEL(t, 1.85, 'LONG CURVY NECKS', 0, -640, '#8ac8ff', 1.3) + LABEL(t, 3.2, 'LIKE A SWAN', 0, -640, '#ffd23a', .7) + LABEL(t, 3.95, 'BOIL THE BROTH', 0, -640, '#ff5a3a', 1.5) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, snap = t > 2.5;
    const P = stand(ch, '34', -1, { hands: snap ? [{ lx: -200, ly: 300, over: true, bow: .3 }, { lx: 200, ly: 300, over: true, bow: .3 }] : [{ lx: -100, ly: 300, over: true, bow: .3 }, { lx: 100, ly: 300, over: true, bow: .3 }], face: snap ? 'awkward' : 'strain', blink: blink(t, 2) }, breathe(t, 3));
    return { P, front: (snap ? ln('M-260,300 L-120,290', 11, '#e8f4ff') + ln('M120,290 L260,300', 11, '#e8f4ff') + W_(t, 2.5, 'SNAP!', 0, 180, '#ffffff', 8, .5, 50) + W_(t, 3.1, '...oops.', 0, -330, '#ffffff', 6, .8, 40) : ln('M-160,300 L160,300', 11, '#e8f4ff')) }; },
  '5:r05_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -150, ly: 300, over: true, bow: .3 }, REST], face: t > 4.0 ? 'proud' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: FLASKPP(-170, 330, .7, false) + (t > 3.9 ? BUBP(t, -170, 330, 90) + W_(t, 4.0, 'blub blub', -170, 120, '#ffffff', 6, 1.2, 36) : '') + `<path d="M-190,420 Q-180,380 -170,420 Q-160,380 -150,420" fill="#5a9aff" stroke="${INK}" stroke-width="4"/>` }; },

  // 6. why it works. "Air could get in (.38-.72), but the dust and germs (1.4-1.8) got stuck in the bend (2.32-2.84), and the broth stayed perfectly clear (3.66-4.5)."
  // a big diagram flask: little germs crawl into the neck and get stuck in the dip; Hank shows the clear flask. Earl peers in, waits for life, taps it - nothing; he sighs.
  '6:r06_hank': (t, c) => { const { ch } = c, show = t > 3.5;
    const P = stand(ch, '34', 1, { hands: show ? [{ lx: 200, ly: 120, over: true, bow: .3 }, REST] : [point(1, 160), REST], held: show ? [{ hand: 0, over: true, svg: (x, y) => FLASKPP(x + 30, y - 40, .7) }] : [], face: show ? 'delight' : 'proud', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 3.6, .3, 40));
    return { P, front: (show ? W_(t, 3.7, 'CLEAR!', 0, -380, '#8ac8ff', -6, 1.0, 62) : '') + LABEL(t, .3, 'AIR GETS IN', 0, -640, '#ffffff', 1.0) + LABEL(t, 1.35, 'DUST + GERMS...', 0, -640, '#c8a060', .9) + LABEL(t, 2.3, '...STUCK IN THE BEND!', 0, -640, '#ff5a3a', 1.3) + LABEL(t, 3.65, 'BROTH STAYS CLEAR', 0, -640, '#8ac8ff', 1.8) }; },
  '6:r06_earl': (t, c) => { const { ch } = c, tap = t > 2.6 && t < 3.6;
    const P = stand(ch, '34', -1, { hands: tap ? [{ lx: -200, ly: 300 + 30 * abs(sin(t * 18)), over: true, bow: .3 }, REST] : [{ lx: -60, ly: 200, over: true, bow: .4 }, REST], face: t > 3.8 ? 'deadInside' : 'sus', blink: blink(t, 2), head: 10 }, breathe(t, 3));
    return { P, front: NECKDIAG(t, 40, -260, (t - .3) / .5) + W_(t, 2.7, 'tap tap tap', -200, 160, '#ffffff', 6, .9, 36) + W_(t, 3.9, '...nothing?!', 0, -330, '#ffffff', -6, 1.0, 44) }; },
  '6:r06_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -160, ly: 160, over: true, bow: .3 }, REST], held: [{ hand: 0, over: true, svg: (x, y) => FLASKPP(x - 20, y - 30, .6, true, -30) }], face: 'sick', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 4.6, 'tipped one: YUCK', 0, -330, '#ffffff', 6, .9, 38) }; },

  // 7. the glacier. "He even carried his flasks (.71-1.27) up a glacier (1.61-1.97) in the Alps (2.69), where the air was so clean (3.29-3.89) that almost nothing grew (4.35-4.93)."
  // Hank hikes in with a crate of flasks, panting; the guide leads with an alpenstock; sparkles of clean air; tally "20 FLASKS - ONLY 1 GREW". Gag: a marmot pops out of the snow by Earl - "LIFE FROM SNOW!"
  '7:r07_hank': (t, c) => { const { ch } = c, hike = t < 2.6;
    const P = hike ? STRIDE(ch, t, 0, 2.6, -700, 0, { face: 'strain', hands: [{ lx: 120, ly: 300, over: true, bow: .3 }, { lx: -60, ly: 300, over: true, bow: .3 }] }) : stand(ch, '34', 1, { hands: t > 4.3 ? up2(100) : [{ lx: 120, ly: 300, over: true, bow: .3 }, REST], face: t > 4.3 ? 'delight' : 'tired', blink: blink(t, 2.3) }, breathe(t, 3, 1.2) + jump(t, 4.35, .35, 70));
    return { P, front: (t < 4.3 ? `<g transform="translate(${P.x + 40},560)">${box(-110, -60, 220, 120, '#c89a5a', 6)}${[0, 1, 2].map(i => FLASKPP(-60 + i * 60, -90, .3)).join('')}</g>` : '') + (t > 3.2 ? FX3.confetti ? '' : '' : '') +
      (t > 3.2 ? [0, 1, 2, 3, 4].map(i => W_(t, 3.2 + i * .15, '✦', -400 + i * 200, -500 + (i % 2) * 120, '#ffffff', 0, 1.2, 50)).join('') : '') +
      LABEL(t, .7, 'CARRIED HIS FLASKS', 0, -640, '#ffffff', .9) + LABEL(t, 1.6, 'UP A GLACIER', 0, -640, '#8ac8ff', 1.0) + LABEL(t, 2.65, 'THE ALPS', 0, -640, '#ffd23a', .6) + LABEL(t, 3.25, 'SUPER CLEAN AIR', 0, -640, '#ffffff', 1.0) + LABEL(t, 4.3, '20 FLASKS: ONLY 1 GREW', 0, -640, '#ffd23a', 1.4) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, m = t > 2.0 && t < 4.2;
    const P = stand(ch, '34', 1, { hands: m ? [point(1, -40), REST] : [{ lx: -60, ly: 300, over: true, bow: .4 }, { lx: 60, ly: 300, over: true, bow: .4 }], face: m ? 'starstruck' : 'terrified', blink: blink(t, 2), rot: m ? 0 : 2 * sin(t * 40) }, breathe(t, 3));
    return { P, front: MARMOTP(300, 900, (t - 1.9) / .4) + (m ? W_(t, 2.1, 'LIFE FROM SNOW!', 0, -370, '#6ac04a', -6, 1.2, 50) : W_(t, .3, 'b-b-brrr...', 0, -330, '#ffffff', 6, 1.2, 40)) }; },
  '7:r07_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -160, ly: 260, over: true, bow: .3 }, REST], held: [{ hand: 0, over: true, svg: (x, y) => ln(`M${x},${y - 260} L${x},${y + 520}`, 12, '#8a5a2a') }], face: t > 3.3 ? 'k:smirk' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 3.4, "that's a marmot.", 0, -330, '#ffffff', -6, 1.2, 40) }; },

  // 8. the Academy again. "You see (.29-.37), Pasteur won the prize (.81-1.53), and proved that germs only come from other germs (2.15-3.82), which changed medicine forever (4.52-5.18)."
  // the secretary hands Hank the prize chest - coins - he lifts it high; Earl sulks, arms crossed; a germ family (parent germ + babies) pops up; soap bubbles for medicine.
  '8:r08_hank': (t, c) => { const { ch } = c, won = t > .9;
    const P = stand(ch, '34', 1, { hands: won ? up2(40) : [REST, REST], face: won ? 'delight' : 'proud', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 1.0, .4, 100));
    return { P, front: (won ? PRIZEP(0, -120, .9, clamp((t - 1.2) / .4)) : '') + FX3.confetti(0, -500, t, (t - .9) / 1.4) + GERMP(-260, -400, .9 * clamp((t - 2.1) / .3), t, '#6ac04a') + [0, 1, 2].map(i => GERMP(-120 + i * 110, -330, .45 * clamp((t - 2.6 - i * .25) / .3), t, '#6ac04a')).join('') + SOAPP(t, t - 4.4) +
      LABEL(t, .8, 'PASTEUR WON!', 0, -640, '#ffd23a', 1.3) + LABEL(t, 2.1, 'GERMS COME FROM GERMS', 0, -640, '#6ac04a', 2.0) + LABEL(t, 4.45, 'MEDICINE: CHANGED FOREVER', 0, -640, '#ffffff', 1.8) }; },
  '8:r08_earl': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t > 1.0 ? [{ lx: -60, ly: 360, over: true, bow: .6 }, { lx: 60, ly: 360, over: true, bow: .6 }] : [REST, REST], face: t > 1.0 ? 'k:angry' : 'confused', blink: blink(t, 2), rot: t > 1.0 ? -6 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 1.6, 'hmph. RIGGED.', 0, -340, '#ffffff', 6, 1.2, 44) + W_(t, 4.6, 'still smells like life...', 0, -330, '#ffffff', -6, 1.4, 36) }; },
  '8:r08_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: t < 1.0 ? [{ lx: -260, ly: 240, over: true, bow: .3 }, { lx: -120, ly: 260, over: true, bow: .3 }] : [{ lx: -140, ly: 280 + 30 * sin(t * 8), over: true, bow: .3 }, REST], face: 'proud', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: (t < 1.0 ? PRIZEP(-200, 200, .8) : '') + W_(t, .3, 'the winner...', 0, -340, '#ffffff', 6, .7, 40) }; },

  // 9. the museum today. "And some of his flasks (.46-.96) are still kept in Paris (1.36-2.24), and they say the broth inside (2.96-3.62) is still clear today (4.26-4.74)."
  // the guide points at the glass case; Hank beams at his own flask ("still clear!"); Earl presses his face on the glass, waiting for life, sits down: "I'll wait." ZZZ ... a fly lands: "LIFE!" (loop)
  '9:r09_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [point(-1, 120), REST], face: 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, .5, 'and here we have...', 0, -330, '#ffffff', 6, 1.4, 38) + LABEL(t, .4, 'HIS FLASKS', 0, -640, '#ffffff', .9) + LABEL(t, 1.4, 'STILL IN PARIS', 0, -640, '#ffd23a', 1.4) + LABEL(t, 2.95, 'THE BROTH INSIDE...', 0, -640, '#ffffff', 1.2) + LABEL(t, 4.2, '...STILL CLEAR TODAY', 0, -640, '#8ac8ff', 2.4) }; },
  '9:r09_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t > 4.2 ? [{ lx: 60, ly: 330, over: true, bow: .4 }, { lx: -60, ly: 330, over: true, bow: .4 }] : [REST, REST], face: t > 4.2 ? 'proud' : 'sideeye', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, 4.4, 'told you.', 0, -330, '#ffffff', -6, 1.2, 44) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, press = t < 2.6, doze = t > 3.6 && t < 6.1, life = t > 6.1;
    const P = press ? stand(ch, '34', 1, { hands: up2(60), face: 'sus', blink: null, rot: 10 }, 0) : doze ? DOZE(ch, 1, t) : life ? stand(ch, '34', 1, { hands: [point(1, 120), REST], face: 'starstruck', blink: null }, jump(t, 6.1, .3, 70)) : stand(ch, '34', 1, { hands: [REST, REST], face: 'k:smirk', blink: blink(t, 2) }, 0);
    return { P, front: (press ? W_(t, .6, '...come on, LIFE...', 0, -340, '#ffffff', 6, 1.6, 40) : '') + W_(t, 2.7, "I'll wait.", 0, -330, '#ffffff', -6, .8, 44) + (doze ? ZZB(t) : '') + FLYPATH(t, 5.4, 300, -300, 1.0) + (life ? W_(t, 6.15, 'LIFE!!!', 0, -380, '#6ac04a', -6, 1.2, 64) : '') }; },
};
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
