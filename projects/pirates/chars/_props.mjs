// ---------------------------------------------------------------- held props (drawn at the hand; a = angle deg)
const box = (x, y, w, h, fill, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="7"/>`;
const txt = (x, y, s, size, col = INK, w = 900) => `<text x="${x}" y="${y}" font-size="${size}" font-family="DejaVu Sans" font-weight="${w}" text-anchor="middle" fill="${col}" stroke="${INK}" stroke-width="${col === INK ? 0 : 5}" paint-order="stroke">${s}</text>`;
const SMOKE = '#d9dde2';
const P_ = {
  // a cigarette between the fingers; lit = ember + rising wisp (t drives the wisp)
  cig: (a = -20, lit = true, t = 0) => (x, y) => rot(a, x, y, `<rect x="-6" y="-70" width="12" height="70" rx="3" fill="#fbfaf5" stroke="${INK}" stroke-width="4"/><rect x="-6" y="-18" width="12" height="18" rx="2" fill="#d98a3a" stroke="${INK}" stroke-width="4"/>` +
    (lit ? `<circle cx="0" cy="-72" r="7" fill="#ff6a2a" stroke="${INK}" stroke-width="3"/>` : '')) + (lit ? FX.wisp(x + 70 * sin(a * PI / 180), y - 70 * cos(a * PI / 180), t) : ''),
  match: (lit = 0, a = -30) => (x, y) => rot(a, x, y, ln('M0,0 L0,-90', 7, '#e8c88a') + `<circle cx="0" cy="-94" r="9" fill="#c83a2a" stroke="${INK}" stroke-width="3"/>` +
    (lit > 0 ? `<path d="M0,${-100 - 60 * lit} Q22,-110 10,-92 Q0,-84 -10,-92 Q-22,-110 0,${-100 - 60 * lit} Z" fill="#ffb02a" stroke="${INK}" stroke-width="4"/>` : '') +
    (lit < 0 ? ln('M0,-100 q14,-24 -4,-48 q-14,-20 6,-44', 6, '#b8bcc2') : '')),
  pipe: (a = 0, t = 0, lit = true) => (x, y) => rot(a, x, y, ln('M0,0 L70,-14', 10, '#5a3a22') + `<path d="M62,-60 L104,-60 L100,0 Q83,10 66,0 Z" fill="#7a4a2a" stroke="${INK}" stroke-width="6"/>`) + (lit ? FX.wisp(x + 82, y - 66, t) : ''),
  pack: (s = 1, a = 0) => (x, y) => rot(a, x, y, `<g transform="scale(${s})">${box(-42, -120, 84, 120, '#e8e2d2', 6)}<rect x="-42" y="-120" width="84" height="40" fill="#c83a3a" stroke="${INK}" stroke-width="5"/>${txt(0, -48, 'SMOOTH', 17)}${txt(0, -28, '-O', 19)}</g>`),
  cautionPack: (s = 1, u = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">${box(-42, -120, 84, 120, '#e8e2d2', 6)}<rect x="-42" y="-120" width="84" height="40" fill="#c83a3a" stroke="${INK}" stroke-width="5"/>` +
    (u > 0 ? `<g transform="translate(0,-40) scale(${1 + 1.4 * Math.max(0, 1 - u * 3)}) rotate(-8)">${box(-56, -24, 112, 48, '#ffd23a', 4)}${txt(0, 12, 'CAUTION', 22)}</g>` : '') + `</g>`,
  paper: (head = '', s = 1, a = 0) => (x, y) => rot(a, x, y, `<g transform="scale(${s})">${box(-160, -230, 320, 240, '#f2efe4', 4)}${head ? txt(0, -180, head.split('|')[0], 34) + txt(0, -140, head.split('|')[1] || '', 34) : ''}` +
    ln('M-140,-100 L140,-100 M-140,-70 L60,-70 M-140,-40 L120,-40 M-140,-10 L90,-10', 3, '#9a968a') + `</g>`),
  leaflet: (a = 0) => (x, y) => rot(a, x, y, box(-55, -90, 110, 90, '#fff6d8', 3) + txt(0, -38, 'DOUBT', 26, '#c83a3a')),
  magazine: (a = 0) => (x, y) => rot(a, x, y, box(-80, -150, 160, 150, '#3a8ac8', 4) + box(-60, -130, 120, 60, '#f2c230', 3) + ln('M-60,-50 L60,-50 M-60,-30 L40,-30', 4, '#ffffff')),
  mask: () => (x0, y0) => { const x = x0, y = y0 + 40; return  `<path d="M${x - 45},${y - 30} Q${x},${y - 60} ${x + 45},${y - 30} L${x + 35},${y + 30} Q${x},${y + 50} ${x - 35},${y + 30} Z" fill="#f2c230" stroke="${INK}" stroke-width="6"/>` + ln(`M${x},${y - 50} Q${x + 30},${y - 260} ${x + 10},${y - 520}`, 5, '#e8e8e8'); },
  pointer: (a = 0) => (x, y) => rot(a, x, y, ln('M0,30 L0,-380', 9, '#8a5a32') + `<circle cx="0" cy="-384" r="9" fill="#e2b13c" stroke="${INK}" stroke-width="4"/>`),
  stamp: (a = 0) => (x, y) => rot(a, x, y, `<rect x="-14" y="-120" width="28" height="80" rx="10" fill="#5a3a22" stroke="${INK}" stroke-width="5"/>` + box(-60, -44, 120, 44, '#3a3a40', 6)),
  pad: () => (x, y) => box(x - 70, y - 120, 140, 120, '#fff8d8', 4) + ln(`M${x - 55},${y - 90} L${x + 55},${y - 90} M${x - 55},${y - 60} L${x + 40},${y - 60} M${x - 55},${y - 30} L${x + 50},${y - 30}`, 3, '#7aa0c8'),
  pencil: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-7,0 L7,0 L7,-110 L0,-132 L-7,-110 Z" fill="#f2c230" stroke="${INK}" stroke-width="4"/>`),
  remote: (a = 0) => (x, y) => rot(a, x, y, box(-18, -90, 36, 100, '#3a3a40', 8) + `<circle cx="0" cy="-66" r="8" fill="#e84a3a"/>`),
  cup: (a = 0, full = true) => (x, y) => rot(a, x, y, `<path d="M-38,-80 L38,-80 L30,10 Q0,20 -30,10 Z" fill="#9aa4ae" stroke="${INK}" stroke-width="6"/>` + (full ? `<ellipse cx="0" cy="-80" rx="34" ry="8" fill="#7ac0f0" stroke="${INK}" stroke-width="3"/>` : '')),
  ration: (open = 0) => (x, y) => box(x - 110, y - 90, 220, 90, '#8a9a5a', 6) + txt(x, y - 34, 'RATION', 30, '#f4f0d8') + (open > 0 ? `<g transform="rotate(${-110 * open} ${x - 110} ${y - 90})">${box(x - 110, y - 104, 220, 16, '#7a8a4a', 3)}</g>` : box(x - 114, y - 104, 228, 18, '#7a8a4a', 3)),
  biscuit: (a = 0) => (x, y) => rot(a, x, y, box(-44, -50, 88, 60, '#e2c27a', 8) + `<circle cx="-20" cy="-30" r="4" fill="${INK}"/><circle cx="12" cy="-12" r="4" fill="${INK}"/><circle cx="20" cy="-36" r="4" fill="${INK}"/>`),
  can: (a = 0) => (x, y) => rot(a, x, y, box(-34, -80, 68, 80, '#9aa4ae', 6) + `<rect x="-34" y="-58" width="68" height="34" fill="#c86a3a" stroke="${INK}" stroke-width="4"/>`),
  sign: (s = "DOCTORS'|CHOICE", a = 0) => (x, y) => rot(a, x, y, ln('M0,40 L0,-160', 9, '#8a5a32') + box(-170, -330, 340, 180, '#ffffff', 10) + txt(0, -255, s.split('|')[0], 56, '#2f6fb8') + txt(0, -185, s.split('|')[1], 56, '#2f6fb8')),
  leaf: (a = 0) => (x, y) => rot(a, x, y, `<path d="M0,0 Q-60,-90 0,-200 Q60,-90 0,0 Z" fill="#8a9a3a" stroke="${INK}" stroke-width="6"/>` + ln('M0,0 L0,-180', 4, '#5a6a2a')),
  longScroll: (u = 1) => (x, y) => { const L = 40 + 560 * u; return `<rect x="${x - 10}" y="${y}" width="240" height="${L}" fill="#f1e2b8" stroke="${INK}" stroke-width="6"/>` + ln(`M${x - 22},${y} L${x + 242},${y}`, 16, '#c9a96a') + ln(`M${x - 22},${y + L} L${x + 242},${y + L}`, 16, '#c9a96a') +
    Array.from({ length: Math.floor(L / 50) }, (_, i) => ln(`M${x + 15},${y + 40 + i * 50} L${x + 200 - 50 * ((i * 7) % 3)},${y + 40 + i * 50}`, 4, '#6a5a3a')).join(''); },
};
const FX2 = {
  // grey cloud of smoke (u = 0..1 grows); swallow = big opaque cloud
  cloud: (x, y, s = 1, op = .9) => `<g transform="translate(${x},${y}) scale(${s})" opacity="${op}">${[[-70, 10, 70], [0, -30, 85], [75, 5, 70], [-20, 45, 65], [40, 45, 60]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${SMOKE}" stroke="#8a9098" stroke-width="6"/>`).join('')}${[[-70, 10, 62], [0, -30, 77], [75, 5, 62], [-20, 45, 57], [40, 45, 52]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${SMOKE}"/>`).join('')}</g>`,
  puffs: (x, y, t, n = 3, s = 1) => Array.from({ length: n }, (_, i) => { const ph = (t * .5 + i / n) % 1; return FX2.cloud(x + 60 * sin(ph * 4 + i) * s, y - 320 * ph * s, (.35 + .6 * ph) * s, .75 * (1 - ph)); }).join(''),
  ring: (x, y, s = 1, op = 1) => `<ellipse cx="${x}" cy="${y}" rx="${70 * s}" ry="${26 * s}" fill="none" stroke="#8a9098" stroke-width="${30 * s}" opacity="${op}"/><ellipse cx="${x}" cy="${y}" rx="${70 * s}" ry="${26 * s}" fill="none" stroke="${SMOKE}" stroke-width="${20 * s}" opacity="${op}"/>`,
  cough: (x, y, u, dir = 1) => u <= 0 || u >= 1 ? '' : FX2.cloud(x + dir * 200 * u, y - 30 * u, .3 + .5 * u, 1 - u) + txt(x + dir * (60 + 120 * u), y - 120 - 40 * u, 'KHAK!', 54, '#ffffff'),
  bang: (x, y, s, u, size = 80, col = '#ffffff') => u <= 0 || u >= 1 ? '' : txt(x, y - 60 * u, s, size + 30 * u, col),
  label: (x, y, s, size, u = 1, fill = '#fff6d8', col = INK) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.out(Math.min(1, u))})">${box(-size * s.length * .36 - 30, -size - 20, size * s.length * .72 + 60, size + 50, fill, 10)}${txt(0, 0, s, size, col)}</g>`,
  stars: (x, y, t) => [0, 1, 2].map(i => { const a = t * 6 + i * 2.1; return FX.sparkle(x + 110 * cos(a), y + 30 * sin(a), .45, t * 200); }).join(''),
  fire: (x, y, t, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${[-50, 0, 50].map((dx, i) => { const h = 120 + 40 * sin(t * 25 + i * 2); return `<path d="M${dx - 40},0 Q${dx - 30},${-h * .6} ${dx},${-h} Q${dx + 30},${-h * .6} ${dx + 40},0 Z" fill="${i === 1 ? '#ffb02a' : '#ff6a2a'}" stroke="${INK}" stroke-width="5"/>`; }).join('')}</g>`,
  splash: (x, y, u) => u <= 0 || u >= 1 ? '' : Array.from({ length: 9 }, (_, i) => { const a = -PI * (.1 + .8 * i / 8); return `<circle cx="${x + cos(a) * 240 * u}" cy="${y + sin(a) * 200 * u + 300 * u * u}" r="${22 * (1 - u * .5)}" fill="#9fd0f0" stroke="${INK}" stroke-width="4"/>`; }).join(''),
  drips: (x, y, t) => [0, 1, 2, 3].map(i => { const ph = (t * 1.4 + i * .27) % 1, dx = -90 + i * 60; return `<path d="M${x + dx},${y + ph * 300} q-10,20 0,28 q10,-8 0,-28 Z" fill="#9fd0f0" stroke="${INK}" stroke-width="3" opacity="${1 - ph}"/>`; }).join(''),
  timer: (x, y, n, pulse = 0) => `<g transform="translate(${x},${y}) scale(${1 + .15 * pulse})"><circle r="95" fill="#ffffff" stroke="${INK}" stroke-width="9"/>${ln('M0,-95 L0,-125 M-25,-125 L25,-125', 9, '#c83a3a')}${txt(0, 30, n, 92, n <= 3 ? '#c83a3a' : INK)}</g>`,
  arrow: (x1, y1, x2, y2, u = 1) => { const x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u; return u <= 0 ? '' : ln(`M${x1},${y1} L${x},${y}`, 12, '#ff6a2a') + `<circle cx="${x}" cy="${y}" r="20" fill="#ff6a2a" stroke="${INK}" stroke-width="5"/>`; },
  ding: (x, y, u) => u <= 0 || u >= 1 ? '' : FX.sparkle(x, y, .6 + .8 * u, u * 90) + txt(x, y - 110 - 40 * u, 'DING!', 70, '#ffe08a'),
  wig: (x, y, a) => `<g transform="translate(${x},${y}) rotate(${a})"><ellipse rx="120" ry="80" fill="#f4f0e6" stroke="${INK}" stroke-width="7"/>${[-80, -40, 0, 40, 80].map(d => `<circle cx="${d}" cy="40" r="34" fill="#f4f0e6" stroke="${INK}" stroke-width="5"/>`).join('')}</g>`,
  heap: (x, y, h, w = 520) => { if (h <= 0) return ''; const hh = h * .75; let s = `<path d="M${x - w / 2},${y} Q${x - w / 2},${y - hh} ${x},${y - hh} Q${x + w / 2},${y - hh} ${x + w / 2},${y} Z" fill="#efe8d8" stroke="${INK}" stroke-width="7"/>`;
    for (let i = 0; i < 70; i++) { const u = (i * .618034) % 1, v = Math.sqrt((i * .3819 + .05) % 1), px = x + (u - .5) * w * .92 * Math.sqrt(1 - v * v * .8), py = y - 14 - v * hh * .92; s += `<g transform="translate(${px},${py}) rotate(${(i * 47) % 180})"><rect x="-40" y="-8" width="80" height="16" rx="4" fill="#fbfaf5" stroke="${INK}" stroke-width="4"/><rect x="20" y="-8" width="20" height="16" fill="#d98a3a" stroke="${INK}" stroke-width="4"/></g>`; }
    return s; },
  flyCig: (x1, y1, x2, y2, t, n = 6) => Array.from({ length: n }, (_, i) => { const ph = (t * 2 + i / n) % 1, x = x1 + (x2 - x1) * ph, y = y1 + (y2 - y1) * ph - 260 * sin(PI * ph);
    return `<g transform="translate(${x},${y}) rotate(${ph * 540 + i * 40})"><rect x="-34" y="-6" width="68" height="12" rx="3" fill="#fbfaf5" stroke="${INK}" stroke-width="3"/><rect x="18" y="-6" width="16" height="12" fill="#d98a3a" stroke="${INK}" stroke-width="3"/></g>`; }).join(''),
  price: (x, y, u) => u <= 0 ? '' : `<g transform="translate(${x},${y - 500 * Math.max(0, 1 - u) ** 2}) rotate(${-8 + 6 * sin(u * 12) * Math.max(0, 1.5 - u)})">${ln('M0,-90 L0,-180', 5, INK)}${box(-110, -90, 220, 130, '#f2c230', 10)}${txt(0, 10, '5¢', 96)}</g>`,
  icon: (kind, x, y, u, sc = 1) => { if (u <= 0) return ''; const s = sc * ease.out(Math.min(1, u * 1.6));
    const g = { nose: `<path d="M-10,-70 Q-20,0 -50,30 Q-40,55 0,50 Q40,55 50,30 Q20,0 10,-70 Z" fill="#f0b89a" stroke="${INK}" stroke-width="7"/>` + FX.stink(0, -10, u, '#8fcf5a'),
      brain: `<path d="M-70,20 Q-90,-40 -40,-60 Q-20,-90 15,-70 Q60,-90 75,-40 Q100,0 70,35 Q40,60 0,45 Q-50,60 -70,20 Z" fill="#f2a8b8" stroke="${INK}" stroke-width="7"/>` + ln('M-30,-40 Q-10,-10 -35,15 M20,-50 Q5,-10 30,20', 5, '#c86a8a'),
      lungs: `<path d="M-10,-60 Q-70,-60 -80,20 Q-80,70 -20,60 Q-10,0 -10,-60 Z M10,-60 Q70,-60 80,20 Q80,70 20,60 Q10,0 10,-60 Z" fill="#e88a8a" stroke="${INK}" stroke-width="7"/>` + ln('M0,-90 L0,-40', 9, '#e88a8a') }[kind];
    return `<g transform="translate(${x},${y}) scale(${s})"><circle r="105" fill="#ffffff" stroke="${INK}" stroke-width="8"/>${g}${u > 1.2 ? ln('M-80,-80 L80,80', 14, '#c83a3a') : ''}</g>`; },
  person: (x, y, s, smoking, t, on = 1) => `<g transform="translate(${x},${y}) scale(${s})" opacity="${on}"><circle cx="0" cy="-150" r="38" fill="${smoking ? '#5a5f68' : '#ffffff'}" stroke="${INK}" stroke-width="7"/><path d="M-50,0 L-50,-80 Q-50,-105 -25,-105 L25,-105 Q50,-105 50,-80 L50,0 Z" fill="${smoking ? '#5a5f68' : '#ffffff'}" stroke="${INK}" stroke-width="7"/>` +
    (smoking ? ln('M40,-140 L80,-140', 8, '#fbfaf5') + FX2.cloud(90, -230 - 20 * sin(t * 4), .35, .8) : '') + `</g>`,
  heart: (x, y, s, t) => `<g transform="translate(${x},${y}) scale(${s * (1 + .08 * abs(sin(t * 7)))})"><path d="M0,60 Q-120,-20 -90,-80 Q-60,-130 0,-80 Q60,-130 90,-80 Q120,-20 0,60 Z" fill="#e84a5a" stroke="${INK}" stroke-width="8"/>${txt(0, -20, '-50%', 46, '#ffffff')}${txt(0, 20, 'RISK', 30, '#ffffff')}</g>`,
  list: (x1, y1, x2, y2, t, red = 0) => { const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / PI; let s = `<g transform="translate(${x1},${y1}) rotate(${a})"><rect x="0" y="-60" width="${L}" height="120" fill="#fbfaf5" stroke="${INK}" stroke-width="6"/>`;
    for (let k = 30; k < L - 20; k += 46) { const isRed = red > 0 && ((k / 46) | 0) % 9 === 4; s += ln(`M${k},-38 L${k},38`, isRed ? 10 : 4, isRed ? (red > .5 ? '#ff3a2a' : '#e88a8a') : '#9a968a'); }
    return s + `</g>`; },
};
// ---------------------------------------------------------------- BUBBLE WRAP props + FX
const BUBF = '#d8f0fb', BUBS = '#6fa8c8';
const hash = i => { const s = sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
// a bubble-wrap sheet centred at (0, -h/2) of the anchor; popped = fraction of flat (popped) bubbles
const bubGrid = (w, h, popped = 0, r = 15, step = 38) => { let s = '';
  const nx = Math.max(1, Math.floor((w - 16) / step)), ny = Math.max(1, Math.floor((h - 16) / step)), ox = -((nx - 1) * step) / 2, oy = -h / 2 - ((ny - 1) * step) / 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = ox + i * step + (j % 2) * 6, y = oy + j * step, id = j * 31 + i;
    s += hash(id) < popped ? ln(`M${x - r * .7},${y} Q${x},${y - 6} ${x + r * .7},${y} M${x - 4},${y - r * .5} L${x + 4},${y + r * .5}`, 3, '#a9cfe2')
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="#effaff" stroke="${BUBS}" stroke-width="4"/><circle cx="${x - r * .35}" cy="${y - r * .35}" r="${r * .28}" fill="#ffffff"/>`; }
  return s; };
