// The Misty Falls: where things are, and the shape of the ground. No three.js in here, so it can be
// unit tested.
//
// High up, south-west of the jungle and behind the Meadow's waterfall: a round basin of mossy
// ground ringed by cliffs. In the west a great waterfall pours off the highest cliff into a deep
// pool; on a rock in the middle of the pool stands the land's great lantern, dark, reached by
// stepping stones. Out of the pool runs the river: east across the basin, under an old stone
// bridge, and away through a gorge in the cliffs, on its way to pour over into the Meadow. Round
// the edge, the games' archways. The path in climbs up from the jungle, in the north-east.
//
// Everything here is measured from the basin's middle, FALLS_O: falls.js draws it in a group there.
import { nearLine } from './jungleWorld.js';
import { FALLS_O, FALLS_R as R, FALLS_BASE as BASE, EXITS, keepInLand, landEdge, smooth } from './outlands.js';

export { FALLS_O, R, BASE };
export const PATH = EXITS.falls;
export const WATER = BASE - 0.5; // the pool's and river's surface
export const DEEP = WATER - 0.8; // deeper than this, and it is over her head

/** The pool under the great waterfall, and the rock in its middle with the great lantern on it. */
export const POOL = { x: -17, z: 0, r: 10 };
export const ISLAND = { x: -17, z: 0.5, r: 2.3, top: WATER + 1.5 };
/** The great waterfall: where it pours off the cliff, how wide, and how high its lip is. */
export const GREAT_FALLS = { x: -27.6, z: 0, half: 3, lip: BASE + 22 };
/** Stepping stones out from the north shore to the island, each a little higher. */
export const STONES = [
  { x: -11.8, z: -6.2, r: 0.62, top: WATER + 0.6 },
  { x: -13.0, z: -4.5, r: 0.6, top: WATER + 0.95 },
  { x: -14.3, z: -2.9, r: 0.58, top: WATER + 1.25 },
];
/** The river: out of the pool, east across the basin and away through the gorge (local). */
export const RIVER = [[-8, 0.5], [0, 2], [8, 1], [15, -1], [22, 0], [28, -1.5], [35, -5], [42, -9], [50, -12]];
export const RIVER_HALF = 1.8;
/** Where the river forks: a branch bears off north-east to its own gap in the cliffs, and the Log Flume (local). */
export const FORK = [[12.5, -0.6], [16.5, 2.4], [20.5, 6.2], [24.4, 10.1], [29, 14.6], [34, 19.6]];
export const FORK_HALF = 1.5;
export const FORK_DEG = 22.5; // (where it goes through the ring of cliffs)
/** How fast the river drops (metres a metre) once it is past local x = 26, on its way out down the gorge. */
export const RIVER_DROP = 0.12;
/** The old stone bridge over the river: its middle, and which way it runs (across the river, along z). */
export const BRIDGE = { x: 6, z: 1.3, half: 1.1, len: 8.4, rise: [0.3, 0.55, 0.75, 0.85, 0.75, 0.55, 0.3] };

/** The games' archways, round the edge (local). Not built yet: their ways in are blocked. */
export const FALLS_GAMES = [
  { id: 'grotto', name: 'The Hidden Grotto', ...landEdge(R, 160) },
  { id: 'ascent', name: 'The Misty Ascent', ...landEdge(R, -128) },
  { id: 'flume', name: 'The Log Flume', ...landEdge(R, FORK_DEG), overRiver: true }, // (over the river's branch, in its own gap in the cliffs)
].map((g) => ({ ...g, ready: true }));

/** Where she arrives (local): where the path comes over the rim, facing the pool. */
export const ARRIVE = (() => {
  const [wx, wz] = PATH.pts[PATH.pts.length - 1], x = wx - FALLS_O.x, z = wz - FALLS_O.z;
  return { x, z, heading: Math.atan2(POOL.x - x, POOL.z - z) };
})();

