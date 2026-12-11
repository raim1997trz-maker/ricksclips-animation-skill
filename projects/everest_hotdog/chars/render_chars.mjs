// Render RicksClips-style character PNGs (transparent) for the Everest short.
// usage: node render_chars.mjs jobs.json outdir
// job = { id, who, face?, view: 'front'|'34'|'side'|'back', dir: 1|-1, pose: 'down'|'grill'|..., prop?: 'cash'|... }
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const SK = '../../../RicksClips_Skill_V1.1/templates/vector2d_characters/code/';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const { buildChar, INK, fillPts, poly, rect, circ, pole, fist, P, L, f1 } = await import(pathToFileURL(SK + 'castkit.mjs').href);
const { drawCharacter } = await import(pathToFileURL(SK + 'char2d.mjs').href);
const { CAST } = await import(pathToFileURL(SK + 'sheets/sheet_everest.mjs').href);

const BYNAME = Object.fromEntries(CAST.map(c => [c.name, c]));
const SAUS = '#c8553f', PALE = '#f2b8ad', BUN = '#e9b469', MUST = '#f2c230', ICE = '#bfe6ff';

// ---- held props (RicksClips: ink outlines, flat colour + one light-left highlight)
const hotdogSvg = (x, y, s = 1, ang = 0, { frozen = false, pale = false, bun = true } = {}) => {
  const c = frozen ? ICE : pale ? PALE : SAUS;
  return `<g transform="translate(${f1(x)},${f1(y)}) rotate(${ang}) scale(${s})">` +
    (bun ? `<path d="M-70,-4 Q0,30 70,-4 L64,16 Q0,44 -64,16 Z" fill="${BUN}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` : '') +
    `<rect x="-84" y="-22" width="168" height="30" rx="15" fill="${c}" stroke="${INK}" stroke-width="6"/>` +
    `<path d="M-70,-14 L64,-14" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>` +
    (!frozen && !pale && bun ? `<path d="M-60,-7 q10,-9 20,0 t20,0 t20,0 t20,0 t20,0 t20,0" fill="none" stroke="${MUST}" stroke-width="6" stroke-linecap="round"/>` : '') +
    (frozen ? [-60, -30, 0, 30, 60].map(px => `<path d="M${px - 6},8 L${px + 6},8 L${px},34 Z" fill="${ICE}" stroke="${INK}" stroke-width="3"/>`).join('') : '') +
    `</g>`;
};
const PROPS = {
  cash: B => { const [hx, hy] = B.hand; return [0, 1, 2].map(k => `<rect x="${f1(hx - 10 + k * 7)}" y="${f1(hy - 64 - k * 7)}" width="96" height="52" rx="5" fill="#9fd39a" stroke="${INK}" stroke-width="5" transform="rotate(-12 ${hx} ${hy})"/>`).join('') +
    [0, 1, 2, 3].map(k => `<path d="M${f1(hx + k * 22)},${f1(hy - 14)} l8,0 l-4,24 Z" fill="${ICE}" stroke="${INK}" stroke-width="2.5"/>`).join(''); },
  ketchup: B => { const [hx, hy] = B.hand; return `<rect x="${hx - 20}" y="${hy - 96}" width="40" height="104" rx="14" fill="#d8473c" stroke="${INK}" stroke-width="6"/><rect x="${hx - 9}" y="${hy - 122}" width="18" height="30" rx="4" fill="#f3efe6" stroke="${INK}" stroke-width="5"/><path d="M${hx - 10},${hy - 84} L${hx - 10},${hy - 20}" stroke="#fff" stroke-opacity=".5" stroke-width="6" stroke-linecap="round"/>`; },
  frozen_dog: B => { const [hx, hy] = B.hand; return hotdogSvg(hx + 70, hy - 20, 1, -30, { frozen: true, bun: false }); },
  hotdog_mouth: B => hotdogSvg(B.cx + 6, B.hy + B.R * .52, 1.05, 4),
  floppy: B => { const [hx, hy] = B.hand, tx = hx + 70, ty = hy - 140;
    return pole(hx, hy, tx, ty, '#b9bec9', 9) + pole(hx + 12, hy + 4, tx + 14, ty + 6, '#a3a9b5', 9) +
      `<path d="M${tx - 70},${ty + 120} Q${tx - 30},${ty - 6} ${tx + 6},${ty} Q${tx + 44},${ty - 4} ${tx + 80},${ty + 120}" fill="none" stroke="${INK}" stroke-width="36" stroke-linecap="round"/>` +
      `<path d="M${tx - 70},${ty + 120} Q${tx - 30},${ty - 6} ${tx + 6},${ty} Q${tx + 44},${ty - 4} ${tx + 80},${ty + 120}" fill="none" stroke="${PALE}" stroke-width="25" stroke-linecap="round"/>`; },
  oxygen: B => { const [hx, hy] = B.hand; return `<rect x="${hx - 26}" y="${hy - 150}" width="52" height="170" rx="24" fill="#f08a2c" stroke="${INK}" stroke-width="6"/><rect x="${hx - 10}" y="${hy - 176}" width="20" height="30" rx="4" fill="#b9bec9" stroke="${INK}" stroke-width="5"/><path d="M${hx - 12},${hy - 130} L${hx - 12},${hy - 10}" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/>`; },
  bag: B => { const x = B.cx, y = B.top - 40;   // sack of buns on the back (drawn behind the body)
    return `<path d="M${x - 150},${y + 250} Q${x - 175},${y + 40} ${x - 70},${y - 40} Q${x + 10},${y - 80} ${x + 90},${y - 40} Q${x + 190},${y + 40} ${x + 160},${y + 250} Q${x},${y + 290} ${x - 150},${y + 250} Z" fill="#d9bf8c" stroke="${INK}" stroke-width="7"/>` +
      `<text x="${x + 5}" y="${y + 120}" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="64" fill="#7a4a22">BUNS</text>` +
      `<path d="M${x - 120},${y + 40} Q${x - 120},${y - 10} ${x - 70},${y - 30}" stroke="#fff" stroke-opacity=".4" stroke-width="10" fill="none" stroke-linecap="round"/>`; },
  tag_day11: B => { const x = B.cx + 70, y = B.top + 120; return `<rect x="${x}" y="${y}" width="120" height="54" rx="6" fill="#fff" stroke="${INK}" stroke-width="4" transform="rotate(8 ${x} ${y})"/><text x="${x + 60}" y="${y + 38}" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="30" fill="${INK}" transform="rotate(8 ${x} ${y})">DAY 11</text>`; },
};