const P2 = {
  sheet: (w = 240, h = 180, popped = 0, a = 0) => (x, y) => rot(a, x, y, `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="12" fill="${BUBF}" fill-opacity=".92" stroke="${INK}" stroke-width="7"/>` + bubGrid(w, h, popped)),
  // a sheet of 2015 air columns (long pillows)
  columns: (w = 260, h = 170, squash = 0) => (x, y) => `<g transform="translate(${x},${y}) scale(1,${1 - .35 * squash})">` + Array.from({ length: 5 }, (_, i) => `<rect x="${-w / 2 + i * w / 5 + 3}" y="${-h}" width="${w / 5 - 6}" height="${h}" rx="${w / 10 - 3}" fill="#e9f6fd" stroke="${BUBS}" stroke-width="6"/>`).join('') + `</g>`,
  roll: (s = 1, a = 0) => (x, y) => rot(a, x, y, `<g transform="scale(${s})"><rect x="-120" y="-55" width="240" height="110" rx="10" fill="${BUBF}" stroke="${INK}" stroke-width="7"/>` + bubGrid(220, 90, 0, 12, 30).replace(/cy="(-?[0-9.]+)"/g, (m, v) => `cy="${+v + 45}"`) + `<ellipse cx="-120" cy="0" rx="26" ry="55" fill="#c2e3f3" stroke="${INK}" stroke-width="7"/><circle cx="-120" cy="0" r="14" fill="#8a6a3a" stroke="${INK}" stroke-width="4"/></g>`),
  curtain: (kind = 'duck', wave = 0, a = 0, s = 1) => (x, y) => { const col = kind === 'duck' ? '#bfe3f5' : '#f7d7e6', W = 230, H = 380;
    let d = `M${-W / 2},0 L${W / 2},0 L${W / 2 + 10 * sin(wave)},${H}`; for (let i = 6; i >= 0; i--) d += ` Q${-W / 2 + i * W / 6 + W / 12},${H + 22 + 8 * sin(wave + i)} ${-W / 2 + i * W / 6 + (i ? 0 : 10 * sin(wave + 1))},${H}`;
    let pat = ''; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const px = -W / 2 + 40 + i * 75 + (j % 2) * 30, py = 50 + j * 85;
      pat += kind === 'duck' ? `<ellipse cx="${px}" cy="${py}" rx="18" ry="13" fill="#ffd23a" stroke="${INK}" stroke-width="3"/><circle cx="${px + 14}" cy="${py - 12}" r="9" fill="#ffd23a" stroke="${INK}" stroke-width="3"/><path d="M${px + 22},${py - 13} l10,3 l-10,3 Z" fill="#ff8a2a"/>`
        : `<circle cx="${px}" cy="${py}" r="14" fill="#e85a8a" stroke="${INK}" stroke-width="3"/><circle cx="${px}" cy="${py}" r="5" fill="#ffd23a"/>`; }
    return rot(a, x, y, `<g transform="scale(${s})"><path d="${d} Z" fill="${col}" stroke="${INK}" stroke-width="7"/>${pat}${ln(`M${-W / 2 - 15},0 L${W / 2 + 15},0`, 10, '#9aa4ae')}</g>`); },
  brush: (a = 0) => (x, y) => rot(a, x, y, ln('M0,20 L0,-110', 10, '#a8743a') + box(-30, -170, 60, 60, '#d8d0b8', 6) + `<path d="M-30,-170 L-30,-200 L30,-200 L30,-170 Z" fill="#f4f0e0" stroke="${INK}" stroke-width="5"/>`),
  handset: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-20,-110 Q-45,-110 -45,-80 L-40,10 Q-40,40 -15,40 L5,40 L5,15 L-12,10 L-15,-80 L5,-85 L5,-110 Z" fill="#2a2a30" stroke="${INK}" stroke-width="6"/>`),
  flyer: (s = 'AIR CAP!', a = 0) => (x, y) => rot(a, x, y, box(-95, -140, 190, 140, '#fff6d8', 4) + txt(0, -84, s, 36, '#2f6fb8') + bubGrid(150, 50, 0, 9, 24).replace(/cy="(-?[0-9.]+)"/g, (m, v) => `cy="${+v - 15}"`)),
  vase: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-40,0 Q-55,-60 -25,-100 L-20,-140 L20,-140 L25,-100 Q55,-60 40,0 Z" fill="#5a9ad8" stroke="${INK}" stroke-width="6"/>` + `<path d="M-60,-10 L-48,-95 L-5,-70 L10,-110 L58,-80 L60,0 Q0,18 -60,-10 Z" fill="#e8e4d8" stroke="${INK}" stroke-width="5"/>` + ln('M-40,-40 L30,-50 M-35,-20 L40,-28', 3, '#8a867a')),
  sack: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-60,0 Q-80,-120 -40,-170 L40,-170 Q80,-120 60,0 Q0,20 -60,0 Z" fill="#c8a870" stroke="${INK}" stroke-width="6"/>` + txt(0, -60, 'SAWDUST', 22)),
  pump: (u = 0) => (x, y) => `<g transform="translate(${x},${y})">${box(-28, -40 - 150, 56, 190, '#c83a3a', 8)}${ln(`M0,${-190 - 80 * u} L0,-190`, 8, '#9aa4ae')}${ln(`M-60,${-195 - 80 * u} L60,${-195 - 80 * u}`, 14, '#3a3a40')}${box(-50, -10, 100, 24, '#3a3a40', 6)}</g>`,
  tomato: (wilt = 0) => (x, y) => { const col = wilt < .5 ? '#e8402a' : '#8a5a3a', sq = 1 - .45 * wilt;
    return `<g transform="translate(${x},${y})">${ln(`M0,0 Q${30 * wilt},-60 ${70 * wilt},${-120 + 90 * wilt}`, 8, wilt > .5 ? '#7a6a3a' : '#4a9a3a')}<g transform="translate(${70 * wilt},${-120 + 90 * wilt}) scale(${1 + .1 * wilt},${sq})"><circle r="40" fill="${col}" stroke="${INK}" stroke-width="6"/>${wilt > .4 ? ln('M-25,-10 Q-10,0 -20,15 M10,-20 Q20,0 8,20', 3, '#5a3a22') : `<circle cx="-12" cy="-14" r="8" fill="#ffb0a0"/>`}</g></g>`; },
  board: (s = 'SOLD: 0', a = 0, col = '#c83a3a') => (x, y) => rot(a, x, y, ln('M0,40 L0,-140', 9, '#8a5a32') + box(-160, -280, 320, 150, '#ffffff', 10) + txt(0, -225, s.split('|')[0], 56, col) + (s.includes('|') ? txt(0, -165, s.split('|')[1], 56, col) : '')),
  bow: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 Q-90,-70 -80,0 Q-90,70 0,0 Z M0,0 Q90,-70 80,0 Q90,70 0,0 Z" fill="#e84a5a" stroke="${INK}" stroke-width="7"/>${ln('M0,0 L-40,90 M0,0 L40,90', 12, '#e84a5a')}<circle r="18" fill="#c83a4a" stroke="${INK}" stroke-width="6"/></g>`,
};
const CONF = ['#ff5a5a', '#ffd23a', '#4ac0ff', '#7ad84a', '#d86aff', '#ff9a3a'];
const FX3 = {
  // comic POP! burst; u = 0..1 life
  pop: (x, y, u, s = 1, word = 'POP!', col = '#ffe14a') => { if (u <= 0 || u >= 1) return ''; const g = s * (.55 + .65 * ease.out(Math.min(1, u * 2.5)));
    let d = ''; for (let i = 0; i < 24; i++) { const a = i * PI / 12, r = i % 2 ? 58 : 100 + 12 * hash(i); d += (i ? 'L' : 'M') + (r * cos(a)).toFixed(1) + ',' + (r * sin(a) * .8).toFixed(1); }
    return `<g transform="translate(${x},${y - 30 * u}) scale(${g}) rotate(${-8 + 16 * hash(x)})" opacity="${u > .7 ? (1 - u) / .3 : 1}"><path d="${d} Z" fill="${col}" stroke="${INK}" stroke-width="7"/>${txt(0, 18, word, 52, '#ffffff')}</g>`; },
  pops: (t, list, s = 1) => list.map(([t0, x, y, w]) => FX3.pop(x, y, (t - t0) / .45, s, w || 'POP!')).join(''),
  confetti: (x, y, t, u, n = 26, spread = 700) => u <= 0 ? '' : Array.from({ length: n }, (_, i) => { const ph = (u * 1.0 + hash(i) * .6), px = x + (hash(i + 7) - .5) * spread + 40 * sin(t * 4 + i), py = y - 200 + ph * 700 * (0.6 + .6 * hash(i + 3)) - 260 * Math.max(0, .4 - ph);
    return `<rect x="${px}" y="${py}" width="22" height="34" rx="4" fill="${CONF[i % 6]}" stroke="${INK}" stroke-width="3" transform="rotate(${t * 300 * (hash(i + 1) - .5) + i * 40} ${px + 11} ${py + 17})" opacity="${Math.max(0, 1 - Math.max(0, ph - 1) * 2)}"/>`; }).join(''),
  papers: (x, y, t, n = 5, spread = 600) => Array.from({ length: n }, (_, i) => { const ph = (t * .6 + i / n) % 1, px = x + (hash(i) - .5) * spread + 160 * sin(ph * 5 + i), py = y - 380 * ph + 120 * sin(ph * 7);
    return `<g transform="translate(${px},${py}) rotate(${ph * 400 + i * 50})" opacity="${ph < .85 ? 1 : (1 - ph) / .15}">${box(-40, -50, 80, 100, '#fbfaf5', 3)}${ln('M-25,-25 L25,-25 M-25,0 L20,0 M-25,25 L25,25', 3, '#9a968a')}</g>`; }).join(''),
  zzz: (x, y, t) => [0, 1, 2].map(i => { const ph = (t * .7 + i / 3) % 1; return `<text x="${x + 50 * ph + 10 * sin(t * 3 + i)}" y="${y - 160 * ph}" font-size="${40 + 30 * ph}" font-family="DejaVu Sans" font-weight="900" fill="#ffffff" stroke="${INK}" stroke-width="5" paint-order="stroke" opacity="${1 - ph}">Z</text>`; }).join(''),
  tears: (x, y, t, dir = 1) => [0, 1].map(i => { const ph = (t * 2 + i * .5) % 1; return `<path d="M${x + dir * (20 + 120 * ph)},${y - 60 * sin(PI * ph) + 90 * ph * ph} q-12,22 0,30 q12,-8 0,-30 Z" fill="#8fd0ff" stroke="${INK}" stroke-width="3"/>`; }).join('') + [0, 1].map(i => { const ph = (t * 2 + i * .5 + .25) % 1; return `<path d="M${x - dir * (60 + 120 * ph)},${y - 60 * sin(PI * ph) + 90 * ph * ph} q-12,22 0,30 q12,-8 0,-30 Z" fill="#8fd0ff" stroke="${INK}" stroke-width="3"/>`; }).join(''),
  lights: (x, y, t, w = 160, h = 80) => Array.from({ length: 8 }, (_, i) => { const on = sin(t * 9 + i * 2.3) > 0; return `<circle cx="${x - w / 2 + (i % 4) * w / 3}" cy="${y - h / 2 + ((i / 4) | 0) * h}" r="11" fill="${on ? ['#ff4a3a', '#ffd23a', '#7aff6a'][i % 3] : '#5a5a5a'}" stroke="${INK}" stroke-width="3"/>`; }).join(''),
  calendar: (x, y, u, s = 1) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${s * ease.out(Math.min(1, u))}) rotate(-4)">${box(-190, -150, 380, 300, '#ffffff', 14)}<rect x="-190" y="-150" width="380" height="80" rx="14" fill="#e84a3a" stroke="${INK}" stroke-width="7"/>${txt(0, -95, 'JANUARY', 50, '#ffffff')}${txt(0, -10, 'LAST', 54)}${txt(0, 60, 'MONDAY', 60, '#e84a3a')}${ln('M-150,100 L150,100', 4, '#c8c4b8')}</g>`,
  shards: (x, y, u) => u <= 0 || u >= 1.4 ? '' : Array.from({ length: 8 }, (_, i) => { const a = -PI * (.05 + .9 * i / 7), d = 260 * Math.min(1, u); return `<path d="M${x + cos(a) * d},${y + sin(a) * d * .7 + 250 * Math.min(1, u) ** 2} l22,-10 l-6,30 Z" fill="#5a9ad8" stroke="${INK}" stroke-width="4"/>`; }).join(''),
};
