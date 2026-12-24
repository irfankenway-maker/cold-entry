// People: loads bodies, clothes and motion capture, and moves each person: walking, aiming, giving up and falling.
import * as THREE from 'three';
import { named } from '../files.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
const TYPE = { i2: Int16Array, u2: Uint16Array, i1: Int8Array, u1: Uint8Array };
export const B = {};
// Fingers: how far each joint closes (index, middle, ring, little: three each), the thumb (across the palm, then its three joints), and how spread they stay.
const FING = [['Index1', 'Index2', 'Index3'], ['Grip1', 'Grip2', 'Grip3'], ['Ring1', 'Ring2', 'Ring3'], ['Pinky1', 'Pinky2', 'Pinky3'], ['Thumb', 'Thumb2', 'Thumb3']];
const HANDS = {
  rest: [0.2, 0.34, 0.18, 0.3, 0.42, 0.22, 0.38, 0.46, 0.25, 0.44, 0.46, 0.25, 0.3, 0.1, 0.12, 0.16, 0.3], open: [0.02, 0.07, 0.04, 0.05, 0.1, 0.06, 0.08, 0.12, 0.08, 0.07, 0.14, 0.1, 0.05, 0, 0.02, 0.04, 0.85], soft: [0.3, 0.42, 0.24, 0.4, 0.52, 0.28, 0.48, 0.56, 0.3, 0.54, 0.55, 0.3, 0.4, 0.14, 0.18, 0.2, 0.2],
  grip: [0.16, 0.2, 0.1, 1.0, 1.35, 0.75, 1.08, 1.35, 0.75, 1.15, 1.3, 0.75, 0.55, 0.22, 0.35, 0.3, 0.05], fire: [0.42, 0.95, 0.45, 1.0, 1.35, 0.75, 1.08, 1.35, 0.75, 1.15, 1.3, 0.75, 0.55, 0.22, 0.35, 0.3, 0.05], under: [0.5, 0.75, 0.42, 0.58, 0.8, 0.45, 0.64, 0.82, 0.45, 0.68, 0.8, 0.45, 0.2, 0.08, 0.14, 0.18, 0.25], wrap: [0.85, 1.05, 0.55, 0.9, 1.1, 0.6, 0.95, 1.1, 0.6, 1.0, 1.1, 0.6, 0.2, 0.06, 0.12, 0.12, 0.05], fist: [0.95, 1.2, 0.7, 1.05, 1.25, 0.7, 1.1, 1.25, 0.7, 1.15, 1.2, 0.7, 0.6, 0.25, 0.35, 0.3, 0.05],
};
const smooth = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Cast {
  // guns: whose pictures are needed first. The others come when somebody looks at them.
  async load(stage, base, progress = () => {}, guns = []) {
    this.stage = stage; this.base = base; this.late = new Map(); this.held = new Map(); const pics = [...new Set(['a1', 'a2', 'a3', 'a4', 'c1', 'c2', 'c3', 's1', 's2', 's3', 'carbine', 'enemy', 'gear', 'pistol', ...guns])], files = pics.flatMap((k) => [`tex/${k}.col.ktx2`, `tex/${k}.nor.ktx2`]); let got = 0; const one = (p) => p.then((r) => { progress(++got / (files.length + 2)); return r; });
    const [J, buf, ...T] = await Promise.all([one(fetch(base + named('data/people.json')).then((r) => r.json())), one(fetch(base + named('data/people.bin')).then((r) => r.arrayBuffer())), ...files.map((f) => one(stage.ktx.loadAsync(base + named(f))))]);
    T.forEach((t, i) => this.ready(t, i % 2));
    this.tex = {}; pics.forEach((k, i) => (this.tex[k] = [T[i * 2], T[i * 2 + 1]])); this.J = J; this.buf = buf; this.geos = {}; J.bones.forEach((n, i) => (B[n] = i)); this.n = J.bones.length; this.par = J.parent; this.clips = {};
    for (const k in J.clips) { const [o, n, v, loop] = J.clips[k], m = J.keep.length; this.clips[k] = { n, v, loop, q: new Int16Array(buf, o, n * m * 4), r: new Int16Array(buf, o + n * m * 8, n * 3) }; }
    this.clips.sit = this.clips.stand; this.rest = {}; for (const k in J.people) { const j = J.people[k].J.map((a) => new V3(...a)), t = J.people[k].tips.map((a) => new V3(...a)), side = (s, tip) => { const h = j[B[s + 'Hand']], f = tip.clone().sub(h).normalize(), ac = j[B[s + 'Thumb']].clone().sub(h); ac.addScaledVector(f, -ac.dot(f)).normalize(); const n = new V3().crossVectors(f, ac).normalize(); if (n.x * (s === 'Left' ? -1 : 1) < 0) n.negate(); return { f, n, ax: new V3().crossVectors(f, n).normalize(), inv: basis(f, n).invert(), opp: new V3().crossVectors(ac, n).normalize(), n0: n, fing: FING.map((q, i) => { const b = q.map((x) => B[s + x]), d = new V3(...J.people[k].ends[i + (s === 'Right' ? 5 : 0)]).sub(j[b[0]]).normalize(), flat = d.clone().addScaledVector(n, -d.dot(n)).normalize(); return { b, ax: new V3().crossVectors(d, n).normalize(), fan: i < 4 ? Math.atan2(new V3().crossVectors(flat, f).dot(n), flat.dot(f)) : 0 }; }) }; }; this.rest[k] = { j, t, L: side('Left', t[3]), R: side('Right', t[4]), leg: j[B.LeftUpLeg].y - j[B.LeftFoot].y }; }
  }
  geo(k) {
    if (this.geos[k]) return this.geos[k]; const e = this.J.mesh[k], b = this.buf, g = new THREE.BufferGeometry(), [po, s] = e.p, raw = new Int16Array(b, po, e.n * 3), p = new Float32Array(e.n * 3); for (let i = 0; i < p.length; i++) p[i] = raw[i] * s; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(b, e.nrm, e.n * 4), 4, true));
    if (e.u[1]) { const r = new Int16Array(b, e.u[0], e.n * 2), u = new Float32Array(e.n * 2); for (let i = 0; i < u.length; i++) u[i] = r[i] * e.u[1]; g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); } else g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, e.u[0], e.n * 2), 2, true));
    if (e.b !== undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, e.b, e.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, e.w, e.n * 4), 4, true)); }
    if (e.m !== undefined) g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(b, e.m, e.n * 4), 4)); if (e.t !== undefined) g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(b, e.t, e.n * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, e.i[0], e.i[1]), 1)); g.computeBoundingSphere(); g.userData.keep = 1; return (this.geos[k] = g);
  }
  ready(t, flat) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(8, this.stage.r.capabilities.getMaxAnisotropy()); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = flat ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.needsUpdate = true; this.stage.r.initTexture(t); return t; }
  // A picture that is not there yet: plain dark metal stands in until it is. Resolves once it shows.
  need(k) {
    if (this.tex[k]) return Promise.resolve(); let q = this.late.get(k); if (q) return q; q = Promise.all(['col', 'nor'].map((e, i) => this.stage.ktx.loadAsync(this.base + named(`tex/${k}.${e}.ktx2`)).then((t) => this.ready(t, i)))).then((T) => { this.tex[k] = T; this.held.set(k, performance.now()); for (const [c, n] of this.wait?.get(k) || []) { c.value = T[0]; n.value = T[1]; } this.wait?.delete(k); }, () => { this.late.delete(k); }); this.late.set(k, q); return q;
  }
  // Lets go of gun pictures nobody has held for a while, so browsing every gun does not fill a phone.
  tidy(using) { const now = performance.now(); for (const k of using) if (this.held.has(k)) this.held.set(k, now); const L = [...this.held].filter(([k]) => !using.includes(k)).sort((a, b) => a[1] - b[1]); while (L.length > 2) { const [k] = L.shift(); this.tex[k]?.forEach((t) => t.dispose()); delete this.tex[k]; this.held.delete(k); this.late.delete(k); } }
  picture(k, own, def = {}, o = {}) {
    if (!this.blank) this.blank = [[34, 35, 37, 150], [128, 128, 255, 255]].map((q) => { const t = new THREE.DataTexture(new Uint8Array(q), 1, 1); t.needsUpdate = true; return t; }); const [c, n] = (this.tex[k] || this.blank).map((t) => ({ value: t })); if (!this.tex[k]) { this.wait = this.wait || new Map(); this.wait.set(k, [...(this.wait.get(k) || []), [c, n]]); }
    return this.stage.mat('move', 0, { ...own, uCol: c, uNor: n, uTone: own.uTone || { value: new V3(1, 1, 1) }, uRough: { value: 1 } }, { PICTURE: 1, ...def }, o);
  }
  depth(k) { const m = this['d' + k]; if (m) return m; return (this['d' + k] = this.stage.depth(k)); }
}
// Turns that take the x, y, z axes to: forward f, and n (out of the palm).
export function basis(f, n, q = new Q4()) { const x = new V3().crossVectors(f, n).normalize(), y = new V3().crossVectors(x, f).normalize(); return q.setFromRotationMatrix(new M4().makeBasis(f.clone().normalize(), y, x)); }
const a_ = new V3(), b_ = new V3(), c_ = new V3(), q_ = new Q4(), r_ = new Q4(), UP = new V3(0, 1, 0);
export const between = (a, b, q) => q.setFromUnitVectors(a_.copy(a).normalize(), b_.copy(b).normalize());
// Where an elbow or knee goes so that the end of the limb reaches its goal.
export function elbow(S, T, la, lb, pole, out) { const d = c_.copy(T).sub(S); let D = d.length(); const M = (la + lb) * 0.998; if (D > M) { D = M; T.copy(S).addScaledVector(d.normalize(), M); } else d.divideScalar(D || 1); D = Math.max(D, Math.abs(la - lb) + 0.01); const x = (la * la - lb * lb + D * D) / (2 * D), h = Math.sqrt(Math.max(0, la * la - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)); p.normalize(); return out.copy(S).addScaledVector(d, x).addScaledVector(p, h); }
const HOLD = { // where the guns sit and how the hands close on them: [grip point, support point]
  rifle: { grip: new V3(0, -0.08, -0.012), fore: new V3(0, -0.012, -0.29), muzzle: new V3(0, 0, -0.6), under: true }, carb: { grip: new V3(0, -0.08, -0.012), fore: new V3(0, -0.006, -0.352), muzzle: new V3(0, 0, -0.628), laser: new V3(0.0185, 0.042, -0.41), under: true, up: -0.03 }, pistol: { grip: new V3(0, -0.055, 0.014), fore: new V3(0, -0.06, 0.004), muzzle: new V3(0, 0.0125, -0.155) } };
