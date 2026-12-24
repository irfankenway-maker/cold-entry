// The open sky, drawn behind everything: its colours, the sun or moon, slow clouds, and stars at night. Only pixels with nothing in front of them cost anything.
import * as THREE from 'three';
import { hourOf, skyAt } from '../house/hours.js';
const VS = `uniform mat4 uFrom; out vec3 vD; void main() { vec4 q = uFrom * vec4(position.xy, 1., 1.); vD = q.xyz / q.w; gl_Position = vec4(position.xy, 1., 1.); }`;
const FS = `in vec3 vD; uniform vec3 uZen, uHor, uHalo, uSun, uDisc, uLit, uLow; uniform vec3 uBolt, uBoD; uniform float uSize, uCloud, uStars, uTime, uSeed; layout(location = 0) out vec4 o;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1.)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
void main() {
  vec3 d = normalize(vD); float up = max(d.y, 0.), k = sqrt(up), s = max(dot(d, uSun), 0.), a = max(dot(normalize(d.xz + 1e-5), normalize(uSun.xz)), 0.), g = .6 * pow(s, 5.) + .4 * a * a * exp(-up * 6.);
  vec3 c = mix(uHor, uZen, k) + uHalo * g;
  if (uStars > 0. && d.y > .02) { vec3 q = d * 190., f = floor(q); float r = h2(f.xy + f.z * 17.3), l = length(fract(q) - .5); c += vec3(.8, .9, 1.) * step(.9965, r) * smoothstep(.42, .05, l) * (.02 + .16 * pow(fract(r * 7919.), 6.)) * smoothstep(.02, .3, d.y); }
  float disc = smoothstep(cos(uSize * 1.25), cos(uSize), dot(d, uSun)), near = pow(s, 420.) * .02 + pow(s, 60.) * .004, cl = 0.;
  if (d.y > .015) { vec2 p = d.xz / (d.y + .22) * 1.7 + uSeed + uTime * vec2(.0016, .0009); float w = fbm(p + .6 * fbm(p * .7)), m = smoothstep(1. - uCloud, 1. - uCloud + .34, w) * smoothstep(.015, .16, d.y); cl = m; float thick = smoothstep(1. - uCloud + .1, 1.05 - uCloud * .4, w), rim = .35 + .65 * pow(s, 3.); vec3 lit = uLit * mix(.62 + .38 * d.y, 1.15, rim) , dark = mix(uHor, uZen, .55) * .9 + uLit * .16; c = mix(c, mix(lit, dark, thick * (uCloud > .9 ? .95 : .62)), m * .86); }
  if (uBolt.x > 0.) { // the clouds light up from inside, most where the lightning is, and it shows for a moment
    vec2 z = normalize(d.xz + 1e-5), b = normalize(uBoD.xz); float az = atan(z.x * b.y - z.y * b.x, dot(z, b)), e = d.y / max(length(d.xz), .05), near = exp(-az * az * 3.) , w = .45 + .55 * fbm(d.xz / (d.y + .3) * 2.3 + uSeed); c += uBolt * (.1 + .75 * near) * w * mix(.5, 1., smoothstep(-.02, .1, d.y)) * .5; float s1 = uSeed + floor(uTime * .4);
    float x = 0., am = .06, fq = 5.; for (int i = 0; i < 5; i++) { x += (n2(vec2(e * fq + s1 * 1.7, s1 + float(i))) - .5) * am * 2.; am *= .55; fq *= 2.3; } float q = abs(az - x), top = smoothstep(1.1, .8, e) * smoothstep(-.01, .03, d.y); c += vec3(.85, .92, 1.) * uBolt.z * (smoothstep(.0035, .0006, q) * 9. + exp(-q * 60.) * .5) * top;
    float x2 = x + max(.42 - e, 0.) * .5 + (n2(vec2(e * 17., s1 + 40.)) - .5) * .05; q = abs(az - x2); c += vec3(.85, .92, 1.) * uBolt.z * smoothstep(.0022, .0004, q) * 5. * top * step(e, .42) * step(.12, e); }
  c += uDisc * (disc * (1. - cl * .93) + near * (1. - cl * .5)); c = mix(c, (uStars > 0. ? uHor : uHor * .8 + uHalo * .12) + uBolt * .2, smoothstep(.05, -.01, d.y)); o = vec4(c, 1.);
}`;
export class Sky {
  constructor(U) {
    const v = () => ({ value: new THREE.Vector3() }), n = (x) => ({ value: x }); this.u = { uFrom: { value: new THREE.Matrix4() }, uZen: v(), uHor: v(), uHalo: v(), uSun: v(), uDisc: v(), uLit: v(), uLow: v(), uSize: n(0.01), uCloud: n(0.4), uStars: n(0), uSeed: n(0), uTime: U.uTime, uBolt: U.uBolt, uBoD: U.uBoD };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, depthWrite: false, depthFunc: THREE.LessEqualDepth });
    this.q = new THREE.Mesh(g, m); this.q.frustumCulled = false; this.q.renderOrder = 4; Object.assign(this.q.userData, { mat: m, shared: 1, keep: 1, noShadow: 1 }); g.userData.keep = 1;
  }
  // Night or a time of the day, for this place.
  set(h) { const T = hourOf(h), V = { ...T, ...T.view }, u = this.u; for (const [k, c] of [['uZen', V.zen], ['uHor', V.hor], ['uHalo', V.halo], ['uSun', skyAt(h).dir], ['uDisc', V.disc], ['uLit', V.lit], ['uLow', T.low]]) u[k].value.set(...c); u.uSize.value = V.size; u.uCloud.value = V.cloud + ((h.seed * 7) % 10) * 0.012; u.uStars.value = V.stars; u.uSeed.value = (h.seed % 97) * 3.7; }
  frame(cam) { this.u.uFrom.value.copy(cam.matrixWorld).setPosition(0, 0, 0).multiply(cam.projectionMatrixInverse); }
}
