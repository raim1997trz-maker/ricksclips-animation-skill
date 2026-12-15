// CIGARETTES "when everyone smoked": per-second acting for the RicksClips puppets (follows CIGARETTES_ACTIONS.md, timed to timeline.json).
// act(t, c) -> { P, front?, back?, backOrder?, shift?: [dx, dy] (moves the WHOLE figure, feet too), hide?: true }
// c = { dur, ch, pts, rpm }: pts = named 3D prop points in THIS figure's rig coords (ground G = 1010, x = 0 = anchor),
// '@name' = another figure's feet [x, y, kRatio] (kRatio = that figure's px-per-rig / mine), rpm = rig units per metre.
import { track, cycle, reachDrop, blinkAt, ease, G } from '../../everest_build/chars/rig_local.mjs';
const INK = '#2a1a1f', sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const tk = (keys, t) => track(keys, t);
const ln = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rot = (a, x, y, s) => `<g transform="translate(${x},${y}) rotate(${a})">${s}</g>`;

%%PROPS%%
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

