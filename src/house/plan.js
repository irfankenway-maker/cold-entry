// Plans a terraced townhouse from a seed. No drawing here, so it can be tested thousands of times in node.
import { rng } from '../rng.js';
import { furnish } from './furnish.js';
import { populate } from './people.js';
export const T = 0.12, EXT = 0.3, H = 2.6, FH = 2.88, RISERS = 15, GOING = 0.245, RUN = GOING * (RISERS - 1), STAIR_W = 0.9, SW = 2.06;
const DW = 0.84, DH = 2.04;
let uid = 0;

function cellsFor(f, n, W, D, a, e, r) {
  const front = a - 1.1, back = D - e, cells = [], ground = f === 0; let z0 = 0, z1 = D, c0 = 0, c1 = e;
  if (!ground && front >= 1.5) {
    c0 = front;
    if (front >= 2.5 && r.chance(0.65)) { cells.push({ x0: 0, x1: W, z0: 0, z1: front, kind: 'full' }); z0 = front; }
    else cells.push({ x0: 0, x1: SW, z0: 0, z1: front, kind: 'small' });
  }
  if (back >= 1.5) {
    if (back >= 2.5 && r.chance(ground ? 0.75 : 0.55)) { cells.push({ x0: 0, x1: W, z0: e, z1: D, kind: 'full', back: true }); z1 = e; }
    else cells.push({ x0: 0, x1: SW, z0: e, z1: D, kind: 'small', back: true });
  } else c1 = D;
  const hall = { x0: 0, x1: SW, z0: c0, z1: c1, kind: 'hall' }; cells.push(hall);
  const L = z1 - z0, most = Math.max(1, Math.floor(L / 2.7)); let k = L > 9 ? 3 : L > 7 ? (r.chance(0.5) ? 3 : 2) : L > 5.4 ? (r.chance(0.75) ? 2 : 1) : 1; k = Math.min(k, most);
  let best = null;
  for (let t = 0; t < 12; t++) {
    const cuts = [z0]; for (let i = 1; i < k; i++) cuts.push(z0 + (L * i) / k + r.range(-0.6, 0.6) * (L / k > 3.4 ? 1 : 0.2)); cuts.push(z1);
    let ok = 0; for (let i = 0; i < k; i++) { const o = Math.min(cuts[i + 1], c1) - Math.max(cuts[i], c0); if (o >= 1.3) ok++; if (cuts[i + 1] - cuts[i] < 2.5) ok -= 5; }
    if (!best || ok > best.ok) best = { ok, cuts }; if (ok === k) break;
  }
  for (let i = 0; i < k; i++) cells.push({ x0: SW, x1: W, z0: best.cuts[i], z1: best.cuts[i + 1], kind: 'main' });
  return cells;
}

function name(rooms, n, r) {
  let bath = 0;
  for (let f = 0; f < n; f++) {
    const L = rooms.filter((q) => q.f === f && q.kind !== 'hall').sort((p, q) => p.z0 - q.z0), area = (q) => (q.x1 - q.x0) * (q.z1 - q.z0);
    for (const q of L) {
      if (q.kind === 'small') { q.type = f === 0 ? r.pick(['wc', 'utility']) : (!bath || r.chance(0.3)) && area(q) > 3 ? (bath++, 'bathroom') : r.pick(['wc', 'storage', 'study']); if (q.type === 'study' && area(q) < 4) q.type = 'storage'; continue; }
      const M = L.filter((p) => p.kind !== 'small');
      if (f === 0) q.type = q === M[M.length - 1] ? 'kitchen' : q === M[0] ? 'living' : r.pick(['dining', 'study', 'dining']);
      else if (!bath && area(q) < 13 && L.filter((p) => p.kind !== 'small').length > 1 && !L.some((p) => p.kind === 'small')) { q.type = 'bathroom'; bath++; }
      else q.type = area(q) < 11.5 ? r.pick(['bedroom_s', 'study', 'bedroom_s']) : f === n - 1 && r.chance(0.25) && !L.some((p) => ['storage', 'study', 'living'].includes(p.type)) ? r.pick(['storage', 'study', 'living']) : 'bedroom';
    }
    if (f === 0 && !L.some((q) => q.type === 'living')) { const q = L.find((p) => p.type !== 'kitchen' && p.kind !== 'small'); if (q) q.type = 'living'; }
  }
}

