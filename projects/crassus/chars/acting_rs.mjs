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

// ---------------------------------------------------------------- THOUGHTS: thought bubbles, cat, storm props
const NOTE = (x, y, t, i = 0, s = 1) => { const ph = (t * .8 + i * .33) % 1; return `<text x="${x + 40 * sin(t * 4 + i * 2)}" y="${y - ph * 200 * s}" font-size="${80 * s}" font-family="DejaVu Sans" font-weight="900" fill="#ffffff" stroke="${INK}" stroke-width="6" paint-order="stroke" opacity="${1 - ph}">${i % 2 ? '♫' : '♪'}</text>`; };
const FX4 = {
  // cloud thought bubble: (hx, hy) = point above the thinker's head, u = appear (0..1 pops in; > 1 stays), fade 0..1
  think: (hx, hy, text, u, o = {}) => {
    if (u <= 0) return ''; const { side = 1, lift = 0, size = 96, col = '#ffffff', tcol = INK, fade = 0, t = 0, s = 1, wob = 1, notail = 0 } = o;
    const lines = String(text).split('|'), n = Math.max(...lines.map(l => l.length)), bw = Math.max(170, n * size * .64 + 110), bh = lines.length * size * 1.12 + 70;
    const k = s * (u < 1 ? (u < .6 ? 1.18 * ease.out(u / .6) : 1.18 - .18 * ease.io((u - .6) / .4)) : 1) * (1 + .02 * wob * sin(t * 5));
    const cx = hx + side * Math.max(0, bw / 2 - 160), cy = hy - 150 - bh / 2 - lift;
    const bumps = []; const nb = Math.max(4, Math.round(bw / 120));
    for (let i = 0; i < nb; i++) { const xx = -bw / 2 + (i + .5) * bw / nb; bumps.push([xx, -bh / 2, bh * .42], [xx + bw / nb * .5 * (i < nb - 1), bh / 2, bh * .38]); }
    bumps.push([-bw / 2, 0, bh * .5], [bw / 2, 0, bh * .5]);
    const shp = (str, fill) => `<rect x="${-bw / 2}" y="${-bh / 2}" width="${bw}" height="${bh}" rx="${bh / 2}" fill="${fill}" ${str}/>` + bumps.map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${fill}" ${str}/>`).join('');
    const tail = [0, 1, 2].map(i => { const q = (i + 1) / 4, x = hx + (cx - hx) * q * .7, y = hy - (hy - (cy + bh / 2)) * q; return `<circle cx="${x}" cy="${y}" r="${(16 + 10 * i) * s}" fill="${col}" stroke="${INK}" stroke-width="7"/>`; }).join('');
    const tx = lines.map((l, i) => `<text x="0" y="${(i - (lines.length - 1) / 2) * size * 1.1 + size * .36}" font-size="${size}" font-family="DejaVu Sans" font-weight="900" text-anchor="middle" fill="${tcol}">${l}</text>`).join('');
    return `<g opacity="${1 - fade}">${u > .25 && !notail ? tail : ''}<g transform="translate(${cx},${cy}) scale(${k})">${shp(`stroke="${INK}" stroke-width="18"`, INK)}${shp('', col)}${tx}</g></g>`;
  },
  // Earl's head: the mattress jingle, notes floating out
  jingle: (hx, hy, u, t, o = {}) => u <= 0 ? '' : FX4.think(hx, hy, '♪ SLEEPY BOB ♪', u, { col: '#cfe8ff', size: o.size || 92, t, ...o }) + (u > .6 ? [0, 1, 2].map(i => NOTE(hx + (o.side || 1) * (120 + 90 * i) - 160, hy - 260 - (o.lift || 0) - 80, t, i, o.s || 1)).join('') : ''),
  stain: (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-30,-8 Q-34,-34 -6,-30 Q12,-46 26,-24 Q44,-14 30,8 Q36,32 8,28 Q-10,44 -24,24 Q-44,14 -30,-8 Z" fill="#c8402a" stroke="#8a2a1a" stroke-width="3"/><circle cx="40" cy="30" r="6" fill="#c8402a"/><circle cx="-38" cy="-30" r="5" fill="#c8402a"/></g>`,
  frizz: (x, y, s = 1, t = 0) => `<g transform="translate(${x},${y}) scale(${s})">` + Array.from({ length: 22 }, (_, i) => { const a = -PI * .05 - PI * 1.1 * i / 21, r = 215 + 30 * sin(i * 3.7 + t * 30); return `<path d="M${cos(a) * 100},${sin(a) * 100} L${cos(a - .07) * r},${sin(a - .07) * r} L${cos(a + .09) * 140},${sin(a + .09) * 140}" fill="#2a2420" stroke="${INK}" stroke-width="5"/>`; }).join('') + '</g>',
  bolt: (x, y, u, top = -2600) => { if (u <= 0 || u >= 1) return ''; let p = `M${x},${top}`, xx = x; const n = 9;
    for (let i = 1; i <= n; i++) { xx = x + (i < n ? (hash(i + Math.floor(u * 6)) - .5) * 260 : 0); p += ` L${xx},${top + (y - top) * i / n}`; }
    return `<path d="${p}" fill="none" stroke="#9fd8ff" stroke-width="60" opacity=".5" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="#ffffff" stroke-width="22" stroke-linejoin="round"/>`; },
  zap: (x, y, t, s = 1) => Array.from({ length: 6 }, (_, i) => { const a = i * PI / 3 + t * 20; return ln(`M${x + cos(a) * 60 * s},${y + sin(a) * 60 * s} l${cos(a + .5) * 50 * s},${sin(a + .5) * 50 * s} l${cos(a - .4) * 60 * s},${sin(a - .4) * 60 * s}`, 7, '#fff27a'); }).join(''),
  umbrella: (a = 0, flap = 0, inside = 0) => (x, y) => rot(a, x, y, ln('M0,40 L0,-300', 9, '#3a3a40') + `<path d="M-230,${-300 + 40 * flap} Q-200,-470 0,${-480 - 60 * inside} Q200,-470 230,${-300 - 40 * flap} Q170,-330 115,-300 Q60,-335 0,-300 Q-60,-335 -115,-300 Q-170,-330 -230,${-300 + 40 * flap} Z" fill="#e84a5a" stroke="${INK}" stroke-width="8"/>` + ln('M0,40 Q0,80 -30,70', 9, '#3a3a40')),
  torch: (a = 0, on = 1) => (x, y) => (on ? `<path d="M${x},${y} L${x + 900 * cos((a - 20) * PI / 180)},${y + 900 * sin((a - 20) * PI / 180)} L${x + 900 * cos((a + 20) * PI / 180)},${y + 900 * sin((a + 20) * PI / 180)} Z" fill="#fff4a8" opacity=".35"/>` : '') + rot(a, x, y, box(-60, -16, 80, 32, '#3a3a40', 8) + box(18, -22, 30, 44, '#c8c8c8', 6)),
  parcel: (s = 1, a = 0) => (x, y) => rot(a, x, y, `<g transform="scale(${s})">${box(-120, -170, 240, 170, '#c89a5a', 6)}${ln('M-120,-90 L120,-90 M0,-170 L0,0', 10, '#e8d8a8')}${box(-80, -150, 90, 46, '#ffffff', 4)}</g>`),
  bill: (a = 0, s = 1) => (x, y) => rot(a, x, y, `<g transform="scale(${s})">${box(-80, -40, 160, 80, '#8ac87a', 6)}<circle r="24" fill="#d8f0c8" stroke="${INK}" stroke-width="4"/>${txt(-52, -6, '$', 34)}${txt(52, 30, '20', 26)}</g>`),
  kibble: (s = 1, pour = 0, t = 0) => (x, y) => rot(-70 * pour, x, y, `<g transform="scale(${s})">${box(-70, -190, 140, 190, '#e8b23a', 8)}${txt(0, -110, 'MEOW', 34)}${txt(0, -70, 'CHOW', 34)}</g>`) +
    (pour > .7 ? Array.from({ length: 8 }, (_, i) => { const ph = (t * 3 + i / 8) % 1; return `<circle cx="${x - 160 * s + 20 * sin(i * 7)}" cy="${y - 120 * s + ph * 420 * s}" r="${10 * s}" fill="#8a5a2a" stroke="${INK}" stroke-width="3"/>`; }).join('') : ''),
  // orange cat, sitting (pose 0) or crouched eating (pose 1); dir = facing; t drives the tail
  cat: (x, y, s = 1, o = {}) => { const { pose = 0, dir = 1, t = 0, eyes = 'open', blink = false } = o, tail = 30 * sin(t * 3);
    const head = pose ? [dir * 120, -90] : [dir * 30, -260];
    const eye = (ex) => blink ? ln(`M${ex - 14},0 L${ex + 14},0`, 5, INK) : eyes === 'big' ? `<circle cx="${ex}" cy="0" r="20" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="${ex + dir * 4}" cy="2" r="10" fill="${INK}"/>` : `<ellipse cx="${ex}" cy="0" rx="11" ry="15" fill="${INK}"/>`;
    return `<g transform="translate(${x},${y}) scale(${s})">` +
      `<path d="M${-dir * 80},-30 Q${-dir * 200},${-60 + tail} ${-dir * 170},${-220 + tail}" fill="none" stroke="${INK}" stroke-width="44" stroke-linecap="round"/><path d="M${-dir * 80},-30 Q${-dir * 200},${-60 + tail} ${-dir * 170},${-220 + tail}" fill="none" stroke="#f0a040" stroke-width="28" stroke-linecap="round"/>` +
      (pose ? `<ellipse cx="0" cy="-70" rx="140" ry="75" fill="#f0a040" stroke="${INK}" stroke-width="8"/>` : `<path d="M-90,0 Q-110,-160 -20,-200 Q60,-210 90,-150 Q120,-60 90,0 Z" fill="#f0a040" stroke="${INK}" stroke-width="8"/>`) +
      ln(`M${-dir * 30},-110 l${dir * 30},-20 M${dir * 20},-60 l${dir * 30},-20`, 5, '#c87020') +
      `<g transform="translate(${head[0]},${head[1]})"><path d="M-80,-40 L-70,-120 L-25,-75 Z M80,-40 L70,-120 L25,-75 Z" fill="#f0a040" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
      `<ellipse cx="0" cy="0" rx="95" ry="80" fill="#f0a040" stroke="${INK}" stroke-width="8"/><g transform="translate(0,-10)">${eye(-34)}${eye(34)}</g>` +
      `<path d="M-10,24 L10,24 L0,36 Z" fill="#e86a7a"/>${ln('M0,36 Q-16,52 -30,42 M0,36 Q16,52 30,42', 4, INK)}${ln('M-60,26 L-130,16 M-60,36 L-130,44 M60,26 L130,16 M60,36 L130,44', 3, INK)}</g></g>`; },
  bed: (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${box(-90, -40, 180, 40, '#8ab8e8', 8)}${box(-90, -70, 40, 30, '#ffffff', 8)}${ln('M-95,0 L-95,20 M95,0 L95,20', 8, INK)}</g>`,
  lines: (x, y, t, r = 170) => Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4 + .2, k = .5 + .5 * sin(t * 14 + i); return ln(`M${x + cos(a) * r},${y + sin(a) * r} L${x + cos(a) * (r + 50 + 30 * k)},${y + sin(a) * (r + 50 + 30 * k)}`, 7, '#ffffff'); }).join(''),
};
// ---------------------------------------------------------------- WHO INVENTED THE BALL: 2D balls + effects
const BALL = (kind, x, y, r = 60, a = 0, o = {}) => {
  const { sx = 1, sy = 1, lump = 0, t = 0 } = o; let body = '';
  if (kind === 'straw') body = `<circle r="${r}" fill="#dcc07a" stroke="${INK}" stroke-width="7"/>` + [0, 1, 2, 3, 4].map(i => `<path d="M${-r},${-r * .55 + i * r * .28} Q0,${-r * .75 + i * r * .32} ${r},${-r * .55 + i * r * .28}" fill="none" stroke="#b08a40" stroke-width="5"/>`).join('') + ln(`M${-r * .9},${-r * .3} Q0,${r * .2} ${r * .9},${-r * .3} M0,${-r} Q${r * .3},0 0,${r}`, 5, '#6a4a2a') + `<path d="M${r * .8},${-r * .6} l40,-30 M${r * .9},${-r * .2} l50,-6" stroke="#dcc07a" stroke-width="7" stroke-linecap="round"/>`;
  else if (kind === 'rubber') body = `<circle r="${r}" fill="#3a2820" stroke="${INK}" stroke-width="7"/><path d="M${-r * .5},${-r * .45} A${r * .7},${r * .7} 0 0 1 ${r * .25},${-r * .7}" fill="none" stroke="#8a6a58" stroke-width="${r * .14}" stroke-linecap="round"/>`;
  else if (kind === 'foot') body = `<circle r="${r}" fill="#ffffff" stroke="${INK}" stroke-width="7"/>` + [[0, 0, .34], [-.62, -.45, .22], [.62, -.45, .22], [-.55, .62, .22], [.55, .62, .22], [0, -.95, .16]].map(([a_, b_, s]) => `<path d="${Array.from({ length: 5 }, (_, i) => `${i ? 'L' : 'M'}${a_ * r + s * r * cos(i * 1.2566 - PI / 2)},${b_ * r + s * r * sin(i * 1.2566 - PI / 2)}`).join('')} Z" fill="#26262a"/>`).join('');
  else if (kind === 'rugby') body = `<ellipse rx="${r * 1.45}" ry="${r * .9}" fill="#9a5a2e" stroke="${INK}" stroke-width="7"/>` + ln(`M${-r * .5},0 L${r * .5},0`, 6, '#ffffff') + [-.3, -.1, .1, .3].map(k => ln(`M${k * r},${-r * .14} L${k * r},${r * .14}`, 5, '#ffffff')).join('');
  else if (kind === 'egg') body = `<path d="M0,${-r * 1.3} C${r * .95},${-r * 1.3} ${r},${r * .9} 0,${r * .95} C${-r},${r * .9} ${-r * .95},${-r * 1.3} 0,${-r * 1.3} Z" fill="#fff4e2" stroke="${INK}" stroke-width="7"/>`;
  else if (kind === 'bladder') { const n = 14; let p = '';
    for (let i = 0; i <= n; i++) { const th = i * 2 * PI / n, rr = r * (1 + lump * (.22 * sin(th * 3 + 1) + .14 * sin(th * 5)));
      p += `${i ? 'L' : 'M'}${rr * cos(th) * 1.08},${rr * sin(th) * .94} `; }
    body = `<path d="${p}Z" fill="#f2b4a4" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M${-r * .45},${-r * .5} Q${-r * .1},${-r * .75} ${r * .25},${-r * .6}" fill="none" stroke="#ffffff" stroke-width="${r * .12}" stroke-linecap="round" opacity=".7"/>` + ln(`M${r * .95},${r * .1} q30,10 40,40`, 8, '#d8907a'); }
  return `<g transform="translate(${x},${y}) rotate(${a}) scale(${sx},${sy})">${body}</g>`;
};
const FX6 = {
  ball: (kind, r = 60, a = 0, o = {}) => (x, y) => BALL(kind, x, y - r * .4, r, a, o),
  shadow: (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .25}" fill="#000" opacity=".25"/>`,
  arrows: (x, y, R, u, t) => u <= 0 ? '' : Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4, k = Math.min(1, u) * (1 + .08 * sin(t * 9 + i)), r0 = R * .45, r1 = R * (1.15 + .2 * k);
    const ex = x + cos(a) * r1, ey = y + sin(a) * r1;
    return ln(`M${x + cos(a) * r0},${y + sin(a) * r0} L${ex},${ey}`, 9, '#ff5a3a') + `<path d="M${ex + cos(a) * 26},${ey + sin(a) * 26} L${ex + cos(a + 2.3) * 24},${ey + sin(a + 2.3) * 24} L${ex + cos(a - 2.3) * 24},${ey + sin(a - 2.3) * 24} Z" fill="#ff5a3a" stroke="${INK}" stroke-width="5"/>`; }).join(''),
  stars: (x, y, t, n = 4) => Array.from({ length: n }, (_, i) => { const a = t * 5 + i * 2 * PI / n; return FX.sparkle(x + 130 * cos(a), y + 34 * sin(a), .32, t * 200); }).join(''),
  bump: (x, y, u) => u <= 0 ? '' : `<ellipse cx="${x}" cy="${y}" rx="${30 * Math.min(1, u)}" ry="${24 * Math.min(1, u)}" fill="#ff9a8a" stroke="${INK}" stroke-width="5"/>`,
  word: (x, y, s, u, size = 110, col = '#ffd23a', a = -8) => u <= 0 ? '' : `<g transform="translate(${x},${y}) rotate(${a}) scale(${ease.back(Math.min(1, u))})">${txt(0, 0, s, size, col)}</g>`,
  puff: (x, y, t) => [0, 1, 2].map(i => { const ph = (t * 2 + i / 3) % 1; return `<circle cx="${x + 60 * ph + 10 * i}" cy="${y - 20 * ph}" r="${10 + 16 * ph}" fill="#ffffff" opacity="${.7 * (1 - ph)}" stroke="${INK}" stroke-width="3"/>`; }).join(''),
  cheeks: (x, y, u) => u <= 0 ? '' : `<ellipse cx="${x - 70}" cy="${y}" rx="${34 + 20 * u}" ry="${30 + 16 * u}" fill="#ff6a5a" opacity="${.6 * u}"/><ellipse cx="${x + 70}" cy="${y}" rx="${34 + 20 * u}" ry="${30 + 16 * u}" fill="#ff6a5a" opacity="${.6 * u}"/>`,
  zzz: (x, y, t) => [0, 1, 2].map(i => { const ph = (t * .6 + i / 3) % 1; return `<g opacity="${1 - ph}">${txt(x + 60 * ph + 30 * i, y - 150 * ph, 'z', 50 + 20 * i, '#ffffff')}</g>`; }).join(''),
  hose: (x1, y1, x2, y2) => ln(`M${x1},${y1} Q${(x1 + x2) / 2},${Math.max(y1, y2) + 120} ${x2},${y2}`, 14, '#3a2820'),
};
// ---------------------------------------------------------------- WHO INVENTED MONEY: the cow + money props
// cow side view at (x, gy) facing dir; o: t, walk (0/1), head (0 up .. 1 grazing), moo (0..1 mouth), chew, munch (svg in mouth), blink
const COW = (x, gy, dir = 1, o = {}) => {
  const { t = 0, walk = 0, head = 0, moo = 0, chew = 1, munch = '', eyes = 'open', s = 1 } = o, bob = walk ? -10 * abs(sin(t * 7)) : 0;
  const leg = (lx, ph, back) => { const a = walk ? 22 * sin(t * 7 + ph) : 0;
    return `<g transform="rotate(${a},${lx},-330)"><path d="M${lx - 34},-360 L${lx - 28},-40 Q${lx},-26 ${lx + 28},-40 L${lx + 34},-360 Z" fill="${back ? '#e6e0d6' : '#f6f2ea'}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` +
      `<path d="M${lx - 32},-46 L${lx - 34},0 L${lx + 34},0 L${lx + 32},-46 Z" fill="#3a3034" stroke="${INK}" stroke-width="8"/></g>`; };
  const tail = 40 * sin(t * 2.6), hr = 34 * head;
  const jaw = moo > 0 ? 34 * moo : (chew ? 8 * abs(sin(t * 9)) : 0);
  const headG = `<g transform="rotate(${hr},340,-560)">` +
    `<path d="M380,-712 Q360,-790 300,-790 M470,-712 Q500,-790 560,-780" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="M380,-712 Q360,-790 300,-790 M470,-712 Q500,-790 560,-780" fill="none" stroke="#efe4c8" stroke-width="16" stroke-linecap="round"/>` +
    `<ellipse cx="330" cy="-660" rx="70" ry="34" transform="rotate(-25,330,-660)" fill="#f6f2ea" stroke="${INK}" stroke-width="9"/>` +
    `<path d="M350,-720 Q440,-760 520,-700 L580,-560 Q560,-470 450,-480 Q360,-490 340,-560 Z" fill="#f6f2ea" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>` +
    `<path d="M400,-735 Q450,-700 430,-640 Q395,-660 380,-720 Z" fill="#2a2426"/>` +
    `<path d="M470,${-540 + jaw * .3} Q520,${-460 + jaw} 590,${-520 + jaw * .4}" fill="#f2a8a0" stroke="${INK}" stroke-width="9"/>` +
    `<ellipse cx="545" cy="-555" rx="85" ry="62" fill="#f2a8a0" stroke="${INK}" stroke-width="10"/><ellipse cx="530" cy="-560" rx="11" ry="16" fill="${INK}"/><ellipse cx="580" cy="-562" rx="11" ry="16" fill="${INK}"/>` +
    (moo > 0 ? `<ellipse cx="555" cy="${-500 + jaw * .5}" rx="${30 + 10 * moo}" ry="${10 + 26 * moo}" fill="#5a1a22" stroke="${INK}" stroke-width="6"/>` : '') +
    (eyes === 'closed' ? ln('M440,-645 q20,12 40,0', 5, INK) : eyes === 'happy' ? ln('M440,-640 q20,-18 40,0', 5, INK) : `<circle cx="460" cy="-648" r="22" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="467" cy="-645" r="11" fill="${INK}"/>`) +
    munch + `</g>`;
  return `<g transform="translate(${x},${gy + bob}) scale(${dir * s},${s})">` + leg(-260, 2.2, 1) + leg(240, 0, 1) +
    `<path d="M-370,-600 Q${-430 + tail * .4},-470 ${-410 + tail},-360" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M-370,-600 Q${-430 + tail * .4},-470 ${-410 + tail},-360" fill="none" stroke="#f6f2ea" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M${-410 + tail},-370 l-24,50 l30,-10 l20,30 l10,-50 Z" fill="#2a2426"/>` +
    `<path d="M-390,-560 Q-400,-690 -260,-690 L260,-700 Q380,-700 380,-560 L370,-380 Q360,-300 250,-300 L-300,-300 Q-390,-300 -390,-400 Z" fill="#f6f2ea" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>` +
    `<path d="M-300,-680 Q-180,-700 -170,-600 Q-200,-520 -290,-540 Q-360,-580 -300,-680 Z M40,-690 Q170,-700 190,-610 Q150,-520 60,-560 Q0,-620 40,-690 Z M-60,-420 Q20,-470 70,-400 Q40,-330 -30,-340 Q-90,-370 -60,-420 Z" fill="#2a2426"/>` +
    `<ellipse cx="-110" cy="-300" rx="80" ry="44" fill="#f2a8a0" stroke="${INK}" stroke-width="8"/>` + [-150, -110, -70].map(u => `<path d="M${u - 8},-262 L${u},-230 L${u + 8},-262" fill="#f2a8a0" stroke="${INK}" stroke-width="5"/>`).join('') +
    leg(-200, 5.3, 0) + leg(300, 3.1, 0) +
    `<path d="M300,-640 Q340,-520 320,-450" fill="none" stroke="#c83a2a" stroke-width="18"/><path d="M300,-480 L340,-480 L350,-420 L290,-420 Z" fill="#f2c230" stroke="${INK}" stroke-width="7"/>` +
    headG + `</g>`;
};
const MP = {   // held money props: (x, y) => svg
  sack: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-90,-40 Q-120,120 -60,150 L60,150 Q120,120 90,-40 Q60,-70 30,-60 L40,-100 L-40,-100 L-30,-60 Q-60,-70 -90,-40 Z" fill="#c8a466" stroke="${INK}" stroke-width="8"/>` + ln('M-36,-72 L36,-72', 8, '#6a4a2a') + `<ellipse cx="0" cy="-110" rx="44" ry="16" fill="#e8c26a" stroke="${INK}" stroke-width="5"/></g>`,
  salt: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">${box(-70, -50, 140, 100, '#f8f8f6', 10)}<path d="M-50,-30 L-20,-40 M10,20 L40,10" stroke="#c8d0d8" stroke-width="5"/></g>`,
  shell: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><ellipse rx="44" ry="30" fill="#fbf3e2" stroke="${INK}" stroke-width="7"/><path d="M-26,0 Q0,-6 26,0" fill="none" stroke="${INK}" stroke-width="5"/>` + [-16, -6, 6, 16].map(u => ln(`M${u},-4 L${u},4`, 2, INK)).join('') + `<ellipse cx="-14" cy="-14" rx="14" ry="6" fill="#ffffff"/></g>`,
  shells: (s = 1) => (x, y) => [[-30, 10, -20], [30, 14, 25], [0, -14, 5], [-8, 30, 60]].map(([dx, dy, a]) => MP.shell(.7 * s, a)(x + dx * s, y + dy * s)).join(''),
  coin: (s = 1, big = 0) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><circle r="46" fill="#f2c230" stroke="${INK}" stroke-width="8"/><circle r="34" fill="none" stroke="#c8962a" stroke-width="5"/>` +
    `<path d="M-18,8 Q-22,-20 4,-22 Q24,-22 22,0 Q20,18 0,20 Q-14,22 -18,8 Z" fill="#e0a82a" stroke="#8a5a1a" stroke-width="4"/><circle cx="8" cy="-6" r="4" fill="#8a5a1a"/>${ln('M-20,-12 l-10,-8 M-22,0 l-12,0 M-20,12 l-10,8', 2, '#8a5a1a')}` + (big ? `<ellipse cx="-16" cy="-20" rx="12" ry="6" fill="#fff6c0"/>` : '') + `</g>`,
  note: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-70, -110, 140, 220, '#f2e6c8', 6)}<rect x="-56" y="-96" width="112" height="192" fill="none" stroke="#3a5a8a" stroke-width="5"/>` +
    `<rect x="-26" y="-80" width="52" height="40" fill="#c83a2a" stroke="${INK}" stroke-width="3"/>` + [-20, 0, 20, 40, 60].map(v => ln(`M-36,${v} L36,${v}`, 4, '#3a3a40')).join('') + `<circle cx="30" cy="80" r="14" fill="none" stroke="#c83a2a" stroke-width="6"/></g>`,
  card: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-80, -50, 160, 100, '#2f6fd0', 12)}${box(-60, -24, 34, 26, '#f2c230', 4)}${ln('M-60,26 L50,26', 4, '#cfe0ff')}</g>`,
  cup: (s = 1, t = 0) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-44,-60 L44,-60 L34,50 L-34,50 Z" fill="#ffffff" stroke="${INK}" stroke-width="8"/>${box(-46, -76, 92, 20, '#3a2a24', 6)}<path d="M-40,-10 L40,-10 L37,20 L-37,20 Z" fill="#7a4a2a"/>` + FX.wisp(0, -90, t) + `</g>`,
  block: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">${box(-70, -40, 140, 70, '#8a5a3a', 8)}${box(-60, 30, 120, 16, '#2a2426', 4)}${ln('M-30,-40 L-30,-80 M30,-40 L30,-80', 12, '#6a4a2a')}</g>`,
};
const FX7 = {
  hearts: (x, y, t, n = 3) => Array.from({ length: n }, (_, i) => { const ph = (t * .7 + i / n) % 1; return `<path transform="translate(${x + 50 * sin(ph * 6 + i)},${y - ph * 260}) scale(${.8 + .4 * ph})" d="M0,20 C-40,-10 -30,-40 0,-24 C30,-40 40,-10 0,20 Z" fill="#ff5a7a" stroke="${INK}" stroke-width="5" opacity="${1 - ph}"/>`; }).join(''),
  nums: (x, y, t, n = 6) => Array.from({ length: n }, (_, i) => { const ph = (t * .5 + i / n) % 1, s = ['1', '0', '$', '1', '0', '$', '01'][i % 7]; return `<g opacity="${(1 - ph) * .95}">${txt(x - 260 + i * 95 + 20 * sin(t + i), y - ph * 380, s, 76, i % 3 === 2 ? '#7ad84a' : '#9fe0ff')}</g>`; }).join(''),
  rope: (x1, y1, x2, y2) => ln(`M${x1},${y1} Q${(x1 + x2) / 2},${Math.max(y1, y2) + 90} ${x2},${y2}`, 8, '#b08a50'),
  beep: (x, y, u) => u <= 0 || u > 1.6 ? '' : FX6.word(x, y, 'BEEP!', u / .25, 90, '#7ad84a', -6),
  car: (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${box(-120, -60, 240, 70, '#e84a4a', 18)}<path d="M-70,-60 L-40,-110 L50,-110 L80,-60 Z" fill="#9fd8ff" stroke="${INK}" stroke-width="7"/><circle cx="-70" cy="14" r="30" fill="#2a2426" stroke="${INK}" stroke-width="5"/><circle cx="70" cy="14" r="30" fill="#2a2426" stroke="${INK}" stroke-width="5"/></g>`,
  scale: (x, y, tip, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${ln('M0,0 L0,-160', 10, '#8a8a90')}<g transform="rotate(${tip},0,-160)">${ln('M-200,-160 L200,-160', 10, '#8a8a90')}${ln('M-200,-160 L-200,-90 M200,-160 L200,-90', 4, INK)}${box(-260, -90, 120, 20, '#8a8a90', 6)}${box(140, -90, 120, 20, '#8a8a90', 6)}</g></g>`,
};
// ---------------------------------------------------------------- WHY DO CATS HAVE WHISKERS: the cat + cat props
const CATPAL = { tabby: { a: '#f2a03c', b: '#c4661e', c: '#fff3dc' }, wild: { a: '#c9b68e', b: '#76624a', c: '#f1e8d2' }, mau: { a: '#bdb6aa', b: '#4e4842', c: '#efe9de' }, tux: { a: '#3a3640', b: '#22202a', c: '#ffffff' } };
// cat at (x, gy) facing dir. o: t, pose sit|walk|run|crouch|pounce, snub 0..1 (nose up, eyes shut), eyes open|wide|half|closed|happy|heart|glow,
// meow 0..1, whisk 0..1 (whiskers light up), pal, collar colour, halo 0..1 (ghost), arch 0..1 (hiss arch), head deg, munch svg (in mouth), s
const CAT = (x, gy, dir = 1, o = {}) => {
  const { t = 0, pose = 'sit', snub = 0, eyes = 'open', meow = 0, whisk = 0, pal = CATPAL.tabby, collar = '', halo = 0, arch = 0, head = 0, munch = '', s = .58, tailLong = 0 } = o, P = pal, W9 = 9;
  const eye = ex => { const e = eyes;
    if (e === 'closed') return `<path d="M${ex - 20},-4 q20,16 40,0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    if (e === 'happy') return `<path d="M${ex - 20},6 q20,-20 40,0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    if (e === 'heart') return `<path transform="translate(${ex},-2) scale(1.15)" d="M0,14 C-26,-6 -20,-26 0,-14 C20,-26 26,-6 0,14 Z" fill="#ff4a6a" stroke="${INK}" stroke-width="4"/>`;
    if (e === 'glow') return `<circle cx="${ex}" cy="0" r="40" fill="#eaff7a" opacity=".28"/><ellipse cx="${ex}" cy="0" rx="22" ry="25" fill="#eaff7a" stroke="#1a1a10" stroke-width="5"/><ellipse cx="${ex}" cy="0" rx="5" ry="19" fill="${INK}"/>`;
    const big = e === 'wide' ? 1.25 : 1, half = e === 'half';
    return `<ellipse cx="${ex}" cy="0" rx="${20 * big}" ry="${23 * big}" fill="#cfe86a" stroke="${INK}" stroke-width="6"/><ellipse cx="${ex + 3}" cy="2" rx="${e === 'wide' ? 11 : 6}" ry="${16 * big}" fill="${INK}"/><circle cx="${ex - 6}" cy="-9" r="5" fill="#fff"/>` +
      (half ? `<path d="M${ex - 24},-28 L${ex + 24},-28 L${ex + 24},-2 L${ex - 24},-2 Z" fill="${P.a}"/><path d="M${ex - 23},-2 L${ex + 23},-2" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>` : ''); };
  const wc = whisk > 0 ? '#ffe14a' : '#ffffff', ww = 4 + 4 * whisk;
  const whiskers = [-1, 0, 1].map(d => { const a = `M72,${40 + d * 6} Q150,${32 + d * 18} 215,${28 + d * 34}`, b = `M14,${40 + d * 6} Q-64,${32 + d * 18} -130,${28 + d * 34}`;
    return [a, b].map(p => `<path d="${p}" fill="none" stroke="${INK}" stroke-width="${ww + 4}" stroke-linecap="round"/><path d="${p}" fill="none" stroke="${wc}" stroke-width="${ww}" stroke-linecap="round"/>`).join(''); }).join('') +
    (whisk > 0 ? `<g opacity="${whisk}">${[-1, 1].map(d => `<circle cx="${d > 0 ? 220 : -135}" cy="${28}" r="${30 + 12 * sin(t * 12)}" fill="none" stroke="#ffe14a" stroke-width="6"/>`).join('')}</g>` : '');
  const headG = (hx, hy, r) => `<g transform="translate(${hx},${hy}) rotate(${r})">` +
    `<path d="M-62,-36 L-60,-130 L2,-74 Z M68,-62 L112,-134 L122,-30 Z" fill="${P.a}" stroke="${INK}" stroke-width="${W9}" stroke-linejoin="round"/><path d="M-50,-52 L-50,-104 L-14,-72 Z M78,-62 L104,-110 L110,-48 Z" fill="#f4a0a8"/>` +
    `<ellipse cx="30" cy="0" rx="106" ry="90" fill="${P.a}" stroke="${INK}" stroke-width="${W9}"/>` +
    `<path d="M10,-86 L14,-58 M34,-90 L34,-60 M58,-86 L52,-58" fill="none" stroke="${P.b}" stroke-width="9" stroke-linecap="round"/>` +
    `<ellipse cx="44" cy="42" rx="50" ry="32" fill="${P.c}"/><g transform="translate(0,-14)">${eye(-2)}${eye(84)}</g>` +
    `<path d="M32,22 L58,22 L45,37 Z" fill="#f47a8a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
    (meow > 0 ? `<ellipse cx="45" cy="${54 + 10 * meow}" rx="${14 + 10 * meow}" ry="${6 + 20 * meow}" fill="#6a1a2a" stroke="${INK}" stroke-width="5"/><path d="M${36 - 4 * meow},${44 + 4 * meow} l5,12 l5,-12 M${46 + 4 * meow},${44 + 4 * meow} l5,12 l5,-12" fill="#fff" stroke="${INK}" stroke-width="2"/>`
      : `<path d="M45,37 L45,47 M27,51 Q36,60 45,47 Q54,60 63,51" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`) +
    munch + whiskers + `</g>`;
  const tw = 22 * sin(t * 2.4);
  const tail = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="46" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${P.a}" stroke-width="30" stroke-linecap="round"/>`;
  const leg = (lx, top, a, back) => `<g transform="rotate(${a},${lx},${top})"><path d="M${lx - 24},${top} L${lx - 22},-14 Q${lx},4 ${lx + 26},-10 L${lx + 24},${top} Z" fill="${back ? P.b : P.a}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><ellipse cx="${lx + 6}" cy="-8" rx="32" ry="16" fill="${back ? P.b : P.c}" stroke="${INK}" stroke-width="7"/></g>`;
  let body = '', hx = 40, hy = -330;
  if (pose === 'sit') {
    const ar = 70 * arch;
    body = tail(tailLong ? `M-100,-24 Q-200,-6 ${-160 - tailLong},-12` : `M-100,-30 Q-230,-20 ${-215 + tw * .3},-160 Q${-205 + tw},-240 ${-165 + tw},-250`) +
      `<path d="M-130,0 Q-170,${-150 - ar} -80,${-245 - ar} Q-20,${-300 - ar} 60,-282 Q122,-250 120,-150 L116,0 Z" fill="${P.a}" stroke="${INK}" stroke-width="${W9}" stroke-linejoin="round"/>` +
      `<path d="M44,-262 Q112,-226 110,-110 L106,-6 L44,-6 Q22,-130 44,-262 Z" fill="${P.c}"/>` +
      `<path d="M-120,-140 q40,-10 60,20 M-100,-200 q40,-10 56,22 M-60,-250 q34,0 44,30" fill="none" stroke="${P.b}" stroke-width="12" stroke-linecap="round"/>` +
      `<ellipse cx="-62" cy="-74" rx="82" ry="72" fill="${P.a}" stroke="${INK}" stroke-width="${W9}"/><path d="M-110,-100 q30,-12 50,10" fill="none" stroke="${P.b}" stroke-width="10" stroke-linecap="round"/>` +
      `<ellipse cx="-30" cy="-10" rx="56" ry="20" fill="${P.c}" stroke="${INK}" stroke-width="7"/>` + leg(56, -160, 0, 0) + leg(98, -160, 0, 0) +
      (collar ? `<path d="M10,-268 Q60,-236 112,-262" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path d="M10,-268 Q60,-236 112,-262" fill="none" stroke="${collar}" stroke-width="16" stroke-linecap="round"/><circle cx="64" cy="-232" r="16" fill="${collar}" stroke="${INK}" stroke-width="5"/>` : '');
  } else {
    const run = pose === 'run' || pose === 'pounce', f = t * (run ? 15 : 8), A = run ? 34 : 20, low = pose === 'crouch' ? 60 : 0, stretch = pose === 'pounce' ? 1.15 : 1;
    const by = -190 + low;
    body = tail(`M-170,${by - 30} Q${-270 + tw * .5},${by - 120} ${-245 + tw},${by - 230 + low}`) +
      leg(-150, by + 40, -A * sin(f + PI), 1) + leg(120, by + 40, A * sin(f), 1) +
      `<path d="M${-205 * stretch},${by + 10} Q${-215 * stretch},${by - 90} -120,${by - 92} L120,${by - 98} Q${220 * stretch},${by - 96} ${210 * stretch},${by + 6} Q190,${by + 74} 100,${by + 72} L-130,${by + 70} Q${-200 * stretch},${by + 70} ${-205 * stretch},${by + 10} Z" fill="${P.a}" stroke="${INK}" stroke-width="${W9}" stroke-linejoin="round"/>` +
      `<path d="M-120,${by + 64} Q0,${by + 10} 140,${by + 64} Z" fill="${P.c}"/>` +
      `<path d="M-120,${by - 88} q20,40 0,70 M-50,${by - 92} q20,40 0,70 M20,${by - 94} q20,40 0,70" fill="none" stroke="${P.b}" stroke-width="12" stroke-linecap="round"/>` +
      leg(-100, by + 40, A * sin(f), 0) + leg(170, by + 40, -A * sin(f + PI), 0) +
      (collar ? `<path d="M170,${by - 96} Q200,${by - 40} 188,${by + 10}" fill="none" stroke="${collar}" stroke-width="16"/>` : '');
    hx = 230 * stretch; hy = by - 110 + (pose === 'crouch' ? 20 : 0);
  }
  const hr = head - 22 * snub + (pose === 'pounce' ? -10 : 0);
  const ghost = halo > 0 ? `<g opacity="${halo}"><ellipse cx="${hx + 30}" cy="${hy - 150}" rx="80" ry="20" fill="none" stroke="${INK}" stroke-width="16"/><ellipse cx="${hx + 30}" cy="${hy - 150}" rx="80" ry="20" fill="none" stroke="#ffd23a" stroke-width="9"/>` +
    `<path d="M-40,-250 Q-180,-420 -300,-330 Q-230,-310 -260,-250 Q-170,-250 -190,-190 Q-110,-210 -40,-200 Z" fill="#ffffff" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/></g>` : '';
  return `<g transform="translate(${x},${gy}) scale(${dir * s},${s})"${halo > 0 ? ` opacity="${.55 + .35 * halo}"` : ''}>` + body + headG(hx, hy, hr) + ghost + `</g>`;
};
// mouse / rat side view running toward dir
const MOUSE = (x, gy, dir = 1, t = 0, s = 1, col = '#a8a4ac', rat = 0) => { const f = t * 22, k = rat ? 1.7 : 1;
  return `<g transform="translate(${x},${gy}) scale(${dir * s * k},${s * k})">` + `<path d="M-46,-24 Q-110,-30 ${-130},${-60 + 12 * sin(f)}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-46,-24 Q-110,-30 -130,${-60 + 12 * sin(f)}" fill="none" stroke="#f2a8b0" stroke-width="5" stroke-linecap="round"/>` +
    [-24, 22].map((lx, i) => `<path d="M${lx},-14 l${10 * sin(f + i * 3)},14" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`).join('') +
    `<path d="M-52,-26 Q-50,-70 0,-70 Q40,-70 62,-30 L44,-14 L-40,-12 Q-54,-14 -52,-26 Z" fill="${col}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` +
    `<circle cx="10" cy="-70" r="20" fill="${col}" stroke="${INK}" stroke-width="6"/><circle cx="10" cy="-70" r="10" fill="#f2a8b0"/><circle cx="44" cy="-42" r="6" fill="${INK}"/><circle cx="64" cy="-30" r="7" fill="#f47a8a" stroke="${INK}" stroke-width="3"/>` +
    ln('M60,-30 l30,-8 M60,-28 l30,6', 1, INK) + `</g>`; };
const CP = {   // held cat props: (x, y) => svg
  wand: (t = 0, a = -30) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a})">${ln('M0,0 L0,-260', 6, '#d8a860')}<path d="M0,-260 Q${30 + 30 * sin(t * 9)},-330 ${10 + 40 * sin(t * 9)},-380" fill="none" stroke="${INK}" stroke-width="4"/>` +
    [0, 1, 2].map(i => `<path transform="translate(${10 + 40 * sin(t * 9)},-380) rotate(${-30 + i * 30 + 20 * sin(t * 11)})" d="M0,0 Q-18,-50 0,-90 Q18,-50 0,0 Z" fill="${['#ff5a7a', '#5ab8ff', '#ffd23a'][i]}" stroke="${INK}" stroke-width="4"/>`).join('') + `</g>`,
  ruler: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">${box(-200, -26, 400, 52, '#ffd23a', 6)}${Array.from({ length: 17 }, (_, i) => `<path d="M${-180 + i * 22.5},-26 L${-180 + i * 22.5},${i % 4 ? -12 : 0}" stroke="${INK}" stroke-width="4"/>`).join('')}</g>`,
  torch: (a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a})">${box(-20, -70, 40, 110, '#3a3a44', 8)}${box(-30, -96, 60, 34, '#8a8a96', 6)}<ellipse cx="0" cy="-98" rx="26" ry="8" fill="#fff8c0" stroke="${INK}" stroke-width="4"/></g>`,
  fish: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-80,0 Q-20,-50 50,0 Q-20,50 -80,0 Z M50,0 L95,-36 L90,36 Z" fill="#9fb8d0" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><circle cx="-50" cy="-6" r="7" fill="${INK}"/>${ln('M0,-24 q10,24 0,48', 1, '#6a88a8')}</g>`,
  razor: (a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a})">${box(-12, -10, 24, 110, '#c8a060', 6)}${box(-46, -40, 92, 34, '#dfe6ee', 4)}${ln('M-44,-40 L44,-40', 1, '#ffffff')}</g>`,
  box: (s = 1, flap = 0) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-170,-200 L${-250 - 30 * flap},-280 L-150,-280 Z M170,-200 L${250 + 30 * flap},-280 L150,-280 Z" fill="#c89a60" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
    `<path d="M-170,-200 L170,-200 L170,0 L-170,0 Z" fill="#d8aa6c" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="M-170,-110 L170,-110" stroke="#c08a50" stroke-width="10" opacity=".5"/>${box(-60, -150, 120, 26, '#e8c890', 4)}` + `<path d="M-40,-60 l20,-20 l20,20 m20,0 l20,-20 l20,20" fill="none" stroke="#8a5a2a" stroke-width="6"/></g>`,
  boxback: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-170,-200 L-120,-250 L220,-250 L170,-200 Z" fill="#8a6036" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M-120,-250 L-100,-330 L230,-330 L220,-250 Z" fill="#c89a60" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/></g>`,
  catbed: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="170" ry="70" fill="#9a6ad0" stroke="${INK}" stroke-width="9"/><ellipse cx="0" cy="-10" rx="120" ry="40" fill="#efe2ff" stroke="${INK}" stroke-width="6"/>` +
    `<g transform="translate(150,-80) rotate(12)">${box(-60, -34, 120, 68, '#fff6c0', 8)}${txt(0, 18, '$99', 50, '#c83a2a')}</g></g>`,
  noose: (t = 0) => (x, y) => `<g transform="translate(${x},${y})">${ln(`M0,0 Q60,${40 + 10 * sin(t * 6)} 120,10`, 6, '#b08a50')}<ellipse cx="160" cy="20" rx="44" ry="34" fill="none" stroke="${INK}" stroke-width="16"/><ellipse cx="160" cy="20" rx="44" ry="34" fill="none" stroke="#b08a50" stroke-width="8"/></g>`,
};
const FX8 = {
  moth: (x, y, t, s = 1) => { const w = 30 * abs(sin(t * 30)); return `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,0 Q-${20 + w},-${50} -${50 + w},-10 Q-20,10 0,0 Z M0,0 Q${20 + w},-50 ${50 + w},-10 Q20,10 0,0 Z" fill="#e8dcc0" stroke="${INK}" stroke-width="5"/><ellipse rx="8" ry="20" fill="#8a7a60" stroke="${INK}" stroke-width="4"/></g>`; },
  air: (x, y, t, u = 1) => u <= 0 ? '' : [0, 1, 2].map(i => { const ph = (t * 1.4 + i / 3) % 1; return `<path d="M${x - 60 - 60 * ph},${y - 50 - 40 * ph} q${60 + 60 * ph},${-40 - 40 * ph} ${120 + 120 * ph},0" fill="none" stroke="#bfe6ff" stroke-width="7" stroke-linecap="round" opacity="${u * (1 - ph)}"/>`; }).join(''),
  beam: (x1, y1, x2, y2, w = 170, u = 1) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w, ny = dx / L * w;
    return `<path d="M${x1},${y1} L${x2 + nx},${y2 + ny} L${x2 - nx},${y2 - ny} Z" fill="#fff6a8" opacity="${.32 * u}"/><ellipse cx="${x2}" cy="${y2}" rx="${w * 1.05}" ry="${w * .7}" fill="#fff6a8" opacity="${.22 * u}"/>`; },
  width: (x, y, u = 1, k = .72) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${k * ease.back(clamp(u))})">${box(-300, -250, 600, 460, '#fff8e8', 30)}` +
    `<ellipse cx="0" cy="100" rx="150" ry="80" fill="#f2a03c" stroke="${INK}" stroke-width="8"/><circle cx="0" cy="-40" r="92" fill="#f2a03c" stroke="${INK}" stroke-width="8"/>` +
    `<path d="M-80,-110 L-70,-180 L-20,-125 Z M80,-110 L70,-180 L20,-125 Z" fill="#f2a03c" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><circle cx="-34" cy="-50" r="12" fill="${INK}"/><circle cx="34" cy="-50" r="12" fill="${INK}"/>` +
    [-1, 0, 1].map(d => `<path d="M-30,${-10 + d * 10} L-150,${-14 + d * 26} M30,${-10 + d * 10} L150,${-14 + d * 26}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`).join('') +
    `<path d="M-150,-120 L150,-120 M-150,-135 L-150,-105 M150,-135 L150,-105 M-150,190 L150,190 M-150,175 L-150,205 M150,175 L150,205" stroke="#e83a3a" stroke-width="9" stroke-linecap="round"/>` +
    `<path d="M-150,-105 L-150,175 M150,-105 L150,175" stroke="#e83a3a" stroke-width="5" stroke-dasharray="14 12"/>${txt(0, -150, 'WHISKERS', 48, '#e83a3a')}${txt(0, 245, '= BODY', 52, '#e83a3a')}</g>`,
  globe: (x, y, u = 1, n = 0) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${.85 * ease.back(clamp(u))})"><circle r="230" fill="#4a9ae8" stroke="${INK}" stroke-width="10"/>` +
    `<path d="M-160,-120 Q-90,-170 -40,-110 Q-60,-40 -130,-30 Q-190,-60 -160,-120 Z M10,-170 Q90,-190 150,-120 Q170,-50 100,-30 Q40,-60 10,-170 Z M-60,20 Q0,0 30,60 Q20,150 -40,170 Q-80,100 -60,20 Z M80,40 Q160,30 170,90 Q120,150 80,110 Z" fill="#6ac85a" stroke="${INK}" stroke-width="6"/>` +
    [[-110, -90], [80, -110], [-20, 80], [120, 80], [-150, -40], [40, -60], [-40, 140]].slice(0, n).map(([px, py], i) => `<g transform="translate(${px},${py}) scale(.75)"><ellipse rx="16" ry="20" fill="#ffffff" stroke="#2a1a1f" stroke-width="5"/>${[-18, -6, 6, 18].map(d => `<circle cx="${d}" cy="-28" r="7" fill="#ffffff" stroke="#2a1a1f" stroke-width="4"/>`).join('')}</g>`).join('') + `</g>`,
  hair: (x, y, t, t0) => t < t0 ? '' : [0, 1, 2, 3].map(i => { const ph = ((t - t0) * 1.2 + i / 4) % 1; return `<path d="M${x + 30 * i - 40 + 20 * sin(ph * 6)},${y + ph * 260} q12,-6 24,0" fill="none" stroke="#5a3a24" stroke-width="7" stroke-linecap="round" opacity="${1 - ph}"/>`; }).join(''),
  grain: (x, y, t) => Array.from({ length: 8 }, (_, i) => { const ph = (t * 2 + i / 8) % 1; return `<circle cx="${x + 14 * sin(i * 2.3)}" cy="${y + ph * 200}" r="9" fill="#e8c26a" stroke="${INK}" stroke-width="3"/>`; }).join(''),
};
// ---------------------------------------------------------------- WHO INVENTED GLASSES: props
const GL = {   // held at the hand: (x, y) => svg
  emerald: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-34,-10 L-18,-40 L18,-40 L34,-10 L0,44 Z" fill="#2fd88a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M-34,-10 L34,-10 M-18,-40 L-8,-10 L0,44 L8,-10 L18,-40" fill="none" stroke="#1a8a54" stroke-width="4"/><path d="M-20,-30 l10,-6" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`,
  stone: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-70,20 Q-70,-60 0,-62 Q70,-60 70,20 Z" fill="#dff1fa" fill-opacity=".75" stroke="${INK}" stroke-width="7"/><path d="M-40,-30 q20,-20 40,-18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`,
  rivet: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${[-1, 1].map(d => `<circle cx="${d * 44}" cy="0" r="32" fill="#dff1fa" fill-opacity=".8" stroke="#6a4a2a" stroke-width="10"/><path d="M${d * 44 - 14},-14 l10,-6" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M${d * 12},-16 L${d * 4},-44" stroke="#6a4a2a" stroke-width="10" stroke-linecap="round"/>`).join('')}<circle cx="0" cy="-46" r="9" fill="#c8a060" stroke="${INK}" stroke-width="4"/></g>`,
  specs: (s = 1, bi = 0) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">${[-1, 1].map(d => `<rect x="${d * 46 - 30}" y="-26" width="60" height="50" rx="10" fill="#dff1fa" fill-opacity=".8" stroke="${INK}" stroke-width="8"/>` + (bi ? `<path d="M${d * 46 - 28},2 L${d * 46 + 28},2" stroke="${INK}" stroke-width="5"/>` : '') + `<path d="M${d * 76},-14 L${d * 150},-24 L${d * 160},0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`).join('')}<path d="M-16,-6 Q0,-16 16,-6" fill="none" stroke="${INK}" stroke-width="7"/></g>`,
  half: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-30,0 L30,0 L30,20 Q30,26 24,26 L-24,26 Q-30,26 -30,20 Z" fill="#dff1fa" stroke="${INK}" stroke-width="7"/></g>`,
  scissors: (open = 0) => (x, y) => `<g transform="translate(${x},${y})">${[-1, 1].map(d => `<g transform="rotate(${d * 14 * open})"><path d="M0,0 L${d * 8},-110" stroke="#9aa4b0" stroke-width="14" stroke-linecap="round"/><circle cx="${-d * 22}" cy="34" r="20" fill="none" stroke="#e84a4a" stroke-width="10"/></g>`).join('')}</g>`,
  goggles: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-110,-24 Q0,-40 110,-24 L106,24 Q0,40 -106,24 Z" fill="#c8a070" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${[-1, 1].map(d => `<path d="M${d * 70},0 L${d * 22},2" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`).join('')}<path d="M-110,-6 L-150,-2 M110,-6 L150,-2" stroke="#6a4a2a" stroke-width="8"/></g>`,
};
const FX9 = {
  lens: (x, y, u, kind = 'glad', t = 0, tint = '#2fd88a') => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.back(clamp(u))})"><circle r="150" fill="#f4ecd0" stroke="${INK}" stroke-width="10"/>` +
    (kind === 'glad' ? [-1, 1].map(d => `<g transform="translate(${d * 50 + 8 * sin(t * 8 + d)},40) scale(${-d},1)"><circle cx="0" cy="-90" r="18" fill="#fff" stroke="${INK}" stroke-width="5"/>${ln('M0,-72 L0,-20 M0,-20 L-16,20 M0,-20 L16,20 M0,-60 L30,' + (-70 + 20 * sin(t * 10 + d)), 3, INK)}${ln('M30,' + (-70 + 20 * sin(t * 10 + d)) + ' L60,' + (-110 + 30 * sin(t * 10 + d)), 3, '#c8d0d8')}</g>`).join('')
      : txt(0, 40, 'ABC', 120, INK)) +
    `<circle r="150" fill="${tint}" opacity=".28"/><circle r="150" fill="none" stroke="${INK}" stroke-width="10"/></g>`,
  pairs: (x, y, t, n = 9) => Array.from({ length: n }, (_, i) => { const ph = (t * .45 + i / n) % 1, a = i * 2.4; return `<g opacity="${(1 - ph) * .95}">${GL.specs(.55 + .3 * ph)(x + (160 + 260 * ph) * cos(a), y + (120 + 200 * ph) * sin(a) - 80 * ph)}</g>`; }).join(''),
  arrow: (x, y, t, u = 1) => u <= 0 ? '' : `<g transform="translate(${x},${y + 20 * sin(t * 8)})">${ln('M0,-160 L0,-30', 14, '#ff5a3a')}<path d="M-40,-60 L0,0 L40,-60 Z" fill="#ff5a3a" stroke="${INK}" stroke-width="7"/></g>`,
  sun: (x, y, t, u = 1) => u <= 0 ? '' : `<g transform="translate(${x},${y}) rotate(${t * 20})" opacity="${clamp(u)}">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0,-120 L14,-200 L-14,-200 Z" fill="#fff6a8"/>`).join('')}<circle r="100" fill="#fffbe0" stroke="#ffe14a" stroke-width="10"/></g>`,
  fall: (x, y, t, t0, svgf) => t < t0 ? '' : svgf(x + 60 * (t - t0), y + 1400 * Math.min(.6, t - t0) ** 2),
};
const PR = {   // pirate props held at the hand: (x, y) => svg
  cutlass: (a = -50, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-6,-20 Q30,-150 -10,-300 Q-40,-160 -26,-20 Z" fill="#dfe6ee" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M-14,-40 Q4,-150 -12,-270" fill="none" stroke="#ffffff" stroke-width="4"/><path d="M-46,-16 Q-16,-34 20,-16" fill="none" stroke="#d8a23a" stroke-width="12" stroke-linecap="round"/><rect x="-24" y="-12" width="18" height="52" rx="6" fill="#5a3420" stroke="${INK}" stroke-width="6"/><path d="M20,-16 Q40,20 0,44" fill="none" stroke="#d8a23a" stroke-width="7"/></g>`,
  tankard: (s = 1, tilt = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${tilt}) scale(${s})"><path d="M-36,-70 L36,-70 L32,40 L-32,40 Z" fill="#a8acb4" stroke="${INK}" stroke-width="7"/><path d="M-40,-70 Q-30,-96 -8,-84 Q8,-100 22,-84 Q42,-94 40,-70 Z" fill="#fff4d8" stroke="${INK}" stroke-width="6"/><path d="M34,-50 Q72,-40 64,0 Q60,20 32,18" fill="none" stroke="${INK}" stroke-width="10"/><path d="M-20,-50 L-20,24" stroke="#d8dce2" stroke-width="6"/></g>`,
  paper: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-60" y="-150" width="120" height="150" rx="6" fill="#f6efd8" stroke="${INK}" stroke-width="6"/>${[0, 1, 2, 3].map(k => `<path d="M-42,${-122 + k * 28} L${30 - 12 * (k % 2)},${-122 + k * 28}" stroke="#8a7a60" stroke-width="5"/>`).join('')}<path d="M-30,-14 l14,14 l34,-36" fill="none" stroke="#3fae5a" stroke-width="9" stroke-linecap="round"/></g>`,
};
const FK = {   // fork-story props held at the hand: (x, y) => svg
  fork: (s = 1, a = -20, col = '#d8dde4') => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><rect x="-7" y="-20" width="14" height="90" rx="6" fill="${col}" stroke="${INK}" stroke-width="5"/><path d="M-22,-20 L22,-20 L22,-34 Q0,-44 -22,-34 Z" fill="${col}" stroke="${INK}" stroke-width="5"/>${[-18, -6, 6, 18].map(dx => `<rect x="${dx - 3}" y="-92" width="6" height="60" rx="3" fill="${col}" stroke="${INK}" stroke-width="4"/>`).join('')}</g>`,
  noodles: (t = 0) => (x, y) => [0, 1, 2, 3].map(i => `<path d="M${x - 10 + i * 7},${y} Q${x - 30 + i * 14 + 14 * Math.sin(t * 7 + i)},${y + 50} ${x - 12 + i * 9},${y + 110}" fill="none" stroke="#f0c86a" stroke-width="7" stroke-linecap="round"/>`).join('') + `<circle cx="${x + 4}" cy="${y + 60}" r="10" fill="#c43a2a"/>`,
  leg: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><ellipse cx="0" cy="-50" rx="38" ry="52" fill="#9a5a2a" stroke="${INK}" stroke-width="7"/><rect x="-9" y="-6" width="18" height="60" rx="8" fill="#f4ead0" stroke="${INK}" stroke-width="6"/><path d="M-18,-74 q14,-12 26,-4" fill="none" stroke="#c88a4a" stroke-width="6"/></g>`,
  bowl: (s = 1, tilt = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${tilt}) scale(${s})"><path d="M-70,-20 L70,-20 Q66,50 0,56 Q-66,50 -70,-20 Z" fill="#f4f2ec" stroke="${INK}" stroke-width="7"/><ellipse cx="0" cy="-20" rx="70" ry="14" fill="#d8962e" stroke="${INK}" stroke-width="6"/></g>`,
};
const HORNS = (x, y) => [-1, 1].map(d => `<path d="M${x + d * 60},${y} Q${x + d * 110},${y - 30} ${x + d * 96},${y - 100} Q${x + d * 80},${y - 40} ${x + d * 34},${y - 14} Z" fill="#d8322a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`).join('');
// a cartoon car drawn around the driver (local rig coords; feet line G=1010): body hides his legs
const CAR2D = (dir = -1, col = '#d8473c', t = 0, old = false) => { const s = dir < 0 ? 1 : -1, w = old ? 'rx="18"' : 'rx="60"';
  return `<g transform="scale(${s},1)"><rect x="-330" y="600" width="660" height="290" ${w} fill="${col}" stroke="${INK}" stroke-width="10"/><rect x="-330" y="760" width="660" height="40" fill="#ffffff" fill-opacity=".25"/>` +
  `<path d="M-300,640 L-380,700 L-380,860 L-330,880" fill="${col}" stroke="${INK}" stroke-width="10"/><circle cx="-360" cy="720" r="26" fill="#fff6b0" stroke="${INK}" stroke-width="7"/>` +
  [-200, 200].map(x => `<g transform="translate(${x},900) rotate(${t * 900})"><circle r="95" fill="#2a2a2e" stroke="${INK}" stroke-width="10"/><circle r="40" fill="#c8ccd2" stroke="${INK}" stroke-width="7"/><path d="M-40,0 L40,0 M0,-40 L0,40" stroke="${INK}" stroke-width="6"/></g>`).join('') + `</g>`; };
