// What you and your team wear: which pieces there are, which groups of the soldier's model make up each choice (tools/kit.py), and what was picked. Nothing here draws or saves, so tests can run it.
import { CAMOS } from './camos.js';
import { locked } from './career.js';
// slot, its name, and what there is: key and name.
export const SLOTS = [
  ['who', 'Face', [['s4', 'Lim'], ['s5', 'Hale'], ['s6', 'Boateng'], ['s7', 'Cole']]], ['build', 'Build', [['lean', 'Lean'], ['fit', 'Fit'], ['strong', 'Strong'], ['broad', 'Broad'], ['stocky', 'Stocky'], ['heavy', 'Heavy']]],
  ['head', 'Headgear', [['high', 'Light helmet'], ['full', 'Full helmet'], ['boonie', 'Jungle hat'], ['peak', 'Cap'], ['back', 'Cap back'], ['beanie', 'Beanie'], ['bare', 'Nothing']]], ['ears', 'Headset', [['on', 'Headset'], ['off', 'None']]],
  ['nvg', 'Night vision', [['quad', 'Four tubes'], ['dual', 'Two tubes'], ['mono', 'One tube']]], ['eyes', 'Eyes', [['none', 'Nothing'], ['glasses', 'Dark glasses'], ['goggles', 'Goggles']]], ['face', 'Face cover', [['bare', 'Nothing'], ['knit', 'Balaclava'], ['skull', 'Skull balaclava'], ['half', 'Hard mask'], ['gas', 'Respirator'], ['paint', 'Face paint']]], ['neck', 'Neck', [['none', 'Nothing'], ['scarf', 'Scarf']]],
  ['vest', 'Vest', [['slim', 'Slim carrier'], ['carrier', 'Plate carrier'], ['heavy', 'Heavy carrier'], ['rig', 'Chest rig']]], ['back', 'Back', [['none', 'Nothing'], ['pack', 'Small pack'], ['large', 'Large pack'], ['water', 'Water pack'], ['tools', 'Door tools']]], ['radio', 'Radio', [['on', 'Large radio'], ['off', 'None']]],
  ['pads', 'Pads', [['none', 'None'], ['soft', 'Soft knee pads'], ['hard', 'Hard knee pads'], ['arms', 'All pads']]], ['legs', 'Thighs', [['none', 'Holster only'], ['straps', 'Straps'], ['cans', 'With smoke']]], ['badge', 'Badge', [['chevron', 'Chevron'], ['skull', 'Skull'], ['star', 'Star'], ['bolt', 'Lightning'], ['spade', 'Spade'], ['cross', 'Crosshair'], ['wing', 'Wings'], ['paw', 'Paw']]],
  ['gloves', 'Gloves', [['black', 'Black'], ['green', 'Green'], ['tan', 'Tan'], ['grey', 'Grey'], ['red', 'Red']]], ['boots', 'Boots', [['black', 'Black'], ['green', 'Green'], ['tan', 'Tan'], ['brown', 'Brown'], ['grey', 'Grey']]],
];
// The same for all four of you: the camouflage, and what the webbing and the hats are made of.
export const SHARED = [['web', 'Vests and pouches', [['match', 'To match'], ['camo', 'Camouflage'], ['black', 'Black'], ['green', 'Green'], ['tan', 'Tan'], ['grey', 'Grey']]], ['cover', 'Helmets, hats', [['camo', 'Camouflage'], ['match', 'To match'], ['black', 'Black'], ['green', 'Green'], ['tan', 'Tan'], ['grey', 'Grey']]], ...[['alpha', 'Shoulders: you, Moss'], ['bravo', 'Shoulders: Tully, Finch']].map(([k, n]) => [k, n, [['blue', 'Blue'], ['green', 'Green'], ['white', 'White'], ['yellow', 'Yellow'], ['orange', 'Orange'], ['red', 'Red'], ['pink', 'Pink'], ['off', 'Off']]])];
// The thin strips that glow on their shoulders, so you can tell the two pairs apart. Finch has two.
export const GLOW = { blue: '#45adff', green: '#3dff6e', white: '#f2f4ff', yellow: '#ffd21f', orange: '#ff7a1a', red: '#ff2f2a', pink: '#ff4fc3', off: null };
export const glowOf = (w, m) => GLOW[w[m === 'me' || m === 's1' ? 'alpha' : 'bravo']] || null;
export const ringOf = (w, m) => (['blue', 'green', 'pink'].includes(w[m === 's1' ? 'alpha' : 'bravo']) ? glowOf(w, m) : GLOW.blue); // under them in a replay from above; the other colours mean something else there
export const TINT = { black: [0.17, 0.17, 0.18], green: [0.3, 0.32, 0.21], tan: [0.55, 0.46, 0.33], grey: [0.4, 0.41, 0.42], brown: [0.33, 0.24, 0.16], red: [0.5, 0.1, 0.09] };
export const CREW = [['me', 'You'], ['s1', 'Moss'], ['s2', 'Tully'], ['s3', 'Finch']];
const BASE = { who: 's4', build: 'strong', head: 'high', ears: 'on', nvg: 'quad', eyes: 'none', face: 'bare', neck: 'none', vest: 'carrier', back: 'pack', radio: 'on', pads: 'hard', legs: 'straps', badge: 'chevron', gloves: 'black', boots: 'black' };
// Four men who are easy to tell apart, before anybody changes them.
export const START = () => ({ camo: 'woodland', web: 'match', cover: 'camo', alpha: 'blue', bravo: 'green', me: { ...BASE, eyes: 'glasses', pads: 'arms', gloves: 'black', boots: 'tan' }, s1: { ...BASE, build: 'broad', pads: 'arms', gloves: 'green', boots: 'brown', badge: 'star' }, s2: { ...BASE, build: 'strong', face: 'knit', neck: 'scarf', pads: 'arms', legs: 'cans', vest: 'heavy', badge: 'skull' }, s3: { ...BASE, build: 'stocky', head: 'full', face: 'paint', neck: 'scarf', legs: 'cans', back: 'tools', radio: 'off', badge: 'bolt', gloves: 'tan', boots: 'tan' } });
// What was saved, with anything unknown or not yet earned swapped for what everybody starts with.
// plain: what to go back to while the pattern still has to be earned.
export function sane(w, rank = 1e9) {
  const S = START(), o = { ...S }; const mine = (id) => CAMOS.some((c) => c.id === id) && !locked(`camo:${id}`, rank); o.camo = mine(w?.camo) ? w.camo : mine(w?.plain) ? w.plain : o.camo; for (const [k, , L] of SHARED) if (L.some(([v]) => v === w?.[k])) o[k] = w[k];
  for (const [m] of CREW) { o[m] = { ...S[m] }; for (const [k, , L] of SLOTS) if (L.some(([v]) => v === w?.[m]?.[k])) o[m][k] = w[m][k]; } return o;
}
const SOFT = { boonie: 1, peak: 1, back: 1, beanie: 1, bare: 1 };
// Which groups of the model to draw. down: the goggles are in front of the eyes. On a helmet they fold up, soft hats have nothing to fold them on, so there they are put away.
export function groups(g, down) {
  const L = ['base'], soft = SOFT[g.head], put = (k) => L.push(k); if (g.head !== 'bare') put(g.head); else put('hair'); if (g.ears === 'on' && g.head !== 'full') { put('cups'); if (soft && g.head !== 'boonie') put('band'); }
  if (!soft || down) { put(g.nvg); if (soft) put('skull'); } if (g.eyes === 'glasses' || (g.eyes === 'goggles' && !down)) put(g.eyes); if (g.face === 'half' || g.face === 'gas') put(g.face); if (g.neck === 'scarf') put('scarf');
  if (g.vest === 'heavy') L.push('carrier', 'heavy'); else put(g.vest); if (g.back !== 'none') put(g.back); if (g.radio === 'on') put('radio'); if (g.pads !== 'none') { put('knee'); put(g.pads === 'soft' ? 'quilt' : 'cap'); } put(g.pads === 'arms' ? 'arms' : 'flat'); if (g.legs !== 'none') put('straps'); if (g.legs === 'cans') put('cans'); return L;
}
// The colours the shader needs, each [r, g, b, how much camouflage]: webbing, pads, gloves, boots, hard parts, helmet and hats.
export function colours(w, g) {
  const c = CAMOS.find((q) => q.id === w.camo) || CAMOS[0], own = [1, 3, 5].map((i) => parseInt(c.web.slice(i, i + 2), 16) / 255), of = (k) => (k === 'camo' ? [...own, 1] : [...(k === 'match' ? own : TINT[k]), 0]), web = of(w.web), dim = (q, f) => [q[0] * f, q[1] * f, q[2] * f, 0]; return [web, dim(web[3] ? own : web, 0.82), dim(g.gloves === 'tan' ? [0.45, 0.42, 0.36] : TINT[g.gloves], g.gloves === 'black' ? 1 : 0.76) /* or tan ones look like bare hands */, [...TINT[g.boots], 0], [0.17, 0.17, 0.175, 0], of(w.cover)];
}
export const FACES = ['bare', 'knit', 'skull', 'paint'], faceOf = (g) => Math.max(0, FACES.indexOf(g.face)), badgeOf = (g) => SLOTS.find((s) => s[0] === 'badge')[2].findIndex(([k]) => k === g.badge);
// Somebody's things without his face and figure, to hand on to the others.
export const hand = (from, to) => ({ ...from, who: to.who, build: to.build });
// Everything at random, for the button that surprises you.
export function chance(rnd = Math.random, rank = 1e9) { const any = (L) => L[Math.floor(rnd() * L.length)], S = START(), o = { camo: any(CAMOS.filter((c) => !locked(`camo:${c.id}`, rank))).id, web: any(['match', 'match', 'camo', 'black', 'tan']), cover: any(['camo', 'camo', 'match', 'black']), alpha: S.alpha, bravo: S.bravo }; for (const [m] of CREW) { o[m] = { ...S[m] }; for (const [k, , L] of SLOTS) if (k !== 'who' && k !== 'build') o[m][k] = any(L)[0]; if (o[m].head === 'bare' && rnd() < 0.6) o[m].head = 'high'; if (o[m].face === 'gas' || o[m].face === 'half') { o[m].neck = 'none'; if (o[m].eyes === 'goggles') o[m].eyes = 'glasses'; } } return o; }
