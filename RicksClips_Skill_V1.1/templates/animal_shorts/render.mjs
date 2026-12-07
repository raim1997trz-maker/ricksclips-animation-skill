// Render one "So, you're a ..." short to MP4.
// usage: node render.mjs <episode dir> [--fps 30] [--from s --to s] [--stills t1,t2,...] [--out file.mp4]
// The episode dir holds beats.mjs (export default { hero, world, beats: [...] }) and voice/voice.wav + voice/lines.json.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
const ep = path.resolve(args[0]);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const fps = +opt('fps', 30);

const beats = (await import(pathToFileURL(path.join(ep, 'beats.mjs')).href)).default;
const voice = JSON.parse(fs.readFileSync(path.join(ep, 'voice', 'lines.json'), 'utf8'));
if (voice.lines.length !== beats.beats.length) { console.error(`beats ${beats.beats.length} != lines ${voice.lines.length}`); process.exit(1); }
const data = { ...beats, lines: voice.lines, duration: voice.duration };

const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (req.url === '/' || req.url === '/index.html') { res.setHeader('content-type', 'text/html'); res.end('<!doctype html><html><body style="margin:0;background:#000"><script type="module">import * as E from "/animal_shorts/engine.js"; window.E = E; window.ready = true;</script></body></html>'); return; }
  fs.readFile(p, (e, b) => { if (e) { res.statusCode = 404; res.end(); return; } res.setHeader('content-type', types[path.extname(p)] || 'application/octet-stream'); res.end(b); });
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text()); });
page.on('pageerror', e => console.error('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForFunction('window.ready === true');
await page.evaluate(d => window.E.setup(d), data);
await page.evaluate(() => document.fonts.ready);

const outDir = path.join(ep, 'out'); fs.mkdirSync(outDir, { recursive: true });
const stills = opt('stills', null);
if (stills) {
  for (const s of stills.split(',')) {
    const t = +s; const url = await page.evaluate(t => window.E.frame(t), t);
    fs.writeFileSync(path.join(outDir, `still_${t.toFixed(1)}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await browser.close(); server.close(); process.exit(0);
}

const t0 = +opt('from', 0), t1 = +opt('to', data.duration);
const outFile = path.resolve(opt('out', path.join(outDir, path.basename(ep) + '.mp4')));
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
  '-ss', String(t0), '-t', String(t1 - t0), '-i', path.join(ep, 'voice', 'voice.wav'),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
const n = Math.round((t1 - t0) * fps); const start = Date.now();
for (let f = 0; f < n; f++) {
  const url = await page.evaluate(t => window.E.frame(t), t0 + f / fps);
  const buf = Buffer.from(url.split(',')[1], 'base64');
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 300 === 0) console.log(`${path.basename(ep)} frame ${f}/${n} ${((Date.now() - start) / 1000 / (f + 1)).toFixed(3)} s/f`);
}
ff.stdin.end(); await new Promise(r => ff.on('close', r));
await browser.close(); server.close();
console.log('wrote', outFile, ((Date.now() - start) / 1000).toFixed(0), 's');
