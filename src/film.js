// The page that shows a replay: play and pause, how fast, where on the line, and from whose eyes. The recording is in replay.js, the cameras in gfx/angles.js.
import { Deck } from './replay.js'; import { Angles } from './gfx/angles.js'; import { clamp, wrap } from './sim/rules.js'; import { pad, B } from './pad.js';
const $ = (q) => document.querySelector(q), RATES = [0.25, 0.5, 1, 2, 4], NAMES = ['¼', '½', '1', '2', '4'], AWAY = 3.6;
// While it winds, only what stays behind is done: who fell, doors that flew, glass and holes.
const STAY = new Set(['die', 'drop', 'draw', 'sidearm', 'boom', 'smash', 'wedged', 'unwedged', 'blood', 'hit', 'mate']);
const I = { play: '<path d="M7 4.5v15l12-7.5z"/>', pause: '<path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/>', back: '<path d="M11.5 6v12L3.5 12zM20 6v12l-8-6z"/>', fore: '<path d="M12.500 6v12l8-6zM4 6v12l8-6z"/>', shut: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' }, svg = (k) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${I[k]}</svg>`;
export const FILM = `<section class="scr" id="film"><header><div><b class="cond">Replay</b><span></span></div><button data-w="shut" aria-label="Close the replay">${svg('shut')}<em>Close</em></button></header><div class="bar"><div class="cams seg" role="group" aria-label="Seen from"></div><div class="line"><i class="run"></i><div class="ticks"></div><i class="knob"></i></div><div class="row"><div class="keys"><button data-w="back" aria-label="Back ten seconds">${svg('back')}</button><button data-w="play" class="go" aria-label="Play or pause">${svg('pause')}</button><button data-w="fore" aria-label="Ahead ten seconds">${svg('fore')}</button></div><span class="time"></span><div class="what"><u class="die"></u>armed one down<u class="tied"></u>tied<u class="boom"></u>blast<u class="hurt"></u>you or your team hit</div><div class="rates seg" role="group" aria-label="Speed">${RATES.map((q, i) => `<button data-w="r${i}">${NAMES[i]}</button>`).join('')}</div></div></div></section>`;
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export class Film {
  constructor(game) {
    this.g = game; this.v = game.view; this.a = this.v.eye = new Angles(this.v); this.on = false; const e = (this.e = $('#film')), L = $('#film .line'); const at = (ev) => { const r = L.getBoundingClientRect(); return clamp((ev.clientX - r.left) / r.width, 0, 1) * this.T.long; };
    L.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); try { L.setPointerCapture(ev.pointerId); } catch { /* fine without */ } this.drag = 1; this.want = at(ev); this.wake(); }); L.addEventListener('pointermove', (ev) => { if (this.drag) { this.want = at(ev); this.wake(); } }); for (const k of ['pointerup', 'pointercancel']) L.addEventListener(k, () => { this.drag = 0; });
    const P = new Map(); let moved = 0, gap = 0; e.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.bar, header')) { this.wake(); return; } P.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = 0; gap = 0; }); e.addEventListener('pointermove', (ev) => { const p = P.get(ev.pointerId); if (!p) { if (ev.pointerType === 'mouse') this.wake(); return; } const x = ev.clientX - p[0], y = ev.clientY - p[1]; moved += Math.abs(x) + Math.abs(y); p[0] = ev.clientX; p[1] = ev.clientY; if (!this.a.above) return; if (P.size > 1) { const [q, w] = [...P.values()], d = Math.hypot(q[0] - w[0], q[1] - w[1]); if (gap) this.zoom(gap / Math.max(d, 1)); gap = d; } else this.swing(-x * 0.0055, y * 0.004); });
    const up = (ev) => { if (!P.delete(ev.pointerId)) return; gap = 0; if (moved < 9 && !P.size) { if (this.idle < AWAY) this.idle = AWAY; else this.wake(); } }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); e.addEventListener('wheel', (ev) => { if (this.a.above) this.zoom(Math.exp(ev.deltaY * 0.0011)); }, { passive: true });
    addEventListener('keydown', (ev) => { if (!this.on || ev.metaKey || ev.ctrlKey || ev.altKey) return; const k = ev.code, n = /^Digit[1-5]$/.test(k) ? +k[5] - 1 : -1; if (k === 'Space' || k === 'KeyK') this.do('play'); else if (k === 'ArrowLeft') this.do('back'); else if (k === 'ArrowRight') this.do('fore'); else if (k === 'ArrowUp') this.quick(1); else if (k === 'ArrowDown') this.quick(-1); else if (k === 'KeyC') this.turnTo(1); else if (n >= 0) { const c = this.cams()[n]; if (c) this.look(c[0]); } else if (k === 'Escape' || k === 'Backspace') { if (!ev.repeat) this.do('shut'); } else return; ev.preventDefault(); document.activeElement?.blur?.(); this.wake(); }); /* a button that was clicked before must not answer to Space as well */
  }
  zoom(k) { this.a.far = clamp(this.a.far * k, 0.45, 1.9); this.wake(); } swing(x, y) { this.a.turn += x; this.a.tip = clamp(this.a.tip + y, 0.6, 1.5); }
  // Which cameras there are, with their names.
  cams() { const t = this.R?.team?.list || []; return [['me', 'Your eyes'], ...t.map((m, i) => [i, m.name]), ['above', 'From above']]; }
  open(tape, args) {
    const g = this.g; this.T = tape; this.args = args; this.on = true; this.rate = 1; this.going = true; this.want = null; this.drag = 0; this.idle = 0; this.kind = 'me'; this.end = false; g.state = 'film'; g.ui.show('film'); g.au.music.play('raid'); this.fresh(); this.look('me'); this.rates(); const L = tape.long; $('#film header span').textContent = `Operation ${g.tale.op}`; $('#film .ticks').innerHTML = tape.marks.filter((m) => m.k !== 'shot' && m.k !== 'bad').map((m) => `<u class="${m.k}" style="left:${((m.t / L) * 100).toFixed(2)}%"></u>`).join('');
    $('#film .cams').innerHTML = this.cams().map(([k, n]) => `<button data-w="c${k}">${n}</button>`).join(''); this.look('me'); g.st.post.first = true; this.v.fade = 0;
  }
  // The same house and the same people, before anything happened.
  fresh() { const g = this.g; g.people(this.args); this.R = g.R; this.D = new Deck(this.T, g.R, (k, o) => this.happen(k, o)); Object.defineProperty(g.R.me.focus, 'hand', { value: 1 }); this.v.deadT = 0; this.v.start(g.R); this.yaw = g.R.me.yaw; this.pit = g.R.me.pitch; }
  happen(k, o) {
    if (k === 'end' || k === 'kick' || k === 'look') return; if (this.wind) { if (STAY.has(k)) { this.v.event(k, o); if (k === 'die') this.fell.push([o.p, this.D.t]); } return; }
    const q = this.a.other ? this.a.tell(k, o) : o; if (!q) return; this.v.event(k, q); if (k !== 'thunder' && k !== 'late') this.g.au.event(k, q, this.R); else this.g.au.event(k, q, this.R);
  }
  // To another moment. Going back starts again and winds on, quickly and without a sound.
  seek(t) {
    t = clamp(t, 0, this.T.long); const v = this.v; if (t < this.D.t - 0.02) { const k = this.kind; this.fresh(); if (k !== 'me') this.a.go(k); } else if (t < this.D.t + 0.05) return; this.wind = true; this.fell = []; while (this.D.t < t - 1e-4) { this.D.go(Math.min(0.2, t - this.D.t)); this.R.take(); } this.wind = false; this.end = false;
    for (const [p, at] of this.fell) { const b = v.bodies.get(p); if (b) for (let i = Math.min(80, Math.ceil((t - at) * 30)); i > 0; i--) b.update(1 / 30); } this.a.settle(t); v.fx.p.length = 0; v.shake = v.white = v.hurtK = 0; v.kk = v.vk = 0; if (this.a.above) this.a.cap(); this.yaw = this.R.me.yaw; this.pit = this.R.me.pitch; this.g.st.post.first = true;
  }
  look(k) { this.kind = k; this.a.go(k); for (const b of document.querySelectorAll('#film .cams button')) { const on = b.dataset.w === `c${k}`; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } this.wake(); }
  turnTo(d) { const L = this.cams(), i = L.findIndex((c) => c[0] === this.kind); this.g.on('tick'); this.look(L[(i + d + L.length) % L.length][0]); }
  quick(d) { this.rate = RATES[clamp(RATES.indexOf(this.rate) + d, 0, RATES.length - 1)]; this.rates(); this.g.on('tick'); }
  rates() { for (const b of document.querySelectorAll('#film .rates button')) { const on = RATES[+b.dataset.w[1]] === this.rate; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }
  do(w) {
    this.wake(); if (w === 'shut') { this.shut(); return; } if (w === 'play') { if (this.end) { this.seek(0); this.going = true; } else this.going = !this.going; } else if (w === 'back') this.want = Math.max(0, (this.want ?? this.D.t) - 10); else if (w === 'fore') this.want = Math.min(this.T.long, (this.want ?? this.D.t) + 10); else if (w[0] === 'r') { this.rate = RATES[+w[1]]; this.rates(); } else if (w[0] === 'c') { const k = w.slice(1); this.look(/^\d$/.test(k) ? +k : k); } this.g.on('tick');
  }
  wake() { this.idle = 0; }
  shut() { if (!this.on) return; this.on = false; const g = this.g; this.a.go('me'); if (this.D.t < this.T.long - 0.5) this.seek(this.T.long); g.state = 'end'; g.ui.show('end'); g.au.music.play(this.T.won ? 'won' : null); g.on('tick'); }
  hands() {
    const h = pad.hit; if (!pad.on) return; if (h.some((q) => q)) this.wake(); if (h[B.A]) this.do('play'); if (h[B.LEFT] || h[B.LB]) this.do('back'); if (h[B.RIGHT] || h[B.RB]) this.do('fore'); if (h[B.UP]) this.quick(1); if (h[B.DOWN]) this.quick(-1); if (h[B.Y]) this.turnTo(1); if (h[B.X]) this.turnTo(-1); if (h[B.B] || h[B.MENU]) this.do('shut');
  }
  frame(real, dt) {
    const v = this.v; this.hands(); if (!this.on) return; if (pad.on && this.a.above) { const [, , x, y] = pad.axes, z = pad.axes[1]; if (Math.hypot(x, y) > 0.2) this.swing(-x * dt * 1.9, -y * dt * 1.1); if (Math.abs(z) > 0.25) this.a.far = clamp(this.a.far * Math.exp(z * dt), 0.45, 1.9); }
    if (this.want !== null && Math.abs(this.want - this.D.t) > 0.04 && (!this.drag || this.want > this.D.t || (this.slip = (this.slip || 0) + real) > 0.3)) { this.slip = 0; this.seek(this.want); this.want = null; } else if (!this.drag) this.want = null;
    const R = this.R, now = this.going && !this.drag && !this.end ? dt * this.rate : 0; R.rate = this.rate; if (now) { const n = Math.max(1, Math.ceil(now / 0.034)); for (let i = 0; i < n; i++) if (!this.D.go(now / n)) { this.end = true; break; } R.take(); }
    v.look = { dx: -wrap(R.me.yaw - this.yaw), dy: -(R.me.pitch - this.pit) }; this.yaw = R.me.yaw; this.pit = R.me.pitch; v.fade = Math.min(1, v.fade + real * 2.4); this.a.real = dt; v.frame(now, true); this.g.au.frame(dt, now ? R : null, this.g.st); this.g.au.work && this.g.au.frameWork(R.me); this.idle = this.going && !this.end && !this.drag ? this.idle + real : Math.min(this.idle, AWAY * 0.5); this.draw();
  }
  draw() {
    const t = this.drag && this.want !== null ? this.want : this.D.t, k = t / this.T.long, play = this.going && !this.end, s = `${clock(t)} / ${clock(this.T.long)}`; this.e.classList.toggle('off', this.idle >= AWAY); $('#film .run').style.transform = `scaleX(${k})`; $('#film .knob').style.left = `${k * 100}%`; if (this.told !== s) $('#film .time').textContent = this.told = s; if (this.shown !== play) { this.shown = play; $('#film .go').innerHTML = svg(play ? 'pause' : 'play'); }
  }
}
