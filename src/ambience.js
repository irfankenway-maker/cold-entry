// The sounds of a house nobody pays attention to until it is quiet: fridge, ceiling fan, tall clock, dripping tap; and far away dogs, a siren, a car. Only sound, never a hint about anybody.
const REACH = 11, MAX = 3; // meters, and how many at once
const KIND = { fridge: { g: 0.5, ref: 1.1, y: 0.7, cut: 2600, power: 1 }, fan: { g: 0.2, ref: 1.6, y: 0, cut: 2600, power: 1 }, clock: { g: 0.3, ref: 1.3, y: 1.6, cut: 5000 }, drip: { g: 0.26, ref: 1, y: 0.95, cut: 6000 } };
export class Ambience {
  constructor(au) { this.au = au; this.r = null; this.on = new Map(); this.at = 0; }
  // Where they stand. A tap drips in about every third house, by the number of the house.
  static spots(h) {
    const L = []; for (const q of h.items) if (q.k === 'fridge' || q.k === 'clock') L.push({ k: q.k, x: q.x, y: q.y + KIND[q.k].y, z: q.z }); { const C = h.items.filter((q) => q.k === 'cooler'); for (const q of h.items) if (q.k === 'fridge_k' || (q.k === 'cooler' && C.indexOf(q) % 4 === 1)) L.push({ k: 'fridge', x: q.x, y: q.y + 0.7, z: q.z }); } for (const q of h.fans || []) if (q.on) L.push({ k: 'fan', x: q.x, y: q.y, z: q.z });
    const B = h.items.filter((q) => q.k === 'basin' || q.k === 'bath' || q.k === 'sink'), n = (h.seed * 2654435761) >>> 0; if (B.length && n % 3 === 0) { const q = B[(n >>> 8) % B.length]; L.push({ k: 'drip', x: q.x, y: q.y + 0.95, z: q.z }); } return L;
  }
  stop() { for (const v of this.on.values()) this.end(v); this.on.clear(); this.r = null; }
  end(v) { if (!v.s) return; const n = this.au.ctx.currentTime; v.g.gain.setTargetAtTime(0, n, 0.12); v.s.onended = () => v.g.disconnect(); v.s.stop(n + 0.8); v.s = null; }
  frame(dt, r) {
    const au = this.au; if (this.r !== r) { this.stop(); this.r = r; this.list = Ambience.spots(r.h); this.dog = 14 + Math.random() * 30; this.far = 45 + Math.random() * 60; }
    this.at -= dt; if (this.at <= 0) { this.at = 0.35; const [x, y, z] = au.at, near = this.list.map((q) => [q, Math.hypot(q.x - x, (q.y - y) * 2, q.z - z)]).filter(([q, d]) => d < REACH && (r.power || !KIND[q.k].power) && !r.done).sort((a, b) => a[1] - b[1]).slice(0, MAX), keep = new Set(near.map((e) => e[0]));
      for (const [q, v] of this.on) if (!keep.has(q)) { this.end(v); this.on.delete(q); }
      for (const [q] of near) { let v = this.on.get(q); if (!v) { v = q.k === 'fridge' || q.k === 'fan' ? this.hum(q) : { wait: Math.random() }; if (!v) continue; this.on.set(q, v); } if (v.s) this.place(q, v); }
    }
    for (const [q, v] of this.on) if (!v.s) { v.wait -= dt; if (v.wait > 0) continue; const K = KIND[q.k]; if (q.k === 'clock') { v.wait += 1; v.n = !v.n; au.play('clock', { at: [q.x, q.y, q.z], g: K.g * (v.n ? 1 : 0.8), ref: K.ref, wet: 0.25, same: 1 }); } else { v.wait = 1.6 + Math.random() * 2.6; au.play('drip', { at: [q.x, q.y, q.z], g: K.g, ref: K.ref, wet: 0.7 }); } }
    // Far away, only now and then, and never while it is loud.
    const wild = au.tension > 0.45 || r.done, wet = r.h.wx && r.h.wx !== 'clear', inn = au.inside, away = (k, g, cut) => { const a = Math.random() * 6.28; au.faraway(k, { x: Math.sin(a), z: Math.cos(a), g: g * (1 - 0.62 * inn), cut: cut * (1 - 0.7 * inn) }); };
    this.dog -= dt; if (this.dog <= 0) { this.dog = 28 + Math.random() * 60; if (!wild && !wet) away('dog', 0.3, 1800); }
    this.far -= dt; if (this.far <= 0) { this.far = 55 + Math.random() * 90; if (!wild) away(Math.random() < 0.35 ? 'siren' : 'pass', 0.24, 1500); }
  }
  hum(q) { const au = this.au, b = au.buf.get(q.k)?.[0]; if (!b) return null; const c = au.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.loop = true; s.playbackRate.value = 0.94 + ((q.x * 7 + q.z * 13) % 1) * 0.12; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(p).connect(au.bed); s.start(0, Math.random() * b.duration); return { s, f, g, p }; }
  place(q, v) { const au = this.au, K = KIND[q.k], w = au.path(q.x, q.y, q.z), n = au.ctx.currentTime, L = au.at, a = Math.atan2(w.p[0] - L[0], w.p[2] - L[2]), e = au.ears; v.g.gain.setTargetAtTime(K.g * w.g * (K.ref / (K.ref + Math.max(0, w.d - 0.4))), n, 0.2); v.f.frequency.setTargetAtTime(Math.min(w.cut, K.cut), n, 0.2); v.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, Math.sin(a) * e.r[0] + Math.cos(a) * e.r[2])) * 0.7, n, 0.2); }
}
