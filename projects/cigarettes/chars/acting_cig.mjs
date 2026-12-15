// CIGARETTES "when everyone smoked": per-second acting for the RicksClips puppets (follows CIGARETTES_ACTIONS.md, timed to timeline.json).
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

const ACT1 = {
  // ---------- 1. office in smoke (1.98 s): Hank fans the smoke and coughs; Earl's matches die and a cloud eats his head
  '1:r01_office1': (t, c) => smoker(c.ch, t, 'front', 1, { face: 'tired' }, .3),
  '1:r01_office2': (t, c) => smoker(c.ch, t, '34', -1, { face: 'k:happy', hip: true }, 1.1),
  '1:r01_hank': (t, c) => { const { ch } = c, fan = sin(t * 18), cough = t > 1.25 ? tk([[1.25, 0], [1.4, 1, 'out'], [1.8, .3]], t) : 0;
    return { P: stand(ch, '34', 1, { rot: -6 * cough, hands: [{ lx: 90 + 70 * fan, ly: 250, over: true, bow: .3 }, cough > .2 ? { lx: 60, ly: 300, over: true } : REST], face: cough > .2 ? 'disgust' : 'sideeye', head: -4 + 8 * cough, blink: blink(t, 1.1) }, 10 * cough),
      front: FX2.cloud(160 + 80 * sin(t * 2), 180, .9, .55) + FX2.cough(120, 290, (t - 1.3) / .6, 1) +
        (t > 1.3 ? P_.paper('', .45, 200 * (t - 1.3))(260 + 500 * (t - 1.3), 520 - 300 * (t - 1.3)) : '') }; },
  '1:r01_earl': (t, c) => { const { ch } = c;
    const lit = t < .15 ? 0 : t < .45 ? 1 : t < .75 ? -1 : t < 1.0 ? 1 : -1;   // strike, dies, strike, dies
    const strike = (t > .05 && t < .18) || (t > .66 && t < .8) ? 1 : 0;
    const swallow = tk([[1.15, 0], [1.6, 1, 'out']], t);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330 + 40 * strike, over: true, bow: .5 }, { lx: -10, ly: 330, over: true, bow: .5 }], held: [{ hand: 0, svg: P_.match(lit, -20) }, { hand: 1, svg: P_.cig(-80, false) }],
      face: lit < 0 ? 'confused' : 'k:happy', head: 4, blink: blink(t, 1.3) }, 0),
      front: swallow > 0 ? FX2.cloud(-700 + 680 * swallow, 210, 1.9, .97) : '' }; },

  // ---------- 2. throne room (9.92 s): the leaves arrive, King James reads: nose, brain, lungs. Nobody listened.
  '2:r02_sailor': (t, c) => { const { ch } = c;
    if (t < 2.4) { const up = tk([[.2, 0], [.8, 1, 'out']], t);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 80, ly: 300 - 120 * up, over: true, bow: .5 }, { lx: 150, ly: 320 - 120 * up, bow: .5 }], held: [{ hand: 1, svg: P_.leaf(-10) }], face: 'k:happy', viseme: t > .6 && t < 1.8 ? talk(t) : null }, 0) }; }
    if (t < 8.6) return { P: stand(ch, '34', 1, { hands: [REST, { lx: 120, ly: 420, bow: .6 }], held: [{ hand: 1, svg: P_.leaf(30) }], face: 'k:standard', head: -6, blink: blink(t, 2.1) }, breathe(t, 3)) };
    return smoker(ch, t, '34', 1, { face: 'k:happy' }); },
  '2:r02_king': (t, c) => { const { ch } = c;
    const unroll = tk([[2.1, 0], [3.0, 1, 'out']], t), icons = [['nose', 5.2, -480], ['brain', 6.75, 0], ['lungs', 7.95, 480]];
    const k = seg(t, [0, 5.2, 6.75, 7.95, 8.7]), point = k >= 1 && k <= 3 ? icons[k - 1][2] : null;
    const ring = tk([[8.9, 0], [9.5, 1, 'in']], t), hit = t > 9.5;
    const hands = unroll <= 0 ? [{ lx: -60, ly: 480, over: true, bow: .9 }, { lx: 60, ly: 480, over: true, bow: .9 }]
      : [{ lx: -110, ly: 430, over: true, bow: .6 }, point != null ? { lx: point * .5, ly: -40, bow: .2 } : { lx: 110, ly: 430, over: true, bow: .6 }];
    let fr = unroll > 0 ? P_.longScroll(unroll)(-110, 430) : '';
    for (const [n, t0, x] of icons) fr += FX2.icon(n, x, -330, (t - t0) / .45, 2.1);
    if (t > 8.9) fr += FX2.ring(0, 30 + 60 * ring, 1.4, 1);
    return { P: stand(ch, 'front', 1, { hands, face: hit ? 'deadInside' : unroll > 0 ? (point != null ? 'rage' : 'k:open') : 'sus', viseme: !hit && unroll > 0 && point == null ? talk(t) : null, head: point != null ? -6 : 0, blink: blink(t, 2) }, hit ? 6 : 0), front: fr }; },
  '2:r02_hank_court': (t, c) => { const { ch } = c;
    const nod = [5.3, 6.85, 8.05].reduce((a, t0) => a + Math.max(0, sin(PI * (t - t0) / .35)) * (t > t0 && t < t0 + .35), 0);
    if (t < 8.6) return { P: stand(ch, '34', 1, { hands: [REST, { lx: 110, ly: 440, bow: .6 }], held: [{ hand: 1, svg: P_.pipe(-10, t, false) }], face: 'k:standard', head: -8 + 14 * nod, blink: blink(t, 2.3) }, breathe(t, 3)) };
    const s = tk([[8.6, 0], [8.85, 1, 'out'], [9.2, 0]], t), puff = t > 9.2;
    return { P: stand(ch, '34', 1, { hands: puff ? [REST, toMouth(1, -30)] : shrug(s), held: [{ hand: 1, svg: P_.pipe(-10, t, true) }], face: 'sideeye', head: 4 }, 0),
      front: puff ? FX2.puffs(60, 200, t, 2, .8) : '' }; },
  '2:r02_earl_court': (t, c) => { const { ch } = c;
    const nod = [5.4, 6.95, 8.15].reduce((a, t0) => a + Math.max(0, sin(PI * (t - t0) / .35)) * (t > t0 && t < t0 + .35), 0);
    if (t < 8.8) return { P: stand(ch, '34', -1, { hands: [{ lx: -100, ly: 430, bow: .6 }, REST], held: [{ hand: 0, svg: P_.pipe(10, t, false) }], face: 'k:happy', head: -6 + 14 * nod, blink: blink(t, 1.9, .3) }, breathe(t, 3, 2.4, .3)) };
    if (t < 9.15) return { P: stand(ch, '34', -1, { hands: [toMouth(-1, 30), REST], held: [{ hand: 0, svg: P_.pipe(10, t, true) }], face: 'k:happy', blink: 'closed' }, 0) };
    const u = (t - 9.15) / .75, fly = Math.min(1, u);
    return { who: 'earl_court_x', P: stand(ch, '34', -1, { rot: 10 * sin(t * 30) * (u < .5), hands: [{ lx: -90, ly: 420, bow: .6 }, { lx: -40, ly: 300, over: true }], held: [{ hand: 0, svg: P_.pipe(10, t, true) }], face: 'scream' }, 0),
      front: FX2.cough(-60, 290, u, -1) + FX2.wig(40 + 260 * fly, 120 - 420 * fly + 600 * fly * fly, 200 * fly) }; },

  // ---------- 3. Bonsack's machine (7.05 s): one hand-rolled cigarette vs 120,000 a day; Earl gets buried
  '3:r03_hank_work': (t, c) => { const { ch } = c;
    if (t < 1.6) { const roll = sin(t * 5);
      return { P: stand(ch, '34', 1, { rot: 8, hands: [{ lx: 120 + 10 * roll, ly: 520, over: true, bow: .6 }, { lx: 170 - 10 * roll, ly: 520, over: true, bow: .6 }], held: [{ hand: 1, svg: P_.cig(80 + 20 * roll, false) }], face: 'tired', head: 12, blink: blink(t, 1.6) }, 0) }; }
    if (t < 4.0) { const jump = tk([[1.6, 0], [1.75, 1, 'out'], [2.0, 0]], t);
      return { P: stand(ch, '34', 1, { hands: [{ f: .5, d: -.2 + .3 * jump }, { lx: 170, ly: 500, over: true }], held: [{ hand: 1, svg: P_.cig(80, false) }], face: 'jawdrop', head: -6 }, -50 * jump) }; }
    if (t < 6.2) { const look = sin((t - 4) * 4) > 0;
      return { P: stand(ch, look ? '34' : 'front', 1, { hands: [REST, { lx: 90, ly: 300, over: true, bow: .5 }], held: [{ hand: 1, svg: P_.cig(-90, false) }], face: t > 5.5 ? 'awkward' : 'bruh', head: look ? 6 : -4 }, 0),
        front: FX2.price(260, -80, (t - 5.55) / .35) }; }
    return { P: walk(ch, t - 6.2, { dir: -1, x0: 0, T: .24, S: 60, face: 'deadInside' }), front: FX2.price(260, -80, 2) }; },
  '3:r03_earl_work': (t, c) => { const { ch } = c, belt = pt(c, 'belt', [600, 300]);
    const h = tk([[2.3, 0], [5.4, 1400, 'io']], t), fly = t > 2.0 && t < 5.6;
    if (t < 2.0) { const roll = sin(t * 6);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 100 + 10 * roll, ly: 520, over: true }, { lx: 150 - 10 * roll, ly: 520, over: true }], held: [{ hand: 1, svg: P_.cig(70, false) }], face: 'k:happy', head: 10, blink: blink(t, 1.3) }, 0) }; }
    const panic = sin(t * 22);
    return { P: stand(ch, 'front', 1, { hands: h > 900 ? [{ lx: -60 + 40 * panic, ly: -120, bow: .2 }, REST] : [{ f: .5, d: -.5 + .2 * panic }, { f: .5, d: -.6 - .2 * panic }], face: 'scream', head: 6 * panic }, 0),
      front: (fly ? FX2.flyCig(belt[0], belt[1], 0, 400, t, 8) : '') + FX2.heap(0, G + 10, h, 700) }; },

  // ---------- 4. soldier's ration (3.44 s): biscuit, can, SMOOTH-O; Earl lights up off the lantern and his helmet burns
  '4:r04_hank_sold': (t, c) => { const { ch } = c, R0 = pt(c, 'ration', [500, 500]), E = theirs(c, 'earl_sold', 0, 120);
    const open = tk([[0, 0], [.5, 1, 'out']], t), k = seg(t, [0, .6, 1.0, 1.4, 2.45]);
    const item = [null, P_.biscuit(0), P_.can(0), P_.pack(1)][Math.min(k, 3)];
    let fr = P_.ration(open)(R0[0], R0[1] + 20);
    if (k < 4) { const reach = k === 0 ? at(R0, 0, -60) : { lx: 190, ly: 260, over: true, bow: .4 };
      return { P: stand(ch, '34', 1, { hands: [k === 3 ? { lx: 40, ly: 380, over: true } : REST, reach], held: [...(item ? [{ hand: 1, svg: item }] : []), ...(k === 3 ? [{ hand: 0, svg: P_.biscuit(-10) }] : [])],
        face: k === 3 ? 'confused' : k === 0 ? 'k:standard' : 'sus', head: k === 3 ? 8 * sin(t * 7) : -4, blink: blink(t, 1.4) }, 0), front: fr }; }
    const u = (t - 2.45) / .4;
    return { P: stand(ch, '34', 1, { rot: 10 * Math.min(1, u), hands: [REST, { lx: 260, ly: 220 + 40 * Math.min(1, u), bow: .3 }], held: [{ hand: 1, svg: P_.cup(70 * Math.min(1, u), u < .3) }], face: u > 1 ? 'sideeye' : 'k:smirk' }, 0),
      front: fr + FX2.splash(E[0], E[1], u * .9) }; },
  '4:r04_earl_sold': (t, c) => { const { ch } = c, L = pt(c, 'lantern', [-200, 0]);
    if (t < 1.2) return { P: stand(ch, '34', -1, { rot: -12, hands: [REST, REST], face: 'sus', head: 10, blink: blink(t, 1.1) }, 0) };
    if (t < 1.75) return { P: stand(ch, '34', -1, { rot: -6, hands: [REST, at(L, 30, 120)], held: [{ hand: 1, svg: P_.cig(-30, false) }], face: 'k:happy', head: -12 }, -20) };
    if (t < 2.75) { const hop = abs(sin(t * 14));
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -120, ly: 80, bow: .3 }, { lx: 120, ly: 80, bow: .3 }], face: 'scream' }, -60 * hop), front: FX2.fire(0, 70 - 60 * hop, t, 1.1) }; }
    return { P: stand(ch, 'front', 1, { hands: [REST, REST], face: 'deadInside', blink: blink(t, 1.5) }, 0), front: FX2.drips(0, 120, t) + FX.wisp(30, 20, t) }; },

  // ---------- 5. TV ad (3.71 s): the "doctor" holds up DOCTORS' CHOICE and winks; Hank clicks him off
  '5:r05_doctor': (t, c) => { const { ch } = c;
    if (t > 2.95) return { hide: true, P: stand(ch, 'front', 1, {}) };
    const up = tk([[.9, 0], [1.3, 1, 'back']], t);
    return { P: stand(ch, 'front', 1, { hands: [up > 0 ? { lx: -160, ly: 300 - 200 * up, bow: .3 } : REST, toMouth(1, 40)], held: [{ hand: 1, svg: P_.cig(-20, true, t) }, ...(up > 0 ? [{ hand: 0, svg: P_.sign("DOCTORS'|CHOICE", -6) }] : [])],
      face: up > .5 && sin(t * 5) > .3 ? 'flirty' : 'k:happy', viseme: up <= 0 ? talk(t) : null }, 0) }; },
  '5:r05_hank': (t, c) => { const { ch } = c, S = pt(c, 'screen', [0, -200]);
    const lean = tk([[1.0, 0], [1.4, 1, 'io'], [1.9, 1], [2.1, 0]], t), click = t > 2.75;
    const fr = t > 2.95 && t < 3.6 ? FX2.bang(S[0], S[1] - 40, 'PSHH', (t - 2.95) / .65, 70) + FX.sparkle(S[0], S[1], 1 - (t - 2.95) / .65, 0) : '';
    return { P: seated(ch, c, 'front', 1, .5, { rot: -10 * lean, pivot: [0, SEAT(c)], hands: [REST, click ? { lx: 150, ly: 230, bow: .3 } : { lx: 120, ly: 540, over: true }], held: [{ hand: 1, svg: P_.remote(click ? 70 : 10) }],
      face: t > 1.95 && t < 2.75 ? 'sideeye' : lean > .3 ? 'sus' : 'k:standard', head: t > 1.95 && t < 2.75 ? 6 : -4, blink: blink(t, 1.8) }), front: fr }; },
  '5:r05_earl': (t, c) => { const { ch } = c, wr = sin(t * 16);
    return { P: seated(ch, c, 'front', 1, .5, { hands: [{ lx: -40, ly: 520, over: true, bow: .6 }, { lx: 30 + 20 * wr, ly: 470, over: true, bow: .6 }], held: [{ hand: 0, svg: P_.pad() }, { hand: 1, svg: P_.pencil(30) }],
      face: t > 3.0 ? 'confused' : 'k:happy', head: 12, blink: blink(t, 1.4, .2) }) }; },

  // ---------- 6. smoking on a plane (4.92 s): Hank fans with a magazine, takes the oxygen mask; Earl tries to light up inside his
  '6:r06_stewardess': (t, c) => smoker(c.ch, t, 'front', 1, { face: 'k:happy', hip: true }, .5),
  '6:r06_passenger': (t, c) => { const { ch } = c, drag = tk([[0, 0], [.3, 1], [.9, 1], [1.2, 0], [2.0, 0]], t % 2);
    return { P: seated(ch, c, 'front', 1, .5, { hands: [REST, drag > .3 ? toMouth(1) : { lx: 160, ly: 480, bow: .7 }], held: [{ hand: 1, svg: P_.cig(-20, true, t) }], face: 'tired', blink: blink(t, 2.4) }), front: FX2.puffs(60, 200, t, 3, 1) }; },
  '6:r06_hank': (t, c) => { const { ch } = c, S = pt(c, 'sign', [0, -300]);
    const sign = t > 3.75 ? FX2.label(S[0], S[1] + 130, '1990', 120, (t - 3.75) / .3, '#e84a3a', '#ffffff') : '';
    const haze = FX2.cloud(-200 + 40 * sin(t), 40, 1.6, .45) + FX2.cloud(350 + 40 * sin(t * 1.3), -40, 1.4, .4);
    if (t < .8) return { P: seated(ch, c, 'front', 1, .51, { face: 'sideeye', head: 4, blink: blink(t, 1.5) }), front: haze };
    if (t < 2.2) { const fan = sin(t * 20);
      return { P: seated(ch, c, 'front', 1, .51, { hands: [REST, { lx: 130 + 60 * fan, ly: 240, bow: .3 }], held: [{ hand: 1, svg: P_.magazine(25 * fan) }], face: 'disgust' }), front: haze }; }
    const mask = tk([[2.2, 0], [2.6, 1, 'out']], t), M = lerpP([60, -300], MOUTH(1), mask);
    if (t < 3.6) return { P: seated(ch, c, 'front', 1, .51, { hands: [{ lx: M[0] - 40, ly: M[1] + 20, over: true }, REST], face: 'tired', blink: 'closed' }), front: haze + P_.mask()(M[0] - 10, M[1]) };
    return { P: seated(ch, c, 'front', 1, .51, { hands: [facepalm, REST], face: 'deadInside' }), front: haze + P_.mask()(24, 290) + sign }; },
  '6:r06_earl': (t, c) => { const { ch } = c;
    const lit = t < .2 ? 0 : t < .6 ? 1 : t < 2.3 ? -1 : t < 2.9 ? 0 : t < 3.5 ? 1 : -1, strike = (t > .1 && t < .25) || (t > 2.9 && t < 3.05);
    const drop = tk([[2.2, 0], [2.6, 1, 'out']], t), M = lerpP([-40, -320], MOUTH(1), drop);
    return { P: seated(ch, c, 'front', 1, .51, { hands: [{ lx: 40, ly: 330 + 40 * strike, over: true, bow: .5 }, t > 2.6 ? { lx: 70, ly: 330, over: true } : REST], held: [{ hand: 0, svg: P_.match(lit, -10) }],
      face: t > 3.6 ? 'awkward' : lit < 0 ? 'confused' : 'k:happy', blink: blink(t, 1.3) }), front: t > 2.2 ? P_.mask()(M[0], M[1]) : '' }; },
};

