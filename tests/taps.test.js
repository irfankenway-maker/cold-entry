// The sounds of the menus are short, soft and deep, and nothing in them rings (the owner's rule).
import test from 'node:test'; import assert from 'node:assert/strict'; import { KINDS, tapOf, how } from '../src/taps.js';
const R = 48000, power = (d, hz) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { a += d[i] * Math.cos((2 * Math.PI * hz * i) / R); b += d[i] * Math.sin((2 * Math.PI * hz * i) / R); } return a * a + b * b; };
for (const k of KINDS) test(`menu sound: ${k}`, () => {
  for (const seed of [1, 2, 3]) { const d = tapOf(k, R, seed); assert.ok(d.length / R < 0.45, `${d.length / R} s`); assert.ok(d.every(Number.isFinite)); assert.ok(Math.abs(d[0]) < 0.02 && Math.abs(d.at(-1)) < 0.002, 'no click at the ends'); let low = 0, high = 0; for (let hz = 60; hz < 12000; hz += 20) hz < 1200 ? (low += power(d, hz)) : (high += power(d, hz)); assert.ok(high < low * 0.06, `${k}: ${(high / low).toFixed(3)} of it is high`); let all = 0, late = 0; d.forEach((v, i) => { all += v * v; if (i > R * 0.22) late += v * v; }); assert.ok(late < all * 0.05, 'nothing rings on'); }
  const h = how(k, 0.5); assert.ok(h.g > 0 && h.g < 0.6 && h.rate > 0.7 && h.rate < 1.3);
});
