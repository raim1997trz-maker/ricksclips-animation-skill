// Flat 2D animal cast for the "So, you're a ..." shorts, drawn in code on a canvas every frame.
// Each draw(ctx, st) paints into a 512 x 640 box, feet on y = 620, facing the viewer.
// st = { t, ex (expression), blink 0..1, mouth 0..1, look -1..1, phase }

const INK = '#23170f';

function path(ctx, pts, close = true) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 6) ctx.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
    else if (p.length === 4) ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else ctx.lineTo(p[0], p[1]);
  }
  if (close) ctx.closePath();
}
function fillInk(ctx, fill, lw = 9) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function shade(ctx, clipFn, fill, dx = 26) { // soft cel shade band on the right side
  ctx.save(); clipFn(); ctx.clip(); ctx.translate(dx, 0); clipFn(); ctx.fillStyle = fill; ctx.globalCompositeOperation = 'source-atop';
  ctx.restore();
}

// ---------- shared face parts ----------
export function eyes(ctx, cx, cy, r, gap, st, o = {}) {
  const ex = st.ex || 'smug';
  const lidBase = { smug: 0.48, happy: 0.25, shock: 0, sad: 0.35, angry: 0.4, sleep: 1, dead: 0, love: 0.2, dizzy: 0, sly: 0.55, proud: 0.42, scared: 0 }[ex] ?? 0.35;
  const lid = Math.min(1, lidBase + (1 - lidBase) * (st.blink || 0));
  const R = ex === 'shock' || ex === 'scared' ? r * 1.18 : r;
  for (const s of [-1, 1]) {
    const x = cx + s * gap / 2, y = cy;
    ell(ctx, x, y, R * (o.wide || 0.86), R); fillInk(ctx, o.white || '#fffdf6', 7);
    if (ex === 'dead') {
      ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath();
      ctx.moveTo(x - R * .45, y - R * .45); ctx.lineTo(x + R * .45, y + R * .45); ctx.moveTo(x + R * .45, y - R * .45); ctx.lineTo(x - R * .45, y + R * .45); ctx.stroke(); continue;
    }
    if (ex === 'dizzy') {
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath();
      for (let a = 0; a < 12; a += 0.2) { const rr = a * R / 14; const px = x + Math.cos(a + st.t * 6) * rr, py = y + Math.sin(a + st.t * 6) * rr; a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
      ctx.stroke(); continue;
    }
    if (ex === 'love') {
      ctx.fillStyle = '#e8344d'; const hx = x, hy = y + 4, k = R * .55;
      ctx.beginPath(); ctx.moveTo(hx, hy + k); ctx.bezierCurveTo(hx - k * 1.6, hy - k * .2, hx - k * .5, hy - k * 1.3, hx, hy - k * .35);
      ctx.bezierCurveTo(hx + k * .5, hy - k * 1.3, hx + k * 1.6, hy - k * .2, hx, hy + k); ctx.fill(); continue;
    }
    const pr = ex === 'shock' || ex === 'scared' ? R * 0.28 : R * 0.42;
    const lx = x + (st.look || 0) * R * 0.3 + s * (ex === 'sly' ? -R * 0.1 : 0);
    ell(ctx, lx, y + R * 0.12, pr, pr * 1.05); ctx.fillStyle = o.iris || INK; ctx.fill();
    if (o.iris) { ell(ctx, lx, y + R * 0.12, pr * .55, pr * .6); ctx.fillStyle = INK; ctx.fill(); }
    ell(ctx, lx - pr * .35, y - pr * .1, pr * .28, pr * .28); ctx.fillStyle = '#fff'; ctx.fill();
    if (lid > 0.01) { // eyelid in skin colour, drawn from the top, with an ink edge
      ctx.save(); ell(ctx, x, y, R * (o.wide || 0.86), R); ctx.clip();
      const ly = y - R + 2 * R * lid;
      const tilt = ex === 'angry' ? s * -R * 0.35 : ex === 'sad' ? s * R * 0.3 : 0;
      ctx.beginPath(); ctx.moveTo(x - R * 1.2, y - R * 1.3); ctx.lineTo(x + R * 1.2, y - R * 1.3); ctx.lineTo(x + R * 1.2, ly - tilt); ctx.lineTo(x - R * 1.2, ly + tilt); ctx.closePath();
      ctx.fillStyle = o.lid || '#8a99a6'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - R * 1.2, ly + tilt); ctx.lineTo(x + R * 1.2, ly - tilt); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
      ctx.restore();
      ell(ctx, x, y, R * (o.wide || 0.86), R); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    }
  }
  if (ex === 'angry' || ex === 'smug' || ex === 'sly' || ex === 'proud') { // brows
    ctx.strokeStyle = INK; ctx.lineWidth = 10;
    for (const s of [-1, 1]) {
      const x = cx + s * gap / 2; ctx.beginPath();
      const k = ex === 'angry' ? 1 : -0.35;
      ctx.moveTo(x - s * R * 0.8, cy - R * 1.25 - k * 10); ctx.lineTo(x + s * R * 0.7, cy - R * 1.25 + k * 14); ctx.stroke();
    }
  }
}

