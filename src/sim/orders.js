// What you tell your team to do: watch this, clear that room, a flash there, back to me. Without orders they go on by themselves.
import { clamp } from './rules.js';
const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5, a.z - b.z), LONG = 75;
export const KINDS = ['clear', 'cover', 'flash', 'group'];
export class Orders {
  constructor(t) { this.t = t; this.r = t.r; this.at = null; this.wait = null; }
  get bangs() { return this.t.left.reduce((n, m) => n + m.flash, 0); }
  get ready() { return this.t.inside && this.t.left.length > 0 && !this.r.done && !this.r.me.dead; }
  // ---- what you are pointing at: the spot, and the room behind the doorway you look at
  look() {
    const r = this.r, h = r.h, P = r.me, o = P.head(), a = P.aim().map((v) => v || 1e-9), w = r.world.ray(...o, ...a, 18, (b) => b.rail || b.mat === 'glass'), q = r.doors.ray(...o, ...a, 18), t = Math.min(w ? w.t : 18, q ? q.t : 18), n = q && q.t <= t ? q.n : w ? w.n : [0, 1, 0], p = [0, 1, 2].map((i) => o[i] + a[i] * Math.max(0.2, t - 0.02)), L = [];
    for (const d of h.doors) { if (d.a < 0 || d.b < 0) continue; const i = d.axis === 'x' ? 0 : 2, u = (d.at - o[i]) / a[i], s = o[2 - i] + a[2 - i] * u, y = o[1] + a[1] * u; if (u > 0.03 && u < t + 0.35 && s > d.s0 - 0.12 && s < d.s1 + 0.12 && y > d.y0 - 0.1 && y < d.y1 + 0.15) L.push({ d, u }); }
    // Close to a doorway counts too: a thumb is not a mouse.
    if (!L.length) { let best = null; for (const d of h.doors) { if (d.a < 0 || d.b < 0 || Math.abs(d.y0 - P.y) > 1.2) continue; const [x, z] = this.t.centre(d), dx = x - o[0], dz = z - o[2], l = Math.hypot(dx, dz), f = Math.hypot(a[0], a[2]) || 1, c = Math.acos(clamp((dx * a[0] + dz * a[2]) / (l * f), -1, 1)); if (l > 9 || l < 0.2 || c > 0.1 + 0.55 / Math.max(l, 0.8) || (best && c >= best.c) || !r.clear(...o, x - (dx / l) * 0.2, d.y0 + 1.5, z - (dz / l) * 0.2)) continue; best = { d, u: l, c }; } if (best) L.push(best); }
    L.sort((x, y) => x.u - y.u); const S = L.map(({ d }) => { const ax = d.axis === 'x', A = h.rooms[d.a], mid = ax ? (A.in.x0 + A.in.x1) / 2 : (A.in.z0 + A.in.z1) / 2, mine = Math.sign((ax ? o[0] : o[2]) - d.at) === Math.sign(mid - d.at); return { d, q: h.rooms[mine ? d.b : d.a], o: h.rooms[mine ? d.a : d.b] }; }), G = S.find((s) => !r.seen.has(s.q.id)) || S[S.length - 1] || null;
    return (this.at = { p, n, d: G?.d || null, q: G?.q || null, o: G?.o || null, best: G && !r.seen.has(G.q.id) ? 'clear' : 'cover' });
  }
  // ---- giving one. k: clear, cover, flash or group; nothing means what fits the spot
  give(k) {
    if (!this.ready) return false; const r = this.r, t = this.t, S = this.look(); if (k === 'go' || !k) k = S.best; if (k === 'clear' && !S.q) return this.no();
    const P = r.me; r.emit('tell', { k, S }); if (!r.loud) r.noise(P.x, P.y + 1.4, P.z, 2.2, 'step', 'me'); if (k !== 'group' && t.near) { t.near = 0; t.nextJob = Math.min(t.nextJob, r.time + 8); } const m = this[k](S); if (!m) return this.no(k === 'flash' && !this.bangs ? 'nobang' : 'no'); this.last = { k, S, m, at: r.time }; this.reply(m, `ok.${k}`); return true;
  }
  reply(m, k) { this.wait = { at: this.r.time + 0.95, m, k }; }
  no(k = 'no') { const m = this.near(this.t.left); if (m) this.reply(m, k); return false; }
  near(L, p = this.r.me) { return L.reduce((b, m) => (!b || far(m, p) < far(b, p) ? m : b), null); }
  // Who has nothing better to do.
  free(want = () => true) { const t = this.t, job = t.job ? t.pair : [], L = t.left.filter(want); for (const f of [(m) => !m.order && !job.includes(m) && !m.task, (m) => !m.order && !job.includes(m), (m) => !job.includes(m), () => true]) { const m = this.near(L.filter(f)); if (m) { if (job.includes(m)) t.drop(20); return m; } } return null; }
  set(m, o) { m.order = { since: this.r.time, re: 0, tries: 0, ...o }; m.path = null; m.task = null; m.kneel = 0; m.lost = 0; m.away = 0; return m; }
  // A place near you, not in your way, from where this spot can be seen.
  stand(m, p, from = this.r.me) {
    const r = this.r, n = r.nav, f = r.minds.floorAt(from.y), y = f * r.h.FH, g = n.ok[f], P = r.me, [ax, , az] = P.aim(); let best = null; if (!g) return null; for (let i = 0; i < 90; i++) { const c = i * 2.399, d = 0.45 + 2.1 * Math.sqrt(i / 90), x = from.x + Math.sin(c) * d, z = from.z + Math.cos(c) * d; if (x < 0.25 || z < 0.25 || x > r.h.W - 0.25 || z > r.h.D - 0.25 || g[n.at(x, z)] !== 1) continue; const l = Math.hypot(p[0] - x, p[2] - z); if (l < 0.8 || !r.clear(x, y + 1.5, z, p[0] - ((p[0] - x) / l) * 0.12, p[1], p[2] - ((p[2] - z) / l) * 0.12)) continue;
      const dx = x - P.x, dz = z - P.z, k = dx * ax + dz * az, e = Math.abs(dx * az - dz * ax); let s = Math.abs(d - 0.95) * 0.8 + Math.hypot(x - m.x, z - m.z) * 0.12 + (k > 0 && e < 0.6 ? 2 : 0) + (r.roomOf({ x, y, z }) === r.roomOf(from) ? 0 : 0.7); for (const D of r.h.doors) if (Math.abs(D.y0 - y) < 0.5) { const [cx, cz] = this.t.centre(D), v = Math.hypot(cx - x, cz - z); if (v < 0.6) s += (0.6 - v) * 3; } for (const o of this.t.list) if (o !== m && !o.out) { const T = o.order?.x !== undefined ? o.order : o, v = Math.hypot(T.x - x, T.z - z); if (v < 0.7) s += (0.7 - v) * 4; } if (!best || s < best.s) best = { s, x, y, z }; } return best;
  }
  cover(S) { const m = this.free(); if (!m) return null; const p = [...S.p]; if (S.n[1] > 0.6) p[1] += 1.15; let c = this.stand(m, p); if (!c && S.d) { const [x, z] = this.t.centre(S.d); p[0] = x; p[1] = S.d.y0 + 1.3; p[2] = z; c = this.stand(m, p); } if (!c) return null; const r = this.r, q = S.q || r.h.rooms[r.roomOf(r.me)]; return this.set(m, { k: 'cover', p, x: c.x, y: c.y, z: c.z, till: r.time + LONG, q: q && !r.seen.has(q.id) ? q.id : -1, mine: r.mine }); }
  // Nothing left to watch for: somebody has cleared what he was looking at, you have cleared another room and are done, or you are long gone.
  over(O, m) { const r = this.r, t = this.t, P = r.me; if (r.time - Math.max(t.hot, O.since) < 4) return false; O.gone = Math.hypot(P.x - m.x, P.z - m.z) > 11 || Math.abs(P.y - m.y) > 1.5 ? (O.gone || r.time) : 0; if (O.q >= 0 && r.seen.has(O.q) && !O.freed) O.freed = r.time + 4; if (r.mine > O.mine) { if (O.count !== r.mine) { O.count = r.mine; O.freed = r.time + 7; } } return r.time > O.till || (O.gone && r.time - O.gone > 7) || (O.freed && r.time > O.freed); }
  flash(S) {
    const r = this.r, m = this.free((q) => q.flash > 0); if (!m) return null; const D = S.d && this.t.shutDoor(S.d), shut = D && D.d.open < 0.7; if (S.d) { const J = { q: S.q, d: S.d, o: S.o }; if (!this.t.spots(J)) return null; const i = S.q.in; return this.set(m, { k: 'flash', D, J, x: J.A[0], y: S.q.y, z: J.A[1], p: shut || S.p[0] < i.x0 - 0.1 || S.p[0] > i.x1 + 0.1 || S.p[2] < i.z0 - 0.1 || S.p[2] > i.z1 + 0.1 ? [(i.x0 + i.x1) / 2, S.q.y, (i.z0 + i.z1) / 2] : [clamp(S.p[0], i.x0 + 0.4, i.x1 - 0.4), S.q.y + clamp(S.p[1] - S.q.y, 0, 0.3), clamp(S.p[2], i.z0 + 0.4, i.z1 - 0.4)] }); }
    const p = S.p.map((v, i) => v + S.n[i] * 0.2), c = this.stand(m, [p[0], p[1] + 0.35, p[2]]); if (!c || Math.hypot(c.x - p[0], c.z - p[2]) > 11) return null; return this.set(m, { k: 'flash', p, x: c.x, y: c.y, z: c.z });
  }
  // One man for one order: he goes in alone, the others stay with what they are doing.
  clear(S) { const t = this.t, m = this.free(), J = { q: S.q, d: S.d, o: S.o }; if (!m || !t.spots(J)) return null; return this.set(m, { k: 'solo', J, D: J.D, x: J.A[0], y: S.q.y, z: J.A[1] }); }
  group() { const t = this.t; t.near = this.r.time + 40; if (t.job) t.drop(20); t.nextJob = this.r.time + 40; for (const m of t.left) { m.order = null; m.task = null; m.path = null; m.kneel = 0; } return this.near(t.left); }
  // ---- doing them
  step() { const w = this.wait; if (w && this.r.time > w.at) { this.wait = null; this.t.say(w.m.out ? this.near(this.t.left) : w.m, w.k, 0.2, { now: 1 }); } }
  done(m, k) { m.order = null; m.lost = 1; m.goal = null; if (k) this.t.say(m, k, 0.5, { now: 1 }); }
  run(m, dt) {
    const r = this.r, t = this.t, O = m.order, d = Math.hypot(m.x - O.x, m.z - O.z) + Math.abs(m.y - O.y), turn = (p) => { m.gaze = Math.atan2(p[0] - m.x, p[2] - m.z); m.tilt = Math.atan2(p[1] - (m.y + 1.5), Math.max(0.6, Math.hypot(p[0] - m.x, p[2] - m.z))); };
    if (!O.step) { if (d > 0.3) { if (!m.path && r.time > O.re) { O.re = r.time + 0.9; if (++O.tries > 7 || !t.go(m, O.x, O.y, O.z, 2.3)) { if (O.tries > 7 || O.k !== 'cover') { this.done(m, 'no'); return; } } } if (m.path) { const q = m.path[Math.min(m.pi + 1, m.path.length - 1)]; m.gaze = O.k === 'cover' && d < 1.2 ? Math.atan2(O.p[0] - m.x, O.p[2] - m.z) : Math.hypot(q[0] - m.x, q[2] - m.z) > 0.2 ? Math.atan2(q[0] - m.x, q[2] - m.z) : m.dir; m.tilt = 0; } return; } m.path = null; O.step = 'there'; O.t = 0; O.tries = 0; if (O.k === 'cover') t.say(m, 'set', 3, { now: 1 }); }
    if (d > 0.75 && O.k === 'cover') { O.step = null; return; } O.t += dt; const next = (s) => { O.step = s; O.t = 0; }, D = O.D, open = !D || D.off || D.d.open > 0.7;
    if (O.k === 'cover') { turn(O.p); m.gaze += Math.sin(r.time * 0.9 + m.i) * 0.03; if (this.over(O, m)) this.done(m, 'relief'); return; }
    if (O.step === 'there') { if (O.J) turn([O.J.c[0], m.y + 1.3, O.J.c[1]]); else turn([O.p[0], O.p[1] + 0.3, O.p[2]]); if (O.t < 0.45) return; if (!open) { if (r.loud && r.doors.side(D, m.x, m.z) < 0) r.doors.kick(D, m); else { r.doors.open(D, r.loud ? 3.6 : 2.4, m); r.noise(D.x, D.y + 1, D.z, r.loud ? 5 : 2.4, 'door', m); } } next('open'); return; }
    if (O.step === 'open') { if (!open && O.t < 1.6) return; if (O.k === 'solo') { t.say(m, 'move', 6); t.go(m, O.J.C[0], O.y, O.J.C[1], 2); next('in'); return; } if (!O.said) { O.said = 1; t.say(m, 'flash', 0.5, { loud: 1, now: 1 }); O.t = Math.min(O.t, 0); return; } if (O.t < 0.45) return; m.flash--; const c = O.J ? [O.J.c[0], O.y + 1.3, O.J.c[1]] : [m.x + Math.sin(m.gaze) * 0.3, m.y + 1.45, m.z + Math.cos(m.gaze) * 0.3]; r.gear.lob(m, c, O.p); next('bang'); return; }
    if (O.step === 'bang') { m.gaze = Math.atan2(O.p[0] - m.x, O.p[2] - m.z) + 2.4; m.tilt = -0.2; if (O.t > 1.5) this.done(m); return; }
    // Alone into a room: the near corner first, then a look all round.
    const i = O.J.q.in, b = Math.atan2((i.x0 + i.x1) / 2 - m.x, (i.z0 + i.z1) / 2 - m.z); m.gaze = b + Math.sin(O.t * 2.8) * 0.9; m.tilt = -0.04; if (O.step === 'in') { if (!m.path || O.t > 6) next('sweep'); return; } const g = r.people.find((p) => p.armed && !p.dead && !p.tied && (p.mode === 'yield' || p.mode === 'down') && r.roomOf(p) === O.J.q.id && !t.bound(p) && r.me.tie !== p); if (g && !O.tied && O.t > 0.8) { O.tied = 1; O.t = 0; m.task = { k: 'tie', p: g, t: 0 }; return; } if (O.t > 1.8) { const q = O.J.q; r.mark(q.id); r.gear.chem(m); t.visit[q.id] = r.time; this.done(m, `clear.${q.type.replace('_s', '')}`); }
  }
}
