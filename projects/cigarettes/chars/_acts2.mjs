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
