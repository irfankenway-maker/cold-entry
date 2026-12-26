// How fast a teammate's heart beats: calm at rest, faster while moving, at a door and in a fight, only by what he sees and does himself. No drawing.
const REST = { Moss: 58, Tully: 66, Finch: 62 };
// How he is: 'ok' unhurt, 'hurt' hit but on his feet, 'down' on the ground and still to be saved, 'gone' out of the raid.
export const state = (m) => (m.out ? (m.spent ? 'gone' : 'down') : m.hp < 100 ? 'hurt' : 'ok');
export function wish(m, r) {
  const s = state(m); if (s === 'gone') return 0; if (s === 'down') return 44; const T = r.team, hot = r.time - (T?.hot ?? -9), J = T?.job; let b = REST[m.name] || 62;
  if (m.moving > 0.2 || m.v > 0.6) b += 14 + Math.min(12, (m.v || 0) * 3); if (J && T.pair?.includes(m)) b = Math.max(b, J.step === 'enter' || J.step === 'go' ? 118 : 96); if (hot < 9) b = Math.max(b, 128 - Math.max(0, hot) * 3); if (m.foe) b = Math.max(b, 146);
  if (r.time - (m.fired ?? -9) < 2) b = Math.max(b, 152); if (s === 'hurt') b += 16; return Math.min(168, b);
}
// The heart itself: it speeds up quickly and calms down slowly. t is the time since the last beat, on is false once it has stopped.
export class Pulse {
  constructor(m) { this.m = m; this.rate = REST[m.name] || 62; this.t = (m.i || 0) * 0.31; this.gap = 60 / this.rate; this.k = 1; this.n = 0; }
  step(dt, r) {
    const w = wish(this.m, r); if (!w) { this.k = 0; this.rate = 0; return; } if (!this.rate) this.rate = 44; this.rate += (w - this.rate) * (1 - Math.exp(-dt / (w > this.rate ? 1.1 : state(this.m) === 'down' ? 1.6 : 7)));
    const weak = this.m.out ? 0.42 : 1; this.k += (weak - this.k) * (1 - Math.exp(-dt * 1.4)); this.t += dt; if (this.t >= this.gap) { this.t = Math.min(this.t - this.gap, 0.05); this.n++; const wob = Math.sin(this.n * 2.4) * (this.m.out ? 0.22 : 0.035); this.gap = (60 / this.rate) * (1 + wob); }
  }
  // The line at this moment, -0.3 to 1: a small wave, the sharp spike, a rounder wave after it.
  get y() { if (!this.k) return 0; const q = Math.sqrt(Math.min(1, this.gap)), g = (c, w, a) => a * Math.exp(-(((this.t - c) / w) ** 2)); return this.k * (g(0.07 * q, 0.022, 0.13) + g(0.145, 0.011, -0.16) + g(0.17, 0.012, 1) + g(0.2, 0.013, -0.3) + g(0.2 + 0.24 * q, 0.045 * q, 0.24)); }
}
