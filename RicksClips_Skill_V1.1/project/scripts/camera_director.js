// CAMERA DIRECTOR (node). Plans every shot of the film from what happens in it, then writes the camera as film.json
// "takes" (each shot is one take: a start station and an end station; the renderer travels between them, and "via"
// points bend the path into an arc for orbits and cranes).
//
// Shot length: 1.5-3 s (config.shot_min / shot_max), cut on beat boundaries where possible.
// Shot type comes from the action in that stretch of time, never the same type twice in a row:
//   first shot of a location  -> CRANE (down into the place) or DOLLY OUT (reveal) or WIDE
//   the character walks/runs   -> TRACKING (the camera travels with it, side-on) or LOW ANGLE tracking
//   takes / puts down a thing  -> HIGH ANGLE close on the hands and the object
//   reacts / is surprised      -> DOLLY IN to a CLOSE-UP of the face
//   sits / works               -> ORBIT round the character
//   celebrates / ends          -> LOW ANGLE, then CRANE up
//   anything else              -> MEDIUM with a slow DOLLY IN, or WIDE
// Geometry is in plan metres (x right, y away from the default lens, z up). The character is 1.7 m tall; its face is at
// about 1.45 m. Cameras never go behind the location's back wall (location.size).

const TYPES = ['dolly_in', 'dolly_out', 'tracking', 'orbit', 'crane', 'close_up', 'wide', 'low_angle', 'high_angle'];
export { TYPES };
const deg = a => a * Math.PI / 180, r3 = v => Math.round(v * 1000) / 1000;

// a camera on a sphere round point P: yaw 0 = in front (negative y), positive yaw = from the right
function orbitPos(P, dist, yaw, h) { return [r3(P[0] + Math.sin(deg(yaw)) * dist), r3(P[1] - Math.cos(deg(yaw)) * dist), r3(h)]; }

export function planShots(scene, loc, ctrl, cfg = {}) {
  const t0 = scene.t0, t1 = scene.t1, dur = t1 - t0, min = cfg.shot_min ?? 1.5, max = cfg.shot_max ?? 3.0;
  // cut points: beat events (take/put/arrive) inside the scene, then fill so every shot is min..max long
  const events = ctrl.events.filter(e => e.loc === loc.id && e.t > t0 + min && e.t < t1 - min).map(e => e.t - .35);
  const arrivals = ctrl.track.filter(k => k.t > t0 + min && k.t < t1 - min && !k.moving).map(k => k.t);
  let cuts = [t0];
  for (const c of [...events, ...arrivals].sort((a, b) => a - b)) if (c - cuts[cuts.length - 1] >= min && t1 - c >= min) cuts.push(c);
  cuts.push(t1);
  for (let changed = true; changed;) { changed = false; for (let i = 0; i < cuts.length - 1; i++) if (cuts[i + 1] - cuts[i] > max) { cuts.splice(i + 1, 0, (cuts[i] + cuts[i + 1]) / 2); changed = true; break; } }
  const shots = [];
  let prev = scene.prevType || null;
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1], mid = (a + b) / 2, moving = ctrl.movingAt(mid) || ctrl.movingAt(a + .2);
    const ev = ctrl.events.find(e => e.loc === loc.id && e.t >= a - .2 && e.t <= b + .1);
    const beat = (scene.beats || []).find(bt => bt._t != null && bt._t >= a - .1 && bt._t < b);
    let want;
    if (i === 0) want = ['crane', 'dolly_out', 'wide', 'orbit'];
    else if (ev && (ev.what === 'take' || ev.what === 'put')) want = ['high_angle', 'close_up', 'dolly_in'];
    else if (moving) want = ['tracking', 'low_angle', 'wide'];
    else if (beat && /react|surprise|look_around/.test(beat.do + (beat.face || ''))) want = ['close_up', 'dolly_in', 'orbit'];
    else if (beat && (beat.do === 'sit' || beat.do === 'inspect')) want = ['orbit', 'close_up', 'dolly_in'];
    else if (beat && beat.do === 'celebrate') want = ['low_angle', 'crane'];
    else if (i === cuts.length - 2) want = ['dolly_out', 'crane', 'wide'];
    else want = ['dolly_in', 'orbit', 'close_up'];
    // among the types that fit the action, the one the film has used least (so all nine get used), never the last one again
    const used = new Set(shots.map(s => s.type)), U = scene.usage || {}, cnt = w => (U[w] || 0) + shots.filter(s => s.type === w).length;
    const pool = want.filter(w => w !== prev && !used.has(w)).sort((a, b) => cnt(a) - cnt(b));
    const type = pool[0] || want.find(w => w !== prev) || TYPES.filter(w => w !== prev).sort((a, b) => cnt(a) - cnt(b))[0];
    shots.push({ type, t0: Math.round(a * 100) / 100, t1: Math.round(b * 100) / 100, loc: loc.id, subject: ev && /take|put/.test(ev.what) ? ev.obj : 'hero', why: ev ? ev.what + ' ' + ev.obj : moving ? moving : beat ? beat.do : i === 0 ? 'establish' : 'hold' });
    prev = type;
  }
  return shots;
}

