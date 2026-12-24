// Rain, fog and lightning as you see them. The streaks are real lines that fall around you, only where the open sky is above: a picture from straight above, taken once per house, knows where that is.
import * as THREE from 'three';
import { SKIES } from '../house/weather.js';
const V3 = THREE.Vector3, V4 = THREE.Vector4, TOP = 1024;
// For every surface out there: is it under the open sky? wetAt() is 0 to 1.
export const WET = /* glsl */ `
uniform sampler2D uTop; uniform vec4 uTopA, uTopB; uniform float uWet;
float roofAt(vec3 p) { vec2 q = (p.xz - uTopA.xy) * uTopA.zw; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return -99.; return uTopB.x - texture(uTop, q).r * uTopB.y; }
float openTo(vec3 p, float up) { return step(roofAt(p) - up, p.y); }
float wetAt(vec3 p) { vec2 e = vec2(.045, 0.); return (openTo(p + e.xyy, .05) + openTo(p - e.xyy, .05) + openTo(p + e.yyx, .05) + openTo(p - e.yyx, .05)) * .25; }`;
const VS = /* glsl */ `
in vec4 aS; uniform vec3 uCam, uVel, uBoxS; uniform float uTime, uPix, uMany; uniform vec3 uSpP, uSpD, uSpC; uniform vec4 uSpK; out float vK, vU, vF; out vec3 vL; ${WET}
void main() {
  vec3 S = uBoxS, p = fract(aS.xyz + uVel * (.88 + .24 * aS.w) * uTime / S - uCam / S) * S - S * .5; vF = 1. - smoothstep(.38, .5, max(max(abs(p.x) / S.x, abs(p.z) / S.z), abs(p.y) / S.y)); p += uCam; vec3 d = normalize(uVel), v = p - uCam; float l = length(v), w = max(.0011, l * uPix * .5);
  float hit = p.y - roofAt(p);
  if (aS.w > uMany || l < .35 || hit < .02) { gl_Position = vec4(2., 2., 2., 1.); vK = vU = 0.; vL = vec3(0.); return; }
  { vec3 g = p - uSpP; float d2 = dot(g, g), c = dot(g, uSpD) * inversesqrt(d2); vL = uSpC * smoothstep(uSpK.y, mix(uSpK.y, 1., .6), c) * .55 / (d2 + .6); } // the lamp on your gun lights the drops in its beam
  vec3 s = normalize(cross(d, v)); vU = position.x; vK = (.45 + .55 * fract(aS.w * 31.)) * min(1., .0026 / w) * smoothstep(.35, 1.4, l); p += d * position.y * min(.26 + .2 * fract(aS.w * 97.), hit) + s * position.x * w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FS = /* glsl */ `in float vK, vU, vF; in vec3 vL; uniform vec3 uLit, uBolt; layout(location = 0) out vec4 o; void main() { float a = vK * vF * max(1. - vU * vU, 0.); vec3 l = uLit * 1.15 + uBolt * .3; o = vec4((mix(vec3(dot(l, vec3(.3, .5, .2))), l, .35) + vL) * a, a * .42); }`;
export class Rain {
  constructor(U) {
    const n = (x) => ({ value: x }); this.U = U; Object.assign(U, { uTop: n(null), uTopA: n(new V4(0, 0, 1, 1)), uTopB: n(new V4(0, 1, 0, 0)), uWet: n(0), uBolt: n(new V3()), uBoD: n(new V3(0.4, 0.6, -0.7)), uBn: n(0), uBwA: n([0, 1, 2, 3, 4, 5].map(() => new V4())), uBwB: n([0, 1, 2, 3, 4, 5].map(() => new V4())), uBwR: n([0, 1, 2, 3, 4, 5].map(() => new V4())), uLa: n([0, 1, 2, 3].map(() => new V4())), uLc: n([0, 1, 2, 3].map(() => new V3())), uFoot: n(new V4()), uFogA: n(16), uLn: n(4), uMn_: n(0), uMwA: n([0, 1, 2, 3, 4, 5].map(() => new V4())), uMwB: n([0, 1, 2, 3, 4, 5].map(() => new V4())), uMwC: n([0, 1, 2, 3, 4, 5].map(() => new V3())) });
    this.wet = U.uWet; this.t = n(0); const N = 2600, g = new THREE.InstancedBufferGeometry(), s = new Float32Array(N * 4); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (let i = 0; i < N * 4; i++) s[i] = Math.random(); for (let i = 0; i < N; i++) s[i * 4 + 3] = i / N; g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N; g.userData.keep = 1;
    this.u = { uCam: n(new V3()), uVel: n(new V3(0.6, -8.2, 0.35)), uBoxS: n(new V3(12, 7, 12)), uTime: this.t, uPix: n(0.001), uMany: n(1), uLit: n(new V3()), uBolt: U.uBolt, uTop: U.uTop, uTopA: U.uTopA, uTopB: U.uTopB, uWet: this.wet, uSpP: U.uSpP, uSpD: U.uSpD, uSpC: U.uSpC, uSpK: U.uSpK };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); this.q = new THREE.Mesh(g, m); this.q.frustumCulled = false; this.q.renderOrder = 7; this.q.visible = false; Object.assign(this.q.userData, { mat: m, shared: 1, keep: 1, noShadow: 1 });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.pulse = []; this.S = SKIES.clear; this.lit = 0;
  }
  // A new house: how wet it is out there, where the roofs are, which lamps the wet ground shows.
  start(st, h, lamps, windows) {
    const S = (this.S = SKIES[h.wx] || SKIES.clear), U = this.U; this.wet.value = S.rain; this.pulse.length = 0; U.uBolt.value.set(0, 0, 0); U.uBn.value = 0; this.wins = windows; U.uFoot.value.set(h.W, h.D, h.n * h.FH, 0); this.h = h; this.on = S.rain > 0; this.power = h.time ? 0.42 : 0.36; if (!this.on) return;
    const L = lamps.filter((l) => l.on && l.out && l.power > 0.2 && l.power < 200).sort((a, b) => Math.hypot(a.x - h.W / 2, a.z + 3) - Math.hypot(b.x - h.W / 2, b.z + 3)); for (let i = 0; i < 4; i++) { const l = L[i]; U.uLa.value[i].set(l?.x || 0, l?.y || 0, l?.z || 0, l ? l.power : 0); U.uLc.value[i].set(...(l?.color || [0, 0, 0])); }
    this.top(st, h);
  }
  // The picture from above: distance down to the first thing under the sky.
  top(st, h) {
    const r = st.r, M = 13, x0 = -M, x1 = h.W + M, z0 = -17, z1 = h.D + M, hi = h.n * h.FH + 9, lo = (h.gy ?? -1) - 6, c = this.cam; if (!this.rt) { const q = (this.rt = new THREE.WebGLRenderTarget(TOP, TOP, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })), d = (q.depthTexture = new THREE.DepthTexture(TOP, TOP, THREE.UnsignedIntType)); d.minFilter = d.magFilter = THREE.NearestFilter; }
    c.left = x0 - (x0 + x1) / 2; c.right = -c.left; c.top = (z1 - z0) / 2; c.bottom = -c.top; c.near = 0.01; c.far = hi - lo; c.position.set((x0 + x1) / 2, hi, (z0 + z1) / 2); c.up.set(0, 0, 1); c.lookAt((x0 + x1) / 2, lo, (z0 + z1) / 2); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const kept = []; st.scene.traverse((o) => { if (!o.isMesh && !o.isPoints) return; const skip = o.userData.glass || o.userData.keep || o.isSkinnedMesh || (o.userData.noShadow && o.name !== 'shell') || o.userData.off; kept.push([o, o.visible, o.material]); o.visible = !skip; if (!skip) o.material = o.userData.depth || st.depthMat; }); const ac = r.autoClear; r.autoClear = true; r.setRenderTarget(this.rt); r.render(st.scene, c); r.setRenderTarget(null); r.autoClear = ac; for (const [o, v, m] of kept) { o.visible = v; o.material = m; }
    // Looking down with +z up in the picture turns x around.
    const U = this.U; U.uTop.value = this.rt.depthTexture; U.uTopA.value.set(x1, z0, -1 / (x1 - x0), 1 / (z1 - z0)); U.uTopB.value.set(hi - c.near, c.far - c.near, 0, 0);
  }
  // Lightning: two or three short pulses, the first the strongest, never a strobe.
  // With softer flashes it is one slow, weak glow.
  bolt(o) { const c = Math.cos(o.a), s = Math.sin(o.a); this.U.uBoD.value.set(s * 0.86, 0.38, c * 0.86).normalize(); if (this.soft) { this.pulse = [{ at: 0, up: 0.35, down: 0.7, g: 0.3 * (0.35 + 0.65 * o.v) }]; this.at = 0; return; } this.pulse = [[0, 0.05, 0.13, 1], [0.3, 0.04, 0.2, 0.62], ...(o.v > 0.6 ? [[0.72, 0.05, 0.3, 0.3]] : [])].map(([at, up, down, g]) => ({ at, up, down, g: g * (0.35 + 0.65 * o.v) })); this.at = 0; }
  // The lit windows that the wet ground shows: the nearest ones, only at night and only while you are out there.
  mirror(cam) {
    const h = this.h, c = cam.position, U = this.U; if (h.time || (c.x > 0 && c.x < h.W && c.z > 0 && c.z < h.D)) { U.uMn_.value = 0; return; } const n = Math.min(6, Math.round(6 * (this.few || 1))), L = [];
    for (const q of this.wins) { if (((q.ax ? c.x : c.z) - q.w.at) * q.out < 0.2) continue; let r = 0, g = 0, b = 0; for (const l of h.lamps) if (l.room === q.room && l.on && !l.broken && !l.out) { r += l.color[0] * l.power; g += l.color[1] * l.power; b += l.color[2] * l.power; } if (r) L.push([Math.hypot(q.x - c.x, q.z - c.z), q, r, g, b]); }
    L.sort((a, b) => a[0] - b[0]); U.uMn_.value = Math.min(n, L.length); for (let i = 0; i < n && i < L.length; i++) { const [, q, r, g, b] = L[i], w = q.w, k = w.broken || w.drape === 'open' ? 0.03 : w.drape === 'blind' ? 0.022 : 0.016; U.uMwA.value[i].set(q.ax, w.at, w.s0, w.s1); U.uMwB.value[i].set(w.y0, w.y1, 0, q.out); U.uMwC.value[i].set(r * k, g * k, b * k); }
  }
  // Every frame, before the picture. air: the light outside, near the eye.
  frame(cam, dt, high, air, seen) {
    this.t.value = (this.t.value + dt) % 4000; const U = this.U; let k = 0; if (this.pulse.length) { this.at += dt; for (const p of this.pulse) { const t = this.at - p.at; if (t > 0) k = Math.max(k, p.g * Math.min(1, t / p.up) * Math.exp(-Math.max(0, t - p.up) / p.down)); } if (this.at > 2.4) this.pulse.length = 0; } U.uBolt.value.set(0.82, 0.92, 1.15).multiplyScalar(k * this.power); this.k = k;
    if (k > 0.004) { const c = cam.position, D = U.uBoD.value, L = this.wins.map((w) => [Math.hypot(w.x - c.x, (w.y - c.y) * 2.5, w.z - c.z), w]).filter((q) => seen.has(q[1].room)).sort((a, b) => a[0] - b[0]).slice(0, 6); U.uBn.value = L.length; L.forEach(([, w], i) => { const v = w.w, open = v.broken ? 1 : v.drape === 'open' ? 0.85 : v.drape === 'blind' ? 0.35 : 0.14; U.uBwA.value[i].set(w.ax, v.at, v.s0, v.s1); U.uBwB.value[i].set(v.y0, v.y1, open, w.out); U.uBwR.value[i].set(w.b[0], w.b[1], w.b[2], w.b[3]); }); } else U.uBn.value = 0;
    this.q.visible = this.on; if (!this.on) return; U.uLn.value = (this.few || 1) < 1 ? 2 : 4; this.mirror(cam); this.u.uCam.value.copy(cam.position); this.u.uPix.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / high; this.u.uMany.value = this.S.rain * (this.few || 1); this.q.geometry.instanceCount = Math.ceil(2600 * this.u.uMany.value); this.u.uLit.value.set(...air);
  }
}