export function mouth(ctx, cx, cy, w, st, o = {}) {
  const ex = st.ex || 'smug';
  const open = Math.max(st.mouth || 0, { shock: 0.9, scared: 0.7, happy: 0.55, love: 0.2, angry: 0.5, dead: 0.15, dizzy: 0.3 }[ex] ?? 0.32);
  const smile = { smug: 0.55, happy: 1, sad: -0.8, angry: -0.3, shock: 0, scared: -0.2, sleep: 0.1, dead: -0.2, love: 0.8, dizzy: 0, sly: 0.6, proud: 0.8 }[ex] ?? 0.4;
  const h = w * 0.42 * open, cu = smile * w * 0.18;
  if (ex === 'shock' || ex === 'scared') { ell(ctx, cx, cy + h * .3, w * 0.24, h * 0.75 + 8); fillInk(ctx, '#5a1a1a', 8); return; }
  const lift = ex === 'smug' || ex === 'sly' ? w * 0.12 : 0; // one corner up
  path(ctx, [[cx - w / 2, cy - cu], [cx - w / 4, cy + cu * 0.6, cx, cy + cu * 0.7], [cx + w / 4, cy + cu * 0.6, cx + w / 2, cy - cu - lift],
    [cx + w / 3, cy + h + cu, cx, cy + h + cu], [cx - w / 3, cy + h + cu, cx - w / 2, cy - cu]]);
  fillInk(ctx, '#4a1518', 8);
  if (o.teeth) { // a saw of triangle teeth on the top lip, clipped to the mouth
    ctx.save(); path(ctx, [[cx - w / 2, cy - cu], [cx - w / 4, cy + cu * 0.6, cx, cy + cu * 0.7], [cx + w / 4, cy + cu * 0.6, cx + w / 2, cy - cu - lift],
      [cx + w / 3, cy + h + cu, cx, cy + h + cu], [cx - w / 3, cy + h + cu, cx - w / 2, cy - cu]]); ctx.clip();
    ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    const n = o.teeth, tw = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = cx - w / 2 + i * tw, yy = cy - cu - 14 + Math.abs((i + .5) / n - .5) * 2 * -cu * 0.2;
      ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + tw, yy); ctx.lineTo(x0 + tw / 2, yy + tw * 1.25 + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (o.lower && h > 20) { const yb = cy + h + cu + 6; ctx.beginPath(); ctx.moveTo(x0 + tw * .1, yb); ctx.lineTo(x0 + tw * .9, yb); ctx.lineTo(x0 + tw / 2, yb - tw * 1.1 - 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
  } else if (o.tongue && open > 0.3) {
    ctx.save(); ell(ctx, cx, cy + h * 0.8 + cu, w * 0.2, h * 0.3 + 4); ctx.fillStyle = '#e46b7a'; ctx.fill(); ctx.restore();
  }
}

function blush(ctx, x, y, r, a = 0.35) { ctx.save(); ctx.globalAlpha = a; ell(ctx, x, y, r * 1.3, r * 0.7); ctx.fillStyle = '#ff6d7a'; ctx.fill(); ctx.restore(); }
function freckles(ctx, pts, col) { ctx.fillStyle = col; for (const [x, y, r] of pts) { ell(ctx, x, y, r, r * 0.8); ctx.fill(); } }

// ---------- SHARK (sand-tiger style: grey-brown, spots, ragged teeth) ----------
function shark(ctx, st, v = {}) {
  const body = v.body || '#8d9aa6', dark = v.dark || '#6d7b88', belly = v.belly || '#f4efe4';
  const sw = Math.sin(st.t * 3 + (st.phase || 0)) * 6;
  // tail fins as feet
  path(ctx, [[200, 560], [150, 625], [235, 610], [256, 575]]); fillInk(ctx, dark);
  path(ctx, [[312, 560], [362, 625], [277, 610], [256, 575]]); fillInk(ctx, dark);
  // pectoral fins (arms)
  path(ctx, [[150, 360], [60 - sw, 470], [168, 430]]); fillInk(ctx, dark);
  path(ctx, [[362, 360], [452 + sw, 470], [344, 430]]); fillInk(ctx, dark);
  // body
  const B = () => path(ctx, [[256, 40], [330, 50, 385, 170, 390, 330], [395, 470, 350, 575, 256, 585], [162, 575, 117, 470, 122, 330], [127, 170, 182, 50, 256, 40]]);
  B(); ctx.fillStyle = body; ctx.fill();
  ctx.save(); B(); ctx.clip(); ctx.fillStyle = dark; ctx.globalAlpha = 0.45; ell(ctx, 420, 330, 80, 300); ctx.fill(); ctx.restore();
  // belly
  ctx.save(); B(); ctx.clip(); path(ctx, [[256, 300], [345, 305, 360, 470, 330, 600], [182, 600], [152, 470, 167, 305, 256, 300]]); ctx.fillStyle = belly; ctx.fill(); ctx.restore();
  freckles(ctx, [[170, 200, 7], [190, 250, 5], [335, 215, 8], [350, 270, 5], [160, 300, 6], [365, 330, 6], [300, 130, 5], [215, 150, 6]], '#5b4a3c');
  B(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  // gills
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = 256 + s * (102 - i * 12); ctx.beginPath(); ctx.moveTo(x, 300 + i * 6); ctx.quadraticCurveTo(x + s * 8, 330 + i * 6, x, 360 + i * 6); ctx.stroke(); }
  if (v.scar) { ctx.strokeStyle = '#4b3b30'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(300, 120); ctx.lineTo(330, 170); ctx.stroke(); }
  if (v.wrinkles) { ctx.strokeStyle = 'rgba(30,20,10,.5)'; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(200, 120 + i * 14); ctx.quadraticCurveTo(256, 110 + i * 14, 312, 120 + i * 14); ctx.stroke(); } }
  eyes(ctx, 256, 200, 34, 120, st, { lid: body });
  mouth(ctx, 256, 285, 170, st, { teeth: 9, lower: true });
}

// ---------- ORCA ----------
function orca(ctx, st, v = {}) {
  const sw = Math.sin(st.t * 3 + (st.phase || 0)) * 6;
  const blk = '#1f2328', wht = '#f6f6f2';
  path(ctx, [[200, 560], [140, 622], [238, 612], [256, 575]]); fillInk(ctx, blk);
  path(ctx, [[312, 560], [372, 622], [274, 612], [256, 575]]); fillInk(ctx, blk);
  path(ctx, [[145, 370], [55 - sw, 490], [160, 445]]); fillInk(ctx, blk);
  path(ctx, [[367, 370], [457 + sw, 490], [352, 445]]); fillInk(ctx, blk);
  // dorsal fin
  path(ctx, [[232, 90], [250, 10], [262, -5], [282, 90]]); fillInk(ctx, blk);
  const B = () => path(ctx, [[256, 60], [340, 62, 392, 180, 395, 340], [398, 480, 350, 580, 256, 588], [162, 580, 114, 480, 117, 340], [120, 180, 172, 62, 256, 60]]);
  B(); ctx.fillStyle = blk; ctx.fill();
  ctx.save(); B(); ctx.clip();
  ctx.fillStyle = '#3a4048'; ell(ctx, 200, 250, 60, 160); ctx.globalAlpha = .5; ctx.fill(); ctx.globalAlpha = 1;
  path(ctx, [[256, 330], [350, 330, 370, 470, 336, 610], [176, 610], [142, 470, 162, 330, 256, 330]]); ctx.fillStyle = wht; ctx.fill();
  // saddle patch
  ctx.fillStyle = '#7d848c'; ell(ctx, 256, 75, 70, 22); ctx.fill();
  ctx.restore();
  B(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  // white eye patches
  for (const s of [-1, 1]) { ell(ctx, 256 + s * 78, 175, 46, 26, s * -0.35); fillInk(ctx, wht, 6); }
  eyes(ctx, 256, 215, 26, 116, st, { lid: blk });
  mouth(ctx, 256, 285, 160, st, { teeth: 10 });
  if (v.salmon) drawSalmon(ctx, 256, 58, 1.0);
  if (v.grandma) { // reading glasses and a lighter saddle
    ctx.strokeStyle = '#c8a24a'; ctx.lineWidth = 6; for (const s of [-1, 1]) { ell(ctx, 256 + s * 58, 215, 34, 30); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(234, 212); ctx.lineTo(278, 212); ctx.stroke();
  }
}
export function drawSalmon(ctx, x, y, k) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  path(ctx, [[-120, 0], [-60, -34, 60, -34, 110, -4], [150, -30], [140, 6], [150, 36], [110, 10], [60, 34, -60, 32, -120, 0]]); fillInk(ctx, '#e88a6a', 7);
  ctx.fillStyle = '#c4664c'; ell(ctx, 10, -6, 70, 9); ctx.fill();
  ell(ctx, -88, -6, 8, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-82, -10); ctx.lineTo(-94, -2); ctx.moveTo(-94, -10); ctx.lineTo(-82, -2); ctx.stroke();
  ctx.restore();
}

// ---------- TIGER ----------
function tiger(ctx, st, v = {}) {
  const or = v.coat || (v.lion ? '#e2b25e' : '#ee8a2c'), dk = '#c46a18', wh = '#fff8ec'; const stripes = !v.lion;
  const sw = Math.sin(st.t * 2.4 + (st.phase || 0));
  // tail
  ctx.lineWidth = 30; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(360, 520); ctx.bezierCurveTo(470, 520, 470 + sw * 10, 380, 430, 330 + sw * 8); ctx.stroke();
  ctx.lineWidth = 18; ctx.strokeStyle = or; ctx.stroke();
  // legs
  for (const x of [205, 307]) { path(ctx, [[x - 40, 520], [x - 44, 618], [x + 44, 618], [x + 40, 520]]); fillInk(ctx, or); ell(ctx, x, 612, 46, 16); fillInk(ctx, wh, 6); }
  // body
  const B = () => path(ctx, [[256, 300], [360, 300, 395, 420, 375, 540], [350, 590, 162, 590, 137, 540], [117, 420, 152, 300, 256, 300]]);
  B(); ctx.fillStyle = or; ctx.fill();
  ctx.save(); B(); ctx.clip(); ell(ctx, 256, 470, 85, 120); ctx.fillStyle = wh; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 12; if (stripes) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(256 + s * 140, 360 + i * 55); ctx.quadraticCurveTo(256 + s * 105, 372 + i * 55, 256 + s * 92, 392 + i * 55); ctx.stroke(); }
  ctx.restore(); B(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  // arms
  for (const s of [-1, 1]) { path(ctx, [[256 + s * 110, 350], [256 + s * 150, 430, 256 + s * 120, 490], [256 + s * 70, 500], [256 + s * 80, 440]]); fillInk(ctx, or); }
  if (v.lion) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ell(ctx, 256 + Math.cos(a) * 150, 205 + Math.sin(a) * 150, 62, 62); fillInk(ctx, '#a4562a', 8); } ell(ctx, 256, 205, 175, 170); ctx.fillStyle = '#a4562a'; ctx.fill(); }
  // ears
  for (const s of [-1, 1]) { ell(ctx, 256 + s * 120, 85, 44, 44); fillInk(ctx, or); ell(ctx, 256 + s * 120, 90, 24, 24); ctx.fillStyle = '#fbd6c0'; ctx.fill(); }
  // head
  const H = () => path(ctx, [[256, 60], [370, 60, 420, 150, 410, 230], [400, 310, 330, 340, 256, 340], [182, 340, 112, 310, 102, 230], [92, 150, 142, 60, 256, 60]]);
  H(); ctx.fillStyle = or; ctx.fill();
  ctx.save(); H(); ctx.clip();
  for (const s of [-1, 1]) { ell(ctx, 256 + s * 70, 290, 95, 62); ctx.fillStyle = wh; ctx.fill(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 11;
  if (stripes) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(256 + s * 160, 180 + i * 34); ctx.lineTo(256 + s * 115, 190 + i * 30); ctx.stroke(); }
  if (stripes) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(226 + i * 30 - 30 * 0, 66); ctx.lineTo(240 + i * 16, 110 - Math.abs(i - 1) * 14); ctx.stroke(); }
  ctx.restore(); H(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  eyes(ctx, 256, 200, 30, 112, st, { lid: or, iris: '#e0a92e' });
  path(ctx, [[236, 252], [276, 252], [256, 272]]); fillInk(ctx, '#e5788c', 5);
  mouth(ctx, 256, 282, 92, st, { tongue: true });
  ctx.fillStyle = INK; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ell(ctx, 256 + s * (40 + i * 13), 275 + (i % 2) * 8, 3, 3); ctx.fill(); }
  if (v.crown) drawCrown(ctx, 256, 40);
}
export function drawCrown(ctx, x, y) {
  path(ctx, [[x - 70, y + 10], [x - 80, y - 50], [x - 38, y - 18], [x, y - 66], [x + 38, y - 18], [x + 80, y - 50], [x + 70, y + 10]]); fillInk(ctx, '#f6c43a', 7);
  for (const [dx, c] of [[-36, '#e8344d'], [0, '#2aa4e0'], [36, '#3cc46a']]) { ell(ctx, x + dx, y - 6, 9, 9); fillInk(ctx, c, 4); }
}