const SPEED = (dir, t) => [0, 1, 2].map(i => `<path d="M${-dir * (380 + 40 * i)},${640 + 70 * i} l${-dir * (160 + 60 * ((t * 7 + i) % 1))},0" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity=".8"/>`).join('');
// ---------------------------------------------------------------- WHO INVENTED ROLLER SKATES: skates, violin, mirror crash
const SK_COL = { inline: ['#2a2a30', '#5ad0ff'], merlin: ['#8a5a30', '#d8dce2'], quad: ['#6a3a20', '#f2e6c8'] };
const SKLIFT = { inline: 39, merlin: 41, quad: 45 };
const WHEEL = (x, y, r, col, a) => `<g transform="translate(${x},${y}) rotate(${a})"><circle r="${r}" fill="${col}" stroke="${INK}" stroke-width="5"/><path d="M${-r * .6},0 L${r * .6},0" stroke="${INK}" stroke-width="3"/></g>`;
// skates drawn under the pose's feet (wheels touch G); roll = wheel angle in degrees
const SKATES = (P, kind = 'inline', roll = 0) => {
  const [pc, wc] = SK_COL[kind], side = P.view === 'side', fd = P.dir || 1, r = { inline: 14, merlin: 15, quad: 17 }[kind];
  const out = P.feet.map(f => {
    const ax = f.x, ay = G - 7 - (f.lift || 0);
    if (side) {
      const x0 = ax - 30 * fd, x1 = ax + 75 * fd, xl = Math.min(x0, x1), w = abs(x1 - x0), n = kind === 'quad' ? 2 : kind === 'merlin' ? 3 : 4;
      const wx = Array.from({ length: n }, (_, i) => x0 + fd * (r - 2) + (x1 - x0 - fd * 2 * (r - 2)) * i / (n - 1));
      const boot = kind === 'inline' ? `<path d="M${ax - 30 * fd},${ay - 46} L${ax - 30 * fd},${ay + 6} L${x1},${ay + 6} Q${ax + 70 * fd},${ay - 20} ${ax + 22 * fd},${ay - 26} L${ax + 22 * fd},${ay - 46} Z" fill="#e8473c" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` +
        `<rect x="${Math.min(ax - 34 * fd, ax + 26 * fd)}" y="${ay - 56}" width="60" height="16" rx="6" fill="${pc}" stroke="${INK}" stroke-width="5"/>`
        : kind === 'quad' ? `<path d="M${ax - 20 * fd},${ay + 4} L${ax - 20 * fd},${ay - 10} M${ax + 50 * fd},${ay + 4} L${ax + 50 * fd},${ay - 10}" stroke="#a8743a" stroke-width="8"/>` : '';
      const cush = kind === 'quad' ? [x0 + fd * 14, x1 - fd * 14].map(x => `<rect x="${x - 14}" y="${ay + 14}" width="28" height="10" rx="5" fill="#d84a3a" stroke="${INK}" stroke-width="4"/>`).join('') : '';
      return boot + cush + `<rect x="${xl}" y="${ay + 4}" width="${w}" height="14" rx="6" fill="${pc}" stroke="${INK}" stroke-width="6"/>` + wx.map(x => WHEEL(x, ay + 18 + r, r, wc, roll)).join('');
    }
    const wl = kind === 'quad' ? [-20, 20] : [0];
    return (kind === 'inline' ? `<rect x="${ax - 26}" y="${ay - 44}" width="52" height="50" rx="10" fill="#e8473c" stroke="${INK}" stroke-width="6"/>` : '') +
      `<rect x="${ax - 30}" y="${ay + 4}" width="60" height="14" rx="6" fill="${pc}" stroke="${INK}" stroke-width="6"/>` + wl.map(d => `<rect x="${ax + d - 10}" y="${ay + 16}" width="20" height="${2 * r + 2}" rx="9" fill="${wc}" stroke="${INK}" stroke-width="5"/>`).join('');
  }).join('');
  return P.rot ? `<g transform="rotate(${P.rot},${P.pivot ? P.pivot[0] : P.x},${P.pivot ? P.pivot[1] : G - 10})">${out}</g>` : out;
};
// a figure standing on skates: feet lifted so the wheels sit on the floor
const SKF = (ch, kind, view, dir, o = {}, dy = 0) => { const L = SKLIFT[kind];
  return stand(ch, view, dir, { ...o, feet: (o.feet || FEET[view]).map(f => ({ ...f, lift: (f.lift || 0) + L, ...(view === 'side' ? { toe: 0 } : {}) })) }, dy); };
