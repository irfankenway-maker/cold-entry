// Everything that is built in: walls, floors, ceilings, trims, stairs, windows, curtains, rugs and the street. One mesh per room, plus one for outside.
import { Build } from '../gfx/build.js';
import { charts, lmAt, CEIL, TINTED } from '../light/charts.js';
import { CATALOG } from './catalog.js';
import { rails } from './solid.js';
import { rng } from '../rng.js';
const q8 = (c) => c.map((v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255)));
const WHITE = q8([1, 1, 1]), TRIM = q8([0.8, 0.78, 0.73]), OAK = q8([0.3, 0.17, 0.085]), STEEL = q8([0.75, 0.76, 0.78]), BLACK = q8([0.03, 0.03, 0.032]), BRASS = q8([0.62, 0.45, 0.2]);
const LAMPS = new Set(['lamp_table', 'lamp_floor', 'lamp_flush', 'lamp_ceiling', 'lamp_desk', 'tv']);
export const isLamp = (k) => LAMPS.has(k);
export function shell(h, lib) {
  const S = (name, rough = 1, metal = 0, glow = 0) => ({ L: [lib.layers[name], Math.min(255, rough * 127), metal * 255, glow * 255], size: lib.tile[name] || 1 }), C = charts(h), R = rng(h.seed * 31 + 7);
  const big = h.rooms.map(() => new Build()), small = h.rooms.map(() => new Build()), glass = h.rooms.map(() => new Build()), street = new Build(), out = C.out; const B = (id) => (id < 0 || id === out ? street : big[id]);
  const col = (m, t) => (TINTED.has(m) && t ? q8(t) : WHITE);
  // A rectangle on a chart, given in distances along it.
  const face = (c, u0, v0, u1, v1, sf, t) => {
    if (u1 - u0 < 1e-4 || v1 - v0 < 1e-4) return; const P = (u, v) => [0, 1, 2].map((k) => c.o[k] + c.U[k] * u + c.V[k] * v), pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], s = 1 / sf.size, base = c.U[0] ? c.o[0] : c.o[2], wall = c.V[1] > 0;
    const x = c.U[1] * c.V[2] - c.U[2] * c.V[1], y = c.U[2] * c.V[0] - c.U[0] * c.V[2], z = c.U[0] * c.V[1] - c.U[1] * c.V[0], ok = x * c.n[0] + y * c.n[1] + z * c.n[2] > 0, o = ok ? pts : [...pts].reverse();
    B(c.room).quad(o.map(([u, v]) => P(u, v)), c.n, o.map(([u, v]) => [(base + u) * s, (wall ? -(c.o[1] + v) : c.o[2] + v) * s]), sf.L, t, null, o.map(([u, v]) => lmAt(c, u, v)));
  };
  const inPieces = (c, hole, sf, t) => { let u = 0; for (const o of hole.sort((a, b) => a[0] - b[0])) { face(c, u, 0, o[0], c.h, sf, t); face(c, o[0], 0, o[2], o[1], sf, t); face(c, o[0], o[3], o[2], c.h, sf, t); u = o[2]; } face(c, u, 0, c.w, c.h, sf, t); };
  const paint = S('paint'), oak = S('oak', 0.9), metal = S('metal', 0.8, 1), smooth = S('smooth', 0.5);
  for (const c of C.list) {
    const m = S(c.mat), t = col(c.mat, c.tint);
    if (c.part === 'floor') { const w = h.wells.find((k) => k.f === h.rooms[c.room].f && h.rooms[c.room].type === 'hall'); w ? inPieces(c, [[w.x0 - c.o[0], w.z0 - c.o[2], w.x1 - c.o[0], w.z1 - c.o[2]]].map((k) => k.map((v, i) => Math.max(0, Math.min(i % 2 ? c.h : c.w, v)))), m, t) : face(c, 0, 0, c.w, c.h, m, t); }
    else if (c.part === 'ceiling') { const w = h.wells.find((k) => k.f === h.rooms[c.room].f + 1 && h.rooms[c.room].type === 'hall'); w ? inPieces(c, [[w.x0 - c.o[0], w.z0 - c.o[2], w.x1 - c.o[0], w.z1 - c.o[2]].map((v, i) => Math.max(0, Math.min(i % 2 ? c.h : c.w, v)))], m, t) : face(c, 0, 0, c.w, c.h, m, t); }
    else if (c.part === 'wall') { const w = h.walls[c.wall]; inPieces(c, w.holes.map((o) => [Math.max(0, o.s0 - c.s0), Math.max(0, o.y0 - c.y0), Math.min(c.w, o.s1 - c.s0), o.y1 - c.y0]), m, t); }
    else if (c.part === 'front') { const H = [...h.windows.filter((w) => w.axis === 'z' && w.at === 0), h.doors[h.front]].map((o) => [o.s0 - c.o[0], o.y0 - c.o[1], o.s1 - c.o[0], o.y1 - c.o[1]]); frontWall(c, H, m, t); }
    else face(c, 0, 0, c.w, c.h, m, t);
  }
  // Beside the stairs the wall runs on past the floor above; without this strip you could look out between two floors.
  for (const w of h.wells) { const st = h.stair, at = st.x0 < 0.01 ? 0 : h.W, low = h.rooms.find((q) => q.f === w.f - 1 && q.type === 'hall').id, c = C.list.find((k) => k.part === 'wall' && k.room === low && h.walls[k.wall].party && Math.abs(h.walls[k.wall].at - at) < 0.01); if (!c) continue; const sf = S(c.mat), s = 1 / sf.size, y = c.o[1], P = [[w.z0, h.H], [w.z1, h.H], [w.z1, h.FH], [w.z0, h.FH]].map(([z, v]) => [Math.max(0, Math.min(c.w, z - c.o[2])), v]), o = c.n[0] < 0 ? P : [...P].reverse(); big[low].quad(o.map(([u, v]) => [c.o[0], y + v, c.o[2] + u]), c.n, o.map(([u, v]) => [(c.o[2] + u) * s, -(y + v) * s]), sf.L, col(c.mat, c.tint), null, o.map(([u]) => lmAt(c, u, c.h))); }
  // Windows sit above each other, so the front is cut in columns and rows.
  function frontWall(c, H, m, t) { const xs = [0, c.w, ...H.flatMap((o) => [o[0], o[2]])].sort((a, b) => a - b); for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], mid = (a + b) / 2, L = H.filter((o) => mid > o[0] && mid < o[2]).sort((p, q) => p[1] - q[1]); let y = 0; for (const o of L) { face(c, a, y, b, o[1], m, t); y = o[3]; } face(c, a, y, b, c.h, m, t); } }
  // Trims. A frame for each wall side: along, up, and out of the wall.
  const SKIRT = [[0, 0], [0.018, 0], [0.018, 0.1], [0.013, 0.112], [0.012, 0.122], [0.005, 0.135], [0, 0.135]], CASE = [[0, 0], [0, 0.02], [0.012, 0.024], [0.03, 0.02], [0.055, 0.016], [0.068, 0.012], [0.075, 0]], COVE = [[0, 0], [0.015, 0], [0.02, -0.012], [0.03, -0.035], [0.05, -0.058], [0.075, -0.07], [0.08, -0.085], [0, -0.085]];
  const woodTrim = R.chance(0.25), tr = woodTrim ? oak : paint, tc = woodTrim ? OAK : TRIM;
  for (const c of C.list) if (c.part === 'wall') {
    const w = h.walls[c.wall], b = big[c.room], q = h.rooms[c.room], wet = ['bathroom', 'wc'].includes(q.type), N = c.n, U = c.U, up = [0, 1, 0], at = (u, y, d = 0) => [c.o[0] + U[0] * u + N[0] * d, c.o[1] + y, c.o[2] + U[2] * u + N[2] * d];
    let u = 0; for (const o of [...w.holes.filter((k) => k.door !== undefined).map((k) => [k.s0 - c.s0 - 0.075, k.s1 - c.s0 + 0.075]).sort((p, k) => p[0] - k[0]), [c.w, c.w]]) { if (!wet && o[0] - u > 0.02 && !(q.type === 'hall' && w.party && nearStair(w))) b.sweep(SKIRT, at(u, 0), N, up, U, o[0] - u, tr, tc, { soft: false, caps: true }); u = o[1]; }
    if (q.type !== 'hall' ? ['living', 'dining', 'bedroom'].includes(q.type) : true) { const well = h.wells.find((k) => k.f === q.f + 1) && q.type === 'hall' && w.party; if (!well) b.sweep(COVE, at(0, h.H), N, up, U, c.w, S('ceiling'), q8(CEIL), { soft: true, caps: false }); }
    for (const k of w.holes) {
      const a = k.s0 - c.s0, e = k.s1 - c.s0, y0 = k.y0 - c.y0, y1 = k.y1 - c.y0;
      if (k.door !== undefined) { const L = 0.075; b.sweep(CASE.map(([x, y]) => [x, y]), at(a - 0.004, 0), U.map((v) => -v), N, up, y1 + 0.004, tr, tc, { caps: false, m1: 1 }); b.sweep(CASE, at(e + 0.004, 0), U, N, up, y1 + 0.004, tr, tc, { caps: false, m1: 1 }); b.sweep(CASE, at(a - 0.004, y1 + 0.004), up, N, U, e - a + 0.008, tr, tc, { caps: false, m0: -1, m1: 1 }); }
      else window_(h.windows[k.window], c, b, glass[c.room], at, U, N, a, e, y0, y1, q);
    }
    // Sockets and switches near doors.
    for (const k of w.holes) if (k.door !== undefined && k.s1 - c.s0 + 0.3 < c.w && c.side) { const p = at(k.s1 - c.s0 + 0.2, 1.15), g = (x, y, d) => p.map((v, i) => v + U[i] * x + up[i] * y + N[i] * d); boxOn(b, g, -0.043, -0.043, 0, 0.043, 0.043, 0.009, smooth, TRIM); boxOn(b, g, -0.012, -0.022, 0.009, 0.012, 0.022, 0.014, smooth, TRIM); }
    if (c.w > 1.6 && !wet && R.chance(0.5)) { const x = R.range(0.4, c.w - 0.4); if (!w.holes.some((k) => x > k.s0 - c.s0 - 0.2 && x < k.s1 - c.s0 + 0.2)) { const p = at(x, 0.32), g = (a, y, d) => p.map((v, i) => v + U[i] * a + up[i] * y + N[i] * d); boxOn(b, g, -0.073, -0.043, 0, 0.073, 0.043, 0.009, smooth, TRIM); for (const s of [-0.035, 0.035]) boxOn(b, g, s - 0.004, -0.012, 0.009, s + 0.004, 0.012, 0.0095, smooth, BLACK); } }
  }
  function nearStair(w) { const st = h.stair; return Math.abs(w.at - (st.x0 < 0.01 ? 0 : h.W)) < 0.01; }
  function boxOn(b, g, x0, y0, z0, x1, y1, z1, sf, t) { const v = [g(x0, y0, z0), g(x1, y1, z1)], lo = v[0].map((a, i) => Math.min(a, v[1][i])), hi = v[0].map((a, i) => Math.max(a, v[1][i])); b.box(...lo, ...hi, sf, t); }
  // Reveal, sash frame, sill, and what hangs in front of the glass.
  function window_(win, c, b, gl, at, U, N, a, e, y0, y1, q) {
    const D = h.EXT, g = (x, y, d) => [c.o[0] + U[0] * x + N[0] * d, c.o[1] + y, c.o[2] + U[2] * x + N[2] * d], bx = (x0, ya, d0, x1, yb, d1, sf = paint, t = TRIM) => boxOn(b, g, x0, ya, d0, x1, yb, d1, sf, t), F = 0.055;
    // sides of the opening
    bx(a - 0.001, y0, -D, a, y1, 0); bx(e, y0, -D, e + 0.001, y1, 0); bx(a, y1, -D, e, y1 + 0.001, 0); bx(a - 0.05, y0 - 0.03, -0.12, e + 0.05, y0, 0.05); bx(a, y0 - 0.03, -D, e, y0, -0.12);
    const ym = (y0 + y1) / 2; for (const [ya, yb, d] of [[y0, ym + 0.02, -0.17], [ym - 0.02, y1, -0.215]]) { bx(a, ya, d, a + F, yb, d + 0.045); bx(e - F, ya, d, e, yb, d + 0.045); bx(a + F, ya, d, e - F, ya + 0.045, d + 0.045); bx(a + F, yb - 0.045, d, e - F, yb, d + 0.045); const m = (a + e) / 2; bx(m - 0.011, ya + 0.045, d + 0.008, m + 0.011, yb - 0.045, d + 0.037); const G = [g(a + F, ya + 0.045, d + 0.022), g(e - F, ya + 0.045, d + 0.022), g(e - F, yb - 0.045, d + 0.022), g(a + F, yb - 0.045, d + 0.022)]; gl.quad(G, N, [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 0, win.drape === 'frost' ? 255 : 0, 0], WHITE); }
    bx((a + e) / 2 - 0.03, ym + 0.02, -0.13, (a + e) / 2 + 0.03, ym + 0.032, -0.105, metal, BRASS);
    // Outside: stone sill and head, and a frame of paint.
    if (win.axis === 'z' && win.at === 0) { const st = S('stucco'), sc = q8([0.62, 0.58, 0.5]); street.box(win.s0 - 0.08, win.y0 - 0.09, -D - 0.06, win.s1 + 0.08, win.y0, -D + 0.12, st, sc); street.box(win.s0 - 0.12, win.y1, -D - 0.03, win.s1 + 0.12, win.y1 + 0.18, -D, st, sc); for (const x of [win.s0, win.s1 - 0.001]) street.box(x, win.y0, -D, x + 0.001, win.y1, -0.2, st, sc); }
    const wide = e - a;
    if (win.drape === 'blind') { const n = Math.floor((y1 - y0 - 0.06) * win.slats / 0.042), A = 0.62 + R() * 0.5, sl = Math.sin(A) * 0.024, cl = Math.cos(A) * 0.024; for (let i = 0; i < n; i++) { const y = y1 - 0.05 - i * 0.042, P = [g(a + 0.02, y - sl, -0.09 - cl), g(e - 0.02, y - sl, -0.09 - cl), g(e - 0.02, y + sl, -0.09 + cl), g(a + 0.02, y + sl, -0.09 + cl)], nn = [N[0] * sl / 0.024, -cl / 0.024, N[2] * sl / 0.024], uv = [[0, 0], [1, 0], [1, 0.05], [0, 0.05]]; const o = right(P, nn) ? P : [...P].reverse(); b.quad(o, nn, uv, smooth.L, TRIM); b.quad([...o].reverse(), nn.map((v) => -v), uv, smooth.L, TRIM); } bx(a + 0.01, y1 - 0.035, -0.12, e - 0.01, y1, -0.07, smooth, TRIM); bx(a + 0.02, y1 - 0.06 - n * 0.042, -0.1, e - 0.02, y1 - 0.045 - n * 0.042, -0.08, smooth, TRIM); }
    else if (win.drape !== 'frost') {
      const ct = q8(R.pick([[0.45, 0.4, 0.33], [0.2, 0.24, 0.27], [0.36, 0.16, 0.13], [0.3, 0.33, 0.26], [0.55, 0.52, 0.46]])), low = ['living', 'dining', 'bedroom'].includes(q.type), yb = low && !h.items.some((i) => i.k === 'radiator' && i.room === q.id) ? 0.03 : y0 - 0.12, yt = Math.min(h.H - 0.1, y1 + 0.14), over = 0.16, linen = S('linen'), shut = win.drape === 'shut', lo = Math.max(0.03, a - over), hi = Math.min(c.w - 0.03, e + over), W = hi - lo;
      const cyl = []; for (let i = 0; i <= 8; i++) cyl.push([0.075 + 0.012 * Math.cos((i / 8) * 6.283), yt + 0.012 * Math.sin((i / 8) * 6.283)]); b.sweep(cyl, g(Math.max(0, lo - 0.05), 0, 0), N, [0, 1, 0], U, Math.min(c.w, hi + 0.05) - Math.max(0, lo - 0.05), metal, q8([0.2, 0.17, 0.14]), { soft: true });
      for (const [p0, p1] of shut ? [[lo, lo + W / 2 + 0.015], [hi - W / 2 - 0.015, hi]] : [[lo, lo + W * 0.17], [hi - W * 0.17, hi]]) curtain(b, g, p0, p1, yb, yt - 0.01, shut ? 0.13 : 0.075, shut ? 0.024 : 0.034, linen, ct, N, R.range(0, 9));
    }
  }
  function right(P, n) { const a = P[1].map((v, i) => v - P[0][i]), c = P[3].map((v, i) => v - P[0][i]); return (a[1] * c[2] - a[2] * c[1]) * n[0] + (a[2] * c[0] - a[0] * c[2]) * n[1] + (a[0] * c[1] - a[1] * c[0]) * n[2] > 0; }
  function curtain(b, g, x0, x1, y0, y1, wave, amp, sf, t, N, ph) {
    const nx = Math.max(10, Math.ceil((x1 - x0) / wave * 7)), ny = 5, base = b.count, U = g(1, 0, 0).map((v, i) => v - g(0, 0, 0)[i]), f = (x, v) => { const k = (x - x0) / wave * 6.283 + ph, a = amp * (0.55 + 0.45 * (1 - v)); return a * Math.sin(k + 0.5 * Math.sin(k * 0.37 + v * 1.3)) + 0.006 * Math.sin(v * 5 + x * 9); };
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const v = j / ny, x = x0 + ((x1 - x0) * i) / nx, e = 0.003, d = f(x, v), s = (f(x + e, v) - f(x - e, v)) / (2 * e), l = Math.hypot(1, s), n = [0, 1, 2].map((k) => (N[k] - U[k] * s) / l), p = g(x, y0 + (y1 - y0) * v, 0.075 + d); b.v(...p, ...n, (x * Math.hypot(1, amp * 5 / wave)) / sf.size, (-(y1 - y0) * v) / sf.size, sf.L, t, 150 + 105 * Math.min(1, Math.max(0, 0.5 + d / amp / 2))); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, c = a + nx + 1, q = [0, 1, 2].map((k) => b.p[a * 3 + k]), r = [0, 1, 2].map((k) => b.p[(a + 1) * 3 + k]), s = [0, 1, 2].map((k) => b.p[c * 3 + k]), ok = right([q, r, r, s], N); ok ? b.i.push(a, a + 1, c + 1, a, c + 1, c) : b.i.push(a, c + 1, a + 1, a, c, c + 1); }
  }
  // Door linings and thresholds, drawn with both rooms, because a shut door hides the other one.
  for (const d of h.doors) {
    for (const b of d.ext ? [big[d.b >= 0 ? d.b : d.a], street] : [big[d.b], big[d.a]]) { const T = d.ext ? 0 : h.T / 2, z = d.axis === 'z', t0 = d.ext ? d.at - h.EXT : d.at - T, t1 = d.ext ? d.at : d.at + T, bx = (s0, y0, a, s1, y1, c, sf = tr, t = tc) => (z ? b.box(s0, y0, a, s1, y1, c, sf, t) : b.box(a, y0, s0, c, y1, s1, sf, t));
    bx(d.s0 - 0.004, d.y0, t0, d.s0 + 0.004, d.y1, t1); bx(d.s1 - 0.004, d.y0, t0, d.s1 + 0.004, d.y1, t1); bx(d.s0, d.y1 - 0.004, t0, d.s1, d.y1 + 0.004, t1); bx(d.s0, d.y0 - 0.02, t0 - 0.004, d.s1, d.y0 + 0.006, t1 + 0.004, oak, OAK);
    if (d.kind !== 'arch') { const s = d.into, a = d.ext ? d.at - 0.06 : s > 0 ? t0 : t1 - 0.012 + 0, st = d.ext ? [t1 - 0.1, t1 - 0.055] : s > 0 ? [t0 + 0.012, t1 - 0.045] : [t0 + 0.045, t1 - 0.012]; bx(d.s0 + 0.004, d.y0, st[0], d.s0 + 0.016, d.y1, st[1]); bx(d.s1 - 0.016, d.y0, st[0], d.s1 - 0.004, d.y1, st[1]); bx(d.s0, d.y1 - 0.016, st[0], d.s1, d.y1 - 0.004, st[1]); }
  } }
  stairs(); rugs(); outside();
  function stairs() {
    const st = h.stair, { FH, n } = h, left = st.x0 < 0.01, rx = left ? st.x1 : st.x0, wood = S('stairs', 0.8), run = S('carpet'), rt = q8(R.pick([[0.32, 0.09, 0.08], [0.12, 0.16, 0.24], [0.2, 0.22, 0.16], [0.26, 0.2, 0.15]])), hall = (f) => h.rooms.find((q) => q.f === f && q.type === 'hall').id, tread = q8([0.55, 0.5, 0.45]), tilt = Math.atan2(st.rise, st.going), len = Math.hypot(st.run, FH - st.rise);
    for (let f = 0; f < n - 1; f++) {
      const b = big[hall(f)], y0 = f * FH, x0 = st.x0 + 0.001, x1 = st.x1 - 0.001;
      for (let i = 0; i < st.risers; i++) {
        const y = y0 + (i + 1) * st.rise, z = st.a + i * st.going, last = i === st.risers - 1; b.box(x0, y - st.rise, z, x1, y - 0.028, z + 0.012, paint, TRIM, { skip: 'xXYyZ' });
        if (!last) { b.box(x0, y - 0.028, z - 0.022, x1, y, z + st.going + 0.01, wood, tread, { skip: 'xXZ' }); } const r0 = x0 + 0.13, r1 = x1 - 0.13; b.box(r0, y - 0.03, z - 0.026, r1, y + 0.005, last ? z + 0.004 : z + st.going, run, rt, { skip: 'Z' }); b.box(r0, y - st.rise, z - 0.005, r1, y - 0.028, z + 0.004, run, rt, { skip: 'YyZ' });
      }
      // Side boards along the wall and the open side, then the slope or the panel below.
      const D = [0, Math.sin(tilt), Math.cos(tilt)], A = [0, Math.cos(tilt), -Math.sin(tilt)], side = left ? 1 : -1; for (const x of [left ? st.x0 : st.x1 - 0.02, left ? st.x1 - 0.004 : st.x0 - 0.026]) b.sweep([[f ? -0.345 : -0.17, 0], [0.075, 0], [0.085, 0.006], [0.085, 0.024], [0.075, 0.03], [f ? -0.345 : -0.17, 0.03]], [x, y0 + st.rise, st.a], A, [1, 0, 0], D, len, paint, TRIM);
      const sx = left ? st.x1 - 0.002 : st.x0 + 0.002, yy = (z) => y0 + ((z - st.a) / st.going) * st.rise + 0.02; if (f === 0) { const P = [[sx, y0, st.a - 0.01], [sx, y0, st.a + st.run], [sx, yy(st.a + st.run), st.a + st.run], [sx, y0 + 0.02, st.a - 0.01]], nn = [side, 0, 0], uv = P.map((p) => [p[2] / 0.8, -p[1] / 0.8]); b.quad(right(P, nn) ? P : [...P].reverse(), nn, right(P, nn) ? uv : [...uv].reverse(), paint.L, TRIM); for (let k = 1; k < 5; k++) { const z = st.a + (st.run * k) / 5, t = yy(z) - 0.14; if (t - y0 > 0.3) b.box(Math.min(sx, sx + side * 0.012), y0 + 0.02, z - 0.045, Math.max(sx, sx + side * 0.012), t, z + 0.045, paint, TRIM); } b.box(Math.min(sx, sx + side * 0.014), y0, st.a + 0.1, Math.max(sx, sx + side * 0.014), y0 + 0.13, st.a + st.run, tr, tc); const ez = st.a + st.run; b.box(x0, y0, ez - 0.004, x1, (f + 1) * FH - (FH - h.H), ez, paint, TRIM, { skip: 'xXyYz' }); }
      else { const e = 0.24, P = [[x0, y0 - e, st.a], [x1, y0 - e, st.a], [x1, y0 + FH - st.rise - e, st.a + st.run], [x0, y0 + FH - st.rise - e, st.a + st.run]], nn = [0, -Math.cos(tilt), Math.sin(tilt)], ce = S('ceiling'), below = big[hall(f - 1)], uv = P.map((p) => [p[0] / 1.6, p[2] / 1.6]), ok = right(P, nn); below.quad(ok ? P : [...P].reverse(), nn, ok ? uv : [...uv].reverse(), ce.L, q8(CEIL)); }
    }
    for (const w of h.wells) { const f = w.f, b = big[hall(f)], ya = f * FH - (FH - h.H), yb = f * FH; b.box(w.x0, ya, w.z0 - 0.01, w.x1, yb + 0.004, w.z0 + 0.012, paint, TRIM, { skip: 'xX' }); const xw = left ? w.x1 : w.x0; b.box(xw - 0.012, ya, w.z0, xw + 0.012, yb + 0.004, w.z1, paint, TRIM, { skip: 'zZ' }); }
    // Banisters: posts, handrail and turned spindles.
    const rail = [[-0.028, 0], [-0.032, 0.018], [-0.026, 0.038], [-0.012, 0.05], [0.012, 0.05], [0.026, 0.038], [0.032, 0.018], [0.028, 0]], hw = S('oak', 0.6), hc = q8([0.2, 0.1, 0.05]), SP = [[0.014, 0], [0.014, 0.16], [0.009, 0.175], [0.018, 0.22], [0.02, 0.3], [0.011, 0.44], [0.009, 0.6], [0.015, 0.7], [0.009, 0.725], [0.014, 0.74], [0.014, 0.93]], post = (b, x, y, z, H = 1.08) => { b.box(x - 0.045, y, z - 0.045, x + 0.045, y + H, z + 0.045, paint, TRIM); b.lathe([[0.05, 0], [0.056, 0.012], [0.05, 0.022], [0.03, 0.03], [0.045, 0.06], [0.048, 0.085], [0.036, 0.115], [0.0, 0.125]], x, y + H, z, hw, hc, 12); };
    for (const r of rails(h)) {
      const b = big[hall(r.f)], y0 = r.y0;
      if (r.flight) { const D = [0, Math.sin(tilt), Math.cos(tilt)], A = [0, Math.cos(tilt), -Math.sin(tilt)], L = Math.hypot(st.run, FH - st.rise); b.sweep(rail, [rx, y0 + st.rise + 0.86, st.a - 0.02], [1, 0, 0], A, D, L, hw, hc, { soft: true }); for (let i = 0; i < st.risers - 1; i++) for (const o of [0.06, 0.18]) { const z = st.a + i * st.going + o, y = y0 + (i + 1) * st.rise; b.lathe(SP.map(([a, c]) => [a, c * (0.9 + (o / st.going) * st.rise) / 0.93 * 0.965]), rx, y, z, paint, TRIM, 6); } if (r.f === 0) post(b, rx, y0, st.a - 0.06, 1.12); }
      else if (r.end) { b.sweep(rail, [r.x0, y0 + 0.93, r.z], [0, 0, 1], [0, 1, 0], [1, 0, 0], r.x1 - r.x0, hw, hc, { soft: true }); for (let x = r.x0 + 0.08; x < r.x1 - 0.05; x += 0.12) b.lathe(SP, x, y0, r.z, paint, TRIM, 6); }
      else { b.sweep(rail, [rx, y0 + 0.93, r.z0], [1, 0, 0], [0, 1, 0], [0, 0, 1], r.z1 - r.z0, hw, hc, { soft: true }); for (let z = r.z0 + 0.1; z < r.z1 - 0.06; z += 0.12) b.lathe(SP, rx, y0, z, paint, TRIM, 6); post(b, rx, y0, r.z0, 1.0); post(b, rx, y0, r.z1, 1.0); }
    }
  }
  function rugs() {
    for (const q of h.rooms) {
      const i = q.in, w = i.x1 - i.x0, d = i.z1 - i.z0; if (!['living', 'bedroom', 'dining', 'study', 'hall'].includes(q.type) || q.mat.floor === 'carpet' || !R.chance(q.type === 'hall' ? 0.6 : 0.75)) continue;
      const b = big[q.id], t = R.pick([[0.34, 0.08, 0.07], [0.1, 0.14, 0.24], [0.26, 0.24, 0.18], [0.12, 0.17, 0.13]]), hall = q.type === 'hall', sof = h.items.find((k) => k.room === q.id && /coffee|round_table|dining_table/.test(k.k)); let rw = hall ? 0.75 : Math.min(2.6, w - 0.9), rd = hall ? 1.5 : Math.min(1.9, d - 0.9), x = sof ? sof.x : (i.x0 + i.x1) / 2, z = sof ? sof.z : (i.z0 + i.z1) / 2;
      if (hall) { const st = h.stair, left = st.x0 < 0.01; x = left ? (st.x1 + i.x1) / 2 + 0.03 : (i.x0 + st.x0) / 2 - 0.03; z = st.a + st.run / 2; rd = Math.min(2.6, st.run); } else if (sof && Math.abs(Math.sin(sof.r)) > 0.5) [rw, rd] = [rd, rw];
      const x0 = Math.max(i.x0 + 0.15, x - rw / 2), x1 = Math.min(i.x1 - 0.15, x + rw / 2), z0 = Math.max(i.z0 + 0.15, z - rd / 2), z1 = Math.min(i.z1 - 0.15, z + rd / 2), y = q.y; let k = 0;
      for (const [e, m, c] of [[0, 'cord', t.map((v) => v * 0.45)], [0.07, 'carpet', [0.5, 0.42, 0.3]], [0.1, 'paper_a', t], [0.26, 'carpet', [0.42, 0.35, 0.25]], [0.28, 'paper_a', t.map((v) => v * 0.7 + 0.04)]]) { if (x1 - x0 < e * 2 + 0.2 || z1 - z0 < e * 2 + 0.2) break; const sf = S(m, 1.3); b.box(x0 + e, k ? y + 0.008 : y, z0 + e, x1 - e, y + 0.009 + k * 0.0012, z1 - e, { L: sf.L, size: sf.size }, q8(c), { skip: k ? 'yxXzZ' : 'y' }); k++; }
    }
  }
  function outside() {
    const b = street, W = h.W, f = h.doors[h.front], st = S('stucco'), stone = q8([0.5, 0.47, 0.41]), top = h.n * h.FH + 0.5, y = -0.35;
    b.box(-9, y - 0.12, -3.3, W + 9, y, -3.18, st, q8([0.3, 0.29, 0.27])); b.box(f.s0 - 0.25, -0.35, -0.95, f.s1 + 0.25, -0.17, -0.3, st, stone); b.box(f.s0 - 0.25, -0.17, -0.62, f.s1 + 0.25, -0.02, -0.3, st, stone); b.box(-9, top - 0.05, -0.5, W + 9, top + 0.12, -0.28, st, stone); b.box(-9, top - 0.2, -0.38, W + 9, top - 0.05, -0.28, st, stone); b.box(-9, h.FH - 0.32, -0.34, W + 9, h.FH - 0.2, -0.3, st, stone);
    // Door surround with a small roof.
    for (const x of [f.s0 - 0.19, f.s1 + 0.03]) { b.box(x, -0.02, -0.4, x + 0.16, f.y1 + 0.1, -0.3, st, q8([0.62, 0.6, 0.55])); b.box(x - 0.02, f.y1 + 0.02, -0.44, x + 0.18, f.y1 + 0.14, -0.3, st, q8([0.62, 0.6, 0.55])); } b.box(f.s0 - 0.28, f.y1 + 0.14, -0.62, f.s1 + 0.28, f.y1 + 0.24, -0.3, st, q8([0.62, 0.6, 0.55])); b.box(f.s0 - 0.24, f.y1 + 0.1, -0.5, f.s1 + 0.24, f.y1 + 0.14, -0.3, st, q8([0.62, 0.6, 0.55]));
    // Neighbours: painted doors and dark windows on the same front.
    const w2 = 1.05, dk = S('smooth', 0.12), dark = q8([0.012, 0.014, 0.018]); for (const X of [-4.6, W + 4.6]) for (let fl = 0; fl < h.n; fl++) for (const o of [-1.5, 1.4]) { const x = X + o, y0 = fl * h.FH + 0.82, door = fl === 0 && o > 0; const a = x - w2 / 2, e = x + w2 / 2, ya = door ? -0.02 : y0, yb = door ? 2.1 : y0 + 1.38; b.box(a, ya, -0.31, e, yb, -0.302, door ? paint : dk, door ? q8([0.05, 0.03, 0.03]) : dark); b.box(a - 0.1, ya - 0.09, -0.36, e + 0.1, ya, -0.3, st, stone); b.box(a - 0.12, yb, -0.33, e + 0.12, yb + 0.18, -0.3, st, stone); for (const s of [a, e - 0.06]) b.box(s, ya, -0.33, s + 0.06, yb, -0.3, paint, TRIM); b.box(a, (ya + yb) / 2 - 0.03, -0.33, e, (ya + yb) / 2 + 0.03, -0.3, paint, TRIM); }
    // The terrace goes on into the dark both ways, with chimneys on top, and two street lights stand at the kerb.
    for (const [x0, x1] of [[-34, -9], [W + 9, W + 34]]) { b.box(x0, -0.35, -0.3, x1, top, 0.2, st, q8([0.34, 0.31, 0.27]), { skip: 'yZ' }); b.box(x0, top - 0.2, -0.46, x1, top + 0.1, -0.28, st, stone); b.box(x0, h.FH - 0.32, -0.34, x1, h.FH - 0.2, -0.3, st, stone); for (let x = x0 + 1.6; x < x1 - 1.2; x += 2.6) for (let fl = 0; fl < h.n; fl++) { const y0 = fl * h.FH + 0.82; b.box(x, y0, -0.31, x + w2, y0 + 1.38, -0.302, dk, dark); b.box(x - 0.1, y0 - 0.09, -0.36, x + w2 + 0.1, y0, -0.3, st, stone); b.box(x - 0.12, y0 + 1.38, -0.33, x + w2 + 0.12, y0 + 1.56, -0.3, st, stone); b.box(x, y0 + 0.66, -0.33, x + w2, y0 + 0.72, -0.3, paint, TRIM); } }
    { const bk = S('brick_a'), pot = q8([0.42, 0.2, 0.12]); for (let x = -30.5; x < W + 32; x += 9.3) { b.box(x, top, 1.6, x + 1.5, top + 1.7, 2.3, bk, q8([0.5, 0.46, 0.42])); for (const o of [0.25, 0.75, 1.25]) b.lathe([[0, top + 1.7], [0.11, top + 1.7], [0.09, top + 2.1], [0, top + 2.1]], x + o, 0, 1.95, st, pot, 8); } }
    for (const x of [-2.6, W + 5.2]) { const iron = S('metal', 0.9, 1), z = -3.0; b.lathe([[0.001, y], [0.11, y], [0.1, 0.2], [0.05, 0.32], [0.045, 3.5], [0.075, 3.56], [0.11, 3.62], [0.001, 3.62]], x, 0, z, iron, BLACK, 10); b.lathe([[0.001, 3.62], [0.1, 3.62], [0.17, 4.02], [0.001, 4.02]], x, 0, z, S('smooth', 1, 0, 1), WHITE, 6); b.lathe([[0.19, 4.02], [0.2, 4.05], [0.07, 4.2], [0.02, 4.32], [0.001, 4.34]], x, 0, z, iron, BLACK, 6); }
    // Other side of the road: a dark terrace against the sky.
    const br = S('brick_b'); b.box(-13, -0.4, -13.2, W + 13, 7.6, -12.6, br, WHITE, { skip: 'yz' }); for (let x = -11; x < W + 12; x += 2.7) for (const y0 of [0.7, 3.6]) { b.box(x, y0, -12.6, x + 1.1, y0 + 1.5, -12.57, dk, dark); b.box(x - 0.08, y0 - 0.1, -12.6, x + 1.18, y0, -12.5, st, stone); } b.box(-13, -0.47, -12.6, W + 13, -0.35, -11.2, S('pavement'), WHITE);
    // Back garden wall, seen from the back windows.
    const nt = q8([0.012, 0.022, 0.05]); b.box(-9, -0.4, h.D + 6, W + 9, 1.7, h.D + 6.2, br, nt); b.box(-9, -0.42, h.D + 0.3, W + 9, -0.38, h.D + 6, S('pavement'), nt); b.box(-13, -0.4, h.D + 15, W + 13, 7, h.D + 15.2, br, nt); for (let x = -11; x < W + 12; x += 2.9) b.box(x, 3.6, h.D + 14.95, x + 1.1, 5, h.D + 15, dk, dark);
  }
  for (const i of h.items) if (!isLamp(i.k) && lib.items[i.k]) (lib.items[i.k][4] ? big : small)[i.room].prop(lib, i.k, i.x, i.y, i.z, i.r);
  return { big, small, glass, street, charts: C };
}
// One door leaf, hinged at x = 0 and reaching to x = w, thickness along z. Panels on both sides, a lever handle and a lock.
export function leaf(lib, w, H, o = {}) {
  const S = (name, rough = 1, metal = 0) => ({ L: [lib.layers[name], Math.min(255, rough * 127), metal * 255, 0], size: lib.tile[name] || 1 }), b = new Build(), t = 0.0205, sf = S(o.wood ? 'oak' : 'paint', o.wood ? 0.8 : 0.85), c = o.wood ? OAK : q8(o.color || [0.78, 0.76, 0.71]), st = 0.105, m = S('metal', 0.55, 1), bc = o.brass ? BRASS : STEEL, g = 0.003, x1 = w - g;
  const rows = o.front ? [[0.2, 0.86], [1.0, 1.45], [1.56, H - 0.13]] : [[0.2, 0.8], [1.0, H - 0.12]], cols = [[st, w / 2 - 0.045], [w / 2 + 0.045, x1 - st]];
  b.box(g, 0.006, -t, st, H - g, t, sf, c); b.box(x1 - st, 0.006, -t, x1, H - g, t, sf, c); const Y = [0.006, ...rows.flat(), H - g]; for (let i = 0; i < Y.length; i += 2) b.box(st, Y[i], -t, x1 - st, Y[i + 1], t, sf, c, { skip: 'xX' }); for (const [a, e] of rows) b.box(w / 2 - 0.045, a, -t, w / 2 + 0.045, e, t, sf, c, { skip: 'yY' });
  // Sunk panels: a sloping edge down to the panel, then a raised middle.
  const ring = (q, z0, r, z1, s) => { const k = 1 / sf.size, pt = (x, y, z) => [x, y, s * z], P = [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]], Q = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]], l = Math.hypot(z0 - z1, r[0] - q[0]), nz = Math.abs(r[0] - q[0]) / l, nk = (z0 - z1) / l; [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([nx, ny], i) => { const j = (i + 1) % 4, c = [pt(...P[i], z0), pt(...P[j], z0), pt(...Q[j], z1), pt(...Q[i], z1)], n = [nx * nk, ny * nk, s * nz], uv = c.map((p) => [p[0] * k, -p[1] * k]); s > 0 ? b.quad(c, n, uv, sf.L, c0) : b.quad([...c].reverse(), n, [...uv].reverse(), sf.L, c0); }); }, c0 = c;
  for (const [y0, y1] of rows) for (const [a, e] of cols) for (const s of [-1, 1]) { const in_ = (d) => [a + d, y0 + d, e - d, y1 - d]; ring(in_(0), t, in_(0.013), 0.009, s); ring(in_(0.013), 0.009, in_(0.034), 0.0085, s); ring(in_(0.034), 0.0085, in_(0.052), 0.0145, s); const r = in_(0.052), k = 1 / sf.size, q = [[r[0], r[1], s * 0.0145], [r[2], r[1], s * 0.0145], [r[2], r[3], s * 0.0145], [r[0], r[3], s * 0.0145]], uv = q.map((p) => [p[0] * k, -p[1] * k]); s > 0 ? b.quad(q, [0, 0, 1], uv, sf.L, c) : b.quad([...q].reverse(), [0, 0, -1], [...uv].reverse(), sf.L, c); }
  for (const s of [-1, 1]) { const x = x1 - 0.055, y = 0.98, z = s * t, bx = (a, d, e, f, u, v) => b.box(a, d, Math.min(z + s * e, z + s * v), f, u, Math.max(z + s * e, z + s * v), m, bc); if (o.front) { bx(x - 0.02, y - 0.02, 0, x + 0.02, y + 0.09, 0.006); b.box(w / 2 - 0.12, 1.02 - 0.1, Math.min(z, z + s * 0.004), w / 2 + 0.12, 1.02 - 0.04, Math.max(z, z + s * 0.004), m, bc); } else bx(x - 0.021, y - 0.09, 0, x + 0.021, y + 0.06, 0.005); bx(x - 0.009, y - 0.009, 0.005, x + 0.009, y + 0.009, 0.045); bx(x - 0.115, y - 0.009, 0.038, x + 0.01, y + 0.009, 0.052); }
  for (const y of [0.2, H - 0.25]) b.box(-0.004, y, -t - 0.006, 0.006, y + 0.09, -t + 0.004, m, bc); return b;
}
