// What some of them do besides shooting: hold a resident in front of them, wedge a door shut, hide, or cut the power. No drawing here.
// Fair by rule: every one of these can be heard before it can hurt you. A man with a resident calls out and talks before he shoots, furniture scrapes over the floor, somebody hiding breathes, and they shout before the lights go.
import { rng } from '../rng.js'; import { fuseBox } from '../house/fuse.js'; import { clamp, wrap } from './rules.js';
export const TRICKS = ['shield', 'block', 'hide', 'dark'];
// How likely each one is in a raid, how many kicks a wedged door takes, and how long a man with a resident waits while he can see you.
const ODDS = { easy: [0.25, 0.35, 0.45, 0.25], normal: [0.38, 0.5, 0.6, 0.38], hard: [0.45, 0.6, 0.75, 0.45], real: [0.45, 0.6, 0.75, 0.45] }, KICKS = { easy: 2, normal: 3, hard: 3, real: 4 }, HARD = { easy: 0.08, normal: 0.22, hard: 0.3, real: 0.35 }, CLOSE = 2.1; export const WAIT = { easy: 14, normal: 10, hard: 8, real: 7 };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), BUSY = ['fight', 'yield', 'down', 'tied', 'dead', 'shield', 'grab', 'block', 'fuse'];
export class Tricks {
  constructor(r, o) {
    this.r = r; this.R = rng(((r.h.seed * 211 + (o.salt || 1) * 613) ^ 0x7a11) >>> 0); const odds = ODDS[r.level] || ODDS.normal; this.on = {}; TRICKS.forEach((k, i) => { const x = this.R(); this.on[k] = o.only ? o.only.includes(k) : x < odds[i]; }); this.next = 0; this.lurk = []; this.soon = []; this.lit = [];
    r.fuse = fuseBox(r.h); if (r.fuse) Object.assign(r.fuse, { on: r.power, open: 0 }); if (['morning', 'noon'].includes(r.h.time) || !r.fuse || !r.power) this.on.dark = false; if (this.on.hide) this.hide();
  }
  // ---- hiding: out of sight of every door, in the dark if he can reach the switch
  hide() {
    const r = this.r, n = r.nav, L = r.people.filter((p) => p.armed && !p.asleep && !p.wanted && !p.run && p.pose !== 'lie' && p.pose !== 'sit' && r.h.rooms[p.room].type !== 'hall'), want = 1 + (r.h.big && this.R() < 0.6 ? 1 : 0); L.sort((a, b) => ('ha'.indexOf(b.role[0]) - 'ha'.indexOf(a.role[0])) + this.R() * 0.5);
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
    if (!p.dim && !r.h.time && r.entered !== undefined && p.mode !== 'idle' && flat(r.me, p) > 2) { const L = r.h.lamps.filter((l) => l.room === p.room && l.on && !l.broken && !l.tv && Math.hypot((l.x ?? 0) - p.x, (l.z ?? 0) - p.z) < 1.7); if (L.length) { p.dim = 1; for (const l of L) l.on = false; r.lightDue = r.lampDue = true; r.emit('switchoff', { p, l: L[0] }); } } // he puts the light out: you see it under the door
  }
  // ---- deciding who does what, a few times a second
  step(dt) {
    const r = this.r; for (const p of this.lurk) if (p.lurk) this.breathe(p); if (this.soon.length) { const L = this.soon.filter((q) => q.t <= r.time); if (L.length) { this.soon = this.soon.filter((q) => q.t > r.time); for (const q of L) q.f(); } } if ((this.next -= dt) > 0) return; this.next = 0.4; if (r.done || r.entered === undefined || r.me.dead) return; const t = r.time - r.entered, up = r.people.filter((p) => p.armed && !p.dead && !p.lurk && !p.yard && !p.sees && !p.stun && !(p.daze > r.time) && !p.asleep && !p.lie && p.clip !== 'sit' && !p.up && !p.wanted && !p.trick && ['hold', 'hunt', 'wary', 'flee'].includes(p.mode));
    if (!up.length) return; if (this.on.block && t > 1.5) for (const p of up) if (this.wedge(p)) { this.on.block = r.band?.more() || false; return; } if (this.on.shield && t > 2) for (const p of up) if (this.seize(p)) { this.on.shield = false; return; }
    if (this.on.dark && t > 5 && r.power) { const L = up.map((p) => ({ p, d: flat(p, r.fuse) + Math.abs(p.y - r.fuse.y + 1.4) * 3 })).filter((q) => q.d < 24).sort((a, b) => a.d - b.d); this.turn = (this.turn || 0) + 1; /* two of the nearest five at a time: planning five ways at once is a hitch */ for (let i = 0; i < Math.min(2, L.length); i++) if (this.dash(L[(this.turn * 2 + i - 2) % Math.min(5, L.length)].p)) { this.on.dark = false; return; } }
  }
  // Nobody of yours in sight of this place, or right beside it.
  quiet(x, y, z, near = 2.2) { const r = this.r; return !r.side.some((P) => !P.out && Math.abs(P.y - y) < 1.5 && (Math.hypot(P.x - x, P.z - z) < near || (Math.hypot(P.x - x, P.z - z) < 9 && r.clear(...P.head(), x, y + 1.2, z)))); }
  // ---- wedging a door: a chair under the handle, in a room with one door that opens into it
  wedge(p) {
    const r = this.r, q = r.h.rooms[r.roomOf(p)]; if (!q || q.type === 'hall' || q.doors.length !== 1) return false; const D = r.doors.by[q.doors[0]]; if (!D || D.off || D.broken || D.locked || D.block || D.wedge || D.d.ext) return false; const cx = (q.in.x0 + q.in.x1) / 2, cz = (q.in.z0 + q.in.z1) / 2, sd = r.doors.side(D, cx, cz); if (sd < 0 || r.doors.side(D, p.x, p.z) !== sd || !this.quiet(D.x, D.y, D.z)) return false;
    const n = r.nav, sg = [D.ox * 0.62, D.oz * 0.62], c = n.snap(q.f, D.x + sg[0] + D.cx * 0.1, D.z + sg[1] + D.cz * 0.1, 6); if (c < 0) return false; const [x, z] = n.xz(c); if (r.roomOf({ x, y: p.y, z }) !== q.id) return false; r.minds.go(p, q.f, x, z, 'run'); if (!p.path && Math.hypot(p.x - x, p.z - z) > 0.4) return false; Object.assign(p, { mode: 'block', trick: 'block', t: 0, job: { D, t: 0 } }); (p.spoke = -99, r.minds.say(p, 'block', 5)); return true;
  }
  // ---- taking hold of a resident in the same room or the next
  seize(p) {
    const r = this.r, L = r.people.filter((q) => !q.armed && !q.dead && !q.tied && !q.goal && !q.holder && !['down', 'run'].includes(q.mode) && Math.abs(q.y - p.y) < 0.6 && flat(q, p) < 12 && this.quiet(q.x, q.y, q.z, 3)).sort((a, b) => flat(a, p) - flat(b, p)); for (const q of L) { const n = r.nav.land(r.h.rooms[q.room], q.x, q.z); r.minds.go(p, r.minds.floorAt(q.y), n[0], n[1], 'run'); let len = 0; if (p.path) for (let i = 1; i < p.path.length; i++) len += Math.hypot(p.path[i][0] - p.path[i - 1][0], p.path[i][2] - p.path[i - 1][2]); if ((!p.path && flat(p, q) > 0.9) || len > 16) { p.path = null; continue; } if (q.lie || q.clip === 'sit') { q.asleep = false; q.up = q.up || r.time + 0.2; q.after = 'cower'; if (q.mode === 'idle') q.mode = 'wary'; } Object.assign(p, { mode: 'grab', trick: 'shield', t: 0, cap: q }); (p.spoke = -99, r.minds.say(p, 'grab', 5)); return true; } return false;
  }
  // ---- running for the fuse box
  dash(p) {
    const r = this.r, F = r.fuse, x = F.x + Math.sin(F.yaw) * 0.5, z = F.z + Math.cos(F.yaw) * 0.5; if (!this.quiet(F.x, 0, F.z, 2)) return false; const c = r.nav.snap(0, x, z, 5); if (c < 0) return false; const [a, b] = r.nav.xz(c); r.minds.go(p, 0, a, b, 'run'); if (!p.path && Math.hypot(p.x - a, p.z - b) > 0.4) return false; if ((p.path || []).some((q, i) => i % 2 === 0 && !this.quiet(q[0], q[1], q[2], 1.6))) { p.path = null; return false; } /* not straight past your gun */ Object.assign(p, { mode: 'fuse', trick: 'dark', t: 0, job: { t: 0 } }); (p.spoke = -99, r.minds.say(p, 'dark', 4)); return true;
  }
  // They wanted it dark, and they have torches. One or two of them come for you: you see the beam before you see the man, and whoever stands in it is seen by all of them.
  night() {
    const r = this.r, ok = (p) => !p.dead && !r.power && !['yield', 'down', 'tied', 'held'].includes(p.mode), on = (p) => { if (!p.torch) { p.torch = true; r.emit('torch', { p }); } }, L = [...r.people, ...(r.late?.list || [])].filter((p) => p.armed && !p.dead && !p.lurk && !p.asleep); L.forEach((p) => this.soon.push({ t: r.time + 2 + this.R() * 4, f: () => { if (ok(p)) on(p); } }));
    const G = L.filter((p) => !p.trick && !p.yard && !p.wanted && !p.sees && ['hold', 'hunt', 'wary', 'flee'].includes(p.mode)).sort((a, b) => flat(a, r.me) - flat(b, r.me)).slice(0, r.level === 'easy' ? 1 : 2); G.forEach((p, i) => this.soon.push({ t: r.time + 4 + i * 0.7, f: () => { if (!ok(p)) return; on(p); if (!p.sees) r.minds.seek(p); } }));
  }
  // Two torches burn at a time, those that matter most to you: the ones you can see, on your floor, near you. The others are off, so nobody is ever lit by a torch that is not on the screen.
  get torches() { if (this.r.power) return []; if (this.r.time >= (this.pickAt || 0)) this.pick(); return this.lit.filter((p) => this.holds(p)); }
  holds(p) { return p.torch && !p.dead && p.gun && !['yield', 'down', 'tied', 'held'].includes(p.mode); }
  pick() { const r = this.r, me = r.me, h = me.head(); this.pickAt = r.time + 0.25; this.lit = r.people.filter((p) => this.holds(p)).map((p) => ({ p, s: flat(p, me) + Math.abs(p.y - me.y) * 4 - (this.lit.includes(p) ? 1.5 : 0) - (flat(p, me) < 14 && r.clear(...h, ...r.minds.eye(p)) ? 6 : 0) })).filter((q) => q.s < 18).sort((a, b) => a.s - b.s).slice(0, 2).map((q) => q.p); }
  // Does one of them have his light on you?
  beam(P) { const r = this.r, B = (P.inBeam ||= { t: -9, on: false }); if (r.power || r.time - B.t < 0.08) return !r.power && B.on; B.t = r.time; const [x, y, z] = P.head(); B.on = this.torches.some((p) => { const [ex, ey, ez] = r.minds.eye(p), dx = x - ex, dz = z - ez, d = Math.hypot(dx, dz); return d < 8.5 && Math.abs(y - ey) < d * 0.5 + 0.4 && Math.abs(wrap(Math.atan2(dx, dz) - p.yaw - (p.aimYaw || 0))) < 0.36 && r.clear(ex, ey - 0.15, ez, x, y - 0.3, z); }); return B.on; }
  // ---- what they do meanwhile: the clip, the hands and the speed of it
  act(p, dt, tx) {
    const r = this.r, M = r.minds;
    if (p.mode === 'block') {
      const { D } = p.job, w = M.walk(p, dt); if (D.off || D.broken || p.t > 9) { this.drop(p); return ['ready', 'aim', 1]; } if (w) return ['ready', 'low', 1]; M.face(p, Math.atan2(D.x - p.x, D.z - p.z), dt, 6); const J = p.job; if (D.d.open > 0.02) { if (D.want !== 0) r.doors.shut(D, 3.2, p); J.t = 0; return ['ready', 'none', 1]; }
      J.t += dt; if (!J.told && J.t > 0.15) { J.told = 1; r.emit('scrape', { D, p }); r.noise(D.x, D.y + 0.3, D.z, 7, 'scrape', p); } const dug = r.band?.k === 'dug'; /* boards and a hammer take longer than a chair, and you hear every blow */ if (dug && J.t > 1.3 + 0.42 * (J.blows || 0) && (J.blows || 0) < 5) { J.blows = (J.blows || 0) + 1; r.emit('nail', { D, p, n: J.blows }); r.noise(D.x, D.y + 1, D.z, 9, 'scrape', p); } if (J.t > (dug ? 3.5 : 1.35)) { p.nerve = Math.max(p.nerve, 0.7); this.put(D, this.kicks + (dug ? 1 : 0), dug); this.drop(p, 'post'); } return ['crouch', 'none', 0];
    }
    if (p.mode === 'fuse') { const w = M.walk(p, dt), F = r.fuse; if (w) return ['ready', 'low', 1]; if (!r.power || p.t > 14 || flat(p, F) > 1.4) { this.drop(p); return ['ready', 'low', 1]; } M.face(p, F.yaw + Math.PI, dt, 6); const J = p.job; J.t += dt; F.open = 1; if (J.t > 0.9) { this.by = p; r.cut(p); this.drop(p, 'post'); } return ['ready', J.t < 0.9 ? 'none' : 'low', 1]; }
    if (p.mode === 'grab') {
      const q = p.cap; if (q.dead || q.tied || q.holder || ['run', 'down'].includes(q.mode) || p.t > 12) { this.drop(p); return ['ready', 'low', 1]; } if (q.mode !== 'wary' && !q.up && !q.rising && q.path) q.path = null; if (M.walk(p, dt)) return ['ready', 'low', 1]; const d = flat(p, q); if (q.up || q.rising || q.lie || q.clip === 'sit') { M.face(p, Math.atan2(q.x - p.x, q.z - p.z), dt, 6); return ['ready', 'aim', 1]; }
      if (d > 0.75) { if (r.time > (p.reAt || 0)) { p.reAt = r.time + 0.6; M.go(p, M.floorAt(q.y), q.x, q.z, 'run'); if (!p.path) { p.x += ((q.x - p.x) / d) * Math.min(dt * 1.5, d - 0.6); p.z += ((q.z - p.z) / d) * Math.min(dt * 1.5, d - 0.6); } } return ['ready', 'low', 1]; } this.take(p, q); return ['ready', 'aim', 1];
    }
    return p.mode === 'shield' ? this.hold(p, dt, tx) : ['ready', 'low', 1];
  }
  // Back to what he would do anyway.
  drop(p, to) { const r = this.r; p.job = null; p.path = null; p.t = 0; p.delay = 0.2; if (p.cap && !p.cap.holder) p.cap = null; if (['block', 'grab', 'fuse'].includes(p.mode)) p.mode = 'hold'; if (to === 'post') r.minds.post(p); }
  // Kicks against a door he wedged: whoever is inside says what he will do, his first round goes through the top of the door, and only then does he mean it.
  rammed(D, who) {
    const r = this.r, P = who === 'me' || !who ? r.me : who; if (D.fired || r.level === 'easy') return; const L = r.people.filter((p) => p.armed && p.gun && !p.dead && !p.asleep && !p.lie && !p.lurk && !p.sees && !p.stun && !(p.daze > r.time) && ['hold', 'hunt', 'wary'].includes(p.mode) && Math.abs(p.y - D.y) < 1 && r.doors.side(D, p.x, p.z) > 0 && flat(p, D) < 6 && r.clear(p.x, p.y + 1.4, p.z, D.x + D.ox * 0.25, D.y + 1.2, D.z + D.oz * 0.25)).sort((a, b) => flat(a, D) - flat(b, D)), p = L[0]; if (!p) return; D.fired = 1;
    p.path = null; p.known = { x: P.x, y: P.y, z: P.z, t: r.time, sure: 0.6 }; p.foe = P; p.mode = 'fight'; p.t = 0; p.blind = p.gun === 'rifle' ? 5 : 3; p.shootAt = r.time + 1.9; p.err = 0.09; p.spoke = r.time; p.high = [D.x, D.y + 1.86, D.z]; r.emit('say', { p, k: 'through' });
  }
  get kicks() { return KICKS[this.r.level] || 2; }
  put(D, n, nails) { D.block = nails ? { n, full: n, nails: 1 } : { n, full: n }; D.want = null; D.v = 0; D.d.open = 0; this.r.emit('wedged', { D, nails }); }
  // ---- a man behind a resident
  take(p, q) {
    const r = this.r, n = r.nav, f = r.minds.floorAt(q.y), c = n.snap(f, q.x, q.z, 8), [x, z] = c < 0 ? [q.x, q.z] : n.xz(c), k = p.known || r.me; Object.assign(p, { mode: 'shield', trick: 'shield', cap: q, t: 0, path: null, duck: 0, burst: 0, patience: WAIT[r.level] || 10, full: WAIT[r.level] || 10, mid: { x, z }, asks: 0, trust: 0, hard: this.R() < (HARD[r.level] ?? 0.22), hot: 0, warned: 0, lean: 0, out: false, leanAt: 0, err: 0.1 * r.L.aim }); Object.assign(q, { holder: p, mode: 'held', path: null, t: 0, up: 0, rising: null, duck: 0, y: p.y }); p.yaw = Math.atan2(k.x - x, k.z - z); if (p.gun !== 'pistol') { p.gun = 'pistol'; r.emit('sidearm', { p }); }
    // He backs into the corner that is hardest to get behind.
    const Q = r.h.rooms[r.roomOf(p)]; if (Q) { const i = Q.in; let best = null; for (let a = i.x0 + 0.4; a < i.x1 - 0.35; a += 0.24) for (let b = i.z0 + 0.4; b < i.z1 - 0.35; b += 0.24) { if (n.ok[f][n.at(a, b)] !== 1 || !n.see(f, [x, z], [a, b])) continue; const edge = Math.min(a - i.x0, i.x1 - a) + Math.min(b - i.z0, i.z1 - b), far = Math.min(...Q.doors.map((id) => { const d = r.h.doors[id], m = (d.s0 + d.s1) / 2; return d.axis === 'x' ? Math.hypot(d.at - a, m - b) : Math.hypot(m - a, d.at - b); })), s = Math.min(far, 4) - edge * 0.8 - Math.hypot(a - x, b - z) * 0.2; if (!best || s > best.s) best = { s, x: a, z: b }; } if (best) p.goto = best; }
    r.emit('taken', { p, q }); r.minds.say(q, 'scream', 0.1); this.place(p);
  }
  // Hidden behind the resident, or leaning out to the right to look and to shoot (lean 0 to 1).
  place(p) { const q = p.cap, s = Math.sin(p.yaw), c = Math.cos(p.yaw), m = p.mid, a = 0.02 + 0.13 * p.lean, b = -0.02 - 0.05 * p.lean; p.x = m.x - s * 0.15 - c * a; p.z = m.z - c * 0.15 + s * a; q.x = m.x + s * 0.14 - c * b; q.z = m.z + c * 0.14 + s * b; q.y = p.y; q.yaw = p.yaw; }
  hold(p, dt, tx) {
    const r = this.r, M = r.minds, q = p.cap, me = r.me; if (!q || q.dead || p.daze > r.time || q.mode !== 'held') { this.free(p); return ['ready', 'aim', 1]; }
    const G = p.goto; let mv = 0; if (G) { const dx = G.x - p.mid.x, dz = G.z - p.mid.z, d = Math.hypot(dx, dz), s = Math.min(d, dt * 0.55); if (d < 0.03) p.goto = null; else { p.mid.x += (dx / d) * s; p.mid.z += (dz / d) * s; mv = 0.55; } } const near = r.side.filter((P) => !P.out && Math.abs(P.y - p.y) < 1.6).sort((a, b) => flat(a, p) - flat(b, p))[0], dm = flat(me, p); M.face(p, p.known ? tx : p.yaw, dt, p.sees ? 2.6 : 1.4);
    // He looks around the resident for a moment, then he is behind them again. When he shoots he has to come out for it.
    if (p.hot) { const w = p.shootAt - r.time; p.peek = w < 0.55 || r.time - (p.fired ?? -9) < 0.3; } else if (r.time > (p.leanAt || 0)) { p.peek = !p.peek; p.leanAt = r.time + (p.peek ? 1 + r.rand() * 0.5 : 1.7 + r.rand() * 1.2); } p.lean += clamp((p.peek ? 1 : 0) - p.lean, -dt * 3.4, dt * 3.4); this.place(p); p.drag = q.drag = mv;
    if ((p.eyeAt = (p.eyeAt || 0) - dt) <= 0) { p.eyeAt = 0.12; p.front = !me.out && Math.abs(me.y - p.y) < 1.6 && dm < 9 && r.clear(...me.head(), p.x, p.y + 1.45, p.z); }
    if (near && flat(near, p) < 9) M.say(p, 'shield', p.sees ? 7 : 8.5); if (near && flat(near, p) < 9 && p.t > 3) M.say(q, p.front && r.rand() < 0.6 ? 'held' : 'plead', 11);
    if (p.front && !p.told) { p.told = 1; r.emit('standoff', { p, q }); this.help(p); }
    // His patience only runs while he can see one of yours, and comes back slowly when you are gone. Lost sight of you for a moment: he has to warn you all over again.
    if (p.sees) { p.met = r.time; p.patience -= dt * (p.foe?.mate ? 0.35 : dm < CLOSE ? 1.8 : 1); if (p.foe === me && p.front && r.time - (me.fired ?? -9) < 0.3 && Math.abs(wrap(Math.atan2(p.x - me.x, p.z - me.z) - me.yaw)) < 0.28) p.patience = Math.min(p.patience, 1.5); /* a shot at somebody else is not a shot at him */ } else { p.patience = Math.min(p.full, p.patience + dt * 0.5); if (r.time - (p.met || 0) > 1.5 && (p.hot || p.warned)) { p.hot = 0; p.warned = 0; p.patience = Math.max(p.patience, 2.2); } }
    if (p.sees && p.patience < 1.5 && !p.warned) { p.warned = p.spoke = r.time; r.emit('say', { p, k: 'warn' }); }
    if (p.patience <= 0 && p.sees) { if (!p.hot) { p.hot = 1; p.shootAt = Math.max(r.time + 0.6 * r.L.react, p.warned + 1.25); } p.err += (0.05 * r.L.aim - p.err) * (1 - Math.exp(-dt / 1.6)); if (r.time > p.shootAt && p.lean > 0.85 && Math.abs(wrap(tx - p.yaw - p.aimYaw)) < 0.25) { M.shoot(p); p.fired = r.time; p.shootAt = r.time + (1.15 + r.rand() * 0.5) * r.L.react; } } else if (p.patience > 1.5 && p.hot) p.hot = 0; return ['creep', 'aim', mv ? 0.55 : 0.001];
  }
  // Somebody else in the building hears him and comes to help, a few seconds after the talking starts.
  help(p) { const r = this.r; if (r.level === 'easy' || this.R() > 0.65) return; const L = r.people.filter((q) => q !== p && q.armed && !q.dead && !q.asleep && !q.lurk && !q.yard && !q.wanted && !q.run && !q.sees && ['hold', 'hunt', 'wary', 'idle', 'flee'].includes(q.mode) && flat(q, p) + Math.abs(q.y - p.y) * 2 < 16).sort((a, b) => flat(a, p) - flat(b, p)); if (L[0]) this.soon.push({ t: r.time + 3.5, f: () => { const q = L[0]; if (q.dead || q.sees || !p.cap || p.dead) return; r.minds.say(q, 'alarm', 1); r.minds.seek(q); } }); }
  // You talk to him. It takes a calm voice: time to answer between two calls, your gun off him, and a few steps between you. Some never give up.
  talk(p, faced) {
    const r = this.r, me = r.me, gap = r.time - (p.askT ?? -9), rush = gap < 2.4, gun = me.ads > 0.4 && faced, close = flat(me, p) < CLOSE; p.askT = r.time; p.asks++; if (rush) { p.rush = r.time; p.patience -= 1.4; } else { p.patience = Math.min(p.full, p.patience + (gun ? 0.4 : 1.5)); if (!gun) p.trust += (0.22 + (1 - p.nerve) * 0.22 + (close ? 0 : 0.1) + (r.score.dropped > 1 ? 0.06 : 0)) * Math.min(1.3, r.L.yield); }
    if (p.trust >= 1 && !rush && !p.hard) { p.fake = false; const q = p.cap; this.free(p, true); r.minds.yield(p); r.score.talked = (r.score.talked || 0) + 1; r.emit('talked', { p, q }); this.soon.push({ t: r.time + 1.7, f: () => { if (q && !q.dead) r.minds.say(q, 'thanks', 0.1); } }); return; } if (!p.warned) r.minds.say(p, rush ? 'warn' : 'shield', 2.2);
  }
  // What to do about him, in a few words, for the screen.
  hint(p) { const r = this.r, me = r.me, t = r.time; if (p.hot || p.patience <= 0) return 'He shoots now'; if (!p.sees && t - (p.met ?? -9) > 1) return 'He cannot see you in the dark'; if (p.patience < 1.6) return 'He is about to shoot'; if (t - (p.rush ?? -9) < 2) return 'Too fast. Give him time to answer'; if (me.ads > 0.4 && r.pointed(p, 0.7)) return 'Lower your gun, or he will not listen'; if (flat(me, p) < CLOSE) return 'Too close. Step back'; if (t - (p.askT ?? -9) < 2.4) return p.hard && p.trust > 0.9 ? 'He will never give up' : p.trust > 0.55 ? 'He is listening' : 'Wait for his answer'; return p.hard && p.trust > 0.9 ? 'He will never give up. Wait until he leans out' : p.trust > 0.55 ? 'He is listening. Once more' : 'Talk him down'; }
  // Lets go: the resident gets down, and he is on his own.
  free(p, calm) { const r = this.r, q = p.cap; p.cap = null; p.drag = 0; if (q && q.holder === p) { q.holder = null; q.drag = 0; if (!q.dead && q.mode === 'held') { q.mode = 'cower'; q.t = 0; const n = r.nav, f = r.minds.floorAt(q.y); if (calm) for (const [a, l] of [[0.7, 1.7], [-0.7, 1.7], [0, 1.3], [1.6, 1.4], [-1.6, 1.4]]) { const c = n.snap(f, q.x + Math.sin(q.yaw + a) * l, q.z + Math.cos(q.yaw + a) * l, 4); if (c < 0) continue; const [x, z] = n.xz(c); if (Math.hypot(x - q.x, z - q.z) < 0.8) continue; r.minds.go(q, f, x, z, 'run'); if (q.path) { q.mode = 'run'; break; } } /* gets away from him first */ } } if (p.mode === 'shield' && !p.dead) { p.mode = calm ? 'hold' : 'fight'; p.t = 0; p.burst = 0; p.shootAt = Math.max(p.shootAt, r.time + 0.55 * r.L.react); } r.emit('released', { p, q }); }
  // Who is talking to you right now, for the screen.
  get facing() { return this.r.people.find((p) => p.mode === 'shield' && !p.dead && p.told && p.front); }
}
