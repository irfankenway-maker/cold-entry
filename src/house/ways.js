// More ways in than the front door: a back door, windows you can smash and climb through, a window you can reach on a rope from the roof, and places where a charge opens an inside wall.
// They have their own dice. The back door and one place in a wall per floor are picked before the furniture comes in, so nothing stands there. No drawing here.
import { rng } from '../rng.js';
import { DH } from './size.js';
export const BW = 0.9, HOLE = [0.95, 2.02]; // how wide the back door is, and how wide and high a hole in a wall gets
const WET = ['bathroom', 'wc'], hits = (b, x0, x1, y0, y1, z0, z1) => b[0] < x1 && b[3] > x0 && b[1] < y1 && b[4] > y0 && b[2] < z1 && b[5] > z0, own = (h, k) => rng(h.seed * 97 + k), isLane = (h) => h.yard === 'lane' || h.yard === 'drill';
// How far everything stands open, in the order the light knows it: doors, then windows (broken or not), then places in walls (blown open or not).
export const opens = (h) => [...h.doors.map((d) => d.open), ...h.windows.map((w) => (w.broken ? 1 : 0)), ...h.spots.map((s) => (s.open ? Math.PI / 2 : 0))];
// Everything whole again, for another go.
export function mend(h) { for (const s of h.spots) s.open = false; for (const w of h.windows) w.broken = w.through = false; }
// Is this part of a room empty, from the floor to head height?
function bare(h, x0, x1, z0, z1, y, thin = true) { return !h.items.some((i) => (thin || !['thin', 'small'].includes(i.form)) && (i.boxes.length ? i.boxes.some((b) => hits(b, x0, x1, y + 0.02, y + 2.05, z0, z1)) : i.y < y + 2.05 && i.y > y - 0.05 && i.foot && i.foot.x0 < x1 && i.foot.x1 > x0 && i.foot.z0 < z1 && i.foot.z1 > z0)); }
// The leaf of a door swings here.
const leaf = (d) => { const w = d.s1 - d.s0, hs = d.hinge ? d.s1 : d.s0, L = []; for (let i = 0; i <= 6; i++) { const k = (i / 6) * w; L.push(d.axis === 'x' ? [d.at + d.into * k, hs] : [hs, d.at + d.into * k]); } return L; };
// The back door: into the kitchen if there is one at the back, and near a corner so a window still fits beside it. Before the windows are cut.
export function backDoor(h) {
  h.back = null; if (h.flat || isLane(h)) return; const r = own(h, 4441), { D } = h, want = { kitchen: 0, utility: 0.5, hall: 0.8, dining: 1.4, living: 2, storage: 4, garage: 3, office: 3.5, cold: 6, shop: 2, gate: 1 }; let best = null;
  for (const w of h.walls) {
    if (!w.ext || w.party || w.f !== 0 || w.axis !== 'z' || w.at !== D) continue; const q = h.rooms[w.a], i = q.in; if (WET.includes(q.type) || q.shelter) continue; const s0 = Math.max(w.s0, i.x0) + 0.14, s1 = Math.min(w.s1, i.x1) - 0.14;
    for (let s = s0; s + BW <= s1 + 1e-6; s += 0.1) for (const hinge of [0, 1]) {
      const e = s + BW, d = { axis: 'z', at: D, s0: s, s1: e, hinge, into: -1 }; let c = (want[q.type] ?? 5) + r() * 0.3 + Math.min(s - i.x0, i.x1 - e) * 0.5 + (hinge ? i.x1 - e : s - i.x0) * 0.1;
      for (const id of q.doors) { const o = h.doors[id], m = [(o.s0 + o.s1) / 2, o.at]; if (o.axis === 'x') m.reverse(); let g = 9; for (const [x, z] of leaf(d)) g = Math.min(g, Math.hypot(x - m[0], z - m[1])); if (g < 0.75) c += (0.75 - g) * 12; if (o.axis === 'x' && o.s1 > D - 0.98) c += 3; } if (!best || c < best.c) best = { c, s, hinge, w, q };
    }
  }
  if (!best) return; const { w, q, s } = best, d = { id: h.doors.length, kind: 'back', axis: 'z', at: D, s0: s, s1: s + BW, y0: 0, y1: DH, f: 0, a: q.id, b: -1, ext: true, hinge: best.hinge, into: -1, open: 0 }; h.doors.push(d); w.holes.push({ s0: d.s0, s1: d.s1, y0: 0, y1: d.y1, door: d.id }); q.doors.push(d.id); h.back = d.id;
}
// Places in walls kept free of furniture (before furnish), then more where it happens to be free, and the windows (after).
export function reserve(h) { h.spots = []; if (h.yard === 'drill') return; walls(h, own(h, 911), h.big ? 2 : 1, false); }
export function ways(h) {
  h.climb = []; h.rope = null; h.ropes = []; const lane = isLane(h); if (h.yard === 'drill') return h; walls(h, own(h, 77), h.big ? 3 : 2, true);
  if (!h.flat && !lane && (h.land || h.place === 'town')) for (const w of h.windows) if (w.f === 0 && w.axis === 'z' && climbs(h, w)) h.climb.push(w.id); if (!lane) rope(h, own(h, 12)); return h;
}
// Low and wide enough for a man with a gun, with room to stand on both sides.
function climbs(h, w) { const y = w.y0 - w.f * h.FH; return y < 1.35 && w.s1 - w.s0 > 0.55 && w.y1 - w.y0 > 0.7 && !WET.includes(h.rooms[w.room].type) && (w.at === 0 || h.back !== null) && free(h, w); }
// Nothing taller than the sill right behind it: a cooker you can climb over, a microwave oven you cannot.
function free(h, w) { const e = 0.75, z0 = w.at === 0 ? 0 : w.at - e, z1 = w.at === 0 ? e : w.at; return !h.items.some((i) => i.form !== 'thin' && (i.boxes.length ? i.boxes : i.foot ? [[i.foot.x0, i.y, i.foot.z0, i.foot.x1, i.y + 0.25, i.foot.z1]] : []).some((b) => hits(b, w.s0 + 0.05, w.s1 - 0.05, Math.max(w.y0, w.f * h.FH + 0.95) + 0.03, w.y1, z0, z1))); }
// The rope from the roof passes one window on the top floor, and those under it. You look in through them on the way down, so their curtains are open.
function rope(h, r) {
  const f = h.n - 1, ok = (w) => w.axis === 'z' && w.at === h.D && w.s1 - w.s0 > 0.7 && w.y1 - w.y0 > 0.95 && free(h, w) && !WET.includes(h.rooms[w.room].type) && !h.rooms[w.room].shelter, mid = (w) => (w.s0 + w.s1) / 2, L = h.windows.filter((w) => w.f === f && ok(w)); if (!(h.flat || h.n > 1) || !L.length) return;
  const w = r.pick(L); h.rope = w.id; h.ropes = h.windows.filter((o) => ok(o) && Math.abs(mid(o) - mid(w)) < 0.45).map((o) => o.id); for (const id of h.ropes) h.windows[id].drape = 'open';
}
// A wall between two rooms, with nothing on it or in front of it, at most one for a pair of rooms. Near a corner, so the furniture still finds a place.
function walls(h, r, each, late) {
  const L = [], big = (q) => (q.x1 - q.x0) * (q.z1 - q.z0); h.walls.forEach((w, wi) => {
    if (w.ext || w.thick || h.spots.some((o) => o.w === wi)) return; const A = h.rooms[w.a], B = h.rooms[w.b], [hw, hh] = HOLE; if (WET.includes(A.type) || WET.includes(B.type) || A.of === B.id || B.of === A.id || h.spots.some((o) => (o.a === w.a && o.b === w.b) || (o.a === w.b && o.b === w.a))) return; const ax = w.axis === 'x', y = w.f * h.FH, st = h.stair, s0 = Math.max(w.s0, ax ? Math.max(A.in.z0, B.in.z0) : Math.max(A.in.x0, B.in.x0)) + 0.25, s1 = Math.min(w.s1, ax ? Math.min(A.in.z1, B.in.z1) : Math.min(A.in.x1, B.in.x1)) - 0.25; let best = null;
    for (let s = s0; s + hw <= s1 + 1e-6; s += 0.1) {
      const e = s + hw; if (w.holes.some((o) => s < o.s1 + 0.42 && e > o.s0 - 0.42)) continue; const z = (a, d0, d1) => (ax ? [w.at + d0, w.at + d1, s - a, e + a] : [s - a, e + a, w.at + d0, w.at + d1]); if (late && !bare(h, ...z(0.05, -0.85, 0.85), y)) continue;
      if (h.n > 1) { const [x0, x1, z0, z1] = z(0.1, -0.9, 0.9); if (x0 < st.x1 && x1 > st.x0 && z0 < st.a + st.run + 0.3 && z1 > st.a - 0.3) continue; } const [lx0, lx1, lz0, lz1] = z(0.05, -0.75, 0.75), shut = [w.a, w.b].some((id) => h.rooms[id].doors.some((i) => h.doors[i].into && leaf(h.doors[i]).some(([x, z]) => x > lx0 && x < lx1 && z > lz0 && z < lz1))), c = Math.min(s - s0, s1 - e) + r() * 0.4 + (shut ? 9 : 0); if (!best || c < best.c) best = { c, s }; // an open door in front of the hole would be in the way
    }
    if (best) L.push({ w: wi, f: w.f, axis: w.axis, at: w.at, s0: best.s, s1: best.s + hw, y0: y, y1: y + hh, a: w.a, b: w.b, k: r() + (Math.min(big(A), 20) + Math.min(big(B), 20)) * 0.03 + (w.holes.length ? 0 : 0.6) - (A.type === 'hall' || B.type === 'hall' ? 0.4 : 0) - (best.c > 8 ? 1.5 : 0) });
  });
  L.sort((a, b) => b.k - a.k); for (const s of L) if (h.spots.filter((o) => o.f === s.f).length < each) { delete s.k; s.id = h.spots.length; h.spots.push(s); }
}
