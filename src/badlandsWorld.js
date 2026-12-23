// The Badlands: where things are, and the shape of the ground. No three.js in here, so it can be
// unit tested.
//
// North-west of the jungle, out along a dry canyon: a wide, dusty basin of red and ochre rock,
// ringed by banded cliffs. In the middle stands a great flat-topped mesa with the land's great
// lantern, dark, on top, and a stair of rock winding up round its side. About the basin: hoodoos
// (tall thin pillars of rock with caps balanced on top), a natural arch, the bleached bones of
// something very big, a dry wash where water ran long ago, and an old mine. Round the edge, the
// games' archways. The canyon comes in from the jungle, in the south-east.
//
// Everything here is measured from the basin's middle, BAD_O: badlands.js draws it in a group there.
import { nearLine } from './jungleWorld.js';
import { BAD_O, BAD_R as R, BAD_BASE as BASE, EXITS, LINKS, keepInLand, landEdge, smooth } from './outlands.js';

export { BAD_O, R, BASE };
export const PATH = EXITS.badlands;
/** The way on, down into the Echoing Canyon: through a gate in the south-west (local, from where it leaves the basin). */
export const ONWARD = LINKS.canyon;
export const ONWARD_START = { x: ONWARD.pts[0][0] - BAD_O.x, z: ONWARD.pts[0][1] - BAD_O.z };

/** The great mesa in the middle: round, `h` high, with a stair of rock winding up its side. */
export const MESA = { x: -5, z: -4, r: 6, h: 8.4, steps: 28, a0: 0.95, turn: 0.2 };
export const MESA_TOP = BASE + MESA.h;

/** Hoodoos: thin pillars of rock, each a cap balanced on top [x, z, height, radius]. Two low enough to jump onto. */
export const HOODOOS = [
  [16, -8, 4.6, 0.9], [20, -1, 3.3, 0.8], [-20, -9, 5.2, 1.0], [-16, 14, 3.7, 0.85], [6, 17, 1.55, 0.9],
  [-24, 2, 2.0, 0.95], [4, -20, 4.2, 0.9], [-11, -21, 3.1, 0.8], [23, 9, 2.7, 0.8], [-3, 21, 4.8, 0.95],
].map(([x, z, h, r]) => ({ x, z, h, r }));
/** A natural arch of rock: its middle, which way it spans (radians), and its two legs either side. */
export const ARCH = { x: 12, z: -18, yaw: 0.5, span: 3.4, leg: 1.1, top: BASE + 5.2 };
/** The bones of something very big, half buried: a ribcage she can walk under. */
export const BONES = { x: -14, z: 4, yaw: -0.4, ribs: 6, len: 7 };
/** The dry wash: a shallow bed of pale stones where a stream ran, long ago (local). */
export const WASH = [[-44, -22], [-28, -14], [-18, -1], [-6, 11], [8, 9], [20, 15], [34, 26], [46, 30]];
/**
 * The second heart: hidden up the cliff in the far south-west of the basin, behind the tallest
 * hoodoo, on the side of the mesa away from where she comes in. Three ledges up the banded rock, each
 * a double jump, and a hollow in the cliff at the top with the heart in it. Nothing points to it.
 */
export const HEART_CLIMB = { middle: 206, ledges: 3, faceAt: () => R + 1 };
/** The old mine: rails out of the cliff by its archway, and a cart. */
export const MINE = { x: -23.5, z: 4.6 };

/** The games' archways, round the edge (local). Not built yet: their ways in are blocked. */
export const BAD_GAMES = [
  { id: 'mine', name: 'The Runaway Mine', ...landEdge(R, 170) },
  { id: 'hoodoos', name: 'The Hoodoo Hop', ...landEdge(R, -100) },
  { id: 'storm', name: 'The Dust Storm', ...landEdge(R, -30) },
].map((g) => ({ ...g, ready: true }));

/** Where she arrives (local): where the canyon opens into the basin, facing the mesa. */
export const ARRIVE = (() => {
  const [wx, wz] = PATH.pts[PATH.pts.length - 1], x = wx - BAD_O.x, z = wz - BAD_O.z;
  return { x, z, heading: Math.atan2(MESA.x - x, MESA.z - z) };
})();

