// "WHO INVENTED GLASSES?" cast (own designs on the locked RicksClips rig; no real people). Period costumes per era.
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = 'Cast: Who invented glasses? (period costumes)';
const T = (name, label, o, hair, hw = {}, face = null) => { const s = wear({ name, label, form: 'standard', ...o }, hair, hw); return face ? withFace(s, face) : s; };
const H = (label, o, hw, face) => T('hank', 'Hank, ' + label, { size: 'standard', face: 'sideeye', ...o }, 'sidePart', hw, face);
const E = (label, o, hw, face) => T('earl', 'Earl, ' + label, { size: 'thin', face: 'happy', ...o }, 'cowlick', hw, face);
// Earl's lost glasses: pushed up on his hair the whole time (clear lenses, thin ink frame)
const onHead = Pp => { if (Pp.view === 'back') return []; const side = Pp.view === 'side', [x, y] = side ? Pp.onHair(-66, -12) : Pp.onHair(-90, -10), sp = side ? 0 : 30;
  const lens = cx => `<ellipse cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" rx="24" ry="17" fill="#dff1fa" fill-opacity=".9" stroke="#2a1a1f" stroke-width="6"/>`;
  return [lens(x - sp), ...(sp ? [lens(x + sp), `<path d="M${(x - sp + 23).toFixed(1)},${y.toFixed(1)} L${(x + sp - 23).toFixed(1)},${y.toFixed(1)}" stroke="#2a1a1f" stroke-width="6"/>`] : []), `<path d="M${(x - sp - 12).toFixed(1)},${(y - 6).toFixed(1)} l10,-5" stroke="#ffffff" stroke-width="3"/>`]; };
export const ERAS = {
  modern: [H('wears glasses', { outfit: 'sweaterCable' }, {}, { acc: ['roundGlasses'] }), E('lost his glasses', { outfit: 'hoodie', outfitPal: { a: '#3fa86a', b: '#ffffff', c: '#f2c230' } }, { pieces: [onHead] })],
  rome: [H('Roman emperor', { outfit: 'toga', outfitPal: { a: '#f6f2e8', b: '#6a2a8a', c: '#f2c230' } }, { pieces: ['laurel'] }), E('Roman guard', { outfit: 'legionary' })],
  monk: [H('monk with a reading stone', { outfit: 'monk' }), E('medieval peasant', { outfit: 'peasant' })],
  italy: [H('glassmaker, Italy 1286', { outfit: 'blacksmith' }), E('Italian villager', { outfit: 'peasant', outfitPal: { a: '#b8863a', b: '#5a3a24', c: '#e8dcc0' } }, { hat: 'farmStraw' })],
  georgian: [H('1780s gentleman, bifocals', { outfit: 'colonial' }, {}, { acc: ['squareGlasses'] }), E('1780s clerk', { outfit: 'exciseCoat1780' })],
  arctic: [H('Inuit hunter', { outfit: 'parka' }), E('arctic visitor', { outfit: 'parka', outfitPal: { a: '#d8473c', b: '#f6f4f0', c: '#3a3640' } })],
};
export const SCENE_ERA = { 1: 'modern', 2: 'rome', 3: 'monk', 4: 'italy', 5: 'italy', 6: 'georgian', 7: 'georgian', 8: 'arctic', 9: 'modern' };
export const CAST = Object.entries(ERAS).flatMap(([era, cs]) => cs.map(c => ({ ...c, era })));