const MILL = (t, sp = 13, R = 210) => [{ lx: -R * cos(t * sp), ly: 260 + R * sin(t * sp), over: true, bow: .2 }, { lx: R * cos(t * sp + 1.3), ly: 260 - R * sin(t * sp + 1.3), over: true, bow: .2 }];
const RS = {
  violin: (s = 1, a = -30, broken = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">` +
    (broken ? `<g transform="translate(-30,40) rotate(-40)">` : '<g>') + `<path d="M0,-40 C-50,-40 -46,0 -30,10 C-48,22 -52,70 0,72 C52,70 48,22 30,10 C46,0 50,-40 0,-40 Z" fill="#b8641e" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M-12,10 Q-20,4 -12,-2 M12,10 Q20,4 12,-2" fill="none" stroke="${INK}" stroke-width="4"/><rect x="-6" y="30" width="12" height="22" fill="${INK}"/></g>` +
    (broken ? `<g transform="translate(40,-30) rotate(50)">` : '<g>') + `<rect x="-8" y="-150" width="16" height="112" rx="4" fill="#3a2418" stroke="${INK}" stroke-width="5"/><path d="M-10,-150 q-14,-26 6,-34 q18,4 6,24" fill="#8a4a1e" stroke="${INK}" stroke-width="5"/>` +
    (broken ? `<path d="M-4,-40 Q-40,0 -60,40 M4,-40 Q30,10 60,30" fill="none" stroke="#e8e0c8" stroke-width="3"/>` : `<path d="M-4,-150 L-4,50 M4,-150 L4,50" stroke="#e8e0c8" stroke-width="2"/>`) + '</g></g>',
  bow: (a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a})"><path d="M0,0 L0,-230" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><path d="M8,-4 L8,-224" stroke="#f2ead8" stroke-width="3"/></g>`,
  cup: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-34,-80 L34,-80 L26,20 L-26,20 Z" fill="#ffffff" stroke="${INK}" stroke-width="7"/><rect x="-30" y="-50" width="60" height="30" fill="#2fa86a"/><rect x="-38" y="-96" width="76" height="18" rx="6" fill="#ffffff" stroke="${INK}" stroke-width="6"/></g>`,
  skate: (kind = 'merlin', s = 1, a = 0) => (x, y) => { const [pc, wc] = SK_COL[kind], q = kind === 'quad';
    return `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><rect x="-60" y="-10" width="120" height="16" rx="6" fill="${pc}" stroke="${INK}" stroke-width="6"/>` +
      `<path d="M-50,-10 L-50,-34 M50,-10 L50,-34" stroke="#6a4a2a" stroke-width="6"/>` + (q ? [-38, 38] : [-40, 0, 40]).map(wx => WHEEL(wx, 22, q ? 17 : 15, wc, 0)).join('') + '</g>'; },
  hammer: (a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a})"><rect x="-8" y="-150" width="16" height="170" rx="6" fill="#a8743a" stroke="${INK}" stroke-width="6"/><rect x="-44" y="-186" width="88" height="40" rx="6" fill="#8a8e96" stroke="${INK}" stroke-width="7"/></g>`,
};
const CRACK = (x, y, u, s = 1) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${s * Math.min(1, u * 3)})">` + Array.from({ length: 11 }, (_, i) => { const a = i * 2 * PI / 11 + .3 * sin(i * 7), r1 = 120 + 80 * hash(i), r2 = 260 + 160 * hash(i + 9);
  return `<path d="M0,0 L${cos(a) * r1},${sin(a) * r1} L${cos(a + .12) * r2},${sin(a + .12) * r2}" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/><path d="M0,0 L${cos(a) * r1},${sin(a) * r1} L${cos(a + .12) * r2},${sin(a + .12) * r2}" fill="none" stroke="${INK}" stroke-width="3"/>`; }).join('') +
  [70, 150].map(r => `<circle r="${r}" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="${r * .6} ${r * .4}" opacity=".9"/>`).join('') + '</g>';