const WALLS = [[0.78, 0.75, 0.68], [0.7, 0.72, 0.7], [0.62, 0.66, 0.6], [0.74, 0.66, 0.56], [0.55, 0.6, 0.66], [0.8, 0.78, 0.74], [0.66, 0.55, 0.5], [0.5, 0.56, 0.52]];
const PAPER = [[0.62, 0.58, 0.46], [0.42, 0.5, 0.46], [0.56, 0.42, 0.4], [0.5, 0.52, 0.6], [0.68, 0.62, 0.52]];
function finish(q, r, house) {
  const wet = ['bathroom', 'wc'].includes(q.type), cook = ['kitchen', 'utility'].includes(q.type);
  if (q.type === 'hall') { q.mat = { ...house.hallMat }; return; }
  const paper = !wet && !cook && r.chance(0.4);
  q.mat = {
    wall: wet ? (r.chance(0.7) ? 'tile_w' : 'plaster') : paper ? r.pick(['paper_a', 'paper_b']) : 'plaster', tint: wet ? [0.8, 0.82, 0.8] : paper ? r.pick(PAPER) : r.pick(WALLS),
    floor: wet ? r.pick(['tile_a', 'tile_b', 'terrazzo']) : cook ? r.pick(['tile_a', 'tile_b', 'lino', 'planks']) : ['bedroom', 'bedroom_s'].includes(q.type) ? r.pick(['carpet', 'carpet', 'planks', 'laminate']) : r.pick(['planks', 'parquet', 'laminate', 'carpet']),
    ftint: r.pick([[0.5, 0.46, 0.4], [0.36, 0.4, 0.44], [0.5, 0.36, 0.32], [0.4, 0.42, 0.36], [0.55, 0.52, 0.48]]),
  };
}

