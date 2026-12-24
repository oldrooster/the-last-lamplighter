// The Echoing Canyon: where things are, and the shape of the ground. No three.js in here, so it can
// be unit tested.
//
// On from the Badlands, down a steep cut in the rock: the floor of a deep canyon, its walls of
// banded red and violet rock standing sheer on every side, far higher than anywhere before. A
// shallow stream winds across the floor between cottonwood trees. In the middle a tall spire of
// rock stands on its own, a stair cut round and round it, and the land's dark great lantern on top.
// High in the south wall, old cliff dwellings: little houses of mud brick, built into a hollow in
// the rock, empty a long time. A rope bridge hangs across the canyon, far overhead. Every sound
// comes back off the walls.
//
// Everything here is measured from the canyon's middle, CANYON_O: canyon.js draws it in a group there.
import { nearLine } from './jungleWorld.js';
import { CANYON_O, CANYON_R as R, CANYON_BASE as BASE, LINKS, keepInLand, landEdge, smooth } from './outlands.js';

export { CANYON_O, R, BASE };
/** The way in, down from the Badlands; and the way on, up into the Gloomwood. */
export const PATH = LINKS.canyon, ONWARD = LINKS.forest, NORTH = LINKS.mountain; // (and north, up into the Mountains)
const local = ([x, z]) => [x - CANYON_O.x, z - CANYON_O.z];
export const ONWARD_START = (() => { const [x, z] = local(ONWARD.pts[0]); return { x, z }; })();
export const NORTH_START = (() => { const [x, z] = local(NORTH.pts[0]); return { x, z }; })();

/** How high the walls stand above the floor. */
export const WALL = 24;

/** The spire in the middle: round, `h` high, a stair cut round it. */
export const SPIRE = { x: 3, z: 2, r: 3.6, h: 13.2, steps: 44, a0: -0.9, turn: 0.26 };
export const SPIRE_TOP = BASE + SPIRE.h;

/**
 * Hazel's swift brooch: a little silver swift, on top of the spire beside the great lantern, once
 * the canyon's three games are won. Pinned to Wren's cloak, the cloak catches the air: she glides.
 */
export const BROOCH = { x: SPIRE.x - 1.9, z: SPIRE.z + 1.2, y: BASE + SPIRE.h + 0.7 };
/**
 * A needle of rock standing on its own, out from the spire, its top far above the floor: too far
 * from the spire's top for any jump, even the Boots'. Gliding, she gets there. Coins on top.
 */
export const NEEDLE = { x: 21.5, z: -2.5, r: 1.6, top: BASE + 8 };

/** The stream: in from under the north wall, across the floor, and away under the south wall (local). */
export const STREAM = [[-14, -34], [-12, -24], [-17, -14], [-14, -4], [-9, 5], [-12, 15], [-6, 24], [-3, 34]];
export const STREAM_HALF = 1.5, WATER = BASE - 0.12;

/** The cliff dwellings: a hollow in the south-east wall, with little houses of mud brick in it. */
export const DWELLINGS = { deg: 62, rooms: 5 };

const READY = new Set(['dwellings', 'rapids', 'echo']); // (the games built so far)
/** The games' archways, round the edge (local). */
export const CANYON_GAMES = [
  { id: 'dwellings', name: 'The Cliff Dwellings', ...landEdge(R, 22) },
  { id: 'rapids', name: 'The Canyon Rapids', ...landEdge(R, 112) },
  { id: 'echo', name: 'The Echo Stones', ...landEdge(R, -100) },
].map((g) => ({ ...g, ready: READY.has(g.id) }));

/** Where she arrives (local): at the foot of the cut down from the Badlands, facing the spire. */
export const ARRIVE = (() => {
  const [x, z] = local(PATH.pts[PATH.pts.length - 1]);
  return { x, z, heading: Math.atan2(SPIRE.x - x, SPIRE.z - z) };
})();

/** Boulders fallen from the walls, long ago, lying about the floor [x, z, size]. */
export const BOULDERS = [[14, -12, 1.6], [-22, 8, 1.3], [18, 16, 1.9], [-4, -20, 1.2], [9, 22, 1.1], [-24, -14, 1.5], [24, 2, 1.0]]
  .map(([x, z, s]) => ({ x, z, s }));

/** How far (x, z) (local) is from the stream's middle. */
export const fromStream = (x, z) => nearLine(STREAM, x, z).d;

