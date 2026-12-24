// The career: ranks and what each one opens, tonight's job, and what a raid earned. Nothing here draws or saves, so tests can run it.
import { rng } from './rng.js';
import { floorsOf } from './house/plan.js';
import { KINDS, isFlat, placeOf, pool, unitOf, numberOf, blockOf, nameOf } from './house/places.js';
import { ARMS, KIT, MAIN, SIDE, paints } from './sim/guns.js';
// What each rank opens. The key says where it goes: the slot, then the part.
export const OPEN = [
  [2, 'grip:slant', 'Slanted front grip', 'Quicker to aim, kicks a little more'], [3, 'main:smg', 'VX-9 submachine gun', 'Light, quick and calm in the hands'], [4, 'main:varga', 'Varga 7 rifle', 'Old, loud, and hits harder'], [4, 'paint:sand', 'Sand paint', 'For every gun'], [5, 'side.sight:mini', 'Small red dot for pistols', 'Easier to aim in the dark'], [6, 'side:heavy', 'MK-45 heavy pistol', 'Ten big, slow rounds'], [6, 'pouch:flash', 'Flashbang pouch', 'Room for one more flashbang'],
  [7, 'main:shotgun', 'Marlow 12 shotgun', 'One shot settles a room and opens a lock'], [8, 'sight:holo', 'Open sight', 'A ring with a dot, and a wider view'], [9, 'main:bullpup', 'TR-5 short rifle', 'A full rifle, as short as a submachine gun'], [9, 'vest:light', 'Light vest', 'Takes a quarter off a hit in the chest'], [10, 'side:wasp', 'Wasp 9 machine pistol', 'Twenty-five rounds in a second and a half'], [10, 'paint:olive', 'Olive paint', 'For every gun'], [11, 'side.muzzle:can', 'Suppressor for pistols', 'Quiet, and a little slower'], [12, 'pouch:mag', 'Magazine pouch', 'Room for one more magazine, or six shells'],
  [13, 'main:battle', 'KR-8 battle rifle', 'One hit ends it, through a wall if need be'], [13, 'paint:grey', 'Grey paint', 'For every gun'], [14, 'pouch:charge', 'Charge pouch', 'Room for one more door charge'], [15, 'vest:heavy', 'Heavy vest', 'Halves a hit in the chest, and slows you down'], [16, 'main:auto12', 'Brava 12 magazine shotgun', 'Eight shells as fast as you can press'], [16, 'paint:bone', 'Bone paint', 'For every gun'], [17, 'paint:bare', 'Bare steel', 'No paint at all'],
].map(([r, key, name, note]) => ({ r, key, name, note }));
export const LAST = OPEN[OPEN.length - 1].r;
// Points needed for a rank. Every step is a little longer than the one before.
export const need = (r) => 600 * (r - 1) + 150 * (r - 1) * (r - 2), rankAt = (xp) => { let r = 1; while (xp >= need(r + 1)) r++; return r; };
export const where = (xp) => { const r = rankAt(xp), a = need(r), b = need(r + 1); return { r, k: (xp - a) / (b - a), left: b - xp, next: OPEN.find((o) => o.r === r + 1) || OPEN.find((o) => o.r > r) || null }; };
// The rank something needs, or 0 when it was always yours.
export const locked = (key, rank) => { const o = OPEN.find((q) => q.key === key); return o && o.r > rank ? o.r : 0; };
export const keyOf = (gun, slot, v) => (slot === 'paint' ? `paint:${v}` : ARMS[gun]?.slot === 'side' ? `side.${slot}:${v}` : `${slot}:${v}`);
// A loadout with anything unknown or still locked swapped for what you started with.
export function sound(kit, rank = 1e9) {
  const B = KIT(), K = { ...B, ...(kit || {}) }, out = { ...B, fit: {} }; out.main = MAIN.includes(K.main) && !locked(`main:${K.main}`, rank) ? K.main : B.main; out.side = SIDE.includes(K.side) && !locked(`side:${K.side}`, rank) ? K.side : B.side; out.vest = ['none', 'light', 'heavy'].includes(K.vest) && !locked(`vest:${K.vest}`, rank) ? K.vest : 'none'; out.pouch = ['none', 'flash', 'mag', 'charge'].includes(K.pouch) && !locked(`pouch:${K.pouch}`, rank) ? K.pouch : 'none';
  for (const k of Object.keys(B.fit)) { out.fit[k] = { ...B.fit[k] }; for (const s of Object.keys(B.fit[k])) { const v = K.fit?.[k]?.[s], L = s === 'paint' ? paints(k) : ARMS[k].on[s]; if (L.includes(v) && !locked(keyOf(k, s, v), rank)) out.fit[k][s] = v; } } return out;
}
const ROADS = ['Alder Row', 'Finch Street', 'Mercer Terrace', 'Quarry Lane', 'Harrow Street', 'Linden Row', 'Copper Street', 'Weaver Terrace', 'Gannet Road', 'Orchard Row', 'Tanner Street', 'Bellfield Terrace', 'Station Row', 'Marsh Lane', 'Coronet Street', 'Priory Terrace'];
const ESTATES = ['Kenari Rise', 'Lorong Seroja', 'Tembusu Walk', 'Cempaka Link', 'Jalan Serindit', 'Merbah Close', 'Angsana Way', 'Lorong Kelip', 'Jalan Tiong Mas', 'Rambai Drive'], LANES = ['Jalan Melur Dua', 'Senduduk Avenue', 'Jalan Kelicap', 'Lorong Pinang Tua', 'Merpati Grove', 'Taman Bayan', 'Kemuning Hill', 'Jalan Raja Udang', 'Siglap Rise', 'Bidadari Lane'];
// The address. storey: which floor a flat is on.
export const street = (seed, storey = 0) => { const k = placeOf(seed); return k === 'town' ? `${2 + ((seed * 37) % 97)} ${ROADS[(seed * 13) % ROADS.length]}` : isFlat(k) ? `Blk ${blockOf(seed)} ${ESTATES[(seed * 13) % ESTATES.length]}, #${String(storey).padStart(2, '0')}-${unitOf(seed)}` : `${k === 'hotel' || k === 'block' ? `${k === 'hotel' ? 'Hotel ' : ''}${nameOf(seed)[0]}${nameOf(seed).slice(1).toLowerCase()}${k === 'block' ? ' Court' : ''}, ` : ''}${numberOf(seed)} ${LANES[(seed * 13) % LANES.length]}`; };
export const MOODS = { normal: { name: 'Ordinary', text: 'An ordinary night. Some lights are on and some of them are up.', day: 'An ordinary day. Some of them are up, some are resting.' }, asleep: { name: 'Asleep', text: 'Most of them are asleep. Stay quiet and they may stay that way.', day: 'They had a long night and most of them are asleep. Stay quiet and they may stay that way.', more: 1 }, dark: { name: 'No power', text: 'The power is out. They can barely see, and you have goggles.', day: 'The power is out. What light there is comes through the windows, and the corners are dark.' }, awake: { name: 'Alert', text: 'Someone warned them. They are up, and watching the doors.' } };
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
// One extra order for each job. ok reads the score when the house is clear.
export const ORDERS = {
  alive: { text: () => 'Take at least one of them alive.', pay: 200, ok: (S) => S.tied > 0 }, pick: { text: () => 'Pick the lock on the front door. No noise outside.', pay: 100, ok: (S) => !!S.picked }, clean: { text: (n, team) => (team ? 'Nobody on your side goes down, and nobody hits you.' : 'Get out without a scratch.'), pay: 300, ok: (S) => !S.hurt && !S.downs },
  quick: { n: (rooms) => Math.round((60 + rooms * 14) * 1.3 / 30) * 30, text: (n) => `Be done in under ${clock(n)}.`, pay: 200, ok: (S, n) => S.time <= n }, sharp: { text: () => 'Two of every three shots must hit.', pay: 200, ok: (S) => S.shots === 0 || S.hits / S.shots >= 2 / 3 }, few: { n: () => 15, text: (n) => `Fire no more than ${n} shots yourself.`, pay: 200, ok: (S, n) => S.shots <= n },
};
// Tonight's job. The same house always comes with the same job.
export function job(seed, rank) { const r = rng(seed * 104729 + 11), M = ['normal', 'normal', ...(rank > 1 ? ['asleep'] : []), ...(rank > 2 ? ['dark'] : []), ...(rank > 3 ? ['awake'] : [])], a = r(), b = r(); return { mood: M[Math.floor(a * M.length)], order: Object.keys(ORDERS)[Math.floor(b * 6)] }; }
export const orderText = (k, rooms, team) => { const o = ORDERS[k]; return o.text(o.n?.(rooms), team); }, orderDone = (k, S) => ORDERS[k].ok(S, ORDERS[k].n?.(S.rooms));
// Small places first; later any kind, or the kind you asked for. last: where you have just been, so that the next one is somewhere else.
export function nextSeed(rank, wish = 'any', last = '', rand = Math.random) { const small = rank < 3 && wish === 'any', all = pool(wish, small), L = all.filter((k) => k !== last), P = L.length ? L : all, k = P[Math.floor(rand() * P.length)], at = KINDS.indexOf(k) * 100000; for (let i = 0; i < 400; i++) { const s = 1 + Math.floor(rand() * 99998); if (k !== 'town' || !small || floorsOf(s) === 2) return at + s; } return at + 1; }
// Nobody knows how many there are, before or during a raid.
export const known = (floors, big, place) => `Armed men inside, nobody knows how many. ${floors > 2 || big ? 'Two or three' : 'One or two'} people ${place === 'hotel' ? 'are staying' : 'live'} there who have nothing to do with it.`;
export const PRIZE = { S: 300, A: 150, B: 50 };
// What a raid adds to your career. twice: the house was already cleared once.
export function earn(res, o) { const L = [['Raid', res.total]]; if (o.won) { if (PRIZE[res.grade]) L.push([`Rating ${res.grade}`, PRIZE[res.grade]]); if (o.order && o.done) L.push(['Extra order', ORDERS[o.order].pay]); } let sum = L.reduce((a, q) => a + q[1], 0); if (o.twice) { L.push(['Same place again', -Math.round(sum / 2)]); sum = L.reduce((a, q) => a + q[1], 0); } return { list: L, sum }; }
