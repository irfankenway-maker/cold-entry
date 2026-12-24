// Draws the house: loads the packed models and surfaces, keeps one mesh per room, decides what can be seen, and runs the lights and camera.
import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { openLib } from './lib.js';
import { Build } from './build.js';
import { Post } from './post.js';
import { VERT, FRAG, DEPTH_FRAG, DEPTH_VERT, GLASS_FRAG } from './shader.js';
import { shell, leaf, plain, isLamp } from '../house/shell.js';
import { fan } from '../house/estate.js';
import { solids, World } from '../house/solid.js';
import { SIZE, ROWS } from '../light/charts.js';
import { NY, PW, air } from '../light/bake.js';
import { named } from '../files.js';
const V3 = THREE.Vector3;
export class Stage {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' })); r.setPixelRatio(1); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = true; r.info.autoReset = false; r.setClearColor(new THREE.Color(0.0035, 0.0045, 0.0075), 1);
    this.cam = new THREE.PerspectiveCamera(72, 1.7, 0.03, 60); this.cam.rotation.order = 'YXZ'; this.scene = new THREE.Scene(); this.scene.matrixAutoUpdate = true; this.sh = 1024; this.scale = 1; this.samples = 4;
    const v = (x) => ({ value: x }), arr = () => v([new V3(), new V3(), new V3()]);
    this.U = { uSpP: v(new V3()), uSpD: v(new V3(0, 0, 1)), uSpC: v(new V3()), uSpK: v(new THREE.Vector4(0.42, Math.cos(0.42), 0, 0)), uSpM: v(new THREE.Matrix4()), uShadow: v(null), uShT: v(1 / 1024), uVp: arr(), uVn: arr(), uVc: arr(), uFlP: v(new V3()), uFlC: v(new V3()), uTime: v(0), uNvg: v(0), uAmb: v(new V3()), uLight: v(null), uAir: v(null), uAirS: v(new V3(NY, 0, 0)) };
    this.spot = new THREE.PerspectiveCamera(48, 1, 0.06, 16); this.shadow(1024); this.post = new Post(r, this.U); this.lamps = []; this.doors = []; this.dyn = []; this.hand = v(new THREE.Matrix4()); this.shadowOn = true;
    this.lightTex = new THREE.DataTexture(new Uint16Array(SIZE * ROWS * 4), SIZE, ROWS, THREE.RGBAFormat, THREE.HalfFloatType); this.lightTex.minFilter = this.lightTex.magFilter = THREE.LinearFilter; this.U.uLight.value = this.lightTex;
  }
  shadow(n) { this.sh = n; this.srt?.dispose(); this.srt?.depthTexture?.dispose(); this.srt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const d = (this.srt.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType)); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.r.initRenderTarget(this.srt); this.U.uShadow.value = d; this.U.uShT.value = 1 / n; }
  async load(base, progress = () => {}) {
    const files = ['tex/big.col.ktx2', 'tex/big.nor.ktx2', 'tex/small.col.ktx2', 'tex/small.nor.ktx2'], size = [17.2, 10.4, 2.6, 1.7], got = [0, 0, 0, 0], tick = () => progress(got.reduce((a, b, i) => a + b * size[i], 0) / 31.9), k = new KTX2Loader().setTranscoderPath(base + 'basis/').detectSupport(this.r); k.setWorkerLimit(4);
    const [j, b, ...T] = await Promise.all([fetch(base + named('data/props.json')).then((r) => r.json()), fetch(base + named('data/props.bin')).then((r) => r.arrayBuffer()), ...files.map((f, i) => k.loadAsync(base + named(f), (e) => { got[i] = e.total ? e.loaded / e.total : 0; tick(); }))]);
    const an = Math.min(8, this.r.capabilities.getMaxAnisotropy()); T.forEach((t, i) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = i < 2 ? an : 2; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = i % 2 ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.needsUpdate = true; this.r.initTexture(t); }); this.tex = T; this.lib = openLib(j, b); this.ktx = k;
  }
  // set: 1 = large surfaces, 0 = small things. kind: 'room' (own light picture) or 'move'.
  mat(kind, set, own = {}, def = {}, o = {}) {
    const T = this.tex, u = { ...this.U, uCol: { value: T[set ? 0 : 2] }, uNor: { value: T[set ? 1 : 3] }, uGlow: { value: new V3() }, uDim: { value: 0.12 }, ...own }; const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: u, defines: { ...(kind === 'room' ? { ROOM: 1 } : { MOVES: 1 }), ...def }, ...o }); return m;
  }
  get depthMat() { return this._dm || (this._dm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG, side: THREE.DoubleSide, colorWrite: false })); }
  get depthSkin() { return this._ds || (this._ds = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG, side: THREE.DoubleSide, colorWrite: false, name: 'depthskin' })); }
  depthCut(tex, k) { const C = this._dc || (this._dc = {}); return C[k] || (C[k] = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG, uniforms: { uCol: { value: tex } }, defines: { CUT: 1 }, side: THREE.DoubleSide, colorWrite: false })); }
  mesh(b, m, name) { const a = b.arrays ? b.arrays() : b, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(a.n, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(a.u, 2)); g.setAttribute('aMat', new THREE.BufferAttribute(a.m, 4)); g.setAttribute('aTint', new THREE.BufferAttribute(a.t, 4, true)); g.setAttribute('aLm', new THREE.BufferAttribute(a.l, 2, true)); g.setIndex(new THREE.BufferAttribute(a.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); const q = new THREE.Mesh(g, m); q.name = name; q.userData.mat = m; return q; }
  clear() { for (const o of [...this.scene.children]) { if (o.userData.keep) continue; this.scene.remove(o); o.traverse((k) => { if (!k.geometry?.userData.keep) k.geometry?.dispose(); if (k.userData.mat && !k.userData.shared) k.userData.mat.dispose(); }); } this.rooms = []; this.lamps = []; this.doors = []; }
  // Keeps one spare of every surface type, so a new house never has to prepare them again.
  hold() { if (this.kept) return; const g = (this.kept = new THREE.Group()), K = new Set(); g.visible = false; g.userData.keep = 1; this.scene.traverse((o) => { const m = o.userData.mat; if (!m?.isShaderMaterial || o.userData.shared) return; const k = JSON.stringify(m.defines) + m.fragmentShader.length + m.side + m.transparent; if (K.has(k)) return; K.add(k); const c = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: m.uniforms, defines: { ...m.defines }, side: m.side, transparent: m.transparent, depthWrite: m.depthWrite }), q = o.isSkinnedMesh ? null : new THREE.Mesh(o.geometry.clone(), c); if (q) { q.geometry.userData.keep = 1; g.add(q); } }); this.scene.add(g); }
  setHouse(h) {
    this.clear(); this.h = h; const lib = this.lib, s = shell(h, lib), nR = h.rooms.length; this.world = new World(solids(h)); this.boxes = []; for (let i = 0; i <= nR; i++) this.boxes.push([new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()]);
    const own = (i) => ({ uBox0: { value: this.boxes[i][0] }, uBox1: { value: this.boxes[i][1] }, uBox2: { value: this.boxes[i][2] } });
    this.rooms = [...h.rooms.map((q, i) => ({ i, q, meshes: [], doors: [] })), { i: nR, q: null, meshes: [], doors: [] }];
    const put = (i, b, m, glass) => { if (!b.count) return; const q = this.mesh(b, m, 'room' + i); q.matrixAutoUpdate = false; if (glass) { q.userData.glass = 1; q.renderOrder = 5; } this.scene.add(q); this.rooms[i].meshes.push(q); };
    for (let i = 0; i < nR; i++) { put(i, s.big[i], this.mat('room', 1, own(i))); put(i, s.small[i], this.mat('room', 0, own(i))); put(i, s.glass[i], new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: GLASS_FRAG, uniforms: { ...this.U, ...own(i) }, defines: { ROOM: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide }), true); }
    put(nR, s.street, this.mat('room', 1, { ...own(nR), uDim: { value: h.sg ? 0.45 : 0.12 }, uGlow: { value: h.sg ? new V3(3, 3, 3) : new V3(3.4, 1.45, 0.34) } })); put(nR, s.yard, this.mat('room', 0, own(nR)));
    this.fans = (h.fans || []).map((f) => { const [turn, stay] = fan(lib, f.kind), sh = this.shSet(), g = new THREE.Group(), q = [turn, stay].map((b) => { const m = this.mesh(b, this.mat('move', 1, { uSH: sh }), 'fan'); g.add(m); this.rooms[f.room].meshes.push(m); return m; }); g.position.set(f.x, f.y, f.z); q[0].rotation.y = f.a; this.scene.add(g); return { f, q: q[0], sh, v: f.on ? 1 : 0 }; });
    for (const it of h.items) if (isLamp(it.k)) { const b = new Build(); b.prop(lib, it.k, 0, 0, 0, 0); const sh = this.shSet(), g = { value: new V3() }, m = this.mat('move', lib.items[it.k][4], { uSH: sh, uGlow: g }, it.k === 'tv' ? { SCREEN: 1 } : {}, it.k === 'tv' ? {} : { side: THREE.DoubleSide }), q = this.mesh(b, m, it.k); q.position.set(it.x, it.y, it.z); q.rotation.y = it.r; this.scene.add(q); const L = h.lamps.find((l) => l.item === it || (!l.item && !l.tv && l.main && l.room === it.room && /flush|ceiling/.test(it.k))); this.lamps.push({ it, q, sh, g, L, room: it.room }); this.rooms[it.room].meshes.push(q); }
    for (const d of h.doors) if (d.kind !== 'arch') {
      const w = d.s1 - d.s0, wet = [d.a, d.b].some((k) => k >= 0 && ['bathroom', 'wc'].includes(h.rooms[k].type)), b = h.sg ? plain(lib, w, d.y1 - d.y0, { kind: d.kind === 'front' ? 'front' : d.steel ? 'steel' : wet ? 'wet' : '', color: h.facade.door, leaf: h.look.leaf, brass: h.seed % 3 === 0 }) : leaf(lib, w, d.y1 - d.y0, { front: d.kind === 'front', color: d.kind === 'front' ? h.facade.door : undefined, brass: d.kind === 'front' || h.seed % 3 === 0, wood: d.kind === 'door' && h.seed % 4 === 1 }), sh = this.shSet(), q = this.mesh(b, this.mat('move', 1, { uSH: sh }), 'door' + d.id), piv = new THREE.Group(), hs = d.hinge ? d.s1 : d.s0, off = d.ext ? d.at - 0.03 : d.at + d.into * (h.T / 2 - 0.022);
      piv.add(q); d.axis === 'x' ? piv.position.set(off, d.y0, hs) : piv.position.set(hs, d.y0, off); this.scene.add(piv); this.doors[d.id] = { d, piv, q, sh, base: d.axis === 'z' ? (d.hinge ? Math.PI : 0) : d.hinge ? Math.PI / 2 : -Math.PI / 2, dir: this.swing(d) }; for (const k of [d.a, d.b]) this.rooms[k < 0 ? nR : k].meshes.push(q);
    }
    for (const d of h.doors) { const A = d.a < 0 ? nR : d.a, B = d.b < 0 ? nR : d.b, y = [d.y0, d.y1], P = []; for (const s of [d.s0, d.s1]) for (const k of y) P.push(d.axis === 'x' ? new V3(d.at, k, s) : new V3(s, k, d.at)); this.rooms[A].doors.push({ to: B, d, P }); this.rooms[B].doors.push({ to: A, d, P }); }
    for (const w of h.windows) { const r = w.a < 0 ? w.b : w.a, P = []; for (const s of [w.s0, w.s1]) for (const k of [w.y0, w.y1]) P.push(w.axis === 'x' ? new V3(w.at, k, s) : new V3(s, k, w.at)); this.rooms[r].doors.push({ to: nR, w, P }); this.rooms[nR].doors.push({ to: r, w, P }); }
    const halls = h.rooms.filter((q) => q.st).sort((a, b) => a.f - b.f); for (let i = 0; i + 1 < halls.length; i++) { this.rooms[halls[i].id].doors.push({ to: halls[i + 1].id }); this.rooms[halls[i + 1].id].doors.push({ to: halls[i].id }); }
    for (const D of this.doors) if (D) this.turn(D.d.id, D.d.open);
    return s;
  }
  // Which way the leaf turns around y when it opens into the room on side `into`.
  swing(d) { return d.axis === 'z' ? (d.hinge ? 1 : -1) * d.into : (d.hinge ? -1 : 1) * d.into; }
  // Doors that were blown in hang again.
  mend() { for (const D of this.doors) if (D?.free) { D.free = false; D.piv.matrixAutoUpdate = true; D.piv.updateMatrix(); D.piv.matrixWorldNeedsUpdate = true; } }
  turn(id, a) { const D = this.doors[id]; if (D && !D.free) D.piv.rotation.y = D.base + D.dir * a; }
  shSet() { return { value: [new V3(0.02, 0.02, 0.02), new V3(), new V3(), new V3()] }; }
  roomAt(x, y, z) { const h = this.h; if (x < 0 || x > h.W || z < -0.12 || z > h.D || y < -0.5) return h.rooms.length; const f = Math.max(0, Math.min(h.n - 1, Math.floor((y + 0.05) / h.FH))); for (const q of h.rooms) if (q.f === f && x >= q.x0 && x <= q.x1 && z >= q.z0 - (q.z0 < 0.01 ? 0.2 : 0) && z <= q.z1) return q.id; return h.rooms.length; }
  setLight(m) {
    this.air_ = m.sh; this.pr = m.pr; this.lightTex.image.data.set(m.lm); this.lightTex.needsUpdate = true;
    if (!this.airTex || this.airTex.image.height !== m.PH) { this.airTex?.dispose(); const t = (this.airTex = new THREE.Data3DTexture(m.vol, PW, m.PH, NY * 4)); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; this.U.uAir.value = t; } else this.airTex.image.data = m.vol; this.airTex.needsUpdate = true;
    m.pr.forEach((r, i) => { const [a, b, c] = this.boxes[i]; a.set(r.x0, r.z0, r.y0, 1 / (r.x1 - r.x0)); b.set(1 / (r.z1 - r.z0), 1 / (r.y1 - r.y0), 0, 0); c.set((r.X + 0.5) / PW, (r.Y + 0.5) / m.PH, (r.nx - 1) / PW, (r.nz - 1) / m.PH); }); this.fresh = true;
  }
  airAt(x, y, z, sh, k = 1, room = this.roomAt(x, y, z)) { if (!this.pr) return; const v = air(this.pr[room], this.air_, x, y, z, this._a || (this._a = new Float32Array(12))); for (let i = 0; i < 4; i++) { const s = sh.value[i]; s.x += (v[i * 3] - s.x) * k; s.y += (v[i * 3 + 1] - s.y) * k; s.z += (v[i * 3 + 2] - s.z) * k; } }
  refresh() {
    if (!this.pr) return; const on = this.on || this.h.lamps.map((l) => l.on);
    for (const l of this.lamps) { this.airAt(l.it.x, l.it.y + 0.3, l.it.z, l.sh, 1, l.room); const lit = l.L && on[l.L.id], c = l.L?.color; if (l.it.k === 'tv') l.g.value.set(...(lit ? [0.24, 0.32, 0.46] : [0, 0, 0])); else lit ? l.g.value.set(c[0], c[1], c[2]).multiplyScalar((l.it.k === 'lamp_flush' ? 1.8 : 1.15) * (l.L.power + 0.4)) : l.g.value.set(0, 0, 0); }
    for (const f of this.fans || []) this.airAt(f.f.x, f.f.y - 0.35, f.f.z, f.sh, 1, f.f.room);
    const A = new Float32Array(12); for (const D of this.doors) { if (!D || D.free) continue; const d = D.d, m = (d.s0 + d.s1) / 2, y = d.y0 + 1, n = d.axis === 'x' ? [1, 0, 0] : [0, 0, 1], E = [1, -1].map((s) => { const x = d.axis === 'x' ? d.at + s * 0.35 : m, z = d.axis === 'x' ? m : d.at + s * 0.35, r = s > 0 ? d.b : d.a, v = air(this.pr[r < 0 ? this.h.rooms.length : r], this.air_, x, y, z, A), o = []; for (let k = 0; k < 3; k++) o.push(Math.max(v[k] * 0.15, v[k] + 2 * s * (v[3 + k] * n[0] + v[9 + k] * n[2]))); return o; }); const s = D.sh.value; s[0].set(...E[0].map((v, k) => (v + E[1][k]) / 2)); const dif = E[0].map((v, k) => (v - E[1][k]) / 4); s[1].set(...dif.map((v) => v * n[0])); s[2].set(0, 0, 0); s[3].set(...dif.map((v) => v * n[2])); D.n = n; D.sh0 = [s[0].clone(), ...[1, 3].map((i) => s[i].clone())]; }
    this.fresh = false;
  }
  // Rooms that can be seen from a place through open doors, windows and the stairwell.
  see(cam) {
    const start = this.roomAt(cam.position.x, cam.position.y, cam.position.z), seen = new Set(), v = new V3(), M = this._m || (this._m = new THREE.Matrix4()); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const go = (i, R, deep, from) => { seen.add(i); if (deep > 7) return; for (const p of this.rooms[i].doors) { if (p.to === from) continue; let q = R; if (p.P) { if (p.d && p.d.kind !== 'arch' && !(p.d.open > 0.015)) continue; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, near = false; for (const c of p.P) { v.copy(c).applyMatrix4(cam.matrixWorldInverse); if (v.z > -0.35) { near = true; break; } v.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } if (near) { const b = p.P.every((c) => v.copy(c).applyMatrix4(cam.matrixWorldInverse).z > 0.4); if (b) continue; } else { q = [Math.max(R[0], x0), Math.max(R[1], y0), Math.min(R[2], x1), Math.min(R[3], y1)]; if (q[2] <= q[0] || q[3] <= q[1]) continue; } } go(p.to, q, deep + 1, i); } };
    go(start, [-1.05, -1.05, 1.05, 1.05], 0, -1); return seen;
  }
  // Bounced gun light: a few rays find where the beam lands, and those places shine back.
  bounce(room = 0) {
    const U = this.U, p = U.uSpP.value, d = U.uSpD.value, C = U.uSpC.value; if (C.x + C.y <= 0) { for (const c of U.uVc.value) c.set(0, 0, 0); return; } const up = Math.abs(d.y) > 0.9 ? new V3(1, 0, 0) : new V3(0, 1, 0), a = new V3().crossVectors(d, up).normalize(), b = new V3().crossVectors(a, d), R = U.uSpK.value.x, G = [[0, 0, 0, 0.35], [0.24, 0, 0, 0.2], [-0.24, 0, 0, 0.2], [0, 0.3, 1, 0.15], [0, -0.3, 1, 0.15], [0.62, 0.2, 2, 0.12], [-0.62, 0.2, 2, 0.12], [0.1, -0.7, 2, 0.12]], S = [0, 1, 2].map(() => ({ p: new V3(), n: new V3(), c: new V3(), w: 0 }));
    for (const [x, y, g, w] of G) { const v = d.clone().addScaledVector(a, x * R).addScaledVector(b, y * R).normalize(), h = this.world.ray(p.x, p.y, p.z, v.x, v.y, v.z, 14, (q) => q.rail || q.mat === 'glass'); if (!h) continue; const t = h.t - 0.03, m = h.b.mat, al = m === 'stud' || m === 'brick' ? [0.5, 0.46, 0.4] : m === 'floor' ? (h.n[1] < 0 ? [0.55, 0.53, 0.5] : [0.28, 0.2, 0.14]) : m === 'cloth' ? [0.32, 0.28, 0.24] : m === 'tile' || m === 'metal' ? [0.55, 0.55, 0.54] : [0.24, 0.17, 0.11], s = S[g]; s.p.addScaledVector(new V3(p.x + v.x * t, p.y + v.y * t, p.z + v.z * t), w); s.n.addScaledVector(new V3(...h.n), w); s.c.x += al[0] * w; s.c.y += al[1] * w; s.c.z += al[2] * w; s.w += w; }
    S.forEach((s, i) => { if (s.w) { s.p.divideScalar(s.w); s.n.normalize(); } U.uVp.value[i].copy(s.p); U.uVn.value[i].copy(s.n); U.uVc.value[i].copy(s.c).multiply(C).multiplyScalar(0.17); });
  }
  size(w, h) { this.W = w; this.H = h; this.cam.aspect = w / h; this.r.setSize(w, h, false); this.apply(); }
  apply() { const k = this.scale; this.post.size(Math.max(16, Math.round((this.W * k) / 2) * 2), Math.max(16, Math.round((this.H * k) / 2) * 2), this.samples); }
  render(dt) {
    const { r, cam, U, scene } = this; r.info.reset(); if (this.fresh) this.refresh(); for (const f of this.fans || []) if (f.v) f.q.rotation.y += Math.min(dt || 0, 0.1) * 11; cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const seen = (this.seen = this.see(cam)); for (const R of this.rooms) for (const m of R.meshes) m.visible = false; for (const i of seen) for (const m of this.rooms[i].meshes) m.visible = true;
    for (const D of this.doors) if (D && D.sh0) { const c = Math.cos(D.piv.rotation.y - D.base); D.sh.value[1].copy(D.sh0[1]).multiplyScalar(c); D.sh.value[3].copy(D.sh0[2]).multiplyScalar(c); }
    if (U.uSpC.value.x + U.uSpC.value.y <= 0) this.bounce(); else {
      const s = this.spot, p = U.uSpP.value, d = U.uSpD.value; s.position.copy(p); s.up.set(Math.abs(d.y) > 0.95 ? 1 : 0, Math.abs(d.y) > 0.95 ? 0 : 1, 0); s.lookAt(p.x + d.x, p.y + d.y, p.z + d.z); s.fov = THREE.MathUtils.radToDeg(U.uSpK.value.x * 2) + 1; s.updateProjectionMatrix(); s.updateMatrixWorld(); U.uSpM.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse); this.bounce();
      const sw = []; scene.traverseVisible((o) => { if (o.isMesh || o.isPoints) { sw.push(o); if (o.userData.glass || o.userData.noShadow) { o.userData.v = 1; o.visible = false; } else o.material = o.userData.depth || this.depthMat; } }); const cc = r.autoClear; r.autoClear = true; r.setRenderTarget(this.srt); r.render(scene, s); r.autoClear = cc; for (const o of sw) { if (o.userData.v) { o.userData.v = 0; o.visible = true; } else o.material = o.userData.mat; }
    }
    r.setRenderTarget(this.post.main); r.clear(); r.render(scene, cam); this.post.run(cam, dt);
  }
}
