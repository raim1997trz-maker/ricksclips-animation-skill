// THE MERCHANT'S TEST - full cast. Sami keeps his signature (red scarf, dark curls, freckles) in every version.
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
import { O } from '../outfit_lib.mjs';
const RED = '#c8322c', REDD = '#8e1f1c';
O('samiKid', 'Sami as a boy', 'Merchant', 'm', ['#7a5a3c', '#efe6cf', RED],
  [['shirtCollar', 'b'], ['trimV', '#5e4430', 0, .5], ['pocket', -.56, .62, { c: '#9a7a4a', st: '#efe6cf' }], ['pocket', .5, .3, { c: '#6a7a8a', st: '#efe6cf' }], ['scarf', RED, REDD]]);
O('samiMerchant', 'Sami the merchant', 'Merchant', 'm', ['#2e4a6a', '#efe6cf', '#e2b13c'],
  [['lapels', '#24384f'], ['buttons', 4, '#e2b13c', .4, .86], ['chain', '#e2b13c', .72, .6], ['scarf', RED, REDD]]);
// the disguise: a torn stable coat, rope belt, patches - only a thin edge of red at the collar gives him away
O('samiBeggar', 'Sami in disguise', 'Merchant', 'm', ['#6b6152', '#4a4236', RED],
  [['crew', 'c'], ['pocket', -.5, .5, { c: '#857a66', st: '#3a3428' }], ['pocket', .45, .78, { c: '#5a7066', st: '#3a3428' }], ['rope', '#a08a5a', .76], ['hem', '#4a4236', .07]]);
O('pellClerk', 'Pell the clerk', 'Merchant', 'm', ['#4a4a52', '#efe6cf', '#2a2a30'],
  [['shirtCollar', 'b'], ['vest', '#33333a', .3, .5], ['buttons', 5, '#c9ccd6', .36, .9], ['pocket', .5, .36, { c: '#3a3a42', st: '#efe6cf', pens: 2 }]]);
O('lenaApples', 'Lena the apple seller', 'Merchant', 'm', ['#4f7a5a', '#efe6cf', '#c8322c'],
  [['peterPan', 'b'], ['apron', '#e8dcc0', true], ['pocket', .3, .7, { c: '#d8ccb0', st: '#8a7a5a' }], ['hem', '#3e6248', .06]]);
const sam = (o, face, label, extra = {}) => withFace(wear({ ...o, face, label, name: 'sami', hairCol: '#3a2418' }, 'curlyCrop', { pieces: [], ...extra }), { acc: ['freckles'], col: '#2a1a14' });
export const TITLE = "The Merchant's Test - cast";
export const CAST = [
  sam({ form: 'kid', size: 'standard', outfit: 'samiKid', coat: '#7a5a3c' }, 'puppy', 'Sami as a boy'),
  sam({ form: 'standard', size: 'standard', outfit: 'samiMerchant', coat: '#2e4a6a' }, 'proud', 'Sami, merchant'),
  sam({ form: 'elder', size: 'standard', outfit: 'samiBeggar', coat: '#6b6152' }, ['elder', 'sweetSmile'], 'Sami, disguised'),
  withFace(wear({ form: 'dad', size: 'fat', outfit: 'baker', coat: '#f3efe6', face: ['elder', 'sweetSmile'], label: 'Old baker', name: 'baker' }, 'elderGrey', { hat: 'chef', pieces: [] }), { stache: 'walrus', col: '#d8d4cc' }),
  withFace(wear({ form: 'noodle', size: 'standard', outfit: 'pellClerk', coat: '#4a4a52', face: ['villain', 'greedy'], label: 'Pell, the clerk', name: 'clerk' }, 'slickBack', { pieces: [] }), { acc: ['roundGlasses'], stache: 'pencil', col: '#2a2420' }),
  withFace(wear({ form: 'chad', size: 'standard', outfit: 'victorianGent', coat: '#7a2434', face: ['villain', 'fakeAngel'], label: 'Victor, the gentleman', name: 'victor' }, 'pompadour', { hat: 'stovepipe', pieces: [] }), {}),
  wear({ form: 'teengirl', size: 'standard', outfit: 'lenaApples', coat: '#4f7a5a', face: ['female', 'happyCry'], label: 'Lena, apple girl', name: 'lena', hairCol: '#a0522d' }, 'braids', { pieces: [] }),
  wear({ form: 'teengirl', size: 'standard', outfit: 'lenaApples', coat: '#4f7a5a', face: ['female', 'smug'], label: 'Lena, 10 years later', name: 'lena2', hairCol: '#a0522d' }, 'lowBun', { pieces: [] }),
  wear({ form: 'kid', size: 'standard', outfit: 'newsboy', coat: '#efe6cf', face: 'puppy', label: 'Hungry boy (epilogue)', name: 'boy', hairCol: '#c89a4a' }, 'bowlCut', { hat: 'slouch', pieces: [] }),
].map((s, i) => ({ ...s, name: ['sami_kid', 'sami', 'beggar', 'baker', 'clerk', 'victor', 'lena', 'lena2', 'boy'][i] }));
