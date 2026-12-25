// Which controller button does what, and where the buttons sit on a phone. Both can be changed; both are kept with the settings.
import { save, store } from './save.js';
import { B } from './pad.js';
// Every button has one job, so giving a job another button swaps the two. The menu button always pauses.
export const JOBS = [['fire', 'Fire', B.RT], ['aim', 'Aim', B.LT], ['reload', 'Reload. Hold: one shot or automatic', B.X], ['swap', 'Main gun, pistol', B.Y], ['use', 'Doors, windows, tying', B.A], ['kick', 'Kick a door in. While you aim: Focus', B.R3], ['flash', 'Use your tool. Hold: choose one', B.UP], ['charge', 'Door charge', B.DOWN], ['run', 'Run', B.L3], ['crouch', 'Crouch', B.B], ['leanL', 'Lean left', B.LEFT], ['leanR', 'Lean right', B.RIGHT], ['shout', 'Shout. Hold: orders to your team', B.RB], ['nvg', 'Night vision', B.VIEW], ['light', 'Lamp or laser. While you aim: tilt the gun', B.LB]];
const DECK = !!globalThis.window?.deck, NAMES = ['A', 'B', 'X', 'Y', ...(DECK ? ['L1', 'R1', 'L2', 'R2'] : ['LB', 'RB', 'LT', 'RT']), 'View', 'Menu', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'];
const base = () => Object.fromEntries(JOBS.map(([k, , b]) => [k, b])), sane = (q) => { const L = base(); for (const k in L) if (Number.isInteger(q?.[k])) L[k] = q[k]; const v = Object.values(L); return new Set(v).size === v.length && v.every((b) => b >= 0 && b < 16 && b !== B.MENU) ? L : base(); };
export let map = sane(save.set.pad);
export const buttonOf = (job) => NAMES[map[job]], changed = () => JOBS.some(([k, , b]) => map[k] !== b);
export function bind(job, b) { if (b === B.MENU || b < 0 || b > 15 || !(job in map)) return false; const other = Object.keys(map).find((k) => map[k] === b), was = map[job]; map = { ...map, [job]: b }; if (other && other !== job) map[other] = was; save.set.pad = map; store(); return true; }
export function unbind() { map = base(); save.set.pad = null; store(); }
// The phone's buttons: how far each one was moved, in hundredths of the screen, and how big it is.
export const place = (el, q) => { el.style.transform = q ? `translate(${q.x}vw, ${q.y}vh) scale(${q.s})` : ''; };
