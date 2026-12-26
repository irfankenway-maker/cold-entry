// The last stand: when only a few of them are left, their leader calls them into one room, they shove something against the door and wait there. No drawing here.
// Fair by rule: he shouts before anybody moves, the furniture scrapes, and he goes on shouting from in there. Nobody ever says how many they are.
import { rng } from '../rng.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), GONE = ['yield', 'down', 'tied', 'dead', 'shield', 'grab', 'block', 'fuse', 'held'], LONG = 75; // so long they stay in there when nobody comes
export class Stand {
  constructor(r, o = {}) { this.r = r; this.R = rng(((r.h.seed * 389 + (o.salt || 1) * 701) ^ 0x51a4) >>> 0); this.next = 1; this.room = null; this.list = []; this.boss = null; this.over = false; this.first = r.left(); this.odds = o.sure ? 1 : 0.9; this.no = this.R() > this.odds; }
  get on() { return !!this.room && !this.over; }
  // Those who can still do something.
  men() { return this.r.people.filter((p) => p.armed && p.gun && !p.dead && !p.over && !p.run && !GONE.includes(p.mode)); }
  step(dt) {
    const r = this.r; if ((this.next -= dt) > 0) return; this.next = 0.35; if (r.done || r.entered === undefined || r.me.dead || this.over || this.no) return;
    if (this.room) { this.keep(); return; } const most = r.h.big ? 5 : this.first > 6 ? 4 : 3, n = r.left(); if (r.late?.list.length || n > most + (this.extra || 0) || n < 1 || this.first < 3 || n >= this.first) return; this.call();
  }
  // Where they would hold out: a real room with few doors, away from you, that they can reach without running into you.
  call() {
    const r = this.r, M = this.men().filter((p) => this.calm(p)); if (!M.length) return; const boss = M.find((p) => p.wanted || p.lead) || M.sort((a, b) => this.dist(b) - this.dist(a))[0]; let best = null;
    for (const q of r.h.rooms) { const i = q.in, w = i.x1 - i.x0, d = i.z1 - i.z0; if (q.type === 'hall' || q.of !== undefined || w * d < 6.5 || Math.min(w, d) < 2 || q.doors.length > 3 || r.roomOf(r.me) === q.id || r.side.some((P) => !P.out && r.roomOf(P) === q.id)) continue; const c = { x: (i.x0 + i.x1) / 2, y: q.y, z: (i.z0 + i.z1) / 2 }, here = r.roomOf(boss) === q.id; if (!here && !this.away(c.x, c.y, c.z, 4)) continue; const path = here ? [] : r.nav.path(r.minds.floorAt(boss.y), boss.x, boss.z, q.f, c.x, c.z); if (!path || (!here && (path.length < 2 || path.some((s) => !this.away(s[0], s[1], s[2], 2.5))))) continue; let l = 0; for (let k = 1; k < path.length; k++) l += Math.hypot(path[k][0] - path[k - 1][0], path[k][2] - path[k - 1][2]); if (l > 26) continue; const s = Math.min(this.dist(c), 16) * 0.5 - l * 0.22 - q.doors.length * 1.6 + Math.min(w * d, 24) * 0.09 + (here ? 1 : 0) + this.R(); if (!best || s > best.s) best = { s, q, c }; }
    if (!best) return; this.room = best.q; this.c = best.c; this.boss = boss; this.at = r.time; this.sayAt = r.time + 6; this.list = [boss, ...M.filter((p) => p !== boss)]; boss.spoke = undefined; r.minds.say(boss, M.length > 1 ? 'stand' : 'solo', 1); r.noise(boss.x, boss.y + 1.5, boss.z, 12, 'shout', boss); r.emit('stand', { p: boss, room: this.room.id, lone: M.length < 2 });
    const L = this.list; this.list = []; L.forEach((p, i) => this.join(p, i * 0.6));
  }
  // Free to go there: nobody has met him, and none of you is near.
  calm(p) { const r = this.r; return !p.yard && !p.lurk && !p.asleep && !p.sees && !p.stun && !(p.daze > r.time) && !p.trick && p.mode !== 'fight' && this.away(p.x, p.y, p.z, 3.5); }
  join(p, wait = 0) { p.stand = true; p.seek = false; p.nerve = Math.max(p.nerve, 0.75); p.role = 'ambush'; p.goAt = this.r.time + 0.5 + wait; this.list.push(p); }
  dist(p) { const P = this.r.me; return Math.hypot(P.x - p.x, P.z - p.z) + Math.abs(P.y - p.y) * 2; }
  // Nobody of yours near this place or looking at it.
  away(x, y, z, near) { const r = this.r; return !r.side.some((P) => !P.out && Math.abs(P.y - y) < 1.5 && (Math.hypot(P.x - x, P.z - z) < near || (Math.hypot(P.x - x, P.z - z) < 9 && r.clear(...P.head(), x, y + 1.2, z)))); }
  keep() {
    const r = this.r, q = this.room, L = this.list.filter((p) => !p.dead && !GONE.slice(0, 4).includes(p.mode)); if (!L.length) { this.over = true; return; } if (!L.includes(this.boss)) this.boss = L[0];
    /* the others come too, once nobody is after them */ if (r.time - this.at < 45 && this.list.length < 5) for (const p of this.men()) if (!p.stand && !this.list.includes(p) && this.calm(p) && r.time > this.at + 1.5) { this.join(p); L.push(p); break; }
    for (const p of L) {
      if (p.sees || p.mode === 'fight' || GONE.includes(p.mode) || p.stun > 0 || p.daze > r.time || r.time < p.goAt) { if (p.sees || p.mode === 'fight') this.met = r.time; continue; } const inn = r.roomOf(p) === q.id; if (inn && !p.set) { p.set = true; p.in = r.time; r.minds.post(p); p.delay = 0.4; this.shut(p); continue; } if (inn) { if (!p.path && p.mode !== 'hold') { p.mode = 'hold'; p.t = 0; p.delay = 0; } if (!p.path && p.mode === 'hold' && r.time > (p.lowAt || 0)) { p.lowAt = r.time + 2.5 + this.R() * 4; p.duck = this.R() < 0.55 ? 1 : 0; } continue; }
      if (!p.path || p.mode !== 'hunt') { if ((p.tries = (p.tries || 0) + 1) > 6) { p.stand = false; this.list.splice(this.list.indexOf(p), 1); continue; } p.up = p.lie || p.clip === 'sit' ? p.up || r.time + 0.1 : p.up; if (p.up || p.rising) { p.after = 'hold'; continue; } p.mode = 'hunt'; p.duck = 0; p.t = 0; p.turns = 0; r.minds.go(p, q.f, this.c.x + (this.R() - 0.5) * 0.8, this.c.z + (this.R() - 0.5) * 0.8, 'run'); }
    }
    const quiet = r.time - Math.max(this.met ?? 0, this.at); if (r.time > this.sayAt && !L.some((p) => p.mode === 'fight')) { const b = this.boss; this.sayAt = r.time + 9 + this.R() * 7; if (r.roomOf(b) === q.id) { r.minds.say(b, 'dare', 6); r.noise(b.x, b.y + 1.5, b.z, 6, 'shout', b); r.emit('dare', { p: b }); } }
    if (quiet > LONG) this.leave();
  }
  // A chair under the handle, when the room has one door that opens inwards.
  shut(p) { const r = this.r, q = this.room; if (this.shutBy || q.doors.length !== 1) return; const D = r.doors.by[q.doors[0]]; if (!D || D.off || D.block || D.wedge || D.d.ext || this.list.some((m) => !m.dead && !GONE.includes(m.mode) && r.roomOf(m) !== q.id && r.time - this.at < 9)) return; const T = r.tricks; if (T && T.wedge(p)) this.shutBy = p; }
  // Nobody came: they shout and come out.
  leave() { const r = this.r, b = this.boss; this.over = true; b.spoke = undefined; r.minds.say(b, 'last', 1); r.noise(b.x, b.y + 1.5, b.z, 12, 'shout', b); r.emit('stand', { p: b, out: true }); for (const p of this.list) { p.stand = false; p.role = 'guard'; } }
  // Does he stay where he is, whatever he hears?
  holds(p) { return this.on && p.stand; }
}
