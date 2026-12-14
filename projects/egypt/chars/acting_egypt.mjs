// EGYPT "pyramid worker": per-second acting for the RicksClips puppets (follows EGYPT_ACTIONS.md, timed to timeline.json).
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
const P_ = {
  hoe: (a = 0) => (x, y) => rot(a, x, y, ln('M0,-260 L0,260', 13, '#a8743c') + `<path d="M-8,-270 L120,-250 L118,-205 L-8,-225 Z" fill="#8f949c" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`),
  stick: (a = 0) => (x, y) => rot(a, x, y, ln('M0,-300 L0,320', 12, '#8a5a32') + `<circle cx="0" cy="-300" r="14" fill="#c9a33a" stroke="${INK}" stroke-width="5"/>`),
  cane: (a = 0) => (x, y) => rot(a, x, y, ln('M0,-40 L0,560 M0,-40 Q0,-110 -60,-100', 12, '#8a5a32')),
  oar: (a = 0) => (x, y) => rot(a, x, y, ln('M0,-200 L0,300', 11, '#a8743c') + `<ellipse cx="0" cy="360" rx="34" ry="90" fill="#c08a4a" stroke="${INK}" stroke-width="7"/>`),
  goat: (s = 1, m = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s * m},${s})">` +
    ln('M-90,60 L-95,150 M-50,65 L-48,155 M50,65 L52,155 M90,60 L96,150', 14, '#f2efe6') +
    `<ellipse cx="0" cy="20" rx="125" ry="70" fill="#f2efe6" stroke="${INK}" stroke-width="8"/>` +
    `<path d="M95,-10 Q130,-90 175,-80 Q215,-70 205,-30 Q195,10 150,15 Z" fill="#f2efe6" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
    ln('M150,-78 Q140,-140 105,-150 M170,-80 Q175,-140 150,-160', 8, '#b9a27a') + `<circle cx="178" cy="-50" r="9" fill="${INK}"/>` +
    `<path d="M190,0 L200,50 L178,10 Z" fill="#cfc6b0" stroke="${INK}" stroke-width="5"/>` + ln('M-120,0 Q-160,-20 -150,-50', 9, '#f2efe6') + `<path d="M120,-60 L95,-45 L118,-30 Z" fill="#e8c8b0" stroke="${INK}" stroke-width="5"/></g>`,
  mug: (a = 0, foam = true) => (x, y) => rot(a, x, y, `<path d="M-40,-60 L40,-60 L32,40 Q0,52 -32,40 Z" fill="#b8693a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + (foam ? `<path d="M-46,-60 Q-30,-90 -8,-72 Q10,-96 30,-74 Q50,-84 46,-58 Z" fill="#f4e6c0" stroke="${INK}" stroke-width="5"/>` : '')),
  beer: (a = 0, s = 1) => (x, y) => rot(a, x, y, `<g transform="scale(${s})"><path d="M-30,-150 L30,-150 L34,-110 Q90,-60 70,40 Q55,120 0,170 Q-55,120 -70,40 Q-90,-60 -34,-110 Z" fill="#c46a3a" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` + ln('M-60,20 Q0,40 60,20', 5, '#9a4a26') + `<ellipse cx="0" cy="-150" rx="30" ry="9" fill="#e8d29a" stroke="${INK}" stroke-width="5"/></g>`),
  bread: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-46,30 Q0,-150 46,30 Q0,48 -46,30 Z" fill="#d79a4a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + ln('M-20,-10 Q0,-20 20,-10 M-28,10 Q0,0 28,10', 4, '#a86a2a')),
  bitten: () => (x, y) => `<path d="M${x - 46},${y + 30} Q${x - 20},${y - 80} ${x - 4},${y - 70} Q${x + 18},${y - 60} ${x + 10},${y - 40} Q${x + 30},${y - 34} ${x + 26},${y - 14} Q${x + 46},${y - 10} ${x + 46},${y + 30} Q${x},${y + 48} ${x - 46},${y + 30} Z" fill="#d79a4a" stroke="${INK}" stroke-width="7"/>`,
  pebble: () => (x, y) => `<ellipse cx="${x + 10}" cy="${y - 30}" rx="16" ry="12" fill="#9a9488" stroke="${INK}" stroke-width="5"/>`,
  rock: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-70,-20 Q-60,-75 0,-72 Q65,-70 72,-10 Q78,45 10,52 Q-70,55 -70,-20 Z" fill="#d9d2c0" stroke="${INK}" stroke-width="8"/>` + ln('M-30,-30 L10,-20', 4, '#b8ae98')),
  block: (s = 1) => (x, y) => `<g transform="translate(${x},${y}) scale(${s})">` + box(-120, -150, 240, 150, '#d8c9a3', 8) + ln('M-110,-110 L-60,-110 M30,-50 L100,-50', 4, '#c9bc9c') + `</g>`,
  jug: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-26,-70 L26,-70 Q66,-20 54,40 Q42,86 0,88 Q-42,86 -54,40 Q-66,-20 -26,-70 Z" fill="#c07a44" stroke="${INK}" stroke-width="7"/>` + ln('M-28,-70 L28,-70', 12, '#9a5a2a') + ln('M-60,10 Q0,26 60,10', 4, '#e2b07a')),
  tablet: () => (x, y) => `<g transform="rotate(-10 ${x} ${y})">${box(x - 10, y - 110, 130, 150, '#f1e2b8', 6)}${ln(`M${x + 8},${y - 80} L${x + 100},${y - 80} M${x + 8},${y - 50} L${x + 90},${y - 50} M${x + 8},${y - 20} L${x + 70},${y - 20}`, 3, '#6a5a3a')}</g>`,
  brush: () => (x, y) => ln(`M${x},${y} L${x + 40},${y - 90}`, 6, '#6a4a2a') + `<path d="M${x + 36},${y - 88} L${x + 50},${y - 120} L${x + 46},${y - 84} Z" fill="${INK}"/>`,
  scroll: (o = 1) => (x, y) => `<rect x="${x - 20}" y="${y - 140 * o}" width="${170}" height="${150 * o}" fill="#f1e2b8" stroke="${INK}" stroke-width="6"/>` + ln(`M${x - 28},${y - 140 * o} L${x + 158},${y - 140 * o} M${x - 28},${y + 10} L${x + 158},${y + 10}`, 14, '#c9a96a') +
    (o > .5 ? `<circle cx="${x + 20}" cy="${y - 100 * o}" r="10" fill="none" stroke="#3a3a6a" stroke-width="5"/>` + ln(`M${x + 50},${y - 110 * o} L${x + 50},${y - 80 * o} M${x + 75},${y - 105 * o} q20,0 20,15 q0,15 -20,15 M${x + 115},${y - 110 * o} l15,30 l15,-30 M${x + 10},${y - 50 * o} L${x + 130},${y - 50 * o}`, 4, '#3a3a6a') : ''),
  rope: (sw = 0) => (x, y) => ln(`M${x},${y} Q${x + 60 + 30 * sw},${y + 120} ${x + 20},${y + 230} Q${x - 10 + 25 * sw},${y + 300} ${x + 40},${y + 340}`, 10, '#c9a96a') + `<circle cx="${x + 40}" cy="${y + 344}" r="12" fill="#c9a96a" stroke="${INK}" stroke-width="5"/>`,
  ropeUp: () => (x, y) => ln(`M${x},${y} Q${x + 40},${y - 120} ${x + 10},${y - 210}`, 10, '#c9a96a') + `<circle cx="${x + 10}" cy="${y - 214}" r="12" fill="#c9a96a" stroke="${INK}" stroke-width="5"/>`,
  sign: (s = 'DRUNKARDS') => (x, y) => ln(`M${x},${y + 60} L${x},${y - 200}`, 10, '#8a5a32') + box(x - 150, y - 330, 300, 120, '#f4ead0', 8) + txt(x, y - 255, s, 44),
  pin: (a = 0) => (x, y) => rot(a, x, y, ln('M0,-170 L0,170', 22, '#c9a06a') + ln('M0,-210 L0,-170 M0,170 L0,210', 12, '#a8743c')),
  basket: () => (x, y) => `<path d="M${x - 90},${y} L${x + 90},${y} L${x + 70},${y + 110} L${x - 70},${y + 110} Z" fill="#c9a050" stroke="${INK}" stroke-width="7"/>` + ln(`M${x - 80},${y + 35} L${x + 80},${y + 35} M${x - 75},${y + 75} L${x + 75},${y + 75}`, 4, '#9a7a30') + ln(`M${x - 30},${y} L${x - 50},${y - 70} M${x + 20},${y} L${x + 50},${y - 80}`, 8, '#8f949c'),
  gold: () => (x, y) => `<path d="M${x - 90},${y} L${x},${y - 130} L${x + 90},${y} Z" fill="#f2c230" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`,
};
const FX2 = {
  zzz: (x, y, t, s = 1) => [0, 1, 2].map(i => { const ph = (t * .8 + i / 3) % 1; return `<text x="${x + 60 * ph * s + 20 * sin(t * 3 + i)}" y="${y - 200 * ph * s}" font-size="${(50 + 50 * ph) * s}" font-family="DejaVu Sans" font-weight="900" fill="#ffffff" stroke="${INK}" stroke-width="6" paint-order="stroke" opacity="${1 - ph * .8}">Z</text>`; }).join(''),
  stream: (x1, y1, x2, y2, t) => { const w = 8 * sin(t * 30); return `<path d="M${x1},${y1} Q${(x1 + x2) / 2 + w},${(y1 + y2) / 2} ${x2},${y2}" fill="none" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path d="M${x1},${y1} Q${(x1 + x2) / 2 + w},${(y1 + y2) / 2} ${x2},${y2}" fill="none" stroke="#9fd0f0" stroke-width="16" stroke-linecap="round"/>` +
    [0, 1, 2, 3].map(i => { const ph = (t * 3 + i / 4) % 1; return `<circle cx="${x2 + (i - 1.5) * 50 * ph}" cy="${y2 - 60 * sin(PI * ph)}" r="${10 - 6 * ph}" fill="#bfe6ff" stroke="${INK}" stroke-width="3"/>`; }).join(''); },
  wade: (x, y, w, t, col = '#7fa8bc') => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * .2}" fill="${col}" stroke="${INK}" stroke-width="5" opacity=".75"/>` + [0, 1].map(i => { const ph = (t * .9 + i / 2) % 1; return `<ellipse cx="${x}" cy="${y}" rx="${w * (1 + .6 * ph)}" ry="${w * .2 * (1 + .6 * ph)}" fill="none" stroke="#e6f4fb" stroke-width="5" opacity="${1 - ph}"/>`; }).join(''),
  stars: (x, y, t) => [0, 1, 2].map(i => { const a = t * 6 + i * 2.1; return FX.sparkle(x + 110 * cos(a), y + 30 * sin(a), .45, t * 200); }).join(''),
  splint: (fx, top, wraps) => box(fx - 46, top, 22, 230, '#b8834a', 4) + box(fx + 24, top, 22, 230, '#b8834a', 4) +
    Array.from({ length: Math.floor(wraps) }, (_, i) => `<path d="M${fx - 52},${top + 30 + i * 48} L${fx + 52},${top + 10 + i * 48} L${fx + 52},${top + 36 + i * 48} L${fx - 52},${top + 56 + i * 48} Z" fill="#f4f0e4" stroke="${INK}" stroke-width="5"/>`).join(''),
  label: (x, y, s, size, u = 1) => u <= 0 ? '' : `<g transform="translate(${x},${y}) scale(${ease.out ? ease.out(Math.min(1, u)) : Math.min(1, u)})">${box(-size * s.length * .36 - 30, -size - 20, size * s.length * .72 + 60, size + 50, '#f1e2b8', 10)}${txt(0, 0, s, size)}</g>`,
  puff: (x, y, u) => u <= 0 || u >= 1 ? '' : [[-1, -.4], [1, -.5], [0, -1], [-.7, .4], [.8, .3]].map(([a, b], i) => `<circle cx="${x + a * 260 * u}" cy="${y + b * 260 * u}" r="${(90 + 30 * i % 2) * (1 - u * .6)}" fill="#f4ecd8" stroke="${INK}" stroke-width="6" opacity="${1 - u}"/>`).join(''),
  hic: (x, y, u) => u <= 0 || u >= 1 ? '' : `<circle cx="${x + 30 * u}" cy="${y - 120 * u}" r="${24 + 20 * u}" fill="#e8f4ff" stroke="${INK}" stroke-width="5" opacity="${1 - u}"/>` + txt(x + 90, y - 60 - 80 * u, 'hic!', 54, '#ffffff'),
  count: (x, y, n) => txt(x, y, n, 96, '#ffe08a'),
  bang: (x, y, s, u) => u <= 0 || u >= 1 ? '' : txt(x, y - 60 * u, s, 80 + 30 * u, '#ffffff'),
  shine: (x, y, t) => FX.sparkle(x, y, .4 + .25 * abs(sin(t * 10)), t * 160),
};

