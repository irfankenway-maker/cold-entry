// Seen from above: where everybody came from, as a line of light that fades, every shot as a streak, and a ring that opens where somebody goes down.
import * as THREE from 'three';
const N = 900, KEEP = 5, EVERY = 0.09, INK = { me: [0.6, 0.85, 1], mate: [0.08, 0.38, 1], armed: [1, 0.12, 0.05], shot: [1, 0.72, 0.36], foe: [1, 0.3, 0.12] };
export class Trails {
  constructor(st) {
    const g = (this.g = new THREE.BufferGeometry()); this.P = new THREE.BufferAttribute(new Float32Array(N * 12), 3); this.C = new THREE.BufferAttribute(new Float32Array(N * 16), 4); for (const a of [this.P, this.C]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.P); g.setAttribute('aC', this.C); const I = new Uint16Array(N * 6); for (let i = 0; i < N; i++) I.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'in vec4 aC; out vec4 c; void main() { c = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'in vec4 c; layout(location=0) out vec4 o; void main() { float e = 1. - abs(c.a); o = vec4(c.rgb * e * e, 0.); }' });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 5; this.m.matrixAutoUpdate = false; this.m.userData = { mat: m, glass: 1, noShadow: 1, keep: 1, shared: 1 }; st.scene.add(this.m); this.clear();
  }
  clear() { this.L = new Map(); this.S = []; this.D = []; this.m.visible = false; }
  shot(a, b, mine, t) { this.S.push({ a, b, mine, t }); if (this.S.length > 60) this.S.shift(); } down(p, t) { this.D.push({ x: p.x, y: p.y, z: p.z, foe: p.armed && !p.mate, t }); if (this.D.length > 12) this.D.shift(); }
  // t: the time of the replay. A jump back or far ahead empties it.
  draw(bodies, r, y, now, glow) {
    const t = r.time; if (this.at !== undefined && (t < this.at - 0.01 || t > this.at + 1.5)) { this.L.clear(); this.S.length = this.D.length = 0; } this.at = t; let n = 0; const P = this.P.array, C = this.C.array, g = glow * 2.6, lim = r.h.FH - 0.3;
    // a flat strip from a to b, bright in the middle
    const strip = (ax, ay, az, bx, by, bz, w, c, k0, k1) => { if (n >= N) return; let dx = bz - az, dz = ax - bx; const l = Math.hypot(dx, dz) || 1; dx *= w / l; dz *= w / l; P.set([ax + dx, ay, az + dz, ax - dx, ay, az - dz, bx - dx, by, bz - dz, bx + dx, by, bz + dz], n * 12); for (let i = 0; i < 4; i++) { const k = (i < 2 ? k0 : k1) * g; C.set([c[0] * k, c[1] * k, c[2] * k, i === 0 || i === 3 ? 1 : -1], (n * 4 + i) * 4); } n++; };
    for (const [p] of bodies) {
      if (p.away || !(p.ghost || p.mate || (p.armed && !p.tied)) || (p.dead && !this.L.has(p))) continue; let L = this.L.get(p); if (!L) this.L.set(p, (L = [])); const e = L[L.length - 1]; if (!p.dead && (!e || (t - e[3] > EVERY && Math.hypot(p.x - e[0], p.z - e[2]) > 0.07))) { if (e && Math.hypot(p.x - e[0], p.z - e[2]) > 3) L.length = 0; L.push([p.x, p.y, p.z, t]); } while (L.length && t - L[0][3] > KEEP) L.shift();
      const c = p.ghost ? INK.me : p.mate ? INK.mate : INK.armed, f = (q) => Math.max(0, 1 - (t - q[3]) / KEEP) ** 1.6; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (b[1] > y + lim || b[1] < y - 1) continue; strip(a[0], a[1] + 0.05, a[2], b[0], b[1] + 0.05, b[2], 0.055, c, f(a), f(b)); }
    }
    for (const s of this.S) { const k = 1 - (t - s.t) / 0.22; if (k <= 0 || s.a[1] > y + lim + 1.4) continue; strip(s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2], 0.035, s.mine ? INK.shot : INK.foe, k * 1.2, k * 3.2); }
    for (const d of this.D) { const q = (t - d.t) / 1.1; if (q < 0 || q > 1 || d.y > y + lim) continue; const R = 0.25 + 1.5 * (1 - (1 - q) ** 3), k = (1 - q) ** 1.5 * 3, c = d.foe ? INK.armed : INK.mate; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832, b = ((i + 1) / 28) * 6.2832; strip(d.x + Math.cos(a) * R, d.y + 0.07, d.z + Math.sin(a) * R, d.x + Math.cos(b) * R, d.y + 0.07, d.z + Math.sin(b) * R, 0.06, c, k, k); } }
    this.g.setDrawRange(0, n * 6); this.m.visible = n > 0; this.P.needsUpdate = this.C.needsUpdate = true;
  }
}