const SHARDS = (x, y, t, t0, n = 12, sp = 1) => t < t0 || t > t0 + 1.6 ? '' : Array.from({ length: n }, (_, i) => { const dt = t - t0, a = -PI * (.1 + .8 * hash(i + 3)), v = (500 + 700 * hash(i + 5)) * sp,
  px = x + cos(a) * v * dt * (i % 2 ? 1 : -1), py = y + sin(a) * v * dt + 1300 * dt * dt, r = 18 + 24 * hash(i + 7);
  return `<path transform="translate(${px},${py}) rotate(${dt * 700 * (hash(i) - .5)})" d="M0,${-r} L${r * .7},${r * .5} L${-r * .6},${r * .3} Z" fill="#dff1fa" stroke="${INK}" stroke-width="4" opacity="${1 - dt / 1.6}"/>`; }).join('');
const NOTES = (x, y, t, n = 3) => Array.from({ length: n }, (_, i) => NOTE(x, y, t, i, .9)).join('');
const SPEEDS = (dir, t, y0 = 300, n = 4) => Array.from({ length: n }, (_, i) => `<path d="M${-dir * (120 + 40 * i)},${y0 + 150 * i} l${-dir * (180 + 80 * ((t * 7 + i * .3) % 1))},0" stroke="#ffffff" stroke-width="12" stroke-linecap="round" opacity=".85"/>`).join('');
// the side-by-side quad callout (scene 7): a big skate diagram, wheels in pairs, red rubber cushions squishing
const QUADCALL = (x, y, u, t, cush = 0) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${1.6 * ease.back(clamp(u))})">${box(-200, -150, 400, 300, '#fff8e8', 26)}` +
  `<rect x="-140" y="-40" width="280" height="30" rx="12" fill="#6a3a20" stroke="${INK}" stroke-width="7"/>` +
  [-100, 100].map(d => `<rect x="${d - 26}" y="${-10}" width="52" height="${20 - 8 * cush * abs(sin(t * 9))}" rx="8" fill="#d84a3a" stroke="${INK}" stroke-width="5"/>` +
    [-1, 1].map(s => `<circle cx="${d + s * 30}" cy="${48 - 8 * cush * abs(sin(t * 9))}" r="34" fill="#f2e6c8" stroke="${INK}" stroke-width="7"/>`).join('')).join('') +
  (cush ? ln('M-100,-70 L-100,-20', 6, '#d84a3a') + ln('M100,-70 L100,-20', 6, '#d84a3a') : ln('M-130,110 L130,110', 6, '#2fa86a')) + '</g>';
const PLASTER = (x, y, a = 30) => `<g transform="translate(${x},${y}) rotate(${a})"><rect x="-40" y="-12" width="80" height="24" rx="6" fill="#f2c89a" stroke="${INK}" stroke-width="5"/></g><g transform="translate(${x},${y}) rotate(${a + 90})"><rect x="-40" y="-12" width="80" height="24" rx="6" fill="#f2c89a" stroke="${INK}" stroke-width="5"/></g>`;

// ---------------------------------------------------------------- HOW DISNEY STARTED props (generic doodles, no studio characters)
const DOODLE = (kind, sc = 1) => {
  const k = sc, I = INK;
  if (kind === 'mouse') return `<g transform="scale(${k})"><ellipse cx="10" cy="20" rx="46" ry="30" fill="#d8d4cc" stroke="${I}" stroke-width="6"/><ellipse cx="-38" cy="-4" rx="26" ry="22" fill="#d8d4cc" stroke="${I}" stroke-width="6"/>` +
    `<path d="M-60,-2 L-76,6 L-58,10 Z" fill="#e88a9a" stroke="${I}" stroke-width="4"/><ellipse cx="-30" cy="-30" rx="12" ry="16" fill="#f0b0b8" stroke="${I}" stroke-width="5" transform="rotate(20,-30,-30)"/>` +
    `<circle cx="-44" cy="-8" r="4" fill="${I}"/><path d="M-66,8 l-22,-6 M-66,10 l-22,4" stroke="${I}" stroke-width="3"/><path d="M54,26 Q90,30 80,0 Q72,-20 96,-24" fill="none" stroke="${I}" stroke-width="5" stroke-linecap="round"/></g>`;
  if (kind === 'rabbit') return `<g transform="scale(${k})"><ellipse cx="0" cy="24" rx="34" ry="30" fill="#ffffff" stroke="${I}" stroke-width="6"/><ellipse cx="0" cy="-18" rx="26" ry="22" fill="#ffffff" stroke="${I}" stroke-width="6"/>` +
    `<ellipse cx="-12" cy="-62" rx="9" ry="28" fill="#ffffff" stroke="${I}" stroke-width="5" transform="rotate(-10,-12,-62)"/><ellipse cx="12" cy="-62" rx="9" ry="28" fill="#ffffff" stroke="${I}" stroke-width="5" transform="rotate(12,12,-62)"/>` +
    `<circle cx="-8" cy="-20" r="3.5" fill="${I}"/><circle cx="9" cy="-20" r="3.5" fill="${I}"/><path d="M-7,-8 Q0,-2 7,-8" fill="none" stroke="${I}" stroke-width="3"/></g>`;
  if (kind === 'mort') return txt(0, 14, 'MORTIMER', 40 * k, '#2a4a8a');
  if (kind === 'mortx') return txt(0, -14, 'MORTIMER', 34 * k, '#2a4a8a') + `<path d="M${-90 * k},-26 L${90 * k},-10" stroke="#e03030" stroke-width="9" stroke-linecap="round"/>` + txt(0, 42, 'MICKEY', 40 * k, '#e03030');
  if (kind === 'mick') return txt(0, 0, 'MICKEY', 46 * k, '#e03030') + `<path transform="translate(0,34) scale(.5)" d="M0,20 C-40,-20 -30,-50 0,-30 C30,-50 40,-20 0,20 Z" fill="#ff6a7a" stroke="${I}" stroke-width="6"/>`;
  return [0, 1, 2].map(i => `<path d="M-60,${-30 + i * 26} q30,-10 60,0 t60,0" fill="none" stroke="#7a8aa0" stroke-width="4"/>`).join('');
};
const DN = {
  // sketchpad: spiral top, a doodle on the page; flip = page turned (shows the back)
  pad: (kind = 'mouse', s = 1, a = 0, prog = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-120, -160, 240, 180, '#fbf6e8', 8)}` +
    Array.from({ length: 7 }, (_, i) => `<circle cx="${-96 + i * 32}" cy="-160" r="9" fill="none" stroke="${INK}" stroke-width="5"/>`).join('') +
    `<g transform="translate(0,-66)" opacity="${clamp(prog)}">${DOODLE(kind, .95)}</g></g>`,
  sheet: (kind = 'rabbit', s = 1, a = 0, old = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-95, -125, 190, 230, old ? '#efe0b8' : '#fbf6e8', 4)}<g transform="translate(0,-10)">${DOODLE(kind, .9)}</g></g>`,
  pencil: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><rect x="-8" y="-120" width="16" height="110" rx="3" fill="#f2c230" stroke="${INK}" stroke-width="5"/><path d="M-8,-10 L0,16 L8,-10 Z" fill="#f2d8a8" stroke="${INK}" stroke-width="4"/><rect x="-8" y="-136" width="16" height="18" rx="4" fill="#ff8a9a" stroke="${INK}" stroke-width="4"/></g>`,
  news: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-170, -130, 340, 230, '#efeadc', 4)}${txt(0, -82, 'DAILY NEWS', 38)}<path d="M-150,-66 L150,-66" stroke="${INK}" stroke-width="4"/>` +
    [0, 1, 2, 3, 4].map(i => `<path d="M-150,${-40 + i * 26} L-10,${-40 + i * 26} M20,${-40 + i * 26} L150,${-40 + i * 26}" stroke="#9a968a" stroke-width="6"/>`).join('') + `</g>`,
  contract: (a = 0, s = 1, stamp = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-100, -140, 200, 260, '#fbf6e8', 4)}${txt(0, -92, 'CONTRACT', 30)}` +
    [0, 1, 2, 3].map(i => `<path d="M-74,${-56 + i * 26} L74,${-56 + i * 26}" stroke="#9a968a" stroke-width="5"/>`).join('') +
    (stamp > 0 ? `<g transform="translate(0,70) rotate(-14) scale(${ease.back(clamp(stamp))})"><rect x="-86" y="-30" width="172" height="56" rx="8" fill="none" stroke="#d83030" stroke-width="8"/>${txt(0, 14, 'OWNED', 38, '#d83030')}</g>` : '') + `</g>`,
  stack: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">` + [4, 3, 2, 1, 0].map(i => box(-110 + i * 4, -80 - i * 18, 220, 40, i % 2 ? '#f4ecd8' : '#fbf6e8', 3)).join('') + `</g>`,
  reel: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><circle r="90" fill="#5a5a64" stroke="${INK}" stroke-width="8"/>` +
    Array.from({ length: 5 }, (_, i) => `<circle cx="${52 * cos(i * 1.2566)}" cy="${52 * sin(i * 1.2566)}" r="20" fill="#2a2a30"/>`).join('') + `<circle r="14" fill="#c8c8d0" stroke="${INK}" stroke-width="5"/></g>`,
  popcorn: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">` + [-30, 0, 30, -15, 15].map((dx, i) => `<circle cx="${dx}" cy="${-96 - (i > 2 ? 18 : 0)}" r="20" fill="#fff3c8" stroke="${INK}" stroke-width="4"/>`).join('') +
    `<path d="M-50,-90 L50,-90 L38,20 L-38,20 Z" fill="#ffffff" stroke="${INK}" stroke-width="7"/><path d="M-26,-90 L-20,20 M6,-90 L4,20 M34,-90 L22,20" stroke="#e03a3a" stroke-width="12"/></g>`,
  bulb: (x, y, u, t = 0) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.back(clamp(u))})">` + Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4; return `<path d="M${cos(a) * 95},${sin(a) * 95 - 10} L${cos(a) * (130 + 12 * sin(t * 20 + i))},${sin(a) * (130 + 12 * sin(t * 20 + i)) - 10}" stroke="#ffd23a" stroke-width="12" stroke-linecap="round"/>`; }).join('') +
    `<circle cx="0" cy="-20" r="62" fill="#fff6a0" stroke="${INK}" stroke-width="8"/><rect x="-26" y="34" width="52" height="40" rx="8" fill="#a8acb4" stroke="${INK}" stroke-width="7"/></g>`,
  kernels: (x, y, t, t0, n = 12) => t < t0 || t > t0 + 1.4 ? '' : Array.from({ length: n }, (_, i) => { const u = t - t0, vx = (hash(i) - .5) * 900, vy = -700 - 500 * hash(i + 7);
    return `<circle cx="${x + vx * u}" cy="${y + vy * u + 1500 * u * u}" r="${16 + 6 * hash(i + 3)}" fill="#fff3c8" stroke="${INK}" stroke-width="4"/>`; }).join(''),
  rain: (x, y, t, t0, n = 14, svgf) => t < t0 ? '' : Array.from({ length: n }, (_, i) => { const u = (t - t0 - hash(i) * .5); if (u < 0) return ''; const yy = y - 900 + 1800 * u * u + 400 * u;
    return yy > y + 600 ? '' : svgf(x + (hash(i + 2) - .5) * 1300, yy, i); }).join(''),
  bunny: (x, y, t, s = 1) => `<g transform="translate(${x},${y}) scale(${s}) rotate(${8 * sin(t * 10)})">${DOODLE('rabbit', 1.4)}</g>`,
  confetti: (x, y, t, t0, n = 18) => t < t0 ? '' : Array.from({ length: n }, (_, i) => { const u = t - t0, cx = x + (hash(i) - .5) * 1200 + 60 * sin(u * 4 + i), cy = y - 700 + ((u * 420 + hash(i + 4) * 900) % 1500);
    return `<rect x="${cx}" y="${cy}" width="26" height="14" rx="3" fill="${['#ffd23a', '#ff5a6a', '#4ad0ff', '#7ae05a'][i % 4]}" stroke="${INK}" stroke-width="3" transform="rotate(${u * 300 + i * 40},${cx},${cy})"/>`; }).join(''),
  wind: (x, y, t, dir = 1, n = 3) => Array.from({ length: n }, (_, i) => { const ph = (t * 2 + i / n) % 1; return `<path d="M${x + dir * (ph * 500 - 200)},${y + i * 70} q${dir * 80},-40 ${dir * 160},0 q${dir * 60},30 ${dir * 30},60" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity="${(1 - ph) * .9}"/>`; }).join(''),
  rainc: (x, y, t) => FX.cloud(x, y, .9, '#8a94a4') + Array.from({ length: 5 }, (_, i) => { const ph = (t * 2 + i / 5) % 1; return `<path d="M${x - 60 + i * 30},${y + 40 + ph * 200} l-6,24" stroke="#6aaaf0" stroke-width="8" stroke-linecap="round" opacity="${1 - ph}"/>`; }).join(''),
};

