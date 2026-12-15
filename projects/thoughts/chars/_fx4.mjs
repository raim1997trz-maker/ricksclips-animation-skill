// ---------------------------------------------------------------- THOUGHTS: thought bubbles, cat, storm props
const NOTE = (x, y, t, i = 0, s = 1) => { const ph = (t * .8 + i * .33) % 1; return `<text x="${x + 40 * sin(t * 4 + i * 2)}" y="${y - ph * 200 * s}" font-size="${80 * s}" font-family="DejaVu Sans" font-weight="900" fill="#ffffff" stroke="${INK}" stroke-width="6" paint-order="stroke" opacity="${1 - ph}">${i % 2 ? '♫' : '♪'}</text>`; };
const FX4 = {
  // cloud thought bubble: (hx, hy) = point above the thinker's head, u = appear (0..1 pops in; > 1 stays), fade 0..1
  think: (hx, hy, text, u, o = {}) => {
    if (u <= 0) return ''; const { side = 1, lift = 0, size = 96, col = '#ffffff', tcol = INK, fade = 0, t = 0, s = 1, wob = 1, notail = 0 } = o;
    const lines = String(text).split('|'), n = Math.max(...lines.map(l => l.length)), bw = Math.max(170, n * size * .64 + 110), bh = lines.length * size * 1.12 + 70;
    const k = s * (u < 1 ? (u < .6 ? 1.18 * ease.out(u / .6) : 1.18 - .18 * ease.io((u - .6) / .4)) : 1) * (1 + .02 * wob * sin(t * 5));
    const cx = hx + side * Math.max(0, bw / 2 - 160), cy = hy - 150 - bh / 2 - lift;
    const bumps = []; const nb = Math.max(4, Math.round(bw / 120));
    for (let i = 0; i < nb; i++) { const xx = -bw / 2 + (i + .5) * bw / nb; bumps.push([xx, -bh / 2, bh * .42], [xx + bw / nb * .5 * (i < nb - 1), bh / 2, bh * .38]); }
    bumps.push([-bw / 2, 0, bh * .5], [bw / 2, 0, bh * .5]);
    const shp = (str, fill) => `<rect x="${-bw / 2}" y="${-bh / 2}" width="${bw}" height="${bh}" rx="${bh / 2}" fill="${fill}" ${str}/>` + bumps.map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${fill}" ${str}/>`).join('');
    const tail = [0, 1, 2].map(i => { const q = (i + 1) / 4, x = hx + (cx - hx) * q * .7, y = hy - (hy - (cy + bh / 2)) * q; return `<circle cx="${x}" cy="${y}" r="${(16 + 10 * i) * s}" fill="${col}" stroke="${INK}" stroke-width="7"/>`; }).join('');
    const tx = lines.map((l, i) => `<text x="0" y="${(i - (lines.length - 1) / 2) * size * 1.1 + size * .36}" font-size="${size}" font-family="DejaVu Sans" font-weight="900" text-anchor="middle" fill="${tcol}">${l}</text>`).join('');
    return `<g opacity="${1 - fade}">${u > .25 && !notail ? tail : ''}<g transform="translate(${cx},${cy}) scale(${k})">${shp(`stroke="${INK}" stroke-width="18"`, INK)}${shp('', col)}${tx}</g></g>`;
  },
  // Earl's head: the mattress jingle, notes floating out
  jingle: (hx, hy, u, t, o = {}) => u <= 0 ? '' : FX4.think(hx, hy, '♪ SLEEPY BOB ♪', u, { col: '#cfe8ff', size: o.size || 92, t, ...o }) + (u > .6 ? [0, 1, 2].map(i => NOTE(hx + (o.side || 1) * (120 + 90 * i) - 160, hy - 260 - (o.lift || 0) - 80, t, i, o.s || 1)).join('') : ''),
  stain: (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-30,-8 Q-34,-34 -6,-30 Q12,-46 26,-24 Q44,-14 30,8 Q36,32 8,28 Q-10,44 -24,24 Q-44,14 -30,-8 Z" fill="#c8402a" stroke="#8a2a1a" stroke-width="3"/><circle cx="40" cy="30" r="6" fill="#c8402a"/><circle cx="-38" cy="-30" r="5" fill="#c8402a"/></g>`,
  frizz: (x, y, s = 1, t = 0) => `<g transform="translate(${x},${y}) scale(${s})">` + Array.from({ length: 22 }, (_, i) => { const a = -PI * .05 - PI * 1.1 * i / 21, r = 215 + 30 * sin(i * 3.7 + t * 30); return `<path d="M${cos(a) * 100},${sin(a) * 100} L${cos(a - .07) * r},${sin(a - .07) * r} L${cos(a + .09) * 140},${sin(a + .09) * 140}" fill="#2a2420" stroke="${INK}" stroke-width="5"/>`; }).join('') + '</g>',
  bolt: (x, y, u, top = -2600) => { if (u <= 0 || u >= 1) return ''; let p = `M${x},${top}`, xx = x; const n = 9;
    for (let i = 1; i <= n; i++) { xx = x + (i < n ? (hash(i + Math.floor(u * 6)) - .5) * 260 : 0); p += ` L${xx},${top + (y - top) * i / n}`; }
    return `<path d="${p}" fill="none" stroke="#9fd8ff" stroke-width="60" opacity=".5" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="#ffffff" stroke-width="22" stroke-linejoin="round"/>`; },
  zap: (x, y, t, s = 1) => Array.from({ length: 6 }, (_, i) => { const a = i * PI / 3 + t * 20; return ln(`M${x + cos(a) * 60 * s},${y + sin(a) * 60 * s} l${cos(a + .5) * 50 * s},${sin(a + .5) * 50 * s} l${cos(a - .4) * 60 * s},${sin(a - .4) * 60 * s}`, 7, '#fff27a'); }).join(''),
  umbrella: (a = 0, flap = 0, inside = 0) => (x, y) => rot(a, x, y, ln('M0,40 L0,-300', 9, '#3a3a40') + `<path d="M-230,${-300 + 40 * flap} Q-200,-470 0,${-480 - 60 * inside} Q200,-470 230,${-300 - 40 * flap} Q170,-330 115,-300 Q60,-335 0,-300 Q-60,-335 -115,-300 Q-170,-330 -230,${-300 + 40 * flap} Z" fill="#e84a5a" stroke="${INK}" stroke-width="8"/>` + ln('M0,40 Q0,80 -30,70', 9, '#3a3a40')),
  torch: (a = 0, on = 1) => (x, y) => (on ? `<path d="M${x},${y} L${x + 900 * cos((a - 20) * PI / 180)},${y + 900 * sin((a - 20) * PI / 180)} L${x + 900 * cos((a + 20) * PI / 180)},${y + 900 * sin((a + 20) * PI / 180)} Z" fill="#fff4a8" opacity=".35"/>` : '') + rot(a, x, y, box(-60, -16, 80, 32, '#3a3a40', 8) + box(18, -22, 30, 44, '#c8c8c8', 6)),
  parcel: (s = 1, a = 0) => (x, y) => rot(a, x, y, `<g transform="scale(${s})">${box(-120, -170, 240, 170, '#c89a5a', 6)}${ln('M-120,-90 L120,-90 M0,-170 L0,0', 10, '#e8d8a8')}${box(-80, -150, 90, 46, '#ffffff', 4)}</g>`),
  bill: (a = 0, s = 1) => (x, y) => rot(a, x, y, `<g transform="scale(${s})">${box(-80, -40, 160, 80, '#8ac87a', 6)}<circle r="24" fill="#d8f0c8" stroke="${INK}" stroke-width="4"/>${txt(-52, -6, '$', 34)}${txt(52, 30, '20', 26)}</g>`),
  kibble: (s = 1, pour = 0, t = 0) => (x, y) => rot(-70 * pour, x, y, `<g transform="scale(${s})">${box(-70, -190, 140, 190, '#e8b23a', 8)}${txt(0, -110, 'MEOW', 34)}${txt(0, -70, 'CHOW', 34)}</g>`) +
    (pour > .7 ? Array.from({ length: 8 }, (_, i) => { const ph = (t * 3 + i / 8) % 1; return `<circle cx="${x - 160 * s + 20 * sin(i * 7)}" cy="${y - 120 * s + ph * 420 * s}" r="${10 * s}" fill="#8a5a2a" stroke="${INK}" stroke-width="3"/>`; }).join('') : ''),
  // orange cat, sitting (pose 0) or crouched eating (pose 1); dir = facing; t drives the tail
  cat: (x, y, s = 1, o = {}) => { const { pose = 0, dir = 1, t = 0, eyes = 'open', blink = false } = o, tail = 30 * sin(t * 3);
    const head = pose ? [dir * 120, -90] : [dir * 30, -260];
    const eye = (ex) => blink ? ln(`M${ex - 14},0 L${ex + 14},0`, 5, INK) : eyes === 'big' ? `<circle cx="${ex}" cy="0" r="20" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="${ex + dir * 4}" cy="2" r="10" fill="${INK}"/>` : `<ellipse cx="${ex}" cy="0" rx="11" ry="15" fill="${INK}"/>`;
    return `<g transform="translate(${x},${y}) scale(${s})">` +
      `<path d="M${-dir * 80},-30 Q${-dir * 200},${-60 + tail} ${-dir * 170},${-220 + tail}" fill="none" stroke="${INK}" stroke-width="44" stroke-linecap="round"/><path d="M${-dir * 80},-30 Q${-dir * 200},${-60 + tail} ${-dir * 170},${-220 + tail}" fill="none" stroke="#f0a040" stroke-width="28" stroke-linecap="round"/>` +
      (pose ? `<ellipse cx="0" cy="-70" rx="140" ry="75" fill="#f0a040" stroke="${INK}" stroke-width="8"/>` : `<path d="M-90,0 Q-110,-160 -20,-200 Q60,-210 90,-150 Q120,-60 90,0 Z" fill="#f0a040" stroke="${INK}" stroke-width="8"/>`) +
      ln(`M${-dir * 30},-110 l${dir * 30},-20 M${dir * 20},-60 l${dir * 30},-20`, 5, '#c87020') +
      `<g transform="translate(${head[0]},${head[1]})"><path d="M-80,-40 L-70,-120 L-25,-75 Z M80,-40 L70,-120 L25,-75 Z" fill="#f0a040" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
      `<ellipse cx="0" cy="0" rx="95" ry="80" fill="#f0a040" stroke="${INK}" stroke-width="8"/><g transform="translate(0,-10)">${eye(-34)}${eye(34)}</g>` +
      `<path d="M-10,24 L10,24 L0,36 Z" fill="#e86a7a"/>${ln('M0,36 Q-16,52 -30,42 M0,36 Q16,52 30,42', 4, INK)}${ln('M-60,26 L-130,16 M-60,36 L-130,44 M60,26 L130,16 M60,36 L130,44', 3, INK)}</g></g>`; },
  bed: (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${box(-90, -40, 180, 40, '#8ab8e8', 8)}${box(-90, -70, 40, 30, '#ffffff', 8)}${ln('M-95,0 L-95,20 M95,0 L95,20', 8, INK)}</g>`,
  lines: (x, y, t, r = 170) => Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4 + .2, k = .5 + .5 * sin(t * 14 + i); return ln(`M${x + cos(a) * r},${y + sin(a) * r} L${x + cos(a) * (r + 50 + 30 * k)},${y + sin(a) * (r + 50 + 30 * k)}`, 7, '#ffffff'); }).join(''),
};
