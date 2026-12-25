// The setting "Extra effects": what the picture gets when a device has power to spare. One small pass over the finished picture:
// soft shadows where things touch, floors that mirror the room, a glow round lamps and beams of sun through the windows.
import * as THREE from 'three'; import { skyAt, hourOf, isDay } from '../house/hours.js';
const V3 = THREE.Vector3, V4 = THREE.Vector4, arr = (n, f) => ({ value: Array.from({ length: n }, f) }), NG = 5, NS = 5;
export const EXTRA = `in vec2 v; uniform sampler2D t, t1, t2, uDepth; uniform mat4 uInv, uVP; uniform vec3 uCam, uSun, uSunC; uniform vec2 uPx; uniform float uTime, uZoom; uniform int uGn, uSn; uniform vec4 uGp[${NG}], uGc[${NG}], uS0[${NS}], uS1[${NS}], uS2[${NS}]; layout(location=0) out vec4 o;
vec3 at(vec2 p) { vec4 q = uInv * vec4(p * 2. - 1., texture(uDepth, p).r * 2. - 1., 1.); return q.xyz / q.w; }
float ns(vec2 p) { ivec2 q = ivec2(p) & 3; int a = q.x ^ q.y; return (float(((a & 1) << 3) | ((q.y & 1) << 2) | (a & 2) | ((q.y & 2) >> 1)) + .5) / 16.; } // sixteen steps in a square of four by four: SOFT averages just that square, so nothing of it stays in the picture
void main() {
  float A = texture(t, v).a, j = ns(gl_FragCoord.xy), z = texture(uDepth, v).r; o = vec4(0., 0., 0., 1.); bool gun = A > 1.15; vec3 P = at(v), d = P - uCam; float L = length(d); d /= L; if (gun) L = .5;
  if (!gun && z < .99999 && L < 24.) {
    vec3 r = at(v + vec2(uPx.x, 0.)) - P, l = P - at(v - vec2(uPx.x, 0.)), u = at(v + vec2(0., uPx.y)) - P, b = P - at(v - vec2(0., uPx.y)); vec3 X = dot(r, r) < dot(l, l) ? r : l, Y = dot(u, u) < dot(b, b) ? u : b, N = normalize(cross(X, Y)); if (dot(N, d) > 0.) N = -N;
    float R = .5, s = min(R * uZoom / L, .16), a = 0., a0 = j * 6.2832; // things that touch keep the light from each other
    for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., f = a0 + float(i) * 2.39996; vec2 q = v + vec2(cos(f) * uPx.x / uPx.y, sin(f)) * s * k; if (texture(t, q).a > 1.15) continue; vec3 w = at(q) - P; float dd = dot(w, w); a += max(0., dot(w, N) - .012 - .004 * L) / (dd + .012) * smoothstep(R * R, 0., dd) * sqrt(dd + .0001); }
    o.a = pow(clamp(1. - a * .235, .12, 1.), 1.35);
    float g = 1. - A; if (g > .03 && N.y > .8) { vec3 m = reflect(d, vec3(0., 1., 0.)); float nv = max(-d.y, 0.), F = .035 + .965 * pow(1. - nv, 5.), s0 = 0., s1 = 0.; bool hit = false; vec2 uv; // what stands on a shiny floor shows in it
      for (int i = 0; i < 18; i++) { float k = (float(i) + .35 + .65 * j) / 18.; s1 = 7. * k * k + .03; vec4 c = uVP * vec4(P + m * s1, 1.); if (c.w <= 0.) break; uv = c.xy / c.w * .5 + .5; if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) break; vec3 q = at(uv); float e = length(P + m * s1 - uCam) - length(q - uCam); if (e > .01 && e < .25 + (s1 - s0) * 1.4 && texture(t, uv).a < 1.15) { hit = true; break; } s0 = s1; }
      if (hit) { for (int i = 0; i < 5; i++) { float h = (s0 + s1) * .5; vec4 c = uVP * vec4(P + m * h, 1.); uv = c.xy / c.w * .5 + .5; if (length(P + m * h - uCam) > length(at(uv) - uCam)) s1 = h; else s0 = h; }
        vec2 e = smoothstep(vec2(0.), vec2(.12), uv) * smoothstep(vec2(0.), vec2(.12), 1. - uv); float w = clamp(s1 * (1.25 - g) * .9, 0., 1.); vec3 c = mix(texture(t1, uv).rgb, texture(t2, uv).rgb, w); o.rgb += min(c, vec3(8.)) * F * g * e.x * e.y * smoothstep(7., 4., s1) * 1.35; } }
  }
  // the air round a lamp that is on
  for (int i = 0; i < uGn; i++) { vec3 q = uCam - uGp[i].xyz; float b = dot(q, d), c = dot(q, q), h = sqrt(max(c - b * b, .0036)), I = (atan((min(L, 14.) + b) / h) - atan(b / h)) / h; o.rgb += uGc[i].rgb * I * exp(-h * 1.7); }
  // sun through a window: the slanted beam behind it, met by the look
  for (int i = 0; i < uSn; i++) { bool ax = uS2[i].x > .5; float S = ax ? uSun.x : uSun.z, D0 = uS0[i].x - (ax ? uCam.x : uCam.z), t0 = D0 / S, dt = -(ax ? d.x : d.z) / S; vec2 q0 = vec2((ax ? uCam.z + uSun.z * t0 : uCam.x + uSun.x * t0), uCam.y + uSun.y * t0), dq = vec2((ax ? d.z + uSun.z * dt : d.x + uSun.x * dt), d.y + uSun.y * dt); vec3 a3 = vec3(t0, q0), d3 = vec3(dt, dq); d3 += vec3(lessThan(abs(d3), vec3(1e-5))) * 1e-5;
    vec3 k0 = (vec3(0., uS0[i].y, uS1[i].x) - a3) / d3, k1 = (vec3(uS2[i].y, uS0[i].z, uS1[i].y) - a3) / d3, lo = min(k0, k1), hi = max(k0, k1); float n = max(max(lo.x, lo.y), max(lo.z, 0.)), f = min(min(hi.x, hi.y), min(hi.z, L)); if (f <= n) continue;
    float I = 0.; for (int k = 0; k < 4; k++) { vec3 q = a3 + d3 * mix(n, f, (float(k) + j) / 4.); vec2 e = min(q.yz - vec2(uS0[i].y, uS1[i].x), vec2(uS0[i].z, uS1[i].y) - q.yz) / (.05 + q.x * .02); e = clamp(e, 0., 1.); float bar = uS2[i].z > 0. ? .35 + .65 * smoothstep(-.2, .5, sin(q.z * 150.)) : 1.; I += e.x * e.y * bar * exp(-q.x * .22); } o.rgb += uSunC * uS2[i].w * I * .25 * (f - n); }
}`;
export const SOFT = `in vec2 v; uniform sampler2D t, uDepth; uniform vec2 uPx; layout(location=0) out vec4 o;
void main() { float d0 = 1. - texture(uDepth, v).r, dx = 1. - texture(uDepth, v + vec2(uPx.x, 0.)).r, dy = 1. - texture(uDepth, v + vec2(0., uPx.y)).r, bx = 1. - texture(uDepth, v - vec2(uPx.x, 0.)).r, by = 1. - texture(uDepth, v - vec2(0., uPx.y)).r; vec2 g = vec2(abs(dx - d0) < abs(bx - d0) ? dx - d0 : d0 - bx, abs(dy - d0) < abs(by - d0) ? dy - d0 : d0 - by); vec4 s = vec4(0.); float sw = 0.; ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1;
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { ivec2 q = clamp(c + ivec2(x, y), ivec2(0), m); float d1 = 1. - texture(uDepth, (vec2(q) + .5) * uPx).r, w = exp(-abs(d1 - d0 - g.x * float(x) - g.y * float(y)) / max(d0, 1e-7) * 40.) + 1e-4; s += texelFetch(t, q, 0) * w; sw += w; } o = s / sw; }`;
export class Extra {
  constructor(U) { this.on = false; this.suns = []; this.u = { t: { value: null }, t1: { value: null }, t2: { value: null }, uDepth: { value: null }, uInv: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uCam: { value: new V3() }, uSun: { value: new V3(0, 1, 0) }, uSunC: { value: new V3() }, uPx: { value: new THREE.Vector2() }, uTime: U.uTime, uZoom: { value: 1 }, uGn: { value: 0 }, uSn: { value: 0 }, uGp: arr(NG, () => new V4()), uGc: arr(NG, () => new V4()), uS0: arr(NS, () => new V4()), uS1: arr(NS, () => new V4()), uS2: arr(NS, () => new V4()) }; }
  // Which windows the sun reaches: nothing may stand between it and them.
  house(h, world) {
    this.suns = []; this.h = h; const T = hourOf(h); if (!isDay(h.time) || !T.sun) return; const S = skyAt(h).dir; this.u.uSun.value.set(...S); const c = T.sun.color, k = T.sun.power * 0.0042 * (h.time === 'evening' ? 1.5 : 1); this.u.uSunC.value.set(c[0] * k, c[1] * k, c[2] * k);
    for (const w of h.windows) { if (w.drape === 'shut') continue; const ax = w.axis === 'x', room = w.a < 0 ? w.b : w.a, q = h.rooms[room], i = q?.in; if (!i) continue; const cx = (i.x0 + i.x1) / 2, cz = (i.z0 + i.z1) / 2, side = Math.sign(ax ? cx - w.at : cz - w.at), s = ax ? S[0] : S[2]; if (s * side > -0.08) continue; let see = 0; for (const [a, b] of [[0.5, 0.5], [0.2, 0.75], [0.8, 0.75], [0.5, 0.2]]) { const u = w.s0 + (w.s1 - w.s0) * a, y = w.y0 + (w.y1 - w.y0) * b, o = 0.35, p = ax ? [w.at, y, u] : [u, y, w.at], x = p.map((v, n) => v + S[n] * o / Math.max(0.2, Math.abs(s))); if (!world.ray(...x, ...S, 60, (b) => b.mat === 'glass') ) see += 0.25; } if (see < 0.3) continue;
      const deep = (ax ? i.x1 - i.x0 : i.z1 - i.z0) / Math.abs(s), fall = (w.y1 - q.y) / Math.max(0.05, S[1]); this.suns.push({ room, x: ax ? w.at : (w.s0 + w.s1) / 2, z: ax ? (w.s0 + w.s1) / 2 : w.at, a: [w.at, w.s0 + 0.04, w.s1 - 0.04, 0], b: [w.y0 + 0.04, w.y1 - 0.04, 0, 0], c: [ax ? 1 : 0, Math.min(deep, fall, 7), w.drape === 'blind' ? 1 : 0, see * (w.drape === 'frost' ? 0.45 : w.drape === 'blind' ? 0.7 : 1)] }); }
  }
  // The nearest lamps and windows in the rooms you see.
  frame(st, cam, seen) {
    const u = this.u, c = cam.position, on = st.on || this.h?.lamps.map((l) => l.on) || [], G = [], near = (x, z) => (x - c.x) ** 2 + (z - c.z) ** 2; for (const l of st.lamps || []) if (l.L && on[l.L.id] && l.it.k !== 'tv' && seen.has(l.room)) G.push([near(l.it.x, l.it.z), l]); G.sort((a, b) => a[0] - b[0]); u.uGn.value = Math.min(NG, G.length);
    for (let i = 0; i < u.uGn.value; i++) { const l = G[i][1], L = l.L, k = 0.0045 * (L.power + 0.3); u.uGp.value[i].set(L.x, L.y, L.z, 0); u.uGc.value[i].set(L.color[0] * k, L.color[1] * k, L.color[2] * k, 0); }
    const W = this.suns.filter((s) => seen.has(s.room)).sort((a, b) => near(a.x, a.z) - near(b.x, b.z)); u.uSn.value = Math.min(NS, W.length); for (let i = 0; i < u.uSn.value; i++) { u.uS0.value[i].set(...W[i].a); u.uS1.value[i].set(...W[i].b); u.uS2.value[i].set(...W[i].c); }
    u.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.uInv.value.copy(u.uVP.value).invert(); u.uCam.value.copy(c); u.uZoom.value = 0.5 / Math.tan((cam.fov * Math.PI) / 360);
  }
}
