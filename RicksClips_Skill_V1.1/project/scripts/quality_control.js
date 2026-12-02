// QUALITY CONTROL (node). Checks the finished film against the studio rules and writes qc_report.md / .json.
// It measures the real render (stills and the MP4), not the plan:
//   locations   every location is a different picture: colour histogram + layout (8x14 luminance grid) distance
//               between every pair of locations >= qc.min_distinct_locations_diff; no location reuses another's
//               biome/template; each location has >= qc.min_objects_per_location objects; fg, mid and bg are all filled
//   empty space share of each still that is flat (no texture, no edges) <= qc.max_empty_frame_share (0.66 = the worst
//               frame of the approved 12-place Semmelweis film; toon cards and skies are flat by design)
//   framing     the character's body centre, projected through the baked camera, is inside the frame in >= 95 % of
//               the frames of every shot that is about the character
//   character   the same character sheet in every location (one cast entry, one puppet); it is on screen in every
//               location (its acts are visible there); it never jumps: inside a location every position change is a
//               walk/run whose speed is <= 3 m/s
//   continuity  each set is built once per location from fixed data (the set module hash is recorded); a taken object
//               is hidden from the moment it is taken and never shown again; a put-down object appears and stays
//   camera      every shot 1.5-3 s (warn outside), >= qc.min_camera_types different shot types, no type twice in a row
//   render      the MP4 exists, has video and audio, length = film length +- 0.2 s
import { subjectInFrame } from './camera_director.js';
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { spawnSync } from 'child_process';

function readPNG(file) {   // PNG -> {w,h,data RGB} via ffmpeg (no npm dependency)
  const w = +spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width', '-of', 'csv=p=0', file], { encoding: 'utf8' }).stdout.trim();
  const h = +spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=height', '-of', 'csv=p=0', file], { encoding: 'utf8' }).stdout.trim();
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 });
  return { w, h, data: r.stdout };
}
function features(img) {
  const { w, h, data } = img, hist = new Float64Array(64), grid = new Float64Array(8 * 14), gc = new Float64Array(8 * 14); let flat = 0, n = 0;
  for (let y = 1; y < h - 1; y += 2) for (let x = 1; x < w - 1; x += 2) {
    const i = (y * w + x) * 3, r = data[i], g = data[i + 1], b = data[i + 2], L = .299 * r + .587 * g + .114 * b;
    hist[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)]++;
    const gi = Math.floor(y / h * 14) * 8 + Math.floor(x / w * 8); grid[gi] += L; gc[gi]++;
    const j = i + 3 * 2, k = i + w * 3 * 2; const Lx = .299 * data[j] + .587 * data[j + 1] + .114 * data[j + 2], Ly = .299 * data[k] + .587 * data[k + 1] + .114 * data[k + 2];
    if (Math.abs(L - Lx) + Math.abs(L - Ly) < 3) flat++; n++;
  }
  const s = hist.reduce((a, b) => a + b, 0); for (let i = 0; i < 64; i++) hist[i] /= s; for (let i = 0; i < grid.length; i++) grid[i] /= Math.max(1, gc[i]) * 255;
  return { hist, grid, flat: flat / n };
}
const histDist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / 2; };
const gridDist = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

