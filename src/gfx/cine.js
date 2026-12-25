// The camera on its own: the walk out after a raid (Exit), and over your shoulder for the replay of your best moment (Shoulder). The view asks them where to stand (view.cine).
import * as THREE from 'three';
import { clamp, wrap } from '../sim/rules.js'; import { isDay } from '../house/hours.js'; import { CREW } from '../sim/team.js';
const V3 = THREE.Vector3, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, PACE = 1.25, CUTS = [3.7, 6.6], LONG = 10.4, DUMB = () => {};
const man = (o) => ({ ghost: true, mate: true, armed: true, gun: 'carbine', x: 0, y: 0, z: 0, yaw: 0, hp: 100, dead: false, mode: 'mate', clip: 'ready', cs: 1, hold: 'low', aimYaw: 0, aimPitch: 0, headYaw: 0, headPitch: 0, legYaw: 0, lean: 0, kneel: 0, moving: 0, dir: 0, away: false, step: DUMB, ...o });
export class Exit {
  // step(p): somebody's foot comes down, for the sound.
  constructor(view, r, step) {
    this.v = view; this.r = r; this.t = 0; this.step = step; this.high = 1e9; this.over = false; this.cut = -1; this.look = new V3(); const h = r.h, A = (this.A = r.out), F = r.front, g = h.gy ?? 0; this.door = [F.x, g + 1.3, -0.3];
    // Every lamp comes on, and the front door stands open.
    for (const l of h.lamps) if (!l.broken) l.on = true; r.power = true; r.lightDue = r.lampDue = true; view.askAt = 0; if (!F.off) { F.d.open = 1.75; F.moved = true; } view.fx.lasers([]); view.c.goggles(true);
    this.path = this.inside(); const team = (r.team?.list || []).filter((m) => !m.out), hurt = (r.team?.list || []).filter((m) => m.out), me = (this.me = man({ ...CREW[1] })), G = r.goal, L = []; view.add(me);
    const free = r.people.filter((p) => !p.dead && G?.k === 'rescue' && p === G.p), tied = r.people.filter((p) => !p.dead && p.armed && p.mode === 'tied').sort((a, b) => (b.wanted ? 1 : 0) - (a.wanted ? 1 : 0)).slice(0, 2), S = A.start, at = [...A.mates.map((q) => [q[0], q[1]])];
    const spot = (n) => { for (let k = n; k < n + 14; k++) { const a = k * 2.4 + 0.6, d = 0.85 + 0.09 * k, x = S.x + Math.cos(a) * d, z = S.z + Math.sin(a) * d * 0.7; if (r.open(x, z) && z < -0.9 && !L.some((q) => Math.hypot(q.to[0] - x, q.to[1] - z) < 0.62) && !at.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.62)) return [x, z]; } return [S.x + 0.7, S.z]; }, put = (p, to, o) => L.push({ p, to, ...o });
    if (team[0]) put(team[0], at[0], { squad: 1 }); for (const p of free) put(p, spot(0), { free: 1 }); put(me, [S.x, S.z], { squad: 1, me: 1 }); for (const p of tied) put(p, spot(3), { tied: 1 }); team.slice(1).forEach((m, i) => put(m, at[i + 1], { squad: 1 }));
    { const T = L.map((q) => q.to), way = (q) => Math.hypot(q[0] - F.x, q[1] + 0.6); T.sort((a, b) => way(b) - way(a)); L.forEach((q, i) => { q.to = T[i]; }); } /* whoever comes first goes furthest, so nobody has to walk round anybody */
    // Whoever was hit sits against the wall outside, looked after.
    hurt.forEach((m, i) => { const q = A.stack[i] || at[i]; Object.assign(m, { x: q[0], y: g, z: q[1], yaw: Math.PI, clip: 'sit', cs: 1, hold: 'low', moving: 0, aimYaw: 0, headYaw: 0, away: false }); });
    let back = 0; this.L = L.map((q, i) => { const way = [...this.path, ...r.approach(q.to[0], q.to[1], g, true).reverse().slice(1)], len = [0]; for (let k = 1; k < way.length; k++) len.push(len[k - 1] + Math.hypot(way[k][0] - way[k - 1][0], way[k][2] - way[k - 1][2])); const s = Math.max(0, this.deep - 0.5 - back); back += q.tied || L[i + 1]?.tied ? 0.95 : 1.25; Object.assign(q.p, { hold: q.tied ? 'tied' : q.free ? 'none' : 'low', clip: 'walk', mode: q.tied ? 'tied' : q.free ? 'follow' : 'mate', away: false, kneel: 0, lurk: 0, duck: 0, lie: false, aimYaw: 0, aimPitch: 0, legYaw: 0, headPitch: 0, lean: 0 }); return { ...q, way, len, s, n: 0, swing: i * 1.7 }; });
    for (const p of r.people) if (!p.dead && !L.some((q) => q.p === p) && Math.hypot(p.x - F.x, p.z) < 6 && this.near(p)) p.away = true; // nobody else stands in their way
    for (const q of this.L) this.move(q, 0, true); this.shots();
  }
  // Is this one on the way out?
  near(p) { return this.path.some((q) => Math.hypot(q[0] - p.x, q[2] - p.z) < 0.7 && Math.abs(q[1] - p.y) < 1); }
  // The way they come: from a room some steps deep to the front door.
  inside() {
    const r = this.r, F = r.front; let best = null; for (const q of r.h.rooms) { if (q.f) continue; const x = (q.in.x0 + q.in.x1) / 2, z = (q.in.z0 + q.in.z1) / 2, w = r.nav.path(0, F.x, 0.6, 0, x, z); if (!w || !w.length) continue; let l = 0, a = [F.x, 0, 0.6]; for (const b of w) { l += Math.hypot(b[0] - a[0], b[2] - a[2]); a = b; } const s = Math.abs(l - 7.5); if (!best || s < best.s) best = { s, w, l }; } const w = best ? best.w.map((q) => [...q]) : [[F.x, 0, 1.6]]; if (Math.hypot(w[0][0] - F.x, w[0][2] - 0.6) > 0.05) w.unshift([F.x, 0, 0.6]); w.reverse(); w.push([F.x, 0, 0.12]); this.deep = 0; for (let i = 1; i < w.length; i++) this.deep += Math.hypot(w[i][0] - w[i - 1][0], w[i][2] - w[i - 1][2]); return w;
  }
  move(q, dt, first) {
    const p = q.p, end = q.len[q.len.length - 1], v = first ? 0 : Math.min(PACE * (q.free ? 0.96 : 1), Math.max(0.35, (end - q.s) * 1.7)); q.s = Math.min(end, q.s + v * dt); let i = 1; while (i < q.len.length - 1 && q.len[i] < q.s) i++; const a = q.way[i - 1], b = q.way[i], k = clamp((q.s - q.len[i - 1]) / Math.max(1e-4, q.len[i] - q.len[i - 1]), 0, 1), there = q.s >= end - 0.01; p.x = mix(a[0], b[0], k); p.y = mix(a[1], b[1], k); p.z = mix(a[2], b[2], k); this.stairs(p);
    const S = this.r.out.start, to = there ? (q.me ? Math.PI : Math.atan2(S.x - p.x + 0.001, S.z - p.z - 1.2)) : Math.atan2(b[0] - a[0], b[2] - a[2]); p.yaw = first ? to : p.yaw + clamp(wrap(to - p.yaw), -dt * 3.4, dt * 3.4); p.moving = there ? 0 : v; p.dir = p.yaw; p.clip = there ? 'stand' : 'walk'; p.cs = there ? 1 : v / 1.35; q.n += v * dt; if (q.n > 0.72 && !first) { q.n = 0; this.step(p); } p.headYaw = 0.3 * Math.sin(this.t * 0.7 + q.swing) * (q.tied ? 0.3 : 1); p.headPitch = q.tied ? -0.35 : -0.04;
  }
  // The floor is higher than the street: they come down the step, not through it.
  stairs(p) { const g = this.r.h.gy ?? 0; p.y = p.z > 0 ? Math.max(p.y, 0) : mix(0, g, clamp(-p.z / 0.55, 0, 1)); }
  // Where the camera can stand: low beside the door, close beside you, and far off with the whole front in the picture.
  shots() {
    const r = this.r, D = this.door, g = r.h.gy ?? 0, C = r.out.cam, s = Math.sign(C[0] - D[0]) || -1, see = (x, y, z) => r.open(x, z) && r.clear(x, y, z, D[0], D[1], -0.62); this.one = null; const gap = (x, z) => { let b = 9; for (const q of this.L) for (let i = 1; i < q.way.length; i++) { const a = q.way[i - 1], c = q.way[i]; if (c[2] > 0) continue; const X = c[0] - a[0], Z = c[2] - a[2], k = clamp(((x - a[0]) * X + (z - a[2]) * Z) / (X * X + Z * Z || 1), 0, 1); b = Math.min(b, Math.hypot(x - a[0] - X * k, z - a[2] - Z * k)); } return b; }; let most = 0; /* nobody walks into the camera */ for (const [dx, z] of [[2.3, -3.1], [-2.3, -3.1], [1.55, -3.2], [-1.55, -3.2], [1.1, -2.9], [-1.1, -2.9], [2.4, -1.5], [-2.4, -1.5], [2.1, -2.3], [-2.1, -2.3], [3.0, -1.2], [-3.0, -1.2]]) { const x = D[0] + dx * s * -1; if (!see(x, g + 0.8, z)) continue; const e = gap(x, z); if (e > most) { most = e; this.one = [x, g + 0.8, z]; } if (e > 1.25) break; }
    this.far = [C[0], C[1], C[2]]; this.one ||= [mix(D[0], C[0], 0.6), C[1], mix(D[2], C[2], 0.6)]; this.side = 0; for (const k of [s, -s]) { const S = this.L.find((q) => q.me).to, x = S[0] + k * 1.25, z = S[1] - 0.7; if (r.open(x, z)) { this.side = k; break; } }
  }
  frame(dt) { this.t += dt; if (!this.still) for (const q of this.L) this.move(q, dt); if (this.t > LONG) this.over = true; }
  place(dt, cam) {
    const t = this.t, A = CUTS[0], B = CUTS[1], me = this.me, C = this.r.out.cam, g = this.r.h.gy ?? 0; let n = t < A ? 0 : t < B && this.side ? 1 : 2; if (n !== this.cut) { this.cut = n; this.v.st.post.first = true; this.first = true; }
    if (n === 0) { const k = ease(t / A), P = this.one, D = this.door; cam.position.set(mix(P[0], D[0], 0.1 * k), P[1] + 0.12 * k, mix(P[2], D[2], 0.1 * k)); this.aim(cam, D[0], g + 1.22, -0.5); cam.fov = 46; }
    else if (n === 1) { const k = (t - A) / (B - A), x = me.x + this.side * (1.15 - 0.15 * k), z = me.z - 1.35 + 0.5 * k, y = g + 1.42 + 0.06 * k, w = this.v.st.world.ray(me.x, me.y + 1.5, me.z, x - me.x || 1e-9, y - me.y - 1.5 || 1e-9, z - me.z || 1e-9, 1, (b) => b.rail), free = (v) => { const a = mix(me.x, x, v), b = mix(me.y + 1.5, y, v), c = mix(me.z, z, v); let ok = true; this.v.st.world.near(a - 0.12, b - 0.12, c - 0.12, a + 0.12, b + 0.12, c + 0.12, () => { ok = false; }); return ok; }; let u = w ? clamp(w.t - 0.12, 0.35, 1) : 1; while (u > 0.4 && !free(u)) u -= 0.06; this.u = this.first ? u : Math.min(u, (this.u ?? u) + dt * 0.6); u = this.u; cam.position.set(mix(me.x, x, u), mix(me.y + 1.5, y, u), mix(me.z, z, u)); this.aim(cam, me.x, me.y + 1.42, me.z + 0.1, this.first ? 1 : 1 - Math.exp(-dt * 6)); cam.fov = 40; }
    else { const k = ease((t - B + 0.6) / (LONG - B + 1.4)), P = this.far, D = this.door, o = 0.34 * (1 - k); cam.position.set(mix(P[0], D[0], o), P[1] + 0.35 * k, mix(P[2], D[2], o)); cam.rotation.set(C[4] * mix(0.4, 1, k), C[3] + Math.PI, 0); cam.fov = 60; }
    this.first = false; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  }
  aim(cam, x, y, z, k = 1) { this.look.lerp(a_.set(x, y, z), k); cam.rotation.order = 'YXZ'; const d = b_.copy(this.look).sub(cam.position), l = Math.hypot(d.x, d.z); cam.rotation.set(Math.atan2(d.y, l), Math.atan2(d.x, d.z) + Math.PI, 0); }
  // Police cars stand in the street behind the camera: red and blue in turn, never quicker than twice a second.
  light(U) {
    const h = this.r.h, soft = this.v.soft ? 0.45 : 1, w = (this.t * 1.05) % 1, blue = w < 0.5, k = Math.sin((w % 0.5) * 2 * Math.PI) ** 2, flat = !!h.flat, D = this.door, y = (h.gy ?? 0) + (flat ? 0.45 : 1.5), z = flat ? -6 : Math.min(-7.5, this.far[2] - 1), x = D[0] + (blue ? 3.4 : -3.4), day = isDay(h.time), pw = (day ? 42 : 24) * k * soft, w0 = day ? 0 : flat ? 6 : 11; /* the headlights stay on */ U.uSpP.value.set(x, y, z); U.uSpD.value.set(D[0] - x, D[1] - y + (flat ? 0.5 : 0.3), D[2] - z).normalize(); U.uSpK.value.set(0.62, Math.cos(0.62), 0.7, 0); blue ? U.uSpC.value.set(w0 + 0.05 * pw, w0 + 0.22 * pw, w0 + pw) : U.uSpC.value.set(w0 + pw * 0.95, w0 + 0.05 * pw, w0 * 0.9 + 0.03 * pw);
  }
  stop() { this.v.c.goggles(isDay(this.r.h.time)); }
}
const a_ = new V3(), b_ = new V3();
// Behind your shoulder, for the replay of your best moment. side: 1 is right, -1 left.
export class Shoulder {
  constructor(eye, side) { this.e = eye; this.pick = true; this.high = 1e9; this.side = side; this.k = 0; this.zoom = 0; this.beam = () => eye.beam(); this.first = true; const A = (this.A = eye.st.U.uAmb.value); this.was = A.clone(); A.add(isDay(eye.r.h.time) ? new V3(0.02, 0.022, 0.024) : new V3(0.05, 0.062, 0.078)); /* or you would be a black shape at night */ }
  place(dt, cam) {
    const P = this.e.r.me, w = this.e.st.world, D = this.e.r.doors, [hx, hy, hz] = P.head(), free = (dx, dy, dz) => { const l = Math.hypot(dx, dy, dz), a = [dx / l || 1e-9, dy / l, dz / l || 1e-9], h = w.ray(hx, hy, hz, ...a, l + 0.15, (b) => b.rail), q = D.ray(hx, hy, hz, ...a, l + 0.15); return clamp((Math.min(h ? h.t : 9, q ? q.t : 9) - 0.15) / l, 0.05, 1); }; if (this.first) { this.yaw = P.yaw; this.pitch = P.pitch; } const q = 1 - Math.exp(-dt * 7); this.yaw += wrap(P.yaw - this.yaw) * q; this.pitch += (P.pitch - this.pitch) * q; this.first = false; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), back = 1.45 - 0.35 * this.zoom, dy = 0.16, at = (e) => [-s * back - c * 0.6 * e, dy, -c * back + s * 0.6 * e]; if (this.pick) { this.pick = false; if (free(...at(-this.side)) > free(...at(this.side)) + 0.15) this.side *= -1; } /* the side with room for the camera */ const [dx, , dz] = at(this.side), want = free(dx, dy, dz), u = (this.u = this.u === undefined ? want : want < this.u ? want : this.u + (want - this.u) * (1 - Math.exp(-dt * 3))); cam.position.set(hx + dx * u, hy + dy * u, hz + dz * u); cam.rotation.set(this.pitch * 0.9 - 0.02, this.yaw + Math.PI + 0.035 * this.side, 0); cam.fov = 58 - 17 * this.zoom; cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  }
  stop() { this.A.copy(this.was); }
}