// ---------------------------------------------------------------- HOW BMW STARTED props (generic period objects, no logos/lettering of the brand)
const BLUE = '#2a7ad0';
const BM = {
  // railway brake shoe: a curved iron block with a brown lining, two bolts, a stub lever
  brake: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-110,-40 Q0,-120 110,-40 L90,-10 Q0,-80 -90,-10 Z" fill="#5a5e66" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M-90,-10 Q0,-80 90,-10 L80,4 Q0,-62 -80,4 Z" fill="#8a5a3a" stroke="${INK}" stroke-width="5"/><circle cx="-50" cy="-62" r="9" fill="#c8ccd2" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="-62" r="9" fill="#c8ccd2" stroke="${INK}" stroke-width="4"/>` +
    `<rect x="-12" y="-150" width="24" height="70" rx="6" fill="#5a5e66" stroke="${INK}" stroke-width="6"/></g>`,
  hammer: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><rect x="-9" y="-150" width="18" height="170" rx="6" fill="#a8743a" stroke="${INK}" stroke-width="6"/><rect x="-46" y="-190" width="92" height="46" rx="8" fill="#6a6e76" stroke="${INK}" stroke-width="7"/></g>`,
  // a little wooden 2-blade propeller spinning on a stalk (the running gag: it sprouts from whatever Earl builds)
  prop: (x, y, u, t, s = 1) => { if (u <= 0) return ''; const k = ease.back(clamp(u)) * s, sp = (t * 1900) % 360, fast = u > 1.2;
    return `<g transform="translate(${x},${y}) scale(${k})"><rect x="-7" y="-10" width="14" height="50" fill="#6a6e76" stroke="${INK}" stroke-width="5"/>` +
      (fast ? `<ellipse cx="0" cy="-16" rx="150" ry="26" fill="#ffffff" opacity=".55" stroke="${INK}" stroke-width="4"/>` : '') +
      `<g transform="translate(0,-16) scale(${cos(sp * PI / 180)},1)"><path d="M0,0 Q70,-26 150,-6 Q70,18 0,0 Q-70,-18 -150,6 Q-70,26 0,0 Z" fill="#b8783a" stroke="${INK}" stroke-width="6"/></g>` +
      `<circle cx="0" cy="-16" r="14" fill="#d8b040" stroke="${INK}" stroke-width="5"/></g>`; },
  // side-view biplane flying right, propeller blur at the nose
  plane: (x, y, s = 1, a = 0, t = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-170,0 Q-150,-40 60,-36 L120,-20 L120,20 L60,30 Q-150,30 -170,0 Z" fill="#e8dcb4" stroke="${INK}" stroke-width="8"/>` +
    `<path d="M-170,0 L-200,-70 L-150,-60 L-130,-6 Z" fill="${BLUE}" stroke="${INK}" stroke-width="7"/><rect x="-60" y="-96" width="180" height="22" rx="10" fill="#e8dcb4" stroke="${INK}" stroke-width="7"/><rect x="-70" y="20" width="200" height="22" rx="10" fill="#e8dcb4" stroke="${INK}" stroke-width="7"/>` +
    ln('M0,-74 L10,20 M80,-74 L90,20', 6, '#8a5a3a') + `<circle cx="-10" cy="-50" r="22" fill="#f6e0c8" stroke="${INK}" stroke-width="6"/><rect x="-30" y="-74" width="40" height="14" rx="6" fill="#5a3a22" stroke="${INK}" stroke-width="4"/>` +
    `<ellipse cx="128" cy="0" rx="12" ry="${70 + 10 * sin(t * 60)}" fill="#ffffff" opacity=".6" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="56" r="20" fill="#2a2426" stroke="${INK}" stroke-width="6"/>${ln('M40,30 L60,56 L80,30', 6, INK)}</g>`,
  treaty: (a = 0, s = 1, stamp = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-110, -150, 220, 280, '#f4ecd2', 4)}${txt(0, -102, 'TREATY', 34)}${txt(0, -70, '1919', 24)}` +
    [0, 1, 2, 3].map(i => `<path d="M-80,${-40 + i * 26} L80,${-40 + i * 26}" stroke="#9a968a" stroke-width="5"/>`).join('') + `<circle cx="60" cy="96" r="22" fill="#c83030" stroke="${INK}" stroke-width="5"/>` +
    (stamp > 0 ? `<g transform="translate(-10,60) rotate(-14) scale(${ease.back(clamp(stamp))})"><rect x="-96" y="-30" width="192" height="56" rx="8" fill="none" stroke="#d83030" stroke-width="8"/>${txt(0, 14, 'BANNED', 38, '#d83030')}</g>` : '') + `</g>`,
  blueprint: (a = 0, s = 1, stamp = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-130, -110, 260, 200, '#2a5a9a', 4)}` +
    `<g stroke="#e8f2ff" stroke-width="5" fill="none"><rect x="-80" y="-30" width="120" height="60"/>${[0, 1, 2].map(i => `<rect x="${-70 + i * 40}" y="-80" width="26" height="50"/>`).join('')}<circle cx="70" cy="0" r="12"/><path d="M70,-70 L70,70"/></g>` +
    (stamp > 0 ? `<g transform="translate(0,20) rotate(-14) scale(${ease.back(clamp(stamp))})"><rect x="-100" y="-34" width="200" height="62" rx="8" fill="#ffffff" fill-opacity=".85" stroke="#d83030" stroke-width="9"/>${txt(0, 14, 'BANNED', 42, '#d83030')}</g>` : '') + `</g>`,
  // a small 2D engine: block + 3 cylinders; kind farm = cart wheels, boat = screw at the back
  eng: (a = 0, s = 1, kind = '') => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-90, -70, 180, 80, '#6a6e76', 10)}` +
    [0, 1, 2].map(i => `<rect x="${-70 + i * 50}" y="-130" width="40" height="64" rx="6" fill="#9aa0a8" stroke="${INK}" stroke-width="6"/><rect x="${-74 + i * 50}" y="-140" width="48" height="16" rx="5" fill="#d8b040" stroke="${INK}" stroke-width="5"/>`).join('') +
    (kind === 'farm' ? `<circle cx="-60" cy="20" r="34" fill="#c83a2a" stroke="${INK}" stroke-width="7"/><circle cx="60" cy="20" r="34" fill="#c83a2a" stroke="${INK}" stroke-width="7"/>` : '') +
    (kind === 'boat' ? `<rect x="88" y="-36" width="50" height="14" fill="#6a6e76" stroke="${INK}" stroke-width="5"/><path d="M140,-29 L160,-70 L170,-29 L160,12 Z" fill="#d8b040" stroke="${INK}" stroke-width="5"/>` : '') + `</g>`,
  // side-view motorcycle facing right; ground contact at (x, y); wh = wheelie angle (deg, about the rear wheel)
  moto: (x, y, s = 1, t = 0, wh = 0, spin = 1) => { const sp = t * 900 * spin, wheel = cx => `<g transform="translate(${cx},-70) rotate(${sp})"><circle r="70" fill="#2a2426" stroke="${INK}" stroke-width="7"/><circle r="46" fill="#b8bcc4" stroke="${INK}" stroke-width="5"/>${[0, 60, 120].map(a => `<path d="M0,0 L${46 * cos(a * PI / 180)},${46 * sin(a * PI / 180)} M0,0 L${-46 * cos(a * PI / 180)},${-46 * sin(a * PI / 180)}" stroke="${INK}" stroke-width="4"/>`).join('')}<circle r="10" fill="#6a6e76"/></g>`;
    return `<g transform="translate(${x},${y}) scale(${s}) rotate(${-wh},-150,-70)">${wheel(-150)}${wheel(150)}` + ln('M-150,-70 L-40,-170 L90,-170 L150,-70 M-40,-170 L0,-90 L90,-170 M120,-230 L150,-70', 12, '#2a2a30') +
      `<path d="M-60,-200 Q10,-240 80,-200 L70,-168 L-50,-168 Z" fill="#2a2a30" stroke="${INK}" stroke-width="6"/><path d="M-130,-196 L-50,-196 L-56,-176 L-126,-176 Z" fill="#5a3a22" stroke="${INK}" stroke-width="5"/>` +
      `<rect x="-30" y="-120" width="80" height="50" rx="10" fill="#8a8e96" stroke="${INK}" stroke-width="6"/>${ln('M100,-236 L150,-250', 9, INK)}<circle cx="160" cy="-206" r="18" fill="#fff6c8" stroke="${INK}" stroke-width="5"/></g>`; },
  bowler: (x, y, a = 0, s = 1) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-70,0 Q-60,-90 0,-90 Q60,-90 70,0 Z" fill="#2a2a30" stroke="${INK}" stroke-width="7"/><path d="M-110,4 Q0,-20 110,4 Q0,24 -110,4 Z" fill="#2a2a30" stroke="${INK}" stroke-width="7"/></g>`,
  // a round sign quartered blue / white (no letters) on a stick; spin = deg; blur = spinning fast
  disc: (a = 0, s = 1, spin = 0, blur = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><rect x="-10" y="-170" width="20" height="170" rx="6" fill="#a8743a" stroke="${INK}" stroke-width="6"/>` +
    `<g transform="translate(0,-280) rotate(${spin})"><circle r="120" fill="#2a2a30" stroke="${INK}" stroke-width="8"/><path d="M0,0 L0,-84 A84,84 0 0,1 84,0 Z M0,0 L0,84 A84,84 0 0,1 -84,0 Z" fill="${BLUE}"/><path d="M0,0 L84,0 A84,84 0 0,1 0,84 Z M0,0 L-84,0 A84,84 0 0,1 0,-84 Z" fill="#ffffff"/>` +
    `<circle r="84" fill="none" stroke="#c8ccd2" stroke-width="6"/></g>` + (blur > 0 ? `<circle cx="0" cy="-280" r="128" fill="#ffffff" opacity="${.5 * clamp(blur)}" stroke="${INK}" stroke-width="4"/>` + ln('M-150,-330 Q0,-420 150,-330 M150,-230 Q0,-140 -150,-230', 6, '#ffffff') : '') + `</g>`,
  // the Bavarian lozenge flag, unrolling sideways (u 0..1)
  flag: (s = 1, u = 1, wave = 0) => (x, y) => { const W = 440 * clamp(u), H = 280; let d = '';
    for (let i = -1; i < 9; i++) for (let j = -1; j < 7; j++) { const cx = i * 56 + (j % 2 ? 28 : 0) - 220, cy = j * 48 - 140; if (cx > -220 + W + 10) continue;
      d += `<path d="M${cx},${cy - 24} L${cx + 28},${cy} L${cx},${cy + 24} L${cx - 28},${cy} Z" fill="${(i + j) % 2 ? BLUE : '#ffffff'}"/>`; }
    return `<g transform="translate(${x},${y}) scale(${s}) skewY(${wave})"><clipPath id="bvf"><rect x="-220" y="-140" width="${W}" height="${H}"/></clipPath><rect x="-220" y="-140" width="${W}" height="${H}" fill="${BLUE}"/><g clip-path="url(#bvf)">${d}</g>` +
      `<rect x="-220" y="-140" width="${W}" height="${H}" fill="none" stroke="${INK}" stroke-width="8"/><rect x="${-236 + W}" y="-150" width="26" height="300" rx="10" fill="#a8743a" stroke="${INK}" stroke-width="6"/></g>`; },
  // feathered wings sprouting from both sides of something (flap 0..1)
  wings: (x, y, s = 1, flap = 0) => { const w = dir => `<g transform="scale(${dir},1) rotate(${-30 * flap})"><path d="M0,0 Q120,-160 300,-120 Q240,-80 260,-50 Q190,-40 200,-10 Q120,0 0,20 Z" fill="#ffffff" stroke="${INK}" stroke-width="8"/>` +
    ln('M60,-20 Q160,-90 250,-90 M50,0 Q140,-40 200,-30', 5, '#c8ccd2') + `</g>`; return `<g transform="translate(${x},${y}) scale(${s})"><g transform="translate(160,0)">${w(1)}</g><g transform="translate(-160,0)">${w(-1)}</g></g>`; },
  clang: (x, y, t, t0, s = 1) => t < t0 || t > t0 + .25 ? '' : `<g transform="translate(${x},${y}) scale(${s * (1 + 2 * (t - t0))})">` + Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4; return `<path d="M${cos(a) * 40},${sin(a) * 40} L${cos(a) * 90},${sin(a) * 90}" stroke="#ffe24a" stroke-width="10" stroke-linecap="round"/>`; }).join('') + `</g>`,
};

// ---------------------------------------------------------------- 3D vehicle sprites (rendered from the real-scale Blender models, world/sprites.py)
import { readFileSync as _rfs } from 'fs';
let SPM = {}; try { SPM = JSON.parse(_rfs('/home/user/crassus_build/world/sprites/meta.json', 'utf8')); } catch (e) {} const _spc = {};
const RIGPPM = 587;                                            // rig units per metre (Earl: 1.72 m = 1010)
// draw sprite n with its ground origin at (x, y); s = extra scale (depth), a = deg about (px, py) given in sprite metres-from-origin
const SPR = (n, x, y, s = 1, a = 0, piv = 0) => { const m = SPM[n]; if (!_spc[n]) _spc[n] = 'data:image/png;base64,' + _rfs(m.file).toString('base64');
  const k = RIGPPM / m.ppm * s, w = m.w * k, h = m.h * k, px = piv * RIGPPM * s;
  return `<g transform="translate(${x},${y}) rotate(${a},${px},0)"><image href="${_spc[n]}" x="${-m.gx * w}" y="${-m.gy * h}" width="${w}" height="${h}"/></g>`; };

// ---------------------------------------------------------------- PUMP-HANDLE STORY props (London 1854)
const PM = {
  // the cast-iron pump handle. on(px,py,a,s): drawn from its pivot, lever sticking out to the LEFT, a = deg (+ = tip up)
  lever: (L = 330) => `<path d="M0,-14 Q${-L * .5},-30 ${-L},-6 L${-L},10 Q${-L * .5},-8 0,14 Z" fill="#2a2c32" stroke="${INK}" stroke-width="7"/><ellipse cx="${-L - 6}" cy="2" rx="30" ry="22" fill="#2a2c32" stroke="${INK}" stroke-width="7"/>` +
    `<circle cx="0" cy="0" r="24" fill="#3a3c44" stroke="${INK}" stroke-width="7"/><circle cx="0" cy="0" r="8" fill="#8a8e96"/>${ln(`M${-L * .2},-16 Q${-L * .55},-28 ${-L * .9},-8`, 3, '#6a6e78')}`,
  on: (px, py, a = 0, s = 1) => `<g transform="translate(${px},${py}) rotate(${a}) scale(${s})">${PM.lever()}</g>`,
  tip: (px, py, a = 0, s = 1, L = 330) => [px - L * s * cos(a * PI / 180), py - L * s * sin(a * PI / 180)],
  // held at the grip (knob end); the pivot end points along +x rotated by a
  held: (a = 0, s = .9) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s}) translate(330,0)">${PM.lever()}</g>`,
  water: (x, y, t, u = 1, len = 240) => u <= 0 ? '' : `<path d="M${x - 10},${y} Q${x - 14},${y + len * .5} ${x - 8 + 4 * sin(t * 30)},${y + len} L${x + 10 + 4 * sin(t * 30)},${y + len} Q${x + 14},${y + len * .5} ${x + 10},${y} Z" fill="#8fd0f6" stroke="${INK}" stroke-width="5" opacity="${clamp(u)}"/>` + FX2.drips(x, y + len - 40, t),
  bucket: (x, y, fill = 0, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-70,-120 L70,-120 L56,0 L-56,0 Z" fill="#8a6a44" stroke="${INK}" stroke-width="7"/>` +
    `${ln('M-64,-80 L64,-80 M-60,-30 L60,-30', 5, '#4a4a50')}<ellipse cx="0" cy="-120" rx="70" ry="16" fill="${fill > 0 ? '#8fd0f6' : '#5a4a36'}" stroke="${INK}" stroke-width="5"/>${ln('M-70,-120 Q0,-220 70,-120', 4, '#4a4a50')}</g>`,
  tin: (a = 0, full = true, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-34,-70 L34,-70 L30,6 Q0,14 -30,6 Z" fill="#a8b0b8" stroke="${INK}" stroke-width="6"/>` +
    `<path d="M32,-56 Q64,-50 58,-20 Q54,-4 30,-8" fill="none" stroke="${INK}" stroke-width="8"/>${full ? `<ellipse cx="0" cy="-70" rx="31" ry="8" fill="#8fd0f6" stroke="${INK}" stroke-width="3"/>` : ''}</g>`,
  flyTin: (x, y, u, dir = -1) => u <= 0 || u > 1.4 ? '' : PM.tin(dir * 720 * u, false)(x + dir * 520 * u, y - 380 * u + 700 * u * u) + FX2.splash(x + dir * 120, y - 80, clamp(u * 1.6)),
  // the death map: street grid + a pump at the centre; n = how many black bars are drawn (they crowd round the pump)
  map: (n = 0, s = 1, a = 0, glow = 0, t = 0) => (x, y) => { const R = (i) => { const r = 14 + 9 * Math.sqrt(i) + 6 * sin(i * 7.3), q = i * 2.399; return [r * cos(q), r * sin(q) * .8]; };
    let bars = ''; for (let i = 0; i < Math.min(n, 46); i++) { const [bx, by] = R(i); bars += `<rect x="${bx - 9}" y="${by - 4}" width="18" height="8" fill="#1a1416"/>`; }
    return `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-190, -150, 380, 270, '#efe4c4', 6)}` +
      ln('M-180,-60 L180,-80 M-180,40 L180,20 M-90,-145 L-70,115 M40,-145 L60,115 M-180,-120 L-40,110', 10, '#d8c8a0') +
      `<g transform="translate(-6,-20)">${bars}${glow > 0 ? `<circle r="${70 + 10 * sin(t * 10)}" fill="none" stroke="#d83030" stroke-width="8" opacity="${clamp(glow)}"/>` : ''}<circle r="11" fill="#2a7ad0" stroke="${INK}" stroke-width="4"/><path d="M0,-11 L0,-24" stroke="${INK}" stroke-width="5"/></g>` +
      txt(0, -118, 'BROAD ST.', 26) + `</g>`; },
  posy: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${ln('M0,0 L-14,-60 M0,0 L0,-66 M0,0 L14,-58', 5, '#4a8a3a')}` +
    [[-18, -70, '#e85a8a'], [4, -84, '#f2c230'], [22, -70, '#b86ae0'], [-4, -64, '#ffffff'], [12, -90, '#e85a8a']].map(([a1, b, c]) => `<circle cx="${a1}" cy="${b}" r="15" fill="${c}" stroke="${INK}" stroke-width="4"/>`).join('') +
    `<path d="M-14,-8 L14,-8 L6,14 L-6,14 Z" fill="#f4eee0" stroke="${INK}" stroke-width="4"/></g>`,
  jug: (a = 0, s = 1, label = 'BROAD ST.') => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-70,-150 Q-100,-60 -80,0 L80,0 Q100,-60 70,-150 Z" fill="#efe6cc" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M-60,-150 Q0,-210 60,-150 L42,-200 L-42,-200 Z" fill="#8a5a32" stroke="${INK}" stroke-width="7"/><path d="M70,-150 Q140,-140 120,-70 Q110,-50 84,-60" fill="none" stroke="${INK}" stroke-width="12"/>` +
    box(-62, -104, 124, 46, '#f8f2e0', 6) + txt(0, -70, label, 22) + `</g>`,
  tophat: (x, y, a = 0, s = 1) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><rect x="-50" y="-140" width="100" height="140" rx="8" fill="#1e1e24" stroke="${INK}" stroke-width="7"/><path d="M-96,0 Q0,-18 96,0 Q0,20 -96,0 Z" fill="#1e1e24" stroke="${INK}" stroke-width="7"/><rect x="-50" y="-40" width="100" height="16" fill="#5a2a2a"/></g>`,
  stink: (x, y, t, u = 1, col = '#7ac84a') => u <= 0 ? '' : [0, 1, 2].map(i => { const ph = (t * .9 + i / 3) % 1; return `<path d="M${x - 60 + i * 60},${y - 260 * ph} q20,-30 0,-60 q-20,-30 0,-60" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" opacity="${clamp(u) * (1 - ph)}"/>`; }).join('') + FX.cloud(x, y - 200 - 40 * sin(t * 2), .7 * clamp(u), col),
  // the microscope look into a drop of pump water: wiggling germs with eyes
  drop: (x, y, u, t = 0) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.back(clamp(u))})"><path d="M0,-210 Q140,-40 140,40 A140,140 0 0,1 -140,40 Q-140,-40 0,-210 Z" fill="#c8ecff" stroke="${INK}" stroke-width="10"/>` +
    [[-60, 10, '#6ad04a'], [50, -30, '#a0d83a'], [20, 80, '#5ac08a'], [-40, 90, '#8ad04a'], [70, 60, '#6ad04a']].map(([gx, gy, c], i) => { const w = 10 * sin(t * 9 + i);
      return `<g transform="translate(${gx + w},${gy}) rotate(${20 * sin(t * 5 + i)})"><path d="M-30,0 Q-20,-26 0,-22 Q26,-24 30,0 Q24,24 0,22 Q-24,24 -30,0 Z" fill="${c}" stroke="${INK}" stroke-width="5"/>` +
        ln(`M-30,0 q-14,${10 * sin(t * 14 + i)} -26,0 M30,0 q14,${-10 * sin(t * 14 + i)} 26,0`, 3, c) + `<circle cx="-8" cy="-4" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="8" cy="-4" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="-7" cy="-3" r="2.5" fill="${INK}"/><circle cx="9" cy="-3" r="2.5" fill="${INK}"/></g>`; }).join('') +
    `<ellipse cx="-50" cy="-40" rx="22" ry="34" fill="#ffffff" opacity=".7"/></g>`,
  diaper: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-70,-40 L70,-40 Q40,30 0,40 Q-40,30 -70,-40 Z" fill="#f6f2e8" stroke="${INK}" stroke-width="6"/><ellipse cx="0" cy="10" rx="24" ry="14" fill="#a8823a" opacity=".85"/>${ln('M-50,-34 L-30,-46', 4, '#c8ccd2')}</g>`,
  // ground cut-away under the pump: the brick well shaft (left) with water, the leaky cesspit (right) with a diaper, seep line between, "3 FEET" bracket
  cut: (x, y, u, t = 0, leak = 0, dia = 0, feet = 0) => { if (u <= 0) return ''; const k = ease.out(clamp(u)), H = 560 * k;
    const brick = (bx, by, w, h) => { let d = ''; for (let r = 0; r * 34 < h; r++) for (let q = -1; q * 60 < w; q++) d += `<rect x="${bx + q * 60 + (r % 2) * 30}" y="${by + r * 34}" width="56" height="30" fill="#a85a3a" stroke="#6a3020" stroke-width="3"/>`; return `<clipPath id="cb${bx}"><rect x="${bx}" y="${by}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#cb${bx})">${d}</g>`; };
    return `<g transform="translate(${x},${y})"><clipPath id="cutc"><rect x="-470" y="0" width="940" height="${H}"/></clipPath><g clip-path="url(#cutc)"><rect x="-470" y="0" width="940" height="560" fill="#6a4a30"/>` +
      Array.from({ length: 26 }, (_, i) => `<ellipse cx="${-450 + (i * 137) % 900}" cy="${30 + (i * 71) % 510}" rx="${10 + i % 4 * 5}" ry="${7 + i % 3 * 3}" fill="#8a6a48"/>`).join('') +
      brick(-330, 0, 200, 560) + `<rect x="-300" y="0" width="140" height="560" fill="#2a2024"/><rect x="-300" y="${380 + 8 * sin(t * 3)}" width="140" height="${180}" fill="#5aaee0"/>` + ln('M-230,0 L-230,400', 10, '#8a8e96') +
      brick(110, 140, 260, 260) + `<rect x="135" y="160" width="210" height="220" fill="#3a2a1e"/><rect x="135" y="${250 + 6 * sin(t * 2)}" width="210" height="${130}" fill="#7a5a2a"/>` +
      (dia > 0 ? PM.diaper(10 * sin(t * 3), .8 * ease.back(clamp(dia)))(240, 258 + 6 * sin(t * 2)) : '') +
      `<path d="M110,300 L130,290 L114,280 L132,268" stroke="#2a1a10" stroke-width="8" fill="none"/>` +
      (leak > 0 ? `<path d="M110,300 Q-20,${330 + 20 * sin(t * 4)} -160,${420}" stroke="#8a6a2a" stroke-width="${16 * clamp(leak)}" fill="none" stroke-dasharray="30 18" stroke-dashoffset="${-t * 120}"/>` +
        [0, 1, 2].map(i => { const ph = (t * .8 + i / 3) % 1; return `<circle cx="${110 - 270 * ph}" cy="${300 + 120 * ph + 20 * sin(ph * 6)}" r="12" fill="#a8823a" stroke="${INK}" stroke-width="3" opacity="${clamp(leak)}"/>`; }).join('') : '') +
      (feet > 0 ? `<g opacity="${clamp(feet)}">${ln('M-160,90 L110,90', 7, '#ffd23a')}${ln('M-160,70 L-160,110 M110,70 L110,110', 7, '#ffd23a')}${txt(-25, 70, '3 FEET', 52, '#ffd23a')}</g>` : '') +
      txt(-230, 540, 'WELL', 40, '#ffffff') + txt(240, 460, 'CESSPIT', 40, '#ffffff') + `</g><rect x="-470" y="0" width="940" height="${H}" fill="none" stroke="${INK}" stroke-width="10"/>${ln('M-470,0 L470,0', 8, '#9a968a')}</g>`; },
};

