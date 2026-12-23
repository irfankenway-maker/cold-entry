// The game's side of the light helpers.
export class Baker {
  constructor() { const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)); this.w = Array.from({ length: n }, () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })); this.job = 0; this.busy = false; this.next = null; this.onlight = null; }
  // house must be plain data. Resolves with the first light.
  bake(house, open, on, progress) {
    const job = ++this.job, parts = this.w.length, T = [], P = []; this.busy = true; this.next = null;
    return new Promise((ok, no) => { this.w.forEach((w, i) => { w.onerror = (e) => no(new Error(e.message || 'light helper failed')); w.onmessage = ({ data: m }) => { if (m.job !== job) return; if (m.t === 'traced') { T.push(m.T); P.push(m.P); progress?.(T.length / parts); if (T.length === parts) { this.w[0].postMessage({ t: 'join', T, P }); this.w[0].postMessage({ t: 'solve', job, open, on, turns: 6 }); } } else if (m.t === 'light') { if (ok) { ok(m); ok = null; } else this.onlight?.(m); this.busy = false; if (this.next) { const n = this.next; this.next = null; this.ask(...n); } } }; w.postMessage({ t: 'trace', house, part: i, parts, job }); }); });
  }
  ask(open, on) { if (this.busy) { this.next = [open, on]; return; } this.busy = true; this.w[0].postMessage({ t: 'solve', job: this.job, open, on, turns: 3 }); }
}
