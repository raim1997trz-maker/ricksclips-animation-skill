import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http';
import fs from 'fs';
import path from 'path';

const dir = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(dir, 'frames');
fs.mkdirSync(out, { recursive: true });
const server = http.createServer((req, res) => {
  const f = path.join(dir, req.url.split('?')[0] === '/' ? 'index.html' : req.url.split('?')[0]);
  const type = f.endsWith('.js') ? 'text/javascript' : 'text/html';
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); } else { res.writeHead(200, { 'Content-Type': type }); res.end(d); } });
}).listen(8765);

const only = process.argv.slice(2).map(Number);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', m => console.log('page:', m.text()));
page.on('pageerror', e => console.log('ERR:', e.message));
await page.goto('http://localhost:8765/');
await page.waitForFunction(() => window.ready === true);
const FPS = 30; const N = Math.round(await page.evaluate(() => window.DUR || 10) * FPS);
const list = only.length ? only.map(s => Math.round(s * FPS)) : [...Array(N).keys()];
for (const i of list) {
  await page.evaluate(t => window.renderAt(t), i / FPS);
  await page.screenshot({ path: path.join(out, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 93 });
  if (i % 30 === 0) console.log('frame', i);
}
await browser.close();
server.close();
