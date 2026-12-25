// What kind of person a resident is, and how upset he or she is. One stands like stone, one runs and hides, one wants to know who you are, one does not follow what you say, one lies down unasked. Always the same person in the same raid, and nobody can tell by the face.
import { clamp } from './rules.js';
export const NATURES = [['stone', 0.24], ['meek', 0.2], ['panic', 0.2], ['proud', 0.18], ['muddled', 0.18]];
const NEED = { stone: 0.6, meek: 0.5, panic: 1.5, proud: 2.1, muddled: 1.3 }; // how much telling it takes
const dice = (a, b) => { let t = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b + 11) | 0, 0x85ebca6b)) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export class Nature {
  constructor(p, seed) { this.p = p; let x = dice(seed, p.id * 5); this.k = 'stone'; for (const [k, w] of NATURES) { if (x < w) { this.k = k; break; } x -= w; } this.d = dice(seed, p.id * 5 + 1); this.upset = 0.15 + 0.3 * dice(seed, p.id * 5 + 2); this.told = 0; this.askAt = 0; this.asked = false; }
  scare(k) { this.upset = clamp(this.upset + k, 0, 1); }
  // Somebody is in the room and he sees him. Returns the mode, or nothing for what everybody does.
  meets(m) {
    const p = this.p; if (this.upset > 0.8 || p.sore?.where) return null; if (this.k === 'proud') { p.mode = 'argue'; p.t = 0; m.say(p, 'who', 6); return 1; }
    if (this.k === 'panic') { p.nd = 1; m.flee(p); if (p.path) { p.mode = 'run'; m.say(p, 'scream', 9, 1); return 1; } return null; }
    p.mode = 'freeze'; p.t = 0; if (this.k === 'meek') this.lie = m.r.time + 1 + 1.4 * this.d; else if (this.k === 'muddled') m.say(p, 'plead', 6, 1); return 1;
  }
  // Told to get off a bed or a chair: some get up and stay standing.
  first() { if (this.n || NEED[this.k] < 1) return false; this.n = 1; this.told = 0.9; return true; }
  // An order. Said calmly with the gun lowered it counts for more; a muzzle in the face makes the frightened freeze and the proud louder. The third time everybody does it.
  order(m, gun, mate) {
    const p = this.p; this.n = (this.n || 0) + 1; this.told += gun && !mate ? 0.95 : mate ? 1.1 : 1.6; if (gun && !mate) this.scare(0.08); else this.scare(-0.25); if (this.told >= NEED[this.k] || this.n >= 3) { m.down(p); m.say(p, this.k === 'proud' || this.k === 'muddled' ? 'okay' : 'plead', 4); return; }
    if (p.mode === 'run') return; if (p.mode === 'cower' && this.k === 'panic') { m.say(p, 'sob', 5); return; } p.path = null; p.t = 0; p.mode = this.k === 'proud' ? 'argue' : 'freeze'; p.spoke = -99; m.say(p, this.k === 'proud' ? 'argue' : this.k === 'muddled' ? 'what' : 'plead', 2.5);
  }
  step(m, dt) {
    const p = this.p, r = m.r; this.upset = Math.max(0.1, this.upset - dt * 0.012); if (this.lie && r.time > this.lie) { this.lie = 0; if (p.mode === 'freeze') { m.down(p); m.say(p, 'okay', 4); } }
    if (p.mode === 'argue') { if (this.upset > 0.85) { p.mode = 'cower'; p.t = 0; m.say(p, 'scream', 9, 1); } else if (p.t > 5 && p.sees && !this.asked) { this.asked = true; m.say(p, 'argue', 4); } else if (p.t > 12 && !p.sees) p.mode = 'cower'; }
    // Lying there while it has been quiet for a while, he wants to know what is going on.
    if ((p.mode === 'down' || p.mode === 'tied') && !this.wondered) { if (p.dist < 5 && this.upset < 0.6) this.askAt += dt; if (this.askAt > 7 + 9 * this.d) { this.wondered = true; m.say(p, 'ask', 12, 1); } }
  }
}
