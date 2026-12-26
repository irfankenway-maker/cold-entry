import { test } from 'node:test'; import assert from 'node:assert';
import { LINES, lineAt, due, CUT } from '../src/opening.js'; import { upgrade } from '../src/save.js';
test('the opening comes once for each cut, and never without a file', () => { assert(due(0, 'x.mp4')); assert(!due(CUT, 'x.mp4')); assert(!due(0, '')); assert(due(CUT - 1, 'x.mp4')); });
test('an old save has not seen it, a new one remembers', () => { assert.equal(upgrade({ career: { raids: 9 } }).film, 0); assert.equal(upgrade({ film: 1 }).film, 1); });
test('the words follow the storyteller', () => { let end = 0; for (const [a, b, s] of LINES) { assert(a >= end && b > a && b <= 120, s); assert(s.split(' ').length / (b - a) < 5, s); end = b; } assert.equal(lineAt(0), ''); assert.match(lineAt(3), /stopped counting/); assert.equal(lineAt(6.5), ''); });
