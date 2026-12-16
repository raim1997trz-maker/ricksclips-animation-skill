// "WHO INVENTED MONEY?" cast (own designs on the locked RicksClips rig; no real people). Period costumes per era.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: Who invented money? (period costumes)';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw) => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, 'sidePart', hw);
const E = (label, o, hw) => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, 'cowlick', hw);
export const ERAS = {
  modern: [H('barista', { outfit: 'barista' }), E('cow owner', { outfit: 'teeRinger', outfitPal: { a: '#3fa0e0', b: '#ffffff', c: '#f2c230' } })],
  stone: [H('stone age grain farmer', { outfit: 'caveman' }), E('stone age cow owner', { outfit: 'caveman', outfitPal: { a: '#8a8a80', b: '#4a4a44', c: '#e8dcc0' } })],
  island: [H('island trader', { outfit: 'hula', outfitPal: { a: '#3fb66a', b: '#f2c230', c: '#e8466a' } }), E('island tourist', { outfit: 'hula', outfitPal: { a: '#2f8f8a', b: '#ffffff', c: '#3fa0e0' } })],
  lydia: [H('Lydian coin maker', { outfit: 'greek', outfitPal: { a: '#f6f4f0', b: '#b83a2a', c: '#f2c230' } }), E('Lydian shopper', { outfit: 'greek', outfitPal: { a: '#e9dcc0', b: '#2f6fb8', c: '#f2c230' } })],
  china: [H('Song dynasty clerk', { outfit: 'hanRobe' }), E('Song dynasty shopper', { outfit: 'tangSuit' })],
};
export const SCENE_ERA = { 1: 'modern', 2: 'stone', 3: 'stone', 4: 'island', 5: 'island', 6: 'island', 7: 'lydia', 8: 'china', 9: 'china', 10: 'modern' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
