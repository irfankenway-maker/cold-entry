// Homes in Singapore: how the rooms of each kind lie. Streets and corridors are in front (z = 0), windows look out at the back. No drawing here.
import { RUN, SW } from './size.js';
import { LARGE } from './large.js';
import { WORLD } from './world.js';
// A seed says which kind it is: below 100000 a townhouse, then one hundred thousand for each kind.
export const KINDS = ['town', 'flat3', 'flat4', 'flat5', 'new4', 'maison', 'terrace', 'semi', 'bungalow', 'block', 'hotel', 'mansion', 'ranch', 'suburb', 'trailer', 'shotgun', 'twoup', 'semiuk', 'council', 'shanty', 'stack'];
export const placeOf = (seed) => (seed >= 1e5 ? KINDS[Math.floor(seed / 1e5)] : 0) || 'town';
export const PLACES = {
  town: { name: 'Victorian townhouse', short: 'Townhouse', group: 'uk', size: '8 to 17 rooms' }, twoup: { name: 'Small terraced house', short: 'Two-up two-down', group: 'uk', size: '11 or 15 rooms' }, semiuk: { name: 'Semi-detached house', short: '1930s semi', group: 'uk', size: '12 rooms' }, council: { name: 'Council flat', short: 'Council flat', group: 'uk', size: '9 rooms' },
  ranch: { name: 'Ranch house', short: 'Ranch house', group: 'us', size: '11 rooms' }, suburb: { name: 'Two-storey house', short: 'Two-storey house', group: 'us', size: '15 rooms' }, trailer: { name: 'Mobile home', short: 'Trailer', group: 'us', size: '7 or 8 rooms' }, shotgun: { name: 'Shotgun house', short: 'Shotgun house', group: 'us', size: '6 or 12 rooms' },
  shanty: { name: 'Shacks on a lane', short: 'Shacks on a lane', group: 'slum', size: '9 or 10 rooms' }, stack: { name: 'Stacked rooms', short: 'Stacked rooms', group: 'slum', size: '14 rooms' },
  flat3: { name: 'Three-room HDB flat', short: 'Three-room flat', group: 'hdb', size: '8 rooms' }, flat4: { name: 'Four-room HDB flat', short: 'Four-room flat', group: 'hdb', size: '11 rooms' }, flat5: { name: 'Five-room HDB flat', short: 'Five-room flat', group: 'hdb', size: '13 rooms' }, new4: { name: 'New HDB flat', short: 'New flat', group: 'hdb', size: '10 or 11 rooms' }, maison: { name: 'HDB maisonette', short: 'Maisonette', group: 'hdb', size: '13 rooms' },
  terrace: { name: 'Terrace house', short: 'Terrace house', group: 'landed', size: '12 to 17 rooms' }, semi: { name: 'Semi-detached house', short: 'Semi-D', group: 'landed', size: '13 to 18 rooms' }, bungalow: { name: 'Bungalow', short: 'Bungalow', group: 'landed', size: '18 rooms' },
  block: { name: 'Apartment block', short: 'Apartment block', group: 'large', size: '15 rooms' }, hotel: { name: 'Hotel', short: 'Hotel', group: 'large', size: '15 rooms' }, mansion: { name: 'Mansion', short: 'Mansion', group: 'large', size: '14 rooms' },
};
// The categories on the page where you choose a map (src/maps.js). You can wish for a category or for one kind.
export const CATS = [{ id: 'us', name: 'American homes', any: 'Any American home' }, { id: 'uk', name: 'British homes', any: 'Any British home' }, { id: 'slum', name: 'Slums', any: 'Any slum' }, { id: 'large', name: 'Large buildings', any: 'Any large building' }, { id: 'hdb', name: 'HDB flats', any: 'Any HDB flat' }, { id: 'landed', name: 'Landed homes', any: 'Any landed home' }].map((c) => ({ ...c, kinds: KINDS.filter((k) => PLACES[k].group === c.id) }));
// The numbers on the door, the gate and the block opposite. The address uses the same ones.
export const unitOf = (s) => 100 + ((s * 7) % 180), numberOf = (s) => 2 + ((s * 3) % 90), blockOf = (s) => 100 + (s % 397);
// Kinds to pick from for what the player asked for: homes come up more often than large buildings.
const POOL = { hdb: ['flat3', 'flat4', 'flat4', 'flat5', 'new4', 'new4', 'maison'], landed: ['terrace', 'semi', 'bungalow'], us: ['ranch', 'suburb', 'suburb', 'trailer', 'shotgun', 'shotgun'], uk: ['town', 'twoup', 'semiuk', 'council'], slum: ['shanty', 'shanty', 'stack'], large: ['block', 'hotel', 'mansion'] }, SMALL = ['town', 'town', 'flat4', 'flat5', 'new4', 'terrace', 'ranch', 'trailer', 'twoup', 'shanty'], ALL = [...['ranch', 'suburb', 'trailer', 'shotgun', 'twoup', 'semiuk', 'council', 'shanty', 'stack'].flatMap((k) => [k, k]), 'town', 'town', 'shanty', 'flat3', 'flat4', 'flat5', 'new4', 'new4', 'maison', 'maison', 'terrace', 'terrace', 'semi', 'semi', 'bungalow', 'bungalow', 'block', 'block', 'block', 'hotel', 'hotel', 'hotel', 'mansion', 'mansion', 'mansion'];
export const pool = (wish, small) => POOL[wish] || (KINDS.includes(wish) ? [wish] : small ? SMALL : ALL);
// What is written over the door of a hotel, and the name of a block.
export const nameOf = (s) => ['SEROJA', 'KENARI', 'MERANTI', 'CEMPAKA', 'ORKID', 'TEMBUSU', 'KEMUNING', 'MERBAH'][(s * 5) % 8];
export const isFlat = (k) => PLACES[k]?.group === 'hdb' || k === 'council';
const PASS = 1.36, BACK = 1.36, HL = PASS + RUN + BACK; // passage, landing behind the stairs, and the whole stair hall
// Each gives rooms by name: [type, floor, x0, z0, x1, z1, extras], the ways between them [from, to, 'door' | 'arch' | 'wide', where it may be], and where you come in.
export const MAKE = {
  // Older, with the bathroom and toilet behind the kitchen.
  flat3(r) {
    const L = r.range(3.8, 4.2), W = L + r.range(3.1, 3.5), a = r.range(4.8, 5.3), D = a + r.range(3.7, 4.0), p = r.range(2.9, 3.2), q = p + PASS, s = W - 1.45, w = r.range(1.5, 1.65), m = a + (D - a) * 0.52, R = {
      living: ['living', 0, 0, 0, L, a, { dine: 1 }], kitchen: ['kitchen', 0, w, a, L, D], bath: ['bathroom', 0, 0, a, w, m], wc: ['wc', 0, 0, m, w, D], bed2: ['bedroom_s', 0, L, 0, W, p], pass: ['hall', 0, L, p, s, q], store: ['storage', 0, s, p, W, q], bed: ['bedroom', 0, L, q, W, D] };
    return { W, D, n: 1, R, way: [['living', 'kitchen', r.chance(0.5) ? 'arch' : 'door'], ['kitchen', 'bath', 'door'], ['kitchen', 'wc', 'door'], ['living', 'pass', 'wide'], ['pass', 'bed2', 'door'], ['pass', 'bed', 'door'], ['pass', 'store', 'door']], front: 'living' };
  },
  flat4: (r) => slab(r, false), flat5: (r) => slab(r, true),
  // The lift lobby in front, living room and bedrooms along the windows, and a shelter with a steel door.
  new4(r) {
    const L = r.range(3.5, 3.9), b = r.range(2.95, 3.1), W = L + b * 2 + r.range(3.2, 3.5), k = r.range(2.95, 3.15), D = k + PASS + r.range(3.5, 3.9), x2 = L + r.range(2.6, 2.75), x3 = x2 + 1.8, x4 = x3 + 1.85, M = L + 2 * b, y = r.range(1.45, 1.55), split = r.chance(0.5), R = {
      ...(split ? { dining: ['dining', 0, 0, 0, L, k], living: ['living', 0, 0, k, L, D] } : { living: ['living', 0, 0, 0, L, D, { dine: 1 }] }), kitchen: ['kitchen', 0, L, 0, x2, k], yard: ['utility', 0, x2, 0, x3, y], bath: ['bathroom', 0, x2, y, x3, k], shelter: ['storage', 0, x3, 0, x4, k, { shelter: 1 }], ensuite: ['bathroom', 0, x4, 0, W, k], pass: ['hall', 0, L, k, M, k + PASS], bed3: ['bedroom_s', 0, L, k + PASS, L + b, D], bed2: [r.chance(0.3) ? 'study' : 'bedroom_s', 0, L + b, k + PASS, M, D], bed: ['bedroom', 0, M, k, W, D] };
    return { W, D, n: 1, R, way: [[split ? 'dining' : 'living', 'kitchen', 'wide'], ...(split ? [['dining', 'living', 'wide']] : []), ['kitchen', 'yard', 'door'], ['living', 'pass', 'wide'], ['pass', 'bath', 'door'], ['pass', 'shelter', 'door'], ['pass', 'bed3', 'door'], ['pass', 'bed2', 'door'], ['pass', 'bed', 'door'], ['bed', 'ensuite', 'door']], front: split ? 'dining' : 'living' };
  },
  // Two floors inside one flat.
  maison(r) {
    const W = r.range(7.5, 8.2), e = HL, D = e + r.range(4.6, 5.0), w = r.range(1.7, 1.9), y = W - 1.9, m = e - 2.2, x = SW + 1.95, g = r.range(3.3, 3.6), R = {
      living: ['living', 0, SW, 0, W, e, { dine: 1 }], hall: ['hall', 0, 0, 0, SW, e, { st: 1 }], wc: ['wc', 0, 0, e, w, e + 2.0], store: ['storage', 0, 0, e + 2.0, w, D, { shelter: 1 }], kitchen: ['kitchen', 0, w, e, y, D], yard: ['utility', 0, y, e, W, D],
      hall1: ['hall', 1, 0, 0, SW, e, { st: 1 }], bed: ['bedroom', 1, SW, 0, W, m], bath: ['bathroom', 1, SW, m, x, e], ensuite: ['bathroom', 1, x, m, W, e], pass: ['hall', 1, 0, e, g, e + PASS], bed2: ['bedroom_s', 1, 0, e + PASS, g, D], bed3: ['bedroom', 1, g, e, W, D] };
    return { W, D, n: 2, R, st: { x: 0, a: PASS }, way: [['living', 'hall', 'wide', [0, PASS + 0.3]], ['living', 'kitchen', 'arch'], ['kitchen', 'wc', 'door'], ['kitchen', 'store', 'door'], ['kitchen', 'yard', 'door'], ['hall1', 'bed', 'door'], ['hall1', 'bath', 'door'], ['bed', 'ensuite', 'door'], ['hall1', 'pass', 'arch'], ['pass', 'bed2', 'door'], ['pass', 'bed3', 'door']], front: 'living' };
  },
  ...LARGE, ...WORLD,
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
  const L = five ? r.range(4.1, 4.5) : r.range(3.8, 4.2), b = r.range(2.85, 3.05) + (five ? 0.25 : 0), W = L + 2 * b, l = five ? r.range(4.3, 4.6) : 0, a = five ? l + r.range(2.9, 3.2) : r.range(5.0, 5.5), y = a + r.range(2.5, 2.8), D = y + r.range(1.5, 1.65), p = r.range(2.95, 3.2), q = p + PASS, X = L + b, s = X + (W - X) - 1.5, w = L + 1.75, m = q + 2.05, x = L * 0.52, R = {
    ...(five ? { living: ['living', 0, 0, 0, L, l], dining: ['dining', 0, 0, l, L, a] } : { living: ['living', 0, 0, 0, L, a, { dine: 1 }] }), kitchen: ['kitchen', 0, 0, a, L, y], yard: ['utility', 0, 0, y, x, D], wc: ['bathroom', 0, x, y, L, D], bed3: ['bedroom_s', 0, L, 0, X, p], bed2: [five || r.chance(0.7) ? 'bedroom_s' : 'study', 0, X, 0, W, p], pass: ['hall', 0, L, p, s, q], store: ['storage', 0, s, p, W, q, { shelter: r.chance(0.5) ? 1 : 0 }], bath: ['bathroom', 0, L, q, w, m] };
  if (five) { R.study = ['study', 0, L, m + 1.9, W, D]; R.ensuite = ['bathroom', 0, L, m, w, m + 1.9]; R.bed = ['bedroom', 0, w, q, W, m + 1.9]; } else { R.ensuite = ['bathroom', 0, L, m, w, D]; R.bed = ['bedroom', 0, w, q, W, D]; }
  return { W, D, n: 1, R, way: [...(five ? [['living', 'dining', 'wide'], ['dining', 'kitchen', 'arch'], ['bed', 'study', 'door']] : [['living', 'kitchen', r.chance(0.6) ? 'arch' : 'door']]), ['kitchen', 'yard', 'door'], ['kitchen', 'wc', 'door'], ['living', 'pass', 'wide'], ['pass', 'bed3', 'door'], ['pass', 'bed2', 'door'], ['pass', 'store', 'door'], ['pass', 'bath', 'door'], ['pass', 'bed', 'door'], ['bed', 'ensuite', 'door']], front: 'living' };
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
