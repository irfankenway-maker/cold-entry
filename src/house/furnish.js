// Puts furniture, lamps and things on the walls into the planned rooms, and keeps the way through each room free.
import { CATALOG, boxesOf } from './catalog.js'; import { fitHall } from './hall.js'; import { outfit } from './outfit.js';
const SIDES = ['z0', 'x1', 'z1', 'x0'], ROT = { z0: 0, z1: Math.PI, x0: Math.PI / 2, x1: -Math.PI / 2 };
const hit = (a, b, g = 0) => a.x0 < b.x1 - g && a.x1 > b.x0 + g && a.z0 < b.z1 - g && a.z1 > b.z0 + g;
export function furnish(house, r) { for (const q of house.rooms) new Room(house, q, r).fill(); }

class Room {
  constructor(house, q, r) {
    this.h = house; this.q = q; this.r = r; this.plain = house.sg || !!house.land; this.i = q.in; this.used = []; this.thin = []; this.items = [];
    this.keep = [...q.doors.map((id) => house.doors[id]), ...(house.spots || []).filter((s) => s.a === q.id || s.b === q.id)].map((d) => { const g = 0.92, m = 0.08; return d.axis === 'x' ? (Math.abs(d.at - this.i.x0) < 0.2 ? { x0: this.i.x0, x1: this.i.x0 + g, z0: d.s0 - m, z1: d.s1 + m, side: 'x0' } : { x0: this.i.x1 - g, x1: this.i.x1, z0: d.s0 - m, z1: d.s1 + m, side: 'x1' }) : Math.abs(d.at - this.i.z0) < 0.2 ? { x0: d.s0 - m, x1: d.s1 + m, z0: this.i.z0, z1: this.i.z0 + g, side: 'z0' } : { x0: d.s0 - m, x1: d.s1 + m, z0: this.i.z1 - g, z1: this.i.z1, side: 'z1' }; });
    this.wins = q.windows.map((id) => { const w = house.windows[id]; return { side: w.axis === 'x' ? (Math.abs(w.at - this.i.x0) < 0.3 ? 'x0' : 'x1') : Math.abs(w.at - this.i.z0) < 0.3 ? 'z0' : 'z1', s0: w.s0 - 0.12, s1: w.s1 + 0.12, w }; });
  }
  len(s) { return s[0] === 'z' ? this.i.x1 - this.i.x0 : this.i.z1 - this.i.z0; }
  foot(k, side, s, off = 0) { const c = CATALOG[k], i = this.i, a = s - c.w / 2, b = s + c.w / 2, g = 0.02 + off; return side === 'z0' ? { x0: a, x1: b, z0: i.z0 + g, z1: i.z0 + g + c.d } : side === 'z1' ? { x0: a, x1: b, z0: i.z1 - g - c.d, z1: i.z1 - g } : side === 'x0' ? { x0: i.x0 + g, x1: i.x0 + g + c.d, z0: a, z1: b } : { x0: i.x1 - g - c.d, x1: i.x1 - g, z0: a, z1: b }; }
  free(f, h = 1) { const i = this.i; return f.x0 >= i.x0 - 1e-6 && f.x1 <= i.x1 + 1e-6 && f.z0 >= i.z0 - 1e-6 && f.z1 <= i.z1 + 1e-6 && !this.used.some((u) => hit(f, u)) && !this.keep.some((u) => hit(f, u)); }
  add(k, x, z, rot, y = 0, o = {}) {
    const c = CATALOG[k], side = Math.abs(Math.sin(rot)) > 0.5, w = side ? c.d : c.w, d = side ? c.w : c.d, base = this.q.y + y;
    const boxes = boxesOf(k).map(([a, b, e, f, g, hh, mt]) => { const p = [[a, e], [f, hh]].map(([px, pz]) => [px * Math.cos(rot) + pz * Math.sin(rot), -px * Math.sin(rot) + pz * Math.cos(rot)]); return [x + Math.min(p[0][0], p[1][0]), base + b, z + Math.min(p[0][1], p[1][1]), x + Math.max(p[0][0], p[1][0]), base + g, z + Math.max(p[0][1], p[1][1]), ...(mt ? [mt] : [])]; });
    const it = { id: 0, k, x, y: base, z, r: rot, room: this.q.id, boxes, form: c.form, foot: { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }, ...o };
    if (!['small', 'thin', 'soft'].includes(c.form)) this.used.push(it.foot); this.items.push(it); return it;
  }
  // Tries to stand something against a wall. Tall things keep clear of windows.
  wall(k, o = {}) {
    const c = CATALOG[k], r = this.r, tries = [];
    for (const side of o.sides || r.shuffle([...SIDES])) {
      const lo = (side[0] === 'z' ? this.i.x0 : this.i.z0) + c.w / 2 + 0.02, hi = (side[0] === 'z' ? this.i.x1 : this.i.z1) - c.w / 2 - 0.02; if (hi < lo) continue;
      const at = o.at === 'mid' ? [(lo + hi) / 2, r.range(lo, hi), r.range(lo, hi), lo, hi] : o.at === 'end' ? (r.chance(0.5) ? [lo, hi] : [hi, lo]) : [r.range(lo, hi), r.range(lo, hi), r.range(lo, hi), lo, hi, (lo + hi) / 2];
      for (const s of at) tries.push([side, s]);
    }
    for (const [side, s] of tries) {
      if (c.h > 0.85 && this.wins.some((w) => w.side === side && s - c.w / 2 < w.s1 && s + c.w / 2 > w.s0 && !o.overWindow)) continue;
      const f = this.foot(k, side, s, o.off); if (!this.free(f)) continue;
      if (o.front) { const g = o.front, z = side === 'z0' ? { ...f, z0: f.z1, z1: f.z1 + g } : side === 'z1' ? { ...f, z1: f.z0, z0: f.z0 - g } : side === 'x0' ? { ...f, x0: f.x1, x1: f.x1 + g } : { ...f, x1: f.x0, x0: f.x0 - g }; if (this.used.some((u) => hit(z, u)) || z.x0 < this.i.x0 - 0.01 || z.x1 > this.i.x1 + 0.01 || z.z0 < this.i.z0 - 0.01 || z.z1 > this.i.z1 + 0.01) continue; }
      const it = this.add(k, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, ROT[side]); it.side = side; it.s = s; if (this.passable()) return it; this.drop(it);
    }
    return null;
  }
  drop(it) { this.items.splice(this.items.indexOf(it), 1); const u = this.used.indexOf(it.foot); if (u >= 0) this.used.splice(u, 1); }
  spot(k, x, z, rot = 0) { const c = CATALOG[k], s = Math.abs(Math.sin(rot)) > 0.5, w = s ? c.d : c.w, d = s ? c.w : c.d, f = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }; if (!this.free(f)) return null; const it = this.add(k, x, z, rot); if (this.passable()) return it; this.drop(it); return null; }
  on(it, k, dx = 0, dz = 0, top) { if (!it) return null; const c = Math.cos(it.r), s = Math.sin(it.r), o = this.add(k, it.x + dx * c + dz * s, it.z - dx * s + dz * c, it.r, (top ?? CATALOG[it.k].top ?? CATALOG[it.k].h) + (it.y - this.q.y)); return o; }
  // All doors of the room and most of its floor stay connected for someone 0.24 m wide each side.
  passable() {
    const i = this.i, g = 0.12, nx = Math.max(1, Math.floor((i.x1 - i.x0) / g)), nz = Math.max(1, Math.floor((i.z1 - i.z0) / g)), R = 0.29, grid = new Uint8Array(nx * nz);
    const U = this.q.type === 'hall' ? this.used : this.used;
    let free = 0; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const x = i.x0 + (a + 0.5) * g, z = i.z0 + (b + 0.5) * g; if (x < i.x0 + R || x > i.x1 - R || z < i.z0 + R || z > i.z1 - R) continue; let ok = 1; for (const u of U) { const dx = Math.max(u.x0 - x, 0, x - u.x1), dz = Math.max(u.z0 - z, 0, z - u.z1); if (dx * dx + dz * dz < R * R) { ok = 0; break; } } if (ok) { grid[a * nz + b] = 1; free++; } }
    const start = this.keep.map((k) => [(k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2]).map(([x, z]) => Math.min(nx - 1, Math.floor((x - i.x0) / g)) * nz + Math.min(nz - 1, Math.floor((z - i.z0) / g)));
    if (!start.length) return free > 0; if (start.some((s) => !grid[s])) return false;
    const q = [start[0]], seen = new Uint8Array(nx * nz); seen[start[0]] = 1; let n = 0; while (q.length) { const c = q.pop(); n++; const a = (c / nz) | 0, b = c % nz; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + da, B = b + db; if (A < 0 || B < 0 || A >= nx || B >= nz) continue; const k = A * nz + B; if (grid[k] && !seen[k]) { seen[k] = 1; q.push(k); } } }
    return start.every((s) => seen[s]) && n > free * 0.93;
  }
  lamp(k, x, y, z, o = {}) { const r = this.r, l = { id: this.h.lamps.length, k, room: this.q.id, x, y, z, on: false, rad: 0.07, power: 1, color: [1, 0.62, 0.3], ...o }; this.h.lamps.push(l); this.q.lampIds.push(l.id); return l; }
  picture() { const r = this.r, k = r.pick(['frame_a', 'frame_b', 'frame_c', 'frame_d', 'frame_e']), c = CATALOG[k]; for (let t = 0; t < 8; t++) { const side = r.pick(SIDES), lo = (side[0] === 'z' ? this.i.x0 : this.i.z0) + 0.5, hi = (side[0] === 'z' ? this.i.x1 : this.i.z1) - 0.5; if (hi < lo) continue; const it = this.hang(k, side, r.range(lo, hi), c.y); if (!it) continue; const a = (Math.imul(this.h.seed + 7, 2654435761) ^ Math.imul(Math.round((it.x * 31 + it.z * 17 + it.y * 7) * 100), 1597334677)) >>> 0; if (a % 100 < 65) { it.k = k.replace('frame', 'print'); it.art = a; } return; } } // two of three are a print of its own (prints.js), without touching the dice of the house
  hang(k, side, s, y) {
    if (this.q.st && side[0] === 'x' && y > 0.9) { const S = this.h.stair; if (s > S.a - 0.5 && s < S.a + S.run + 0.5 && Math.abs((side === 'x0' ? this.i.x0 : this.i.x1) - (side === 'x0' ? S.x0 : S.x1)) < 0.4) return null; } // nothing hangs where the stairs go up
    const c = CATALOG[k], a = s - c.w / 2 - 0.08, b = s + c.w / 2 + 0.08, top = y + c.h;
    if (this.keep.some((d) => d.side === side && (side[0] === 'z' ? a < d.x1 && b > d.x0 : a < d.z1 && b > d.z0)) || this.wins.some((w) => w.side === side && a < w.s1 && b > w.s0 && top > w.w.y0 - this.q.y - 0.05)) return null;
    if (this.thin.some((t) => t.side === side && a < t.b && b > t.a && y < t.top && top > t.y)) return null;
    if (this.items.some((i) => i.side === side && i.form !== 'thin' && a < i.s + CATALOG[i.k].w / 2 && b > i.s - CATALOG[i.k].w / 2 && CATALOG[i.k].h > y - 0.05)) return null;
    this.thin.push({ side, a, b, y, top }); const f = this.foot(k, side, s, -0.018), it = this.add(k, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, ROT[side], y); it.side = side; it.s = s; return it;
  }
  fill() {
    if (this.q.type === 'lanes') { fitHall((...a) => this.add(...a), (...a) => this.lamp(...a)); for (const it of this.items) { it.id = this.h.items.length; this.h.items.push(it); } return; }
    if (this.h.land === 'public') { outfit(this); return; }
    const { q, r } = this, t = q.type, w = this.i.x1 - this.i.x0, d = this.i.z1 - this.i.z0, big = w * d > 13;
    if (this[t]) this[t](w, d, big); if (this.h.big) this.more(t, w, d, w * d); else if (this.h.flat && t === 'living' && w * d > 27) { this.group(w * d < 34); if (w * d > 38) this.group(); this.wall('plant_a', { at: 'end' }); const b = this.wall(r.pick(['bookshelf', 'drawers', 'cupboard'])); if (b?.k === 'bookshelf') this.shelve(b); }
    for (const win of this.wins) if (!this.h.sg && this.h.land !== 'us' && win.w.y0 - q.y < 1 && r.chance(0.55)) this.hang('radiator', win.side, (win.s0 + win.s1) / 2, 0.12);
    if (this.h.land !== 'drill' && !['bathroom', 'wc', 'utility', 'storage', 'kitchen', 'garage'].includes(t)) for (let i = 0, n = r.int(1, 3); i < n; i++) this.picture();
    // Lamps. Most of the house sleeps; a few rooms are still lit.
    const cx = (this.i.x0 + this.i.x1) / 2, cz = (this.i.z0 + this.i.z1) / 2, wet = ['bathroom', 'wc', 'kitchen', 'utility'].includes(t), hall = t === 'hall';
    const sg = this.h.sg, fan = sg && ['living', 'dining', 'bedroom', 'bedroom_s', 'study'].includes(t) && Math.min(w, d) > 2.3 && r.chance(t === 'dining' || t === 'study' ? 0.4 : 0.85), off = fan ? 0.95 : 0, st = this.h.stair, lx = q.st ? (this.plain ? (st.x1 + this.i.x1) / 2 : 1.45) : cx + (w > d ? off : 0), lz = q.st ? (q.f === 0 ? this.i.z0 + (this.plain ? 0.7 : 1.2) : st.a - 0.5) : cz + (w > d ? 0 : off), low = sg || wet || hall || r.chance(0.3), k = low ? 'lamp_flush' : 'lamp_ceiling', hang = low ? 0.11 : 0.7;
    this.add(k, lx, lz, 0, q.h - hang); const main = this.lamp(k, lx, q.y + q.h - (low ? 0.14 : 0.55), lz, { main: true, rad: low ? 0.12 : 0.15, power: low ? 1.0 : 1.15, color: sg ? (this.h.look.cool || wet ? [1, 0.93, 0.82] : [1, 0.76, 0.5]) : wet ? [1, 0.9, 0.76] : hall ? [1, 0.76, 0.52] : [1, 0.67, 0.38] }); if (fan) this.h.fans.push({ room: q.id, x: cx - (w > d ? off * 0.55 : 0), y: q.y + q.h, z: cz - (w > d ? 0 : off * 0.55), kind: this.h.seed % 3, on: r.chance(0.5), a: r.range(0, 6) });
    const v = r(); main.on = hall ? v < ({ block: 0.75, hotel: 0.85, mansion: 0.5 }[this.h.place] || 0.3) : v < 0.24; for (const id of q.lampIds) { const l = this.h.lamps[id]; if (l !== main) l.on = !main.on && r.chance(0.42); }
    for (const it of this.items) { it.id = this.h.items.length; this.h.items.push(it); }
  }
  tableLamp(it, dx = 0, dz = 0, k = 'lamp_table') { if (!it) return; const o = this.on(it, k, dx, dz); this.lamp(k, o.x, o.y + (k === 'lamp_table' ? 0.36 : 0.5), o.z, { rad: 0.06, power: 0.45, color: [1, 0.55, 0.24], item: o }); }
  floorLamp() { const o = this.wall('lamp_floor', { at: 'end' }); if (o) this.lamp('lamp_floor', o.x, o.y + 1.42, o.z, { rad: 0.08, power: 0.7, color: [1, 0.58, 0.27], item: o }); }
  living(w, d, big) {
    const r = this.r, sofa = this.wall(r.pick(['sofa_a', 'sofa_b', 'sofa_c']), { at: 'mid', front: 1.1 });
    if (sofa) {
      const f = [Math.sin(sofa.r), Math.cos(sofa.r)], c = r.pick(['coffee_a', 'coffee_b']), g = CATALOG[sofa.k].d / 2 + 0.38 + CATALOG[c].d / 2, ct = this.spot(c, sofa.x + f[0] * g, sofa.z + f[1] * g, sofa.r);
      if (ct) { this.on(ct, r.pick(['bowl', 'laptop', 'teaset', 'console']), r.range(-0.2, 0.2), 0); if (r.chance(0.5)) this.on(ct, 'cans', 0.42, 0.1); }
      if (r.chance(0.6)) this.on(sofa, 'pillows', r.range(-0.3, 0.3), 0.02, 0.4);
      const opp = { z0: 'z1', z1: 'z0', x0: 'x1', x1: 'x0' }[sofa.side], sb = this.wall('sideboard', { sides: [opp], at: 'mid' }) || this.wall('sideboard'); if (sb) { const tv = this.on(sb, 'tv', 0, 0); if (r.chance(0.35)) this.lamp('tv', tv.x + Math.sin(tv.r) * 0.3, tv.y + 0.42, tv.z + Math.cos(tv.r) * 0.3, { rad: 0.2, power: 0.4, color: [0.45, 0.62, 1], tv: true, item: tv }); }
    }
    if (big || r.chance(0.5)) this.wall(r.pick(['armchair_a', 'armchair_b', 'armchair_c']), { at: 'end' }); const b = this.wall(r.pick(['bookshelf', 'shelf', 'drawers', 'clock'])); if (b && ['bookshelf', 'shelf'].includes(b.k)) this.shelve(b);
    if (this.q.dine) this.table(); this.floorLamp(); if (r.chance(0.6)) this.wall('plant_a', { at: 'end' }); if (big && r.chance(0.5)) this.wall('ottoman');
  }
  // Large buildings have large rooms: more places to sit, eat and hide behind.
  more(t, w, d, a) {
    const r = this.r, hotel = this.h.place === 'hotel', i = this.i;
    if (this.q.st) { const s = this.h.stair, b = { x0: s.x0, x1: s.x1 }; this.used.push({ ...b, z0: s.a, z1: s.a + s.run }); this.keep.push({ ...b, z0: s.a - 0.95, z1: s.a }, { ...b, z0: s.a + s.run, z1: s.a + s.run + 0.95 }); }
    if (t === 'hall') { const c = this.wall(this.q.st ? 'commode' : hotel ? 'desk' : r.pick(['commode', 'sideboard']), { front: 0.75 }); if (c) r.chance(0.6) ? this.tableLamp(c) : this.on(c, 'vase', 0, 0); this.wall('plant_a', { at: 'end' }); if (!this.q.st && r.chance(0.6)) this.wall(r.pick(['armchair_a', 'armchair_c', 'clock']), { at: 'end' }); return; }
    if (t === 'living') { for (let n = 0; n < (hotel ? 3 : a > 34 ? 2 : 1); n++) this.group(); for (let n = 0; n < 2; n++) this.wall('plant_a', { at: 'end' }); const b = this.wall(r.pick(['bookshelf', 'drawers', 'cupboard'])); if (b?.k === 'bookshelf') this.shelve(b); this.floorLamp(); }
    if (t === 'dining') { for (let n = Math.round(a / (hotel ? 6.5 : 14)); n > 0; n--) this.table(); this.wall('dresser'); this.wall('plant_a', { at: 'end' }); }
    if (t === 'kitchen' && Math.min(w, d) > 3.1) { const cx = (i.x0 + i.x1) / 2, cz = (i.z0 + i.z1) / 2, long = w > d, n = Math.min(3, Math.floor((Math.max(w, d) - 2.4) / 0.6)); for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const s = (k - (n - 1) / 2) * 0.6, o = long ? this.spot('counter', cx + s, cz + e * 0.31, e > 0 ? 0 : Math.PI) : this.spot('counter', cx + e * 0.31, cz + s, (e * Math.PI) / 2); if (o && r.chance(0.5)) this.on(o, r.pick(['board', 'pot', 'bowl', 'cans', 'kettle']), 0, 0, 0.9); } this.wall('shelf'); this.wall('fridge'); }
    if (t.startsWith('bedroom') && a > 16) { this.group(1); if (r.chance(0.6)) { const k = this.wall('desk', { front: 0.7 }); if (k) { this.tableLamp(k, -0.5, -0.05, 'lamp_desk'); this.spot('wood_chair', k.x + Math.sin(k.r) * 0.62, k.z + Math.cos(k.r) * 0.62, k.r + Math.PI); } } this.wall(r.pick(['drawers', 'commode', 'suitcase', 'bookshelf'])); }
    if (t === 'utility') { for (let n = 0; n < 4; n++) this.wall('washer', { sides: ['z0', 'z1', 'x0', 'x1'] }); for (const k of ['shelf', 'cupboard', 'basket_l', 'shelf', 'box', 'round_table', 'basket_l']) this.wall(k); }
    if (t === 'storage' && a > 10) for (const k of ['shelf', 'shelf', 'box', 'drawers', 'suitcase', 'box', 'commode', 'ladder', 'box', 'shelf']) this.wall(k);
    if (t === 'study' && a > 14) { this.group(1); this.wall('sideboard'); this.wall('drawers'); }
  }
  // A low table with chairs around it, somewhere in the open part of the room.
  group(small) { const r = this.r, i = this.i, k = small ? 'side_table' : r.pick(['coffee_a', 'coffee_b']), ch = r.pick(['armchair_a', 'armchair_b', 'armchair_c']), g = small ? 0.85 : 1.05; for (let n = 0; n < 24; n++) { if (i.x1 - i.x0 < 3 || i.z1 - i.z0 < 3) return; const t = this.spot(k, r.range(i.x0 + 1.2, i.x1 - 1.2), r.range(i.z0 + 1.2, i.z1 - 1.2), r.chance(0.5) ? 0 : Math.PI / 2); if (!t) continue; let m = 0; for (const [dx, dz, a] of [[0, 1, Math.PI], [0, -1, 0]]) { const co = Math.cos(t.r), s = Math.sin(t.r); if (this.spot(ch, t.x + (dx * co + dz * s) * g, t.z + (-dx * s + dz * co) * g, t.r + a)) m++; } if (!m) { this.drop(t); continue; } r.chance(0.4) && small ? this.tableLamp(t) : this.on(t, r.pick(['books', 'vase', 'bowl', 'teaset']), 0, 0); return; } }
  // A dining table in the same room as the sofa, wherever there is space for people to sit.
  table() { const r = this.r, i = this.i; for (let t = 0; t < 26; t++) { const k = t < 13 && r.chance(0.5) ? 'dining_table' : 'round_table', turn = k === 'dining_table' && r.chance(0.6) ? Math.PI / 2 : 0, c = CATALOG[k], e = (turn ? c.d : c.w) / 2 + 0.5, f = (turn ? c.w : c.d) / 2 + 0.5; if (i.x1 - i.x0 < 2 * e || i.z1 - i.z0 < 2 * f) continue; const T = this.spot(k, r.range(i.x0 + e, i.x1 - e), r.range(i.z0 + f, i.z1 - f), turn); if (!T) continue; this.seats(T, k); return; } }
  seats(t, k) { const r = this.r, ch = r.pick(['dining_chair', 'wood_chair', 'stool']); for (const [dx, dz, a] of k === 'dining_table' ? [[-0.45, 0.72, Math.PI], [0.45, 0.72, Math.PI], [-0.45, -0.72, 0], [0.45, -0.72, 0]] : [[0, 0.78, Math.PI], [0, -0.78, 0], [0.78, 0, -Math.PI / 2], [-0.78, 0, Math.PI / 2]]) { const co = Math.cos(t.r), s = Math.sin(t.r); this.spot(ch, t.x + dx * co + dz * s, t.z - dx * s + dz * co, t.r + a); } this.on(t, r.pick(['teaset', 'bowl', 'vase', 'bottles']), 0, 0); }
  shelve(b) { const r = this.r, h = CATALOG[b.k].h, w = CATALOG[b.k].w; for (const f of [0.29, 0.52, 0.75]) if (r.chance(0.75)) this.on(b, r.pick(['books', 'books', 'vase', 'plant_c', 'bowl']), r.range(-0.12, 0.12) * w, 0.02, h * f); }
  dining(w, d) {
    const r = this.r, cx = (this.i.x0 + this.i.x1) / 2, cz = (this.i.z0 + this.i.z1) / 2, long = w > d ? 0 : Math.PI / 2, k = Math.min(w, d) > 2.7 && r.chance(0.6) ? 'dining_table' : 'round_table', c = CATALOG[k], t = this.spot(k, cx, cz, long) || this.spot(k, cx + r.range(-0.4, 0.4), cz + r.range(-0.4, 0.4), long);
    if (t) { const ch = r.pick(['dining_chair', 'wood_chair']); for (const [dx, dz, a] of k === 'dining_table' ? [[-0.45, 0.72, Math.PI], [0.45, 0.72, Math.PI], [-0.45, -0.72, 0], [0.45, -0.72, 0]] : [[0, 0.78, Math.PI], [0, -0.78, 0], [0.78, 0, -Math.PI / 2], [-0.78, 0, Math.PI / 2]]) { if (r.chance(0.12)) continue; const co = Math.cos(t.r), s = Math.sin(t.r); this.spot(ch, t.x + dx * co + dz * s, t.z - dx * s + dz * co, t.r + a); } this.on(t, r.pick(['teaset', 'bowl', 'vase', 'bottles']), 0, 0); }
    const dr = this.wall(r.pick(['dresser', 'cupboard', 'commode'])); if (dr && dr.k !== 'dresser') this.on(dr, r.pick(['vase', 'plant_b', 'boombox']), 0, 0); if (r.chance(0.5)) this.wall('plant_a', { at: 'end' });
  }
  kitchen(w, d, big) {
    const r = this.r, sides = SIDES.filter((s) => this.len(s) > 2.5).sort((a, b) => this.score(b) - this.score(a)); let run = null;
    for (const least of this.plain ? [2.3, 1.55] : [2.3]) for (const s of sides) if ((run = run || this.units(s, least))) break;
    if (!run) for (const k of ['stove', 'sink', 'counter', 'fridge']) this.wall(k);
    if (big) { const cx = (this.i.x0 + this.i.x1) / 2, cz = (this.i.z0 + this.i.z1) / 2; for (let i = 0; i < 6; i++) { const t = this.spot('round_table', cx + r.range(-0.9, 0.9), cz + r.range(-0.9, 0.9)); if (!t) continue; for (const [dx, dz, a] of [[0, 0.75, Math.PI], [0, -0.75, 0], [0.75, 0, -Math.PI / 2], [-0.75, 0, Math.PI / 2]]) if (r.chance(0.75)) this.spot('wood_chair', t.x + dx, t.z + dz, a); this.on(t, r.pick(['bowl', 'teaset', 'bottles'])); break; } }
    if (r.chance(0.4)) this.wall('trash', { at: 'end' });
  }
  score(s) { return this.len(s) - this.keep.filter((k) => k.side === s).length * 1.5 + this.wins.filter((w) => w.side === s).length; }
  units(side, least = 2.3) {
    const z = side[0] === 'z', lo = z ? this.i.x0 : this.i.z0, hi = z ? this.i.x1 : this.i.z1, r = this.r, blocks = this.keep.filter((k) => (side === 'z0' ? k.z0 < this.i.z0 + 0.7 : side === 'z1' ? k.z1 > this.i.z1 - 0.7 : side === 'x0' ? k.x0 < this.i.x0 + 0.7 : k.x1 > this.i.x1 - 0.7)).map((k) => (z ? [k.x0, k.x1] : [k.z0, k.z1])).sort((a, b) => a[0] - b[0]);
    let a = lo, best = [0, 0]; for (const [p, q] of [...blocks, [hi, hi]]) { if (p - a > best[1] - best[0]) best = [a, p]; a = Math.max(a, q); } if (best[1] - best[0] < least) return null;
    const win = this.wins.find((v) => v.side === side && (v.s0 + v.s1) / 2 > best[0] + 0.6 && (v.s0 + v.s1) / 2 < best[1] - 0.6), L = best[1] - best[0], cells = ['stove', 'sink'], rest = L - 1.6; let n = Math.floor((rest - 0.62) / 0.6); const fr = n >= 0; if (!fr) n = Math.floor(rest / 0.6);
    const order = [...cells, ...Array(Math.max(0, Math.min(n, 5))).fill('counter')]; r.shuffle(order); const wi = order.indexOf('counter'); if (wi >= 0 && r.chance(0.7)) order[wi] = 'washer'; if (fr) r.chance(0.5) ? order.push('fridge') : order.unshift('fridge');
    let s = best[0] + 0.01; const made = [];
    for (const k of order) { const c = CATALOG[k], f = this.foot(k, side, s + c.w / 2); s += c.w; if (!this.free(f) || (k === 'fridge' && this.wins.some((v) => v.side === side && s - c.w < v.s1 && s > v.s0))) continue; const it = this.add(k, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, ROT[side]); it.side = side; it.s = s - c.w / 2; if (!this.passable()) { this.drop(it); continue; } made.push(it); }
    if (this.plain && !made.some((o) => o.k === 'stove')) { for (const o of made) this.drop(o); return null; }
    for (const it of made) { if (it.k !== 'fridge') this.hang('wallunit', side, it.s, 1.42); if (it.k === 'counter' || it.k === 'washer') { if (r.chance(0.75)) this.on(it, r.pick(['microwave', 'kettle', 'board', 'cans', 'bowl', 'plant_c']), 0, -0.05, 0.9); } if (it.k === 'stove' && r.chance(0.6)) this.on(it, 'pot', 0.12, 0.1); }
    return made.length ? made : null;
  }
  bedroom(w, d, big) {
    const r = this.r, bed = this.wall('bed_double', { at: 'mid', front: 0.6 }) || this.wall('bed_double', { at: 'end', front: 0.5 }) || this.wall('bed_single', { at: 'end' }), n = r.pick(['nightstand_a', 'nightstand_b']);
    if (bed) for (const s of [-1, 1]) { const g = (CATALOG[bed.k].w + CATALOG[n].w) / 2 + 0.06, f = this.foot(n, bed.side, bed.s + s * g); if (this.free(f)) { const t = this.add(n, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, ROT[bed.side]); t.side = bed.side; t.s = bed.s + s * g; if (!this.passable()) this.drop(t); else if (r.chance(0.65)) this.tableLamp(t); else this.on(t, r.pick(['alarm', 'books', 'cans']), 0, 0); } }
    this.wall('wardrobe') || this.wall('wardrobe_s'); const c = this.wall(r.pick(['commode', 'cupboard', 'sideboard'])); if (c) this.on(c, c.k === 'sideboard' ? 'tv' : r.pick(['vase', 'boombox', 'plant_c', 'tv_old']), 0, 0);
    if (big) this.wall(r.pick(['armchair_c', 'wood_chair', 'armchair_a']), { at: 'end' }); if (r.chance(0.4)) this.wall(r.pick(['suitcase', 'box']), { at: 'end' }); if (r.chance(0.5)) { const v = r.pick(SIDES); this.hang('mirror', v, r.range((v[0] === 'z' ? this.i.x0 : this.i.z0) + 0.5, (v[0] === 'z' ? this.i.x1 : this.i.z1) - 0.5), 1.15); }
  }
  bedroom_s() { const r = this.r, bed = this.wall(r.chance(0.8) ? 'bed_single' : 'daybed', { at: 'end' }); const t = this.wall(r.pick(['nightstand_a', 'nightstand_b'])); if (t) this.tableLamp(t); if (r.chance(0.6)) this.study(0, 0, false, true); this.wall('wardrobe_s'); if (r.chance(0.5)) this.wall('box', { at: 'end' }); return bed; }
  study(w, d, big, small) {
    const r = this.r, t = this.wall('desk', { front: 0.7 }); if (t) { this.on(t, 'laptop', r.range(-0.15, 0.15), 0.02); this.tableLamp(t, -0.52, -0.05, 'lamp_desk'); const f = [Math.sin(t.r), Math.cos(t.r)]; this.spot('wood_chair', t.x + f[0] * 0.62, t.z + f[1] * 0.62, t.r + Math.PI); }
    if (!small) { for (let i = 0; i < 2; i++) { const b = this.wall(r.pick(['bookshelf', 'shelf', 'drawers'])); if (b && b.k !== 'drawers') this.shelve(b); } this.wall('box', { at: 'end' }); if (r.chance(0.5)) this.floorLamp(); if (r.chance(0.4)) this.wall('daybed'); }
  }
  // A car if it fits, tools and boxes along the walls.
  garage(w, d) {
    const r = this.r, i = this.i, turn = w > d + 1 ? Math.PI / 2 : 0; if (r.chance(0.75)) for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0.8, 0.2], [-0.8, 0.2], [0.9, -0.3], [-0.9, -0.3]]) if (this.spot('car', (i.x0 + i.x1) / 2 + dx, (i.z0 + i.z1) / 2 + dz, turn + (r.chance(0.5) ? Math.PI : 0))) break;
    for (const k of r.shuffle(['shelf', 'shelf', 'desk', 'box', 'box', 'ladder', 'drawers', 'fridge', 'trash', 'box', 'suitcase', 'box'])) { const o = this.wall(k, { at: r.chance(0.5) ? 'end' : undefined }); if (o && k === 'box' && r.chance(0.5)) this.on(o, 'box', 0.02, 0.02); if (o && k === 'desk') this.on(o, r.pick(['boombox', 'cans', 'bottles']), 0.2, 0); if (o && k === 'shelf') this.on(o, r.pick(['cans', 'bottles', 'basket']), 0, 0, 1.0); }
  }
  // A room of the shooting house: a few old pieces of furniture that say what it stands for, and tyres, drums and crates.
  bay(w, d, big) {
    const r = this.r, i = this.i, some = (L, n) => { for (const k of r.shuffle([...L]).slice(0, n)) this.wall(k, { at: r.chance(0.6) ? 'end' : undefined }); }, kind = r.pick(['store', 'bed', 'store', 'office', 'yard', 'yard', 'table']);
    if (kind === 'bed') { this.wall('bed_single', { at: 'end' }); some(['wardrobe_s', 'crate', 'drum'], 1); } else if (kind === 'office') { const t = this.wall('desk', { front: 0.7 }); if (t) this.spot('wood_chair', t.x + Math.sin(t.r) * 0.62, t.z + Math.cos(t.r) * 0.62, t.r + Math.PI); some(['shelf', 'drum', 'tyres_s'], 1); } else if (kind === 'store') some(['shelf', 'crate', 'box', 'drum', 'tyres', 'ladder', 'box'], big ? 4 : 3); else if (kind === 'table') { this.dining(w, d); this.items = this.items.filter((o) => /table|chair/.test(o.k)); } else some(['tyres', 'tyres_s', 'drum', 'crate', 'drum', 'tyres'], big ? 3 : 2);
    if (Math.min(w, d) > 3.1 && r.chance(kind === 'table' ? 0 : 0.5)) for (let n = 0; n < 10; n++) if (this.spot('barrier', r.range(i.x0 + 1.1, i.x1 - 1.1), r.range(i.z0 + 1.1, i.z1 - 1.1), r.chance(0.5) ? 0 : Math.PI / 2)) break;
  }
  storage() { const r = this.r; for (const k of r.shuffle(['shelf', 'box', 'box', 'suitcase', 'ladder', 'box', 'stool', 'trash', 'wardrobe_s'])) { const o = this.wall(k, { at: r.chance(0.6) ? 'end' : undefined }); if (o && k === 'box' && r.chance(0.4)) this.on(o, 'box', 0.02, 0.02); } }
  utility() { this.wall('washer', { at: 'end' }); if (this.h.sg) { this.rack(); if (this.r.chance(0.6)) this.wall('basket_l', { at: 'end' }); this.wall('trash', { at: 'end' }); return; } this.wall('shelf'); this.wall('box', { at: 'end' }); this.wall('trash', { at: 'end' }); }
  // Clothes drying under the ceiling.
  rack() { const i = this.i, w = i.x1 - i.x0, d = i.z1 - i.z0; this.add(w > d ? 'rack' : 'rack', (i.x0 + i.x1) / 2, (i.z0 + i.z1) / 2, w > d ? 0 : Math.PI / 2, 1.86); }
  bathroom() { const r = this.r; if (this.h.land && !this.h.sg) { const b0 = this.wall('bath', { at: 'end' }) || this.wall('bath'); if (!this.wall('toilet', { front: 0.35 }) && !this.wall('toilet', { front: 0.2 }) && b0) { this.drop(b0); this.wall('toilet', { front: 0.3 }); } const b = this.wall('basin', { front: 0.35 }); if (b) this.hang('mirror', b.side, b.s, 1.15); if (r.chance(0.4)) this.wall('basket_l', { at: 'end' }); return; } if (this.h.sg && !(this.q.tub && r.chance(0.6))) { this.wall('toilet', { front: 0.35 }); const b = this.wall('basin', { front: 0.3 }); if (b) this.hang('mirror', b.side, b.s, 1.15); for (const s of r.shuffle([...SIDES])) { const lo = (s[0] === 'z' ? this.i.x0 : this.i.z0) + 0.3, hi = (s[0] === 'z' ? this.i.x1 : this.i.z1) - 0.3; if (this.hang('shower', s, r.chance(0.5) ? lo : hi, 0.85) || this.hang('shower', s, r.range(lo, hi), 0.85)) break; } return; } this.wall('bath', { at: 'end' }) || this.wall('bath'); this.wall('toilet', { front: 0.4 }); const b = this.wall('basin', { front: 0.4 }); if (b) this.hang('mirror', b.side, b.s, 1.15); if (r.chance(0.5)) this.wall('washer', { at: 'end' }); if (r.chance(0.4)) this.wall('stool', { at: 'end' }); }
  wc() { this.wall('toilet', { front: 0.4, at: 'mid' }) || this.wall('toilet', { front: 0.3 }); const b = this.wall('basin', { front: 0.3 }); if (b) this.hang('mirror', b.side, b.s, 1.15); }
}
