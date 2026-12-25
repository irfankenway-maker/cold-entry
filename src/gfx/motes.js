// Dust in the air of a room: a few hundred specks that drift past you, seen only where light falls on them (the room's own light, or the lamp on your gun). They live in a box around the camera that repeats, so they are always there and never have to be made. One draw, nothing in the simulation.
import * as THREE from 'three';
const V3 = THREE.Vector3, N = 420, S = [5.2, 2.8, 5.2], VEL = [0.021, -0.012, 0.016], fr = (x) => x - Math.floor(x);
const VS = /* glsl */ `in vec4 aS; in vec4 aC; uniform vec3 uCam, uBox, uVel, uSpP, uSpD, uSpC; uniform vec4 uSpK; uniform float uTime, uPix, uEdge; out vec4 vC;
void main() {
  vec3 p = fract(aS.xyz + uVel * uTime / uBox - uCam / uBox) - .5, e = abs(p) * 2.; float far = 1. - smoothstep(.72, 1., max(max(e.x, e.y), e.z)); p = p * uBox + uCam; float q = aS.w * 40.;
  p += vec3(sin(uTime * .31 + q), sin(uTime * .23 + q * 1.7) * .6, cos(uTime * .27 + q * 2.3)) * .05; vec3 d = p - uCam; float l = length(d), f = far * smoothstep(.28, .75, l) * aC.w;
  if (f <= .001) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vC = vec4(0.); return; }
  vec3 g = p - uSpP; float d2 = dot(g, g), c = dot(g, uSpD) * inversesqrt(d2); vec3 L = uSpC * smoothstep(uSpK.y, mix(uSpK.y, 1., .55), c) * .55 / (d2 + .7);
  float r = (.0009 + .0013 * fract(aS.w * 91.)) / (l * uPix), s = max(r * 2., 1.6); // smaller than a pixel: as wide as one, and that much fainter
  float t = .55 + .45 * sin(uTime * (.5 + fract(aS.w * 57.)) + q * 3.); // it turns, and catches the light now and then
  vC = vec4((aC.rgb * .75 + L) * f * t * min(1., r * r * 4. / (s * s) * 1.6), 1.); gl_PointSize = min(s + 1., 9.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); vC *= 1. - uEdge * smoothstep(.3, .75, length(gl_Position.xy / max(gl_Position.w, .01)) * .71); /* the body cam would pull a speck near the edge apart into dots */ }`;
const FS = /* glsl */ `in vec4 vC; layout(location = 0) out vec4 o; void main() { vec2 q = gl_PointCoord * 2. - 1.; float a = 1. - smoothstep(.25, 1., dot(q, q)); o = vec4(vC.rgb * a, 0.); }`;
export class Motes {
  constructor(st) {
    const n = (x) => ({ value: x }), U = st.U, g = new THREE.BufferGeometry(), s = (this.s = new Float32Array(N * 4)); for (let i = 0; i < N * 4; i++) s[i] = Math.random(); this.c = new Float32Array(N * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4)); g.setAttribute('aC', (this.a = new THREE.BufferAttribute(this.c, 4))); this.a.setUsage(THREE.DynamicDrawUsage); g.userData.keep = 1;
    this.t = n(0); this.u = { uCam: n(new V3()), uBox: n(new V3(...S)), uVel: n(new V3(...VEL)), uTime: this.t, uPix: n(0.001), uEdge: n(0), uSpP: U.uSpP, uSpD: U.uSpD, uSpC: U.uSpC, uSpK: U.uSpK };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }); this.q = new THREE.Points(g, m); this.q.frustumCulled = false; this.q.renderOrder = 7; this.q.visible = false; Object.assign(this.q.userData, { mat: m, shared: 1, keep: 1, noShadow: 1 }); this.i = 0; this.A = st.shSet(); st.scene.add(this.q);
  }
  // Every frame: a sixteenth of them look up how bright it is where they are now. `all` after a cut, so none keeps the light of another room.
  frame(st, cam, dt, high, off) {
    this.q.visible = !off && !!st.pr; if (!this.q.visible) return; this.t.value = (this.t.value + dt) % 4000; const c = cam.position, u = this.u, t = this.t.value, n = st.post.small ? 260 : N, all = !this.at || this.at.distanceTo(c) > 1; (this.at ||= new V3()).copy(c); u.uCam.value.copy(c); u.uEdge.value = st.post.end.uniforms.uBody.value.x; u.uPix.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / high; this.q.geometry.setDrawRange(0, n);
    const s = this.s, o = this.c, h = st.h, P = [c.x, c.y, c.z], p = [0, 0, 0]; for (let k = all ? n : n >> 4; k > 0; k--) { const i = (this.i = (this.i + 1) % n), j = i * 4; for (let e = 0; e < 3; e++) p[e] = (fr(s[j + e] + (VEL[e] * t) / S[e] - P[e] / S[e]) - 0.5) * S[e] + P[e]; const id = st.roomAt(p[0], p[1], p[2]), q = h.rooms[id]; if (!q || id === st.nB || q.out) { o[j + 3] = 0; continue; } st.airAt(p[0], p[1], p[2], this.A, 1, id); const a = this.A.value[0]; o[j] = Math.max(a.x, 0); o[j + 1] = Math.max(a.y, 0); o[j + 2] = Math.max(a.z, 0); o[j + 3] = 1; } this.a.needsUpdate = true;
  }
}
