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

