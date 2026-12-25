// Body types: makes the people broader, heavier, taller or leaner when they are loaded. Nothing is drawn twice for it, so it costs nothing while you play.
// tall: height, sh: shoulders, ch: chest from front to back, wa: waist, hip, belly: how far it stands out (metres), trap: neck to shoulder (metres), neck, arm, fore: lower arm, hand, leg: thigh, calf, foot, head
const EVEN = { tall: 1, sh: 1, ch: 1, wa: 1, hip: 1, belly: 0, trap: 0, neck: 1, arm: 1, fore: 1, hand: 1, leg: 1, calf: 1, foot: 1, head: 1 };
const T = {
  strong: { sh: 1.15, ch: 1.13, wa: 1.09, hip: 1.05, trap: 0.018, neck: 1.17, arm: 1.27, fore: 1.2, hand: 1.07, leg: 1.2, calf: 1.17, foot: 1.07 },
  broad: { tall: 1.02, sh: 1.2, ch: 1.2, wa: 1.17, hip: 1.09, belly: 0.012, trap: 0.022, neck: 1.24, arm: 1.34, fore: 1.25, hand: 1.09, leg: 1.27, calf: 1.22, foot: 1.09 },
  heavy: { sh: 1.15, ch: 1.2, wa: 1.27, hip: 1.17, belly: 0.06, trap: 0.012, neck: 1.26, arm: 1.3, fore: 1.2, hand: 1.07, leg: 1.27, calf: 1.18, foot: 1.06, head: 1.03 },
  stocky: { tall: 0.965, sh: 1.17, ch: 1.17, wa: 1.18, hip: 1.12, belly: 0.025, trap: 0.018, neck: 1.22, arm: 1.3, fore: 1.22, hand: 1.06, leg: 1.27, calf: 1.22, foot: 1.05 },
  fit: { sh: 1.1, ch: 1.08, wa: 1.05, hip: 1.04, trap: 0.012, neck: 1.1, arm: 1.18, fore: 1.13, hand: 1.04, leg: 1.14, calf: 1.12, foot: 1.04 },
  lean: { tall: 1.02, sh: 1.05, ch: 1.03, wa: 1, hip: 1.02, trap: 0.006, neck: 1.05, arm: 1.09, fore: 1.07, hand: 1.02, leg: 1.08, calf: 1.07, foot: 1.03 },
  soft: { sh: 1.05, ch: 1.08, wa: 1.12, hip: 1.09, belly: 0.03, neck: 1.08, arm: 1.12, fore: 1.06, leg: 1.12, calf: 1.08 },
};
const is = (t, o = {}) => ({ ...EVEN, ...T[t], ...o });
// The same for one of your own team, in the build that was picked. Moss, Tully and Finch keep their own height.
export const build = (who, k) => is(k, who === 's2' ? { tall: (T[k]?.tall || 1) * 1.025 } : k === 'heavy' ? { belly: 0.035, wa: 1.2 } : k === 'stocky' ? { tall: 0.985, belly: 0.005 } : {});
export const BUILD = {
  s1: is('broad'), s2: is('strong', { tall: 1.025 }), s3: is('stocky', { tall: 0.99, belly: 0 }),
  s4: is('strong'), s5: is('strong'), s6: is('strong'), s7: is('strong'),
  a1: is('fit'), a2: is('stocky'), a3: is('strong', { tall: 1.02 }), a4: is('strong'), a5: is('lean', { tall: 0.99 }), a6: is('heavy'), a7: is('soft', { tall: 1.01 }), a8: is('broad', { tall: 1.03 }), a9: is('fit', { tall: 0.98, wa: 1.1 }), a10: is('stocky', { tall: 1, belly: 0.01 }), a11: is('heavy', { tall: 1.01, belly: 0.035, wa: 1.2 }), a12: is('lean', { sh: 1.03, arm: 1.08, neck: 1.02, trap: 0 }),
  c1: is('lean', { tall: 1, sh: 1.01, trap: 0, neck: 1 }), c2: is('soft'), c3: is('soft', { tall: 0.99, sh: 1.02 }), c4: is('lean', { tall: 1 }), c5: is('soft', { tall: 0.98 }), c6: is('heavy', { belly: 0.04, wa: 1.18, tall: 0.99 }),
};
// Another figure for the second person with the same clothes in one house.
export const other = (b = EVEN) => (b.sh > 1.12 ? { ...b, tall: b.tall * 0.965, sh: 1 + (b.sh - 1) * 0.5, ch: 1 + (b.ch - 1) * 0.5, wa: 1 + (b.wa - 1) * 0.4, belly: b.belly * 0.3, arm: 1 + (b.arm - 1) * 0.55, leg: 1 + (b.leg - 1) * 0.6, neck: 1 + (b.neck - 1) * 0.6 } : { ...b, tall: b.tall * 1.03, sh: b.sh + 0.07, ch: b.ch + 0.08, wa: b.wa + 0.1, belly: b.belly + 0.015, trap: b.trap + 0.006, arm: b.arm + 0.12, fore: b.fore + 0.08, leg: b.leg + 0.1, calf: b.calf + 0.08, neck: b.neck + 0.08 });
const ease = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, bump = (x, m, w) => Math.exp(-(((x - m) / w) ** 2)), mix = (a, b, t) => a + (b - a) * t;
const SIDE = ['Left', 'Right'], TORSO = new Set(['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder']);
// names: the bones, J: where the joints are, b: a body type. Gives `move(point, normal, bones, weights)` and the new joints.
export function shaper(names, parent, J, b = EVEN) {
  const at = (n) => J[names.indexOf(n)], hip = at('Hips'), s0 = at('Spine'), s1 = at('Spine1'), s2 = at('Spine2'), nk = at('Neck'), hd = at('Head'), sh = at('LeftArm')[1], t = b.tall;
  // The trunk widens smoothly from hip to shoulder; everything in it follows the same rule, so no seams open.
  const kx = (y) => (y < s0[1] ? mix(b.hip, b.wa, ease((y - hip[1] + 0.12) / (s0[1] - hip[1] + 0.12))) : y < s1[1] ? b.wa : mix(b.wa, b.sh, ease((y - s1[1]) / (sh - s1[1])))), kz = (y) => (y < s0[1] ? mix(b.hip, b.wa, ease((y - hip[1] + 0.12) / (s0[1] - hip[1] + 0.12))) : y < s1[1] ? b.wa : mix(b.wa, b.ch, ease((y - s1[1]) / (s2[1] - s1[1] || 0.1))));
  const cz = (y) => (y < s1[1] ? mix(hip[2], s1[2], ease((y - hip[1]) / (s1[1] - hip[1]))) : mix(s1[2], s2[2], ease((y - s1[1]) / (s2[1] - s1[1]))));
  const trunk = (p, o) => { const [x, y, z] = p, c = cz(y), top = ease((y - sh - 0.02) / (nk[1] - sh + 0.02)); /* the collar goes with the neck */ let X = x * mix(kx(y), b.neck, top * (1 - ease((Math.abs(x) - 0.07) / 0.08))), Z = c + (z - c) * mix(kz(y), b.neck, top); if (z > c) Z += b.belly * bump(y, s0[1] + 0.03, 0.13) * Math.max(0, 1 - (x / 0.19) ** 2); const Y = y + b.trap * bump(Math.abs(x), 0.09, 0.055) * ease((y - s2[1]) / (sh - s2[1])); o[0] = X * t; o[1] = Y * t; o[2] = Z * t; };
  const N = J.map(() => [0, 0, 0]), put = (n, v) => { N[names.indexOf(n)] = v; }, sc = (n) => at(n).map((v) => v * t);
  for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck']) put(n, sc(n)); const nn = N[names.indexOf('Neck')]; put('Head', hd.map((v, i) => nn[i] + (v - nk[i]) * t)); const B = {}; // bones with their own rule: where from, where to, which way, how thick
  const limb = (n, m, f, l = 1) => { const a = at(n), c = at(m), d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(...d); B[n] = { a, A: N[names.indexOf(n)], d: d.map((v) => v / L), L, f, l: t * l }; put(m, N[names.indexOf(n)].map((v, i) => v + d[i] * t * l)); };
  const lump = (n, k) => { B[n] = { a: at(n), A: N[names.indexOf(n)], k: k * t }; for (let i = 0; i < names.length; i++) { let p = i; while (p >= 0 && names[p] !== n) p = parent[p]; if (p >= 0 && names[i] !== n) { N[i] = J[i].map((v, a) => N[names.indexOf(n)][a] + (v - J[names.indexOf(n)][a]) * k * t); B[names[i]] = B[n]; } } };
  for (const s of SIDE) { for (const m of ['Shoulder', 'Arm']) { const a = at(s + m), o = [0, 0, 0]; o[0] = a[0] * kx(sh) * t; o[1] = a[1] * t; o[2] = (cz(a[1]) + (a[2] - cz(a[1])) * 1) * t; put(s + m, o); } limb(s + 'Arm', s + 'ForeArm', (q) => mix(b.arm, b.fore, ease((q - 0.55) / 0.5)) * (1 + (b.arm - 1) * 0.22 * bump(q, 0.32, 0.22))); limb(s + 'ForeArm', s + 'Hand', (q) => mix(b.fore, b.hand, ease((q - 0.35) / 0.6))); lump(s + 'Hand', b.hand);
    const u = at(s + 'UpLeg'); put(s + 'UpLeg', [u[0] * mix(1, b.hip, 1) * (1 + (b.leg - 1) * 0.35) * t, u[1] * t, u[2] * t]); limb(s + 'UpLeg', s + 'Leg', (q) => mix(b.leg, b.calf, ease((q - 0.45) / 0.6))); limb(s + 'Leg', s + 'Foot', (q) => mix(b.calf, b.foot, ease((q - 0.45) / 0.5))); lump(s + 'Foot', b.foot); }
  lump('Head', b.head / t); B.Neck = { a: nk, A: nn, d: [0, 1, 0], L: hd[1] - nk[1], f: () => b.neck, l: t };
  const R = names.map((n) => (TORSO.has(n) ? null : B[n])), o = [0, 0, 0], one = (i, p, n, q, m) => { const r = R[i]; if (!r) { trunk(p, q); if (m) { const kX = kx(p[1]), kZ = kz(p[1]); m[0] = n[0] / kX; m[1] = n[1]; m[2] = n[2] / kZ; } return; } const x = p[0] - r.a[0], y = p[1] - r.a[1], z = p[2] - r.a[2]; if (r.k) { q[0] = r.A[0] + x * r.k; q[1] = r.A[1] + y * r.k; q[2] = r.A[2] + z * r.k; if (m) { m[0] = n[0]; m[1] = n[1]; m[2] = n[2]; } return; } const D = r.d, e = x * D[0] + y * D[1] + z * D[2], f = r.f(e / r.L) * t, g = e * r.l; q[0] = r.A[0] + D[0] * g + (x - D[0] * e) * f; q[1] = r.A[1] + D[1] * g + (y - D[1] * e) * f; q[2] = r.A[2] + D[2] * g + (z - D[2] * e) * f; if (m) { const h = n[0] * D[0] + n[1] * D[1] + n[2] * D[2], j = r.l / f; for (let a = 0; a < 3; a++) m[a] = D[a] * h + (n[a] - D[a] * h) * j; } };
  const m = [0, 0, 0]; let drop = 0;
  const move = (p, n, bi, bw, P, M) => { P[0] = P[1] = P[2] = 0; if (M) M[0] = M[1] = M[2] = 0; let W = 0; for (let k = 0; k < bi.length; k++) { const w = bw[k]; if (!w) continue; one(bi[k], p, n, o, M && m); W += w; for (let a = 0; a < 3; a++) { P[a] += o[a] * w; if (M) M[a] += m[a] * w; } } for (let a = 0; a < 3; a++) P[a] /= W; P[1] -= drop; if (M) { const l = Math.hypot(M[0], M[1], M[2]) || 1; for (let a = 0; a < 3; a++) M[a] /= l; } return P; };
  /* the soles stay on the floor */ { const p = [0, 0, 0], f = names.indexOf('LeftFoot'); drop = move([at('LeftFoot')[0], 0, at('LeftFoot')[2]], null, [f], [1], p)[1]; } for (const j of N) j[1] -= drop;
  return { b, J: N, move, tip: (v, n) => move(v, null, [names.indexOf(n)], [1], [0, 0, 0]) };
}
