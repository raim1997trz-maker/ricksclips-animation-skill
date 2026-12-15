// BUBBLE WRAP "invented by accident": per-second acting for the RicksClips puppets (follows BUBBLE_ACTIONS.md, timed to timeline.json).
// act(t, c) -> { P, front?, back?, backOrder?, shift?: [dx, dy] (moves the WHOLE figure, feet too), hide?: true }
// c = { dur, ch, pts, rpm }: pts = named 3D prop points in THIS figure's rig coords (ground G = 1010, x = 0 = anchor),
// '@name' = another figure's feet [x, y, kRatio] (kRatio = that figure's px-per-rig / mine), rpm = rig units per metre.
import { track, cycle, reachDrop, blinkAt, ease, G } from '../../everest_build/chars/rig_local.mjs';
const INK = '#2a1a1f', sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const tk = (keys, t) => track(keys, t);
const ln = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rot = (a, x, y, s) => `<g transform="translate(${x},${y}) rotate(${a})">${s}</g>`;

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

// small effect layers (rig world coords, drawn over the figure)
const FX = {
  wisp: (x, y, t) => [0, 1, 2].map(i => { const ph = (t * .7 + i / 3) % 1; return `<path d="M${x + 14 * sin(ph * 8 + i)},${y - ph * 220} q20,-25 0,-50 q-20,-25 0,-50" fill="none" stroke="#c9ced6" stroke-width="${10 - 5 * ph}" stroke-linecap="round" opacity="${.9 * (1 - ph)}"/>`; }).join(''),
  drips: (cx, top, t, n = 7, col = '#8a6a3a') => Array.from({ length: n }, (_, i) => { const ph = (t * 1.6 + i * .37) % 1, x = cx - 110 + i * 37 + 9 * sin(i * 3);
    return `<path d="M${x},${top + ph * 520} q-9,18 0,24 q9,-6 0,-24 Z" fill="${col}" stroke="${INK}" stroke-width="3" opacity="${1 - ph * .6}"/>`; }).join(''),
  slop: (cx, top) => `<path d="M${cx - 150},${top + 40} Q${cx - 120},${top - 40} ${cx - 40},${top - 20} Q${cx},${top - 70} ${cx + 60},${top - 30} Q${cx + 150},${top - 30} ${cx + 140},${top + 50} Q${cx + 110},${top + 110} ${cx + 90},${top + 70} Q${cx + 40},${top + 30} ${cx},${top + 60} Q${cx - 60},${top + 100} ${cx - 90},${top + 60} Q${cx - 130},${top + 110} ${cx - 150},${top + 40} Z" fill="#8a6a3a" stroke="${INK}" stroke-width="7" opacity=".93"/>`,
  water: (cx, top) => `<path d="M${cx - 140},${top + 40} Q${cx - 100},${top - 40} ${cx},${top - 30} Q${cx + 110},${top - 40} ${cx + 140},${top + 40} Q${cx + 100},${top + 100} ${cx + 70},${top + 60} Q${cx},${top + 110} ${cx - 70},${top + 60} Q${cx - 100},${top + 100} ${cx - 140},${top + 40} Z" fill="#9fd0f0" stroke="${INK}" stroke-width="6" opacity=".75"/>`,
  sparkle: (x, y, s = 1, a = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M0,-60 L12,-12 L60,0 L12,12 L0,60 L-12,12 L-60,0 L-12,-12 Z" fill="#fff8c0" stroke="${INK}" stroke-width="5"/></g>`,
  stache: (x, y) => `<path d="M${x - 46},${y} Q${x - 20},${y - 22} ${x},${y - 6} Q${x + 20},${y - 22} ${x + 46},${y} Q${x + 20},${y + 10} ${x},${y + 4} Q${x - 20},${y + 10} ${x - 46},${y} Z" fill="#1d1a1a"/>`,
  stink: (x, y, t, col = '#8fcf5a') => [0, 1, 2].map(i => { const ph = (t * .9 + i / 3) % 1; return `<path d="M${x + 30 * sin(ph * 9 + i)},${y - ph * 260} q30,-30 0,-60 q-30,-30 0,-60" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" opacity="${1 - ph}"/>`; }).join(''),
  cloud: (x, y, s, col = '#9ad86a') => `<g transform="translate(${x},${y}) scale(${s})" opacity=".8"><circle cx="-50" cy="0" r="55" fill="${col}"/><circle cx="20" cy="-30" r="65" fill="${col}"/><circle cx="70" cy="10" r="50" fill="${col}"/><circle cx="0" cy="30" r="50" fill="${col}"/></g>`,
  note: (x, y, t) => { const ph = t % 1; return `<text x="${x + 30 * sin(t * 5)}" y="${y - ph * 160}" font-size="70" font-family="DejaVu Sans" fill="${INK}" opacity="${1 - ph}">♪</text>`; },
  grains: (x, y, t) => Array.from({ length: 6 }, (_, i) => { const ph = (t * 2.2 + i / 6) % 1; return `<ellipse cx="${x + 8 * sin(i * 5)}" cy="${y + ph * 300}" rx="7" ry="5" fill="#e8c26a" stroke="${INK}" stroke-width="2"/>`; }).join(''),
  sweat: (x, y, t) => { const ph = (t * 1.3) % 1; return `<path d="M${x},${y + ph * 60} q-12,22 0,30 q12,-8 0,-30 Z" fill="#bfe6ff" stroke="${INK}" stroke-width="3" opacity="${1 - ph}"/>`; },
  shine: (cx, cy, t) => [[-120, -220, 1], [110, -60, .7], [-60, 120, .6], [90, 260, .8]].map(([dx, dy, s], i) => FX.sparkle(cx + dx, cy + dy, s * (.6 + .4 * abs(sin(t * 6 + i))), t * 90)).join(''),
};

// ---------------------------------------------------------------- pose helpers
const FEET = { front: [{ x: -40 }, { x: 38 }], back: [{ x: -40 }, { x: 38 }], '34': [{ x: -34 }, { x: 30 }], side: [{ x: -22 }, { x: 22 }] };
const breathe = (t, a = 4, T = 2.4, ph = 0) => a * sin(2 * PI * (t / T + ph));
const blink = (t, every = 2.4, off = .4) => blinkAt(t, every, off);
const talk = t => ['AI', 'E', 'O', 'rest', 'MBP', 'AI', 'U', 'E', 'CDGK', 'rest'][Math.floor(t * 11) % 10];
const REST = { f: .12, d: .95 };
const CROSS = [{ lx: 45, ly: 480, over: true, bow: .9 }, { lx: -50, ly: 470, over: true, bow: .9 }];
const HIPS = [{ lx: -150, ly: 560, bow: .9 }, { lx: 150, ly: 560, bow: .9 }];
// standing at body x = X (feet planted around X); dy added after the feet reach the floor
function stand(ch, view, dir, o = {}, dy = 0) {
  const X = o.x || 0, P = { view, dir, rot: 0, noShadow: true, ...o, x: X, feet: (o.feet || FEET[view]).map(f => ({ ...f, x: f.x + X })) };
  P.y = reachDrop(ch, P) + dy; if (o.rot) P.pivot = [X, G - 10]; return P;
}
// walk along screen x from x0 at speed S/T; returns the pose and where it got to
function walk(ch, t, { T = .25, S = 62, dir = 1, x0 = 0, view = '34', back = false, lift = 34, swing = .35, ...o }) {
  const c = cycle(t, { T, S, dir, x0, lift });
  const P = { view, dir, x: c.bx, rot: (o.lean || 0) * dir, noShadow: true, feet: c.feet.map(f => ({ x: f.x, lift: f.lift, toe: view === 'side' ? f.toe : (view === 'back' ? 45 : -45) })),
    hands: o.hands || [{ f: swing * sin(t * PI / T), d: .92 }, { f: -swing * sin(t * PI / T), d: .92 }], face: o.face || 'k:standard', head: o.head || 0, blink: o.blink ?? blink(t), held: o.held, viseme: o.viseme };
  P.y = reachDrop(ch, P) - 7 * abs(sin(t * PI / T)); return P;
}
const walkX = (t, { T = .25, S = 62, dir = 1, x0 = 0 }) => x0 + dir * S / T * t;
// seated on a surface whose top is at rig y = top (side or 3/4 view), feet planted in front
const seatTop = (c, def) => { let best = null; for (const [n, p] of Object.entries(c.pts)) if (n.startsWith('seats') && (!best || abs(p[0]) < abs(best[0]))) best = p; return best && abs(best[0]) < 150 ? best[1] : def; };
function sit(ch, view, dir, top, o = {}, dy = 0) {
  const X = o.x || 0, side = view === 'side';
  const feet = side ? [{ x: X + dir * 150, thigh: 8, mix: 1 }, { x: X + dir * 190, thigh: 2, mix: 1 }] : [{ x: X - 95, thigh: 60, mix: .8, kneeK: .7 }, { x: X + 95, thigh: 60, mix: .8, kneeK: .7 }];
  return { view, dir, noShadow: true, ...o, x: X, y: top - 640 + 8 + dy, feet: (o.feet || feet) };
}
// hand target in world rig coords, clamped to what the arm can reach (keeps arms from snapping)
const at = (p, dx = 0, dy = 0, extra = {}) => ({ wx: p[0] + dx, wy: p[1] + dy, ...extra });
const lerpP = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
// another figure's local point (x, y in THEIR rig) expressed in mine
const theirs = (c, who, x = 0, y = G) => { const o = c.pts['@' + who]; if (!o) return [x, y]; const r = o[2] || 1; return [o[0] + x * r, o[1] + (y - G) * r]; };
const pt = (c, n, def = [0, 500]) => c.pts[n] || def;
const seg = (t, list) => { let k = 0; for (let i = 0; i < list.length; i++) if (t >= list[i]) k = i; return k; };


// ================================================================ THE ACTS
const PALMS = [{ f: .6, d: .1, bow: .5 }, { f: .6, d: .1, bow: .5 }];
const shrug = s => [{ lx: -200, ly: 470 - 90 * s, bow: .9 }, { lx: 200, ly: 470 - 90 * s, bow: .9 }];
const facepalm = { lx: 30, ly: 190, over: true, bow: .6 };
const MOUTH = (dir = 1) => [dir * 34, 290];
const toMouth = (dir = 1, dx = 0) => ({ lx: dir * 70 + dx, ly: 300, over: true, bow: .6 });
const SEAT = (c, m = .5) => G - m * c.rpm;     // seat top m metres above the floor, in rig units
// a smoker standing around: drags every ~2 s, puffs float up
function smoker(ch, t, view, dir, o = {}, ph = 0) {
  const drag = tk([[0, 0], [.3, 1], [.9, 1], [1.2, 0], [2.2, 0]], (t + ph) % 2.2);
  return { P: stand(ch, view, dir, { hands: [o.hip ? HIPS[0] : REST, drag > .3 ? toMouth(dir) : { lx: dir * 150, ly: 520, bow: .7 }], held: [{ hand: 1, svg: P_.cig(-20 * dir, true, t) }], face: o.face || 'k:standard', blink: blink(t, 2, ph), head: o.head || 0, ...(o.P || {}) }, breathe(t, 3)),
    front: FX2.puffs(dir * 60, 200, t + ph, 3, .9) };
}
function seated(ch, c, view, dir, m, o = {}, dy = 0) { return sit(ch, view, dir, SEAT(c, m), { hands: [REST, REST], ...o }, dy); }
const UP2 = (x1, x2, y) => [{ lx: x1, ly: y, over: true, bow: .5 }, { lx: x2, ly: y, over: true, bow: .5 }];
const BEHIND = dir => ({ lx: -dir * 70, ly: 600, bow: .8 });
const jump = (t, t0, T = .45, h = 120) => (t > t0 && t < t0 + T) ? -h * sin(PI * (t - t0) / T) : 0;

const ACT1 = {
  // ---------- 1. garage hook (4.21 s): Hank holds the first sheet up to the light; Earl can't resist: POP
  '1:r01_hank': (t, c) => { const { ch } = c, pull = tk([[1.75, 0], [2.0, 1, 'out']], t), sx = 170 - 70 * pull, sy = 380 + 40 * pull;
    const k = seg(t, [0, 1.75, 2.55]), twitch = k === 1 ? 5 * sin(t * 55) : 0;
    return { P: stand(ch, '34', 1, { hands: UP2(sx - 125, sx + 125, sy - 60), face: k === 0 ? 'starstruck' : k === 1 ? 'bruh' : 'sideeye', head: k === 0 ? -10 : twitch + (k === 2 ? 6 : 0), blink: k === 2 ? blink(t, 1.5) : null }, breathe(t, 3) + (k === 1 && t < 1.9 ? -20 : 0)),
      front: P2.sheet(240, 180, t > 1.75 ? .05 : 0, -5 * pull)(sx, sy) + (k === 0 ? FX.sparkle(sx + 70, sy - 200, .45 + .2 * sin(t * 9), t * 140) + FX.sparkle(sx - 90, sy - 120, .3, -t * 100) : '') }; },
  '1:r01_earl': (t, c) => { const { ch } = c, S = theirs(c, 'hank', 285, 300);
    const reach = tk([[.9, 0], [1.7, 1, 'io']], t), back = tk([[2.5, 0], [2.8, 1, 'out']], t);
    const rest = { lx: -120, ly: 520, bow: .7 }, H = back > 0 ? BEHIND(-1) : { lx: rest.lx + (S[0] - rest.lx) * reach, ly: rest.ly + (S[1] - rest.ly) * reach, bow: .3 };
    return { P: stand(ch, '34', -1, { hands: [H, REST], face: t < 1.75 ? 'troll' : t < 2.5 ? 'delight' : 'awkward', head: t < 1.75 ? -8 * reach : 4, blink: blink(t, 1.6, .3) }, breathe(t, 3, 2.4, .3) + (t > 2.5 ? -10 * back : 0)),
      front: FX3.pop(S[0], S[1] - 40, (t - 1.72) / .5, 1.3) }; },

  // ---------- 2. two shower curtains (7.33 s): show the curtains, feed the heat press, out comes bubble wrap; Earl pops one
  '2:r02_hank': (t, c) => { const { ch } = c, PR = pt(c, 'press', [380, 340]), W = pt(c, 'wheel', [140, 300]);
    let fr = t > .3 && t < 2.4 ? FX2.label(300, -230, '1957', 100, (t - .3) / .3, '#ffd23a') : '';
    if (t < 3.3) { const toss = tk([[2.85, 0], [3.3, 1, 'in']], t), C = lerpP([-200, 90], [PR[0], PR[1] - 120], toss);
      return { P: stand(ch, '34', 1, { hands: toss > 0 ? [REST, { lx: 140, ly: 250, bow: .3 }] : [REST, { lx: -150, ly: 120 + 10 * sin(t * 3), over: true, bow: .5 }], face: 'k:happy', head: -4, blink: blink(t, 1.8) }, breathe(t, 3)),
        front: fr + P2.curtain('duck', t * 3, 8 * sin(t * 2) + 40 * toss, 1 - .7 * toss)(C[0], C[1]) }; }
    if (t < 5.0) { const a = (t - 3.3) * 6;
      return { P: stand(ch, '34', 1, { rot: 6, hands: [{ lx: 60, ly: 480, bow: .6 }, at(W, 45 * cos(a), 45 * sin(a))], face: 'strain', head: 6, blink: blink(t, 1.4) }, 0),
        front: FX2.puffs(PR[0] + 40, PR[1] - 60, t, 3, .8) }; }
    const lift = tk([[5.0, 0], [5.45, 1, 'back']], t), sx = 250, sy = 470 - 160 * lift, point = t > 6.2;
    return { P: stand(ch, point ? 'front' : '34', 1, { hands: point ? [{ lx: -60, ly: 470, bow: .7 }, { lx: 200, ly: 300, bow: .2 }] : UP2(sx - 165, sx + 165, sy - 70), face: point ? 'k:smirk' : 'proud', head: -6, blink: blink(t, 2) }, 0),
      front: (point ? P2.sheet(320, 210, .02)(330, 560) : P2.sheet(320, 210, 0)(sx, sy)) + (lift > .5 && !point ? FX2.stars(sx, sy - 260, t) : '') + (t < 5.6 ? FX2.puffs(PR[0] + 40, PR[1] - 60, t, 2, .6) : '') }; },
  '2:r02_earl': (t, c) => { const { ch } = c, L = pt(c, 'lever', [325, 43]), PR = pt(c, 'press', [-215, 360]);
    if (t < 3.3) { const toss = tk([[2.9, 0], [3.3, 1, 'in']], t), C = lerpP([210, 110], [PR[0] + 60, PR[1] - 120], toss);
      return { P: stand(ch, '34', -1, { hands: toss > 0 ? [{ lx: -140, ly: 260, bow: .3 }, REST] : [REST, { lx: 150, ly: 140 + 10 * sin(t * 3 + 1), over: true, bow: .5 }], face: t < 1.6 ? 'k:happy' : 'troll', head: 6 * sin(t * 2), blink: blink(t, 1.5, .3) }, breathe(t, 3, 2.4, .3)),
        front: P2.curtain('flower', t * 3 + 2, -8 * sin(t * 2) - 40 * toss, 1 - .7 * toss)(C[0], C[1]) }; }
    if (t < 5.0) { const pull = .5 + .5 * sin((t - 3.3) * 5 - PI / 2);
      return { P: stand(ch, 'front', -1, { hands: [at(L, -20, 40 + 140 * pull), at(L, 20, 40 + 140 * pull)], face: 'strain', blink: 'closed' }, 70 * pull) }; }
    const hug = tk([[5.1, 0], [5.5, 1, 'out']], t), S = theirs(c, 'hank', 410, 360);
    if (t < 6.3) return { P: stand(ch, '34', -1, { hands: [{ lx: S[0] + 40, ly: S[1] - 60, over: true, bow: .6 }, { lx: S[0] + 60, ly: S[1] + 60, over: true, bow: .6 }], face: 'heartEyes', head: -14 * hug, rot: -8 * hug, pivot: [0, G] }, 0), shift: [-120 * hug, 0] };
    const S2 = theirs(c, 'hank', 450, 470), poke = tk([[6.4, 0], [6.65, 1, 'out'], [6.95, 0]], t);
    return { P: stand(ch, '34', -1, { hands: [t > 6.95 ? BEHIND(-1) : { lx: -60 + (S2[0] + 120 + 60) * poke, ly: 480 + (S2[1] - 480) * poke, bow: .3 }, REST], face: t < 6.65 ? 'troll' : 'awkward', head: 4, blink: blink(t, 1.3) }, 0), shift: [-120, 0],
      front: FX3.pop(S2[0] + 120, S2[1] - 30, (t - 6.62) / .5, .9, 'pop') }; },

  // ---------- 3. wallpaper (2.2 s): Hank smooths bubble wallpaper on; the lady is unimpressed; Earl pops the leftover roll
  '3:r03_lady': (t, c) => { const { ch } = c;
    if (t < 1.45) return { P: stand(ch, '34', 1, { hands: CROSS, face: t < .8 ? 'sus' : 'disgust', head: 6, blink: blink(t, 1.2) }, breathe(t, 3)) };
    return { P: walk(ch, t - 1.45, { dir: -1, x0: 0, T: .22, S: 64, face: 'disgust' }) }; },
  '3:r03_hank': (t, c) => { const { ch } = c, Wl = pt(c, 'wall', [-40, 220]);
    if (t < 1.0) { const sw = sin(t * 12);
      return { P: stand(ch, 'back', -1, { hands: [at(Wl, -40 + 60 * sw, 120), { lx: 120, ly: 470, bow: .7 }], held: [{ hand: 0, svg: P2.brush(10 + 30 * sw) }], face: 'k:standard' }, 0) }; }
    const ta = tk([[1.0, 0], [1.25, 1, 'back']], t);
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -150 - 80 * ta, ly: 420 - 160 * ta, bow: .3 }, { lx: 150 + 80 * ta, ly: 420 - 160 * ta, bow: .3 }], held: [{ hand: 0, svg: P2.brush(-30) }], face: t > 1.6 ? 'awkward' : 'k:happy', blink: blink(t, 1.4) }, 0),
      front: FX.sparkle(0, 40, .5 * ta, t * 120) }; },
  '3:r03_earl': (t, c) => { const { ch } = c, sq = sin(t * 18);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -150 + 20 * sq, ly: 420, over: true, bow: .5 }, { lx: -10 - 20 * sq, ly: 430, over: true, bow: .5 }], face: t < .7 ? 'troll' : 'delight', head: 8, blink: blink(t, 1.1) }, 0),
      front: P2.sheet(230, 140, clamp((t - .4) / 1.6) * .9)(-80, 500) + FX3.pops(t, [[.45, -150, 380], [.8, -20, 400], [1.1, -110, 330], [1.4, 0, 340], [1.7, -170, 420], [1.95, -60, 360]], .75) }; },

  // ---------- 4. greenhouse (4.77 s): SOLD: 0; wrap the greenhouse; Earl stomps the roof; tomato dies: FLOP #2
  '4:r04_hank': (t, c) => { const { ch } = c, Pl = pt(c, 'plant', [725, 345]), R = pt(c, 'roof', [360, -255]);
    if (t < 1.5) return { P: stand(ch, '34', 1, { rot: 8, hands: UP2(60, 200, 470), face: 'tired', head: 12, blink: blink(t, 1.2) }, 0),
      front: P2.roll(.75, 0)(130, 470) + FX2.label(130, -60, 'SOLD: 0', 70, (t - .35) / .3, '#ffffff', '#c83a3a') };
    if (t < 3.5) return { P: stand(ch, '34', 1, { hands: [REST, at(R, -80, 200)], face: 'k:smirk', head: -10, blink: blink(t, 1.6) }, breathe(t, 3)),
      front: FX.shine(R[0] - 50, R[1] + 200, t) };
    const wilt = tk([[3.55, 0], [4.0, 1, 'in']], t), sign = t > 4.0;
    return { P: stand(ch, '34', 1, { hands: [sign ? { lx: -170, ly: 250, bow: .3 } : REST, { lx: 140, ly: 460, bow: .6 }], held: sign ? [{ hand: 0, svg: P2.board('FLOP #2', -6) }] : [], face: 'deadInside', head: 4 }, 0),
      front: P2.tomato(wilt)(Pl[0] - 120, Pl[1] + 200) }; },
  '4:r04_gardener': (t, c) => { const { ch } = c;
    if (t < 3.75) { const pour = tk([[.4, 0], [.7, 1], [1.6, 1], [1.9, 0]], t);
      return { P: stand(ch, '34', -1, { hands: [{ lx: -140 - 40 * pour, ly: 470 - 60 * pour, bow: .5 }, REST], held: [{ hand: 0, svg: P_.can(-60 * pour) }], face: t > 1.9 ? 'sus' : 'tired', head: t > 1.9 ? -8 : 4, blink: blink(t, 1.9) }, breathe(t, 3)),
        front: pour > .6 ? FX2.drips(-260, 470, t) : '' }; }
    return { P: walk(ch, t - 3.75, { dir: 1, x0: 0, T: .24, S: 58, face: 'disgust' }) }; },
  '4:r04_earl': (t, c) => { const { ch } = c, w = 1.4, ph = (t % w) / w, dir = ph < .5 ? 1 : -1, x = (ph < .5 ? ph * 2 : 2 - ph * 2) * 360 - 180;
    const step = ((t * 2.8) | 0), hop = -40 * abs(sin(t * 2.8 * PI));
    const pops = Array.from({ length: 13 }, (_, i) => [.2 + i * .357, 0, 0]).map(([t0]) => { const xx = ((t0 % w) / w < .5 ? ((t0 % w) / w) * 2 : 2 - ((t0 % w) / w) * 2) * 360 - 180; return [t0, xx, 880, 'POP!']; });
    return { P: stand(ch, '34', dir, { x, hands: [{ lx: x - 170, ly: 300, bow: .3 }, { lx: x + 170, ly: 300, bow: .3 }], face: 'delight', head: 4 * sin(t * 9) }, hop), front: FX3.pops(t, pops, 1.0) }; },

  // ---------- 5. Sealed Air (4.44 s): sign goes up, handshake (Earl pops with the other hand), phone + AIR CAP flyer
  '5:r05_hank': (t, c) => { const { ch } = c, Sg = pt(c, 'sign', [300, -20]);
    let fr = FX2.label(-150, -300, '1960', 100, (t - .3) / .3, '#ffd23a');
    if (t < 1.0) return { P: stand(ch, '34', 1, { hands: [REST, at(Sg, -60, 160 + 15 * sin(t * 20))], face: 'k:happy', head: -14, blink: blink(t, 1.5) }, -10), front: fr };
    if (t < 3.0) { const shake = 25 * sin(t * 22) * (t > 1.2 && t < 2.6);
      return { P: stand(ch, '34', 1, { hands: [REST, { lx: 300, ly: 480 + shake, bow: .4 }], face: 'proud', head: -4, blink: blink(t, 1.8) }, 0), front: fr + FX3.confetti(300, -80, t, (t - 1.9) / 1.2) }; }
    return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 70, ly: 230, over: true, bow: .5 }], held: [{ hand: 1, svg: P2.handset(-15) }], face: 'k:open', viseme: talk(t), blink: blink(t, 1.6) }, 0), front: FX3.confetti(300, -80, t, (t - 1.9) / 1.2) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, H = theirs(c, 'hank', 300, 480);
    if (t < 1.0) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330 + 30 * abs(sin(t * 10)), over: true }, { lx: 60, ly: 330 + 30 * abs(sin(t * 10 + 1)), over: true }], face: 'delight', blink: blink(t, 1.3) }, jump(t, .2, .4, 60)) };
    if (t < 3.0) { const shake = 25 * sin(t * 22) * (t > 1.2 && t < 2.6), sq = (t * 3) % 1;
      return { P: stand(ch, '34', -1, { hands: [{ lx: H[0] + 20, ly: H[1] + shake, bow: .4 }, { lx: 120, ly: 420, over: true, bow: .5 }], face: t > 1.5 ? 'troll' : 'proud', head: 4, blink: blink(t, 1.5) }, 0),
        front: P2.sheet(150, 110, clamp((t - 1.3) / 1.6) * .8)(160, 470) + FX3.pops(t, [[1.45, 160, 350], [1.85, 120, 340], [2.25, 190, 330], [2.65, 140, 345]], .7) }; }
    const wv = sin(t * 14);
    return { P: stand(ch, 'front', -1, { hands: [{ lx: -150 + 40 * wv, ly: 140, bow: .3 }, REST], held: [{ hand: 0, svg: P2.flyer('AIR CAP!', 12 * wv) }], face: 'delight', blink: blink(t, 1.2) }, jump(t, 3.3, .35, 50)) }; },

  // ---------- 6. sawdust & newspaper -> CRASH; then wrap the IBM 1401; Earl pops it, Hank slaps his hand
  '6:r06_mover': (t, c) => { const { ch } = c, Cr = pt(c, 'crate', [-233, 520]);
    if (t < 1.1) { const put = tk([[.2, 0], [.9, 1, 'io']], t), V = lerpP([120, 380], [Cr[0], Cr[1] - 30], put);
      return { P: stand(ch, '34', -1, { rot: -10 * put, hands: [{ lx: V[0] - 50, ly: V[1] - 60, bow: .4 }, { lx: V[0] + 50, ly: V[1] - 60, bow: .4 }], face: 'k:standard', head: 8, blink: blink(t, 1.6) }, 0),
        front: P2.vase(0)(V[0], V[1]) }; }
    if (t < 2.7) return { P: stand(ch, '34', -1, { rot: -8, hands: [at(Cr, 40, -160), { lx: -60, ly: 300, over: true, bow: .4 }], held: [{ hand: 0, svg: P2.sack(-110) }], face: t > 2.2 ? 'sick' : 'k:standard', head: t > 2.2 ? -10 : 6, blink: blink(t, 1.3) }, 0),
      front: FX.grains(Cr[0] - 20, Cr[1] - 150, t) + FX.grains(Cr[0] + 20, Cr[1] - 150, t + .3) };
    if (t < 3.2) { const ach = tk([[2.7, 0], [2.85, 1, 'out'], [3.1, .5]], t);
      return { P: stand(ch, '34', -1, { rot: 14 * ach, pivot: [0, G], hands: [{ lx: -70, ly: 300, over: true }, REST], face: 'scream', blink: 'closed' }, 0), front: FX2.bang(60, 120, 'ACHOO!', (t - 2.75) / .45, 64) }; }
    const sh = tk([[3.3, 0], [3.55, 1, 'out'], [4.1, 0]], t);
    if (t < 4.2) return { P: stand(ch, 'front', 1, { hands: shrug(sh), face: 'awkward', head: 6 }, 0), front: FX3.shards(Cr[0] + 60, Cr[1] - 40, (t - 2.95) / .5) + FX3.pop(Cr[0] + 200, Cr[1] - 200, (t - 2.95) / .6, 1.4, 'CRASH!', '#ff8a3a') };
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 120, ly: 440, bow: .6 }], face: t > 6.3 ? 'jawdrop' : 'sus', head: -6, blink: blink(t, 2.1) }, breathe(t, 3)) }; },
  '6:r06_hank': (t, c) => { const { ch } = c, I = pt(c, 'ibm', [353, 333]), IT = pt(c, 'ibm_top', [330, 220]);
    if (t < 3.0) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 360, over: true, bow: .5 }, REST], face: t > 2.0 ? 'sus' : 'k:standard', head: 6, blink: blink(t, 1.9) }, breathe(t, 3)) };
    if (t < 4.05) return { P: stand(ch, '34', -1, { hands: [facepalm, REST], face: 'deadInside', head: 10 }, 0) };
    const cover = tk([[4.6, 0], [6.4, 1, 'io']], t), wrapH = 40 + 420 * cover, sw = sin(t * 9);
    let fr = `<rect x="${I[0] - 200}" y="${IT[1] - 30}" width="400" height="${wrapH}" rx="16" fill="${BUBF}" fill-opacity=".8" stroke="${INK}" stroke-width="7"/>` + `<g transform="translate(${I[0]},${IT[1] - 30 + wrapH})">${bubGrid(380, wrapH - 10, t > 7.3 ? .03 : 0)}</g>`;
    if (t > 6.6) fr += P2.bow(.9 * ease.out(clamp((t - 6.6) / .3)))(I[0], IT[1] + 40);
    if (t < 6.6) return { P: stand(ch, '34', 1, { hands: [at(I, -170, -100 + wrapH * .6 + 30 * sw), at(I, 170, -100 + wrapH * .6 - 30 * sw)], face: t < 4.6 ? 'starstruck' : 'strain', head: -6, blink: blink(t, 1.5) }, 0), front: fr };
    const slap = tk([[7.55, 0], [7.75, 1, 'out'], [8.1, .6]], t);
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 260 + 120 * slap, ly: 420 - 140 * slap + 120 * (1 - slap), bow: .3 }], face: t > 7.4 ? 'rage' : 'proud', head: t > 7.4 ? 8 : -6, blink: blink(t, 1.8) }, 0),
      front: fr + (t > 7.7 ? FX2.bang(I[0] + 240, IT[1] + 60, 'SLAP!', (t - 7.7) / .5, 60, '#ffe08a') : '') }; },
  '6:r06_earl': (t, c) => { const { ch } = c, I = pt(c, 'ibm', [-504, 383]), Ro = pt(c, 'roll', [759, 857]);
    if (t < 4.1) { const k = t > 3.0 && t < 3.6;
      return { P: stand(ch, '34', -1, { hands: [k ? { lx: -40, ly: 300, over: true } : { lx: -110, ly: 470, bow: .6 }, REST], face: k ? 'jawdrop' : 'k:standard', head: 4, blink: blink(t, 1.7) }, breathe(t, 3, 2.4, .4)) }; }
    if (t < 6.6) { const pull = (t - 4.1) * 1.6, ex = -150 - 60 * sin(pull * 2);
      return { P: stand(ch, '34', -1, { rot: -6, hands: [{ lx: ex, ly: 470, bow: .5 }, { lx: ex + 70, ly: 500, bow: .5 }], face: 'delight', head: 6, blink: blink(t, 1.3) }, 0),
        front: `<rect x="${I[0] + 200}" y="${430}" width="${ex + 60 - I[0] - 200}" height="120" fill="${BUBF}" fill-opacity=".85" stroke="${INK}" stroke-width="6"/>` + `<g transform="translate(${(I[0] + 260 + ex) / 2},550)">${bubGrid(Math.max(40, ex - I[0] - 210), 110)}</g>` }; }
    const step = tk([[6.6, 0], [7.1, 1, 'io']], t), poke = tk([[7.1, 0], [7.4, 1, 'out']], t), hit = t > 7.75;
    return { P: stand(ch, '34', -1, { hands: [hit ? { lx: -30, ly: 340, over: true } : { lx: -130 - 90 * poke, ly: 420 - 40 * poke, bow: .3 }, REST], face: hit ? 'wail' : 'troll', head: hit ? 10 : -4 }, hit ? jump(t, 7.75, .3, 60) : 0), shift: [-260 * step, 0],
      front: FX3.pop(-220, 360, (t - 7.35) / .45, .8, 'pop') }; },
};

