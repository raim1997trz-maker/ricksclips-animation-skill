// EVEREST HOT DOG STAND cast (own designs on the locked RicksClips rig)
import { wear } from '../head_wear.mjs';
import { withFace } from '../face_gear.mjs';
export const TITLE = 'Cast: If you opened a hot dog stand on Everest';
const TEAL = '#2f9c9a', RED = '#d8473c', BROWN = '#8a5a32';
export const CAST = [
  wear(withFace({ name: 'hero', label: 'Hero (stand owner)', form: 'standard', size: 'standard', face: 'sideeye',
    outfit: 'tshirt', outfitPal: { a: TEAL, b: '#1f6f6d', c: '#f3efe6' } }, {}), 'buzz', { hat: 'trucker', hatCol: RED }),
  wear(withFace({ name: 'sheriff', label: 'Sheriff (authority)', form: 'standard', size: 'fat', face: 'strain',
    outfit: 'sheriff',
    // FURIOUS: red glowing eyes behind the glasses + thick V brows pressed down (drawn over the face, under the hat)
    faceTop: ({ cx, hy }) => [
      `<defs><radialGradient id="sherglow"><stop offset="0" stop-color="#ff3b2f" stop-opacity=".95"/><stop offset="1" stop-color="#ff3b2f" stop-opacity="0"/></radialGradient></defs>`,
      ...[-1, 1].map(s => `<circle cx="${cx + s * 37}" cy="${hy + 4}" r="30" fill="url(#sherglow)"/><circle cx="${cx + s * 37}" cy="${hy + 4}" r="11" fill="#ff2a1f" stroke="#2a1a1f" stroke-width="3"/><circle cx="${cx + s * 34}" cy="${hy}" r="3.5" fill="#fff"/>`),
      ...[-1, 1].map(s => `<path d="M${cx + s * 8},${hy - 14} L${cx + s * 66},${hy - 40}" stroke="#2a1a1f" stroke-width="15" stroke-linecap="round"/>`) ] },
    { stache: 'walrus', acc: ['roundGlasses'] }), 'buzz', { hat: 'cowboy', hatCol: BROWN }),
  wear(withFace({ name: 'nerd', label: 'Nerd (expert)', form: 'standard', size: 'thin', face: 'confused',
    outfit: 'scientist' }, { acc: ['roundGlasses'] }), 'sidePart', {}),
  wear({ name: 'sherpa', label: 'Sherpa (worker)', form: 'standard', size: 'standard', face: 'tired',
    outfit: 'parka', outfitPal: { a: RED, b: '#8f2a22', c: '#f3efe6' } }, 'buzz', { hat: 'beanie', hatCol: '#e2b13c' }),
  wear({ name: 'climber', label: 'Climber (crowd)', form: 'standard', size: 'standard', face: 'wail',
    outfit: 'puffer', outfitPal: { a: '#3f72c4', b: '#2a4f8e', c: '#f3efe6' } }, 'buzz', { hat: 'ushanka', hatCol: '#6c6f7a' }),
  // sheriff after the bite: calm, pleased (same design, no glowing eyes)
  wear(withFace({ name: 'sheriff_calm', label: 'Sheriff (pleased)', form: 'standard', size: 'fat', face: 'delight',
    outfit: 'sheriff' }, { stache: 'walrus', acc: ['roundGlasses'] }), 'buzz', { hat: 'cowboy', hatCol: BROWN }),
];
