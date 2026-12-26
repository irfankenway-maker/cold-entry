// Who holds the place: a street gang that runs, a crew that nails itself in, or trained men who come round behind you. No drawing here.
// They are not more of them and nobody sees or shoots quicker. They differ in what they do, and each can be told by its sound before it matters: a gang talks and shouts all the time, a dug in crew hammers, and trained men say almost nothing, but their radio clicks before one of them comes round.
import { rng } from '../rng.js';
// nerve: from, to (how brave). L: what is multiplied in the level. mute: how many of a hundred never make a sound behind a door. wear: their shirts and trousers. intel: what the briefing says. hear, do and tip: how they sound, what they do and how to beat them, for How to play.
export const CREWS = {
  gang: { name: 'Street gang', looks: ['a2', 'a3', 'a5', 'a9', 'a10', 'a12'], nerve: [0.12, 0.62], L: { yield: 1.15, hunt: 0.6, aim: 1.25, wit: 0.45 }, mute: 6, intel: ['A street gang, loud and jumpy. When it goes wrong they run to the next room and turn round there.', 'A gang from around here. You will hear them before you see them, and they do not stand still when it goes wrong.'], hear: 'Loud talk behind the doors, then shouting and running feet.', do: 'They fire fast and wild. When you shoot back, they run to the next room and wait there.', tip: 'Do not chase them. Catch one alone, and he often gives up.' },
  dug: { name: 'Dug-in crew', looks: ['a2', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10'], nerve: [0.45, 0.95], L: { yield: 0.85, hunt: 0.25, aim: 1, wit: 1 }, mute: 30, intel: ['They nail doors shut and wait behind them. Hammering tells you which room.', 'A crew that digs in. They board up a room, aim at its door and wait for you.'], hear: 'Hammering. Every blow tells you which door.', do: 'They nail doors shut from inside, aim at them and wait.', tip: 'Blow the door, or flash the room. Keep out of the doorway.' },
  pros: { name: 'Trained men', looks: ['a1', 'a3', 'a4', 'a7', 'a8', 'a11'], nerve: [0.62, 1], L: { yield: 0.55, hunt: 0.6, aim: 1, wit: 1.35 }, mute: 45, wear: [[0.62, 0.62, 0.66], [0.52, 0.56, 0.52], [0.5, 0.48, 0.46]], intel: ['Trained men, and quiet ones. Two clicks on a radio, and one of them is coming round behind you.', 'They have been trained as you have. One keeps you busy, another comes round. Listen for their radio.'], hear: 'A radio, and a few short words into it.', do: 'One of them fires past you to keep you busy, and another comes round behind you.', tip: 'Two clicks on a radio: turn round and cover the way you came.' },
};
export const KEYS = Object.keys(CREWS), UNKNOWN = ['Nobody has seen who is in there. Listen at the doors, and you will know.', 'We could not find out who they are. Their voices will tell you.'];
// The line about them on the page before a raid. known: false when nobody could find out.
export function crewIntel(k, n = 0, known = true) { const L = known ? CREWS[k]?.intel : UNKNOWN; return L ? ['Who they are', L[Math.abs(n) % L.length]] : null; }
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Crew {
  constructor(r, k, salt = 1) {
    const C = (this.C = CREWS[k]); this.r = r; this.k = k; this.R = rng(((r.h.seed * 577 + salt * 911) ^ 0x4c1f) >>> 0); this.next = 0; this.at = -99; this.nailed = 0; this.pinAt = 0; this.checkAt = 6 + this.R() * 6; this.shut = []; /* doors that were nailed before you came */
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
    const r = this.r, L = r.h.rooms.filter((q) => { if (q.type === 'hall' || q.doors.length !== 1 || q.st || r.face?.p?.room === q.id /* he has to get out */) return false; const D = r.doors.by[q.doors[0]]; if (!D || D.d.ext || D.block || D.d.open > 0.02 || r.doors.side(D, (q.in.x0 + q.in.x1) / 2, (q.in.z0 + q.in.z1) / 2) < 0) return false; return r.people.some((p) => p.armed && !p.asleep && p.room === q.id && r.doors.side(D, p.x, p.z) > 0); }), n = L.length > 1 && this.R() < 0.45 ? 2 : 1;
    // Nobody sits in such a room: one of those who are awake and on their feet has moved in there.
    if (!L.length) { const M = r.people.filter((p) => p.armed && !p.asleep && !p.lie && !p.yard && !p.goal && !p.wanted && p !== r.face?.p && p.clip !== 'sit'), Q = r.h.rooms.filter((q) => { const D = q.doors.length === 1 && r.doors.by[q.doors[0]], i = q.in; return q.type !== 'hall' && !q.st && D && !D.d.ext && !D.block && D.d.open <= 0.02 && (i.x1 - i.x0) * (i.z1 - i.z0) > 5 && r.doors.side(D, (i.x0 + i.x1) / 2, (i.z0 + i.z1) / 2) > 0 && !r.side.some((P) => r.roomOf(P) === q.id); }); const q = Q[Math.floor(this.R() * Q.length)], p = q && M.sort((a, b) => Math.abs(a.y - q.y) - Math.abs(b.y - q.y))[0], c = q && r.nav.land(q, (q.in.x0 + q.in.x1) / 2, (q.in.z0 + q.in.z1) / 2); if (p && c && r.doors.side(r.doors.by[q.doors[0]], c[0], c[1]) > 0 && !r.people.some((o) => o !== p && Math.abs(o.y - q.y) < 1 && Math.hypot(o.x - c[0], o.z - c[1]) < 0.7)) { p.x = c[0]; p.z = c[1]; p.y = q.y; p.room = q.id; if (p.floor !== undefined) p.floor = q.y; const D = r.doors.by[q.doors[0]]; p.yaw = Math.atan2(D.x - p.x, D.z - p.z); L.push(q); } }
    for (let i = 0; i < n && L.length; i++) { const q = L.splice(Math.floor(this.R() * L.length), 1)[0], D = r.doors.by[q.doors[0]], K = r.tricks.kicks + 1; D.block = { n: K, full: K, nails: 1 }; this.shut.push({ D, q: q.id }); this.nailed++; }
  }
  // Whoever has nailed himself in stays in there.
  stays(p) { if (this.k !== 'dug' || !p.armed || p.mate) return false; const q = this.r.h.rooms[this.r.roomOf(p)], D = q && q.doors.length === 1 && this.r.doors.by[q.doors[0]]; return !!D?.block?.nails && this.r.doors.side(D, p.x, p.z) > 0; }
  // The first time you come near a door that was nailed before you came, somebody in there drives in the last nails.
  knock() {
    const r = this.r, P = r.me; for (const S of this.shut) { const D = S.D; if (S.told || !D.block || Math.abs(D.y - P.y) > 1.2 || Math.hypot(D.x - P.x, D.z - P.z) > 8.5 || r.roomOf(P) < 0) continue; const p = r.people.find((o) => o.armed && !o.dead && !o.tied && !(o.stun > 0) && !(o.daze > r.time) && r.roomOf(o) === S.q); if (!p) continue; S.told = 1; S.p = p; S.n = 0; S.at = r.time + 0.3; }
    for (const S of this.shut) if (S.p && S.n < 3 && r.time >= S.at) { if (S.p.dead || S.p.tied || !S.D.block) { S.n = 9; continue; } S.n++; S.at = r.time + 0.35; r.emit('nail', { D: S.D, p: S.p, n: 6 + S.n }); r.noise(S.D.x, S.D.y + 1, S.D.z, 9, 'scrape', S.p); }
  }
  // Another door has been nailed shut. Do they go on?
  more() { return this.k === 'dug' && ++this.nailed < (this.r.h.big ? 5 : 3); }
  // ---- a gang
  // He breaks off and runs to another room, never past you. You hear him shout and you hear his feet.
  bolt(p) {
    const r = this.r, P = r.me; if (this.k !== 'gang' || p.runs > 2 || p.yard || p.lurk || p.trick || p.wanted || p === r.face?.p /* the man a case is about runs in his own way */ || p.lie || p.clip === 'sit' || p.up || p.rising || p.stun > 0 || p.daze > r.time || p.liar || r.stand?.holds(p) || r.time < (p.boltAt || 0) || !p.gun || !['fight', 'hold', 'hunt', 'wary'].includes(p.mode) || r.minds.flight(p) >= 0) return false; p.boltAt = r.time + 2.5; const here = r.roomOf(p), f = r.minds.floorAt(p.y), d0 = flat(p, P), eye = r.minds.eye(p), H = r.side.filter((o) => !o.out && Math.abs(o.y - p.y) < 1.5 && r.clear(...eye, ...o.head())) /* he only keeps away from those he can see, and from where he last knew you */; if (!H.length && p.known && Math.abs(p.known.y - p.y) < 1.5) H.push(p.known);
    const L = r.h.rooms.filter((q) => q.id !== here && q.type !== 'hall' && Math.abs(q.f - f) < 2 && !H.some((o) => r.roomOf(o) === q.id)).map((q) => { const x = (q.in.x0 + q.in.x1) / 2, z = (q.in.z0 + q.in.z1) / 2, m = r.people.some((o) => o !== p && o.armed && !o.dead && !o.tied && r.roomOf(o) === q.id); return { q, x, z, s: Math.hypot(x - p.x, z - p.z) + Math.abs(q.f - f) * 5 - (m ? 3 : 0) + this.R() * 2 }; }).sort((a, b) => a.s - b.s);
    for (const { q, x, z } of L.slice(0, 3)) { const W = r.minds.way(p, q.f, x, z); if (!W || W.length < 2 || W.some((s, i) => { const a = W[Math.max(0, i - 1)], n = Math.ceil(Math.hypot(s[0] - a[0], s[2] - a[2]) / 0.4) || 1; for (let j = 1; j <= n; j++) { const X = a[0] + ((s[0] - a[0]) * j) / n, Z = a[2] + ((s[2] - a[2]) * j) / n; if (H.some((o) => Math.hypot(o.x - X, o.z - Z) < Math.min(1.7, d0 - 0.15))) return true; } return false; })) continue;
      p.runs++; p.mode = 'flee'; p.regroup = 1; p.path = W; p.pi = 1; p.gait = 'run'; p.t = 0; p.duck = 0; p.burst = 0; p.blind = 0; p.dance = p.hid = null; p.corner = false; p.delay = 0; if (r.time > this.at + 1.2) { this.at = r.time; p.spoke = undefined; r.minds.say(p, 'bolt', 1); r.noise(p.x, p.y + 1.5, p.z, 8, 'shout', p); } r.wits?.told('bolt', p); return true; }
    return false;
  }
  // After a burst: does he stay for another one?
  breaks(p) { return this.k === 'gang' && this.R() < 0.55 && this.bolt(p); }
  // How many more rounds he fires at once.
  spray(p) { return this.k === 'gang' ? (p.gun === 'rifle' ? 2 + Math.floor(this.R() * 4) : Math.floor(this.R() * 3)) : 0; }
  // One of them goes down: in a gang whoever saw it runs.
  fell(q) { if (this.k !== 'gang' || !q.armed) return false; let n = 0; for (const p of this.r.people) if (p !== q && p.armed && !p.dead && Math.abs(p.y - q.y) < 1 && flat(p, q) < 9 && this.R() < 0.8 && this.r.clear(...this.r.minds.eye(p), q.x, q.y + 0.9, q.z) && this.bolt(p)) n++; return n > 0; }
  // ---- trained men
  // Two clicks, a word, and he goes. Whoever called it keeps you busy: his rounds go past you, so you know what it is.
  signal(p, k) { this.checkAt = this.r.time + 14 + this.R() * 10; this.r.emit('radio', { p, k }); }
  // One click: somebody near you answers his radio. It means nothing else, but only trained men have one.
  check() {
    const r = this.r, P = r.me; if (r.time < this.checkAt) return; this.checkAt = r.time + 1; const h = P.head(), p = r.people.filter((o) => o.armed && !o.dead && !o.tied && !o.asleep && !o.yard && !o.sees && !o.lurk && !(o.stun > 0) && !(o.daze > r.time) && ['idle', 'wary', 'hold', 'hunt'].includes(o.mode) && Math.abs(o.y - P.y) < 3.5 && flat(o, P) < 10 && !r.clear(...h, ...r.minds.eye(o))).sort((a, b) => flat(a, P) - flat(b, P))[0]; if (!p) return; this.signal(p, 'check'); r.minds.say(p, r.loud ? 'wait' : 'idle', 8);
  }
  pin(p) {
    const r = this.r, k = p.known; if (r.time < this.pinAt || !k || p.sees || !r.wits.can(p, ['hold', 'hunt', 'wary'])) return false; const e = r.minds.eye(p), open = (t) => { const d = flat(p, t); return d > 1.6 && d < 13 && r.clear(...e, t.x, t.y + 1.3, t.z); };
    // Straight at where he last knew you; when there is a wall between, at the doorway nearest to it that he can see.
    let t = Math.abs(k.y - p.y) < 1 && open(k) ? { x: k.x, y: k.y, z: k.z } : null; if (!t) { const q = r.h.rooms[r.roomOf(p)]; t = (q?.doors || []).map((i) => r.h.doors[i]).filter((d) => d.kind === 'arch' || d.open > 0.6).map((d) => { const s = (d.s0 + d.s1) / 2; return d.axis === 'x' ? { x: d.at, y: p.y, z: s } : { x: s, y: p.y, z: d.at }; }).filter(open).sort((a, b) => flat(a, k) - flat(b, k))[0]; } if (!t) return false;
    this.pinAt = r.time + 9; p.mode = 'fight'; p.t = 0; p.path = null; p.duck = 0; p.pinned = { ...t, till: r.time + 2.6 }; p.blind = p.gun === 'rifle' ? 5 : 3; p.wild = 1; p.wide = 0; p.shootAt = r.time + 0.9; this.pins = (this.pins || 0) + 1; return true;
  }
  // A few times a second.
  step(dt) {
    const r = this.r; if ((this.next -= dt) > 0) return; this.next = 0.4; if (!r.wits || r.done || r.entered === undefined || r.me.dead) return;
    if (this.k === 'dug') { this.knock(); for (const p of r.people) if (p.armed && p.mode === 'wary') p.went = 1; return; } // he does not come and look
    // He has heard you and is not sure of himself: some do not wait to see you.
    if (this.k === 'gang') for (const p of r.people) if (p.armed && !p.heardYou && !p.sees && ['wary', 'hold'].includes(p.mode) && p.known && r.time - p.known.t < 1.5 && p.known.sure >= 0.4) { p.heardYou = 1; if (this.R() < 0.4) this.bolt(p); }
    if (this.k === 'gang') { // alone, with you in the room and no way out: that is when they give up
      for (const p of r.people) if (p.armed && p.mode === 'fight' && p.sees && p.t > 1.4 && p.dist < 7 && !p.asked2 && !p.yard && !p.liar && (p.runs > 0 || r.score.dropped > 0) && !r.people.some((o) => o !== p && o.armed && !o.dead && !o.tied && ['fight', 'hold'].includes(o.mode) && Math.abs(o.y - p.y) < 1 && flat(o, p) < 6)) { p.asked2 = 1; if (this.R() < 0.4 * r.L.yield) { p.fake = false; r.minds.yield(p); } } return; }
    this.check(); if (r.time < r.wits.goneAt || r.time < (this.tryAt || 0)) return; this.tryAt = r.time + 1; const p = r.people.filter((o) => r.wits.can(o, ['hold', 'wary', 'hunt']) && o.known && r.time - o.known.t < 8 && o.known.sure >= 0.4 && Math.abs(o.known.y - o.y) < 4).sort((a, b) => b.known.t - a.known.t)[0]; if (p && r.wits.flank(p) && r.wits.goer !== p) this.pin(p);
  }
}
