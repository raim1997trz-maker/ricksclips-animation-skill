// EVEREST HOT DOG: per-shot acting for the RicksClips puppets (rig_local = skill rig_cast + blinks/visemes on cast faces).
// Every act is (t, c) -> { P, back?, front? }  where t = seconds into the shot, c = { dur, flash, ch }.
// Rig world units: ground G = 1010, x = 0 is the figure's anchor (the 3D anchor projected by Blender).
import { track, cycle, reachDrop, blinkAt, ease } from './rig_local.mjs';
const INK = '#2a1a1f', sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const SAUS = '#c8553f', PALE = '#f2b8ad', BUN = '#e9b469', MUST = '#f2c230', ICE = '#bfe6ff';

// ---------------------------------------------------------------- held props (drawn AT the hand every frame)
export const hotdog = (ang = 0, { frozen = false, pale = false, bun = true, s = 1, dx = 60, dy = -10, bite = 0 } = {}) => (x, y) => {
  const c = frozen ? ICE : pale ? PALE : SAUS, L = 84 - bite;
  return `<g transform="translate(${x + dx * cos(ang * PI / 180)},${y + dy + dx * sin(ang * PI / 180)}) rotate(${ang}) scale(${s})">` +
    (bun ? `<path d="M-70,-4 Q0,30 ${70 - bite},-4 L${64 - bite},16 Q0,44 -64,16 Z" fill="${BUN}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` : '') +
    `<rect x="-84" y="-22" width="${84 + L}" height="30" rx="15" fill="${c}" stroke="${INK}" stroke-width="6"/>` +
    `<path d="M-70,-14 L${L - 20},-14" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>` +
    (!frozen && !pale && bun ? `<path d="M-60,-7 q10,-9 20,0 t20,0 t20,0 t20,0${bite < 30 ? ' t20,0 t20,0' : ''}" fill="none" stroke="${MUST}" stroke-width="6" stroke-linecap="round"/>` : '') +
    (frozen ? [-60, -30, 0, 30, 60].map(px => `<path d="M${px - 6},8 L${px + 6},8 L${px},34 Z" fill="${ICE}" stroke="${INK}" stroke-width="3"/>`).join('') : '') + `</g>`;
};
export const cash = (x, y) => [0, 1, 2].map(k => `<rect x="${x - 10 + k * 7}" y="${y - 64 - k * 7}" width="96" height="52" rx="5" fill="#9fd39a" stroke="${INK}" stroke-width="5" transform="rotate(-12 ${x} ${y})"/>`).join('') +
  `<text x="${x + 40}" y="${y - 70}" font-family="Arial Black,Arial" font-weight="900" font-size="30" fill="#2f6b34" transform="rotate(-12 ${x} ${y})">$</text>`;
export const o2 = (x, y) => `<rect x="${x - 30}" y="${y - 40}" width="60" height="190" rx="28" fill="#f08a2c" stroke="${INK}" stroke-width="6"/>` +
  `<rect x="${x - 30}" y="${y + 40}" width="60" height="22" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="${x - 11}" y="${y - 70}" width="22" height="34" rx="5" fill="#9aa0aa" stroke="${INK}" stroke-width="5"/>` +
  `<path d="M${x - 18},${y - 20} L${x - 18},${y + 130}" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/>`;
export const tongs = (open = 0) => (x, y) => `<path d="M${x},${y} L${x + 150},${y - 40 - 22 * open} M${x},${y} L${x + 150},${y - 40 + 22 * open}" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>` +
  `<path d="M${x},${y} L${x + 150},${y - 40 - 22 * open} M${x},${y} L${x + 150},${y - 40 + 22 * open}" stroke="#c9ced8" stroke-width="7" stroke-linecap="round"/>`;
