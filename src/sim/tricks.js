// What some of them do besides shooting: hold a resident in front of them, wedge a door shut, hide, or cut the power. No drawing here.
// Fair by rule: every one of these can be heard before it can hurt you. A man with a resident calls out and talks before he shoots, furniture scrapes over the floor, somebody hiding breathes, and they shout before the lights go.
import { rng } from '../rng.js'; import { fuseBox } from '../house/fuse.js'; import { clamp, wrap } from './rules.js';
export const TRICKS = ['shield', 'block', 'hide', 'dark'];
// How likely each one is in a raid, how many kicks a wedged door takes, and how long a man with a resident waits while he can see you.
const ODDS = { easy: [0.25, 0.35, 0.45, 0.25], normal: [0.38, 0.5, 0.6, 0.38], hard: [0.45, 0.6, 0.75, 0.45], real: [0.45, 0.6, 0.75, 0.45] }, KICKS = { easy: 1, normal: 2, hard: 2, real: 3 }; export const WAIT = { easy: 14, normal: 10, hard: 8, real: 7 };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), BUSY = ['fight', 'yield', 'down', 'tied', 'dead', 'shield', 'grab', 'block', 'fuse'];
export class Tricks {
  constructor(r, o) {
    this.r = r; this.R = rng(((r.h.seed * 211 + (o.salt || 1) * 613) ^ 0x7a11) >>> 0); const odds = ODDS[r.level] || ODDS.normal; this.on = {}; TRICKS.forEach((k, i) => { const x = this.R(); this.on[k] = o.only ? o.only.includes(k) : x < odds[i]; }); this.next = 0; this.lurk = []; this.at = {}; this.off = null;
    r.fuse = fuseBox(r.h); if (r.fuse) Object.assign(r.fuse, { on: r.power, open: 0 }); if (['morning', 'noon'].includes(r.h.time) || !r.fuse || !r.power) this.on.dark = false; if (this.on.hide) this.hide();
  }
  // ---- hiding: out of sight of every door, in the dark if he can reach the switch
  hide() {
    const r = this.r, n = r.nav, L = r.people.filter((p) => p.armed && !p.asleep && !p.wanted && p.pose !== 'lie' && p.pose !== 'sit' && r.h.rooms[p.room].type !== 'hall'), want = 1 + (r.h.big && this.R() < 0.6 ? 1 : 0); L.sort((a, b) => ('ha'.indexOf(b.role[0]) - 'ha'.indexOf(a.role[0])) + this.R() * 0.5);
    for (const p of L) { if (this.lurk.length >= want) break; const q = r.h.rooms[p.room], s = this.nook(q, p); if (!s) continue; Object.assign(p, { x: s.x, z: s.z, y: q.y, yaw: s.yaw, want: s.yaw, lurk: true, role: 'hide', pose: 'crouch', duck: 1, clip: 'crouch', cs: 0, hold: 'low', breathAt: 1 + this.R() * 3 }); p.home = { x: s.x, z: s.z, yaw: s.yaw }; this.lurk.push(p); } void n;
  }
  // The place in a room that is seen from the fewest spots in its doorways.
  nook(q, p) {
    const r = this.r, n = r.nav, i = q.in, y = q.y, from = []; for (const id of q.doors) { const d = r.h.doors[id], m = (d.s0 + d.s1) / 2, ax = d.axis === 'x', sg = Math.sign(ax ? (i.x0 + i.x1) / 2 - d.at : (i.z0 + i.z1) / 2 - d.at) || 1; for (const v of [-0.3, 0, 0.3]) for (const u of [-0.35, 0.12]) from.push(ax ? [d.at + sg * u, m + v] : [m + v, d.at + sg * u]); } if (!from.length) return null; let best = null;
    for (let x = i.x0 + 0.24; x < i.x1 - 0.2; x += 0.24) for (let z = i.z0 + 0.24; z < i.z1 - 0.2; z += 0.24) { if (n.ok[q.f][n.at(x, z)] !== 1 || r.people.some((o) => o !== p && o.room === q.id && Math.hypot(o.x - x, o.z - z) < 0.7)) continue; let s = 0, near = 9; for (const [a, b] of from) { near = Math.min(near, Math.hypot(a - x, b - z)); if (!r.world.ray(...this.line(a, y + 1.6, b, x, y + 0.95, z), (o) => o.mat === 'glass')) s++; } if (near < 1.1) continue; const c = s / from.length + this.R() * 0.12 - Math.min(near, 4) * 0.03; if (!best || c < best.c) best = { c, s, x, z }; }
    if (!best || best.s > from.length * 0.5) return null; const [a, b] = from.reduce((m, f) => (Math.hypot(f[0] - best.x, f[1] - best.z) < Math.hypot(m[0] - best.x, m[1] - best.z) ? f : m)); return { x: best.x, z: best.z, yaw: Math.atan2(a - best.x, b - best.z) };
  }
  line(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1; return [ax, ay, az, dx / l || 1e-9, dy / l || 1e-9, dz / l || 1e-9, l]; }
  breathe(p) {
    const r = this.r; if (p.dead || p.mode === 'fight' || BUSY.includes(p.mode) || p.moving > 0) { if (BUSY.includes(p.mode)) p.lurk = false; return; } if (r.time < p.breathAt) return; const c = r.side.filter((P) => !P.out && Math.abs(P.y - p.y) < 1.5).sort((a, b) => flat(a, p) - flat(b, p))[0], d = c ? flat(c, p) : 99; if (d > 7.5) { p.breathAt = r.time + 0.5; return; }
    p.breathAt = r.time + (d < 4 ? 2.3 : 3) + this.R() * 0.9; p.heard = p.heard ?? r.time; r.emit('breath', { p, d }); if (d < 4.5 && !p.called && c.mate && r.team?.say(c, 'hear', 20, { now: 1 })) p.called = 1;
    if (!p.dim && !r.h.time && r.entered !== undefined && p.mode !== 'idle' && flat(r.me, p) > 2) { const L = r.h.lamps.filter((l) => l.room === p.room && l.on && !l.broken && !l.tv); if (L.length) { p.dim = 1; for (const l of L) l.on = false; r.lightDue = r.lampDue = true; r.emit('switchoff', { p, l: L[0] }); } } // he puts the light out: you see it under the door
  }
  // ---- deciding who does what, a few times a second
  step(dt) {
    const r = this.r; for (const p of this.lurk) if (p.lurk) this.breathe(p); if ((this.next -= dt) > 0) return; this.next = 0.4; if (r.done || r.entered === undefined || r.me.dead) return; const t = r.time - r.entered, up = r.people.filter((p) => p.armed && !p.dead && !p.lurk && !p.yard && !p.sees && !p.stun && !(p.daze > r.time) && !p.asleep && !p.lie && p.clip !== 'sit' && !p.up && !p.wanted && !p.trick && ['hold', 'hunt', 'wary', 'flee'].includes(p.mode));
    if (!up.length) return; if (this.on.block && t > 1.5) for (const p of up) if (this.wedge(p)) { this.on.block = false; return; } if (this.on.shield && t > 2) for (const p of up) if (this.seize(p)) { this.on.shield = false; return; }
    if (this.on.dark && t > 7 && r.power) { const L = up.map((p) => ({ p, d: flat(p, r.fuse) + Math.abs(p.y - r.fuse.y + 1.4) * 3 })).filter((q) => q.d < 16).sort((a, b) => a.d - b.d); for (const { p } of L.slice(0, 2)) if (this.dash(p)) { this.on.dark = false; return; } }
  }
  // Nobody of yours in sight of this place, or right beside it.
  quiet(x, y, z, near = 2.2) { const r = this.r; return !r.side.some((P) => !P.out && Math.abs(P.y - y) < 1.5 && (Math.hypot(P.x - x, P.z - z) < near || (Math.hypot(P.x - x, P.z - z) < 9 && r.clear(...P.head(), x, y + 1.2, z)))); }
  // ---- wedging a door: a chair under the handle, in a room with one door that opens into it
  wedge(p) {
    const r = this.r, q = r.h.rooms[r.roomOf(p)]; if (!q || q.type === 'hall' || q.doors.length !== 1) return false; const D = r.doors.by[q.doors[0]]; if (!D || D.off || D.broken || D.locked || D.block || D.d.ext) return false; const cx = (q.in.x0 + q.in.x1) / 2, cz = (q.in.z0 + q.in.z1) / 2, sd = r.doors.side(D, cx, cz); if (sd < 0 || r.doors.side(D, p.x, p.z) !== sd || !this.quiet(D.x, D.y, D.z)) return false;
    const n = r.nav, sg = [D.ox * 0.62, D.oz * 0.62], c = n.snap(q.f, D.x + sg[0] + D.cx * 0.1, D.z + sg[1] + D.cz * 0.1, 6); if (c < 0) return false; const [x, z] = n.xz(c); if (r.roomOf({ x, y: p.y, z }) !== q.id) return false; r.minds.go(p, q.f, x, z, 'run'); if (!p.path && Math.hypot(p.x - x, p.z - z) > 0.4) return false; Object.assign(p, { mode: 'block', trick: 'block', t: 0, job: { D, t: 0 } }); r.minds.say(p, 'block', 5); return true;
  }
  // ---- taking hold of a resident in the same room or the next
  seize(p) {
    const r = this.r, L = r.people.filter((q) => !q.armed && !q.dead && !q.tied && !q.goal && !q.holder && !['down', 'run'].includes(q.mode) && Math.abs(q.y - p.y) < 0.6 && flat(q, p) < 8 && this.quiet(q.x, q.y, q.z, 3)).sort((a, b) => flat(a, p) - flat(b, p)); for (const q of L) { const n = r.nav.land(r.h.rooms[q.room], q.x, q.z); r.minds.go(p, r.minds.floorAt(q.y), n[0], n[1], 'run'); let len = 0; if (p.path) for (let i = 1; i < p.path.length; i++) len += Math.hypot(p.path[i][0] - p.path[i - 1][0], p.path[i][2] - p.path[i - 1][2]); if ((!p.path && flat(p, q) > 0.9) || len > 11) { p.path = null; continue; } if (q.lie || q.clip === 'sit') { q.asleep = false; q.up = q.up || r.time + 0.2; q.after = 'cower'; if (q.mode === 'idle') q.mode = 'wary'; } Object.assign(p, { mode: 'grab', trick: 'shield', t: 0, cap: q }); r.minds.say(p, 'grab', 5); return true; } return false;
  }
  // ---- running for the fuse box
  dash(p) {
    const r = this.r, F = r.fuse, x = F.x + Math.sin(F.yaw) * 0.5, z = F.z + Math.cos(F.yaw) * 0.5; if (!this.quiet(F.x, 0, F.z, 2)) return false; const c = r.nav.snap(0, x, z, 5); if (c < 0) return false; const [a, b] = r.nav.xz(c); r.minds.go(p, 0, a, b, 'run'); if (!p.path && Math.hypot(p.x - a, p.z - b) > 0.4) return false; Object.assign(p, { mode: 'fuse', trick: 'dark', t: 0, job: { t: 0 } }); r.minds.say(p, 'dark', 4); return true;
  }
  // ---- what they do meanwhile: the clip, the hands and the speed of it
  act(p, dt, tx) {
    const r = this.r, M = r.minds;
    if (p.mode === 'block') {
      const { D } = p.job, w = M.walk(p, dt); if (D.off || D.broken || p.t > 9) { this.drop(p); return ['ready', 'aim', 1]; } if (w) return ['ready', 'low', 1]; M.face(p, Math.atan2(D.x - p.x, D.z - p.z), dt, 6); const J = p.job; if (D.d.open > 0.02) { if (D.want !== 0) r.doors.shut(D, 3.2, p); J.t = 0; return ['ready', 'none', 1]; }
      J.t += dt; if (!J.told && J.t > 0.15) { J.told = 1; r.emit('scrape', { D, p }); r.noise(D.x, D.y + 0.3, D.z, 7, 'scrape', p); } if (J.t > 1.35) { this.put(D, KICKS[r.level] || 2); this.drop(p, 'post'); } return ['crouch', 'none', 0];
    }
    if (p.mode === 'fuse') { const w = M.walk(p, dt), F = r.fuse; if (w) return ['ready', 'low', 1]; if (!r.power || p.t > 14 || flat(p, F) > 1.4) { this.drop(p); return ['ready', 'low', 1]; } M.face(p, F.yaw + Math.PI, dt, 6); p.job.t += dt; F.open = 1; if (p.job.t > 0.9) { this.by = p; r.cut(p); this.drop(p, 'post'); } return ['ready', p.job.t < 0.9 ? 'none' : 'low', 1]; }
    if (p.mode === 'grab') {
      const q = p.cap; if (q.dead || q.tied || q.holder || ['run', 'down'].includes(q.mode) || p.t > 12) { this.drop(p); return ['ready', 'low', 1]; } if (q.mode !== 'wary' && !q.up && !q.rising && q.path) q.path = null; if (M.walk(p, dt)) return ['ready', 'low', 1]; const d = flat(p, q); if (q.up || q.rising || q.lie || q.clip === 'sit') { M.face(p, Math.atan2(q.x - p.x, q.z - p.z), dt, 6); return ['ready', 'aim', 1]; }
      if (d > 0.75) { if (r.time > (p.reAt || 0)) { p.reAt = r.time + 0.6; M.go(p, M.floorAt(q.y), q.x, q.z, 'run'); if (!p.path) { p.x += ((q.x - p.x) / d) * Math.min(dt * 1.5, d - 0.6); p.z += ((q.z - p.z) / d) * Math.min(dt * 1.5, d - 0.6); } } return ['ready', 'low', 1]; } this.take(p, q); return ['ready', 'aim', 1];
    }
    return p.mode === 'shield' ? this.hold(p, dt, tx) : ['ready', 'low', 1];
  }
  // Back to what he would do anyway.
  drop(p, to) { const r = this.r; p.job = null; p.path = null; p.t = 0; p.delay = 0.2; if (p.cap && !p.cap.holder) p.cap = null; if (['block', 'grab', 'fuse'].includes(p.mode)) p.mode = 'hold'; if (to === 'post') r.minds.post(p); }
  put(D, n) { D.block = { n, full: n }; D.want = null; D.v = 0; D.d.open = 0; this.r.emit('wedged', { D }); }
  // ---- a man behind a resident
  take(p, q) {
    const r = this.r, n = r.nav, f = r.minds.floorAt(q.y), c = n.snap(f, q.x, q.z, 8), [x, z] = c < 0 ? [q.x, q.z] : n.xz(c), k = p.known || r.me; Object.assign(p, { mode: 'shield', t: 0, path: null, duck: 0, burst: 0, patience: WAIT[r.level] || 10, full: WAIT[r.level] || 10, mid: { x, z }, asks: 0, hot: 0, err: 0.1 * r.L.aim }); Object.assign(q, { holder: p, mode: 'held', path: null, t: 0, up: 0, rising: null, duck: 0, y: p.y }); p.yaw = Math.atan2(k.x - x, k.z - z); if (p.gun !== 'pistol') { p.gun = 'pistol'; r.emit('sidearm', { p }); }
    // He backs into the corner that is hardest to get behind.
    const Q = r.h.rooms[r.roomOf(p)]; if (Q) { const i = Q.in; let best = null; for (let a = i.x0 + 0.4; a < i.x1 - 0.35; a += 0.24) for (let b = i.z0 + 0.4; b < i.z1 - 0.35; b += 0.24) { if (n.ok[f][n.at(a, b)] !== 1 || !n.see(f, [x, z], [a, b])) continue; const edge = Math.min(a - i.x0, i.x1 - a) + Math.min(b - i.z0, i.z1 - b), far = Math.min(...Q.doors.map((id) => { const d = r.h.doors[id], m = (d.s0 + d.s1) / 2; return d.axis === 'x' ? Math.hypot(d.at - a, m - b) : Math.hypot(m - a, d.at - b); })), s = Math.min(far, 4) - edge * 0.8 - Math.hypot(a - x, b - z) * 0.2; if (!best || s > best.s) best = { s, x: a, z: b }; } if (best) p.goto = best; }
    r.emit('taken', { p, q }); r.minds.say(q, 'scream', 0.1); this.place(p);
  }
  place(p) { const q = p.cap, s = Math.sin(p.yaw), c = Math.cos(p.yaw), m = p.mid; p.x = m.x - s * 0.17 - c * 0.075; p.z = m.z - c * 0.17 + s * 0.075; q.x = m.x + s * 0.15 + c * 0.055; q.z = m.z + c * 0.15 - s * 0.055; q.y = p.y; q.yaw = p.yaw; }
  hold(p, dt, tx) {
    const r = this.r, M = r.minds, q = p.cap; if (!q || q.dead || p.daze > r.time || q.mode !== 'held') { this.free(p); return ['ready', 'aim', 1]; }
    const G = p.goto; let mv = 0; if (G) { const dx = G.x - p.mid.x, dz = G.z - p.mid.z, d = Math.hypot(dx, dz), s = Math.min(d, dt * 0.55); if (d < 0.03) p.goto = null; else { p.mid.x += (dx / d) * s; p.mid.z += (dz / d) * s; mv = 0.55; } } const near = r.side.filter((P) => !P.out && Math.abs(P.y - p.y) < 1.6).sort((a, b) => flat(a, p) - flat(b, p))[0]; M.face(p, p.known ? tx : p.yaw, dt, p.sees ? 2.1 : 1.4); this.place(p); p.drag = q.drag = mv;
    if (near && flat(near, p) < 9) M.say(p, 'shield', p.sees ? 7 : 8.5); if (near && flat(near, p) < 9 && p.t > 3) M.say(q, 'plead', 11);
    // His patience only runs while he can see one of yours, and comes back slowly when you are gone.
    if (p.sees) { p.met = r.time; if (!p.told) { p.told = 1; r.emit('standoff', { p, q }); } p.patience -= dt * (p.foe?.mate ? 0.35 : 1); if (r.time - (r.me.fired ?? -9) < 0.3 && flat(r.me, p) < 9) p.patience = Math.min(p.patience, 1.6); if (p.patience < p.full * 0.45 && !p.warned) { p.warned = 1; M.say(p, 'warn', 0.1); } } else p.patience = Math.min(p.full, p.patience + dt * 0.5);
    if (p.patience <= 0) { if (!p.hot) { p.hot = 1; p.shootAt = r.time + 0.45 * r.L.react; } p.err += (0.05 * r.L.aim - p.err) * (1 - Math.exp(-dt / 1.6)); if (p.sees && r.time > p.shootAt && Math.abs(wrap(tx - p.yaw - p.aimYaw)) < 0.25) { M.shoot(p); p.shootAt = r.time + (0.75 + r.rand() * 0.5) * r.L.react; } } return ['creep', 'aim', mv ? 0.55 : 0.001];
  }
  // You talk to him: every time he may let go, sooner if he is afraid or looks into a gun.
  talk(p, faced) {
    const r = this.r; p.asks++; if (p.asks === 1) p.patience = Math.min(p.full, p.patience + 2.5); if (p.asks > 1 && r.rand() < (0.2 + (1 - p.nerve) * 0.34 + (faced ? 0.12 : 0) + (r.score.dropped > 1 ? 0.06 : 0)) * r.L.yield) { p.fake = false; this.free(p, true); r.minds.yield(p); r.emit('talked', { p }); return; } r.minds.say(p, 'warn', 2.2);
  }
  // Lets go: the resident gets down, and he is on his own.
  free(p, calm) { const r = this.r, q = p.cap; p.cap = null; p.drag = 0; if (q && q.holder === p) { q.holder = null; q.drag = 0; if (!q.dead && q.mode === 'held') { q.mode = 'cower'; q.t = 0; } } if (p.mode === 'shield' && !p.dead) { p.mode = calm ? 'hold' : 'fight'; p.t = 0; p.burst = 0; p.shootAt = Math.max(p.shootAt, r.time + 0.55 * r.L.react); } r.emit('released', { p, q }); }
  // Who is talking to you right now, for the screen.
  get facing() { return this.r.people.find((p) => p.mode === 'shield' && !p.dead && p.told && (p.sees || this.r.time - (p.met || 0) < 2)); }
}
