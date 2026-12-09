import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const dir = path.dirname(new URL(import.meta.url).pathname);
const [mode, a, b, port = '8790', outDir = 'frames'] = process.argv.slice(2);
const out = path.join(dir, outDir); fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const server = http.createServer((req, res) => { const f = path.join(dir, req.url.split('?')[0]);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); res.end(d); } }); }).listen(+port);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => console.log('ERR:', e.message));
await page.goto(`http://localhost:${port}/thumb.html`);
await page.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
const FPS = 30; let list;
if (mode === 't') list = a.split(',').map(s => Math.round(+s * FPS));
else { const N = Math.round(await page.evaluate(() => window.DUR) * FPS); list = []; for (let i = +a; i < Math.min(+b, N); i++) list.push(i); }
const t0 = Date.now();
for (const i of list) { await page.evaluate(t => window.renderAt(t), i / FPS);
  await page.screenshot({ path: path.join(out, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 }); }
console.log('done', list.length, 'frames in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await browser.close(); server.close();
