// Bounding down a wall on a rope: both boots on the wall for a moment, then a push, and out and down in an arc. Your partner comes down like this; src/gfx/climb.js puts his boots where this says they are.
export const LEAP = { cycle: 1.05, stay: 0.3 };
// How far off the wall he is at this height, 0 to 1.
export const bound = (y) => { const p = -y / LEAP.cycle, f = p - Math.floor(p); return f < LEAP.stay ? 0 : Math.sin(((f - LEAP.stay) / (1 - LEAP.stay)) * Math.PI) ** 2; };
