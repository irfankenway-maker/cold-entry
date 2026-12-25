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
import { Breach } from './breach.js';
import { Tricks } from './tricks.js'; import { Smoke } from './smoke.js';
import { Goal } from './goals.js'; import { Range } from './range.js'; import { Weather } from './weather.js';
// You or one of yours, as opposed to someone in the house.
export const ours = (who) => who === 'me' || !!who?.mate;
const LATE = 2; // so long after somebody gives up, shooting them is not held against you: your finger was already on it
// The ways in this place has, the front door first.
export function waysIn(h) { const B = around(h).back; return ['front', ...(B?.start ? ['back'] : []), ...(B?.hang ? ['roof'] : [])]; }
export class Raid {
  constructor(h, o = {}) {
    this.h = h; this.level = o.level || 'normal'; this.L = LEVELS[this.level]; this.rand = rng((h.seed * 7919 + (o.salt || 1)) >>> 0); this.world = o.world || new World(solids(h)); this.nav = o.nav || new Nav(h, this.world); this.time = 0; this.dt = 1 / 60; this.rate = 1 /* how fast time runs, 1 is normal */; this.ev = []; this.people = []; this.lightDue = false; this.power = true; this.done = null; this.seen = new Set(); this.mine = 0; // rooms you have cleared yourself
    this.score = { shots: 0, hits: 0, hurt: 0, tied: 0, wrong: 0, calmHurt: 0, calmDead: 0, dropped: 0, lamps: 0, armed: 0, calm: 0, rooms: h.rooms.length, level: this.level };
    this.troupe = o.troupe; this.doors = new Doors(this); const F = this.doors.by[h.front]; this.front = F; if (h.mood === 'dark') this.power = false; this.out = around(h); this.breach = new Breach(this); { const B = this.out.back, way = (this.way = waysIn(h).includes(o.way) ? o.way : 'front') /* where you start: at the front, in the garden behind the house, or on a rope from the roof */, s = way === 'back' ? B.start : way === 'roof' ? B.hang : this.out.start; this.me = new Player(this, { x: s.x, y: way === 'roof' ? s.top : h.gy, z: s.z, yaw: s.yaw }, o.kit, o.sel); if (way === 'roof') this.me.hang = { ...s, y: s.top, x0: s.x, t: 0 }; } this.minds = new Minds(this); this.wx = h.wx ? new Weather(this, h.wx, o.salt || 1) : null; for (const p of this.people) this.score[p.armed ? 'armed' : 'calm']++; this.checkAt = 1; this.lumFn = o.lum || null; this.gear = new Gear(this); this.smoke = new Smoke(this); this.team = o.team ? new Team(this) : null; this.score.mates = this.team ? 3 : 0; this.side = [this.me, ...(this.team?.list || [])]; this.late = o.late ? this.backup(o.late === 'sure') : null; this.goal = o.goal ? new Goal(this, o.goal) : null; this.fuse = null; this.tricks = o.tricks ? new Tricks(this, o.tricks) : null; // what some of them do besides shooting (tricks.js)
    this.range = h.marks ? new Range(this) : null; /* the shooting house (range.js) */ if (this.range) this.late = this.goal = this.tricks = this.team = null;
    // what else there is to do (goals.js)
  }
  emit(k, o) { this.ev.push([k, o]); }
  take() { const e = this.ev; this.ev = []; return e; }
  // Out of the house, at the front or at the back.
  outside(p) { return p.z < 0 || p.z > this.h.D; }
  roomOf(p) { const h = this.h; if (p.z < -0.12 || p.z > h.D + 0.12) return -1; const f = clamp(Math.floor((p.y + 0.4) / h.FH), 0, h.n - 1); for (const q of h.rooms) if (q.f === f && p.x >= q.x0 && p.x <= q.x1 && p.z >= q.z0 - 0.2 && p.z <= q.z1 + (q.z1 > h.D - 0.01 ? 0.2 : 0)) return q.id; return -1; }
  // How bright it is somewhere, 0 dark to about 0.3 under a lamp.
  lum(x, y, z) { if (this.lumFn) return this.lumFn(x, y, z); const r = this.roomOf({ x, y: y - 1, z }); const day = isDay(this.h.time); if (r < 0) return day ? 1 : 0.02; if (day) return this.h.rooms[r].windows.length ? 0.25 : 0.05; return this.h.lamps.some((l) => l.room === r && l.on) ? 0.14 : 0.008; }
  // Nothing solid between two places. Clear glass does not count; a drawn curtain does.
  // Smoke does.
  clear(ax, ay, az, bx, by, bz) { return this.bare(ax, ay, az, bx, by, bz) && !this.smoke.hides(ax, ay, az, bx, by, bz); }
  bare(ax, ay, az, bx, by, bz) { let dx = bx - ax, dy = by - ay, dz = bz - az; const d = Math.hypot(dx, dy, dz); if (d < 1e-3) return true; dx /= d; dy /= d; dz /= d; return !this.world.ray(ax, ay, az, dx || 1e-9, dy || 1e-9, dz || 1e-9, d, (b) => (b.mat === 'glass' && !b.veil) || b.rail) && !this.doors.ray(ax, ay, az, dx, dy, dz, d); }
  // Is somebody of yours pointing a gun at him?
  pointed(p, wide = 0.16) { return this.side.some((P) => { if (P.out || (P.mate && P.hold !== 'aim')) return false; const [hx, hy, hz] = P.head(), [ax, ay, az] = P.aim(), dx = p.x - hx, dy = p.y + (p.flat ? 0.2 : 1.15) - hy, dz = p.z - hz, d = Math.hypot(dx, dy, dz); return (ax * dx + ay * dy + az * dz) / d > Math.cos(wide + 0.25 / Math.max(d, 0.7)) && (!P.mate || (d < 9 && this.clear(hx, hy, hz, p.x, p.y + (p.flat ? 0.2 : 1.3), p.z))); }); }
  noise(x, y, z, r, kind, who) { if (kind === 'shot' || kind === 'gun' || kind === 'boom') this.gunAt = this.time; if (this.wx) r *= this.wx.hush(kind); for (const p of this.people) if (!p.dead) this.minds.hear(p, { x, y, z, r, kind, who }); if (ours(who) && ['shot', 'kick', 'boom'].includes(kind)) this.loud = true; }
  shout() { if (this.time < (this.shoutAt || 0)) return; this.shoutAt = this.time + 1.1; const P = this.me; this.emit('shout', { talk: !!this.tricks?.facing }); const [hx, hy, hz] = P.head(); const L = this.people.filter((p) => !p.dead && !p.tied && Math.abs(p.y - P.y) < 2.2).map((p) => ({ p, d: Math.hypot(p.x - P.x, p.z - P.z) })).filter((q) => q.d < 9).sort((a, b) => a.d - b.d); for (const { p, d } of L) { const [ex, ey, ez] = this.minds.eye(p), see = this.bare(hx, hy, hz, ex, ey, ez); /* a voice goes through smoke */ if (see) this.minds.order(p, d, this.pointed(p, 0.7)); } this.noise(P.x, P.y + 1.5, P.z, 13, 'shout', 'me'); }
  // The fuse box: somebody turns everything off, or you put back on what was.
  restore() { const F = this.fuse; if (!F || this.power || !F.saved) return; this.power = true; F.on = true; for (const l of F.saved) if (!l.broken) l.on = true; F.saved = null; this.emit('power', { on: true, who: 'me' }); this.lightDue = this.lampDue = true; }
  cut(who = 'me') { this.power = false; if (this.fuse) { this.fuse.on = false; this.fuse.saved = this.h.lamps.filter((l) => l.on && !l.broken); } for (const l of this.h.lamps) l.on = false; this.emit('power', { on: false, who }); this.lightDue = true; this.lampDue = true; if (who !== 'me') this.tricks?.night(); for (const p of this.people) if (who === 'me' && p.armed && p.mode === 'idle' && !p.asleep && !p.lurk) { p.suspect = 0.8; if (this.rand() < 0.6) { p.known = null; this.minds.wary(p); p.known = { x: this.front.x, y: 0, z: 0.8, t: this.time, sure: 0.2 }; } } }
  parts(p) { if (p.shape) return p.shape; const y = p.y, x = p.x, z = p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw); if (p.flat && p.clip !== 'sit') return [[x + s * 0.2, y + 0.16, z + c * 0.2, 0.13, 'head'], [x, y + 0.14, z, 0.2, 'chest'], [x - s * 0.4, y + 0.12, z - c * 0.4, 0.18, 'chest'], [x - s * 0.9, y + 0.1, z - c * 0.9, 0.14, 'leg']]; const H = p.duck || p.clip === 'cower' ? 0.62 : p.clip === 'sit' ? 0.5 : 1; return [[x, y + 1.62 * H, z, 0.115, 'head'], [x, y + 1.32 * H, z, 0.2, 'chest'], [x, y + 1.05 * H, z, 0.18, 'chest'], [x, y + 0.75 * H, z, 0.17, 'leg'], [x, y + 0.4 * H, z, 0.15, 'leg']]; }
  // A bullet goes on through doors, plasterboard and furniture, and loses strength each time. n: which ball of a shotgun shell.
  bullet(o, d, G, who, ball = 0) {
    const thin = 1 / (G.pen || 1); let [x, y, z] = o, pow = 1, left = 40, skipD = null; const mine = who === 'me'; if (mine) this.range?.shot(o, d, G, ball); const path = [], hitP = new Set(); let first = null;
    for (let n = 0; n < 9 && left > 0 && pow > 0.18; n++) {
      const w = this.world.ray(x, y, z, d[0] || 1e-9, d[1] || 1e-9, d[2] || 1e-9, left, (b) => (b.rail && this.rand() < 0.93) || b.gone), q = this.doors.ray(x, y, z, d[0], d[1], d[2], left, skipD); let t = Math.min(w ? w.t : left, q ? q.t : left), man = null;
      // Yours hit people in the house, and yourself your own team; theirs hit you and your team.
      { const T = mine ? this.side.slice(1).concat(this.people) : who.mate ? this.people.filter((p) => p.armed && p.mode !== 'yield' && p.mode !== 'down') : this.side.slice(1); for (const p of T) { if (hitP.has(p) || p.out) continue; for (const [a, b, c, r, k] of this.parts(p)) { const ex = a - x, ey = b - y, ez = c - z, m = ex * d[0] + ey * d[1] + ez * d[2]; if (m < 0) continue; const s = ex * ex + ey * ey + ez * ez - m * m; if (s > r * r) continue; const f = m - Math.sqrt(r * r - s); if (f < t && f > -0.3 && (!man || f < man.f || (k === 'head' && f < man.f + 0.05))) man = { f, p, k }; } } } if (!ours(who) && !this.me.dead && !hitP.has('me')) { const P = this.me, L = P.lean * 0.3, px = P.x - Math.cos(P.yaw) * L * 0.8, pz = P.z + Math.sin(P.yaw) * L * 0.8, a = d[0] * d[0] + d[2] * d[2], m = ((px - x) * d[0] + (pz - z) * d[2]) / (a || 1e-9); if (m > 0 && m < t && (!man || m < man.f)) { const cx = x + d[0] * m - px, cz = z + d[2] * m - pz, cy = y + d[1] * m - P.y, off = Math.hypot(cx, cz); if (off < 0.2 && cy > 0 && cy < P.eye + 0.13) { const k = cy > P.eye - 0.12 ? (off < 0.11 ? 'head' : null) : cy < P.eye * 0.48 ? 'limb' : 'chest'; if (k) man = { f: m, me: 1, k }; } else if (off < 0.9 && !first) this.emit('crack', { x: x + d[0] * m, y: y + d[1] * m, z: z + d[2] * m }); } }
      if (man) { const at = [x + d[0] * man.f, y + d[1] * man.f, z + d[2] * man.f]; path.push(at); first = first || at; if (man.me && this.me.tools.stops(d, at[1] - this.me.y, G)) { const T = this.me.tools; this.emit('shieldhit', { at, dir: d, hp: T.hp, who }); T.broke(); break; } if (man.me) { hitP.add('me'); this.hurt((man.k === 'head' ? G.head : man.k === 'limb' ? G.limb : G.chest * this.me.vest.hit) * pow * this.L.hurt * (0.85 + this.rand() * 0.3), d, who); } else { const p = man.p, dmg = (man.k === 'head' ? G.head : man.k === 'leg' || man.k === 'arm' ? G.limb : G.chest) * (0.45 + 0.55 * pow); hitP.add(p); if (p.mate) this.team.wound(p, Math.min(dmg, 130) * (mine ? 0.55 : this.L.mate), d, at, who); else this.struck(p, man.k, dmg, d, at, who); } if (G.balls) break; pow *= 0.42; const f = man.f + 0.3; x += d[0] * f; y += d[1] * f; z += d[2] * f; left -= f; skipD = null; continue; }
      if (!w && !q) break; const door = q && (!w || q.t < w.t), at = [x + d[0] * t, y + d[1] * t, z + d[2] * t]; path.push(at); first = first || at;
      if (door && q.D.d.steel) { this.emit('hit', { at, n: q.n, mat: 'metal', pow, ball }); break; } if (door) { this.emit('hit', { at, n: q.n, mat: 'door', D: q.D, s: q.s, y: q.y, pow, ball }); this.emit('hit', { at, n: q.n.map((v) => -v), mat: 'door', D: q.D, s: q.s, y: q.y, out: 1, pow, ball }); if (G.balls && (q.D.locked || (q.D.d.ext && q.D.d.open < 0.05)) && t < 2.2 && q.s > q.D.w * 0.66 && Math.abs(q.y - 1) < 0.28) this.doors.blast(q.D, who); pow *= Math.pow(0.82, thin); x = at[0] + d[0] * 0.004; y = at[1] + d[1] * 0.004; z = at[2] + d[2] * 0.004; left -= t; skipD = q.D; continue; }
      const b = w.b; if (b.mat === 'glass') { this.emit('hit', { at, n: w.n, mat: 'glass', b, pow, ball }); if (b.window !== undefined) { this.noise(at[0], at[1], at[2], 10, 'glass', who); this.breach.shot(b, d, G.balls ? 0.6 : 1, who); } pow *= 0.95; } else this.emit('hit', { at, n: w.n, mat: b.mat, b, pow, ball }); this.lampHit(at, 0.17, who);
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
    const S = this.score, given = p.mode === 'yield' || p.mode === 'down' || p.mode === 'tied', dead = p.dead; if (dead) { this.emit('blood', { p, at, dir: d, part, dmg, late: 1 }); return; } this.minds.hit(p, part, dmg, d, at, who); if (who !== 'me') { if (p.dead) this.check(); return; } if (p.armed) { this.met = this.time; if (this.hitShot !== this.shot) { this.hitShot = this.shot; S.hits++; } p.counted = 1; if (given && !p.fake && (p.mode === 'tied' || this.time - (p.gave ?? -9) > LATE) && this.wrongShot !== this.shot) { this.wrongShot = this.shot; S.wrong++; this.emit('mistake', { kind: 'gave', p }); } } else { if (!p.counted) { S.calmHurt++; p.counted = 1; this.emit('mistake', { kind: 'calm', p }); } if (p.dead) S.calmDead++; } if (p.dead && p.armed && (!given || p.fake)) this.me.focus.earn('down'); if (p.dead) this.check();
  }
  hurt(dmg, d, who) { const P = this.me; if (P.dead || this.done || this.god) return; P.tools.drop(); P.hp -= dmg; this.score.hurt += Math.min(dmg, 100); P.healAt = this.time + 6; this.emit('hurt', { dmg, dir: d, who }); P.kx += (this.rand() - 0.5) * 0.06; P.ky += (this.rand() - 0.3) * 0.05; if (P.hp <= 0) { P.hp = 0; P.dead = true; this.emit('dead', { who }); this.end(false); } }
  noticeEnd() { this.check(); }
  here() { return this.people.filter((p) => p.armed && !p.dead && !p.tied && !p.over).length; }
  left() { return this.here() + (this.late?.list.length || 0); }
  // ---- more of them, from outside
  // In most raids some of the armed men are out, and come back once you are well inside, sometimes in two groups. They are taken from those in the house, so a longer raid is not a fuller one. Until then only this list knows them.
  backup(sure) {
    const h = this.h, R = this.rand, F = this.front, big = !!h.big; if (!sure && R() > (big ? 0.65 : 0.9)) return null; const group = () => 2 + (R() < 0.3 && this.L.extra ? 1 : 0) + (big ? 1 : 0), groups = [group()], list = []; if (R() < (big ? 0.25 : 0.45)) groups.push(group() - (big ? 1 : 0)); const home = this.people.filter((p) => p.armed), most = Math.min(home.length - 2, Math.ceil(home.length * 0.4)); while (groups.length && groups.reduce((a, b) => a + b) > most) if (!--groups[groups.length - 1]) groups.pop(); if (!groups.length) return null; const n = groups.reduce((a, b) => a + b); for (let i = 0; i < n; i++) { const [p] = home.splice(Math.floor(R() * home.length), 1); this.people.splice(this.people.indexOf(p), 1); this.score.armed--; } for (let i = 0; i < n; i++) { const p = this.minds.make({ id: h.people.length + i, kind: 'armed', role: 'guard', room: this.roomOf({ x: F.x, y: 0, z: 0.3 }), f: 0, x: F.x, y: h.gy, z: -2, yaw: 0, pose: 'walk', gun: R() < 0.55 ? 'rifle' : 'pistol', nerve: 0.5 + R() * 0.5, fake: R() < 0.1 }); p.away = p.yard = true; p.mode = 'hunt'; p.seek = true; list.push(p); }
    return { list, groups, when: Math.floor(this.score.armed / 3), at: 0, from: 0, told: 0 };
  }
  // Room for somebody to stand here, outside.
  open(x, z) { const g = this.h.gy, Y = this.out.yard; if (x < Y.x0 + 0.2 || x > Y.x1 - 0.2 || z < Y.z0 + 0.1) return false; let ok = true; this.world.near(x - 0.27, g + 0.35, z - 0.27, x + 0.27, g + 1.7, Math.min(z + 0.27, -0.33), () => { ok = false; }); return ok; }
  // From a place outside to just behind the front door, straight or round one corner.
  approach(x, z, y = this.h.gy, sure = false) {
    const F = this.front, g = this.h.gy, tail = [[F.x, -0.02, -0.45], [F.x, 0, 0.12], [F.x, 0, 0.6]]; if (z > -1) return [[x, y, z], ...tail.filter((t) => t[2] > z + 0.05)]; const free = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15); for (let i = 1; i <= n; i++) if (!this.open(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; }, e = [F.x, -0.95];
    for (const via of [null, [F.x, z], [x, -0.95], [F.x, Math.min(z, -2.2)], [(x + F.x) / 2, Math.max(this.out.yard.z0 + 0.4, z - 1.2)]]) { const L = via ? [[x, z], via, e] : [[x, z], e]; if (L.slice(1).every((b, i) => free(L[i], b))) return [[x, y, z], ...L.slice(1).map(([a, b]) => [a, g, b]), ...tail]; } return sure ? [[x, y, z], [F.x, g, -0.95], ...tail] : null;
  }
  // Where the next one comes from: as far off as he can be, and never where you would see him appear.
  corner(wait) {
    const F = this.front, Y = this.out.yard, g = this.h.gy, P = this.me, H = P.head(), A = P.aim(); let best = null;
    for (let t = 0; t < 40; t++) { const x = F.x + (this.rand() < 0.5 ? -1 : 1) * (1.2 + this.rand() * 6.8), z = Y.z0 + 0.2 + this.rand() * (-1.0 - Y.z0 - 0.2); if (!this.open(x, z) || this.people.some((p) => p.yard && !p.dead && Math.hypot(p.x - x, p.z - z) < 0.7)) continue; const dx = x - H[0], dz = z - H[2], d = Math.hypot(dx, dz), seen = [0.3, 1.0, 1.6].some((y) => this.clear(...H, x, g + y, z)), back = (dx * A[0] + dz * A[2]) / d < 0.2; if (seen && !(wait > 8 && back) && wait < 14) continue; const way = this.approach(x, z); if (!way) continue; const s = Math.min(6, Math.abs(x - F.x)) + d * 0.1 - (seen ? 9 : 0); if (!best || s > best.s) best = { s, way }; }
    return best?.way;
  }
  reinforce() {
    const L = this.late, P = this.me; if (!L?.list.length || this.entered === undefined) return;
    if (!L.at) { const n = this.here(), t = this.time - Math.max(this.entered, L.from); if (((P.z < 0.5 || P.z > this.h.D - 0.3) && t < 30) || (!this.been && !this.front.off && this.front.d.open < 0.05) || n > L.when || t < (n ? 20 : 6)) return; L.at = this.time + 7 + this.rand() * 4; L.group = L.groups.shift(); this.score.late = (this.score.late || 0) + 1; this.emit('late', { again: L.told++ > 0, kind: this.h.yard === 'lane' ? 'lane' : this.h.flat ? 'stairs' : 'car', x: this.front.x, y: this.h.gy, z: this.out.yard.z0 - 3 }); return; }
    if (this.time < L.at) return; const way = this.corner(this.time - L.at); if (!way) return; const p = L.list.shift(); [p.x, p.y, p.z] = way[0]; p.away = false; p.path = way; p.pi = 1; p.gait = 'run'; p.known = { x: P.x, y: P.y, z: P.z, t: this.time, sure: 0.4 }; p.yaw = Math.atan2(way[1][0] - p.x, way[1][2] - p.z); this.people.push(p); this.score.armed++; L.at = this.time + 0.5 + this.rand() * 0.8; if (!--L.group) { L.at = 0; L.from = this.time; L.when = 1; }
  }
  // Nobody tells you how many are left. When only one or two are and you have not met anyone for a while, they come looking for you.
  come() {
    const P = this.me, L = this.people.filter((p) => p.armed && !p.dead && !p.tied && !p.over), all = !this.roomsLeft().length, h = P.head(); let met = false, came = false;
    for (const p of L) { const gave = p.mode === 'yield' || p.mode === 'down', d = Math.hypot(p.x - P.x, (p.y - P.y) * 2, p.z - P.z); if (gave && !p.fake) { if (d > 4 && !p.wanted && this.time - p.gave > 20) p.over = 1; continue; } came = came || p.seek; if ((p.sees && !p.asleep) || (d < 12 && this.pointed(p, 0.45) && this.clear(...h, ...this.minds.eye(p)))) met = true; } // somebody who gave up and was left lying there does not hold up the end
    if (met) this.met = this.time; if (this.entered === undefined || !L.length || L.length > 2) return; if (this.time - Math.max(this.met ?? 0, this.entered) > (all || came ? 10 : 40)) for (const p of L) this.minds.seek(p);
  }
  roomsLeft() { const L = this.h.rooms.filter((q) => !this.seen.has(q.id)); return this.range ? this.range.rooms(L) : L; }
  check() { this.checkAt = 0; }
  // Rooms as people count them: a yard belongs to the kitchen, a passage to the living room. A place is left while any part of it is.
  places(L = this.h.rooms) { return new Set(L.map((q) => q.of ?? q.id)).size; }
  // Lost without you being shot: the hostage is dead or the bomb went off.
  fail(why) { if (!this.done) { if (this.goal) this.goal.why = why; this.end(false, why); } }
  end(won, why) { if (this.done) return; this.done = { won, why, at: this.time }; { const g = this.goal, S = this.score; if (g) { S.goal = { k: g.k, ok: g.ok, why }; S.behind = this.left(); } } this.score.time = this.range ? this.range.time : this.time - (this.entered ?? this.time); this.score.dead = !won; this.score.looked = this.seen.size; this.me.tools.drop(); this.emit('end', { won, score: this.score }); }
  step(dt, I) {
    this.dt = dt; this.time += dt; this.wx?.step(dt); if (this.range) { I = this.range.hands(I); this.range.step(dt); } this.me.step(dt, I); this.doors.step(dt); this.gear.step(dt); this.smoke.step(dt); this.team?.step(dt); this.goal?.step(dt); const M = this.minds; M.hunting = 0; for (const p of this.people) if (p.mode === 'hunt') M.hunting++; for (const p of this.people) M.step(p, dt); this.tricks?.step(dt); const P = this.me; const inn = P.z > 0.1 && P.z < this.h.D - 0.1 && !P.vault; if (inn) this.been = true; if (this.entered === undefined && (inn || this.loud)) { this.entered = this.time; if (!this.loud) this.score.quiet = 1; this.emit('entered', {}); }
    // rooms count as checked once you have looked into the middle of them
    this.checkAt -= dt; if (this.checkAt <= 0) { this.checkAt = 0.25; if (!this.done && !P.dead) { this.come(); this.reinforce(); } const [hx, hy, hz] = P.head(), at = this.roomOf(P), had = this.seen.size; if (at >= 0) this.mark(at); this.chem(P, at); for (const q of this.h.rooms) { if (this.seen.has(q.id) || Math.abs(q.y - P.y) > 1) continue; const cx = (q.in.x0 + q.in.x1) / 2, cz = (q.in.z0 + q.in.z1) / 2, d = Math.hypot(cx - hx, cz - hz), [ax, , az] = P.aim(); if (d < 5 && (ax * (cx - hx) + az * (cz - hz)) / d > 0.6 && this.clear(hx, hy, hz, cx, q.y + 1.5, cz)) { this.mark(q.id); if (d < 4.2) this.peek = { q, at: this.time }; } } this.mine += this.seen.size - had; if (!this.done && !P.dead && (this.range ? this.range.over() : this.goal ? this.goal.over(this.left()) : this.left() === 0)) { this.clearAt = this.clearAt ?? this.time + 0.8; if (this.time > this.clearAt) this.end(true); } else this.clearAt = undefined; }
  }
  // You drop a chem light when a room is done: after a moment in it with nobody dangerous in sight. A small one you only looked into gets one thrown in.
  chem(P, at) {
    const h = this.h, key = (q) => q.of ?? q.id, G = this.gear, h0 = P.head(), sees = (p) => p.armed && !p.dead && !p.tied && !p.over && Math.abs(p.y - P.y) < 2 && (p.mode === 'fight' && p.sees || this.clear(...h0, ...this.minds.eye(p))); if (P.dead || this.done || this.range) return; const calm = !this.people.some(sees);
    if (at < 0 || !calm || G.lit.has(key(h.rooms[at]))) this.stay = 0; else { const k = key(h.rooms[at]); if (this.stayIn !== k) { this.stayIn = k; this.stay = 0; } this.stay += 0.25; if (this.stay > 1.3) G.chem(null); }
    const K = this.peek; if (!K) return; if (this.time - K.at > 3 || G.lit.has(key(K.q)) || at === K.q.id) this.peek = null; else if (calm && this.time - K.at > 0.7) { const i = K.q.in, x = (i.x0 + i.x1) / 2, z = (i.z0 + i.z1) / 2; if (Math.hypot(x - P.x, z - P.z) < 4.4 && this.clear(...h0, x, K.q.y + 1.2, z)) { G.chem(null, K.q.id); this.peek = null; } }
  }
  mark(id) { if (!this.seen.has(id)) { this.seen.add(id); this.emit('room', { id }); } }
}
