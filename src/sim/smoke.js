// Smoke: a cloud that fills a room, drifts out through open doors and thins out again. Nobody sees through the thick of it, not even with goggles; bullets go through. No drawing here.
import { clamp } from './rules.js';
export const LAST = 18, FADE = 6, BIG = 2.35, THICK = 2.4 /* how fast it swallows light, a metre */, BLIND = 1.7;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Smoke {
  constructor(r) { this.r = r; this.list = []; this.blobs = []; }
  // A can goes off.
  pop(q) { const r = this.r, at = r.roomOf(q), c = { x: q.x, y: q.y, z: q.z, room: at, t: 0, out: new Map(), main: null, id: q.id }; c.main = this.blob(at, q.x, q.y, q.z); this.list.push(c); r.noise(q.x, q.y + 0.2, q.z, 7, 'hiss', 'me'); r.emit('smoke', { x: q.x, y: q.y, z: q.z, id: q.id }); }
  // One ball of smoke, kept inside its own room.
  blob(room, x, y, z) { const h = this.r.h, q = h.rooms[room], e = 0.09, f = q ? q.y : h.gy; return { x, y: f + 0.2, z, f, R: 0.05, k: 0, room, tall: q && !q.st ? 0 : 1, b: q ? [q.x0 - e, f - 0.05, q.z0 - (q.z0 < 0.01 ? h.EXT : e), q.x1 + e, f + h.H + (q.st ? 0.35 : 0.02), q.z1 + (q.z1 > h.D - 0.01 ? h.EXT : e)] : [x - 5, f - 0.05, z < 0 ? z - 5 : h.D + h.EXT, x + 5, f + 4, z < 0 ? -h.EXT : z + 5] }; }
  step(dt) {
    if (!this.list.length) return; const r = this.r; for (const c of this.list) {
      c.t += dt; const last = c.room < 0 ? LAST * 0.6 : LAST, fade = 1 - ease(last, last + FADE, c.t), grow = 1 - Math.exp(-c.t * 0.95), m = c.main; m.R = BIG * grow * (1 + 0.012 * c.t); m.k = Math.min(1, c.t * 1.6) * fade; m.y = m.f + 0.25 + 0.75 * grow; if (c.t > last + FADE) { c.done = true; continue; }
      if (c.t > 1.2 && c.room >= 0) for (const id of r.h.rooms[c.room].doors) { // out through whatever stands open
        const d = r.h.doors[id], D = r.doors.by[id], open = d.kind === 'arch' || d.off || !D || D.off ? 1 : clamp((D.d.open - 0.15) / 0.7, 0, 1), o = c.out.get(id); if (!o && open < 0.05) continue; const s = (d.s0 + d.s1) / 2, x = d.axis === 'x' ? d.at : s, z = d.axis === 'x' ? s : d.at, near = Math.hypot(x - m.x, z - m.z); if (!o) { if (near > m.R * 0.98) continue; const to = d.a === c.room ? d.b : d.a, b = this.blob(to, x, m.y, z); if (to < 0) { const g = z < 1 ? -r.h.EXT : r.h.D + r.h.EXT; b.b[z < 1 ? 5 : 2] = g; } c.out.set(id, { b, t: 0, near }); continue; }
        o.t += dt * open; const g = 1 - Math.exp(-o.t * 0.5), q = clamp((BIG * 1.12 - o.near) / BIG, 0.12, 1); o.b.R = (0.4 + 1.35 * q) * g; o.b.k = (0.35 + 0.65 * q) * Math.min(1, o.t * 0.9) * fade; o.b.y = o.b.f + 0.9 + 0.25 * g;
      }
    }
    if (this.list.some((c) => c.done)) this.list = this.list.filter((c) => !c.done); this.blobs = this.list.flatMap((c) => [c.main, ...[...c.out.values()].map((o) => o.b)]).filter((b) => b.k > 0.01 && b.R > 0.06);
  }
  // How thick it is at a place, 0 to 1 and more where clouds meet.
  at(x, y, z) { let s = 0; for (const b of this.blobs) { const B = b.b; if (x < B[0] || y < B[1] || z < B[2] || x > B[3] || y > B[4] || z > B[5]) continue; s += b.k * (1 - ease(0.55, 1, Math.hypot(x - b.x, (y - b.y) * 1.1, z - b.z) / b.R)); } return s; }
  // How much of it lies between two places.
  between(ax, ay, az, bx, by, bz) {
    let sum = 0; const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return 0;
    for (const b of this.blobs) { let t0 = 0, t1 = 1; const B = b.b; for (const [o, d, lo, hi] of [[ax, dx, B[0], B[3]], [ay, dy, B[1], B[4]], [az, dz, B[2], B[5]]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) t1 = -1; continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } const m = ((b.x - ax) * dx + (b.y - ay) * dy + (b.z - az) * dz) / (L * L), w = (b.R * 1.02) / L; t0 = Math.max(t0, m - w); t1 = Math.min(t1, m + w); if (t1 <= t0) continue; const n = 8, h = (t1 - t0) / n; for (let i = 0; i < n; i++) { const t = t0 + h * (i + 0.5); sum += b.k * (1 - ease(0.55, 1, Math.hypot(ax + dx * t - b.x, (ay + dy * t - b.y) * 1.1, az + dz * t - b.z) / b.R)) * h * L; } } return sum * THICK;
  }
  hides(...q) { return this.blobs.length > 0 && this.between(...q) > BLIND; }
}
