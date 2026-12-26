// The plan you make before a raid: where Alpha (you and Moss) goes in, where Bravo (Tully and Finch) goes in, how they do it, and one signal that sends both at once. No drawing here.
import { around } from '../house/around.js';
export const HOW = ['open', 'kick', 'bang', 'breach']; // quietly, with a boot, with a flashbang first, with a charge
const R = 0.3, mid = (o) => (o.s0 + o.s1) / 2;
// Every way in this place has. bravo: whether two men can take it by themselves (there is only one pair of ropes, and it is yours).
export function entries(h) {
  if (h.marks || h.yard === 'drill') return []; const B = around(h).back, F = h.doors[h.front], L = [{ id: 'front', k: 'door', side: 'front', d: F, x: mid(F), y: 0, z: 0, bravo: true }];
  if (B?.start && h.back !== null) { const K = h.doors[h.back]; L.push({ id: 'back', k: 'door', side: 'back', d: K, x: mid(K), y: 0, z: h.D, bravo: true }); } if (B?.hang) L.push({ id: 'roof', k: 'roof', side: 'back', w: B.hang.w, x: B.hang.x, y: B.hang.top, z: h.D, bravo: false });
  // One window for each room and side, the one in the middle: a school with fifteen in a row is nothing to choose from.
  const W = {}; for (const id of h.climb || []) { const w = h.windows[id]; if (w.at === 0 || B?.start) (W[`${w.room} ${w.at !== 0}`] ||= []).push(id); }
  for (const id of Object.values(W).map((I) => I.sort((a, b) => mid(h.windows[a]) - mid(h.windows[b]))[I.length >> 1])) { const w = h.windows[id], back = w.at !== 0; L.push({ id: `w${id}`, k: 'window', side: back ? 'back' : 'front', w, x: mid(w), y: w.y0, z: w.at, bravo: true }); } return L;
}
// A plan that this place allows. Two pairs never climb through the same window.
export function sane(h, p = {}) { const L = entries(h), has = (id, b) => L.find((e) => e.id === id && (!b || e.bravo)), a = has(p.a) ? p.a : 'front'; let b = has(p.b, true) ? p.b : 'front'; if (a === b && a[0] === 'w') b = has(a).side === 'front' || !has('back') ? 'front' : 'back'; return { a, b, how: HOW.includes(p.how) ? p.how : 'open' }; }
// Where you start for it.
export const wayOf = (h, a) => { const e = entries(h).find((o) => o.id === a); return !e ? 'front' : e.k === 'roof' ? 'roof' : e.side; };
export class Entry {
  constructor(r, p) {
    this.r = r; this.p = sane(r.h, p); this.at = entries(r.h).find((e) => e.id === this.p.b) || { id: 'front', k: 'door', side: 'front', d: r.h.doors[r.h.front], x: r.front.x, y: 0, z: 0 }; const E = this.at; this.D = E.d ? r.doors.by[E.d.id] : null; this.x = E.x; this.z = E.z; this.back = E.side === 'back'; this.stack = E.id === 'front' ? r.out.stack : this.beside(E); this.count = null; this.over = null; const M = entries(r.h).find((e) => e.id === this.p.a); this.mine = this.split && M && M.k !== 'roof' ? { x: M.x, z: M.z, d: M.d, s: M.side === 'back' ? 1 : -1, at: this.beside(M)[1] } : null; // where Moss waits for you
  }
  get w() { return this.at.w; }
  get name() { return this.at.k === 'window' ? 'window' : `${this.at.id} door`; }
  get split() { return this.p.a !== this.p.b; }
  get q() { const h = this.r.h, E = this.at; return h.rooms[E.w ? E.w.room : E.d.a < 0 ? E.d.b : E.d.a]; }
  // Beside the door or the window, never in front of it and never in a bin.
  beside(E) {
    const r = this.r, h = r.h, O = r.out, back = E.side === 'back', s = back ? 1 : -1, z0 = back ? h.D + h.EXT : -h.EXT, w = ((E.d || E.w).s1 - (E.d || E.w).s0) / 2, Y = back ? O.back.yard : O.yard, all = back ? O.back.boxes : O.boxes || [], L = [], free = (x, z) => x > Y.x0 && x < Y.x1 && (back ? z < Y.z1 : z > Y.z0) && !all.some((b) => !b[7]?.step && b[4] > h.gy + 0.3 && b[1] < h.gy + 1.7 && x > b[0] - R && x < b[3] + R && z > b[2] - R && z < b[5] + R);
    for (const g of [1, -1]) for (let u = 0; u <= 2.4; u += 0.15) for (let v = 0.42; v < 2; v += 0.2) { const x = E.x + g * (w + 0.5 + u), z = z0 + s * v; if (free(x, z)) L.push([x, z, u + v * 1.4 + (g > 0 ? 0 : 0.02)]); } L.sort((a, b) => a[2] - b[2]); const got = []; for (const c of L) if (got.length < 3 && !got.some((o) => Math.hypot(o[0] - c[0], o[1] - c[1]) < 0.62)) got.push(c); while (got.length < 3) got.push(got[0] || [E.x, z0 + s * 1.4]); return [got[2], got[0], got[1]].map(([x, z]) => [x, z]); // Moss last: he is only here when all four are
  }
  // Your word: three clicks on the radio, and then everybody at once.
  signal(k) { if (this.count) return false; this.how = k || this.p.how; this.count = { t: 0, n: 3 }; this.r.emit('count', { n: 3 }); return true; }
  step(dt) {
    const C = this.count, t = this.r.team, r = this.r; if (C) { C.t += dt; const n = Math.max(0, 3 - Math.floor(C.t / 0.75)); if (n !== C.n) { C.n = n; r.emit('count', { n }); } if (!n || t.inside) { this.count = null; if (!t.inside) { r.emit('tell', { k: 'bravo' }); this.go(); } } }
    // Through a window: the first one smashes it and climbs in, the second one as soon as he is out of the way.
    const J = this.climb; if (!J) return; J.t += dt; const [a, b] = J.L; if (!J.a && J.t > 0.25) { J.a = 1; if (!a.out) { a.path = null; a.vault = r.breach.through(a, this.at.w, false); t.say(a, 'move', 1, { loud: 1, now: 1 }); } } if (J.a && !a.vault && !J.b && (J.aIn = (J.aIn || 0) + dt) > 0.35) { J.b = 1; if (a && !a.out) { const c = r.nav.land(this.q, this.x + 1.2, this.z + (this.back ? -2 : 2)); if (c) t.go(a, c[0], this.q.y, c[1], 1.9); } if (b && !b.out) { b.path = null; b.vault = r.breach.through(b, this.at.w, false); } }
    if (J.b && (!b || !b.vault) && (J.bIn = (J.bIn || 0) + dt) > 1.6 && !J.L.some((m) => m.foe)) { this.climb = null; for (const m of J.L) { m.busy = 0; m.lost = 1; } if (!r.seen.has(this.q.id)) { r.mark(this.q.id); r.gear.chem(J.L.find((m) => !m.out) || a); t.say(J.L.find((m) => !m.out), 'clear.' + this.q.type.replace('_s', ''), 0.5, { now: 1 }); } t.nextJob = r.time + 4; }
  }
  // Now. Bravo goes in, and Moss opens your door if you stand at it and have not done so.
  go(k = this.how || this.p.how) {
    const r = this.r, t = r.team, P = r.me, W = t.wing; this.over = r.time; this.count = null; const A = this.p.a === 'front' ? r.front : this.p.a === 'back' ? r.doors.by[r.h.back] : null; if (this.split && A && !A.off && A.d.open < 0.1 && r.outside(P) && W && !W.out && Math.hypot(P.x - A.x, P.z - A.z) < 3.2) { if (k === 'open') r.doors.open(A, 2.2, W); else { r.ours = true; r.doors.kick(A, W); } }
    const L = this.split ? t.left.filter((m) => m !== W) : t.left; if (!L.length) return false; if (this.at.k === 'window') { if (t.job) t.drop(20); if (k !== 'open') r.ours = true; t.inside = true; t.openAt ??= r.time; for (const m of L) { m.order = m.task = m.path = null; m.kneel = 0; m.busy = 1; } const m = k === 'bang' && L.find((o) => o.flash > 0), i = this.q.in; if (m) { m.flash--; r.breach.pane(this.w.id, [0, 0, this.back ? -1 : 1], false, m); t.say(m, 'flash', 0.5, { loud: 1, now: 1 }); r.gear.lob(m, [this.x, this.w.y0 + 0.35, this.z + (this.back ? -0.22 : 0.22)], [this.x, this.q.y, (i.z0 + i.z1) / 2]); } this.climb = { L, t: m ? -1.7 : 0 }; /* nobody shows himself before it went off */ return true; } return t.assault(k, { q: this.q, d: this.at.d, o: null }, L);
  }
  // Is he one of those at the window, waiting to go through it?
  held(m) { const J = this.climb; return !!J && J.L.includes(m) && !m.vault && this.r.outside(m); }
}
