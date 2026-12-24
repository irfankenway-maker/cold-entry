// The weather over a place: which one it is, and what it does to the light of the hour. No drawing here.
import { rng } from '../rng.js';
// rain: how hard it falls. mist: how thick the air is, and from how far away you notice it. grey: how much of the sun and the blue is gone. hush: what is left of a small noise under the rain.
export const SKIES = {
  clear: { name: 'Clear', line: '', rain: 0, mist: 0, from: 16, grey: 0, hush: 1 },
  rain: { name: 'Rain', line: 'rain', rain: 0.7, mist: 0.014, from: 7, grey: 0.86, hush: 0.82 },
  storm: { name: 'Storm', line: 'thunderstorm', rain: 1, mist: 0.019, from: 6, grey: 0.95, hush: 0.74, bolts: true },
  fog: { name: 'Fog', line: 'fog', rain: 0, mist: 0.085, from: 1.5, grey: 0.7, hush: 1 },
};
export const wet = (k) => (SKIES[k]?.rain || 0) > 0;
// The same place at the same time of day always has the same weather, like the hour itself. Half of them are clear.
export const skyFor = (seed, wish) => { if (wish && wish !== 'any') return wish; const r = rng(seed * 3511 + 97); r(); const v = r(); return v < 0.5 ? 'clear' : v < 0.69 ? 'rain' : v < 0.87 ? 'storm' : 'fog'; };
// The hour under this sky. Clear leaves it alone.
export function under(T, k) {
  const S = SKIES[k]; if (!S || !S.grey) return T; const g = S.grey, day = !!T.sun, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sum = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, V = T.view;
  if (!day) { const lit = k === 'fog' ? [0.013, 0.0115, 0.0105] : [0.0104, 0.0101, 0.0104]; return { ...T, zen: mix(T.zen, [0.012, 0.0136, 0.0168], g), hor: mix(T.hor, [0.016, 0.0162, 0.0172], g), moon: 1 - g * 0.8, view: { ...V, zen: mix(V.zen, lit.map((v) => v * 0.62), g), hor: mix(V.hor, lit, g), halo: [0, 0, 0], disc: V.disc.map((v) => v * (k === 'fog' ? 0.03 : 0)), cloud: 0.97, lit: lit.map((v) => v * 0.75), stars: 0 } }; }
  const dim = k === 'storm' ? 0.4 : k === 'rain' ? 0.56 : 0.86, m = (sum(T.zen) + sum(T.hor)) / 2 * dim, warm = sum(T.halo) > 1.3 ? [1.12, 0.98, 0.94] : [0.94, 1, 1.07], c = warm.map((v) => v * m), zen = mix(T.zen, c.map((v) => v * 1.12), g), hor = mix(T.hor, c, g), halo = T.halo.map((v) => v * (1 - g) * 0.8);
  // What you see of the sky is darker than the light it gives, or a storm looks like bright fog.
  const deep = { storm: [0.17, 0.4, 0.52], rain: [0.4, 0.66, 0.85] }[k], see = deep && [zen, hor].map((q, i) => q.map((v, j) => v * deep[i] * [0.93, 1, 1.1][j]));
  return { ...T, zen, hor, halo, low: T.low.map((v) => v * dim), sun: { ...T.sun, power: T.sun.power * (1 - g) * (k === 'fog' ? 0.6 : 0.35) }, on: Math.min(1, T.on + 0.3), lamps: Math.max(T.lamps, k === 'fog' ? 0.1 : 0.14), glow: Math.max(T.glow, 0.3), view: { ...V, zen: see ? see[0] : zen, hor: see ? see[1] : hor, halo, disc: V.disc.map((v) => v * (k === 'fog' ? 0.02 : 0)), cloud: 0.98, lit: c.map((v) => v * (deep ? deep[2] : 1.25)) }, tone: mix(T.tone, [0.97, 1, 1.03], g).map((v) => v * (k === 'storm' ? 0.8 : k === 'rain' ? 0.92 : 1)) };
}
