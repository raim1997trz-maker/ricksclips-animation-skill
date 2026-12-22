// "1000 MILES IN 1000 HOURS" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). London club + Newmarket Heath 1809.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: gentlemen club 1809 + Newmarket heath + off to war';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'feathered') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'powderWig') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const barclay = H('walking captain, club', { outfit: 'regencyGent', outfitPal: { a: '#2f5a3a', b: '#f2ecd8', c: '#c8a040' } }, { hat: 'none' });
const walker = H('walking captain, on the heath', { outfit: 'stockVest1840', outfitPal: { a: '#e8dcc0', b: '#f6f2e6', c: '#3a3a40' } }, { hat: 'none' });
const soldier = H('captain off to war', { outfit: 'redcoat' }, { hat: 'none' });
const doubter = E('rich doubter', { outfit: 'regencyGent', outfitPal: { a: '#5a2a5a', b: '#f2e8d0', c: '#c8a040' } }, { hat: 'tophat' });
const doubterIn = E('rich doubter, indoors', { outfit: 'regencyGent', outfitPal: { a: '#5a2a5a', b: '#f2e8d0', c: '#c8a040' } }, { hat: 'none' });
const steward = L('club steward with the betting book', { outfit: 'exciseCoat1780', outfitPal: { a: '#3a3a48', b: '#efe6cf', c: '#c8a040' } }, { hat: 'none' });
const trainer = L('attendant with the stick', { outfit: 'smockFrock' }, { hat: 'flatcap' }, 'sidePart');
export const ERAS = {
  club: [barclay, doubterIn, steward],
  heath: [walker, doubter, trainer],
  war: [soldier, doubter, trainer],
};
export const SCENE_ERA = { 1: 'club', 2: 'club', 3: 'club', 4: 'heath', 5: 'heath', 6: 'heath', 7: 'heath', 8: 'heath', 9: 'war' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
