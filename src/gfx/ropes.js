// The two ropes behind the house, yours and your partner's: they lie on the roof, go over the edge, through the harness of whoever hangs on them and loose down to the ground. When he lets go they swing out.
import * as THREE from 'three';
import { Build } from './build.js'; import { rod, mats } from '../house/estate.js';
const V3 = THREE.Vector3, N = 46, SIDES = 6, R = 0.0056, TINT = [66, 64, 58], STEP = 0.0125, LAY = 0.05, LONG = 2.4, soft = (t) => t * t * (3 - 2 * t);
export class Ropes {
  // put: hangs a shape into the world behind the house.
  constructor(st, lib, B, put) {
    const H = (this.H = B.hang), S = mats(lib), m = S('cord', 6), al = S('smooth', 0.5, 0.9); this.st = st; this.top = B.top + 0.3; this.low = H.ground ? H.low + 0.016 : H.low - 4; this.z = H.z - 0.25; this.all = [];
    for (const x of [H.x - 0.1, H.x + H.side * 1.25 - 0.1]) {
      const b = new Build(); for (let k = 0; k < N; k++) for (let j = 0; j <= SIDES; j++) b.v(0, 0, 0, 1, 0, 0, j / SIDES, k, m.L, TINT); for (let k = 0; k < N - 1; k++) for (let j = 0; j < SIDES; j++) { const a = k * (SIDES + 1) + j, c = a + SIDES + 1; b.tri(a, a + 1, c + 1); b.tri(a, c + 1, c); } const tube = put(b); tube.frustumCulled = false; for (const k of ['position', 'aN']) tube.geometry.attributes[k].setUsage(THREE.DynamicDrawUsage);
      const w = new Build(); for (let y = 0; y < LONG; y += STEP) for (let k = 0; k < 3; k++) { const p = (q) => { const a = (q / LAY) * 2.094 + k * 2.094; return [Math.cos(a) * 0.003, q, Math.sin(a) * 0.003]; }; rod(w, p(y), p(y + STEP + 0.0005), 0.0029, m, k ? TINT : [120, 104, 70], 5); } const weave = put(w); weave.frustumCulled = false;
      const g = new Build(), ring = (cx, cy, r, t, s = 1, n = 14) => { for (let i = 0; i < n; i++) { const q = (a) => [cx + Math.cos((a / n) * 6.2832) * r, cy + Math.sin((a / n) * 6.2832) * r * s, 0]; rod(g, q(i), q(i + 1), t, al, [150, 152, 158], 6); } }; ring(0, 0.028, 0.031, 0.0062); ring(0, -0.018, 0.017, 0.006); ring(0, -0.062, 0.019, 0.0048, 1.7, 12); const eight = put(g); eight.frustumCulled = false; const s = new Build(); for (const e of [-0.014, 0.014]) rod(s, [e, 0, 0], [e * 0.5, 1, 0], 0.006, S('cord', 9), [70, 66, 46], 5); const strap = put(s); strap.frustumCulled = false; // a figure of eight on a ring, at his harness
      let coil = null; if (H.ground) { const c = new Build(); for (let i = 0; i < 26; i++) { const q = (k) => [0.12 * Math.cos(k * 0.62) + 0.003 * k, (k % 4) * 0.003, 0.1 * Math.sin(k * 0.62 + 0.3) - 0.001 * k]; rod(c, q(i), q(i + 1), R, m, TINT, 6); } coil = put(c); coil.matrix.makeTranslation(x + 0.02, this.low, this.z + 0.16); coil.matrixWorldNeedsUpdate = true; }
      this.all.push({ x, tube, weave, eight, strap, coil, steps: weave.geometry.index.count / Math.round(LONG / STEP), rim: null, free: 9, was: null, done: false });
    }
    this.show(false);
  }
  show(on) { for (const q of this.all) { for (const m of [q.tube, q.coil]) if (m) m.userData.off = !on; if (!on) q.weave.userData.off = q.eight.userData.off = q.strap.userData.off = true; } }
  // Over the edge and on over the roof to where they are tied: found once, by looking down from above.
  rims() {
    if (this.all[0].rim) return; this.st.scene.updateMatrixWorld(); const T = new THREE.Raycaster(), all = this.st.scene.children.filter((o) => o.isMesh && !o.isSkinnedMesh && !this.all.some((q) => q.tube === o || q.weave === o || q.eight === o || q.strap === o || q.coil === o)); const down = (x, z) => { T.set(new V3(x, this.top + 9, z), new V3(0, -1, 0)); const e = T.intersectObjects(all, false)[0]; return e && e.point.y > this.top - 1.2 ? e.point.y : -99; }; for (const q of this.all) { let E = null; for (let d = -0.12; d < 0.5; d += 0.04) { const y = down(q.x, this.z - d); if (y > -99 && (!E || y > E[1] + 0.02)) E = [q.x, y + 0.008, this.z - d]; } const L = [E || [q.x, this.top, this.z]]; for (const d of [0.5, 1, 1.7, 2.5, 3.4]) { const y = down(q.x, L[0][2] - d); if (y < L[L.length - 1][1] - 0.6) break; L.push([q.x + (d > 2 ? 0.05 : 0), y + 0.008, L[0][2] - d]); } q.rim = L; }
  }
  rim(i) { this.rims(); return this.all[i].rim; }
  // on: whether they are there at all. L: for each rope what climb.js says about the one who hangs on it (line()), or null.
  frame(on, L, dt) {
    this.show(on); if (!on) return; this.rims(); this.all.forEach((q, i) => {
      const o = L[i]; q.weave.userData.off = q.eight.userData.off = q.strap.userData.off = !o; if (o) { q.free = 0; q.was = o; this.hung(q, o); } else { q.free += dt; if (q.done && q.free > 7) return; this.loose(q); q.done = q.free > 7; } if (o) q.done = false;
    });
  }
  loose(q) { const E = q.rim[0], P = [...q.rim].reverse().map((p) => [...p]), len = E[1] - this.low, a = q.was ? 0.3 * Math.exp(-q.free * 0.6) * Math.min(1, q.free * 3) : 0; for (let k = 1; k <= 22; k++) { const u = k / 22, s = Math.sin(q.free * 2.6 - u * 1.4) * a * u; P.push([E[0] + s * 0.35 + 0.012 * Math.sin(k * 1.7), E[1] - len * u, E[2] + 0.02 + Math.abs(s) * 0.9 + u * 0.14]); } this.tube(q, P); }
  hung(q, o) {
    const P = o.P.map((p) => [...p]), [x, y, z] = o.H, n = 5; for (let k = 1; k < n; k++) P.push(o.E.map((v, i) => v + (o.H[i] - v) * (k / n))); P.push([x, y, z], [x - 0.03, y - 0.08, z + 0.03], [x - 0.1, y - 0.18, z + 0.14], [x - 0.13, y - 0.32, z + 0.24]); const b = P[P.length - 1], end = [q.x + 0.1, this.low, this.z + 0.18], len = b[1] - end[1]; if (len > 0.05) for (let k = 1; k <= 20; k++) { const u = (k / 20) ** 1.25, s = soft(u); P.push([b[0] + (end[0] - b[0]) * s, b[1] - len * u, b[2] + (end[2] - b[2]) * s + 0.02 * Math.sin(u * 9 + y * 5) * u * (1 - u) * 4]); } else P.push(end);
    this.tube(q, P); const d = new V3(...o.d), X = new V3(1, 0, 0).addScaledVector(d, -d.x).normalize(), Z = new V3().crossVectors(X, d), s0 = o.l % LAY, len2 = Math.max(0, Math.min(LONG, o.l - s0)); q.weave.matrix.makeBasis(X, d, Z).setPosition(x + d.x * s0, y + d.y * s0, z + d.z * s0); q.weave.matrixWorldNeedsUpdate = true; q.weave.geometry.setDrawRange(0, Math.floor(len2 / STEP) * q.steps); if (len2 < 0.03) q.weave.userData.off = true;
    q.eight.matrix.makeBasis(X, d, Z).setPosition(x, y, z); q.eight.matrixWorldNeedsUpdate = true; { const a = new V3(...o.B), y2 = new V3(x, y - 0.075, z).sub(a), l2 = y2.length(), z2 = new V3().crossVectors(X.set(1, 0, 0), y2).normalize(); X.crossVectors(y2, z2).normalize(); q.strap.matrix.makeBasis(X, y2, z2).setPosition(a); q.strap.matrixWorldNeedsUpdate = l2 > 0; } // the sling from his harness to it
  }
  // Lays the round rope along these points.
  tube(q, P) {
    const A = q.tube.geometry.attributes, p = A.position.array, n = A.aN.array, T = this.t_ ||= new V3(), X = this.x_ ||= new V3(), Y = this.y_ ||= new V3(); X.set(1, 0, 0); for (let k = 0; k < N; k++) { const c = P[Math.min(k, P.length - 1)], a = P[Math.max(0, Math.min(k, P.length - 1) - 1)], b = P[Math.min(P.length - 1, k + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); X.addScaledVector(T, -X.dot(T)).normalize(); Y.crossVectors(T, X); for (let j = 0; j <= SIDES; j++) { const w = (j / SIDES) * 6.2832, u = Math.cos(w), v = Math.sin(w), i = k * (SIDES + 1) + j, nx = X.x * u + Y.x * v, ny = X.y * u + Y.y * v, nz = X.z * u + Y.z * v; p[i * 3] = c[0] + nx * R; p[i * 3 + 1] = c[1] + ny * R; p[i * 3 + 2] = c[2] + nz * R; n[i * 4] = nx * 127; n[i * 4 + 1] = ny * 127; n[i * 4 + 2] = nz * 127; } }
    A.position.needsUpdate = A.aN.needsUpdate = true;
  }
}
