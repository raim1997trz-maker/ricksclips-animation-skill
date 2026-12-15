const ACT2 = {
  // ---------- 7. delivery (4.04 s): the buyer peels the wrap: safe! lights blink; handshake; Earl hugs his sheet, pops
  '7:r07_buyer': (t, c) => { const { ch } = c, I = pt(c, 'ibm', [493, 363]), Wr = pt(c, 'wrap', [591, 607]);
    let fr = t > 1.3 ? FX3.lights(I[0], I[1] - 20, t, 170, 70) + FX2.stars(I[0], I[1] - 200, t) : '';
    if (t < 1.3) { const tug = tk([[.1, 0], [.5, 1, 'out'], [.8, .6], [1.1, 1]], t);
      return { P: stand(ch, '34', 1, { rot: 8 * tug, hands: [at(Wr, -60, -40 + 120 * tug), at(Wr, 40, -50 + 120 * tug)], face: 'strain', head: 8, blink: blink(t, 1.2) }, 0), front: fr }; }
    if (t < 2.3) return { P: stand(ch, 'front', 1, { hands: [{ lx: -120, ly: 260, bow: .3 }, { lx: 120, ly: 260, bow: .3 }], face: 'starstruck', head: -6 }, jump(t, 1.35, .4, 70)), front: fr };
    const sh = 25 * sin(t * 22) * (t > 2.6 && t < 3.6);
    return { P: stand(ch, '34', 1, { hands: [REST, { lx: 330, ly: 470 + sh, bow: .4 }], face: 'k:happy', head: -2, blink: blink(t, 1.7) }, 0), front: fr }; },
  '7:r07_hank': (t, c) => { const { ch } = c, B = theirs(c, 'buyer', 330, 470), xt = Math.min(0, B[0] + 300), Sp = abs(xt) * .24 / .95;
    if (t < 1.3) return { P: stand(ch, '34', -1, { hands: [{ lx: -80, ly: 330, over: true, bow: .5 }, REST], face: 'sus', head: 6, blink: blink(t, 1.5) }, breathe(t, 3)) };
    if (t < 2.25) return { P: walk(ch, t - 1.3, { dir: -1, x0: 0, T: .24, S: Sp, face: 'proud' }) };
    const sh = 25 * sin(t * 22) * (t > 2.6 && t < 3.6);
    return { P: stand(ch, '34', -1, { x: xt, hands: [{ lx: B[0], ly: B[1] + sh, bow: .4 }, REST], face: 'proud', head: -4, blink: blink(t, 1.9) }, 0) }; },
  '7:r07_earl': (t, c) => { const { ch } = c, sq = sin(t * 3);
    const pop = t > 3.15, H = pop ? [{ lx: -90, ly: 380, over: true, bow: .5 }, { lx: 60, ly: 360, over: true, bow: .5 }] : UP2(-150, 150, 360 + 10 * sq);
    return { P: stand(ch, 'front', 1, { hands: H, face: t < 1.4 ? 'k:happy' : pop ? 'delight' : 'heartEyes', head: 8 * sq, rot: 4 * sq, blink: blink(t, 1.4) }, 0),
      front: P2.sheet(260, 170, pop ? .05 : 0, 4 * sq)(0, 500) + FX3.pop(-60, 340, (t - 3.15) / .5, .9) + (t > 1.4 && t < 3.1 ? FX.sparkle(140, 220, .4 + .2 * sin(t * 8), t * 100) : '') }; },

  // ---------- 8. best part (6.5 s): office stress -> one pop -> calm -> 1992 STUDY: CALMER -> the whole office pops, one falls asleep
  '8:r08_office1': (t, c) => { const { ch } = c;
    if (t < 1.75) { const r = sin(t * 26);
      return { P: stand(ch, '34', 1, { hands: [{ lx: 120 + 30 * r, ly: 460, over: true, bow: .5 }, { lx: 180 - 30 * r, ly: 460, over: true, bow: .5 }], face: 'tired', head: 10, blink: blink(t, .9) }, 0), front: FX3.papers(200, 200, t, 3, 400) }; }
    if (t < 4.6) { const sq = (t * 2.4) % 1;
      return { P: stand(ch, 'front', 1, { hands: UP2(-120, 120, 380), face: t > 3.0 ? 'delight' : 'k:happy', blink: blink(t, 1.4) }, 0),
        front: P2.sheet(220, 140, clamp((t - 3.4) / 3) * .8)(0, 470) + FX3.pops(t, [[3.6, -60, 340], [4.0, 60, 330], [4.4, -10, 350]], .8) }; }
    return { P: stand(ch, 'front', 1, { rot: -10, pivot: [0, G], hands: [REST, REST], face: 'k:standard', blink: 'closed', head: 14 }, 0), front: P2.sheet(220, 140, .8, -20)(-40, 620) + FX3.zzz(60, 100, t) }; },
  '8:r08_office2': (t, c) => { const { ch } = c;
    if (t < 1.75) return { P: walk(ch, t, { dir: -1, x0: 300, T: .18, S: 60, face: 'terrified', hands: [{ lx: -120, ly: 260, bow: .3 }, { lx: 160, ly: 300, bow: .3 }] }), front: FX3.papers(0, 150, t + .5, 3, 400) };
    const x = walkX(1.75, { dir: -1, x0: 300, T: .18, S: 60 }), sq = (t * 3) % 1;
    return { P: stand(ch, 'front', 1, { x, hands: UP2(x - 120, x + 120, 380), face: t > 3.3 ? 'delight' : 'k:happy', blink: blink(t, 1.6) }, jump(t, 5.2, .4, 60)),
      front: P2.sheet(220, 140, clamp((t - 3.0) / 3) * .8)(x, 470) + FX3.pops(t, [[3.3, x - 60, 330], [3.75, x + 50, 340], [4.2, x, 320], [4.7, x - 40, 345], [5.2, x + 60, 330], [5.7, x - 20, 340]], .8) }; },
  '8:r08_hank': (t, c) => { const { ch } = c;
    if (t < 1.79) { const r = sin(t * 30);
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -60, ly: 180, over: true, bow: .4 }, { lx: 60, ly: 180, over: true, bow: .4 }], face: 'tired', head: 4 * r, blink: blink(t, .8) }, 0), front: FX3.papers(0, 120, t, 6, 800) + FX.sweat(80, 160, t) }; }
    const calm = tk([[1.85, 0], [2.4, 1, 'out']], t), lbl = FX2.label(0, -330, '1992 STUDY:', 64, (t - 2.66) / .3, '#ffffff') + FX2.label(0, -200, 'CALMER', 80, (t - 2.95) / .3, '#7ad84a', '#ffffff');
    const pops = [[1.8, -20, 360]].concat(t > 3.6 ? Array.from({ length: 9 }, (_, i) => [3.7 + i * .3, -90 + (i * 53) % 180, 330 + (i * 37) % 60]) : []);
    return { P: stand(ch, 'front', 1, { hands: UP2(-130, 130, 400), face: t < 2.2 ? 'k:open' : t < 3.6 ? 'k:happy' : 'delight', head: -4 * calm, blink: t > 2.2 && t < 3.6 ? 'half' : blink(t, 1.6) }, breathe(t, 5, 3) * calm),
      front: P2.sheet(240, 150, clamp((t - 3.6) / 2.6) * .85 + .02)(0, 480) + FX3.pops(t, pops, .85) + lbl }; },
  '8:r08_earl': (t, c) => { const { ch } = c;
    if (t < 1.79) return { P: stand(ch, '34', -1, { hands: [{ lx: -140, ly: 300 - 80 * abs(sin(t * 9)), bow: .3 }, REST], face: 'terrified', head: 6, blink: blink(t, .9) }, 0), front: FX3.papers(-100, 100, t + .3, 3, 400) };
    const sq = sin(t * 8);
    return { P: stand(ch, 'front', -1, { hands: UP2(-130, 130, 400 + 10 * sq), face: t < 3.3 ? 'k:happy' : 'delight', blink: blink(t, 1.3) }, jump(t, 4.5, .35, 50) + jump(t, 5.6, .35, 50)),
      front: P2.sheet(240, 150, clamp((t - 2.0) / 4) * .85)(0, 480) + FX3.pops(t, Array.from({ length: 10 }, (_, i) => [2.1 + i * .42, -80 + (i * 71) % 170, 330 + (i * 29) % 50]), .85) }; },

  // ---------- 9. 2015 (3.62 s): Hank pumps up iBubble; Earl presses, strains, jumps: no pop. Wail.
  '9:r09_hank_mod': (t, c) => { const { ch } = c, pu = .5 + .5 * sin(t * 9);
    let fr = FX2.label(320, -280, '2015', 100, (t - .3) / .3, '#ffd23a');
    if (t < 2.1) return { P: stand(ch, '34', 1, { hands: [{ lx: 140, ly: 510 + 80 * (1 - pu), bow: .5 }, { lx: 220, ly: 510 + 80 * (1 - pu), bow: .5 }], face: 'k:happy', head: 10, blink: blink(t, 1.5) }, 0),
      front: fr + P2.pump(pu)(180, 1000) };
    const s = tk([[2.2, 0], [2.5, 1, 'out']], t);
    return { P: stand(ch, 'front', 1, { hands: shrug(s), face: t > 3.0 ? 'awkward' : 'confused', blink: blink(t, 1.4) }, 0), front: fr + P2.pump(0)(240, 1000) }; },
  '9:r09_earl_mod': (t, c) => { const { ch } = c, S = pt(c, 'sheet', [113, 892]);
    if (t < 1.0) return { P: stand(ch, '34', -1, { hands: [{ lx: -60, ly: 330 + 20 * sin(t * 30), over: true }, { lx: 30, ly: 330 + 20 * sin(t * 30 + 2), over: true }], face: 'troll', head: -6, blink: blink(t, 1.1) }, 0) };
    if (t < 2.0) { const pr = abs(sin((t - 1) * 7));
      return { P: stand(ch, 'front', -1, { rot: 0, hands: [{ lx: -80, ly: 620 + 60 * pr, bow: .4 }, { lx: 80, ly: 620 + 60 * pr, bow: .4 }], face: 'strain', head: 12 }, 60 + 40 * pr), front: FX2.bang(0, 120, '...', (t - 1.3) / .6, 60) }; }
    if (t < 3.0) { const b = (t - 2.0) / .5, hop = -260 * abs(sin(PI * b));
      return { P: stand(ch, 'front', -1, { hands: [{ lx: -200, ly: 100, bow: .3 }, { lx: 200, ly: 100, bow: .3 }], face: hop < -150 ? 'scream' : 'strain' }, hop), front: FX2.bang(160, 0, 'BOING', ((t - 2.0) % .5) / .45, 56) }; }
    return { P: stand(ch, 'front', -1, { rot: 12 * sin(t * 18), pivot: [0, G], hands: [{ lx: -120, ly: 150, bow: .3 }, { lx: 120, ly: 150, bow: .3 }], face: 'wail' }, 80), front: FX3.tears(0, 220, t) }; },

  // ---------- 10. panic & the promise (3.57 s): WON'T POP?! / SAVE THE POP -> CLASSIC IS STAYING -> Earl hugs the classic roll
  '10:r10_hank_mod': (t, c) => { const { ch } = c, flip = t > 1.19, give = tk([[2.75, 0], [3.1, 1, 'out']], t), E = theirs(c, 'earl_mod', 0, 470);
    if (t < 2.75) return { P: stand(ch, 'front', 1, { hands: UP2(-210, 210, 430), face: flip ? 'proud' : 'jawdrop', head: flip ? -4 : 6, blink: blink(t, 1.7) }, flip ? 0 : jump(t, .3, .3, 40)),
      front: P_.paper(flip ? 'CLASSIC|IS STAYING' : "BUBBLE WRAP|WON'T POP?!", 1.45, 0)(0, 620) };
    const R = lerpP([200, 420], [E[0] + 160, 420], give);
    return { P: stand(ch, '34', -1, { hands: [{ lx: R[0] + 60, ly: 440, bow: .4 }, REST], face: 'k:smirk', head: -4 }, 0), front: give < 1 ? P2.roll(.8)(R[0], R[1]) : '' }; },
  '10:r10_earl_mod': (t, c) => { const { ch } = c, pm = abs(sin(t * 7));
    if (t < 1.25) return { P: stand(ch, 'front', 1, { hands: [{ lx: -40, ly: 200 - 60 * pm, bow: .3 }, { lx: 60, ly: 200 - 60 * pm, bow: .3 }], held: [{ hand: 1, svg: P_.sign('SAVE THE|POP!', 0) }], face: 'rage', blink: blink(t, 1.3) }, -20 * pm) };
    if (t < 3.05) return { P: stand(ch, 'front', 1, { hands: [{ lx: -60, ly: 300, over: true }, { lx: 60, ly: 300, over: true }], face: 'puppy', head: 6 * sin(t * 4) }, 0), front: FX3.tears(0, 200, t) };
    return { P: stand(ch, '34', 1, { rot: 8 * sin(t * 6), pivot: [0, G], hands: UP2(-40, 200, 440), face: 'delight' }, 0), front: P2.roll(.8)(160, 440) + FX.sparkle(260, 200, .5, t * 120) }; },

  // ---------- 11. Bubble Wrap Appreciation Day (6.85 s): banner, calendar, Earl runs onto the giant sheet: POP POP POP, confetti
  '11:r11_hank_mod': (t, c) => { const { ch } = c, B = pt(c, 'banner', [640, -230]);
    if (t < 3.0) return { P: stand(ch, '34', 1, { hands: [REST, at(B, -320, 300)], face: 'proud', head: -12, blink: blink(t, 1.7) }, breathe(t, 3)),
      front: FX3.calendar(170, -170, (t - 3.05) / .35, .9) };
    if (t < 5.6) { const cl = abs(sin(t * 10));
      return { P: stand(ch, 'front', 1, { hands: [{ lx: -30 - 70 * cl, ly: 330, over: true, bow: .4 }, { lx: 30 + 70 * cl, ly: 330, over: true, bow: .4 }], face: 'k:happy', blink: blink(t, 1.5) }, 0),
        front: FX3.calendar(170, -170, (t - 3.05) / .35, .9) + FX3.confetti(500, -300, t, (t - 4.0) / 2) }; }
    return { P: stand(ch, 'front', 1, { hands: [{ lx: -220, ly: 80, bow: .3 }, { lx: 220, ly: 80, bow: .3 }], face: 'delight' }, jump(t, 5.7, .45, 90)), front: FX3.confetti(500, -300, t, (t - 4.0) / 2) }; },
  '11:r11_earl_mod': (t, c) => { const { ch } = c, S = pt(c, 'sheet', [-358, 840]);
    if (t < 3.3) return { P: stand(ch, '34', -1, { hands: [{ lx: -200, ly: 120 + 60 * sin(t * 12), bow: .3 }, { lx: 120, ly: 200, bow: .3 }], face: 'delight', blink: blink(t, 1.3) }, jump(t, .5, .4, 70) + jump(t, 1.6, .4, 70) + jump(t, 2.7, .4, 70)) };
    if (t < 3.9) return { P: walk(ch, t - 3.3, { dir: -1, x0: 0, T: .16, S: 70, face: 'delight', lean: 8, swing: .8 }) };
    const x = walkX(.6, { dir: -1, T: .16, S: 70 }), b = ((t - 3.9) % .5) / .5, hop = -220 * sin(PI * b), n = Math.floor((t - 3.9) / .5);
    const pops = Array.from({ length: 6 }, (_, i) => [3.9 + i * .5 + .48, x + ((i * 97) % 200) - 100, 960, 'POP!']).concat(Array.from({ length: 6 }, (_, i) => [4.0 + i * .5 + .48, x + ((i * 61) % 260) - 30, 900, 'POP!']));
    return { P: stand(ch, 'front', -1, { x, hands: [{ lx: x - 220, ly: 80, bow: .3 }, { lx: x + 220, ly: 80, bow: .3 }], face: 'delight', head: 6 * sin(t * 9) }, t < 6.4 ? hop : 0), front: FX3.pops(t, pops, 1.1) + FX3.confetti(x, -200, t, (t - 4.2) / 2.2) }; },
};

export const ACT = { ...ACT1, ...ACT2 };
