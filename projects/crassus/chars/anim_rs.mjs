// Render animated puppet frames for the bubble wrap short.
// usage: node anim.mjs jobs.json outdir
// job = { key: '15:s15_0', id, who, coat?, dur, fps, flash, k (px per rig unit), strokeK }
// Writes outdir/<id>/NNNN.png (tight transparent crops) + outdir/<id>/meta.json { k, fps, frames: [[ox, oy], ...] } (crop top-left in rig units).
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
const SK = '/tmp/claude-0/s/622972777355/scratchpad/rc/RicksClips_Skill_V1.1/templates/vector2d_characters/code/';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const R = await import('/home/user/everest_build/chars/rig_local.mjs');
const { ACT } = await import('./acting_rs.mjs');
const { ERAS, SCENE_ERA } = await import(pathToFileURL(SK + 'sheets/sheet_crassus.mjs').href);
let BY = {};
const setEra = key => { const era = SCENE_ERA[parseInt(key)] || 'modern'; BY = Object.fromEntries(ERAS[era].map(c => [c.name, c])); return era; };
const INKBROWN = '#3b2618';
const thin = (svg, k) => svg.replace(/stroke-width(=|:)\s*"?([0-9.]+)"?/g, (m, sep, w) => {
  const v = parseFloat(w); const nv = v <= 9 ? Math.max(1.2, v * k) : v;
  return sep === '=' ? `stroke-width="${nv.toFixed(2)}"` : `stroke-width:${nv.toFixed(2)}`; })
  .replace(/<text[^>]*>\s*HA\s*<\/text>/g, '').replaceAll('#2a1a1f', INKBROWN).replaceAll('#2A1A1F', INKBROWN);

const [, , jobsFile, outDir] = process.argv;
const jobs = JSON.parse(fs.readFileSync(jobsFile, 'utf8'));
const chars = {}; let CUR = 'modern';
function charFor(who, coat) {
  const key = who + (coat || '') + '@' + CUR;
  if (!chars[key]) { const spec = { ...(BY[who] || BY.earl) }; if (coat) spec.outfitPal = { ...(spec.outfitPal || {}), a: coat }; chars[key] = R.makeChar(spec.form, { spec }); }
  return chars[key];
}
const X0 = -2600, X1 = 2600, Y0 = -1500, Y1 = 1150, M = 26;
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 400, height: 400 } });
await pg.setContent('<html><body style="margin:0;background:transparent"></body></html>');
for (const job of jobs) {
  CUR = setEra(job.key);
  const dir = path.join(outDir, job.id); fs.mkdirSync(dir, { recursive: true });
  const CHK = process.env.CHECK ? process.env.CHECK.split(',').map(Number) : null;
  const N = CHK ? CHK.length : Math.max(1, Math.round(job.dur * job.fps)), k = job.k, meta = { k, fps: job.fps, frames: [] };
  const W = Math.ceil((X1 - X0) * k), H = Math.ceil((Y1 - Y0) * k);
  await pg.setViewportSize({ width: Math.min(W, 6000), height: Math.min(H, 6000) });
  for (let i = 0; i < N; i++) {
    const t = CHK ? CHK[i] : i / job.fps, act = ACT[job.key] || ((t, c) => ({ P: { view: '34', dir: 1, feet: [{ x: -34 }, { x: 30 }], noShadow: true, face: 'k:standard', y: 0 } }));
    let ch = charFor(job.who, job.coat);
    const res = act(t, { dur: job.dur, flash: job.flash ?? .5, ch, pts: job.pts || {}, rpm: job.rpm || 567 });
    if (res.who) ch = charFor(res.who, job.coat);
    if (res.hide) { res.P = { view: '34', dir: 1, feet: [{ x: -34 }, { x: 30 }], noShadow: true, face: 'k:standard', y: 0 }; res.back = ''; res.front = ''; }
    const P = res.P, r = R.drawPose(ch, P);
    let body = res.hide ? `<g opacity="0">${r.svg}</g>` : r.svg;
    if (res.back) {
      const x = P.x || 0, y = P.y || 0, rot = P.rot || 0, piv = P.pivot || [x, ch.hipY + y];
      const g = `<g transform="rotate(${rot},${piv[0]},${piv[1]}) translate(${x},${y})">${res.back}</g>`;
      body = res.backOrder === 'over' ? body + g : g + body;
    }
    if (res.front) body += `<g>${res.front}</g>`;   // front FX are in world rig coords
    if (res.only !== undefined) body = res.only;
    if (res.shift) body = `<g transform="translate(${res.shift[0]},${res.shift[1]})">${body}</g>`;
    if (res.hide) body = '<rect x="0" y="0" width="1" height="1" fill="none"/>';
    const svg = thin(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X0} ${Y0} ${X1 - X0} ${Y1 - Y0}"><defs>${r.defs}</defs><g id="all">${body}</g></svg>`, job.strokeK ?? 1);
    await pg.evaluate(s => { document.body.innerHTML = s; }, svg);
    const bb = await pg.evaluate(() => { const r = document.getElementById('all').getBBox(); return [r.x, r.y, r.width, r.height]; });
    const ox = Math.max(X0, bb[0] - M), oy = Math.max(Y0, bb[1] - M), ex = Math.min(X1, bb[0] + bb[2] + M), ey = Math.min(Y1, bb[1] + bb[3] + M);
    const clip = { x: Math.floor((ox - X0) * k), y: Math.floor((oy - Y0) * k) };
    clip.width = Math.ceil((ex - X0) * k) - clip.x; clip.height = Math.ceil((ey - Y0) * k) - clip.y;
    await pg.screenshot({ path: path.join(dir, String(i).padStart(4, '0') + '.png'), omitBackground: true, clip });
    meta.frames.push([X0 + clip.x / k, Y0 + clip.y / k]);
  }
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta));
  console.log('anim', job.id, N);
}
await b.close();
