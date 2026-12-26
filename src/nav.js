// Moving through a menu with a controller, the part without any page: which way is held and how often it counts, and which button lies that way. Tested in tests/nav.test.js.
// Holding a direction goes on by itself: a pause first, then quick, then quicker.
export const WAIT = 340, STEP = 105, FAST = 62;
export class Steer {
  constructor() { this.x = this.y = 0; this.t = 0; this.n = 0; }
  // d: the d-pad as {x, y}, its last press as {x, y}; s: the stick as {x, y}, 0 where it is not pushed far enough. Gives null, or {x, y, fresh}.
  read(d, hit, s, now) {
    let x = d.x, y = d.y; if (!x && !y) { x = s.x; y = s.y; if (x && y) { const side = this.x && !this.y ? 0.15 : this.y && !this.x ? -0.15 : 0; Math.abs(x) + side >= Math.abs(y) ? (y = 0) : (x = 0); } } else if (x && y) { if (hit.y && !hit.x) x = 0; else if (hit.x) y = 0; else if (this.y) x = 0; else y = 0; }
    x = Math.sign(x); y = Math.sign(y); if (!x && !y) { this.x = this.y = 0; return null; }
    if (x !== this.x || y !== this.y) { this.x = x; this.y = y; this.t = now + WAIT; this.n = this.f = 0; return { x, y, fresh: true }; }
    this.f++; if (now < this.t || this.f < 7) return null; /* a short press while pictures come slowly is still one press */ this.n++; this.t = now + (this.n > 5 ? FAST : STEP); return { x, y, fresh: false, n: this.n };
  }
}
const mid = (q) => (q.top + q.bottom) / 2, off = (q, X) => Math.max(0, q.left - X, X - q.right), gapY = (a, q) => Math.max(0, q.top - a.bottom, a.top - q.bottom);
// L: what can be reached, each {q: its box, in: the part of the page it is in, of: the choice it belongs to, on: chosen, main: the button that goes on, hid: a list has it scrolled out of sight}. a is where you are, X the column you came down in, was(part) where you last were in another part, reach how much higher or lower that part may begin.
export function next(L, a, x, y, X = (a.q.left + a.q.right) / 2, was = () => null, reach = 1e9) {
  const A = L; L = A.filter((e) => !e.hid || e === a);
  if (x) {
    const ahead = (e) => (x > 0 ? e.q.left - a.q.right : a.q.left - e.q.right) > -6 && e !== a, side = L.filter((e) => e.in === a.in && ahead(e) && Math.min(e.q.bottom, a.q.bottom) - Math.max(e.q.top, a.q.top) > 0.35 * Math.min(e.q.bottom - e.q.top, a.q.bottom - a.q.top)), far = (e) => (x > 0 ? e.q.left - a.q.right : a.q.left - e.q.right);
    if (side.length) return side.reduce((b, e) => (far(e) < far(b) ? e : b)); const other = L.filter((e) => e.in !== a.in && ahead(e)); if (!other.length) return null; const p = other.reduce((b, e) => (far(e) < far(b) ? e : b)).in, back = was(p); if (back && other.includes(back)) return back; const to = other.filter((e) => e.in === p).reduce((b, e) => (gapY(a.q, e.q) * 4 + far(e) < gapY(a.q, b.q) * 4 + far(b) ? e : b)); return gapY(a.q, to.q) <= reach ? to : null;
  }
  const gap = (e) => (y > 0 ? e.q.top - a.q.bottom : a.q.top - e.q.bottom), all = L.filter((e) => e.in === a.in && e !== a && gap(e) > -6); if (!all.length) return null; const near = all.reduce((b, e) => (gap(e) < gap(b) ? e : b)), row = all.filter((e) => Math.abs(mid(e.q) - mid(near.q)) < Math.max(near.q.bottom - near.q.top, e.q.bottom - e.q.top) * 0.5);
  const go = row.find((e) => e.main); if (go) return go; const to = row.reduce((b, e) => (off(e.q, X) < off(b.q, X) || (off(e.q, X) === off(b.q, X) && Math.abs(e.q.left + e.q.right - 2 * X) < Math.abs(b.q.left + b.q.right - 2 * X)) ? e : b));
  // Coming into a choice from outside you land on what is chosen there, not on whatever happens to be above it.
  return (to.of && to.of !== a.of && A.find((e) => e.of === to.of && e.on)) || to;
}
