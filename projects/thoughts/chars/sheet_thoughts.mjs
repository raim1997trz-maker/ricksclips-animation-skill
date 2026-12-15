// "WHAT IF YOU COULD HEAR EVERYONE'S THOUGHTS" cast (own designs on the locked RicksClips rig; no real people)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = "Cast: What if you could hear everyone's thoughts";
const T = (name, label, o, hair, hw = {}) => wear(o.face2 ? withFace({ name, label, form: 'standard', ...o }, o.face2) : { name, label, form: 'standard', ...o }, hair, hw);
export const CAST = [
  T('hank', 'Hank, hears thoughts', { size: 'standard', face: 'sideeye', outfit: 'workShirt', outfitPal: { a: '#eef3f8', b: '#2f4f7a', c: '#c83a3a' } }, 'sidePart'),
  T('earl', 'Earl, nothing upstairs', { size: 'thin', face: 'happy', outfit: 'teeRinger', outfitPal: { a: '#f2c230', b: '#ffffff', c: '#3a9a5a' } }, 'cowlick'),
  T('rider1', 'Suit guy', { size: 'standard', face: 'cool', outfit: 'suit', outfitPal: { a: '#3a3a40', b: '#f2f0ea', c: '#2f5a9a' }, face2: { acc: ['squareGlasses'] } }, 'slickBack'),
  T('rider2', 'Office woman', { size: 'standard', face: 'standard', outfit: 'pencilSkirt' }, 'victoryRolls'),
  T('rider3', 'Tired dad', { size: 'fat', face: 'tired', outfit: 'blazer' }, 'combOver'),
  T('rider4', 'Old lady', { size: 'standard', face: 'sus', outfit: 'polkaDress', outfitPal: { a: '#8a5ab8', b: '#ffffff', c: '#2a2a2a' } }, 'victoryRolls'),
  T('courier', 'Delivery guy', { size: 'fat', face: 'standard', outfit: 'factory', outfitPal: { a: '#c8502a', b: '#d9c49a', c: '#3a3a40' } }, 'buzz', { hat: 'flatcap' }),
];
