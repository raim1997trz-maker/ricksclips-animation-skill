// SCENE MANAGER (node). The production line from a script to a renderable episode:
//   1 read the script  2 split it into scenes  3 decide the locations  4 write the Location Bible
//   5 list the objects each location needs  6 write one set module per location (built by environment_builder.js)
//   7 place the character  8 animate it (character_controller.js)  9 plan the camera (camera_director.js)
//   10 light (per location, from the bible) -> film.json, sets/, cast/ in scenes/<name>/
// render_pipeline.js does 11-12 (render, assemble) and quality_control.js does 13.
//
// Script format (plain text):
//   TITLE: Four Worlds
//   CHARACTER: hero = {"form":"standard","outfit":"explorer",...}        (or a file in characters/)
//   SCENE forest 7.5: Autumn morning in a forest by a river. She walks along the path, looks around, finds an old map ...
// The words of each scene decide the place (location_generator.js) and the beats (BEAT_WORDS below), in reading order.

import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { generateBible, bibleMarkdown, HELD } from './location_generator.js';
import { CharacterController } from './character_controller.js';
import { planShots, shotToTake } from './camera_director.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), PROJECT = path.dirname(HERE);
export const ROOT = path.dirname(PROJECT);                       // RicksClips_Skill_V1.1

// verb phrases -> beats, matched in reading order. {X} = a story object named in the scene
const BEAT_WORDS = [
  [/\b(runs?|rushes|hurries) (in|into|inside|through|out)/i, () => ({ do: 'run_in' })],
  [/\b(walks?|wanders|steps|strolls|comes?|enters?)\b(?! (out|away))/i, () => ({ do: 'enter' })],
  [/\blooks? around\b/i, () => ({ do: 'look_around', face: 'curious' })],
  [/\b(finds?|sees?|spots?|notices?|discovers?)\b/i, () => ({ do: 'react', face: 'surprise' })],
  [/\b(picks? up|takes?|grabs?|collects?)\b/i, x => ({ do: 'pick_up', what: x })],
  [/\b(puts?|places?|sets?) (it|the|a|down)\b/i, x => ({ do: 'put_down', what: x })],
  [/\b(sits?|sat) (down|on|at)\b/i, () => ({ do: 'sit' })],
  [/\b(examines?|studies|inspects?|checks?|looks? (at|into|through))\b/i, () => ({ do: 'inspect', face: 'curious' })],
  [/\b(stands? up|gets? up)\b/i, () => ({ do: 'stand_up' })],
  [/\b(celebrates?|cheers?|jumps? for joy|punches the air)\b/i, () => ({ do: 'celebrate', face: 'happy' })],
  [/\b(leaves?|walks? (out|away|off)|exits?)\b/i, () => ({ do: 'exit' })],
];
const FEEL = [['happy', /\b(happy|smiles?|delighted|glad|joy)\b/i], ['fear', /\b(scared|afraid|nervous)\b/i], ['surprise', /\b(amazed|surprised|astonished)\b/i], ['proud', /\bproud\b/i], ['curious', /\b(curious|wonders?)\b/i]];
const PROP_NAMES = { map: /\bmap\b/i, sample_jar: /\b(sample|jar|crystal shard|specimen)\b/i, flashlight: /\bflashlight\b/i, notebook: /\bnotebook\b/i, phone: /\bphone\b/i, coffee_cup: /\b(coffee|cup)\b/i };

export function parseScript(text) {
  const out = { title: 'Untitled', characters: {}, scenes: [] };
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line || line.startsWith('#')) continue;
    let m;
    if ((m = /^TITLE:\s*(.+)$/i.exec(line))) out.title = m[1];
    else if ((m = /^CHARACTER:\s*(\w+)\s*=\s*(.+)$/i.exec(line))) out.characters[m[1]] = m[2].trim();
    else if ((m = /^SCENE\s+(\w+)\s+([\d.]+)\s*:\s*(.+)$/i.exec(line))) out.scenes.push({ id: m[1], dur: +m[2], text: m[3] });
    else if (out.scenes.length) out.scenes[out.scenes.length - 1].text += ' ' + line;
  }
  return out;
}

