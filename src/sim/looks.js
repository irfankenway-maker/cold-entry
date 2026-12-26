// Who is who: the armed ones and the residents. Each house has its own handful of them, so the game only loads the people it needs. The models come from tools/people.py.
import { rng } from '../rng.js'; import { CREWS } from './crews.js';
export const MEN = Array.from({ length: 12 }, (_, i) => `a${i + 1}`), HOME = Array.from({ length: 10 }, (_, i) => `c${i + 1}`);
// Who wears a skirt: they are never the ones who sit.
export const SKIRT = new Set(['c7', 'c10']);
// Those you are more likely to meet in Singapore.
const HERE = new Set(['a5', 'a9', 'a10', 'c4', 'c5', 'c6', 'c9']);
// crew: who holds the place (crews.js), each has its own people.
export function troupe(h, salt = 0, crew = null) {
  const r = rng((h.seed ?? 1) * 7 + salt * 131 + 5), sg = h.sg && h.land !== 'slum' && h.land !== 'public', pick = (L, n) => { const P = L.map((k) => [k, HERE.has(k) ? (sg ? 3 : 0.7) : sg ? 0.6 : 1]), out = []; while (out.length < n && P.length) { let x = r.range(0, P.reduce((s, q) => s + q[1], 0)), i = 0; while (i < P.length - 1 && (x -= P[i][1]) > 0) i++; out.push(P.splice(i, 1)[0][0]); } return out; };
  return { armed: pick(CREWS[crew]?.looks || MEN, h.big ? 6 : 5), calm: pick(HOME, 4) };
}
// What the armed ones look like, for when one of them is wanted alive.
export const SEEN = { a1: 'Short dark hair, a black T-shirt with a green vest over it.', a2: 'Middle-aged, short dark hair, a dark red sweater and blue jeans.', a3: 'Tall, curly hair, a grey T-shirt with a black vest over it.', a4: 'Wears a black mask over the whole face, even indoors, and a dark jacket.', a5: 'A short black beard, a dark wool hat, a black T-shirt and dark jeans.', a6: 'Heavy, a beard, a dark wool hat and blue overalls.', a7: 'Older, a dark suit and a tie.', a8: 'Very tall, a beard, a dark cap and an olive T-shirt.', a9: 'Grey hair and a grey beard, a dark red striped shirt and black trousers.', a10: 'Short dark hair, a black beard and a navy blue sweater.', a11: 'A khaki cap, a full beard and a brown jacket with a black vest over it.', a12: 'A woman, brown hair tied back, black clothes.' };
// Their shirts and trousers when two of the same stand in one house.
export const CLOTH = [[1, 1, 1], [0.62, 0.72, 0.95], [1.05, 0.82, 0.62], [0.7, 0.92, 0.72], [0.55, 0.55, 0.58], [1, 0.62, 0.58]];
