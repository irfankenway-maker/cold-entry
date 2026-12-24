// The fuse box on its wall, with a cover that swings and a main switch that turns, and the chairs that hold doors shut or fly out of the way.
import * as THREE from 'three'; import { Build } from './build.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, E3 = THREE.Euler, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), W = 0.155, D0 = 0.095, LEAN = 0.27, ease = (t) => t * t * (3 - 2 * t);
export class Extras {
  constructor(stage, cast) { this.st = stage; this.c = cast; this.L = new Map(); this.pool = []; }
  make() {
    const st = this.st, m = this.c.picture('extra', { uSH: (this.sh = st.shSet()) }, { VMETAL: 1 }), g = (this.g = new THREE.Group()), one = (k, x, y, z) => { const o = new THREE.Mesh(this.c.geo(k), m); o.userData = { mat: m, depth: st.depthMat, shared: 1 }; o.position.set(x, y, z); g.add(o); return o; }; one('fuse', 0, 0, 0); this.cover = one('cover', -W, 0, D0); this.lever = one('breaker', 0, 0.3085, 0.072); g.userData.keep = 1; st.scene.add(g); this.a = this.b = 0;
  }
  start(r) { this.clear(); const F = r.fuse; if (!F) { if (this.g) this.g.visible = false; return; } this.c.need('extra'); if (!this.g) this.make(); this.g.position.set(F.x, F.y, F.z); this.g.rotation.y = F.yaw; this.a = 0; this.b = r.power ? 0 : 1; this.st.airAt(F.x + Math.sin(F.yaw) * 0.2, F.y + 0.2, F.z + Math.cos(F.yaw) * 0.2, this.sh); this.turn(); }
  clear() { for (const q of this.L.values()) { q.m.visible = false; this.pool.push(q); } this.L.clear(); }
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
  frame(dt, r) {
    const st = this.st, F = r.fuse, see = (room) => !st.seen || st.seen.has(room), k = Math.min(1, dt * 6); if (F && this.g) { this.g.visible = see(F.room); const a = this.a, b = this.b; this.a += clamp((F.open ? 1 : 0) - this.a, -dt * 3.2, dt * 3.2); this.b += clamp((r.power ? 0 : 1) - this.b, -dt * 7, dt * 7); if (a !== this.a || b !== this.b) this.turn(); if (this.g.visible) st.airAt(F.x + Math.sin(F.yaw) * 0.2, F.y + 0.2, F.z + Math.cos(F.yaw) * 0.2, this.sh, k, F.room); }
    for (const q of this.L.values()) {
      const m = q.m, G = q.fly; if (G) { if (G.t < G.T + 0.5) { G.t += dt; const a = clamp(G.t / G.T, 0, 1), e = 1 - (1 - a) ** 2, b = clamp((G.t - G.T) / 0.3, 0, 1); m.position.lerpVectors(G.p0, G.p1, e); m.position.y = G.p0.y + (G.p1.y - G.p0.y) * a + Math.sin(a * Math.PI) * G.up + (G.force ? Math.sin(b * Math.PI) * 0.035 : 0); m.quaternion.slerpQuaternions(G.q0, G.q1, clamp(a * 1.05, 0, 1)); if (a >= 1 && !G.hit) { G.hit = 1; this.onland?.(m.position, G.force); } } }
      else if (q.jolt > 0.01) { q.jolt *= Math.exp(-dt * 9); const k = q.jolt * Math.abs(Math.sin(q.jolt * 14)); this.pose(q, LEAN - 0.05 * k); st.turn(q.D.d.id, q.D.d.open + (q.jolt > 0.01 ? 0.045 * k : 0)); }
      m.visible = see(q.D.d.into > 0 ? q.D.d.b : q.D.d.a); if (m.visible) st.airAt(m.position.x, m.position.y + 0.4, m.position.z, q.sh, k);
    }
  }
}
