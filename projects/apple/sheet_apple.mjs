// "THE COFFEE HOUSE BET" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). London + Cambridge 1684-1687.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: coffee house 1684 + Cambridge + Royal Society + print shop';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'powderWig') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'ringlets') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'powderWig') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const halley = H('young astronomer, 1684', { outfit: 'exciseCoat1780', outfitPal: { a: '#2a4a8a', b: '#efe6cf', c: '#c8a040' } }, { hat: 'none' });
const halleyIn = H('young astronomer, indoors', { outfit: 'exciseCoat1780', outfitPal: { a: '#2a4a8a', b: '#efe6cf', c: '#c8a040' } }, { hat: 'none' });
const hooke = E('rival scientist, 1684', { outfit: 'colonial', outfitPal: { a: '#5a3a2a', b: '#e8dcc0', c: '#8a6a3a' } }, { hat: 'none' });
const wren = L('architect, 1684', { outfit: 'regencyGent', outfitPal: { a: '#7a2434', b: '#f2e8d0', c: '#c8a040' } }, { hat: 'none' });
const newton = L('Cambridge professor, 1684', { outfit: 'colonial', outfitPal: { a: '#2a2a30', b: '#f4f2ec', c: '#6a6a70' }, face: 'sus' }, { hat: 'none' }, 'wildWhite');
const printer = L('printer, 1687', { outfit: 'clerk1840', outfitPal: { a: '#8a6a4a', b: '#efe6cf', c: '#3a3a40' } }, { hat: 'none' }, 'sidePart');
export const ERAS = {
  coffee: [halley, hooke, wren],
  study: [halleyIn, hooke, newton],
  society: [halleyIn, hooke, wren],
  print: [halleyIn, hooke, printer],
};
export const SCENE_ERA = { 1: 'coffee', 2: 'coffee', 3: 'coffee', 4: 'study', 5: 'study', 6: 'study', 7: 'society', 8: 'print', 9: 'coffee' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