// ---- arm poses: hand targets relative to the body (B.cx, B.top = torso top, B.bot = torso bottom)
const POSES = {
  down: null,
  grill: B => [B.arm(-1, B.cx - 70, B.bot - 30, 14), B.arm(1, B.cx + 190, B.top + 120, -30)],
  give: B => [B.arm(-1, B.cx - 70, B.bot - 30, 14), B.arm(1, B.cx + 200, B.top + 110, -20)],
  take: B => [B.arm(-1, B.cx - 70, B.bot - 30, 14), B.arm(1, B.cx + 190, B.top + 120, -20)],
  shrug: B => [B.arm(-1, B.cx - 235, B.top + 30, -30), B.arm(1, B.cx + 235, B.top + 30, 30)],
  hat: B => [B.arm(-1, B.cx - 70, B.bot - 30, 14), B.arm(1, B.cx + 60, B.hy - B.R * .9, 60)],
  slap: B => [B.arm(-1, B.cx - 70, B.bot - 30, 14), B.arm(1, B.cx + 230, B.top - 20, -40)],
  point: B => [B.arm(-1, B.cx - 220, B.top - 120, 30), B.arm(1, B.cx + 70, B.bot - 30, -14)],
  tongs: B => [B.arm(-1, B.cx - 70, B.bot - 30, 14), B.arm(1, B.cx + 150, B.top + 60, -30)],
  cross: B => [B.arm(-1, B.cx + 55, B.top + 150, 50), B.arm(1, B.cx - 55, B.top + 140, -50)],
  oxygen: B => [B.arm(-1, B.cx - 70, B.bot - 30, 14), B.arm(1, B.cx + 170, B.top + 140, -20)],
  flail: B => [B.arm(-1, B.cx - 200, B.top - 140, -40), B.arm(1, B.cx + 210, B.top - 100, 40)],
};

function specFor(job) {
  const base = BYNAME[job.who];
  if (!base) throw new Error('no cast ' + job.who);
  const s = { ...base };
  if (job.face) s.face = job.face;
  if (job.coat) s.outfitPal = { ...(s.outfitPal || {}), a: job.coat };
  const pose = POSES[job.pose || 'down'];
  if (pose) s.arms = B => { const a = pose(B); return { front: a }; };
  const prop = job.prop && PROPS[job.prop];
  const after = job.prop2 && PROPS[job.prop2];
  const OVER = new Set(['hotdog_mouth']);
  if (prop && OVER.has(job.prop)) { s.over = B => [prop({ ...B, hand: B.hdR })]; }
  else if (prop || after) s.props = B => {
    const hand = (pose ? pose(B)[1].hand : B.hdR);
    return [prop ? prop({ ...B, hand }) : '', after ? after({ ...B, hand }) : ''];
  };
  if (job.back) { if ((job.view || 'front') === 'back') s.backOver = B => [PROPS[job.back](B)]; else s.behind = B => [PROPS[job.back](B)]; }
  return s;
}