/** the beats of one scene, in the order the text says them */
export function beatsOf(text) {
  const found = [];
  for (const [re, mk] of BEAT_WORDS) { const g = new RegExp(re.source, 'gi'); let m; while ((m = g.exec(text))) found.push({ i: m.index, mk, end: m.index + m[0].length }); }
  found.sort((a, b) => a.i - b.i);
  const beats = [];
  for (const f of found) {
    const rest = text.slice(f.end, f.end + 60), x = Object.entries(PROP_NAMES).find(([, re]) => re.test(rest))?.[0] || Object.entries(PROP_NAMES).find(([, re]) => re.test(text))?.[0];
    const b = f.mk(x); if ((b.do === 'pick_up' || b.do === 'put_down') && !b.what) continue;
    if (b.do === 'enter' && beats.some(q => q.do === 'enter' || q.do === 'run_in')) continue;
    if (b.do === 'run_in' && beats.some(q => q.do === 'enter' || q.do === 'run_in')) continue;
    const sentence = text.slice(Math.max(0, text.lastIndexOf('.', f.i) + 1), text.indexOf('.', f.i) + 1 || text.length);
    const feel = FEEL.find(([, re]) => re.test(sentence)); if (feel && !b.face) b.face = feel[0];
    beats.push(b);
  }
  // "walks out of the cafe onto the street" as the first move = arriving in THIS place, not leaving it
  const firstMove = beats.find(q => ['enter', 'run_in', 'exit'].includes(q.do)); if (firstMove && firstMove.do === 'exit' && beats.indexOf(firstMove) === beats.findIndex(q => q.do !== 'look_around')) firstMove.do = 'enter';
  if (!beats.length || !['enter', 'run_in'].includes(beats[0].do)) beats.unshift({ do: 'enter' });
  for (let i = beats.length - 1; i > 0; i--) if (beats[i].do === 'enter' && beats.slice(0, i).some(q => q.do === 'enter' || q.do === 'run_in')) beats.splice(i, 1);
  return beats;
}

