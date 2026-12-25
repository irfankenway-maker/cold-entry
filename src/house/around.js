// What lies outside the front door: where you start, where your team lines up, what is solid out there, its lamps and its flat pieces. No drawing here.
import { hourOf, skyLamp } from './hours.js';
import { plot, lane } from './yards.js'; import { compound } from './compound.js'; import { apron } from './apron.js';
import { rear } from './rear.js';
const memo = new WeakMap();
export function around(h) { let A = memo.get(h); if (!A) memo.set(h, (A = make(h))); return A; }
function make(h) {
  const d = h.doors[h.front], x = (d.s0 + d.s1) / 2, w = (d.s1 - d.s0) / 2; let A = { x, w, ...(h.flat ? corridor(h, x, w) : h.yard === 'lane' ? lane(h, x, w, far(h)) : h.yard === 'drill' ? compound(h, x, w, far(h)) : h.land === 'public' ? apron(h, x, w, far(h)) : h.yard && h.yard !== 'street' ? plot(h, x, w, far(h)) : h.sg ? porch(h, x, w) : street(h, x, w)) }, k = hourOf(h).lamps; const b = (A.back = rear(h, A)); if (b) A = { ...A, charts: [...A.charts, ...b.charts], lamps: [...A.lamps.slice(0, -1), ...b.lamps, A.lamps[A.lamps.length - 1]], boxes: [...A.boxes, ...b.boxes] }; A.lamps = A.lamps.map((l) => (l.k === 'moon' ? skyLamp(h, l) : k === 1 ? l : { ...l, power: l.power * k * (l.k === 'back' ? 0.2 : 1) })); return A; // by day the street lamps are off and the sun takes the place of the moon
}
const chart = (part, o, U, V, w, d, n, mat, tint, per) => ({ part, o, U, V, w, h: d, n, mat, tint, per }), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
// Little squares high in the air, one for each way a wall can face: everything far away takes its night light from them.
const far = (h) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]].map((n) => chart('far', [h.W / 2 + n[0], 26 + n[1], -30 + n[2]], n[0] ? Z : X, n[1] ? Z : Y, 0.3, 0.3, n, 'stucco', [0.5, 0.5, 0.5], 4));
function street(h, x, w) {
  const X0 = -9, X1 = h.W + 9, top = h.n * h.FH + 0.5;
  return {
    X0, X1, top, charts: [chart('pavement', [X0, -0.35, -3.3], X, Z, X1 - X0, 3, [0, 1, 0], 'pavement', null, 4), chart('road', [X0, -0.47, -12], X, Z, X1 - X0, 8.7, [0, 1, 0], 'asphalt', null, 2.5), chart('front', [X0, -0.35, -h.EXT], X, Y, X1 - X0, top + 0.35, [0, 0, -1], h.facade.brick, [0.75, 0.73, 0.68], 3.5)],
    lamps: [{ k: 'street', x: -2.6, y: 3.65, z: -3.0, rad: 0.12, power: 5.5, color: [1, 0.5, 0.17], on: true, out: true }, { k: 'street', x: h.W + 5.2, y: 3.65, z: -3.0, rad: 0.12, power: 5.5, color: [1, 0.5, 0.17], on: true, out: true }, { k: 'moon', x: h.W / 2 + 14, y: 46, z: h.D + 40, rad: 1.5, power: 260, color: [0.5, 0.68, 1], on: true, out: true }],
    probe: { x0: -8.5, x1: h.W + 8.5, z0: -12, z1: -0.45, y0: -0.2, y1: 7.5, s: 2.2 }, yard: { x0: -7, x1: h.W + 7, z0: -4.6 }, start: { x, z: -3.1, yaw: 0 }, mates: [[x - 0.95, -2.45, 0.1], [x + 0.95, -2.2, -0.1], [x + 1.35, -3.05, -0.15]], stack: [[x - w - 0.55, -0.72], [x + w + 0.55, -0.72], [x + w + 1.25, -0.74]], cam: [x - 5, 1.0, -6.4, Math.atan2(5, 6.4) + 0.43, 0.12],
    boxes: [[-14, -0.75, -16, h.W + 14, -0.35, -0.3, 'stone', { out: 1 }], ...[-2.6, h.W + 5.2].map((p) => [p - 0.06, -0.4, -3.06, p + 0.06, 2.1, -2.94, 'metal', { lamppost: 1 }])],
  };
}
// The open corridor of a block of flats: a wall with your neighbours' doors, and a parapet with the night behind it.
export const RAIL = 1.06, OUT = -1.95;
function corridor(h, x, w) {
  const X0 = -6.5, X1 = h.W + 6.5, g = h.gy, s = h.mir ? 1 : -1, P = h.facade.paint, L = X1 - X0; // s: the side the stairs and lifts are on, where you come from
  return {
    X0, X1, s, top: h.H, charts: [...far(h), chart('pavement', [X0, g, OUT], X, Z, L, -h.EXT - OUT, [0, 1, 0], 'pavement', null, 4), chart('front', [X0, g, -h.EXT], X, Y, L, h.H - g, [0, 0, -1], h.land ? h.facade.brick : 'stucco', h.land ? [0.75, 0.73, 0.68] : P, 4), chart('soffit', [X0, h.H, OUT], X, Z, L, -h.EXT - OUT, [0, -1, 0], 'stucco', [0.8, 0.8, 0.78], 4), chart('parapet', [X0, g, OUT], X, Y, L, RAIL - g, [0, 0, 1], 'stucco', P, 4)],
    lamps: [...[3.1, -3.4].map((k) => ({ k: 'tube', x: x + s * k, y: h.H - 0.13, z: -1.12, rad: 0.2, power: 1.25, color: [1, 0.88, 0.68], on: true, out: true })), { k: 'moon', x: h.W / 2 - 18, y: 40, z: h.D + 44, rad: 2, power: 230, color: [0.55, 0.7, 1], on: true, out: true }],
    probe: { x0: X0 + 0.1, x1: X1 - 0.1, z0: OUT + 0.1, z1: -0.42, y0: g + 0.1, y1: 2.45, s: 1.1 }, yard: { x0: X0 + 0.3, x1: X1 - 0.3, z0: OUT + 0.2 }, start: { x: x + s * 3.3, z: -1.15, yaw: (-s * Math.PI) / 2 }, mates: [[x + s * 2.2, -0.82, (-s * Math.PI) / 2], [x + s * 2.5, -1.55, (-s * Math.PI) / 2], [x + s * 4.4, -1.0, (-s * Math.PI) / 2]], stack: [[x + s * (w + 0.55), -0.66], [x - s * (w + 0.55), -0.66], [x + s * (w + 1.25), -0.68]], cam: [x - 3.7, 1.35, -1.6, Math.PI / 2 - 0.02, 0.03],
    boxes: [[X0 - 0.3, -0.3, OUT - 0.12, X1 + 0.3, g, -h.EXT, 'stone', { out: 1 }], [X0, g, OUT - 0.12, X1, RAIL, OUT, 'brick', { out: 1 }], [X0 - 0.3, h.H, OUT - 0.12, X1 + 0.3, h.FH, -h.EXT, 'floor', { out: 1 }], [X0 - 0.3, g, OUT - 0.12, X0, h.H, -h.EXT, 'brick', { out: 1 }], [X1, g, OUT - 0.12, X1 + 0.3, h.H, -h.EXT, 'brick', { out: 1 }], [X0 - 0.3, -0.28, -h.EXT, -h.EXT, h.H, 0, 'brick', { out: 1 }], [h.W + h.EXT, -0.28, -h.EXT, X1 + 0.3, h.H, 0, 'brick', { out: 1 }], ...things(h, x, s).map((t) => [...t.box, t.mat, { out: 1 }])],
    things: things(h, x, s),
  };
}
// Shoe racks and plants stand along the parapet or a neighbour's wall, never where your team lines up.
function things(h, x, s) { const L = [], put = (k, a, z, w, d, t, mat, o) => L.push({ k, x: a, z, w, d, h: t, mat, ...o, box: [a - w / 2, h.gy, z - d / 2, a + w / 2, h.gy + t, z + d / 2] }), n = h.seed; put('plant', x - s * 4.2, OUT + 0.24, 0.4, 0.4, 1.0, 'wood'); if (n % 3) put('plant', x - s * 4.75, OUT + 0.24, 0.4, 0.4, 0.9, 'wood'); put('shoes', x - s * 2.75, -0.3 - 0.17, 0.8, 0.3, 0.72, 'wood'); if (n % 2) put('plant', x + s * 5.6, OUT + 0.24, 0.4, 0.4, 1.0, 'wood'); return L; }
// A car porch behind a low wall and a gate.
export const GATE = -6.3;
function porch(h, x, w) {
  const g = h.gy, W = h.W, top = h.n * h.FH - 0.1, alone = h.sides.x0 === 'open' && h.sides.x1 === 'open', s = x > W / 2 ? -1 : 1, cx = alone ? x + s * 2.5 : s < 0 ? 1.22 : W - 1.22, px0 = alone ? Math.min(x, cx) - 1.35 : 0, px1 = alone ? Math.max(x, cx) + 1.35 : W, f0 = h.sides.x0 === 'party' ? -7 : -h.EXT, f1 = h.sides.x1 === 'party' ? W + 7 : W + h.EXT, P = h.facade.paint, PZ = -5.0;
  const car = { x: cx, z0: -5.35, z1: -0.85 }, side = (k) => (h.sides[k] === 'party' ? [1.7, 'brick'] : [1.05, 'cloth']), [l, lm] = side('x0'), [r, rm] = side('x1');
  return {
    X0: f0, X1: f1, s, top, car, px0, px1, PZ, side: { x0: l, x1: r }, charts: [...far(h), chart('pavement', [-4, g, GATE], X, Z, W + 8, -h.EXT - GATE, [0, 1, 0], 'pavement', [0.7, 0.68, 0.64], 4), chart('road', [-10, -0.3, -14.5], X, Z, W + 20, 14.5 + GATE - 0.2, [0, 1, 0], 'asphalt', null, 2.5), chart('front', [f0, g, -h.EXT], X, Y, f1 - f0, top - g, [0, 0, -1], 'stucco', P, 4), chart('soffit', [px0, 2.62, PZ], X, Z, px1 - px0, -h.EXT - PZ, [0, -1, 0], 'stucco', [0.8, 0.79, 0.76], 4)],
    lamps: [{ k: 'porch', x: x + s * 0.3, y: 2.5, z: -1.9, rad: 0.12, power: 0.95, color: [1, 0.72, 0.42], on: true, out: true }, ...(h.place === 'hotel' ? [{ k: 'sign', x: W / 2, y: top + 0.9, z: -2.2, rad: 0.3, power: 1.5, color: [1, 0.16, 0.12], on: true, out: true }, { k: 'sign', x, y: 3.25, z: PZ - 0.7, rad: 0.2, power: 0.7, color: [1, 0.5, 0.2], on: true, out: true }] : h.place === 'mansion' ? [px0 - 1.5, px1 + 1.5].map((p) => ({ k: 'sign', x: p, y: 0.35, z: -1.0, rad: 0.1, power: 0.8, color: [1, 0.66, 0.36], on: true, out: true })) : []), { k: 'street', x: x + s * 3.2, y: 5.2, z: -8.4, rad: 0.15, power: 8, color: [1, 0.62, 0.3], on: true, out: true }, { k: 'moon', x: W / 2 + 16, y: 44, z: h.D + 40, rad: 1.5, power: 260, color: [0.5, 0.68, 1], on: true, out: true }],
    probe: { x0: -3, x1: W + 3, z0: -9.5, z1: -0.45, y0: g + 0.1, y1: 6.5, s: 1.5 }, yard: { x0: 0.05, x1: W - 0.05, z0: GATE + 0.3 }, start: { x, z: -5.1, yaw: 0 }, mates: [[x - s * 0.55, -4.2, 0], [x + s * 0.75, -3.6, 0], [x + s * 0.45, -5.75, 0]], stack: [[x + s * (w + 0.55), -0.62], [x - s * (w + 0.5), -0.66], [x + s * (w + 1.2), -0.62]], cam: [x - 4.4, 1.7, GATE - 2.4, Math.atan2(4.4, -GATE + 2.4) + 0.28, 0.13],
    boxes: [[-12, -0.8, -20, W + 12, -0.3, GATE - 0.1, 'stone', { out: 1 }], [-4.5, -0.8, GATE - 0.1, W + 4.5, g, -h.EXT, 'stone', { out: 1 }], [px0, 2.62, PZ, px1, 2.8, -h.EXT, 'floor', { out: 1 }], [-0.14, g, GATE, -0.02, g + l, -h.EXT, lm, { out: 1 }], [W + 0.02, g, GATE, W + 0.14, g + r, -h.EXT, rm, { out: 1 }], [-4, g, GATE - 0.12, W + 4, 0.95, GATE, 'brick', { out: 1 }], ...(f0 < -1 ? [[f0, -0.28, -h.EXT, -h.EXT, top, 0, 'brick', { out: 1 }]] : []), ...(f1 > W + 1 ? [[W + h.EXT, -0.28, -h.EXT, f1, top, 0, 'brick', { out: 1 }]] : []), [cx - 0.88, g + 0.12, car.z0, cx + 0.88, g + 0.92, car.z1, 'metal', { out: 1 }], [cx - 0.72, g + 0.9, car.z0 + 1.0, cx + 0.72, g + 1.4, car.z1 - 1.35, 'metal', { out: 1 }], ...[px0 + 0.14, px1 - 0.14].map((p) => [p - 0.12, g, PZ, p + 0.12, 2.62, PZ + 0.24, 'brick', { out: 1 }])],
  };
}
// Lamps outside always come after the ones in the rooms.
export const outsideLamps = (h) => around(h).lamps;
