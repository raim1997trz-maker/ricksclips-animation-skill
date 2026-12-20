// "THE SHOPPING CART" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Oklahoma grocery store 1937 + a modern supermarket.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: grocery store 1937 + today';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'victoryRolls') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const boss = H('grocery store owner, 1937', { outfit: 'detective', outfitPal: { a: '#4a4f6a', b: '#f2ecdc', c: '#b8323a' } }, { hat: 'fedora', wearCol: '#3a3a48' });
const shopper = E('shopper, 1937', { outfit: 'factory', outfitPal: { a: '#6a7a9a', b: '#e8dcc0', c: '#8a4a2a' } }, { hat: 'flatcap', wearCol: '#5a5048' });
const lady = L('shopper, 1937', { outfit: 'waitress', outfitPal: { a: '#c84a5a', b: '#f6f0e0', c: '#2a3a6a' } }, { hat: 'none' });
export const ERAS = {
  store: [boss, shopper, lady],
  night: [H('store owner, late night', { outfit: 'detective', outfitPal: { a: '#4a4f6a', b: '#f2ecdc', c: '#b8323a' } }, { hat: 'none' }), shopper, lady],
  actors: [boss, E('hired actor, 1937', { outfit: 'victorianGent', outfitPal: { a: '#3a5a3a', b: '#f2ecdc', c: '#c8a040' } }, { hat: 'boater', wearCol: '#e8d090' }),
    L('greeter, 1937', { outfit: 'nurse40s', outfitPal: { a: '#2a6aa0', b: '#ffffff', c: '#e04a4a' } }, { hat: 'none' })],
  today: [H('rich old store owner', { outfit: 'suit', outfitPal: { a: '#2a2a34', b: '#f4f2ec', c: '#d8a830' } }, { hat: 'fedora', wearCol: '#2a2a34' }, 'elderGrey'),
    E('shopper today', { outfit: 'hoodie', outfitPal: { a: '#e06a2a', b: '#2a2a2a', c: '#ffffff' } }, { hat: 'baseball', wearCol: '#2a6ab0' }),
    L('shopper today', { outfit: 'tshirt', outfitPal: { a: '#3ab08a', b: '#ffffff', c: '#2a2a2a' } }, { hat: 'none' }, 'ponytail')],
};
export const SCENE_ERA = { 1: 'actors', 2: 'store', 3: 'night', 4: 'store', 5: 'store', 6: 'actors', 7: 'actors', 8: 'today', 9: 'today' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