export const mustard = (sq = 0) => (x, y) => { const w = 44 - 14 * sq;
  return `<rect x="${x - w / 2}" y="${y - 100}" width="${w}" height="130" rx="16" fill="${MUST}" stroke="${INK}" stroke-width="6"/>` +
    `<path d="M${x - 8},${y - 100} L${x - 4},${y - 140} L${x + 4},${y - 140} L${x + 8},${y - 100} Z" fill="#d84a3a" stroke="${INK}" stroke-width="4"/>` +
    `<path d="M${x - w / 2 + 9},${y - 85} L${x - w / 2 + 9},${y + 10}" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>` +
    (sq > .6 ? `<circle cx="${x}" cy="${y - 150}" r="5" fill="${MUST}" stroke="${INK}" stroke-width="2"/>` : ''); };
export const floppy = (w = 0) => (x, y) => { const tx = x + 70, ty = y - 140, s = 10 * sin(w);
  return `<path d="M${x},${y} L${tx},${ty}" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M${x},${y} L${tx},${ty}" stroke="#b9bec9" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M${tx - 70 + s},${ty + 125} Q${tx - 30},${ty - 6} ${tx + 6},${ty} Q${tx + 44},${ty - 4} ${tx + 80 - s},${ty + 125}" fill="none" stroke="${INK}" stroke-width="36" stroke-linecap="round"/>` +
    `<path d="M${tx - 70 + s},${ty + 125} Q${tx - 30},${ty - 6} ${tx + 6},${ty} Q${tx + 44},${ty - 4} ${tx + 80 - s},${ty + 125}" fill="none" stroke="${PALE}" stroke-width="25" stroke-linecap="round"/>`; };
// sack of buns on the back (body coordinates; drawn behind the body, or over it in back view)
export const bag = (ch, tag = false) => { const x = 0, y = ch.bodyTop - 40;
  return `<path d="M${x - 150},${y + 250} Q${x - 175},${y + 40} ${x - 70},${y - 40} Q${x + 10},${y - 80} ${x + 90},${y - 40} Q${x + 190},${y + 40} ${x + 160},${y + 250} Q${x},${y + 290} ${x - 150},${y + 250} Z" fill="#d9b27a" stroke="${INK}" stroke-width="7"/>` +
    `<text x="${x + 5}" y="${y + 120}" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="64" fill="#7a4a22">BUNS</text>` +
    `<path d="M${x - 120},${y + 40} Q${x - 120},${y - 10} ${x - 70},${y - 30}" stroke="#fff" stroke-opacity=".4" stroke-width="10" fill="none" stroke-linecap="round"/>` +
    (tag ? `<rect x="${x + 60}" y="${y + 170}" width="120" height="54" rx="6" fill="#fff" stroke="${INK}" stroke-width="4" transform="rotate(8 ${x + 60} ${y + 170})"/><text x="${x + 120}" y="${y + 208}" text-anchor="middle" font-family="Arial Black,Arial" font-size="26" fill="#d8473c" transform="rotate(8 ${x + 60} ${y + 170})">DAY 11</text>` : ''); };

// ---------------------------------------------------------------- helpers
const FEET = { front: [{ x: -40 }, { x: 38 }], back: [{ x: -40 }, { x: 38 }], '34': [{ x: -34 }, { x: 30 }], side: [{ x: -22 }, { x: 22 }] };
const breathe = (t, a = 4, T = 2.4, ph = 0) => a * sin(2 * PI * (t / T + ph));
// a standing pose; o overrides; extra y added after the feet are planted
function stand(ch, view, dir, o = {}, dy = 0) {
  const P = { view, dir, x: 0, rot: 0, feet: (o.feet || FEET[view]).map(f => ({ ...f })), noShadow: true, ...o };
  P.y = reachDrop(ch, P) + dy; return P;
}
const talk = t => ['AI', 'E', 'O', 'rest', 'MBP', 'AI', 'U', 'E', 'CDGK', 'rest'][Math.floor(t * 11) % 10];
const blink = (t, every = 2.2, off = .4) => blinkAt(t, every, off);
// hands for the 34/front views: index 0 = screen-left, 1 = screen-right; {f, d} = arm lengths out / down from the shoulder
const REST = { f: .12, d: .95 };

