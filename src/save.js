// What is remembered between visits: settings, and two separate sets of progress, one for the career and one for Free Play.
const KEY = 'cold-entry', P = () => ({ xp: 0, raids: 0, cleared: 0, tied: 0, orders: 0, streak: 0, best: {}, seed: 0, done: 0, kit: null, mood: 'normal', place: 'any', mission: 'any', men: 0, time: 'night', sky: 'any', way: 'front', seen: 1, tale: null, told: [] });
const BASE = () => ({ set: { level: 'normal', team: true, soft: false, quality: 'auto', limit: 60, phos: 'green', blood: true, bright: 1, fov: 62, vol: 0.8, mus: 0.6, subs: true, look: 1, aim: 1, help: 1, invert: false, crouch: 'tap', aimHold: true, lean: true, focus: true, buzz: true, pad: null, sticks: false, thumbs: {}, lefty: false, sel: {} }, mode: 'career', career: P(), free: P(), tips: {} });
// Before 0.3.0 there was one set of records and no career. Those houses count: they become the start of one.
export function upgrade(q) { const B = BASE(), o = { ...B, set: { ...B.set, ...q.set }, tips: { ...q.tips }, mode: q.mode === 'free' ? 'free' : 'career', career: { ...B.career, ...q.career }, free: { ...B.free, ...q.free } }; if (!q.career && (q.raids || q.seed)) { const C = o.career; for (const k of ['raids', 'cleared', 'tied', 'streak', 'best', 'seed']) if (q[k] !== undefined) C[k] = q[k]; C.xp = Math.min(6000, (C.cleared || 0) * 600); } return o; }
let q = {}; try { q = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') || {}; } catch { q = {}; }
export const save = upgrade(q), prof = () => save[save.mode]; let t = 0;
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
export const store = () => { clearTimeout(t); t = setTimeout(write, 250); }; globalThis.addEventListener?.('pagehide', write);
// Clears both sets of progress and the hints. Settings stay.
export function wipe() { const B = BASE(); save.career = B.career; save.free = B.free; save.tips = {}; save.mode = 'career'; write(); }
