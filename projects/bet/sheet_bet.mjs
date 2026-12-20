// "THE ARGUMENT THAT MADE A RECORD BOOK" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Ireland 1951 shooting party, a pub, a London fact office.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: shooting party 1951 + pub + fact office';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'victoryRolls') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const TWEED = { a: '#7a6a4a', b: '#efe6cf', c: '#6a2a2a' };
const boss = H('brewery boss, shooting party 1951', { outfit: 'threePiece', outfitPal: TWEED }, { hat: 'deerstalker', hatCol: '#8a7a54' });
const pal = E('his friend, shooting party 1951', { outfit: 'corduroy', outfitPal: { a: '#5a6a3a', b: '#e8dcc0', c: '#8a4a2a' } }, { hat: 'flatcap', hatCol: '#5a5048' });
const host = L('hostess, 1951', { outfit: 'sweaterArgyle', outfitPal: { a: '#3a6a5a', b: '#f2e8d0', c: '#c8a040' } }, { hat: 'headscarf', hatCol: '#b83a3a' });
const twin = (who, F) => F('fact-finder twin, London 1954', { size: 'thin',  outfit: 'pinstripe', outfitPal: { a: '#3a3f52', b: '#f4f2ec', c: '#b8323a' }, face: 'happy' }, { hat: 'none' }, 'sidePart');
export const ERAS = {
  hunt: [boss, pal, host],
  night: [H('brewery boss, late night', { outfit: 'threePiece', outfitPal: TWEED }, { hat: 'none' }), pal, host],
  pub: [H('brewery boss in a pub', { outfit: 'threePiece', outfitPal: TWEED }, { hat: 'none' }), E('pub regular, 1950s', { outfit: 'corduroy', outfitPal: { a: '#5a6a3a', b: '#e8dcc0', c: '#8a4a2a' } }, { hat: 'flatcap', hatCol: '#5a5048' }),
    L('barmaid, 1950s', { outfit: 'bartender', outfitPal: { a: '#2a2a34', b: '#f6f0e0', c: '#b83a3a' } }, { hat: 'none' })],
  twins: [H('brewery boss', { outfit: 'threePiece', outfitPal: TWEED }, { hat: 'none' }), twin('earl', E), twin('lady', L)],
};
export const SCENE_ERA = { 1: 'hunt', 2: 'hunt', 3: 'hunt', 4: 'night', 5: 'pub', 6: 'twins', 7: 'twins', 8: 'pub', 9: 'pub' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
