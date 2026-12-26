// The other ways in while a raid runs: windows that break and can be climbed through, a rope from the roof, and places in walls where a charge makes a hole. No drawing here.
// house/ways.js says where they are. Nothing here ever happens to you by surprise: a hole is only blown by you, and a window only breaks when somebody shoots it or goes through it.
import { mend } from '../house/ways.js'; import { clamp } from './rules.js';
const HITS = 4; // so many bullets and the rest of the glass falls out
const REACH = 0.8; // how far in front of him his boots are when they meet the glass
// A soft line through rows of [when, values...]: no jerk at any of them, and it never swings past one.
export function curve(K, t) {
  const n = K.length - 1; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n][0]) return K[n].slice(1); let i = 0; while (t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u, slope = (j, c) => { if (j < 1 || j >= n) return 0; const p = (K[j][c] - K[j - 1][c]) / (K[j][0] - K[j - 1][0]), q = (K[j + 1][c] - K[j][c]) / (K[j + 1][0] - K[j][0]); return p * q <= 0 ? 0 : (2 * p * q) / (p + q); }, o = [];
  for (let c = 1; c < a.length; c++) o.push((2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * slope(i, c) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * h * slope(i + 1, c)); return o;
}
// How far he is over a low sill, 0 to 1: first the glass has to go.
export const wayIn = (V, t) => { const t0 = V.hit ? 0.17 : 0; return clamp((t - t0) / (1 - t0), 0, 1); };
// Where he is at that moment. Off the rope: into the wall, a push away from it, and in. Over a sill: up to it, onto it, down behind it.
export function way(V, t) {
  const { a, b, c } = V, d = V.dir[2], s0 = (a[2] - b[2]) * d, s1 = (c[2] - b[2]) * d; if (V.swing) { const [x, y, s] = curve([[0, a[0], a[1], s0], [0.14, a[0], a[1] - 0.03, s0 + 0.05], [0.27, a[0] + (b[0] - a[0]) * 0.4, a[1] + (b[1] - a[1]) * 0.3 + 0.02, s0 - 0.26], [0.39, b[0], a[1] + (b[1] - a[1]) * 0.8 + 0.05, s0 - 0.62], [0.6, b[0], b[1], 0], [0.82, c[0], c[1], s1 * 0.97], [1, c[0], c[1], s1]], t); return [x, y, b[2] + s * d]; }
  const u = wayIn(V, t), near = Math.max(s0, -0.46), [x, y, s] = curve([[0, a[0], a[1], s0], [0.22, b[0], a[1], near], [0.5, b[0], b[1], 0], [0.8, c[0], c[1], s1 * 0.94], [1, c[0], c[1], s1]], u); return [x, y, b[2] + s * d];
}
// Whether he keeps low just then.
export const ducks = (V) => (V.swing ? V.t > 0.1 && V.t < 0.86 : wayIn(V, V.t) > 0.27 && V.t < 0.86);
export class Breach {
  constructor(r) {
    this.r = r; const h = r.h; mend(h); this.panes = new Map(); this.plugs = []; this.own = false; for (const b of r.world.b) if (b.spot !== undefined) { b.off = false; this.plugs[b.spot] = b; } else if (b.window !== undefined) { b.off = false; b.mat = 'glass'; b.hits = 0; this.panes.set(b.window, b); }
    // A wall you can blow open is written like a door, so a charge works the same on both.
    this.walls = h.spots.map((s) => { const x = s.axis === 'x', w = s.s1 - s.s0, m = (s.s0 + s.s1) / 2; return { wall: s, id: 'w' + s.id, w, mid: m, x: x ? s.at : m, z: x ? m : s.at, y: s.y0, hx: x ? s.at : s.s0, hz: x ? s.s0 : s.at, cx: x ? 0 : 1, cz: x ? 1 : 0, ox: x ? 1 : 0, oz: x ? 0 : 1, d: { open: 0, y0: s.y0, y1: s.y1, ext: false }, charge: null, off: false }; });
  }
  // The place in a wall you are looking at, if there is one within reach.
  look(P, far) {
    const [hx, hy, hz] = P.head(), [ax, ay, az] = P.aim(); let best = null, bs = 0.6; for (const D of this.walls) { if (D.wall.open || D.charge || Math.abs(D.y - P.y) > 0.7) continue; const s = clamp((P.x - D.hx) * D.cx + (P.z - D.hz) * D.cz, 0.1, D.w - 0.1), gap = Math.hypot(P.x - D.hx - D.cx * s, P.z - D.hz - D.cz * s); if (gap > far) continue; const dx = D.x - hx, dy = D.y + 1.15 - hy, dz = D.z - hz, l = Math.hypot(dx, dy, dz) || 1, c = Math.max((ax * dx + ay * dy + az * dz) / l, gap < 0.9 ? Math.abs(ax * D.ox + az * D.oz) * (((D.x - hx) * D.ox + (D.z - hz) * D.oz) * (ax * D.ox + az * D.oz) > 0 ? 1 : 0) * 0.92 : 0); if (c < bs || (far > 1.4 && !this.free(P, D))) continue; bs = c; best = D; } return best;
  }
  // Nothing but air between you and that wall.
  free(P, D) { const [hx, hy, hz] = P.head(), n = this.r.doors.side(D, P.x, P.z) * (this.r.h.T / 2 + 0.05); return this.r.bare(hx, hy, hz, D.x + D.ox * n, D.y + 1.4, D.z + D.oz * n); }
  // The charge went off: a hole you can walk, see and shoot through.
  blow(D) { const r = this.r, s = D.wall; D.off = s.open = true; const b = this.plugs[s.id]; if (b) b.off = true; if (!this.own) { const n = r.nav; this.own = true; r.nav = Object.assign(Object.create(Object.getPrototypeOf(n)), n, { ok: n.ok.map((g) => g.slice()) }); } r.nav.through(r.world, s); r.lightDue = true; }
  // The glass goes. With somebody coming through it the frame and the curtain go too.
  pane(id, dir, through = false, who = 'me') {
    const r = this.r, w = r.h.windows[id], b = this.panes.get(id); if (!w || (w.broken && !(through && !w.through))) return; const first = !w.broken; w.broken = true; if (through) w.through = true; if (b) { if (through || !b.veil) b.off = true; else b.mat = 'cloth'; } r.lightDue = true; r.emit('smash', { w, dir, through, first, who, x: (w.s0 + w.s1) / 2, y: (w.y0 + w.y1) / 2, z: w.at, axis: w.axis }); if (first) { const s = (w.s0 + w.s1) / 2; r.noise(w.axis === 'z' ? s : w.at, (w.y0 + w.y1) / 2, w.axis === 'z' ? w.at : s, through ? 14 : 10, 'glass', who); }
  }
  // Through a window: over the sill, or off the rope feet first. Where it starts, the sill, and where you land.
  through(p, w, swing) {
    const r = this.r, h = r.h, q = h.rooms[w.room], s = w.at < 0.01 ? 1 : -1, inn = r.outside(p), x = clamp(p.x, w.s0 + 0.28, w.s1 - 0.28), X = w.s1 - w.s0 > 0.56 ? x : (w.s0 + w.s1) / 2, to = inn ? (([a, b]) => [a, q.y, b])(r.nav.land(q, X, w.at + s * 0.6)) : [X, h.gy, w.at - s * (h.EXT + 0.55)], far = Math.hypot(to[0] - X, to[2] - w.at);
    const V = { t: 0, T: (swing ? 1.3 : w.broken ? 1.25 : 1.45) + Math.max(0, far - 0.8) * 0.35, w, swing, inn, hit: !swing && !w.broken, half: h.EXT / 2, dir: [0, 0, inn ? s : -s], cut: 0.1, a: [p.x, p.y, p.z], b: [X, w.y0 - 0.46, w.at - s * h.EXT / 2], c: to }; if (swing) for (V.cut = 0.4; V.cut < 0.6 && (way(V, V.cut)[2] - V.b[2]) * V.dir[2] < -REACH; ) V.cut += 0.005; return V; // the pane goes when his boots are there, not before
  }
  // One step of that way. Says true at the end.
  fly(p, V, dt) {
    V.t = Math.min(1, V.t + dt / V.T); const t = V.t; [p.x, p.y, p.z] = way(V, t);
    return t >= 1;
  }
  shot(b, d, n, who) { b.hits += n; if (b.hits >= HITS && b.mat === 'glass' && (this.r.h.climb.includes(b.window) || this.r.h.ropes.includes(b.window))) this.pane(b.window, d, false, who); }
}
