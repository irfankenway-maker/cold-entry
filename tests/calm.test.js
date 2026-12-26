// The owner found the team "kecoh" (noisy, all over the place), could not tell what they were up to, and found rooms cluttered. This keeps it that way: calm, readable, tidy.
import test from 'node:test'; import assert from 'node:assert/strict'; import { plan } from '../src/house/plan.js'; import { Raid } from '../src/sim/raid.js'; import { Bot } from '../src/bot.js'; import { LEVELS } from '../src/sim/rules.js'; import { Plans } from '../src/sim/intent.js';
test('the team moves seldom, keeps its distance, and always has a plan you can read', () => {
  let min = 0, starts = 0, close = 0, time = 0, reads = 0; const texts = new Set(); for (const s of [7, 300004, 900002, 1300003, 2200005, 2600002]) {
    const L = LEVELS.normal, r = new Raid(plan(s, { level: L.extra + L.more, salt: 3 }), { level: 'normal', team: true, salt: 3 }), b = new Bot(r, { slow: 4 }), t = r.team, P = r.me, plans = new Plans(t), was = new Map();
    while (!r.done && r.time < 300) {
      r.step(1 / 60, b.input(1 / 60)); r.take(); const N = plans.step(r.time); N.forEach((q, i) => { const m = t.list[i]; if (!m.out) assert.ok(q.text, `${s} ${m.name} has no plan`); assert.ok(q.text.length < 32 && !/\d|enem|left/i.test(q.text), q.text); texts.add(q.text); }); if (!t.inside || r.outside(P) || r.time - t.hot < 3) continue;
      const M = t.left; time += 1; if (M.filter((m) => Math.hypot(m.x - P.x, m.z - P.z) < 2.6 && Math.abs(m.y - P.y) < 1).length > 1) close++; for (const m of M) { min += 1 / 3600; const g = m.moving > 0.05; if (g && !was.get(m)) starts++; was.set(m, g); const k = N[t.list.indexOf(m)].text; if (m.lastText !== k) { reads++; m.lastText = k; } }
    }
  }
  console.log({ perMinute: +(starts / min).toFixed(1), crowded: +(close / time).toFixed(3), changes: +(reads / min).toFixed(1), texts: texts.size }); assert.ok(starts / min < 16, 'they pace'); assert.ok(close / time < 0.2, 'they crowd you'); assert.ok(reads / min < 24, 'too quick to read'); assert.ok(texts.size > 12);
});
test('rooms are tidy: hardly any is packed, and what a room needs is there', () => {
  const N = { bedroom: [0, 0], living: [0, 0], dining: [0, 0], kitchen: [0, 0] }; let beds = 0, rooms = 0; for (const k of [0, 3, 6, 7, 8, 12, 13, 17, 21, 24]) for (let i = 1; i < 9; i++) { const h = plan(k * 100000 + i, {}); for (const q of h.rooms) { if (!N[q.type]) continue; const a = (q.in.x1 - q.in.x0) * (q.in.z1 - q.in.z0), used = h.items.filter((o) => o.room === q.id && o.foot && !['small', 'thin', 'soft'].includes(o.form)).reduce((n, o) => n + (o.foot.x1 - o.foot.x0) * (o.foot.z1 - o.foot.z0), 0); N[q.type][0]++; if (used / a > 0.4) N[q.type][1]++; if (q.type === 'bedroom') { rooms++; if (h.items.some((o) => o.room === q.id && /^bed_/.test(o.k))) beds++; } } }
  console.log(N, beds, rooms); for (const [k, [n, full]] of Object.entries(N)) assert.ok(full / n < 0.04, `${k} ${full} of ${n} packed`); assert.ok(beds / rooms > 0.9, 'bedrooms without a bed');
});
