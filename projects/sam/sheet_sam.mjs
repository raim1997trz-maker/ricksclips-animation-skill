// "UNSINKABLE SAM" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Royal Navy 1941, sailors' home 1950s, museum today.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: Royal Navy 1941 + sailors home + museum today';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'victoryRolls') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const navy = [H('navy officer, 1941', { outfit: 'navyOfficer', outfitPal: { a: '#1e2a4a', b: '#e0b040', c: '#f4f2ec' } }, { hat: 'police', wearCol: '#1e2a4a' }),
  E('superstitious sailor, 1941', { outfit: 'sailor', outfitPal: { a: '#24345e', b: '#f4f2ec', c: '#c83a3a' } }, { hat: 'sailor' }),
  L('Wren signaller, 1941', { outfit: 'navyOfficer', outfitPal: { a: '#24345e', b: '#e0b040', c: '#f4f2ec' } }, {}, 'victoryRolls')];
export const ERAS = {
  navy,
  home: [H('old sailor, 1950s', { outfit: 'peacoat', outfitPal: { a: '#24345e', b: '#e0b040', c: '#c83a3a' } }, { hat: 'flatcap' }),
    E('superstitious sailor, retired', { outfit: 'cardigan', outfitPal: { a: '#8a5a3a', b: '#e8d8a8', c: '#2a2a2a' } }, { hat: 'sailor' }),
    L('matron, 1950s', { outfit: 'nurse', outfitPal: { a: '#3a5a9a', b: '#ffffff', c: '#c83a3a' } }, { hat: 'nurse' }, 'lowBun')],
  museum: [H('museum visitor, today', { outfit: 'blazer', outfitPal: { a: '#5a6a7a', b: '#f4f2ec', c: '#2a2a2a' } }, {}),
    E('tourist, today', { outfit: 'tshirt', outfitPal: { a: '#2a9ad8', b: '#ffffff', c: '#f2c230' } }, { hat: 'baseball' }),
    L('museum guide, today', { outfit: 'blazer', outfitPal: { a: '#8a2a3a', b: '#f4f2ec', c: '#2a2a2a' } }, {}, 'ponytail')],
};
export const SCENE_ERA = { 1: 'navy', 2: 'navy', 3: 'navy', 4: 'navy', 5: 'navy', 6: 'navy', 7: 'navy', 8: 'home', 9: 'museum' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
