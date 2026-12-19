// "THE CANDY BOMBER" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Berlin Airlift 1948 + an airshow decades later.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: Berlin 1948 + airshow later';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'cowlick') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'victoryRolls') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const kid = E('hungry Berlin kid, 1948', { outfit: 'newsboy', outfitPal: { a: '#7a6a5a', b: '#3a3a3a', c: '#c8b89a' } }, { hat: 'flatcap', wearCol: '#5a5048' });
const mom = L('Berlin mother, 1948', { outfit: 'apronHome', outfitPal: { a: '#6a7a9a', b: '#e8e0c8', c: '#a83a3a' } }, { hat: 'headscarf', wearCol: '#a83a3a' }, 'lowBun');
const pilot = H('US cargo pilot, 1948', { outfit: 'bomberPilot', outfitPal: { a: '#7a5a3a', b: '#e8dcc0', c: '#3a4a2a' } }, { hat: 'police', wearCol: '#4a5a3a' });
export const ERAS = {
  fence: [pilot, kid, mom],
  guard: [H('Soviet sentry, 1948', { outfit: 'armyOfficer', outfitPal: { a: '#7a7a4a', b: '#c83a2a', c: '#5a5a3a' } }, { hat: 'ushanka', wearCol: '#6a6a40' }), kid, mom],
  show: [H('old pilot, decades later', { outfit: 'airForce', outfitPal: { a: '#2a3a5a', b: '#e0b040', c: '#f4f2ec' } }, { hat: 'police', wearCol: '#2a3a5a' }, 'elderGrey'),
    E('grown-up kid, decades later', { outfit: 'grandpa', outfitPal: { a: '#8a5a3a', b: '#e8d8a8', c: '#2a2a2a' } }, { hat: 'flatcap', wearCol: '#5a5048' }, 'elderGrey'),
    L('airshow fan', { outfit: 'tshirt', outfitPal: { a: '#e84a7a', b: '#ffffff', c: '#2a9ad8' } }, { hat: 'sunHat' }, 'ponytail')],
};
export const SCENE_ERA = { 1: 'fence', 2: 'guard', 3: 'fence', 4: 'fence', 5: 'fence', 6: 'fence', 7: 'fence', 8: 'fence', 9: 'show' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
