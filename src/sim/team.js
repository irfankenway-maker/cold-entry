// Your three teammates. One stays with you, the other two line up at doors and clear rooms by themselves.
// They only know what they see, wait for you before a new floor, and never shoot past a friend or a resident.
import { GUNS, clamp, wrap, turn } from './rules.js';
export const CREW = [{ name: 'Moss', look: 's1' }, { name: 'Tully', look: 's2' }, { name: 'Finch', look: 's3' }];
const GAIT = { walk: 1.02, run: 3.75, creep: 1.04, crouch: 0.95 }, far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.5, a.z - b.z), P3 = ([x, y, z]) => ({ x, y, z });
// Someone with a gun who has not given up.
export const threat = (p) => p.armed && p.gun && !p.dead && !p.tied && !p.asleep && !p.stow && p.mode !== 'yield' && p.mode !== 'down';
const gave = (p) => p.armed && !p.dead && !p.tied && (p.mode === 'yield' || p.mode === 'down');
class Mate {
  constructor(r, i, x, z, yaw) { Object.assign(this, CREW[i], { r, i, id: 100 + i, mate: true, armed: true, gun: 'carbine', x, y: -0.35, z, yaw, hp: 100, dead: false, out: false, spent: false, mode: 'mate', clip: 'ready', cs: 1, hold: 'low', aimYaw: 0, aimPitch: 0, headYaw: 0, headPitch: 0, legYaw: 0, gaze: yaw, path: null, pi: 0, pace: 1.6, v: 0, speed: 0, moving: 0, dir: yaw, duck: 0, flat: false, fired: -9, foe: null, sees: [], tk: i * 0.04, reactAt: 0, err: 0.05, burst: 0, shootAt: 0, stride: 0, wait: 0, coverAt: 0, was: [x, z], still: 0, flash: 1, task: null, lean: 0, lit: false }); }
  get eye() { return this.out ? 0.3 : this.duck ? 1.05 : 1.62; }
  head() { return this.eyes || [this.x, this.y + this.eye, this.z]; }
  aim() { const y = this.yaw + this.aimYaw, c = Math.cos(this.aimPitch); return [Math.sin(y) * c, Math.sin(this.aimPitch), Math.cos(y) * c]; }
}
export class Team {
  constructor(r) {
    this.r = r; const F = r.front, w = F.w / 2, x = F.x; this.trail = [[r.me.x, r.me.y, r.me.z]]; this.hot = -9; this.job = null; this.nextJob = 0; this.skip = new Map(); this.visit = {}; this.said = {}; this.spoke = -9; this.openAt = null; this.inside = false; this.stackAt = [[x - w - 0.55, -0.72], [x + w + 0.55, -0.72], [x + w + 1.25, -0.74]];
    this.list = [new Mate(r, 0, x - 0.95, -2.45, 0.1), new Mate(r, 1, x + 0.95, -2.2, -0.1), new Mate(r, 2, x + 1.35, -3.05, -0.15)]; this.wing = this.list[0]; this.pair = [this.list[1], this.list[2]];
  }
  get left() { return this.list.filter((m) => !m.out); }
  say(m, k, gap = 5, o = {}) { const r = this.r, key = k.split('.')[0]; if (!m || m.out && k !== 'hurt' || r.time - (this.said[key] ?? -99) < gap || (r.time - this.spoke < 1.1 && !o.now)) return false; this.said[key] = this.spoke = r.time; r.emit('say', { p: m, k, soft: !r.loud && !o.loud }); return true; }
  // ---- finding a way: outside, up and down the stairs, and through the rooms
  zone(q) { const h = this.r.h, s = h.stair, f = this.r.minds.floorAt(q.y); if (q.z < 0.06) return 'out'; return q.x > s.x0 - 0.12 && q.x < s.x1 + 0.12 && q.z > s.a - 0.2 && q.z < s.a + s.run + 0.2 && Math.abs(q.y - f * h.FH) > 0.1 ? 'stairs' : f; }
  route(m, x, y, z) {
    const r = this.r, h = r.h, n = r.nav, F = r.front, FH = h.FH, A = this.zone(m), to = { x, y, z }, B = this.zone(to), pre = [[m.x, m.y, m.z]], post = []; let f0, x0, z0, f1, x1, z1;
    if (A === 'out' && B === 'out') return [...pre, [x, y, z]];
    if (A === 'out') { if (Math.abs(m.x - F.x) > 0.25 && m.z > -1) pre.push([F.x + Math.sign(m.x - F.x) * 0.3, -0.35, -1]); pre.push([F.x, -0.02, -0.45], [F.x, 0, 0.12]); f0 = 0; x0 = F.x; z0 = 0.4; } else if (A === 'stairs') { const f = clamp(Math.floor(m.y / FH), 0, h.n - 2), up = B === 'stairs' ? y > m.y : B === 'out' ? false : B > f; f0 = up ? f + 1 : f; x0 = n.sx; z0 = up ? n.hi : n.lo; pre.push([n.sx, f0 * FH, up ? n.hi - 0.3 : n.lo + 0.3]); if (B === 'stairs' && Math.floor(y / FH) === f) return [pre[0], [x, y, z]]; } else { f0 = A; x0 = m.x; z0 = m.z; }
    if (B === 'out') { f1 = 0; x1 = F.x; z1 = 0.4; post.push([F.x, 0, 0.1], [F.x, -0.35, -1.1], [x, y, z]); } else if (B === 'stairs') { const f = clamp(Math.floor(y / FH), 0, h.n - 2), low = f0 <= f; f1 = low ? f : f + 1; x1 = n.sx; z1 = low ? n.lo : n.hi; post.push([n.sx, f1 * FH, low ? n.lo + 0.3 : n.hi - 0.3], [x, y, z]); } else { f1 = B; x1 = x; z1 = z; }
    const p = n.path(f0, x0, z0, f1, x1, z1); return p ? [...pre, ...p, ...post] : null;
  }
  go(m, x, y, z, pace = 1.6) { m.path = this.route(m, x, y, z); m.pi = 1; m.pace = pace; m.wait = 0; return !!m.path; }
  // The free place in a room that is nearest to a point.
  spot(q, x, z, away = []) { const n = this.r.nav, g = n.ok[q.f], i = q.in, d = 0.24; let best = null, bs = 1e9; for (let a = i.x0 + d; a <= i.x1 - d; a += 0.12) for (let b = i.z0 + d; b <= i.z1 - d; b += 0.12) { if (g[n.at(a, b)] !== 1) continue; let s = Math.hypot(a - x, b - z); for (const o of away) { const e = Math.hypot(a - o[0], b - o[1]); if (e < 0.75) s += (0.75 - e) * 5; } if (s < bs) { bs = s; best = [a, b]; } } return best; }
  // ---- seeing
  look(m) {
    const r = this.r, [hx, hy, hz] = m.head(), at = m.yaw + m.aimYaw; m.sees = []; let foe = null, fs = 1e9; m.soft = null;
    for (const p of r.people) {
      if (!this.inside && !r.loud && p.mode !== 'fight') continue; // from the street they only watch
      if (p.dead || p.tied || Math.abs(p.y - m.y) > 3) continue; const [ex, ey, ez] = r.minds.eye(p), dx = ex - hx, dz = ez - hz, d = Math.hypot(dx, ey - hy, dz); if (d > 13 || (d > 1.3 && Math.abs(wrap(Math.atan2(dx, dz) - at)) > 1.3)) continue; if (!r.clear(hx, hy, hz, ex, ey, ez) && !(d < 9 && r.clear(hx, hy, hz, p.x, p.y + (p.flat ? 0.2 : 0.95), p.z))) continue;
      m.sees.push(p); p.met = r.time; if (threat(p)) { const s = d - (p.mode === 'fight' ? 3 : 0) - (p === m.foe ? 1.5 : 0); if (s < fs) { fs = s; foe = p; } } else if (!p.armed && !['down', 'cower'].includes(p.mode) && d < 7) m.soft = m.soft || p;
    }
    if (foe && foe !== m.foe) { const quick = r.time - this.hot < 3 || m.busy; m.reactAt = r.time + (quick ? 0.22 : 0.36) + r.rand() * 0.26; m.err = quick ? 0.05 : 0.075; m.burst = 0; m.shootAt = 0; if (foe.mode === 'fight' || r.time - this.hot > 6) this.say(m, 'contact', 7, { loud: 1, now: 1 }); } if (m.foe && !foe) m.lostAt = r.time; m.foe = foe; if (foe) { this.hot = r.time; m.last = [foe.x, foe.y + (foe.flat ? 0.2 : 1.15), foe.z]; }
  }
  // Nobody of yours, and no resident, close to the line of fire.
  safe(m, o, t) { const r = this.r, dx = t[0] - o[0], dy = t[1] - o[1], dz = t[2] - o[2], l = Math.hypot(dx, dy, dz) || 1; for (const q of [r.me, ...this.list, ...r.people]) { if (q === m || q === m.foe || q.dead || q.out || (q.armed && !q.mate)) continue; const ex = q.x - o[0], ey = q.y + (q.flat ? 0.2 : 1.1) - o[1], ez = q.z - o[2], k = (ex * dx + ey * dy + ez * dz) / l; if (k < 0 || k > l + 1.6) continue; const ox = ex - (dx * k) / l, oz = ez - (dz * k) / l, oy = ey - (dy * k) / l; if (Math.hypot(ox, oz) < 0.36 && Math.abs(oy) < 0.85) return false; } return true; }
  engage(m, dt) {
    const r = this.r, p = m.foe, [ex, ey, ez] = r.minds.eye(p), d = Math.hypot(ex - m.x, ez - m.z), t = p.shape?.[1] ? p.shape[1].slice(0, 3) : [p.x, p.y + (p.flat ? 0.2 : p.duck ? 0.75 : 1.25), p.z]; m.gaze = Math.atan2(t[0] - m.x, t[2] - m.z); m.tilt = Math.atan2(t[1] - (m.y + m.eye - 0.12), Math.max(d, 0.5)); m.err += (0.016 + 0.018 * Math.min(1, m.v / 2) - m.err) * (1 - Math.exp(-dt / 0.45));
    // Someone who has not noticed yet gets one chance to give up.
    const calm = !['fight', 'hunt'].includes(p.mode) && p.hold !== 'aim'; if (calm && (m.asked !== p || r.time < m.askedAt + 0.95)) { if (m.asked !== p) { m.asked = p; m.askedAt = r.time; this.say(m, 'hands', 1.5, { loud: 1, now: 1 }); r.noise(m.x, m.y + 1.5, m.z, 9, 'shout', m); if (threat(p)) r.minds.order(p, d, true, m); } return; }
    if (r.time < m.reactAt || r.time < m.shootAt || Math.abs(wrap(m.gaze - m.yaw - m.aimYaw)) > 0.12) return; const o = m.muzzle || [m.x + Math.sin(m.yaw) * 0.45, m.y + m.eye - 0.14, m.z + Math.cos(m.yaw) * 0.45]; if (!this.safe(m, o, t)) { m.jam = (m.jam || 0) + dt; if (m.jam > 0.45 && !m.path) { m.jam = 0; this.aside(m, p); } return; } m.jam = 0;
    if (m.burst <= 0) m.burst = 2 + Math.floor(r.rand() * 2); const e = m.err * Math.sqrt(r.rand()) * 1.2, a = r.rand() * 6.283; let v = [t[0] - o[0], t[1] - o[1], t[2] - o[2]], l = Math.hypot(...v); v = v.map((k) => k / l); const n = Math.hypot(v[0], v[2]) || 1; v = [v[0] - (v[2] / n) * Math.cos(a) * e, v[1] + Math.sin(a) * e, v[2] + (v[0] / n) * Math.cos(a) * e]; l = Math.hypot(...v); v = v.map((k) => k / l);
    m.fired = r.time; m.kicked = 1; m.err += 0.008; m.burst--; m.shootAt = r.time + (m.burst > 0 ? 60 / GUNS.carbine.rpm : 0.3 + r.rand() * 0.3); r.emit('shot', { who: m, from: o, dir: v, gun: 'carbine' }); r.noise(m.x, m.y + 1.4, m.z, 9, 'shot', m); const was = p.dead; r.bullet(o, v, GUNS.carbine, m); if (p.dead && !was) { m.foe = null; this.say(m, 'kill', 4, { loud: 1 }); }
  }
  // A step to the side, to a place that is free and, in a fight, still sees the man.
  aside(m, foe) { const r = this.r, n = r.nav, z = this.zone(m); if (typeof z !== 'number') return false; let best = null; for (let i = 0; i < 10; i++) { const a = r.rand() * 6.283, d = 0.55 + r.rand() * 0.7, x = m.x + Math.sin(a) * d, w = m.z + Math.cos(a) * d; if (x < 0.2 || w < 0.2 || n.ok[z][n.at(x, w)] !== 1 || !n.see(z, [m.x, m.z], [x, w])) continue; const P = r.me, s = Math.hypot(x - P.x, w - P.z) + (foe && !r.clear(x, m.y + 1.5, w, foe.x, foe.y + 1.2, foe.z) ? -3 : 0) - this.list.reduce((k, o) => k + (o !== m && Math.hypot(o.x - x, o.z - w) < 0.6 ? 2 : 0), 0); if (!best || s > best.s) best = { s, x, w }; } if (!best) return false; m.path = [[m.x, m.y, m.z], [best.x, m.y, best.w]]; m.pi = 1; m.pace = 1.7; m.wait = 0; return true; }
  // ---- moving
  walk(m, dt) {
    const r = this.r, q = m.path; if (!q) { m.v = Math.max(0, m.v - dt * 7); m.moving = 0; return false; } const t = q[m.pi]; if (!t) { m.path = null; m.moving = 0; return false; } const dx = t[0] - m.x, dz = t[2] - m.z, d = Math.hypot(dx, dz); let v = m.pace, stop = false;
    for (const D of r.doors.list) { if (Math.abs(D.y - m.y) > 1 || D.d.open > 1.1) continue; const g = r.doors.gap(D, m.x, m.z); if (g > 1.05) continue; const ahead = (D.x - m.x) * dx + (D.z - m.z) * dz; if (ahead > 0 || g < 0.35) { if (D.locked) { m.path = null; return false; } if (D.want === null || D.want < 1) { r.doors.open(D, r.loud ? 3.4 : 2.1, m); r.noise(D.x, D.y + 1, D.z, r.loud ? 5 : 2.4, 'door', m); } if (D.d.open < 0.75 && ahead > 0 && g < 0.85) stop = true; } }
    if (!stop && m.wait < 0.7) for (const o of [r.me, ...this.list, ...r.people]) { if (o === m || o.dead || o.out || o.flat || Math.abs(o.y - m.y) > 1) continue; const ex = o.x - m.x, ez = o.z - m.z, e = Math.hypot(ex, ez); if (e < (o === r.me ? 0.62 : 0.5) && (ex * dx + ez * dz) / ((d || 1) * (e || 1)) > 0.45 && !(o.mate && o.id > m.id && o.path)) { stop = true; m.wait += dt; break; } }
    if (stop) { m.v = Math.max(0, m.v - dt * 9); m.moving = 0; return true; } if (m.v > 0.3) m.wait = Math.max(0, m.wait - dt * 0.35);
    m.v += clamp(v - m.v, -dt * 8, dt * 6); const s = Math.min(d, m.v * dt), a = q[m.pi - 1], L = Math.hypot(t[0] - a[0], t[2] - a[2]) || 1; if (s >= d - 1e-4) { m.x = t[0]; m.z = t[2]; m.y = t[1]; if (++m.pi >= q.length) { m.path = null; m.moving = 0; return false; } m.moving = m.v; return true; }
    m.x += (dx / d) * s; m.z += (dz / d) * s; m.y = a[1] + (t[1] - a[1]) * clamp(1 - Math.hypot(t[0] - m.x, t[2] - m.z) / L, 0, 1); m.moving = m.v; m.dir = Math.atan2(dx, dz); m.stride += s; if (m.stride > (m.v > 2.2 ? 1.2 : 0.72)) { m.stride = 0; r.emit('step', { who: m, x: m.x, y: m.y, z: m.z, loud: m.v > 2.2 ? 0.7 : 0.2, mat: 'floor' }); r.noise(m.x, m.y, m.z, m.v > 2.2 ? 5 : 1.3, 'step', m); } return true;
  }
  // Turning body, gun and legs, and which way of moving fits the speed.
  pose(m, dt, aim) {
    const mv = m.moving > 0.05, k = m.foe ? 9 : 5.5, want = mv ? m.dir + clamp(wrap(m.gaze - m.dir), -1.05, 1.05) : m.gaze; m.yaw = turn(m.yaw, want, k * dt); m.legYaw += ((mv ? clamp(wrap(m.dir - m.yaw), -1.1, 1.1) : 0) - m.legYaw) * Math.min(1, dt * 8); const ar = Math.min(1, dt * 10), ay = aim ? clamp(wrap(m.gaze - m.yaw), -0.95, 0.95) : 0, ap = aim ? clamp(m.tilt || 0, -0.8, 0.8) : 0; m.aimYaw += (ay - m.aimYaw) * ar; m.aimPitch += (ap - m.aimPitch) * ar; m.headYaw += ((aim ? 0 : clamp(wrap(m.gaze - m.yaw), -0.9, 0.9)) - m.headYaw) * Math.min(1, dt * 5);
    m.hold = aim ? 'aim' : 'low'; m.speed = m.moving; if (mv) { m.clip = m.v > 2.2 ? 'run' : m.duck ? 'crouch' : aim ? 'creep' : 'walk'; m.cs = m.v / GAIT[m.clip]; } else { m.clip = m.duck ? 'crouch' : 'ready'; m.cs = m.duck ? 0 : 1; }
  }
  // Where to point when nothing is happening: the longest view that nobody else is watching.
  cover(m) {
    const r = this.r; if (r.time < m.coverAt) return; m.coverAt = r.time + 2 + r.rand() * 2.5; const y = m.y + 1.5, taken = [r.me.yaw, ...this.list.filter((o) => o !== m && !o.out && far(o, m) < 5).map((o) => o.gaze)]; let best = null; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + r.rand() * 0.4, dx = Math.sin(a), dz = Math.cos(a), h = r.world.ray(m.x, y, m.z, dx || 1e-9, 1e-9, dz || 1e-9, 9, (b) => b.rail || b.mat === 'glass'), q = r.doors.ray(m.x, y, m.z, dx, 0, dz, 9), t = Math.min(h ? h.t : 9, q ? q.t + 1.2 : 9), s = Math.min(t, 6) - taken.reduce((k, b) => k + Math.max(0, 1.1 - Math.abs(wrap(a - b))) * 2.2, 0) + r.rand() * 0.6; if (!best || s > best.s) best = { s, a }; } m.gaze = best.a; m.tilt = 0;
  }
  // ---- the one who stays with you
  crumbs() { const P = this.r.me, T = this.trail, l = T[T.length - 1]; if (Math.hypot(P.x - l[0], P.y - l[1], P.z - l[2]) > 0.28) { T.push([P.x, P.y, P.z]); if (T.length > 160) T.shift(); } }
  // Walks where you walked, a little behind, and never waits in a doorway.
  follow(m, gap) {
    const r = this.r, P = r.me, T = this.trail; let i = T.length - 1, s = Math.hypot(P.x - T[i][0], P.z - T[i][2]); while (i > 0 && s < gap) { s += Math.hypot(T[i][0] - T[i - 1][0], T[i][2] - T[i - 1][2]); i--; } const free = (k) => !r.h.doors.some((d) => { const [x, z] = this.centre(d); return Math.abs(d.y0 - T[k][1]) < 0.7 && Math.hypot(x - T[k][0], z - T[k][2]) < 0.75; }); if (!free(i)) { let k = i; while (k < T.length - 1 && !free(k)) k++; if (free(k) && Math.hypot(T[k][0] - P.x, T[k][2] - P.z) > 0.95) i = k; else { k = i; while (k > 0 && !free(k)) k--; if (free(k)) i = k; } } const c = P3(T[i]), d = far(m, c), dP = far(m, P), pace = d > 2.8 || (P.sprint && d > 1.2) ? 3.5 : d > 1.5 ? 2.7 : P.crouch ? 1.15 : 1.9; m.duck = P.crouch && dP < 3 && pace < 2 ? 1 : 0;
    if (m.path) { m.pace = pace; if (r.time > (m.replan || 0) && m.goal && Math.hypot(m.goal.x - c.x, m.goal.z - c.z) + Math.abs(m.goal.y - c.y) > 0.7) this.track(m, c, i, pace); return; }
    if (d > 0.85 && dP > gap * 0.8 && (d > 1.3 || P.speed > 0.4 || dP > gap + 0.6)) { this.track(m, c, i, pace); return; } if (dP < 0.95 && P.speed > 0.3) { const k = ((m.x - P.x) * P.vx + (m.z - P.z) * P.vz) / (dP * P.speed + 1e-6); if (k > 0.5 && r.time > (m.asideAt || 0)) { m.asideAt = r.time + 0.7; this.aside(m); } }
  }
  track(m, c, i, pace) { const T = this.trail; m.replan = this.r.time + 0.35; m.goal = c; let j = -1, b = 0.75; for (let k = Math.max(0, i - 60); k < T.length; k++) { const e = Math.hypot(T[k][0] - m.x, T[k][2] - m.z) + Math.abs(T[k][1] - m.y) * 1.5; if (e < b) { b = e; j = k; } } const here = [m.x, m.y, m.z]; if (j >= 0) { m.path = j <= i ? [here, ...T.slice(j + 1, i + 1)] : [here, ...T.slice(i, j).reverse()]; if (m.path.length < 2) m.path = [here, T[i]]; m.pi = 1; m.pace = pace; } else { const w = m.wait; this.go(m, c.x, c.y, c.z, pace); m.wait = w; } }
  // Waiting near you but out of your way, when there is nothing to clear.
  post(m) {
    const r = this.r, P = r.me, h = r.h, z = this.zone(P); if (m.path) return; const dP = far(m, P), zm = this.zone(m), off = typeof z === 'number' && z !== zm; if (!off && dP < 6 && dP > 1.1 && zm !== 'out' && !m.lost) return; if (typeof z !== 'number' || r.time < (m.postAt || 0)) return; m.postAt = r.time + 0.8; m.lost = 0; const n = r.nav, g = n.ok[z]; let best = null;
    for (let i = 0; i < 26; i++) { const a = r.rand() * 6.283, d = 1.5 + r.rand() * 3.2, x = P.x + Math.sin(a) * d, w = P.z + Math.cos(a) * d; if (x < 0.25 || w < 0.25 || x > h.W - 0.25 || w > h.D - 0.25 || g[n.at(x, w)] !== 1) continue; const q = r.roomOf({ x, y: z * h.FH, z: w }); if (q < 0 || !r.seen.has(q)) continue; let s = -Math.abs(d - 2.6) * 0.5 - Math.hypot(x - m.x, w - m.z) * 0.12 + (h.rooms[q].type === 'hall' ? 0.6 : 0); for (const D of h.doors) if (D.f === z) { const e = D.axis === 'x' ? Math.hypot(D.at - x, (D.s0 + D.s1) / 2 - w) : Math.hypot((D.s0 + D.s1) / 2 - x, D.at - w); if (e < 0.8) s -= (0.8 - e) * 4; } for (const o of this.list) if (o !== m && !o.out) { const e = Math.hypot((o.goal?.x ?? o.x) - x, (o.goal?.z ?? o.z) - w); if (e < 1) s -= (1 - e) * 4; } if (!best || s > best.s) best = { s, x, w }; }
    if (best) { m.goal = { x: best.x, y: z * h.FH, z: best.w }; this.go(m, best.x, z * h.FH, best.w, off || dP > 6 ? 2.7 : 1.5); }
  }
  // ---- the pair
  centre(d) { const s = (d.s0 + d.s1) / 2; return d.axis === 'x' ? [d.at, s] : [s, d.at]; }
  shutDoor(d) { const D = this.r.doors.by[d.id]; return D && !D.off ? D : null; }
  // The room you are in or walking up to is yours.
  yours(q) { const r = this.r, P = r.me; if (r.roomOf(P) === q.id) return true; if (Math.abs(P.y - q.y) > 1) return false; const [ax, , az] = P.aim(); return q.doors.some((i) => { const [x, z] = this.centre(r.h.doors[i]), dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return d < 1.3 || (d < 3 && (ax * dx + az * dz) / d > 0.8); }); }
  pick() {
    const r = this.r, h = r.h, P = r.me, zp = this.zone(P); this.reach = Math.max(this.reach || 0, typeof zp === 'number' ? zp : 0); const a = this.pair[0], L = []; for (const q of h.rooms) { if (r.seen.has(q.id) || q.f > this.reach || r.time < (this.skip.get(q.id) || 0) || this.yours(q)) continue; for (const i of q.doors) { const d = h.doors[i], o = d.a === q.id ? d.b : d.a; if (o < 0 || !r.seen.has(o)) continue; const [x, z] = this.centre(d); L.push({ q, d, o: h.rooms[o], s: Math.hypot(x - a.x, z - a.z) + Math.abs(q.y - a.y) * 3 + (Math.hypot(x - P.x, z - P.z) < 1.8 && Math.abs(q.y - P.y) < 1 ? 3 : 0) }); } }
    if (!L.length && !r.roomsLeft().length && r.left()) { for (const q of h.rooms) if (!this.yours(q) && r.time > (this.skip.get(q.id) || 0)) { const i = q.doors.find((k) => h.doors[k].kind !== 'front'); if (i === undefined) continue; const d = h.doors[i], o = d.a === q.id ? d.b : d.a; if (o >= 0) L.push({ q, d, o: h.rooms[o], again: 1, s: (this.visit[q.id] || 0) - r.time + Math.abs(q.y - a.y) * 2 + Math.hypot(q.in.x0 - a.x, q.in.z0 - a.z) * 0.5 }); } }
    if (!L.length) return false; L.sort((x, y) => x.s - y.s); return this.plan(L[0]);
  }
  plan(J) {
    const r = this.r, { q, d, o } = J, i = q.in, ax = d.axis === 'x', c = this.centre(d), T = r.h.T / 2, w = (d.s1 - d.s0) / 2, mid = (d.s0 + d.s1) / 2, sg = Math.sign(ax ? (o.in.x0 + o.in.x1) / 2 - d.at : (o.in.z0 + o.in.z1) / 2 - d.at) || 1, at = (u, v) => (ax ? [d.at + u, mid + v] : [mid + v, d.at + u]), hs = d.hinge ? 1 : -1, D = this.shutDoor(d);
    // Beside the door, on the handle side first, out of the way of the leaf.
    const swings = D && d.into === sg ? 1 : 0, A = this.spot(o, ...at(sg * (T + 0.36), -hs * (w + 0.36)), []), B = A && this.spot(o, ...(swings ? at(sg * (T + 0.4), -hs * (w + 1.05)) : at(sg * (T + 0.36), hs * (w + 0.36))), [A]);
    // Inside: one to each corner on the door's own wall.
    const lo = ax ? i.z0 : i.x0, hi = ax ? i.z1 : i.x1, deep = Math.abs((ax ? (sg > 0 ? i.x0 : i.x1) : sg > 0 ? i.z0 : i.z1) - d.at), into = -sg * Math.min(1.05, deep * 0.4), far1 = hi - mid > mid - lo ? hi - 0.5 : lo + 0.5, far2 = hi - mid > mid - lo ? lo + 0.45 : hi - 0.45, C = this.spot(q, ...at(into, far1 - mid), []), E = C && this.spot(q, ...at(into * 0.9, far2 - mid), [C, at(-sg * 0.3, 0)]);
    if (!A || !B || !C || !E) { this.skip.set(q.id, r.time + 20); return false; } Object.assign(J, { A, B, C, E, c, D, sg, step: 'go', t: 0, small: (i.x1 - i.x0) * (i.z1 - i.z0) < 4.2 }); this.job = J; const [a, b] = this.pair; if (!this.go(a, A[0], q.y, A[1], 1.9) | !this.go(b, B[0], q.y, B[1], 1.9)) { this.drop(12); return false; } return true;
  }
  drop(t = 8) { const J = this.job; if (!J) return; this.skip.set(J.q.id, this.r.time + t); this.job = null; for (const m of this.pair) { m.path = null; m.busy = 0; m.lost = 1; } this.nextJob = this.r.time + 1.5; }
  work(dt) {
    const r = this.r, [a, b] = this.pair, J = this.job; if (!a || !b) { this.job = null; return; } if (!J) { if (this.inside && r.time > this.nextJob && r.time - this.hot > 2.2 && !a.task && !b.task) { if (!this.pick()) this.nextJob = r.time + 1; } return; }
    const { q, D } = J, door = Math.atan2(J.c[0] - a.x, J.c[1] - a.z), next = (s) => { J.step = s; J.t = 0; }; a.busy = b.busy = 1; if (!a.foe && !b.foe) J.t += dt; const both = !a.path && !b.path;
    if (J.step === 'go') { if (!a.path) a.gaze = door; if (!b.path) b.gaze = Math.atan2(J.c[0] - b.x, J.c[1] - b.z); if (r.seen.has(q.id) && !J.again) { this.drop(1); return; } if (this.yours(q) && !J.again) { this.drop(6); return; } if (both || J.t > 9) { if (J.t > 9 && Math.hypot(a.x - J.A[0], a.z - J.A[1]) > 1.2) { this.drop(15); return; } if (!J.again) this.say(a, 'stack', 14); next('ready'); } }
    else if (J.step === 'ready') { a.gaze = door; b.gaze = Math.atan2(J.c[0] - b.x, J.c[1] - b.z); a.tilt = b.tilt = 0; if (J.t > (J.again ? 0.1 : 0.55)) { if (D && !D.off && D.d.open < 0.8) { if (D.locked) { this.drop(60); return; } if (r.loud && r.doors.side(D, a.x, a.z) < 0) r.doors.kick(D, a); else { r.doors.open(D, r.loud ? 3.6 : 2.4, a); r.noise(D.x, D.y + 1, D.z, r.loud ? 5 : 2.4, 'door', a); } } next('open'); } }
    else if (J.step === 'open') { a.gaze = door; if (!D || D.off || D.d.open > 0.7 || J.t > 1.6) { if (r.loud && !J.again && !J.small && !J.thrown && r.gear && (a.flash || b.flash) && this.wary(q)) { J.thrown = 1; const m = a.flash ? a : b; m.flash--; this.say(m, 'flash', 3, { loud: 1, now: 1 }); const i = q.in, tx = (i.x0 + i.x1) / 2, tz = (i.z0 + i.z1) / 2; r.gear.lob(m, [J.c[0], q.y + 1.3, J.c[1]], [tx, q.y, tz]); next('bang'); return; } this.enter(J); next('enter'); } }
    else if (J.step === 'bang') { a.gaze = door + 2.4; b.gaze = Math.atan2(J.c[0] - b.x, J.c[1] - b.z) + 2.4; if (J.t > 1.45) { this.enter(J); next('enter'); } }
    else if (J.step === 'enter') { if (J.late && J.t > 0.4) { J.late = 0; J.small ? 0 : this.go(b, J.E[0], q.y, J.E[1], 1.8); } this.scan(J, a, J.C, 1); this.scan(J, b, J.E, -1); if ((both && !J.late) || J.t > 6) next('sweep'); }
    else if (J.step === 'sweep') { this.scan(J, a, J.C, 1); this.scan(J, b, J.small ? J.B : J.E, -1); if (a.foe || b.foe || a.soft || b.soft) { J.t = Math.min(J.t, 0.7); if (J.t > 0.6) J.t -= dt * 0.8; J.long = (J.long || 0) + dt; } if (J.t > 1.25 || J.long > 9) { const g = this.r.people.find((p) => gave(p) && r.roomOf(p) === q.id && !this.bound(p) && r.me.tie !== p); if (g && !(J.long > 14)) { this.job.held = g; b.task = { k: 'tie', p: g, t: 0 }; next('tie'); } else next('done'); } }
    else if (J.step === 'tie') { const p = J.held; a.gaze = Math.atan2(p.x - a.x, p.z - a.z); if (p.tied || p.dead || !gave(p) || J.t > 9) { b.task = null; next('sweep'); J.t = 0.9; } }
    else { const fresh = !r.seen.has(q.id); r.mark(q.id); this.visit[q.id] = r.time; if (fresh || J.again) this.say(a, 'clear.' + q.type.replace('_s', ''), 0.5, { now: 1 }); this.job = null; a.busy = b.busy = 0; a.lost = b.lost = 1; this.nextJob = r.time + 1.8 + r.rand() * 1.6; }
  }
  // Do they have a reason to think someone is waiting in there?
  wary(q) { const r = this.r; return r.time - this.hot < 25 || r.people.some((p) => p.armed && !p.dead && !p.tied && r.roomOf(p) === q.id && p.moving > 0.5); }
  enter(J) { const [a, b] = this.pair; this.say(a, 'move', 9); this.go(a, J.C[0], J.q.y, J.C[1], 2.05); J.late = 1; b.path = null; if (this.r.nav && !a.path) J.t = 9; }
  // Eyes sweep from the near corner across the whole room.
  scan(J, m, c, s) { if (m.foe) return; const i = J.q.in, x = (i.x0 + i.x1) / 2, z = (i.z0 + i.z1) / 2, base = Math.atan2(x - m.x, z - m.z), T = J.t; if (J.step === 'enter' && m.path) { const t = m.path[m.path.length - 1], w = Math.atan2(t[0] - m.x, t[2] - m.z); m.gaze = wrap(base - w) * 0 + w + clamp(wrap(base - w), -1, 1) * clamp(T * 1.1 - 0.3, 0, 1); } else m.gaze = base + Math.sin(T * 3.4 + s) * 0.75 * s; m.tilt = -0.04; void c; }
  bound(p) { return this.list.some((m) => m.task?.k === 'tie' && m.task.p === p); }
  // ---- small jobs anyone can do
  chores(m) {
    const r = this.r, P = r.me; if (m.task || m.foe || r.time - this.hot < 1.2) return; const down = this.list.find((o) => o.out && !o.spent && r.time - o.outAt > 14 && !this.list.some((k) => k.task?.p === o) && P.mend !== o); if (down && !m.busy) { m.task = { k: 'patch', p: down, t: 0 }; return; }
    if (m.busy) return; const p = m.sees.find((q) => gave(q) && r.time - (q.gave || 0) > 2.6 && far(q, m) < 6 && !this.bound(q) && P.tie !== q && !(far(q, P) < 1.7 && r.time - q.gave < 7)); if (p) m.task = { k: 'tie', p, t: 0 };
  }
  chore(m, dt) {
    const r = this.r, K = m.task, p = K.p; if (m.foe) return; K.age = (K.age || 0) + dt; if (K.age > 16 || p.tied || p.dead || (K.k === 'tie' && (!gave(p) || r.me.tie === p)) || (K.k === 'patch' && (!p.out || r.me.mend === p))) { m.task = null; m.kneel = 0; m.path = null; return; } const d = Math.hypot(p.x - m.x, p.z - m.z); m.gaze = Math.atan2(p.x - m.x, p.z - m.z); m.tilt = -0.5;
    if ((d < 0.95 || (K.near && d < 1.6)) && Math.abs(p.y - m.y) < 1) { m.path = null; if (K.k === 'tie' && p.mode === 'yield') { if (!K.told) { K.told = 1; this.say(m, 'getdown', 3, { loud: 1 }); r.minds.down(p); } return; } m.kneel = 1; K.t += dt; if (K.t > (K.k === 'tie' ? 1.5 : 3.6)) { m.task = null; m.kneel = 0; if (K.k === 'tie') { r.minds.bind(p); this.say(m, 'tied', 5); } else this.mend(p); } } else if (!m.path && r.time > (K.re || 0)) { if (K.re && d < 1.6) K.near = 1; K.re = r.time + 0.8; const c = r.nav.snap(r.minds.floorAt(p.y), p.x + (m.x > p.x ? 0.5 : -0.5), p.z, 6), [x, z] = c < 0 ? [p.x, p.z] : r.nav.xz(c); if (!this.go(m, x, p.y, z, 1.8)) K.age += 4; }
  }
  // ---- getting hurt
  wound(m, dmg, d, at, who) { const r = this.r; if (m.out) return; m.hp -= dmg; m.flinch = [d[0], d[2]]; r.emit('blood', { p: m, at, dir: d, part: 'chest', dmg }); if (who === 'me') { r.score.team = (r.score.team || 0) + 1; r.emit('mistake', { kind: 'team', p: m }); this.say(m, 'friendly', 3, { loud: 1, now: 1 }); } this.hot = r.time; m.err += 0.05; m.shootAt = Math.max(m.shootAt, r.time + 0.25); if (m.hp > 0) { if (who !== 'me') this.say(m, 'hit', 5, { loud: 1, now: 1 }); if (who?.x !== undefined && !m.foe) m.gaze = Math.atan2(who.x - m.x, who.z - m.z); return; } m.out = true; m.outAt = r.time; m.hp = 0; m.path = null; m.task = null; m.foe = null; m.busy = 0; m.kneel = 0; m.moving = 0; if (this.job && this.pair.includes(m)) this.drop(6); r.score.downs = (r.score.downs || 0) + 1; r.emit('mate', { kind: 'down', p: m }); this.roles(); const o = this.left[0]; if (o) this.later = { at: r.time + 0.9, m: o, k: 'down.' + m.name.toLowerCase() }; }
  mend(m) { const r = this.r; if (!m.out || m.spent) return; m.out = false; m.spent = true; m.hp = 55; m.rise = 1.1; m.flat = false; r.emit('mate', { kind: 'up', p: m }); this.later = { at: r.time + 0.5, m, k: 'thanks' }; this.roles(); }
  roles() { const L = this.left, keep = L.includes(this.wing) ? this.wing : L[0]; this.wing = keep || null; this.pair = L.filter((m) => m !== keep); if (this.pair.length < 2) { if (this.job) this.drop(6); } }
  // Someone pushes past you.
  shove(m, dx, dz) { const z = this.zone(m); if (typeof z === 'number') { const n = this.r.nav; if (m.x + dx < 0.2 || m.z + dz < 0.2 || !n.ok[z][n.at(m.x + dx, m.z + dz)]) return false; } m.x += dx; m.z += dz; return true; }
  step(dt) {
    const r = this.r, P = r.me, F = r.front; this.crumbs(); if (this.openAt === null && (F.off || F.d.open > 0.5)) this.openAt = r.time; if (!this.inside && this.openAt !== null && (P.z > 1 || r.time - this.openAt > 4.5)) { this.inside = true; this.nextJob = r.time + 1.5; } if (this.later && r.time > this.later.at) { const l = this.later; this.later = null; this.say(l.m, l.k, 0.2, { now: 1, loud: l.k !== 'thanks' }); }
    if (this.said.up === undefined && this.inside && P.y > 1 && this.wing) this.said.up = r.time;
    this.work(dt); for (const m of this.list) this.one(m, dt);
    // the first time you get to the stairs, the one with you says so
    if (this.wing && !this.stairsSaid && this.inside && r.h.n > 1 && typeof this.zone(P) === 'string' && P.z > 0.1) { this.stairsSaid = 1; this.say(this.wing, 'stairs', 9); }
  }
  one(m, dt) {
    const r = this.r, P = r.me; m.moving = 0; if (m.out) { m.clip = 'down'; m.cs = 1.7; m.hold = 'none'; m.flat = r.time - m.outAt > 0.7; m.v = 0; m.aimYaw = m.aimPitch = 0; return; } if (m.rise > 0) { m.rise -= dt; m.clip = m.rise > 0.45 ? 'crouch' : 'ready'; m.cs = m.rise > 0.45 ? 0 : 1; m.hold = 'low'; m.flat = false; return; }
    m.tk -= dt; if (m.tk <= 0) { m.tk = 0.1 + r.rand() * 0.03; this.look(m); } if (m.foe && !threat(m.foe)) m.foe = null; const in_ = this.job && this.pair.includes(m); m.duck = 0; m.tilt = m.tilt || 0;
    if (m.foe) { this.engage(m, dt); if (!(in_ && ['enter', 'go'].includes(this.job.step)) && m.path && !m.jam) { const s = m.path[m.path.length - 1]; if (Math.hypot(s[0] - m.x, s[2] - m.z) > 1.4) m.path = null; } } else if (m.soft && r.time > (m.told || 0)) { const p = m.soft, d = far(m, p); m.told = r.time + 1.6; if (d < 6) { this.say(m, 'getdown', 2.4, { loud: 1 }); m.gaze = Math.atan2(p.x - m.x, p.z - m.z); r.noise(m.x, m.y + 1.5, m.z, 7, 'shout', m); r.minds.order(p, d, true, m); } }
    this.chores(m); if (m.task) this.chore(m, dt); else if (!m.foe && !in_) {
      if (!this.inside) { const [x, z] = this.stackAt[m.i]; if (!m.path && Math.hypot(m.x - x, m.z - z) > 0.25) this.go(m, x, -0.35, z, 2); if (!m.path) { m.gaze = m.i === 2 ? Math.PI + Math.sin(r.time * 0.35) * 0.8 : Math.atan2(r.front.x - m.x, 0.3 - m.z); m.tilt = 0; if (m.i === 0 && r.time > 2.5) this.say(m, 'door', 999); } }
      else { if (m === this.wing) this.follow(m, 1.75); else if (this.pair.length < 2) this.follow(m, 3.1); else this.post(m); if (m.path) { const t = m.path[Math.min(m.pi + 1, m.path.length - 1)]; m.gaze = Math.hypot(t[0] - m.x, t[2] - m.z) > 0.2 ? Math.atan2(t[0] - m.x, t[2] - m.z) : m.dir; m.tilt = this.zone(m) === 'stairs' ? clamp((t[1] - m.y) * 0.5, -0.4, 0.4) : 0; } else if (r.time - (m.lostAt || -9) < 2.5 && m.last) m.gaze = Math.atan2(m.last[0] - m.x, m.last[2] - m.z); else this.cover(m); }
    }
    this.walk(m, dt);
    // stuck: plan again, and if you are far away and can't see it, catch up
    if (m.path) { if (Math.hypot(m.x - m.was[0], m.z - m.was[1]) > 0.15) { m.was = [m.x, m.z]; m.still = 0; } else if ((m.still += dt) > 1.8) { m.path0 = m.path[m.pi]; m.path = null; m.still = 0; m.lost = 1; m.jams = (m.jams || 0) + 1; r.emit('jam', { m, next: m.path0, why: in_ ? this.job?.step : m.task ? m.task.k : m === this.wing ? 'follow' : 'post' }); if (this.zone(m) !== 'out' && typeof this.zone(m) === 'number') this.aside(m); } } else m.still = 0;
    if (this.inside && !in_ && !m.task && far(m, P) > 9 && this.trail.length > 14) { m.away = (m.away || 0) + dt; if (m.away > 9) { const c = this.trail[this.trail.length - 14 + m.i * 2], [hx, hy, hz] = P.head(); if (!r.clear(hx, hy, hz, m.x, m.y + 1.4, m.z) && !r.clear(hx, hy, hz, c[0], c[1] + 1.4, c[2])) { [m.x, m.y, m.z] = c; m.path = null; m.away = 0; this.lifts = (this.lifts || 0) + 1; } } } else m.away = 0;
    const aim = !m.kneel && (!!m.foe || (r.time - this.hot < 4 && this.inside && m.v < 2.2) || (in_ && this.job.step !== 'go') || (in_ && !m.path) || (!!m.task && !m.path)); if (m.kneel) m.duck = 1; this.pose(m, dt, aim); if (m.kneel) m.hold = 'low';
  }
}
