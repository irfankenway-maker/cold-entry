// Your own breath: running, climbing and being shot at make it quick and deep, standing still calms it. It moves the gun a little at the hip and can be heard; it never moves your aim, and nobody else hears it.
import { clamp } from './rules.js';
export const LOUD = 0.3; // from this effort on you hear yourself
export class Breath {
  constructor() { this.wind = 0; /* out of breath */ this.nerve = 0; /* frightened */ this.t = 0; this.in = false; }
  get k() { return clamp(Math.max(this.wind, this.nerve * 0.75), 0, 1); }
  jolt(k) { this.nerve = Math.min(1, this.nerve + k); }
  // Returns what to be heard: a breath in or out, or nothing.
  step(dt, P) {
    const run = P.sprint && P.speed > 2, load = run ? 1 / 11 : P.vault || P.hang ? 1 / 14 : P.tools.up > 0.5 && P.speed > 1 ? 1 / 40 : 0; this.wind = clamp(this.wind + (load ? dt * load : (-dt / 15) * (P.speed > 1.5 ? 0.55 : P.crouch ? 1.25 : 1)), 0, 1); this.nerve = Math.max(0, this.nerve - dt / 9); if (P.hp < 45) this.nerve = Math.max(this.nerve, 0.75 * (1 - P.hp / 90));
    const k = this.k; this.t += dt * (0.24 + 0.46 * k); const q = this.t % 1 < 0.42; if (q === this.in) return null; this.in = q; return k > LOUD && !P.focus.on ? { in: q, k } : null;
  }
  // How far the chest is lifted, -1 to 1, and how much that shows.
  get lift() { const t = this.t % 1; return t < 0.42 ? -Math.cos((t / 0.42) * Math.PI) : Math.cos(((t - 0.42) / 0.58) * Math.PI); }
}
