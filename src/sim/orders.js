// What you tell your team to do: watch this, clear that room, a flash there, back to me, go ahead of me, or all of you through that door at once (with a charge, or with a flashbang first). While Bravo waits at the front door, those two send them in. Without orders they go on by themselves.
import { clamp, wrap } from './rules.js';
const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5, a.z - b.z), LONG = 75, LEAD = 90, SLOW = 0.92 /* on the stairs, when it is quiet */, HURRY = 1.3;
export const KINDS = ['clear', 'cover', 'flash', 'group', 'point', 'breach', 'bang'];
export class Orders {
  constructor(t) { this.t = t; this.r = t.r; this.at = null; this.wait = null; }
  get bangs() { return this.t.left.reduce((n, m) => n + m.flash, 0); }
  // Bravo at the front door, waiting for your word.
  get waits() { const t = this.t; return t.split && !t.inside && !t.job && t.left.some((m) => m !== t.wing); }
  get ready() { return this.t.left.length > 0 && !this.r.done && !this.r.me.dead; }
  // ---- what you are pointing at: the spot, and the room behind the doorway you look at
  look() {
    const r = this.r, h = r.h, P = r.me, F = h.doors[h.front]; if (!this.t.inside && !this.t.split) return (this.at = { p: [r.front.x, 1.1, -0.05], n: [0, 0, -1], d: F, q: h.rooms[F.a < 0 ? F.b : F.a], o: null, up: null, best: 'breach', front: 1 });
    const o = P.head(), a = P.aim().map((v) => v || 1e-9), w = r.world.ray(...o, ...a, 18, (b) => b.rail || b.mat === 'glass'), q = r.doors.ray(...o, ...a, 18), t = Math.min(w ? w.t : 18, q ? q.t : 18), n = q && q.t <= t ? q.n : w ? w.n : [0, 1, 0], p = [0, 1, 2].map((i) => o[i] + a[i] * Math.max(0.2, t - 0.02)), L = [];
    for (const d of h.doors) { if (d.a < 0 || d.b < 0) continue; const i = d.axis === 'x' ? 0 : 2, u = (d.at - o[i]) / a[i], s = o[2 - i] + a[2 - i] * u, y = o[1] + a[1] * u; if (u > 0.03 && u < t + 0.35 && s > d.s0 - 0.12 && s < d.s1 + 0.12 && y > d.y0 - 0.1 && y < d.y1 + 0.15) L.push({ d, u }); }
    // Close to a doorway counts too: a thumb is not a mouse.
    if (!L.length) { let best = null; for (const d of h.doors) { if (d.a < 0 || d.b < 0 || Math.abs(d.y0 - P.y) > 1.2) continue; const [x, z] = this.t.centre(d), dx = x - o[0], dz = z - o[2], l = Math.hypot(dx, dz), f = Math.hypot(a[0], a[2]) || 1, c = Math.acos(clamp((dx * a[0] + dz * a[2]) / (l * f), -1, 1)); if (l > 9 || l < 0.2 || c > 0.1 + 0.55 / Math.max(l, 0.8) || (best && c >= best.c) || !r.clear(...o, x - (dx / l) * 0.2, d.y0 + 1.5, z - (dz / l) * 0.2)) continue; best = { d, u: l, c }; } if (best) L.push(best); }
    const near = L.length === 1 && L[0].c !== undefined, up = this.stair(P, o, a, p);
    L.sort((x, y) => x.u - y.u); const S = L.map(({ d }) => { const ax = d.axis === 'x', A = h.rooms[d.a], mid = ax ? (A.in.x0 + A.in.x1) / 2 : (A.in.z0 + A.in.z1) / 2, mine = Math.sign((ax ? o[0] : o[2]) - d.at) === Math.sign(mid - d.at); return { d, q: h.rooms[mine ? d.b : d.a], o: h.rooms[mine ? d.a : d.b] }; }), G = S.find((s) => !r.seen.has(s.q.id)) || S[S.length - 1] || null;
    return (this.at = { p, n, d: G?.d || null, q: G?.q || null, o: G?.o || null, up, waits: this.waits, best: r.outside(P) && this.waits ? 'breach' : up && (up.sure || near || !G || r.seen.has(G.q.id)) ? 'point' : G && !r.seen.has(G.q.id) ? 'clear' : 'cover' });
  }
  // The stairs you look at or stand on: which floor they lead to.
  stair(P, o, a, p) {
    const r = this.r, h = r.h, s = h.stair, n = r.nav, FH = h.FH, z = this.t.zone(P); if (h.n < 2 || z === 'out' || z === 'rear') return null; if (z === 'stairs') { const f = clamp(Math.floor((P.y + 0.05) / FH), 0, h.n - 2); return { to: a[2] > 0 ? f + 1 : f, sure: true }; }
    const on = p[0] > s.x0 - 0.08 && p[0] < s.x1 + 0.08 && p[2] > s.a - 0.15 && p[2] < s.a + s.run + 0.15, y = z * FH; let best = null;
    for (const [to, m, e] of [[z + 1, n.lo, 1], [z - 1, n.hi, -1]]) { if (to < 0 || to >= h.n) continue; const q = [n.sx, y + (e > 0 ? 1.3 : -0.7), e > 0 ? s.a + s.run * 0.35 : s.a + s.run * 0.65], v = q.map((k, i) => k - o[i]), l = Math.hypot(...v) || 1, c = Math.acos(clamp((v[0] * a[0] + v[1] * a[1] + v[2] * a[2]) / l, -1, 1)), d = Math.hypot(n.sx - P.x, m - P.z), sure = on && (e > 0 ? p[1] > y + 0.12 : p[1] < y - 0.12); if (d > 6 || (!sure && (c > 0.42 || d > 4.5)) || !r.clear(...o, n.sx, y + 1.35, m)) continue; const w = c - (sure ? 2 : 0); if (!best || w < best.w) best = { to, sure, w }; } return best;
  }
  // Whether that makes sense from here. While you are still outside at the back, nobody comes running to you through rooms that are not clear.
  can(k, S) { const t = this.t, r = this.r, P = r.me, W = t.wing, busy = t.split && (!W || W.rope || W.vault || !!P.hang) && !(t.inside && !r.outside(P)); if (S.front) return !['cover', 'group'].includes(k); if (k === 'breach' || k === 'bang') return !!S.waits || (!!S.q && !busy); if (k === 'flash' && !this.bangs) return false; if (k === 'clear' && !S.q) return false; return !busy && !(k === 'group' && t.split && r.outside(P)); }
  // ---- giving one. k: clear, cover, flash, group or point; nothing means what fits the spot
  give(k) {
    if (!this.ready) return false; const r = this.r, t = this.t, S = this.look(); if (k === 'go' || !k) k = S.best; if (S.front || ((k === 'breach' || k === 'bang') && t.split && !t.inside)) { if (t.job?.order) { const m = t.job.men?.[0] || t.left[0]; this.reply(m, 'wait'); return false; } } if (S.front) { if (k === 'cover' || k === 'group') return this.no(); k = k === 'flash' || k === 'bang' ? 'bang' : k === 'clear' || k === 'point' ? 'open' : 'breach'; } else if (!this.can(k, S)) return this.no(k === 'flash' && !this.bangs ? 'nobang' : 'no'); if (k === 'bang' && !this.bangs) k = 'breach'; const both = k === 'breach' || k === 'bang'; if (both && this.waits) { const m = t.left.find((o) => o !== t.wing); r.emit('tell', { k: 'bravo', S }); if (!t.bravo(k)) return false; this.last = { k, S, m, at: r.time }; this.reply(m, 'ok.bravo'); return true; } if ((k === 'clear' || both) && !S.q) return this.no();
    const P = r.me; r.emit('tell', { k, S }); if (!r.loud) r.noise(P.x, P.y + 1.4, P.z, 2.2, 'step', 'me'); if (k !== 'group' && t.near) { t.near = 0; t.nextJob = Math.min(t.nextJob, r.time + 8); } const m = this[k === 'open' ? 'open_' : k](S); if (!m) return this.no(k === 'flash' && !this.bangs ? 'nobang' : 'no'); this.last = { k, S, m, at: r.time }; this.reply(m, `ok.${k === 'open' ? 'clear' : k}`); return true;
  }
  reply(m, k) { this.wait = { at: this.r.time + 0.95, m, k }; }
  no(k = 'no') { const m = this.near(this.t.left); if (m) this.reply(m, k); return false; }
  near(L, p = this.r.me) { return L.reduce((b, m) => (!b || far(m, p) < far(b, p) ? m : b), null); }
  // All who are with you go through that door together. When you are two pairs it is the pair nearer to it.
  breach(S, k = 'breach') { const t = this.t, c = t.centre(S.d), d = (m) => Math.hypot(m.x - c[0], m.z - c[1]) + Math.abs(m.y - S.d.y0) * 3; let L = [...t.left].filter((m) => !m.rope && !m.vault); if (t.split && !S.front) { const A = L.filter((m) => m === t.wing), B = L.filter((m) => m !== t.wing); L = !B.length || (A.length && d(A[0]) <= Math.min(...B.map(d)) + 1) ? A : B; } L.sort((a, b) => d(a) - d(b)); return t.assault(k, S, L) ? L[0] : null; }
  bang(S) { return this.breach(S, 'bang'); }
  // The front door, without a sound: one opens it, and in they go one by one.
  open_(S) { return this.breach(S, 'open'); }
  // Who has nothing better to do. Bravo keeps to its own side.
  free(want = () => true) { const t = this.t, job = t.job ? t.crew() : [], L = t.left.filter((m) => want(m) && !m.rope && !m.vault && (!t.split || m === t.wing || (t.inside && far(m, this.r.me) < 5))); for (const f of [(m) => !m.order && !job.includes(m) && !m.task, (m) => !m.order && !job.includes(m), (m) => !job.includes(m), () => true]) { const m = this.near(L.filter(f)); if (m) { if (job.includes(m)) t.drop(20); return m; } } return null; }
  set(m, o) { m.order = { since: this.r.time, re: 0, tries: 0, ...o }; m.path = null; m.task = null; m.kneel = 0; m.lost = 0; m.away = 0; return m; }
  // A place near you, not in your way, from where this spot can be seen.
  stand(m, p, from = this.r.me) {
    const r = this.r, n = r.nav, f = r.minds.floorAt(from.y), y = f * r.h.FH, g = n.ok[f], P = r.me, [ax, , az] = P.aim(); let best = null; if (!g) return null; for (let i = 0; i < 90; i++) { const c = i * 2.399, d = 0.45 + 2.1 * Math.sqrt(i / 90), x = from.x + Math.sin(c) * d, z = from.z + Math.cos(c) * d; if (x < 0.25 || z < 0.25 || x > r.h.W - 0.25 || z > r.h.D - 0.25 || g[n.at(x, z)] !== 1) continue; const l = Math.hypot(p[0] - x, p[2] - z); if (l < 0.8 || !r.clear(x, y + 1.5, z, p[0] - ((p[0] - x) / l) * 0.12, p[1], p[2] - ((p[2] - z) / l) * 0.12)) continue;
      const dx = x - P.x, dz = z - P.z, k = dx * ax + dz * az, e = Math.abs(dx * az - dz * ax); const sx = (p[2] - z) / l * 0.15, sz = -(p[0] - x) / l * 0.15, room = (q) => r.clear(x + sx * q, y + 1.6, z + sz * q, p[0] - ((p[0] - x) / l) * 0.12, p[1], p[2] - ((p[2] - z) / l) * 0.12) ? 0 : 0.9; let s = room(1) + room(-1) + Math.abs(d - 0.95) * 0.8 + Math.hypot(x - m.x, z - m.z) * 0.12 + (k > 0 && e < 0.6 ? 2 : 0) + (r.roomOf({ x, y, z }) === r.roomOf(from) ? 0 : 0.7); for (const D of r.h.doors) if (Math.abs(D.y0 - y) < 0.5) { const [cx, cz] = this.t.centre(D), v = Math.hypot(cx - x, cz - z); if (v < 0.6) s += (0.6 - v) * 3; } for (const o of this.t.list) if (o !== m && !o.out) { const T = o.order?.x !== undefined ? o.order : o, v = Math.hypot(T.x - x, T.z - z); if (v < 0.7) s += (0.7 - v) * 4; } if (!best || s < best.s) best = { s, x, y, z }; } return best;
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
  // One man goes ahead of you: up the stairs you look at, into the room you point at, or simply in front of you from then on.
  point(S) {
    const t = this.t, r = this.r, was = t.left.find((m) => m.order?.k === 'point' || m.order?.lead), m = was || this.free(); if (!m) return null; const k = S.up && S.best === 'point' ? S.up : null;
    if (!k && S.q && !r.seen.has(S.q.id)) { const J = { q: S.q, d: S.d, o: S.o }; if (t.spots(J)) return this.set(m, { k: 'solo', J, D: J.D, x: J.A[0], y: S.q.y, z: J.A[1], lead: 1 }); }
    this.ahead(m); if (k) { if (!this.climb(m, k.to)) { this.done(m); return null; } this.second(m); } return m;
  }
  ahead(m) { const a = this.r.me.aim(); return this.set(m, { k: 'point', step: 'lead', x: m.x, y: m.y, z: m.z, h: Math.atan2(a[0], a[2]), till: this.r.time + LEAD, next: 0 }); }
  // Stairs are for two: the second man follows a few steps behind and watches the floor above, over the banister.
  second(m) { const U = m.order?.up, t = this.t; if (!U) return; const b = this.free((o) => o !== m && !o.order && (!t.job || !t.crew().includes(o)) && far(o, this.r.me) < 9); if (!b || b === m) return; this.set(b, { k: 'point', step: 'back', first: m, x: b.x, y: b.y, z: b.z, h: 0, till: this.r.time + LEAD, next: 0 }); if (!this.climb(b, U.to, m.order)) { this.done(b); return; } b.path0 = b.path; b.path = null; b.order.held = 1; }
  // Which side of the stairs is open to the floor above.
  open(to) { const r = this.r, s = r.h.stair, y = to * r.h.FH + 1.1, z = s.a + s.run / 2, x = r.nav.sx, d = (k) => r.world.ray(x, y, z, k, 1e-9, 1e-9, 6, (b) => b.rail)?.t ?? 6; return d(1) >= d(-1) ? 1 : -1; }
  // Two men on the stairs, slowly: each watches his own part, stops now and then, and never climbs into the other.
  pair(m, O, dt) {
    const r = this.r, t = this.t, n = r.nav, U = O.up, on = t.zone(m) === 'stairs', loud = r.time - t.hot < 4, y0 = U.y0, k = clamp((m.y - y0) / (U.to * r.h.FH - y0 || 1), 0, 1), side = (U.side ??= this.open(Math.max(U.to, Math.round(y0 / r.h.FH)))); let v = loud ? HURRY : on || k > 0.02 ? SLOW : 1.35;
    if (O.first) { const a = O.first, up = Math.abs(a.y - m.y), gap = Math.hypot(a.x - m.x, a.z - m.z); if (O.held) { if (a.order?.up && a.path && up < 0.75) { m.path = null; m.gaze = Math.atan2(n.sx + side * 1.2 - m.x, 0.001 + (n.lo + n.hi) / 2 - m.z); m.tilt = 0.5; return; } O.held = 0; t.go(m, O.x, O.y, O.z, SLOW); } if (gap < 1.05 && a.path) v = 0.05; }
    else if (!loud) for (const [i, s] of [[0, 0.3], [1, 0.72]]) if (k > s && !(U.seen > i)) { U.wait = (U.wait || 0) + dt; v = 0.03; if (U.wait > 0.55) { U.seen = i + 1; U.wait = 0; } break; }
    m.pace = v; const e = U.down ? n.lo : n.hi, sw = Math.sin(r.time * 1.7 + m.i);
    if (O.first && !U.down) { const a = Math.atan2(side, -0.55 + k * 0.7); m.gaze = a + sw * 0.3; m.tilt = on ? 0.55 - k * 0.45 : 0.4; } else if (O.first) { m.gaze = Math.atan2(side, 0.3) + sw * 0.35; m.tilt = on ? -0.35 : -0.15; }
    else { m.gaze = Math.hypot(n.sx - m.x, e - m.z) > 0.7 ? Math.atan2(n.sx - m.x, e + (U.down ? -0.6 : 0.6) - m.z) : m.dir; m.gaze += sw * (on ? 0.16 : 0.05); m.tilt = on ? clamp(Math.atan2(U.to * r.h.FH + (U.down ? 0.9 : 1.2) - (m.y + 1.5), Math.max(0.8, Math.abs(e - m.z))), -0.6, 0.6) : 0; }
  }
  // To the other end of the stairs, and a place there that leaves room for you.
  climb(m, to, not = null) {
    const r = this.r, t = this.t, n = r.nav, O = m.order, down = to * r.h.FH < m.y - 0.3, z0 = down ? n.lo : n.hi, y = to * r.h.FH, g = n.ok[to]; let best = null; for (let i = 0; i < 120; i++) { const c = i * 2.399, d = 0.7 + 1.9 * Math.sqrt(i / 120), x = n.sx + Math.sin(c) * d, z = z0 + Math.cos(c) * d; if (x < 0.25 || z < 0.25 || x > r.h.W - 0.25 || z > r.h.D - 0.25 || g[n.at(x, z)] !== 1 || !r.clear(n.sx, y + 1.4, z0, x, y + 1.4, z) || (not && Math.hypot(not.x - x, not.z - z) < 0.95)) continue; const s = Math.abs(d - (not ? 1.1 : 1.45)); if (!best || s < best.s) best = { s, x, z }; }
    if (!best) return false; Object.assign(O, { up: { to, down, y0: Math.round(m.y / r.h.FH) * r.h.FH }, x: best.x, y, z: best.z, said: 0, off: 0, till: r.time + LEAD }); return t.go(m, best.x, y, best.z, SLOW);
  }
  lead(m, O, dt) {
    const r = this.r, t = this.t, P = r.me, n = r.nav, FH = r.h.FH, zp = t.zone(P), zm = t.zone(m), d = Math.hypot(P.x - m.x, P.z - m.z), v = Math.hypot(P.vx || 0, P.vz || 0), a = P.aim(), calm = r.time - t.hot > 3;
    if (r.time > O.till && calm && !O.up) { this.done(m, 'behind'); return; }
    if (O.up) {
      const U = O.up; if (O.first && (O.first.out || !O.first.order?.up) && zm === U.to) { this.done(m); return; } if (m.path || O.held) { this.pair(m, O, dt); return; }
      if (Math.hypot(O.x - m.x, O.z - m.z) + Math.abs(O.y - m.y) > 0.35) { if (r.time > O.re) { O.re = r.time + 0.9; if (++O.tries > 7 || !t.go(m, O.x, O.y, O.z, 1.45)) { if (O.tries > 7) this.done(m, 'no'); } } return; }
      O.tries = 0; O.t = (O.t || 0) + dt; t.cover(m); if (!O.said && !O.first && O.t > 0.9) { O.said = 1; t.say(m, U.down ? 'low' : 'top', 1, { now: 1 }); }
      if (zp === U.to) { if (O.first) { this.done(m); return; } O.up = null; O.t = 0; O.next = r.time + 0.6; O.h = Math.atan2(a[0], a[2]); O.till = r.time + LEAD; } else if (typeof zp === 'number' && Math.hypot(P.x - n.sx, P.z - (U.down ? n.hi : n.lo)) > 4.5) { O.off += dt; if (O.off > 5) { if (O.first) { this.done(m); return; } O.up = null; O.t = 0; O.next = 0; } } else O.off = 0; return;
    }
    if (zp === 'stairs' && zm !== 'stairs') { const f = clamp(Math.floor((P.y + 0.05) / FH), 0, r.h.n - 2), to = a[2] > 0 ? f + 1 : f; if (to !== zm && this.climb(m, to)) { this.second(m); return; } }
    if (typeof zp !== 'number') { if (!m.path) t.cover(m); return; }
    // You are walking: where to decides which way is ahead. While you stand still he stays where he is.
    if (v > 0.5) { const w = Math.atan2(P.vx, P.vz); O.h += wrap(w - O.h) * Math.min(1, dt * 3); O.go = (O.go || 0) + dt; } else O.go = 0;
    if (O.go > 0.25 && O.go < 9) { const S = this.stair(P, P.head(), a, [0, -9, 0]); if (S && Math.abs(wrap(Math.atan2(a[0], a[2]) - Math.atan2(P.vx, P.vz))) < 0.5) { const e = S.to > zp ? n.lo : n.hi, l = Math.hypot(n.sx - P.x, e - P.z); if (l < 1.9 && Math.abs(wrap(Math.atan2(n.sx - P.x, e - P.z) - O.h)) < 0.5 && this.climb(m, S.to)) { this.second(m); return; } } }
    if (r.time > O.next && (O.go > 0.25 || !O.first || d > 5 || zm !== zp)) { O.next = r.time + 0.45; O.first = 1; const s = this.front(m, O.h, zp); if (s && Math.hypot(s.x - O.x, s.z - O.z) > 0.5) { O.x = s.x; O.y = P.y; O.z = s.z; t.go(m, s.x, s.y, s.z, clamp(v + 0.9, 1.5, 3.4)); } else if (!s && d > 4.5 && !m.path) t.go(m, P.x, P.y, P.z, 2.4); }
    if (m.path) { const q = m.path[Math.min(m.pi + 1, m.path.length - 1)]; m.gaze = Math.abs(wrap(m.dir - O.h)) < 1 ? O.h : Math.hypot(q[0] - m.x, q[2] - m.z) > 0.2 ? Math.atan2(q[0] - m.x, q[2] - m.z) : m.dir; } else m.gaze = O.h + Math.sin(r.time * 0.8 + m.i) * 0.45; m.tilt = 0;
  }
  // A free place about three metres ahead of you that you can see.
  front(m, h, f) {
    const r = this.r, P = r.me, n = r.nav, g = n.ok[f], y = f * r.h.FH, [ox, oy, oz] = P.head(); let best = null; for (const d of [3.4, 2.8, 2.2, 1.6, 1.1]) for (const b of [0, 0.2, -0.2, 0.45, -0.45, 0.75, -0.75]) { const x = P.x + Math.sin(h + b) * d, z = P.z + Math.cos(h + b) * d; if (x < 0.25 || z < 0.25 || x > r.h.W - 0.25 || z > r.h.D - 0.25 || g[n.at(x, z)] !== 1 || !r.clear(ox, oy, oz, x, y + 1.2, z)) continue; const s = Math.abs(d - 2.8) + Math.abs(b) * 1.6 + Math.hypot(x - m.x, z - m.z) * 0.08; if (!best || s < best.s) best = { s, x, y, z }; } return best;
  }
  group() { const t = this.t; if (t.split) { t.split = false; if (!t.inside) { t.inside = true; t.openAt = this.r.time; } t.roles(); } t.near = this.r.time + 40; if (t.job) t.drop(20); t.nextJob = this.r.time + 40; for (const m of t.left) { if (m.rope || m.vault) continue; m.order = null; m.task = null; m.path = null; m.kneel = 0; } return this.near(t.left); }
  // ---- doing them
  step() { const w = this.wait; if (w && this.r.time > w.at) { this.wait = null; this.t.say(w.m.out ? this.near(this.t.left) : w.m, w.k, 0.2, { now: 1 }); } }
  done(m, k) { const lead = m.order?.lead && k?.startsWith('clear'); m.order = null; m.lost = 1; m.goal = null; if (k) this.t.say(m, k, 0.5, { now: 1 }); if (lead) this.ahead(m); }
  run(m, dt) {
    const r = this.r, t = this.t, O = m.order, d = Math.hypot(m.x - O.x, m.z - O.z) + Math.abs(m.y - O.y), turn = (p) => { m.gaze = Math.atan2(p[0] - m.x, p[2] - m.z); m.tilt = Math.atan2(p[1] - (m.y + 1.5), Math.max(0.6, Math.hypot(p[0] - m.x, p[2] - m.z))); };
    if (O.k === 'point') { this.lead(m, O, dt); return; }
    if (!O.step) { if (d > (O.k === 'cover' && (O.tries || 0) < 3 ? 0.16 : 0.3)) { if (!m.path && r.time > O.re && O.k === 'cover' && O.tries > 1 && d < 1.3 && r.clear(m.x, m.y + 1.6, m.z, m.x + (O.p[0] - m.x) * 0.94, m.y + 1.6 + (O.p[1] - m.y - 1.6) * 0.94, m.z + (O.p[2] - m.z) * 0.94)) { O.x = m.x; O.y = m.y; O.z = m.z; return; } /* somebody is in his place: this spot will do */ if (!m.path && r.time > O.re) { O.re = r.time + 0.9; if (++O.tries > 7 || !t.go(m, O.x, O.y, O.z, 2.3)) { if (O.tries > 7 || O.k !== 'cover') { this.done(m, 'no'); return; } } } if (m.path) { const q = m.path[Math.min(m.pi + 1, m.path.length - 1)]; m.gaze = O.k === 'cover' && d < 1.2 ? Math.atan2(O.p[0] - m.x, O.p[2] - m.z) : Math.hypot(q[0] - m.x, q[2] - m.z) > 0.2 ? Math.atan2(q[0] - m.x, q[2] - m.z) : m.dir; m.tilt = 0; } return; } m.path = null; O.step = 'there'; O.t = 0; O.tries = 0; if (O.k === 'cover') t.say(m, 'set', 3, { now: 1 }); }
    if (d > 0.75 && O.k === 'cover') { O.step = null; return; } O.t += dt; const next = (s) => { O.step = s; O.t = 0; }, D = O.D, open = !D || D.off || D.d.open > 0.7;
    if (O.k === 'cover') { turn(O.p); m.gaze += Math.sin(r.time * 0.9 + m.i) * 0.03; if (this.over(O, m)) this.done(m, 'relief'); return; }
    if (O.step === 'there') { if (O.J) turn([O.J.c[0], m.y + 1.3, O.J.c[1]]); else turn([O.p[0], O.p[1] + 0.3, O.p[2]]); if (O.t < 0.45) return; if (!open) { if (r.doors.held(D, m)) t.ram(D, m); else if (r.loud && r.doors.side(D, m.x, m.z) < 0) r.doors.kick(D, m); else { r.doors.open(D, r.loud ? 3.6 : 2.4, m); r.noise(D.x, D.y + 1, D.z, r.loud ? 5 : 2.4, 'door', m); } } next('open'); return; }
    if (O.step === 'open') { if (D && r.doors.held(D, m) && !open) { t.ram(D, m); O.t = 0; } if (!open && O.t < 1.6) return; if (O.k === 'solo') { t.say(m, 'move', 6); t.go(m, O.J.C[0], O.y, O.J.C[1], 2); next('in'); return; } if (!O.said) { O.said = 1; t.say(m, 'flash', 0.5, { loud: 1, now: 1 }); O.t = Math.min(O.t, 0); return; } if (O.t < 0.45) return; m.flash--; const c = O.J ? [O.J.c[0], O.y + 1.3, O.J.c[1]] : [m.x + Math.sin(m.gaze) * 0.3, m.y + 1.45, m.z + Math.cos(m.gaze) * 0.3]; r.gear.lob(m, c, O.p); next('bang'); return; }
    if (O.step === 'bang') { m.gaze = Math.atan2(O.p[0] - m.x, O.p[2] - m.z) + 2.4; m.tilt = -0.2; if (O.t > 1.5) this.done(m); return; }
    // Alone into a room: the near corner first, then a look all round.
    const i = O.J.q.in, b = Math.atan2((i.x0 + i.x1) / 2 - m.x, (i.z0 + i.z1) / 2 - m.z); m.gaze = b + Math.sin(O.t * 2.8) * 0.9; m.tilt = -0.04; if (O.step === 'in') { if (!m.path || O.t > 6) next('sweep'); return; } const g = r.people.find((p) => p.armed && !p.dead && !p.tied && (p.mode === 'yield' || p.mode === 'down') && r.roomOf(p) === O.J.q.id && !t.bound(p) && r.me.tie !== p); if (g && !O.tied && O.t > 0.8) { O.tied = 1; O.t = 0; m.task = { k: 'tie', p: g, t: 0 }; return; } if (O.t > 1.8) { const q = O.J.q; r.mark(q.id); r.gear.chem(m); t.visit[q.id] = r.time; this.done(m, `clear.${q.type.replace('_s', '')}`); }
  }
}