/** The basin's own ground (local), before the blending into the world's. */
export function fallsLocal(x, z) {
  let h = BASE + 0.3 * Math.sin(x * 0.21) * Math.cos(z * 0.17) + 0.22 * Math.sin(x * 0.37 + 1) * Math.sin(z * 0.31 + 2);
  const flat = (cx, cz, r0, r1, to = BASE) => { const k = smooth(r1, r0, Math.hypot(x - cx, z - cz)); h += (to - h) * k; };
  for (const g of FALLS_GAMES) flat(g.x, g.z, 3, 6);
  flat(ARRIVE.x, ARRIVE.z, 3, 7);
  flat(BRIDGE.x, BRIDGE.z, 5, 8);
  // Out past the edge, up into the cliffs.
  const d = Math.hypot(x, z), out = Math.max(0, d - R);
  h += Math.min(20, out * 1.5);
  // The river: a shallow channel she can wade, level banks, a gorge where it leaves.
  // (and its branch to the Log Flume, which stays level). Each is cut into the ground as it was
  // before either, and the lower wins: where they meet, one mustn't fill the other back in.
  const h0 = h;
  for (const [line, half, drops] of [[RIVER, RIVER_HALF, true], [FORK, FORK_HALF, false]]) {
    const rv = nearLine(line, x, z), drop = drops ? Math.max(0, rv.x - 26) * RIVER_DROP : 0;
    const bed = BASE - 0.95 - drop + 0.95 * smooth(half * 0.5, half + 0.8, rv.d);
    h = Math.min(h, out > 0
      ? Math.min(h0, bed + Math.max(0, rv.d - half - 0.8) * 1.6)
      : Math.min(BASE - drop + (h0 - BASE + drop) * smooth(2.6, 5, rv.d), bed + Math.max(0, rv.d - half - 0.8) * 9));
  }
  // The pool: deep, right up to the foot of the waterfall's cliff.
  const dp = Math.hypot(x - POOL.x, z - POOL.z);
  h = Math.min(h, BASE - 3.6 + 3.6 * smooth(POOL.r - 3.5, POOL.r + 0.6, dp) + Math.max(0, dp - POOL.r - 0.6) * 1.5);
  return h;
}

/** How much the basin's own ground covers (x, z) (world): none over the Meadow's or the jungle's. */
const cover = (wx, wz) => smooth(-75, -79, wx) * smooth(-33, -29, wz);
/** The world's ground `under` at (x, z), with the basin's laid over it. */
export function fallsBlend(wx, wz, under) {
  if (wx > -75 || wz < -33) return under;
  const k = cover(wx, wz);
  return k > 0 ? under + (fallsLocal(wx - FALLS_O.x, wz - FALLS_O.z) - under) * k : under;
}

/** Is (x, z) (local) out over the deep water of the pool? */
export const overPool = (x, z) => Math.hypot(x - POOL.x, z - POOL.z) < POOL.r;

/** Flame coins (local): round the basin, on the stepping stones, on the island and up on the bridge. */
export const FALLS_COINS = [
  ...STONES.map((s, i) => ({ id: i, x: s.x, z: s.z, y: s.top + 0.9 })),
  { id: 3, x: ISLAND.x + 1.2, z: ISLAND.z + 1.1, y: ISLAND.top + 0.9 },
  { id: 4, x: BRIDGE.x, z: BRIDGE.z, y: BASE + 0.85 + 0.9 },
  ...[[2, -16], [-6, -14], [16, -10], [19, 11], [13, 15], [3, 20], [-8, 22], [-14, 15], [-4, -22], [18, -18], [-22, -12]]
    .map(([x, z], i) => ({ id: 5 + i, x, z, y: fallsLocal(x, z) + 0.9 })),
];

/** Keeps `p` (world) in the basin or on its path (see outlands.js). */
export const keepInFalls = (p, v) => keepInLand(FALLS_O, R, [PATH], p, v);
