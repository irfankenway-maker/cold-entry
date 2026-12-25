// Where a person can walk on each floor, and the shortest way between two places. Floors join at the stairs.
export const CELL = 0.12; const NONE = { x: 1e4, z: 1e4, r: 0.5, max: 1e9 };
export class Nav {
  constructor(h, world, R = 0.23) {
    this.h = h; this.n = h.n; this.nx = Math.ceil(h.W / CELL); this.nz = Math.ceil(h.D / CELL); this.N = this.nx * this.nz; this.ok = []; const st = h.stair;
    for (let f = 0; f < h.n; f++) {
      const g = new Uint8Array(this.N), y = f * h.FH; const block = []; world.near(-1, y + 0.32, -1, h.W + 1, y + 1.75, h.D + 1, (b) => block.push(b));
      for (let a = 0; a < this.nx; a++) for (let b = 0; b < this.nz; b++) { const x = (a + 0.5) * CELL, z = (b + 0.5) * CELL; if (x < R || z < R || x > h.W - R || z > h.D - R || (x > st.x0 - R && x < st.x1 + R && z > st.a - 0.05 && z < st.a + st.run + 0.05)) continue; let ok = 1; for (const q of block) { const dx = Math.max(q.x0 - x, 0, x - q.x1), dz = Math.max(q.z0 - z, 0, z - q.z1); if (dx * dx + dz * dz < R * R) { ok = 0; break; } } g[a * this.nz + b] = ok; }
      // open door leaves are places to walk around when there is room
      for (const d of h.doors) { if (d.f !== f || d.kind === 'arch') continue; const w = d.s1 - d.s0, hs = d.hinge ? d.s1 : d.s0; for (let i = 0; i <= 14; i++) { const k = (i / 14) * w, lx = d.axis === 'x' ? d.at + d.into * k : hs, lz = d.axis === 'x' ? hs : d.at + d.into * k; for (let a = Math.floor((lx - R) / CELL); a <= (lx + R) / CELL; a++) for (let b = Math.floor((lz - R) / CELL); b <= (lz + R) / CELL; b++) { if (a < 0 || b < 0 || a >= this.nx || b >= this.nz) continue; const c = a * this.nz + b; const e = Math.hypot((a + 0.5) * CELL - lx, (b + 0.5) * CELL - lz); if (g[c] && e < R) g[c] = Math.max(g[c], e < 0.085 && k > 0.15 ? 3 : 2); } } }
      this.whole(g); this.ok.push(g);
    }
    this.sx = (st.x0 + st.x1) / 2; this.lo = st.a - 0.35; this.hi = st.a + st.run + 0.35; this.g = new Float32Array(this.N); this.from = new Int32Array(this.N); this.mark = new Int32Array(this.N); this.t = 0; this.hp = []; this.hc = []; this.reach = new Float64Array(this.N); for (let a = 0; a < this.nx; a++) for (let b = 0; b < this.nz; b++) this.reach[a * this.nz + b] = Math.hypot(a, b); this.shun = null; // a spot somebody walks around for this one path: {x, z, r}
  }
  // Keeps only the floor you can walk to, so nobody plans a way into a gap behind the furniture.
  whole(g) { const id = new Int32Array(this.N), nz = this.nz; let n = 0, best = 0, top = 0; for (let s = 0; s < this.N; s++) { if (!g[s] || id[s]) continue; n++; let c = 0; const L = [s]; id[s] = n; while (L.length) { const k = L.pop(), a = Math.floor(k / nz), b = k % nz; c++; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + i, B = b + j, q = A * nz + B; if (A < 0 || B < 0 || A >= this.nx || B >= nz || !g[q] || id[q]) continue; id[q] = n; L.push(q); } } if (c > top) { top = c; best = n; } } for (let s = 0; s < this.N; s++) if (id[s] !== best) g[s] = 0; }
  // A hole has been blown in a wall: the floor in it is floor now.
  through(world, s) {
    const f = s.f, g = this.ok[f], y = f * this.h.FH, R = 0.23, ax = s.axis === 'x', e = this.h.T / 2 + R + 0.1, x0 = ax ? s.at - e : s.s0, x1 = ax ? s.at + e : s.s1, z0 = ax ? s.s0 : s.at - e, z1 = ax ? s.s1 : s.at + e, block = []; world.near(x0 - 1, y + 0.32, z0 - 1, x1 + 1, y + 1.75, z1 + 1, (b) => block.push(b));
    for (let a = Math.floor(x0 / CELL); a <= x1 / CELL; a++) for (let b = Math.floor(z0 / CELL); b <= z1 / CELL; b++) { const c = a * this.nz + b; if (a < 0 || b < 0 || a >= this.nx || b >= this.nz || g[c]) continue; const x = (a + 0.5) * CELL, z = (b + 0.5) * CELL; if (!block.some((q) => { const dx = Math.max(q.x0 - x, 0, x - q.x1), dz = Math.max(q.z0 - z, 0, z - q.z1); return dx * dx + dz * dz < R * R; })) g[c] = 1; }
  }
  at(x, z) { return Math.max(0, Math.min(this.nx - 1, Math.floor(x / CELL))) * this.nz + Math.max(0, Math.min(this.nz - 1, Math.floor(z / CELL))); }
  xz(c) { return [(Math.floor(c / this.nz) + 0.5) * CELL, ((c % this.nz) + 0.5) * CELL]; }
  snap(f, x, z, max = 12) { const g = this.ok[f], c = this.at(x, z); if (g[c]) return c; const a = Math.floor(c / this.nz), b = c % this.nz; for (let r = 1; r <= max; r++) { let best = -1, bd = 1e9; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const A = a + i, B = b + j; if (A < 0 || B < 0 || A >= this.nx || B >= this.nz) continue; const k = A * this.nz + B; if (g[k] && i * i + j * j < bd) { bd = i * i + j * j; best = k; } } if (best >= 0) return best; } return -1; }
  // The nearest open floor in one room, for someone getting off a bed or out of a corner. Never on the far side of a wall.
  land(q, x, z) { const g = this.ok[q.f], i = q.in; let best = null, bd = 1e9; for (let a = Math.max(0, Math.floor(i.x0 / CELL)); a <= Math.min(this.nx - 1, i.x1 / CELL); a++) for (let b = Math.max(0, Math.floor(i.z0 / CELL)); b <= Math.min(this.nz - 1, i.z1 / CELL); b++) { if (!g[a * this.nz + b]) continue; const X = (a + 0.5) * CELL, Z = (b + 0.5) * CELL, d = (X - x) ** 2 + (Z - z) ** 2; if (d < bd && X > i.x0 && X < i.x1 && Z > i.z0 && Z < i.z1) { bd = d; best = [X, Z]; } } return best || [x, z]; }
  flat(f, x0, z0, x1, z1) {
    const S = this.shun || NONE, sx = S.x, sz = S.z, sr = S.r * S.r, top = S.max, g = this.ok[f], s = this.snap(f, x0, z0), e = this.snap(f, x1, z1); if (s < 0 || e < 0) return null; const t = ++this.t, nz = this.nz, ea = Math.floor(e / nz), eb = e % nz, H = this.hp, C = this.hc, R = this.reach, push = (p, c) => { let i = H.length; H.push(p); C.push(c); while (i) { const q = (i - 1) >> 1; if (H[q] <= p) break; H[i] = H[q]; C[i] = C[q]; i = q; } H[i] = p; C[i] = c; }, pop = () => { const l = H.pop(), lc = C.pop(), z = H.length; if (z) { let i = 0; for (;;) { let a = 2 * i + 1; if (a >= z) break; if (a + 1 < z && H[a + 1] < H[a]) a++; if (!(H[a] < l)) break; H[i] = H[a]; C[i] = C[a]; i = a; } H[i] = l; C[i] = lc; } }; H.length = C.length = 0;
    this.g[s] = 0; this.mark[s] = t; this.from[s] = -1; push(0, s);
    while (H.length) { const p = H[0], c = C[0]; pop(); if (c === e) { const P = []; let k = e; while (k >= 0) { P.push(this.xz(k)); k = this.from[k]; } P.reverse(); return this.pull(f, P); } const a = Math.floor(c / nz), b = c % nz, gc = this.g[c]; if (p - R[Math.abs(a - ea) * nz + Math.abs(b - eb)] > gc + 0.01) continue; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const A = a + i, B = b + j; if (A < 0 || B < 0 || A >= this.nx || B >= nz) continue; const k = A * nz + B; if (!g[k] || (i && j && (!g[a * nz + B] || !g[A * nz + b]))) continue; const v = gc + (i && j ? 1.4142 : 1) * (g[k] === 3 ? 90 : g[k] === 2 ? 5 : 1); const ox = (A + 0.5) * CELL - sx, oz = (B + 0.5) * CELL - sz; if (v > top || ox * ox + oz * oz < sr) continue; if (this.mark[k] !== t || v < this.g[k] - 1e-4) { this.mark[k] = t; this.g[k] = v; this.from[k] = c; push(v + R[Math.abs(A - ea) * nz + Math.abs(B - eb)], k); } } }
    return null;
  }
  see(f, a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (CELL * 0.5)), g = this.ok[f]; for (let i = 0; i <= n; i++) if (g[this.at(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)] !== 1) return false; return true; }
  pull(f, P) { const o = [P[0]]; let i = 0; while (i < P.length - 1) { let j = Math.min(P.length - 1, i + 40); while (j > i + 1 && !this.see(f, P[i], P[j])) j--; o.push(P[j]); i = j; } return o; }
  // Way points [x, y, z] from one floor to another.
  path(f0, x0, z0, f1, x1, z1) {
    const out = [], FH = this.h.FH; let f = f0, x = x0, z = z0;
    while (f !== f1) { const up = f1 > f, z2 = up ? this.lo : this.hi, z3 = up ? this.hi : this.lo, p = this.flat(f, x, z, this.sx, z2); if (!p) return null; for (const [a, b] of p) out.push([a, f * FH, b]); out.push([this.sx, f * FH, up ? this.lo + 0.3 : this.hi - 0.3]); f += up ? 1 : -1; out.push([this.sx, f * FH, up ? this.hi - 0.3 : this.lo + 0.3]); x = this.sx; z = z3; }
    const p = this.flat(f, x, z, x1, z1); if (!p) return null; for (const [a, b] of p) out.push([a, f * FH, b]); return out;
  }
}
