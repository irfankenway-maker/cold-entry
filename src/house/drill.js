// The shooting house: a building made for practice, put together from plywood, blocks and tyres. Courses, how the rooms lie, what they are made of and where the targets stand. No drawing here.
import { RUN, SW } from './size.js'; import { rng } from '../rng.js';
import { BOARDS } from '../sim/boards.js';
import { World, solids } from './solid.js';
import { Nav, CELL } from './nav.js'; import { isHall, hall, HALLED, dressHall } from './hall.js';
const P = 1.36, B = 1.36, HL = P + RUN + B, AT = 25e5; // AT: the first number of a course; one thousand for each course
// rooms: how many. armed, calm: how many printed people. pair: how many of the calm ones stand in front of an armed one. turn: how many only turn to you once you are in. slide: how many move along a rail. gold: the seconds for the best medal.
export const COURSES = [
  { id: 'first', name: 'First steps', sign: 'ONE', line: 'Four rooms. Every target stands still, and nobody else is in the way.', rooms: 4, armed: 6, calm: 0, time: 'noon', gold: 16, n: 1 },
  { id: 'corner', name: 'Corners', sign: 'TWO', line: 'Six rooms. The targets stand where you do not see them from the door, so check every corner.', rooms: 6, armed: 9, calm: 1, hard: 1, time: 'morning', gold: 37, n: 1 },
  { id: 'think', name: 'Think first', sign: 'THREE', line: 'Six rooms with residents between the targets. Some stand right in front of an armed one.', rooms: 6, armed: 8, calm: 7, pair: 3, time: 'noon', gold: 30, n: 1 },
  { id: 'move', name: 'Moving targets', sign: 'FOUR', line: 'Six rooms. Some targets run along a rail, others only turn to you when you come in.', rooms: 6, armed: 10, calm: 3, turn: 5, slide: 4, time: 'evening', gold: 34, n: 1 },
  { id: 'dark', name: 'Lights out', sign: 'FIVE', line: 'Seven rooms at night without a single lamp. Your goggles are down.', rooms: 7, armed: 10, calm: 4, pair: 1, turn: 3, time: 'night', dark: 1, gold: 42, n: 1 },
  { id: 'long', name: 'The long one', sign: 'SIX', line: 'Two floors, fourteen rooms, and everything the other courses taught you.', rooms: 12, armed: 17, calm: 8, pair: 3, turn: 5, slide: 3, hard: 0.5, time: 'noon', gold: 92, n: 1 },
  { id: 'new', name: 'New every time', sign: 'NEW', line: 'Another layout and other targets each time you open it.', rooms: 0, time: '', gold: 0, n: 0 },
];
export const seedOf = (c, n = COURSES[c].n) => AT + c * 1000 + n, courseOf = (seed) => Math.min(COURSES.length - 1, Math.floor((seed - AT) / 1000));
// What a course is made of. The one that is new every time draws it from its number.
export function course(seed) {
  if (isHall(seed)) return HALLED; const c = COURSES[courseOf(seed)]; if (c.id !== 'new') return c; const r = rng(seed * 31 + 5), rooms = r.int(4, 9), armed = Math.round(rooms * r.range(1.35, 1.65)), calm = r.int(1, Math.ceil(rooms * 0.7)), dark = r.chance(0.2);
  return { ...c, rooms, armed, calm, pair: r.int(0, Math.min(3, calm)), turn: r.int(0, 4), slide: r.int(0, 3), hard: r.pick([0, 0.4, 1]), dark, time: dark ? 'night' : r.pick(['morning', 'noon', 'evening', 'night']), gold: 0 };
}
export const MEDALS = [['gold', 'Gold', 1], ['silver', 'Silver', 1.4], ['bronze', 'Bronze', 2]];
// The seconds for gold: written down for a course. For one that is new they come from its rooms, its targets and how far it is to walk past all of them, measured on 350 layouts.
export const goldOf = (h) => h.drill.gold || Math.max(10, Math.round(3 + (h.drill.dark ? 1.85 : 1.7) * (h.rooms.length * 2.6 + h.tour * 0.21 + h.drill.armed * 0.19 + (h.drill.turn || 0) * 0.45 + h.drill.calm * 0.06 - 5.4)));
export const limit = (gold, k) => Math.round(gold * k * 10) / 10; // one number for the page and for the medal
export const medalOf = (t, gold) => MEDALS.find(([, , k]) => t <= limit(gold, k) + 1e-6)?.[0] || null;
// ---- How the rooms lie
// Cuts a rectangle into n rooms, the longer side first, never narrower than 2.75 m.
function cut(r, x0, z0, x1, z1, n, L) {
  const w = x1 - x0, d = z1 - z0, least = 2.75; if (n < 2) { L.push([x0, z0, x1, z1]); return true; } const a = Math.floor(n / 2) + (n % 2 && r.chance(0.5) ? 1 : 0), k = a / n, ax = w > d * 1.05 ? 1 : 0, len = ax ? w : d; if (len < least * 2) return false;
  const c = Math.max(least, Math.min(len - least, len * k + r.range(-0.5, 0.5))); return ax ? cut(r, x0, z0, x0 + c, z1, a, L) && cut(r, x0 + c, z0, x1, z1, n - a, L) : cut(r, x0, z0, x1, z0 + c, a, L) && cut(r, x0, z0 + c, x1, z1, n - a, L);
}
function flat(r, C) {
  const n = C.rooms, spine = n > 5 && r.chance(0.45), area = n * r.range(13, 15.5), L = [];
  for (let t = 0; t < 60; t++) {
    L.length = 0; const W = r.range(6.4, n > 6 ? 12 : 10), D = (area + (spine ? 1.6 * 8 : 0)) / W; if (D < 5.8 || D > 14.5) continue;
    if (spine) { const c = r.range(3.0, Math.max(3.1, W - 1.6 - 3.0)), a = Math.round((n - 1) * (c / (W - 1.6))) || 1; if (W < 7.8 || !cut(r, 0, 0, c, D, Math.max(1, Math.min(n - 2, a)), L) || !cut(r, c + 1.6, 0, W, D, n - 1 - Math.max(1, Math.min(n - 2, a)), L)) continue; L.push([c, 0, c + 1.6, D, 'hall']); } else if (!cut(r, 0, 0, W, D, n, L)) continue;
    const R = {}; L.forEach(([x0, z0, x1, z1, t2], i) => { R['r' + i] = [t2 || 'bay', 0, x0, z0, x1, z1]; }); const front = r.pick(Object.keys(R).filter((k) => R[k][3] === 0)); return { W, D, n: 1, R, sides: { x0: 'open', x1: 'open' }, way: join(r, R, front), front };
  } return null;
}
// Ways between rooms: one long way through all of them first, then some doors more so you can go round.
function join(r, R, front) {
  const K = Object.keys(R), E = []; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = R[K[i]], b = R[K[j]]; if (a[1] !== b[1]) continue; const e = 1e-6, x = Math.min(a[4], b[4]) - Math.max(a[2], b[2]), z = Math.min(a[5], b[5]) - Math.max(a[3], b[3]), len = Math.abs(a[4] - b[2]) < e || Math.abs(b[4] - a[2]) < e ? z : Math.abs(a[5] - b[3]) < e || Math.abs(b[5] - a[3]) < e ? x : 0; if (len > 1.35) E.push([K[i], K[j], len]); }
  const seen = new Set([front]), way = [], kind = (l) => (l > 2 && r.chance(0.35) ? 'arch' : 'door'), go = (k) => { for (const e of r.shuffle(E.filter((q) => q[0] === k || q[1] === k))) { const o = e[0] === k ? e[1] : e[0]; if (seen.has(o)) continue; seen.add(o); e.used = 1; way.push([k, o, kind(e[2])]); go(o); } }; go(front); if (seen.size < K.filter((k) => R[k][1] === R[front][1]).length) return null; for (const e of E) if (!e.used && r.chance(0.3)) way.push([e[0], e[1], kind(e[2])]); return way;
}
// Two floors around a stair, five rooms and a landing on each.
function tall(r) {
  const c = r.range(3.3, 3.8), k = c + SW, W = k + r.range(3.4, 3.8), f = r.range(0.6, 1.1), a = f + P, e = a + RUN + B, D = e + r.range(3.0, 3.4), R = { hall: ['hall', 0, c, 0, k, e, { st: 1 }], hall1: ['hall', 1, c, 0, k, e, { st: 1 }] }, way = [];
  for (const i of [0, 1]) { const h = i ? 'hall1' : 'hall', N = (t) => t + i, z = r.range(3.2, e - 2.9), y = r.range(2.9, e - 3.0), s = c + r.range(0.3, 1.6);
    Object.assign(R, { [N('a')]: ['bay', i, 0, 0, c, z], [N('b')]: ['bay', i, 0, z, c, e], [N('c')]: ['bay', i, k, 0, W, y], [N('d')]: ['bay', i, k, y, W, e], [N('e')]: ['bay', i, 0, e, s, D], [N('f')]: ['bay', i, s, e, W, D] });
    way.push([N('a'), N('b'), r.chance(0.5) ? 'arch' : 'door'], [N('b'), N('e'), 'door'], [N('e'), N('f'), r.chance(0.5) ? 'arch' : 'door'], [N('d'), N('f'), 'door'], [N('c'), N('d'), r.chance(0.5) ? 'arch' : 'door']); if (i) way.push([h, N('f'), 'door'], [h, N('a'), 'door', [0, a - 0.1]]); else way.push([h, N('a'), 'door', [0, a + 0.1]], [h, N('c'), 'door', [0, a + 0.1]], [h, N('f'), 'arch']); }
  return { W, D, n: 2, R, st: { x: c, a }, sides: { x0: 'open', x1: 'open' }, way, front: 'hall' };
}
export function drill(r, seed) { if (isHall(seed)) return hall(); const C = course(seed); if (C.rooms > 9) return tall(r); for (let t = 0; t < 40; t++) { const p = flat(r, C); if (p?.way) return p; } throw new Error('no layout'); }
// ---- What it is made of
export function dressDrill(h, r) {
  if (isHall(h.seed)) return dressHall(h);
  // Sheets from different piles, blocks, and boards that got a coat of paint.
  const paint = r.pick([[0.07, 0.12, 0.08], [0.05, 0.1, 0.17], [0.3, 0.07, 0.04]]), PLY = [[1, 1, 1], [0.84, 0.86, 0.88], [0.96, 0.93, 0.88], [0.72, 0.74, 0.76]], WALLS = [['pine'], ['pine'], ['pine'], ['block', [0.5, 0.5, 0.48]], ['block', [0.62, 0.61, 0.57]], ['stucco', [0.52, 0.53, 0.5]], ['stucco', [0.4, 0.44, 0.42]]];
  h.look = { ...h.look, leaf: 'wood', frame: [0.16, 0.17, 0.17], grille: 0, stair: 'steel', cool: true, ceil: true }; h.facade = { brick: 'block', paint: [0.6, 0.59, 0.55], band: [0.7, 0.42, 0.04], trim: [0.2, 0.2, 0.2], roof: [0.6, 0.62, 0.64], door: paint, gate: 0 }; h.hallMat = { wall: 'pine', tint: r.pick(PLY), floor: 'stucco', ftint: [0.36, 0.35, 0.33] };
  for (const q of h.rooms) { const [w, t] = q.type === 'hall' ? ['pine'] : r.pick(WALLS); q.mat = { wall: w, tint: t || r.pick(PLY), floor: q.f ? 'pine' : 'stucco', ftint: q.f ? [0.62, 0.62, 0.62] : [0.36, 0.35, 0.33], ceil: q.f === h.n - 1 ? 'zinc' : 'pine' }; }
}
// ---- The targets
// Where each printed person stands: clear of the furniture, away from the doors, and in plain sight from just inside the room. Facing the door you come through first.
export function targets(h) {
  if (isHall(h.seed)) { h.drill = HALLED; h.marks = []; h.tour = 0; h.hall = 1; return h; }
  const C = (h.drill = course(h.seed)), r = rng(h.seed * 41 + 9), w = new World(solids(h)), M = (h.marks = []), foes = r.shuffle(BOARDS.map((b, i) => (b.foe ? i : -1)).filter((i) => i >= 0)), calm = r.shuffle(BOARDS.map((b, i) => (b.foe ? -1 : i)).filter((i) => i >= 0)); let nf = 0, nc = 0;
  const from = new Map([[h.doors[h.front].b, h.doors[h.front]]]), order = [h.doors[h.front].b]; for (let i = 0; i < order.length; i++) { const q = h.rooms[order[i]], up = q.st && h.rooms.find((o) => o.st && o.f === q.f + 1); for (const id of q.doors) { const d = h.doors[id], o = d.a === q.id ? d.b : d.a; if (o >= 0 && !from.has(o)) { from.set(o, d); order.push(o); } } if (up && !from.has(up.id)) { from.set(up.id, null); order.push(up.id); } }
  const mid = (d) => (d.axis === 'x' ? [d.at, (d.s0 + d.s1) / 2] : [(d.s0 + d.s1) / 2, d.at]), spots = (q) => {
    const i = q.in, D = q.doors.map((k) => h.doors[k]), d = from.get(q.id), L = []; let e; if (d) { const m = mid(d), s = d.axis === 'x' ? (m[0] < (i.x0 + i.x1) / 2 ? 1 : -1) : m[1] < (i.z0 + i.z1) / 2 ? 1 : -1; e = d.axis === 'x' ? [m[0] + s * 0.62, m[1]] : [m[0], m[1] + s * 0.62]; } else e = [h.stair.x0 + 0.45, h.stair.a + RUN + 0.6];
    for (let x = i.x0 + 0.46; x <= i.x1 - 0.45; x += 0.19) for (let z = i.z0 + 0.46; z <= i.z1 - 0.45; z += 0.19) {
      if (!open(h, q, x, z, 0.36) || D.some((o) => { const m = mid(o); return Math.hypot(m[0] - x, m[1] - z) < 1.3; }) || Math.hypot(e[0] - x, e[1] - z) < 1.15) continue; const dx = x - e[0], dz = z - e[1], l = Math.hypot(dx, dz); let seen = true; for (const y of [0.95, 1.5]) if (w.ray(e[0], q.y + 1.55, e[1], dx, (y - 1.55), dz, 1, (b) => b.rail)) seen = false; if (!seen) continue;
      const deep = d ? Math.abs(d.axis === 'x' ? dx : dz) : l, side = d ? Math.abs(d.axis === 'x' ? dz : dx) : 0, edge = Math.min(x - i.x0, i.x1 - x) + Math.min(z - i.z0, i.z1 - z); L.push({ x, z, q, l, e, corner: (side > deep * 1.1 ? 1 : 0) + Math.max(0, 1.1 - edge) * 0.8 });
    } return L; };
  const all = new Map(order.map((id) => [id, spots(h.rooms[id])])), real = order.filter((id) => all.get(id).length), room = (id) => M.filter((m) => m.room === id).length, far = (s) => M.every((m) => m.room !== s.q.id || Math.hypot(m.x - s.x, m.z - s.z) > 1.0);
  const put = (id, foe, o = {}) => { const L = all.get(id).filter(far); if (!L.length) return null; let b = null, bs = -1e9; for (let t = 0; t < 14; t++) { const s = r.pick(L), v = s.corner * (C.hard || 0) * 2 + r() * 1.6 + Math.min(...M.filter((m) => m.room === id).map((m) => Math.hypot(m.x - s.x, m.z - s.z)), 3) * 0.3; if (v > bs) { bs = v; b = s; } } const m = { id: M.length, room: id, f: b.q.f, x: b.x, y: b.q.y, z: b.z, yaw: Math.atan2(b.e[0] - b.x, b.e[1] - b.z) + r.range(-0.16, 0.16), b: foe ? foes[nf++ % foes.length] : calm[nc++ % calm.length], foe, kind: 'still', ...o }; M.push(m); return m; };
  // One armed one in every room first, then more where there is space.
  const walkway = (id) => h.rooms[id].type === 'hall'; for (const id of real) if (!walkway(id) && M.length < C.armed) put(id, true); for (let t = 0; M.length < C.armed && t < 200; t++) { const L = real.filter((id) => room(id) < 3 && (!walkway(id) || !room(id))), id = r.pick(L.length ? L : real); if (room(id) < 1 + (all.get(id).length > 24) + (all.get(id).length > 60)|| t > 60) put(id, true); }
  const armed = M.slice(), free = r.shuffle(armed.slice()); for (let k = 0; k < (C.slide || 0); k++) for (const m of free) { if (m.kind !== 'still') continue; const a = [Math.cos(m.yaw), -Math.sin(m.yaw)], q = h.rooms[m.room], reach = (s) => { let l = 0; for (let v = 0.1; v <= 0.75; v += 0.1) { const x = m.x + a[0] * s * v, z = m.z + a[1] * s * v; if (!open(h, q, x, z, 0.36) || M.some((o) => o !== m && Math.hypot(o.x - x, o.z - z) < 0.85) || q.doors.some((i) => { const c = mid(h.doors[i]); return Math.hypot(c[0] - x, c[1] - z) < 0.95; })) break; l = v; } return l; }, p = reach(1), n = reach(-1); if (p + n < 0.95) continue; m.kind = 'slide'; m.x += (a[0] * (p - n)) / 2; m.z += (a[1] * (p - n)) / 2; m.run = (p + n) / 2; m.pace = r.range(0.55, 0.8); m.ph = r.range(0, 6); break; }
  for (let k = 0; k < (C.turn || 0); k++) { const m = free.find((o) => o.kind === 'still'); if (m) { m.kind = 'turn'; m.side = r.chance(0.5) ? 1 : -1; m.wait = r.range(0.12, 0.45); } }
  // The others: some half in front of an armed one, the rest on their own.
  let left = C.calm; for (const m of free) { if (left <= C.calm - (C.pair || 0)) break; if (m.kind !== 'still' || m.pair) continue; const q = h.rooms[m.room], f = [Math.sin(m.yaw), Math.cos(m.yaw)], a = [Math.cos(m.yaw), -Math.sin(m.yaw)]; for (const s of r.shuffle([1, -1])) { const x = m.x + f[0] * 0.34 + a[0] * s * 0.33, z = m.z + f[1] * 0.34 + a[1] * s * 0.33; if (!open(h, q, x, z, 0.26) || M.some((o) => o !== m && Math.hypot(o.x - x, o.z - z) < 0.6)) continue; m.pair = 1; M.push({ id: M.length, room: m.room, f: m.f, x, y: m.y, z, yaw: m.yaw, b: calm[nc++ % calm.length], foe: false, kind: 'still', pair: 1 }); left--; break; } }
  for (let t = 0; left > 0 && t < 80; t++) if (put(r.pick(real), false)) left--;
  // Nobody may stand where you have to walk: whoever closes a way goes somewhere else, or home.
  const nav = new Nav(h, w), free0 = walkable(h, nav, []); for (let t = 0; t < 40; t++) { const S = M.filter((m) => !m.foe), bad = shut(free0, walkable(h, nav, S)); if (!bad) break; const m = S.find((o) => !shut(free0, walkable(h, nav, S.filter((q) => q !== o)))) || S.sort((a, b) => near(a, bad) - near(b, bad))[0], o = t < 30 && all.get(m.room).filter(far).length ? r.pick(all.get(m.room).filter(far)) : null; M.splice(M.indexOf(m), 1); if (o && !m.pair) { m.x = o.x; m.z = o.z; m.yaw = Math.atan2(o.e[0] - o.x, o.e[1] - o.z); M.push(m); } }
  M.forEach((m, i) => { m.id = i; }); h.tour = tour(h, nav, M); return h;
}
// The floor you can walk to from the front door, floor by floor, with the people on L standing there.
const near = (m, p) => (m.f === p[0] ? 0 : 50) + Math.hypot(m.x - p[1], m.z - p[2]);
function walkable(h, nav, L) {
  const nz = nav.nz, d = h.doors[h.front], out = []; for (let f = 0; f < h.n; f++) {
    const g = nav.ok[f].slice(); for (const m of L) if (m.f === f) { const c = Math.cos(m.yaw), s = -Math.sin(m.yaw); for (let a = Math.max(0, Math.floor((m.x - 0.7) / CELL)); a <= Math.min(nav.nx - 1, (m.x + 0.7) / CELL); a++) for (let b = Math.max(0, Math.floor((m.z - 0.7) / CELL)); b <= Math.min(nz - 1, (m.z + 0.7) / CELL); b++) { const x = (a + 0.5) * CELL - m.x, z = (b + 0.5) * CELL - m.z, u = Math.max(-0.2, Math.min(0.2, x * c + z * s)); if (Math.hypot(x - u * c, z - u * s) < 0.33) g[a * nz + b] = 0; } }
    const at = f ? [nav.sx, nav.hi] : [(d.s0 + d.s1) / 2, 0.45], seen = new Uint8Array(nav.N), Q = []; let k = nav.at(...at); if (!g[k]) { let bd = 1e9; for (let i = 0; i < nav.N; i++) if (g[i]) { const p = nav.xz(i), l = Math.hypot(p[0] - at[0], p[1] - at[1]); if (l < bd) { bd = l; k = i; } } } seen[k] = 1; Q.push(k); while (Q.length) { const c = Q.pop(), b = c % nz; for (const o of [c + nz, c - nz, b < nz - 1 ? c + 1 : -1, b ? c - 1 : -1]) if (o >= 0 && o < nav.N && g[o] && !seen[o]) { seen[o] = 1; Q.push(o); } } out.push(seen);
  } return { nav, h, F: out };
}
// Is a room, or the way to the stairs, closed now that was open before? Then somewhere in it.
function shut(a, b) { const { nav, h } = a, n = (S, q) => { let c = 0; const i = q.in; for (let x = Math.floor(i.x0 / CELL); x <= i.x1 / CELL; x++) for (let z = Math.floor(i.z0 / CELL); z <= i.z1 / CELL; z++) c += S.F[q.f][x * nav.nz + z] || 0; return c; }; for (const q of h.rooms) { const was = n(a, q); if (was && n(b, q) < was * 0.45) return [q.f, (q.in.x0 + q.in.x1) / 2, (q.in.z0 + q.in.z1) / 2]; } for (let f = 0; f + 1 < h.n; f++) { const c = nav.snap(f, nav.sx, nav.lo); if (c >= 0 && a.F[f][c] && !b.F[f][c]) return [f, nav.sx, nav.lo]; } return null; }
// How far you walk when you always go to the nearest target next.
function tour(h, nav, M) { const d = h.doors[h.front], L = M.filter((m) => m.foe), len = (m) => { const p = nav.path(at[0], at[1], at[2], m.f, m.x, m.z); if (!p) return 30; let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]); return s; }; let at = [0, (d.s0 + d.s1) / 2, 0.45], sum = 0; while (L.length) { let b = null, bl = 1e9; for (const m of L) { const l = len(m); if (l < bl) { bl = l; b = m; } } sum += Math.max(0, bl - 1.2); at = [b.f, b.x, b.z]; L.splice(L.indexOf(b), 1); } return Math.round(sum * 10) / 10; }
// Is there room for a board here? Nothing standing within g, and not on the stairs.
function open(h, q, x, z, g) { const i = q.in, s = h.stair; if (x < i.x0 + 0.3 || x > i.x1 - 0.3 || z < i.z0 + 0.3 || z > i.z1 - 0.3) return false; if (h.n > 1 && q.st && x > s.x0 - g && x < s.x1 + g && z > s.a - 0.7 && z < s.a + s.run + 0.7) return false; return !h.items.some((o) => o.room === q.id && o.form !== 'thin' && o.foot && x > o.foot.x0 - g && x < o.foot.x1 + g && z > o.foot.z0 - g && z < o.foot.z1 + g); }
