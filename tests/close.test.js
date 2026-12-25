// People right beside you: shots at arm's length, and teammates who get out of your way.
import test from 'node:test'; import assert from 'node:assert'; import { plan } from '../src/house/plan.js'; import { Raid } from '../src/sim/raid.js';
// Two free places in one room downstairs, so far apart, with room beside the line.
const pair = (r, gap, side = 0.5) => { const n = r.nav; for (const q of r.h.rooms) if (q.f === 0) for (let x = q.in.x0 + 0.5; x < q.in.x1 - gap - 0.4; x += 0.1) for (let z = q.in.z0 + 0.6; z < q.in.z1 - 0.6; z += 0.1) if ([-side, 0, side].every((o) => n.see(0, [x, z + o], [x + gap, z + o]))) return [x, z]; return null; };
test('a man at arm\'s length can hit you, and so can your team', () => {
  let n = 0; for (const seed of [35, 7, 900026, 1700040]) for (const gap of [0.32, 0.45, 0.47, 0.6, 1.2]) {
    const r = new Raid(plan(seed), { level: 'normal', team: true }), P = r.me, at = pair(r, gap, 0.1); if (!at) continue; r.entered = 0; const p = r.people.find((q) => q.armed && q.gun); Object.assign(P, { x: at[0], z: at[1], y: 0 }); Object.assign(p, { x: at[0] + gap, z: at[1], y: 0, yaw: -Math.PI / 2, mode: 'fight', clip: 'ready', lie: 0, duck: 0, sees: true, foe: P, err: 0, known: { x: P.x, y: 0, z: P.z }, high: null, eyes: null, muzzle: null }); r.take(); const hp = P.hp; r.minds.shoot(p); assert.ok(P.hp < hp || P.dead, `seed ${seed}, ${gap} m`); n++;
  } assert.ok(n > 10);
});
test('a teammate steps out of your way instead of being pushed along', () => {
  let n = 0; for (const seed of [35, 7, 12, 900026, 1000013, 1300003, 1700040, 608359]) {
    const r = new Raid(plan(seed), { level: 'normal', team: true }), P = r.me, T = r.team, m = T.list[1], at = pair(r, 2.9, 0.7); if (!at) continue; n++; r.entered = 0; for (const p of r.people) p.x = -60; for (const o of T.list) if (o !== m) o.x = -60; T.inside = true; Object.assign(m, { x: at[0] + 1.9, z: at[1] + 0.05, y: 0, path: null, task: null, order: null, kneel: 0 }); const x = m.x; let near = 9;
    for (let i = 0; i < 150; i++) { r.time = 5 + i / 60; P.x = at[0] + i / 60 * 1.3; P.z = at[1]; P.y = 0; P.vx = 1.3; P.vz = 0; P.speed = 1.3; T.room(m, 1 / 60); near = Math.min(near, Math.hypot(P.x - m.x, P.z - m.z)); } assert.ok(m.x - x < 0.35, `seed ${seed}: pushed ${(m.x - x).toFixed(2)} m along`); assert.ok(P.x > m.x, `seed ${seed}: you are past him`); assert.ok(near > 0.3, `seed ${seed}: ${near.toFixed(2)} m apart`);
  } assert.ok(n > 2, `${n} rooms`);
});
