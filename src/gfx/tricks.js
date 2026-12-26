// The fuse box on its wall, with a cover that swings and a main switch that turns, and the chairs that hold doors shut or fly out of the way.
import * as THREE from 'three'; import { Build } from './build.js'; import { mats } from '../house/estate.js';
const q8 = (c) => c.map((v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255)));
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, E3 = THREE.Euler, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), W = 0.155, D0 = 0.095, LEAN = 0.27, ease = (t) => t * t * (3 - 2 * t);
export class Extras {
  constructor(stage, cast) { this.st = stage; this.c = cast; this.L = new Map(); this.pool = []; this.N = new Map(); this.spare = []; }
  make() {
    const st = this.st, m = this.c.picture('extra', { uSH: (this.sh = st.shSet()) }, { VMETAL: 1 }), g = (this.g = new THREE.Group()), one = (k, x, y, z) => { const o = new THREE.Mesh(this.c.geo(k), m); o.userData = { mat: m, depth: st.depthMat, shared: 1 }; o.position.set(x, y, z); g.add(o); return o; }; one('fuse', 0, 0, 0); this.cover = one('cover', -W, 0, D0); this.lever = one('breaker', 0, 0.3085, 0.072); g.userData.keep = 1; st.scene.add(g); this.a = this.b = 0;
  }
  start(r) { this.clear(); for (const D of r.doors.list) if (D.block?.nails) this.nail(D, 9); const F = r.fuse; if (!F) { if (this.g) this.g.visible = false; return; } this.c.need('extra'); if (!this.g) this.make(); this.g.position.set(F.x, F.y, F.z); this.g.rotation.y = F.yaw; this.a = 0; this.b = r.power ? 0 : 1; this.st.airAt(F.x + Math.sin(F.yaw) * 0.2, F.y + 0.2, F.z + Math.cos(F.yaw) * 0.2, this.sh); this.turn(); }
  clear() { for (const q of this.L.values()) { q.m.visible = false; this.pool.push(q); } this.L.clear(); for (const Q of this.N.values()) for (const q of Q.L) { q.m.visible = false; this.spare.push(q); } this.N.clear(); }
  turn() { this.cover.rotation.y = -2.05 * ease(this.a); this.lever.rotation.x = 2.5 * ease(this.b); }
  chair() { const q = this.pool.pop(); if (q) { q.fly = null; q.m.visible = true; return q; } const st = this.st, lib = st.lib, b = new Build(), sh = st.shSet(); b.prop(lib, 'wood_chair', 0, 0, 0, 0); const m = st.mesh(b, st.mat('move', lib.items.wood_chair[4], { uSH: sh }), 'chair'); m.userData.keep = 1; m.userData.shared = 1; m.geometry.userData.keep = 1; st.scene.add(m); return { m, sh }; }
  // Tipped back on its hind legs, its back under the handle, inside the room the door opens into.
  wedge(D) { this.L.get(D)?.fly || this.off(D); const q = this.chair(), k = 0.33, u = D.w * 0.84; q.at = new V3(D.hx + D.cx * u + D.ox * k, D.y, D.hz + D.cz * u + D.oz * k); q.yaw = Math.atan2(D.ox, D.oz); q.D = D; q.jolt = 0; this.L.set(D, q); this.pose(q, LEAN); this.st.airAt(D.x + D.ox * 0.5, D.y + 0.7, D.z + D.oz * 0.5, q.sh); }
  off(D) { const q = this.L.get(D); if (q) { q.m.visible = false; this.pool.push(q); this.L.delete(D); } }
  pose(q, lean) { const m = q.m, z = 0.24, d = z * Math.cos(lean); m.rotation.set(-lean, q.yaw, 0, 'YXZ'); m.position.set(q.at.x + Math.sin(q.yaw) * d, q.at.y + z * Math.sin(lean), q.at.z + Math.cos(q.yaw) * d); }
  hit(D) { const q = this.L.get(D); if (q) q.jolt = 1; }
  // Broken loose: it tumbles into the room and stays on its side. Pulled away from inside, it is only put beside the door.
  loose(D, force) {
    const q = this.L.get(D); if (!q) return; const d = new V3(D.ox, 0, D.oz), side = new V3(D.cx, 0, D.cz), w = this.st.world, reach = (v, l) => { let t = l; for (const y of [0.25, 0.6]) { const h = w.ray(q.at.x, D.y + y, q.at.z, v.x || 1e-9, 1e-9, v.z || 1e-9, l, (b) => b.rail || b.mat === 'glass'); if (h) t = Math.min(t, h.t); } return t; };
    const room = reach(d, 3), go = force ? clamp(room - 0.5, 0.05, 0.95 + 0.5 * Math.min(2, force)) : 0.12, k = force ? 0.55 + Math.random() * 0.4 : 0.55 /* away from the hinge, so the open door does not hide it */, sl = reach(side.clone().multiplyScalar(Math.sign(k)), 1.4), q0 = q.m.quaternion.clone(), yaw = q.yaw + (force ? (Math.random() - 0.5) * 1.6 : 0.5);
    const to = force ? new Q4().setFromEuler(new E3(0, yaw, 0)).multiply(new Q4().setFromAxisAngle(new V3(0, 0, 1), (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2)) : new Q4().setFromEuler(new E3(0, yaw, 0)); q.fly = { t: 0, T: force ? 0.55 : 0.4, p0: q.m.position.clone(), p1: new V3(q.at.x + d.x * go + side.x * clamp(Math.abs(k), 0, Math.max(0, sl - 0.35)) * Math.sign(k), D.y + (force ? 0.215 : 0), q.at.z + d.z * go + side.z * clamp(Math.abs(k), 0, Math.max(0, sl - 0.35)) * Math.sign(k)), q0, q1: to, up: force ? 0.28 : 0.03, force };
  }
  // ---- boards nailed over a door, on the inside of the room: three rough ones, each a little crooked. They come up one by one with the blows of the hammer (n: how many blows there have been, 9 is all of them).
  plank(w) {
    const i = this.spare.findIndex((q) => Math.abs(q.w - w) < 0.06); if (i >= 0) { const q = this.spare.splice(i, 1)[0]; q.fly = null; q.slip = q.tilt = 0; return q; }
    const st = this.st, S = mats(st.lib), b = new Build(), wood = S('pine', 1), iron = S('metal', 0.6, 0.6), h = 0.062 + Math.random() * 0.012, sh = st.shSet(), c = 0.46 + Math.random() * 0.22, g = 0.013, t = q8([c, c * 0.86, c * 0.7]), k = w / 2;
    // The ends are sawn off crooked, and the edges are worn.
    const e0 = (Math.random() - 0.5) * 0.03, e1 = (Math.random() - 0.5) * 0.03, P = [[-k + e0, -h], [k + e1, -h], [k - e1, h], [-k - e0, h]], s = 1 / wood.size, u0 = Math.random(); for (const z of [-g, g]) { const n = [0, 0, Math.sign(z)], q = z > 0 ? P : [...P].reverse(); b.quad(q.map(([x, y]) => [x, y, z]), n, q.map(([x, y]) => [(x + u0) * s, y * s]), wood.L, t); }
    for (let a = 0; a < 4; a++) { const p = P[a], q = P[(a + 1) % 4], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); b.quad([[p[0], p[1], g], [p[0], p[1], -g], [q[0], q[1], -g], [q[0], q[1], g]], [dy / l, -dx / l, 0], [[0, 0], [0, 2 * g * s], [l * s, 2 * g * s], [l * s, 0]], wood.L, q8([c * 0.8, c * 0.66, c * 0.5])); }
    for (const x of [-k + 0.07, k - 0.07]) for (const y of [-h * 0.45, h * 0.5]) { const X = x + (Math.random() - 0.5) * 0.02; b.box(X - 0.0055, y - 0.0055, g, X + 0.0055, y + 0.0055, g + 0.003, iron, q8([0.3, 0.3, 0.32])); }
    const m = st.mesh(b, st.mat('move', 1, { uSH: sh }), 'plank'); m.userData.keep = 1; m.userData.shared = 1; m.geometry.userData.keep = 1; m.rotation.order = 'YXZ'; st.scene.add(m); return { m, sh, w, slip: 0, tilt: 0 };
  }
  nail(D, n) {
    let Q = this.N.get(D); if (!Q) this.N.set(D, (Q = { D, L: [], jolt: 0, hits: 0 })); const want = n >= 4 ? 3 : n >= 2 ? 2 : 1, out = this.st.h?.T ?? 0.12; if (Q.gone) return;
    // Beside a corner a board ends at the wall.
    if (!Q.ends) { const w = this.st.world, side = (s) => { const vx = D.cx * s || 1e-9, vz = D.cz * s || 1e-9, a = (D.d.axis === 'x' ? D.d.at : D.mid) + (D.d.axis === 'x' ? D.d.into * (out / 2 + 0.05) : 0), b = (D.d.axis === 'x' ? D.mid : D.d.at) + (D.d.axis === 'x' ? 0 : D.d.into * (out / 2 + 0.05)), h = w?.ray(a, D.y + 1.2, b, vx, 1e-9, vz, 1.5, (q) => q.rail || q.mat === 'glass'); return Math.min(D.w / 2 + 0.17, (h ? h.t : 9) - 0.015); }; Q.ends = [side(1), side(-1)]; }
    while (Q.L.length < want) { const i = Q.L.length, [e1, e2] = Q.ends, free = Math.min(e1, e2) > D.w / 2 + 0.15, q = this.plank(e1 + e2), mid = (e1 - e2) / 2, loose = free ? 0.05 : 0, off = D.d.into * (out / 2 + 0.034), X = D.d.axis === 'x'; q.y = D.y + [1.12, 0.62, 1.58][i] + (Math.random() - 0.5) * 0.06; q.roll = (Math.random() - 0.5) * 0.17 + [0, 0.05, -0.05][i]; q.x = X ? D.d.at + off : D.mid + mid * D.cx + (Math.random() - 0.5) * loose; q.z = X ? D.mid + mid * D.cz + (Math.random() - 0.5) * loose : D.d.at + off; q.yaw = Math.atan2(D.ox, D.oz); q.m.visible = true; Q.L.push(q); this.st.airAt(D.x + D.ox * 0.45, D.y + 1.1, D.z + D.oz * 0.45, q.sh); this.set(q, 0); }
  }
  set(q, k) { q.m.position.set(q.x + Math.sin(q.yaw) * (q.slip + k * 0.03), q.y - q.slip * 0.3, q.z + Math.cos(q.yaw) * (q.slip + k * 0.03)); q.m.rotation.set(q.slip * 1.2, q.yaw, q.roll + q.tilt + k * 0.02); }
  // Every kick pulls the nails out a little more, and the boards hang more crooked.
  shock(D) { const Q = this.N.get(D); if (!Q) return; Q.jolt = 1; Q.hits++; for (const [i, q] of Q.L.entries()) { q.slip = Math.min(0.045, q.slip + 0.008 + 0.008 * ((i + Q.hits) % 2)); q.tilt += (i % 2 ? 1 : -1) * 0.035; } }
  // The boards come off. Kicked, they fly into the room with the door; taken off from inside, they only drop.
  tear(D, force) {
    const Q = this.N.get(D); if (!Q || Q.gone) return; Q.gone = 1; const w = this.st.world, d = new V3(D.ox, 0, D.oz), s = new V3(D.cx, 0, D.cz), reach = (v, y) => { const h = w.ray(D.x + D.ox * 0.2, y, D.z + D.oz * 0.2, v.x || 1e-9, 1e-9, v.z || 1e-9, 3.2, (b) => b.rail || b.mat === 'glass'); return h ? h.t : 3.2; }, room = reach(d, D.y + 0.3);
    Q.L.forEach((q, i) => { const go = force ? clamp(room - 0.35, 0.15, 0.8 + Math.random() * 1.3) : 0.2 + i * 0.09, side = (i - 1) * 0.3 + (Math.random() - 0.5) * 0.5, sl = reach(s.clone().multiplyScalar(Math.sign(side) || 1), D.y + 0.3), yaw = q.yaw + (Math.random() - 0.5) * (force ? 2.2 : 0.4), a = clamp(Math.abs(side), 0, Math.max(0, sl - q.w / 2 - 0.1)) * Math.sign(side); q.fly = { t: -i * 0.03, T: force ? 0.5 + Math.random() * 0.16 : 0.45, p0: q.m.position.clone(), p1: new V3(D.x + d.x * go + s.x * a, D.y + 0.016 + i * 0.004, D.z + d.z * go + s.z * a), q0: q.m.quaternion.clone(), q1: new Q4().setFromEuler(new E3((Math.random() < 0.5 ? -1 : 1) * Math.PI / 2, yaw, 0, 'YXZ')), spin: force ? (Math.random() - 0.5) * 5 : 0, up: force ? 0.12 + Math.random() * 0.2 : 0.02, force }; });
  }
  boards(dt, see, k) {
    const st = this.st; for (const Q of this.N.values()) { const D = Q.D, on = see(D.d.into > 0 ? D.d.b : D.d.a); if (Q.jolt > 0.01) Q.jolt *= Math.exp(-dt * 10); const j = Q.jolt > 0.01 ? Q.jolt * Math.abs(Math.sin(Q.jolt * 13)) : 0; if (Q.jolt > 0.01 && !Q.gone) st.turn(D.d.id, D.d.open + 0.03 * j);
      for (const q of Q.L) { const G = q.fly, m = q.m; if (G) { if (G.t < G.T + 0.25) { G.t += dt; const a = clamp(G.t / G.T, 0, 1), b = clamp((G.t - G.T) / 0.25, 0, 1); m.position.lerpVectors(G.p0, G.p1, 1 - (1 - a) ** 2); m.position.y = G.p0.y + (G.p1.y - G.p0.y) * a * a + Math.sin(a * Math.PI) * G.up + Math.sin(b * Math.PI) * 0.03; m.quaternion.slerpQuaternions(G.q0, G.q1, a); if (G.spin && a < 1) m.quaternion.multiply(new Q4().setFromAxisAngle(new V3(0, 0, 1), G.spin * a * (1 - a))); } } else if (j || Q.was) this.set(q, j); m.visible = on; if (on) st.airAt(m.position.x + (G ? 0 : D.ox * 0.4), m.position.y + (G ? 0.25 : 0), m.position.z + (G ? 0 : D.oz * 0.4), q.sh, k); } Q.was = j; }
  }
  frame(dt, r) {
    const st = this.st, F = r.fuse, see = (room) => !st.seen || st.seen.has(room), k = Math.min(1, dt * 6); if (F && this.g) { this.g.visible = see(F.room); const a = this.a, b = this.b; this.a += clamp((F.open ? 1 : 0) - this.a, -dt * 3.2, dt * 3.2); this.b += clamp((r.power ? 0 : 1) - this.b, -dt * 7, dt * 7); if (a !== this.a || b !== this.b) this.turn(); if (this.g.visible) st.airAt(F.x + Math.sin(F.yaw) * 0.2, F.y + 0.2, F.z + Math.cos(F.yaw) * 0.2, this.sh, k, F.room); }
    this.boards(dt, see, k);
    for (const q of this.L.values()) {
      const m = q.m, G = q.fly; if (G) { if (G.t < G.T + 0.5) { G.t += dt; const a = clamp(G.t / G.T, 0, 1), e = 1 - (1 - a) ** 2, b = clamp((G.t - G.T) / 0.3, 0, 1); m.position.lerpVectors(G.p0, G.p1, e); m.position.y = G.p0.y + (G.p1.y - G.p0.y) * a + Math.sin(a * Math.PI) * G.up + (G.force ? Math.sin(b * Math.PI) * 0.035 : 0); m.quaternion.slerpQuaternions(G.q0, G.q1, clamp(a * 1.05, 0, 1)); if (a >= 1 && !G.hit) { G.hit = 1; this.onland?.(m.position, G.force); } } }
      else if (q.jolt > 0.01) { q.jolt *= Math.exp(-dt * 9); const k = q.jolt * Math.abs(Math.sin(q.jolt * 14)); this.pose(q, LEAN - 0.05 * k); st.turn(q.D.d.id, q.D.d.open + (q.jolt > 0.01 ? 0.045 * k : 0)); }
      m.visible = see(q.D.d.into > 0 ? q.D.d.b : q.D.d.a); if (m.visible) st.airAt(m.position.x, m.position.y + 0.4, m.position.z, q.sh, k);
    }
  }
}
