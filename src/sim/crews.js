// Who holds the place: a street gang that runs, a crew that nails itself in, or trained men who come round behind you. No drawing here.
// They are not more of them and nobody sees or shoots quicker. They differ in what they do, and each can be told by its sound before it matters: a gang talks and shouts all the time, a dug in crew hammers, and trained men say almost nothing, but their radio clicks before one of them comes round.
import { rng } from '../rng.js';
// nerve: from, to (how brave). L: what is multiplied in the level. mute: how many of a hundred never make a sound behind a door. wear: their shirts and trousers. intel: what the briefing says. hear, do and tip: how they sound, what they do and how to beat them, for How to play.
export const CREWS = {
  gang: { name: 'Street gang', looks: ['a2', 'a3', 'a5', 'a9', 'a10', 'a12'], nerve: [0.12, 0.62], L: { yield: 1.15, hunt: 0.6, aim: 1.25, wit: 0.45 }, mute: 6, intel: ['A street gang, loud and jumpy. When it goes wrong they run to the next room and turn round there.', 'A gang from around here. You will hear them before you see them, and they do not stand still when it goes wrong.'], hear: 'Loud talk behind the doors, then shouting and running feet.', do: 'They fire fast and wild. When you shoot back, they run to the next room and turn round there.', tip: 'Do not run after them. Alone, many give up.' },
  dug: { name: 'Dug in crew', looks: ['a2', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10'], nerve: [0.45, 0.95], L: { yield: 0.85, hunt: 0.25, aim: 1, wit: 1 }, mute: 30, intel: ['They nail doors shut and wait behind them. Hammering tells you which room.', 'A crew that digs in. Nobody will come out to you: they board up a room and aim at its door.'], hear: 'Hammering. Every blow tells you which door.', do: 'They nail doors shut from the inside and aim at them. Nobody comes out to you.', tip: 'Blow the door, or flash the room. Keep out of the doorway.' },
  pros: { name: 'Trained men', looks: ['a1', 'a3', 'a4', 'a7', 'a8', 'a11'], nerve: [0.62, 1], L: { yield: 0.55, hunt: 0.6, aim: 1, wit: 1.35 }, mute: 45, wear: [[0.62, 0.62, 0.66], [0.52, 0.56, 0.52], [0.5, 0.48, 0.46]], intel: ['Trained men, and quiet ones. Two clicks on a radio, and one of them is coming round behind you.', 'They have been trained as you have. One keeps you busy, another comes round. Listen for their radio.'], hear: 'Nearly nothing: a few short words, and a radio.', do: 'One of them fires past you to keep you busy, and another comes round behind you.', tip: 'Two clicks on a radio: watch your back.' },
};
export const KEYS = Object.keys(CREWS), UNKNOWN = ['Nobody has seen who is in there. Listen at the doors, and you will know.', 'We could not find out who they are. Their voices will tell you.'];
// The line about them on the page before a raid. known: false when nobody could find out.
export function crewIntel(k, n = 0, known = true) { const L = known ? CREWS[k]?.intel : UNKNOWN; return L ? ['Who they are', L[Math.abs(n) % L.length]] : null; }
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Crew {
  constructor(r, k, salt = 1) {
    const C = (this.C = CREWS[k]); this.r = r; this.k = k; this.R = rng(((r.h.seed * 577 + salt * 911) ^ 0x4c1f) >>> 0); this.next = 0; this.at = -99; this.nailed = 0; this.pinAt = 0;
    r.L = { ...r.L }; for (const q in C.L) r.L[q] *= C.L[q]; if (r.wits) r.wits.k = Math.min(1.25, r.wits.k * C.L.wit);
    const [a, b] = C.nerve; for (const p of [...r.people, ...(r.late?.list || [])]) if (p.armed) { p.nerve = a + (b - a) * ((p.nerve - 0.2) / 0.8); if (k === 'pros') p.fake = false; p.runs = 0; }
    if (r.murmur) for (const [p, w] of r.murmur.who) if (p.armed) w.mute = w.odd < C.mute && !p.asleep;
    if (k === 'dug') { if (r.stand) { r.stand.no = false; r.stand.extra = 1; } if (r.tricks) { r.tricks.on.block = true; this.board(); } }
  }
  // How long until somebody comes round behind you again; a gang and a dug in crew never do.
  get gap() { return this.k === 'pros' ? 12 : 22; }
  get flanks() { return this.k === 'pros'; }
  // ---- a dug in crew
  // One or two rooms are nailed shut before you come: only rooms with one door, and only with somebody in there who is awake.
  board() {
    const r = this.r, L = r.h.rooms.filter((q) => { if (q.type === 'hall' || q.doors.length !== 1 || q.st) return false; const D = r.doors.by[q.doors[0]]; if (!D || D.d.ext || D.block || D.d.open > 0.02 || r.doors.side(D, (q.in.x0 + q.in.x1) / 2, (q.in.z0 + q.in.z1) / 2) < 0) return false; return r.people.some((p) => p.armed && !p.asleep && p.room === q.id && r.doors.side(D, p.x, p.z) > 0); }), n = L.length > 1 && this.R() < 0.45 ? 2 : 1;
    for (let i = 0; i < n && L.length; i++) { const q = L.splice(Math.floor(this.R() * L.length), 1)[0], D = r.doors.by[q.doors[0]], K = r.tricks.kicks + 1; D.block = { n: K, full: K, nails: 1 }; this.nailed++; }
  }
  // Another door has been nailed shut. Do they go on?
  more() { return this.k === 'dug' && ++this.nailed < (this.r.h.big ? 5 : 3); }
  // ---- a gang
  // He breaks off and runs to another room, never past you. You hear him shout and you hear his feet.
  bolt(p) {
    const r = this.r, P = r.me; if (this.k !== 'gang' || p.runs > 2 || p.yard || p.lurk || p.trick || p.wanted || p.lie || p.clip === 'sit' || p.up || p.rising || p.stun > 0 || p.daze > r.time || p.liar || r.stand?.holds(p) || r.time < (p.boltAt || 0) || !p.gun || !['fight', 'hold', 'hunt', 'wary'].includes(p.mode) || r.minds.flight(p) >= 0) return false; p.boltAt = r.time + 2.5; const here = r.roomOf(p), f = r.minds.floorAt(p.y), d0 = flat(p, P), H = r.side.filter((o) => !o.out && Math.abs(o.y - p.y) < 1.5);
    const L = r.h.rooms.filter((q) => q.id !== here && q.type !== 'hall' && Math.abs(q.f - f) < 2 && !H.some((o) => r.roomOf(o) === q.id)).map((q) => { const x = (q.in.x0 + q.in.x1) / 2, z = (q.in.z0 + q.in.z1) / 2, m = r.people.some((o) => o !== p && o.armed && !o.dead && !o.tied && r.roomOf(o) === q.id); return { q, x, z, s: Math.hypot(x - p.x, z - p.z) + Math.abs(q.f - f) * 5 - (m ? 3 : 0) + this.R() * 2 }; }).sort((a, b) => a.s - b.s);
    for (const { q, x, z } of L.slice(0, 3)) { const W = r.minds.way(p, q.f, x, z); if (!W || W.length < 2 || W.some((s, i) => { const a = W[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(s[0] - a[0], s[2] - a[2]) / 0.4) || 1; for (let j = 1; j <= n; j++) { const X = a[0] + ((s[0] - a[0]) * j) / n, Z = a[2] + ((s[2] - a[2]) * j) / n; if (H.some((o) => Math.hypot(o.x - X, o.z - Z) < Math.min(1.7, d0 - 0.15))) return true; } return false; })) continue;
      p.runs++; p.mode = 'flee'; p.regroup = 1; p.path = W; p.pi = 1; p.gait = 'run'; p.t = 0; p.duck = 0; p.burst = 0; p.blind = 0; p.dance = p.hid = null; p.corner = false; p.delay = 0; if (r.time > this.at + 1.2) { this.at = r.time; p.spoke = undefined; r.minds.say(p, 'bolt', 1); r.noise(p.x, p.y + 1.5, p.z, 8, 'shout', p); } r.wits?.told('bolt', p); return true; }
    return false;
  }
  // After a burst: does he stay for another one?
  breaks(p) { return this.k === 'gang' && this.R() < 0.42 && this.bolt(p); }
  // How many more rounds he fires at once.
  spray(p) { return this.k === 'gang' ? (p.gun === 'rifle' ? 2 + Math.floor(this.R() * 4) : Math.floor(this.R() * 3)) : 0; }
  // One of them goes down: in a gang whoever saw it runs.
  fell(q) { if (this.k !== 'gang' || !q.armed) return false; let n = 0; for (const p of this.r.people) if (p !== q && p.armed && !p.dead && Math.abs(p.y - q.y) < 1 && flat(p, q) < 7 && this.R() < 0.7 && this.bolt(p)) n++; return n > 0; }
  // ---- trained men
  // Two clicks, a word, and he goes. Whoever called it keeps you busy: his rounds go past you, so you know what it is.
  signal(p, k) { this.r.emit('radio', { p, k }); }
  pin(p) {
    const r = this.r, k = p.known; if (r.time < this.pinAt || !k || p.sees || !r.wits.can(p, ['hold', 'hunt', 'wary']) || Math.abs(k.y - p.y) > 1) return; const d = flat(p, k); if (d < 2 || d > 12 || !r.clear(...r.minds.eye(p), k.x, k.y + 1.3, k.z)) return; this.pinAt = r.time + 9; p.mode = 'fight'; p.t = 0; p.path = null; p.duck = 0; p.blind = p.gun === 'rifle' ? 5 : 3; p.wild = 1; p.wide = 0; p.shootAt = r.time + 0.9;
  }
  // A few times a second.
  step(dt) {
    const r = this.r; if ((this.next -= dt) > 0) return; this.next = 0.4; if (!r.wits || r.done || r.entered === undefined || r.me.dead) return;
    if (this.k === 'dug') { for (const p of r.people) if (p.armed && p.mode === 'wary') p.went = 1; return; } // he does not come and look
    if (this.k === 'gang') { // alone, with you in the room and no way out: that is when they give up
      for (const p of r.people) if (p.armed && p.mode === 'fight' && p.sees && p.t > 1.4 && p.dist < 7 && !p.asked2 && !p.yard && !p.liar && (p.runs > 0 || r.score.dropped > 0) && !r.people.some((o) => o !== p && o.armed && !o.dead && !o.tied && ['fight', 'hold'].includes(o.mode) && Math.abs(o.y - p.y) < 1 && flat(o, p) < 6)) { p.asked2 = 1; if (this.R() < 0.4 * r.L.yield) { p.fake = false; r.minds.yield(p); } } return; }
    if (r.time < r.wits.goneAt || r.time < (this.tryAt || 0)) return; this.tryAt = r.time + 1; const p = r.people.filter((o) => r.wits.can(o, ['hold', 'wary', 'hunt']) && o.known && r.time - o.known.t < 8 && o.known.sure >= 0.4 && Math.abs(o.known.y - o.y) < 1.5).sort((a, b) => b.known.t - a.known.t)[0]; if (p && r.wits.flank(p)) this.pin(p);
  }
}