const ACT2 = {
  // ---------- 7. delivery (4.04 s): the buyer peels the wrap: safe! lights blink; handshake; Earl hugs his sheet, pops
  '7:r07_buyer': (t, c) => { const { ch } = c, I = pt(c, 'ibm', [493, 363]), Wr = pt(c, 'wrap', [591, 607]);
    let fr = t > 1.3 ? FX3.lights(I[0], I[1] - 20, t, 170, 70) + FX2.stars(I[0], I[1] - 200, t) : '';
    if (t < 1.3) { const tug = tk([[.1, 0], [.5, 1, 'out'], [.8, .6], [1.1, 1]], t);
      return { P: stand(ch, '34', 1, { rot: 8 * tug, hands: [at(Wr, -60, -40 + 120 * tug), at(Wr, 40, -50 + 120 * tug)], face: 'strain', head: 8, blink: blink(t, 1.2) }, 0), front: fr }; }
    if (t < 2.3) return { P: stand(ch, 'front', 1, { hands: [{ lx: -120, ly: 260, bow: .3 }, { lx: 120, ly: 260, bow: .3 }], face: 'starstruck', head: -6 }, jump(t, 1.35, .4, 70)), front: fr };
    const sh = 25 * sin(t * 22) * (t > 2.6 && t < 3.6);
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 330, ly: 470 + sh, bow: .4 }], face: 'k:happy', head: -2, blink: blink(t, 1.7) }, 0), front: fr }; },
  '7:r07_hank': (t, c) => { const { ch } = c, B = theirs(c, 'buyer', 330, 470), xt = Math.min(0, B[0] + 300), Sp = abs(xt) * .24 / .95;
    if (t < 1.3) return { P: stand(ch, '34', -1, { hands: [{ lx: -80, ly: 330, over: true, bow: .5 }, REST], face: 'sus', head: 6, blink: blink(t, 1.5) }, breathe(t, 3)) };
    if (t < 2.25) return { P: walk(ch, t - 1.3, { dir: -1, x0: 0, T: .24, S: Sp, face: 'proud' }) };
    const sh = 25 * sin(t * 22) * (t > 2.6 && t < 3.6);
    return { P: stand(ch, '34', -1, { x: xt, hands: [{ lx: B[0], ly: B[1] + sh, bow: .4 }, REST], face: 'proud', head: -4, blink: blink(t, 1.9) }, 0) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, sq = sin(t * 3);
    const pop = t > 3.15, H = pop ? [{ lx: -90, ly: 380, over: true, bow: .5 }, { lx: 60, ly: 360, over: true, bow: .5 }] : UP2(-150, 150, 360 + 10 * sq);
    return { P: stand(ch, 'front', 1, { hands: H, face: t < 1.4 ? 'k:happy' : pop ? 'delight' : 'heartEyes', head: 8 * sq, rot: 4 * sq, blink: blink(t, 1.4) }, 0),
      front: P2.sheet(260, 170, pop ? .05 : 0, 4 * sq)(0, 500) + FX3.pop(-60, 340, (t - 3.15) / .5, .9) + (t > 1.4 && t < 3.1 ? FX.sparkle(140, 220, .4 + .2 * sin(t * 8), t * 100) : '') }; },

  // ---------- 8. best part (6.5 s): office stress -> one pop -> calm -> 1992 STUDY: CALMER -> the whole office pops, one falls asleep
  '8:r08_office1': (t, c) => { const { ch } = c;
    if (t < 1.75) { const r = sin(t * 26);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 120 + 30 * r, ly: 460, over: true, bow: .5 }, { lx: 180 - 30 * r, ly: 460, over: true, bow: .5 }], face: 'tired', head: 10, blink: blink(t, .9) }, 0), front: FX3.papers(200, 200, t, 3, 400) }; }
    if (t < 4.6) { const sq = (t * 2.4) % 1;
      return { P: stand(ch, 'front', 1, { hands: UP2(-120, 120, 380), face: t > 3.0 ? 'delight' : 'k:happy', blink: blink(t, 1.4) }, 0),
        front: P2.sheet(220, 140, clamp((t - 3.4) / 3) * .8)(0, 470) + FX3.pops(t, [[3.6, -60, 340], [4.0, 60, 330], [4.4, -10, 350]], .8) }; }
    return { P: stand(ch, 'front', 1, { rot: -10, pivot: [0, G], hands: [REST, REST], face: 'k:standard', blink: 'closed', head: 14 }, 0), front: P2.sheet(220, 140, .8, -20)(-40, 620) + FX3.zzz(60, 100, t) }; },
  '8:r08_office2': (t, c) => { const { ch } = c;
    if (t < 1.75) return { P: walk(ch, t, { dir: -1, x0: 300, T: .18, S: 60, face: 'terrified', hands: [{ lx: -120, ly: 260, bow: .3 }, { lx: 160, ly: 300, bow: .3 }] }), front: FX3.papers(0, 150, t + .5, 3, 400) };
    const x = walkX(1.75, { dir: -1, x0: 300, T: .18, S: 60 }), sq = (t * 3) % 1;
    return { P: stand(ch, 'front', 1, { x, hands: UP2(x - 120, x + 120, 380), face: t > 3.3 ? 'delight' : 'k:happy', blink: blink(t, 1.6) }, jump(t, 5.2, .4, 60)),
      front: P2.sheet(220, 140, clamp((t - 3.0) / 3) * .8)(x, 470) + FX3.pops(t, [[3.3, x - 60, 330], [3.75, x + 50, 340], [4.2, x, 320], [4.7, x - 40, 345], [5.2, x + 60, 330], [5.7, x - 20, 340]], .8) }; },
  '8:r08_hank': (t, c) => { const { ch } = c;
    if (t < 1.79) { const r = sin(t * 30);
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -60, ly: 180, over: true, bow: .4 }, { lx: 60, ly: 180, over: true, bow: .4 }], face: 'tired', head: 4 * r, blink: blink(t, .8) }, 0), front: FX3.papers(0, 120, t, 6, 800) + FX.sweat(80, 160, t) }; }
    const calm = tk([[1.85, 0], [2.4, 1, 'out']], t), lbl = FX2.label(0, -330, '1992 STUDY:', 64, (t - 2.66) / .3, '#ffffff') + FX2.label(0, -200, 'CALMER', 80, (t - 2.95) / .3, '#7ad84a', '#ffffff');
    const pops = [[1.8, -20, 360]].concat(t > 3.6 ? Array.from({ length: 9 }, (_, i) => [3.7 + i * .3, -90 + (i * 53) % 180, 330 + (i * 37) % 60]) : []);
    return { P: stand(ch, 'front', 1, { hands: UP2(-130, 130, 400), face: t < 2.2 ? 'k:open' : t < 3.6 ? 'k:happy' : 'delight', head: -4 * calm, blink: t > 2.2 && t < 3.6 ? 'half' : blink(t, 1.6) }, breathe(t, 5, 3) * calm),
      front: P2.sheet(240, 150, clamp((t - 3.6) / 2.6) * .85 + .02)(0, 480) + FX3.pops(t, pops, .85) + lbl }; },
  '8:r08_earl': (t, c) => { const { ch } = c;
    if (t < 1.79) return { P: stand(ch, '34', -1, { hands: [{ lx: -140, ly: 300 - 80 * abs(sin(t * 9)), bow: .3 }, REST], face: 'terrified', head: 6, blink: blink(t, .9) }, 0), front: FX3.papers(-100, 100, t + .3, 3, 400) };
    const sq = sin(t * 8);
    return { P: stand(ch, 'front', -1, { hands: UP2(-130, 130, 400 + 10 * sq), face: t < 3.3 ? 'k:happy' : 'delight', blink: blink(t, 1.3) }, jump(t, 4.5, .35, 50) + jump(t, 5.6, .35, 50)),
      front: P2.sheet(240, 150, clamp((t - 2.0) / 4) * .85)(0, 480) + FX3.pops(t, Array.from({ length: 10 }, (_, i) => [2.1 + i * .42, -80 + (i * 71) % 170, 330 + (i * 29) % 50]), .85) }; },

  // ---------- 9. 2015 (3.62 s): Hank pumps up iBubble; Earl presses, strains, jumps: no pop. Wail.
  '9:r09_hank_mod': (t, c) => { const { ch } = c, pu = .5 + .5 * sin(t * 9);
    let fr = FX2.label(320, -280, '2015', 100, (t - .3) / .3, '#ffd23a');
    if (t < 2.1) return { P: stand(ch, '34', 1, { hands: [{ lx: 140, ly: 510 + 80 * (1 - pu), bow: .5 }, { lx: 220, ly: 510 + 80 * (1 - pu), bow: .5 }], face: 'k:happy', head: 10, blink: blink(t, 1.5) }, 0),
      front: fr + P2.pump(pu)(180, 1000) };
    const s = tk([[2.2, 0], [2.5, 1, 'out']], t);
    return { P: stand(ch, 'front', 1, { hands: shrug(s), face: t > 3.0 ? 'awkward' : 'confused', blink: blink(t, 1.4) }, 0), front: fr + P2.pump(0)(240, 1000) }; },
  '9:r09_earl_mod': (t, c) => { const { ch } = c, S = pt(c, 'sheet', [113, 892]);
    if (t < 1.0) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330 + 20 * sin(t * 30), over: true }, { lx: 30, ly: 330 + 20 * sin(t * 30 + 2), over: true }], face: 'troll', head: -6, blink: blink(t, 1.1) }, 0) };
    if (t < 2.0) { const pr = abs(sin((t - 1) * 7));
      return { P: stand(ch, 'front', -1, { rot: 0, hands: [{ lx: -80, ly: 620 + 60 * pr, bow: .4 }, { lx: 80, ly: 620 + 60 * pr, bow: .4 }], face: 'strain', head: 12 }, 60 + 40 * pr), front: FX2.bang(0, 120, '...', (t - 1.3) / .6, 60) }; }
    if (t < 3.0) { const b = (t - 2.0) / .5, hop = -260 * abs(sin(PI * b));
      return { P: stand(ch, 'front', -1, { hands: [{ lx: -200, ly: 100, bow: .3 }, { lx: 200, ly: 100, bow: .3 }], face: hop < -150 ? 'scream' : 'strain' }, hop), front: FX2.bang(160, 0, 'BOING', ((t - 2.0) % .5) / .45, 56) }; }
    return { P: stand(ch, 'front', -1, { rot: 12 * sin(t * 18), pivot: [0, G], hands: [{ lx: -120, ly: 150, bow: .3 }, { lx: 120, ly: 150, bow: .3 }], face: 'wail' }, 80), front: FX3.tears(0, 220, t) }; },

  // ---------- 10. panic & the promise (3.57 s): WON'T POP?! / SAVE THE POP -> CLASSIC IS STAYING -> Earl hugs the classic roll
  '10:r10_hank_mod': (t, c) => { const { ch } = c, flip = t > 1.19, give = tk([[2.75, 0], [3.1, 1, 'out']], t), E = theirs(c, 'earl_mod', 0, 470);
    if (t < 2.75) return { P: stand(ch, 'front', 1, { hands: UP2(-210, 210, 430), face: flip ? 'proud' : 'jawdrop', head: flip ? -4 : 6, blink: blink(t, 1.7) }, flip ? 0 : jump(t, .3, .3, 40)),
      front: P_.paper(flip ? 'CLASSIC|IS STAYING' : "BUBBLE WRAP|WON'T POP?!", 1.45, 0)(0, 620) };
    const R = lerpP([200, 420], [E[0] + 160, 420], give);
    return { P: stand(ch, '34', -1, { hands: [{ lx: R[0] + 60, ly: 440, bow: .4 }, REST], face: 'k:smirk', head: -4 }, 0), front: give < 1 ? P2.roll(.8)(R[0], R[1]) : '' }; },
  '10:r10_earl_mod': (t, c) => { const { ch } = c, pm = abs(sin(t * 7));
    if (t < 1.25) return { P: stand(ch, 'front', 1, { hands: [{ lx: -40, ly: 200 - 60 * pm, bow: .3 }, { lx: 60, ly: 200 - 60 * pm, bow: .3 }], held: [{ hand: 1, svg: P_.sign('SAVE THE|POP!', 0) }], face: 'rage', blink: blink(t, 1.3) }, -20 * pm) };
    if (t < 3.05) return { P: stand(ch, 'front', 1, { hands: [{ lx: -60, ly: 300, over: true }, { lx: 60, ly: 300, over: true }], face: 'puppy', head: 6 * sin(t * 4) }, 0), front: FX3.tears(0, 200, t) };
    return { P: stand(ch, '34', 1, { rot: 8 * sin(t * 6), pivot: [0, G], hands: UP2(-40, 200, 440), face: 'delight' }, 0), front: P2.roll(.8)(160, 440) + FX.sparkle(260, 200, .5, t * 120) }; },

  // ---------- 11. Bubble Wrap Appreciation Day (6.85 s): banner, calendar, Earl runs onto the giant sheet: POP POP POP, confetti
  '11:r11_hank_mod': (t, c) => { const { ch } = c, B = pt(c, 'banner', [640, -230]);
    if (t < 3.0) return { P: stand(ch, '34', 1, { hands: [REST, at(B, -320, 300)], face: 'proud', head: -12, blink: blink(t, 1.7) }, breathe(t, 3)),
      front: FX3.calendar(170, -170, (t - 3.05) / .35, .9) };
    if (t < 5.6) { const cl = abs(sin(t * 10));
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -30 - 70 * cl, ly: 330, over: true, bow: .4 }, { lx: 30 + 70 * cl, ly: 330, over: true, bow: .4 }], face: 'k:happy', blink: blink(t, 1.5) }, 0),
        front: FX3.calendar(170, -170, (t - 3.05) / .35, .9) + FX3.confetti(500, -300, t, (t - 4.0) / 2) }; }
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -220, ly: 80, bow: .3 }, { lx: 220, ly: 80, bow: .3 }], face: 'delight' }, jump(t, 5.7, .45, 90)), front: FX3.confetti(500, -300, t, (t - 4.0) / 2) }; },
  '11:r11_earl_mod': (t, c) => { const { ch } = c, S = pt(c, 'sheet', [-358, 840]);
    if (t < 3.3) return { P: stand(ch, '34', -1, { hands: [{ lx: -200, ly: 120 + 60 * sin(t * 12), bow: .3 }, { lx: 120, ly: 200, bow: .3 }], face: 'delight', blink: blink(t, 1.3) }, jump(t, .5, .4, 70) + jump(t, 1.6, .4, 70) + jump(t, 2.7, .4, 70)) };
    if (t < 3.9) return { P: walk(ch, t - 3.3, { dir: -1, x0: 0, T: .16, S: 70, face: 'delight', lean: 8, swing: .8 }) };
    const x = walkX(.6, { dir: -1, T: .16, S: 70 }), b = ((t - 3.9) % .5) / .5, hop = -220 * sin(PI * b), n = Math.floor((t - 3.9) / .5);
    const pops = Array.from({ length: 6 }, (_, i) => [3.9 + i * .5 + .48, x + ((i * 97) % 200) - 100, 960, 'POP!']).concat(Array.from({ length: 6 }, (_, i) => [4.0 + i * .5 + .48, x + ((i * 61) % 260) - 30, 900, 'POP!']));
    return { P: stand(ch, 'front', -1, { x, hands: [{ lx: x - 220, ly: 80, bow: .3 }, { lx: x + 220, ly: 80, bow: .3 }], face: 'delight', head: 6 * sin(t * 9) }, t < 6.4 ? hop : 0), front: FX3.pops(t, pops, 1.1) + FX3.confetti(x, -200, t, (t - 4.2) / 2.2) }; },
};

export const ACT = { ...ACT1, ...ACT2 };
