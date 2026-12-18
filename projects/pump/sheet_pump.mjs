// "THE DOCTOR WHO STOLE A PUMP HANDLE" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). London 1854 costumes.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: London 1854 (period costumes)';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw) => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, 'victoryRolls', hw);
export const ERAS = {
  london: [H('doctor, 1854', { outfit: 'victorianGent', outfitPal: { a: '#2a2c38', b: '#ece4d0', c: '#7a2a2a' } }, { hat: 'stovepipe' }),
    E('brewery hand, 1854', { outfit: 'blacksmith', outfitPal: { a: '#6a4a30', b: '#e8dcc4', c: '#3a5a4a' } }, { hat: 'flatcap' }),
    L('neighbour, 1854', { outfit: 'victorianLady', outfitPal: { a: '#5a3a6a', b: '#f4eee0', c: '#2a6a5a' } })],
};
export const SCENE_ERA = { 1: 'london', 2: 'london', 3: 'london', 4: 'london', 5: 'london', 6: 'london', 7: 'london', 8: 'london', 9: 'london' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
