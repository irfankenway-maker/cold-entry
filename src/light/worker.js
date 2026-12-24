// Runs beside the game: traces a share of the rays, and one of these also keeps the sums and answers when a door or lamp changes.
import { setup, traceTexels, traceProbes, Light } from './bake.js';
let s = null, L = null;
onmessage = ({ data: m }) => {
  if (m.t === 'trace') { s = setup(m.house); const n = s.live.length, p = s.P.length / 3, T = traceTexels(s, Math.floor((n * m.part) / m.parts), Math.floor((n * (m.part + 1)) / m.parts)), P = traceProbes(s, Math.floor((p * m.part) / m.parts), Math.floor((p * (m.part + 1)) / m.parts)); postMessage({ t: 'traced', T, P, job: m.job }, [T.hit.buffer, T.code.buffer, T.D.buffer, T.W.buffer, P.hit.buffer, P.code.buffer, P.D.buffer, P.W.buffer]); }
  if (m.t === 'join') { L = new Light(s, m.T, m.P); }
  if (m.t === 'solve' && L) { L.solve(m.open, m.on, m.turns || 3); const r = L.pictures(); postMessage({ t: 'light', job: m.job, ...r, pr: s.pr, PH: s.PH }, [r.lm.buffer, r.vol.buffer, r.sh.buffer]); }
};
