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
#ifdef SEE
out vec3 vE;
#endif
#include <skinning_pars_vertex>
out vec3 vW, vN; out vec2 vUv; out vec4 vTint; flat out vec4 vMat;
#ifdef WOUND
out vec3 vRest;
#endif
void main() {
#ifdef WOUND
  vRest = position;
#endif
  vec3 transformed = position, objectNormal = aN.xyz;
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
  vTint = vec4(1.);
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
export const LIGHT = /* glsl */ `
struct Spot { vec3 p, d, c; vec4 k; };
uniform vec3 uSpP, uSpD, uSpC; uniform vec4 uSpK; uniform mat4 uSpM; uniform sampler2DShadow uShadow; uniform float uShT;
uniform vec3 uVp[3], uVn[3], uVc[3]; uniform vec3 uFlP, uFlC; uniform int uCn, uTn; uniform vec4 uCp[4], uCb[4], uTp[2], uTr[16]; uniform vec3 uTd[2]; uniform float uTime, uNvg; uniform vec3 uAmb;
float cone(float c) { float r = acos(clamp(c, -1., 1.)) / uSpK.x; float hot = exp(-r * r * uSpK.z), spill = smoothstep(1., .9, r) * (.075 + .05 * smoothstep(.35, .95, r)); return hot * (.94 + .06 * sin(r * 21.)) * smoothstep(1., .8, r) + spill; }
float shade(vec3 w, vec3 n) { vec4 q = uSpM * vec4(w + n * (.006 + .0075 * distance(w, uSpP)), 1.); vec3 s = q.xyz / q.w * .5 + .5; if (q.w <= 0. || s.z > 1.) return 1.; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832; vec2 e = vec2(cos(a), sin(a)) * uShT * 1.6; s.z -= .0004; float r = texture(uShadow, s + vec3(e, 0.)) + texture(uShadow, s - vec3(e, 0.)) + texture(uShadow, s + vec3(-e.y, e.x, 0.) * .6) + texture(uShadow, s - vec3(-e.y, e.x, 0.) * .6); return r * .25; }
float ggx(vec3 n, vec3 v, vec3 l, float a, float nl) { vec3 h = normalize(v + l); float nh = max(dot(n, h), 0.), nv = max(dot(n, v), 1e-3), lh = max(dot(l, h), .05), a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (12.566 * d * d) / max(lh * lh * (a + .5), .02) * nl; }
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
#ifdef WOUND
in vec3 vRest; uniform vec4 uWa[8], uWd[8]; uniform int uWn;
float rag(vec3 p) { return sin(p.x + 1.7 * sin(p.y * 1.3 + p.z)) * sin(p.y * 1.1 + 1.3 * sin(p.z * 1.7 - p.x)) * sin(p.z * 1.2 + p.y * .6); }
#endif
uniform vec3 uGlow; uniform float uDim, uOff, uDay; uniform vec4 uFog;
#ifdef ROOM
uniform vec4 uMa[6]; uniform vec3 uMb[6]; uniform int uMn;
// People stand in the way of the light: a soft shadow away from where most of it comes from, and a dark spot where they touch the floor.
vec2 crowd(vec3 p, vec3 L) { vec2 s = vec2(1.); for (int i = 0; i < uMn; i++) { vec3 a = uMa[i].xyz - p, b = uMb[i]; float R = uMa[i].w, bb = dot(b, b), ab = dot(a, b), bl = dot(b, L), t = clamp((dot(a, L) * bl - ab) / max(bb - bl * bl, 1e-3), 0., 1.); vec3 c = a + b * t; float z = dot(c, L); if (z > 0.) s.x *= 1. - smoothstep(R * 1.25 + z * .3, R * .55 - z * .02, length(c - L * z)) / (1. + z * z * .035); c = a + b * clamp(-ab / bb, 0., 1.); float d = max(length(c) - R * .7, 0.); s.y *= 1. - .55 * exp(-d * d * 26.); } return s; }
#endif
${LIGHT}
layout(location = 0) out vec4 o;
#ifdef ROOM
vec3 air(float k) { return texture(uAir, vec3(vPr.xy, (k * uAirS.x + .5 + vPr.z * (uAirS.x - 1.)) / (uAirS.x * 4.))).rgb; }
#endif
// Light from one side, on a face turned away from it. Where one colour would drop below nothing before the others, all of them follow the brightness, or a low sun leaves blue and violet rims.
vec3 round3(vec3 a, vec3 r) { vec3 q = r / max(a, vec3(1e-6)), L = vec3(.3, .55, .15); float m = min(q.x, min(q.y, q.z)); return mix(a * max(dot(r, L) / max(dot(a, L), 1e-6), uDim), max(r, a * uDim), smoothstep(uDim, uDim + .4, m)); }
void main() {
#ifdef SEE
  if (uSee.w > 0. && vE.z < uSee.z + .0085 && distance(vE.xy * (uSee.z / vE.z), uSee.xy) < uSee.w) discard;
#endif
#ifdef PICTURE
  vec4 c = texture(uCol, vUv); vec3 al = c.rgb * uTone;
#ifdef SKINTONE
  if (vUv.x > .5 && (vUv.y < .5 || (vUv.x > .75 && vUv.y > .875))) al *= uCloth;
#endif
  float ro = clamp(c.a * uRough, .08, 1.), me = vMat.z / 255.; vec2 nn = texture(uNor, vUv).ra * 2. - 1.; float ao = 1.;
  #ifdef PAINT
  { float L = dot(al, vec3(.3, .55, .15)), k = uPaint.a * smoothstep(.0165, .0205, L) * (1. - smoothstep(.07, .16, L)); al = mix(al, uPaint.rgb * clamp(L / .029, .35, 1.9), k); me *= 1. - .75 * k; } // paint goes on the dark metal; rubber and worn edges stay
  #endif
  #ifdef CUT
  if (c.a < .5) discard; ro = .62;
  #endif
  #ifdef WOUND
  for (int i = 0; i < uWn; i++) { vec3 q = vRest - uWa[i].xyz, D = uWd[i].xyz; q -= D * clamp(dot(q, D) / dot(D, D), 0., 1.); if (q.y < 0.) q.y *= .55; float s = uWd[i].w, R = uWa[i].w, d = length(q) / R + rag(vRest * 95. + s) * .22 + rag(vRest * 38. - s) * .3, k = smoothstep(1.05, .7, d); if (k > 0.) { al = mix(al, mix(vec3(.125, .0035, .003), vec3(.045, .0014, .001), smoothstep(.75, .1, d)), k * .94); ro = mix(ro, .52, k * .85); } } // blood soaking through, wet and darker towards the middle
  #endif
#else
  vec3 tu = vec3(vUv, vMat.x); vec4 c = texture(uCol, tu); vec3 al = c.rgb * vTint.rgb; float ro = clamp(c.a * vMat.y / 127., .06, 1.), me = vMat.z / 255.; vec2 nn = texture(uNor, tu).ra * 2. - 1.; float ao = vTint.a; if (vMat.w > 4.5 && vMat.w < 40.) { al = mix(al, vec3(.012, .015, .02), uOff); ro = mix(ro, .12, uOff); } // windows of other homes, lit at night, are dark glass by day
#endif
  vec3 V = normalize(cameraPosition - vW), g = normalize(vN); if (!gl_FrontFacing) g = -g;
  vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 px = cross(dy, g), py = cross(g, dx), T = px * ux.x + py * uy.x, Bt = px * ux.y + py * uy.y; float m = max(dot(T, T), dot(Bt, Bt)); vec3 N = g;
  if (m > 0.) { float s = inversesqrt(m); N = normalize(T * s * nn.x - Bt * s * nn.y + g * sqrt(max(.05, 1. - dot(nn, nn)))); }
#ifdef ROOM
  vec3 a0 = air(0.), ax = air(1.), ay = air(2.), az = air(3.);
#else
  vec3 a0 = uSH[0], ax = uSH[1], ay = uSH[2], az = uSH[3];
#endif
  vec3 sh = round3(a0, a0 + 2. * (ax * N.x + ay * N.y + az * N.z)), irr = sh * ao;
#ifdef ROOM
  if (vLm.y < .9999) { vec3 sg = round3(a0, a0 + 2. * (ax * g.x + ay * g.y + az * g.z)); irr = texture(uLight, vLm).rgb * clamp(dot(sh, vec3(.4)) / max(dot(sg, vec3(.4)), 1e-5), .45, 1.7); }
#endif
  vec3 F0 = mix(vec3(.04), al, me), df = al * (1. - me); float nv = max(dot(N, V), 1e-3), a = ro * ro; vec3 R = reflect(-V, N), F = F0 + (max(vec3(1. - ro), F0) - F0) * pow(1. - nv, 5.);
  vec3 lum = vec3(.3, .55, .15), Ld = vec3(dot(ax, lum), dot(ay, lum), dot(az, lum)); float ll = length(Ld), l0 = max(dot(a0, lum), 1e-6), dirn = clamp(ll / l0 * 1.6, 0., 1.);
#ifdef ROOM
  if (uMn > 0 && ll > 1e-6) { vec2 q = crowd(vW + g * .01, Ld / ll); irr *= mix(1., q.x, dirn * .8) * q.y; }
#endif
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
  // chem lights: small, green, and only inside their own room
  for (int i = 0; i < uCn; i++) { vec4 q = uCp[i], b = uCb[i]; vec3 l = q.xyz - vW; float d2 = dot(l, l); if (d2 > 14. || vW.x < b.x || vW.x > b.y || vW.z < b.z || vW.z > b.w) continue; l *= inversesqrt(d2); col += df * vec3(.16, 1., .2) * q.w * (max(dot(N, l), 0.) * .8 + .2) / (d2 + .05) * smoothstep(14., 5., d2); }
  // torches of the other side: a fan of distances from left to right keeps them out of the next room
  for (int i = 0; i < uTn; i++) { vec3 l = uTp[i].xyz - vW; float d2 = dot(l, l); if (d2 > 81.) continue; float d = sqrt(d2); l /= d; float cc = dot(-l, uTd[i]); if (cc < .85) continue; vec2 f = normalize(uTd[i].xz), g = normalize(-l.xz); float k = clamp((asin(clamp(f.y * g.x - f.x * g.y, -1., 1.)) / .56 * .5 + .5) * 31., 0., 30.999); int j = int(k); float a0 = uTr[i * 8 + j / 4][j % 4], a1 = uTr[i * 8 + (j + 1) / 4][(j + 1) % 4], lim = 1. / mix(a0, a1, fract(k)), nl = max(dot(normalize(N * .55 + vN), l), 0.), r = acos(min(cc, 1.)) / .32; float s = uTp[i].w * (exp(-r * r * 5.) + .1 * smoothstep(1.7, .3, r)) * smoothstep(lim + .12, lim + .06, length(l.xz) * d) * smoothstep(81., 40., d2) * smoothstep(0., .07, dot(normalize(vN), l)) / (d2 + .7); vec3 e = vec3(1., .93, .8) * s; col += df * e * nl; sp += e * F0 * ggx(N, V, l, max(a, .03), nl) * 3.14; }
  if (uFlC.x > 0.) { vec3 l = uFlP - vW; float d2 = dot(l, l); l *= inversesqrt(d2); float nl = max(dot(N, l), 0.), k = 1. / (d2 + .15) * smoothstep(9., 3., sqrt(d2)); col += df * uFlC * (nl * .85 + .15) * k; sp += uFlC * k * F0 * ggx(N, V, l, max(a, .04), nl) * 3.14; }
#ifndef ROOM
  sp *= .35 + .65 * nv;
#endif
#ifdef SKINTONE
  col += df * vec3(.30, .07, .03) * sh * .35;
#endif
  col += sp;
#ifndef PICTURE
#ifdef SCREEN
  if (vMat.w > 0.) { vec2 s = vec2(vW.x + vW.z, vW.y); float t = floor(uTime * .45) * 7.3, f = .75 + .25 * sin(uTime * 9.) * sin(uTime * 23.); vec3 a = .5 + .5 * sin(vec3(0., 1.4, 2.6) + s.x * 3.1 + t + sin(s.y * 5. + t + uTime * .4) * 1.3), b = .5 + .5 * sin(vec3(2., .6, 1.) - s.y * 6. + t * 1.7 + sin(s.x * 7. - uTime * .3) * .9); vec3 tv = mix(a, b, .5); tv = tv * tv * tv * 2.2 + .03; col += uGlow * tv * f * (.8 + .2 * step(.5, fract(s.y * 160.))); }
#else
  if (vMat.w > 0.) { vec3 gt = vTint.rgb / max(max(vTint.r, vTint.g), max(vTint.b, 1e-3)); col += uGlow * (uGlow.r == uGlow.b ? gt : vec3(1.)) * vMat.w / 255. * (.55 + .45 * nv); } // white glow takes the colour of the thing
#endif
#endif
#ifdef ROOM
  if (uFog.w > 0.) col = mix(uFog.rgb, col, exp(-max(distance(cameraPosition, vW) - 16., 0.) * uFog.w)); // haze in the distance
#endif
  o = vec4(col, 1.);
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
${LIGHT}
layout(location = 0) out vec4 o;
vec3 air(float k) { return texture(uAir, vec3(vPr.xy, (k * uAirS.x + .5 + vPr.z * (uAirS.x - 1.)) / (uAirS.x * 4.))).rgb; }
void main() { vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float f = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.); vec3 R = reflect(-V, N), c = max(air(0.) + 2.4 * (air(1.) * R.x + air(2.) * R.y + air(3.) * R.z), 0.) * f; float a = f * .6 + .05;
  if (uSpC.x + uSpC.y > 0.) { vec3 l = uSpP - vW; float d2 = dot(l, l); l *= inversesqrt(d2); float cc = dot(-l, uSpD); if (cc > uSpK.y) c += uSpC * cone(cc) / (d2 + .1) * (.004 + .05 * ggx(N, V, l, .02, max(dot(N, l), 0.))); }
  if (vMat.z > 0.) { a = .82; c += air(0.) * .5; } if (vMat.w > 0.) { a = .3 + .35 * vUv.y; c += air(0.) * (.22 + .5 * vUv.y); } o = vec4(c, a); }`;
