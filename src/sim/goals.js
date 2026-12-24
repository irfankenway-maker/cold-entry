// What a raid is for, besides clearing the house: somebody to bring out, somebody to take alive, a bomb to make safe, or things to find. No drawing here.
// Fair by rule: nothing about a goal goes wrong without a warning first. The clock can be seen, the wanted one is described before you go in, and does not die of the first shots.
import { along } from '../house/people.js'; import { CATALOG } from '../house/catalog.js'; import { rng } from '../rng.js'; import { MEN } from './looks.js'; import { Team } from './team.js'; import { clamp, turn, wrap } from './rules.js';
export const GOALS = ['rescue', 'capture', 'bomb', 'evidence'];
// Width, depth and height of everything that can be found, and what it is called.
export const THINGS = { bomb: [0.46, 0.34, 0.2, 'the device'], book: [0.18, 0.25, 0.035, 'the ledger'], papers: [0.3, 0.24, 0.02, 'the papers'], phone: [0.08, 0.16, 0.012, 'the phone'], case: [0.44, 0.33, 0.11, 'the case'], cold: [0.32, 0.24, 0.24, 'the cold box'], drive: [0.12, 0.09, 0.025, 'the drive'], plate: [0.2, 0.11, 0.015, 'the printing plate'] };
const TOPS = ['coffee_a', 'coffee_b', 'dining_table', 'round_table', 'desk', 'nightstand_a', 'nightstand_b', 'side_table', 'sideboard', 'commode', 'cupboard', 'counter', 'stool'], HOLD = { free: 1.1, safe: 4, take: 0.7 }, SPARE = 1.5, SEAT = 0.46;
// How long a bomb gives you, in seconds: more for more rooms, and more on the easier levels.
export const fuse = (rooms, level) => Math.max(150, Math.round(((70 + rooms * 15) * ({ easy: 2, normal: 1.6, hard: 1.35, real: 1.25 }[level] || 1.6)) / 5) * 5);
// Who is wanted: always the same one for the same house and story, so what the briefing says is true.
export const wanted = (troupe, key = 0) => { const L = (troupe?.armed || MEN).filter((k) => k !== 'a12'); return L[Math.abs(key) % L.length]; };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Goal {
  constructor(r, o) {
    Object.assign(this, { r, o, k: o.k, R: rng(((r.h.seed * 101 + (o.salt || 1) * 977) ^ 0x5eed) >>> 0), ok: false, missed: false, found: false, things: [], solid: [], trail: [], clock: 0, stage: 0 }); const h = r.h, n = r.nav, line = along(h).filter((q) => !['wc', 'hall'].includes(q.type) && q.of === undefined); this.deep = line.slice(Math.floor(line.length * 0.45)); this.line = line;
    r.nav = Object.assign(Object.create(Object.getPrototypeOf(n)), n, { ok: n.ok.map((g) => g.slice()), g: new Float32Array(n.N), from: new Int32Array(n.N), mark: new Int32Array(n.N), t: 0 }); this[this.k](); // its own map of the floor, because a chair or a bomb stands in the way
  }
  doorsOf(q) { return [...q.doors.map((k) => this.r.h.doors[k]), ...this.r.h.spots.filter((s) => s.a === q.id || s.b === q.id)].map((d) => { const s = (d.s0 + d.s1) / 2; return d.axis === 'x' ? [d.at, s] : [s, d.at]; }); }
  // ---- setting it up
  // Free floor by a wall, away from the doors, where something can stand without cutting anything off.
  floor(q, R) {
    const r = this.r, n = r.nav, i = q.in, door = this.doorsOf(q), L = []; for (let t = 0; t < 260; t++) { const x = this.R.range(i.x0 + 0.3, i.x1 - 0.3), z = this.R.range(i.z0 + 0.3, i.z1 - 0.3), far = Math.min(...door.map(([a, b]) => Math.hypot(a - x, b - z))); if (n.ok[q.f][n.at(x, z)] !== 1 || far < 1.15 || r.roomOf({ x, y: q.y, z }) !== q.id || r.people.some((p) => p.room === q.id && Math.hypot(p.x - x, p.z - z) < 0.8)) continue; L.push({ x, z, s: far * 0.5 - Math.min(x - i.x0, i.x1 - x, z - i.z0, i.z1 - z) * 1.2 }); }
    for (const { x, z } of L.sort((a, b) => b.s - a.s).slice(0, 30)) {
      let free = true; r.world.near(x - R, q.y + 0.03, z - R, x + R, q.y + 1.2, z + R, () => { free = false; }); if (!free) continue; const was = n.ok[q.f], g = was.slice(); let took = 0, lost = 0; for (let k = 0; k < n.N; k++) if (g[k]) { const [a, b] = n.xz(k); if (Math.hypot(a - x, b - z) < R + 0.2) { g[k] = 0; took++; } } n.whole(g); for (let k = 0; k < n.N; k++) if (was[k] && !g[k]) lost++; if (lost - took > 6) continue;
      n.ok[q.f] = g; this.solid.push({ x, y: q.y, z, R }); const [a, b] = door.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? p : m)); return { x, y: q.y, z, room: q.id, f: q.f, yaw: Math.atan2(a - x, b - z) };
    } return null;
  }
  place(R) { for (const L of [this.R.shuffle([...this.deep]), [...this.line].reverse()]) for (const q of L) { const s = this.floor(q, R); if (s) return s; } const q = this.line[this.line.length - 1], i = q.in, [x, z] = this.r.nav.land(q, (i.x0 + i.x1) / 2, (i.z0 + i.z1) / 2); return { x, y: q.y, z, room: q.id, f: q.f, yaw: 0 }; }
  // Somebody tied to a chair, deep in the house.
  rescue() {
    const r = this.r, s = this.place(0.27), rand = r.rand; r.rand = this.R; const p = r.minds.make({ id: 900, kind: 'calm', role: 'hide', room: s.room, f: s.f, x: s.x + Math.sin(s.yaw) * 0.05, y: s.y + SEAT, z: s.z + Math.cos(s.yaw) * 0.05, yaw: s.yaw, pose: 'sit', nerve: 0.3 }); r.rand = rand;
    Object.assign(p, { goal: true, mode: 'bound', tied: true, hold: 'tied', clip: 'sit', askAt: 4 }); this.p = p; this.chair = s; r.people.push(p); r.score.calm++; this.n = 1;
  }
  // One of the armed ones, deep in the house, who looks like nobody else in it.
  capture() {
    const r = this.r, look = this.o.look || wanted(r.troupe), all = [...r.people.filter((p) => p.armed), ...(r.late?.list || [])], pool = (r.troupe?.armed || MEN).filter((k) => k !== look), order = new Map(this.line.map((q, i) => [q.id, i])), L = r.people.filter((p) => p.armed).sort((a, b) => (order.get(b.room) ?? 0) - (order.get(a.room) ?? 0)), p = L[Math.floor(this.R() * Math.ceil(L.length * 0.4))]; if (!p) { this.ok = true; return; }
    for (const q of all) if (q !== p && q.look === look) q.look = pool[Math.floor(this.R() * pool.length)]; Object.assign(p, { look, wanted: true, hp: 160, fake: false, nerve: clamp(p.nerve, 0.4, 0.8) }); this.p = p; this.n = 1;
  }
  bomb() { const s = this.place(0.24); this.things.push({ k: 'bomb', id: 0, ...s, h: THINGS.bomb[2], done: false, t: 0 }); this.total = this.clock = fuse(this.r.places(), this.r.level); this.n = 1; }
  // On tables, desks and cupboards, each in another room, where you can reach them from the floor.
  evidence() {
    const want = this.o.items || ['book', 'papers', 'phone'], rooms = this.R.shuffle([...this.deep]).concat(this.R.shuffle(this.line.filter((q) => !this.deep.includes(q)))), used = new Set(); want.forEach((k, id) => { for (const again of [0, 1]) for (const q of rooms) { if (!again && used.has(q.id)) continue; const s = this.top(q, k); if (s) { used.add(q.id); this.things.push({ k, id, ...s, h: THINGS[k][2], done: false }); return; } } const s = this.place(0.2); this.things.push({ k, id, ...s, h: THINGS[k][2], done: false }); }); this.n = this.things.length;
  }
  top(q, k) {
    const r = this.r, n = r.nav, [w, d] = THINGS[k], S = this.R.shuffle(r.h.items.filter((i) => i.room === q.id && TOPS.includes(i.k))), small = r.h.items.filter((i) => i.room === q.id && i.form === 'small'); for (const i of S) for (let t = 0; t < 30; t++) {
      const c = CATALOG[i.k], a = this.R.range(-1, 1) * (c.w / 2 - w / 2 - 0.03), b = this.R.range(-1, 1) * (c.d / 2 - d / 2 - 0.03); if (c.w < w + 0.06 || c.d < d + 0.06) break; const x = i.x + a * Math.cos(i.r) + b * Math.sin(i.r), z = i.z - a * Math.sin(i.r) + b * Math.cos(i.r), y = i.y + c.h, R = Math.hypot(w, d) / 2 - 0.03; if (small.some((s) => x > s.foot.x0 - R && x < s.foot.x1 + R && z > s.foot.z0 - R && z < s.foot.z1 + R) || this.things.some((s) => Math.hypot(s.x - x, s.z - z) < 0.5)) continue; let free = true; r.world.near(x - R, y + 0.01, z - R, x + R, y + 0.3, z + R, () => { free = false; }); if (!free) continue; const s = n.snap(q.f, x, z, 7); if (s < 0) continue; const [sx, sz] = n.xz(s); if (r.roomOf({ x: sx, y: q.y, z: sz }) !== q.id || Math.hypot(sx - x, sz - z) > 0.85) continue; return { x, y, z, room: q.id, f: q.f, yaw: i.r + this.R.range(-0.5, 0.5) };
    } return null;
  }
  // ---- while it runs
  get lost() { return this.r.done && !this.r.done.won ? this.why : null; }
  // Where there is still something to do, for the lit door frames.
  rooms() { return this.ok ? [] : this.k === 'rescue' ? (this.p.tied ? [this.p.room] : []) : this.k === 'capture' ? (this.p.dead ? [] : [this.r.roomOf(this.p)]) : this.things.filter((t) => !t.done).map((t) => t.room); }
  // What you can do from here with your hands.
  jobs(P) { const L = []; if (this.k === 'rescue' && this.p.tied && !this.p.dead) L.push({ k: 'free', g: this.p, x: this.p.x, y: this.p.y + 0.35, z: this.p.z, hold: HOLD.free }); for (const t of this.things) if (!t.done) L.push({ k: t.k === 'bomb' ? 'safe' : 'take', g: t, x: t.x, y: t.y + t.h / 2, z: t.z, hold: t.k === 'bomb' ? HOLD.safe : HOLD.take }); const [hx, hy, hz] = P.head(), [ax, ay, az] = P.aim(); let best = null, bs = 0.72; for (const j of L) { if (j.y < P.y - 0.5 || j.y > P.y + 2) continue; const d = Math.hypot(j.x - P.x, j.z - P.z); if (d > (j.k === 'free' ? 1.5 : 1.3)) continue; const e = Math.hypot(j.x - hx, j.y - hy, j.z - hz) || 1, c = ((j.x - hx) * ax + (j.y - hy) * ay + (j.z - hz) * az) / e; if (c > bs || (d < 0.75 && c > 0.4)) { bs = Math.max(c, bs); j.c = c; best = j; } } return best; }
  use(j) {
    const r = this.r, t = j.g; if (j.k === 'free') { t.tied = false; t.up = 0; t.rising = null; t.mode = 'follow'; t.freed = r.time; this.stand = null; this.tell('free', { p: t }); r.emit('say', { p: t, k: 'thanks' }); } else { t.done = true; t.seen = true; const n = this.things.filter((q) => !q.done).length; if (n) this.tell('got', { t, n }); else this.win(t); } r.check();
  }
  win(t) { if (this.ok) return; this.ok = true; this.okAt = this.r.time; this.tell('ok', { t }); this.r.check(); }
  tell(s, o = {}) { this.r.emit('goal', { s, k: this.k, ...o }); }
  // Somebody of yours sees it: from now on you know which room.
  spot(who, o) { if (o.seen) return; o.seen = true; this.found = true; this.tell('found', { who, t: o === this.p ? null : o, p: o === this.p ? o : null, room: o === this.p ? this.r.roomOf(o) : o.room }); }
  look() {
    const r = this.r, L = this.k === 'rescue' || this.k === 'capture' ? [this.p] : this.things.filter((t) => !t.done); for (const o of L) { if (!o || o.seen || o.dead) continue; const c = o === this.p ? r.minds.eye(o) : [o.x, o.y + o.h + 0.05, o.z]; for (const P of r.side) { if (P.out) continue; const [hx, hy, hz] = P.head(), dx = c[0] - hx, dz = c[2] - hz, d = Math.hypot(dx, c[1] - hy, dz), at = P.mate ? P.yaw + P.aimYaw : P.yaw; if (d > (P.mate ? 7 : 11) || Math.abs(wrap(Math.atan2(dx, dz) - at)) > (P.mate ? 0.9 : 0.45) || !r.clear(hx, hy, hz, ...c)) continue; this.spot(P.mate ? P : 'me', o); break; } }
  }
  // The wanted one is worth more alive: nobody of yours can kill him, and you can only do it if you go on shooting after he gave up.
  spare(p, dmg, who) { const r = this.r; if (p.mode === 'yield' || p.mode === 'down') return r.time - (p.gave ?? -9) < SPARE ? 0 : dmg; if (p.tied) return dmg; if (who !== 'me') return Math.min(dmg, Math.max(0, p.hp - 40)); return p.hurtOnce ? Math.min(dmg, Math.max(0, p.hp - 20)) : ((p.hurtOnce = 1), Math.min(dmg, p.hp - 70)); }
  step(dt) {
    const r = this.r, P = r.me; if (r.done) return; const T = this.trail, l = T[T.length - 1]; if (!l || Math.hypot(P.x - l[0], P.y - l[1], P.z - l[2]) > 0.25) { T.push([P.x, P.y, P.z]); if (T.length > 240) T.shift(); } if ((this.lookAt = (this.lookAt || 0) - dt) <= 0) { this.lookAt = 0.15; this.look(); }
    if (this.k === 'bomb' && !this.ok && r.entered !== undefined) { if (!this.stage) { this.stage = 1; this.tell('start', { time: this.total }); } const b = this.clock; this.clock = Math.max(0, b - dt); if (b > 60 && this.clock <= 60) this.tell('minute'); if (!this.clock) { r.emit('blast', { at: [this.things[0].x, this.things[0].y + 0.2, this.things[0].z] }); r.me.dead = true; r.fail('bomb'); } }
    if (this.k === 'capture' && !this.ok && !this.missed) { if (this.p.dead) { this.missed = true; this.tell('missed'); } else if (this.p.tied) this.win(); }
    if (this.k === 'rescue') { if (this.p.dead) r.fail('hostage'); else if (!this.ok && !this.p.tied && (r.time - this.p.freed > 1.2)) this.win(); }
  }
  // Is there nothing left to do? Either everybody armed is down, or it is done and you walk out of the front door.
  over(left) { const P = this.r.me, D = this.r.h.D, out = (P.z < -0.6 || P.z > D + 0.6) && !P.vault && this.r.been && (this.k !== 'rescue' || ((this.p.z < 0.5 || this.p.z > D - 0.5) && !this.p.tied)); return !left ? this.ok || this.missed : this.ok && out; }
  get leaving() { return this.ok && this.r.left() > 0; }
  // ---- the hostage
  hostage(p, dt) {
    const r = this.r, P = r.me, d = Math.hypot(P.x - p.x, (P.y - p.y) * 1.5, P.z - p.z), k = Math.min(1, dt * 5); p.t += dt; p.moving = 0; p.legYaw += (0 - p.legYaw) * k; const to = Math.atan2(P.x - p.x, P.z - p.z); p.aimYaw = p.aimPitch = 0;
    if (p.tied) { p.clip = 'sit'; p.hold = 'tied'; p.flat = true; const near = d < 6 && r.clear(...r.minds.eye(p), ...P.head()); p.headYaw += ((near ? clamp(wrap(to - p.yaw), -0.9, 0.9) : Math.sin(r.time * 0.5) * 0.25) - p.headYaw) * k; if (d < 6.5 && r.entered !== undefined && r.time > p.askAt) { p.askAt = r.time + 14 + r.rand() * 8; r.emit('say', { p, k: 'help' }); r.noise(p.x, p.y + 1, p.z, 2.5, 'voice', p); } return; }
    if (!this.stand) { const [x, z] = r.nav.land(r.h.rooms[p.room], p.x + Math.sin(p.yaw) * 0.45, p.z + Math.cos(p.yaw) * 0.45); this.stand = { t: 0, x0: p.x, y0: p.y, z0: p.z, x, z }; }
    const S = this.stand; if (S.t < 1) { S.t = Math.min(1, S.t + dt / 1.1); const e = S.t * S.t * (3 - 2 * S.t); p.x = S.x0 + (S.x - S.x0) * e; p.z = S.z0 + (S.z - S.z0) * e; p.y = S.y0 + (p.floor - S.y0) * Math.min(1, e * 1.2); p.clip = S.t > 0.45 ? 'stand' : 'crouch'; p.cs = S.t > 0.45 ? 1 : 0; p.hold = 'none'; p.flat = false; return; }
    p.hold = 'none'; p.flat = false; const T = this.trail; let i = T.length - 1, s = 0; while (i > 0 && s < 1.5) { s += Math.hypot(T[i][0] - T[i - 1][0], T[i][2] - T[i - 1][2]); i--; } const c = T[i] || [P.x, P.y, P.z], e = Math.hypot(c[0] - p.x, (c[1] - p.y) * 1.5, c[2] - p.z), hot = r.time - (r.gunAt ?? -9) < 2.2, far = d > 1.9 && e > 0.55; p.scared = hot ? 1 : 0;
    if (far && (!hot || d > 4.5 || p.path) && r.time > (p.planAt || 0)) { p.planAt = r.time + 0.45; const q = Team.prototype.route.call({ r, zone: Team.prototype.zone }, p, ...c); if (q) { p.path = q; p.pi = 1; } } if (p.path && !far && d < 1.7) p.path = null; p.gait = d > 3.2 || P.sprint ? 'run' : 'walk'; p.pace = p.gait === 'run' ? 3.6 : 2.1;
    if (p.path) { const x = p.x, z = p.z; r.minds.walk(p, dt); if (Math.hypot(p.x - x, p.z - z) < 1e-4) p.held = (p.held || 0) + dt; else p.held = Math.max(0, (p.held || 0) - dt * 0.5); if (p.held > 4) { p.held = 0; p.path = null; } } else p.held = 0;
    if (p.moving > 0) { const run = p.moving > 2.6; p.clip = run ? 'run' : 'walk'; p.cs = p.moving / (run ? 3.75 : 1.02); p.yaw = turn(p.yaw, p.dir, dt * 7); } else { p.clip = hot ? 'cower' : 'scared'; p.cs = 1; p.yaw = turn(p.yaw, to, dt * 3); } p.headYaw += (clamp(wrap(to - p.yaw), -0.8, 0.8) * (p.moving > 0 ? 0.3 : 1) - p.headYaw) * k; if (d > 14 && !p.path) p.lost = (p.lost || 0) + dt;
  }
}
