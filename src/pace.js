// The frame limit, and what the game reads from the clock. No drawing, tested in node.
export const LIMITS = [30, 45, 60, 90, 120];
// The rate of a real screen or limiter that r stands for (121 is 120), 0 when there is none: a slow moment is no screen.
const N = 48, HEAR = 16, TRY = 74, near = (r) => { const k = [30, 36, 40, 45, 48, 50, 60, 72, 75, 80, 90, 100, 120, 144, 165, 180, 240].reduce((a, b) => (Math.abs(r / b - 1) < Math.abs(r / a - 1) ? b : a)); return Math.abs(r / k - 1) < 0.045 ? k : 0; }, at = (L, k) => L[Math.min(L.length - 1, Math.floor(L.length * k))];
// Which of the screen's refreshes should be drawn. Always every one, every second one, every third one and so on: a picture that stands for one refresh and the next
// for two looks like stutter, however many there are. So 60 on a 90 Hz screen is an even 45. Never below 28 a second: 30 on a 45 Hz screen is 45, not 22.
export const evenly = (hz, limit) => { const r = hz / limit, n = r < 1.2 ? 1 : Math.ceil(r - 0.08); return n > 1 && hz / n < 28 ? n - 1 : n; };
export class Pace {
  // out: whether something outside the game can hold pictures back at all. Phones have no such limiter, only pictures that take long, and those must not be taken for one.
  constructor({ out = true } = {}) { this.out = out; this.best = 1e9; this.skip = this.tries = this.ebb = 0; this.two = 0; this.rest = 10e3; this.tick = 0; this.rate = 0; this.prev = 0; this.last = -1e9; this.n = 1; this.mean = 0; this.owed = 0; this.panel = 0; this.lim = 0; this.dry = 0; this.busy = this.half = 0; this.few = []; this.ask(); }
  // hz: what the screen itself really does, when somebody can tell (the Steam Deck's window can). lim: the number on the limiter; it may be an old one, so a new number only means: look again. The browser there goes on believing in 90 after the Deck's limiter has turned the screen down to 60.
  told(hz, lim = 0) { if (hz === this.panel && lim === this.lim) return; this.panel = hz > 20 && hz < 400 ? hz : 0; this.lim = lim; this.ask(); }
  // Look again how the screen beats, and whether something outside the game holds the pictures back.
  ask() { this.hear = HEAR; this.try = TRY; this.calm = 3e3; this.peek = this.look = this.miss = 0; this.cap = this.next = this.prev = this.again = 0; this.gaps = []; this.full = []; }
  // How many pictures a second there are places for.
  get real() { const b = this.tick ? 1000 / this.tick : 0, r = Math.min(this.panel || 1e3, this.cap || 1e3); return r < b * 0.97 ? r : b; }
  // The refreshes of the last moment: their usual gap, and how many really arrive.
  heard() { const q = this.gaps.slice().sort((a, b) => a - b), m = q.reduce((a, b) => a + b, 0) / q.length; this.gaps = []; return [at(q, 0.3), 1000 / m]; }
  // Fewer pictures come through than the screen and the game could show: a limiter outside. L: how many came through in the first and in the second half of a look, busy: ms the game itself needs for one.
  // A page that is busy for a second looks much the same, so: where the Deck tells its limit only that number counts; elsewhere it must be a rate that limiters have, both halves must agree, the game itself must have been quick, and it looks again later.
  // sure: the graphics chip tells its time. Without it a rate well above the game's own limit is not believed; one near or below it does no harm, since the game would not draw more anyway.
  outside(L, busy, limit = 60, sure = true) { const [p, q] = L, k = near((p + q) / 2); if (!this.out || !k) return 0; if (!(p > 9 && q > 9) || Math.abs(p / q - 1) > 0.04) return 0; if (this.panel) return this.lim > 9 && this.lim < this.panel * 0.97 && Math.abs(q / this.lim - 1) < 0.04 ? this.lim : 0; return q < 1000 / Math.max(this.tick * 1.075, busy * 1.06) && Math.abs(q / k - 1) < 0.03 && (sure || k < limit * 1.04) ? k : 0; }
  drain() { this.ebb = 13; } // the row of waiting pictures empties while the next few pictures come a little slower, so nobody sees a jump
  // t: time of this refresh, in ms. busy: ms the game itself needs for one, on the processor or the graphics chip. True when a new picture is wanted.
  // late: ms between that time and now. Chrome dates a refresh that was held back to its last beat, so the gaps read 11, 22, 11, 22 when one really comes every 16.7: only late shows that the row is full. work: ms the processor needed for the last picture.
  // Something outside (the Deck's limiter) can only be noticed while every refresh is drawn: leave some out and it has nothing to hold back. A game that then drew every second of 90 believed ones
  // gave 45 pictures to a screen doing 60, which is as uneven as it gets. So it listens for a moment, then draws every refresh for a moment, and looks how many come through.
  wants(t, limit, { draws = true, busy = 0, sure = true, late = 0, work = 0 } = {}) {
    if (!draws) { this.prev = this.came = 0; this.gaps = []; this.full = []; this.next = 0; if (t - this.last < 1000 / limit - 3) return false; this.last = t; return true; }
    const gap = this.prev ? t - this.prev : 0, yes = () => { this.last = t; return true; }; this.prev = t; if (gap > 2 && gap < 100) this.gaps.push(gap); const wait = this.came ? t + late - this.came : gap; this.came = t + late;
    if (this.hear > 0) { if (--this.hear === 0) { this.tick = this.heard()[0] || 1000 / 60; this.best = Math.min(this.best, this.tick); this.mean = this.tick / 1000; if (!this.out) { this.try = 0; this.again = 1e12; } if (!this.try) { this.mean = evenly(this.real, limit) / this.real; if (this.real < 990 / this.tick) this.drain(); } } return this.hear & 1 && gap < 40 ? false : yes(); }
    if (this.try > 0) {
      if (--this.try === TRY - 14) { this.gaps = []; this.busy = 0; } else if (this.try === (TRY - 14) >> 1) this.half = this.heard()[1]; if (this.try < TRY - 14) this.busy = Math.max(this.busy, Math.min(busy, 200));
      if (this.try === 0) { const got = this.heard()[1], old = this.cap, c = this.outside([this.half, got], this.busy, limit, sure); this.rate = got; if (old && !c && !this.miss) { this.miss = 1; this.again = t + 3e3; } /* a limiter does not vanish because of one busy moment: look twice */ else { this.miss = 0; if (c && c === old) this.calm = 240e3; this.cap = c; this.again = (c && !this.panel) || (!c && got < 930 / this.tick) ? t + this.calm : 1e12; this.calm = Math.min(this.calm * 2.6, 240e3); } this.peek = this.tick > this.best * 1.15 ? t + 700 : 0; this.look = 2500; this.tries = 0; this.mean = Math.max(evenly(this.real, limit) / this.real, 0.8 / got); if (this.real < 990 / this.tick) this.drain(); } return yes();
    }
    const ms = this.tick, real = this.real, own = Math.abs((real * ms) / 1000 - 1) < 0.03; this.n = evenly(real, limit); if (t < this.two && this.n === 1) { if (busy && busy < ms * 0.75 && sure) this.two = 0; else this.n = 2; }
    if (this.gaps.length >= N) { const [q, got] = this.heard(); this.rate = got; if (!this.out && sure && busy && busy < this.best * 0.7 && near(1000 / q) && got * q > 980) this.best = q; /* a phone that saves power: quick enough, and still slower refreshes */ if (this.n === 1 && own && (this.panel || !this.out) && ms < 10.6 && got * ms < 900 && got * ms > 480) { this.two = t + this.rest; this.rest = Math.min(this.rest * 2, 240e3); } /* a quick screen, and pictures that need a little more than one refresh: one, two, one, two. An even half for a while is nicer */ if (q < ms * 0.9 || (q > ms * 1.15 && (this.n > 1 || !own))) { this.tick = q; this.best = Math.min(this.best, q); this.peek = t + 700; this.look = 2500; this.tries = 0; if (this.out && !this.panel && !this.cap && q < ms * 0.75) { this.try = TRY; this.peek = 0; } /* the first look was a slow moment: look for a limiter again */ return yes(); } }
    if (t > this.again && (!this.panel || (this.lim > 9 && this.lim < this.panel * 0.97)) && (this.cap || this.n > 1 || this.rate * ms < 930)) { this.try = TRY; this.gaps = []; return yes(); } // was it really a limiter, or only a busy moment?
    // A busy moment can fill the row of waiting pictures. Then refreshes only come when the screen takes one, so its beat looks like the browser's own, and every picture waits three refreshes for the rest of the raid. Leave one picture out now and then: when the next refresh comes sooner than it should, there was a row.
    if (this.out && own && this.n === 1) {
      if (this.skip) { this.skip--; if (gap > 2 && gap < ms * 0.85) { const r = near(1000 / ms); this.skip = 0; if (this.panel ? this.lim > 9 && Math.abs(r / this.lim - 1) < 0.04 : true) this.cap = r; this.gaps = []; this.next = 0; this.hear = HEAR; /* every second refresh for a moment: the row empties, and the browser's own beat shows */ this.again = this.panel ? 1e12 : t + this.calm; return false; } if (!this.skip && ++this.tries > 2) this.best = ms; }
      else if (this.peek && t > this.peek && work < this.best * 0.9) { const G = this.gaps.slice(-10); this.peek = ms > this.best * 1.15 || !this.tries ? t + (this.look *= 3) : 0; if (G.length > 9 && G.every((x) => x > ms * 0.9 && x < ms * 1.1)) { this.skip = 3; return false; } this.peek = t + 700; }
    }
    if (own) return this.n > 1 && t - this.last < (this.n - 0.4) * ms ? false : yes();
    // The screen shows fewer than the browser believes: pictures at the screen's own beat, each on the nearest refresh. So the row of finished pictures that wait for the screen stays short; a long row is what makes the controls feel late.
    const P = (1000 / real) * this.n * (this.ebb > 0 ? 1.2 : 1); if (!this.next || t - this.next > P * 1.5) this.next = t; if (t < this.next - ms / 2) return false;
    if (wait > work * 1.15 && wait < ms * 4 && (wait > ms * 1.3 || (wait > this.best * 1.3 && Math.abs((wait * real) / 1000 - 1) < 0.08))) this.full.push(t); this.full = this.full.filter((x) => t - x < 400); if (this.full.length > 5 && this.ebb <= 0 && t - this.dry > 4000) { this.full = []; this.dry = t; this.drain(); } // refreshes come late again and again though the game itself is quick: the row is full, so let it empty
    this.next += P; this.ebb--; return yes();
  }
  // How long a picture may take to be made, in seconds. Judged by the quickest beat this screen has shown, never by the one it has now: a device that is a little too slow makes refreshes late, and taken for a slower screen it would stay slow at full sharpness.
  want(limit) { const r = Math.min(this.panel || 1e3, this.cap || 1e3, 1000 / this.best || 1e3); return this.best < 1e8 ? Math.max(1 / limit, evenly(r, limit) / r) : 1 / limit; }
  // The clock reports 11, 22, 11, 22 ms while the pictures reach the eye evenly: whoever moves by those numbers jerks. This gives even steps that add up to the same time; a real hitch is passed on as it is.
  even(real) {
    const F = evenly(this.real, 60) / (this.real || 60); if (this.mean > F * 1.8 && real < this.mean * 0.55) { this.mean = Math.max(real, F); this.owed = 0; this.few = []; } // quick again after slow pictures: at once, or the world races for a moment
    const R = this.few; R.push(real); if (R.length > 4) R.shift(); if (this.mean && R.length === 4 && (R.every((x) => x < this.mean * 0.86) || R.every((x) => x > this.mean * 1.16))) { this.mean = Math.min(0.1, (R[0] + R[1] + R[2] + R[3]) / 4); this.owed = 0; } // another beat: follow at once, or the game would race or crawl
    if (!this.mean || real > this.mean * 2.6 || real > 0.1) { if (!this.mean || (this.odd = (this.odd || 0) + 1) > 2) this.mean = Math.min(real, 0.1); this.owed = 0; return real; } this.odd = 0;
    this.mean += (real - this.mean) * 0.04; this.owed += real - this.mean; const k = Math.max(-this.mean * 0.15, Math.min(this.mean * 0.15, this.owed * 0.06)); this.owed -= k; return this.mean + k;
  }
  // For Sharp: the browser's beat when it is not the screen's.
  get loose() { return this.tick && Math.abs((this.real * this.tick) / 1000 - 1) > 0.03 ? this.tick / 1000 : 0; }
  get hz() { return near(this.real) || (this.panel ? Math.round(this.real) : 0); } // 0: not a screen's rate, so nobody should call it one
  // What a limit really gives on this screen.
  gives(limit) { return this.hz ? Math.min(this.hz, Math.round(this.hz / evenly(this.hz, limit))) : limit; }
}
// How sharp the picture may be. Fewer lines only when the graphics chip is what makes pictures late.
// Pictures also come late when the Deck's limiter or the phone holds them back, and then fewer lines cost sharpness and win nothing.
export class Sharp {
  constructor() { this.reset(); }
  reset() { this.slow = this.fine = 0; this.cap = 0; this.trial = null; this.ceil = 1e9; this.until = 0; this.fails = 0; }
  // gaps: seconds between the pictures of the last moment; chip: ms the graphics chip needs for one, 0 when the device doesn't tell. Gives the new number of lines.
  look({ gaps, chip, want, px, min, top, now, step = 20, tick = 0 }) { // tick: seconds between two refreshes the browser counts, when the screen itself shows fewer: then 11, 22, 11, 22 ms is an even 60
    const g = gaps.slice().sort((a, b) => a - b), mid = at(g, 0.5), hi = at(g, 0.85), mean = g.reduce((a, b) => a + b, 0) / g.length, to = (n) => Math.max(min, Math.min(top, Math.round(n / step) * step)); this.mid = mean;
    if (this.cap && mean < this.cap * 0.88) this.cap = 0; const W = Math.max(want, this.cap), late = mean > W * 1.1 || mid > Math.max(W * 1.13, W + tick * 0.6) || hi > Math.max(W * 1.6, W + tick * 1.1) || chip > want * 970;
    if (this.trial) { const T = this.trial; if (T.skip) { T.skip--; return px; } this.trial = null; if (mean > T.mean * 0.94) { const n = to(T.px * 0.7); if (!T.twice && n < px) { this.trial = { ...T, skip: 1, twice: true }; return n; } this.cap = mean; this.slow = this.fine = 0; return T.px; } } // fewer lines did not help: a small cut can change nothing on whole refreshes, so one bigger try. If that is no use either they come back, and this is as fast as it gets here
    const heavy = chip ? chip > want * 850 : late; if (late && heavy) { this.slow++; this.fine = 0; } else if (!late || chip < want * 600) { this.fine++; this.slow = 0; } else this.slow = 0;
    if (this.slow >= 2 && px > min) { this.slow = 0; const n = to(px * (chip && mean > want * 1.6 ? 0.72 : 0.86)); if (n === px) return px; this.ceil = px; this.fails++; this.until = now + Math.min(6e5, 45e3 * 2 ** this.fails); if (!chip) this.trial = { px, mean, skip: 1 }; return n; }
    if (this.fine >= 8 && px < top) { this.fine = 0; const n = to(px * 1.12); if ((!chip || chip * (n / px) ** 2 < want * 800) && (n < this.ceil || now > this.until)) return n; }
    return px;
  }
}
