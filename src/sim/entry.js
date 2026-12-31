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
// How they can go in there: at a window there is nothing to kick or blow up.
export const waysOf = (e) => (e?.k === 'window' ? ['open', 'bang'] : HOW);
// A plan that this place allows. Two pairs never climb through the same window.
export function sane(h, p = {}) { const L = entries(h), has = (id, b) => L.find((e) => e.id === id && (!b || e.bravo)), a = has(p.a) ? p.a : 'front'; let b = has(p.b, true) ? p.b : 'front'; if (a === b && a[0] === 'w') b = has(a).side === 'front' || !has('back') ? 'front' : 'back'; return { a, b, how: waysOf(has(b)).includes(p.how) ? p.how : 'open' }; }
// Where you start for it.
export const wayOf = (h, a) => { const e = entries(h).find((o) => o.id === a); return !e ? 'front' : e.k === 'roof' ? 'roof' : e.side; };
export class Entry {
  constructor(r, p) {
    this.r = r; this.p = sane(r.h, p); this.at = entries(r.h).find((e) => e.id === this.p.b) || { id: 'front', k: 'door', side: 'front', d: r.h.doors[r.h.front], x: r.front.x, y: 0, z: 0 }; const E = this.at; this.D = E.d ? r.doors.by[E.d.id] : null; this.x = E.x; this.z = E.z; this.back = E.side === 'back'; this.stack = E.id === 'front' ? r.out.stack : this.beside(E); this.count = null; this.over = null; this.only = null; /* one pair alone, when all four stand at the same door */ this.J = null; const M = entries(r.h).find((e) => e.id === this.p.a); this.mine = this.split && M && M.k !== 'roof' ? { x: M.x, z: M.z, d: M.d, s: M.side === 'back' ? 1 : -1, at: this.beside(M)[1] } : null; // where Moss waits for you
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
  get men() { const t = this.r.team, L = this.split ? t.left.filter((m) => m !== t.wing) : t.left; return this.only ? L.filter((m) => this.only.includes(m)) : L; }
  // Your word: three clicks on the radio, and then everybody at once. Whatever takes time (a charge on the door, a flashbang on its way) is done while it counts, so the bang comes with the last click.
  signal(k, only = null) {
    if (this.count) return false; this.only = only; const r = this.r, t = r.team, L = this.men; let how = k || this.p.how; if (how === 'bang' && !L.some((m) => m.flash > 0)) how = 'kick'; if (how === 'breach' && !(t.charges > 0)) how = 'kick'; this.how = how; this.count = { t: 0, n: 3, age: 0 }; this.lob = null; r.emit('count', { n: 3 });
    if (this.at.k !== 'window' && L.length) { const loud = r.ours; this.J = t.assault(how, { q: this.q, d: this.at.d, o: null }, L); if (this.J) { this.J.hold = true; r.ours = loud; } } return true;
  }
  // How far the count may run before they are ready: in place first, then the charge on the door or the flashbang in the air.
  get cap() { const J = this.r.team.jobs.includes(this.J) ? this.J : null, k = this.how; if (this.at.k === 'window') return this.men.every((m) => this.set(m)) ? 9 : 0.7; if (!J?.hold) return 9; if (J.step === 'go') return 0.7; return k === 'bang' ? (J.step === 'bang' ? 9 : 2.25 - 1.2) : k === 'breach' ? (J.step === 'fuse' ? 9 : 1.45) : 9; }
  set(m) { const [x, z] = this.stack[m.i]; return Math.hypot(m.x - x, m.z - z) < 0.6; }
  step(dt) {
    const C = this.count, t = this.r.team, r = this.r, P = r.me;
    if (C) {
      C.age += dt; C.t = C.age > 8 ? C.t + dt : Math.max(C.t, Math.min(C.t + dt, this.cap)); if (r.people.some((p) => p.mode === 'fight' && p.armed && !p.dead && !p.tied && p.sees)) C.hot = (C.hot || 0) + dt; const W = this.at.k === 'window', n = Math.max(0, 3 - Math.floor(C.t / 0.75)), now = !n || t.inside || !r.outside(P) || P.vault || C.hot > 0.5; /* you are in already, or they shoot at you: no more counting */
      if (W && this.how === 'open' && C.t > 1.8 && !C.up) { C.up = 1; const m = this.men[0]; if (m && !m.foe && this.set(m)) this.up(m, 2.4); } if (W && this.how === 'bang' && !this.lob && (now || C.t >= 1.05)) this.toss(); if (now) { C.n = 0; r.emit('count', { n: 0 }); r.emit('tell', { k: 'bravo' }); this.go(); } else if (n !== C.n) { C.n = n; r.emit('count', { n }); }
    }
    // Through a window: up to it, smash it, climb in, and the next one as soon as the first is out of the way.
    const J = this.climb; if (!J) return; J.t += dt; if (J.t < 0) return; const m = J.L[J.i], w = this.w, s = this.back ? 1 : -1;
    if (m) {
      if (m.out) { J.i++; J.up = J.w = 0; return; } if (m.vault) { J.up = 1; J.in = 0; return; }
      if (J.up || !r.outside(m)) { if ((J.in = (J.in || 0) + dt) < 0.3) return; const side = !r.outside(P) && P.x > m.x ? -1 : 1, L = [P, ...t.list].filter((o) => o !== m && !o.dead).map((o) => [o.x, o.z]), c = [[1.1, 2], [-1.1, 2], [1.8, 1.5], [-1.8, 1.5], [0, 2.4], [1.1, 1.3], [-1.1, 1.3]].map(([u, v]) => r.nav.land(this.q, m.x + side * u, this.z - s * v)).find((o) => o && Math.hypot(o[0] - m.x, o[1] - m.z) > 0.8 && L.every(([x, z]) => Math.hypot(o[0] - x, o[1] - z) > 0.8)); if (c && J.i < J.L.length - 1) t.go(m, c[0], this.q.y, c[1], 1.9); J.i++; J.up = J.w = J.in = 0; return; }
      J.w = (J.w || 0) + dt; const x = this.x, z = this.z + s * (r.h.EXT + 0.4), d = Math.hypot(m.x - x, m.z - z); if (d < 0.5) { const V = r.breach.through(m, w, false), U = t.clear(m, V); if (!U) { if (J.w > 3.5) { /* you stay standing where he would land: he comes in by the door, and whoever is left outside with him */ for (const o of J.L.splice(J.i)) { o.busy = 0; o.lost = 1; o.callT = r.time + 15; } J.w = 0; } return; } if (!J.said) { J.said = 1; t.say(m, 'move', 1, { loud: 1, now: 1 }); } m.path = null; m.vault = U; J.w = 0; return; }
      if (J.w > 14) { m.busy = 0; m.lost = 1; J.L.splice(J.i, 1); J.w = 0; return; } if (!m.path && !m.foe && r.time > (m.replan || 0)) { m.replan = r.time + 0.5; if (d < 2.6) this.up(m, 2.9); else t.go(m, x, r.h.gy, z, 2.9); } return;
    }
    if ((J.end = (J.end || 0) + dt) > 1.4 && !J.L.some((o) => o.foe)) { this.climb = null; for (const o of J.L) { o.busy = 0; o.lost = 1; } const a = J.L.find((o) => !o.out); if (a && !r.seen.has(this.q.id)) { r.mark(this.q.id); r.gear.chem(a); t.say(a, 'clear.' + this.q.type.replace('_s', ''), 0.5, { now: 1 }); } }
  }
  // Right in front of the glass.
  up(m, pace) { m.path = [[m.x, m.y, m.z], [this.x, this.r.h.gy, this.z + (this.back ? 1 : -1) * (this.r.h.EXT + 0.4)]]; m.pi = 1; m.pace = pace; }
  // A flashbang in at the window, from beside it.
  toss() { const r = this.r, t = r.team, m = this.men.find((o) => o.flash > 0 && Math.hypot(o.x - this.x, o.z - this.z) < 2.8), i = this.q.in, s = this.back ? 1 : -1; this.lob = 1; if (!m) return false; m.flash--; r.ours = true; r.breach.pane(this.w.id, [0, 0, -s], false, m); t.arm(m); t.say(m, 'flash', 0.5, { loud: 1, now: 1 }); r.gear.lob(m, [this.x, this.w.y0 + 0.35, this.z - s * 0.22], [this.x, this.q.y, (i.z0 + i.z1) / 2]); return true; }
  // Now. Bravo goes in, and Moss opens your door if you stand near it and have not done so.
  go(k = this.how || this.p.how, only = this.only) {
    const r = this.r, t = r.team, P = r.me, W = t.wing, counted = !!this.count; this.only = only; this.over = r.time; this.count = null; const A = this.p.a === 'front' ? r.front : this.p.a === 'back' ? r.doors.by[r.h.back] : null; if (this.split && !only /* Bravo alone was meant */ && A && !A.off && A.d.open < 0.1 && r.outside(P) && W && !W.out && Math.hypot(P.x - A.x, P.z - A.z) < 4.5) { if (k === 'open') r.doors.open(A, 2.2, W); else { r.ours = true; r.doors.kick(A, W); } }
    const L = this.men; this.only = null; if (!L.length) return false; if (this.at.k === 'window') { if (this.climb) return true; if (t.job) t.drop(t.job); if (k !== 'open') r.ours = true; const f = k === 'bang' && !counted && this.toss(); t.inside = true; t.openAt ??= r.time; for (const m of L) { m.order = m.task = m.path = null; m.kneel = 0; m.busy = 1; } this.climb = { L, i: 0, t: f ? -1.3 : 0 }; /* nobody shows himself before it went off */ return true; }
    if (this.J?.hold && t.jobs.includes(this.J)) { this.J.hold = false; if (k !== 'open') r.ours = true; return true; } return !!t.assault(k, { q: this.q, d: this.at.d, o: null }, L);
  }
  // Is he one of those at the window, waiting to go through it?
  held(m) { const J = this.climb; return !!J && J.L.includes(m) && !m.vault && this.r.outside(m); }
}
