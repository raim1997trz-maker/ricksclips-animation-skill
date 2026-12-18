// "HOW BMW STARTED" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Munich 1917-1928 costumes.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: 1917 Munich engine works (period costumes)';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw) => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, 'victoryRolls', hw);
export const ERAS = {
  munich: [H('treaty inspector, 1919', { outfit: 'suit', outfitPal: { a: '#3c3a44', b: '#ece6d8', c: '#8a2a2a' } }, { hat: 'bowler' }),
    E('engine builder, 1917', { outfit: 'factory', outfitPal: { a: '#3a5a8a', b: '#e8e2d2', c: '#c89a40' } }, { hat: 'flatcap' }),
    L('mechanic, 1917', { outfit: 'workShirt', outfitPal: { a: '#7a4a32', b: '#f2ead8', c: '#2a6a9a' } }, { hat: 'bandana' })],
};
export const SCENE_ERA = { 1: 'munich', 2: 'munich', 3: 'munich', 4: 'munich', 5: 'munich', 6: 'munich', 7: 'munich', 8: 'munich', 9: 'munich' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
