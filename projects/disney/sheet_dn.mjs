// "HOW DISNEY STARTED" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). 1928 costumes.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: 1928 cartoon studio (period costumes)';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw) => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, 'victoryRolls', hw);
export const ERAS = {
  jazz: [H('producer, 1928', { outfit: 'pinstripe', outfitPal: { a: '#3a3448', b: '#e8e0d0', c: '#c8a030' } }, { hat: 'fedora' }),
    E('cartoonist, 1928', { outfit: 'threePiece', outfitPal: { a: '#8a6a4a', b: '#f6f0e0', c: '#2a4a8a' } }),
    L('wife, 1928', { outfit: 'flapper', outfitPal: { a: '#2a6a9a', b: '#f2c230', c: '#f6f2e8' } })],
};
export const SCENE_ERA = { 1: 'jazz', 2: 'jazz', 3: 'jazz', 4: 'jazz', 5: 'jazz', 6: 'jazz', 7: 'jazz', 8: 'jazz', 9: 'jazz' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