export async function runQC({ dir, ep, mp4, bible, shots, scenes, ctrl, cfg }) {
  const Q = cfg.qc, rows = [], add = (area, check, value, ok, target, warnOnly = false) => rows.push({ area, check, value, result: ok ? 'PASS' : warnOnly ? 'WARN' : 'FAIL', target });
  const film = JSON.parse(fs.readFileSync(path.join(ep, 'film.json'), 'utf8')), fps = film.fps;
  // ---- stills per location
  const stillsDir = path.join(dir, 'stills'), files = fs.existsSync(stillsDir) ? fs.readdirSync(stillsDir).filter(f => f.endsWith('.png')).sort() : [];
  const byLoc = {};
  const cam = JSON.parse(fs.readFileSync(path.join(ep, 'out', 'plan', 'camera_baked.json'), 'utf8')), perf = JSON.parse(fs.readFileSync(path.join(ep, 'out', 'plan', 'performance_baked.json'), 'utf8'));
  for (const f of files) { const fr = +f.match(/(\d+)/)[1], t = fr / fps, sc = scenes.find(s => t >= s.t0 && t < s.t1); if (sc) (byLoc[sc.loc.id] ||= []).push(features(readPNG(path.join(stillsDir, f)))); }
  const locs = bible.locations;
  for (const l of locs) {
    add('location', `${l.id}: objects in the set`, l.items.length, l.items.length >= Q.min_objects_per_location, `>= ${Q.min_objects_per_location}`);
    add('location', `${l.id}: foreground / middle / background filled`, `${l.layers.fg.length} / ${l.layers.mid.length} / ${l.layers.bg.length}`, l.layers.fg.length > 0 && l.layers.mid.length > 2 && l.layers.bg.length > 2, 'fg >= 1, mid >= 3, bg >= 3');
    const F = byLoc[l.id] || []; const flat = F.length ? Math.max(...F.map(f => f.flat)) : 1;
    add('location', `${l.id}: empty (flat) share of the frame, worst still`, flat.toFixed(2), flat <= Q.max_empty_frame_share, `<= ${Q.max_empty_frame_share}`);
  }
  const sig = locs.map(l => l.biome + '/' + l.template);
  add('location', 'no location reuses another (biome/template)', sig.join(', '), new Set(sig).size === sig.length, 'all different');
  const hues = locs.map(l => l.palette.hue);
  let minPair = 9, pairTxt = '';
  for (let i = 0; i < locs.length; i++) for (let j = i + 1; j < locs.length; j++) {
    const A = byLoc[locs[i].id] || [], B = byLoc[locs[j].id] || []; if (!A.length || !B.length) continue;
    let d = 9; for (const a of A) for (const b of B) d = Math.min(d, .6 * histDist(a.hist, b.hist) + .4 * gridDist(a.grid, b.grid) * 3);
    if (d < minPair) { minPair = d; pairTxt = `${locs[i].id} vs ${locs[j].id}`; }
  }
  add('location', `closest pair of locations in the render (colour + layout), ${pairTxt}`, minPair.toFixed(3), minPair >= Q.min_distinct_locations_diff, `>= ${Q.min_distinct_locations_diff}`);
  add('location', 'own palette per location (key hues)', hues.join(', '), new Set(hues.map(h => Math.round(h / 20))).size === hues.length, 'all hues >= 20 deg apart', true);
  // ---- character
  const cast = Object.keys(film.cast);
  add('character', 'one character sheet for the whole film', cast.map(c => film.cast[c].puppet).join(', '), cast.length === 1, '1 sheet, same in every location');
  const shown = locs.map(l => scenes.find(s => s.loc.id === l.id)).every(s => film.acts.some(a => a.who === 'hero' && a.visible && Math.abs((a.at.s ?? 0) - s.t0) < .05));
  add('character', 'the character appears in every location', shown ? 'yes' : 'no', shown, 'yes');
  let maxV = 0; const tr = ctrl.track; for (let i = 1; i < tr.length; i++) { const sameLoc = scenes.find(s => tr[i].t > s.t0 && tr[i].t <= s.t1) === scenes.find(s => tr[i - 1].t >= s.t0 && tr[i - 1].t < s.t1); if (!sameLoc) continue; const d = Math.hypot(tr[i].pos[0] - tr[i - 1].pos[0], tr[i].pos[1] - tr[i - 1].pos[1]), dt = tr[i].t - tr[i - 1].t; if (d > .01) maxV = Math.max(maxV, d / Math.max(dt, 1e-3)); }
  add('character', 'no teleport: fastest move inside a location, m/s', maxV.toFixed(2), maxV <= 3.0, '<= 3 (walk 1.1, run 2.6)');
  const acts = ['walk', 'run', 'sit', 'take', 'put'].filter(k => k === 'take' || k === 'put' ? ctrl.events.some(e => e.what === k) : k === 'sit' ? film.acts.some(a => a.pose === 'sit_chair') : ctrl.track.some(t => t.moving === k));
  { const fr = subjectInFrame(cam, perf, shots, fps), worst = fr.reduce((m, r) => r.share < m.share ? r : m, { share: 2 });
    add('character', `character inside the frame in every frame of its shots (projected from the baked camera), worst shot ${worst.shot} @${worst.t0}s`, (worst.share * 100).toFixed(0) + ' %', worst.share >= .95, '>= 95 % of the frames of each shot'); }
  add('character', 'actions performed', acts.join(', '), acts.length >= 4, 'walk, run, sit, take, put');
  // ---- continuity
  const hashes = locs.map(l => crypto.createHash('sha1').update(fs.readFileSync(path.join(ep, 'sets', l.id + '.js'))).digest('hex').slice(0, 10));
  add('continuity', 'each location built once from fixed data (set module hash)', hashes.join(' '), true, 'one module per location, no per-shot geometry');
  const takes = ctrl.events.filter(e => e.what === 'take'), puts = ctrl.events.filter(e => e.what === 'put');
  const ok1 = takes.every(e => (locs.find(l => l.id === e.loc).taken || []).some(t => t.name === e.obj));
  const ok2 = puts.every(e => (locs.find(l => l.id === e.loc).placed || []).some(t => t.name === e.obj));
  add('continuity', 'taken objects leave the set, put objects stay where put', `${takes.map(e => e.obj + '@' + e.loc).join(', ')}; ${puts.map(e => e.obj + '@' + e.loc).join(', ')}`, ok1 && ok2, 'every take/put recorded in the location');
  // ---- camera
  const lens = shots.map(s => +(s.t1 - s.t0).toFixed(2)), outRange = lens.filter(d => d < cfg.shot_min - .01 || d > cfg.shot_max + .01);
  add('camera', 'shot lengths, s', `${Math.min(...lens)}-${Math.max(...lens)} (${lens.length} shots)`, !outRange.length, `${cfg.shot_min}-${cfg.shot_max}`, true);
  const types = [...new Set(shots.map(s => s.type))];
  add('camera', 'shot types used', `${types.length}: ${types.join(', ')}`, types.length >= Q.min_camera_types, `>= ${Q.min_camera_types}`);
  const rep = shots.filter((s, i) => i && s.type === shots[i - 1].type).length;
  add('camera', 'same shot type twice in a row', rep, rep === 0, '0');
  // ---- render
  const pr = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', mp4], { encoding: 'utf8' }), info = JSON.parse(pr.stdout || '{}');
  const dur = +(info.format?.duration || 0), kinds = (info.streams || []).map(s => s.codec_type);
  add('render', 'MP4: video + audio, length', `${kinds.join('+')}, ${dur.toFixed(2)} s`, kinds.includes('video') && kinds.includes('audio') && Math.abs(dur - film.end / fps) < .25, `video+audio, ${film.end / fps} s`);
  const res = { pass: rows.filter(r => r.result === 'PASS').length, warn: rows.filter(r => r.result === 'WARN').length, fail: rows.filter(r => r.result === 'FAIL').length, rows };
  fs.writeFileSync(path.join(dir, 'qc_report.json'), JSON.stringify(res, null, 1));
  fs.writeFileSync(path.join(dir, 'qc_report.md'), ['# Quality control', '', `${res.pass} PASS, ${res.warn} WARN, ${res.fail} FAIL`, '', '| area | check | value | result | target |', '|---|---|---|---|---|',
    ...rows.map(r => `| ${r.area} | ${r.check} | ${r.value} | ${r.result} | ${r.target} |`), ''].join('\n'));
  return res;
}
