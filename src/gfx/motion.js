// How everybody walks, stands, turns and runs: real people who were filmed doing it (tools/motion.py). Ten times a second somebody looks through eight minutes of recorded steps, both ways round, for the piece that fits best where he is going and how his feet are now, and goes on from there. No drawing here.
// What is worked out and not recorded: a boot on the floor stays where it is (`foot`), steps get a little longer or shorter to fit his speed, and he takes a step when he has turned too far on the spot.
// Metres; forward at yaw 0 is +z, and his left is +x.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k, ease = (dt, r) => 1 - Math.exp(-dt * r);
// How they carry themselves. Nobody crouches. drop: how far the knees give. lean: forward from the hips. blade: how far the hips turn away from the gun. loose: how much of the swing of the shoulders stays with a gun up. low: how far the lowered gun points down. cant: how far he tips a pistol over. one: a pistol in one hand.
export const WAYS = {
  op: { drop: 0.022, lean: 0.1, blade: 0.36, loose: 0.55, low: -0.62, cant: 0, one: 0 }, // your team: upright, the shoulders a little forward, the gun quiet
  pros: { drop: 0.018, lean: 0.08, blade: 0.4, loose: 0.6, low: -0.75, cant: 0, one: 0 },
  gang: { drop: 0, lean: 0, blade: 0.5, loose: 1, low: -1.05, cant: 0.75, one: 1 },
  dug: { drop: 0.015, lean: 0.1, blade: 0.2, loose: 0.75, low: -0.8, cant: 0, one: 0 },
  man: { drop: 0.005, lean: 0.04, blade: 0.36, loose: 0.9, low: -0.95, cant: 0.12, one: 0 },
  civ: { drop: 0, lean: 0, blade: 0, loose: 1, low: 0, cant: 0, one: 0 }, // residents: just as recorded
};
// ---- turns as [x, y, z, w] in one long list
const mul = (o, i, a, j, b, k) => { const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]; o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const spin = (q, i, x, y, z, o) => { const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
const about = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], inv = (q, i) => [-q[i], -q[i + 1], -q[i + 2], q[i + 3]];
export const JOINTS = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'RightShoulder', 'RightArm', 'RightForeArm', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const N = JOINTS.length, TWIN = JOINTS.map((k) => JOINTS.indexOf(k.startsWith('Left') ? 'Right' + k.slice(4) : k.startsWith('Right') ? 'Left' + k.slice(5) : k)), LEG = [[12, 13, 14, 15], [16, 17, 18, 19]];
// The recorded steps. f: 23 numbers for each picture that say where he goes next and where his feet are; q, h: the pose; c: which foot stands.
export class Moves {
  constructor(buf) {
    const n = new Uint32Array(buf, 0, 1)[0], j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), at = 4 + n, D = j.d; Object.assign(this, { n: j.n, d: D, mean: j.mean, scale: j.scale, ahead: j.ahead.map((a) => a / 30), takes: j.takes });
    this.q = new Int16Array(buf.slice(at + j.at.q, at + j.at.q + j.n * N * 6)); this.h = new Int16Array(buf.slice(at + j.at.h, at + j.at.h + j.n * 6)); this.f = new Int8Array(buf, at + j.at.f, j.n * D); this.c = new Uint8Array(buf, at + j.at.c, j.n);
    this.left = new Uint16Array(j.n); for (const [a, m] of j.takes) for (let i = 0; i < m; i++) this.left[a + i] = m - 1 - i; // how much of the recording is left from here
  }
  raw(i, k) { return this.f[i * this.d + k] / this.scale[k] + this.mean[k]; }
  // The speed over the floor at a picture: [to the left, ahead].
  pace(i) { return [this.raw(i, 3) / this.ahead[1], this.raw(i, 4) / this.ahead[1]]; }
  // What he wants (nine numbers: x, z and turn at three moments) and how he moves now, as this table counts.
  ask(want, i, flip, out) {
    const M = this.mean, S = this.scale, F = [...want]; for (let k = 9; k < this.d; k++) F.push(i < 0 ? M[k] : this.raw(i, k)); if (flip && i >= 0) turnOver(F, 9);
    for (let k = 0; k < this.d; k++) out[k] = (F[k] - M[k]) * S[k]; turnOver(F, 0); for (let k = 0; k < this.d; k++) out[this.d + k] = (F[k] - M[k]) * S[k]; return out;
  }
  cost(Q, o, i) { const f = this.f, D = this.d; let c = 0; for (let k = 0, j = i * D; k < D; k++, j++) { const e = Q[o + k] - f[j]; c += e * e; } return c; }
  // The best place to go on from: [picture, mirrored, how far off]. Every sixteen pictures share a box round them, so most of the table is passed over at one look.
  find(Q, most = 1e12) {
    const f = this.f, D = this.d, L = this.left, G = this.box ||= this.boxes(); let best = most, at = -1, flip = 0; for (let b = 0, n = 0; b < this.n; b += 16, n += 18) for (let o = 0; o <= D; o += D) {
      let far = 0; for (let k = 0; k < 9; k++) { const q = Q[o + k], e = q < G[n + k] ? G[n + k] - q : q > G[n + 9 + k] ? q - G[n + 9 + k] : 0; far += e * e; } if (far >= best) continue;
      for (let i = b, j = b * D, to = Math.min(this.n, b + 16); i < to; i += 2, j += 2 * D) { if (L[i] < 10) continue; let c = 0, k = 0; for (; k < 9; k++) { const e = Q[o + k] - f[j + k]; c += e * e; } if (c >= best) continue; for (; k < D; k++) { const e = Q[o + k] - f[j + k]; c += e * e; } if (c < best) { best = c; at = i; flip = o ? 1 : 0; } }
    } return [at, flip, best];
  }
  boxes() { const f = this.f, D = this.d, m = Math.ceil(this.n / 16), G = new Int16Array(m * 18); for (let b = 0; b < m; b++) for (let k = 0; k < 9; k++) { let lo = 999, hi = -999; for (let i = b * 16; i < Math.min(this.n, b * 16 + 16); i += 2) { const v = f[i * D + k]; lo = Math.min(lo, v); hi = Math.max(hi, v); } G[b * 18 + k] = lo; G[b * 18 + 9 + k] = hi; } return G; }
}
// The same movement seen in a mirror; from is the first number that is looked at.
function turnOver(F, from) { if (!from) for (const k of [0, 2, 3, 5, 6, 8]) F[k] = -F[k]; F[9] = -F[9]; for (let k = 0; k < 6; k++) { const s = k % 3 ? 1 : -1, a = F[11 + k] * s; F[11 + k] = F[17 + k] * s; F[17 + k] = a; } }
const BACK = 0.92, SIDE = 0.86, AHEAD = 4.2, Q_ = new Float32Array(64), a_ = [0, 0, 0], b_ = [0, 0, 0], q_ = new Float32Array(4);
export class Mover {
  // J: where the joints of this body are at rest, as [x, y, z] by JOINTS.
  constructor(db, J, way = WAYS.op) {
    this.db = db; this.J = J; this.way = way; this.q = new Float32Array(N * 4); this.o = new Float32Array(N * 4); this.w = new Float32Array(N * 4); this.T = J.map(() => [0, 0, 0]); this.hip = [0, 0, 0]; this.ho = [0, 0, 0]; this.on = false; this.go = 0; this.v = this.vx = this.vz = 0; this.f = 0; this.flip = 0; this.rate = 1; this.warp = 1; this.next = 0; this.pel = 0; this.ry = 0; this.vr = 0; this.fade = 9; this.back = false; this.turn = false; this.off = 0; this.sunk = 0; this.age = 0;
    this.foot = [0, 1].map(() => ({ x: 0, y: 0, z: 0, q: new Float32Array([0, 0, 0, 1]), lock: false, lx: 0, lz: 0, lyaw: 0, o: [0, 0], ov: [0, 0], oy: 0, g: 0, t: -1, k: 0, tx: 0, tz: 0, ty: 0 })); this.leg = LEG.map(([U, K, F]) => dist(J[U], J[K]) + dist(J[K], J[F]));
  }
  // o: x, y, z where he is, face the way his chest and gun look, armed, still (0 to 1: how much he should stand like somebody with a gun), floor(x, z).
  step(dt, o) {
    const db = this.db, W = this.way, P = this; if (!P.on || dt > 0.6 || Math.hypot(o.x - P.sx, o.z - P.sz) > 0.35 + dt * 5) this.put(o); P.sx = o.x; P.sz = o.z; if (dt <= 1e-5) return P; const blink = dt > 0.1; P.age += dt;
    // the body follows with a little weight, so nobody is at full speed from one picture to the next
    { const k = ease(dt, 15), x = P.x + (o.x - P.x) * k, z = P.z + (o.z - P.z) * k, e = ease(dt, 22); P.vx += ((x - P.x) / dt - P.vx) * e; P.vz += ((z - P.z) / dt - P.vz) * e; P.tx = (o.x - (P.ox ?? o.x)) / dt; P.tz = (o.z - (P.oz ?? o.z)) / dt; P.ox = o.x; P.oz = o.z; P.x = x; P.z = z; P.wx = (P.wx ?? P.tx) + (P.tx - (P.wx ?? P.tx)) * ease(dt, 24); P.wz = (P.wz ?? P.tz) + (P.tz - (P.wz ?? P.tz)) * ease(dt, 24); }
    const v = (P.v = Math.hypot(P.vx, P.vz)), want = Math.hypot(P.wx, P.wz), on = want > (P.go > 0.5 ? 0.12 : 0.2); P.go += ((on ? 1 : 0) - P.go) * ease(dt, on ? 9 : 6);
    // which way his hips go: along with his steps as far as his back can turn, backwards when he backs off
    let pel; if (on) { const a = wrap(Math.atan2(P.wx, P.wz) - o.face); P.back = Math.abs(a) > (P.back ? 1.75 : 2.05) && want < 2.4; const b = P.back ? wrap(a - Math.PI) : a, m = want > 2.2 ? 1.25 : 0.95; pel = clamp(b * (want > 2.2 ? 0.95 : 0.62), -m, m) - W.blade * 0.3 * o.still * (1 - Math.min(1, Math.abs(b))); P.turn = true; } else { pel = -W.blade * o.still; const d = Math.abs(wrap(o.face + pel - P.ry)); P.off = d > 0.32 ? P.off + dt : 0; if (d > 0.62 || P.off > 1.1) P.turn = true; else if (d < 0.05) P.turn = false; }
    P.pel = pel; { const d = wrap(o.face + pel - P.ry), to = P.turn ? clamp(d * (on ? 9 : 6), -5.2, 5.2) : 0; P.vr += (to - P.vr) * ease(dt, 16); if (blink) { P.ry = o.face + pel; P.vr = 0; } P.ry += P.vr * dt; }
    // where he will be in a moment, seen from his hips, within what was recorded
    const c = Math.cos(P.ry), s = Math.sin(P.ry), wf = P.wx * s + P.wz * c, wl = P.wx * c - P.wz * s, lim = Math.min(1, 1 / Math.max(1e-6, Math.hypot(wl / SIDE, wf / (wf < 0 ? BACK : AHEAD)))), vf = P.vx * s + P.vz * c, vl = P.vx * c - P.vz * s, D = wrap(o.face + pel - P.ry) * (P.turn ? 1 : 0), F = []; const tl = on ? wl * lim : 0, tf = on ? wf * lim : 0;
    for (const T of db.ahead) { const k = (1 - Math.exp(-9 * T)) / 9; F.push(tl * T + (vl * lim - tl) * k, tf * T + (vf * lim - tf) * k, clamp(D * (1 - Math.exp(-5 * T)), -2.4 * T, 2.4 * T)); }
    // go on in the recording, and look for a better place now and then
    const p = db.pace(Math.floor(P.f)), pv = Math.hypot(p[0], p[1]), fit = on && pv > 0.25 ? clamp(v / pv, 0.78, 1.5) : 1; P.rate += (fit - P.rate) * ease(dt, 8); P.f += dt * 30 * P.rate; P.next -= dt; const end = db.left[Math.floor(P.f)] < 3 || Math.floor(P.f) - P.f0 > P.room, odd = Math.abs(tl - (P.al || 0)) + Math.abs(tf - (P.af || 0)) > 0.5 || (P.turn && !on) !== P.spun;
    if (end || P.next <= 0 || (odd && P.next < 0.07)) { P.next = 0.1 + Math.random() * 0.04; P.al = tl; P.af = tf; P.spun = P.turn && !on; const i = end ? Math.max(P.f0, Math.min(Math.floor(P.f), P.f0 + P.room)) : Math.floor(P.f); db.ask(F, i, P.flip, Q_); const now = end ? 1e12 : db.cost(Q_, P.flip ? db.d : 0, i), [at, flip] = db.find(Q_, end ? 1e12 : now * 0.86 - 60); if (at >= 0 && (Math.abs(at - i) > 5 || flip !== P.flip)) this.jump(at, flip); }
    this.pose(dt); P.fade += dt; P.warp += ((on && pv > 0.2 ? clamp(v / (pv * P.rate), 0.55, 1.55) : 1) - P.warp) * ease(dt, 10); P.dx = v > 0.1 ? vl / v : 0; P.dz = v > 0.1 ? vf / v : 1; this.stand(dt, o, blink); return P;
  }
  // Somewhere new, or seen again after a while: he stands (or walks) there as if he had never been away.
  put(o) { this.x = this.sx = this.ox = o.x; this.z = this.sz = this.oz = o.z; this.vx = this.vz = this.wx = this.wz = this.vr = 0; this.ry = o.face - this.way.blade * o.still; this.fade = 9; const db = this.db, Q = db.ask([0, 0, 0, 0, 0, 0, 0, 0, 0], -1, 0, Q_), L = []; if (!db.rest) { for (let i = 0; i < db.n; i += 3) if (db.left[i] > 45) L.push([db.cost(Q, 0, i) , i]); db.rest = L.filter((q) => Math.abs(db.raw(q[1], 6)) + Math.abs(db.raw(q[1], 7)) + Math.abs(db.raw(q[1], 9)) + Math.abs(db.raw(q[1], 10)) < 0.09 && db.c[q[1]] === 3).map((q) => q[1]); } this.at(db.rest[Math.floor(Math.random() * db.rest.length)] ?? 0, Math.random() < 0.5 ? 1 : 0); this.pose(0); for (const F of this.foot) { F.lock = false; F.o[0] = F.o[1] = F.ov[0] = F.ov[1] = F.oy = 0; F.t = -1; F.g = o.y; F.fresh = 1; } this.on = true; this.turn = false; }
  at(i, flip) { this.f = this.f0 = i; this.room = this.db.left[i] - 2; this.flip = flip; }
  // From one place of the recording to another: the difference melts away in a quarter of a second.
  jump(i, flip) { const was = this.q.slice(), h = [...this.hip]; this.at(i, flip); const t = this.toes?.slice(); this.fade = 9; this.pose(0); for (let k = 0; k < N * 4; k += 4) mul(this.o, k, was, k, inv(this.q, k), 0); for (let k = 0; k < N * 4; k += 4) if (this.o[k + 3] < 0) for (let j = 0; j < 4; j++) this.o[k + j] = -this.o[k + j]; for (let j = 0; j < 3; j++) this.ho[j] = h[j] - this.hip[j]; this.fade = 0; if (t) this.toes = t; }
  pose(dt = 0) {
    const { q, h } = this.db, i = Math.floor(this.f), j = Math.min(i + 1, i + this.db.left[i]), u = this.f - i, s = 1 / 32767, fl = this.flip, O = this.q, size = this.J[0][1], y = 13, k = this.fade < 0.6 ? (1 + y * this.fade) * Math.exp(-y * this.fade) : 0;
    for (let n = 0; n < N; n++) { const m = (fl ? TWIN[n] : n) * 3, a = i * N * 3 + m, b = j * N * 3 + m, e = n * 4; let x = q[a] * s, Y = q[a + 1] * s, z = q[a + 2] * s; const w = Math.sqrt(Math.max(0, 1 - x * x - Y * Y - z * z)); let X = q[b] * s, V = q[b + 1] * s, Z = q[b + 2] * s, G = Math.sqrt(Math.max(0, 1 - X * X - V * V - Z * Z)); const g = x * X + Y * V + z * Z + w * G < 0 ? -u : u; x = x * (1 - u) + X * g; Y = Y * (1 - u) + V * g; z = z * (1 - u) + Z * g; G = w * (1 - u) + G * g; const l = 1 / Math.hypot(x, Y, z, G); O[e] = x * l; O[e + 1] = (fl ? -Y : Y) * l; O[e + 2] = (fl ? -z : z) * l; O[e + 3] = G * l;
      if (k > 0.002) { const x = this.o[e] * k, y = this.o[e + 1] * k, z = this.o[e + 2] * k, w = 1 - (1 - this.o[e + 3]) * k, l = 1 / Math.hypot(x, y, z, w); q_[0] = x * l; q_[1] = y * l; q_[2] = z * l; q_[3] = w * l; mul(O, e, q_, 0, [O[e], O[e + 1], O[e + 2], O[e + 3]], 0); } }
    // the markers on the toes flickered now and then, so toes follow with a little weight
    for (const n of [15, 19]) { const e = n * 4, L = this.toes ||= new Float32Array(N * 4), r = dt ? ease(dt, 20) : 1, g = L[e] * O[e] + L[e + 1] * O[e + 1] + L[e + 2] * O[e + 2] + L[e + 3] * O[e + 3] < 0 ? -1 : 1; let m = 0; for (let a = e; a < e + 4; a++) { L[a] = L[a] * g * (1 - r) + O[a] * r; m += L[a] * L[a]; } m = 1 / Math.sqrt(m); for (let a = e; a < e + 4; a++) O[a] = L[a] *= m; }
    for (let n = 0; n < 3; n++) { const v = ((h[i * 3 + n] * (1 - u) + h[j * 3 + n] * u) / 16384) * size; this.hip[n] = (n === 0 && fl ? -v : v) + (k > 0.002 ? this.ho[n] * k : 0); }
  }
  // The ankle, when the boot is tipped by k over its toes.
  tip(F, x, z, up, along, side, k, fx, fz, lx, lz) { const c = Math.cos(k), s = Math.sin(k), a = along * c + up * s, y = up * c - along * s; F.x = x + fx * a + lx * side; F.z = z + fz * a + lz * side; F.y = F.base + y; }
  // Puts the boots on the floor and the hips where both legs reach.
  stand(dt, o, blink) {
    const { J, T, w, hip } = this, P = this, W = P.way, R = about(P.ry), idle = (1 - P.go) * o.still, foot = P.foot, bits = P.db.c[Math.floor(P.f)], sit = P.go < 0.35 && !P.turn; mul(w, 0, R, 0, P.q, 0); const lift = hip[1] - W.drop; let top = 0;
    for (const i of [0, 1]) {
      const [U, K, A, B] = LEG[i], F = foot[i], S = i ? -1 : 1; let par = 0; T[0][0] = hip[0]; T[0][1] = lift; T[0][2] = hip[2]; let px = hip[0], pz = hip[2], py = lift; { const c = Math.cos(P.ry), s = Math.sin(P.ry); T[0][0] = px * c + pz * s; T[0][2] = pz * c - px * s; } for (const n of [U, K, A, B]) { mul(w, n * 4, w, par * 4, P.q, n * 4); const j = J[n], p = J[par]; spin(w, par * 4, j[0] - p[0], j[1] - p[1], j[2] - p[2], a_); T[n][0] = T[par][0] + a_[0]; T[n][1] = T[par][1] + a_[1]; T[n][2] = T[par][2] + a_[2]; par = n; }
      // steps as long as his speed asks for, and one foot ahead of the other while he stands with a gun
      const c = Math.cos(P.ry), s = Math.sin(P.ry), dx = P.dx * c + P.dz * s, dz = P.dz * c - P.dx * s, m = (T[A][0] - T[U][0]) * dx + (T[A][2] - T[U][2]) * dz, e = m * (P.warp - 1) * P.go, bx = S * o.still * (0.022 + 0.045 * (1 - P.go)), bz = S * 0.1 * idle, ax = dx * e + bx * c + bz * s, az = dz * e + bz * c - bx * s; const bx0 = P.x + T[B][0] + ax, bz0 = P.z + T[B][2] + az; spin(w, A * 4, 0, 0, 1, b_); const yaw = Math.atan2(b_[0], b_[2]), con = !!(bits & (P.flip ? 2 - i : 1 + i)) || (sit && P.go < 0.1 && T[B][1] < J[B][1] + 0.035); let x = bx0, z = bz0, turnBy = 0, up = 0; const hx = (bx0 - (F.px ?? bx0)) / dt, hz = (bz0 - (F.pz ?? bz0)) / dt; F.px = bx0; F.pz = bz0;
      if (blink || F.fresh) { F.lock = false; F.o[0] = F.o[1] = F.ov[0] = F.ov[1] = F.oy = 0; F.t = -1; if (con) { F.lock = true; F.lx = x; F.lz = z; F.lyaw = yaw; } }
      else if (F.t >= 0) { /* a step he takes to stand better */ F.t += dt / 0.34; const k = soft(F.t), n = 1 - k; x += F.o[0] * n; z += F.o[1] * n; turnBy = F.oy * n; up = Math.sin(Math.PI * clamp(F.t, 0, 1)) * 0.055; if (F.t >= 1) { F.t = -1; F.o[0] = F.o[1] = F.ov[0] = F.ov[1] = F.oy = 0; if (con) { F.lock = true; F.lx = x; F.lz = z; F.lyaw = yaw; } } }
      else {
        if (!F.lock) { const y = 15, E = Math.exp(-y * dt); for (const n of [0, 1]) { const q = F.ov[n] + F.o[n] * y; F.o[n] = (F.o[n] + q * dt) * E; F.ov[n] = (F.ov[n] - q * y * dt) * E; } F.oy *= Math.exp(-dt * 11); x += F.o[0]; z += F.o[1]; turnBy = F.oy; if (con) { F.lock = true; F.lx = x; F.lz = z; F.lyaw = yaw + turnBy; } }
        if (F.lock) { F.o[0] = F.lx - bx0; F.o[1] = F.lz - bz0; F.oy = wrap(F.lyaw - yaw); const far = Math.hypot(F.o[0], F.o[1]), O = foot[1 - i], calm = sit && O.lock && O.t < 0, bad = calm ? Math.max(far / 0.1, Math.abs(F.oy) / 0.4) : 0; F.bad = bad;
          if (!con || far > 0.34 || Math.abs(F.oy) > 1) { F.lock = false; F.ov[0] = clamp(-hx, -3, 3) * 0.5; F.ov[1] = clamp(-hz, -3, 3) * 0.5; } else if (bad > 1 && bad >= (O.bad || 0) && P.age - (O.done || 0) > 0.12) { F.lock = false; F.t = 0; F.done = P.age + 0.34; } x = F.lx; z = F.lz; turnBy = F.oy; }
      }
      F.fresh = 0; F.k += ((F.lock ? 1 : 0) - F.k) * ease(dt, 18); // where the floor is under him, a step ahead while the boot is in the air
      const g = o.floor ? o.floor(x + (F.lock ? 0 : hx * 0.07), z + (F.lock ? 0 : hz * 0.07)) : o.y; F.g += (g - F.g) * (blink ? 1 : ease(dt, g > F.g ? 26 : F.lock ? 26 : 11)); const low = T[B][1] < J[B][1] ? J[B][1] - T[B][1] : (J[B][1] - T[B][1]) * F.k;
      F.tx = x; F.tz = z; const C = Math.cos(turnBy), N_ = Math.sin(turnBy), vx = T[A][0] - T[B][0], vz = T[A][2] - T[B][2]; F.x = x + vx * C + vz * N_; F.z = z + vz * C - vx * N_; F.y = F.g + T[A][1] + low + up; F.base = F.g + T[B][1] + low + up; mul(F.q, 0, about(turnBy), 0, w, A * 4); F.toe = turnBy;
      // a leg that gets too short lifts its heel, over the toes, before it pulls the hips down
      const ux = P.x + T[U][0], uz = P.z + T[U][2], uy = o.y + T[U][1], r = P.leg[i] * 0.9995, gap = (h) => Math.hypot(ux - F.x, uy - h - F.y, uz - F.z) - r; { const lx = Math.cos(yaw + turnBy), lz = -Math.sin(yaw + turnBy), fx = -lz, fz = lx, rx = F.x - x, rz = F.z - z, ry = F.y - (F.g + T[B][1] + low + up), along = rx * fx + rz * fz, side = rx * lx + rz * lz; let k = 0; if (F.lock || F.heel > 0.01) for (; k < 0.7; k += 0.05) { this.tip(F, x, z, ry, along, side, k, fx, fz, lx, lz); if (gap(P.sunk) < 0.004) break; } F.heel = (F.heel || 0) + (k - (F.heel || 0)) * ease(dt, k > F.heel ? 30 : 12); this.tip(F, x, z, ry, along, side, F.heel, fx, fz, lx, lz); if (F.heel > 0.005) { const h = Math.sin(F.heel / 2), Z = [F.q[0], F.q[1], F.q[2], F.q[3]]; mul(F.q, 0, [lx * h, 0, lz * h, Math.cos(F.heel / 2)], 0, Z, 0); } if (F.lock && F.heel > 0.55) { F.lock = false; F.ov[0] = clamp(-hx, -3, 3) * 0.5; F.ov[1] = clamp(-hz, -3, 3) * 0.5; } }
      const hx_ = ux - F.x, hz_ = uz - F.z, reach = F.y + Math.sqrt(Math.max(0.05, r * r - hx_ * hx_ - hz_ * hz_)); top = Math.max(top, uy - reach);
    }
    top = Math.min(top, o.floor ? 0.13 : 0.06); P.sunk += (top - P.sunk) * (blink ? 1 : ease(dt, top > P.sunk ? 9 : 6)); P.hipY = lift - P.sunk;
  }
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
