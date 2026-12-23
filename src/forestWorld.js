// The Gloomwood: where things are, and the shape of the ground. No three.js in here, so it can be
// unit tested.
//
// Up out of the Echoing Canyon, a steep cut through the rock comes out into a dark forest: a ring
// of enormous old trees, so close together that nothing gets between them, round a hollow of moss
// and roots. Fog hangs between the trunks all day. In the middle stands the stump of a tree that
// must once have been the biggest of all, wide as a house, with the land's dark great lantern on it
// and its roots for a stair. Pale toadstools glow in rings, old lanterns hang dark from the
// branches, and a woodcutter's hut stands roofless by the trees. Somewhere at the back of the
// hollow, half hidden, is something that belonged to Hazel.
//
// Everything here is measured from the hollow's middle, FOREST_O: forest.js draws it in a group there.
import { CANYON_O, FOREST_O, FOREST_R as R, FOREST_BASE as BASE, LINKS, keepInLand, landEdge, smooth } from './outlands.js';

export { FOREST_O, R, BASE };
export const PATH = LINKS.forest;

/** The great stump in the middle: the lantern on top, and its roots a stair up to it. */
export const STUMP = { x: -2, z: 1, r: 4.2, h: 3.6 };
export const STUMP_TOP = BASE + STUMP.h;
/** The roots, round the stump, each a step higher than the last: [direction (radians), top above the ground]. */
export const ROOTS = [[0.35, 0.75], [-0.15, 1.5], [-0.65, 2.25], [-1.15, 3.0]];

/** Giant trees standing about the hollow, inside the ring [x, z, radius]. */
export const GIANTS = [[16, -14, 1.7], [-17, -15, 2.0], [-20, 12, 1.8], [12, 18, 1.6], [21, -9, 1.3], [-6, -22, 1.5], [-25, -2, 1.4], [2, 23, 1.3]]
  .map(([x, z, r]) => ({ x, z, r }));
/** The woodcutter's hut, its roof fallen in. */
export const HUT = { x: -15, z: -4, yaw: 0.6, w: 4.2, d: 3.4 };
/** Hazel's glove, dropped behind the hut at the back of the hollow, in the roots of a giant tree. */
export const GLOVE = { x: -22, z: -11.5 };

/** The games' archways, round the edge (local). */
const READY = new Set(['oak', 'chase', 'maze']); // (the games built so far)
export const FOREST_GAMES = [
  { id: 'oak', name: 'The Hollow Oak', ...landEdge(R, 95) },
  { id: 'chase', name: 'The Fog Chase', ...landEdge(R, -60) },
  { id: 'maze', name: 'The Thorn Maze', ...landEdge(R, 160) },
].map((g) => ({ ...g, ready: READY.has(g.id) }));

/** Where she arrives (local): at the top of the cut up from the canyon, facing the stump. */
export const ARRIVE = (() => {
  const [wx, wz] = PATH.pts[PATH.pts.length - 1], x = wx - FOREST_O.x, z = wz - FOREST_O.z;
  return { x, z, heading: Math.atan2(STUMP.x - x, STUMP.z - z) };
})();

/** The hollow's own ground (local), before the blending into the world's: moss over roots, gently rolling. */
export function forestLocal(x, z) {
  let h = BASE + 0.35 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.15) + 0.25 * Math.sin(x * 0.31 + 2) * Math.sin(z * 0.27);
  const flat = (cx, cz, r0, r1) => { const k = smooth(r1, r0, Math.hypot(x - cx, z - cz)); h += (BASE - h) * k; };
  flat(STUMP.x, STUMP.z, STUMP.r + 3, STUMP.r + 6);
  for (const g of FOREST_GAMES) flat(g.x, g.z, 3, 6);
  flat(ARRIVE.x, ARRIVE.z, 3, 7);
  flat(HUT.x, HUT.z, 3.5, 6);
  const out = Math.max(0, Math.hypot(x, z) - R);
  return h + Math.min(7, out * 0.6); // up into the trees
}

/** How much the hollow's own ground covers (x, z) (world): out to the canyon's walls, no further. */
const cover = (wx, wz) => smooth(R + 16, R + 12, Math.hypot(wx - FOREST_O.x, wz - FOREST_O.z));
/** The world's ground `under` at (x, z), with the hollow's laid over it. */
export function forestBlend(wx, wz, under) {
  if (Math.abs(wx - FOREST_O.x) > R + 16 || Math.abs(wz - FOREST_O.z) > R + 16) return under;
  const k = cover(wx, wz);
  return k > 0 ? under + (forestLocal(wx - FOREST_O.x, wz - FOREST_O.z) - under) * k : under;
}

/** The stump and its roots (local). */
export function stumpSolids() {
  const s = [{ kind: 'cyl', x: STUMP.x, z: STUMP.z, r: STUMP.r, bottom: BASE - 3, top: STUMP_TOP, look: 'mesa' }];
  for (const [a, top] of ROOTS) s.push({ kind: 'box', min: [-0.9, BASE - 1.5, STUMP.r - 0.4], max: [0.9, BASE + top, STUMP.r + 1.7], o: [STUMP.x, STUMP.z], yaw: Math.PI / 2 - a, look: 'step' });
  return s;
}

/** Flame coins (local): about the hollow, up the roots and on the stump, in the hut, between the giants. */
export const FOREST_COINS = (() => {
  const root = ([a, top]) => { const r = STUMP.r + 0.8; return { x: STUMP.x + Math.cos(a) * r, z: STUMP.z + Math.sin(a) * r, y: BASE + top + 0.9 }; };
  return [
    root(ROOTS[1]), root(ROOTS[3]), { x: STUMP.x - 1.5, z: STUMP.z + 1, y: STUMP_TOP + 0.9 },
    { x: HUT.x, z: HUT.z, y: forestLocal(HUT.x, HUT.z) + 0.9 },
    ...[[8, -6], [-8, 12], [18, -4], [-12, 22], [6, -18], [24, 14], [-24, 6], [14, 8], [-4, -13], [0, 15], [-18, -22], [20, -20]]
      .map(([x, z]) => ({ x, z, y: forestLocal(x, z) + 0.9 })),
  ].map((c, id) => ({ id, ...c }));
})();

/** Keeps `p` (world) in the hollow or on its path (see outlands.js). */
export const keepInForest = (p, v) => keepInLand(FOREST_O, R, [PATH], p, v);
/** The way back down, towards the canyon, as a direction (degrees, local). */
export const BACK_DEG = (Math.atan2(CANYON_O.z - FOREST_O.z, CANYON_O.x - FOREST_O.x) * 180) / Math.PI;
