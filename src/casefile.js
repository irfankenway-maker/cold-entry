// The case file: the man, the raids so far and what each of them led to, and the drawer with the other cases. Everything it says is in src/cases.js.
import { save, store } from './save.js'; import { PB } from './glyphs.js'; import { named } from './files.js';
import { CASES, RAIDS, file, may, take, solo, on as onCase } from './cases.js'; import { PLACES } from './house/places.js';
const $ = (s, r = document) => r.querySelector(s);
export const HTML = `<section class="scr pan" id="file"><div class="box"><header><h2>Case file</h2><button class="btn x" data-a="back">${PB(1)}Back</button></header><div class="names cases" role="group" aria-label="Which case">${PB(4)}${CASES.map((c, i) => `<button data-case="${i}"><small>Case ${i + 1}</small><b>${c.t}</b></button>`).join('')}${PB(5)}</div><div class="body"></div><footer><div class="seg" role="group" aria-label="How to play the career"><button data-solo="0">Cases</button><button data-solo="1">Single raids</button></div><button class="btn main" data-go="1"><span></span></button></footer></div></section>`;
export const STAMP = { free: 'Got away', held: 'Released', dead: 'Dead' };
// How the case on this page stands: the one you are on, one you put aside, or one that is closed.
export function stand(p, c) { const f = file(p); if (f.c === c) return { f, now: true, over: false }; if (p.kept?.[c]) return { f: p.kept[c], now: false, over: false }; const d = p.files[CASES[c].id]; return d ? { f: { c, s: RAIDS, log: d.log, got: d.got, seed: 0 }, now: false, over: true } : { f: null, now: false, over: false }; }
// What is known about the man, in one word.
export const word = (S) => { const f = S.f; if (!f) return ''; const e = f.log[RAIDS - 1]?.how; if (e) return e === 'held' ? 'In a cell' : 'Dead'; return STAMP[f.got] || 'Wanted'; };
export const pips = (f) => `<div class="pips" aria-hidden="true">${Array.from({ length: RAIDS }, (_, i) => `<i class="${f.log[i] && (i < f.s || f.won) ? 'done' : i === f.s ? 'now' : ''}"></i>`).join('')}</div>`;
export class CaseFile {
  constructor(ui) { this.ui = ui; this.c = null; }
  // Opened from another page: the case you are on, or the one that was just closed.
  look(c) { this.moved = false; this.c = c ?? file(save.career).c; }
  draw() {
    const p = save.career, e = $('#file'), c = (this.c ??= file(p).c), C = CASES[c], S = stand(p, c), f = S.f, open = may(p, c), lone = !onCase(p); for (const b of e.querySelectorAll('[data-case]')) { const i = +b.dataset.case, q = b.classList; q.toggle('on', i === c); q.toggle('lock', !may(p, i)); q.toggle('got', !!p.files[CASES[i].id]); b.setAttribute('aria-pressed', i === c); }
    for (const b of e.querySelectorAll('[data-solo]')) { const on = (b.dataset.solo === '1') === lone; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    const go = $('[data-go]', e); go.disabled = !open && !lone; $('span', go).textContent = lone ? 'Next single raid' : !open ? 'Not open yet' : S.over ? 'Open it again' : f && (f.s || f.won || f.tries) ? 'Carry on' : 'Open the case';
    const L = C.raids.map((R, i) => { const done = f && (i < f.s || (i === f.s && f.won)), here = f && i === f.s && !f.won && open, E = f?.log[i]; return done ? `<li class="done" style="--i:${i}"><b>${R.t}</b><small>${E?.street || PLACES[R.k].name}</small>${E?.grade ? `<em class="${E.grade < 'B' || E.grade === 'S' ? '' : E.grade < 'D' ? 'mid' : 'low'}">${E.grade}</em>` : ''}<p>${R.found}</p></li>` : here || (!f && i === 0 && open) ? `<li class="now"><b>${R.t}</b><small>${PLACES[R.k].name}</small><p>${f?.tries ? 'You went in and had to come out again. They are still there.' : 'This is where you go next.'}</p></li>` : '<li class="dark"><b>Not known yet</b></li>'; }).join('');
    const w = open ? word(S) || 'Wanted' : ''; $('.body', e).innerHTML = `<div class="sheet1"><div class="who"><div class="photo">${open ? `<img src="${named(`tex/face-${C.id}.jpg`)}" alt="" draggable="false">` : '<i>?</i>'}${w ? `<span class="stamp ${w === 'Got away' || w === 'Released' ? 'bad' : ''}">${w}</span>` : ''}</div><h3>${open ? C.man : 'Nobody yet'}</h3><p class="aka">${open ? C.called : ''}</p><p>${open ? C.seen : ''}</p></div><div class="chain"><p class="about">${S.over ? C.end : open ? C.about : 'Close the case before this one, and you will know who to look for.'}</p>${lone ? '<p class="about aside">You are playing single raids. The cases wait where you left them.</p>' : ''}<ol>${L}</ol></div></div>`; { const B = $('.body', e), n = $('li.now', e); B.scrollTop = 0; if (n && B.scrollHeight > B.clientHeight + 4) B.scrollTop = n.offsetTop - B.clientHeight * 0.45; } /* the raid that is next can always be seen */
  }
  click(b) {
    const d = b.dataset, p = save.career, u = this.ui; if (d.case) { this.c = +d.case; u.on(may(p, this.c) ? 'tick' : 'no'); this.draw(); return true; }
    if (d.solo) { if (onCase(p) === (d.solo === '1')) this.moved = !this.moved; solo(p, d.solo === '1'); store(); u.on('tick'); this.draw(); return true; } if (!d.go) return false; this.moved = false; if (!onCase(p)) { u.on('tick'); u.on('case'); return true; } if (!may(p, this.c)) { u.on('no'); return true; } take(p, this.c); store(); u.on('tick'); u.on('case'); return true;
  }
}
