// The opening film: plays before the menu on the first start and again after a big update, and whenever somebody presses Trailer. One press of anything skips it.
// The file is made by scripts/trailer and lies in public/film. A build without one has no opening and no button.
import { save, store } from './save.js';
import { pad, poll, mute } from './pad.js';

export const FILM = typeof __FILM__ === 'undefined' ? '' : __FILM__;
// Raise this when a new cut should be shown again to everybody who has seen the last one.
export const CUT = 1;
export const due = (seen = save.film, film = FILM) => !!film && seen !== CUT;
// What the narrator says: from, until (seconds), words.
export const LINES = [[2, 6.3, 'They stopped counting the dead in this city a long time ago.'], [7, 10.6, 'The men in charge look away. They’re paid to.'], [11.6, 15.7, 'So people lock their doors, and pray it isn’t their street tonight.'], [16.1, 19.9, 'We can’t save this city. I made my peace with that.'], [21.2, 22.7, 'We go anyway.'], [25.4, 31.7, 'No medals. No parade. Just a door, and whoever is behind it.'], [48, 51.3, 'Every door we close, two more open.'], [64.3, 68.8, 'You learn to slow it down. One breath. One choice.'], [74, 78, 'This is a war we will never win. Fight it anyway.'], [85, 89, 'You train until your hands remember what your head wants to forget.'], [92.4, 97.4, 'You carry the man beside you. One night, he carries you.'], [101.2, 103.5, 'There will be another door tomorrow.'], [105.2, 107.4, 'And we’ll be standing in front of it.'], [113.45, 116.2, 'Somebody has to walk through the dark,'], [117.3, 119.4, 'so they can sleep in it.']];
export const lineAt = (t) => LINES.find(([a, b]) => t >= a && t < b)?.[2] || '';

const WAIT = 8000, HINT = 5000; // how long a slow connection may take before the menu comes instead, and how long the hint stays
let video = null;
// Starts loading, so that it runs at once later.
export function ready() { if (!FILM || video) return; const v = (video = document.createElement('video')); v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; v.src = FILM; v.load(); }
const can = (v) => new Promise((yes) => { if (v.readyState > 2) { yes(true); return; } const t = setTimeout(() => yes(v.readyState > 2), WAIT); v.addEventListener('canplay', () => { clearTimeout(t); yes(true); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); yes(false); }, { once: true }); });

// Plays it and comes back when it is over or skipped: true when it was shown, false when it could not be.
export async function play() {
  ready(); const v = video; if (!v) return false; if (!(await can(v))) { video = null; v.removeAttribute('src'); v.load(); return false; }
  const E = document.createElement('section'); E.id = 'opening'; E.setAttribute('aria-label', 'Opening film'); E.innerHTML = '<div class="begin"><h1>Cold Entry</h1><p></p></div><p class="said" aria-live="polite"></p><em></em>'; E.prepend(v); document.body.append(E);
  const dev = () => (pad.on ? 0 : document.documentElement.classList.contains('touch') ? 1 : 2), words = () => { E.querySelector('.begin p').textContent = ['Press any button to begin', 'Tap to begin', 'Press any key to begin'][dev()]; E.querySelector('em').textContent = ['Press any button to skip', 'Tap to skip', 'Press any key to skip'][dev()]; }; words();
  v.currentTime = 0; v.volume = Math.min(1, save.set.vol); v.muted = !save.set.vol;
  return new Promise((done) => {
    let on = false, over = false, asked = false, seen = 0, beat = 0, said = '', stuck = 0, last = -1, waits = false;
    const hint = () => { seen = performance.now(); }, off = [], hear = (o, k, f) => { o.addEventListener(k, f, true); off.push(() => o.removeEventListener(k, f, true)); };
    const begin = async (press) => {
      if (on || over || asked) return; asked = true;
      try { await v.play(); } catch { if (over) return; if (!press || dev()) { waits = true; E.classList.add('wait'); asked = false; return; } v.muted = true; await v.play().catch(() => end()); } // browsers want a press before anything makes a sound; a controller's doesn't count everywhere, then it plays without
      if (over) return; on = true; waits = false; asked = false; E.classList.remove('wait'); E.classList.add('on'); save.film = CUT; store(); hint();
    };
    const end = () => { if (over) return; over = true; for (const f of off) f(); E.classList.add('out'); const t0 = performance.now(), a = v.volume, fade = () => { const k = Math.min(1, (performance.now() - t0) / 350); v.volume = a * (1 - k); if (k < 1) { setTimeout(fade, 30); return; } cancelAnimationFrame(beat); v.pause(); E.remove(); v.removeAttribute('src'); v.load(); video = null; mute(); done(on); }; fade(); };
    const press = () => { if (on) end(); else if (waits) begin(true); }, stop = (e) => { e.stopPropagation(); };
    hear(window, 'keydown', (e) => { if (e.repeat || /^(Shift|Control|Alt|Meta|Audio|Volume|Media|Fn|F\d)/.test(e.key)) return; stop(e); e.preventDefault(); press(); });
    hear(E, 'click', (e) => { stop(e); press(); }); hear(E, 'mousemove', hint); hear(window, 'device', words); hear(v, 'ended', end); hear(v, 'error', end);
    hear(document, 'visibilitychange', () => { if (!on) return; if (document.hidden) v.pause(); else v.play().catch(end); });
    const tick = () => {
      beat = requestAnimationFrame(tick); const now = performance.now(); poll(); if (!over && pad.hit.slice(0, 16).some(Boolean)) press(); if (!on || over) return;
      const t = v.currentTime, s = save.set.subs ? lineAt(t) : ''; if (s !== said) { said = s; const p = E.querySelector('.said'); p.textContent = s; p.classList.toggle('on', !!s); } E.classList.toggle('hint', now - seen < HINT);
      if (t !== last || document.hidden) { last = t; stuck = now; } else if (now - stuck > WAIT) end(); // the connection is gone
    }; mute(); tick(); begin(false);
  });
}
