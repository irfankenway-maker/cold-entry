// The replay of a raid. While you play, the Tape writes down 20 times a second where everybody is and what they do, and everything that happens in between. The Deck plays that back into a fresh raid of the same house, which the view draws like any other. Nothing is kept after the next raid starts. No drawing here.
import { wrap, clamp } from './sim/rules.js';
export const STEP = 1 / 20, MOST = 40 * 60 / STEP; // forty minutes at most
const ANGLE = new Set(['yaw', 'pitch', 'aimYaw', 'headYaw', 'legYaw', 'dir', 'aimPitch', 'headPitch']), SOFT = new Set(['x', 'y', 'z', 'eye', 'sole', 'lean', 'ads', 'vx', 'vz', 'speed', 'side', 'block', 'kx', 'ky', 'cs', 'open', 'up', 'e', 'n', 'hp', 'clock', 't', 'spin', ...ANGLE]);
const ME = 'x y z yaw pitch vx vz eye sole crouch sprint lean ads hp dead block torch ir nvg at speed side daze busyHands kx ky toss hang vault job tie pickD mend fix sill'.split(' '), GUN = ['bolt', 'spare', 'mag', 'round'], TOOL = ['up', 'cam', 'put'], FOC = ['e', 'n', 'on'];
const MAN = 'x y z yaw pose clip cs hold aimYaw aimPitch headYaw headPitch legYaw mode lean kneel lurk duck moving dir stow dead away hp cap torch gun mate out tied yard room sore rope vault climb'.split(' '), DOOR = ['locked', 'off', 'charge', 'wedge', 'block'], LEAF = ['open', 'off'], LAMP = ['on', 'broken'], THING = ['done'], CAN = 'id x y z vx vz rest spin yaw chem smoke room'.split(' ');
// Every raid of the same house with the same people has these in the same order.
export function cast(r) {
  const L = [], add = (o, K, kind) => o && L.push({ o, K, kind }); add(r.me, ME, 'me'); r.me.guns.forEach((g) => add(g, GUN)); add(r.me.tools, TOOL); add(r.me.focus, FOC); for (const p of [...r.people, ...(r.late?.list || []), ...(r.team?.list || [])]) add(p, MAN, 'man'); for (const D of r.doors.list) { add(D, DOOR, 'door'); add(D.d, LEAF, 'leaf'); } for (const D of r.breach.walls) add(D, ['charge'], 'wall'); for (const l of r.h.lamps) add(l, LAMP); for (const w of r.h.windows) add(w, []); if (r.goal) { add(r.goal, ['ok', 'clock']); for (const t of r.goal.things || []) add(t, THING); } add(r.fuse, ['open']); add(r, ['power', 'time']); return L;
}
export class Tape {
  constructor(r) { this.r = r; this.L = cast(r); this.id = new Map(this.L.map((q, i) => [q.o, i])); this.S = this.L.map(() => ({})); this.F = []; this.E = []; this.next = 0; this.t = 0; this.bag = ''; this.marks = []; this.snap(); }
  // A value as it can be kept: people and doors become their number, small things are copied.
  pack(v, deep = 0) { if (typeof v === 'number') return Math.round(v * 1e4) / 1e4; if (v === null || typeof v !== 'object') return typeof v === 'function' || v === undefined ? null : v; const i = this.id.get(v); if (i !== undefined) return { $: i }; if (Array.isArray(v)) return deep > 2 || v.length > 12 ? null : v.map((q) => this.pack(q, deep + 1)); if (deep > 1 || v instanceof Map || v instanceof Set) return null; const o = {}; for (const k of Object.keys(v)) { if (k === 'r' || k === 'P' || k === 'path') continue; o[k] = this.pack(v[k], deep + 1); } return o; }
  snap() {
    const d = []; this.L.forEach((q, i) => { const S = this.S[i]; for (const k of q.K) { let v = this.pack(q.o[k]); const c = v !== null && typeof v === 'object' ? JSON.stringify(v) : v; if (S[k] === c || (c === null && S[k] === undefined)) continue; S[k] = c; d.push(i, k, v); } });
    const G = this.r.gear, b = { live: G.live.map((q) => this.thing(q)), cans: G.cans.map((q) => this.thing(q)), chems: G.chems.map((q) => this.thing(q)) }, c = JSON.stringify(b); const lit = (this.r.tricks?.torches || []).map((p) => this.id.get(p)); this.F.push({ t: this.t, d, b: c === this.bag ? null : b, lit: lit.length ? lit : null }); this.bag = c;
  }
  thing(q) { const o = {}; for (const k of CAN) o[k] = this.pack(q[k]) ?? undefined; return o; }
  // After every step of the raid, with what happened in it.
  step(dt, ev) {
    if (this.F.length > MOST) return; this.t += dt; for (const [k, o] of ev) { if (k === 'end' && this.over) continue; if (k === 'end') this.over = this.t; const q = {}; for (const n of Object.keys(o || {})) q[n] = this.pack(o[n], 0); if (k === 'chem' || k === 'throw') q.q = this.pack(o.q?.id); this.E.push([this.t, k, q]); const who = o?.p; const at = who?.x !== undefined ? who : o?.at ? { x: o.at[0], z: o.at[2] } : this.r.me; if (k === 'shot' && o.who === 'me') this.mark('shot', at); else if (k === 'die') this.mark(who?.armed || who?.gun ? 'die' : 'bad', at); else if (k === 'dead') this.mark('gone', at); else if (k === 'hurt') this.mark('hurt', at); else if (k === 'mate' && o.kind === 'down') this.mark('hurt', at); else if (k === 'boom' || k === 'flash') this.mark('boom', at); else if (k === 'tied') this.mark('tied', at); }
    if (this.t >= this.next) { this.next = this.t + STEP - 0.004; this.snap(); }
  }
  mark(k, at) { const m = this.marks[this.marks.length - 1]; if (k === 'shot' && m?.k === 'shot' && this.t - m.t < 1) return; this.marks.push({ t: this.t, k, x: +at.x.toFixed(2), z: +at.z.toFixed(2) }); }
  get long() { return this.t; }
}
export class Deck {
  // r: a fresh raid of the same house and people. on(k, o): what happened, for the picture and the sound; quiet while winding.
  constructor(tape, r, on) { this.T = tape; this.r = r; this.on = on; this.L = cast(r); this.t = 0; this.i = 0; this.e = 0; this.live = this.L.map(() => ({})); r.done = { won: true }; Object.defineProperty(r, 'lit_', { value: [], writable: true }); if (r.tricks) Object.defineProperty(r.tricks, 'torches', { get: () => (r.power ? [] : r.lit_) }); this.put(0, 0); }
  open(v) { if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map((q) => this.open(q)); if (v.$ !== undefined) return this.L[v.$]?.o ?? null; const o = {}; for (const k in v) o[k] = this.open(v[k]); return o; }
  set(i, k, v) { const { o, kind } = this.L[i]; if (kind === 'leaf' && k === 'open' && o.open !== v) { const D = this.L[i - 1].o; D.moved = true; if (Math.abs(v - (D.lit ?? 9)) > 0.05) { D.lit = v; this.r.lightDue = true; } } if (k === 'on' && o.on !== v && o.rad !== undefined) this.r.lightDue = true; o[k] = v; }
  // One frame of the tape, all of it.
  put(i) { const f = this.T.F[i]; for (let n = 0; n < f.d.length; n += 3) { const [q, k, v] = [f.d[n], f.d[n + 1], f.d[n + 2]]; this.live[q][k] = v; this.set(q, k, this.open(v)); } if (f.b) this.bag = f.b; this.things(null, 0); this.r.lit_ = (f.lit || []).map((n) => this.L[n].o); }
  things(next, u) { const G = this.r.gear; for (const k of ['live', 'cans', 'chems']) G[k] = (this.bag?.[k] || []).map((q) => { const n = next?.[k].find((o) => o.id === q.id); return n ? { ...q, x: q.x + (n.x - q.x) * u, y: q.y + (n.y - q.y) * u, z: q.z + (n.z - q.z) * u, spin: q.spin + (n.spin - q.spin) * u } : q; }); }
  // On by dt seconds. Between two frames everything that moves is somewhere in between.
  go(dt) {
    const T = this.T, F = T.F; this.t = clamp(this.t + dt, 0, T.long); while (this.i + 1 < F.length && F[this.i + 1].t <= this.t) this.put(++this.i);
    const f = F[this.i], n = F[this.i + 1]; if (n) { const u = clamp((this.t - f.t) / Math.max(1e-3, n.t - f.t), 0, 1); for (let j = 0; j < n.d.length; j += 3) { const q = n.d[j], k = n.d[j + 1], b = n.d[j + 2], a = this.live[q][k]; if (k === 'vault' || k === 'hang' || k === 'rope') { if (a && b && b.t >= a.t) this.L[q].o[k].t = a.t + (b.t - a.t) * u; continue; } if (!SOFT.has(k) || typeof a !== 'number' || typeof b !== 'number') continue; if ((k === 'x' || k === 'z') && Math.abs(b - a) > 1.2) continue; this.set(q, k, ANGLE.has(k) ? a + wrap(b - a) * u : a + (b - a) * u); } if (n.b) this.things(n.b, u); }
    while (this.e < T.E.length && T.E[this.e][0] <= this.t) { const [, k, o] = T.E[this.e++], q = {}; for (const m in o) q[m] = this.open(o[m]); this.happen(k, q); }
    this.r.smoke.step(dt); this.r.time += 0; return this.t < T.long;
  }
  // What the house itself does about it, then the picture and the sound.
  happen(k, o) {
    const r = this.r; if (k === 'smoke') { const at = { x: o.x, y: o.y, z: o.z, id: this.e }; r.smoke.pop(at); return this.on(k, o); }
    if (k === 'boom' && o.D) { const L = r.doors.list, i = L.indexOf(o.D); if (i >= 0) L.splice(i, 1); o.D.off = true; if (o.D.wall) r.breach.blow(o.D); else o.D.d.off = true; r.lightDue = true; }
    if (k === 'smash' && o.w) { o.w.broken = true; if (o.through) o.w.through = true; r.lightDue = true; } this.on(k, o);
  }
}
