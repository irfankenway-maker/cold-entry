// The songs of the menu, and whose turn it is (no sound, no saving). 'menu' is the first theme and lives in music.bin, the others are files of their own (tools/menus.py) that only load when it is their turn.
export const SONGS = { menu: 'The Long March', rain: 'Rain on the Block', nightshift: 'Night Shift', sleep: 'So They Can Sleep', hymn: 'A War We Can\'t Win', gearup: 'Gear Up', lastround: 'Last Orders' };
// How often a song goes round before the next one takes over, for somebody who stays in the menu; and how long they overlap, in seconds.
export const ROUNDS = 2, CROSS = 5;
// S: what is saved, { bag, last }. Every song gets its turn before any comes back, and never the same one twice in a row.
export function turn(S, dice = Math.random, all = Object.keys(SONGS)) {
  S.bag = (Array.isArray(S.bag) ? S.bag : []).filter((k, i, B) => all.includes(k) && B.indexOf(k) === i);
  if (!S.bag.length) { const A = [...all]; while (A.length) S.bag.push(...A.splice(Math.floor(dice() * A.length), 1)); if (S.bag.length > 1 && S.bag[0] === S.last) S.bag.push(S.bag.shift()); }
  return S.last = S.bag.shift();
}
