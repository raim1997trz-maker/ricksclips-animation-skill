import fs from 'fs'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const SK = '/tmp/claude-0/s/622972777355/scratchpad/rc/RicksClips_Skill_V1.1/templates/vector2d_characters/code/';
const require = createRequire(import.meta.url); const { chromium } = require('/opt/node-tools/node_modules/playwright');
const R = await import('/home/user/everest_build/chars/rig_local.mjs');
const { CAST } = await import(pathToFileURL(SK + 'sheets/sheet_barclay.mjs').href);
let body = '', defs = '';
CAST.forEach((c, i) => { const ch = R.makeChar(c.form, { spec: c }); const P = { view: i % 2 ? '34' : 'front', dir: 1, feet: [{ x: -36 }, { x: 34 }], noShadow: true };
  P.y = R.reachDrop(ch, P); const r = R.drawPose(ch, P); defs += r.defs;
  body += `<g transform="translate(${300 + i * 560},80)">${r.svg}<text x="0" y="1110" text-anchor="middle" font-size="44" font-family="Arial">${c.name}</text></g>`; });
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 300, height: 620 } });
for (const [i, c] of CAST.entries()) { const ch = R.makeChar(c.form, { spec: c }); const P = { view: i % 2 ? '34' : 'front', dir: 1, feet: [{ x: -36 }, { x: 34 }], noShadow: true };
  P.y = R.reachDrop(ch, P); const r = R.drawPose(ch, P);
  const sv = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="620" viewBox="-300 -560 600 1720"><rect x="-300" y="-560" width="600" height="1720" fill="#f4efe4"/><defs>${r.defs}</defs>${r.svg}<text x="0" y="1110" text-anchor="middle" font-size="44" font-family="Arial">${c.name}</text></svg>`;
  await pg.setContent(`<html><body style="margin:0">${sv}</body></html>`); await pg.screenshot({ path: process.argv[2].replace('.png', '_' + i + '.png') }); }
await b.close(); process.exit(0);
