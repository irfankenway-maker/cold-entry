// The time of day: where the sun or moon stands, the colours of the sky, and what people do with their lamps and curtains. No drawing here.
import { rng } from '../rng.js'; import { SKIES, under } from './weather.js';
// zen, hor: the sky above and at the horizon. halo: the glow around the sun. low: light from the ground far away. sun: colour, strength and height (radians). lamps: street and porch lamps. glow: lit windows and signs. on: how many lamps burn inside. in: how much light the windows let in. fill: a little light that finds its way into every room. eye: how far the eye gets used to it.
// The numbers in view are for the drawn sky; at night the light uses its own, a little brighter, because eyes get used to the dark.
export const HOURS = {
  night: { name: 'Night', line: 'Night', zen: [0.014, 0.02, 0.034], hor: [0.014, 0.02, 0.034], halo: [0, 0, 0], low: [0, 0, 0], sun: null, most: 1.6, lamps: 1, glow: 1, on: 1, in: 1, fill: [0, 0, 0], eye: 0.72, view: { zen: [0.0026, 0.0036, 0.0068], hor: [0.0062, 0.0062, 0.0082], halo: [0.0035, 0.005, 0.008], disc: [1.5, 1.7, 2.1], size: 0.016, cloud: 0.35, lit: [0.006, 0.0065, 0.008], stars: 1 }, tone: [1, 1, 1] },
  morning: { name: 'Morning', line: 'Morning', zen: [0.36, 0.56, 1.0], hor: [0.95, 1.05, 1.15], halo: [1.5, 1.0, 0.55], low: [0.24, 0.24, 0.21], sun: { color: [1, 0.84, 0.62], power: 3.6, up: [0.4, 0.62] }, most: 6, lamps: 0, glow: 0.05, on: 0.35, in: 2.4, fill: [0.018, 0.02, 0.022], eye: 0.83, view: { disc: [60, 50, 36], size: 0.012, cloud: 0.42, lit: [1.5, 1.4, 1.28], stars: 0 }, tone: [1.0, 1.0, 1.0] },
  noon: { name: 'Afternoon', line: 'Afternoon', zen: [0.36, 0.6, 1.15], hor: [0.95, 1.1, 1.3], halo: [0.9, 0.8, 0.6], low: [0.34, 0.33, 0.29], sun: { color: [1, 0.94, 0.82], power: 4.8, up: [0.75, 1.0] }, most: 6, lamps: 0, glow: 0.04, on: 0.22, in: 2.4, fill: [0.018, 0.02, 0.022], eye: 0.83, view: { disc: [60, 56, 46], size: 0.012, cloud: 0.5, lit: [1.75, 1.72, 1.66], stars: 0 }, tone: [1.0, 1.0, 1.0] },
  evening: { name: 'Evening', line: 'Sunset', zen: [0.13, 0.17, 0.33], hor: [0.46, 0.34, 0.36], halo: [2.6, 1.0, 0.26], low: [0.1, 0.075, 0.06], sun: { color: [1, 0.5, 0.18], power: 3.4, up: [0.16, 0.27] }, most: 5, lamps: 0.35, glow: 0.55, on: 0.7, in: 3.2, fill: [0.016, 0.013, 0.012], eye: 0.83, view: { disc: [52, 24, 8], size: 0.017, cloud: 0.55, lit: [1.5, 0.62, 0.32], stars: 0 }, tone: [1.05, 1.0, 0.93] },
};
const seenHours = {}; // the hour at this place, with its weather
export const hourOf = (h) => { const t = h.time || 'night', k = `${t}|${h.wx || ''}`; return h.wx ? seenHours[k] || (seenHours[k] = under(HOURS[t], h.wx)) : HOURS[t]; };
// How it is out there, in a few words for the page before a raid.
export const hourLine = (h) => { const w = SKIES[h.wx]?.line; return HOURS[h.time || 'night'].line + (w ? `, ${w}` : ''); };
export const DAYS = ['morning', 'noon', 'evening'], isDay = (t) => !!t && t !== 'night';
// Which time of the day it is at this place. The same place always has the same one; evenings come up a little more often.
export const dayOf = (seed) => { const r = rng(seed * 6151 + 29); r(); const v = r(); return v < 0.38 ? 'morning' : v < 0.74 ? 'noon' : 'evening'; };
export const hourFor = (seed, wish) => (wish === 'day' ? dayOf(seed) : wish || 'night');
// Where the sun or moon stands: a direction from the house. In front of the house more often than behind it.
export function skyAt(h) {
  const T = hourOf(h), r = rng(h.seed * 2657 + 71); r(); if (!T.sun) { const m = around0(h); return { dir: m, up: m[1] }; } const side = r.chance(0.5) ? 1 : -1, back = r.chance(0.28), a = side * r.range(0.45, 1.05), e = r.range(...T.sun.up), c = Math.cos(e); return { dir: [Math.sin(a) * c, Math.sin(e), (back ? 1 : -1) * Math.cos(a) * c], up: e };
}
// The moon's place, the same as its lamp in around.js.
const around0 = (h) => { const v = h.flat ? [-18, 40, h.D / 2 + 44] : h.sg ? [16, 44, h.D / 2 + 40] : [14, 46, h.D / 2 + 40], l = Math.hypot(...v); return v.map((k) => k / l); };
// The colour of the open sky in one direction. The picture in gfx/sky.js follows the same recipe.
export function skyColor(T, S, d) { const up = Math.max(0, d[1]), k = Math.pow(up, 0.5), s = Math.max(0, d[0] * S[0] + d[1] * S[1] + d[2] * S[2]), l = Math.hypot(d[0], d[2]) || 1, m = Math.hypot(S[0], S[2]) || 1, a = Math.max(0, (d[0] * S[0] + d[2] * S[2]) / l / m), g = 0.6 * Math.pow(s, 5) + 0.4 * a * a * Math.exp(-up * 6); return [0, 1, 2].map((i) => T.hor[i] * (1 - k) + T.zen[i] * k + T.halo[i] * g); }
// Rays that meet nothing are sorted by where they went: up, six ways along the horizon, or down to the ground far away.
export const skyWay = (x, y, z) => (y <= -0.1 ? -9 : y > 0.55 ? -2 : -3 - Math.min(5, Math.floor(((Math.atan2(x, z) + Math.PI) / 6.28319) * 6)));
export function skyTable(h) {
  const T = hourOf(h), S = skyAt(h).dir, O = [], mean = (L) => [0, 1, 2].map((i) => L.reduce((a, c) => a + c[i], 0) / L.length); O[2] = mean([0.65, 0.8, 0.95].flatMap((y) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const c = Math.sqrt(1 - y * y), a = k * 0.7854; return skyColor(T, S, [c * Math.sin(a), y, c * Math.cos(a)]); })));
  for (let k = 0; k < 6; k++) O[3 + k] = mean([0, 0.12, 0.28, 0.45].flatMap((y) => [0.2, 0.5, 0.8].map((u) => { const a = ((k + u) / 6) * 6.28319 - Math.PI, c = Math.sqrt(1 - y * y); return skyColor(T, S, [c * Math.sin(a), y, c * Math.cos(a)]); }))); O[9] = T.low; return O;
}
// The sun as a lamp far away, or the moon.
export function skyLamp(h, moon) { const T = hourOf(h); if (!T.sun) return T.moon === undefined ? moon : { ...moon, power: moon.power * T.moon }; const S = skyAt(h).dir, L = 240; return { k: 'sun', x: h.W / 2 + S[0] * L, y: S[1] * L, z: h.D / 2 + S[2] * L, rad: 2.6, power: T.sun.power * L * L, color: T.sun.color, on: true, out: true }; }
// By day curtains are drawn back and fewer lamps burn. Lamps for the dark corners stay.
export function daylight(h, time, sky) {
  if (sky && sky !== 'clear' && SKIES[sky]) h.wx = sky; if (!isDay(time)) return h; h.time = time; const T = hourOf(h), r = rng(h.seed * 509 + 17), late = time === 'evening';
  for (const w of h.windows) if (w.drape === 'shut') { const v = r(); w.drape = v < (late ? 0.5 : 0.62) ? 'open' : v < 0.85 ? 'blind' : 'shut'; } else r();
  for (const l of h.lamps) { const q = h.rooms[l.room], dark = !q?.windows?.length, v = r(); if (l.tv) continue; if (dark && l.main && h.mood !== 'dark' && v < (h.mood === 'asleep' ? 0.35 : 0.7)) l.on = true; else if (l.on && v > (dark ? 0.8 : T.on)) l.on = false; } return h;
}
