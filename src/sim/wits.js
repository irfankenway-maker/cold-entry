// How they fight as a team of their own: they change places after you have seen them, stand where the doorway does not show them, take two sides of a room, send somebody round behind you, step in and out of cover, and fall back to a friend.
// Fair by rule: before any of it can hurt you there is something to hear. They shout it to each other, they run, or they breathe. They only use what they saw or heard: nobody knows that you are reloading or hurt. Nobody sees or shoots quicker than before, and there are not more of them.
import { rng } from '../rng.js'; import { clamp, wrap } from './rules.js';
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), FREE = ['hold', 'hunt', 'wary'], GAP = 5;
export class Wits {
  constructor(r) { this.r = r; this.k = (r.L.wit ?? 0.7) * (r.tricks ? 1 : 0.5); this.R = rng(((r.h.seed * 457 + 19) ^ 0x3c6e) >>> 0); this.next = 0; this.at = 0; this.goneAt = 0; this.soon = []; }
  // Somebody who can change his plan now.
  can(p, modes = FREE) { const r = this.r; return p.armed && p.gun && !p.dead && !p.sees && !p.asleep && !p.lie && p.clip !== 'sit' && !p.up && !p.rising && !p.lurk && !p.trick && !p.yard && !p.wanted && !p.run && !p.stun && !(p.daze > r.time) && !(p.blind > 0) && modes.includes(p.mode) && !r.stand?.holds(p); }
  luck(x) { return this.R() < x * this.k; }
  told(k, p) { this.at = this.r.time; this.r.emit('wit', { k, p }); return true; }
  call(p, k) { const r = this.r; p.spoke = undefined; r.minds.say(p, k, 1); r.noise(p.x, p.y + 1.5, p.z, 9, 'shout', p); }
  mid(d) { const m = (d.s0 + d.s1) / 2; return d.axis === 'x' ? [d.at, m] : [m, d.at]; }
  bare(ax, az, bx, bz, y) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); return l < 0.05 || !this.r.world.ray(ax, y + 1.5, az, dx / l || 1e-9, 1e-9, dz / l || 1e-9, l, (o) => o.mat === 'glass'); }
  // ---- where to stand in a room
  // A place the doorway does not show from outside, but from where he sees whoever steps in. Two of them stand on different sides.
  place(p, q, o = {}) {
    const r = this.r, n = r.nav, i = q.in, y = q.y, cx = (i.x0 + i.x1) / 2, cz = (i.z0 + i.z1) / 2, k = p.known, W = q.doors.map((id) => { const d = r.h.doors[id], [x, z] = this.mid(d), s = Math.sign(d.axis === 'x' ? cx - d.at : cz - d.at) || 1, a = d.axis === 'x' ? [s, 0] : [0, s]; return { x, z, a, far: k ? Math.hypot(x - k.x, z - k.z) : 0 }; }).sort((a, b) => a.far - b.far); if (!W.length) return null;
    const M = r.people.filter((m) => m !== p && m.armed && m.gun && !m.dead && ['hold', 'fight'].includes(m.mode) && r.roomOf(m) === q.id).map((m) => { const e = m.path?.[m.path.length - 1]; return e ? [e[0], e[2]] : [m.x, m.z]; }), D = W[0], corner = o.corner; let best = null;
    for (let t = 0; t < 26; t++) { const c = n.snap(q.f, i.x0 + 0.3 + this.R() * (i.x1 - i.x0 - 0.6), i.z0 + 0.3 + this.R() * (i.z1 - i.z0 - 0.6), 3); if (c < 0) continue; const [x, z] = n.xz(c); if (r.roomOf({ x, y, z }) !== q.id) continue; const go = Math.hypot(x - p.x, z - p.z); if (o.away && go < o.away) continue; let s = -go * 0.22 + this.R() * 0.3, hid = 0, sees = 0;
      for (const w of W) { const e = Math.hypot(w.x - x, w.z - z); s += Math.min(e, 3.2) * 0.35 - (e < 1.1 ? 2.5 : 0); if (!this.bare(w.x - w.a[0] * 1.2, w.z - w.a[1] * 1.2, x, z, y)) hid++; if (this.bare(w.x + w.a[0] * 0.5, w.z + w.a[1] * 0.5, x, z, y)) sees++; } if (!sees) s -= 2; if (corner) s += (hid / W.length) * 3; if (M.length) { const a = Math.atan2(x - D.x, z - D.z); let side = 9; for (const [mx, mz] of M) { side = Math.min(side, Math.abs(wrap(Math.atan2(mx - D.x, mz - D.z) - a))); if (Math.hypot(mx - x, mz - z) < 1.3) s -= 2.5; } s += Math.min(side, 1.5) * 1.6 * Math.min(1, this.k * 1.3); }
      if (!best || s > best.s) best = { s, x, z, hid: hid === W.length, sees }; }
    return best;
  }
  // Called when somebody takes up a place. True when he does it this way.
  settle(p, q) {
    const r = this.r; p.corner = false; if (q.type === 'hall' || q.doors.length < 1 || !this.luck(0.95)) return false; const corner = this.luck(0.8), b = this.place(p, q, { corner }); if (!b) return false; const mate = r.people.find((m) => m !== p && m.armed && !m.dead && m.mode === 'hold' && !m.sees && !m.lurk && r.roomOf(m) === q.id); r.minds.go(p, q.f, b.x, b.z, 'walk'); p.duck = r.rand() < 0.35 ? 1 : 0; if (corner && b.hid && b.sees) { p.corner = true; p.breathAt = 0; }
    if (mate && r.time > this.at + GAP && r.entered !== undefined && flat(p, r.me) < 14) { r.minds.say(p, 'split', 25, 1); this.told('split', p); } return true;
  }
  // You have seen where he was, so he is not there any more. You hear him run.
  shift(p, gait = 'run') { const r = this.r, q = r.h.rooms[r.roomOf(p)]; if (!q || q.type === 'hall') return false; const b = this.place(p, q, { corner: true, away: 1.3 }); if (!b) return false; p.mode = 'hold'; p.t = 0; p.delay = 0.25; r.minds.go(p, q.f, b.x, b.z, gait); if (!p.path) return false; p.duck = this.R() < 0.4 ? 1 : 0; p.corner = b.hid && b.sees > 0; p.heard = undefined; p.breathAt = 0; return this.told(gait === 'run' ? 'shift' : 'bait', p); }
  // ---- somebody goes round behind you
  flank(p) {
    const r = this.r, k = p.known; if (!k || r.time < this.goneAt || r.minds.hunting > 1) return false; const f = r.minds.floorAt(k.y), Q = r.h.rooms[r.roomOf(k)]; if (!Q || r.outside(k) || r.minds.floorAt(p.y) !== f) return false; const D = Q.doors.map((id) => r.h.doors[id]).filter((d) => !d.ext); if (!D.length) return false;
    // The way he would come himself is the one you are watching: that door is not used.
    const w = D.map((d) => { const [x, z] = this.mid(d); return { d, x, z, s: Math.hypot(x - p.x, z - p.z) }; }).sort((a, b) => a.s - b.s)[0], L = r.people.filter((o) => o !== p && this.can(o, ['hold', 'wary', 'hunt', 'idle']) && !(o.role === 'sleep') && Math.abs(r.minds.floorAt(o.y) - f) < 2 && flat(o, k) < 15 && (flat(o, k) > 2.5 || Math.abs(o.y - k.y) > 1) && o.nerve > 0.35).sort((a, b) => flat(a, k) + Math.abs(a.y - k.y) - flat(b, k) - Math.abs(b.y - k.y));
    for (const o of L.slice(0, 2)) { r.nav.shun = { x: w.x, z: w.z, r: 0.75, max: 300 }; const P = r.nav.path(r.minds.floorAt(o.y), o.x, o.z, f, k.x, k.z); r.nav.shun = null; if (!P || P.length < 3) continue; let l = 0, bad = false; for (let i = 1; i < P.length && !bad; i++) { const [ax, , az] = P[i - 1], [bx, by, bz] = P[i], m = Math.hypot(bx - ax, bz - az), n = Math.abs(by - k.y) < 1 ? Math.ceil(m / 0.25) : -1; for (let j = 0; j <= n; j++) if (Math.hypot(ax + ((bx - ax) * j) / n - w.x, az + ((bz - az) * j) / n - w.z) < 0.6) { bad = true; break; } l += m; } if (bad || l > 28 || l < 4) continue; if (P.some((s) => flat({ x: s[0], z: s[2] }, k) > 4.5 && !this.unseen(s))) continue; /* not across the room you are looking at */
      this.goneAt = r.time + 22; this.call(p, 'flank'); o.known = { ...k }; o.corner = false; this.soon.push({ t: r.time + 0.7, f: () => { if (!this.can(o, ['hold', 'wary', 'hunt', 'idle'])) return; o.mode = 'hunt'; o.duck = 0; o.t = 0; o.turns = 0; o.flank = r.time; o.path = P; P[0] = [o.x, o.y, o.z]; o.pi = 1; o.gait = l > 9 ? 'run' : 'walk'; this.told('flank', o); } }); return true; }
    return false;
  }
  unseen(s) { const r = this.r; return !r.side.some((P) => !P.out && Math.abs(P.y - s[1]) < 1.5 && Math.hypot(P.x - s[0], P.z - s[2]) < 9 && r.clear(...P.head(), s[0], s[1] + 1.3, s[2])); }
  // A fight has just begun: he may send a friend round before anything else.
  met(p) { if (!this.luck(0.75)) return; this.soon.push({ t: this.r.time + 1 + this.R(), f: () => { const r = this.r, k = p.known; if (!p.dead && p.gun && p.mode === 'fight' && !p.trick) { this.flank(p); return; } const o = k && r.people.filter((q) => q !== p && this.can(q, ['hold', 'wary', 'hunt']) && Math.abs(q.y - p.y) < 1 && flat(q, p) < 12).sort((a, b) => flat(a, p) - flat(b, p))[0]; /* he is down: whoever is nearest calls it */ if (o) { o.known = { ...k }; this.flank(o); } } }); }
  // He has lost sight of you in a fight. Does he do something clever with it?
  lost(p) { const r = this.r; if (r.time < this.at + 1 || p.yard || p.trick || p.wanted || r.stand?.holds(p) || !this.luck(1.15)) return false; if (this.flank(p)) { p.mode = 'hold'; p.t = 0; p.delay = 0; return true; } return this.shift(p); }
  // ---- in the middle of a fight
  // Nobody stands still and trades shots. After a burst he steps behind the nearest corner or cupboard, or at least to the side, with his gun on you, and a moment later he leans out again, standing or crouched. You hear his steps, and he has to find you again.
  duel(p) {
    const r = this.r, P = p.foe || r.me; if (r.time < (p.danceAt || 0) || p.path || p.trick || p.wanted || p.yard || p.liar || p.lie || r.stand?.holds(p) || Math.abs(P.y - p.y) > 1 || Math.abs(p.y - r.minds.under(p)) > 0.05) return false; p.danceAt = r.time + 1.5 + this.R() * 1.2; if (!this.luck(1.2)) return false;
    const n = r.nav, f = r.minds.floorAt(p.y), H = P.head(), here = r.roomOf(p), d0 = flat(p, P), s0 = this.R() < 0.5 ? 1 : -1, a0 = Math.atan2(P.x - p.x, P.z - p.z); let best = null; for (let i = 0; i < 30; i++) { const a = a0 + s0 * (0.9 + ((i % 10) / 9) * 4.4), d = 0.55 + Math.floor(i / 10) * 0.75, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (n.ok[f][n.at(x, z)] !== 1 || r.roomOf({ x, y: p.y, z }) !== here || !n.see(f, [p.x, p.z], [x, z])) continue; const hid = !r.clear(...H, x, p.y + 1.5, z) && !r.clear(...H, x, p.y + 1, z), e = Math.hypot(x - P.x, z - P.z); if (!hid && d > 1.4) continue; let s = (hid ? 2.6 : 0) - d * 0.45 + Math.min(0.6, e - d0) * 0.5 + this.R() * 0.4; for (const o of r.people) if (o !== p && !o.dead && Math.abs(o.y - p.y) < 1 && Math.hypot(o.x - x, o.z - z) < 0.6) s -= 3; if (!best || s > best.s) best = { s, x, z, hid }; }
    if (!best) return false; p.dance = { x: p.x, z: p.z, hid: best.hid }; p.path = [[p.x, p.y, p.z], [best.x, p.y, best.z]]; p.pi = 1; p.gait = 'walk'; p.duck = 0; p.hid = best.hid ? { x: p.x, z: p.z, at: r.time + 1.3 + this.R() * 1.1 } : null; this.dances = (this.dances || 0) + 1; return true;
  }
  // Out again, to where he stood or half a step from it.
  peek(p) { const r = this.r, K = p.hid; if (!K || r.time < K.at) return false; p.hid = null; const f = r.minds.floorAt(p.y); if (flat(p, K) > 3 || !r.nav.see(f, [p.x, p.z], [K.x, K.z])) return false; const k = 0.8 + this.R() * 0.2; p.dance = { x: p.x, z: p.z }; p.path = [[p.x, p.y, p.z], [p.x + (K.x - p.x) * k, p.y, p.z + (K.z - p.z) * k]]; p.pi = 1; p.gait = 'walk'; p.duck = this.R() < 0.4 ? 1 : 0; p.seen = r.time; p.again = 1; return true; }
  // Somebody lies there who should not: whoever finds him calls out, and is not calm any more.
  bodies() { const r = this.r; for (const p of r.people) { if (!['idle', 'wary'].includes(p.mode) || !p.armed || !p.gun || p.asleep || p.lurk || p.sees || p.yard || p.trick || r.stand?.holds(p)) continue; const [x, y, z] = r.minds.eye(p); for (const o of r.people) { if (o === p || !(o.dead || o.tied) || (p.found ||= new Set()).has(o.id) || Math.abs(o.y - p.y) > 1 || flat(o, p) > 7 || Math.abs(wrap(Math.atan2(o.x - x, o.z - z) - p.yaw - p.headYaw)) > 1 || !r.clear(x, y, z, o.x, o.y + 0.35, o.z)) continue; p.found.add(o.id); p.known = { x: o.x, y: o.y, z: o.z, t: r.time, sure: 0.3 }; r.minds.say(p, 'alarm', 4, 1); r.noise(p.x, p.y + 1.5, p.z, 8, 'shout', p); r.minds.alarm(p, { kind: 'shout' }); this.finds = (this.finds || 0) + 1; break; } } }
  // ---- one of them goes down: whoever was with him runs to the others
  fell(q) {
    const r = this.r; if (!q.armed || r.time < this.at + 1.5 || r.stand?.on) return; const p = r.people.find((o) => o !== q && this.can(o, ['hold', 'fight', 'hunt', 'wary']) && Math.abs(o.y - q.y) < 1 && flat(o, q) < 8 && o.nerve < 0.85 && this.unseen([o.x, o.y, o.z])); if (!p || !this.luck(0.95)) return; const here = r.roomOf(p), L = r.people.filter((o) => o !== p && o !== q && this.can(o, ['hold', 'idle', 'wary']) && r.roomOf(o) !== here && flat(o, r.me) > 3.5).sort((a, b) => flat(a, p) + Math.abs(a.y - p.y) * 2 - flat(b, p) - Math.abs(b.y - p.y) * 2);
    for (const o of L.slice(0, 2)) { const Q = r.h.rooms[r.roomOf(o)]; if (!Q || Q.type === 'hall') continue; const [x, z] = r.nav.land(Q, o.x + 0.8, o.z + 0.8), P = r.nav.path(r.minds.floorAt(p.y), p.x, p.z, Q.f, x, z); if (!P || P.length < 2 || P.some((s) => !this.unseen(s) || Math.hypot(s[0] - r.me.x, s[2] - r.me.z) < 2)) continue; this.call(p, 'back'); p.mode = 'flee'; p.corner = false; p.duck = 0; p.t = 0; p.path = P; p.pi = 1; p.gait = 'run'; p.regroup = 1; this.told('back', p); return; }
  }
  // ---- a few times a second: breathing in a corner, and now and then a voice from a place he is about to leave
  step(dt) {
    const r = this.r; if (this.soon.length) { const L = this.soon.filter((q) => q.t <= r.time); if (L.length) { this.soon = this.soon.filter((q) => q.t > r.time); if (!r.done) for (const q of L) q.f(); } } if ((this.next -= dt) > 0) return; this.next = 0.3; if (r.done || r.entered === undefined || r.me.dead) return; const P = r.me; this.bodies();
    for (const p of r.people) {
      if (!p.corner) continue; if (p.dead || !['hold', 'fight'].includes(p.mode)) { p.corner = false; continue; } if (p.sees || p.path || p.mode === 'fight' || r.time < (p.breathAt || 0)) continue; const d = Math.min(...r.side.filter((o) => !o.out && Math.abs(o.y - p.y) < 1.5).map((o) => flat(o, p)), 99); if (d > 5.5) continue; p.breathAt = r.time + 3.2 + this.R() * 1.2; p.heard = p.heard ?? r.time; r.emit('breath', { p, d: flat(p, P) });
    }
    if (r.time < this.at + 14) return; for (const p of r.people) if (this.can(p, ['hold']) && p.t > 6 && !p.path && p.nerve > 0.5 && p.known && r.time - p.known.t < 14 && Math.abs(p.y - P.y) < 1 && flat(p, P) > 3.2 && flat(p, P) < 9 && this.unseen([p.x, p.y, p.z]) && this.luck(0.06)) { this.call(p, 'dare'); this.at = r.time; this.soon.push({ t: r.time + 1.3, f: () => { if (this.can(p, ['hold'])) this.shift(p, 'creep'); } }); return; }
  }
}
void clamp;