const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3];
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1300 }, deviceScaleFactor: 3 });
const meta = {};
const INKBROWN = '#3b2618';
// thin outlines (style anchor): scale only contour strokes (<= 9 units), keep stick limbs; ink -> dark brown
const thin = (svg, k) => svg.replace(/stroke-width(=|:)\s*"?([0-9.]+)"?/g, (m, sep, w) => {
  const v = parseFloat(w); const nv = v <= 9 ? Math.max(1.2, v * k) : v;
  return sep === '=' ? `stroke-width="${nv.toFixed(2)}"` : `stroke-width:${nv.toFixed(2)}`; })
  .replace(/<text[^>]*>\s*HA\s*<\/text>/g, '').replaceAll('#2a1a1f', INKBROWN).replaceAll('#2A1A1F', INKBROWN);
const todo = [];
for (const job of jobs) { todo.push(job); if (job.prop && job.np !== false) todo.push({ ...job, id: job.id + '_np', prop: null, prop2: null }); }
// sausage 'characters' in the pot (RicksClips ink style: flat fill, one highlight, dark-brown outline, meme-simple face)
function sausageSvg(v) {
  const x = 500, y = 560, I = '#2a1a1f';
  let o = `<rect x="${x - 95}" y="${y - 330}" width="190" height="560" rx="95" fill="${SAUS}" stroke="${I}" stroke-width="9"/>` +
    `<path d="M${x - 55},${y - 260} L${x - 55},${y + 120}" stroke="#fff" stroke-opacity=".4" stroke-width="16" stroke-linecap="round"/>`;
  const ey = y - 170;
  if (v === 'cucumber') {
    o += [-1, 1].map(s => `<circle cx="${x + s * 42}" cy="${ey}" r="40" fill="#9fd36b" stroke="${I}" stroke-width="7"/><circle cx="${x + s * 42}" cy="${ey}" r="28" fill="#d9f2b0"/>` +
      [0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(x + s * 42 + 16 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(ey + 16 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="3.5" fill="#6a9c3a"/>`).join('')).join('');
    o += `<path d="M${x - 34},${ey + 80} Q${x},${ey + 108} ${x + 34},${ey + 80}" fill="none" stroke="${I}" stroke-width="8" stroke-linecap="round"/>`;
  } else {
    o += [-1, 1].map(s => `<path d="M${x + s * 42 - 22},${ey} Q${x + s * 42},${ey + 16} ${x + s * 42 + 22},${ey}" fill="none" stroke="${I}" stroke-width="8" stroke-linecap="round"/>`).join('');
    o += `<path d="M${x - 30},${ey + 70} Q${x},${ey + 96} ${x + 30},${ey + 70}" fill="none" stroke="${I}" stroke-width="8" stroke-linecap="round"/>`;
    o += `<ellipse cx="${x - 70}" cy="${ey + 45}" rx="22" ry="12" fill="#e98a7a" opacity=".8"/><ellipse cx="${x + 70}" cy="${ey + 45}" rx="22" ry="12" fill="#e98a7a" opacity=".8"/>`;
    // spa towel wrapped on the head
    o += `<path d="M${x - 105},${y - 255} Q${x - 110},${y - 380} ${x},${y - 395} Q${x + 110},${y - 380} ${x + 105},${y - 255} Q${x},${y - 290} ${x - 105},${y - 255} Z" fill="#cfe8ff" stroke="${I}" stroke-width="8" stroke-linejoin="round"/>` +
      `<path d="M${x - 70},${y - 300} Q${x},${y - 325} ${x + 70},${y - 300}" fill="none" stroke="#9cc4e8" stroke-width="8" stroke-linecap="round"/>`;
  }
  return o;
}
for (const job of todo) {
  if (job.kind === 'sausage') {
    const svg = thin(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1300" viewBox="0 -200 1000 1300">${sausageSvg(job.variant)}</svg>`, job.strokeK ?? 1);
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    const file = path.join(out, job.id + '.png');
    await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: 1000, height: 1300 } });
    meta[job.id] = { file, scale: 3, yoff: 200, ground: 790, cx: 500, headY: 390, headR: 95, torsoTop: 230, torsoBot: 790 };
    continue;
  }
  const spec = specFor(job);
  const S = buildChar(spec, 500);
  S.view = job.view || 'front'; S.dir = job.dir || 1;
  if (job.bodyOnly) S.noLegs = false;
  const r = drawCharacter(S);
  // drop the rig's own grey foot shadow: the relight pass makes shadows that match the scene light
  const body = r.body.replace(/<ellipse cx="[^"]*" cy="[^"]*" rx="(80|105)" ry="16" fill="#2a1a1f" opacity="\.18"\/>/, '');
  const svg = thin(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1300" viewBox="0 -200 1000 1300"><defs>${r.defs}</defs>${body}</svg>`, job.strokeK ?? 1);
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const file = path.join(out, job.id + '.png');
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: 1000, height: 1300 } });
  const K = S.headK ?? 1.5, top = S.bodyTop ?? 333;
  meta[job.id] = { file, scale: 3, yoff: 200, ground: S.ground ?? 900, cx: 500, headY: top - 100 * K * .78, headR: 100 * K, torsoTop: top, torsoBot: S.bodyBot ?? 640 };
}
await browser.close();
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 1));
console.log('rendered', jobs.length);
