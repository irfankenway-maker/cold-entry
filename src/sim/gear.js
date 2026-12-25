// Flashbangs and door charges: throwing, bouncing, going off, and what that does to everyone near.
import { clamp } from './rules.js';
export class Gear {
  constructor(r) { this.r = r; this.live = []; this.cans = []; /* empty smoke cans on the floor */ this.n = 0; this.chems = []; this.lit = new Set(); }
  // A chem light on the floor of a cleared room, so everybody can see it has been done. One for each room people would count.
  chem(m, to) { const r = this.r, P = m || r.me, at = to ?? r.roomOf(P); if (at < 0) return false; const q = r.h.rooms[at], k = q.of ?? q.id; if (this.lit.has(k)) return false; this.lit.add(k); const s = Math.sin(P.yaw), c = Math.cos(P.yaw), y = P.y + 1.02; let v = [s * 1.1, 0.4, c * 1.1]; if (to !== undefined) { const i = q.in, dx = (i.x0 + i.x1) / 2 - P.x, dz = (i.z0 + i.z1) / 2 - P.z; v = [dx / 0.75, 2.2, dz / 0.75]; } this.add([P.x + s * 0.25, y, P.z + c * 0.25], v, P, 1e9, 1); const o = this.live[this.live.length - 1]; o.room = at; this.chems.push(o); return true; }
  // From a hand, in the direction you look.
  toss(o, dir, vel = [0, 0], who = 'me', smoke = 0) { const v = smoke ? 7.6 : 8.6; this.add(o, [dir[0] * v + vel[0], dir[1] * v + 1.5, dir[2] * v + vel[1]], who, smoke ? 1.5 : 1.45, 0, smoke); }
  // A teammate's underarm throw at a place.
  lob(m, o, t, side = 0) { const d = Math.hypot(t[0] - o[0], t[2] - o[2]), T = clamp(d / 5.5, 0.32, 0.8), g = 9.8; this.add(o, [(t[0] - o[0]) / T, (t[1] - o[1]) / T + 0.5 * g * T, (t[2] - o[2]) / T], m, 1.2, 0, 0, side); }
  add(o, v, who, fuse, chem = 0, smoke = 0, side = 0) { const q = { id: ++this.n, x: o[0], y: o[1], z: o[2], vx: v[0], vy: v[1], vz: v[2], fuse, who, rest: 0, spin: 0, chem, smoke, yaw: this.r.rand() * 6.28 }; this.live.push(q); this.r.emit(chem ? 'chem' : 'throw', { q, who, side }); }
  step(dt) {
    const r = this.r; for (const q of this.live) {
      q.fuse -= dt; if (!q.rest) {
        q.vy -= 9.8 * dt; let left = dt; for (let k = 0; k < 3 && left > 1e-5; k++) {
          const s = Math.hypot(q.vx, q.vy, q.vz); if (s < 1e-3) break; const dx = q.vx / s || 1e-9, dy = q.vy / s || 1e-9, dz = q.vz / s || 1e-9, L = s * left + 0.035, w = r.world.ray(q.x, q.y, q.z, dx, dy, dz, L, (b) => b.rail || b.gone), D = r.doors.ray(q.x, q.y, q.z, dx, dy, dz, L); const h = w && (!D || w.t < D.t) ? w : D; if (!h) { q.x += q.vx * left; q.y += q.vy * left; q.z += q.vz * left; break; }
          const m = Math.max(0, h.t - 0.036); q.x += dx * m; q.y += dy * m; q.z += dz * m; left -= m / s; const n = h.n, vn = q.vx * n[0] + q.vy * n[1] + q.vz * n[2], soft = h.b?.mat === 'cloth' ? 0.12 : 0.36; if (h.b?.mat === 'glass' && h.b.window !== undefined && s > 5) { r.emit('hit', { at: [q.x, q.y, q.z], n, mat: 'glass', b: h.b, pow: 0.6 }); r.breach.shot(h.b, [dx, dy, dz], 9, q.who); q.x += dx * 0.09; q.y += dy * 0.09; q.z += dz * 0.09; continue; }
          for (const [i, k2] of [[0, 'vx'], [1, 'vy'], [2, 'vz']]) q[k2] = (q[k2] - n[i] * vn) * 0.74 - n[i] * vn * soft; if (Math.abs(vn) > 0.7) { r.emit('clink', { x: q.x, y: q.y, z: q.z, v: Math.abs(vn) * (q.chem ? 0.25 : 1) }); if (!q.chem) r.noise(q.x, q.y, q.z, 3.5, 'step', 'me'); } if (n[1] > 0.7 && Math.hypot(q.vx, q.vy, q.vz) < 0.5) { q.rest = 1; q.vx = q.vy = q.vz = 0; break; }
        }
        q.spin += dt * Math.hypot(q.vx, q.vz) * 9;
      }
      if (q.chem) { if (q.rest || (q.age = (q.age || 0) + dt) > 6) q.done = q.rest = 1; } else if (q.smoke) { if (q.fuse <= 0 && !q.out) { q.out = 1; this.r.smoke.pop(q); } if (q.out && q.rest) { q.done = 1; this.cans.push(q); } } else if (q.fuse <= 0) { q.done = true; this.bang(q); }
    }
    if (this.live.some((q) => q.done)) this.live = this.live.filter((q) => !q.done);
  }
  // How hard it reaches a head: straight sight counts most, looking away helps.
  reach(o, eye, yaw, R) { const r = this.r, dx = o[0] - eye[0], dy = o[1] - eye[1], dz = o[2] - eye[2], d = Math.hypot(dx, dy, dz); if (d > R) return 0; const see = r.bare(o[0], o[1] + 0.06, o[2], eye[0], eye[1], eye[2]), face = d < 0.5 ? 1 : (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / d; return see ? clamp(1.12 - (d / R) * 0.75, 0, 1) * (0.62 + 0.38 * clamp(face * 1.6 + 0.4, 0, 1)) : clamp(0.42 - d / R, 0, 0.3); }
  bang(q) {
    const r = this.r, o = [q.x, q.y + 0.04, q.z]; r.emit('flash', { x: q.x, y: q.y, z: q.z, who: q.who }); r.doors.shake(q.x, q.y, q.z, 8); r.noise(q.x, q.y + 0.3, q.z, 30, 'boom', q.who); for (const p of r.people) { if (p.dead || p.tied) continue; const k = this.reach(o, r.minds.eye(p), p.yaw + p.headYaw, 7.5); if (k > 0.12) this.stagger(p, k, 1.4 + 3.4 * k); } const P = r.me, k = this.reach(o, P.head(), P.yaw, 7); if (k > 0.05 && !P.dead) { P.daze = Math.max(P.daze, k * 1.05); r.emit('dazed', { k }); }
  }
  stagger(p, k, time) { if (p.goal) return;
    const r = this.r; p.daze = Math.max(p.daze || 0, r.time + time); p.stun = Math.max(p.stun || 0, time); p.sees = false; p.notice = 0; p.nt?.fill(0); p.blind = 0; p.burst = 0; p.asleep = false; if (p.path && p.mode !== 'yield') p.path = null; if (!p.armed) { if (!['down', 'tied'].includes(p.mode)) { if (p.lie || p.clip === 'sit') { p.up = p.up || r.time + time * 0.6; p.after = 'cower'; if (p.mode === 'idle') p.mode = 'wary'; } else { p.mode = 'cower'; p.t = 0; } } return; }
    if (['yield', 'down', 'tied'].includes(p.mode)) return; if (p.lie || p.clip === 'sit') { p.up = p.up || r.time + time * 0.7; p.after = 'hold'; } if (!p.known) p.known = { x: r.me.x, y: r.me.y, z: r.me.z, t: r.time, sure: 0.3 }; if (p.mode === 'idle' || p.mode === 'wary') { p.mode = 'hold'; p.t = 0; p.delay = 0; } p.dazedOnce = (p.dazedOnce || 0) + 1; if (!p.lie && p.clip !== 'sit' && r.rand() < (1 - p.nerve) * 0.75 * k * r.L.yield / p.dazedOnce) p.giveAt = r.time + 0.5 + r.rand() * time * 0.8;
  }
  // A charge on a door or a wall: the leaf or the bricks fly in, everyone near it is thrown off balance.
  boom(D, who = 'me') {
    const r = this.r, mate = who !== 'me' /* your team knows where everybody stands: theirs never hurts you or a resident */, side = D.charge?.side || 1; D.charge = null; r.doors.loose(D, 2); r.doors.unwedge(D, who, 1); D.off = true; D.locked = false; D.want = null; D.v = 0; D.d.open = 1.5; D.d.off = true; const L = r.doors.list, i = L.indexOf(D); if (i >= 0) L.splice(i, 1); if (D.wall) r.breach.blow(D); const y = D.y + 1.1; r.lightDue = r.ours = true; r.emit('boom', { D, x: D.x, y, z: D.z, dir: [D.ox * -side, 0, D.oz * -side] }); r.doors.shake(D.x, y, D.z, 10); r.noise(D.x, y, D.z, 40, 'boom', who);
    for (const l of r.h.lamps) if (!l.broken && Math.hypot(l.x - D.x, l.y - y, l.z - D.z) < 1.9 && r.bare(D.x, y, D.z, l.x, l.y, l.z)) r.smash(l);
    for (const p of r.people) { if (p.dead || p.tied) continue; const e = r.minds.eye(p), d = Math.hypot(p.x - D.x, (p.y - D.y) * 1.4, p.z - D.z); if (d > 6) continue; const inn = r.doors.side(D, p.x, p.z) !== side, see = r.bare(D.x, y, D.z, e[0], e[1], e[2]); if (d < 1.25 && see && inn && !(mate && !p.armed)) { const dir = [p.x - D.x, 0.2, p.z - D.z], l = Math.hypot(...dir) || 1; r.struck(p, 'chest', 150 * (1.35 - d), dir.map((v) => v / l), [p.x, p.y + 1.2, p.z], who); if (p.dead) continue; } const k = clamp((see ? 1.15 : 0.55) - d / 6, 0, 1) * (inn ? 1 : 0.6); if (k > 0.1) this.stagger(p, k, 1 + 3 * k); }
    const P = r.me, d = Math.hypot(P.x - D.x, (P.y - D.y) * 1.4, P.z - D.z), [hx, hy, hz] = P.head(); if (d < 5 && r.bare(D.x, y, D.z, hx, hy, hz)) { if (d < 1.9 && !mate) r.hurt(70 * (1.9 - d) / Math.max(1, r.L.hurt), [(P.x - D.x) / (d || 1), 0, (P.z - D.z) / (d || 1)], 'charge'); if (!P.dead) { const k = clamp(0.85 - d / 4.2, 0, 0.8) * (mate ? 0.4 : 1); if (k > 0.03) { P.daze = Math.max(P.daze, k); r.emit('dazed', { k }); } } }
  }
}
