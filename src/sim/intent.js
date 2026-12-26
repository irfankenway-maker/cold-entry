// What each of your team is doing or about to do, in a few words for the squad list and the small sign over his head. It only looks; nobody acts on it.
const ROOM = { kitchen: 'kitchen', living: 'living room', study: 'study', bathroom: 'bathroom', bedroom: 'bedroom', utility: 'utility room', dining: 'dining room', storage: 'storeroom', wc: 'toilet', hall: 'hallway', shop: 'shop', office: 'office', cold: 'cold room', garage: 'garage', concourse: 'concourse', platform: 'platform', classroom: 'classroom', gym: 'gym', gate: 'gate' };
export const nameOf = (q) => ROOM[q?.type?.replace('_s', '')] || 'next room';
const BUSY = new Set(['fight', 'tie', 'patch', 'line', 'entry', 'clear', 'flash', 'charge', 'point']); // worth showing over his head by themselves; the rest when you look at him or when he sets off
const where = (r, m, e) => { const q = r.h.rooms[r.roomOf({ x: e[0], y: e[1], z: e[2] })]; return q && q.id !== r.roomOf(m) ? `Moving to the ${nameOf(q)}` : 'Changing places'; };
const out = (k, text, o) => ({ k, text, show: BUSY.has(k) || !!o?.to, to: null, ...o });
export function intent(t, m) {
  const r = t.r, h = r.h, P = r.me, J = t.job, O = m.order, end = m.path?.length ? m.path[m.path.length - 1] : null, to = end && (Math.hypot(end[0] - m.x, end[2] - m.z) > 0.9 || Math.abs(end[1] - m.y) > 1) ? end : null;
  if (m.out) return out('out', ''); if (m.rope) return out('rope', 'On the rope'); if (m.vault) return out('rope', 'Climbing in'); if (m.foe) return m.foe.mode === 'shield' ? out('fight', 'Holding his fire') : out('fight', 'Engaging');
  if (m.task) { const T = m.task; return T.k === 'tie' ? out('tie', m.kneel ? 'Tying him up' : 'Going to tie him', { to }) : out('patch', `${m.kneel ? 'Patching up' : 'Going to'} ${T.p.name}`, { to }); }
  if (J && t.crew().includes(m)) return step(J.step, nameOf(J.q), J.d.ext && (J.d.id === h.front ? 'front door' : 'back door'), J.order === 'breach' && J.step === 'ready', to);
  if (O) {
    if (O.k === 'cover') return O.own === 'door' ? out('guard', O.step ? 'Guarding the way in' : 'Taking the way in', { to }) : out('cover', O.step ? 'Covering your spot' : 'Going to cover', { to });
    if (O.k === 'flash') return out('flash', O.step ? 'Flashbang' : 'Bringing a flashbang', { to }); if (O.k === 'solo') return step({ in: 'enter', sweep: 'sweep', tie: 'tie' }[O.step] || (O.step ? 'open' : 'go'), nameOf(O.J.q), false, false, to);
    if (O.k === 'point') return out('point', O.up ? (O.first ? 'Second on the stairs' : 'First on the stairs') : O.first?.name ? 'Second man' : 'On point', { to }); return out('order', 'On your order', { to });
  }
  if (t.entry?.climb?.L.includes(m) && !m.foe) return m.vault || r.outside(m) ? out('entry', 'Going in: window') : out('clear', `Clearing: ${nameOf(t.entry.q)}`, { to });
  if (m === t.wing && t.entry?.mine && !r.been && r.outside(P) && r.outside(m)) return out('wait', t.entry.mine.d ? 'Ready at your door' : 'Ready at your window', { to });
  if (t.idle(m)) return t.split ? out('wait', 'Waiting for your word') : out('wait', m.i ? 'Waiting outside' : 'Ready at the door');
  if (to && !m.near) { const z = t.zone(P), f = Math.round((end[1] - m.y) / h.FH); if (f) return out('move', f > 0 ? 'Coming up' : 'Coming down', { to }); return m === t.wing && z !== 'out' && Math.hypot(end[0] - P.x, end[2] - P.z) < 4 ? out('with', 'Coming with you', { to }) : out('move', where(r, m, end), { to }); }
  if (r.time - (m.lostAt ?? -9) < 2.5 && m.last) return out('last', 'Watching where he went'); const p = m.pts?.[0]?.p, own = t.ownRoom();
  if (p) { if (p.man) return out('hold', 'Guarding a man'); if (p.stairs) return out('hold', 'Watching the stairs'); if (p.ext) return out('rear', p.d.id === h.front ? 'Watching the front door' : 'Watching the back door'); }
  if (own && m === t.wing && own.doors.some((i) => { const d = h.doors[i], s = (d.s0 + d.s1) / 2, [x, z] = d.axis === 'x' ? [d.at, s] : [s, d.at]; return Math.abs(d.y0 - m.y) < 1 && Math.hypot(x - m.x, z - m.z) < 2.6; })) return out('door', 'Holding your door');
  if (p?.fresh) { const a = h.rooms[p.d.a], b = h.rooms[p.d.b], q = a && !r.seen.has(a.id) ? a : b; return out('hold', `Watching the ${nameOf(q)}`); }
  return { rear: out('rear', 'Rear security'), ahead: out('ahead', 'Covering ahead') }[m.watch] || out('corner', m === t.wing ? 'Covering you' : 'Covering the corner');
}
const step = (s, room, front, charge, to) => { const q = front || room; if (s === 'go') return out('line', `Lining up: ${q}`, { to }); if (charge) return out('charge', 'Placing a charge'); if (s === 'ready' || s === 'open') return out('entry', `Going in: ${q}`); if (s === 'fuse') return out('charge', 'Charge is set'); if (s === 'throw' || s === 'bang') return out('flash', 'Flashbang'); if (s === 'tie') return out('tie', 'Tying him up'); return out('clear', `Clearing: ${room}`); };
// A thought of a moment is not worth reading: a new one counts when it has lasted a little, a fight at once.
export class Plans {
  constructor(t) { this.t = t; this.now = t.list.map((m) => ({ ...intent(t, m), at: -9 })); this.want = this.now.map((q) => ({ ...q, since: 0 })); }
  step(time) { this.t.list.forEach((m, i) => { const q = intent(this.t, m), w = this.want[i], n = this.now[i]; if (q.text === n.text) { n.to = q.to; n.show = q.show; w.text = q.text; w.since = time; return; } if (w.text !== q.text) { this.want[i] = { ...q, since: time }; if (!['fight', 'out'].includes(q.k) && n.k !== 'out') return; } if (['fight', 'out'].includes(q.k) || n.k === 'out' || (time - this.want[i].since > 0.4 && time - n.at > (BUSY.has(q.k) || BUSY.has(n.k) || !q.to !== !n.to ? 0.5 : 2.6))) this.now[i] = { ...q, at: time }; }); return this.now; }
}
