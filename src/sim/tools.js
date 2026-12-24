// What else you carry besides guns and charges. One of these is ready at a time: hold the Flash button to choose, tap it to use. No drawing here.
import { clamp, wrap } from './rules.js';
export const TOOLS = ['flash', 'smoke', 'camera', 'wedge', 'shield']; // clockwise on the wheel, from the top
export const TOUGH = 16 /* how much the shield takes */, KICKS = { easy: 5, normal: 4, hard: 3, real: 3 } /* what a wedge holds */, PAN = 1.25;
const PUT = 0.8, ARC = Math.cos(1.08);
export class Tools {
  constructor(P) { Object.assign(this, { P, on: 'flash', smoke: 2, wedges: 3, hp: TOUGH, up: 0, shield: false, cam: null, put: null, skew: null, ask: 0, last: [P.yaw, 0] }); }
  have(k) { return k === 'flash' ? this.P.flash : k === 'smoke' ? this.smoke : k === 'wedge' ? this.wedges : k === 'shield' ? Math.ceil((this.hp / TOUGH) * 100) : 1; }
  get busy() { return !!(this.cam || this.put); }
  // Down on one knee for the camera and the wedge.
  get low() { return !!(this.cam || (this.put && this.put.t < PUT - 0.15)); }
  // The shut door you stand in front of.
  door() { const P = this.P, r = P.r, s = Math.sin(P.yaw), c = Math.cos(P.yaw); let best = null, bs = 0.35; for (const D of r.doors.list) { if (D.off || D.d.open > 0.05 || Math.abs(D.y - P.y) > 0.7) continue; const dx = D.x - P.x, dz = D.z - P.z, d = Math.hypot(dx, dz); if (d > 1.5) continue; const k = (dx * s + dz * c) / (d + 0.15) - d * 0.12; if (k > bs) { bs = k; best = D; } } return best; }
  no(k, why) { this.P.r.emit('none', { k, why }); }
  // ---- the camera under the door. While you look through it you kneel, and what you turn is the camera.
  look(dt, I) {
    const P = this.P, r = P.r, C = this.cam; this.last = [I.yaw, I.pitch]; if (!C) return this.skew ? { ...I, yaw: I.yaw + this.skew[0], pitch: I.pitch + this.skew[1] } : I;
    C.t += dt; C.yaw = clamp(C.yaw + (I.yaw - C.iy), -PAN, PAN); C.pitch = clamp(C.pitch + (I.pitch - C.ip), -0.12, 1.05); C.iy = I.yaw; C.ip = I.pitch; const l = Math.hypot(I.mx || 0, I.my || 0); if (l < 0.3) C.free = 1;
    this.risk(dt, C); if (C.t > 0.35 && !C.saw) { C.saw = 1; if (C.D.block) C.D.tried = 1; } if (C.D.off || C.D.d.open > 0.03 || (C.t > 0.25 && ((C.free && l > 0.45) || I.flash || I.useTap || I.kick || I.fireTap || I.ads || I.crouchTap || I.swap || I.reload || I.tool || I.chargeTap))) this.drop();
    return { mx: 0, my: 0, lean: 0, yaw: C.hold[0], pitch: C.hold[1], nvg: I.nvg, shout: I.shout, tell: I.tell, pick: I.pick, give: I.give, focus: I.focus, tool: I.tool };
  }
  peek() {
    const P = this.P, r = P.r, D = this.door(); if (!D) { this.no('camera', 'door'); return; } const side = r.doors.side(D, P.x, P.z), e = D.d.ext ? 0.11 : r.h.T / 2 + 0.06, n = [-D.ox * side, -D.oz * side], [iy, ip] = this.last; this.cam = { D, side, t: 0, yaw: 0, pitch: 0.12, iy, ip, hold: [P.yaw, P.pitch], x: D.x + n[0] * e, y: D.y + 0.055, z: D.z + n[1] * e, base: Math.atan2(n[0], n[1]) }; P.stopLoad(); r.emit('camera', { on: true, D });
  }
  // The lens is small, but not invisible: whoever stands close and looks at the door for long asks who is there, and watches it from then on.
  risk(dt, C) { const r = this.P.r; if (C.found) return; let k = 0, who = null; for (const p of r.people) { if (p.dead || !p.armed || p.asleep || p.lurk || p.goal || p.mode !== 'idle' || Math.abs(p.y - this.P.y) > 1) continue; const dx = C.x - p.x, dz = C.z - p.z, d = Math.hypot(dx, dz); if (d > 2.6 || Math.abs(wrap(Math.atan2(dx, dz) - p.yaw - p.headYaw)) > 0.9 || r.lum(C.x, C.y + 0.1, C.z) < 0.01) continue; const [ex, ey, ez] = r.minds.eye(p); if (!r.world || r.world.ray(ex, ey, ez, (C.x - ex) / d, (C.y - ey) / d, (C.z - ez) / d, d * 0.9)) continue; const q = 1.4 - d * 0.35; if (q > k) { k = q; who = p; } } C.risk = Math.max(0, (C.risk || 0) + (k ? k : -0.4) * dt); if (who && C.risk > 3) { C.found = 1; who.known = { x: C.D.x, y: this.P.y, z: C.D.z, t: r.time, sure: 0.5 }; r.minds.wary(who); r.emit('lens', { p: who }); } }
  // Puts the camera away, wherever you were looking with it.
  drop() { const C = this.cam, P = this.P; this.put = null; if (!C) return; this.cam = null; this.skew = [C.hold[0] - this.last[0], C.hold[1] - this.last[1]]; P.r.emit('camera', { on: false, D: C.D }); P.r.emit('look', { yaw: C.hold[0], pitch: C.hold[1] }); }
  // ---- the wedge
  jam() { const P = this.P, r = P.r, D = this.door(); if (!D || D.locked) { this.no('wedge', D ? 'locked' : 'door'); return; } const side = r.doors.side(D, P.x, P.z), back = D.wedge && D.wedge.side === side; if (D.wedge && !back) { this.no('wedge', 'there'); return; } if (!back && !this.wedges) { this.no('wedge'); return; } this.put = { D, side, back, t: 0, T: PUT }; P.stopLoad(); r.emit('wedging', { D, side, back }); }
  // ---- the shield
  raise(on) { const P = this.P; if (on === this.shield) return; if (on) { if (this.hp <= 0) { this.no('shield', 'gone'); return; } this.was = P.at; this.shield = true; if (P.at !== 1 || P.sw) P.swap(1); } else { this.shield = false; if (this.was === 0 && P.at === 1 && !P.sw) P.swap(0); } P.r.emit('shield', { on }); }
  // How far it is up decides everything: walking, and whether it stops a round.
  get slow() { return 1 - 0.27 * this.up; }
  // A round that comes from the front meets the plate. It leaves your legs open while you stand, and some of it when you aim past its edge.
  stops(d, y, G) { const P = this.P; if (this.up < 0.85) return false; const l = Math.hypot(d[0], d[2]) || 1; if (-(d[0] * Math.sin(P.yaw) + d[2] * Math.cos(P.yaw)) / l < ARC) return false; if (y < 0.5 && P.eye > 1.3) return false; if (P.ads > 0.6 && P.r.rand() < 0.22) return false; this.hp = Math.max(0, this.hp - (G.balls ? 0.25 : G.chest > 45 ? 1.6 : 1)); return true; }
  broke() { if (this.hp > 0 || !this.shield) return; this.raise(false); this.up = Math.min(this.up, 0.6); this.P.r.emit('shieldgone', {}); }
  // ---- every step
  step(dt, I) {
    const P = this.P, r = P.r; if (this.shield && (P.sw ? P.sw.to : P.at) === 0) { this.shield = false; r.emit('shield', { on: false }); } if ((P.hang || P.vault) && this.shield) { this.shield = false; this.owe = this.was === 0; r.emit('shield', { on: false }); } if (this.owe) { if (this.shield || P.at !== 1) this.owe = false; else if (!P.hang && !P.vault && !P.sw && !P.rl) { this.owe = false; P.swap(0); } }
    const free = !P.tie && !P.pickD && !P.mend && !P.fix && !P.sill && !P.toss && !P.rl && !this.busy, to = !this.shield ? 0 : P.sw || !free ? 0.3 : 1; this.up += clamp(to - this.up, -dt / 0.4, dt / 0.55);
    if (I.tool && TOOLS.includes(I.tool) && I.tool !== this.on) { if (this.on === 'shield') this.raise(false); this.on = I.tool; r.emit('tool', { k: this.on }); }
    const J = this.put; if (J) { const D = J.D; J.t += dt; const l = Math.hypot(I.mx || 0, I.my || 0); if (l < 0.3) J.free = 1; if ((J.free && l > 0.45) || I.fireTap || I.ads || I.kick || I.reload || I.swap) { this.put = null; r.emit('wedgeno', { D }); } else if (D.off || D.d.open > 0.05 || r.doors.gap(D, P.x, P.z) > 1.7) this.put = null; else if (J.t >= J.T) { this.put = null; if (J.back) r.doors.unwedge(D, 'me'); else { this.wedges--; D.want = null; D.v = 0; D.d.open = 0; D.wedge = { side: J.side, n: KICKS[r.level] || 4 }; D.felt = 0; r.emit('wedgein', { D, side: J.side }); r.noise(D.x, D.y, D.z, 2, 'step', 'me'); } } }
    if (this.on === 'flash' || this.on === 'smoke') { this.ask = 0; return; } if (I.flash) this.ask = 0.45; else if (this.ask > 0) this.ask -= dt; if (!(this.ask > 0) || P.sw || P.pump || P.hang || P.vault || this.busy || P.job || (P.rl && !P.rl.ready && this.on !== 'camera')) return; this.ask = 0; P.sprint = false; this.on === 'camera' ? this.peek() : this.on === 'wedge' ? this.jam() : this.raise(!this.shield);
  }
}
