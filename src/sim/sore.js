// Where somebody is hurt, and what it does to him: a leg makes him limp, the belly bends him over, an arm makes his aim unsteady for longer. He holds the wound whenever that hand is free.
import { clamp } from './rules.js';
// part: head, chest, leg or arm. at: where the round went in.
export function hurtAt(p, part, at, dmg) {
  const S = p.sore || (p.sore = { leg: 0, arm: 0, gut: 0, side: 1, where: null }), k = clamp(dmg / 55, 0.35, 1), side = at ? ((at[0] - p.x) * -Math.cos(p.yaw) + (at[2] - p.z) * Math.sin(p.yaw) > 0 ? -1 : 1) : 1; // 1 is his left
  if (part === 'leg') { S.leg = Math.min(1, S.leg + k); S.side = side; S.where = 'leg'; } else if (part === 'arm') { S.arm = Math.min(1, S.arm + k); S.hand = side; S.where = 'arm'; } else if (part !== 'head') { S.gut = Math.min(1, S.gut + k * 0.8); S.where = S.where === 'leg' ? 'leg' : 'gut'; }
  return S;
}
// How much of his usual speed is left. running: a man with a bad leg cannot run at all.
export function slow(p, v) { const S = p.sore; if (!S || !(S.leg || S.gut)) return v; const w = v * (1 - 0.24 * S.gut); return S.leg ? Math.min(w * (1 - 0.3 * S.leg), 2.5 - 0.75 * S.leg) : w; }
