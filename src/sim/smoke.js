// Smoke: a cloud that fills a room, drifts out through open doors and thins out again. Nobody sees through the thick of it, not even with goggles; bullets go through. No drawing here.
import { clamp } from './rules.js';
export const LAST = 18, FADE = 6, BIG = 2.35, THICK = 2.4 /* how fast it swallows light, a metre */, BLIND = 1.7;
export const SOFT = 0.24; // how softly a cloud ends at the walls of its room
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Smoke {
  constructor(r) { this.r = r; this.list = []; this.blobs = []; }
  // A can goes off.
  pop(q) { const r = this.r, at = r.roomOf(q), c = { x: q.x, y: q.y, z: q.z, room: at, t: 0, out: new Map(), main: null, id: q.id }; c.main = this.blob(at, q.x, q.y, q.z); c.jet = this.blob(at, q.x, q.y, q.z); this.list.push(c); r.noise(q.x, q.y + 0.2, q.z, 7, 'hiss', 'me'); r.emit('smoke', { x: q.x, y: q.y, z: q.z, id: q.id }); }
  // One ball of smoke, kept inside its own room.
  blob(room, x, y, z) { const h = this.r.h, q = h.rooms[room], e = 0.09, f = q ? q.y : h.gy; return { x, y: f + 0.2, z, f, R: 0.05, k: 0, room, tall: q && !q.st ? 0 : 1, b: q ? [q.x0 - e, f - 0.05, q.z0 - (q.z0 < 0.01 ? h.EXT : e), q.x1 + e, f + h.H + (q.st ? 0.35 : 0.02), q.z1 + (q.z1 > h.D - 0.01 ? h.EXT : e)] : [x - 5, f - 0.05, z < 0 ? z - 5 : h.D + h.EXT, x + 5, f + 4, z < 0 ? -h.EXT : z + 5] }; }
  step(dt) {
    if (!this.list.length) return; const r = this.r; for (const c of this.list) {
      c.t += dt; const last = c.room < 0 ? LAST * 0.6 : LAST, fade = 1 - ease(last, last + FADE, c.t), grow = 1 - Math.exp(-c.t * 0.95), m = c.main; m.R = BIG * grow * (1 + 0.012 * c.t); m.k = Math.min(1, c.t * 1.6) * fade; m.y = m.f + 0.25 + 0.75 * grow; { const j = c.jet, a = ease(0, 0.5, c.t); j.k = 1.5 * Math.min(1, c.t * 5) * (1 - ease(1.1, 2.6, c.t)); j.R = 0.22 + 0.5 * a + 0.12 * c.t; j.y = m.f + 0.12 + 0.95 * a; } /* the first push out of the can goes straight up */ if (c.t > last + FADE) { c.done = true; continue; }
      if (c.t > 0.8 && c.room >= 0) for (const id of r.h.rooms[c.room].doors) { // out through whatever stands open
        const d = r.h.doors[id], D = r.doors.by[id], open = d.kind === 'arch' || d.off || !D || D.off ? 1 : clamp((D.d.open - 0.15) / 0.7, 0, 1), o = c.out.get(id); if (!o && open < 0.05) continue; const s = (d.s0 + d.s1) / 2, x = d.axis === 'x' ? d.at : s, z = d.axis === 'x' ? s : d.at, near = Math.hypot(x - m.x, z - m.z); if (!o) { if (near > m.R * 0.98) continue; const to = d.a === c.room ? d.b : d.a, b = this.blob(to, x, m.y, z), Q = r.h.rooms[c.room], i = d.axis === 'x' ? 0 : 2, up = d.axis === 'x' ? (Q.x0 + Q.x1) / 2 < x : (Q.z0 + Q.z1) / 2 < z; b.b[i + (up ? 0 : 3)] = (d.axis === 'x' ? x : z) + (up ? -0.6 : 0.6); b.neck = [d.axis === 'x' ? (up ? 1 : -1) : 0, d.axis === 'x' ? 0 : up ? 1 : -1, d.at, s, (d.s1 - d.s0) / 2]; b.wide = Math.max(0, (d.s1 - d.s0) / 2 - 0.45); /* it starts a step inside the smoky room, so there is no edge in the doorway */ c.out.set(id, { b, t: 0, near }); continue; }
        o.t += dt * open; const g = 1 - Math.exp(-o.t * 0.5), q = clamp((BIG * 1.12 - o.near) / BIG, 0.12, 1); o.b.R = (0.75 + 1.45 * q + o.b.wide * 0.8) * (0.35 + 0.65 * g); { const out = (0.35 + 0.75 * q) * g, i = d.axis === 'x' ? 0 : 2, up = o.b.neck[0] + o.b.neck[1]; if (i) o.b.z = z + up * out; else o.b.x = x + up * out; } /* it rolls on into the next room */ o.b.k = (0.55 + 0.45 * q) * Math.min(1, o.t * 1.1) * fade; o.b.y = o.b.f + 0.95 + 0.35 * g;
      }
    }
    if (this.list.some((c) => c.done)) this.list = this.list.filter((c) => !c.done); this.blobs = this.list.flatMap((c) => [c.main, c.jet, ...[...c.out.values()].map((o) => o.b)]).filter((b) => b.k > 0.01 && b.R > 0.06);
  }
  // How thick it is at a place, 0 to 1 and more where clouds meet.
  at(x, y, z) { let s = 0; for (const b of this.blobs) { const B = b.b; if (x < B[0] || y < B[1] || z < B[2] || x > B[3] || y > B[4] || z > B[5]) continue; s += this.dense(b, x, y, z); } return s; }
  // One cloud at a place inside its box.
  dense(b, x, y, z) { const B = b.b, e = Math.min(x - B[0], B[3] - x, z - B[2], B[5] - z); if (e <= 0) return 0; const N = b.neck; let g = 1; if (N && x * N[0] + z * N[1] < N[2] * (N[0] + N[1])) g = 1 - ease(N[4], N[4] + 0.12, Math.abs((N[0] ? z : x) - N[3])); /* on the smoky side only as wide as the doorway */ return g * b.k * (1 - ease(0.55, 1, Math.hypot(x - b.x, (y - b.y) * 1.1, z - b.z) / b.R)) * ease(0, SOFT, e); }
  // Somebody standing here has it in his eyes and throat.
  thick(p) { return this.blobs.length > 0 && this.at(p.x, p.y + 1.35, p.z) > 0.45; }
  // How much of it lies between two places.
  between(ax, ay, az, bx, by, bz) {
    let sum = 0; const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return 0;
    for (const b of this.blobs) { let t0 = 0, t1 = 1; const B = b.b; for (const [o, d, lo, hi] of [[ax, dx, B[0], B[3]], [ay, dy, B[1], B[4]], [az, dz, B[2], B[5]]]) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) t1 = -1; continue; } const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } const m = ((b.x - ax) * dx + (b.y - ay) * dy + (b.z - az) * dz) / (L * L), w = (b.R * 1.02) / L; t0 = Math.max(t0, m - w); t1 = Math.min(t1, m + w); if (t1 <= t0) continue; const n = 8, h = (t1 - t0) / n; for (let i = 0; i < n; i++) { const t = t0 + h * (i + 0.5); sum += this.dense(b, ax + dx * t, ay + dy * t, az + dz * t) * h * L; } } return sum * THICK;
  }
  hides(...q) { return this.blobs.length > 0 && this.between(...q) > BLIND; }
}
