// What lies behind the house: the back wall with its windows and door, a small yard or garden closed on all sides, its lamp, and where you start when you go in at the back or hang from the roof. Written the same way as in around.js. No drawing here.
import { HOLE } from './ways.js';
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], chart = (part, o, U, V, w, d, n, mat, tint, per) => ({ part, o, U, V, w, h: d, n, mat, tint, per });
export const FENCE = 1.85, WAIST = [0.36, 0.9]; // how high the fences are; how far behind the wall you hang, and how high your feet are under the window sill
// A: what around.js worked out for the front.
export function rear(h, A) {
  if (h.back === null && h.rope === null) return null; const { W, D, EXT, land } = h, g = h.gy, zb = D + EXT, flat = h.flat, sg = !land && h.place !== 'town', open = (k) => h.sides[k] === 'open', top = flat ? h.n * h.FH - (h.FH - h.H) : A.top;
  const wall = flat ? [h.land ? h.facade.brick : 'stucco', h.land ? [0.75, 0.73, 0.68] : h.facade.paint] : h.place === 'town' ? [h.facade.brick, [0.75, 0.73, 0.68]] : sg ? ['stucco', h.facade.paint] : [h.facade.brick, ['siding', 'panel'].includes(h.facade.brick) ? h.facade.paint : [0.75, 0.73, 0.68]];
  const f0 = flat ? -5 : open('x0') ? -EXT : -6, f1 = flat ? W + 5 : open('x1') ? W + EXT : W + 6, split = !flat && A.split < top ? A.split : top, per = Math.min(4, 90 / (f1 - f0)), charts = [chart('rearwall', [f0, flat ? 0 : g, zb], X, Y, f1 - f0, split - (flat ? 0 : g), Z, wall[0], wall[1], per)]; if (split < top) charts.push(chart('rearwall', [f0, split, zb], X, Y, f1 - f0, top - split, Z, 'stucco', h.facade.paint, 3));
  const B = { charts, zb, f0, f1, top, sg, lamps: [], boxes: [], hang: null };
  if (h.rope !== null) { const w = h.windows[h.rope], x = (w.s0 + w.s1) / 2; B.hang = { x, y: w.y0 - WAIST[1] + 0.35, z: zb + WAIST[0], yaw: Math.PI, w }; }
  for (const [x0, x1] of [...(f0 < -1 ? [[f0, -EXT]] : []), ...(f1 > W + 1 ? [[W + EXT, f1]] : [])]) B.boxes.push([x0, -0.4, D, x1, top, zb, 'brick', { out: 1 }]);
  if (flat) { B.probe = { x0: -0.5, x1: W + 0.5, z0: zb + 0.15, z1: zb + 2.6, y0: 0.2, y1: top - 0.1, s: 1.5 }; B.yard = { x0: 0, x1: W, z1: zb + 0.9 }; return B; }
  const d = h.doors[h.back], x = (d.s0 + d.s1) / 2, deep = sg ? 2.85 : h.place === 'town' ? 6 : 6.95, z1 = D + deep, l = open('x0') ? (sg ? 3.45 : A.l) : 0, r = open('x1') ? (sg ? 3.45 : A.r) : 0, a = -Math.max(l, 0.02), e = W + Math.max(r, 0.02), pat = sg ? deep - EXT : 2.1, s = x > W / 2 ? -1 : 1, soil = A.bare ? 'dirt' : 'grass';
  // Ground: paving by the house, grass or earth behind it.
  const hard = sg ? ['pavement', [0.7, 0.68, 0.64]] : A.bare ? ['boards', null] : land === 'us' ? ['pavement', [0.72, 0.7, 0.66]] : ['pavement', [0.62, 0.6, 0.56]]; charts.push(chart('rearpatio', [a, g + 0.014, zb], X, Z, e - a, pat, [0, 1, 0], hard[0], hard[1], 4)); if (!sg) charts.push(chart('rearsoil', [a, g + 0.006, zb + pat], X, Z, e - a, z1 - zb - pat, [0, 1, 0], soil, null, 3));
  B.boxes.push([a - 0.5, g - 0.4, zb, e + 0.5, g, z1 + 0.3, 'stone', { out: 1 }], [d.s0 - 0.25, g, zb, d.s1 + 0.25, g + (g < -0.3 ? 0.18 : 0.13), zb + (g < -0.3 ? 0.65 : 0.34), 'stone', { out: 1, step: 1 }], ...(g < -0.3 ? [[d.s0 - 0.25, g + 0.18, zb, d.s1 + 0.25, -0.02, zb + 0.32, 'stone', { out: 1, step: 1 }]] : []), [d.s0, -0.02, D, d.s1, 0, zb, 'stone', { step: 1 }]);
  // Closed on all sides: a fence or a wall at the end, one to each neighbour, and one beside the house where there is room.
  const mat = sg ? 'brick' : 'wood', T = sg ? 0.12 : 0.06; B.fence = { mat, z1, a, e, runs: [['x', z1, a, e], ['z', a, zb, z1], ['z', e, zb, z1], ...(l ? [['x', D + 0.2, a, -EXT]] : []), ...(r ? [['x', D + 0.2, W + EXT, e]] : [])] };
  for (const [ax, at, u, v] of B.fence.runs) B.boxes.push(ax === 'x' ? [u, g, at, v, g + FENCE, at + T, mat, { out: 1 }] : [at - (at < W / 2 ? T : 0), g, u, at + (at < W / 2 ? 0 : T), g + FENCE, v, mat, { out: 1 }]);
  B.lamps.push({ k: 'back', x: x + s * (0.45 + 0.28), y: 2.12, z: zb + 0.13, rad: 0.07, power: 0.62, color: sg ? [1, 0.86, 0.64] : [1, 0.7, 0.4], on: true, out: true });
  // Things that stand about, never in front of the door. Boxes first, the drawing follows them.
  const things = (B.things = []), n = h.seed, put = (k, tx, tz, w, dd, hh, m) => { if (tx - w / 2 < a + 0.1 || tx + w / 2 > e - 0.1 || Math.abs(tx - x) < 0.95 + w / 2 || (h.climb || []).some((i) => { const v = h.windows[i]; return v.at === D && tx + w / 2 > v.s0 - 0.3 && tx - w / 2 < v.s1 + 0.3 && tz < zb + 1; })) return; things.push({ k, x: tx, z: tz, w, d: dd, h: hh }); B.boxes.push([tx - w / 2, g, tz - dd / 2, tx + w / 2, g + hh, tz + dd / 2, m, { out: 1 }]); };
  if (sg) { put('tub', s > 0 ? W - 0.45 : 0.45, zb + 0.4, 0.6, 0.6, 0.62, 'metal'); put('washline', x + s * 2.4, z1 - 0.45, 1.8, 0.1, 1.7, 'rail'); if (n % 2) put('gas', x - s * 1.25, zb + 0.24, 0.34, 0.34, 0.62, 'metal'); }
  else { put('bin', x - s * 1.35, zb + 0.4, 0.56, 0.62, 1.02, 'metal'); if (n % 3) put('bin', x - s * 2.0, zb + 0.4, 0.56, 0.62, 1.02, 'metal'); if (n % 2) put('shed', s > 0 ? e - 1.05 : a + 1.05, z1 - 0.85, 1.8, 1.4, 1.95, 'wood'); else put('table', x + s * 2.0, zb + 1.35, 0.95, 0.95, 0.72, 'wood'); if (n % 4 === 1) put('logs', s > 0 ? a + 0.8 : e - 0.8, z1 - 0.35, 1.3, 0.42, 0.8, 'wood'); }
  B.probe = { x0: a + 0.2, x1: e - 0.2, z0: zb + 0.15, z1: z1 - 0.15, y0: g + 0.1, y1: Math.min(6.5, top), s: 1.6 }; B.yard = { x0: a + 0.3, x1: e - 0.3, z1: z1 - 0.3 }; B.start = { x: x + (sg ? s * 0.0 : 0), z: sg ? z1 - 0.7 : zb + 3.4, yaw: Math.PI };
  return B;
}
export { HOLE };
