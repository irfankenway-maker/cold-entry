// Broken glass: real splinters that spin through the room, bounce once and stay on the floor, where they catch the light you walk with.
import * as THREE from 'three'; import { LIGHT } from './shader.js';
const V3 = THREE.Vector3, N = 420, rnd = (a, b) => a + Math.random() * (b - a);
const VERT = /* glsl */ `in vec3 iL; out vec3 vW, vN, vL; out float vE; void main() { vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); vW = p.xyz; vN = mat3(instanceMatrix) * normal; vL = iL; vE = abs(normal.z); gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = /* glsl */ `in vec3 vW, vN, vL; in float vE;
${LIGHT}
layout(location = 0) out vec4 o;
void main() { vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float nv = max(dot(N, V), 0.), f = .06 + .94 * pow(1. - nv, 5.), edge = 1. - vE; vec3 c = vL * (.1 + 1.5 * f + edge * vec3(.7, 1.05, .95)); float a = .16 + f * .7 + edge * .7;
  if (uSpC.x + uSpC.y > 0.) { vec3 l = uSpP - vW; float d2 = dot(l, l); l *= inversesqrt(d2); float cc = dot(-l, uSpD); if (cc > uSpK.y) { float g = ggx(N, V, l, .09, max(dot(N, l), 0.)); c += uSpC * cone(cc) / (d2 + .3) * (.05 + edge * .22 + min(g, 6.) * .3); a += min(g, 1.) * .5; } }
  o = vec4(c, min(a, .95)); }`;
export class Shards {
  constructor(stage, fx) {
    this.st = stage; this.fx = fx; this.l = []; this.live = 0; const P = [], M = [], t = 0.05, q = [[-0.5, -0.36], [0.5, -0.22], [0.12, 0.6], [-0.3, 0.3]];
    const face = (a, b, c, n) => { P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) M.push(...n); }, at = (i, z) => [q[i][0], q[i][1], z]; for (const s of [1, -1]) { const z = s * t; face(at(0, z), at(1, z), at(2, z), [0, 0, s]); face(at(0, z), at(2, z), at(3, z), [0, 0, s]); } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, dx = q[j][0] - q[i][0], dy = q[j][1] - q[i][1], k = Math.hypot(dx, dy), n = [dy / k, -dx / k, 0]; face(at(i, t), at(i, -t), at(j, -t), n); face(at(i, t), at(j, -t), at(j, t), n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); this.lit = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); g.setAttribute('iL', this.lit);
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: stage.U, transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.renderOrder = 6; this.mesh.userData = { mat: m, noShadow: 1, keep: 1, shared: 1 }; stage.scene.add(this.mesh); this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion();
  }
  clear() { this.l = []; this.mesh.count = 0; this.live = 0; }
  // Those that came to rest are drawn as they lie; the oldest make room for new ones.
  burst(w, d, n) { const al = w.axis === 'z', W = w.s1 - w.s0, H = w.y1 - w.y0; for (let i = 0; i < n; i++) { const s = w.s0 + Math.random() * W, y = w.y0 + Math.random() * H, u = i % 5 ? rnd(0.3, 3.6) : rnd(-1.2, 0.1), z = rnd(0.012, 0.034) * (i % 7 ? 1 : 2.1); if (this.l.length >= N) this.l.splice(0, 1); this.l.push({ p: new V3(al ? s : w.at, y, al ? w.at : s), v: new V3(d[0] * u + rnd(-0.7, 0.7), rnd(-0.4, 1.2), d[2] * u + rnd(-0.7, 0.7)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(al ? rnd(-0.4, 0.4) : rnd(-3, 3), al ? rnd(-0.4, 0.4) : 1.57, rnd(-3, 3))), w: new V3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)), s: new V3(z, z * rnd(0.7, 1.5), 0.04), n: 0, still: 0, c: [0, 0, 0], t: 0 }); } this.live = 1; this.relight(d); }
  relight(d) { for (const c of this.l) { const k = d && !c.still ? 0.5 : 0; c.c = this.fx.lit({ x: c.p.x + (d ? d[0] * k : 0), y: c.p.y + 0.05, z: c.p.z + (d ? d[2] * k : 0) }, { x: 0, y: 0, z: 0 }); } this.live = 1; }
  frame(dt, world) {
    if (!this.live) return; let moving = 0; this.l.forEach((c, i) => {
      if (!c.still) { moving = 1; c.t += dt; c.v.y -= 9.8 * dt; const o = c.p.clone(), dx = c.v.x * dt, dy = c.v.y * dt, dz = c.v.z * dt, k = Math.hypot(dx, dy, dz) || 1e-6, h = world.ray(o.x, o.y, o.z, dx / k || 1e-9, dy / k || 1e-9, dz / k || 1e-9, k + 0.01, (b) => b.rail || b.mat === 'glass'); if (h) { const flat = h.n[1] > 0.5; c.p.addScaledVector(c.v, (dt * Math.max(0, h.t - 0.008)) / k); if (flat) { c.n++; c.v.y *= -0.22; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.4); if (c.n > 1 || c.v.y < 0.4) { c.still = 1; c.p.y = o.y + (dy / k) * h.t + 0.002; c.q.setFromEuler(new THREE.Euler(-Math.PI / 2 + rnd(-0.07, 0.07), rnd(-0.07, 0.07), rnd(-3, 3))); c.c = this.fx.lit({ x: c.p.x, y: c.p.y + 0.1, z: c.p.z }, { x: 0, y: 1, z: 0 }); } } else { c.v.x *= -0.2; c.v.z *= -0.2; if (h.n[1] < -0.5) c.v.y = 0; } } else c.p.addScaledVector(c.v, dt); if (!c.still) { const a = c.w.length(); if (a > 0.01) c.q.premultiply(this.q.setFromAxisAngle(c.w.clone().divideScalar(a), a * dt)); } if (c.p.y < -4 || c.t > 5) c.still = 1; }
      this.mesh.setMatrixAt(i, this.m.compose(c.p, c.q, c.s)); this.lit.setXYZ(i, ...c.c);
    }); this.mesh.count = this.l.length; this.mesh.instanceMatrix.needsUpdate = this.lit.needsUpdate = true; if (!moving) this.live = 0;
  }
}
