// Where to go: the kinds of places in categories. Each card shows the floor plan of one that was just made up, because no two are the same.
import { PLACES, CATS } from './house/places.js';
import { plan } from './house/plan.js';
import { nextSeed } from './career.js';
import { prof, store } from './save.js'; import { PB } from './glyphs.js';
const $ = (q) => document.querySelector(q), n1 = (v) => Math.round(v * 10) / 10;
export const HTML = `<section class="scr pan" id="maps"><div class="box"><header><h2>Choose map</h2><span class="hop">${PB(4)}${PB(5)}<span>Next kind</span></span><button class="btn x" data-a="back">${PB(1)}Back</button></header><div class="body"></div></div></section>`;
// All floors next to each other, walls as lines with the doors left open.
function sketch(k) {
  const h = plan(nextSeed(99, k)), gap = 1.6; let s = ''; for (let f = 0; f < h.n; f++) { const x = f * (h.W + gap), q = h.rooms.filter((r) => r.f === f), line = (d, o = 0) => (d.axis === 'x' ? `M${n1(x + d.at)} ${n1(h.D - d.s0 - o)}V${n1(h.D - d.s1 + o)}` : `M${n1(x + d.s0 + o)} ${n1(h.D - d.at)}H${n1(x + d.s1 - o)}`); s += `<path class="w" d="${q.map((r) => `M${n1(x + r.x0)} ${n1(h.D - r.z1)}H${n1(x + r.x1)}V${n1(h.D - r.z0)}H${n1(x + r.x0)}Z`).join('')}"/><path class="o" d="${h.doors.filter((d) => h.rooms[d.a]?.f === f || h.rooms[d.b]?.f === f).map((d) => line(d)).join('')}"/>`; }
  return `<svg viewBox="-.4 -.4 ${n1(h.n * h.W + (h.n - 1) * gap + 0.8)} ${n1(h.D + 0.8)}" aria-hidden="true">${s}</svg>`;
}
const at = (id, wish, c) => `data-map="${id}" class="${c}${id === wish ? ' on' : ''}" aria-pressed="${id === wish}"`, any = (id, name, wish) => `<button ${at(id, wish, 'any')}>${name}</button>`;
export class Maps {
  constructor(ui) { this.ui = ui; }
  draw() { const w = prof().place, e = $('#maps .body'); e.innerHTML = `<div class="line"><p>Pick a kind of place. The layout, the furniture and the people are new every time.</p>${any('any', 'Anywhere', w)}</div>` + CATS.map((c) => `<div class="line"><h3>${c.name}</h3>${c.any ? any(c.id, c.any, w) : ''}</div><div class="cards">${c.kinds.map((k) => `<button ${at(k, w, 'card')}>${sketch(k)}<b>${PLACES[k].short}</b><small>${PLACES[k].size}</small></button>`).join('')}</div>`).join(''); e.scrollTop = 0; }
  click(b) { const k = b.dataset.map; if (!k) return false; prof().place = k; store(); this.ui.on('tick'); this.ui.on('other'); return true; }
}
