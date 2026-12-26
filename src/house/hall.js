// The shooting range: one long hall with five lanes, a counter to stand at and a bank of rubber at the far end. The programmes you can shoot there, and where everything stands. No drawing here.
export const HALL = 259e4, isHall = (seed) => seed >= HALL && seed < HALL + 1000;
export const LANE = { n: 5, w: 1.5, x0: 0.25, W: 8, D: 27.4, line: 4.1 /* the front of the counter */, end: 25.6 }, laneX = (i) => LANE.x0 + LANE.w * (i + 0.5);
// Relaxed has no clock. The others end by themselves and give a medal: by seconds, where less is better, or by points (more).
export const SERIES = [
  { id: 'relax', name: 'Relaxed', sign: 'FREE', line: 'No clock, no score to beat and as many rounds as you like. Paper, steel, a target that turns and one that never stops moving.', rule: 'Step up to a lane, or step back and walk to another. The button for doors hangs up a fresh sheet of paper, and the one for flashbangs sends it nearer or farther away.' },
  { id: 'eyes', name: 'Quick eyes', sign: 'ONE', line: 'Ten targets turn to you, one after the other, and you never know where or when.', rule: 'One hit above the hips is enough. Your time for each of them is added up. One that turns away again costs 3 seconds.', gold: 9 },
  { id: 'steel', name: 'Steel', sign: 'TWO', line: 'Twelve steel plates at three distances. Knock them all down.', rule: 'The clock runs from the buzzer until the last plate falls.', gold: 8.5 },
  { id: 'load', name: 'Four and reload', sign: 'THREE', line: 'Three targets side by side, four rounds for each of them, and only six in your gun when you start.', rule: 'Hits above the hips count. The clock runs from the buzzer until the last one is done, so practise the reload.', gold: 7 },
  { id: 'judge', name: 'Look at the hands', sign: 'FOUR', line: 'Sixteen targets turn to you, some of them two at a time. About a third are residents.', rule: `Shoot the armed ones above the hips, as quick as you can. One that gets away costs 3 seconds, a resident 5.`, gold: 11.5 },
  { id: 'run', name: 'Runners', sign: 'FIVE', line: 'Ten targets run across the lanes from cover to cover, near and far.', rule: 'Follow one with the gun and press when you are on it. One hit above the hips is enough. One that gets across costs 3 seconds.', gold: 13.5 },
  { id: 'minute', name: 'The long minute', sign: 'SIX', line: 'Sixty seconds, and they come quicker and quicker.', rule: 'A hit above the hips is 100 points, more in the head and more when you are quick. Five in a row and everything counts more, up to three times. A resident or one that gets away ends the row.', more: true, gold: 13000, silver: 9000, bronze: 5000 },
];
// The marks for a series: gold, silver, bronze.
export const marks = (s) => (!s.gold ? [] : s.more ? [['gold', 'Gold', s.gold], ['silver', 'Silver', s.silver], ['bronze', 'Bronze', s.bronze]] : [['gold', 'Gold', 1], ['silver', 'Silver', 1.4], ['bronze', 'Bronze', 2]].map(([k, n, x]) => [k, n, Math.round(s.gold * x * 10) / 10])), medalFor = (s, v) => marks(s).find(([, , m]) => (s.more ? v >= m : v <= m + 1e-6))?.[0] || null;
export function hall() { const { W, D } = LANE; return { W, D, n: 1, R: { lanes: ['lanes', 0, 0, 0, W, D] }, sides: { x0: 'open', x1: 'open' }, way: [], front: 'lanes' }; }
export const HALLED = { id: 'hall', name: 'Shooting range', sign: 'RANGE', rooms: 1, armed: 0, calm: 0, time: 'noon', gold: 0, hall: 1 };
export function dressHall(h) {
  h.look = { ...h.look, leaf: 'wood', frame: [0.16, 0.17, 0.17], grille: 0, stair: 'steel', cool: true, ceil: true }; h.facade = { brick: 'block', paint: [0.6, 0.59, 0.55], band: [0.7, 0.42, 0.04], trim: [0.2, 0.2, 0.2], roof: [0.6, 0.62, 0.64], door: [0.07, 0.12, 0.08], gate: 0 }; h.hallMat = { wall: 'block', tint: [0.62, 0.62, 0.58], floor: 'stucco', ftint: [0.26, 0.26, 0.25] };
  for (const q of h.rooms) q.mat = { ...h.hallMat, ceil: 'stucco' };
}
export const BAFFLES = [7.63, 11.57, 16, 19.94]; // where a row of light samples (bake.js, about every 0.49 m) lies just in front of them; plates under the ceiling, with the lamps for the lanes hidden behind them
// What stands in the hall. add(kind, x, z, turn, height), lamp(kind, x, y, z, options).
export function fitHall(add, lamp) {
  const { n, w, x0, W, line } = LANE, mid = W / 2; add('counter_r', mid, line - 0.2, 0); for (let i = 0; i <= n; i++) add('screen', x0 + w * i, line - 0.42, 0); add('trap', mid, LANE.end + 0.75, 0); for (const z of BAFFLES) add('baffle', mid, z, 0, 2.12); add('marks_r', mid, 0, 0);
  add('gunrack', 0.24, 1.75, Math.PI / 2); add('bench_r', W - 0.35, 1.75, Math.PI / 2); add('drum', 0.42, 3.0, 0);
  const strip = (x, z, y, p, c = [1, 0.95, 0.86]) => { add('strip', x, z, 0, y); lamp('strip', x, y - 0.03, z, { main: true, rad: 0.3, power: p, color: c }); };
  for (const [x, p] of [[1.4, 1], [mid, 0.7], [6.6, 1]]) strip(x, 2.2, 2.52, p); for (const z of BAFFLES) strip(mid, z + 0.8, 2.52, 0.7); strip(mid, 24.2, 2.52, 0.8);
}
