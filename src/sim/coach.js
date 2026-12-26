// What an instructor would write down behind you: how quickly you shoot once you see an armed man, whether you look into the corners of a room you walk into. No drawing. It only watches.
import { clamp, wrap } from './rules.js';
const GIVEN = ['yield', 'down', 'tied', 'shield', 'held'], LATE = 4;
export class Coach {
  constructor(r) { this.r = r; this.next = 0; this.seen = new Map(); this.react = []; this.rooms = 0; this.corners = [0, 0]; this.look = null; this.was = -1; this.back = 0; }
  // Every shot of yours: was it at somebody you had just seen?
  shot(d) { const P = this.r.me; for (const [p, q] of this.seen) { if (q.done) continue; const [ex, ey, ez] = this.r.minds.eye(p), [hx, hy, hz] = P.head(), dx = ex - hx, dy = ey - 0.35 - hy, dz = ez - hz, l = Math.hypot(dx, dy, dz) || 1; if ((d[0] * dx + d[1] * dy + d[2] * dz) / l < Math.cos(0.1 + 0.4 / l)) continue; q.done = 1; this.react.push(this.r.time - q.t); } }
  step(dt) {
    const r = this.r, P = r.me; if (r.entered === undefined || P.dead || r.done) return; this.corner(); if ((this.next -= dt) > 0) return; this.next = 0.05; const [hx, hy, hz] = P.head();
    for (const p of r.people) { const q = this.seen.get(p); if (!p.armed || !p.gun || p.dead || p.asleep || p.lie || GIVEN.includes(p.mode)) { if (q) this.seen.delete(p); continue; } const [ex, ey, ez] = r.minds.eye(p), l = Math.hypot(ex - hx, ey - hy, ez - hz), on = l < 14 && Math.abs(wrap(Math.atan2(ex - hx, ez - hz) - P.yaw)) < 0.62 && r.clear(hx, hy, hz, ex, ey - 0.2, ez); if (on) { if (!q) this.seen.set(p, { t: r.time, at: r.time }); else { q.at = r.time; if (!q.done && r.time - q.t > LATE) q.done = 1; } } else if (q && r.time - q.at > 1.2) this.seen.delete(p); }
  }
  // The two corners beside the doorway are the ones that get people: did you look at them in the first seconds?
  corner() {
    const r = this.r, P = r.me, id = r.roomOf(P), h = r.h; if (id !== this.was) { const q = h.rooms[id]; if (q && q.type !== 'hall' && q.of === undefined && this.was !== -1 && !(this.did ||= new Set()).has(id)) { this.did.add(id); const i = q.in, C = [[i.x0, i.z0], [i.x0, i.z1], [i.x1, i.z0], [i.x1, i.z1]].map(([x, z]) => ({ x, z, d: Math.hypot(x - P.x, z - P.z) })).sort((a, b) => a.d - b.d).slice(0, 2); if (this.look) this.done(); this.look = { t: r.time, id, C }; } this.was = id; }
    const L = this.look; if (!L) return; for (const c of L.C) if (!c.ok && Math.abs(wrap(Math.atan2(c.x - P.x, c.z - P.z) - P.yaw)) < 0.7) c.ok = 1; if (L.C.every((c) => c.ok) || r.time - L.t > 3) this.done();
  }
  done() { const L = this.look; this.look = null; this.corners[0] += L.C.filter((c) => c.ok).length; this.corners[1] += 2; }
  // For the last page: how it went and the one thing to work on. usual: your reaction in the raids before.
  report(usual = 0) {
    const R = this.react.map((t) => clamp(t, 0.05, LATE)).sort((a, b) => a - b), mid = R.length ? R[Math.floor((R.length - 1) / 2)] : 0, [a, n] = this.corners, k = n ? a / n : 1, S = this.r.score; let tip = '';
    if (n >= 6 && k < 0.6) tip = 'Look into both corners beside the door as you step in.'; else if (R.length >= 2 && mid > 1.3) tip = 'Have the gun up before you go through a door.'; else if (S.shots > 12 && S.hits / S.shots < 0.35) tip = 'Fewer rounds, better placed. Stop, aim, then fire.'; else if (usual && mid && mid < usual * 0.9) tip = `Quicker than your usual ${usual.toFixed(1)} s.`; else if (n >= 6 && k > 0.85) tip = 'Corners first, every time. That is how it is done.';
    return { react: mid, best: R[0] || 0, n: R.length, corners: [a, n], tip };
  }
}
