// ANCIENT ROME "regular guy" cast (own designs on the locked RicksClips rig)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = 'Cast: What if you lived in ancient Rome as a regular guy';
const T = (name, label, o, hair, hw = {}) => wear(o.face2 ? withFace({ name, label, form: 'standard', ...o }, o.face2) : { name, label, form: 'standard', ...o }, hair, hw);
export const CAST = [
  T('marcus', 'Marcus (regular guy)', { size: 'standard', face: 'sideeye', outfit: 'greek', outfitPal: { a: '#d9a35a', b: '#8a4a26', c: '#7a4a26' } }, 'curlyCrop'),
  T('landlord', 'Landlord (rich, strict)', { size: 'fat', face: 'strain', outfit: 'toga', outfitPal: { a: '#f1ead8', b: '#7a2a6a', c: '#e2b13c' }, face2: { stache: 'walrus' } }, 'baldTufts'),
  T('neighbor', 'Neighbour (know-it-all)', { size: 'thin', face: 'confused', outfit: 'greek', outfitPal: { a: '#eef0f2', b: '#2f6fb8', c: '#8a8f9a' }, face2: { acc: ['roundGlasses'] } }, 'romanCurls'),
  T('fuller', 'Fuller (laundry worker)', { size: 'standard', face: 'tired', outfit: 'egyptWorker', outfitPal: { a: '#cbb48a', b: '#8a6a3a', c: '#3f7a4a' } }, 'buzz'),
  T('vendor', 'Street food vendor', { size: 'fat', face: 'sideeye', outfit: 'greek', outfitPal: { a: '#b8483a', b: '#efe6cf', c: '#7a4a26' }, face2: { stache: 'walrus' } }, 'buzz'),
  T('taxman', 'Tax collector', { size: 'thin', face: 'sus', outfit: 'toga', outfitPal: { a: '#c9c4b8', b: '#27365e', c: '#c98a3c' } }, 'combOver'),
  T('roman1', 'Roman (crowd)', { size: 'standard', face: 'standard', outfit: 'greek', outfitPal: { a: '#6b8a4a', b: '#3f5a2a', c: '#c98a3c' } }, 'buzz'),
  T('roman2', 'Roman (crowd)', { size: 'fat', face: 'standard', outfit: 'greek', outfitPal: { a: '#5a7ab8', b: '#27365e', c: '#c98a3c' } }, 'baldTufts'),
];
