// ROME "regular guy": per-second acting for the RicksClips puppets (follows ROME_ACTIONS.md, timed to timeline.json).
// act(t, c) -> { P, front?, back?, backOrder?, shift?: [dx, dy] (moves the WHOLE figure, feet too), hide?: true }
// c = { dur, ch, pts, rpm }: pts = named 3D prop points in THIS figure's rig coords (ground G = 1010, x = 0 = anchor),
// '@name' = another figure's feet [x, y, kRatio] (kRatio = that figure's px-per-rig / mine), rpm = rig units per metre.
import { track, cycle, reachDrop, blinkAt, ease, G } from '../../everest_build/chars/rig_local.mjs';
const INK = '#2a1a1f', sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const tk = (keys, t) => track(keys, t);
const ln = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rot = (a, x, y, s) => `<g transform="translate(${x},${y}) rotate(${a})">${s}</g>`;

// ---------------------------------------------------------------- held props (drawn at the hand; a = angle deg, m = mirror)
const P_ = {
  broom: (a = 0) => (x, y) => rot(a, x, y, ln('M0,-170 L0,330', 13, '#a8743c') + `<path d="M-60,330 L60,330 L80,450 L-80,450 Z" fill="#d9b25a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + ln('M-50,380 L50,380', 4, '#a8862e')),
  bucket: (a = 0, full = true) => (x, y) => rot(a, x, y, `<path d="M-62,10 L62,10 L50,130 L-50,130 Z" fill="#8a5a32" stroke="${INK}" stroke-width="7"/>` + ln('M-62,45 L62,45 M-58,95 L58,95', 4, '#5d3a1f') + ln('M-60,12 Q0,-70 60,12', 5, '#888') + (full ? `<ellipse cx="0" cy="14" rx="58" ry="12" fill="#7fb4d8" stroke="${INK}" stroke-width="5"/>` : '')),
  coin: (s = 1) => (x, y) => `<circle cx="${x}" cy="${y - 22 * s}" r="${20 * s}" fill="#f2c230" stroke="${INK}" stroke-width="5"/><circle cx="${x - 5 * s}" cy="${y - 27 * s}" r="${6 * s}" fill="#fff" opacity=".6"/>`,
  keys: (j = 0) => (x, y) => `<circle cx="${x}" cy="${y + 30}" r="30" fill="none" stroke="${INK}" stroke-width="14"/><circle cx="${x}" cy="${y + 30}" r="30" fill="none" stroke="#c9a33a" stroke-width="7"/>` +
    [-30, 0, 30].map((d, i) => rot(d + 12 * sin(j + i * 2), x, y + 58, ln('M0,0 L0,62 M0,50 L14,50 M0,62 L12,62', 6, '#c9a33a'))).join(''),
  bowl: (tilt = 0, food = true) => (x, y) => rot(tilt, x + 10, y - 10, (food ? `<ellipse cx="0" cy="-16" rx="66" ry="16" fill="#9c5a2a" stroke="${INK}" stroke-width="5"/>` : '') + `<path d="M-74,-16 Q0,90 74,-16 Z" fill="#c8794a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + ln('M-50,8 Q0,40 40,10', 4, '#e8a070')),
  ladle: (a = 0, full = false) => (x, y) => rot(a, x, y, ln('M0,0 L150,0', 9, '#9aa0aa') + `<path d="M140,-8 Q175,60 215,-8 Z" fill="#9aa0aa" stroke="${INK}" stroke-width="6"/>` + (full ? `<ellipse cx="178" cy="-8" rx="34" ry="8" fill="#9c5a2a"/>` : '')),
  amphora: (a = 0, cork = true) => (x, y) => rot(a, x, y, `<path d="M-30,-150 L30,-150 L34,-110 Q90,-60 70,40 Q55,120 0,170 Q-55,120 -70,40 Q-90,-60 -34,-110 Z" fill="#c46a3a" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
    ln('M-34,-112 Q-80,-120 -70,-60 M34,-112 Q80,-120 70,-60', 7, '#c46a3a') + ln('M-60,20 Q0,40 60,20', 5, '#9a4a26') + (cork ? `<rect x="-22" y="-182" width="44" height="36" rx="8" fill="#d9b27a" stroke="${INK}" stroke-width="6"/>` : '') +
    `<path d="M-14,-150 L-26,-205 L6,-185 Z" fill="#7fae8a" stroke="${INK}" stroke-width="5"/>`),
  sack: (full = 1) => (x, y) => `<path d="M${x - 70},${y + 20} Q${x - 95},${y + 150 * full + 60} ${x},${y + 170 * full + 60} Q${x + 95},${y + 150 * full + 60} ${x + 70},${y + 20} Q${x},${y - 10} ${x - 70},${y + 20} Z" fill="#d9b27a" stroke="${INK}" stroke-width="7"/>` + ln(`M${x - 50},${y + 30} Q${x},${y + 45} ${x + 50},${y + 30}`, 5, '#a8823f'),
  toga: (white = false, sw = 0) => (x, y) => `<path d="M${x - 40},${y} Q${x - 75 + 15 * sw},${y + 140} ${x - 55},${y + 260} L${x + 60},${y + 250} Q${x + 80 - 15 * sw},${y + 120} ${x + 40},${y} Z" fill="${white ? '#ffffff' : '#a99a7a'}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` +
    (white ? '' : `<circle cx="${x - 10}" cy="${y + 120}" r="16" fill="#7d6b4a"/><circle cx="${x + 25}" cy="${y + 190}" r="11" fill="#7d6b4a"/><circle cx="${x - 30}" cy="${y + 210}" r="9" fill="#6d5b3a"/>`) + ln(`M${x - 20},${y + 30} Q${x - 30},${y + 140} ${x - 10},${y + 240}`, 4, white ? '#e2e0ec' : '#8a7a5a'),
  jug: (a = 0, col = '#c48a3a') => (x, y) => rot(a, x, y, `<path d="M-26,-70 L26,-70 Q60,-20 50,40 Q40,80 0,82 Q-40,80 -50,40 Q-60,-20 -26,-70 Z" fill="${col}" stroke="${INK}" stroke-width="7"/>` + ln('M30,-60 Q80,-40 48,10', 6, col)),
  tablet: (open = 1) => (x, y) => `<rect x="${x - 10}" y="${y - 110}" width="120" height="150" rx="8" fill="#8a5a32" stroke="${INK}" stroke-width="6" transform="rotate(-10 ${x} ${y})"/><rect x="${x + 4}" y="${y - 96}" width="92" height="122" rx="4" fill="#3d2a1c" transform="rotate(-10 ${x} ${y})"/>` + ln(`M${x + 12},${y - 70} L${x + 80},${y - 82} M${x + 14},${y - 40} L${x + 70},${y - 50} M${x + 16},${y - 10} L${x + 84},${y - 22}`, 3, '#d9b27a'),
  stylus: () => (x, y) => ln(`M${x},${y} L${x + 50},${y - 90}`, 6, '#c9a33a'),
  scroll: (o = 1) => (x, y) => `<rect x="${x - 20}" y="${y - 120 * o}" width="${150}" height="${130 * o}" fill="#f1e2b8" stroke="${INK}" stroke-width="6"/>` + ln(`M${x - 25},${y - 120 * o} L${x + 135},${y - 120 * o} M${x - 25},${y + 10} L${x + 135},${y + 10}`, 14, '#c9a96a') + ln(`M${x},${y - 80 * o} L${x + 100},${y - 80 * o} M${x},${y - 50 * o} L${x + 90},${y - 50 * o}`, 3, '#8a7a5a'),
  sponge: (a = 0) => (x, y) => rot(a, x, y, ln('M-60,0 L230,0', 10, '#a8743c') + `<ellipse cx="262" cy="0" rx="44" ry="34" fill="#e8d36a" stroke="${INK}" stroke-width="7"/>` + [[250, -10], [272, 8], [262, -18], [280, -4]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="#b9a34a"/>`).join('')),
  oiljug: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-14,-58 L14,-58 L16,-36 Q46,-10 38,30 Q30,56 0,58 Q-30,56 -38,30 Q-46,-10 -16,-36 Z" fill="#6f8f3a" stroke="${INK}" stroke-width="7"/>`),
  strigil: (a = 0) => (x, y) => rot(a, x, y, ln('M0,0 L70,0 Q170,-10 190,-90', 12, '#c9a33a')),
  pot: () => (x, y) => `<path d="M${x - 60},${y - 20} L${x + 60},${y - 20} Q${x + 70},${y + 60} ${x},${y + 70} Q${x - 70},${y + 60} ${x - 60},${y - 20} Z" fill="#555a64" stroke="${INK}" stroke-width="7"/>` + ln(`M${x - 70},${y - 20} L${x + 70},${y - 20}`, 8, '#777c88'),
  pillow: () => (x, y) => `<path d="M${x - 130},${y - 40} Q${x},${y - 90} ${x + 130},${y - 40} Q${x + 150},${y + 20} ${x + 130},${y + 70} Q${x},${y + 110} ${x - 130},${y + 70} Q${x - 150},${y + 20} ${x - 130},${y - 40} Z" fill="#9db7d8" stroke="${INK}" stroke-width="8"/>`,
  rag: (w = 0) => (x, y) => `<path d="M${x - 40},${y - 10} Q${x},${y - 30 + 10 * w} ${x + 45},${y - 8} L${x + 40},${y + 40} Q${x},${y + 30 - 10 * w} ${x - 45},${y + 44} Z" fill="#e8e0c8" stroke="${INK}" stroke-width="6"/>`,
  token: () => (x, y) => `<circle cx="${x}" cy="${y - 34}" r="28" fill="#c8b07a" stroke="${INK}" stroke-width="6"/>` + ln(`M${x - 10},${y - 44} L${x + 10},${y - 24}`, 3, '#8a7a4a'),
  flint: (a = 0) => (x, y) => rot(a, x, y, `<path d="M-20,-30 L24,-26 L18,20 L-24,14 Z" fill="#8f949c" stroke="${INK}" stroke-width="6"/>`),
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
const ACT0 = {
  // ---------- 1. morning street (3.56 s): yawn, the bucket, cartoon dodge, the neighbour gets the slops
  '1:r01_marcus': (t, c) => { const { ch } = c;
    if (t < .5) return { P: walk(ch, t, { dir: -1, x0: 130, T: .22, S: 60, face: 'k:standard' }) };
    const X = 130 - 60 / .22 * .5 > 0 ? 130 - 60 / .22 * .5 : 0;
    if (t < 1.35) { const s = tk([[.5, 0], [.8, 1, 'out'], [1.2, 1], [1.35, .2]], t);
      return { P: stand(ch, 'front', 1, { x: X, hands: [{ f: .2 + .3 * s, d: .9 - 1.85 * s, bow: .3 }, { f: .2 + .3 * s, d: .9 - 1.85 * s, bow: .3 }], head: -6 * s, face: s > .5 ? 'k:open' : 'k:standard', blink: s > .5 ? 'closed' : null }, -18 * s) }; }
    if (t < 2.3) { const up = tk([[1.35, 0], [1.6, 1, 'out']], t), shock = t > 1.95;
      return { P: stand(ch, '34', -1, { x: X, hands: shock ? [{ f: .45, d: -.2 }, { f: .45, d: -.25 }] : [REST, REST], head: -14 * up, face: shock ? 'terrified' : 'confused' }, shock ? -10 : 0) }; }
    if (t < 2.85) { const u = (t - 2.3) / .55, arc = sin(PI * u);   // the leap: tucked, flailing, to the right
      const P = { view: 'side', dir: 1, x: X + 300 * ease.io(u), y: 0, rot: 18 * arc, noShadow: true, feet: [{ x: X + 300 * ease.io(u) - 60, lift: 60 + 150 * arc, toe: 30 }, { x: X + 300 * ease.io(u) + 40, lift: 90 + 160 * arc, toe: 40 }],
        hands: [{ f: .5 * sin(t * 40), d: -.6 }, { f: -.4 * sin(t * 40), d: -.7 }], face: 'scream' };
      P.y = reachDrop(ch, P) - 230 * arc; P.pivot = [P.x, 700]; return { P }; }
    const land = tk([[2.85, 1], [3.0, 0, 'out']], t), tug = sin((t - 2.95) * 14) * (t > 3.0 ? 1 : 0);
    return { P: stand(ch, '34', -1, { x: X + 300, hands: [{ lx: -60, ly: 600 + 20 * tug, over: true, bow: .8 }, { lx: 70, ly: 610 - 20 * tug, over: true, bow: .8 }], head: 5, face: 'awkward', blink: blink(t, 1.2, .1) }, 40 * land) }; },
  '1:r01_neighbor': (t, c) => { const { ch } = c, me = pt(c, '@marcus', [200, 857]);
    const sw = sin(t * 7), stepU = tk([[1.75, 0], [2.7, 1, 'io']], t), X = me[0] * stepU, sy = (me[1] - G) * stepU;
    const hit = t > 3.0, k = hit ? Math.exp(-(t - 3.0) * 4) : 0;
    const broomA = hit ? 25 : -28 + 16 * sw;
    const hands = [{ lx: -10 + 30 * sw, ly: 360, over: true, bow: .6 }, { lx: 60 + 40 * sw, ly: 520, over: true, bow: .6 }];
    const nod = t > 1.0 && t < 1.6 ? 6 * sin((t - 1.0) * 16) : 0;
    const P = stand(ch, '34', 1, { x: X + (hit ? 6 * k * sin(t * 50) : 0), hands: hit ? [{ lx: -30, ly: 520, over: true }, { lx: 40, ly: 600, over: true }] : hands, held: [{ hand: 1, svg: P_.broom(broomA) }],
      head: hit ? 6 : (t > 1.0 && t < 1.6 ? -10 + nod : 4), face: hit ? (t < 3.25 ? 'deadInside' : 'rage') : (t > 1.0 && t < 1.6 ? 'k:smirk' : 'k:standard'), blink: hit ? null : blink(t, 1.9, .3) }, hit ? 22 * k : 0);
    return { P, shift: [0, sy], front: hit ? FX.slop(X, ch.bodyTop - 300 + 140 * (1 - k)) + FX.drips(X, ch.bodyTop - 200, t, 8) : '' }; },

  // ---------- 2. the stairs (5.97 s): climb, collapse, coins one by one, the door, the key, the fire bucket
  '2:r02_marcus': (t, c) => { const { ch } = c, L = pt(c, '@landlord', [435, 954]), door = pt(c, 'doorway', [136, 509]);
    if (t < 1.7) { const u = t / 1.7, sx = -560 * (1 - u), sy = 360 * (1 - u);
      const P = walk(ch, t, { dir: 1, x0: 0, T: .24, S: 0, lift: 70, face: t < 1.0 ? 'k:standard' : 'tired', hands: t > 1.0 ? [{ f: .6, d: .2 }, REST] : null, lean: 10 });
      return { P, shift: [sx, sy] }; }
    if (t < 2.6) { const h = abs(sin(t * 9));   // bent double, hands on knees, panting
      const P = stand(ch, '34', 1, { rot: 24, hands: [{ lx: 60, ly: 760, bow: .4 }, { lx: 110, ly: 770, bow: .4 }], head: 10 + 4 * h, face: 'tired', blink: null }, 30 + 10 * h);
      return { P, front: FX.sweat(80, ch.bodyTop - 150, t) }; }
    if (t < 3.85) { const pour = Math.floor((t - 2.6) * 6) % 2, toL = lerpP([0, 0], [L[0] - 330, 0], 1);
      const X = tk([[2.6, 0], [2.9, toL[0] * .5]], t);
      return { P: stand(ch, '34', 1, { x: X, hands: [REST, { f: .7, d: .1 + .08 * pour, over: true }], held: [{ hand: 1, svg: P_.coin(.9) }], face: 'awkward', head: 3, blink: blink(t, 1.4, .2) }, breathe(t, 3)),
        front: pour ? P_.coin(.7)(X + 250, ch.bodyTop + 330 + 60 * ((t * 6) % 1)) : '' }; }
    const X = (L[0] - 330) * .5, peek = tk([[3.9, 0], [4.5, 1, 'out'], [5.2, 1], [5.5, .3]], t), key = t > 4.75;
    return { P: stand(ch, '34', 1, { x: X + 60 * peek, rot: 10 * peek, hands: key ? [REST, { f: .5, d: .4, over: true }] : [REST, REST], held: key ? [{ hand: 1, svg: P_.keys(t * 9) }] : [],
      head: 6 * peek, face: t < 4.5 ? 'confused' : (t < 5.3 ? 'bruh' : 'deadInside'), blink: blink(t, 2, .5) }, 0) }; },
  '2:r02_landlord': (t, c) => { const { ch } = c, door = pt(c, 'doorway', [-353, 486]), bucket = pt(c, 'firebucket', [-667, 743]), M = pt(c, '@marcus', [-513, 1077]);
    if (t < 1.7) { const beck = t > .9 ? sin(t * 12) : 0;   // jingling keys, turns: "keep up!"
      return { P: stand(ch, '34', -1, { hands: [{ f: .5 + .2 * beck, d: -.1 }, { f: .3, d: .6 }], held: [{ hand: 1, svg: P_.keys(t * 14) }], head: -4, face: t > .9 ? 'k:open' : 'strain', viseme: t > .9 ? talk(t) : null }, breathe(t, 3)) }; }
    if (t < 3.85) { const bite = t > 3.25 && t < 3.7;   // palm out, counts the coins, bites one
      return { P: stand(ch, '34', -1, { hands: [bite ? { lx: -40, ly: 250, over: true, bow: .8 } : { f: .65, d: .15 }, { f: .2, d: .8 }], held: [{ hand: 0, svg: P_.coin(bite ? .8 : 1.1) }], head: bite ? -6 : 6, face: bite ? 'strain' : 'money', blink: blink(t, 1.6) }, breathe(t, 3)) }; }
    if (t < 4.6) { const u = tk([[3.85, 0], [4.0, 1, 'out'], [4.55, 1]], t), sw = tk([[3.95, 0], [4.55, 1]], t);
      return { P: stand(ch, '34', -1, { hands: [at(lerpP([door[0] + 40, door[1] + 120], [door[0] - 60, door[1] + 120], sw), 0, 0), REST], head: 0, face: 'k:smirk' }, 0) }; }
    if (t < 5.3) return { P: stand(ch, '34', -1, { hands: [{ f: .7, d: .3 }, REST], held: [{ hand: 0, svg: P_.keys(t * 9) }], face: 'k:standard', head: 4 }, breathe(t, 3)) };
    const turn = tk([[5.3, 0], [5.6, 1]], t);   // points at the fire bucket without looking, starts to leave
    return { P: stand(ch, '34', 1, { x: 80 * turn, hands: [at(bucket, 120, -220), REST], head: -8, face: 'k:smirk', blink: 'closed' }, 0) }; },

  // ---------- 3. no kitchen (4.97 s): flint, flames, the door bursts, the bucket
  '3:r03_marcus': (t, c) => { const { ch } = c, stove = pt(c, 'stove', [124, 767]);
    if (t < 1.3) { const strike = Math.max(0, sin(t * 22)) * (t > .6 ? 1 : 0);
      return { P: stand(ch, '34', 1, { rot: 14, hands: t < .6 ? [at(stove, -40, -40), at(stove, 30, -40)] : [at(stove, -30, -120 - 30 * strike), at(stove, 40, -120 + 30 * strike)],
        held: t < .6 ? [{ hand: 1, svg: P_.pot() }] : [{ hand: 0, svg: P_.flint(30 * strike) }, { hand: 1, svg: P_.flint(-20) }], head: 14, face: 'k:standard', blink: blink(t, 1.5) }, 120),
        front: t > .9 && strike > .5 ? FX.sparkle(stove[0], stove[1] - 70, .5, t * 300) : '' }; }
    if (t < 2.3) { const rub = sin(t * 30);
      return { P: stand(ch, '34', 1, { rot: 8, hands: [{ lx: 40 + 20 * rub, ly: 470, over: true, bow: .9 }, { lx: 90 - 20 * rub, ly: 480, over: true, bow: .9 }], head: 6, face: 'delight' }, 60) }; }
    if (t < 3.05) { const turn = tk([[2.3, 0], [2.55, 1, 'out']], t);
      return { P: stand(ch, t < 2.45 ? '34' : 'front', -1, { hands: [{ f: .5, d: -.3 * turn }, { f: .5, d: -.3 * turn }], head: -6 * turn, face: 'terrified' }, -12 * turn) }; }
    const k = Math.exp(-(t - 3.05) * 5);   // drenched: sits on the floor with a soot moustache, dripping
    const P = sit(ch, '34', 1, 1010 - 40, { hands: [{ lx: -110, ly: 600, bow: .6 }, { lx: 120, ly: 610, bow: .6 }], head: 8, face: 'deadInside', blink: blink(t, 1.6, .2) }, 6 * k * sin(t * 40));
    const Y = P.y;
    return { P, front: FX.drips(0, Y + ch.bodyTop - 240, t, 7, '#8fc8ec') + (t < 3.3 ? FX.water(0, Y + ch.bodyTop - 330 + 200 * (1 - k)) : '') + FX.stache(0, Y + 172) }; },
  '3:r03_landlord': (t, c) => { const { ch } = c, stove = pt(c, 'stove', [152, 955]);
    if (t < 2.2) return { hide: true, P: stand(ch, 'front', 1, {}) };
    if (t < 3.05) { const thr = tk([[2.2, 0], [2.75, 0], [3.0, 1, 'in']], t), boom = tk([[2.2, 1], [2.45, 0, 'out']], t);
      return { P: stand(ch, 'front', 1, { x: 8 * boom * sin(t * 60), hands: [{ lx: -90, ly: 420 - 160 * thr, over: true }, { lx: 90, ly: 420 - 160 * thr, over: true }], held: [{ hand: 1, svg: P_.bucket(-120 * thr, thr < .8) }], face: 'rage', head: -4 * thr }, 0) }; }
    const wag = sin((t - 3.05) * 18), leave = tk([[4.2, 0], [4.97, 1, 'in']], t);
    if (t < 4.2) return { P: stand(ch, 'front', 1, { hands: [{ lx: -70, ly: 260, over: true, bow: .8 }, { lx: 120, ly: 560 }], held: [{ hand: 1, svg: P_.bucket(10, false) }], face: 'strain', head: 4 * wag, viseme: null }, 0),
      front: `<g transform="translate(${-70 + 20 * wag},230)">${ln('M0,0 L0,-60', 12, INK)}</g>` };
    return { P: walk(ch, t - 4.2, { view: 'back', dir: -1, x0: 0, T: .24, S: 50, hands: [REST, { f: .2, d: .8 }], held: [{ hand: 1, svg: P_.bucket(10, false) }] }) }; },

  // ---------- 4. thermopolium (4.72 s): walk up, point at a jar, ladle, coin, taste, mmm
  '4:r04_marcus': (t, c) => { const { ch } = c, jar = pt(c, 'jars1', [-297, 381]), cnt = pt(c, 'counter', [-297, 386]);
    if (t < 1.2) return { P: walk(ch, t, { dir: -1, x0: 330, T: .2, S: 55, face: 'k:happy' }) };
    if (t < 1.8) return { P: stand(ch, '34', -1, { hands: [at(jar, 120, -60), REST], face: 'k:open', viseme: talk(t), head: 4 }, breathe(t, 3)) };
    if (t < 2.8) return { P: stand(ch, '34', -1, { hands: [{ f: .75, d: .15, over: true }, REST], held: [{ hand: 0, svg: P_.bowl(0, t > 2.45) }], face: 'k:happy', head: 3, blink: blink(t, 1.3) }, breathe(t, 3)) };
    if (t < 3.3) { const fl = (t - 2.8) / .5;
      return { P: stand(ch, '34', -1, { hands: [{ f: .3, d: .6, over: true }, { f: .5 + .2 * fl, d: .2 - .4 * fl }], held: [{ hand: 0, svg: P_.bowl(0) }], face: 'k:smirk' }, 0),
        front: P_.coin(1)(-180 * fl, ch.bodyTop + 100 - 260 * sin(PI * fl)) }; }
    const blow = t < 3.8, eat = t > 3.8 ? abs(sin(t * 14)) : 0;
    return { P: stand(ch, '34', -1, { hands: [{ lx: -70, ly: 330 + (blow ? 0 : 40 * eat), over: true, bow: .9 }, { lx: 20, ly: 360, over: true }], held: [{ hand: 0, svg: P_.bowl(-12) }], head: 6, face: blow ? 'k:open' : 'delight', viseme: blow ? 'U' : null }, -4 * eat) }; },
  '4:r04_vendor': (t, c) => { const { ch } = c, cnt = pt(c, 'counter', [177, 570]), jar = pt(c, 'jars1', [177, 563]), M = theirs(c, 'marcus', -170, 470);
    if (t < 1.2) { const w = sin(t * 10);
      return { P: stand(ch, '34', 1, { rot: 6, hands: [at(cnt, -40 + 60 * w, -10), REST], held: [{ hand: 0, svg: P_.rag(w) }], face: 'sideeye', blink: blink(t, 1.7) }, 0) }; }
    if (t < 1.8) { const lift = tk([[1.2, 0], [1.5, 1, 'out']], t);
      return { P: stand(ch, '34', 1, { hands: [at(jar, -20, -20 - 90 * lift), REST], face: 'k:standard', head: 4 }, 0), front: lift > .5 ? FX.stink(jar[0], jar[1] - 40, t, '#ffffff') : '' }; }
    if (t < 2.8) { const u = tk([[1.8, 0], [2.15, 0], [2.5, 1], [2.8, 1]], t);
      return { P: stand(ch, '34', 1, { rot: 8 * u, hands: [REST, at(lerpP([jar[0] - 140, jar[1] - 40], [M[0] - 210, M[1] - 30], u))], held: [{ hand: 1, svg: P_.ladle(-15 - 50 * u * (t > 2.4 ? 1 : 0) + 25, t < 2.5) }], face: 'k:standard', head: 4 }, 0) }; }
    if (t < 3.3) { const fl = (t - 2.8) / .5;
      return { P: stand(ch, '34', 1, { hands: [REST, { f: .6, d: -.4 * fl }], face: fl > .8 ? 'k:smirk' : 'k:open', head: -6 * fl }, -10 * fl) }; }
    const nod = sin(t * 7) * (t > 4.0 ? 1 : 0);
    return { P: stand(ch, '34', 1, { rot: 10, hands: [at(cnt, -30, 0), at(cnt, 60, 10)], head: 5 + 5 * nod, face: t > 4.0 ? 'proud' : 'sideeye', blink: blink(t, 1.8) }, 0) }; },

  // ---------- 5. garum (5.46 s): more!, the amphora, green stink, flies, gulp, thumbs-up in tears
  '5:r05_marcus': (t, c) => { const { ch } = c, i = seg(t, [0, .9, 1.8, 2.7, 3.5, 4.3]);
    const bowl = (o = {}) => [{ hand: 0, svg: P_.bowl(o.a || 0, true) }];
    if (i === 0) return { P: stand(ch, '34', -1, { hands: [{ f: .8, d: -.05 + .05 * sin(t * 12), over: true }, REST], held: bowl(), face: 'k:open', viseme: talk(t), head: -3 }, breathe(t, 3)) };
    if (i === 1) { const b = abs(sin(t * 9));
      return { P: stand(ch, '34', -1, { hands: [{ f: .7, d: .15, over: true }, { lx: 70, ly: 560, bow: .9 }], held: bowl(), face: 'k:happy', head: 3 * b }, -10 * b) }; }
    if (i === 2) return { P: stand(ch, '34', -1, { rot: -6, hands: [{ f: .7, d: .2, over: true }, REST], held: bowl(), face: 'sick', head: -8, blink: null }, 0) };
    if (i === 3) { const sh = sin(t * 26);
      return { P: stand(ch, '34', -1, { hands: [{ f: .6, d: .25, over: true }, { lx: -60 + 70 * sh, ly: 260 + 40 * sh, over: true, bow: .5 }], held: bowl(), face: 'disgust', head: 4 * sh }, 0) }; }
    if (i === 4) { const g = tk([[3.5, 0], [3.8, 1, 'out']], t);
      return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 380 - 140 * g, over: true, bow: .9 }, REST], held: [{ hand: 0, svg: P_.bowl(-60 * g, false), over: true }], head: -10 * g, face: 'strain', blink: 'closed' }, 0) }; }
    const shud = t < 4.75 ? sin(t * 60) * 8 : 0, up = tk([[4.7, 0], [4.95, 1, 'back']], t);
    return { P: stand(ch, '34', -1, { x: shud, hands: [{ f: .55, d: .7 - 1.4 * up }, { f: .2, d: .85, over: false }], held: [{ hand: 1, svg: P_.bowl(30, false) }], face: t < 4.75 ? 'sick' : 'wail', head: 3 }, -8 * up),
      front: up > .5 ? `<g transform="translate(${-200},${ch.bodyTop - 60})"><path d="M0,0 L0,-70" stroke="${INK}" stroke-width="30" stroke-linecap="round"/></g>` : '' }; },
  '5:r05_vendor': (t, c) => { const { ch } = c, i = seg(t, [0, .9, 1.8, 2.7, 3.5, 4.3]), M = theirs(c, 'marcus', -230, 420);
    if (i === 0) { const up = tk([[0, 0], [.5, 1]], t);
      return { P: stand(ch, '34', 1, { hands: [{ f: .3, d: .9 - 1.4 * up }, { f: .3, d: .9 - 1.4 * up }], held: up > .7 ? [{ hand: 1, svg: P_.amphora(10) }] : [], head: -8 * up, face: 'k:standard' }, 0) }; }
    if (i === 1) { const pull = tk([[.9, 0], [1.3, 1, 'back']], t);
      return { P: stand(ch, '34', 1, { hands: [{ f: .5 - .3 * pull, d: -.1 - .2 * pull }, { f: .45, d: .25, over: true }], held: [{ hand: 1, svg: P_.amphora(0, pull < .5), over: true }], face: pull > .5 ? 'k:smirk' : 'k:standard' }, 0),
        front: pull > .4 ? FX.cloud(80, ch.bodyTop + 60 - 200 * (pull - .4), .6 + .9 * (pull - .4)) : '' }; }
    if (i === 2) { const tilt = tk([[1.8, 0], [2.1, 1]], t);
      return { P: stand(ch, '34', 1, { rot: 6 * tilt, hands: [REST, at(lerpP([140, 560], [M[0] - 120, M[1] - 120], tilt))], held: [{ hand: 1, svg: P_.amphora(80 * tilt, false) }], face: 'k:smirk' }, 0),
        front: tilt > .8 ? ln(`M${M[0] - 60},${M[1] - 130} Q${M[0] - 40},${M[1] - 60} ${M[0] - 30},${M[1] + 10}`, 10, '#7a6a2a') : '' }; }
    if (i === 3) return { P: stand(ch, '34', 1, { hands: CROSS, face: 'sideeye', head: 2 * sin(t * 4), blink: blink(t, 2) }, breathe(t, 3)) };
    if (i === 4) return { P: stand(ch, '34', 1, { hands: CROSS, face: 'sus', head: -5 }, 0) };
    const clap = abs(sin(t * 16));
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -30 - 50 * clap, ly: 420, over: true, bow: .8 }, { lx: 30 + 50 * clap, ly: 420, over: true, bow: .8 }], face: 'delight', head: 3 * clap }, -6 * clap) }; },

  // ---------- 6. free grain (4.35 s): the queue faces the official (right), glare, token, the measure pours, sack on the shoulder, grain trickles out
  '6:r06_roman1': (t, c) => { const { ch } = c, i = seg(t, [0, .8, 1.6, 2.4, 3.1]);   // the official behind the table, facing the queue
    const pour = (a) => ({ P: stand(ch, '34', -1, { hands: [{ f: .6 + .1 * a, d: .4 - .5 * a, over: true }, { f: .2, d: .8 }], held: [{ hand: 0, svg: P_.jug(80 * a + 180, '#b9884a') }], face: 'tired', blink: blink(t, 1.4) }, 0) });
    if (i === 0) return pour(tk([[0, 0], [.4, 1]], t));
    if (i === 1) return pour(tk([[.8, 1], [1.2, .2]], t));
    if (i === 2) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 430, over: true }, { lx: 40, ly: 440, over: true }], held: [{ hand: 0, svg: P_.tablet() }, { hand: 1, svg: P_.stylus() }], head: 6 * sin(t * 10), face: 'k:standard' }, 0) };
    if (i === 3) return pour(tk([[2.4, 0], [2.7, 1]], t));
    return { P: stand(ch, '34', -1, { hands: [{ f: .5, d: -.6 + .2 * sin(t * 12) }, { f: .2, d: .8 }], face: 'k:open', viseme: talk(t) }, 0) }; },
  '6:r06_neighbor': (t, c) => { const { ch } = c;
    if (t < .8) return { P: stand(ch, '34', -1, { hands: CROSS, face: 'rage', head: 4, blink: null }, breathe(t, 3)) };
    if (t < 1.6) return { P: stand(ch, '34', 1, { hands: [{ f: .45, d: .45, over: true }, { f: .5, d: .4, over: true }], held: [{ hand: 1, svg: P_.sack(.4 + .6 * (t - .8) / .8) }], face: 'tired' }, 0) };
    const sack = (x, y) => P_.sack(1)(x - 30, y - 140);
    if (t < 2.5) return { P: walk(ch, t - 1.6, { dir: 1, x0: 0, T: .22, S: 50, face: 'sideeye', hands: [REST, { f: .15, d: .85, over: true }], held: [{ hand: 1, svg: P_.sack(.6), over: true }] }) };
    const X = 50 / .22 * .9, sh = sin(t * 9);
    return { P: stand(ch, '34', -1, { x: X, hands: [{ f: .15, d: .85, over: true }, REST], held: [{ hand: 0, svg: P_.sack(.6), over: true }], head: 7 * sh, face: 'tired', blink: null }, 0) }; },
  '6:r06_marcus': (t, c) => { const { ch } = c, N = pt(c, '@neighbor', [-126, 820]);
    const step = tk([[1.6, 0], [2.0, 1]], t), sx = N[0] * step, sy = (N[1] - G) * step;
    if (t < 1.6) { const fw = tk([[.3, 0], [.6, 1]], t);
      return { P: stand(ch, '34', 1, { x: 40 * fw, hands: [REST, { f: .2, d: .85 }], head: 4 * sin(t * 3), face: t < .8 ? 'awkward' : 'k:standard', blink: blink(t, 1.7) }, breathe(t, 3)) }; }
    if (t < 2.0) return { P: walk(ch, t - 1.6, { dir: 1, x0: 0, T: .2, S: 0, lift: 30, face: 'k:happy' }), shift: [sx, sy] };
    if (t < 2.4) return { P: stand(ch, '34', 1, { hands: [REST, { f: .75, d: -.35 }], held: [{ hand: 1, svg: P_.token() }], face: 'k:smirk' }, 0), shift: [sx, sy] };
    if (t < 3.1) return { P: stand(ch, '34', 1, { hands: [{ f: .45, d: .45, over: true }, { f: .5, d: .4, over: true }], held: [{ hand: 1, svg: P_.sack(.4 + (t - 2.4)) }], face: 'k:happy' }, 0), shift: [sx, sy] };
    const sack = (x, y) => P_.sack(1)(x - 30, y - 140), wx = walkX(t - 3.1, { T: .22, S: 62, dir: -1 });
    return { P: walk(ch, t - 3.1, { dir: -1, x0: 0, T: .22, S: 62, face: 'k:happy', blink: 'closed', hands: [{ f: .15, d: .85, over: true }, REST], held: [{ hand: 0, svg: P_.sack(.6), over: true }] }),
      shift: [sx, sy], front: FX.note(wx - 80, 120, t) + FX.grains(wx - 20, 900, t) }; },
  '6:r06_roman2': (t, c) => { const { ch } = c, M = pt(c, '@marcus', [233, 1310]), sc = t > .6 && t < 1.8, step = tk([[2.1, 0], [2.6, 1]], t);
    const P = stand(ch, '34', 1, { hands: [REST, sc ? { lx: 40, ly: 40, bow: .6 } : REST], head: sc ? 8 * sin(t * 18) : 0, face: sc ? 'confused' : 'tired', blink: blink(t, 2) }, breathe(t, 3));
    if (t > 2.1 && t < 2.6) { P.feet[Math.floor(t * 8) % 2].lift = 30; P.y = reachDrop(ch, P); }
    return { P, shift: [M[0] * .85 * step, (M[1] - G) * .85 * step] }; },

  // ---------- 7. the fuller (5.82 s): stomping in the vat, takes the toga, URINA, nose held, sparkling white
  '7:r07_fuller': (t, c) => { const { ch } = c, M = theirs(c, 'marcus', -230, 450), jugs = pt(c, 'jugs', [3, 886]);
    const st = sin(t * 7), feet = [{ x: -40, lift: 70 * Math.max(0, st) }, { x: 40, lift: 70 * Math.max(0, -st) }], bob = -10 * abs(st);
    const i = seg(t, [0, .9, 1.5, 1.8, 2.6, 3.6, 4.6, 5.0]);
    const base = (o, extra = {}) => ({ P: stand(ch, 'front', 1, { feet, face: 'k:happy', blink: blink(t, 1.7), ...o }, bob), ...extra });
    if (i === 1) return base({ hands: [REST, at(M, -40, -20)], face: 'k:open' });
    if (i === 2) return base({ hands: [REST, { lx: 110, ly: 640 }], held: [{ hand: 1, svg: P_.toga(false) }] });
    if (i === 4) return base({ hands: [REST, at(jugs, 40, -80)], face: 'proud', head: 4 });
    if (i === 5) return base({ hands: HIPS, face: 'k:happy', blink: 'closed' }, { front: FX.note(120, ch.bodyTop - 120, t) });
    if (i === 6) { const tw = sin(t * 20); return base({ hands: [{ lx: -70, ly: 420 + 30 * tw, over: true }, { lx: 70, ly: 420 - 30 * tw, over: true }], held: [{ hand: 1, svg: P_.toga(true, tw), over: true }], face: 'strain' }, { front: FX.drips(0, 560, t, 5, '#e8d870') }); }
    if (i === 7) return base({ hands: [REST, at(M, -30, -20)], held: [{ hand: 1, svg: P_.toga(true) }] });
    if (i === 8) return base({ hands: [REST, { f: .5, d: -.6 }], face: 'cool' }, { front: `<path d="M${120},${ch.bodyTop - 20} L${120},${ch.bodyTop - 90}" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>` });
    return base({ hands: HIPS }); },
  '7:r07_marcus': (t, c) => { const { ch } = c, F = theirs(c, 'fuller', 0, 600), vat = pt(c, 'vat', [-193, 495]);
    const i = seg(t, [0, .9, 1.5, 1.8, 2.6, 3.6, 4.6, 5.0]);
    if (i === 0) return { P: walk(ch, t, { dir: -1, x0: 220, T: .22, S: 55, hands: [{ f: .5, d: .3, over: true }, REST], held: [{ hand: 0, svg: P_.toga(false) }], face: 'k:standard' }) };
    if (i === 1) return { P: stand(ch, '34', -1, { hands: [{ f: .85, d: .05, over: true }, REST], held: [{ hand: 0, svg: P_.toga(false) }], face: 'k:smirk' }, 0) };
    if (i === 2 || i === 3) return { P: stand(ch, '34', -1, { rot: -16 * (i === 3 ? tk([[1.8, 0], [2.1, 1]], t) : 0), hands: [REST, REST], head: 8, face: 'confused' }, 0), front: i === 3 ? FX.stink(vat[0], vat[1], t, '#e8d870') : '' };
    if (i === 4) { const r = tk([[2.6, 0], [2.85, 1, 'back']], t);
      return { P: stand(ch, '34', -1, { x: 70 * r, rot: 10 * r, hands: [{ lx: -60, ly: 175, over: true, bow: .9 }, { f: .5, d: -.2 }], face: 'disgust', head: -8 * r }, 0) }; }
    if (i === 5) return { P: stand(ch, '34', 1, { x: 70, hands: [{ lx: 60, ly: 175, over: true, bow: .9 }, CROSS[1]], face: 'tired', head: -4, blink: blink(t, 1.2) }, breathe(t, 3)) };
    const got = i >= 6 && t > 4.85;
    return { P: stand(ch, '34', -1, { x: 70, hands: [got ? { f: .55, d: .35, over: true } : { f: .8, d: .1 }, REST], held: got ? [{ hand: 0, svg: P_.toga(true) }] : [], face: got ? 'starstruck' : 'k:standard', head: got ? 6 : 0 }, 0),
      front: got ? FX.shine(-180, ch.bodyTop + 260, t) : '' }; },

  // ---------- 8. urine tax (5.05 s): pots, the fuller pours, pays, the collector sniffs the coin: "money doesn't stink"
  '8:r08_taxman': (t, c) => { const { ch } = c, i = seg(t, [0, 2.0, 2.9, 3.9]);
    if (i === 0) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 430, over: true }, { lx: 40, ly: 440, over: true }], held: [{ hand: 0, svg: P_.tablet() }, { hand: 1, svg: P_.stylus() }], head: 6, face: 'sus', blink: blink(t, 1.6) }, breathe(t, 3)) };
    if (i === 1) return { P: stand(ch, '34', -1, { hands: [{ f: .7, d: .15 }, { lx: 60, ly: 480, over: true }], held: [{ hand: 1, svg: P_.tablet() }], face: 'money' }, 0) };
    if (i === 2) { const s = abs(sin(t * 8));
      return { P: stand(ch, '34', -1, { hands: [{ lx: -40, ly: 205 + 10 * s, over: true, bow: .9 }, { lx: 60, ly: 480, over: true }], held: [{ hand: 0, svg: P_.coin(.9) }, { hand: 1, svg: P_.tablet() }], head: -4 - 3 * s, face: t < 3.45 ? 'sus' : 'proud', blink: 'closed' }, 0) }; }
    const drop = tk([[3.9, 0], [4.3, 1]], t);
    return { P: stand(ch, '34', -1, { hands: [{ lx: -40 + 20 * drop, ly: 260 + 330 * drop, over: true }, { lx: 60, ly: 480, over: true }], held: drop < .9 ? [{ hand: 0, svg: P_.coin(.9) }, { hand: 1, svg: P_.tablet() }] : [{ hand: 1, svg: P_.tablet() }], face: 'money' }, 0),
      front: `<path d="M-30,640 Q-60,700 -20,720 Q30,730 20,650 Z" fill="#8a5a32" stroke="${INK}" stroke-width="6"/>` }; },
  '8:r08_fuller': (t, c) => { const { ch } = c, pot = pt(c, 'pot', [293, 566]), T_ = pt(c, '@taxman', [2, 750]), i = seg(t, [0, 1.0, 2.0, 2.9]);
    if (i === 0) return { P: walk(ch, t, { dir: 1, x0: -240, T: .24, S: 58, hands: [REST, { f: .3, d: .6 }], held: [{ hand: 1, svg: P_.jug(0, '#d9b45a') }], face: 'k:happy' }) };
    if (i === 1) { const tilt = tk([[1.0, 0], [1.35, 1]], t);
      return { P: stand(ch, '34', 1, { hands: [REST, at(lerpP([120, 640], [pot[0] - 60, pot[1] - 160], tilt))], held: [{ hand: 1, svg: P_.jug(110 * tilt, '#d9b45a') }], face: 'k:standard' }, 0),
        front: tilt > .9 ? ln(`M${pot[0] - 20},${pot[1] - 150} Q${pot[0]},${pot[1] - 80} ${pot[0] + 5},${pot[1] - 20}`, 9, '#e8d050') : '' }; }
    if (i === 2) return { P: stand(ch, '34', 1, { hands: [REST, at(T_, 40, -420)], held: [{ hand: 1, svg: P_.coin(.9) }], face: 'tired' }, 0) };
    return { P: stand(ch, '34', -1, { hands: [REST, REST], face: 'sideeye', blink: blink(t, 1.5) }, breathe(t, 3)) }; },
  '8:r08_marcus': (t, c) => { const { ch } = c, i = seg(t, [0, 1.0, 2.0, 3.5, 4.2]);
    if (i === 0) return { P: walk(ch, t, { dir: 1, x0: -260, T: .23, S: 60, face: 'k:standard' }) };
    const X = 0;
    if (i === 1) return { P: stand(ch, '34', 1, { x: X, hands: [REST, REST], head: 4, face: 'confused', blink: blink(t, 1.2) }, breathe(t, 3)) };
    if (i === 2) return { P: stand(ch, '34', 1, { x: X, hands: HIPS, face: 'sus', head: -4 }, 0) };
    if (i === 3) return { P: stand(ch, 'front', 1, { x: X, hands: [{ lx: -150, ly: 560, bow: .9 }, { f: .5, d: -.2 + .1 * sin(t * 10) }], face: 'bruh' }, 0) };
    const sh = tk([[4.2, 0], [4.45, 1, 'out'], [4.85, 1], [5.05, .4]], t);
    return { P: stand(ch, 'front', 1, { x: X, hands: [{ f: .2 + .4 * sh, d: .9 - .9 * sh }, { f: .2 + .4 * sh, d: .9 - .9 * sh }], head: -6 * sh, face: 'awkward' }, -14 * sh) }; },

  // ---------- 9. the latrine (5.85 s): chat, Marcus sits at the end, "salve", the sponge comes down the row
  '9:r09_roman1': (t, c) => { const { ch } = c, top = seatTop(c, 820), R2 = pt(c, '@roman2', [664, 1010]);
    const pass = tk([[2.3, 0], [2.7, 1], [2.9, 1], [3.1, 0]], t);
    return { P: sit(ch, '34', 1, top, { hands: [t < 2.9 ? { lx: -110, ly: 540 } : { lx: -110, ly: 540 }, t < 2.9 ? at(lerpP([110, 560], [R2[0] - 380, R2[1] - 520], pass)) : { f: .3, d: .7 + .1 * sin(t * 6) }],
      held: t < 2.85 ? [{ hand: 1, svg: P_.sponge(-20 + 20 * pass) }] : [], face: t > 3.2 ? 'k:open' : 'k:smirk', viseme: talk(t), head: 4 * sin(t * 3) }, 0) }; },
  '9:r09_roman2': (t, c) => { const { ch } = c, top = seatTop(c, 820), N = pt(c, '@neighbor', [679, 1010]);
    const has = t > 2.8 && t < 3.55, pass = tk([[2.8, 0], [3.3, 1], [3.55, 1]], t);
    const gest = sin(t * 8);
    return { P: sit(ch, '34', -1 + 2 * (t > 2.6 ? 1 : 0), top, { hands: [t < 2.6 ? { f: .5, d: -.2 + .2 * gest } : at([-240, 520]), has ? at(lerpP([60, 500], [N[0] - 390, N[1] - 520], pass)) : { lx: 110, ly: 560 }],
      held: has ? [{ hand: 1, svg: P_.sponge(-10) }] : [], face: t < 2.6 ? 'k:happy' : 'k:standard', viseme: t < 2.6 ? talk(t) : null, head: 3 * gest, blink: blink(t, 2.1) }, 0) }; },
  '9:r09_neighbor': (t, c) => { const { ch } = c, top = seatTop(c, 820), M = pt(c, '@marcus', [657, 1010]);
    const salve = t > 1.25 && t < 1.8, read = t > 1.8 && t < 3.4, has = t > 3.5 && t < 5.25, off = tk([[3.6, 0], [4.3, 1, 'back'], [5.0, 1], [5.25, 0]], t);
    let hands = [{ lx: -110, ly: 540 }, { lx: 110, ly: 540 }], held = [], face = 'k:standard', head = 0;
    if (salve) { hands = [{ lx: -110, ly: 540 }, { f: .5, d: -.5 + .2 * sin(t * 14) }]; face = 'k:smirk'; head = 6 * sin(t * 12); }
    if (read) { hands = [{ lx: -60, ly: 470, over: true }, { lx: 50, ly: 470, over: true }]; held = [{ hand: 0, svg: P_.scroll() }]; face = 'k:standard'; head = 8; }
    if (t > 3.3 && t < 3.6) { hands = [at([-260, 520]), { lx: 110, ly: 540 }]; }
    if (has) { hands = [{ lx: -110, ly: 540 }, at(lerpP([90, 520], [M[0] - 380, M[1] - 520], off))]; held = [{ hand: 1, svg: P_.sponge(-15) }]; face = 'k:smirk'; }
    if (t > 5.25) { const s = tk([[5.25, 0], [5.45, 1, 'out']], t); hands = [{ f: .2 + .4 * s, d: .9 - .9 * s }, { f: .2 + .4 * s, d: .9 - .9 * s }]; face = 'awkward'; head = -5 * s; }
    return { P: sit(ch, '34', 1, top, { hands, held, face, head, blink: blink(t, 2.3, .8) }, 0) }; },
  '9:r09_marcus': (t, c) => { const { ch } = c, top = seatTop(c, 820);
    if (t < 1.0) return { P: walk(ch, t, { dir: -1, x0: 260, T: .24, S: 62, face: 'confused' }) };
    if (t < 1.4) { const u = tk([[1.0, 0], [1.35, 1, 'in']], t), m = tk([[1.1, 0], [1.35, 1]], t);
      const P = stand(ch, '34', -1, { hands: [REST, REST], face: 'awkward' }, 0); P.y = P.y + (top - 640 + 8 - P.y) * u;
      P.feet = [{ x: -95, thigh: 60, mix: .8 * m, kneeK: .7 }, { x: 95, thigh: 60, mix: .8 * m, kneeK: .7 }]; return { P }; }
    if (t < 3.7) { const look = seg(t, [1.4, 1.8, 2.8]);
      return { P: sit(ch, '34', look === 2 ? -1 : 1, top, { hands: [{ lx: -60, ly: 590, over: true, bow: .9 }, { lx: 60, ly: 590, over: true, bow: .9 }], head: look === 1 ? -14 : 2, face: look === 0 ? 'awkward' : look === 1 ? 'awkward' : 'sideeye', blink: blink(t, 1.3) }, 0),
        front: FX.sweat(110, top - 640 + 8 + 120, t) }; }
    if (t < 4.6) return { P: sit(ch, '34', -1, top, { x: 6 * sin(t * 40), hands: [{ lx: -60, ly: 300, over: true, bow: .9 }, { lx: 60, ly: 310, over: true, bow: .9 }], head: -6, face: 'terrified' }, 0) };
    const u = t - 4.6;   // bolts up and backs out to the right, eyes on the sponge
    if (u < .25) { const P = stand(ch, '34', -1, { hands: [{ f: .6, d: -.4 }, { f: .6, d: -.4 }], face: 'scream' }, 0); P.y -= 60 * sin(PI * u / .25); return { P }; }
    return { P: walk(ch, u - .25, { dir: 1, x0: 0, T: .17, S: 70, view: '34', face: 'scream', hands: [{ f: .6, d: -.3 }, { f: .5, d: -.4 }] }) }; },

  // ---------- 10. baths (5.67 s): walks in, oil over the head, the strigil, tickled, shining
  '10:r10_neighbor': (t, c) => { const { ch } = c, oil = pt(c, 'oil', [-304, 754]), M = pt(c, '@marcus', [414, 1099]);
    if (t < 1.0) return { P: sit(ch, '34', 1, pt(c, 'bench', [0, 800])[1], { x: 0, hands: [{ lx: -60, ly: 480, over: true }, { lx: 60, ly: 480, over: true }], face: 'k:standard', head: 4, blink: blink(t, 1.6) }, 0) };
    if (t < 1.6) return { P: sit(ch, '34', -1, pt(c, 'bench', [0, 800])[1], { x: 0, hands: [at(oil, 40, 40), { lx: 60, ly: 520 }], face: 'k:smirk', head: 6 }, 0) };
    const sx = M[0] - 210;   // gets up and walks behind Marcus
    if (t < 2.1) { const u = (t - 1.6) / .5; return { P: walk(ch, t - 1.6, { dir: 1, x0: 0, T: .2, S: sx / 5, hands: [REST, { f: .4, d: .4 }], held: [{ hand: 1, svg: P_.strigil(-30) }], face: 'k:smirk' }) }; }
    if (t < 3.8) { const sc = sin(t * 9);
      return { P: stand(ch, '34', 1, { x: sx, rot: 6, hands: [{ f: .4, d: .4 }, at([M[0] - 60, M[1] - 640 + 140 * sc])], held: [{ hand: 1, svg: P_.strigil(-60 + 20 * sc) }], face: 'k:standard', head: 4, blink: blink(t, 1.4) }, 0),
        front: FX.drips(M[0] - 40, M[1] - 560, t, 3, '#9b8a60') }; }
    if (t < 4.5) { const sh = sin(t * 30); return { P: stand(ch, '34', 1, { x: sx, hands: [REST, { f: .55, d: .2 + .25 * sh }], held: [{ hand: 1, svg: P_.strigil(-20 + 30 * sh) }], face: 'disgust' }, 0) }; }
    const back = tk([[4.5, 0], [4.9, 1]], t);
    return { P: stand(ch, '34', 1, { x: sx - 120 * back, hands: [{ lx: 50, ly: 170, over: true, bow: .9 }, REST], face: 'tired', blink: 'half', head: 6 }, 0) }; },
  '10:r10_marcus': (t, c) => { const { ch } = c;
    if (t < 1.0) return { P: walk(ch, t, { dir: -1, x0: 250, T: .22, S: 55, face: 'k:happy' }) };
    if (t < 2.0) { const tilt = tk([[1.0, 0], [1.35, 1]], t);
      return { P: stand(ch, 'front', 1, { hands: [REST, { lx: 70, ly: 10 - 30 * tilt, over: true, bow: .5 }], held: [{ hand: 1, svg: P_.oiljug(150 * tilt) }], face: 'k:happy', blink: 'closed', head: -4 }, 0),
        front: tilt > .8 ? FX.drips(30, -40, t, 5, '#d9c45a') : '' }; }
    if (t < 3.0) return { P: stand(ch, 'front', 1, { hands: [{ f: .9, d: -.05 }, { f: .9, d: -.05 }], face: 'k:standard', head: -2, blink: blink(t, 1.5) }, 0) };
    if (t < 3.8) { const w = sin(t * 22); return { P: stand(ch, 'front', 1, { x: 10 * w, rot: 5 * w, hands: [{ f: .9, d: -.05 + .2 * w }, { f: .9, d: -.05 - .2 * w }], face: 'hysterical' }, -8 * abs(w)) }; }
    if (t < 4.5) return { P: stand(ch, 'front', 1, { hands: [{ f: .7, d: .3 }, { f: .7, d: .3 }], face: 'k:smirk', head: 3 }, 0) };
    const flex = abs(sin(t * 4));
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -230, ly: 200 - 40 * flex, bow: .9 }, { lx: 230, ly: 200 - 40 * flex, bow: .9 }], face: 'cool', head: -3 }, -6 * flex), front: FX.shine(0, ch.bodyTop + 260, t) }; },

  // ---------- 11. night (7.56 s): lies down content, the carts, pillow over the head, one eye peeking
  '11:r11_marcus': (t, c) => { const { ch } = c, LIE = 918;
    const jolt = [1.4, 3.6, 5.4, 6.7].reduce((a, tt) => a + (t > tt ? Math.exp(-(t - tt) * 6) * sin((t - tt) * 50) : 0), 0);
    const base = { view: 'side', dir: -1, x: -170, y: LIE - 620 - 8 * abs(jolt) - 2 * sin(t * 2), rot: 80, noShadow: true, feet: [{ x: -570, kneeK: .05, toe: 60, lift: 14 }, { x: -590, kneeK: .05, toe: 60, lift: 30 }] };
    if (t < 1.4) return { P: { ...base, hands: [{ lx: -40, ly: 520, over: true, bow: .9 }, { lx: 40, ly: 530, over: true, bow: .9 }], face: 'k:happy', blink: 'closed' } };
    if (t < 3.0) return { P: { ...base, hands: [{ f: .2, d: -.95, bow: .3 }, { f: .5, d: -.3 }], face: t < 2.2 ? 'jawdrop' : 'tired' } };
    const pull = tk([[3.0, 0], [3.5, 1, 'out']], t);
    const hands = [{ lx: 30, ly: 200 - 200 * pull, over: true, bow: .6 }, { lx: -30, ly: 210 - 200 * pull, over: true, bow: .6 }];
    return { P: { ...base, hands, held: [{ hand: 1, svg: P_.pillow(), over: true }], face: 'deadInside', blink: t > 5.0 && t < 5.4 ? 'half' : null } }; },
};

const shifted = (f, dx) => (t, c) => { const r = f(t, c); r.shift = [(r.shift?.[0] || 0) + dx, r.shift?.[1] || 0]; return r; };
export const ACT = { ...ACT0, '4:r04_marcus': shifted(ACT0['4:r04_marcus'], 70), '5:r05_marcus': shifted(ACT0['5:r05_marcus'], 130), '7:r07_marcus': shifted(ACT0['7:r07_marcus'], 160) };
