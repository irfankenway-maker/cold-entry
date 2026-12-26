// Three kinds of men who hold a place, each with its own way to fight. What counts: you can hear which one it is before it matters, and none of them is unfair.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { plan } from '../src/house/plan.js'; import { Raid } from '../src/sim/raid.js'; import { play, Bot } from '../src/bot.js'; import { CREWS, KEYS, UNKNOWN, crewIntel } from '../src/sim/crews.js'; import { troupe } from '../src/sim/looks.js'; import { TALES, tale, crewsOf } from '../src/stories.js'; import { Tape, Deck } from '../src/replay.js';
const KINDS = [0, 4, 6, 9, 13, 17], make = (seed, crew, o = {}) => { const h = plan(seed, { level: 2, salt: 1 }); return new Raid(h, { level: 'normal', team: true, salt: 3, tricks: { salt: 5 }, crew, troupe: troupe(h, 3, crew), ...o }); };
const watch = (crew, seeds) => { const out = []; for (const s of seeds) for (const k of KINDS) { const r = make(k * 100000 + s, crew, { salt: s + k, tricks: { salt: s * 7 + k } }), L = [], start = Object.values(r.doors.by).filter((D) => D.block?.nails); r.god = true; play(r, { on: (e, d) => { if (['radio', 'nail', 'wedged', 'unwedged', 'say', 'shot', 'door'].includes(e)) L.push([e, d, r.time]); } }); out.push({ r, L, start, k, s }); } return out; };
const G = {}; const all = (c) => (G[c] ||= watch(c, [3, 4]));

