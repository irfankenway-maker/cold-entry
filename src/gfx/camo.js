// The cloth your team wears, for the graphics chip: one small picture with the camouflage on its first page, badges and the skull mask on its second. All four of you and your own sleeves read the same one.
import * as THREE from 'three';
import { CAMOS, weave } from '../camos.js';
const N = 512;
// Badges, each in a square of 128 points, drawn light on dark; the shader colours nothing here.
const BADGE = [
  (g) => { g.lineWidth = 15; for (const y of [30, 56]) { g.beginPath(); g.moveTo(26, y + 34); g.lineTo(64, y); g.lineTo(102, y + 34); g.stroke(); } },
  (g) => { g.beginPath(); g.arc(64, 54, 34, 0, 7); g.fill(); g.fillRect(44, 76, 40, 30); dark(g, () => { g.beginPath(); g.ellipse(50, 58, 10, 12, 0.2, 0, 7); g.ellipse(78, 58, 10, 12, -0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(64, 70); g.lineTo(58, 82); g.lineTo(70, 82); g.fill(); for (const x of [53, 62, 71]) g.fillRect(x, 90, 4, 18); }); },
  (g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 18 : 46; g.lineTo(64 + Math.cos(a) * r, 67 + Math.sin(a) * r); } g.fill(); },
  (g) => { g.beginPath(); for (const p of [[74, 14], [32, 72], [60, 72], [50, 114], [98, 50], [68, 50]]) g.lineTo(...p); g.fill(); },
  (g) => { g.beginPath(); g.moveTo(64, 18); g.bezierCurveTo(72, 42, 106, 52, 104, 76); g.bezierCurveTo(102, 96, 78, 96, 69, 82); g.lineTo(78, 110); g.lineTo(50, 110); g.lineTo(59, 82); g.bezierCurveTo(50, 96, 26, 96, 24, 76); g.bezierCurveTo(22, 52, 56, 42, 64, 18); g.fill(); },
  (g) => { g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 32, 0, 7); g.stroke(); for (const [x, y] of [[64, 14], [64, 90], [14, 64], [90, 64]]) x === 64 ? g.fillRect(60, y, 8, 24) : g.fillRect(x, 60, 24, 8); g.beginPath(); g.arc(64, 64, 6, 0, 7); g.fill(); },
  (g) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(64 + s * 8, 44 + i * 12); g.quadraticCurveTo(64 + s * 34, 34 + i * 11, 64 + s * (54 - i * 9), 28 + i * 16); g.quadraticCurveTo(64 + s * 34, 48 + i * 13, 64 + s * 8, 53 + i * 12); g.fill(); } g.beginPath(); g.arc(64, 36, 8, 0, 7); g.fill(); g.fillRect(59, 40, 10, 56); },
  (g) => { g.beginPath(); g.ellipse(64, 82, 27, 22, 0, 0, 7); g.fill(); for (const [x, y, a] of [[30, 56, -0.4], [50, 34, -0.12], [78, 34, 0.12], [98, 56, 0.4]]) { g.beginPath(); g.ellipse(x, y, 10, 15, a, 0, 7); g.fill(); } },
];
const dark = (g, f) => { const s = g.fillStyle; g.fillStyle = '#17181a'; f(); g.fillStyle = s; };
// The print on the balaclava, seen from the front: 256 points are 26 cm, the eyes are 100 points from the top. Red is how much of the light print, the rest stays knitted.
function bones(g) {
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(60, 92); g.bezierCurveTo(48, 20, 208, 20, 196, 92); g.bezierCurveTo(206, 128, 190, 140, 178, 146); g.bezierCurveTo(176, 172, 170, 196, 160, 214); g.quadraticCurveTo(128, 232, 96, 214); g.bezierCurveTo(86, 196, 80, 172, 78, 146); g.bezierCurveTo(66, 140, 50, 128, 60, 92); g.fill();
  g.fillStyle = '#000'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 32, 102, 27, 25, s * 0.25, 0, 7); g.fill(); g.beginPath(); g.moveTo(128 + s * 2, 128); g.quadraticCurveTo(128 + s * 16, 142, 128 + s * 12, 152); g.lineTo(128 + s * 2, 147); g.fill(); g.beginPath(); g.moveTo(128 + s * 50, 150); g.quadraticCurveTo(128 + s * 36, 168, 128 + s * 40, 204); g.lineTo(128 + s * 60, 190); g.fill(); }
  g.fillRect(90, 180, 76, 5); for (let i = -4; i <= 4; i++) { const x = 128 + i * 9.2; g.fillRect(x - 1.6, 163 + Math.abs(i) * 1.2, 3.2, 36 - Math.abs(i) * 2.4); }
  g.globalAlpha = 0.35; g.lineWidth = 2; g.strokeStyle = '#000'; for (const L of [[150, 34, 144, 52, 152, 62], [92, 44, 100, 58, 94, 70]]) { g.beginPath(); g.moveTo(L[0], L[1]); g.lineTo(L[2], L[3]); g.lineTo(L[4], L[5]); g.stroke(); } g.globalAlpha = 1;
}
export class Cloth {
  constructor(r) {
    this.data = new Uint8Array(N * N * 8); const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#17181a'; g.fillRect(0, 0, N, N); BADGE.forEach((f, i) => { g.save(); g.translate((i % 4) * 128, Math.floor(i / 4) * 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); g.fillStyle = g.strokeStyle = '#4a4a44'; g.lineWidth = 4; g.strokeRect(5, 5, 118, 118); g.fillStyle = g.strokeStyle = '#c9c5b4'; f(g); g.restore(); }); g.save(); g.translate(0, 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); bones(g); g.restore(); this.data.set(g.getImageData(0, 0, N, N).data, N * N * 4);
    const t = (this.t = new THREE.DataArrayTexture(this.data, N, N, 2)); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy()); this.r = r; this.id = null;
  }
  // Puts this camouflage on everybody.
  set(id) { if (this.id === id) return; this.id = id; this.data.set(weave(CAMOS.find((c) => c.id === id) || CAMOS[0], N), 0); this.t.needsUpdate = true; this.r.initTexture(this.t); }
}
const small = new Map();
// A piece of the cloth as a picture for a button.
export function swatch(id, n = 96) { if (small.has(id)) return small.get(id); const N2 = 256, a = weave(CAMOS.find((c) => c.id === id), N2), c = document.createElement('canvas'); c.width = N2; c.height = N2; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(a.buffer), N2, N2), 0, 0); const d = document.createElement('canvas'); d.width = n * 2; d.height = n; d.getContext('2d').drawImage(c, 0, 40, 200, 100, 0, 0, n * 2, n); const u = d.toDataURL('image/jpeg', 0.86); small.set(id, u); return u; }