// ---- CRASSUS props (Rome, the man who bought burning houses)
const CR = {
  // leather fire bucket held by the handle; fill 0 empty / 1 water / 2 molten gold
  pail: (a = 0, fill = 1, s = 1, t = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${ln('M-62,10 Q0,-60 62,10', 6, '#5a3a22')}` +
    `<path d="M-70,10 L70,10 L56,150 L-56,150 Z" fill="#8a5a32" stroke="${INK}" stroke-width="7"/>${ln('M-66,40 L66,40 M-60,118 L60,118', 5, '#5a3a22')}` +
    (fill ? `<ellipse cx="0" cy="14" rx="66" ry="14" fill="${fill === 2 ? '#ffc21a' : '#7ac4ee'}" stroke="${INK}" stroke-width="5"/>` +
      (fill === 2 ? [0, 1, 2].map(i => { const ph = (t * 1.3 + i / 3) % 1; return `<path d="M${-30 + 30 * i},${-ph * 120} q12,-18 0,-36" stroke="#ffe27a" stroke-width="8" fill="none" opacity="${1 - ph}"/>`; }).join('') : '') : '') + `</g>`,
  // a thrown bucket-load: blob arcs from (x,y) in dir, then bursts (u 0..1.3)
  throwW: (x, y, u, dir = 1, gold = 0, dist = 520, up = 360) => { if (u <= 0 || u > 1.3) return ''; const k = Math.min(1, u), px = x + dir * dist * k, py = y - up * 4 * k * (1 - k) + 40 * k;
    const col = gold ? '#ffc21a' : '#8fd0f6';
    if (u < 1) return Array.from({ length: 5 }, (_, i) => `<ellipse cx="${px - dir * i * 34}" cy="${py + i * 10 * (1 - k)}" rx="${70 - i * 10}" ry="${40 - i * 5}" fill="${col}" stroke="${INK}" stroke-width="6" opacity="${1 - i * .12}"/>`).join('');
    const v = (u - 1) / .3; return Array.from({ length: 10 }, (_, i) => { const a = -PI * (i / 9); return `<circle cx="${px + cos(a) * 260 * v}" cy="${py + sin(a) * 200 * v + 200 * v * v}" r="${26 * (1 - v * .6)}" fill="${col}" stroke="${INK}" stroke-width="5"/>`; }).join(''); },
  // big flickering flame cluster (screen space)
  flames: (x, y, t, s = 1, n = 5) => `<g transform="translate(${x},${y}) scale(${s})">` + Array.from({ length: n }, (_, i) => { const dx = (i - (n - 1) / 2) * 70, h = 220 + 90 * sin(t * 17 + i * 1.7) + 50 * sin(t * 29 + i), w = 64 + 10 * sin(t * 11 + i);
    const sw = 22 * sin(t * 13 + i * 2); return `<path d="M${dx - w},0 Q${dx - w * 1.1},${-h * .5} ${dx + sw},${-h} Q${dx + w * 1.1},${-h * .5} ${dx + w},0 Z" fill="#ff5a1a" stroke="${INK}" stroke-width="7"/>` +
      `<path d="M${dx - w * .55},0 Q${dx - w * .6},${-h * .35} ${dx + sw * .6},${-h * .62} Q${dx + w * .6},${-h * .35} ${dx + w * .55},0 Z" fill="#ffb21a"/><path d="M${dx - w * .25},0 Q${dx},${-h * .3} ${dx + w * .25},0 Z" fill="#fff0a0"/>`; }).join('') +
    [0, 1, 2, 3].map(i => { const ph = (t * 1.1 + i / 4) % 1; return `<circle cx="${(i - 1.5) * 80 + 40 * sin(t * 3 + i)}" cy="${-300 - 420 * ph}" r="${8 + 6 * (i % 2)}" fill="#ffd23a" opacity="${1 - ph}"/>`; }).join('') + `</g>`,
  smoke: (x, y, t, s = 1, n = 5) => `<g transform="translate(${x},${y}) scale(${s})">` + Array.from({ length: n }, (_, i) => { const ph = (t * .35 + i / n) % 1;
    return `<circle cx="${60 * sin(ph * 5 + i) + 160 * ph}" cy="${-700 * ph}" r="${70 + 140 * ph}" fill="${i % 2 ? '#5a5658' : '#7a7476'}" stroke="${INK}" stroke-width="6" opacity="${.85 * (1 - ph)}"/>`; }).join('') + `</g>`,
  // sale contract scroll; signed 0..1 draws the scribble; open 0..1 unrolls
  deed: (a = 0, s = 1, signed = 0, open = 1, title = 'SALE') => (x, y) => { const L = 60 + 230 * open; return `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">` +
    `<rect x="-110" y="${-L}" width="220" height="${L}" fill="#f4e6c0" stroke="${INK}" stroke-width="6"/>${ln(`M-124,${-L} L124,${-L}`, 18, '#b88a4a')}${ln('M-124,0 L124,0', 18, '#b88a4a')}` +
    (open > .6 ? txt(0, -L + 60, title, 46, '#b8302a') + ln(`M-70,${-L + 100} L70,${-L + 100} M-70,${-L + 135} L50,${-L + 135} M-70,${-L + 170} L60,${-L + 170}`, 3, '#8a7a5a') : '') +
    (signed > 0 ? `<path d="M-70,-40 q20,-40 40,0 t40,0 t40,-10" stroke="#2a2a6a" stroke-width="7" fill="none" stroke-dasharray="200" stroke-dashoffset="${200 * (1 - clamp(signed))}"/><circle cx="70" cy="-40" r="20" fill="#c8302a" stroke="${INK}" stroke-width="4"/>` : '') + `</g>`; },
  // hand-held price board: Roman numeral + small arabic value; flash > 0 makes it wobble after a change
  board: (num = 'M', val = '1000', s = 1, flash = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${flash > 0 && flash < 1 ? 10 * sin(flash * 20) * (1 - flash) : 0}) scale(${s})">${ln('M0,0 L0,-120', 9, '#6a4a2a')}` +
    `${box(-150, -330, 300, 220, '#f4e6c0', 12)}${txt(0, -205, num, 110, '#b8302a')}${txt(0, -135, val, 40, INK)}</g>`,
  keys: (n = 3, s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><circle r="30" fill="none" stroke="${INK}" stroke-width="12"/><circle r="30" fill="none" stroke="#d8a840" stroke-width="6"/>` +
    Array.from({ length: n }, (_, i) => { const q = -40 + i * 40; return `<g transform="rotate(${q})">${ln('M0,30 L0,110', 9, '#d8a840')}${ln('M0,96 L18,96 M0,82 L14,82', 6, '#d8a840')}</g>`; }).join('') + `</g>`,
  // map of Rome: the Tiber, 7 hills, a grid of blocks; n blocks turn gold (owned)
  map: (n = 0, s = 1, a = 0, t = 0) => (x, y) => { let b = ''; for (let i = 0; i < 48; i++) { const cx = -230 + (i % 8) * 64, cy = -330 + Math.floor(i / 8) * 52, own = ((i * 29) % 48) < n;
      b += `<rect x="${cx}" y="${cy}" width="48" height="36" rx="4" fill="${own ? '#f2c230' : '#d8c8a0'}" stroke="${INK}" stroke-width="4"/>` + (own ? txt(cx + 24, cy + 28, 'C', 26, '#b8302a') : ''); }
    return `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-270, -380, 540, 400, '#efe0b8', 10)}<path d="M-270,-60 Q-120,-200 -10,-120 Q120,-30 270,-250" stroke="#6ab0e0" stroke-width="26" fill="none"/>${b}` +
      txt(0, -15, 'ROMA', 44, '#b8302a') + `</g>`; },
  coinRain: (x, y, t, u = 1, n = 10, w = 600) => u <= 0 ? '' : Array.from({ length: n }, (_, i) => { const ph = (t * .9 + i / n) % 1; return MP.coin(.6 + .2 * (i % 3))(x - w / 2 + (i * 173) % w, y + 900 * ph - 300); }).join(''),
  // molten gold stream from (x,y) down len px
  pour: (x, y, t, len = 400, u = 1) => u <= 0 ? '' : `<path d="M${x - 16},${y} Q${x - 22},${y + len * .5} ${x - 10 + 6 * sin(t * 30)},${y + len} L${x + 14 + 6 * sin(t * 30)},${y + len} Q${x + 22},${y + len * .5} ${x + 16},${y} Z" fill="#ffc21a" stroke="${INK}" stroke-width="6"/>` +
    [0, 1, 2].map(i => { const ph = (t * 2 + i / 3) % 1; return `<circle cx="${x + 30 * sin(i * 3 + t * 5)}" cy="${y + len + 20 - 40 * ph}" r="${14 * (1 - ph)}" fill="#ffe27a" stroke="${INK}" stroke-width="3"/>`; }).join(''),
  goldDrip: (x, y, u = 1, t = 0) => u <= 0 ? '' : `<g transform="translate(${x},${y})" opacity="${clamp(u * 2)}"><path d="M-150,-40 Q-160,${-120} 0,-150 Q160,-120 150,-40 L150,${60 * clamp(u)} Q120,${120 * clamp(u)} 100,${40 * clamp(u)} L60,${160 * clamp(u)} Q40,${200 * clamp(u)} 20,${150 * clamp(u)} L-30,${90 * clamp(u)} Q-60,${180 * clamp(u)} -90,${80 * clamp(u)} L-150,${60 * clamp(u)} Z" fill="#ffc21a" stroke="${INK}" stroke-width="7"/>` +
    `<path d="M-90,-110 Q-40,-140 20,-130" stroke="#fff3b0" stroke-width="10" fill="none"/></g>`,
  arrow: (x, y, a = 20, s = 1) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${ln('M0,0 L-170,0', 6, '#7a5a3a')}<path d="M0,-14 L30,0 L0,14 Z" fill="#9aa2ac" stroke="${INK}" stroke-width="4"/><path d="M-170,0 L-200,-20 L-150,0 L-200,20 Z" fill="#e8e0d0" stroke="${INK}" stroke-width="4"/></g>`,
  hammer: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${ln('M0,40 L0,-170', 10, '#8a5a32')}${box(-60, -210, 120, 50, '#8a8e96', 8)}</g>`,
  tablet: (txt_ = 'RENT', s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-120, -170, 240, 170, '#8a5a32', 10)}${box(-100, -150, 200, 130, '#3a3030', 6)}${txt(0, -95, txt_, 40, '#f2c230')}${txt(0, -45, 'X / MONTH', 26, '#ffffff')}</g>`,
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


