// Large buildings, two floors with 10 to 15 rooms: a small block of flats, a hotel and a mansion. The stair hall is in the middle and the rooms are on both sides of it.
import { RUN } from './size.js';
const P = 1.5, BACK = 1.4; // the space in front of the stairs and the landing behind them
// c, k: the hall's walls. f: how deep the entrance is. D: the whole depth.
const frame = (r, [w0, w1], [v0, v1], mid, F, B) => { const c = r.range(w0, w1), k = c + mid, W = k + r.range(v0, v1), f = r.range(...F), D = f + P + RUN + r.range(...B); return { c, k, W, f, D, a: f + P }; };
// The stairs stand against the west wall of the hall, so doors there are in front of them or behind.
const fore = (o, up) => [up ? 0 : o.f, o.a], back = (o) => [o.a + RUN, o.D];
const done = (o, R, way, more) => ({ big: true, W: o.W, D: o.D, n: 2, R, way, more, sides: { x0: 'open', x1: 'open' }, st: { x: o.c, a: o.a }, front: 'foyer' });
export const LARGE = {
  // Two flats above each other, a bedsit, and what they share downstairs.
  block(r) {
    const o = frame(r, [6.9, 7.6], [4.6, 5.2], 2.6, [3.1, 3.5], [2.3, 2.7]), { c, k, W, f, D } = o, R = { foyer: ['hall', 0, c, 0, k, f], hall: ['hall', 0, c, f, k, D, { st: 1 }], hall1: ['hall', 1, c, 0, k, D, { st: 1 }] }, way = [['foyer', 'hall', 'wide']];
    for (const i of [0, 1]) { const u = r.range(3.1, 3.4), z = D - r.range(3.0, 3.4), b = z - r.range(1.9, 2.2), h = i ? 'hall1' : 'hall', N = (t) => t + i; Object.assign(R, { [N('living')]: ['living', i, u, 0, c, z, { dine: 1 }], [N('bed')]: ['bedroom', i, 0, 0, u, b], [N('bath')]: ['bathroom', i, 0, b, u, z], [N('kitchen')]: ['kitchen', i, 0, z, c, D] }); way.push([h, N('living'), 'door', fore(o, i)], [N('living'), N('bed'), 'door'], [N('living'), N('bath'), 'door'], [N('living'), N('kitchen'), r.chance(0.5) ? 'arch' : 'door']); if (r.chance(0.5)) way.push([h, N('kitchen'), 'door', back(o)]); }
    const m = r.range(f + 1.6, f + 3.2), s = D - r.range(2.2, 2.6); Object.assign(R, { laundry: ['utility', 0, k, 0, W, m], store: ['storage', 0, k, m, W, D], bedsit: ['bedroom', 1, k, 0, W, s], shower: ['bathroom', 1, k, s, W, D] }); way.push(['hall', 'laundry', 'door', [f, m]], ['hall', 'store', 'door'], ['hall1', 'bedsit', 'door'], ['bedsit', 'shower', 'door']);
    return done(o, R, way, 4);
  },
  // Lounge, restaurant and kitchen downstairs, four rooms with bathrooms upstairs.
  hotel(r) {
    const o = frame(r, [6.8, 7.6], [6.8, 7.6], 2.9, [3.0, 3.4], [2.6, 3.0]), { c, k, W, f, D } = o, u = r.range(f + 1.8, f + 3.4), v = r.range(f + 1.8, f + 3.2), R = { foyer: ['hall', 0, c, 0, k, f], hall: ['hall', 0, c, f, k, D, { st: 1 }], hall1: ['hall', 1, c, 0, k, D, { st: 1 }], lounge: ['living', 0, 0, 0, c, u], office: ['study', 0, 0, u, c, D], dining: ['dining', 0, k, 0, W, v], kitchen: ['kitchen', 0, k, v, W, D] }, way = [['foyer', 'hall', 'wide'], ['foyer', 'lounge', 'wide'], ['foyer', 'dining', r.chance(0.6) ? 'wide' : 'door'], ['hall', 'office', 'door', back(o)], ['hall', 'kitchen', 'door'], ['dining', 'kitchen', 'door']]; if (r.chance(0.5)) way.push(['lounge', 'office', 'door']);
    for (const [q, x0, x1] of [['w', 0, c], ['e', k, W]]) { const b = r.range(1.95, 2.2), z = (D - b) / 2 + r.range(-0.3, 0.3), x = (x0 + x1) / 2; Object.assign(R, { [q + 1]: ['bedroom', 1, x0, 0, x1, z], [q + 2]: ['bedroom', 1, x0, z + b, x1, D], [q + 3]: ['bathroom', 1, x0, z, x, z + b, { tub: 1 }], [q + 4]: ['bathroom', 1, x, z, x1, z + b, { tub: 1 }] }); way.push(['hall1', q + 1, 'door', q === 'w' ? fore(o, 1) : null], ['hall1', q + 2, 'door', q === 'w' ? back(o) : null], [q + 1, q + 3, 'door'], [q + 2, q + 4, 'door']); }
    return done(o, R, way, 5);
  },
  // A great room on one side, bedrooms the size of a flat.
  mansion(r) {
    const o = frame(r, [6.4, 7.4], [6.0, 6.8], 2.9, [2.9, 3.4], [3.3, 3.8]), { c, k, W, f, D, a } = o, e = a + RUN + 1.36, m = r.range(f + 2.6, f + 3.6), u = r.range(f + 1.6, f + 2.4), s = r.range(2.4, 2.8), t = r.range(f + 1.6, f + 2.8), swap = r.chance(0.5), R = {
      foyer: ['hall', 0, c, 0, k, f], hall: ['hall', 0, c, f, k, e, { st: 1 }], wc: ['wc', 0, c, e, k, D], great: ['living', 0, 0, 0, c, m, { dine: 1 }], back: [swap ? 'study' : 'dining', 0, 0, m, c, D], side: [swap ? 'dining' : r.pick(['study', 'bedroom']), 0, k, 0, W, u], kitchen: ['kitchen', 0, k, u, W, D],
      hall1: ['hall', 1, c, 0, k, e, { st: 1 }], bath: ['bathroom', 1, c, e, k, D, { tub: 1 }], master: ['bedroom', 1, 0, 0, c, m], ensuite: ['bathroom', 1, 0, m, s, D, { tub: 1 }], dress: [r.pick(['study', 'bedroom_s']), 1, s, m, c, D], bed2: ['bedroom', 1, k, 0, W, t], bed3: [r.chance(0.3) ? 'living' : 'bedroom', 1, k, t, W, D] };
    return done(o, R, [['foyer', 'hall', 'wide'], ['foyer', 'great', 'wide'], ['foyer', 'side', r.chance(0.5) ? 'wide' : 'door'], ['great', 'back', r.chance(0.5) ? 'arch' : 'door'], ['hall', 'back', 'door', back(o)], ['hall', 'kitchen', 'door'], ['side', 'kitchen', 'door'], ['hall', 'wc', 'door'], ['hall1', 'master', 'door', fore(o, 1)], ['master', 'ensuite', 'door'], ['hall1', 'dress', 'door', back(o)], ['hall1', 'bed2', 'door'], ['hall1', 'bed3', 'door'], ['hall1', 'bath', 'door']], 5);
  },
};
