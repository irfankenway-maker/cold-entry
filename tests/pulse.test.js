import test from 'node:test'; import assert from 'node:assert/strict';
import { Pulse, state } from '../src/sim/pulse.js';
const mate = (o = {}) => ({ name: 'Moss', i: 0, hp: 100, v: 0, moving: 0, ...o }), raid = (o = {}) => ({ time: 100, team: { hot: -9, pair: [], job: null, ...o } });
const run = (p, r, secs) => { let beats = 0, was = 0, high = 0; for (let t = 0; t < secs; t += 0.01) { p.step(0.01, r); const y = p.y; if (y > 0.3 * p.k && was <= 0.3 * p.k && p.k) beats++; was = y; high = Math.max(high, y); } return { beats, high }; };
test('a calm heart is slow, a fight makes it fast and it calms down again', () => {
  const m = mate(), p = new Pulse(m), r = raid(), calm = run(p, r, 30); assert.ok(calm.beats >= 26 && calm.beats <= 33, `calm ${calm.beats}`); m.foe = {}; r.team.hot = 100; run(p, r, 4); const f = run(p, r, 30); assert.ok(f.beats >= 66 && f.beats <= 80, `fight ${f.beats}`);
  m.foe = null; r.team.hot = -9; run(p, r, 5); assert.ok(p.rate > 90, 'still up after five seconds'); run(p, r, 40); assert.ok(p.rate < 64, `calm again ${p.rate}`);
});
test('hurt beats faster, down is weak and slow, gone is a flat line', () => {
  const m = mate({ hp: 40 }), p = new Pulse(m), r = raid(); assert.equal(state(m), 'hurt'); run(p, r, 40); assert.ok(p.rate > 70); m.out = true; assert.equal(state(m), 'down'); run(p, r, 12); const d = run(p, r, 20); assert.ok(d.beats >= 10 && d.beats <= 20 && d.high < 0.5, JSON.stringify(d)); m.spent = true; assert.equal(state(m), 'gone'); const g = run(p, r, 5); assert.deepEqual(g, { beats: 0, high: 0 });
});