// THE MAN WHO BOUGHT BURNING HOUSES (Rome, Crassus): per-second acting (t = scene-local). MORE ACTION + NATURAL MOTION.
// running gag: Earl the fireman keeps trying to throw his bucket and the rich man keeps stopping him ("NOT YET!"); he finally throws it after the deal; at the end his bucket holds molten gold ("NOW?").
const appear = (t, t0, T = .45) => (t - t0) / T;
const up2 = (y = 120) => [{ lx: -160, ly: y, over: true, bow: .2 }, { lx: 160, ly: y, over: true, bow: .2 }];
const point = (dir = 1, up = 0) => ({ lx: dir * 330, ly: 330 - up, over: true, bow: .15 });
const LABEL = (t, t0, s, x = 0, y = -700, col = '#ffd23a', T = 2.6) => t > t0 && t < t0 + T ? FX2.label(x, y, s, 110, (t - t0) / .3, col) : '';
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


// ---- CRASSUS helpers
const FP = (c, n, def = [0, -600]) => { const p = pt(c, n, def); return [Math.max(-2400, Math.min(2400, p[0])), Math.max(-1320, Math.min(1080, p[1]))]; };
const FIRE = (c, names, t, s = 1, defs = []) => names.map((n, i) => { const [x, y] = FP(c, n, defs[i] || [600 + 300 * i, -800]); return CR.flames(x, y + 40, t + i * .7, s * (i % 2 ? .8 : 1)); }).join('');
const SMK = (c, n, t, s = 1, def = [600, -1000]) => { const [x, y] = FP(c, n, def); return CR.smoke(x, y, t, s); };
const STOP = (dir = 1) => ({ lx: dir * 330, ly: 250, over: true, bow: .15 });          // flat palm out: NOT YET!
const PAILH = (dir = 1) => ({ lx: dir * 150, ly: 470, over: true, bow: .4 });           // bucket held low, ready
// Earl's bucket swing: 0..1 wind-up (back), 1..2 forward throw; returns the bucket hand + the pail angle
const SWING = (u, dir = 1) => { if (u < 1) { const k = ease.out(clamp(u)); return [{ lx: dir * (150 - 330 * k), ly: 470 - 150 * k, over: true, bow: .3 }, -dir * 60 * k]; }
  const k = ease.out(clamp(u - 1)); return [{ lx: dir * (-180 + 520 * k), ly: 320 - 180 * k, over: true, bow: .2 }, dir * (-60 + 160 * k)]; };
const NOTYET = (t, t0, x = -200, y = -330) => W_(t, t0, 'NOT YET!', x, y, '#ff5a3a', -6, .9, 76);
const NOW_ = (t, t0, x = 0, y = -330) => W_(t, t0, 'NOW?', x, y, '#ffffff', 6, .7, 74);
const KO_ = (ch, dir, t, t0, o = {}) => FALLN(ch, '34', dir, t, t0, o);
const PANIC = (t, sp = 15) => MILL(t, sp, 200);
const RUNX = (t, a, b, T) => a + (b - a) * (k => k * k * (3 - 2 * k))(clamp(t / T));

