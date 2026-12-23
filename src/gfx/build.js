// Collects corners and triangles for one draw. Corner: place, normal, texture place, layer/roughness/metal/glow, tint + shade, light-map place.
const NONE = 65535;
export class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.m = []; this.t = []; this.l = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz, u, v, L, t, ao = 255, lx = NONE, ly = NONE) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.u.push(u, v); this.m.push(L[0], L[1], L[2], L[3]); this.t.push(t[0], t[1], t[2], ao); this.l.push(lx, ly); return this.count - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  // Four corners, counter-clockwise seen from the front.
  quad(c, n, uv, L, t, ao, lm) { const b = this.count; for (let k = 0; k < 4; k++) this.v(c[k][0], c[k][1], c[k][2], n[0], n[1], n[2], uv[k][0], uv[k][1], L, t, ao ? ao[k] : 255, lm ? lm[k][0] : NONE, lm ? lm[k][1] : NONE); this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  // A box with texture sizes in metres. skip: letters of faces to leave out (x X y Y z Z, capitals are the high sides).
  box(x0, y0, z0, x1, y1, z1, S, t, o = {}) {
    const s = 1 / S.size, L = S.L, sk = o.skip || '', ox = o.ox || 0, f = (c, n, a, b) => this.quad(c, n, c.map((p) => [(p[a] + ox) * s, -p[b] * s]), L, t, o.ao ? c.map((p) => (p[1] < y0 + 1e-6 ? o.ao : 255)) : null);
    if (!sk.includes('x')) f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], 2, 1); if (!sk.includes('X')) f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], 2, 1);
    if (!sk.includes('z')) f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], 0, 1); if (!sk.includes('Z')) f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], 0, 1);
    if (!sk.includes('Y')) f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], 0, 2); if (!sk.includes('y')) f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], 0, 2);
  }
  // Pushes a line of points along a straight way. P: [[a, b]...] in the plane of (A, B); from o along D for length len. smooth joins normals over soft corners.
  sweep(P, o, A, B, D, len, S, t, { soft = false, caps = true, m0 = 0, m1 = 0, flip = false } = {}) {
    const s = 1 / S.size, n = P.length, N = [], at = (p, d) => [0, 1, 2].map((k) => o[k] + A[k] * p[0] + B[k] * p[1] + D[k] * d); let run = 0;
    for (let i = 0; i < n - 1; i++) { let x = P[i + 1][1] - P[i][1], y = -(P[i + 1][0] - P[i][0]); const l = Math.hypot(x, y) || 1; N.push([x / l, y / l]); }
    for (let i = 0; i < n - 1; i++) {
      const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), na = soft && i ? avg(N[i - 1], N[i]) : N[i], nb = soft && i < n - 2 ? avg(N[i], N[i + 1]) : N[i], w = (q) => [0, 1, 2].map((k) => A[k] * q[0] + B[k] * q[1]), a = w(na), b = w(nb), e0 = (p) => m0 * p[0], e1 = (p) => len + m1 * p[0];
      const c = [at(P[i], e0(P[i])), at(P[i], e1(P[i])), at(P[i + 1], e1(P[i + 1])), at(P[i + 1], e0(P[i + 1]))], uv = [[e0(P[i]) * s, run * s], [e1(P[i]) * s, run * s], [e1(P[i + 1]) * s, (run + l) * s], [e0(P[i + 1]) * s, (run + l) * s]], nn = [a, a, b, b], q = this.count; run += l;
      for (let k = 0; k < 4; k++) this.v(...c[k], ...nn[k], ...uv[k], S.L, t); const e = cross(sub(c[1], c[0]), sub(c[3], c[0])), f = e[0] * a[0] + e[1] * a[1] + e[2] * a[2] < 0; f ? this.i.push(q, q + 2, q + 1, q, q + 3, q + 2) : this.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
    if (caps) for (const [d, sg] of [[0, -1], [len, 1]]) { const q = this.count, nn = D.map((k) => k * sg); for (const p of P) this.v(...at(p, d + (sg < 0 ? m0 : m1) * p[0]), ...nn, p[0] * s, p[1] * s, S.L, t); for (let i = 1; i < n - 1; i++) { const e = cross(sub(at(P[i], 0), at(P[0], 0)), sub(at(P[i + 1], 0), at(P[0], 0))), f = e[0] * nn[0] + e[1] * nn[1] + e[2] * nn[2] < 0; f ? this.i.push(q, q + i + 1, q + i) : this.i.push(q, q + i, q + i + 1); } }
  }
  // A turned shape around an upright line. P: [[radius, height]...] from the bottom up.
  lathe(P, x, y, z, S, t, n = 10) { const s = 1 / S.size, b = this.count, k = P.length; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); for (let j = 0; j < k; j++) { const p = P[Math.max(0, j - 1)], q = P[Math.min(k - 1, j + 1)]; let nx = q[1] - p[1], ny = -(q[0] - p[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; this.v(x + P[j][0] * c, y + P[j][1], z + P[j][0] * d, nx * c, ny, nx * d, (i / n) * 6.28 * 0.05 * s, -P[j][1] * s, S.L, t); } } for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const a = b + i * k + j, c = a + k; this.i.push(a, a + 1, c + 1, a, c + 1, c); } }
  // A packed model from props.bin, turned by r around y and moved.
  prop(lib, k, x, y, z, r = 0, o = {}) {
    const [v0, n, i0, ni] = lib.items[k], d = lib.view, c = Math.cos(r), s = Math.sin(r), b = this.count, sc = o.scale || 1, S = lib.stride; let q = v0 * S;
    for (let i = 0; i < n; i++, q += S) { const px = (d.getInt16(q, true) / 8000) * sc, py = (d.getInt16(q + 2, true) / 8000) * sc, pz = (d.getInt16(q + 4, true) / 8000) * sc, nx = d.getInt8(q + 8), ny = d.getInt8(q + 9), nz = d.getInt8(q + 10); this.p.push(x + px * c + pz * s, y + py, z - px * s + pz * c); this.n.push(nx * c + nz * s, ny, -nx * s + nz * c, 0); this.u.push(d.getInt16(q + 12, true) / 4096, d.getInt16(q + 14, true) / 4096); this.m.push(d.getUint8(q + 16), d.getUint8(q + 17), d.getUint8(q + 18), d.getUint8(q + 19)); const g = o.tint; this.t.push(g ? d.getUint8(q + 20) * g[0] : d.getUint8(q + 20), g ? d.getUint8(q + 21) * g[1] : d.getUint8(q + 21), g ? d.getUint8(q + 22) * g[2] : d.getUint8(q + 22), d.getUint8(q + 23)); this.l.push(NONE, NONE); }
    for (let i = 0; i < ni; i++) this.i.push(b + lib.index[i0 + i]);
  }
  arrays() { const n = this.count; return { p: new Float32Array(this.p), n: new Int8Array(this.n), u: new Float32Array(this.u), m: new Uint8Array(this.m), t: new Uint8Array(this.t), l: new Uint16Array(this.l), i: n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i) }; }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
