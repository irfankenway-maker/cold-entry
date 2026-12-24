// You: walking, crouching, leaning, aiming, firing, reloading and changing guns.
import { clamp } from './rules.js';
import { KIT, VESTS, carry, fit } from './guns.js';
import { isDay } from '../house/hours.js';
export const STAND = 1.64, LOW = 1.02;
export class Player {
  constructor(raid, at, kit = KIT(), sel = {}) {
    this.r = raid; Object.assign(this, { x: at.x, y: at.y, z: at.z, yaw: at.yaw, pitch: 0, vx: 0, vz: 0, vy: 0, eye: STAND, crouch: false, sprint: false, lean: 0, ads: 0, hp: 100, dead: false, block: 0, torch: false, ir: true, nvg: !isDay(raid.h?.time), fired: -9, still: 0, stride: 0, healAt: 0, kx: 0, ky: 0 });
    this.kit = kit; this.vest = VESTS[kit.vest] || VESTS.none; this.guns = [kit.main, kit.side || 'pistol'].map((k, i) => carry(fit(k, kit.fit[k]), !i && kit.pouch === 'mag' ? 1 : 0)); this.sel = { ...sel }; this.at = 0; this.sw = null; this.pump = null; this.askFire = 0; this.askLoad = 0; this.rl = null; this.tie = null; this.heat = 0; this.shots = 0; this.lift = 0; this.speed = 0; this.side = 0; this.pickD = null; this.ground = true; this.flash = 2 + (kit.pouch === 'flash' ? 1 : 0); this.charges = 2 + (kit.pouch === 'charge' ? 1 : 0); this.toss = null; this.setD = null; this.mend = null; this.fix = null; this.daze = 0; this.busyHands = false;
  }
  get out() { return this.dead; }
  // The white light gives you away. The night-vision lamp can only be seen through goggles.
  get lit() { return this.torch && !this.nvg && this.G.lamp; }
  // Is anything shining? With goggles on it is the laser box, without them the lamp, if the gun has them.
  get beam() { return this.nvg ? this.ir && this.G.laser : this.torch && this.G.lamp; }
  get height() { return this.eye + 0.1; }
  // Where your eyes are, with the lean.
  head() { const L = this.lean * 0.3, up = -Math.abs(this.lean) * 0.05; return [this.x - Math.cos(this.yaw) * L, this.y + this.eye + up, this.z + Math.sin(this.yaw) * L]; }
  aim() { const y = this.yaw + this.kx, p = clamp(this.pitch + this.ky, -1.5, 1.5), c = Math.cos(p); return [Math.sin(y) * c, Math.sin(p), Math.cos(y) * c]; }
  step(dt, I) {
    const r = this.r, w = r.world; if (this.dead) return; this.yaw = I.yaw; this.pitch = clamp(I.pitch, -1.45, 1.45);
    let mx = I.mx || 0, my = I.my || 0; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
    // Pressing sprint while crouched stands you up and runs.
    if (I.crouchTap) { this.crouch = !this.crouch; if (this.crouch) this.sprint = false; if (!this.crouch && this.low()) this.crouch = true; } if (I.crouchHold !== undefined && I.crouchHold !== null) this.crouch = I.crouchHold || (this.crouch && this.low());
    const go = my > 0.35 && ml > 0.6; if (I.sprint && go && !I.fire && !I.ads) { if (this.crouch && !this.low()) this.crouch = false; if (!this.crouch) { this.sprint = true; if (this.rl?.shell) this.rl.stop = 1; } } else this.sprint = false;
    this.daze = Math.max(0, this.daze - dt * (this.daze > 0.6 ? 0.2 : 0.3)); this.busyHands = !!(this.tie || this.pickD || this.mend || this.fix); const ads = I.ads && !this.sprint && !this.busyHands && !this.toss && !this.sw && !(this.rl && !this.rl.ready); this.ads += ((ads && this.block < 0.6 ? 1 : 0) - this.ads) * (1 - Math.exp(-dt * 14 * this.G.quick)); const want = this.crouch ? LOW : STAND; this.eye += (want - this.eye) * (1 - Math.exp(-dt * 9));
    // lean, as far as there is room
    { let L = clamp(I.lean || 0, -1, 1); if (this.sprint) L = 0; if (L) { const s = Math.sign(L), dx = -Math.cos(this.yaw) * s, dz = Math.sin(this.yaw) * s, h = w.ray(this.x, this.y + this.eye, this.z, dx, 0, dz, 0.6), d = r.doors.ray(this.x, this.y + this.eye, this.z, dx, 0, dz, 0.6), t = Math.min(h ? h.t : 9, d ? d.t : 9); L = s * Math.min(Math.abs(L), clamp((t - 0.16) / 0.3, 0, 1)); } this.lean += (L - this.lean) * (1 - Math.exp(-dt * 10)); for (let i = 0; i < 7 && Math.abs(this.lean) > 0.01 && !this.roomy(); i++) this.lean *= i < 6 ? 0.7 : 0; }
    const top = (this.busyHands ? 0 : this.sprint ? 4.5 : this.crouch ? 1.35 : 2.45 * (1 - 0.42 * this.ads)) * this.vest.speed, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), wx = (sy * my - cy * mx) * top, wz = (cy * my + sy * mx) * top * 1, k = 1 - Math.exp(-dt * (this.sprint ? 7 : 11)); this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k;
    r.doors.yieldTo(this, dt); const x0 = this.x, z0 = this.z, d = Math.hypot(this.vx, this.vz) * dt, n = Math.max(1, Math.ceil(d / 0.08)); for (let i = 0; i < n; i++) { this.x += (this.vx * dt) / n; this.z += (this.vz * dt) / n; this.solid(ml > 0.1); }
    const mvx = (this.x - x0) / dt, mvz = (this.z - z0) / dt; this.speed = Math.hypot(mvx, mvz); if (this.speed < Math.hypot(this.vx, this.vz) * 0.5) { this.vx = mvx; this.vz = mvz; } this.side = clamp((-cy * mvx + sy * mvz) / 2.4, -1, 1);
    // Running into a shut door bursts it open.
    if (this.sprint && my > 0.5) for (const D of r.doors.list) if (D.d.open < 0.3 && Math.abs(D.y - this.y) < 0.5 && r.doors.gap(D, this.x, this.z) < 0.55 && (D.x - this.x) * sy + (D.z - this.z) * cy > 0.05) { r.doors.kick(D, 'me'); this.sprint = false; this.vx *= 0.3; this.vz *= 0.3; r.emit('bash', {}); }
    // floor and steps
    { let f = -9, mat = 'floor'; const R = 0.13; w.near(this.x - R, this.y - 0.7, this.z - R, this.x + R, this.y + 0.36, this.z + R, (b) => { if (b.y1 <= this.y + 0.36 && b.y1 > f && !b.rail) { f = b.y1; mat = b.mat; } }); if (this.y > f + 0.02) { this.vy -= 9.8 * dt; const drop = this.y - f; if (drop < 0.32 && this.vy > -2.5) this.y = Math.max(f, this.y - dt * 3.4); else this.y = Math.max(f, this.y + this.vy * dt); if (this.y === f) { if (this.vy < -3) r.emit('land', { v: -this.vy }); this.vy = 0; } } else { this.y += Math.min(f - this.y, dt * 3.6); this.vy = 0; } this.under = mat; }
    this.stride += this.speed * dt; const len = this.sprint ? 1.25 : this.crouch ? 0.62 : 0.78; if (this.stride > len) { this.stride = 0; const loud = (this.sprint ? 8 : this.crouch ? 0.9 : 1.2 + this.speed * 1.1) * this.vest.step; r.emit('step', { who: 'me', x: this.x, y: this.y, z: this.z, loud: loud / 8, mat: this.under }); if (this.speed > 0.3) r.noise(this.x, this.y, this.z, loud, 'step', 'me'); }
    // the barrel comes up when something is right in front of it
    { const [hx, hy, hz] = this.head(), [ax, ay, az] = this.aim(), h = w.ray(hx, hy - 0.08, hz, ax, ay, az, 1.1, (b) => b.rail), q = r.doors.ray(hx, hy - 0.08, hz, ax, ay, az, 1.1), t = Math.min(h ? h.t : 9, q ? q.t : 9), b = clamp((0.74 - t) / 0.26, 0, 1); this.block += (b - this.block) * (1 - Math.exp(-dt * 12)); }
    // recoil settles
    { const f = Math.exp(-dt * 7.5); this.kx *= f; this.ky *= f; this.heat = Math.max(0, this.heat - dt * 3.2); }
    if (I.light) { const k = this.nvg ? 'ir' : 'torch'; if (this.nvg ? this.G.laser : this.G.lamp) { this[k] = !this[k]; r.emit('switch', { on: this[k] }); } else r.emit('none', { k: 'light' }); } if (I.nvg) { this.nvg = !this.nvg; r.emit('nvg', { on: this.nvg }); }
    this.gun(dt, I); this.hands(dt, I); this.throwing(dt, I); if (I.shout) r.shout(); const O = r.team?.orders; this.point = I.tell && O?.ready ? O.look() : null; if (I.give && O) O.give(I.give);
    const H = r.L.heal; if (this.hp < H && r.time > this.healAt) this.hp = Math.min(H, this.hp + dt * 7);
  }
  // Is there a little air around your head? Closer than this and the picture would cut into the wall.
  roomy() { const R = 0.115, [x, y, z] = this.head(); let ok = true; this.r.world.near(x - R, y - R, z - R, x + R, y + R, z + R, () => { ok = false; }); if (ok) for (const D of this.r.doors.list) { if (Math.abs(this.y - D.y) > 1.6 || Math.hypot(x - D.hx, z - D.hz) > D.w + 0.3) continue; const [ux, uz] = this.r.doors.dir(D), t = clamp((x - D.hx) * ux + (z - D.hz) * uz, 0, D.w); if (Math.hypot(x - D.hx - ux * t, z - D.hz - uz * t) < R + 0.02) return false; } return ok; }
  low() { let hit = false; this.r.world.near(this.x - 0.2, this.y + 1.15, this.z - 0.2, this.x + 0.2, this.y + 1.74, this.z + 0.2, (b) => { if (b.mat !== 'glass') hit = true; }); return hit; }
  solid(push) {
    const R = 0.21, w = this.r.world; for (let k = 0; k < 3; k++) { let moved = false; w.near(this.x - R, this.y + 0.37, this.z - R, this.x + R, this.y + this.eye + 0.1, this.z + R, (b) => { const qx = clamp(this.x, b.x0, b.x1), qz = clamp(this.z, b.z0, b.z1); let dx = this.x - qx, dz = this.z - qz, d = Math.hypot(dx, dz); if (d >= R) return; if (d < 1e-6) { const e = [this.x - b.x0, b.x1 - this.x, this.z - b.z0, b.z1 - this.z], i = e.indexOf(Math.min(...e)); if (i === 0) this.x = b.x0 - R; if (i === 1) this.x = b.x1 + R; if (i === 2) this.z = b.z0 - R; if (i === 3) this.z = b.z1 + R; } else { this.x = qx + (dx / d) * R; this.z = qz + (dz / d) * R; } moved = true; }); if (!moved) break; }
    this.r.doors.keep(this, R, push); for (const p of this.r.people) if (!p.flat && Math.abs(p.y - this.y) < 1) { const dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz), R2 = 0.42 - 0.42 * clamp((p.squeeze || 0) * 1.6 - 0.5, 0, 1); if (d < 0.46) p.squeezed = this.r.time; if (d < R2 && d > 1e-5) { p.squeeze = (p.squeeze || 0) + (push ? 0.017 : 0); this.x += (dx / d) * (R2 - d); this.z += (dz / d) * (R2 - d); } else if (this.r.time - (p.squeezed || 0) > 0.4) p.squeeze = 0; } for (const c of this.r.goal?.solid || []) if (Math.abs(c.y - this.y) < 1) { const dx = this.x - c.x, dz = this.z - c.z, d = Math.hypot(dx, dz), R2 = c.R + 0.19; if (d < R2 && d > 1e-5) { this.x += (dx / d) * (R2 - d); this.z += (dz / d) * (R2 - d); } } for (const m of this.r.team?.list || []) if (!m.out && Math.abs(m.y - this.y) < 1) { const dx = m.x - this.x, dz = m.z - this.z, d = Math.hypot(dx, dz); if (d < 0.42 && d > 1e-5 && !this.r.team.shove(m, (dx / d) * (0.42 - d), (dz / d) * (0.42 - d)) && d < 0.2 && push) { m.squeeze = (m.squeeze || 0) + 0.02; if (m.squeeze < 0.4) { this.x -= (dx / d) * (0.2 - d); this.z -= (dz / d) * (0.2 - d); } } else if (d > 0.5) m.squeeze = 0; } // someone in the way gives way after a moment, so nobody can trap you
    const Y = this.r.out.yard; if (this.z < 0) { this.x = clamp(this.x, Y.x0, Y.x1); this.z = Math.max(this.z, Y.z0); }
  }
  // The gun in your hands. Two are carried: a main one and a pistol.
  get w() { return this.guns[this.at]; }
  get G() { return this.guns[this.at].G; }
  get mags() { return this.w.mags; } get mag() { return this.w.mag; } set mag(n) { this.w.mag = n; } get round() { return this.w.round; } set round(q) { this.w.round = q; } get spare() { return this.w.spare; } get bolt() { return this.w.bolt; } set bolt(q) { this.w.bolt = q; }
  // How the gun in your hands fires now: once a press, or for as long as you hold it.
  get mode() { const G = this.w.G; return G.modes ? (G.modes.includes(this.sel[G.k]) ? this.sel[G.k] : G.modes[0]) : 'semi'; }
  get more() { const w = this.w; return w.G.shells ? w.spare > 0 : w.mags.length > 0; }
  // Puts one gun away and takes out the other. A magazine that was on its way in goes back in the pouch.
  swap(to = 1 - this.at) {
    if (to === this.at && !this.sw) return; if (this.sw) { if (this.sw.to === to) return; if (!this.sw.done) { this.sw = null; this.r.emit('swap', { to: this.at, back: 1 }); return; } } this.stopLoad(); if (this.pump) { const w = this.w; if (!w.round && w.mag > 0) { w.mag--; w.round = true; } this.pump = null; } const a = this.guns[this.at].G, b = this.guns[to].G; this.sw = { t: 0, to, A: a.away / Math.sqrt(a.quick), B: b.draw / Math.sqrt(b.quick) }; this.r.emit('swap', { to, k: b.k, A: this.sw.A, B: this.sw.B });
  }
  stopLoad() { const rl = this.rl, w = this.w; if (!rl) return; if (!rl.shell) { if (!rl.in) w.mags.push(rl.take); else if (!w.round && w.mag > 0) { w.mag--; w.round = true; w.bolt = false; } } this.rl = null; this.r.emit('stopload', {}); }
  gun(dt, I) {
    const r = this.r, S = this.sw; if (S) { S.t += dt; if (!S.done && S.t >= S.A) { S.done = 1; this.at = S.to; } if (S.t >= S.A + S.B) this.sw = null; } if (I.swap !== undefined && I.swap !== null && I.swap !== false && !this.busyHands && !this.toss) this.swap(I.swap === true ? (S ? 1 - S.to : undefined) : I.swap);
    const w = this.w, G = w.G; if (this.rl) this.loading(dt, I); if (this.pump) { this.pump.t += dt / G.pump; if (this.pump.t >= 0.62 && !this.pump.in) { this.pump.in = 1; if (w.mag > 0) { w.mag--; w.round = true; } } if (this.pump.t >= 1) this.pump = null; }
    // A press while the hands are still busy with the pump or the other gun counts a moment later.
    if (I.reload) this.askLoad = 0.7; else if (I.fireTap || I.fire) this.askLoad = 0; else if (this.askLoad > 0) this.askLoad -= dt; if (this.askLoad > 0 && !this.rl && !this.toss && !this.sw && !this.pump && !this.busyHands) { this.askLoad = 0; if (this.more && w.mag < G.mag) this.reload(); }
    // A press a moment too early still counts, for guns that fire once a press.
    if (I.fireTap) this.askFire = 0.16; else if (this.askFire > 0) this.askFire -= dt; if (I.mode && G.modes && !this.sw && !this.toss && !this.busyHands) { const L = G.modes; this.sel[w.k] = L[(L.indexOf(this.mode) + 1) % L.length]; r.emit('mode', { k: w.k, mode: this.mode }); } const pull = this.mode === 'auto' ? I.fire : I.fireTap || this.askFire > 0; if (this.rl?.shell && I.fireTap && w.mag + w.round > 0 && this.rl.stage !== 'off') { this.rl.stage = 'off'; this.rl.t = 0; this.rl.T = G.load[2] * 0.7; this.askFire = 0.6; r.emit('shelloff', { T: this.rl.T }); }
    const can = !this.sprint && this.block < 0.55 && !this.busyHands && !this.toss && !this.sw && !this.pump && !(this.rl && !this.rl.ready); if (pull && can && r.time >= w.next) {
      if (w.round) { this.askFire = 0; w.next = Math.max(w.next + 60 / G.rpm, r.time - dt + 60 / G.rpm); this.fire(); } else if (I.fireTap) { w.next = r.time + 0.2; r.emit('dry', { none: !this.more }); if (!this.rl && this.more && w.mag === 0) this.reload(); else if (!this.more && w.mag === 0) { const o = this.guns[1 - this.at]; if (o.round || o.mag > 0) this.swap(); } }
    } else if (I.fireTap && !w.round && !this.rl && !this.sw && !this.pump && this.more) this.reload();
  }
  reload() {
    const w = this.w, G = w.G; if (G.shells) { this.rl = { shell: 1, t: 0, n: 0, empty: !w.round, stage: 'to', T: G.load[0] }; this.r.emit('reload', { shell: 1, k: w.k, empty: !w.round, T: G.load[0], L: G.load }); return; }
    const i = w.mags.indexOf(Math.max(...w.mags)), take = w.mags.splice(i, 1)[0], empty = !w.round; this.rl = { t: 0, T: G.load[empty ? 1 : 0], empty, take, from: w.mag }; this.r.emit('reload', { empty, T: this.rl.T, k: w.k });
  }
  loading(dt, I) {
    const r = this.r, w = this.w, G = w.G, rl = this.rl;
    if (rl.shell) { // one cartridge at a time, until it is full or you stop
      rl.t += dt / rl.T; if (rl.t < 1) return; rl.t = 0; if (rl.stage === 'to') { rl.stage = 'in'; rl.T = G.load[1]; r.emit('shell', { T: rl.T, n: rl.n }); return; }
      if (rl.stage === 'in') { w.mag++; w.spare--; rl.n++; r.emit('shellin', { n: rl.n }); if (rl.stop || w.mag >= G.mag || w.spare <= 0) { rl.stage = 'off'; rl.T = G.load[2]; r.emit('shelloff', { T: rl.T }); } else { rl.T = G.load[1]; r.emit('shell', { T: rl.T, n: rl.n }); } return; }
      this.rl = null; if (!w.round && w.mag > 0) { this.pump = { t: 0.12 }; w.bolt = false; r.emit('pump', { T: G.pump, at: 0.12, k: w.k, empty: 1 }); } return;
    }
    rl.t += dt / rl.T; if (!rl.out && rl.t > 0.2) { rl.out = 1; if (w.mag > 0) w.mags.push(w.mag); w.mag = 0; } if (!rl.in && rl.t > 0.655) { rl.in = 1; w.mag = rl.take; } if (rl.t >= (rl.empty ? 0.8 : 0.72) && !rl.ready) { rl.ready = 1; if (!w.round && w.mag > 0) { w.mag--; w.round = true; } w.bolt = false; } if (rl.t >= 1) this.rl = null;
  }
  fire() {
    const r = this.r, w = this.w, G = w.G, [hx, hy, hz] = this.head(), a = this.aim(), hip = G.hip * (G.laser && this.nvg && this.ir ? 0.85 : 1), g = (1 - this.ads) * (hip + this.speed * 0.006 + (this.crouch ? -0.005 : 0)) + G.tight + this.heat * 0.002, R = r.rand, u = [Math.cos(this.yaw), 0, -Math.sin(this.yaw)], v = [a[1] * -Math.sin(this.yaw), Math.cos(this.pitch), a[1] * -Math.cos(this.yaw)], off = (m, th) => { const d = [0, 1, 2].map((i) => a[i] + (u[i] * Math.cos(th) + v[i] * Math.sin(th)) * m), l = Math.hypot(...d); return d.map((x) => x / l); }, m = Math.sqrt(R()) * Math.max(0, g), th = R() * 6.283, d = off(m, th);
    this.fired = r.time; this.shots++; r.score.shots++; r.shot = (r.shot || 0) + 1; if (G.pump) { w.round = false; if (w.mag > 0) { this.pump = { t: 0 }; r.emit('pump', { T: G.pump, at: 0, k: w.k }); } else w.bolt = false; } else if (w.mag > 0) w.mag--; else { w.round = false; w.bolt = true; } r.noise(this.x, this.y + 1.4, this.z, G.loud, 'shot', 'me'); r.emit('shot', { who: 'me', from: [hx, hy, hz], dir: d, last: w.bolt, k: w.k, can: G.can });
    if (G.balls) for (let i = 0; i < G.balls; i++) { const q = i ? 0.45 + 0.55 * Math.sqrt(R()) : 0.1, t = i ? (i / (G.balls - 1)) * 6.283 + R() * 0.6 : 0; const e = off(m, th), c = G.cone * q, f = [0, 1, 2].map((j) => e[j] + (u[j] * Math.cos(t) + v[j] * Math.sin(t)) * c), l = Math.hypot(...f); r.bullet([hx, hy, hz], f.map((x) => x / l), G, 'me', i); } else r.bullet([hx, hy, hz], d, G, 'me');
    this.heat = Math.min(4, this.heat + 0.55); const k = (this.crouch ? 0.75 : 1) * (1 - 0.35 * this.ads) * G.kick; this.ky += (0.0085 + R() * 0.004) * k * (1 + this.heat * 0.12); this.kx += (R() - 0.46) * 0.0095 * k; this.lift = (0.0034 + R() * 0.0012) * k; r.emit('kick', { up: this.lift, side: (R() - 0.45) * 0.0022 * k });
  }
  // A flashbang: pin out, arm back, and away it goes.
  throwing(dt, I) {
    const r = this.r, T = this.toss; if (I.flash) this.askFlash = 0.45; else if (this.askFlash > 0) this.askFlash -= dt; // a press while the hands are still busy counts a moment later
    if (!T) { if (this.askFlash > 0 && this.flash > 0 && !this.busyHands && !this.sw && !this.pump && !(this.rl && !this.rl.ready)) { this.toss = { t: 0 }; this.askFlash = 0; this.sprint = false; r.emit('toss', {}); } else if (I.flash && !this.flash) r.emit('none', { k: 'flash' }); return; } T.t += dt; if (!T.gone && T.t > 0.46) { T.gone = 1; this.flash--; const [hx, hy, hz] = this.head(), [ax, ay, az] = this.aim(), h = r.world.ray(hx, hy, hz, ax || 1e-9, ay || 1e-9, az || 1e-9, 0.5), q = r.doors.ray(hx, hy, hz, ax, ay, az, 0.5), d = Math.max(0, Math.min(h ? h.t : 0.5, q ? q.t : 0.5) - 0.1); r.gear.toss([hx + ax * d, hy + ay * d, hz + az * d], [ax, ay, az], [this.vx * 0.7, this.vz * 0.7], 'me'); } if (T.t > 0.85) this.toss = null;
  }
  // Doors, hands and prompts.
  hands(dt, I) {
    const r = this.r, [hx, hy, hz] = this.head(), [ax, ay, az] = this.aim(), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); let best = null, bs = 0.45;
    for (const D of r.doors.list) { if (Math.abs(D.y - this.y) > 0.7) continue; const [ux, uz] = r.doors.dir(D); for (const [px, pz] of [[D.x, D.z], [D.hx + ux * D.w * 0.75, D.hz + uz * D.w * 0.75]]) { const dx = px - this.x, dz = pz - this.z, d = Math.hypot(dx, dz); if (d > 1.55) continue; const c = (dx * sy + dz * cy) / (d + 0.15), s = c - d * 0.12; if (s > bs) { bs = s; best = { k: D.locked ? 'pick' : D.d.open > 0.7 ? 'shut' : 'open', D, kick: D.d.open < 0.9, x: px, y: D.y + 1.05, z: pz, hold: D.locked ? 1 : 0 }; } } }
    for (const p of r.people) if ((p.mode === 'yield' || p.mode === 'down') && !p.tied && Math.abs(p.y - this.y) < 1) { const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); if (d < 1.6 && dx * sy + dz * cy > d * 0.3) { best = { k: 'tie', p, x: p.x, y: p.y + (p.mode === 'down' ? 0.35 : 1.1), z: p.z, hold: 1 }; break; } }
    for (const p of r.team?.list || []) if (p.out && !p.spent && Math.abs(p.y - this.y) < 1) { const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); if (d < 1.5 && dx * sy + dz * cy > d * 0.2) best = { k: 'patch', p, x: p.x, y: p.y + 0.35, z: p.z, hold: 3 }; }
    if (r.meter && r.power && this.z < -0.25) { const m = r.meter, dx = m.x - this.x, dz = m.z - this.z, d = Math.hypot(dx, dz); if (d < 1.5 && dx * sy + dz * cy > d * 0.6 && (dx * sy + dz * cy) / (d + 0.15) - d * 0.12 > bs) best = { k: 'power', x: m.x, y: m.y, z: m.z, hold: 0.9 }; }
    if (r.goal) { const j = r.goal.jobs(this), e = best?.k === 'tie' ? Math.hypot(best.x - hx, best.y - hy, best.z - hz) : 0; if (j && !(e && ((best.x - hx) * ax + (best.y - hy) * ay + (best.z - hz) * az) / e > j.c)) best = j; }
    this.prompt = best; if (this.charge(dt, I, best)) return; if (I.kick && best && best.D && best.kick) { r.doors.kick(best.D, 'me'); this.busy = r.time + 0.35; r.emit('bash', { foot: 1 }); this.pickD = null; return; }
    const same = (h) => h && best && h.k === best.k && h.D === best.D && h.p === best.p && h.g === best.g;
    if (best && best.hold) { if (I.use && (same(this.job) || I.useTap)) { if (!same(this.job)) { this.job = { ...best, t: best.g?.t || 0 }; r.emit('job', { k: best.k }); } this.job.t += dt; this.pickD = best.k === 'pick' ? best.D : null; this.tie = best.k === 'tie' ? best.p : null; this.mend = best.k === 'patch' ? best.p : null; this.fix = best.g || null; if (best.k === 'safe') best.g.t = this.job.t; if (this.job.t >= best.hold) { const j = this.job; this.job = this.tie = this.pickD = this.mend = this.fix = null; if (j.g) r.goal.use(j); if (j.k === 'patch') r.team.mend(j.p); if (j.k === 'pick') { j.D.locked = false; if (j.D === r.front) r.score.picked = 1; r.emit('door', { D: j.D, kind: 'unlock', who: 'me' }); r.doors.open(j.D, 1.5, 'me'); } if (j.k === 'tie') r.minds.bind(j.p); if (j.k === 'power') r.cut(); } } else this.job = this.tie = this.pickD = this.mend = this.fix = null; } else { this.job = this.tie = this.pickD = this.mend = this.fix = null; if (best && I.useTap) { if (best.k === 'open') { r.doors.open(best.D, this.crouch ? 1.2 : 1.9, 'me'); r.noise(best.D.x, this.y + 1, best.D.z, this.crouch ? 1.5 : 3, 'door', 'me'); } else { r.doors.shut(best.D, this.crouch ? 1.4 : 2.2, 'me'); r.noise(best.D.x, this.y + 1, best.D.z, this.crouch ? 1.5 : 3, 'door', 'me'); } } }
  }
  // A charge: hold to stick it on a shut door, step back, press again to set it off.
  charge(dt, I, best) {
    const r = this.r; if (this.setD?.off) this.setD = null; const D = best?.D; this.plant = !this.setD && this.charges > 0 && D && !D.off && !D.charge && D.d.open < 0.05 && r.doors.gap(D, this.x, this.z) < 1.35 ? D : null; if (this.setD) { if (I.chargeTap) { const S = this.setD; this.setD = null; r.gear.boom(S); return true; } return false; }
    const j = this.job; if (j?.k === 'charge') { if (I.charge && this.plant === j.D) { j.t += dt; this.pickD = j.D; if (j.t >= j.hold) { this.job = this.pickD = null; this.charges--; j.D.charge = { side: r.doors.side(j.D, this.x, this.z), by: 'me' }; this.setD = j.D; r.emit('planted', { D: j.D, side: j.D.charge.side }); r.team?.say(r.team.wing || r.team.left[0], 'charge', 4, { now: 1 }); } return true; } this.job = this.pickD = null; return false; }
    if (this.plant && I.chargeTap && !this.toss && !this.sw) { this.job = { k: 'charge', D: this.plant, t: 0, hold: 1.4, x: D.x, y: D.y + 1.1, z: D.z }; this.pickD = this.plant; r.emit('job', { k: 'charge' }); return true; } if (I.chargeTap && !this.charges) r.emit('none', { k: 'charge' }); return false;
  }
}