// small effect layers (rig world coords, drawn over the figure)
const FX = {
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
const LIE = 918;
// lying on a mat: side = -1 head to the right, +1 head to the left; up = 0..1 props the torso up (sitting-ish)
function lie(side, o = {}, up = 0, bob = 0) {
  const r = 80 - 45 * up;
  return { view: 'side', dir: side, x: -170 * side, y: LIE - 620 - 150 * up - bob, rot: r * -side, noShadow: true,
    feet: [{ x: -570 * side, kneeK: .05, toe: 60, lift: 14 }, { x: -590 * side, kneeK: .05, toe: 60, lift: 30 }], ...o };
}
const salute = { lx: 70, ly: 150, over: true, bow: .4 };
const PALMS = [{ f: .6, d: .1, bow: .5 }, { f: .6, d: .1, bow: .5 }];
const shrug = s => [{ lx: -200, ly: 470 - 90 * s, bow: .9 }, { lx: 200, ly: 470 - 90 * s, bow: .9 }];
const facepalm = { lx: 30, ly: 190, over: true, bow: .6 };
const wave = (t, sp = 14) => ({ lx: 170 + 40 * sin(t * sp), ly: 120, bow: .3 });

const ACT1 = {
  // ---------- 1. the site at dawn (2.73 s): Nebi yawns, looks up the pyramid, gong, salute; Kheti asleep on the sack falls off
  '1:r01_nebi': (t, c) => { const { ch } = c;
    if (t < .6) return { P: walk(ch, t, { dir: -1, x0: 0, T: .22, S: 60, face: 'tired' }) };
    const X = -60 / .22 * .6;
    if (t < 1.25) { const s = tk([[.6, 0], [.85, 1, 'out'], [1.1, 1], [1.25, .2]], t);
      return { P: stand(ch, 'front', 1, { x: X, hands: [{ f: .2 + .3 * s, d: .9 - 1.85 * s, bow: .3 }, { f: .2 + .3 * s, d: .9 - 1.85 * s, bow: .3 }], head: -6 * s, face: s > .5 ? 'k:open' : 'tired', blink: s > .5 ? 'closed' : null }, -16 * s) }; }
    if (t < 1.95) { const up = tk([[1.25, 0], [1.85, 1, 'io']], t);
      return { P: stand(ch, 'back', -1, { x: X, rot: -8 * up, hands: [REST, REST], head: -16 * up, face: 'jawdrop' }, 0) }; }
    if (t < 2.2) { const j = tk([[1.95, 0], [2.05, 1, 'out'], [2.2, 0]], t);
      return { P: stand(ch, '34', -1, { x: X, hands: [{ f: .5, d: -.3 }, { f: .5, d: -.35 }], face: 'terrified' }, -60 * j) }; }
    return { P: stand(ch, 'front', 1, { x: X, hands: [REST, salute], face: 'awkward', head: -3, blink: blink(t, 1, .1) }, breathe(t, 3)) }; },
  '1:r01_kheti': (t, c) => { const { ch } = c;
    if (t < 1.95) { const roll = t > 1.0 && t < 1.4 ? sin((t - 1.0) * 8) : 0;
      const P = sit(ch, '34', 1, G - 4, { rot: 24 + 10 * roll, hands: [{ lx: -60, ly: 560, bow: .9 }, { lx: 90, ly: 600, bow: .9 }], head: 18, face: 'k:open', blink: 'closed' }, breathe(t, 8, 1.6));
      P.pivot = [0, G]; return { P, front: FX2.zzz(140, 150, t, 1.3) }; }
    const u = t - 1.95;
    if (u < .3) { const P = stand(ch, 'front', 1, { hands: [{ f: .6, d: -.6 + .3 * sin(t * 40) }, { f: .6, d: -.7 - .3 * sin(t * 40) }], face: 'scream' }, 0); P.y -= 160 * sin(PI * u / .3); return { P }; }
    const f = tk([[.3, 0], [.55, 1, 'in']], u);   // tangled: tips over sideways off the sack
    return { P: stand(ch, 'front', 1, { rot: -78 * f, hands: [{ f: .5, d: -.5 }, { f: .6, d: -.3 }], face: f > .9 ? 'ko' : 'scream' }, 120 * f), front: f > .9 ? FX2.stars(-300, 700, t) : '' }; },
  '1:r01_overseer': (t, c) => { const { ch } = c, gong = pt(c, 'gong', [-140, 621]);
    if (t < 1.5) { const tap = abs(sin(t * 7));
      return { P: stand(ch, '34', -1, { hands: CROSS, held: [{ hand: 1, svg: P_.stick(-20) }], face: 'sus', head: 4, blink: blink(t, 1.4), feet: [{ x: -34, lift: 20 * tap }, { x: 30 }] }, 0) }; }
    const sw = tk([[1.5, 0], [1.85, -1, 'in'], [1.95, 1, 'out'], [2.3, .2]], t);
    return { P: stand(ch, '34', -1, { rot: 8 * sw, hands: [REST, at(gong, 160 - 60 * sw, -260 - 120 * sw)], held: [{ hand: 1, svg: P_.stick(-70 + 50 * sw) }], face: t > 1.95 ? 'k:open' : 'strain', viseme: t > 1.95 ? 'O' : null, head: -4 }, 0),
      front: t > 1.92 && t < 2.6 ? FX2.bang(gong[0] + 40, gong[1] - 120, 'BONG!', (t - 1.92) / .68) : '' }; },

  // ---------- 2. Nile flood (6.85 s): hoe, water rises, the summons from the boat, Kheti + goat stay behind
  '2:r02_nebi': (t, c) => { const { ch } = c, wl = G - 75 * tk([[.9, 0], [3.1, 1, 'io']], t), wading = wl < G - 10;
    const fx = wading ? FX2.wade(0, wl, 190, t) : '';
    if (t < 1.1) { const dig = abs(sin(t * 6));
      return { P: stand(ch, '34', 1, { rot: 10 * dig, hands: [{ f: .6, d: .1 + .4 * dig, over: true }, { f: .5, d: .3 + .4 * dig }], held: [{ hand: 0, svg: P_.hoe(30 + 50 * dig) }], face: 'k:happy', head: 6 }, 0), front: fx }; }
    if (t < 2.7) { const hop = Math.max(0, sin(t * 9));
      return { P: stand(ch, 'front', 1, { hands: [{ f: .5, d: -.1 }, REST], held: [{ hand: 0, svg: P_.hoe(10) }], face: 'confused', head: 10, feet: [{ x: -40, lift: 50 * hop }, { x: 38, lift: 50 * Math.max(0, -sin(t * 9)) }] }, 0), front: fx }; }
    if (t < 3.7) { const s = tk([[2.7, 0], [3.0, 1, 'out'], [3.5, 1], [3.7, 0]], t);
      return { P: stand(ch, 'front', 1, { hands: shrug(s), held: [{ hand: 0, svg: P_.hoe(-20) }], face: 'k:smirk', head: -5 * s }, 0), front: fx }; }
    if (t < 5.4) { const nod = t > 4.6 ? sin((t - 4.6) * 14) : 0;
      return { P: stand(ch, '34', 1, { hands: [{ lx: 60, ly: 330, over: true, bow: .5 }, { lx: 140, ly: 340, over: true }], held: [{ hand: 1, svg: P_.scroll(1) }], face: t < 4.6 ? 'sus' : 'k:standard', head: 8 + 6 * nod }, 0), front: fx }; }
    return { P: walk(ch, t - 5.4, { dir: -1, x0: 0, T: .26, S: 55, face: 'k:standard', hands: [{ lx: -40, ly: 250, over: true, bow: .5 }, REST], held: [{ hand: 0, svg: P_.hoe(-60) }] }), front: fx }; },
  '2:r02_kheti': (t, c) => { const { ch } = c, wl = G - 80 * tk([[.9, 0], [3.1, 1, 'io']], t), wading = wl < G - 10;
    const fx = wading ? FX2.wade(0, wl, 200, t) : '';
    if (t < 1.3) { const pet = sin(t * 8);
      return { P: stand(ch, '34', 1, { rot: 14, hands: [{ lx: 170 + 30 * pet, ly: 640, bow: .5 }, REST], face: 'k:happy', head: 8, blink: blink(t, 1.5) }, 0), back: '', front: P_.goat(.9)(260, 860) + fx }; }
    if (t < 3.6) { const j = tk([[1.3, 0], [1.6, 1, 'out']], t);   // the goat leaps into his arms
      const gx = 260 - 230 * j, gy = 860 - 380 * j - 160 * sin(PI * Math.min(1, (t - 1.3) / .3));
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -80, ly: 500, over: true, bow: .8 }, { lx: 90, ly: 510, over: true, bow: .8 }], face: 'terrified', head: -4 }, 30 * j), front: fx + P_.goat(.75)(gx, gy) }; }
    const up = tk([[3.6, 0], [4.4, 1, 'io']], t), sq = sin(t * 5);   // ... and climbs onto his head
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -150, ly: 120 + 260 * (1 - up), bow: .6 }, { lx: 150, ly: 120 + 260 * (1 - up), bow: .6 }], face: up > .9 ? 'deadInside' : 'strain', blink: blink(t, 2.2) }, 30 + 10 * sq * (up > .9)),
      front: fx + P_.goat(.75)(30 - 20 * (1 - up), 480 - 520 * up + 40) }; },
  '2:r02_scribe': (t, c) => { const { ch } = c, N = pt(c, '@nebi', [-840, 2116]);
    if (t < 2.7) { const r = sin(t * 5);
      return { P: stand(ch, '34', -1, { rot: 6 * r, hands: [{ f: .4 + .2 * r, d: .4 }, { f: .5 + .2 * r, d: .5 }], held: [{ hand: 1, svg: P_.oar(20 + 30 * r) }], face: 'k:standard', blink: blink(t, 1.8) }, 0) }; }
    if (t < 4.6) { const o = tk([[2.7, 0], [3.1, 1, 'out']], t);
      return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 380, over: true }, { lx: 40, ly: 380, over: true }], held: [{ hand: 0, svg: P_.scroll(o) }], face: 'k:smirk', head: -4, viseme: t > 3.1 ? talk(t) : null }, 0) }; }
    return { P: stand(ch, '34', 1, { hands: [{ lx: 250, ly: 200, bow: .3 }, REST], held: [{ hand: 1, svg: P_.scroll(.2) }], face: 'sus', head: 4 }, 0) }; },

  // ---------- 3. crews (6.02 s): Friends of Khufu vs Drunkards of Menkaure; Kheti is with the wrong crew
  '3:r03_nebi': (t, c) => { const { ch } = c;
    if (t < 1.1) return { P: walk(ch, t, { dir: 1, x0: -320, T: .22, S: 64, face: 'k:happy' }) };
    if (t < 2.4) { const s = tk([[1.1, 0], [1.4, 1, 'out']], t);
      return { P: stand(ch, 'front', 1, { hands: [REST, s > .5 && t > 1.6 ? wave(t) : REST], face: 'k:happy', head: -4 * s }, -8 * s) }; }
    if (t < 3.6) return { P: stand(ch, '34', 1, { hands: [REST, REST], face: 'sus', head: 6, blink: blink(t, 1.2) }, 0) };
    if (t < 4.7) { const cr = tk([[3.6, 0], [4.0, 1, 'out']], t);
      return { P: stand(ch, '34', 1, { rot: 14 * cr, hands: [{ lx: -40, ly: 560, over: true }, { lx: 40, ly: 570, over: true }], face: 'sideeye', head: 10 * cr }, 0) }; }
    return { P: stand(ch, 'front', 1, { hands: [REST, facepalm], face: 'deadInside', head: 8 }, 0) }; },
  '3:r03_worker1': (t, c) => { const { ch } = c;
    if (t < 2.6) return { P: stand(ch, '34', 1, { hands: [REST, t > .9 ? wave(t, 12) : REST], face: 'k:happy', head: 4 * sin(t * 4) }, breathe(t, 3)) };
    return { P: stand(ch, 'front', 1, { hands: CROSS, face: t > 4.6 ? 'sideeye' : 'proud', head: -4 }, breathe(t, 3)) }; },
  '3:r03_worker2': (t, c) => { const { ch } = c, sw = sin(t * 2.6);
    const hic = [1.5, 3.0, 4.4].reduce((a, h) => a + (t > h && t < h + .25 ? sin((t - h) / .25 * PI) : 0), 0);
    const last = [1.5, 3.0, 4.4].filter(h => t > h).pop() || -9;
    return { P: stand(ch, '34', -1, { rot: 9 * sw, hands: [{ f: .55, d: .1 + .1 * sw, over: true }, { lx: 120, ly: 520 }], held: [{ hand: 0, svg: P_.mug(20 * sw) }], face: 'k:happy', blink: 'half', head: 8 * sw }, -40 * hic),
      front: FX2.hic(60, 120, (t - last) / .8) }; },
  '3:r03_kheti': (t, c) => { const { ch } = c, N = pt(c, '@nebi', [-1388, 1255]);
    if (t < 4.8) { const sw = sin(t * 2.3 + 1), w = t > 2.8 ? sin(t * 13) : 0;
      return { P: stand(ch, '34', -1, { rot: 8 * sw, hands: [t > 2.8 ? { lx: -170 + 40 * w, ly: 120, bow: .3 } : { f: .5, d: .2, over: true }, REST], held: [{ hand: 0, svg: P_.mug(-10 + 30 * w) }], face: t > 2.8 ? 'k:happy' : 'k:smirk', blink: t > 2.8 ? null : 'half', head: 6 * sw, viseme: t > 2.8 ? talk(t) : null }, 0) }; }
    const u = t - 4.8;   // the overseer's whistle: he scurries over to Nebi's crew
    const P = walk(ch, u, { dir: -1, x0: 0, T: .14, S: 70, face: 'awkward', hands: [{ f: .5, d: -.2 }, REST], held: [{ hand: 0, svg: P_.mug(40) }] });
    return { P, shift: [0, 260 * Math.min(1, u / 1.2)] }; },
  '3:r03_overseer': (t, c) => { const { ch } = c;
    if (t < 3.8) return { P: stand(ch, '34', 1, { hands: [{ lx: 60, ly: 330, over: true }, { lx: 150, ly: 340, over: true }], held: [{ hand: 0, svg: P_.scroll(1) }], face: 'k:standard', head: 6, blink: blink(t, 1.6) }, breathe(t, 3)) };
    if (t < 4.6) return { P: stand(ch, '34', 1, { hands: [REST, REST], held: [{ hand: 1, svg: P_.stick(10) }], face: 'rage', head: -4 }, 0) };
    const p = sin((t - 4.6) * 10);
    return { P: stand(ch, '34', 1, { rot: -4, hands: [{ lx: 40, ly: 210, over: true }, { lx: 260, ly: 250 + 30 * p, bow: .3 }], held: [{ hand: 1, svg: P_.stick(70) }], face: 'rage', viseme: talk(t), head: -6 }, 0) }; },

  // ---------- 4. the 2-ton block (3.83 s): pull, slip, fall; Kheti's rope isn't tied to anything
  '4:r04_nebi': (t, c) => { const { ch } = c, R = pt(c, 'ropes1', [-8, 449]);
    if (t < .7) { const g = tk([[0, 0], [.6, 1, 'out']], t);
      return { P: stand(ch, '34', 1, { hands: [at(lerpP([90, 700], R, g)), at(lerpP([150, 700], [R[0] + 60, R[1] + 20], g))], face: 'k:standard', head: 4 }, 0) }; }
    if (t < 1.8) { const p = abs(sin(t * 5));
      return { P: stand(ch, '34', -1, { rot: -18 - 6 * p, hands: [at(R, 0, 10), at(R, 70, 30)], face: 'strain', head: -6, blink: null }, 20 * p), front: FX.sweat(-60, 140, t) }; }
    if (t < 2.6) { const s = sin(t * 26);
      return { P: stand(ch, '34', -1, { rot: -26, x: 20 * s, hands: [at(R, 0, 10), at(R, 70, 30)], face: 'scream', feet: [{ x: -34 + 70 * s }, { x: 30 - 70 * s }] }, 30) }; }
    if (t < 3.2) { const d = tk([[2.6, 0], [2.85, 1, 'in']], t), h = abs(sin(t * 10));
      return { P: stand(ch, '34', -1, { rot: 30 * d, hands: [{ lx: 50, ly: 720, bow: .4 }, { lx: 110, ly: 730, bow: .4 }], face: 'tired', head: 10 + 4 * h }, 180 * d + 8 * h) }; }
    return { P: stand(ch, '34', 1, { rot: 24, hands: [{ lx: 50, ly: 720, bow: .4 }, { lx: 110, ly: 730, bow: .4 }], face: 'bruh', head: 4 }, 180) }; },
  '4:r04_kheti': (t, c) => { const { ch } = c;
    if (t < 2.7) { const p = abs(sin(t * 6));
      return { P: stand(ch, '34', -1, { rot: -20 - 8 * p, hands: [{ lx: -40, ly: 380, over: true }, { lx: 40, ly: 400, over: true }], held: [{ hand: 0, svg: P_.rope(p) }], face: 'k:happy', head: -4 }, 16 * p) }; }
    const up = tk([[2.7, 0], [3.0, 1, 'back']], t);
    return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 140, ly: 300 - 200 * up, bow: .3 }], held: [{ hand: 1, svg: P_.ropeUp() }], face: 'proud', head: -6 * up }, 0) }; },
  '4:r04_worker1': (t, c) => { const { ch } = c, R = pt(c, 'ropes0', [-10, 448]), p = abs(sin(t * 5 + .6)), j = t > 2.0 && t < 2.3 ? sin((t - 2.0) * 10) : 0;
    return { P: stand(ch, '34', -1, { rot: -18 - 6 * p, hands: [at(R, 0, 10), at(R, 70, 30)], face: 'strain', head: -6 }, 18 * p + 20 * j) }; },
  '4:r04_worker2': (t, c) => { const { ch } = c, R = pt(c, 'ropes2', [-2, 437]), p = abs(sin(t * 5 + 1.4)), j = t > 2.0 && t < 2.3 ? sin((t - 2.0) * 10) : 0;
    return { P: stand(ch, '34', -1, { rot: -18 - 6 * p, hands: [at(R, 0, 10), at(R, 70, 30)], face: 'strain', head: -6 }, 18 * p + 20 * j), front: FX.sweat(-70, 150, t + .5) }; },
  '4:r04_overseer': (t, c) => { const { ch } = c, beat = abs(sin(t * PI * 1.6));
    return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 520, bow: .8 }, { lx: -200, ly: 150 + 140 * beat, bow: .3 }], held: [{ hand: 1, svg: P_.stick(-40 + 50 * beat) }], face: t > 2.7 ? 'rage' : 'strain', viseme: talk(t), head: 4 * beat }, 0) }; },

  // ---------- 5. wet sand (5.55 s): Kheti pours water in front, the sledge suddenly glides, Kheti dives aside
  '5:r05_kheti': (t, c) => { const { ch } = c, S = pt(c, 'sand_front', [295, 980]);
    if (t < 1.3) return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 140, ly: 380, over: true }], held: [{ hand: 1, svg: P_.jug(0) }], face: 'proud', head: -4, blink: blink(t, 1.3) }, breathe(t, 3)) };
    if (t < 2.6) { const tilt = tk([[1.3, 0], [1.55, 1, 'out']], t), hx = 150, hy = 380;
      return { P: stand(ch, '34', 1, { rot: 6, hands: [REST, { lx: hx, ly: hy, over: true }], held: [{ hand: 1, svg: P_.jug(110 * tilt) }], face: 'k:smirk', head: 8 }, 0),
        front: tilt > .8 ? FX2.stream(hx + 70, hy - 40, S[0] + 40, S[1] - 10, t) : '' }; }
    if (t < 3.0) return { P: stand(ch, 'back', 1, { hands: [REST, { lx: 140, ly: 500 }], held: [{ hand: 1, svg: P_.jug(30) }], face: 'k:standard', head: -10 }, 0) };
    if (t < 3.45) { const u = (t - 3.0) / .45, arc = sin(PI * u);   // the dive to the left
      const P = stand(ch, 'side', -1, { rot: -50 * u, hands: [{ f: .7, d: -.7 }, { f: .7, d: -.6 }], face: 'scream' }, -260 * arc + 120 * u); P.pivot = [0, 600];
      return { P, shift: [-520 * ease.io(u), 0] }; }
    const P = stand(ch, 'side', -1, { rot: -80, hands: [{ f: .6, d: -.2 }, { f: .5, d: .2 }], face: 'ko' }, 120); P.pivot = [0, 600];
    return { P, shift: [-520, 0], front: FX2.stars(-520, 640, t) }; },
  '5:r05_nebi': (t, c) => { const { ch } = c;
    const grip = [{ lx: -70, ly: 420, over: true }, { lx: -10, ly: 440, over: true }];
    if (t < 1.4) return { P: stand(ch, '34', -1, { hands: grip, face: 'k:standard', head: 4, blink: blink(t, 1.5) }, breathe(t, 3)) };
    if (t < 2.6) return { P: stand(ch, '34', -1, { hands: grip, face: 'sus', head: 10 }, 0) };
    if (t < 3.0) { const w = sin(t * 30);
      return { P: stand(ch, '34', -1, { hands: [grip[0], { lx: -230, ly: 200 + 60 * w, bow: .3 }], face: 'scream', viseme: 'AI', head: -4 }, 0) }; }
    if (t < 3.7) { const u = tk([[3.0, 0], [3.3, 1, 'out']], t);   // it moves! stumbles backwards onto his bottom
      return { P: stand(ch, '34', -1, { rot: 22 * u, hands: [{ f: .7, d: -.5 }, { f: .7, d: -.4 }], face: 'terrified' }, 260 * u), shift: [0, 60 * u] }; }
    const s = abs(sin(t * 6));
    return { P: stand(ch, '34', -1, { rot: 18, hands: [{ lx: -80, ly: 300, over: true, bow: .5 }, { lx: 60, ly: 300, over: true, bow: .5 }], face: 'starstruck', head: 6 + 3 * s }, 260), shift: [0, 60], front: FX2.shine(-260, 820, t) }; },
  '5:r05_worker1': (t, c) => { const { ch } = c;
    const grip = [{ lx: 10, ly: 440, over: true }, { lx: 70, ly: 420, over: true }];
    if (t < 3.0) { const p = t > 2.6 ? abs(sin(t * 6)) : 0;
      return { P: stand(ch, '34', 1, { rot: -10 * p, hands: grip, face: t > 2.6 ? 'strain' : 'k:standard', head: 4, blink: blink(t, 1.9, .7) }, 10 * p) }; }
    const u = tk([[3.0, 0], [3.25, 1, 'out']], t);
    return { P: walk(ch, t - 3.0, { dir: -1, x0: 0, T: .16, S: 20 * u, face: 'jawdrop', hands: grip }) }; },
};