/** one shot -> one take (start station + end station). place = film place name. Both stations are set around the
 *  character's END mark; lockToSubject later moves every frame with the character, so the start frames it where it is then */
export function shotToTake(shot, loc, ctrl, place, idx) {
  const A = ctrl.posAt(shot.t0 + .05), B = ctrl.posAt(shot.t1 - .05), d = shot.t1 - shot.t0;
  const face = p => [p[0], p[1], 1.42], body = p => [p[0], p[1], .95];
  const side = (idx % 2 ? -1 : 1), backY = loc.biome === 'lab' ? 6.6 : 30;
  const obj = loc.objects[shot.subject] || (loc.marks.surface && [...loc.marks.surface.at, loc.marks.surface.z]);
  let s0, s1, via = null, lens0 = 28, lens1 = 28;
  switch (shot.type) {
    case 'crane': { const P = body(B); s0 = { pos: orbitPos(P, 6.5, 12 * side, 5.2), aim: [P[0], P[1] + 1.5, .6] }; s1 = { pos: orbitPos(P, 4.2, 4 * side, 1.35), aim: P }; via = [orbitPos(P, 5.6, 9 * side, 3.4)]; lens0 = 20; lens1 = 24; break; }
    case 'dolly_out': { const P = body(B); s0 = { pos: orbitPos(face(B), 1.7, -8 * side, 1.5), aim: face(B) }; s1 = { pos: orbitPos(P, 6.0, -14 * side, 1.9), aim: [P[0], P[1] + 1, 1.0] }; lens0 = 38; lens1 = 22; break; }
    case 'dolly_in': { const P = face(B); s0 = { pos: orbitPos(P, 4.2, 10 * side, 1.5), aim: [P[0], P[1], 1.1] }; s1 = { pos: orbitPos(P, 1.55, 6 * side, 1.5), aim: P }; lens0 = 26; lens1 = 40; break; }
    case 'close_up': { const P = face(B); s0 = { pos: orbitPos(P, 1.45, 22 * side, 1.52), aim: P }; s1 = { pos: orbitPos(P, 1.25, 14 * side, 1.5), aim: P }; lens0 = lens1 = 45; break; }
    case 'tracking': { const dirx = Math.sign(B[0] - A[0]) || 1; s0 = { pos: [B[0] - dirx * .6, B[1] - 3.4, 1.25], aim: [B[0] + dirx * .5, B[1], 1.0] }; s1 = { pos: [B[0] - dirx * .6, B[1] - 3.4, 1.25], aim: [B[0] + dirx * .5, B[1], 1.0] }; lens0 = lens1 = 28; break; }
    case 'low_angle': { const dirx = Math.sign(B[0] - A[0]) || side; s0 = { pos: [B[0] - dirx * .8, B[1] - 2.6, .28], aim: [B[0], B[1], 1.35] }; s1 = { pos: [B[0] + dirx * .4, B[1] - 2.2, .32], aim: [B[0], B[1], 1.45] }; lens0 = lens1 = 22; break; }
    case 'high_angle': { const P = obj || body(B); const Q = [(P[0] + B[0]) / 2, (P[1] + B[1]) / 2, (P[2] ?? .9) + .2]; s0 = { pos: orbitPos(Q, 2.2, 20 * side, 3.4), aim: Q }; s1 = { pos: orbitPos(Q, 1.4, 8 * side, 2.5), aim: Q }; lens0 = 30; lens1 = 34; break; }
    case 'orbit': { const P = [B[0], B[1], 1.05]; s0 = { pos: orbitPos(P, 3.0, -40 * side, 1.5), aim: P }; s1 = { pos: orbitPos(P, 3.0, 40 * side, 1.5), aim: P }; via = [orbitPos(P, 3.0, -14 * side, 1.5), orbitPos(P, 3.0, 14 * side, 1.5)]; lens0 = lens1 = 30; break; }
    default: { const P = body(B); s0 = { pos: orbitPos(P, 6.2, -6 * side, 1.7), aim: [P[0], P[1] + .6, 1.0] }; s1 = { pos: orbitPos(P, 5.6, 6 * side, 1.7), aim: [P[0], P[1] + .6, 1.0] }; lens0 = lens1 = 21; }
  }
  for (const s of [s0, s1, ...(via ? via.map(v => ({ pos: v })) : [])]) s.pos[1] = Math.min(s.pos[1], backY - 1);
  const st0 = { at: { s: shot.t0 }, ...s0, lens: lens0, hold: .02, creep: 0, drift: [0, 0, 0], subject: shot.subject, framing: shot.type === 'close_up' || shot.type === 'high_angle' ? 'C' : shot.type === 'wide' || shot.type === 'crane' ? 'W' : 'M', shows: [shot.subject] };
  const st1 = { at: { s: r3(shot.t1 - .04) }, ...s1, lens: lens1, travel: r3(d - .08), creep: 0, drift: [0, 0, 0], subject: shot.subject, framing: st0.framing, shows: [shot.subject] };
  if (via) st1.via = via;
  return { id: 't' + (idx + 1), place, shot: shot.type, stations: [st0, st1] };
}

