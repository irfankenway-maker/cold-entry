// Flat pieces of the house that keep their own light: every wall side, floor and ceiling, plus the street. Packed into one square picture.
export const SIZE = 512, ROWS = 256, PER_M = 8;
const ALB = { plaster: 0.6, paper_a: 0.5, paper_b: 0.52, tile_w: [0.68, 0.66, 0.58], tile_a: [0.42, 0.34, 0.27], tile_b: [0.13, 0.1, 0.07], tile_c: [0.2, 0.17, 0.16], terrazzo: [0.24, 0.15, 0.1], lino: [0.3, 0.19, 0.1], planks: [0.24, 0.13, 0.07], parquet: [0.3, 0.17, 0.08], laminate: [0.34, 0.22, 0.13], carpet: 0.45, ceiling: 0.64, brick_a: [0.15, 0.08, 0.06], brick_b: [0.08, 0.05, 0.04], brick_c: [0.3, 0.2, 0.1], stucco: 0.6, asphalt: 0.05, pavement: [0.16, 0.14, 0.11] };
export const TINTED = new Set(['plaster', 'paper_a', 'paper_b', 'carpet', 'ceiling', 'stucco', 'linen', 'cord', 'paint', 'smooth', 'metal', 'oak', 'leather']);
export const CEIL = [0.9, 0.88, 0.84];
export function albedo(m, t) { const a = ALB[m] ?? 0.4, b = Array.isArray(a) ? a : [a, a, a]; return TINTED.has(m) && t ? b.map((v, i) => v * t[i]) : b; }
export function charts(h, scale = 1) {
  const C = [], add = (room, o, U, V, w, d, n, mat, tint, o2 = {}) => { if (w < 0.02 || d < 0.02) return null; const k = (o2.per || PER_M) * scale, c = { id: C.length, room, o, U, V, w, h: d, n, mat, tint, alb: albedo(mat, tint), px: Math.max(2, Math.ceil(w * k) + 1), py: Math.max(2, Math.ceil(d * k) + 1), ...o2 }; C.push(c); return c; };
  for (const q of h.rooms) {
    const i = q.in, w = i.x1 - i.x0, d = i.z1 - i.z0;
    add(q.id, [i.x0, q.y, i.z0], [1, 0, 0], [0, 0, 1], w, d, [0, 1, 0], q.mat.floor, q.mat.ftint, { part: 'floor' }); add(q.id, [i.x0, q.y + q.h, i.z0], [1, 0, 0], [0, 0, 1], w, d, [0, -1, 0], 'ceiling', CEIL, { part: 'ceiling' });
  }
  h.walls.forEach((w, wi) => {
    for (const side of [0, 1]) {
      const id = side ? w.b : w.a, y = w.f * h.FH, T = w.ext ? 0 : h.T / 2; if (id < 0) continue; const q = h.rooms[id].in, at = w.at + (side ? T : -T), n = side ? 1 : -1, s0 = Math.max(w.s0, w.axis === 'x' ? q.z0 : q.x0), s1 = Math.min(w.s1, w.axis === 'x' ? q.z1 : q.x1), m = h.rooms[id].mat;
      add(id, w.axis === 'x' ? [at, y, s0] : [s0, y, at], w.axis === 'x' ? [0, 0, 1] : [1, 0, 0], [0, 1, 0], s1 - s0, h.H, w.axis === 'x' ? [n, 0, 0] : [0, 0, n], m.wall, m.tint, { part: 'wall', wall: wi, side, s0, y0: y });
    }
  });
  // The street: road, pavement and the front of the house with its neighbours.
  const out = h.rooms.length, X0 = -9, X1 = h.W + 9, top = h.n * h.FH + 0.5;
  add(out, [X0, -0.35, -3.3], [1, 0, 0], [0, 0, 1], X1 - X0, 3, [0, 1, 0], 'pavement', null, { part: 'pavement', per: 4 }); add(out, [X0, -0.47, -12], [1, 0, 0], [0, 0, 1], X1 - X0, 8.7, [0, 1, 0], 'asphalt', null, { part: 'road', per: 2.5 });
  add(out, [X0, -0.35, -h.EXT], [1, 0, 0], [0, 1, 0], X1 - X0, top + 0.35, [0, 0, -1], h.facade.brick, [0.75, 0.73, 0.68], { part: 'front', per: 3.5 });
  // Shelf packing, tall pieces first.
  const L = [...C].sort((a, b) => b.py - a.py || b.px - a.px); let x = 1, y = 1, row = 0; for (const c of L) { if (c.px > SIZE - 2) c.px = SIZE - 3; if (x + c.px + 1 > SIZE) { x = 1; y += row + 1; row = 0; } c.x = x; c.y = y; x += c.px + 1; row = Math.max(row, c.py); }
  if (y + row > ROWS) return charts(h, scale * 0.94);
  return { list: C, used: y + row, out };
}
// Light-map place (0..65535) of a point given as distances along a chart. Corners sit on texel centres.
export const lmAt = (c, u, v) => [Math.round(((c.x + 0.5 + (u / c.w) * (c.px - 1)) / SIZE) * 65535), Math.round(((c.y + 0.5 + (v / c.h) * (c.py - 1)) / ROWS) * 65535)];