const A9 = (t, c) => ACT2['9:_nebi'](t, c);
const ACT2 = {
  // ---------- 6. pay (5.95 s): bread + a huge beer jar, sour face, glance at the canal, drinks anyway; Kheti drinks himself flat
  '6:r06_nebi': (t, c) => { const { ch } = c;
    if (t < 1.0) return { P: stand(ch, '34', -1, { hands: PALMS, face: 'k:happy', head: -4, blink: blink(t, 1.3) }, breathe(t, 3)) };
    if (t < 2.0) { const w = tk([[1.5, 0], [1.7, 1, 'out']], t), wob = w * sin(t * 12);
      return { P: stand(ch, '34', -1, { rot: 6 * wob, hands: [{ lx: -60, ly: 470, over: true }, { lx: 60, ly: 520 + 60 * w, over: true }], held: [{ hand: 0, svg: P_.bread(-10) }, ...(t > 1.5 ? [{ hand: 1, svg: P_.beer(0, 1.1), over: true }] : [])], face: t > 1.5 ? 'strain' : 'k:happy' }, 30 * w) }; }
    const held = [{ hand: 0, svg: P_.bread(-10) }];
    if (t < 3.0) { const g = tk([[2.0, 0], [2.3, 1, 'out']], t);
      return { P: stand(ch, '34', -1, { hands: [{ lx: -150, ly: 520 }, { lx: -20, ly: 260 - 60 * g, over: true }], held: [{ hand: 0, svg: P_.bread(-10) }, { hand: 1, svg: P_.beer(-50 * g, .8), over: true }], face: t > 2.4 ? 'disgust' : 'k:standard', head: -6 * g }, 0) }; }
    if (t < 4.0) return { P: stand(ch, '34', 1, { hands: [{ lx: -150, ly: 520 }, { lx: 60, ly: 440, over: true }], held: [{ hand: 0, svg: P_.bread(-10) }, { hand: 1, svg: P_.beer(0, .8), over: true }], face: 'sideeye', head: 8 }, 0) };
    if (t < 5.0) { const s = tk([[4.0, 0], [4.25, 1], [4.5, 0]], t), g = tk([[4.5, 0], [4.8, 1, 'out']], t);
      return { P: stand(ch, '34', -1, { hands: [{ lx: -200, ly: 470 - 90 * s, bow: .9 }, { lx: -20, ly: 440 - 240 * g, over: true }], held: [{ hand: 1, svg: P_.beer(-60 * g, .8), over: true }], face: g > .5 ? 'strain' : 'awkward', blink: g > .5 ? 'closed' : null, head: -8 * g }, 0) }; }
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -120, ly: 450, over: true }, { lx: 120, ly: 450, over: true }], held: [{ hand: 1, svg: P_.beer(10, .8), over: true }], face: 'k:happy', head: 4 * sin(t * 4) }, breathe(t, 4)) }; },
  '6:r06_scribe': (t, c) => { const { ch } = c, br = pt(c, 'bread1', [-499, 494]), be = pt(c, 'beer', [68, 510]);
    const write = abs(sin(t * 9));
    if (t < 1.0 || t > 2.1) return { P: stand(ch, '34', 1, { hands: [{ lx: 60, ly: 470, over: true }, { lx: 140, ly: 470 - 20 * write, over: true }], held: [{ hand: 0, svg: P_.tablet() }, { hand: 1, svg: P_.brush() }], face: t > 4.0 ? 'sus' : 'k:standard', head: 10, blink: blink(t, 1.7) }, 0) };
    const u = tk([[1.0, 0], [1.4, 1, 'io'], [1.55, 1], [2.0, 0, 'io']], t);
    return { P: stand(ch, '34', 1, { rot: 10 * u, hands: [t < 1.55 ? at(br, 0, -40 * u) : at(be, 0, -40), REST], held: [{ hand: 0, svg: t < 1.55 ? P_.bread(0) : P_.beer(0, .7) }], face: 'k:smirk', head: 6 }, 0) }; },
  '6:r06_kheti': (t, c) => { const { ch } = c;
    if (t < 3.0) { const g = .6 + .4 * abs(sin(t * 3));
      return { P: stand(ch, '34', 1, { rot: -6, hands: [{ lx: 40, ly: 230, over: true }, { lx: 120, ly: 300, over: true }], held: [{ hand: 0, svg: P_.beer(-70 * g, 1), over: true }], face: 'strain', blink: 'closed', head: -10 }, 0), front: FX2.bang(140, 80, 'glug', (t % .9) / .9) }; }
    const hics = [3.1, 3.7, 4.2], last = hics.filter(h => t > h).pop() || -9, j = t - last < .2 ? sin((t - last) / .2 * PI) : 0;
    if (t < 4.6) { const sw = sin(t * 3);
      return { P: stand(ch, '34', 1, { rot: 10 * sw, hands: [{ lx: 80, ly: 520, bow: .8 }, REST], held: [{ hand: 0, svg: P_.beer(150, 1) }], face: 'k:happy', blink: 'half', head: 8 * sw }, -50 * j), front: FX2.hic(60, 130, (t - last) / .8) }; }
    const f = tk([[4.6, 0], [5.0, 1, 'in']], t);   // timber! flat on his back with the empty jar
    return { P: stand(ch, '34', 1, { rot: -84 * f, hands: [{ f: .6, d: -.5 * f }, { f: .6, d: -.7 * f }], face: f > .9 ? 'ko' : 'k:happy', blink: f > .9 ? null : 'half' }, 90 * f), front: f > .9 ? FX2.zzz(-560, 760, t) + P_.beer(110, .9)(-300, 900) : '' }; },

  // ---------- 7. the scribe's log (6.96 s): "I'm here", "he's... brewing beer", the scorpion; Kheti + wife peek from the corner
  '7:r07_scribe': (t, c) => { const { ch } = c, write = abs(sin(t * 10));
    const tick = t > 1.2 && t < 1.6, brow = t > 2.1 && t < 3.2;
    const lbl = t > 3.4 ? FX2.label(240, 140, t > 4.6 ? 'SCORPION' : 'BREWING BEER', 46, (t - (t > 4.6 ? 4.6 : 3.4)) / .3) : '';
    return { P: stand(ch, '34', 1, { hands: [{ lx: 60, ly: 470, over: true }, { lx: 140 + (tick ? 60 : 0), ly: 460 - 30 * write * !brow, over: true }], held: [{ hand: 0, svg: P_.tablet() }, { hand: 1, svg: P_.brush() }],
      face: brow ? 'sus' : (t > 3.4 ? 'k:smirk' : 'k:standard'), head: brow ? -6 : 10, blink: blink(t, 1.9) }, 0), front: lbl + (tick ? FX2.bang(260, 260, '✓', (t - 1.2) / .4) : '') }; },
  '7:r07_nebi': (t, c) => { const { ch } = c;
    if (t < 1.0) return { P: stand(ch, '34', -1, { hands: [REST, REST], face: 'k:standard', head: 4, blink: blink(t, 1.2) }, breathe(t, 3)) };
    if (t < 2.0) return { P: stand(ch, '34', -1, { hands: [{ lx: 20, ly: 440, over: true, bow: .6 }, REST], face: 'k:happy', viseme: talk(t), head: -3 }, 0) };
    if (t < 3.1) return { P: stand(ch, '34', -1, { hands: [REST, { lx: 260, ly: 420, bow: .3 }], face: 'awkward', viseme: talk(t), head: 6 }, 0) };
    if (t < 4.6) { const st = t * 9;   // mimes stirring a beer vat
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -60 + 60 * cos(st), ly: 520 + 30 * sin(st), over: true }, { lx: 30 + 60 * cos(st), ly: 500 + 30 * sin(st), over: true }], face: 'awkward', viseme: talk(t), head: 4 * sin(st) }, 0) }; }
    if (t < 5.4) { const hop = abs(sin(t * 14));   // "a scorpion!" hops holding his foot
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -90, ly: 700, bow: .5 }, { f: .6, d: -.6 }], face: 'scream', feet: [{ x: -40 }, { x: 38, lift: 160 }] }, -50 * hop) }; }
    return { P: stand(ch, '34', 1, { hands: [REST, REST], face: 'terrified', head: 6 }, 0) }; },
  '7:r07_kheti': (t, c) => { const { ch } = c;
    if (t < 5.0) return { hide: true, P: stand(ch, '34', -1, {}) };
    const p = tk([[5.0, 0], [5.3, 1, 'out']], t);
    return { P: stand(ch, '34', -1, { rot: -14 * p, hands: [{ f: .4, d: .3 }, t > 5.8 ? wave(t, 10) : REST], face: t > 5.8 ? 'awkward' : 'sus', head: -8 }, 0), shift: [160 * (1 - p), 0] }; },
  '7:r07_wife': (t, c) => { const { ch } = c;
    if (t < 5.6) return { hide: true, P: stand(ch, '34', -1, {}) };
    const p = tk([[5.6, 0], [5.85, 1, 'out']], t), sh = sin(t * 18);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -40, ly: 520 }, { lx: 60, ly: 80 + 20 * sh, bow: .3 }], held: [{ hand: 1, svg: P_.pin(20 + 10 * sh) }], face: 'rage', head: -4 }, 0), shift: [200 * (1 - p), 0] }; },

  // ---------- 8. the doctor (4.74 s): the rock on the foot, hop, splint, bandage, proud limp
  '8:r08_kheti': (t, c) => { const { ch } = c, rk = pt(c, 'rock', [120, 1104]), FXL = 38;
    if (t < .45) return { P: stand(ch, '34', 1, { hands: [{ lx: -60, ly: 120, bow: .4 }, { lx: 60, ly: 110, bow: .4 }], held: [{ hand: 0, svg: P_.rock() }], face: 'strain', head: -6 }, 20) };
    if (t < 1.6) { const hop = abs(sin(t * 11)), dropY = tk([[.45, 0], [.6, 1, 'in']], t);
      return { P: stand(ch, 'front', 1, { hands: [{ lx: 60, ly: 760, bow: .5 }, { f: .6, d: -.6 + .3 * sin(t * 30) }], face: 'wail', feet: [{ x: -40 }, { x: 38, lift: 180 }] }, -80 * hop),
        front: (t < .65 ? P_.rock()(40, 120 + (rk[1] - 160) * dropY) : '') + FX2.bang(160, 520, 'BOOM', (t - .5) / .5) }; }
    const wraps = tk([[2.6, 0], [3.6, 4]], t), splint = t > 2.0;
    if (t < 3.7) { const P = stand(ch, 'front', 1, { rot: 6, hands: [{ lx: 210, ly: 300, bow: .3 }, REST], face: t < 2.6 ? 'wail' : 'awkward', feet: [{ x: -40 }, { x: 38, lift: 30 }] }, 0);
      return { P, front: splint ? FX2.splint(FXL, G - 290, wraps) : '' }; }
    const P = walk(ch, t - 3.7, { dir: 1, x0: 0, T: .3, S: 40, view: '34', face: 'proud', lift: 20 });
    return { P, front: FX2.splint(P.feet[1].x, G - 290 - (P.feet[1].lift || 0), 4) }; },
  '8:r08_nebi': (t, c) => { const { ch } = c, K = pt(c, '@kheti', [-296, 876]);
    if (t < .7) return { P: walk(ch, t, { dir: -1, x0: 120, T: .24, S: 40, face: 'k:standard', hands: [{ lx: -40, ly: 470, over: true }, { lx: 40, ly: 470, over: true }], held: [{ hand: 0, svg: P_.basket() }] }) };
    if (t < 3.7) { const r = tk([[.7, 0], [1.0, 1, 'out']], t);
      return { P: stand(ch, '34', -1, { x: 0, rot: -8, hands: [at(lerpP([-60, 500], [K[0] + 120, K[1] - 600], r)), at(lerpP([60, 500], [K[0] + 140, K[1] - 480], r))], face: t < 2.6 ? 'terrified' : 'k:standard', head: 6 }, 0), front: t < 1.0 ? P_.basket()(-80 * r, 900) : P_.basket()(-80, 900) }; }
    return { P: stand(ch, '34', -1, { hands: [REST, { lx: -180, ly: 300, bow: .3 }], face: 'k:happy', head: -4 }, 0), front: P_.basket()(-80, 900) }; },
  '8:r08_doctor': (t, c) => { const { ch } = c, K = pt(c, '@kheti', [118, 1260, 1.31]), r = K[2] || 1;
    if (t < 1.0) return { P: stand(ch, '34', 1, { hands: [{ lx: 60, ly: 330, over: true }, { lx: 150, ly: 340, over: true }], held: [{ hand: 0, svg: P_.scroll(1) }], face: 'k:standard', head: 6, blink: blink(t, 1.4) }, 0) };
    const tx = K[0] - 230 * r, ty = K[1] - G;
    if (t < 1.8) { const u = (t - 1.0) / .8; return { P: walk(ch, t - 1.0, { dir: 1, x0: 0, T: .22, S: 0, face: 'k:standard' }), shift: [tx * u, ty * u] }; }
    if (t < 3.7) { const w = sin(t * 12), kn = tk([[1.8, 0], [2.1, 1, 'out']], t);   // kneels at the leg: planks, then the wrap
      const foot = [230 * r * 0 + 230 + 38 * r, G - 150 * r];
      return { P: stand(ch, '34', 1, { rot: 26 * kn, hands: [at(foot, -30, 20 * w), at(foot, 40, -20 * w)], held: t < 2.6 ? [{ hand: 1, svg: P_.hoe ? ((x, y) => box(x - 10, y - 110, 22, 220, '#b8834a', 4)) : null }] : [], face: 'k:smirk', head: 14 }, 160 * kn), shift: [tx, ty] }; }
    return { P: stand(ch, '34', 1, { hands: [{ lx: 40, ly: 480, over: true }, { lx: 120, ly: 300, bow: .3 }], face: 'proud', head: -4 }, 0), shift: [tx, ty] }; },

  // ---------- 9. the workers' village at night (5.45 s): snoring into his ear, sandy bread, the pebble, worn teeth, bread pillow
  '9:r09_nebi': (t, c) => { const r = A9(t, c); r.shift = [240, 0]; return r; },
  '9:_nebi': (t, c) => { const { ch } = c;
    if (t < 1.4) return { P: lie(1, { hands: [{ lx: -40, ly: 520, over: true, bow: .9 }, { lx: 40, ly: 530, over: true, bow: .9 }], face: t < .7 ? 'k:happy' : 'deadInside', blink: t < .7 ? 'closed' : null }) };
    const up = tk([[1.4, 0], [1.7, 1, 'out'], [4.4, 1], [4.7, 0, 'in']], t);
    if (t < 2.7) { const ch_ = abs(sin(t * 12));
      return { P: lie(1, { hands: [{ lx: 30, ly: 240 + 30 * ch_, over: true, bow: .6 }, REST], held: [{ hand: 0, svg: P_.bitten() }], face: 'strain' }, up), front: t > 1.9 ? FX2.bang(-60, 240, 'CRUNCH', (t - 1.9) / .7) + FX.grains(-40, 280, t) : '' }; }
    if (t < 3.5) return { P: lie(1, { hands: [{ lx: 140, ly: 200, bow: .4 }, REST], held: [{ hand: 0, svg: P_.pebble() }], face: 'confused', head: -6 }, up) };
    if (t < 4.4) return { P: lie(1, { hands: [REST, REST], face: 'cool', head: -4 }, up), front: FX2.shine(-330, 230, t) };
    return { P: lie(1, { hands: [{ lx: -30, ly: 120, over: false, bow: .6 }, REST], face: 'tired', blink: t > 5.0 ? 'closed' : 'half' }, up), back: P_.bread(90)(0, 80) }; },
  '9:r09_kheti': (t, c) => { const { ch } = c, s = sin(t * 2.6), loud = t > 4.4 ? 1.6 : 1.1;
    return { P: lie(-1, { hands: [{ lx: -40, ly: 520, over: true, bow: .9 }, { f: .4, d: .4 }], face: 'k:open', blink: 'closed' }, 0, 10 * s), front: FX2.zzz(380, 640, t, loud), shift: [-240, 0] }; },
  '9:r09_worker1': (t, c) => { const { ch } = c;
    return { P: lie(1, { hands: [{ lx: -40, ly: 520, over: true, bow: .9 }, { lx: 40, ly: 530, over: true, bow: .9 }], face: 'k:standard', blink: 'closed' }, 0, 6 * sin(t * 2)), shift: [-60, 0] }; },
  '9:r09_worker2': (t, c) => { const { ch } = c, roll = tk([[2.8, 0], [3.2, 1, 'io']], t);
    return { shift: [60, 0], P: lie(roll > .5 ? -1 : 1, { hands: [{ f: .5, d: .3 }, { lx: 40, ly: 530, over: true, bow: .9 }], face: 'k:standard', blink: 'closed' }, 0, 30 * sin(PI * roll)) }; },

  // ---------- 10. the top (5.87 s): one block, two million to go, the count, twenty years in seconds, the gold cap
  '10:r10_nebi': (t, c) => { const { ch } = c, cap = pt(c, 'cap', [-504, 540]), old = t > 3.0;
    const swap = old ? { who: 'nebi_old' } : {}, puff = FX2.puff(0, 500, (t - 2.85) / .6), stoop = old ? 1 : 0;
    if (t < 1.0) { const d = tk([[.2, 0], [.7, 1, 'io']], t);
      return { P: stand(ch, '34', -1, { rot: 10 * d, hands: [{ lx: -100, ly: 120 + 500 * d, bow: .4 }, { lx: 40, ly: 120 + 500 * d, bow: .4 }], face: 'strain' }, 60 * d), front: P_.block(1.5)(-30 - 200 * d, 150 + 860 * d) }; }
    if (t < 1.8) return { P: stand(ch, 'back', 1, { hands: [{ lx: -40, ly: 200, over: true, bow: .6 }, REST], face: 'jawdrop', head: 12 }, 0), front: P_.block(1.5)(-230, 1010) };
    if (t < 2.85) { const n = t < 2.15 ? '1…' : t < 2.45 ? '2…' : '2,300,000';
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -150, ly: 300, bow: .3 }, { lx: 150 + 20 * sin(t * 20), ly: 320, bow: .3 }], face: t < 2.45 ? 'k:standard' : 'deadInside', viseme: t < 2.45 ? talk(t) : null }, 0), front: FX2.count(0, -40, n) + P_.block(1.5)(-230, 1010) }; }
    if (t < 4.2) return { ...swap, P: stand(ch, 'front', 1, { rot: 10 * stoop, hands: [REST, REST], face: 'tired', head: 8 }, 40 * stoop), front: puff + P_.block(1.5)(-230, 1010) };
    const r = tk([[4.2, 0], [4.6, 1, 'out']], t);   // both old men lay hands on the golden cap
    return { ...swap, P: stand(ch, '34', -1, { rot: 10, hands: [at(lerpP([-60, 560], [cap[0] + 90, cap[1] - 40], r)), at(lerpP([40, 560], [cap[0] + 140, cap[1] - 10], r))], face: r > .9 ? 'proud' : 'tired', head: 6 }, 40), front: (r > .9 ? FX.shine(cap[0], cap[1] - 60, t) : '') + P_.block(1.5)(-230, 1010) }; },
  '10:r10_kheti': (t, c) => { const { ch } = c, cap = pt(c, 'cap', [553, 555]), old = t > 3.0;
    const swap = old ? { who: 'kheti_old' } : {}, puff = FX2.puff(0, 500, (t - 2.85) / .6);
    if (t < 1.0) { const d = tk([[.3, 0], [.8, 1, 'io']], t);
      return { P: stand(ch, '34', 1, { rot: 10 * d, hands: [{ lx: -40, ly: 120 + 500 * d, bow: .4 }, { lx: 100, ly: 120 + 500 * d, bow: .4 }], face: 'strain' }, 60 * d), front: P_.block(1.5)(30 + 200 * d, 150 + 860 * d) }; }
    if (t < 2.85) return { P: stand(ch, '34', 1, { rot: 8, hands: [{ lx: 40, ly: 620, bow: .5 }, { lx: 110, ly: 630, bow: .5 }], face: 'tired', head: 8 }, 30), front: FX.sweat(80, 150, t) + P_.block(1.5)(230, 1010) };
    if (t < 4.2) return { ...swap, P: stand(ch, '34', 1, { rot: 12, hands: [REST, { lx: 160, ly: 520 }], held: [{ hand: 1, svg: P_.cane(0) }], face: 'tired', head: 8 }, 40), front: puff + P_.block(1.5)(230, 1010) };
    const r = tk([[4.2, 0], [4.6, 1, 'out']], t);
    return { ...swap, P: stand(ch, '34', 1, { rot: 10, hands: [{ lx: -60, ly: 520 }, at(lerpP([60, 560], [cap[0] - 120, cap[1] - 20], r))], held: [{ hand: 0, svg: P_.cane(0) }], face: r > .9 ? 'proud' : 'tired', head: 6 }, 40), front: P_.block(1.5)(230, 1010) }; },
  '10:r10_pharaoh': (t, c) => { const { ch } = c, nod = t > 4.8 && t < 5.5 ? sin((t - 4.8) * 18) : 0;
    return { P: stand(ch, 'front', 1, { hands: t > 5.2 ? [REST, { lx: 170, ly: 330, bow: .3 }] : CROSS, face: t > 4.8 ? 'k:smirk' : 'cool', head: 8 * nod, blink: blink(t, 2.2) }, 0) }; },

  // ---------- 11. home again (4.91 s): happy hoeing, the next flood, the next summons; Kheti waves from the Drunkards
  '11:r11_nebi_old': (t, c) => { const { ch } = c, wl = G - 75 * tk([[1.4, 0], [3.2, 1, 'io']], t), fx = wl < G - 10 ? FX2.wade(0, wl, 190, t) : '';
    if (t < 1.5) { const dig = abs(sin(t * 6));
      return { P: stand(ch, '34', 1, { rot: 12 + 10 * dig, hands: [{ f: .6, d: .1 + .4 * dig, over: true }, { f: .5, d: .3 + .4 * dig }], held: [{ hand: 0, svg: P_.hoe(30 + 50 * dig) }], face: 'k:happy', head: 6 }, 20), front: fx }; }
    if (t < 3.2) return { P: stand(ch, '34', 1, { rot: 12, hands: [{ f: .5, d: .2, over: true }, REST], held: [{ hand: 0, svg: P_.hoe(10) }], face: t < 2.4 ? 'confused' : 'sus', head: 14 }, 20), front: fx };
    if (t < 4.0) { const dr = tk([[3.2, 0], [3.5, 1, 'in']], t);
      return { P: stand(ch, '34', 1, { rot: 12, hands: [REST, REST], face: 'deadInside', head: 4 }, 20), front: fx + P_.hoe(30 + 60 * dr)(120, 520 + 280 * dr) }; }
    const turn = tk([[4.0, 0], [4.5, 1, 'io']], t);
    return { P: stand(ch, turn < .5 ? '34' : 'front', 1, { rot: 12 * (1 - turn), hands: [REST, REST], face: 'deadInside', blink: null, head: 0 }, 20), front: fx }; },
  '11:r11_scribe': (t, c) => { const { ch } = c;
    if (t < 2.4) { const r = sin(t * 5);
      return { P: stand(ch, '34', -1, { rot: 6 * r, hands: [{ f: .4 + .2 * r, d: .4 }, { f: .5 + .2 * r, d: .5 }], held: [{ hand: 1, svg: P_.oar(20 + 30 * r) }], face: 'k:standard' }, 0) }; }
    const o = tk([[2.4, 0], [2.8, 1, 'out']], t);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 380, over: true }, { lx: 40, ly: 380, over: true }], held: [{ hand: 0, svg: P_.scroll(o) }], face: 'k:smirk', viseme: t > 2.8 && t < 3.8 ? talk(t) : null }, 0) }; },
  '11:r11_kheti_old': (t, c) => { const { ch } = c, j = abs(sin(t * 7));
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -170 + 40 * sin(t * 12), ly: 120, bow: .3 }, { lx: 120, ly: 420, over: true }], held: [{ hand: 1, svg: P_.sign('DRUNKARDS') }, { hand: 0, svg: P_.mug(20 * sin(t * 12)) }], face: 'k:happy', viseme: talk(t) }, -60 * j) }; },
};

export const ACT = { ...ACT1, ...ACT2 };
