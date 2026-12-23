// What is remembered between visits: settings, records and which hints have been shown.
const KEY = 'cold-entry', BASE = { set: { level: 'normal', team: true, soft: false, quality: 'auto', limit: 60, phos: 'green', blood: true, bright: 1, fov: 62, vol: 0.8, subs: true, look: 1, aim: 1, help: 1, invert: false, crouch: 'tap', aimHold: true, lean: true, buzz: true }, best: {}, raids: 0, cleared: 0, tied: 0, streak: 0, tips: {}, seed: 0 };
let q = {}; try { q = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { q = {}; }
export const save = { ...structuredClone(BASE), ...q, set: { ...BASE.set, ...q.set } }; let t = 0;
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window */ } };
export const store = () => { clearTimeout(t); t = setTimeout(write, 250); }; addEventListener('pagehide', write);
export function wipe() { const s = save.set; Object.assign(save, structuredClone(BASE)); save.set = s; write(); }
