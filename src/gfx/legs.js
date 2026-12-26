// Your own legs, for the moments when you see them: boots on the wall while you hang on the rope, in front of you through the glass, over a sill. Drawn from your eyes only.
import * as THREE from 'three';
import { Body, B } from './people.js';
const PART = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase', 'Spine', 'Spine1', 'Spine2'], TOP = [1.3, 1.04]; // of the body only what is lower than this: on the rope, and in a window, where you double up and the vest would be in your face
export class Legs {
  constructor(view) { this.v = view; this.b = null; this.k = null; }
  // Built once for each raid, and only where there is something to climb.
  make() {
    const v = this.v, c = v.c, k = c.me, b = (this.b = new Body(c, k)); this.k = k; this.ver = c.kits[k]?.v; b.perch = v.climb; b.own = 1; b.g.remove(b.mesh[1]); const m = b.mesh[0], G = c.geo(k + 0), S = (this.S = G.userData.legs ||= TOP.map((y) => this.cut(G, y))); m.geometry = S[0]; m.userData.noShadow = 1; b.g.visible = false; v.st.scene.add(b.g);
  }
  // The same body without arms and head: whatever is above the chest is pressed flat into a lid in the colour of the vest, dark as in his own shadow, or you would look into an empty shirt. Kept as long as the body itself.
  cut(G, CHEST) {
    const A = G.attributes, g = new THREE.BufferGeometry(), n = A.position.count; for (const k in A) g.setAttribute(k, ['position', 'aN', 'uv', 'skinIndex', 'skinWeight'].includes(k) ? A[k].clone() : A[k]); g.userData = { ...G.userData, keep: 1, legs: undefined }; g.boundingSphere = G.boundingSphere; const N = g.attributes, on = new Set(PART.map((k) => B[k])), top = B.Spine2, I = A.skinIndex.array, W = A.skinWeight.array, p = N.position.array, flat = new Uint8Array(n);
    let ref = 0, far = -9; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < 4; j++) if (on.has(I[i * 4 + j])) s += W[i * 4 + j]; const y = p[i * 3 + 1]; flat[i] = s > 150 && y <= CHEST ? 0 : 1; if (!flat[i] && y > CHEST - 0.12 && y < CHEST - 0.05 && Math.abs(p[i * 3]) < 0.1 && p[i * 3 + 2] > far) { far = p[i * 3 + 2]; ref = i; } }
    for (let i = 0; i < n; i++) if (flat[i]) { const x = p[i * 3], z = p[i * 3 + 2], k = Math.max(1, Math.hypot(x / 0.19, z / 0.135)); p[i * 3] = x / k; p[i * 3 + 2] = z / k; p[i * 3 + 1] = CHEST + 0.05 * (1 - Math.min(1, Math.hypot(x / k / 0.19, z / k / 0.135)) ** 2); N.aN.array.set([0, 127, 0, 112], i * 4); N.uv.array.set([A.uv.array[ref * 2], A.uv.array[ref * 2 + 1]], i * 2); N.skinIndex.array.set([top, 0, 0, 0], i * 4); N.skinWeight.array.set([255, 0, 0, 0], i * 4); }
    const X = G.index.array, L = [], end = Math.min(X.length, G.drawRange.count), e = (a, b, c) => p[a * 3 + c] - p[b * 3 + c]; for (let i = 0; i < end; i += 3) { const [a, b, c] = [X[i], X[i + 1], X[i + 2]]; if (flat[a] && flat[b] && flat[c] && Math.abs(e(b, a, 0) * e(c, a, 2) - e(b, a, 2) * e(c, a, 0)) < 2e-5) continue; if (flat[a] && flat[b] && flat[c] && e(b, a, 2) * e(c, a, 0) - e(b, a, 0) * e(c, a, 2) < 0) L.push(a, c, b); /* all of the lid looks up */ else L.push(a, b, c); } g.setIndex(new THREE.BufferAttribute(new Uint16Array(L), 1)); return g;
  }
  frame(dt, P, high, live) {
    const v = this.v, r = v.r, h = r.h; if (!this.b) { if (r.way !== 'roof' && !h.climb.length) return; this.make(); } else if (this.k !== v.c.me || this.ver !== v.c.kits[this.k]?.v) { this.drop(); this.make(); }
    const b = this.b, o = high || P.dead ? null : v.climb.of(P); if (!o) { b.g.visible = false; b.cw = 0; b.kp = null; b.cs = null; return; } if (!live) return; b.mesh[0].geometry = this.S[o.k === 'rope' ? 0 : 1]; b.cs = o; b.x = P.x; b.y = P.y; b.z = P.z; b.yaw = P.yaw; b.aimYaw = b.aimPitch = b.headYaw = 0; b.hold = 'aim'; b.update(dt); v.st.airAt(P.x, P.y + 0.7, P.z, b.sh, b.g.visible ? Math.min(1, dt * 8) : 1); b.g.visible = true;
  }
  drop() { if (!this.b) return; this.v.st.scene.remove(this.b.g); this.b.dispose(); this.b = null; }
}
