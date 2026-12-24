// Focus: for a few seconds time runs slowly for everybody. You look around as fast as always and your hands are quicker than theirs, so there is time to place a shot. Nothing is marked for you. No drawing in here.
import { clamp } from './rules.js';
// How slowly the world runs, how many real seconds a full bar lasts, how many seconds of the raid it takes to fill by itself, and the least you need to start.
export const RATE = 0.28, LAST = 5, FILL = 75, LEAST = 0.12;
export const GAIN = { down: 0.25, tie: 0.2, free: 0.2 };
export class Focus {
  constructor(r) { this.r = r; this.n = 1; this.on = false; this.e = 0; this.used = 0; }
  // How much quicker your own hands are than the world: they aim, fire, reload and change guns at about two thirds of their normal speed.
  get hand() { return 1 + (1 / this.r.rate - 1) * 0.55 * this.e; }
  // The part of a second that really passed is what counts for the bar, however slowly the world runs.
  step(dt, tap) {
    const r = this.r, real = dt / r.rate; if (tap) { if (this.on) this.end(); else if (this.n >= LEAST) { this.on = true; this.used++; r.emit('focus', { on: true }); } else r.emit('none', { k: 'focus' }); }
    if (this.on) { this.n = Math.max(0, this.n - real / LAST); if (!this.n) this.end(1); } else this.n = Math.min(1, this.n + dt / FILL); this.e += ((this.on ? 1 : 0) - this.e) * (1 - Math.exp(-real * 10)); if (!this.on && this.e < 0.01) this.e = 0;
  }
  end(empty) { if (!this.on) return; this.on = false; this.r.emit('focus', { on: false, empty: !!empty }); }
  // Stopping somebody who is armed, or tying anybody, gives some of it back.
  earn(k) { const a = this.n; this.n = clamp(a + GAIN[k], 0, 1); if (this.n > a) this.r.emit('earn', { k, n: this.n - a }); }
}
