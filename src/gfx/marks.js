// What you are pointing at while you give an order, and where your team is watching, throwing or going in.
import * as THREE from 'three'; import { EYE, around, glow } from './frames.js';
const VS = 'out vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', FAR = VS.replace('gl_Position =', 'gl_Position =').replace('; }', '; gl_Position.z = -.87 * gl_Position.w; }'), Z = new THREE.Vector3(0, 0, 1), N = new THREE.Vector3();
const RING = `in vec2 q; uniform float t, k, nv; uniform sampler2D eye; uniform vec3 col; layout(location=0) out vec4 o; void main() { ${EYE} vec2 p = q * 2. - 1.; float r = length(p), a = atan(p.y, p.x) + t * .7, g = smoothstep(.13, .05, abs(r - .74)) * smoothstep(-.1, .25, abs(sin(a * 2.)) - .25), f = g + smoothstep(.14, .06, r) + exp(-r * r * 5.) * .1 * smoothstep(1., .7, r); o = vec4(col * f * k / e * 1.2, 0.); }`;
const FRAME = `in vec2 q; uniform float t, k, nv, thin; uniform sampler2D eye; uniform vec3 col; layout(location=0) out vec4 o; void main() { ${EYE} float d = abs(q.x) * (1. + thin), f = smoothstep(.3, .22, d) + exp(-d * d * 6.) * .28 * smoothstep(1., .7, d); f *= smoothstep(0., .04, q.y) * (.85 + .15 * sin(t * 5.)); o = vec4(col * f * k / e * POWER, 0.); }`;
const GO = [0.3, 1, 0.55], BANG = [1, 0.93, 0.75], WALL = [1, 0.62, 0.2];
export class Marks {
  constructor(stage) {
    this.st = stage; this.g = new THREE.Group(); this.g.userData.keep = 1; this.eye = { value: null }; const U = () => ({ t: stage.U.uTime, k: { value: 0 }, nv: stage.U.uNvg, thin: { value: 0 }, eye: this.eye, col: { value: new THREE.Vector3(...GO) } }), quad = new THREE.PlaneGeometry(1, 1);
    const mesh = (geo, mat, o) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = o; m.userData = { mat, glass: 1, shared: 1 }; m.visible = false; this.g.add(m); return m; };
    // One ring for what you point at, one for each teammate; two frames: the one you point at and the one they are going through.
    this.rings = [0, 1, 2, 3, 4, 5, 6].map(() => mesh(quad, glow(U(), VS, RING), 7)); this.frames = [0, 1, 2].map(() => { const u = U(), near = mesh(new THREE.BufferGeometry(), glow(u, VS, FRAME.replace('POWER', '1.')), 7), far = mesh(near.geometry, glow(u, FAR, FRAME.replace('POWER', '.12')), 9); return { near, far, u, key: null }; }); stage.scene.add(this.g);
  }
  ring(i, on, p, n, dt, col = GO, d = 2) { const m = this.rings[i], k = m.material.uniforms.k; k.value += ((on ? 1 : 0) - k.value) * (1 - Math.exp(-dt * 12)); m.visible = k.value > 0.02; if (!on) return; m.position.set(p[0] + n[0] * 0.015, p[1] + n[1] * 0.015, p[2] + n[2] * 0.015); m.quaternion.setFromUnitVectors(Z, N.set(...n)); m.scale.setScalar(Math.min(0.62, Math.max(0.12, d * 0.085))); m.material.uniforms.col.value.set(...col); }
  frame1(F, h, d, dt, on = !!d) { F.u.k.value += ((on ? 1 : 0) - F.u.k.value) * (1 - Math.exp(-dt * 10)); if (d && F.key !== d.id) { F.key = d.id; F.near.geometry.dispose(); F.far.geometry.dispose(); F.near.geometry = around(h, [d]); F.far.geometry = around(h, [d], true); } F.near.visible = F.far.visible = F.u.k.value > 0.02; }
  frame(dt, r) {
    const O = r.team?.orders, S = r.me.point, P = r.me, d = (p) => Math.hypot(p[0] - P.x, p[2] - P.z) + 0.4; this.eye.value = this.st.post.eye[this.st.post.flip].texture; this.ring(0, !!S, S?.p, S?.n, dt, GO, S ? d(S.p) : 1); const at = S?.best === 'point' ? null : S?.d; this.frame1(this.frames[0], r.h, at, dt);
    const J = r.team?.jobs.filter((j) => j.order && ['go', 'ready', 'open'].includes(j.step)).pop(), solo = r.team?.list.find((m) => m.order?.k === 'solo'), D = r.done ? null : J ? J.d : solo?.order.J.d; this.frame1(this.frames[1], r.h, D && D !== at ? D : null, dt);
    { const F = this.frames[2], W = r.done || P.dead ? null : P.weak?.wall; F.u.thin.value = 2.4; F.u.col.value.set(...WALL).multiplyScalar(P.plant?.wall ? 0.5 : 0.2); this.frame1(F, r.h, W && { ...W, id: 'w' + W.id }, dt); F.far.visible = false; } // a wall that a charge would open
    for (let i = 0; i < 3; i++) { const o = r.team?.list[i]?.order, on = !!o && !r.done && (o.k === 'cover' || (o.k === 'flash' && o.step !== 'bang')); if (on && !o.n) { const L = O.last?.m === r.team.list[i] ? O.last.S : null; o.at = o.k === 'cover' && L ? L.p : [o.p[0], o.p[1] + 0.03, o.p[2]]; o.n = o.k === 'cover' && L ? L.n : [0, 1, 0]; } this.ring(1 + i, on, o?.at, o?.n, dt, o?.k === 'flash' ? BANG : GO, on ? d(o.at) * 0.8 : 1); }
    this.heading(r, dt);
  }
  // Where each of them is heading: a small ring in his own colour, from the moment he looks there until he stands on it.
  heading(r, dt) { const L = r.team?.plans, N = L?.mark ? L.now : null, P = r.me; for (let i = 0; i < 3; i++) { const q = N?.[i], p = q?.to, o = !!p && !r.done && !r.team.list[i].out && !['fight', 'cover', 'flash'].includes(q.k) && Math.hypot(p[0] - P.x, p[2] - P.z) > 0.7; this.ring(4 + i, o, o ? [p[0], p[1] + 0.02, p[2]] : null, [0, 1, 0], dt, L?.cols[i], 3.4); } }
  clear() { for (const m of this.rings) { m.visible = false; m.material.uniforms.k.value = 0; } for (const F of this.frames) { F.key = null; F.u.k.value = 0; F.near.visible = F.far.visible = false; } }
}
