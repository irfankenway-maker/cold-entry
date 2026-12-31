import { WET } from './rain.js';
// One lighting recipe for everything in the game, with switches for walls and furniture (ROOM), things that move (SH), people (SKIN) and what you hold (HELD).
export const VERT = /* glsl */ `
in vec4 aN;
#ifndef PICTURE
in vec4 aMat; in vec4 aTint;
#elif defined(VMETAL)
in vec4 aMat;
#endif
#ifdef ROOM
in vec2 aLm; uniform vec4 uBox0, uBox1, uBox2; out vec2 vLm; out vec3 vPr;
#endif
#ifdef HELD
uniform mat4 uHand;
#endif
#ifdef FACE
in vec4 aFx, aFy, aFz; uniform vec4 uFace; uniform float uFaceS;
#endif
#ifdef SEE
out vec3 vE;
#endif
#include <skinning_pars_vertex>
out vec3 vW, vN; out vec2 vUv; out vec4 vTint; flat out vec4 vMat;
#if defined(WOUND) || defined(KIT)
out vec3 vRest;
#endif
#ifdef KIT
out vec3 vRn;
#endif
void main() {
#if defined(WOUND) || defined(KIT)
  vRest = position;
#endif
#ifdef KIT
  vRn = aN.xyz;
#endif
  vec3 transformed = position, objectNormal = aN.xyz;
#ifdef FACE
  { vec3 mv = vec3(dot(aFx, uFace), dot(aFy, uFace), dot(aFz, uFace)); transformed += mv * uFaceS; objectNormal = normalize(objectNormal + vec3(0., mv.y * -.35, 0.)); } // what the face does
#endif
#ifdef USE_SKINNING
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
#endif
#ifdef USE_INSTANCING
  transformed = (instanceMatrix * vec4(transformed, 1.)).xyz; objectNormal = mat3(instanceMatrix) * objectNormal;
#endif
  vec4 w = modelMatrix * vec4(transformed, 1.); vW = w.xyz; vN = mat3(modelMatrix) * objectNormal; vUv = uv;
#ifdef PICTURE
  vTint = vec4(1., 1., 1., 1. - clamp(aN.w, 0., 1.)); // how much of the room this point sees (tools/shade.mjs)
#ifdef VMETAL
  vMat = aMat;
#else
  #ifdef METAL
  vMat = vec4(0., 0., 255., 0.);
#else
  vMat = vec4(0.);
#endif
#endif
#else
  vTint = vec4(aTint.rgb * aTint.rgb, aTint.a); vMat = aMat;
#endif
#ifdef ROOM
  vLm = aLm; vec3 pt = clamp((w.xzy - uBox0.xyz) * vec3(uBox0.w, uBox1.xy), 0., 1.); vPr = vec3(uBox2.xy + pt.xy * uBox2.zw, pt.z);
#endif
#ifdef HELD
#ifdef SEE
  vE = (viewMatrix * w).xyz;
#endif
  gl_Position = uHand * viewMatrix * w; gl_Position.z = (gl_Position.z + gl_Position.w) * .06 - gl_Position.w;
#else
  gl_Position = projectionMatrix * viewMatrix * w;
#endif
}`;
// The lamps of the men who cut the power (torch.js): the same shape of light as yours, and what stands in it.
export const TORCH = /* glsl */ `
#define TW .46
#define TWC .8961
uniform int uTn; uniform vec4 uTp[2], uTb[2], uTr[2]; uniform vec3 uTd[2], uTq[2]; uniform vec2 uTy[2]; uniform mat4 uTm[2]; uniform sampler2DShadow uTs; uniform vec2 uTt;
float tcone(float c) { float r = acos(clamp(c, -1., 1.)) / TW; return exp(-r * r * 10.) * (.94 + .06 * sin(r * 21.)) * smoothstep(1., .8, r) + smoothstep(1., .75, r) * (.06 + .04 * smoothstep(.35, .95, r)); }
float tlit(int i, vec3 p, vec2 e) { vec4 q = uTm[i] * vec4(p, 1.); if (q.w <= .02) return 0.; vec3 s = q.xyz / q.w * .5 + .5; if (s.x < .004 || s.y < .004 || s.x > .996 || s.y > .996) return 0.; s.xy = clamp(s.xy + e, .003, .997); s.z -= .0005; return texture(uTs, vec3((s.x + float(i)) * .5, s.y, s.z)); }
float tshade(int i, vec3 w, vec3 n) { w += n * (.008 + .011 * distance(w, uTp[i].xyz)); float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; vec2 e = vec2(cos(a), sin(a)) * uTt.x * 1.7, f = vec2(-e.y, e.x) * .6; return .25 * (tlit(i, w, e) + tlit(i, w, -e) + tlit(i, w, f) + tlit(i, w, -f)); }
`;
export const LIGHT = TORCH + /* glsl */ `
struct Spot { vec3 p, d, c; vec4 k; };
uniform vec3 uSpP, uSpD, uSpC; uniform vec4 uSpK; uniform mat4 uSpM; uniform sampler2DShadow uShadow; uniform float uShT;
uniform vec3 uVp[3], uVn[3], uVc[3]; uniform vec3 uFlP, uFlC; uniform int uCn; uniform vec4 uCp[4], uCb[4]; uniform float uTime, uNvg, uInf; uniform vec3 uAmb;
float cone(float c) { float r = acos(clamp(c, -1., 1.)) / uSpK.x; float hot = exp(-r * r * uSpK.z), spill = smoothstep(1., .9, r) * (.075 + .05 * smoothstep(.35, .95, r)); return hot * (.94 + .06 * sin(r * 21.)) * smoothstep(1., .8, r) + spill; }
float shade(vec3 w, vec3 n) { vec4 q = uSpM * vec4(w + n * (.006 + .0075 * distance(w, uSpP)), 1.); vec3 s = q.xyz / q.w * .5 + .5; if (q.w <= 0. || s.z > 1.) return 1.; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; vec2 e = vec2(cos(a), sin(a)) * uShT * 1.6; s.z -= .0004; float r = texture(uShadow, s + vec3(e, 0.)) + texture(uShadow, s - vec3(e, 0.)) + texture(uShadow, s + vec3(-e.y, e.x, 0.) * .6) + texture(uShadow, s - vec3(-e.y, e.x, 0.) * .6); return r * .25; }
float ggx(vec3 n, vec3 v, vec3 l, float a, float nl) { vec3 h = normalize(v + l); float nh = max(dot(n, h), 0.), nv = max(dot(n, v), 1e-3), lh = max(dot(l, h), .05), a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (12.566 * d * d) / max(lh * lh * (a + .5), .02) * nl; }
`;
// The weather in a surface: lightning through the windows, mist, wet ground.
const SKYFX = /* glsl */ `
uniform vec3 uBolt, uBoD; uniform int uBn; uniform vec4 uBwA[6], uBwB[6], uBwR[6], uLa[4], uFoot; uniform vec3 uLc[4]; uniform float uFogA; uniform int uLn, uMn_; uniform vec4 uMwA[6], uMwB[6]; uniform vec3 uMwC[6];
bool open_(vec3 p) { return p.x < -.05 || p.x > uFoot.x + .05 || p.z < -.05 || p.z > uFoot.y + .05 || p.y > uFoot.z; }
// Out there the whole sky lights up. Inside it comes through the windows: their shape on the floor and the walls, and a glow around them.
float flash_(vec3 p, vec3 n) {
  vec3 a_ = p + n * .2; float out_ = smoothstep(0., .1, max(max(max(-a_.x, a_.x - uFoot.x), max(-a_.z, a_.z - uFoot.y)), a_.y - uFoot.z + .05)), sky_ = max(dot(n, uBoD), 0.) * .7 + .36 * (n.y * .4 + .6); if (out_ >= 1.) return sky_; float s = 0.;
  for (int i = 0; i < uBn; i++) { vec4 A = uBwA[i], B = uBwB[i], R = uBwR[i]; if (p.x < R.x || p.x > R.y || p.z < R.z || p.z > R.w || abs(p.y - (B.x + B.y) * .5) > 2.1) continue; bool ax = A.x > .5; float d = ((ax ? p.x : p.z) - A.y) * -B.w; if (d < -.12) continue; d = max(d, .02); float ld = (ax ? uBoD.x : uBoD.z) * B.w;
    if (ld > .1 && B.z > .5) { float t = d / ld, e = .015 + t * .03; vec3 h = p + uBoD * t; float q = ax ? h.z : h.x; s += smoothstep(A.z - e, A.z + e, q) * smoothstep(A.w + e, A.w - e, q) * smoothstep(B.x - e, B.x + e, h.y) * smoothstep(B.y + e, B.y - e, h.y) * max(dot(n, uBoD), 0.) * 2.4 * smoothstep(.05, .3, d); }
    vec3 c = vec3(ax ? A.y : (A.z + A.w) * .5, (B.x + B.y) * .5, ax ? (A.z + A.w) * .5 : A.y), l = c - p; float d2 = dot(l, l), a = (A.w - A.z) * (B.y - B.x); l *= inversesqrt(d2); s += B.z * a * (max(dot(n, l), 0.) * .8 + .2) * (.25 + .75 * clamp(d / sqrt(d2) * 1.4, 0., 1.)) / (d2 * 1.5 + a) * (1.1 + .7 * max(ld, 0.)) * (.25 + .75 * smoothstep(.02, .5, d)); } return mix(s, sky_, out_); }
// How far a look goes through the open air: the way through the house does not count.
vec2 airway(vec3 p) { vec3 d = p - cameraPosition; float L = length(d); vec3 v = 1. / (d / L + 1e-5), q0 = (vec3(-.2, -3., -.2) - cameraPosition) * v, q1 = (vec3(uFoot.x + .2, uFoot.z, uFoot.y + .2) - cameraPosition) * v, lo = min(q0, q1), hi = max(q0, q1); float a = max(max(max(lo.x, lo.y), lo.z), 0.), b = min(min(min(hi.x, hi.y), hi.z), L); return vec2(L - max(b - a, 0.), L); }
// Lamps glow in mist and rain.
vec3 halo_(vec3 p, float L) { vec3 d = normalize(p - cameraPosition), s = vec3(0.); for (int i = 0; i < uLn; i++) { if (uLa[i].w <= 0.) continue; vec3 q = cameraPosition - uLa[i].xyz; float b = dot(q, d), h = sqrt(max(dot(q, q) - b * b, 0.) + .012); s += uLc[i] * uLa[i].w * (atan((L + b) / h) - atan(b / h)) / h; } return s; }
float w2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(w2(i), w2(i + vec2(1., 0.)), f.x), mix(w2(i + vec2(0., 1.)), w2(i + vec2(1.)), f.x), f.y); }
// Rings where drops land.
vec2 rings(vec2 p) { vec2 o = vec2(0.); for (int k = 0; k < 2; k++) { float S = k == 0 ? .21 : .33; vec2 i = floor(p / S), f = fract(p / S) - .5; float r = w2(i + float(k) * 17.), t = fract(uTime * (1.1 + r * .7) + r * 9.), n = floor(uTime * (1.1 + r * .7) + r * 9.); vec2 c = (vec2(w2(i + n * 3.1), w2(i.yx + n * 5.7)) - .5) * .5, q = f - c; float d = length(q) * S, R = t * .085; o += q / max(length(q), 1e-3) * sin((d - R) * 260.) * exp(-abs(d - R) * 130.) * (1. - t) * (1. - t); } return o; }
`;
export const FRAG = /* glsl */ `
#ifdef PICTURE
uniform sampler2D uCol, uNor; uniform vec3 uTone, uCloth; uniform float uRough;
#ifdef PAINT
uniform vec4 uPaint;
#endif
#else
uniform sampler2DArray uCol, uNor;
#endif
in vec3 vW, vN; in vec2 vUv; in vec4 vTint; flat in vec4 vMat;
#ifdef SEE
in vec3 vE; uniform vec4 uSee; // the open end of a scope: what lies behind it inside the gun is left out
#endif
#ifdef ROOM
in vec2 vLm; in vec3 vPr; uniform sampler2D uLight; uniform sampler3D uAir; uniform vec3 uAirS;
#else
uniform vec3 uSH[4];
#endif
#if defined(WOUND) || defined(KIT)
in vec3 vRest;
#endif
#ifdef KIT
in vec3 vRn; uniform mediump sampler2DArray uPat; uniform vec4 uKit[6], uKitF, uKitG, uBand;
// One dot that glows on each shoulder, on the outer side a little behind the middle, so it is seen from all round; never smaller than the screen can show. x: the dot, y: its shine on the cloth beside it.
vec2 strip() { if (uBand.w < 1e-4) return vec2(0.); vec3 q = vec3(abs(vRest.x) - uBand.w, vRest.y - uKitG.z, vRest.z - .012); float l = length(q), f = length(vec2(length(dFdx(vRest)), length(dFdy(vRest)))) * .7, w = clamp(f * 1.7, .0135, .05), a = acos(clamp(dot(q / max(l, 1e-4), vec3(.62, .68, -.391)), -1., 1.)) * l; return vec2(1. - smoothstep(w - f * .5 - .001, w + f * .5 + .001, a), exp(-a * a * 900.)) * step(l, .17) * (vUv.x > .5 && vUv.y > .5 ? 0. : 1.); }
// The camouflage at this point of the cloth, worked out in space so it runs on over every seam. o: another piece of the pattern, so a pouch shows on a shirt.
vec3 camo(float o) { vec3 n = abs(vRn), p = vRest / .62 + o * vec3(.37, .21, .43); n *= n; n *= n; n *= n; n /= n.x + n.y + n.z; vec2 s = step(0., vRn.xz) * vec2(.31, .47); vec3 c = texture(uPat, vec3(p.z + s.x, -p.y, 0.)).rgb * n.x + texture(uPat, vec3(p.x, p.z, 0.)).rgb * n.y + texture(uPat, vec3(p.x + s.y, -p.y, 0.)).rgb * n.z; return mix(vec3(dot(c, vec3(.3, .55, .15))), c, .86) * .78; } // a little duller and darker than the swatch, or it glares in the sun
#ifndef HELD
// What your own team wears. The pictures hold grey cloth, leather and plastic, the colours come from here: src/gear.js. uKitF: height and depth of the eyes, where the gloves begin, what covers the face; uKitG: top of the collar, the badge, the shoulders, how far in front the wrists are.
// Everything past the wrist; the thumb lies farther in than the wrist does, but in front of it.
float gloved() { float x = abs(vRest.x) - uKitF.z + .042; return clamp(max(x, min(x + .07, vRest.z - uKitG.w - .03)) * 140., 0., 1.); }
void wear(inout vec3 al, inout float ro) {
  vec2 u = vUv; float gear = u.x > .5 && u.y > .5 && !(u.x > .75 && u.y < .75) ? 1. : 0.; vec3 cam = camo(gear), G = al * 3.133; float fine = clamp(log2(max(length(dFdx(vRest)), length(dFdy(vRest))) * 1400.), 0., 6.);
  if (u.x > .5) { vec4 k; if (u.y < .5) k = vec4(0., 0., 0., 1.); else if (u.y < .75) { if (u.x < .75 && u.y > .625) return; k = u.x < .75 ? uKit[5] : uKit[3]; } else if (u.y < .875) return; else if (u.x < .75) k = uKit[0]; else if (u.x < .875) k = uKit[4]; else if (u.y > .907) k = uKit[1]; else if (u.x > .971) { vec2 q = clamp((u - vec2(.97266, .87695)) / vec2(.02539, .02734), .02, .98); al = textureLod(uPat, vec3((q + vec2(mod(uKitG.y, 4.), floor(uKitG.y / 4.))) * .25, 1.), fine * .8).rgb; ro = .8; return; } else return; al = min(G * mix(k.rgb, cam, k.w), .92); return; }
  float g = gloved(); if (u.y > .5 && g > 0.) { float w = (.84 + .16 * sin(vRest.x * 2600.) * sin((vRest.y + vRest.z) * 2600.)), c = abs(abs(vRest.x) - uKitF.z + .022); w = mix(w, .84, smoothstep(.5, 2.5, fine)) * mix(.34, 1., smoothstep(.008, .0105, c)); al = mix(al, min(dot(G, vec3(.3, .55, .15)), 1.35) * uKit[2].rgb * w, g); ro = .85; return; } // knitted, with a dark strap round the wrist
  if (uKitF.w < .5 || (u.y > .5 && vRest.y < uKitG.x)) return; vec2 e = vec2(vRest.x, vRest.y - uKitF.x); bool front = vRest.z > uKitF.y - .05;
  if (uKitF.w > 2.5) { float m = smoothstep(-.35, .5, sin(e.x * 41. + e.y * 62. + 2.2 * sin(e.y * 33. + e.x * 17.))) * .5 + .38; al = mix(al, cam * .55 + al * .12, m); ro = .74; return; } // face paint, in the colours of the uniform
  float h = front ? clamp((1. - length(vec2(e.x / .064, (e.y + .002) / .0205))) * 9., 0., 1.) : 0., r = .75 + .25 * sin(u.x * 6430.) * sin(u.y * 5800.); vec3 k = vec3(.0072, .0072, .0084) * mix(r, .8, smoothstep(1., 3., fine)); if (uKitF.w > 1.5 && front) { vec2 q = vec2(e.x, -e.y) / .26 + vec2(.5, .39); if (all(greaterThan(q, vec2(.02))) && all(lessThan(q, vec2(.98)))) k = mix(k, vec3(.42, .4, .35) * (.7 + .3 * r), textureLod(uPat, vec3(q.x * .5, q.y * .5 + .5, 1.), fine).r * .9); } al = mix(k, al, h); ro = mix(.95, ro, h);
}
#endif
#endif
#ifdef WOUND
uniform vec4 uWa[8], uWd[8]; uniform int uWn;
float rag(vec3 p) { return sin(p.x + 1.7 * sin(p.y * 1.3 + p.z)) * sin(p.y * 1.1 + 1.3 * sin(p.z * 1.7 - p.x)) * sin(p.z * 1.2 + p.y * .6); }
#endif
uniform vec3 uGlow; uniform float uDim, uOff, uDay, uCut; uniform vec4 uFog, uPlot;
#ifdef ROOM
uniform vec4 uMa[6]; uniform vec3 uMb[6]; uniform int uMn;
// People stand in the way of the light: a soft shadow away from where most of it comes from, and a dark spot where they touch the floor.
vec2 crowd(vec3 p, vec3 L) { vec2 s = vec2(1.); for (int i = 0; i < uMn; i++) { vec3 a = uMa[i].xyz - p, b = uMb[i]; float R = uMa[i].w, bb = dot(b, b), ab = dot(a, b), bl = dot(b, L), t = clamp((dot(a, L) * bl - ab) / max(bb - bl * bl, 1e-3), 0., 1.); vec3 c = a + b * t; float z = dot(c, L); if (z > 0.) s.x *= 1. - smoothstep(R * 1.25 + z * .3, R * .55 - z * .02, length(c - L * z)) / (1. + z * z * .035); c = a + b * clamp(-ab / bb, 0., 1.); float d = max(length(c) - R * .7, 0.); s.y *= 1. - .55 * exp(-d * d * 26.); } return s; }
#endif
${LIGHT}${WET}${SKYFX}
layout(location = 0) out vec4 o;
#ifdef ROOM
vec3 air(float k) { return texture(uAir, vec3(vPr.xy, (k * uAirS.x + .5 + vPr.z * (uAirS.x - 1.)) / (uAirS.x * 4.))).rgb; }
#endif
// Light from one side, on a face turned away from it. Where one colour would drop below nothing before the others, all of them follow the brightness, or a low sun leaves blue and violet rims.
vec3 round3(vec3 a, vec3 r) { vec3 q = r / max(a, vec3(1e-6)), L = vec3(.3, .55, .15); float m = min(q.x, min(q.y, q.z)); return mix(a * max(dot(r, L) / max(dot(a, L), 1e-6), uDim), max(r, a * uDim), smoothstep(uDim, uDim + .4, m)); }
void main() {
#ifndef HELD
  float edge = 1.; if (uCut < 9e3) { if (vW.y > uCut) discard; if (any(lessThan(vW.xz, uPlot.xy)) || any(greaterThan(vW.xz, uPlot.zw))) discard; vec2 e = max(-vW.xz, vW.xz - uFoot.xy); edge = 1. - smoothstep(.4, 3.4, max(e.x, e.y)); }
#endif
#ifdef SEE
  if (uSee.w > 0. && vE.z < uSee.z + .0085 && distance(vE.xy * (uSee.z / vE.z), uSee.xy) < uSee.w) discard;
#endif
#ifdef PICTURE
  vec4 c = texture(uCol, vUv); vec3 al = c.rgb * uTone;
#ifdef SKINTONE
  if (vUv.x > .5 && (vUv.y < .5 || (vUv.x > .75 && vUv.y > .875))) al *= uCloth;
  #ifdef KIT
  float T_ = c.a; vec3 a1 = c.rgb; wear(a1, T_); c.a = T_; al = a1 * mix(uTone, vec3(1.), smoothstep(.12, .5, dot(a1, vec3(.3, .55, .15)))); // bright cloth needs no help to be seen
  if (vUv.x < .5 && uKitF.w < .5 && !(vUv.y > .5 && gloved() > 0.)) { float L = dot(al, vec3(.3, .55, .15)); al = mix(vec3(L), al, .9) * mix(.96, .66, smoothstep(.06, .42, L)); }
  #else
  if (vUv.x < .5) { float L = dot(al, vec3(.3, .55, .15)); al = mix(vec3(L), al, .9) * mix(.96, .66, smoothstep(.06, .42, L)); } // the pictures of the skin are lighter than skin is
  #endif
#endif
  float ro = clamp(c.a * uRough, .08, 1.), me = vMat.z / 255.; vec2 nn = texture(uNor, vUv).ra * 2. - 1.; float ao = vTint.a;
  #ifdef PAINT
  { float L = dot(al, vec3(.3, .55, .15)), k = uPaint.a * smoothstep(.0165, .0205, L) * (1. - smoothstep(.07, .16, L)); al = mix(al, uPaint.rgb * clamp(L / .029, .35, 1.9), k); me *= 1. - .75 * k; } // paint goes on the dark metal; rubber and worn edges stay
  #endif
  #ifdef CUT
  if (vUv.x > .625 && vUv.x < .875 && vUv.y > .75 && vUv.y < .875) { if (c.a < .16) discard; vec3 sk = textureLod(uCol, vec2(.389, .251), 5.).rgb * .62; al = mix(sk, max(al, sk * .05), smoothstep(.1, vUv.x < .75 ? .95 : .7, c.a)); } else { vec2 q = vUv * 1500.; float h = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5), w = fwidth(q.x) + fwidth(q.y); if (c.a < mix(.18 + .6 * h, .5, smoothstep(.8, 2.4, w))) discard; } // a ragged hairline from near; brows and lashes fade into the skin
  ro = .62;
  #endif
  #ifdef WOUND
  for (int i = 0; i < uWn; i++) { vec3 q = vRest - uWa[i].xyz, D = uWd[i].xyz; q -= D * clamp(dot(q, D) / dot(D, D), 0., 1.); if (q.y < 0.) q.y *= .55; float s = uWd[i].w, R = uWa[i].w, d = length(q) / R + rag(vRest * 95. + s) * .22 + rag(vRest * 38. - s) * .3, k = smoothstep(1.05, .7, d); if (k > 0.) { al = mix(al, mix(vec3(.125, .0035, .003), vec3(.045, .0014, .001), smoothstep(.75, .1, d)), k * .94); ro = mix(ro, .52, k * .85); } } // blood soaking through, wet and darker towards the middle
  #endif
#else
  vec3 tu = vec3(vUv, vMat.x); vec4 c = texture(uCol, tu); vec3 al = c.rgb; if (vMat.w > 1.5 && vMat.w < 2.5) al = mix(vec3(dot(al, vec3(.3, .55, .15))), al, .5) * 1.9; al *= vTint.rgb; float ro = clamp(c.a * vMat.y / 127., .06, 1.), me = vMat.z / 255.; vec2 nn = texture(uNor, tu).ra * 2. - 1.; float ao = vTint.a; if (vMat.w > 4.5 && vMat.w < 40.) { al = mix(al, vec3(.012, .015, .02), uOff); ro = mix(ro, .12, uOff); } // windows of other homes, lit at night, are dark glass by day
#ifdef KIT
  if (abs(vMat.x - 24.) < .5) { al = camo(0.) * (.72 + .28 * dot(c.rgb, vec3(.6, 1.1, .3))); nn *= .35; ro = .85; } else if (abs(vMat.x - uKitG.x) < .5) al = camo(0.) * clamp(dot(c.rgb, vec3(.3, .55, .15)) * uKitG.y * dot(vTint.rgb, vec3(3.1)), 0., 2.2); else if (abs(vMat.x - uKitG.z) < .5) { vec3 m = textureLod(uCol, tu, 7.).rgb, k = uKit[2].rgb; al = mix(m, c.rgb, .22) * vTint.rgb; al = dot(al, vec3(.3, .55, .15)) * k * 46. / (1. + 4. * dot(k, vec3(.3, .55, .15))); nn *= .3; ro = max(ro, .62); } // your own sleeves and gloves
#endif
#endif
  vec3 V = normalize(cameraPosition - vW), g = normalize(vN); if (!gl_FrontFacing) {
    g = -g;
#ifdef WOUND
#ifdef KIT
    al *= .25;
#endif
    ao *= .35; // the inside of a collar or a sleeve
#elif defined(HELD) && defined(KIT)
    al *= .05; ro = 1.; // the inside of your own cuffs
#endif
  }
  vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 px = cross(dy, g), py = cross(g, dx), T = px * ux.x + py * uy.x, Bt = px * ux.y + py * uy.y; float m = max(dot(T, T), dot(Bt, Bt)); vec3 N = g;
  if (m > 0.) { float s = inversesqrt(m); N = normalize(T * s * nn.x - Bt * s * nn.y + g * sqrt(max(.05, 1. - dot(nn, nn)))); }
#if !defined(HELD) && !defined(MOVES)
  float wt = 0.; vec3 g0 = g; if (uWet > 0. && g.y > .35 && open_(vW)) { wt = wetAt(vW + g * .02) * smoothstep(.35, .75, g.y); if (wt > 0.) { float fl = smoothstep(.95, .995, g.y), pu = smoothstep(.5, .66, wn(vW.xz * .62) * .7 + wn(vW.xz * 2.1) * .3 + (1. - c.a) * .06) * fl, mx = max(al.r, max(al.g, al.b)), so = smoothstep(.3, .55, (mx - min(al.r, min(al.g, al.b))) / max(mx, 1e-4)); pu *= 1. - so; ro = mix(ro, mix(mix(clamp(ro * .52, .16, .5), clamp(ro * .85, .42, .8), so), .045, pu), wt); al *= mix(1., mix(.62 - .14 * uDay, .4 - .1 * uDay, pu), wt); N = normalize(mix(N, g, wt * mix(.25, .97, pu))); if (pu > .01 && distance(cameraPosition, vW) < 14.) { vec2 q = rings(vW.xz) * pu * wt * .3 * uWet; N = normalize(N + vec3(q.x, 0., q.y)); } } }
  else if (uWet > 0. && g.y > -.2 && open_(vW + g * .1)) { float w = openTo(vW + g * .22, .3) * (.55 + .45 * wn(vec2((vW.x + vW.z) * 5., vW.y * .7))); ro = mix(ro, clamp(ro * .5, .1, .5), w * .85); al *= 1. - .3 * w; } // walls and cars that the rain reaches
#endif
#ifdef ROOM
  vec3 a0 = air(0.), ax = air(1.), ay = air(2.), az = air(3.);
#else
  vec3 a0 = uSH[0], ax = uSH[1], ay = uSH[2], az = uSH[3];
#endif
  vec3 sh = round3(a0, a0 + 2. * (ax * N.x + ay * N.y + az * N.z)), irr = sh * ao;
#ifdef SKINTONE
  irr = sh * pow(vec3(max(ao, .02)), vec3(.9, 1.12, 1.2)); // light that finds its way into a fold comes out redder
#endif
#ifdef ROOM
  if (vLm.y < .9999) { vec3 sg = round3(a0, a0 + 2. * (ax * g.x + ay * g.y + az * g.z)); irr = texture(uLight, vLm).rgb * clamp(dot(sh, vec3(.4)) / max(dot(sg, vec3(.4)), 1e-5), .45, 1.7); }
#endif
  { vec3 nx = dFdx(N), ny = dFdy(N); float r4 = ro * ro; r4 *= r4; ro = sqrt(sqrt(min(1., r4 + min(.18, .5 * (dot(nx, nx) + dot(ny, ny)))))); } // a curve smaller than a pixel shines softly instead of sparkling
  vec3 F0 = mix(vec3(.04), al, me), df = al * (1. - me); float nv = max(dot(N, V), 1e-3), a = ro * ro; vec3 R = reflect(-V, N), F = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - nv, 5.);
  vec3 lum = vec3(.3, .55, .15), Ld = vec3(dot(ax, lum), dot(ay, lum), dot(az, lum)); float ll = length(Ld), l0 = max(dot(a0, lum), 1e-6), dirn = clamp(ll / l0 * 1.6, 0., 1.);
#ifdef ROOM
  if (uMn > 0 && ll > 1e-6) { vec2 q = crowd(vW + g * .01, Ld / ll); irr *= mix(1., q.x, dirn * .8) * q.y; }
#endif
#if defined(WOUND) || defined(KIT)
  float inf = uInf * 2.2; // people stand out
#else
  float inf = uInf;
#endif
  if (uInf > 0.) irr += inf * ao * (.3 + .7 * max(N.y, 0.) + .4 * max(dot(N, vec3(.64, 0., -.77)), 0.)) * mix(.34, 1., smoothstep(0., 1.1, vW.y - uCut + 1.32)); // the replay from above at night: what the goggles still see with every lamp out, more of it on what stands higher
  vec3 col = df * irr, sp = max(a0 + 3. * (ax * R.x + ay * R.y + az * R.z) * (1. - ro * .5), a0 * .08) * F * mix(1., ao, .8) * (1. - .5 * a);
  if (ll > 1e-6) { vec3 L = Ld / ll; sp += F0 * a0 * dirn * 9. * ggx(N, V, L, max(a, .05 + .3 * uDay), max(dot(N, L), 0.)); }
#ifdef HELD
  col += df * (uVc[0] + uVc[1] + uVc[2]) * (.05 + .05 * max(N.y, 0.)); // light coming back from the room
#endif
  // gun light or night-vision lamp
  if (uSpC.x + uSpC.y > 0.) {
    vec3 l = uSpP - vW; float d2 = dot(l, l), d = sqrt(d2); l /= d; float cc = dot(-l, uSpD);
#ifdef HELD
    cc = -1.; // the lamp sits on this gun and shines forward
#endif
    if (cc > uSpK.y) { float nl = max(dot(N, l), 0.); if (nl > 0.) { float s = cone(cc) / (d2 + .02);
#ifndef HELD
      s *= shade(vW, g);
#endif
      vec3 e = uSpC * s; col += df * e * nl; sp += e * F0 * ggx(N, V, l, max(a, .02), nl) * 3.14; } }
    for (int i = 0; i < 3; i++) { vec3 q = uVp[i] - vW; float e2 = dot(q, q); q *= inversesqrt(e2); float f = (max(dot(N, q), 0.) * .75 + .25) * max(dot(-q, uVn[i]) * .8 + .2, 0.) / (e2 + .45); col += (df + F0 * .3) * uVc[i] * f * ao; }
  }
#ifndef HELD
  if (uBolt.x > 0.) { float s = flash_(vW, normalize(N * .5 + g)); col += df * uBolt * s * ao; sp += uBolt * F * s * .4; }
#if !defined(MOVES)
  if (wt > 0.) { float q = .75 * wt * (1. - uDay); sp *= 1. - wt * (.4 + .22 * uDay); sp = mix(sp, vec3(dot(sp, lum)) * vec3(1.02, 1., .98), q); col = mix(col, vec3(dot(col, lum)) * vec3(1.06, 1., .94), q * .5); for (int i = 0; i < uMn_; i++) { vec4 A = uMwA[i], B = uMwB[i]; bool ax = A.x > .5; float d = (ax ? vW.x : vW.z) - A.y, v = ax ? R.x : R.z; if (d * B.w <= 0. || v * d >= 0.) continue; float t = -d / v, e = .015 + ro * t * .55, f = e * 1.7; vec3 h = vW + R * t; float q = ax ? h.z : h.x; sp += uMwC[i] * F * wt * smoothstep(A.z - e, A.z + e, q) * smoothstep(A.w + e, A.w - e, q) * smoothstep(B.x - f, B.x + f, h.y) * smoothstep(B.y + f, B.y - f, h.y); } // lit windows in the wet ground
    for (int i = 0; i < uLn; i++) { if (uLa[i].w <= 0.) continue; vec3 l = uLa[i].xyz - vW; float d2 = dot(l, l); l *= inversesqrt(d2); sp += uLc[i] * uLa[i].w / (d2 + .3) * F0 * ggx(N, V, l, max(a, .012), max(dot(N, l), 0.)) * 3.14 * wt; } }
#endif
#endif
  // chem lights: small, green, and only inside their own room
  for (int i = 0; i < uCn; i++) { vec4 q = uCp[i], b = uCb[i]; vec3 l = q.xyz - vW; float d2 = dot(l, l); if (d2 > 14. || vW.x < b.x || vW.x > b.y || vW.z < b.z || vW.z > b.w) continue; l *= inversesqrt(d2); col += df * vec3(.16, 1., .2) * q.w * (max(dot(N, l), 0.) * .8 + .2) / (d2 + .05) * smoothstep(14., 5., d2); }
  // torches of the other side: the same lamp as yours, with real shadows and a little light coming back from where it lands
  for (int i = 0; i < uTn; i++) { vec3 l = uTp[i].xyz - vW; float d2 = dot(l, l); if (d2 > 144.) continue; float d = sqrt(d2); l /= d; float cc = dot(-l, uTd[i]);
    if (cc > TWC) { float nl = max(dot(N, l), 0.); if (nl > 0.) { float s = uTp[i].w * tcone(cc) / (d2 + .06) * smoothstep(144., 70., d2) * tshade(i, vW, g); vec3 e = vec3(1., .95, .85) * s; col += df * e * nl; sp += e * F0 * ggx(N, V, l, max(a, .02), nl) * 3.14; } }
    vec3 q = uTb[i].xyz - vW; float e2 = dot(q, q); if (uTb[i].w > 0. && e2 < 30. && vW.x > uTr[i].x && vW.x < uTr[i].y && vW.z > uTr[i].z && vW.z < uTr[i].w && vW.y > uTy[i].x && vW.y < uTy[i].y) { q *= inversesqrt(e2 + 1e-4); col += df * vec3(1., .93, .82) * uTb[i].w * (max(dot(N, q), 0.) * .75 + .25) * (max(dot(-q, uTq[i]), 0.) * .86 + .14) / (e2 + .45) * smoothstep(30., 9., e2) * ao; } }
  if (uFlC.x > 0.) { vec3 l = uFlP - vW; float d2 = dot(l, l); l *= inversesqrt(d2); float nl = max(dot(N, l), 0.), k = 1. / (d2 + .15) * smoothstep(9., 3., sqrt(d2)); col += df * uFlC * (nl * .85 + .15) * k; sp += uFlC * k * F0 * ggx(N, V, l, max(a, .04), nl) * 3.14; }
#ifndef ROOM
  sp *= .35 + .65 * nv;
#if defined(PICTURE) && !defined(HELD)
  if (uCut < 9e3) col += (df + .014) * (.4 + .6 * max(N.y, 0.)) * mix(.06, .42, uDay); // seen from above, people must not melt into the floor
  if (uInf > 0.) col += uInf * (df + .3) * (.25 + .75 * max(N.y, 0.) + .3 * max(dot(N, vec3(.64, 0., -.77)), 0.)) * ao;
  if (uCut < 9e3) sp *= .22; // from high above, small shiny things would only sparkle
#endif
#endif
#ifdef SKINTONE
  col += df * vec3(.30, .09, .05) * sh * .13;
#endif
  col += sp;
#ifdef KIT
  float gb = 0.; { vec2 s = strip(); gb = s.x; float k = mix(.13, .8, uDay); col = mix(col + uBand.rgb * s.y * k * .025, uBand.rgb * k + k * .06, s.x); }
#endif
#ifdef LIT
  col += LIT == 1 ? c.rgb * (max(c.g - c.r - .008, 0.) * 2.6) + max(c.g - c.r - .008, 0.) * vec3(.05, .2, .16) : vec3(1., .62, .26) * smoothstep(.3, .5, c.r) * smoothstep(.04, .12, c.r - c.b) * step(c.b, .52) * .16; // the code on a screen, the dial of a radio
#endif
#ifndef PICTURE
#ifdef SCREEN
  if (vMat.w > 2.5) { vec2 s = vec2(vW.x + vW.z, vW.y); float t = floor(uTime * .45) * 7.3, f = .75 + .25 * sin(uTime * 9.) * sin(uTime * 23.); vec3 a = .5 + .5 * sin(vec3(0., 1.4, 2.6) + s.x * 3.1 + t + sin(s.y * 5. + t + uTime * .4) * 1.3), b = .5 + .5 * sin(vec3(2., .6, 1.) - s.y * 6. + t * 1.7 + sin(s.x * 7. - uTime * .3) * .9); vec3 tv = mix(a, b, .5); tv = tv * tv * tv * 2.2 + .03; if (uInf <= 0.) col += uGlow * tv * f * (.8 + .2 * step(.5, fract(s.y * 160.))); }
#else
  if (vMat.w > 2.5 && uInf <= 0.) { vec3 gt = vTint.rgb / max(max(vTint.r, vTint.g), max(vTint.b, 1e-3)); col += uGlow * (uGlow.r == uGlow.b ? gt : vec3(1.)) * vMat.w / 255. * (.55 + .45 * nv); } // white glow takes the colour of the thing
#endif
#endif
#ifndef HELD
  if (uFog.w > 0.) { vec2 L = airway(vW); if (L.x > .5) { float T = exp(-max(L.x - uFogA, 0.) * uFog.w); col = mix(uFog.rgb + uBolt * .2, col, T); if (uFogA < 10.) col += halo_(vW, L.y) * uFog.w * .085 * min(1., L.x * .2); } } // haze in the distance, and the glow of the lamps in it
#endif
#ifndef HELD
  col *= edge; if (uCut < 9e3 && uDay > .5 && open_(vW + normalize(vN) * .2)) col *= .3; // the sun on the walls outside would outshine the rooms
#endif
#ifdef HELD
  o = vec4(col, 2.); // extra.js knows by this what you hold
#elif defined(KIT)
  o = vec4(col, 1. + gb * 3.); // goggles let the colour of a strip through, see post.js
#elif defined(PICTURE)
  o = vec4(col, 1.);
#else
  o = vec4(col, 1. - smoothstep(.66, .16, ro) * smoothstep(.85, .97, g.y)); // how much a floor shines, for extra.js
#endif
}`;
export const DEPTH_FRAG = /* glsl */ `
#ifdef CUT
uniform sampler2D uCol; in vec2 vUv;
#endif
layout(location = 0) out vec4 o; void main() {
#ifdef CUT
  if (texture(uCol, vUv).a < .5) discard;
#endif
  o = vec4(1.); }`;
