// The man a case is about (cases.js). In one raid he runs: once it gets loud he shouts, picks up his things and makes for the back door, across the yard and over the fence. In the last one he leads the others. No drawing here.
// Fair by rule: he shouts before he runs, his steps and doors are heard, he never shoots while he runs, and you can stop him anywhere on the way. If he gets away, nobody is still there to look for.
import { FENCE } from '../house/rear.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), OVER = ['yield', 'down', 'tied', 'dead', 'freeze'], UP = 1.15 /* so long he needs to get over the fence */, SPEED = 3.3;
export class Face {
  constructor(r, o) {
    this.r = r; this.o = o; this.state = 'wait'; this.p = null; this.gone = false; const h = r.h, F = r.front, B = r.out.back, L = r.people.filter((p) => p.armed); if (!L.length) return;
    // He is awake, on his feet and far from the front door. When he is going to run he is not far from the back one.
    const way = (p, x, z) => { const n = r.minds.way(p, 0, x, z); let l = 0; for (let i = 1; n && i < n.length; i++) l += Math.hypot(n[i][0] - n[i - 1][0], n[i][2] - n[i - 1][2]); return l; }; const E = h.back != null && h.doors[h.back], exit = o.run && E && B?.fence ? { x: (E.s0 + E.s1) / 2, z: h.D } : null; let p = L.map((q) => ({ q, l: way(q, F.x, 0.6) - (exit ? way(q, exit.x, h.D - 0.62) * 0.8 : 0) - (q.lie || q.clip === 'sit' ? 1.5 : 0) })).sort((a, b) => b.l - a.l)[0].q;
    if (p.lie || p.clip === 'sit' || p.pose !== 'stand') { const i = r.people.indexOf(p), q = h.rooms[p.room]; p = r.people[i] = r.minds.make({ ...h.people[i], pose: 'stand', role: 'guard', x: (q.in.x0 + q.in.x1) / 2, z: (q.in.z0 + q.in.z1) / 2 }); }
    p.look = o.look; p.asleep = p.fake = false; p.role = 'guard'; p.gun ||= 'pistol'; p.star = true; p.nerve = o.last ? 0.95 : 0.55; this.p = p; if (o.last) p.lead = true;
    if (exit) { this.exit = exit; this.fence = B.fence.z1; p.run = true; this.D = r.doors.by[h.back]; } else this.state = 'stay';
  }
  // Somebody of yours close in front of him, whom he can see: then he does not run past, he deals with them first.
  met() { const r = this.r, p = this.p, e = r.minds.eye(p); return r.side.find((T) => { if (T.out || T.dead || Math.abs(T.y - p.y) > 1.3) return false; const dx = T.x - p.x, dz = T.z - p.z, d = Math.hypot(dx, dz); return d < 4.5 && (d < 1.4 || (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d > 0.6) && r.clear(...e, ...T.head()); }); }
  route() { const r = this.r, p = this.p, E = this.exit, g = r.h.gy, out = [[E.x, 0, E.z + 0.1], [E.x, g, E.z + 0.75], [E.x, g, this.fence - 0.34]]; if (p.z > r.h.D) return [[p.x, p.y, p.z], ...out.filter((q) => q[2] > p.z + 0.05)]; const n = r.minds.way(p, 0, E.x, r.h.D - 0.62); return n && [...n, ...out]; }
  step(dt) {
    const r = this.r, p = this.p; if (!p || this.gone || r.done) return;
    if (this.state === 'climb') { this.climb(dt); return; } if (p.z > r.h.D + 0.3 && !p.over && ['yield', 'down'].includes(p.mode) && r.time - p.gave > 12 && r.me.tie !== p && !(r.me.z > r.h.D && flat(r.me, p) < 4)) p.over = 1; /* he gave up behind the house: the police outside pick him up when none of you goes there */ if (p.dead || OVER.includes(p.mode)) { if (this.state === 'run') { this.state = 'stay'; p.tk = 0; } return; } if (this.state === 'stay') return;
    if (this.state === 'wait') { // it has to be loud, and he has to have had a moment to take it in
      if (r.entered === undefined && !r.loud) return; if (r.loud || !['idle', 'wary'].includes(p.mode)) this.at ??= r.time + 0.8 + r.rand(); if (this.at === undefined || r.time < this.at || p.daze > r.time || p.stun > 0) return;
      if (!this.told) { this.told = true; this.at = r.time + 1.2 + r.rand(); r.minds.say(p, 'alarm', 0); r.noise(p.x, p.y + 1.5, p.z, 12, 'shout', p); r.emit('runner', { p, s: 'shout', x: p.x, y: p.y, z: p.z }); return; } if (this.met()) { this.at = r.time + 1.5; return; } this.go(); return; }
    // On his way.
    p.tk = 1; if (p.daze > r.time || p.shock > r.time) return; const yard = p.z > r.h.D + 0.3; if (yard && !this.outside) { this.outside = true; r.emit('runner', { p, s: 'out', x: p.x, y: p.y, z: p.z }); }
    if (yard) { this.held = p.moving > 0 ? 0 : (this.held || 0) + dt; if (this.held > 0.7 && this.fence - p.z > 0.7) { this.state = 'stay'; p.run = false; p.tk = 0; p.path = null; p.pace = 0; r.minds.yield(p); return; } } // you stand in his way: he has nowhere left to go
    if (!yard) { const T = this.met(); if (T || p.mode === 'fight') { this.state = 'wait'; this.at = r.time + 3.5; p.tk = 0; p.path = null; p.pace = 0; if (p.mode === 'flee') { p.mode = 'hold'; p.t = p.delay = 0; } if (T) p.known = { x: T.x, y: T.y, z: T.z, t: r.time, sure: 1 }; return; } }
    if (p.mode !== 'flee' || !p.path) { if (yard && this.fence - p.z < 0.6) { this.state = 'climb'; this.t = 0; this.from = { x: p.x, y: p.y, z: p.z }; p.path = null; r.emit('runner', { p, s: 'fence', x: p.x, y: p.y, z: p.z }); return; } this.tries = (this.tries || 0) + 1; if (this.tries > 6) { this.state = 'stay'; p.run = false; p.tk = 0; p.pace = 0; if (yard) r.minds.yield(p); /* nowhere left to go */ return; } this.go(); }
  }
  go() { const p = this.p, q = this.route(); if (!q || this.D?.wedge) { this.state = 'stay'; p.run = false; return; } this.state = 'run'; if (!this.off) { this.off = true; this.r.emit('runner', { p, s: 'go', x: p.x, y: p.y, z: p.z }); } p.lurk = p.corner = false; p.mode = 'flee'; p.regroup = 0; p.duck = 0; p.path = q; p.pi = 1; p.gait = 'run'; p.pace = SPEED; p.t = 0; }
  // Hands on the top, up, over, and down on the other side. Until he is over he can still be stopped.
  climb(dt) {
    const r = this.r, p = this.p, g = r.h.gy; if (p.dead || OVER.includes(p.mode) || p.daze > r.time) { p.climb = 0; p.y = Math.max(g, p.y - dt * 5); if (p.y <= g + 0.01) this.state = 'stay'; p.z = p.z < this.fence ? Math.min(p.z, this.fence - 0.3) : Math.max(p.z, this.fence + 0.35); return; }
    this.t += dt; const u = Math.min(1, this.t / UP), top = FENCE - 0.84; p.tk = 1; p.yaw += Math.atan2(Math.sin(-p.yaw), Math.cos(-p.yaw)) * Math.min(1, dt * 12); p.y = u < 0.22 ? g : u < 0.68 ? g + (top * Math.sin(((u - 0.22) / 0.46) * Math.PI / 2)) : g + top * (1 - ((u - 0.68) / 0.32) ** 2 * 1.35); p.z = this.from.z + (u < 0.5 ? 0 : (u - 0.5) * 2 * (this.fence + 0.55 - this.from.z)); p.x = this.from.x; p.climb = u; p.moving = 0; p.path = null; if (u < 1) return;
    this.gone = true; p.climb = 0; p.away = true; r.people.splice(r.people.indexOf(p), 1); r.score.armed--; r.emit('gone', { p, x: p.x, y: g, z: p.z }); r.noise(p.x, g + 0.3, p.z, 6, 'step', p); r.check();
  }
  // Over the fence he is out of reach of his own mind: nobody else moves him while he climbs.
  get busy() { return this.state === 'climb'; }
  // What became of him, once the raid is over.
  how() { const p = this.p; return !p ? null : this.gone ? 'free' : p.dead ? 'dead' : 'held'; }
}
