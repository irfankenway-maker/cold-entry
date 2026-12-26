// What the debrief shows after a raid: the way you went, the corners you did not look into, and the moments an armed man had you while you looked somewhere else. No drawing, no dice; it only watches, ten times a second.
import { wrap } from './rules.js';
const EVERY = 0.1, FAR = 18, SEE = 0.7 /* half of what your eyes take in, to each side; the game sets it to what your screen shows */, OFF = 0.6, IN = 0.42 /* how far from the walls a man in a corner stands */, SOON = 3, GAP = 0.6, LEAST = 0.6, STAND = 2, MANY = 80, GIVEN = ['yield', 'down', 'tied', 'held', 'cower'];
const r2 = (v) => Math.round(v * 100) / 100;
// Two men at the same moment, or a hit right after, are one moment: the worst of them stays and says how many others there were.
const grave = (b) => (b.dead ? 100 : 0) + (b.hit ? 20 : 0) + b.secs;
function gather(L) {
  const out = []; for (const b of [...L].sort((x, y) => x.t - y.t)) { const a = out[out.length - 1]; if (!a || b.k === 'door' || b.k === 'load' || a.k === 'door' || a.k === 'load' || b.t > a.end + 1.5) { out.push({ ...b, all: new Set([b.p]) }); continue; } a.all.add(b.p); const [w, o] = grave(b) > grave(a) ? [b, a] : [a, b]; Object.assign(a, { ...w, all: a.all, t: w.t, end: Math.max(a.end, b.end), hit: w.hit || o.hit, dead: w.dead || o.dead }); }
  return out.map(({ all, p, ...b }) => ({ ...b, more: Math.max(0, [...all].filter(Boolean).length - 1) })).sort((x, y) => x.t - y.t);
}
export class Trace {
  constructor(r) { this.r = r; this.next = 0; this.path = []; this.corners = []; this.bad = []; this.open = new Map(); this.been = new Set(); this.rooms = new Map(); this.sill = null; this.rl = null; this.hits = 0; this.see = SEE; }
  // The storey somebody at this height belongs to: on the stairs the lower one until near the top.
  floor(y) { return Math.max(0, Math.min(this.r.h.n - 1, Math.floor((y + 0.5) / this.r.h.FH))); }
  // Places in the corners of a room where a man could really stand. One that is full of wardrobe hides nobody.
  places(q) {
    let L = this.rooms.get(q.id); if (L) return L; const i = q.in, N = this.r.nav; L = [];
    if (i.x1 - i.x0 > 1.3 && i.z1 - i.z0 > 1.3) for (const [cx, cz, sx, sz] of [[i.x0, i.z0, 1, 1], [i.x0, i.z1, 1, -1], [i.x1, i.z0, -1, 1], [i.x1, i.z1, -1, -1]]) { const c = N.snap(q.f, cx + sx * IN, cz + sz * IN, 3); if (c < 0) continue; const [x, z] = N.xz(c); if (x < i.x0 || x > i.x1 || z < i.z0 || z > i.z1 || Math.hypot(x - cx - sx * IN, z - cz - sz * IN) > OFF) continue; L.push({ x, z, y: q.y, cx, cz, sx, sz, room: q.id, ok: 0 }); }
    this.rooms.set(q.id, L); return L;
  }
  sees(P, H, x, y, z, wide = this.see) { return Math.abs(wrap(Math.atan2(x - H[0], z - H[2]) - P.yaw)) < wide && this.r.clear(H[0], H[1], H[2], x, y, z); }
  step(dt) {
    const r = this.r, P = r.me; if (P.dead || r.done) return; this.walk(P); if (r.entered === undefined || (this.next -= dt) > 0) return; this.next = EVERY; const H = P.head(), id = r.roomOf(P); this.look(P, H, id); this.men(P, H); this.door(P, id); this.load(P, H);
  }
  walk(P) { const L = this.path, a = L[L.length - 1]; if (a && Math.hypot(P.x - a[0], P.z - a[2]) < 0.16 && Math.abs(P.y - a[1]) < 0.16) return; if (L.length < 9000) L.push([r2(P.x), r2(P.y), r2(P.z), r2(this.r.time)]); }
  // Corners count from the moment you can see them, so one you looked into from the doorway is done before you step in.
  look(P, H, id) {
    const r = this.r, h = r.h; for (const q of h.rooms) { if (Math.abs(q.y - P.y) > 1.2 || this.been.has(q.id) && this.now?.id !== q.id) continue; const i = q.in; if (H[0] < i.x0 - 7 || H[0] > i.x1 + 7 || H[2] < i.z0 - 7 || H[2] > i.z1 + 7) continue; for (const c of this.places(q)) if (!c.ok && this.sees(P, H, c.x, q.y + 1.3, c.z)) c.ok = r.time; }
    if (this.now) for (const c of this.now.L) if (!c.ok && this.mate(c.x, c.y + 1.3, c.z)) c.ok = r.time; // you took one side and he took the other: that is how it is done
    const N = this.now; if (N && (id !== N.id && id >= 0 && r.time - N.t > 0.5 || r.time - N.t > SOON || N.L.every((c) => c.ok))) { this.now = null; for (const c of N.L) this.corners.push({ x: r2(c.x), y: c.y, z: r2(c.z), cx: c.cx, cz: c.cz, sx: c.sx, sz: c.sz, room: N.id, t: N.t, ok: !!c.ok, from: N.from }); }
    if (id < 0 || this.been.has(id)) return; const q = h.rooms[id]; this.been.add(id); if (q.type === 'hall' || q.of !== undefined || this.theirs(id)) return; // a room your team has already been through is not yours to check
    const i = q.in, side = [[P.x - i.x0, 'cx', i.x0], [i.x1 - P.x, 'cx', i.x1], [P.z - i.z0, 'cz', i.z0], [i.z1 - P.z, 'cz', i.z1]].sort((a, b) => a[0] - b[0])[0], L = this.places(q).filter((c) => c[side[1]] === side[2] && Math.hypot(c.x - P.x, c.z - P.z) > 0.8); /* the two on the wall you came through: the ones you cannot see from outside */ if (L.length) this.now = { id, t: r.time, L, from: [r2(P.x), r2(P.y), r2(P.z), r2(P.yaw)] };
  }
  theirs(id) { return this.r.team?.visit?.[id] !== undefined; }
  // An armed man who is awake, turned your way and with nothing in between, while you look somewhere else and none of yours has a gun on him.
  men(P, H) {
    const r = this.r, t = r.time; for (const p of r.people) {
      const o = this.open.get(p); let on = false; if (p.armed && p.gun && !p.dead && !p.asleep && !p.lie && !p.over && !(p.daze > t) && !GIVEN.includes(p.mode)) { const [ex, ey, ez] = r.minds.eye(p), dx = H[0] - ex, dz = H[2] - ez, d = Math.hypot(dx, dz); if (d < FAR && Math.abs(H[1] - ey) < 2.4) { const away = Math.abs(wrap(Math.atan2(-dx, -dz) - P.yaw)); if (away > this.see && Math.abs(wrap(Math.atan2(dx, dz) - p.yaw - (p.headYaw || 0))) < 1.15 && r.clear(ex, ey, ez, ...H) && !this.held(p, ex, ey, ez)) { on = true; if (!o) this.open.set(p, { t, at: t, k: 'back', away, x: r2(P.x), y: r2(P.y), z: r2(P.z), yaw: r2(P.yaw), foe: [r2(p.x), r2(p.y), r2(p.z)] }); else { o.at = t; if (away > o.away) { o.away = away; o.x = r2(P.x); o.y = r2(P.y); o.z = r2(P.z); o.yaw = r2(P.yaw); o.foe = [r2(p.x), r2(p.y), r2(p.z)]; } } } } }
      if (o && !on && (t - o.at > GAP || p.dead)) this.close(p, o);
    }
  }
  mate(x, y, z) { return !!this.r.team?.list.some((m) => { if (m.out) return false; const [a, b, c] = m.head(); return Math.abs(wrap(Math.atan2(x - a, z - c) - m.yaw - (m.aimYaw || 0))) < SEE && this.r.clear(a, b, c, x, y, z); }); }
  held(p, x, y, z) { return !!this.r.team?.list.some((m) => { if (m.out || m.hold !== 'aim') return false; const [a, b, c] = m.head(); return Math.abs(wrap(Math.atan2(x - a, z - c) - m.yaw - (m.aimYaw || 0))) < 0.35 && this.r.clear(a, b, c, x, y, z); }); }
  close(p, o) { this.open.delete(p); const s = o.at - o.t + EVERY; if (s < LEAST && !o.hit) return; const { at, ...q } = o; const old = this.bad.find((b) => b.k === 'back' && b.p === p && o.t - b.end < 4); if (old) { old.secs += s; old.end = at; old.hit ||= o.hit; old.dead ||= o.dead; return; } this.put({ ...q, p, secs: s, end: at }); }
  put(q) { if (this.bad.length < MANY) this.bad.push(q); }
  // You were hit. Only the first of a burst becomes a moment of its own.
  hit(d, who) {
    const r = this.r, P = r.me, t = r.time; this.hits++; const o = this.open.get(who); if (o) { o.hit = 1; o.dead = P.dead; o.at = t; if (P.dead) this.close(who, o); return; } const old = this.bad.find((b) => (b.k === 'hit' && t - b.end < 3) || (b.k === 'back' && b.p === who && t - b.end < 1)); if (old) { old.end = t; old.hit = 1; old.dead ||= P.dead; return; }
    this.put({ k: 'hit', p: who, t, end: t, secs: 0, hit: 1, dead: P.dead, x: r2(P.x), y: r2(P.y), z: r2(P.z), yaw: r2(P.yaw), foe: who?.x === undefined ? null : [r2(who.x), r2(who.y), r2(who.z)] });
  }
  // Standing still in a doorway while one side of it is a room nobody of yours has been in.
  door(P, id) {
    const r = this.r, f = this.floor(P.y); let D = null; if (P.speed < 0.6 && !P.hang && !P.vault) for (const d of r.h.doors) { if (d.f !== f || d.s1 - d.s0 > 1.7) continue; const a = d.axis === 'x' ? P.x : P.z, s = d.axis === 'x' ? P.z : P.x; if (Math.abs(a - d.at) < 0.34 && s > d.s0 - 0.05 && s < d.s1 + 0.05 && [d.a, d.b].some((q) => q >= 0 && q !== id && !this.been.has(q) && !this.theirs(q))) { D = d; break; } }
    const S = this.sill; if (S && S.D !== D) { const secs = S.at - S.t + EVERY; if (secs >= STAND) this.put({ k: 'door', t: S.t, end: S.at, secs, x: S.x, y: S.y, z: S.z, yaw: S.yaw, door: S.D.id, into: S.into }); this.sill = null; } if (!D) return; if (this.sill) this.sill.at = r.time; else this.sill = { D, into: [D.a, D.b].find((q) => q >= 0 && q !== id && !this.been.has(q) && !this.theirs(q)), t: r.time, at: r.time, x: r2(P.x), y: r2(P.y), z: r2(P.z), yaw: r2(P.yaw) };
  }
  // A magazine changed where somebody armed and awake could see you do it.
  load(P, H) {
    const r = this.r; if (!P.rl) { this.rl = null; return; } if (this.rl === P.rl) return; for (const p of r.people) { if (!p.armed || !p.gun || p.dead || p.asleep || p.lie || p.over || p.daze > r.time || GIVEN.includes(p.mode)) continue; const [x, y, z] = r.minds.eye(p); if (Math.hypot(x - H[0], z - H[2]) > FAR || Math.abs(y - H[1]) > 2.4 || Math.abs(wrap(Math.atan2(H[0] - x, H[2] - z) - p.yaw - (p.headYaw || 0))) > 1.15 || !r.clear(x, y, z, ...H) || this.held(p, x, y, z)) continue; this.rl = P.rl; this.put({ k: 'load', p, dry: !!P.rl.empty, t: r.time, end: r.time, secs: 0, x: r2(P.x), y: r2(P.y), z: r2(P.z), yaw: r2(P.yaw), foe: [r2(p.x), r2(p.y), r2(p.z)] }); return; }
  }
  // Everything for the page, in the order it happened. fell: where those lie who were stopped; nobody who was still standing is in it.
  result() {
    for (const [p, o] of [...this.open]) this.close(p, o); const r = this.r, bad = gather(this.bad), n = this.corners.length, a = this.corners.filter((c) => c.ok).length;
    return { path: this.path, corners: this.corners, bad, sum: { corners: [a, n], times: bad.filter((b) => b.k !== 'door').length, secs: bad.reduce((s, b) => s + (b.k === 'back' ? b.secs : 0), 0), hits: this.hits }, been: [...this.been], fell: r.people.filter((p) => p.armed && (p.dead || p.tied)).map((p) => ({ x: r2(p.x), y: r2(p.y), z: r2(p.z), dead: !!p.dead })) };
  }
}