/** The canyon's own ground (local), before the blending into the world's. */
export function canyonLocal(x, z) {
  let h = BASE + 0.3 * Math.sin(x * 0.13 + 2) * Math.cos(z * 0.11) + 0.2 * Math.sin(x * 0.29) * Math.sin(z * 0.23 + 1);
  const flat = (cx, cz, r0, r1) => { const k = smooth(r1, r0, Math.hypot(x - cx, z - cz)); h += (BASE - h) * k; };
  flat(SPIRE.x, SPIRE.z, SPIRE.r + 2.5, SPIRE.r + 6);
  flat(NEEDLE.x, NEEDLE.z, NEEDLE.r + 1, NEEDLE.r + 3);
  for (const g of CANYON_GAMES) flat(g.x, g.z, 3, 6);
  flat(ARRIVE.x, ARRIVE.z, 3, 7);
  flat(ONWARD_START.x, ONWARD_START.z, 3, 6);
  flat(NORTH_START.x, NORTH_START.z, 3, 6);
  // The stream's bed, below the water.
  const s = fromStream(x, z);
  h -= 0.9 * (1 - smooth(STREAM_HALF - 0.3, STREAM_HALF + 1.2, s));
  const out = Math.max(0, Math.hypot(x, z) - R);
  return h + Math.min(WALL + 2, out * 2.2); // up into the walls
}

/** How much the canyon's own ground covers (x, z) (world). */
const cover = (wx, wz) => smooth(R + 20, R + 15, Math.hypot(wx - CANYON_O.x, wz - CANYON_O.z));
/** The world's ground `under` at (x, z), with the canyon's laid over it. */
export function canyonBlend(wx, wz, under) {
  if (Math.abs(wx - CANYON_O.x) > R + 20 || Math.abs(wz - CANYON_O.z) > R + 20) return under;
  const k = cover(wx, wz);
  return k > 0 ? under + (canyonLocal(wx - CANYON_O.x, wz - CANYON_O.z) - under) * k : under;
}

/** The spire and its stair (local): a round solid, and each step a slab out from its side, winding up. */
export function spireSolids() {
  const s = [{ kind: 'cyl', x: SPIRE.x, z: SPIRE.z, r: SPIRE.r, bottom: BASE - 3, top: SPIRE_TOP, look: 'mesa' }];
  const rise = SPIRE.h / SPIRE.steps;
  for (let k = 0; k < SPIRE.steps; k++) {
    const a = SPIRE.a0 + k * SPIRE.turn, top = BASE + (k + 1) * rise + (k === SPIRE.steps - 1 ? 0 : 0.03);
    const bottom = k < 3 ? BASE - 1.5 - k * 0.05 : top - 0.7;
    s.push({ kind: 'box', min: [-0.85, bottom, SPIRE.r - 0.3], max: [0.85, top, SPIRE.r + 1.6], o: [SPIRE.x, SPIRE.z], yaw: Math.PI / 2 - a, look: 'step' });
  }
  return s;
}

/** Flame coins (local): about the floor, on stones in the stream, up the spire's stair and on top, on the boulders. */
export const CANYON_COINS = (() => {
  const step = (k) => { const a = SPIRE.a0 + k * SPIRE.turn, r = SPIRE.r + 0.8; return { x: SPIRE.x + Math.cos(a) * r, z: SPIRE.z + Math.sin(a) * r, y: BASE + ((k + 1) * SPIRE.h) / SPIRE.steps + 0.9 }; };
  return [
    step(8), step(20), step(32), { x: SPIRE.x + 1.2, z: SPIRE.z - 1.6, y: SPIRE_TOP + 0.9 },
    ...BOULDERS.filter((b) => b.s < 1.4).map((b) => ({ x: b.x, z: b.z, y: canyonLocal(b.x, b.z) + b.s * 0.8 + 0.9 })),
    ...[[-13, -9], [-11, 10], [-5, 28], [20, -22], [-2, -12], [12, 8], [-20, 20], [26, -8], [8, -26], [-26, -4]]
      .map(([x, z]) => ({ x, z, y: Math.max(canyonLocal(x, z), WATER) + 0.9 })),
    // (on top of the needle: only gliding gets there)
    ...[0, 1, 2, 3].map((k) => ({ x: NEEDLE.x + Math.cos(k * 1.57 + 0.4) * 0.8, z: NEEDLE.z + Math.sin(k * 1.57 + 0.4) * 0.8, y: NEEDLE.top + 0.9 })),
  ].map((c, id) => ({ id, ...c }));
})();

/** Keeps `p` (world) on the canyon's floor or on its paths (see outlands.js). */
export const keepInCanyon = (p, v, onward = []) => keepInLand(CANYON_O, R, [PATH, ...onward], p, v);
/** Is (x, z) (world) in the stream, deep enough to wade? */
export const inStream = (x, z) => fromStream(x - CANYON_O.x, z - CANYON_O.z) < STREAM_HALF && Math.hypot(x - CANYON_O.x, z - CANYON_O.z) < R + 1;
