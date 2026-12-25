// The fuse box: a steel box on a wall downstairs, in the hall if there is room, else in the kitchen or a store. It has its own dice and moves nothing. No drawing here.
import { rng } from '../rng.js';
export const BOX = [0.34, 0.42, 0.11, 1.32]; // width, height, depth, and how high its lower edge hangs
const WANT = { utility: 0, hall: 0.3, storage: 0.8, garage: 0.8, kitchen: 1.6, dining: 2.6, study: 3, living: 3, office: 1.2, shop: 2.4, cold: 4 };
export function fuseBox(h) {
  const r = rng(h.seed * 97 + 3301), [w, H, d, up] = BOX, T = h.T / 2; let best = null;
  for (const W of h.walls) if (W.f === 0) for (const [id, sg] of [[W.a, -1], [W.b, 1]]) {
    const q = h.rooms[id]; if (!q || WANT[q.type.replace('_s', '')] === undefined || q.of !== undefined) continue; const ax = W.axis === 'x', i = q.in, inner = ax ? (i.x0 + i.x1) / 2 : (i.z0 + i.z1) / 2, face = ax ? (inner > W.at ? i.x0 : i.x1) : inner > W.at ? i.z0 : i.z1, n = inner > W.at ? 1 : -1; if (Math.abs(face - W.at) > T + 0.12) continue; void sg;
    const s0 = Math.max(W.s0, ax ? i.z0 : i.x0) + 0.08, s1 = Math.min(W.s1, ax ? i.z1 : i.x1) - 0.08; for (let s = s0; s + w <= s1 + 1e-6; s += 0.09) {
      const e = s + w; if (W.holes.some((o) => s < o.s1 + 0.2 && e > o.s0 - 0.2 && o.y1 > q.y + up - 0.1) || h.spots.some((o) => o.f === 0 && o.axis === W.axis && Math.abs(o.at - W.at) < 0.01 && s < o.s1 + 0.1 && e > o.s0 - 0.1)) continue;
      const box = (a, b, y0, y1, g = 0) => { const L = ax ? [face + n * a, face + n * b, s - g, e + g] : [s - g, e + g, face + n * a, face + n * b], x0 = Math.min(L[0], L[1]), x1 = Math.max(L[0], L[1]), z0 = Math.min(L[2], L[3]), z1 = Math.max(L[2], L[3]); return !h.items.some((it) => (it.boxes.length ? it.boxes : it.foot ? [[it.foot.x0, it.y, it.foot.z0, it.foot.x1, it.y + 0.4, it.foot.z1]] : []).some((k) => k[0] < x1 && k[3] > x0 && k[1] < y1 && k[4] > y0 && k[2] < z1 && k[5] > z0)); };
      if (!box(0.002, d + 0.25, q.y + up - 0.03, q.y + h.H - 0.02, 0.06) || !box(0.1, 0.75, q.y + 0.1, q.y + up)) continue; const m = s + w / 2, x = ax ? face : m, z = ax ? m : face, st = h.stair; if (h.n > 1 && x > st.x0 - 0.1 && x < st.x1 + 0.1 && z > st.a - 0.1 && z < st.a + st.run + 0.1) continue;
      let c = WANT[q.type.replace('_s', '')] + r() * 0.5; for (const k of q.doors) { const D = h.doors[k]; if (D.kind === 'arch' || !D.into) continue; const L = D.s1 - D.s0, hs = D.hinge ? D.s1 : D.s0; for (let j = 0; j <= 5; j++) { const v = D.at + D.into * L * (j / 5), g = D.axis === 'x' ? Math.hypot(v - x, hs - z) : Math.hypot(hs - x, v - z); if (g < 0.42) { c += 4; break; } } }
      if (!best || c < best.c) best = { c, x, z, y: q.y + up, yaw: ax ? (n > 0 ? Math.PI / 2 : -Math.PI / 2) : n > 0 ? 0 : Math.PI, room: q.id, f: 0 };
    }
  }
  if (best) delete best.c; return best;
}
