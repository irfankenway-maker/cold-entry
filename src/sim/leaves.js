// What each door is made of, how heavy it is, and whether it creaks or rattles. Always the same for the same house.
const KIND = { // how quickly it swings, how far its noise carries
  front: { heavy: 0.78, loud: 1.15 }, steel: { heavy: 0.72, loud: 1.4 }, wood: { heavy: 0.95, loud: 1 }, light: { heavy: 1.12, loud: 0.8 }, plank: { heavy: 1.05, loud: 1.1 },
};
const dice = (a, b) => { let t = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b + 7) | 0, 0x85ebca6b)) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Old houses creak more than new flats, doors in a shack hang loose.
export function leafOf(h, d) {
  const wet = [d.a, d.b].some((k) => k >= 0 && ['bathroom', 'wc'].includes(h.rooms[k].type)), poor = h.land === 'slum', raw = h.land === 'drill', kind = d.steel ? 'steel' : poor || raw ? 'plank' : d.ext || d.kind === 'front' ? 'front' : wet && h.sg ? 'light' : 'wood', K = KIND[kind], old = poor ? 0.55 : raw ? 0.1 : h.sg ? 0.16 : 0.36;
  return { kind, heavy: K.heavy, loud: K.loud, creak: dice(h.seed, d.id * 3) < old, loose: kind !== 'front' && dice(h.seed, d.id * 3 + 1) < (poor ? 0.8 : kind === 'light' ? 0.5 : 0.22) };
}
export const SLOW = 2.5; // pushed quicker than this it has no time to creak
