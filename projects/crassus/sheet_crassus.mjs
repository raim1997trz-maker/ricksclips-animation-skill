// "THE MAN WHO BOUGHT BURNING HOUSES" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Rome, 1st century BC.
import { wear } from '../head_wear.mjs';
import { HELMETS } from '../head_gear.mjs';
export const TITLE = 'Cast: Rome, 1st century BC (period costumes)';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'romanCurls') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw) => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, 'lowBun', hw);
export const ERAS = {
  rome: [H('rich man, Rome', { outfit: 'toga', outfitPal: { a: '#f1ead8', b: '#6a2a6a', c: '#e2b13c' } }, { pieces: ['laurel'] }),
    E('fireman, Rome', { outfit: 'egyptWorker', outfitPal: { a: '#b88a5a', b: '#6a4a2a', c: '#3f6a4a' } }, { hat: HELMETS.roman }),
    L('house owner, Rome', { outfit: 'greek', outfitPal: { a: '#3a7aa8', b: '#efe6cf', c: '#c98a3c' } })],
  battle: [H('general, battle', { outfit: 'legionary', outfitPal: { a: '#b8302a', b: '#9aa2ac', c: '#e2b13c' } }, { hat: HELMETS.roman }),
    E('fireman, battle', { outfit: 'egyptWorker', outfitPal: { a: '#b88a5a', b: '#6a4a2a', c: '#3f6a4a' } }, { hat: HELMETS.roman }),
    L('house owner, battle', { outfit: 'greek', outfitPal: { a: '#3a7aa8', b: '#efe6cf', c: '#c98a3c' } })],
};
export const SCENE_ERA = { 1: 'rome', 2: 'rome', 3: 'rome', 4: 'rome', 5: 'rome', 6: 'rome', 7: 'rome', 8: 'rome', 9: 'battle' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
