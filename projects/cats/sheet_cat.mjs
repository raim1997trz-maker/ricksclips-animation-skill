// "WHY DO CATS HAVE WHISKERS?" cast (own designs on the locked RicksClips rig; no real people). Period costumes per era.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: Why do cats have whiskers? (period costumes)';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw) => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, 'sidePart', hw);
const E = (label, o, hw) => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, 'cowlick', hw);
export const ERAS = {
  modern: [H('cat whisperer', { outfit: 'cardigan' }), E('ignored cat owner', { outfit: 'hoodie', outfitPal: { a: '#3f8fd8', b: '#ffffff', c: '#f2c230' } })],
  night: [H('night, bathrobe', { outfit: 'bathrobe' }), E('night, pyjamas', { outfit: 'pyjamas' }, { hat: 'nightcap' })],
  stone: [H('stone age farmer', { outfit: 'caveman' }), E('stone age cat tamer', { outfit: 'caveman', outfitPal: { a: '#8a8a80', b: '#4a4a44', c: '#e8dcc0' } })],
  egypt: [H('Egyptian noble', { outfit: 'pharaoh', outfitPal: { a: '#f6f2e8', b: '#e0a82a', c: '#2f6fb8' } }), E('Egyptian servant', { outfit: 'egyptWorker' })],
  ship: [H('ship captain, 1700s', { outfit: 'pirateCaptain' }, { hat: 'tricorn' }), E('deckhand, 1700s', { outfit: 'pirateSailor' }, { hat: 'pirateBandana' })],
};
export const SCENE_ERA = { 1: 'modern', 2: 'modern', 3: 'night', 4: 'stone', 5: 'stone', 6: 'stone', 7: 'egypt', 8: 'egypt', 9: 'ship', 10: 'modern' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
