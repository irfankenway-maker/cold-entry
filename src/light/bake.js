// Works out how light travels in one house. The rays are traced once and remembered, so opening a door or breaking a lamp only needs a quick sum.
import { charts, SIZE, ROWS } from './charts.js';
import { Tracer } from './trace.js';
import { solids } from '../house/solid.js';
import { around, outsideLamps } from '../house/around.js';
import { hourOf, isDay, skyTable, skyWay } from '../house/hours.js';
export { outsideLamps };
export const NY = 4, PW = 72; const RAYS = 40, PRAYS = 96;
const hash = (n) => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
const beam = (k, up) => (k === 'lamp_table' || k === 'lamp_floor' ? 0.4 + 1.5 * Math.max(0, Math.min(1, (Math.abs(up) - 0.78) * 7)) : k === 'lamp_ceiling' ? 0.5 + 0.9 * Math.max(0, Math.min(1, (Math.abs(up) - 0.6) * 6)) : k === 'lamp_desk' ? (up < 0 ? 0.1 : 1) : 1);
export function setup(h) {
  const C = charts(h), solid = [], own = [], boxes = solids(h), nT = SIZE * ROWS, extra = []; const ex = new Map(), exId = (key, x, y, z, room, alb) => { if (!ex.has(key)) { ex.set(key, extra.length); extra.push({ x, y, z, room, alb }); } return nT + ex.get(key); };
  const roomAt = (f, x, z) => { for (const q of h.rooms) if (q.f === f && x > q.x0 - 1e-3 && x < q.x1 + 1e-3 && z > q.z0 - 1e-3 && z < q.z1 + 1e-3) return q; return null; }, WOOD = [0.2, 0.13, 0.08], CLOTH = [0.3, 0.27, 0.23], PALE = [0.6, 0.6, 0.58];
  for (const b of boxes) { if (b.rail || b.spot !== undefined || (b.mat === 'glass' && (b.window !== undefined || b.pane))) continue; solid.push(b); if (b.item !== undefined) { const i = h.items[b.item]; own.push(exId('i' + b.item, i.x, i.foot ? Math.max(...i.boxes.map((q) => q[4])) + 0.12 : b.y1, i.z, i.room, b.mat === 'cloth' ? CLOTH : b.mat === 'tile' || b.mat === 'metal' ? PALE : WOOD)); } else if (b.mat === 'stairs') { const f = Math.floor((b.y1 - 0.01) / h.FH), z = (b.z0 + b.z1) / 2; own.push(exId('s' + b.y1 + z, (b.x0 + b.x1) / 2, b.y1 + 0.2, z, h.rooms.find((q) => q.f === f && q.st).id, [0.22, 0.16, 0.12])); } else own.push(-1); }
  const day = isDay(h.time), gain = hourOf(h).in, wins = [], holes = [], fix = []; for (const d of h.doors) { const m = d.ext ? d.at + (d.b < 0 ? 0.05 : -0.05) : d.at, e = 0.004, a = { y0: d.y0, y1: d.y1, s0: d.s0, s1: d.s1, axis: d.axis, hinge: d.hinge, id: holes.length }; Object.assign(a, d.axis === 'x' ? { x0: m - e, x1: m + e, z0: d.s0, z1: d.s1 } : { z0: m - e, z1: m + e, x0: d.s0, x1: d.s1 }); holes.push(a); fix.push(d.kind === 'arch' ? 1 : -1); }
  for (const w of h.windows) { const o = w.a < 0 ? -1 : 1, m = w.at + o * h.EXT * 0.5, e = 0.004, a = { y0: w.y0, y1: w.y1, s0: w.s0, s1: w.s1, axis: w.axis, hinge: 0, id: holes.length }; Object.assign(a, w.axis === 'x' ? { x0: m - e, x1: m + e, z0: w.s0, z1: w.s1 } : { z0: m - e, z1: m + e, x0: w.s0, x1: w.s1 }); wins.push({ w, id: a.id, room: o < 0 ? w.b : w.a }); holes.push(a); fix.push((w.drape === 'open' ? 0.8 : w.drape === 'blind' ? 0.3 : w.drape === 'shut' ? 0.03 : 0.5) * gain); }
  for (const s of h.spots) { const e = 0.004, a = { y0: s.y0, y1: s.y1, s0: s.s0, s1: s.s1, axis: s.axis, hinge: 0, id: holes.length }; Object.assign(a, s.axis === 'x' ? { x0: s.at - e, x1: s.at + e, z0: s.s0, z1: s.s1 } : { z0: s.at - e, z1: s.at + e, x0: s.s0, x1: s.s1 }); holes.push(a); fix.push(-1); } // a wall that can be blown open is a door that has never been opened
  // Texels.
  const px = new Float32Array(nT), py = new Float32Array(nT), pz = new Float32Array(nT), ci = new Int16Array(nT).fill(-1), live = []; const tr = new Tracer(solid, holes);
  for (const c of C.list) for (let j = 0; j < c.py; j++) for (let i = 0; i < c.px; i++) { const u = Math.min(c.w - 0.012, Math.max(0.012, (i / (c.px - 1)) * c.w)), v = Math.min(c.h - 0.012, Math.max(0.012, (j / (c.py - 1)) * c.h)), t = (c.y + j) * SIZE + c.x + i; px[t] = c.o[0] + c.U[0] * u + c.V[0] * v + c.n[0] * 0.006; py[t] = c.o[1] + c.U[1] * u + c.V[1] * v + c.n[1] * 0.006; pz[t] = c.o[2] + c.U[2] * u + c.V[2] * v + c.n[2] * 0.006; ci[t] = c.id; if (!tr.inside(px[t], py[t], pz[t])) live.push(t); }
  // Which texel a ray landed on.
  const by = h.rooms.map(() => ({ floor: null, ceiling: null, x1: [], 'x-1': [], z1: [], 'z-1': [] })), outC = []; for (const c of C.list) { if (c.room === C.out) outC.push(c); else if (c.part !== 'wall') by[c.room][c.part] = c; else by[c.room][(c.n[0] ? 'x' + c.n[0] : 'z' + c.n[2])].push(c); }
  const tex = (c, x, y, z) => { const u = (x - c.o[0]) * c.U[0] + (y - c.o[1]) * c.U[1] + (z - c.o[2]) * c.U[2], v = (x - c.o[0]) * c.V[0] + (y - c.o[1]) * c.V[1] + (z - c.o[2]) * c.V[2], i = Math.round((u / c.w) * (c.px - 1)), j = Math.round((v / c.h) * (c.py - 1)); return i < 0 || j < 0 || i >= c.px || j >= c.py ? -1 : (c.y + j) * SIZE + c.x + i; };
  const land = (x, y, z, dx, dy, dz) => {
    const k = tr.hit; if (own[k] >= 0) return own[k]; const a = tr.axis, nx = a === 0 ? (dx > 0 ? -1 : 1) : 0, ny = a === 1 ? (dy > 0 ? -1 : 1) : 0, nz = a === 2 ? (dz > 0 ? -1 : 1) : 0, X = x + nx * 0.02, Y = y + ny * 0.02, Z = z + nz * 0.02;
    if (X > 0 && X < h.W && Z > 0 && Z < h.D && Y > -0.01) { const q = roomAt(Math.min(h.n - 1, Math.floor(Y / h.FH)), X, Z); if (!q) return -1; const s = by[q.id]; if (ny) return tex(ny > 0 ? s.floor : s.ceiling, x, y, z); for (const c of s[nx ? 'x' + nx : 'z' + nz]) { const t = tex(c, x, y, z); if (t >= 0) return t; } return -1; }
    for (const c of outC) { if (c.n[0] !== nx || c.n[1] !== ny || c.n[2] !== nz || Math.abs((x - c.o[0]) * nx + (y - c.o[1]) * ny + (z - c.o[2]) * nz) > 0.06) continue; const t = tex(c, x, y, z); if (t >= 0) return t; } return -1;
  };
  // Probes: a small grid of light samples in the air of every room, and one for the street.
  const P = [], pr = []; let X = 0, Y = 0, row = 0; for (const q of [...h.rooms.map((r) => ({ x0: r.in.x0, x1: r.in.x1, z0: r.in.z0, z1: r.in.z1, y0: r.y + 0.12, y1: r.y + 2.45, s: 0.5 })), around(h).probe, ...(around(h).back ? [around(h).back.probe] : [])]) { const w = q.x1 - q.x0, d = q.z1 - q.z0, nx = Math.max(2, Math.ceil(w / q.s) + 1), nz = Math.max(2, Math.ceil(d / q.s) + 1), m = Math.min(0.16, w / 8); if (X + nx > PW) { X = 0; Y += row; row = 0; } pr.push({ ...q, x0: q.x0 + m, x1: q.x1 - m, z0: q.z0 + m, z1: q.z1 - m, nx, nz, X, Y, at: P.length / 3 }); const r = pr[pr.length - 1]; for (let j = 0; j < nz; j++) for (let k = 0; k < NY; k++) for (let i = 0; i < nx; i++) P.push(r.x0 + ((r.x1 - r.x0) * i) / (nx - 1), r.y0 + ((r.y1 - r.y0) * k) / (NY - 1), r.z0 + ((r.z1 - r.z0) * j) / (nz - 1)); X += nx; row = Math.max(row, nz); }
  const lamps = [...h.lamps, ...outsideLamps(h)]; return { h, C, tr, px, py, pz, ci, live: Int32Array.from(live), land, extra, nT, P: Float32Array.from(P), pr, PH: Y + row, fix, gain, lamps, wins: day ? wins : [], sky: skyTable(h), most: hourOf(h).most, fill: hourOf(h).fill };
}
// Lamp light that reaches a point. fn(lamp, strength, code0, code1, dx, dy, dz)
function direct(s, x, y, z, nx, ny, nz, seed, fn) {
  const tr = s.tr; for (let l = 0; l < s.lamps.length; l++) {
    const L = s.lamps[l]; let dx = L.x - x, dy = L.y - y, dz = L.z - z; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = nx === undefined ? 1 : (dx * nx + dy * ny + dz * nz) / d; if (c <= 0.004 || L.power / d2 < 0.0025) continue; if (!L.out && Math.abs(dy) > 5.5) continue;
    const N = L.out ? 3 : nx === undefined ? 2 : 5; let a0 = -1, a1 = 0, w = 0; const flush = () => { if (w > 0) fn(l, w, a0, a1, dx / d, dy / d, dz / d); };
    for (let k = 0; k < N; k++) { const r1 = hash(seed * 131 + l * 17 + k * 7) * 2 - 1, r2 = hash(seed * 71 + l * 29 + k * 13) * 2 - 1, r3 = hash(seed * 37 + l * 41 + k * 19) * 2 - 1, ex = dx + r1 * L.rad, ey = dy + r2 * L.rad, ez = dz + r3 * L.rad, e = Math.hypot(ex, ey, ez); if (tr.ray(x, y, z, ex / e, ey / e, ez / e, e - L.rad - 0.06) >= 0) continue; const v = (c / Math.max(L.k === 'strip' ? 0.8 : 0.12, d2)) * beam(L.k, dy / d) / N; if (tr.c0 !== a0 || tr.c1 !== a1) { flush(); a0 = tr.c0; a1 = tr.c1; w = 0; } w += v; }
    flush();
  }
}
// By day most light in a room comes through its own windows. Rays are aimed at them, which gives smooth walls where chance alone would leave blotches. fn(what they see, strength, code0, code1, dx, dy, dz)
function portals(s, x, y, z, nx, ny, nz, room, seed, N, fn) {
  const tr = s.tr; for (const v of s.wins) {
    if (v.room !== room) continue; const w = v.w, ax = w.axis === 'x', da = ax ? x - w.at : z - w.at; if (Math.abs(da) < 0.01) continue; const W = w.s1 - w.s0, H = w.y1 - w.y0, r1 = hash(seed * 13 + v.id * 7), r2 = hash(seed * 29 + v.id * 11);
    for (let k = 0; k < N; k++) {
      const a = w.s0 + (W * (k + r1)) / N, dy = w.y0 + H * ((k * 0.618034 + r2) % 1) - y, dx = ax ? w.at - x : a - x, dz = ax ? a - z : w.at - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), X = dx / d, Y = dy / d, Z = dz / d, c = nx === undefined ? 1 : X * nx + Y * ny + Z * nz; if (c <= 0.004) continue;
      const hit = tr.ray(x, y, z, X, Y, Z, 60), T = tr.t, c0 = tr.c0, c1 = tr.c1; if (T < d + 0.02) continue; const to = hit < 0 ? -skyWay(X, Y, Z) : 10 + s.land(x + X * T, y + Y * T, z + Z * T, X, Y, Z); if (to === 9 && hit >= 0) continue; fn(to, Math.min(0.5, (c * Math.abs(da / d) * W * H) / (3.14159 * d2)) / N, c0, c1, X, Y, Z);
    }
  }
}
// Did a ray from this room leave through one of its own windows? Then the aimed rays have counted it already.
const own = (s, room, c) => c > 0 && s.wins.some((v) => v.id === (c - 1) >> 3 && v.room === room);
// Traces part of the texels (a..b of live) and part of the probes. Plain arrays come back so that several helpers can share the work.
export function traceTexels(s, a, b) {
  const n = b - a, hit = new Int32Array(n * RAYS), code = new Uint16Array(n * RAYS * 2), D = [], W = [], day = s.wins.length > 0; let q = 0; const ga = 2.399963;
  for (let i = a; i < b; i++) {
    const t = s.live[i], c = s.C.list[s.ci[t]], N = c.n, x = s.px[t], y = s.py[t], z = s.pz[t], rot = hash(t) * 6.2832, off = hash(t + 99991);
    for (let k = 0; k < RAYS; k++, q++) { const r = Math.sqrt((k + off) / RAYS), f = k * ga + rot, p = r * Math.cos(f), o = r * Math.sin(f), u = Math.sqrt(Math.max(0, 1 - r * r)), dx = c.U[0] * p + c.V[0] * o + N[0] * u, dy = c.U[1] * p + c.V[1] * o + N[1] * u, dz = c.U[2] * p + c.V[2] * o + N[2] * u; const h = s.tr.ray(x, y, z, dx, dy, dz, 60), T = s.tr.t; hit[q] = h < 0 ? skyWay(dx, dy, dz) : s.land(x + dx * T, y + dy * T, z + dz * T, dx, dy, dz); code[q * 2] = s.tr.c0; code[q * 2 + 1] = s.tr.c1; if (day && s.tr.c0 && (own(s, c.room, s.tr.c0) || own(s, c.room, s.tr.c1))) hit[q] = -1; }
    direct(s, x, y, z, N[0], N[1], N[2], t, (l, w, c0, c1) => D.push(i, l, w, c0, c1)); if (day) portals(s, x, y, z, N[0], N[1], N[2], c.room, t, 6, (to, w, c0, c1) => W.push(t, to, w, c0, c1));
  }
  return { a, b, hit, code, D: Float32Array.from(D), W: Float32Array.from(W) };
}
export function traceProbes(s, a, b) {
  const n = b - a, hit = new Int32Array(n * PRAYS), code = new Uint16Array(n * PRAYS * 2), D = [], W = [], day = s.wins.length > 0; let q = 0; const dir = ballDirs();
  for (let i = a; i < b; i++) { const room = day ? s.pr.findIndex((r) => i >= r.at && i < r.at + r.nx * r.nz * NY) : -1, x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2]; for (let k = 0; k < PRAYS; k++, q++) { const dx = dir[k * 3], dy = dir[k * 3 + 1], dz = dir[k * 3 + 2], h = s.tr.ray(x, y, z, dx, dy, dz, 60), T = s.tr.t; hit[q] = h < 0 ? skyWay(dx, dy, dz) : s.land(x + dx * T, y + dy * T, z + dz * T, dx, dy, dz); code[q * 2] = s.tr.c0; code[q * 2 + 1] = s.tr.c1; if (day && s.tr.c0 && (own(s, room, s.tr.c0) || own(s, room, s.tr.c1))) hit[q] = -1; } direct(s, x, y, z, undefined, 0, 0, i + 500000, (l, w, c0, c1, dx, dy, dz) => D.push(i, l, w, c0, c1, dx, dy, dz)); if (day) portals(s, x, y, z, undefined, 0, 0, room, i + 700000, 8, (to, w, c0, c1, dx, dy, dz) => W.push(i, to, w, c0, c1, dx, dy, dz)); }
  return { a, b, hit, code, D: Float32Array.from(D), W: Float32Array.from(W) };
}
const ballDirs = () => { const o = new Float32Array(PRAYS * 3); for (let k = 0; k < PRAYS; k++) { const y = 1 - (2 * (k + 0.5)) / PRAYS, r = Math.sqrt(1 - y * y), a = k * 2.399963; o[k * 3] = r * Math.cos(a); o[k * 3 + 1] = y; o[k * 3 + 2] = r * Math.sin(a); } return o; };
export class Light {
  constructor(s, TT, PP) {
    this.s = s; this.TT = TT; this.PP = PP; const n = s.nT + s.extra.length; this.alb = new Float32Array(n * 3); for (const t of s.live) { const a = s.C.list[s.ci[t]].alb; this.alb.set(a, t * 3); } s.extra.forEach((e, i) => this.alb.set(e.alb, (s.nT + i) * 3)); this.G = new Float32Array(n * 3); this.B = new Float32Array(n * 3); this.dir = ballDirs(); this.np = s.P.length / 3; this.sh = new Float32Array(this.np * 12); this.pass = new Float32Array(1 + s.fix.length * 8); this.on = s.lamps.map((l) => (l.on ? 1 : 0));
  }
  // open: angle of each door, then 1 for each broken window, then a right angle for each hole in a wall (opens() in ways.js). Fills G (light on each texel) and sh (light in the air).
  solve(open, on = this.on, turns = 3) {
    on = this.s.lamps.map((l, i) => (on[i] === -1 ? 0 : l.out ? 1 : on[i] || 0)); // lamps outside always burn, unless a -1 puts them out
    const { s, TT, PP, alb, G, B, sh, dir, pass } = this, nT = s.nT, sky = s.sky, most = s.most; pass[0] = 1; for (let i = 0; i < s.fix.length; i++) for (let k = 0; k < 8; k++) { const f = s.fix[i], c = Math.cos(Math.min(Math.PI / 2, open[i] || 0)); pass[1 + i * 8 + k] = f >= 0 ? (f < 0.85 * s.gain && open[i] > 0.02 ? 0.85 * s.gain : f) : Math.max(0.004, Math.min(1, ((k + 0.5) / 8 - c) * 8 + 0.5) * (open[i] > 0.02 ? 1 : 0)); }
    const E = this.E || (this.E = new Float32Array(G.length)); E.fill(0); if (s.wins.length) for (const t of s.live) if (s.C.list[s.ci[t]].room < s.h.rooms.length) for (let k = 0; k < 3; k++) E[t * 3 + k] = s.fill[k]; const col = s.lamps.map((l) => l.color.map((c) => c * l.power));
    for (const T of TT) { const D = T.D; for (let i = 0; i < D.length; i += 5) { const l = D[i + 1]; if (!on[l]) continue; const w = D[i + 2] * pass[D[i + 3]] * pass[D[i + 4]] * on[l], t = s.live[D[i]] * 3, c = col[l]; E[t] += c[0] * w; E[t + 1] += c[1] * w; E[t + 2] += c[2] * w; } }
    const Dp = new Float32Array(this.np * 12); for (const T of PP) { const D = T.D; for (let i = 0; i < D.length; i += 8) { const l = D[i + 1]; if (!on[l]) continue; const w = D[i + 2] * pass[D[i + 3]] * pass[D[i + 4]] * on[l] * 0.25, p = D[i] * 12, c = col[l]; for (let k = 0; k < 3; k++) { const v = c[k] * w; Dp[p + k] += v; Dp[p + 3 + k] += v * D[i + 5]; Dp[p + 6 + k] += v * D[i + 6]; Dp[p + 9 + k] += v * D[i + 7]; } } }
    if (s.wins.length) { const n = s.pr[s.h.rooms.length].at; for (let p = 0; p < n; p++) for (let k = 0; k < 3; k++) Dp[p * 12 + k] += s.fill[k]; }
    if (!this.warm) { G.set(E); this.warm = 1; }
    for (let turn = 0; turn < turns; turn++) {
      for (let i = 0; i < B.length; i++) B[i] = alb[i] * Math.min(most, G[i]);
      if (turn === turns - 1 || turn === 0) { // light in the air, and from it the furniture's own glow
        sh.set(Dp); for (const T of PP) { let q = 0; for (let i = T.a; i < T.b; i++) { const p = i * 12; for (let k = 0; k < PRAYS; k++, q++) { const h = T.hit[q]; if (h === -1) continue; const w = (pass[T.code[q * 2]] * pass[T.code[q * 2 + 1]]) / PRAYS; if (w <= 0) continue; const j = h * 3; let r, g, b; if (h < 0) { const K = sky[-h]; r = K[0] * w; g = K[1] * w; b = K[2] * w; } else { r = B[j] * w; g = B[j + 1] * w; b = B[j + 2] * w; } const x = dir[k * 3], y = dir[k * 3 + 1], z = dir[k * 3 + 2]; sh[p] += r; sh[p + 1] += g; sh[p + 2] += b; sh[p + 3] += r * x; sh[p + 4] += g * x; sh[p + 5] += b * x; sh[p + 6] += r * y; sh[p + 7] += g * y; sh[p + 8] += b * y; sh[p + 9] += r * z; sh[p + 10] += g * z; sh[p + 11] += b * z; } } const W = T.W; for (let i = 0; i < W.length; i += 8) { const p = W[i] * 12, to = W[i + 1], w = W[i + 2] * pass[W[i + 3]] * pass[W[i + 4]] * 0.25; for (let k = 0; k < 3; k++) { const v = (to < 10 ? sky[to][k] : B[(to - 10) * 3 + k]) * w; sh[p + k] += v; sh[p + 3 + k] += v * W[i + 5]; sh[p + 6 + k] += v * W[i + 6]; sh[p + 9 + k] += v * W[i + 7]; } } }
        s.extra.forEach((e, i) => { const v = air(s.pr[e.room], sh, e.x, e.y, e.z), t = (nT + i) * 3; for (let k = 0; k < 3; k++) { G[t + k] = v[k] + 2 * Math.max(0, v[6 + k]); B[t + k] = alb[t + k] * G[t + k]; } }); if (turn === turns - 1 && turns > 1) break;
      }
      for (const T of TT) { let q = 0; for (let i = T.a; i < T.b; i++) { let r = 0, g = 0, b = 0; for (let k = 0; k < RAYS; k++, q++) { const h = T.hit[q]; if (h === -1) continue; const w = pass[T.code[q * 2]] * pass[T.code[q * 2 + 1]]; if (h < 0) { const K = sky[-h]; r += K[0] * w; g += K[1] * w; b += K[2] * w; } else { const j = h * 3; r += B[j] * w; g += B[j + 1] * w; b += B[j + 2] * w; } } const t = s.live[i] * 3; G[t] = E[t] + r / RAYS; G[t + 1] = E[t + 1] + g / RAYS; G[t + 2] = E[t + 2] + b / RAYS; } const W = T.W; for (let i = 0; i < W.length; i += 5) { const t = W[i] * 3, to = W[i + 1], w = W[i + 2] * pass[W[i + 3]] * pass[W[i + 4]]; for (let k = 0; k < 3; k++) G[t + k] += (to < 10 ? sky[to][k] : B[(to - 10) * 3 + k]) * w; } }
    }
    return this;
  }
  // Half-float pictures for the graphics card. Hidden texels borrow from their neighbours, and the soft part is smoothed.
  pictures() {
    const { s, G, E } = this, nT = s.nT, I = new Float32Array(nT * 3), W = new Uint8Array(nT); for (const t of s.live) { W[t] = 1; for (let k = 0; k < 3; k++) I[t * 3 + k] = G[t * 3 + k] - E[t * 3 + k]; }
    const O = new Float32Array(nT * 3), E2 = new Float32Array(nT * 3), blur = (A, R, keep) => { for (const c of s.C.list) for (let j = 0; j < c.py; j++) for (let i = 0; i < c.px; i++) { const t = (c.y + j) * SIZE + c.x + i; let r = 0, g = 0, b = 0, w = 0; if (keep && W[t]) { R[t * 3] = A[t * 3]; R[t * 3 + 1] = A[t * 3 + 1]; R[t * 3 + 2] = A[t * 3 + 2]; continue; } for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const a = i + x, d = j + y; if (a < 0 || d < 0 || a >= c.px || d >= c.py) continue; const u = (c.y + d) * SIZE + c.x + a; if (!W[u]) continue; const k = (x ? 1 : 2) * (y ? 1 : 2); r += A[u * 3] * k; g += A[u * 3 + 1] * k; b += A[u * 3 + 2] * k; w += k; } if (w) { R[t * 3] = r / w; R[t * 3 + 1] = g / w; R[t * 3 + 2] = b / w; } } };
    blur(I, O); blur(O, I); if (s.wins.length) for (let i = 0; i < 2; i++) { blur(I, O); blur(O, I); } blur(E, E2); const F = new Float32Array(nT * 3); for (const t of s.live) for (let k = 0; k < 3; k++) F[t * 3 + k] = I[t * 3 + k] + E2[t * 3 + k]; const F2 = F.slice(); blur(F, F2, true); for (const c of s.C.list) for (let j = 0; j < c.py; j++) for (let i = 0; i < c.px; i++) { const t = (c.y + j) * SIZE + c.x + i; if (!W[t] && F2[t * 3 + 1]) W[t] = 2; } const F3 = F2.slice(); blur(F2, F3, true);
    const lm = new Uint16Array(nT * 4), one = half(1); for (let t = 0; t < nT; t++) { lm[t * 4] = half(F3[t * 3]); lm[t * 4 + 1] = half(F3[t * 3 + 1]); lm[t * 4 + 2] = half(F3[t * 3 + 2]); lm[t * 4 + 3] = one; }
    // Each chart's rim is copied outwards one texel so that soft reads never mix two rooms.
    for (const c of s.C.list) { const cp = (a, b) => { lm[b * 4] = lm[a * 4]; lm[b * 4 + 1] = lm[a * 4 + 1]; lm[b * 4 + 2] = lm[a * 4 + 2]; }; for (let i = 0; i < c.px; i++) { const t = c.y * SIZE + c.x + i, e = t + (c.py - 1) * SIZE; cp(t, t - SIZE); cp(e, e + SIZE); } for (let j = 0; j < c.py; j++) { const t = (c.y + j) * SIZE + c.x, e = t + c.px - 1; cp(t, t - 1); cp(e, e + 1); } }
    const H = s.PH, vol = new Uint16Array(PW * H * NY * 4 * 4); for (const r of s.pr) for (let j = 0; j < r.nz; j++) for (let k = 0; k < NY; k++) for (let i = 0; i < r.nx; i++) { const p = (r.at + (j * NY + k) * r.nx + i) * 12; for (let c = 0; c < 4; c++) { const o = (((c * NY + k) * H + r.Y + j) * PW + r.X + i) * 4; for (let e = 0; e < 3; e++) vol[o + e] = half(this.sh[p + c * 3 + e]); } }
    return { lm, vol, sh: this.sh.slice() };
  }
}
// Light in the air at a place of a room: 12 numbers (level, then its lean along x, y, z).
export function air(r, sh, x, y, z, out = new Float32Array(12)) {
  const a = Math.max(0, Math.min(1, (x - r.x0) / (r.x1 - r.x0))) * (r.nx - 1), b = Math.max(0, Math.min(1, (y - r.y0) / (r.y1 - r.y0))) * (NY - 1), c = Math.max(0, Math.min(1, (z - r.z0) / (r.z1 - r.z0))) * (r.nz - 1), i = Math.min(r.nx - 2, Math.floor(a)), k = Math.min(NY - 2, Math.floor(b)), j = Math.min(r.nz - 2, Math.floor(c)); out.fill(0);
  for (let q = 0; q < 8; q++) { const X = q & 1, Y = (q >> 1) & 1, Z = q >> 2, w = (X ? a - i : 1 - a + i) * (Y ? b - k : 1 - b + k) * (Z ? c - j : 1 - c + j), p = (r.at + ((j + Z) * NY + k + Y) * r.nx + i + X) * 12; if (w) for (let e = 0; e < 12; e++) out[e] += sh[p + e] * w; } return out;
}
const fv = new Float32Array(1), iv = new Int32Array(fv.buffer);
export function half(v) { if (v < 0) return half(-v) | 0x8000; if (!(v > 0)) return 0; fv[0] = v; const x = iv[0], e = ((x >> 23) & 255) - 112; if (e <= 0) return e < -10 ? 0 : (((x & 0x7fffff) | 0x800000) >> (14 - e)); if (e >= 31) return 0x7bff; return (e << 10) | ((x >> 13) & 1023); }
