// The other ways in while a raid runs: windows that break and can be climbed through, a rope from the roof, and places in walls where a charge makes a hole. No drawing here.
// house/ways.js says where they are. Nothing here ever happens to you by surprise: a hole is only blown by you, and a window only breaks when somebody shoots it or goes through it.
import { mend } from '../house/ways.js'; import { clamp } from './rules.js';
const HITS = 4; // so many bullets and the rest of the glass falls out
export class Breach {
  constructor(r) {
    this.r = r; const h = r.h; mend(h); this.panes = new Map(); this.plugs = []; this.own = false; for (const b of r.world.b) if (b.spot !== undefined) { b.off = false; this.plugs[b.spot] = b; } else if (b.window !== undefined) { b.off = false; b.mat = 'glass'; b.hits = 0; this.panes.set(b.window, b); }
    // A wall you can blow open is written like a door, so a charge works the same on both.
    this.walls = h.spots.map((s) => { const x = s.axis === 'x', w = s.s1 - s.s0, m = (s.s0 + s.s1) / 2; return { wall: s, id: 'w' + s.id, w, mid: m, x: x ? s.at : m, z: x ? m : s.at, y: s.y0, hx: x ? s.at : s.s0, hz: x ? s.s0 : s.at, cx: x ? 0 : 1, cz: x ? 1 : 0, ox: x ? 1 : 0, oz: x ? 0 : 1, d: { open: 0, y0: s.y0, y1: s.y1, ext: false }, charge: null, off: false }; });
  }
  // The place in a wall you are looking at, if there is one within reach.
  look(P, far) {
    const [hx, hy, hz] = P.head(), [ax, ay, az] = P.aim(); let best = null, bs = 0.6; for (const D of this.walls) { if (D.wall.open || D.charge || Math.abs(D.y - P.y) > 0.7) continue; const s = clamp((P.x - D.hx) * D.cx + (P.z - D.hz) * D.cz, 0.1, D.w - 0.1), gap = Math.hypot(P.x - D.hx - D.cx * s, P.z - D.hz - D.cz * s); if (gap > far) continue; const dx = D.x - hx, dy = D.y + 1.15 - hy, dz = D.z - hz, l = Math.hypot(dx, dy, dz) || 1, c = Math.max((ax * dx + ay * dy + az * dz) / l, gap < 0.9 ? Math.abs(ax * D.ox + az * D.oz) * (((D.x - hx) * D.ox + (D.z - hz) * D.oz) * (ax * D.ox + az * D.oz) > 0 ? 1 : 0) * 0.92 : 0); if (c < bs || (far > 1.4 && !this.free(P, D))) continue; bs = c; best = D; } return best;
  }
  // Nothing but air between you and that wall.
  free(P, D) { const [hx, hy, hz] = P.head(), n = this.r.doors.side(D, P.x, P.z) * (this.r.h.T / 2 + 0.05); return this.r.clear(hx, hy, hz, D.x + D.ox * n, D.y + 1.4, D.z + D.oz * n); }
  // The charge went off: a hole you can walk, see and shoot through.
  blow(D) { const r = this.r, s = D.wall; D.off = s.open = true; const b = this.plugs[s.id]; if (b) b.off = true; if (!this.own) { const n = r.nav; this.own = true; r.nav = Object.assign(Object.create(Object.getPrototypeOf(n)), n, { ok: n.ok.map((g) => g.slice()) }); } r.nav.through(r.world, s); r.lightDue = true; }
  // The glass goes. With somebody coming through it the frame and the curtain go too.
  pane(id, dir, through = false, who = 'me') {
    const r = this.r, w = r.h.windows[id], b = this.panes.get(id); if (!w || (w.broken && !(through && !w.through))) return; const first = !w.broken; w.broken = true; if (through) w.through = true; if (b) { if (through || !b.veil) b.off = true; else b.mat = 'cloth'; } r.lightDue = true; r.emit('smash', { w, dir, through, first, x: (w.s0 + w.s1) / 2, y: (w.y0 + w.y1) / 2, z: w.at, axis: w.axis }); if (first) { const s = (w.s0 + w.s1) / 2; r.noise(w.axis === 'z' ? s : w.at, (w.y0 + w.y1) / 2, w.axis === 'z' ? w.at : s, through ? 14 : 10, 'glass', who); }
  }
  shot(b, d, n, who) { b.hits += n; if (b.hits >= HITS && b.mat === 'glass' && (this.r.h.climb.includes(b.window) || this.r.h.rope === b.window)) this.pane(b.window, d, false, who); }
}
