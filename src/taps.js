// The sounds of the menus, made here and not recorded: knocks on felt and wood. Short, soft and rather deep; nothing rings and nothing is high (the owner's rule). Pure numbers, so tests/taps.test.js can measure them.
// A knock is a low tone that dies at once and slides down a little, with a breath of dull noise at the start. [when, pitch, how long, how loud, noise]
const KNOCKS = {
  move: [[0, 300, 0.016, 0.5, 0.3]], slide: [[0, 340, 0.011, 0.42, 0.16]], stop: [[0, 150, 0.03, 0.6, 0.14], [0.055, 135, 0.026, 0.32, 0.08]],
  pick: [[0, 235, 0.026, 0.7, 0.4], [0.052, 350, 0.034, 0.5, 0.12]], open: [[0, 196, 0.036, 0.75, 0.4], [0.06, 294, 0.05, 0.5, 0.1]], back: [[0, 294, 0.026, 0.55, 0.3], [0.055, 196, 0.044, 0.6, 0.12]],
  turn: [[0.018, 262, 0.026, 0.5, 0.2]], no: [[0, 125, 0.036, 0.85, 0.26], [0.09, 118, 0.04, 0.75, 0.2]],
};
const HISS = { turn: [0.11, 0.3], open: [0.13, 0.12] }; // a page that is turned: a soft breath of air
export const KINDS = Object.keys(KNOCKS);
export function tapOf(kind, rate, seed = 1) {
  const L = KNOCKS[kind], air = HISS[kind], long = Math.max(air ? air[0] : 0, ...L.map(([t, , d]) => t + d * 7)) + 0.01, n = Math.ceil(long * rate), out = new Float32Array(n); let r = seed * 7919; const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647) * 2 - 1, vary = 1 + ((seed % 3) - 1) * 0.035;
  for (const [t, hz, d, g, hush] of L) { let ph = 0, a = 0, b = 0; const from = Math.round(t * rate), k = 1 - Math.exp((-2 * Math.PI * 850) / rate); for (let i = from; i < n; i++) { const s = (i - from) / rate, up = Math.min(1, s / 0.0022), env = up * up * (3 - 2 * up) * Math.exp(-s / d); ph += (2 * Math.PI * hz * vary * (1 + 0.35 * Math.exp(-s / 0.008))) / rate; a += (rnd() - a) * k; b += (a - b) * k; out[i] += g * env * (Math.sin(ph) + 0.22 * Math.sin(ph * 1.98) * Math.exp(-s / (d * 0.5))) + hush * 5 * b * up * Math.exp(-s / 0.006); } }
  if (air) { let a = 0, b = 0, c = 0; const k = 1 - Math.exp((-2 * Math.PI * 720) / rate), low = 1 - Math.exp((-2 * Math.PI * 220) / rate); for (let i = 0; i < n; i++) { const s = i / rate / air[0]; a += (rnd() - a) * k; b += (a - b) * k; c += (b - c) * low; if (s < 1) out[i] += air[1] * 3 * (b - c) * Math.sin(Math.PI * Math.sqrt(s)) ** 2; } }
  const end = Math.round(0.008 * rate); for (let i = 0; i < end; i++) out[n - 1 - i] *= i / end; let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); for (let i = 0; i < n; i++) out[i] *= 0.7 / top; return out;
}
const LOUD = { move: 0.2, slide: 0.17, stop: 0.2, pick: 0.42, open: 0.44, back: 0.38, turn: 0.32, no: 0.4 };
// How loud and how fast each one is played. v: 0 to 1 along a slider, or how loud a step is (quieter while you hold a direction).
export const how = (k, v) => ({ g: LOUD[k] * (k === 'move' ? v ?? 1 : 1), rate: k === 'slide' ? 0.85 + 0.35 * (v ?? 0.5) : 1 });
