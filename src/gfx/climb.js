// How somebody hangs on the rope and goes through a window: where the hips, the boots and the free hand are. The same for your teammate, for your own body in the replay and for the legs you see when you look down.
// It is worked out from where he is and how far through the window he is, so a replay that jumps to any moment shows the same pose. No drawing here, and the simulation knows nothing about it.
import { around } from '../house/around.js'; import { LEAP } from '../sim/abseil.js'; import { curve, wayIn } from '../sim/breach.js'; import { clamp } from '../sim/rules.js';
const soft = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, mixA = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const WALL = 0.1, SOLE = 0.09, BELLY = 0.98; // from the ankle to the sole on a wall and on the floor, and how high the rope goes through his harness
const PACE = { cycle: 0.72, stay: 0.62, far: 0.5, span: 0.09, lift: 0.1 }, JUMP = { ...LEAP, far: 0.07, span: 0.05, lift: 0.17 };
// Where one boot is while he walks (or bounds) down a wall. y: how high he is. It stays on its spot of the wall for a while, then swings down to the next one. Gives back [height over his own feet, how far off the wall].
export function boot(y, i, G, go) { const p = -y / G.cycle + i * G.far, n = Math.floor(p), f = p - n, u = f < G.stay ? 0 : soft(f, G.stay, 1), at = -(n - i * G.far + u) * G.cycle; /* where on the wall */ return [at - y + 0.42 - (G.cycle * G.stay) / 2, f < G.stay ? 0 : Math.sin(((f - G.stay) / (1 - G.stay)) * Math.PI) * G.lift * go]; }
// On the rope. S: y, wall (how far away the wall is), go (0 to 1: how fast he moves), leap, top (the edge of the roof), glass ([[from, to]...], heights without a wall to stand on).
export function onRope(S) {
  const L = S.leap ? (S.top === undefined ? 1 : soft(S.top - S.y, 0.5, 1.2)) : 0, feet = [0, 1].map((i) => { const x = i ? -1 : 1; let [h, off] = L ? mixA(boot(S.y, i, PACE, S.go), boot(S.y, i, JUMP, S.go), L) : boot(S.y, i, PACE, S.go), Y = S.y + h; if (S.top !== undefined) Y = Math.min(Y, S.top + SOLE * 0.4); /* the first step is on the edge */ for (const [a, b, k] of S.glass || []) { if (Y < a - 0.12 || Y > b + 0.12) continue; const over = soft(Y, a + 0.12, a + 0.42) * (1 - soft(Y, b - 0.05, b + 0.12)); Y = mix(Y, mix(Math.min(Y, a - 0.12), Y, soft(Y, a + 0.12, a + 0.42)), k); off = Math.max(off, 0.13 * over * k); } /* never on the glass: below the sill, or a hand's width away from it */ return [x * (0.13 - 0.03 * L), Y - S.y, S.wall - WALL - off, -1.25 + off * 2, x * 0.4]; });
  return { hip: [0, 0.83, clamp(S.wall - 0.58, -0.34, -0.1)], lean: -0.04, feet, line: 1, tuck: 0 };
}
// Off the rope and in, boots first. Each row: when, hips (height, forward), lean, then for each boot sideways, height, forward, how far the toes point down.
const SWING = [[0.27, 0.76, -0.2, -0.08, 0.13, 0.46, 0.5, -1.2, -0.13, 0.4, 0.5, -1.2], [0.39, 0.68, -0.22, -0.32, 0.12, 0.66, 0.38, -0.9, -0.12, 0.74, 0.42, -0.9], [0.49, 0.66, -0.2, -0.55, 0.11, 0.86, 0.68, -1.3, -0.11, 0.8, 0.64, -1.25], [0.6, 0.67, -0.14, -0.5, 0.11, 0.78, 0.7, -1.0, -0.11, 0.7, 0.66, -0.9], [0.7, 0.62, -0.18, -0.15, 0.13, 0.34, 0.46, -0.3, -0.13, 0.28, 0.4, -0.2], [0.82, 0.46, -0.2, 0.32, 0.14, 0.09, 0.16, 0, -0.14, 0.09, -0.1, 0.25], [1, 0.62, -0.12, 0.22, 0.13, 0.09, 0.14, 0, -0.13, 0.09, -0.12, 0.2]];
// Over a low sill: one leg first, sitting on it for a moment, then the other.
const CLIMB = [[0, 0.9, -0.02, 0.1, 0.11, 0.09, 0.02, 0, -0.11, 0.09, -0.04, 0], [0.2, 0.74, -0.12, 0.34, 0.12, 0.09, -0.12, 0.1, -0.11, 0.14, 0.02, 0.1], [0.36, 0.76, -0.1, 0.4, 0.13, 0.02, -0.18, 0.7, -0.12, 0.74, 0.26, -0.1], [0.5, 0.64, -0.03, 0.26, 0.15, 0.3, -0.36, 0.7, -0.12, 0.42, 0.5, 0.15], [0.64, 0.72, -0.06, 0.24, 0.2, 0.66, -0.2, 0.3, -0.12, 0.22, 0.3, 0.1], [0.8, 0.56, -0.12, 0.32, 0.14, 0.12, 0.1, 0.05, -0.13, 0.09, 0.02, 0.1], [1, 0.62, -0.12, 0.22, 0.13, 0.09, 0.14, 0, -0.13, 0.09, -0.12, 0.2]];
const pose = (K, t) => { const q = curve(K, t); return { hip: [0, q[0], q[1]], lean: q[2], feet: [[q[3], q[4], q[5], q[6], 0.35], [q[7], q[8], q[9], q[10], -0.35]] }; };
// Through a window. V: from breach.through(), x, y, z: where he is. rope: what the rope pose needs, for the first moments.
export function through(V, x, y, z, rope) {
  const d = V.dir[2], s = (z - V.b[2]) * d, far = V.b[1] + 0.46, t = V.t; let q;
  if (V.swing) { q = pose(SWING, Math.max(0.27, t)); const k = soft(t, 0.24, 0.36); if (k < 1) { const p = onRope({ ...rope, y: V.a[1], wall: -V.half - s, go: 0 }); for (const f of p.feet) f[1] += V.a[1] - y; p.hip[1] -= 0.16 * soft(t, 0, 0.15) * (1 - soft(t, 0.15, 0.27)); q = { hip: mixA(p.hip, q.hip, k), lean: mix(p.lean, q.lean, k), feet: q.feet.map((f, i) => mixA(p.feet[i], f, k)) }; } q.line = 1 - soft(t, 0.4, 0.5); q.tuck = 1 - soft(t, 0.78, 0.9); q.jab = 0; }
  else { const u = wayIn(V, t); q = pose(CLIMB, u); q.line = 0; q.tuck = V.hit && t < V.cut + 0.08 ? 0 : 1 - soft(u, 0.78, 0.92); q.jab = V.hit ? soft(t, 0, V.cut) * (1 - soft(t, V.cut, V.cut + 0.09)) : 0; q.sill = soft(u, 0.06, 0.2) * (1 - soft(u, 0.6, 0.72)); q.palm = [V.b[0] - d * -0.24, far + 0.03, V.b[2]]; }
  const floor = (s > 0.05 ? V.c[1] : s < -0.2 && !V.swing ? V.a[1] : -99) - y + SOLE; for (const f of q.feet) if (f[1] < floor) { f[1] = floor; f[3] = mix(f[3], 0, 0.6); } return q;
}
// Everybody who may be on a rope or in a window in this house.
export class Climb {
  constructor(h) { this.h = h; const B = (this.B = around(h).back), H = (this.H = B?.hang || null); this.edge = H ? B.top + 0.3 : 0; this.zb = h.D + h.EXT; this.wins = H ? h.windows.filter((w) => w.axis === 'z' && w.at > h.D - 0.01) : []; }
  // What he is doing up there, or null when he stands on his own feet.
  of(p) { const V = p.vault, on = p.hang || p.rope; if (V && V.b) return { k: 'in', V, W: V.dir[2] > 0 ? 0 : Math.PI, x: p.x, y: p.y, z: p.z }; if (on && this.H) return { k: 'rope', W: Math.PI, x: p.x, y: p.y, z: p.z, leap: !p.hang && !!p.rope }; return null; }
  wall(o) { return { y: o.y, wall: o.z - this.zb, leap: o.leap, top: this.edge - o.y < 1.4 ? this.edge : undefined, glass: this.wins.filter((w) => o.x > w.s0 - 0.3 && o.x < w.s1 + 0.3).map((w) => [w.y0, w.y1, soft(Math.min(o.x - w.s0, w.s1 - o.x), -0.3, -0.1)]) }; }
  pose(o, go) { return o.k === 'rope' ? onRope({ ...this.wall(o), go }) : through(o.V, o.x, o.y, o.z, o.V.swing && this.H ? this.wall({ ...o, y: o.V.a[1] }) : null); }
  blend(q, was, u) { const k = u * u * (3 - 2 * u); q.hip = mixA(q.hip, was.hip, k); q.lean = mix(q.lean, was.lean, k); q.feet = q.feet.map((f, i) => mixA(f, was.feet[i], k)); }
  // Where the rope runs for somebody who hangs on it: P: from the roof to his harness (rim: points of the roof, the edge first), H: his harness, G: where his hand holds it.
  line(o, rim, go = 0) {
    const u = o.k === 'in' ? soft(o.V.t, 0.02, 0.2) : 0, H = [o.x - 0.1 - 0.04 * u, o.y + BELLY - 0.24 * u, Math.max(this.zb + 0.13, o.z - 0.2 + 0.05 * u)], P = []; let k = 0; while (k < rim.length - 1) { const a = rim[k], b = rim[k + 1], u = (H[2] - a[2]) / (H[2] - b[2]), y = H[1] + (b[1] - H[1]) * u; if (y > a[1] + 0.004) k++; else break; } for (let i = rim.length - 1; i >= k; i--) P.push(rim[i]);
    const E = rim[k], d = E.map((v, i) => v - H[i]), l = Math.hypot(...d) || 1, s = clamp(Math.min(0.46 + 0.05 * go * Math.sin((o.y / 0.36) * 6.283), l * 0.8), 0.1, 0.5); return { P, H, B: [o.x, o.y + 0.93 - 0.22 * u, o.z + 0.08], E, d: d.map((v) => v / l), l, G: H.map((v, i) => v + (d[i] / l) * s) };
  }
}
