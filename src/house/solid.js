import { around } from './around.js';
// The house as solid boxes, for walking, seeing and shooting. Doors are separate because they move.
export function solids(h) {
  const B = [], T = h.T / 2, add = (x0, y0, z0, x1, y1, z1, mat, o) => { if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4 && z1 - z0 > 1e-4) B.push({ x0, y0, z0, x1, y1, z1, mat, ...o }); };
  h.walls.forEach((w, wi) => {
    const y0 = w.f * h.FH - (w.ext ? 0.28 : 0), y1 = w.f * h.FH + h.H, t0 = w.ext ? (w.a < 0 ? w.at - h.EXT : w.at) : w.at - T, t1 = w.ext ? (w.a < 0 ? w.at : w.at + h.EXT) : w.at + T, mat = w.ext || w.thick ? 'brick' : 'stud', e = w.ext ? 0 : T;
    const box = (s0, s1, a, b, m = mat, o) => (w.axis === 'x' ? add(t0, a, s0, t1, b, s1, m, o) : add(s0, a, t0, s1, b, t1, m, o));
    const H = [...w.holes, ...h.spots.filter((o) => o.w === wi)].sort((a, b) => a.s0 - b.s0); let s = w.s0 - e;
    for (const o of H) { box(s, o.s0, y0, y1); box(o.s0, o.s1, o.y1, y1); if (o.y0 > y0 + 0.01) box(o.s0, o.s1, y0, o.y0); if (o.window === undefined && o.door === undefined) box(o.s0, o.s1, o.y0, o.y1, mat, { spot: o.id }); if (o.window !== undefined) { const m = (t0 + t1) / 2; w.axis === 'x' ? add(m - 0.01, o.y0, o.s0, m + 0.01, o.y1, o.s1, 'glass', { window: o.window, veil: h.windows[o.window].drape !== 'open' }) : add(o.s0, o.y0, m - 0.01, o.s1, o.y1, m + 0.01, 'glass', { window: o.window, veil: h.windows[o.window].drape !== 'open' }); } s = o.s1; }
    box(s, w.s1 + e, y0, y1);
  });
  const { W, D, FH, H, n, stair: st } = h;
  add(-0.3, -0.4, -0.3, W + 0.3, 0, D + 0.3, 'floor', { floor: 0 }); for (const x of [-0.3, W]) for (const z of [-0.3, D]) add(x, -0.28, z, x + 0.3, (n - 1) * FH + H, z + 0.3, 'brick'); // the corners, where two outside walls meet
  for (let f = 1; f < n; f++) { const w = h.wells.find((q) => q.f === f), a = f * FH - (FH - H), b = f * FH, o = { floor: f }; add(-0.3, a, -0.3, W + 0.3, b, w.z0, 'floor', o); add(-0.3, a, w.z1, W + 0.3, b, D + 0.3, 'floor', o); add(-0.3, a, w.z0, w.x0, b, w.z1, 'floor', o); add(w.x1, a, w.z0, W + 0.3, b, w.z1, 'floor', o); }
  add(-0.3, (n - 1) * FH + H, -0.3, W + 0.3, (n - 1) * FH + H + 0.3, D + 0.3, 'floor', { floor: n });
  for (let f = 0; f < n - 1; f++) for (let i = 0; i < st.risers - 1; i++) { const y = f * FH + (i + 1) * st.rise, z = st.a + i * st.going; add(st.x0, f === 0 ? f * FH : Math.max(f * FH, y - 0.34), z, st.x1, y, z + st.going, 'stairs', { step: 1 }); }
  // Banisters: a rail beside each flight and around the hole on the landings.
  h.rails = rails(h); const rx = st.left ? st.x1 : st.x0;
  for (const r of h.rails) { if (r.flight) for (let i = 0; i < st.risers - 1; i++) { const z = st.a + i * st.going, y = r.y0 + (i + 1) * st.rise; add(rx - 0.03, y - 0.1, z, rx + 0.03, y + 0.86, z + st.going, 'rail', { rail: 1 }); } else if (r.end) add(r.x0, r.y0, r.z - 0.03, r.x1, r.y0 + 0.95, r.z + 0.03, 'rail', { rail: 1 }); else add(rx - 0.03, r.y0, r.z0, rx + 0.03, r.y0 + 0.95, r.z1, 'rail', { rail: 1 }); }
  const MAT = { ...Object.fromEntries('range fryer steel_t sink_k fridge_k cooler icebox atm safe toolchest hood files'.split(' ').map((k) => [k, 'metal'])), ...Object.fromEntries('faregate tvm switchgear lockers console_d xray arch_d checkin kiosk_c trolley belt bagcart skip cart_k directory queue'.split(' ').map((k) => [k, 'metal'])), pillar: 'brick', mats: 'cloth', mat_g: 'cloth', rail: 'cloth', dummy: 'cloth', planter_l: 'brick', booth: 'cloth', toilet: 'tile', handbasin: 'tile', basin: 'tile', bath: 'tile', fridge: 'metal', stove: 'metal', washer: 'metal', drum: 'metal', radiator: 'metal', tv: 'glass', mirror: 'glass' }, SOFT = /^(sofa|arm|bed|day|ottoman|pillows|trash|tyres)/;
  for (const i of h.items) if (!['thin', 'small'].includes(i.form) || i.k === 'wallunit' || i.k === 'tv') for (const b of i.boxes) add(...b.slice(0, 6), b[6] || MAT[i.k] || (SOFT.test(i.k) ? 'cloth' : 'wood'), b[6] === 'glass' ? { item: i.id, pane: 1 } : { item: i.id });
  // Outside: doorstep, pavement and road.
  for (const b of around(h).boxes) add(...b); const d = h.doors[h.front]; if (!h.sg && !h.flat) { add(d.s0 - 0.25, -0.35, -0.95, d.s1 + 0.25, -0.17, -0.3, 'stone', { out: 1, step: 1 }); add(d.s0 - 0.25, -0.17, -0.62, d.s1 + 0.25, -0.02, -0.3, 'stone', { out: 1, step: 1 }); } add(d.s0, -0.02, -0.3, d.s1, 0, 0, 'stone', { step: 1 });
  return B;
}
// A coarse grid so a ray or a body only meets the boxes near it. A box with `off` is gone: a piece of wall that was blown out, a window somebody climbed through.
export class World {
  constructor(boxes, g = 1) {
    this.b = boxes; this.g = g; this.x0 = Infinity; this.y0 = Infinity; this.z0 = Infinity; let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const b of boxes) { this.x0 = Math.min(this.x0, b.x0); this.y0 = Math.min(this.y0, b.y0); this.z0 = Math.min(this.z0, b.z0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1); z1 = Math.max(z1, b.z1); }
    this.nx = Math.ceil((x1 - this.x0) / g) + 1; this.ny = Math.ceil((y1 - this.y0) / g) + 1; this.nz = Math.ceil((z1 - this.z0) / g) + 1; this.c = Array.from({ length: this.nx * this.ny * this.nz }, () => []); this.stamp = new Int32Array(boxes.length); this.tick = 0;
    boxes.forEach((b, i) => { for (let x = this.ix(b.x0); x <= this.ix(b.x1); x++) for (let y = this.iy(b.y0); y <= this.iy(b.y1); y++) for (let z = this.iz(b.z0); z <= this.iz(b.z1); z++) this.c[(x * this.ny + y) * this.nz + z].push(i); });
  }
  // One more box, for what this raid brings with it.
  put(b) { const i = this.b.length; this.b.push(b); const s = new Int32Array(i + 1); s.set(this.stamp); this.stamp = s; for (let x = this.ix(b.x0); x <= this.ix(b.x1); x++) for (let y = this.iy(b.y0); y <= this.iy(b.y1); y++) for (let z = this.iz(b.z0); z <= this.iz(b.z1); z++) this.c[(x * this.ny + y) * this.nz + z].push(i); return b; }
  ix(v) { return Math.max(0, Math.min(this.nx - 1, Math.floor((v - this.x0) / this.g))); } iy(v) { return Math.max(0, Math.min(this.ny - 1, Math.floor((v - this.y0) / this.g))); } iz(v) { return Math.max(0, Math.min(this.nz - 1, Math.floor((v - this.z0) / this.g))); }
  near(x0, y0, z0, x1, y1, z1, fn) { const t = ++this.tick; for (let x = this.ix(x0); x <= this.ix(x1); x++) for (let y = this.iy(y0); y <= this.iy(y1); y++) for (let z = this.iz(z0); z <= this.iz(z1); z++) for (const i of this.c[(x * this.ny + y) * this.nz + z]) if (this.stamp[i] !== t) { this.stamp[i] = t; const b = this.b[i]; if (!b.off && b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0 && b.z0 < z1 && b.z1 > z0) fn(b, i); } }
  // First box a ray meets: {t, b, n:[x,y,z]} or null. skip(b) lets the caller look through things.
  ray(ox, oy, oz, dx, dy, dz, max = 60, skip) {
    const g = this.g, t = ++this.tick, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = Math.abs(1 / dx), ay = Math.abs(1 / dy), az = Math.abs(1 / dz); let x = this.ix(ox), y = this.iy(oy), z = this.iz(oz), best = max, hit = null, axis = 0;
    let tx = dx ? ((sx > 0 ? this.x0 + (x + 1) * g : this.x0 + x * g) - ox) / dx : Infinity, ty = dy ? ((sy > 0 ? this.y0 + (y + 1) * g : this.y0 + y * g) - oy) / dy : Infinity, tz = dz ? ((sz > 0 ? this.z0 + (z + 1) * g : this.z0 + z * g) - oz) / dz : Infinity, at = 0;
    for (let k = 0; k < 200; k++) {
      for (const i of this.c[(x * this.ny + y) * this.nz + z]) {
        if (this.stamp[i] === t) continue; this.stamp[i] = t; const b = this.b[i]; if (b.off || (skip && skip(b))) continue;
        let n = 0, f = best, a = 0;
        if (dx) { let p = (b.x0 - ox) / dx, q = (b.x1 - ox) / dx; if (p > q) { const w = p; p = q; q = w; } if (p > n) { n = p; a = 0; } if (q < f) f = q; } else if (ox < b.x0 || ox > b.x1) continue;
        if (dy) { let p = (b.y0 - oy) / dy, q = (b.y1 - oy) / dy; if (p > q) { const w = p; p = q; q = w; } if (p > n) { n = p; a = 1; } if (q < f) f = q; } else if (oy < b.y0 || oy > b.y1) continue;
        if (dz) { let p = (b.z0 - oz) / dz, q = (b.z1 - oz) / dz; if (p > q) { const w = p; p = q; q = w; } if (p > n) { n = p; a = 2; } if (q < f) f = q; } else if (oz < b.z0 || oz > b.z1) continue;
        if (n <= f && n < best && n > 0) { best = n; hit = b; axis = a; }
      }
      at = Math.min(tx, ty, tz); if (at > best || at === Infinity) break; if (at === tx) { x += sx; tx += ax * g; if (x < 0 || x >= this.nx) break; } else if (at === ty) { y += sy; ty += ay * g; if (y < 0 || y >= this.ny) break; } else { z += sz; tz += az * g; if (z < 0 || z >= this.nz) break; }
    }
    return hit ? { t: best, b: hit, n: [axis === 0 ? -sx : 0, axis === 1 ? -sy : 0, axis === 2 ? -sz : 0] } : null;
  }
}
export function rails(h) {
  const st = h.stair, { FH, n } = h, x = st.left ? st.x1 : st.x0, z0 = st.a, z1 = st.a + st.run, L = [];
  for (let f = 0; f < n; f++) { if (f < n - 1) L.push({ f, x, z0, z1, y0: f * FH, y1: (f + 1) * FH, flight: true }); if (f > 0) { L.push({ f, x, z0, z1, y0: f * FH, y1: f * FH }); if (f === n - 1) L.push({ f, z: z0, x0: st.x0, x1: st.x1, y0: f * FH, y1: f * FH, end: true }); } }
  return L;
}