// How many floors a seed gives, without planning the whole house.
export const floorsOf = (seed) => { const r = rng(seed * 7919 + 13); r.range(5.4, 6.8); r.range(9.2, 12.4); return r.chance(0.7) ? 3 : 2; };
// The night it is: most asleep, everyone awake, or no power at all. Only lamps change here; people are placed in people.js.
function mood(h, m) { h.mood = m || 'normal'; if (!m || m === 'normal') return; const r = rng(h.seed * 31 + 7); for (const l of h.lamps) if (m === 'dark') l.on = false; else if (m === 'asleep') l.on = l.on && r.chance(l.tv ? 0.5 : 0.3); else if (!l.on && !l.tv) l.on = r.chance(l.main ? 0.45 : 0.3); }
export function plan(seed, opt = {}) {
  const r = rng(seed * 7919 + 13); uid = 0;
  const W = r.range(5.4, 6.8), D = r.range(9.2, 12.4), n = opt.floors || (r.chance(0.7) ? 3 : 2), a = r.range(1.75, 3.9), e = a + RUN + 1.05, mir = r.chance(0.5);
  const house = { seed, W, D, n, mir, H, FH, T, EXT, stair: { x0: 0, x1: STAIR_W, a, run: RUN, risers: RISERS, rise: FH / RISERS, going: GOING }, rooms: [], walls: [], doors: [], windows: [], items: [], lamps: [], people: [], wells: [] };
  house.hallMat = { wall: r.pick(['plaster', 'plaster', 'paper_a', 'paper_b']), tint: r.pick(WALLS), floor: r.pick(['tile_c', 'planks', 'parquet']), ftint: r.pick([[0.45, 0.2, 0.18], [0.25, 0.3, 0.38], [0.3, 0.34, 0.28], [0.42, 0.38, 0.33]]) };
  house.facade = { brick: r.pick(['brick_a', 'brick_b', 'brick_c', 'stucco']), door: r.pick([[0.05, 0.09, 0.07], [0.12, 0.02, 0.02], [0.03, 0.04, 0.09], [0.02, 0.02, 0.02], [0.13, 0.11, 0.08]]), wood: r.pick([[0.72, 0.7, 0.66], [0.8, 0.79, 0.77], [0.3, 0.2, 0.13]]) };
  for (let f = 0; f < n; f++) for (const c of cellsFor(f, n, W, D, a, e, r)) house.rooms.push({ id: house.rooms.length, f, ...c, type: c.kind === 'hall' ? 'hall' : '' });
  name(house.rooms, n, r);
  for (const q of house.rooms) { finish(q, r, house); q.y = q.f * FH; q.h = H; q.in = { x0: q.x0 + (q.x0 > 0 ? T / 2 : 0), x1: q.x1 - (q.x1 < W ? T / 2 : 0), z0: q.z0 + (q.z0 > 0 ? T / 2 : 0), z1: q.z1 - (q.z1 < D ? T / 2 : 0) }; q.doors = []; q.windows = []; q.lampIds = []; }
  // Walls between neighbours and to the outside.
  const eps = 1e-6;
  for (let f = 0; f < n; f++) {
    const L = house.rooms.filter((q) => q.f === f);
    for (const p of L) for (const q of L) {
      if (Math.abs(p.x1 - q.x0) < eps && p.x1 < W - eps) { const s0 = Math.max(p.z0, q.z0), s1 = Math.min(p.z1, q.z1); if (s1 - s0 > 0.05) house.walls.push({ axis: 'x', at: p.x1, s0, s1, f, a: p.id, b: q.id, holes: [] }); }
      if (Math.abs(p.z1 - q.z0) < eps && p.z1 < D - eps) { const s0 = Math.max(p.x0, q.x0), s1 = Math.min(p.x1, q.x1); if (s1 - s0 > 0.05) house.walls.push({ axis: 'z', at: p.z1, s0, s1, f, a: p.id, b: q.id, holes: [] }); }
    }
    for (const p of L) {
      if (p.x0 < eps) house.walls.push({ axis: 'x', at: 0, s0: p.z0, s1: p.z1, f, a: -1, b: p.id, ext: true, party: true, holes: [] });
      if (p.x1 > W - eps) house.walls.push({ axis: 'x', at: W, s0: p.z0, s1: p.z1, f, a: p.id, b: -1, ext: true, party: true, holes: [] });
      if (p.z0 < eps) house.walls.push({ axis: 'z', at: 0, s0: p.x0, s1: p.x1, f, a: -1, b: p.id, ext: true, holes: [] });
      if (p.z1 > D - eps) house.walls.push({ axis: 'z', at: D, s0: p.x0, s1: p.x1, f, a: p.id, b: -1, ext: true, holes: [] });
    }
  }
  // Doors: every room meets the landing if it can, otherwise a neighbour; some rooms get a second way in.
  const linked = new Set(), hallOf = (f) => house.rooms.find((q) => q.f === f && q.type === 'hall').id;
  const addDoor = (w, kind) => {
    const m = 0.14 + T / 2, arch = kind === 'arch', len = w.s1 - w.s0 - 2 * m, dw = arch ? Math.min(1.5, len) : kind === 'front' ? 0.94 : DW; if (len < dw - 1e-6) return null;
    const lo = w.s0 + m, hi = w.s1 - m - dw; let s = kind === 'front' ? r.range(lo + (hi - lo) * 0.4, hi) : arch ? (lo + hi) / 2 : r.chance(0.7) ? (r.chance(0.5) ? lo : hi) : r.range(lo, hi);
    if (w.holes.some((h) => s < h.s1 + 0.2 && s + dw > h.s0 - 0.2)) return null;
    const y0 = w.f * FH, d = { id: house.doors.length, kind, axis: w.axis, at: w.at, s0: s, s1: s + dw, y0, y1: y0 + (arch ? 2.2 : kind === 'front' ? 2.1 : DH), f: w.f, a: w.a, b: w.b, ext: !!w.ext, hinge: r.chance(0.5) ? 0 : 1, into: 0, open: 0 };
    d.into = d.a === -1 ? 1 : d.b === -1 ? -1 : house.rooms[d.a].type === 'hall' ? 1 : house.rooms[d.b].type === 'hall' ? -1 : r.chance(0.5) ? 1 : -1; // swings into the room, away from the landing
    if (kind === 'door') { const v = r(); d.open = v < 0.62 ? 0 : v < 0.85 ? r.range(0.12, 0.45) : r.range(1.3, 1.6); }
    house.doors.push(d); w.holes.push({ s0: d.s0, s1: d.s1, y0: d.y0, y1: d.y1, door: d.id }); if (d.a >= 0) house.rooms[d.a].doors.push(d.id); if (d.b >= 0) house.rooms[d.b].doors.push(d.id); return d;
  };
  for (let f = 0; f < n; f++) {
    const hall = hallOf(f), W2 = house.walls.filter((w) => w.f === f && !w.ext); linked.add(hall);
    for (const w of r.shuffle([...W2])) { const o = w.a === hall ? w.b : w.b === hall ? w.a : -1; if (o >= 0 && !linked.has(o) && w.s1 - w.s0 >= 1.3 && addDoor(w, house.rooms[o].type === 'living' && f === 0 && r.chance(0.15) ? 'arch' : 'door')) linked.add(o); }
    for (let t = 0; t < 4; t++) for (const w of W2) if (linked.has(w.a) !== linked.has(w.b) && w.s1 - w.s0 >= 1.3 && addDoor(w, 'door')) { linked.add(w.a); linked.add(w.b); }
    for (const w of W2) { const A = house.rooms[w.a], B = house.rooms[w.b]; if (A.type === 'hall' || B.type === 'hall' || w.holes.length || w.s1 - w.s0 < 2) continue; const wet = [A, B].some((q) => ['bathroom', 'wc'].includes(q.type)); if (r.chance(f === 0 ? 0.6 : wet ? 0.3 : 0.25)) addDoor(w, f === 0 && !wet && r.chance(0.5) ? 'arch' : 'door'); }
  }
  if (house.rooms.some((q) => !linked.has(q.id))) return plan(seed + 1000003, opt);
  // The front door and the windows.
  const fw = house.walls.find((w) => w.f === 0 && w.axis === 'z' && w.at === 0 && w.b === hallOf(0)); house.front = addDoor(fw, 'front').id;
  for (const w of house.walls) {
    if (!w.ext || w.party) continue; const q = house.rooms[w.a < 0 ? w.b : w.a], len = w.s1 - w.s0, small = ['wc', 'bathroom', 'utility', 'storage'].includes(q.type) || q.type === 'hall', ww = small ? 0.62 : r.range(0.95, 1.2), k = w.f === 0 && w.b === hallOf(0) && w.at === 0 ? 0 : small ? 1 : len > 4.6 ? 2 : 1;
    for (let i = 0; i < k; i++) {
      const c = w.s0 + (len * (i + 1)) / (k + 1), y0 = w.f * FH + (small ? 1.25 : 0.82), y1 = w.f * FH + 2.2; if (len < ww + 0.5 || w.holes.some((h) => c - ww / 2 < h.s1 + 0.25 && c + ww / 2 > h.s0 - 0.25)) continue;
      const v = r(), win = { id: house.windows.length, axis: w.axis, at: w.at, s0: c - ww / 2, s1: c + ww / 2, y0, y1, f: w.f, room: q.id, a: w.a, b: w.b, drape: small ? (v < 0.5 ? 'frost' : 'blind') : v < 0.45 ? 'open' : v < 0.7 ? 'blind' : 'shut', slats: r.range(0.35, 1) };
      house.windows.push(win); q.windows.push(win.id); w.holes.push({ s0: win.s0, s1: win.s1, y0, y1, window: win.id });
    }
  }
  for (let f = 1; f < n; f++) house.wells.push({ f, x0: 0, x1: STAIR_W, z0: a + 0.02, z1: a + RUN });
  settle(house); furnish(house, r); populate(house, r, opt); mood(house, opt.mood);
  if (mir) mirror(house);
  return house;
}

