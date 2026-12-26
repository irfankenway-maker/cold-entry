// The shooting range and the shooting house as the menus see them: which of the two, which series or course is picked, your own best times and your medals. Nothing here draws or saves.
import { COURSES, MEDALS, seedOf, goldOf, medalOf, limit, course } from './house/drill.js'; import { SERIES, HALL, marks } from './house/hall.js';
export { COURSES, SERIES, MEDALS, course, marks };
const LAST = COURSES.length - 1; // the course that is new every time
// p.hall: at the range (series) or in the shooting house (courses).
export const LIST = (p) => (p.hall ? SERIES : COURSES), at = (p) => Math.max(0, Math.min(LIST(p).length - 1, (p.hall ? p.series : p.course) | 0)), fresh = (p) => !p.hall && at(p) === LAST, set = (p, i) => { if (p.hall) p.series = i; else p.course = i; }, now = (p) => LIST(p)[at(p)];
// The number of the building. A new one is only drawn when you ask for it, so you can try the same one again.
export function seedFor(p, rand = Math.random) { if (p.hall) return HALL + 1; const c = at(p); if (c < LAST) return seedOf(c); p.num ||= 1 + Math.floor(rand() * 998); return seedOf(c, p.num); }
export const another = (p) => { p.num = 0; }, step = (p) => { set(p, Math.min(LIST(p).length - 1, at(p) + 1)); p.num = 0; };
const worth = (m) => (m ? MEDALS.length - MEDALS.findIndex(([k]) => k === m) : 0);
export const best = (p, i) => p.times?.[LIST(p)[i].id] || null;
// Puts a run in the book. What comes back says what is new. A course that changes keeps its best medal, not a time.
export function log(p, q) {
  const c = now(p).id, B = ((p.times ||= {})[c] ||= { n: 0, t: 0, medal: null }), new_ = c === COURSES[LAST].id, more = !!q.more, old = B.t, was = B.medal; B.n++; if (new_ && B.num !== p.num) { B.num = p.num; B.t = 0; } const last = B.t, top = !last || (more ? q.total > last : q.total < last); if (top) B.t = q.total; if (worth(q.medal) > worth(was)) B.medal = q.medal;
  return { first: B.n === 1, best: top && last > 0, up: top && last > 0 ? Math.abs(last - q.total) : 0, old: last, medal: worth(q.medal) > worth(was) ? q.medal : null, tries: B.n, before: old };
}
// How many courses have a medal on the wall.
export const count = (p) => LIST(p).filter((c, i) => best(p, i)?.medal).length;
export const secs = (t) => { const n = Math.floor(t * 10 + 1e-6), m = Math.floor(n / 600), s = ((n - m * 600) / 10).toFixed(1); return m ? `${m}:${s.padStart(4, '0')}` : s; };
// A result in words: seconds, or points in the long minute.
export const val = (c, t) => (c?.more ? String(Math.round(t)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : secs(t));
export const bars = (gold) => MEDALS.map(([k, n, x]) => [k, n, limit(gold, x)]);
// The medal as a picture: a ribbon and a disc. Without a medal there is only the place for it.
export const medal = (m, sign = '') => `<svg class="medal ${m || 'none'}" viewBox="0 0 48 64" aria-hidden="true"><path class="rib" d="M11 2h11l7 22H19zM37 2H26l-7 22h10z"/><circle class="disc" cx="24" cy="41" r="17"/><circle class="in" cx="24" cy="41" r="12.500"/>${sign ? `<text x="24" y="47">${sign}</text>` : ''}</svg>`;
export { goldOf, medalOf };