const RAG = ['Hips', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'], RR = [0.11, 0.1, 0.09, 0.07, 0.045, 0.04, 0.07, 0.045, 0.04, 0.1, 0.06, 0.05, 0.1, 0.06, 0.05];
const LIMBS = [['Head', 'Neck'], ['Spine2', 'Spine1'], ['Spine1', 'Hips'], ...['Left', 'Right'].flatMap((s) => [[s + 'Arm', s + 'ForeArm'], [s + 'ForeArm', s + 'Hand'], [s + 'UpLeg', s + 'Leg'], [s + 'Leg', s + 'Foot']])];
export class Body {
  constructor(cast, look, gun) {
    this.c = cast; this.look = look; this.rest = cast.rest[look]; const n = cast.n, st = cast.stage; this.sh = st.shSet(); this.W = Array.from({ length: n }, () => new Q4()); this.P = Array.from({ length: n }, () => new V3()); this.L = Array.from({ length: n }, () => new Q4()); this.bones = Array.from({ length: n }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; });
    this.skel = new THREE.Skeleton(this.bones, this.rest.j.map((p) => new M4().makeTranslation(-p.x, -p.y, -p.z))); this.g = new THREE.Group(); this.g.matrixAutoUpdate = false; const own = { uSH: this.sh }; if (look[0] === 's') own.uTone = cast.kitTone || (cast.kitTone = { value: new V3(1, 1, 1) });
    this.wa = { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }; this.wd = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 1, 0)) }; this.wn = { value: 0 }; this.wl = [];
    this.mesh = [0, 1].map((i) => { const m = i ? cast.picture(look, own, { CUT: 1 }, { side: THREE.DoubleSide }) : cast.picture(look, { ...own, uWa: this.wa, uWd: this.wd, uWn: this.wn }, { SKINTONE: 1, WOUND: 1 }), q = new THREE.SkinnedMesh(cast.geo(look + i), m); q.bind(this.skel, new M4()); q.frustumCulled = false; q.userData.mat = m; q.userData.depth = i ? cast.stage.depthCut(cast.tex[look][0], look) : cast.stage.depthSkin; this.g.add(q); return q; });
    if (gun) this.arm(gun); this.x = 0; this.y = 0; this.z = 0; this.yaw = 0; this.cur = { k: 'stand', t: Math.random() * 40, w: 1, s: 1 }; this.old = null; this.fade = 1; this.rate = 5; this.hold = gun ? 'low' : 'none'; this.h = { low: gun ? 1 : 0, aim: 0, up: 0, none: gun ? 0 : 1, tied: 0 }; this.aimYaw = 0; this.aimPitch = 0; this.legYaw = 0; this.headYaw = 0; this.headPitch = 0; this.kick = 0; this.flinch = new V3(); this.muzzle = new V3(); this.dir = new V3(0, 0, 1); this.pose = null; this.rag = null; this.duck = 0;
  }
  // Where a bullet went in, kept in the shape the body was built in, so the stain stays on the cloth however they move. big: how wide it gets.
  wound(at, dir, big) {
    const p = a_.set(...at), d = new V3(...dir).normalize(); let best = 0, bd = 1e9; for (const [k, m] of LIMBS) { const A = this.bones[B[k]].matrixWorld.elements, M = this.bones[B[m]].matrixWorld.elements, ax = A[12], ay = A[13], az = A[14], x = M[12] - ax, y = M[13] - ay, z = M[14] - az, t = clamp(((p.x - ax) * x + (p.y - ay) * y + (p.z - az) * z) / (x * x + y * y + z * z || 1), 0, 1), q = Math.hypot(p.x - ax - x * t, p.y - ay - y * t, p.z - az - z * t); if (q < bd) { bd = q; best = B[k]; } }
    const I = new M4().multiplyMatrices(this.bones[best].matrixWorld, this.skel.boneInverses[best]).invert(); const put = (off, big) => { const e = d.clone().transformDirection(I).multiplyScalar(0.12), q = p.clone().addScaledVector(d, off).applyMatrix4(I), i = this.wl.length < 8 ? this.wl.length : Math.floor(Math.random() * 8); this.wa.value[i].set(q.x, q.y, q.z, big * 0.3); this.wd.value[i].set(e.x, e.y, e.z, Math.random() * 20); this.wl[i] = { t: 0, big }; }; put(-0.03, big); if (big > 0.05) put(best === B.Head ? 0.12 : 0.2, big * 1.4); this.wn.value = this.wl.length; // in at the front, out at the back
  }
  bleed(dt) { for (let i = 0; i < this.wl.length; i++) { const w = this.wl[i]; if (w.t > 14) continue; w.t += dt; this.wa.value[i].w = w.big * (0.3 + 0.7 * (1 - Math.exp(-w.t / 3.2))); } }
  arm(k) { this.gun = k; const m = this.c.picture(k === 'carb' ? 'carbine' : 'enemy', { uSH: this.sh }, { VMETAL: 1 }); this.gm = new THREE.Mesh(this.c.geo(k), m); this.gm.matrixAutoUpdate = false; this.gm.frustumCulled = false; this.gm.userData.mat = m; this.gm.userData.depth = this.c.stage.depthMat; this.g.add(this.gm); this.gq = new Q4(); this.gp = new V3(); }
  play(k, s = 1, rate = 5) { if (this.cur.k === k) { this.cur.s = s; return; } this.old = this.cur; this.cur = { k, t: this.c.clips[k].loop && this.c.clips[this.old.k].loop && this.c.clips[k].v && this.c.clips[this.old.k].v ? (this.old.t / this.c.clips[this.old.k].n) * this.c.clips[k].n : 0, s }; this.fade = 0; this.rate = rate; }
  sample(L, w, first) {
    const c = this.c.clips[L.k], K = this.c.J.keep, m = K.length; let t = L.t; t = c.loop ? ((t % c.n) + c.n) % c.n : clamp(t, 0, c.n - 1.001); const i = Math.floor(t), j = c.loop ? (i + 1) % c.n : Math.min(c.n - 1, i + 1), f = t - i, s = 1 / 32767, Q = c.q;
    for (let k = 0; k < m; k++) { const a = (i * m + k) * 4, b = (j * m + k) * 4; q_.set(Q[a] * s, Q[a + 1] * s, Q[a + 2] * s, Q[a + 3] * s); r_.set(Q[b] * s, Q[b + 1] * s, Q[b + 2] * s, Q[b + 3] * s); q_.slerp(r_, f); const o = this.L[K[k]]; first ? o.copy(q_) : o.slerp(q_, w); }
    const u = this.rest.j[0].y / 8192, R = c.r; a_.set((R[i * 3] * (1 - f) + R[j * 3] * f) * u, (R[i * 3 + 1] * (1 - f) + R[j * 3 + 1] * f) * u, (R[i * 3 + 2] * (1 - f) + R[j * 3 + 2] * f) * u); first ? this.P[0].copy(a_) : this.P[0].lerp(a_, w);
  }
  fk(from = 0) { const { L, W, P } = this, J = this.rest.j, par = this.c.par; for (let i = from; i < this.c.n; i++) { const p = par[i]; if (p < 0) { W[i].copy(L[i]); continue; } W[i].multiplyQuaternions(W[p], L[i]); P[i].copy(J[i]).sub(J[p]).applyQuaternion(W[p]).add(P[p]); } }
  // Turns a bone in place and carries everything below it along.
  set(i, W) { this.W[i].copy(W); }
  reach(s, T, q, pole, w) {
    const A = B[s + 'Arm'], F = B[s + 'ForeArm'], H = B[s + 'Hand'], J = this.rest.j, { W, P } = this, la = J[A].distanceTo(J[F]), lb = J[F].distanceTo(J[H]); T = P[H].clone().lerp(T, w); const E = elbow(P[A], T, la, lb, pole, new V3());
    c_.copy(P[F]).sub(P[A]); W[A].premultiply(between(c_, E.clone().sub(P[A]), new Q4())); P[F].copy(E); c_.copy(J[H]).sub(J[F]).applyQuaternion(W[F]); W[F].premultiply(between(c_, T.clone().sub(E), new Q4())); P[H].copy(T); W[H].slerp(q, w);
  }
  palm(s, f, n) { return basis(f, n).multiply(this.rest[s[0]].inv); }
  update(dt) {
    if (this.rag) { if (this.rag.live) this.fall(dt); this.dropGun(dt); return; }
    const C = this.c.clips, step = (L) => { L.t += dt * 30 * L.s; }; step(this.cur); if (this.old) { step(this.old); this.fade += dt * this.rate; if (this.fade >= 1) this.old = null; }
    this.curl = { L: 'rest', R: 'rest' }; if (this.old) { this.sample(this.old, 1, true); this.sample(this.cur, smooth(clamp(this.fade, 0, 1)), false); } else this.sample(this.cur, 1, true);
    this.sat = (this.sat ?? (this.sitting ? 1 : 0)) + ((this.sitting ? 1 : 0) - (this.sat ?? 0)) * Math.min(1, dt * 6); if (this.sat > 0.01) { const k = this.sat; this.P[0].y += (0.1 - this.P[0].y) * k; for (const [s, x] of [['Left', 1], ['Right', -1]]) { this.L[B[s + 'UpLeg']].slerp(q_.setFromAxisAngle(c_.set(1, 0, 0), -1.4).premultiply(r_.setFromAxisAngle(UP, x * 0.16)), k); this.L[B[s + 'Leg']].slerp(q_.setFromAxisAngle(c_.set(1, 0, 0), 1.35), k); this.L[B[s + 'Foot']].slerp(q_.identity(), k); } }
    const L = this.L, H = this.h; let tot = 0; for (const k in H) { H[k] += ((this.hold === k ? 1 : 0) - H[k]) * Math.min(1, dt * (k === 'up' ? 6 : 9)); tot += H[k]; } const wA = H.aim / tot, wL = H.low / tot, wU = H.up / tot, wT = H.tied / tot, armed = clamp((wA + wL) * 1.02, 0, 1);
    // hips turn with the walk, the back turns them back again; the spine leans and twists to aim
    this.kick *= Math.exp(-dt * 14); this.flinch.multiplyScalar(Math.exp(-dt * 6)); if (this.legYaw) L[0].premultiply(q_.setFromAxisAngle(UP, this.legYaw)); this.P[0].x *= 1; this.fk();
    const sp = [B.Spine, B.Spine1, B.Spine2], back = -this.legYaw / 3, ay = (this.aimYaw * (wA + wL * 0.5)) / 3, up = clamp(armed, 0, 1); // straighten the captured back when a gun is up
    for (let k = 0; k < 3; k++) { const b = sp[k], p = this.c.par[b], W = this.W; W[b].multiplyQuaternions(W[p], L[b]); if (up > 0.01) { r_.setFromAxisAngle(UP, (this.legYaw * (2 - k)) / 3 + this.aimYaw * wA * ((k + 1) / 3)); r_.multiply(q_.setFromAxisAngle(c_.set(1, 0, 0), 0.1 + 0.06 * k - this.aimPitch * wA * 0.18 * (k + 1))); W[b].slerp(r_, up * 0.75); } else W[b].premultiply(q_.setFromAxisAngle(UP, back * (k + 1) * 0 + ay)); W[b].premultiply(q_.setFromAxisAngle(c_.set(1, 0, 0), this.flinch.z * 0.12 - this.kick * 0.02)); W[b].premultiply(q_.setFromAxisAngle(c_.set(0, 0, 1), -this.flinch.x * 0.12)); this.place(b); }
    for (const b of [B.Neck, B.Head, B.LeftShoulder, B.LeftArm, B.LeftForeArm, B.LeftHand, B.RightShoulder, B.RightArm, B.RightForeArm, B.RightHand]) { const p = this.c.par[b]; this.W[b].multiplyQuaternions(this.W[p], L[b]); this.place(b); if (b === B.LeftHand || b === B.RightHand) this.hang(b === B.LeftHand ? 'Left' : 'Right'); }
    { const y = this.aimYaw * wA + this.headYaw * (1 - wA), p = this.aimPitch * wA + this.headPitch * (1 - wA), T = new Q4().setFromAxisAngle(UP, y).multiply(q_.setFromAxisAngle(c_.set(1, 0, 0), -p + 0.03 * wA)), k = Math.max(wA, Math.min(1, Math.abs(this.headYaw) * 8 + Math.abs(this.headPitch) * 8), up * 0.8); if (wA > 0.02) T.multiply(q_.setFromAxisAngle(c_.set(0, 0, 1), this.gun === 'rifle' ? 0.2 * wA : this.gun === 'carb' ? 0.07 * wA : 0)); this.W[B.Neck].slerp(T, k * 0.6); this.place(B.Neck); this.W[B.Head].slerp(T, k); this.place(B.Head); }
    if (this.gun && !this.free) this.holdGun(armed, wA, wL); else if (this.free) this.dropGun(dt);
    if (this.toss > 0) { this.toss -= dt; const k = 1 - this.toss / 0.7, h = this.P[B.Head], w = Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.6, a = k < 0.45 ? k / 0.45 : 1, b = k < 0.45 ? 0 : (k - 0.45) / 0.55, T = h.clone().add(new V3(0.27, 0.05, -0.05 - 0.1 * a + 0.6 * Math.min(1, b * 2.4)).applyAxisAngle(UP, this.aimYaw)); this.curl.L = b > 0.2 ? 'open' : 'fist'; this.reach('Left', T, this.palm('Left', new V3(0, 1, b), new V3(-0.2, -b, 1)), new V3(0.9, -0.4, -0.3), w || 0); }
    if (wU > 0.02) for (const s of ['Left', 'Right']) { const x = s === 'Left' ? 1 : -1, h = this.P[B.Head], n = new V3(-x * 0.15, 0.1, 1).normalize(), f = new V3(x * 0.12, 1, 0.05).normalize(); this.W[B.Spine2]; const T = h.clone().add(new V3(x * 0.3, 0.02 + 0.012 * Math.sin(this.cur.t * 0.06 + x), 0.1)); if (wU > 0.3) this.curl[s[0]] = 'open'; this.reach(s, T, this.palm(s, f, n), new V3(x * 0.8, -0.7, -0.15), wU); }
    if (wT > 0.02) for (const s of ['Left', 'Right']) { const x = s === 'Left' ? 1 : -1, w = this.W[B.Spine2], h = new V3(x * 0.05, -0.42, -0.17).applyQuaternion(w).add(this.P[B.Spine2]), f = new V3(-x * 0.5, -0.8, 0).applyQuaternion(w), n = new V3(0, 0, -1).applyQuaternion(w); if (wT > 0.3) this.curl[s[0]] = 'soft'; this.reach(s, h, this.palm(s, f, n), new V3(x, 0, -0.8).applyQuaternion(w), wT); }
    for (const s of ['Left', 'Right']) { this.twist(s); this.fingers(s, HANDS[this.curl[s[0]]], 1 - Math.exp(-dt * 14)); }
    this.out();
  }
  place(b) { const p = this.c.par[b], J = this.rest.j; this.P[b].copy(J[b]).sub(J[p]).applyQuaternion(this.W[p]).add(this.P[p]); }
  // The motion capture has no real hands, so a free hand goes on in line with its arm, the palm turned to the body.
  hang(s) { const H = B[s + 'Hand'], f = this.P[H].clone().sub(this.P[B[s + 'ForeArm']]).normalize(), n = new V3(s === 'Left' ? -1 : 1, -0.55, -0.35).applyQuaternion(this.W[B.Spine2]); f.addScaledVector(n, 0.1).normalize(); this.W[H].copy(this.palm(s, f, n)); }
  // Half of a hand's turn happens in the forearm, or the wrist looks wrung out.
  twist(s) { const F = B[s + 'ForeArm'], H = B[s + 'Hand'], J = this.rest.j, ax = c_.copy(J[H]).sub(J[F]).normalize(), q = q_.copy(this.W[F]).invert().multiply(this.W[H]), t = 2 * Math.atan2(q.x * ax.x + q.y * ax.y + q.z * ax.z, q.w); this.W[F].multiply(r_.setFromAxisAngle(ax, (t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t) * 0.5)); }
  fingers(s, F, k = 1) {
    const H = B[s + 'Hand'], R = this.rest[s[0]], J = this.rest.j, { W, P } = this, old = this.fp || (this.fp = {}), A = old[s] || (old[s] = [...F]); for (let i = 0; i < A.length; i++) A[i] += (F[i] - A[i]) * k;
    for (let g = 0; g < 5; g++) { const { b, ax, fan } = R.fing[g]; let p = H; for (let i = 0; i < 3; i++) { const o = b[i]; q_.setFromAxisAngle(ax, A[g * 3 + i + (g === 4 ? 1 : 0)]); if (!i) q_.premultiply(g === 4 ? r_.setFromAxisAngle(R.opp, A[12]) : r_.setFromAxisAngle(R.n0, fan * (1 - A[16]))); W[o].multiplyQuaternions(W[p], q_); P[o].copy(J[o]).sub(J[p]).applyQuaternion(W[p]).add(P[p]); p = o; } }
  }
  holdGun(w, wA, wL) {
    const { P, W } = this, N = P[B.Neck], k = wA / Math.max(1e-3, wA + wL), rifle = this.gun !== 'pistol', cy = this.W[B.Spine2], chest = new V3(0, 0, 1).applyQuaternion(cy); chest.y = 0; chest.normalize(); const yA = this.aimYaw, pA = this.aimPitch, yC = Math.atan2(chest.x, chest.z);
    const dA = new V3(Math.sin(yA) * Math.cos(pA), Math.sin(pA), Math.cos(yA) * Math.cos(pA)), yl = yC + (rifle ? 0.75 : 0.1), pl = rifle ? -0.7 : -0.95, dL = new V3(Math.sin(yl) * Math.cos(pl), Math.sin(pl), Math.cos(yl) * Math.cos(pl)), rt = (y) => new V3(-Math.cos(y), 0, Math.sin(y));
    const oA = N.clone().add(rifle ? new V3().addScaledVector(dA, 0.235 - this.kick * 0.03).addScaledVector(rt(yA), 0.075).add(c_.set(0, 0.035 + (HOLD[this.gun].up || 0), 0)) : new V3().addScaledVector(dA, 0.5 - this.kick * 0.05).addScaledVector(rt(yA), 0.04).add(c_.set(0, 0.045 + this.kick * 0.02, 0))), oL = N.clone().add(rifle ? new V3().addScaledVector(chest, 0.2).addScaledVector(rt(yC), 0.13).add(c_.set(0, -0.23, 0)) : new V3().addScaledVector(chest, 0.27).addScaledVector(rt(yC), 0.05).add(c_.set(0, -0.3, 0)));
    const d = dL.clone().lerp(dA, smooth(k)).normalize(), o = oL.lerp(oA, smooth(k)), x = new V3().crossVectors(d, UP).normalize(), u = new V3().crossVectors(x, d); if (this.kick > 0.01) { d.addScaledVector(u, this.kick * (rifle ? 0.05 : 0.12)).normalize(); u.crossVectors(x, d); }
    const m = new M4().makeBasis(x, u, d.clone().negate()).setPosition(o); this.gmL = m; this.gm.matrix.copy(m); const G = HOLD[this.gun], g = G.grip.clone().applyMatrix4(m), n = x.clone().negate();
    { const f = d.clone().addScaledVector(u, -0.12).addScaledVector(x, -0.25).normalize(), T = g.clone().addScaledVector(n, -0.03).addScaledVector(f, -0.075).addScaledVector(u, -0.008); this.curl.R = w > 0.5 ? (k > 0.6 ? 'fire' : 'grip') : 'rest'; this.reach('Right', T, this.palm('Right', f, n.clone().addScaledVector(d, -0.25).normalize()), new V3().addScaledVector(x, 0.55).addScaledVector(UP, -1).addScaledVector(d, -0.25), w); }
    { const p = G.fore.clone().applyMatrix4(m); let f, nn, T; if (G.under) { f = d.clone().multiplyScalar(0.62).addScaledVector(x, 0.75).addScaledVector(u, 0.12).normalize(); nn = u.clone().addScaledVector(x, 0.45).normalize(); T = p.addScaledVector(nn, -0.034).addScaledVector(f, -0.075); } else { f = d.clone().addScaledVector(x, 0.55).addScaledVector(u, -0.2).normalize(); nn = x.clone(); T = p.addScaledVector(x, -0.05).addScaledVector(f, -0.07).addScaledVector(u, -0.02); } this.curl.L = w > 0.5 ? (rifle ? 'under' : 'wrap') : 'rest'; this.reach('Left', T, this.palm('Left', f, nn), new V3().addScaledVector(x, -0.6).addScaledVector(UP, -1).addScaledVector(d, -0.1), w); }
  }
  // Writes the bones out in the world.
  out() {
    const M = this.root || (this.root = new M4()), q = q_.setFromAxisAngle(UP, this.yaw); if (this.tilt) q.multiply(this.tilt); M.compose(a_.set(this.x, this.y, this.z), q, b_.set(1, 1, 1)); for (let i = 0; i < this.c.n; i++) this.bones[i].matrixWorld.compose(this.P[i], this.W[i], b_).premultiply(M);
    if (this.gun && !this.free) { this.gm.matrix.copy(this.gmL).premultiply(M); this.muzzle.copy(HOLD[this.gun].muzzle).applyMatrix4(this.gm.matrix); this.dir.set(0, 0, -1).transformDirection(this.gm.matrix); if (this.gun === 'carb') (this.laser || (this.laser = new V3())).copy(HOLD.carb.laser).applyMatrix4(this.gm.matrix); }
  }
  at(k, out = new V3()) { return out.setFromMatrixPosition(this.bones[B[k]].matrixWorld); }
  letGo(v) { if (!this.gun || this.free) return; const M = this.gm.matrix; this.free = { p: new V3().setFromMatrixPosition(M), q: new Q4().setFromRotationMatrix(M), v: v || new V3(0, 0.3, 0), w: new V3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4), t: 0 }; }
  dropGun(dt) {
    const G = this.free; if (!G || G.done) return; G.t += dt; G.v.y -= 9.8 * dt; const w = this.world, o = G.p.clone(); G.p.addScaledVector(G.v, dt); if (w) { let fl = -9; w.near(G.p.x - 0.04, G.p.y - 0.3, G.p.z - 0.04, G.p.x + 0.04, G.p.y + 0.02, G.p.z + 0.04, (b) => { if (o.y >= b.y1 - 0.12) fl = Math.max(fl, b.y1); else { G.p.x = o.x; G.p.z = o.z; G.v.x *= -0.3; G.v.z *= -0.3; } }); if (G.p.y < fl + 0.022) { G.p.y = fl + 0.022; const hit = G.v.y < -0.8; if (hit) this.onclank?.(G.p, -G.v.y); G.v.y *= -0.22; G.v.x *= 0.5; G.v.z *= 0.5; G.w.multiplyScalar(0.4); G.floor = 1; } }
    if (G.floor) { const x = new V3(1, 0, 0).applyQuaternion(G.q), want = UP.clone().multiplyScalar(Math.sign(x.y) || 1); G.q.premultiply(new Q4().slerp(between(x, want, new Q4()), Math.min(1, dt * 12))); } else { const L = G.w.length(); if (L > 1e-3) G.q.premultiply(q_.setFromAxisAngle(c_.copy(G.w).divideScalar(L), L * dt)); }
    this.gm.matrix.compose(G.p, G.q, b_.set(1, 1, 1)); if (G.t > 2.5) G.done = 1;
  }
  // ---- falling
  die(world, push, at, vel) {
    if (this.rag) return; this.world = world; this.letGo(new V3((vel?.x || 0) + (push?.x || 0) * 0.35, 0.6, (vel?.z || 0) + (push?.z || 0) * 0.35)); const X = RAG.map((k) => this.at(k)); X[2].add(new V3(0, 0.13, 0).applyQuaternion(this.wq('Head'))); const v = X.map((p, i) => { const s = new V3(vel?.x || 0, 0, vel?.z || 0); if (push) { const d = at ? p.distanceTo(at) : 0.5; s.addScaledVector(push, Math.exp(-d * d * 7)); } return s; });
    const D = (a, b) => X[a].distanceTo(X[b]), S = []; const T = [0, 1, 3, 6, 9, 12]; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) S.push([T[i], T[j], D(T[i], T[j]), 1]); for (const [a, b] of [[1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14]]) S.push([a, b, D(a, b), 1]);
    const J = this.rest.j, lim = (a, b, lo, hi) => S.push([a, b, lo, 2, hi]); const arm = D(3, 4) + D(4, 5), leg = D(9, 10) + D(10, 11); lim(3, 5, arm * 0.35, arm); lim(6, 8, arm * 0.35, arm); lim(9, 11, leg * 0.42, leg * 0.995); lim(12, 14, leg * 0.42, leg * 0.995); lim(2, 3, 0.2, 0.36); lim(2, 6, 0.2, 0.36); lim(2, 0, 0.55, 0.9); lim(10, 13, 0.12, 0.75); lim(11, 14, 0.12, 1.1); lim(4, 0, 0.17, 0.75); lim(7, 0, 0.17, 0.75); lim(5, 1, 0.16, 1); lim(8, 1, 0.16, 1); lim(10, 1, 0.36, 1.05); lim(13, 1, 0.36, 1.05);
    this.rag = { X, O: X.map((p, i) => p.clone().addScaledVector(v[i], -1 / 90)), S, t: 0, acc: 0, live: true, W0: this.bones.map((b) => new Q4().setFromRotationMatrix(b.matrixWorld)), hit: 0 };
  }
  // Another bullet while they fall.
  jolt(at, push) { const R = this.rag; if (!R?.live) return; R.X.forEach((p, i) => { const d = p.distanceTo(at); R.O[i].addScaledVector(push, -Math.exp(-d * d * 9) / 90); }); }
  wq(k) { return new Q4().setFromRotationMatrix(this.bones[B[k]].matrixWorld); }
  fall(dt) {
    const R = this.rag, h = 1 / 90, w = this.world, X = R.X, O = R.O; R.acc = Math.min(R.acc + dt, 0.08); R.t += dt; let moved = 0;
    while (R.acc >= h) {
      R.acc -= h; for (let i = 0; i < X.length; i++) { const p = X[i], o = O[i], vx = (p.x - o.x) * 0.996, vy = (p.y - o.y) * 0.998, vz = (p.z - o.z) * 0.996; o.copy(p); p.x += vx; p.y += vy - 9.8 * h * h; p.z += vz; moved = Math.max(moved, Math.abs(vx) + Math.abs(vy) + Math.abs(vz)); }
      for (let it = 0; it < 7; it++) {
        for (const c of R.S) { const a = X[c[0]], b = X[c[1]], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; let L = c[2]; if (c[3] === 2) { if (d < c[2]) L = c[2]; else if (d > c[4]) L = c[4]; else continue; } const k = ((d - L) / d) * 0.5; a.x += dx * k; a.y += dy * k; a.z += dz * k; b.x -= dx * k; b.y -= dy * k; b.z -= dz * k; }
        if (it % 3 === 0) for (const [u, k, f] of [[9, 10, 11], [12, 13, 14]]) { const fw = this.front(X), m = a_.copy(X[u]).add(X[f]).multiplyScalar(0.5), s = (X[k].x - m.x) * fw.x + (X[k].y - m.y) * fw.y + (X[k].z - m.z) * fw.z; if (s < 0.015) { const e = (0.015 - s) * 0.4; X[k].addScaledVector(fw, e); X[f].addScaledVector(fw, -e * 0.5); X[u].addScaledVector(fw, -e * 0.5); } }
        for (let i = 0; i < X.length; i++) this.push(X[i], O[i], RR[i]);
      }
    }
    if (!R.hit && X[0].y - this.y < 0.45) { R.hit = 1; this.onthud?.(X[0]); } if (R.t > 1.2 && moved < 0.0011) R.still = (R.still || 0) + dt; else R.still = 0; if (R.still > 0.35 || R.t > 6) R.live = false; this.fromRag();
  }
  push(p, o, r) {
    this.world.near(p.x - r, p.y - r, p.z - r, p.x + r, p.y + r, p.z + r, (b) => { const cx = clamp(p.x, b.x0, b.x1), cy = clamp(p.y, b.y0, b.y1), cz = clamp(p.z, b.z0, b.z1); let dx = p.x - cx, dy = p.y - cy, dz = p.z - cz, d = dx * dx + dy * dy + dz * dz; if (d > r * r) return; let nx = 0, ny = 0, nz = 0, e; if (d > 1e-8) { d = Math.sqrt(d); nx = dx / d; ny = dy / d; nz = dz / d; e = r - d; } else { const L = [[p.x - b.x0, -1, 0, 0], [b.x1 - p.x, 1, 0, 0], [b.y1 - p.y, 0, 1, 0], [p.z - b.z0, 0, 0, -1], [b.z1 - p.z, 0, 0, 1]]; let m = L[0]; for (const q of L) if (q[0] < m[0]) m = q; e = m[0] + r; nx = m[1]; ny = m[2]; nz = m[3]; } p.x += nx * e; p.y += ny * e; p.z += nz * e; const vx = p.x - o.x, vy = p.y - o.y, vz = p.z - o.z, vn = vx * nx + vy * ny + vz * nz, fr = 0.3; o.x += (vx - vn * nx) * fr; o.y += (vy - vn * ny) * fr; o.z += (vz - vn * nz) * fr; if (vn > 0) { o.x += vn * nx * 0.9; o.y += vn * ny * 0.9; o.z += vn * nz * 0.9; } });
  }
  front(X) { const l = b_.copy(X[9]).sub(X[12]), u = c_.copy(X[1]).sub(X[0]); return new V3().crossVectors(l, u).normalize(); }
  frame(l, u) { const x = l.clone().normalize(), z = new V3().crossVectors(x, u).normalize(), y = new V3().crossVectors(z, x); return new Q4().setFromRotationMatrix(new M4().makeBasis(x, y, z)); }
  fromRag() {
    const X = this.rag.X, J = this.rest.j, { W, P } = this, b = (k) => B[k], up = X[1].clone().sub(X[0]), hipL = X[9].clone().sub(X[12]), shL = X[3].clone().sub(X[6]), rH = this.frame(J[b('LeftUpLeg')].clone().sub(J[b('RightUpLeg')]), J[b('Neck')].clone().sub(J[0])).invert(), rC = this.frame(J[b('LeftArm')].clone().sub(J[b('RightArm')]), J[b('Neck')].clone().sub(J[0])).invert(), qH = this.frame(hipL, up).multiply(rH), qC = this.frame(shL, up).multiply(rC);
    W[0].copy(qH); P[0].copy(X[9]).add(X[12]).multiplyScalar(0.5).add(J[0].clone().sub(J[b('LeftUpLeg')].clone().add(J[b('RightUpLeg')]).multiplyScalar(0.5)).applyQuaternion(qH)); for (const [k, t] of [['Spine', 0.33], ['Spine1', 0.66], ['Spine2', 1]]) { W[b(k)].slerpQuaternions(qH, qC, t); this.place(b(k)); }
    const limb = (k, p, from, to, nx) => { const i = b(k); W[i].copy(W[p]); P[i].copy(from); c_.copy(J[nx]).sub(J[i]).applyQuaternion(W[i]); W[i].premultiply(between(c_, a_.copy(to).sub(from).clone(), new Q4())); };
    { const n = b('Neck'), h = b('Head'); W[n].copy(qC); this.place(n); const d = X[2].clone().sub(P[n]), r = this.rest.t[0].clone().sub(J[n]).applyQuaternion(qC), T = between(r, d, new Q4()); W[n].premultiply(new Q4().slerp(T, 0.5)); this.place(h); W[h].copy(qC).premultiply(T); }
    for (const [s, a] of [['Left', 3], ['Right', 6]]) { const S = b(s + 'Shoulder'), A = b(s + 'Arm'), F = b(s + 'ForeArm'), H = b(s + 'Hand'); W[S].copy(qC); this.place(S); limb(s + 'Arm', S, X[a], X[a + 1], F); limb(s + 'ForeArm', A, X[a + 1], X[a + 2], H); P[H].copy(X[a + 2]); this.hang(s); W[H].slerp(W[F], 0.5); this.twist(s); this.fingers(s, HANDS.rest); }
    for (const [s, a] of [['Left', 9], ['Right', 12]]) { const U = b(s + 'UpLeg'), L = b(s + 'Leg'), F = b(s + 'Foot'), T = b(s + 'ToeBase'); limb(s + 'UpLeg', 0, X[a], X[a + 1], L); limb(s + 'Leg', U, X[a + 1], X[a + 2], F); P[F].copy(X[a + 2]); W[F].copy(W[L]).multiply(q_.setFromAxisAngle(c_.set(1, 0, 0), 0.35)); W[T].copy(W[F]); this.place(T); }
    for (let i = 0; i < this.c.n; i++) this.bones[i].matrixWorld.compose(P[i], W[i], b_.set(1, 1, 1));
  }
  dispose() { this.skel.dispose(); for (const m of this.mesh) m.userData.mat.dispose(); this.gm?.userData.mat.dispose(); }
}
