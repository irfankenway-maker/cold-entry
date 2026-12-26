// The music: the menu's songs (songs.js), and three layers in a raid that come and go with what you have heard and felt, never with what you can't know.
// Now and then a short piece takes their place (tools/cues.py): 'soft' and 'keen' while you creep, 'hot' in a fight, 'after' when it is over. In between it is quiet for a while.
import { clamp } from './sim/rules.js';
import { named } from './files.js';
import { SONGS, turn, heard, ROUNDS, LEAVE, BREATH } from './songs.js';
// How loud each piece plays. In a raid it is a background you feel more than hear.
const LOUD = { menu: 0.55, calm: 0.27, tense: 0.31, fight: 0.34, won: 0.5, lost: 0.5, soft: 0.36, keen: 0.37, hot: 0.37, after: 0.38 }, RAID = ['calm', 'tense', 'fight'], ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Music {
  constructor() { this.vol = 0.6; this.heat = 0; this.quiet = 0; this.level = 0; this.scene = null; this.now = {}; this.job = 0; this.bag = {}; this.next = {}; this.act = null; this.wait = 25; this.songs = {}; /* whose turn it is in the menu, game.js saves it */ this.kept = () => {}; }
  // Called once the game is up: the music comes after everything you need to play.
  async load(base) { this.base = base; this.fetchSong(turn(this.songs)).catch(() => {}); if (this.scene === 'menu') this.go(); try { const get = (f, k) => fetch(base + named('audio/' + f)).then((r) => { if (!r.ok) throw new Error(f); return r[k](); }); const [a, b] = await Promise.all([get('music.json', 'json'), get('music.bin', 'arrayBuffer')]); this.I = a; this.bin = b; if (this.scene !== 'menu') this.go(); const [x, y] = await Promise.all([get('cues.json', 'json'), get('cues.bin', 'arrayBuffer')]); this.J = x; this.cues = y; if (this.scene === 'raid') this.deal(); } catch { /* play without music */ } }
  // c: the sound system once it runs. out: where the music goes in.
  attach(c, out) { this.c = c; this.top = c.createGain(); this.dip = c.createGain(); this.top.gain.value = 0; this.top.connect(this.dip).connect(out); this.volume(this.vol); this.go(); }
  volume(v) { this.vol = v; if (this.c) this.top.gain.setTargetAtTime(v * v * 1.5, this.c.currentTime, 0.08); }
  // A shot pushes the music down for a moment, so guns stay the loudest thing.
  duck(k, t) { if (!this.c) return; const n = this.c.currentTime, g = this.dip.gain; g.cancelScheduledValues(n); g.setTargetAtTime(1 - k * 0.5, n, 0.008); g.setTargetAtTime(1, n + t * 0.6, 0.22); }
  // Quieter while somebody listens to a recording.
  low(k) { if (this.c) this.dip.gain.setTargetAtTime(k, this.c.currentTime, 0.25); }
  // 'menu', 'raid', 'won', 'lost' or null
  play(scene) { if (scene === this.scene) return; this.scene = scene; if (scene === 'raid') this.heat = this.quiet = this.level = 0; this.go(); }
  // Unpacked at 32 kHz, which is all this music needs, and only what is playing: a phone's memory is better spent on the house.
  open(k, I = this.I, bin = this.bin) { const [o, n] = I[k], O = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = O ? new O(2, 1, 32000) : this.c; return d.decodeAudioData(bin.slice(o, o + n)); }
  // The next song of the menu, or another one when it cannot be fetched, or null.
  fetchSong(k) { if (this.got?.k !== k) { const get = async (f, as) => { const r = await fetch(this.base + named('audio/' + f), { signal: AbortSignal.timeout?.(40000) }); if (!r.ok) throw new Error(f); return r[as](); }, q = this.got = { k }; q.p = Promise.all([get('menus.json', 'json'), get(`menu-${k}.ogg`, 'arrayBuffer')]); q.p.catch(() => { if (this.got === q) this.got = null; }); } return this.got.p; }
  async song(job) { const a = turn(this.songs); for (const k of [a, ...Object.keys(SONGS).filter((x) => x !== a)]) try { const [I, x] = await this.fetchSong(k); if (job !== this.job) return null; return { k, b: await this.open(k, { [k]: [0, x.byteLength] }, x), D: I[k], lead: I.lead }; } catch { /* the other one, then */ } return null; }
  // Plays it until its rounds are over, then it leaves, and after a breath the next one begins. at: when.
  sing(q, job, at) {
    const c = this.c, s = c.createBufferSource(), a = c.createGain(), g = c.createGain(); s.buffer = q.b; s.loop = true; s.loopStart = q.lead; s.loopEnd = q.lead + q.D; a.gain.value = LOUD.menu; g.gain.value = 0; g.gain.setTargetAtTime(1, at, 0.25); s.connect(a).connect(g).connect(this.top); s.start(at, q.lead); s.onended = () => g.disconnect(); this.now = { menu: { s, g, v: 1, k: q.k } }; heard(this.songs, q.k); this.kept(); setTimeout(() => { if (job === this.job) this.fetchSong(turn(this.songs)).catch(() => {}); }, 20000); // the next one is there before it is needed, and after what a raid needs
    // The sound's own clock, because it stands still while the page is hidden.
    const end = at + q.D * ROUNDS - LEAVE, until = (t, f) => { if (job !== this.job) return; const d = t - c.currentTime; if (d > 0.02) this.timer = setTimeout(() => until(t, f), Math.max(20, d * 1000)); else f(); };
    clearTimeout(this.timer); until(end, () => { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, LEAVE / 2.5); g.gain.setTargetAtTime(0, n + LEAVE - 0.35, 0.06); s.stop(n + LEAVE); until(n + LEAVE - 1.5, async () => { const x = await this.song(job); if (job === this.job) this.sing(x || q, job, Math.max(n + LEAVE + BREATH, c.currentTime + 0.06)); }); });
  }
  // One piece of a kind, unpacked and waiting. Every one gets its turn before any comes back.
  async deal(L = ['soft', 'hot']) { if (!this.J || !this.c) return; for (const kind of L) { if (this.next[kind]) continue; const B = (this.bag[kind] ||= []); if (!B.length) { const A = Object.keys(this.J).filter((k) => this.J[k][3] === kind && k !== this.last); for (let i = A.length; i > 0;) B.push(...A.splice(Math.floor(Math.random() * i--), 1)); } const k = B.pop(); this.next[kind] = { k }; try { this.next[kind] = { k, b: await this.open(k, this.J, this.cues) }; } catch { this.next[kind] = null; } } }
  // Starts the piece that waits. Gives back whether there was one.
  cue(kind) { const q = this.next[kind], c = this.c; if (!q?.b) { this.deal([kind]); return false; } this.next[kind] = null; this.last = q.k; const s = c.createBufferSource(), g = c.createGain(), a = c.createGain(), n = c.currentTime + 0.03, hot = kind === 'hot', D = this.J[q.k][2]; s.buffer = q.b; a.gain.value = LOUD[kind]; if (hot) { s.loop = true; s.loopStart = this.J.lead; s.loopEnd = this.J.lead + D; } g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1, n + (hot ? 0.06 : 1.2)); s.connect(a).connect(g).connect(this.top); s.start(n, hot ? this.J.lead : 0); this.act = { k: q.k, kind, s, g, t: 0, end: hot ? 1e9 : D }; return true; }
  // t: how slowly it leaves.
  hush(t = 0.6) { const A = this.act; if (!A) return; this.act = null; const n = this.c.currentTime; A.g.gain.cancelScheduledValues(n); A.g.gain.setTargetAtTime(0, n, t); A.s.stop(n + t * 6); }
  async go() {
    if (!this.c || !this.base) return; const job = ++this.job, want = this.scene, c = this.c; this.hush(want === 'won' || want === 'lost' ? 0.25 : 0.6); if (want === 'raid') { this.wait = 14 + Math.random() * 22; this.was = false; this.deal(); } else this.next = {}; for (const k in this.now) { const q = this.now[k], t = want === 'won' || want === 'lost' ? 0.25 : 0.6; q.g.gain.cancelScheduledValues(c.currentTime); q.g.gain.setTargetAtTime(0, c.currentTime, t); q.s.stop(c.currentTime + t * 6); } this.now = {}; clearTimeout(this.timer); if (!want) return;
    if (want === 'menu') { const q = await this.song(job); if (job !== this.job) return; if (q) this.sing(q, job, c.currentTime + 0.06); else this.timer = setTimeout(() => { if (job === this.job) this.go(); }, 15000); return; }
    if (!this.bin) return; /* load() comes back here */ const L = want === 'raid' ? RAID : [want]; let B; try { B = await Promise.all(L.map((k) => this.open(k))); } catch { return; } if (job !== this.job) return; const at = c.currentTime + 0.06, one = want === 'won' || want === 'lost';
    L.forEach((k, i) => { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), a = c.createGain(), lead = this.I.lead; a.gain.value = LOUD[k]; s.buffer = B[i]; f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = 15000; if (!one) { s.loop = true; s.loopStart = lead; s.loopEnd = lead + this.I[k][2]; } g.gain.value = 0; g.gain.setTargetAtTime(want === 'raid' ? 0 : 1, at, one ? 0.005 : 0.5); s.connect(f).connect(a).connect(g).connect(this.top); s.start(at, one ? 0 : lead); this.now[k] = { s, g, f, v: 0 }; }); this.t0 = at;
  }
  // Something you heard, felt or did yourself.
  event(k, o, r) { const P = r.me, n = k === 'shot' ? (o.who === 'me' ? 0.42 : 0.5) : k === 'hurt' ? 0.8 : k === 'boom' || k === 'flash' ? 0.6 : k === 'late' ? 0.5 : k === 'shout' ? 0.2 : k === 'door' && (o.kind === 'burst' || o.kind === 'kick') ? 0.3 : k === 'say' && o.p.armed && !o.p.mate && Math.hypot(o.p.x - P.x, (o.p.y - P.y) * 2, o.p.z - P.z) < 9 ? 0.18 : 0; if (n) { this.heat = Math.min(1.15, this.heat + n); this.quiet = 0; } }
  // Once a frame in a raid. Gives back how tense it is, 0 to 1, for the low drone too.
  frame(dt, r, inside) {
    this.quiet += dt; if (this.quiet > 3.5) this.heat *= Math.exp(-dt / 5); this.look = (this.look || 0) - dt; if (this.look <= 0) { this.look = 0.4; const i = r.roomOf(r.me); const L = new Set(r.roomsLeft().map((q) => q.id)); this.over = !L.size; this.fresh = i >= 0 && r.h.rooms[i].doors.some((d) => { const D = r.h.doors[d]; return L.has(D.a) || L.has(D.b); }); }
    const want = r.me.dead || r.done ? 0 : clamp((inside > 0.5 ? (this.over ? 0.22 : this.fresh ? 0.46 : 0.32) : 0.14) + this.heat * 0.6, 0, 1); this.level += (want - this.level) * (1 - Math.exp(-dt * (want > this.level ? 1.6 : 0.3)));
    const N = this.now; if (!N.fight || !this.c) return this.level; const n = this.c.currentTime, x = this.level, F = (this.hot = this.hot ? this.heat > 0.22 : this.heat > 0.75), set = (q, v, t, at = n) => { if (Math.abs(v - q.v) < 0.015 && v !== 0) return; if (v === q.v) return; q.v = v; q.g.gain.setTargetAtTime(v, at, t); };
    // The fight comes in on a beat and leaves slowly.
    const beat = this.I.bar / 4, next = this.t0 + Math.ceil((n + 0.03 - this.t0) / beat) * beat; if (F !== this.was) { this.was = F; if (F) { this.hush(0.15); if (Math.random() < 0.8) this.cue('hot'); } else { this.hush(1.8); this.wait = 5 + Math.random() * 3; this.ease = Math.random() < 0.65; this.deal(['after', 'hot']); } N.fight.g.gain.cancelScheduledValues(n); const own = F && !this.act; set(N.fight, own ? 1 : 0, own ? 0.03 : 2, own ? next : n); }
    // Between fights: a while of quiet, then a piece, then quiet again. A piece makes room for itself and leaves when shooting starts.
    const A = this.act; if (A) { A.t += dt; if (A.t > A.end) { this.act = null; this.wait = 28 + Math.random() * 50; this.deal(['soft', 'keen']); } } else if (!F && inside + r.time * 0.02 > 0.5 && !r.done && !r.me.dead && (this.wait -= dt) <= 0) { const kind = this.ease ? 'after' : x > 0.42 && Math.random() < 0.6 ? 'keen' : 'soft'; this.ease = false; if (!this.cue(kind) && !this.cue('soft')) this.wait = 3; }
    const room = this.act ? 0.18 : 1; set(N.calm, (F ? 0.35 : 0.55 + 0.45 * ease(0.1, 0.3, x)) * room, 1); set(N.tense, (F ? 0.45 : ease(0.36, 0.72, x)) * room, 0.9); const cut = Math.round(500 + 9000 * ease(0.34, 0.8, x)); if (Math.abs(cut - (N.tense.cut || 0)) > 150) { N.tense.cut = cut; N.tense.f.frequency.setTargetAtTime(cut, n, 0.6); } return x;
  }
}
