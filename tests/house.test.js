import test from 'node:test';
import assert from 'node:assert/strict';
import { plan } from '../src/house/plan.js';
import { solids, World } from '../src/house/solid.js';
import { Nav } from '../src/house/nav.js';
const N = +process.env.HOUSES || 1500, FROM = +process.env.FROM || 1;
test(`${N} houses: every room can be reached and nobody waits beside a door`, () => {
  const kinds = {}, faults = [];
  for (let s = FROM; s < FROM + N; s++) {
    const h = plan(s), w = new World(solids(h)), nav = new Nav(h, w), front = h.doors[h.front], sx = (front.s0 + front.s1) / 2, bad = (m) => faults.push(`${s}: ${m}`);
    for (const q of h.rooms) { kinds[q.type] = (kinds[q.type] || 0) + 1; const i = q.in; if (i.x1 - i.x0 < 1.2 || i.z1 - i.z0 < 1.2) bad('tiny room ' + q.type); if (!q.doors.length) bad('no door'); }
    for (const d of h.doors) if (d.id !== h.front) for (const side of [-1, 1]) { const x = d.axis === 'x' ? d.at + side * 0.45 : (d.s0 + d.s1) / 2, z = d.axis === 'x' ? (d.s0 + d.s1) / 2 : d.at + side * 0.45; if (!nav.path(0, sx, 0.4, d.f, x, z)) bad(`door ${d.id} floor ${d.f} not reached`); }
    if (!h.rooms.some((q) => q.type === 'kitchen') || !h.rooms.some((q) => q.type === 'living')) bad('no kitchen or living room');
    if (h.people.filter((p) => p.kind === 'armed').length < 3) bad('few armed'); if (!h.people.some((p) => p.kind === 'calm')) bad('no civilians');
    for (const p of h.people) { const q = h.rooms[p.room]; if (p.x < q.in.x0 || p.x > q.in.x1 || p.z < q.in.z0 || p.z > q.in.z1) bad('person in wall'); if (p.pose === 'stand' || p.pose === 'crouch') for (const id of q.doors) { const d = h.doors[id], x = d.axis === 'x' ? d.at : (d.s0 + d.s1) / 2, z = d.axis === 'x' ? (d.s0 + d.s1) / 2 : d.at; if (Math.hypot(p.x - x, p.z - z) < 1.2) bad('beside a door'); } }
    for (const it of h.items) { const q = h.rooms[it.room].in; if (it.foot.x0 < q.x0 - 0.05 || it.foot.x1 > q.x1 + 0.05 || it.foot.z0 < q.z0 - 0.05 || it.foot.z1 > q.z1 + 0.05) bad(it.k + ' through wall'); }
  }
  console.log(kinds, faults.length, faults.slice(0, 12)); assert.equal(faults.length, 0);
});
test('the same number gives the same house', () => assert.equal(JSON.stringify(plan(42)), JSON.stringify(plan(42))));
