// CHARACTER CONTROLLER (node). Turns each scene's beats into the film's "acts" for one character, and keeps a timeline of
// where the character is and what it holds, so the camera can follow it and the world can react to it.
//
// Rules it enforces (continuity):
//   - the character only moves by walking or running between the location's marks (no teleport inside a location);
//     a new location starts with an entrance from that location's "enter" mark
//   - walking speed is the renderer's own (1.1 m/s, run 2.6 m/s), so the camera's idea of where the character is
//     matches the picture frame by frame
//   - an object taken from the set leaves the set at that moment (location.taken) and stays in the hand, across cuts and
//     locations, until the character puts it down; an object put down appears at the place it was put (location.placed)
//   - one look (the character sheet) for the whole film: the controller never changes costume or body
//
// Beats (from scene_manager): { do: 'enter'|'run_in'|'walk_to'|'look_around'|'inspect'|'react'|'pick_up'|'put_down'|'sit'|'stand_up'|'celebrate'|'exit', what?, face?, s? }

export const WALK = 1.1, RUN = 2.6;
const MOVES = { look_around: 'm:turn/A', inspect: 'm:inspect/A', react: 'm:react/idea', celebrate: 'm:jump/C', run: 'm:run/A' };
const FACES = { happy: 'k:happy', surprise: 'k:surprised', fear: 'k:scared', curious: 'k:think', proud: 'k:proud', worried: 'k:worried', joy: 'k:excited', neutral: 'k:standard' };
const r2 = v => Math.round(v * 100) / 100, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export class CharacterController {
  constructor(who = 'hero', held = {}) { this.who = who; this.held = held; this.acts = []; this.track = []; this.prop = null; this.events = []; }

  /** run one scene. loc = its Location Bible entry; t0/t1 = scene time in s; returns per-location continuity events */
  /** fit a scene into its time: try it on a scratch controller, shorten the flexible holds (down to 45 %), then start the
   *  entrance closer to the mark (down to 30 % of the walk), then run it for real with the first setting that fits */
  fitScene(loc, beats, t0, t1) {
    for (const enter of [1, .8, .6, .45, .3]) for (const flex of [1, .85, .7, .55, .45]) {
      const probe = new CharacterController(this.who, this.held); probe.prop = this.prop;
      const L = JSON.parse(JSON.stringify(loc)), B = JSON.parse(JSON.stringify(beats));
      const end = probe.scene(L, B, t0, t1, { flex, enter }).end;
      if (end <= t1 - .15) return this.scene(loc, beats, t0, t1, { flex, enter });
    }
    return this.scene(loc, beats, t0, t1, { flex: .45, enter: .3 });
  }

  scene(loc, beats, t0, t1, fit = { flex: 1, enter: 1 }) {
    const who = this.who, M = { ...loc.marks }, taken = [], placed = [];
    M.enter = [M.mark[0] + (M.enter[0] - M.mark[0]) * fit.enter, M.mark[1] + (M.enter[1] - M.mark[1]) * fit.enter];
    const F = v => Math.max(.45, v * fit.flex);
    let t = t0, pos = [...M.enter, 0];
    const at = s => ({ s: r2(s) }), push = a => this.acts.push({ who, ...a });
    const key = (tt, p, moving = null) => this.track.push({ t: r2(tt), pos: [r2(p[0]), r2(p[1]), 0], moving });
    // arrive: placed at the enter mark the frame the location starts, facing where it will go
    // the kit's planner turns every position change into a 0.5 s glide; on a cut to a new location that would slide the
    // character across the new set from its old mark. So it is set down in one frame, 2 frames before the cut (unseen)
    if (t0 > 0) push({ at: at(t0 - 2 / 30), pos, move_s: .01, linear: true });
    push({ at: at(t0), ...(t0 > 0 ? {} : { pos }), view: 'front', dir: 1, pose: 'stand', face: 'k:standard', look: 'cam', visible: true, prop: this.prop ? this.held[this.prop] : null, hand: this.prop ? 'R' : null });
    key(t0, pos);
    const go = (to, speed, pose) => {           // walk/run to a point; returns arrival time
      const d = dist(pos, to); if (d < .05) return t; const dur = d / speed, dir = to[0] >= pos[0] ? 1 : -1;
      if (speed === RUN) { push({ at: at(t), pose: MOVES.run, view: 'side', dir }); push({ at: at(t + .01), pos: [to[0], to[1], 0], linear: true, move_s: r2(dur) }); }
      else push({ at: at(t), pos: [to[0], to[1], 0], walk: true, move_s: r2(dur), view: 'side', dir });
      key(t, pos, speed === RUN ? 'run' : 'walk'); t += dur; pos = [to[0], to[1], 0]; key(t, pos);
      push({ at: at(t + .02), pose: 'stand', view: 'front', dir: 1 }); return t;
    };
    const beside = () => [M.surface.at[0] - .62 * Math.sign(M.surface.at[0] || 1), M.surface.at[1] - .25];
    for (const b of beats) {
      b._t = Math.round(t * 100) / 100;
      const face = b.face && FACES[b.face];
      if (face) push({ at: at(t), face, look: 'cam' });
      switch (b.do) {
        case 'enter': go(M.mark, WALK); break;
        case 'run_in': go(M.mark, RUN); break;
        case 'walk_to': go(b.to ? M[b.to] : M.mark, WALK); break;
        case 'look_around': case 'inspect': case 'react': case 'celebrate': {
          const s = F(b.s ?? (b.do === 'celebrate' ? 1.6 : 1.3)); push({ at: at(t), pose: MOVES[b.do], view: 'front' }); t += s; push({ at: at(t), pose: 'stand' }); break; }
        case 'pick_up': {
          go(beside(), WALK); const dir = M.surface.at[0] >= pos[0] ? 1 : -1;
          push({ at: at(t), pose: 'point_out', view: '34', dir }); t += .55;
          push({ at: at(t), pose: 'hold_up', prop: this.held[b.what], hand: 'R', view: 'front', dir: 1 }); taken.push({ name: b.what, t: r2(t) });
          this.events.push({ t: r2(t), what: 'take', obj: b.what, loc: loc.id }); this.prop = b.what; t += F(b.s ?? .9);
          push({ at: at(t), pose: 'stand', prop: this.held[b.what], hand: 'R' }); break; }
        case 'swap': { push({ at: at(t), pose: 'hold_out', prop: this.held[b.what], hand: 'R' }); this.prop = b.what; t += .5; break; }
        case 'put_down': {
          go(beside(), WALK); push({ at: at(t), pose: 'hold_out', view: '34', dir: M.surface.at[0] >= pos[0] ? 1 : -1 }); t += .55;
          push({ at: at(t), pose: 'stand', prop: null, hand: null, view: 'front', dir: 1 }); placed.push({ name: b.what, t: r2(t) });
          this.events.push({ t: r2(t), what: 'put', obj: b.what, loc: loc.id }); this.prop = null; t += .3; break; }
        case 'sit': { go([M.sit[0], M.sit[1] - .05], WALK); push({ at: at(t), pose: 'sit_chair', view: 'front', dir: 1 }); t += F(b.s ?? 1.6); break; }
        case 'stand_up': { push({ at: at(t), pose: 'stand' }); t += .3; break; }
        case 'exit': go(M.exit, b.run ? RUN : WALK); break;
        case 'hold': t += F(b.s ?? 1); break;
        default: throw new Error('character_controller: unknown beat ' + b.do);
      }
    }
    if (t > t1 + .05) this.events.push({ t: r2(t), what: 'overrun', loc: loc.id, by: r2(t - t1) });
    loc.taken = (loc.taken || []).concat(taken); loc.placed = (loc.placed || []).concat(placed); loc.fit = fit;
    return { end: t };
  }

  /** where the character is at time t (plan metres), from the same straight-line timeline the renderer bakes */
  posAt(t) {
    const k = this.track; if (!k.length) return [0, 0, 0];
    for (let i = k.length - 1; i >= 0; i--) if (k[i].t <= t) {
      const n = k[i + 1]; if (!n || !k[i].moving) return k[i].pos; const u = Math.min(1, (t - k[i].t) / Math.max(.01, n.t - k[i].t)); return k[i].pos.map((v, j) => v + (n.pos[j] - v) * u);
    }
    return k[0].pos;
  }
  movingAt(t) { const k = this.track; for (let i = k.length - 1; i >= 0; i--) if (k[i].t <= t) return k[i].moving && k[i + 1] && t < k[i + 1].t ? k[i].moving : null; return null; }
}