// ---------------------------------------------------------------- the acts
export const ACT = {
  // 1. hero at the grill, flipping with tongs, proud little bob
  '1:s01_0': (t, { ch }) => { const flip = track([[0, 0], [.25, 1, 'out'], [.45, 0, 'in'], [.8, 0], [1.0, 1, 'out'], [1.2, 0, 'in']], t);
    return { P: stand(ch, '34', 1, { hands: [REST, { f: .7, d: .35 - .35 * flip }], held: [{ hand: 1, svg: tongs(flip) }], head: 2 * sin(t * 5), face: t > .9 && t < 1.0 ? 'k:standard' : 'sideeye', blink: t > .9 && t < 1.0 ? 'closed' : null }, breathe(t, 3) - 6 * flip) }; },
  // 3. the queue: shivering, arms hugged, stamping feet, heads drooping (each climber on its own phase)
  ...Object.fromEntries([0, 1, 2, 3].map(i => [`3:s03_${i}`, (t, { ch }) => { const ph = i * .37, sh = 3 * sin(t * 47 + i * 2), st = Math.max(0, sin((t + ph) * 7));
    const view = i === 1 || i === 3 ? 'front' : '34', dir = i === 0 ? -1 : 1;
    const P = stand(ch, view, dir, { x: sh, hands: [{ lx: 55, ly: 470, over: true, bow: .9 }, { lx: -55, ly: 455, over: true, bow: .9 }], head: 6 + 3 * sin((t + ph) * 3), face: 'tired' }, breathe(t, 5, 1.6, ph));
    P.feet[i % 2].lift = 16 * st; P.y = reachDrop(ch, P) + breathe(t, 5, 1.6, ph); return { P }; }])),
  // 4. close-up: sobbing, shoulders heaving, wiping the tears with a mitten
  '4:s04_0': (t, { ch }) => { const heave = Math.abs(sin(t * 8.5)), wipe = .5 + .5 * sin(t * 6);
    return { P: stand(ch, 'front', 1, { x: 4 * sin(t * 17), hands: [{ lx: -95, ly: 250 + 40 * wipe, over: true, bow: .8 }, REST], head: 5 * sin(t * 8.5), face: 'wail' }, -14 * heave) }; },
  // 5. hero pays the rent: lifts an oxygen bottle, then a tiny shrug
  '5:s05_0': (t, { ch }) => { const up = track([[0, 0], [.5, 1, 'back'], [1.4, 1], [1.8, .85]], t), sh = track([[0, 0], [1.0, 0], [1.25, 1, 'out'], [1.6, 0, 'io']], t);
    return { P: stand(ch, '34', 1, { hands: [{ f: .1 + .35 * sh, d: .95 - .7 * sh }, { f: .15 + .5 * up, d: .95 - .85 * up }], held: [{ hand: 1, svg: o2 }], head: -4 * sh, face: 'k:standard', blink: blink(t, 1.6, .9) }, breathe(t, 3) - 10 * sh) }; },
  // 7. sherpa trudging up with the sack, bent, slow heavy steps
  '7:s07_0': (t, { ch }) => { const c = cycle(t, { T: .5, S: 55, dir: -1, x0: 90, lift: 26 });
    const P = { view: '34', dir: -1, x: c.bx, rot: -7, feet: c.feet.map(f => ({ x: f.x, lift: f.lift, toe: f.toe })), noShadow: true,
      hands: [{ f: .35, d: .3, over: false }, { f: .35, d: .35 }], head: 4, face: 'tired', blink: blink(t, 1.3, .6) };
    P.y = reachDrop(ch, P) + 6 * Math.abs(sin(t * PI / .5)); return { P, back: bag(ch), backOrder: 'behind' }; },
  // 8. sherpa crossing the ladder: arms out balancing, wobbling, careful steps (back view, sack over the body)
  '8:s08_0': (t, { ch }) => { const w = sin(t * 5.5), st = Math.max(0, sin(t * 6));
    const P = stand(ch, 'back', 1, { rot: 7 * w, hands: [{ f: .9, d: .05 - .25 * w }, { f: .9, d: .05 + .25 * w }], feet: [{ x: -34, lift: 18 * st }, { x: 34, lift: 18 * Math.max(0, -sin(t * 6)) }] }, 0);
    P.pivot = [0, 1000]; return { P, back: bag(ch, true), backOrder: 'over' }; },
  // 11. the deal: climber holds out the cash, hero hands over the hot dog
  '11:s11_0': (t, { ch, dur }) => { const g = track([[0, 0], [.35, 1, 'back'], [.9, 1], [1.2, .3]], t), got = t > .75;
    return { P: stand(ch, '34', -1, { hands: [{ f: .2 + .65 * g, d: .9 - .7 * g, over: true }, REST], held: [{ hand: 0, svg: got ? hotdog(190, { s: .9 }) : cash }], face: got ? 'delight' : 'tired', blink: got ? null : blink(t, 1.5, .2) }, breathe(t, 3)) }; },
  '11:s11_1': (t, { ch }) => { const g = track([[0, 0], [.3, 0], [.6, 1, 'back'], [.85, 1], [1.2, .1]], t), sold = t > .75;
    return { P: stand(ch, '34', 1, { hands: [REST, { f: .2 + .65 * g, d: .9 - .7 * g, over: true }], held: [{ hand: 1, svg: sold ? cash : hotdog(-10, { s: .9 }) }], face: 'sideeye', head: -3 * g }, breathe(t, 3)) }; },
  // 12. close-up: frozen face, chomping the hot dog, chewing hard
  '12:s12_0': (t, { ch }) => { const bite = track([[0, 0], [.35, 1, 'in'], [.5, .2, 'out'], [.85, 1, 'in'], [1.0, .2, 'out'], [1.5, .2]], t), chew = t > .5 ? Math.abs(sin(t * 18)) : 0;
    return { P: stand(ch, '34', 1, { x: 3 * sin(t * 40), hands: [REST, { lx: 80 - 40 * bite, ly: 330 - 60 * bite, over: true, bow: .8 }], held: [{ hand: 1, over: true, svg: hotdog(-8, { dx: 40, bite: t > .5 ? 45 : 0 }) }], head: -5 * bite + 3 * chew, face: 'delight' }, -6 * chew) }; },
  // 13. the nerd walks in, stops, pushes his glasses up
  '13:s13_0': (t, { ch }) => { const tw = .75; if (t < tw) { const c = cycle(t, { T: .19, S: 75, dir: -1, x0: 420, lift: 40 });
      const P = { view: '34', dir: -1, x: c.bx, rot: 4, feet: c.feet.map(f => ({ x: f.x, lift: f.lift, toe: f.toe })), noShadow: true, hands: [{ f: .3 * sin(t * 16), d: .9 }, { f: -.3 * sin(t * 16), d: .9 }], face: 'confused' };
      P.y = reachDrop(ch, P) - 8 * Math.abs(sin(t * PI / .19)); return { P }; }
    const u = clamp((t - tw) / .25), push = track([[tw, 0], [tw + .2, 1, 'out'], [tw + .45, 0]], t), x = 420 - 75 / .19 * tw;
    return { P: stand(ch, '34', -1, { x: x * (1 - ease.out(u)) , hands: [{ lx: 60, ly: 230 + 20 * (1 - push), over: true, bow: .9 }, REST].map((h, i) => i === 0 && push < .05 ? REST : h), face: 'confused', head: -3 * push }, breathe(t, 3)) }; },
  // 15. leans over the pot, hand on chin, then the jaw drops
  '15:s15_0': (t, { ch }) => { const lean = track([[0, 0], [.45, 1, 'io']], t), shock = t > .65;
    const P = stand(ch, '34', -1, { rot: -9 * lean, hands: [shock ? { lx: 90, ly: 300, over: true } : { lx: 40, ly: 330, over: true, bow: .9 }, REST], head: shock ? -8 : 6 * lean, face: shock ? 'jawdrop' : 'confused' }, shock ? -14 : 0);
    P.pivot = [0, 1000]; return { P }; },
  // 16. laughing: bouncing, shaking, clutching the belly
  '16:s16_0': (t, { ch }) => { const b = Math.abs(sin(t * 15));
    return { P: stand(ch, 'front', 1, { x: 5 * sin(t * 31), rot: 3 * sin(t * 9), hands: [{ lx: -70, ly: 560, bow: .9 }, { lx: 70, ly: 570, bow: .9 }], head: -6 + 4 * sin(t * 15), face: 'hysterical' }, -16 * b) }; },
  // 17. hero: slow suspicious turn of the head, eyes narrowing
  '17:s17_0': (t, { ch, dur }) => { const u = track([[0, 0], [.45, 0], [.8, 1, 'io']], t);
    return { P: stand(ch, '34', 1, { hands: [{ lx: 45, ly: 480, over: true, bow: .9 }, { lx: -50, ly: 470, over: true, bow: .9 }], head: -7 * u, face: u > .3 ? 'sus' : 'k:standard', blink: u > .3 ? null : blink(t, 3, .2) }, breathe(t, 3) + 5 * u) }; },
  // 18. the officer arrives: stomps in, plants himself, hands on hips, huffs
  '18:s18_0': (t, { ch }) => { const tw = .6; if (t < tw) { const c = cycle(t, { T: .2, S: 80, dir: 1, x0: -380, lift: 30 });
      const P = { view: 'front', dir: 1, x: c.bx, rot: 3 * sin(t * PI / .2), feet: c.feet.map(f => ({ x: f.x, lift: f.lift, toe: -45 })), noShadow: true, hands: [{ lx: -150, ly: 560, bow: .9 }, { lx: 150, ly: 560, bow: .9 }], face: 'strain' };
      P.y = reachDrop(ch, P) - 6 * Math.abs(sin(t * PI / .2)); return { P }; }
    const x0 = -380 + 80 / .2 * tw, u = clamp((t - tw) / .2), huff = Math.abs(sin((t - tw) * 6));
    return { P: stand(ch, 'front', 1, { x: x0 * (1 - ease.out(u)), hands: [{ lx: -150, ly: 560, bow: .9 }, { lx: 150, ly: 560, bow: .9 }], face: 'strain', head: 2 * sin(t * 6) }, -8 * huff) }; },
  // 20. hero squeezes the mustard bottle: nothing comes out
  '20:s20_0': (t, { ch }) => { const sq = Math.max(0, sin(t * 14)), shake = sin(t * 22);
    return { P: stand(ch, '34', 1, { hands: [{ f: .55, d: .1 + .05 * shake }, { f: .5, d: .25 }], held: [{ hand: 0, svg: mustard(sq) }], head: 4, face: 'k:standard', blink: blink(t, 1.2, .5) }, breathe(t, 3)) }; },
  // 21. the slap: wind-up, whip at the flash, follow-through / hero takes it, spins half away, KO face
  '21:s21_0': (t, { ch, dur, flash }) => { const tf = flash * dur, a = track([[0, 0], [tf - .15, -1, 'out'], [tf, 1, 'in'], [tf + .35, .7, 'out']], t);
    return { P: stand(ch, '34', 1, { rot: 6 * a, hands: [REST, { f: .75, d: -.55 + .7 * (a + 1) / 2 * 1.2, over: false }], held: [{ hand: 1, svg: hotdog(-60 + 100 * (a + 1) / 2, { frozen: true, bun: false }) }], face: 'strain', head: 4 * a }, 0) }; },
  '21:s21_1': (t, { ch, dur, flash }) => { const tf = flash * dur, hit = t >= tf, k = hit ? Math.exp(-(t - tf) * 3) : 0;
    const P = stand(ch, '34', -1, { x: hit ? 70 * (1 - k) : 0, rot: hit ? 14 + 8 * k * sin((t - tf) * 30) : 0, hands: [REST, hit ? { f: .7, d: -.3 } : REST], head: hit ? 14 : 0, face: hit ? 'ko' : 'k:standard', blink: hit ? null : blink(t, 3, .3) }, 0);
    P.pivot = [0, 1000]; return { P }; },
  // 24. storm: leaning into the wind, holding the cap on, flapping
  '24:s24_0': (t, { ch }) => { const g = sin(t * 13) * .5 + sin(t * 29) * .5;
    const P = stand(ch, '34', 1, { x: 6 * g, rot: -12 + 3 * g, hands: [{ lx: 40, ly: 40, over: true, bow: .9 }, { f: .5, d: .6 + .1 * g }], head: -6 + 2 * g, face: 'terrified' }, 0);
    P.pivot = [0, 1000]; return { P }; },
  // 25. the nerd explains: finger up, talking, little bounces on each point
  '25:s25_0': (t, { ch }) => { const pt = Math.abs(sin(t * 5));
    return { P: stand(ch, 'side', -1, { hands: [REST, { f: .45, d: -.55 - .15 * pt }], head: -3 * pt, face: 'k:standard', viseme: talk(t) }, -5 * pt) }; },
  // 26. taps the barometer glass (it is to his left on screen), talking
  '26:s26_0': (t, { ch }) => { const tap = Math.max(0, sin(t * 11)), reach = track([[0, 0], [.3, 1, 'back']], t);
    return { P: stand(ch, '34', -1, { hands: [{ f: .3 + .62 * reach - .06 * tap, d: .9 - .75 * reach }, REST], head: 3, face: 'k:standard', viseme: talk(t) }, breathe(t, 3)) }; },
  // 27. presents the two mercury columns with an open hand, talking
  '27:s26_0': (t, { ch }) => { const sw = track([[0, 0], [.4, 1, 'back'], [1.0, 1], [1.4, .6, 'io']], t);
    return { P: stand(ch, '34', -1, { hands: [{ f: .3 + .55 * sw, d: .9 - .55 * sw }, REST], head: 2 - 3 * sw, face: 'k:standard', viseme: talk(t) }, breathe(t, 3)) }; },
  // 32. hero lifts a floppy sausage with the tongs, it droops, deadpan
  '32:s32_0': (t, { ch }) => { const up = track([[0, 0], [.6, 1, 'out']], t);
    return { P: stand(ch, '34', 1, { hands: [{ f: .45, d: .7 - .55 * up, over: true }, REST], held: [{ hand: 0, svg: floppy(t * 9 * Math.exp(-t)) }], face: 'bruh' }, breathe(t, 2)) }; },
  // 35. the officer takes a bite: chomp, freezes, melts into delight (cast swap to sheriff_calm after the bite)
  '35:s35_0': (t, { ch, dur }) => { const tb = .55 * dur, bite = track([[0, 0], [tb - .05, 1, 'in'], [tb + .12, .35, 'out']], t), chew = t > tb ? Math.abs(sin(t * 16)) : 0;
    return { who: t > tb ? 'sheriff_calm' : null, P: stand(ch, 'front', 1, { hands: [REST, { lx: 110 - 60 * bite, ly: 420 - 120 * bite, over: true, bow: .8 }], held: [{ hand: 1, over: true, svg: hotdog(-6, { dx: 30, bite: t > tb ? 50 : 0 }) }], face: t > tb ? 'delight' : 'strain', head: -4 * bite + 3 * chew }, -5 * chew) }; },
  // 39. "you don't even blink": absolutely still, just breathing, wind in the clothes
  '39:s39_0': (t, { ch }) => ({ P: stand(ch, '34', -1, { hands: [{ lx: 45, ly: 480, over: true, bow: .9 }, { lx: -50, ly: 470, over: true, bow: .9 }], face: 'k:standard', _lag: [3 * sin(t * 3), 0] }, breathe(t, 3, 3)) }),
  // 40. close-up, arms crossed, one slow deadpan look into the lens
  '40:s40_0': (t, { ch }) => ({ P: stand(ch, 'front', 1, { hands: [{ lx: 45, ly: 480, over: true, bow: .9 }, { lx: -50, ly: 470, over: true, bow: .9 }], head: track([[0, 0], [1.0, 0], [1.5, -4, 'io']], t), face: 'k:standard', blink: t > 1.55 && t < 1.68 ? 'closed' : null }, breathe(t, 2.5, 3)) }),
};
