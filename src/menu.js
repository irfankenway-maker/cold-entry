// Menus with a controller: where the choice goes, the frame that glides to it, pages that scroll along and pages that remember where you were. What lies which way is decided in nav.js.
import { pad, B, isDown } from './pad.js';
import { Steer, next } from './nav.js';
const $ = (s, r = document) => r.querySelector(s), now = () => performance.now(), CLIP = '.body, .guns, .opts, .cloths, .slots, .tale', calm = matchMedia('(prefers-reduced-motion: reduce)');
const PART = '.job, .kit, .col, .side, .pick, .see, #wear > header, #plan > header, #plan aside, #debrief > *', PICK = '.seg, .lv, .tabs, .ins, .two, .names, .mode, .guns, .opts, .slots, .courses, .wall, .cards', KEYS = ['data-a', 'data-foe', 'data-m', 'data-hall', 'data-crs', 'data-sh', 'data-job', 'data-grp', 'data-tab', 'data-slot', 'data-opt', 'data-pair', 'data-in', 'data-how', 'data-fl', 'data-case', 'data-solo', 'data-go', 'data-fv', 'data-lv', 'data-map', 'data-man', 'data-mo', 'data-d', 'data-camo', 'data-sv', 'data-do', 'data-v', 'data-k'];
const TURN = '.names [data-sh], #brief .tabs [data-grp], #wear [data-man], #file [data-case], #debrief [data-fl]'; // tabs: L1 and R1 turn them, and so does walking along them
const line = (e) => e.closest('#settings .seg[data-k], #binds .seg[data-k]'); // a setting is one thing: left and right change it at once
const seen = (e) => !!e?.isConnected && !!e.offsetParent;
// How to find a button again after its page was drawn anew.
function nameOf(e) { for (const k of KEYS) if (e.hasAttribute(k)) { const box = e.parentElement, of = ['data-k', 'data-f', 'data-s'].find((n) => box.hasAttribute(n)); return `${of ? `[${of}="${box.getAttribute(of)}"] > ` : ''}[${k}="${CSS.escape(e.getAttribute(k))}"]`; } return null; }
export class Menu {
  constructor(ui, root) { this.ui = ui; this.ring = document.createElement('div'); this.ring.id = 'here'; root.append(this.ring); this.steer = new Steer(); this.kept = {}; this.was = new Map(); this.slide = new Map(); this.p = null; this.follow = 0; this.jolt = this.push = null; this.frame = this.frame.bind(this); addEventListener('keydown', (e) => this.key(e)); }
  get page() { return document.getElementById(this.ui.top); }
  get awake() { return this.ui.dev === 'pad' && !['hud', 'film', 'cine', 'busy', 'load', 'thumbs'].includes(this.ui.top) && !!this.ui.top; }
  // Everything you can stand on. Of a setting only what is chosen, because left and right change it.
  list() { return [...this.page.querySelectorAll('button:not(:disabled):not([tabindex="-1"]), input')].filter((e) => { if (!e.offsetParent || e.tabIndex < 0) return false; const s = line(e); return !s || e.classList.contains('on') || (e === s.firstElementChild && !$('.on', s)); }); }
  // Where a page begins.
  start() { const P = this.page, L = this.list(), one = (s) => L.find((e) => e.matches(s)); return one('#debrief .body .on') || one('.main') || one(':is([data-map], [data-camo], [data-slot]).on') || L.find((e) => e.closest('.sheet.on, .jobs')) || one('.names .on') || (P && L.find((e) => !e.classList.contains('no'))) || null; }
  // Another page has come up. how: 1 deeper, -1 back, 0 something else.
  turn(from, how) {
    if (from === 'busy' ? false : from) this.keep(from); const t = this.ui.top, k = this.kept[t]; if (t === 'busy') this.asked = from === 'busy' ? this.asked : from; const again = how < 0 || (this.asked === t && t !== 'busy'), P = this.page; this.slide.clear(); this.was.clear();
    if (P && from !== t && from !== 'busy' && !['hud', 'end', 'cine', 'film', 'busy', 'thumbs'].includes(t)) { P.classList.remove('fwd', 'bwd'); void P.offsetWidth; P.classList.add(how < 0 ? 'bwd' : 'fwd'); }
    this.follow = now() + 300; this.p = this.name = null; this.ui.foc?.classList.remove('foc'); this.ui.foc = null; if (!this.awake) { this.dark(); return; }
    if (again && k) for (const [q, y] of k.tops) if (q.isConnected) q.scrollTop = y; if (t === 'maps') { const b = $('#maps .on'); if (b) this.reveal(b, true); } this.focus((again && k && this.find(k.name)) || this.start(), { jump: 1 }); if (t !== 'title') this.asked = null;
  }
  keep(id) { const P = document.getElementById(id), f = this.ui.foc; if (P) this.kept[id] = { name: f && P.contains(f) ? nameOf(f) : this.kept[id]?.name, tops: [...P.querySelectorAll('.body')].map((e) => [e, e.scrollTop]) }; }
  find(name) { const e = name && this.page?.querySelector(name); if (!e) return null; if (seen(e)) { const s = line(e); return s ? $('.on', s) || e : e; } return null; }
  focus(e, o = {}) {
    const u = this.ui; if (!e) return; if (u.foc !== e) { u.foc?.classList.remove('foc'); u.foc = e; } e.classList.add('foc'); this.name = nameOf(e); if (u.top === 'debrief') u.debrief.over(e); const q = e.getBoundingClientRect(); if (!o.col) this.X = (q.left + q.right) / 2; const part = e.closest(PART); if (part) this.was.set(part, e);
    this.round = (parseFloat(getComputedStyle(e).borderTopLeftRadius) || 4) + 5; this.reveal(e, o.jump); this.run();
  }
  // Scrolls so that the choice and a bit of what comes after it can be seen.
  reveal(e, jump) {
    for (let b = e.parentElement; b && b !== document.body; b = b.parentElement) {
      if (!b.matches(CLIP)) continue; const q = e.getBoundingClientRect(), a = b.getBoundingClientRect(); let to = null, key = 'scrollTop';
      if (b.scrollHeight > b.clientHeight + 1) { const m = Math.min((b.clientHeight - q.height) / 2, b.clientHeight * 0.2), at = b.scrollTop, y = at + q.top - a.top; to = y - m < at ? y - m : y + q.height + m > at + b.clientHeight ? y + q.height + m - b.clientHeight : at; to = Math.max(0, Math.min(b.scrollHeight - b.clientHeight, to)); }
      else if (b.scrollWidth > b.clientWidth + 1) { key = 'scrollLeft'; const m = Math.min((b.clientWidth - q.width) / 2, b.clientWidth * 0.2), at = b.scrollLeft, x = at + q.left - a.left; to = x - m < at ? x - m : x + q.width + m > at + b.clientWidth ? x + q.width + m - b.clientWidth : at; to = Math.max(0, Math.min(b.scrollWidth - b.clientWidth, to)); }
      if (to === null) continue; if (jump || calm.matches) { b[key] = to; this.slide.delete(b); } else if (Math.abs(to - b[key]) > 1) this.slide.set(b, { key, to, at: b[key] }); else this.slide.delete(b);
    }
  }
  dark() { this.ring.classList.remove('on'); this.p = null; }
  run() { if (this.going) return; this.going = true; this.last = 0; requestAnimationFrame(this.frame); }
  // The frame glides: the side that goes ahead is a little quicker than the one that comes after.
  frame(t) {
    const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 1 / 60; this.last = t; const f = this.ui.foc; if (!this.awake || !seen(f)) { this.going = false; this.dark(); return; } let busy = false;
    for (const [b, s] of this.slide) { s.at += (s.to - s.at) * (1 - Math.exp(-dt * 17)); if (Math.abs(s.to - s.at) < 0.6) { s.at = s.to; this.slide.delete(b); } b[s.key] = s.at; busy = true; }
    const g = this.goal(f); if (!g) this.ring.classList.remove('on'); else {
      const p = this.p; if (!p || calm.matches || now() < this.follow) { this.p = g; busy ||= now() < this.follow; } else for (let i = 0; i < 4; i++) { const d = g[i] - p[i], ahead = i < 2 ? d < 0 : d > 0; if (Math.abs(d) < 0.3) p[i] = g[i]; else { p[i] += d * (1 - Math.exp(-dt * (ahead ? 32 : 19))); busy = true; } }
      let x = 0, y = 0, in_ = 0; if (this.jolt) { const k = (this.jolt.t += dt) / 0.17; if (k < 1) { const s = Math.sin(k * Math.PI) * 5; x = this.jolt.x * s; y = this.jolt.y * s; busy = true; } else this.jolt = null; } if (this.push) { const k = (this.push.t += dt) / 0.18; if (k < 1) { in_ = Math.sin(k * Math.PI) * 3; busy = true; } else this.push = null; }
      const r = this.p, S = this.ring.style; S.transform = `translate3d(${(r[0] + x + in_).toFixed(2)}px, ${(r[1] + y + in_).toFixed(2)}px, 0)`; S.width = `${(r[2] - r[0] - 2 * in_).toFixed(2)}px`; S.height = `${(r[3] - r[1] - 2 * in_).toFixed(2)}px`; S.borderRadius = `${this.round}px`; this.ring.classList.add('on');
    }
    if (busy) requestAnimationFrame(this.frame); else this.going = false;
  }
  ride(x, y) { const p = this.p; if (p) { p[0] -= x; p[2] -= x; p[1] -= y; p[3] -= y; } }
  // The box round the choice, cut off where its list ends. While a list still scrolls it is where the choice will come to rest, so the frame waits there and the list runs up to it. Null when it was scrolled away.
  // Where a button will be once its list has stopped gliding: a quick press must not take the list for being somewhere else.
  rest(f) { let q = f.getBoundingClientRect(); for (const [b, s] of this.slide) if (b.contains(f)) { const d = s.to - b[s.key], v = s.key === 'scrollTop'; q = new DOMRect(q.left - (v ? 0 : d), q.top - (v ? d : 0), q.width, q.height); } return q; }
  goal(f) { const q = this.rest(f), g = [q.left - 5, q.top - 5, q.right + 5, q.bottom + 5]; for (let b = f.closest(CLIP); b; b = b.parentElement?.closest(CLIP)) { if (b.scrollHeight <= b.clientHeight + 1 && b.scrollWidth <= b.clientWidth + 1) continue; const a = b.getBoundingClientRect(), my = (q.top + q.bottom) / 2, mx = (q.left + q.right) / 2; if (my < a.top || my > a.bottom || mx < a.left - 1 || mx > a.right + 1) return null; g[1] = Math.max(g[1], a.top - 5); g[3] = Math.min(g[3], a.bottom + 5); g[0] = Math.max(g[0], a.left - 5); g[2] = Math.min(g[2], a.right + 5); } return g; }
  bump(x, y) { this.jolt = { x, y, t: 0 }; this.ui.tap('stop'); this.run(); }
  press(e) { this.push = { t: 0 }; this.run(); e.click(); /* some rows are written anew by the press, so the one that gives way is whoever stands there now */ const b = e.isConnected ? e : this.ui.foc; if (b) { b.classList.remove('tapped'); void b.offsetWidth; b.classList.add('tapped'); setTimeout(() => b.classList.remove('tapped'), 200); } if (this.ui.foc && !seen(this.ui.foc)) this.focus(this.find(this.name) || this.start()); }
  // With a keyboard: Page Up and Down, Home, End and the arrows scroll the page, Escape goes back.
  key(e) {
    const P = this.page, y = { ArrowUp: -0.16, ArrowDown: 0.16, PageUp: -0.85, PageDown: 0.85, Home: -1e4, End: 1e4 }[e.code]; if (!P || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || ['hud', 'film', 'cine', 'busy', 'load', 'thumbs', 'title', 'pause', 'end'].includes(this.ui.top)) return;
    if (e.code === 'Escape') { const b = P.querySelector('[data-a=back]'); if (!e.repeat && seen(b)) { e.preventDefault(); b.click(); } return; }
    const b = $('.body', P); if (!y || !b || b.scrollHeight <= b.clientHeight + 2 || e.target.matches?.('input, select, textarea')) return; e.preventDefault(); b.scrollTo({ top: b.scrollTop + y * b.clientHeight, behavior: e.repeat || calm.matches ? 'auto' : 'smooth' });
  }
  // Once a frame.
  step() {
    if (!this.awake) { if (this.p) this.dark(); return; } const u = this.ui, h = pad.hit, P = this.page; if (!seen(u.foc) || !P.contains(u.foc)) this.focus(this.find(this.name) || this.start()); if (!u.foc) return;
    if (!this.going && this.p) { const g = this.goal(u.foc); if (!g ? this.ring.classList.contains('on') : g.some((v, i) => Math.abs(v - this.p[i]) > 0.5) || !this.ring.classList.contains('on')) this.run(); }
    const s = pad.axes[3], t = now(), dt = Math.min(50, t - (this.at || t)), body = $('.body', P); this.at = t; if (Math.abs(s) > 0.25 && body && u.top !== 'debrief') { /* there it turns the model */ const y = body.scrollTop; body.scrollTop += s * dt * 1.1; this.slide.delete(body); if (body.contains(u.foc)) this.ride(0, body.scrollTop - y); }
    const ax = (i) => (isDown(16 + i) || isDown(17 + i) ? pad.axes[i ? 0 : 1] : 0), d = this.steer.read({ x: isDown(B.RIGHT) - isDown(B.LEFT), y: isDown(B.DOWN) - isDown(B.UP) }, { x: h[B.LEFT] || h[B.RIGHT], y: h[B.UP] || h[B.DOWN] }, { x: ax(2), y: ax(0) }, t);
    if (u.top === 'end' && h[B.Y] && seen($('.drill', P))) { this.press($('.drill', P)); return; }
    if (h[B.LB] || h[B.RB]) { this.tab(h[B.RB] ? 1 : -1); return; }
    { const e = h[B.MENU] && ['title', 'brief', 'plan'].includes(u.top) ? $('.main', P) : u.top === 'brief' && (h[B.X] || h[B.Y]) ? $(h[B.X] ? '[data-a=maps]' : '[data-a=other]:not([hidden]), [data-a=file]:not([hidden])', P) : null; if (seen(e)) { this.focus(e); this.press(e); return; } }
    if (h[B.A]) { if (this.lost(body)) this.catch(body, 1); else this.press(u.foc); } else if (d) this.go(d, dt, body); if (h[B.B] || (h[B.MENU] && u.top === 'pause')) { if (u.stack.length > 1 || u.top === 'pause') { if (u.top === 'brief') u.brief.left(); if (u.top === 'wear') u.wear.left(); if (u.top === 'file') { u.tone = 'back'; u.act('back'); u.tone = null; return; } u.tap('back'); u.back(); } }
  }
  // L1 and R1: the next tab, or the next kind of place.
  tab(s) {
    const u = this.ui, P = this.page; if (u.top === 'maps') { const G = [...P.querySelectorAll('.cards')], i = G.findIndex((g) => g.contains(u.foc) || g.previousElementSibling.contains(u.foc)), n = i < 0 ? (s > 0 ? 0 : -1) : i + s; if (n < 0 && i === 0) { this.focus($('.any', P)); u.tap('turn'); return; } if (!G[n]) { this.bump(0, s); return; } this.focus(G[n].querySelector('.on') || G[n].firstElementChild); u.tap('turn'); return; }
    const L = [...P.querySelectorAll(TURN)].filter(seen), i = L.findIndex((e) => e.classList.contains('on')); if (!L.length) return; const e = L[(i + s + L.length) % L.length], held = u.foc.matches(TURN); u.side = s; e.click(); u.side = 0; if (held) this.focus(e); else if (u.top === 'brief') this.focus(this.list().find((q) => q.matches('.guns .on, .slots .on')) || e); else if (!seen(u.foc) || u.foc.closest('.names, header, .see')) this.focus(this.start());
  }
  // Scrolled away with the right stick: the next press takes up what can be seen, and never presses what cannot.
  lost(body) { return !!body?.contains(this.ui.foc) && !this.goal(this.ui.foc); }
  catch(body, y) { const b = body.getBoundingClientRect(), V = this.list().filter((e) => { const q = e.getBoundingClientRect(); return body.contains(e) && q.top >= b.top - 1 && q.bottom <= b.bottom + 1; }); if (!V.length) return false; this.focus(y < 0 ? V[V.length - 1] : V[0]); this.ui.tap('move'); return true; }
  go(d, dt, body) {
    const u = this.ui, f = u.foc, { x, y } = d, bare = body && ![...body.querySelectorAll('button, input')].some(seen);
    if (y && bare && body.scrollHeight > body.clientHeight + 2 && (y > 0 ? body.scrollTop + body.clientHeight < body.scrollHeight - 2 : body.scrollTop > 2)) { const at = this.slide.get(body)?.to ?? body.scrollTop, to = Math.max(0, Math.min(body.scrollHeight - body.clientHeight, at + y * body.clientHeight * (d.fresh ? 0.4 : 0.16))); if (d.fresh) u.tap('move'); if (calm.matches) body.scrollTop = to; else { this.slide.set(body, { key: 'scrollTop', to, at: body.scrollTop }); this.run(); } return; }
    if (x && f.type === 'range') { const v = Math.round(Math.max(+f.min, Math.min(+f.max, +f.value + x * Math.max(+f.step, (f.max - f.min) / 20))) * 1000) / 1000; if (v === +f.value) { if (d.fresh) this.bump(x, 0); return; } u.setTo(f.dataset.k, v); u.tap('slide', (v - f.min) / (f.max - f.min)); return; }
    const s = x && line(f); if (s) { if (!d.fresh) return; const L = [...s.children], e = L[L.indexOf(f) + x]; if (!e) { this.bump(x, 0); return; } this.focus(e, { col: 1 }); e.click(); return; }
    if (x && f.matches(TURN)) { const L = [...this.page.querySelectorAll(TURN)], e = L[L.indexOf(f) + x]; if (e && seen(e)) { if (!d.fresh) return; u.side = x; e.click(); u.side = 0; this.focus(e); return; } }
    const L = this.list().map((e) => { const of = e.closest(PICK); return { e, q: this.rest(e), in: e.closest(PART), of: of?.matches('.cards') && !e.dataset.map ? null : of, on: e.classList.contains('on'), main: e.classList.contains('main') }; });
    { const own = f.closest(CLIP), boxes = new Map(); for (const i of L) { const c = i.e.closest(CLIP); if (!c || c === own || c.contains(f)) continue; if (!boxes.has(c)) boxes.set(c, c.getBoundingClientRect()); const b = boxes.get(c), my = (i.q.top + i.q.bottom) / 2, mx = (i.q.left + i.q.right) / 2; i.hid = my < b.top || my > b.bottom || mx < b.left || mx > b.right; } } let a = L.find((q) => q.e === f); if (!a) return;
    if (this.lost(body) && this.catch(body, y)) return;
    // Choose map: the wide choice at the end of a heading is only on the way for whoever comes along on that side.
    if (y && u.top === 'maps') for (const q of [...L]) if (q !== a && q.e.matches('.line:not(:first-child) .any') && (this.X < q.q.left || this.X > q.q.right)) L.splice(L.indexOf(q), 1);
    // Up and down stay in a list that scrolls as long as it goes on, also where it is hidden.
    const box = y && f.closest(CLIP), was = (p) => L.find((q) => q.e === this.was.get(p)), to = (box && next(L.filter((q) => box.contains(q.e)), a, x, y, this.X)) || next(box ? L.filter((q) => !box.contains(q.e) || q === a) : L, a, x, y, this.X, was, u.top === 'wear' ? 8 : innerHeight * 0.3) || (d.fresh && y && ['title', 'pause'].includes(u.top) ? this.wrap(L, a, y) : null); if (!to) { if (d.fresh) this.bump(x, y); return; } this.focus(to.e, { col: y }); u.tap('move', d.fresh ? 1 : 0.6);
  }
  // Short lists go round.
  wrap(L, a, y) { const M = L.filter((q) => q.in === a.in && q !== a); if (!M.length) return null; const e = M.reduce((b, q) => (y > 0 ? q.q.top < b.q.top - 4 : q.q.top > b.q.top + 4) ? q : b); const row = M.filter((q) => Math.abs(q.q.top - e.q.top) < 8); return row.find((q) => q.on || q.main) || row.reduce((b, q) => (Math.abs(q.q.left + q.q.right - 2 * this.X) < Math.abs(b.q.left + b.q.right - 2 * this.X) ? q : b)); }
}
