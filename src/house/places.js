// Homes in Singapore: how the rooms of each kind lie. Streets and corridors are in front (z = 0), windows look out at the back. No drawing here.
import { RUN, SW } from './size.js';
import { LARGE } from './large.js';
import { WORLD } from './world.js'; import { drill } from './drill.js';
// A seed says which kind it is: below 100000 a townhouse, then one hundred thousand for each kind.
export const KINDS = ['town', 'flat3', 'flat4', 'flat5', 'new4', 'maison', 'terrace', 'semi', 'bungalow', 'block', 'hotel', 'mansion', 'ranch', 'suburb', 'trailer', 'shotgun', 'twoup', 'semiuk', 'council', 'shanty', 'stack', 'bto3', 'bto5', 'exec', 'jumbo', 'drill'];
export const placeOf = (seed) => (seed >= 1e5 ? KINDS[Math.floor(seed / 1e5)] : 0) || 'town';
export const PLACES = {
  town: { name: 'Victorian townhouse', short: 'Townhouse', group: 'uk', size: '8 to 17 rooms' }, twoup: { name: 'Small terraced house', short: 'Two-up two-down', group: 'uk', size: '11 or 15 rooms' }, semiuk: { name: 'Semi-detached house', short: '1930s semi', group: 'uk', size: '12 rooms' }, council: { name: 'Council flat', short: 'Council flat', group: 'uk', size: '9 rooms' },
  ranch: { name: 'Ranch house', short: 'Ranch house', group: 'us', size: '11 rooms' }, suburb: { name: 'Two-storey house', short: 'Two-storey house', group: 'us', size: '15 rooms' }, trailer: { name: 'Mobile home', short: 'Trailer', group: 'us', size: '7 or 8 rooms' }, shotgun: { name: 'Shotgun house', short: 'Shotgun house', group: 'us', size: '6 or 12 rooms' },
  shanty: { name: 'Shacks on a lane', short: 'Shacks on a lane', group: 'slum', size: '9 or 10 rooms' }, stack: { name: 'Stacked rooms', short: 'Stacked rooms', group: 'slum', size: '14 rooms' },
  bto3: { name: 'Three-room BTO flat', short: '3-room BTO', group: 'bto', size: '70 m², 2 bedrooms' }, new4: { name: 'Four-room BTO flat', short: '4-room BTO', group: 'bto', size: '105 m², 3 bedrooms' }, bto5: { name: 'Five-room BTO flat', short: '5-room BTO', group: 'bto', size: '120 m², 3 bedrooms' },
  flat3: { name: 'Three-room resale flat', short: '3-room resale', group: 'hdb', size: '75 m², 1 or 2 bedrooms' }, flat4: { name: 'Four-room resale flat', short: '4-room resale', group: 'hdb', size: '110 m², 2 or 3 bedrooms' }, flat5: { name: 'Five-room resale flat', short: '5-room resale', group: 'hdb', size: '135 m², 2 or 3 bedrooms' }, exec: { name: 'Executive flat', short: 'Executive flat', group: 'hdb', size: '150 m², 3 bedrooms and a study' }, maison: { name: 'HDB maisonette', short: 'Maisonette', group: 'hdb', size: '2 floors, 3 bedrooms' }, jumbo: { name: 'Jumbo flat, two homes joined', short: 'Jumbo flat', group: 'hdb', size: '165 m², 4 bedrooms' },
  terrace: { name: 'Terrace house', short: 'Terrace house', group: 'landed', size: '12 to 17 rooms' }, semi: { name: 'Semi-detached house', short: 'Semi-D', group: 'landed', size: '13 to 18 rooms' }, bungalow: { name: 'Bungalow', short: 'Bungalow', group: 'landed', size: '18 rooms' },
  block: { name: 'Apartment block', short: 'Apartment block', group: 'large', size: '3 floors, 22 rooms' }, hotel: { name: 'Hotel', short: 'Hotel', group: 'large', size: '3 floors, 21 rooms' }, mansion: { name: 'Mansion', short: 'Mansion', group: 'large', size: '3 floors, 20 rooms' }, drill: { name: 'Shooting house', short: 'Shooting house', group: 'range', size: '4 to 12 rooms' },
};
// The categories on the page where you choose a map (src/maps.js). You can wish for a category or for one kind.
export const CATS = [{ id: 'us', name: 'American homes', any: 'Any American home' }, { id: 'uk', name: 'British homes', any: 'Any British home' }, { id: 'slum', name: 'Slums', any: 'Any slum' }, { id: 'large', name: 'Large buildings', any: 'Any large building' }, { id: 'hdb', name: 'HDB resale flats', any: 'Any resale flat' }, { id: 'bto', name: 'HDB BTO flats', any: 'Any BTO flat' }, { id: 'landed', name: 'Landed homes', any: 'Any landed home' }].map((c) => ({ ...c, kinds: KINDS.filter((k) => PLACES[k].group === c.id).sort((a, b) => (c.id === 'bto' ? ['bto3', 'new4', 'bto5'].indexOf(a) - ['bto3', 'new4', 'bto5'].indexOf(b) : 0)) }));
// The numbers on the door, the gate and the block opposite. The address uses the same ones.
export const unitOf = (s) => 100 + ((s * 7) % 180), numberOf = (s) => 2 + ((s * 3) % 90), blockOf = (s) => 100 + (s % 397);
// Kinds to pick from for what the player asked for: homes come up more often than large buildings.
const POOL = { hdb: ['flat3', 'flat4', 'flat4', 'flat5', 'exec', 'maison', 'jumbo'], bto: ['bto3', 'new4', 'new4', 'bto5'], landed: ['terrace', 'semi', 'bungalow'], us: ['ranch', 'suburb', 'suburb', 'trailer', 'shotgun', 'shotgun'], uk: ['town', 'twoup', 'semiuk', 'council'], slum: ['shanty', 'shanty', 'stack'], large: ['block', 'hotel', 'mansion'] }, SMALL = ['town', 'town', 'flat4', 'flat5', 'new4', 'terrace', 'ranch', 'trailer', 'twoup', 'shanty'], ALL = [...['ranch', 'suburb', 'twoup', 'semiuk', 'stack', 'shanty'].flatMap((k) => [k, k]), 'trailer', 'shotgun', 'council', 'town', 'town', 'flat3', 'flat4', 'flat5', 'exec', 'jumbo', 'bto3', 'new4', 'bto5', 'maison', 'maison', 'terrace', 'terrace', 'semi', 'semi', 'bungalow', 'bungalow', ...['block', 'hotel', 'mansion'].flatMap((k) => [k, k, k, k, k])];
export const pool = (wish, small) => POOL[wish] || (KINDS.includes(wish) ? [wish] : small ? SMALL : ALL);
// What is written over the door of a hotel, and the name of a block.
export const nameOf = (s) => ['SEROJA', 'KENARI', 'MERANTI', 'CEMPAKA', 'ORKID', 'TEMBUSU', 'KEMUNING', 'MERBAH'][(s * 5) % 8];
export const isFlat = (k) => ['hdb', 'bto'].includes(PLACES[k]?.group) || k === 'council';
const PASS = 1.36, BACK = 1.36, HL = PASS + RUN + BACK; // passage, landing behind the stairs, and the whole stair hall
// Each gives rooms by name: [type, floor, x0, z0, x1, z1, extras], the ways between them [from, to, 'door' | 'arch' | 'wide' | 'open' (no wall left), where it may be], and where you come in.
export const MAKE = {
  // HDB flats: one large room to live and eat in, the passage open to it, a yard behind the kitchen. `of` says which room a corner belongs to, so a flat counts as five to seven rooms.
  // Some owners took a bedroom wall down (`nook`), and the living room is larger still. Older: the bathroom is behind the kitchen.
  flat3(r) {
    const L = r.range(4.3, 4.7), W = L + r.range(3.4, 3.7), one = r.chance(0.35), a = one ? r.range(4.7, 5.1) : r.range(5.3, 5.8), D = a + r.range(3.7, 4.0), p = r.range(2.95, 3.2), q = p + PASS, w = r.range(1.6, 1.75), kitchen = ['kitchen', 0, w, a, L, D], bath = ['bathroom', 0, 0, a, w, D];
    if (one) return { W, D, n: 1, R: { living: ['living', 0, 0, 0, W, a, { dine: 1 }], kitchen, bath, bed: ['bedroom', 0, L, a, W, D] }, way: [['living', 'kitchen', 'open'], ['kitchen', 'bath', 'door'], ['living', 'bed', 'door']], front: 'living' };
    return { W, D, n: 1, R: { living: ['living', 0, 0, 0, L, a, { dine: 1 }], kitchen, bath, bed2: ['bedroom_s', 0, L, 0, W, p], pass: ['hall', 0, L, p, W, q, { of: 'living' }], bed: ['bedroom', 0, L, q, W, D] }, way: [['living', 'kitchen', r.chance(0.5) ? 'wide' : 'door'], ['kitchen', 'bath', 'door'], ['living', 'pass', 'open'], ['pass', 'bed2', 'door'], ['pass', 'bed', 'door']], front: 'living' };
  },
  flat4: (r) => slab(r, false), flat5: (r) => slab(r, true),
  // The lift lobby in front, living room and bedrooms along the windows, and a shelter with a steel door.
  new4: (r) => fresh(r, r.range(3.7, 4.1), r.range(2.95, 3.1), r.range(3.2, 3.5), r.range(2.95, 3.15), r.range(3.6, 3.9), r.range(2.65, 2.75)),
  bto5: (r) => fresh(r, r.range(4.6, 5.0), r.range(3.05, 3.2), r.range(3.4, 3.6), r.range(3.1, 3.25), r.range(3.8, 4.0), r.range(2.85, 3.0)),
  // The small new flat: a shelter by the door, and a bathroom for the main bedroom.
  bto3(r) {
    const L = r.range(3.8, 4.1), k = r.range(2.75, 2.9), e = r.range(1.7, 1.85), D = k + PASS + r.range(3.2, 3.5), x2 = L + r.range(2.15, 2.25), x3 = x2 + 1.75, M = x2 + 1.24, W = x3 + r.range(2.2, 2.4), y = r.range(1.3, 1.36), R = {
      shelter: ['storage', 0, 0, 0, 1.75, e, { shelter: 1, of: 'living' }], foyer: ['hall', 0, 1.75, 0, L, e, { of: 'living' }], living: ['living', 0, 0, e, L, D, { dine: 1 }], kitchen: ['kitchen', 0, L, 0, x2, k], yard: ['utility', 0, x2, 0, x3, y, { of: 'kitchen' }], bath: ['bathroom', 0, x2, y, x3, k], ensuite: ['bathroom', 0, x3, 0, W, k, { of: 'bed' }], pass: ['hall', 0, L, k, M, k + PASS, { of: 'living' }], bed2: [r.chance(0.25) ? 'study' : 'bedroom_s', 0, L, k + PASS, M, D], bed: ['bedroom', 0, M, k, W, D] };
    return { W, D, n: 1, R, way: [['foyer', 'living', 'open'], ['foyer', 'shelter', 'door'], ['foyer', 'kitchen', 'arch'], ['kitchen', 'yard', 'door'], ['living', 'pass', 'open'], ['pass', 'bath', 'door'], ['pass', 'bed2', 'door'], ['pass', 'bed', 'door'], ['bed', 'ensuite', 'door']], front: 'foyer' };
  },
  // From the eighties and nineties: a study on the corridor, and the main bedroom at the very back.
  exec(r) {
    const L = r.range(4.7, 5.1), b = r.range(3.3, 3.5), W = L + 2 * b, a = r.range(7.6, 8.3), y = a + r.range(2.8, 3.1), D = y + r.range(1.65, 1.8), p = r.range(3.1, 3.3), q = p + PASS, X = L + b * r.range(0.86, 1), g = L + PASS, m = q + r.range(3.0, 3.2), u = m + r.range(1.95, 2.1), w = g + r.range(2.15, 2.4), nook = r.chance(0.4), R = {
      living: ['living', 0, 0, 0, L, a, { dine: nook ? 0 : 1 }], kitchen: ['kitchen', 0, 0, a, L, y], yard: ['utility', 0, 0, y, L, D, { of: 'kitchen' }], study: nook ? ['dining', 0, L, 0, X, p, { of: 'living' }] : ['study', 0, L, 0, X, p], bed3: ['bedroom_s', 0, X, 0, W, p], pass: ['hall', 0, L, p, W, q, { of: 'living' }], back: ['hall', 0, L, q, g, u, { of: 'living' }], bed2: ['bedroom', 0, g, q, W, m], bath: ['bathroom', 0, g, m, w, u], ensuite: ['bathroom', 0, w, m, W, u, { tub: 1, of: 'bed' }], bed: ['bedroom', 0, L, u, W, D] };
    return { W, D, n: 1, R, more: 1, way: [['living', 'kitchen', r.chance(0.5) ? 'wide' : 'arch'], ['kitchen', 'yard', 'wide'], ['living', 'pass', 'open'], nook ? ['living', 'study', 'open'] : ['pass', 'study', 'door'], ['pass', 'bed3', 'door'], ['pass', 'back', 'open'], ['back', 'bed2', 'door'], ['back', 'bath', 'door'], ['back', 'bed', 'door'], ['bed', 'ensuite', 'door']], front: 'living' };
  },
  // Two old flats with the wall between them knocked through: one very large living room, bedrooms at both ends.
  jumbo(r) {
    const A = r.range(3.5, 3.8), M = A + r.range(4.0, 4.3), B = M + r.range(4.0, 4.3), W = B + r.range(3.5, 3.8), p = r.range(3.1, 3.3), q = p + PASS, a = r.range(5.2, 5.6), y = a + r.range(2.9, 3.2), D = y + r.range(1.65, 1.8), v = q + r.range(1.95, 2.1), u = D - r.range(1.9, 2.05), R = {
      bed2: ['bedroom_s', 0, 0, 0, A, p], pass: ['hall', 0, 0, p, A, q, { of: 'living' }], bed: ['bedroom', 0, 0, q, A, u], ensuite: ['bathroom', 0, 0, u, A, D, { tub: 1, of: 'bed' }], living: ['living', 0, A, 0, B, a], kitchen: ['kitchen', 0, A, a, M, y], yard: ['utility', 0, A, y, M, D, { of: 'kitchen' }],
      dining: ['dining', 0, M, a, B, D, { of: 'living' }], bed3: ['bedroom', 0, B, 0, W, p], hall2: ['hall', 0, B, p, W, q, { of: 'living' }], bath: ['bathroom', 0, B, q, W, v], bed4: ['bedroom_s', 0, B, v, W, D] };
    return { W, D, n: 1, R, more: 2, way: [['living', 'pass', 'open'], ['pass', 'bed2', 'door'], ['pass', 'bed', 'door'], ['bed', 'ensuite', 'door'], ['living', 'kitchen', r.chance(0.5) ? 'wide' : 'arch'], ['kitchen', 'yard', 'wide'], ['living', 'dining', 'open'], ['living', 'hall2', 'open'], ['hall2', 'bed3', 'door'], ['hall2', 'bath', 'door'], ['dining', 'bed4', 'door']], front: 'living' };
  },
  // Two floors inside one flat.
  maison(r) {
    const W = r.range(7.5, 8.2), e = HL, D = e + r.range(4.6, 5.0), w = r.range(1.7, 1.9), y = W - 1.9, m = e - 2.2, x = SW + 1.95, g = r.range(3.3, 3.6), R = {
      living: ['living', 0, SW, 0, W, e, { dine: 1 }], hall: ['hall', 0, 0, 0, SW, e, { st: 1, of: 'living' }], wc: ['wc', 0, 0, e, w, e + 2.0, { of: 'kitchen' }], store: ['storage', 0, 0, e + 2.0, w, D, { shelter: 1, of: 'kitchen' }], kitchen: ['kitchen', 0, w, e, y, D], yard: ['utility', 0, y, e, W, D, { of: 'kitchen' }],
      hall1: ['hall', 1, 0, 0, SW, e, { st: 1, of: 'living' }], bed: ['bedroom', 1, SW, 0, W, m], bath: ['bathroom', 1, SW, m, x, e], ensuite: ['bathroom', 1, x, m, W, e, { of: 'bed' }], pass: ['hall', 1, 0, e, g, e + PASS, { of: 'living' }], bed2: ['bedroom_s', 1, 0, e + PASS, g, D], bed3: ['bedroom', 1, g, e, W, D] };
    return { W, D, n: 2, R, st: { x: 0, a: PASS }, way: [['living', 'hall', 'open', [0, PASS + 0.3]], ['living', 'kitchen', r.chance(0.5) ? 'wide' : 'arch'], ['kitchen', 'wc', 'door'], ['kitchen', 'store', 'door'], ['kitchen', 'yard', 'door'], ['hall1', 'bed', 'door'], ['hall1', 'bath', 'door'], ['bed', 'ensuite', 'door'], ['hall1', 'pass', 'arch'], ['pass', 'bed2', 'door'], ['pass', 'bed3', 'door']], front: 'living' };
  },
  ...LARGE, ...WORLD, drill,
  terrace: (r) => landed(r, r.range(6.2, 6.8), r.chance(0.45) ? 3 : 2, { x0: 'party', x1: 'party' }), semi: (r) => landed(r, r.range(7.8, 8.8), r.chance(0.35) ? 3 : 2, { x0: 'party', x1: 'open' }),
  // Stands by itself: rooms on both sides of the stairs.
  bungalow(r) {
    const c = r.range(4.9, 5.5), k = c + SW, W = k + r.range(4.7, 5.2), h0 = r.range(2.2, 2.5), a = h0 + PASS, e = h0 + HL, D = e + r.range(2.4, 2.9), u = r.range(5.8, 6.4), v = r.range(4.3, 4.8), s = W - r.range(2.1, 2.3), t = r.range(h0 + PASS + 0.5, h0 + PASS + 1.4), g = k + 2.1, j = e - BACK - 0.05, i = j - 2.0, R = {
      foyer: ['hall', 0, c, 0, k, h0], hall: ['hall', 0, c, h0, k, e, { st: 1 }], living: ['living', 0, 0, 0, c, u], guest: [r.chance(0.5) ? 'study' : 'bedroom', 0, 0, u, c, D], wc: ['wc', 0, c, e, k, D], dining: ['dining', 0, k, 0, W, v], kitchen: ['kitchen', 0, k, v, s, D], yard: ['utility', 0, s, v, W, v + 2.2], maid: ['bedroom_s', 0, s, v + 2.2, W, D],
      hall1: ['hall', 1, c, h0, k, e, { st: 1 }], nook: ['study', 1, c, 0, k, h0], bedA: ['bedroom', 1, 0, 0, c, t], bed: ['bedroom', 1, 0, t, c, D], ensuite: ['bathroom', 1, c, e, k, D, { tub: 1 }], bedC: ['bedroom', 1, k, 0, W, i], bath: ['bathroom', 1, k, i, g, j], family: ['study', 1, k, j, g, D], bedD: ['bedroom_s', 1, g, i, W, D] };
    return { W, D, n: 2, R, sides: { x0: 'open', x1: 'open' }, st: { x: c, a }, more: 1, way: [['foyer', 'living', 'wide'], ['foyer', 'dining', 'wide'], ['foyer', 'hall', 'wide'], ['hall', 'kitchen', 'door'], ['dining', 'kitchen', 'door'], ['living', 'guest', 'door'], ['hall', 'wc', 'door'], ['kitchen', 'yard', 'door'], ['kitchen', 'maid', 'door'], ['hall1', 'nook', 'door'], ['hall1', 'bedA', 'door', [h0, a]], ['hall1', 'bed', 'door', [a + RUN, e]], ['bed', 'ensuite', 'door'], ['hall1', 'bedC', 'door'], ['hall1', 'bath', 'door'], ['hall1', 'family', 'arch'], ['family', 'bedD', 'door']], front: 'foyer' };
  },
};
// A long block with an open corridor: bedrooms look onto it, kitchen and yard are at the back.
function slab(r, five) {
  const L = five ? r.range(4.7, 5.1) : r.range(4.4, 4.8), b = r.range(3.1, 3.3) + (five ? 0.2 : 0), W = L + 2 * b, a = five ? r.range(7.3, 7.8) : r.range(5.6, 6.2), y = a + r.range(2.6, 2.9), D = y + r.range(1.5, 1.65), p = r.range(2.95, 3.2), q = p + PASS, X = L + b, w = L + 1.85, m = q + 2.05, nook = r.chance(0.4), R = {
    living: ['living', 0, 0, 0, L, a, { dine: nook ? 0 : 1 }], kitchen: ['kitchen', 0, 0, a, L, y], yard: ['utility', 0, 0, y, L, D, { of: 'kitchen' }], bed3: nook ? ['dining', 0, L, 0, X, p, { of: 'living' }] : ['bedroom_s', 0, L, 0, X, p], bed2: [r.chance(0.8) ? 'bedroom_s' : 'study', 0, X, 0, W, p], pass: ['hall', 0, L, p, W, q, { of: 'living' }], bath: ['bathroom', 0, L, q, w, m] };
  if (five) { R.study = ['study', 0, L, m + 1.95, W, D, { of: 'bed' }]; R.ensuite = ['bathroom', 0, L, m, w, m + 1.95, { of: 'bed' }]; R.bed = ['bedroom', 0, w, q, W, m + 1.95]; } else { R.ensuite = ['bathroom', 0, L, m, w, D, { of: 'bed' }]; R.bed = ['bedroom', 0, w, q, W, D]; }
  return { W, D, n: 1, R, way: [['living', 'kitchen', r.pick(['open', 'wide', 'arch', 'door'])], ...(five ? [['bed', 'study', r.chance(0.5) ? 'wide' : 'door']] : []), ['kitchen', 'yard', r.chance(0.5) ? 'wide' : 'door'], ['living', 'pass', 'open'], nook ? ['living', 'bed3', 'open'] : ['pass', 'bed3', 'door'], ['pass', 'bed2', 'door'], ['pass', 'bath', 'door'], ['pass', 'bed', 'door'], ['bed', 'ensuite', 'door']], front: 'living' };
}
// The larger new flats: the living room runs from the front door to the windows, wet rooms and the shelter lie in a row along the lobby, bedrooms along the windows.
function fresh(r, L, b, c, k, d, x) {
  const M = L + 2 * b, W = M + c, q = k + PASS, D = q + d, x2 = L + x, x3 = x2 + 1.85, x4 = Math.max(x3 + 1.85, W - 2.6), y = r.range(1.45, 1.55), nook = r.chance(0.35), R = {
    living: ['living', 0, 0, 0, L, D, { dine: nook ? 0 : 1 }], kitchen: ['kitchen', 0, L, 0, x2, k], yard: ['utility', 0, x2, 0, x3, y, { of: 'kitchen' }], bath: ['bathroom', 0, x2, y, x3, k], shelter: ['storage', 0, x3, 0, x4, k, { shelter: 1, of: 'living' }], ensuite: ['bathroom', 0, x4, 0, W, k, { of: 'bed' }], pass: ['hall', 0, L, k, M, q, { of: 'living' }], bed3: nook ? ['dining', 0, L, q, L + b, D, { of: 'living' }] : ['bedroom_s', 0, L, q, L + b, D], bed2: [r.chance(0.3) ? 'study' : 'bedroom_s', 0, L + b, q, M, D], bed: ['bedroom', 0, M, k, W, D] };
  return { W, D, n: 1, R, way: [['living', 'kitchen', r.chance(0.5) ? 'open' : 'wide'], ['kitchen', 'yard', 'door'], ['living', 'pass', 'open'], ['pass', 'bath', 'door'], ['pass', 'shelter', 'door'], nook ? ['living', 'bed3', 'open'] : ['pass', 'bed3', 'door'], ['pass', 'bed2', 'door'], ['pass', 'bed', 'door'], ['bed', 'ensuite', 'door']], front: 'living' };
}
// Long and narrow, living room in front, stairs against the shared wall, kitchen and the helper's room at the back.
function landed(r, W, n, sides) {
  const a0 = r.range(4.6, 5.3), e = a0 + HL, D = e + r.range(4.1, 4.6), s = r.range(2.15, 2.35), m = e + 1.75, u = a0 + 2.25, w = W - 2.15, x = r.range(3.1, 3.4), a = a0 + PASS, R = {
    living: ['living', 0, 0, 0, W, a0], hall: ['hall', 0, 0, a0, SW, e, { st: 1 }], dining: ['dining', 0, SW, a0, W, e], wc: ['bathroom', 0, 0, e, s, m], maid: ['bedroom_s', 0, 0, m, s, D], kitchen: ['kitchen', 0, s, e, W, D],
    hall1: ['hall', 1, 0, a0, SW, e, { st: 1 }], bed: ['bedroom', 1, 0, 0, W, a0], ensuite: ['bathroom', 1, SW, a0, W, u, { tub: 1 }], family: ['living', 1, SW, u, W, e], bed2: ['bedroom', 1, 0, e, x, D], bed3: ['bedroom_s', 1, x, e, W, D] }, way = [['living', 'hall', 'wide'], ['living', 'dining', 'wide'], ['hall', 'dining', 'wide', [a + RUN, e]], ['hall', 'wc', 'door'], ['kitchen', 'maid', 'door'], ['dining', 'kitchen', r.chance(0.5) ? 'door' : 'arch'], ['hall1', 'bed', 'door'], ['bed', 'ensuite', 'door'], ['hall1', 'family', 'arch'], ['hall1', 'bed2', 'door'], ['family', 'bed3', 'door']];
  if (w - SW > 2.6) { R.family = ['study', 1, SW, u, w, e]; R.bath = ['bathroom', 1, w, u, W, e]; way.push(['family', 'bath', 'door']); }
  if (n > 2) { Object.assign(R, { hall2: ['hall', 2, 0, a0, SW, e, { st: 1 }], top: ['bedroom', 2, 0, 0, W, a0], loft: ['study', 2, SW, a0, W, e], bath2: ['bathroom', 2, 0, e, 2.4, D], laundry: ['utility', 2, 2.4, e, W, D] }); way.push(['hall2', 'top', 'door'], ['hall2', 'loft', 'arch'], ['hall2', 'bath2', 'door'], ['loft', 'laundry', 'door']); }
  return { W, D, n, R, sides, st: { x: 0, a }, way, front: 'living', at: [W * 0.5, W - 0.72] };
}
