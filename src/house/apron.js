// What lies outside a public place: a row of shops along a street, the car park of a diner, the forecourt of a petrol station. Written the same way as in around.js. No drawing here.
import { gates } from './public.js';
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], chart = (part, o, U, V, w, d, n, mat, tint, per) => ({ part, o, U, V, w, h: d, n, mat, tint, per });
const moon = (h) => ({ k: 'moon', x: h.W / 2 + 14, y: 46, z: h.D + 40, rad: 1.5, power: 260, color: [0.5, 0.68, 1], on: true, out: true });
export const FASCIA = [2.64, 3.4], CANOPY = 4.4;
// A car standing somewhere: `turn` when it stands along x. Its boxes are what stops you and what stops a round.
const CAR = 4.4; const carBoxes = (c, g) => { const b = (w, a, e, y0, y1) => (c.turn ? [c.x + (c.turn > 0 ? a : -e), g + y0, c.z - w, c.x + (c.turn > 0 ? e : -a), g + y1, c.z + w, 'metal', { out: 1 }] : [c.x - w, g + y0, c.z + a, c.x + w, g + y1, c.z + e, 'metal', { out: 1 }]); return [b(0.88, -CAR / 2, CAR / 2, 0.12, 0.92), b(0.72, -1.2, 0.95, 0.9, 1.4)]; };
export function apron(h, x, w, far) { return h.yard === 'parade' ? parade(h, x, w, far) : h.yard === 'lot' ? lot(h, x, w, far) : h.yard === 'plaza' ? plaza(h, x, w, far) : forecourt(h, x, w, far); }
const wallT = (h) => (['siding', 'panel', 'stucco'].includes(h.facade.brick) ? h.facade.paint : [0.75, 0.73, 0.68]);
const team = (x, z, s, w) => ({ start: { x, z, yaw: 0 }, mates: [[x - s * 0.8, z + 0.75, 0], [x + s * 0.9, z + 1.05, 0], [x + s * 1.35, z + 0.1, 0]], stack: [[x + s * (w + 0.55), -0.74], [x - s * (w + 0.55), -0.74], [x + s * (w + 1.2), -0.76]] });
// Shops on both sides and across the road, flats above them, cars at the kerb.
const KERB = -4.1;
function parade(h, x, w, far) {
  const g = h.gy, W = h.W, X0 = -14.4, X1 = W + 14.4, L = X1 - X0, top = 6.9, s = x > W / 2 ? -1 : 1, n = h.seed, road = g - 0.13, T = [];
  const cars = [x - s * 5.6, x + s * 7.4, x - s * 11.2].filter((c, i) => c > X0 + 7 && c < X1 - 7 && (n >> i) % 4 !== 3).map((c, i) => ({ x: c, z: KERB - 1.25, turn: (n + i) % 3 ? 1 : -1 }));
  const put = (k, a, z, ww, d, hh, mat) => T.push({ k, x: a, z, w: ww, d, h: hh, box: [a - ww / 2, g, z - d / 2, a + ww / 2, g + hh, z + d / 2, mat, { out: 1 }] });
  for (const e of [-1, 1]) { const a = x + e * (w + 2.15); if (a > 0.4 && a < W - 0.4) put('planter', a, -0.56, 0.9, 0.42, 1.02, 'wood'); } const lampX = [x + s * 3.6, x - s * 9.2]; if (n % 2) put('bench', x - s * 3.4, KERB + 0.75, 1.5, 0.5, 0.82, 'wood'); put('litter', x + s * 5.6, KERB + 0.5, 0.42, 0.42, 1.0, 'metal');
  return {
    kind: 'parade', X0, X1, s, top, split: top, cars, things: T, lampX, KERB, l: 0, r: 0, bare: 0, road,
    charts: [...far, chart('pavement', [X0, g, KERB], X, Z, L, -h.EXT - KERB, [0, 1, 0], 'pavement', null, 4), chart('road', [X0, road, KERB - 8], X, Z, L, 8, [0, 1, 0], 'asphalt', null, 2.5), chart('front', [0, g, -h.EXT], X, Y, W, top - g, [0, 0, -1], h.facade.brick, wallT(h), 4), chart('beside', [X0, g, -h.EXT], X, Y, -X0, top - g, [0, 0, -1], n % 2 ? 'brick_b' : 'stucco', n % 2 ? [0.7, 0.68, 0.64] : [0.6, 0.56, 0.48], 2.5), chart('beside', [W, g, -h.EXT], X, Y, X1 - W, top - g, [0, 0, -1], n % 3 ? 'stucco' : 'brick_c', [0.52, 0.55, 0.55], 2.5)],
    lamps: [{ k: 'sign', x: W / 2, y: 3.05, z: -1.0, rad: 0.35, power: 1.0, color: h.style.neon, on: true, out: true }, { k: 'porch', x: x + s * (w + 0.36), y: 2.18, z: -0.62, rad: 0.08, power: 0.32, color: [1, 0.72, 0.42], on: true, out: true }, ...lampX.map((p) => ({ k: 'street', x: p, y: 5.1, z: KERB - 0.55, rad: 0.15, power: 8.5, color: [1, 0.66, 0.36], on: true, out: true })), moon(h)],
    probe: { x0: X0 + 0.4, x1: X1 - 0.4, z0: KERB - 7.5, z1: -0.45, y0: g + 0.1, y1: 6.5, s: 1.9 }, yard: { x0: X0 + 4.6, x1: X1 - 4.6, z0: KERB + 0.35 }, ...team(x, -3.35, s, w), cam: [x - 5.2, 1.5, -8.2, Math.atan2(5.2, 8.2) + 0.2, 0.14],
    boxes: [[-16, -1, KERB - 14, W + 16, road, KERB, 'stone', { out: 1 }], [X0 - 4, -1, KERB, X1 + 4, g, -h.EXT, 'stone', { out: 1 }], [X0 - 1, -0.4, -h.EXT, -h.EXT, top, 0, 'brick', { out: 1 }], [W + h.EXT, -0.4, -h.EXT, X1 + 1, top, 0, 'brick', { out: 1 }], [X0 - 1, g, KERB - 14, X1 + 1, 7, KERB - 11.5, 'brick', { out: 1 }], ...cars.flatMap((c) => carBoxes(c, road)), ...T.map((t) => t.box), ...lampX.map((p) => [p - 0.07, g, KERB + 0.21, p + 0.07, 3, KERB + 0.35, 'metal', { lamppost: 1 }])],
  };
}
// What a place on its own ground shares: the wide yard in front, closed to the sides and beside the building.
const SIDE = 3;
function ground(h, F) {
  const g = h.gy, W = h.W, a = -6, e = W + 6, mat = 'block', T = 0.16, H = 1.85, low = 0.75;
  return { a, e, boxes: [[a - 6, -1, F - 12, e + 6, g - 0.1, F, 'stone', { out: 1 }], [a, -1, F, e, g, -h.EXT, 'stone', { out: 1 }], [a, g, -0.44, -0.3, g + H, -0.32, mat, { out: 1 }], [W + 0.3, g, -0.44, e, g + H, -0.32, mat, { out: 1 }], [a - T, g, F, a, g + low, -0.32, mat, { out: 1 }], [e, g, F, e + T, g + low, -0.32, mat, { out: 1 }]] };
}
// Nose to the windows stand the cars of the last guests; a tall sign by the road.
function lot(h, x, w, far) {
  const g = h.gy, W = h.W, F = -12.6, top = 3.9, s = x > W / 2 ? -1 : 1, n = h.seed, G = ground(h, F), bays = [], T = []; for (let c = G.a + 1.6; c < G.e - 1.2; c += 2.75) if (Math.abs(c - x) > 2.75) bays.push(c);
  const cars = bays.map((c, i) => [c, (n * 7 + i * 13) % 11]).sort((p, q) => p[1] - q[1]).slice(0, 2 + (n % 3 ? 1 : 0)).map(([c], i) => ({ x: c, z: -4.35, back: (n + i) % 4 === 0 })); const px = x - s * 7.2 > G.a + 1 && x - s * 7.2 < G.e - 1 ? x - s * 7.2 : x + s * 7.2, pole = { x: Math.max(G.a + 1.2, Math.min(G.e - 1.2, px)), z: F + 1.3 };
  const put = (k, a, z, ww, d, hh, mat) => T.push({ k, x: a, z, w: ww, d, h: hh, box: [a - ww / 2, g, z - d / 2, a + ww / 2, g + hh, z + d / 2, mat, { out: 1 }] }); put('papers', x + s * (w + 2.0), -0.56, 0.9, 0.42, 1.12, 'metal'); put('litter', x - s * (w + 2.0), -0.58, 0.42, 0.42, 1.0, 'metal');
  return {
    kind: 'lot', X0: -h.EXT, X1: W + h.EXT, s, top, split: top, cars, bays, pole, things: T, a: G.a, e: G.e, F, l: SIDE, r: SIDE, bare: 0,
    charts: [...far, chart('walk', [G.a, g + 0.012, -1.75], X, Z, G.e - G.a, 1.75 - h.EXT, [0, 1, 0], 'pavement', [0.72, 0.7, 0.66], 4), chart('lot', [G.a, g, F], X, Z, G.e - G.a, -1.75 - F, [0, 1, 0], 'asphalt', null, 3), chart('road', [G.a - 5, g - 0.1, F - 8], X, Z, G.e - G.a + 10, 8, [0, 1, 0], 'asphalt', null, 2), chart('front', [-h.EXT, g, -h.EXT], X, Y, W + 2 * h.EXT, top - g, [0, 0, -1], h.facade.brick, wallT(h), 4)],
    lamps: [...[0.22, 0.78].map((k) => ({ k: 'sign', x: W * k, y: 3.3, z: -1.1, rad: 0.35, power: 1.3, color: h.style.neon, on: true, out: true })), { k: 'porch', x, y: 2.72, z: -0.85, rad: 0.1, power: 0.5, color: [1, 0.78, 0.52], on: true, out: true }, { k: 'street', x: x + s * 4.4, y: 6.0, z: F + 2.6, rad: 0.18, power: 11, color: [1, 0.8, 0.56], on: true, out: true }, { k: 'sign', x: pole.x, y: 5.4, z: pole.z + 0.5, rad: 0.5, power: 2.4, color: h.style.neon, on: true, out: true }, moon(h)],
    probe: { x0: G.a + 0.4, x1: G.e - 0.4, z0: F - 1, z1: -0.45, y0: g + 0.1, y1: 6.5, s: 2.0 }, yard: { x0: G.a + 0.45, x1: G.e - 0.45, z0: F + 0.5 }, ...team(x, -7.6, s, w), cam: [x - 7, 1.7, F - 1, Math.atan2(7, -F + 1) + 0.12, 0.1],
    boxes: [...G.boxes, ...cars.flatMap((c) => carBoxes(c, g)), ...T.map((t) => t.box), [pole.x - 0.16, g, pole.z - 0.16, pole.x + 0.16, 6, pole.z + 0.16, 'metal', { out: 1 }], [x + s * 4.4 - 0.09, g, F + 2.51, x + s * 4.4 + 0.09, 5.8, F + 2.69, 'metal', { lamppost: 1 }]],
  };
}
// Two islands with pumps under a wide roof on four posts; cars where somebody was filling up.
function forecourt(h, x, w, far) {
  const g = h.gy, W = h.W, F = -13.2, top = 3.9, s = x > W / 2 ? -1 : 1, n = h.seed, G = ground(h, F), IZ = -7.2, T = [], isl = [-1, 1].map((e) => x + e * 4.2).map((c) => Math.max(G.a + 1.7, Math.min(G.e - 1.7, c))), roof = { x0: Math.max(G.a - 0.5, isl[0] - 2.9), x1: Math.min(G.e + 0.5, isl[1] + 2.9), z0: -10.6, z1: -3.6 };
  const cars = [[isl[0] + 0.1, IZ + 1.95, 1], [isl[1] - 0.1, IZ - 1.95, -1], [isl[1] + 0.2, IZ + 1.95, 1]].filter((c, i) => i === n % 2 || (n >> i) % 3 === 1).map(([a, z, turn]) => ({ x: a, z, turn }));
  const gar = h.rooms.find((q) => q.type === 'garage'), put = (k, a, z, ww, d, hh, mat) => T.push({ k, x: a, z, w: ww, d, h: hh, box: [a - ww / 2, g, z - d / 2, a + ww / 2, g + hh, z + d / 2, mat, { out: 1 }] }); for (const c of isl) for (const e of [-0.85, 0.85]) put('pump', c + e, IZ, 0.62, 0.46, 1.72, 'metal'); { const free = (c) => !h.windows.some((o) => o.axis === 'z' && o.at === 0 && o.s0 < c + 0.68 && o.s1 > c - 0.68) && Math.abs(c - x) > w + 1.3 && (!gar || gates(gar).every(([p, q]) => q < c - 0.7 || p > c + 0.7)), at = [2.3, 1.9, 2.7, -2.4, -2.9, 3.2, 3.8, -3.5, 4.4, 5, 5.6].map((o) => x + s * (w + o)).concat([0.7, h.W - 0.7]).find((c) => c > 0.6 && c < h.W - 0.6 && free(c)); if (at !== undefined) put('gascage', at, -0.62, 1.1, 0.5, 1.5, 'metal'); } put('litter', x - s * (w + 1.9), -0.58, 0.42, 0.42, 1.0, 'metal'); const pole = { x: s > 0 ? G.a + 1.4 : G.e - 1.4, z: F + 1.2 };
  return {
    kind: 'forecourt', X0: -h.EXT, X1: W + h.EXT, s, top, split: top, cars, isl, IZ, roof, pole, gar, things: T, a: G.a, e: G.e, F, l: SIDE, r: SIDE, bare: 0,
    charts: [...far, chart('lot', [G.a, g, F], X, Z, G.e - G.a, -h.EXT - F, [0, 1, 0], 'pavement', [0.62, 0.62, 0.6], 3.5), chart('road', [G.a - 5, g - 0.1, F - 8], X, Z, G.e - G.a + 10, 8, [0, 1, 0], 'asphalt', null, 2), chart('front', [-h.EXT, g, -h.EXT], X, Y, W + 2 * h.EXT, top - g, [0, 0, -1], h.facade.brick, wallT(h), 4), chart('soffit', [roof.x0, CANOPY, roof.z0], X, Z, roof.x1 - roof.x0, roof.z1 - roof.z0, [0, -1, 0], 'stucco', [0.5, 0.5, 0.49], 3)],
    lamps: [...isl.flatMap((c) => [-9.1, -5.2].map((z) => ({ k: 'canopy', x: c, y: CANOPY - 0.14, z, rad: 0.25, power: 2.1, color: [0.94, 0.98, 1], on: true, out: true }))), { k: 'sign', x: x, y: 3.1, z: -0.9, rad: 0.3, power: 1.1, color: h.style.neon, on: true, out: true }, { k: 'sign', x: pole.x, y: 4.4, z: pole.z + 0.6, rad: 0.5, power: 1.8, color: h.style.neon, on: true, out: true }, moon(h)],
    probe: { x0: G.a + 0.4, x1: G.e - 0.4, z0: F - 1, z1: -0.45, y0: g + 0.1, y1: 6.5, s: 2.0 }, yard: { x0: G.a + 0.45, x1: G.e - 0.45, z0: F + 0.5 }, ...team(x, -6.6, s, w), cam: [x - 7.5, 1.7, F - 1, Math.atan2(7.5, -F + 1) + 0.12, 0.1],
    boxes: [...G.boxes, ...cars.flatMap((c) => carBoxes(c, g)), ...isl.map((c) => [c - 1.6, g, IZ - 0.42, c + 1.6, g + 0.14, IZ + 0.42, 'stone', { out: 1 }]), ...T.map((t) => t.box), ...isl.map((c) => [c - 0.14, g, IZ - 0.14, c + 0.14, CANOPY, IZ + 0.14, 'metal', { out: 1 }]), [roof.x0, CANOPY, roof.z0, roof.x1, CANOPY + 0.6, roof.z1, 'floor', { out: 1 }], [pole.x - 0.16, g, pole.z - 0.16, pole.x + 0.16, 5, pole.z + 0.16, 'metal', { out: 1 }]],
  };
}
// The square in front of a station, a school, an airport or a mall: paving up to the road, a roof on two posts over the door, planters, benches, posts that keep cars out.
export const EAVES = 3.02;
function plaza(h, x, w, far) {
  const g = h.gy, W = h.W, F = -12.6, top = h.H + 0.95, s = x > W / 2 ? -1 : 1, n = h.seed, G = ground(h, F), T = [], k = h.place, roof = { x0: x - 2.7, x1: x + 2.7, z0: -3.1 }, P = [x - 2.35, x + 2.35];
  const put = (kind, a, z, ww, d, hh, mat) => { if (a - ww / 2 < G.a + 0.4 || a + ww / 2 > G.e - 0.4 || Math.abs(a - x) < 1.7 + ww / 2 && z > -9) return; T.push({ k: kind, x: a, z, w: ww, d, h: hh, box: [a - ww / 2, g, z - d / 2, a + ww / 2, g + hh, z + d / 2, mat, { out: 1 }] }); };
  for (const e of [-1, 1]) { put('planter', x + e * 5.2, -4.6, 2.4, 0.8, 1.15, 'wood'); put('bench', x + e * 5.2, -5.75, 1.7, 0.5, 0.82, 'wood'); put('planter', x + e * 9.6, -7.6, 2.4, 0.8, 1.15, 'wood'); } put('litter', x + s * 3.5, -5.6, 0.42, 0.42, 1.0, 'metal'); if (k === 'mrt' || k === 'school') put('cycles', x - s * 9.4, -3.4, 3.2, 1.6, 1.0, 'rail'); if (k === 'airport') put('trolleys', x + s * 9.2, -2.6, 2.6, 0.9, 1.05, 'metal'); for (let a = G.a + 1.5; a < G.e - 1; a += 1.9) if (Math.abs(a - x) > 0.7) T.push({ k: 'bollard', x: a, z: F + 0.55, w: 0.2, d: 0.2, h: 0.95, box: [a - 0.1, g, F + 0.45, a + 0.1, g + 0.95, F + 0.65, 'metal', { out: 1 }] });
  const cars = [x - s * 6.4, x + s * 8.6].filter((c, i) => c > G.a + 3 && c < G.e - 3 && (i === n % 2 || n % 3 === 0)).map((c) => ({ x: c, z: F - 1.35, turn: 1 })), pole = { x: s > 0 ? G.e - 2 : G.a + 2, z: F + 2.2 }, lampX = [x + s * 4.2, x - s * 8.8].filter((c) => c > G.a + 0.8 && c < G.e - 0.8), lz = F + 1.7;
  return {
    kind: 'plaza', X0: -h.EXT, X1: W + h.EXT, s, top, split: top, cars, roof, P, pole, lampX, lz, things: T, a: G.a, e: G.e, F, l: SIDE, r: SIDE, bare: 0,
    charts: [...far, chart('lot', [G.a, g, F], X, Z, G.e - G.a, -h.EXT - F, [0, 1, 0], 'pavement', [k === 'school' ? [0.6, 0.57, 0.52] : [0.72, 0.71, 0.68], [0.62, 0.64, 0.66], [0.72, 0.6, 0.52]][n % 3], 3.2), chart('road', [G.a - 5, g - 0.1, F - 8], X, Z, G.e - G.a + 10, 8, [0, 1, 0], 'asphalt', null, 1.9), chart('front', [-h.EXT, g, -h.EXT], X, Y, W + 2 * h.EXT, top - g, [0, 0, -1], h.facade.brick, wallT(h), 3), chart('soffit', [roof.x0, EAVES, roof.z0], X, Z, roof.x1 - roof.x0, -h.EXT - roof.z0, [0, -1, 0], 'stucco', [0.6, 0.6, 0.58], 4)],
    lamps: [...[-1.5, 1.5].map((e) => ({ k: 'canopy', x: x + e, y: EAVES - 0.14, z: -1.75, rad: 0.2, power: 1.15, color: h.style.lamp, on: true, out: true })), { k: 'sign', x: W / 2, y: h.H + 0.2, z: -1.3, rad: 0.5, power: 1.2, color: h.style.neon, on: true, out: true }, ...lampX.map((c) => ({ k: 'street', x: c, y: 6.0, z: lz, rad: 0.18, power: 9.5, color: [1, 0.82, 0.6], on: true, out: true })), moon(h)],
    probe: { x0: G.a + 0.4, x1: G.e - 0.4, z0: F - 1, z1: -0.45, y0: g + 0.1, y1: 6.5, s: 2.2 }, yard: { x0: G.a + 0.45, x1: G.e - 0.45, z0: F + 0.5 }, ...team(x, -7.6, s, w), cam: [x - 7, 1.7, F - 1, Math.atan2(7, -F + 1) + 0.12, 0.1],
    boxes: [...G.boxes, ...cars.flatMap((c) => carBoxes(c, g - 0.1)), ...T.map((t) => t.box), ...P.map((c) => [c - 0.13, g, roof.z0 + 0.12, c + 0.13, EAVES, roof.z0 + 0.38, 'metal', { out: 1 }]), [roof.x0, EAVES, roof.z0, roof.x1, EAVES + 0.4, -h.EXT, 'floor', { out: 1 }], ...lampX.map((c) => [c - 0.08, g, lz - 0.09, c + 0.08, 5.8, lz + 0.09, 'metal', { lamppost: 1 }])],
  };
}