export function buildEpisode(scriptPath, outDir, cfg) {
  const script = parseScript(fs.readFileSync(scriptPath, 'utf8'));
  // 1-2 scenes with their time
  let t = 0; const scenes = script.scenes.map(s => { const sc = { ...s, t0: t, t1: t + s.dur }; t += s.dur; return sc; });
  const end = t;
  // 3-5 locations: the bible
  const bible = generateBible(scenes, cfg);
  // 7-8 character
  const heroSpec = JSON.parse(fs.readFileSync(path.join(PROJECT, 'characters', (script.characters.hero || 'hero') .replace(/\.json$/, '') + '.json'), 'utf8'));
  const ctrl = new CharacterController('hero', HELD);
  scenes.forEach((sc, i) => { sc.beats = beatsOf(sc.text); const loc = bible.locations[i]; sc.loc = loc; const r = ctrl.fitScene(loc, sc.beats, sc.t0, sc.t1); sc.used = r.end - sc.t0; });
  // 9 camera
  const takes = [], shots = []; let prevType = null;
  const usage = {};
  scenes.forEach(sc => { const sh = planShots({ ...sc, prevType, usage }, sc.loc, ctrl, cfg); for (const x of sh) usage[x.type] = (usage[x.type] || 0) + 1; prevType = sh[sh.length - 1].type; for (const s of sh) { takes.push(shotToTake(s, sc.loc, ctrl, sc.loc.id, takes.length)); shots.push(s); } });
  // 10 light + places
  const PRESET = { dawn: 'morning', morning: 'morning', noon: 'day', sunset: 'golden', evening: 'evening', night: 'night', cave: 'night', lab: 'lab', room: 'interior' };
  const places = {};
  for (const l of bible.locations) places[l.id] = { set: l.id, light: PRESET[l.light.preset] || 'day', light_over: l.light.over, backdrop: l.biome === 'lab' ? 7 : l.biome === 'cave' ? 8 : 25 };
  // write the episode
  fs.rmSync(outDir, { recursive: true, force: true });
  for (const d of ['sets/lib', 'cast/sheets', 'voice', 'out']) fs.mkdirSync(path.join(outDir, d), { recursive: true });
  for (const l of bible.locations) {
    const spec = { id: l.id, seed: l.seed, items: l.items, weather: l.weather_fx, fog: l.fog, clouds: l.clouds, taken: l.taken, placed: l.placed, anchors: { mark: [...l.marks.mark, 1.0], surface: [...l.marks.surface.at, l.marks.surface.z] } };
    fs.writeFileSync(path.join(outDir, 'sets', l.id + '.js'), `// ${l.title}: ${l.biome} / ${l.template}, ${l.time}, ${l.season}, ${l.weather}. GENERATED by project/scripts/scene_manager.js from the Location Bible.\n` +
      `import { buildEnvironment } from './lib/environment_builder.js';\nexport const spec = ${JSON.stringify(spec)};\nexport function build(THREE, scene, film, ctx) { return buildEnvironment(THREE, scene, film, ctx, spec); }\n`);
  }
  for (const [src, dst] of [['scripts/environment_builder.js', 'environment_builder.js'], ['scripts/prop_generator.js', 'prop_generator.js'], ['materials/materials.js', 'materials.js']])
    fs.copyFileSync(path.join(PROJECT, src), path.join(outDir, 'sets/lib', dst));
  fs.writeFileSync(path.join(outDir, 'cast/sheets/studio_cast.mjs'),
    `// GENERATED from project/characters/${heroSpec.name || 'hero'}.json - one look for the whole film.\nimport { wear } from '../head_wear.mjs';\nimport { withFace } from '../face_gear.mjs';\nimport { HAIR_STYLES } from '../hair_lib.mjs';\n` +
    `const dress = s => { const g = s.gear; if (!g) return s; let o = { ...s }; delete o.gear;\n  if (g.hat || g.pieces) o = wear(o, o.hair && HAIR_STYLES[o.hair] ? o.hair : (o.form === 'lady' ? 'lowBun' : 'sidePart'), { hat: g.hat, hatCol: g.hatCol, pieces: g.pieces || [] });\n  if (g.acc || g.stache || g.beard) o = withFace(o, { acc: g.acc, stache: g.stache, beard: g.beard, col: '#4a3426' });\n  return o; };\n` +
    `export const TITLE = ${JSON.stringify(script.title)};\nexport const CAST = [\n  ${JSON.stringify({ ...heroSpec.sheet, name: 'hero' })},\n].map(dress);\n`);
  fs.writeFileSync(path.join(outDir, 'voice/words.json'), '[]');
  const fps = cfg.fps || 30;
  const transitions = scenes.slice(1).map((sc, i) => ({ at: Math.round(sc.t0 * fps), kind: 'whip', frames: 10, dir: i % 2 ? -1 : 1 }));
  const sound = [];
  for (const k of ctrl.track) if (k.moving) sound.push({ at: { s: k.t }, name: k.moving === 'run' ? 'steps_run' : 'steps', dur: 2.0 });
  for (const e of ctrl.events) if (e.what === 'take' || e.what === 'put') sound.push({ at: { s: e.t }, name: 'ding' });
  for (const sc of scenes.slice(1)) sound.push({ at: { s: sc.t0 - .1 }, name: 'whoosh' });
  const film = {
    title: script.title, fps, size: cfg.size || [1080, 1920], end: Math.round(end * fps), words: 'voice/words.json',
    camera_idea: { name: 'Shot by action', why: 'camera_director.js picks each 1.5-3 s shot from what the character does in it', signature: 'every location opens on a move into it' },
    cast: { hero: { puppet: 'cast:studio_cast/hero', height: heroSpec.height || 1.7, heads_tall: 2.8, head_aspect: .95 } },
    places, props: {}, takes, acts: ctrl.acts, fx: [], moods: [], sound, kicks: [], kit3d: true, post: { sat: .85, lift: 1.15 }, transitions, sentences: [], auto_view: false,
    puppet_pkg: ['cast', path.relative(outDir, path.join(ROOT, 'templates/vector2d_characters/code'))],
  };
  fs.writeFileSync(path.join(outDir, 'film.json'), JSON.stringify(film, null, 1));
  // the production records, in the project folders the studio keeps
  fs.mkdirSync(path.join(PROJECT, 'locations'), { recursive: true });
  fs.writeFileSync(path.join(PROJECT, 'locations', 'location_bible.json'), JSON.stringify(bible, null, 1));
  fs.writeFileSync(path.join(PROJECT, 'locations', 'LOCATION_BIBLE.md'), bibleMarkdown(bible));
  fs.writeFileSync(path.join(PROJECT, 'cameras', 'shot_list.json'), JSON.stringify(shots, null, 1));
  fs.writeFileSync(path.join(PROJECT, 'animations', 'acts.json'), JSON.stringify({ acts: ctrl.acts, track: ctrl.track, events: ctrl.events }, null, 1));
  fs.writeFileSync(path.join(PROJECT, 'scenes', path.basename(outDir) + '.scenes.json'), JSON.stringify(scenes.map(s => ({ id: s.id, t0: s.t0, t1: s.t1, used: Math.round(s.used * 100) / 100, location: s.loc.id, beats: s.beats })), null, 1));
  return { film, bible, shots, scenes, ctrl };
}
