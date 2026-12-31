// Calm movement: they go from one good place to the next and stay there, one man at a time, instead of trotting after you all the time. Only while nobody is shooting: a fight, an order or a job has its own rules.
const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5, a.z - b.z);
export const SECOND = 5.2, THIRD = 7; // how far from you the other two like to stand
export class Bounds {
  constructor(t) { this.t = t; this.r = t.r; this.who = null; this.since = 0; this.next = 0; }
  // Whose turn it is. Somebody who is far behind, or whose friend is not coming any further, does not wait for it.
  turn(m, now = false) {
    const r = this.r, k = this.who; if (now || k === m) { this.who = m; this.since = r.time; return true; }
    if (k && !k.out && k.path && r.time - this.since < 7) return false; if (r.time < this.next) return false;
    this.who = m; this.since = r.time; this.next = r.time + 1.2; return true;
  }
  // The one beside you: he lets you go a few steps, comes after you in one go and stands again.
  with(m) {
    const r = this.r, t = this.t, P = r.me, d = far(m, P), z = t.zone(P); if (typeof z !== 'number') { m.come = 0; return true; } if (m.path) return true;
    if (m.come) { if (d < 3.7 && r.time > m.come + 0.5) m.come = 0; else return true; }
    const own = t.ownRoom(), near = d < 1.3 && P.speed < 0.3, blind = d > 3.2 && !t.drill.done.has(m) && !r.clear(P.x, P.y + 1.5, P.z, m.x, m.y + 1.5, m.z); m.nearT = near ? (m.nearT || 0) + r.dt : 0; m.blindT = blind ? (m.blindT || 0) + r.dt : 0;
    if (t.zone(m) !== z || d > 4.8 || (own && r.roomOf(m) === own.id && !t.drill.done.has(m)) || (!own && m.blindT > 3) || t.sill(m) || m.lost || m.nearT > 1.2) { m.lost = 0; m.nearT = m.blindT = 0; m.come = r.time; this.turn(m, true); return true; } return false;
  }
  // Does somebody of ours stand there already, or is he on his way there?
  taken(m, p, R = 1.4) { return this.t.list.some((o) => { if (o === m || o.out) return false; const l = o.path ? o.path[o.path.length - 1] : [o.x, o.y, o.z]; return Math.abs(l[1] - p[1]) < 1 && Math.hypot(l[0] - p[0], l[2] - p[2]) < R; }); }
  // Another place on the way you came, still with you, where nobody stands.
  elsewhere(m, T, i, free) { const P = this.r.me; for (let k = 1; k < 24; k++) for (const j of [i - k, i + k]) { if (!T[j] || !free(j) || this.taken(m, T[j])) continue; const d = Math.hypot(T[j][0] - P.x, T[j][2] - P.z); if (d > 1.7 && d < 5.5) return j; } return i; }
  // Somebody of yours wants to get past him: he steps out of the way, off the line the other one walks.
  giveWay(o, m, line = null) {
    const r = this.r, t = this.t, n = r.nav, z = t.zone(o); if (o.path || o.order || o.task || o.foe || o.kneel || o.busy || typeof z !== 'number' || r.time < (o.asideAt || 0) || (!m.path && !line)) return false; o.asideAt = r.time + 1.5; let best = null; const Q = line || [[m.x, m.y, m.z], ...m.path.slice(m.pi, m.pi + 5)], off = (x, w) => { let d = 9; for (let i = 0; i + 1 < Q.length; i++) { const [a, , b] = Q[i], u = Q[i + 1][0] - a, v = Q[i + 1][2] - b, k = Math.max(0, Math.min(1, ((x - a) * u + (w - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(a + u * k - x, b + v * k - w)); } return d; };
    for (let i = 0; i < 40; i++) { const a = i * 2.399, d = 0.35 + 1.5 * Math.sqrt(i / 40), x = o.x + Math.sin(a) * d, w = o.z + Math.cos(a) * d; if (x < 0.2 || w < 0.2 || n.ok[z][n.at(x, w)] !== 1 || !n.see(z, [o.x, o.z], [x, w])) continue; const s = Math.min(off(x, w), 0.85) * 3 - d * 0.5 - [r.me, ...t.left].reduce((k, q) => k + (q !== o && q !== m && Math.hypot(q.x - x, q.z - w) < 0.8 ? 1.2 : 0), 0) - (t.sill({ x, y: o.y, z: w }) ? 1.5 : 0); if (!best || s > best.s) best = { s, x, w }; }
    if (!best) return false; o.path = [[o.x, o.y, o.z], [best.x, o.y, best.w]]; o.pi = 1; o.pace = 1.5; o.wait = 0; o.pastT = r.time + 1.2; o.setOff = o.went = o.path; o.goal = null; return true;
  }
  // Somebody watches a spot because you said so: nobody stays standing between him and it.
  between(x, y, z, but) { for (const m of this.t.left) { const O = m.order; if (m === but || O?.k !== 'cover' || !O.p || Math.abs(y - m.y) > 1) continue; const a = O.x ?? m.x, b = O.z ?? m.z, dx = O.p[0] - a, dz = O.p[2] - b, l = Math.hypot(dx, dz) || 1, k = ((x - a) * dx + (z - b) * dz) / l; if (k > 0.1 && k < l + 0.8 && Math.abs((x - a) * dz - (z - b) * dx) / l < 0.62) return m; } return null; }
  lines() { const r = this.r, t = this.t; if (r.time < (this.lineAt || 0)) return; this.lineAt = r.time + 0.5; for (const o of t.left) { const m = this.between(o.x, o.y, o.z, o); if (!m || m.order.step !== 'there') continue; const p = m.order.p, l = Math.hypot(p[0] - m.x, p[2] - m.z) || 1; this.giveWay(o, m, [[m.x, m.y, m.z], [m.x + ((p[0] - m.x) / l) * (l + 1), m.y, m.z + ((p[2] - m.z) / l) * (l + 1)]]); } }
  // Two who stand shoulder to shoulder: the one who has less to do there finds another place.
  beside(m) { return !m.path && this.r.time - this.t.hot > 3 && this.t.list.some((o) => o !== m && !o.out && !o.path && !o.kneel && (o === this.t.wing || o.order || o.i < m.i) && Math.abs(o.y - m.y) < 1 && Math.hypot(o.x - m.x, o.z - m.z) < 1.3); }
  // Before he sets off he looks where he is going, so you can see it coming.
  start(m) { const r = this.r, q = m.path; if (!q || q === m.setOff) return; m.setOff = q; if (r.time - (m.goT ?? -9) < 0.8 || m.foe || r.time - this.t.hot < 2.5 || r.me.sprint || far(m, r.me) > 9) return; m.goAt = r.time + 0.45; }
}
