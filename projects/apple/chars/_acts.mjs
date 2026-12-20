// THE COFFEE HOUSE BET (London 1684): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Hooke (Earl) keeps bragging he already knew it - and every time an apple drops on his head (BONK). Gravity.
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

// ---- COFFEE HOUSE helpers
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const SS = k => k * k * (3 - 2 * k);
const GY = 1010;
const APPLE_ = (x, y, s = 1, a = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M0,-38 C-50,-62 -78,-10 -60,28 C-46,60 -16,66 0,54 C16,66 46,60 60,28 C78,-10 50,-62 0,-38 Z" fill="#d8302a" stroke="${INK}" stroke-width="7"/>` +
  `<path d="M-34,-20 Q-40,0 -30,16" stroke="#ff9a8a" stroke-width="8" fill="none" stroke-linecap="round"/>${ln('M0,-38 L6,-66', 7, '#5a3a1a')}<path d="M6,-58 Q34,-78 46,-56 Q22,-48 6,-58 Z" fill="#4aa040" stroke="${INK}" stroke-width="5"/></g>`;
// the gag: an apple drops from above the frame onto Earl's head at t0 (head top ~ y 20), bounces off sideways
const BONKP = (t, t0, x = 0, side = 1, head = 30) => { const u = t - t0 + .45; if (u < 0 || u > 2.2) return '';
  let o = '';
  if (u < .45) { const k = u / .45; o += APPLE_(x, -1100 + (head + 1100) * k * k, 1); o += ln(`M${x},${-1100 + (head + 1100) * k * k - 90} L${x},${-1100 + (head + 1100) * k * k - 230}`, 5, '#ffffff'); }
  else { const v = u - .45; o += APPLE_(x + side * 500 * v, Math.min(GY - 60, head - 500 * v + 1800 * v * v), 1, side * v * 600); }
  return o + W_(t, t0, 'BONK!', x, head - 220, '#ffe24a', -8, .6, 80) + (u > .45 && u < 1.6 ? FX6.stars(x, head - 40, t) : ''); };
const KNEWP = (t, t0, x = 0) => W_(t, t0, 'I KNEWP THAT ALREADY!', x, -360, '#ffffff', 6, 1.0, 46);
const ORBITP = (x, y, t, s = 1, u = 1) => { if (u <= 0) return ''; const k = ease.back(clamp(u * 2)), a = t * 3;
  return `<g transform="translate(${x},${y}) scale(${s * k})"><ellipse rx="260" ry="140" fill="none" stroke="#ffffff" stroke-width="7" stroke-dasharray="20 14"/>` +
    `<circle cx="-70" r="56" fill="#ffd23a" stroke="${INK}" stroke-width="7"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map(i => ln(`M${-70 + 70 * cos(i * .785)},${70 * sin(i * .785)} L${-70 + 92 * cos(i * .785)},${92 * sin(i * .785)}`, 7, '#ffd23a')).join('') +
    `<circle cx="${260 * cos(a)}" cy="${140 * sin(a)}" r="30" fill="#4a8ad8" stroke="${INK}" stroke-width="6"/></g>`; };
const BOOKP = (x, y, s = 1, a = 0, title = 'PRIZE', col = '#7a2434') => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-90, -120, 180, 240, col, 10)}${box(-90, -120, 24, 240, 'rgba(0,0,0,.3)', 0)}${box(-56, -80, 130, 60, '#e8c060', 6)}${txt(9, -40, title, 26, col)}${txt(9, 50, '✦', 60, '#e8c060')}</g>`;
const PURSEP = (x, y, open_ = 0) => `<g transform="translate(${x},${y})"><path d="M-60,-20 Q-80,70 0,80 Q80,70 60,-20 Z" fill="#8a5a2a" stroke="${INK}" stroke-width="7"/>${ln('M-50,-20 Q0,-50 50,-20', 7, '#5a3a1a')}` + (open_ ? '' : [0, 1, 2].map(i => `<circle cx="${-30 + i * 30}" cy="-30" r="18" fill="#e8c030" stroke="${INK}" stroke-width="4"/>`).join('')) + '</g>';
const COINSP = (t, t0, x0, y0, x1, y1, n = 6) => { let o = ''; for (let i = 0; i < n; i++) { const u = (t - t0 - i * .12) / .5; if (u < 0 || u > 1) continue;
  o += `<circle cx="${x0 + (x1 - x0) * u}" cy="${y0 + (y1 - y0) * u - 300 * sin(u * PI)}" r="20" fill="#e8c030" stroke="${INK}" stroke-width="5"/>`; } return o; };
const MOTHP = (t, t0, x, y) => { const u = t - t0; if (u < 0 || u > 2) return ''; const fx = x + 60 * sin(u * 6), fy = y - 300 * u;
  return `<g transform="translate(${fx},${fy})"><path d="M0,0 Q-40,${-30 - 15 * sin(u * 30)} -50,10 Q-20,20 0,0 Q20,20 50,10 Q40,${-30 - 15 * sin(u * 30)} 0,0" fill="#c8b8a0" stroke="${INK}" stroke-width="4"/></g>`; };
const FISHBOOK = (x, y, s = 1, a = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-110, -140, 220, 280, '#2a7a5a', 10)}${box(-110, -140, 26, 280, 'rgba(0,0,0,.3)', 0)}` +
  `<path d="M-50,-10 Q10,-60 60,-10 Q10,40 -50,-10 Z M60,-10 L90,-40 L90,20 Z" fill="#e8c060" stroke="${INK}" stroke-width="5"/><circle cx="-20" cy="-18" r="6" fill="${INK}"/>${txt(10, 90, 'FISHES', 30, '#e8c060')}</g>`;
const HOBBY = (x, y, t, dir = 1) => `<g transform="translate(${x},${y}) scale(${dir},1)">${ln('M-200,420 L160,-40', 16, '#8a5a2a')}` +
  `<path d="M150,-40 Q200,-120 280,-90 Q300,-60 260,-40 Q230,-20 190,-30 Z" fill="#c8a070" stroke="${INK}" stroke-width="7"/><circle cx="250" cy="-80" r="8" fill="${INK}"/>` +
  `<path d="M160,-70 Q130,-110 150,-130 M175,-80 Q150,-130 175,-140" stroke="#5a3a1a" stroke-width="10" fill="none"/>${ln('M-210,420 L-230,440', 14, '#5a3a1a')}</g>`;
const PAGESP = (x, y, n, s = 1) => { let o = ''; for (let i = 0; i < n; i++) o += box(x - 110 + (i % 2) * 6, y - i * 14, 220 * s, 14, i % 2 ? '#fbf6e6' : '#efe8d0', 2); return o; };
const QUILLP = (x, y, t) => `<g transform="translate(${x},${y}) rotate(${-30 + 20 * sin(t * 30)})"><path d="M0,0 Q30,-120 90,-200 Q60,-90 0,0 Z" fill="#ffffff" stroke="${INK}" stroke-width="5"/></g>`;
const SCRIBF = (t, t0, x, y) => t < t0 ? '' : Array.from({ length: 4 }, (_, i) => W_(t, t0 + i * .4, ['F = ma', 'r²', '∝ 1/r²', 'ellipse!'][i], x + (i % 2 ? 120 : -120), y - i * 70, '#ffffff', (i % 2 ? 8 : -8), .5, 40)).join('');

const ACT = {
  // 1. the coffee house 1684. "In 1684 (.18), three of the smartest men (2.26-3.02) in London (3.78) made a bet (3.96-4.42) in a coffee house (4.96-5.12), and the prize (5.96) was a book (6.58) worth forty shillings (7.0-7.34)."
  // Hank and Earl shake hands on the bet across the table (Earl crushes his hand); Earl brags I'M THE SMARTEST -> BONKP; Wren holds up the prize book, coins jingle
  '1:r01_hank': (t, c) => { const { ch } = c, shake = t > 3.9 && t < 5.2;
    const P = stand(ch, '34', 1, { hands: shake ? [{ lx: 260, ly: 330 + 30 * sin(t * 18), over: true, bow: .3 }, REST] : [{ lx: 60, ly: 340, over: true, bow: .4 }, REST], face: shake ? 'strain' : t > 5.2 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, 4.0, 'DEAL!', 0, -350, '#ffd23a', -6, .6, 60) + LABEL(t, .15, '1684', 0, -640, '#ffd23a', 1.8) + LABEL(t, 2.2, 'THE SMARTEST MEN', 0, -640, '#ffffff', 1.4) + LABEL(t, 3.7, 'LONDON', 0, -640, '#ffffff', .3) + LABEL(t, 4.0, 'A BET', 0, -640, '#ff5a3a', .9) + LABEL(t, 4.95, 'IN A COFFEE HOUSE', 0, -640, '#ffffff', .9) + LABEL(t, 5.9, 'PRIZE: A BOOK', 0, -640, '#ffd23a', 1.0) + LABEL(t, 7.0, '40 SHILLINGS', 0, -640, '#7ad84a', 1.4) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, shake = t > 3.9 && t < 5.2, brag = t > 1.9 && t < 3.0;
    const P = stand(ch, '34', -1, { hands: shake ? [{ lx: -260, ly: 330 + 30 * sin(t * 18), over: true, bow: .3 }, REST] : brag ? [{ lx: -40, ly: 250, over: true, bow: .4 }, up2(40)[1]] : [{ lx: -60, ly: 340, over: true, bow: .4 }, REST], face: t > 3.05 && t < 3.9 ? 'ko' : brag ? 'proud' : shake ? 'k:smirk' : 'k:happy', blink: blink(t, 2) }, breathe(t, 3) + (t > 3.05 && t < 3.5 ? 30 : 0));
    return { P, front: W_(t, 2.0, "I'M THE SMARTEST!", 0, -360, '#ffffff', 6, .9, 48) + BONKP(t, 3.0) }; },
  '1:r01_lady': (t, c) => { const { ch } = c, prize = t > 5.9;
    const P = stand(ch, '34', -1, { hands: prize ? [{ lx: -150, ly: 240, over: true, bow: .3 }, { lx: 40, ly: 300, over: true, bow: .3 }] : [{ lx: -60, ly: 280, over: true, bow: .4 }, REST], held: prize ? [{ hand: 0, over: true, svg: (x, y) => BOOKP(x - 40, y - 40, .8) }, { hand: 1, over: true, svg: (x, y) => PURSEP(x, y) }] : [{ hand: 0, over: true, svg: (x, y) => `<rect x="${x - 30}" y="${y - 50}" width="60" height="70" rx="12" fill="#ffffff" stroke="${INK}" stroke-width="5"/>` }], face: prize ? 'proud' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + jump(t, 5.95, .3, 50));
    return { P, front: W_(t, .5, 'coffee, gentlemen?', 0, -330, '#ffffff', -6, 1.5, 42) + W_(t, 6.6, 'THE PRIZE!', 0, -350, '#ffd23a', 6, .8, 56) }; },

  // 2. the coffee house. "Christopher Wren (.24-.72), Edmond Halley (1.66), and Robert Hooke (2.22-2.40) wanted to prove (3.30) why the planets (3.90) move around the Sun (4.46-4.96) in ovals (5.36)."
  // each one bows to camera as named; then Hank sweeps his arm and a little sun + orbiting planet appears over the table; all three lean in
  '2:r02_lady': (t, c) => { const { ch } = c, bow = t > .2 && t < 1.2;
    const P = stand(ch, '34', -1, { hands: bow ? [{ lx: -200, ly: 300, over: true, bow: .3 }, REST] : t > 3.8 ? [{ lx: -100, ly: 330, over: true, bow: .4 }, REST] : [REST, REST], face: t > 3.8 ? 'delight' : 'proud', blink: blink(t, 2.4), rot: bow ? -14 * sin(clamp((t - .2) / 1) * PI) : t > 3.8 ? -8 : 0 }, breathe(t, 3));
    return { P, front: LABEL(t, .2, 'CHRISTOPHER WREN', 0, -640, '#ffffff', 1.3) }; },
  '2:r02_hank': (t, c) => { const { ch } = c, bow = t > 1.6 && t < 2.2, sweep = t > 3.3;
    const P = stand(ch, '34', 1, { hands: bow ? [{ lx: 200, ly: 300, over: true, bow: .3 }, REST] : sweep ? [{ lx: 280, ly: 100 + 60 * sin(clamp((t - 3.3) / .5) * PI), over: true, bow: .3 }, REST] : [{ lx: 60, ly: 340, over: true, bow: .4 }, REST], face: sweep ? 'delight' : 'proud', blink: blink(t, 2.3), rot: bow ? 14 * sin(clamp((t - 1.6) / .6) * PI) : 0 }, breathe(t, 3));
    return { P, front: ORBITP(380, -150, t, .9, (t - 3.85) / .6) + LABEL(t, 1.6, 'EDMOND HALLEY', 0, -640, '#ffd23a', .55) + LABEL(t, 3.25, 'WHY DO PLANETS...', 0, -640, '#ffffff', 1.1) + LABEL(t, 4.4, '...GO AROUND THE SUN', 0, -640, '#ffd23a', .9) + LABEL(t, 5.3, 'IN OVALS?', 0, -640, '#ff5a3a', .9) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, bow = t > 2.2 && t < 3.0;
    const P = stand(ch, '34', 1, { hands: bow ? [{ lx: 200, ly: 300, over: true, bow: .3 }, REST] : t > 3.8 ? [{ lx: 40, ly: 200, over: true, bow: .4 }, REST] : [REST, REST], face: t > 4.4 ? 'sus' : 'k:smirk', blink: blink(t, 2), rot: bow ? 18 * sin(clamp((t - 2.2) / .8) * PI) : 0, head: t > 4.4 ? 10 : 0 }, breathe(t, 3));
    return { P, front: LABEL(t, 2.2, 'ROBERT HOOKE', 0, -640, '#ffffff', 1.0) + W_(t, 4.6, 'hmm... OVALS...', 0, -340, '#ffffff', 6, 1.2, 42) }; },

  // 3. close-up quote. "Easy! I already solved it, but I am not showing you!" - Hooke waves a folded paper, hides it behind his back, blows a raspberry -> BONKP. Halley: deadpan.
  '3:r03_earl': (t, c) => { const { ch } = c, hide = t > 1.5;
    const P = stand(ch, '34', 1, { hands: hide ? [{ lx: -260, ly: 420, over: false, bow: .3 }, { lx: 120, ly: 360, over: true, bow: .4 }] : [{ lx: 220, ly: 80 + 40 * sin(t * 10), over: true, bow: .3 }, REST], held: hide ? [] : [{ hand: 0, over: true, svg: (x, y) => `<g transform="translate(${x},${y - 40}) rotate(${10 * sin(t * 10)})">${box(-60, -80, 120, 160, '#fbf6e6', 6)}${ln('M-40,-40 L40,-40 M-40,-10 L30,-10 M-40,20 L40,20', 5, '#8a8a8a')}</g>` }], face: t > 2.65 ? 'ko' : hide ? 'k:smirk' : 'proud', blink: blink(t, 2), rot: hide && t < 2.6 ? -8 : 0 }, breathe(t, 3) + (t > 2.65 ? 30 : 0));
    return { P, front: W_(t, .1, 'EASY!', 0, -360, '#ffd23a', -6, .9, 66) + W_(t, 1.7, 'NOT SHOWING YOU!', 0, -360, '#ffffff', 6, .9, 50) + W_(t, 2.3, 'pbbbt!', 140, -200, '#ffffff', -10, .4, 44) + BONKP(t, 2.65) }; },
  '3:r03_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330, over: true, bow: .4 }, { lx: 60, ly: 340, over: true, bow: .4 }], face: t > 2.7 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, 2.85, 'sure you did.', 0, -330, '#ffffff', -6, .3, 44) }; },

  // 4. Newton's rooms, Cambridge. "Two months passed (.07-.53) and nobody could prove it (1.23-2.03), so Halley (2.69) rode (2.91) all the way to Cambridge (3.17-4.09) to ask Isaac Newton (4.69-5.19)."
  // Newton scribbles at the desk; Hank gallops in on a hobby horse from off-left, skids to a stop; Earl spies from behind a big book
  '4:r04_hank': (t, c) => { const { ch } = c, ride = t > 2.6 && t < 4.4, x = t < 2.6 ? -1500 : -1500 + 1500 * SS(clamp((t - 2.6) / 1.8));
    const P = ride ? walk(ch, t, { T: .22, S: 110, dir: 1, x0: 0, face: 'delight', hands: [{ lx: 160, ly: 300, over: true, bow: .3 }, { lx: 60, ly: 330, over: true, bow: .3 }] }) : stand(ch, '34', 1, { hands: t > 4.6 ? [point(1, 60), REST] : [{ lx: 160, ly: 300, over: true, bow: .3 }, REST], face: t > 4.6 ? 'proud' : 'tired', blink: blink(t, 2.3) }, breathe(t, 3));
    P.x = x; if (ride) P.y = (P.y || 0) + 30 * abs(sin(t * 14));
    return { P, front: (t > 2.6 ? HOBBY(x, 0, t, 1) : '') + W_(t, 2.95, 'CLIP CLOP CLIP CLOP', x, -330, '#ffffff', 6, 1.2, 42) + W_(t, 4.5, 'WHOA!', 0, -350, '#ffd23a', -6, .5, 60) +
      LABEL(t, .05, '2 MONTHS LATER', 0, -640, '#ffffff', 1.1) + LABEL(t, 1.2, 'NOBODY COULD PROVE IT', 0, -640, '#ff5a3a', 1.3) + LABEL(t, 3.1, 'CAMBRIDGE', 0, -640, '#ffd23a', 1.4) + LABEL(t, 4.7, 'ISAAC NEWTON', 0, -640, '#ffd23a', 1.3) }; },
  '4:r04_earl': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -60, ly: 120, over: true, bow: .3 }, { lx: 60, ly: 120, over: true, bow: .3 }], face: t > 4.6 ? 'jawdrop' : 'sus', blink: blink(t, 2), head: 6 * sin(t * 2) }, breathe(t, 3));
    return { P, front: BOOKP(0, 120 + 8 * sin(t * 2), 1.3, 0, 'NOT HOOKE', '#2a4a8a') + W_(t, .6, '*spying*', 0, -330, '#ffffff', 6, 1.4, 40) }; },
  '4:r04_lady': (t, c) => { const { ch } = c, turn = t > 4.7;
    const P = stand(ch, '34', turn ? -1 : 1, { hands: turn ? [REST, REST] : [{ lx: 140 + 30 * sin(t * 25), ly: 330 + 15 * cos(t * 19), over: true, bow: .3 }, REST], held: turn ? [] : [{ hand: 0, over: true, svg: (x, y) => QUILLP(x, y, t) }], face: turn ? 'sus' : 'strain', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: (turn ? '' : SCRIBF(t, .3, 120, -200)) + W_(t, 4.9, '...yes?', 0, -330, '#ffffff', -6, .4, 46) }; },

  // 5. the study. "Newton (.27) said the answer was an ellipse (1.21-1.85), because he had worked it out (2.83-3.37) years ago (3.49-3.71), and then he lost (4.77) the papers (5.23)."
  // Newton shrugs: ELLIPSE (orbit pops up) -> rummages, flinging papers everywhere -> Hank's jaw drops; Earl: I KNEWP THAT ALREADY -> BONKP
  '5:r05_lady': (t, c) => { const { ch } = c, dig = t > 3.9;
    const P = stand(ch, '34', -1, { hands: t < 1.0 ? [REST, REST] : !dig ? shrug(clamp((t - 1.0) / .3)) : [{ lx: -150 + 120 * sin(t * 14), ly: 280 - 100 * abs(sin(t * 14)), over: true, bow: .3 }, { lx: 100 - 120 * sin(t * 14 + 1), ly: 280 - 100 * abs(sin(t * 14 + 1)), over: true, bow: .3 }], face: dig ? (t > 5.0 ? 'awkward' : 'confused') : 'k:smirk', blink: blink(t, 2.4) }, breathe(t, 3) + (dig ? 10 * abs(sin(t * 14)) : 0));
    let fl = ''; if (dig) for (let i = 0; i < 10; i++) { const u = ((t - 3.9) * 1.6 + i * .13) % 1; fl += `<g transform="translate(${(i % 2 ? 1 : -1) * 500 * u},${-100 - 700 * u + 900 * u * u}) rotate(${u * 400})">${box(-50, -65, 100, 130, '#fbf6e6', 4)}</g>`; }
    return { P, front: fl + ORBITP(0, -200, t, .8, t > 1.2 && t < 3.9 ? (t - 1.2) / .5 : 0) + W_(t, 1.2, 'AN ELLIPSE. obviously.', 0, -380, '#ffd23a', 6, 1.2, 46) + W_(t, 4.0, 'where did I put it...', 0, -350, '#ffffff', -6, 1.4, 42) +
      LABEL(t, 1.15, 'AN ELLIPSE', 0, -640, '#ffd23a', 1.5) + LABEL(t, 2.8, 'SOLVED YEARS AGO', 0, -640, '#ffffff', 1.8) + LABEL(t, 4.7, '...AND LOST THE PAPERS', 0, -640, '#ff5a3a', 1.3) }; },
  '5:r05_hank': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t > 4.8 ? [{ lx: 40, ly: 40, over: true, bow: .3 }, REST] : [{ lx: 60, ly: 330, over: true, bow: .4 }, REST], face: t > 1.3 && t < 3 ? 'jawdrop' : t > 4.8 ? 'tired' : 'delight', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 1.3, .3, 60));
    return { P, front: W_(t, 4.9, '*facepalm*', 0, -320, '#ffffff', 6, .5, 40) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, brag = t > 2.4 && t < 3.4;
    const P = stand(ch, '34', 1, { hands: brag ? [up2(40)[0], { lx: -40, ly: 250, over: true, bow: .4 }] : [REST, REST], face: t > 3.45 && t < 4.3 ? 'ko' : brag ? 'proud' : 'sus', blink: blink(t, 2) }, breathe(t, 3) + (t > 3.45 && t < 3.9 ? 30 : 0));
    return { P, front: KNEWP(t, 2.4) + BONKP(t, 3.4) }; },

  // 6. the study from above. "So he worked it all out again (.61-1.23), and his short answer (2.01-2.23) grew (2.49) into a giant book (3.11-3.37) about gravity (3.89) and motion (4.57)."
  // Newton writes at furious speed; the stack of pages grows taller than Hank who keeps catching it; at GRAVITY the apple drops on Earl, of course
  '6:r06_lady': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -140 + 40 * sin(t * 30), ly: 330 + 20 * cos(t * 23), over: true, bow: .3 }, REST], held: [{ hand: 0, over: true, svg: (x, y) => QUILLP(x, y, t) }], face: 'strain', blink: blink(t, 2.4), rot: 3 * sin(t * 20) }, breathe(t, 3) + 6 * abs(sin(t * 20)));
    return { P, front: SCRIBF(t, .5, -160, -200) + W_(t, .7, 'scritch scritch scritch', 0, -330, '#ffffff', -6, 1.2, 40) + LABEL(t, .6, 'WORKED IT ALL OUT AGAIN', 0, -640, '#ffffff', 1.3) + LABEL(t, 2.45, 'IT GREW...', 0, -640, '#ffd23a', .6) + LABEL(t, 3.1, '...INTO A GIANT BOOK', 0, -640, '#ffd23a', .7) + LABEL(t, 3.85, 'GRAVITY', 0, -640, '#7ad84a', .6) + LABEL(t, 4.5, '& MOTION', 0, -640, '#7ad84a', 1.0) }; },
  '6:r06_hank': (t, c) => { const { ch } = c, n = Math.min(60, Math.floor(clamp((t - .8) / 3.0) * 60));
    const P = stand(ch, '34', 1, { hands: [{ lx: 100, ly: 520 - n * 13, over: true, bow: .3 }, { lx: 260, ly: 520 - n * 13, over: true, bow: .3 }], face: n > 40 ? 'strain' : 'jawdrop', blink: blink(t, 2.3), rot: n > 45 ? 5 * sin(t * 8) : 0 }, breathe(t, 3));
    return { P, front: PAGESP(180, 880, n) + W_(t, 3.2, 'IT KEEPS GROWING!', 0, -360, '#ffffff', 6, 1.2, 46) }; },
  '6:r06_earl': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', 1, { hands: t < 3.4 ? [{ lx: -40, ly: 260, over: true, bow: .4 }, REST] : [REST, REST], face: t > 3.9 ? 'ko' : 'sus', blink: blink(t, 2), head: t < 3.4 ? 10 : 0 }, breathe(t, 3) + (t > 3.9 && t < 4.4 ? 30 : 0));
    return { P, front: W_(t, 1.5, '...I knew that.', 0, -330, '#ffffff', 6, 1.2, 42) + BONKP(t, 3.89) }; },

  // 7. the Royal Society. "But the Royal Society (.48-.60) could not pay (1.06-1.56) to print it (1.90), because they had spent all their money (3.12-3.84) on a book about fish (4.40-4.86)."
  // Wren turns the society purse inside out - a moth flies out -> then proudly hoists a big FISHES book; Hank collapses on the table; Earl hugs a fish book: "ooh, a haddock"
  '7:r07_lady': (t, c) => { const { ch } = c, fish = t > 4.3;
    const P = stand(ch, '34', -1, { hands: fish ? [{ lx: -180, ly: 280, over: true, bow: .3 }, { lx: -40, ly: 280, over: true, bow: .3 }] : t > .9 ? [{ lx: -160, ly: 250, over: true, bow: .3 }, REST] : [REST, REST], held: fish ? [{ hand: 0, over: true, svg: (x, y) => FISHBOOK(x + 40, y - 40, .85) }] : t > .9 ? [{ hand: 0, over: true, svg: (x, y) => PURSEP(x, y, 1) }] : [], face: fish ? 'proud' : t > .9 ? 'awkward' : 'k:standard', blink: blink(t, 2.4) }, breathe(t, 3) + jump(t, 4.35, .3, 60));
    return { P, front: MOTHP(t, 1.3, -160, 200) + W_(t, 1.1, '...we are broke.', 0, -340, '#ffffff', 6, 1.4, 44) + W_(t, 4.5, 'BUT LOOK! FISH!', 0, -370, '#7ad84a', -6, 1.2, 50) +
      LABEL(t, .45, 'THE ROYAL SOCIETY', 0, -640, '#ffd23a', .6) + LABEL(t, 1.05, 'COULD NOT PAY TO PRINT IT', 0, -640, '#ff5a3a', 2.0) + LABEL(t, 3.1, 'ALL THEIR MONEY...', 0, -640, '#ffffff', 1.25) + LABEL(t, 4.4, '...ON A BOOK ABOUT FISH', 0, -640, '#7ad84a', 1.3) }; },
  '7:r07_hank': (t, c) => { const { ch } = c;
    if (t > 4.9) return { P: KO_(ch, 1, t, 4.9), front: '' };
    const P = stand(ch, '34', 1, { hands: t > 1.2 ? [{ lx: 40, ly: 40, over: true, bow: .3 }, REST] : [{ lx: 60, ly: 330, over: true, bow: .4 }, REST], face: t > 4.4 ? 'jawdrop' : t > 1.2 ? 'tired' : 'k:happy', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, 4.5, 'FISH?!', 0, -350, '#ffffff', -6, .5, 60) }; },
  '7:r07_earl': (t, c) => { const { ch } = c;
    const P = stand(ch, '34', -1, { hands: [{ lx: -80, ly: 260, over: true, bow: .3 }, { lx: 60, ly: 260, over: true, bow: .3 }], face: t > 3 ? 'heartEyes' : 'k:happy', blink: blink(t, 2), rot: 6 * sin(t * 3) }, breathe(t, 3));
    return { P, front: FISHBOOK(-10, 430, .8, 6 * sin(t * 3)) + W_(t, 2.4, 'ooh, a haddock!', 0, -330, '#ffffff', 6, 1.6, 44) + (t > 3 ? FX7.hearts(0, -100, t) : '') }; },

  // 8. the print shop. "You see (.24-.38), Halley paid for it himself (1.0-1.76), and that book, the Principia (2.78-3.34), explained how everything in the universe moves (4.10-5.48)."
  // Hank tips his own coins to the printer, the printer hauls the press lever (THUNK) -> Hank holds up PRINCIPIA, a little solar system whirls around it; Earl: I KNEWP THAT -> BONKP
  '8:r08_hank': (t, c) => { const { ch } = c, hold = t > 2.7;
    const P = stand(ch, '34', 1, { hands: t < .9 ? shrug(clamp(t / .3)) : !hold ? [{ lx: 240, ly: 250, over: true, bow: .3 }, REST] : [{ lx: 120, ly: -160, over: true, bow: .3 }, { lx: 240, ly: -160, over: true, bow: .3 }], held: hold ? [{ hand: 0, over: true, svg: (x, y) => BOOKP(x + 60, y - 140, .9, 0, 'PRINCIPIA', '#2a2a34') }] : t > .9 ? [{ hand: 0, over: true, svg: (x, y) => PURSEP(x, y, t > 1.9) }] : [], face: hold ? 'proud' : 'k:happy', blink: blink(t, 2.3) }, breathe(t, 3) + jump(t, 2.8, .35, 80));
    return { P, front: COINSP(t, 1.0, 240, 250, 800, 300, 7) + ORBITP(120, -330, t, 1.1, (t - 4.0) / .6) + W_(t, .2, 'YOU SEE...', 0, -360, '#ffffff', -6, .8, 60) + LABEL(t, 1.0, 'HALLEY PAID HIMSELF', 0, -640, '#ffd23a', 1.7) + LABEL(t, 2.75, 'THE PRINCIPIA', 0, -640, '#ffd23a', 1.3) + LABEL(t, 4.1, 'HOW EVERYTHING MOVES', 0, -640, '#7ad84a', 2.0) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, brag = t > 4.0 && t < 4.8;
    const P = stand(ch, '34', 1, { hands: brag ? [up2(40)[0], { lx: -40, ly: 250, over: true, bow: .4 }] : [REST, REST], face: t > 4.85 && t < 5.8 ? 'ko' : brag ? 'proud' : 'jawdrop', blink: blink(t, 2) }, breathe(t, 3) + (t > 4.85 && t < 5.3 ? 30 : 0));
    return { P, front: KNEWP(t, 4.0) + BONKP(t, 4.8) }; },
  '8:r08_lady': (t, c) => { const { ch } = c, pull = t > 1.9 && t < 2.6;
    const P = stand(ch, '34', -1, { hands: pull ? [{ lx: -200, ly: 100 + 260 * clamp((t - 1.9) / .3), over: true, bow: .3 }, { lx: -80, ly: 120 + 260 * clamp((t - 1.9) / .3), over: true, bow: .3 }] : [{ lx: -100, ly: 300, over: true, bow: .4 }, REST], face: pull ? 'strain' : t > 1.2 && t < 1.9 ? 'heartEyes' : 'k:happy', blink: blink(t, 2.4) }, breathe(t, 3) + (pull ? 20 : 0));
    return { P, front: W_(t, 2.2, 'THUNK!', 0, -350, '#ffe24a', 6, .5, 70) + W_(t, 1.2, 'ka-ching!', 0, -330, '#7ad84a', -6, .6, 46) }; },

  // 9. back in the coffee house. "And the forty shilling prize (.53-1.05)? Nobody ever won it (1.65-2.31), even though one bet in a coffee house (2.89-3.83) changed science forever (4.21-4.91)."
  // Wren holds the prize; Hank and Earl both lunge - tug of war - Wren yanks it back and tucks it away; Earl: "double or nothing?" -> the last apple BONKP (loop to the bet)
  '9:r09_lady': (t, c) => { const { ch } = c, tug = t > 1.0 && t < 2.3;
    const P = stand(ch, '34', -1, { hands: tug ? [{ lx: -60 + 40 * sin(t * 16), ly: 300, over: true, bow: .3 }, REST] : t < 1 ? [{ lx: -160, ly: 260, over: true, bow: .3 }, REST] : [{ lx: 60, ly: 330, over: true, bow: .4 }, REST], held: t < 2.3 ? [{ hand: 0, over: true, svg: (x, y) => BOOKP(x - 30, y, .75) }] : [], face: tug ? 'rage' : t > 2.3 ? 'k:smirk' : 'proud', blink: blink(t, 2.4) }, breathe(t, 3));
    return { P, front: W_(t, .5, 'THE PRIZE?', 0, -350, '#ffd23a', 6, .8, 52) + W_(t, 2.35, 'MINE.', 0, -340, '#ffffff', -6, .9, 56) + LABEL(t, .5, '40 SHILLING PRIZE?', 0, -640, '#ffd23a', 1.1) + LABEL(t, 1.65, 'NOBODY EVER WON IT', 0, -640, '#ff5a3a', 1.2) + LABEL(t, 2.9, 'ONE BET', 0, -640, '#ffffff', 1.2) + LABEL(t, 4.2, 'CHANGED SCIENCE FOREVER', 0, -640, '#7ad84a', 3.0) }; },
  '9:r09_hank': (t, c) => { const { ch } = c, tug = t > 1.0 && t < 2.3;
    const P = stand(ch, '34', 1, { hands: tug ? [{ lx: 300 + 40 * sin(t * 16), ly: 300, over: true, bow: .3 }, { lx: 220, ly: 310, over: true, bow: .3 }] : [{ lx: 60, ly: 340, over: true, bow: .4 }, REST], face: tug ? 'strain' : t > 2.3 && t < 4 ? 'tired' : 'k:smirk', blink: blink(t, 2.3), rot: tug ? 8 : 0 }, breathe(t, 3));
    return { P, front: W_(t, 1.1, 'MINE!', 0, -340, '#ffffff', -6, .8, 56) }; },
  '9:r09_earl': (t, c) => { const { ch } = c, tug = t > 1.0 && t < 2.3, bonk = 6.7;
    const P = stand(ch, '34', -1, { hands: tug ? [{ lx: -300 - 40 * sin(t * 16), ly: 300, over: true, bow: .3 }, { lx: -220, ly: 310, over: true, bow: .3 }] : t > 4.9 ? [point(-1, 60), REST] : [REST, REST], face: t > bonk + .05 ? 'ko' : t > 4.9 ? 'k:smirk' : tug ? 'strain' : 'k:happy', blink: blink(t, 2), rot: tug ? -8 : 0 }, breathe(t, 3) + (t > bonk + .05 && t < bonk + .5 ? 30 : 0));
    return { P, front: W_(t, 1.2, 'NO, MINE!', 0, -340, '#ffd23a', 6, .8, 52) + W_(t, 5.0, 'double or nothing?', 0, -340, '#ffffff', 6, 1.5, 44) + BONKP(t, bonk) }; },
};
for (const k of Object.keys(ACT)) { const f = ACT[k]; ACT[k] = (t, c) => { _MID = c.pts && c.pts.mid ? c.pts.mid : null; return f(t, c); }; }
export { ACT };
