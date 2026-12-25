// The raid of the day: one house a day, the same for everybody who has the same date, and only your own results to beat. Nothing here is online, draws or saves.
import { rng } from './rng.js';
import { KINDS, PLACES, placeOf } from './house/places.js';
import { MAIN, SIDE, SLOTS, ARMS, KIT, paints } from './sim/guns.js';
import { MOODS } from './career.js'; import { goalOf, pickTale } from './stories.js'; import { SKIES } from './house/weather.js';
const pad = (n) => String(n).padStart(2, '0'), DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const keyFor = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // the date where you are
export const numberFor = (key) => Math.round(Date.UTC(...key.split('-').map((v, i) => +v - (i === 1))) / 864e5), keyAt = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
export const dateOf = (key) => { const d = new Date(numberFor(key) * 864e5); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
// Everything comes round once before anything comes again: a bag of cards that is shuffled anew when it is empty.
const deal = (n, L, salt) => { const at = Math.floor(n / L.length), bag = (i) => rng(i * 7919 + salt).shuffle([...L]), B = bag(at), old = bag(at - 1); if (B.length > 1 && B[0] === old[old.length - 1]) [B[0], B[1]] = [B[1], B[0]]; return B[((n % L.length) + L.length) % L.length]; };
const LARGE = KINDS.filter((k) => PLACES[k].group === 'large'), SMALL = KINDS.filter((k) => !['large', 'range'].includes(PLACES[k].group));
// What waits on a day. At the weekend there is a large building.
export function planDay(key) {
  const n = numberFor(key), r = rng(n * 48271 + 5), w = (n + 4) % 7, big = w === 0 || w === 6, k = deal(big ? Math.floor(n / 7) * 2 + (w === 0) : n, big ? LARGE : SMALL, big ? 3 : 1), seed = KINDS.indexOf(k) * 1e5 + 1 + Math.floor(r() * 99998);
  const mission = deal(n, ['clear', 'rescue', 'capture', 'bomb'], 11), mood0 = r.pick(['normal', 'normal', 'asleep', 'dark', 'awake']), luck = r(), time = deal(n, ['night', 'night', 'night', 'day', 'day'], 47), sky = r.pick(['clear', 'clear', 'rain', 'storm', 'fog']), kit = KIT(), mood = mood0 === 'asleep' && time === 'day' ? 'normal' : mood0; void luck; // nobody sleeps by day
  kit.main = deal(n, MAIN, 23); kit.side = deal(n, SIDE, 29); kit.vest = r.pick(['none', 'light', 'heavy']); kit.pouch = r.pick(['none', 'flash', 'mag', 'charge']);
  for (const g of [kit.main, kit.side]) for (const s of [...Object.keys(SLOTS), 'paint']) { const L = s === 'paint' ? paints(g) : ARMS[g].on[s]; if (L?.length) kit.fit[g][s] = r.pick(L); }
  const salts = [1, 2, 3, 4].map(() => 1 + Math.floor(r() * 1e6)), tale = pickTale([], r, mission); return { key, n, seed, kind: k, mission, mood, time, sky, kit, salts, tale, big };
}
// Is it another day than the one you were playing? Then the new raid takes the place of the old one. The results stay.
export function today(p, key = keyFor()) { if (p.day === key && p.seed) { p.mission = goalOf(p.tale?.k ?? 0); return false; } /* a day opened before an update keeps its story, and the story says what there is to do */ const D = planDay(key); Object.assign(p, { day: key, seed: D.seed, mission: D.mission, mood: D.mood, time: D.time, sky: D.sky, way: 'front', kit: D.kit, tale: D.tale, salts: D.salts, men: 0, job: null, done: 0, place: 'any' }); p.days ||= {}; return true; }
// Days won one after the other, up to today. A day that is not over yet does not break the row.
export function row(days, key) { let n = numberFor(key), c = 0; if (!days[key]?.won) n--; while (days[keyAt(n)]?.won) { c++; n--; } return c; }
export const PAY = (c) => 300 + 50 * Math.min(6, Math.max(0, c - 1));
// A raid that is started is a try, also when you walk away from it.
export function begin(p, key) { p.days ||= {}; const D = (p.days[key] ||= { n: 0, won: 0, total: 0, grade: '', level: '', t1: 0, g1: '' }); D.n++; }
const GRADES = 'FDCBAS';
// Puts a result in the book. The strip keeps your best grade, the points say at which level. What comes back says what is new: the first win of the day, your best of the day, how many days in a row.
export function book(p, key, { won, total, grade, level }) {
  if (!p.days?.[key]) begin(p, key); const D = p.days[key], first = won && !D.won, old = D.total; if (D.n === 1) { D.t1 = won ? total : 0; D.g1 = won ? grade : ''; } const best = won && total > old; if (best) Object.assign(D, { total, level }); if (won) { D.won = 1; if (GRADES.indexOf(grade) > GRADES.indexOf(D.grade || 'x')) D.grade = grade; }
  const L = Object.keys(p.days).sort(); while (L.length > 400) delete p.days[L.shift()]; const c = row(p.days, key); p.row = Math.max(p.row || 0, c); return { first, best: best && old > 0, key, up: best && old > 0 ? total - old : 0, tries: D.n, row: c, pay: first ? PAY(c) : 0 };
}
export const last = (days, key, many = 7) => Array.from({ length: many }, (_, i) => { const n = numberFor(key) - many + 1 + i, k = keyAt(n), D = days[k]; return { key: k, day: DAYS[(n + 4) % 7].slice(0, 2), n: D?.n || 0, won: !!D?.won, grade: D?.won ? D.grade : '', now: k === key, before: k < (Object.keys(days).sort()[0] || key) }; });
export const until = (d = new Date()) => { const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), m = Math.max(1, Math.ceil((e - d) / 6e4)); return m >= 60 ? `${Math.round(m / 60)} h` : `${m} min`; };
// What waits tomorrow, for whoever has won today.
export const next = (p, key) => { const k = keyAt(numberFor(key) + 1); return { big: planDay(k).big, pay: PAY(row(p.days, key) + 1) }; };
const JOBS = { clear: 'Clear the place', rescue: 'Free the hostage', capture: 'Take the wanted man alive', bomb: 'Stop the bomb' };
export const lineOf = (p, short) => `${JOBS[p.mission] || JOBS.clear}${short ? ', ' : `. ${PLACES[placeOf(p.seed)].name}, `}${p.time === 'day' ? 'by day' : 'at night'}${p.sky === 'clear' ? '' : `, ${SKIES[p.sky].line}`}${p.mood === 'normal' ? '' : `. ${{ asleep: 'Most of them sleep', dark: 'The power is out', awake: 'They know you are coming' }[p.mood] || MOODS[p.mood].name}`}.`;