test('a crew does not mean more men, and nobody sees or shoots sooner', () => {
  for (const k of KINDS) for (const s of [5, 6, 7]) { const a = make(k * 100000 + s, null), n = (r) => [r.people.filter((p) => p.armed).length, r.people.length, r.late?.list?.length || 0].join(); for (const c of KEYS) { const b = make(k * 100000 + s, c); assert.equal(n(b), n(a), `${c} ${k}/${s}`); for (const q of Object.keys(a.L)) if (!['yield', 'hunt', 'aim', 'wit'].includes(q)) assert.deepEqual(b.L[q], a.L[q], `${c}: ${q}`); assert.ok(b.L.aim >= a.L.aim, 'nobody aims better'); } }
});
test('a gang runs, and shouts before the feet are heard; the others stay', () => {
  const runs = (c) => all(c).flatMap(({ L }) => L.filter(([e, d]) => e === 'say' && d.k === 'bolt')).length, g = runs('gang'); console.log({ gang: g }); assert.ok(g >= 5); assert.equal(runs('dug') + runs('pros'), 0);
  for (const { r } of all('gang')) for (const p of r.people) assert.ok(!(p.runs > 3), 'nobody runs for ever');
});
test('a dug in crew nails doors: only rooms with one door, with somebody awake in there, and hammering comes before every new one', () => {
  let start = 0, later = 0, open = 0; for (const { r, L, start: S } of all('dug')) { start += S.length; for (const D of S) { const q = r.h.rooms.find((q) => q.doors.length === 1 && r.doors.by[q.doors[0]] === D); assert.ok(q, 'the room has no other door'); } for (const [e, d, t] of L) { if (e === 'unwedged' && d.nails) open++; if (e === 'wedged' && d.nails) { later++; const B = L.filter(([f, g, u]) => f === 'nail' && g.D === d.D && u <= t); assert.ok(B.length >= 4, 'you hear the hammer'); assert.ok(t - B[0][2] > 1.2, 'and there is time'); } } }
  console.log({ start, later, open }); assert.ok(start >= 6 && open >= 3); for (const c of ['gang', 'pros']) assert.ok(!all(c).some(({ L, start }) => start.length || L.some(([e]) => e === 'nail')));
});
test('trained men come round behind you, and the radio clicks every time before one goes', () => {
  let n = 0; for (const { r, L } of all('pros')) { const C = L.filter(([e, d]) => e === 'radio' && d.k === 'flank'); n += C.length; for (const [e, d, t] of L) if (e === 'say' && ['flank', 'round'].includes(d.k)) assert.ok(C.some(([, , u]) => Math.abs(u - t) < 0.6), 'clicks with it'); for (let i = 1; i < C.length; i++) assert.ok(C[i][2] - C[i - 1][2] > 8, 'not one after the other'); assert.equal(r.people.filter((p) => p.armed && p.fake).length, 0); } console.log({ clicks: n }); assert.ok(n >= 3); assert.ok(!all('gang').some(({ L }) => L.some(([e]) => e === 'radio')));
});
test('nobody who has nailed himself in pulls the boards off again, and a dug in crew does not come looking for you', () => {
  let off = 0; for (const { L } of all('dug')) for (const [e, d] of L) if (e === 'unwedged' && d.nails) { off++; assert.ok(d.force > 0, 'never by hand from inside'); } assert.ok(off >= 3);
  const h = make(800011, 'dug'), D = Object.values(h.doors.by).find((q) => q.block?.nails); assert.ok(D); const p = h.people.find((q) => q.armed && h.band.stays(q)); assert.ok(p); assert.equal(h.doors.open(D, 2, p), false); assert.ok(D.block, 'still nailed'); p.known = { x: h.me.x, y: 0, z: h.me.z, t: 0, sure: 1 }; h.minds.hunt(p); assert.equal(p.mode, 'hold'); h.minds.seek(p); assert.ok(!p.path);
});
test('coming near a door that was nailed before you came, you hear the hammer', () => {
  let n = 0; for (const { L, start } of all('dug')) for (const D of start) { const F = L.find(([e, d]) => e === 'door' && d.D === D && d.kind === 'stuck' && d.who === 'me'); if (!F) continue; n++; assert.ok(L.some(([e, d, t]) => e === 'nail' && d.D === D && t <= F[2])); } console.log({ tried: n }); assert.ok(n >= 3);
});
test('you can tell who it is: nearly every raid shows what only this crew does', () => {
  const SIGN = { gang: ([e, d]) => e === 'say' && d.k === 'bolt', dug: ([e]) => e === 'nail', pros: ([e]) => e === 'radio' }, n = {}; for (const c of KEYS) { n[c] = all(c).filter(({ L }) => L.some(SIGN[c])).length; assert.ok(n[c] >= all(c).length * 0.75, `${c}: ${n[c]}`); for (const o of KEYS) if (o !== c) assert.ok(!all(o).some(({ L }) => L.some(SIGN[c])), `${o} does what ${c} does`); } console.log(n);
});
test('every raid with a crew can be finished', () => { for (const c of KEYS) { const R = all(c), n = R.filter(({ r }) => r.done).length; console.log(c, n, R.length); assert.ok(n >= R.length - 1, c); } });
test('everybody in the house belongs to the crew and has its lines recorded', () => {
  for (const c of KEYS) { const V = JSON.parse(readFileSync(`public/audio/crew-${c}.json`)), size = readFileSync(`public/audio/crew-${c}.bin`).length; for (const k of KINDS) for (const a of troupe(plan(k * 100000 + 8, { level: 2 }), 2, c).armed) assert.ok(CREWS[c].looks.includes(a), `${a} in ${c}`); for (const a of CREWS[c].looks) for (const q of { gang: ['idle', 'bolt', 'alarm'], dug: ['idle', 'block', 'wait'], pros: ['idle', 'flank', 'round', 'wait'] }[c]) assert.ok(V[`${a}.${c}.${q}`]?.length, `${a}.${c}.${q}`); for (const L of Object.values(V)) for (const [o, n] of L) assert.ok(o >= 0 && n > 0 && o + n <= size); }
  const D = JSON.parse(readFileSync('public/audio/crew-dug.json')), P = JSON.parse(readFileSync('public/audio/crew-pros.json')); assert.ok(D.nail && D.planks && P.clicks && P.click);
});
test('the briefing says who they are, is never wrong, and never says how many', () => {
  const NUM = /\b(two|three|four|five|six|seven|eight|\d+)\b(?! clicks)/i; for (const c of KEYS) { assert.ok(!NUM.test(CREWS[c].intel.join(' ') + CREWS[c].do + CREWS[c].tip), c); assert.equal(crewIntel(c)[0], 'Who they are'); }
  const h = plan(3, { level: 2 }), seen = {}; let dark = 0; for (let k = 0; k < TALES.length; k++) { assert.ok(crewsOf(k).length && crewsOf(k).every((c) => KEYS.includes(c)), `story ${k}`); for (let n = 0; n < 8; n++) { const T = tale(h, { k, n }), row = T.intel.find((q) => q[0] === 'Who they are'); assert.ok(crewsOf(k).includes(T.crew), `story ${k}`); assert.ok(row, `story ${k}`); assert.ok([...CREWS[T.crew].intel, ...UNKNOWN].includes(row[1])); if (UNKNOWN.includes(row[1])) dark++; else seen[T.crew] = 1; } }
  assert.deepEqual(Object.keys(seen).sort(), [...KEYS].sort()); assert.ok(dark > TALES.length && dark < TALES.length * 4, 'now and then nobody knows'); assert.ok(!UNKNOWN.includes(tale(h, { k: 0, n: 1, crew: 'gang', known: true }).intel.find((q) => q[0] === 'Who they are')[1]));
});
test('a raid without a crew is what it always was', () => { const r = make(3, null); assert.equal(r.crew, null); assert.ok(!r.band); assert.ok(troupe(plan(3, { level: 2 }), 3).armed.length >= 5); });
test('the replay of a raid with a crew comes out the same, boards and all', () => {
  for (const [s, c] of [[800011, 'dug'], [600003, 'gang'], [1300003, 'pros']]) { const fresh = () => make(s, c), r = fresh(), b = new Bot(r, {}), T = new Tape(r), was = []; r.god = true; for (let i = 0; i < 60 * 90 && !r.done; i++) { r.step(1 / 60, b.input(1 / 60)); T.step(1 / 60, r.take()); if (i % 97 === 0) was.push([T.t, ...r.people.flatMap((p) => [p.x, p.z]), ...Object.values(r.doors.by).map((D) => D.block?.nails || 0)]); }
    const q = fresh(), D = new Deck(T, q, () => {}); let far = 0, n = 0; for (const w of was) { while (D.t < w[0] - 1e-6) D.go(Math.min(1 / 60, w[0] - D.t)); q.take(); [...q.people.flatMap((p) => [p.x, p.z])].forEach((v, i) => { n++; if (Math.abs(v - w[i + 1]) > 0.25) far++; }); } console.log(c, { far, n }); assert.ok(far <= n * 0.01, `${c}: ${far} of ${n}`); }
});
