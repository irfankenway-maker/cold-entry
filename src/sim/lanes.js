// The shooting range: you stand at the counter and the targets come to you. Relaxed never ends; every other series starts with a buzzer and gives a medal. It answers to the same calls as the shooting house (range.js). No drawing here.
import { clamp } from './rules.js'; import { rng } from '../rng.js';
import { BOARDS } from './boards.js'; import { Range } from './range.js';
import { SERIES, LANE, laneX, medalFor } from '../house/hall.js';
export const GONE = 3, WRONG = 5; // seconds for one that gets away, and for a resident
export const STEPS = [5, 10, 15, 20], RINGS = 10, RING = 0.026; // how far the paper can hang, and how wide a ring is
const TURN = 0.22, FACE = Math.PI, L0 = LANE.line, GUNMEN = BOARDS.map((b, i) => [b, i]).filter(([b]) => b.foe).map(([, i]) => i), LOCALS = BOARDS.map((b, i) => [b, i]).filter(([b]) => !b.foe).map(([, i]) => i);
const circle = (r, y, n) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 6.28319), y + r * Math.sin((i / n) * 6.28319)]);
// What does not come from the printer: a sheet of paper in a frame and a round steel plate that swings back on its post.
export const OTHER = {
  paper: { k: 'paper', foe: true, w: 0.27, mid: 1.42, h: 0.36, neck: 9, hips: 0, chest: 0, head: [0, 1.42], P: [[-0.27, 1.06], [0.27, 1.06], [0.27, 1.78], [-0.27, 1.78]], pivot: 0.024 },
  plate: { k: 'plate', foe: true, r: 0.15, mid: 1.3, neck: 9, hips: 0, chest: 0, head: [0, 1.3], P: circle(0.15, 1.3, 20), pivot: 1.08 },
};
export class Lanes extends Range {
  constructor(r, id = 'relax') {
    super(r); this.hall = 1; this.s = SERIES.find((s) => s.id === id) || SERIES[0]; this.id = this.s.id; this.gold = this.s.gold || 0; this.dice = rng((r.salt * 7919 + 77) >>> 0); this.cur = 0; this.miss = 0; this.points = 0; this.row = 0; this.best = 0; this.t = 0; this.q = []; this.fin = false; this.early = 0;
    this.phase = this.id === 'relax' ? 'relax' : 'ready'; this.wait = 2.6 + this.dice() * 1.9; r.front.locked = true; const P = r.me; P.x = laneX(2); P.y = 0; P.z = L0 - 0.78; P.yaw = 0; r.been = true; r.entered = 0; this.list = this.build(); r.score.armed = this.list.filter((b) => b.foe).length; r.score.calm = this.list.length - r.score.armed;
    if (this.id === 'load') for (const w of P.guns) w.mag = Math.min(w.mag, 5);
  }
  pick(L) { return L[Math.floor(this.dice() * L.length)]; }
  mix(L) { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(this.dice() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }
  // Seen from the middle lane, does neither stand in front of the other? The places in build() are chosen that way too.
  apart(a, b) { const at = (q) => Math.atan2(q.x - laneX(2), q.d + 0.78), w = (q) => 0.36 / (q.d + 0.78); return Math.abs(at(a) - at(b)) > (w(a) + w(b)) * 0.8; }
  // One target at x, this many metres past the counter. kind: still, turn (edge-on until it is called), slide (runs along a rail).
  one(b, x, d, o = {}) { const B = typeof b === 'string' ? OTHER[b] : BOARDS[b]; return { b, B, foe: B.foe, kind: 'still', x, y: 0, z: L0 + d, x0: x, z0: L0 + d, f: 0, room: 0, d, face: FACE, edge: 0, to: 0, side: x > LANE.W / 2 ? 1 : -1, rock: 0, rv: 0, down: false, a: 0, v: 0, max: 0, twist: 0, way: 1, hit: 0, hp: 1, awake: 0, shown: true, up: 0, ...o }; }
  turned(b, x, d) { const e = (x > LANE.W / 2 ? 1 : -1) * Math.PI / 2 + Math.atan2(x - laneX(2), d + 0.78); /* edge-on as you see it from the middle lane */ return this.one(b, x, d, { kind: 'turn', edge: e, to: e, shut: e, shown: false }); }
  build() {
    const men = this.mix([...GUNMEN]), folk = this.mix([...LOCALS]); let m = 0, c = 0; const man = () => men[m++ % men.length], one = () => folk[c++ % folk.length];
    if (this.id === 'relax') return [this.sheet(0, 15), this.sheet(2, 10), this.one('plate', laneX(1) - 0.4, 7), this.one('plate', laneX(1) + 0.38, 11), this.one('plate', laneX(1), 16), this.turned(man(), laneX(3), 8), this.one(man(), laneX(4), 10), this.one(man(), LANE.W / 2, 17.6, { kind: 'slide', run: 2.9, pace: 1.5, ph: 0, never: 1 })];
    if (this.id === 'eyes') { const X = [0.99, 2.7, 2.14, 5.89, 7.04, 1.19, 3.28, 4.79, 5.77, 4], D = [6, 9.5, 5.5, 9, 6.5, 13.5, 12.6, 13.2, 13.8, 17.5]; this.q = this.mix(X.map((_, i) => i)); return X.map((x, i) => this.turned(man(), x, D[i])); }
    if (this.id === 'steel') return [[6, [1.42, 2.83, 5.15, 6.57]], [10.5, [0.99, 2.9, 5.11, 6.94]], [16, [1.87, 3.44, 4.7, 6.16]]].flatMap(([d, X]) => X.map((x) => this.one('plate', x, d)));
    if (this.id === 'load') return [1, 2, 3].map((i) => ({ ...this.turned(man(), laneX(i), 7), need: 4 }));
    if (this.id === 'judge') { const X = [0.85, 1.71, 3.49, 5.85, 6.74, 7.15, 1.35, 2.28, 4.39, 5.35, 6.98, 0.92, 2.28, 3.83, 5.19, 7.1], D = [6, 6.5, 6, 6.6, 6.1, 9, 10, 9.6, 10.2, 9.7, 13.3, 13.6, 13.9, 13.3, 13.8, 17], calm = this.mix([...X.keys()]).slice(0, 5), L = X.map((x, i) => this.turned(calm.includes(i) ? one() : man(), x, D[i])), ids = this.mix([...X.keys()]); while (ids.length) { const n = ids.length > 1 && this.dice() < 0.5 ? 2 : 1; const q = ids.splice(0, 1); if (n > 1) { const j = ids.findIndex((i) => this.apart(L[q[0]], L[i])); if (j >= 0) q.push(...ids.splice(j, 1)); } this.q.push(q); } return L; }
    if (this.id === 'run') { const D = [6, 8.6, 11.2, 13.8, 16.8]; this.q = this.mix([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); return this.q.map((_, i) => { const right = i % 2, x = right ? 7.62 : 0.38, e = right ? Math.PI / 2 : -Math.PI / 2; return this.one(man(), x, D[i >> 1] + right * 0.5, { kind: 'slide', runs: 1, run: 3.62, go: right ? -1 : 1, pace: 2.3 + this.dice() * 1.1 + (i >> 1) * 0.12, edge: e, to: e, shut: e, shown: false }); }); }
    const X = [0.85, 1.74, 3.87, 6.09, 7.14, 1.33, 2.72, 4.97, 6.48, 1.26, 4.4, 6.37], D = [6, 5.6, 6.2, 5.6, 6, 10, 10.4, 10, 10.4, 14.4, 15, 14.4], calm = this.mix([...X.keys()]).slice(0, 3); return X.map((x, i) => this.turned(calm.includes(i) ? one() : man(), x, D[i]));
  }
  sheet(i, d) { return this.one('paper', laneX(i), d, { lane: i, want: d, holes: [], sum: 0 }); }
  // The lane you stand at, and the sheet of paper that belongs to it.
  lane() { const P = this.r.me; return P.z < 2.3 ? -1 : clamp(Math.floor((P.x - LANE.x0) / LANE.w), 0, LANE.n - 1); }
  get paper() { if (this.phase !== 'relax') return null; const i = this.lane(); return this.list.find((b) => b.lane === i) || null; }
  hands(I) {
    const b = this.paper, r = this.r; if (b && !r.done) { if (I.useTap) { b.holes.length = 0; b.sum = 0; b.last = 0; r.emit('board', { b, kind: 'fresh' }); } if (I.flash) { b.want = STEPS[(STEPS.indexOf(b.want) + 1) % STEPS.length]; r.emit('board', { b, kind: 'move' }); } }
    return { ...super.hands(I), use: false, useTap: false, kick: false, power: false, swap: this.id === 'load' ? false : I.swap, reload: I.reload && !(this.id === 'load' && this.phase === 'ready') }; // the reload is the lesson there, so not before the buzzer
  }
  up() { return this.fin ? [] : this.list.filter((b) => b.foe); }
  rooms() { return []; }
  over() { return this.fin; }
  get time() { return this.sec + this.cur; }
  get extra() { return this.s.more ? 0 : this.miss * GONE + this.r.score.calmHurt * WRONG; }
  get total() { return this.s.more ? this.points : this.time + this.extra; }
  get mult() { return Math.min(3, 1 + Math.floor(this.row / 5) * 0.5); }
  get left() { return this.s.more ? Math.max(0, 60 - this.sec) : this.list.filter((b) => b.foe && !b.done).length; }
  show(b, stay) { b.to = 0; b.shown = false; b.at = null; b.stay = stay; b.live = true; b.hp = 1; b.score = 0; this.r.emit('board', { b, kind: b.runs ? 'run' : 'turn' }); }
  hide(b) { b.to = b.shut; b.live = false; }
  finish() { if (this.fin) return; this.sec += this.cur; this.cur = 0; this.fin = true; this.phase = 'end'; for (const b of this.list) if (b.kind === 'turn' && !b.down) this.hide(b); this.r.check(); }
  step(dt) {
    const r = this.r, real = dt / (r.rate || 1); this.t += dt; for (const w of this.id === 'relax' ? r.me.guns : []) { const G = w.G; if (G.shells) w.spare = Math.max(w.spare, G.spare); else while (w.mags.length < 3) w.mags.push(G.mag); }
    if (this.phase === 'ready') { const t = this.wait - this.t; if (!this.told && this.t > 0.7) { this.told = 1; r.emit('range', { kind: 'ready' }); } if (t <= 0 && !r.me.dead) { this.phase = 'run'; this.t = 0; this.next = 0; r.emit('range', { kind: 'go' }); if (this.id === 'load') for (const b of this.list) this.show(b, 1e9); } }
    else if (this.phase === 'run') this[this.id](dt, real); else if (this.phase === 'relax') this.idle(dt);
    for (const b of this.list) this.move(b, dt);
  }
  // Turning, running, shaking, falling back and getting up again.
  move(b, dt) {
    if (b.edge !== b.to) { const s = (dt * Math.PI) / 2 / TURN, e = b.to - b.edge; b.edge = Math.abs(e) <= s ? b.to : b.edge + Math.sign(e) * s; if (b.edge === 0) { b.shown = true; b.rv += b.side * 1.6; b.at = this.r.time; } else if (b.to !== 0) b.shown = false; }
    if (b.rock || b.rv) { b.rv += (-b.rock * 190 - b.rv * 7) * dt; b.rock += b.rv * dt; if (Math.abs(b.rock) < 5e-4 && Math.abs(b.rv) < 0.01) b.rock = b.rv = 0; }
    if (b.want && b.d !== b.want) { const s = 3.2 * dt, e = b.want - b.d; b.d = Math.abs(e) <= s ? b.want : b.d + Math.sign(e) * s; b.z = L0 + b.d; if (b.d === b.want) b.rv += 1.1; }
    if (b.never && !b.down) { const p = Math.sin((this.r.time * b.pace) / b.run) * b.run; b.sp = (p - (b.off ?? p)) / dt; b.off = p; b.x = b.x0 + p; }
    if (b.runs && b.live && !b.down && b.edge === 0) b.x += b.go * b.pace * dt;
    if (b.down) { if (!b.rest) { b.v += Math.sin(Math.max(b.a, 0.06)) * 13 * dt; b.a += b.v * dt; if (b.a >= b.max) { b.a = b.max; if (b.v > 1.2) { this.r.emit('board', { b, kind: 'thud', v: b.v }); b.v *= -0.16; } else { b.v = 0; b.rest = 1; } } } else if (b.up && (b.up -= dt) <= 0) { b.up = 0; b.rise = 1; } if (b.rise) { b.a -= dt * 2.6; if (b.a <= 0) { b.a = b.v = b.rest = b.rise = b.up = 0; b.down = false; b.hp = 1; b.rv += 1.2; } } }
  }
  fall(b, d, part, at, up = 0) { b.down = true; b.rest = 0; b.max = b.b === 'plate' ? 1.5 : 1.5; b.a = 0; b.v = b.b === 'plate' ? 3.4 : 1.7; b.way = 1; b.twist = 0; b.up = up; this.n++; this.r.emit('board', { b, kind: 'down', at, part }); }
  // Relaxed: the one in lane four turns when it likes, and whatever fell gets up again.
  idle(dt) { for (const b of this.list) if (b.kind === 'turn' && !b.down) { b.t = (b.t ?? 2) - dt; if (b.t <= 0) { if (b.live) { this.hide(b); b.t = 1.4 + this.dice() * 2.4; } else { this.show(b, 0); b.t = 2.4 + this.dice(); } } } }
  // A wave: one or two targets that show themselves for a while. The clock only runs while an armed one is up.
  wave(dt, real, call) {
    const W = this.on; if (!W) { if ((this.next -= dt) > 0) return; if (!this.q.length) { this.finish(); return; } this.on = [].concat(call()); this.cur = 0; return; }
    const open = W.filter((b) => b.live), foes = open.filter((b) => b.foe); if (foes.length) this.cur += real; for (const b of open) { const away = b.runs ? (b.go > 0 ? b.x > 7.6 : b.x < 0.4) : b.at && this.r.time - b.at > b.stay; if (away) { if (b.runs) b.shut = b.go > 0 ? Math.PI / 2 : -Math.PI / 2; this.hide(b); b.done = 1; if (b.foe) { this.miss++; b.lost = 1; this.r.emit('board', { b, kind: 'gone' }); } } }
    if (!W.some((b) => b.live && b.foe) && !this.shutAt) { this.shutAt = this.r.time + (W.some((b) => b.live) ? 0.5 : 0); this.sec += W.some((b) => b.lost) ? W.reduce((s, b) => Math.max(s, b.hitAt || 0), 0) : this.cur; this.cur = 0; if (W.every((b) => !b.foe)) this.shutAt = this.r.time + 1.7; } if (this.shutAt && this.r.time >= this.shutAt) { for (const b of W) { if (b.live) { this.hide(b); b.done = 1; } } this.shutAt = 0; this.on = null; this.next = 0.55 + this.dice() * 0.95; }
  }
  eyes(dt, real) { this.wave(dt, real, () => { const b = this.list[this.q.pop()]; this.show(b, 2.6); return b; }); }
  judge(dt, real) { this.wave(dt, real, () => this.q.pop().map((i) => { const b = this.list[i]; this.show(b, 2.7); return b; })); }
  run(dt, real) { this.wave(dt, real, () => { const b = this.list[this.q.pop()]; this.show(b, 1e9); return b; }); }
  steel(dt, real) { this.sec += real; if (this.list.every((b) => b.down)) { this.finish(); return; } if (this.r.me.guns.some((w) => w.round || w.mag > 0 || (w.G.shells ? w.spare > 0 : w.mags.some((m) => m > 0))) && !this.none) return; if (!this.none) { this.none = 1; this.r.emit('range', { kind: 'dry' }); } if ((this.none += dt) > 2.4) { this.miss = this.list.filter((b) => !b.down).length; this.finish(); } } // nothing left to shoot with ends it
  load(dt, real) { this.steel(dt, real); }
  // Sixty seconds, quicker and quicker. Real seconds here too: focus is no way to get more of them.
  minute(dt, real) {
    this.sec += real; const k = Math.min(1, this.sec / 60); if (this.sec >= 60) { this.sec = 60; this.finish(); return; }
    for (const b of this.list) if (b.live && b.at && this.r.time - b.at > b.stay) { this.hide(b); if (b.foe) { this.miss++; this.lose(b); } }
    if ((this.next -= dt) > 0) return; const L = this.list.filter((b) => !b.live && !b.down && b.edge === b.shut && b !== this.prev); if (this.list.filter((b) => b.live && b.foe).length >= 2 + Math.round(k) || !L.length) { this.next = 0.1; return; } const b = (this.prev = this.pick(L)); this.show(b, 2.1 - k * 0.95); this.next = (1.35 - k * 0.8) * (0.8 + this.dice() * 0.4);
  }
  lose(b) { if (this.row >= 5) this.r.emit('range', { kind: 'lost' }); this.row = 0; this.r.emit('board', { b, kind: 'gone' }); }
  // What a hit does here: rings on paper, plates that fall, people that fall at a good hit.
  struck(b, u, v, pow, d, at, G, back, ball) {
    const r = this.r, S = r.score, part = v > b.B.neck ? 'head' : v > b.B.hips ? 'chest' : 'limb', first = b.shotAt !== r.shot; b.shotAt = r.shot; b.hit++; b.rv += (back ? -1 : 1) * (b.b === 'plate' ? 0.6 : 1.4); r.emit('board', { b, kind: 'hit', at, dir: d, part, u, v, back, ball, size: G.balls ? 0.7 : G.chest > 60 ? 1.25 : 1 }); if (b.foe && this.hitShot !== r.shot) { this.hitShot = r.shot; S.hits++; }
    if (b.b === 'paper') { const n = Math.max(0, RINGS - Math.floor(Math.max(0, Math.hypot(u, v - b.B.mid) - 0.004) / RING)); if (b.holes.length > 59) b.holes.shift(); b.holes.push([u, v, n]); b.sum += n; b.last = n; return; }
    if (this.phase === 'ready' || this.fin) return; if (!b.foe) { if (b.live && !b.counted) { b.counted = 1; S.calmHurt++; r.emit('board', { b, kind: 'calm', at }); if (this.s.more) { b.counted = 0; this.lose(b); this.hide(b); this.points = Math.max(0, this.points - 200); } } return; }
    if (part === 'limb' || (this.phase === 'run' && b.kind !== 'still' && !b.live)) return; if (b.need > 1) { if (first) { b.need--; if (!b.need) b.need = 1; } return; } if (b.need && !first) return;
    b.live = false; b.done = 1; b.hitAt = this.cur; if (this.s.more) { const fast = clamp(1 - (r.time - (b.at ?? r.time)) / b.stay, 0, 1), n = Math.round(((part === 'head' ? 150 : 100) + 100 * fast) * this.mult / 5) * 5; this.points += n; this.row++; this.best = Math.max(this.best, this.row); r.emit('range', { kind: 'points', n, at, head: part === 'head', mult: this.mult, up: this.row % 5 === 0 && this.row <= 20 }); } else r.me.focus.earn('down');
    this.fall(b, d, part, at, this.phase === 'relax' ? 2.4 : this.s.more ? 0.8 : 0); if (this.s.more) { b.to = b.shut; } else if (this.phase === 'relax' && b.kind === 'turn') b.t = 3.6;
  }
  // Nobody shoots before the buzzer. If you do, everything waits again.
  shot(o, d, G, ball = 0) { const r = this.r; if (this.phase === 'ready' && ball === 0 && this.told) { this.early++; this.t = 0.8; this.wait = 2.4 + this.dice() * 1.8; r.emit('range', { kind: 'early' }); } return super.shot(o, d, G, ball); }
  solid(P) { P.z = Math.min(P.z, L0 - 0.68); if (this.id !== 'relax') P.z = Math.max(P.z, L0 - 1.35); } // the timed ones are shot from the middle lane, where nothing hides anything
  // How well the sheet in front of you is shot: rounds, points, and how far apart the last five are.
  card() { const b = this.paper; if (!b) return null; const L = b.holes.slice(-5); let g = 0; for (const p of L) for (const q of L) g = Math.max(g, Math.hypot(p[0] - q[0], p[1] - q[1])); return { d: b.want, n: b.holes.length, sum: b.sum, last: b.last, group: L.length > 1 ? Math.round(g * 1000) / 10 : 0 }; }
  result() { const S = this.r.score, f = (t) => Math.floor(t * 10 + 1e-6) / 10, total = this.s.more ? this.points : Math.round((f(this.time) + this.extra) * 10) / 10; return { time: f(this.time), extra: this.extra, total, gold: this.gold, more: !!this.s.more, medal: medalFor(this.s, total), shots: S.shots, hits: S.hits, calm: S.calmHurt, armed: this.n, miss: this.miss, row: this.best, hall: 1 }; }
}
