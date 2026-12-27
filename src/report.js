// You on the radio: now and then you tell Overwatch what has been done, quietly, and sometimes she answers. Nothing here draws or plays, so tests can run it.
// It never says how many armed men are left, and nobody in the house hears it.
const GAP = [34, 62], PASS = 11, CALM = 4.5, TEAM = 3; // seconds between two reports, the least before one that matters, how long it has been quiet, and how long your team has said nothing
const ANSWER = { in: 0.6, up: 0.6, down: 0.5, floor: 0.75, contact: 0.65, tied: 0.6, civ: 0.7, near: 0.7, clue: 0.9, quiet: 0.45, hurt: 0.95 }; // how often she answers
export class Report {
  // say(key) and hq(key) play a line and give back how long it is, busy() is true while somebody else is talking
  constructor(r, { say, hq, busy = () => false, rand = Math.random }) { Object.assign(this, { r, say, hq, busy, rand }); this.t = 0; this.next = 0; this.last = 0; this.shot = -99; this.want = []; this.wait = null; this.told = new Set(); this.count = 0; this.at = null; this.to = null; this.heard = -99; }
  floor() { const r = this.r; return Math.max(0, Math.min(r.h.n - 1, Math.floor((r.me.y + 0.4) / r.h.FH))); }
  // One flat or house with a stair inside a building: nobody would call that a second floor.
  name(f) { return this.r.h.flat ? '' : `.${f + 1}`; }
  put(k, o = {}) { if (o.once !== false && this.told.has(k)) return; this.want = this.want.filter((w) => w.k !== k && !(o.move && w.move)); this.want.push({ k, at: this.t, for: 20, ...o }); }
  // Somebody else began to talk: whatever was being said is dropped, and so is the answer to it.
  stop() { this.wait = null; this.last = this.t; this.heard = this.t; }
  on(k, o) {
    const r = this.r; if (k === 'say' && o.p?.mate) this.heard = this.t; if (k === 'shot' || k === 'blast' || k === 'boom' || k === 'hurt') { this.shot = this.t; this.wait = null; } if (k === 'entered') this.put('in', { big: 1, for: 12, after: 2.2 });
    else if (k === 'die' && o.p?.armed && !o.p.mate && (o.mine || Math.hypot(o.p.x - r.me.x, o.p.z - r.me.z) < 8 && Math.abs(o.p.y - r.me.y) < 2)) this.put('contact', { once: false, for: 25 }); else if (k === 'hurt' && r.me.hp < 45) this.put('hurt', { big: 1, for: 25 }); else if (k === 'tied' && o.p) this.put(o.p.armed ? 'tied' : 'civ', { once: false, for: 18 });
    else if (k === 'clue') this.put('clue', { big: 1, for: 30, after: o.p ? 3.2 : 0.8 });
    else if (k === 'room') { const L = r.roomsLeft(), f = r.h.rooms[o.id].f; if (!L.length) return; if (r.h.n > 1 && !L.some((q) => q.f === f)) this.put(`floor${this.name(f)}`, { once: !this.r.h.flat, big: 1, for: 30 }); else if (L.length <= 3 && r.h.rooms.length > 7) this.put('near', { for: 25 }); }
  }
  calm() { const r = this.r, P = r.me; return this.t - this.shot > CALM && this.t - this.heard > TEAM && !r.team?.jobs.length /* they are clearing a room and talk themselves */ && !P.dead && !P.hang && !P.job && !r.people.some((p) => p.armed && !p.dead && !p.tied && !p.over && (p.mode === 'fight' || (['yield', 'down', 'shield', 'grab'].includes(p.mode) && Math.hypot(p.x - P.x, p.z - P.z) < 9 && Math.abs(p.y - P.y) < 2))) && !this.busy(); }
  step(dt) {
    const r = this.r, P = r.me; this.t += dt; if (r.done || P.dead || r.entered === undefined || r.range) { this.wait = null; return; }
    // on the stairs: say it when it is clear which way you go
    if (r.h.n > 1) { if (P.hang || r.roomOf(P) < 0) this.at = null; else { this.at ??= this.floor(); const y = P.y / r.h.FH, d = y - this.at, to = this.at + Math.sign(d); if (Math.abs(d) < 0.12) { this.to = null; this.want = this.want.filter((w) => !w.move); } else if (Math.abs(d) > 0.88) { this.at = to; this.to = null; } else if (Math.abs(d) > 0.3 && this.to === null && to >= 0 && to < r.h.n) { this.to = to; this.put(`${d > 0 ? 'up' : 'down'}${this.name(to)}`, { once: false, move: 1, big: 1, for: 7 }); } } }
    if (this.wait && this.t > this.wait.at) { const k = this.wait.k; if (this.t - this.wait.at > 5) this.wait = null; else if (this.calm()) { this.wait = null; this.last = this.t + this.hq(k); if (k === 'ask') this.wait = { k: 'fine', at: this.last + 0.7, me: 1 }; } return; }
    if (this.wait || (this.look = (this.look || 0) - dt) > 0) return; this.look = 0.25; const none = !r.roomsLeft().length; this.want = this.want.filter((w) => this.t - w.at < w.for && !(none && /^(floor|near)/.test(w.k))); if (!this.calm()) return;
    const big = this.want.find((w) => w.big && this.t - w.at >= (w.after || 0.4)), w = big && (!this.count || this.t - this.last > PASS) ? big : this.t > this.next ? this.want.find((q) => this.t - q.at >= (q.after || 0.4)) || (this.t - this.last > 80 ? { k: 'quiet' } : null) : null; if (!w) return;
    this.want = this.want.filter((q) => q !== w); this.told.add(w.k); this.count++; this.next = this.t + GAP[0] + (GAP[1] - GAP[0]) * this.rand();
    if (w.k === 'quiet' && this.rand() < 0.5) { this.last = this.t + this.hq('ask'); this.wait = { k: 'fine', at: this.last + 0.7, me: 1 }; return; }
    this.last = this.t + this.say(w.k); const kind = w.k.split('.')[0]; if (this.rand() < ANSWER[kind]) this.wait = { k: this.rand() < 0.35 && kind !== 'hurt' ? 'copy' : kind, at: this.last + 0.5 + 0.6 * this.rand() };
  }
}
