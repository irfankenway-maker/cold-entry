// What the weather does in a raid: rain takes the edge off small noises, and thunder covers nearly everything while it rolls. No drawing here.
import { rng } from '../rng.js'; import { SKIES } from '../house/weather.js';
export class Weather {
  constructor(r, k, salt = 1) { this.r = r; this.k = k; this.S = SKIES[k] || SKIES.clear; this.dice = rng((r.h.seed || 1) * 77 + salt * 13 + 5); this.next = 8 + this.dice() * 8; this.L = []; this.cover = 0; this.n = 0; }
  // Lightning first, always. The thunder comes after it, sooner when it is close, and that wait is your warning.
  strike(wait = 0.5 + this.dice() * 2.9) { const v = 1 - wait / 5.2, q = { t: -wait, v, long: 2.8 + this.dice() * 1.7 + v }; this.L.push(q); this.n++; this.r.emit('bolt', { v, wait, a: this.dice() * 6.283, n: this.n }); return q; }
  step(dt) {
    if (!this.S.bolts) return; if ((this.next -= dt) <= 0) { this.strike(); this.next = 15 + this.dice() * 19; } let c = 0;
    for (const q of this.L) { const was = q.t; q.t += dt; if (was < 0 && q.t >= 0) this.r.emit('thunder', { v: q.v, long: q.long }); if (q.t > 0) c = Math.max(c, Math.min(1, q.t / 0.12, (q.long - q.t) / 0.9) * (0.7 + 0.3 * q.v)); } if (this.L.length && this.L[0].t > this.L[0].long) this.L.shift(); this.cover = Math.max(0, c);
  }
  // How well somebody out there can be made out from d metres away: as well as you see them.
  dim(d) { return Math.exp(-2 * this.S.mist * Math.max(0, d - this.S.from)); }
  // How much of a noise is left for somebody listening.
  hush(kind) { return (['boom', 'gun'].includes(kind) ? 1 : ['shot', 'glass', 'shout'].includes(kind) ? 0.5 + 0.5 * this.S.hush : this.S.hush) * (1 - (kind === 'boom' ? 0.35 : 0.78) * this.cover); }
}