/** The basin's own ground (local), before the blending into the world's. */
export function badLocal(x, z) {
  let h = BASE + 0.4 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) + 0.25 * Math.sin(x * 0.23) * Math.sin(z * 0.19 + 2);
  const flat = (cx, cz, r0, r1) => { const k = smooth(r1, r0, Math.hypot(x - cx, z - cz)); h += (BASE - h) * k; };
  flat(MESA.x, MESA.z, MESA.r + 2.5, MESA.r + 6);
  for (const g of BAD_GAMES) flat(g.x, g.z, 3, 6);
  flat(ARRIVE.x, ARRIVE.z, 3, 7);
  flat(MINE.x, MINE.z, 3, 6);
  flat(ONWARD_START.x, ONWARD_START.z, 3, 6);
  h -= 0.5 * (1 - smooth(1.0, 3.2, nearLine(WASH, x, z).d)); // the dry wash
  const out = Math.max(0, Math.hypot(x, z) - R);
  return h + Math.min(18, out * 1.4); // up into the cliffs
}

/** How much the basin's own ground covers (x, z) (world): none over the jungle's. */
const cover = (wx, wz) => smooth(-118, -122, wz) * smooth(-82, -88, wx);
/** The world's ground `under` at (x, z), with the basin's laid over it. */
export function badBlend(wx, wz, under) {
  if (wz > -118 || wx > -82) return under;
  const k = cover(wx, wz);
  return k > 0 ? under + (badLocal(wx - BAD_O.x, wz - BAD_O.z) - under) * k : under;
}

/**
 * The mesa and its stair (local): the mesa a round solid, and each step a block of rock out from
 * its side, a little higher than the last, winding round it. The top step meets the top.
 */
export function mesaSolids() {
  const s = [{ kind: 'cyl', x: MESA.x, z: MESA.z, r: MESA.r, bottom: BASE - 3, top: MESA_TOP, look: 'mesa' }];
  const rise = MESA.h / MESA.steps;
  for (let k = 0; k < MESA.steps; k++) {
    const a = MESA.a0 + k * MESA.turn, top = BASE + (k + 1) * rise + (k === MESA.steps - 1 ? 0 : 0.03);
    // (in a frame turned so its +z points straight out from the mesa at this step)
    // (the first few down to the ground, the rest slabs jutting out of the mesa's side)
    const bottom = k < 3 ? BASE - 1.5 - k * 0.05 : top - 0.8;
    s.push({ kind: 'box', min: [-0.95, bottom, MESA.r - 0.3], max: [0.95, top, MESA.r + 1.8], o: [MESA.x, MESA.z], yaw: Math.PI / 2 - a, look: 'step' });
  }
  return s;
}

/** Flame coins (local): about the basin, on the mesa's stair and top, on the low hoodoos, under the arch and the bones. */
export const BAD_COINS = (() => {
  const step = (k) => { const a = MESA.a0 + k * MESA.turn, r = MESA.r + 0.9; return { x: MESA.x + Math.cos(a) * r, z: MESA.z + Math.sin(a) * r, y: BASE + ((k + 1) * MESA.h) / MESA.steps + 0.9 }; };
  const top = (h) => ({ x: h.x, z: h.z, y: badLocal(h.x, h.z) + h.h + 0.9 });
  const low = HOODOOS.filter((h) => h.h < 2.2);
  return [
    step(6), step(16), { x: MESA.x + 2, z: MESA.z - 1.5, y: MESA_TOP + 0.9 },
    ...low.map(top),
    { x: ARCH.x, z: ARCH.z, y: badLocal(ARCH.x, ARCH.z) + 0.9 },
    { x: BONES.x, z: BONES.z, y: badLocal(BONES.x, BONES.z) + 0.9 },
    ...[[3, 25], [-8, 25], [-22, -16], [20, -10], [-26, 12], [26, 2], [12, -26], [-14, -23], [0, 9]]
      .map(([x, z]) => ({ x, z, y: badLocal(x, z) + 0.9 })),
  ].map((c, id) => ({ id, ...c }));
})();

/** Keeps `p` (world) in the basin or on its path (see outlands.js). */
export const keepInBadlands = (p, v, onward = []) => keepInLand(BAD_O, R, [PATH, ...onward], p, v);
