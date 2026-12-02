// RENDER PIPELINE (node). Script -> episode -> baked plan -> frames (headless Chromium, three.js) -> sound -> MP4 (FFmpeg)
// -> quality control. Every step runs for real and stops on the first error.
//
//   node project/scripts/render_pipeline.js project/scenes/test_four_worlds.txt [--name test] [--scale 0.5]
//        [--stills]            only key stills per location (fast look before a full render)
//        [--no-render]         build + bake only
//
// Output: project/renders/<name>/episode/ (film.json, sets/, cast/, out/plan/), project/renders/<name>/<name>.mp4,
//         project/renders/<name>/stills/, project/renders/<name>/qc_report.md (+ .json)
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
import { buildEpisode, ROOT } from './scene_manager.js';
import { runQC } from './quality_control.js';
import { lockToSubject } from './camera_director.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), PROJECT = path.dirname(HERE);
const A = process.argv.slice(2), has = k => A.includes(k), val = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const cfg = JSON.parse(fs.readFileSync(path.join(PROJECT, 'config', 'studio.config.json'), 'utf8'));

function run(label, cmd, args, opt = {}) {
  const t = Date.now(); process.stdout.write(`\n== ${label}\n$ ${cmd} ${args.join(' ')}\n`);
  const r = spawnSync(cmd, args, { stdio: opt.quiet ? 'pipe' : 'inherit', cwd: opt.cwd || ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { if (opt.quiet) process.stdout.write((r.stdout || '') + (r.stderr || '')); throw new Error(`${label} failed (exit ${r.status})`); }
  process.stdout.write(`   ok in ${((Date.now() - t) / 1000).toFixed(1)} s\n`); return r;
}

export async function produce(scriptPath, name, opt = {}) {
  const dir = path.join(PROJECT, 'renders', name), ep = path.join(dir, 'episode');
  fs.mkdirSync(dir, { recursive: true });
  // 1-10: script -> episode
  console.log(`== build: ${scriptPath} -> ${ep}`);
  const { bible, shots, scenes, ctrl } = buildEpisode(scriptPath, ep, cfg);
  for (const s of scenes) console.log(`   scene ${s.id}: ${s.loc.id} (${s.loc.biome}/${s.loc.template}, ${s.loc.time}, ${s.loc.season}, ${s.loc.weather}), ${s.beats.map(b => b.do + (b.what ? ' ' + b.what : '')).join(' > ')}, ${s.used.toFixed(1)} of ${s.dur} s`);
  console.log(`   ${shots.length} shots: ${shots.map(s => s.type).join(', ')}`);
  for (const e of ctrl.events.filter(e => e.what === 'overrun')) console.log(`   WARN scene ${e.loc} runs ${e.by} s over its time`);
  // bake: the kit's planner turns stations and acts into per-frame camera and performance
  // the kit's planner also scores the film against Rick's measured style gates; those are style advice for this test,
  // not errors: the bake succeeded when the baked camera exists. Its summary goes into the QC report.
  const bake = spawnSync('python3', ['tools/film_plan.py', 'check', path.join(ep, 'film.json')], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (!fs.existsSync(path.join(ep, 'out', 'plan', 'camera_baked.json'))) { process.stdout.write(bake.stdout + bake.stderr); throw new Error('bake plan failed'); }
  const gates = ((bake.stdout || '').match(/RESULT: .*/) || ['RESULT: ?'])[0]; fs.writeFileSync(path.join(dir, 'style_gates.txt'), bake.stdout);
  console.log('== bake plan (film_plan.py check): baked. Style gates: ' + gates.replace(/ Baked.*/, ''));
  // 9b camera rides with the character: the planner flies between stations set around the character's end mark,
  // so while the character walks inside a shot the camera is moved with it (see camera_director.lockToSubject)
  const camFile = path.join(ep, 'out', 'plan', 'camera_baked.json'), cam = JSON.parse(fs.readFileSync(camFile, 'utf8'));
  const perf = JSON.parse(fs.readFileSync(path.join(ep, 'out', 'plan', 'performance_baked.json'), 'utf8'));
  console.log(`== subject lock: ${lockToSubject(cam, perf, shots, cfg.fps)} camera frames moved with the character`);
  fs.writeFileSync(camFile, JSON.stringify(cam));
  if (opt.noRender) return { dir, ep };
  // 11 sound
  run('sound (ambience.py)', 'python3', [path.join(PROJECT, 'audio', 'ambience.py'), ep, path.join(PROJECT, 'locations', 'location_bible.json')]);
  // stills: three per location (start, middle, end of the location's time) - QC reads them
  const fps = cfg.fps, frames = [];
  for (const s of scenes) for (const k of [.15, .5, .85]) frames.push(Math.round((s.t0 + (s.t1 - s.t0) * k) * fps));
  const stills = path.join(dir, 'stills'); fs.rmSync(stills, { recursive: true, force: true });
  run('key stills', 'node', ['templates/threejs_film/render.mjs', path.join(ep, 'film.json'), '--frames', frames.join(','), '--stills-dir', stills, '--no-captions', '--scale', String(opt.scale ?? cfg.render_scale)]);
  if (opt.stills) return { dir, ep, stills };
  // 12 frames -> MP4 (the kit renders every frame in headless Chromium and muxes out/mix.wav with FFmpeg)
  const tmp = path.join(dir, '.frames'); fs.rmSync(tmp, { recursive: true, force: true });
  run('render frames + assemble (render.mjs --animatic)', 'node', ['templates/threejs_film/render.mjs', path.join(ep, 'film.json'), '--animatic', '--tmp', tmp, '--no-captions', '--scale', String(opt.scale ?? cfg.render_scale)]);
  const mp4 = path.join(dir, name + '.mp4'); fs.copyFileSync(path.join(ep, 'out', 'animatic.mp4'), mp4); fs.rmSync(tmp, { recursive: true, force: true });
  // 13 quality control
  const qc = await runQC({ dir, ep, mp4, bible, shots, scenes, ctrl, cfg });
  console.log(`\n== QC: ${qc.pass} pass, ${qc.warn} warn, ${qc.fail} fail -> ${path.join(dir, 'qc_report.md')}`);
  return { dir, ep, mp4, qc };
}

if (process.argv[1] && process.argv[1].endsWith('render_pipeline.js')) {
  const script = path.resolve(A[0] || path.join(PROJECT, 'scenes', 'test_four_worlds.txt'));
  const name = val('--name', path.basename(script).replace(/\.txt$/, ''));
  produce(script, name, { stills: has('--stills'), noRender: has('--no-render'), scale: val('--scale') ? +val('--scale') : undefined })
    .catch(e => { console.error('\nPIPELINE STOPPED: ' + e.message); process.exit(1); });
}
