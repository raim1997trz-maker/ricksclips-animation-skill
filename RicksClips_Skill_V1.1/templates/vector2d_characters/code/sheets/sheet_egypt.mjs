// EGYPTIAN PYRAMID WORKER cast (own designs on the locked RicksClips rig)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = 'Cast: What if you were an Egyptian pyramid worker';
const T = (name, label, o, hair, hw = {}) => wear(o.face2 ? withFace({ name, label, form: 'standard', ...o }, o.face2) : { name, label, form: 'standard', ...o }, hair, hw);
const NEBI = { a: '#f1e8d2', b: '#c98a3c', c: '#b8483a' }, KHETI = { a: '#eef0f2', b: '#2f6fb8', c: '#e2b13c' };
export const CAST = [
  T('nebi', 'Nebi (regular guy)', { size: 'standard', face: 'sideeye', outfit: 'egyptWorker', outfitPal: NEBI }, 'buzz'),
  T('kheti', 'Kheti (his buddy)', { size: 'thin', face: 'happy', outfit: 'egyptWorker', outfitPal: KHETI }, 'curlyCrop'),
  T('overseer', 'Overseer', { size: 'fat', face: 'strain', outfit: 'egyptWorker', outfitPal: { a: '#f4f0e6', b: '#8a2a2a', c: '#e2b13c' } }, 'baldTufts'),
  T('scribe', 'Scribe', { size: 'thin', face: 'sus', outfit: 'egyptWorker', outfitPal: { a: '#ffffff', b: '#3f7a8a', c: '#e2b13c' } }, 'egyptBob'),
  T('doctor', 'Doctor', { size: 'standard', face: 'standard', outfit: 'egyptWorker', outfitPal: { a: '#f4f0e6', b: '#3f7a4a', c: '#c98a3c' } }, 'elderGrey'),
  T('pharaoh', 'Pharaoh (cameo)', { size: 'standard', face: 'cool', outfit: 'pharaoh', face2: { beard: 'pharaoh' } }, 'buzz', { hat: 'nemes' }),
  T('worker1', 'Worker', { size: 'standard', face: 'tired', outfit: 'egyptWorker', outfitPal: { a: '#e8dcc0', b: '#8a6a3a', c: '#3f7a4a' } }, 'buzz'),
  T('worker2', 'Worker', { size: 'fat', face: 'standard', outfit: 'egyptWorker', outfitPal: { a: '#e0d4b4', b: '#6a4a2a', c: '#b8483a' } }, 'baldTufts'),
  T('nebi_old', 'Nebi, 20 years later', { size: 'standard', face: 'tired', outfit: 'egyptWorker', outfitPal: NEBI, face2: { beard: 'long', col: '#e9e6df' } }, 'wildWhite'),
  T('kheti_old', 'Kheti, 20 years later', { size: 'thin', face: 'tired', outfit: 'egyptWorker', outfitPal: KHETI, face2: { beard: 'short', col: '#e9e6df' } }, 'elderGrey'),
  T('wife', 'Wife of Kheti', { size: 'standard', face: 'rage', outfit: 'aoDai', outfitPal: { a: '#f6f1e4', b: '#e2b13c', c: '#2f6fb8' } }, 'egyptBob'),
];
