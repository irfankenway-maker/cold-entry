import test from 'node:test'; import assert from 'node:assert/strict';
import { START, SHARED, GLOW, glowOf, sane } from '../src/gear.js';

test('you and Moss glow blue, Tully and Finch green, until somebody picks other colours', () => {
  const w = START(); assert.equal(glowOf(w, 'me'), GLOW.blue); assert.equal(glowOf(w, 's1'), GLOW.blue); assert.equal(glowOf(w, 's2'), GLOW.green); assert.equal(glowOf(w, 's3'), GLOW.green);
  w.alpha = 'red'; w.bravo = 'off'; const k = sane(w); assert.equal(glowOf(k, 'me'), GLOW.red); assert.equal(glowOf(k, 's3'), null);
});
test('an outfit saved before there were strips gets the usual colours, and so does nonsense', () => {
  const w = START(); delete w.alpha; w.bravo = 'plaid'; const k = sane(w); assert.equal(k.alpha, 'blue'); assert.equal(k.bravo, 'green');
});
test('every colour on the page has a light to it', () => { for (const s of SHARED.filter((s) => s[0] === 'alpha' || s[0] === 'bravo')) for (const [v] of s[2]) assert.ok(v === 'off' || GLOW[v], v); });