// Hangs each door so that, open, it doesn't stand in another doorway of the same room.
function settle(h) {
  const leaf = (d, hinge, into) => { const x = hinge ? d.s1 : d.s0, L = []; for (let i = 0; i <= 8; i++) { const k = (i / 8) * (d.s1 - d.s0); L.push(d.axis === 'x' ? [d.at + into * k, x] : [x, d.at + into * k]); } return L; }, way = (d) => { const L = []; for (let i = 0; i <= 8; i++) { const s = d.s0 + 0.1 + (i / 8) * (d.s1 - d.s0 - 0.2); L.push(d.axis === 'x' ? [d.at, s] : [s, d.at]); } return L; };
  for (let t = 0; t < 2; t++) for (const d of h.doors) {
    if (d.kind === 'arch') continue; const free = d.kind === 'door' && h.rooms[d.a].type !== 'hall' && h.rooms[d.b].type !== 'hall'; let best = null;
    for (const into of free ? [d.into, -d.into] : [d.into]) for (const hinge of [d.hinge, 1 - d.hinge]) { const L = leaf(d, hinge, into), room = into > 0 ? d.b : d.a; const q = h.rooms[room].in, side = d.axis === 'x' ? [q.z0, q.z1] : [q.x0, q.x1], e = hinge ? side[1] - d.s1 : d.s0 - side[0]; let c = Math.max(0, 0.62 - ((d.axis === 'x' ? q.x1 - q.x0 : q.z1 - q.z0) - (d.s1 - d.s0))) * 4 + (into !== d.into ? 0.05 : 0) + (hinge !== d.hinge ? 0.01 : 0) + Math.min(Math.max(e, 0), 1.5) * 0.4; // open doors rest near the side wall
      for (const o of h.doors) { if (o === d || o.f !== d.f || (o.a !== room && o.b !== room)) continue; let m = 9; for (const [a, b] of L) for (const [x, z] of way(o)) m = Math.min(m, Math.hypot(a - x, b - z)); c += Math.max(0, 0.62 - m) * 3; if (o.kind !== 'arch' && (o.into > 0 ? o.b : o.a) === room) { m = 9; for (const [a, b] of L) for (const [x, z] of leaf(o, o.hinge, o.into)) m = Math.min(m, Math.hypot(a - x, b - z)); c += Math.max(0, 0.3 - m); } } if (!best || c < best.c - 1e-6) best = { c, hinge, into }; }
    d.hinge = best.hinge; d.into = best.into;
  }
}
function mirror(h) {
  const W = h.W, fx = (o) => { const t = o.x0; o.x0 = W - o.x1; o.x1 = W - t; }, line = (w) => { if (w.axis === 'x') { w.at = W - w.at; [w.a, w.b] = [w.b, w.a]; } else { const t = w.s0; w.s0 = W - w.s1; w.s1 = W - t; } };
  fx(h.stair); for (const q of h.rooms) { fx(q); fx(q.in); } for (const w of h.wells) fx(w);
  for (const w of h.walls) { const z = w.axis === 'z'; line(w); if (z) for (const o of w.holes) { const t = o.s0; o.s0 = W - o.s1; o.s1 = W - t; } }
  for (const d of h.doors) { line(d); if (d.axis === 'z') d.hinge = 1 - d.hinge; else d.into = -d.into; } for (const w of h.windows) line(w);
  for (const i of h.items) { i.x = W - i.x; i.r = -i.r; fx(i.foot); for (const b of i.boxes) { const t = b[0]; b[0] = W - b[3]; b[3] = W - t; } }
  for (const l of h.lamps) l.x = W - l.x; for (const p of h.people) { p.x = W - p.x; p.yaw = -p.yaw; }
}
