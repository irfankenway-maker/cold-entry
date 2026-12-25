// What you hear of people before you see them: a few words behind a door, a cough, somebody asleep. Stand still at a shut door and listen, and it comes sooner. Some never make a sound, so silence proves nothing. No drawing.
const EAR = 9.5, NEAR = 2.3;
export class Murmur {
  constructor(r) { this.r = r; this.next = 2; this.calm = 0; this.still = 0; this.told = 0; this.tell = null; this.who = new Map(); for (const p of r.people) { const k = ((p.id * 7919 + r.h.seed * 31) >>> 0) % 100; this.who.set(p, { mute: k < 28 && !p.asleep, at: 0, n: 0, odd: k }); } }
  // Which doorway you are listening at: you stand still, close to it, and have not been in the room behind it.
  door() { const r = this.r, P = r.me, h = r.h, a = r.roomOf(P); if (a < 0 || this.still < 0.7) return null; for (const i of h.rooms[a].doors) { const d = h.doors[i], b = d.a === a ? d.b : d.a; if (b < 0 || r.seen.has(b)) continue; const s = (d.s0 + d.s1) / 2, [x, z] = d.axis === 'x' ? [d.at, s] : [s, d.at]; if (Math.hypot(x - P.x, z - P.z) < NEAR) return h.rooms[b]; } return null; }
  step(dt) {
    const r = this.r, P = r.me; if (P.dead || r.done || r.bench) return; this.still = P.speed < 0.4 ? this.still + dt : 0; if ((this.next -= dt) > 0) return; this.next = 0.25; const T = this.tell; if (T && r.time > T.at) { this.tell = null; if (!T.m.out && !T.m.foe && !T.p.sees) r.team.say(T.m, 'voices', 30); } if (r.time < this.calm) return; const q = this.door();
    for (const p of r.people) {
      const w = this.who.get(p); if (!w || w.mute || r.time < w.at || p.dead || p.tied || p.goal || p.sees || p.yard || p.trick || w.n > 5 || (r.loud ? !p.armed || !['idle', 'wary', 'hold'].includes(p.mode) || r.time - (p.seen ?? -99) < 8 || r.time - (p.shotAt ?? -99) < 8 : p.mode !== 'idle' || p.known)) continue; const d = Math.hypot(p.x - P.x, (p.y - P.y) * 1.6, p.z - P.z), here = q && r.roomOf(p) === q.id; if (d > EAR || (!here && (r.rand() > 0.12 || r.time < 6))) continue; const [x, y, z] = P.head(), e = r.minds.eye(p); if (r.clear(x, y, z, ...e)) continue; /* you can see him: he has no need to be heard */
      w.n++; w.at = r.time + 9 + r.rand() * 9; this.calm = r.time + (here ? 2.6 : 5) * (r.loud ? 1.8 : 1) + r.rand() * 3; const say = !p.asleep && p.armed && (w.odd + w.n) % 3; if (say) r.minds.say(p, r.loud ? 'wait' : 'idle', 4); /* once the shooting has begun they whisper */ else r.emit('hear', { p, k: p.asleep ? 'snore' : 'cough' });
      // One of yours next to that room has heard it too, now and then.
      const t = r.team, m = t && r.time > this.told && say && t.left.find((o) => !o.foe && Math.hypot(o.x - p.x, o.z - p.z) < 6 && Math.abs(o.y - p.y) < 1 && Math.hypot(o.x - P.x, o.z - P.z) < 5); if (m && here && r.rand() < 0.55) { this.told = r.time + 70; this.tell = { at: r.time + 1.9, m, p }; } return;
    }
  }
}
