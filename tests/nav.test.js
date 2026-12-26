// Moving through the menus with a controller: how often a held direction counts, and which button lies which way.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Steer, next, WAIT, STEP, FAST } from '../src/nav.js';
const O = { x: 0, y: 0 }, box = (id, l, t, w, h, o = {}) => ({ id, q: { left: l, top: t, right: l + w, bottom: t + h }, in: 'a', of: null, ...o });
test('a press counts once, holding goes on and gets quicker', () => {
  const s = new Steer(), D = { x: 0, y: 1 }; assert.deepEqual(s.read(D, D, O, 0), { x: 0, y: 1, fresh: true }); let t = 0, L = []; for (t = 16; t < 2000; t += 16) if (s.read(D, O, O, t)) L.push(t); assert.ok(L[0] >= WAIT && L[0] < WAIT + 20); const gap = L.slice(1).map((v, i) => v - L[i]); assert.ok(gap[0] >= STEP && gap.at(-1) <= FAST + 17 && gap.at(-1) >= FAST - 1, gap.join()); assert.equal(s.read(O, O, O, t), null); assert.ok(s.read(D, D, O, t + 16).fresh);
});
test('a stick pushed a little askew still goes one way', () => {
  const s = new Steer(); assert.deepEqual(s.read(O, O, { x: 0.62, y: 0.8 }, 0), { x: 0, y: 1, fresh: true }); assert.equal(s.read(O, O, { x: 0.76, y: 0.7 }, 16), null, 'and does not change its mind'); assert.deepEqual(s.read(O, O, { x: 0.95, y: 0.6 }, 32), { x: 1, y: 0, fresh: true });
});
test('rolling over the d-pad takes the newest press', () => { const s = new Steer(); s.read({ x: 1, y: 0 }, { x: 1, y: 0 }, O, 0); assert.deepEqual(s.read({ x: 1, y: 1 }, { x: 0, y: 1 }, O, 16), { x: 0, y: 1, fresh: true }); });
test('down goes to the next row, to what is chosen there, and never skips one', () => {
  const a = [box('a1', 0, 0, 50, 20, { of: 'A' }), box('a2', 50, 0, 50, 20, { of: 'A' })], b = [box('b1', 0, 30, 30, 20, { of: 'B' }), box('b2', 30, 30, 30, 20, { of: 'B' }), box('b3', 60, 30, 40, 20, { of: 'B', on: true })], c = [box('c1', 0, 60, 40, 24), box('go', 45, 58, 55, 30, { main: true })], L = [...a, ...b, ...c], id = (f, x, y, X) => next(L, L.find((e) => e.id === f), x, y, X)?.id;
  assert.equal(id('a1', 0, 1), 'b3'); assert.equal(id('b3', 0, 1), 'go'); assert.equal(id('b1', 0, 1), 'go', 'the button that goes on wins its row'); assert.equal(id('c1', 0, -1), 'b3'); assert.equal(id('b3', 1, 0), undefined); assert.equal(id('b3', -1, 0), 'b2'); assert.equal(id('a1', 0, -1), undefined);
});
test('the column is kept over rows with other widths, and sideways goes to the other part of the page and back', () => {
  const L = [box('a', 0, 0, 100, 20), box('b', 0, 30, 45, 20), box('c', 55, 30, 45, 20), box('far', 200, 0, 40, 20, { in: 'z' }), box('far2', 200, 33, 40, 20, { in: 'z' })], f = (id) => L.find((e) => e.id === id);
  assert.equal(next(L, f('a'), 0, 1, 80).id, 'c'); assert.equal(next(L, f('a'), 0, 1, 10).id, 'b'); assert.equal(next(L, f('c'), 1, 0).id, 'far2'); assert.equal(next(L, f('c'), 1, 0, 0, () => f('far')).id, 'far', 'where you were'); assert.equal(next(L, f('far2'), -1, 0).id, 'c'); assert.equal(next(L, f('far2'), 0, 1), null, 'up and down stay in one part');
});
test('what a list has scrolled out of sight is not in the way, but what is chosen there is still found', () => {
  const L = [box('x', 0, 100, 50, 20), box('ghost', 60, 102, 30, 20, { of: 'S', hid: true, on: true }), box('y', 120, 100, 50, 20), box('low', 0, 60, 50, 20, { of: 'S' })]; assert.equal(next(L, L[0], 1, 0).id, 'y'); assert.equal(next(L, L[0], 0, -1).id, 'ghost');
});
