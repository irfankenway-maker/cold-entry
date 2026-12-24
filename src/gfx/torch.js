// The torches of the men who cut the power: light that stops at walls and door frames, a beam in the air and the lamp itself. You see the beam before you see the man.
import * as THREE from 'three'; import { EYE, glow } from './frames.js';
const V3 = THREE.Vector3, WIDE = 0.56, N = 32, FAR = 9, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), Z = new V3(0, 0, 1), a_ = new V3(), b_ = new V3();
const CONE = 'out float z; out float f; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); z = position.z; f = abs(dot(n, normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', AIR = `in float z; in float f; uniform float k, nv; uniform sampler2D eye; layout(location=0) out vec4 o; void main() { ${EYE} o = vec4(vec3(1., .93, .8) * k * pow(f, 1.6) * pow(1. - z, 1.7) * smoothstep(0., .04, z) * (1. + 2.6 * nv) / e, 0.); }`;
const DISC = 'out vec2 q; void main() { q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', LAMP = `in vec2 q; uniform float k, nv; uniform sampler2D eye; layout(location=0) out vec4 o; void main() { ${EYE} float r = length(q); o = vec4(vec3(1., .95, .86) * k * (exp(-r * r * 90.) * 3. + exp(-r * 6.) * .5) * smoothstep(1., .6, r) * (1. + 2. * nv) / e, 0.); }`;
export class Torches {
  constructor(stage) {
    this.st = stage; this.g = new THREE.Group(); this.g.userData.keep = 1; this.eye = { value: null }; const geo = new THREE.CylinderGeometry(0.21, 0.004, 1, 28, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), quad = new THREE.PlaneGeometry(1, 1), mesh = (g, vs, fs, o) => { const u = { k: { value: 0 }, nv: stage.U.uNvg, eye: this.eye }, m = new THREE.Mesh(g, glow(u, vs, fs)); m.frustumCulled = false; m.renderOrder = o; m.userData = { mat: m.material, glass: 1, shared: 1 }; m.visible = false; this.g.add(m); return m; };
    this.set = [0, 1].map(() => ({ p: null, k: 0, air: mesh(geo, CONE, AIR, 7), lamp: mesh(quad, DISC, LAMP, 8), at: new V3(), d: new V3(0, 0, 1) })); stage.scene.add(this.g);
  }
  clear() { this.st.U.uTn.value = 0; for (const s of this.set) { s.p = null; s.k = 0; s.air.visible = s.lamp.visible = false; } }
  // How far the light gets, in a fan from left to right.
  fan(r, i, p, yaw) { const T = this.st.U.uTr.value, w = this.st.world; for (let j = 0; j < N; j++) { const a = yaw + ((j / (N - 1)) * 2 - 1) * WIDE, x = Math.sin(a) || 1e-9, z = Math.cos(a) || 1e-9, h = w.ray(p.x, p.y, p.z, x, 1e-9, z, FAR, (b) => b.rail || b.mat === 'glass'), q = r.doors.ray(p.x, p.y, p.z, x, 1e-9, z, FAR); T[i * 8 + (j >> 2)].setComponent(j & 3, 1 / Math.max(0.05, Math.min(h ? h.t : FAR, q ? q.t : FAR))); } }
  frame(dt, r, bodies, cam) {
    const U = this.st.U, near = r.tricks?.torches || []; let n = 0; if (!near.length && !this.set.some((s) => s.k > 0)) { U.uTn.value = 0; return; } this.eye.value = this.st.post.eye[this.st.post.flip].texture;
    for (const s of this.set) if (s.p && !near.includes(s.p)) { s.k = Math.max(0, s.k - dt * 14); if (!s.k) s.p = null; } for (const p of near) if (!this.set.some((s) => s.p === p)) { const s = this.set.find((q) => !q.p); if (s) { s.p = p; s.k = 0; s.first = 1; } }
    for (const s of this.set) {
      const p = s.p; s.air.visible = s.lamp.visible = false; if (!p) continue; const b = bodies.get(p), on = near.includes(p); if (on) s.k = Math.min(1, s.k + dt * 14);
      if (on) { const seen = b?.seen && b.h.aim > 0.5 && b.gun; if (seen) { a_.copy(b.dir); s.at.copy(b.muzzle).addScaledVector(b.dir, 0.02); s.at.y -= 0.045; } else { const y = p.yaw + (p.aimYaw || 0); a_.set(Math.sin(y), -0.06, Math.cos(y)); s.at.set(p.x + a_.x * 0.4, p.y + 1.32, p.z + a_.z * 0.4); } a_.normalize(); s.first ? s.d.copy(a_) : s.d.lerp(a_, Math.min(1, dt * 14)).normalize(); s.first = 0; }
      // Never on the far side of a wall he stands close to.
      { const x = p.x, z = p.z, dx = s.at.x - x, dz = s.at.z - z, l = Math.hypot(dx, dz); if (l > 0.05) { const h = this.st.world.ray(x, s.at.y, z, dx / l || 1e-9, 1e-9, dz / l || 1e-9, l + 0.05, (o) => o.rail || o.mat === 'glass'); if (h) { s.at.x = x + (dx / l) * Math.max(0, h.t - 0.06); s.at.z = z + (dz / l) * Math.max(0, h.t - 0.06); } } }
      this.fan(r, n, s.at, Math.atan2(s.d.x, s.d.z)); const mid = U.uTr.value[n * 8 + 3].w; U.uTp.value[n].set(s.at.x, s.at.y, s.at.z, 7.5 * s.k); U.uTd.value[n].copy(s.d); n++;
      b_.copy(cam.position).sub(s.at); const far = b_.length(), face = Math.max(0, b_.dot(s.d) / Math.max(far, 1e-3)), clear = far < 0.3 || !this.st.world.ray(s.at.x, s.at.y, s.at.z, b_.x / far || 1e-9, b_.y / far || 1e-9, b_.z / far || 1e-9, far - 0.05, (o) => o.rail || o.mat === 'glass');
      const len = clamp(1 / mid, 0.3, 4.2); s.air.visible = true; s.air.position.copy(s.at); s.air.quaternion.setFromUnitVectors(Z, s.d); s.air.scale.set(len, len, len); s.air.material.uniforms.k.value = 0.16 * s.k * (1 - 0.7 * face ** 6);
      if (clear && face > 0.02) { s.lamp.visible = true; s.lamp.position.copy(s.at).addScaledVector(b_.normalize(), 0.05); s.lamp.quaternion.copy(cam.quaternion); s.lamp.scale.setScalar(0.22 + 0.75 * face ** 8); s.lamp.material.uniforms.k.value = s.k * (0.25 + 0.75 * face ** 5); }
    }
    U.uTn.value = n;
  }
}
