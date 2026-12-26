// Public places: a restaurant in a row of shops, a diner beside its car park and a petrol station. How their rooms lie, what they are made of, and their shop windows. All on one floor, with a higher ceiling and longer lines of sight than any home. No drawing here.
import { TITLES, dressCivic, isCivic } from './civic.js';
export const TALL = 3.0; // how high the ceiling is
const PASS = 1.5;
// Cuts a length into pieces of at least `least`, in the proportions given, a little different every time.
function cut(r, a, b, parts, least = 1.4) { const w = parts.map((p) => p * r.range(0.88, 1.12)), s = w.reduce((x, y) => x + y, 0), L = [a]; for (const p of w) L.push(L[L.length - 1] + Math.max(least, ((b - a) * p) / s)); const k = (b - a) / (L[L.length - 1] - a); return L.map((v) => a + (v - a) * k); }
export const PUBLIC = {
  // The dining room looks at the street. Behind it a long passage runs straight to the back door, with the toilets and the office along it, and the kitchen lies beside them.
  restaurant(r) {
    const W = r.range(10.4, 12.4), a = r.range(7.4, 8.8), D = a + r.range(7.6, 8.8), c = PASS + r.range(1.95, 2.25), kind = r.pick(['bar', 'bar', 'room', 'back', 'plain']), b = D - r.range(2.3, 2.7), R = {}, way = [];
    const bar = r.range(3.3, 3.7), m = r.range(3.6, 4.0), v = r.range(3.5, 3.9); let main = [0, W];
    if (kind === 'bar') { main = [0, W - bar]; R.dining = ['dining', 0, 0, 0, W - bar, a]; R.bar = ['dining', 0, W - bar, 0, W, a, { of: 'dining', bar: 1 }]; way.push(['dining', 'bar', 'open']); }
    else if (kind === 'room') { R.dining = ['dining', 0, 0, 0, W - m, a]; R.side = ['dining', 0, W - m, v, W, a, { of: 'dining' }]; R.party = ['dining', 0, W - m, 0, W, v, { party: 1 }]; way.push(['dining', 'side', 'open'], ['dining', 'party', r.chance(0.5) ? 'door' : 'arch']); main = [0, W - m]; }
    else R.dining = ['dining', 0, 0, 0, W, a, { bar: kind === 'back' ? 1 : 0 }];
    R.pass = ['hall', 0, 0, a, PASS, D]; const L = r.shuffle(['wc', 'wc', 'office', 'storage']), z = cut(r, a, D, L.map((k) => (k === 'wc' ? 1.75 : 2.3)), 1.6); L.forEach((k, i) => { R['c' + i] = [k, 0, PASS, z[i], c, z[i + 1]]; way.push(['pass', 'c' + i, 'door']); });
    const s = r.range(2.3, 2.8); R.kitchen = ['kitchen', 0, c, a, W, b]; R.cold = ['cold', 0, W - s, b, W, D]; R.store = ['storage', 0, c, b, W - s, D]; way.push(['kitchen', 'cold', 'door'], ['kitchen', 'store', 'door'], ['dining', 'pass', r.chance(0.6) ? 'arch' : 'door'], ['dining', 'kitchen', 'door']);
    if (kind === 'bar' ? r.chance(0.6) : kind !== 'room' && r.chance(0.7)) way.push([kind === 'bar' ? 'bar' : 'dining', 'kitchen', 'door', kind === 'bar' ? undefined : [(c + W) / 2 + 0.5, W]]);
    const o = L.findIndex((k, i) => k !== 'wc' && z[i] < b - 1.3); if (o >= 0 && r.chance(0.75)) way.push(['c' + o, 'kitchen', 'door']); // a second way round through the office or the store
    return { W, D, n: 1, R, way, more: 1, front: 'dining', at: [main[0] + 1.7, main[1] - 1.7], sides: { x0: 'party', x1: 'party' } };
  },
  // Long and low: booths along the windows, a counter in front of the kitchen, and one line of sight from end to end.
  diner(r) {
    const a = r.range(5.8, 6.6), D = a + r.range(5.7, 6.4), wing = r.chance(0.5), k = r.range(5.6, 6.8), t = PASS + r.range(1.9, 2.15), s = r.range(2.7, 3.1), w = wing ? r.range(3.7, 4.3) : 0, order = r.pick(['TSK', 'TKS']), W = t + s + k + w, end = t + s + k, R = { dining: ['dining', 0, 0, 0, W, a, { counter: 1 }] }, way = [];
    const c = t - PASS, L = r.shuffle(['wc', 'wc', 'office']), z = cut(r, a, D, L.map((q) => (q === 'wc' ? 1.65 : 2.35)), 1.6); L.forEach((q, i) => { R['c' + i] = [q, 0, 0, z[i], c, z[i + 1]]; way.push(['pass', 'c' + i, 'door']); }); R.pass = ['hall', 0, c, a, t, D]; way.push(['dining', 'pass', r.chance(0.5) ? 'arch' : 'door']);
    const kx = order === 'TKS' ? t : t + s, sx = order === 'TKS' ? t + k : t, m = a + (D - a) * r.range(0.42, 0.56), up = r.chance(0.5); R.kitchen = ['kitchen', 0, kx, a, kx + k, D]; R.cold = ['cold', 0, sx, up ? a : m, sx + s, up ? m : D]; R.store = ['storage', 0, sx, up ? m : a, sx + s, up ? D : m];
    way.push(['dining', 'kitchen', 'door', [kx, kx + 1.36]], ['kitchen', 'cold', 'door'], ['kitchen', 'store', 'door'], ['pass', order === 'TKS' ? 'kitchen' : 'store', 'door']); if (r.chance(0.45)) way.push(['dining', 'kitchen', 'door', [kx + k - 1.36, kx + k]]);
    if (wing) { R.wing = ['dining', 0, end, a, W, D, { of: 'dining' }]; way.push(['dining', 'wing', 'open']); }
    const mid = (kx + kx + k) / 2; return { W, D, n: 1, R, way, more: 1, front: 'dining', at: [Math.max(2.2, mid - 3.4), Math.min(W - 2.2, mid + 3.4)], sides: { x0: 'open', x1: 'open' } };
  },
  // A shop with a cold room behind the drinks, and beside it a workshop or a small café.
  gas(r) {
    const cafe = r.chance(0.35), a = r.range(6.4, 7.4), D = a + r.range(3.4, 3.8), w = r.range(9.6, 10.8), g = cafe ? r.range(4.8, 5.6) : r.range(5.9, 6.8), W = w + g, x = cut(r, 0, w, [2.9, 1.75, 1.5, 2.2, 1.9], 1.42), z = a + (D - a) * 0.5, R = {
      shop: ['shop', 0, 0, 0, w, a], cold: ['cold', 0, x[0], a, x[1], D], wc: ['wc', 0, x[1], a, x[2], z], wc2: ['wc', 0, x[1], z, x[2], D], pass: ['hall', 0, x[2], a, x[3], D], office: ['office', 0, x[3], a, x[4], D], store: ['storage', 0, x[4], a, w, D] };
    const way = [['shop', 'cold', 'door'], ['shop', 'pass', r.chance(0.5) ? 'arch' : 'door'], ['pass', 'wc', 'door'], ['pass', 'wc2', 'door'], ['pass', 'office', 'door'], ['office', 'store', 'door']];
    if (cafe) { R.cafe = ['dining', 0, w, 0, W, a, { of: 'shop', counter: 1 }]; R.kitchen = ['kitchen', 0, w, a, W, D]; way.push(['shop', 'cafe', 'open'], ['cafe', 'kitchen', 'door'], ['store', 'kitchen', 'door']); }
    else { R.garage = ['garage', 0, w, 0, W, D]; way.push(['shop', 'garage', r.chance(0.7) ? 'door' : 'arch'], ['store', 'garage', 'door']); }
    return { W, D, n: 1, R, way, more: 1, front: 'shop', at: [w * 0.36, w * 0.8], sides: { x0: 'open', x1: 'open' } };
  },
};
export const NAMES = { restaurant: ['MARLOWE', 'LUCENTE', 'COPPER PAN', 'JUNIPER', 'OLD MILL', 'SAFFRON', 'NINE TABLES', 'VERBENA'], diner: ['BLUE HERON', 'NORA', 'MILE NINE', 'SUNNY SIDE', 'LUCKY FORK', 'PAPER MOON'], gas: ['HALDEN', 'CORVANE', 'MARROWAY', 'KESTREL', 'NORTHWAY', 'PALOMA'] };
export const signOf = (h) => { const L = NAMES[h.place] || TITLES[h.place]; return L ? L[(h.seed * (TITLES[h.place] ? 11 : 5)) % L.length] : ''; };
const pickOf = (r, L) => ({ ...r.pick(L) });
// Every place has one of a few looks, so the tables, the walls and the sign belong together.
const LOOKS = {
  restaurant: [
    { wall: 'brick_a', tint: [1, 1, 1], low: 'plaster', lt: [0.72, 0.66, 0.56], floor: 'planks', cloth: [0.62, 0.6, 0.56], seat: [0.16, 0.05, 0.04], neon: [1, 0.42, 0.16], out: [0.05, 0.09, 0.075], lamp: [1, 0.66, 0.36] },
    { wall: 'plaster', tint: [0.2, 0.3, 0.27], low: 'plaster', lt: [0.7, 0.68, 0.6], floor: 'parquet', cloth: [0.7, 0.69, 0.65], seat: [0.08, 0.13, 0.11], neon: [1, 0.72, 0.3], out: [0.03, 0.05, 0.09], lamp: [1, 0.7, 0.42] },
    { wall: 'plaster', tint: [0.68, 0.36, 0.24], low: 'plaster', lt: [0.76, 0.7, 0.58], floor: 'tile_c', cloth: [0.5, 0.07, 0.06], seat: [0.24, 0.13, 0.07], neon: [1, 0.74, 0.42], out: [0.2, 0.022, 0.02], lamp: [1, 0.64, 0.34] },
    { wall: 'plaster', tint: [0.74, 0.72, 0.67], low: 'brick_c', lt: [1, 1, 1], floor: 'laminate', cloth: [0.2, 0.26, 0.3], seat: [0.07, 0.1, 0.16], neon: [0.5, 0.8, 1], out: [0.1, 0.1, 0.105], lamp: [1, 0.76, 0.5] },
  ],
  diner: [
    { wall: 'plaster', tint: [0.74, 0.74, 0.7], floor: 'tile_c', seat: [0.46, 0.03, 0.03], neon: [1, 0.14, 0.12], out: [0.66, 0.67, 0.68], band: [0.5, 0.04, 0.04], lamp: [1, 0.8, 0.56] },
    { wall: 'plaster', tint: [0.42, 0.62, 0.6], floor: 'terrazzo', seat: [0.05, 0.3, 0.32], neon: [0.2, 0.9, 0.95], out: [0.7, 0.7, 0.68], band: [0.04, 0.3, 0.33], lamp: [1, 0.8, 0.56] },
    { wall: 'plaster', tint: [0.76, 0.66, 0.5], floor: 'tile_c', seat: [0.5, 0.22, 0.03], neon: [1, 0.5, 0.1], out: [0.62, 0.62, 0.6], band: [0.52, 0.24, 0.03], lamp: [1, 0.74, 0.48] },
  ],
  gas: [
    { wall: 'plaster', tint: [0.72, 0.73, 0.72], floor: 'stucco', ft: [0.52, 0.52, 0.5], seat: [0.4, 0.05, 0.04], neon: [1, 0.2, 0.12], out: [0.74, 0.74, 0.72], band: [0.56, 0.05, 0.03], lamp: [0.94, 0.98, 1] },
    { wall: 'plaster', tint: [0.72, 0.73, 0.72], floor: 'stucco', ft: [0.52, 0.52, 0.5], seat: [0.04, 0.16, 0.34], neon: [0.3, 0.6, 1], out: [0.72, 0.73, 0.74], band: [0.02, 0.14, 0.36], lamp: [0.94, 0.98, 1] },
    { wall: 'plaster', tint: [0.74, 0.72, 0.66], floor: 'tile_c', seat: [0.05, 0.22, 0.12], neon: [0.4, 1, 0.5], out: [0.7, 0.7, 0.66], band: [0.03, 0.26, 0.13], lamp: [1, 0.96, 0.88] },
  ],
};
export function dressPublic(h, r) {
  if (isCivic(h.place)) { dressCivic(h, r); return; }
  const K = pickOf(r, LOOKS[h.place]), gas = h.place === 'gas', eat = h.place === 'restaurant'; h.style = K; h.look = { ...h.look, leaf: 'dark', frame: eat ? K.out : r.pick([[0.52, 0.53, 0.54], [0.05, 0.05, 0.052]]), grille: 0, stair: 'steel', cool: gas, ceil: true };
  h.facade = { brick: eat ? r.pick(['brick_a', 'brick_b', 'brick_c', 'stucco']) : gas ? 'stucco' : r.pick(['panel', 'stucco']), paint: eat ? [0.72, 0.69, 0.62] : K.out, band: K.band || K.out, trim: [0.5, 0.49, 0.46], roof: [0.4, 0.4, 0.4], door: eat ? K.out : [0.12, 0.125, 0.13], gate: 0 }; h.hallMat = { wall: 'plaster', tint: K.low ? K.lt : [0.66, 0.66, 0.62], floor: eat ? K.floor : 'lino', ftint: [0.5, 0.48, 0.44] };
  const wet = r.pick(['tile_a', 'tile_b', 'terrazzo']), soft = [0.7, 0.69, 0.65], ft = [0.5, 0.48, 0.44], M = (wall, tint, floor, f = ft) => ({ wall, tint, floor, ftint: f });
  const cook = r.pick([['tile_w', [0.8, 0.82, 0.8], 'tile_b'], ['tile_w', [0.6, 0.74, 0.7], 'terrazzo'], ['tile_w', [0.82, 0.8, 0.72], 'stucco', [0.3, 0.12, 0.08]], ['tile_w', [0.66, 0.72, 0.78], 'tile_c']]); h.hallMat.floor = eat ? K.floor : r.pick(['lino', 'stucco', 'terrazzo']);
  for (const q of h.rooms) q.mat = q.type === 'dining' || q.type === 'shop' ? M(q.party && K.low ? K.low : K.wall, q.party && K.low ? K.lt : K.tint, K.floor, K.ft) : q.type === 'kitchen' ? M(...cook) : q.type === 'wc' ? M('tile_w', [0.8, 0.82, 0.8], wet) : q.type === 'cold' ? M('panel', [0.76, 0.79, 0.8], 'stucco') : q.type === 'garage' ? M('block', [0.66, 0.65, 0.6], 'stucco') : q.type === 'hall' ? { ...h.hallMat } : q.type === 'storage' ? M('plaster', soft, 'stucco') : M('plaster', r.pick([[0.66, 0.68, 0.64], [0.7, 0.66, 0.56], [0.6, 0.65, 0.68]]), 'lino');
  for (const q of h.rooms) { if ((q.type === 'dining' && !eat) || q.type === 'shop') { q.mat.tint = q.mat.tint.map((v) => v * 0.94); q.mat.wall = 'paint'; q.mat.half = q.type === 'shop' ? { mat: 'panel', tint: [0.6, 0.61, 0.61], h: 1.02, line: K.band } : { mat: 'tile_w', tint: [1, 1, 1], h: 1.16, line: K.band || K.seat }; } if (q.mat.floor === 'stucco' && q.type !== 'kitchen' && q.type !== 'shop') q.mat.ftint = [0.4, 0.4, 0.385]; if (q.type === 'dining' || q.type === 'shop' || q.type === 'office') q.mat.ceil = 'ceiling'; }
}
// The two doors for cars in the front of a workshop: where each begins and ends.
export const gates = (q) => { const w = (q.x1 - q.x0 - 1) / 2 - 0.4; return [0, 1].map((i) => { const a = q.x0 + 0.5 + i * (w + 0.6); return [a, a + w]; }); };
// Shop windows: wide panes with a pillar between them, and solid wall on both sides of the door, where your team lines up. The rooms behind only have small ones, high up.
export function panes(h, w, q, r) {
  if (q.type === 'cold' || q.type === 'storage') return true; const front = w.at === 0 && w.axis === 'z', back = w.axis === 'z' && !front, show = (q.type === 'dining' || q.type === 'shop') && !back, len = w.s1 - w.s0, base = w.f * h.FH, put = (s0, s1, y0, y1, drape, slats) => { const o = { id: h.windows.length, axis: w.axis, at: w.at, s0, s1, y0: base + y0, y1: base + y1, f: w.f, room: q.id, a: w.a, b: w.b, drape, slats }; h.windows.push(o); q.windows.push(o.id); w.holes.push({ s0, s1, y0: o.y0, y1: o.y1, window: o.id }); };
  if (q.type === 'garage' && front) return true; if (!show) { const wide = q.type === 'garage' ? 1.7 : q.type === 'wc' ? 0.6 : 1.1, n = q.type === 'garage' ? Math.floor(len / 3.4) : 1; for (let i = 0; i < n; i++) { for (const t of q.type === 'kitchen' ? [len / 2 - 0.9, 0.9 - len / 2, len / 2 - 1.5, 1.5 - len / 2] : [0, -0.6, 0.6, -1.1, 1.1, -1.6, 1.6]) { const c = w.s0 + (len * (i + 0.5)) / n + t, a = c - wide / 2, b = c + wide / 2; if (a < w.s0 + 0.25 || b > w.s1 - 0.25 || w.holes.some((o) => a < o.s1 + 0.3 && b > o.s0 - 0.3)) continue; put(a, b, 1.62, 2.3, q.type === 'wc' ? 'frost' : r.chance(0.5) ? 'frost' : 'blind', 1); break; } } return true; }
  const y0 = h.place === 'diner' ? 0.98 : h.place === 'gas' ? 0.86 : 0.62, door = w.holes.find((o) => o.door !== undefined), runs = door ? [[w.s0, door.s0 - 1.25], [door.s1 + 1.25, w.s1]] : q.type === 'shop' ? [[w.s0 + 4.1, w.s1]] : [[w.s0, w.s1]]; // the till stands at the front of a side wall, with its shelf behind it
  for (const [u, v] of runs) { const a = u + (Math.abs(u - w.s0) < 1e-6 ? 0.45 : 0), b = v - (Math.abs(v - w.s1) < 1e-6 ? 0.45 : 0); if (b - a < 0.9) continue; const n = Math.max(1, Math.round((b - a) / 2.35)), g = 0.3, l = (b - a - g * (n - 1)) / n; for (let i = 0; i < n; i++) { const x = a + i * (l + g), k = r(); put(x, x + l, y0, 2.5, k < 0.55 ? 'open' : 'blind', k < 0.55 ? 1 : r.range(0.45, 1)); } } return true;
}
