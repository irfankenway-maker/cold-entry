// The torches of the men who cut the power: the same lamp as yours, with real shadows and a beam in the dust that ends where the light ends (stage.js `shine`, post.js `beams`), and the glare when one points at you. You see the beam before you see the man.
import * as THREE from 'three'; import { EYE, glow } from './frames.js';
const V3 = THREE.Vector3, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), a_ = new V3(), b_ = new V3(), solid = (o) => o.rail || o.mat === 'glass';
// Bright in the middle, a soft halo and a few faint rays, down to nothing well before the edge of the square it is drawn on.
const DISC = 'out vec2 q; void main() { q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', LAMP = `in vec2 q; uniform float k, nv, face; uniform sampler2D eye; layout(location=0) out vec4 o; void main() { ${EYE} float r = length(q), a = atan(q.y, q.x), f = 1. - smoothstep(.25, 1., r), ray = pow(.5 + .5 * cos(a * 6. + .6), 14.) + .5 * pow(.5 + .5 * cos(a * 4. - 1.1), 20.); o = vec4(vec3(1., .95, .86) * k * (exp(-r * r * 160.) * 4. + (exp(-r * 9.) * .4 + ray * exp(-r * 7.) * .22 * face) * f * f) * (1. + 2. * nv) / e, 0.); }`;
export class Torches {
  constructor(stage) {
    this.st = stage; this.g = new THREE.Group(); this.g.userData.keep = 1; this.eye = { value: null }; const quad = new THREE.PlaneGeometry(1, 1), lamp = () => { const m = new THREE.Mesh(quad, glow({ k: { value: 0 }, face: { value: 0 }, nv: stage.U.uNvg, eye: this.eye }, DISC, LAMP)); m.frustumCulled = false; m.renderOrder = 8; m.userData = { mat: m.material, glass: 1, shared: 1 }; m.visible = false; this.g.add(m); return m; };
    this.set = [0, 1].map(() => ({ p: null, k: 0, lamp: lamp(), at: new V3(), d: new V3(0, 0, 1) })); stage.scene.add(this.g);
  }
  clear() { this.st.U.uTn.value = 0; for (const s of this.set) { s.p = null; s.k = 0; s.lamp.visible = false; } }
  // Where the beam lands, that place lights the room it is in a little, and no other.
  land(n, s, r) { const U = this.st.U, B = U.uTb.value[n], d = s.d, h = this.st.world.ray(s.at.x, s.at.y, s.at.z, d.x || 1e-9, d.y || 1e-9, d.z || 1e-9, 9, solid); if (!h) { B.w = 0; return; } const t = Math.max(0.05, h.t - 0.04), m = h.b.mat, w = m === 'floor' ? (h.n[1] < 0 ? 0.5 : 0.2) : m === 'stud' || m === 'brick' ? 0.44 : 0.26; B.set(s.at.x + d.x * t, s.at.y + d.y * t, s.at.z + d.z * t, w * 0.6 * s.k * clamp(1.15 - t / 9, 0, 1)); U.uTq.value[n].set(...h.n); const q = r.h.rooms[r.roomOf({ x: B.x + h.n[0] * 0.1, y: B.y - 0.9, z: B.z + h.n[2] * 0.1 })]; if (!q) { B.w = 0; return; } const i = q.in, e = 0.06; U.uTr.value[n].set(i.x0 - e, i.x1 + e, i.z0 - e, i.z1 + e); U.uTy.value[n].set(q.y - e, q.y + r.h.H + e); }
  // over: the replay from above, which floor it shows and how high its walls are cut.
  frame(dt, r, bodies, cam, over) {
    const U = this.st.U, near = (!over?.dark && r.tricks?.torches) || []; let n = 0; if (!near.length && !this.set.some((s) => s.k > 0)) { U.uTn.value = 0; for (const s of this.set) s.lamp.visible = false; return; } this.eye.value = this.st.post.eye[this.st.post.flip].texture;
    for (const s of this.set) if (s.p && !near.includes(s.p)) { s.k = Math.max(0, s.k - dt * 14); if (!s.k) s.p = null; } for (const p of near) if (!this.set.some((s) => s.p === p)) { const s = this.set.find((q) => !q.p); if (s) { s.p = p; s.k = 0; s.first = 1; } }
    for (const s of this.set) {
      const p = s.p; s.lamp.visible = false; if (!p) continue; const b = bodies.get(p), on = near.includes(p); if (on) s.k = Math.min(1, s.k + dt * 14);
      if (on) { const seen = b?.seen && b.h.aim > 0.5 && b.gun; if (seen) { a_.copy(b.dir); s.at.copy(b.muzzle).addScaledVector(b.dir, 0.02); s.at.y -= 0.045; } else { const y = p.yaw + (p.aimYaw || 0); a_.set(Math.sin(y), -0.06, Math.cos(y)); s.at.set(p.x + a_.x * 0.4, p.y + 1.32, p.z + a_.z * 0.4); } a_.normalize(); s.first ? s.d.copy(a_) : s.d.lerp(a_, Math.min(1, dt * 14)).normalize(); s.first = 0; }
      // Never on the far side of a wall or a door he stands close to.
      { const x = p.x, z = p.z, dx = s.at.x - x, dz = s.at.z - z, l = Math.hypot(dx, dz); if (l > 0.05) { const X = dx / l || 1e-9, Z = dz / l || 1e-9, h = this.st.world.ray(x, s.at.y, z, X, 1e-9, Z, l + 0.08, solid), q = r.doors.ray(x, s.at.y, z, X, 1e-9, Z, l + 0.08), t = Math.min(h ? h.t : 9, q ? q.t : 9); if (t < 9) { const m = Math.max(0, Math.min(l, t - 0.08)); s.at.x = x + X * m; s.at.z = z + Z * m; } } }
      if (over && (p.y > over.y + 1.2 || p.y < over.y - 1.2)) continue; // another floor than the one you look at
      U.uTp.value[n].set(s.at.x, s.at.y, s.at.z, 8.5 * s.k); U.uTd.value[n].copy(s.d); this.land(n, s, r); n++; if (over) continue;
      b_.copy(cam.position).sub(s.at); const far = b_.length(), face = Math.max(0, b_.dot(s.d) / Math.max(far, 1e-3)); if (face < 0.02) continue; const X = b_.x / far || 1e-9, Y = b_.y / far || 1e-9, Z = b_.z / far || 1e-9; if (far > 0.3 && (this.st.world.ray(s.at.x, s.at.y, s.at.z, X, Y, Z, far - 0.05, solid) || r.doors.ray(s.at.x, s.at.y, s.at.z, X, Y, Z, far - 0.05))) continue;
      s.lamp.visible = true; s.lamp.position.copy(s.at).addScaledVector(b_.normalize(), 0.05); s.lamp.quaternion.copy(cam.quaternion); s.lamp.scale.setScalar(0.3 + 1.3 * face ** 8); const u = s.lamp.material.uniforms; u.k.value = s.k * (0.12 + 0.88 * face ** 5); u.face.value = face ** 6;
    }
    U.uTn.value = n;
  }
}
