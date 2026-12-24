// One raid: the house, you, everyone inside, bullets, noise, lamps and the score. The screen only draws what this says.
import { isDay } from '../house/hours.js';
import { rng } from '../rng.js';
import { solids, World } from '../house/solid.js';
import { around } from '../house/around.js';
import { Nav } from '../house/nav.js';
import { LEVELS, clamp } from './rules.js';
import { Doors } from './doors.js';
import { Player } from './player.js';
import { Minds } from './minds.js';
import { Team } from './team.js';
import { Gear } from './gear.js';
// You or one of yours, as opposed to someone in the house.
export const ours = (who) => who === 'me' || !!who?.mate;
export class Raid {
  constructor(h, o = {}) {
    this.h = h; this.level = o.level || 'normal'; this.L = LEVELS[this.level]; this.rand = rng((h.seed * 7919 + (o.salt || 1)) >>> 0); this.world = o.world || new World(solids(h)); this.nav = o.nav || new Nav(h, this.world); this.time = 0; this.dt = 1 / 60; this.ev = []; this.people = []; this.lightDue = false; this.power = true; this.done = null; this.seen = new Set(); this.score = { shots: 0, hits: 0, hurt: 0, tied: 0, wrong: 0, calmHurt: 0, calmDead: 0, dropped: 0, lamps: 0, picked: 0, armed: 0, calm: 0, rooms: h.rooms.length, level: this.level };
    this.doors = new Doors(this); const F = this.doors.by[h.front]; this.front = F; if (h.mood === 'dark') this.power = false; this.out = around(h); { const s = this.out.start; this.me = new Player(this, { x: s.x, y: h.gy, z: s.z, yaw: s.yaw }, o.kit, o.sel); } this.minds = new Minds(this); for (const p of this.people) this.score[p.armed ? 'armed' : 'calm']++; if (o.meter) this.meter = o.meter; this.checkAt = 1; this.lumFn = o.lum || null; this.gear = new Gear(this); this.team = o.team ? new Team(this) : null; this.score.mates = this.team ? 3 : 0; this.side = [this.me, ...(this.team?.list || [])];
  }
  emit(k, o) { this.ev.push([k, o]); }
  take() { const e = this.ev; this.ev = []; return e; }
  roomOf(p) { const h = this.h; if (p.z < -0.12) return -1; const f = clamp(Math.floor((p.y + 0.4) / h.FH), 0, h.n - 1); for (const q of h.rooms) if (q.f === f && p.x >= q.x0 && p.x <= q.x1 && p.z >= q.z0 - 0.2 && p.z <= q.z1) return q.id; return -1; }
  // How bright it is somewhere, 0 dark to about 0.3 under a lamp.
  lum(x, y, z) { if (this.lumFn) return this.lumFn(x, y, z); const r = this.roomOf({ x, y: y - 1, z }); const day = isDay(this.h.time); if (r < 0) return day ? 1 : 0.02; if (day) return this.h.rooms[r].windows.length ? 0.25 : 0.05; return this.h.lamps.some((l) => l.room === r && l.on) ? 0.14 : 0.008; }
  // Nothing solid between two places. Clear glass does not count; a drawn curtain does.
  clear(ax, ay, az, bx, by, bz) { let dx = bx - ax, dy = by - ay, dz = bz - az; const d = Math.hypot(dx, dy, dz); if (d < 1e-3) return true; dx /= d; dy /= d; dz /= d; return !this.world.ray(ax, ay, az, dx || 1e-9, dy || 1e-9, dz || 1e-9, d, (b) => (b.mat === 'glass' && !b.veil) || b.rail) && !this.doors.ray(ax, ay, az, dx, dy, dz, d); }
  // Is somebody of yours pointing a gun at him?
  pointed(p, wide = 0.16) { return this.side.some((P) => { if (P.out || (P.mate && P.hold !== 'aim')) return false; const [hx, hy, hz] = P.head(), [ax, ay, az] = P.aim(), dx = p.x - hx, dy = p.y + (p.flat ? 0.2 : 1.15) - hy, dz = p.z - hz, d = Math.hypot(dx, dy, dz); return (ax * dx + ay * dy + az * dz) / d > Math.cos(wide + 0.25 / Math.max(d, 0.7)) && (!P.mate || (d < 9 && this.clear(hx, hy, hz, p.x, p.y + (p.flat ? 0.2 : 1.3), p.z))); }); }
  noise(x, y, z, r, kind, who) { for (const p of this.people) if (!p.dead) this.minds.hear(p, { x, y, z, r, kind, who }); if (ours(who) && ['shot', 'kick', 'boom'].includes(kind)) this.loud = true; }
  shout() { if (this.time < (this.shoutAt || 0)) return; this.shoutAt = this.time + 1.1; const P = this.me; this.emit('shout', {}); const [hx, hy, hz] = P.head(); const L = this.people.filter((p) => !p.dead && !p.tied && Math.abs(p.y - P.y) < 2.2).map((p) => ({ p, d: Math.hypot(p.x - P.x, p.z - P.z) })).filter((q) => q.d < 9).sort((a, b) => a.d - b.d); for (const { p, d } of L) { const [ex, ey, ez] = this.minds.eye(p), see = this.clear(hx, hy, hz, ex, ey, ez); if (see) this.minds.order(p, d, this.pointed(p, 0.7)); } this.noise(P.x, P.y + 1.5, P.z, 13, 'shout', 'me'); }
  cut() { this.power = false; for (const l of this.h.lamps) l.on = false; this.emit('power', {}); this.lightDue = true; this.lampDue = true; for (const p of this.people) if (p.armed && p.mode === 'idle' && !p.asleep) { p.suspect = 0.8; if (this.rand() < 0.6) { p.known = null; this.minds.wary(p); p.known = { x: this.front.x, y: 0, z: 0.8, t: this.time, sure: 0.2 }; } } }
  parts(p) { if (p.shape) return p.shape; const y = p.y, x = p.x, z = p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw); if (p.flat && p.clip !== 'sit') return [[x + s * 0.2, y + 0.16, z + c * 0.2, 0.13, 'head'], [x, y + 0.14, z, 0.2, 'chest'], [x - s * 0.4, y + 0.12, z - c * 0.4, 0.18, 'chest'], [x - s * 0.9, y + 0.1, z - c * 0.9, 0.14, 'leg']]; const H = p.duck || p.clip === 'cower' ? 0.62 : p.clip === 'sit' ? 0.5 : 1; return [[x, y + 1.62 * H, z, 0.115, 'head'], [x, y + 1.32 * H, z, 0.2, 'chest'], [x, y + 1.05 * H, z, 0.18, 'chest'], [x, y + 0.75 * H, z, 0.17, 'leg'], [x, y + 0.4 * H, z, 0.15, 'leg']]; }
  // A bullet goes on through doors, plasterboard and furniture, and loses strength each time. n: which ball of a shotgun shell.
  bullet(o, d, G, who, ball = 0) {
    const thin = 1 / (G.pen || 1); let [x, y, z] = o, pow = 1, left = 40, skipD = null; const mine = who === 'me', path = [], hitP = new Set(); let first = null;
    for (let n = 0; n < 9 && left > 0 && pow > 0.18; n++) {
      const w = this.world.ray(x, y, z, d[0] || 1e-9, d[1] || 1e-9, d[2] || 1e-9, left, (b) => (b.rail && this.rand() < 0.93) || b.gone), q = this.doors.ray(x, y, z, d[0], d[1], d[2], left, skipD); let t = Math.min(w ? w.t : left, q ? q.t : left), man = null;
      // Yours hit people in the house, and yourself your own team; theirs hit you and your team.
      { const T = mine ? this.side.slice(1).concat(this.people) : who.mate ? this.people.filter((p) => p.armed && p.mode !== 'yield' && p.mode !== 'down') : this.side.slice(1); for (const p of T) { if (hitP.has(p) || p.out) continue; for (const [a, b, c, r, k] of this.parts(p)) { const ex = a - x, ey = b - y, ez = c - z, m = ex * d[0] + ey * d[1] + ez * d[2]; if (m < 0) continue; const s = ex * ex + ey * ey + ez * ez - m * m; if (s > r * r) continue; const f = m - Math.sqrt(r * r - s); if (f < t && f > -0.3 && (!man || f < man.f || (k === 'head' && f < man.f + 0.05))) man = { f, p, k }; } } } if (!ours(who) && !this.me.dead && !hitP.has('me')) { const P = this.me, L = P.lean * 0.3, px = P.x - Math.cos(P.yaw) * L * 0.8, pz = P.z + Math.sin(P.yaw) * L * 0.8, a = d[0] * d[0] + d[2] * d[2], m = ((px - x) * d[0] + (pz - z) * d[2]) / (a || 1e-9); if (m > 0 && m < t && (!man || m < man.f)) { const cx = x + d[0] * m - px, cz = z + d[2] * m - pz, cy = y + d[1] * m - P.y, off = Math.hypot(cx, cz); if (off < 0.2 && cy > 0 && cy < P.eye + 0.13) { const k = cy > P.eye - 0.12 ? (off < 0.11 ? 'head' : null) : cy < P.eye * 0.48 ? 'limb' : 'chest'; if (k) man = { f: m, me: 1, k }; } else if (off < 0.9 && !first) this.emit('crack', { x: x + d[0] * m, y: y + d[1] * m, z: z + d[2] * m }); } }
      if (man) { const at = [x + d[0] * man.f, y + d[1] * man.f, z + d[2] * man.f]; path.push(at); first = first || at; if (man.me) { hitP.add('me'); this.hurt((man.k === 'head' ? G.head : man.k === 'limb' ? G.limb : G.chest * this.me.vest.hit) * pow * this.L.hurt * (0.85 + this.rand() * 0.3), d, who); } else { const p = man.p, dmg = (man.k === 'head' ? G.head : man.k === 'leg' || man.k === 'arm' ? G.limb : G.chest) * (0.45 + 0.55 * pow); hitP.add(p); if (p.mate) this.team.wound(p, Math.min(dmg, 130) * (mine ? 0.55 : this.L.mate), d, at, who); else this.struck(p, man.k, dmg, d, at, who); } if (G.balls) break; pow *= 0.42; const f = man.f + 0.3; x += d[0] * f; y += d[1] * f; z += d[2] * f; left -= f; skipD = null; continue; }
      if (!w && !q) break; const door = q && (!w || q.t < w.t), at = [x + d[0] * t, y + d[1] * t, z + d[2] * t]; path.push(at); first = first || at;
      if (door && q.D.d.steel) { this.emit('hit', { at, n: q.n, mat: 'metal', pow, ball }); break; } if (door) { this.emit('hit', { at, n: q.n, mat: 'door', D: q.D, s: q.s, y: q.y, pow, ball }); this.emit('hit', { at, n: q.n.map((v) => -v), mat: 'door', D: q.D, s: q.s, y: q.y, out: 1, pow, ball }); if (G.balls && q.D.locked && t < 2.2 && q.s > q.D.w * 0.66 && Math.abs(q.y - 1) < 0.28) this.doors.blast(q.D, who); pow *= Math.pow(0.82, thin); x = at[0] + d[0] * 0.004; y = at[1] + d[1] * 0.004; z = at[2] + d[2] * 0.004; left -= t; skipD = q.D; continue; }
      const b = w.b; if (b.mat === 'glass') { this.emit('hit', { at, n: w.n, mat: 'glass', b, pow, ball }); if (b.window !== undefined) this.noise(at[0], at[1], at[2], 10, 'glass', who); pow *= 0.95; } else this.emit('hit', { at, n: w.n, mat: b.mat, b, pow, ball }); this.lampHit(at, 0.17, who);
      if (['brick', 'floor', 'stone', 'metal', 'tile', 'stairs'].includes(b.mat)) break;
      let e = Infinity; for (const [i, a0, a1] of [[0, b.x0, b.x1], [1, b.y0, b.y1], [2, b.z0, b.z1]]) if (Math.abs(d[i]) > 1e-6) e = Math.min(e, ((d[i] > 0 ? a1 : a0) - at[i]) / d[i]); const cost = b.mat === 'glass' ? 1 : b.mat === 'stud' ? Math.exp(-e * 3.4) : b.mat === 'cloth' ? Math.exp(-e * 1.1) : Math.exp(-e * 2.6); pow *= Math.pow(cost, thin); if (pow <= 0.18) break; const m = t + e + 0.002; x += d[0] * m; y += d[1] * m; z += d[2] * m; left -= m; if (b.mat !== 'glass' && !this.inside(x, y, z)) this.emit('hit', { at: [x, y, z], n: w.n.map((v) => -v), mat: b.mat, b, out: 1, pow, ball }); skipD = null;
    }
    // a lamp in the way
    const T = first ? Math.hypot(first[0] - o[0], first[1] - o[1], first[2] - o[2]) : 40; for (const l of this.h.lamps) { if (l.broken) continue; const ex = l.x - o[0], ey = l.y - o[1], ez = l.z - o[2], m = ex * d[0] + ey * d[1] + ez * d[2]; if (m > 0 && m < T + 0.35 && ex * ex + ey * ey + ez * ez - m * m < (l.tv ? 0.09 : 0.028)) this.smash(l, who); } this.emit('trace', { ball, from: o, dir: d, to: path.length ? path[path.length - 1] : [o[0] + d[0] * 30, o[1] + d[1] * 30, o[2] + d[2] * 30], who }); return path;
  }
  inside(x, y, z) { let hit = false; this.world.near(x - 0.001, y - 0.001, z - 0.001, x + 0.001, y + 0.001, z + 0.001, (b) => { if (b.mat !== 'glass') hit = true; }); return hit; }
  lampHit(at, r, who) { for (const l of this.h.lamps) if (!l.broken && Math.hypot(l.x - at[0], l.y - at[1], l.z - at[2]) < r) this.smash(l, who); }
  smash(l, who) { const was = l.on; if (who === 'me') this.score.lamps++; l.broken = true; l.on = false; this.emit('lamp', { l, was }); this.lightDue = true; this.lampDue = true; this.noise(l.x, l.y, l.z, 7, 'glass', 'me'); }
  struck(p, part, dmg, d, at, who = 'me') {
    const S = this.score, given = p.mode === 'yield' || p.mode === 'down' || p.mode === 'tied', dead = p.dead; if (dead) { this.emit('blood', { p, at, dir: d, part, dmg, late: 1 }); return; } this.minds.hit(p, part, dmg, d, at, who); if (who !== 'me') { if (p.dead) this.check(); return; } if (p.armed) { this.met = this.time; if (this.hitShot !== this.shot) { this.hitShot = this.shot; S.hits++; } p.counted = 1; if (given && !p.fake && this.time - (p.gave ?? -9) > 0.35 && this.wrongShot !== this.shot) { this.wrongShot = this.shot; S.wrong++; this.emit('mistake', { kind: 'gave', p }); } } else { if (!p.counted) { S.calmHurt++; p.counted = 1; this.emit('mistake', { kind: 'calm', p }); } if (p.dead) S.calmDead++; } if (p.dead) this.check();
  }
  hurt(dmg, d, who) { const P = this.me; if (P.dead || this.done || this.god) return; P.hp -= dmg; this.score.hurt += Math.min(dmg, 100); P.healAt = this.time + 6; this.emit('hurt', { dmg, dir: d, who }); P.kx += (this.rand() - 0.5) * 0.06; P.ky += (this.rand() - 0.3) * 0.05; if (P.hp <= 0) { P.hp = 0; P.dead = true; this.emit('dead', { who }); this.end(false); } }
  noticeEnd() { this.check(); }
  left() { return this.people.filter((p) => p.armed && !p.dead && !p.tied && !p.over).length; }
  // Nobody tells you how many are left. When only one or two are and you have not met anyone for a while, they come looking for you.
  come() {
    const P = this.me, L = this.people.filter((p) => p.armed && !p.dead && !p.tied && !p.over), all = !this.roomsLeft().length, h = P.head(); let met = false, came = false;
    for (const p of L) { const gave = p.mode === 'yield' || p.mode === 'down', d = Math.hypot(p.x - P.x, (p.y - P.y) * 2, p.z - P.z); if (gave && !p.fake) { if (d > 4 && this.time - p.gave > 20) p.over = 1; continue; } came = came || p.seek; if ((p.sees && !p.asleep) || (d < 12 && this.pointed(p, 0.45) && this.clear(...h, ...this.minds.eye(p)))) met = true; } // somebody who gave up and was left lying there does not hold up the end
    if (met) this.met = this.time; if (this.entered === undefined || !L.length || L.length > 2) return; if (this.time - Math.max(this.met ?? 0, this.entered) > (all || came ? 10 : 40)) for (const p of L) this.minds.seek(p);
  }
  roomsLeft() { return this.h.rooms.filter((q) => !this.seen.has(q.id)); }
  check() { this.checkAt = 0; }
  end(won) { if (this.done) return; this.done = { won, at: this.time }; this.score.time = this.time - (this.entered ?? this.time); this.score.dead = !won; this.score.looked = this.seen.size; this.emit('end', { won, score: this.score }); }
  step(dt, I) {
    this.dt = dt; this.time += dt; this.me.step(dt, I); this.doors.step(dt); this.gear.step(dt); this.team?.step(dt); const M = this.minds; M.hunting = 0; for (const p of this.people) if (p.mode === 'hunt') M.hunting++; for (const p of this.people) M.step(p, dt); const P = this.me; if (this.entered === undefined && (P.z > 0.1 || this.loud)) { this.entered = this.time; this.emit('entered', {}); }
    // rooms count as checked once you have looked into the middle of them
    this.checkAt -= dt; if (this.checkAt <= 0) { this.checkAt = 0.25; if (!this.done && !P.dead) this.come(); const [hx, hy, hz] = P.head(), at = this.roomOf(P); if (at >= 0) this.mark(at); for (const q of this.h.rooms) { if (this.seen.has(q.id) || Math.abs(q.y - P.y) > 1) continue; const cx = (q.in.x0 + q.in.x1) / 2, cz = (q.in.z0 + q.in.z1) / 2, d = Math.hypot(cx - hx, cz - hz), [ax, , az] = P.aim(); if (d < 5 && (ax * (cx - hx) + az * (cz - hz)) / d > 0.6 && this.clear(hx, hy, hz, cx, q.y + 1.5, cz)) this.mark(q.id); } if (!this.done && !P.dead && this.left() === 0) { this.clearAt = this.clearAt ?? this.time + 0.8; if (this.time > this.clearAt) this.end(true); } else this.clearAt = undefined; }
  }
  mark(id) { if (!this.seen.has(id)) { this.seen.add(id); this.emit('room', { id }); } }
}
