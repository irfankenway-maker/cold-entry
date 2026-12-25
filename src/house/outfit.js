// What stands in the rooms of a public place, and their lamps: rows of tables, booths, a bar, shelves in lanes, a kitchen of steel. m is a Room (furnish.js). No drawing here.
import { CATALOG } from './catalog.js';
const PI = Math.PI, H = PI / 2;
// One set of things that belong together: all of it fits and people still get past, or none of it stands there.
function set(m, L) { const out = []; for (const [k, x, z, rot, must = 1] of L) { const c = CATALOG[k], s = Math.abs(Math.sin(rot)) > 0.5, w = s ? c.d : c.w, d = s ? c.w : c.d, f = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; if (!m.free(f)) { if (!must) continue; for (const o of out) m.drop(o); return null; } out.push(m.add(k, x, z, rot)); } if (m.passable()) return out; for (const o of out) m.drop(o); return null; }
// Places along a wall: s runs along it, d is how far from it. Turns things so that they look into the room.
const along = (m, side) => { const i = m.i, z = side[0] === 'z', lo = z ? i.x0 : i.z0, hi = z ? i.x1 : i.z1, at = (s, d) => (side === 'z0' ? [s, i.z0 + d] : side === 'z1' ? [s, i.z1 - d] : side === 'x0' ? [i.x0 + d, s] : [i.x1 - d, s]), face = { z0: 0, z1: PI, x0: H, x1: -H }[side]; return { lo, hi, at, face, up: z ? H : 0, down: z ? -H : PI, flat: z ? 0 : H }; };
const near = (m, side, s, w, deep) => { const A = along(m, side), [x0, z0] = A.at(s - w / 2, 0), [x1, z1] = A.at(s + w / 2, deep); const f = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }; return m.keep.some((k) => f.x0 < k.x1 && f.x1 > k.x0 && f.z0 < k.z1 && f.z1 > k.z0); };
function booths(m, side, most = 9) {
  const A = along(m, side), r = m.r, U = 2.0, n = Math.floor((A.hi - A.lo - 0.1) / U); if (n < 1) return 0; let got = 0; const slack = A.hi - A.lo - n * U, u0 = A.lo + slack * r.range(0.2, 0.8); // from one end to the other, leaving out where a door is
  for (let i = 0; i < n && got < most; i++) { const u = u0 + i * U; if (near(m, side, u + U / 2, U, 1.3)) continue; const S = set(m, [['booth', ...A.at(u + 0.31, 0.63), A.up], ['table_b', ...A.at(u + 1, 0.63), A.flat], ['booth', ...A.at(u + 1.69, 0.63), A.down]]); if (S) { got++; laid(m, S[1]); } } if (got) (m.taken ||= []).push([side, 1.3]); return got;
}
const laid = (m, t) => { const r = m.r; if (!t) return; if (r.chance(0.75)) m.on(t, 'caddy', 0, t.k === 'table_b' ? -0.4 : 0); if (r.chance(0.4)) m.on(t, r.pick(['plates', 'plates', 'cups']), r.range(-0.08, 0.08), t.k === 'table_b' ? 0.22 : 0.2); };
// Tables in rows with ways between them, on both sides of the lane from the front door, and clear of booths and counters.
function tables(m, o = {}) {
  const { r, i } = m, sx = o.sx || r.range(2.2, 2.45), sz = o.sz || r.range(2.0, 2.2), chair = o.chair || r.pick(['dining_chair', 'wood_chair']), T = { x0: i.x0, x1: i.x1, z0: i.z0, z1: i.z1 }; for (const [k, d] of m.taken || []) k[1] === '0' ? (T[k] = Math.max(T[k], i[k] + d)) : (T[k] = Math.min(T[k], i[k] - d)); let n = 0;
  const L = m.lane, bands = L ? [[T.x0, L.x0], [L.x1, T.x1]] : [[T.x0, T.x1]], one = (x, z, room) => { const R = 0.67, sit = [[chair, x + R, z, -H, 0], [chair, x - R, z, H, 0], [chair, x, z + R, PI, 0], [chair, x, z - R, 0, 0]], turn = r.chance(0.5); return (room && r.chance(0.4) && set(m, [['dining_table', x, z, 0], ...[-0.45, 0.45].flatMap((e) => [[chair, x + e, z + 0.8, PI, 0], [chair, x + e, z - 0.8, 0, 0]])])) || (r.chance(0.45) && set(m, [['table_r', x, z, 0], ...sit])) || set(m, [['table_r', x, z, 0], ...(turn ? sit.slice(0, 2) : sit.slice(2))]) || set(m, [['table_r', x, z, 0], ...(turn ? sit.slice(2) : sit.slice(0, 2))]); };
  for (const [a, b] of bands) { const w = b - a, d = T.z1 - T.z0; if (w < 1.3 || d < 1.3) continue; const nx = Math.max(1, Math.round(w / sx)), nz = Math.max(1, Math.round(d / sz)); for (let q = 0; q < nz; q++) for (let p = 0; p < nx; p++) { if (r.chance(o.skip ?? 0.06)) continue; let S = null; for (let t = 0; t < 3 && !S; t++) S = one(a + (w * (p + 0.5)) / nx + r.range(-0.08, 0.08) * (1 + t * 2), T.z0 + (d * (q + 0.5)) / nz + r.range(-0.08, 0.08) * (1 + t * 2), w / nx > 2.3); if (S) { n++; laid(m, S[0]); } } }
  return n;
}
// A counter in front of a wall with room behind it to work, stools on the other side and shelves on the wall.
function counter(m, side, a, b, o = {}) {
  const A = along(m, side), r = m.r, n = Math.floor((b - a) / 1.0); if (n < 2) return null; const u = a + (b - a - n) / 2, deep = o.deep || 1.72, made = []; for (let i = 0; i < n; i++) { const S = set(m, [['bar', ...A.at(u + i + 0.5, deep), A.face]]); if (S) made.push(S[0]); }
  for (const it of made) { if (o.stools !== false) set(m, [['barstool', ...A.at((side[0] === 'z' ? it.x : it.z), deep + 0.66), A.face]]); }
  for (let s = u + 0.65; s < u + n - 0.6; s += 1.24) if (!near(m, side, s, 1.2, 0.5)) { const c = o.back || 'backbar', S = set(m, [[c, ...A.at(s, CATALOG[c].d / 2 + 0.03), A.face]]); if (S) { S[0].side = side; S[0].s = s; } }
  if (made.length) { (m.taken ||= []).push([side, deep + (o.stools === false ? 0.4 : 0.95)]); m.on(made[Math.floor(made.length / 2)], 'till', 0, 0.02); for (const it of made) if (r.chance(0.45)) m.on(it, r.pick(['taps', 'cups', 'plates', 'cakes', 'caddy']), r.range(-0.2, 0.2), 0); if (made.length > 2) m.on(made[0], o.taps ? 'taps' : 'coffee', 0, 0); } return made;
}
const wallTo = (m, type) => { const h = m.h, w = h.walls.find((v) => (v.a === m.q.id && v.b >= 0 && h.rooms[v.b].type === type) || (v.b === m.q.id && v.a >= 0 && h.rooms[v.a].type === type)); return w && { side: w.axis === 'x' ? (Math.abs(w.at - m.i.x0) < 0.2 ? 'x0' : 'x1') : Math.abs(w.at - m.i.z0) < 0.2 ? 'z0' : 'z1', a: w.s0, b: w.s1 }; };
// The lane from the front door into the room stays free.
function lane(m, deep) { const h = m.h, d = h.doors[h.front]; if (d.a !== m.q.id && d.b !== m.q.id) return; const c = (d.s0 + d.s1) / 2; m.lane = { x0: c - 0.62, x1: c + 0.62 }; m.keep.push({ x0: c - 0.62, x1: c + 0.62, z0: m.i.z0 + 0.93, z1: Math.min(m.i.z1 - 0.1, m.i.z0 + deep) }); }
const ROOM = {
  dining(m, w, d) {
    const { q, r, h } = m, eat = h.place === 'restaurant'; lane(m, Math.min(d - 1, 5.5));
    if (q.party) { set(m, [['dining_table', (m.i.x0 + m.i.x1) / 2, (m.i.z0 + m.i.z1) / 2, d > w ? H : 0], ...[-0.45, 0.45].flatMap((e) => [-0.8, 0.8].map((v) => { const x = (m.i.x0 + m.i.x1) / 2, z = (m.i.z0 + m.i.z1) / 2; return d > w ? ['dining_chair', x + v, z + e, v > 0 ? -H : H, 0] : ['dining_chair', x + e, z + v, v > 0 ? PI : 0, 0]; }))]); m.wall('sideboard'); m.wall('plant_a', { at: 'end' }); return; }
    if (q.counter) { const K = wallTo(m, 'kitchen'); if (K) counter(m, K.side, K.a + 0.95, K.b - 0.95, { deep: h.place === 'gas' ? 1.6 : 1.72 }); }
    if (q.bar) { if (q.of !== undefined) { const s = w < d ? (m.i.x0 < 1 ? 'x0' : 'x1') : 'z1', A = along(m, s); counter(m, s, A.lo + 1.0, A.hi - 1.25, { taps: 1, back: 'bottlebar', deep: 1.5 }); m.wall('plant_a', { at: 'end' }); return; } const K = wallTo(m, 'kitchen'); if (K) counter(m, K.side, Math.max(K.a + 1.2, K.b - 5.4), K.b - 0.9, { taps: 1, back: 'bottlebar' }); }
    if (!eat) { for (const s of ['z0', 'x0', 'x1']) booths(m, s, s === 'z0' ? 9 : q.of !== undefined ? 3 : 2); if (q.of !== undefined && h.place === 'diner') { booths(m, 'z1', 2); tables(m, { skip: 0.2 }); } if (h.place === 'diner' && q.counter) { m.wall('jukebox', { at: 'end', front: 0.6 }); m.wall('trash', { at: 'end' }); } return; }
    for (const s of r.shuffle(['x0', 'x1']).slice(0, r.int(0, 1))) booths(m, s, 3); tables(m); if (q.of === undefined) { m.wall('host', { sides: ['z0'], front: 0.5 }); m.wall('plant_a', { at: 'end' }); m.wall('plant_a', { at: 'end' }); m.wall('sideboard'); }
  },
  // Lanes of shelves from the front to the drinks at the back, the till where you can see the door.
  shop(m, w, d) {
    const { r, i, h } = m, D = h.doors[h.front], cx = (D.s0 + D.s1) / 2, s = cx - i.x0 > i.x1 - cx ? 'x0' : 'x1', open = h.place === 'gas' && h.rooms.some((q) => q.of === m.q.id), t = open ? 'x0' : s; lane(m, 2.4);
    const C = along(m, t); counter(m, t, C.lo + 0.75, Math.min(C.lo + 3.9, C.hi - 1), { stools: false, back: 'cigs', deep: 1.5 }); const A = along(m, 'z1'); let g = 0; for (let x = A.lo + 0.45; x < A.hi - 0.4 && g < 9; x += 0.77) if (!near(m, 'z1', x, 0.76, 0.8)) { const S = set(m, [['cooler', ...A.at(x, 0.38), A.face]]); if (S) { g++; S[0].side = 'z1'; S[0].s = x; } }
    const x0 = i.x0 + (t === 'x0' ? 2.9 : 1.35), x1 = i.x1 - (t === 'x1' ? 2.9 : 1.35), n = Math.max(1, Math.floor((x1 - x0) / 1.95) + 1), z0 = i.z0 + 1.55, len = i.z1 - 2.1 - z0, k = Math.max(1, Math.floor(len / 1.0)), across = r.chance(0.3);
    if (!across) { for (let a = 0; a < n; a++) { const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * a) / (n - 1), gap = k > 3 && r.chance(0.4) ? r.int(1, k - 2) : -1; for (let b = 0; b < k; b++) if (b !== gap) set(m, [['gondola', x, z0 + (len - k) / 2 + b + 0.5, H]]); } }
    else { const rows = Math.max(1, Math.floor(len / 1.95) + 1), c = Math.floor((x1 - x0) / 1.0); for (let b = 0; b < rows; b++) for (let a = 0; a < c; a++) if (a !== (b % 2 ? 0 : c - 1) || c < 4) set(m, [['gondola', x0 + (x1 - x0 - c) / 2 + a + 0.5, rows === 1 ? z0 + len / 2 : z0 + 0.4 + ((len - 0.8) * b) / (rows - 1), 0]]); }
    m.wall('icebox', { front: 0.6 }); m.wall('atm', { front: 0.6 }); for (let a = 0; a < 3; a++) m.wall('rack_w', { front: 0.7 }); m.wall('trash', { at: 'end' });
  },
  kitchen(m, w, d) {
    const { r, i } = m, sides = ['z0', 'x1', 'z1', 'x0'].sort((a, b) => m.score(b) - m.score(a)), line = (side, L) => { const A = along(m, side); let s = A.lo + 0.05, n = 0; for (const k of L) { const c = CATALOG[k]; for (; s + c.w < A.hi; s += 0.1) { if (m.wins.some((v) => v.side === side && c.h > 1.6 && s < v.s1 && s + c.w > v.s0)) continue; const S = set(m, [[k, ...A.at(s + c.w / 2, c.d / 2 + 0.02), A.face]]); if (S) { S[0].side = side; S[0].s = s + c.w / 2; s += c.w + 0.01; n++; if (k === 'range' && r.chance(0.8)) m.on(S[0], 'pans', r.range(-0.2, 0.2), 0); if (/steel_t|sink_k/.test(k) && r.chance(0.7)) m.on(S[0], r.pick(['plates', 'board', 'pot', 'pans']), 0.1, 0); break; } } } return n; };
    line(sides[0], r.shuffle(['range', 'range', 'fryer', 'steel_t'])); const hot = m.items.filter((o) => o.k === 'range' || o.k === 'fryer'); if (hot.length) { const a = hot[0], z = a.side[0] === 'z', L = hot.filter((o) => o.side === a.side).map((o) => o.s), mid = (Math.min(...L) + Math.max(...L)) / 2; m.hang('hood', a.side, mid, 1.95); void z; }
    line(sides[1], r.shuffle(['sink_k', 'steel_t', 'fridge_k'])); line(sides[2], r.shuffle(['fridge_k', 'shelf_k', 'steel_t'])); if (Math.min(w, d) > 3.4) { const long = w > d, cx = (i.x0 + i.x1) / 2, cz = (i.z0 + i.z1) / 2, n = Math.max(1, Math.floor((Math.max(w, d) - 2.6) / 1.45)); for (let a = 0; a < n; a++) { const s = (a - (n - 1) / 2) * 1.42, S = set(m, [['steel_t', cx + (long ? s : 0), cz + (long ? 0 : s), long ? 0 : H]]); if (S) m.on(S[0], r.pick(['pans', 'plates', 'board', 'pot', 'plates']), r.range(-0.3, 0.3), 0); } } m.wall('shelf_k'); m.wall('trash', { at: 'end' });
  },
  cold(m) { const r = m.r; for (let n = 0; n < 5; n++) m.wall('shelf_k'); for (let n = 0; n < 3; n++) m.wall(r.pick(['crates', 'box', 'crates']), { at: 'end' }); },
  storage(m) { const r = m.r; for (const k of r.shuffle(['shelf_k', 'shelf_k', 'box', 'box', 'crates', 'crates', 'ladder', 'shelf_k', 'drum'])) { const o = m.wall(k, { at: r.chance(0.6) ? 'end' : undefined }); if (o && k === 'box' && r.chance(0.5)) m.on(o, 'box', 0.02, 0.02); } },
  office(m, w, d) { m.study(w, d, false); m.wall('safe', { at: 'end' }); m.wall('trash', { at: 'end' }); },
  wc(m) { m.wc(); },
  hall(m) { m.wall('trash', { at: 'end' }); if (m.r.chance(0.5)) m.wall('plant_a', { at: 'end' }); },
  // Two bays, one of them with a car, tools along the walls.
  garage(m, w, d) {
    const { r, i } = m, side = r.chance(0.5) ? 1 : -1, cx = (i.x0 + i.x1) / 2; for (const [x, z] of [[cx + side * w * 0.2, i.z0 + d * 0.44], [cx + side * w * 0.16, i.z0 + d * 0.5], [cx, i.z0 + d * 0.5]]) if (set(m, [['car', x, z, r.chance(0.5) ? 0 : PI]])) break; if (d > 9.6 && r.chance(0.4)) set(m, [['car', cx - side * w * 0.24, i.z0 + d * 0.66, 0]]);
    for (const k of ['workbench', 'toolchest', 'tyres', 'tyres', 'workbench', ...r.shuffle(['drum', 'shelf_k', 'tyres_s', 'drum', 'shelf_k', 'ladder', 'toolchest', 'box', 'trash'])]) { const o = m.wall(k, { at: r.chance(0.4) ? 'end' : undefined }); if (o && k === 'workbench') m.on(o, r.pick(['boombox', 'cans', 'bottles']), r.range(-0.4, 0.4), 0); }
  },
};
// Lamps in rows. All of a room's lamps are on one switch.
function lights(m, w, d) {
  const { q, r, h } = m, t = q.type, K = h.style, soft = t === 'dining' && h.place !== 'gas', k = soft ? 'pendant' : 'panel', far = soft ? 3.5 : t === 'shop' || t === 'garage' ? 3.6 : 3.9, nx = Math.max(1, Math.round(w / far)), nz = Math.max(1, Math.round(d / far)), on = r() < (t === 'dining' || t === 'shop' ? 0.55 : t === 'cold' ? 0.6 : 0.3), color = soft ? K.lamp : t === 'cold' ? [0.8, 0.92, 1] : t === 'wc' || t === 'kitchen' ? [1, 0.95, 0.86] : t === 'garage' ? [1, 0.93, 0.8] : t === 'shop' ? K.lamp : [1, 0.88, 0.7], drop = soft ? 0.78 : 0.05;
  const over = soft ? m.items.filter((o) => /^(table|dining_table)/.test(o.k)) : []; for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { let x = m.i.x0 + (w * (a + 0.5)) / nx, z = m.i.z0 + (d * (b + 0.5)) / nz; if (over.length) { const T = over.map((o) => [o, Math.hypot(o.x - x, o.z - z)]).sort((p, s) => p[1] - s[1])[0]; if (T[1] < 1.25) { over.splice(over.indexOf(T[0]), 1); x = T[0].x; z = T[0].z; } } const o = m.add(k, x, z, w > d ? 0 : H, q.h - drop); m.lamp(k, x, q.y + q.h - (soft ? drop - 0.1 : 0.09), z, { main: true, item: o, rad: soft ? 0.12 : 0.2, power: soft ? 0.85 : t === 'garage' || t === 'shop' ? 1.35 : 1.15, color, on }); }
}
// What glows by itself: the coolers in a shop, a neon name, a jukebox. They stay on when the ceiling lamps are off, and light their corner.
function glows(m) {
  const { q, h } = m, C = m.items.filter((o) => o.k === 'cooler'), put = (o, y, power, color, far) => m.lamp('glow', o.x + Math.sin(o.r) * far, q.y + y, o.z + Math.cos(o.r) * far, { glow: 1, on: true, rad: 0.12, power, color }); if (C.length) for (const o of C.length > 5 ? [C[1], C[C.length - 2]] : [C[C.length >> 1]]) put(o, 2.3, 0.55, [0.72, 0.88, 1], 0.62);
  for (const o of m.items) if (o.k === 'neon') put(o, 2.62, 0.4, h.style.neon, 0.3); else if (o.k === 'jukebox') put(o, 1.75, 0.35, [1, 0.62, 0.3], 0.5); else if (o.k === 'menu' && h.place !== 'restaurant' && o === m.items.find((v) => v.k === 'menu')) put(o, 2.86, 0.3, [1, 0.86, 0.62], 0.35);
}
export function outfit(m) {
  const { q, i, r, h } = m, w = i.x1 - i.x0, d = i.z1 - i.z0, t = q.type; ROOM[t]?.(m, w, d);
  if (t === 'dining' || t === 'office') for (let n = 0, k = r.int(1, t === 'dining' ? 4 : 2); n < k; n++) m.picture(); if (t === 'dining' && q.of === undefined || t === 'shop') { const K = wallTo(m, t === 'shop' ? 'cold' : 'kitchen'); if (K) { const c = (K.a + K.b) / 2; const lo = Math.max(K.a, K.side[0] === 'z' ? i.x0 : i.z0) + 0.85, hi = Math.min(K.b, K.side[0] === 'z' ? i.x1 : i.z1) - 0.85, u = Math.max(lo, Math.min(hi, c)); for (const s of hi < lo ? [] : t === 'shop' ? [u] : hi - lo < 1.7 ? [u] : [Math.max(lo, Math.min(hi - 1.7, u - 1)), Math.min(hi, Math.max(lo + 1.7, u + 1))]) m.hang(t === 'shop' ? 'neon' : 'menu', K.side, s, 2.16); } }
  lights(m, w, d); glows(m); for (const it of m.items) { it.id = h.items.length; h.items.push(it); }
}
