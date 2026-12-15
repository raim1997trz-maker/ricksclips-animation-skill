// "WHAT IF YOU INVENTED BUBBLE WRAP" cast (own designs on the locked RicksClips rig; no real people)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = 'Cast: What if you invented Bubble Wrap';
const T = (name, label, o, hair, hw = {}) => wear(o.face2 ? withFace({ name, label, form: 'standard', ...o }, o.face2) : { name, label, form: 'standard', ...o }, hair, hw);
export const CAST = [
  T('hank', 'Hank, inventor (1957)', { size: 'standard', face: 'sideeye', outfit: 'workShirt', outfitPal: { a: '#4a7ab8', b: '#f2f0ea', c: '#c83a3a' } }, 'sidePart'),
  T('earl', 'Earl, his partner', { size: 'thin', face: 'happy', outfit: 'mechanic', outfitPal: { a: '#c9772a', b: '#f4e8c8', c: '#2f7a5a' } }, 'cowlick', { hat: 'flatcap' }),
  T('lady', 'Wallpaper customer', { size: 'standard', face: 'standard', outfit: 'polkaDress', outfitPal: { a: '#d84a6a', b: '#ffffff', c: '#2a2a2a' } }, 'victoryRolls'),
  T('gardener', 'Gardener', { size: 'fat', face: 'tired', outfit: 'farmer' }, 'combOver'),
  T('mover', 'Mover', { size: 'fat', face: 'standard', outfit: 'factory', outfitPal: { a: '#6a6a72', b: '#d9c49a', c: '#8a3a2a' } }, 'buzz', { hat: 'flatcap' }),
  T('buyer', 'Computer buyer', { size: 'standard', face: 'cool', outfit: 'suit', outfitPal: { a: '#3a3a40', b: '#f2f0ea', c: '#2f5a9a' }, face2: { acc: ['squareGlasses'] } }, 'slickBack'),
  T('office1', 'Office worker', { size: 'fat', face: 'tired', outfit: 'blazer' }, 'combOver'),
  T('office2', 'Office worker', { size: 'standard', face: 'standard', outfit: 'pencilSkirt' }, 'victoryRolls'),
  T('hank_mod', 'Hank today', { size: 'standard', face: 'happy', outfit: 'hoodie', outfitPal: { a: '#2f6fb8', b: '#ffffff', c: '#e2b13c' } }, 'sidePart'),
  T('earl_mod', 'Earl today', { size: 'thin', face: 'happy', outfit: 'teeRinger', outfitPal: { a: '#f2c230', b: '#ffffff', c: '#3a9a5a' } }, 'cowlick'),
];
