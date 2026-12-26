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
let SPM = {}; try { SPM = JSON.parse(_rfs('/home/user/pasteur_build/world/sprites/meta.json', 'utf8')); } catch (e) {} const _spc = {};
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

// ---- MIKE props (the headless chicken, 1945)
// the chicken, standing on ground line gy, facing dir. o: head (bool), walk (phase, rad), peck 0..1, flap 0..1, crow 0..1, preen 0..1, s scale, hearts, bow (bow tie)
const CHK = (x, gy, dir = 1, o = {}) => { const { head = false, walk = null, peck = 0, flap = 0, crow = 0, preen = 0, s = 1, bow = false, t = 0 } = o;
  const bob = walk !== null ? 10 * abs(sin(walk)) : 0, tilt = peck * 38 - crow * 12, L1 = walk !== null ? 26 * sin(walk) : 0;
  const leg = (dx, sw) => `${ln(`M${dx},-70 L${dx + sw},0`, 7, '#e8a020')}${ln(`M${dx + sw - 22},2 L${dx + sw + 26},2 M${dx + sw},2 L${dx + sw + 10},-8`, 5, '#e8a020')}`;
  const nx = 72, ny = -168 - crow * 40, neckTip = [nx + 10 + crow * 8, ny - 46 - crow * 30];
  const wing = `<g transform="translate(-10,-130) rotate(${-flap * 55 * (1 + .4 * sin(t * 40))})"><path d="M0,0 Q-90,-20 -110,30 Q-60,60 10,40 Z" fill="#f4f0e6" stroke="${INK}" stroke-width="7"/>${ln('M-90,22 L-20,30 M-80,38 L-15,42', 3, '#c8c0b0')}</g>`;
  const headSvg = head ? `<g transform="translate(${neckTip[0]},${neckTip[1]})"><circle r="40" fill="#f4f0e6" stroke="${INK}" stroke-width="7"/><path d="M-20,-34 q6,-26 16,-4 q8,-26 18,-2 q10,-20 14,6 Z" fill="#e8342a" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M34,-6 L66,4 L34,14 Z" fill="#f2b020" stroke="${INK}" stroke-width="5"/><path d="M30,16 q8,26 -6,26 q-10,-6 0,-24 Z" fill="#e8342a" stroke="${INK}" stroke-width="4"/><circle cx="14" cy="-8" r="7" fill="${INK}"/></g>`
    : `<g transform="translate(${neckTip[0]},${neckTip[1]})"><ellipse cx="0" cy="0" rx="25" ry="9" fill="#f6c8b0" stroke="${INK}" stroke-width="6"/><ellipse cx="0" cy="-1" rx="12" ry="4" fill="#e89a86"/></g>`;
  const body = `<g transform="rotate(${tilt},40,-90)">` +
    `<path d="M-120,-150 Q-190,-230 -150,-260 Q-120,-200 -100,-190 Q-140,-260 -90,-270 Q-90,-200 -70,-180 Z" fill="#f4f0e6" stroke="${INK}" stroke-width="7"/>` +
    `<ellipse cx="0" cy="-120" rx="125" ry="88" fill="#f8f4ea" stroke="${INK}" stroke-width="8"/><path d="M-80,-70 Q0,-40 90,-80" fill="none" stroke="#d8d0c0" stroke-width="6"/>` +
    `<path d="M50,-170 Q${nx - 10},${ny + 10} ${neckTip[0] - 22},${neckTip[1]} L${neckTip[0] + 22},${neckTip[1]} Q${nx + 40},${ny + 30} 110,-140 Z" fill="#f8f4ea" stroke="${INK}" stroke-width="7"/>` +
    headSvg + (bow ? `<g transform="translate(${neckTip[0] - 4},${neckTip[1] + 50})"><path d="M0,0 L-26,-14 L-26,14 Z M0,0 L26,-14 L26,14 Z" fill="#c8302a" stroke="${INK}" stroke-width="4"/><circle r="7" fill="#c8302a" stroke="${INK}" stroke-width="3"/></g>` : '') +
    `<g transform="rotate(${preen * 30 * sin(t * 18)},0,-130)">${wing}</g></g>`;
  return `<g transform="translate(${x},${gy - bob * s}) scale(${dir * s},${s})"><ellipse cx="0" cy="${4 + bob}" rx="110" ry="16" fill="#000" opacity=".22"/>${leg(-30, -L1)}${leg(30, L1)}${body}</g>`; };
