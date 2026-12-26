// How calm the team is: whole raids played by the stand-in player, and what the three did meanwhile. node scripts/calm.mjs [slow] [seeds...]
import { plan } from '../src/house/plan.js'; import { Raid } from '../src/sim/raid.js'; import { Bot } from '../src/bot.js'; import { LEVELS, wrap } from '../src/sim/rules.js';
const slow = +(process.argv[2] ?? 2.2), S = process.argv.slice(3).map(Number), SEEDS = S.length ? S : [7, 21, 100003, 300004, 600002, 700005, 900002, 1000003, 1200004, 1300003, 1600002, 2200005, 2600002, 2700003, 3000002, 3200002];
const T = {}, add = (k, v) => { T[k] = (T[k] || 0) + v; }; let won = 0, downs = 0, own = 0, kills = 0;
for (const s of SEEDS) for (const salt of [3, 8]) {
  const L = LEVELS.normal, r = new Raid(plan(s, { level: L.extra + L.more, salt }), { level: 'normal', team: true, salt }), b = new Bot(r, { slow }), t = r.team, P = r.me, dt = 1 / 60, says = {}, last = new Map(); let stood = 0;
  while (!r.done && r.time < 420) {
    r.step(dt, b.input(dt)); for (const [k, d] of r.take()) { if (k === 'say' && d.p?.mate) { const w = d.k.split('.')[0]; says[w] = (says[w] || 0) + 1; add('say', 1); } if (k === 'jam') add('jam', 1); }
    if (!t.inside || r.outside(P)) continue; add('time', dt); if (P.speed < 0.2) stood += dt; else stood = 0; if (r.time - t.hot < 3) { add('hot', dt); if (!process.env.HOT) continue; } else if (process.env.HOT) continue; add('calm', dt); const M = t.left.filter((m) => !m.out), D = M.map((m) => Math.hypot(m.x - P.x, m.z - P.z) + Math.abs(m.y - P.y) * 2), rp = r.roomOf(P), q = r.h.rooms[rp], small = q && q.type !== 'hall' && (q.in.x1 - q.in.x0) * (q.in.z1 - q.in.z0) < 34;
    if (D.some((d) => d < 1.5)) add('near1', dt); if (D.filter((d) => d < 2.6).length > 1) add('two26', dt); if (D.filter((d) => d < 4).length > 2) add('all4', dt); if (small && M.some((m) => r.roomOf(m) === rp)) add('inroom', dt); add('dist', D.reduce((a, x) => a + x, 0) / Math.max(1, D.length) * dt);
    const mv = M.filter((m) => m.moving > 0.05); if (mv.length > 1) add('two_move', dt); if (mv.length > 2) add('three_move', dt); if (stood > 3) { add('still', dt); if (mv.length) add('still_move', dt); }
    if (M.some((m) => { const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz); return d < 5 && Math.abs(m.y - P.y) < 1 && Math.abs(wrap(Math.atan2(dx, dz) - P.yaw)) < 0.6 && r.clear(P.x, P.y + 1.6, P.z, m.x, m.y + 1.4, m.z); })) add('front', dt);
    for (const m of M) { add('man', dt); add('walk', m.moving * dt); if (m.moving > 2.2) add('run', dt); add('turn', Math.abs(m.tv || 0) * dt); if (m.path && m.path !== last.get(m)) add('path', 1); last.set(m, m.path); const g = m.moving > 0.05; if (g && !m._mv) add('starts', 1); m._mv = g; if (t.sill(m) && !g) add('sill', dt); for (const o of M) if (o !== m && Math.hypot(o.x - m.x, o.z - m.z) < 1.3 && Math.abs(o.y - m.y) < 1) { add('pair', dt); break; } }
    add('pwalk', P.speed * dt);
  }
  if (r.done?.won ?? r.done === 'won') won++; downs += r.score.downs || 0; own += t.did || 0; kills += r.score.mates || 0;
}
const c = T.calm, pc = (k, b = c) => ((100 * (T[k] || 0)) / b).toFixed(1) + '%', mm = (k) => ((60 * (T[k] || 0)) / T.man).toFixed(1);
console.log(`raids ${SEEDS.length * 2} won ${won} downs ${downs} own rooms ${own} | minutes ${(T.time / 60).toFixed(1)}, calm ${(c / 60).toFixed(1)}`);
console.log(`one within 1.5 m ${pc('near1')}  two within 2.6 m ${pc('two26')}  three within 4 m ${pc('all4')}  in your small room ${pc('inroom')}  in front of you ${pc('front')}  mean distance ${(T.dist / c).toFixed(1)}`);
console.log(`two moving ${pc('two_move')}  three moving ${pc('three_move')}  somebody moving after you have stood 3 s ${pc('still_move', T.still)}  running ${pc('run', T.man)}  standing in a doorway ${pc('sill', T.man)}  next to each other ${pc('pair', T.man)}`);
console.log(`per man and minute: starts ${mm('starts')}  new ways ${mm('path')}  walked ${mm('walk')} m  turned ${mm('turn')} rad  | you walked ${((60 * T.pwalk) / c).toFixed(1)} m | said ${((60 * T.say) / T.time).toFixed(1)} a minute | jams ${T.jam || 0}`);
