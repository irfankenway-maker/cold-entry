// Trees and leaves, for every place that has a garden or a field around it.
const q8 = (c) => c.map((v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255)));
export function trees({ b, S, R, rod, flat }) {
  // Leaves standing out of a ball at p, q wide. n: how many, q0: how large they are.
  function leafy(p, q, n, q0, m, leaf) { for (let i = 0; i < n; i++) { const u = R() * 6.28, v = R.range(-0.75, 1), w = Math.sqrt(1 - v * v), N = [Math.cos(u) * w, v, Math.sin(u) * w], c = [p[0] + N[0] * q * 0.86, p[1] + v * q * 0.86, p[2] + N[2] * q * 0.86], l = q0 * R.range(0.2, 0.36), t = R() * 6.28, A1 = [-Math.sin(u), 0, Math.cos(u)], B1 = [-Math.cos(u) * v, w, -Math.sin(u) * v], d1 = A1.map((k, j) => (k * Math.cos(t) + B1[j] * Math.sin(t) + N[j] * 0.55) * l), d2 = A1.map((k, j) => (-k * Math.sin(t) + B1[j] * Math.cos(t)) * l * 0.55), nn = [N[0] * 0.8, Math.min(1, N[1] * 0.7 + 0.45), N[2] * 0.8], Q = [c, c.map((k, j) => k + d1[j] * 0.5 + d2[j]), c.map((k, j) => k + d1[j]), c.map((k, j) => k + d1[j] * 0.5 - d2[j])], co = leaf(); flat(b, Q, nn, m, co); flat(b, Q, nn.map((k) => -k), m, co); } }
  // A tree: a trunk, a few limbs, and leaves standing out of dark balls. n: how many leaves on each ball.
  function tree(x, g, z, r, n = 130) {
    const bark = S('cord', 1.2), bt = q8([0.17, 0.13, 0.1]), m = S('wool', 1.3), big = n > 100 ? 0.62 : 1, H = r * R.range(1.25, 1.6), hue = R(), leaf = () => { const k = R.range(0.7, 1.25); return q8([(0.045 + hue * 0.05) * k, (0.085 + hue * 0.03) * k, 0.028 * k]); }, P = [[0, H + r * 0.75, 0, r * 0.62]]; rod(b, [x, g, z], [x, g + H, z], r * 0.075, bark, bt, 7); for (let i = 0, k = 5; i < k; i++) { const a = (i / k) * 6.28 + R(), d = r * R.range(0.5, 0.72); P.push([Math.cos(a) * d, H + r * R.range(0.12, 0.5), Math.sin(a) * d, r * R.range(0.42, 0.56)]); rod(b, [x, g + H * 0.8, z], [x + Math.cos(a) * d * 0.8, g + P[i + 1][1], z + Math.sin(a) * d * 0.8], r * 0.03, bark, bt, 5); }
    for (const [px, py, pz, q] of P) { b.lathe([[0.001, -q * 0.8], [q * 0.55, -q * 0.6], [q * 0.8, 0], [q * 0.55, q * 0.6], [0.001, q * 0.8]], x + px, g + py, z + pz, m, q8([0.025, 0.045, 0.014]), 7); leafy([x + px, g + py, z + pz], q, n, q * big, m, leaf); }
  }
  return { leafy, tree };
}