// ---------- SPIDER ----------
function spider(ctx, st, v = {}) {
  const bd = v.body || '#7a4e33', dk = '#5a3622';
  const ph = st.t * (v.walk ? 12 : 2.2) + (st.phase || 0);
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = Math.sin(ph + i * 1.3 + (s > 0 ? 1.6 : 0)) * (v.walk ? 18 : 4);
    const sx = 256 + s * 120, sy = 330 + i * 40;
    const kx = 256 + s * (210 + i * 10), ky = 220 + i * 70 + a;
    const fx = 256 + s * (235 - i * 12 + (i > 1 ? 20 : 0)), fy = 620;
    for (const [lw, col] of [[34, INK], [22, dk]]) { ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(kx, ky); ctx.lineTo(fx + a * s, fy); ctx.stroke(); }
    ctx.fillStyle = '#3a2416'; ell(ctx, kx, ky, 9, 9); ctx.fill();
  }
  const B = () => { ell(ctx, 256, 380, 170, 175); };
  B(); ctx.fillStyle = bd; ctx.fill();
  ctx.save(); B(); ctx.clip(); ctx.globalAlpha = .35; ctx.fillStyle = dk; ell(ctx, 330, 430, 120, 150); ctx.fill(); ctx.globalAlpha = 1;
  // fuzz
  ctx.strokeStyle = '#5c3a26'; ctx.lineWidth = 3; for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 60 + (i * 37 % 100); ctx.beginPath(); const x = 256 + Math.cos(a) * r, y = 380 + Math.sin(a) * r; ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 9); ctx.stroke(); }
  ctx.restore(); B(); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
  freckles(ctx, [[180, 300, 9], [330, 290, 7], [205, 470, 8], [320, 480, 10], [150, 400, 6], [365, 400, 6]], '#4a2e1c');
  // small eyes row
  for (const [x, y] of [[190, 268], [322, 268], [222, 246], [290, 246]]) { ell(ctx, x, y, 11, 11); fillInk(ctx, '#1a1a1a', 4); ell(ctx, x - 3, y - 3, 3, 3); ctx.fillStyle = '#fff'; ctx.fill(); }
  eyes(ctx, 256, 330, 40, 128, st, { lid: bd });
  mouth(ctx, 256, 410, 90, st, {});
  // fangs
  for (const s of [-1, 1]) { path(ctx, [[256 + s * 22, 432], [256 + s * 30, 470], [256 + s * 8, 440]]); fillInk(ctx, '#3a2416', 5); }
  if (v.bow) { for (const s of [-1, 1]) { path(ctx, [[300, 220], [300 + s * 0 + 40, 190 + (s > 0 ? 0 : 60)], [300 + 40, 220 + (s > 0 ? -30 : 30)]]); } path(ctx, [[300, 222], [350, 190], [350, 254]]); fillInk(ctx, '#ff5fa8', 6); path(ctx, [[300, 222], [250, 190], [250, 254]]); fillInk(ctx, '#ff5fa8', 6); ell(ctx, 300, 222, 12, 12); fillInk(ctx, '#ff8cc0', 5); }
  if (v.lashes) { ctx.strokeStyle = INK; ctx.lineWidth = 5; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath(); const x = 256 + s * 64 + (i - 1) * 16 * s; ctx.moveTo(x, 292); ctx.lineTo(x + s * 8, 274); ctx.stroke(); } }
  if (v.blush) { blush(ctx, 175, 380, 26, .45); blush(ctx, 337, 380, 26, .45); }
}

