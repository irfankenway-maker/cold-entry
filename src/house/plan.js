// Plans a home from a seed: a terraced townhouse here, or one of the homes in places.js. No drawing here, so it can be tested thousands of times in node.
import { rng } from '../rng.js';
import { furnish } from './furnish.js';
import { populate } from './people.js';
import { T, EXT, H, FH, RISERS, GOING, RUN, STAIR_W, SW, DW, DH } from './size.js';
import { daylight } from './hours.js';
import { MAKE, PLACES, isFlat, placeOf } from './places.js';
import { LANDS, YARDS } from './world.js';
import { dress } from './dress.js'; import { course, targets } from './drill.js';
import { backDoor, reserve, ways } from './ways.js'; import { TALL, panes } from './public.js'; import { isCivic, panesCivic } from './civic.js';
export { T, EXT, H, FH, RISERS, GOING, RUN, STAIR_W, SW };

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

// Walls between neighbours and to the outside.
function build(house) {
  const eps = 1e-6, { n, W, D, sides } = house;
  for (let f = 0; f < n; f++) {
    const L = house.rooms.filter((q) => q.f === f);
    for (const p of L) for (const q of L) {
      if (Math.abs(p.x1 - q.x0) < eps && p.x1 < W - eps) { const s0 = Math.max(p.z0, q.z0), s1 = Math.min(p.z1, q.z1); if (s1 - s0 > 0.05) house.walls.push({ axis: 'x', at: p.x1, s0, s1, f, a: p.id, b: q.id, holes: [] }); }
      if (Math.abs(p.z1 - q.z0) < eps && p.z1 < D - eps) { const s0 = Math.max(p.x0, q.x0), s1 = Math.min(p.x1, q.x1); if (s1 - s0 > 0.05) house.walls.push({ axis: 'z', at: p.z1, s0, s1, f, a: p.id, b: q.id, holes: [] }); }
    }
    for (const p of L) {
      if (p.x0 < eps) house.walls.push({ axis: 'x', at: 0, s0: p.z0, s1: p.z1, f, a: -1, b: p.id, ext: true, party: sides.x0 === 'party', holes: [] });
      if (p.x1 > W - eps) house.walls.push({ axis: 'x', at: W, s0: p.z0, s1: p.z1, f, a: p.id, b: -1, ext: true, party: sides.x1 === 'party', holes: [] });
      if (p.z0 < eps) house.walls.push({ axis: 'z', at: 0, s0: p.x0, s1: p.x1, f, a: -1, b: p.id, ext: true, holes: [] });
      if (p.z1 > D - eps) house.walls.push({ axis: 'z', at: D, s0: p.x0, s1: p.x1, f, a: p.id, b: -1, ext: true, holes: [] });
    }
  }
}
// Cuts a door into a wall: a door, an open arch, a wide opening or the front door. at: the part of the wall it may be in.
function joiner(house, r) {
  return (w, kind, at) => {
    const full = kind === 'open', m = (full ? 0.05 : 0.14) + T / 2, wide = full || kind === 'wide', arch = wide || kind === 'arch', s0 = Math.max(w.s0, at?.[0] ?? -99), s1 = Math.min(w.s1, at?.[1] ?? 99), len = s1 - s0 - 2 * m, dw = wide ? len : arch ? Math.min(1.5, len) : kind === 'front' ? 0.94 : DW; if (len < dw - 1e-6) return null;
    const lo = s0 + m, hi = s1 - m - dw; let s = kind === 'front' ? r.range(lo + (hi - lo) * 0.4, hi) : arch ? (lo + hi) / 2 : r.chance(0.7) ? (r.chance(0.5) ? lo : hi) : r.range(lo, hi);
    if (w.holes.some((h) => s < h.s1 + 0.2 && s + dw > h.s0 - 0.2)) return null;
    const y0 = w.f * FH, d = { id: house.doors.length, kind: wide ? 'arch' : kind, axis: w.axis, at: w.at, s0: s, s1: s + dw, y0, y1: y0 + (full ? 2.45 : wide ? 2.34 : arch ? 2.2 : kind === 'front' ? 2.1 : DH), f: w.f, a: w.a, b: w.b, ext: !!w.ext, hinge: r.chance(0.5) ? 0 : 1, into: 0, open: 0 };
    d.into = d.a === -1 ? 1 : d.b === -1 ? -1 : house.rooms[d.a].type === 'hall' ? 1 : house.rooms[d.b].type === 'hall' ? -1 : r.chance(0.5) ? 1 : -1; // swings into the room, away from the landing
    if (kind === 'door') { const v = r(); d.open = v < 0.62 ? 0 : v < 0.85 ? r.range(0.12, 0.45) : r.range(1.3, 1.6); }
    house.doors.push(d); w.holes.push({ s0: d.s0, s1: d.s1, y0: d.y0, y1: d.y1, door: d.id }); if (d.a >= 0) house.rooms[d.a].doors.push(d.id); if (d.b >= 0) house.rooms[d.b].doors.push(d.id); return d;
  };
}
// How many floors a seed gives, without planning the whole house.
export const floorsOf = (seed) => { const r = rng(seed * 7919 + 13); r.range(5.4, 6.8); r.range(9.2, 12.4); return r.chance(0.7) ? 3 : 2; };
// The night it is: most asleep, everyone awake, or no power at all. Only lamps change here; people are placed in people.js.
function mood(h, m) { h.mood = m || 'normal'; if (!m || m === 'normal') return; const r = rng(h.seed * 31 + 7); for (const l of h.lamps) if (m === 'dark') l.on = false; else if (m === 'asleep') l.on = l.on && r.chance(l.tv ? 0.5 : 0.3); else if (!l.on && !l.tv) l.on = r.chance(l.main ? 0.45 : 0.3); }
export function plan(seed, opt = {}) {
  const kind = opt.place || placeOf(seed); if (kind !== 'town') return local(kind, seed, opt); const r = rng(seed * 7919 + 13);
  const W = r.range(5.4, 6.8), D = r.range(9.2, 12.4), n = opt.floors || (r.chance(0.7) ? 3 : 2), a = r.range(1.75, 3.9), e = a + RUN + 1.05, mir = r.chance(0.5);
  const house = { seed, place: 'town', gy: -0.35, sides: { x0: 'party', x1: 'party' }, W, D, n, mir, H, FH, T, EXT, stair: { left: true, x0: 0, x1: STAIR_W, a, run: RUN, risers: RISERS, rise: FH / RISERS, going: GOING }, rooms: [], walls: [], doors: [], windows: [], items: [], lamps: [], people: [], wells: [] };
  house.hallMat = { wall: r.pick(['plaster', 'plaster', 'paper_a', 'paper_b']), tint: r.pick(WALLS), floor: r.pick(['tile_c', 'planks', 'parquet']), ftint: r.pick([[0.45, 0.2, 0.18], [0.25, 0.3, 0.38], [0.3, 0.34, 0.28], [0.42, 0.38, 0.33]]) };
  house.facade = { brick: r.pick(['brick_a', 'brick_b', 'brick_c', 'stucco']), door: r.pick([[0.05, 0.09, 0.07], [0.12, 0.02, 0.02], [0.03, 0.04, 0.09], [0.02, 0.02, 0.02], [0.13, 0.11, 0.08]]), wood: r.pick([[0.72, 0.7, 0.66], [0.8, 0.79, 0.77], [0.3, 0.2, 0.13]]) };
  for (let f = 0; f < n; f++) for (const c of cellsFor(f, n, W, D, a, e, r)) house.rooms.push({ id: house.rooms.length, f, ...c, type: c.kind === 'hall' ? 'hall' : '', st: c.kind === 'hall' ? 1 : 0 });
  name(house.rooms, n, r);
  for (const q of house.rooms) { finish(q, r, house); q.y = q.f * FH; q.h = H; q.in = { x0: q.x0 + (q.x0 > 0 ? T / 2 : 0), x1: q.x1 - (q.x1 < W ? T / 2 : 0), z0: q.z0 + (q.z0 > 0 ? T / 2 : 0), z1: q.z1 - (q.z1 < D ? T / 2 : 0) }; q.doors = []; q.windows = []; q.lampIds = []; }
  build(house); const addDoor = joiner(house, r);
  // Doors: every room meets the landing if it can, otherwise a neighbour; some rooms get a second way in.
  const linked = new Set(), hallOf = (f) => house.rooms.find((q) => q.f === f && q.type === 'hall').id;
  for (let f = 0; f < n; f++) {
    const hall = hallOf(f), W2 = house.walls.filter((w) => w.f === f && !w.ext); linked.add(hall);
    for (const w of r.shuffle([...W2])) { const o = w.a === hall ? w.b : w.b === hall ? w.a : -1; if (o >= 0 && !linked.has(o) && w.s1 - w.s0 >= 1.3 && addDoor(w, house.rooms[o].type === 'living' && f === 0 && r.chance(0.15) ? 'arch' : 'door')) linked.add(o); }
    for (let t = 0; t < 4; t++) for (const w of W2) if (linked.has(w.a) !== linked.has(w.b) && w.s1 - w.s0 >= 1.3 && addDoor(w, 'door')) { linked.add(w.a); linked.add(w.b); }
    for (const w of W2) { const A = house.rooms[w.a], B = house.rooms[w.b]; if (A.type === 'hall' || B.type === 'hall' || w.holes.length || w.s1 - w.s0 < 2) continue; const wet = [A, B].some((q) => ['bathroom', 'wc'].includes(q.type)); if (r.chance(f === 0 ? 0.6 : wet ? 0.3 : 0.25)) addDoor(w, f === 0 && !wet && r.chance(0.5) ? 'arch' : 'door'); }
  }
  if (house.rooms.some((q) => !linked.has(q.id))) return plan(seed + 1000003, { ...opt, place: 'town' });
  // The front door and the windows.
  const fw = house.walls.find((w) => w.f === 0 && w.axis === 'z' && w.at === 0 && w.b === hallOf(0)); house.front = addDoor(fw, 'front').id; backDoor(house);
  for (const w of house.walls) {
    if (!w.ext || w.party) continue; const q = house.rooms[w.a < 0 ? w.b : w.a], len = w.s1 - w.s0, small = ['wc', 'bathroom', 'utility', 'storage'].includes(q.type) || q.type === 'hall', ww = small ? 0.62 : r.range(0.95, 1.2), k = w.f === 0 && w.b === hallOf(0) && w.at === 0 ? 0 : small ? 1 : len > 4.6 ? 2 : 1;
    for (let i = 0; i < k; i++) {
      let c = w.s0 + (len * (i + 1)) / (k + 1); const B = w.f === 0 && w.at === D && house.doors[house.back]; if (B && w.s0 <= B.s0 && w.s1 >= B.s1) for (const t of [0, -0.25, 0.25, -0.5, 0.5, -0.8, 0.8, -1.1, 1.1, -1.5, 1.5]) { const x = c + t; if (x - ww / 2 > w.s0 + 0.2 && x + ww / 2 < w.s1 - 0.2 && !w.holes.some((o) => x - ww / 2 < o.s1 + 0.25 && x + ww / 2 > o.s0 - 0.25)) { c = x; break; } }
      const y0 = w.f * FH + (small ? 1.25 : 0.82), y1 = w.f * FH + 2.2; if (len < ww + 0.5 || w.holes.some((h) => c - ww / 2 < h.s1 + 0.25 && c + ww / 2 > h.s0 - 0.25)) continue;
      const v = r(), win = { id: house.windows.length, axis: w.axis, at: w.at, s0: c - ww / 2, s1: c + ww / 2, y0, y1, f: w.f, room: q.id, a: w.a, b: w.b, drape: small ? (v < 0.5 ? 'frost' : 'blind') : v < 0.45 ? 'open' : v < 0.7 ? 'blind' : 'shut', slats: r.range(0.35, 1) };
      house.windows.push(win); q.windows.push(win.id); w.holes.push({ s0: win.s0, s1: win.s1, y0, y1, window: win.id });
    }
  }
  for (let f = 1; f < n; f++) house.wells.push({ f, x0: 0, x1: STAIR_W, z0: a + 0.02, z1: a + RUN });
  settle(house); reserve(house); furnish(house, r); ways(house); populate(house, r, opt); mood(house, opt.mood); daylight(house, opt.time, opt.sky);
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
  fx(h.stair); h.stair.left = !h.stair.left; h.sides = { x0: h.sides.x1, x1: h.sides.x0 }; for (const f of h.fans || []) f.x = W - f.x; for (const q of h.rooms) { fx(q); fx(q.in); } for (const w of h.wells) fx(w);
  for (const w of h.walls) { const z = w.axis === 'z'; line(w); if (z) for (const o of w.holes) { const t = o.s0; o.s0 = W - o.s1; o.s1 = W - t; } }
  for (const d of h.doors) { line(d); if (d.axis === 'z') d.hinge = 1 - d.hinge; else d.into = -d.into; } for (const w of h.windows) line(w); for (const w of h.spots) line(w);
  for (const i of h.items) { i.x = W - i.x; i.r = -i.r; fx(i.foot); for (const b of i.boxes) { const t = b[0]; b[0] = W - b[3]; b[3] = W - t; } }
  for (const l of h.lamps) l.x = W - l.x; for (const p of h.people) { p.x = W - p.x; p.yaw = -p.yaw; }
}
// ---- Homes in Singapore, and everywhere else in places.js
const TILES = ['tile_a', 'tile_c', 'terrazzo', 'pavement', 'pavement'], WHITES = [[0.8, 0.79, 0.75], [0.76, 0.77, 0.74], [0.8, 0.76, 0.68], [0.72, 0.76, 0.76]], ACCENT = [[0.56, 0.68, 0.6], [0.62, 0.7, 0.76], [0.76, 0.62, 0.52], [0.74, 0.7, 0.5], [0.66, 0.6, 0.68]];
function local(kind, seed, opt, turn = 0) {
  const land = LANDS[kind], r = rng(seed * 7919 + 13 + turn * 104711), p = MAKE[kind](r, seed), { W, D, n } = p, mir = r.chance(0.5), flat = isFlat(kind), S = p.st || { x: -50, a: -50 }, q0 = S.x > 0 ? S.x + T / 2 : S.x;
  const h = { seed, place: kind, sg: true, flat, big: !!p.big, gy: flat ? -0.02 : -0.15, storey: flat ? (land ? r.int(1, 5) : r.int(3, 14)) : 0, sides: p.sides || { x0: 'party', x1: 'party' }, W, D, n, mir, H, FH, T, EXT, stair: { left: true, x0: q0, x1: q0 + STAIR_W, a: S.a, run: RUN, risers: RISERS, rise: FH / RISERS, going: GOING }, rooms: [], walls: [], doors: [], windows: [], items: [], lamps: [], people: [], wells: [], fans: [] };
  h.look = { floor: r.pick(TILES), ftint: [0.6, 0.58, 0.54], bed: r.pick(['parquet', 'parquet', 'laminate', 'planks', 'tile_a']), wall: r.pick(WHITES), wet: r.pick(['tile_a', 'tile_b', 'terrazzo', 'tile_a']), frame: r.pick([[0.8, 0.8, 0.78], [0.12, 0.1, 0.085], [0.05, 0.05, 0.052], [0.5, 0.51, 0.52]]), leaf: r.pick(['wood', 'wood', 'white', 'dark']), grille: r.pick([0, 1, 2, 1]), stair: r.pick(['wood', 'stone']), cool: r.chance(0.45) }; if (PLACES[kind].group === 'bto') h.look.floor = 'pavement'; h.hallMat = { wall: 'stucco', tint: h.look.wall, floor: h.look.floor, ftint: h.look.ftint };
  h.facade = { brick: 'stucco', paint: r.pick([[0.78, 0.77, 0.72], [0.74, 0.7, 0.6], [0.66, 0.72, 0.7], [0.76, 0.74, 0.74]]), band: r.pick([[0.55, 0.2, 0.14], [0.14, 0.34, 0.42], [0.72, 0.42, 0.12], [0.2, 0.36, 0.24], [0.4, 0.42, 0.46]]), door: r.pick([[0.16, 0.08, 0.04], [0.24, 0.13, 0.07], [0.1, 0.05, 0.03], [0.32, 0.2, 0.11]]), gate: r.int(0, 2) };
  if (land) { h.land = land; h.yard = YARDS[kind]; h.sg = land !== 'us' && land !== 'uk'; if (land === 'public') { h.H = p.H || TALL; h.FH = h.H + FH - H; } if (!h.sg && !flat) h.gy = -0.35; }
  const id = {}; for (const [k, [type, f, x0, z0, x1, z1, o = {}]] of Object.entries(p.R)) { id[k] = h.rooms.length; h.rooms.push({ id: id[k], f, x0, x1, z0, z1, kind: 'main', type, st: 0, ...o }); } for (const q of h.rooms) if (q.of) q.of = id[q.of]; else delete q.of;
  for (const q of h.rooms) { const L = h.look, wet = ['bathroom', 'wc'].includes(q.type), cook = ['kitchen', 'utility'].includes(q.type), bed = q.type.startsWith('bedroom') || q.type === 'study'; q.mat = { wall: wet || (cook && r.chance(0.7)) ? 'tile_w' : 'stucco', tint: wet || cook ? [0.8, 0.82, 0.8] : bed && r.chance(0.4) ? r.pick(ACCENT) : L.wall, floor: wet || q.type === 'utility' ? L.wet : q.shelter ? 'tile_c' : bed || (q.f > 0 && q.type !== 'kitchen') ? L.bed : L.floor, ftint: L.ftint }; q.y = q.f * FH; q.h = h.H; q.in = { x0: q.x0 + (q.x0 > 1e-6 ? T / 2 : 0), x1: q.x1 - (q.x1 < W - 1e-6 ? T / 2 : 0), z0: q.z0 + (q.z0 > 1e-6 ? T / 2 : 0), z1: q.z1 - (q.z1 < D - 1e-6 ? T / 2 : 0) }; q.doors = []; q.windows = []; q.lampIds = []; }
  if (land) dress(h, r, (q) => finish(q, r, h)); build(h); const add = joiner(h, r), again = () => local(kind, seed, opt, turn + 1); for (const w of h.walls) if ((w.a >= 0 && h.rooms[w.a].shelter) || (w.b >= 0 && h.rooms[w.b].shelter)) w.thick = 1;
  for (const [a, b, k, at] of p.way) { const w = h.walls.find((v) => (v.a === id[a] && v.b === id[b]) || (v.a === id[b] && v.b === id[a])), d = w && add(w, k, at); if (!d) return again(); if (w.thick || id.cold !== undefined && (a === 'cold' || b === 'cold')) d.steel = 1; }
  const fw = h.walls.find((w) => w.f === 0 && w.axis === 'z' && w.at === 0 && w.b === id[p.front]); h.front = add(fw, 'front', p.at).id; backDoor(h);
  for (const w of h.walls) if (w.ext && !w.party) view(h, w, r);
  for (let f = 1; f < n; f++) h.wells.push({ f, x0: h.stair.x0, x1: h.stair.x1, z0: S.a + 0.02, z1: S.a + RUN });
  settle(h); reserve(h); furnish(h, r); if (land === 'drill') return practice(h, mir); if (land && !(land === 'public' ? [...(p.R.kitchen ? ['range'] : []), 'toilet'] : ['stove', 'toilet']).every((k) => h.items.some((i) => i.k === k))) return again(); ways(h); populate(h, r, { ...opt, big: p.big, few: (p.more || 0) + ({ flat3: -1, flat5: 1, maison: 1, terrace: 1, semi: 1, bungalow: 1, trailer: -1, ranch: 1, suburb: 1, restaurant: 1 }[kind] || 0) }); mood(h, opt.mood); daylight(h, opt.time, opt.sky); if (mir) mirror(h); return h;
}
// The shooting house: nobody in it, every lamp on or none at all, and printed targets instead of people.
function practice(h, mir) { const C = course(h.seed); if (C.hall) mir = false; ways(h); for (const l of h.lamps) l.on = !C.dark && !!l.main; h.mood = C.dark ? 'dark' : 'normal'; daylight(h, C.time); for (const l of h.lamps) l.on = !C.dark && !!l.main; if (mir) mirror(h); return targets(h); }
// Windows in America, Britain and the slums: sash windows one or two to a wall, or small holes with bars. Returns true when it has dealt with the wall.
function glass(h, w, q, r) {
  if (h.land === 'public') return isCivic(h.place) ? panesCivic(h, w, q, r) : panes(h, w, q, r);
  if (h.land === 'drill' && h.rooms[0].type === 'lanes') return true; if (h.land === 'drill') { const len = w.s1 - w.s0, ww = 0.9; if (len > 2.2 && q.type !== 'hall' && !w.holes.length && r.chance(0.55)) { const c = r.range(w.s0 + 0.9, w.s1 - 0.9), y0 = w.f * h.FH + 1.65, win = { id: h.windows.length, axis: w.axis, at: w.at, s0: c - ww / 2, s1: c + ww / 2, y0, y1: y0 + 0.55, f: w.f, room: q.id, a: w.a, b: w.b, drape: 'open', slats: 1 }; h.windows.push(win); q.windows.push(win.id); w.holes.push({ s0: win.s0, s1: win.s1, y0, y1: win.y1, window: win.id }); } return true; }
  if (h.flat && w.at === 0 && w.axis === 'z' && w.f === 0) return false; const slum = h.land === 'slum', wet = ['bathroom', 'wc'].includes(q.type), small = wet || ['utility', 'garage', 'hall'].includes(q.type), len = w.s1 - w.s0, ww = slum ? (wet ? 0.45 : r.range(0.6, 0.95)) : small ? 0.62 : r.range(0.9, 1.15); if (slum && r.chance(w.at === 0 && w.axis === 'z' ? 0.15 : 0.35)) return true;
  const y0 = w.f * h.FH + (wet ? 1.45 : small ? 1.25 : slum ? 1.02 : 0.82), y1 = w.f * h.FH + (slum ? (wet ? 1.95 : 1.95) : 2.2), k = !small && !slum && len > 4.4 ? 2 : 1;
  for (let i = 0; i < k; i++) { let c = w.s0 + (len * (i + 1)) / (k + 1), ok = false; for (const t of [0, -0.7, 0.7, -1.2, 1.2, -1.7, 1.7]) { const x = c + t; if (x - ww / 2 > w.s0 + 0.25 && x + ww / 2 < w.s1 - 0.25 && !w.holes.some((o) => x - ww / 2 < o.s1 + 0.3 && x + ww / 2 > o.s0 - 0.3)) { c = x; ok = true; break; } } if (!ok) continue;
    const v = r(), drape = wet ? 'frost' : slum ? (v < 0.6 ? 'open' : 'shut') : small ? (v < 0.5 ? 'blind' : 'open') : v < 0.4 ? 'open' : v < 0.7 ? 'blind' : 'shut', win = { id: h.windows.length, axis: w.axis, at: w.at, s0: c - ww / 2, s1: c + ww / 2, y0, y1, f: w.f, room: q.id, a: w.a, b: w.b, drape, slats: r.range(0.35, 1) }; h.windows.push(win); q.windows.push(win.id); w.holes.push({ s0: win.s0, s1: win.s1, y0, y1, window: win.id }); }
  return true;
}
// One window in the widest free part of an outside wall. Flats look onto the corridor in front, so those are smaller and mostly covered.
function view(h, w, r) {
  const q = h.rooms[w.a < 0 ? w.b : w.a]; if (q.shelter || (q.type === 'storage') || (q.type === 'garage' && w.at === 0) || (h.land && glass(h, w, q, r))) return; const cor = h.flat && w.at === 0 && w.axis === 'z' && w.f === 0, wet = ['bathroom', 'wc'].includes(q.type), H1 = [...w.holes].sort((a, b) => a.s0 - b.s0); let a = w.s0, best = [0, 0]; for (const o of [...H1.map((k) => [k.s0, k.s1]), [w.s1, w.s1]]) { if (o[0] - a > best[1] - best[0]) best = [a, o[0]]; a = o[1]; }
  const [y0, y1, most] = wet ? [1.55, 2.2, 0.65] : q.type === 'utility' ? [1.05, 2.25, 1.3] : q.type === 'kitchen' ? [1.12, 2.2, 1.5] : cor ? [1.05, 2.2, 1.5] : q.type === 'living' || q.type === 'dining' ? [0.72, 2.3, 2.5] : q.type === 'hall' ? [0.95, 2.2, 0.9] : [h.look.grille ? 0.86 : 0.7, 2.25, 1.9], ww = Math.min(most, best[1] - best[0] - 0.56); if (ww < 0.5) return;
  const c = (best[0] + best[1]) / 2, v = r(), drape = wet ? 'frost' : ['utility', 'kitchen', 'hall'].includes(q.type) ? (cor ? 'frost' : v < 0.7 ? 'open' : 'blind') : cor ? (v < 0.55 ? 'shut' : 'blind') : v < 0.42 ? 'open' : v < 0.62 ? 'blind' : 'shut';
  const win = { id: h.windows.length, axis: w.axis, at: w.at, s0: c - ww / 2, s1: c + ww / 2, y0: w.f * FH + y0, y1: w.f * FH + y1, f: w.f, room: q.id, a: w.a, b: w.b, drape, slats: cor ? 1 : r.range(0.35, 1) }; h.windows.push(win); q.windows.push(win.id); w.holes.push({ s0: win.s0, s1: win.s1, y0: win.y0, y1: win.y1, window: win.id });
}
