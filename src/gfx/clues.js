// Draws what the story left lying about (sim/clues.js): one mesh for each piece, made by tools/clues.py, lit by the room it is in and only drawn while that room can be seen.
import * as THREE from 'three'; import { BIG, PIECES } from '../sim/clues.js';
const GOAL = new Set(['book', 'papers', 'phone', 'case', 'cold', 'drive', 'plate']);
const fileOf = (k) => (GOAL.has(k) ? 'goal' : BIG.has(k) ? 'store' : 'clue');
const LIT = { screens: 1, radio: 2 };
// A soft dark patch under each piece, so that it stands on the floor and does not float.
const PLANE = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); PLANE.userData = { keep: 1 };
// Where the tacks go when it hangs: one in each corner of the map, one at the top of each photo.
const TACKS = { chart: [[-0.275, -0.196], [0.275, -0.196], [-0.275, 0.196], [0.275, 0.196]], prints: [[-0.121, -0.073], [-0.023, -0.089], [0.05, -0.098], [0.144, -0.037], [-0.051, -0.002], [0.026, 0.016]] }, LOOSE = new Set(['bolts', 'cards', 'cash', 'bench', 'prints', 'passports', 'pills']);
const under = (t) => {
  const [w, d] = PIECES[t.k], big = BIG.has(t.k), g = big ? 0.16 : 0.03, m = new THREE.Mesh(PLANE, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uS: { value: new THREE.Vector4(w / 2, d / 2, g, big ? 0.72 : LOOSE.has(t.k) ? 0.12 : 0.45) }, uR: { value: t.k === 'drum' ? w / 2 : big ? 0.1 : 0.03 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'uniform vec4 uS; out vec2 p; void main() { vec2 s = uS.xy + uS.z; p = position.xz * 2. * s; gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, 0., p.y, 1.); }', fragmentShader: 'precision highp float; uniform vec4 uS; uniform float uR; in vec2 p; layout(location = 0) out vec4 o; void main() { vec2 q = abs(p) - uS.xy + uR + uS.z * .35; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uR, a = 1. - smoothstep(-uS.z * .5, uS.z * 1.3, d); o = vec4(0., 0., 0., a * a * uS.w); }' }));
  m.userData = { shared: 1, keep: 1, noShadow: 1, glass: 1 }; m.renderOrder = 1; m.frustumCulled = false; return m;
};
export class ClueSet {
  constructor(stage, cast) { this.st = stage; this.c = cast; this.on = []; this.turn = 0; }
  clear() { this.turn++; for (const q of this.on) { this.st.scene.remove(q.m, q.s, ...q.more); q.m.userData.mat.dispose(); q.s.material.dispose(); } this.on = []; }
  // Nothing waits for them: they are in a room deep in the house, and there long before you are.
  async start(r) {
    this.clear(); const L = r.clues?.things || [], turn = this.turn; if (!L.length) return; const files = [...new Set(L.map((t) => fileOf(t.k)))], ok = new Map(await Promise.all(files.map(async (f) => [f, f === 'goal' ? await this.c.need('goal').then(() => !!this.c.tex.goal) : await this.c.pack(f)]))); if (turn !== this.turn) return;
    for (const t of L) { const f = fileOf(t.k); if (!ok.get(f)) continue; const sh = this.st.shSet(), mat = this.c.picture(f, { uSH: sh }, { VMETAL: 1, ...(LIT[t.k] ? { LIT: LIT[t.k] } : {}) }), m = new THREE.Mesh(this.c.geo(f === 'goal' ? t.k : `${f}.${t.k}`), mat); m.userData = { mat, depth: this.st.depthMat, shared: 1, keep: 1 }; m.position.set(t.x, t.y + 0.002, t.z); m.rotation.set(t.pin ? Math.PI / 2 : 0, t.yaw, 0, 'YXZ'); m.visible = false; const s = under(t); s.position.copy(m.position); s.rotation.copy(m.rotation); s.visible = false; const more = (t.pin ? (TACKS[t.k] || []).map(([x, z]) => ['tack', x, t.k === 'chart' ? 0.001 : 0.004, z]) : t.k === 'chart' ? [['pencil', 0, 0, 0]] : []).map(([k, x, y, z]) => { const o = new THREE.Mesh(this.c.geo(`clue.${k}`), mat); o.userData = { mat, depth: this.st.depthMat, shared: 1, keep: 1, noShadow: 1 }; o.rotation.copy(m.rotation); o.position.set(x, y, z).applyEuler(m.rotation).add(m.position); o.visible = false; return o; }); this.st.scene.add(m, s, ...more); const q = { m, s, t, sh, more }; this.air(q, 1); this.on.push(q); }
  }
  // The light it stands in. Under a window the air just above it is in the sun while the piece itself is not, so a second place, a step into the room, has a say: the darker of the two counts.
  air(q, k) {
    const st = this.st, t = q.t, R = st.h.rooms[t.room], A = this.a_ || (this.a_ = st.shSet()), B = this.b_ || (this.b_ = st.shSet()), y = t.y + t.h + 0.2, dx = (R.x0 + R.x1) / 2 - t.x, dz = (R.z0 + R.z1) / 2 - t.z, l = Math.max(Math.hypot(dx, dz), 1);
    st.airAt(t.x, y, t.z, A, 1, t.room); st.airAt(t.x + (dx / l) * 0.8, y, t.z + (dz / l) * 0.8, B, 1, t.room); const sum = (s) => s.value[0].x + s.value[0].y + s.value[0].z, C = sum(A) < sum(B) ? A : B, e = sum(C) / 3, top = BIG.has(t.k) ? 0.17 : 0.3, g = e > top ? (top + (e - top) * 0.3) / e : 1; q.e = e; for (let i = 0; i < 4; i++) q.sh.value[i].lerp(C.value[i].multiplyScalar(g), k);
  }
  frame(dt) { const st = this.st; for (const q of this.on) { q.m.visible = q.s.visible = !st.seen || st.seen.has(q.t.room); for (const o of q.more) o.visible = q.m.visible; if (q.m.visible) this.air(q, Math.min(1, dt * 6)); } }
}
