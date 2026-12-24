// The shooting house: printed targets instead of people. They wait, slide along a rail or turn to you, and fall over when they are hit well enough. The clock runs from the front door until the last armed one falls. No drawing here.
import { clamp } from './rules.js';
import { BOARDS } from './boards.js';
import { goldOf, medalOf } from '../house/drill.js';
export const PENALTY = 5; // seconds for every resident you hit
const TOP = 1.8, TURN = 0.24, WORTH = { head: 100, chest: 50, limb: 34 }, PELLET = { head: 40, chest: 14, limb: 8 }; // one round in the head or two in the chest, whatever gun you bring
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if (b > y !== f > y && x < ((e - a) * (y - b)) / (f - b) + a) c = !c; } return c; };
export class Range {
  constructor(r) {
    this.r = r; const h = r.h; this.course = h.drill; this.gold = goldOf(h); this.n = 0; this.sec = 0; this.last = 0; this.lookAt = 0; r.front.locked = false;
    this.list = h.marks.map((m) => ({ ...m, B: BOARDS[m.b], x0: m.x, z0: m.z, hp: 100, shown: m.kind !== 'turn', edge: m.kind === 'turn' ? m.side * 1.5708 : 0, awake: -1, rock: 0, rv: 0, down: false, a: 0, v: 0, max: 0, twist: 0, way: 1, hit: 0, face: m.yaw })); r.score.armed = this.list.filter((b) => b.foe).length; r.score.calm = this.list.length - r.score.armed; this.place(0);
  }
  // Only a gun in here: nothing that is thrown, stuck on or carried.
  hands(I) { return { ...I, flash: false, tool: null, charge: false, chargeTap: false, tell: false, give: null, shout: false }; }
  up() { return this.list.filter((b) => b.foe && !b.down); }
  // Which way a board looks now, and the point of it at height y.
  yaw(b) { return b.face + b.edge; }
  eye(b) { return [b.x, b.y + b.B.neck * 0.86, b.z]; }
  place() { for (const b of this.list) if (b.kind === 'slide' && b.awake >= 0 && !b.down) { const s = b.run * Math.sin(b.ph + ((this.r.time - b.awake) * b.pace) / b.run) , c = Math.cos(b.face), k = -Math.sin(b.face), was = b.off ?? s; b.off = s; b.sp = (s - was) / this.r.dt; b.x = b.x0 + c * s; b.z = b.z0 + k * s; } else if (b.kind === 'slide' && b.awake < 0) { const s = b.run * Math.sin(b.ph); b.off = s; b.x = b.x0 + Math.cos(b.face) * s; b.z = b.z0 - Math.sin(b.face) * s; } }
  // The clock counts real seconds, also while focus slows the world down.
  step(dt) {
    const r = this.r, P = r.me; if (r.entered !== undefined && !r.done && !this.over()) this.sec += dt / (r.rate || 1); const [hx, hy, hz] = P.head(); this.lookAt -= dt; if (this.lookAt <= 0 && r.been) { this.lookAt = 0.09; const at = r.roomOf(P); for (const b of this.list) { if (b.awake >= 0 || b.kind === 'still') continue; const d = Math.hypot(b.x - hx, b.z - hz); if (Math.abs(b.y - P.y) > 1.6 || d > 8) continue; if ((at === b.room && d < 3.2) || r.clear(hx, hy, hz, ...this.eye(b))) { b.awake = r.time; r.emit('board', { b, kind: 'wake' }); } } }
    this.place(); for (const b of this.list) {
      if (b.kind === 'turn' && !b.shown && b.awake >= 0 && r.time - b.awake > b.wait) { if (!b.told) { b.told = 1; r.emit('board', { b, kind: 'turn' }); } b.edge = Math.sign(b.edge) * Math.max(0, Math.abs(b.edge) - (dt * 1.5708) / TURN); if (b.edge === 0) { b.shown = true; b.rv += b.side * 1.6; } }
      if (b.rock || b.rv) { b.rv += (-b.rock * 190 - b.rv * 7) * dt; b.rock += b.rv * dt; if (Math.abs(b.rock) < 5e-4 && Math.abs(b.rv) < 0.01) b.rock = b.rv = 0; }
      if (b.down && !b.rest) { b.v += Math.sin(Math.max(b.a, 0.06)) * 13 * dt; b.a += b.v * dt; b.edge *= Math.exp(-dt * 9); if (b.slip) { const k = b.slip * Math.min(1, b.a / b.max); b.x = b.sx + b.go[0] * k; b.z = b.sz + b.go[1] * k; } if (b.a >= b.max) { b.a = b.max; if (b.v > 1.2) { r.emit('board', { b, kind: 'thud', v: b.v }); b.v *= -0.16; } else { b.v = 0; b.rest = 1; } } }
    }
  }
  // Your bullet meets every board on its way until something solid stops it. Paper and ply hardly slow it down.
  shot(o, d, G, ball = 0) {
    const r = this.r, w = r.world.ray(...o, d[0] || 1e-9, d[1] || 1e-9, d[2] || 1e-9, 40, (b) => b.mat === 'glass' || b.rail || b.gone), q = r.doors.ray(...o, ...d, 40), far = Math.min(w ? w.t : 40, q ? q.t : 40), L = [];
    for (const b of this.list) { if (b.down) continue; const y = this.yaw(b), n = [Math.sin(y), Math.cos(y)], k = d[0] * n[0] + d[2] * n[1]; if (Math.abs(k) < 0.05) continue; const t = ((b.x - o[0]) * n[0] + (b.z - o[2]) * n[1]) / k; if (t < 0.05 || t > far) continue; const x = o[0] + d[0] * t - b.x, z = o[2] + d[2] * t - b.z, u = x * n[1] - z * n[0], v = o[1] + d[1] * t - b.y; if (inside(b.B.P, u, v)) L.push({ b, t, u, v, back: k > 0 }); }
    L.sort((a, b) => a.t - b.t); let pow = 1; for (const { b, t, u, v, back } of L) { this.struck(b, u, v, pow, d, [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], G, back, ball); pow *= 0.8; } return L.length;
  }
  struck(b, u, v, pow, d, at, G, back, ball) {
    const r = this.r, S = r.score, part = v > b.B.neck ? 'head' : v > b.B.hips ? 'chest' : 'limb', dmg = G[part] * (0.45 + 0.55 * pow); b.hit++; b.rv += (back ? -1 : 1) * Math.min(3.4, 0.9 + dmg * 0.022); r.emit('board', { b, kind: 'hit', at, dir: d, part, u, v, back, ball, size: G.balls ? 0.7 : G.chest > 60 ? 1.25 : 1 });
    if (!b.foe) { if (!b.counted) { b.counted = 1; S.calmHurt++; r.emit('board', { b, kind: 'calm', at }); } return; }
    if (this.hitShot !== r.shot) { this.hitShot = r.shot; S.hits++; } b.hp -= (G.balls ? PELLET : WORTH)[part]; if (b.hp > 0) return; b.down = true; this.n++; this.last = this.sec; this.drop(b, d); r.me.focus.earn('down'); r.emit('board', { b, kind: 'down', at, part }); r.check();
  }
  // Which way it falls: where there is room for it, away from you if that works.
  drop(b, d) {
    const r = this.r, y = this.yaw(b), back = d[0] * Math.sin(y) + d[2] * Math.cos(y) < 0 ? 1 : -1; let best = null; for (const way of [back, -back]) for (const t of [0, 0.5, -0.5, 1, -1]) { const s = -way * Math.sin(y + t), c = -way * Math.cos(y + t); let free = TOP + 0.02; for (const hh of [0.25, 0.8, 1.4]) for (const e of [-0.16, 0.16]) { const h = r.world.ray(b.x + c * e, b.y + hh, b.z - s * e, s || 1e-9, 1e-9, c || 1e-9, TOP, (q) => q.rail), D = r.doors.ray(b.x + c * e, b.y + hh, b.z - s * e, s, 0, c, TOP); free = Math.min(free, h ? h.t : 9, D ? D.t : 9); } for (const o of this.list) if (o !== b && !o.down && o.f === b.f) { const x = o.x - b.x, z = o.z - b.z, k = x * s + z * c; if (k > 0.1 && Math.abs(x * c - z * s) < 0.5) free = Math.min(free, k - 0.1); } { const x = r.me.x - b.x, z = r.me.z - b.z, k = x * s + z * c; if (Math.abs(r.me.y - b.y) < 1 && k > 0 && Math.abs(x * c - z * s) < 0.55) free = Math.min(free, k - 0.3); } const v = free - Math.abs(t) * 0.35 - (way === back ? 0 : 0.5); if (!best || v > best.v) best = { v, free, way, t }; }
    b.way = best.way; b.twist = best.t; b.max = best.free >= TOP ? 1.555 : Math.asin(clamp(best.free / TOP, 0.12, 1)); b.v = 1.5; b.a = 0;
    // Close to a wall it only leans, so its foot slips forward as far as there is room.
    b.slip = 0; b.sx = b.x; b.sz = b.z; if (best.free < 0.95) { const s = best.way * Math.sin(y + best.t), c = best.way * Math.cos(y + best.t); let f = 0.95 - best.free + 0.1; for (const e of [-0.16, 0.16]) { const h = r.world.ray(b.x + c * e, b.y + 0.15, b.z - s * e, s || 1e-9, 1e-9, c || 1e-9, 1.2, (q) => q.rail); if (h) f = Math.min(f, h.t); } for (const o of this.list) if (o !== b && !o.down && o.f === b.f) { const x = o.x - b.x, z = o.z - b.z, k = x * s + z * c; if (k > 0.1 && Math.abs(x * c - z * s) < 0.5) f = Math.min(f, k); } b.slip = Math.max(0, f - 0.1); b.max = Math.asin(clamp((best.free + b.slip) / TOP, 0.12, 1)); b.go = [s, c]; }
  }
  // You cannot walk through a board that still stands, but it gives way when you keep pushing: its foot slides over the floor as far as there is room, sideways too. When there is none you squeeze past after a second.
  shove(b, x, z) { for (const t of [0, 0.9, -0.9, 1.6, -1.6]) { const c = Math.cos(t), s = Math.sin(t); if (this.nudge(b, x * c - z * s, x * s + z * c)) return; } }
  nudge(b, x, z) { const r = this.r, l = Math.hypot(x, z) || 1, s = (0.55 * r.dt) / l, X = b.x - x * s, Z = b.z - z * s; if (this.list.some((o) => o !== b && !o.down && o.f === b.f && Math.hypot(o.x - X, o.z - Z) < 0.42 && Math.hypot(o.x - X, o.z - Z) < Math.hypot(o.x - b.x, o.z - b.z))) return false; const cx = Math.cos(this.yaw(b)) * 0.25, cz = -Math.sin(this.yaw(b)) * 0.25; for (const h of [0.15, 0.5, 1.2]) for (const k of [0, 1, -1]) { const w = r.world.ray(b.x + cx * k, b.y + h, b.z + cz * k, -x / l || 1e-9, 1e-9, -z / l || 1e-9, 0.3, (q) => q.rail); if (w) return false; } b.x = b.x0 = X; b.z = b.z0 = Z; return true; }
  solid(P) { for (const b of this.list) { if (b.down || Math.abs(b.y - P.y) > 1) continue; const y = this.yaw(b), c = Math.cos(y), s = -Math.sin(y), dx = P.x - b.x, dz = P.z - b.z, u = clamp(dx * c + dz * s, -0.2, 0.2), x = dx - u * c, z = dz - u * s, l = Math.hypot(x, z); if (l < 0.27 && l > 1e-5) { b.push = this.r.time - (b.at ?? -9) < 0.1 ? (b.push || 0) + this.r.dt : 0; b.at = this.r.time; if (b.push > 1) continue; if (b.push > 0.12 && b.kind !== 'slide') this.shove(b, x, z); P.x += (x / l) * (0.27 - l); P.z += (z / l) * (0.27 - l); if (!b.bump || this.r.time > b.bump) { b.bump = this.r.time + 0.8; b.rv += 0.8; this.r.emit('board', { b, kind: 'bump' }); } } } }
  // Rooms nobody has looked into, and after that the rooms where something armed still stands.
  rooms(L) { if (L.length) return L; const S = new Set(this.up().map((b) => b.room)); return this.r.h.rooms.filter((q) => S.has(q.id)); }
  over() { return !this.up().length; }
  get time() { return this.over() ? this.last : this.sec; }
  get extra() { return this.r.score.calmHurt * PENALTY; }
  get total() { return this.time + this.extra; }
  // What is written down at the end.
  result() { const r = this.r, S = r.score, time = Math.floor(this.time * 10 + 1e-6) / 10, total = Math.round((time + this.extra) * 10) / 10; return { time, extra: this.extra, total, gold: this.gold, medal: medalOf(total, this.gold), shots: S.shots, hits: S.hits, calm: S.calmHurt, armed: S.armed }; }
}