// ---- subject lock and framing measure (run on the planner's baked output)
const perfAt = (runs, f) => { let lo = 0, hi = runs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (runs[m].f0 <= f) lo = m; else hi = m - 1; } return runs[lo].state; };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Shots are written around the character's position at the END of the shot. When the character walks during the shot,
 *  the camera must ride with it, or the start of the shot frames empty set. For every frame of a shot whose subject is
 *  a character, the camera (pos and aim) is moved sideways by (where the character is now - where it ends). Height is kept.
 *  Shots on an object (take / put inserts) are not moved: the object stays put. */
export function lockToSubject(cam, perf, shots, fps) {
  // the planner cuts a few frames ahead of the shot time (Rick's lead cut), so frames are matched to shots by take id
  const byTake = {}; for (const c of cam.frames) (byTake[c.take] ||= []).push(c);
  let moved = 0;
  shots.forEach((s, i) => {
    const runs = perf[s.subject], F = byTake['t' + (i + 1)]; if (!runs || !F) return;
    const end = perfAt(runs, F[F.length - 1].f).pos;
    for (const c of F) {
      const p = perfAt(runs, c.f).pos, dx = p[0] - end[0], dy = p[1] - end[1];
      if (Math.abs(dx) + Math.abs(dy) < 1e-4) continue;
      c.pos = [c.pos[0] + dx, c.pos[1] + dy, c.pos[2]]; c.aim = [c.aim[0] + dx, c.aim[1] + dy, c.aim[2]]; moved++;
    }
  });
  return moved;
}

/** Where a world point lands in the frame (0..1 across, 0..1 down), or null behind the lens. Same maths as film_plan.project. */
export function projectPoint(c, P, aspect = 9 / 16) {
  const f = norm(sub(c.aim, c.pos)), up = c.up || (Math.abs(f[2]) > .97 ? [0, 1, 0] : [0, 0, 1]), r = norm(cross(f, up)), u = cross(r, f), d = sub(P, c.pos), z = dot(d, f);
  if (z <= .02) return null;
  const fy = .5 / Math.tan(c.fov_v * Math.PI / 360);
  let x = dot(d, r) / z * fy, y = dot(d, u) / z * fy; if (c.roll) { const a = c.roll * Math.PI / 180; [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }
  return [.5 + x / aspect, .5 - y, z];
}

/** Share of frames (per shot whose subject is the character) in which the character's body centre is inside the frame. */
export function subjectInFrame(cam, perf, shots, fps, who = 'hero', height = 1.62) {
  const byTake = {}; for (const c of cam.frames) (byTake[c.take] ||= []).push(c);
  const res = [];
  shots.forEach((s, i) => {
    if (s.subject !== who) return;
    const runs = perf[who]; let n = 0, ok = 0;
    for (const c of byTake['t' + (i + 1)] || []) {
      const st = perfAt(runs, c.f); if (!st.visible) continue; n++;
      const p = st.pos, q = projectPoint(c, [p[0], p[1], (p[2] || 0) + height * .6]);
      if (q && q[0] > .04 && q[0] < .96 && q[1] > .02 && q[1] < .98) ok++;
    }
    res.push({ shot: s.type, t0: s.t0, share: n ? ok / n : 1 });
  });
  return res;
}