const MK = {
  axe: (a = 0, s = 1) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${ln('M0,60 L0,-300', 12, '#a87a4a')}<path d="M-6,-300 L-110,-330 Q-130,-260 -110,-200 L-6,-230 Z" fill="#b8c0c8" stroke="${INK}" stroke-width="7"/><path d="M-110,-330 Q-130,-260 -110,-200" stroke="#ffffff" stroke-width="6" fill="none"/></g>`,
  head: (x, y, a = 0, s = 1) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><circle r="40" fill="#f4f0e6" stroke="${INK}" stroke-width="7"/><path d="M-20,-34 q6,-26 16,-4 q8,-26 18,-2 q10,-20 14,6 Z" fill="#e8342a" stroke="${INK}" stroke-width="5"/><path d="M34,-6 L66,4 L34,14 Z" fill="#f2b020" stroke="${INK}" stroke-width="5"/><path d="M8,-14 l12,12 M20,-14 l-12,12" stroke="${INK}" stroke-width="5"/></g>`,
  pot: (s = 1, a = 0, steam = 0, t = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-110,-20 L110,-20 L96,120 Q0,140 -96,120 Z" fill="#9aa2ac" stroke="${INK}" stroke-width="8"/>${ln('M-110,10 L-150,0 M110,10 L150,0', 10, '#4a4a50')}<ellipse cx="0" cy="-20" rx="112" ry="22" fill="#5a6068" stroke="${INK}" stroke-width="6"/>` +
    (steam ? [0, 1, 2].map(i => { const ph = (t * .9 + i / 3) % 1; return `<path d="M${-40 + 40 * i},${-40 - 160 * ph} q20,-25 0,-50 q-20,-25 0,-50" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity="${1 - ph}"/>`; }).join('') : '') + `</g>`,
  potHat: (x, y, a = 0) => `<g transform="translate(${x},${y}) rotate(${180 + a})"><path d="M-110,-20 L110,-20 L96,120 Q0,140 -96,120 Z" fill="#9aa2ac" stroke="${INK}" stroke-width="8"/>${ln('M-110,10 L-150,0 M110,10 L150,0', 10, '#4a4a50')}</g>`,
  dropper: (a = 0, s = 1, drip = 0, t = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><rect x="-9" y="0" width="18" height="120" rx="6" fill="#d8eef8" stroke="${INK}" stroke-width="5"/><rect x="-4" y="60" width="8" height="56" fill="#f2c860"/><ellipse cx="0" cy="-10" rx="18" ry="26" fill="#c8302a" stroke="${INK}" stroke-width="5"/>` +
    (drip ? `<circle cx="0" cy="${130 + 50 * ((t * 3) % 1)}" r="9" fill="#f2c860" stroke="${INK}" stroke-width="3"/>` : '') + `</g>`,
  sign: (s = 'MIKE', sc = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${sc})">${box(-130, -110, 260, 110, '#f4e6c0', 8)}${txt(0, -35, s, 64, '#c8302a')}</g>`,
  mag: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-110, -300, 220, 300, '#f4f0e6', 6)}<rect x="-100" y="-290" width="90" height="56" fill="#d8302a"/>${txt(-55, -248, 'LIFE', 38, '#ffffff')}` +
    CHK(0, -40, 1, { s: .55 }) + txt(0, -16, 'HEADLESS!', 26, INK) + `</g>`,
  cash: (s = 1, n = 3) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">` + Array.from({ length: n }, (_, i) => `<g transform="translate(${i * 14 - 14},${-i * 12}) rotate(${-6 + i * 5})">${box(-90, -46, 180, 92, '#8ac87a', 6)}<circle r="26" fill="#d8f0c8" stroke="${INK}" stroke-width="4"/>${txt(0, 12, '$', 34, INK)}</g>`).join('') + `</g>`,
  quarter: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><circle r="40" fill="#c8ccd2" stroke="${INK}" stroke-width="6"/>${txt(0, 14, '25¢', 34, INK)}</g>`,
  lens: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${ln('M0,0 L0,-120', 12, '#5a3a22')}<circle cx="0" cy="-180" r="64" fill="#cfeaf8" fill-opacity=".6" stroke="${INK}" stroke-width="10"/><path d="M-30,-210 Q-10,-226 14,-222" stroke="#ffffff" stroke-width="8" fill="none"/></g>`,
  clip: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-80, -220, 160, 220, '#b88a4a', 8)}${box(-66, -200, 132, 190, '#ffffff', 4)}${ln('M-40,-150 L40,-150 M-40,-110 L30,-110 M-40,-70 L40,-70', 4, '#8a8a90')}</g>`,
  seeds: (x, y, t, n = 7) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x - 90 + (i * 37) % 180}" cy="${y - (i * 13) % 20}" rx="9" ry="6" fill="#e8c060" stroke="${INK}" stroke-width="3"/>`).join(''),
  feathers: (x, y, u) => u <= 0 || u > 1.2 ? '' : Array.from({ length: 6 }, (_, i) => { const a = -PI * (.1 + .8 * i / 5); return `<path transform="translate(${x + cos(a) * 200 * u},${y + sin(a) * 160 * u + 260 * u * u}) rotate(${u * 300 + i * 60})" d="M0,-30 Q20,0 0,30 Q-20,0 0,-30 Z" fill="#f8f4ea" stroke="${INK}" stroke-width="4" opacity="${clamp(1.2 - u)}"/>`; }).join(''),
  // X-ray inset: chicken neck with brain stem, axe path missing it
  xray: (x, y, u, t = 0, miss = 0) => { if (u <= 0) return ''; const k = ease.back(clamp(u));
    return `<g transform="translate(${x},${y}) scale(${k})">${box(-280, -250, 560, 420, '#1e3a4a', 18)}<path d="M-40,160 Q-60,0 -10,-120 Q10,-160 50,-150 Q90,-130 70,-80 Q40,0 50,160 Z" fill="#2e5a70" stroke="#9ad0f0" stroke-width="6"/>` +
      `<ellipse cx="30" cy="-150" rx="56" ry="40" fill="none" stroke="#9ad0f0" stroke-width="5" stroke-dasharray="10 8"/><path d="M20,-120 Q16,-60 24,20" stroke="#ffd23a" stroke-width="14" fill="none"/>` + txt(160, -40, 'BRAIN', 34, '#ffd23a') + txt(160, 0, 'STEM', 34, '#ffd23a') +
      (miss > 0 ? `<g opacity="${clamp(miss)}">${ln('M-260,-190 L260,-190', 6, '#ff5a3a')}${txt(-110, -205, 'AXE', 30, '#ff5a3a')}<path d="M200,-215 L250,-165 M250,-215 L200,-165" stroke="#7ad84a" stroke-width="0"/>${txt(0, 140, 'MISSED IT!', 44, '#7ad84a')}</g>` : '') + `</g>`; },
  page: (x, y, u, n) => u <= 0 || u > 1 ? '' : `<g transform="translate(${x + 500 * u},${y - 300 * u + 200 * u * u}) rotate(${u * 200})">${box(-60, -70, 120, 140, '#ffffff', 6)}${txt(0, 20, n, 50, '#c8302a')}</g>`,
};
// ---- UNSINKABLE SAM props (screen/rig coords)
const SM = {
  // floating plank with ripples; bob with t
  plank: (x, y, t, s = 1, a = 0) => { const b = 8 * sin(t * 3), r = 4 * sin(t * 2.3) + a;
    return `<g transform="translate(${x},${y + b}) rotate(${r}) scale(${s})">` + [0, 1].map(i => { const ph = (t * .7 + i / 2) % 1; return `<ellipse cx="0" cy="18" rx="${190 + 160 * ph}" ry="${24 + 18 * ph}" fill="none" stroke="#ffffff" stroke-width="6" opacity="${.8 * (1 - ph)}"/>`; }).join('') +
      `<path d="M-170,-14 L170,-18 L176,14 L-174,18 Z" fill="#a8763e" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${ln('M-150,0 L-40,-2 M10,2 L150,0', 4, '#7a5228')}<circle cx="-130" cy="0" r="5" fill="${INK}"/><circle cx="130" cy="-2" r="5" fill="${INK}"/>` +
      `<path d="M-200,16 Q-100,4 0,16 Q100,28 200,14 L200,40 L-200,40 Z" fill="#3f86ad" opacity=".85"/></g>`; },
  // torpedo running from (x0,y0) to (x1,y1), u 0..1, with a white wake
  torpedo: (x0, y0, x1, y1, u, s = 1) => { if (u <= 0 || u >= 1) return ''; const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, a = Math.atan2(y1 - y0, x1 - x0) * 180 / PI, k = s * (.5 + .7 * u);
    return `<path d="M${x0},${y0} L${x},${y}" stroke="#ffffff" stroke-width="${26 * k}" stroke-linecap="round" opacity=".85"/>` + [0, 1, 2, 3].map(i => `<circle cx="${x - (x - x0) * (.15 + i * .2)}" cy="${y - (y - y0) * (.15 + i * .2)}" r="${16 * k}" fill="#ffffff" opacity=".7"/>`).join('') +
      `<g transform="translate(${x},${y}) rotate(${a}) scale(${k})"><path d="M-110,-18 L80,-18 Q120,0 80,18 L-110,18 Z" fill="#4a4e56" stroke="${INK}" stroke-width="7"/><path d="M-110,-18 L-140,-40 L-140,40 L-110,18 Z" fill="#3a3e46" stroke="${INK}" stroke-width="6"/></g>`; },
  // explosion: water column + fireball + debris, u 0..1.4
  boom: (x, y, u, s = 1, t = 0) => { if (u <= 0 || u > 1.4) return ''; const k = clamp(u / .25), f = clamp(1 - (u - .3) / 1.1);
    let o = `<g transform="translate(${x},${y}) scale(${s})" opacity="${f}">`;
    o += `<path d="M-160,0 Q-200,${-500 * k} -60,${-900 * k} Q0,${-1000 * k} 60,${-900 * k} Q200,${-500 * k} 160,0 Z" fill="#d8eef8" stroke="${INK}" stroke-width="8"/>`;
    o += Array.from({ length: 9 }, (_, i) => { const a = -PI * (i / 8), r = 260 + 120 * (i % 3); return `<circle cx="${cos(a) * r * k}" cy="${sin(a) * r * k - 200 * k}" r="${110 - 30 * (i % 3)}" fill="${i % 2 ? '#ff7a1a' : '#ffc21a'}" stroke="${INK}" stroke-width="7"/>`; }).join('');
    o += `<circle cx="0" cy="${-240 * k}" r="${200 * k}" fill="#fff2a0" stroke="${INK}" stroke-width="8"/>`;
    o += Array.from({ length: 7 }, (_, i) => { const a = -PI * (.1 + .8 * i / 6), d = 700 * u; return `<rect x="${cos(a) * d - 20}" y="${sin(a) * d + 500 * u * u - 12}" width="40" height="24" fill="#5a5e66" stroke="${INK}" stroke-width="4" transform="rotate(${u * 600 + i * 50},${cos(a) * d},${sin(a) * d + 500 * u * u})"/>`; }).join('');
    return o + `</g>`; },
  // binoculars (held)
  bino: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">${[-1, 1].map(d => `<rect x="${d * 34 - 26}" y="-60" width="52" height="100" rx="14" fill="#2a2a30" stroke="${INK}" stroke-width="7"/><ellipse cx="${d * 34}" cy="-60" rx="24" ry="10" fill="#7ab0d0" stroke="${INK}" stroke-width="4"/>`).join('')}<rect x="-12" y="-30" width="24" height="30" fill="#4a4a52" stroke="${INK}" stroke-width="5"/></g>`,
  // long-handled landing net, angle a, optional svg inside the net
  net: (a = 0, inside = '', L = 560) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a})">${ln(`M0,0 L${L},0`, 14, '#a8763e')}` +
    `<g transform="translate(${L + 110},0)"><ellipse rx="110" ry="80" fill="none" stroke="${INK}" stroke-width="14"/><ellipse rx="110" ry="80" fill="none" stroke="#c8a060" stroke-width="7"/>${inside}` +
    `<path d="M-100,10 Q-60,170 0,190 Q60,170 100,10" fill="#e8e0c8" fill-opacity=".35" stroke="#e8e0c8" stroke-width="5"/>${ln('M-60,40 L40,170 M60,40 L-40,170 M-90,90 L90,90', 3, '#e8e0c8')}</g></g>`,
  // wooden sign board with text; strike 0..1 crosses out the first word
  sign: (text, s = 1, a = 0, sz = 64, sub = '') => (x, y) => { const w = Math.max(260, text.length * sz * .62 + 60);
    return `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})">${box(-w / 2, -150, w, 110, '#e8c890', 7)}${txt(0, -76, text, sz, INK)}${sub ? txt(0, -14, sub, sz * .7, '#c83a2a') : ''}</g>`; },
  // semaphore flags pair (held one per hand)
  flagS: (a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a})">${ln('M0,40 L0,-200', 7, '#3a3a40')}<path d="M0,-200 L120,-200 L0,-80 Z" fill="#ffd23a" stroke="${INK}" stroke-width="5"/><path d="M120,-200 L120,-80 L0,-80 Z" fill="#e8402a" stroke="${INK}" stroke-width="5"/></g>`,
  // periscope rising out of the sea (u 0..1 = height)
  scope: (x, y, u, s = 1) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${s})">${box(-14, -300 * u, 28, 300 * u, '#4a4e56', 6)}${box(-14, -300 * u - 40, 60, 40, '#4a4e56', 6)}<rect x="30" y="${-300 * u - 32}" width="22" height="22" fill="#bfe6ff" stroke="${INK}" stroke-width="4"/>` +
    `<ellipse cx="0" cy="0" rx="${70 + 20 * u}" ry="16" fill="none" stroke="#ffffff" stroke-width="6"/></g>`,
  // tiny sailor cap that sits on the cat's head
  cap: (x, y, s = 1, a = 0) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-70,0 Q-70,-50 0,-56 Q70,-50 70,0 Z" fill="#ffffff" stroke="${INK}" stroke-width="7"/>${box(-76, -10, 152, 22, '#24345e', 6)}<circle cx="0" cy="-58" r="12" fill="#c83a2a" stroke="${INK}" stroke-width="4"/></g>`,
  // ship in a bottle falling (prop)
  bottle: (s = 1, a = 0) => (x, y) => `<g transform="translate(${x},${y}) rotate(${a}) scale(${s})"><path d="M-100,-40 Q-110,40 -60,44 L90,44 Q120,40 110,-40 Q100,-60 60,-56 L-60,-56 Q-100,-60 -100,-40 Z M110,-14 L160,-14 L160,10 L110,10 Z" fill="#cfeaf2" fill-opacity=".7" stroke="${INK}" stroke-width="7"/><path d="M-60,30 L60,30 L40,10 L-40,10 Z M0,10 L0,-40 L36,0 Z" fill="#8a5a3a" stroke="${INK}" stroke-width="4"/></g>`,
  // tea cup
  tea: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-46,-50 L46,-50 L36,10 L-36,10 Z" fill="#ffffff" stroke="${INK}" stroke-width="7"/><path d="M46,-36 Q80,-30 44,0" fill="none" stroke="${INK}" stroke-width="7"/><ellipse cx="0" cy="14" rx="66" ry="12" fill="#ffffff" stroke="${INK}" stroke-width="6"/></g>`,
  // ceiling sprinkler rain over x..x+w from top y0 to y1
  rain: (x, w, y0, y1, t, u = 1) => u <= 0 ? '' : Array.from({ length: 16 }, (_, i) => { const ph = (t * 2.2 + i * .37) % 1, xx = x + (i * 61) % w; return `<path d="M${xx},${y0 + (y1 - y0) * ph} l-6,44" stroke="#8fd0f6" stroke-width="9" stroke-linecap="round" opacity="${u * (1 - ph * .4)}"/>`; }).join(''),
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
