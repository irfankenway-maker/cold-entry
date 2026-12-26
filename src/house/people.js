// Decides who is in the house and what they are doing when the door opens.
import { CATALOG } from './catalog.js';
import { rng } from '../rng.js';
import { solids, World } from './solid.js';
import { isCivic } from './civic.js';
// How likely each thing is, one after the other: guard, rest, sleep, ambush, and the rest hide. Residents: sleep, rest, and the rest hide.
const ROLES = { normal: { armed: [0.3, 0.5, 0.62, 0.82], calm: [0.5, 0.7] }, asleep: { armed: [0.14, 0.3, 0.84, 0.92], calm: [0.88, 0.95] }, awake: { armed: [0.46, 0.56, 0.56, 0.88], calm: [0.08, 0.5] }, dark: { armed: [0.36, 0.5, 0.6, 0.84], calm: [0.5, 0.66] } };
// Every room in the order you would come to it, by how far you walk from the front door.
export function along(h) {
  const mid = (q) => [(q.in.x0 + q.in.x1) / 2, (q.in.z0 + q.in.z1) / 2], at = new Map(), F = h.doors[h.front], R = h.rooms, links = R.map(() => []), join = (a, b, w) => { links[a].push([b, w]); links[b].push([a, w]); };
  for (const d of h.doors) if (d.a >= 0 && d.b >= 0) { const c = d.axis === 'x' ? [d.at, (d.s0 + d.s1) / 2] : [(d.s0 + d.s1) / 2, d.at], [p, q] = [mid(R[d.a]), mid(R[d.b])]; join(d.a, d.b, Math.hypot(p[0] - c[0], p[1] - c[1]) + Math.hypot(q[0] - c[0], q[1] - c[1])); }
  for (const a of R) for (const b of R) if (a.st && b.st && b.f === a.f + 1) join(a.id, b.id, 5);
  const todo = [[0, F.a >= 0 ? F.a : F.b]]; while (todo.length) { todo.sort((a, b) => b[0] - a[0]); const [d, i] = todo.pop(); if (at.has(i)) continue; at.set(i, d); for (const [j, w] of links[i]) if (!at.has(j)) todo.push([d + w, j]); }
  return [...at.keys()].map((i) => R[i]);
}
export function populate(house, r, opt = {}) {
  if (opt.salt) r = rng((house.seed * 31 + opt.salt * 7919) >>> 0); // the same house again, with other people in other rooms
  // The larger the place the more of them. A good number of rooms has somebody and a good number is empty, more or fewer each time, and which ones is chance. Those who come from outside later (raid.js) are taken from these.
  const lv = opt.level ?? 1, size = house.rooms.filter((q) => q.of === undefined && !['wc', 'hall'].includes(q.type)).length, armed = Math.max(3, Math.floor((1.2 + size * r.range(0.34, 0.61)) * (1 + 0.1 * lv) + r()) + (opt.men || 0)), calm = Math.min(r.int(1, 2) + (house.n > 2 || opt.big ? 1 : 0), Math.max(1, Math.floor(armed * 0.45))) /* always clearly more armed than not */, rooms = house.rooms.filter((q) => !['wc', 'hall'].includes(q.type)), upper = house.rooms.filter((q) => q.type === 'hall' && q.f > 0);
  // In the large public places at most two of them can have a line to the front door, in a home one, or the first step inside is met from all sides.
  const crowd = isCivic(house.place), FD = house.doors[house.front], ex = (FD.s0 + FD.s1) / 2, W = house.drill ? null : new World(solids({ ...house })) /* a copy: the house may still be turned round, and what lies outside is remembered per house */, shut = house.doors.filter((d) => d.kind !== 'arch' && d.id !== house.front), most = crowd ? 1 : 0;
  const line2 = (x, z, y = 0) => { let dx = x - ex, dy = y - 0.1, dz = z - 0.5; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; return !W.ray(ex, 1.6, 0.5, dx || 1e-9, dy || 1e-9, dz || 1e-9, l, (o) => (o.mat === 'glass' && !o.veil) || o.rail) && !shut.some((d) => { const X = d.axis === 'x', o = X ? ex : 0.5, t = (d.at - o) / ((X ? x : z) - o || 1e-9), s = X ? 0.5 + (z - 0.5) * t : ex + (x - ex) * t; return t > 0 && t < 1 && s > d.s0 && s < d.s1; }); }; let open = 0;
  const put = (q, kind, role) => {
    const taken = house.people.filter((p) => p.room === q.id), items = house.items.filter((i) => i.room === q.id), solid = items.filter((i) => !['small', 'thin'].includes(i.form)), i = q.in, st = house.stair;
    const clear = (x, z, R = 0.3) => x > i.x0 + R && x < i.x1 - R && z > i.z0 + R && z < i.z1 - R && !solid.some((s) => { const dx = Math.max(s.foot.x0 - x, 0, x - s.foot.x1), dz = Math.max(s.foot.z0 - z, 0, z - s.foot.z1); return dx * dx + dz * dz < R * R; }) && !taken.some((p) => Math.hypot(p.x - x, p.z - z) < 0.8) && !(q.st && x > st.x0 - 0.3 && x < st.x1 + 0.3 && z > st.a - 0.2 && z < st.a + st.run + 0.2);
    const door = q.doors.map((id) => { const d = house.doors[id], s = (d.s0 + d.s1) / 2; return d.axis === 'x' ? [d.at, s] : [s, d.at]; }), far = (x, z) => Math.min(...door.map(([a, b]) => Math.hypot(a - x, b - z)));
    const look = (x, z) => { const [a, b] = door.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? p : m)); return Math.atan2(a - x, b - z); };
    const low = !!W && kind === 'armed' && q.f === 0, first = low && q.doors.includes(house.front), full = low && open > most, make = (x, z, yaw, pose, y = 0, it) => { if (low && line2(x, z, y)) open++; house.people.push({ id: house.people.length, kind, role, room: q.id, f: q.f, x, y: q.y + y, z, yaw, pose, item: it?.id }); return true; };
    const seat = r.shuffle(solid.filter((s) => CATALOG[s.k].seat && !house.people.some((p) => p.item === s.id) && !(full && line2(s.x, s.z))));
    if (role === 'sleep' || role === 'rest') for (const s of seat) { if (CATALOG[s.k].form === 'bed') { if (role === 'sleep' || r.chance(0.4)) { const wide = CATALOG[s.k].w > 1.3 ? r.pick([-0.36, 0.36]) : 0; return make(s.x + wide * Math.cos(s.r), s.z - wide * Math.sin(s.r), s.r, 'lie', CATALOG[s.k].seat, s); } } else if (s.k !== 'daybed') return make(s.x + Math.sin(s.r) * 0.05, s.z + Math.cos(s.r) * 0.05, s.r, 'sit', CATALOG[s.k].seat, s); }
    if (role === 'sleep' || role === 'rest') role = kind === 'calm' ? 'hide' : 'guard';
    let best = null;
    for (let t = 0; t < 60; t++) {
      const x = r.range(i.x0 + 0.3, i.x1 - 0.3), z = r.range(i.z0 + 0.3, i.z1 - 0.3); if (!clear(x, z)) continue; const f = far(x, z); if (f < 1.25 || (full && line2(x, z)) || (first && z < 1.4 && Math.abs(x - ex) < 4.5)) continue; // nobody stands along the front wall beside the door, and nobody waits right beside a door where they can't be seen
      const edge = Math.min(x - i.x0, i.x1 - x, z - i.z0, i.z1 - z), cover = solid.some((s) => CATALOG[s.k].h > 0.6 && Math.hypot(s.x - x, s.z - z) < 1.1) ? 1 : 0, s = role === 'hide' ? cover * 2 - edge + f * 0.3 : role === 'ambush' ? cover - edge + f * 0.2 : r();
      if (!best || s > best.s) best = { s, x, z };
    }
    if (!best) return false; const y = look(best.x, best.z); return make(best.x, best.z, role === 'guard' && r.chance(0.5) ? y + r.range(-2, 2) : y, role === 'hide' ? 'crouch' : 'stand');
  };
  const fits = (kind) => { const beds = rooms.filter((q) => q.type.startsWith('bedroom')), rest = rooms.filter((q) => ['living', 'kitchen', 'dining', 'study', 'shop', 'office', 'garage'].includes(q.type)); if (opt.mood === 'asleep' && r.chance(0.72)) { const q = rooms.filter((o) => house.items.some((i) => i.room === o.id && (CATALOG[i.k].form === 'bed' || i.k === 'sofa'))); if (q.length) return r.pick(q); } return kind === 'calm' ? (r.chance(0.75) && beds.length ? r.pick(beds) : r.pick(rooms)) : r.chance(0.18) && upper.length ? r.pick(upper) : r.chance(0.5) && rest.length ? r.pick(rest) : r.pick(rooms); };
  // Armed men are spread from the front door to the room farthest from it, so a raid does not end in the first two rooms. In a house that sleeps they lie wherever the beds are.
  const line = opt.mood === 'asleep' ? null : along(house).filter((q) => rooms.includes(q) || upper.includes(q)), spot = (i, n) => { const a = Math.floor((i / n) * line.length), b = Math.max(a + 1, Math.floor(((i + 1) / n) * line.length)); return r.pick(line.slice(a, b)); };
  let last = null; const fill = (kind, n) => { let left = n; for (let t = 0; t < (opt.big ? 120 : 60) && left > 0; t++) { const q = kind === 'armed' && last && t < n * 3 && r.chance(0.22) ? last : kind === 'armed' && line && t < n * 3 && r.chance(0.65) ? spot(n - left, n) : fits(kind); if (house.people.filter((p) => p.room === q.id).length >= (opt.big && q.type === 'living' ? 3 : 2)) continue; const v = r(), [a, b, c, d] = (ROLES[opt.mood] || ROLES.normal)[kind], role = kind === 'calm' ? (v < a ? 'sleep' : v < b ? 'rest' : 'hide') : v < a ? 'guard' : v < b ? 'rest' : v < c ? 'sleep' : v < d ? 'ambush' : 'hide'; if (put(q, kind, role)) { left--; last = kind === 'armed' && q !== last ? q : null; } } };
  fill('armed', armed); fill('calm', calm);
  for (const p of house.people) if (p.kind === 'armed') { p.gun = r.chance(0.55) ? 'rifle' : 'pistol'; p.nerve = r.range(0.2, 1); p.fake = r.chance(0.18); } else p.nerve = r.range(0, 0.6);
}
