// How somebody with a gun carries himself: which boot stands where, when it lifts, how low the hips are and how the body leans. No drawing here.
// A boot that stands stays on its spot of the floor until it is its turn to lift, so nobody slides: the steps come from where the body really goes, and starting, stopping and turning round take real steps too. people.js bends the legs to it.
// Everything is in metres on the floor of the house. Forward at yaw 0 is +z, and his left is +x.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k;
export const BALL = 0.125, HEEL = 0.055; // from the ankle to the ball of the foot and to the heel
// How they carry themselves. drop: how bent the knees are. lean: forward from the hips. wide, fore: how the feet stand. step: length of a step. lift: how high a boot comes. sway: how much the weight goes from side to side. bob: how much he bounces. blade: how far his hips turn away. low: how far the lowered gun points down. cant: how far he tips a pistol over. one: a pistol in one hand.
export const WAYS = {
  op: { drop: 0.1, lean: 0.17, wide: 0.135, fore: 0.17, step: 0.94, lift: 0.055, sway: 0.2, bob: 0, blade: 0.3, low: -0.66, cant: 0, one: 0 }, // your team: low and smooth, the gun as if on rails
  pros: { drop: 0.085, lean: 0.14, wide: 0.13, fore: 0.15, step: 0.98, lift: 0.055, sway: 0.24, bob: 0.004, blade: 0.38, low: -0.75, cant: 0, one: 0 },
  gang: { drop: 0.02, lean: 0.02, wide: 0.16, fore: 0.09, step: 1.16, lift: 0.075, sway: 0.75, bob: 0.02, blade: 0.5, low: -1.05, cant: 0.75, one: 1 }, // loose and upright, never still
  dug: { drop: 0.13, lean: 0.3, wide: 0.19, fore: 0.14, step: 0.86, lift: 0.06, sway: 0.5, bob: 0.01, blade: 0.12, low: -0.8, cant: 0, one: 0 }, // heavy and bent low, feet wide
  man: { drop: 0.04, lean: 0.08, wide: 0.145, fore: 0.11, step: 1.05, lift: 0.065, sway: 0.5, bob: 0.012, blade: 0.35, low: -0.95, cant: 0.12, one: 0 },
  civ: { drop: 0.012, lean: 0, wide: 0.105, fore: 0.04, step: 1.08, lift: 0.06, sway: 0.5, bob: 0.01, blade: 0, low: 0, cant: 0, one: 0 }, // residents: only the steps, the rest is as recorded
};
export class Stride {
  constructor(way = WAYS.op) { this.way = way; this.foot = [0, 1].map(() => ({ x: 0, y: 0, z: 0, yaw: 0, tip: 0, air: false, s: 0, dur: 0.3, up: 0, t: 9, fx: 0, fy: 0, fz: 0, fyaw: 0, ftip: 0, g: 0 })); this.vx = this.vz = 0; this.ax = this.az = 0; this.low = this.kneel = 0; this.pel = 0; this.hx = this.hz = 0; this.roll = 0; this.turn = false; this.wait = 0; this.next = 0; this.go = 0; this.on = false; this.beat = 0; }
  // Puts him down somewhere, feet where they are now ([[x, y, z, yaw], ...]) or where they belong.
  put(o, feet) { this.on = true; this.x = o.x; this.z = o.z; this.pel = o.pel || 0; this.vx = this.vz = this.ax = this.az = this.go = 0; this.turn = false; this.foot.forEach((F, i) => { const h = feet ? feet[i] : [...this.home(i, o, 0), 0].map((v, j, a) => (j === 1 ? o.y : j === 2 ? a[1] : j === 3 ? a[2] : v)); F.x = h[0]; F.y = h[1]; F.z = h[2]; F.yaw = h[3]; F.g = F.y; F.air = false; F.tip = 0; F.up = 0; F.t = 9; }); }
  // Where a boot belongs while he stands: [x, z, yaw]. go: 0 standing, 1 walking, when both feet run along closer lines.
  home(i, o, go) {
    const W = this.way, s = i ? -1 : 1, k = this.kneel, L = this.low, side = this.side || 0, wide = mix(W.wide + 0.03 * L, 0.095 + 0.03 * L, go * (1 - side)), fore = mix(W.fore + 0.05 * L, 0.045, go * (1 - side * 0.6)), a = o.yaw + this.pel;
    let x = s * wide, z = s * fore - 0.01, y = i ? mix(-0.5, -0.12, go) : mix(0.12, 0.05, go); if (k > 0) { x = mix(x, s * 0.15, k); z = mix(z, i ? -0.41 : 0.33, k); y = mix(y, i ? -0.12 : 0.1, k); }
    const c = Math.cos(a), q = Math.sin(a); return [o.x + this.hx * 0 + x * c + z * q, o.z - x * q + z * c, a + y];
  }
  lift(i, dur) { const F = this.foot[i]; F.air = true; F.s = 0; F.dur = dur; F.fx = F.x; F.fz = F.z; F.fy = F.y; F.fyaw = F.yaw; F.ftip = F.tip; }
  // o: x, y, z, yaw where he is; pel: how far his hips should be turned from his chest; low and kneel 0 to 1; hurry: somebody is after him; floor(x, z): how high the floor is there.
  step(dt, o) {
    const W = this.way; if (!this.on || dt > 0.15 || Math.hypot(o.x - this.x, o.z - this.z) > 0.6 || Math.abs(o.y - (this.y0 ?? o.y)) > 0.5) { this.low = o.low; this.kneel = o.kneel; this.put(o, this.on ? null : o.feet); this.y0 = o.y; } if (dt <= 1e-5) return this;
    const e = (r) => 1 - Math.exp(-dt * r), vx = (o.x - this.x) / dt, vz = (o.z - this.z) / dt, wx = this.vx, wz = this.vz; this.x = o.x; this.z = o.z; this.y0 = o.y; this.vx += (vx - this.vx) * e(14); this.vz += (vz - this.vz) * e(14); this.ax += ((this.vx - wx) / dt - this.ax) * e(9); this.az += ((this.vz - wz) / dt - this.az) * e(9);
    this.low += (o.low - this.low) * e(7); this.kneel += clamp(o.kneel - this.kneel, -dt * 2.6, dt * 2.6); this.pel += wrap(o.pel - this.pel) * e(8); const v = Math.hypot(this.vx, this.vz), on = v > (this.go > 0.5 ? 0.12 : 0.22); this.go += ((on ? 1 : 0) - this.go) * e(on ? 10 : 7);
    const a = o.yaw + this.pel, dx = v > 0.05 ? this.vx / v : Math.sin(a), dz = v > 0.05 ? this.vz / v : Math.cos(a), f = dx * Math.sin(a) + dz * Math.cos(a), l = dx * Math.cos(a) - dz * Math.sin(a); this.side = (this.side || 0) + ((on ? Math.abs(l) ** 1.5 : 0) - (this.side || 0)) * e(8); this.v = v; this.f = f; this.l = l;
    // how long and how quick the steps are: sideways and backwards they are shorter
    const len = clamp((0.25 + 0.235 * v) * W.step, 0.24, 1.05) * (1 - 0.34 * this.side - (f < 0 ? 0.12 : 0)) * (1 - 0.18 * this.low), part = clamp(0.36 + 0.045 * v, 0.36, 0.49), T = (2 * len) / Math.max(v, 0.25), swing = clamp(T * part, 0.17, 0.42), stay = Math.max(0.05, T - swing), both = Math.max(0, stay - swing) / 2, L = this.foot;
    if (on) {
      if (!this.was) { const back = (F) => (F.x - o.x) * dx + (F.z - o.z) * dz; this.next = L[0].air ? 1 : L[1].air ? 0 : back(L[0]) < back(L[1]) ? 0 : 1; this.wait = 0; } this.turn = false; this.wait -= dt; if (this.wait <= 0 && !L[this.next].air && (!L[1 - this.next].air || L[1 - this.next].s > 0.92)) { this.lift(this.next, swing); this.next = 1 - this.next; this.wait = 9; }
    } else if (!L[0].air && !L[1].air) { // standing: a boot that is too far from where it belongs takes a step, the worse one first
      let w = -1, bad = 0; const far = this.turn ? 0.07 : 0.17, off = this.turn ? 0.2 : 0.62; for (let i = 0; i < 2; i++) { const [x, z, y] = this.home(i, o, 0), d = Math.hypot(x - L[i].x, z - L[i].z) / far, r = Math.abs(wrap(y - L[i].yaw)) / off, m = Math.max(d, r); if (m > bad) { bad = m; w = i; } } if (bad > 1) { this.turn = true; this.lift(w, o.hurry ? 0.19 : 0.27); } else this.turn = false;
    }
    this.was = on; let gx = 0, gz = 0, gw = 0;
    for (let i = 0; i < 2; i++) {
      const F = L[i]; F.t += dt; if (F.air) {
        F.s = Math.min(1, F.s + dt / F.dur); const left = (1 - F.s) * F.dur, ahead = on ? left + stay * (f < -0.3 ? 0.42 : 0.47) : left * 0.5, q = { x: o.x + this.vx * ahead, z: o.z + this.vz * ahead, yaw: o.yaw + (o.spin || 0) * left }, [x, z, y] = this.home(i, q, this.go); if (F.s < 0.86 || F.tx === undefined) { F.tx = x; F.tz = z; F.tyaw = y; F.g = o.floor ? o.floor(x, z) : o.y; }
        const s = F.s, m = soft(s * 1.04 - 0.02), h = Math.hypot(F.tx - F.fx, F.tz - F.fz), rise = F.g - F.fy; F.x = mix(F.fx, F.tx, m); F.z = mix(F.fz, F.tz, m); F.yaw = F.fyaw + wrap(F.tyaw - F.fyaw) * m; F.up = Math.sin(Math.PI * Math.min(1, s * 1.02) ** 0.85) * (W.lift * clamp(0.45 + h, 0.5, 1.25) + 0.015 * v); F.y = F.fy + rise * soft(rise > 0 ? s * 1.8 : s * 1.8 - 0.8) + F.up; // up a step at once, down one late
        const walk = this.go * clamp(f, 0, 1), to = s < 0.35 ? mix(F.ftip, 0.3 * walk, s / 0.35) : mix(0.3 * walk, -0.3 * walk * clamp(v, 0.5, 1.3) + 0.3 * this.go * clamp(-f, 0, 1), soft((s - 0.35) / 0.65)); F.tip = to; if (F.s >= 1) { F.air = false; F.y = F.g; F.up = 0; F.t = 0; F.tx = undefined; this.wait = both; }
      } else { // on the floor: the heel lands first and the boot rolls down, and at the end the heel comes up
        const back = -((F.x - o.x) * dx + (F.z - o.z) * dz), reach = Math.max(0.1, (v * stay) / 2), k = on ? clamp((back / reach - 0.05) / 0.95, 0, 1) : 0, to = k * k * clamp(0.3 + v * 0.42, 0, 0.95) * clamp(f + 0.25, 0, 1); F.tip += ((this.kneel > 0.05 && i ? mix(to, 1.12, soft(this.kneel)) : to) - F.tip) * e(F.t < 0.12 ? 20 : 26); F.y += (F.g - F.y) * e(20); gx += F.x - o.x; gz += F.z - o.z; gw++;
      }
    }
    if (gw) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), x = gx / gw, z = gz / gw, sx = x * c - z * s; this.hx += (clamp(sx * W.sway * (gw === 1 ? 1 : 0.4), -0.06, 0.06) - this.hx) * e(7); } // the weight goes over the leg that stands
    const c = Math.cos(o.yaw), s = Math.sin(o.yaw), al = clamp((this.ax * s + this.az * c) * 0.035, -0.16, 0.16), as = clamp((this.ax * c - this.az * s) * 0.03, -0.12, 0.12); this.acc = (this.acc || 0) + (al - (this.acc || 0)) * e(9); this.acs = (this.acs || 0) + (as - (this.acs || 0)) * e(9); this.beat += dt;
    this.drop = W.drop + 0.23 * this.low * (1 - this.kneel) + 0.012 * Math.min(v, 3) + W.bob * (L[0].air !== L[1].air ? Math.cos(Math.PI * 2 * (L[0].air ? L[0].s : L[1].s)) : 0) * this.go; return this;
  }
  // Where the ankle is when the boot is tipped: it turns round the ball of the foot, or round the heel when the toes are up. ankle: how high it is over the sole. Gives back [ahead, up].
  static ankle(tip, ankle) { const b = tip > 0 ? BALL : -HEEL, c = Math.cos(tip), s = Math.sin(tip); return [b - (b * c - ankle * s), ankle * c + b * s]; }
}