const ACT = {
  // 1. street, a block on fire. "In ancient Rome (.44), a rich man (1.24) ran up (1.70) to a burning house (2.40) with five hundred men (3.22), and they just stood there (4.78), watching (5.54) it burn (6.02)."
  // the owner (lady) flaps in panic in front of the burning block -> the rich man sprints in, skids to a stop, waves "500 MEN"; Earl winds up his bucket -> the rich man's palm shoots out: NOT YET!;
  // he folds his arms and watches, smiling; Earl watches with him, bucket dripping; the lady: WHAT?!
  '1:r01_hank': (t, c) => { const { ch } = c, inT = 1.45, arrive = 2.35, block = 4.2, fold = 4.75;
    if (t < inT) return { hide: true };
    if (t < arrive) { const P = walk(ch, t - inT, { T: .16, S: 70, dir: -1, x0: 393 * (arrive - inT) / .9 * .9 + 0, face: 'k:smirk', hands: PANIC(t, 18) });
      P.x = RUNX(t - inT, 400, 0, arrive - inT); return { P }; }
    const skid = t < arrive + .35, mob = t > 3.1 && t < 3.9, bl = t > block && t < fold + .1, arms = t > fold;
    const hands = skid ? [{ lx: -260, ly: 300, over: true, bow: .2 }, { lx: 200, ly: 240, over: true, bow: .2 }] : mob ? [{ lx: 260, ly: 110 + 20 * sin(t * 14), over: true, bow: .2 }, { lx: 120, ly: 440, over: true, bow: .4 }] :
      bl ? [STOP(-1), REST] : arms ? [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, face: bl ? 'k:angry' : arms ? (t > 5.5 ? 'delight' : 'k:smirk') : mob ? 'proud' : 'k:smirk', blink: blink(t, 2.3), rot: skid ? 10 * Math.exp(-(t - arrive) * 6) * cos((t - arrive) * 20) : 0,
      head: arms ? 6 * sin(t * 3) : 0 }, breathe(t, 3) + squash(t, arrive));
    return { P, front: W_(t, 3.15, '500 MEN!', 160, -360, '#ffd23a', 6, .9, 66) + NOTYET(t, block, -220, -330) + W_(t, 5.6, 'HMM, NICE.', 60, -330, '#ffffff', 6, .9, 54) }; },
  '1:r01_earl': (t, c) => { const { ch } = c, wind = 3.75, block = 4.25, u = (t - wind) / .25;
    const winding = t > wind && t < block, stopped = t > block, droop = t > 5.0;
    const [hb, pa] = winding ? SWING(Math.min(1.4, u), 1) : [stopped ? { lx: 120 + (droop ? 0 : 60), ly: droop ? 500 : 280, over: true, bow: .4 } : PAILH(1), stopped ? (droop ? 10 : 40) : 0];
    const P = stand(ch, '34', 1, { hands: [t < 1.5 ? { lx: -120, ly: 440, over: true, bow: .5 } : REST, hb], held: [{ hand: 1, over: true, svg: CR.pail(pa, 1, .8) }],
      face: stopped ? (droop ? 'tired' : 'confused') : winding ? 'strain' : t > 1.7 ? 'k:happy' : 'scream', blink: blink(t, 2.1), rot: winding ? -8 : 0 }, breathe(t, 3) + preJump(t, wind));
    return { P, front: W_(t, 3.8, 'HUP!', 0, -330, '#ffffff', -6, .45, 60) + W_(t, 4.9, '...OK?', 60, -320, '#ffffff', 6, .9, 56) + (stopped && t < 4.7 ? FX2.drips(140, 300, t) : '') }; },
  '1:r01_lady': (t, c) => { const { ch } = c, wh = t > 5.3;
    const hands = wh ? [{ lx: -200, ly: 230, over: true, bow: .3 }, { lx: 200, ly: 230, over: true, bow: .3 }] : PANIC(t, 16);
    const P = stand(ch, '34', -1, { hands, face: wh ? 'jawdrop' : 'scream', blink: null, head: wh ? 0 : 8 * sin(t * 18), rot: wh ? 0 : 4 * sin(t * 9) }, breathe(t, 2) + (wh ? 0 : 20 * abs(sin(t * 9))));
    return { P, back: '', front: FIRE(c, ['win', 'house'], t, 1.1, [[-300, -900], [200, -1250]]) + SMK(c, 'roof', t, 1.1, [200, -1300]) + LABEL(t, .15, 'ANCIENT ROME', 0, -640, '#ffd23a', 2.0) +
      W_(t, .4, 'HELP!', -120, -340, '#ffffff', -8, 1.0, 76) + W_(t, 5.4, 'WHAT?!', 0, -340, '#ffffff', 6, 1.0, 76) }; },

  // 2. wide street. "Because Rome (.62) had no fire brigade (1.36), and its tall (2.68), cramped (3.32) apartment blocks (3.88) caught fire (4.58) all the time (5.32)."
  // Earl tries again -> NOPE (the rich man doesn't even look, just lifts a finger); the lady runs left and right; NO FIRE BRIGADE / FIRE! EVERY DAY
  '2:r02_hank': (t, c) => { const { ch } = c, nope = 1.45;
    const hands = t > nope && t < 2.4 ? [{ lx: -230, ly: 180, over: true, bow: .2 }, REST] : t > 3.2 ? [{ lx: 40, ly: 300, over: true, bow: .5 }, { lx: 150, ly: 320 + 10 * sin(t * 9), over: true, bow: .3 }] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const P = stand(ch, '34', -1, { hands, face: t > 3.2 ? 'sideeye' : 'k:smirk', blink: blink(t, 2.4), head: t > 3.2 ? -10 : 0 }, breathe(t, 3));
    return { P, front: W_(t, nope + .05, 'NOPE.', -200, -320, '#ff5a3a', -6, .9, 66) + W_(t, 3.5, '*polish*', 160, -260, '#ffffff', 6, 1.0, 46) }; },
  '2:r02_earl': (t, c) => { const { ch } = c, wind = 1.0, stop = 1.45, u = (t - wind) / .22;
    const winding = t > wind && t < stop, sad = t > stop;
    const [hb, pa] = winding ? SWING(Math.min(1.3, u), 1) : [sad ? (t > 3.6 && t < 4.6 ? { lx: 100, ly: 160, over: true, bow: .3 } : PAILH(1)) : PAILH(1), 0];
    const P = stand(ch, '34', 1, { hands: [sad && t > 3.6 && t < 4.6 ? { lx: -60, ly: 280, over: true, bow: .5 } : REST, hb], held: [{ hand: 1, over: true, svg: CR.pail(pa, 1, .8) }], face: sad ? (t > 3.6 ? 'wail' : 'tired') : 'strain', blink: blink(t, 2) }, breathe(t, 3) + preJump(t, wind));
    return { P, front: NOW_(t, .55, 40, -330) + W_(t, 3.7, 'PLEASE!', 0, -330, '#ffffff', 6, .8, 60) }; },
  '2:r02_lady': (t, c) => { const { ch } = c, T = 1.3, ph = (t % (2 * T)) / T, d = ph < 1 ? 1 : -1, x = ph < 1 ? -260 + 520 * ph : 260 - 520 * (ph - 1);
    const P = walk(ch, t, { T: .14, S: 60, dir: d, x0: 0, face: 'scream', hands: PANIC(t, 18) }); P.x = x;
    return { P, front: FIRE(c, ['house', 'roof', 'win'], t, 1.3, [[400, -900], [400, -1300], [100, -800]]) + SMK(c, 'roof', t, 1.6, [400, -1300]) +
      LABEL(t, 1.3, 'NO FIRE BRIGADE', 0, -640, '#ffffff', 2.3) + LABEL(t, 4.25, 'FIRES EVERY DAY', 0, -640, '#ff7a3a', 1.7) }; },

  // 3. the offer. "So while the owner (.92) panicked (1.08), the rich man (1.84) made her an offer (2.88): sell me (3.56) your house (4.08), right now (4.64), for almost nothing (5.48)."
  // the lady panics -> the rich man glides in front of her and UNROLLS a contract (SALE); taps the ground for "right now"; holds up ONE coin; Earl tries again behind -> collar-yank
  '3:r03_hank': (t, c) => { const { ch } = c, unroll = 2.6, collar = 1.4, coin = 5.35;
    const yank = t > collar && t < collar + .6;
    const hands = yank ? [REST, { lx: 300, ly: 240, over: true, bow: .2 }] : t < unroll ? [{ lx: -40, ly: 380, over: true, bow: .6 }, REST] :
      t > coin ? [{ lx: -190, ly: 480, over: true, bow: .4 }, { lx: -200, ly: 150, over: true, bow: .2 }] : t > 4.55 && t < 5.2 ? [{ lx: -190, ly: 480, over: true, bow: .4 }, { lx: -320, ly: 560 + 40 * sin(t * 30), over: true, bow: .2 }] : [{ lx: -190, ly: 480, over: true, bow: .4 }, { lx: -60, ly: 400, over: true, bow: .5 }];
    const held = t > unroll ? [{ hand: 0, over: true, svg: CR.deed(-6, .7, 0, clamp((t - unroll) / .4)) }, ...(t > coin ? [{ hand: 1, over: true, svg: MP.coin(.6) }] : [])] : [];
    const P = stand(ch, '34', -1, { hands, held, face: yank ? 'k:angry' : t > 3.4 ? 'k:smirk' : 'sideeye', blink: blink(t, 2.4), head: t > coin ? 8 : 0 }, breathe(t, 3) + preJump(t, unroll) + squash(t, coin));
    return { P, shift: [yank ? 40 : 0, jump(t, unroll, .3, 50)], front: W_(t, collar + .05, 'NOT YET!', 260, -340, '#ff5a3a', 6, .8, 66) + W_(t, 3.6, 'SELL?', -160, -350, '#ffd23a', -6, .8, 70) +
      W_(t, 4.65, 'RIGHT NOW!', -150, -340, '#ffffff', -6, .7, 60) + W_(t, coin + .05, '1 COIN', -230, -330, '#ffd23a', -6, 1.0, 66) + (t > coin ? FX2.stars(-200, 60, t) : '') }; },
  '3:r03_earl': (t, c) => { const { ch } = c, wind = .9, yank = 1.4;
    const winding = t > wind && t < yank, pulled = t > yank && t < yank + .6;
    const [hb, pa] = winding ? SWING(Math.min(1.3, (t - wind) / .25), -1) : [PAILH(-1), 0];
    const P = stand(ch, '34', -1, { hands: [hb, pulled ? { lx: 200, ly: 250, over: true, bow: .3 } : REST], held: [{ hand: 0, over: true, svg: CR.pail(pa, 1, .8) }], face: pulled ? 'scream' : winding ? 'strain' : t > 3 ? 'sus' : 'k:happy', blink: blink(t, 2), rot: pulled ? 14 : 0 }, breathe(t, 3));
    return { P, shift: [pulled ? 120 * sin(PI * (t - yank) / .6) : 0, 0], front: NOW_(t, .5, 0, -330) + W_(t, yank + .05, 'GLK!', 100, -260, '#ffffff', 6, .5, 56) + FIRE(c, ['win', 'house'], t, 1.0, [[-500, -900], [-500, -1250]]) }; },
  '3:r03_lady': (t, c) => { const { ch } = c, read = t > 3.0;
    const hands = read ? [{ lx: 100, ly: 230, over: true, bow: .4 }, { lx: 40, ly: 300, over: true, bow: .5 }] : PANIC(t, 17);
    const P = stand(ch, '34', 1, { hands, face: t > 5.4 ? 'jawdrop' : read ? 'confused' : 'scream', blink: read ? blink(t, 2) : null, head: read ? 0 : 8 * sin(t * 18), rot: read ? 0 : 5 * sin(t * 10) }, breathe(t, 2) + (read ? 0 : 18 * abs(sin(t * 10))));
    return { P, front: W_(t, .6, 'AAAH!', 0, -340, '#ffffff', -8, .9, 70) + W_(t, 5.55, '1 COIN?!', 80, -340, '#ffffff', 6, .9, 64) }; },

  // 4. quote (mocker, +3): "Who (.07) buys (.37) a house (.75) that's on fire (1.33)?!"  the lady laughs in his face, slaps her knee; Earl laughs along -> one glare and he stops
  '4:r04_lady': (t, c) => { const { ch } = c, pt_ = t < .8;
    const hands = pt_ ? [point(1, 120), { lx: -60, ly: 470, over: true, bow: .5 }] : [{ lx: 60, ly: 600 + 40 * sin(t * 22), over: true, bow: .5 }, { lx: -40, ly: 330, over: true, bow: .5 }];
    const P = stand(ch, '34', 1, { hands, face: 'k:happy', blink: null, rot: pt_ ? -6 : 12 + 6 * sin(t * 20), head: 10 * sin(t * 18) }, breathe(t, 2) + 14 * abs(sin(t * 18)));
    return { P, front: W_(t, .1, 'HA HA HA!', -40, -350, '#ffffff', -8, 2.0, 66) + FIRE(c, ['win'], t, 1.0, [[300, -900]]) }; },
  '4:r04_hank': (t, c) => { const { ch } = c, glare = t > 1.2;
    const P = stand(ch, '34', -1, { hands: [{ lx: -170, ly: 480, over: true, bow: .4 }, { lx: -40, ly: 400 - (t > .6 && t < 1.0 ? 40 * abs(sin(t * 30)) : 0), over: true, bow: .5 }], held: [{ hand: 0, over: true, svg: CR.deed(-6, .7, 0, 1) }],
      face: glare ? 'k:angry' : 'sideeye', blink: null, head: glare ? -10 : 0 }, breathe(t, 3));
    return { P, front: W_(t, .65, 'tap tap', -200, -150, '#ffffff', -6, .5, 44) + (glare ? W_(t, 1.25, '...', 120, -330, '#ffffff', 6, .9, 70) : '') }; },
  '4:r04_earl': (t, c) => { const { ch } = c, stopL = t > 1.3;
    const P = stand(ch, '34', -1, { hands: [stopL ? { lx: -40, ly: 300, over: true, bow: .5 } : { lx: -60, ly: 560 + 30 * sin(t * 22), over: true, bow: .5 }, PAILH(1)], held: [{ hand: 1, over: true, svg: CR.pail(0, 1, .75) }],
      face: stopL ? 'awkward' : 'k:happy', blink: blink(t, 2), rot: stopL ? 0 : 8 * sin(t * 20) }, breathe(t, 3) + (stopL ? 0 : 12 * abs(sin(t * 18))));
    return { P, front: (stopL ? W_(t, 1.35, 'ahem', 0, -300, '#ffffff', 6, .8, 50) : W_(t, .2, 'HEH HEH', 0, -320, '#ffffff', 6, 1.0, 50)) }; },

  // 5. it spreads. "But the flames (.61) kept spreading (1.15), and with every house (2.11) that caught (2.85), his price (3.35) went down (3.83)."
  // the fire jumps to the next block; the rich man holds up a price board: M -> D -> C -> X (DING each time); the lady's eyes dart between the board and the flames; Earl: NOW? -> NOT YET!
  '5:r05_hank': (t, c) => { const { ch } = c, steps = [[0, 'M', '1000'], [2.1, 'D', '500'], [2.85, 'C', '100'], [3.4, 'X', '10']], cur = steps.filter(s => t >= s[0]).pop(), last = cur[0];
    const st = t > .9 && t < 1.6;
    const hands = st ? [STOP(1), { lx: -180, ly: 300, over: true, bow: .3 }] : [REST, { lx: -180, ly: 300 - (t - last < .15 ? 40 : 0), over: true, bow: .3 }];
    const P = stand(ch, '34', -1, { hands, held: [{ hand: 1, over: true, svg: CR.board(cur[1], cur[2], .8, (t - last) / .6) }], face: st ? 'k:angry' : t > 3.4 ? 'delight' : 'k:smirk', blink: blink(t, 2.3) }, breathe(t, 3) + squash(t, last));
    return { P, front: steps.slice(1).map(s => W_(t, s[0], 'DING!', -260, -480, '#ffd23a', -6, .4, 60)).join('') + W_(t, .95, 'NOT YET!', 220, -330, '#ff5a3a', 6, .7, 66) + LABEL(t, 3.4, 'PRICE: 10', 0, -640, '#ffd23a', 1.1) }; },
  '5:r05_earl': (t, c) => { const { ch } = c, wind = .5;
    const winding = t > wind && t < .95;
    const [hb, pa] = winding ? SWING(Math.min(1.3, (t - wind) / .22), -1) : [PAILH(-1), 0];
    const P = stand(ch, '34', -1, { hands: [hb, t > 1.6 ? { lx: 40, ly: 290, over: true, bow: .5 } : REST], held: [{ hand: 0, over: true, svg: CR.pail(pa, 1, .8) }], face: t > 1.6 ? 'terrified' : winding ? 'strain' : 'sus', blink: blink(t, 2), rot: t > 1.6 ? 4 * sin(t * 20) : 0 }, breathe(t, 3));
    return { P, front: NOW_(t, .1, -40, -330) + (t > 1.6 ? FX.sweat(70, 100, t) : '') }; },
  '5:r05_lady': (t, c) => { const { ch } = c, look = Math.floor(t * 2.6) % 2;
    const hands = t > 3.4 ? [{ lx: -60, ly: 230, over: true, bow: .5 }, { lx: 60, ly: 230, over: true, bow: .5 }] : [{ lx: -40, ly: 300, over: true, bow: .5 }, { lx: 60, ly: 310, over: true, bow: .5 }];
    const P = stand(ch, '34', look ? 1 : -1, { hands, face: t > 3.4 ? 'wail' : 'terrified', blink: null, head: 6 * sin(t * 14) }, breathe(t, 2));
    return { P, front: FIRE(c, ['house', 'house2', 'win'], t, 1.25, [[600, -900], [-300, -900], [400, -800]]) + SMK(c, 'roof', t, 1.4, [500, -1300]) + W_(t, .7, 'IT SPREADS!', 0, -350, '#ff7a3a', -6, 1.0, 62) }; },

  // 6. the deal. "The second she signed (.82), his men (1.46) put the fire out (2.12), his builders (3.04) fixed it up (3.34), and he rented (4.32) it right back (4.90) to her (5.38)."
  // she signs (scribble + seal) -> he snatches the deed and points: NOW! -> Earl, overjoyed, finally hurls the bucket: SPLASH -> hammer: BANG BANG -> the rich man hands her a RENT tablet and holds out his palm; she drops a coin in it
  '6:r06_hank': (t, c) => { const { ch } = c, snatch = .95, go = 1.35, rent = 4.25, paid = 5.1;
    const hands = t < snatch ? [{ lx: 200, ly: 360, over: true, bow: .4 }, REST] : t < go + .6 ? [{ lx: -130, ly: 330, over: true, bow: .4 }, t > go ? point(-1, 140) : REST] :
      t > rent ? [{ lx: 260, ly: 330, over: true, bow: .3 }, { lx: 230, ly: 450, over: true, bow: .4 }] : [{ lx: -130, ly: 400, over: true, bow: .4 }, { lx: 60, ly: 380, over: true, bow: .8 }];
    const held = t < snatch ? [{ hand: 0, over: true, svg: CR.deed(10, .75, clamp((t - .3) / .5), 1) }] : t > rent ? (t < paid ? [{ hand: 0, over: true, svg: CR.tablet('RENT', .7) }] : [{ hand: 1, over: true, svg: MP.coin(.5) }]) : [{ hand: 0, over: true, svg: CR.deed(-10, .75, 1, 1) }];
    const P = stand(ch, '34', t > rent ? 1 : -1, { hands, held, face: t > paid ? 'delight' : t > go ? 'k:smirk' : 'proud', blink: blink(t, 2.4) }, breathe(t, 3) + preJump(t, snatch) + squash(t, paid));
    return { P, shift: [0, jump(t, snatch, .3, 60)], front: W_(t, go + .02, 'NOW!', -220, -340, '#7ad84a', -6, .8, 80) + W_(t, 4.35, 'RENT!', 220, -340, '#ffd23a', 6, .9, 66) + W_(t, paid, 'CLINK!', 260, -200, '#ffd23a', 6, .5, 56) + (t > paid ? FX2.stars(200, 0, t) : '') }; },
  '6:r06_earl': (t, c) => { const { ch } = c, wind = 1.55, out = 2.15, ham = 2.95;
    const u = (t - wind) / .28, swinging = t > wind && t < out + .3;
    let hb, pa = 0, held;
    if (t < wind) { hb = PAILH(1); held = [{ hand: 1, over: true, svg: CR.pail(0, 1, .8) }]; }
    else if (swinging) { [hb, pa] = SWING(Math.min(2, u), 1); held = [{ hand: 1, over: true, svg: CR.pail(pa, u < 1.7 ? 1 : 0, .8) }]; }
    else if (t < ham) { hb = up2(140)[1]; held = [{ hand: 1, over: true, svg: CR.pail(30, 0, .8) }]; }
    else { const bang = ((t - ham) * 4) % 1; hb = { lx: 220, ly: 140 + 200 * ease.in(clamp(bang * 1.6)), over: true, bow: .3 }; held = [{ hand: 1, over: true, svg: CR.hammer(70 * ease.in(clamp(bang * 1.6)) - 20, .8) }]; }
    const happy = t > wind;
    const P = stand(ch, '34', 1, { hands: [t > out && t < ham ? up2(140)[0] : REST, hb], held, face: happy ? (t > ham ? 'proud' : 'delight') : 'starstruck', blink: blink(t, 2), rot: swinging ? -6 : 0 },
      breathe(t, 3) + (t > out && t < ham ? -30 * abs(sin((t - out) * 9)) : 0));
    const bangs = t > ham && t < 4.1 ? [0, 1, 2, 3].map(i => W_(t, ham + i * .25 + .12, 'BANG!', 360 + 30 * i, -100 - 40 * i, '#ffffff', 6 - 4 * i, .25, 52)).join('') : '';
    return { P, front: W_(t, .9, 'NOW?!', 0, -340, '#ffffff', 6, .5, 70) + CR.throwW(300, 140, (t - out + .3) / .45, 1, 0, 700, 480) + W_(t, out + .2, 'SPLASH!', 520, -320, '#8fd0f6', -8, .8, 80) +
      W_(t, out + .4, 'YESSS!', -60, -380, '#7ad84a', -6, .8, 62) + bangs + SMK(c, 'house', t, .9, [500, -1000]) }; },
  '6:r06_lady': (t, c) => { const { ch } = c, sign = t > .25 && t < .9, pay = t > 4.9 && t < 5.3;
    const hands = sign ? [{ lx: -150, ly: 380 + 20 * sin(t * 30), over: true, bow: .4 }, REST] : pay ? [{ lx: -230, ly: 420, over: true, bow: .3 }, REST] : t > 4.3 ? [{ lx: -100, ly: 300, over: true, bow: .5 }, REST] : [REST, REST];
    const P = stand(ch, '34', -1, { hands, held: sign ? [{ hand: 0, over: true, svg: DN.pencil(-30, .7) }] : pay ? [{ hand: 0, over: true, svg: MP.coin(.5) }] : [], face: t > 5.2 ? 'deadInside' : t > 4.3 ? 'jawdrop' : t > 2.2 ? 'k:happy' : 'awkward', blink: blink(t, 2.3) }, breathe(t, 3));
    return { P, front: W_(t, .35, 'scribble', -140, -260, '#ffffff', -6, .6, 44) + W_(t, 5.4, 'MY HOUSE...', 0, -330, '#ffffff', 6, .6, 52) + LABEL(t, .9, 'SOLD!', 0, -640, '#7ad84a', 1.2) + LABEL(t, 4.4, 'NOW RENTING', 0, -640, '#ffd23a', 1.5) }; },

  // 7. the villa. "He did this (.49) again (.67) and again (1.25), until he owned (2.35) a huge chunk (2.87) of the city (3.61)."
  // Earl runs in with deeds + keys, dumps them, runs out, runs in again (AGAIN!); the rich man stamps houses on his map of ROMA, the blocks turn gold; he lifts the map: HALF OF ROME
  '7:r07_hank': (t, c) => { const { ch } = c, stamps = [.6, 1.2, 1.8, 2.3, 2.7], n = Math.round(24 * clamp(t / 3.0)), lift = t > 3.0, st = stamps.find(q => t > q - .1 && t < q + .08);
    const hands = lift ? up2(140) : [{ lx: 140, ly: 480, over: true, bow: .4 }, { lx: 240, ly: st ? 480 : 360, over: true, bow: .3 }];
    const held = lift ? [{ hand: 0, over: true, svg: CR.map(24 + Math.round(10 * clamp((t - 3) / .6)), .75, 0, t) }] : [{ hand: 0, over: true, svg: CR.map(n, .55, -8, t) }, { hand: 1, over: true, svg: P_.stamp(0) }];
    const P = stand(ch, '34', 1, { hands, held, face: lift ? 'delight' : 'k:smirk', blink: blink(t, 2.2), head: lift ? -8 : 10 }, breathe(t, 3) + preJump(t, 3.0));
    return { P, shift: [0, jump(t, 3.0, .35, 70)], front: stamps.map(q => W_(t, q, 'STAMP!', 260, -150, '#b8302a', -6, .3, 50)).join('') + LABEL(t, 2.75, 'A HUGE CHUNK OF ROME', 0, -640, '#ffd23a', 1.5) + (lift ? CR.coinRain(0, -500, t, 1, 8, 900) : '') }; },
  '7:r07_earl': (t, c) => { const { ch } = c, T = 1.0, ph = (t % T) / T, run = Math.floor(t / T);
    const into = ph < .5, x = into ? RUNX(ph, 420, 100, .5) : RUNX(ph - .5, 100, 420, .5), dir = into ? -1 : 1;
    if (t > 3.0) { const P = stand(ch, '34', -1, { x: 150, hands: [{ lx: -150, ly: 300, over: true, bow: .4 }, { lx: 40, ly: 470 + 20 * sin(t * 10), over: true, bow: .5 }], face: 'tired', blink: null, rot: 6 }, breathe(t, 1.2) + 10 * abs(sin(t * 8)));
      return { P, front: CR.keys(9, 1.0, 10)(-120, 960) + FX.sweat(220, 100, t) + W_(t, 3.1, 'PHEW', 200, -320, '#ffffff', 6, .9, 56) }; }
    const P = walk(ch, t, { T: .12, S: 50, dir, x0: 0, face: into ? 'k:happy' : 'scream', hands: into ? [{ lx: -150, ly: 400, over: true, bow: .4 }, { lx: -60, ly: 420, over: true, bow: .4 }] : PANIC(t, 20),
      held: into ? [{ hand: 0, over: true, svg: (x_, y_) => CR.deed(10, .5, 1, 1)(x_ + 30, y_) + CR.keys(3, .7, 0)(x_ - 40, y_ + 60) }] : [] }); P.x = x;
    const pile = Math.min(run, 3);
    return { P, front: CR.keys(2 + pile * 2, 1.0, 10)(-120, 960) + W_(t, .62, 'AGAIN!', 300, -330, '#ffffff', 6, .5, 60) + W_(t, 1.22, 'AND AGAIN!', 300, -330, '#ffffff', -6, .6, 60) }; },

  // 8. the name. "You see (.39), his name was (.93) Marcus Crassus (1.37), the richest man (2.53) in all of Roman history (3.79)."
  // "you see" shrug; the name drops in gold; he throws coins up like confetti; Earl, starstruck, holds a giant coin
  '8:r08_hank': (t, c) => { const { ch } = c, see = t < .9, toss = t > 2.4;
    const hands = see ? shrug(1) : toss ? [{ lx: -150, ly: 120 + 60 * abs(sin(t * 7)), over: true, bow: .2 }, { lx: 150, ly: 120 + 60 * abs(cos(t * 7)), over: true, bow: .2 }] : [{ lx: 60, ly: 380, over: true, bow: .8 }, { lx: -60, ly: 390, over: true, bow: .8 }];
    const P = stand(ch, '34', 1, { hands, face: see ? 'k:smirk' : toss ? 'delight' : 'proud', blink: blink(t, 2.2), head: toss ? -10 : 0 }, breathe(t, 3) + (toss ? 16 * abs(sin(t * 7)) : 0));
    return { P, front: LABEL(t, 1.35, 'MARCUS CRASSUS', 0, -640, '#ffd23a', 2.4) + (toss ? CR.coinRain(0, -700, t, 1, 12, 1000) + LABEL(t, 3.75, 'RICHEST ROMAN EVER', 0, -640, '#ffffff', 1.3) : '') + W_(t, .1, 'YOU SEE...', -100, -340, '#ffffff', -6, .8, 54) }; },
  '8:r08_earl': (t, c) => { const { ch } = c, wow = t > 1.4;
    const P = stand(ch, '34', -1, { hands: [{ lx: -110, ly: 330, over: true, bow: .4 }, { lx: 110, ly: 330, over: true, bow: .4 }], held: [{ hand: 0, over: true, svg: (x, y) => MP.coin(1.6)(x + 110, y - 30) }], face: wow ? 'starstruck' : 'k:happy', blink: wow ? null : blink(t, 2), head: wow ? 6 * sin(t * 6) : 0 }, breathe(t, 3) + jump(t, 1.45, .35, 60));
    return { P, front: W_(t, 1.5, 'WOOOW', 0, -340, '#ffd23a', 6, 1.0, 62) + (wow ? FX2.stars(0, -160, t) : '') }; },

  // 9. the end. "And legend says (.46), when he died (1.68) in battle (2.06), his enemies (2.66) poured (2.96) molten gold (3.26) down his throat (4.46), because he never (5.56) had enough (5.96)."
  // the general (armour) poses bravely -> arrows THUNK around him; Earl walks in with a bucket of glowing gold: NOW? (gag callback) -> he tips it over the general's head: GLUG; the general is coated gold, and on "enough"
  // he holds out his cup: MORE! (then a last look to camera)
  '9:r09_hank': (t, c) => { const { ch } = c, arrows = [1.55, 1.75, 1.95], pour = 3.0, golden = t > 3.3, more = t > 5.5;
    const hands = t < 1.5 ? [{ lx: -60, ly: 470, over: true, bow: .5 }, { lx: 240, ly: 140, over: true, bow: .2 }] : t < pour ? [{ lx: -200, ly: 220, over: true, bow: .3 }, { lx: 200, ly: 220, over: true, bow: .3 }] :
      more ? [{ lx: -60, ly: 470, bow: .6 }, { lx: 280, ly: 300, over: true, bow: .2 }] : [{ lx: -80, ly: 520, bow: .6 }, { lx: 80, ly: 520, bow: .6 }];
    const P = stand(ch, '34', 1, { hands, held: more ? [{ hand: 1, over: true, svg: PM.tin(0, false) }] : [], face: more ? 'heartEyes' : golden ? 'deadInside' : t > 1.5 ? 'terrified' : 'proud', blink: golden ? null : blink(t, 2.3),
      rot: t > 1.5 && t < pour ? 4 * sin(t * 30) : 0 }, breathe(t, 3) + squash(t, pour + .2));
    const arr = arrows.map((q, i) => t > q ? CR.arrow([-260, 300, 120][i], [980, 960, 1000][i], [70, 110, 85][i], .9) + W_(t, q, 'THUNK!', [-260, 300, 120][i], 700, '#ffffff', 6, .35, 46) : '').join('');
    return { P, front: arr + (golden ? CR.goldDrip(0, -60, (t - 3.2) / .8, t) : '') + LABEL(t, .4, 'LEGEND SAYS...', 0, -640, '#ffffff', 1.6) + W_(t, 1.0, 'FOR ROME!', 80, -360, '#ffffff', 6, .5, 60) +
      W_(t, 3.45, 'GLUG!', -200, -300, '#ffd23a', -6, .8, 76) + (more ? W_(t, 5.55, 'MORE!', 220, -360, '#ffd23a', 6, 1.6, 84) + FX7.hearts(0, -300, t, 3) : '') }; },
  '9:r09_earl': (t, c) => { const { ch } = c, inT = 2.2, stop = 2.75, pour = 3.0;
    if (t < inT) return { hide: true };
    if (t < stop) { const P = walk(ch, t - inT, { T: .2, S: 50, dir: -1, x0: 0, face: 'k:happy', hands: [{ lx: -150, ly: 400, over: true, bow: .4 }, REST], held: [{ hand: 0, over: true, svg: CR.pail(0, 2, .85, t) }] }); P.x = RUNX(t - inT, 500, 0, stop - inT); return { P }; }
    const tip = t > pour && t < 4.5, after = t > 4.5;
    const hb = tip ? { lx: -230, ly: -60, over: true, bow: .2 } : after ? REST : { lx: -150, ly: 400, over: true, bow: .4 };
    const P = stand(ch, '34', -1, { hands: [hb, tip ? { lx: -120, ly: 0, over: true, bow: .2 } : after ? (t > 5.6 ? shrug(1)[1] : REST) : REST], held: after ? [] : [{ hand: 0, over: true, svg: CR.pail(tip ? -150 : 0, 2, .85, t) }],
      face: tip ? 'k:happy' : after ? (t > 5.6 ? 'awkward' : 'k:smirk') : 'k:happy', blink: blink(t, 2), rot: tip ? -8 : 0 }, breathe(t, 3) + (tip ? -40 : 0));
    return { P, front: NOW_(t, 2.8, 0, -360) + (tip ? CR.pour(-330, -120, t, 300, 1) : '') + (after && t > 5.6 ? W_(t, 5.7, 'NOW? MORE?', 0, -330, '#ffffff', 6, 1.2, 50) : '') }; },
};
export { ACT };
