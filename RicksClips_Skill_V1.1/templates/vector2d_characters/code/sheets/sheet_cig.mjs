// "WHAT IF YOU LIVED WHEN EVERYONE SMOKED" cast (own designs on the locked RicksClips rig)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = 'Cast: What if you lived when everyone smoked';
const T = (name, label, o, hair, hw = {}) => wear(o.face2 ? withFace({ name, label, form: 'standard', ...o }, o.face2) : { name, label, form: 'standard', ...o }, hair, hw);
const HANK = { a: '#4a6a9a', b: '#f2f0ea', c: '#b83a3a' }, EARL = { a: '#a8743c', b: '#f4e8c8', c: '#2f7a5a' };
export const CAST = [
  T('hank', 'Hank (regular guy, 1950s)', { size: 'standard', face: 'sideeye', outfit: 'suit', outfitPal: HANK }, 'sidePart', { hat: 'fedora' }),
  T('earl', 'Earl (his buddy)', { size: 'thin', face: 'happy', outfit: 'suit', outfitPal: EARL }, 'cowlick', { hat: 'flatcap' }),
  T('office1', 'Office smoker', { size: 'fat', face: 'tired', outfit: 'suit', outfitPal: { a: '#6a6a72', b: '#f2f0ea', c: '#3a4a8a' } }, 'combOver'),
  T('office2', 'Office smoker', { size: 'standard', face: 'standard', outfit: 'waitress', outfitPal: { a: '#c84a5a', b: '#ffffff', c: '#2a2a2a' } }, 'victoryRolls'),
  T('hank_court', 'Hank at court (1604)', { size: 'standard', face: 'sideeye', outfit: 'doublet', outfitPal: { a: '#2f5a8a', b: '#e2b13c', c: '#f4f0e6' } }, 'sidePart'),
  T('earl_court', 'Earl at court (1604)', { size: 'thin', face: 'happy', outfit: 'doublet', outfitPal: { a: '#8a3a5a', b: '#e2b13c', c: '#f4f0e6' } }, 'powderWig'),
  T('earl_court_x', 'Earl at court, wig blown off', { size: 'thin', face: 'happy', outfit: 'doublet', outfitPal: { a: '#8a3a5a', b: '#e2b13c', c: '#f4f0e6' } }, 'cowlick'),
  T('king', 'King James', { size: 'fat', face: 'rage', outfit: 'king', face2: { beard: 'short', col: '#8a5a32' } }, 'longWild', { hat: 'crown' }),
  T('sailor', 'Sailor', { size: 'standard', face: 'happy', outfit: 'pirateSailor' }, 'curlyCrop', { hat: 'pirateBandana' }),
  T('hank_work', 'Hank, factory (1881)', { size: 'standard', face: 'sideeye', outfit: 'factory', outfitPal: { a: '#5a6a7a', b: '#c9a96a', c: '#8a3a2a' } }, 'sidePart', { hat: 'flatcap' }),
  T('earl_work', 'Earl, factory (1881)', { size: 'thin', face: 'happy', outfit: 'factory', outfitPal: { a: '#7a5a3a', b: '#d9c49a', c: '#3a5a3a' } }, 'cowlick', { hat: 'flatcap' }),
  T('hank_sold', 'Hank, soldier', { size: 'standard', face: 'sideeye', outfit: 'ww1' }, 'buzz', { hat: 'helmet' }),
  T('earl_sold', 'Earl, soldier', { size: 'thin', face: 'happy', outfit: 'ww1' }, 'buzz', { hat: 'helmet' }),
  T('doctor', 'TV ad "doctor"', { size: 'standard', face: 'cool', outfit: 'doctor', face2: { acc: ['roundGlasses'] } }, 'slickBack'),
  T('stewardess', 'Stewardess', { size: 'standard', face: 'happy', outfit: 'waitress', outfitPal: { a: '#2f5a9a', b: '#ffffff', c: '#e2b13c' } }, 'victoryRolls'),
  T('passenger', 'Passenger', { size: 'fat', face: 'tired', outfit: 'suit', outfitPal: { a: '#4a4a52', b: '#f2f0ea', c: '#8a2a2a' } }, 'combOver'),
  T('scientist', 'Scientist (1950)', { size: 'thin', face: 'standard', outfit: 'scientist', face2: { acc: ['squareGlasses'] } }, 'elderGrey'),
  T('boss', 'Tobacco boss', { size: 'fat', face: 'evil', outfit: 'suit', outfitPal: { a: '#3a3a40', b: '#f2f0ea', c: '#c9a33a' } }, 'slickBack'),
  T('newsboy', 'Newsboy', { size: 'thin', face: 'happy', outfit: 'newsboy' }, 'curlyCrop', { hat: 'flatcap' }),
  T('hank_mod', 'Hank today', { size: 'standard', face: 'happy', outfit: 'tracksuit', outfitPal: { a: '#2f6fb8', b: '#ffffff', c: '#e2b13c' } }, 'sidePart'),
  T('earl_mod', 'Earl today', { size: 'thin', face: 'happy', outfit: 'tracksuit', outfitPal: { a: '#3a9a5a', b: '#ffffff', c: '#f2c230' } }, 'cowlick', { hat: 'sweatband' }),
];
