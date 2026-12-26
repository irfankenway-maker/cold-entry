// Draws the teammates' heartbeats like the screen at a hospital bed: the line runs from left to right and wipes out the old one in front of it.
import { Pulse, state } from './sim/pulse.js';
const COL = { ok: '#5fe39a', hurt: '#ffd95c', down: '#ffd95c', gone: '#ff6a5e' }, N = 248, SPAN = 3.1, STEP = SPAN / N, GAP = 15; // points in a line, seconds it covers, points wiped out ahead
export class Beats {
  constructor(list, E) { this.L = list.map((m, i) => { const p = new Pulse(m), c = E[i], b = { p, c, x: c.getContext('2d'), y: new Float32Array(N), at: 0, old: 0 }; for (let k = 0; k < N; k++) { b.y[k] = p.y; p.step(STEP, { time: 0 }); } b.at = N - 1; return b; }); this.last = null; this.wait = 0; }
  // From the raid's own clock, so it stands still in a pause and crawls while time is slow.
  tick(r, now) {
    const dt = this.last === null ? 0 : Math.min(0.25, Math.max(0, r.time - this.last)); this.last = r.time; for (const b of this.L) { b.old += dt; while (b.old >= STEP) { b.old -= STEP; b.p.step(STEP, r); b.at = (b.at + 1) % N; b.y[b.at] = b.p.y; } } if (now - this.wait < 30) return; this.wait = now; for (const b of this.L) this.draw(b);
  }
  draw(b) {
    const c = b.c, w0 = c.clientWidth, h0 = c.clientHeight; if (!w0) return; const d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w0 * d), H = Math.round(h0 * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = b.x, s = state(b.p.m), px = (k) => (k + 0.5) * W / N, py = (k) => H * (0.76 - b.y[k] * 0.64);
    x.clearRect(0, 0, W, H); x.lineJoin = x.lineCap = 'round'; x.lineWidth = 1.5 * d; x.strokeStyle = COL[s]; /* the older the line, the fainter */ for (let q = 0; q < 6; q++) { const from = Math.floor((q * (N - GAP)) / 6), to = Math.floor(((q + 1) * (N - GAP)) / 6); x.globalAlpha = 1 - q * 0.125; x.beginPath(); let up = true; for (let k = from; k <= to; k++) { const i = (b.at - k + N) % N; if (up) x.moveTo(px(i), py(i)); else x.lineTo(px(i), py(i)); up = i === 0; } x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.arc(px(b.at), py(b.at), 1.7 * d, 0, 7); x.fill();
  }
}
