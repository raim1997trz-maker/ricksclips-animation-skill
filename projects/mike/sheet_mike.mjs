// "MIKE THE HEADLESS CHICKEN" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Colorado 1945 + today.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: Colorado farm 1945 + festival today';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'victoryRolls') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const farm = [H('farmer, 1945', { outfit: 'farmer', outfitPal: { a: '#3a5a8a', b: '#c84a3a', c: '#e8d8a8' } }, { hat: 'farmStraw' }),
  E('hungry cook, 1945', { outfit: 'chef', outfitPal: { a: '#f4f2ec', b: '#c83a3a', c: '#2a2a2a' } }, { hat: 'chef' }),
  L('farmer\'s wife, 1945', { outfit: 'waitress', outfitPal: { a: '#d86a8a', b: '#f4eee0', c: '#3a7a5a' } })];
export const ERAS = {
  farm,
  lab: [farm[0], farm[1], L('scientist, 1945', { outfit: 'scientist', outfitPal: { a: '#f4f4f0', b: '#3a5a8a', c: '#2a2a2a' } }, {}, 'lowBun')],
  fest: [H('festival fan, today', { outfit: 'hawaiian', outfitPal: { a: '#2a9ad8', b: '#f2c230', c: '#e84a3a' } }, { hat: 'baseball' }),
    E('chicken fan, today', { outfit: 'tshirt', outfitPal: { a: '#f2c230', b: '#e84a3a', c: '#ffffff' } }, { hat: 'party' }),
    L('festival fan, today', { outfit: 'tshirt', outfitPal: { a: '#e84a7a', b: '#ffffff', c: '#2a9ad8' } }, { hat: 'sunHat' }, 'ponytail')],
};
export const SCENE_ERA = { 1: 'farm', 2: 'farm', 3: 'farm', 4: 'farm', 5: 'lab', 6: 'farm', 7: 'farm', 8: 'farm', 9: 'fest' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
