// The printed people of the shooting house: a picture on a cut-out of plywood, on a steel foot, with the holes you put in it. They turn, slide, shake and fall as the simulation says.
import * as THREE from 'three'; import { Build } from './build.js'; import { BOARDS } from '../sim/boards.js';
const V3 = THREE.Vector3, V2 = THREE.Vector2, q8 = (c) => c.map((v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255))), WHITE = q8([1, 1, 1]), THICK = 0.012;
export class Targets {
  constructor(stage, cast) { this.st = stage; this.c = cast; this.kinds = new Map(); this.L = []; this.pool = []; }
  // The two drawings of one printed person: the front, and the plywood behind it with its foot.
  shape(k) {
    let q = this.kinds.get(k); if (q) return q; const B = BOARDS[k], C = B.P.map(([x, y]) => new V2(x, y)), up = THREE.ShapeUtils.area(C) > 0, P = up ? B.P : [...B.P].reverse(), T = THREE.ShapeUtils.triangulateShape(P.map(([x, y]) => new V2(x, y)), []), [x0, y0, x1, y1] = B.box, [u0, v0, u1, v1] = B.uv, g = new THREE.BufferGeometry(), n = P.length;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(([x, y]) => [x, y, THICK / 2]), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(P.flatMap(() => [0, 0, 127, 0])), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(([x, y]) => [u0 + ((x - x0) / (x1 - x0)) * (u1 - u0), v0 + ((y - y0) / (y1 - y0)) * (v1 - v0)]), 2)); g.setIndex(T.flat()); g.userData.keep = 1;
    const b = new Build(), S = (name, rough = 1, metal = 0) => ({ L: [this.st.lib.layers[name], Math.min(255, rough * 127), metal * 255, 0], size: this.st.lib.tile[name] || 1 }), ply = S('ply'), s = 1 / ply.size, wood = S('boards', 1.1), al = S('metal', 1, 0.7), grey = q8([0.2, 0.2, 0.21]), z = -THICK / 2, a = b.count;
    for (const [x, y] of P) b.v(x, y, z, 0, 0, -1, x * s, -y * s, ply.L, WHITE); for (const t of T) b.i.push(a + t[0], a + t[2], a + t[1]); for (let i = 0; i < n; i++) { const p = P[i], q2 = P[(i + 1) % n], dx = q2[0] - p[0], dy = q2[1] - p[1], l = Math.hypot(dx, dy) || 1; b.quad([[p[0], p[1], z], [q2[0], q2[1], z], [q2[0], q2[1], -z], [p[0], p[1], -z]], [dy / l, -dx / l, 0], [[0, i * 0.03], [0.01, i * 0.03], [0.01, i * 0.03 + 0.03], [0, i * 0.03 + 0.03]], ply.L, q8([0.5, 0.36, 0.2])); }
    const top = B.neck * 0.78; b.box(B.hips * 0 - 0.022, 0.02, z - 0.03, 0.022, top, z, wood, WHITE); const f = new Build(); f.box(-0.24, 0.0, -0.016, 0.24, 0.022, 0.016, al, grey); for (const x of [-0.2, 0.2]) f.box(x - 0.016, 0, -0.17, x + 0.016, 0.018, 0.17, al, grey); for (const x of [-0.045, 0.045]) f.box(x - 0.006, 0.02, -0.03, x + 0.006, 0.1, 0.03, al, grey); q = { g, back: b, foot: f, B }; this.kinds.set(k, q); return q;
  }
  make(k) {
    const i = this.pool.findIndex((q) => q.k === k); if (i >= 0) return this.pool.splice(i, 1)[0]; const st = this.st, S = this.shape(k), sh = st.shSet(), m = this.c.picture('boards', { uSH: sh }), root = new THREE.Group(), body = new THREE.Group(), front = new THREE.Mesh(S.g, m), back = st.mesh(S.back, st.mat('move', 1, { uSH: sh })), foot = st.mesh(S.foot, st.mat('move', 1, { uSH: sh })); front.userData = { mat: m, depth: st.depthMat, shared: 1 }; for (const o of [back, foot]) { o.userData.shared = 1; o.geometry.userData.keep = 1; o.position.set(0, 0, 0); } root.userData.keep = 1;
    body.add(front, back); body.position.y = 0.024; root.add(body, foot); st.scene.add(root); return { k, sh, root, body };
  }
  start(r) {
    for (const q of this.L) { q.root.visible = false; if (q.rail) q.rail.visible = false; this.pool.push(q); } this.L = []; const R = r.range; if (!R) return; this.c.need('boards');
    this.L = R.list.map((b) => { const q = this.make(b.b); q.b = b; q.root.visible = true; if (b.kind === 'slide') { if (!q.rail) { const B = new Build(), m = { L: [this.st.lib.layers.metal, 120, 170, 0], size: 1 }; for (const z of [-0.05, 0.04]) B.box(-1, 0, z, 1, 0.012, z + 0.01, m, q8([0.4, 0.4, 0.42])); q.rail = this.st.mesh(B, this.st.mat('move', 1, { uSH: q.sh })); q.rail.geometry.userData.keep = 1; q.rail.userData.keep = q.rail.userData.shared = 1; this.st.scene.add(q.rail); } q.rail.visible = true; q.rail.position.set(b.x0, b.y + 0.001, b.z0); q.rail.rotation.y = b.face; q.rail.scale.x = b.run + 0.24; } else if (q.rail) q.rail.visible = false; this.pose(q); this.st.airAt(b.x + Math.sin(b.face) * 0.3, b.y + 1.1, b.z + Math.cos(b.face) * 0.3, q.sh); return q; });
  }
  pose(q) { const b = q.b, k = b.max ? b.a / b.max : 0, y = b.face + b.edge + b.twist * k, a = b.down ? -b.way * b.a : -b.rock, key = `${b.x.toFixed(4)},${b.z.toFixed(4)},${y.toFixed(4)},${a.toFixed(4)}`; if (key === q.key) return; q.key = key; q.moved = (q.moved || 0) + 1; q.root.position.set(b.x, b.y, b.z); q.root.rotation.y = y; q.body.rotation.x = a; q.root.updateMatrixWorld(true); }
  // Which drawing belongs to a target, for the holes in it.
  of(b) { return this.L.find((q) => q.b === b); }
  frame(dt, r) {
    if (!r.range) return; const st = this.st, k = Math.min(1, dt * 6); for (const q of this.L) { const b = q.b, see = !st.seen || st.seen.has(b.room); q.root.visible = see; if (q.rail && b.kind === 'slide') q.rail.visible = see; this.pose(q); if (see) { const s = b.down ? 0 : 0.3; st.airAt(b.x + Math.sin(b.face) * s, b.y + (b.down && b.max > 1.2 ? 0.35 : 1.1), b.z + Math.cos(b.face) * s, q.sh, k, b.room); } }
  }
}
