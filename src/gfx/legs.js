// Your own legs, for the moments when you see them: boots on the wall while you hang on the rope, in front of you through the glass, over a sill. Drawn from your eyes only.
import * as THREE from 'three';
import { Body, B } from './people.js';
const PART = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
export class Legs {
  constructor(view) { this.v = view; this.b = null; this.k = null; }
  // Built once for each raid, and only where there is something to climb.
  make() {
    const v = this.v, c = v.c, k = c.me, b = (this.b = new Body(c, k)); this.k = k; this.ver = c.kits[k]?.v; b.perch = v.climb; b.g.remove(b.mesh[1]); const m = b.mesh[0], G = c.geo(k + 0), g = new THREE.BufferGeometry(); for (const n in G.attributes) g.setAttribute(n, G.attributes[n]); g.userData = { ...G.userData, keep: 1 }; g.boundingSphere = G.boundingSphere; const on = new Set(PART.map((n) => B[n])), I = G.attributes.skinIndex.array, W = G.attributes.skinWeight.array, leg = (i) => { let s = 0; for (let j = 0; j < 4; j++) if (on.has(I[i * 4 + j])) s += W[i * 4 + j]; return s > 150; }, X = G.index.array, L = [], end = Math.min(X.length, G.drawRange.count); for (let i = 0; i < end; i += 3) if (leg(X[i]) && leg(X[i + 1]) && leg(X[i + 2])) L.push(X[i], X[i + 1], X[i + 2]);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(L), 1)); m.geometry = g; m.userData.noShadow = 1; b.g.visible = false; v.st.scene.add(b.g);
  }
  frame(dt, P, high, live) {
    const v = this.v, r = v.r, h = r.h; if (!this.b) { if (r.way !== 'roof' && !h.climb.length) return; this.make(); } else if (this.k !== v.c.me || this.ver !== v.c.kits[this.k]?.v) { this.drop(); this.make(); }
    const b = this.b, o = high || P.dead ? null : v.climb.of(P); if (!o) { b.g.visible = false; b.cw = 0; b.kp = null; b.cs = null; return; } if (!live) return; b.cs = o; b.x = P.x; b.y = P.y; b.z = P.z; b.yaw = P.yaw; b.aimYaw = b.aimPitch = b.headYaw = 0; b.hold = 'aim'; b.update(dt); b.g.visible = true; v.st.airAt(P.x, P.y + 0.7, P.z, b.sh, Math.min(1, dt * 8));
  }
  drop() { if (!this.b) return; this.v.st.scene.remove(this.b.g); this.b.dispose(); this.b = null; }
}
