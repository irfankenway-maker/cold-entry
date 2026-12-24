// The echoes: a furnished room, and a street between houses. Two sides of sound each, made of real reflections instead of plain noise. No browser needed, so it can be measured in node.
const mix = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Adds one reflection that has lost its top: a short lump instead of a click.
const tap = (d, sr, t, g, soft) => { const i = Math.floor(t * sr), n = Math.max(1, Math.round(soft * sr)); for (let k = 0; k < n * 4 && i + k < d.length; k++) d[i + k] += (g * Math.exp(-k / n)) / n; };
// A room of 5 by 4 metres: every wall is a mirror that swallows some of the sound, mostly the high part, then the furniture scatters the rest.
// Every echo is as strong as the sound that makes it; how much of it you hear is up to audio.js.
const even = (L) => { for (const d of L) { let e = 0; for (const v of d) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < d.length; i++) d[i] *= e; } return L; };
export function room(sr, S = [5.1, 4.2, 2.6], T60 = 0.56) {
  const N = Math.floor(sr * 0.6), out = [new Float32Array(N), new Float32Array(N)], r = mix(7), src = [2.3, 2.0, 1.45], K = 5;
  for (let ch = 0; ch < 2; ch++) { const ear = [src[0] + (ch ? 0.09 : -0.09), src[1] + 0.35, 1.6]; for (let a = -K; a <= K; a++) for (let b = -K; b <= K; b++) for (let c = -K; c <= K; c++) { const n = Math.abs(a) + Math.abs(b) + Math.abs(c); if (!n || n > 7) continue; const p = [a, b, c].map((k, i) => (k % 2 ? k * S[i] + S[i] - src[i] : k * S[i] + src[i])), l = Math.hypot(p[0] - ear[0], p[1] - ear[1], p[2] - ear[2]), t = l / 343; if (t > 0.09) continue; tap(out[ch], sr, t + (r() - 0.5) * 0.0004, (Math.pow(0.74, n) / l) * (n % 2 ? -1 : 1) * (0.8 + 0.4 * r()), 0.00003 + n * 0.000035); } }
  for (const d of out) { let m = 0; for (let i = 0; i < N; i++) { m += (d[i] - m) * 0.016; d[i] -= m; } } // small rooms have no deep echo
  let e = 0; for (const v of out[0]) e += v * v; const g = Math.sqrt(e / (sr * T60 * 0.0724)) * 1.2; // the scattered part is about as strong as the reflections
  for (let ch = 0; ch < 2; ch++) { let a = 0, b = 0; for (let i = 0; i < N; i++) { const t = i / sr, k = 0.6 * Math.exp(-t * 7) + 0.07, w = r() * 2 - 1; a += (w - a) * k; b += (a - b) * 0.012; out[ch][i] += (a - b) * g * Math.sqrt((2 - k) / k) * 1.73 * Math.exp((-6.9 * t) / T60) * Math.min(1, Math.max(0, (t - 0.008) / 0.02)); } }
  return even(out);
}
// Outside: the house in front, the ones across the road, then a long soft roll.
export function street(sr) {
  const N = Math.floor(sr * 1.5), out = [new Float32Array(N), new Float32Array(N)], r = mix(19);
  for (const [t, g, side] of [[0.012, 0.5, 0], [0.026, 0.34, 0.3], [0.071, 0.42, -0.6], [0.094, 0.3, 0.5], [0.128, 0.26, 0.8], [0.171, 0.24, -0.8], [0.236, 0.17, 0.4], [0.318, 0.13, -0.5]]) for (let ch = 0; ch < 2; ch++) for (let k = 0; k < 9; k++) tap(out[ch], sr, t + k * k * 0.00032 * (1 + r()) + (ch ? 1 : -1) * side * 0.0003, g * (1 + (ch ? 1 : -1) * side * 0.6) * (r() < 0.5 ? -1 : 1) * 0.5, 0.00008 + t * 0.0009);
  for (let ch = 0; ch < 2; ch++) { let a = 0, b = 0; for (let i = 0; i < N; i++) { const t = i / sr, k = 0.3 * Math.exp(-t * 4) + 0.03; a += (r() * 2 - 1 - a) * k; b += (a - b) * 0.01; out[ch][i] += (a - b) * 0.012 * Math.sqrt((2 - k) / k) * Math.exp(-t * 4.4) * Math.min(1, t / 0.05); } }
  return even(out);
}
