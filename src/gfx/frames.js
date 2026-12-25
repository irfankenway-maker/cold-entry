// The door frames of the last rooms you have not cleared light up, softly, and faintly through walls so you know which way to go.
import * as THREE from 'three';
const AT = 3; // so many rooms left
// How bright something that glows by itself has to be for the eye as it is now.
export const EYE = 'float l = exp(texture(eye, vec2(.5)).r), e = mix(clamp(pow(.16 / l, .72), .16, 8.), clamp(pow(.12 / l, .92), .12, 60.) * 1.4, nv);';
export const glow = (u, vs, fs) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: vs, fragmentShader: fs });
// The trim round some doorways, on both sides, as flat strips.
// far: one outline in the middle of the wall, for the look through walls, and each knows its two rooms.
export function around(h, doors, far) {
  const P = [], U = [], I = [], R = [], w = 0.16, E = 0.04; // half as wide as the glow, and how far out the trim's middle is
  for (const d of doors) {
    const top = d.y1 + E;
    for (const e of far ? [0] : [-1, 1]) {
      const a = d.at + e * (h.T / 2 + 0.026), put = (s, y) => (d.axis === 'x' ? P.push(a, y, s) : P.push(s, y, a)), quad = (Q) => { const n = P.length / 3; for (const [s, y, u, v] of Q) { put(s, y); U.push(u, v); R.push(d.a ?? -9, d.b ?? -9); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
      for (const [s, o] of [[d.s0 - E, -1], [d.s1 + E, 1]]) quad([[s - w, d.y0 + 0.01, -1, 0], [s + w, d.y0 + 0.01, 1, 0], [s + w, top + o * w, 1, 1], [s - w, top - o * w, -1, 1]]);
      quad([[d.s0 - E - w, top + w, -1, 1], [d.s0 - E + w, top - w, 1, 1], [d.s1 + E - w, top - w, 1, 1], [d.s1 + E + w, top + w, -1, 1]]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (far) g.setAttribute('iR', new THREE.Float32BufferAttribute(R, 2)); g.setIndex(I); return g;
}
export class Frames {
  constructor(stage) {
    this.st = stage; this.g = new THREE.Group(); this.g.userData.keep = 1; this.k = 0; this.key = ''; this.u = { t: stage.U.uTime, k: { value: 0 }, nv: stage.U.uNvg, eye: { value: null }, here: { value: -9 } };
    const mat = (far) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: `out vec2 q; ${far ? 'in vec2 iR; uniform float here; ' : ''}void main() { q = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); ${far ? 'gl_Position.z = -.87 * gl_Position.w; if (abs(iR.x - here) < .5 || abs(iR.y - here) < .5) gl_Position = vec4(0., 0., 9., 1.); /* you can see that one yourself */ ' : ''}}`,
      fragmentShader: `in vec2 q; uniform float t, k, nv; uniform sampler2D eye; layout(location=0) out vec4 o; void main() { float l = exp(texture(eye, vec2(.5)).r), e = mix(clamp(pow(.16 / l, .72), .16, 8.), clamp(pow(.12 / l, .92), .12, 60.) * 1.4, nv), d = abs(q.x), f = smoothstep(.26, .2, d) * .75 + exp(-d * d * 7.) * .2 * smoothstep(1., .7, d); f *= smoothstep(0., .04, q.y) * (.82 + .18 * sin(t * 2.2)); o = vec4(vec3(1., .56, .16) * f * k / e * ${far ? '.14' : '1.1'}, 0.); }` });
    this.m = [false, true].map((far) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat(far)); m.frustumCulled = false; m.renderOrder = far ? 9 : 6; m.userData = { mat: m.material, glass: 1, shared: 1 }; m.visible = false; this.g.add(m); return m; }); stage.scene.add(this.g);
  }
  build(h, L) { const S = new Set(L.map((q) => q.id)), D = h.doors.filter((d) => !d.ext && (S.has(d.a) || S.has(d.b))); this.m.forEach((m, i) => { m.geometry.dispose(); m.geometry = around(h, D, i === 1); }); }
  frame(dt, r) {
    const L = r.entered === undefined ? [] : r.roomsLeft(), on = L.length > 0 && r.places(L) <= AT && !r.done, key = on ? L.map((q) => q.id).join() : ''; if (on && key !== this.key) { this.key = key; this.build(r.h, L); }
    if (!on && this.k < 0.01) this.key = ''; this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * (on ? 1.8 : 5))); this.u.k.value = this.k; this.u.here.value = r.roomOf(r.me); for (const m of this.m) m.visible = this.k > 0.01; this.u.eye.value = this.st.post.eye[this.st.post.flip].texture;
  }
  clear() { this.k = 0; this.key = ''; for (const m of this.m) m.visible = false; }
}
