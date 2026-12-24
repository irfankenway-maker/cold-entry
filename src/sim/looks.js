// Who is who: the armed ones and the residents. Each house has its own handful of them, so the game only loads the people it needs. The models come from tools/people.py.
import { rng } from '../rng.js';
export const MEN = Array.from({ length: 12 }, (_, i) => `a${i + 1}`), HOME = Array.from({ length: 10 }, (_, i) => `c${i + 1}`);
// Those you are more likely to meet in Singapore.
const HERE = new Set(['a5', 'a9', 'a10', 'c4', 'c5', 'c6', 'c9']);
export function troupe(h, salt = 0) {
  const r = rng((h.seed ?? 1) * 7 + salt * 131 + 5), sg = h.sg && h.land !== 'slum', pick = (L, n) => { const P = L.map((k) => [k, HERE.has(k) ? (sg ? 3 : 0.7) : sg ? 0.6 : 1]), out = []; while (out.length < n && P.length) { let x = r.range(0, P.reduce((s, q) => s + q[1], 0)), i = 0; while (i < P.length - 1 && (x -= P[i][1]) > 0) i++; out.push(P.splice(i, 1)[0][0]); } return out; };
  return { armed: pick(MEN, h.big ? 6 : 5), calm: pick(HOME, 4) };
}
// Their shirts and trousers when two of the same stand in one house.
export const CLOTH = [[1, 1, 1], [0.62, 0.72, 0.95], [1.05, 0.82, 0.62], [0.7, 0.92, 0.72], [0.55, 0.55, 0.58], [1, 0.62, 0.58]];
