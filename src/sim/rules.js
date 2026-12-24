// Numbers that decide how hard a raid is, and the rating at the end. No drawing in this folder: tests run it without a screen.
export const LEVELS = {
  easy: { name: 'Recruit', hurt: 0.5, notice: 0.6, react: 1.5, aim: 1.5, tau: 1.6, heal: 100, extra: 0, more: 1, mate: 0.4, yield: 1.5, hunt: 0.6, mult: 0.7, note: 'They are slower and you can take a few hits.' },
  normal: { name: 'Operator', hurt: 1, notice: 1, react: 1, aim: 1, tau: 1.15, heal: 55, extra: 1, more: 1, mate: 0.6, yield: 1, hunt: 1, mult: 1, note: 'One or two hits drop anyone, you included.' },
  hard: { name: 'Veteran', hurt: 1.25, notice: 1.25, react: 0.82, aim: 0.82, tau: 0.9, heal: 0, extra: 2, more: 1, mate: 0.75, yield: 0.85, hunt: 1.25, mult: 1.3, note: 'More of them, quicker to fire, and wounds stay.' },
  real: { name: 'Real', hurt: 2.6, notice: 1.4, react: 0.72, aim: 0.75, tau: 0.8, heal: 0, extra: 2, more: 1, mate: 1, yield: 0.8, hunt: 1.4, mult: 1.6, note: 'One hit can end it. No dot on the screen, no ammo count.' },
};
export const GUNS = { carbine: { rpm: 780, chest: 78, limb: 42, head: 400, mag: 30 }, rifle: { rpm: 600, chest: 56, limb: 30, head: 130 }, pistol: { rpm: 260, chest: 38, limb: 22, head: 90 } };
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; }, turn = (a, b, m) => { const d = wrap(b - a); return a + clamp(d, -m, m); };
export const GRADES = { S: 0.93, A: 0.78, B: 0.6, C: 0.38 };
// What the raid was worth. s: {time, shots, hits, hurt, tied, armed, calm, calmHurt, calmDead, wrong, dead, level, noticed}
export function rate(s) {
  const L = LEVELS[s.level] || LEVELS.normal, rows = [], add = (name, v, note) => { v = Math.round(v); rows.push({ name, v, note }); return v; }; let t = 0;
  t += add('Cleared', s.dead ? 0 : 400); const par = 60 + (s.looked ?? s.rooms) * 14 + (s.late || 0) * 45; t += add('Speed', s.dead ? 0 : clamp((par * 2 - s.time) / par, 0, 1) * 150, `${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`); const acc = s.shots ? s.hits / s.shots : 1; t += add('Shooting', s.dead ? 0 : clamp(acc / 0.6, 0, 1) * 150, s.shots ? `${Math.round(acc * 100)}% on target` : 'no shots'); t += add('Taken alive', s.tied * 60, s.tied ? `${s.tied} of ${s.armed}` : 'none'); t += add('Unhurt', s.dead ? 0 : clamp(1 - s.hurt / 100, 0, 1) * 120, s.hurt ? `lost ${Math.round(Math.min(s.hurt, 100))}` : 'not a scratch');
  if (s.calm) t += add('Residents safe', (s.calm - s.calmHurt) * 60, `${s.calm - s.calmHurt} of ${s.calm}`); if (s.calmHurt) t += add('Resident shot', -s.calmHurt * 300 - s.calmDead * 200, `${s.calmHurt}`); if (s.wrong) t += add('Shot after giving up', -s.wrong * 250, `${s.wrong}`); if (s.mates) t += add('Team safe', s.dead ? 0 : Math.max(0, s.mates - (s.downs || 0)) * 40, s.downs ? `${s.downs} went down` : 'all on their feet'); if (s.team) t += add('Hit your own team', -Math.min(4, s.team) * 100, `${s.team}`);
  // The grade looks at how well it was done. Clearing the house is only the start.
  t = Math.max(0, t); const max = 150 + 150 + 120 + s.calm * 60 + Math.min(1, s.armed) * 60 + (s.mates || 0) * 40, k = (t - (s.dead ? 0 : 400)) / max; let g = s.dead ? 'F' : k >= GRADES.S ? 'S' : k >= GRADES.A ? 'A' : k >= GRADES.B ? 'B' : k >= GRADES.C ? 'C' : 'D'; if (!s.dead && (s.calmDead || s.wrong > 1)) g = 'D'; else if (!s.dead && (s.calmHurt || s.wrong) && 'SAB'.includes(g)) g = 'C'; return { rows, total: Math.round(t * L.mult), grade: g, mult: L.mult, k };
}
