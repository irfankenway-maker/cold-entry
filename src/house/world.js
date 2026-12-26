// Homes in America and Britain, and the slums: how the rooms of each kind lie. The same way of writing them down as in places.js. No drawing here.
import { RUN, SW } from './size.js';
const P = 1.36, B = 1.36, HL = P + RUN + B; // in front of the stairs, behind them, and the whole hall
const OPEN = { x0: 'open', x1: 'open' };
export const WORLD = {
  // America. One floor: garage, the big family rooms in the middle, bedrooms at the far end.
  ranch(r) {
    const g = r.range(5.2, 5.8), D = r.range(8.4, 9.4), c = g + r.range(4.7, 5.4), u = r.range(6.1, 6.5), a = r.range(4.6, 5.2), p = r.range(3.0, 3.3), q = p + P, x = c + r.range(3.0, 3.3), W = x + r.range(3.6, 4.1), s = c + r.range(2.0, 2.3), t = W - r.range(1.9, 2.1), swap = r.chance(0.5), R = {
      garage: ['garage', 0, 0, 0, g, u], laundry: ['utility', 0, 0, u, g * 0.52, D], den: [r.pick(['study', 'storage']), 0, g * 0.52, u, g, D], living: ['living', 0, g, 0, c, a], kitchen: ['kitchen', 0, g, a, c, D, { dine: 1 }],
      pass: ['hall', 0, c, p, t, q], bed2: ['bedroom_s', 0, c, 0, x, p], bed3: [swap ? 'study' : 'bedroom_s', 0, x, 0, W, p], closet: ['storage', 0, t, p, W, q], bath: ['bathroom', 0, c, q, s, D, { tub: 1 }], bed: ['bedroom', 0, s, q, W, D] };
    return { W, D, n: 1, R, sides: OPEN, more: 1, way: [['living', 'kitchen', 'wide'], ['kitchen', 'den', 'door'], ['den', 'laundry', 'door'], ['laundry', 'garage', 'door'], ['living', 'garage', 'door'], ['living', 'pass', 'arch'], ['pass', 'bed2', 'door'], ['pass', 'bed3', 'door'], ['pass', 'closet', 'door'], ['pass', 'bath', 'door'], ['pass', 'bed', 'door']], front: 'living' };
  },
  // Two floors with the garage built in and the bedrooms upstairs.
  suburb(r) {
    const c = r.range(5.4, 5.9), k = c + SW, W = k + r.range(4.4, 5.0), f = r.range(1.5, 1.8), a = f + P, e = f + HL, D = e + r.range(2.3, 2.7), u = r.range(6.0, 6.3), v = r.range(4.0, 4.6), t = r.range(a + 0.4, a + 1.2), i = r.range(3.6, 4.0), j = i + r.range(1.95, 2.15), R = {
      foyer: ['hall', 0, c, 0, k, f], hall: ['hall', 0, c, f, k, e, { st: 1 }], garage: ['garage', 0, 0, 0, c, u], den: ['living', 0, 0, u, c, D], wc: ['wc', 0, c, e, k, D], parlour: [r.pick(['dining', 'study']), 0, k, 0, W, v], kitchen: ['kitchen', 0, k, v, W, D, { dine: 1 }],
      hall1: ['hall', 1, c, f, k, e, { st: 1 }], closet: ['storage', 1, c, 0, k, f], bedA: ['bedroom', 1, 0, 0, c, t], bed: ['bedroom', 1, 0, t, c, D], ensuite: ['bathroom', 1, c, e, k, D, { tub: 1 }], bedC: ['bedroom_s', 1, k, 0, W, i], bath: ['bathroom', 1, k, i, W, j, { tub: 1 }], bedD: [r.chance(0.3) ? 'study' : 'bedroom_s', 1, k, j, W, D] };
    return { W, D, n: 2, R, sides: OPEN, st: { x: c, a }, more: 1, way: [['foyer', 'hall', 'wide'], ['foyer', 'parlour', 'wide'], ['parlour', 'kitchen', r.chance(0.5) ? 'arch' : 'door'], ['hall', 'kitchen', 'door'], ['hall', 'garage', 'door', [f, a]], ['hall', 'den', 'door', [a + RUN, e]], ['hall', 'wc', 'door'], ['hall1', 'closet', 'door'], ['hall1', 'bedA', 'door', [f, a]], ['hall1', 'bed', 'door', [a + RUN, e]], ['bed', 'ensuite', 'door'], ['hall1', 'bedC', 'door'], ['hall1', 'bath', 'door'], ['hall1', 'bedD', 'door']], front: 'foyer' };
  },
  // A mobile home: long and thin, everything along one narrow passage.
  trailer(r) {
    const D = r.range(4.4, 4.8), L = r.range(4.6, 5.2), k = L + r.range(3.0, 3.4), q = D - P, b = k + r.range(1.9, 2.1), m = b + r.range(2.9, 3.2), three = r.chance(0.55), y = three ? m + r.range(2.5, 2.8) : m, z = y + r.range(3.2, 3.6), W = z + r.range(1.6, 1.8), R = {
      living: ['living', 0, 0, 0, L, D], kitchen: ['kitchen', 0, L, 0, k, D, { dine: 1 }], pass: ['hall', 0, k, q, y, D], bath: ['bathroom', 0, k, 0, b, q], bed2: ['bedroom_s', 0, b, 0, m, q], ...(three ? { bed3: [r.pick(['bedroom_s', 'storage']), 0, m, 0, y, q] } : {}), bed: ['bedroom', 0, y, 0, z, D], ensuite: ['bathroom', 0, z, 0, W, D] };
    return { W, D, n: 1, R, sides: OPEN, way: [['living', 'kitchen', 'wide'], ['kitchen', 'pass', 'door'], ['pass', 'bath', 'door'], ['pass', 'bed2', 'door'], ...(three ? [['pass', 'bed3', 'door']] : []), ['pass', 'bed', 'door'], ['bed', 'ensuite', 'door']], front: r.chance(0.7) ? 'living' : 'kitchen' };
  },
  // Every room behind the last one, no passage. Half of them are two houses under one roof with doors between.
  shotgun(r) {
    const two = r.chance(0.6), w = r.range(4.2, 4.8), W = two ? w * 2 : w, z1 = r.range(3.9, 4.4), z2 = z1 + r.range(3.4, 3.8), z3 = z2 + 2.1, z4 = z3 + r.range(3.2, 3.6), D = z4 + r.range(2.9, 3.2), R = {}, way = [];
    for (const s of two ? [0, 1] : [0]) { const X = (a, b) => (s ? [W - b, W - a] : [a, b]), N = (t) => t + s, put = (t, type, a, y0, b, y1, o) => { const [p, q] = X(a, b); R[N(t)] = [type, 0, p, y0, q, y1, o]; }, c = r.range(1.75, 1.95);
      put('living', s ? r.pick(['living', 'dining', 'study']) : 'living', 0, 0, w, z1); put('bed', 'bedroom', 0, z1, w, z2); put('bath', 'bathroom', 0, z2, c, z3); put('pass', 'hall', c, z2, w, z3); put('bed2', s ? r.pick(['bedroom_s', 'storage']) : r.pick(['bedroom_s', 'study']), 0, z3, w, z4); put('kitchen', s ? r.pick(['kitchen', 'utility', 'storage']) : 'kitchen', 0, z4, w, D);
      way.push([N('living'), N('bed'), r.chance(0.4) ? 'arch' : 'door'], [N('bed'), N('pass'), 'door'], [N('pass'), N('bath'), 'door'], [N('pass'), N('bed2'), 'door'], [N('bed2'), N('kitchen'), 'door']); }
    if (two) { way.push(['living0', 'living1', r.chance(0.5) ? 'arch' : 'door']); way.push(r.chance(0.5) ? ['kitchen0', 'kitchen1', 'door'] : ['pass0', 'pass1', 'arch']); if (r.chance(0.5)) way.push(['bed20', 'bed21', 'door']); }
    return { W, D, n: 1, R, sides: OPEN, more: two ? 1 : 0, way, front: 'living0' };
  },
  // Britain. A small terrace that opens straight onto the pavement, with the kitchen built on at the back.
  twoup(r) {
    const W = r.range(4.7, 5.2), a0 = r.range(3.6, 4.1), a = a0 + P, e = a0 + HL, D = e + r.range(2.8, 3.2), w = r.range(1.45, 1.6), u = a0 + r.range(3.2, 3.5), x = r.range(2.3, 2.6), attic = r.chance(0.35), R = {
      front: ['living', 0, 0, 0, W, a0], hall: ['hall', 0, 0, a0, SW, e, { st: 1 }], back: [r.pick(['dining', 'dining', 'living']), 0, SW, a0, W, e], wc: ['wc', 0, 0, e, w, D], kitchen: ['kitchen', 0, w, e, W, D],
      hall1: ['hall', 1, 0, a0, SW, e, { st: 1 }], bed: ['bedroom', 1, 0, 0, W, a0], bed2: ['bedroom_s', 1, SW, a0, W, u], box: [r.pick(['study', 'storage']), 1, SW, u, W, e], bath: ['bathroom', 1, 0, e, x, D, { tub: 1 }], bed3: ['bedroom_s', 1, x, e, W, D] }, way = [['front', 'hall', 'door'], ['front', 'back', 'door'], ['hall', 'back', 'door', [a + RUN, e]], ['hall', 'wc', 'door'], ['back', 'kitchen', r.chance(0.5) ? 'arch' : 'door'], ['hall1', 'bed', 'door'], ['hall1', 'bed2', 'door', [a0, u]], ['hall1', 'box', 'door', [u, e]], ['hall1', 'bath', 'door'], ['box', 'bed3', 'door']];
    if (attic) { Object.assign(R, { hall2: ['hall', 2, 0, a0, SW, e, { st: 1 }], loft: ['bedroom', 2, 0, 0, W, a0], eaves: ['storage', 2, SW, a0, W, e], back2: ['study', 2, 0, e, W, D] }); way.push(['hall2', 'loft', 'door'], ['hall2', 'eaves', 'door'], ['hall2', 'back2', 'door']); }
    return { W, D, n: attic ? 3 : 2, R, st: { x: 0, a }, way, front: 'front' };
  },
  // From the 1930s: joined to one neighbour, garden in front, two rooms in a row and the kitchen behind the stairs.
  semiuk(r) {
    const a = r.range(1.7, 2.1), e = a + RUN + B, W = SW + r.range(4.2, 4.7), D = e + r.range(2.9, 3.3), k = r.range(3.1, 3.5), m = e - P, v = m - r.range(1.6, 1.75), x = SW + r.range(1.7, 1.95), s = r.range(2.3, 2.5), R = {
      hall: ['hall', 0, 0, 0, SW, e, { st: 1 }], lounge: ['living', 0, SW, 0, W, v], dining: ['dining', 0, SW, v, W, e], kitchen: ['kitchen', 0, 0, e, k, D], sun: [r.pick(['study', 'utility', 'living']), 0, k, e, W, D],
      hall1: ['hall', 1, 0, 0, SW, e, { st: 1 }], bed: ['bedroom', 1, SW, 0, W, v], bath: ['bathroom', 1, SW, v, W, m, { tub: 1 }], pass: ['hall', 1, SW, m, x, e], airing: ['storage', 1, x, m, W, e], bed3: ['bedroom_s', 1, 0, e, s, D], bed2: ['bedroom', 1, s, e, W, D] };
    return { W, D, n: 2, R, sides: { x0: 'open', x1: 'party' }, st: { x: 0, a }, way: [['hall', 'lounge', 'door'], ['hall', 'dining', 'door', [a + RUN - 0.3, e]], ['lounge', 'dining', r.chance(0.6) ? 'wide' : 'door'], ['hall', 'kitchen', 'door'], ['dining', 'sun', r.chance(0.5) ? 'arch' : 'door'], ['kitchen', 'sun', 'door'], ['hall1', 'bed', 'door'], ['hall1', 'bath', 'door'], ['hall1', 'pass', 'arch'], ['pass', 'airing', 'door'], ['pass', 'bed2', 'door', [s, x]], ['hall1', 'bed3', 'door']], front: 'hall', at: [0.1, 1.5] };
  },
  // A council flat on two floors, reached from an open deck.
  council(r) {
    const W = SW + r.range(4.0, 4.6), a = P, e = HL, D = e + r.range(3.0, 3.4), k = r.range(2.9, 3.2), v = r.range(2.85, 3.05), b = v + r.range(1.65, 1.75), R = {
      hall: ['hall', 0, 0, 0, SW, e, { st: 1 }], kitchen: ['kitchen', 0, SW, 0, W, k], living: ['living', 0, SW, k, W, D, { dine: 1 }], wc: ['wc', 0, 0, e, SW, D],
      hall1: ['hall', 1, 0, 0, SW, e, { st: 1 }], bed: ['bedroom', 1, SW, 0, W, v], bath: ['bathroom', 1, SW, v, W, b, { tub: 1 }], bed2: ['bedroom', 1, SW, b, W, D], bed3: ['bedroom_s', 1, 0, e, SW, D] };
    return { W, D, n: 2, R, st: { x: 0, a }, way: [['hall', 'kitchen', 'door'], ['hall', 'living', 'door', [a + RUN - 0.6, e]], ['kitchen', 'living', r.chance(0.5) ? 'arch' : 'door'], ['hall', 'wc', 'door'], ['hall1', 'bed', 'door'], ['hall1', 'bath', 'door'], ['hall1', 'bed2', 'door', [b, e]], ['hall1', 'bed3', 'door']], front: 'hall', at: [0.1, 1.6] };
  },
  // The slums. Small rooms on both sides of a covered lane, some only reached through others, with holes knocked through walls.
  shanty(r) {
    const l = r.range(2.7, 3.2), k = l + 1.5, m = k + r.range(2.8, 3.2), cross = r.chance(0.5), W = m + r.range(2.6, 3.0), R = {}, way = [], hole = (a, b) => { if (r.chance(0.45)) way.push([a, b, r.chance(0.6) ? 'arch' : 'door']); }, L = [r.range(2.7, 3.2), r.range(2.6, 3.1), r.range(2.6, 3.0)], z = [0, L[0], L[0] + L[1], L[0] + L[1] + L[2]], D = z[3], T = r.shuffle(['bedroom_s', 'storage', 'living']);
    R.lane = ['hall', 0, l, 0, k, D]; for (let i = 0; i < 3; i++) { R['w' + i] = [T[i], 0, 0, z[i], l, z[i + 1]]; way.push(['lane', 'w' + i, r.chance(0.2) ? 'arch' : 'door']); } hole('w0', 'w1'); hole('w1', 'w2');
    if (cross) { // a second lane leads off to the side
      const c = r.range(3.0, 3.5), d = c + 1.45; R.side = ['hall', 0, k, c, W, d]; Object.assign(R, { e0: ['kitchen', 0, k, 0, m, c], e1: [r.pick(['bedroom_s', 'living']), 0, m, 0, W, c], wc: ['wc', 0, k, d, k + 1.7, D], e2: ['bedroom_s', 0, k + 1.7, d, W, D] }); if (D - d > 3.6) { R.wc = ['wc', 0, k, d, k + 1.7, d + 1.8]; R.e3 = ['storage', 0, k, d + 1.8, k + 1.7, D]; way.push(['lane', 'e3', 'door']); } way.push(['lane', 'side', 'wide'], ['side', 'e0', 'door'], ['side', 'e1', 'door'], ['side', 'wc', 'door'], ['side', 'e2', 'door']); hole('e0', 'e1');
    } else { const y1 = r.range(2.7, 3.1), y2 = y1 + r.range(2.6, 3.0), v1 = r.range(3.0, 3.6), v2 = v1 + 1.7; Object.assign(R, { e0: ['kitchen', 0, k, 0, m, y1], e1: ['living', 0, k, y1, m, y2], e2: ['bedroom_s', 0, k, y2, m, D], i0: ['bedroom_s', 0, m, 0, W, v1], wc: ['wc', 0, m, v1, W, v2], i2: [r.pick(['storage', 'bedroom_s']), 0, m, v2, W, D] }); way.push(['lane', 'e0', 'door'], ['lane', 'e1', r.chance(0.3) ? 'arch' : 'door'], ['lane', 'e2', 'door'], ['e0', 'i0', r.chance(0.5) ? 'arch' : 'door'], ['e1', 'wc', 'door'], ['e2', 'i2', 'door']); hole('e0', 'e1'); hole('e1', 'e2'); }
    return { W, D, n: 1, R, way, more: 1, front: 'lane' };
  },
  // Two floors of blocks and metal sheets around a steep stair.
  stack(r) {
    const c = r.range(3.0, 3.5), k = c + SW, W = k + r.range(3.0, 3.5), f = r.range(0.1, 0.7), a = f + P, e = a + RUN + B, D = e + r.range(2.6, 3.0), R = { hall: ['hall', 0, c, 0, k, e, { st: 1 }], hall1: ['hall', 1, c, 0, k, e, { st: 1 }] }, way = [];
    for (const i of [0, 1]) { const h = i ? 'hall1' : 'hall', N = (t) => t + i, z = r.range(a + 1.5, e - 1.5), y = r.range(2.8, 3.6), s = c + r.range(-0.9, -0.2), T = r.shuffle(i ? ['bedroom_s', 'living', 'bedroom_s'] : ['living', 'storage', 'bedroom_s']), third = r.chance(0.5);
      Object.assign(R, { [N('a')]: [T[0], i, 0, 0, c, z], [N('b')]: [T[1], i, 0, z, c, e], [N('c')]: [i ? 'bedroom_s' : 'kitchen', i, k, 0, W, y], [N('d')]: [T[2], i, k, y, W, e], [N('e')]: ['storage', i, 0, e, s, D] });
      if (i) R.f1 = [r.pick(['bedroom', 'study']), 1, s, e, W, D]; else { R.wc = ['wc', 0, s, e, s + 1.75, D]; R.f0 = [r.pick(['utility', 'storage']), 0, s + 1.75, e, W, D]; }
      way.push([h, N('a'), third ? 'door' : 'arch', [0, a + 0.1]], [h, N('b'), 'door', [a + RUN - 0.1, e]], [h, N('c'), 'door'], [h, N('d'), 'door'], [N('b'), N('e'), r.chance(0.5) ? 'arch' : 'door'], ...(i ? [['hall1', 'f1', 'door']] : [['hall', 'wc', 'door'], ['d0', 'f0', 'door']])); if (r.chance(0.4)) way.push([N('a'), N('b'), 'arch']); if (r.chance(0.4)) way.push([N('c'), N('d'), 'arch']); if (i && r.chance(0.4)) way.push(['e1', 'f1', 'arch']); }
    return { W, D, n: 2, R, st: { x: c, a }, way, more: 1, front: 'hall' };
  },
};
// How each of them is made and what stands around it. trim: the fine woodwork of the townhouses instead of the plain one.
export const LANDS = { ranch: 'us', suburb: 'us', trailer: 'us', shotgun: 'us', twoup: 'uk', semiuk: 'uk', council: 'uk', shanty: 'slum', stack: 'slum', drill: 'drill', restaurant: 'public', diner: 'public', gas: 'public', mrt: 'public', school: 'public', airport: 'public', mall: 'public' };
export const YARDS = { ranch: 'lawn', suburb: 'lawn', shotgun: 'lawn', trailer: 'park', twoup: 'street', semiuk: 'garden', council: 'corridor', shanty: 'lane', stack: 'lane', drill: 'drill', restaurant: 'parade', diner: 'lot', gas: 'forecourt', mrt: 'plaza', school: 'plaza', airport: 'plaza', mall: 'plaza' };
