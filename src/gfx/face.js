// What a face does: it blinks, talks, and shows fear, anger and pain. It only looks at what somebody is doing, nothing is ever decided by it. The four numbers go to the shader (uFace); the moves themselves come from tools/faces.py.
import * as THREE from 'three';
const AFRAID = { cower: 1, run: 1, held: 1, down: 0.75, yield: 1, tied: 0.6, flee: 0.7, wary: 0.45, follow: 0.4 }, ANGRY = { fight: 1, shield: 0.9, grab: 0.8, hunt: 0.45, wary: 0.35, hold: 0.3, block: 0.5, fuse: 0.4, flee: 0.2 };
export class Face {
  constructor() { this.u = { value: new THREE.Vector4(0, 0, 0, 0) }; this.t = Math.random() * 60; this.next = 1 + Math.random() * 4; this.blink = 0; this.talk = 0; this.loud = 1; this.pain = this.shock = 0; this.fear = this.anger = this.open = this.lids = 0; this.lax = 0.45 + Math.random() * 0.5; }
  says(secs, loud = 0.7) { this.talk = secs; this.loud = loud; }
  jump() { this.shock = 1; }
  hurt() { this.pain = 1; }
  step(dt, p, now) {
    this.t += dt; const t = this.t, A = p.armed && !p.mate; let fear = 0, anger = 0, open = 0, lids = 0, k = 6;
    if (p.dead) { lids = this.lax; open = 0.28; k = 3; this.talk = this.pain = 0; } else if (p.asleep || p.out) { lids = 1; open = p.out ? 0.3 : 0.1; anger = p.out ? 0.35 : 0; } else {
      if (p.mate) anger = p.foe ? 0.6 : 0.1; else if (A) { fear = ['yield', 'down', 'tied', 'flee'].includes(p.mode) ? AFRAID[p.mode] * 0.8 : 0; anger = ANGRY[p.mode] || 0; } else fear = AFRAID[p.mode] || 0;
      if (this.fearful) fear = Math.max(fear, this.fearful); if (p.daze > now) { lids = 0.95; anger = Math.max(anger, 0.7); open = 0.35; fear *= 0.3; }
      if (this.pain > 0) { this.pain -= dt * 1.3; const h = Math.min(1, this.pain * 1.6); if (h > 0) { anger = Math.max(anger, h); lids = Math.max(lids, h * 0.8); open = Math.max(open, h * 0.55); fear *= 1 - h; } }
      if (this.shock > 0) { this.shock -= dt * 1.1; const h = Math.min(1, this.shock * 2); fear = Math.max(fear, h); anger *= 1 - h; open = Math.max(open, 0.42 * h); lids = 0; k = 18; this.blink = 0; }
      if (this.talk > 0) { this.talk -= dt; open = Math.max(open, this.loud * (0.18 + 0.82 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1.7)))); k = 26; } else if (fear > 0.8) open = Math.max(open, 0.12 + 0.08 * Math.sin(t * 5)); // short breaths
      if ((this.next -= dt) < 0) { this.next = (fear > 0.5 ? 1 : 2.2) + Math.random() * 3.4; this.blink = 1; } if (this.blink > 0) { this.blink -= dt * 6; lids = Math.max(lids, Math.sin(Math.max(0, this.blink) * Math.PI)); } }
    const s = 1 - Math.exp(-dt * k), q = 1 - Math.exp(-dt * 40); this.fear += (fear - this.fear) * s; this.anger += (anger - this.anger) * s; this.open += (open - this.open) * s; this.lids += (lids - this.lids) * (p.dead ? s : q); this.u.value.set(this.lids, this.fear, this.anger, this.open);
  }
}
