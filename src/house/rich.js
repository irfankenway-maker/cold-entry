// The setting "Rich colours": painted walls and warmer floors. It only changes what the finished plan is painted with, never the plan or its dice, so a house stays the same house.
const L = {
  bed: [[0.4, 0.53, 0.68], [0.5, 0.62, 0.46], [0.76, 0.56, 0.5], [0.8, 0.62, 0.45], [0.62, 0.53, 0.52], [0.34, 0.5, 0.52]],
  live: [[0.74, 0.46, 0.34], [0.28, 0.44, 0.38], [0.26, 0.36, 0.52], [0.8, 0.62, 0.45], [0.5, 0.6, 0.48], [0.72, 0.6, 0.48]],
  cook: [[0.86, 0.71, 0.54], [0.5, 0.7, 0.6], [0.78, 0.5, 0.38], [0.44, 0.6, 0.7]],
  hall: [[0.84, 0.74, 0.58], [0.6, 0.66, 0.54], [0.56, 0.64, 0.7], [0.82, 0.62, 0.5]],
}, TILE = [[0.8, 0.82, 0.8], [0.6, 0.78, 0.76], [0.6, 0.72, 0.84], [0.86, 0.74, 0.62], [0.72, 0.8, 0.64]];
const kind = (q) => (q.type === 'hall' || q.type === 'landing' || q.type === 'corridor' ? 'hall' : /kitchen|utility|yard/.test(q.type) ? 'cook' : /bed|study/.test(q.type) ? 'bed' : 'live');
const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// The same lightness, more colour: a grey one gets the most, one that is strong already gets calmer.
const full = (c, k0) => { const hi = Math.max(...c), sa = (hi - Math.min(...c)) / Math.max(hi, 0.01), k = k0 < 1 ? k0 : 1 + (k0 - 1) * Math.max(-0.6, 1 - 1.9 * sa), m = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map((x) => Math.max(0.02, Math.min(0.95, m + (x - m) * k))); };
export function enrich(h) {
  if (h.drill || h.rich || h.land === 'public') return h; h.rich = true; const deal = {}, d = dice((h.seed0 ?? h.seed) * 7919 + 13), modern = !!(h.hdb || h.flat), slum = h.yard === 'lane';
  // Neighbouring rooms get different colours: every kind deals from a shuffled hand.
  const pick = (k) => { let H = deal[k]; if (!H?.length) { H = deal[k] = L[k].slice(); for (let i = H.length - 1; i > 0; i--) { const j = Math.floor(d() * (i + 1)); [H[i], H[j]] = [H[j], H[i]]; } } const c = H.pop(), m = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, t = c[2] > c[0] ? 0.5 : 0.84; /* paint, not a swimming pool: blue ones are lit by a blue sky as well */ return c.map((x) => m + (x - m) * t); }, hall = h.hallMat && { ...h.hallMat };
  const paint = (m, k, odds) => { if (!m) return m; const o = { ...m }, a = d(), c = pick(k), b = 0.9 + d() * 0.16; if (o.wall === 'plaster' && a < odds) o.tint = c.map((x) => x * b); else if (o.wall === 'stucco' && !slum && a < odds) o.tint = c.map((x) => 0.24 + x * 0.68); else if (o.wall === 'tile_w' && !slum) o.tint = TILE[Math.floor(a * TILE.length)]; else if (o.tint) o.tint = full(o.tint, o.wall.startsWith('paper') ? 1.7 : slum ? 0.7 : 1.35); if (o.ftint && !/^tile|terrazzo|stucco/.test(o.floor)) o.ftint = full(o.ftint, 1.55); return o; };
  if (hall) h.hallMat = slum ? hall : paint(hall, 'hall', modern ? 0.25 : 0.7);
  // A flat whose living room, passage and dining corner run into each other has one colour there.
  const one = modern ? { l: pick('live'), on: d() < 0.5 } : null, open = (q) => one && q.mat.wall === 'stucco' && !/bed|study|wc|bath/.test(q.type); if (one?.on) { for (const q of h.rooms) if (open(q)) q.mat = { ...paint(q.mat, 'live', 0), tint: one.l.map((x) => 0.3 + x * 0.6) }; if (h.hallMat?.wall === 'stucco') h.hallMat = { ...h.hallMat, tint: one.l.map((x) => 0.3 + x * 0.6) }; }
  const same = new Map(); for (const q of h.rooms) { if (q.type === 'garage' || !q.mat || (one && open(q))) continue; if (q.type === 'hall' && !slum) { const id = JSON.stringify(q.mat); if (!same.has(id)) same.set(id, JSON.stringify(q.mat) === JSON.stringify(hall) ? h.hallMat : paint(q.mat, 'hall', 0.6)); q.mat = { ...same.get(id) }; continue; } if (q.of !== undefined && h.rooms[q.of]?.mat && q.of < q.id && h.rooms[q.of].type !== 'hall' && q.mat.wall === 'plaster' && h.rooms[q.of].mat.wall === 'plaster') { q.mat = { ...paint(q.mat, kind(q), 0), tint: h.rooms[q.of].mat.tint }; continue; } q.mat = paint(q.mat, kind(q), slum ? 0.25 : modern ? 0.55 : 0.75); }
  return h;
}
