// "PASTEUR'S SWAN-NECK FLASKS" cast (own designs on the locked RicksClips rig; generic period roles, no likeness). Paris 1859-1864 + the Alps + a museum today.
import { wear } from '../head_wear.mjs';
export const TITLE = 'Cast: Academy 1859 + two labs + an Alpine glacier + a museum';
const T = (name, label, o, hair, hw = {}) => wear({ name, label, form: 'standard', ...o }, hair, hw);
const H = (label, o, hw, hair = 'sidePart') => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, hair, hw);
const E = (label, o, hw, hair = 'baldTufts') => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, hair, hw);
const L = (label, o, hw, hair = 'grannyBun') => T('lady', 'Lady, ' + label, { size: 'standard', face: 'k:standard', ...o }, hair, hw);
const pasteur = H('careful chemist, 1859', { outfit: 'victorianGent', outfitPal: { a: '#2a2a34', b: '#f2ecd8', c: '#7a2434' } }, { hat: 'none' });
const pasteurAlp = H('chemist on a glacier', { outfit: 'overcoat', outfitPal: { a: '#3a3a48', b: '#e8dcc0', c: '#7a2434' } }, { hat: 'tophat' });
const pouchet = E('rival naturalist, 1859', { outfit: 'stockVest1840', outfitPal: { a: '#8a5a2a', b: '#f2e8d0', c: '#3a3a40' } }, { hat: 'none' });
const pouchetAlp = E('rival naturalist on a glacier', { outfit: 'duffle', outfitPal: { a: '#8a5a2a', b: '#e8dcc0', c: '#3a3a40' } }, { hat: 'none' });
const secretary = L('Academy secretary', { outfit: 'groom', outfitPal: { a: '#1e2a4a', b: '#f2ecd8', c: '#c8a040' } }, { hat: 'none' }, 'powderWig');
const assistant = L('lab assistant', { outfit: 'clerk1840' }, { hat: 'none' });
const guide = L('mountain guide', { outfit: 'smockFrock' }, { hat: 'flatcap' }, 'sidePart');
const curator = L('museum guide today', { outfit: 'officeShirt', outfitPal: { a: '#3a6a8a', b: '#f6f2e6', c: '#3a3a40' } }, { hat: 'none' }, 'sleekBob');
export const ERAS = {
  academy: [pasteur, pouchet, secretary],
  plab: [pasteur, pouchet, assistant],
  lab: [pasteur, pouchet, assistant],
  alps: [pasteurAlp, pouchetAlp, guide],
  museum: [pasteur, pouchet, curator],
};
export const SCENE_ERA = { 1: 'academy', 2: 'plab', 3: 'plab', 4: 'lab', 5: 'lab', 6: 'lab', 7: 'alps', 8: 'academy', 9: 'museum' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
