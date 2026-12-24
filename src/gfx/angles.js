// Where a replay is seen from: your own eyes, the eyes of somebody in your team, or from above with the roof off.
import * as THREE from 'three';
import { clamp, wrap } from '../sim/rules.js'; import { isDay } from '../house/hours.js'; import { CREW } from '../sim/team.js';
const V3 = THREE.Vector3, CUT = 1.32, TOP = 2.3, HUGE = 1e4, quiet = new Set(['reload', 'shell', 'shelloff', 'pump', 'swap', 'mode', 'stopload', 'hurt', 'land', 'dazed', 'bash', 'shield', 'shieldhit', 'shieldgone', 'camera', 'shellin', 'dry', 'job', 'toss']);
// The colours of the rings under people, seen from above.
const RING = { me: [0.75, 0.95, 1], mate: [0.12, 0.5, 1], armed: [1, 0.16, 0.08], calm: [0.95, 0.75, 0.3] };
export class Angles {
  constructor(view) {
    this.v = view; const st = (this.st = view.st); this.kind = 'me'; this.turn = 0; this.tip = 1.05; this.far = 1; this.mid = new V3();
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: { k: (this.glow = { value: 1 }) }, vertexShader: 'in vec4 iC; out vec2 q; out vec4 c; void main() { q = uv * 2. - 1.; c = iC; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'in vec2 q; in vec4 c; uniform float k; layout(location=0) out vec4 o; void main() { float r = length(q), a = smoothstep(.98, .9, r) * smoothstep(.72, .8, r) + .16 * smoothstep(.98, .2, r); vec2 p = vec2(abs(q.x), -q.y); if (c.a > .5) a = max(a, smoothstep(.03, .0, p.x + (p.y - 1.) * .62) * step(.78, p.y)); o = vec4(c.rgb * k * a, a); }' });
    const N = 48; this.C = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute('iC', this.C); this.rings = new THREE.InstancedMesh(g, m, N); this.rings.frustumCulled = false; this.rings.count = 0; this.rings.visible = false; this.rings.renderOrder = 4; this.rings.userData = { mat: m, glass: 1, noShadow: 1, keep: 1, shared: 1 }; st.scene.add(this.rings);
    this.caps = null; this.capF = -1; this.capM = new THREE.MeshBasicMaterial({ color: 0x0b0d0e }); this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
  }
  // r: the raid that is shown. The player gets a body for it, dressed like the team.
  start(r) { this.r = r; this.kind = 'me'; this.turn = 0; this.tip = 1.05; this.far = 1; this.ghost = { ...CREW[1], ghost: true, mate: true, armed: true, gun: 'carbine', x: 0, y: 0, z: 0, yaw: 0, hp: 100, dead: false, mode: 'mate', clip: 'ready', cs: 1, hold: 'low', aimYaw: 0, aimPitch: 0, headYaw: 0, headPitch: 0, legYaw: 0, lean: 0, kneel: 0, moving: 0, dir: 0, away: true, step: () => {} }; this.stand = null; this.floor = -1; this.eyeY = 0; }
  stop() { this.go('me'); this.rings.count = 0; this.rings.visible = false; this.wipe(); this.r = this.ghost = null; }
  wipe() { if (this.caps) { this.st.scene.remove(this.caps); this.caps.geometry.dispose(); this.caps = null; } this.capF = -1; }
  get other() { return this.kind !== 'me'; } get above() { return this.kind === 'above'; }
  // me, above, or 0 to 2 for somebody in the team
  go(kind) {
    this.kind = kind; const st = this.st, v = this.v; this.st.post.first = true; this.stand = null; this.floor = -1; if (this.ghost) this.ghost.away = kind === 'me'; if (kind !== 'above') { st.over = null; st.U.uCut.value = st.U.uLid.value = HUGE; if (this.amb) { st.U.uAmb.value.copy(this.amb); this.amb = null; } this.rings.visible = false; if (this.caps) this.caps.visible = false; } else if (!this.amb) { this.amb = st.U.uAmb.value.clone(); }
    if (!this.r) return; v.hd.hold(); v.hd.w.away = 0; if (typeof kind === 'number') { const m = this.r.team.list[kind], P = this.r.me, main = P.guns.find((g) => g.G.slot !== 'side') || P.w, G = main.G, kit = P.kit; this.m = m; this.stand = { m, vx: 0, vz: 0, ads: 0, sprint: false, crouch: false, lean: 0, kx: 0, ky: 0, eye: 1.62, hang: null, vault: null, tools: { up: 0, low: false, cam: null, put: null }, focus: { e: 0, hand: 1, on: false }, daze: 0, block: 0, busyHands: false, pickD: null, side: 0, toss: null, bolt: false, at: P.guns.indexOf(main), kit, w: main, G, ir: true, torch: false, job: null, head() { return [this.x, this.y + this.eye, this.z]; }, get beam() { return this.nvg && G.laser; }, get dead() { return m.out && m.flat; } }; this.copy(1); }
    this.v.nv = kind !== 'above' && (this.stand || this.r.me).nvg ? 1 : 0; this.v.deadT = this.r.me.dead && kind === 'me' ? 9 : 0; v.hurtK = 0; this.v.shake = 0;
  }
  // The teammate whose eyes these are, in the words the view uses for the player.
  copy(k) { const S = this.stand, m = S.m, s = m.clip === 'crouch' || m.kneel || m.duck ? 1.08 : m.out ? 0.5 : 1.62; S.eye += (s - S.eye) * k; S.x = m.x; S.y = m.y; S.z = m.z; S.yaw = m.yaw + m.aimYaw + (m.hold === 'aim' ? 0 : m.headYaw * 0.6); S.pitch = m.hold === 'aim' ? m.aimPitch : m.headPitch * 0.6; S.speed = m.moving || 0; S.hp = 100; S.crouch = s < 1.2; S.sprint = m.clip === 'run'; S.busyHands = !!m.out; S.block += ((m.hold === 'aim' ? 0 : 0.32) - S.block) * k; S.nvg = !isDay(this.r.h.time) && !(this.r.power && this.r.lit); }
  // What happened, told for the one who watches: from other eyes the player is just one of the team.
  tell(k, o) {
    const g = this.ghost, P = this.r.me; if (!this.other) return o; if (quiet.has(k)) return null; const ev = { ...o };
    if (o?.who === 'me') { if (k === 'shot' || k === 'trace') { ev.who = g; const b = this.v.bodies.get(g), p = b?.seen ? [b.muzzle.x, b.muzzle.y, b.muzzle.z] : [P.x + Math.sin(P.yaw) * 0.5, P.y + P.eye - 0.12, P.z + Math.cos(P.yaw) * 0.5]; ev.from = o.from || p; ev.dir ||= P.aim(); if (b && k === 'shot') b.kick = 1; } else if (k === 'step') { ev.who = g; ev.x = P.x; ev.y = P.y; ev.z = P.z; } }
    else if (k === 'shot' && o.who === this.stand?.m) { ev.who = 'me'; ev.k = this.stand.G.k; }
    else if (k === 'trace' && o.who === this.stand?.m) ev.who = 'me';
    return k === 'dead' ? null : ev;
  }
  // Before a frame is drawn: the player's own body does what the player did.
  before(dt) {
    const g = this.ghost, P = this.r.me; if (!g) return; if (this.stand) this.copy(1 - Math.exp(-dt * 9)); const sp = Math.hypot(P.vx, P.vz), mv = sp > 0.25 && !P.dead; g.x = P.x; g.y = P.y; g.z = P.z; g.yaw = P.yaw; g.aimPitch = P.pitch; g.hold = P.sprint || P.busyHands || P.block > 0.5 || P.pickD || P.tie ? 'low' : 'aim'; g.moving = mv ? sp : 0; g.dir = mv ? Math.atan2(P.vx, P.vz) : P.yaw; let a = mv ? wrap(g.dir - P.yaw) : 0, back = 1; if (Math.abs(a) > 1.8) { a = wrap(a + Math.PI); back = -1; } g.legYaw += (clamp(a, -1.1, 1.1) - g.legYaw) * Math.min(1, dt * 8); g.clip = mv ? (P.sprint ? 'run' : P.crouch ? 'crouch' : 'creep') : P.crouch ? 'crouch' : 'ready'; g.cs = mv ? (back * sp) / { run: 3.4, crouch: 1.1, creep: 1.2 }[g.clip] : g.clip === 'crouch' ? 0 : 1; if (P.dead && !g.dead) this.fall();
  }
  // The player went down: so does the body.
  fall() { const g = this.ghost, P = this.r.me; g.dead = true; this.v.event('die', { p: g, push: 2.4, dir: [-Math.sin(P.yaw), 0, -Math.cos(P.yaw)], at: [P.x, P.y + 1.2, P.z] }); }
  // After winding: whoever is down already lies still.
  settle() { if (!this.r.me.dead) return; const g = this.ghost, P = this.r.me; if (g.dead) return; g.away = false; g.x = P.x; g.y = P.y; g.z = P.z; g.yaw = P.yaw; this.fall(); const b = this.v.bodies.get(g); for (let i = 0; i < 70; i++) b?.update(1 / 30); g.away = this.kind === 'me'; }
  // The player's lamp shines from the body, not from the hands of whoever watches.
  beam() { const P = this.r.me, W = this.W ||= { lamp: new V3(), dir: new V3(), muzzle: new V3(), laser: new V3(), port: new V3() }, [x, y, z] = P.head(), [a, b, c] = P.aim(); W.dir.set(a, b, c); for (const k of ['lamp', 'muzzle', 'laser', 'port']) W[k].set(x + a * 0.35, y - 0.1 + b * 0.35, z + c * 0.35); return W; }
  // Stands above the house. The walls are cut off just over the tables, so every room of that floor lies open.
  place(dt, cam) {
    dt = Math.max(dt, this.real || 0); // the camera also moves while the picture stands still
    const st = this.st, h = this.r.h, P = this.r.me, U = st.U, day = isDay(h.time), out = this.r.outside(P), f = clamp(Math.round((P.y - 0.4) / h.FH + 0.02), 0, h.n - 1); if (f !== this.floor) { const first = this.floor < 0; this.floor = f; if (!first) this.v.blink = 0.7; st.over = new Set(h.rooms.filter((q) => q.f <= f).map((q) => q.id)); st.over.add(h.rooms.length).add(st.nB); this.cap(f); if (first) this.mid.set(P.x, f * h.FH, P.z); }
    const y = f * h.FH; U.uCut.value = y + CUT; U.uLid.value = y + TOP; const side = h.land || h.big || (h.sg && !h.flat) ? 3.4 : 0.31; U.uPlot.value.set(-side, h.flat ? -2.2 : -3.6, h.W + side, h.D + (this.r.outside(P) && P.z > h.D ? 6 : h.flat ? 0.6 : 3.4)); U.uAmb.value.copy(this.amb).add(day ? new V3(0.05, 0.055, 0.06) : new V3(0.034, 0.044, 0.062)); void out;
    const k = 1 - Math.exp(-dt * 2.6), cx = h.W / 2, cz = h.D / 2; this.mid.x += (P.x * 0.72 + cx * 0.28 - this.mid.x) * k; this.mid.z += (P.z * 0.72 + cz * 0.28 - this.mid.z) * k; this.mid.y += (y - this.mid.y) * (1 - Math.exp(-dt * 6));
    const fov = 34, tall = 10.5 * this.far, d = tall / 2 / Math.tan((fov * Math.PI) / 360) / Math.min(1, cam.aspect / 1.25), c = Math.cos(this.tip), s = Math.sin(this.tip); cam.position.set(this.mid.x - Math.sin(this.turn) * c * d, this.mid.y + 0.5 + s * d, this.mid.z - Math.cos(this.turn) * c * d); cam.position.x -= Math.sin(this.turn) * 0.09 * tall; cam.position.z -= Math.cos(this.turn) * 0.09 * tall; cam.rotation.set(-this.tip, this.turn + Math.PI, 0); cam.fov = fov; cam.updateMatrixWorld(); cam.updateProjectionMatrix(); this.ring();
  }
  ring() {
    const R = this.rings, y = this.floor * this.r.h.FH, a = this.C.array; let n = 0; for (const [p] of this.v.bodies) { if (p.away || p.dead || p.y > y + 1.9 || n >= 48 || p.y < y - 1.7) continue; const c = p.ghost ? RING.me : p.mate ? RING.mate : p.armed && !p.tied ? RING.armed : RING.calm, s = p.ghost ? 0.98 : 0.84, k = p.tied || p.out ? 0.35 : 1; this.m4.compose(this.at_ ||= new V3(), this.q.setFromEuler(this.e.set(0, p.yaw + Math.PI, 0)), this.one ||= new V3()); this.at_.set(p.x, p.y + 0.03, p.z); this.one.set(s, 1, s); this.m4.compose(this.at_, this.q, this.one); R.setMatrixAt(n, this.m4); a[n * 4] = c[0] * k; a[n * 4 + 1] = c[1] * k; a[n * 4 + 2] = c[2] * k; a[n * 4 + 3] = p.tied || p.out ? 0 : 1; n++; } R.count = n; R.visible = true; R.instanceMatrix.needsUpdate = this.C.needsUpdate = true; this.glow.value = isDay(this.r.h.time) ? 0.75 : 0.055;
  }
  // The dark tops of the walls where they are cut.
  cap(f = this.floor) {
    this.wipe(); if (f < 0) return; this.capF = f; const h = this.r.h, y = f * h.FH + CUT - 0.004, P = [], I = []; for (const b of this.st.world.b) { if (b.off || b.out || b.y0 > y || b.y1 < y || !/brick|stud|wood|metal|tile|cloth/.test(b.mat) || b.rail || b.step || b.x1 < -1 || b.z1 < -1 || b.x0 > h.W + 1 || b.z0 > h.D + 1) continue; const n = P.length / 3, l = b.item === undefined ? 0 : -0.012, e = b.item === undefined ? 0 : 0.004; P.push(b.x0 + e, y + l, b.z0 + e, b.x0 + e, y + l, b.z1 - e, b.x1 - e, y + l, b.z1 - e, b.x1 - e, y + l, b.z0 + e); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeBoundingSphere(); this.capM.color.setRGB(...(isDay(h.time) ? [0.055, 0.06, 0.065] : [0.0035, 0.0045, 0.006])); this.caps = new THREE.Mesh(g, this.capM); this.caps.matrixAutoUpdate = false; this.caps.userData = { mat: this.capM, noShadow: 1, shared: 1, glass: 1 }; this.st.scene.add(this.caps);
  }
}
