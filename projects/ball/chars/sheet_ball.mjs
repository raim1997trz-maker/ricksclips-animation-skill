// "WHO INVENTED THE BALL?" cast (own designs on the locked RicksClips rig; no real people)
// Period costumes: each era dresses Hank and Earl from the outfit library (CB: "every location, every period its own clothes").
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: Who invented the ball? (period costumes)';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw) => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, 'sidePart', hw);
const E = (label, o, hw) => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, 'cowlick', hw);
export const ERAS = {
  modern: [H('modern footballer', { outfit: 'footballer' }), E('modern fan', { outfit: 'teeRinger', outfitPal: { a: '#3fa0e0', b: '#ffffff', c: '#f2c230' } })],
  egypt: [H('Egypt 2000 BC', { outfit: 'egyptWorker' }), E('Egypt 2000 BC', { outfit: 'egyptWorker', outfitPal: { a: '#f4ecd8', b: '#2f6fb0', c: '#f2c230' } })],
  olmec: [H('Olmec ballplayer', { outfit: 'aztec' }), E('Olmec ballplayer', { outfit: 'aztec', outfitPal: { a: '#e9dcc0', b: '#c8322c', c: '#2f8f8a' } })],
  medieval: [H('medieval peasant', { outfit: 'peasant' }, { hat: 'farmStraw' }), E('medieval monk', { outfit: 'monk' })],
  victorian: [H('1860s craftsman', { outfit: 'blacksmith' }), E('1860s gentleman', { outfit: 'victorianGent' }, { hat: 'bowler' })],
};
// scene -> era
export const SCENE_ERA = { 1: 'modern', 2: 'egypt', 3: 'egypt', 4: 'olmec', 5: 'olmec', 6: 'medieval', 7: 'medieval', 8: 'modern', 9: 'victorian', 10: 'modern' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
