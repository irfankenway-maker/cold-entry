// The setting that lets you, your team and Overwatch speak Malay: every line there is in English has to be there in Malay too.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { upgrade } from '../src/save.js';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url)), A = JSON.parse(read('public/audio/voices.json')), B = JSON.parse(read('public/audio/voices-ms.json')), T = JSON.parse(read('tools/malay.json')), size = read('public/audio/voices-ms.bin').length;
const ours = (k) => /^(s[123]|me|hq)\./.test(k);
test('everything you, the team and Overwatch say is recorded in Malay', () => { for (const k of Object.keys(A)) if (ours(k)) assert.ok(B[k]?.length, k); for (const k of Object.keys(B)) assert.ok(ours(k) && A[k], `${k} is nobody of yours`); });
test('the recordings are whole and belong to the words', () => { let at = 0; for (const [k, L] of Object.entries(B)) { const q = k[0] === 's' ? 'team' + k.slice(2) : k; assert.deepEqual(L.map((l) => l[2]), T[q], k); for (const [o, n, t] of L) { assert.equal(o, at); at += n; assert.ok(n > 900 + t.length * 60, `${k} ${t}: ${n}`); } } assert.equal(at, size); });
test('no line has been left in English, and only names are the same', () => { const words = /\b(the|you|clear|copy|roger|door|and|room|hostage|with|boss|over|left|right|front|covering)\b/i; for (const [k, L] of Object.entries(T)) for (const t of L) { assert.ok(!words.test(t), `${k}: ${t}`); assert.ok(/[.!?]$/.test(t), t); } });
test('English is what you start with, old saves too', () => { assert.equal(upgrade({}).set.talk, 'en'); assert.equal(upgrade({ set: { talk: 'ms' } }).set.talk, 'ms'); });
