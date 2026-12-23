// Flashbangs in the air, charges on doors, and doors that have been blown in.
import * as THREE from 'three';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q4 = THREE.Quaternion, UP = new V3(0, 1, 0), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export class Kit {
  constructor(stage, cast, fx) {
    this.st = stage; this.fx = fx; this.t = 0; this.fly = []; const make = (parts) => { const sh = stage.shSet(), m = cast.picture('gear', { uSH: sh }, { VMETAL: 1 }), g = new THREE.Group(); g.userData.keep = 1; g.visible = false; for (const k of parts) { const q = new THREE.Mesh(cast.geo(k), m); q.frustumCulled = false; q.userData = { mat: m, depth: stage.depthMat, shared: 1 }; g.add(q); } stage.scene.add(g); return { g, sh, a: 0, id: 0 }; };
    this.cans = Array.from({ length: 5 }, () => make(['bang'])); this.strips = Array.from({ length: 2 }, () => make(['strip']));
  }
  hide() { for (const o of [...this.cans, ...this.strips]) o.g.visible = false; }
  clear() { this.hide(); this.fly = []; this.led = 0; }
  // Where a charge sits on a leaf: towards the handle, on the side you stand.
  spot(D, side) { const k = D.w * 0.74, n = [D.ox * side, 0, D.oz * side], ext = D.d.ext ? 0.03 : 0.022; return { x: D.hx + D.cx * k + n[0] * ext, z: D.hz + D.cz * k + n[2] * ext, top: D.y + 1.62, n }; }
  frame(dt, r, P) {
    this.t += dt; const L = r.gear?.live || [], st = this.st; this.cans.forEach((c, i) => { const q = L[i]; c.g.visible = !!q; if (!q) return; if (c.id !== q.id) { c.id = q.id; c.a = q.spin; c.y = q.id * 2.1; } if (q.rest) { const to = (Math.round((c.a - Math.PI / 2) / Math.PI) + 0.5) * Math.PI; c.a += (to - c.a) * Math.min(1, dt * 14); } else c.a = q.spin; c.g.position.set(q.x, q.y - (q.rest ? 0.012 : 0), q.z); c.g.rotation.set(c.a, q.vx || q.vz ? (c.y = Math.atan2(q.vx, q.vz)) : c.y, 0, 'YXZ'); st.airAt(q.x, q.y + 0.15, q.z, c.sh); });
    let n = 0; const strip = (D, side, k) => { const s = this.strips[n++]; if (!s) return; const q = this.spot(D, side); s.g.visible = true; s.g.position.set(q.x, q.top - 0.46 * k, q.z); s.g.rotation.set(0, Math.atan2(-q.n[0], -q.n[2]), 0); s.g.scale.set(1, k, 1); st.airAt(q.x + q.n[0] * 0.2, q.top - 0.4, q.z + q.n[2] * 0.2, s.sh); if (k === 1) { this.led -= dt; if (this.led <= 0) { this.led = 0.62; const u = [-q.n[2], q.n[0]]; this.fx.puff({ x: q.x + q.n[0] * 0.045 - u[0] * 0.015, y: q.top - 0.496, z: q.z + q.n[2] * 0.045 - u[1] * 0.015, s: 0.045, gs: 0, life: 0.16, a: 1, c: [5, 0.25, 0.12], add: 1, cell: 14, still: 1 }); } } };
    for (const D of r.doors.list) if (D.charge) strip(D, D.charge.side, 1); const j = P.job; if (j?.k === 'charge') strip(j.D, r.doors.side(j.D, P.x, P.z), clamp(j.t / j.hold, 0.07, 0.999)); for (let i = n; i < this.strips.length; i++) this.strips[i].g.visible = false;
    for (const f of this.fly) if (!f.done) this.leaf(f, dt);
  }
  // The leaf is thrown into the room and ends flat on the floor, or against whatever is behind it.
  blow(D, dir, land) { const S = this.st.doors[D.id]; if (!S || S.free) return; S.free = true; S.sh0 = null; S.piv.updateMatrixWorld(true); const c = new V3(D.x, D.y, D.z), d = new V3(...dir), H = D.d.y1 - D.d.y0; let deep = 4; for (const y of [0.35, 1, 1.7]) for (const u of [-0.3, 0, 0.3]) { const h = this.st.world.ray(D.x + dir[0] * 0.15 - dir[2] * u, D.y + y, D.z + dir[2] * 0.15 + dir[0] * u, dir[0] || 1e-9, 1e-9, dir[2] || 1e-9, 4, (b) => b.rail || b.mat === 'glass'); if (h) deep = Math.min(deep, h.t + 0.13); } const go = clamp(deep - H - 0.05, Math.min(0.3, deep * 0.25), 0.95), to = Math.asin(clamp((deep - go - 0.03) / H, 0.1, 1)); this.fly.push({ S, c, d, ax: new V3().crossVectors(UP, d).normalize(), M: S.piv.matrixWorld.clone(), go, to: Math.min(to, Math.PI / 2 - 0.012), a: 0, w: 1.2, t: 0, H, land }); S.piv.matrixAutoUpdate = false; }
  leaf(f, dt) {
    f.t += dt; f.w += (5.5 + 9 * Math.sin(f.a)) * dt; f.a += f.w * dt; if (f.a >= f.to) { f.a = f.to; if (f.w > 1.2) { if (!f.hit) { f.hit = 1; f.land?.(); for (let i = 0; i < 8; i++) this.fx.puff({ x: f.c.x + f.d.x * (f.go + Math.random() * f.H * Math.sin(f.to)), y: f.c.y + 0.06, z: f.c.z + f.d.z * (f.go + Math.random() * f.H * Math.sin(f.to)), vx: (Math.random() - 0.5) * 2, vy: 0.3, vz: (Math.random() - 0.5) * 2, s: 0.15, gs: 0.5, life: 1.6, a: 0.25, c: [0.75, 0.7, 0.62], drag: 3 }); } f.w *= -0.18; } else f.w = 0; } const s = f.go * (1 - Math.exp(-f.t * 6)), lift = 0.1 * Math.max(0, Math.sin(Math.min(1, f.t * 3) * Math.PI)); if (f.t > 2.5) f.done = true;
    const M = new M4().makeTranslation(f.c.x + f.d.x * s, f.c.y + 0.024 + lift, f.c.z + f.d.z * s).multiply(new M4().makeRotationFromQuaternion(new Q4().setFromAxisAngle(f.ax, f.a))).multiply(new M4().makeTranslation(-f.c.x, -f.c.y, -f.c.z)).multiply(f.M); f.S.piv.matrix.copy(M); f.S.piv.matrixWorldNeedsUpdate = true; const k = s + Math.sin(f.a) * f.H * 0.5; this.st.airAt(f.c.x + f.d.x * k, f.c.y + 0.3 + Math.cos(f.a), f.c.z + f.d.z * k, f.S.sh, 0.4);
  }
}