const ACT2 = {
  // ---------- 7. ten seconds to the brain (4.52 s): Hank snaps a cigarette, the countdown runs, DING, he's smoking again
  '7:r07_hank': (t, c) => { const { ch } = c;
    const n = Math.max(0, 10 - Math.floor((t - 1.2) / .22)), tm = t > 1.2 && t < 3.45 ? FX2.timer(0, -220, n, abs(sin(t * PI / .22))) : '';
    const arrow = t > 2.8 && t < 3.6 ? FX2.arrow(40, 300, 20, 160, (t - 2.8) / .5) : '';
    if (t < 1.1) { const snap = tk([[.3, 0], [.55, 1, 'out']], t);
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -40 - 140 * snap, ly: 420 - 60 * snap, over: true, bow: .6 }, { lx: 40 + 140 * snap, ly: 420 - 60 * snap, over: true, bow: .6 }],
        held: snap > .5 ? [{ hand: 0, svg: P_.cig(-40, false) }, { hand: 1, svg: P_.cig(40, false) }] : [{ hand: 0, svg: P_.cig(90, false) }], face: snap > .5 ? 'proud' : 'k:standard' }, 0), front: snap > .4 && snap < 1 ? FX2.bang(0, 300, 'SNAP', snap, 60) : '' }; }
    if (t < 3.45) { const jit = sin(t * 60) * (t > 1.2), tap = abs(sin(t * 26));
      return { P: stand(ch, '34', 1, { rot: 2 * jit, hands: [{ lx: 150, ly: 560 - 30 * tap, over: true, bow: .6 }, toMouth(1)], held: [{ hand: 1, svg: P_.pencil(-80) }], face: t < 2.2 ? 'sus' : 'terrified', head: 3 * jit, blink: blink(t, .5, .1) }, 0),
        front: tm + arrow + FX.sweat(-90, 150, t) }; }
    const d = (t - 3.45) / .55;
    return { P: stand(ch, 'front', 1, { hands: [REST, toMouth(1, -20)], held: [{ hand: 1, svg: P_.cig(-20, true, t) }], face: 'awkward', blink: blink(t, 1.2) }, 0), front: FX2.ding(0, -120, d) + FX2.puffs(60, 200, t, 2, .8) }; },
  '7:r07_earl': (t, c) => { const { ch } = c;
    if (t < 1.25) { const clap = abs(sin(t * 14));
      return { P: stand(ch, '34', -1, { hands: [{ lx: -60 - 50 * clap, ly: 330, over: true, bow: .5 }, { lx: -10 + 30 * clap, ly: 330, over: true, bow: .5 }], face: 'k:happy', viseme: 'AI' }, -12 * clap) }; }
    if (t < 3.6) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 340, over: true, bow: .5 }, { lx: 10, ly: 340, over: true, bow: .5 }], face: 'sus', head: 4, blink: blink(t, 1.6) }, 0) };
    const dn = tk([[3.6, 0], [4.4, 1, 'io']], t);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -60 - 60 * dn, ly: 340 + 220 * dn, over: dn < .5, bow: .6 }, { lx: 10 + 80 * dn, ly: 340 + 220 * dn, over: dn < .5, bow: .6 }], face: 'deadInside' }, 0) }; },

  // ---------- 8. study (6.95 s): the chart, the whistle, the boss stamps DOUBT? on it and hands out leaflets
  '8:r08_scientist': (t, c) => { const { ch } = c, B = pt(c, 'bar_s', [400, 200]);
    if (t < 4.9) { const tap = abs(sin(t * 9));
      return { P: stand(ch, '34', 1, { hands: [REST, at(B, -180 - 20 * tap, 380 + 30 * tap)], held: [{ hand: 1, svg: P_.pointer(40) }], face: 'k:open', viseme: t > .4 && t < 3.5 ? talk(t) : null, head: -4, blink: blink(t, 2) }, 0) }; }
    return { P: stand(ch, 'front', 1, { hands: [{ f: .5, d: -.4 }, { f: .5, d: -.4 }], face: 'terrified' }, 0) }; },
  '8:r08_boss': (t, c) => { const { ch } = c, C = pt(c, 'chart', [-1000, 0]), E = theirs(c, 'earl', 0, 400);
    const X1 = -1000, stampT = 4.95;
    if (t < 3.0) return { hide: true, P: stand(ch, '34', -1, {}) };
    if (t < 4.5) return { P: walk(ch, t - 3.0, { dir: -1, x0: 0, T: .2, S: 133, face: 'evil' }) };
    const lift = tk([[4.5, 0], [4.85, 1, 'out'], [stampT, 0, 'in'], [5.4, 0]], t), done = t > stampT;
    const mark = done ? `<g transform="translate(${C[0]},${C[1] - 20}) rotate(-14) scale(${1 + 1.5 * Math.max(0, 1 - (t - stampT) / .12)})">${box(-230, -80, 460, 130, 'none', 14).replace('fill="none"', 'fill="none" stroke="#d8282a" stroke-width="14"')}${txt(0, 20, 'DOUBT?', 100, '#d8282a')}</g>` : '';
    if (t < 5.6) return { P: stand(ch, '34', -1, { x: X1, rot: -6 * lift, hands: [REST, { lx: -200, ly: 260 - 220 * lift, bow: .3 }], held: [{ hand: 1, svg: P_.stamp(0) }], face: 'evil' }, 0), front: mark + (done && t < 5.4 ? FX2.bang(C[0] + 200, C[1] - 160, 'THUD', (t - stampT) / .45, 60) : '') };
    return { P: stand(ch, '34', -1, { x: X1, hands: [{ lx: -100, ly: 520, bow: .6 }, { lx: -260, ly: 330, bow: .3 }], held: [{ hand: 1, svg: P_.leaflet(-10) }, { hand: 0, svg: P_.leaflet(10) }], face: 'evil', viseme: talk(t) }, 0), front: mark }; },
  '8:r08_hank': (t, c) => { const { ch } = c;
    if (t < 2.4) return { P: stand(ch, '34', -1, { hands: [REST, REST], face: 'k:standard', head: -6, blink: blink(t, 1.8) }, breathe(t, 3)) };
    if (t < 3.8) return { P: stand(ch, '34', -1, { hands: [REST, REST], face: 'jawdrop', head: -8 }, 0), front: FX.note(-60, 230, t * 1.4) };
    return { P: stand(ch, '34', 1, { hands: CROSS, face: 'sideeye', head: 4, blink: blink(t, 1.5) }, 0) }; },
  '8:r08_earl': (t, c) => { const { ch } = c;
    if (t < 5.8) return { P: stand(ch, '34', 1, { hands: [REST, REST], face: t > 2.4 ? 'sus' : 'k:happy', head: -8, blink: blink(t, 1.7, .5) }, breathe(t, 3, 2.4, .5)) };
    const lit = t > 6.3;
    return { P: stand(ch, '34', 1, { hands: [{ lx: 140, ly: 380, over: true }, { lx: 190, ly: 360, over: true }], held: [{ hand: 0, svg: P_.leaflet(-8) }, { hand: 1, svg: P_.match(lit ? 1 : 0, -20) }], face: lit ? 'awkward' : 'k:happy' }, 0),
      front: lit ? FX2.fire(150, 300, t, .55) : '' }; },

  // ---------- 9. newsstand (4.36 s): IT'S OFFICIAL; the pack gets a CAUTION label
  '9:r09_newsboy': (t, c) => { const { ch } = c, w = sin(t * 9);
    return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 170 + 40 * w, ly: 80, bow: .3 }], held: [{ hand: 1, svg: P_.paper('EXTRA!', .5, 10 * w) }], face: 'k:open', viseme: talk(t) }, -10 * abs(w)),
      front: t < 2.2 ? FX2.bang(-220, 40, 'EXTRA!', (t % 1.1) / 1.1, 60, '#ffe08a') : '' }; },
  '9:r09_hank': (t, c) => { const { ch } = c, K = pt(c, 'packs', [300, 600]);
    if (t < .5) return { P: stand(ch, '34', 1, { hands: [REST, at(K, 0, 40)], face: 'k:standard' }, 0) };
    if (t < 2.35) { const o = tk([[.5, 0], [.8, 1, 'back']], t);
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -150, ly: 470, over: true }, { lx: 150, ly: 470, over: true }], held: [{ hand: 0, svg: P_.paper("IT'S OFFICIAL:|SMOKING HARMS", .5 + .65 * o) }].map(h => ({ ...h, svg: (x, y) => h.svg(x + 150, y) })), face: 'jawdrop' }, 0) }; }
    if (t < 3.6) return { P: stand(ch, '34', 1, { hands: [REST, { lx: 140, ly: 330, over: true, bow: .5 }], held: [{ hand: 1, svg: P_.cautionPack(1.1, (t - 2.65) / .3) }], face: t > 2.7 ? 'sideeye' : 'k:standard', head: 6 }, 0),
      front: FX2.bang(160, 150, 'SLAP!', (t - 2.65) / .5, 50, '#ffe08a') };
    const put = tk([[3.6, 0], [3.95, 1, 'io']], t);
    return { P: stand(ch, '34', 1, { hands: [REST, put < 1 ? at(lerpP([140, 330], K, put)) : REST], held: put < 1 ? [{ hand: 1, svg: P_.cautionPack(1.1, 1) }] : [], face: 'k:smirk' }, 0) }; },
  '9:r09_earl': (t, c) => { const { ch } = c;
    if (t < 2.35) { const flip = sin(t * 3);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 60, ly: 420, over: true }, { lx: 180, ly: 420, over: true }], held: [{ hand: 1, svg: P_.paper('', .55, 6 * flip) }], face: 'k:happy', head: 10, blink: blink(t, 1.5) }, 0) }; }
    if (t < 3.7) return { P: stand(ch, '34', 1, { rot: 6, hands: [REST, { lx: 90, ly: 270, over: true, bow: .5 }], held: [{ hand: 1, svg: P_.cautionPack(.9, 1) }], face: 'sus', head: 10 }, 0) };
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 220, ly: 450, bow: .4 }], face: 'deadInside' }, 0) }; },

  // ---------- 10. lab (4.30 s): the list of 7,000 chemicals unrolls as Earl walks off; the ~70 light up red; Earl comes back wrapped in it
  '10:r10_earl': (t, c) => { const { ch } = c;
    if (t < .3) return { P: stand(ch, '34', 1, { hands: [REST, { lx: -150, ly: 420, bow: .5 }], face: 'k:happy' }, 0) };
    if (t < 2.3) return { P: walk(ch, t - .3, { dir: 1, x0: 0, T: .22, S: 70, face: 'k:happy', hands: [{ f: -.2, d: .7 }, REST] }) };
    if (t < 3.2) return { hide: true, P: stand(ch, '34', 1, {}) };
    const w = walk(ch, t - 3.2, { dir: -1, x0: 640, T: .26, S: 60, face: 'ko', hands: [{ lx: -60, ly: 420, over: true }, { lx: 60, ly: 430, over: true }] });
    const X = w.x, wraps = Array.from({ length: 6 }, (_, i) => `<path d="M${X - 130},${360 + i * 90} L${X + 130},${320 + i * 90} L${X + 130},${380 + i * 90} L${X - 130},${420 + i * 90} Z" fill="#fbfaf5" stroke="${INK}" stroke-width="5"/>` + ln(`M${X - 80},${385 + i * 90} L${X + 60},${360 + i * 90}`, 3, i % 2 ? '#ff3a2a' : '#9a968a')).join('');
    return { P: w, front: wraps }; },
  '10:r10_hank': (t, c) => { const { ch } = c, o = c.pts['@earl'] || [700, G, 1], r = o[2] || 1;
    const ex = t < .3 ? -150 : t < 2.3 ? walkX(t - .3, { T: .22, S: 70, dir: 1, x0: 0 }) - 150 : t < 3.2 ? 2000 : walkX(t - 3.2, { T: .26, S: 60, dir: -1, x0: 640 }) - 60;
    const E = [o[0] + ex * r, o[1] + (420 - G) * r];
    const red = tk([[2.55, 0], [2.9, 1, 'out']], t), H = [150, 440];
    let fr = FX2.list(H[0] + 20, H[1], E[0], E[1], t, red);
    fr += t > 1.25 && t < 2.6 ? FX2.label(420, -140, '7,000', 110, (t - 1.25) / .3) : '';
    fr += t > 2.6 ? FX2.label(420, -140, '~70', 120, (t - 2.6) / .3, '#e84a3a', '#ffffff') : '';
    if (t < 2.6) return { P: stand(ch, '34', 1, { hands: [REST, { lx: H[0], ly: H[1], over: true, bow: .5 }], face: t > 1.3 ? 'jawdrop' : 'k:standard', head: -6, blink: blink(t, 1.7) }, 0), front: fr };
    if (t < 3.3) { const poke = abs(sin(t * 12));
      return { P: stand(ch, '34', 1, { hands: [{ lx: 300 + 40 * poke, ly: 440, bow: .3 }, { lx: H[0], ly: H[1], over: true, bow: .5 }], face: 'sus', head: 6 }, 0), front: fr }; }
    return { P: stand(ch, 'front', 1, { hands: [{ f: .5, d: -.5 }, { lx: H[0], ly: H[1], over: true }], face: 'terrified' }, -20 * abs(sin(t * 8))), front: fr }; },

  // ---------- 11. park today (9.77 s): 1 in 9 vs 4 in 10, Earl bins the last pack, they jog, -50% RISK, high five
  '11:r11_hank_mod': (t, c) => { const { ch } = c;
    let fr = '';
    if (t > .5 && t < 4.7) { const later = t > 3.0, n = later ? 10 : 9, on = later ? (i => i < 4) : (i => i === 4), u = ease.out(clamp(((later ? t - 3.0 : t - .5)) / .4));
      for (let i = 0; i < n; i++) fr += FX2.person(330 + (i - (n - 1) / 2) * 175, -170, 1.0 * u, on(i), t + i, 1);
      fr += FX2.label(330, -470, later ? '1965: 4 IN 10' : 'TODAY: 1 IN 9', 90, u, later ? '#f2efe4' : '#e8f6ff'); }
    if (t < 4.6) return { P: stand(ch, '34', 1, { hands: [REST, REST], face: t > 3.0 ? 'jawdrop' : 'k:happy', head: -8, blink: blink(t, 2) }, breathe(t, 3)), front: fr };
    if (t < 5.6) { const clap = abs(sin(t * 14)); return { P: stand(ch, '34', 1, { hands: [{ lx: 40 + 40 * clap, ly: 330, over: true }, { lx: 110 - 30 * clap, ly: 330, over: true }], face: 'k:happy', viseme: 'AI' }, 0) }; }
    if (t < 8.5) return { P: walk(ch, t - 5.6, { dir: 1, x0: 0, T: .17, S: 8, lift: 60, swing: .7, face: 'k:happy', lean: 6 }) };
    const hi = tk([[8.5, 0], [8.8, 1, 'back']], t), slap = t > 8.8 && t < 9.3;
    return { P: stand(ch, t > 9.2 ? 'front' : '34', 1, { hands: [REST, { lx: 260 + 60 * hi, ly: 380 - 280 * hi, bow: .3 }], face: t > 9.2 ? 'k:smirk' : 'k:happy', head: t > 9.2 ? -4 : 0 }, 0),
      front: slap ? FX.sparkle(360, 40, 1.2, t * 300) + FX2.bang(360, -60, 'SLAP!', (t - 8.8) / .5, 60, '#ffe08a') : '' }; },
  '11:r11_earl_mod': (t, c) => { const { ch } = c, B = pt(c, 'bin', [400, 700]);
    if (t < 4.5) return { P: stand(ch, '34', -1, { hands: [REST, { lx: 120, ly: 440, over: true }], held: [{ hand: 1, svg: P_.pack(.8) }], face: t > 3.0 ? 'sus' : 'k:standard', head: -6, blink: blink(t, 1.7, .3) }, breathe(t, 3, 2.4, .3)) };
    if (t < 5.6) { const th = tk([[4.5, 0], [4.75, 1, 'out']], t), u = clamp((t - 4.7) / .5), px = 200 + (B[0] - 200) * u, py = 250 + (B[1] - 120 - 250) * u - 400 * sin(PI * u);
      return { P: stand(ch, '34', 1, { rot: 6 * th, hands: [REST, { lx: 100 + 150 * th, ly: 420 - 300 * th, bow: .3 }], held: th < .9 ? [{ hand: 1, svg: P_.pack(.8) }] : [], face: 'proud' }, 0),
        front: (th >= .9 && u < 1 ? P_.pack(.8, u * 720)(px, py) : '') + (u >= 1 ? FX2.bang(B[0], B[1] - 160, 'CLANK', (t - 5.2) / .4, 50) : '') }; }
    const heart = t > 6.0 ? FX2.heart(0, -170, .95 * ease.out(clamp((t - 6.0) / .35)), t) : '';
    if (t < 8.5) return { P: walk(ch, t - 5.6, { dir: -1, x0: 0, T: .17, S: 8, lift: 60, swing: .7, face: 'k:happy', lean: 6, view: '34' }), front: heart };
    const hi = tk([[8.5, 0], [8.8, 1, 'back']], t);
    return { P: stand(ch, t > 9.2 ? 'front' : '34', -1, { hands: [{ lx: -260 - 60 * hi, ly: 380 - 280 * hi, bow: .3 }, REST], face: 'proud' }, 0), front: heart }; },
};

export const ACT = { ...ACT1, ...ACT2 };
