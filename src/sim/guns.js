// Every weapon you can carry, what fits on it and what that changes. Makers and names are made up.
// modes: what the fire selector offers, the first one is how it comes. A gun without them fires once a press.
export const ARMS = {
  carbine: { name: 'KR-4', kind: 'Carbine', slot: 'main', note: 'Good at everything. Goes through doors and thin walls.', modes: ['semi', 'auto'], rpm: 780, chest: 78, limb: 42, head: 400, pen: 1, mag: 30, spare: 4, hip: 0.016, tight: 0.0012, kick: 1, quick: 1, load: [1.95, 2.45], hush: 9, open: 25, away: 0.24, draw: 0.36, on: { muzzle: ['can', 'bare'], sight: ['dot', 'holo', 'iron'], grip: ['upright', 'slant', 'none'], laser: ['on', 'none'], lamp: ['on', 'none'] } },
  smg: { name: 'VX-9', kind: 'Submachine gun', tag: 'SMG', slot: 'main', note: 'Light, quick and calm in the hands. Weak through walls.', modes: ['auto', 'semi'], rpm: 920, chest: 54, limb: 30, head: 260, pen: 0.55, mag: 30, spare: 4, hip: 0.0115, tight: 0.0016, kick: 0.62, quick: 1.28, load: [1.75, 2.3], hush: 7, open: 21, away: 0.2, draw: 0.3, on: { muzzle: ['can', 'bare'], sight: ['dot', 'holo', 'iron'], grip: ['upright', 'slant', 'none'], laser: ['on', 'none'], lamp: ['on', 'none'] } },
  shotgun: { name: 'Marlow 12', kind: 'Shotgun', slot: 'main', note: 'One shot settles a room and opens a lock. Slow to load, and the whole street hears it.', pump: 0.66, rpm: 84, chest: 27, limb: 15, head: 70, pen: 0.42, balls: 9, cone: 0.034, mag: 6, spare: 18, shells: true, hip: 0.012, tight: 0.003, kick: 3.1, quick: 0.94, load: [0.42, 0.5, 0.36], hush: 28, open: 28, away: 0.26, draw: 0.38, on: { sight: ['dot', 'holo', 'iron'], lamp: ['on', 'none'] } },
  pistol: { name: 'HP-17', kind: 'Pistol', slot: 'side', note: 'Comes out faster than a new magazine goes in.', rpm: 460, chest: 46, limb: 26, head: 260, pen: 0.6, mag: 17, spare: 2, hip: 0.013, tight: 0.0022, kick: 0.95, quick: 1.4, load: [1.55, 1.85], hush: 7.5, open: 22, away: 0.16, draw: 0.22, on: { muzzle: ['bare', 'can'], sight: ['iron', 'mini'] } },
};
export const MAIN = ['carbine', 'smg', 'shotgun'];
export const SLOTS = { muzzle: 'Muzzle', sight: 'Sight', grip: 'Front grip', laser: 'Laser', lamp: 'Lamp', paint: 'Paint' };
export const PARTS = { can: 'Suppressor', bare: 'Open', dot: 'Red dot', holo: 'Open sight', iron: 'Iron sights', mini: 'Small red dot', upright: 'Upright', slant: 'Slanted', none: 'None', on: 'On' };
export const PAINTS = { black: 'Black', sand: 'Sand', olive: 'Olive', grey: 'Grey', bone: 'Bone', bare: 'Steel' };
export const VESTS = { none: { name: 'None', hit: 1, speed: 1, step: 1 }, light: { name: 'Light vest', hit: 0.74, speed: 0.965, step: 1.1 }, heavy: { name: 'Heavy vest', hit: 0.52, speed: 0.89, step: 1.3 } };
export const POUCH = { none: 'Empty', flash: 'One more flashbang', mag: 'One more magazine', charge: 'One more charge' };
// What you start with: everything that was there before there was a career.
export const KIT = () => ({ main: 'carbine', side: 'pistol', vest: 'none', pouch: 'none', fit: { carbine: { muzzle: 'can', sight: 'dot', grip: 'upright', laser: 'on', lamp: 'on', paint: 'black' }, smg: { muzzle: 'can', sight: 'dot', grip: 'upright', laser: 'on', lamp: 'on', paint: 'black' }, shotgun: { sight: 'dot', lamp: 'on', paint: 'black' }, pistol: { muzzle: 'bare', sight: 'iron', paint: 'black' } } });
// A gun with its parts on. Everything the parts change is in here.
export function fit(k, f = {}) {
  const G = { ...ARMS[k], k, fit: f }, on = G.on, m = on.muzzle ? f.muzzle || on.muzzle[0] : 'bare'; G.can = m === 'can'; G.loud = G.can ? G.hush : G.open; G.laser = on.laser ? f.laser !== 'none' : f.lamp !== 'none'; G.lamp = f.lamp !== 'none';
  if (on.grip) { if (!G.can) { G.kick *= 1.1; G.quick *= 1.06; } if (f.grip === 'slant') { G.kick *= 1.12; G.quick *= 1.13; } if (f.grip === 'none') { G.kick *= 1.26; G.quick *= 1.06; } } else if (G.can) { G.kick *= 0.9; G.quick *= 0.9; }
  if (f.sight === 'holo') G.quick *= 1.06; if (f.sight === 'iron' && G.slot === 'main') G.quick *= 1.09; if (!G.laser) { G.hip *= 1.35; G.quick *= 1.03; } if (!G.lamp) G.quick *= 1.03; return G;
}
// Four short bars for the menu, 0 to 1.
export const bars = (G) => [['Stopping power', Math.min(1, (G.chest * (G.balls || 1) * (G.balls ? 0.5 : 1)) / 125)], ['Quick to aim', Math.min(1, (G.quick - 0.7) / 1.0)], ['Easy to hold', Math.max(0.06, 1 - G.kick / (G.shells ? 3.7 : 1.55))], ['Quiet', Math.max(0.05, 1 - G.loud / 29)]];
// One weapon as it is carried into a house: what is loaded and what is in the pouches.
export const carry = (G, extra = 0) => (G.shells ? { G, k: G.k, mag: G.mag, round: true, spare: G.spare + extra * 6, mags: [], bolt: false, next: 0 } : { G, k: G.k, mag: G.mag, round: true, spare: 0, mags: Array(G.spare + extra).fill(G.mag), bolt: false, next: 0 });