// ---------- HORSE ----------
function horse(ctx, st, v = {}) {
  const c = v.coat || '#9a6136', dk = '#6e4024', mane = '#3b2416', sn = '#d9a982';
  // legs
  for (const x of [190, 236, 276, 322]) { path(ctx, [[x - 22, 470], [x - 22, 594], [x + 22, 594], [x + 22, 470]]); fillInk(ctx, x === 236 || x === 276 ? c : dk); path(ctx, [[x - 25, 592], [x - 25, 622], [x + 25, 622], [x + 25, 592]]); fillInk(ctx, '#2b211b', 6); }
  // body
  const B = () => path(ctx, [[256, 360], [360, 360, 395, 430, 380, 500], [370, 540, 142, 540, 132, 500], [117, 430, 152, 360, 256, 360]]);
  B(); fillInk(ctx, c);
  // neck
  path(ctx, [[200, 400], [200, 300], [312, 300], [312, 400]]); fillInk(ctx, c);
  // ears
  for (const s of [-1, 1]) { path(ctx, [[256 + s * 60, 90], [256 + s * 92, 10], [256 + s * 100, 100]]); fillInk(ctx, c); }
  // head (long face)
  const H = () => path(ctx, [[256, 70], [340, 70, 360, 140, 350, 220], [345, 270, 360, 330, 330, 360], [300, 390, 212, 390, 182, 360], [152, 330, 167, 270, 162, 220], [152, 140, 172, 70, 256, 70]]);
  H(); ctx.fillStyle = c; ctx.fill();
  ctx.save(); H(); ctx.clip(); ell(ctx, 256, 345, 100, 60); ctx.fillStyle = sn; ctx.fill();
  path(ctx, [[256, 95], [276, 200], [266, 300], [246, 300], [236, 200]]); ctx.fillStyle = '#fff6ea'; ctx.fill();
  ctx.restore(); H(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  // mane forelock
  path(ctx, [[200, 80], [250, 40], [320, 60], [300, 120], [270, 90], [240, 130], [220, 100]]); fillInk(ctx, mane, 7);
  eyes(ctx, 256, 190, 44, 150, st, { lid: c, wide: 0.92 });
  for (const s of [-1, 1]) { ell(ctx, 256 + s * 34, 330, 10, 15); ctx.fillStyle = '#3a2416'; ctx.fill(); }
  mouth(ctx, 256, 360, 80, st, { tongue: true });
  if (v.blush !== false) { blush(ctx, 170, 260, 22, .3); blush(ctx, 342, 260, 22, .3); }
  if (v.bow) { path(ctx, [[300, 80], [340, 55], [340, 105]]); fillInk(ctx, '#ff5fa8', 6); path(ctx, [[300, 80], [260, 55], [260, 105]]); fillInk(ctx, '#ff5fa8', 6); }
  if (v.bridle) { ctx.strokeStyle = '#b8322a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(170, 300); ctx.lineTo(342, 300); ctx.stroke(); }
}

// ---------- small extra cast drawn in the same ink style ----------
function fish(ctx, st, v = {}) {
  ctx.save(); ctx.translate(256, 420);
  const c = v.coat || '#f2a93b';
  path(ctx, [[-170, 0], [-90, -110, 90, -100, 150, 0], [90, 100, -90, 110, -170, 0]]); fillInk(ctx, c);
  path(ctx, [[140, 0], [230, -80], [210, 0], [230, 80]]); fillInk(ctx, c);
  eyes(ctx, -80, -20, 26, 0.01, st, { lid: c });
  ctx.restore();
}
function lion(ctx, st) {
  const c = '#e0b25a';
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; ell(ctx, 256 + Math.cos(a) * 140, 210 + Math.sin(a) * 140, 60, 60); ctx.fillStyle = '#a4612a'; ctx.fill(); }
  ell(ctx, 256, 210, 175, 175); ctx.fillStyle = '#a4612a'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  path(ctx, [[150, 600], [150, 400, 362, 400, 362, 600]]); fillInk(ctx, c);
  ell(ctx, 256, 220, 110, 115); fillInk(ctx, c);
  eyes(ctx, 256, 200, 26, 90, st, { lid: c });
  path(ctx, [[238, 248], [274, 248], [256, 266]]); fillInk(ctx, '#7a3d2a', 5);
  mouth(ctx, 256, 282, 80, st, {});
}
function cat(ctx, st) {
  const c = '#a9acb4';
  for (const s of [-1, 1]) { path(ctx, [[256 + s * 60, 170], [256 + s * 120, 70], [256 + s * 130, 200]]); fillInk(ctx, c); }
  path(ctx, [[170, 610], [160, 380, 352, 380, 342, 610]]); fillInk(ctx, c);
  ell(ctx, 256, 240, 130, 110); fillInk(ctx, c);
  ctx.strokeStyle = '#6d7078'; ctx.lineWidth = 8; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(226 + i * 30, 135); ctx.lineTo(232 + i * 22, 170); ctx.stroke(); }
  eyes(ctx, 256, 230, 30, 110, st, { lid: c, iris: '#8fd14f' });
  path(ctx, [[244, 268], [268, 268], [256, 280]]); fillInk(ctx, '#e5788c', 4);
  mouth(ctx, 256, 288, 60, st, {});
}
function human(ctx, st, v = {}) {
  const skin = v.skin || '#f2c9a0', shirt = v.shirt || '#d64242', pants = v.pants || '#3b5a8a', hair = v.hair || '#3a2416';
  path(ctx, [[200, 440], [196, 620], [244, 620], [250, 470], [262, 470], [268, 620], [316, 620], [312, 440]]); fillInk(ctx, pants);
  path(ctx, [[180, 280], [160, 450], [352, 450], [332, 280]]); fillInk(ctx, shirt);
  for (const s of [-1, 1]) { path(ctx, [[256 + s * 76, 290], [256 + s * 110, 420], [256 + s * 90, 430], [256 + s * 62, 330]]); fillInk(ctx, shirt); ell(ctx, 256 + s * 100, 432, 16, 16); fillInk(ctx, skin, 6); }
  ell(ctx, 256, 190, 92, 100); fillInk(ctx, skin);
  path(ctx, [[166, 180], [170, 90, 342, 90, 346, 180], [320, 130, 200, 130, 166, 180]]); fillInk(ctx, hair, 7);
  eyes(ctx, 256, 190, 24, 76, st, { lid: skin });
  mouth(ctx, 256, 240, 56, st, {});
  if (v.hat === 'cowboy') { path(ctx, [[140, 120], [372, 120], [330, 110], [320, 50], [192, 50], [182, 110]]); fillInk(ctx, '#9a6a36', 7); }
  if (v.hat === 'chef') { path(ctx, [[196, 110], [196, 60], [180, 20, 230, 0, 256, 20], [282, 0, 332, 20, 316, 60], [316, 110]]); fillInk(ctx, '#fff', 7); }
  if (v.hat === 'cap') { path(ctx, [[180, 120], [190, 70, 322, 70, 332, 120], [380, 125]]); fillInk(ctx, '#2a7ad6', 7); }
  if (v.beard) { path(ctx, [[180, 220], [200, 330, 312, 330, 332, 220], [300, 260, 212, 260, 180, 220]]); fillInk(ctx, '#eee', 6); }
  if (v.tie) { path(ctx, [[248, 290], [264, 290], [270, 380], [256, 400], [242, 380]]); fillInk(ctx, v.tie, 5); }
}
function deer(ctx, st) {
  const c = '#b07a48';
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 12; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(256 + s * 50, 130); ctx.lineTo(256 + s * 100, 40); ctx.lineTo(256 + s * 150, 30); ctx.moveTo(256 + s * 90, 60); ctx.lineTo(256 + s * 70, 10); ctx.stroke(); }
  for (const x of [200, 312]) { path(ctx, [[x - 18, 440], [x - 18, 620], [x + 18, 620], [x + 18, 440]]); fillInk(ctx, c); }
  ell(ctx, 256, 420, 120, 90); fillInk(ctx, c);
  ell(ctx, 256, 200, 90, 100); fillInk(ctx, c);
  eyes(ctx, 256, 190, 26, 80, st, { lid: c });
  ell(ctx, 256, 268, 18, 13); ctx.fillStyle = INK; ctx.fill();
}
function seal(ctx, st) {
  const c = '#8c939b';
  path(ctx, [[150, 610], [120, 300, 392, 300, 362, 610]]); fillInk(ctx, c);
  ell(ctx, 256, 260, 110, 100); fillInk(ctx, c);
  eyes(ctx, 256, 250, 26, 86, st, { lid: c });
  ell(ctx, 256, 300, 14, 10); ctx.fillStyle = INK; ctx.fill();
  if (st.ex === 'smug' || st.ex === 'happy') { ctx.fillStyle = '#111'; for (const s of [-1, 1]) { ell(ctx, 256 + s * 44, 250, 36, 22); ctx.fill(); } ctx.fillRect(250, 244, 12, 8); }
}
function fly(ctx, st) {
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(256 + s * 60, 300); ctx.rotate(s * (0.5 + Math.sin(st.t * 60) * 0.4)); ell(ctx, s * 70, 0, 90, 40); ctx.fillStyle = 'rgba(220,240,255,.75)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
  ell(ctx, 256, 380, 80, 110); fillInk(ctx, '#4a7a3a');
  eyes(ctx, 256, 330, 34, 90, st, { lid: '#4a7a3a', iris: '#c0392b' });
}

