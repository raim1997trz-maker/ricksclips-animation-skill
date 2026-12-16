// "WHAT IF EARTH HAD NO OCEANS?" cast (own designs on the locked RicksClips rig; no real people)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = "Cast: What if Earth had no oceans";
const T = (name, label, o, hair, hw = {}) => wear(o.face2 ? withFace({ name, label, form: 'standard', ...o }, o.face2) : { name, label, form: 'standard', ...o }, hair, hw);
export const CAST = [
  T('hank', 'Hank, beach-bound', { size: 'standard', face: 'standard', outfit: 'hawaiian', outfitPal: { a: '#e8466a', b: '#f2c230', c: '#3fb66a' } }, 'sidePart', { hat: 'bucket', wearCol: '#f1e2b8' }),
  T('earl', 'Earl, are we there yet', { size: 'thin', face: 'happy', outfit: 'beachWear', outfitPal: { a: '#3fc8d8', b: '#f2c230', c: '#ffffff' } }, 'cowlick'),
];