export const DEPTH_VERT = /* glsl */ `
#include <skinning_pars_vertex>
#ifdef CUT
out vec2 vUv;
#endif
void main() { vec3 transformed = position, objectNormal = vec3(0., 1., 0.);
#ifdef USE_SKINNING
  #include <skinbase_vertex>
  #include <skinning_vertex>
#endif
#ifdef CUT
  vUv = uv;
#endif
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.); }`;
export const GLASS_FRAG = /* glsl */ `
in vec3 vW, vN; in vec2 vUv; in vec4 vTint; flat in vec4 vMat; in vec2 vLm; in vec3 vPr; uniform sampler3D uAir; uniform vec3 uAirS;
${LIGHT}uniform float uWet, uDay, uCut; uniform vec4 uPlot; uniform vec3 uBolt; uniform vec4 uFoot, uFog;
// Rain on the outside of a pane: beads that sit, and drops that run down, stop and run on. xy: how it bends the view, z: how much water.
float w2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 beads(vec2 p) { vec3 r = vec3(0.); float px = max(length(dFdx(p)), length(dFdy(p))); for (int k = 0; k < 3; k++) { float S = k == 0 ? .0075 : k == 1 ? .0125 : .031, see = smoothstep(S * .5, S * .16, px); if (see <= 0.) continue; vec2 i = floor(p / S), f = fract(p / S) - .5; float a = w2(i + 11.), h = w2(i + 23.), t = w2(i.yx + 41.); vec2 c = (vec2(w2(i + float(k) * 7.), w2(i.yx + 3.)) - .5) * .5, q = f - c; q = vec2(q.x + q.y * (t - .5) * .8, q.y); q.x *= .85 + .5 * h; q.y *= q.y > 0. ? .7 + .35 * a : 1.05; q.x *= 1. + .5 * max(q.y, 0.) / .3 * a; float R = .13 + .2 * a, d = length(q) / R, m = smoothstep(1., .82, d) * step(k == 2 ? .72 : .4, h) * see; r = mix(r, vec3(q / R, 1.), m); }
  { vec2 S = vec2(.052, .62); float col = floor(p.x / S.x), v = .05 + .16 * w2(vec2(col, 5.)), t = uTime * v; t += .07 * sin(t * 21. + col); float y = p.y + t + w2(vec2(col, 1.)) * 3., row = floor(y / S.y), fy = fract(y / S.y) * S.y; if (w2(vec2(col, row)) > .42) { float x = (fract(p.x / S.x) - .5 - (w2(vec2(col, row + 9.)) - .5) * .5) * S.x + sin(p.y * 47. + col) * .0016, w = .0042 + .003 * w2(vec2(row, col)), e = length(vec2(x, (fy - .03) * .62)), m = smoothstep(w, w * .5, e), tr = smoothstep(w * .62, w * .2, abs(x)) * smoothstep(.034, .05, fy) * smoothstep(.52, .1, fy) * .45; r += vec3(x / w * (m + tr), (fy - .03) / w * m, m + tr); } }
  return vec3(r.xy, min(r.z, 1.)); }
layout(location = 0) out vec4 o;
vec3 air(float k) { return texture(uAir, vec3(vPr.xy, (k * uAirS.x + .5 + vPr.z * (uAirS.x - 1.)) / (uAirS.x * 4.))).rgb; }
void main() { if (uCut < 9e3 && (vW.y > uCut || any(lessThan(vW.xz, uPlot.xy)) || any(greaterThan(vW.xz, uPlot.zw)))) discard; vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float f = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N), c = max(air(0.) + 2.4 * (air(1.) * R.x + air(2.) * R.y + air(3.) * R.z), 0.) * f; float a = f * .6 + .05;
  if (uSpC.x + uSpC.y > 0.) { vec3 l = uSpP - vW; float d2 = dot(l, l); l *= inversesqrt(d2); float cc = dot(-l, uSpD); if (cc > uSpK.y) c += uSpC * cone(cc) / (d2 + .1) * (.004 + .05 * ggx(N, V, l, .02, max(dot(N, l), 0.))); }
  if (vMat.z > 0.) { a = .82; c += air(0.) * .5; } if (vMat.w > 0.) { a = .3 + .35 * vUv.y; c += air(0.) * (.22 + .5 * vUv.y); }
  if (uWet > 0. && distance(cameraPosition, vW) < 7. && (min(vW.x, uFoot.x - vW.x) < .3 || min(vW.z, uFoot.y - vW.z) < .3) && abs(vN.y) < .5) { vec2 p = vec2(abs(vN.x) > .5 ? vW.z : vW.x, vW.y); vec3 b = beads(p) * (1. - smoothstep(3.5, 7., distance(cameraPosition, vW))); vec3 sky = uFog.rgb + uBolt * .3, in_ = air(0.); float up = clamp(.5 - b.y * .5, 0., 1.); float e = min(length(b.xy), 1.), rim = smoothstep(.45, .95, e) * (.35 + .65 * up), spot = smoothstep(.62, .05, length(b.xy - vec2(.12, -.5))), pin = smoothstep(.2, .06, length(b.xy - vec2(-.28, .42))); c = mix(c, (sky * (.75 * spot + .12) + in_ * (.16 * spot + .5 * pin + .02)) * (1. - .55 * uDay), b.z); a = mix(a, .1 + .62 * rim + .2 * spot, b.z); }
  o = vec4(c, a); }`;