export const CAST = {
  shark, orca, tiger, spider, horse, fish, lion: (c, s) => tiger(c, s, { lion: true }), cat, human, deer, seal, fly,
  babyshark: (c, s) => shark(c, s, { body: '#9aa8b2' }),
  oldshark: (c, s) => shark(c, s, { body: '#6f7a70', dark: '#55604f', belly: '#d8d4c2', wrinkles: true }),
  whiteshark: (c, s) => shark(c, s, { body: '#7c8fa3', dark: '#5a6c80', belly: '#ffffff', scar: true }),
  orca_salmon: (c, s) => orca(c, s, { salmon: true }),
  orca_grandma: (c, s) => orca(c, s, { grandma: true }),
  tiger_crown: (c, s) => tiger(c, s, { crown: true }),
  spider_walk: (c, s) => spider(c, s, { walk: true }),
  spider_lady: (c, s) => spider(c, s, { body: '#8a4fa8', lashes: true, bow: true, blush: true }),
  horse_bow: (c, s) => horse(c, s, { bow: true }),
  horse_bridle: (c, s) => horse(c, s, { bridle: true }),
  horse_dark: (c, s) => horse(c, s, { coat: '#4a3a33' }),
  girl: (c, s) => human(c, s, { shirt: '#ff7fb0', hair: '#6b3a1c' }),
  man: (c, s) => human(c, s, {}),
  cowboy: (c, s) => human(c, s, { hat: 'cowboy', shirt: '#c9772e', pants: '#2e4a6e' }),
  chef: (c, s) => human(c, s, { hat: 'chef', shirt: '#ffffff', pants: '#333' }),
  elder: (c, s) => human(c, s, { beard: true, shirt: '#2c4a7c', hair: '#ddd' }),
  scientist: (c, s) => human(c, s, { shirt: '#f4f4f4', hat: 'cap', pants: '#555' }),
  president_a: (c, s) => human(c, s, { shirt: '#24314a', tie: '#2a8fd6', hair: '#888' }),
  president_b: (c, s) => human(c, s, { shirt: '#20262e', tie: '#c0392b', hair: '#b9a58e' }),
  sailor: (c, s) => human(c, s, { shirt: '#f2f2f2', pants: '#24386b', hat: 'cap' }),
};
export const ASPECT = 512 / 640;
