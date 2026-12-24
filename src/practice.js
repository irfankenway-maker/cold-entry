// The shooting house as the menus see it: which course is picked, your own best times and your medals. Nothing here draws or saves.
import { COURSES, MEDALS, seedOf, goldOf, course } from './house/drill.js';
export { COURSES, MEDALS, course };
const LAST = COURSES.length - 1; // the course that is new every time
export const at = (p) => Math.max(0, Math.min(LAST, p.course | 0)), fresh = (p) => at(p) === LAST;
// The number of the building. A new one is only drawn when you ask for it, so you can try the same one again.
export function seedFor(p, rand = Math.random) { const c = at(p); if (c < LAST) return seedOf(c); p.num ||= 1 + Math.floor(rand() * 998); return seedOf(c, p.num); }
export const another = (p) => { p.num = 0; }, step = (p) => { p.course = Math.min(LAST, at(p) + 1); p.num = 0; };
const worth = (m) => (m ? MEDALS.length - MEDALS.findIndex(([k]) => k === m) : 0);
export const best = (p, i) => p.times?.[COURSES[i].id] || null;
// Puts a run in the book. What comes back says what is new. A course that changes keeps its best medal, not a time.
export function log(p, q) {
  const c = COURSES[at(p)].id, B = ((p.times ||= {})[c] ||= { n: 0, t: 0, medal: null }), new_ = c === COURSES[LAST].id, old = B.t, was = B.medal; B.n++; if (new_ && B.num !== p.num) { B.num = p.num; B.t = 0; } const last = B.t, top = !last || q.total < last; if (top) B.t = q.total; if (worth(q.medal) > worth(was)) B.medal = q.medal;
  return { first: B.n === 1, best: top && last > 0, up: top && last > 0 ? last - q.total : 0, old: last, medal: worth(q.medal) > worth(was) ? q.medal : null, tries: B.n, before: old };
}
// How many medals there are on the wall, counted as a gold one 3, a silver one 2, a bronze one 1.
export const count = (p) => COURSES.reduce((a, c, i) => a + worth(best(p, i)?.medal), 0), ALL = COURSES.length * MEDALS.length;
export const secs = (t) => (t >= 60 ? `${Math.floor(t / 60)}:${(Math.floor((t % 60) * 10) / 10).toFixed(1).padStart(4, '0')}` : (Math.floor(t * 10 + 1e-6) / 10).toFixed(1));
export const bars = (gold) => MEDALS.map(([k, n, x]) => [k, n, gold * x]);
// The medal as a picture: a ribbon and a disc. Without a medal there is only the place for it.
export const medal = (m, sign = '') => `<svg class="medal ${m || 'none'}" viewBox="0 0 48 64" aria-hidden="true"><path class="rib" d="M11 2h11l7 22H19zM37 2H26l-7 22h10z"/><circle class="disc" cx="24" cy="41" r="17"/><circle class="in" cx="24" cy="41" r="12.500"/>${sign ? `<text x="24" y="47">${sign}</text>` : ''}</svg>`;
export { goldOf };
