// Doors that swing: opened gently, pushed with your body, kicked, or shut.
import { clamp } from './rules.js';
import { leafOf, SLOW } from './leaves.js';
export const WIDE = 1.5;
export class Doors {
  constructor(raid) { this.r = raid; this.h = raid.h; this.list = this.h.doors.filter((d) => d.kind !== 'arch').map((d) => { const D = { d, id: d.id, ...leafOf(this.h, d), v: 0, want: null, speed: 0, locked: false /* the owner wants no locks: every door opens, or is kicked or blown in */, pick: 0, w: d.s1 - d.s0, mid: (d.s0 + d.s1) / 2, broken: false }; const off = d.ext ? d.at + (d.b < 0 ? 0.03 : -0.03) : d.at + d.into * (this.h.T / 2 - 0.022), hs = d.hinge ? d.s1 : d.s0, c = d.hinge ? -1 : 1; if (d.axis === 'x') { D.hx = off; D.hz = hs; D.cx = 0; D.cz = c; D.ox = d.into; D.oz = 0; } else { D.hx = hs; D.hz = off; D.cx = c; D.cz = 0; D.ox = 0; D.oz = d.into; } D.x = d.axis === 'x' ? d.at : D.mid; D.z = d.axis === 'x' ? D.mid : d.at; D.y = d.y0; return D; }); this.by = []; for (const D of this.list) this.by[D.id] = D; }
  // How far a leaf can be pushed past its usual stop before it meets a wall or furniture.
  far(D) { if (D.max) return D.max; D.max = WIDE + 0.05; for (let a = 1.6; a < 2.75; a += 0.08) { const [x, z] = this.dir(D, a); let hit = false; for (const k of [0.35, 0.7, 1]) { const px = D.hx + x * D.w * k, pz = D.hz + z * D.w * k; this.r.world.near(px - 0.03, D.y + 0.05, pz - 0.03, px + 0.03, D.y + 1.9, pz + 0.03, () => { hit = true; }); } if (hit) break; D.max = a; } return D.max; }
  dir(D, a = D.d.open) { const c = Math.cos(a), s = Math.sin(a); return [D.cx * c + D.ox * s, D.cz * c + D.oz * s]; }
  // Which side of the wall a point is on: 1 = the side the door opens into.
  side(D, x, z) { return (x - D.x) * D.ox + (z - D.z) * D.oz >= 0 ? 1 : -1; }
  gap(D, x, z) { return Math.hypot(x - D.x, z - D.z); }
  // What holds this door shut for somebody: a chair under the handle on the other side, or a wedge of yours. On its own side it is simply pulled away, and enough kicks break it loose.
  held(D, P) { const s = P ? this.side(D, P.x, P.z) : 0; return D.block && (s <= 0 || (D.block.nails && P !== this.r.me && !P?.mate)) /* nobody pulls nails out quickly */ ? D.block : D.wedge && s !== D.wedge.side ? D.wedge : null; }
  stuck(D, who) { if (!D.block && !D.wedge) return null; const B = this.held(D, who === 'me' ? this.r.me : who); if (B) return B; this.loose(D, 0); this.unwedge(D, who); return null; }
  unwedge(D, who, force = 0) { if (!D.wedge) return; const { side } = D.wedge; D.wedge = null; if ((who === 'me' || who?.mate) && !force) this.r.me.tools.wedges++; /* your team hands it back to you */ this.r.emit('wedgeout', { D, side, who, force }); }
  loose(D, force = 1) { if (!D.block) return; const { nails } = D.block; D.block = null; this.r.emit('unwedged', { D, force, nails }); }
  open(D, speed = 2.1, who) { if (D.locked) return false; if (this.stuck(D, who)) { D.tried = 1; if (this.r.time > (D.rattle || 0)) { D.rattle = this.r.time + 0.8; this.r.emit('door', { D, kind: 'stuck', who }); this.r.noise(D.x, D.y + 1, D.z, 4, 'door', who); } return false; } if (D.d.open < 0.02) { const creak = D.creak && speed < SLOW; this.r.emit('door', { D, kind: 'open', who, creak }); if (creak) this.r.noise(D.x, D.y + 1, D.z, 5, 'door', who); /* pushed quickly it keeps quiet, but whoever runs is heard anyway */ } D.want = WIDE; D.speed = speed * D.heavy; return true; }
  shut(D, speed = 2.3, who) { D.want = 0; D.speed = speed * D.heavy; this.r.emit('door', { D, kind: 'close', who }); }
  kick(D, who) { const was = D.d.open; const B = this.stuck(D, who); if (B) { D.tried = 1; if (--B.n > 0) { this.r.emit('door', { D, kind: 'stuck', kick: 1, who }); this.r.noise(D.x, D.y + 1, D.z, 15, 'kick', who); if (B === D.block) this.r.tricks?.rammed(D, who); return false; } this.loose(D); this.unwedge(D, who, 1); } D.locked = false; D.broken = D.broken || was < 0.05; D.want = null; D.v = 9.5; if (was < 0.05) D.d.open = 0.03; this.r.emit('door', { D, kind: was < 0.05 ? 'burst' : 'kick', who }); this.r.noise(D.x, D.y + 1, D.z, 15, 'kick', who); for (const p of this.r.people) if (Math.abs(p.y - D.y) < 1 && this.side(D, p.x, p.z) > 0 && Math.hypot(p.x - D.hx - D.ox * 0.4 - D.cx * 0.4, p.z - D.hz - D.oz * 0.4 - D.cz * 0.4) < 0.95) p.stun = Math.max(p.stun || 0, 1.1); }
  // A shotgun against the lock: the bolt goes and the door swings in a little.
  blast(D, who) { if (this.r.range?.hall) return; D.hits = (D.hits || 0) + 1; if (D.hits < 3 || !(D.locked || (D.d.ext && D.d.open < 0.05))) return; D.locked = false; D.broken = true; D.want = null; D.d.open = Math.max(D.d.open, 0.03); D.v = 2.4; this.r.emit('door', { D, kind: 'lock', who }); }
  // A blast close by shakes the doors that hang loose: the two nearest are heard.
  shake(x, y, z, r) { this.list.filter((D) => D.loose && !D.off && D.d.open < 0.6 && Math.abs(D.y + 1 - y) < 2.5).map((D) => [Math.hypot(D.x - x, D.z - z), D]).filter(([g]) => g < r).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([g, D]) => this.r.emit('door', { D, kind: 'rattle', k: 1 - g / r })); }
  step(dt) {
    for (const D of this.list) { const d = D.d, a0 = d.open; if (D.want !== null) { const e = D.want - d.open, m = D.speed * dt; if (Math.abs(e) <= m) { d.open = D.want; if (D.want === 0) this.r.emit('door', { D, kind: 'latch' }); D.want = null; D.v = 0; } else { D.v = Math.sign(e) * D.speed * clamp(0.35 + Math.abs(e) * 1.6, 0.35, 1); d.open += D.v * dt; } } else if (Math.abs(D.v) > 0.02) { d.open += D.v * dt; D.v *= Math.exp(-dt * 2.4); if (d.open > Math.max(a0, WIDE + 0.05)) { d.open = Math.max(a0, WIDE + 0.05); if (D.v > 2.5) this.r.emit('door', { D, kind: 'bang' }); D.v *= -0.22; } else if (d.open < 0.015) { d.open = 0; D.v = 0; } } if (d.open !== a0) { D.moved = true; this.r.lightDue = true; } }
  }
  // A door that opens towards you: you step back and to the side it opens on, so you never end up behind it.
  yieldTo(P, dt) { for (const D of this.list) { if (!(D.want > 0) || Math.abs(P.y - D.y) > 0.6 || this.side(D, P.x, P.z) < 0) continue; const rx = P.x - D.hx, rz = P.z - D.hz, along = rx * D.cx + rz * D.cz, d = Math.hypot(rx, rz); if (along < -0.1 || d > D.w + 0.25) continue; const k = Math.min(dt * 2.6, D.w + 0.26 - d), nx = D.ox * 0.75 + D.cx * 0.75, nz = D.oz * 0.75 + D.cz * 0.75; P.x += nx * k; P.z += nz * k; } }
  // Keeps a round body out of the leaves. A body that leans on a loose door moves it.
  keep(P, r, push) {
    for (const D of this.list) {
      if (Math.abs(P.y - D.y) > 1.6 || Math.hypot(P.x - D.hx, P.z - D.hz) > D.w + 0.6) continue; const [ux, uz] = this.dir(D), rx = P.x - D.hx, rz = P.z - D.hz, t = clamp(rx * ux + rz * uz, 0, D.w), qx = rx - ux * t, qz = rz - uz * t, q = Math.hypot(qx, qz), R = r + 0.022; if (q >= R || q < 1e-6) continue; const nx = qx / q, nz = qz / q, over = R - q;
      // s: +1 when the body is on the side that pushes the door further open
      const ax = -Math.sin(D.d.open) * D.cx + Math.cos(D.d.open) * D.ox, az = -Math.sin(D.d.open) * D.cz + Math.cos(D.d.open) * D.oz, s = nx * ax + nz * az < 0 ? 1 : -1, now = this.r.time; if (s < 0 && push && D.want === null) { D.lean = now - (D.leanAt ?? -9) < 0.15 ? (D.lean || 0) + now - D.leanAt : 0; D.leanAt = now; } const loose = D.d.open > 0.015 && t > 0.12 && push && (s > 0 || (D.lean > 0.4 && D.want === null)); // leaning on the back of an open door for a moment moves it too, so it can't pen you in
     
      if (loose) { const a = D.d.open + (s * over) / Math.max(t, 0.25), b = clamp(a, 0.02, a > WIDE ? this.far(D) : WIDE + 0.05), done = Math.abs(b - D.d.open) / Math.max(1e-6, Math.abs(a - D.d.open)); if (D.want === 0) D.want = null; if (D.v * s < 0) D.v = 0; if (!D.rub || this.r.time - D.rub > 0.9) { D.rub = this.r.time; this.r.emit('door', { D, kind: 'push' }); } D.d.open = b; D.moved = true; this.r.lightDue = true; P.x += nx * over * (1 - done) ; P.z += nz * over * (1 - done); } else { P.x += nx * over; P.z += nz * over; }
    }
  }
  // Where a straight line meets a door leaf: {t, D, n}
  ray(ox, oy, oz, dx, dy, dz, max, skip) {
    let best = null; for (const D of this.list) { if (skip === D) continue; const y0 = D.d.y0, y1 = D.d.y1; const [ux, uz] = this.dir(D), nx = -uz, nz = ux, den = dx * nx + dz * nz; if (Math.abs(den) < 1e-5) continue; const t = ((D.hx - ox) * nx + (D.hz - oz) * nz) / den; if (t <= 0.001 || t >= max || (best && t >= best.t)) continue; const y = oy + dy * t; if (y < y0 || y > y1) continue; const s = (ox + dx * t - D.hx) * ux + (oz + dz * t - D.hz) * uz; if (s < 0 || s > D.w) continue; best = { t, D, n: den < 0 ? [nx, 0, nz] : [-nx, 0, -nz], s, y: y - y0 }; } return best;
  }
}
