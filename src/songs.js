// The songs of the menu, and whose turn it is (no sound, no saving). 'menu' is the first theme and lives in music.bin, the others are files of their own (tools/menus.py) that only load when it is their turn.
export const SONGS = { menu: 'The Long March', rain: 'Rain on the Block', nightshift: 'Night Shift', sleep: 'So They Can Sleep', hymn: 'A War We Can\'t Win', gearup: 'Gear Up', lastround: 'Last Orders' };
// How often a song goes round before the next one takes over, for somebody who stays in the menu; how long it takes to leave, and the breath before the next one, in seconds. They never play over each other: every song has its own key and speed.
export const ROUNDS = 2, LEAVE = 3.5, BREATH = 0.3;
// S: what is saved, { bag, last }. Whose turn it is: everyone has a turn before any comes back, and never the same one twice in a row. Nothing counts until it is heard().
export function turn(S, dice = Math.random, all = Object.keys(SONGS)) {
  S.bag = (Array.isArray(S.bag) ? S.bag : []).filter((k, i, B) => all.includes(k) && B.indexOf(k) === i);
  if (!S.bag.length || (S.bag.length === 1 && S.bag[0] === S.last)) { const A = all.filter((k) => !S.bag.includes(k)); while (A.length) S.bag.push(...A.splice(Math.floor(dice() * A.length), 1)); }
  if (S.bag.length > 1 && S.bag[0] === S.last) S.bag.push(S.bag.shift()); return S.bag[0];
}
// The one that really plays, which is another one when the right one could not be fetched.
export function heard(S, k) { S.bag = S.bag.filter((x) => x !== k); S.last = k; }
