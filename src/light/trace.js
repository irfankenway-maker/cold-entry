// Fast rays through the house's boxes, noting which door or window openings they pass.
export class Tracer {
  // solid: boxes with x0..z1. holes: thin boxes for doors and windows, {x0..z1, axis, s0, s1, hinge, id}
  constructor(solid, holes, g = 0.9) {
    const n = solid.length + holes.length, B = (this.B = new Float32Array(n * 6)); this.ns = solid.length; this.holes = holes; this.g = g; const all = [...solid, ...holes]; let a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    all.forEach((q, i) => { const v = [q.x0, q.y0, q.z0, q.x1, q.y1, q.z1]; for (let k = 0; k < 6; k++) B[i * 6 + k] = v[k]; for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], v[k]); b[k] = Math.max(b[k], v[k + 3]); } });
    this.o = a; this.nx = Math.ceil((b[0] - a[0]) / g) + 1; this.ny = Math.ceil((b[1] - a[1]) / g) + 1; this.nz = Math.ceil((b[2] - a[2]) / g) + 1; const N = this.nx * this.ny * this.nz, cnt = new Int32Array(N + 1), span = (i, f) => { const c = (v, k, m) => Math.max(0, Math.min(m - 1, Math.floor((v - a[k]) / g))), q = i * 6; for (let x = c(B[q], 0, this.nx); x <= c(B[q + 3], 0, this.nx); x++) for (let y = c(B[q + 1], 1, this.ny); y <= c(B[q + 4], 1, this.ny); y++) for (let z = c(B[q + 2], 2, this.nz); z <= c(B[q + 5], 2, this.nz); z++) f((x * this.ny + y) * this.nz + z); };
    for (let i = 0; i < n; i++) span(i, (c) => cnt[c + 1]++); for (let i = 0; i < N; i++) cnt[i + 1] += cnt[i]; const at = cnt.slice(), L = new Int32Array(cnt[N]); for (let i = 0; i < n; i++) span(i, (c) => (L[at[c]++] = i)); this.S = cnt; this.L = L; this.stamp = new Int32Array(n); this.tick = 0; this.t = 0; this.hit = -1; this.axis = 0; this.c0 = 0; this.c1 = 0; this.ht = new Float32Array(16); this.hi = new Int32Array(16);
  }
  inside(x, y, z) { const g = this.g, o = this.o, a = Math.floor((x - o[0]) / g), b = Math.floor((y - o[1]) / g), c = Math.floor((z - o[2]) / g); if (a < 0 || b < 0 || c < 0 || a >= this.nx || b >= this.ny || c >= this.nz) return false; const k = (a * this.ny + b) * this.nz + c, B = this.B; for (let j = this.S[k]; j < this.S[k + 1]; j++) { const i = this.L[j]; if (i >= this.ns) continue; const q = i * 6; if (x > B[q] && x < B[q + 3] && y > B[q + 1] && y < B[q + 4] && z > B[q + 2] && z < B[q + 5]) return true; } return false; }
  // Sets t, hit (box or -1), axis, and up to two opening codes c0, c1 (0 = none).
  ray(ox, oy, oz, dx, dy, dz, max) {
    const g = this.g, B = this.B, S = this.S, L = this.L, st = this.stamp, tk = ++this.tick, ns = this.ns, o = this.o, nx = this.nx, ny = this.ny, nz = this.nz; let nh = 0, best = max, hit = -1, axis = 0; if (dx === 0) dx = 1e-9; if (dy === 0) dy = 1e-9; if (dz === 0) dz = 1e-9; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let x = Math.floor((ox - o[0]) / g), y = Math.floor((oy - o[1]) / g), z = Math.floor((oz - o[2]) / g); if (x < 0) x = 0; if (y < 0) y = 0; if (z < 0) z = 0; if (x >= nx) x = nx - 1; if (y >= ny) y = ny - 1; if (z >= nz) z = nz - 1;
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ax = Math.abs(ix) * g, ay = Math.abs(iy) * g, az = Math.abs(iz) * g; let tx = (o[0] + (x + (sx > 0 ? 1 : 0)) * g - ox) * ix, ty = (o[1] + (y + (sy > 0 ? 1 : 0)) * g - oy) * iy, tz = (o[2] + (z + (sz > 0 ? 1 : 0)) * g - oz) * iz;
    for (;;) {
      const c = (x * ny + y) * nz + z;
      for (let j = S[c], e = S[c + 1]; j < e; j++) {
        const i = L[j]; if (st[i] === tk) continue; st[i] = tk; const q = i * 6; let p0 = (B[q] - ox) * ix, p1 = (B[q + 3] - ox) * ix, n = 0, f = best, a = -1, w; if (p0 > p1) { w = p0; p0 = p1; p1 = w; } if (p0 > n) { n = p0; a = 0; } if (p1 < f) f = p1;
        p0 = (B[q + 1] - oy) * iy; p1 = (B[q + 4] - oy) * iy; if (p0 > p1) { w = p0; p0 = p1; p1 = w; } if (p0 > n) { n = p0; a = 1; } if (p1 < f) f = p1; if (n > f) continue; p0 = (B[q + 2] - oz) * iz; p1 = (B[q + 5] - oz) * iz; if (p0 > p1) { w = p0; p0 = p1; p1 = w; } if (p0 > n) { n = p0; a = 2; } if (p1 < f) f = p1;
        if (n > f || a < 0) continue; if (i >= ns) { if (nh < 16) { this.ht[nh] = n; this.hi[nh++] = i; } } else if (n < best) { best = n; hit = i; axis = a; }
      }
      if (tx < ty && tx < tz) { if (tx > best) break; x += sx; if (x < 0 || x >= nx) break; tx += ax; } else if (ty < tz) { if (ty > best) break; y += sy; if (y < 0 || y >= ny) break; ty += ay; } else { if (tz > best) break; z += sz; if (z < 0 || z >= nz) break; tz += az; }
    }
    this.t = best; this.hit = hit; this.axis = axis; this.c0 = 0; this.c1 = 0;
    for (let k = 0; k < nh; k++) if (this.ht[k] < best) { const h = this.holes[this.hi[k] - ns], t = this.ht[k], s = h.axis === 'x' ? oz + dz * t : ox + dx * t; let p = (s - h.s0) / (h.s1 - h.s0); if (h.hinge) p = 1 - p; const code = 1 + h.id * 8 + Math.max(0, Math.min(7, Math.floor(p * 8))); if (!this.c0) this.c0 = code; else if (!this.c1) this.c1 = code; else this.c1 = Math.max(this.c1, code); }
    return hit;
  }
}
