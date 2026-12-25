// The director of a replay: how fast it runs and where the camera from above wants to be. Quiet parts rush by, fights come slowly and close. No drawing, tested in node.
import { clamp } from '../sim/rules.js';
const FIGHT = new Set(['die', 'hurt', 'gone', 'boom', 'shot', 'bad']), KEY = new Set(['die', 'gone', 'hurt']), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const FAST = 5, SLOW = 0.35;
export class Director {
  // marks: what the recording wrote down ({ t, k, x, z }), long: how many seconds there are
  constructor(marks, long) { this.M = marks.filter((m) => FIGHT.has(m.k)); this.long = long; this.rate = 1; this.t = 0; this.side = 1; this.last = -99; this.x = this.z = null; this.near = 0; this.hold = 0; this.turn = 0; this.tip = 1.3; this.far = 1.5; }
  // The speed that suits this moment.
  tempo(t) {
    let slow = 0, gap = 1e9; for (const m of this.M) { const d = m.t - t; if (KEY.has(m.k)) slow = Math.max(slow, d >= 0 ? 1 - d / 0.5 : 1 + (d + 0.55) / 0.25); gap = Math.min(gap, d >= 0 ? d - 2 : -d - 1.3); }
    if (slow > 0) return 1 - (1 - SLOW) * clamp(slow * 2, 0, 1); gap = Math.min(gap, t + 0.5, this.long - t - 1); return clamp(1 + Math.max(0, gap) * 0.85, 1, FAST);
  }
  // What matters now: the fight that is on or about to start, and how much.
  hot(t) { let best = null, w = 0; for (const m of this.M) { if (m.x === undefined) continue; const d = m.t - t, k = ease(d >= 0 ? 1 - (d - 0.6) / 2.6 : 1 - (-d - 0.4) / 1.8) * (KEY.has(m.k) ? 1 : 0.75); if (k > w + 0.02) { w = k; best = m; } } return { m: best, w }; }
  // real: seconds that went by for whoever watches. P: where the player is. Fills in x, z, turn, tip, far.
  step(real, t, P) {
    this.t += real; const want = this.tempo(t); this.rate += (want - this.rate) * (1 - Math.exp(-real * (want < this.rate ? 9 : 2.2))); const { m, w } = this.hot(t), k = 1 - Math.exp(-real * 1.7), px = P.x, pz = P.z; if (m && w > 0.3 && t - this.last > 6) { this.side = -this.side; this.last = t; }
    this.near += ((m ? w : 0) - this.near) * (1 - Math.exp(-real * 2.4)); const to = m ? 0.5 * w : 0, X = px + ((m?.x ?? px) - px) * to, Z = pz + ((m?.z ?? pz) - pz) * to; if (this.x === null) { this.x = X; this.z = Z; } this.x += (X - this.x) * k; this.z += (Z - this.z) * k;
    const start = ease(1 - this.t / 4.5), end = ease(1 - (this.long - t) / 2.2), a = this.t * 0.16; this.turn = Math.sin(a) * 0.2 + this.side * 0.3 * ease(this.near) - start * 0.9 + end * 0.35; this.tip = 1.0 - 0.27 * ease(this.near) + 0.05 * Math.sin(a * 0.7 + 1) + start * 0.38 + end * 0.2; this.far = 0.92 - 0.36 * ease(this.near) + start * 0.85 + end * 0.45; this.calm = Math.max(start, end); return this;
  }
}
