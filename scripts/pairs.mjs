// Whole raids in which the stand-in player gives Alpha, Bravo or both an order every few seconds: does anybody hang, do two jobs run side by side, do they get done? node scripts/pairs.mjs [every] [seeds...]
import { plan } from '../src/house/plan.js'; import { Raid } from '../src/sim/raid.js'; import { Bot } from '../src/bot.js'; import { LEVELS } from '../src/sim/rules.js'; import { rng } from '../src/rng.js'; import { KINDS } from '../src/sim/orders.js';
const every = +(process.argv[2] ?? 4), S = process.argv.slice(3).map(Number), SEEDS = S.length ? S : [7, 300004, 700005, 900002, 1200004, 1600002, 2200005, 2700003, 3000002], T = { raids: 0, won: 0, given: 0, refused: 0, both: 0, downs: 0, late: 0, long: 0 };
for (const s of SEEDS) for (const way of ['front', 'back']) {
  const L = LEVELS.normal; let r; try { r = new Raid(plan(s, { level: L.extra + L.more, salt: 5 }), { level: 'normal', team: true, salt: 5, way }); } catch { continue; } const b = new Bot(r, { slow: 2.2 }), t = r.team, dt = 1 / 60, rnd = rng(s + 9); let next = 6; const since = new Map(); T.raids++;
  while (!r.done && r.time < 420) {
    const I = b.input(dt); if (r.time > next) { next = r.time + every * (0.5 + rnd()); const who = ['a', 'b', 'ab', null][Math.floor(rnd() * 4)], S1 = t.orders.look(who), k = KINDS.filter((q) => t.orders.can(q, S1)); if (k.length) { I.give = k[Math.floor(rnd() * k.length)]; I.who = who; T.given++; } else T.refused++; }
    r.step(dt, I); r.take(); if (t.jobs.length > 1) T.both += dt; for (const J of t.jobs) { if (!since.has(J)) since.set(J, r.time); const d = r.time - since.get(J); if (d > 45 && !J.told2) { J.told2 = 1; T.long++; console.log(`  ${s} ${way} ${J.step} since ${d.toFixed(0)} s, ${J.order || 'own'}, ${(J.men || t.pair).map((m) => `${m.name} ${m.foe ? 'foe' : ''}${m.path ? ' path' : ''}`)}`); } }
    for (const m of t.left) if ([m.x, m.y, m.z].some((v) => !Number.isFinite(v))) throw new Error('nowhere ' + s);
  }
  if (r.done?.won) T.won++; T.downs += t.list.filter((m) => m.out).length; if (!r.done) { T.late++; console.log(`  ${s} ${way} not over`); }
}
console.log(T);
